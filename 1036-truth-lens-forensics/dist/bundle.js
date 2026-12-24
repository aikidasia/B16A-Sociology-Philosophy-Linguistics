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
  var ForensicsAudio = class {
    manager;
    bgmTimer = null;
    bgmStep = 0;
    bgmRunning = false;
    constructor(initialMuted = false) {
      this.manager = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.55,
        muted: initialMuted,
        muteStorageKey: "truth_lens_muted",
        defaultSfxMinGapMs: 35
      });
    }
    unlock() {
      this.manager.unlock();
      if (!this.bgmRunning) {
        this.startBgm();
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    setMuted(muted) {
      this.manager.setMuted(muted);
    }
    toggleMute() {
      const next = this.manager.toggleMute();
      if (!next && !this.bgmRunning) {
        this.startBgm();
      }
      return next;
    }
    startBgm() {
      if (this.bgmRunning) return;
      this.bgmRunning = true;
      const stepMs = 260;
      this.bgmTimer = window.setInterval(() => {
        this.playBgmStep();
      }, stepMs);
    }
    stopBgm() {
      this.bgmRunning = false;
      if (this.bgmTimer !== null) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
    playBgmStep() {
      const ctx = this.manager.context;
      const bus = this.manager.bgmGain;
      if (!ctx || !bus || ctx.state !== "running" || this.manager.isMuted()) {
        return;
      }
      const now = ctx.currentTime;
      const step = this.bgmStep % 16;
      this.bgmStep += 1;
      const bassNotes = [73.42, 0, 73.42, 0, 87.31, 0, 82.41, 0, 65.41, 0, 65.41, 0, 73.42, 0, 98, 0];
      const bassFreq = bassNotes[step];
      if (bassFreq > 0) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(bassFreq, now);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(340, now);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + 0.24);
      }
      const arpNotes = [293.66, 0, 0, 349.23, 0, 0, 440, 0, 392, 0, 0, 329.63, 0, 0, 293.66, 0];
      const arpFreq = arpNotes[step];
      if (arpFreq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(arpFreq, now);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.28);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + 0.3);
      }
      if (step % 2 === 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(step % 4 === 0 ? 1850 : 1400, now);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(step % 4 === 0 ? 0.022 : 0.012, now + 3e-3);
        gain.gain.exponentialRampToValueAtTime(5e-4, now + 0.03);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + 0.035);
      }
    }
    playSfx(name) {
      this.manager.unlock();
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      switch (name) {
        case "click":
          this.tone(ctx, bus, "triangle", 680, 520, 0.05, 0.18, now);
          break;
        case "loupe":
          this.tone(ctx, bus, "sine", 520, 880, 0.07, 0.2, now);
          this.tone(ctx, bus, "triangle", 1200, 960, 0.04, 0.12, now + 0.03);
          break;
        case "scan":
          this.tone(ctx, bus, "sine", 420, 960, 0.28, 0.18, now);
          this.tone(ctx, bus, "sine", 640, 1280, 0.24, 0.12, now + 0.1);
          break;
        case "uncrop":
          this.tone(ctx, bus, "triangle", 260, 520, 0.22, 0.22, now);
          this.tone(ctx, bus, "sine", 520, 780, 0.18, 0.14, now + 0.08);
          break;
        case "pin":
          this.tone(ctx, bus, "sine", 740, 1110, 0.08, 0.24, now);
          this.tone(ctx, bus, "sine", 1110, 1480, 0.1, 0.18, now + 0.06);
          break;
        case "outlet":
          this.tone(ctx, bus, "triangle", 587.33, 587.33, 0.07, 0.18, now);
          this.tone(ctx, bus, "triangle", 880, 880, 0.12, 0.2, now + 0.07);
          break;
        case "popup":
          this.tone(ctx, bus, "sine", 480, 720, 0.1, 0.16, now);
          break;
        case "stamp": {
          this.tone(ctx, bus, "sine", 165, 52, 0.16, 0.42, now);
          this.tone(ctx, bus, "square", 240, 80, 0.05, 0.16, now);
          break;
        }
        case "success":
          this.tone(ctx, bus, "triangle", 523.25, 523.25, 0.12, 0.22, now);
          this.tone(ctx, bus, "triangle", 659.25, 659.25, 0.14, 0.22, now + 0.09);
          this.tone(ctx, bus, "triangle", 783.99, 1046.5, 0.24, 0.25, now + 0.18);
          break;
        case "alert":
          this.tone(ctx, bus, "sawtooth", 260, 195, 0.18, 0.2, now);
          this.tone(ctx, bus, "sawtooth", 195, 145, 0.22, 0.2, now + 0.16);
          break;
      }
    }
    tone(ctx, bus, type, freqStart, freqEnd, duration, peakGain, startTime) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, startTime);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
      }
      gain.gain.setValueAtTime(1e-3, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.015, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(8e-4, startTime + duration);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    }
    dispose() {
      this.stopBgm();
      this.manager.dispose();
    }
  };

  // src/cases.ts
  var CONCEPT_POPUPS = {
    date_check: {
      id: "date_check",
      badge: "FORENSIC TOOL \u2022 DATE CHECK",
      title: "Reverse-Image Date Check",
      whatItIs: "A Reverse-Image Search scans a photo\u2019s visual fingerprint to find the earliest date it appeared online\u2014even if someone changed the caption.",
      realLifeTip: 'Old storm, protest, or celebration photos are often recycled as "breaking news today." Always check when a dramatic photo was first posted!',
      accent: "cyan"
    },
    uncrop: {
      id: "uncrop",
      badge: "FORENSIC TOOL \u2022 FRAME WIDENING",
      title: "Widen Frame (Uncrop)",
      whatItIs: "Cropping trims away the edges of a photo. Widening the frame restores what was hidden outside the borders.",
      realLifeTip: 'A tight crop can make 12 people look like a massive crowd or hide a movie camera crew. Always ask: "What might be just outside the frame?"',
      accent: "amber"
    },
    loupe: {
      id: "loupe",
      badge: "FORENSIC TOOL \u2022 ZOOM LOUPE",
      title: "Zoom Loupe & Artifact Inspection",
      whatItIs: "Drag or hover the Zoom Loupe to magnify fine details\u2014like background text, hands, shadows, and edges\u2014where AI generators and photo edits leave mistakes.",
      realLifeTip: "Look for melting straight lines, scrambled sign letters, extra fingers, or shadows pointing in opposite directions. Tap any clue you spot to pin it!",
      accent: "cyan"
    },
    metadata: {
      id: "metadata",
      badge: "FORENSIC TOOL \u2022 METADATA & SYNC",
      title: "Metadata & Audio-Visual Sync",
      whatItIs: "Metadata (like EXIF camera tags) records when and how a file was created. Audio-Visual Sync checks whether a speaker\u2019s lips match the sound waveform.",
      realLifeTip: "Missing camera info, AI software tags, or a voice track that drifts out of sync with a speaker\u2019s mouth are strong clues of a synthetic deepfake.",
      accent: "rose"
    },
    outlets: {
      id: "outlets",
      badge: "FORENSIC HABIT \u2022 PROVENANCE",
      title: "Two-Outlet Provenance Check",
      whatItIs: "Provenance means where a story truly came from. Professional fact-checkers cross-check breaking claims with at least TWO independent, trustworthy outlets.",
      realLifeTip: 'If a wild "breaking" claim only appears on one unknown social account and zero independent newsrooms confirm it, pause before sharing!',
      accent: "emerald"
    },
    authentic_lesson: {
      id: "authentic_lesson",
      badge: "MEDIA LITERACY TIP",
      title: "Not Everything Is Fake!",
      whatItIs: "Good verification is about finding the truth\u2014not calling everything fake. Real breaking news also needs careful checking before you publish.",
      realLifeTip: "When the date matches, the wider frame fits, details look natural, and two independent outlets confirm the event, you can safely verify it as Authentic!",
      accent: "emerald"
    }
  };
  var TUTORIAL_STEPS = [
    {
      id: "step_date",
      title: "Step 1 of 5 \u2014 Check the Date",
      instruction: "Welcome to Truth Lens! Protect Reader Trust and hit your Daily Quota (4 verified reports). Start by clicking the DATE tab and running a Reverse-Image Date Check.",
      highlightTarget: "tab-date"
    },
    {
      id: "step_pin",
      title: "Step 2 of 5 \u2014 Pin Your Evidence",
      instruction: 'Aha! This photo first appeared in 2014, not today. Click "Pin Date Finding" to attach this proof to your Evidence Pinboard.',
      highlightTarget: "btn-pin-date"
    },
    {
      id: "step_inspect",
      title: "Step 3 of 5 \u2014 Inspect with the Loupe",
      instruction: "Open the INSPECT tab, turn on the Zoom Loupe, and inspect the glowing clue hotspot on the brick wall (or click it directly) to verify the 2014 banner!",
      highlightTarget: "tab-inspect"
    },
    {
      id: "step_outlets",
      title: "Step 4 of 5 \u2014 Verify with 2 Outlets",
      instruction: "Before publishing, open the OUTLETS tab and check at least TWO independent news outlets to confirm what really happened today.",
      highlightTarget: "tab-outlets"
    },
    {
      id: "step_publish",
      title: "Step 5 of 5 \u2014 Publish Your Fact-Check",
      instruction: 'Open the REPORT tab, choose "Misleading / Out of Context" (a real 2014 photo recycled as today\u2019s news), and click Publish Fact-Check Report!',
      highlightTarget: "tab-report"
    }
  ];
  var CASES = [
    {
      id: "case_01_flood",
      caseNumber: 1,
      sceneId: "flood_2014",
      mediaType: "PHOTO",
      claimedHeadline: "BREAKING: Downtown Riverfront Floods Overnight!",
      claimedSource: "ViralPulse Now (Social Repost)",
      claimedTimestamp: "TODAY \u2022 06:14 AM",
      claimedCaption: '"Water is waist-deep on Main Street right now! Share immediately to warn commuters!"',
      initialCrop: { x: 0.04, y: 0.04, w: 0.92, h: 0.92 },
      hasDeceptiveCrop: false,
      uncropSummary: "Full frame shows the same flooded brick street and sidewalk. No hidden film crew\u2014the trick here is the DATE, not the crop.",
      uncropPinLabel: "Full street frame checked (no crop trick)",
      reverseImage: {
        foundEarlier: true,
        firstSeenDate: "Oct 14, 2014",
        originalSource: "Riverview Gazette \u2014 Old Harbor Storm Archive",
        originalContext: "Archived photo from the October 2014 coastal storm that flooded Old Harbor during the Autumn Harvest Expo.",
        similarityPct: 99,
        pinLabel: "Reverse-image match: Photo is from Oct 14, 2014"
      },
      metadata: {
        captureDate: "2014-10-14 17:42:08",
        cameraDevice: "Canon-Style DSLR (Old Harbor Press)",
        gpsLocation: "Old Harbor Brick District",
        cropStatus: "Original 96% aspect ratio",
        softwareTag: "ArchiveScan JPEG v2.1",
        audioSyncStatus: "N/A \u2014 Still Image",
        isSuspicious: true,
        suspiciousReason: "EXIF capture timestamp is from October 2014\u2014not today."
      },
      visualClues: [
        {
          id: "clue_banner_2014",
          label: "2014 Harvest Banner",
          shortTag: "2014 BANNER",
          description: 'Magnifying the brick storefront reveals a faded banner reading "AUTUMN HARVEST EXPO 2014".',
          x: 0.72,
          y: 0.34,
          radius: 0.085,
          category: "date"
        }
      ],
      outlets: [
        {
          id: "mcw_1",
          outletName: "Metro Civic Wire",
          tagline: "Regional Public Newsroom",
          stance: "contradicts",
          headline: "Riverfront Dry & Clear This Morning",
          summary: "City water gauges are normal and all downtown streets are dry. No flood advisories are active today.",
          timestamp: "TODAY \u2022 06:30 AM"
        },
        {
          id: "hd_1",
          outletName: "Harborline Dispatch",
          tagline: "Local Investigative Desk",
          stance: "contradicts",
          headline: "Viral Flood Photo Is From 2014 Storm",
          summary: "Our archive team matched the blue delivery van and brick storefront to the October 2014 harbor storm.",
          timestamp: "TODAY \u2022 06:42 AM"
        },
        {
          id: "ifl_1",
          outletName: "Independent Fact Lab",
          tagline: "Non-Profit Verification Hub",
          stance: "contradicts",
          headline: "Recycled Archive Image Flagged",
          summary: 'Real photograph from 2014 being reposted with a false "breaking today" caption.',
          timestamp: "TODAY \u2022 06:50 AM"
        }
      ],
      correctVerdict: "misleading",
      verdictExplanation: 'This is a real photo, but it was taken during a 2014 storm\u2014not today! Recycling old photos as breaking news is a classic "Misleading / Out of Context" trick.',
      keyTakeaway: "Always run a Reverse-Image Date Check before sharing dramatic breaking-weather posts."
    },
    {
      id: "case_02_rally",
      caseNumber: 2,
      sceneId: "rally_crop",
      mediaType: "PHOTO",
      claimedHeadline: "MASSIVE 10,000-Person Rally Fills Civic Plaza!",
      claimedSource: "CivicBuzz Stream",
      claimedTimestamp: "TODAY \u2022 09:30 AM",
      claimedCaption: '"Unbelievable turnout\u2014the entire plaza is packed shoulder to shoulder!"',
      initialCrop: { x: 0.33, y: 0.27, w: 0.34, h: 0.44 },
      hasDeceptiveCrop: true,
      uncropSummary: "Widening the frame reveals an almost empty gray parking lot! Only 12 actors are huddled together in front of studio lights and a boom microphone.",
      uncropPinLabel: "Uncrop reveals empty parking lot & small film crew",
      reverseImage: {
        foundEarlier: false,
        firstSeenDate: "Today \u2022 09:28 AM",
        originalSource: "No earlier archive matches found",
        originalContext: "This photo was taken today, so the date is real\u2014try widening the frame to check the full context!",
        similarityPct: 0,
        pinLabel: "Photo was taken today (no older archive match)"
      },
      metadata: {
        captureDate: "TODAY \u2022 08:50:19",
        cameraDevice: "CinemaPro 4K Still Grab",
        gpsLocation: "Studio Lot B (Westside)",
        cropStatus: "HEAVILY CROPPED \u2014 Showing only 28% of frame",
        softwareTag: "QuickCrop Editor",
        audioSyncStatus: "N/A \u2014 Still Image",
        isSuspicious: true,
        suspiciousReason: "Image was heavily cropped (28% of original) and GPS says Studio Lot B, not Civic Plaza."
      },
      visualClues: [
        {
          id: "clue_film_crew",
          label: "Studio Boom Mic & Light Rig",
          shortTag: "FILM CREW",
          description: "Outside the tight crop, a crew member holds a boom microphone beside a tripod studio light.",
          x: 0.82,
          y: 0.48,
          radius: 0.09,
          requiresUncrop: true,
          category: "context"
        },
        {
          id: "clue_permit_sign",
          label: '"Film Permit \u2014 Set B" Sign',
          shortTag: "SET B SIGN",
          description: 'A yellow curb sign on the left reads "COMMERCIAL FILM PERMIT \u2014 SET B", proving this is a small ad shoot.',
          x: 0.16,
          y: 0.62,
          radius: 0.085,
          requiresUncrop: true,
          category: "text"
        }
      ],
      outlets: [
        {
          id: "mcw_2",
          outletName: "Metro Civic Wire",
          tagline: "Regional Public Newsroom",
          stance: "contradicts",
          headline: "Civic Plaza Quiet With No Rally Today",
          summary: "Reporters at Civic Plaza confirmed normal morning foot traffic and zero scheduled demonstrations.",
          timestamp: "TODAY \u2022 09:45 AM"
        },
        {
          id: "hd_2",
          outletName: "Harborline Dispatch",
          tagline: "Local Investigative Desk",
          stance: "contradicts",
          headline: "Ad Agency Filmed 12-Person Promo in Lot B",
          summary: "City permit logs show BrightSpark Ads reserved Parking Lot B from 8\u201310 AM for a 12-extra commercial.",
          timestamp: "TODAY \u2022 09:52 AM"
        },
        {
          id: "ifl_2",
          outletName: "Independent Fact Lab",
          tagline: "Non-Profit Verification Hub",
          stance: "contradicts",
          headline: "Tight Crop Exaggerates Crowd Size",
          summary: "Zooming in tightly on a small group hides the empty lot and film crew around them.",
          timestamp: "TODAY \u2022 09:58 AM"
        }
      ],
      correctVerdict: "misleading",
      verdictExplanation: "Even though the photo was taken today, a tight crop hid the empty parking lot and film crew to make 12 actors look like 10,000 people!",
      keyTakeaway: "Tight crops can completely change a photo\u2019s meaning. Always look for wider angles and context.",
      introConceptId: "uncrop"
    },
    {
      id: "case_03_solar",
      caseNumber: 3,
      sceneId: "solar_high",
      mediaType: "PHOTO",
      claimedHeadline: "Solar Microgrid Canopy Opens at Pinecrest High!",
      claimedSource: "Pinecrest School District Press",
      claimedTimestamp: "TODAY \u2022 11:05 AM",
      claimedCaption: '"Students and Principal Morales cut the ribbon on the new student-designed solar canopy in the main courtyard."',
      initialCrop: { x: 0.08, y: 0.06, w: 0.84, h: 0.86 },
      hasDeceptiveCrop: false,
      uncropSummary: "Widening the frame shows the full Pinecrest High courtyard, bleachers, trees, and a local news van\u2014100% consistent with the story!",
      uncropPinLabel: "Wider frame confirms school courtyard & news van",
      reverseImage: {
        foundEarlier: false,
        firstSeenDate: "Today \u2022 11:02 AM",
        originalSource: "Pinecrest District Media Portal",
        originalContext: "Original photograph first published 3 minutes ago by the official school district press office.",
        similarityPct: 0,
        pinLabel: "Original photo published today by school district"
      },
      metadata: {
        captureDate: "TODAY \u2022 10:55:12",
        cameraDevice: "ProLens Mirrorless M5",
        gpsLocation: "Pinecrest High Main Courtyard",
        cropStatus: "Standard 92% press crop",
        softwareTag: "Camera Original RAW -> JPG",
        audioSyncStatus: "N/A \u2014 Still Image",
        isSuspicious: false,
        suspiciousReason: "All EXIF metadata (date, GPS, camera) matches the claimed ceremony."
      },
      visualClues: [
        {
          id: "clue_crisp_banner",
          label: "Crisp Legible School Banner",
          shortTag: "CLEAR TEXT",
          description: 'Under the Zoom Loupe, the banner text "PINECREST SOLAR LAB" is sharp, evenly spaced, and free of AI glitches.',
          x: 0.5,
          y: 0.27,
          radius: 0.09,
          category: "text"
        },
        {
          id: "clue_consistent_shadows",
          label: "Consistent Natural Shadows",
          shortTag: "REAL SHADOWS",
          description: "Shadows from the canopy posts, students, and trees all angle consistently toward the northeast.",
          x: 0.65,
          y: 0.78,
          radius: 0.09,
          category: "lighting"
        }
      ],
      outlets: [
        {
          id: "mcw_3",
          outletName: "Metro Civic Wire",
          tagline: "Regional Public Newsroom",
          stance: "corroborates",
          headline: "Pinecrest High Launches Student Solar Microgrid",
          summary: "Our education reporter attended the 10:55 AM ribbon-cutting ceremony in Pinecrest High\u2019s courtyard.",
          timestamp: "TODAY \u2022 11:12 AM"
        },
        {
          id: "hd_3",
          outletName: "Harborline Dispatch",
          tagline: "Local Investigative Desk",
          stance: "corroborates",
          headline: "Clean Energy Milestone at Pinecrest Courtyard",
          summary: "District officials and engineering students unveiled the 40-panel solar canopy this morning.",
          timestamp: "TODAY \u2022 11:18 AM"
        },
        {
          id: "ifl_3",
          outletName: "Independent Fact Lab",
          tagline: "Non-Profit Verification Hub",
          stance: "corroborates",
          headline: "Verified Authentic Local Event",
          summary: "EXIF date, natural lighting, ungarbled signage, and multiple on-site reporters confirm authenticity.",
          timestamp: "TODAY \u2022 11:20 AM"
        }
      ],
      correctVerdict: "authentic",
      verdictExplanation: "Every check lines up! The photo is original from today, the lighting and text are natural, metadata matches, and two independent outlets were on-site.",
      keyTakeaway: "Verification isn\u2019t just about spotting fakes\u2014it\u2019s how we confirm real news we can trust.",
      introConceptId: "authentic_lesson"
    },
    {
      id: "case_04_jellyfish",
      caseNumber: 4,
      sceneId: "jellyfish_ai",
      mediaType: "PHOTO",
      claimedHeadline: "UNREAL: Giant Glowing Jellyfish Floats Over Harbor Bridge!",
      claimedSource: "SkyWatch Viral Clips",
      claimedTimestamp: "TODAY \u2022 01:40 PM",
      claimedCaption: '"Caught this glowing sea creature hovering over the bridge! Nobody can explain it!"',
      initialCrop: { x: 0.03, y: 0.03, w: 0.94, h: 0.94 },
      hasDeceptiveCrop: false,
      uncropSummary: "Full frame shows the entire bridge and bay\u2014no hidden props. Inspect closely with the Zoom Loupe for synthetic AI artifacts!",
      uncropPinLabel: "Full bridge frame checked\u2014inspect details closely",
      reverseImage: {
        foundEarlier: false,
        firstSeenDate: "Today \u2022 01:36 PM",
        originalSource: "Anonymous social upload (4 min ago)",
        originalContext: "Brand-new image with no newsroom origin. Brand-new doesn\u2019t mean real\u2014AI images are also brand-new!",
        similarityPct: 0,
        pinLabel: "No prior archive\u2014uploaded by anonymous account"
      },
      metadata: {
        captureDate: "MISSING / STRIPPED",
        cameraDevice: "None (No Camera Sensor Data)",
        gpsLocation: "Unavailable",
        cropStatus: "Square-to-Wide AI Upscale",
        softwareTag: "SynthDiffuser v4.2 (AI Generator)",
        audioSyncStatus: "N/A \u2014 Still Image",
        isSuspicious: true,
        suspiciousReason: 'Camera EXIF data is completely missing and software metadata flags "SynthDiffuser v4.2".'
      },
      visualClues: [
        {
          id: "clue_melting_cables",
          label: "Melting Bridge Cables",
          shortTag: "MELTING LINES",
          description: "Under the Zoom Loupe, the steel suspension cables bend and melt like wavy noodles instead of hanging straight.",
          x: 0.25,
          y: 0.37,
          radius: 0.085,
          category: "texture"
        },
        {
          id: "clue_garbled_sign",
          label: "Garbled AI Highway Sign",
          shortTag: "GARBLED TEXT",
          description: 'The green road sign displays scrambled nonsense glyphs ("H4R8\xD8R 8R1D6\u039E")\u2014a classic AI generation error.',
          x: 0.78,
          y: 0.65,
          radius: 0.085,
          category: "text"
        },
        {
          id: "clue_shadow_mismatch",
          label: "Impossible Lighting & Shadows",
          shortTag: "BAD SHADOWS",
          description: "The glowing neon jellyfish casts zero light onto the water below, and boardwalk shadows point in opposite directions!",
          x: 0.52,
          y: 0.79,
          radius: 0.09,
          category: "lighting"
        }
      ],
      outlets: [
        {
          id: "mcw_4",
          outletName: "Metro Civic Wire",
          tagline: "Regional Public Newsroom",
          stance: "contradicts",
          headline: "Harbor Bridge Cameras Show Clear Skies",
          summary: "Live DOT bridge cameras show normal afternoon traffic and clear skies\u2014zero floating objects.",
          timestamp: "TODAY \u2022 01:48 PM"
        },
        {
          id: "hd_4",
          outletName: "Harborline Dispatch",
          tagline: "Local Investigative Desk",
          stance: "contradicts",
          headline: "Port Authority Confirms Viral Image Is Fake",
          summary: "No mariners, pilots, or commuters reported anything unusual over the harbor today.",
          timestamp: "TODAY \u2022 01:52 PM"
        },
        {
          id: "ifl_4",
          outletName: "Independent Fact Lab",
          tagline: "Non-Profit Verification Hub",
          stance: "contradicts",
          headline: "AI-Generated Image Detected",
          summary: "Warped bridge cables, garbled sign letters, and missing camera metadata confirm synthetic generation.",
          timestamp: "TODAY \u2022 01:55 PM"
        }
      ],
      correctVerdict: "fabricated",
      verdictExplanation: "This entire scene was generated by AI! Melting bridge cables, garbled sign text, impossible shadows, and missing camera EXIF prove it is Fabricated / Synthetic.",
      keyTakeaway: "When an image looks jaw-dropping, zoom in on background lines, text signs, and reflections!",
      introConceptId: "loupe"
    },
    {
      id: "case_05_deepfake",
      caseNumber: 5,
      sceneId: "deepfake_press",
      mediaType: "VIDEO CLIP",
      claimedHeadline: "Transit Director Announces Free Hover-Buses Tomorrow!",
      claimedSource: "MetroLeak Clips",
      claimedTimestamp: "TODAY \u2022 03:20 PM",
      claimedCaption: '"Watch Director Elena Vance announce that all city buses will be replaced with free hover-buses at dawn!"',
      initialCrop: { x: 0.03, y: 0.03, w: 0.94, h: 0.94 },
      hasDeceptiveCrop: false,
      uncropSummary: "Full broadcast frame shows the studio podium and lower-third ticker. Check the Zoom Loupe AND the Audio-Visual Sync readout!",
      uncropPinLabel: "Full studio frame checked\u2014inspect face & audio sync",
      reverseImage: {
        foundEarlier: true,
        firstSeenDate: "3 Weeks Ago (Dec 1)",
        originalSource: "City Channel \u2014 Routine Transit Budget Briefing",
        originalContext: "The podium video frame matches a routine budget meeting from 3 weeks ago\u2014someone swapped the face movement and audio!",
        similarityPct: 91,
        pinLabel: "Base podium clip recycled from Dec 1 budget meeting"
      },
      metadata: {
        captureDate: "RE-ENCODED TODAY \u2022 03:11 PM",
        cameraDevice: "Stripped (Re-rendered MP4)",
        gpsLocation: "None",
        cropStatus: "16:9 Broadcast Re-encode",
        softwareTag: "FaceSwapNet + VoiceClone Synth",
        audioSyncStatus: "ALERT: +340ms Lip-Sync Drift & Voice-Clone Spike (4.2 kHz)",
        isSuspicious: true,
        suspiciousReason: "Lip-sync lags 340ms behind speech peaks, and audio spectrum shows synthetic voice-cloning artifacts."
      },
      visualClues: [
        {
          id: "clue_skin_warp",
          label: "Jawline Skin Warping & Halo",
          shortTag: "SKIN WARP",
          description: "Magnifying the jawline and glasses reveals a blurry, shimmering mask boundary where a deepfake face was pasted on.",
          x: 0.5,
          y: 0.36,
          radius: 0.085,
          category: "texture"
        },
        {
          id: "clue_six_fingers",
          label: "Distorted 6-Finger Hand & Seal",
          shortTag: "6 FINGERS",
          description: 'The hand resting on the podium has 6 warped fingers, and the podium seal text is scrambled ("M\u039ETR\xD8 TR4NS1T").',
          x: 0.62,
          y: 0.67,
          radius: 0.09,
          category: "texture"
        },
        {
          id: "clue_audio_sync",
          label: "Audio-Visual Lip-Sync Drift",
          shortTag: "SYNC DRIFT",
          description: "The live audio waveform spikes loudly while the speaker\u2019s mouth is closed (+340ms splice mismatch).",
          x: 0.5,
          y: 0.89,
          radius: 0.09,
          category: "audio"
        }
      ],
      outlets: [
        {
          id: "mcw_5",
          outletName: "Metro Civic Wire",
          tagline: "Regional Public Newsroom",
          stance: "contradicts",
          headline: "Transit Agency Debunks Viral Hover-Bus Clip",
          summary: "Director Elena Vance did not hold a briefing today; the agency confirmed no hover-bus program exists.",
          timestamp: "TODAY \u2022 03:32 PM"
        },
        {
          id: "hd_5",
          outletName: "Harborline Dispatch",
          tagline: "Local Investigative Desk",
          stance: "contradicts",
          headline: "Audio Lab Flags Synthetic Voice Clone",
          summary: "Forensic analysts matched the backdrop to a Dec 1 budget meeting and detected a cloned voice track.",
          timestamp: "TODAY \u2022 03:38 PM"
        },
        {
          id: "ifl_5",
          outletName: "Independent Fact Lab",
          tagline: "Non-Profit Verification Hub",
          stance: "contradicts",
          headline: "Deepfake Video Confirmed",
          summary: "Jawline blending artifacts, lip-sync drift, and agency denial confirm this clip is fabricated.",
          timestamp: "TODAY \u2022 03:41 PM"
        }
      ],
      correctVerdict: "fabricated",
      verdictExplanation: "This clip is a synthetic deepfake! Someone took an old budget meeting video and added an AI-warped face and cloned voice track with noticeable lip-sync drift.",
      keyTakeaway: "In suspicious video clips, watch the jawline, hands, and whether the mouth matches the sound\u2014then check two independent outlets!",
      introConceptId: "metadata"
    }
  ];

  // src/sceneRenderer.ts
  var SCENE_W = 960;
  var SCENE_H = 540;
  var EvidenceRenderer = class {
    offscreen;
    offCtx;
    constructor() {
      this.offscreen = document.createElement("canvas");
      this.offscreen.width = SCENE_W;
      this.offscreen.height = SCENE_H;
      const ctx = this.offscreen.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D offscreen context");
      }
      this.offCtx = ctx;
    }
    /** Computes the current visible normalized rectangle in full-scene coordinates */
    getCurrentCropRect(caseData, cropProgress) {
      const t = easeOutCubic(Math.max(0, Math.min(1, cropProgress)));
      const ic = caseData.initialCrop;
      return {
        x: ic.x * (1 - t),
        y: ic.y * (1 - t),
        w: ic.w + (1 - ic.w) * t,
        h: ic.h + (1 - ic.h) * t
      };
    }
    /** Converts a canvas-normalized point (0..1) into full-scene normalized coordinates (0..1) */
    viewToScene(nx, ny, caseData, cropProgress) {
      const crop = this.getCurrentCropRect(caseData, cropProgress);
      return {
        x: crop.x + nx * crop.w,
        y: crop.y + ny * crop.h
      };
    }
    /** Converts a full-scene normalized point (0..1) into canvas-normalized coordinates (0..1) */
    sceneToView(sx, sy, caseData, cropProgress) {
      const crop = this.getCurrentCropRect(caseData, cropProgress);
      return {
        x: (sx - crop.x) / crop.w,
        y: (sy - crop.y) / crop.h
      };
    }
    /** Returns the visual clue under a canvas-normalized coordinate, if any */
    hitTestClue(viewNx, viewNy, caseData, cropProgress) {
      const scenePt = this.viewToScene(viewNx, viewNy, caseData, cropProgress);
      let best = null;
      let bestDist = Infinity;
      for (const clue of caseData.visualClues) {
        if (clue.requiresUncrop && cropProgress < 0.7) continue;
        const dx = scenePt.x - clue.x;
        const dy = (scenePt.y - clue.y) * (SCENE_H / SCENE_W);
        const dist = Math.hypot(dx, dy);
        if (dist <= clue.radius * 1.15 && dist < bestDist) {
          best = clue;
          bestDist = dist;
        }
      }
      return best;
    }
    render(canvas, state) {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      if (w === 0 || h === 0) return;
      this.drawScene(this.offCtx, state.caseData.sceneId, state.time);
      const crop = this.getCurrentCropRect(state.caseData, state.cropProgress);
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(
        this.offscreen,
        crop.x * SCENE_W,
        crop.y * SCENE_H,
        crop.w * SCENE_W,
        crop.h * SCENE_H,
        0,
        0,
        w,
        h
      );
      if (state.caseData.hasDeceptiveCrop && state.cropProgress > 0.15) {
        const ic = state.caseData.initialCrop;
        const tl = this.sceneToView(ic.x, ic.y, state.caseData, state.cropProgress);
        const br = this.sceneToView(ic.x + ic.w, ic.y + ic.h, state.caseData, state.cropProgress);
        const rx = tl.x * w;
        const ry = tl.y * h;
        const rw = (br.x - tl.x) * w;
        const rh = (br.y - tl.y) * h;
        ctx.save();
        ctx.strokeStyle = "rgba(245, 158, 11, 0.85)";
        ctx.lineWidth = Math.max(2, w * 25e-4);
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        const badgeW = Math.min(rw, 165);
        ctx.fillRect(rx, Math.max(6, ry - 22), badgeW, 20);
        ctx.fillStyle = "#fbbf24";
        ctx.font = `700 ${Math.max(10, Math.round(w * 0.013))}px "SpaceMono", monospace`;
        ctx.fillText("ORIGINAL TIGHT CROP", rx + 6, Math.max(20, ry - 8));
        ctx.restore();
      }
      this.drawViewfinderOverlay(ctx, w, h, state);
      this.drawClueMarkers(ctx, w, h, state);
      if (state.scanProgress >= 0 && state.scanProgress <= 1) {
        const scanY = state.scanProgress * h;
        ctx.save();
        const grad = ctx.createLinearGradient(0, scanY - 48, 0, scanY + 12);
        grad.addColorStop(0, "rgba(34, 211, 238, 0)");
        grad.addColorStop(0.78, "rgba(34, 211, 238, 0.25)");
        grad.addColorStop(1, "rgba(34, 211, 238, 0.85)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, scanY - 48, w, 60);
        ctx.strokeStyle = "#67e8f9";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, scanY);
        ctx.lineTo(w, scanY);
        ctx.stroke();
        ctx.strokeStyle = "rgba(34, 211, 238, 0.16)";
        ctx.lineWidth = 1;
        for (let gx = 40; gx < w; gx += 40) {
          ctx.beginPath();
          ctx.moveTo(gx, Math.max(0, scanY - 48));
          ctx.lineTo(gx, scanY);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (state.loupeActive) {
        const lx = (state.pointerInside ? state.pointerNormX : 0.52) * w;
        const ly = (state.pointerInside ? state.pointerNormY : 0.48) * h;
        this.drawZoomLoupe(ctx, w, h, lx, ly, state);
      }
    }
    drawViewfinderOverlay(ctx, w, h, state) {
      ctx.save();
      const pad = 12;
      const len = 16;
      ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
      ctx.lineWidth = 2;
      const corners = [
        [pad, pad, 1, 1],
        [w - pad, pad, -1, 1],
        [pad, h - pad, 1, -1],
        [w - pad, h - pad, -1, -1]
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * len, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * len);
        ctx.stroke();
      }
      const fontSize = Math.max(11, Math.round(w * 0.015));
      ctx.font = `700 ${fontSize}px "SpaceMono", monospace`;
      const stampText = `${state.caseData.mediaType} \u2022 ${state.caseData.claimedTimestamp}`;
      const textW = ctx.measureText(stampText).width;
      ctx.fillStyle = "rgba(9, 14, 24, 0.78)";
      ctx.fillRect(pad + 6, pad + 6, textW + 16, fontSize + 12);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
      ctx.lineWidth = 1;
      ctx.strokeRect(pad + 6, pad + 6, textW + 16, fontSize + 12);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(stampText, pad + 14, pad + 6 + fontSize + 2);
      ctx.restore();
    }
    drawClueMarkers(ctx, w, h, state) {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 4.2);
      for (const clue of state.caseData.visualClues) {
        if (clue.requiresUncrop && state.cropProgress < 0.7) continue;
        const vp = this.sceneToView(clue.x, clue.y, state.caseData, state.cropProgress);
        if (vp.x < 0.02 || vp.x > 0.98 || vp.y < 0.02 || vp.y > 0.98) continue;
        const px = vp.x * w;
        const py = vp.y * h;
        const isPinned = state.pinnedClueIds.has(clue.id);
        const isHovered = state.hoveredClueId === clue.id;
        ctx.save();
        if (isPinned) {
          ctx.beginPath();
          ctx.arc(px, py, 16, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(16, 185, 129, 0.22)";
          ctx.fill();
          ctx.strokeStyle = "#10b981";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(px - 6, py);
          ctx.lineTo(px - 1, py + 5);
          ctx.lineTo(px + 7, py - 5);
          ctx.strokeStyle = "#a7f3d0";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          const tag = clue.shortTag;
          ctx.font = `700 ${Math.max(10, Math.round(w * 0.013))}px "SpaceMono", monospace`;
          const tw = ctx.measureText(tag).width + 12;
          const tx = Math.max(8, Math.min(w - tw - 8, px - tw / 2));
          const ty = py + 22 > h - 24 ? py - 38 : py + 20;
          ctx.fillStyle = "rgba(6, 78, 59, 0.92)";
          ctx.fillRect(tx, ty, tw, 19);
          ctx.strokeStyle = "#34d399";
          ctx.lineWidth = 1;
          ctx.strokeRect(tx, ty, tw, 19);
          ctx.fillStyle = "#ecfdf5";
          ctx.fillText(tag, tx + 6, ty + 13);
        } else {
          const baseAlpha = state.loupeActive || isHovered ? 0.9 : 0.58;
          const r = (isHovered ? 20 : 15) + pulse * 4;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.strokeStyle = isHovered ? `rgba(251, 191, 36, ${baseAlpha})` : `rgba(34, 211, 238, ${baseAlpha * (0.65 + 0.35 * pulse)})`;
          ctx.lineWidth = isHovered ? 2.5 : 2;
          ctx.setLineDash([5, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fillStyle = isHovered ? "#fbbf24" : "#22d3ee";
          ctx.fill();
          if (isHovered) {
            const tip = `TAP TO PIN: ${clue.shortTag}`;
            ctx.font = `700 ${Math.max(10, Math.round(w * 0.013))}px "SpaceMono", monospace`;
            const tw = ctx.measureText(tip).width + 14;
            const tx = Math.max(8, Math.min(w - tw - 8, px - tw / 2));
            const ty = py - 34 < 8 ? py + 26 : py - 34;
            ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
            ctx.fillRect(tx, ty, tw, 21);
            ctx.strokeStyle = "#fbbf24";
            ctx.lineWidth = 1.2;
            ctx.strokeRect(tx, ty, tw, 21);
            ctx.fillStyle = "#fde68a";
            ctx.fillText(tip, tx + 7, ty + 14);
          }
        }
        ctx.restore();
      }
    }
    drawZoomLoupe(ctx, w, h, lx, ly, state) {
      const radius = Math.max(54, Math.min(92, Math.min(w, h) * 0.21));
      const zoom = 2.45;
      const scenePt = this.viewToScene(lx / w, ly / h, state.caseData, state.cropProgress);
      const crop = this.getCurrentCropRect(state.caseData, state.cropProgress);
      const srcW = radius * 2 * (crop.w * SCENE_W) / (w * zoom);
      const srcH = radius * 2 * (crop.h * SCENE_H) / (h * zoom);
      const sx = scenePt.x * SCENE_W - srcW / 2;
      const sy = scenePt.y * SCENE_H - srcH / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, radius + 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(lx, ly, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#090f1d";
      ctx.fillRect(lx - radius, ly - radius, radius * 2, radius * 2);
      ctx.drawImage(
        this.offscreen,
        sx,
        sy,
        srcW,
        srcH,
        lx - radius,
        ly - radius,
        radius * 2,
        radius * 2
      );
      ctx.strokeStyle = "rgba(34, 211, 238, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx - radius, ly);
      ctx.lineTo(lx - 12, ly);
      ctx.moveTo(lx + 12, ly);
      ctx.lineTo(lx + radius, ly);
      ctx.moveTo(lx, ly - radius);
      ctx.lineTo(lx, ly - 12);
      ctx.moveTo(lx, ly + 12);
      ctx.lineTo(lx, ly + radius);
      ctx.stroke();
      const glassGrad = ctx.createRadialGradient(
        lx - radius * 0.3,
        ly - radius * 0.3,
        radius * 0.1,
        lx,
        ly,
        radius
      );
      glassGrad.addColorStop(0, "rgba(255, 255, 255, 0.12)");
      glassGrad.addColorStop(0.7, "rgba(34, 211, 238, 0.03)");
      glassGrad.addColorStop(1, "rgba(34, 211, 238, 0.24)");
      ctx.fillStyle = glassGrad;
      ctx.fillRect(lx - radius, ly - radius, radius * 2, radius * 2);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, radius, 0, Math.PI * 2);
      ctx.strokeStyle = state.hoveredClueId ? "#fbbf24" : "#22d3ee";
      ctx.lineWidth = 3.5;
      ctx.stroke();
      const badge = state.hoveredClueId ? "CLUE DETECTED \u2022 TAP" : "2.4\xD7 LOUPE";
      ctx.font = '700 11px "SpaceMono", monospace';
      const bw = ctx.measureText(badge).width + 12;
      const bx = Math.max(8, Math.min(w - bw - 8, lx - bw / 2));
      const by = ly + radius + 8 > h - 22 ? ly - radius - 26 : ly + radius + 6;
      ctx.fillStyle = "rgba(9, 14, 24, 0.92)";
      ctx.fillRect(bx, by, bw, 18);
      ctx.strokeStyle = state.hoveredClueId ? "#fbbf24" : "#22d3ee";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, 18);
      ctx.fillStyle = state.hoveredClueId ? "#fde68a" : "#67e8f9";
      ctx.fillText(badge, bx + 6, by + 13);
      ctx.restore();
    }
    drawScene(ctx, sceneId, time) {
      switch (sceneId) {
        case "flood_2014":
          this.drawFlood2014(ctx, time);
          break;
        case "rally_crop":
          this.drawRallyCrop(ctx, time);
          break;
        case "solar_high":
          this.drawSolarHigh(ctx, time);
          break;
        case "jellyfish_ai":
          this.drawJellyfishAI(ctx, time);
          break;
        case "deepfake_press":
          this.drawDeepfakePress(ctx, time);
          break;
      }
    }
    // =========================================================================
    // SCENE 1: 2014 HARBOR FLOOD (Recycled Photo)
    // =========================================================================
    drawFlood2014(ctx, time) {
      const sky = ctx.createLinearGradient(0, 0, 0, 310);
      sky.addColorStop(0, "#162033");
      sky.addColorStop(0.6, "#2b3a55");
      sky.addColorStop(1, "#475569");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(120 + i * 165, 70 + i % 2 * 28, 120, 32, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#4a2e2b";
      ctx.fillRect(0, 95, 290, 260);
      ctx.fillStyle = "#362120";
      ctx.fillRect(275, 95, 20, 260);
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? "#f59e0b" : "#1e293b";
          ctx.fillRect(36 + col * 78, 130 + row * 85, 48, 56);
          ctx.strokeStyle = "#1e1b18";
          ctx.lineWidth = 3;
          ctx.strokeRect(36 + col * 78, 130 + row * 85, 48, 56);
        }
      }
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(295, 170, 250, 185);
      ctx.fillStyle = "#334155";
      ctx.fillRect(320, 145, 85, 210);
      ctx.fillRect(430, 190, 95, 165);
      ctx.fillStyle = "#5c342e";
      ctx.fillRect(545, 80, 415, 275);
      ctx.strokeStyle = "rgba(20, 10, 10, 0.25)";
      ctx.lineWidth = 1.5;
      for (let by = 92; by < 345; by += 18) {
        ctx.beginPath();
        ctx.moveTo(545, by);
        ctx.lineTo(960, by);
        ctx.stroke();
      }
      ctx.fillStyle = "#1e3a5f";
      ctx.fillRect(565, 235, 360, 26);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(580, 261, 330, 88);
      ctx.fillStyle = "rgba(251, 191, 36, 0.45)";
      ctx.fillRect(600, 272, 120, 68);
      ctx.fillRect(750, 272, 135, 68);
      ctx.save();
      ctx.fillStyle = "#e7dcc5";
      ctx.fillRect(592, 142, 206, 74);
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 3;
      ctx.strokeRect(596, 146, 198, 66);
      ctx.fillStyle = "#7c2d12";
      ctx.font = '700 15px "ChakraPetch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("AUTUMN HARVEST", 695, 168);
      ctx.fillStyle = "#b45309";
      ctx.font = '700 14px "ChakraPetch", sans-serif';
      ctx.fillText("STREET EXPO", 695, 186);
      ctx.fillStyle = "#991b1b";
      ctx.font = '700 20px "SpaceMono", monospace';
      ctx.fillText("OCT 2014", 695, 207);
      ctx.restore();
      const water = ctx.createLinearGradient(0, 340, 0, SCENE_H);
      water.addColorStop(0, "#1e3a52");
      water.addColorStop(0.5, "#172d40");
      water.addColorStop(1, "#0c1a26");
      ctx.fillStyle = water;
      ctx.fillRect(0, 340, SCENE_W, 200);
      ctx.save();
      for (let i = 0; i < 24; i++) {
        const rx = (i * 73 + time * 14) % (SCENE_W + 80) - 40;
        const ry = 355 + i % 7 * 26;
        ctx.strokeStyle = "rgba(148, 197, 232, 0.2)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + 46 + i % 3 * 18, ry);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(251, 191, 36, 0.16)";
      for (let r = 0; r < 10; r++) {
        const wobble = Math.sin(time * 2.5 + r) * 8;
        ctx.fillRect(508 + wobble, 355 + r * 17, 36 - r * 1.4, 7);
      }
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "#2563eb";
      ctx.beginPath();
      ctx.roundRect(185, 262, 235, 118, [16, 26, 6, 6]);
      ctx.fill();
      ctx.fillStyle = "#93c5fd";
      ctx.fillRect(195, 318, 220, 12);
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(338, 276, 68, 42, 6);
      ctx.fill();
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(210, 276, 110, 36);
      ctx.fillStyle = "#e0f2fe";
      ctx.font = '700 11px "ChakraPetch", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("HARBOR BAKERY", 265, 298);
      ctx.textAlign = "left";
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(410, 336, 12, 16);
      const beam = ctx.createLinearGradient(422, 344, 560, 360);
      beam.addColorStop(0, "rgba(254, 240, 138, 0.45)");
      beam.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(422, 334);
      ctx.lineTo(560, 315);
      ctx.lineTo(560, 385);
      ctx.lineTo(422, 356);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#173044";
      ctx.fillRect(170, 368, 275, 26);
      ctx.strokeStyle = "rgba(186, 230, 253, 0.5)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(175, 370);
      ctx.quadraticCurveTo(300, 362, 435, 370);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(520, 95, 10, 255);
      ctx.fillRect(500, 95, 38, 8);
      const glow = ctx.createRadialGradient(508, 108, 4, 508, 108, 72);
      glow.addColorStop(0, "rgba(254, 243, 199, 0.95)");
      glow.addColorStop(0.35, "rgba(251, 191, 36, 0.35)");
      glow.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(508, 108, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.strokeStyle = "rgba(203, 213, 225, 0.25)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 65; i++) {
        const rx = (i * 53 + time * 110) % (SCENE_W + 60) - 30;
        const ry = (i * 89 + time * 320) % (SCENE_H + 60) - 30;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 22);
        ctx.stroke();
      }
      ctx.restore();
    }
    // =========================================================================
    // SCENE 2: TIGHT CROP RALLY (12 Actors in an Empty Parking Lot)
    // =========================================================================
    drawRallyCrop(ctx, time) {
      const sky = ctx.createLinearGradient(0, 0, 0, 230);
      sky.addColorStop(0, "#64748b");
      sky.addColorStop(1, "#cbd5e1");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, SCENE_W, 230);
      ctx.fillStyle = "#475569";
      ctx.fillRect(0, 175, SCENE_W, 65);
      ctx.fillStyle = "#334155";
      ctx.fillRect(45, 130, 210, 105);
      ctx.fillRect(720, 120, 215, 115);
      ctx.fillStyle = "#64748b";
      ctx.font = '700 14px "SpaceMono", monospace';
      ctx.fillText("LOT B WAREHOUSE", 78, 168);
      const lot = ctx.createLinearGradient(0, 230, 0, SCENE_H);
      lot.addColorStop(0, "#475569");
      lot.addColorStop(1, "#1e293b");
      ctx.fillStyle = lot;
      ctx.fillRect(0, 230, SCENE_W, 310);
      ctx.strokeStyle = "rgba(226, 232, 240, 0.35)";
      ctx.lineWidth = 4;
      for (const x of [90, 200, 310, 650, 760, 870]) {
        ctx.beginPath();
        ctx.moveTo(x, 260);
        ctx.lineTo(x + (x < 480 ? -55 : 55), 510);
        ctx.stroke();
      }
      for (const [cx, cy] of [
        [115, 425],
        [255, 390],
        [710, 395],
        [885, 440]
      ]) {
        ctx.fillStyle = "#ea580c";
        ctx.beginPath();
        ctx.moveTo(cx, cy - 30);
        ctx.lineTo(cx - 14, cy);
        ctx.lineTo(cx + 14, cy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(cx - 7, cy - 16, 14, 5);
      }
      ctx.save();
      ctx.fillStyle = "#334155";
      ctx.fillRect(148, 355, 10, 80);
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.roundRect(78, 285, 152, 82, 6);
      ctx.fill();
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 3;
      ctx.strokeRect(83, 290, 142, 72);
      ctx.fillStyle = "#0f172a";
      ctx.textAlign = "center";
      ctx.font = '700 13px "ChakraPetch", sans-serif';
      ctx.fillText("COMMERCIAL", 154, 312);
      ctx.fillText("FILM PERMIT", 154, 330);
      ctx.fillStyle = "#b91c1c";
      ctx.font = '700 16px "SpaceMono", monospace';
      ctx.fillText("SET LOT B", 154, 352);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(825, 225);
      ctx.lineTo(825, 375);
      ctx.moveTo(825, 345);
      ctx.lineTo(790, 410);
      ctx.moveTo(825, 345);
      ctx.lineTo(860, 410);
      ctx.stroke();
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(800, 185, 50, 48);
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(796, 191, 14, 36);
      const lcone = ctx.createLinearGradient(796, 210, 620, 260);
      lcone.addColorStop(0, "rgba(254, 249, 195, 0.25)");
      lcone.addColorStop(1, "rgba(254, 249, 195, 0)");
      ctx.fillStyle = lcone;
      ctx.beginPath();
      ctx.moveTo(796, 190);
      ctx.lineTo(620, 180);
      ctx.lineTo(620, 350);
      ctx.lineTo(796, 228);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(765, 252, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(754, 266, 22, 54);
      ctx.fillRect(755, 320, 9, 46);
      ctx.fillRect(767, 320, 9, 46);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(780, 278);
      ctx.lineTo(645, 192);
      ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.ellipse(640, 190, 16, 7, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      const colors = [
        "#ef4444",
        "#3b82f6",
        "#10b981",
        "#f59e0b",
        "#8b5cf6",
        "#ec4899",
        "#06b6d4",
        "#f97316"
      ];
      const people = [
        // Back row
        [365, 250, 0],
        [410, 245, 1],
        [455, 248, 2],
        [500, 244, 3],
        [545, 249, 4],
        [590, 252, 5],
        // Front row
        [350, 290, 6],
        [395, 286, 7],
        [445, 292, 0],
        [495, 288, 2],
        [545, 292, 1],
        [595, 290, 3]
      ];
      const signs = [
        { x: 382, y: 174, w: 94, h: 42, bg: "#fef08a", txt: "SAVE PARK!" },
        { x: 486, y: 168, w: 102, h: 44, bg: "#bae6fd", txt: "ACT NOW!" },
        { x: 432, y: 205, w: 96, h: 38, bg: "#fecaca", txt: "OUR CITY!" }
      ];
      for (const s of signs) {
        const bob = Math.sin(time * 2.5 + s.x) * 2.5;
        ctx.fillStyle = "#78350f";
        ctx.fillRect(s.x + s.w / 2 - 3, s.y + s.h + bob, 6, 48);
        ctx.fillStyle = s.bg;
        ctx.fillRect(s.x, s.y + bob, s.w, s.h);
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(s.x, s.y + bob, s.w, s.h);
        ctx.fillStyle = "#0f172a";
        ctx.font = '700 13px "ChakraPetch", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(s.txt, s.x + s.w / 2, s.y + 26 + bob);
      }
      for (const [px, py, ci] of people) {
        ctx.fillStyle = ci % 2 === 0 ? "#f1c27d" : "#c68642";
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(px, py - 4, 14, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors[ci % colors.length];
        ctx.beginPath();
        ctx.roundRect(px - 18, py + 14, 36, 54, [10, 10, 4, 4]);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(px - 14, py + 66, 12, 32);
        ctx.fillRect(px + 2, py + 66, 12, 32);
      }
    }
    // =========================================================================
    // SCENE 3: PINECREST HIGH SOLAR CANOPY (Authentic Breaking News!)
    // =========================================================================
    drawSolarHigh(ctx, time) {
      const sky = ctx.createLinearGradient(0, 0, 0, 290);
      sky.addColorStop(0, "#0284c7");
      sky.addColorStop(0.65, "#38bdf8");
      sky.addColorStop(1, "#bae6fd");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, SCENE_W, 300);
      const sunGlow = ctx.createRadialGradient(115, 78, 12, 115, 78, 95);
      sunGlow.addColorStop(0, "#fef9c3");
      sunGlow.addColorStop(0.35, "rgba(254, 240, 138, 0.5)");
      sunGlow.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(115, 78, 95, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      const drift = time * 6 % 120;
      for (const [cx, cy] of [
        [340 + drift * 0.4, 64],
        [710 - drift * 0.3, 86]
      ]) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 32, cy - 8, 42, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(140, 155, 680, 165);
      ctx.fillStyle = "#0f766e";
      ctx.fillRect(140, 145, 680, 16);
      for (let wx = 175; wx < 780; wx += 72) {
        ctx.fillStyle = "#334155";
        ctx.fillRect(wx, 185, 44, 54);
      }
      for (const tx of [70, 890]) {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(tx - 10, 235, 20, 88);
        ctx.fillStyle = "#15803d";
        ctx.beginPath();
        ctx.arc(tx, 215, 52, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.roundRect(14, 276, 118, 66, 8);
      ctx.fill();
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(14, 308, 118, 14);
      ctx.fillStyle = "#0f172a";
      ctx.font = '700 10px "SpaceMono", monospace';
      ctx.fillText("LOCAL NEWS", 24, 300);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(0, 315, SCENE_W, 225);
      ctx.strokeStyle = "rgba(100, 116, 139, 0.25)";
      ctx.lineWidth = 2;
      for (let y = 340; y < SCENE_H; y += 34) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(SCENE_W, y);
        ctx.stroke();
      }
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.26)";
      ctx.beginPath();
      ctx.moveTo(260, 415);
      ctx.lineTo(360, 445);
      ctx.lineTo(385, 445);
      ctx.lineTo(285, 415);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(690, 415);
      ctx.lineTo(790, 445);
      ctx.lineTo(815, 445);
      ctx.lineTo(715, 415);
      ctx.closePath();
      ctx.fill();
      for (const sx of [380, 455, 525, 600]) {
        ctx.beginPath();
        ctx.ellipse(sx + 38, 434, 44, 10, 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = "#334155";
      ctx.fillRect(264, 195, 16, 224);
      ctx.fillRect(686, 195, 16, 224);
      ctx.save();
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.moveTo(215, 178);
      ctx.lineTo(750, 178);
      ctx.lineTo(780, 228);
      ctx.lineTo(185, 228);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#1d4ed8";
      for (let col = 0; col < 8; col++) {
        ctx.fillRect(222 + col * 65, 184, 58, 36);
      }
      ctx.strokeStyle = "#93c5fd";
      ctx.lineWidth = 1.5;
      for (let col = 0; col < 8; col++) {
        ctx.strokeRect(222 + col * 65, 184, 58, 36);
      }
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(322, 118, 316, 46);
      ctx.strokeStyle = "#0f766e";
      ctx.lineWidth = 3;
      ctx.strokeRect(324, 120, 312, 42);
      ctx.fillStyle = "#0f172a";
      ctx.textAlign = "center";
      ctx.font = '700 22px "ChakraPetch", sans-serif';
      ctx.fillText("PINECREST SOLAR LAB", 480, 149);
      ctx.restore();
      const team = [
        { x: 380, shirt: "#0d9488", skin: "#e0ac69" },
        { x: 455, shirt: "#1d4ed8", skin: "#8d5524" },
        { x: 525, shirt: "#334155", skin: "#f1c27d" },
        // Principal
        { x: 600, shirt: "#059669", skin: "#c68642" }
      ];
      for (const p of team) {
        ctx.fillStyle = p.skin;
        ctx.beginPath();
        ctx.arc(p.x, 326, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(p.x, 321, 16, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.shirt;
        ctx.beginPath();
        ctx.roundRect(p.x - 18, 342, 36, 54, [10, 10, 4, 4]);
        ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(p.x - 14, 394, 11, 36);
        ctx.fillRect(p.x + 3, 394, 11, 36);
      }
      ctx.strokeStyle = "#14b8a6";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(310, 372);
      ctx.lineTo(660, 372);
      ctx.stroke();
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(485, 362);
      ctx.lineTo(512, 378);
      ctx.moveTo(485, 382);
      ctx.lineTo(512, 366);
      ctx.stroke();
    }
    // =========================================================================
    // SCENE 4: AI-FABRICATED GIANT JELLYFISH OVER HARBOR BRIDGE
    // =========================================================================
    drawJellyfishAI(ctx, time) {
      const sky = ctx.createLinearGradient(0, 0, 0, 340);
      sky.addColorStop(0, "#090d1f");
      sky.addColorStop(0.55, "#1e1b4b");
      sky.addColorStop(1, "#3b1d5a");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, SCENE_W, 340);
      const water = ctx.createLinearGradient(0, 340, 0, SCENE_H);
      water.addColorStop(0, "#0f172a");
      water.addColorStop(1, "#020617");
      ctx.fillStyle = water;
      ctx.fillRect(0, 340, SCENE_W, 200);
      ctx.fillStyle = "#334155";
      ctx.fillRect(210, 120, 26, 225);
      ctx.fillRect(720, 120, 26, 225);
      ctx.fillRect(195, 160, 56, 12);
      ctx.fillRect(705, 160, 56, 12);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 315, SCENE_W, 28);
      ctx.save();
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(223, 130);
      ctx.bezierCurveTo(255, 240, 280, 155, 315, 255);
      ctx.bezierCurveTo(350, 310, 410, 265, 480, 290);
      ctx.bezierCurveTo(560, 312, 650, 220, 733, 130);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (let cx = 190; cx <= 310; cx += 24) {
        ctx.beginPath();
        ctx.moveTo(cx, 175 + Math.abs(cx - 223) * 0.5);
        ctx.bezierCurveTo(cx + 14, 235, cx - 16, 275, cx + 6, 315);
        ctx.stroke();
      }
      ctx.restore();
      const floatY = Math.sin(time * 2) * 6;
      ctx.save();
      const jGlow = ctx.createRadialGradient(480, 155 + floatY, 15, 480, 155 + floatY, 170);
      jGlow.addColorStop(0, "rgba(244, 114, 182, 0.9)");
      jGlow.addColorStop(0.45, "rgba(192, 38, 211, 0.45)");
      jGlow.addColorStop(1, "rgba(192, 38, 211, 0)");
      ctx.fillStyle = jGlow;
      ctx.beginPath();
      ctx.arc(480, 155 + floatY, 170, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(244, 114, 182, 0.78)";
      ctx.lineWidth = 3.5;
      for (let t = -4; t <= 4; t++) {
        ctx.beginPath();
        ctx.moveTo(480 + t * 18, 170 + floatY);
        ctx.quadraticCurveTo(
          480 + t * 22 + Math.sin(time * 3 + t) * 12,
          240 + floatY,
          480 + t * 15,
          296 + floatY
        );
        ctx.stroke();
      }
      const bell = ctx.createRadialGradient(465, 130 + floatY, 10, 480, 155 + floatY, 105);
      bell.addColorStop(0, "#fdf4ff");
      bell.addColorStop(0.45, "#e879f9");
      bell.addColorStop(1, "#a21caf");
      ctx.fillStyle = bell;
      ctx.beginPath();
      ctx.ellipse(480, 155 + floatY, 108, 66, 0, Math.PI, Math.PI * 2);
      ctx.quadraticCurveTo(480, 182 + floatY, 372, 155 + floatY);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 405, SCENE_W, 135);
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 405, SCENE_W, 10);
      ctx.save();
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(390, 328, 8, 102);
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(394, 328, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(2, 6, 23, 0.65)";
      ctx.beginPath();
      ctx.moveTo(390, 430);
      ctx.lineTo(285, 452);
      ctx.lineTo(300, 458);
      ctx.lineTo(398, 430);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(510, 386, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(501, 396, 18, 34);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(502, 430, 7, 22);
      ctx.fillRect(511, 430, 7, 22);
      ctx.fillStyle = "rgba(2, 6, 23, 0.68)";
      ctx.beginPath();
      ctx.moveTo(504, 452);
      ctx.lineTo(615, 466);
      ctx.lineTo(605, 476);
      ctx.lineTo(518, 452);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "#475569";
      ctx.fillRect(745, 388, 10, 78);
      ctx.fillStyle = "#065f46";
      ctx.beginPath();
      ctx.roundRect(660, 315, 180, 74, 8);
      ctx.fill();
      ctx.strokeStyle = "#ecfdf5";
      ctx.lineWidth = 3;
      ctx.strokeRect(666, 321, 168, 62);
      ctx.fillStyle = "#f0fdf4";
      ctx.textAlign = "center";
      ctx.font = '700 18px "SpaceMono", monospace';
      ctx.fillText("H4R8\xD8R 8R1D6\u039E", 750, 349);
      ctx.font = '700 13px "SpaceMono", monospace';
      ctx.fillText("\u039EX1T 9\u03A8 \u2022 N\xD8RTH", 750, 372);
      ctx.restore();
    }
    // =========================================================================
    // SCENE 5: DEEPFAKE PRESS BRIEFING CLIP (Director Elena Vance)
    // =========================================================================
    drawDeepfakePress(ctx, time) {
      const bg = ctx.createLinearGradient(0, 0, 0, SCENE_H);
      bg.addColorStop(0, "#0f172a");
      bg.addColorStop(1, "#1e293b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      ctx.save();
      ctx.fillStyle = "rgba(148, 163, 184, 0.08)";
      ctx.font = '700 20px "ChakraPetch", sans-serif';
      for (let y = 48; y < 380; y += 64) {
        for (let x = 24; x < SCENE_W; x += 210) {
          ctx.fillText("CITY TRANSIT", x + (y % 128 === 0 ? 40 : 0), y);
        }
      }
      ctx.restore();
      const spot = ctx.createRadialGradient(480, 120, 20, 480, 220, 340);
      spot.addColorStop(0, "rgba(226, 232, 240, 0.16)");
      spot.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      ctx.save();
      ctx.fillStyle = "#1e3a5f";
      ctx.beginPath();
      ctx.roundRect(350, 250, 260, 155, [48, 48, 0, 0]);
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(445, 250);
      ctx.lineTo(480, 310);
      ctx.lineTo(515, 250);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#d9a06c";
      ctx.fillRect(460, 218, 40, 42);
      ctx.fillStyle = "#271c19";
      ctx.beginPath();
      ctx.ellipse(480, 162, 68, 76, 0, 0, Math.PI * 2);
      ctx.fill();
      const glitchJitter = Math.sin(time * 9) * 1.6;
      ctx.strokeStyle = "rgba(244, 63, 94, 0.42)";
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(480 + glitchJitter, 174, 52, 62, 0, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#e5b283";
      ctx.beginPath();
      ctx.ellipse(480, 168, 48, 58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(217, 119, 87, 0.35)";
      ctx.beginPath();
      ctx.ellipse(455, 192, 18, 12, -0.3, 0, Math.PI * 2);
      ctx.ellipse(506, 190, 16, 10, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#271c19";
      ctx.beginPath();
      ctx.arc(480, 146, 50, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.strokeRect(444, 154, 28, 18);
      ctx.beginPath();
      ctx.ellipse(502, 164, 15, 11, 0.12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(472, 162);
      ctx.lineTo(487, 162);
      ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(458, 163, 3.5, 0, Math.PI * 2);
      ctx.arc(502, 163, 3.5, 0, Math.PI * 2);
      ctx.fill();
      const mouthOpen = Math.sin(time * 5.2) > 0.55 ? 8 : 1.5;
      ctx.fillStyle = "#7f1d1d";
      ctx.beginPath();
      ctx.ellipse(480, 198, 14, mouthOpen, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#451a03";
      ctx.beginPath();
      ctx.moveTo(310, 340);
      ctx.lineTo(650, 340);
      ctx.lineTo(625, 470);
      ctx.lineTo(335, 470);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#78350f";
      ctx.fillRect(300, 332, 360, 16);
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(420, 332);
      ctx.quadraticCurveTo(435, 290, 455, 278);
      ctx.moveTo(540, 332);
      ctx.quadraticCurveTo(525, 290, 505, 278);
      ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.ellipse(457, 276, 8, 5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(503, 276, 8, 5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(480, 396, 38, 0, Math.PI * 2);
      ctx.fillStyle = "#1e3a8a";
      ctx.fill();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#fde68a";
      ctx.textAlign = "center";
      ctx.font = '700 10px "SpaceMono", monospace';
      ctx.fillText("M\u039ETR\xD8", 480, 392);
      ctx.fillText("TR4NS1T", 480, 406);
      ctx.fillStyle = "#e5b283";
      ctx.beginPath();
      ctx.roundRect(565, 326, 48, 22, 8);
      ctx.fill();
      for (let f = 0; f < 6; f++) {
        ctx.beginPath();
        ctx.roundRect(566 + f * 7.8, 342, 6, 17 + f % 2 * 4, 3);
        ctx.fill();
        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(838, 22, 94, 26);
      ctx.fillStyle = "#ffffff";
      ctx.font = '700 13px "SpaceMono", monospace';
      ctx.fillText("\u25CF CLIP 0:14", 846, 40);
      ctx.save();
      ctx.fillStyle = "rgba(2, 6, 23, 0.92)";
      ctx.fillRect(0, 454, SCENE_W, 86);
      ctx.strokeStyle = "rgba(244, 63, 94, 0.6)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 454);
      ctx.lineTo(SCENE_W, 454);
      ctx.stroke();
      ctx.fillStyle = "#fda4af";
      ctx.font = '700 12px "SpaceMono", monospace';
      ctx.fillText("AUDIO WAVEFORM vs. LIP-SYNC MONITOR  \u2022  DRIFT: +340ms (SPLICE DETECTED)", 22, 474);
      for (let i = 0; i < 64; i++) {
        const bx = 22 + i * 14.4;
        const amp = 6 + Math.abs(Math.sin(time * 7 + i * 0.45)) * 22 + (i % 7 === 0 ? 12 : 0);
        const isSpike = amp > 25;
        ctx.fillStyle = isSpike ? "#f43f5e" : "#22d3ee";
        ctx.fillRect(bx, 508 - amp / 2, 8, amp);
      }
      ctx.restore();
    }
  };
  function drawTitleBackdrop(canvas, time) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    if (w === 0 || h === 0) return;
    ctx.clearRect(0, 0, w, h);
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    grad.addColorStop(0, "#132036");
    grad.addColorStop(0.55, "#0b111e");
    grad.addColorStop(1, "#060a12");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(34, 211, 238, 0.065)";
    ctx.lineWidth = 1;
    const step = 44;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    const cx = w * 0.5;
    const cy = h * 0.48;
    const baseR = Math.min(w, h) * 0.28;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.14);
    ctx.strokeStyle = "rgba(34, 211, 238, 0.16)";
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.rotate(-time * 0.28);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 16]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 1.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    const scanY = time * 55 % (h + 120) - 60;
    const scanGrad = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 4);
    scanGrad.addColorStop(0, "rgba(34, 211, 238, 0)");
    scanGrad.addColorStop(1, "rgba(34, 211, 238, 0.14)");
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 40, w, 44);
  }
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  // src/main.ts
  var STORAGE_KEY = "truth_lens_progress_v1";
  var QUOTA_TARGET = 4;
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    shiftsCompleted: 0,
    bestTrust: 100,
    muted: false
  };
  function verdictLabel(v) {
    switch (v) {
      case "authentic":
        return "Verified Authentic";
      case "misleading":
        return "Misleading / Out of Context";
      case "fabricated":
        return "Fabricated / Synthetic";
    }
  }
  var TruthLensGame = class {
    audio;
    renderer;
    // Persistent save
    saved = { ...DEFAULT_SAVE };
    // Core simulation state
    screen = "title";
    paused = false;
    time = 0;
    lastRafMs = 0;
    score = 0;
    trust = 100;
    quota = 0;
    caseIndex = 0;
    outcomes = [];
    // Per-case investigation state
    activeTab = "date";
    dateScanned = false;
    datePinned = false;
    uncropped = false;
    uncropPinned = false;
    metaPinned = false;
    cropProgress = 0;
    scanProgress = -1;
    loupeActive = false;
    pointerNormX = 0.5;
    pointerNormY = 0.5;
    pointerInside = false;
    hoveredClueId = null;
    pinnedVisualClues = /* @__PURE__ */ new Set();
    pinnedClues = [];
    checkedOutlets = /* @__PURE__ */ new Set();
    selectedVerdict = null;
    // Onboarding & just-in-time popups
    tutorialActive = true;
    tutorialStep = 0;
    seenConcepts = /* @__PURE__ */ new Set();
    // DOM references
    bgCanvas;
    evCanvas;
    canvasStage;
    titleScreen;
    gameShell;
    gameoverScreen;
    // HUD
    hudShiftLabel;
    hudTrustValue;
    hudTrustBar;
    hudQuotaValue;
    btnMute;
    // Tutorial
    tutorialBanner;
    tutorialTitle;
    tutorialText;
    // Evidence header/footer
    evMediaType;
    evSource;
    evTimestamp;
    evHeadline;
    evCaption;
    btnToggleLoupe;
    btnQuickUncrop;
    // Tool panels
    dateResultCard;
    dateStatusBadge;
    dateFirstSeen;
    dateOrigSource;
    dateOrigContext;
    btnPinDate;
    uncropResultCard;
    uncropStatusBadge;
    uncropSummaryText;
    btnPinUncrop;
    btnPanelLoupe;
    inspectClueProgress;
    metaDate;
    metaCamera;
    metaGps;
    metaCrop;
    metaSoftware;
    metaAudio;
    metaNote;
    btnPinMeta;
    outletCounter;
    outletList;
    chkClues;
    chkOutlets;
    btnPublish;
    pinboardCount;
    pinboardChips;
    // Modals
    conceptModal;
    conceptBadge;
    conceptTitle;
    conceptWhat;
    conceptTip;
    outcomeModal;
    outcomeStamp;
    outcomeTitle;
    outcomeYourVerdict;
    outcomeActualVerdict;
    outcomeTrustDelta;
    outcomeExplanation;
    outcomeTakeaway;
    btnNextCase;
    glossaryModal;
    glossaryList;
    // Summary
    summaryBadge;
    summaryTitle;
    summarySubtitle;
    sumTrust;
    sumQuota;
    sumScore;
    sumBest;
    summaryLog;
    constructor() {
      this.audio = new ForensicsAudio(false);
      this.renderer = new EvidenceRenderer();
      this.bgCanvas = this.el("bg-canvas");
      this.evCanvas = this.el("evidence-canvas");
      this.canvasStage = this.el("canvas-stage");
      this.titleScreen = this.el("title-screen");
      this.gameShell = this.el("game-shell");
      this.gameoverScreen = this.el("gameover-screen");
      this.hudShiftLabel = this.el("hud-shift-label");
      this.hudTrustValue = this.el("hud-trust-value");
      this.hudTrustBar = this.el("hud-trust-bar");
      this.hudQuotaValue = this.el("hud-quota-value");
      this.btnMute = this.el("btn-mute");
      this.tutorialBanner = this.el("tutorial-banner");
      this.tutorialTitle = this.el("tutorial-title");
      this.tutorialText = this.el("tutorial-text");
      this.evMediaType = this.el("ev-media-type");
      this.evSource = this.el("ev-source");
      this.evTimestamp = this.el("ev-timestamp");
      this.evHeadline = this.el("ev-headline");
      this.evCaption = this.el("ev-caption");
      this.btnToggleLoupe = this.el("btn-toggle-loupe");
      this.btnQuickUncrop = this.el("btn-quick-uncrop");
      this.dateResultCard = this.el("date-result-card");
      this.dateStatusBadge = this.el("date-status-badge");
      this.dateFirstSeen = this.el("date-first-seen");
      this.dateOrigSource = this.el("date-orig-source");
      this.dateOrigContext = this.el("date-orig-context");
      this.btnPinDate = this.el("btn-pin-date");
      this.uncropResultCard = this.el("uncrop-result-card");
      this.uncropStatusBadge = this.el("uncrop-status-badge");
      this.uncropSummaryText = this.el("uncrop-summary-text");
      this.btnPinUncrop = this.el("btn-pin-uncrop");
      this.btnPanelLoupe = this.el("btn-panel-loupe");
      this.inspectClueProgress = this.el("inspect-clue-progress");
      this.metaDate = this.el("meta-date");
      this.metaCamera = this.el("meta-camera");
      this.metaGps = this.el("meta-gps");
      this.metaCrop = this.el("meta-crop");
      this.metaSoftware = this.el("meta-software");
      this.metaAudio = this.el("meta-audio");
      this.metaNote = this.el("meta-note");
      this.btnPinMeta = this.el("btn-pin-meta");
      this.outletCounter = this.el("outlet-counter");
      this.outletList = this.el("outlet-list");
      this.chkClues = this.el("chk-clues");
      this.chkOutlets = this.el("chk-outlets");
      this.btnPublish = this.el("btn-publish");
      this.pinboardCount = this.el("pinboard-count");
      this.pinboardChips = this.el("pinboard-chips");
      this.conceptModal = this.el("concept-modal");
      this.conceptBadge = this.el("concept-badge");
      this.conceptTitle = this.el("concept-title");
      this.conceptWhat = this.el("concept-what");
      this.conceptTip = this.el("concept-tip");
      this.outcomeModal = this.el("outcome-modal");
      this.outcomeStamp = this.el("outcome-stamp");
      this.outcomeTitle = this.el("outcome-title");
      this.outcomeYourVerdict = this.el("outcome-your-verdict");
      this.outcomeActualVerdict = this.el("outcome-actual-verdict");
      this.outcomeTrustDelta = this.el("outcome-trust-delta");
      this.outcomeExplanation = this.el("outcome-explanation");
      this.outcomeTakeaway = this.el("outcome-takeaway");
      this.btnNextCase = this.el("btn-next-case");
      this.glossaryModal = this.el("glossary-modal");
      this.glossaryList = this.el("glossary-list");
      this.summaryBadge = this.el("summary-badge");
      this.summaryTitle = this.el("summary-title");
      this.summarySubtitle = this.el("summary-subtitle");
      this.sumTrust = this.el("sum-trust");
      this.sumQuota = this.el("sum-quota");
      this.sumScore = this.el("sum-score");
      this.sumBest = this.el("sum-best");
      this.summaryLog = this.el("summary-log");
      this.bindEvents();
      this.buildGlossary();
      this.resizeCanvases();
      this.registerWindowHandle();
      void this.hydrateSave();
      this.lastRafMs = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }
    el(id) {
      const node = document.getElementById(id);
      if (!node) {
        throw new Error(`Missing required DOM element #${id}`);
      }
      return node;
    }
    get currentCase() {
      return CASES[Math.min(this.caseIndex, CASES.length - 1)];
    }
    async hydrateSave() {
      try {
        const loaded = await loadState(STORAGE_KEY, DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.saved = {
            schemaVersion: 1,
            bestScore: Number.isFinite(loaded.bestScore) ? Number(loaded.bestScore) : 0,
            shiftsCompleted: Number.isFinite(loaded.shiftsCompleted) ? Number(loaded.shiftsCompleted) : 0,
            bestTrust: Number.isFinite(loaded.bestTrust) ? Number(loaded.bestTrust) : 100,
            muted: Boolean(loaded.muted)
          };
        }
        this.audio.setMuted(this.saved.muted);
        this.updateMuteButton();
        this.updateTitleStats();
        registerAutoSave(
          () => ({
            [STORAGE_KEY]: {
              ...this.saved,
              bestScore: Math.max(this.saved.bestScore, this.score),
              muted: this.audio.isMuted()
            }
          }),
          { intervalMs: 15e3 }
        );
      } catch {
      }
    }
    updateTitleStats() {
      const wrap = document.getElementById("title-best-stats");
      const bestEl = document.getElementById("title-best-score");
      const shiftsEl = document.getElementById("title-shifts-done");
      if (wrap && bestEl && shiftsEl && (this.saved.bestScore > 0 || this.saved.shiftsCompleted > 0)) {
        wrap.hidden = false;
        bestEl.textContent = `Best Score: ${this.saved.bestScore}`;
        shiftsEl.textContent = `Shifts Cleared: ${this.saved.shiftsCompleted}`;
      }
    }
    buildGlossary() {
      this.glossaryList.innerHTML = "";
      for (const concept of Object.values(CONCEPT_POPUPS)) {
        const item = document.createElement("div");
        item.className = "glossary-item";
        item.innerHTML = `<strong>${concept.title}</strong><p>${concept.whatItIs} ${concept.realLifeTip}</p>`;
        this.glossaryList.appendChild(item);
      }
    }
    bindEvents() {
      window.addEventListener("resize", () => this.resizeCanvases());
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => this.resizeCanvases());
        ro.observe(this.canvasStage);
      }
      this.el("btn-start-shift").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playSfx("click");
        this.startShift();
      });
      this.el("btn-play-again").addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playSfx("click");
        this.startShift();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlock();
        const muted = this.audio.toggleMute();
        this.saved.muted = muted;
        this.updateMuteButton();
        void saveState(STORAGE_KEY, this.saved);
      });
      this.el("btn-glossary").addEventListener("click", () => {
        this.audio.playSfx("popup");
        this.glossaryModal.hidden = false;
      });
      this.el("btn-glossary-close").addEventListener("click", () => {
        this.audio.playSfx("click");
        this.glossaryModal.hidden = true;
      });
      this.el("btn-skip-tutorial").addEventListener("click", () => {
        this.audio.playSfx("click");
        this.tutorialActive = false;
        this.updateTutorialUi();
      });
      document.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tab = btn.dataset.tab;
          if (tab) {
            this.audio.playSfx("click");
            this.selectTab(tab);
          }
        });
      });
      this.btnToggleLoupe.addEventListener("click", () => this.toggleLoupe());
      this.btnPanelLoupe.addEventListener("click", () => this.toggleLoupe());
      this.btnQuickUncrop.addEventListener("click", () => {
        this.selectTab("uncrop");
        this.runUncrop();
      });
      this.el("btn-run-date").addEventListener("click", () => this.runDateScan());
      this.btnPinDate.addEventListener("click", () => this.pinDateFinding());
      this.el("btn-run-uncrop").addEventListener("click", () => this.runUncrop());
      this.btnPinUncrop.addEventListener("click", () => this.pinUncropFinding());
      this.btnPinMeta.addEventListener("click", () => this.pinMetadataFinding());
      document.querySelectorAll(".verdict-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = btn.dataset.verdict;
          if (v) {
            this.audio.playSfx("click");
            this.selectVerdict(v);
          }
        });
      });
      this.btnPublish.addEventListener("click", () => this.publishReport());
      this.el("btn-concept-close").addEventListener("click", () => {
        this.audio.playSfx("click");
        this.conceptModal.hidden = true;
      });
      this.btnNextCase.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.outcomeModal.hidden = true;
        this.advanceAfterOutcome();
      });
      const updatePointer = (ev) => {
        const rect = this.evCanvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        this.pointerNormX = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
        this.pointerNormY = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
        this.pointerInside = true;
        const hit = this.renderer.hitTestClue(
          this.pointerNormX,
          this.pointerNormY,
          this.currentCase,
          this.cropProgress
        );
        this.hoveredClueId = hit ? hit.id : null;
      };
      this.evCanvas.addEventListener("pointermove", (ev) => {
        if (this.screen !== "playing") return;
        updatePointer(ev);
      });
      this.evCanvas.addEventListener("pointerleave", () => {
        this.pointerInside = false;
        this.hoveredClueId = null;
      });
      this.evCanvas.addEventListener("pointerdown", (ev) => {
        if (this.screen !== "playing") return;
        this.audio.unlock();
        updatePointer(ev);
        const hit = this.renderer.hitTestClue(
          this.pointerNormX,
          this.pointerNormY,
          this.currentCase,
          this.cropProgress
        );
        if (hit) {
          this.pinVisualClue(hit.id);
        } else if (!this.loupeActive && ev.pointerType === "touch") {
          this.toggleLoupe(true);
        }
      });
      window.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
          if (!this.conceptModal.hidden) this.conceptModal.hidden = true;
          if (!this.glossaryModal.hidden) this.glossaryModal.hidden = true;
          return;
        }
        if (this.screen === "title" && (ev.key === "Enter" || ev.key === " ")) {
          ev.preventDefault();
          this.audio.unlock();
          this.startShift();
          return;
        }
        if (this.screen !== "playing") return;
        if (!this.conceptModal.hidden && ev.key === "Enter") {
          this.conceptModal.hidden = true;
          return;
        }
        if (ev.key === "1") this.selectTab("date");
        if (ev.key === "2") this.selectTab("uncrop");
        if (ev.key === "3") this.selectTab("inspect");
        if (ev.key === "4") this.selectTab("outlets");
        if (ev.key === "5") this.selectTab("report");
        if (ev.key.toLowerCase() === "l") this.toggleLoupe();
        if (ev.key.toLowerCase() === "m") this.btnMute.click();
      });
    }
    startShift() {
      this.screen = "playing";
      this.score = 0;
      this.trust = 100;
      this.quota = 0;
      this.caseIndex = 0;
      this.outcomes = [];
      this.tutorialActive = true;
      this.tutorialStep = 0;
      this.seenConcepts.clear();
      this.titleScreen.hidden = true;
      this.titleScreen.classList.remove("active");
      this.gameoverScreen.hidden = true;
      this.gameShell.hidden = false;
      this.loadCase(0);
      this.resizeCanvases();
    }
    loadCase(index) {
      this.caseIndex = index;
      const c = this.currentCase;
      this.activeTab = "date";
      this.dateScanned = false;
      this.datePinned = false;
      this.uncropped = false;
      this.uncropPinned = false;
      this.metaPinned = false;
      this.cropProgress = 0;
      this.scanProgress = -1;
      this.loupeActive = false;
      this.hoveredClueId = null;
      this.pinnedVisualClues.clear();
      this.pinnedClues = [];
      this.checkedOutlets.clear();
      this.selectedVerdict = null;
      this.evMediaType.textContent = c.mediaType;
      this.evSource.textContent = c.claimedSource;
      this.evTimestamp.textContent = c.claimedTimestamp;
      this.evHeadline.textContent = c.claimedHeadline;
      this.evCaption.textContent = c.claimedCaption;
      this.dateResultCard.hidden = true;
      this.btnPinDate.disabled = false;
      this.btnPinDate.textContent = "\u{1F4CC} Pin Date Finding to Evidence Board";
      this.uncropResultCard.hidden = true;
      this.btnPinUncrop.disabled = false;
      this.btnPinUncrop.textContent = "\u{1F4CC} Pin Frame Context to Evidence Board";
      this.metaDate.textContent = c.metadata.captureDate;
      this.metaCamera.textContent = c.metadata.cameraDevice;
      this.metaGps.textContent = c.metadata.gpsLocation;
      this.metaCrop.textContent = c.metadata.cropStatus;
      this.metaSoftware.textContent = c.metadata.softwareTag;
      this.metaAudio.textContent = c.metadata.audioSyncStatus;
      this.metaNote.textContent = c.metadata.suspiciousReason;
      this.metaNote.className = c.metadata.isSuspicious ? "meta-note alert" : "meta-note";
      this.btnPinMeta.disabled = false;
      this.btnPinMeta.textContent = "\u{1F4CC} Pin Metadata Finding";
      this.renderOutletCards();
      document.querySelectorAll(".verdict-card").forEach((btn) => {
        btn.classList.remove("selected");
      });
      this.btnPublish.disabled = true;
      this.selectTab("date", true);
      this.updateLoupeButtons();
      this.updateHud();
      this.updatePinboard();
      this.updateReportChecklist();
      this.updateInspectProgress();
      this.updateTutorialUi();
      if (c.introConceptId) {
        this.maybeShowConcept(c.introConceptId);
      }
    }
    selectTab(tab, silent = false) {
      this.activeTab = tab;
      document.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tab === tab);
      });
      document.querySelectorAll(".tab-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === `panel-${tab}`);
      });
      if (!silent) {
        if (tab === "date") this.maybeShowConcept("date_check");
        if (tab === "uncrop") this.maybeShowConcept("uncrop");
        if (tab === "inspect") {
          this.maybeShowConcept(this.currentCase.mediaType === "VIDEO CLIP" ? "metadata" : "loupe");
        }
        if (tab === "outlets") this.maybeShowConcept("outlets");
      }
      if (this.tutorialActive && this.caseIndex === 0) {
        if (this.tutorialStep === 2 && tab === "inspect") {
          this.toggleLoupe(true);
        }
        this.updateTutorialUi();
      }
    }
    maybeShowConcept(conceptId) {
      if (this.seenConcepts.has(conceptId)) return;
      const concept = CONCEPT_POPUPS[conceptId];
      if (!concept) return;
      this.seenConcepts.add(conceptId);
      this.conceptBadge.textContent = concept.badge;
      this.conceptTitle.textContent = concept.title;
      this.conceptWhat.textContent = concept.whatItIs;
      this.conceptTip.textContent = concept.realLifeTip;
      this.conceptModal.hidden = false;
      this.audio.playSfx("popup");
    }
    runDateScan() {
      this.audio.playSfx("scan");
      this.dateScanned = true;
      this.scanProgress = 0;
      const ri = this.currentCase.reverseImage;
      this.dateResultCard.hidden = false;
      this.dateFirstSeen.textContent = ri.firstSeenDate;
      this.dateOrigSource.textContent = ri.originalSource;
      this.dateOrigContext.textContent = ri.originalContext;
      if (ri.foundEarlier) {
        this.dateStatusBadge.textContent = `EARLIER MATCH (${ri.similarityPct}% SIMILAR)`;
        this.dateStatusBadge.className = "result-status danger";
      } else {
        this.dateStatusBadge.textContent = "NO EARLIER ARCHIVE MATCH";
        this.dateStatusBadge.className = "result-status good";
      }
      if (this.tutorialActive && this.caseIndex === 0 && this.tutorialStep === 0) {
        this.tutorialStep = 1;
        this.updateTutorialUi();
      }
    }
    pinDateFinding() {
      if (this.datePinned) return;
      this.datePinned = true;
      this.btnPinDate.disabled = true;
      this.btnPinDate.textContent = "\u2713 Pinned to Evidence Board";
      this.addPinnedClue({
        id: `date_${this.currentCase.id}`,
        source: "date",
        label: this.currentCase.reverseImage.pinLabel,
        detail: this.currentCase.reverseImage.originalContext
      });
      if (this.tutorialActive && this.caseIndex === 0 && this.tutorialStep === 1) {
        this.tutorialStep = 2;
        this.updateTutorialUi();
      }
    }
    runUncrop() {
      this.audio.playSfx("uncrop");
      this.uncropped = true;
      const c = this.currentCase;
      this.uncropResultCard.hidden = false;
      this.uncropSummaryText.textContent = c.uncropSummary;
      if (c.hasDeceptiveCrop) {
        this.uncropStatusBadge.textContent = "DECEPTIVE CROP EXPOSED";
        this.uncropStatusBadge.className = "result-status warn";
      } else {
        this.uncropStatusBadge.textContent = "FULL FRAME CHECKED";
        this.uncropStatusBadge.className = "result-status";
      }
      this.btnQuickUncrop.textContent = "\u2922 Frame Widened";
      this.btnQuickUncrop.classList.add("active");
      this.updateInspectProgress();
    }
    pinUncropFinding() {
      if (this.uncropPinned) return;
      this.uncropPinned = true;
      this.btnPinUncrop.disabled = true;
      this.btnPinUncrop.textContent = "\u2713 Pinned to Evidence Board";
      this.addPinnedClue({
        id: `uncrop_${this.currentCase.id}`,
        source: "uncrop",
        label: this.currentCase.uncropPinLabel,
        detail: this.currentCase.uncropSummary
      });
    }
    toggleLoupe(forceState) {
      const next = forceState !== void 0 ? forceState : !this.loupeActive;
      if (next !== this.loupeActive) {
        this.loupeActive = next;
        this.audio.playSfx("loupe");
        this.updateLoupeButtons();
      }
    }
    updateLoupeButtons() {
      this.btnToggleLoupe.textContent = this.loupeActive ? "\u{1F50D} Loupe: ON" : "\u{1F50D} Loupe: OFF";
      this.btnToggleLoupe.classList.toggle("active", this.loupeActive);
      this.btnPanelLoupe.textContent = this.loupeActive ? "DEACTIVATE ZOOM LOUPE" : "ACTIVATE 2.4\xD7 ZOOM LOUPE";
      this.btnQuickUncrop.textContent = this.uncropped ? "\u2922 Frame Widened" : "\u2922 Widen Frame";
      this.btnQuickUncrop.classList.toggle("active", this.uncropped);
    }
    pinVisualClue(clueId) {
      if (this.pinnedVisualClues.has(clueId)) return;
      const clue = this.currentCase.visualClues.find((cl) => cl.id === clueId);
      if (!clue) return;
      this.pinnedVisualClues.add(clueId);
      this.addPinnedClue({
        id: clue.id,
        source: "loupe",
        label: clue.label,
        detail: clue.description
      });
      this.updateInspectProgress();
      if (this.tutorialActive && this.caseIndex === 0 && this.tutorialStep === 2) {
        this.tutorialStep = 3;
        this.updateTutorialUi();
      }
    }
    pinMetadataFinding() {
      if (this.metaPinned) return;
      this.metaPinned = true;
      this.btnPinMeta.disabled = true;
      this.btnPinMeta.textContent = "\u2713 Metadata Pinned";
      this.addPinnedClue({
        id: `meta_${this.currentCase.id}`,
        source: "metadata",
        label: this.currentCase.metadata.isSuspicious ? "Suspicious EXIF / Sync Metadata" : "Consistent EXIF Metadata",
        detail: this.currentCase.metadata.suspiciousReason
      });
      if (this.tutorialActive && this.caseIndex === 0 && this.tutorialStep === 2) {
        this.tutorialStep = 3;
        this.updateTutorialUi();
      }
    }
    renderOutletCards() {
      this.outletList.innerHTML = "";
      const c = this.currentCase;
      for (const outlet of c.outlets) {
        const checked = this.checkedOutlets.has(outlet.id);
        const card = document.createElement("div");
        card.className = "outlet-card";
        const top = document.createElement("div");
        top.className = "outlet-top";
        top.innerHTML = `
        <div>
          <div class="outlet-name">${outlet.outletName}</div>
          <div class="outlet-tag">${outlet.tagline}</div>
        </div>
      `;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-check-outlet";
        btn.textContent = checked ? "\u2713 CHECKED" : "CHECK WIRE";
        btn.disabled = checked;
        btn.addEventListener("click", () => this.checkOutlet(outlet.id));
        top.appendChild(btn);
        card.appendChild(top);
        if (checked) {
          const body = document.createElement("div");
          body.className = "outlet-report-body";
          const stanceText = outlet.stance === "corroborates" ? "CORROBORATES CLAIM" : "CONTRADICTS CLAIM";
          body.innerHTML = `
          <span class="stance-pill ${outlet.stance}">${stanceText}</span>
          <div><strong>${outlet.headline}</strong></div>
          <div>${outlet.summary}</div>
        `;
          card.appendChild(body);
        }
        this.outletList.appendChild(card);
      }
      const count = this.checkedOutlets.size;
      this.outletCounter.textContent = count >= 2 ? `\u2713 Outlets Verified: ${count} / 2 (Ready to Publish!)` : `Outlets Verified: ${count} / 2 Required`;
      this.outletCounter.classList.toggle("ready", count >= 2);
    }
    checkOutlet(outletId) {
      if (this.checkedOutlets.has(outletId)) return;
      this.checkedOutlets.add(outletId);
      this.audio.playSfx("outlet");
      this.renderOutletCards();
      this.updateReportChecklist();
      if (this.tutorialActive && this.caseIndex === 0 && this.tutorialStep === 3 && this.checkedOutlets.size >= 2) {
        this.tutorialStep = 4;
        this.updateTutorialUi();
      }
    }
    addPinnedClue(clue) {
      if (this.pinnedClues.some((c) => c.id === clue.id)) return;
      this.pinnedClues.push(clue);
      this.audio.playSfx("pin");
      this.updatePinboard();
      this.updateReportChecklist();
    }
    updatePinboard() {
      this.pinboardCount.textContent = `${this.pinnedClues.length} ${this.pinnedClues.length === 1 ? "Clue" : "Clues"}`;
      this.pinboardChips.innerHTML = "";
      if (this.pinnedClues.length === 0) {
        this.pinboardChips.innerHTML = '<span class="pinboard-empty">No clues pinned yet\u2014run a forensic tool!</span>';
        return;
      }
      for (const clue of this.pinnedClues) {
        const chip = document.createElement("span");
        chip.className = "pinned-chip";
        chip.title = clue.detail;
        chip.textContent = `\u2713 ${clue.label}`;
        this.pinboardChips.appendChild(chip);
      }
    }
    updateInspectProgress() {
      const visibleClues = this.currentCase.visualClues.filter(
        (cl) => !cl.requiresUncrop || this.uncropped
      );
      const total = this.currentCase.visualClues.length;
      const found = this.pinnedVisualClues.size;
      if (visibleClues.length < total) {
        this.inspectClueProgress.textContent = `Visual Clues Tagged: ${found} / ${total} (Widen Frame to reveal more!)`;
      } else {
        this.inspectClueProgress.textContent = `Visual Clues Tagged: ${found} / ${total}`;
      }
    }
    updateReportChecklist() {
      const cluesOk = this.pinnedClues.length >= 1;
      const outletsOk = this.checkedOutlets.size >= 2;
      this.chkClues.textContent = `Clues Pinned: ${this.pinnedClues.length}`;
      this.chkClues.classList.toggle("ok", cluesOk);
      this.chkOutlets.textContent = `Outlets: ${this.checkedOutlets.size}/2`;
      this.chkOutlets.classList.toggle("ok", outletsOk);
    }
    selectVerdict(verdict) {
      this.selectedVerdict = verdict;
      document.querySelectorAll(".verdict-card").forEach((btn) => {
        btn.classList.toggle("selected", btn.dataset.verdict === verdict);
      });
      this.btnPublish.disabled = false;
    }
    publishReport() {
      if (!this.selectedVerdict) return;
      const c = this.currentCase;
      const isCorrect = this.selectedVerdict === c.correctVerdict;
      const wasFullyVerified = this.checkedOutlets.size >= 2 && this.pinnedClues.length >= 1;
      this.audio.playSfx("stamp");
      let trustDelta = 0;
      let stampText = "FACT-CHECK PUBLISHED";
      let stampClass = "stamp-banner";
      let titleText = "Verified Report Published!";
      let explanation = c.verdictExplanation;
      if (isCorrect && wasFullyVerified) {
        trustDelta = this.trust < 100 ? 5 : 0;
        this.trust = Math.min(100, this.trust + trustDelta);
        this.quota += 1;
        this.score += 250 + this.pinnedClues.length * 50;
        this.audio.playSfx("success");
      } else if (isCorrect && !wasFullyVerified) {
        trustDelta = -15;
        this.trust = Math.max(0, this.trust + trustDelta);
        this.score += 75;
        stampText = "UNVERIFIED PUBLISH";
        stampClass = "stamp-banner warn";
        titleText = "Right Guess \u2014 Missing Verification!";
        explanation = "Your verdict matched, but you published without checking 2 independent outlets and pinning evidence. Newsrooms lose Reader Trust when they publish unverified guesses! " + c.verdictExplanation;
        this.audio.playSfx("alert");
      } else {
        trustDelta = -25;
        this.trust = Math.max(0, this.trust + trustDelta);
        stampText = "CORRECTION ISSUED";
        stampClass = "stamp-banner error";
        titleText = "Reader Trust Dropped!";
        explanation = "Readers spotted the mistake and your newsroom had to issue a retraction. " + c.verdictExplanation;
        this.audio.playSfx("alert");
      }
      this.outcomes.push({
        caseId: c.id,
        caseNumber: c.caseNumber,
        headline: c.claimedHeadline,
        chosenVerdict: this.selectedVerdict,
        correctVerdict: c.correctVerdict,
        isCorrect,
        wasFullyVerified,
        trustDelta,
        cluesPinned: this.pinnedClues.length,
        outletsChecked: this.checkedOutlets.size
      });
      if (this.caseIndex === 0) {
        this.tutorialActive = false;
        this.updateTutorialUi();
      }
      this.updateHud();
      this.outcomeStamp.textContent = stampText;
      this.outcomeStamp.className = stampClass;
      this.outcomeTitle.textContent = titleText;
      this.outcomeYourVerdict.textContent = verdictLabel(this.selectedVerdict);
      this.outcomeActualVerdict.textContent = verdictLabel(c.correctVerdict);
      this.outcomeTrustDelta.textContent = trustDelta > 0 ? `+${trustDelta}%` : `${trustDelta}%`;
      this.outcomeExplanation.textContent = explanation;
      this.outcomeTakeaway.textContent = c.keyTakeaway;
      const isLast = this.trust <= 0 || this.caseIndex >= CASES.length - 1;
      this.btnNextCase.textContent = isLast ? "VIEW SHIFT SUMMARY \u2192" : "NEXT BREAKING CASE \u2192";
      this.outcomeModal.hidden = false;
    }
    advanceAfterOutcome() {
      if (this.trust <= 0 || this.caseIndex >= CASES.length - 1) {
        this.finishShift();
      } else {
        this.loadCase(this.caseIndex + 1);
      }
    }
    finishShift() {
      this.screen = "gameover";
      this.gameShell.hidden = true;
      this.gameoverScreen.hidden = false;
      const passed = this.trust > 0 && this.quota >= QUOTA_TARGET;
      if (passed) {
        this.saved.shiftsCompleted += 1;
        this.audio.playSfx("success");
      }
      this.saved.bestScore = Math.max(this.saved.bestScore, this.score);
      this.saved.bestTrust = Math.max(this.saved.bestTrust, this.trust);
      void saveState(STORAGE_KEY, this.saved);
      this.summaryBadge.textContent = passed ? "SHIFT 01 \u2022 QUOTA MET" : "SHIFT 01 \u2022 REVIEW";
      this.summaryTitle.textContent = this.trust <= 0 ? "READER TRUST DEPLETED" : passed ? "NEWSROOM TRUST PROTECTED!" : "SHIFT COMPLETE \u2014 KEEP PRACTICING!";
      this.summarySubtitle.textContent = passed ? "Outstanding forensic work! You checked dates, widened tricky crops, spotted synthetic artifacts, and verified with independent outlets." : "Good effort! Remember: always run forensic checks, pin your clues, and verify with at least two independent outlets before publishing.";
      this.sumTrust.textContent = `${this.trust}%`;
      this.sumQuota.textContent = `${this.quota} / ${QUOTA_TARGET}`;
      this.sumScore.textContent = String(this.score);
      this.sumBest.textContent = String(this.saved.bestScore);
      this.summaryLog.innerHTML = "";
      for (const o of this.outcomes) {
        const row = document.createElement("div");
        row.className = "summary-row";
        const ok = o.isCorrect && o.wasFullyVerified;
        row.innerHTML = `
        <span>Case ${o.caseNumber}: ${o.headline}</span>
        <span class="${ok ? "tag-ok" : "tag-miss"}">${ok ? "\u2713 VERIFIED" : o.isCorrect ? "\u26A0 UNVERIFIED" : "\u2715 MISSED"}</span>
      `;
        this.summaryLog.appendChild(row);
      }
    }
    updateHud() {
      this.hudShiftLabel.textContent = `SHIFT 01 \u2022 CASE ${this.caseIndex + 1}/${CASES.length}`;
      this.hudTrustValue.textContent = `${this.trust}%`;
      this.hudTrustBar.style.width = `${this.trust}%`;
      this.hudTrustBar.classList.toggle("warn", this.trust <= 60 && this.trust > 30);
      this.hudTrustBar.classList.toggle("danger", this.trust <= 30);
      this.hudQuotaValue.textContent = `${this.quota} / ${QUOTA_TARGET}`;
    }
    updateMuteButton() {
      this.btnMute.textContent = this.audio.isMuted() ? "\u{1F507} MUTED" : "\u{1F50A} ON";
    }
    updateTutorialUi() {
      document.querySelectorAll(".tutorial-pulse").forEach((n) => n.classList.remove("tutorial-pulse"));
      if (!this.tutorialActive || this.caseIndex !== 0 || this.screen !== "playing") {
        this.tutorialBanner.hidden = true;
        return;
      }
      const step = TUTORIAL_STEPS[Math.min(this.tutorialStep, TUTORIAL_STEPS.length - 1)];
      this.tutorialBanner.hidden = false;
      this.tutorialTitle.textContent = step.title;
      this.tutorialText.textContent = step.instruction;
      if (step.highlightTarget) {
        const target = document.getElementById(step.highlightTarget);
        if (target) target.classList.add("tutorial-pulse");
      }
    }
    resizeCanvases() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.max(1, Math.floor(window.innerWidth * dpr));
      const bh = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (this.bgCanvas.width !== bw || this.bgCanvas.height !== bh) {
        this.bgCanvas.width = bw;
        this.bgCanvas.height = bh;
      }
      const rect = this.canvasStage.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const ew = Math.max(1, Math.floor(rect.width * dpr));
        const eh = Math.max(1, Math.floor(rect.height * dpr));
        if (this.evCanvas.width !== ew || this.evCanvas.height !== eh) {
          this.evCanvas.width = ew;
          this.evCanvas.height = eh;
        }
      }
    }
    step(dt) {
      if (this.paused) return;
      const clamped = Math.min(0.1, Math.max(0, dt));
      this.time += clamped;
      const targetCrop = this.uncropped ? 1 : 0;
      if (this.cropProgress < targetCrop) {
        this.cropProgress = Math.min(1, this.cropProgress + clamped * 1.45);
      }
      if (this.scanProgress >= 0) {
        this.scanProgress += clamped * 1.35;
        if (this.scanProgress > 1.05) {
          this.scanProgress = -1;
        }
      }
    }
    renderFrame() {
      if (this.screen === "title" || this.screen === "gameover") {
        drawTitleBackdrop(this.bgCanvas, this.time);
      } else if (this.screen === "playing") {
        this.renderer.render(this.evCanvas, {
          caseData: this.currentCase,
          time: this.time,
          cropProgress: this.cropProgress,
          scanProgress: this.scanProgress,
          loupeActive: this.loupeActive,
          pointerNormX: this.pointerNormX,
          pointerNormY: this.pointerNormY,
          pointerInside: this.pointerInside,
          pinnedClueIds: this.pinnedVisualClues,
          hoveredClueId: this.hoveredClueId
        });
      }
    }
    loop(nowMs) {
      const dt = (nowMs - this.lastRafMs) / 1e3;
      this.lastRafMs = nowMs;
      this.step(dt);
      this.renderFrame();
      requestAnimationFrame((ts) => this.loop(ts));
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, Math.ceil(this.trust / 25)),
        player: {
          trust: this.trust,
          quota: this.quota,
          quotaTarget: QUOTA_TARGET,
          caseIndex: this.caseIndex,
          totalCases: CASES.length
        },
        activeTab: this.activeTab,
        loupeActive: this.loupeActive,
        uncropped: this.uncropped,
        pinnedCount: this.pinnedClues.length,
        outletsChecked: this.checkedOutlets.size,
        tutorialStep: this.tutorialStep,
        paused: this.paused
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
          self.renderFrame();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startShift() {
          self.startShift();
        }
      };
    }
  };
  async function boot() {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200))
      ]);
    }
    new TruthLensGame();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      void boot();
    });
  } else {
    void boot();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FzZXMudHMiLCAiLi4vc3JjL3NjZW5lUmVuZGVyZXIudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4TmFtZSA9XG4gIHwgJ2NsaWNrJ1xuICB8ICdsb3VwZSdcbiAgfCAnc2NhbidcbiAgfCAndW5jcm9wJ1xuICB8ICdwaW4nXG4gIHwgJ291dGxldCdcbiAgfCAnc3RhbXAnXG4gIHwgJ3N1Y2Nlc3MnXG4gIHwgJ2FsZXJ0J1xuICB8ICdwb3B1cCc7XG5cbmV4cG9ydCBjbGFzcyBGb3JlbnNpY3NBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbVRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21TdGVwID0gMDtcbiAgcHJpdmF0ZSBiZ21SdW5uaW5nID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoaW5pdGlhbE11dGVkID0gZmFsc2UpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjQsXG4gICAgICBzZnhWb2x1bWU6IDAuNTUsXG4gICAgICBtdXRlZDogaW5pdGlhbE11dGVkLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd0cnV0aF9sZW5zX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMzUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtUnVubmluZykge1xuICAgICAgdGhpcy5zdGFydEJnbSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnNldE11dGVkKG11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbmV4dCAmJiAhdGhpcy5iZ21SdW5uaW5nKSB7XG4gICAgICB0aGlzLnN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHVibGljIHN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmJnbVJ1bm5pbmcpIHJldHVybjtcbiAgICB0aGlzLmJnbVJ1bm5pbmcgPSB0cnVlO1xuICAgIGNvbnN0IHN0ZXBNcyA9IDI2MDsgLy8gfjExNSBCUE0gaW52ZXN0aWdhdGl2ZSA4dGgtbm90ZSBwdWxzZVxuICAgIHRoaXMuYmdtVGltZXIgPSB3aW5kb3cuc2V0SW50ZXJ2YWwoKCkgPT4ge1xuICAgICAgdGhpcy5wbGF5QmdtU3RlcCgpO1xuICAgIH0sIHN0ZXBNcyk7XG4gIH1cblxuICBwdWJsaWMgc3RvcEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmJnbVJ1bm5pbmcgPSBmYWxzZTtcbiAgICBpZiAodGhpcy5iZ21UaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFySW50ZXJ2YWwodGhpcy5iZ21UaW1lcik7XG4gICAgICB0aGlzLmJnbVRpbWVyID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBsYXlCZ21TdGVwKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5iZ21HYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgY3R4LnN0YXRlICE9PSAncnVubmluZycgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBzdGVwID0gdGhpcy5iZ21TdGVwICUgMTY7XG4gICAgdGhpcy5iZ21TdGVwICs9IDE7XG5cbiAgICAvLyBTdWJ0bGUgRC1taW5vciBpbnZlc3RpZ2F0aXZlIHN5bnRoIGJhc3MgcHVsc2VcbiAgICBjb25zdCBiYXNzTm90ZXMgPSBbNzMuNDIsIDAsIDczLjQyLCAwLCA4Ny4zMSwgMCwgODIuNDEsIDAsIDY1LjQxLCAwLCA2NS40MSwgMCwgNzMuNDIsIDAsIDk4LjAsIDBdO1xuICAgIGNvbnN0IGJhc3NGcmVxID0gYmFzc05vdGVzW3N0ZXBdO1xuICAgIGlmIChiYXNzRnJlcSA+IDApIHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoYmFzc0ZyZXEsIG5vdyk7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMzQwLCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjQsIG5vdyArIDAuMDIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMjIpO1xuICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMjQpO1xuICAgIH1cblxuICAgIC8vIEFpcnkgbmV3c3Jvb20gYXJwZWdnaW8gYmxpcCBvbiBzcGFyc2Ugc3RlcHNcbiAgICBjb25zdCBhcnBOb3RlcyA9IFsyOTMuNjYsIDAsIDAsIDM0OS4yMywgMCwgMCwgNDQwLjAsIDAsIDM5Mi4wLCAwLCAwLCAzMjkuNjMsIDAsIDAsIDI5My42NiwgMF07XG4gICAgY29uc3QgYXJwRnJlcSA9IGFycE5vdGVzW3N0ZXBdO1xuICAgIGlmIChhcnBGcmVxID4gMCkge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGFycEZyZXEsIG5vdyk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4wNzUsIG5vdyArIDAuMDE1KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjI4KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMyk7XG4gICAgfVxuXG4gICAgLy8gU29mdCByaHl0aG1pYyBuZXdzcm9vbSB0aWNrIG9uIGV2ZW4gc3RlcHNcbiAgICBpZiAoc3RlcCAlIDIgPT09IDApIHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NxdWFyZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKHN0ZXAgJSA0ID09PSAwID8gMTg1MCA6IDE0MDAsIG5vdyk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoc3RlcCAlIDQgPT09IDAgPyAwLjAyMiA6IDAuMDEyLCBub3cgKyAwLjAwMyk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDUsIG5vdyArIDAuMDMpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYnVzKTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgMC4wMzUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Z4KG5hbWU6IFNmeE5hbWUpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3QgYnVzID0gdGhpcy5tYW5hZ2VyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWJ1cyB8fCB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG4gICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHZvaWQgY3R4LnJlc3VtZSgpO1xuICAgIH1cblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIHN3aXRjaCAobmFtZSkge1xuICAgICAgY2FzZSAnY2xpY2snOlxuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICd0cmlhbmdsZScsIDY4MCwgNTIwLCAwLjA1LCAwLjE4LCBub3cpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2xvdXBlJzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAnc2luZScsIDUyMCwgODgwLCAwLjA3LCAwLjIsIG5vdyk7XG4gICAgICAgIHRoaXMudG9uZShjdHgsIGJ1cywgJ3RyaWFuZ2xlJywgMTIwMCwgOTYwLCAwLjA0LCAwLjEyLCBub3cgKyAwLjAzKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdzY2FuJzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAnc2luZScsIDQyMCwgOTYwLCAwLjI4LCAwLjE4LCBub3cpO1xuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICdzaW5lJywgNjQwLCAxMjgwLCAwLjI0LCAwLjEyLCBub3cgKyAwLjEpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3VuY3JvcCc6XG4gICAgICAgIHRoaXMudG9uZShjdHgsIGJ1cywgJ3RyaWFuZ2xlJywgMjYwLCA1MjAsIDAuMjIsIDAuMjIsIG5vdyk7XG4gICAgICAgIHRoaXMudG9uZShjdHgsIGJ1cywgJ3NpbmUnLCA1MjAsIDc4MCwgMC4xOCwgMC4xNCwgbm93ICsgMC4wOCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAncGluJzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAnc2luZScsIDc0MCwgMTExMCwgMC4wOCwgMC4yNCwgbm93KTtcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAnc2luZScsIDExMTAsIDE0ODAsIDAuMSwgMC4xOCwgbm93ICsgMC4wNik7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnb3V0bGV0JzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAndHJpYW5nbGUnLCA1ODcuMzMsIDU4Ny4zMywgMC4wNywgMC4xOCwgbm93KTtcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAndHJpYW5nbGUnLCA4ODAsIDg4MCwgMC4xMiwgMC4yLCBub3cgKyAwLjA3KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdwb3B1cCc6XG4gICAgICAgIHRoaXMudG9uZShjdHgsIGJ1cywgJ3NpbmUnLCA0ODAsIDcyMCwgMC4xLCAwLjE2LCBub3cpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3N0YW1wJzoge1xuICAgICAgICAvLyBUYWN0aWxlIHN0YW1wIHRodWQgKGxvdyBwdW5jaCArIHNob3J0IGNsaWNrKVxuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICdzaW5lJywgMTY1LCA1MiwgMC4xNiwgMC40Miwgbm93KTtcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAnc3F1YXJlJywgMjQwLCA4MCwgMC4wNSwgMC4xNiwgbm93KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdzdWNjZXNzJzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAndHJpYW5nbGUnLCA1MjMuMjUsIDUyMy4yNSwgMC4xMiwgMC4yMiwgbm93KTtcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAndHJpYW5nbGUnLCA2NTkuMjUsIDY1OS4yNSwgMC4xNCwgMC4yMiwgbm93ICsgMC4wOSk7XG4gICAgICAgIHRoaXMudG9uZShjdHgsIGJ1cywgJ3RyaWFuZ2xlJywgNzgzLjk5LCAxMDQ2LjUsIDAuMjQsIDAuMjUsIG5vdyArIDAuMTgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2FsZXJ0JzpcbiAgICAgICAgdGhpcy50b25lKGN0eCwgYnVzLCAnc2F3dG9vdGgnLCAyNjAsIDE5NSwgMC4xOCwgMC4yLCBub3cpO1xuICAgICAgICB0aGlzLnRvbmUoY3R4LCBidXMsICdzYXd0b290aCcsIDE5NSwgMTQ1LCAwLjIyLCAwLjIsIG5vdyArIDAuMTYpO1xuICAgICAgICBicmVhaztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRvbmUoXG4gICAgY3R4OiBBdWRpb0NvbnRleHQsXG4gICAgYnVzOiBHYWluTm9kZSxcbiAgICB0eXBlOiBPc2NpbGxhdG9yVHlwZSxcbiAgICBmcmVxU3RhcnQ6IG51bWJlcixcbiAgICBmcmVxRW5kOiBudW1iZXIsXG4gICAgZHVyYXRpb246IG51bWJlcixcbiAgICBwZWFrR2FpbjogbnVtYmVyLFxuICAgIHN0YXJ0VGltZTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gdHlwZTtcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXFTdGFydCwgc3RhcnRUaW1lKTtcbiAgICBpZiAoZnJlcUVuZCAhPT0gZnJlcVN0YXJ0KSB7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoTWF0aC5tYXgoMjAsIGZyZXFFbmQpLCBzdGFydFRpbWUgKyBkdXJhdGlvbik7XG4gICAgfVxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnRUaW1lKTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUocGVha0dhaW4sIHN0YXJ0VGltZSArIE1hdGgubWluKDAuMDE1LCBkdXJhdGlvbiAqIDAuMjUpKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDgsIHN0YXJ0VGltZSArIGR1cmF0aW9uKTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoYnVzKTtcbiAgICBvc2Muc3RhcnQoc3RhcnRUaW1lKTtcbiAgICBvc2Muc3RvcChzdGFydFRpbWUgKyBkdXJhdGlvbiArIDAuMDIpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5zdG9wQmdtKCk7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ2FzZURhdGEsIENvbmNlcHRQb3B1cCwgVHV0b3JpYWxTdGVwIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX1BPUFVQUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdFBvcHVwPiA9IHtcbiAgZGF0ZV9jaGVjazoge1xuICAgIGlkOiAnZGF0ZV9jaGVjaycsXG4gICAgYmFkZ2U6ICdGT1JFTlNJQyBUT09MIFx1MjAyMiBEQVRFIENIRUNLJyxcbiAgICB0aXRsZTogJ1JldmVyc2UtSW1hZ2UgRGF0ZSBDaGVjaycsXG4gICAgd2hhdEl0SXM6XG4gICAgICAnQSBSZXZlcnNlLUltYWdlIFNlYXJjaCBzY2FucyBhIHBob3RvXHUyMDE5cyB2aXN1YWwgZmluZ2VycHJpbnQgdG8gZmluZCB0aGUgZWFybGllc3QgZGF0ZSBpdCBhcHBlYXJlZCBvbmxpbmVcdTIwMTRldmVuIGlmIHNvbWVvbmUgY2hhbmdlZCB0aGUgY2FwdGlvbi4nLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ09sZCBzdG9ybSwgcHJvdGVzdCwgb3IgY2VsZWJyYXRpb24gcGhvdG9zIGFyZSBvZnRlbiByZWN5Y2xlZCBhcyBcImJyZWFraW5nIG5ld3MgdG9kYXkuXCIgQWx3YXlzIGNoZWNrIHdoZW4gYSBkcmFtYXRpYyBwaG90byB3YXMgZmlyc3QgcG9zdGVkIScsXG4gICAgYWNjZW50OiAnY3lhbicsXG4gIH0sXG4gIHVuY3JvcDoge1xuICAgIGlkOiAndW5jcm9wJyxcbiAgICBiYWRnZTogJ0ZPUkVOU0lDIFRPT0wgXHUyMDIyIEZSQU1FIFdJREVOSU5HJyxcbiAgICB0aXRsZTogJ1dpZGVuIEZyYW1lIChVbmNyb3ApJyxcbiAgICB3aGF0SXRJczpcbiAgICAgICdDcm9wcGluZyB0cmltcyBhd2F5IHRoZSBlZGdlcyBvZiBhIHBob3RvLiBXaWRlbmluZyB0aGUgZnJhbWUgcmVzdG9yZXMgd2hhdCB3YXMgaGlkZGVuIG91dHNpZGUgdGhlIGJvcmRlcnMuJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdBIHRpZ2h0IGNyb3AgY2FuIG1ha2UgMTIgcGVvcGxlIGxvb2sgbGlrZSBhIG1hc3NpdmUgY3Jvd2Qgb3IgaGlkZSBhIG1vdmllIGNhbWVyYSBjcmV3LiBBbHdheXMgYXNrOiBcIldoYXQgbWlnaHQgYmUganVzdCBvdXRzaWRlIHRoZSBmcmFtZT9cIicsXG4gICAgYWNjZW50OiAnYW1iZXInLFxuICB9LFxuICBsb3VwZToge1xuICAgIGlkOiAnbG91cGUnLFxuICAgIGJhZGdlOiAnRk9SRU5TSUMgVE9PTCBcdTIwMjIgWk9PTSBMT1VQRScsXG4gICAgdGl0bGU6ICdab29tIExvdXBlICYgQXJ0aWZhY3QgSW5zcGVjdGlvbicsXG4gICAgd2hhdEl0SXM6XG4gICAgICAnRHJhZyBvciBob3ZlciB0aGUgWm9vbSBMb3VwZSB0byBtYWduaWZ5IGZpbmUgZGV0YWlsc1x1MjAxNGxpa2UgYmFja2dyb3VuZCB0ZXh0LCBoYW5kcywgc2hhZG93cywgYW5kIGVkZ2VzXHUyMDE0d2hlcmUgQUkgZ2VuZXJhdG9ycyBhbmQgcGhvdG8gZWRpdHMgbGVhdmUgbWlzdGFrZXMuJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdMb29rIGZvciBtZWx0aW5nIHN0cmFpZ2h0IGxpbmVzLCBzY3JhbWJsZWQgc2lnbiBsZXR0ZXJzLCBleHRyYSBmaW5nZXJzLCBvciBzaGFkb3dzIHBvaW50aW5nIGluIG9wcG9zaXRlIGRpcmVjdGlvbnMuIFRhcCBhbnkgY2x1ZSB5b3Ugc3BvdCB0byBwaW4gaXQhJyxcbiAgICBhY2NlbnQ6ICdjeWFuJyxcbiAgfSxcbiAgbWV0YWRhdGE6IHtcbiAgICBpZDogJ21ldGFkYXRhJyxcbiAgICBiYWRnZTogJ0ZPUkVOU0lDIFRPT0wgXHUyMDIyIE1FVEFEQVRBICYgU1lOQycsXG4gICAgdGl0bGU6ICdNZXRhZGF0YSAmIEF1ZGlvLVZpc3VhbCBTeW5jJyxcbiAgICB3aGF0SXRJczpcbiAgICAgICdNZXRhZGF0YSAobGlrZSBFWElGIGNhbWVyYSB0YWdzKSByZWNvcmRzIHdoZW4gYW5kIGhvdyBhIGZpbGUgd2FzIGNyZWF0ZWQuIEF1ZGlvLVZpc3VhbCBTeW5jIGNoZWNrcyB3aGV0aGVyIGEgc3BlYWtlclx1MjAxOXMgbGlwcyBtYXRjaCB0aGUgc291bmQgd2F2ZWZvcm0uJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdNaXNzaW5nIGNhbWVyYSBpbmZvLCBBSSBzb2Z0d2FyZSB0YWdzLCBvciBhIHZvaWNlIHRyYWNrIHRoYXQgZHJpZnRzIG91dCBvZiBzeW5jIHdpdGggYSBzcGVha2VyXHUyMDE5cyBtb3V0aCBhcmUgc3Ryb25nIGNsdWVzIG9mIGEgc3ludGhldGljIGRlZXBmYWtlLicsXG4gICAgYWNjZW50OiAncm9zZScsXG4gIH0sXG4gIG91dGxldHM6IHtcbiAgICBpZDogJ291dGxldHMnLFxuICAgIGJhZGdlOiAnRk9SRU5TSUMgSEFCSVQgXHUyMDIyIFBST1ZFTkFOQ0UnLFxuICAgIHRpdGxlOiAnVHdvLU91dGxldCBQcm92ZW5hbmNlIENoZWNrJyxcbiAgICB3aGF0SXRJczpcbiAgICAgICdQcm92ZW5hbmNlIG1lYW5zIHdoZXJlIGEgc3RvcnkgdHJ1bHkgY2FtZSBmcm9tLiBQcm9mZXNzaW9uYWwgZmFjdC1jaGVja2VycyBjcm9zcy1jaGVjayBicmVha2luZyBjbGFpbXMgd2l0aCBhdCBsZWFzdCBUV08gaW5kZXBlbmRlbnQsIHRydXN0d29ydGh5IG91dGxldHMuJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdJZiBhIHdpbGQgXCJicmVha2luZ1wiIGNsYWltIG9ubHkgYXBwZWFycyBvbiBvbmUgdW5rbm93biBzb2NpYWwgYWNjb3VudCBhbmQgemVybyBpbmRlcGVuZGVudCBuZXdzcm9vbXMgY29uZmlybSBpdCwgcGF1c2UgYmVmb3JlIHNoYXJpbmchJyxcbiAgICBhY2NlbnQ6ICdlbWVyYWxkJyxcbiAgfSxcbiAgYXV0aGVudGljX2xlc3Nvbjoge1xuICAgIGlkOiAnYXV0aGVudGljX2xlc3NvbicsXG4gICAgYmFkZ2U6ICdNRURJQSBMSVRFUkFDWSBUSVAnLFxuICAgIHRpdGxlOiAnTm90IEV2ZXJ5dGhpbmcgSXMgRmFrZSEnLFxuICAgIHdoYXRJdElzOlxuICAgICAgJ0dvb2QgdmVyaWZpY2F0aW9uIGlzIGFib3V0IGZpbmRpbmcgdGhlIHRydXRoXHUyMDE0bm90IGNhbGxpbmcgZXZlcnl0aGluZyBmYWtlLiBSZWFsIGJyZWFraW5nIG5ld3MgYWxzbyBuZWVkcyBjYXJlZnVsIGNoZWNraW5nIGJlZm9yZSB5b3UgcHVibGlzaC4nLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ1doZW4gdGhlIGRhdGUgbWF0Y2hlcywgdGhlIHdpZGVyIGZyYW1lIGZpdHMsIGRldGFpbHMgbG9vayBuYXR1cmFsLCBhbmQgdHdvIGluZGVwZW5kZW50IG91dGxldHMgY29uZmlybSB0aGUgZXZlbnQsIHlvdSBjYW4gc2FmZWx5IHZlcmlmeSBpdCBhcyBBdXRoZW50aWMhJyxcbiAgICBhY2NlbnQ6ICdlbWVyYWxkJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICBpZDogJ3N0ZXBfZGF0ZScsXG4gICAgdGl0bGU6ICdTdGVwIDEgb2YgNSBcdTIwMTQgQ2hlY2sgdGhlIERhdGUnLFxuICAgIGluc3RydWN0aW9uOlxuICAgICAgJ1dlbGNvbWUgdG8gVHJ1dGggTGVucyEgUHJvdGVjdCBSZWFkZXIgVHJ1c3QgYW5kIGhpdCB5b3VyIERhaWx5IFF1b3RhICg0IHZlcmlmaWVkIHJlcG9ydHMpLiBTdGFydCBieSBjbGlja2luZyB0aGUgREFURSB0YWIgYW5kIHJ1bm5pbmcgYSBSZXZlcnNlLUltYWdlIERhdGUgQ2hlY2suJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICd0YWItZGF0ZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZXBfcGluJyxcbiAgICB0aXRsZTogJ1N0ZXAgMiBvZiA1IFx1MjAxNCBQaW4gWW91ciBFdmlkZW5jZScsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnQWhhISBUaGlzIHBob3RvIGZpcnN0IGFwcGVhcmVkIGluIDIwMTQsIG5vdCB0b2RheS4gQ2xpY2sgXCJQaW4gRGF0ZSBGaW5kaW5nXCIgdG8gYXR0YWNoIHRoaXMgcHJvb2YgdG8geW91ciBFdmlkZW5jZSBQaW5ib2FyZC4nLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ2J0bi1waW4tZGF0ZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZXBfaW5zcGVjdCcsXG4gICAgdGl0bGU6ICdTdGVwIDMgb2YgNSBcdTIwMTQgSW5zcGVjdCB3aXRoIHRoZSBMb3VwZScsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnT3BlbiB0aGUgSU5TUEVDVCB0YWIsIHR1cm4gb24gdGhlIFpvb20gTG91cGUsIGFuZCBpbnNwZWN0IHRoZSBnbG93aW5nIGNsdWUgaG90c3BvdCBvbiB0aGUgYnJpY2sgd2FsbCAob3IgY2xpY2sgaXQgZGlyZWN0bHkpIHRvIHZlcmlmeSB0aGUgMjAxNCBiYW5uZXIhJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICd0YWItaW5zcGVjdCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZXBfb3V0bGV0cycsXG4gICAgdGl0bGU6ICdTdGVwIDQgb2YgNSBcdTIwMTQgVmVyaWZ5IHdpdGggMiBPdXRsZXRzJyxcbiAgICBpbnN0cnVjdGlvbjpcbiAgICAgICdCZWZvcmUgcHVibGlzaGluZywgb3BlbiB0aGUgT1VUTEVUUyB0YWIgYW5kIGNoZWNrIGF0IGxlYXN0IFRXTyBpbmRlcGVuZGVudCBuZXdzIG91dGxldHMgdG8gY29uZmlybSB3aGF0IHJlYWxseSBoYXBwZW5lZCB0b2RheS4nLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ3RhYi1vdXRsZXRzJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RlcF9wdWJsaXNoJyxcbiAgICB0aXRsZTogJ1N0ZXAgNSBvZiA1IFx1MjAxNCBQdWJsaXNoIFlvdXIgRmFjdC1DaGVjaycsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnT3BlbiB0aGUgUkVQT1JUIHRhYiwgY2hvb3NlIFwiTWlzbGVhZGluZyAvIE91dCBvZiBDb250ZXh0XCIgKGEgcmVhbCAyMDE0IHBob3RvIHJlY3ljbGVkIGFzIHRvZGF5XHUyMDE5cyBuZXdzKSwgYW5kIGNsaWNrIFB1Ymxpc2ggRmFjdC1DaGVjayBSZXBvcnQhJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICd0YWItcmVwb3J0JyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDQVNFUzogQ2FzZURhdGFbXSA9IFtcbiAge1xuICAgIGlkOiAnY2FzZV8wMV9mbG9vZCcsXG4gICAgY2FzZU51bWJlcjogMSxcbiAgICBzY2VuZUlkOiAnZmxvb2RfMjAxNCcsXG4gICAgbWVkaWFUeXBlOiAnUEhPVE8nLFxuICAgIGNsYWltZWRIZWFkbGluZTogJ0JSRUFLSU5HOiBEb3dudG93biBSaXZlcmZyb250IEZsb29kcyBPdmVybmlnaHQhJyxcbiAgICBjbGFpbWVkU291cmNlOiAnVmlyYWxQdWxzZSBOb3cgKFNvY2lhbCBSZXBvc3QpJyxcbiAgICBjbGFpbWVkVGltZXN0YW1wOiAnVE9EQVkgXHUyMDIyIDA2OjE0IEFNJyxcbiAgICBjbGFpbWVkQ2FwdGlvbjpcbiAgICAgICdcIldhdGVyIGlzIHdhaXN0LWRlZXAgb24gTWFpbiBTdHJlZXQgcmlnaHQgbm93ISBTaGFyZSBpbW1lZGlhdGVseSB0byB3YXJuIGNvbW11dGVycyFcIicsXG4gICAgaW5pdGlhbENyb3A6IHsgeDogMC4wNCwgeTogMC4wNCwgdzogMC45MiwgaDogMC45MiB9LFxuICAgIGhhc0RlY2VwdGl2ZUNyb3A6IGZhbHNlLFxuICAgIHVuY3JvcFN1bW1hcnk6XG4gICAgICAnRnVsbCBmcmFtZSBzaG93cyB0aGUgc2FtZSBmbG9vZGVkIGJyaWNrIHN0cmVldCBhbmQgc2lkZXdhbGsuIE5vIGhpZGRlbiBmaWxtIGNyZXdcdTIwMTR0aGUgdHJpY2sgaGVyZSBpcyB0aGUgREFURSwgbm90IHRoZSBjcm9wLicsXG4gICAgdW5jcm9wUGluTGFiZWw6ICdGdWxsIHN0cmVldCBmcmFtZSBjaGVja2VkIChubyBjcm9wIHRyaWNrKScsXG4gICAgcmV2ZXJzZUltYWdlOiB7XG4gICAgICBmb3VuZEVhcmxpZXI6IHRydWUsXG4gICAgICBmaXJzdFNlZW5EYXRlOiAnT2N0IDE0LCAyMDE0JyxcbiAgICAgIG9yaWdpbmFsU291cmNlOiAnUml2ZXJ2aWV3IEdhemV0dGUgXHUyMDE0IE9sZCBIYXJib3IgU3Rvcm0gQXJjaGl2ZScsXG4gICAgICBvcmlnaW5hbENvbnRleHQ6XG4gICAgICAgICdBcmNoaXZlZCBwaG90byBmcm9tIHRoZSBPY3RvYmVyIDIwMTQgY29hc3RhbCBzdG9ybSB0aGF0IGZsb29kZWQgT2xkIEhhcmJvciBkdXJpbmcgdGhlIEF1dHVtbiBIYXJ2ZXN0IEV4cG8uJyxcbiAgICAgIHNpbWlsYXJpdHlQY3Q6IDk5LFxuICAgICAgcGluTGFiZWw6ICdSZXZlcnNlLWltYWdlIG1hdGNoOiBQaG90byBpcyBmcm9tIE9jdCAxNCwgMjAxNCcsXG4gICAgfSxcbiAgICBtZXRhZGF0YToge1xuICAgICAgY2FwdHVyZURhdGU6ICcyMDE0LTEwLTE0IDE3OjQyOjA4JyxcbiAgICAgIGNhbWVyYURldmljZTogJ0Nhbm9uLVN0eWxlIERTTFIgKE9sZCBIYXJib3IgUHJlc3MpJyxcbiAgICAgIGdwc0xvY2F0aW9uOiAnT2xkIEhhcmJvciBCcmljayBEaXN0cmljdCcsXG4gICAgICBjcm9wU3RhdHVzOiAnT3JpZ2luYWwgOTYlIGFzcGVjdCByYXRpbycsXG4gICAgICBzb2Z0d2FyZVRhZzogJ0FyY2hpdmVTY2FuIEpQRUcgdjIuMScsXG4gICAgICBhdWRpb1N5bmNTdGF0dXM6ICdOL0EgXHUyMDE0IFN0aWxsIEltYWdlJyxcbiAgICAgIGlzU3VzcGljaW91czogdHJ1ZSxcbiAgICAgIHN1c3BpY2lvdXNSZWFzb246ICdFWElGIGNhcHR1cmUgdGltZXN0YW1wIGlzIGZyb20gT2N0b2JlciAyMDE0XHUyMDE0bm90IHRvZGF5LicsXG4gICAgfSxcbiAgICB2aXN1YWxDbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2NsdWVfYmFubmVyXzIwMTQnLFxuICAgICAgICBsYWJlbDogJzIwMTQgSGFydmVzdCBCYW5uZXInLFxuICAgICAgICBzaG9ydFRhZzogJzIwMTQgQkFOTkVSJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ01hZ25pZnlpbmcgdGhlIGJyaWNrIHN0b3JlZnJvbnQgcmV2ZWFscyBhIGZhZGVkIGJhbm5lciByZWFkaW5nIFwiQVVUVU1OIEhBUlZFU1QgRVhQTyAyMDE0XCIuJyxcbiAgICAgICAgeDogMC43MixcbiAgICAgICAgeTogMC4zNCxcbiAgICAgICAgcmFkaXVzOiAwLjA4NSxcbiAgICAgICAgY2F0ZWdvcnk6ICdkYXRlJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBvdXRsZXRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWN3XzEnLFxuICAgICAgICBvdXRsZXROYW1lOiAnTWV0cm8gQ2l2aWMgV2lyZScsXG4gICAgICAgIHRhZ2xpbmU6ICdSZWdpb25hbCBQdWJsaWMgTmV3c3Jvb20nLFxuICAgICAgICBzdGFuY2U6ICdjb250cmFkaWN0cycsXG4gICAgICAgIGhlYWRsaW5lOiAnUml2ZXJmcm9udCBEcnkgJiBDbGVhciBUaGlzIE1vcm5pbmcnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdDaXR5IHdhdGVyIGdhdWdlcyBhcmUgbm9ybWFsIGFuZCBhbGwgZG93bnRvd24gc3RyZWV0cyBhcmUgZHJ5LiBObyBmbG9vZCBhZHZpc29yaWVzIGFyZSBhY3RpdmUgdG9kYXkuJyxcbiAgICAgICAgdGltZXN0YW1wOiAnVE9EQVkgXHUyMDIyIDA2OjMwIEFNJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGRfMScsXG4gICAgICAgIG91dGxldE5hbWU6ICdIYXJib3JsaW5lIERpc3BhdGNoJyxcbiAgICAgICAgdGFnbGluZTogJ0xvY2FsIEludmVzdGlnYXRpdmUgRGVzaycsXG4gICAgICAgIHN0YW5jZTogJ2NvbnRyYWRpY3RzJyxcbiAgICAgICAgaGVhZGxpbmU6ICdWaXJhbCBGbG9vZCBQaG90byBJcyBGcm9tIDIwMTQgU3Rvcm0nLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdPdXIgYXJjaGl2ZSB0ZWFtIG1hdGNoZWQgdGhlIGJsdWUgZGVsaXZlcnkgdmFuIGFuZCBicmljayBzdG9yZWZyb250IHRvIHRoZSBPY3RvYmVyIDIwMTQgaGFyYm9yIHN0b3JtLicsXG4gICAgICAgIHRpbWVzdGFtcDogJ1RPREFZIFx1MjAyMiAwNjo0MiBBTScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2lmbF8xJyxcbiAgICAgICAgb3V0bGV0TmFtZTogJ0luZGVwZW5kZW50IEZhY3QgTGFiJyxcbiAgICAgICAgdGFnbGluZTogJ05vbi1Qcm9maXQgVmVyaWZpY2F0aW9uIEh1YicsXG4gICAgICAgIHN0YW5jZTogJ2NvbnRyYWRpY3RzJyxcbiAgICAgICAgaGVhZGxpbmU6ICdSZWN5Y2xlZCBBcmNoaXZlIEltYWdlIEZsYWdnZWQnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdSZWFsIHBob3RvZ3JhcGggZnJvbSAyMDE0IGJlaW5nIHJlcG9zdGVkIHdpdGggYSBmYWxzZSBcImJyZWFraW5nIHRvZGF5XCIgY2FwdGlvbi4nLFxuICAgICAgICB0aW1lc3RhbXA6ICdUT0RBWSBcdTIwMjIgMDY6NTAgQU0nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnbWlzbGVhZGluZycsXG4gICAgdmVyZGljdEV4cGxhbmF0aW9uOlxuICAgICAgJ1RoaXMgaXMgYSByZWFsIHBob3RvLCBidXQgaXQgd2FzIHRha2VuIGR1cmluZyBhIDIwMTQgc3Rvcm1cdTIwMTRub3QgdG9kYXkhIFJlY3ljbGluZyBvbGQgcGhvdG9zIGFzIGJyZWFraW5nIG5ld3MgaXMgYSBjbGFzc2ljIFwiTWlzbGVhZGluZyAvIE91dCBvZiBDb250ZXh0XCIgdHJpY2suJyxcbiAgICBrZXlUYWtlYXdheTpcbiAgICAgICdBbHdheXMgcnVuIGEgUmV2ZXJzZS1JbWFnZSBEYXRlIENoZWNrIGJlZm9yZSBzaGFyaW5nIGRyYW1hdGljIGJyZWFraW5nLXdlYXRoZXIgcG9zdHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV8wMl9yYWxseScsXG4gICAgY2FzZU51bWJlcjogMixcbiAgICBzY2VuZUlkOiAncmFsbHlfY3JvcCcsXG4gICAgbWVkaWFUeXBlOiAnUEhPVE8nLFxuICAgIGNsYWltZWRIZWFkbGluZTogJ01BU1NJVkUgMTAsMDAwLVBlcnNvbiBSYWxseSBGaWxscyBDaXZpYyBQbGF6YSEnLFxuICAgIGNsYWltZWRTb3VyY2U6ICdDaXZpY0J1enogU3RyZWFtJyxcbiAgICBjbGFpbWVkVGltZXN0YW1wOiAnVE9EQVkgXHUyMDIyIDA5OjMwIEFNJyxcbiAgICBjbGFpbWVkQ2FwdGlvbjpcbiAgICAgICdcIlVuYmVsaWV2YWJsZSB0dXJub3V0XHUyMDE0dGhlIGVudGlyZSBwbGF6YSBpcyBwYWNrZWQgc2hvdWxkZXIgdG8gc2hvdWxkZXIhXCInLFxuICAgIGluaXRpYWxDcm9wOiB7IHg6IDAuMzMsIHk6IDAuMjcsIHc6IDAuMzQsIGg6IDAuNDQgfSxcbiAgICBoYXNEZWNlcHRpdmVDcm9wOiB0cnVlLFxuICAgIHVuY3JvcFN1bW1hcnk6XG4gICAgICAnV2lkZW5pbmcgdGhlIGZyYW1lIHJldmVhbHMgYW4gYWxtb3N0IGVtcHR5IGdyYXkgcGFya2luZyBsb3QhIE9ubHkgMTIgYWN0b3JzIGFyZSBodWRkbGVkIHRvZ2V0aGVyIGluIGZyb250IG9mIHN0dWRpbyBsaWdodHMgYW5kIGEgYm9vbSBtaWNyb3Bob25lLicsXG4gICAgdW5jcm9wUGluTGFiZWw6ICdVbmNyb3AgcmV2ZWFscyBlbXB0eSBwYXJraW5nIGxvdCAmIHNtYWxsIGZpbG0gY3JldycsXG4gICAgcmV2ZXJzZUltYWdlOiB7XG4gICAgICBmb3VuZEVhcmxpZXI6IGZhbHNlLFxuICAgICAgZmlyc3RTZWVuRGF0ZTogJ1RvZGF5IFx1MjAyMiAwOToyOCBBTScsXG4gICAgICBvcmlnaW5hbFNvdXJjZTogJ05vIGVhcmxpZXIgYXJjaGl2ZSBtYXRjaGVzIGZvdW5kJyxcbiAgICAgIG9yaWdpbmFsQ29udGV4dDpcbiAgICAgICAgJ1RoaXMgcGhvdG8gd2FzIHRha2VuIHRvZGF5LCBzbyB0aGUgZGF0ZSBpcyByZWFsXHUyMDE0dHJ5IHdpZGVuaW5nIHRoZSBmcmFtZSB0byBjaGVjayB0aGUgZnVsbCBjb250ZXh0IScsXG4gICAgICBzaW1pbGFyaXR5UGN0OiAwLFxuICAgICAgcGluTGFiZWw6ICdQaG90byB3YXMgdGFrZW4gdG9kYXkgKG5vIG9sZGVyIGFyY2hpdmUgbWF0Y2gpJyxcbiAgICB9LFxuICAgIG1ldGFkYXRhOiB7XG4gICAgICBjYXB0dXJlRGF0ZTogJ1RPREFZIFx1MjAyMiAwODo1MDoxOScsXG4gICAgICBjYW1lcmFEZXZpY2U6ICdDaW5lbWFQcm8gNEsgU3RpbGwgR3JhYicsXG4gICAgICBncHNMb2NhdGlvbjogJ1N0dWRpbyBMb3QgQiAoV2VzdHNpZGUpJyxcbiAgICAgIGNyb3BTdGF0dXM6ICdIRUFWSUxZIENST1BQRUQgXHUyMDE0IFNob3dpbmcgb25seSAyOCUgb2YgZnJhbWUnLFxuICAgICAgc29mdHdhcmVUYWc6ICdRdWlja0Nyb3AgRWRpdG9yJyxcbiAgICAgIGF1ZGlvU3luY1N0YXR1czogJ04vQSBcdTIwMTQgU3RpbGwgSW1hZ2UnLFxuICAgICAgaXNTdXNwaWNpb3VzOiB0cnVlLFxuICAgICAgc3VzcGljaW91c1JlYXNvbjogJ0ltYWdlIHdhcyBoZWF2aWx5IGNyb3BwZWQgKDI4JSBvZiBvcmlnaW5hbCkgYW5kIEdQUyBzYXlzIFN0dWRpbyBMb3QgQiwgbm90IENpdmljIFBsYXphLicsXG4gICAgfSxcbiAgICB2aXN1YWxDbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2NsdWVfZmlsbV9jcmV3JyxcbiAgICAgICAgbGFiZWw6ICdTdHVkaW8gQm9vbSBNaWMgJiBMaWdodCBSaWcnLFxuICAgICAgICBzaG9ydFRhZzogJ0ZJTE0gQ1JFVycsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdPdXRzaWRlIHRoZSB0aWdodCBjcm9wLCBhIGNyZXcgbWVtYmVyIGhvbGRzIGEgYm9vbSBtaWNyb3Bob25lIGJlc2lkZSBhIHRyaXBvZCBzdHVkaW8gbGlnaHQuJyxcbiAgICAgICAgeDogMC44MixcbiAgICAgICAgeTogMC40OCxcbiAgICAgICAgcmFkaXVzOiAwLjA5LFxuICAgICAgICByZXF1aXJlc1VuY3JvcDogdHJ1ZSxcbiAgICAgICAgY2F0ZWdvcnk6ICdjb250ZXh0JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2x1ZV9wZXJtaXRfc2lnbicsXG4gICAgICAgIGxhYmVsOiAnXCJGaWxtIFBlcm1pdCBcdTIwMTQgU2V0IEJcIiBTaWduJyxcbiAgICAgICAgc2hvcnRUYWc6ICdTRVQgQiBTSUdOJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0EgeWVsbG93IGN1cmIgc2lnbiBvbiB0aGUgbGVmdCByZWFkcyBcIkNPTU1FUkNJQUwgRklMTSBQRVJNSVQgXHUyMDE0IFNFVCBCXCIsIHByb3ZpbmcgdGhpcyBpcyBhIHNtYWxsIGFkIHNob290LicsXG4gICAgICAgIHg6IDAuMTYsXG4gICAgICAgIHk6IDAuNjIsXG4gICAgICAgIHJhZGl1czogMC4wODUsXG4gICAgICAgIHJlcXVpcmVzVW5jcm9wOiB0cnVlLFxuICAgICAgICBjYXRlZ29yeTogJ3RleHQnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIG91dGxldHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtY3dfMicsXG4gICAgICAgIG91dGxldE5hbWU6ICdNZXRybyBDaXZpYyBXaXJlJyxcbiAgICAgICAgdGFnbGluZTogJ1JlZ2lvbmFsIFB1YmxpYyBOZXdzcm9vbScsXG4gICAgICAgIHN0YW5jZTogJ2NvbnRyYWRpY3RzJyxcbiAgICAgICAgaGVhZGxpbmU6ICdDaXZpYyBQbGF6YSBRdWlldCBXaXRoIE5vIFJhbGx5IFRvZGF5JyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnUmVwb3J0ZXJzIGF0IENpdmljIFBsYXphIGNvbmZpcm1lZCBub3JtYWwgbW9ybmluZyBmb290IHRyYWZmaWMgYW5kIHplcm8gc2NoZWR1bGVkIGRlbW9uc3RyYXRpb25zLicsXG4gICAgICAgIHRpbWVzdGFtcDogJ1RPREFZIFx1MjAyMiAwOTo0NSBBTScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hkXzInLFxuICAgICAgICBvdXRsZXROYW1lOiAnSGFyYm9ybGluZSBEaXNwYXRjaCcsXG4gICAgICAgIHRhZ2xpbmU6ICdMb2NhbCBJbnZlc3RpZ2F0aXZlIERlc2snLFxuICAgICAgICBzdGFuY2U6ICdjb250cmFkaWN0cycsXG4gICAgICAgIGhlYWRsaW5lOiAnQWQgQWdlbmN5IEZpbG1lZCAxMi1QZXJzb24gUHJvbW8gaW4gTG90IEInLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdDaXR5IHBlcm1pdCBsb2dzIHNob3cgQnJpZ2h0U3BhcmsgQWRzIHJlc2VydmVkIFBhcmtpbmcgTG90IEIgZnJvbSA4XHUyMDEzMTAgQU0gZm9yIGEgMTItZXh0cmEgY29tbWVyY2lhbC4nLFxuICAgICAgICB0aW1lc3RhbXA6ICdUT0RBWSBcdTIwMjIgMDk6NTIgQU0nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdpZmxfMicsXG4gICAgICAgIG91dGxldE5hbWU6ICdJbmRlcGVuZGVudCBGYWN0IExhYicsXG4gICAgICAgIHRhZ2xpbmU6ICdOb24tUHJvZml0IFZlcmlmaWNhdGlvbiBIdWInLFxuICAgICAgICBzdGFuY2U6ICdjb250cmFkaWN0cycsXG4gICAgICAgIGhlYWRsaW5lOiAnVGlnaHQgQ3JvcCBFeGFnZ2VyYXRlcyBDcm93ZCBTaXplJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnWm9vbWluZyBpbiB0aWdodGx5IG9uIGEgc21hbGwgZ3JvdXAgaGlkZXMgdGhlIGVtcHR5IGxvdCBhbmQgZmlsbSBjcmV3IGFyb3VuZCB0aGVtLicsXG4gICAgICAgIHRpbWVzdGFtcDogJ1RPREFZIFx1MjAyMiAwOTo1OCBBTScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdtaXNsZWFkaW5nJyxcbiAgICB2ZXJkaWN0RXhwbGFuYXRpb246XG4gICAgICAnRXZlbiB0aG91Z2ggdGhlIHBob3RvIHdhcyB0YWtlbiB0b2RheSwgYSB0aWdodCBjcm9wIGhpZCB0aGUgZW1wdHkgcGFya2luZyBsb3QgYW5kIGZpbG0gY3JldyB0byBtYWtlIDEyIGFjdG9ycyBsb29rIGxpa2UgMTAsMDAwIHBlb3BsZSEnLFxuICAgIGtleVRha2Vhd2F5OlxuICAgICAgJ1RpZ2h0IGNyb3BzIGNhbiBjb21wbGV0ZWx5IGNoYW5nZSBhIHBob3RvXHUyMDE5cyBtZWFuaW5nLiBBbHdheXMgbG9vayBmb3Igd2lkZXIgYW5nbGVzIGFuZCBjb250ZXh0LicsXG4gICAgaW50cm9Db25jZXB0SWQ6ICd1bmNyb3AnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzAzX3NvbGFyJyxcbiAgICBjYXNlTnVtYmVyOiAzLFxuICAgIHNjZW5lSWQ6ICdzb2xhcl9oaWdoJyxcbiAgICBtZWRpYVR5cGU6ICdQSE9UTycsXG4gICAgY2xhaW1lZEhlYWRsaW5lOiAnU29sYXIgTWljcm9ncmlkIENhbm9weSBPcGVucyBhdCBQaW5lY3Jlc3QgSGlnaCEnLFxuICAgIGNsYWltZWRTb3VyY2U6ICdQaW5lY3Jlc3QgU2Nob29sIERpc3RyaWN0IFByZXNzJyxcbiAgICBjbGFpbWVkVGltZXN0YW1wOiAnVE9EQVkgXHUyMDIyIDExOjA1IEFNJyxcbiAgICBjbGFpbWVkQ2FwdGlvbjpcbiAgICAgICdcIlN0dWRlbnRzIGFuZCBQcmluY2lwYWwgTW9yYWxlcyBjdXQgdGhlIHJpYmJvbiBvbiB0aGUgbmV3IHN0dWRlbnQtZGVzaWduZWQgc29sYXIgY2Fub3B5IGluIHRoZSBtYWluIGNvdXJ0eWFyZC5cIicsXG4gICAgaW5pdGlhbENyb3A6IHsgeDogMC4wOCwgeTogMC4wNiwgdzogMC44NCwgaDogMC44NiB9LFxuICAgIGhhc0RlY2VwdGl2ZUNyb3A6IGZhbHNlLFxuICAgIHVuY3JvcFN1bW1hcnk6XG4gICAgICAnV2lkZW5pbmcgdGhlIGZyYW1lIHNob3dzIHRoZSBmdWxsIFBpbmVjcmVzdCBIaWdoIGNvdXJ0eWFyZCwgYmxlYWNoZXJzLCB0cmVlcywgYW5kIGEgbG9jYWwgbmV3cyB2YW5cdTIwMTQxMDAlIGNvbnNpc3RlbnQgd2l0aCB0aGUgc3RvcnkhJyxcbiAgICB1bmNyb3BQaW5MYWJlbDogJ1dpZGVyIGZyYW1lIGNvbmZpcm1zIHNjaG9vbCBjb3VydHlhcmQgJiBuZXdzIHZhbicsXG4gICAgcmV2ZXJzZUltYWdlOiB7XG4gICAgICBmb3VuZEVhcmxpZXI6IGZhbHNlLFxuICAgICAgZmlyc3RTZWVuRGF0ZTogJ1RvZGF5IFx1MjAyMiAxMTowMiBBTScsXG4gICAgICBvcmlnaW5hbFNvdXJjZTogJ1BpbmVjcmVzdCBEaXN0cmljdCBNZWRpYSBQb3J0YWwnLFxuICAgICAgb3JpZ2luYWxDb250ZXh0OlxuICAgICAgICAnT3JpZ2luYWwgcGhvdG9ncmFwaCBmaXJzdCBwdWJsaXNoZWQgMyBtaW51dGVzIGFnbyBieSB0aGUgb2ZmaWNpYWwgc2Nob29sIGRpc3RyaWN0IHByZXNzIG9mZmljZS4nLFxuICAgICAgc2ltaWxhcml0eVBjdDogMCxcbiAgICAgIHBpbkxhYmVsOiAnT3JpZ2luYWwgcGhvdG8gcHVibGlzaGVkIHRvZGF5IGJ5IHNjaG9vbCBkaXN0cmljdCcsXG4gICAgfSxcbiAgICBtZXRhZGF0YToge1xuICAgICAgY2FwdHVyZURhdGU6ICdUT0RBWSBcdTIwMjIgMTA6NTU6MTInLFxuICAgICAgY2FtZXJhRGV2aWNlOiAnUHJvTGVucyBNaXJyb3JsZXNzIE01JyxcbiAgICAgIGdwc0xvY2F0aW9uOiAnUGluZWNyZXN0IEhpZ2ggTWFpbiBDb3VydHlhcmQnLFxuICAgICAgY3JvcFN0YXR1czogJ1N0YW5kYXJkIDkyJSBwcmVzcyBjcm9wJyxcbiAgICAgIHNvZnR3YXJlVGFnOiAnQ2FtZXJhIE9yaWdpbmFsIFJBVyAtPiBKUEcnLFxuICAgICAgYXVkaW9TeW5jU3RhdHVzOiAnTi9BIFx1MjAxNCBTdGlsbCBJbWFnZScsXG4gICAgICBpc1N1c3BpY2lvdXM6IGZhbHNlLFxuICAgICAgc3VzcGljaW91c1JlYXNvbjogJ0FsbCBFWElGIG1ldGFkYXRhIChkYXRlLCBHUFMsIGNhbWVyYSkgbWF0Y2hlcyB0aGUgY2xhaW1lZCBjZXJlbW9ueS4nLFxuICAgIH0sXG4gICAgdmlzdWFsQ2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbHVlX2NyaXNwX2Jhbm5lcicsXG4gICAgICAgIGxhYmVsOiAnQ3Jpc3AgTGVnaWJsZSBTY2hvb2wgQmFubmVyJyxcbiAgICAgICAgc2hvcnRUYWc6ICdDTEVBUiBURVhUJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1VuZGVyIHRoZSBab29tIExvdXBlLCB0aGUgYmFubmVyIHRleHQgXCJQSU5FQ1JFU1QgU09MQVIgTEFCXCIgaXMgc2hhcnAsIGV2ZW5seSBzcGFjZWQsIGFuZCBmcmVlIG9mIEFJIGdsaXRjaGVzLicsXG4gICAgICAgIHg6IDAuNSxcbiAgICAgICAgeTogMC4yNyxcbiAgICAgICAgcmFkaXVzOiAwLjA5LFxuICAgICAgICBjYXRlZ29yeTogJ3RleHQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbHVlX2NvbnNpc3RlbnRfc2hhZG93cycsXG4gICAgICAgIGxhYmVsOiAnQ29uc2lzdGVudCBOYXR1cmFsIFNoYWRvd3MnLFxuICAgICAgICBzaG9ydFRhZzogJ1JFQUwgU0hBRE9XUycsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdTaGFkb3dzIGZyb20gdGhlIGNhbm9weSBwb3N0cywgc3R1ZGVudHMsIGFuZCB0cmVlcyBhbGwgYW5nbGUgY29uc2lzdGVudGx5IHRvd2FyZCB0aGUgbm9ydGhlYXN0LicsXG4gICAgICAgIHg6IDAuNjUsXG4gICAgICAgIHk6IDAuNzgsXG4gICAgICAgIHJhZGl1czogMC4wOSxcbiAgICAgICAgY2F0ZWdvcnk6ICdsaWdodGluZycsXG4gICAgICB9LFxuICAgIF0sXG4gICAgb3V0bGV0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ21jd18zJyxcbiAgICAgICAgb3V0bGV0TmFtZTogJ01ldHJvIENpdmljIFdpcmUnLFxuICAgICAgICB0YWdsaW5lOiAnUmVnaW9uYWwgUHVibGljIE5ld3Nyb29tJyxcbiAgICAgICAgc3RhbmNlOiAnY29ycm9ib3JhdGVzJyxcbiAgICAgICAgaGVhZGxpbmU6ICdQaW5lY3Jlc3QgSGlnaCBMYXVuY2hlcyBTdHVkZW50IFNvbGFyIE1pY3JvZ3JpZCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ091ciBlZHVjYXRpb24gcmVwb3J0ZXIgYXR0ZW5kZWQgdGhlIDEwOjU1IEFNIHJpYmJvbi1jdXR0aW5nIGNlcmVtb255IGluIFBpbmVjcmVzdCBIaWdoXHUyMDE5cyBjb3VydHlhcmQuJyxcbiAgICAgICAgdGltZXN0YW1wOiAnVE9EQVkgXHUyMDIyIDExOjEyIEFNJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGRfMycsXG4gICAgICAgIG91dGxldE5hbWU6ICdIYXJib3JsaW5lIERpc3BhdGNoJyxcbiAgICAgICAgdGFnbGluZTogJ0xvY2FsIEludmVzdGlnYXRpdmUgRGVzaycsXG4gICAgICAgIHN0YW5jZTogJ2NvcnJvYm9yYXRlcycsXG4gICAgICAgIGhlYWRsaW5lOiAnQ2xlYW4gRW5lcmd5IE1pbGVzdG9uZSBhdCBQaW5lY3Jlc3QgQ291cnR5YXJkJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnRGlzdHJpY3Qgb2ZmaWNpYWxzIGFuZCBlbmdpbmVlcmluZyBzdHVkZW50cyB1bnZlaWxlZCB0aGUgNDAtcGFuZWwgc29sYXIgY2Fub3B5IHRoaXMgbW9ybmluZy4nLFxuICAgICAgICB0aW1lc3RhbXA6ICdUT0RBWSBcdTIwMjIgMTE6MTggQU0nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdpZmxfMycsXG4gICAgICAgIG91dGxldE5hbWU6ICdJbmRlcGVuZGVudCBGYWN0IExhYicsXG4gICAgICAgIHRhZ2xpbmU6ICdOb24tUHJvZml0IFZlcmlmaWNhdGlvbiBIdWInLFxuICAgICAgICBzdGFuY2U6ICdjb3Jyb2JvcmF0ZXMnLFxuICAgICAgICBoZWFkbGluZTogJ1ZlcmlmaWVkIEF1dGhlbnRpYyBMb2NhbCBFdmVudCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0VYSUYgZGF0ZSwgbmF0dXJhbCBsaWdodGluZywgdW5nYXJibGVkIHNpZ25hZ2UsIGFuZCBtdWx0aXBsZSBvbi1zaXRlIHJlcG9ydGVycyBjb25maXJtIGF1dGhlbnRpY2l0eS4nLFxuICAgICAgICB0aW1lc3RhbXA6ICdUT0RBWSBcdTIwMjIgMTE6MjAgQU0nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnYXV0aGVudGljJyxcbiAgICB2ZXJkaWN0RXhwbGFuYXRpb246XG4gICAgICAnRXZlcnkgY2hlY2sgbGluZXMgdXAhIFRoZSBwaG90byBpcyBvcmlnaW5hbCBmcm9tIHRvZGF5LCB0aGUgbGlnaHRpbmcgYW5kIHRleHQgYXJlIG5hdHVyYWwsIG1ldGFkYXRhIG1hdGNoZXMsIGFuZCB0d28gaW5kZXBlbmRlbnQgb3V0bGV0cyB3ZXJlIG9uLXNpdGUuJyxcbiAgICBrZXlUYWtlYXdheTpcbiAgICAgICdWZXJpZmljYXRpb24gaXNuXHUyMDE5dCBqdXN0IGFib3V0IHNwb3R0aW5nIGZha2VzXHUyMDE0aXRcdTIwMTlzIGhvdyB3ZSBjb25maXJtIHJlYWwgbmV3cyB3ZSBjYW4gdHJ1c3QuJyxcbiAgICBpbnRyb0NvbmNlcHRJZDogJ2F1dGhlbnRpY19sZXNzb24nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzA0X2plbGx5ZmlzaCcsXG4gICAgY2FzZU51bWJlcjogNCxcbiAgICBzY2VuZUlkOiAnamVsbHlmaXNoX2FpJyxcbiAgICBtZWRpYVR5cGU6ICdQSE9UTycsXG4gICAgY2xhaW1lZEhlYWRsaW5lOiAnVU5SRUFMOiBHaWFudCBHbG93aW5nIEplbGx5ZmlzaCBGbG9hdHMgT3ZlciBIYXJib3IgQnJpZGdlIScsXG4gICAgY2xhaW1lZFNvdXJjZTogJ1NreVdhdGNoIFZpcmFsIENsaXBzJyxcbiAgICBjbGFpbWVkVGltZXN0YW1wOiAnVE9EQVkgXHUyMDIyIDAxOjQwIFBNJyxcbiAgICBjbGFpbWVkQ2FwdGlvbjpcbiAgICAgICdcIkNhdWdodCB0aGlzIGdsb3dpbmcgc2VhIGNyZWF0dXJlIGhvdmVyaW5nIG92ZXIgdGhlIGJyaWRnZSEgTm9ib2R5IGNhbiBleHBsYWluIGl0IVwiJyxcbiAgICBpbml0aWFsQ3JvcDogeyB4OiAwLjAzLCB5OiAwLjAzLCB3OiAwLjk0LCBoOiAwLjk0IH0sXG4gICAgaGFzRGVjZXB0aXZlQ3JvcDogZmFsc2UsXG4gICAgdW5jcm9wU3VtbWFyeTpcbiAgICAgICdGdWxsIGZyYW1lIHNob3dzIHRoZSBlbnRpcmUgYnJpZGdlIGFuZCBiYXlcdTIwMTRubyBoaWRkZW4gcHJvcHMuIEluc3BlY3QgY2xvc2VseSB3aXRoIHRoZSBab29tIExvdXBlIGZvciBzeW50aGV0aWMgQUkgYXJ0aWZhY3RzIScsXG4gICAgdW5jcm9wUGluTGFiZWw6ICdGdWxsIGJyaWRnZSBmcmFtZSBjaGVja2VkXHUyMDE0aW5zcGVjdCBkZXRhaWxzIGNsb3NlbHknLFxuICAgIHJldmVyc2VJbWFnZToge1xuICAgICAgZm91bmRFYXJsaWVyOiBmYWxzZSxcbiAgICAgIGZpcnN0U2VlbkRhdGU6ICdUb2RheSBcdTIwMjIgMDE6MzYgUE0nLFxuICAgICAgb3JpZ2luYWxTb3VyY2U6ICdBbm9ueW1vdXMgc29jaWFsIHVwbG9hZCAoNCBtaW4gYWdvKScsXG4gICAgICBvcmlnaW5hbENvbnRleHQ6XG4gICAgICAgICdCcmFuZC1uZXcgaW1hZ2Ugd2l0aCBubyBuZXdzcm9vbSBvcmlnaW4uIEJyYW5kLW5ldyBkb2Vzblx1MjAxOXQgbWVhbiByZWFsXHUyMDE0QUkgaW1hZ2VzIGFyZSBhbHNvIGJyYW5kLW5ldyEnLFxuICAgICAgc2ltaWxhcml0eVBjdDogMCxcbiAgICAgIHBpbkxhYmVsOiAnTm8gcHJpb3IgYXJjaGl2ZVx1MjAxNHVwbG9hZGVkIGJ5IGFub255bW91cyBhY2NvdW50JyxcbiAgICB9LFxuICAgIG1ldGFkYXRhOiB7XG4gICAgICBjYXB0dXJlRGF0ZTogJ01JU1NJTkcgLyBTVFJJUFBFRCcsXG4gICAgICBjYW1lcmFEZXZpY2U6ICdOb25lIChObyBDYW1lcmEgU2Vuc29yIERhdGEpJyxcbiAgICAgIGdwc0xvY2F0aW9uOiAnVW5hdmFpbGFibGUnLFxuICAgICAgY3JvcFN0YXR1czogJ1NxdWFyZS10by1XaWRlIEFJIFVwc2NhbGUnLFxuICAgICAgc29mdHdhcmVUYWc6ICdTeW50aERpZmZ1c2VyIHY0LjIgKEFJIEdlbmVyYXRvciknLFxuICAgICAgYXVkaW9TeW5jU3RhdHVzOiAnTi9BIFx1MjAxNCBTdGlsbCBJbWFnZScsXG4gICAgICBpc1N1c3BpY2lvdXM6IHRydWUsXG4gICAgICBzdXNwaWNpb3VzUmVhc29uOlxuICAgICAgICAnQ2FtZXJhIEVYSUYgZGF0YSBpcyBjb21wbGV0ZWx5IG1pc3NpbmcgYW5kIHNvZnR3YXJlIG1ldGFkYXRhIGZsYWdzIFwiU3ludGhEaWZmdXNlciB2NC4yXCIuJyxcbiAgICB9LFxuICAgIHZpc3VhbENsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2x1ZV9tZWx0aW5nX2NhYmxlcycsXG4gICAgICAgIGxhYmVsOiAnTWVsdGluZyBCcmlkZ2UgQ2FibGVzJyxcbiAgICAgICAgc2hvcnRUYWc6ICdNRUxUSU5HIExJTkVTJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1VuZGVyIHRoZSBab29tIExvdXBlLCB0aGUgc3RlZWwgc3VzcGVuc2lvbiBjYWJsZXMgYmVuZCBhbmQgbWVsdCBsaWtlIHdhdnkgbm9vZGxlcyBpbnN0ZWFkIG9mIGhhbmdpbmcgc3RyYWlnaHQuJyxcbiAgICAgICAgeDogMC4yNSxcbiAgICAgICAgeTogMC4zNyxcbiAgICAgICAgcmFkaXVzOiAwLjA4NSxcbiAgICAgICAgY2F0ZWdvcnk6ICd0ZXh0dXJlJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2x1ZV9nYXJibGVkX3NpZ24nLFxuICAgICAgICBsYWJlbDogJ0dhcmJsZWQgQUkgSGlnaHdheSBTaWduJyxcbiAgICAgICAgc2hvcnRUYWc6ICdHQVJCTEVEIFRFWFQnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnVGhlIGdyZWVuIHJvYWQgc2lnbiBkaXNwbGF5cyBzY3JhbWJsZWQgbm9uc2Vuc2UgZ2x5cGhzIChcIkg0UjhcdTAwRDhSIDhSMUQ2XHUwMzlFXCIpXHUyMDE0YSBjbGFzc2ljIEFJIGdlbmVyYXRpb24gZXJyb3IuJyxcbiAgICAgICAgeDogMC43OCxcbiAgICAgICAgeTogMC42NSxcbiAgICAgICAgcmFkaXVzOiAwLjA4NSxcbiAgICAgICAgY2F0ZWdvcnk6ICd0ZXh0JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2x1ZV9zaGFkb3dfbWlzbWF0Y2gnLFxuICAgICAgICBsYWJlbDogJ0ltcG9zc2libGUgTGlnaHRpbmcgJiBTaGFkb3dzJyxcbiAgICAgICAgc2hvcnRUYWc6ICdCQUQgU0hBRE9XUycsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdUaGUgZ2xvd2luZyBuZW9uIGplbGx5ZmlzaCBjYXN0cyB6ZXJvIGxpZ2h0IG9udG8gdGhlIHdhdGVyIGJlbG93LCBhbmQgYm9hcmR3YWxrIHNoYWRvd3MgcG9pbnQgaW4gb3Bwb3NpdGUgZGlyZWN0aW9ucyEnLFxuICAgICAgICB4OiAwLjUyLFxuICAgICAgICB5OiAwLjc5LFxuICAgICAgICByYWRpdXM6IDAuMDksXG4gICAgICAgIGNhdGVnb3J5OiAnbGlnaHRpbmcnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIG91dGxldHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtY3dfNCcsXG4gICAgICAgIG91dGxldE5hbWU6ICdNZXRybyBDaXZpYyBXaXJlJyxcbiAgICAgICAgdGFnbGluZTogJ1JlZ2lvbmFsIFB1YmxpYyBOZXdzcm9vbScsXG4gICAgICAgIHN0YW5jZTogJ2NvbnRyYWRpY3RzJyxcbiAgICAgICAgaGVhZGxpbmU6ICdIYXJib3IgQnJpZGdlIENhbWVyYXMgU2hvdyBDbGVhciBTa2llcycsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0xpdmUgRE9UIGJyaWRnZSBjYW1lcmFzIHNob3cgbm9ybWFsIGFmdGVybm9vbiB0cmFmZmljIGFuZCBjbGVhciBza2llc1x1MjAxNHplcm8gZmxvYXRpbmcgb2JqZWN0cy4nLFxuICAgICAgICB0aW1lc3RhbXA6ICdUT0RBWSBcdTIwMjIgMDE6NDggUE0nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoZF80JyxcbiAgICAgICAgb3V0bGV0TmFtZTogJ0hhcmJvcmxpbmUgRGlzcGF0Y2gnLFxuICAgICAgICB0YWdsaW5lOiAnTG9jYWwgSW52ZXN0aWdhdGl2ZSBEZXNrJyxcbiAgICAgICAgc3RhbmNlOiAnY29udHJhZGljdHMnLFxuICAgICAgICBoZWFkbGluZTogJ1BvcnQgQXV0aG9yaXR5IENvbmZpcm1zIFZpcmFsIEltYWdlIElzIEZha2UnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdObyBtYXJpbmVycywgcGlsb3RzLCBvciBjb21tdXRlcnMgcmVwb3J0ZWQgYW55dGhpbmcgdW51c3VhbCBvdmVyIHRoZSBoYXJib3IgdG9kYXkuJyxcbiAgICAgICAgdGltZXN0YW1wOiAnVE9EQVkgXHUyMDIyIDAxOjUyIFBNJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaWZsXzQnLFxuICAgICAgICBvdXRsZXROYW1lOiAnSW5kZXBlbmRlbnQgRmFjdCBMYWInLFxuICAgICAgICB0YWdsaW5lOiAnTm9uLVByb2ZpdCBWZXJpZmljYXRpb24gSHViJyxcbiAgICAgICAgc3RhbmNlOiAnY29udHJhZGljdHMnLFxuICAgICAgICBoZWFkbGluZTogJ0FJLUdlbmVyYXRlZCBJbWFnZSBEZXRlY3RlZCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1dhcnBlZCBicmlkZ2UgY2FibGVzLCBnYXJibGVkIHNpZ24gbGV0dGVycywgYW5kIG1pc3NpbmcgY2FtZXJhIG1ldGFkYXRhIGNvbmZpcm0gc3ludGhldGljIGdlbmVyYXRpb24uJyxcbiAgICAgICAgdGltZXN0YW1wOiAnVE9EQVkgXHUyMDIyIDAxOjU1IFBNJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VmVyZGljdDogJ2ZhYnJpY2F0ZWQnLFxuICAgIHZlcmRpY3RFeHBsYW5hdGlvbjpcbiAgICAgICdUaGlzIGVudGlyZSBzY2VuZSB3YXMgZ2VuZXJhdGVkIGJ5IEFJISBNZWx0aW5nIGJyaWRnZSBjYWJsZXMsIGdhcmJsZWQgc2lnbiB0ZXh0LCBpbXBvc3NpYmxlIHNoYWRvd3MsIGFuZCBtaXNzaW5nIGNhbWVyYSBFWElGIHByb3ZlIGl0IGlzIEZhYnJpY2F0ZWQgLyBTeW50aGV0aWMuJyxcbiAgICBrZXlUYWtlYXdheTpcbiAgICAgICdXaGVuIGFuIGltYWdlIGxvb2tzIGphdy1kcm9wcGluZywgem9vbSBpbiBvbiBiYWNrZ3JvdW5kIGxpbmVzLCB0ZXh0IHNpZ25zLCBhbmQgcmVmbGVjdGlvbnMhJyxcbiAgICBpbnRyb0NvbmNlcHRJZDogJ2xvdXBlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV8wNV9kZWVwZmFrZScsXG4gICAgY2FzZU51bWJlcjogNSxcbiAgICBzY2VuZUlkOiAnZGVlcGZha2VfcHJlc3MnLFxuICAgIG1lZGlhVHlwZTogJ1ZJREVPIENMSVAnLFxuICAgIGNsYWltZWRIZWFkbGluZTogJ1RyYW5zaXQgRGlyZWN0b3IgQW5ub3VuY2VzIEZyZWUgSG92ZXItQnVzZXMgVG9tb3Jyb3chJyxcbiAgICBjbGFpbWVkU291cmNlOiAnTWV0cm9MZWFrIENsaXBzJyxcbiAgICBjbGFpbWVkVGltZXN0YW1wOiAnVE9EQVkgXHUyMDIyIDAzOjIwIFBNJyxcbiAgICBjbGFpbWVkQ2FwdGlvbjpcbiAgICAgICdcIldhdGNoIERpcmVjdG9yIEVsZW5hIFZhbmNlIGFubm91bmNlIHRoYXQgYWxsIGNpdHkgYnVzZXMgd2lsbCBiZSByZXBsYWNlZCB3aXRoIGZyZWUgaG92ZXItYnVzZXMgYXQgZGF3biFcIicsXG4gICAgaW5pdGlhbENyb3A6IHsgeDogMC4wMywgeTogMC4wMywgdzogMC45NCwgaDogMC45NCB9LFxuICAgIGhhc0RlY2VwdGl2ZUNyb3A6IGZhbHNlLFxuICAgIHVuY3JvcFN1bW1hcnk6XG4gICAgICAnRnVsbCBicm9hZGNhc3QgZnJhbWUgc2hvd3MgdGhlIHN0dWRpbyBwb2RpdW0gYW5kIGxvd2VyLXRoaXJkIHRpY2tlci4gQ2hlY2sgdGhlIFpvb20gTG91cGUgQU5EIHRoZSBBdWRpby1WaXN1YWwgU3luYyByZWFkb3V0IScsXG4gICAgdW5jcm9wUGluTGFiZWw6ICdGdWxsIHN0dWRpbyBmcmFtZSBjaGVja2VkXHUyMDE0aW5zcGVjdCBmYWNlICYgYXVkaW8gc3luYycsXG4gICAgcmV2ZXJzZUltYWdlOiB7XG4gICAgICBmb3VuZEVhcmxpZXI6IHRydWUsXG4gICAgICBmaXJzdFNlZW5EYXRlOiAnMyBXZWVrcyBBZ28gKERlYyAxKScsXG4gICAgICBvcmlnaW5hbFNvdXJjZTogJ0NpdHkgQ2hhbm5lbCBcdTIwMTQgUm91dGluZSBUcmFuc2l0IEJ1ZGdldCBCcmllZmluZycsXG4gICAgICBvcmlnaW5hbENvbnRleHQ6XG4gICAgICAgICdUaGUgcG9kaXVtIHZpZGVvIGZyYW1lIG1hdGNoZXMgYSByb3V0aW5lIGJ1ZGdldCBtZWV0aW5nIGZyb20gMyB3ZWVrcyBhZ29cdTIwMTRzb21lb25lIHN3YXBwZWQgdGhlIGZhY2UgbW92ZW1lbnQgYW5kIGF1ZGlvIScsXG4gICAgICBzaW1pbGFyaXR5UGN0OiA5MSxcbiAgICAgIHBpbkxhYmVsOiAnQmFzZSBwb2RpdW0gY2xpcCByZWN5Y2xlZCBmcm9tIERlYyAxIGJ1ZGdldCBtZWV0aW5nJyxcbiAgICB9LFxuICAgIG1ldGFkYXRhOiB7XG4gICAgICBjYXB0dXJlRGF0ZTogJ1JFLUVOQ09ERUQgVE9EQVkgXHUyMDIyIDAzOjExIFBNJyxcbiAgICAgIGNhbWVyYURldmljZTogJ1N0cmlwcGVkIChSZS1yZW5kZXJlZCBNUDQpJyxcbiAgICAgIGdwc0xvY2F0aW9uOiAnTm9uZScsXG4gICAgICBjcm9wU3RhdHVzOiAnMTY6OSBCcm9hZGNhc3QgUmUtZW5jb2RlJyxcbiAgICAgIHNvZnR3YXJlVGFnOiAnRmFjZVN3YXBOZXQgKyBWb2ljZUNsb25lIFN5bnRoJyxcbiAgICAgIGF1ZGlvU3luY1N0YXR1czogJ0FMRVJUOiArMzQwbXMgTGlwLVN5bmMgRHJpZnQgJiBWb2ljZS1DbG9uZSBTcGlrZSAoNC4yIGtIeiknLFxuICAgICAgaXNTdXNwaWNpb3VzOiB0cnVlLFxuICAgICAgc3VzcGljaW91c1JlYXNvbjpcbiAgICAgICAgJ0xpcC1zeW5jIGxhZ3MgMzQwbXMgYmVoaW5kIHNwZWVjaCBwZWFrcywgYW5kIGF1ZGlvIHNwZWN0cnVtIHNob3dzIHN5bnRoZXRpYyB2b2ljZS1jbG9uaW5nIGFydGlmYWN0cy4nLFxuICAgIH0sXG4gICAgdmlzdWFsQ2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbHVlX3NraW5fd2FycCcsXG4gICAgICAgIGxhYmVsOiAnSmF3bGluZSBTa2luIFdhcnBpbmcgJiBIYWxvJyxcbiAgICAgICAgc2hvcnRUYWc6ICdTS0lOIFdBUlAnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnTWFnbmlmeWluZyB0aGUgamF3bGluZSBhbmQgZ2xhc3NlcyByZXZlYWxzIGEgYmx1cnJ5LCBzaGltbWVyaW5nIG1hc2sgYm91bmRhcnkgd2hlcmUgYSBkZWVwZmFrZSBmYWNlIHdhcyBwYXN0ZWQgb24uJyxcbiAgICAgICAgeDogMC41LFxuICAgICAgICB5OiAwLjM2LFxuICAgICAgICByYWRpdXM6IDAuMDg1LFxuICAgICAgICBjYXRlZ29yeTogJ3RleHR1cmUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbHVlX3NpeF9maW5nZXJzJyxcbiAgICAgICAgbGFiZWw6ICdEaXN0b3J0ZWQgNi1GaW5nZXIgSGFuZCAmIFNlYWwnLFxuICAgICAgICBzaG9ydFRhZzogJzYgRklOR0VSUycsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdUaGUgaGFuZCByZXN0aW5nIG9uIHRoZSBwb2RpdW0gaGFzIDYgd2FycGVkIGZpbmdlcnMsIGFuZCB0aGUgcG9kaXVtIHNlYWwgdGV4dCBpcyBzY3JhbWJsZWQgKFwiTVx1MDM5RVRSXHUwMEQ4IFRSNE5TMVRcIikuJyxcbiAgICAgICAgeDogMC42MixcbiAgICAgICAgeTogMC42NyxcbiAgICAgICAgcmFkaXVzOiAwLjA5LFxuICAgICAgICBjYXRlZ29yeTogJ3RleHR1cmUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbHVlX2F1ZGlvX3N5bmMnLFxuICAgICAgICBsYWJlbDogJ0F1ZGlvLVZpc3VhbCBMaXAtU3luYyBEcmlmdCcsXG4gICAgICAgIHNob3J0VGFnOiAnU1lOQyBEUklGVCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdUaGUgbGl2ZSBhdWRpbyB3YXZlZm9ybSBzcGlrZXMgbG91ZGx5IHdoaWxlIHRoZSBzcGVha2VyXHUyMDE5cyBtb3V0aCBpcyBjbG9zZWQgKCszNDBtcyBzcGxpY2UgbWlzbWF0Y2gpLicsXG4gICAgICAgIHg6IDAuNSxcbiAgICAgICAgeTogMC44OSxcbiAgICAgICAgcmFkaXVzOiAwLjA5LFxuICAgICAgICBjYXRlZ29yeTogJ2F1ZGlvJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBvdXRsZXRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWN3XzUnLFxuICAgICAgICBvdXRsZXROYW1lOiAnTWV0cm8gQ2l2aWMgV2lyZScsXG4gICAgICAgIHRhZ2xpbmU6ICdSZWdpb25hbCBQdWJsaWMgTmV3c3Jvb20nLFxuICAgICAgICBzdGFuY2U6ICdjb250cmFkaWN0cycsXG4gICAgICAgIGhlYWRsaW5lOiAnVHJhbnNpdCBBZ2VuY3kgRGVidW5rcyBWaXJhbCBIb3Zlci1CdXMgQ2xpcCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0RpcmVjdG9yIEVsZW5hIFZhbmNlIGRpZCBub3QgaG9sZCBhIGJyaWVmaW5nIHRvZGF5OyB0aGUgYWdlbmN5IGNvbmZpcm1lZCBubyBob3Zlci1idXMgcHJvZ3JhbSBleGlzdHMuJyxcbiAgICAgICAgdGltZXN0YW1wOiAnVE9EQVkgXHUyMDIyIDAzOjMyIFBNJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGRfNScsXG4gICAgICAgIG91dGxldE5hbWU6ICdIYXJib3JsaW5lIERpc3BhdGNoJyxcbiAgICAgICAgdGFnbGluZTogJ0xvY2FsIEludmVzdGlnYXRpdmUgRGVzaycsXG4gICAgICAgIHN0YW5jZTogJ2NvbnRyYWRpY3RzJyxcbiAgICAgICAgaGVhZGxpbmU6ICdBdWRpbyBMYWIgRmxhZ3MgU3ludGhldGljIFZvaWNlIENsb25lJyxcbiAgICAgICAgc3VtbWFyeTpcbiAgICAgICAgICAnRm9yZW5zaWMgYW5hbHlzdHMgbWF0Y2hlZCB0aGUgYmFja2Ryb3AgdG8gYSBEZWMgMSBidWRnZXQgbWVldGluZyBhbmQgZGV0ZWN0ZWQgYSBjbG9uZWQgdm9pY2UgdHJhY2suJyxcbiAgICAgICAgdGltZXN0YW1wOiAnVE9EQVkgXHUyMDIyIDAzOjM4IFBNJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaWZsXzUnLFxuICAgICAgICBvdXRsZXROYW1lOiAnSW5kZXBlbmRlbnQgRmFjdCBMYWInLFxuICAgICAgICB0YWdsaW5lOiAnTm9uLVByb2ZpdCBWZXJpZmljYXRpb24gSHViJyxcbiAgICAgICAgc3RhbmNlOiAnY29udHJhZGljdHMnLFxuICAgICAgICBoZWFkbGluZTogJ0RlZXBmYWtlIFZpZGVvIENvbmZpcm1lZCcsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ0phd2xpbmUgYmxlbmRpbmcgYXJ0aWZhY3RzLCBsaXAtc3luYyBkcmlmdCwgYW5kIGFnZW5jeSBkZW5pYWwgY29uZmlybSB0aGlzIGNsaXAgaXMgZmFicmljYXRlZC4nLFxuICAgICAgICB0aW1lc3RhbXA6ICdUT0RBWSBcdTIwMjIgMDM6NDEgUE0nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnZmFicmljYXRlZCcsXG4gICAgdmVyZGljdEV4cGxhbmF0aW9uOlxuICAgICAgJ1RoaXMgY2xpcCBpcyBhIHN5bnRoZXRpYyBkZWVwZmFrZSEgU29tZW9uZSB0b29rIGFuIG9sZCBidWRnZXQgbWVldGluZyB2aWRlbyBhbmQgYWRkZWQgYW4gQUktd2FycGVkIGZhY2UgYW5kIGNsb25lZCB2b2ljZSB0cmFjayB3aXRoIG5vdGljZWFibGUgbGlwLXN5bmMgZHJpZnQuJyxcbiAgICBrZXlUYWtlYXdheTpcbiAgICAgICdJbiBzdXNwaWNpb3VzIHZpZGVvIGNsaXBzLCB3YXRjaCB0aGUgamF3bGluZSwgaGFuZHMsIGFuZCB3aGV0aGVyIHRoZSBtb3V0aCBtYXRjaGVzIHRoZSBzb3VuZFx1MjAxNHRoZW4gY2hlY2sgdHdvIGluZGVwZW5kZW50IG91dGxldHMhJyxcbiAgICBpbnRyb0NvbmNlcHRJZDogJ21ldGFkYXRhJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUgeyBDYXNlRGF0YSwgU2NlbmVJZCwgVmlzdWFsQ2x1ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFJlbmRlclN0YXRlIHtcbiAgY2FzZURhdGE6IENhc2VEYXRhO1xuICB0aW1lOiBudW1iZXI7XG4gIGNyb3BQcm9ncmVzczogbnVtYmVyOyAvLyAwID0gaW5pdGlhbENyb3AsIDEgPSBmdWxsIGZyYW1lICh1bmNyb3BwZWQpXG4gIHNjYW5Qcm9ncmVzczogbnVtYmVyOyAvLyAwLi4xIHdoZW4gcmV2ZXJzZS1pbWFnZSBzY2FuIGlzIHN3ZWVwaW5nLCA8MCB3aGVuIGlkbGVcbiAgbG91cGVBY3RpdmU6IGJvb2xlYW47XG4gIHBvaW50ZXJOb3JtWDogbnVtYmVyOyAvLyAwLi4xIGluc2lkZSBkaXNwbGF5ZWQgY2FudmFzXG4gIHBvaW50ZXJOb3JtWTogbnVtYmVyO1xuICBwb2ludGVySW5zaWRlOiBib29sZWFuO1xuICBwaW5uZWRDbHVlSWRzOiBTZXQ8c3RyaW5nPjtcbiAgaG92ZXJlZENsdWVJZDogc3RyaW5nIHwgbnVsbDtcbn1cblxuY29uc3QgU0NFTkVfVyA9IDk2MDtcbmNvbnN0IFNDRU5FX0ggPSA1NDA7XG5cbmV4cG9ydCBjbGFzcyBFdmlkZW5jZVJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBvZmZzY3JlZW46IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIG9mZkN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMub2Zmc2NyZWVuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gICAgdGhpcy5vZmZzY3JlZW4ud2lkdGggPSBTQ0VORV9XO1xuICAgIHRoaXMub2Zmc2NyZWVuLmhlaWdodCA9IFNDRU5FX0g7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5vZmZzY3JlZW4uZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBvZmZzY3JlZW4gY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLm9mZkN0eCA9IGN0eDtcbiAgfVxuXG4gIC8qKiBDb21wdXRlcyB0aGUgY3VycmVudCB2aXNpYmxlIG5vcm1hbGl6ZWQgcmVjdGFuZ2xlIGluIGZ1bGwtc2NlbmUgY29vcmRpbmF0ZXMgKi9cbiAgcHVibGljIGdldEN1cnJlbnRDcm9wUmVjdChjYXNlRGF0YTogQ2FzZURhdGEsIGNyb3BQcm9ncmVzczogbnVtYmVyKToge1xuICAgIHg6IG51bWJlcjtcbiAgICB5OiBudW1iZXI7XG4gICAgdzogbnVtYmVyO1xuICAgIGg6IG51bWJlcjtcbiAgfSB7XG4gICAgY29uc3QgdCA9IGVhc2VPdXRDdWJpYyhNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBjcm9wUHJvZ3Jlc3MpKSk7XG4gICAgY29uc3QgaWMgPSBjYXNlRGF0YS5pbml0aWFsQ3JvcDtcbiAgICByZXR1cm4ge1xuICAgICAgeDogaWMueCAqICgxIC0gdCksXG4gICAgICB5OiBpYy55ICogKDEgLSB0KSxcbiAgICAgIHc6IGljLncgKyAoMSAtIGljLncpICogdCxcbiAgICAgIGg6IGljLmggKyAoMSAtIGljLmgpICogdCxcbiAgICB9O1xuICB9XG5cbiAgLyoqIENvbnZlcnRzIGEgY2FudmFzLW5vcm1hbGl6ZWQgcG9pbnQgKDAuLjEpIGludG8gZnVsbC1zY2VuZSBub3JtYWxpemVkIGNvb3JkaW5hdGVzICgwLi4xKSAqL1xuICBwdWJsaWMgdmlld1RvU2NlbmUoXG4gICAgbng6IG51bWJlcixcbiAgICBueTogbnVtYmVyLFxuICAgIGNhc2VEYXRhOiBDYXNlRGF0YSxcbiAgICBjcm9wUHJvZ3Jlc3M6IG51bWJlcixcbiAgKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCBjcm9wID0gdGhpcy5nZXRDdXJyZW50Q3JvcFJlY3QoY2FzZURhdGEsIGNyb3BQcm9ncmVzcyk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IGNyb3AueCArIG54ICogY3JvcC53LFxuICAgICAgeTogY3JvcC55ICsgbnkgKiBjcm9wLmgsXG4gICAgfTtcbiAgfVxuXG4gIC8qKiBDb252ZXJ0cyBhIGZ1bGwtc2NlbmUgbm9ybWFsaXplZCBwb2ludCAoMC4uMSkgaW50byBjYW52YXMtbm9ybWFsaXplZCBjb29yZGluYXRlcyAoMC4uMSkgKi9cbiAgcHVibGljIHNjZW5lVG9WaWV3KFxuICAgIHN4OiBudW1iZXIsXG4gICAgc3k6IG51bWJlcixcbiAgICBjYXNlRGF0YTogQ2FzZURhdGEsXG4gICAgY3JvcFByb2dyZXNzOiBudW1iZXIsXG4gICk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgY3JvcCA9IHRoaXMuZ2V0Q3VycmVudENyb3BSZWN0KGNhc2VEYXRhLCBjcm9wUHJvZ3Jlc3MpO1xuICAgIHJldHVybiB7XG4gICAgICB4OiAoc3ggLSBjcm9wLngpIC8gY3JvcC53LFxuICAgICAgeTogKHN5IC0gY3JvcC55KSAvIGNyb3AuaCxcbiAgICB9O1xuICB9XG5cbiAgLyoqIFJldHVybnMgdGhlIHZpc3VhbCBjbHVlIHVuZGVyIGEgY2FudmFzLW5vcm1hbGl6ZWQgY29vcmRpbmF0ZSwgaWYgYW55ICovXG4gIHB1YmxpYyBoaXRUZXN0Q2x1ZShcbiAgICB2aWV3Tng6IG51bWJlcixcbiAgICB2aWV3Tnk6IG51bWJlcixcbiAgICBjYXNlRGF0YTogQ2FzZURhdGEsXG4gICAgY3JvcFByb2dyZXNzOiBudW1iZXIsXG4gICk6IFZpc3VhbENsdWUgfCBudWxsIHtcbiAgICBjb25zdCBzY2VuZVB0ID0gdGhpcy52aWV3VG9TY2VuZSh2aWV3TngsIHZpZXdOeSwgY2FzZURhdGEsIGNyb3BQcm9ncmVzcyk7XG4gICAgbGV0IGJlc3Q6IFZpc3VhbENsdWUgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdERpc3QgPSBJbmZpbml0eTtcblxuICAgIGZvciAoY29uc3QgY2x1ZSBvZiBjYXNlRGF0YS52aXN1YWxDbHVlcykge1xuICAgICAgaWYgKGNsdWUucmVxdWlyZXNVbmNyb3AgJiYgY3JvcFByb2dyZXNzIDwgMC43KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGR4ID0gc2NlbmVQdC54IC0gY2x1ZS54O1xuICAgICAgY29uc3QgZHkgPSAoc2NlbmVQdC55IC0gY2x1ZS55KSAqIChTQ0VORV9IIC8gU0NFTkVfVyk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgICAgaWYgKGRpc3QgPD0gY2x1ZS5yYWRpdXMgKiAxLjE1ICYmIGRpc3QgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0ID0gY2x1ZTtcbiAgICAgICAgYmVzdERpc3QgPSBkaXN0O1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdDtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgc3RhdGU6IFJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcblxuICAgIGNvbnN0IHcgPSBjYW52YXMud2lkdGg7XG4gICAgY29uc3QgaCA9IGNhbnZhcy5oZWlnaHQ7XG4gICAgaWYgKHcgPT09IDAgfHwgaCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgLy8gMS4gUmVuZGVyIGZ1bGwgaGlnaC1yZXMgc2NlbmUgb250byBvZmZzY3JlZW4gOTYweDU0MCBjYW52YXNcbiAgICB0aGlzLmRyYXdTY2VuZSh0aGlzLm9mZkN0eCwgc3RhdGUuY2FzZURhdGEuc2NlbmVJZCwgc3RhdGUudGltZSk7XG5cbiAgICAvLyAyLiBCbGl0IGNyb3BwZWQvd2lkZW5lZCByZWdpb24gb250byBtYWluIGV2aWRlbmNlIGNhbnZhc1xuICAgIGNvbnN0IGNyb3AgPSB0aGlzLmdldEN1cnJlbnRDcm9wUmVjdChzdGF0ZS5jYXNlRGF0YSwgc3RhdGUuY3JvcFByb2dyZXNzKTtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuICAgIGN0eC5pbWFnZVNtb290aGluZ0VuYWJsZWQgPSB0cnVlO1xuICAgIGN0eC5kcmF3SW1hZ2UoXG4gICAgICB0aGlzLm9mZnNjcmVlbixcbiAgICAgIGNyb3AueCAqIFNDRU5FX1csXG4gICAgICBjcm9wLnkgKiBTQ0VORV9ILFxuICAgICAgY3JvcC53ICogU0NFTkVfVyxcbiAgICAgIGNyb3AuaCAqIFNDRU5FX0gsXG4gICAgICAwLFxuICAgICAgMCxcbiAgICAgIHcsXG4gICAgICBoLFxuICAgICk7XG5cbiAgICAvLyAzLiBJZiB1bmNyb3BwZWQgb24gYSBkZWNlcHRpdmUtY3JvcCBjYXNlLCBkcmF3IHRoZSBvcmlnaW5hbCBjcm9wIGZyYW1lIG91dGxpbmUhXG4gICAgaWYgKHN0YXRlLmNhc2VEYXRhLmhhc0RlY2VwdGl2ZUNyb3AgJiYgc3RhdGUuY3JvcFByb2dyZXNzID4gMC4xNSkge1xuICAgICAgY29uc3QgaWMgPSBzdGF0ZS5jYXNlRGF0YS5pbml0aWFsQ3JvcDtcbiAgICAgIGNvbnN0IHRsID0gdGhpcy5zY2VuZVRvVmlldyhpYy54LCBpYy55LCBzdGF0ZS5jYXNlRGF0YSwgc3RhdGUuY3JvcFByb2dyZXNzKTtcbiAgICAgIGNvbnN0IGJyID0gdGhpcy5zY2VuZVRvVmlldyhpYy54ICsgaWMudywgaWMueSArIGljLmgsIHN0YXRlLmNhc2VEYXRhLCBzdGF0ZS5jcm9wUHJvZ3Jlc3MpO1xuICAgICAgY29uc3QgcnggPSB0bC54ICogdztcbiAgICAgIGNvbnN0IHJ5ID0gdGwueSAqIGg7XG4gICAgICBjb25zdCBydyA9IChici54IC0gdGwueCkgKiB3O1xuICAgICAgY29uc3QgcmggPSAoYnIueSAtIHRsLnkpICogaDtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC44NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDIsIHcgKiAwLjAwMjUpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs4LCA2XSk7XG4gICAgICBjdHguc3Ryb2tlUmVjdChyeCwgcnksIHJ3LCByaCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICAvLyBMYWJlbCBiYWRnZSBvbiBvcmlnaW5hbCBjcm9wIGJveFxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCAyMywgNDIsIDAuODgpJztcbiAgICAgIGNvbnN0IGJhZGdlVyA9IE1hdGgubWluKHJ3LCAxNjUpO1xuICAgICAgY3R4LmZpbGxSZWN0KHJ4LCBNYXRoLm1heCg2LCByeSAtIDIyKSwgYmFkZ2VXLCAyMCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmYmJmMjQnO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoMTAsIE1hdGgucm91bmQodyAqIDAuMDEzKSl9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgIGN0eC5maWxsVGV4dCgnT1JJR0lOQUwgVElHSFQgQ1JPUCcsIHJ4ICsgNiwgTWF0aC5tYXgoMjAsIHJ5IC0gOCkpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA0LiBEcmF3IHN1YnRsZSBmb3JlbnNpYyByZXRpY2xlIGNvcm5lcnMgKyBjYW1lcmEgbWV0YWRhdGEgd2F0ZXJtYXJrXG4gICAgdGhpcy5kcmF3Vmlld2ZpbmRlck92ZXJsYXkoY3R4LCB3LCBoLCBzdGF0ZSk7XG5cbiAgICAvLyA1LiBEcmF3IENsdWUgSG90c3BvdHMgKHBpbm5lZCA9IGVtZXJhbGQgY2hlY2ttYXJrLCBkaXNjb3ZlcmFibGUgPSBjeWFuIHB1bHNlKVxuICAgIHRoaXMuZHJhd0NsdWVNYXJrZXJzKGN0eCwgdywgaCwgc3RhdGUpO1xuXG4gICAgLy8gNi4gRHJhdyBSZXZlcnNlLUltYWdlIFNjYW4gU3dlZXAgaWYgYWN0aXZlXG4gICAgaWYgKHN0YXRlLnNjYW5Qcm9ncmVzcyA+PSAwICYmIHN0YXRlLnNjYW5Qcm9ncmVzcyA8PSAxKSB7XG4gICAgICBjb25zdCBzY2FuWSA9IHN0YXRlLnNjYW5Qcm9ncmVzcyAqIGg7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCBzY2FuWSAtIDQ4LCAwLCBzY2FuWSArIDEyKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMCknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNzgsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4yNSknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC44NSknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIHNjYW5ZIC0gNDgsIHcsIDYwKTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM2N2U4ZjknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgc2NhblkpO1xuICAgICAgY3R4LmxpbmVUbyh3LCBzY2FuWSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFN1YnRsZSBzY2FuIGdyaWQgbGluZXNcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4xNiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBmb3IgKGxldCBneCA9IDQwOyBneCA8IHc7IGd4ICs9IDQwKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhneCwgTWF0aC5tYXgoMCwgc2NhblkgLSA0OCkpO1xuICAgICAgICBjdHgubGluZVRvKGd4LCBzY2FuWSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNy4gRHJhdyBJbnRlcmFjdGl2ZSBab29tIExvdXBlIHdoZW4gYWN0aXZlXG4gICAgaWYgKHN0YXRlLmxvdXBlQWN0aXZlKSB7XG4gICAgICBjb25zdCBseCA9IChzdGF0ZS5wb2ludGVySW5zaWRlID8gc3RhdGUucG9pbnRlck5vcm1YIDogMC41MikgKiB3O1xuICAgICAgY29uc3QgbHkgPSAoc3RhdGUucG9pbnRlckluc2lkZSA/IHN0YXRlLnBvaW50ZXJOb3JtWSA6IDAuNDgpICogaDtcbiAgICAgIHRoaXMuZHJhd1pvb21Mb3VwZShjdHgsIHcsIGgsIGx4LCBseSwgc3RhdGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1ZpZXdmaW5kZXJPdmVybGF5KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgc3RhdGU6IFJlbmRlclN0YXRlLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IHBhZCA9IDEyO1xuICAgIGNvbnN0IGxlbiA9IDE2O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC40NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuXG4gICAgLy8gNCBjb3JuZXIgYnJhY2tldHNcbiAgICBjb25zdCBjb3JuZXJzID0gW1xuICAgICAgW3BhZCwgcGFkLCAxLCAxXSxcbiAgICAgIFt3IC0gcGFkLCBwYWQsIC0xLCAxXSxcbiAgICAgIFtwYWQsIGggLSBwYWQsIDEsIC0xXSxcbiAgICAgIFt3IC0gcGFkLCBoIC0gcGFkLCAtMSwgLTFdLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBbY3gsIGN5LCBkeCwgZHldIG9mIGNvcm5lcnMpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oY3ggKyBkeCAqIGxlbiwgY3kpO1xuICAgICAgY3R4LmxpbmVUbyhjeCwgY3kpO1xuICAgICAgY3R4LmxpbmVUbyhjeCwgY3kgKyBkeSAqIGxlbik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gTWVkaWEgdHlwZSArIFRpbWVzdGFtcCBzdGFtcCBpbiB0b3AtbGVmdCBvZiBldmlkZW5jZSBmcmFtZVxuICAgIGNvbnN0IGZvbnRTaXplID0gTWF0aC5tYXgoMTEsIE1hdGgucm91bmQodyAqIDAuMDE1KSk7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Zm9udFNpemV9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjb25zdCBzdGFtcFRleHQgPSBgJHtzdGF0ZS5jYXNlRGF0YS5tZWRpYVR5cGV9IFx1MjAyMiAke3N0YXRlLmNhc2VEYXRhLmNsYWltZWRUaW1lc3RhbXB9YDtcbiAgICBjb25zdCB0ZXh0VyA9IGN0eC5tZWFzdXJlVGV4dChzdGFtcFRleHQpLndpZHRoO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5LCAxNCwgMjQsIDAuNzgpJztcbiAgICBjdHguZmlsbFJlY3QocGFkICsgNiwgcGFkICsgNiwgdGV4dFcgKyAxNiwgZm9udFNpemUgKyAxMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LnN0cm9rZVJlY3QocGFkICsgNiwgcGFkICsgNiwgdGV4dFcgKyAxNiwgZm9udFNpemUgKyAxMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgICBjdHguZmlsbFRleHQoc3RhbXBUZXh0LCBwYWQgKyAxNCwgcGFkICsgNiArIGZvbnRTaXplICsgMik7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2x1ZU1hcmtlcnMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBzdGF0ZTogUmVuZGVyU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4oc3RhdGUudGltZSAqIDQuMik7XG5cbiAgICBmb3IgKGNvbnN0IGNsdWUgb2Ygc3RhdGUuY2FzZURhdGEudmlzdWFsQ2x1ZXMpIHtcbiAgICAgIGlmIChjbHVlLnJlcXVpcmVzVW5jcm9wICYmIHN0YXRlLmNyb3BQcm9ncmVzcyA8IDAuNykgY29udGludWU7XG5cbiAgICAgIGNvbnN0IHZwID0gdGhpcy5zY2VuZVRvVmlldyhjbHVlLngsIGNsdWUueSwgc3RhdGUuY2FzZURhdGEsIHN0YXRlLmNyb3BQcm9ncmVzcyk7XG4gICAgICBpZiAodnAueCA8IDAuMDIgfHwgdnAueCA+IDAuOTggfHwgdnAueSA8IDAuMDIgfHwgdnAueSA+IDAuOTgpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBweCA9IHZwLnggKiB3O1xuICAgICAgY29uc3QgcHkgPSB2cC55ICogaDtcbiAgICAgIGNvbnN0IGlzUGlubmVkID0gc3RhdGUucGlubmVkQ2x1ZUlkcy5oYXMoY2x1ZS5pZCk7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSBzdGF0ZS5ob3ZlcmVkQ2x1ZUlkID09PSBjbHVlLmlkO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgaWYgKGlzUGlubmVkKSB7XG4gICAgICAgIC8vIEVtZXJhbGQgdmVyaWZpZWQgY2x1ZSBtYXJrZXJcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHB4LCBweSwgMTYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE2LCAxODUsIDEyOSwgMC4yMiknO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzEwYjk4MSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBDaGVja21hcmtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHB4IC0gNiwgcHkpO1xuICAgICAgICBjdHgubGluZVRvKHB4IC0gMSwgcHkgKyA1KTtcbiAgICAgICAgY3R4LmxpbmVUbyhweCArIDcsIHB5IC0gNSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjYTdmM2QwJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIC8vIENvbXBhY3QgdGFnIHBpbGxcbiAgICAgICAgY29uc3QgdGFnID0gY2x1ZS5zaG9ydFRhZztcbiAgICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoMTAsIE1hdGgucm91bmQodyAqIDAuMDEzKSl9cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQodGFnKS53aWR0aCArIDEyO1xuICAgICAgICBjb25zdCB0eCA9IE1hdGgubWF4KDgsIE1hdGgubWluKHcgLSB0dyAtIDgsIHB4IC0gdHcgLyAyKSk7XG4gICAgICAgIGNvbnN0IHR5ID0gcHkgKyAyMiA+IGggLSAyNCA/IHB5IC0gMzggOiBweSArIDIwO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNiwgNzgsIDU5LCAwLjkyKSc7XG4gICAgICAgIGN0eC5maWxsUmVjdCh0eCwgdHksIHR3LCAxOSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzRkMzk5JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICAgIGN0eC5zdHJva2VSZWN0KHR4LCB0eSwgdHcsIDE5KTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZWNmZGY1JztcbiAgICAgICAgY3R4LmZpbGxUZXh0KHRhZywgdHggKyA2LCB0eSArIDEzKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFVucGlubmVkIGNsdWU6IHN1YnRsZSBwdWxzaW5nIHJldGljbGUgKHN0cm9uZ2VyIHdoZW4gbG91cGUgaXMgYWN0aXZlIG9yIGhvdmVyZWQpXG4gICAgICAgIGNvbnN0IGJhc2VBbHBoYSA9IHN0YXRlLmxvdXBlQWN0aXZlIHx8IGlzSG92ZXJlZCA/IDAuOSA6IDAuNTg7XG4gICAgICAgIGNvbnN0IHIgPSAoaXNIb3ZlcmVkID8gMjAgOiAxNSkgKyBwdWxzZSAqIDQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhweCwgcHksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNIb3ZlcmVkXG4gICAgICAgICAgPyBgcmdiYSgyNTEsIDE5MSwgMzYsICR7YmFzZUFscGhhfSlgXG4gICAgICAgICAgOiBgcmdiYSgzNCwgMjExLCAyMzgsICR7YmFzZUFscGhhICogKDAuNjUgKyAwLjM1ICogcHVsc2UpfSlgO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gaXNIb3ZlcmVkID8gMi41IDogMjtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs1LCA0XSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHgsIHB5LCA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0hvdmVyZWQgPyAnI2ZiYmYyNCcgOiAnIzIyZDNlZSc7XG4gICAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgICAgaWYgKGlzSG92ZXJlZCkge1xuICAgICAgICAgIGNvbnN0IHRpcCA9IGBUQVAgVE8gUElOOiAke2NsdWUuc2hvcnRUYWd9YDtcbiAgICAgICAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLm1heCgxMCwgTWF0aC5yb3VuZCh3ICogMC4wMTMpKX1weCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KHRpcCkud2lkdGggKyAxNDtcbiAgICAgICAgICBjb25zdCB0eCA9IE1hdGgubWF4KDgsIE1hdGgubWluKHcgLSB0dyAtIDgsIHB4IC0gdHcgLyAyKSk7XG4gICAgICAgICAgY29uc3QgdHkgPSBweSAtIDM0IDwgOCA/IHB5ICsgMjYgOiBweSAtIDM0O1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjMsIDQyLCAwLjk0KSc7XG4gICAgICAgICAgY3R4LmZpbGxSZWN0KHR4LCB0eSwgdHcsIDIxKTtcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgICAgICBjdHguc3Ryb2tlUmVjdCh0eCwgdHksIHR3LCAyMSk7XG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmRlNjhhJztcbiAgICAgICAgICBjdHguZmlsbFRleHQodGlwLCB0eCArIDcsIHR5ICsgMTQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1pvb21Mb3VwZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGx4OiBudW1iZXIsXG4gICAgbHk6IG51bWJlcixcbiAgICBzdGF0ZTogUmVuZGVyU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHJhZGl1cyA9IE1hdGgubWF4KDU0LCBNYXRoLm1pbig5MiwgTWF0aC5taW4odywgaCkgKiAwLjIxKSk7XG4gICAgY29uc3Qgem9vbSA9IDIuNDU7XG5cbiAgICBjb25zdCBzY2VuZVB0ID0gdGhpcy52aWV3VG9TY2VuZShseCAvIHcsIGx5IC8gaCwgc3RhdGUuY2FzZURhdGEsIHN0YXRlLmNyb3BQcm9ncmVzcyk7XG4gICAgY29uc3QgY3JvcCA9IHRoaXMuZ2V0Q3VycmVudENyb3BSZWN0KHN0YXRlLmNhc2VEYXRhLCBzdGF0ZS5jcm9wUHJvZ3Jlc3MpO1xuICAgIGNvbnN0IHNyY1cgPSAocmFkaXVzICogMiAqIChjcm9wLncgKiBTQ0VORV9XKSkgLyAodyAqIHpvb20pO1xuICAgIGNvbnN0IHNyY0ggPSAocmFkaXVzICogMiAqIChjcm9wLmggKiBTQ0VORV9IKSkgLyAoaCAqIHpvb20pO1xuICAgIGNvbnN0IHN4ID0gc2NlbmVQdC54ICogU0NFTkVfVyAtIHNyY1cgLyAyO1xuICAgIGNvbnN0IHN5ID0gc2NlbmVQdC55ICogU0NFTkVfSCAtIHNyY0ggLyAyO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBPdXRlciBkcm9wIHNoYWRvd1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGx4LCBseSwgcmFkaXVzICsgMywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyLCA2LCAyMywgMC43MiknO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDbGlwIHRvIGxlbnMgY2lyY2xlXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMobHgsIGx5LCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgLy8gRGFyayBsZW5zIGJhY2tkcm9wXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDkwZjFkJztcbiAgICBjdHguZmlsbFJlY3QobHggLSByYWRpdXMsIGx5IC0gcmFkaXVzLCByYWRpdXMgKiAyLCByYWRpdXMgKiAyKTtcblxuICAgIC8vIERyYXcgbWFnbmlmaWVkIHJlZ2lvbiBmcm9tIG9mZnNjcmVlbiBoaWdoLXJlcyBjYW52YXNcbiAgICBjdHguZHJhd0ltYWdlKFxuICAgICAgdGhpcy5vZmZzY3JlZW4sXG4gICAgICBzeCxcbiAgICAgIHN5LFxuICAgICAgc3JjVyxcbiAgICAgIHNyY0gsXG4gICAgICBseCAtIHJhZGl1cyxcbiAgICAgIGx5IC0gcmFkaXVzLFxuICAgICAgcmFkaXVzICogMixcbiAgICAgIHJhZGl1cyAqIDIsXG4gICAgKTtcblxuICAgIC8vIFN1YnRsZSBmb3JlbnNpYyBsZW5zIGdyaWQgJiBjcm9zc2hhaXJcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzNCwgMjExLCAyMzgsIDAuMjIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhseCAtIHJhZGl1cywgbHkpO1xuICAgIGN0eC5saW5lVG8obHggLSAxMiwgbHkpO1xuICAgIGN0eC5tb3ZlVG8obHggKyAxMiwgbHkpO1xuICAgIGN0eC5saW5lVG8obHggKyByYWRpdXMsIGx5KTtcbiAgICBjdHgubW92ZVRvKGx4LCBseSAtIHJhZGl1cyk7XG4gICAgY3R4LmxpbmVUbyhseCwgbHkgLSAxMik7XG4gICAgY3R4Lm1vdmVUbyhseCwgbHkgKyAxMik7XG4gICAgY3R4LmxpbmVUbyhseCwgbHkgKyByYWRpdXMpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEdsYXNzIHNwZWN1bGFyIGFyY1xuICAgIGNvbnN0IGdsYXNzR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIGx4IC0gcmFkaXVzICogMC4zLFxuICAgICAgbHkgLSByYWRpdXMgKiAwLjMsXG4gICAgICByYWRpdXMgKiAwLjEsXG4gICAgICBseCxcbiAgICAgIGx5LFxuICAgICAgcmFkaXVzLFxuICAgICk7XG4gICAgZ2xhc3NHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjEyKScpO1xuICAgIGdsYXNzR3JhZC5hZGRDb2xvclN0b3AoMC43LCAncmdiYSgzNCwgMjExLCAyMzgsIDAuMDMpJyk7XG4gICAgZ2xhc3NHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgzNCwgMjExLCAyMzgsIDAuMjQpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdsYXNzR3JhZDtcbiAgICBjdHguZmlsbFJlY3QobHggLSByYWRpdXMsIGx5IC0gcmFkaXVzLCByYWRpdXMgKiAyLCByYWRpdXMgKiAyKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gTWV0YWxsaWMgcmltIHJpbmdcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGx4LCBseSwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuaG92ZXJlZENsdWVJZCA/ICcjZmJiZjI0JyA6ICcjMjJkM2VlJztcbiAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFpvb20gcGlsbCBiYWRnZVxuICAgIGNvbnN0IGJhZGdlID0gc3RhdGUuaG92ZXJlZENsdWVJZCA/ICdDTFVFIERFVEVDVEVEIFx1MjAyMiBUQVAnIDogJzIuNFx1MDBENyBMT1VQRSc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjb25zdCBidyA9IGN0eC5tZWFzdXJlVGV4dChiYWRnZSkud2lkdGggKyAxMjtcbiAgICBjb25zdCBieCA9IE1hdGgubWF4KDgsIE1hdGgubWluKHcgLSBidyAtIDgsIGx4IC0gYncgLyAyKSk7XG4gICAgY29uc3QgYnkgPSBseSArIHJhZGl1cyArIDggPiBoIC0gMjIgPyBseSAtIHJhZGl1cyAtIDI2IDogbHkgKyByYWRpdXMgKyA2O1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5LCAxNCwgMjQsIDAuOTIpJztcbiAgICBjdHguZmlsbFJlY3QoYngsIGJ5LCBidywgMTgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmhvdmVyZWRDbHVlSWQgPyAnI2ZiYmYyNCcgOiAnIzIyZDNlZSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LnN0cm9rZVJlY3QoYngsIGJ5LCBidywgMTgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzdGF0ZS5ob3ZlcmVkQ2x1ZUlkID8gJyNmZGU2OGEnIDogJyM2N2U4ZjknO1xuICAgIGN0eC5maWxsVGV4dChiYWRnZSwgYnggKyA2LCBieSArIDEzKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2NlbmUoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNjZW5lSWQ6IFNjZW5lSWQsIHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIHN3aXRjaCAoc2NlbmVJZCkge1xuICAgICAgY2FzZSAnZmxvb2RfMjAxNCc6XG4gICAgICAgIHRoaXMuZHJhd0Zsb29kMjAxNChjdHgsIHRpbWUpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3JhbGx5X2Nyb3AnOlxuICAgICAgICB0aGlzLmRyYXdSYWxseUNyb3AoY3R4LCB0aW1lKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdzb2xhcl9oaWdoJzpcbiAgICAgICAgdGhpcy5kcmF3U29sYXJIaWdoKGN0eCwgdGltZSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnamVsbHlmaXNoX2FpJzpcbiAgICAgICAgdGhpcy5kcmF3SmVsbHlmaXNoQUkoY3R4LCB0aW1lKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdkZWVwZmFrZV9wcmVzcyc6XG4gICAgICAgIHRoaXMuZHJhd0RlZXBmYWtlUHJlc3MoY3R4LCB0aW1lKTtcbiAgICAgICAgYnJlYWs7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBTQ0VORSAxOiAyMDE0IEhBUkJPUiBGTE9PRCAoUmVjeWNsZWQgUGhvdG8pXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgcHJpdmF0ZSBkcmF3Rmxvb2QyMDE0KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBTdG9ybXkgZHVzayBza3lcbiAgICBjb25zdCBza3kgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgMCwgMzEwKTtcbiAgICBza3kuYWRkQ29sb3JTdG9wKDAsICcjMTYyMDMzJyk7XG4gICAgc2t5LmFkZENvbG9yU3RvcCgwLjYsICcjMmIzYTU1Jyk7XG4gICAgc2t5LmFkZENvbG9yU3RvcCgxLCAnIzQ3NTU2OScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBza3k7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIFNDRU5FX1csIFNDRU5FX0gpO1xuXG4gICAgLy8gRGlzdGFudCBjbG91ZCBiYW5kc1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjMsIDQyLCAwLjM1KSc7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKDEyMCArIGkgKiAxNjUsIDcwICsgKGkgJSAyKSAqIDI4LCAxMjAsIDMyLCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIExlZnQgYnJpY2sgYnVpbGRpbmdcbiAgICBjdHguZmlsbFN0eWxlID0gJyM0YTJlMmInO1xuICAgIGN0eC5maWxsUmVjdCgwLCA5NSwgMjkwLCAyNjApO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzM2MjEyMCc7XG4gICAgY3R4LmZpbGxSZWN0KDI3NSwgOTUsIDIwLCAyNjApO1xuICAgIC8vIFdpbmRvd3MgKHdhcm0gZ2xvdylcbiAgICBmb3IgKGxldCByb3cgPSAwOyByb3cgPCAyOyByb3crKykge1xuICAgICAgZm9yIChsZXQgY29sID0gMDsgY29sIDwgMzsgY29sKyspIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IChyb3cgKyBjb2wpICUgMiA9PT0gMCA/ICcjZjU5ZTBiJyA6ICcjMWUyOTNiJztcbiAgICAgICAgY3R4LmZpbGxSZWN0KDM2ICsgY29sICogNzgsIDEzMCArIHJvdyAqIDg1LCA0OCwgNTYpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFlMWIxOCc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgICBjdHguc3Ryb2tlUmVjdCgzNiArIGNvbCAqIDc4LCAxMzAgKyByb3cgKiA4NSwgNDgsIDU2KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDZW50ZXIgZGlzdGFudCBza3lsaW5lXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWUyOTNiJztcbiAgICBjdHguZmlsbFJlY3QoMjk1LCAxNzAsIDI1MCwgMTg1KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzMzQxNTUnO1xuICAgIGN0eC5maWxsUmVjdCgzMjAsIDE0NSwgODUsIDIxMCk7XG4gICAgY3R4LmZpbGxSZWN0KDQzMCwgMTkwLCA5NSwgMTY1KTtcblxuICAgIC8vIFJpZ2h0IGJyaWNrIHN0b3JlZnJvbnQgKGhvbGRzIHRoZSAyMDE0IGJhbm5lciBjbHVlISlcbiAgICBjdHguZmlsbFN0eWxlID0gJyM1YzM0MmUnO1xuICAgIGN0eC5maWxsUmVjdCg1NDUsIDgwLCA0MTUsIDI3NSk7XG4gICAgLy8gU3VidGxlIGJyaWNrIGNvdXJzZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMCwgMTAsIDEwLCAwLjI1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBmb3IgKGxldCBieSA9IDkyOyBieSA8IDM0NTsgYnkgKz0gMTgpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oNTQ1LCBieSk7XG4gICAgICBjdHgubGluZVRvKDk2MCwgYnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICAvLyBTdG9yZWZyb250IGF3bmluZ1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFlM2E1Zic7XG4gICAgY3R4LmZpbGxSZWN0KDU2NSwgMjM1LCAzNjAsIDI2KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZjE3MmEnO1xuICAgIGN0eC5maWxsUmVjdCg1ODAsIDI2MSwgMzMwLCA4OCk7XG4gICAgLy8gV2FybSBzaG9wIGludGVyaW9yIHdpbmRvd3NcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjQ1KSc7XG4gICAgY3R4LmZpbGxSZWN0KDYwMCwgMjcyLCAxMjAsIDY4KTtcbiAgICBjdHguZmlsbFJlY3QoNzUwLCAyNzIsIDEzNSwgNjgpO1xuXG4gICAgLy8gS0VZIENMVUU6IEZhZGVkIEJhbm5lciBvbiBSaWdodCBCcmljayBCdWlsZGluZyAoXCJBVVRVTU4gSEFSVkVTVCBFWFBPIDIwMTRcIilcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2U3ZGNjNSc7XG4gICAgY3R4LmZpbGxSZWN0KDU5MiwgMTQyLCAyMDYsIDc0KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzkyNDAwZSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LnN0cm9rZVJlY3QoNTk2LCAxNDYsIDE5OCwgNjYpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzdjMmQxMic7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDE1cHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdBVVRVTU4gSEFSVkVTVCcsIDY5NSwgMTY4KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNiNDUzMDknO1xuICAgIGN0eC5mb250ID0gJzcwMCAxNHB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxUZXh0KCdTVFJFRVQgRVhQTycsIDY5NSwgMTg2KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5OTFiMWInO1xuICAgIGN0eC5mb250ID0gJzcwMCAyMHB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxUZXh0KCdPQ1QgMjAxNCcsIDY5NSwgMjA3KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRmxvb2RlZCBTdHJlZXQgV2F0ZXJcbiAgICBjb25zdCB3YXRlciA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAzNDAsIDAsIFNDRU5FX0gpO1xuICAgIHdhdGVyLmFkZENvbG9yU3RvcCgwLCAnIzFlM2E1MicpO1xuICAgIHdhdGVyLmFkZENvbG9yU3RvcCgwLjUsICcjMTcyZDQwJyk7XG4gICAgd2F0ZXIuYWRkQ29sb3JTdG9wKDEsICcjMGMxYTI2Jyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHdhdGVyO1xuICAgIGN0eC5maWxsUmVjdCgwLCAzNDAsIFNDRU5FX1csIDIwMCk7XG5cbiAgICAvLyBBbmltYXRlZCB3YXRlciByaXBwbGVzICYgc3RyZWV0bGFtcCByZWZsZWN0aW9uc1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICBjb25zdCByeCA9ICgoaSAqIDczICsgdGltZSAqIDE0KSAlIChTQ0VORV9XICsgODApKSAtIDQwO1xuICAgICAgY29uc3QgcnkgPSAzNTUgKyAoaSAlIDcpICogMjY7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE5NywgMjMyLCAwLjIpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhyeCwgcnkpO1xuICAgICAgY3R4LmxpbmVUbyhyeCArIDQ2ICsgKGkgJSAzKSAqIDE4LCByeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIC8vIEFtYmVyIGxhbXAgcmVmbGVjdGlvbiBjb2x1bW5cbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjE2KSc7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCAxMDsgcisrKSB7XG4gICAgICBjb25zdCB3b2JibGUgPSBNYXRoLnNpbih0aW1lICogMi41ICsgcikgKiA4O1xuICAgICAgY3R4LmZpbGxSZWN0KDUwOCArIHdvYmJsZSwgMzU1ICsgciAqIDE3LCAzNiAtIHIgKiAxLjQsIDcpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gVmludGFnZSBCbHVlIERlbGl2ZXJ5IFZhbiBoYWxmLXN1Ym1lcmdlZCBpbiBmbG9vZHdhdGVyXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBWYW4gYm9keVxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzI1NjNlYic7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoMTg1LCAyNjIsIDIzNSwgMTE4LCBbMTYsIDI2LCA2LCA2XSk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICAvLyBSb29mIHN0cmlwZVxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzkzYzVmZCc7XG4gICAgY3R4LmZpbGxSZWN0KDE5NSwgMzE4LCAyMjAsIDEyKTtcbiAgICAvLyBXaW5kc2hpZWxkICYgc2lkZSB3aW5kb3dcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZjE3MmEnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KDMzOCwgMjc2LCA2OCwgNDIsIDYpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWUyOTNiJztcbiAgICBjdHguZmlsbFJlY3QoMjEwLCAyNzYsIDExMCwgMzYpO1xuICAgIC8vIFZhbiBzaWRlIGxldHRlcmluZ1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2UwZjJmZSc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdIQVJCT1IgQkFLRVJZJywgMjY1LCAyOTgpO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgLy8gR2xvd2luZyBoZWFkbGlnaHRzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmVmMDhhJztcbiAgICBjdHguZmlsbFJlY3QoNDEwLCAzMzYsIDEyLCAxNik7XG4gICAgY29uc3QgYmVhbSA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCg0MjIsIDM0NCwgNTYwLCAzNjApO1xuICAgIGJlYW0uYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NCwgMjQwLCAxMzgsIDAuNDUpJyk7XG4gICAgYmVhbS5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU0LCAyNDAsIDEzOCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmVhbTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyg0MjIsIDMzNCk7XG4gICAgY3R4LmxpbmVUbyg1NjAsIDMxNSk7XG4gICAgY3R4LmxpbmVUbyg1NjAsIDM4NSk7XG4gICAgY3R4LmxpbmVUbyg0MjIsIDM1Nik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgLy8gV2F0ZXIgc3BsYXNoIGxpbmUgY292ZXJpbmcgbG93ZXIgdGlyZXNcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxNzMwNDQnO1xuICAgIGN0eC5maWxsUmVjdCgxNzAsIDM2OCwgMjc1LCAyNik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTg2LCAyMzAsIDI1MywgMC41KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygxNzUsIDM3MCk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oMzAwLCAzNjIsIDQzNSwgMzcwKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFN0cmVldGxhbXAgcG9sZSBvbiBjdXJiXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHguZmlsbFJlY3QoNTIwLCA5NSwgMTAsIDI1NSk7XG4gICAgY3R4LmZpbGxSZWN0KDUwMCwgOTUsIDM4LCA4KTtcbiAgICAvLyBMYW1wIGdsb3dcbiAgICBjb25zdCBnbG93ID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDUwOCwgMTA4LCA0LCA1MDgsIDEwOCwgNzIpO1xuICAgIGdsb3cuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NCwgMjQzLCAxOTksIDAuOTUpJyk7XG4gICAgZ2xvdy5hZGRDb2xvclN0b3AoMC4zNSwgJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjM1KScpO1xuICAgIGdsb3cuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1MSwgMTkxLCAzNiwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ2xvdztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyg1MDgsIDEwOCwgNzIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gU2xhbnRlZCByYWluIHN0cmVha3NcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIwMywgMjEzLCAyMjUsIDAuMjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjU7IGkrKykge1xuICAgICAgY29uc3QgcnggPSAoKGkgKiA1MyArIHRpbWUgKiAxMTApICUgKFNDRU5FX1cgKyA2MCkpIC0gMzA7XG4gICAgICBjb25zdCByeSA9ICgoaSAqIDg5ICsgdGltZSAqIDMyMCkgJSAoU0NFTkVfSCArIDYwKSkgLSAzMDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocngsIHJ5KTtcbiAgICAgIGN0eC5saW5lVG8ocnggLSA4LCByeSArIDIyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gU0NFTkUgMjogVElHSFQgQ1JPUCBSQUxMWSAoMTIgQWN0b3JzIGluIGFuIEVtcHR5IFBhcmtpbmcgTG90KVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHByaXZhdGUgZHJhd1JhbGx5Q3JvcChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gT3ZlcmNhc3QgZGF5bGlnaHQgc2t5XG4gICAgY29uc3Qgc2t5ID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIDIzMCk7XG4gICAgc2t5LmFkZENvbG9yU3RvcCgwLCAnIzY0NzQ4YicpO1xuICAgIHNreS5hZGRDb2xvclN0b3AoMSwgJyNjYmQ1ZTEnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gc2t5O1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCBTQ0VORV9XLCAyMzApO1xuXG4gICAgLy8gRGlzdGFudCB3YXJlaG91c2UgJiBjaGFpbi1saW5rIGZlbmNlIChwcm92ZXMgaXQncyBhbiBlbXB0eSBsb3QsIG5vdCBDaXZpYyBQbGF6YSlcbiAgICBjdHguZmlsbFN0eWxlID0gJyM0NzU1NjknO1xuICAgIGN0eC5maWxsUmVjdCgwLCAxNzUsIFNDRU5FX1csIDY1KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzMzQxNTUnO1xuICAgIGN0eC5maWxsUmVjdCg0NSwgMTMwLCAyMTAsIDEwNSk7XG4gICAgY3R4LmZpbGxSZWN0KDcyMCwgMTIwLCAyMTUsIDExNSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNjQ3NDhiJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTRweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dCgnTE9UIEIgV0FSRUhPVVNFJywgNzgsIDE2OCk7XG5cbiAgICAvLyBWYXN0IGVtcHR5IGdyYXkgYXNwaGFsdCBwYXJraW5nIGxvdFxuICAgIGNvbnN0IGxvdCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAyMzAsIDAsIFNDRU5FX0gpO1xuICAgIGxvdC5hZGRDb2xvclN0b3AoMCwgJyM0NzU1NjknKTtcbiAgICBsb3QuYWRkQ29sb3JTdG9wKDEsICcjMWUyOTNiJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGxvdDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMjMwLCBTQ0VORV9XLCAzMTApO1xuXG4gICAgLy8gRW1wdHkgd2hpdGUgcGFya2luZyBzcGFjZSBzdHJpcGVzIGFjcm9zcyBsZWZ0IGFuZCByaWdodFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIyNiwgMjMyLCAyNDAsIDAuMzUpJztcbiAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICBmb3IgKGNvbnN0IHggb2YgWzkwLCAyMDAsIDMxMCwgNjUwLCA3NjAsIDg3MF0pIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMjYwKTtcbiAgICAgIGN0eC5saW5lVG8oeCArICh4IDwgNDgwID8gLTU1IDogNTUpLCA1MTApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIE9yYW5nZSB0cmFmZmljIGNvbmVzIG9uIGVtcHR5IHNpZGVzXG4gICAgZm9yIChjb25zdCBbY3gsIGN5XSBvZiBbXG4gICAgICBbMTE1LCA0MjVdLFxuICAgICAgWzI1NSwgMzkwXSxcbiAgICAgIFs3MTAsIDM5NV0sXG4gICAgICBbODg1LCA0NDBdLFxuICAgIF0pIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2VhNTgwYyc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGN4LCBjeSAtIDMwKTtcbiAgICAgIGN0eC5saW5lVG8oY3ggLSAxNCwgY3kpO1xuICAgICAgY3R4LmxpbmVUbyhjeCArIDE0LCBjeSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjhmYWZjJztcbiAgICAgIGN0eC5maWxsUmVjdChjeCAtIDcsIGN5IC0gMTYsIDE0LCA1KTtcbiAgICB9XG5cbiAgICAvLyBDTFVFIDIgKExlZnQgc2lkZSwgb3V0c2lkZSB0aWdodCBjcm9wKTogWWVsbG93IFwiQ09NTUVSQ0lBTCBGSUxNIFBFUk1JVCBcdTIwMTQgU0VUIEJcIiBzaWduXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzMzQxNTUnO1xuICAgIGN0eC5maWxsUmVjdCgxNDgsIDM1NSwgMTAsIDgwKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmYWNjMTUnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KDc4LCAyODUsIDE1MiwgODIsIDYpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxZTI5M2InO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5zdHJva2VSZWN0KDgzLCAyOTAsIDE0MiwgNzIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBmMTcyYSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5mb250ID0gJzcwMCAxM3B4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxUZXh0KCdDT01NRVJDSUFMJywgMTU0LCAzMTIpO1xuICAgIGN0eC5maWxsVGV4dCgnRklMTSBQRVJNSVQnLCAxNTQsIDMzMCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjYjkxYzFjJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTZweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dCgnU0VUIExPVCBCJywgMTU0LCAzNTIpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDTFVFIDEgKFJpZ2h0IHNpZGUsIG91dHNpZGUgdGlnaHQgY3JvcCk6IFN0dWRpbyBMaWdodCBUcmlwb2QgKyBCb29tIE1pYyBPcGVyYXRvclxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gVHJpcG9kICYgc3R1ZGlvIHNvZnRib3ggbGlnaHRcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzBmMTcyYSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oODI1LCAyMjUpO1xuICAgIGN0eC5saW5lVG8oODI1LCAzNzUpO1xuICAgIGN0eC5tb3ZlVG8oODI1LCAzNDUpO1xuICAgIGN0eC5saW5lVG8oNzkwLCA0MTApO1xuICAgIGN0eC5tb3ZlVG8oODI1LCAzNDUpO1xuICAgIGN0eC5saW5lVG8oODYwLCA0MTApO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICAvLyBTb2Z0Ym94IGZhY2UgZ2xvd2luZyB0b3dhcmQgdGhlIDEyIGFjdG9yc1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFlMjkzYic7XG4gICAgY3R4LmZpbGxSZWN0KDgwMCwgMTg1LCA1MCwgNDgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZlZjljMyc7XG4gICAgY3R4LmZpbGxSZWN0KDc5NiwgMTkxLCAxNCwgMzYpO1xuICAgIC8vIExpZ2h0IGNvbmVcbiAgICBjb25zdCBsY29uZSA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCg3OTYsIDIxMCwgNjIwLCAyNjApO1xuICAgIGxjb25lLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTQsIDI0OSwgMTk1LCAwLjI1KScpO1xuICAgIGxjb25lLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNTQsIDI0OSwgMTk1LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBsY29uZTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyg3OTYsIDE5MCk7XG4gICAgY3R4LmxpbmVUbyg2MjAsIDE4MCk7XG4gICAgY3R4LmxpbmVUbyg2MjAsIDM1MCk7XG4gICAgY3R4LmxpbmVUbyg3OTYsIDIyOCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBCb29tIG1pYyBvcGVyYXRvciBzaWxob3VldHRlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyg3NjUsIDI1MiwgMTMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5maWxsUmVjdCg3NTQsIDI2NiwgMjIsIDU0KTtcbiAgICBjdHguZmlsbFJlY3QoNzU1LCAzMjAsIDksIDQ2KTtcbiAgICBjdHguZmlsbFJlY3QoNzY3LCAzMjAsIDksIDQ2KTtcbiAgICAvLyBCb29tIHBvbGUgZXh0ZW5kaW5nIG92ZXIgdGhlIHNtYWxsIGNyb3dkXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oNzgwLCAyNzgpO1xuICAgIGN0eC5saW5lVG8oNjQ1LCAxOTIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICAvLyBGdXp6eSBib29tIG1pY3JvcGhvbmUgd2luZGphbW1lclxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzMzNDE1NSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKDY0MCwgMTkwLCAxNiwgNywgLTAuMzUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDRU5URVIgVElHSFQtQ1JPUCBDTFVTVEVSOiAxMiB0aWdodGx5IHBhY2tlZCBwZW9wbGUgaG9sZGluZyBicmlnaHQgc2lnbnNcbiAgICAvLyBDZW50ZXJlZCBpbnNpZGUgeDogWzAuMzMuLjAuNjddID0gWzMxNi4uNjQ0XSwgeTogWzAuMjcuLjAuNzFdID0gWzE0NS4uMzgzXVxuICAgIGNvbnN0IGNvbG9ycyA9IFtcbiAgICAgICcjZWY0NDQ0JyxcbiAgICAgICcjM2I4MmY2JyxcbiAgICAgICcjMTBiOTgxJyxcbiAgICAgICcjZjU5ZTBiJyxcbiAgICAgICcjOGI1Y2Y2JyxcbiAgICAgICcjZWM0ODk5JyxcbiAgICAgICcjMDZiNmQ0JyxcbiAgICAgICcjZjk3MzE2JyxcbiAgICBdO1xuICAgIGNvbnN0IHBlb3BsZSA9IFtcbiAgICAgIC8vIEJhY2sgcm93XG4gICAgICBbMzY1LCAyNTAsIDBdLFxuICAgICAgWzQxMCwgMjQ1LCAxXSxcbiAgICAgIFs0NTUsIDI0OCwgMl0sXG4gICAgICBbNTAwLCAyNDQsIDNdLFxuICAgICAgWzU0NSwgMjQ5LCA0XSxcbiAgICAgIFs1OTAsIDI1MiwgNV0sXG4gICAgICAvLyBGcm9udCByb3dcbiAgICAgIFszNTAsIDI5MCwgNl0sXG4gICAgICBbMzk1LCAyODYsIDddLFxuICAgICAgWzQ0NSwgMjkyLCAwXSxcbiAgICAgIFs0OTUsIDI4OCwgMl0sXG4gICAgICBbNTQ1LCAyOTIsIDFdLFxuICAgICAgWzU5NSwgMjkwLCAzXSxcbiAgICBdO1xuXG4gICAgLy8gUHJvdGVzdCBzaWducyBoZWxkIGFib3ZlIHRoZSBjbHVzdGVyXG4gICAgY29uc3Qgc2lnbnMgPSBbXG4gICAgICB7IHg6IDM4MiwgeTogMTc0LCB3OiA5NCwgaDogNDIsIGJnOiAnI2ZlZjA4YScsIHR4dDogJ1NBVkUgUEFSSyEnIH0sXG4gICAgICB7IHg6IDQ4NiwgeTogMTY4LCB3OiAxMDIsIGg6IDQ0LCBiZzogJyNiYWU2ZmQnLCB0eHQ6ICdBQ1QgTk9XIScgfSxcbiAgICAgIHsgeDogNDMyLCB5OiAyMDUsIHc6IDk2LCBoOiAzOCwgYmc6ICcjZmVjYWNhJywgdHh0OiAnT1VSIENJVFkhJyB9LFxuICAgIF07XG4gICAgZm9yIChjb25zdCBzIG9mIHNpZ25zKSB7XG4gICAgICBjb25zdCBib2IgPSBNYXRoLnNpbih0aW1lICogMi41ICsgcy54KSAqIDIuNTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzc4MzUwZic7XG4gICAgICBjdHguZmlsbFJlY3Qocy54ICsgcy53IC8gMiAtIDMsIHMueSArIHMuaCArIGJvYiwgNiwgNDgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHMuYmc7XG4gICAgICBjdHguZmlsbFJlY3Qocy54LCBzLnkgKyBib2IsIHMudywgcy5oKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMGYxNzJhJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgICBjdHguc3Ryb2tlUmVjdChzLngsIHMueSArIGJvYiwgcy53LCBzLmgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxM3B4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQocy50eHQsIHMueCArIHMudyAvIDIsIHMueSArIDI2ICsgYm9iKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IHRoZSAxMiBwZW9wbGUgdGlnaHRseSBwYWNrZWRcbiAgICBmb3IgKGNvbnN0IFtweCwgcHksIGNpXSBvZiBwZW9wbGUpIHtcbiAgICAgIC8vIEhlYWRcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjaSAlIDIgPT09IDAgPyAnI2YxYzI3ZCcgOiAnI2M2ODY0Mic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHB4LCBweSwgMTQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICAvLyBIYWlyIGNhcFxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMWUyOTNiJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIHB5IC0gNCwgMTQsIE1hdGguUEksIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICAvLyBKYWNrZXQgdG9yc29cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjb2xvcnNbY2kgJSBjb2xvcnMubGVuZ3RoXTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5yb3VuZFJlY3QocHggLSAxOCwgcHkgKyAxNCwgMzYsIDU0LCBbMTAsIDEwLCA0LCA0XSk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgLy8gUGFudHNcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzBmMTcyYSc7XG4gICAgICBjdHguZmlsbFJlY3QocHggLSAxNCwgcHkgKyA2NiwgMTIsIDMyKTtcbiAgICAgIGN0eC5maWxsUmVjdChweCArIDIsIHB5ICsgNjYsIDEyLCAzMik7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBTQ0VORSAzOiBQSU5FQ1JFU1QgSElHSCBTT0xBUiBDQU5PUFkgKEF1dGhlbnRpYyBCcmVha2luZyBOZXdzISlcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICBwcml2YXRlIGRyYXdTb2xhckhpZ2goY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIENyaXNwIHN1bm55IG1vcm5pbmcgc2t5XG4gICAgY29uc3Qgc2t5ID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIDI5MCk7XG4gICAgc2t5LmFkZENvbG9yU3RvcCgwLCAnIzAyODRjNycpO1xuICAgIHNreS5hZGRDb2xvclN0b3AoMC42NSwgJyMzOGJkZjgnKTtcbiAgICBza3kuYWRkQ29sb3JTdG9wKDEsICcjYmFlNmZkJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHNreTtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgU0NFTkVfVywgMzAwKTtcblxuICAgIC8vIEJyaWdodCBzdW4gaW4gdG9wLWxlZnQgKHNvdXRod2VzdCkgLT4gYWxsIHNoYWRvd3MgY2FzdCBjbGVhbmx5IHRvIHRoZSByaWdodCAobm9ydGhlYXN0KSFcbiAgICBjb25zdCBzdW5HbG93ID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDExNSwgNzgsIDEyLCAxMTUsIDc4LCA5NSk7XG4gICAgc3VuR2xvdy5hZGRDb2xvclN0b3AoMCwgJyNmZWY5YzMnKTtcbiAgICBzdW5HbG93LmFkZENvbG9yU3RvcCgwLjM1LCAncmdiYSgyNTQsIDI0MCwgMTM4LCAwLjUpJyk7XG4gICAgc3VuR2xvdy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU0LCAyNDAsIDEzOCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gc3VuR2xvdztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygxMTUsIDc4LCA5NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBTb2Z0IGNsb3Vkc1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjg1KSc7XG4gICAgY29uc3QgZHJpZnQgPSAodGltZSAqIDYpICUgMTIwO1xuICAgIGZvciAoY29uc3QgW2N4LCBjeV0gb2YgW1xuICAgICAgWzM0MCArIGRyaWZ0ICogMC40LCA2NF0sXG4gICAgICBbNzEwIC0gZHJpZnQgKiAwLjMsIDg2XSxcbiAgICBdKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZShjeCwgY3ksIDYyLCAyMCwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmVsbGlwc2UoY3ggKyAzMiwgY3kgLSA4LCA0MiwgMTgsIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gU2Nob29sIGJ1aWxkaW5nIGZhY2FkZSBpbiBiYWNrZ3JvdW5kXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgICBjdHguZmlsbFJlY3QoMTQwLCAxNTUsIDY4MCwgMTY1KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZjc2NmUnO1xuICAgIGN0eC5maWxsUmVjdCgxNDAsIDE0NSwgNjgwLCAxNik7XG4gICAgZm9yIChsZXQgd3ggPSAxNzU7IHd4IDwgNzgwOyB3eCArPSA3Mikge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMzM0MTU1JztcbiAgICAgIGN0eC5maWxsUmVjdCh3eCwgMTg1LCA0NCwgNTQpO1xuICAgIH1cblxuICAgIC8vIFRyZWVzIG9uIGxlZnQgYW5kIHJpZ2h0IGNvdXJ0eWFyZCBlZGdlc1xuICAgIGZvciAoY29uc3QgdHggb2YgWzcwLCA4OTBdKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM3ODM1MGYnO1xuICAgICAgY3R4LmZpbGxSZWN0KHR4IC0gMTAsIDIzNSwgMjAsIDg4KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzE1ODAzZCc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHR4LCAyMTUsIDUyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIExvY2FsIE5ld3MgVmFuIHBhcmtlZCBvbiBmYXIgbGVmdCAodmlzaWJsZSBjbGVhbmx5IGluIHdpZGVuZWQgZnJhbWUpXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZjhmYWZjJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdCgxNCwgMjc2LCAxMTgsIDY2LCA4KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzAyODRjNyc7XG4gICAgY3R4LmZpbGxSZWN0KDE0LCAzMDgsIDExOCwgMTQpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBmMTcyYSc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFRleHQoJ0xPQ0FMIE5FV1MnLCAyNCwgMzAwKTtcblxuICAgIC8vIFN1bm55IGNvdXJ0eWFyZCBwYXZlbWVudFxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2NiZDVlMSc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDMxNSwgU0NFTkVfVywgMjI1KTtcbiAgICAvLyBDb3VydHlhcmQgYnJpY2sgd2Fsa3dheSBzdHJpcGVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTAwLCAxMTYsIDEzOSwgMC4yNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGZvciAobGV0IHkgPSAzNDA7IHkgPCBTQ0VORV9IOyB5ICs9IDM0KSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgICAgY3R4LmxpbmVUbyhTQ0VORV9XLCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBDT05TSVNURU5UIE5PUlRIRUFTVC1DQVNUIFNIQURPV1MgKEtleSBhdXRoZW50aWMgY2x1ZSEpXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTUsIDIzLCA0MiwgMC4yNiknO1xuICAgIC8vIENhbm9weSBwb3N0IHNoYWRvd3MgYWxsIGFuZ2xlZCBjb25zaXN0ZW50bHkgZG93bi1yaWdodFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDI2MCwgNDE1KTtcbiAgICBjdHgubGluZVRvKDM2MCwgNDQ1KTtcbiAgICBjdHgubGluZVRvKDM4NSwgNDQ1KTtcbiAgICBjdHgubGluZVRvKDI4NSwgNDE1KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDY5MCwgNDE1KTtcbiAgICBjdHgubGluZVRvKDc5MCwgNDQ1KTtcbiAgICBjdHgubGluZVRvKDgxNSwgNDQ1KTtcbiAgICBjdHgubGluZVRvKDcxNSwgNDE1KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFN0dWRlbnQgc2hhZG93cyBhbGwgYW5nbGVkIGNvbnNpc3RlbnRseSB0byB0aGUgcmlnaHRcbiAgICBmb3IgKGNvbnN0IHN4IG9mIFszODAsIDQ1NSwgNTI1LCA2MDBdKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZShzeCArIDM4LCA0MzQsIDQ0LCAxMCwgMC4wOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFNsZWVrIFNvbGFyIFBhbmVsIENhbm9weVxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzMzNDE1NSc7XG4gICAgY3R4LmZpbGxSZWN0KDI2NCwgMTk1LCAxNiwgMjI0KTtcbiAgICBjdHguZmlsbFJlY3QoNjg2LCAxOTUsIDE2LCAyMjQpO1xuXG4gICAgLy8gU2xhbnRlZCBibHVlIHBob3Rvdm9sdGFpYyBhcnJheVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygyMTUsIDE3OCk7XG4gICAgY3R4LmxpbmVUbyg3NTAsIDE3OCk7XG4gICAgY3R4LmxpbmVUbyg3ODAsIDIyOCk7XG4gICAgY3R4LmxpbmVUbygxODUsIDIyOCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBTb2xhciBwYW5lbCBncmlkIGNlbGxzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWQ0ZWQ4JztcbiAgICBmb3IgKGxldCBjb2wgPSAwOyBjb2wgPCA4OyBjb2wrKykge1xuICAgICAgY3R4LmZpbGxSZWN0KDIyMiArIGNvbCAqIDY1LCAxODQsIDU4LCAzNik7XG4gICAgfVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjOTNjNWZkJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGZvciAobGV0IGNvbCA9IDA7IGNvbCA8IDg7IGNvbCsrKSB7XG4gICAgICBjdHguc3Ryb2tlUmVjdCgyMjIgKyBjb2wgKiA2NSwgMTg0LCA1OCwgMzYpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQ1JJU1AgTEVHSUJMRSBCQU5ORVI6IFwiUElORUNSRVNUIFNPTEFSIExBQlwiXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5maWxsUmVjdCgzMjIsIDExOCwgMzE2LCA0Nik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMwZjc2NmUnO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5zdHJva2VSZWN0KDMyNCwgMTIwLCAzMTIsIDQyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZjE3MmEnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZm9udCA9ICc3MDAgMjJweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsVGV4dCgnUElORUNSRVNUIFNPTEFSIExBQicsIDQ4MCwgMTQ5KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gU3R1ZGVudHMgJiBQcmluY2lwYWwgY3V0dGluZyB0ZWFsIHJpYmJvblxuICAgIGNvbnN0IHRlYW0gPSBbXG4gICAgICB7IHg6IDM4MCwgc2hpcnQ6ICcjMGQ5NDg4Jywgc2tpbjogJyNlMGFjNjknIH0sXG4gICAgICB7IHg6IDQ1NSwgc2hpcnQ6ICcjMWQ0ZWQ4Jywgc2tpbjogJyM4ZDU1MjQnIH0sXG4gICAgICB7IHg6IDUyNSwgc2hpcnQ6ICcjMzM0MTU1Jywgc2tpbjogJyNmMWMyN2QnIH0sIC8vIFByaW5jaXBhbFxuICAgICAgeyB4OiA2MDAsIHNoaXJ0OiAnIzA1OTY2OScsIHNraW46ICcjYzY4NjQyJyB9LFxuICAgIF07XG4gICAgZm9yIChjb25zdCBwIG9mIHRlYW0pIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLnNraW47XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgMzI2LCAxNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzFlMjkzYic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgMzIxLCAxNiwgTWF0aC5QSSwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLnNoaXJ0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnJvdW5kUmVjdChwLnggLSAxOCwgMzQyLCAzNiwgNTQsIFsxMCwgMTAsIDQsIDRdKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMxZTI5M2InO1xuICAgICAgY3R4LmZpbGxSZWN0KHAueCAtIDE0LCAzOTQsIDExLCAzNik7XG4gICAgICBjdHguZmlsbFJlY3QocC54ICsgMywgMzk0LCAxMSwgMzYpO1xuICAgIH1cblxuICAgIC8vIENlcmVtb25pYWwgdGVhbCByaWJib24gYWNyb3NzIHRoZSBmcm9udFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMTRiOGE2JztcbiAgICBjdHgubGluZVdpZHRoID0gNjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygzMTAsIDM3Mik7XG4gICAgY3R4LmxpbmVUbyg2NjAsIDM3Mik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gR2lhbnQgZ29sZCBzY2lzc29ycyBpbiBjZW50ZXJcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZhY2MxNSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDMuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyg0ODUsIDM2Mik7XG4gICAgY3R4LmxpbmVUbyg1MTIsIDM3OCk7XG4gICAgY3R4Lm1vdmVUbyg0ODUsIDM4Mik7XG4gICAgY3R4LmxpbmVUbyg1MTIsIDM2Nik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBTQ0VORSA0OiBBSS1GQUJSSUNBVEVEIEdJQU5UIEpFTExZRklTSCBPVkVSIEhBUkJPUiBCUklER0VcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICBwcml2YXRlIGRyYXdKZWxseWZpc2hBSShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gVHdpbGlnaHQgbWFnZW50YS1uYXZ5IHNreVxuICAgIGNvbnN0IHNreSA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAwLCAwLCAzNDApO1xuICAgIHNreS5hZGRDb2xvclN0b3AoMCwgJyMwOTBkMWYnKTtcbiAgICBza3kuYWRkQ29sb3JTdG9wKDAuNTUsICcjMWUxYjRiJyk7XG4gICAgc2t5LmFkZENvbG9yU3RvcCgxLCAnIzNiMWQ1YScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBza3k7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIFNDRU5FX1csIDM0MCk7XG5cbiAgICAvLyBIYXJib3Igd2F0ZXIgKERFTElCRVJBVEVMWSBOTyBKRUxMWUZJU0ggUkVGTEVDVElPTiBcdTIwMTQgbGlnaHRpbmcgY2x1ZSEpXG4gICAgY29uc3Qgd2F0ZXIgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMzQwLCAwLCBTQ0VORV9IKTtcbiAgICB3YXRlci5hZGRDb2xvclN0b3AoMCwgJyMwZjE3MmEnKTtcbiAgICB3YXRlci5hZGRDb2xvclN0b3AoMSwgJyMwMjA2MTcnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gd2F0ZXI7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDM0MCwgU0NFTkVfVywgMjAwKTtcblxuICAgIC8vIEJyaWRnZSB0b3dlcnNcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzMzQxNTUnO1xuICAgIGN0eC5maWxsUmVjdCgyMTAsIDEyMCwgMjYsIDIyNSk7XG4gICAgY3R4LmZpbGxSZWN0KDcyMCwgMTIwLCAyNiwgMjI1KTtcbiAgICBjdHguZmlsbFJlY3QoMTk1LCAxNjAsIDU2LCAxMik7XG4gICAgY3R4LmZpbGxSZWN0KDcwNSwgMTYwLCA1NiwgMTIpO1xuXG4gICAgLy8gQnJpZGdlIHJvYWQgZGVja1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFlMjkzYic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDMxNSwgU0NFTkVfVywgMjgpO1xuXG4gICAgLy8gQ0xVRSAxOiBNRUxUSU5HIC8gV0FWWSBTVVNQRU5TSU9OIENBQkxFUyBPTiBMRUZUIFRPV0VSIChBSSBhcnRpZmFjdCEpXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMjIzLCAxMzApO1xuICAgIC8vIFdhdnksIG1lbHRpbmcgc3BhZ2hldHRpIGN1cnZlIGluc3RlYWQgb2YgYSBjbGVhbiBjYXRlbmFyeSFcbiAgICBjdHguYmV6aWVyQ3VydmVUbygyNTUsIDI0MCwgMjgwLCAxNTUsIDMxNSwgMjU1KTtcbiAgICBjdHguYmV6aWVyQ3VydmVUbygzNTAsIDMxMCwgNDEwLCAyNjUsIDQ4MCwgMjkwKTtcbiAgICBjdHguYmV6aWVyQ3VydmVUbyg1NjAsIDMxMiwgNjUwLCAyMjAsIDczMywgMTMwKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBWZXJ0aWNhbCBzdXNwZW5kZXIgY2FibGVzIG5lYXIgbGVmdCB0b3dlciBhbHNvIG1lbHQvc3F1aWdnbGVcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBmb3IgKGxldCBjeCA9IDE5MDsgY3ggPD0gMzEwOyBjeCArPSAyNCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCwgMTc1ICsgTWF0aC5hYnMoY3ggLSAyMjMpICogMC41KTtcbiAgICAgIGN0eC5iZXppZXJDdXJ2ZVRvKGN4ICsgMTQsIDIzNSwgY3ggLSAxNiwgMjc1LCBjeCArIDYsIDMxNSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBHSUFOVCBCSU9MVU1JTkVTQ0VOVCBKRUxMWUZJU0ggZmxvYXRpbmcgaW1wb3NzaWJseSBvdmVyIGJyaWRnZVxuICAgIGNvbnN0IGZsb2F0WSA9IE1hdGguc2luKHRpbWUgKiAyLjApICogNjtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGpHbG93ID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDQ4MCwgMTU1ICsgZmxvYXRZLCAxNSwgNDgwLCAxNTUgKyBmbG9hdFksIDE3MCk7XG4gICAgakdsb3cuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0NCwgMTE0LCAxODIsIDAuOSknKTtcbiAgICBqR2xvdy5hZGRDb2xvclN0b3AoMC40NSwgJ3JnYmEoMTkyLCAzOCwgMjExLCAwLjQ1KScpO1xuICAgIGpHbG93LmFkZENvbG9yU3RvcCgxLCAncmdiYSgxOTIsIDM4LCAyMTEsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGpHbG93O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDQ4MCwgMTU1ICsgZmxvYXRZLCAxNzAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gVGVudGFjbGVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMC43OCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgZm9yIChsZXQgdCA9IC00OyB0IDw9IDQ7IHQrKykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyg0ODAgKyB0ICogMTgsIDE3MCArIGZsb2F0WSk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhcbiAgICAgICAgNDgwICsgdCAqIDIyICsgTWF0aC5zaW4odGltZSAqIDMgKyB0KSAqIDEyLFxuICAgICAgICAyNDAgKyBmbG9hdFksXG4gICAgICAgIDQ4MCArIHQgKiAxNSxcbiAgICAgICAgMjk2ICsgZmxvYXRZLFxuICAgICAgKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBUcmFuc2x1Y2VudCBiZWxsIGRvbWVcbiAgICBjb25zdCBiZWxsID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDQ2NSwgMTMwICsgZmxvYXRZLCAxMCwgNDgwLCAxNTUgKyBmbG9hdFksIDEwNSk7XG4gICAgYmVsbC5hZGRDb2xvclN0b3AoMCwgJyNmZGY0ZmYnKTtcbiAgICBiZWxsLmFkZENvbG9yU3RvcCgwLjQ1LCAnI2U4NzlmOScpO1xuICAgIGJlbGwuYWRkQ29sb3JTdG9wKDEsICcjYTIxY2FmJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJlbGw7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKDQ4MCwgMTU1ICsgZmxvYXRZLCAxMDgsIDY2LCAwLCBNYXRoLlBJLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oNDgwLCAxODIgKyBmbG9hdFksIDM3MiwgMTU1ICsgZmxvYXRZKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBGb3JlZ3JvdW5kIGJvYXJkd2FsayBkZWNrXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWUyOTNiJztcbiAgICBjdHguZmlsbFJlY3QoMCwgNDA1LCBTQ0VORV9XLCAxMzUpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzMzNDE1NSc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDQwNSwgU0NFTkVfVywgMTApO1xuXG4gICAgLy8gQ0xVRSAzOiBJTVBPU1NJQkxFIE9QUE9TSU5HIFNIQURPV1MgT04gQk9BUkRXQUxLIVxuICAgIC8vIExlZnQgbGFtcCBzaGFkb3cgZ29lcyBMRUZULCBwZWRlc3RyaWFuIHNoYWRvdyBnb2VzIFJJR0hULCBhbmQgd2F0ZXIgaGFzIE5PIHBpbmsgcmVmbGVjdGlvbiFcbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIFN0cmVldGxhbXAgb24gYm9hcmR3YWxrXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHguZmlsbFJlY3QoMzkwLCAzMjgsIDgsIDEwMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmVmMDhhJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygzOTQsIDMyOCwgOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgLy8gU2hhZG93IDEgcG9pbnRpbmcgTEVGVFxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyLCA2LCAyMywgMC42NSknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDM5MCwgNDMwKTtcbiAgICBjdHgubGluZVRvKDI4NSwgNDUyKTtcbiAgICBjdHgubGluZVRvKDMwMCwgNDU4KTtcbiAgICBjdHgubGluZVRvKDM5OCwgNDMwKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFBlZGVzdHJpYW4gc3RhbmRpbmcgbmVhcmJ5XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyg1MTAsIDM4NiwgMTAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzM4YmRmOCc7XG4gICAgY3R4LmZpbGxSZWN0KDUwMSwgMzk2LCAxOCwgMzQpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBmMTcyYSc7XG4gICAgY3R4LmZpbGxSZWN0KDUwMiwgNDMwLCA3LCAyMik7XG4gICAgY3R4LmZpbGxSZWN0KDUxMSwgNDMwLCA3LCAyMik7XG4gICAgLy8gU2hhZG93IDIgcG9pbnRpbmcgUklHSFQgKGltcG9zc2libGUhKVxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyLCA2LCAyMywgMC42OCknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDUwNCwgNDUyKTtcbiAgICBjdHgubGluZVRvKDYxNSwgNDY2KTtcbiAgICBjdHgubGluZVRvKDYwNSwgNDc2KTtcbiAgICBjdHgubGluZVRvKDUxOCwgNDUyKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQ0xVRSAyOiBHQVJCTEVEIEFJIEhJR0hXQVkgU0lHTiAoXCJINFI4XHUwMEQ4UiA4UjFENlx1MDM5RVwiKVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNDc1NTY5JztcbiAgICBjdHguZmlsbFJlY3QoNzQ1LCAzODgsIDEwLCA3OCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDY1ZjQ2JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdCg2NjAsIDMxNSwgMTgwLCA3NCwgOCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2VjZmRmNSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LnN0cm9rZVJlY3QoNjY2LCAzMjEsIDE2OCwgNjIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2YwZmRmNCc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5mb250ID0gJzcwMCAxOHB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxUZXh0KCdINFI4XHUwMEQ4UiA4UjFENlx1MDM5RScsIDc1MCwgMzQ5KTtcbiAgICBjdHguZm9udCA9ICc3MDAgMTNweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dCgnXHUwMzlFWDFUIDlcdTAzQTggXHUyMDIyIE5cdTAwRDhSVEgnLCA3NTAsIDM3Mik7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gU0NFTkUgNTogREVFUEZBS0UgUFJFU1MgQlJJRUZJTkcgQ0xJUCAoRGlyZWN0b3IgRWxlbmEgVmFuY2UpXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgcHJpdmF0ZSBkcmF3RGVlcGZha2VQcmVzcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gRGFyayBuZXdzcm9vbSBwcmVzcyBiYWNrZHJvcFxuICAgIGNvbnN0IGJnID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIFNDRU5FX0gpO1xuICAgIGJnLmFkZENvbG9yU3RvcCgwLCAnIzBmMTcyYScpO1xuICAgIGJnLmFkZENvbG9yU3RvcCgxLCAnIzFlMjkzYicpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgU0NFTkVfVywgU0NFTkVfSCk7XG5cbiAgICAvLyBSZXBlYXRpbmcgZmFpbnQgYmFja2Ryb3AgbG9nbyBncmlkXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4wOCknO1xuICAgIGN0eC5mb250ID0gJzcwMCAyMHB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgZm9yIChsZXQgeSA9IDQ4OyB5IDwgMzgwOyB5ICs9IDY0KSB7XG4gICAgICBmb3IgKGxldCB4ID0gMjQ7IHggPCBTQ0VORV9XOyB4ICs9IDIxMCkge1xuICAgICAgICBjdHguZmlsbFRleHQoJ0NJVFkgVFJBTlNJVCcsIHggKyAoeSAlIDEyOCA9PT0gMCA/IDQwIDogMCksIHkpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gT3ZlcmhlYWQgc3R1ZGlvIHNwb3RsaWdodCBjb25lc1xuICAgIGNvbnN0IHNwb3QgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoNDgwLCAxMjAsIDIwLCA0ODAsIDIyMCwgMzQwKTtcbiAgICBzcG90LmFkZENvbG9yU3RvcCgwLCAncmdiYSgyMjYsIDIzMiwgMjQwLCAwLjE2KScpO1xuICAgIHNwb3QuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE1LCAyMywgNDIsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHNwb3Q7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIFNDRU5FX1csIFNDRU5FX0gpO1xuXG4gICAgLy8gT3JpZ2luYWwgQ2hhcmFjdGVyOiBEaXJlY3RvciBFbGVuYSBWYW5jZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gU2hvdWxkZXJzICYgYmxhemVyXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWUzYTVmJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdCgzNTAsIDI1MCwgMjYwLCAxNTUsIFs0OCwgNDgsIDAsIDBdKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIC8vIENyaXNwIHdoaXRlIHNoaXJ0IGNvbGxhclxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oNDQ1LCAyNTApO1xuICAgIGN0eC5saW5lVG8oNDgwLCAzMTApO1xuICAgIGN0eC5saW5lVG8oNTE1LCAyNTApO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gTmVja1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Q5YTA2Yyc7XG4gICAgY3R4LmZpbGxSZWN0KDQ2MCwgMjE4LCA0MCwgNDIpO1xuXG4gICAgLy8gSGFpciBiYWNrXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMjcxYzE5JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmVsbGlwc2UoNDgwLCAxNjIsIDY4LCA3NiwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDTFVFIDE6IFNLSU4gV0FSUElORyAvIERFRVBGQUtFIEpBV0xJTkUgU0VBTSBIQUxPXG4gICAgY29uc3QgZ2xpdGNoSml0dGVyID0gTWF0aC5zaW4odGltZSAqIDkpICogMS42O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjQyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgY3R4LnNldExpbmVEYXNoKFs3LCA1XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKDQ4MCArIGdsaXRjaEppdHRlciwgMTc0LCA1MiwgNjIsIDAsIDAuMTUsIE1hdGguUEkgLSAwLjE1KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIC8vIEZhY2VcbiAgICBjdHguZmlsbFN0eWxlID0gJyNlNWIyODMnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguZWxsaXBzZSg0ODAsIDE2OCwgNDgsIDU4LCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFN1YnRsZSBkaXNjb2xvcmVkIGRlZXBmYWtlIGNoZWVrIHBhdGNoIChza2luIHdhcnAgY2x1ZSlcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjE3LCAxMTksIDg3LCAwLjM1KSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKDQ1NSwgMTkyLCAxOCwgMTIsIC0wLjMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZWxsaXBzZSg1MDYsIDE5MCwgMTYsIDEwLCAwLjI1LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEhhaXIgYmFuZ3NcbiAgICBjdHguZmlsbFN0eWxlID0gJyMyNzFjMTknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDQ4MCwgMTQ2LCA1MCwgTWF0aC5QSSwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBHbGFzc2VzIChvbmUgcmltIHNsaWdodGx5IHdhcnBlZCEpXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMwZjE3MmEnO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5zdHJva2VSZWN0KDQ0NCwgMTU0LCAyOCwgMTgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguZWxsaXBzZSg1MDIsIDE2NCwgMTUsIDExLCAwLjEyLCAwLCBNYXRoLlBJICogMik7IC8vIGFzeW1tZXRyaWMgd2FycGVkIGZyYW1lXG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDQ3MiwgMTYyKTtcbiAgICBjdHgubGluZVRvKDQ4NywgMTYyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBFeWVzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyg0NTgsIDE2MywgMy41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmFyYyg1MDIsIDE2MywgMy41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIE1vdXRoIFx1MjAxNCBkZWxpYmVyYXRlbHkgb3V0IG9mIHN5bmMgd2l0aCB0aGUgYXVkaW8gd2F2ZWZvcm0gYmVsb3chXG4gICAgY29uc3QgbW91dGhPcGVuID0gTWF0aC5zaW4odGltZSAqIDUuMikgPiAwLjU1ID8gOCA6IDEuNTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM3ZjFkMWQnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguZWxsaXBzZSg0ODAsIDE5OCwgMTQsIG1vdXRoT3BlbiwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFdvb2RlbiBQcmVzcyBQb2RpdW1cbiAgICBjdHguZmlsbFN0eWxlID0gJyM0NTFhMDMnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDMxMCwgMzQwKTtcbiAgICBjdHgubGluZVRvKDY1MCwgMzQwKTtcbiAgICBjdHgubGluZVRvKDYyNSwgNDcwKTtcbiAgICBjdHgubGluZVRvKDMzNSwgNDcwKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM3ODM1MGYnO1xuICAgIGN0eC5maWxsUmVjdCgzMDAsIDMzMiwgMzYwLCAxNik7XG5cbiAgICAvLyBQcmVzcyBNaWNyb3Bob25lc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyg0MjAsIDMzMik7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oNDM1LCAyOTAsIDQ1NSwgMjc4KTtcbiAgICBjdHgubW92ZVRvKDU0MCwgMzMyKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyg1MjUsIDI5MCwgNTA1LCAyNzgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzMzQxNTUnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguZWxsaXBzZSg0NTcsIDI3NiwgOCwgNSwgLTAuNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5lbGxpcHNlKDUwMywgMjc2LCA4LCA1LCAwLjQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQ0xVRSAyOiBHQVJCTEVEIFBPRElVTSBTRUFMICYgNi1GSU5HRVJFRCBIQU5EIE9OIFBPRElVTVxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gUG9kaXVtIGNpcmN1bGFyIHNlYWwgd2l0aCBnYXJibGVkIEFJIHRleHRcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyg0ODAsIDM5NiwgMzgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxZTNhOGEnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmYmJmMjQnO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZGU2OGEnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dCgnTVx1MDM5RVRSXHUwMEQ4JywgNDgwLCAzOTIpO1xuICAgIGN0eC5maWxsVGV4dCgnVFI0TlMxVCcsIDQ4MCwgNDA2KTtcblxuICAgIC8vIEhhbmQgcmVzdGluZyBvbiByaWdodCBlZGdlIG9mIHBvZGl1bSB3aXRoIDYgZGlzdG9ydGVkIGZpbmdlcnMhXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTViMjgzJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdCg1NjUsIDMyNiwgNDgsIDIyLCA4KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGZvciAobGV0IGYgPSAwOyBmIDwgNjsgZisrKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgucm91bmRSZWN0KDU2NiArIGYgKiA3LjgsIDM0MiwgNiwgMTcgKyAoZiAlIDIpICogNCwgMyk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM5MjQwMGUnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBCcm9hZGNhc3QgTElWRSBiYWRnZSB0b3AtcmlnaHRcbiAgICBjdHguZmlsbFN0eWxlID0gJyNkYzI2MjYnO1xuICAgIGN0eC5maWxsUmVjdCg4MzgsIDIyLCA5NCwgMjYpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFRleHQoJ1x1MjVDRiBDTElQIDA6MTQnLCA4NDYsIDQwKTtcblxuICAgIC8vIENMVUUgMzogQVVESU8tVklTVUFMIFNZTkMgVElNRUxJTkUgQkFSIEFUIEJPVFRPTSBPRiBDTElQXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMiwgNiwgMjMsIDAuOTIpJztcbiAgICBjdHguZmlsbFJlY3QoMCwgNDU0LCBTQ0VORV9XLCA4Nik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ0LCA2MywgOTQsIDAuNiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgNDU0KTtcbiAgICBjdHgubGluZVRvKFNDRU5FX1csIDQ1NCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmRhNGFmJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dCgnQVVESU8gV0FWRUZPUk0gdnMuIExJUC1TWU5DIE1PTklUT1IgIFx1MjAyMiAgRFJJRlQ6ICszNDBtcyAoU1BMSUNFIERFVEVDVEVEKScsIDIyLCA0NzQpO1xuXG4gICAgLy8gQW5pbWF0ZWQgd2F2ZWZvcm0gYmFycyAoc3Bpa2luZyBsb3VkbHkgZXZlbiB3aGVuIG1vdXRoIGlzIGNsb3NlZCEpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2NDsgaSsrKSB7XG4gICAgICBjb25zdCBieCA9IDIyICsgaSAqIDE0LjQ7XG4gICAgICBjb25zdCBhbXAgPVxuICAgICAgICA2ICtcbiAgICAgICAgTWF0aC5hYnMoTWF0aC5zaW4odGltZSAqIDcgKyBpICogMC40NSkpICogMjIgK1xuICAgICAgICAoaSAlIDcgPT09IDAgPyAxMiA6IDApO1xuICAgICAgY29uc3QgaXNTcGlrZSA9IGFtcCA+IDI1O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzU3Bpa2UgPyAnI2Y0M2Y1ZScgOiAnIzIyZDNlZSc7XG4gICAgICBjdHguZmlsbFJlY3QoYngsIDUwOCAtIGFtcCAvIDIsIDgsIGFtcCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cbn1cblxuLyoqIEFtYmllbnQgYW5pbWF0ZWQgZGFyay1mb3JlbnNpY3MtYmVuY2ggYmFja2dyb3VuZCBmb3IgdGhlIFRpdGxlIFNjcmVlbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRyYXdUaXRsZUJhY2tkcm9wKFxuICBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LFxuICB0aW1lOiBudW1iZXIsXG4pOiB2b2lkIHtcbiAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gIGlmICghY3R4KSByZXR1cm47XG4gIGNvbnN0IHcgPSBjYW52YXMud2lkdGg7XG4gIGNvbnN0IGggPSBjYW52YXMuaGVpZ2h0O1xuICBpZiAodyA9PT0gMCB8fCBoID09PSAwKSByZXR1cm47XG5cbiAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAvLyBEZWVwIHNsYXRlIGdyYWRpZW50XG4gIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodyAqIDAuNSwgaCAqIDAuNDIsIDQwLCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzIpO1xuICBncmFkLmFkZENvbG9yU3RvcCgwLCAnIzEzMjAzNicpO1xuICBncmFkLmFkZENvbG9yU3RvcCgwLjU1LCAnIzBiMTExZScpO1xuICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzA2MGExMicpO1xuICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gIC8vIFN1YnRsZSBtaWxsaW1ldGVyIHdvcmtiZW5jaCBncmlkXG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4wNjUpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gIGNvbnN0IHN0ZXAgPSA0NDtcbiAgZm9yIChsZXQgeCA9IDA7IHggPCB3OyB4ICs9IHN0ZXApIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICBjdHgubGluZVRvKHgsIGgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuICBmb3IgKGxldCB5ID0gMDsgeSA8IGg7IHkgKz0gc3RlcCkge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgIGN0eC5saW5lVG8odywgeSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gQW5pbWF0ZWQgZm9yZW5zaWMgbGVucyByaW5ncyBvcmJpdGluZyBzbG93bHlcbiAgY29uc3QgY3ggPSB3ICogMC41O1xuICBjb25zdCBjeSA9IGggKiAwLjQ4O1xuICBjb25zdCBiYXNlUiA9IE1hdGgubWluKHcsIGgpICogMC4yODtcblxuICBjdHguc2F2ZSgpO1xuICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gIGN0eC5yb3RhdGUodGltZSAqIDAuMTQpO1xuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzNCwgMjExLCAyMzgsIDAuMTYpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gIGN0eC5zZXRMaW5lRGFzaChbMTgsIDEyXSk7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4LmFyYygwLCAwLCBiYXNlUiwgMCwgTWF0aC5QSSAqIDIpO1xuICBjdHguc3Ryb2tlKCk7XG4gIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgY3R4LnJvdGF0ZSgtdGltZSAqIDAuMjgpO1xuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDUsIDE1OCwgMTEsIDAuMTQpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgY3R4LnNldExpbmVEYXNoKFs4LCAxNl0pO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5hcmMoMCwgMCwgYmFzZVIgKiAxLjI4LCAwLCBNYXRoLlBJICogMik7XG4gIGN0eC5zdHJva2UoKTtcbiAgY3R4LnJlc3RvcmUoKTtcblxuICAvLyBIb3Jpem9udGFsIHNjYW4gbGluZSBzd2VlcFxuICBjb25zdCBzY2FuWSA9ICgodGltZSAqIDU1KSAlIChoICsgMTIwKSkgLSA2MDtcbiAgY29uc3Qgc2NhbkdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgc2NhblkgLSA0MCwgMCwgc2NhblkgKyA0KTtcbiAgc2NhbkdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMCknKTtcbiAgc2NhbkdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4xNCknKTtcbiAgY3R4LmZpbGxTdHlsZSA9IHNjYW5HcmFkO1xuICBjdHguZmlsbFJlY3QoMCwgc2NhblkgLSA0MCwgdywgNDQpO1xufVxuXG5mdW5jdGlvbiBlYXNlT3V0Q3ViaWModDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIDEgLSBNYXRoLnBvdygxIC0gdCwgMyk7XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEZvcmVuc2ljc0F1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDQVNFUywgQ09OQ0VQVF9QT1BVUFMsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9jYXNlcyc7XG5pbXBvcnQgeyBkcmF3VGl0bGVCYWNrZHJvcCwgRXZpZGVuY2VSZW5kZXJlciB9IGZyb20gJy4vc2NlbmVSZW5kZXJlcic7XG5pbXBvcnQgdHlwZSB7XG4gIENhc2VEYXRhLFxuICBDYXNlT3V0Y29tZSxcbiAgRm9yZW5zaWNUYWIsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBQaW5uZWRDbHVlLFxuICBTYXZlZFByb2dyZXNzLFxuICBTY3JlZW5Nb2RlLFxuICBWZXJkaWN0VHlwZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNUT1JBR0VfS0VZID0gJ3RydXRoX2xlbnNfcHJvZ3Jlc3NfdjEnO1xuY29uc3QgUVVPVEFfVEFSR0VUID0gNDtcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlZFByb2dyZXNzID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIHNoaWZ0c0NvbXBsZXRlZDogMCxcbiAgYmVzdFRydXN0OiAxMDAsXG4gIG11dGVkOiBmYWxzZSxcbn07XG5cbmZ1bmN0aW9uIHZlcmRpY3RMYWJlbCh2OiBWZXJkaWN0VHlwZSk6IHN0cmluZyB7XG4gIHN3aXRjaCAodikge1xuICAgIGNhc2UgJ2F1dGhlbnRpYyc6XG4gICAgICByZXR1cm4gJ1ZlcmlmaWVkIEF1dGhlbnRpYyc7XG4gICAgY2FzZSAnbWlzbGVhZGluZyc6XG4gICAgICByZXR1cm4gJ01pc2xlYWRpbmcgLyBPdXQgb2YgQ29udGV4dCc7XG4gICAgY2FzZSAnZmFicmljYXRlZCc6XG4gICAgICByZXR1cm4gJ0ZhYnJpY2F0ZWQgLyBTeW50aGV0aWMnO1xuICB9XG59XG5cbmNsYXNzIFRydXRoTGVuc0dhbWUge1xuICBwcml2YXRlIGF1ZGlvOiBGb3JlbnNpY3NBdWRpbztcbiAgcHJpdmF0ZSByZW5kZXJlcjogRXZpZGVuY2VSZW5kZXJlcjtcblxuICAvLyBQZXJzaXN0ZW50IHNhdmVcbiAgcHJpdmF0ZSBzYXZlZDogU2F2ZWRQcm9ncmVzcyA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG5cbiAgLy8gQ29yZSBzaW11bGF0aW9uIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBsYXN0UmFmTXMgPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSB0cnVzdCA9IDEwMDtcbiAgcHJpdmF0ZSBxdW90YSA9IDA7XG4gIHByaXZhdGUgY2FzZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBvdXRjb21lczogQ2FzZU91dGNvbWVbXSA9IFtdO1xuXG4gIC8vIFBlci1jYXNlIGludmVzdGlnYXRpb24gc3RhdGVcbiAgcHJpdmF0ZSBhY3RpdmVUYWI6IEZvcmVuc2ljVGFiID0gJ2RhdGUnO1xuICBwcml2YXRlIGRhdGVTY2FubmVkID0gZmFsc2U7XG4gIHByaXZhdGUgZGF0ZVBpbm5lZCA9IGZhbHNlO1xuICBwcml2YXRlIHVuY3JvcHBlZCA9IGZhbHNlO1xuICBwcml2YXRlIHVuY3JvcFBpbm5lZCA9IGZhbHNlO1xuICBwcml2YXRlIG1ldGFQaW5uZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjcm9wUHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIHNjYW5Qcm9ncmVzcyA9IC0xO1xuICBwcml2YXRlIGxvdXBlQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgcG9pbnRlck5vcm1YID0gMC41O1xuICBwcml2YXRlIHBvaW50ZXJOb3JtWSA9IDAuNTtcbiAgcHJpdmF0ZSBwb2ludGVySW5zaWRlID0gZmFsc2U7XG4gIHByaXZhdGUgaG92ZXJlZENsdWVJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGlubmVkVmlzdWFsQ2x1ZXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBwaW5uZWRDbHVlczogUGlubmVkQ2x1ZVtdID0gW107XG4gIHByaXZhdGUgY2hlY2tlZE91dGxldHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBzZWxlY3RlZFZlcmRpY3Q6IFZlcmRpY3RUeXBlIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gT25ib2FyZGluZyAmIGp1c3QtaW4tdGltZSBwb3B1cHNcbiAgcHJpdmF0ZSB0dXRvcmlhbEFjdGl2ZSA9IHRydWU7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDtcbiAgcHJpdmF0ZSBzZWVuQ29uY2VwdHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGJnQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBldkNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY2FudmFzU3RhZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlU2NyZWVuOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnYW1lU2hlbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdhbWVvdmVyU2NyZWVuOiBIVE1MRWxlbWVudDtcblxuICAvLyBIVURcbiAgcHJpdmF0ZSBodWRTaGlmdExhYmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUcnVzdFZhbHVlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUcnVzdEJhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUXVvdGFWYWx1ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgLy8gVHV0b3JpYWxcbiAgcHJpdmF0ZSB0dXRvcmlhbEJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxUZXh0OiBIVE1MRWxlbWVudDtcblxuICAvLyBFdmlkZW5jZSBoZWFkZXIvZm9vdGVyXG4gIHByaXZhdGUgZXZNZWRpYVR5cGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGV2U291cmNlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBldlRpbWVzdGFtcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXZIZWFkbGluZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXZDYXB0aW9uOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Ub2dnbGVMb3VwZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUXVpY2tVbmNyb3A6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIFRvb2wgcGFuZWxzXG4gIHByaXZhdGUgZGF0ZVJlc3VsdENhcmQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRhdGVTdGF0dXNCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGF0ZUZpcnN0U2VlbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGF0ZU9yaWdTb3VyY2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRhdGVPcmlnQ29udGV4dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGluRGF0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB1bmNyb3BSZXN1bHRDYXJkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB1bmNyb3BTdGF0dXNCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdW5jcm9wU3VtbWFyeVRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blBpblVuY3JvcDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBidG5QYW5lbExvdXBlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnNwZWN0Q2x1ZVByb2dyZXNzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtZXRhRGF0ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0YUNhbWVyYTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0YUdwczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0YUNyb3A6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1ldGFTb2Z0d2FyZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWV0YUF1ZGlvOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtZXRhTm90ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGluTWV0YTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBvdXRsZXRDb3VudGVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBvdXRsZXRMaXN0OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGNoa0NsdWVzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjaGtPdXRsZXRzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QdWJsaXNoOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHBpbmJvYXJkQ291bnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBpbmJvYXJkQ2hpcHM6IEhUTUxFbGVtZW50O1xuXG4gIC8vIE1vZGFsc1xuICBwcml2YXRlIGNvbmNlcHRNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdEJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRXaGF0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0VGlwOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIG91dGNvbWVNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3V0Y29tZVN0YW1wOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBvdXRjb21lVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG91dGNvbWVZb3VyVmVyZGljdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3V0Y29tZUFjdHVhbFZlcmRpY3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG91dGNvbWVUcnVzdERlbHRhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBvdXRjb21lRXhwbGFuYXRpb246IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG91dGNvbWVUYWtlYXdheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTmV4dENhc2U6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ2xvc3NhcnlMaXN0OiBIVE1MRWxlbWVudDtcblxuICAvLyBTdW1tYXJ5XG4gIHByaXZhdGUgc3VtbWFyeUJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlTdWJ0aXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtVHJ1c3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVF1b3RhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1TY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtQmVzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeUxvZzogSFRNTEVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBGb3JlbnNpY3NBdWRpbyhmYWxzZSk7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBFdmlkZW5jZVJlbmRlcmVyKCk7XG5cbiAgICB0aGlzLmJnQ2FudmFzID0gdGhpcy5lbDxIVE1MQ2FudmFzRWxlbWVudD4oJ2JnLWNhbnZhcycpO1xuICAgIHRoaXMuZXZDYW52YXMgPSB0aGlzLmVsPEhUTUxDYW52YXNFbGVtZW50PignZXZpZGVuY2UtY2FudmFzJyk7XG4gICAgdGhpcy5jYW52YXNTdGFnZSA9IHRoaXMuZWwoJ2NhbnZhcy1zdGFnZScpO1xuICAgIHRoaXMudGl0bGVTY3JlZW4gPSB0aGlzLmVsKCd0aXRsZS1zY3JlZW4nKTtcbiAgICB0aGlzLmdhbWVTaGVsbCA9IHRoaXMuZWwoJ2dhbWUtc2hlbGwnKTtcbiAgICB0aGlzLmdhbWVvdmVyU2NyZWVuID0gdGhpcy5lbCgnZ2FtZW92ZXItc2NyZWVuJyk7XG5cbiAgICB0aGlzLmh1ZFNoaWZ0TGFiZWwgPSB0aGlzLmVsKCdodWQtc2hpZnQtbGFiZWwnKTtcbiAgICB0aGlzLmh1ZFRydXN0VmFsdWUgPSB0aGlzLmVsKCdodWQtdHJ1c3QtdmFsdWUnKTtcbiAgICB0aGlzLmh1ZFRydXN0QmFyID0gdGhpcy5lbCgnaHVkLXRydXN0LWJhcicpO1xuICAgIHRoaXMuaHVkUXVvdGFWYWx1ZSA9IHRoaXMuZWwoJ2h1ZC1xdW90YS12YWx1ZScpO1xuICAgIHRoaXMuYnRuTXV0ZSA9IHRoaXMuZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbXV0ZScpO1xuXG4gICAgdGhpcy50dXRvcmlhbEJhbm5lciA9IHRoaXMuZWwoJ3R1dG9yaWFsLWJhbm5lcicpO1xuICAgIHRoaXMudHV0b3JpYWxUaXRsZSA9IHRoaXMuZWwoJ3R1dG9yaWFsLXRpdGxlJyk7XG4gICAgdGhpcy50dXRvcmlhbFRleHQgPSB0aGlzLmVsKCd0dXRvcmlhbC10ZXh0Jyk7XG5cbiAgICB0aGlzLmV2TWVkaWFUeXBlID0gdGhpcy5lbCgnZXYtbWVkaWEtdHlwZScpO1xuICAgIHRoaXMuZXZTb3VyY2UgPSB0aGlzLmVsKCdldi1zb3VyY2UnKTtcbiAgICB0aGlzLmV2VGltZXN0YW1wID0gdGhpcy5lbCgnZXYtdGltZXN0YW1wJyk7XG4gICAgdGhpcy5ldkhlYWRsaW5lID0gdGhpcy5lbCgnZXYtaGVhZGxpbmUnKTtcbiAgICB0aGlzLmV2Q2FwdGlvbiA9IHRoaXMuZWwoJ2V2LWNhcHRpb24nKTtcbiAgICB0aGlzLmJ0blRvZ2dsZUxvdXBlID0gdGhpcy5lbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi10b2dnbGUtbG91cGUnKTtcbiAgICB0aGlzLmJ0blF1aWNrVW5jcm9wID0gdGhpcy5lbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1xdWljay11bmNyb3AnKTtcblxuICAgIHRoaXMuZGF0ZVJlc3VsdENhcmQgPSB0aGlzLmVsKCdkYXRlLXJlc3VsdC1jYXJkJyk7XG4gICAgdGhpcy5kYXRlU3RhdHVzQmFkZ2UgPSB0aGlzLmVsKCdkYXRlLXN0YXR1cy1iYWRnZScpO1xuICAgIHRoaXMuZGF0ZUZpcnN0U2VlbiA9IHRoaXMuZWwoJ2RhdGUtZmlyc3Qtc2VlbicpO1xuICAgIHRoaXMuZGF0ZU9yaWdTb3VyY2UgPSB0aGlzLmVsKCdkYXRlLW9yaWctc291cmNlJyk7XG4gICAgdGhpcy5kYXRlT3JpZ0NvbnRleHQgPSB0aGlzLmVsKCdkYXRlLW9yaWctY29udGV4dCcpO1xuICAgIHRoaXMuYnRuUGluRGF0ZSA9IHRoaXMuZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcGluLWRhdGUnKTtcblxuICAgIHRoaXMudW5jcm9wUmVzdWx0Q2FyZCA9IHRoaXMuZWwoJ3VuY3JvcC1yZXN1bHQtY2FyZCcpO1xuICAgIHRoaXMudW5jcm9wU3RhdHVzQmFkZ2UgPSB0aGlzLmVsKCd1bmNyb3Atc3RhdHVzLWJhZGdlJyk7XG4gICAgdGhpcy51bmNyb3BTdW1tYXJ5VGV4dCA9IHRoaXMuZWwoJ3VuY3JvcC1zdW1tYXJ5LXRleHQnKTtcbiAgICB0aGlzLmJ0blBpblVuY3JvcCA9IHRoaXMuZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcGluLXVuY3JvcCcpO1xuXG4gICAgdGhpcy5idG5QYW5lbExvdXBlID0gdGhpcy5lbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1wYW5lbC1sb3VwZScpO1xuICAgIHRoaXMuaW5zcGVjdENsdWVQcm9ncmVzcyA9IHRoaXMuZWwoJ2luc3BlY3QtY2x1ZS1wcm9ncmVzcycpO1xuICAgIHRoaXMubWV0YURhdGUgPSB0aGlzLmVsKCdtZXRhLWRhdGUnKTtcbiAgICB0aGlzLm1ldGFDYW1lcmEgPSB0aGlzLmVsKCdtZXRhLWNhbWVyYScpO1xuICAgIHRoaXMubWV0YUdwcyA9IHRoaXMuZWwoJ21ldGEtZ3BzJyk7XG4gICAgdGhpcy5tZXRhQ3JvcCA9IHRoaXMuZWwoJ21ldGEtY3JvcCcpO1xuICAgIHRoaXMubWV0YVNvZnR3YXJlID0gdGhpcy5lbCgnbWV0YS1zb2Z0d2FyZScpO1xuICAgIHRoaXMubWV0YUF1ZGlvID0gdGhpcy5lbCgnbWV0YS1hdWRpbycpO1xuICAgIHRoaXMubWV0YU5vdGUgPSB0aGlzLmVsKCdtZXRhLW5vdGUnKTtcbiAgICB0aGlzLmJ0blBpbk1ldGEgPSB0aGlzLmVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXBpbi1tZXRhJyk7XG5cbiAgICB0aGlzLm91dGxldENvdW50ZXIgPSB0aGlzLmVsKCdvdXRsZXQtY291bnRlcicpO1xuICAgIHRoaXMub3V0bGV0TGlzdCA9IHRoaXMuZWwoJ291dGxldC1saXN0Jyk7XG5cbiAgICB0aGlzLmNoa0NsdWVzID0gdGhpcy5lbCgnY2hrLWNsdWVzJyk7XG4gICAgdGhpcy5jaGtPdXRsZXRzID0gdGhpcy5lbCgnY2hrLW91dGxldHMnKTtcbiAgICB0aGlzLmJ0blB1Ymxpc2ggPSB0aGlzLmVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXB1Ymxpc2gnKTtcblxuICAgIHRoaXMucGluYm9hcmRDb3VudCA9IHRoaXMuZWwoJ3BpbmJvYXJkLWNvdW50Jyk7XG4gICAgdGhpcy5waW5ib2FyZENoaXBzID0gdGhpcy5lbCgncGluYm9hcmQtY2hpcHMnKTtcblxuICAgIHRoaXMuY29uY2VwdE1vZGFsID0gdGhpcy5lbCgnY29uY2VwdC1tb2RhbCcpO1xuICAgIHRoaXMuY29uY2VwdEJhZGdlID0gdGhpcy5lbCgnY29uY2VwdC1iYWRnZScpO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlID0gdGhpcy5lbCgnY29uY2VwdC10aXRsZScpO1xuICAgIHRoaXMuY29uY2VwdFdoYXQgPSB0aGlzLmVsKCdjb25jZXB0LXdoYXQnKTtcbiAgICB0aGlzLmNvbmNlcHRUaXAgPSB0aGlzLmVsKCdjb25jZXB0LXRpcCcpO1xuXG4gICAgdGhpcy5vdXRjb21lTW9kYWwgPSB0aGlzLmVsKCdvdXRjb21lLW1vZGFsJyk7XG4gICAgdGhpcy5vdXRjb21lU3RhbXAgPSB0aGlzLmVsKCdvdXRjb21lLXN0YW1wJyk7XG4gICAgdGhpcy5vdXRjb21lVGl0bGUgPSB0aGlzLmVsKCdvdXRjb21lLXRpdGxlJyk7XG4gICAgdGhpcy5vdXRjb21lWW91clZlcmRpY3QgPSB0aGlzLmVsKCdvdXRjb21lLXlvdXItdmVyZGljdCcpO1xuICAgIHRoaXMub3V0Y29tZUFjdHVhbFZlcmRpY3QgPSB0aGlzLmVsKCdvdXRjb21lLWFjdHVhbC12ZXJkaWN0Jyk7XG4gICAgdGhpcy5vdXRjb21lVHJ1c3REZWx0YSA9IHRoaXMuZWwoJ291dGNvbWUtdHJ1c3QtZGVsdGEnKTtcbiAgICB0aGlzLm91dGNvbWVFeHBsYW5hdGlvbiA9IHRoaXMuZWwoJ291dGNvbWUtZXhwbGFuYXRpb24nKTtcbiAgICB0aGlzLm91dGNvbWVUYWtlYXdheSA9IHRoaXMuZWwoJ291dGNvbWUtdGFrZWF3YXknKTtcbiAgICB0aGlzLmJ0bk5leHRDYXNlID0gdGhpcy5lbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1uZXh0LWNhc2UnKTtcblxuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbCA9IHRoaXMuZWwoJ2dsb3NzYXJ5LW1vZGFsJyk7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QgPSB0aGlzLmVsKCdnbG9zc2FyeS1saXN0Jyk7XG5cbiAgICB0aGlzLnN1bW1hcnlCYWRnZSA9IHRoaXMuZWwoJ3N1bW1hcnktYmFkZ2UnKTtcbiAgICB0aGlzLnN1bW1hcnlUaXRsZSA9IHRoaXMuZWwoJ3N1bW1hcnktdGl0bGUnKTtcbiAgICB0aGlzLnN1bW1hcnlTdWJ0aXRsZSA9IHRoaXMuZWwoJ3N1bW1hcnktc3VidGl0bGUnKTtcbiAgICB0aGlzLnN1bVRydXN0ID0gdGhpcy5lbCgnc3VtLXRydXN0Jyk7XG4gICAgdGhpcy5zdW1RdW90YSA9IHRoaXMuZWwoJ3N1bS1xdW90YScpO1xuICAgIHRoaXMuc3VtU2NvcmUgPSB0aGlzLmVsKCdzdW0tc2NvcmUnKTtcbiAgICB0aGlzLnN1bUJlc3QgPSB0aGlzLmVsKCdzdW0tYmVzdCcpO1xuICAgIHRoaXMuc3VtbWFyeUxvZyA9IHRoaXMuZWwoJ3N1bW1hcnktbG9nJyk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLmJ1aWxkR2xvc3NhcnkoKTtcbiAgICB0aGlzLnJlc2l6ZUNhbnZhc2VzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHZvaWQgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuXG4gICAgdGhpcy5sYXN0UmFmTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHRzKSA9PiB0aGlzLmxvb3AodHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgZWw8VCBleHRlbmRzIEhUTUxFbGVtZW50ID0gSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpOiBUIHtcbiAgICBjb25zdCBub2RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgIGlmICghbm9kZSkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIHJlcXVpcmVkIERPTSBlbGVtZW50ICMke2lkfWApO1xuICAgIH1cbiAgICByZXR1cm4gbm9kZSBhcyBUO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXQgY3VycmVudENhc2UoKTogQ2FzZURhdGEge1xuICAgIHJldHVybiBDQVNFU1tNYXRoLm1pbih0aGlzLmNhc2VJbmRleCwgQ0FTRVMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgbG9hZGVkID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZWRQcm9ncmVzcz4+KFNUT1JBR0VfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgICAgaWYgKGxvYWRlZCAmJiB0eXBlb2YgbG9hZGVkID09PSAnb2JqZWN0Jykge1xuICAgICAgICB0aGlzLnNhdmVkID0ge1xuICAgICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLmJlc3RTY29yZSkgPyBOdW1iZXIobG9hZGVkLmJlc3RTY29yZSkgOiAwLFxuICAgICAgICAgIHNoaWZ0c0NvbXBsZXRlZDogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5zaGlmdHNDb21wbGV0ZWQpID8gTnVtYmVyKGxvYWRlZC5zaGlmdHNDb21wbGV0ZWQpIDogMCxcbiAgICAgICAgICBiZXN0VHJ1c3Q6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuYmVzdFRydXN0KSA/IE51bWJlcihsb2FkZWQuYmVzdFRydXN0KSA6IDEwMCxcbiAgICAgICAgICBtdXRlZDogQm9vbGVhbihsb2FkZWQubXV0ZWQpLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgdGhpcy5hdWRpby5zZXRNdXRlZCh0aGlzLnNhdmVkLm11dGVkKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgICAgdGhpcy51cGRhdGVUaXRsZVN0YXRzKCk7XG5cbiAgICAgIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAgICgpID0+ICh7XG4gICAgICAgICAgW1NUT1JBR0VfS0VZXToge1xuICAgICAgICAgICAgLi4udGhpcy5zYXZlZCxcbiAgICAgICAgICAgIGJlc3RTY29yZTogTWF0aC5tYXgodGhpcy5zYXZlZC5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0pLFxuICAgICAgICB7IGludGVydmFsTXM6IDE1MDAwIH0sXG4gICAgICApO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU2FmZSBmYWxsYmFjayB0byBkZWZhdWx0c1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVGl0bGVTdGF0cygpOiB2b2lkIHtcbiAgICBjb25zdCB3cmFwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3Qtc3RhdHMnKTtcbiAgICBjb25zdCBiZXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdC1zY29yZScpO1xuICAgIGNvbnN0IHNoaWZ0c0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXNoaWZ0cy1kb25lJyk7XG4gICAgaWYgKHdyYXAgJiYgYmVzdEVsICYmIHNoaWZ0c0VsICYmICh0aGlzLnNhdmVkLmJlc3RTY29yZSA+IDAgfHwgdGhpcy5zYXZlZC5zaGlmdHNDb21wbGV0ZWQgPiAwKSkge1xuICAgICAgd3JhcC5oaWRkZW4gPSBmYWxzZTtcbiAgICAgIGJlc3RFbC50ZXh0Q29udGVudCA9IGBCZXN0IFNjb3JlOiAke3RoaXMuc2F2ZWQuYmVzdFNjb3JlfWA7XG4gICAgICBzaGlmdHNFbC50ZXh0Q29udGVudCA9IGBTaGlmdHMgQ2xlYXJlZDogJHt0aGlzLnNhdmVkLnNoaWZ0c0NvbXBsZXRlZH1gO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGNvbmNlcHQgb2YgT2JqZWN0LnZhbHVlcyhDT05DRVBUX1BPUFVQUykpIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWl0ZW0nO1xuICAgICAgaXRlbS5pbm5lckhUTUwgPSBgPHN0cm9uZz4ke2NvbmNlcHQudGl0bGV9PC9zdHJvbmc+PHA+JHtjb25jZXB0LndoYXRJdElzfSAke2NvbmNlcHQucmVhbExpZmVUaXB9PC9wPmA7XG4gICAgICB0aGlzLmdsb3NzYXJ5TGlzdC5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMucmVzaXplQ2FudmFzZXMoKSk7XG4gICAgaWYgKHR5cGVvZiBSZXNpemVPYnNlcnZlciAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgIGNvbnN0IHJvID0gbmV3IFJlc2l6ZU9ic2VydmVyKCgpID0+IHRoaXMucmVzaXplQ2FudmFzZXMoKSk7XG4gICAgICByby5vYnNlcnZlKHRoaXMuY2FudmFzU3RhZ2UpO1xuICAgIH1cblxuICAgIC8vIFN0YXJ0ICYgUmVwbGF5IGJ1dHRvbnNcbiAgICB0aGlzLmVsKCdidG4tc3RhcnQtc2hpZnQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0U2hpZnQoKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsKCdidG4tcGxheS1hZ2FpbicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuc3RhcnRTaGlmdCgpO1xuICAgIH0pO1xuXG4gICAgLy8gSFVEIGJ1dHRvbnNcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2F2ZWQubXV0ZWQgPSBtdXRlZDtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHRoaXMuc2F2ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbCgnYnRuLWdsb3NzYXJ5JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BvcHVwJyk7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuaGlkZGVuID0gZmFsc2U7XG4gICAgfSk7XG4gICAgdGhpcy5lbCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuaGlkZGVuID0gdHJ1ZTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWwoJ2J0bi1za2lwLXR1dG9yaWFsJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVWkoKTtcbiAgICB9KTtcblxuICAgIC8vIFRvb2wgdGFic1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudGFiLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB0YWIgPSBidG4uZGF0YXNldC50YWIgYXMgRm9yZW5zaWNUYWI7XG4gICAgICAgIGlmICh0YWIpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgICAgdGhpcy5zZWxlY3RUYWIodGFiKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBRdWljayBjYW52YXMgY29udHJvbHNcbiAgICB0aGlzLmJ0blRvZ2dsZUxvdXBlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy50b2dnbGVMb3VwZSgpKTtcbiAgICB0aGlzLmJ0blBhbmVsTG91cGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnRvZ2dsZUxvdXBlKCkpO1xuICAgIHRoaXMuYnRuUXVpY2tVbmNyb3AuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNlbGVjdFRhYigndW5jcm9wJyk7XG4gICAgICB0aGlzLnJ1blVuY3JvcCgpO1xuICAgIH0pO1xuXG4gICAgLy8gRm9yZW5zaWMgYWN0aW9uc1xuICAgIHRoaXMuZWwoJ2J0bi1ydW4tZGF0ZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5ydW5EYXRlU2NhbigpKTtcbiAgICB0aGlzLmJ0blBpbkRhdGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnBpbkRhdGVGaW5kaW5nKCkpO1xuXG4gICAgdGhpcy5lbCgnYnRuLXJ1bi11bmNyb3AnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMucnVuVW5jcm9wKCkpO1xuICAgIHRoaXMuYnRuUGluVW5jcm9wLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5waW5VbmNyb3BGaW5kaW5nKCkpO1xuXG4gICAgdGhpcy5idG5QaW5NZXRhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5waW5NZXRhZGF0YUZpbmRpbmcoKSk7XG5cbiAgICAvLyBWZXJkaWN0IHNlbGVjdGlvblxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudmVyZGljdC1jYXJkJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHYgPSBidG4uZGF0YXNldC52ZXJkaWN0IGFzIFZlcmRpY3RUeXBlO1xuICAgICAgICBpZiAodikge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgICB0aGlzLnNlbGVjdFZlcmRpY3Qodik7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5QdWJsaXNoLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5wdWJsaXNoUmVwb3J0KCkpO1xuXG4gICAgLy8gTW9kYWxzXG4gICAgdGhpcy5lbCgnYnRuLWNvbmNlcHQtY2xvc2UnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuY29uY2VwdE1vZGFsLmhpZGRlbiA9IHRydWU7XG4gICAgfSk7XG4gICAgdGhpcy5idG5OZXh0Q2FzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMub3V0Y29tZU1vZGFsLmhpZGRlbiA9IHRydWU7XG4gICAgICB0aGlzLmFkdmFuY2VBZnRlck91dGNvbWUoKTtcbiAgICB9KTtcblxuICAgIC8vIEludGVyYWN0aXZlIEV2aWRlbmNlIENhbnZhcyBwb2ludGVyICYgdG91Y2ggZXZlbnRzIChMb3VwZSArIENsdWUgVGFnZ2luZylcbiAgICBjb25zdCB1cGRhdGVQb2ludGVyID0gKGV2OiBQb2ludGVyRXZlbnQpID0+IHtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLmV2Q2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHJlY3Qud2lkdGggPD0gMCB8fCByZWN0LmhlaWdodCA8PSAwKSByZXR1cm47XG4gICAgICB0aGlzLnBvaW50ZXJOb3JtWCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIChldi5jbGllbnRYIC0gcmVjdC5sZWZ0KSAvIHJlY3Qud2lkdGgpKTtcbiAgICAgIHRoaXMucG9pbnRlck5vcm1ZID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKGV2LmNsaWVudFkgLSByZWN0LnRvcCkgLyByZWN0LmhlaWdodCkpO1xuICAgICAgdGhpcy5wb2ludGVySW5zaWRlID0gdHJ1ZTtcbiAgICAgIGNvbnN0IGhpdCA9IHRoaXMucmVuZGVyZXIuaGl0VGVzdENsdWUoXG4gICAgICAgIHRoaXMucG9pbnRlck5vcm1YLFxuICAgICAgICB0aGlzLnBvaW50ZXJOb3JtWSxcbiAgICAgICAgdGhpcy5jdXJyZW50Q2FzZSxcbiAgICAgICAgdGhpcy5jcm9wUHJvZ3Jlc3MsXG4gICAgICApO1xuICAgICAgdGhpcy5ob3ZlcmVkQ2x1ZUlkID0gaGl0ID8gaGl0LmlkIDogbnVsbDtcbiAgICB9O1xuXG4gICAgdGhpcy5ldkNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChldikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHVwZGF0ZVBvaW50ZXIoZXYpO1xuICAgIH0pO1xuICAgIHRoaXMuZXZDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4ge1xuICAgICAgdGhpcy5wb2ludGVySW5zaWRlID0gZmFsc2U7XG4gICAgICB0aGlzLmhvdmVyZWRDbHVlSWQgPSBudWxsO1xuICAgIH0pO1xuICAgIHRoaXMuZXZDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZXYpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgdXBkYXRlUG9pbnRlcihldik7XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3RDbHVlKFxuICAgICAgICB0aGlzLnBvaW50ZXJOb3JtWCxcbiAgICAgICAgdGhpcy5wb2ludGVyTm9ybVksXG4gICAgICAgIHRoaXMuY3VycmVudENhc2UsXG4gICAgICAgIHRoaXMuY3JvcFByb2dyZXNzLFxuICAgICAgKTtcbiAgICAgIGlmIChoaXQpIHtcbiAgICAgICAgdGhpcy5waW5WaXN1YWxDbHVlKGhpdC5pZCk7XG4gICAgICB9IGVsc2UgaWYgKCF0aGlzLmxvdXBlQWN0aXZlICYmIGV2LnBvaW50ZXJUeXBlID09PSAndG91Y2gnKSB7XG4gICAgICAgIC8vIE9uIHRvdWNoIGRldmljZXMsIHRhcHBpbmcgb3BlbiBjYW52YXMgYWN0aXZhdGVzIGxvdXBlIHNtb290aGx5XG4gICAgICAgIHRoaXMudG9nZ2xlTG91cGUodHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldikgPT4ge1xuICAgICAgaWYgKGV2LmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKCF0aGlzLmNvbmNlcHRNb2RhbC5oaWRkZW4pIHRoaXMuY29uY2VwdE1vZGFsLmhpZGRlbiA9IHRydWU7XG4gICAgICAgIGlmICghdGhpcy5nbG9zc2FyeU1vZGFsLmhpZGRlbikgdGhpcy5nbG9zc2FyeU1vZGFsLmhpZGRlbiA9IHRydWU7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZXYua2V5ID09PSAnRW50ZXInIHx8IGV2LmtleSA9PT0gJyAnKSkge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgICB0aGlzLnN0YXJ0U2hpZnQoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmICghdGhpcy5jb25jZXB0TW9kYWwuaGlkZGVuICYmIGV2LmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICB0aGlzLmNvbmNlcHRNb2RhbC5oaWRkZW4gPSB0cnVlO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZXYua2V5ID09PSAnMScpIHRoaXMuc2VsZWN0VGFiKCdkYXRlJyk7XG4gICAgICBpZiAoZXYua2V5ID09PSAnMicpIHRoaXMuc2VsZWN0VGFiKCd1bmNyb3AnKTtcbiAgICAgIGlmIChldi5rZXkgPT09ICczJykgdGhpcy5zZWxlY3RUYWIoJ2luc3BlY3QnKTtcbiAgICAgIGlmIChldi5rZXkgPT09ICc0JykgdGhpcy5zZWxlY3RUYWIoJ291dGxldHMnKTtcbiAgICAgIGlmIChldi5rZXkgPT09ICc1JykgdGhpcy5zZWxlY3RUYWIoJ3JlcG9ydCcpO1xuICAgICAgaWYgKGV2LmtleS50b0xvd2VyQ2FzZSgpID09PSAnbCcpIHRoaXMudG9nZ2xlTG91cGUoKTtcbiAgICAgIGlmIChldi5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ20nKSB0aGlzLmJ0bk11dGUuY2xpY2soKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFNoaWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMudHJ1c3QgPSAxMDA7XG4gICAgdGhpcy5xdW90YSA9IDA7XG4gICAgdGhpcy5jYXNlSW5kZXggPSAwO1xuICAgIHRoaXMub3V0Y29tZXMgPSBbXTtcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuY2xlYXIoKTtcblxuICAgIHRoaXMudGl0bGVTY3JlZW4uaGlkZGVuID0gdHJ1ZTtcbiAgICB0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpO1xuICAgIHRoaXMuZ2FtZW92ZXJTY3JlZW4uaGlkZGVuID0gdHJ1ZTtcbiAgICB0aGlzLmdhbWVTaGVsbC5oaWRkZW4gPSBmYWxzZTtcblxuICAgIHRoaXMubG9hZENhc2UoMCk7XG4gICAgdGhpcy5yZXNpemVDYW52YXNlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkQ2FzZShpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jYXNlSW5kZXggPSBpbmRleDtcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZTtcblxuICAgIHRoaXMuYWN0aXZlVGFiID0gJ2RhdGUnO1xuICAgIHRoaXMuZGF0ZVNjYW5uZWQgPSBmYWxzZTtcbiAgICB0aGlzLmRhdGVQaW5uZWQgPSBmYWxzZTtcbiAgICB0aGlzLnVuY3JvcHBlZCA9IGZhbHNlO1xuICAgIHRoaXMudW5jcm9wUGlubmVkID0gZmFsc2U7XG4gICAgdGhpcy5tZXRhUGlubmVkID0gZmFsc2U7XG4gICAgdGhpcy5jcm9wUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuc2NhblByb2dyZXNzID0gLTE7XG4gICAgdGhpcy5sb3VwZUFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuaG92ZXJlZENsdWVJZCA9IG51bGw7XG4gICAgdGhpcy5waW5uZWRWaXN1YWxDbHVlcy5jbGVhcigpO1xuICAgIHRoaXMucGlubmVkQ2x1ZXMgPSBbXTtcbiAgICB0aGlzLmNoZWNrZWRPdXRsZXRzLmNsZWFyKCk7XG4gICAgdGhpcy5zZWxlY3RlZFZlcmRpY3QgPSBudWxsO1xuXG4gICAgLy8gUG9wdWxhdGUgRXZpZGVuY2UgVmlld2VyIGhlYWRlci9mb290ZXJcbiAgICB0aGlzLmV2TWVkaWFUeXBlLnRleHRDb250ZW50ID0gYy5tZWRpYVR5cGU7XG4gICAgdGhpcy5ldlNvdXJjZS50ZXh0Q29udGVudCA9IGMuY2xhaW1lZFNvdXJjZTtcbiAgICB0aGlzLmV2VGltZXN0YW1wLnRleHRDb250ZW50ID0gYy5jbGFpbWVkVGltZXN0YW1wO1xuICAgIHRoaXMuZXZIZWFkbGluZS50ZXh0Q29udGVudCA9IGMuY2xhaW1lZEhlYWRsaW5lO1xuICAgIHRoaXMuZXZDYXB0aW9uLnRleHRDb250ZW50ID0gYy5jbGFpbWVkQ2FwdGlvbjtcblxuICAgIC8vIFJlc2V0IERhdGUgdGFiXG4gICAgdGhpcy5kYXRlUmVzdWx0Q2FyZC5oaWRkZW4gPSB0cnVlO1xuICAgIHRoaXMuYnRuUGluRGF0ZS5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuUGluRGF0ZS50ZXh0Q29udGVudCA9ICdcdUQ4M0RcdURDQ0MgUGluIERhdGUgRmluZGluZyB0byBFdmlkZW5jZSBCb2FyZCc7XG5cbiAgICAvLyBSZXNldCBVbmNyb3AgdGFiXG4gICAgdGhpcy51bmNyb3BSZXN1bHRDYXJkLmhpZGRlbiA9IHRydWU7XG4gICAgdGhpcy5idG5QaW5VbmNyb3AuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLmJ0blBpblVuY3JvcC50ZXh0Q29udGVudCA9ICdcdUQ4M0RcdURDQ0MgUGluIEZyYW1lIENvbnRleHQgdG8gRXZpZGVuY2UgQm9hcmQnO1xuXG4gICAgLy8gUG9wdWxhdGUgTWV0YWRhdGEgJiBTeW5jIHRhYlxuICAgIHRoaXMubWV0YURhdGUudGV4dENvbnRlbnQgPSBjLm1ldGFkYXRhLmNhcHR1cmVEYXRlO1xuICAgIHRoaXMubWV0YUNhbWVyYS50ZXh0Q29udGVudCA9IGMubWV0YWRhdGEuY2FtZXJhRGV2aWNlO1xuICAgIHRoaXMubWV0YUdwcy50ZXh0Q29udGVudCA9IGMubWV0YWRhdGEuZ3BzTG9jYXRpb247XG4gICAgdGhpcy5tZXRhQ3JvcC50ZXh0Q29udGVudCA9IGMubWV0YWRhdGEuY3JvcFN0YXR1cztcbiAgICB0aGlzLm1ldGFTb2Z0d2FyZS50ZXh0Q29udGVudCA9IGMubWV0YWRhdGEuc29mdHdhcmVUYWc7XG4gICAgdGhpcy5tZXRhQXVkaW8udGV4dENvbnRlbnQgPSBjLm1ldGFkYXRhLmF1ZGlvU3luY1N0YXR1cztcbiAgICB0aGlzLm1ldGFOb3RlLnRleHRDb250ZW50ID0gYy5tZXRhZGF0YS5zdXNwaWNpb3VzUmVhc29uO1xuICAgIHRoaXMubWV0YU5vdGUuY2xhc3NOYW1lID0gYy5tZXRhZGF0YS5pc1N1c3BpY2lvdXMgPyAnbWV0YS1ub3RlIGFsZXJ0JyA6ICdtZXRhLW5vdGUnO1xuICAgIHRoaXMuYnRuUGluTWV0YS5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuUGluTWV0YS50ZXh0Q29udGVudCA9ICdcdUQ4M0RcdURDQ0MgUGluIE1ldGFkYXRhIEZpbmRpbmcnO1xuXG4gICAgLy8gUG9wdWxhdGUgT3V0bGV0cyB0YWJcbiAgICB0aGlzLnJlbmRlck91dGxldENhcmRzKCk7XG5cbiAgICAvLyBSZXNldCBWZXJkaWN0IGNhcmRzXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy52ZXJkaWN0LWNhcmQnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdzZWxlY3RlZCcpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuUHVibGlzaC5kaXNhYmxlZCA9IHRydWU7XG5cbiAgICB0aGlzLnNlbGVjdFRhYignZGF0ZScsIHRydWUpO1xuICAgIHRoaXMudXBkYXRlTG91cGVCdXR0b25zKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnVwZGF0ZVBpbmJvYXJkKCk7XG4gICAgdGhpcy51cGRhdGVSZXBvcnRDaGVja2xpc3QoKTtcbiAgICB0aGlzLnVwZGF0ZUluc3BlY3RQcm9ncmVzcygpO1xuICAgIHRoaXMudXBkYXRlVHV0b3JpYWxVaSgpO1xuXG4gICAgLy8gU2hvdyBjYXNlLXNwZWNpZmljIGp1c3QtaW4tdGltZSBjb25jZXB0IGludHJvIGlmIGFwcGxpY2FibGVcbiAgICBpZiAoYy5pbnRyb0NvbmNlcHRJZCkge1xuICAgICAgdGhpcy5tYXliZVNob3dDb25jZXB0KGMuaW50cm9Db25jZXB0SWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0VGFiKHRhYjogRm9yZW5zaWNUYWIsIHNpbGVudCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVUYWIgPSB0YWI7XG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50YWItYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYnRuLmRhdGFzZXQudGFiID09PSB0YWIpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcudGFiLXBhbmVsJykuZm9yRWFjaCgocGFuZWwpID0+IHtcbiAgICAgIHBhbmVsLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHBhbmVsLmlkID09PSBgcGFuZWwtJHt0YWJ9YCk7XG4gICAgfSk7XG5cbiAgICBpZiAoIXNpbGVudCkge1xuICAgICAgaWYgKHRhYiA9PT0gJ2RhdGUnKSB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ2RhdGVfY2hlY2snKTtcbiAgICAgIGlmICh0YWIgPT09ICd1bmNyb3AnKSB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ3VuY3JvcCcpO1xuICAgICAgaWYgKHRhYiA9PT0gJ2luc3BlY3QnKSB7XG4gICAgICAgIHRoaXMubWF5YmVTaG93Q29uY2VwdCh0aGlzLmN1cnJlbnRDYXNlLm1lZGlhVHlwZSA9PT0gJ1ZJREVPIENMSVAnID8gJ21ldGFkYXRhJyA6ICdsb3VwZScpO1xuICAgICAgfVxuICAgICAgaWYgKHRhYiA9PT0gJ291dGxldHMnKSB0aGlzLm1heWJlU2hvd0NvbmNlcHQoJ291dGxldHMnKTtcbiAgICB9XG5cbiAgICAvLyBBZHZhbmNlIHR1dG9yaWFsIGlmIHBsYXllciBvcGVuZWQgaW5zcGVjdCBvbiBzdGVwIDJcbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLmNhc2VJbmRleCA9PT0gMCkge1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAyICYmIHRhYiA9PT0gJ2luc3BlY3QnKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlTG91cGUodHJ1ZSk7XG4gICAgICB9XG4gICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVWkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG1heWJlU2hvd0NvbmNlcHQoY29uY2VwdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWVuQ29uY2VwdHMuaGFzKGNvbmNlcHRJZCkpIHJldHVybjtcbiAgICBjb25zdCBjb25jZXB0ID0gQ09OQ0VQVF9QT1BVUFNbY29uY2VwdElkXTtcbiAgICBpZiAoIWNvbmNlcHQpIHJldHVybjtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoY29uY2VwdElkKTtcblxuICAgIHRoaXMuY29uY2VwdEJhZGdlLnRleHRDb250ZW50ID0gY29uY2VwdC5iYWRnZTtcbiAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGNvbmNlcHQudGl0bGU7XG4gICAgdGhpcy5jb25jZXB0V2hhdC50ZXh0Q29udGVudCA9IGNvbmNlcHQud2hhdEl0SXM7XG4gICAgdGhpcy5jb25jZXB0VGlwLnRleHRDb250ZW50ID0gY29uY2VwdC5yZWFsTGlmZVRpcDtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5oaWRkZW4gPSBmYWxzZTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BvcHVwJyk7XG4gIH1cblxuICBwcml2YXRlIHJ1bkRhdGVTY2FuKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2NhbicpO1xuICAgIHRoaXMuZGF0ZVNjYW5uZWQgPSB0cnVlO1xuICAgIHRoaXMuc2NhblByb2dyZXNzID0gMDtcblxuICAgIGNvbnN0IHJpID0gdGhpcy5jdXJyZW50Q2FzZS5yZXZlcnNlSW1hZ2U7XG4gICAgdGhpcy5kYXRlUmVzdWx0Q2FyZC5oaWRkZW4gPSBmYWxzZTtcbiAgICB0aGlzLmRhdGVGaXJzdFNlZW4udGV4dENvbnRlbnQgPSByaS5maXJzdFNlZW5EYXRlO1xuICAgIHRoaXMuZGF0ZU9yaWdTb3VyY2UudGV4dENvbnRlbnQgPSByaS5vcmlnaW5hbFNvdXJjZTtcbiAgICB0aGlzLmRhdGVPcmlnQ29udGV4dC50ZXh0Q29udGVudCA9IHJpLm9yaWdpbmFsQ29udGV4dDtcblxuICAgIGlmIChyaS5mb3VuZEVhcmxpZXIpIHtcbiAgICAgIHRoaXMuZGF0ZVN0YXR1c0JhZGdlLnRleHRDb250ZW50ID0gYEVBUkxJRVIgTUFUQ0ggKCR7cmkuc2ltaWxhcml0eVBjdH0lIFNJTUlMQVIpYDtcbiAgICAgIHRoaXMuZGF0ZVN0YXR1c0JhZGdlLmNsYXNzTmFtZSA9ICdyZXN1bHQtc3RhdHVzIGRhbmdlcic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZGF0ZVN0YXR1c0JhZGdlLnRleHRDb250ZW50ID0gJ05PIEVBUkxJRVIgQVJDSElWRSBNQVRDSCc7XG4gICAgICB0aGlzLmRhdGVTdGF0dXNCYWRnZS5jbGFzc05hbWUgPSAncmVzdWx0LXN0YXR1cyBnb29kJztcbiAgICB9XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLmNhc2VJbmRleCA9PT0gMCAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgdGhpcy51cGRhdGVUdXRvcmlhbFVpKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwaW5EYXRlRmluZGluZygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kYXRlUGlubmVkKSByZXR1cm47XG4gICAgdGhpcy5kYXRlUGlubmVkID0gdHJ1ZTtcbiAgICB0aGlzLmJ0blBpbkRhdGUuZGlzYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMuYnRuUGluRGF0ZS50ZXh0Q29udGVudCA9ICdcdTI3MTMgUGlubmVkIHRvIEV2aWRlbmNlIEJvYXJkJztcbiAgICB0aGlzLmFkZFBpbm5lZENsdWUoe1xuICAgICAgaWQ6IGBkYXRlXyR7dGhpcy5jdXJyZW50Q2FzZS5pZH1gLFxuICAgICAgc291cmNlOiAnZGF0ZScsXG4gICAgICBsYWJlbDogdGhpcy5jdXJyZW50Q2FzZS5yZXZlcnNlSW1hZ2UucGluTGFiZWwsXG4gICAgICBkZXRhaWw6IHRoaXMuY3VycmVudENhc2UucmV2ZXJzZUltYWdlLm9yaWdpbmFsQ29udGV4dCxcbiAgICB9KTtcblxuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMuY2FzZUluZGV4ID09PSAwICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAxKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVWkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJ1blVuY3JvcCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VuY3JvcCcpO1xuICAgIHRoaXMudW5jcm9wcGVkID0gdHJ1ZTtcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZTtcblxuICAgIHRoaXMudW5jcm9wUmVzdWx0Q2FyZC5oaWRkZW4gPSBmYWxzZTtcbiAgICB0aGlzLnVuY3JvcFN1bW1hcnlUZXh0LnRleHRDb250ZW50ID0gYy51bmNyb3BTdW1tYXJ5O1xuICAgIGlmIChjLmhhc0RlY2VwdGl2ZUNyb3ApIHtcbiAgICAgIHRoaXMudW5jcm9wU3RhdHVzQmFkZ2UudGV4dENvbnRlbnQgPSAnREVDRVBUSVZFIENST1AgRVhQT1NFRCc7XG4gICAgICB0aGlzLnVuY3JvcFN0YXR1c0JhZGdlLmNsYXNzTmFtZSA9ICdyZXN1bHQtc3RhdHVzIHdhcm4nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnVuY3JvcFN0YXR1c0JhZGdlLnRleHRDb250ZW50ID0gJ0ZVTEwgRlJBTUUgQ0hFQ0tFRCc7XG4gICAgICB0aGlzLnVuY3JvcFN0YXR1c0JhZGdlLmNsYXNzTmFtZSA9ICdyZXN1bHQtc3RhdHVzJztcbiAgICB9XG4gICAgdGhpcy5idG5RdWlja1VuY3JvcC50ZXh0Q29udGVudCA9ICdcdTI5MjIgRnJhbWUgV2lkZW5lZCc7XG4gICAgdGhpcy5idG5RdWlja1VuY3JvcC5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICB0aGlzLnVwZGF0ZUluc3BlY3RQcm9ncmVzcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBwaW5VbmNyb3BGaW5kaW5nKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVuY3JvcFBpbm5lZCkgcmV0dXJuO1xuICAgIHRoaXMudW5jcm9wUGlubmVkID0gdHJ1ZTtcbiAgICB0aGlzLmJ0blBpblVuY3JvcC5kaXNhYmxlZCA9IHRydWU7XG4gICAgdGhpcy5idG5QaW5VbmNyb3AudGV4dENvbnRlbnQgPSAnXHUyNzEzIFBpbm5lZCB0byBFdmlkZW5jZSBCb2FyZCc7XG4gICAgdGhpcy5hZGRQaW5uZWRDbHVlKHtcbiAgICAgIGlkOiBgdW5jcm9wXyR7dGhpcy5jdXJyZW50Q2FzZS5pZH1gLFxuICAgICAgc291cmNlOiAndW5jcm9wJyxcbiAgICAgIGxhYmVsOiB0aGlzLmN1cnJlbnRDYXNlLnVuY3JvcFBpbkxhYmVsLFxuICAgICAgZGV0YWlsOiB0aGlzLmN1cnJlbnRDYXNlLnVuY3JvcFN1bW1hcnksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZUxvdXBlKGZvcmNlU3RhdGU/OiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dCA9IGZvcmNlU3RhdGUgIT09IHVuZGVmaW5lZCA/IGZvcmNlU3RhdGUgOiAhdGhpcy5sb3VwZUFjdGl2ZTtcbiAgICBpZiAobmV4dCAhPT0gdGhpcy5sb3VwZUFjdGl2ZSkge1xuICAgICAgdGhpcy5sb3VwZUFjdGl2ZSA9IG5leHQ7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2xvdXBlJyk7XG4gICAgICB0aGlzLnVwZGF0ZUxvdXBlQnV0dG9ucygpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTG91cGVCdXR0b25zKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuVG9nZ2xlTG91cGUudGV4dENvbnRlbnQgPSB0aGlzLmxvdXBlQWN0aXZlID8gJ1x1RDgzRFx1REQwRCBMb3VwZTogT04nIDogJ1x1RDgzRFx1REQwRCBMb3VwZTogT0ZGJztcbiAgICB0aGlzLmJ0blRvZ2dsZUxvdXBlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMubG91cGVBY3RpdmUpO1xuICAgIHRoaXMuYnRuUGFuZWxMb3VwZS50ZXh0Q29udGVudCA9IHRoaXMubG91cGVBY3RpdmVcbiAgICAgID8gJ0RFQUNUSVZBVEUgWk9PTSBMT1VQRSdcbiAgICAgIDogJ0FDVElWQVRFIDIuNFx1MDBENyBaT09NIExPVVBFJztcbiAgICB0aGlzLmJ0blF1aWNrVW5jcm9wLnRleHRDb250ZW50ID0gdGhpcy51bmNyb3BwZWQgPyAnXHUyOTIyIEZyYW1lIFdpZGVuZWQnIDogJ1x1MjkyMiBXaWRlbiBGcmFtZSc7XG4gICAgdGhpcy5idG5RdWlja1VuY3JvcC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLnVuY3JvcHBlZCk7XG4gIH1cblxuICBwcml2YXRlIHBpblZpc3VhbENsdWUoY2x1ZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waW5uZWRWaXN1YWxDbHVlcy5oYXMoY2x1ZUlkKSkgcmV0dXJuO1xuICAgIGNvbnN0IGNsdWUgPSB0aGlzLmN1cnJlbnRDYXNlLnZpc3VhbENsdWVzLmZpbmQoKGNsKSA9PiBjbC5pZCA9PT0gY2x1ZUlkKTtcbiAgICBpZiAoIWNsdWUpIHJldHVybjtcblxuICAgIHRoaXMucGlubmVkVmlzdWFsQ2x1ZXMuYWRkKGNsdWVJZCk7XG4gICAgdGhpcy5hZGRQaW5uZWRDbHVlKHtcbiAgICAgIGlkOiBjbHVlLmlkLFxuICAgICAgc291cmNlOiAnbG91cGUnLFxuICAgICAgbGFiZWw6IGNsdWUubGFiZWwsXG4gICAgICBkZXRhaWw6IGNsdWUuZGVzY3JpcHRpb24sXG4gICAgfSk7XG4gICAgdGhpcy51cGRhdGVJbnNwZWN0UHJvZ3Jlc3MoKTtcblxuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMuY2FzZUluZGV4ID09PSAwICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAyKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVWkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBpbk1ldGFkYXRhRmluZGluZygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tZXRhUGlubmVkKSByZXR1cm47XG4gICAgdGhpcy5tZXRhUGlubmVkID0gdHJ1ZTtcbiAgICB0aGlzLmJ0blBpbk1ldGEuZGlzYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMuYnRuUGluTWV0YS50ZXh0Q29udGVudCA9ICdcdTI3MTMgTWV0YWRhdGEgUGlubmVkJztcbiAgICB0aGlzLmFkZFBpbm5lZENsdWUoe1xuICAgICAgaWQ6IGBtZXRhXyR7dGhpcy5jdXJyZW50Q2FzZS5pZH1gLFxuICAgICAgc291cmNlOiAnbWV0YWRhdGEnLFxuICAgICAgbGFiZWw6IHRoaXMuY3VycmVudENhc2UubWV0YWRhdGEuaXNTdXNwaWNpb3VzXG4gICAgICAgID8gJ1N1c3BpY2lvdXMgRVhJRiAvIFN5bmMgTWV0YWRhdGEnXG4gICAgICAgIDogJ0NvbnNpc3RlbnQgRVhJRiBNZXRhZGF0YScsXG4gICAgICBkZXRhaWw6IHRoaXMuY3VycmVudENhc2UubWV0YWRhdGEuc3VzcGljaW91c1JlYXNvbixcbiAgICB9KTtcblxuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMuY2FzZUluZGV4ID09PSAwICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAyKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVWkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck91dGxldENhcmRzKCk6IHZvaWQge1xuICAgIHRoaXMub3V0bGV0TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZTtcblxuICAgIGZvciAoY29uc3Qgb3V0bGV0IG9mIGMub3V0bGV0cykge1xuICAgICAgY29uc3QgY2hlY2tlZCA9IHRoaXMuY2hlY2tlZE91dGxldHMuaGFzKG91dGxldC5pZCk7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdvdXRsZXQtY2FyZCc7XG5cbiAgICAgIGNvbnN0IHRvcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdG9wLmNsYXNzTmFtZSA9ICdvdXRsZXQtdG9wJztcbiAgICAgIHRvcC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm91dGxldC1uYW1lXCI+JHtvdXRsZXQub3V0bGV0TmFtZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwib3V0bGV0LXRhZ1wiPiR7b3V0bGV0LnRhZ2xpbmV9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdidG4tY2hlY2stb3V0bGV0JztcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGNoZWNrZWQgPyAnXHUyNzEzIENIRUNLRUQnIDogJ0NIRUNLIFdJUkUnO1xuICAgICAgYnRuLmRpc2FibGVkID0gY2hlY2tlZDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2hlY2tPdXRsZXQob3V0bGV0LmlkKSk7XG4gICAgICB0b3AuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQodG9wKTtcblxuICAgICAgaWYgKGNoZWNrZWQpIHtcbiAgICAgICAgY29uc3QgYm9keSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBib2R5LmNsYXNzTmFtZSA9ICdvdXRsZXQtcmVwb3J0LWJvZHknO1xuICAgICAgICBjb25zdCBzdGFuY2VUZXh0ID1cbiAgICAgICAgICBvdXRsZXQuc3RhbmNlID09PSAnY29ycm9ib3JhdGVzJyA/ICdDT1JST0JPUkFURVMgQ0xBSU0nIDogJ0NPTlRSQURJQ1RTIENMQUlNJztcbiAgICAgICAgYm9keS5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFuY2UtcGlsbCAke291dGxldC5zdGFuY2V9XCI+JHtzdGFuY2VUZXh0fTwvc3Bhbj5cbiAgICAgICAgICA8ZGl2PjxzdHJvbmc+JHtvdXRsZXQuaGVhZGxpbmV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdj4ke291dGxldC5zdW1tYXJ5fTwvZGl2PlxuICAgICAgICBgO1xuICAgICAgICBjYXJkLmFwcGVuZENoaWxkKGJvZHkpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLm91dGxldExpc3QuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuXG4gICAgY29uc3QgY291bnQgPSB0aGlzLmNoZWNrZWRPdXRsZXRzLnNpemU7XG4gICAgdGhpcy5vdXRsZXRDb3VudGVyLnRleHRDb250ZW50ID1cbiAgICAgIGNvdW50ID49IDJcbiAgICAgICAgPyBgXHUyNzEzIE91dGxldHMgVmVyaWZpZWQ6ICR7Y291bnR9IC8gMiAoUmVhZHkgdG8gUHVibGlzaCEpYFxuICAgICAgICA6IGBPdXRsZXRzIFZlcmlmaWVkOiAke2NvdW50fSAvIDIgUmVxdWlyZWRgO1xuICAgIHRoaXMub3V0bGV0Q291bnRlci5jbGFzc0xpc3QudG9nZ2xlKCdyZWFkeScsIGNvdW50ID49IDIpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja091dGxldChvdXRsZXRJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY2hlY2tlZE91dGxldHMuaGFzKG91dGxldElkKSkgcmV0dXJuO1xuICAgIHRoaXMuY2hlY2tlZE91dGxldHMuYWRkKG91dGxldElkKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ291dGxldCcpO1xuICAgIHRoaXMucmVuZGVyT3V0bGV0Q2FyZHMoKTtcbiAgICB0aGlzLnVwZGF0ZVJlcG9ydENoZWNrbGlzdCgpO1xuXG4gICAgaWYgKFxuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSAmJlxuICAgICAgdGhpcy5jYXNlSW5kZXggPT09IDAgJiZcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID09PSAzICYmXG4gICAgICB0aGlzLmNoZWNrZWRPdXRsZXRzLnNpemUgPj0gMlxuICAgICkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSA0O1xuICAgICAgdGhpcy51cGRhdGVUdXRvcmlhbFVpKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZGRQaW5uZWRDbHVlKGNsdWU6IFBpbm5lZENsdWUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waW5uZWRDbHVlcy5zb21lKChjKSA9PiBjLmlkID09PSBjbHVlLmlkKSkgcmV0dXJuO1xuICAgIHRoaXMucGlubmVkQ2x1ZXMucHVzaChjbHVlKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BpbicpO1xuICAgIHRoaXMudXBkYXRlUGluYm9hcmQoKTtcbiAgICB0aGlzLnVwZGF0ZVJlcG9ydENoZWNrbGlzdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQaW5ib2FyZCgpOiB2b2lkIHtcbiAgICB0aGlzLnBpbmJvYXJkQ291bnQudGV4dENvbnRlbnQgPSBgJHt0aGlzLnBpbm5lZENsdWVzLmxlbmd0aH0gJHtcbiAgICAgIHRoaXMucGlubmVkQ2x1ZXMubGVuZ3RoID09PSAxID8gJ0NsdWUnIDogJ0NsdWVzJ1xuICAgIH1gO1xuICAgIHRoaXMucGluYm9hcmRDaGlwcy5pbm5lckhUTUwgPSAnJztcbiAgICBpZiAodGhpcy5waW5uZWRDbHVlcy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMucGluYm9hcmRDaGlwcy5pbm5lckhUTUwgPVxuICAgICAgICAnPHNwYW4gY2xhc3M9XCJwaW5ib2FyZC1lbXB0eVwiPk5vIGNsdWVzIHBpbm5lZCB5ZXRcdTIwMTRydW4gYSBmb3JlbnNpYyB0b29sITwvc3Bhbj4nO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGNsdWUgb2YgdGhpcy5waW5uZWRDbHVlcykge1xuICAgICAgY29uc3QgY2hpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGNoaXAuY2xhc3NOYW1lID0gJ3Bpbm5lZC1jaGlwJztcbiAgICAgIGNoaXAudGl0bGUgPSBjbHVlLmRldGFpbDtcbiAgICAgIGNoaXAudGV4dENvbnRlbnQgPSBgXHUyNzEzICR7Y2x1ZS5sYWJlbH1gO1xuICAgICAgdGhpcy5waW5ib2FyZENoaXBzLmFwcGVuZENoaWxkKGNoaXApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSW5zcGVjdFByb2dyZXNzKCk6IHZvaWQge1xuICAgIGNvbnN0IHZpc2libGVDbHVlcyA9IHRoaXMuY3VycmVudENhc2UudmlzdWFsQ2x1ZXMuZmlsdGVyKFxuICAgICAgKGNsKSA9PiAhY2wucmVxdWlyZXNVbmNyb3AgfHwgdGhpcy51bmNyb3BwZWQsXG4gICAgKTtcbiAgICBjb25zdCB0b3RhbCA9IHRoaXMuY3VycmVudENhc2UudmlzdWFsQ2x1ZXMubGVuZ3RoO1xuICAgIGNvbnN0IGZvdW5kID0gdGhpcy5waW5uZWRWaXN1YWxDbHVlcy5zaXplO1xuICAgIGlmICh2aXNpYmxlQ2x1ZXMubGVuZ3RoIDwgdG90YWwpIHtcbiAgICAgIHRoaXMuaW5zcGVjdENsdWVQcm9ncmVzcy50ZXh0Q29udGVudCA9IGBWaXN1YWwgQ2x1ZXMgVGFnZ2VkOiAke2ZvdW5kfSAvICR7dG90YWx9IChXaWRlbiBGcmFtZSB0byByZXZlYWwgbW9yZSEpYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5pbnNwZWN0Q2x1ZVByb2dyZXNzLnRleHRDb250ZW50ID0gYFZpc3VhbCBDbHVlcyBUYWdnZWQ6ICR7Zm91bmR9IC8gJHt0b3RhbH1gO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUmVwb3J0Q2hlY2tsaXN0KCk6IHZvaWQge1xuICAgIGNvbnN0IGNsdWVzT2sgPSB0aGlzLnBpbm5lZENsdWVzLmxlbmd0aCA+PSAxO1xuICAgIGNvbnN0IG91dGxldHNPayA9IHRoaXMuY2hlY2tlZE91dGxldHMuc2l6ZSA+PSAyO1xuICAgIHRoaXMuY2hrQ2x1ZXMudGV4dENvbnRlbnQgPSBgQ2x1ZXMgUGlubmVkOiAke3RoaXMucGlubmVkQ2x1ZXMubGVuZ3RofWA7XG4gICAgdGhpcy5jaGtDbHVlcy5jbGFzc0xpc3QudG9nZ2xlKCdvaycsIGNsdWVzT2spO1xuICAgIHRoaXMuY2hrT3V0bGV0cy50ZXh0Q29udGVudCA9IGBPdXRsZXRzOiAke3RoaXMuY2hlY2tlZE91dGxldHMuc2l6ZX0vMmA7XG4gICAgdGhpcy5jaGtPdXRsZXRzLmNsYXNzTGlzdC50b2dnbGUoJ29rJywgb3V0bGV0c09rKTtcbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0VmVyZGljdCh2ZXJkaWN0OiBWZXJkaWN0VHlwZSk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRWZXJkaWN0ID0gdmVyZGljdDtcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnZlcmRpY3QtY2FyZCcpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgYnRuLmRhdGFzZXQudmVyZGljdCA9PT0gdmVyZGljdCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5QdWJsaXNoLmRpc2FibGVkID0gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIHB1Ymxpc2hSZXBvcnQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNlbGVjdGVkVmVyZGljdCkgcmV0dXJuO1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIGNvbnN0IGlzQ29ycmVjdCA9IHRoaXMuc2VsZWN0ZWRWZXJkaWN0ID09PSBjLmNvcnJlY3RWZXJkaWN0O1xuICAgIGNvbnN0IHdhc0Z1bGx5VmVyaWZpZWQgPSB0aGlzLmNoZWNrZWRPdXRsZXRzLnNpemUgPj0gMiAmJiB0aGlzLnBpbm5lZENsdWVzLmxlbmd0aCA+PSAxO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdGFtcCcpO1xuXG4gICAgbGV0IHRydXN0RGVsdGEgPSAwO1xuICAgIGxldCBzdGFtcFRleHQgPSAnRkFDVC1DSEVDSyBQVUJMSVNIRUQnO1xuICAgIGxldCBzdGFtcENsYXNzID0gJ3N0YW1wLWJhbm5lcic7XG4gICAgbGV0IHRpdGxlVGV4dCA9ICdWZXJpZmllZCBSZXBvcnQgUHVibGlzaGVkISc7XG4gICAgbGV0IGV4cGxhbmF0aW9uID0gYy52ZXJkaWN0RXhwbGFuYXRpb247XG5cbiAgICBpZiAoaXNDb3JyZWN0ICYmIHdhc0Z1bGx5VmVyaWZpZWQpIHtcbiAgICAgIHRydXN0RGVsdGEgPSB0aGlzLnRydXN0IDwgMTAwID8gNSA6IDA7XG4gICAgICB0aGlzLnRydXN0ID0gTWF0aC5taW4oMTAwLCB0aGlzLnRydXN0ICsgdHJ1c3REZWx0YSk7XG4gICAgICB0aGlzLnF1b3RhICs9IDE7XG4gICAgICB0aGlzLnNjb3JlICs9IDI1MCArIHRoaXMucGlubmVkQ2x1ZXMubGVuZ3RoICogNTA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3N1Y2Nlc3MnKTtcbiAgICB9IGVsc2UgaWYgKGlzQ29ycmVjdCAmJiAhd2FzRnVsbHlWZXJpZmllZCkge1xuICAgICAgdHJ1c3REZWx0YSA9IC0xNTtcbiAgICAgIHRoaXMudHJ1c3QgPSBNYXRoLm1heCgwLCB0aGlzLnRydXN0ICsgdHJ1c3REZWx0YSk7XG4gICAgICB0aGlzLnNjb3JlICs9IDc1O1xuICAgICAgc3RhbXBUZXh0ID0gJ1VOVkVSSUZJRUQgUFVCTElTSCc7XG4gICAgICBzdGFtcENsYXNzID0gJ3N0YW1wLWJhbm5lciB3YXJuJztcbiAgICAgIHRpdGxlVGV4dCA9ICdSaWdodCBHdWVzcyBcdTIwMTQgTWlzc2luZyBWZXJpZmljYXRpb24hJztcbiAgICAgIGV4cGxhbmF0aW9uID1cbiAgICAgICAgJ1lvdXIgdmVyZGljdCBtYXRjaGVkLCBidXQgeW91IHB1Ymxpc2hlZCB3aXRob3V0IGNoZWNraW5nIDIgaW5kZXBlbmRlbnQgb3V0bGV0cyBhbmQgcGlubmluZyBldmlkZW5jZS4gTmV3c3Jvb21zIGxvc2UgUmVhZGVyIFRydXN0IHdoZW4gdGhleSBwdWJsaXNoIHVudmVyaWZpZWQgZ3Vlc3NlcyEgJyArXG4gICAgICAgIGMudmVyZGljdEV4cGxhbmF0aW9uO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhbGVydCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0cnVzdERlbHRhID0gLTI1O1xuICAgICAgdGhpcy50cnVzdCA9IE1hdGgubWF4KDAsIHRoaXMudHJ1c3QgKyB0cnVzdERlbHRhKTtcbiAgICAgIHN0YW1wVGV4dCA9ICdDT1JSRUNUSU9OIElTU1VFRCc7XG4gICAgICBzdGFtcENsYXNzID0gJ3N0YW1wLWJhbm5lciBlcnJvcic7XG4gICAgICB0aXRsZVRleHQgPSAnUmVhZGVyIFRydXN0IERyb3BwZWQhJztcbiAgICAgIGV4cGxhbmF0aW9uID1cbiAgICAgICAgJ1JlYWRlcnMgc3BvdHRlZCB0aGUgbWlzdGFrZSBhbmQgeW91ciBuZXdzcm9vbSBoYWQgdG8gaXNzdWUgYSByZXRyYWN0aW9uLiAnICtcbiAgICAgICAgYy52ZXJkaWN0RXhwbGFuYXRpb247XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2FsZXJ0Jyk7XG4gICAgfVxuXG4gICAgdGhpcy5vdXRjb21lcy5wdXNoKHtcbiAgICAgIGNhc2VJZDogYy5pZCxcbiAgICAgIGNhc2VOdW1iZXI6IGMuY2FzZU51bWJlcixcbiAgICAgIGhlYWRsaW5lOiBjLmNsYWltZWRIZWFkbGluZSxcbiAgICAgIGNob3NlblZlcmRpY3Q6IHRoaXMuc2VsZWN0ZWRWZXJkaWN0LFxuICAgICAgY29ycmVjdFZlcmRpY3Q6IGMuY29ycmVjdFZlcmRpY3QsXG4gICAgICBpc0NvcnJlY3QsXG4gICAgICB3YXNGdWxseVZlcmlmaWVkLFxuICAgICAgdHJ1c3REZWx0YSxcbiAgICAgIGNsdWVzUGlubmVkOiB0aGlzLnBpbm5lZENsdWVzLmxlbmd0aCxcbiAgICAgIG91dGxldHNDaGVja2VkOiB0aGlzLmNoZWNrZWRPdXRsZXRzLnNpemUsXG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5jYXNlSW5kZXggPT09IDApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMudXBkYXRlVHV0b3JpYWxVaSgpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICAvLyBQb3B1bGF0ZSBwdWJsaXNoZWQgcmVwb3J0IGJyZWFrZG93biBtb2RhbFxuICAgIHRoaXMub3V0Y29tZVN0YW1wLnRleHRDb250ZW50ID0gc3RhbXBUZXh0O1xuICAgIHRoaXMub3V0Y29tZVN0YW1wLmNsYXNzTmFtZSA9IHN0YW1wQ2xhc3M7XG4gICAgdGhpcy5vdXRjb21lVGl0bGUudGV4dENvbnRlbnQgPSB0aXRsZVRleHQ7XG4gICAgdGhpcy5vdXRjb21lWW91clZlcmRpY3QudGV4dENvbnRlbnQgPSB2ZXJkaWN0TGFiZWwodGhpcy5zZWxlY3RlZFZlcmRpY3QpO1xuICAgIHRoaXMub3V0Y29tZUFjdHVhbFZlcmRpY3QudGV4dENvbnRlbnQgPSB2ZXJkaWN0TGFiZWwoYy5jb3JyZWN0VmVyZGljdCk7XG4gICAgdGhpcy5vdXRjb21lVHJ1c3REZWx0YS50ZXh0Q29udGVudCA9XG4gICAgICB0cnVzdERlbHRhID4gMCA/IGArJHt0cnVzdERlbHRhfSVgIDogYCR7dHJ1c3REZWx0YX0lYDtcbiAgICB0aGlzLm91dGNvbWVFeHBsYW5hdGlvbi50ZXh0Q29udGVudCA9IGV4cGxhbmF0aW9uO1xuICAgIHRoaXMub3V0Y29tZVRha2Vhd2F5LnRleHRDb250ZW50ID0gYy5rZXlUYWtlYXdheTtcblxuICAgIGNvbnN0IGlzTGFzdCA9IHRoaXMudHJ1c3QgPD0gMCB8fCB0aGlzLmNhc2VJbmRleCA+PSBDQVNFUy5sZW5ndGggLSAxO1xuICAgIHRoaXMuYnRuTmV4dENhc2UudGV4dENvbnRlbnQgPSBpc0xhc3QgPyAnVklFVyBTSElGVCBTVU1NQVJZIFx1MjE5MicgOiAnTkVYVCBCUkVBS0lORyBDQVNFIFx1MjE5Mic7XG4gICAgdGhpcy5vdXRjb21lTW9kYWwuaGlkZGVuID0gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VBZnRlck91dGNvbWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudHJ1c3QgPD0gMCB8fCB0aGlzLmNhc2VJbmRleCA+PSBDQVNFUy5sZW5ndGggLSAxKSB7XG4gICAgICB0aGlzLmZpbmlzaFNoaWZ0KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubG9hZENhc2UodGhpcy5jYXNlSW5kZXggKyAxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFNoaWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmdhbWVTaGVsbC5oaWRkZW4gPSB0cnVlO1xuICAgIHRoaXMuZ2FtZW92ZXJTY3JlZW4uaGlkZGVuID0gZmFsc2U7XG5cbiAgICBjb25zdCBwYXNzZWQgPSB0aGlzLnRydXN0ID4gMCAmJiB0aGlzLnF1b3RhID49IFFVT1RBX1RBUkdFVDtcbiAgICBpZiAocGFzc2VkKSB7XG4gICAgICB0aGlzLnNhdmVkLnNoaWZ0c0NvbXBsZXRlZCArPSAxO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdWNjZXNzJyk7XG4gICAgfVxuICAgIHRoaXMuc2F2ZWQuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlZC5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuc2F2ZWQuYmVzdFRydXN0ID0gTWF0aC5tYXgodGhpcy5zYXZlZC5iZXN0VHJ1c3QsIHRoaXMudHJ1c3QpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNUT1JBR0VfS0VZLCB0aGlzLnNhdmVkKTtcblxuICAgIHRoaXMuc3VtbWFyeUJhZGdlLnRleHRDb250ZW50ID0gcGFzc2VkID8gJ1NISUZUIDAxIFx1MjAyMiBRVU9UQSBNRVQnIDogJ1NISUZUIDAxIFx1MjAyMiBSRVZJRVcnO1xuICAgIHRoaXMuc3VtbWFyeVRpdGxlLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMudHJ1c3QgPD0gMFxuICAgICAgICA/ICdSRUFERVIgVFJVU1QgREVQTEVURUQnXG4gICAgICAgIDogcGFzc2VkXG4gICAgICAgICAgPyAnTkVXU1JPT00gVFJVU1QgUFJPVEVDVEVEISdcbiAgICAgICAgICA6ICdTSElGVCBDT01QTEVURSBcdTIwMTQgS0VFUCBQUkFDVElDSU5HISc7XG4gICAgdGhpcy5zdW1tYXJ5U3VidGl0bGUudGV4dENvbnRlbnQgPSBwYXNzZWRcbiAgICAgID8gJ091dHN0YW5kaW5nIGZvcmVuc2ljIHdvcmshIFlvdSBjaGVja2VkIGRhdGVzLCB3aWRlbmVkIHRyaWNreSBjcm9wcywgc3BvdHRlZCBzeW50aGV0aWMgYXJ0aWZhY3RzLCBhbmQgdmVyaWZpZWQgd2l0aCBpbmRlcGVuZGVudCBvdXRsZXRzLidcbiAgICAgIDogJ0dvb2QgZWZmb3J0ISBSZW1lbWJlcjogYWx3YXlzIHJ1biBmb3JlbnNpYyBjaGVja3MsIHBpbiB5b3VyIGNsdWVzLCBhbmQgdmVyaWZ5IHdpdGggYXQgbGVhc3QgdHdvIGluZGVwZW5kZW50IG91dGxldHMgYmVmb3JlIHB1Ymxpc2hpbmcuJztcblxuICAgIHRoaXMuc3VtVHJ1c3QudGV4dENvbnRlbnQgPSBgJHt0aGlzLnRydXN0fSVgO1xuICAgIHRoaXMuc3VtUXVvdGEudGV4dENvbnRlbnQgPSBgJHt0aGlzLnF1b3RhfSAvICR7UVVPVEFfVEFSR0VUfWA7XG4gICAgdGhpcy5zdW1TY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnN1bUJlc3QudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zYXZlZC5iZXN0U2NvcmUpO1xuXG4gICAgdGhpcy5zdW1tYXJ5TG9nLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgbyBvZiB0aGlzLm91dGNvbWVzKSB7XG4gICAgICBjb25zdCByb3cgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHJvdy5jbGFzc05hbWUgPSAnc3VtbWFyeS1yb3cnO1xuICAgICAgY29uc3Qgb2sgPSBvLmlzQ29ycmVjdCAmJiBvLndhc0Z1bGx5VmVyaWZpZWQ7XG4gICAgICByb3cuaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3Bhbj5DYXNlICR7by5jYXNlTnVtYmVyfTogJHtvLmhlYWRsaW5lfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCIke29rID8gJ3RhZy1vaycgOiAndGFnLW1pc3MnfVwiPiR7b2sgPyAnXHUyNzEzIFZFUklGSUVEJyA6IG8uaXNDb3JyZWN0ID8gJ1x1MjZBMCBVTlZFUklGSUVEJyA6ICdcdTI3MTUgTUlTU0VEJ308L3NwYW4+XG4gICAgICBgO1xuICAgICAgdGhpcy5zdW1tYXJ5TG9nLmFwcGVuZENoaWxkKHJvdyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWQoKTogdm9pZCB7XG4gICAgdGhpcy5odWRTaGlmdExhYmVsLnRleHRDb250ZW50ID0gYFNISUZUIDAxIFx1MjAyMiBDQVNFICR7dGhpcy5jYXNlSW5kZXggKyAxfS8ke0NBU0VTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkVHJ1c3RWYWx1ZS50ZXh0Q29udGVudCA9IGAke3RoaXMudHJ1c3R9JWA7XG4gICAgdGhpcy5odWRUcnVzdEJhci5zdHlsZS53aWR0aCA9IGAke3RoaXMudHJ1c3R9JWA7XG4gICAgdGhpcy5odWRUcnVzdEJhci5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuJywgdGhpcy50cnVzdCA8PSA2MCAmJiB0aGlzLnRydXN0ID4gMzApO1xuICAgIHRoaXMuaHVkVHJ1c3RCYXIuY2xhc3NMaXN0LnRvZ2dsZSgnZGFuZ2VyJywgdGhpcy50cnVzdCA8PSAzMCk7XG4gICAgdGhpcy5odWRRdW90YVZhbHVlLnRleHRDb250ZW50ID0gYCR7dGhpcy5xdW90YX0gLyAke1FVT1RBX1RBUkdFVH1gO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ1x1RDgzRFx1REQwNyBNVVRFRCcgOiAnXHVEODNEXHVERDBBIE9OJztcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHV0b3JpYWxVaSgpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcudHV0b3JpYWwtcHVsc2UnKS5mb3JFYWNoKChuKSA9PiBuLmNsYXNzTGlzdC5yZW1vdmUoJ3R1dG9yaWFsLXB1bHNlJykpO1xuXG4gICAgaWYgKCF0aGlzLnR1dG9yaWFsQWN0aXZlIHx8IHRoaXMuY2FzZUluZGV4ICE9PSAwIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuaGlkZGVuID0gdHJ1ZTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbTWF0aC5taW4odGhpcy50dXRvcmlhbFN0ZXAsIFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpXTtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmhpZGRlbiA9IGZhbHNlO1xuICAgIHRoaXMudHV0b3JpYWxUaXRsZS50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgdGhpcy50dXRvcmlhbFRleHQudGV4dENvbnRlbnQgPSBzdGVwLmluc3RydWN0aW9uO1xuXG4gICAgaWYgKHN0ZXAuaGlnaGxpZ2h0VGFyZ2V0KSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChzdGVwLmhpZ2hsaWdodFRhcmdldCk7XG4gICAgICBpZiAodGFyZ2V0KSB0YXJnZXQuY2xhc3NMaXN0LmFkZCgndHV0b3JpYWwtcHVsc2UnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlc2l6ZUNhbnZhc2VzKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuXG4gICAgLy8gQmFja2dyb3VuZCBjYW52YXNcbiAgICBjb25zdCBidyA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3Iod2luZG93LmlubmVyV2lkdGggKiBkcHIpKTtcbiAgICBjb25zdCBiaCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3Iod2luZG93LmlubmVySGVpZ2h0ICogZHByKSk7XG4gICAgaWYgKHRoaXMuYmdDYW52YXMud2lkdGggIT09IGJ3IHx8IHRoaXMuYmdDYW52YXMuaGVpZ2h0ICE9PSBiaCkge1xuICAgICAgdGhpcy5iZ0NhbnZhcy53aWR0aCA9IGJ3O1xuICAgICAgdGhpcy5iZ0NhbnZhcy5oZWlnaHQgPSBiaDtcbiAgICB9XG5cbiAgICAvLyBFdmlkZW5jZSBjYW52YXNcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXNTdGFnZS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBpZiAocmVjdC53aWR0aCA+IDAgJiYgcmVjdC5oZWlnaHQgPiAwKSB7XG4gICAgICBjb25zdCBldyA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IocmVjdC53aWR0aCAqIGRwcikpO1xuICAgICAgY29uc3QgZWggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHJlY3QuaGVpZ2h0ICogZHByKSk7XG4gICAgICBpZiAodGhpcy5ldkNhbnZhcy53aWR0aCAhPT0gZXcgfHwgdGhpcy5ldkNhbnZhcy5oZWlnaHQgIT09IGVoKSB7XG4gICAgICAgIHRoaXMuZXZDYW52YXMud2lkdGggPSBldztcbiAgICAgICAgdGhpcy5ldkNhbnZhcy5oZWlnaHQgPSBlaDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZDtcblxuICAgIC8vIEFuaW1hdGUgV2lkZW4gRnJhbWUgKFVuY3JvcCkgc21vb3RobHlcbiAgICBjb25zdCB0YXJnZXRDcm9wID0gdGhpcy51bmNyb3BwZWQgPyAxIDogMDtcbiAgICBpZiAodGhpcy5jcm9wUHJvZ3Jlc3MgPCB0YXJnZXRDcm9wKSB7XG4gICAgICB0aGlzLmNyb3BQcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMuY3JvcFByb2dyZXNzICsgY2xhbXBlZCAqIDEuNDUpO1xuICAgIH1cblxuICAgIC8vIEFuaW1hdGUgUmV2ZXJzZS1JbWFnZSBzY2FuIHN3ZWVwXG4gICAgaWYgKHRoaXMuc2NhblByb2dyZXNzID49IDApIHtcbiAgICAgIHRoaXMuc2NhblByb2dyZXNzICs9IGNsYW1wZWQgKiAxLjM1O1xuICAgICAgaWYgKHRoaXMuc2NhblByb2dyZXNzID4gMS4wNSkge1xuICAgICAgICB0aGlzLnNjYW5Qcm9ncmVzcyA9IC0xO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICBkcmF3VGl0bGVCYWNrZHJvcCh0aGlzLmJnQ2FudmFzLCB0aGlzLnRpbWUpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5ldkNhbnZhcywge1xuICAgICAgICBjYXNlRGF0YTogdGhpcy5jdXJyZW50Q2FzZSxcbiAgICAgICAgdGltZTogdGhpcy50aW1lLFxuICAgICAgICBjcm9wUHJvZ3Jlc3M6IHRoaXMuY3JvcFByb2dyZXNzLFxuICAgICAgICBzY2FuUHJvZ3Jlc3M6IHRoaXMuc2NhblByb2dyZXNzLFxuICAgICAgICBsb3VwZUFjdGl2ZTogdGhpcy5sb3VwZUFjdGl2ZSxcbiAgICAgICAgcG9pbnRlck5vcm1YOiB0aGlzLnBvaW50ZXJOb3JtWCxcbiAgICAgICAgcG9pbnRlck5vcm1ZOiB0aGlzLnBvaW50ZXJOb3JtWSxcbiAgICAgICAgcG9pbnRlckluc2lkZTogdGhpcy5wb2ludGVySW5zaWRlLFxuICAgICAgICBwaW5uZWRDbHVlSWRzOiB0aGlzLnBpbm5lZFZpc3VhbENsdWVzLFxuICAgICAgICBob3ZlcmVkQ2x1ZUlkOiB0aGlzLmhvdmVyZWRDbHVlSWQsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93TXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gKG5vd01zIC0gdGhpcy5sYXN0UmFmTXMpIC8gMTAwMDtcbiAgICB0aGlzLmxhc3RSYWZNcyA9IG5vd01zO1xuICAgIHRoaXMuc3RlcChkdCk7XG4gICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgodHMpID0+IHRoaXMubG9vcCh0cykpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLmNlaWwodGhpcy50cnVzdCAvIDI1KSksXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgdHJ1c3Q6IHRoaXMudHJ1c3QsXG4gICAgICAgIHF1b3RhOiB0aGlzLnF1b3RhLFxuICAgICAgICBxdW90YVRhcmdldDogUVVPVEFfVEFSR0VULFxuICAgICAgICBjYXNlSW5kZXg6IHRoaXMuY2FzZUluZGV4LFxuICAgICAgICB0b3RhbENhc2VzOiBDQVNFUy5sZW5ndGgsXG4gICAgICB9LFxuICAgICAgYWN0aXZlVGFiOiB0aGlzLmFjdGl2ZVRhYixcbiAgICAgIGxvdXBlQWN0aXZlOiB0aGlzLmxvdXBlQWN0aXZlLFxuICAgICAgdW5jcm9wcGVkOiB0aGlzLnVuY3JvcHBlZCxcbiAgICAgIHBpbm5lZENvdW50OiB0aGlzLnBpbm5lZENsdWVzLmxlbmd0aCxcbiAgICAgIG91dGxldHNDaGVja2VkOiB0aGlzLmNoZWNrZWRPdXRsZXRzLnNpemUsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgcGF1c2VkOiB0aGlzLnBhdXNlZCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5yZW5kZXJGcmFtZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0U2hpZnQoKSB7XG4gICAgICAgIHNlbGYuc3RhcnRTaGlmdCgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSkgPT4gd2luZG93LnNldFRpbWVvdXQocmVzb2x2ZSwgMTIwMCkpLFxuICAgIF0pO1xuICB9XG4gIG5ldyBUcnV0aExlbnNHYW1lKCk7XG59XG5cbmlmIChkb2N1bWVudC5yZWFkeVN0YXRlID09PSAnbG9hZGluZycpIHtcbiAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IHtcbiAgICB2b2lkIGJvb3QoKTtcbiAgfSk7XG59IGVsc2Uge1xuICB2b2lkIGJvb3QoKTtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFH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
