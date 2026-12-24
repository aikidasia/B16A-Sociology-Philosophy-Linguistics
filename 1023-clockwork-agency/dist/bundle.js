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
  var ClockworkAudio = class {
    audio;
    droneStarted = false;
    harmonicGain = null;
    shimmerGain = null;
    pulseFilter = null;
    masterDroneGain = null;
    currentHarmony = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.65,
        muteStorageKey: "clockwork_agency_muted",
        defaultSfxMinGapMs: 35
      });
    }
    unlockAndStartDrone() {
      void this.audio.unlock().then(() => {
        this.startAdaptiveDrone();
      });
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (!muted) {
        this.unlockAndStartDrone();
      }
      return muted;
    }
    startAdaptiveDrone() {
      if (this.droneStarted) return;
      const ctx = this.audio.context;
      const bgmGain = this.audio.bgmGain;
      if (!ctx || !bgmGain) return;
      this.droneStarted = true;
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(1e-3, now);
      master.gain.exponentialRampToValueAtTime(0.32, now + 1.4);
      master.connect(bgmGain);
      this.masterDroneGain = master;
      const pulseFilter = ctx.createBiquadFilter();
      pulseFilter.type = "lowpass";
      pulseFilter.frequency.setValueAtTime(190, now);
      pulseFilter.Q.setValueAtTime(3.2, now);
      pulseFilter.connect(master);
      this.pulseFilter = pulseFilter;
      const subOsc = ctx.createOscillator();
      subOsc.type = "triangle";
      subOsc.frequency.setValueAtTime(55, now);
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.45, now);
      subOsc.connect(subGain);
      subGain.connect(pulseFilter);
      subOsc.start(now);
      const lowOsc = ctx.createOscillator();
      lowOsc.type = "sawtooth";
      lowOsc.frequency.setValueAtTime(110, now);
      const lowGain = ctx.createGain();
      lowGain.gain.setValueAtTime(0.16, now);
      lowOsc.connect(lowGain);
      lowGain.connect(pulseFilter);
      lowOsc.start(now);
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(2.2, now);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(65, now);
      lfo.connect(lfoGain);
      lfoGain.connect(pulseFilter.frequency);
      lfo.start(now);
      const harmonicGain = ctx.createGain();
      harmonicGain.gain.setValueAtTime(0.02, now);
      harmonicGain.connect(master);
      this.harmonicGain = harmonicGain;
      const fifthOsc = ctx.createOscillator();
      fifthOsc.type = "sine";
      fifthOsc.frequency.setValueAtTime(164.81, now);
      fifthOsc.connect(harmonicGain);
      fifthOsc.start(now);
      const octOsc = ctx.createOscillator();
      octOsc.type = "triangle";
      octOsc.frequency.setValueAtTime(220, now);
      const octScale = ctx.createGain();
      octScale.gain.setValueAtTime(0.55, now);
      octOsc.connect(octScale);
      octScale.connect(harmonicGain);
      octOsc.start(now);
      const shimmerGain = ctx.createGain();
      shimmerGain.gain.setValueAtTime(1e-3, now);
      const shimmerFilter = ctx.createBiquadFilter();
      shimmerFilter.type = "lowpass";
      shimmerFilter.frequency.setValueAtTime(1200, now);
      shimmerGain.connect(shimmerFilter);
      shimmerFilter.connect(master);
      this.shimmerGain = shimmerGain;
      for (const freq of [277.18, 329.63, 493.88]) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.28, now);
        osc.connect(g);
        g.connect(shimmerGain);
        osc.start(now);
      }
      this.setHarmony(this.currentHarmony);
    }
    setHarmony(ratio) {
      this.currentHarmony = Math.max(0, Math.min(1, ratio));
      const ctx = this.audio.context;
      if (!ctx || !this.droneStarted) return;
      const now = ctx.currentTime;
      const h = this.currentHarmony;
      if (this.pulseFilter) {
        this.pulseFilter.frequency.setTargetAtTime(175 + h * 340, now, 0.25);
      }
      if (this.harmonicGain) {
        this.harmonicGain.gain.setTargetAtTime(0.02 + h * 0.24, now, 0.3);
      }
      if (this.shimmerGain) {
        const shimmerLevel = h > 0.35 ? (h - 0.35) * 0.28 : 1e-3;
        this.shimmerGain.gain.setTargetAtTime(shimmerLevel, now, 0.35);
      }
    }
    playGearClick() {
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.26, now);
      g.gain.exponentialRampToValueAtTime(1e-3, now + 0.055);
      const hp = ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.setValueAtTime(1400, now);
      hp.Q.setValueAtTime(2.5, now);
      osc.connect(hp);
      hp.connect(g);
      g.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.06);
      const click2 = ctx.createOscillator();
      click2.type = "square";
      click2.frequency.setValueAtTime(1650, now + 0.012);
      click2.frequency.exponentialRampToValueAtTime(620, now + 0.04);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.08, now + 0.012);
      g2.gain.exponentialRampToValueAtTime(1e-3, now + 0.045);
      click2.connect(g2);
      g2.connect(sfxGain);
      click2.start(now + 0.012);
      click2.stop(now + 0.05);
    }
    playGateToggle() {
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const freqs = [440, 659.25];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + idx * 0.045);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.18, now + idx * 0.045);
        g.gain.exponentialRampToValueAtTime(1e-3, now + idx * 0.045 + 0.16);
        osc.connect(g);
        g.connect(sfxGain);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.18);
      });
    }
    playConnectChime(step = 0) {
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain || this.audio.isMuted()) return;
      const scale = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77];
      const baseFreq = scale[Math.abs(step) % scale.length];
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq, now);
      const overtone = ctx.createOscillator();
      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(baseFreq * 2, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(1e-3, now);
      g.gain.linearRampToValueAtTime(0.2, now + 0.012);
      g.gain.exponentialRampToValueAtTime(1e-3, now + 0.34);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.06, now);
      og.gain.exponentialRampToValueAtTime(1e-3, now + 0.18);
      osc.connect(g);
      overtone.connect(og);
      og.connect(g);
      g.connect(sfxGain);
      osc.start(now);
      overtone.start(now);
      osc.stop(now + 0.36);
      overtone.stop(now + 0.22);
    }
    playCoercionAlert() {
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      for (let i = 0; i < 2; i++) {
        const t0 = now + i * 0.22;
        const oscA = ctx.createOscillator();
        const oscB = ctx.createOscillator();
        oscA.type = "sawtooth";
        oscB.type = "square";
        oscA.frequency.setValueAtTime(311.13, t0);
        oscA.frequency.exponentialRampToValueAtTime(220, t0 + 0.18);
        oscB.frequency.setValueAtTime(440, t0);
        oscB.frequency.exponentialRampToValueAtTime(311.13, t0 + 0.18);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1400, t0);
        filter.frequency.exponentialRampToValueAtTime(480, t0 + 0.19);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.22, t0);
        g.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.2);
        oscA.connect(filter);
        oscB.connect(filter);
        filter.connect(g);
        g.connect(sfxGain);
        oscA.start(t0);
        oscB.start(t0);
        oscA.stop(t0 + 0.21);
        oscB.stop(t0 + 0.21);
      }
    }
    playLevelComplete() {
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const chord = [440, 554.37, 659.25, 880, 1108.73];
      chord.forEach((freq, idx) => {
        const t0 = now + idx * 0.08;
        const osc = ctx.createOscillator();
        osc.type = idx < 3 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, t0);
        const g = ctx.createGain();
        g.gain.setValueAtTime(1e-3, t0);
        g.gain.linearRampToValueAtTime(0.2, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.72);
        osc.connect(g);
        g.connect(sfxGain);
        osc.start(t0);
        osc.stop(t0 + 0.75);
      });
    }
    playUiClick() {
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.035);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(1e-3, now + 0.04);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.045);
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/concepts.ts
  var SIGNAL_COLORS = {
    genetics: { hex: "#f5a623", glow: "rgba(245, 166, 35, 0.55)", label: "Genetics" },
    environment: { hex: "#38d9f5", glow: "rgba(56, 217, 245, 0.55)", label: "Environment" },
    habit: { hex: "#b37aff", glow: "rgba(179, 122, 255, 0.55)", label: "Habit" },
    reflection: { hex: "#ffe680", glow: "rgba(255, 230, 128, 0.6)", label: "Reflection" },
    coercion: { hex: "#ff4d5a", glow: "rgba(255, 77, 90, 0.65)", label: "Coercion" }
  };
  var CONCEPTS = {
    hard_determinism: {
      id: "hard_determinism",
      term: "Hard Determinism",
      shortBadge: "Hard Determinism",
      accentColor: "#f5a623",
      summary: "The idea that every event\u2014including every human thought and action\u2014is locked in by earlier causes like genetics, upbringing, and physics, just like falling dominoes or colliding billiard balls.",
      everydayExample: "If a billiard ball rolls into a pocket because another ball hit it at an exact angle, it could not have rolled anywhere else. Hard Determinism asks: are our brains like that too?",
      keyQuestion: "If every choice has prior causes, can people truly be held responsible?"
    },
    conscious_deliberation: {
      id: "conscious_deliberation",
      term: "Conscious Deliberation",
      shortBadge: "Deliberation",
      accentColor: "#38d9f5",
      summary: "Pausing to weigh your options, think about consequences, and compare choices against your values instead of reacting on autopilot.",
      everydayExample: "Stopping for five seconds before replying to an angry text so you can choose a respectful response instead of snapping back.",
      keyQuestion: "How does pausing to think change the path your actions take?"
    },
    libertarian_free_will: {
      id: "libertarian_free_will",
      term: "Libertarian Free Will",
      shortBadge: "Libertarian Free Will",
      accentColor: "#67e8f9",
      summary: "The philosophical view that humans can sometimes break free from prior physical causes and genuinely choose differently, even if everything in the past stayed exactly the same.",
      everydayExample: "Believing that even with the exact same mood, habits, and surroundings, you could still freely choose either chocolate or vanilla\u2014or honesty over a shortcut.",
      keyQuestion: "Does free choice require breaking cause-and-effect, or working with it?"
    },
    compatibilism: {
      id: "compatibilism",
      term: "Compatibilism",
      shortBadge: "Compatibilism",
      accentColor: "#ffe680",
      summary: "The view that cause-and-effect and free will can live together. You act freely whenever your choice flows from your own reasoned values, habits, and reflection\u2014without someone forcing your hand.",
      everydayExample: "A practiced musician plays a song because of years of training (causes!), yet still chooses the song freely because it matches what they truly want to express.",
      keyQuestion: "Why does acting from your own values feel free even when those values have causes?"
    },
    external_coercion: {
      id: "external_coercion",
      term: "External Coercion",
      shortBadge: "External Coercion",
      accentColor: "#ff4d5a",
      summary: "Outside pressure, threats, or forced rules that block your real options and push you into acting against your own reasoned values.",
      everydayExample: "Being pushed by a crowd or threatened by a bully to break a rule you normally care about. The stronger the coercion, the less freedom\u2014and less blame\u2014you carry.",
      keyQuestion: "When outside pressure narrows your choices, how can you tell what is still up to you?"
    },
    moral_responsibility: {
      id: "moral_responsibility",
      term: "Moral Responsibility",
      shortBadge: "Moral Responsibility",
      accentColor: "#c084fc",
      summary: "Being fairly accountable\u2014worthy of praise or constructive feedback\u2014for actions that come from your own understanding and uncoerced choices.",
      everydayExample: "Taking credit for helping a classmate because you chose to care, and owning up to a mistake so you can make it right.",
      keyQuestion: 'What makes a choice truly "yours" to own?'
    },
    character_growth: {
      id: "character_growth",
      term: "Character Growth",
      shortBadge: "Character Growth",
      accentColor: "#4ade80",
      summary: "The way today\u2019s deliberate, honest choices slowly rewire your future habits\u2014so over time, doing the right thing becomes a stronger part of who you are.",
      everydayExample: "Speaking up about an error on a group project feels scary the first time, but each honest choice builds courage and trust for the next time.",
      keyQuestion: "How do your choices today shape the causes of your actions tomorrow?"
    }
  };
  function getConcept(id) {
    return CONCEPTS[id] ?? CONCEPTS.hard_determinism;
  }

  // src/levels.ts
  var LEVELS = [
    // =========================================================================
    // LEVEL 1: TUTORIAL — THE DOMINO CHAIN (Hard Determinism)
    // =========================================================================
    {
      id: "level_1_domino",
      index: 0,
      title: "The Domino Chain",
      subtitle: "Tutorial \u2022 Cause & Effect",
      conceptId: "hard_determinism",
      cols: 5,
      rows: 3,
      isTutorial: true,
      objectiveText: "Tap the glowing brass pipes to rotate them and connect Genetics & Environment to the Outcome.",
      introTitle: "Welcome to Clockwork Agency",
      introBody: "Every neuron follows physical cause-and-effect laws. Start by exploring Hard Determinism: rotate the brass circuit pipes so signals from Genetics (amber) and Environment (cyan) flow straight into the Predictable Result.",
      tiles: [
        {
          col: 0,
          row: 0,
          kind: "origin",
          origin: { signal: "genetics", label: "Genetics", sublabel: "Traits", outDirs: [1] }
        },
        {
          col: 1,
          row: 0,
          kind: "pipe",
          shape: "elbow",
          initialRot: 0,
          // needs 2 (W-S)
          tutorialStep: 1
        },
        {
          col: 0,
          row: 2,
          kind: "origin",
          origin: { signal: "environment", label: "Environment", sublabel: "Context", outDirs: [1] }
        },
        {
          col: 1,
          row: 2,
          kind: "pipe",
          shape: "elbow",
          initialRot: 1,
          // needs 3 (W-N)
          tutorialStep: 2
        },
        {
          col: 1,
          row: 1,
          kind: "pipe",
          shape: "tee",
          initialRot: 0,
          // needs 1 (N-E-S)
          tutorialStep: 3
        },
        {
          col: 2,
          row: 1,
          kind: "pipe",
          shape: "straight",
          initialRot: 1,
          // needs 0 (E-W)
          tutorialStep: 4
        },
        {
          col: 3,
          row: 1,
          kind: "pipe",
          shape: "straight",
          initialRot: 0,
          // bolted physical law
          locked: true
        },
        {
          col: 4,
          row: 1,
          kind: "outcome",
          outcome: {
            label: "Predictable Result",
            sublabel: "Domino Chain",
            inputDirs: [3],
            requiredSignals: ["genetics", "environment"],
            isGoal: true
          }
        }
      ],
      summary: {
        chainBadges: [
          { label: "Genetics", color: "#f5a623" },
          { label: "Environment", color: "#38d9f5" },
          { label: "Physical Law", color: "#c9a66b" },
          { label: "Predictable Result", color: "#ffe680" }
        ],
        takeawayTitle: "Every Gear Turns the Next",
        takeawayBody: "In Hard Determinism, your biology and surroundings lock together like clockwork gears. Once the first domino falls, the final outcome follows automatically\u2014raising a big question: where does personal choice fit?",
        reflectionPrompt: "Discuss together: Can you think of a reflex or habit that feels automatic, versus a moment where you paused to decide?"
      }
    },
    // =========================================================================
    // LEVEL 2: THE FORKING PATH (Conscious Deliberation & Libertarian Free Will)
    // =========================================================================
    {
      id: "level_2_fork",
      index: 1,
      title: "The Forking Path",
      subtitle: "Weighing Your Values",
      conceptId: "conscious_deliberation",
      secondaryConceptId: "libertarian_free_will",
      cols: 6,
      rows: 4,
      objectiveText: "Route Environment & Habit into the Deliberation Gate, then tap the gate to choose Honesty.",
      introTitle: "New Node: Conscious Deliberation Gate",
      introBody: "Humans don\u2019t only react like billiard balls\u2014we can pause and weigh our values! Route signals into the diamond Deliberation Gate, then tap the gate itself to switch between Convenience and Honesty.",
      tiles: [
        {
          col: 0,
          row: 1,
          kind: "origin",
          origin: { signal: "environment", label: "Environment", sublabel: "Temptation", outDirs: [1] }
        },
        {
          col: 1,
          row: 1,
          kind: "pipe",
          shape: "tee",
          initialRot: 0
          // needs 2 (E-S-W)
        },
        {
          col: 0,
          row: 2,
          kind: "origin",
          origin: { signal: "habit", label: "Habit", sublabel: "Past Practice", outDirs: [1] }
        },
        {
          col: 1,
          row: 2,
          kind: "pipe",
          shape: "elbow",
          initialRot: 2
          // needs 3 (W-N)
        },
        {
          col: 2,
          row: 1,
          kind: "pipe",
          shape: "straight",
          initialRot: 1
          // needs 0 (E-W)
        },
        {
          col: 3,
          row: 1,
          kind: "deliberation",
          deliberation: {
            title: "Weigh Values",
            inputDirs: [3],
            initialOption: 0,
            options: [
              { label: "Convenience", outDir: 0, description: "Take the fast shortcut." },
              { label: "Honesty", outDir: 2, description: "Follow your principles." }
            ]
          }
        },
        // Upper non-goal branch (Convenience)
        {
          col: 3,
          row: 0,
          kind: "pipe",
          shape: "elbow",
          initialRot: 1,
          // E-S
          locked: true
        },
        {
          col: 4,
          row: 0,
          kind: "pipe",
          shape: "straight",
          initialRot: 0,
          // E-W
          locked: true
        },
        {
          col: 5,
          row: 0,
          kind: "outcome",
          outcome: {
            label: "Easy Shortcut",
            sublabel: "Skips Values",
            inputDirs: [3],
            requiredSignals: ["environment"],
            isGoal: false,
            feedbackText: "That routed to Easy Shortcut! Tap the Deliberation Gate to switch to Honesty."
          }
        },
        // Lower goal branch (Honesty)
        {
          col: 3,
          row: 2,
          kind: "pipe",
          shape: "elbow",
          initialRot: 2
          // needs 0 (N-E)
        },
        {
          col: 4,
          row: 2,
          kind: "pipe",
          shape: "elbow",
          initialRot: 0
          // needs 2 (W-S)
        },
        {
          col: 4,
          row: 3,
          kind: "pipe",
          shape: "elbow",
          initialRot: 1
          // needs 0 (N-E)
        },
        {
          col: 5,
          row: 3,
          kind: "outcome",
          outcome: {
            label: "Honest Action",
            sublabel: "Reasoned Path",
            inputDirs: [3],
            requiredSignals: ["environment", "habit"],
            isGoal: true
          }
        }
      ],
      summary: {
        chainBadges: [
          { label: "Environment", color: "#38d9f5" },
          { label: "Habit", color: "#b37aff" },
          { label: "Deliberation: Honesty", color: "#67e8f9" },
          { label: "Honest Action", color: "#ffe680" }
        ],
        takeawayTitle: "Pausing Creates a Branch",
        takeawayBody: "Conscious Deliberation lets you steer incoming impulses toward what you care about. Thinkers who favor Libertarian Free Will argue this fork proves we can choose freely; Compatibilists say the deliberation process itself is what makes choice meaningful!",
        reflectionPrompt: "Discuss together: What helps you pause and deliberate when a quick shortcut looks tempting?"
      }
    },
    // =========================================================================
    // LEVEL 3: REASONED AGENCY (Compatibilism)
    // =========================================================================
    {
      id: "level_3_compatibilism",
      index: 2,
      title: "Reasoned Agency",
      subtitle: "Compatibilism in Action",
      conceptId: "compatibilism",
      cols: 6,
      rows: 5,
      objectiveText: "Combine Genetics, Habit, and Reflection through the Deliberation Gate into Accountable Choice.",
      introTitle: "Concept: Compatibilism",
      introBody: "What if cause-and-effect and free choice work together? In Compatibilism, an Accountable Choice happens when your Genetics, Habits, and conscious Reflection align\u2014guided by your own reasoned values rather than blind impulse.",
      tiles: [
        {
          col: 0,
          row: 0,
          kind: "origin",
          origin: { signal: "genetics", label: "Genetics", sublabel: "Temperament", outDirs: [1] }
        },
        {
          col: 1,
          row: 0,
          kind: "pipe",
          shape: "elbow",
          initialRot: 0
          // needs 2 (W-S)
        },
        {
          col: 1,
          row: 1,
          kind: "pipe",
          shape: "straight",
          initialRot: 0
          // needs 1 (N-S)
        },
        {
          col: 0,
          row: 2,
          kind: "origin",
          origin: { signal: "habit", label: "Habit", sublabel: "Practice", outDirs: [1] }
        },
        {
          col: 1,
          row: 2,
          kind: "pipe",
          shape: "tee",
          initialRot: 2
          // needs 0 (N-E-W)
        },
        {
          col: 0,
          row: 4,
          kind: "origin",
          origin: { signal: "reflection", label: "Reflection", sublabel: "Core Values", outDirs: [1] }
        },
        {
          col: 1,
          row: 4,
          kind: "pipe",
          shape: "straight",
          initialRot: 1
          // needs 0 (E-W)
        },
        {
          col: 2,
          row: 4,
          kind: "pipe",
          shape: "elbow",
          initialRot: 1
          // needs 3 (W-N)
        },
        {
          col: 2,
          row: 3,
          kind: "pipe",
          shape: "straight",
          initialRot: 0
          // needs 1 (N-S)
        },
        {
          col: 2,
          row: 2,
          kind: "pipe",
          shape: "tee",
          initialRot: 0
          // needs 2 (E-S-W)
        },
        {
          col: 3,
          row: 2,
          kind: "deliberation",
          deliberation: {
            title: "Internal Check",
            inputDirs: [3],
            initialOption: 0,
            options: [
              { label: "Impulse", outDir: 0, description: "Act without thinking." },
              { label: "Reasoned", outDir: 1, description: "Align with your values." }
            ]
          }
        },
        // Impulse branch
        {
          col: 3,
          row: 1,
          kind: "pipe",
          shape: "straight",
          initialRot: 1,
          // N-S
          locked: true
        },
        {
          col: 3,
          row: 0,
          kind: "outcome",
          outcome: {
            label: "Autopilot",
            sublabel: "Unexamined",
            inputDirs: [2],
            requiredSignals: ["habit"],
            isGoal: false,
            feedbackText: "Autopilot skips Reflection! Tap the Internal Check gate to switch to Reasoned."
          }
        },
        // Compatibilism goal branch
        {
          col: 4,
          row: 2,
          kind: "pipe",
          shape: "elbow",
          initialRot: 3
          // needs 2 (W-S)
        },
        {
          col: 4,
          row: 3,
          kind: "pipe",
          shape: "elbow",
          initialRot: 2
          // needs 0 (N-E)
        },
        {
          col: 5,
          row: 3,
          kind: "outcome",
          outcome: {
            label: "Accountable Choice",
            sublabel: "Reasoned Agency",
            inputDirs: [3],
            requiredSignals: ["genetics", "habit", "reflection"],
            isGoal: true,
            forbidCoercion: true
          }
        }
      ],
      summary: {
        chainBadges: [
          { label: "Genetics", color: "#f5a623" },
          { label: "Habit", color: "#b37aff" },
          { label: "Reflection", color: "#ffe680" },
          { label: "Accountable Choice", color: "#4ade80" }
        ],
        takeawayTitle: "Freedom Within Cause & Effect",
        takeawayBody: "Compatibilism shows you don\u2019t have to escape your past or biology to be free. When your traits, learned habits, and conscious reflection harmonize into a reasoned choice, that choice is genuinely yours!",
        reflectionPrompt: "Discuss together: What is one personal value that helps steer your habits in a positive direction?"
      }
    },
    // =========================================================================
    // LEVEL 4: THE SUDDEN PRESSURE (External Coercion Event)
    // =========================================================================
    {
      id: "level_4_coercion",
      index: 3,
      title: "The Sudden Pressure",
      subtitle: "External Coercion Event",
      conceptId: "external_coercion",
      secondaryConceptId: "moral_responsibility",
      cols: 7,
      rows: 5,
      objectiveText: "Route Reflection & Habit to Accountable Choice\u2014and adapt if External Coercion clamps the upper path!",
      introTitle: "Hazard Ahead: External Coercion",
      introBody: "In real life, outside pressure\u2014like peer pressure or sudden forced rules\u2014can hijack your easiest path. Connect Reflection and Habit toward Accountable Choice, and watch how External Coercion changes the board.",
      coercionEvent: {
        triggerAfterMoves: 2,
        triggerOnTilePowered: { col: 3, row: 1 },
        activateNode: { col: 3, row: 0 },
        clampTiles: [
          { col: 3, row: 1, forceRot: 0 },
          { col: 4, row: 1, forceRot: 0 }
        ],
        alertTitle: "External Coercion Surge!",
        alertBody: "Peer Pressure just clamped the upper circuit in crimson! Any signal touching that coerced line loses freedom and reduces moral responsibility. Rotate the junction at (C3, R2) to disconnect from coercion and reroute through the lower Deliberation Gate!",
        conceptId: "external_coercion"
      },
      tiles: [
        {
          col: 0,
          row: 1,
          kind: "origin",
          origin: { signal: "reflection", label: "Reflection", sublabel: "Your Values", outDirs: [1] }
        },
        {
          col: 1,
          row: 1,
          kind: "pipe",
          shape: "tee",
          initialRot: 0
          // needs 2 (E-S-W)
        },
        {
          col: 0,
          row: 2,
          kind: "origin",
          origin: { signal: "habit", label: "Habit", sublabel: "Integrity", outDirs: [1] }
        },
        {
          col: 1,
          row: 2,
          kind: "pipe",
          shape: "elbow",
          initialRot: 1
          // needs 3 (W-N)
        },
        {
          col: 2,
          row: 1,
          kind: "pipe",
          shape: "tee",
          initialRot: 0
          // initially N-E-W (connects to upper coercion); rotate to 3 (N-S-W) to sever E & go S!
        },
        // Coercion node + upper coerced path
        {
          col: 3,
          row: 0,
          kind: "coercion",
          coercion: {
            label: "Peer Pressure",
            outDirs: [2],
            initiallyActive: false
          }
        },
        {
          col: 3,
          row: 1,
          kind: "pipe",
          shape: "tee",
          initialRot: 0
          // N-E-W
        },
        {
          col: 4,
          row: 1,
          kind: "pipe",
          shape: "straight",
          initialRot: 0
          // E-W
        },
        {
          col: 5,
          row: 1,
          kind: "pipe",
          shape: "straight",
          initialRot: 0,
          locked: true
        },
        {
          col: 6,
          row: 1,
          kind: "outcome",
          outcome: {
            label: "Coerced Action",
            sublabel: "Reduced Blame",
            inputDirs: [3],
            requiredSignals: ["coercion"],
            isGoal: false,
            feedbackText: "Outside pressure hijacked the upper path! Disconnect the junction from red coercion and route downward."
          }
        },
        // Lower Deliberation bypass
        {
          col: 2,
          row: 2,
          kind: "pipe",
          shape: "straight",
          initialRot: 0
          // needs 1 (N-S)
        },
        {
          col: 2,
          row: 3,
          kind: "pipe",
          shape: "elbow",
          initialRot: 2
          // needs 0 (N-E)
        },
        {
          col: 3,
          row: 3,
          kind: "deliberation",
          deliberation: {
            title: "Handle Pressure",
            inputDirs: [3],
            initialOption: 0,
            options: [
              { label: "Give In", outDir: 2, description: "Follow the crowd." },
              { label: "Stand Firm", outDir: 1, description: "Keep your agency." }
            ]
          }
        },
        {
          col: 3,
          row: 4,
          kind: "outcome",
          outcome: {
            label: "Conformity",
            sublabel: "Crowd Rules",
            inputDirs: [0],
            requiredSignals: ["reflection"],
            isGoal: false,
            feedbackText: "Tap the Handle Pressure gate to switch from Give In to Stand Firm!"
          }
        },
        {
          col: 4,
          row: 3,
          kind: "pipe",
          shape: "straight",
          initialRot: 1
          // needs 0 (E-W)
        },
        {
          col: 5,
          row: 3,
          kind: "pipe",
          shape: "straight",
          initialRot: 1
          // needs 0 (E-W)
        },
        {
          col: 6,
          row: 3,
          kind: "outcome",
          outcome: {
            label: "Accountable Choice",
            sublabel: "Uncoerced",
            inputDirs: [3],
            requiredSignals: ["reflection", "habit"],
            isGoal: true,
            forbidCoercion: true
          }
        }
      ],
      summary: {
        chainBadges: [
          { label: "Peer Pressure Blocked", color: "#ff4d5a" },
          { label: "Reflection + Habit", color: "#ffe680" },
          { label: "Stand Firm", color: "#38d9f5" },
          { label: "Accountable Choice", color: "#4ade80" }
        ],
        takeawayTitle: "Coercion Shrinks Freedom\u2014Rerouting Reclaims It",
        takeawayBody: "Compatibilists draw a bright line between internal causes (your own values) and External Coercion (force or pressure). When someone truly forces your hand, moral responsibility decreases\u2014but noticing pressure lets you deliberately choose another path.",
        reflectionPrompt: "Discuss together: When have you felt peer pressure, and what helped you step back and choose for yourself?"
      }
    },
    // =========================================================================
    // LEVEL 5: REAL-WORLD INTEGRATION — THE GROUP PROJECT DILEMMA
    // =========================================================================
    {
      id: "level_5_realworld",
      index: 4,
      title: "The Group Project",
      subtitle: "Real-World Character Growth",
      conceptId: "character_growth",
      secondaryConceptId: "compatibilism",
      cols: 7,
      rows: 5,
      objectiveText: "Combine Clock Pressure, Past Honesty & Team Values through both Gates to Speak Up & Grow.",
      introTitle: "Real-World Dilemma: 10 Minutes to Present",
      introBody: "You just spotted a factual error in your team\u2019s science slides right before class! Social Fear is already active above\u2014combine Environment, Habit, and Reflection, then steer through both Deliberation Gates to own the mistake and fix it together.",
      tiles: [
        {
          col: 0,
          row: 0,
          kind: "origin",
          origin: { signal: "environment", label: "Environment", sublabel: "10 Min Left", outDirs: [1] }
        },
        {
          col: 1,
          row: 0,
          kind: "pipe",
          shape: "elbow",
          initialRot: 0
          // needs 2 (W-S)
        },
        {
          col: 1,
          row: 1,
          kind: "pipe",
          shape: "straight",
          initialRot: 0
          // needs 1 (N-S)
        },
        {
          col: 0,
          row: 2,
          kind: "origin",
          origin: { signal: "habit", label: "Habit", sublabel: "Past Honesty", outDirs: [1] }
        },
        {
          col: 1,
          row: 2,
          kind: "pipe",
          shape: "tee",
          initialRot: 2
          // needs 0 (N-E-W)
        },
        {
          col: 0,
          row: 4,
          kind: "origin",
          origin: { signal: "reflection", label: "Reflection", sublabel: "Team Values", outDirs: [1] }
        },
        {
          col: 1,
          row: 4,
          kind: "pipe",
          shape: "straight",
          initialRot: 1
          // needs 0 (E-W)
        },
        {
          col: 2,
          row: 4,
          kind: "pipe",
          shape: "elbow",
          initialRot: 1
          // needs 3 (W-N)
        },
        {
          col: 2,
          row: 3,
          kind: "pipe",
          shape: "straight",
          initialRot: 0
          // needs 1 (N-S)
        },
        {
          col: 2,
          row: 2,
          kind: "pipe",
          shape: "tee",
          initialRot: 0
          // needs 2 (E-S-W)
        },
        // Deliberation Gate #1
        {
          col: 3,
          row: 2,
          kind: "deliberation",
          deliberation: {
            title: "Face Mistake",
            inputDirs: [3],
            initialOption: 0,
            options: [
              { label: "Hide Error", outDir: 0, description: "Hope nobody notices." },
              { label: "Own It", outDir: 1, description: "Tell your teammates." }
            ]
          }
        },
        // Active Coercion branch above Gate #1
        {
          col: 3,
          row: 0,
          kind: "coercion",
          coercion: {
            label: "Social Fear",
            outDirs: [2],
            initiallyActive: true
          }
        },
        {
          col: 3,
          row: 1,
          kind: "pipe",
          shape: "tee",
          initialRot: 1,
          // N-E-S
          locked: true
        },
        {
          col: 4,
          row: 1,
          kind: "pipe",
          shape: "straight",
          initialRot: 0,
          locked: true
        },
        {
          col: 5,
          row: 1,
          kind: "outcome",
          outcome: {
            label: "Silent Regret",
            sublabel: "Fear Won",
            inputDirs: [3],
            requiredSignals: ["coercion"],
            isGoal: false,
            feedbackText: "Social Fear pulls toward hiding the error. Flip Face Mistake to Own It!"
          }
        },
        // Bridge to Deliberation Gate #2
        {
          col: 4,
          row: 2,
          kind: "pipe",
          shape: "straight",
          initialRot: 1
          // needs 0 (E-W)
        },
        {
          col: 5,
          row: 2,
          kind: "deliberation",
          deliberation: {
            title: "Team Action",
            inputDirs: [3],
            initialOption: 0,
            options: [
              { label: "Blame", outDir: 2, description: "Point fingers." },
              { label: "Fix Together", outDir: 1, description: "Solve it as a team." }
            ]
          }
        },
        {
          col: 5,
          row: 3,
          kind: "pipe",
          shape: "straight",
          initialRot: 1,
          locked: true
        },
        {
          col: 5,
          row: 4,
          kind: "outcome",
          outcome: {
            label: "Broken Trust",
            sublabel: "Blame Game",
            inputDirs: [0],
            requiredSignals: ["environment"],
            isGoal: false,
            feedbackText: "Blaming hurts the team. Tap Team Action to choose Fix Together!"
          }
        },
        // Final Goal
        {
          col: 6,
          row: 2,
          kind: "outcome",
          outcome: {
            label: "Speak Up & Grow",
            sublabel: "Character Growth",
            inputDirs: [3],
            requiredSignals: ["environment", "habit", "reflection"],
            isGoal: true,
            forbidCoercion: true
          }
        }
      ],
      summary: {
        chainBadges: [
          { label: "Time Pressure", color: "#38d9f5" },
          { label: "Past Honesty", color: "#b37aff" },
          { label: "Team Values", color: "#ffe680" },
          { label: "Own It + Fix Together", color: "#4ade80" }
        ],
        takeawayTitle: "Today\u2019s Choice Builds Tomorrow\u2019s Character",
        takeawayBody: "Even under a ticking clock and social nerves, speaking up and fixing a mistake together turns reflection into a stronger habit for next time. That feedback loop\u2014from deliberation to habit\u2014is how character grows!",
        reflectionPrompt: 'Family / Class Challenge: Next time you face a tough choice at school or home, pause and ask: "Which habit am I strengthening right now?"'
      }
    }
  ];

  // src/simulation.ts
  var DIR_DX = { 0: 0, 1: 1, 2: 0, 3: -1 };
  var DIR_DY = { 0: -1, 1: 0, 2: 1, 3: 0 };
  function oppositeDir(d) {
    return (d + 2) % 4;
  }
  var BASE_PIPE_PORTS = {
    straight: [1, 3],
    elbow: [0, 1],
    tee: [0, 1, 3],
    cross: [0, 1, 2, 3]
  };
  function getTileOutputPorts(tile) {
    if (tile.kind === "origin" && tile.origin) {
      return tile.origin.outDirs;
    }
    if (tile.kind === "coercion" && tile.coercion) {
      return tile.coercionActive ? tile.coercion.outDirs : [];
    }
    if (tile.kind === "pipe" && tile.shape) {
      const base = BASE_PIPE_PORTS[tile.shape];
      return base.map((d) => (d + tile.rotation) % 4);
    }
    if (tile.kind === "deliberation" && tile.deliberation) {
      const opt = tile.deliberation.options[tile.selectedOption];
      return [opt.outDir];
    }
    return [];
  }
  function getTileInputPorts(tile) {
    if (tile.kind === "pipe" && tile.shape) {
      const base = BASE_PIPE_PORTS[tile.shape];
      return base.map((d) => (d + tile.rotation) % 4);
    }
    if (tile.kind === "deliberation" && tile.deliberation) {
      return tile.deliberation.inputDirs;
    }
    if (tile.kind === "outcome" && tile.outcome) {
      return tile.outcome.inputDirs;
    }
    return [];
  }
  function getTileAllPorts(tile) {
    const set = /* @__PURE__ */ new Set();
    for (const d of getTileInputPorts(tile)) set.add(d);
    for (const d of getTileOutputPorts(tile)) set.add(d);
    if (tile.kind === "deliberation" && tile.deliberation) {
      for (const opt of tile.deliberation.options) set.add(opt.outDir);
    }
    return Array.from(set);
  }
  function createGridFromLevel(level) {
    const grid = [];
    for (let r = 0; r < level.rows; r++) {
      const row = [];
      for (let c = 0; c < level.cols; c++) {
        row.push({
          col: c,
          row: r,
          kind: "empty",
          rotation: 0,
          visualAngle: 0,
          locked: false,
          coercionClamped: false,
          selectedOption: 0,
          coercionActive: false,
          signals: /* @__PURE__ */ new Set(),
          powered: false,
          satisfied: false,
          pulsePhase: (c * 0.37 + r * 0.61) % 1
        });
      }
      grid.push(row);
    }
    for (const def of level.tiles) {
      if (def.row < 0 || def.row >= level.rows || def.col < 0 || def.col >= level.cols) continue;
      const rot = ((def.initialRot ?? 0) % 4 + 4) % 4;
      const tile = grid[def.row][def.col];
      tile.kind = def.kind;
      tile.shape = def.shape;
      tile.rotation = rot;
      tile.visualAngle = rot * Math.PI / 2;
      tile.locked = Boolean(def.locked);
      tile.origin = def.origin;
      tile.deliberation = def.deliberation;
      tile.selectedOption = def.deliberation?.initialOption ?? 0;
      tile.outcome = def.outcome;
      tile.coercion = def.coercion;
      tile.coercionActive = Boolean(def.coercion?.initiallyActive);
      tile.tutorialStep = def.tutorialStep;
    }
    return grid;
  }
  function evaluateCircuit(grid) {
    const rows = grid.length;
    const cols = rows > 0 ? grid[0].length : 0;
    let totalActiveTiles = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const t = grid[r][c];
        t.signals.clear();
        t.powered = false;
        t.satisfied = false;
        if (t.kind !== "empty") totalActiveTiles++;
      }
    }
    const queue = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const t = grid[r][c];
        if (t.kind === "origin" && t.origin) {
          t.signals.add(t.origin.signal);
          t.powered = true;
          queue.push({ col: c, row: r, signal: t.origin.signal });
        } else if (t.kind === "coercion" && t.coercion && t.coercionActive) {
          t.signals.add("coercion");
          t.powered = true;
          queue.push({ col: c, row: r, signal: "coercion" });
        }
      }
    }
    const edgeMap = /* @__PURE__ */ new Map();
    while (queue.length > 0) {
      const item = queue.shift();
      const src = grid[item.row][item.col];
      const outPorts = getTileOutputPorts(src);
      for (const dir of outPorts) {
        const nc = item.col + DIR_DX[dir];
        const nr = item.row + DIR_DY[dir];
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const dst = grid[nr][nc];
        if (dst.kind === "empty") continue;
        const dstInputs = getTileInputPorts(dst);
        if (!dstInputs.includes(oppositeDir(dir))) continue;
        const edgeKey = `${item.col},${item.row}->${nc},${nr}`;
        let edge = edgeMap.get(edgeKey);
        if (!edge) {
          edge = { fromCol: item.col, fromRow: item.row, toCol: nc, toRow: nr, signals: [] };
          edgeMap.set(edgeKey, edge);
        }
        if (!edge.signals.includes(item.signal)) {
          edge.signals.push(item.signal);
        }
        if (!dst.signals.has(item.signal)) {
          dst.signals.add(item.signal);
          dst.powered = true;
          if (dst.kind === "pipe" || dst.kind === "deliberation") {
            queue.push({ col: nc, row: nr, signal: item.signal });
          }
        }
      }
    }
    let poweredCount = 0;
    let goalTotal = 0;
    let goalMet = 0;
    let nonGoalTriggered = null;
    let coercionContaminatedGoal = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const t = grid[r][c];
        if (t.powered) poweredCount++;
        if (t.kind === "outcome" && t.outcome) {
          const hasAllRequired = t.outcome.requiredSignals.every((sig) => t.signals.has(sig));
          const hasCoercion = t.signals.has("coercion");
          const blockedByCoercion = Boolean(t.outcome.forbidCoercion) && hasCoercion;
          if (t.outcome.isGoal) {
            goalTotal++;
            if (hasAllRequired && !blockedByCoercion) {
              t.satisfied = true;
              goalMet++;
            } else if (hasAllRequired && blockedByCoercion) {
              coercionContaminatedGoal = true;
            }
          } else {
            if (hasAllRequired) {
              t.satisfied = true;
              const hasPlayerSignal = t.signals.has("genetics") || t.signals.has("environment") || t.signals.has("habit") || t.signals.has("reflection");
              if (hasPlayerSignal) {
                nonGoalTriggered = t;
              }
            }
          }
        }
      }
    }
    const completionRatio = totalActiveTiles > 0 ? Math.min(1, poweredCount / Math.max(1, totalActiveTiles - 1)) : 0;
    return {
      poweredCount,
      totalActiveTiles,
      completionRatio,
      goalSatisfied: goalTotal > 0 && goalMet === goalTotal,
      nonGoalTriggered,
      coercionContaminatedGoal,
      edges: Array.from(edgeMap.values())
    };
  }

  // src/renderer.ts
  var BrassClockworkRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    sparks = [];
    expansionProgress = 0;
    // smoothly animates with levelIndex (0..4)
    targetExpansion = 0;
    coercionFlash = 0;
    solveFlash = 0;
    metrics = {
      tileSize: 96,
      originX: 160,
      originY: 120,
      boardW: 600,
      boardH: 400
    };
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("2D canvas context unavailable");
      this.ctx = context;
      this.resize();
    }
    resize() {
      const rect = this.canvas.parentElement?.getBoundingClientRect();
      this.width = Math.max(320, Math.round(rect?.width || window.innerWidth));
      this.height = Math.max(320, Math.round(rect?.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    getMetrics() {
      return this.metrics;
    }
    setExpansionLevel(levelIndex) {
      this.targetExpansion = Math.max(0, Math.min(4, levelIndex));
    }
    triggerCoercionFlash() {
      this.coercionFlash = 1;
    }
    triggerSolveFlash() {
      this.solveFlash = 1;
    }
    spawnSparks(col, row, color, count = 14, speed = 110) {
      const cx = this.metrics.originX + (col + 0.5) * this.metrics.tileSize;
      const cy = this.metrics.originY + (row + 0.5) * this.metrics.tileSize;
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const spd = speed * (0.45 + Math.random() * 0.75);
        this.sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.3,
          color,
          size: 1.8 + Math.random() * 2.4
        });
      }
    }
    screenToGrid(clientX, clientY, cols, rows) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const col = Math.floor((x - this.metrics.originX) / this.metrics.tileSize);
      const row = Math.floor((y - this.metrics.originY) / this.metrics.tileSize);
      if (col < 0 || col >= cols || row < 0 || row >= rows) return null;
      return { col, row };
    }
    step(dt, grid) {
      this.time += dt;
      this.expansionProgress += (this.targetExpansion - this.expansionProgress) * Math.min(1, dt * 3.5);
      this.coercionFlash = Math.max(0, this.coercionFlash - dt * 1.4);
      this.solveFlash = Math.max(0, this.solveFlash - dt * 0.9);
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          const t = grid[r][c];
          const target = t.rotation * Math.PI / 2;
          let diff = target - t.visualAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          t.visualAngle += diff * Math.min(1, dt * 16);
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
        }
      }
    }
    computeMetrics(cols, rows) {
      const isNarrow = this.width < 640;
      const isShort = this.height < 460;
      const topSafe = isShort ? 58 : isNarrow ? 112 : 86;
      const bottomSafe = isShort ? 56 : isNarrow ? 104 : 96;
      const sideSafe = isNarrow ? 16 : 56;
      const availW = Math.max(220, this.width - sideSafe * 2);
      const availH = Math.max(180, this.height - topSafe - bottomSafe);
      const tileSize = Math.floor(Math.min(availW / cols, availH / rows, 118));
      const boardW = tileSize * cols;
      const boardH = tileSize * rows;
      const originX = Math.round((this.width - boardW) / 2);
      const originY = Math.round(topSafe + (availH - boardH) / 2);
      this.metrics = { tileSize, originX, originY, boardW, boardH };
      return this.metrics;
    }
    render(level, grid, sim, hoverTile, selectedTile, activeTutorialStep, isTitle) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      this.computeMetrics(level.cols, level.rows);
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      bgGrad.addColorStop(0, "#16203a");
      bgGrad.addColorStop(0.55, "#0e1427");
      bgGrad.addColorStop(1, "#070a14");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
      this.drawBlueprintBackdrop(ctx, w, h, sim.completionRatio);
      this.drawEdgeClockwork(ctx, w, h, sim.completionRatio, isTitle);
      this.drawBoardPlate(ctx, level);
      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols; c++) {
          const tile = grid[r][c];
          if (tile.kind !== "empty" && tile.kind !== "pipe") continue;
          const isHovered = hoverTile?.col === c && hoverTile?.row === r;
          const isSelected = selectedTile?.col === c && selectedTile?.row === r;
          const isTutorialTarget = activeTutorialStep !== null && tile.tutorialStep === activeTutorialStep && !sim.goalSatisfied;
          this.drawTile(ctx, tile, isHovered, isSelected, isTutorialTarget);
        }
      }
      this.drawFlowingLightPackets(ctx, sim.edges);
      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols; c++) {
          const tile = grid[r][c];
          if (tile.kind === "empty" || tile.kind === "pipe") continue;
          const isHovered = hoverTile?.col === c && hoverTile?.row === r;
          const isSelected = selectedTile?.col === c && selectedTile?.row === r;
          const isTutorialTarget = activeTutorialStep !== null && tile.tutorialStep === activeTutorialStep && !sim.goalSatisfied;
          this.drawTile(ctx, tile, isHovered, isSelected, isTutorialTarget);
        }
      }
      for (const s of this.sparks) {
        const alpha = Math.max(0, 1 - s.life / s.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (this.coercionFlash > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 58, 76, ${this.coercionFlash * 0.22})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      if (this.solveFlash > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 224, 128, ${this.solveFlash * 0.16})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }
    drawBlueprintBackdrop(ctx, w, h, harmony) {
      ctx.save();
      ctx.strokeStyle = "rgba(130, 165, 220, 0.045)";
      ctx.lineWidth = 1;
      const step = 48;
      ctx.beginPath();
      for (let x = w % step / 2; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = h % step / 2; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      const cx = w * 0.5;
      const cy = h * 0.5;
      const baseR = Math.min(w, h) * 0.34;
      ctx.strokeStyle = `rgba(218, 178, 102, ${0.07 + harmony * 0.08})`;
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, baseR + i * 54, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawEdgeClockwork(ctx, w, h, harmony, isTitle) {
      const exp = isTitle ? 2.5 : this.expansionProgress;
      const spinSpeed = 0.18 + harmony * 0.35;
      const cornerGears = [
        { x: 0, y: 0, r: 58 + exp * 12, teeth: 14, dir: 1, minExp: -1 },
        { x: w, y: 0, r: 54 + exp * 11, teeth: 12, dir: -1, minExp: -1 },
        { x: 0, y: h, r: 62 + exp * 12, teeth: 16, dir: -1, minExp: -1 },
        { x: w, y: h, r: 58 + exp * 12, teeth: 14, dir: 1, minExp: -1 },
        // Secondary interlocking edge gears that snap in as levels advance
        { x: 74 + exp * 10, y: 12, r: 34, teeth: 10, dir: -1.4, minExp: 0.5 },
        { x: w - 74 - exp * 10, y: h - 12, r: 36, teeth: 10, dir: -1.4, minExp: 0.5 },
        { x: 14, y: h * 0.5, r: 44, teeth: 12, dir: 1.1, minExp: 1.5 },
        { x: w - 14, y: h * 0.5, r: 44, teeth: 12, dir: -1.1, minExp: 1.5 },
        { x: w * 0.25, y: h - 4, r: 32, teeth: 10, dir: 1.3, minExp: 2.5 },
        { x: w * 0.75, y: 4, r: 32, teeth: 10, dir: -1.3, minExp: 2.5 }
      ];
      for (const g of cornerGears) {
        const vis = Math.max(0, Math.min(1, exp - g.minExp));
        if (vis <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha = 0.28 + vis * 0.32;
        this.drawBrassGear(
          ctx,
          g.x,
          g.y,
          g.r * (0.65 + 0.35 * vis),
          g.teeth,
          this.time * spinSpeed * g.dir,
          harmony
        );
        ctx.restore();
      }
      ctx.save();
      const traceAlpha = 0.16 + harmony * 0.35 + this.solveFlash * 0.35;
      ctx.strokeStyle = `rgba(245, 190, 88, ${traceAlpha})`;
      ctx.lineWidth = 2;
      const inset = 10;
      const span = Math.min(w * 0.36, 90 + exp * 55);
      ctx.beginPath();
      ctx.moveTo(inset, inset + span * 0.65);
      ctx.lineTo(inset, inset);
      ctx.lineTo(inset + span, inset);
      ctx.moveTo(w - inset, h - inset - span * 0.65);
      ctx.lineTo(w - inset, h - inset);
      ctx.lineTo(w - inset - span, h - inset);
      ctx.moveTo(w - inset - span, inset);
      ctx.lineTo(w - inset, inset);
      ctx.lineTo(w - inset, inset + span * 0.65);
      ctx.moveTo(inset + span, h - inset);
      ctx.lineTo(inset, h - inset);
      ctx.lineTo(inset, h - inset - span * 0.65);
      ctx.stroke();
      ctx.fillStyle = harmony > 0.5 ? "#ffe680" : "#38d9f5";
      for (const [px, py] of [
        [inset + span, inset],
        [w - inset - span, inset],
        [inset + span, h - inset],
        [w - inset - span, h - inset]
      ]) {
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawBrassGear(ctx, x, y, radius, teeth, angle, harmony) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      const outerR = radius;
      const innerR = radius * 0.84;
      const step = Math.PI * 2 / teeth;
      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step;
        const a1 = a0 + step * 0.25;
        const a2 = a0 + step * 0.5;
        const a3 = a0 + step * 0.75;
        if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
        ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
        ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
      }
      ctx.closePath();
      const grad = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, outerR);
      grad.addColorStop(0, "#785a2a");
      grad.addColorStop(0.65, "#b68c44");
      grad.addColorStop(1, "#5d431d");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = harmony > 0.6 ? "#ffe680" : "#d8b26a";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(20, 26, 46, 0.75)";
      ctx.lineWidth = radius * 0.12;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = "#0e1427";
      ctx.fill();
      ctx.strokeStyle = "#d8b26a";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    drawBoardPlate(ctx, level) {
      const { originX, originY, boardW, boardH, tileSize } = this.metrics;
      const pad = 12;
      ctx.save();
      this.roundRect(ctx, originX - pad, originY - pad, boardW + pad * 2, boardH + pad * 2, 16);
      ctx.fillStyle = "rgba(11, 16, 32, 0.78)";
      ctx.fill();
      ctx.strokeStyle = "rgba(208, 168, 92, 0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = "rgba(180, 198, 232, 0.08)";
      ctx.lineWidth = 1;
      for (let r = 0; r <= level.rows; r++) {
        ctx.beginPath();
        ctx.moveTo(originX, originY + r * tileSize);
        ctx.lineTo(originX + boardW, originY + r * tileSize);
        ctx.stroke();
      }
      for (let c = 0; c <= level.cols; c++) {
        ctx.beginPath();
        ctx.moveTo(originX + c * tileSize, originY);
        ctx.lineTo(originX + c * tileSize, originY + boardH);
        ctx.stroke();
      }
      ctx.restore();
    }
    getCompositeSignalColor(signals) {
      if (signals.has("coercion")) return SIGNAL_COLORS.coercion.hex;
      const active = [];
      for (const s of ["genetics", "environment", "habit", "reflection"]) {
        if (signals.has(s)) active.push(s);
      }
      if (active.length === 0) return "#5c6b89";
      if (active.length === 1) return SIGNAL_COLORS[active[0]].hex;
      if (active.length >= 3) return "#ffe999";
      if (active.includes("genetics") && active.includes("environment")) return "#8be8c2";
      if (active.includes("environment") && active.includes("habit")) return "#7cb8ff";
      if (active.includes("genetics") && active.includes("habit")) return "#e288c4";
      return "#ffd670";
    }
    drawTile(ctx, tile, isHovered, isSelected, isTutorialTarget) {
      const { originX, originY, tileSize } = this.metrics;
      const x = originX + tile.col * tileSize;
      const y = originY + tile.row * tileSize;
      const cx = x + tileSize / 2;
      const cy = y + tileSize / 2;
      if (tile.kind === "empty") {
        ctx.save();
        ctx.fillStyle = "rgba(200, 165, 95, 0.09)";
        ctx.beginPath();
        ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      if (isHovered || isSelected) {
        ctx.save();
        this.roundRect(ctx, x + 3, y + 3, tileSize - 6, tileSize - 6, 10);
        ctx.fillStyle = isSelected ? "rgba(255, 224, 128, 0.13)" : "rgba(255, 224, 128, 0.08)";
        ctx.fill();
        ctx.strokeStyle = isSelected ? "rgba(255, 230, 128, 0.75)" : "rgba(218, 178, 102, 0.48)";
        ctx.lineWidth = isSelected ? 2 : 1.4;
        ctx.stroke();
        ctx.restore();
      }
      if (isTutorialTarget) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 5.2);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 230, 128, ${0.45 + pulse * 0.5})`;
        ctx.lineWidth = 2.8;
        ctx.shadowColor = "#ffe680";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(cx, cy, tileSize * (0.4 + pulse * 0.05), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (tile.kind === "pipe") {
        this.drawPipeTile(ctx, tile, cx, cy, tileSize);
      } else if (tile.kind === "origin") {
        this.drawOriginTile(ctx, tile, cx, cy, tileSize);
      } else if (tile.kind === "deliberation") {
        this.drawDeliberationTile(ctx, tile, cx, cy, tileSize);
      } else if (tile.kind === "outcome") {
        this.drawOutcomeTile(ctx, tile, cx, cy, tileSize);
      } else if (tile.kind === "coercion") {
        this.drawCoercionTile(ctx, tile, cx, cy, tileSize);
      }
    }
    drawPipeTile(ctx, tile, cx, cy, size) {
      const powered = tile.powered;
      const sigColor = this.getCompositeSignalColor(tile.signals);
      const isCoerced = tile.coercionClamped || tile.signals.has("coercion");
      ctx.save();
      ctx.translate(cx, cy);
      if (!tile.locked && !tile.coercionClamped) {
        ctx.save();
        ctx.globalAlpha = powered ? 0.5 : 0.28;
        this.drawBrassGear(ctx, 0, 0, size * 0.34, 8, tile.visualAngle, powered ? 0.8 : 0.2);
        ctx.restore();
      }
      ctx.rotate(tile.visualAngle);
      const half = size * 0.5;
      const pipeOuter = Math.max(10, size * 0.19);
      const pipeInner = Math.max(4, size * 0.085);
      const baseDirs = tile.shape === "straight" ? [1, 3] : tile.shape === "elbow" ? [0, 1] : tile.shape === "tee" ? [0, 1, 3] : [0, 1, 2, 3];
      ctx.lineCap = "butt";
      ctx.strokeStyle = isCoerced ? "#8a2b36" : tile.locked ? "#6b6356" : "#a88342";
      ctx.lineWidth = pipeOuter;
      for (const d of baseDirs) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
      }
      ctx.strokeStyle = "#101729";
      ctx.lineWidth = pipeOuter * 0.62;
      for (const d of baseDirs) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
      }
      ctx.strokeStyle = powered ? sigColor : "rgba(130, 152, 190, 0.28)";
      ctx.lineWidth = powered ? pipeInner : pipeInner * 0.7;
      if (powered) {
        ctx.shadowColor = sigColor;
        ctx.shadowBlur = 12;
      }
      for (const d of baseDirs) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, pipeOuter * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = isCoerced ? "#581922" : tile.locked ? "#3e3d42" : "#73582a";
      ctx.fill();
      ctx.strokeStyle = isCoerced ? "#ff4d5a" : powered ? sigColor : "#d4ae64";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, pipeInner * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = powered ? sigColor : "#25314d";
      ctx.fill();
      if (tile.coercionClamped) {
        ctx.strokeStyle = "#ff4d5a";
        ctx.lineWidth = 2.4;
        const r = size * 0.27;
        ctx.beginPath();
        ctx.moveTo(-r, -r);
        ctx.lineTo(r, r);
        ctx.moveTo(r, -r);
        ctx.lineTo(-r, r);
        ctx.stroke();
      } else if (tile.locked) {
        ctx.fillStyle = "#b9b4a8";
        for (const [rx, ry] of [
          [-pipeOuter * 0.45, -pipeOuter * 0.45],
          [pipeOuter * 0.45, -pipeOuter * 0.45],
          [-pipeOuter * 0.45, pipeOuter * 0.45],
          [pipeOuter * 0.45, pipeOuter * 0.45]
        ]) {
          ctx.beginPath();
          ctx.arc(rx, ry, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    drawOriginTile(ctx, tile, cx, cy, size) {
      const origin = tile.origin;
      const meta = SIGNAL_COLORS[origin.signal];
      const half = size * 0.5;
      const r = size * 0.38;
      ctx.save();
      ctx.translate(cx, cy);
      for (const d of origin.outDirs) {
        ctx.strokeStyle = "#a88342";
        ctx.lineWidth = size * 0.18;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
        ctx.strokeStyle = meta.hex;
        ctx.lineWidth = size * 0.08;
        ctx.shadowColor = meta.hex;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      const pulse = 0.85 + 0.15 * Math.sin(this.time * 3.2 + tile.pulsePhase * 6);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      grad.addColorStop(0, "#1e2845");
      grad.addColorStop(1, "#0d1324");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = meta.hex;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = meta.hex;
      ctx.shadowBlur = 12 * pulse;
      ctx.stroke();
      ctx.shadowBlur = 0;
      const fontSize = Math.max(8, Math.min(11, Math.floor(size * 0.11)));
      const maxTextW = r * 1.68;
      ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = "#f8f5ec";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(origin.label.toUpperCase(), 0, origin.sublabel ? -fontSize * 0.5 : 0, maxTextW);
      if (origin.sublabel) {
        ctx.font = `600 ${Math.max(8, fontSize - 1.5)}px "Chakra Petch", sans-serif`;
        ctx.fillStyle = meta.hex;
        ctx.fillText(origin.sublabel, 0, fontSize * 0.68, maxTextW);
      }
      ctx.restore();
    }
    drawDeliberationTile(ctx, tile, cx, cy, size) {
      const delib = tile.deliberation;
      const activeOpt = delib.options[tile.selectedOption];
      const half = size * 0.5;
      const powered = tile.powered;
      const sigColor = this.getCompositeSignalColor(tile.signals);
      ctx.save();
      ctx.translate(cx, cy);
      const allPorts = getTileAllPorts(tile);
      const outPorts = getTileOutputPorts(tile);
      for (const d of allPorts) {
        const isOut = delib.options.some((o) => o.outDir === d);
        const isActiveOut = outPorts.includes(d);
        const isIn = delib.inputDirs.includes(d);
        ctx.strokeStyle = isActiveOut || isIn ? "#c69e54" : "rgba(130, 145, 175, 0.25)";
        ctx.lineWidth = size * 0.17;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
        if (isIn && powered || isActiveOut && powered) {
          ctx.strokeStyle = sigColor;
          ctx.lineWidth = size * 0.08;
          ctx.shadowColor = sigColor;
          ctx.shadowBlur = 11;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
          ctx.stroke();
          ctx.shadowBlur = 0;
        } else if (isOut && isActiveOut) {
          ctx.strokeStyle = "#67e8f9";
          ctx.lineWidth = size * 0.055;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
          ctx.stroke();
        }
      }
      const r = size * 0.37;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fillStyle = "#131d36";
      ctx.fill();
      ctx.strokeStyle = powered ? "#67e8f9" : "#d8b26a";
      ctx.lineWidth = 2.6;
      ctx.shadowColor = powered ? "#38d9f5" : "rgba(216, 178, 106, 0.4)";
      ctx.shadowBlur = powered ? 14 : 6;
      ctx.stroke();
      ctx.shadowBlur = 0;
      const adx = DIR_DX[activeOpt.outDir];
      const ady = DIR_DY[activeOpt.outDir];
      ctx.fillStyle = "#ffe680";
      ctx.beginPath();
      ctx.arc(adx * r * 0.66, ady * r * 0.66, 3.6, 0, Math.PI * 2);
      ctx.fill();
      const fontSize = Math.max(9, Math.min(11, Math.floor(size * 0.115)));
      ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
      const labelText = activeOpt.label;
      const textW = ctx.measureText(labelText).width;
      const pillW = Math.min(size * 0.94, textW + 12);
      const pillH = fontSize + 7;
      this.roundRect(ctx, -pillW / 2, -pillH / 2, pillW, pillH, 5);
      ctx.fillStyle = "rgba(10, 18, 36, 0.94)";
      ctx.fill();
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(labelText, 0, 0.5);
      const tiny = Math.max(7, fontSize - 2.5);
      ctx.font = `600 ${tiny}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = "rgba(255, 230, 128, 0.85)";
      ctx.fillText("SWITCH", 0, pillH * 0.82);
      ctx.restore();
    }
    drawOutcomeTile(ctx, tile, cx, cy, size) {
      const out = tile.outcome;
      const half = size * 0.5;
      const satisfied = tile.satisfied;
      const isGoal = out.isGoal;
      const hasCoercion = tile.signals.has("coercion");
      const borderCol = satisfied ? isGoal ? "#4ade80" : "#f97316" : hasCoercion && out.forbidCoercion ? "#ff4d5a" : isGoal ? "#d8b26a" : "#64748b";
      ctx.save();
      ctx.translate(cx, cy);
      for (const d of out.inputDirs) {
        ctx.strokeStyle = isGoal ? "#a88342" : "#52607a";
        ctx.lineWidth = size * 0.18;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
        if (tile.powered) {
          const sc = this.getCompositeSignalColor(tile.signals);
          ctx.strokeStyle = sc;
          ctx.lineWidth = size * 0.08;
          ctx.shadowColor = sc;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }
      const boxW = size * 0.86;
      const boxH = size * 0.78;
      this.roundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 10);
      ctx.fillStyle = satisfied ? isGoal ? "rgba(20, 62, 46, 0.94)" : "rgba(66, 32, 18, 0.92)" : "rgba(15, 22, 42, 0.94)";
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = satisfied ? 3 : 2;
      if (satisfied) {
        ctx.shadowColor = borderCol;
        ctx.shadowBlur = 16;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      const fontSize = Math.max(8, Math.min(11, Math.floor(size * 0.115)));
      ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = satisfied ? "#ffffff" : isGoal ? "#f8f2e2" : "#cbd5e1";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const words = out.label.split(" ");
      if (words.length >= 2) {
        const mid = Math.ceil(words.length / 2);
        const line1 = words.slice(0, mid).join(" ");
        const line2 = words.slice(mid).join(" ");
        ctx.fillText(line1, 0, -boxH * 0.2);
        ctx.fillText(line2, 0, -boxH * 0.2 + fontSize + 2);
      } else {
        ctx.fillText(out.label, 0, -boxH * 0.14);
      }
      const reqs = out.requiredSignals;
      const pipSpacing = Math.min(15, (boxW - 16) / Math.max(1, reqs.length));
      const startX = -((reqs.length - 1) * pipSpacing) / 2;
      const pipY = boxH * 0.26;
      reqs.forEach((sig, i) => {
        const met = tile.signals.has(sig);
        const col = SIGNAL_COLORS[sig].hex;
        ctx.beginPath();
        ctx.arc(startX + i * pipSpacing, pipY, met ? 4.4 : 3.6, 0, Math.PI * 2);
        ctx.fillStyle = met ? col : "rgba(255,255,255,0.12)";
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      });
      ctx.restore();
    }
    drawCoercionTile(ctx, tile, cx, cy, size) {
      const cfg = tile.coercion;
      const active = tile.coercionActive;
      const half = size * 0.5;
      const r = size * 0.34;
      ctx.save();
      ctx.translate(cx, cy);
      for (const d of cfg.outDirs) {
        ctx.strokeStyle = active ? "#8f2532" : "rgba(130, 145, 175, 0.25)";
        ctx.lineWidth = size * 0.17;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
        if (active) {
          ctx.strokeStyle = "#ff4d5a";
          ctx.lineWidth = size * 0.08;
          ctx.shadowColor = "#ff4d5a";
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }
      ctx.beginPath();
      const sides = 6;
      for (let i = 0; i < sides; i++) {
        const a = Math.PI * 2 * i / sides - Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = active ? "#3b1019" : "#181e30";
      ctx.fill();
      ctx.strokeStyle = active ? "#ff4d5a" : "#64748b";
      ctx.lineWidth = active ? 2.8 : 1.8;
      if (active) {
        ctx.shadowColor = "#ff4d5a";
        ctx.shadowBlur = 14 + 4 * Math.sin(this.time * 7);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      const fontSize = Math.max(8, Math.min(10.5, Math.floor(size * 0.11)));
      ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = active ? "#ffd5d9" : "#94a3b8";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const parts = cfg.label.split(" ");
      if (parts.length >= 2) {
        ctx.fillText(parts[0].toUpperCase(), 0, -fontSize * 0.52);
        ctx.fillText(parts.slice(1).join(" ").toUpperCase(), 0, fontSize * 0.58);
      } else {
        ctx.fillText(cfg.label.toUpperCase(), 0, 0);
      }
      ctx.restore();
    }
    drawFlowingLightPackets(ctx, edges) {
      const { originX, originY, tileSize } = this.metrics;
      ctx.save();
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const x0 = originX + (e.fromCol + 0.5) * tileSize;
        const y0 = originY + (e.fromRow + 0.5) * tileSize;
        const x1 = originX + (e.toCol + 0.5) * tileSize;
        const y1 = originY + (e.toRow + 0.5) * tileSize;
        const sig = e.signals[0];
        const col = e.signals.includes("coercion") ? SIGNAL_COLORS.coercion.hex : e.signals.length >= 3 ? "#ffe999" : SIGNAL_COLORS[sig].hex;
        for (let p = 0; p < 2; p++) {
          const t = (this.time * 0.95 + p * 0.5 + i * 0.13) % 1;
          const px = x0 + (x1 - x0) * t;
          const py = y0 + (y1 - y0) * t;
          ctx.fillStyle = col;
          ctx.shadowColor = col;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(2.6, tileSize * 0.042), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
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
  };

  // src/ui.ts
  var ClockworkUI = class {
    titleOverlay;
    hudLayer;
    modalBackdrop;
    modalCard;
    btnStart;
    btnContinue;
    hudLevelNum;
    hudLevelTitle;
    btnConcept;
    btnConceptLabel;
    conceptDot;
    btnUndo;
    btnReset;
    btnLevels;
    btnMute;
    objectiveText;
    controlsHint;
    feedbackToast;
    callbacks;
    modalOpen = false;
    currentLevel = LEVELS[0];
    toastTimeout = null;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.titleOverlay = document.getElementById("title-overlay");
      this.hudLayer = document.getElementById("hud-layer");
      this.modalBackdrop = document.getElementById("modal-backdrop");
      this.modalCard = document.getElementById("modal-card");
      this.btnStart = document.getElementById("btn-start");
      this.btnContinue = document.getElementById("btn-continue");
      this.hudLevelNum = document.getElementById("hud-level-num");
      this.hudLevelTitle = document.getElementById("hud-level-title");
      this.btnConcept = document.getElementById("btn-concept");
      this.btnConceptLabel = document.getElementById("btn-concept-label");
      this.conceptDot = document.getElementById("concept-dot");
      this.btnUndo = document.getElementById("btn-undo");
      this.btnReset = document.getElementById("btn-reset");
      this.btnLevels = document.getElementById("btn-levels");
      this.btnMute = document.getElementById("btn-mute");
      this.objectiveText = document.getElementById("objective-text");
      this.controlsHint = document.getElementById("controls-hint");
      this.feedbackToast = document.getElementById("feedback-toast");
      this.bindEvents();
      this.updatePointerHint();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.callbacks.onStart(0);
      });
      this.btnUndo.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.callbacks.onUndo();
      });
      this.btnReset.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.callbacks.onReset();
      });
      this.btnConcept.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.showConceptGlossary(this.currentLevel.conceptId);
      });
      this.btnMute.addEventListener("click", () => {
        this.callbacks.onToggleMute();
      });
      this.modalBackdrop.addEventListener("click", (ev) => {
        if (ev.target === this.modalBackdrop) {
          this.closeModal();
        }
      });
    }
    bindLevelDrawer(getSave) {
      this.btnLevels.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.showLevelSelector(getSave());
      });
    }
    updateContinueButton(save) {
      if (save.highestUnlocked > 0 && save.highestUnlocked < LEVELS.length) {
        this.btnContinue.style.display = "inline-flex";
        this.btnContinue.textContent = `Continue Dilemma ${save.highestUnlocked + 1}`;
        this.btnContinue.onclick = () => {
          this.callbacks.onUiClick();
          this.callbacks.onStart(save.highestUnlocked);
        };
      } else {
        this.btnContinue.style.display = "none";
      }
    }
    updatePointerHint() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (isCoarse) {
        this.controlsHint.textContent = "Tap brass pipes to rotate \u2022 Tap Deliberation Gates to switch values";
      } else {
        this.controlsHint.textContent = "Click pipes to rotate \u2022 Right-click CCW \u2022 Click Deliberation Gates to switch \u2022 Arrows + Space";
      }
    }
    setScreen(mode) {
      if (mode === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.hudLayer.classList.add("hidden");
      } else {
        this.titleOverlay.classList.add("hidden");
        this.hudLayer.classList.remove("hidden");
      }
    }
    updateHud(level, canUndo, muted, customObjective) {
      this.currentLevel = level;
      const concept = getConcept(level.conceptId);
      this.hudLevelNum.textContent = `Dilemma ${level.index + 1} / ${LEVELS.length}`;
      this.hudLevelTitle.textContent = level.title;
      this.btnConceptLabel.textContent = concept.shortBadge;
      this.conceptDot.style.background = concept.accentColor;
      this.conceptDot.style.boxShadow = `0 0 8px ${concept.accentColor}`;
      this.btnUndo.disabled = !canUndo;
      this.btnMute.textContent = muted ? "Muted" : "Sound On";
      this.objectiveText.textContent = customObjective ?? level.objectiveText;
    }
    showToast(message) {
      this.feedbackToast.textContent = message;
      this.feedbackToast.classList.remove("hidden");
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
      }
      this.toastTimeout = window.setTimeout(() => {
        this.feedbackToast.classList.add("hidden");
        this.toastTimeout = null;
      }, 4200);
    }
    hideToast() {
      this.feedbackToast.classList.add("hidden");
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
        this.toastTimeout = null;
      }
    }
    isModalOpen() {
      return this.modalOpen;
    }
    closeModal() {
      if (!this.modalOpen) return;
      this.modalOpen = false;
      this.modalBackdrop.classList.add("hidden");
      this.modalCard.classList.remove("alert-theme");
      this.callbacks.onModalDismissed();
    }
    openModal(html, alertTheme = false) {
      this.modalCard.innerHTML = html;
      this.modalCard.classList.toggle("alert-theme", alertTheme);
      this.modalBackdrop.classList.remove("hidden");
      this.modalOpen = true;
    }
    showIntroDialogue(level) {
      const concept = getConcept(level.conceptId);
      const secondary = level.secondaryConceptId ? getConcept(level.secondaryConceptId) : null;
      this.openModal(`
      <div class="modal-tag" style="color:${concept.accentColor}; border-color:${concept.accentColor}66">
        <span class="legend-dot" style="background:${concept.accentColor}"></span>
        Dilemma ${level.index + 1} \u2022 ${concept.term}
      </div>
      <h2 class="modal-title">${this.escape(level.introTitle)}</h2>
      <p class="modal-body">${this.escape(level.introBody)}</p>
      <div class="concept-box" style="border-left-color:${concept.accentColor}">
        <div class="concept-box-title" style="color:${concept.accentColor}">Plain-Language Definition: ${this.escape(concept.term)}</div>
        <p>${this.escape(concept.summary)}</p>
        <p><strong>Real-life example:</strong> ${this.escape(concept.everydayExample)}</p>
      </div>
      ${secondary ? `<div class="concept-box" style="border-left-color:${secondary.accentColor}">
               <div class="concept-box-title" style="color:${secondary.accentColor}">Also Exploring: ${this.escape(secondary.term)}</div>
               <p>${this.escape(secondary.summary)}</p>
             </div>` : ""}
      <div class="modal-actions">
        <button id="modal-ok-btn" class="primary-cta" type="button">Start Routing</button>
      </div>
    `);
      const okBtn = document.getElementById("modal-ok-btn");
      okBtn?.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.closeModal();
      });
    }
    showCoercionAlert(title, body, conceptId) {
      const concept = getConcept(conceptId);
      this.openModal(
        `
      <div class="modal-tag" style="color:#ff4d5a; border-color:#ff4d5a88">
        <span class="legend-dot" style="background:#ff4d5a"></span>
        Dynamic Event \u2022 External Coercion
      </div>
      <h2 class="modal-title" style="color:#ff8089">${this.escape(title)}</h2>
      <p class="modal-body">${this.escape(body)}</p>
      <div class="concept-box" style="border-left-color:#ff4d5a">
        <div class="concept-box-title" style="color:#ff8089">What is ${this.escape(concept.term)}?</div>
        <p>${this.escape(concept.summary)}</p>
        <p><strong>Everyday example:</strong> ${this.escape(concept.everydayExample)}</p>
      </div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="primary-cta" type="button">Adapt &amp; Reroute</button>
      </div>
    `,
        true
      );
      document.getElementById("modal-ok-btn")?.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.closeModal();
      });
    }
    showConceptGlossary(activeConceptId) {
      const active = getConcept(activeConceptId);
      const otherConcepts = Object.values(CONCEPTS).filter((c) => c.id !== active.id);
      const othersHtml = otherConcepts.map(
        (c) => `
      <div class="concept-box" style="border-left-color:${c.accentColor}">
        <div class="concept-box-title" style="color:${c.accentColor}">${this.escape(c.term)}</div>
        <p>${this.escape(c.summary)}</p>
      </div>`
      ).join("");
      this.openModal(`
      <div class="modal-tag" style="color:${active.accentColor}; border-color:${active.accentColor}66">
        <span class="legend-dot" style="background:${active.accentColor}"></span>
        Concept Guide (K\u201312 &amp; Family Glossary)
      </div>
      <h2 class="modal-title">${this.escape(active.term)}</h2>
      <div class="concept-box" style="border-left-color:${active.accentColor}">
        <div class="concept-box-title" style="color:${active.accentColor}">Current Focus</div>
        <p>${this.escape(active.summary)}</p>
        <p><strong>Everyday example:</strong> ${this.escape(active.everydayExample)}</p>
        <p><strong>Big question:</strong> ${this.escape(active.keyQuestion)}</p>
      </div>
      <div style="font-size:12px; text-transform:uppercase; letter-spacing:0.08em; color:var(--text-muted); margin:12px 0 8px;">
        All Philosophy Terms in Clockwork Agency
      </div>
      ${othersHtml}
      <div class="modal-actions">
        <button id="modal-ok-btn" class="primary-cta" type="button">Back to Board</button>
      </div>
    `);
      document.getElementById("modal-ok-btn")?.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.closeModal();
      });
    }
    showLevelSummary(level, moves, isFinalLevel) {
      const chainHtml = level.summary.chainBadges.map(
        (b, idx) => `<span class="chain-chip" style="border-color:${b.color}; color:${b.color}">${this.escape(b.label)}</span>` + (idx < level.summary.chainBadges.length - 1 ? `<span class="chain-arrow">\u2192</span>` : "")
      ).join("");
      this.openModal(`
      <div class="modal-tag" style="color:#4ade80; border-color:#4ade8066">
        <span class="legend-dot" style="background:#4ade80"></span>
        Circuit Harmonized \u2022 ${moves} Moves
      </div>
      <h2 class="modal-title">${this.escape(level.summary.takeawayTitle)}</h2>
      <div class="chain-row">${chainHtml}</div>
      <p class="modal-body">${this.escape(level.summary.takeawayBody)}</p>
      <div class="reflection-box">
        <strong>Reflection Prompt:</strong> ${this.escape(level.summary.reflectionPrompt)}
      </div>
      ${isFinalLevel ? `<p class="modal-body" style="color:#ffe680; font-weight:700;">
               You completed all 5 dilemmas in Clockwork Agency! Every reasoned choice strengthens your habits and character.
             </p>` : ""}
      <div class="modal-actions">
        <button id="modal-replay-btn" class="secondary-cta" type="button">Replay</button>
        <button id="modal-next-btn" class="primary-cta" type="button">
          ${isFinalLevel ? "Play Again from Start" : "Next Dilemma"}
        </button>
      </div>
    `);
      document.getElementById("modal-replay-btn")?.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.closeModal();
        this.callbacks.onReset();
      });
      document.getElementById("modal-next-btn")?.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.closeModal();
        this.callbacks.onNextLevel();
      });
    }
    showLevelSelector(save) {
      const itemsHtml = LEVELS.map((lvl) => {
        const completed = save.completedLevels.includes(lvl.index);
        const unlocked = lvl.index <= save.highestUnlocked || completed;
        const isCurrent = lvl.index === this.currentLevel.index;
        const statusText = completed ? "Solved" : unlocked ? "Open" : "Locked";
        return `
        <button class="level-item ${isCurrent ? "active" : ""}" data-lvl="${lvl.index}" ${unlocked ? "" : "disabled"} type="button">
          <div>
            <div class="level-item-title">${lvl.index + 1}. ${this.escape(lvl.title)}</div>
            <div class="level-item-sub">${this.escape(lvl.subtitle)}</div>
          </div>
          <span class="level-status ${completed ? "done" : ""}">${statusText}</span>
        </button>
      `;
      }).join("");
      this.openModal(`
      <div class="modal-tag" style="color:#d4ae64; border-color:#d4ae6466">
        <span class="legend-dot" style="background:#d4ae64"></span>
        Select a Dilemma
      </div>
      <h2 class="modal-title">Clockwork Progression</h2>
      <div class="level-list">${itemsHtml}</div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="secondary-cta" type="button">Close</button>
      </div>
    `);
      this.modalCard.querySelectorAll(".level-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.lvl);
          if (Number.isFinite(idx)) {
            this.callbacks.onUiClick();
            this.closeModal();
            this.callbacks.onSelectLevel(idx);
          }
        });
      });
      document.getElementById("modal-ok-btn")?.addEventListener("click", () => {
        this.callbacks.onUiClick();
        this.closeModal();
      });
    }
    escape(str) {
      return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestUnlocked: 0,
    completedLevels: [],
    bestMoves: {},
    seenConcepts: []
  };
  var SAVE_KEY = "clockwork_agency_save_v1";
  var ClockworkAgencyGame = class {
    canvas;
    renderer;
    audio;
    ui;
    screen = "title";
    levelIndex = 0;
    level = LEVELS[0];
    grid = [];
    simResult;
    moves = 0;
    score = 0;
    solved = false;
    coercionTriggered = false;
    paused = false;
    undoStack = [];
    hoverTile = null;
    selectedTile = null;
    lastDragTileKey = null;
    pointerDown = false;
    save = structuredClone(DEFAULT_SAVE);
    lastRafTime = 0;
    solveDelayTimer = 0;
    pendingSummary = false;
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.renderer = new BrassClockworkRenderer(this.canvas);
      this.audio = new ClockworkAudio();
      this.ui = new ClockworkUI({
        onStart: (idx) => this.startGame(idx),
        onUndo: () => this.undoMove(),
        onReset: () => this.loadLevel(this.levelIndex, false),
        onToggleMute: () => this.toggleMute(),
        onSelectLevel: (idx) => this.loadLevel(idx, true),
        onNextLevel: () => this.advanceLevel(),
        onModalDismissed: () => this.onModalClosed(),
        onUiClick: () => {
          this.audio.unlockAndStartDrone();
          this.audio.playUiClick();
        }
      });
      this.ui.bindLevelDrawer(() => this.save);
      this.grid = createGridFromLevel(this.level);
      this.simResult = evaluateCircuit(this.grid);
      this.bindInput();
      this.registerWindowHandle();
      void this.hydrateSave();
      const startLoop = () => {
        this.renderer.resize();
        this.lastRafTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
      };
      if (document.fonts && document.fonts.ready) {
        void document.fonts.ready.then(startLoop);
      } else {
        startLoop();
      }
    }
    async hydrateSave() {
      try {
        const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          const highest = Number.isFinite(raw.highestUnlocked) ? Math.max(0, Math.min(LEVELS.length - 1, Number(raw.highestUnlocked))) : 0;
          this.save = {
            ...structuredClone(DEFAULT_SAVE),
            ...raw,
            highestUnlocked: highest,
            completedLevels: Array.isArray(raw.completedLevels) ? raw.completedLevels.filter((n) => Number.isFinite(n) && n >= 0 && n < LEVELS.length) : [],
            bestMoves: raw.bestMoves && typeof raw.bestMoves === "object" ? { ...raw.bestMoves } : {},
            seenConcepts: Array.isArray(raw.seenConcepts) ? [...raw.seenConcepts] : []
          };
        }
        this.ui.updateContinueButton(this.save);
      } catch {
        this.save = structuredClone(DEFAULT_SAVE);
      }
      registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 12e3, key: SAVE_KEY });
    }
    persistSave() {
      void saveState(SAVE_KEY, this.save);
    }
    bindInput() {
      window.addEventListener("resize", () => this.renderer.resize());
      this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing" || this.ui.isModalOpen() || this.solved) return;
        this.audio.unlockAndStartDrone();
        this.pointerDown = true;
        const cell = this.renderer.screenToGrid(e.clientX, e.clientY, this.level.cols, this.level.rows);
        if (!cell) return;
        this.selectedTile = cell;
        this.lastDragTileKey = `${cell.col},${cell.row}`;
        const delta = e.button === 2 || e.shiftKey ? -1 : 1;
        this.interactWithTile(cell.col, cell.row, delta);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        const cell = this.renderer.screenToGrid(e.clientX, e.clientY, this.level.cols, this.level.rows);
        this.hoverTile = cell;
        if (!this.pointerDown || this.screen !== "playing" || this.ui.isModalOpen() || this.solved) return;
        if (!cell) return;
        const key = `${cell.col},${cell.row}`;
        if (key !== this.lastDragTileKey) {
          this.lastDragTileKey = key;
          const tile = this.grid[cell.row][cell.col];
          if (tile.kind === "pipe" && !tile.locked && !tile.coercionClamped) {
            this.interactWithTile(cell.col, cell.row, 1);
          }
        }
      });
      window.addEventListener("pointerup", () => {
        this.pointerDown = false;
        this.lastDragTileKey = null;
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.startGame(0);
          }
          return;
        }
        if (this.ui.isModalOpen()) {
          if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.ui.closeModal();
          }
          return;
        }
        if (e.key === "m" || e.key === "M") {
          this.toggleMute();
          return;
        }
        if (e.key === "z" || e.key === "Z") {
          this.undoMove();
          return;
        }
        if (e.key === "r" || e.key === "R") {
          this.loadLevel(this.levelIndex, false);
          return;
        }
        if (this.solved) return;
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
          e.preventDefault();
          if (!this.selectedTile) {
            this.selectedTile = { col: 1, row: 1 };
          } else {
            if (e.key === "ArrowUp") this.selectedTile.row = Math.max(0, this.selectedTile.row - 1);
            if (e.key === "ArrowDown") this.selectedTile.row = Math.min(this.level.rows - 1, this.selectedTile.row + 1);
            if (e.key === "ArrowLeft") this.selectedTile.col = Math.max(0, this.selectedTile.col - 1);
            if (e.key === "ArrowRight") this.selectedTile.col = Math.min(this.level.cols - 1, this.selectedTile.col + 1);
          }
          return;
        }
        if ((e.key === " " || e.key === "Enter") && this.selectedTile) {
          e.preventDefault();
          this.audio.unlockAndStartDrone();
          this.interactWithTile(this.selectedTile.col, this.selectedTile.row, e.shiftKey ? -1 : 1);
        }
      });
    }
    startGame(levelIdx = 0) {
      this.audio.unlockAndStartDrone();
      this.screen = "playing";
      this.ui.setScreen("playing");
      this.loadLevel(levelIdx, true);
    }
    loadLevel(index, showIntro) {
      const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.levelIndex = clamped;
      this.level = LEVELS[clamped];
      this.grid = createGridFromLevel(this.level);
      this.moves = 0;
      this.solved = false;
      this.pendingSummary = false;
      this.solveDelayTimer = 0;
      this.coercionTriggered = false;
      this.undoStack = [];
      this.selectedTile = null;
      this.ui.hideToast();
      this.renderer.setExpansionLevel(this.levelIndex);
      this.simResult = evaluateCircuit(this.grid);
      this.audio.setHarmony(this.simResult.completionRatio);
      this.refreshHud();
      if (showIntro) {
        this.ui.showIntroDialogue(this.level);
        if (!this.save.seenConcepts.includes(this.level.conceptId)) {
          this.save.seenConcepts.push(this.level.conceptId);
          this.persistSave();
        }
      }
    }
    advanceLevel() {
      if (this.levelIndex + 1 < LEVELS.length) {
        this.loadLevel(this.levelIndex + 1, true);
      } else {
        this.loadLevel(0, true);
      }
    }
    interactWithTile(col, row, delta) {
      const tile = this.grid[row]?.[col];
      if (!tile) return false;
      if (tile.kind === "pipe") {
        if (tile.coercionClamped) {
          this.audio.playCoercionAlert();
          this.ui.showToast("Clamped by External Coercion! Reroute around the red circuit instead.");
          return false;
        }
        if (tile.locked) {
          this.audio.playUiClick();
          this.ui.showToast("Bolted brass conduit \u2014 fixed physical law. Route around or through it!");
          return false;
        }
        this.undoStack.push({ col, row, kind: "pipe", prevRotation: tile.rotation });
        tile.rotation = (tile.rotation + delta + 4) % 4;
        this.moves++;
        this.audio.playGearClick();
        this.renderer.spawnSparks(col, row, "#f2d492", 8, 70);
        if (navigator.vibrate) navigator.vibrate(10);
        this.afterPlayerAction();
        return true;
      }
      if (tile.kind === "deliberation" && tile.deliberation) {
        this.undoStack.push({ col, row, kind: "deliberation", prevOption: tile.selectedOption });
        tile.selectedOption = tile.selectedOption === 0 ? 1 : 0;
        this.moves++;
        this.audio.playGateToggle();
        this.renderer.spawnSparks(col, row, "#67e8f9", 14, 95);
        if (navigator.vibrate) navigator.vibrate(14);
        this.afterPlayerAction();
        return true;
      }
      return false;
    }
    undoMove() {
      if (this.solved || this.undoStack.length === 0) return;
      const last = this.undoStack.pop();
      const tile = this.grid[last.row]?.[last.col];
      if (!tile) return;
      if (last.kind === "pipe" && last.prevRotation !== void 0 && !tile.coercionClamped) {
        tile.rotation = last.prevRotation;
      } else if (last.kind === "deliberation" && last.prevOption !== void 0) {
        tile.selectedOption = last.prevOption;
      }
      this.simResult = evaluateCircuit(this.grid);
      this.audio.setHarmony(this.simResult.completionRatio);
      this.refreshHud();
    }
    afterPlayerAction() {
      const prevPowered = this.simResult.poweredCount;
      this.simResult = evaluateCircuit(this.grid);
      if (this.level.coercionEvent && !this.coercionTriggered) {
        const ev = this.level.coercionEvent;
        const tileTriggerPowered = ev.triggerOnTilePowered && this.grid[ev.triggerOnTilePowered.row]?.[ev.triggerOnTilePowered.col]?.powered;
        if (this.moves >= ev.triggerAfterMoves || tileTriggerPowered) {
          this.triggerCoercionEvent();
        }
      }
      if (this.simResult.poweredCount > prevPowered) {
        this.audio.playConnectChime(this.simResult.poweredCount);
      }
      this.audio.setHarmony(this.simResult.completionRatio);
      if (this.simResult.coercionContaminatedGoal) {
        this.ui.showToast("Red Coercion is leaking into your circuit! Disconnect the coerced link to keep your choice free.");
      } else if (this.simResult.nonGoalTriggered?.outcome?.feedbackText) {
        this.ui.showToast(this.simResult.nonGoalTriggered.outcome.feedbackText);
      } else {
        this.ui.hideToast();
      }
      if (this.simResult.goalSatisfied && !this.solved) {
        this.solved = true;
        this.pendingSummary = true;
        this.solveDelayTimer = 0.65;
        this.score += Math.max(100, 300 - this.moves * 10);
        this.audio.playLevelComplete();
        this.audio.setHarmony(1);
        this.renderer.triggerSolveFlash();
        for (const row of this.grid) {
          for (const t of row) {
            if (t.kind === "outcome" && t.outcome?.isGoal) {
              this.renderer.spawnSparks(t.col, t.row, "#4ade80", 28, 155);
              this.renderer.spawnSparks(t.col, t.row, "#ffe680", 22, 120);
            }
          }
        }
        if (!this.save.completedLevels.includes(this.levelIndex)) {
          this.save.completedLevels.push(this.levelIndex);
        }
        if (this.levelIndex + 1 > this.save.highestUnlocked && this.levelIndex + 1 < LEVELS.length) {
          this.save.highestUnlocked = this.levelIndex + 1;
        }
        const prevBest = this.save.bestMoves[this.level.id];
        if (!prevBest || this.moves < prevBest) {
          this.save.bestMoves[this.level.id] = this.moves;
        }
        this.persistSave();
      }
      this.refreshHud();
    }
    triggerCoercionEvent() {
      const ev = this.level.coercionEvent;
      if (!ev) return;
      this.coercionTriggered = true;
      const node = this.grid[ev.activateNode.row]?.[ev.activateNode.col];
      if (node) {
        node.coercionActive = true;
        this.renderer.spawnSparks(node.col, node.row, SIGNAL_COLORS.coercion.hex, 24, 140);
      }
      for (const clamp of ev.clampTiles) {
        const t = this.grid[clamp.row]?.[clamp.col];
        if (t) {
          t.coercionClamped = true;
          t.locked = true;
          if (clamp.forceRot !== void 0) t.rotation = clamp.forceRot;
          this.renderer.spawnSparks(t.col, t.row, SIGNAL_COLORS.coercion.hex, 16, 110);
        }
      }
      this.simResult = evaluateCircuit(this.grid);
      this.renderer.triggerCoercionFlash();
      this.audio.playCoercionAlert();
      this.ui.showCoercionAlert(ev.alertTitle, ev.alertBody, ev.conceptId);
    }
    getActiveTutorialStep() {
      if (!this.level.isTutorial || this.solved) return null;
      const targets = [
        { col: 1, row: 0, wantRot: 2, step: 1 },
        { col: 1, row: 2, wantRot: 3, step: 2 },
        { col: 1, row: 1, wantRot: 1, step: 3 },
        { col: 2, row: 1, wantRot: 0, step: 4 }
      ];
      for (const item of targets) {
        const tile = this.grid[item.row]?.[item.col];
        if (!tile) continue;
        const isAligned = tile.shape === "straight" ? tile.rotation % 2 === item.wantRot % 2 : tile.rotation === item.wantRot;
        if (!isAligned) return item.step;
      }
      return null;
    }
    refreshHud() {
      let customObjective;
      if (this.level.isTutorial && !this.solved) {
        const step = this.getActiveTutorialStep();
        if (step === 1) {
          customObjective = "Step 1: Tap the glowing elbow pipe next to Genetics until amber energy flows downward.";
        } else if (step === 2) {
          customObjective = "Step 2: Now tap the glowing elbow pipe next to Environment to route cyan energy upward.";
        } else if (step === 3) {
          customObjective = "Step 3: Rotate the center T-junction so both amber & cyan streams merge and flow right.";
        } else if (step === 4) {
          customObjective = "Step 4: Rotate the straight pipe to complete the domino chain into Predictable Result!";
        }
      }
      this.ui.updateHud(this.level, this.undoStack.length > 0 && !this.solved, this.audio.isMuted(), customObjective);
    }
    toggleMute() {
      this.audio.toggleMute();
      this.refreshHud();
    }
    onModalClosed() {
      this.refreshHud();
    }
    stepSimulation(dt) {
      const safeDt = Math.min(0.05, Math.max(0, dt));
      this.renderer.step(safeDt, this.grid);
      if (this.pendingSummary) {
        this.solveDelayTimer -= safeDt;
        if (this.solveDelayTimer <= 0) {
          this.pendingSummary = false;
          this.ui.showLevelSummary(this.level, this.moves, this.levelIndex === LEVELS.length - 1);
        }
      }
    }
    loop(now) {
      const dt = (now - this.lastRafTime) / 1e3;
      this.lastRafTime = now;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderer.render(
        this.level,
        this.grid,
        this.simResult,
        this.hoverTile,
        this.selectedTile,
        this.getActiveTutorialStep(),
        this.screen === "title"
      );
      requestAnimationFrame((t) => this.loop(t));
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return {
            screen: self.screen,
            score: self.score,
            lives: 1,
            player: self.selectedTile ?? { col: 0, row: 0 },
            levelIndex: self.levelIndex,
            levelId: self.level.id,
            moves: self.moves,
            solved: self.solved,
            coercionTriggered: self.coercionTriggered,
            modalOpen: self.ui.isModalOpen(),
            completionRatio: Number(self.simResult.completionRatio.toFixed(3)),
            muted: self.audio.isMuted()
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds / (1 / 60)));
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(1 / 60);
          }
          self.renderer.render(
            self.level,
            self.grid,
            self.simResult,
            self.hoverTile,
            self.selectedTile,
            self.getActiveTutorialStep(),
            self.screen === "title"
          );
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        start() {
          self.startGame(0);
        },
        loadLevel(idx) {
          if (self.screen === "title") {
            self.screen = "playing";
            self.ui.setScreen("playing");
          }
          self.loadLevel(idx, false);
        },
        dismissModal() {
          self.ui.closeModal();
        },
        rotateTile(col, row, delta = 1) {
          return self.interactWithTile(col, row, delta);
        },
        toggleGate(col, row) {
          return self.interactWithTile(col, row, 1);
        },
        resetLevel() {
          self.loadLevel(self.levelIndex, false);
        }
      };
      window.game = handle;
    }
  };
  new ClockworkAgencyGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29uY2VwdHMudHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBDbG9ja3dvcmtBdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBkcm9uZVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBoYXJtb25pY0dhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2hpbW1lckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcHVsc2VGaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBtYXN0ZXJEcm9uZUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY3VycmVudEhhcm1vbnkgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuNDIsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2Nsb2Nrd29ya19hZ2VuY3lfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAzNSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydERyb25lKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2soKS50aGVuKCgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRBZGFwdGl2ZURyb25lKCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnREcm9uZSgpO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0QWRhcHRpdmVEcm9uZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kcm9uZVN0YXJ0ZWQpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgYmdtR2FpbiA9IHRoaXMuYXVkaW8uYmdtR2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhYmdtR2FpbikgcmV0dXJuO1xuXG4gICAgdGhpcy5kcm9uZVN0YXJ0ZWQgPSB0cnVlO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIE1hc3RlciBkcm9uZSBnYWluIHdpdGggZ2VudGxlIGZhZGUtaW5cbiAgICBjb25zdCBtYXN0ZXIgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG1hc3Rlci5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIG1hc3Rlci5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4zMiwgbm93ICsgMS40KTtcbiAgICBtYXN0ZXIuY29ubmVjdChiZ21HYWluKTtcbiAgICB0aGlzLm1hc3RlckRyb25lR2FpbiA9IG1hc3RlcjtcblxuICAgIC8vIDEuIExvdyBlbmVyZ2V0aWMgY2xvY2t3b3JrIHB1bHNlIChBMSA9IDU1SHogKyBBMiA9IDExMEh6IHRocm91Z2ggcHVsc2luZyBsb3dwYXNzKVxuICAgIGNvbnN0IHB1bHNlRmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIHB1bHNlRmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgcHVsc2VGaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE5MCwgbm93KTtcbiAgICBwdWxzZUZpbHRlci5RLnNldFZhbHVlQXRUaW1lKDMuMiwgbm93KTtcbiAgICBwdWxzZUZpbHRlci5jb25uZWN0KG1hc3Rlcik7XG4gICAgdGhpcy5wdWxzZUZpbHRlciA9IHB1bHNlRmlsdGVyO1xuXG4gICAgY29uc3Qgc3ViT3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBzdWJPc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgc3ViT3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg1NSwgbm93KTtcbiAgICBjb25zdCBzdWJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBzdWJHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC40NSwgbm93KTtcbiAgICBzdWJPc2MuY29ubmVjdChzdWJHYWluKTtcbiAgICBzdWJHYWluLmNvbm5lY3QocHVsc2VGaWx0ZXIpO1xuICAgIHN1Yk9zYy5zdGFydChub3cpO1xuXG4gICAgY29uc3QgbG93T3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBsb3dPc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgbG93T3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxMTAsIG5vdyk7XG4gICAgY29uc3QgbG93R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgbG93R2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTYsIG5vdyk7XG4gICAgbG93T3NjLmNvbm5lY3QobG93R2Fpbik7XG4gICAgbG93R2Fpbi5jb25uZWN0KHB1bHNlRmlsdGVyKTtcbiAgICBsb3dPc2Muc3RhcnQobm93KTtcblxuICAgIC8vIFN1YnRsZSAyLjIgSHogcmh5dGhtaWMgcHVsc2UgTEZPIG1vZHVsYXRpbmcgZmlsdGVyIGN1dG9mZlxuICAgIGNvbnN0IGxmbyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgbGZvLnR5cGUgPSAnc2luZSc7XG4gICAgbGZvLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyLjIsIG5vdyk7XG4gICAgY29uc3QgbGZvR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgbGZvR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDY1LCBub3cpO1xuICAgIGxmby5jb25uZWN0KGxmb0dhaW4pO1xuICAgIGxmb0dhaW4uY29ubmVjdChwdWxzZUZpbHRlci5mcmVxdWVuY3kpO1xuICAgIGxmby5zdGFydChub3cpO1xuXG4gICAgLy8gMi4gTWlkIGhhcm1vbmljIGJlZCAoRTMgPSAxNjQuODFIeiwgQTMgPSAyMjBIeikgdGhhdCByaXNlcyBhcyBjaXJjdWl0cyBjb25uZWN0XG4gICAgY29uc3QgaGFybW9uaWNHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBoYXJtb25pY0dhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAyLCBub3cpO1xuICAgIGhhcm1vbmljR2Fpbi5jb25uZWN0KG1hc3Rlcik7XG4gICAgdGhpcy5oYXJtb25pY0dhaW4gPSBoYXJtb25pY0dhaW47XG5cbiAgICBjb25zdCBmaWZ0aE9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgZmlmdGhPc2MudHlwZSA9ICdzaW5lJztcbiAgICBmaWZ0aE9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTY0LjgxLCBub3cpO1xuICAgIGZpZnRoT3NjLmNvbm5lY3QoaGFybW9uaWNHYWluKTtcbiAgICBmaWZ0aE9zYy5zdGFydChub3cpO1xuXG4gICAgY29uc3Qgb2N0T3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvY3RPc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb2N0T3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyMjAsIG5vdyk7XG4gICAgY29uc3Qgb2N0U2NhbGUgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9jdFNjYWxlLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC41NSwgbm93KTtcbiAgICBvY3RPc2MuY29ubmVjdChvY3RTY2FsZSk7XG4gICAgb2N0U2NhbGUuY29ubmVjdChoYXJtb25pY0dhaW4pO1xuICAgIG9jdE9zYy5zdGFydChub3cpO1xuXG4gICAgLy8gMy4gVXBwZXIgaGFybW9uaW91cyBjaG9yZCBzaGltbWVyIChDIzQgPSAyNzcuMThIeiwgRTQgPSAzMjkuNjNIeiwgQjQgPSA0OTMuODhIeilcbiAgICBjb25zdCBzaGltbWVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgc2hpbW1lckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgbm93KTtcbiAgICBjb25zdCBzaGltbWVyRmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIHNoaW1tZXJGaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICBzaGltbWVyRmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxMjAwLCBub3cpO1xuICAgIHNoaW1tZXJHYWluLmNvbm5lY3Qoc2hpbW1lckZpbHRlcik7XG4gICAgc2hpbW1lckZpbHRlci5jb25uZWN0KG1hc3Rlcik7XG4gICAgdGhpcy5zaGltbWVyR2FpbiA9IHNoaW1tZXJHYWluO1xuXG4gICAgZm9yIChjb25zdCBmcmVxIG9mIFsyNzcuMTgsIDMyOS42MywgNDkzLjg4XSkge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yOCwgbm93KTtcbiAgICAgIG9zYy5jb25uZWN0KGcpO1xuICAgICAgZy5jb25uZWN0KHNoaW1tZXJHYWluKTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgIH1cblxuICAgIHRoaXMuc2V0SGFybW9ueSh0aGlzLmN1cnJlbnRIYXJtb255KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRIYXJtb255KHJhdGlvOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRIYXJtb255ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgcmF0aW8pKTtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgaWYgKCFjdHggfHwgIXRoaXMuZHJvbmVTdGFydGVkKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgaCA9IHRoaXMuY3VycmVudEhhcm1vbnk7XG4gICAgaWYgKHRoaXMucHVsc2VGaWx0ZXIpIHtcbiAgICAgIHRoaXMucHVsc2VGaWx0ZXIuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZSgxNzUgKyBoICogMzQwLCBub3csIDAuMjUpO1xuICAgIH1cbiAgICBpZiAodGhpcy5oYXJtb25pY0dhaW4pIHtcbiAgICAgIHRoaXMuaGFybW9uaWNHYWluLmdhaW4uc2V0VGFyZ2V0QXRUaW1lKDAuMDIgKyBoICogMC4yNCwgbm93LCAwLjMpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zaGltbWVyR2Fpbikge1xuICAgICAgY29uc3Qgc2hpbW1lckxldmVsID0gaCA+IDAuMzUgPyAoaCAtIDAuMzUpICogMC4yOCA6IDAuMDAxO1xuICAgICAgdGhpcy5zaGltbWVyR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZShzaGltbWVyTGV2ZWwsIG5vdywgMC4zNSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlHZWFyQ2xpY2soKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEdhaW4gfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAvLyBDcmlzcCBtZXRhbGxpYyBicmFzcyB0aWNrXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg5ODAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDI0MCwgbm93ICsgMC4wNDUpO1xuXG4gICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjYsIG5vdyk7XG4gICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDU1KTtcblxuICAgIGNvbnN0IGhwID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGhwLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGhwLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNDAwLCBub3cpO1xuICAgIGhwLlEuc2V0VmFsdWVBdFRpbWUoMi41LCBub3cpO1xuXG4gICAgb3NjLmNvbm5lY3QoaHApO1xuICAgIGhwLmNvbm5lY3QoZyk7XG4gICAgZy5jb25uZWN0KHNmeEdhaW4pO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDYpO1xuXG4gICAgLy8gU3VidGxlIG1lY2hhbmljYWwgY2xhY2sgb3ZlcnRvbmVcbiAgICBjb25zdCBjbGljazIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNsaWNrMi50eXBlID0gJ3NxdWFyZSc7XG4gICAgY2xpY2syLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNjUwLCBub3cgKyAwLjAxMik7XG4gICAgY2xpY2syLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDYyMCwgbm93ICsgMC4wNCk7XG4gICAgY29uc3QgZzIgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGcyLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wOCwgbm93ICsgMC4wMTIpO1xuICAgIGcyLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNDUpO1xuICAgIGNsaWNrMi5jb25uZWN0KGcyKTtcbiAgICBnMi5jb25uZWN0KHNmeEdhaW4pO1xuICAgIGNsaWNrMi5zdGFydChub3cgKyAwLjAxMik7XG4gICAgY2xpY2syLnN0b3Aobm93ICsgMC4wNSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUdhdGVUb2dnbGUoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEdhaW4gfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBmcmVxcyA9IFs0NDAsIDY1OS4yNV07XG4gICAgZnJlcXMuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGYsIG5vdyArIGlkeCAqIDAuMDQ1KTtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTgsIG5vdyArIGlkeCAqIDAuMDQ1KTtcbiAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyBpZHggKiAwLjA0NSArIDAuMTYpO1xuICAgICAgb3NjLmNvbm5lY3QoZyk7XG4gICAgICBnLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICBvc2Muc3RhcnQobm93ICsgaWR4ICogMC4wNDUpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgaWR4ICogMC4wNDUgKyAwLjE4KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q29ubmVjdENoaW1lKHN0ZXAgPSAwKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEdhaW4gfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IHNjYWxlID0gWzQ0MCwgNDkzLjg4LCA1NTQuMzcsIDY1OS4yNSwgNzM5Ljk5LCA4ODAsIDk4Ny43N107XG4gICAgY29uc3QgYmFzZUZyZXEgPSBzY2FsZVtNYXRoLmFicyhzdGVwKSAlIHNjYWxlLmxlbmd0aF07XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGJhc2VGcmVxLCBub3cpO1xuXG4gICAgY29uc3Qgb3ZlcnRvbmUgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIG92ZXJ0b25lLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG92ZXJ0b25lLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShiYXNlRnJlcSAqIDIsIG5vdyk7XG5cbiAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZy5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMiwgbm93ICsgMC4wMTIpO1xuICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjM0KTtcblxuICAgIGNvbnN0IG9nID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDYsIG5vdyk7XG4gICAgb2cuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjE4KTtcblxuICAgIG9zYy5jb25uZWN0KGcpO1xuICAgIG92ZXJ0b25lLmNvbm5lY3Qob2cpO1xuICAgIG9nLmNvbm5lY3QoZyk7XG4gICAgZy5jb25uZWN0KHNmeEdhaW4pO1xuXG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3ZlcnRvbmUuc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjM2KTtcbiAgICBvdmVydG9uZS5zdG9wKG5vdyArIDAuMjIpO1xuICB9XG5cbiAgcHVibGljIHBsYXlDb2VyY2lvbkFsZXJ0KCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBzZnhHYWluID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluIHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgLy8gVHdvIHRlbnNlIG1ldGFsbGljIHRyaXRvbmUgYWxhcm0gcHVsc2VzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyOyBpKyspIHtcbiAgICAgIGNvbnN0IHQwID0gbm93ICsgaSAqIDAuMjI7XG4gICAgICBjb25zdCBvc2NBID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IG9zY0IgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgb3NjQS50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgIG9zY0IudHlwZSA9ICdzcXVhcmUnO1xuICAgICAgb3NjQS5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMzExLjEzLCB0MCk7IC8vIEQjNFxuICAgICAgb3NjQS5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgyMjAsIHQwICsgMC4xOCk7XG4gICAgICBvc2NCLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg0NDAsIHQwKTsgLy8gQTQgKHRyaXRvbmUgdGVuc2lvbiEpXG4gICAgICBvc2NCLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDMxMS4xMywgdDAgKyAwLjE4KTtcblxuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE0MDAsIHQwKTtcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0ODAsIHQwICsgMC4xOSk7XG5cbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjIsIHQwKTtcbiAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0MCArIDAuMik7XG5cbiAgICAgIG9zY0EuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgb3NjQi5jb25uZWN0KGZpbHRlcik7XG4gICAgICBmaWx0ZXIuY29ubmVjdChnKTtcbiAgICAgIGcuY29ubmVjdChzZnhHYWluKTtcblxuICAgICAgb3NjQS5zdGFydCh0MCk7XG4gICAgICBvc2NCLnN0YXJ0KHQwKTtcbiAgICAgIG9zY0Euc3RvcCh0MCArIDAuMjEpO1xuICAgICAgb3NjQi5zdG9wKHQwICsgMC4yMSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlMZXZlbENvbXBsZXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBzZnhHYWluID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluIHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgY2hvcmQgPSBbNDQwLCA1NTQuMzcsIDY1OS4yNSwgODgwLCAxMTA4LjczXTtcbiAgICBjaG9yZC5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHQwID0gbm93ICsgaWR4ICogMC4wODtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBvc2MudHlwZSA9IGlkeCA8IDMgPyAndHJpYW5nbGUnIDogJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCB0MCk7XG5cbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0MCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yLCB0MCArIDAuMDIpO1xuICAgICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQwICsgMC43Mik7XG5cbiAgICAgIG9zYy5jb25uZWN0KGcpO1xuICAgICAgZy5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgb3NjLnN0YXJ0KHQwKTtcbiAgICAgIG9zYy5zdG9wKHQwICsgMC43NSk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVpQ2xpY2soKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEdhaW4gfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNzYwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0MjAsIG5vdyArIDAuMDM1KTtcblxuICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjExLCBub3cpO1xuICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA0KTtcblxuICAgIG9zYy5jb25uZWN0KGcpO1xuICAgIGcuY29ubmVjdChzZnhHYWluKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA0NSk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ29uY2VwdERlZiwgU2lnbmFsVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU0lHTkFMX0NPTE9SUzogUmVjb3JkPFNpZ25hbFR5cGUsIHsgaGV4OiBzdHJpbmc7IGdsb3c6IHN0cmluZzsgbGFiZWw6IHN0cmluZyB9PiA9IHtcbiAgZ2VuZXRpY3M6IHsgaGV4OiAnI2Y1YTYyMycsIGdsb3c6ICdyZ2JhKDI0NSwgMTY2LCAzNSwgMC41NSknLCBsYWJlbDogJ0dlbmV0aWNzJyB9LFxuICBlbnZpcm9ubWVudDogeyBoZXg6ICcjMzhkOWY1JywgZ2xvdzogJ3JnYmEoNTYsIDIxNywgMjQ1LCAwLjU1KScsIGxhYmVsOiAnRW52aXJvbm1lbnQnIH0sXG4gIGhhYml0OiB7IGhleDogJyNiMzdhZmYnLCBnbG93OiAncmdiYSgxNzksIDEyMiwgMjU1LCAwLjU1KScsIGxhYmVsOiAnSGFiaXQnIH0sXG4gIHJlZmxlY3Rpb246IHsgaGV4OiAnI2ZmZTY4MCcsIGdsb3c6ICdyZ2JhKDI1NSwgMjMwLCAxMjgsIDAuNiknLCBsYWJlbDogJ1JlZmxlY3Rpb24nIH0sXG4gIGNvZXJjaW9uOiB7IGhleDogJyNmZjRkNWEnLCBnbG93OiAncmdiYSgyNTUsIDc3LCA5MCwgMC42NSknLCBsYWJlbDogJ0NvZXJjaW9uJyB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8c3RyaW5nLCBDb25jZXB0RGVmPiA9IHtcbiAgaGFyZF9kZXRlcm1pbmlzbToge1xuICAgIGlkOiAnaGFyZF9kZXRlcm1pbmlzbScsXG4gICAgdGVybTogJ0hhcmQgRGV0ZXJtaW5pc20nLFxuICAgIHNob3J0QmFkZ2U6ICdIYXJkIERldGVybWluaXNtJyxcbiAgICBhY2NlbnRDb2xvcjogJyNmNWE2MjMnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnVGhlIGlkZWEgdGhhdCBldmVyeSBldmVudFx1MjAxNGluY2x1ZGluZyBldmVyeSBodW1hbiB0aG91Z2h0IGFuZCBhY3Rpb25cdTIwMTRpcyBsb2NrZWQgaW4gYnkgZWFybGllciBjYXVzZXMgbGlrZSBnZW5ldGljcywgdXBicmluZ2luZywgYW5kIHBoeXNpY3MsIGp1c3QgbGlrZSBmYWxsaW5nIGRvbWlub2VzIG9yIGNvbGxpZGluZyBiaWxsaWFyZCBiYWxscy4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdJZiBhIGJpbGxpYXJkIGJhbGwgcm9sbHMgaW50byBhIHBvY2tldCBiZWNhdXNlIGFub3RoZXIgYmFsbCBoaXQgaXQgYXQgYW4gZXhhY3QgYW5nbGUsIGl0IGNvdWxkIG5vdCBoYXZlIHJvbGxlZCBhbnl3aGVyZSBlbHNlLiBIYXJkIERldGVybWluaXNtIGFza3M6IGFyZSBvdXIgYnJhaW5zIGxpa2UgdGhhdCB0b28/JyxcbiAgICBrZXlRdWVzdGlvbjogJ0lmIGV2ZXJ5IGNob2ljZSBoYXMgcHJpb3IgY2F1c2VzLCBjYW4gcGVvcGxlIHRydWx5IGJlIGhlbGQgcmVzcG9uc2libGU/JyxcbiAgfSxcbiAgY29uc2Npb3VzX2RlbGliZXJhdGlvbjoge1xuICAgIGlkOiAnY29uc2Npb3VzX2RlbGliZXJhdGlvbicsXG4gICAgdGVybTogJ0NvbnNjaW91cyBEZWxpYmVyYXRpb24nLFxuICAgIHNob3J0QmFkZ2U6ICdEZWxpYmVyYXRpb24nLFxuICAgIGFjY2VudENvbG9yOiAnIzM4ZDlmNScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdQYXVzaW5nIHRvIHdlaWdoIHlvdXIgb3B0aW9ucywgdGhpbmsgYWJvdXQgY29uc2VxdWVuY2VzLCBhbmQgY29tcGFyZSBjaG9pY2VzIGFnYWluc3QgeW91ciB2YWx1ZXMgaW5zdGVhZCBvZiByZWFjdGluZyBvbiBhdXRvcGlsb3QuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnU3RvcHBpbmcgZm9yIGZpdmUgc2Vjb25kcyBiZWZvcmUgcmVwbHlpbmcgdG8gYW4gYW5ncnkgdGV4dCBzbyB5b3UgY2FuIGNob29zZSBhIHJlc3BlY3RmdWwgcmVzcG9uc2UgaW5zdGVhZCBvZiBzbmFwcGluZyBiYWNrLicsXG4gICAga2V5UXVlc3Rpb246ICdIb3cgZG9lcyBwYXVzaW5nIHRvIHRoaW5rIGNoYW5nZSB0aGUgcGF0aCB5b3VyIGFjdGlvbnMgdGFrZT8nLFxuICB9LFxuICBsaWJlcnRhcmlhbl9mcmVlX3dpbGw6IHtcbiAgICBpZDogJ2xpYmVydGFyaWFuX2ZyZWVfd2lsbCcsXG4gICAgdGVybTogJ0xpYmVydGFyaWFuIEZyZWUgV2lsbCcsXG4gICAgc2hvcnRCYWRnZTogJ0xpYmVydGFyaWFuIEZyZWUgV2lsbCcsXG4gICAgYWNjZW50Q29sb3I6ICcjNjdlOGY5JyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1RoZSBwaGlsb3NvcGhpY2FsIHZpZXcgdGhhdCBodW1hbnMgY2FuIHNvbWV0aW1lcyBicmVhayBmcmVlIGZyb20gcHJpb3IgcGh5c2ljYWwgY2F1c2VzIGFuZCBnZW51aW5lbHkgY2hvb3NlIGRpZmZlcmVudGx5LCBldmVuIGlmIGV2ZXJ5dGhpbmcgaW4gdGhlIHBhc3Qgc3RheWVkIGV4YWN0bHkgdGhlIHNhbWUuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnQmVsaWV2aW5nIHRoYXQgZXZlbiB3aXRoIHRoZSBleGFjdCBzYW1lIG1vb2QsIGhhYml0cywgYW5kIHN1cnJvdW5kaW5ncywgeW91IGNvdWxkIHN0aWxsIGZyZWVseSBjaG9vc2UgZWl0aGVyIGNob2NvbGF0ZSBvciB2YW5pbGxhXHUyMDE0b3IgaG9uZXN0eSBvdmVyIGEgc2hvcnRjdXQuJyxcbiAgICBrZXlRdWVzdGlvbjogJ0RvZXMgZnJlZSBjaG9pY2UgcmVxdWlyZSBicmVha2luZyBjYXVzZS1hbmQtZWZmZWN0LCBvciB3b3JraW5nIHdpdGggaXQ/JyxcbiAgfSxcbiAgY29tcGF0aWJpbGlzbToge1xuICAgIGlkOiAnY29tcGF0aWJpbGlzbScsXG4gICAgdGVybTogJ0NvbXBhdGliaWxpc20nLFxuICAgIHNob3J0QmFkZ2U6ICdDb21wYXRpYmlsaXNtJyxcbiAgICBhY2NlbnRDb2xvcjogJyNmZmU2ODAnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnVGhlIHZpZXcgdGhhdCBjYXVzZS1hbmQtZWZmZWN0IGFuZCBmcmVlIHdpbGwgY2FuIGxpdmUgdG9nZXRoZXIuIFlvdSBhY3QgZnJlZWx5IHdoZW5ldmVyIHlvdXIgY2hvaWNlIGZsb3dzIGZyb20geW91ciBvd24gcmVhc29uZWQgdmFsdWVzLCBoYWJpdHMsIGFuZCByZWZsZWN0aW9uXHUyMDE0d2l0aG91dCBzb21lb25lIGZvcmNpbmcgeW91ciBoYW5kLicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ0EgcHJhY3RpY2VkIG11c2ljaWFuIHBsYXlzIGEgc29uZyBiZWNhdXNlIG9mIHllYXJzIG9mIHRyYWluaW5nIChjYXVzZXMhKSwgeWV0IHN0aWxsIGNob29zZXMgdGhlIHNvbmcgZnJlZWx5IGJlY2F1c2UgaXQgbWF0Y2hlcyB3aGF0IHRoZXkgdHJ1bHkgd2FudCB0byBleHByZXNzLicsXG4gICAga2V5UXVlc3Rpb246ICdXaHkgZG9lcyBhY3RpbmcgZnJvbSB5b3VyIG93biB2YWx1ZXMgZmVlbCBmcmVlIGV2ZW4gd2hlbiB0aG9zZSB2YWx1ZXMgaGF2ZSBjYXVzZXM/JyxcbiAgfSxcbiAgZXh0ZXJuYWxfY29lcmNpb246IHtcbiAgICBpZDogJ2V4dGVybmFsX2NvZXJjaW9uJyxcbiAgICB0ZXJtOiAnRXh0ZXJuYWwgQ29lcmNpb24nLFxuICAgIHNob3J0QmFkZ2U6ICdFeHRlcm5hbCBDb2VyY2lvbicsXG4gICAgYWNjZW50Q29sb3I6ICcjZmY0ZDVhJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ091dHNpZGUgcHJlc3N1cmUsIHRocmVhdHMsIG9yIGZvcmNlZCBydWxlcyB0aGF0IGJsb2NrIHlvdXIgcmVhbCBvcHRpb25zIGFuZCBwdXNoIHlvdSBpbnRvIGFjdGluZyBhZ2FpbnN0IHlvdXIgb3duIHJlYXNvbmVkIHZhbHVlcy4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdCZWluZyBwdXNoZWQgYnkgYSBjcm93ZCBvciB0aHJlYXRlbmVkIGJ5IGEgYnVsbHkgdG8gYnJlYWsgYSBydWxlIHlvdSBub3JtYWxseSBjYXJlIGFib3V0LiBUaGUgc3Ryb25nZXIgdGhlIGNvZXJjaW9uLCB0aGUgbGVzcyBmcmVlZG9tXHUyMDE0YW5kIGxlc3MgYmxhbWVcdTIwMTR5b3UgY2FycnkuJyxcbiAgICBrZXlRdWVzdGlvbjogJ1doZW4gb3V0c2lkZSBwcmVzc3VyZSBuYXJyb3dzIHlvdXIgY2hvaWNlcywgaG93IGNhbiB5b3UgdGVsbCB3aGF0IGlzIHN0aWxsIHVwIHRvIHlvdT8nLFxuICB9LFxuICBtb3JhbF9yZXNwb25zaWJpbGl0eToge1xuICAgIGlkOiAnbW9yYWxfcmVzcG9uc2liaWxpdHknLFxuICAgIHRlcm06ICdNb3JhbCBSZXNwb25zaWJpbGl0eScsXG4gICAgc2hvcnRCYWRnZTogJ01vcmFsIFJlc3BvbnNpYmlsaXR5JyxcbiAgICBhY2NlbnRDb2xvcjogJyNjMDg0ZmMnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQmVpbmcgZmFpcmx5IGFjY291bnRhYmxlXHUyMDE0d29ydGh5IG9mIHByYWlzZSBvciBjb25zdHJ1Y3RpdmUgZmVlZGJhY2tcdTIwMTRmb3IgYWN0aW9ucyB0aGF0IGNvbWUgZnJvbSB5b3VyIG93biB1bmRlcnN0YW5kaW5nIGFuZCB1bmNvZXJjZWQgY2hvaWNlcy4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdUYWtpbmcgY3JlZGl0IGZvciBoZWxwaW5nIGEgY2xhc3NtYXRlIGJlY2F1c2UgeW91IGNob3NlIHRvIGNhcmUsIGFuZCBvd25pbmcgdXAgdG8gYSBtaXN0YWtlIHNvIHlvdSBjYW4gbWFrZSBpdCByaWdodC4nLFxuICAgIGtleVF1ZXN0aW9uOiAnV2hhdCBtYWtlcyBhIGNob2ljZSB0cnVseSBcInlvdXJzXCIgdG8gb3duPycsXG4gIH0sXG4gIGNoYXJhY3Rlcl9ncm93dGg6IHtcbiAgICBpZDogJ2NoYXJhY3Rlcl9ncm93dGgnLFxuICAgIHRlcm06ICdDaGFyYWN0ZXIgR3Jvd3RoJyxcbiAgICBzaG9ydEJhZGdlOiAnQ2hhcmFjdGVyIEdyb3d0aCcsXG4gICAgYWNjZW50Q29sb3I6ICcjNGFkZTgwJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1RoZSB3YXkgdG9kYXlcdTIwMTlzIGRlbGliZXJhdGUsIGhvbmVzdCBjaG9pY2VzIHNsb3dseSByZXdpcmUgeW91ciBmdXR1cmUgaGFiaXRzXHUyMDE0c28gb3ZlciB0aW1lLCBkb2luZyB0aGUgcmlnaHQgdGhpbmcgYmVjb21lcyBhIHN0cm9uZ2VyIHBhcnQgb2Ygd2hvIHlvdSBhcmUuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnU3BlYWtpbmcgdXAgYWJvdXQgYW4gZXJyb3Igb24gYSBncm91cCBwcm9qZWN0IGZlZWxzIHNjYXJ5IHRoZSBmaXJzdCB0aW1lLCBidXQgZWFjaCBob25lc3QgY2hvaWNlIGJ1aWxkcyBjb3VyYWdlIGFuZCB0cnVzdCBmb3IgdGhlIG5leHQgdGltZS4nLFxuICAgIGtleVF1ZXN0aW9uOiAnSG93IGRvIHlvdXIgY2hvaWNlcyB0b2RheSBzaGFwZSB0aGUgY2F1c2VzIG9mIHlvdXIgYWN0aW9ucyB0b21vcnJvdz8nLFxuICB9LFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldENvbmNlcHQoaWQ6IHN0cmluZyk6IENvbmNlcHREZWYge1xuICByZXR1cm4gQ09OQ0VQVFNbaWRdID8/IENPTkNFUFRTLmhhcmRfZGV0ZXJtaW5pc207XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBMZXZlbERlZiB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTEVWRUxTOiBMZXZlbERlZltdID0gW1xuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIExFVkVMIDE6IFRVVE9SSUFMIFx1MjAxNCBUSEUgRE9NSU5PIENIQUlOIChIYXJkIERldGVybWluaXNtKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2xldmVsXzFfZG9taW5vJyxcbiAgICBpbmRleDogMCxcbiAgICB0aXRsZTogJ1RoZSBEb21pbm8gQ2hhaW4nLFxuICAgIHN1YnRpdGxlOiAnVHV0b3JpYWwgXHUyMDIyIENhdXNlICYgRWZmZWN0JyxcbiAgICBjb25jZXB0SWQ6ICdoYXJkX2RldGVybWluaXNtJyxcbiAgICBjb2xzOiA1LFxuICAgIHJvd3M6IDMsXG4gICAgaXNUdXRvcmlhbDogdHJ1ZSxcbiAgICBvYmplY3RpdmVUZXh0OiAnVGFwIHRoZSBnbG93aW5nIGJyYXNzIHBpcGVzIHRvIHJvdGF0ZSB0aGVtIGFuZCBjb25uZWN0IEdlbmV0aWNzICYgRW52aXJvbm1lbnQgdG8gdGhlIE91dGNvbWUuJyxcbiAgICBpbnRyb1RpdGxlOiAnV2VsY29tZSB0byBDbG9ja3dvcmsgQWdlbmN5JyxcbiAgICBpbnRyb0JvZHk6XG4gICAgICAnRXZlcnkgbmV1cm9uIGZvbGxvd3MgcGh5c2ljYWwgY2F1c2UtYW5kLWVmZmVjdCBsYXdzLiBTdGFydCBieSBleHBsb3JpbmcgSGFyZCBEZXRlcm1pbmlzbTogcm90YXRlIHRoZSBicmFzcyBjaXJjdWl0IHBpcGVzIHNvIHNpZ25hbHMgZnJvbSBHZW5ldGljcyAoYW1iZXIpIGFuZCBFbnZpcm9ubWVudCAoY3lhbikgZmxvdyBzdHJhaWdodCBpbnRvIHRoZSBQcmVkaWN0YWJsZSBSZXN1bHQuJyxcbiAgICB0aWxlczogW1xuICAgICAge1xuICAgICAgICBjb2w6IDAsXG4gICAgICAgIHJvdzogMCxcbiAgICAgICAga2luZDogJ29yaWdpbicsXG4gICAgICAgIG9yaWdpbjogeyBzaWduYWw6ICdnZW5ldGljcycsIGxhYmVsOiAnR2VuZXRpY3MnLCBzdWJsYWJlbDogJ1RyYWl0cycsIG91dERpcnM6IFsxXSB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAxLFxuICAgICAgICByb3c6IDAsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdlbGJvdycsXG4gICAgICAgIGluaXRpYWxSb3Q6IDAsIC8vIG5lZWRzIDIgKFctUylcbiAgICAgICAgdHV0b3JpYWxTdGVwOiAxLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAwLFxuICAgICAgICByb3c6IDIsXG4gICAgICAgIGtpbmQ6ICdvcmlnaW4nLFxuICAgICAgICBvcmlnaW46IHsgc2lnbmFsOiAnZW52aXJvbm1lbnQnLCBsYWJlbDogJ0Vudmlyb25tZW50Jywgc3VibGFiZWw6ICdDb250ZXh0Jywgb3V0RGlyczogWzFdIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogMixcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ2VsYm93JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMSwgLy8gbmVlZHMgMyAoVy1OKVxuICAgICAgICB0dXRvcmlhbFN0ZXA6IDIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ3RlZScsXG4gICAgICAgIGluaXRpYWxSb3Q6IDAsIC8vIG5lZWRzIDEgKE4tRS1TKVxuICAgICAgICB0dXRvcmlhbFN0ZXA6IDMsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDIsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ3N0cmFpZ2h0JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMSwgLy8gbmVlZHMgMCAoRS1XKVxuICAgICAgICB0dXRvcmlhbFN0ZXA6IDQsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDMsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ3N0cmFpZ2h0JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMCwgLy8gYm9sdGVkIHBoeXNpY2FsIGxhd1xuICAgICAgICBsb2NrZWQ6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDQsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAga2luZDogJ291dGNvbWUnLFxuICAgICAgICBvdXRjb21lOiB7XG4gICAgICAgICAgbGFiZWw6ICdQcmVkaWN0YWJsZSBSZXN1bHQnLFxuICAgICAgICAgIHN1YmxhYmVsOiAnRG9taW5vIENoYWluJyxcbiAgICAgICAgICBpbnB1dERpcnM6IFszXSxcbiAgICAgICAgICByZXF1aXJlZFNpZ25hbHM6IFsnZ2VuZXRpY3MnLCAnZW52aXJvbm1lbnQnXSxcbiAgICAgICAgICBpc0dvYWw6IHRydWUsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgc3VtbWFyeToge1xuICAgICAgY2hhaW5CYWRnZXM6IFtcbiAgICAgICAgeyBsYWJlbDogJ0dlbmV0aWNzJywgY29sb3I6ICcjZjVhNjIzJyB9LFxuICAgICAgICB7IGxhYmVsOiAnRW52aXJvbm1lbnQnLCBjb2xvcjogJyMzOGQ5ZjUnIH0sXG4gICAgICAgIHsgbGFiZWw6ICdQaHlzaWNhbCBMYXcnLCBjb2xvcjogJyNjOWE2NmInIH0sXG4gICAgICAgIHsgbGFiZWw6ICdQcmVkaWN0YWJsZSBSZXN1bHQnLCBjb2xvcjogJyNmZmU2ODAnIH0sXG4gICAgICBdLFxuICAgICAgdGFrZWF3YXlUaXRsZTogJ0V2ZXJ5IEdlYXIgVHVybnMgdGhlIE5leHQnLFxuICAgICAgdGFrZWF3YXlCb2R5OlxuICAgICAgICAnSW4gSGFyZCBEZXRlcm1pbmlzbSwgeW91ciBiaW9sb2d5IGFuZCBzdXJyb3VuZGluZ3MgbG9jayB0b2dldGhlciBsaWtlIGNsb2Nrd29yayBnZWFycy4gT25jZSB0aGUgZmlyc3QgZG9taW5vIGZhbGxzLCB0aGUgZmluYWwgb3V0Y29tZSBmb2xsb3dzIGF1dG9tYXRpY2FsbHlcdTIwMTRyYWlzaW5nIGEgYmlnIHF1ZXN0aW9uOiB3aGVyZSBkb2VzIHBlcnNvbmFsIGNob2ljZSBmaXQ/JyxcbiAgICAgIHJlZmxlY3Rpb25Qcm9tcHQ6XG4gICAgICAgICdEaXNjdXNzIHRvZ2V0aGVyOiBDYW4geW91IHRoaW5rIG9mIGEgcmVmbGV4IG9yIGhhYml0IHRoYXQgZmVlbHMgYXV0b21hdGljLCB2ZXJzdXMgYSBtb21lbnQgd2hlcmUgeW91IHBhdXNlZCB0byBkZWNpZGU/JyxcbiAgICB9LFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gTEVWRUwgMjogVEhFIEZPUktJTkcgUEFUSCAoQ29uc2Npb3VzIERlbGliZXJhdGlvbiAmIExpYmVydGFyaWFuIEZyZWUgV2lsbClcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdsZXZlbF8yX2ZvcmsnLFxuICAgIGluZGV4OiAxLFxuICAgIHRpdGxlOiAnVGhlIEZvcmtpbmcgUGF0aCcsXG4gICAgc3VidGl0bGU6ICdXZWlnaGluZyBZb3VyIFZhbHVlcycsXG4gICAgY29uY2VwdElkOiAnY29uc2Npb3VzX2RlbGliZXJhdGlvbicsXG4gICAgc2Vjb25kYXJ5Q29uY2VwdElkOiAnbGliZXJ0YXJpYW5fZnJlZV93aWxsJyxcbiAgICBjb2xzOiA2LFxuICAgIHJvd3M6IDQsXG4gICAgb2JqZWN0aXZlVGV4dDogJ1JvdXRlIEVudmlyb25tZW50ICYgSGFiaXQgaW50byB0aGUgRGVsaWJlcmF0aW9uIEdhdGUsIHRoZW4gdGFwIHRoZSBnYXRlIHRvIGNob29zZSBIb25lc3R5LicsXG4gICAgaW50cm9UaXRsZTogJ05ldyBOb2RlOiBDb25zY2lvdXMgRGVsaWJlcmF0aW9uIEdhdGUnLFxuICAgIGludHJvQm9keTpcbiAgICAgICdIdW1hbnMgZG9uXHUyMDE5dCBvbmx5IHJlYWN0IGxpa2UgYmlsbGlhcmQgYmFsbHNcdTIwMTR3ZSBjYW4gcGF1c2UgYW5kIHdlaWdoIG91ciB2YWx1ZXMhIFJvdXRlIHNpZ25hbHMgaW50byB0aGUgZGlhbW9uZCBEZWxpYmVyYXRpb24gR2F0ZSwgdGhlbiB0YXAgdGhlIGdhdGUgaXRzZWxmIHRvIHN3aXRjaCBiZXR3ZWVuIENvbnZlbmllbmNlIGFuZCBIb25lc3R5LicsXG4gICAgdGlsZXM6IFtcbiAgICAgIHtcbiAgICAgICAgY29sOiAwLFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGtpbmQ6ICdvcmlnaW4nLFxuICAgICAgICBvcmlnaW46IHsgc2lnbmFsOiAnZW52aXJvbm1lbnQnLCBsYWJlbDogJ0Vudmlyb25tZW50Jywgc3VibGFiZWw6ICdUZW1wdGF0aW9uJywgb3V0RGlyczogWzFdIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ3RlZScsXG4gICAgICAgIGluaXRpYWxSb3Q6IDAsIC8vIG5lZWRzIDIgKEUtUy1XKVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAwLFxuICAgICAgICByb3c6IDIsXG4gICAgICAgIGtpbmQ6ICdvcmlnaW4nLFxuICAgICAgICBvcmlnaW46IHsgc2lnbmFsOiAnaGFiaXQnLCBsYWJlbDogJ0hhYml0Jywgc3VibGFiZWw6ICdQYXN0IFByYWN0aWNlJywgb3V0RGlyczogWzFdIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogMixcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ2VsYm93JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMiwgLy8gbmVlZHMgMyAoVy1OKVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAyLFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdzdHJhaWdodCcsXG4gICAgICAgIGluaXRpYWxSb3Q6IDEsIC8vIG5lZWRzIDAgKEUtVylcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMyxcbiAgICAgICAgcm93OiAxLFxuICAgICAgICBraW5kOiAnZGVsaWJlcmF0aW9uJyxcbiAgICAgICAgZGVsaWJlcmF0aW9uOiB7XG4gICAgICAgICAgdGl0bGU6ICdXZWlnaCBWYWx1ZXMnLFxuICAgICAgICAgIGlucHV0RGlyczogWzNdLFxuICAgICAgICAgIGluaXRpYWxPcHRpb246IDAsXG4gICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgeyBsYWJlbDogJ0NvbnZlbmllbmNlJywgb3V0RGlyOiAwLCBkZXNjcmlwdGlvbjogJ1Rha2UgdGhlIGZhc3Qgc2hvcnRjdXQuJyB9LFxuICAgICAgICAgICAgeyBsYWJlbDogJ0hvbmVzdHknLCBvdXREaXI6IDIsIGRlc2NyaXB0aW9uOiAnRm9sbG93IHlvdXIgcHJpbmNpcGxlcy4nIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICAvLyBVcHBlciBub24tZ29hbCBicmFuY2ggKENvbnZlbmllbmNlKVxuICAgICAge1xuICAgICAgICBjb2w6IDMsXG4gICAgICAgIHJvdzogMCxcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ2VsYm93JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMSwgLy8gRS1TXG4gICAgICAgIGxvY2tlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogNCxcbiAgICAgICAgcm93OiAwLFxuICAgICAgICBraW5kOiAncGlwZScsXG4gICAgICAgIHNoYXBlOiAnc3RyYWlnaHQnLFxuICAgICAgICBpbml0aWFsUm90OiAwLCAvLyBFLVdcbiAgICAgICAgbG9ja2VkOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiA1LFxuICAgICAgICByb3c6IDAsXG4gICAgICAgIGtpbmQ6ICdvdXRjb21lJyxcbiAgICAgICAgb3V0Y29tZToge1xuICAgICAgICAgIGxhYmVsOiAnRWFzeSBTaG9ydGN1dCcsXG4gICAgICAgICAgc3VibGFiZWw6ICdTa2lwcyBWYWx1ZXMnLFxuICAgICAgICAgIGlucHV0RGlyczogWzNdLFxuICAgICAgICAgIHJlcXVpcmVkU2lnbmFsczogWydlbnZpcm9ubWVudCddLFxuICAgICAgICAgIGlzR29hbDogZmFsc2UsXG4gICAgICAgICAgZmVlZGJhY2tUZXh0OiAnVGhhdCByb3V0ZWQgdG8gRWFzeSBTaG9ydGN1dCEgVGFwIHRoZSBEZWxpYmVyYXRpb24gR2F0ZSB0byBzd2l0Y2ggdG8gSG9uZXN0eS4nLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIC8vIExvd2VyIGdvYWwgYnJhbmNoIChIb25lc3R5KVxuICAgICAge1xuICAgICAgICBjb2w6IDMsXG4gICAgICAgIHJvdzogMixcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ2VsYm93JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMiwgLy8gbmVlZHMgMCAoTi1FKVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiA0LFxuICAgICAgICByb3c6IDIsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdlbGJvdycsXG4gICAgICAgIGluaXRpYWxSb3Q6IDAsIC8vIG5lZWRzIDIgKFctUylcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogNCxcbiAgICAgICAgcm93OiAzLFxuICAgICAgICBraW5kOiAncGlwZScsXG4gICAgICAgIHNoYXBlOiAnZWxib3cnLFxuICAgICAgICBpbml0aWFsUm90OiAxLCAvLyBuZWVkcyAwIChOLUUpXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDUsXG4gICAgICAgIHJvdzogMyxcbiAgICAgICAga2luZDogJ291dGNvbWUnLFxuICAgICAgICBvdXRjb21lOiB7XG4gICAgICAgICAgbGFiZWw6ICdIb25lc3QgQWN0aW9uJyxcbiAgICAgICAgICBzdWJsYWJlbDogJ1JlYXNvbmVkIFBhdGgnLFxuICAgICAgICAgIGlucHV0RGlyczogWzNdLFxuICAgICAgICAgIHJlcXVpcmVkU2lnbmFsczogWydlbnZpcm9ubWVudCcsICdoYWJpdCddLFxuICAgICAgICAgIGlzR29hbDogdHJ1ZSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzdW1tYXJ5OiB7XG4gICAgICBjaGFpbkJhZGdlczogW1xuICAgICAgICB7IGxhYmVsOiAnRW52aXJvbm1lbnQnLCBjb2xvcjogJyMzOGQ5ZjUnIH0sXG4gICAgICAgIHsgbGFiZWw6ICdIYWJpdCcsIGNvbG9yOiAnI2IzN2FmZicgfSxcbiAgICAgICAgeyBsYWJlbDogJ0RlbGliZXJhdGlvbjogSG9uZXN0eScsIGNvbG9yOiAnIzY3ZThmOScgfSxcbiAgICAgICAgeyBsYWJlbDogJ0hvbmVzdCBBY3Rpb24nLCBjb2xvcjogJyNmZmU2ODAnIH0sXG4gICAgICBdLFxuICAgICAgdGFrZWF3YXlUaXRsZTogJ1BhdXNpbmcgQ3JlYXRlcyBhIEJyYW5jaCcsXG4gICAgICB0YWtlYXdheUJvZHk6XG4gICAgICAgICdDb25zY2lvdXMgRGVsaWJlcmF0aW9uIGxldHMgeW91IHN0ZWVyIGluY29taW5nIGltcHVsc2VzIHRvd2FyZCB3aGF0IHlvdSBjYXJlIGFib3V0LiBUaGlua2VycyB3aG8gZmF2b3IgTGliZXJ0YXJpYW4gRnJlZSBXaWxsIGFyZ3VlIHRoaXMgZm9yayBwcm92ZXMgd2UgY2FuIGNob29zZSBmcmVlbHk7IENvbXBhdGliaWxpc3RzIHNheSB0aGUgZGVsaWJlcmF0aW9uIHByb2Nlc3MgaXRzZWxmIGlzIHdoYXQgbWFrZXMgY2hvaWNlIG1lYW5pbmdmdWwhJyxcbiAgICAgIHJlZmxlY3Rpb25Qcm9tcHQ6XG4gICAgICAgICdEaXNjdXNzIHRvZ2V0aGVyOiBXaGF0IGhlbHBzIHlvdSBwYXVzZSBhbmQgZGVsaWJlcmF0ZSB3aGVuIGEgcXVpY2sgc2hvcnRjdXQgbG9va3MgdGVtcHRpbmc/JyxcbiAgICB9LFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gTEVWRUwgMzogUkVBU09ORUQgQUdFTkNZIChDb21wYXRpYmlsaXNtKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2xldmVsXzNfY29tcGF0aWJpbGlzbScsXG4gICAgaW5kZXg6IDIsXG4gICAgdGl0bGU6ICdSZWFzb25lZCBBZ2VuY3knLFxuICAgIHN1YnRpdGxlOiAnQ29tcGF0aWJpbGlzbSBpbiBBY3Rpb24nLFxuICAgIGNvbmNlcHRJZDogJ2NvbXBhdGliaWxpc20nLFxuICAgIGNvbHM6IDYsXG4gICAgcm93czogNSxcbiAgICBvYmplY3RpdmVUZXh0OiAnQ29tYmluZSBHZW5ldGljcywgSGFiaXQsIGFuZCBSZWZsZWN0aW9uIHRocm91Z2ggdGhlIERlbGliZXJhdGlvbiBHYXRlIGludG8gQWNjb3VudGFibGUgQ2hvaWNlLicsXG4gICAgaW50cm9UaXRsZTogJ0NvbmNlcHQ6IENvbXBhdGliaWxpc20nLFxuICAgIGludHJvQm9keTpcbiAgICAgICdXaGF0IGlmIGNhdXNlLWFuZC1lZmZlY3QgYW5kIGZyZWUgY2hvaWNlIHdvcmsgdG9nZXRoZXI/IEluIENvbXBhdGliaWxpc20sIGFuIEFjY291bnRhYmxlIENob2ljZSBoYXBwZW5zIHdoZW4geW91ciBHZW5ldGljcywgSGFiaXRzLCBhbmQgY29uc2Npb3VzIFJlZmxlY3Rpb24gYWxpZ25cdTIwMTRndWlkZWQgYnkgeW91ciBvd24gcmVhc29uZWQgdmFsdWVzIHJhdGhlciB0aGFuIGJsaW5kIGltcHVsc2UuJyxcbiAgICB0aWxlczogW1xuICAgICAge1xuICAgICAgICBjb2w6IDAsXG4gICAgICAgIHJvdzogMCxcbiAgICAgICAga2luZDogJ29yaWdpbicsXG4gICAgICAgIG9yaWdpbjogeyBzaWduYWw6ICdnZW5ldGljcycsIGxhYmVsOiAnR2VuZXRpY3MnLCBzdWJsYWJlbDogJ1RlbXBlcmFtZW50Jywgb3V0RGlyczogWzFdIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogMCxcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ2VsYm93JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMCwgLy8gbmVlZHMgMiAoVy1TKVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAxLFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdzdHJhaWdodCcsXG4gICAgICAgIGluaXRpYWxSb3Q6IDAsIC8vIG5lZWRzIDEgKE4tUylcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMCxcbiAgICAgICAgcm93OiAyLFxuICAgICAgICBraW5kOiAnb3JpZ2luJyxcbiAgICAgICAgb3JpZ2luOiB7IHNpZ25hbDogJ2hhYml0JywgbGFiZWw6ICdIYWJpdCcsIHN1YmxhYmVsOiAnUHJhY3RpY2UnLCBvdXREaXJzOiBbMV0gfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMSxcbiAgICAgICAgcm93OiAyLFxuICAgICAgICBraW5kOiAncGlwZScsXG4gICAgICAgIHNoYXBlOiAndGVlJyxcbiAgICAgICAgaW5pdGlhbFJvdDogMiwgLy8gbmVlZHMgMCAoTi1FLVcpXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDAsXG4gICAgICAgIHJvdzogNCxcbiAgICAgICAga2luZDogJ29yaWdpbicsXG4gICAgICAgIG9yaWdpbjogeyBzaWduYWw6ICdyZWZsZWN0aW9uJywgbGFiZWw6ICdSZWZsZWN0aW9uJywgc3VibGFiZWw6ICdDb3JlIFZhbHVlcycsIG91dERpcnM6IFsxXSB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAxLFxuICAgICAgICByb3c6IDQsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdzdHJhaWdodCcsXG4gICAgICAgIGluaXRpYWxSb3Q6IDEsIC8vIG5lZWRzIDAgKEUtVylcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMixcbiAgICAgICAgcm93OiA0LFxuICAgICAgICBraW5kOiAncGlwZScsXG4gICAgICAgIHNoYXBlOiAnZWxib3cnLFxuICAgICAgICBpbml0aWFsUm90OiAxLCAvLyBuZWVkcyAzIChXLU4pXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDIsXG4gICAgICAgIHJvdzogMyxcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ3N0cmFpZ2h0JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMCwgLy8gbmVlZHMgMSAoTi1TKVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAyLFxuICAgICAgICByb3c6IDIsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICd0ZWUnLFxuICAgICAgICBpbml0aWFsUm90OiAwLCAvLyBuZWVkcyAyIChFLVMtVylcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMyxcbiAgICAgICAgcm93OiAyLFxuICAgICAgICBraW5kOiAnZGVsaWJlcmF0aW9uJyxcbiAgICAgICAgZGVsaWJlcmF0aW9uOiB7XG4gICAgICAgICAgdGl0bGU6ICdJbnRlcm5hbCBDaGVjaycsXG4gICAgICAgICAgaW5wdXREaXJzOiBbM10sXG4gICAgICAgICAgaW5pdGlhbE9wdGlvbjogMCxcbiAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICB7IGxhYmVsOiAnSW1wdWxzZScsIG91dERpcjogMCwgZGVzY3JpcHRpb246ICdBY3Qgd2l0aG91dCB0aGlua2luZy4nIH0sXG4gICAgICAgICAgICB7IGxhYmVsOiAnUmVhc29uZWQnLCBvdXREaXI6IDEsIGRlc2NyaXB0aW9uOiAnQWxpZ24gd2l0aCB5b3VyIHZhbHVlcy4nIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICAvLyBJbXB1bHNlIGJyYW5jaFxuICAgICAge1xuICAgICAgICBjb2w6IDMsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ3N0cmFpZ2h0JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMSwgLy8gTi1TXG4gICAgICAgIGxvY2tlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMyxcbiAgICAgICAgcm93OiAwLFxuICAgICAgICBraW5kOiAnb3V0Y29tZScsXG4gICAgICAgIG91dGNvbWU6IHtcbiAgICAgICAgICBsYWJlbDogJ0F1dG9waWxvdCcsXG4gICAgICAgICAgc3VibGFiZWw6ICdVbmV4YW1pbmVkJyxcbiAgICAgICAgICBpbnB1dERpcnM6IFsyXSxcbiAgICAgICAgICByZXF1aXJlZFNpZ25hbHM6IFsnaGFiaXQnXSxcbiAgICAgICAgICBpc0dvYWw6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrVGV4dDogJ0F1dG9waWxvdCBza2lwcyBSZWZsZWN0aW9uISBUYXAgdGhlIEludGVybmFsIENoZWNrIGdhdGUgdG8gc3dpdGNoIHRvIFJlYXNvbmVkLicsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAgLy8gQ29tcGF0aWJpbGlzbSBnb2FsIGJyYW5jaFxuICAgICAge1xuICAgICAgICBjb2w6IDQsXG4gICAgICAgIHJvdzogMixcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ2VsYm93JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMywgLy8gbmVlZHMgMiAoVy1TKVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiA0LFxuICAgICAgICByb3c6IDMsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdlbGJvdycsXG4gICAgICAgIGluaXRpYWxSb3Q6IDIsIC8vIG5lZWRzIDAgKE4tRSlcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogNSxcbiAgICAgICAgcm93OiAzLFxuICAgICAgICBraW5kOiAnb3V0Y29tZScsXG4gICAgICAgIG91dGNvbWU6IHtcbiAgICAgICAgICBsYWJlbDogJ0FjY291bnRhYmxlIENob2ljZScsXG4gICAgICAgICAgc3VibGFiZWw6ICdSZWFzb25lZCBBZ2VuY3knLFxuICAgICAgICAgIGlucHV0RGlyczogWzNdLFxuICAgICAgICAgIHJlcXVpcmVkU2lnbmFsczogWydnZW5ldGljcycsICdoYWJpdCcsICdyZWZsZWN0aW9uJ10sXG4gICAgICAgICAgaXNHb2FsOiB0cnVlLFxuICAgICAgICAgIGZvcmJpZENvZXJjaW9uOiB0cnVlLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICAgIHN1bW1hcnk6IHtcbiAgICAgIGNoYWluQmFkZ2VzOiBbXG4gICAgICAgIHsgbGFiZWw6ICdHZW5ldGljcycsIGNvbG9yOiAnI2Y1YTYyMycgfSxcbiAgICAgICAgeyBsYWJlbDogJ0hhYml0JywgY29sb3I6ICcjYjM3YWZmJyB9LFxuICAgICAgICB7IGxhYmVsOiAnUmVmbGVjdGlvbicsIGNvbG9yOiAnI2ZmZTY4MCcgfSxcbiAgICAgICAgeyBsYWJlbDogJ0FjY291bnRhYmxlIENob2ljZScsIGNvbG9yOiAnIzRhZGU4MCcgfSxcbiAgICAgIF0sXG4gICAgICB0YWtlYXdheVRpdGxlOiAnRnJlZWRvbSBXaXRoaW4gQ2F1c2UgJiBFZmZlY3QnLFxuICAgICAgdGFrZWF3YXlCb2R5OlxuICAgICAgICAnQ29tcGF0aWJpbGlzbSBzaG93cyB5b3UgZG9uXHUyMDE5dCBoYXZlIHRvIGVzY2FwZSB5b3VyIHBhc3Qgb3IgYmlvbG9neSB0byBiZSBmcmVlLiBXaGVuIHlvdXIgdHJhaXRzLCBsZWFybmVkIGhhYml0cywgYW5kIGNvbnNjaW91cyByZWZsZWN0aW9uIGhhcm1vbml6ZSBpbnRvIGEgcmVhc29uZWQgY2hvaWNlLCB0aGF0IGNob2ljZSBpcyBnZW51aW5lbHkgeW91cnMhJyxcbiAgICAgIHJlZmxlY3Rpb25Qcm9tcHQ6XG4gICAgICAgICdEaXNjdXNzIHRvZ2V0aGVyOiBXaGF0IGlzIG9uZSBwZXJzb25hbCB2YWx1ZSB0aGF0IGhlbHBzIHN0ZWVyIHlvdXIgaGFiaXRzIGluIGEgcG9zaXRpdmUgZGlyZWN0aW9uPycsXG4gICAgfSxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIExFVkVMIDQ6IFRIRSBTVURERU4gUFJFU1NVUkUgKEV4dGVybmFsIENvZXJjaW9uIEV2ZW50KVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2xldmVsXzRfY29lcmNpb24nLFxuICAgIGluZGV4OiAzLFxuICAgIHRpdGxlOiAnVGhlIFN1ZGRlbiBQcmVzc3VyZScsXG4gICAgc3VidGl0bGU6ICdFeHRlcm5hbCBDb2VyY2lvbiBFdmVudCcsXG4gICAgY29uY2VwdElkOiAnZXh0ZXJuYWxfY29lcmNpb24nLFxuICAgIHNlY29uZGFyeUNvbmNlcHRJZDogJ21vcmFsX3Jlc3BvbnNpYmlsaXR5JyxcbiAgICBjb2xzOiA3LFxuICAgIHJvd3M6IDUsXG4gICAgb2JqZWN0aXZlVGV4dDogJ1JvdXRlIFJlZmxlY3Rpb24gJiBIYWJpdCB0byBBY2NvdW50YWJsZSBDaG9pY2VcdTIwMTRhbmQgYWRhcHQgaWYgRXh0ZXJuYWwgQ29lcmNpb24gY2xhbXBzIHRoZSB1cHBlciBwYXRoIScsXG4gICAgaW50cm9UaXRsZTogJ0hhemFyZCBBaGVhZDogRXh0ZXJuYWwgQ29lcmNpb24nLFxuICAgIGludHJvQm9keTpcbiAgICAgICdJbiByZWFsIGxpZmUsIG91dHNpZGUgcHJlc3N1cmVcdTIwMTRsaWtlIHBlZXIgcHJlc3N1cmUgb3Igc3VkZGVuIGZvcmNlZCBydWxlc1x1MjAxNGNhbiBoaWphY2sgeW91ciBlYXNpZXN0IHBhdGguIENvbm5lY3QgUmVmbGVjdGlvbiBhbmQgSGFiaXQgdG93YXJkIEFjY291bnRhYmxlIENob2ljZSwgYW5kIHdhdGNoIGhvdyBFeHRlcm5hbCBDb2VyY2lvbiBjaGFuZ2VzIHRoZSBib2FyZC4nLFxuICAgIGNvZXJjaW9uRXZlbnQ6IHtcbiAgICAgIHRyaWdnZXJBZnRlck1vdmVzOiAyLFxuICAgICAgdHJpZ2dlck9uVGlsZVBvd2VyZWQ6IHsgY29sOiAzLCByb3c6IDEgfSxcbiAgICAgIGFjdGl2YXRlTm9kZTogeyBjb2w6IDMsIHJvdzogMCB9LFxuICAgICAgY2xhbXBUaWxlczogW1xuICAgICAgICB7IGNvbDogMywgcm93OiAxLCBmb3JjZVJvdDogMCB9LFxuICAgICAgICB7IGNvbDogNCwgcm93OiAxLCBmb3JjZVJvdDogMCB9LFxuICAgICAgXSxcbiAgICAgIGFsZXJ0VGl0bGU6ICdFeHRlcm5hbCBDb2VyY2lvbiBTdXJnZSEnLFxuICAgICAgYWxlcnRCb2R5OlxuICAgICAgICAnUGVlciBQcmVzc3VyZSBqdXN0IGNsYW1wZWQgdGhlIHVwcGVyIGNpcmN1aXQgaW4gY3JpbXNvbiEgQW55IHNpZ25hbCB0b3VjaGluZyB0aGF0IGNvZXJjZWQgbGluZSBsb3NlcyBmcmVlZG9tIGFuZCByZWR1Y2VzIG1vcmFsIHJlc3BvbnNpYmlsaXR5LiBSb3RhdGUgdGhlIGp1bmN0aW9uIGF0IChDMywgUjIpIHRvIGRpc2Nvbm5lY3QgZnJvbSBjb2VyY2lvbiBhbmQgcmVyb3V0ZSB0aHJvdWdoIHRoZSBsb3dlciBEZWxpYmVyYXRpb24gR2F0ZSEnLFxuICAgICAgY29uY2VwdElkOiAnZXh0ZXJuYWxfY29lcmNpb24nLFxuICAgIH0sXG4gICAgdGlsZXM6IFtcbiAgICAgIHtcbiAgICAgICAgY29sOiAwLFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGtpbmQ6ICdvcmlnaW4nLFxuICAgICAgICBvcmlnaW46IHsgc2lnbmFsOiAncmVmbGVjdGlvbicsIGxhYmVsOiAnUmVmbGVjdGlvbicsIHN1YmxhYmVsOiAnWW91ciBWYWx1ZXMnLCBvdXREaXJzOiBbMV0gfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMSxcbiAgICAgICAgcm93OiAxLFxuICAgICAgICBraW5kOiAncGlwZScsXG4gICAgICAgIHNoYXBlOiAndGVlJyxcbiAgICAgICAgaW5pdGlhbFJvdDogMCwgLy8gbmVlZHMgMiAoRS1TLVcpXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDAsXG4gICAgICAgIHJvdzogMixcbiAgICAgICAga2luZDogJ29yaWdpbicsXG4gICAgICAgIG9yaWdpbjogeyBzaWduYWw6ICdoYWJpdCcsIGxhYmVsOiAnSGFiaXQnLCBzdWJsYWJlbDogJ0ludGVncml0eScsIG91dERpcnM6IFsxXSB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAxLFxuICAgICAgICByb3c6IDIsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdlbGJvdycsXG4gICAgICAgIGluaXRpYWxSb3Q6IDEsIC8vIG5lZWRzIDMgKFctTilcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMixcbiAgICAgICAgcm93OiAxLFxuICAgICAgICBraW5kOiAncGlwZScsXG4gICAgICAgIHNoYXBlOiAndGVlJyxcbiAgICAgICAgaW5pdGlhbFJvdDogMCwgLy8gaW5pdGlhbGx5IE4tRS1XIChjb25uZWN0cyB0byB1cHBlciBjb2VyY2lvbik7IHJvdGF0ZSB0byAzIChOLVMtVykgdG8gc2V2ZXIgRSAmIGdvIFMhXG4gICAgICB9LFxuICAgICAgLy8gQ29lcmNpb24gbm9kZSArIHVwcGVyIGNvZXJjZWQgcGF0aFxuICAgICAge1xuICAgICAgICBjb2w6IDMsXG4gICAgICAgIHJvdzogMCxcbiAgICAgICAga2luZDogJ2NvZXJjaW9uJyxcbiAgICAgICAgY29lcmNpb246IHtcbiAgICAgICAgICBsYWJlbDogJ1BlZXIgUHJlc3N1cmUnLFxuICAgICAgICAgIG91dERpcnM6IFsyXSxcbiAgICAgICAgICBpbml0aWFsbHlBY3RpdmU6IGZhbHNlLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAzLFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICd0ZWUnLFxuICAgICAgICBpbml0aWFsUm90OiAwLCAvLyBOLUUtV1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiA0LFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdzdHJhaWdodCcsXG4gICAgICAgIGluaXRpYWxSb3Q6IDAsIC8vIEUtV1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiA1LFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdzdHJhaWdodCcsXG4gICAgICAgIGluaXRpYWxSb3Q6IDAsXG4gICAgICAgIGxvY2tlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogNixcbiAgICAgICAgcm93OiAxLFxuICAgICAgICBraW5kOiAnb3V0Y29tZScsXG4gICAgICAgIG91dGNvbWU6IHtcbiAgICAgICAgICBsYWJlbDogJ0NvZXJjZWQgQWN0aW9uJyxcbiAgICAgICAgICBzdWJsYWJlbDogJ1JlZHVjZWQgQmxhbWUnLFxuICAgICAgICAgIGlucHV0RGlyczogWzNdLFxuICAgICAgICAgIHJlcXVpcmVkU2lnbmFsczogWydjb2VyY2lvbiddLFxuICAgICAgICAgIGlzR29hbDogZmFsc2UsXG4gICAgICAgICAgZmVlZGJhY2tUZXh0OiAnT3V0c2lkZSBwcmVzc3VyZSBoaWphY2tlZCB0aGUgdXBwZXIgcGF0aCEgRGlzY29ubmVjdCB0aGUganVuY3Rpb24gZnJvbSByZWQgY29lcmNpb24gYW5kIHJvdXRlIGRvd253YXJkLicsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAgLy8gTG93ZXIgRGVsaWJlcmF0aW9uIGJ5cGFzc1xuICAgICAge1xuICAgICAgICBjb2w6IDIsXG4gICAgICAgIHJvdzogMixcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ3N0cmFpZ2h0JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMCwgLy8gbmVlZHMgMSAoTi1TKVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAyLFxuICAgICAgICByb3c6IDMsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdlbGJvdycsXG4gICAgICAgIGluaXRpYWxSb3Q6IDIsIC8vIG5lZWRzIDAgKE4tRSlcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMyxcbiAgICAgICAgcm93OiAzLFxuICAgICAgICBraW5kOiAnZGVsaWJlcmF0aW9uJyxcbiAgICAgICAgZGVsaWJlcmF0aW9uOiB7XG4gICAgICAgICAgdGl0bGU6ICdIYW5kbGUgUHJlc3N1cmUnLFxuICAgICAgICAgIGlucHV0RGlyczogWzNdLFxuICAgICAgICAgIGluaXRpYWxPcHRpb246IDAsXG4gICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgeyBsYWJlbDogJ0dpdmUgSW4nLCBvdXREaXI6IDIsIGRlc2NyaXB0aW9uOiAnRm9sbG93IHRoZSBjcm93ZC4nIH0sXG4gICAgICAgICAgICB7IGxhYmVsOiAnU3RhbmQgRmlybScsIG91dERpcjogMSwgZGVzY3JpcHRpb246ICdLZWVwIHlvdXIgYWdlbmN5LicgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAzLFxuICAgICAgICByb3c6IDQsXG4gICAgICAgIGtpbmQ6ICdvdXRjb21lJyxcbiAgICAgICAgb3V0Y29tZToge1xuICAgICAgICAgIGxhYmVsOiAnQ29uZm9ybWl0eScsXG4gICAgICAgICAgc3VibGFiZWw6ICdDcm93ZCBSdWxlcycsXG4gICAgICAgICAgaW5wdXREaXJzOiBbMF0sXG4gICAgICAgICAgcmVxdWlyZWRTaWduYWxzOiBbJ3JlZmxlY3Rpb24nXSxcbiAgICAgICAgICBpc0dvYWw6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrVGV4dDogJ1RhcCB0aGUgSGFuZGxlIFByZXNzdXJlIGdhdGUgdG8gc3dpdGNoIGZyb20gR2l2ZSBJbiB0byBTdGFuZCBGaXJtIScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDQsXG4gICAgICAgIHJvdzogMyxcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ3N0cmFpZ2h0JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMSwgLy8gbmVlZHMgMCAoRS1XKVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiA1LFxuICAgICAgICByb3c6IDMsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdzdHJhaWdodCcsXG4gICAgICAgIGluaXRpYWxSb3Q6IDEsIC8vIG5lZWRzIDAgKEUtVylcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogNixcbiAgICAgICAgcm93OiAzLFxuICAgICAgICBraW5kOiAnb3V0Y29tZScsXG4gICAgICAgIG91dGNvbWU6IHtcbiAgICAgICAgICBsYWJlbDogJ0FjY291bnRhYmxlIENob2ljZScsXG4gICAgICAgICAgc3VibGFiZWw6ICdVbmNvZXJjZWQnLFxuICAgICAgICAgIGlucHV0RGlyczogWzNdLFxuICAgICAgICAgIHJlcXVpcmVkU2lnbmFsczogWydyZWZsZWN0aW9uJywgJ2hhYml0J10sXG4gICAgICAgICAgaXNHb2FsOiB0cnVlLFxuICAgICAgICAgIGZvcmJpZENvZXJjaW9uOiB0cnVlLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICAgIHN1bW1hcnk6IHtcbiAgICAgIGNoYWluQmFkZ2VzOiBbXG4gICAgICAgIHsgbGFiZWw6ICdQZWVyIFByZXNzdXJlIEJsb2NrZWQnLCBjb2xvcjogJyNmZjRkNWEnIH0sXG4gICAgICAgIHsgbGFiZWw6ICdSZWZsZWN0aW9uICsgSGFiaXQnLCBjb2xvcjogJyNmZmU2ODAnIH0sXG4gICAgICAgIHsgbGFiZWw6ICdTdGFuZCBGaXJtJywgY29sb3I6ICcjMzhkOWY1JyB9LFxuICAgICAgICB7IGxhYmVsOiAnQWNjb3VudGFibGUgQ2hvaWNlJywgY29sb3I6ICcjNGFkZTgwJyB9LFxuICAgICAgXSxcbiAgICAgIHRha2Vhd2F5VGl0bGU6ICdDb2VyY2lvbiBTaHJpbmtzIEZyZWVkb21cdTIwMTRSZXJvdXRpbmcgUmVjbGFpbXMgSXQnLFxuICAgICAgdGFrZWF3YXlCb2R5OlxuICAgICAgICAnQ29tcGF0aWJpbGlzdHMgZHJhdyBhIGJyaWdodCBsaW5lIGJldHdlZW4gaW50ZXJuYWwgY2F1c2VzICh5b3VyIG93biB2YWx1ZXMpIGFuZCBFeHRlcm5hbCBDb2VyY2lvbiAoZm9yY2Ugb3IgcHJlc3N1cmUpLiBXaGVuIHNvbWVvbmUgdHJ1bHkgZm9yY2VzIHlvdXIgaGFuZCwgbW9yYWwgcmVzcG9uc2liaWxpdHkgZGVjcmVhc2VzXHUyMDE0YnV0IG5vdGljaW5nIHByZXNzdXJlIGxldHMgeW91IGRlbGliZXJhdGVseSBjaG9vc2UgYW5vdGhlciBwYXRoLicsXG4gICAgICByZWZsZWN0aW9uUHJvbXB0OlxuICAgICAgICAnRGlzY3VzcyB0b2dldGhlcjogV2hlbiBoYXZlIHlvdSBmZWx0IHBlZXIgcHJlc3N1cmUsIGFuZCB3aGF0IGhlbHBlZCB5b3Ugc3RlcCBiYWNrIGFuZCBjaG9vc2UgZm9yIHlvdXJzZWxmPycsXG4gICAgfSxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIExFVkVMIDU6IFJFQUwtV09STEQgSU5URUdSQVRJT04gXHUyMDE0IFRIRSBHUk9VUCBQUk9KRUNUIERJTEVNTUFcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdsZXZlbF81X3JlYWx3b3JsZCcsXG4gICAgaW5kZXg6IDQsXG4gICAgdGl0bGU6ICdUaGUgR3JvdXAgUHJvamVjdCcsXG4gICAgc3VidGl0bGU6ICdSZWFsLVdvcmxkIENoYXJhY3RlciBHcm93dGgnLFxuICAgIGNvbmNlcHRJZDogJ2NoYXJhY3Rlcl9ncm93dGgnLFxuICAgIHNlY29uZGFyeUNvbmNlcHRJZDogJ2NvbXBhdGliaWxpc20nLFxuICAgIGNvbHM6IDcsXG4gICAgcm93czogNSxcbiAgICBvYmplY3RpdmVUZXh0OiAnQ29tYmluZSBDbG9jayBQcmVzc3VyZSwgUGFzdCBIb25lc3R5ICYgVGVhbSBWYWx1ZXMgdGhyb3VnaCBib3RoIEdhdGVzIHRvIFNwZWFrIFVwICYgR3Jvdy4nLFxuICAgIGludHJvVGl0bGU6ICdSZWFsLVdvcmxkIERpbGVtbWE6IDEwIE1pbnV0ZXMgdG8gUHJlc2VudCcsXG4gICAgaW50cm9Cb2R5OlxuICAgICAgJ1lvdSBqdXN0IHNwb3R0ZWQgYSBmYWN0dWFsIGVycm9yIGluIHlvdXIgdGVhbVx1MjAxOXMgc2NpZW5jZSBzbGlkZXMgcmlnaHQgYmVmb3JlIGNsYXNzISBTb2NpYWwgRmVhciBpcyBhbHJlYWR5IGFjdGl2ZSBhYm92ZVx1MjAxNGNvbWJpbmUgRW52aXJvbm1lbnQsIEhhYml0LCBhbmQgUmVmbGVjdGlvbiwgdGhlbiBzdGVlciB0aHJvdWdoIGJvdGggRGVsaWJlcmF0aW9uIEdhdGVzIHRvIG93biB0aGUgbWlzdGFrZSBhbmQgZml4IGl0IHRvZ2V0aGVyLicsXG4gICAgdGlsZXM6IFtcbiAgICAgIHtcbiAgICAgICAgY29sOiAwLFxuICAgICAgICByb3c6IDAsXG4gICAgICAgIGtpbmQ6ICdvcmlnaW4nLFxuICAgICAgICBvcmlnaW46IHsgc2lnbmFsOiAnZW52aXJvbm1lbnQnLCBsYWJlbDogJ0Vudmlyb25tZW50Jywgc3VibGFiZWw6ICcxMCBNaW4gTGVmdCcsIG91dERpcnM6IFsxXSB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAxLFxuICAgICAgICByb3c6IDAsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdlbGJvdycsXG4gICAgICAgIGluaXRpYWxSb3Q6IDAsIC8vIG5lZWRzIDIgKFctUylcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMSxcbiAgICAgICAgcm93OiAxLFxuICAgICAgICBraW5kOiAncGlwZScsXG4gICAgICAgIHNoYXBlOiAnc3RyYWlnaHQnLFxuICAgICAgICBpbml0aWFsUm90OiAwLCAvLyBuZWVkcyAxIChOLVMpXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDAsXG4gICAgICAgIHJvdzogMixcbiAgICAgICAga2luZDogJ29yaWdpbicsXG4gICAgICAgIG9yaWdpbjogeyBzaWduYWw6ICdoYWJpdCcsIGxhYmVsOiAnSGFiaXQnLCBzdWJsYWJlbDogJ1Bhc3QgSG9uZXN0eScsIG91dERpcnM6IFsxXSB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAxLFxuICAgICAgICByb3c6IDIsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICd0ZWUnLFxuICAgICAgICBpbml0aWFsUm90OiAyLCAvLyBuZWVkcyAwIChOLUUtVylcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMCxcbiAgICAgICAgcm93OiA0LFxuICAgICAgICBraW5kOiAnb3JpZ2luJyxcbiAgICAgICAgb3JpZ2luOiB7IHNpZ25hbDogJ3JlZmxlY3Rpb24nLCBsYWJlbDogJ1JlZmxlY3Rpb24nLCBzdWJsYWJlbDogJ1RlYW0gVmFsdWVzJywgb3V0RGlyczogWzFdIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDEsXG4gICAgICAgIHJvdzogNCxcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ3N0cmFpZ2h0JyxcbiAgICAgICAgaW5pdGlhbFJvdDogMSwgLy8gbmVlZHMgMCAoRS1XKVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgY29sOiAyLFxuICAgICAgICByb3c6IDQsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdlbGJvdycsXG4gICAgICAgIGluaXRpYWxSb3Q6IDEsIC8vIG5lZWRzIDMgKFctTilcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogMixcbiAgICAgICAgcm93OiAzLFxuICAgICAgICBraW5kOiAncGlwZScsXG4gICAgICAgIHNoYXBlOiAnc3RyYWlnaHQnLFxuICAgICAgICBpbml0aWFsUm90OiAwLCAvLyBuZWVkcyAxIChOLVMpXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDIsXG4gICAgICAgIHJvdzogMixcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ3RlZScsXG4gICAgICAgIGluaXRpYWxSb3Q6IDAsIC8vIG5lZWRzIDIgKEUtUy1XKVxuICAgICAgfSxcbiAgICAgIC8vIERlbGliZXJhdGlvbiBHYXRlICMxXG4gICAgICB7XG4gICAgICAgIGNvbDogMyxcbiAgICAgICAgcm93OiAyLFxuICAgICAgICBraW5kOiAnZGVsaWJlcmF0aW9uJyxcbiAgICAgICAgZGVsaWJlcmF0aW9uOiB7XG4gICAgICAgICAgdGl0bGU6ICdGYWNlIE1pc3Rha2UnLFxuICAgICAgICAgIGlucHV0RGlyczogWzNdLFxuICAgICAgICAgIGluaXRpYWxPcHRpb246IDAsXG4gICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgeyBsYWJlbDogJ0hpZGUgRXJyb3InLCBvdXREaXI6IDAsIGRlc2NyaXB0aW9uOiAnSG9wZSBub2JvZHkgbm90aWNlcy4nIH0sXG4gICAgICAgICAgICB7IGxhYmVsOiAnT3duIEl0Jywgb3V0RGlyOiAxLCBkZXNjcmlwdGlvbjogJ1RlbGwgeW91ciB0ZWFtbWF0ZXMuJyB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAgLy8gQWN0aXZlIENvZXJjaW9uIGJyYW5jaCBhYm92ZSBHYXRlICMxXG4gICAgICB7XG4gICAgICAgIGNvbDogMyxcbiAgICAgICAgcm93OiAwLFxuICAgICAgICBraW5kOiAnY29lcmNpb24nLFxuICAgICAgICBjb2VyY2lvbjoge1xuICAgICAgICAgIGxhYmVsOiAnU29jaWFsIEZlYXInLFxuICAgICAgICAgIG91dERpcnM6IFsyXSxcbiAgICAgICAgICBpbml0aWFsbHlBY3RpdmU6IHRydWUsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDMsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAga2luZDogJ3BpcGUnLFxuICAgICAgICBzaGFwZTogJ3RlZScsXG4gICAgICAgIGluaXRpYWxSb3Q6IDEsIC8vIE4tRS1TXG4gICAgICAgIGxvY2tlZDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogNCxcbiAgICAgICAgcm93OiAxLFxuICAgICAgICBraW5kOiAncGlwZScsXG4gICAgICAgIHNoYXBlOiAnc3RyYWlnaHQnLFxuICAgICAgICBpbml0aWFsUm90OiAwLFxuICAgICAgICBsb2NrZWQ6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDUsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAga2luZDogJ291dGNvbWUnLFxuICAgICAgICBvdXRjb21lOiB7XG4gICAgICAgICAgbGFiZWw6ICdTaWxlbnQgUmVncmV0JyxcbiAgICAgICAgICBzdWJsYWJlbDogJ0ZlYXIgV29uJyxcbiAgICAgICAgICBpbnB1dERpcnM6IFszXSxcbiAgICAgICAgICByZXF1aXJlZFNpZ25hbHM6IFsnY29lcmNpb24nXSxcbiAgICAgICAgICBpc0dvYWw6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrVGV4dDogJ1NvY2lhbCBGZWFyIHB1bGxzIHRvd2FyZCBoaWRpbmcgdGhlIGVycm9yLiBGbGlwIEZhY2UgTWlzdGFrZSB0byBPd24gSXQhJyxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICAvLyBCcmlkZ2UgdG8gRGVsaWJlcmF0aW9uIEdhdGUgIzJcbiAgICAgIHtcbiAgICAgICAgY29sOiA0LFxuICAgICAgICByb3c6IDIsXG4gICAgICAgIGtpbmQ6ICdwaXBlJyxcbiAgICAgICAgc2hhcGU6ICdzdHJhaWdodCcsXG4gICAgICAgIGluaXRpYWxSb3Q6IDEsIC8vIG5lZWRzIDAgKEUtVylcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogNSxcbiAgICAgICAgcm93OiAyLFxuICAgICAgICBraW5kOiAnZGVsaWJlcmF0aW9uJyxcbiAgICAgICAgZGVsaWJlcmF0aW9uOiB7XG4gICAgICAgICAgdGl0bGU6ICdUZWFtIEFjdGlvbicsXG4gICAgICAgICAgaW5wdXREaXJzOiBbM10sXG4gICAgICAgICAgaW5pdGlhbE9wdGlvbjogMCxcbiAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICB7IGxhYmVsOiAnQmxhbWUnLCBvdXREaXI6IDIsIGRlc2NyaXB0aW9uOiAnUG9pbnQgZmluZ2Vycy4nIH0sXG4gICAgICAgICAgICB7IGxhYmVsOiAnRml4IFRvZ2V0aGVyJywgb3V0RGlyOiAxLCBkZXNjcmlwdGlvbjogJ1NvbHZlIGl0IGFzIGEgdGVhbS4nIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGNvbDogNSxcbiAgICAgICAgcm93OiAzLFxuICAgICAgICBraW5kOiAncGlwZScsXG4gICAgICAgIHNoYXBlOiAnc3RyYWlnaHQnLFxuICAgICAgICBpbml0aWFsUm90OiAxLFxuICAgICAgICBsb2NrZWQ6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBjb2w6IDUsXG4gICAgICAgIHJvdzogNCxcbiAgICAgICAga2luZDogJ291dGNvbWUnLFxuICAgICAgICBvdXRjb21lOiB7XG4gICAgICAgICAgbGFiZWw6ICdCcm9rZW4gVHJ1c3QnLFxuICAgICAgICAgIHN1YmxhYmVsOiAnQmxhbWUgR2FtZScsXG4gICAgICAgICAgaW5wdXREaXJzOiBbMF0sXG4gICAgICAgICAgcmVxdWlyZWRTaWduYWxzOiBbJ2Vudmlyb25tZW50J10sXG4gICAgICAgICAgaXNHb2FsOiBmYWxzZSxcbiAgICAgICAgICBmZWVkYmFja1RleHQ6ICdCbGFtaW5nIGh1cnRzIHRoZSB0ZWFtLiBUYXAgVGVhbSBBY3Rpb24gdG8gY2hvb3NlIEZpeCBUb2dldGhlciEnLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIC8vIEZpbmFsIEdvYWxcbiAgICAgIHtcbiAgICAgICAgY29sOiA2LFxuICAgICAgICByb3c6IDIsXG4gICAgICAgIGtpbmQ6ICdvdXRjb21lJyxcbiAgICAgICAgb3V0Y29tZToge1xuICAgICAgICAgIGxhYmVsOiAnU3BlYWsgVXAgJiBHcm93JyxcbiAgICAgICAgICBzdWJsYWJlbDogJ0NoYXJhY3RlciBHcm93dGgnLFxuICAgICAgICAgIGlucHV0RGlyczogWzNdLFxuICAgICAgICAgIHJlcXVpcmVkU2lnbmFsczogWydlbnZpcm9ubWVudCcsICdoYWJpdCcsICdyZWZsZWN0aW9uJ10sXG4gICAgICAgICAgaXNHb2FsOiB0cnVlLFxuICAgICAgICAgIGZvcmJpZENvZXJjaW9uOiB0cnVlLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICAgIHN1bW1hcnk6IHtcbiAgICAgIGNoYWluQmFkZ2VzOiBbXG4gICAgICAgIHsgbGFiZWw6ICdUaW1lIFByZXNzdXJlJywgY29sb3I6ICcjMzhkOWY1JyB9LFxuICAgICAgICB7IGxhYmVsOiAnUGFzdCBIb25lc3R5JywgY29sb3I6ICcjYjM3YWZmJyB9LFxuICAgICAgICB7IGxhYmVsOiAnVGVhbSBWYWx1ZXMnLCBjb2xvcjogJyNmZmU2ODAnIH0sXG4gICAgICAgIHsgbGFiZWw6ICdPd24gSXQgKyBGaXggVG9nZXRoZXInLCBjb2xvcjogJyM0YWRlODAnIH0sXG4gICAgICBdLFxuICAgICAgdGFrZWF3YXlUaXRsZTogJ1RvZGF5XHUyMDE5cyBDaG9pY2UgQnVpbGRzIFRvbW9ycm93XHUyMDE5cyBDaGFyYWN0ZXInLFxuICAgICAgdGFrZWF3YXlCb2R5OlxuICAgICAgICAnRXZlbiB1bmRlciBhIHRpY2tpbmcgY2xvY2sgYW5kIHNvY2lhbCBuZXJ2ZXMsIHNwZWFraW5nIHVwIGFuZCBmaXhpbmcgYSBtaXN0YWtlIHRvZ2V0aGVyIHR1cm5zIHJlZmxlY3Rpb24gaW50byBhIHN0cm9uZ2VyIGhhYml0IGZvciBuZXh0IHRpbWUuIFRoYXQgZmVlZGJhY2sgbG9vcFx1MjAxNGZyb20gZGVsaWJlcmF0aW9uIHRvIGhhYml0XHUyMDE0aXMgaG93IGNoYXJhY3RlciBncm93cyEnLFxuICAgICAgcmVmbGVjdGlvblByb21wdDpcbiAgICAgICAgJ0ZhbWlseSAvIENsYXNzIENoYWxsZW5nZTogTmV4dCB0aW1lIHlvdSBmYWNlIGEgdG91Z2ggY2hvaWNlIGF0IHNjaG9vbCBvciBob21lLCBwYXVzZSBhbmQgYXNrOiBcIldoaWNoIGhhYml0IGFtIEkgc3RyZW5ndGhlbmluZyByaWdodCBub3c/XCInLFxuICAgIH0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB0eXBlIHtcbiAgRGlyZWN0aW9uLFxuICBMZXZlbERlZixcbiAgUGlwZVNoYXBlLFxuICBQb3dlcmVkRWRnZSxcbiAgU2lnbmFsVHlwZSxcbiAgU2ltdWxhdGlvblJlc3VsdCxcbiAgVGlsZVN0YXRlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IERJUl9EWDogUmVjb3JkPERpcmVjdGlvbiwgbnVtYmVyPiA9IHsgMDogMCwgMTogMSwgMjogMCwgMzogLTEgfTtcbmV4cG9ydCBjb25zdCBESVJfRFk6IFJlY29yZDxEaXJlY3Rpb24sIG51bWJlcj4gPSB7IDA6IC0xLCAxOiAwLCAyOiAxLCAzOiAwIH07XG5cbmV4cG9ydCBmdW5jdGlvbiBvcHBvc2l0ZURpcihkOiBEaXJlY3Rpb24pOiBEaXJlY3Rpb24ge1xuICByZXR1cm4gKChkICsgMikgJSA0KSBhcyBEaXJlY3Rpb247XG59XG5cbmNvbnN0IEJBU0VfUElQRV9QT1JUUzogUmVjb3JkPFBpcGVTaGFwZSwgRGlyZWN0aW9uW10+ID0ge1xuICBzdHJhaWdodDogWzEsIDNdLFxuICBlbGJvdzogWzAsIDFdLFxuICB0ZWU6IFswLCAxLCAzXSxcbiAgY3Jvc3M6IFswLCAxLCAyLCAzXSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRUaWxlT3V0cHV0UG9ydHModGlsZTogVGlsZVN0YXRlKTogRGlyZWN0aW9uW10ge1xuICBpZiAodGlsZS5raW5kID09PSAnb3JpZ2luJyAmJiB0aWxlLm9yaWdpbikge1xuICAgIHJldHVybiB0aWxlLm9yaWdpbi5vdXREaXJzO1xuICB9XG4gIGlmICh0aWxlLmtpbmQgPT09ICdjb2VyY2lvbicgJiYgdGlsZS5jb2VyY2lvbikge1xuICAgIHJldHVybiB0aWxlLmNvZXJjaW9uQWN0aXZlID8gdGlsZS5jb2VyY2lvbi5vdXREaXJzIDogW107XG4gIH1cbiAgaWYgKHRpbGUua2luZCA9PT0gJ3BpcGUnICYmIHRpbGUuc2hhcGUpIHtcbiAgICBjb25zdCBiYXNlID0gQkFTRV9QSVBFX1BPUlRTW3RpbGUuc2hhcGVdO1xuICAgIHJldHVybiBiYXNlLm1hcCgoZCkgPT4gKChkICsgdGlsZS5yb3RhdGlvbikgJSA0KSBhcyBEaXJlY3Rpb24pO1xuICB9XG4gIGlmICh0aWxlLmtpbmQgPT09ICdkZWxpYmVyYXRpb24nICYmIHRpbGUuZGVsaWJlcmF0aW9uKSB7XG4gICAgY29uc3Qgb3B0ID0gdGlsZS5kZWxpYmVyYXRpb24ub3B0aW9uc1t0aWxlLnNlbGVjdGVkT3B0aW9uXTtcbiAgICByZXR1cm4gW29wdC5vdXREaXJdO1xuICB9XG4gIHJldHVybiBbXTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFRpbGVJbnB1dFBvcnRzKHRpbGU6IFRpbGVTdGF0ZSk6IERpcmVjdGlvbltdIHtcbiAgaWYgKHRpbGUua2luZCA9PT0gJ3BpcGUnICYmIHRpbGUuc2hhcGUpIHtcbiAgICBjb25zdCBiYXNlID0gQkFTRV9QSVBFX1BPUlRTW3RpbGUuc2hhcGVdO1xuICAgIHJldHVybiBiYXNlLm1hcCgoZCkgPT4gKChkICsgdGlsZS5yb3RhdGlvbikgJSA0KSBhcyBEaXJlY3Rpb24pO1xuICB9XG4gIGlmICh0aWxlLmtpbmQgPT09ICdkZWxpYmVyYXRpb24nICYmIHRpbGUuZGVsaWJlcmF0aW9uKSB7XG4gICAgcmV0dXJuIHRpbGUuZGVsaWJlcmF0aW9uLmlucHV0RGlycztcbiAgfVxuICBpZiAodGlsZS5raW5kID09PSAnb3V0Y29tZScgJiYgdGlsZS5vdXRjb21lKSB7XG4gICAgcmV0dXJuIHRpbGUub3V0Y29tZS5pbnB1dERpcnM7XG4gIH1cbiAgcmV0dXJuIFtdO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0VGlsZUFsbFBvcnRzKHRpbGU6IFRpbGVTdGF0ZSk6IERpcmVjdGlvbltdIHtcbiAgY29uc3Qgc2V0ID0gbmV3IFNldDxEaXJlY3Rpb24+KCk7XG4gIGZvciAoY29uc3QgZCBvZiBnZXRUaWxlSW5wdXRQb3J0cyh0aWxlKSkgc2V0LmFkZChkKTtcbiAgZm9yIChjb25zdCBkIG9mIGdldFRpbGVPdXRwdXRQb3J0cyh0aWxlKSkgc2V0LmFkZChkKTtcbiAgaWYgKHRpbGUua2luZCA9PT0gJ2RlbGliZXJhdGlvbicgJiYgdGlsZS5kZWxpYmVyYXRpb24pIHtcbiAgICBmb3IgKGNvbnN0IG9wdCBvZiB0aWxlLmRlbGliZXJhdGlvbi5vcHRpb25zKSBzZXQuYWRkKG9wdC5vdXREaXIpO1xuICB9XG4gIHJldHVybiBBcnJheS5mcm9tKHNldCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVHcmlkRnJvbUxldmVsKGxldmVsOiBMZXZlbERlZik6IFRpbGVTdGF0ZVtdW10ge1xuICBjb25zdCBncmlkOiBUaWxlU3RhdGVbXVtdID0gW107XG4gIGZvciAobGV0IHIgPSAwOyByIDwgbGV2ZWwucm93czsgcisrKSB7XG4gICAgY29uc3Qgcm93OiBUaWxlU3RhdGVbXSA9IFtdO1xuICAgIGZvciAobGV0IGMgPSAwOyBjIDwgbGV2ZWwuY29sczsgYysrKSB7XG4gICAgICByb3cucHVzaCh7XG4gICAgICAgIGNvbDogYyxcbiAgICAgICAgcm93OiByLFxuICAgICAgICBraW5kOiAnZW1wdHknLFxuICAgICAgICByb3RhdGlvbjogMCxcbiAgICAgICAgdmlzdWFsQW5nbGU6IDAsXG4gICAgICAgIGxvY2tlZDogZmFsc2UsXG4gICAgICAgIGNvZXJjaW9uQ2xhbXBlZDogZmFsc2UsXG4gICAgICAgIHNlbGVjdGVkT3B0aW9uOiAwLFxuICAgICAgICBjb2VyY2lvbkFjdGl2ZTogZmFsc2UsXG4gICAgICAgIHNpZ25hbHM6IG5ldyBTZXQ8U2lnbmFsVHlwZT4oKSxcbiAgICAgICAgcG93ZXJlZDogZmFsc2UsXG4gICAgICAgIHNhdGlzZmllZDogZmFsc2UsXG4gICAgICAgIHB1bHNlUGhhc2U6IChjICogMC4zNyArIHIgKiAwLjYxKSAlIDEsXG4gICAgICB9KTtcbiAgICB9XG4gICAgZ3JpZC5wdXNoKHJvdyk7XG4gIH1cblxuICBmb3IgKGNvbnN0IGRlZiBvZiBsZXZlbC50aWxlcykge1xuICAgIGlmIChkZWYucm93IDwgMCB8fCBkZWYucm93ID49IGxldmVsLnJvd3MgfHwgZGVmLmNvbCA8IDAgfHwgZGVmLmNvbCA+PSBsZXZlbC5jb2xzKSBjb250aW51ZTtcbiAgICBjb25zdCByb3QgPSAoKGRlZi5pbml0aWFsUm90ID8/IDApICUgNCArIDQpICUgNDtcbiAgICBjb25zdCB0aWxlID0gZ3JpZFtkZWYucm93XVtkZWYuY29sXTtcbiAgICB0aWxlLmtpbmQgPSBkZWYua2luZDtcbiAgICB0aWxlLnNoYXBlID0gZGVmLnNoYXBlO1xuICAgIHRpbGUucm90YXRpb24gPSByb3Q7XG4gICAgdGlsZS52aXN1YWxBbmdsZSA9IChyb3QgKiBNYXRoLlBJKSAvIDI7XG4gICAgdGlsZS5sb2NrZWQgPSBCb29sZWFuKGRlZi5sb2NrZWQpO1xuICAgIHRpbGUub3JpZ2luID0gZGVmLm9yaWdpbjtcbiAgICB0aWxlLmRlbGliZXJhdGlvbiA9IGRlZi5kZWxpYmVyYXRpb247XG4gICAgdGlsZS5zZWxlY3RlZE9wdGlvbiA9IGRlZi5kZWxpYmVyYXRpb24/LmluaXRpYWxPcHRpb24gPz8gMDtcbiAgICB0aWxlLm91dGNvbWUgPSBkZWYub3V0Y29tZTtcbiAgICB0aWxlLmNvZXJjaW9uID0gZGVmLmNvZXJjaW9uO1xuICAgIHRpbGUuY29lcmNpb25BY3RpdmUgPSBCb29sZWFuKGRlZi5jb2VyY2lvbj8uaW5pdGlhbGx5QWN0aXZlKTtcbiAgICB0aWxlLnR1dG9yaWFsU3RlcCA9IGRlZi50dXRvcmlhbFN0ZXA7XG4gIH1cblxuICByZXR1cm4gZ3JpZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlQ2lyY3VpdChncmlkOiBUaWxlU3RhdGVbXVtdKTogU2ltdWxhdGlvblJlc3VsdCB7XG4gIGNvbnN0IHJvd3MgPSBncmlkLmxlbmd0aDtcbiAgY29uc3QgY29scyA9IHJvd3MgPiAwID8gZ3JpZFswXS5sZW5ndGggOiAwO1xuXG4gIC8vIFJlc2V0IGNvbXB1dGVkIHN0YXRlXG4gIGxldCB0b3RhbEFjdGl2ZVRpbGVzID0gMDtcbiAgZm9yIChsZXQgciA9IDA7IHIgPCByb3dzOyByKyspIHtcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IGNvbHM7IGMrKykge1xuICAgICAgY29uc3QgdCA9IGdyaWRbcl1bY107XG4gICAgICB0LnNpZ25hbHMuY2xlYXIoKTtcbiAgICAgIHQucG93ZXJlZCA9IGZhbHNlO1xuICAgICAgdC5zYXRpc2ZpZWQgPSBmYWxzZTtcbiAgICAgIGlmICh0LmtpbmQgIT09ICdlbXB0eScpIHRvdGFsQWN0aXZlVGlsZXMrKztcbiAgICB9XG4gIH1cblxuICAvLyBCRlMgcXVldWUgb2YgKGNvbCwgcm93LCBzaWduYWwpXG4gIGNvbnN0IHF1ZXVlOiBBcnJheTx7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlcjsgc2lnbmFsOiBTaWduYWxUeXBlIH0+ID0gW107XG5cbiAgZm9yIChsZXQgciA9IDA7IHIgPCByb3dzOyByKyspIHtcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IGNvbHM7IGMrKykge1xuICAgICAgY29uc3QgdCA9IGdyaWRbcl1bY107XG4gICAgICBpZiAodC5raW5kID09PSAnb3JpZ2luJyAmJiB0Lm9yaWdpbikge1xuICAgICAgICB0LnNpZ25hbHMuYWRkKHQub3JpZ2luLnNpZ25hbCk7XG4gICAgICAgIHQucG93ZXJlZCA9IHRydWU7XG4gICAgICAgIHF1ZXVlLnB1c2goeyBjb2w6IGMsIHJvdzogciwgc2lnbmFsOiB0Lm9yaWdpbi5zaWduYWwgfSk7XG4gICAgICB9IGVsc2UgaWYgKHQua2luZCA9PT0gJ2NvZXJjaW9uJyAmJiB0LmNvZXJjaW9uICYmIHQuY29lcmNpb25BY3RpdmUpIHtcbiAgICAgICAgdC5zaWduYWxzLmFkZCgnY29lcmNpb24nKTtcbiAgICAgICAgdC5wb3dlcmVkID0gdHJ1ZTtcbiAgICAgICAgcXVldWUucHVzaCh7IGNvbDogYywgcm93OiByLCBzaWduYWw6ICdjb2VyY2lvbicgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgZWRnZU1hcCA9IG5ldyBNYXA8c3RyaW5nLCBQb3dlcmVkRWRnZT4oKTtcblxuICB3aGlsZSAocXVldWUubGVuZ3RoID4gMCkge1xuICAgIGNvbnN0IGl0ZW0gPSBxdWV1ZS5zaGlmdCgpITtcbiAgICBjb25zdCBzcmMgPSBncmlkW2l0ZW0ucm93XVtpdGVtLmNvbF07XG4gICAgY29uc3Qgb3V0UG9ydHMgPSBnZXRUaWxlT3V0cHV0UG9ydHMoc3JjKTtcblxuICAgIGZvciAoY29uc3QgZGlyIG9mIG91dFBvcnRzKSB7XG4gICAgICBjb25zdCBuYyA9IGl0ZW0uY29sICsgRElSX0RYW2Rpcl07XG4gICAgICBjb25zdCBuciA9IGl0ZW0ucm93ICsgRElSX0RZW2Rpcl07XG4gICAgICBpZiAobnIgPCAwIHx8IG5yID49IHJvd3MgfHwgbmMgPCAwIHx8IG5jID49IGNvbHMpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBkc3QgPSBncmlkW25yXVtuY107XG4gICAgICBpZiAoZHN0LmtpbmQgPT09ICdlbXB0eScpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBkc3RJbnB1dHMgPSBnZXRUaWxlSW5wdXRQb3J0cyhkc3QpO1xuICAgICAgaWYgKCFkc3RJbnB1dHMuaW5jbHVkZXMob3Bwb3NpdGVEaXIoZGlyKSkpIGNvbnRpbnVlO1xuXG4gICAgICAvLyBSZWNvcmQgZGlyZWN0ZWQgZW5lcmdpemVkIGVkZ2UgZm9yIHBhcnRpY2xlIGZsb3dcbiAgICAgIGNvbnN0IGVkZ2VLZXkgPSBgJHtpdGVtLmNvbH0sJHtpdGVtLnJvd30tPiR7bmN9LCR7bnJ9YDtcbiAgICAgIGxldCBlZGdlID0gZWRnZU1hcC5nZXQoZWRnZUtleSk7XG4gICAgICBpZiAoIWVkZ2UpIHtcbiAgICAgICAgZWRnZSA9IHsgZnJvbUNvbDogaXRlbS5jb2wsIGZyb21Sb3c6IGl0ZW0ucm93LCB0b0NvbDogbmMsIHRvUm93OiBuciwgc2lnbmFsczogW10gfTtcbiAgICAgICAgZWRnZU1hcC5zZXQoZWRnZUtleSwgZWRnZSk7XG4gICAgICB9XG4gICAgICBpZiAoIWVkZ2Uuc2lnbmFscy5pbmNsdWRlcyhpdGVtLnNpZ25hbCkpIHtcbiAgICAgICAgZWRnZS5zaWduYWxzLnB1c2goaXRlbS5zaWduYWwpO1xuICAgICAgfVxuXG4gICAgICBpZiAoIWRzdC5zaWduYWxzLmhhcyhpdGVtLnNpZ25hbCkpIHtcbiAgICAgICAgZHN0LnNpZ25hbHMuYWRkKGl0ZW0uc2lnbmFsKTtcbiAgICAgICAgZHN0LnBvd2VyZWQgPSB0cnVlO1xuICAgICAgICAvLyBPdXRjb21lIHRpbGVzIGFyZSBzaW5rczsgcGlwZXMgYW5kIGRlbGliZXJhdGlvbiBnYXRlcyBwcm9wYWdhdGUgZnVydGhlclxuICAgICAgICBpZiAoZHN0LmtpbmQgPT09ICdwaXBlJyB8fCBkc3Qua2luZCA9PT0gJ2RlbGliZXJhdGlvbicpIHtcbiAgICAgICAgICBxdWV1ZS5wdXNoKHsgY29sOiBuYywgcm93OiBuciwgc2lnbmFsOiBpdGVtLnNpZ25hbCB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGxldCBwb3dlcmVkQ291bnQgPSAwO1xuICBsZXQgZ29hbFRvdGFsID0gMDtcbiAgbGV0IGdvYWxNZXQgPSAwO1xuICBsZXQgbm9uR29hbFRyaWdnZXJlZDogVGlsZVN0YXRlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBjb2VyY2lvbkNvbnRhbWluYXRlZEdvYWwgPSBmYWxzZTtcblxuICBmb3IgKGxldCByID0gMDsgciA8IHJvd3M7IHIrKykge1xuICAgIGZvciAobGV0IGMgPSAwOyBjIDwgY29sczsgYysrKSB7XG4gICAgICBjb25zdCB0ID0gZ3JpZFtyXVtjXTtcbiAgICAgIGlmICh0LnBvd2VyZWQpIHBvd2VyZWRDb3VudCsrO1xuICAgICAgaWYgKHQua2luZCA9PT0gJ291dGNvbWUnICYmIHQub3V0Y29tZSkge1xuICAgICAgICBjb25zdCBoYXNBbGxSZXF1aXJlZCA9IHQub3V0Y29tZS5yZXF1aXJlZFNpZ25hbHMuZXZlcnkoKHNpZykgPT4gdC5zaWduYWxzLmhhcyhzaWcpKTtcbiAgICAgICAgY29uc3QgaGFzQ29lcmNpb24gPSB0LnNpZ25hbHMuaGFzKCdjb2VyY2lvbicpO1xuICAgICAgICBjb25zdCBibG9ja2VkQnlDb2VyY2lvbiA9IEJvb2xlYW4odC5vdXRjb21lLmZvcmJpZENvZXJjaW9uKSAmJiBoYXNDb2VyY2lvbjtcbiAgICAgICAgaWYgKHQub3V0Y29tZS5pc0dvYWwpIHtcbiAgICAgICAgICBnb2FsVG90YWwrKztcbiAgICAgICAgICBpZiAoaGFzQWxsUmVxdWlyZWQgJiYgIWJsb2NrZWRCeUNvZXJjaW9uKSB7XG4gICAgICAgICAgICB0LnNhdGlzZmllZCA9IHRydWU7XG4gICAgICAgICAgICBnb2FsTWV0Kys7XG4gICAgICAgICAgfSBlbHNlIGlmIChoYXNBbGxSZXF1aXJlZCAmJiBibG9ja2VkQnlDb2VyY2lvbikge1xuICAgICAgICAgICAgY29lcmNpb25Db250YW1pbmF0ZWRHb2FsID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgaWYgKGhhc0FsbFJlcXVpcmVkKSB7XG4gICAgICAgICAgICB0LnNhdGlzZmllZCA9IHRydWU7XG4gICAgICAgICAgICAvLyBPbmx5IGZsYWcgYXMgZGlzdHJhY3RvciBmZWVkYmFjayBpZiBpdCByZWNlaXZlZCBub24tY29lcmNpb24gcGxheWVyIHNpZ25hbHNcbiAgICAgICAgICAgIC8vIG9yIGlmIGNvZXJjaW9uIGlzIHNwZWNpZmljYWxseSBtaXhlZCB3aXRoIHBsYXllciBzaWduYWxzXG4gICAgICAgICAgICBjb25zdCBoYXNQbGF5ZXJTaWduYWwgPVxuICAgICAgICAgICAgICB0LnNpZ25hbHMuaGFzKCdnZW5ldGljcycpIHx8XG4gICAgICAgICAgICAgIHQuc2lnbmFscy5oYXMoJ2Vudmlyb25tZW50JykgfHxcbiAgICAgICAgICAgICAgdC5zaWduYWxzLmhhcygnaGFiaXQnKSB8fFxuICAgICAgICAgICAgICB0LnNpZ25hbHMuaGFzKCdyZWZsZWN0aW9uJyk7XG4gICAgICAgICAgICBpZiAoaGFzUGxheWVyU2lnbmFsKSB7XG4gICAgICAgICAgICAgIG5vbkdvYWxUcmlnZ2VyZWQgPSB0O1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGNvbXBsZXRpb25SYXRpbyA9XG4gICAgdG90YWxBY3RpdmVUaWxlcyA+IDAgPyBNYXRoLm1pbigxLCBwb3dlcmVkQ291bnQgLyBNYXRoLm1heCgxLCB0b3RhbEFjdGl2ZVRpbGVzIC0gMSkpIDogMDtcblxuICByZXR1cm4ge1xuICAgIHBvd2VyZWRDb3VudCxcbiAgICB0b3RhbEFjdGl2ZVRpbGVzLFxuICAgIGNvbXBsZXRpb25SYXRpbyxcbiAgICBnb2FsU2F0aXNmaWVkOiBnb2FsVG90YWwgPiAwICYmIGdvYWxNZXQgPT09IGdvYWxUb3RhbCxcbiAgICBub25Hb2FsVHJpZ2dlcmVkLFxuICAgIGNvZXJjaW9uQ29udGFtaW5hdGVkR29hbCxcbiAgICBlZGdlczogQXJyYXkuZnJvbShlZGdlTWFwLnZhbHVlcygpKSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBTSUdOQUxfQ09MT1JTIH0gZnJvbSAnLi9jb25jZXB0cyc7XG5pbXBvcnQge1xuICBESVJfRFgsXG4gIERJUl9EWSxcbiAgZ2V0VGlsZUFsbFBvcnRzLFxuICBnZXRUaWxlT3V0cHV0UG9ydHMsXG59IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7XG4gIERpcmVjdGlvbixcbiAgTGV2ZWxEZWYsXG4gIFBvd2VyZWRFZGdlLFxuICBTaWduYWxUeXBlLFxuICBTaW11bGF0aW9uUmVzdWx0LFxuICBUaWxlU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU3Bhcmsge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBCb2FyZE1ldHJpY3Mge1xuICB0aWxlU2l6ZTogbnVtYmVyO1xuICBvcmlnaW5YOiBudW1iZXI7XG4gIG9yaWdpblk6IG51bWJlcjtcbiAgYm9hcmRXOiBudW1iZXI7XG4gIGJvYXJkSDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQnJhc3NDbG9ja3dvcmtSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1tdID0gW107XG4gIHByaXZhdGUgZXhwYW5zaW9uUHJvZ3Jlc3MgPSAwOyAvLyBzbW9vdGhseSBhbmltYXRlcyB3aXRoIGxldmVsSW5kZXggKDAuLjQpXG4gIHByaXZhdGUgdGFyZ2V0RXhwYW5zaW9uID0gMDtcbiAgcHJpdmF0ZSBjb2VyY2lvbkZsYXNoID0gMDtcbiAgcHJpdmF0ZSBzb2x2ZUZsYXNoID0gMDtcbiAgcHJpdmF0ZSBtZXRyaWNzOiBCb2FyZE1ldHJpY3MgPSB7XG4gICAgdGlsZVNpemU6IDk2LFxuICAgIG9yaWdpblg6IDE2MCxcbiAgICBvcmlnaW5ZOiAxMjAsXG4gICAgYm9hcmRXOiA2MDAsXG4gICAgYm9hcmRIOiA0MDAsXG4gIH07XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGNvbnRleHQgPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWNvbnRleHQpIHRocm93IG5ldyBFcnJvcignMkQgY2FudmFzIGNvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICB0aGlzLmN0eCA9IGNvbnRleHQ7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLnBhcmVudEVsZW1lbnQ/LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIE1hdGgucm91bmQocmVjdD8ud2lkdGggfHwgd2luZG93LmlubmVyV2lkdGgpKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDMyMCwgTWF0aC5yb3VuZChyZWN0Py5oZWlnaHQgfHwgd2luZG93LmlubmVySGVpZ2h0KSk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7dGhpcy53aWR0aH1weGA7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7dGhpcy5oZWlnaHR9cHhgO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuICB9XG5cbiAgcHVibGljIGdldE1ldHJpY3MoKTogQm9hcmRNZXRyaWNzIHtcbiAgICByZXR1cm4gdGhpcy5tZXRyaWNzO1xuICB9XG5cbiAgcHVibGljIHNldEV4cGFuc2lvbkxldmVsKGxldmVsSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGFyZ2V0RXhwYW5zaW9uID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oNCwgbGV2ZWxJbmRleCkpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJDb2VyY2lvbkZsYXNoKCk6IHZvaWQge1xuICAgIHRoaXMuY29lcmNpb25GbGFzaCA9IDEuMDtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU29sdmVGbGFzaCgpOiB2b2lkIHtcbiAgICB0aGlzLnNvbHZlRmxhc2ggPSAxLjA7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25TcGFya3MoXG4gICAgY29sOiBudW1iZXIsXG4gICAgcm93OiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICBjb3VudCA9IDE0LFxuICAgIHNwZWVkID0gMTEwLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMubWV0cmljcy5vcmlnaW5YICsgKGNvbCArIDAuNSkgKiB0aGlzLm1ldHJpY3MudGlsZVNpemU7XG4gICAgY29uc3QgY3kgPSB0aGlzLm1ldHJpY3Mub3JpZ2luWSArIChyb3cgKyAwLjUpICogdGhpcy5tZXRyaWNzLnRpbGVTaXplO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZCA9IHNwZWVkICogKDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC43NSk7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeDogY3gsXG4gICAgICAgIHk6IGN5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC4zLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc2l6ZTogMS44ICsgTWF0aC5yYW5kb20oKSAqIDIuNCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzY3JlZW5Ub0dyaWQoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIsIGNvbHM6IG51bWJlciwgcm93czogbnVtYmVyKTogeyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXIgfSB8IG51bGwge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCB5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGNvbnN0IGNvbCA9IE1hdGguZmxvb3IoKHggLSB0aGlzLm1ldHJpY3Mub3JpZ2luWCkgLyB0aGlzLm1ldHJpY3MudGlsZVNpemUpO1xuICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoKHkgLSB0aGlzLm1ldHJpY3Mub3JpZ2luWSkgLyB0aGlzLm1ldHJpY3MudGlsZVNpemUpO1xuICAgIGlmIChjb2wgPCAwIHx8IGNvbCA+PSBjb2xzIHx8IHJvdyA8IDAgfHwgcm93ID49IHJvd3MpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IGNvbCwgcm93IH07XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyLCBncmlkOiBUaWxlU3RhdGVbXVtdKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIHRoaXMuZXhwYW5zaW9uUHJvZ3Jlc3MgKz0gKHRoaXMudGFyZ2V0RXhwYW5zaW9uIC0gdGhpcy5leHBhbnNpb25Qcm9ncmVzcykgKiBNYXRoLm1pbigxLCBkdCAqIDMuNSk7XG4gICAgdGhpcy5jb2VyY2lvbkZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5jb2VyY2lvbkZsYXNoIC0gZHQgKiAxLjQpO1xuICAgIHRoaXMuc29sdmVGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMuc29sdmVGbGFzaCAtIGR0ICogMC45KTtcblxuICAgIC8vIFNtb290aCB2aXN1YWwgcm90YXRpb24gb24gYWxsIHBpcGUgdGlsZXNcbiAgICBmb3IgKGxldCByID0gMDsgciA8IGdyaWQubGVuZ3RoOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgZ3JpZFtyXS5sZW5ndGg7IGMrKykge1xuICAgICAgICBjb25zdCB0ID0gZ3JpZFtyXVtjXTtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gKHQucm90YXRpb24gKiBNYXRoLlBJKSAvIDI7XG4gICAgICAgIGxldCBkaWZmID0gdGFyZ2V0IC0gdC52aXN1YWxBbmdsZTtcbiAgICAgICAgd2hpbGUgKGRpZmYgPiBNYXRoLlBJKSBkaWZmIC09IE1hdGguUEkgKiAyO1xuICAgICAgICB3aGlsZSAoZGlmZiA8IC1NYXRoLlBJKSBkaWZmICs9IE1hdGguUEkgKiAyO1xuICAgICAgICB0LnZpc3VhbEFuZ2xlICs9IGRpZmYgKiBNYXRoLm1pbigxLCBkdCAqIDE2KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgc3BhcmtzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzLmxpZmUgKz0gZHQ7XG4gICAgICBzLnggKz0gcy52eCAqIGR0O1xuICAgICAgcy55ICs9IHMudnkgKiBkdDtcbiAgICAgIHMudnggKj0gMC45NDtcbiAgICAgIHMudnkgKj0gMC45NDtcbiAgICAgIGlmIChzLmxpZmUgPj0gcy5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY29tcHV0ZU1ldHJpY3MoY29sczogbnVtYmVyLCByb3dzOiBudW1iZXIpOiBCb2FyZE1ldHJpY3Mge1xuICAgIGNvbnN0IGlzTmFycm93ID0gdGhpcy53aWR0aCA8IDY0MDtcbiAgICBjb25zdCBpc1Nob3J0ID0gdGhpcy5oZWlnaHQgPCA0NjA7XG4gICAgY29uc3QgdG9wU2FmZSA9IGlzU2hvcnQgPyA1OCA6IGlzTmFycm93ID8gMTEyIDogODY7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGlzU2hvcnQgPyA1NiA6IGlzTmFycm93ID8gMTA0IDogOTY7XG4gICAgY29uc3Qgc2lkZVNhZmUgPSBpc05hcnJvdyA/IDE2IDogNTY7XG5cbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyMjAsIHRoaXMud2lkdGggLSBzaWRlU2FmZSAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE4MCwgdGhpcy5oZWlnaHQgLSB0b3BTYWZlIC0gYm90dG9tU2FmZSk7XG4gICAgY29uc3QgdGlsZVNpemUgPSBNYXRoLmZsb29yKE1hdGgubWluKGF2YWlsVyAvIGNvbHMsIGF2YWlsSCAvIHJvd3MsIDExOCkpO1xuXG4gICAgY29uc3QgYm9hcmRXID0gdGlsZVNpemUgKiBjb2xzO1xuICAgIGNvbnN0IGJvYXJkSCA9IHRpbGVTaXplICogcm93cztcbiAgICBjb25zdCBvcmlnaW5YID0gTWF0aC5yb3VuZCgodGhpcy53aWR0aCAtIGJvYXJkVykgLyAyKTtcbiAgICBjb25zdCBvcmlnaW5ZID0gTWF0aC5yb3VuZCh0b3BTYWZlICsgKGF2YWlsSCAtIGJvYXJkSCkgLyAyKTtcblxuICAgIHRoaXMubWV0cmljcyA9IHsgdGlsZVNpemUsIG9yaWdpblgsIG9yaWdpblksIGJvYXJkVywgYm9hcmRIIH07XG4gICAgcmV0dXJuIHRoaXMubWV0cmljcztcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoXG4gICAgbGV2ZWw6IExldmVsRGVmLFxuICAgIGdyaWQ6IFRpbGVTdGF0ZVtdW10sXG4gICAgc2ltOiBTaW11bGF0aW9uUmVzdWx0LFxuICAgIGhvdmVyVGlsZTogeyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXIgfSB8IG51bGwsXG4gICAgc2VsZWN0ZWRUaWxlOiB7IGNvbDogbnVtYmVyOyByb3c6IG51bWJlciB9IHwgbnVsbCxcbiAgICBhY3RpdmVUdXRvcmlhbFN0ZXA6IG51bWJlciB8IG51bGwsXG4gICAgaXNUaXRsZTogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuICAgIHRoaXMuY29tcHV0ZU1ldHJpY3MobGV2ZWwuY29scywgbGV2ZWwucm93cyk7XG5cbiAgICAvLyAxLiBEZWVwIHNsYXRlIC8gbWlkbmlnaHQtaW5kaWdvIHJhZGlhbCBiYWNrZHJvcFxuICAgIGNvbnN0IGJnR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC41LCBoICogMC40OCwgMzAsIHcgKiAwLjUsIGggKiAwLjUsIE1hdGgubWF4KHcsIGgpICogMC43OCk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzE2MjAzYScpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJyMwZTE0MjcnKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDcwYTE0Jyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyAyLiBTdWJ0bGUgYXN0cm9sYWJlIHJpbmdzICYgYmx1ZXByaW50IGxpbmVzXG4gICAgdGhpcy5kcmF3Qmx1ZXByaW50QmFja2Ryb3AoY3R4LCB3LCBoLCBzaW0uY29tcGxldGlvblJhdGlvKTtcblxuICAgIC8vIDMuIE9yZ2FuaWMgZWRnZS1zbmFwcGluZyBicmFzcyBjbG9ja3dvcmsgZ2VhcnMgJiBnbG93aW5nIGNpcmN1aXQgdHJhY2VzXG4gICAgdGhpcy5kcmF3RWRnZUNsb2Nrd29yayhjdHgsIHcsIGgsIHNpbS5jb21wbGV0aW9uUmF0aW8sIGlzVGl0bGUpO1xuXG4gICAgLy8gNC4gQm9hcmQgYnJhc3MgcGxhdGUgYmFja2Ryb3BcbiAgICB0aGlzLmRyYXdCb2FyZFBsYXRlKGN0eCwgbGV2ZWwpO1xuXG4gICAgLy8gNWEuIFJlbmRlciBlbXB0eSBjZWxscyAmIHBpcGUgdGlsZXMgZmlyc3RcbiAgICBmb3IgKGxldCByID0gMDsgciA8IGxldmVsLnJvd3M7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBsZXZlbC5jb2xzOyBjKyspIHtcbiAgICAgICAgY29uc3QgdGlsZSA9IGdyaWRbcl1bY107XG4gICAgICAgIGlmICh0aWxlLmtpbmQgIT09ICdlbXB0eScgJiYgdGlsZS5raW5kICE9PSAncGlwZScpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBpc0hvdmVyZWQgPSBob3ZlclRpbGU/LmNvbCA9PT0gYyAmJiBob3ZlclRpbGU/LnJvdyA9PT0gcjtcbiAgICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHNlbGVjdGVkVGlsZT8uY29sID09PSBjICYmIHNlbGVjdGVkVGlsZT8ucm93ID09PSByO1xuICAgICAgICBjb25zdCBpc1R1dG9yaWFsVGFyZ2V0ID1cbiAgICAgICAgICBhY3RpdmVUdXRvcmlhbFN0ZXAgIT09IG51bGwgJiYgdGlsZS50dXRvcmlhbFN0ZXAgPT09IGFjdGl2ZVR1dG9yaWFsU3RlcCAmJiAhc2ltLmdvYWxTYXRpc2ZpZWQ7XG4gICAgICAgIHRoaXMuZHJhd1RpbGUoY3R4LCB0aWxlLCBpc0hvdmVyZWQsIGlzU2VsZWN0ZWQsIGlzVHV0b3JpYWxUYXJnZXQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDViLiBGbG93aW5nIGxpZ2h0IHBhY2tldHMgYWxvbmcgZW5lcmdpemVkIGVkZ2VzIChhYm92ZSBwaXBlcywgdW5kZXJuZWF0aCBub2RlIG1lZGFsbGlvbnMpXG4gICAgdGhpcy5kcmF3Rmxvd2luZ0xpZ2h0UGFja2V0cyhjdHgsIHNpbS5lZGdlcyk7XG5cbiAgICAvLyA1Yy4gUmVuZGVyIG5vZGUgbWVkYWxsaW9ucyAob3JpZ2luLCBkZWxpYmVyYXRpb24sIG91dGNvbWUsIGNvZXJjaW9uKSBjbGVhbmx5IG92ZXIgcGlwZSBlbmRzXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBsZXZlbC5yb3dzOyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgbGV2ZWwuY29sczsgYysrKSB7XG4gICAgICAgIGNvbnN0IHRpbGUgPSBncmlkW3JdW2NdO1xuICAgICAgICBpZiAodGlsZS5raW5kID09PSAnZW1wdHknIHx8IHRpbGUua2luZCA9PT0gJ3BpcGUnKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgaXNIb3ZlcmVkID0gaG92ZXJUaWxlPy5jb2wgPT09IGMgJiYgaG92ZXJUaWxlPy5yb3cgPT09IHI7XG4gICAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzZWxlY3RlZFRpbGU/LmNvbCA9PT0gYyAmJiBzZWxlY3RlZFRpbGU/LnJvdyA9PT0gcjtcbiAgICAgICAgY29uc3QgaXNUdXRvcmlhbFRhcmdldCA9XG4gICAgICAgICAgYWN0aXZlVHV0b3JpYWxTdGVwICE9PSBudWxsICYmIHRpbGUudHV0b3JpYWxTdGVwID09PSBhY3RpdmVUdXRvcmlhbFN0ZXAgJiYgIXNpbS5nb2FsU2F0aXNmaWVkO1xuICAgICAgICB0aGlzLmRyYXdUaWxlKGN0eCwgdGlsZSwgaXNIb3ZlcmVkLCBpc1NlbGVjdGVkLCBpc1R1dG9yaWFsVGFyZ2V0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA2LiBTcGFya3NcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHMubGlmZSAvIHMubWF4TGlmZSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcy5jb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHMuY29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMueCwgcy55LCBzLnNpemUgKiBhbHBoYSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNy4gQ29lcmNpb24gLyBTb2x2ZSBzY3JlZW4gZmxhc2hlc1xuICAgIGlmICh0aGlzLmNvZXJjaW9uRmxhc2ggPiAwLjAxKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1NSwgNTgsIDc2LCAke3RoaXMuY29lcmNpb25GbGFzaCAqIDAuMjJ9KWA7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zb2x2ZUZsYXNoID4gMC4wMSkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTUsIDIyNCwgMTI4LCAke3RoaXMuc29sdmVGbGFzaCAqIDAuMTZ9KWA7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JsdWVwcmludEJhY2tkcm9wKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgaGFybW9ueTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIFN1YnRsZSBibHVlcHJpbnQgZ3JpZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEzMCwgMTY1LCAyMjAsIDAuMDQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3Qgc3RlcCA9IDQ4O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCB4ID0gKHcgJSBzdGVwKSAvIDI7IHggPCB3OyB4ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIGgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gKGggJSBzdGVwKSAvIDI7IHkgPCBoOyB5ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgICBjdHgubGluZVRvKHcsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBDb25jZW50cmljIGZhaW50IGFzdHJvbGFiZSByaW5ncyBiZWhpbmQgdGhlIHB1enpsZVxuICAgIGNvbnN0IGN4ID0gdyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IGggKiAwLjU7XG4gICAgY29uc3QgYmFzZVIgPSBNYXRoLm1pbih3LCBoKSAqIDAuMzQ7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjE4LCAxNzgsIDEwMiwgJHswLjA3ICsgaGFybW9ueSAqIDAuMDh9KWA7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIGJhc2VSICsgaSAqIDU0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdFZGdlQ2xvY2t3b3JrKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgaGFybW9ueTogbnVtYmVyLFxuICAgIGlzVGl0bGU6IGJvb2xlYW4sXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGV4cCA9IGlzVGl0bGUgPyAyLjUgOiB0aGlzLmV4cGFuc2lvblByb2dyZXNzO1xuICAgIGNvbnN0IHNwaW5TcGVlZCA9IDAuMTggKyBoYXJtb255ICogMC4zNTtcblxuICAgIC8vIENvcm5lciBnZWFycyB0aGF0IG9yZ2FuaWNhbGx5IHNuYXAvZXhwYW5kIG9udG8gc2NyZWVuIGVkZ2VzIGFzIGxldmVscyBwcm9ncmVzc1xuICAgIGNvbnN0IGNvcm5lckdlYXJzID0gW1xuICAgICAgeyB4OiAwLCB5OiAwLCByOiA1OCArIGV4cCAqIDEyLCB0ZWV0aDogMTQsIGRpcjogMSwgbWluRXhwOiAtMSB9LFxuICAgICAgeyB4OiB3LCB5OiAwLCByOiA1NCArIGV4cCAqIDExLCB0ZWV0aDogMTIsIGRpcjogLTEsIG1pbkV4cDogLTEgfSxcbiAgICAgIHsgeDogMCwgeTogaCwgcjogNjIgKyBleHAgKiAxMiwgdGVldGg6IDE2LCBkaXI6IC0xLCBtaW5FeHA6IC0xIH0sXG4gICAgICB7IHg6IHcsIHk6IGgsIHI6IDU4ICsgZXhwICogMTIsIHRlZXRoOiAxNCwgZGlyOiAxLCBtaW5FeHA6IC0xIH0sXG4gICAgICAvLyBTZWNvbmRhcnkgaW50ZXJsb2NraW5nIGVkZ2UgZ2VhcnMgdGhhdCBzbmFwIGluIGFzIGxldmVscyBhZHZhbmNlXG4gICAgICB7IHg6IDc0ICsgZXhwICogMTAsIHk6IDEyLCByOiAzNCwgdGVldGg6IDEwLCBkaXI6IC0xLjQsIG1pbkV4cDogMC41IH0sXG4gICAgICB7IHg6IHcgLSA3NCAtIGV4cCAqIDEwLCB5OiBoIC0gMTIsIHI6IDM2LCB0ZWV0aDogMTAsIGRpcjogLTEuNCwgbWluRXhwOiAwLjUgfSxcbiAgICAgIHsgeDogMTQsIHk6IGggKiAwLjUsIHI6IDQ0LCB0ZWV0aDogMTIsIGRpcjogMS4xLCBtaW5FeHA6IDEuNSB9LFxuICAgICAgeyB4OiB3IC0gMTQsIHk6IGggKiAwLjUsIHI6IDQ0LCB0ZWV0aDogMTIsIGRpcjogLTEuMSwgbWluRXhwOiAxLjUgfSxcbiAgICAgIHsgeDogdyAqIDAuMjUsIHk6IGggLSA0LCByOiAzMiwgdGVldGg6IDEwLCBkaXI6IDEuMywgbWluRXhwOiAyLjUgfSxcbiAgICAgIHsgeDogdyAqIDAuNzUsIHk6IDQsIHI6IDMyLCB0ZWV0aDogMTAsIGRpcjogLTEuMywgbWluRXhwOiAyLjUgfSxcbiAgICBdO1xuXG4gICAgZm9yIChjb25zdCBnIG9mIGNvcm5lckdlYXJzKSB7XG4gICAgICBjb25zdCB2aXMgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBleHAgLSBnLm1pbkV4cCkpO1xuICAgICAgaWYgKHZpcyA8PSAwLjAxKSBjb250aW51ZTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI4ICsgdmlzICogMC4zMjtcbiAgICAgIHRoaXMuZHJhd0JyYXNzR2VhcihcbiAgICAgICAgY3R4LFxuICAgICAgICBnLngsXG4gICAgICAgIGcueSxcbiAgICAgICAgZy5yICogKDAuNjUgKyAwLjM1ICogdmlzKSxcbiAgICAgICAgZy50ZWV0aCxcbiAgICAgICAgdGhpcy50aW1lICogc3BpblNwZWVkICogZy5kaXIsXG4gICAgICAgIGhhcm1vbnksXG4gICAgICApO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBHbG93aW5nIGVkZ2UgY2lyY3VpdCB0cmFjZXMgc25hcHBpbmcgYWxvbmcgc2NyZWVuIGJvcmRlcnNcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IHRyYWNlQWxwaGEgPSAwLjE2ICsgaGFybW9ueSAqIDAuMzUgKyB0aGlzLnNvbHZlRmxhc2ggKiAwLjM1O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI0NSwgMTkwLCA4OCwgJHt0cmFjZUFscGhhfSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGNvbnN0IGluc2V0ID0gMTA7XG4gICAgY29uc3Qgc3BhbiA9IE1hdGgubWluKHcgKiAwLjM2LCA5MCArIGV4cCAqIDU1KTtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAvLyBUb3AtbGVmdCAmIGJvdHRvbS1yaWdodCBleHBhbmRpbmcgY2lyY3VpdCBhcm1zXG4gICAgY3R4Lm1vdmVUbyhpbnNldCwgaW5zZXQgKyBzcGFuICogMC42NSk7XG4gICAgY3R4LmxpbmVUbyhpbnNldCwgaW5zZXQpO1xuICAgIGN0eC5saW5lVG8oaW5zZXQgKyBzcGFuLCBpbnNldCk7XG4gICAgY3R4Lm1vdmVUbyh3IC0gaW5zZXQsIGggLSBpbnNldCAtIHNwYW4gKiAwLjY1KTtcbiAgICBjdHgubGluZVRvKHcgLSBpbnNldCwgaCAtIGluc2V0KTtcbiAgICBjdHgubGluZVRvKHcgLSBpbnNldCAtIHNwYW4sIGggLSBpbnNldCk7XG4gICAgLy8gVG9wLXJpZ2h0ICYgYm90dG9tLWxlZnRcbiAgICBjdHgubW92ZVRvKHcgLSBpbnNldCAtIHNwYW4sIGluc2V0KTtcbiAgICBjdHgubGluZVRvKHcgLSBpbnNldCwgaW5zZXQpO1xuICAgIGN0eC5saW5lVG8odyAtIGluc2V0LCBpbnNldCArIHNwYW4gKiAwLjY1KTtcbiAgICBjdHgubW92ZVRvKGluc2V0ICsgc3BhbiwgaCAtIGluc2V0KTtcbiAgICBjdHgubGluZVRvKGluc2V0LCBoIC0gaW5zZXQpO1xuICAgIGN0eC5saW5lVG8oaW5zZXQsIGggLSBpbnNldCAtIHNwYW4gKiAwLjY1KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBHbG93aW5nIGNpcmN1aXQgbm9kZXMgYXQgdHJhY2UgZW5kcG9pbnRzXG4gICAgY3R4LmZpbGxTdHlsZSA9IGhhcm1vbnkgPiAwLjUgPyAnI2ZmZTY4MCcgOiAnIzM4ZDlmNSc7XG4gICAgZm9yIChjb25zdCBbcHgsIHB5XSBvZiBbXG4gICAgICBbaW5zZXQgKyBzcGFuLCBpbnNldF0sXG4gICAgICBbdyAtIGluc2V0IC0gc3BhbiwgaW5zZXRdLFxuICAgICAgW2luc2V0ICsgc3BhbiwgaCAtIGluc2V0XSxcbiAgICAgIFt3IC0gaW5zZXQgLSBzcGFuLCBoIC0gaW5zZXRdLFxuICAgIF0pIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIHB5LCAzLjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCcmFzc0dlYXIoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICByYWRpdXM6IG51bWJlcixcbiAgICB0ZWV0aDogbnVtYmVyLFxuICAgIGFuZ2xlOiBudW1iZXIsXG4gICAgaGFybW9ueTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoeCwgeSk7XG4gICAgY3R4LnJvdGF0ZShhbmdsZSk7XG5cbiAgICBjb25zdCBvdXRlclIgPSByYWRpdXM7XG4gICAgY29uc3QgaW5uZXJSID0gcmFkaXVzICogMC44NDtcbiAgICBjb25zdCBzdGVwID0gKE1hdGguUEkgKiAyKSAvIHRlZXRoO1xuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGVldGg7IGkrKykge1xuICAgICAgY29uc3QgYTAgPSBpICogc3RlcDtcbiAgICAgIGNvbnN0IGExID0gYTAgKyBzdGVwICogMC4yNTtcbiAgICAgIGNvbnN0IGEyID0gYTAgKyBzdGVwICogMC41O1xuICAgICAgY29uc3QgYTMgPSBhMCArIHN0ZXAgKiAwLjc1O1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oTWF0aC5jb3MoYTApICogaW5uZXJSLCBNYXRoLnNpbihhMCkgKiBpbm5lclIpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKE1hdGguY29zKGEwKSAqIGlubmVyUiwgTWF0aC5zaW4oYTApICogaW5uZXJSKTtcbiAgICAgIGN0eC5saW5lVG8oTWF0aC5jb3MoYTEpICogb3V0ZXJSLCBNYXRoLnNpbihhMSkgKiBvdXRlclIpO1xuICAgICAgY3R4LmxpbmVUbyhNYXRoLmNvcyhhMikgKiBvdXRlclIsIE1hdGguc2luKGEyKSAqIG91dGVyUik7XG4gICAgICBjdHgubGluZVRvKE1hdGguY29zKGEzKSAqIGlubmVyUiwgTWF0aC5zaW4oYTMpICogaW5uZXJSKTtcbiAgICB9XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCByYWRpdXMgKiAwLjE1LCAwLCAwLCBvdXRlclIpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjNzg1YTJhJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC42NSwgJyNiNjhjNDQnKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzVkNDMxZCcpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBoYXJtb255ID4gMC42ID8gJyNmZmU2ODAnIDogJyNkOGIyNmEnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gSW5uZXIgY3V0b3V0IHJpbmcgJiBzcG9rZXNcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCByYWRpdXMgKiAwLjUyLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjAsIDI2LCA0NiwgMC43NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSByYWRpdXMgKiAwLjEyO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHJhZGl1cyAqIDAuMjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZTE0MjcnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNkOGIyNmEnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JvYXJkUGxhdGUoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIGxldmVsOiBMZXZlbERlZik6IHZvaWQge1xuICAgIGNvbnN0IHsgb3JpZ2luWCwgb3JpZ2luWSwgYm9hcmRXLCBib2FyZEgsIHRpbGVTaXplIH0gPSB0aGlzLm1ldHJpY3M7XG4gICAgY29uc3QgcGFkID0gMTI7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIFN1YnRsZSBkYXJrIGdsYXNzIHBsYXRlIHdpdGggYnJ1c2hlZCBicmFzcyBiZXZlbCBib3JkZXJcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIG9yaWdpblggLSBwYWQsIG9yaWdpblkgLSBwYWQsIGJvYXJkVyArIHBhZCAqIDIsIGJvYXJkSCArIHBhZCAqIDIsIDE2KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTEsIDE2LCAzMiwgMC43OCknO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjA4LCAxNjgsIDkyLCAwLjQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIGNlbGwgZ3JpZCBsaW5lc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE4MCwgMTk4LCAyMzIsIDAuMDgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8PSBsZXZlbC5yb3dzOyByKyspIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ob3JpZ2luWCwgb3JpZ2luWSArIHIgKiB0aWxlU2l6ZSk7XG4gICAgICBjdHgubGluZVRvKG9yaWdpblggKyBib2FyZFcsIG9yaWdpblkgKyByICogdGlsZVNpemUpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBmb3IgKGxldCBjID0gMDsgYyA8PSBsZXZlbC5jb2xzOyBjKyspIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ob3JpZ2luWCArIGMgKiB0aWxlU2l6ZSwgb3JpZ2luWSk7XG4gICAgICBjdHgubGluZVRvKG9yaWdpblggKyBjICogdGlsZVNpemUsIG9yaWdpblkgKyBib2FyZEgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDb21wb3NpdGVTaWduYWxDb2xvcihzaWduYWxzOiBTZXQ8U2lnbmFsVHlwZT4pOiBzdHJpbmcge1xuICAgIGlmIChzaWduYWxzLmhhcygnY29lcmNpb24nKSkgcmV0dXJuIFNJR05BTF9DT0xPUlMuY29lcmNpb24uaGV4O1xuICAgIGNvbnN0IGFjdGl2ZTogU2lnbmFsVHlwZVtdID0gW107XG4gICAgZm9yIChjb25zdCBzIG9mIFsnZ2VuZXRpY3MnLCAnZW52aXJvbm1lbnQnLCAnaGFiaXQnLCAncmVmbGVjdGlvbiddIGFzIFNpZ25hbFR5cGVbXSkge1xuICAgICAgaWYgKHNpZ25hbHMuaGFzKHMpKSBhY3RpdmUucHVzaChzKTtcbiAgICB9XG4gICAgaWYgKGFjdGl2ZS5sZW5ndGggPT09IDApIHJldHVybiAnIzVjNmI4OSc7XG4gICAgaWYgKGFjdGl2ZS5sZW5ndGggPT09IDEpIHJldHVybiBTSUdOQUxfQ09MT1JTW2FjdGl2ZVswXV0uaGV4O1xuICAgIGlmIChhY3RpdmUubGVuZ3RoID49IDMpIHJldHVybiAnI2ZmZTk5OSc7IC8vIEhhcm1vbml6ZWQgQ29tcGF0aWJpbGlzdCBHb2xkLVdoaXRlIVxuICAgIC8vIEJsZW5kIHR3byBzaWduYWxzIG5pY2VseVxuICAgIGlmIChhY3RpdmUuaW5jbHVkZXMoJ2dlbmV0aWNzJykgJiYgYWN0aXZlLmluY2x1ZGVzKCdlbnZpcm9ubWVudCcpKSByZXR1cm4gJyM4YmU4YzInO1xuICAgIGlmIChhY3RpdmUuaW5jbHVkZXMoJ2Vudmlyb25tZW50JykgJiYgYWN0aXZlLmluY2x1ZGVzKCdoYWJpdCcpKSByZXR1cm4gJyM3Y2I4ZmYnO1xuICAgIGlmIChhY3RpdmUuaW5jbHVkZXMoJ2dlbmV0aWNzJykgJiYgYWN0aXZlLmluY2x1ZGVzKCdoYWJpdCcpKSByZXR1cm4gJyNlMjg4YzQnO1xuICAgIHJldHVybiAnI2ZmZDY3MCc7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUaWxlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHRpbGU6IFRpbGVTdGF0ZSxcbiAgICBpc0hvdmVyZWQ6IGJvb2xlYW4sXG4gICAgaXNTZWxlY3RlZDogYm9vbGVhbixcbiAgICBpc1R1dG9yaWFsVGFyZ2V0OiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCB7IG9yaWdpblgsIG9yaWdpblksIHRpbGVTaXplIH0gPSB0aGlzLm1ldHJpY3M7XG4gICAgY29uc3QgeCA9IG9yaWdpblggKyB0aWxlLmNvbCAqIHRpbGVTaXplO1xuICAgIGNvbnN0IHkgPSBvcmlnaW5ZICsgdGlsZS5yb3cgKiB0aWxlU2l6ZTtcbiAgICBjb25zdCBjeCA9IHggKyB0aWxlU2l6ZSAvIDI7XG4gICAgY29uc3QgY3kgPSB5ICsgdGlsZVNpemUgLyAyO1xuXG4gICAgaWYgKHRpbGUua2luZCA9PT0gJ2VtcHR5Jykge1xuICAgICAgLy8gRmFpbnQgZGVjb3JhdGl2ZSBicmFzcyBzdHVkIGluIGVtcHR5IGNlbGxzXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIwMCwgMTY1LCA5NSwgMC4wOSknO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIDIuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gSG92ZXIgLyBrZXlib2FyZCBzZWxlY3Rpb24gZ2xvd1xuICAgIGlmIChpc0hvdmVyZWQgfHwgaXNTZWxlY3RlZCkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCArIDMsIHkgKyAzLCB0aWxlU2l6ZSAtIDYsIHRpbGVTaXplIC0gNiwgMTApO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzU2VsZWN0ZWQgPyAncmdiYSgyNTUsIDIyNCwgMTI4LCAwLjEzKScgOiAncmdiYSgyNTUsIDIyNCwgMTI4LCAwLjA4KSc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNTZWxlY3RlZCA/ICdyZ2JhKDI1NSwgMjMwLCAxMjgsIDAuNzUpJyA6ICdyZ2JhKDIxOCwgMTc4LCAxMDIsIDAuNDgpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc1NlbGVjdGVkID8gMiA6IDEuNDtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gVHV0b3JpYWwgc3BvdGxpZ2h0IHB1bHNpbmcgcmluZ1xuICAgIGlmIChpc1R1dG9yaWFsVGFyZ2V0KSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMudGltZSAqIDUuMik7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjU1LCAyMzAsIDEyOCwgJHswLjQ1ICsgcHVsc2UgKiAwLjV9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi44O1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmZmU2ODAnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIGN5LCB0aWxlU2l6ZSAqICgwLjQgKyBwdWxzZSAqIDAuMDUpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGlmICh0aWxlLmtpbmQgPT09ICdwaXBlJykge1xuICAgICAgdGhpcy5kcmF3UGlwZVRpbGUoY3R4LCB0aWxlLCBjeCwgY3ksIHRpbGVTaXplKTtcbiAgICB9IGVsc2UgaWYgKHRpbGUua2luZCA9PT0gJ29yaWdpbicpIHtcbiAgICAgIHRoaXMuZHJhd09yaWdpblRpbGUoY3R4LCB0aWxlLCBjeCwgY3ksIHRpbGVTaXplKTtcbiAgICB9IGVsc2UgaWYgKHRpbGUua2luZCA9PT0gJ2RlbGliZXJhdGlvbicpIHtcbiAgICAgIHRoaXMuZHJhd0RlbGliZXJhdGlvblRpbGUoY3R4LCB0aWxlLCBjeCwgY3ksIHRpbGVTaXplKTtcbiAgICB9IGVsc2UgaWYgKHRpbGUua2luZCA9PT0gJ291dGNvbWUnKSB7XG4gICAgICB0aGlzLmRyYXdPdXRjb21lVGlsZShjdHgsIHRpbGUsIGN4LCBjeSwgdGlsZVNpemUpO1xuICAgIH0gZWxzZSBpZiAodGlsZS5raW5kID09PSAnY29lcmNpb24nKSB7XG4gICAgICB0aGlzLmRyYXdDb2VyY2lvblRpbGUoY3R4LCB0aWxlLCBjeCwgY3ksIHRpbGVTaXplKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQaXBlVGlsZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB0aWxlOiBUaWxlU3RhdGUsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHNpemU6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcG93ZXJlZCA9IHRpbGUucG93ZXJlZDtcbiAgICBjb25zdCBzaWdDb2xvciA9IHRoaXMuZ2V0Q29tcG9zaXRlU2lnbmFsQ29sb3IodGlsZS5zaWduYWxzKTtcbiAgICBjb25zdCBpc0NvZXJjZWQgPSB0aWxlLmNvZXJjaW9uQ2xhbXBlZCB8fCB0aWxlLnNpZ25hbHMuaGFzKCdjb2VyY2lvbicpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG5cbiAgICAvLyBTdWJ0bGUgYnJhc3MgZ2VhciBjb2xsYXIgYmVoaW5kIHJvdGF0YWJsZSBwaXBlc1xuICAgIGlmICghdGlsZS5sb2NrZWQgJiYgIXRpbGUuY29lcmNpb25DbGFtcGVkKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gcG93ZXJlZCA/IDAuNSA6IDAuMjg7XG4gICAgICB0aGlzLmRyYXdCcmFzc0dlYXIoY3R4LCAwLCAwLCBzaXplICogMC4zNCwgOCwgdGlsZS52aXN1YWxBbmdsZSwgcG93ZXJlZCA/IDAuOCA6IDAuMik7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFJvdGF0ZSBwaXBlIGNhbnZhcyB1c2luZyBzbW9vdGggdmlzdWFsQW5nbGVcbiAgICBjdHgucm90YXRlKHRpbGUudmlzdWFsQW5nbGUpO1xuXG4gICAgY29uc3QgaGFsZiA9IHNpemUgKiAwLjU7XG4gICAgY29uc3QgcGlwZU91dGVyID0gTWF0aC5tYXgoMTAsIHNpemUgKiAwLjE5KTtcbiAgICBjb25zdCBwaXBlSW5uZXIgPSBNYXRoLm1heCg0LCBzaXplICogMC4wODUpO1xuXG4gICAgY29uc3QgYmFzZURpcnM6IERpcmVjdGlvbltdID1cbiAgICAgIHRpbGUuc2hhcGUgPT09ICdzdHJhaWdodCdcbiAgICAgICAgPyBbMSwgM11cbiAgICAgICAgOiB0aWxlLnNoYXBlID09PSAnZWxib3cnXG4gICAgICAgICAgPyBbMCwgMV1cbiAgICAgICAgICA6IHRpbGUuc2hhcGUgPT09ICd0ZWUnXG4gICAgICAgICAgICA/IFswLCAxLCAzXVxuICAgICAgICAgICAgOiBbMCwgMSwgMiwgM107XG5cbiAgICAvLyBPdXRlciBicnVzaGVkLWJyYXNzIGNhc2luZ1xuICAgIGN0eC5saW5lQ2FwID0gJ2J1dHQnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzQ29lcmNlZCA/ICcjOGEyYjM2JyA6IHRpbGUubG9ja2VkID8gJyM2YjYzNTYnIDogJyNhODgzNDInO1xuICAgIGN0eC5saW5lV2lkdGggPSBwaXBlT3V0ZXI7XG4gICAgZm9yIChjb25zdCBkIG9mIGJhc2VEaXJzKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgY3R4LmxpbmVUbyhESVJfRFhbZF0gKiBoYWxmLCBESVJfRFlbZF0gKiBoYWxmKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBJbm5lciByZWNlc3NlZCBkYXJrIGNoYW5uZWxcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzEwMTcyOSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHBpcGVPdXRlciAqIDAuNjI7XG4gICAgZm9yIChjb25zdCBkIG9mIGJhc2VEaXJzKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgY3R4LmxpbmVUbyhESVJfRFhbZF0gKiBoYWxmLCBESVJfRFlbZF0gKiBoYWxmKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBFbmVyZ2l6ZWQgb3IgZG9ybWFudCBsaWdodCBmaWxhbWVudFxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHBvd2VyZWQgPyBzaWdDb2xvciA6ICdyZ2JhKDEzMCwgMTUyLCAxOTAsIDAuMjgpJztcbiAgICBjdHgubGluZVdpZHRoID0gcG93ZXJlZCA/IHBpcGVJbm5lciA6IHBpcGVJbm5lciAqIDAuNztcbiAgICBpZiAocG93ZXJlZCkge1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gc2lnQ29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGQgb2YgYmFzZURpcnMpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgICBjdHgubGluZVRvKERJUl9EWFtkXSAqIGhhbGYsIERJUl9EWVtkXSAqIGhhbGYpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG5cbiAgICAvLyBDZW50cmFsIGJyYXNzIGh1YlxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHBpcGVPdXRlciAqIDAuNjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gaXNDb2VyY2VkID8gJyM1ODE5MjInIDogdGlsZS5sb2NrZWQgPyAnIzNlM2Q0MicgOiAnIzczNTgyYSc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0NvZXJjZWQgPyAnI2ZmNGQ1YScgOiBwb3dlcmVkID8gc2lnQ29sb3IgOiAnI2Q0YWU2NCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gSW5uZXIgZ2xvd2luZyBjb3JlIGRvdFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHBpcGVJbm5lciAqIDAuNTUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gcG93ZXJlZCA/IHNpZ0NvbG9yIDogJyMyNTMxNGQnO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBSaXZldHMgb3IgY3JpbXNvbiBjb2VyY2lvbiBjbGFtcHNcbiAgICBpZiAodGlsZS5jb2VyY2lvbkNsYW1wZWQpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmY0ZDVhJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgICBjb25zdCByID0gc2l6ZSAqIDAuMjc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKC1yLCAtcik7XG4gICAgICBjdHgubGluZVRvKHIsIHIpO1xuICAgICAgY3R4Lm1vdmVUbyhyLCAtcik7XG4gICAgICBjdHgubGluZVRvKC1yLCByKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9IGVsc2UgaWYgKHRpbGUubG9ja2VkKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNiOWI0YTgnO1xuICAgICAgZm9yIChjb25zdCBbcngsIHJ5XSBvZiBbXG4gICAgICAgIFstcGlwZU91dGVyICogMC40NSwgLXBpcGVPdXRlciAqIDAuNDVdLFxuICAgICAgICBbcGlwZU91dGVyICogMC40NSwgLXBpcGVPdXRlciAqIDAuNDVdLFxuICAgICAgICBbLXBpcGVPdXRlciAqIDAuNDUsIHBpcGVPdXRlciAqIDAuNDVdLFxuICAgICAgICBbcGlwZU91dGVyICogMC40NSwgcGlwZU91dGVyICogMC40NV0sXG4gICAgICBdKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhyeCwgcnksIDIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3T3JpZ2luVGlsZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB0aWxlOiBUaWxlU3RhdGUsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHNpemU6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgb3JpZ2luID0gdGlsZS5vcmlnaW4hO1xuICAgIGNvbnN0IG1ldGEgPSBTSUdOQUxfQ09MT1JTW29yaWdpbi5zaWduYWxdO1xuICAgIGNvbnN0IGhhbGYgPSBzaXplICogMC41O1xuICAgIGNvbnN0IHIgPSBzaXplICogMC4zODtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuXG4gICAgLy8gT3V0cHV0IGNvbmR1aXQgc3R1YlxuICAgIGZvciAoY29uc3QgZCBvZiBvcmlnaW4ub3V0RGlycykge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNhODgzNDInO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHNpemUgKiAwLjE4O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICAgIGN0eC5saW5lVG8oRElSX0RYW2RdICogaGFsZiwgRElSX0RZW2RdICogaGFsZik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IG1ldGEuaGV4O1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHNpemUgKiAwLjA4O1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gbWV0YS5oZXg7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICAgIGN0eC5saW5lVG8oRElSX0RYW2RdICogaGFsZiwgRElSX0RZW2RdICogaGFsZik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgfVxuXG4gICAgLy8gT3V0ZXIgYnJhc3MgbWVkYWxsaW9uXG4gICAgY29uc3QgcHVsc2UgPSAwLjg1ICsgMC4xNSAqIE1hdGguc2luKHRoaXMudGltZSAqIDMuMiArIHRpbGUucHVsc2VQaGFzZSAqIDYpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDAsIDAsIDIsIDAsIDAsIHIpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMWUyODQ1Jyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwZDEzMjQnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gbWV0YS5oZXg7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBtZXRhLmhleDtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDEyICogcHVsc2U7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIC8vIExhYmVsIChjb25zdHJhaW5lZCB0byBmaXQgY29tZm9ydGFibHkgaW5zaWRlIG1lZGFsbGlvbilcbiAgICBjb25zdCBmb250U2l6ZSA9IE1hdGgubWF4KDgsIE1hdGgubWluKDExLCBNYXRoLmZsb29yKHNpemUgKiAwLjExKSkpO1xuICAgIGNvbnN0IG1heFRleHRXID0gciAqIDEuNjg7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Zm9udFNpemV9cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZjhmNWVjJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChvcmlnaW4ubGFiZWwudG9VcHBlckNhc2UoKSwgMCwgb3JpZ2luLnN1YmxhYmVsID8gLWZvbnRTaXplICogMC41IDogMCwgbWF4VGV4dFcpO1xuXG4gICAgaWYgKG9yaWdpbi5zdWJsYWJlbCkge1xuICAgICAgY3R4LmZvbnQgPSBgNjAwICR7TWF0aC5tYXgoOCwgZm9udFNpemUgLSAxLjUpfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IG1ldGEuaGV4O1xuICAgICAgY3R4LmZpbGxUZXh0KG9yaWdpbi5zdWJsYWJlbCwgMCwgZm9udFNpemUgKiAwLjY4LCBtYXhUZXh0Vyk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RlbGliZXJhdGlvblRpbGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdGlsZTogVGlsZVN0YXRlLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBzaXplOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGRlbGliID0gdGlsZS5kZWxpYmVyYXRpb24hO1xuICAgIGNvbnN0IGFjdGl2ZU9wdCA9IGRlbGliLm9wdGlvbnNbdGlsZS5zZWxlY3RlZE9wdGlvbl07XG4gICAgY29uc3QgaGFsZiA9IHNpemUgKiAwLjU7XG4gICAgY29uc3QgcG93ZXJlZCA9IHRpbGUucG93ZXJlZDtcbiAgICBjb25zdCBzaWdDb2xvciA9IHRoaXMuZ2V0Q29tcG9zaXRlU2lnbmFsQ29sb3IodGlsZS5zaWduYWxzKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuXG4gICAgLy8gRHJhdyBhbGwgcG9ydCBzdHVicyAoaW5hY3RpdmUgb3V0cHV0IGRpbSwgYWN0aXZlIG91dHB1dCBnbG93aW5nKVxuICAgIGNvbnN0IGFsbFBvcnRzID0gZ2V0VGlsZUFsbFBvcnRzKHRpbGUpO1xuICAgIGNvbnN0IG91dFBvcnRzID0gZ2V0VGlsZU91dHB1dFBvcnRzKHRpbGUpO1xuICAgIGZvciAoY29uc3QgZCBvZiBhbGxQb3J0cykge1xuICAgICAgY29uc3QgaXNPdXQgPSBkZWxpYi5vcHRpb25zLnNvbWUoKG8pID0+IG8ub3V0RGlyID09PSBkKTtcbiAgICAgIGNvbnN0IGlzQWN0aXZlT3V0ID0gb3V0UG9ydHMuaW5jbHVkZXMoZCk7XG4gICAgICBjb25zdCBpc0luID0gZGVsaWIuaW5wdXREaXJzLmluY2x1ZGVzKGQpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0FjdGl2ZU91dCB8fCBpc0luID8gJyNjNjllNTQnIDogJ3JnYmEoMTMwLCAxNDUsIDE3NSwgMC4yNSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHNpemUgKiAwLjE3O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICAgIGN0eC5saW5lVG8oRElSX0RYW2RdICogaGFsZiwgRElSX0RZW2RdICogaGFsZik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGlmICgoaXNJbiAmJiBwb3dlcmVkKSB8fCAoaXNBY3RpdmVPdXQgJiYgcG93ZXJlZCkpIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc2lnQ29sb3I7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBzaXplICogMC4wODtcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gc2lnQ29sb3I7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTE7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICAgICAgY3R4LmxpbmVUbyhESVJfRFhbZF0gKiBoYWxmLCBESVJfRFlbZF0gKiBoYWxmKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICB9IGVsc2UgaWYgKGlzT3V0ICYmIGlzQWN0aXZlT3V0KSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNjdlOGY5JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IHNpemUgKiAwLjA1NTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgICBjdHgubGluZVRvKERJUl9EWFtkXSAqIGhhbGYsIERJUl9EWVtkXSAqIGhhbGYpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRGlhbW9uZCBicmFzcyBnYXRlIGZyYW1lXG4gICAgY29uc3QgciA9IHNpemUgKiAwLjM3O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIC1yKTtcbiAgICBjdHgubGluZVRvKHIsIDApO1xuICAgIGN0eC5saW5lVG8oMCwgcik7XG4gICAgY3R4LmxpbmVUbygtciwgMCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMTMxZDM2JztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHBvd2VyZWQgPyAnIzY3ZThmOScgOiAnI2Q4YjI2YSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBwb3dlcmVkID8gJyMzOGQ5ZjUnIDogJ3JnYmEoMjE2LCAxNzgsIDEwNiwgMC40KSc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSBwb3dlcmVkID8gMTQgOiA2O1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG5cbiAgICAvLyBEaXJlY3Rpb24gcG9pbnRlciBhcnJvdyBpbnNpZGUgZGlhbW9uZFxuICAgIGNvbnN0IGFkeCA9IERJUl9EWFthY3RpdmVPcHQub3V0RGlyXTtcbiAgICBjb25zdCBhZHkgPSBESVJfRFlbYWN0aXZlT3B0Lm91dERpcl07XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZlNjgwJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhhZHggKiByICogMC42NiwgYWR5ICogciAqIDAuNjYsIDMuNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBBY3RpdmUgY2hvaWNlIGJhZGdlIHBpbGwgY2VudGVyZWQgb24gZ2F0ZVxuICAgIGNvbnN0IGZvbnRTaXplID0gTWF0aC5tYXgoOSwgTWF0aC5taW4oMTEsIE1hdGguZmxvb3Ioc2l6ZSAqIDAuMTE1KSkpO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2ZvbnRTaXplfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGNvbnN0IGxhYmVsVGV4dCA9IGFjdGl2ZU9wdC5sYWJlbDtcbiAgICBjb25zdCB0ZXh0VyA9IGN0eC5tZWFzdXJlVGV4dChsYWJlbFRleHQpLndpZHRoO1xuICAgIGNvbnN0IHBpbGxXID0gTWF0aC5taW4oc2l6ZSAqIDAuOTQsIHRleHRXICsgMTIpO1xuICAgIGNvbnN0IHBpbGxIID0gZm9udFNpemUgKyA3O1xuXG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCAtcGlsbFcgLyAyLCAtcGlsbEggLyAyLCBwaWxsVywgcGlsbEgsIDUpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMCwgMTgsIDM2LCAwLjk0KSc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzY3ZThmOSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGxhYmVsVGV4dCwgMCwgMC41KTtcblxuICAgIC8vIFNtYWxsIFwiVEFQXCIgY3VlIGJlbG93IHBpbGxcbiAgICBjb25zdCB0aW55ID0gTWF0aC5tYXgoNywgZm9udFNpemUgLSAyLjUpO1xuICAgIGN0eC5mb250ID0gYDYwMCAke3Rpbnl9cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjMwLCAxMjgsIDAuODUpJztcbiAgICBjdHguZmlsbFRleHQoJ1NXSVRDSCcsIDAsIHBpbGxIICogMC44Mik7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3T3V0Y29tZVRpbGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdGlsZTogVGlsZVN0YXRlLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBzaXplOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG91dCA9IHRpbGUub3V0Y29tZSE7XG4gICAgY29uc3QgaGFsZiA9IHNpemUgKiAwLjU7XG4gICAgY29uc3Qgc2F0aXNmaWVkID0gdGlsZS5zYXRpc2ZpZWQ7XG4gICAgY29uc3QgaXNHb2FsID0gb3V0LmlzR29hbDtcbiAgICBjb25zdCBoYXNDb2VyY2lvbiA9IHRpbGUuc2lnbmFscy5oYXMoJ2NvZXJjaW9uJyk7XG4gICAgY29uc3QgYm9yZGVyQ29sID0gc2F0aXNmaWVkXG4gICAgICA/IGlzR29hbFxuICAgICAgICA/ICcjNGFkZTgwJ1xuICAgICAgICA6ICcjZjk3MzE2J1xuICAgICAgOiBoYXNDb2VyY2lvbiAmJiBvdXQuZm9yYmlkQ29lcmNpb25cbiAgICAgICAgPyAnI2ZmNGQ1YSdcbiAgICAgICAgOiBpc0dvYWxcbiAgICAgICAgICA/ICcjZDhiMjZhJ1xuICAgICAgICAgIDogJyM2NDc0OGInO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG5cbiAgICAvLyBJbnB1dCBjb25kdWl0IHN0dWJcbiAgICBmb3IgKGNvbnN0IGQgb2Ygb3V0LmlucHV0RGlycykge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNHb2FsID8gJyNhODgzNDInIDogJyM1MjYwN2EnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHNpemUgKiAwLjE4O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICAgIGN0eC5saW5lVG8oRElSX0RYW2RdICogaGFsZiwgRElSX0RZW2RdICogaGFsZik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGlmICh0aWxlLnBvd2VyZWQpIHtcbiAgICAgICAgY29uc3Qgc2MgPSB0aGlzLmdldENvbXBvc2l0ZVNpZ25hbENvbG9yKHRpbGUuc2lnbmFscyk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHNjO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gc2l6ZSAqIDAuMDg7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHNjO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgICAgIGN0eC5saW5lVG8oRElSX0RYW2RdICogaGFsZiwgRElSX0RZW2RdICogaGFsZik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJvdW5kZWQgb2N0YWdvbmFsIC8gcGxhcXVlIG5vZGVcbiAgICBjb25zdCBib3hXID0gc2l6ZSAqIDAuODY7XG4gICAgY29uc3QgYm94SCA9IHNpemUgKiAwLjc4O1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgLWJveFcgLyAyLCAtYm94SCAvIDIsIGJveFcsIGJveEgsIDEwKTtcbiAgICBjdHguZmlsbFN0eWxlID0gc2F0aXNmaWVkXG4gICAgICA/IGlzR29hbFxuICAgICAgICA/ICdyZ2JhKDIwLCA2MiwgNDYsIDAuOTQpJ1xuICAgICAgICA6ICdyZ2JhKDY2LCAzMiwgMTgsIDAuOTIpJ1xuICAgICAgOiAncmdiYSgxNSwgMjIsIDQyLCAwLjk0KSc7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGJvcmRlckNvbDtcbiAgICBjdHgubGluZVdpZHRoID0gc2F0aXNmaWVkID8gMyA6IDI7XG4gICAgaWYgKHNhdGlzZmllZCkge1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gYm9yZGVyQ29sO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNjtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIC8vIFRpdGxlIGxhYmVsICh3cmFwIGludG8gMiBsaW5lcyBpZiBuZWVkZWQpXG4gICAgY29uc3QgZm9udFNpemUgPSBNYXRoLm1heCg4LCBNYXRoLm1pbigxMSwgTWF0aC5mbG9vcihzaXplICogMC4xMTUpKSk7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Zm9udFNpemV9cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHNhdGlzZmllZCA/ICcjZmZmZmZmJyA6IGlzR29hbCA/ICcjZjhmMmUyJyA6ICcjY2JkNWUxJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuXG4gICAgY29uc3Qgd29yZHMgPSBvdXQubGFiZWwuc3BsaXQoJyAnKTtcbiAgICBpZiAod29yZHMubGVuZ3RoID49IDIpIHtcbiAgICAgIGNvbnN0IG1pZCA9IE1hdGguY2VpbCh3b3Jkcy5sZW5ndGggLyAyKTtcbiAgICAgIGNvbnN0IGxpbmUxID0gd29yZHMuc2xpY2UoMCwgbWlkKS5qb2luKCcgJyk7XG4gICAgICBjb25zdCBsaW5lMiA9IHdvcmRzLnNsaWNlKG1pZCkuam9pbignICcpO1xuICAgICAgY3R4LmZpbGxUZXh0KGxpbmUxLCAwLCAtYm94SCAqIDAuMik7XG4gICAgICBjdHguZmlsbFRleHQobGluZTIsIDAsIC1ib3hIICogMC4yICsgZm9udFNpemUgKyAyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4LmZpbGxUZXh0KG91dC5sYWJlbCwgMCwgLWJveEggKiAwLjE0KTtcbiAgICB9XG5cbiAgICAvLyBSZXF1aXJlZCBzaWduYWwgcGlwcyBhdCBib3R0b20gb2Ygb3V0Y29tZSBjYXJkXG4gICAgY29uc3QgcmVxcyA9IG91dC5yZXF1aXJlZFNpZ25hbHM7XG4gICAgY29uc3QgcGlwU3BhY2luZyA9IE1hdGgubWluKDE1LCAoYm94VyAtIDE2KSAvIE1hdGgubWF4KDEsIHJlcXMubGVuZ3RoKSk7XG4gICAgY29uc3Qgc3RhcnRYID0gLSgocmVxcy5sZW5ndGggLSAxKSAqIHBpcFNwYWNpbmcpIC8gMjtcbiAgICBjb25zdCBwaXBZID0gYm94SCAqIDAuMjY7XG4gICAgcmVxcy5mb3JFYWNoKChzaWcsIGkpID0+IHtcbiAgICAgIGNvbnN0IG1ldCA9IHRpbGUuc2lnbmFscy5oYXMoc2lnKTtcbiAgICAgIGNvbnN0IGNvbCA9IFNJR05BTF9DT0xPUlNbc2lnXS5oZXg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHN0YXJ0WCArIGkgKiBwaXBTcGFjaW5nLCBwaXBZLCBtZXQgPyA0LjQgOiAzLjYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBtZXQgPyBjb2wgOiAncmdiYSgyNTUsMjU1LDI1NSwwLjEyKSc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gY29sO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb2VyY2lvblRpbGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdGlsZTogVGlsZVN0YXRlLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBzaXplOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGNmZyA9IHRpbGUuY29lcmNpb24hO1xuICAgIGNvbnN0IGFjdGl2ZSA9IHRpbGUuY29lcmNpb25BY3RpdmU7XG4gICAgY29uc3QgaGFsZiA9IHNpemUgKiAwLjU7XG4gICAgY29uc3QgciA9IHNpemUgKiAwLjM0O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG5cbiAgICBmb3IgKGNvbnN0IGQgb2YgY2ZnLm91dERpcnMpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGFjdGl2ZSA/ICcjOGYyNTMyJyA6ICdyZ2JhKDEzMCwgMTQ1LCAxNzUsIDAuMjUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBzaXplICogMC4xNztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgICBjdHgubGluZVRvKERJUl9EWFtkXSAqIGhhbGYsIERJUl9EWVtkXSAqIGhhbGYpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBpZiAoYWN0aXZlKSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmY0ZDVhJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IHNpemUgKiAwLjA4O1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2ZmNGQ1YSc7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICAgICAgY3R4LmxpbmVUbyhESVJfRFhbZF0gKiBoYWxmLCBESVJfRFlbZF0gKiBoYWxmKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3Bpa3kgd2FybmluZyBvY3RhZ29uXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGNvbnN0IHNpZGVzID0gNjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNpZGVzOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIHNpZGVzIC0gTWF0aC5QSSAvIDY7XG4gICAgICBjb25zdCBweCA9IE1hdGguY29zKGEpICogcjtcbiAgICAgIGNvbnN0IHB5ID0gTWF0aC5zaW4oYSkgKiByO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgIH1cbiAgICBjdHguY2xvc2VQYXRoKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gYWN0aXZlID8gJyMzYjEwMTknIDogJyMxODFlMzAnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYWN0aXZlID8gJyNmZjRkNWEnIDogJyM2NDc0OGInO1xuICAgIGN0eC5saW5lV2lkdGggPSBhY3RpdmUgPyAyLjggOiAxLjg7XG4gICAgaWYgKGFjdGl2ZSkge1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmZjRkNWEnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNCArIDQgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiA3KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIGNvbnN0IGZvbnRTaXplID0gTWF0aC5tYXgoOCwgTWF0aC5taW4oMTAuNSwgTWF0aC5mbG9vcihzaXplICogMC4xMSkpKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtmb250U2l6ZX1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gYWN0aXZlID8gJyNmZmQ1ZDknIDogJyM5NGEzYjgnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY29uc3QgcGFydHMgPSBjZmcubGFiZWwuc3BsaXQoJyAnKTtcbiAgICBpZiAocGFydHMubGVuZ3RoID49IDIpIHtcbiAgICAgIGN0eC5maWxsVGV4dChwYXJ0c1swXS50b1VwcGVyQ2FzZSgpLCAwLCAtZm9udFNpemUgKiAwLjUyKTtcbiAgICAgIGN0eC5maWxsVGV4dChwYXJ0cy5zbGljZSgxKS5qb2luKCcgJykudG9VcHBlckNhc2UoKSwgMCwgZm9udFNpemUgKiAwLjU4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4LmZpbGxUZXh0KGNmZy5sYWJlbC50b1VwcGVyQ2FzZSgpLCAwLCAwKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Rmxvd2luZ0xpZ2h0UGFja2V0cyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgZWRnZXM6IFBvd2VyZWRFZGdlW10pOiB2b2lkIHtcbiAgICBjb25zdCB7IG9yaWdpblgsIG9yaWdpblksIHRpbGVTaXplIH0gPSB0aGlzLm1ldHJpY3M7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGVkZ2VzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBlID0gZWRnZXNbaV07XG4gICAgICBjb25zdCB4MCA9IG9yaWdpblggKyAoZS5mcm9tQ29sICsgMC41KSAqIHRpbGVTaXplO1xuICAgICAgY29uc3QgeTAgPSBvcmlnaW5ZICsgKGUuZnJvbVJvdyArIDAuNSkgKiB0aWxlU2l6ZTtcbiAgICAgIGNvbnN0IHgxID0gb3JpZ2luWCArIChlLnRvQ29sICsgMC41KSAqIHRpbGVTaXplO1xuICAgICAgY29uc3QgeTEgPSBvcmlnaW5ZICsgKGUudG9Sb3cgKyAwLjUpICogdGlsZVNpemU7XG5cbiAgICAgIGNvbnN0IHNpZyA9IGUuc2lnbmFsc1swXTtcbiAgICAgIGNvbnN0IGNvbCA9IGUuc2lnbmFscy5pbmNsdWRlcygnY29lcmNpb24nKVxuICAgICAgICA/IFNJR05BTF9DT0xPUlMuY29lcmNpb24uaGV4XG4gICAgICAgIDogZS5zaWduYWxzLmxlbmd0aCA+PSAzXG4gICAgICAgICAgPyAnI2ZmZTk5OSdcbiAgICAgICAgICA6IFNJR05BTF9DT0xPUlNbc2lnXS5oZXg7XG5cbiAgICAgIC8vIFR3byBmbG93aW5nIHB1bHNlcyBwZXIgZW5lcmdpemVkIGVkZ2VcbiAgICAgIGZvciAobGV0IHAgPSAwOyBwIDwgMjsgcCsrKSB7XG4gICAgICAgIGNvbnN0IHQgPSAodGhpcy50aW1lICogMC45NSArIHAgKiAwLjUgKyAoaSAqIDAuMTMpKSAlIDE7XG4gICAgICAgIGNvbnN0IHB4ID0geDAgKyAoeDEgLSB4MCkgKiB0O1xuICAgICAgICBjb25zdCBweSA9IHkwICsgKHkxIC0geTApICogdDtcblxuICAgICAgICBjdHguZmlsbFN0eWxlID0gY29sO1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSBjb2w7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhweCwgcHksIE1hdGgubWF4KDIuNiwgdGlsZVNpemUgKiAwLjA0MiksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByLCB5KTtcbiAgICBjdHgubGluZVRvKHggKyB3IC0gciwgeSk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oeCArIHcsIHksIHggKyB3LCB5ICsgcik7XG4gICAgY3R4LmxpbmVUbyh4ICsgdywgeSArIGggLSByKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSArIGgsIHggKyB3IC0gciwgeSArIGgpO1xuICAgIGN0eC5saW5lVG8oeCArIHIsIHkgKyBoKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4LCB5ICsgaCwgeCwgeSArIGggLSByKTtcbiAgICBjdHgubGluZVRvKHgsIHkgKyByKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4LCB5LCB4ICsgciwgeSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ09OQ0VQVFMsIGdldENvbmNlcHQgfSBmcm9tICcuL2NvbmNlcHRzJztcbmltcG9ydCB7IExFVkVMUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB0eXBlIHsgQ29uY2VwdERlZiwgTGV2ZWxEZWYsIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAobGV2ZWxJbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblVuZG86ICgpID0+IHZvaWQ7XG4gIG9uUmVzZXQ6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RMZXZlbDogKGluZGV4OiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uTmV4dExldmVsOiAoKSA9PiB2b2lkO1xuICBvbk1vZGFsRGlzbWlzc2VkOiAoKSA9PiB2b2lkO1xuICBvblVpQ2xpY2s6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBDbG9ja3dvcmtVSSB7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRMYXllcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxCYWNrZHJvcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxDYXJkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ29udGludWU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGh1ZExldmVsTnVtOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRMZXZlbFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db25jZXB0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db25jZXB0TGFiZWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHREb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blVuZG86IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc2V0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5MZXZlbHM6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG9iamVjdGl2ZVRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbnRyb2xzSGludDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmVlZGJhY2tUb2FzdDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjYWxsYmFja3M6IFVJQ2FsbGJhY2tzO1xuICBwcml2YXRlIG1vZGFsT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIGN1cnJlbnRMZXZlbDogTGV2ZWxEZWYgPSBMRVZFTFNbMF07XG4gIHByaXZhdGUgdG9hc3RUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFVJQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgICB0aGlzLmh1ZExheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpITtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYmFja2Ryb3AnKSE7XG4gICAgdGhpcy5tb2RhbENhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtY2FyZCcpITtcbiAgICB0aGlzLmJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuQ29udGludWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbnRpbnVlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5odWRMZXZlbE51bSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtbnVtJykhO1xuICAgIHRoaXMuaHVkTGV2ZWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtdGl0bGUnKSE7XG4gICAgdGhpcy5idG5Db25jZXB0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5Db25jZXB0TGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtbGFiZWwnKSE7XG4gICAgdGhpcy5jb25jZXB0RG90ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtZG90JykhO1xuICAgIHRoaXMuYnRuVW5kbyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdW5kbycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuUmVzZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5MZXZlbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxldmVscycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMub2JqZWN0aXZlVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvYmplY3RpdmUtdGV4dCcpITtcbiAgICB0aGlzLmNvbnRyb2xzSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9scy1oaW50JykhO1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10b2FzdCcpITtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMudXBkYXRlUG9pbnRlckhpbnQoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KDApO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5VbmRvLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblVuZG8oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzZXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVzZXQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29uY2VwdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5zaG93Q29uY2VwdEdsb3NzYXJ5KHRoaXMuY3VycmVudExldmVsLmNvbmNlcHRJZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChldikgPT4ge1xuICAgICAgaWYgKGV2LnRhcmdldCA9PT0gdGhpcy5tb2RhbEJhY2tkcm9wKSB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGJpbmRMZXZlbERyYXdlcihnZXRTYXZlOiAoKSA9PiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMuYnRuTGV2ZWxzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLnNob3dMZXZlbFNlbGVjdG9yKGdldFNhdmUoKSk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlQ29udGludWVCdXR0b24oc2F2ZTogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICBpZiAoc2F2ZS5oaWdoZXN0VW5sb2NrZWQgPiAwICYmIHNhdmUuaGlnaGVzdFVubG9ja2VkIDwgTEVWRUxTLmxlbmd0aCkge1xuICAgICAgdGhpcy5idG5Db250aW51ZS5zdHlsZS5kaXNwbGF5ID0gJ2lubGluZS1mbGV4JztcbiAgICAgIHRoaXMuYnRuQ29udGludWUudGV4dENvbnRlbnQgPSBgQ29udGludWUgRGlsZW1tYSAke3NhdmUuaGlnaGVzdFVubG9ja2VkICsgMX1gO1xuICAgICAgdGhpcy5idG5Db250aW51ZS5vbmNsaWNrID0gKCkgPT4ge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblVpQ2xpY2soKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGFydChzYXZlLmhpZ2hlc3RVbmxvY2tlZCk7XG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJ0bkNvbnRpbnVlLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQb2ludGVySGludCgpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBpZiAoaXNDb2Fyc2UpIHtcbiAgICAgIHRoaXMuY29udHJvbHNIaW50LnRleHRDb250ZW50ID0gJ1RhcCBicmFzcyBwaXBlcyB0byByb3RhdGUgXHUyMDIyIFRhcCBEZWxpYmVyYXRpb24gR2F0ZXMgdG8gc3dpdGNoIHZhbHVlcyc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29udHJvbHNIaW50LnRleHRDb250ZW50ID1cbiAgICAgICAgJ0NsaWNrIHBpcGVzIHRvIHJvdGF0ZSBcdTIwMjIgUmlnaHQtY2xpY2sgQ0NXIFx1MjAyMiBDbGljayBEZWxpYmVyYXRpb24gR2F0ZXMgdG8gc3dpdGNoIFx1MjAyMiBBcnJvd3MgKyBTcGFjZSc7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFNjcmVlbihtb2RlOiAndGl0bGUnIHwgJ3BsYXlpbmcnKTogdm9pZCB7XG4gICAgaWYgKG1vZGUgPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZExheWVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVIdWQobGV2ZWw6IExldmVsRGVmLCBjYW5VbmRvOiBib29sZWFuLCBtdXRlZDogYm9vbGVhbiwgY3VzdG9tT2JqZWN0aXZlPzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50TGV2ZWwgPSBsZXZlbDtcbiAgICBjb25zdCBjb25jZXB0ID0gZ2V0Q29uY2VwdChsZXZlbC5jb25jZXB0SWQpO1xuICAgIHRoaXMuaHVkTGV2ZWxOdW0udGV4dENvbnRlbnQgPSBgRGlsZW1tYSAke2xldmVsLmluZGV4ICsgMX0gLyAke0xFVkVMUy5sZW5ndGh9YDtcbiAgICB0aGlzLmh1ZExldmVsVGl0bGUudGV4dENvbnRlbnQgPSBsZXZlbC50aXRsZTtcbiAgICB0aGlzLmJ0bkNvbmNlcHRMYWJlbC50ZXh0Q29udGVudCA9IGNvbmNlcHQuc2hvcnRCYWRnZTtcbiAgICB0aGlzLmNvbmNlcHREb3Quc3R5bGUuYmFja2dyb3VuZCA9IGNvbmNlcHQuYWNjZW50Q29sb3I7XG4gICAgdGhpcy5jb25jZXB0RG90LnN0eWxlLmJveFNoYWRvdyA9IGAwIDAgOHB4ICR7Y29uY2VwdC5hY2NlbnRDb2xvcn1gO1xuICAgIHRoaXMuYnRuVW5kby5kaXNhYmxlZCA9ICFjYW5VbmRvO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCBPbic7XG4gICAgdGhpcy5vYmplY3RpdmVUZXh0LnRleHRDb250ZW50ID0gY3VzdG9tT2JqZWN0aXZlID8/IGxldmVsLm9iamVjdGl2ZVRleHQ7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZW91dCk7XG4gICAgfVxuICAgIHRoaXMudG9hc3RUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50b2FzdFRpbWVvdXQgPSBudWxsO1xuICAgIH0sIDQyMDApO1xuICB9XG5cbiAgcHVibGljIGhpZGVUb2FzdCgpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lb3V0ICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lb3V0KTtcbiAgICAgIHRoaXMudG9hc3RUaW1lb3V0ID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaXNNb2RhbE9wZW4oKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubW9kYWxPcGVuO1xuICB9XG5cbiAgcHVibGljIGNsb3NlTW9kYWwoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLm1vZGFsT3BlbikgcmV0dXJuO1xuICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2FsZXJ0LXRoZW1lJyk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Nb2RhbERpc21pc3NlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuTW9kYWwoaHRtbDogc3RyaW5nLCBhbGVydFRoZW1lID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSBodG1sO1xuICAgIHRoaXMubW9kYWxDYXJkLmNsYXNzTGlzdC50b2dnbGUoJ2FsZXJ0LXRoZW1lJywgYWxlcnRUaGVtZSk7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93SW50cm9EaWFsb2d1ZShsZXZlbDogTGV2ZWxEZWYpOiB2b2lkIHtcbiAgICBjb25zdCBjb25jZXB0ID0gZ2V0Q29uY2VwdChsZXZlbC5jb25jZXB0SWQpO1xuICAgIGNvbnN0IHNlY29uZGFyeSA9IGxldmVsLnNlY29uZGFyeUNvbmNlcHRJZCA/IGdldENvbmNlcHQobGV2ZWwuc2Vjb25kYXJ5Q29uY2VwdElkKSA6IG51bGw7XG5cbiAgICB0aGlzLm9wZW5Nb2RhbChgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtdGFnXCIgc3R5bGU9XCJjb2xvcjoke2NvbmNlcHQuYWNjZW50Q29sb3J9OyBib3JkZXItY29sb3I6JHtjb25jZXB0LmFjY2VudENvbG9yfTY2XCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwibGVnZW5kLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke2NvbmNlcHQuYWNjZW50Q29sb3J9XCI+PC9zcGFuPlxuICAgICAgICBEaWxlbW1hICR7bGV2ZWwuaW5kZXggKyAxfSBcdTIwMjIgJHtjb25jZXB0LnRlcm19XG4gICAgICA8L2Rpdj5cbiAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHt0aGlzLmVzY2FwZShsZXZlbC5pbnRyb1RpdGxlKX08L2gyPlxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHt0aGlzLmVzY2FwZShsZXZlbC5pbnRyb0JvZHkpfTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJveFwiIHN0eWxlPVwiYm9yZGVyLWxlZnQtY29sb3I6JHtjb25jZXB0LmFjY2VudENvbG9yfVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3gtdGl0bGVcIiBzdHlsZT1cImNvbG9yOiR7Y29uY2VwdC5hY2NlbnRDb2xvcn1cIj5QbGFpbi1MYW5ndWFnZSBEZWZpbml0aW9uOiAke3RoaXMuZXNjYXBlKGNvbmNlcHQudGVybSl9PC9kaXY+XG4gICAgICAgIDxwPiR7dGhpcy5lc2NhcGUoY29uY2VwdC5zdW1tYXJ5KX08L3A+XG4gICAgICAgIDxwPjxzdHJvbmc+UmVhbC1saWZlIGV4YW1wbGU6PC9zdHJvbmc+ICR7dGhpcy5lc2NhcGUoY29uY2VwdC5ldmVyeWRheUV4YW1wbGUpfTwvcD5cbiAgICAgIDwvZGl2PlxuICAgICAgJHtcbiAgICAgICAgc2Vjb25kYXJ5XG4gICAgICAgICAgPyBgPGRpdiBjbGFzcz1cImNvbmNlcHQtYm94XCIgc3R5bGU9XCJib3JkZXItbGVmdC1jb2xvcjoke3NlY29uZGFyeS5hY2NlbnRDb2xvcn1cIj5cbiAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJveC10aXRsZVwiIHN0eWxlPVwiY29sb3I6JHtzZWNvbmRhcnkuYWNjZW50Q29sb3J9XCI+QWxzbyBFeHBsb3Jpbmc6ICR7dGhpcy5lc2NhcGUoc2Vjb25kYXJ5LnRlcm0pfTwvZGl2PlxuICAgICAgICAgICAgICAgPHA+JHt0aGlzLmVzY2FwZShzZWNvbmRhcnkuc3VtbWFyeSl9PC9wPlxuICAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICA6ICcnXG4gICAgICB9XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGlkPVwibW9kYWwtb2stYnRuXCIgY2xhc3M9XCJwcmltYXJ5LWN0YVwiIHR5cGU9XCJidXR0b25cIj5TdGFydCBSb3V0aW5nPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgKTtcblxuICAgIGNvbnN0IG9rQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLW9rLWJ0bicpO1xuICAgIG9rQnRuPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0NvZXJjaW9uQWxlcnQodGl0bGU6IHN0cmluZywgYm9keTogc3RyaW5nLCBjb25jZXB0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGNvbmNlcHQgPSBnZXRDb25jZXB0KGNvbmNlcHRJZCk7XG4gICAgdGhpcy5vcGVuTW9kYWwoXG4gICAgICBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtdGFnXCIgc3R5bGU9XCJjb2xvcjojZmY0ZDVhOyBib3JkZXItY29sb3I6I2ZmNGQ1YTg4XCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwibGVnZW5kLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDojZmY0ZDVhXCI+PC9zcGFuPlxuICAgICAgICBEeW5hbWljIEV2ZW50IFx1MjAyMiBFeHRlcm5hbCBDb2VyY2lvblxuICAgICAgPC9kaXY+XG4gICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiIHN0eWxlPVwiY29sb3I6I2ZmODA4OVwiPiR7dGhpcy5lc2NhcGUodGl0bGUpfTwvaDI+XG4gICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke3RoaXMuZXNjYXBlKGJvZHkpfTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJveFwiIHN0eWxlPVwiYm9yZGVyLWxlZnQtY29sb3I6I2ZmNGQ1YVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3gtdGl0bGVcIiBzdHlsZT1cImNvbG9yOiNmZjgwODlcIj5XaGF0IGlzICR7dGhpcy5lc2NhcGUoY29uY2VwdC50ZXJtKX0/PC9kaXY+XG4gICAgICAgIDxwPiR7dGhpcy5lc2NhcGUoY29uY2VwdC5zdW1tYXJ5KX08L3A+XG4gICAgICAgIDxwPjxzdHJvbmc+RXZlcnlkYXkgZXhhbXBsZTo8L3N0cm9uZz4gJHt0aGlzLmVzY2FwZShjb25jZXB0LmV2ZXJ5ZGF5RXhhbXBsZSl9PC9wPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIGlkPVwibW9kYWwtb2stYnRuXCIgY2xhc3M9XCJwcmltYXJ5LWN0YVwiIHR5cGU9XCJidXR0b25cIj5BZGFwdCAmYW1wOyBSZXJvdXRlPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgLFxuICAgICAgdHJ1ZSxcbiAgICApO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLW9rLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0NvbmNlcHRHbG9zc2FyeShhY3RpdmVDb25jZXB0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZTogQ29uY2VwdERlZiA9IGdldENvbmNlcHQoYWN0aXZlQ29uY2VwdElkKTtcbiAgICBjb25zdCBvdGhlckNvbmNlcHRzID0gT2JqZWN0LnZhbHVlcyhDT05DRVBUUykuZmlsdGVyKChjKSA9PiBjLmlkICE9PSBhY3RpdmUuaWQpO1xuXG4gICAgY29uc3Qgb3RoZXJzSHRtbCA9IG90aGVyQ29uY2VwdHNcbiAgICAgIC5tYXAoXG4gICAgICAgIChjKSA9PiBgXG4gICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3hcIiBzdHlsZT1cImJvcmRlci1sZWZ0LWNvbG9yOiR7Yy5hY2NlbnRDb2xvcn1cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtYm94LXRpdGxlXCIgc3R5bGU9XCJjb2xvcjoke2MuYWNjZW50Q29sb3J9XCI+JHt0aGlzLmVzY2FwZShjLnRlcm0pfTwvZGl2PlxuICAgICAgICA8cD4ke3RoaXMuZXNjYXBlKGMuc3VtbWFyeSl9PC9wPlxuICAgICAgPC9kaXY+YCxcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMub3Blbk1vZGFsKGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10YWdcIiBzdHlsZT1cImNvbG9yOiR7YWN0aXZlLmFjY2VudENvbG9yfTsgYm9yZGVyLWNvbG9yOiR7YWN0aXZlLmFjY2VudENvbG9yfTY2XCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwibGVnZW5kLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke2FjdGl2ZS5hY2NlbnRDb2xvcn1cIj48L3NwYW4+XG4gICAgICAgIENvbmNlcHQgR3VpZGUgKEtcdTIwMTMxMiAmYW1wOyBGYW1pbHkgR2xvc3NhcnkpXG4gICAgICA8L2Rpdj5cbiAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHt0aGlzLmVzY2FwZShhY3RpdmUudGVybSl9PC9oMj5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJveFwiIHN0eWxlPVwiYm9yZGVyLWxlZnQtY29sb3I6JHthY3RpdmUuYWNjZW50Q29sb3J9XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJveC10aXRsZVwiIHN0eWxlPVwiY29sb3I6JHthY3RpdmUuYWNjZW50Q29sb3J9XCI+Q3VycmVudCBGb2N1czwvZGl2PlxuICAgICAgICA8cD4ke3RoaXMuZXNjYXBlKGFjdGl2ZS5zdW1tYXJ5KX08L3A+XG4gICAgICAgIDxwPjxzdHJvbmc+RXZlcnlkYXkgZXhhbXBsZTo8L3N0cm9uZz4gJHt0aGlzLmVzY2FwZShhY3RpdmUuZXZlcnlkYXlFeGFtcGxlKX08L3A+XG4gICAgICAgIDxwPjxzdHJvbmc+QmlnIHF1ZXN0aW9uOjwvc3Ryb25nPiAke3RoaXMuZXNjYXBlKGFjdGl2ZS5rZXlRdWVzdGlvbil9PC9wPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7IHRleHQtdHJhbnNmb3JtOnVwcGVyY2FzZTsgbGV0dGVyLXNwYWNpbmc6MC4wOGVtOyBjb2xvcjp2YXIoLS10ZXh0LW11dGVkKTsgbWFyZ2luOjEycHggMCA4cHg7XCI+XG4gICAgICAgIEFsbCBQaGlsb3NvcGh5IFRlcm1zIGluIENsb2Nrd29yayBBZ2VuY3lcbiAgICAgIDwvZGl2PlxuICAgICAgJHtvdGhlcnNIdG1sfVxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cIm1vZGFsLW9rLWJ0blwiIGNsYXNzPVwicHJpbWFyeS1jdGFcIiB0eXBlPVwiYnV0dG9uXCI+QmFjayB0byBCb2FyZDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYCk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtb2stYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93TGV2ZWxTdW1tYXJ5KGxldmVsOiBMZXZlbERlZiwgbW92ZXM6IG51bWJlciwgaXNGaW5hbExldmVsOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgY2hhaW5IdG1sID0gbGV2ZWwuc3VtbWFyeS5jaGFpbkJhZGdlc1xuICAgICAgLm1hcChcbiAgICAgICAgKGIsIGlkeCkgPT5cbiAgICAgICAgICBgPHNwYW4gY2xhc3M9XCJjaGFpbi1jaGlwXCIgc3R5bGU9XCJib3JkZXItY29sb3I6JHtiLmNvbG9yfTsgY29sb3I6JHtiLmNvbG9yfVwiPiR7dGhpcy5lc2NhcGUoYi5sYWJlbCl9PC9zcGFuPmAgK1xuICAgICAgICAgIChpZHggPCBsZXZlbC5zdW1tYXJ5LmNoYWluQmFkZ2VzLmxlbmd0aCAtIDEgPyBgPHNwYW4gY2xhc3M9XCJjaGFpbi1hcnJvd1wiPlx1MjE5Mjwvc3Bhbj5gIDogJycpLFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5vcGVuTW9kYWwoYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRhZ1wiIHN0eWxlPVwiY29sb3I6IzRhZGU4MDsgYm9yZGVyLWNvbG9yOiM0YWRlODA2NlwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImxlZ2VuZC1kb3RcIiBzdHlsZT1cImJhY2tncm91bmQ6IzRhZGU4MFwiPjwvc3Bhbj5cbiAgICAgICAgQ2lyY3VpdCBIYXJtb25pemVkIFx1MjAyMiAke21vdmVzfSBNb3Zlc1xuICAgICAgPC9kaXY+XG4gICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7dGhpcy5lc2NhcGUobGV2ZWwuc3VtbWFyeS50YWtlYXdheVRpdGxlKX08L2gyPlxuICAgICAgPGRpdiBjbGFzcz1cImNoYWluLXJvd1wiPiR7Y2hhaW5IdG1sfTwvZGl2PlxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHt0aGlzLmVzY2FwZShsZXZlbC5zdW1tYXJ5LnRha2Vhd2F5Qm9keSl9PC9wPlxuICAgICAgPGRpdiBjbGFzcz1cInJlZmxlY3Rpb24tYm94XCI+XG4gICAgICAgIDxzdHJvbmc+UmVmbGVjdGlvbiBQcm9tcHQ6PC9zdHJvbmc+ICR7dGhpcy5lc2NhcGUobGV2ZWwuc3VtbWFyeS5yZWZsZWN0aW9uUHJvbXB0KX1cbiAgICAgIDwvZGl2PlxuICAgICAgJHtcbiAgICAgICAgaXNGaW5hbExldmVsXG4gICAgICAgICAgPyBgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCIgc3R5bGU9XCJjb2xvcjojZmZlNjgwOyBmb250LXdlaWdodDo3MDA7XCI+XG4gICAgICAgICAgICAgICBZb3UgY29tcGxldGVkIGFsbCA1IGRpbGVtbWFzIGluIENsb2Nrd29yayBBZ2VuY3khIEV2ZXJ5IHJlYXNvbmVkIGNob2ljZSBzdHJlbmd0aGVucyB5b3VyIGhhYml0cyBhbmQgY2hhcmFjdGVyLlxuICAgICAgICAgICAgIDwvcD5gXG4gICAgICAgICAgOiAnJ1xuICAgICAgfVxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cIm1vZGFsLXJlcGxheS1idG5cIiBjbGFzcz1cInNlY29uZGFyeS1jdGFcIiB0eXBlPVwiYnV0dG9uXCI+UmVwbGF5PC9idXR0b24+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1uZXh0LWJ0blwiIGNsYXNzPVwicHJpbWFyeS1jdGFcIiB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgJHtpc0ZpbmFsTGV2ZWwgPyAnUGxheSBBZ2FpbiBmcm9tIFN0YXJ0JyA6ICdOZXh0IERpbGVtbWEnfVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGApO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLXJlcGxheS1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXNldCgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1uZXh0LWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbk5leHRMZXZlbCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dMZXZlbFNlbGVjdG9yKHNhdmU6IFNhdmVEYXRhKTogdm9pZCB7XG4gICAgY29uc3QgaXRlbXNIdG1sID0gTEVWRUxTLm1hcCgobHZsKSA9PiB7XG4gICAgICBjb25zdCBjb21wbGV0ZWQgPSBzYXZlLmNvbXBsZXRlZExldmVscy5pbmNsdWRlcyhsdmwuaW5kZXgpO1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSBsdmwuaW5kZXggPD0gc2F2ZS5oaWdoZXN0VW5sb2NrZWQgfHwgY29tcGxldGVkO1xuICAgICAgY29uc3QgaXNDdXJyZW50ID0gbHZsLmluZGV4ID09PSB0aGlzLmN1cnJlbnRMZXZlbC5pbmRleDtcbiAgICAgIGNvbnN0IHN0YXR1c1RleHQgPSBjb21wbGV0ZWQgPyAnU29sdmVkJyA6IHVubG9ja2VkID8gJ09wZW4nIDogJ0xvY2tlZCc7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwibGV2ZWwtaXRlbSAke2lzQ3VycmVudCA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1sdmw9XCIke2x2bC5pbmRleH1cIiAke3VubG9ja2VkID8gJycgOiAnZGlzYWJsZWQnfSB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZXZlbC1pdGVtLXRpdGxlXCI+JHtsdmwuaW5kZXggKyAxfS4gJHt0aGlzLmVzY2FwZShsdmwudGl0bGUpfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxldmVsLWl0ZW0tc3ViXCI+JHt0aGlzLmVzY2FwZShsdmwuc3VidGl0bGUpfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGV2ZWwtc3RhdHVzICR7Y29tcGxldGVkID8gJ2RvbmUnIDogJyd9XCI+JHtzdGF0dXNUZXh0fTwvc3Bhbj5cbiAgICAgICAgPC9idXR0b24+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5vcGVuTW9kYWwoYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRhZ1wiIHN0eWxlPVwiY29sb3I6I2Q0YWU2NDsgYm9yZGVyLWNvbG9yOiNkNGFlNjQ2NlwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImxlZ2VuZC1kb3RcIiBzdHlsZT1cImJhY2tncm91bmQ6I2Q0YWU2NFwiPjwvc3Bhbj5cbiAgICAgICAgU2VsZWN0IGEgRGlsZW1tYVxuICAgICAgPC9kaXY+XG4gICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPkNsb2Nrd29yayBQcm9ncmVzc2lvbjwvaDI+XG4gICAgICA8ZGl2IGNsYXNzPVwibGV2ZWwtbGlzdFwiPiR7aXRlbXNIdG1sfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cIm1vZGFsLW9rLWJ0blwiIGNsYXNzPVwic2Vjb25kYXJ5LWN0YVwiIHR5cGU9XCJidXR0b25cIj5DbG9zZTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYCk7XG5cbiAgICB0aGlzLm1vZGFsQ2FyZC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmxldmVsLWl0ZW0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGJ0bi5kYXRhc2V0Lmx2bCk7XG4gICAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoaWR4KSkge1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVWlDbGljaygpO1xuICAgICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2VsZWN0TGV2ZWwoaWR4KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtb2stYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZXNjYXBlKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgICByZXR1cm4gc3RyXG4gICAgICAucmVwbGFjZSgvJi9nLCAnJmFtcDsnKVxuICAgICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgICAgLnJlcGxhY2UoL1wiL2csICcmcXVvdDsnKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDbG9ja3dvcmtBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgU0lHTkFMX0NPTE9SUyB9IGZyb20gJy4vY29uY2VwdHMnO1xuaW1wb3J0IHsgTEVWRUxTIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHsgQnJhc3NDbG9ja3dvcmtSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHsgY3JlYXRlR3JpZEZyb21MZXZlbCwgZXZhbHVhdGVDaXJjdWl0IH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHtcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIExldmVsRGVmLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuTW9kZSxcbiAgU2ltdWxhdGlvblJlc3VsdCxcbiAgVGlsZVN0YXRlLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IENsb2Nrd29ya1VJIH0gZnJvbSAnLi91aSc7XG5cbmludGVyZmFjZSBVbmRvRW50cnkge1xuICBjb2w6IG51bWJlcjtcbiAgcm93OiBudW1iZXI7XG4gIGtpbmQ6ICdwaXBlJyB8ICdkZWxpYmVyYXRpb24nO1xuICBwcmV2Um90YXRpb24/OiBudW1iZXI7XG4gIHByZXZPcHRpb24/OiAwIHwgMTtcbn1cblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaGVzdFVubG9ja2VkOiAwLFxuICBjb21wbGV0ZWRMZXZlbHM6IFtdLFxuICBiZXN0TW92ZXM6IHt9LFxuICBzZWVuQ29uY2VwdHM6IFtdLFxufTtcblxuY29uc3QgU0FWRV9LRVkgPSAnY2xvY2t3b3JrX2FnZW5jeV9zYXZlX3YxJztcblxuY2xhc3MgQ2xvY2t3b3JrQWdlbmN5R2FtZSB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZW5kZXJlcjogQnJhc3NDbG9ja3dvcmtSZW5kZXJlcjtcbiAgcHJpdmF0ZSBhdWRpbzogQ2xvY2t3b3JrQXVkaW87XG4gIHByaXZhdGUgdWk6IENsb2Nrd29ya1VJO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBsZXZlbDogTGV2ZWxEZWYgPSBMRVZFTFNbMF07XG4gIHByaXZhdGUgZ3JpZDogVGlsZVN0YXRlW11bXSA9IFtdO1xuICBwcml2YXRlIHNpbVJlc3VsdDogU2ltdWxhdGlvblJlc3VsdDtcblxuICBwcml2YXRlIG1vdmVzID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc29sdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgY29lcmNpb25UcmlnZ2VyZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIHVuZG9TdGFjazogVW5kb0VudHJ5W10gPSBbXTtcbiAgcHJpdmF0ZSBob3ZlclRpbGU6IHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZWxlY3RlZFRpbGU6IHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0RHJhZ1RpbGVLZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBvaW50ZXJEb3duID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIGxhc3RSYWZUaW1lID0gMDtcbiAgcHJpdmF0ZSBzb2x2ZURlbGF5VGltZXIgPSAwO1xuICBwcml2YXRlIHBlbmRpbmdTdW1tYXJ5ID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IEJyYXNzQ2xvY2t3b3JrUmVuZGVyZXIodGhpcy5jYW52YXMpO1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgQ2xvY2t3b3JrQXVkaW8oKTtcblxuICAgIHRoaXMudWkgPSBuZXcgQ2xvY2t3b3JrVUkoe1xuICAgICAgb25TdGFydDogKGlkeCkgPT4gdGhpcy5zdGFydEdhbWUoaWR4KSxcbiAgICAgIG9uVW5kbzogKCkgPT4gdGhpcy51bmRvTW92ZSgpLFxuICAgICAgb25SZXNldDogKCkgPT4gdGhpcy5sb2FkTGV2ZWwodGhpcy5sZXZlbEluZGV4LCBmYWxzZSksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHRoaXMudG9nZ2xlTXV0ZSgpLFxuICAgICAgb25TZWxlY3RMZXZlbDogKGlkeCkgPT4gdGhpcy5sb2FkTGV2ZWwoaWR4LCB0cnVlKSxcbiAgICAgIG9uTmV4dExldmVsOiAoKSA9PiB0aGlzLmFkdmFuY2VMZXZlbCgpLFxuICAgICAgb25Nb2RhbERpc21pc3NlZDogKCkgPT4gdGhpcy5vbk1vZGFsQ2xvc2VkKCksXG4gICAgICBvblVpQ2xpY2s6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydERyb25lKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIH0sXG4gICAgfSk7XG4gICAgdGhpcy51aS5iaW5kTGV2ZWxEcmF3ZXIoKCkgPT4gdGhpcy5zYXZlKTtcblxuICAgIC8vIFByZXBhcmUgaW5pdGlhbCBiYWNrZ3JvdW5kIHB1enpsZSBmb3IgbGl2ZSBhbmltYXRlZCB0aXRsZSBiYWNrZHJvcFxuICAgIHRoaXMuZ3JpZCA9IGNyZWF0ZUdyaWRGcm9tTGV2ZWwodGhpcy5sZXZlbCk7XG4gICAgdGhpcy5zaW1SZXN1bHQgPSBldmFsdWF0ZUNpcmN1aXQodGhpcy5ncmlkKTtcblxuICAgIHRoaXMuYmluZElucHV0KCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHZvaWQgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuXG4gICAgLy8gV2FpdCBmb3Igb2ZmbGluZSBmb250cyBiZWZvcmUgc3RhcnRpbmcgUkFGIHNvIGNhbnZhcyBsYWJlbHMgdXNlIENoYWtyYSBQZXRjaCBpbW1lZGlhdGVseVxuICAgIGNvbnN0IHN0YXJ0TG9vcCA9ICgpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG4gICAgICB0aGlzLmxhc3RSYWZUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHQpID0+IHRoaXMubG9vcCh0KSk7XG4gICAgfTtcbiAgICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICAgIHZvaWQgZG9jdW1lbnQuZm9udHMucmVhZHkudGhlbihzdGFydExvb3ApO1xuICAgIH0gZWxzZSB7XG4gICAgICBzdGFydExvb3AoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgICAgaWYgKHJhdyAmJiB0eXBlb2YgcmF3ID09PSAnb2JqZWN0Jykge1xuICAgICAgICBjb25zdCBoaWdoZXN0ID0gTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoZXN0VW5sb2NrZWQpXG4gICAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoIC0gMSwgTnVtYmVyKHJhdy5oaWdoZXN0VW5sb2NrZWQpKSlcbiAgICAgICAgICA6IDA7XG4gICAgICAgIHRoaXMuc2F2ZSA9IHtcbiAgICAgICAgICAuLi5zdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKSxcbiAgICAgICAgICAuLi5yYXcsXG4gICAgICAgICAgaGlnaGVzdFVubG9ja2VkOiBoaWdoZXN0LFxuICAgICAgICAgIGNvbXBsZXRlZExldmVsczogQXJyYXkuaXNBcnJheShyYXcuY29tcGxldGVkTGV2ZWxzKVxuICAgICAgICAgICAgPyByYXcuY29tcGxldGVkTGV2ZWxzLmZpbHRlcigobikgPT4gTnVtYmVyLmlzRmluaXRlKG4pICYmIG4gPj0gMCAmJiBuIDwgTEVWRUxTLmxlbmd0aClcbiAgICAgICAgICAgIDogW10sXG4gICAgICAgICAgYmVzdE1vdmVzOiByYXcuYmVzdE1vdmVzICYmIHR5cGVvZiByYXcuYmVzdE1vdmVzID09PSAnb2JqZWN0JyA/IHsgLi4ucmF3LmJlc3RNb3ZlcyB9IDoge30sXG4gICAgICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KHJhdy5zZWVuQ29uY2VwdHMpID8gWy4uLnJhdy5zZWVuQ29uY2VwdHNdIDogW10sXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICB0aGlzLnVpLnVwZGF0ZUNvbnRpbnVlQnV0dG9uKHRoaXMuc2F2ZSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLnNhdmUgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgICB9XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHRoaXMuc2F2ZSB9KSwgeyBpbnRlcnZhbE1zOiAxMjAwMCwga2V5OiBTQVZFX0tFWSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRJbnB1dCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5yZW5kZXJlci5yZXNpemUoKSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdjb250ZXh0bWVudScsIChlKSA9PiBlLnByZXZlbnREZWZhdWx0KCkpO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy51aS5pc01vZGFsT3BlbigpIHx8IHRoaXMuc29sdmVkKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0RHJvbmUoKTtcbiAgICAgIHRoaXMucG9pbnRlckRvd24gPSB0cnVlO1xuICAgICAgY29uc3QgY2VsbCA9IHRoaXMucmVuZGVyZXIuc2NyZWVuVG9HcmlkKGUuY2xpZW50WCwgZS5jbGllbnRZLCB0aGlzLmxldmVsLmNvbHMsIHRoaXMubGV2ZWwucm93cyk7XG4gICAgICBpZiAoIWNlbGwpIHJldHVybjtcbiAgICAgIHRoaXMuc2VsZWN0ZWRUaWxlID0gY2VsbDtcbiAgICAgIHRoaXMubGFzdERyYWdUaWxlS2V5ID0gYCR7Y2VsbC5jb2x9LCR7Y2VsbC5yb3d9YDtcbiAgICAgIGNvbnN0IGRlbHRhOiAxIHwgLTEgPSBlLmJ1dHRvbiA9PT0gMiB8fCBlLnNoaWZ0S2V5ID8gLTEgOiAxO1xuICAgICAgdGhpcy5pbnRlcmFjdFdpdGhUaWxlKGNlbGwuY29sLCBjZWxsLnJvdywgZGVsdGEpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgY29uc3QgY2VsbCA9IHRoaXMucmVuZGVyZXIuc2NyZWVuVG9HcmlkKGUuY2xpZW50WCwgZS5jbGllbnRZLCB0aGlzLmxldmVsLmNvbHMsIHRoaXMubGV2ZWwucm93cyk7XG4gICAgICB0aGlzLmhvdmVyVGlsZSA9IGNlbGw7XG4gICAgICBpZiAoIXRoaXMucG9pbnRlckRvd24gfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnVpLmlzTW9kYWxPcGVuKCkgfHwgdGhpcy5zb2x2ZWQpIHJldHVybjtcbiAgICAgIGlmICghY2VsbCkgcmV0dXJuO1xuICAgICAgY29uc3Qga2V5ID0gYCR7Y2VsbC5jb2x9LCR7Y2VsbC5yb3d9YDtcbiAgICAgIGlmIChrZXkgIT09IHRoaXMubGFzdERyYWdUaWxlS2V5KSB7XG4gICAgICAgIHRoaXMubGFzdERyYWdUaWxlS2V5ID0ga2V5O1xuICAgICAgICBjb25zdCB0aWxlID0gdGhpcy5ncmlkW2NlbGwucm93XVtjZWxsLmNvbF07XG4gICAgICAgIGlmICh0aWxlLmtpbmQgPT09ICdwaXBlJyAmJiAhdGlsZS5sb2NrZWQgJiYgIXRpbGUuY29lcmNpb25DbGFtcGVkKSB7XG4gICAgICAgICAgdGhpcy5pbnRlcmFjdFdpdGhUaWxlKGNlbGwuY29sLCBjZWxsLnJvdywgMSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJEb3duID0gZmFsc2U7XG4gICAgICB0aGlzLmxhc3REcmFnVGlsZUtleSA9IG51bGw7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zdGFydEdhbWUoMCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy51aS5pc01vZGFsT3BlbigpKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScgfHwgZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnVpLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy50b2dnbGVNdXRlKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChlLmtleSA9PT0gJ3onIHx8IGUua2V5ID09PSAnWicpIHtcbiAgICAgICAgdGhpcy51bmRvTW92ZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5rZXkgPT09ICdyJyB8fCBlLmtleSA9PT0gJ1InKSB7XG4gICAgICAgIHRoaXMubG9hZExldmVsKHRoaXMubGV2ZWxJbmRleCwgZmFsc2UpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNvbHZlZCkgcmV0dXJuO1xuXG4gICAgICAvLyBLZXlib2FyZCBncmlkIG5hdmlnYXRpb25cbiAgICAgIGlmIChbJ0Fycm93VXAnLCAnQXJyb3dEb3duJywgJ0Fycm93TGVmdCcsICdBcnJvd1JpZ2h0J10uaW5jbHVkZXMoZS5rZXkpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKCF0aGlzLnNlbGVjdGVkVGlsZSkge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRUaWxlID0geyBjb2w6IDEsIHJvdzogMSB9O1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnKSB0aGlzLnNlbGVjdGVkVGlsZS5yb3cgPSBNYXRoLm1heCgwLCB0aGlzLnNlbGVjdGVkVGlsZS5yb3cgLSAxKTtcbiAgICAgICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd0Rvd24nKSB0aGlzLnNlbGVjdGVkVGlsZS5yb3cgPSBNYXRoLm1pbih0aGlzLmxldmVsLnJvd3MgLSAxLCB0aGlzLnNlbGVjdGVkVGlsZS5yb3cgKyAxKTtcbiAgICAgICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnKSB0aGlzLnNlbGVjdGVkVGlsZS5jb2wgPSBNYXRoLm1heCgwLCB0aGlzLnNlbGVjdGVkVGlsZS5jb2wgLSAxKTtcbiAgICAgICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JykgdGhpcy5zZWxlY3RlZFRpbGUuY29sID0gTWF0aC5taW4odGhpcy5sZXZlbC5jb2xzIC0gMSwgdGhpcy5zZWxlY3RlZFRpbGUuY29sICsgMSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoKGUua2V5ID09PSAnICcgfHwgZS5rZXkgPT09ICdFbnRlcicpICYmIHRoaXMuc2VsZWN0ZWRUaWxlKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydERyb25lKCk7XG4gICAgICAgIHRoaXMuaW50ZXJhY3RXaXRoVGlsZSh0aGlzLnNlbGVjdGVkVGlsZS5jb2wsIHRoaXMuc2VsZWN0ZWRUaWxlLnJvdywgZS5zaGlmdEtleSA/IC0xIDogMSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKGxldmVsSWR4ID0gMCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnREcm9uZSgpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudWkuc2V0U2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5sb2FkTGV2ZWwobGV2ZWxJZHgsIHRydWUpO1xuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChpbmRleDogbnVtYmVyLCBzaG93SW50cm86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTEVWRUxTLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgdGhpcy5sZXZlbEluZGV4ID0gY2xhbXBlZDtcbiAgICB0aGlzLmxldmVsID0gTEVWRUxTW2NsYW1wZWRdO1xuICAgIHRoaXMuZ3JpZCA9IGNyZWF0ZUdyaWRGcm9tTGV2ZWwodGhpcy5sZXZlbCk7XG4gICAgdGhpcy5tb3ZlcyA9IDA7XG4gICAgdGhpcy5zb2x2ZWQgPSBmYWxzZTtcbiAgICB0aGlzLnBlbmRpbmdTdW1tYXJ5ID0gZmFsc2U7XG4gICAgdGhpcy5zb2x2ZURlbGF5VGltZXIgPSAwO1xuICAgIHRoaXMuY29lcmNpb25UcmlnZ2VyZWQgPSBmYWxzZTtcbiAgICB0aGlzLnVuZG9TdGFjayA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRUaWxlID0gbnVsbDtcbiAgICB0aGlzLnVpLmhpZGVUb2FzdCgpO1xuXG4gICAgdGhpcy5yZW5kZXJlci5zZXRFeHBhbnNpb25MZXZlbCh0aGlzLmxldmVsSW5kZXgpO1xuICAgIHRoaXMuc2ltUmVzdWx0ID0gZXZhbHVhdGVDaXJjdWl0KHRoaXMuZ3JpZCk7XG4gICAgdGhpcy5hdWRpby5zZXRIYXJtb255KHRoaXMuc2ltUmVzdWx0LmNvbXBsZXRpb25SYXRpbyk7XG4gICAgdGhpcy5yZWZyZXNoSHVkKCk7XG5cbiAgICBpZiAoc2hvd0ludHJvKSB7XG4gICAgICB0aGlzLnVpLnNob3dJbnRyb0RpYWxvZ3VlKHRoaXMubGV2ZWwpO1xuICAgICAgaWYgKCF0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKHRoaXMubGV2ZWwuY29uY2VwdElkKSkge1xuICAgICAgICB0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLnB1c2godGhpcy5sZXZlbC5jb25jZXB0SWQpO1xuICAgICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlTGV2ZWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubGV2ZWxJbmRleCArIDEgPCBMRVZFTFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXggKyAxLCB0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sb2FkTGV2ZWwoMCwgdHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpbnRlcmFjdFdpdGhUaWxlKGNvbDogbnVtYmVyLCByb3c6IG51bWJlciwgZGVsdGE6IDEgfCAtMSk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHRpbGUgPSB0aGlzLmdyaWRbcm93XT8uW2NvbF07XG4gICAgaWYgKCF0aWxlKSByZXR1cm4gZmFsc2U7XG5cbiAgICBpZiAodGlsZS5raW5kID09PSAncGlwZScpIHtcbiAgICAgIGlmICh0aWxlLmNvZXJjaW9uQ2xhbXBlZCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDb2VyY2lvbkFsZXJ0KCk7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdDbGFtcGVkIGJ5IEV4dGVybmFsIENvZXJjaW9uISBSZXJvdXRlIGFyb3VuZCB0aGUgcmVkIGNpcmN1aXQgaW5zdGVhZC4nKTtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuICAgICAgaWYgKHRpbGUubG9ja2VkKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ0JvbHRlZCBicmFzcyBjb25kdWl0IFx1MjAxNCBmaXhlZCBwaHlzaWNhbCBsYXcuIFJvdXRlIGFyb3VuZCBvciB0aHJvdWdoIGl0IScpO1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICB9XG4gICAgICB0aGlzLnVuZG9TdGFjay5wdXNoKHsgY29sLCByb3csIGtpbmQ6ICdwaXBlJywgcHJldlJvdGF0aW9uOiB0aWxlLnJvdGF0aW9uIH0pO1xuICAgICAgdGlsZS5yb3RhdGlvbiA9ICh0aWxlLnJvdGF0aW9uICsgZGVsdGEgKyA0KSAlIDQ7XG4gICAgICB0aGlzLm1vdmVzKys7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHZWFyQ2xpY2soKTtcbiAgICAgIHRoaXMucmVuZGVyZXIuc3Bhd25TcGFya3MoY29sLCByb3csICcjZjJkNDkyJywgOCwgNzApO1xuICAgICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSBuYXZpZ2F0b3IudmlicmF0ZSgxMCk7XG4gICAgICB0aGlzLmFmdGVyUGxheWVyQWN0aW9uKCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAodGlsZS5raW5kID09PSAnZGVsaWJlcmF0aW9uJyAmJiB0aWxlLmRlbGliZXJhdGlvbikge1xuICAgICAgdGhpcy51bmRvU3RhY2sucHVzaCh7IGNvbCwgcm93LCBraW5kOiAnZGVsaWJlcmF0aW9uJywgcHJldk9wdGlvbjogdGlsZS5zZWxlY3RlZE9wdGlvbiB9KTtcbiAgICAgIHRpbGUuc2VsZWN0ZWRPcHRpb24gPSB0aWxlLnNlbGVjdGVkT3B0aW9uID09PSAwID8gMSA6IDA7XG4gICAgICB0aGlzLm1vdmVzKys7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHYXRlVG9nZ2xlKCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnNwYXduU3BhcmtzKGNvbCwgcm93LCAnIzY3ZThmOScsIDE0LCA5NSk7XG4gICAgICBpZiAobmF2aWdhdG9yLnZpYnJhdGUpIG5hdmlnYXRvci52aWJyYXRlKDE0KTtcbiAgICAgIHRoaXMuYWZ0ZXJQbGF5ZXJBY3Rpb24oKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgdW5kb01vdmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc29sdmVkIHx8IHRoaXMudW5kb1N0YWNrLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IGxhc3QgPSB0aGlzLnVuZG9TdGFjay5wb3AoKSE7XG4gICAgY29uc3QgdGlsZSA9IHRoaXMuZ3JpZFtsYXN0LnJvd10/LltsYXN0LmNvbF07XG4gICAgaWYgKCF0aWxlKSByZXR1cm47XG5cbiAgICBpZiAobGFzdC5raW5kID09PSAncGlwZScgJiYgbGFzdC5wcmV2Um90YXRpb24gIT09IHVuZGVmaW5lZCAmJiAhdGlsZS5jb2VyY2lvbkNsYW1wZWQpIHtcbiAgICAgIHRpbGUucm90YXRpb24gPSBsYXN0LnByZXZSb3RhdGlvbjtcbiAgICB9IGVsc2UgaWYgKGxhc3Qua2luZCA9PT0gJ2RlbGliZXJhdGlvbicgJiYgbGFzdC5wcmV2T3B0aW9uICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIHRpbGUuc2VsZWN0ZWRPcHRpb24gPSBsYXN0LnByZXZPcHRpb247XG4gICAgfVxuICAgIHRoaXMuc2ltUmVzdWx0ID0gZXZhbHVhdGVDaXJjdWl0KHRoaXMuZ3JpZCk7XG4gICAgdGhpcy5hdWRpby5zZXRIYXJtb255KHRoaXMuc2ltUmVzdWx0LmNvbXBsZXRpb25SYXRpbyk7XG4gICAgdGhpcy5yZWZyZXNoSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGFmdGVyUGxheWVyQWN0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IHByZXZQb3dlcmVkID0gdGhpcy5zaW1SZXN1bHQucG93ZXJlZENvdW50O1xuICAgIHRoaXMuc2ltUmVzdWx0ID0gZXZhbHVhdGVDaXJjdWl0KHRoaXMuZ3JpZCk7XG5cbiAgICAvLyBDaGVjayBkeW5hbWljIEV4dGVybmFsIENvZXJjaW9uIGV2ZW50IChMZXZlbCA0KVxuICAgIGlmICh0aGlzLmxldmVsLmNvZXJjaW9uRXZlbnQgJiYgIXRoaXMuY29lcmNpb25UcmlnZ2VyZWQpIHtcbiAgICAgIGNvbnN0IGV2ID0gdGhpcy5sZXZlbC5jb2VyY2lvbkV2ZW50O1xuICAgICAgY29uc3QgdGlsZVRyaWdnZXJQb3dlcmVkID1cbiAgICAgICAgZXYudHJpZ2dlck9uVGlsZVBvd2VyZWQgJiZcbiAgICAgICAgdGhpcy5ncmlkW2V2LnRyaWdnZXJPblRpbGVQb3dlcmVkLnJvd10/Lltldi50cmlnZ2VyT25UaWxlUG93ZXJlZC5jb2xdPy5wb3dlcmVkO1xuXG4gICAgICBpZiAodGhpcy5tb3ZlcyA+PSBldi50cmlnZ2VyQWZ0ZXJNb3ZlcyB8fCB0aWxlVHJpZ2dlclBvd2VyZWQpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyQ29lcmNpb25FdmVudCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNpbVJlc3VsdC5wb3dlcmVkQ291bnQgPiBwcmV2UG93ZXJlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q29ubmVjdENoaW1lKHRoaXMuc2ltUmVzdWx0LnBvd2VyZWRDb3VudCk7XG4gICAgfVxuICAgIHRoaXMuYXVkaW8uc2V0SGFybW9ueSh0aGlzLnNpbVJlc3VsdC5jb21wbGV0aW9uUmF0aW8pO1xuXG4gICAgaWYgKHRoaXMuc2ltUmVzdWx0LmNvZXJjaW9uQ29udGFtaW5hdGVkR29hbCkge1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ1JlZCBDb2VyY2lvbiBpcyBsZWFraW5nIGludG8geW91ciBjaXJjdWl0ISBEaXNjb25uZWN0IHRoZSBjb2VyY2VkIGxpbmsgdG8ga2VlcCB5b3VyIGNob2ljZSBmcmVlLicpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zaW1SZXN1bHQubm9uR29hbFRyaWdnZXJlZD8ub3V0Y29tZT8uZmVlZGJhY2tUZXh0KSB7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdCh0aGlzLnNpbVJlc3VsdC5ub25Hb2FsVHJpZ2dlcmVkLm91dGNvbWUuZmVlZGJhY2tUZXh0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51aS5oaWRlVG9hc3QoKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zaW1SZXN1bHQuZ29hbFNhdGlzZmllZCAmJiAhdGhpcy5zb2x2ZWQpIHtcbiAgICAgIHRoaXMuc29sdmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMucGVuZGluZ1N1bW1hcnkgPSB0cnVlO1xuICAgICAgdGhpcy5zb2x2ZURlbGF5VGltZXIgPSAwLjY1O1xuICAgICAgdGhpcy5zY29yZSArPSBNYXRoLm1heCgxMDAsIDMwMCAtIHRoaXMubW92ZXMgKiAxMCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlMZXZlbENvbXBsZXRlKCk7XG4gICAgICB0aGlzLmF1ZGlvLnNldEhhcm1vbnkoMS4wKTtcbiAgICAgIHRoaXMucmVuZGVyZXIudHJpZ2dlclNvbHZlRmxhc2goKTtcblxuICAgICAgLy8gQ2VsZWJyYXRlIG9uIGdvYWwgdGlsZVxuICAgICAgZm9yIChjb25zdCByb3cgb2YgdGhpcy5ncmlkKSB7XG4gICAgICAgIGZvciAoY29uc3QgdCBvZiByb3cpIHtcbiAgICAgICAgICBpZiAodC5raW5kID09PSAnb3V0Y29tZScgJiYgdC5vdXRjb21lPy5pc0dvYWwpIHtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyZXIuc3Bhd25TcGFya3ModC5jb2wsIHQucm93LCAnIzRhZGU4MCcsIDI4LCAxNTUpO1xuICAgICAgICAgICAgdGhpcy5yZW5kZXJlci5zcGF3blNwYXJrcyh0LmNvbCwgdC5yb3csICcjZmZlNjgwJywgMjIsIDEyMCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSBwcm9ncmVzc2lvbiBzYXZlXG4gICAgICBpZiAoIXRoaXMuc2F2ZS5jb21wbGV0ZWRMZXZlbHMuaW5jbHVkZXModGhpcy5sZXZlbEluZGV4KSkge1xuICAgICAgICB0aGlzLnNhdmUuY29tcGxldGVkTGV2ZWxzLnB1c2godGhpcy5sZXZlbEluZGV4KTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmxldmVsSW5kZXggKyAxID4gdGhpcy5zYXZlLmhpZ2hlc3RVbmxvY2tlZCAmJiB0aGlzLmxldmVsSW5kZXggKyAxIDwgTEVWRUxTLmxlbmd0aCkge1xuICAgICAgICB0aGlzLnNhdmUuaGlnaGVzdFVubG9ja2VkID0gdGhpcy5sZXZlbEluZGV4ICsgMTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHByZXZCZXN0ID0gdGhpcy5zYXZlLmJlc3RNb3Zlc1t0aGlzLmxldmVsLmlkXTtcbiAgICAgIGlmICghcHJldkJlc3QgfHwgdGhpcy5tb3ZlcyA8IHByZXZCZXN0KSB7XG4gICAgICAgIHRoaXMuc2F2ZS5iZXN0TW92ZXNbdGhpcy5sZXZlbC5pZF0gPSB0aGlzLm1vdmVzO1xuICAgICAgfVxuICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIH1cblxuICAgIHRoaXMucmVmcmVzaEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyQ29lcmNpb25FdmVudCgpOiB2b2lkIHtcbiAgICBjb25zdCBldiA9IHRoaXMubGV2ZWwuY29lcmNpb25FdmVudDtcbiAgICBpZiAoIWV2KSByZXR1cm47XG4gICAgdGhpcy5jb2VyY2lvblRyaWdnZXJlZCA9IHRydWU7XG5cbiAgICBjb25zdCBub2RlID0gdGhpcy5ncmlkW2V2LmFjdGl2YXRlTm9kZS5yb3ddPy5bZXYuYWN0aXZhdGVOb2RlLmNvbF07XG4gICAgaWYgKG5vZGUpIHtcbiAgICAgIG5vZGUuY29lcmNpb25BY3RpdmUgPSB0cnVlO1xuICAgICAgdGhpcy5yZW5kZXJlci5zcGF3blNwYXJrcyhub2RlLmNvbCwgbm9kZS5yb3csIFNJR05BTF9DT0xPUlMuY29lcmNpb24uaGV4LCAyNCwgMTQwKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGNsYW1wIG9mIGV2LmNsYW1wVGlsZXMpIHtcbiAgICAgIGNvbnN0IHQgPSB0aGlzLmdyaWRbY2xhbXAucm93XT8uW2NsYW1wLmNvbF07XG4gICAgICBpZiAodCkge1xuICAgICAgICB0LmNvZXJjaW9uQ2xhbXBlZCA9IHRydWU7XG4gICAgICAgIHQubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgaWYgKGNsYW1wLmZvcmNlUm90ICE9PSB1bmRlZmluZWQpIHQucm90YXRpb24gPSBjbGFtcC5mb3JjZVJvdDtcbiAgICAgICAgdGhpcy5yZW5kZXJlci5zcGF3blNwYXJrcyh0LmNvbCwgdC5yb3csIFNJR05BTF9DT0xPUlMuY29lcmNpb24uaGV4LCAxNiwgMTEwKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnNpbVJlc3VsdCA9IGV2YWx1YXRlQ2lyY3VpdCh0aGlzLmdyaWQpO1xuICAgIHRoaXMucmVuZGVyZXIudHJpZ2dlckNvZXJjaW9uRmxhc2goKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDb2VyY2lvbkFsZXJ0KCk7XG4gICAgdGhpcy51aS5zaG93Q29lcmNpb25BbGVydChldi5hbGVydFRpdGxlLCBldi5hbGVydEJvZHksIGV2LmNvbmNlcHRJZCk7XG4gIH1cblxuICBwcml2YXRlIGdldEFjdGl2ZVR1dG9yaWFsU3RlcCgpOiBudW1iZXIgfCBudWxsIHtcbiAgICBpZiAoIXRoaXMubGV2ZWwuaXNUdXRvcmlhbCB8fCB0aGlzLnNvbHZlZCkgcmV0dXJuIG51bGw7XG4gICAgLy8gSGlnaGxpZ2h0IHRoZSBmaXJzdCB1bnBvd2VyZWQgb3IgbWlzYWxpZ25lZCB0dXRvcmlhbCBwaXBlIGluIHNlcXVlbmNlXG4gICAgY29uc3QgdGFyZ2V0cyA9IFtcbiAgICAgIHsgY29sOiAxLCByb3c6IDAsIHdhbnRSb3Q6IDIsIHN0ZXA6IDEgfSxcbiAgICAgIHsgY29sOiAxLCByb3c6IDIsIHdhbnRSb3Q6IDMsIHN0ZXA6IDIgfSxcbiAgICAgIHsgY29sOiAxLCByb3c6IDEsIHdhbnRSb3Q6IDEsIHN0ZXA6IDMgfSxcbiAgICAgIHsgY29sOiAyLCByb3c6IDEsIHdhbnRSb3Q6IDAsIHN0ZXA6IDQgfSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiB0YXJnZXRzKSB7XG4gICAgICBjb25zdCB0aWxlID0gdGhpcy5ncmlkW2l0ZW0ucm93XT8uW2l0ZW0uY29sXTtcbiAgICAgIGlmICghdGlsZSkgY29udGludWU7XG4gICAgICBjb25zdCBpc0FsaWduZWQgPVxuICAgICAgICB0aWxlLnNoYXBlID09PSAnc3RyYWlnaHQnXG4gICAgICAgICAgPyB0aWxlLnJvdGF0aW9uICUgMiA9PT0gaXRlbS53YW50Um90ICUgMlxuICAgICAgICAgIDogdGlsZS5yb3RhdGlvbiA9PT0gaXRlbS53YW50Um90O1xuICAgICAgaWYgKCFpc0FsaWduZWQpIHJldHVybiBpdGVtLnN0ZXA7XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoSHVkKCk6IHZvaWQge1xuICAgIGxldCBjdXN0b21PYmplY3RpdmU6IHN0cmluZyB8IHVuZGVmaW5lZDtcbiAgICBpZiAodGhpcy5sZXZlbC5pc1R1dG9yaWFsICYmICF0aGlzLnNvbHZlZCkge1xuICAgICAgY29uc3Qgc3RlcCA9IHRoaXMuZ2V0QWN0aXZlVHV0b3JpYWxTdGVwKCk7XG4gICAgICBpZiAoc3RlcCA9PT0gMSkge1xuICAgICAgICBjdXN0b21PYmplY3RpdmUgPSAnU3RlcCAxOiBUYXAgdGhlIGdsb3dpbmcgZWxib3cgcGlwZSBuZXh0IHRvIEdlbmV0aWNzIHVudGlsIGFtYmVyIGVuZXJneSBmbG93cyBkb3dud2FyZC4nO1xuICAgICAgfSBlbHNlIGlmIChzdGVwID09PSAyKSB7XG4gICAgICAgIGN1c3RvbU9iamVjdGl2ZSA9ICdTdGVwIDI6IE5vdyB0YXAgdGhlIGdsb3dpbmcgZWxib3cgcGlwZSBuZXh0IHRvIEVudmlyb25tZW50IHRvIHJvdXRlIGN5YW4gZW5lcmd5IHVwd2FyZC4nO1xuICAgICAgfSBlbHNlIGlmIChzdGVwID09PSAzKSB7XG4gICAgICAgIGN1c3RvbU9iamVjdGl2ZSA9ICdTdGVwIDM6IFJvdGF0ZSB0aGUgY2VudGVyIFQtanVuY3Rpb24gc28gYm90aCBhbWJlciAmIGN5YW4gc3RyZWFtcyBtZXJnZSBhbmQgZmxvdyByaWdodC4nO1xuICAgICAgfSBlbHNlIGlmIChzdGVwID09PSA0KSB7XG4gICAgICAgIGN1c3RvbU9iamVjdGl2ZSA9ICdTdGVwIDQ6IFJvdGF0ZSB0aGUgc3RyYWlnaHQgcGlwZSB0byBjb21wbGV0ZSB0aGUgZG9taW5vIGNoYWluIGludG8gUHJlZGljdGFibGUgUmVzdWx0ISc7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMudWkudXBkYXRlSHVkKHRoaXMubGV2ZWwsIHRoaXMudW5kb1N0YWNrLmxlbmd0aCA+IDAgJiYgIXRoaXMuc29sdmVkLCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSwgY3VzdG9tT2JqZWN0aXZlKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlTXV0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB0aGlzLnJlZnJlc2hIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgb25Nb2RhbENsb3NlZCgpOiB2b2lkIHtcbiAgICB0aGlzLnJlZnJlc2hIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVEdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIGR0KSk7XG4gICAgdGhpcy5yZW5kZXJlci5zdGVwKHNhZmVEdCwgdGhpcy5ncmlkKTtcblxuICAgIGlmICh0aGlzLnBlbmRpbmdTdW1tYXJ5KSB7XG4gICAgICB0aGlzLnNvbHZlRGVsYXlUaW1lciAtPSBzYWZlRHQ7XG4gICAgICBpZiAodGhpcy5zb2x2ZURlbGF5VGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnBlbmRpbmdTdW1tYXJ5ID0gZmFsc2U7XG4gICAgICAgIHRoaXMudWkuc2hvd0xldmVsU3VtbWFyeSh0aGlzLmxldmVsLCB0aGlzLm1vdmVzLCB0aGlzLmxldmVsSW5kZXggPT09IExFVkVMUy5sZW5ndGggLSAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IChub3cgLSB0aGlzLmxhc3RSYWZUaW1lKSAvIDEwMDA7XG4gICAgdGhpcy5sYXN0UmFmVGltZSA9IG5vdztcblxuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKFxuICAgICAgdGhpcy5sZXZlbCxcbiAgICAgIHRoaXMuZ3JpZCxcbiAgICAgIHRoaXMuc2ltUmVzdWx0LFxuICAgICAgdGhpcy5ob3ZlclRpbGUsXG4gICAgICB0aGlzLnNlbGVjdGVkVGlsZSxcbiAgICAgIHRoaXMuZ2V0QWN0aXZlVHV0b3JpYWxTdGVwKCksXG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyxcbiAgICApO1xuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBnZXQgc3RhdGUoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogc2VsZi5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IHNlbGYuc2NvcmUsXG4gICAgICAgICAgbGl2ZXM6IDEsXG4gICAgICAgICAgcGxheWVyOiBzZWxmLnNlbGVjdGVkVGlsZSA/PyB7IGNvbDogMCwgcm93OiAwIH0sXG4gICAgICAgICAgbGV2ZWxJbmRleDogc2VsZi5sZXZlbEluZGV4LFxuICAgICAgICAgIGxldmVsSWQ6IHNlbGYubGV2ZWwuaWQsXG4gICAgICAgICAgbW92ZXM6IHNlbGYubW92ZXMsXG4gICAgICAgICAgc29sdmVkOiBzZWxmLnNvbHZlZCxcbiAgICAgICAgICBjb2VyY2lvblRyaWdnZXJlZDogc2VsZi5jb2VyY2lvblRyaWdnZXJlZCxcbiAgICAgICAgICBtb2RhbE9wZW46IHNlbGYudWkuaXNNb2RhbE9wZW4oKSxcbiAgICAgICAgICBjb21wbGV0aW9uUmF0aW86IE51bWJlcihzZWxmLnNpbVJlc3VsdC5jb21wbGV0aW9uUmF0aW8udG9GaXhlZCgzKSksXG4gICAgICAgICAgbXV0ZWQ6IHNlbGYuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgICB9O1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXBTaW11bGF0aW9uKDEgLyA2MCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5yZW5kZXJlci5yZW5kZXIoXG4gICAgICAgICAgc2VsZi5sZXZlbCxcbiAgICAgICAgICBzZWxmLmdyaWQsXG4gICAgICAgICAgc2VsZi5zaW1SZXN1bHQsXG4gICAgICAgICAgc2VsZi5ob3ZlclRpbGUsXG4gICAgICAgICAgc2VsZi5zZWxlY3RlZFRpbGUsXG4gICAgICAgICAgc2VsZi5nZXRBY3RpdmVUdXRvcmlhbFN0ZXAoKSxcbiAgICAgICAgICBzZWxmLnNjcmVlbiA9PT0gJ3RpdGxlJyxcbiAgICAgICAgKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydCgpIHtcbiAgICAgICAgc2VsZi5zdGFydEdhbWUoMCk7XG4gICAgICB9LFxuICAgICAgbG9hZExldmVsKGlkeDogbnVtYmVyKSB7XG4gICAgICAgIGlmIChzZWxmLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICAgIHNlbGYuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICAgIHNlbGYudWkuc2V0U2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5sb2FkTGV2ZWwoaWR4LCBmYWxzZSk7XG4gICAgICB9LFxuICAgICAgZGlzbWlzc01vZGFsKCkge1xuICAgICAgICBzZWxmLnVpLmNsb3NlTW9kYWwoKTtcbiAgICAgIH0sXG4gICAgICByb3RhdGVUaWxlKGNvbDogbnVtYmVyLCByb3c6IG51bWJlciwgZGVsdGE6IDEgfCAtMSA9IDEpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuaW50ZXJhY3RXaXRoVGlsZShjb2wsIHJvdywgZGVsdGEpO1xuICAgICAgfSxcbiAgICAgIHRvZ2dsZUdhdGUoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmludGVyYWN0V2l0aFRpbGUoY29sLCByb3csIDEpO1xuICAgICAgfSxcbiAgICAgIHJlc2V0TGV2ZWwoKSB7XG4gICAgICAgIHNlbGYubG9hZExldmVsKHNlbGYubGV2ZWxJbmRleCwgZmFsc2UpO1xuICAgICAgfSxcbiAgICB9O1xuICAgIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuICB9XG59XG5cbm5ldyBDbG9ja3dvcmtBZ2VuY3lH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
