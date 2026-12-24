(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../home/sandbox/node_modules/eventemitter3/index.js
  var require_eventemitter3 = __commonJS({
    "../home/sandbox/node_modules/eventemitter3/index.js"(exports, module) {
      "use strict";
      var has = Object.prototype.hasOwnProperty;
      var prefix = "~";
      function Events() {
      }
      if (Object.create) {
        Events.prototype = /* @__PURE__ */ Object.create(null);
        if (!new Events().__proto__) prefix = false;
      }
      function EE(fn, context, once) {
        this.fn = fn;
        this.context = context;
        this.once = once || false;
      }
      function addListener(emitter, event, fn, context, once) {
        if (typeof fn !== "function") {
          throw new TypeError("The listener must be a function");
        }
        var listener = new EE(fn, context || emitter, once), evt = prefix ? prefix + event : event;
        if (!emitter._events[evt]) emitter._events[evt] = listener, emitter._eventsCount++;
        else if (!emitter._events[evt].fn) emitter._events[evt].push(listener);
        else emitter._events[evt] = [emitter._events[evt], listener];
        return emitter;
      }
      function clearEvent(emitter, evt) {
        if (--emitter._eventsCount === 0) emitter._events = new Events();
        else delete emitter._events[evt];
      }
      function EventEmitter2() {
        this._events = new Events();
        this._eventsCount = 0;
      }
      EventEmitter2.prototype.eventNames = function eventNames() {
        var names = [], events, name;
        if (this._eventsCount === 0) return names;
        for (name in events = this._events) {
          if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
        }
        if (Object.getOwnPropertySymbols) {
          return names.concat(Object.getOwnPropertySymbols(events));
        }
        return names;
      };
      EventEmitter2.prototype.listeners = function listeners(event) {
        var evt = prefix ? prefix + event : event, handlers = this._events[evt];
        if (!handlers) return [];
        if (handlers.fn) return [handlers.fn];
        for (var i = 0, l = handlers.length, ee = new Array(l); i < l; i++) {
          ee[i] = handlers[i].fn;
        }
        return ee;
      };
      EventEmitter2.prototype.listenerCount = function listenerCount(event) {
        var evt = prefix ? prefix + event : event, listeners = this._events[evt];
        if (!listeners) return 0;
        if (listeners.fn) return 1;
        return listeners.length;
      };
      EventEmitter2.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return false;
        var listeners = this._events[evt], len = arguments.length, args, i;
        if (listeners.fn) {
          if (listeners.once) this.removeListener(event, listeners.fn, void 0, true);
          switch (len) {
            case 1:
              return listeners.fn.call(listeners.context), true;
            case 2:
              return listeners.fn.call(listeners.context, a1), true;
            case 3:
              return listeners.fn.call(listeners.context, a1, a2), true;
            case 4:
              return listeners.fn.call(listeners.context, a1, a2, a3), true;
            case 5:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
            case 6:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
          }
          for (i = 1, args = new Array(len - 1); i < len; i++) {
            args[i - 1] = arguments[i];
          }
          listeners.fn.apply(listeners.context, args);
        } else {
          var length = listeners.length, j;
          for (i = 0; i < length; i++) {
            if (listeners[i].once) this.removeListener(event, listeners[i].fn, void 0, true);
            switch (len) {
              case 1:
                listeners[i].fn.call(listeners[i].context);
                break;
              case 2:
                listeners[i].fn.call(listeners[i].context, a1);
                break;
              case 3:
                listeners[i].fn.call(listeners[i].context, a1, a2);
                break;
              case 4:
                listeners[i].fn.call(listeners[i].context, a1, a2, a3);
                break;
              default:
                if (!args) for (j = 1, args = new Array(len - 1); j < len; j++) {
                  args[j - 1] = arguments[j];
                }
                listeners[i].fn.apply(listeners[i].context, args);
            }
          }
        }
        return true;
      };
      EventEmitter2.prototype.on = function on(event, fn, context) {
        return addListener(this, event, fn, context, false);
      };
      EventEmitter2.prototype.once = function once(event, fn, context) {
        return addListener(this, event, fn, context, true);
      };
      EventEmitter2.prototype.removeListener = function removeListener(event, fn, context, once) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return this;
        if (!fn) {
          clearEvent(this, evt);
          return this;
        }
        var listeners = this._events[evt];
        if (listeners.fn) {
          if (listeners.fn === fn && (!once || listeners.once) && (!context || listeners.context === context)) {
            clearEvent(this, evt);
          }
        } else {
          for (var i = 0, events = [], length = listeners.length; i < length; i++) {
            if (listeners[i].fn !== fn || once && !listeners[i].once || context && listeners[i].context !== context) {
              events.push(listeners[i]);
            }
          }
          if (events.length) this._events[evt] = events.length === 1 ? events[0] : events;
          else clearEvent(this, evt);
        }
        return this;
      };
      EventEmitter2.prototype.removeAllListeners = function removeAllListeners(event) {
        var evt;
        if (event) {
          evt = prefix ? prefix + event : event;
          if (this._events[evt]) clearEvent(this, evt);
        } else {
          this._events = new Events();
          this._eventsCount = 0;
        }
        return this;
      };
      EventEmitter2.prototype.off = EventEmitter2.prototype.removeListener;
      EventEmitter2.prototype.addListener = EventEmitter2.prototype.on;
      EventEmitter2.prefixed = prefix;
      EventEmitter2.EventEmitter = EventEmitter2;
      if ("undefined" !== typeof module) {
        module.exports = EventEmitter2;
      }
    }
  });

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
    loaded = false;
    unlocked = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muteStorageKey: "press_room_despinner_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/newsroom_bgm.mp3",
        highlight: "assets/audio/sfx_highlight.wav",
        lensOpen: "assets/audio/sfx_lens_open.wav",
        correct: "assets/audio/sfx_correct.wav",
        wrong: "assets/audio/sfx_wrong.wav",
        stamp: "assets/audio/sfx_stamp.wav",
        paper: "assets/audio/sfx_paper.wav",
        tick: "assets/audio/sfx_tick.wav",
        fanfare: "assets/audio/sfx_fanfare.wav"
      });
    }
    unlockAndPlayBgm() {
      if (!this.unlocked) {
        this.unlocked = true;
        void this.audio.unlock();
        void this.preload().then(() => {
          this.audio.playBgm("bgm", { loop: true, volume: 0.26, fadeMs: 600 });
        });
      } else {
        this.audio.playBgm("bgm", { loop: true, volume: 0.26, fadeMs: 300 });
      }
    }
    play(key, opts) {
      if (!this.unlocked) {
        this.unlocked = true;
        void this.audio.unlock();
      }
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.75,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/scene.ts
  var DeskScene = class {
    canvas;
    ctx;
    bgImg;
    bgReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    shakeTime = 0;
    shakeStrength = 0;
    lensGlow = 0;
    lensTargetX = 0.5;
    lensTargetY = 0.5;
    urgentMode = false;
    motes = [];
    particles = [];
    rings = [];
    onResizeBound;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D canvas context");
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgReady = true;
      };
      this.bgImg.src = "assets/backgrounds/desk_bg.png";
      for (let i = 0; i < 28; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 8e-3,
          vy: -4e-3 - Math.random() * 7e-3,
          r: 1.2 + Math.random() * 2.2,
          alpha: 0.14 + Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.onResizeBound = () => this.resize();
      window.addEventListener("resize", this.onResizeBound);
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    setLensActive(active, normX = 0.5, normY = 0.45) {
      this.lensGlow = active ? 1 : 0;
      this.lensTargetX = normX;
      this.lensTargetY = normY;
    }
    setUrgent(urgent) {
      this.urgentMode = urgent;
    }
    triggerDecodeSpark(clientX, clientY) {
      const x = clientX ?? this.width * 0.42;
      const y = clientY ?? this.height * 0.48;
      const colors = ["#2dd4bf", "#38bdf8", "#fbbf24", "#fef3c7"];
      for (let i = 0; i < 18; i++) {
        const ang = Math.PI * 2 * i / 18 + (Math.random() - 0.5) * 0.35;
        const spd = 70 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          size: 3 + Math.random() * 4,
          color: colors[i % colors.length],
          alpha: 1,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.3,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 8
        });
      }
      this.rings.push({
        x,
        y,
        radius: 12,
        maxRadius: 110,
        color: "#2dd4bf",
        alpha: 0.75,
        lineWidth: 3.5
      });
    }
    triggerStampSlam(clientX, clientY) {
      const x = clientX ?? this.width * 0.45;
      const y = clientY ?? this.height * 0.52;
      this.shakeTime = 0.38;
      this.shakeStrength = 10;
      const colors = ["#dc2626", "#b91c1c", "#ef4444", "#991b1b", "#fbbf24"];
      for (let i = 0; i < 36; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 260;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          size: 4 + Math.random() * 7,
          color: colors[i % colors.length],
          alpha: 1,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.4,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 10
        });
      }
      this.rings.push({
        x,
        y,
        radius: 20,
        maxRadius: 210,
        color: "#dc2626",
        alpha: 0.85,
        lineWidth: 6
      });
    }
    triggerWrongShake() {
      this.shakeTime = 0.22;
      this.shakeStrength = 5;
    }
    update(dt) {
      this.time += dt;
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }
      for (const m of this.motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -0.02) {
          m.y = 1.02;
          m.x = Math.random();
        }
        if (m.x < -0.02) m.x = 1.02;
        if (m.x > 1.02) m.x = -0.02;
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
        p.vy += 260 * dt;
        p.vx *= 0.96;
        p.rot += p.vrot * dt;
        p.alpha = 1 - p.life / p.maxLife;
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 8);
        r.alpha -= dt * 1.65;
        if (r.alpha <= 0) {
          this.rings.splice(i, 1);
        }
      }
    }
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      let ox = 0;
      let oy = 0;
      if (this.shakeTime > 0) {
        const mag = this.shakeStrength * (this.shakeTime / 0.38);
        ox = (Math.random() - 0.5) * mag * 2;
        oy = (Math.random() - 0.5) * mag * 2;
        ctx.translate(ox, oy);
      }
      const woodGrad = ctx.createRadialGradient(
        this.width * 0.78,
        this.height * 0.14,
        30,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.9
      );
      woodGrad.addColorStop(0, "#5a3822");
      woodGrad.addColorStop(0.45, "#3b2214");
      woodGrad.addColorStop(1, "#1d1009");
      ctx.fillStyle = woodGrad;
      ctx.fillRect(-16, -16, this.width + 32, this.height + 32);
      if (this.bgReady && this.bgImg.naturalWidth > 0) {
        const imgW = this.bgImg.naturalWidth;
        const imgH = this.bgImg.naturalHeight;
        const scale = Math.max(
          (this.width + 24) / imgW,
          (this.height + 24) / imgH
        );
        const drawW = imgW * scale;
        const drawH = imgH * scale;
        const dx = (this.width - drawW) * 0.5;
        const dy = (this.height - drawH) * 0.5;
        ctx.drawImage(this.bgImg, dx, dy, drawW, drawH);
      }
      const lampPulse = 0.22 + Math.sin(this.time * 1.6) * 0.04;
      const lampGrad = ctx.createRadialGradient(
        this.width * 0.86,
        this.height * 0.12,
        10,
        this.width * 0.82,
        this.height * 0.2,
        Math.max(this.width, this.height) * 0.62
      );
      lampGrad.addColorStop(0, `rgba(255, 224, 130, ${lampPulse})`);
      lampGrad.addColorStop(0.45, `rgba(45, 168, 120, ${lampPulse * 0.35})`);
      lampGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = lampGrad;
      ctx.fillRect(0, 0, this.width, this.height);
      const vig = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        Math.min(this.width, this.height) * 0.28,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.78
      );
      vig.addColorStop(0, "rgba(15, 9, 5, 0.12)");
      vig.addColorStop(1, "rgba(10, 6, 3, 0.56)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.urgentMode) {
        const urgAlpha = 0.08 + Math.abs(Math.sin(this.time * 5)) * 0.14;
        ctx.strokeStyle = `rgba(239, 68, 68, ${urgAlpha})`;
        ctx.lineWidth = 18;
        ctx.strokeRect(0, 0, this.width, this.height);
      }
      if (this.lensGlow > 0.01) {
        const lx = this.width * this.lensTargetX;
        const ly = this.height * this.lensTargetY;
        const r = 130 + Math.sin(this.time * 4) * 14;
        const g = ctx.createRadialGradient(lx, ly, 12, lx, ly, r);
        g.addColorStop(0, "rgba(45, 212, 191, 0.20)");
        g.addColorStop(1, "rgba(45, 212, 191, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const m of this.motes) {
        const twinkle = 0.65 + 0.35 * Math.sin(this.time * 2 + m.phase);
        ctx.fillStyle = `rgba(255, 232, 175, ${m.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const r of this.rings) {
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.lineWidth = r.lineWidth;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const p of this.particles) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
        ctx.restore();
      }
      ctx.restore();
    }
    dispose() {
      window.removeEventListener("resize", this.onResizeBound);
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/cases.ts
  var CONCEPTS = {
    euphemism: {
      id: "euphemism",
      title: "Euphemism",
      tag: "PR SPIN TOOL",
      plainDefinition: "A polite, soft, or fancy-sounding phrase used to disguise harsh, unpopular, or embarrassing news.",
      exampleSpin: '"Strategic workforce rightsizing"',
      exampleFact: '"Laying off 180 employees"',
      whyItMatters: "Translating euphemisms into everyday words helps readers understand what actually happened."
    },
    hard_metric: {
      id: "hard_metric",
      title: "Hard Metric vs. Vague Spin",
      tag: "FACT-CHECKING",
      plainDefinition: "A Hard Metric is a specific number, date, or verifiable fact you can check. Vague Spin uses upbeat buzzwords with no proof.",
      exampleSpin: '"World-class innovation momentum"',
      exampleFact: '"Operating costs rose 14% since March"',
      whyItMatters: "Fair reporting leads with checkable facts and leaves empty slogans on the cutting-room floor."
    },
    passive_voice: {
      id: "passive_voice",
      title: "Passive Voice (Hiding Who Acted)",
      tag: "LANGUAGE TRICK",
      plainDefinition: 'Writing a sentence so the action happens "by itself" without naming the person or organization responsible.',
      exampleSpin: '"Service delays were experienced by commuters"',
      exampleFact: '"MetroLoop delayed 42% of morning trains"',
      whyItMatters: 'Asking "Who did this?" reveals accountability that PR writers often try to blur.'
    },
    shrinkflation: {
      id: "shrinkflation",
      title: "Shrinkflation Framing",
      tag: "CONSUMER LITERACY",
      plainDefinition: 'Making a product package smaller while keeping the price the same\u2014then calling it a "handy new size" in a press release.',
      exampleSpin: '"Streamlined pocket-friendly portion harmony"',
      exampleFact: '"25% fewer chips for the same $4.50 price"',
      whyItMatters: "Checking unit weight and price reveals hidden cost increases that catchy packaging hides."
    },
    source_check: {
      id: "source_check",
      title: "Cross-Checking Primary Sources",
      tag: "NEWSROOM TOOL",
      plainDefinition: "Comparing a press release against independent records\u2014like nutrition labels, public filings, or budget tables.",
      exampleSpin: '"Minor adjustment to package specs"',
      exampleFact: "Label Archive: Net weight dropped from 12 oz to 9 oz",
      whyItMatters: "A press release is only one side of the story. Real copy editors verify claims against primary documents."
    },
    greenwashing: {
      id: "greenwashing",
      title: "Greenwashing",
      tag: "PR SPIN TOOL",
      plainDefinition: "Using nature words and eco-friendly imagery to make a company look greener than its actual environmental record.",
      exampleSpin: '"Nature-inspired carbon harmony initiative"',
      exampleFact: '"Only 6% of power came from solar; coal rose 9%"',
      whyItMatters: "Look past green buzzwords and check measurable percentages and official emissions reports."
    },
    cherry_picking: {
      id: "cherry_picking",
      title: "Cherry-Picking & Framing",
      tag: "DATA LITERACY",
      plainDefinition: "Spotlighting one small positive number while hiding a much larger cut or negative impact in the fine print.",
      exampleSpin: '"100% increase in digital tablet licenses!"',
      exampleFact: '"Cut $420,000 from school libraries and art classes"',
      whyItMatters: "Percentages without totals can mislead readers. Always compare the full budget side by side."
    }
  };
  var CASES = [
    {
      id: "case-1-cloudsprout",
      caseNumber: 1,
      beat: "TECH STARTUP",
      company: "CloudSprout Technologies",
      companyTagline: "PRESS OFFICE \u2022 SILICON HARBOR",
      releaseDate: "OCT 14 \u2022 FOR IMMEDIATE RELEASE",
      prHeadline: "CloudSprout Unveils Agile Future-Ready Restructuring",
      plainHeadline: "CloudSprout Lays Off 180 Staff and Cancels Free App Tier",
      deadlineSeconds: 180,
      isTutorial: true,
      introConcepts: ["euphemism"],
      vanceIntro: "Welcome to the copy desk, rookie! CloudSprout just sent over a shiny press release. Tap the first glowing phrase to fire up the De-Spinner Lens.",
      vanceMidHint: "Nice translation! Now finish decoding the glowing spin phrases, then sort the claims on your Clipboard into Hard Metrics vs. Vague Spin.",
      vanceReady: "Sharp copy! Every euphemism is decoded and your facts are sorted. Slam that red APPROVED stamp to send it to print!",
      paragraphs: [
        [
          {
            type: "text",
            text: "To accelerate our next chapter of synergy, CloudSprout is launching a "
          },
          { type: "spin", spinId: "c1-s1" },
          {
            type: "text",
            text: " affecting 180 full-time employees across engineering and customer support effective Friday."
          }
        ],
        [
          {
            type: "text",
            text: "In addition, our beloved Starter App will undergo a "
          },
          { type: "spin", spinId: "c1-s2" },
          {
            type: "text",
            text: " on November 1, moving all 45,000 student users onto the $12/month Pro Plan. Leadership remains committed to "
          },
          { type: "spin", spinId: "c1-s3" },
          {
            type: "text",
            text: " as quarterly operating costs climbed 14% this year."
          }
        ]
      ],
      spinPhrases: [
        {
          id: "c1-s1",
          original: "strategic workforce rightsizing",
          plainTruth: "laying off 180 workers",
          conceptId: "euphemism",
          choices: [
            {
              id: "a",
              text: "laying off 180 workers",
              isCorrect: true,
              feedback: 'Spot on! "Workforce rightsizing" is classic corporate spin for layoffs.'
            },
            {
              id: "b",
              text: "rebalancing team synergy for growth",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "Careful\u2014that is still vague PR spin! Pick the plain-English reality."
            },
            {
              id: "c",
              text: "shutting down the entire company forever",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Too far! Good reporting is accurate and fair\u2014they are cutting 180 jobs, not closing completely."
            }
          ]
        },
        {
          id: "c1-s2",
          original: "planned legacy sunsetting",
          plainTruth: "canceling the free app",
          choices: [
            {
              id: "a",
              text: "upgrading the app with sunset themes",
              isCorrect: false,
              trapType: "still_spin",
              feedback: '"Sunsetting" has nothing to do with visual themes\u2014it means shutting a product down.'
            },
            {
              id: "b",
              text: "canceling the free app",
              isCorrect: true,
              feedback: 'Bingo! "Legacy sunsetting" means discontinuing a product or service.'
            },
            {
              id: "c",
              text: "banning students from using computers",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Stick strictly to what the facts support\u2014they are ending the free plan, not banning computers."
            }
          ]
        },
        {
          id: "c1-s3",
          original: "unlocking stakeholder value",
          plainTruth: "boosting investor profits",
          choices: [
            {
              id: "a",
              text: "giving free rewards to every customer",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "Customers are actually paying more here\u2014look at who benefits financially."
            },
            {
              id: "b",
              text: "secretly hoarding gold in a vault",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Keep it grounded! Fair editors avoid wild guesses and stick to plain meaning."
            },
            {
              id: "c",
              text: "boosting investor profits",
              isCorrect: true,
              feedback: 'Exactly right! "Unlocking stakeholder value" usually means raising profit margins for shareholders.'
            }
          ]
        }
      ],
      claims: [
        {
          id: "c1-cl1",
          text: "180 full-time employees lose jobs on Friday",
          category: "fact",
          explanation: "Specific headcount and date\u2014a verifiable Hard Metric."
        },
        {
          id: "c1-cl2",
          text: "Accelerating our next chapter of synergy",
          category: "spin",
          explanation: "Upbeat buzzwords with no measurable proof\u2014pure Vague Spin."
        },
        {
          id: "c1-cl3",
          text: "45,000 student users moved to $12/month plan",
          category: "fact",
          explanation: "Concrete user count and price\u2014a verifiable Hard Metric."
        }
      ],
      takeaway: 'Corporate layoff memos often replace blunt words like "firing" or "canceling" with upbeat words like "rightsizing" and "sunsetting."'
    },
    {
      id: "case-2-metroloop",
      caseNumber: 2,
      beat: "CITY TRANSIT",
      company: "MetroLoop Transit Authority",
      companyTagline: "PUBLIC AFFAIRS \u2022 DOWNTOWN",
      releaseDate: "OCT 15 \u2022 SERVICE BULLETIN",
      prHeadline: "MetroLoop Announces Rider-Centric Network Recalibration",
      plainHeadline: "MetroLoop Cuts Night Trains and Raises Bus Fares by 50 Cents",
      deadlineSeconds: 160,
      introConcepts: ["passive_voice"],
      vanceIntro: "Case 2 just hit the wire! Watch out for Passive Voice\u2014when an agency hides who caused a problem. Decode the spin and sort the claims.",
      vanceMidHint: 'Keep digging! Ask "Who actually made this decision?" whenever a sentence sounds like delays happened by magic.',
      vanceReady: "Clear, fair, and accountability-first! Stamp this transit report APPROVED before deadline.",
      paragraphs: [
        [
          {
            type: "text",
            text: "During October, "
          },
          { type: "spin", spinId: "c2-s1" },
          {
            type: "text",
            text: " on the Blue Line as 38% of morning trains arrived more than 12 minutes late. Starting Monday, MetroLoop will begin a "
          },
          { type: "spin", spinId: "c2-s2" },
          {
            type: "text",
            text: " that eliminates all rail service after 10:00 PM."
          }
        ],
        [
          {
            type: "text",
            text: "To keep our world-class transit vision vibrant, riders will also see a "
          },
          { type: "spin", spinId: "c2-s3" },
          {
            type: "text",
            text: " raising single-ride bus tickets from $2.00 to $2.50."
          }
        ]
      ],
      spinPhrases: [
        {
          id: "c2-s1",
          original: "schedule variance was experienced",
          plainTruth: "MetroLoop delayed morning trains",
          conceptId: "passive_voice",
          choices: [
            {
              id: "a",
              text: "MetroLoop delayed morning trains",
              isCorrect: true,
              feedback: 'Great catch! Active voice names who is responsible instead of letting delays "just happen."'
            },
            {
              id: "b",
              text: "flexible arrival windows occurred naturally",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "Still passive and euphemistic! Name the transit agency and the actual delays."
            },
            {
              id: "c",
              text: "train drivers refused to work all month",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "There is no evidence of a strike\u2014stick strictly to the documented delays."
            }
          ]
        },
        {
          id: "c2-s2",
          original: "temporary network recalibration",
          plainTruth: "cutting late-night train service",
          choices: [
            {
              id: "a",
              text: "tuning the tracks for faster speeds",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "Look at the rest of the sentence: they are eliminating all rail service after 10 PM."
            },
            {
              id: "b",
              text: "cutting late-night train service",
              isCorrect: true,
              feedback: 'Clean translation! "Recalibration" softens a concrete service cut.'
            },
            {
              id: "c",
              text: "closing every bus and train permanently",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Only rail service after 10:00 PM is being cut\u2014keep the facts exact."
            }
          ]
        },
        {
          id: "c2-s3",
          original: "modest fare alignment",
          plainTruth: "a 50-cent ticket price hike",
          choices: [
            {
              id: "a",
              text: "a 50-cent ticket price hike",
              isCorrect: true,
              feedback: 'Yes! "Fare alignment" is a polite disguise for raising ticket prices.'
            },
            {
              id: "b",
              text: "harmonizing rider contribution tiers",
              isCorrect: false,
              trapType: "still_spin",
              feedback: 'That sounds straight out of a PR handbook! Say "price hike" plainly.'
            },
            {
              id: "c",
              text: "tripling the cost of every ride",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Going from $2.00 to $2.50 is a 25% (50-cent) increase, not triple."
            }
          ]
        }
      ],
      claims: [
        {
          id: "c2-cl1",
          text: "38% of morning trains arrived 12+ minutes late",
          category: "fact",
          explanation: "Exact percentage and delay threshold\u2014verifiable Hard Metric."
        },
        {
          id: "c2-cl2",
          text: "Keeping our world-class transit vision vibrant",
          category: "spin",
          explanation: "Feel-good slogan with zero testable details\u2014Vague Spin."
        },
        {
          id: "c2-cl3",
          text: "Single-ride bus tickets rise from $2.00 to $2.50",
          category: "fact",
          explanation: "Specific before-and-after prices\u2014verifiable Hard Metric."
        },
        {
          id: "c2-cl4",
          text: "Rider-centric excellence for every journey",
          category: "spin",
          explanation: "Marketing fluff that cannot be measured\u2014Vague Spin."
        }
      ],
      takeaway: 'Passive phrases like "delays were experienced" hide who made the mistake. Good journalists rewrite them in active voice.'
    },
    {
      id: "case-3-crunchbite",
      caseNumber: 3,
      beat: "CONSUMER GOODS",
      company: "CrunchBite Snacks Co.",
      companyTagline: "BRAND STUDIO \u2022 CHICAGO",
      releaseDate: "OCT 16 \u2022 PRODUCT NEWS",
      prHeadline: "CrunchBite Celebrates Sleek New Pocket-Friendly Chip Bags",
      plainHeadline: "CrunchBite Shrinks Chip Bags by 25% While Keeping $4.50 Price",
      deadlineSeconds: 165,
      introConcepts: ["shrinkflation", "source_check"],
      vanceIntro: 'Time to level up your toolkit! CrunchBite says their new bag is "portion harmony"\u2014use the CHECK SOURCE drawer to inspect the real nutrition label!',
      vanceMidHint: "Check the Label Archive on your Clipboard whenever a company hides exact numbers.",
      vanceReady: "Consumers deserve to know what they are paying for. Slam that APPROVED stamp!",
      sourceDoc: {
        title: "Consumer Label Archive \u2014 CrunchBite Sea Salt",
        sourceLabel: "PRIMARY SOURCE \u2022 STORE SHELF AUDIT",
        date: "Verified Oct 16",
        highlights: [
          "OLD BAG (Sept): Net Weight 12 oz \u2014 Retail Price $4.50 ($0.38/oz)",
          "NEW BAG (Oct): Net Weight 9 oz \u2014 Retail Price $4.50 ($0.50/oz)",
          "Same outer bag height; 31% higher price per ounce."
        ],
        summaryNote: "Package weight dropped by 3 ounces (25% less food) with zero price reduction."
      },
      paragraphs: [
        [
          {
            type: "text",
            text: "Listening closely to modern snackers, CrunchBite is proud to introduce "
          },
          { type: "spin", spinId: "c3-s1" },
          {
            type: "text",
            text: " across our flagship Sea Salt Potato Chips line this month."
          }
        ],
        [
          {
            type: "text",
            text: "Thanks to "
          },
          { type: "spin", spinId: "c3-s2" },
          {
            type: "text",
            text: ", shoppers can enjoy the exact same shelf price of $4.50 while our crispier bag delivers "
          },
          { type: "spin", spinId: "c3-s3" },
          {
            type: "text",
            text: " for busy families on the go."
          }
        ]
      ],
      spinPhrases: [
        {
          id: "c3-s1",
          original: "streamlined portion harmony",
          plainTruth: "putting 25% fewer chips in the bag",
          conceptId: "shrinkflation",
          requiresSourceCheck: true,
          choices: [
            {
              id: "a",
              text: "putting 25% fewer chips in the bag",
              isCorrect: true,
              feedback: "Nailed it! Cross-checking the label proved the bag shrank from 12 oz to 9 oz."
            },
            {
              id: "b",
              text: "curating balanced snack ergonomics",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "That is still PR fluff\u2014check the Label Archive for what actually changed."
            },
            {
              id: "c",
              text: "selling completely empty bags of air",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "There are still 9 ounces of chips inside\u2014stick to the exact 25% cut."
            }
          ]
        },
        {
          id: "c3-s2",
          original: "ingredient cost optimization",
          plainTruth: "cutting food quantity to keep profits up",
          choices: [
            {
              id: "a",
              text: "adding expensive gourmet potatoes",
              isCorrect: false,
              trapType: "still_spin",
              feedback: '"Cost optimization" means spending less to make each bag, not more.'
            },
            {
              id: "b",
              text: "cutting food quantity to keep profits up",
              isCorrect: true,
              feedback: "Right on target! Less product at the same price raises the company\u2019s margin."
            },
            {
              id: "c",
              text: "replacing potatoes with cardboard",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Whoa, no wild claims without proof! Stick to the verified weight cut."
            }
          ]
        },
        {
          id: "c3-s3",
          original: "unchanged everyday affordability",
          plainTruth: "a hidden 31% price hike per ounce",
          requiresSourceCheck: true,
          choices: [
            {
              id: "a",
              text: "a hidden 31% price hike per ounce",
              isCorrect: true,
              feedback: "Sharp math! Same $4.50 price for 9 oz instead of 12 oz costs 31% more per ounce."
            },
            {
              id: "b",
              text: "budget-friendly family value",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "Paying the same for 25% less food is not more affordable\u2014check the unit price!"
            },
            {
              id: "c",
              text: "raising the bag price to $9.00",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "The sticker price stayed $4.50\u2014the hike is in the price per ounce."
            }
          ]
        }
      ],
      claims: [
        {
          id: "c3-cl1",
          text: "Net weight fell from 12 oz to 9 oz (Label Archive)",
          category: "fact",
          explanation: "Directly verified on the nutrition label\u2014a Hard Metric.",
          requiresSourceCheck: true
        },
        {
          id: "c3-cl2",
          text: "Listening closely to modern snackers",
          category: "spin",
          explanation: "Warm PR storytelling with no verifiable evidence\u2014Vague Spin."
        },
        {
          id: "c3-cl3",
          text: "Retail shelf price remains $4.50 per bag",
          category: "fact",
          explanation: "Checkable retail price\u2014a Hard Metric."
        },
        {
          id: "c3-cl4",
          text: "Sleek new pocket-friendly enjoyment",
          category: "spin",
          explanation: "Positive framing designed to distract from a smaller bag\u2014Vague Spin."
        }
      ],
      takeaway: 'Shrinkflation hides price hikes behind "new convenient sizes." Always compare unit price (cost per ounce or gram).'
    },
    {
      id: "case-4-sungrid",
      caseNumber: 4,
      beat: "ENERGY & CLIMATE",
      company: "SunGrid Energy Corp.",
      companyTagline: "SUSTAINABILITY DESK \u2022 HOUSTON",
      releaseDate: "OCT 17 \u2022 ANNUAL REPORT",
      prHeadline: "SunGrid Pioneers Bold Eco-Forward Transition Synergy",
      plainHeadline: "SunGrid Emissions Rose 9% While Only 6% of Power Was Solar",
      deadlineSeconds: 165,
      introConcepts: ["greenwashing"],
      vanceIntro: "SunGrid\u2019s release is covered in leafy buzzwords! Open the Public Emissions Filing in CHECK SOURCE to test their green claims against real data.",
      vanceMidHint: "Watch for Greenwashing\u2014compare their eco-slogans to the verified megawatt numbers in the filing.",
      vanceReady: "You cut right through the greenwashing! Stamp this report APPROVED.",
      sourceDoc: {
        title: "State Energy Commission \u2014 Annual Emissions Filing",
        sourceLabel: "PRIMARY SOURCE \u2022 PUBLIC RECORD #4408",
        date: "Filed Oct 10",
        highlights: [
          "Total Electricity Mix: 81% Coal & Gas, 13% Nuclear, 6% Solar/Wind",
          "Year-over-Year Carbon Emissions: UP +9.2% (two new gas plants opened)",
          'Advertising Spend on "Green Future" Ads: $18 million vs. $4 million on solar panels'
        ],
        summaryNote: "Company spent 4.5\xD7 more on eco-themed advertising than on building solar capacity."
      },
      paragraphs: [
        [
          {
            type: "text",
            text: "SunGrid is proud to champion an "
          },
          { type: "spin", spinId: "c4-s1" },
          {
            type: "text",
            text: " with $18 million dedicated to sharing our green vision across billboards and broadcasts."
          }
        ],
        [
          {
            type: "text",
            text: "While our grid continues "
          },
          { type: "spin", spinId: "c4-s2" },
          {
            type: "text",
            text: " at two newly constructed thermal stations, we achieved "
          },
          { type: "spin", spinId: "c4-s3" },
          {
            type: "text",
            text: " as solar reached 6% of total generation, proving our "
          },
          { type: "spin", spinId: "c4-s4" },
          {
            type: "text",
            text: " for generations to come."
          }
        ]
      ],
      spinPhrases: [
        {
          id: "c4-s1",
          original: "eco-forward awareness investment",
          plainTruth: "spending $18M on green-themed ads",
          conceptId: "greenwashing",
          requiresSourceCheck: true,
          choices: [
            {
              id: "a",
              text: "spending $18M on green-themed ads",
              isCorrect: true,
              feedback: "Spot on! Spending millions on ads about being green is not the same as building clean energy."
            },
            {
              id: "b",
              text: "building $18M worth of solar farms",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "Check the filing! Only $4M went to solar panels\u2014the $18M was for advertising."
            },
            {
              id: "c",
              text: "illegally bribing weather reporters",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Stick to the public filing\u2014there is no evidence of bribery, only heavy ad spending."
            }
          ]
        },
        {
          id: "c4-s2",
          original: "reliable legacy fuel stewardship",
          plainTruth: "burning more coal and natural gas",
          requiresSourceCheck: true,
          choices: [
            {
              id: "a",
              text: "preserving historic museum engines",
              isCorrect: false,
              trapType: "still_spin",
              feedback: '"Legacy fuel" is a euphemism for fossil fuels (coal and natural gas).'
            },
            {
              id: "b",
              text: "burning more coal and natural gas",
              isCorrect: true,
              feedback: "Clear as day! The filing shows 81% fossil fuels and two new gas plants."
            },
            {
              id: "c",
              text: "turning off all power to the city",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "No power shutoff occurred\u2014they expanded fossil-fuel power generation."
            }
          ]
        },
        {
          id: "c4-s3",
          original: "milestone renewable momentum",
          plainTruth: "only 6% solar while emissions rose 9%",
          requiresSourceCheck: true,
          choices: [
            {
              id: "a",
              text: "only 6% solar while emissions rose 9%",
              isCorrect: true,
              feedback: "Great context! Pairing the 6% solar share with the 9.2% emissions rise gives the full picture."
            },
            {
              id: "b",
              text: "leading the planet in clean wind power",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "That repeats the company\u2019s greenwashing without the real numbers."
            },
            {
              id: "c",
              text: "zero renewable energy of any kind",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Be precise: solar/wind is 6% of their mix, not zero."
            }
          ]
        },
        {
          id: "c4-s4",
          original: "planet-positive harmony",
          plainTruth: "unverified eco-marketing slogan",
          choices: [
            {
              id: "a",
              text: "certified zero-carbon electricity",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "Emissions actually went up 9.2%\u2014this phrase has no measurable backing."
            },
            {
              id: "b",
              text: "unverified eco-marketing slogan",
              isCorrect: true,
              feedback: "Exactly! Calling it out as an unverified slogan keeps your reporting honest."
            },
            {
              id: "c",
              text: "a secret plan to melt glaciers",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Keep your tone professional and factual\u2014never invent cartoon motives."
            }
          ]
        }
      ],
      claims: [
        {
          id: "c4-cl1",
          text: "Carbon emissions increased 9.2% year-over-year",
          category: "fact",
          explanation: "Measured in the State Energy Commission filing\u2014Hard Metric.",
          requiresSourceCheck: true
        },
        {
          id: "c4-cl2",
          text: "Bold eco-forward transition synergy",
          category: "spin",
          explanation: "Classic greenwashing buzzwords with no proof\u2014Vague Spin."
        },
        {
          id: "c4-cl3",
          text: "Company spent $18M on green ads vs. $4M on solar",
          category: "fact",
          explanation: "Verifiable dollar figures from the public filing\u2014Hard Metric.",
          requiresSourceCheck: true
        },
        {
          id: "c4-cl4",
          text: "Championing nature for generations to come",
          category: "spin",
          explanation: "Emotional slogan unsupported by the emissions data\u2014Vague Spin."
        }
      ],
      takeaway: "Greenwashing dresses up rising pollution in leafy words. Always compare eco-claims against actual percentages and spending."
    },
    {
      id: "case-5-oakridge",
      caseNumber: 5,
      beat: "EDUCATION & BUDGET",
      company: "Oakridge Unified School District",
      companyTagline: "OFFICE OF COMMUNICATIONS \u2022 OAKRIDGE",
      releaseDate: "OCT 18 \u2022 BUDGET BRIEFING",
      prHeadline: "Oakridge Doubles Digital Learning Licenses in Bold Tech Leap!",
      plainHeadline: "Oakridge Cuts $420K From Libraries & Arts to Fund $18K Tablet App",
      deadlineSeconds: 170,
      introConcepts: ["cherry_picking"],
      vanceIntro: 'Final deadline of the shift! This district memo shouts "100% increase!"\u2014check the Line-Item Budget Sheet in CHECK SOURCE to spot Cherry-Picking.',
      vanceMidHint: "Always compare small percentage gains against the actual dollar totals in the budget!",
      vanceReady: "Front-page material! You\u2019ve got the instincts of a seasoned investigative editor. Slam APPROVED!",
      sourceDoc: {
        title: "Oakridge District \u2014 FY26 Line-Item Budget Summary",
        sourceLabel: "PRIMARY SOURCE \u2022 PUBLIC BOARD PACKET",
        date: "Approved Oct 17",
        highlights: [
          "Digital Quiz App Licenses: $9,000 \u2192 $18,000 (+100% increase, +$9,000)",
          "School Library Books & Librarians: $380,000 \u2192 $140,000 (-$240,000 cut)",
          "Elementary Music & Art Programs: $260,000 \u2192 $80,000 (-$180,000 cut)",
          "Net Student Program Impact: -$411,000 overall reduction"
        ],
        summaryNote: 'The highlighted "100% increase" is $9,000, while libraries and arts lost $420,000 combined.'
      },
      paragraphs: [
        [
          {
            type: "text",
            text: "Oakridge is thrilled to announce a "
          },
          { type: "spin", spinId: "c5-s1" },
          {
            type: "text",
            text: " as we expand our digital quiz app budget from $9,000 to $18,000 this fall."
          }
        ],
        [
          {
            type: "text",
            text: "To support this future-focused vision, the board approved a "
          },
          { type: "spin", spinId: "c5-s2" },
          {
            type: "text",
            text: " alongside "
          },
          { type: "spin", spinId: "c5-s3" },
          {
            type: "text",
            text: " across all four elementary campuses, ensuring "
          },
          { type: "spin", spinId: "c5-s4" },
          {
            type: "text",
            text: " for every Oakridge household."
          }
        ]
      ],
      spinPhrases: [
        {
          id: "c5-s1",
          original: "historic 100% tech funding surge",
          plainTruth: "a $9,000 quiz-app increase",
          conceptId: "cherry_picking",
          requiresSourceCheck: true,
          choices: [
            {
              id: "a",
              text: "a $9,000 quiz-app increase",
              isCorrect: true,
              feedback: 'Brilliant! "100% surge" sounds huge until you see it is only $9,000 next to $420,000 in cuts.'
            },
            {
              id: "b",
              text: "doubling the entire school district budget",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "That is the exact misconception the cherry-picked percentage wants readers to make!"
            },
            {
              id: "c",
              text: "buying every student a brand-new laptop",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Check the budget sheet\u2014it only covers quiz app software licenses, not laptops."
            }
          ]
        },
        {
          id: "c5-s2",
          original: "dynamic resource reallocation",
          plainTruth: "cutting $240,000 from school libraries",
          requiresSourceCheck: true,
          choices: [
            {
              id: "a",
              text: "moving books onto shinier shelves",
              isCorrect: false,
              trapType: "still_spin",
              feedback: '"Resource reallocation" here hides a $240,000 library cut\u2014check the board packet.'
            },
            {
              id: "b",
              text: "cutting $240,000 from school libraries",
              isCorrect: true,
              feedback: "Exact and fair! Naming the real dollar cut gives parents the facts they need."
            },
            {
              id: "c",
              text: "demolishing all four school buildings",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Stay accurate\u2014library funding was cut by $240,000, not the buildings themselves."
            }
          ]
        },
        {
          id: "c5-s3",
          original: "creative enrichment consolidation",
          plainTruth: "slashing $180,000 from music and art",
          requiresSourceCheck: true,
          choices: [
            {
              id: "a",
              text: "slashing $180,000 from music and art",
              isCorrect: true,
              feedback: 'Right on the money! "Consolidation" often disguises deep program cuts.'
            },
            {
              id: "b",
              text: "combining art and music into mega-festivals",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "Look at the line item: music and art dropped from $260,000 down to $80,000."
            },
            {
              id: "c",
              text: "canceling math and science classes too",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "The budget sheet only documents cuts to libraries, music, and art."
            }
          ]
        },
        {
          id: "c5-s4",
          original: "modern fiscal stewardship",
          plainTruth: "an overall $411,000 student program cut",
          requiresSourceCheck: true,
          choices: [
            {
              id: "a",
              text: "more funding for every single classroom",
              isCorrect: false,
              trapType: "still_spin",
              feedback: "Add up the budget lines: +$9K minus $420K is a net cut of $411,000."
            },
            {
              id: "b",
              text: "an overall $411,000 student program cut",
              isCorrect: true,
              feedback: "Masterful copy editing! Putting the net total in plain view defeats cherry-picking."
            },
            {
              id: "c",
              text: "the district going completely bankrupt",
              isCorrect: false,
              trapType: "exaggerated",
              feedback: "Report the verified -$411,000 net cut without speculating about bankruptcy."
            }
          ]
        }
      ],
      claims: [
        {
          id: "c5-cl1",
          text: "Library funding dropped $240,000; arts dropped $180,000",
          category: "fact",
          explanation: "Line-item figures from the public board packet\u2014Hard Metric.",
          requiresSourceCheck: true
        },
        {
          id: "c5-cl2",
          text: "Future-focused vision for every household",
          category: "spin",
          explanation: "Upbeat political framing with no concrete proof\u2014Vague Spin."
        },
        {
          id: "c5-cl3",
          text: "Quiz app license spending rose from $9,000 to $18,000",
          category: "fact",
          explanation: "True dollar figures\u2014a Hard Metric (even if cherry-picked in the headline!)."
        },
        {
          id: "c5-cl4",
          text: "Bold leap into modern excellence",
          category: "spin",
          explanation: "Vague praise used to distract from major cuts\u2014Vague Spin."
        }
      ],
      takeaway: 'A dramatic percentage ("100% increase!") can hide tiny dollar amounts while burying massive cuts. Always ask: "100% of how much?"'
    }
  ];

  // src/game.ts
  var SAVE_KEY = "press_room_despinner_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedCaseIndex: 0,
    highScore: 0,
    completedCases: {},
    seenConcepts: []
  };
  var GameEngine = class extends eventemitter3_default {
    state;
    save = structuredClone(DEFAULT_SAVE);
    decodedSpinIds = /* @__PURE__ */ new Set();
    sortedClaims = /* @__PURE__ */ new Map();
    mistakes = 0;
    totalAttempts = 0;
    lastFeedback = null;
    lastCaseResult = null;
    vance = {
      mood: "welcome",
      text: "Ready to cut through corporate spin and print the plain truth?",
      badge: "EDITOR VANCE"
    };
    sound;
    lastWholeSecond = 0;
    stampTimeout = 0;
    unsubscribeAutoSave = null;
    constructor(sound) {
      super();
      this.sound = sound;
      const firstCase = CASES[0];
      this.state = {
        screen: "title",
        score: 0,
        lives: 3,
        player: {
          caseIndex: 0,
          decodedCount: 0,
          totalSpinCount: firstCase.spinPhrases.length,
          sortedCount: 0,
          totalClaimCount: firstCase.claims.length,
          sourceChecked: !firstCase.sourceDoc,
          accuracy: 100,
          timeRemaining: firstCase.deadlineSeconds,
          stamped: false
        },
        paused: false,
        activeSpinId: null,
        activeConceptId: null,
        sourceDrawerOpen: false,
        glossaryOpen: false,
        caseSelectOpen: false,
        tutorialStep: 0
      };
    }
    async initStorage() {
      try {
        const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.save = {
            schemaVersion: 1,
            unlockedCaseIndex: Number.isFinite(raw.unlockedCaseIndex) ? Math.max(0, Math.min(CASES.length - 1, Number(raw.unlockedCaseIndex))) : 0,
            highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
            completedCases: raw.completedCases && typeof raw.completedCases === "object" ? { ...raw.completedCases } : {},
            seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts.filter((c) => c in CONCEPTS) : []
          };
        }
      } catch {
        this.save = structuredClone(DEFAULT_SAVE);
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          [SAVE_KEY]: this.save
        }),
        { intervalMs: 12e3 }
      );
      this.emit("change");
    }
    get currentCase() {
      return CASES[this.state.player.caseIndex] ?? CASES[0];
    }
    isReadyToApprove() {
      const c = this.currentCase;
      return this.decodedSpinIds.size >= c.spinPhrases.length && this.sortedClaims.size >= c.claims.length && !this.state.player.stamped;
    }
    startShift(caseIndex) {
      this.sound.unlockAndPlayBgm();
      this.sound.play("paper", { volume: 0.7 });
      const idx = caseIndex !== void 0 ? Math.max(0, Math.min(CASES.length - 1, caseIndex)) : 0;
      const c = CASES[idx];
      this.decodedSpinIds.clear();
      this.sortedClaims.clear();
      this.mistakes = 0;
      this.totalAttempts = 0;
      this.lastFeedback = null;
      this.lastCaseResult = null;
      this.stampTimeout = 0;
      this.state.screen = "playing";
      this.state.paused = false;
      this.state.activeSpinId = null;
      this.state.activeConceptId = null;
      this.state.sourceDrawerOpen = false;
      this.state.glossaryOpen = false;
      this.state.caseSelectOpen = false;
      this.state.tutorialStep = c.isTutorial ? 1 : 0;
      this.state.player = {
        caseIndex: idx,
        decodedCount: 0,
        totalSpinCount: c.spinPhrases.length,
        sortedCount: 0,
        totalClaimCount: c.claims.length,
        sourceChecked: !c.sourceDoc,
        accuracy: 100,
        timeRemaining: c.deadlineSeconds,
        stamped: false
      };
      this.lastWholeSecond = Math.ceil(c.deadlineSeconds);
      this.vance = {
        mood: c.isTutorial ? "explain" : "welcome",
        text: c.vanceIntro,
        badge: c.isTutorial ? "TUTORIAL \u2022 STEP 1" : `CASE ${c.caseNumber} BRIEF`
      };
      if (!c.isTutorial) {
        const unseen = c.introConcepts.find((id) => !this.save.seenConcepts.includes(id));
        if (unseen) {
          this.openConceptPopup(unseen);
        }
      }
      this.emit("change");
    }
    openConceptPopup(id, markSeen = true) {
      this.state.activeConceptId = id;
      if (markSeen && !this.save.seenConcepts.includes(id)) {
        this.save.seenConcepts.push(id);
        void saveState(SAVE_KEY, this.save);
      }
      this.emit("change");
    }
    closeConceptPopup() {
      this.state.activeConceptId = null;
      this.sound.play("highlight", { volume: 0.45 });
      this.emit("change");
    }
    openSpin(spinId) {
      if (this.state.screen !== "playing" || this.state.player.stamped) return;
      if (this.decodedSpinIds.has(spinId)) return;
      const c = this.currentCase;
      const phrase = c.spinPhrases.find((p) => p.id === spinId);
      if (!phrase) return;
      this.sound.play("lensOpen", { volume: 0.72 });
      this.state.activeSpinId = spinId;
      this.lastFeedback = null;
      if (phrase.conceptId && !this.save.seenConcepts.includes(phrase.conceptId)) {
        this.openConceptPopup(phrase.conceptId, true);
      }
      if (phrase.requiresSourceCheck && !this.state.player.sourceChecked && c.sourceDoc) {
        this.vance = {
          mood: "skeptical",
          text: `Tip: Tap "CHECK SOURCE" on the Clipboard to inspect the ${c.sourceDoc.title} before choosing!`,
          badge: "FACT-CHECK TIP"
        };
      }
      this.emit("lens", { active: true });
      this.emit("change");
    }
    closeSpin() {
      this.state.activeSpinId = null;
      this.emit("lens", { active: false });
      this.emit("change");
    }
    selectSpinChoice(spinId, choiceId, clientX, clientY) {
      if (this.state.screen !== "playing" || this.state.player.stamped) return;
      const c = this.currentCase;
      const phrase = c.spinPhrases.find((p) => p.id === spinId);
      if (!phrase || this.decodedSpinIds.has(spinId)) return;
      const choice = phrase.choices.find((ch) => ch.id === choiceId);
      if (!choice) return;
      this.totalAttempts += 1;
      if (choice.isCorrect) {
        this.decodedSpinIds.add(spinId);
        this.state.player.decodedCount = this.decodedSpinIds.size;
        this.state.score += 150;
        this.state.activeSpinId = null;
        this.updateAccuracy();
        this.sound.play("correct", { volume: 0.8 });
        this.lastFeedback = { type: "good", text: choice.feedback };
        this.emit("lens", { active: false });
        this.emit("spark", { clientX, clientY });
        if (c.isTutorial && this.decodedSpinIds.size === 1) {
          this.state.tutorialStep = 2;
          this.vance = {
            mood: "celebrate",
            text: 'Nailed it! "Strategic workforce rightsizing" means layoffs. Now decode the other glowing phrases, then sort the claims on your Clipboard!',
            badge: "TUTORIAL \u2022 STEP 2"
          };
        } else if (this.isReadyToApprove()) {
          this.state.tutorialStep = c.isTutorial ? 4 : 0;
          this.vance = {
            mood: "celebrate",
            text: c.vanceReady,
            badge: "READY FOR PRINT"
          };
        } else if (this.decodedSpinIds.size === c.spinPhrases.length) {
          this.state.tutorialStep = c.isTutorial ? 3 : 0;
          if (!this.save.seenConcepts.includes("hard_metric")) {
            this.openConceptPopup("hard_metric", true);
          }
          this.vance = {
            mood: "explain",
            text: "All spin phrases decoded! Now sort each claim on the Clipboard into FACT (Hard Metric) or SPIN (Vague Buzzwords).",
            badge: c.isTutorial ? "TUTORIAL \u2022 STEP 3" : "SORT CLAIMS"
          };
        } else {
          this.vance = {
            mood: "celebrate",
            text: choice.feedback,
            badge: "CLEAN TRANSLATION"
          };
        }
      } else {
        this.mistakes += 1;
        this.state.score = Math.max(0, this.state.score - 25);
        this.state.player.timeRemaining = Math.max(5, this.state.player.timeRemaining - 5);
        this.updateAccuracy();
        this.sound.play("wrong", { volume: 0.75 });
        this.lastFeedback = { type: "bad", text: choice.feedback };
        this.vance = {
          mood: "skeptical",
          text: choice.feedback,
          badge: choice.trapType === "exaggerated" ? "AVOID EXAGGERATION" : "STILL SPIN!"
        };
        this.emit("wrong");
      }
      this.emit("change");
    }
    sortClaim(claimId, category, clientX, clientY) {
      if (this.state.screen !== "playing" || this.state.player.stamped) return;
      const c = this.currentCase;
      const claim = c.claims.find((cl) => cl.id === claimId);
      if (!claim || this.sortedClaims.has(claimId)) return;
      if (!this.save.seenConcepts.includes("hard_metric")) {
        this.openConceptPopup("hard_metric", true);
      }
      this.totalAttempts += 1;
      if (claim.category === category) {
        this.sortedClaims.set(claimId, category);
        this.state.player.sortedCount = this.sortedClaims.size;
        this.state.score += 100;
        this.updateAccuracy();
        this.sound.play("correct", { volume: 0.72 });
        this.lastFeedback = { type: "good", text: claim.explanation };
        this.emit("spark", { clientX, clientY });
        if (this.isReadyToApprove()) {
          this.state.tutorialStep = c.isTutorial ? 4 : 0;
          this.vance = {
            mood: "celebrate",
            text: c.vanceReady,
            badge: "READY FOR PRINT"
          };
        } else {
          this.vance = {
            mood: "celebrate",
            text: claim.explanation,
            badge: category === "fact" ? "HARD METRIC VERIFIED" : "VAGUE SPIN FLAGGED"
          };
        }
      } else {
        this.mistakes += 1;
        this.state.score = Math.max(0, this.state.score - 20);
        this.state.player.timeRemaining = Math.max(5, this.state.player.timeRemaining - 4);
        this.updateAccuracy();
        this.sound.play("wrong", { volume: 0.72 });
        const hint = claim.category === "fact" ? "Look closely\u2014that claim has a specific number, date, or checkable record. That makes it a HARD METRIC!" : "No measurable proof or numbers there\u2014just upbeat buzzwords. That belongs in VAGUE SPIN!";
        this.lastFeedback = { type: "bad", text: hint };
        this.vance = {
          mood: "skeptical",
          text: hint,
          badge: "CHECK AGAIN"
        };
        this.emit("wrong");
      }
      this.emit("change");
    }
    toggleSourceDrawer(open) {
      const c = this.currentCase;
      if (!c.sourceDoc) return;
      const next = open ?? !this.state.sourceDrawerOpen;
      this.state.sourceDrawerOpen = next;
      if (next) {
        this.sound.play("paper", { volume: 0.75 });
        if (!this.state.player.sourceChecked) {
          this.state.player.sourceChecked = true;
          this.state.score += 75;
          this.vance = {
            mood: "explain",
            text: `Smart move! Comparing the press release to "${c.sourceDoc.title}" exposes the real numbers.`,
            badge: "SOURCE VERIFIED"
          };
        }
      }
      this.emit("change");
    }
    toggleGlossary(open) {
      this.state.glossaryOpen = open ?? !this.state.glossaryOpen;
      if (this.state.glossaryOpen) {
        this.state.caseSelectOpen = false;
        this.sound.play("paper", { volume: 0.55 });
      }
      this.emit("change");
    }
    toggleCaseSelect(open) {
      this.state.caseSelectOpen = open ?? !this.state.caseSelectOpen;
      if (this.state.caseSelectOpen) {
        this.state.glossaryOpen = false;
        this.sound.play("paper", { volume: 0.55 });
      }
      this.emit("change");
    }
    approveCopy(clientX, clientY) {
      if (!this.isReadyToApprove()) return;
      this.state.player.stamped = true;
      this.state.activeSpinId = null;
      this.state.sourceDrawerOpen = false;
      this.sound.play("stamp", { volume: 0.95 });
      this.emit("stamp", { clientX, clientY });
      const timeBonus = Math.round(this.state.player.timeRemaining * 2);
      this.state.score += timeBonus;
      const acc = this.state.player.accuracy;
      const grade = acc >= 95 && this.mistakes === 0 ? "S" : acc >= 85 ? "A" : acc >= 70 ? "B" : "C";
      const c = this.currentCase;
      const result = {
        caseId: c.id,
        score: this.state.score,
        accuracy: acc,
        timeRemaining: Math.round(this.state.player.timeRemaining),
        grade,
        mistakes: this.mistakes
      };
      this.lastCaseResult = result;
      this.save.highScore = Math.max(this.save.highScore, this.state.score);
      this.save.unlockedCaseIndex = Math.max(
        this.save.unlockedCaseIndex,
        Math.min(CASES.length - 1, this.state.player.caseIndex + 1)
      );
      const prev = this.save.completedCases[c.id];
      if (!prev || result.score > prev.score) {
        this.save.completedCases[c.id] = result;
      }
      void saveState(SAVE_KEY, this.save);
      this.stampTimeout = 1.15;
      this.emit("change");
    }
    nextCase() {
      const nextIdx = this.state.player.caseIndex + 1;
      if (nextIdx < CASES.length) {
        this.startShift(nextIdx);
      } else {
        this.state.score = 0;
        this.startShift(0);
      }
    }
    replayCase() {
      this.startShift(this.state.player.caseIndex);
    }
    goToTitle() {
      this.state.screen = "title";
      this.state.activeSpinId = null;
      this.state.activeConceptId = null;
      this.state.sourceDrawerOpen = false;
      this.state.glossaryOpen = false;
      this.state.caseSelectOpen = false;
      this.emit("lens", { active: false });
      this.emit("change");
    }
    pause() {
      this.state.paused = true;
      this.emit("change");
    }
    resume() {
      this.state.paused = false;
      this.emit("change");
    }
    update(dt) {
      if (this.state.screen !== "playing" || this.state.paused) return;
      if (this.state.player.stamped) {
        if (this.stampTimeout > 0) {
          this.stampTimeout -= dt;
          if (this.stampTimeout <= 0) {
            this.state.screen = "summary";
            this.sound.play("fanfare", { volume: 0.75 });
            this.emit("change");
          }
        }
        return;
      }
      if (this.state.activeConceptId || this.state.glossaryOpen || this.state.caseSelectOpen) {
        return;
      }
      this.state.player.timeRemaining = Math.max(0, this.state.player.timeRemaining - dt);
      const whole = Math.ceil(this.state.player.timeRemaining);
      if (whole !== this.lastWholeSecond) {
        this.lastWholeSecond = whole;
        if (whole <= 20 && whole > 0) {
          this.sound.play("tick", { volume: 0.45, rate: whole <= 10 ? 1.15 : 1 });
        }
        this.emit("tick");
      }
      if (this.state.player.timeRemaining <= 0) {
        this.state.screen = "gameover";
        this.sound.play("wrong", { volume: 0.85, rate: 0.8 });
        this.emit("change");
      }
    }
    updateAccuracy() {
      if (this.totalAttempts <= 0) {
        this.state.player.accuracy = 100;
        return;
      }
      const correct = Math.max(0, this.totalAttempts - this.mistakes);
      this.state.player.accuracy = Math.round(correct / this.totalAttempts * 100);
    }
    dispose() {
      this.unsubscribeAutoSave?.();
    }
  };

  // src/ui.ts
  var MOOD_INDEX = {
    welcome: 0,
    explain: 1,
    celebrate: 2,
    skeptical: 3
  };
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem.toString().padStart(2, "0")}`;
  }
  var PressRoomUI = class {
    root;
    engine;
    sound;
    timerEl = null;
    isCoarse = false;
    constructor(root, engine, sound) {
      this.root = root;
      this.engine = engine;
      this.sound = sound;
      this.isCoarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.engine.on("change", () => this.render());
      this.engine.on("tick", () => this.updateTimerOnly());
      this.root.addEventListener("click", (ev) => this.handleClick(ev));
      this.render();
    }
    updateTimerOnly() {
      if (!this.timerEl) return;
      const t = this.engine.state.player.timeRemaining;
      this.timerEl.textContent = formatTime(t);
      this.timerEl.classList.toggle("urgent", t <= 20);
    }
    handleClick(ev) {
      const target = ev.target;
      if (!target) return;
      const btn = target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const cx = ev.clientX || window.innerWidth * 0.5;
      const cy = ev.clientY || window.innerHeight * 0.5;
      switch (action) {
        case "start-shift": {
          const idxStr = btn.dataset.caseIndex;
          const idx = idxStr !== void 0 ? Number(idxStr) : 0;
          this.engine.startShift(Number.isFinite(idx) ? idx : 0);
          break;
        }
        case "open-spin": {
          const spinId = btn.dataset.spinId;
          if (spinId) this.engine.openSpin(spinId);
          break;
        }
        case "close-spin": {
          this.engine.closeSpin();
          break;
        }
        case "choose-spin": {
          const spinId = btn.dataset.spinId;
          const choiceId = btn.dataset.choiceId;
          if (spinId && choiceId) {
            this.engine.selectSpinChoice(spinId, choiceId, cx, cy);
          }
          break;
        }
        case "sort-claim": {
          const claimId = btn.dataset.claimId;
          const cat = btn.dataset.category;
          if (claimId && (cat === "fact" || cat === "spin")) {
            this.engine.sortClaim(claimId, cat, cx, cy);
          }
          break;
        }
        case "toggle-source": {
          this.engine.toggleSourceDrawer();
          break;
        }
        case "approve-copy": {
          this.engine.approveCopy(cx, cy);
          break;
        }
        case "close-concept": {
          this.engine.closeConceptPopup();
          break;
        }
        case "open-concept": {
          const cid = btn.dataset.conceptId;
          if (cid && cid in CONCEPTS) {
            this.engine.openConceptPopup(cid, false);
          }
          break;
        }
        case "toggle-glossary": {
          this.engine.toggleGlossary();
          break;
        }
        case "toggle-cases": {
          this.engine.toggleCaseSelect();
          break;
        }
        case "toggle-mute": {
          this.sound.toggleMute();
          this.render();
          break;
        }
        case "next-case": {
          this.engine.nextCase();
          break;
        }
        case "replay-case": {
          this.engine.replayCase();
          break;
        }
        case "go-title": {
          this.engine.goToTitle();
          break;
        }
        default:
          break;
      }
    }
    renderVancePortrait(mood, sizeClass = "vance-avatar") {
      const idx = MOOD_INDEX[mood] ?? 0;
      const posX = idx / 3 * 100;
      return `<div class="${sizeClass}" style="background-position: ${posX}% 0%;" role="img" aria-label="Editor Vance (${mood})"></div>`;
    }
    render() {
      const st = this.engine.state;
      const c = this.engine.currentCase;
      if (st.screen === "title") {
        this.timerEl = null;
        this.root.innerHTML = this.renderTitleScreen();
        return;
      }
      const muted = this.sound.isMuted();
      const urgent = st.player.timeRemaining <= 20;
      const ready = this.engine.isReadyToApprove();
      let modalHtml = "";
      if (st.screen === "gameover") {
        modalHtml = this.renderGameOverModal();
      } else if (st.screen === "summary") {
        modalHtml = this.renderSummaryModal();
      } else if (st.activeConceptId) {
        modalHtml = this.renderConceptModal(st.activeConceptId);
      } else if (st.sourceDrawerOpen && c.sourceDoc) {
        modalHtml = this.renderSourceModal();
      } else if (st.activeSpinId) {
        modalHtml = this.renderDecoderModal(st.activeSpinId);
      } else if (st.glossaryOpen) {
        modalHtml = this.renderGlossaryModal();
      } else if (st.caseSelectOpen) {
        modalHtml = this.renderCaseSelectModal();
      }
      const hasModal = modalHtml.length > 0;
      const html = `
      <div class="game-shell ${hasModal ? "has-modal" : ""}">
        <header class="hud-bar">
          <div class="hud-group hud-left">
            <div class="hud-pill case-pill">
              <span class="pill-label">CASE ${c.caseNumber}/${CASES.length}</span>
              <span class="pill-value">${escapeHtml(c.beat)}</span>
            </div>
            <div class="hud-pill clock-pill">
              <span class="pill-label">DEADLINE</span>
              <span class="pill-value clock-digits ${urgent ? "urgent" : ""}" id="hud-clock">${formatTime(st.player.timeRemaining)}</span>
            </div>
          </div>

          <div class="hud-group hud-center">
            <div class="hud-pill score-pill">
              <span class="pill-label">SCORE</span>
              <span class="pill-value">${st.score}</span>
            </div>
            <div class="hud-pill acc-pill">
              <span class="pill-label">ACCURACY</span>
              <span class="pill-value">${st.player.accuracy}%</span>
            </div>
          </div>

          <div class="hud-group hud-right">
            <button class="hud-btn" data-action="toggle-glossary" title="Media Literacy Glossary">GLOSSARY</button>
            <button class="hud-btn" data-action="toggle-cases" title="Switch Case">CASES</button>
            <button class="hud-btn icon-btn" data-action="toggle-mute" aria-label="Toggle Mute">${muted ? "\u{1F507}" : "\u{1F50A}"}</button>
          </div>
        </header>

        <main class="desk-workspace">
          <section class="paper-column" aria-label="Press Release Copy">
            <article class="press-sheet ${st.player.stamped ? "is-stamped" : ""}">
              <div class="sheet-letterhead">
                <div class="letterhead-left">
                  <div class="company-name">${escapeHtml(c.company)}</div>
                  <div class="company-sub">${escapeHtml(c.companyTagline)}</div>
                </div>
                <div class="release-tag">${escapeHtml(c.releaseDate)}</div>
              </div>

              <div class="sheet-headline-block">
                <div class="pr-headline-label">ORIGINAL PR HEADLINE</div>
                <h1 class="pr-headline">${escapeHtml(c.prHeadline)}</h1>
              </div>

              <div class="sheet-instruction">
                <img src="assets/sprites/decoder_lens.png" class="inline-lens-icon" alt="" />
                <span>${this.isCoarse ? "Tap" : "Click"} glowing PR spin phrases to decode them into plain facts (${st.player.decodedCount}/${st.player.totalSpinCount})</span>
              </div>

              <div class="sheet-body">
                ${c.paragraphs.map(
        (para) => `<p class="pr-paragraph">${para.map((seg) => {
          if (seg.type === "text") {
            return escapeHtml(seg.text ?? "");
          }
          const spinId = seg.spinId ?? "";
          const phrase = c.spinPhrases.find((p) => p.id === spinId);
          if (!phrase) return "";
          const isDecoded = this.engine.decodedSpinIds.has(spinId);
          const isActive = st.activeSpinId === spinId;
          const isFirstHint = c.isTutorial && st.tutorialStep === 1 && spinId === c.spinPhrases[0].id && !isDecoded;
          if (isDecoded) {
            return `<span class="spin-decoded" title="Original spin: ${escapeHtml(phrase.original)}"><del class="spin-old">${escapeHtml(phrase.original)}</del> <strong class="spin-truth">${escapeHtml(phrase.plainTruth)}</strong></span>`;
          }
          return `<button type="button" class="spin-token ${isActive ? "active" : ""} ${isFirstHint ? "pulse-hint" : ""}" data-action="open-spin" data-spin-id="${spinId}">
                            <span class="spin-token-text">${escapeHtml(phrase.original)}</span>
                            <span class="spin-badge">DECODE</span>
                          </button>`;
        }).join("")}</p>`
      ).join("")}
              </div>

              ${st.player.stamped ? `<div class="approved-stamp-overlay">
                      <img src="assets/sprites/stamp_approved.png" alt="APPROVED" class="approved-stamp-img" />
                    </div>` : ""}
            </article>

            ${this.renderVanceDock()}
          </section>

          <aside class="clipboard-column" aria-label="Copy Editor Clipboard">
            <div class="clipboard-card">
              <div class="clipboard-clip"></div>
              <div class="clipboard-header">
                <span class="clipboard-title">COPY DESK CLIPBOARD</span>
                <span class="clipboard-progress">${st.player.sortedCount}/${st.player.totalClaimCount} SORTED</span>
              </div>

              ${c.sourceDoc ? `<div class="source-bar">
                      <button type="button" class="source-btn ${!st.player.sourceChecked ? "pulse-amber" : "checked"}" data-action="toggle-source">
                        <span>\u{1F4C1} ${st.player.sourceChecked ? "SOURCE VERIFIED \u2014 VIEW" : "CHECK PRIMARY SOURCE"}</span>
                      </button>
                    </div>` : ""}

              <div class="claims-section">
                <div class="section-kicker">SORT CLAIMS: HARD METRIC VS. VAGUE SPIN</div>
                <div class="claims-list">
                  ${c.claims.map((cl) => {
        const sorted = this.engine.sortedClaims.get(cl.id);
        if (sorted) {
          return `<div class="claim-card sorted sorted-${sorted}">
                          <div class="claim-text">${escapeHtml(cl.text)}</div>
                          <span class="sorted-pill pill-${sorted}">${sorted === "fact" ? "\u2713 HARD METRIC" : "\u2715 VAGUE SPIN"}</span>
                        </div>`;
        }
        return `<div class="claim-card">
                        <div class="claim-text">${escapeHtml(cl.text)}</div>
                        <div class="claim-actions">
                          <button type="button" class="sort-btn btn-fact" data-action="sort-claim" data-claim-id="${cl.id}" data-category="fact">HARD METRIC</button>
                          <button type="button" class="sort-btn btn-spin" data-action="sort-claim" data-claim-id="${cl.id}" data-category="spin">VAGUE SPIN</button>
                        </div>
                      </div>`;
      }).join("")}
                </div>
              </div>

              <div class="headline-preview ${ready ? "ready" : ""}">
                <div class="section-kicker">PLAIN-ENGLISH HEADLINE</div>
                <div class="plain-headline-text">
                  ${ready || st.player.stamped ? escapeHtml(c.plainHeadline) : "Decode all spin phrases & sort all claims to unlock the fair headline..."}
                </div>
              </div>

              <button type="button" class="approve-btn ${ready ? "ready" : ""}" data-action="approve-copy" ${ready ? "" : "disabled"}>
                ${st.player.stamped ? "\u2713 SENT TO PRESS!" : ready ? "\u{1F534} SLAM APPROVED STAMP" : `DECODE ${st.player.decodedCount}/${st.player.totalSpinCount} \u2022 SORT ${st.player.sortedCount}/${st.player.totalClaimCount}`}
              </button>
            </div>
          </aside>
        </main>

        ${modalHtml}
      </div>
    `;
      this.root.innerHTML = html;
      this.timerEl = this.root.querySelector("#hud-clock");
    }
    renderTitleScreen() {
      const completedCount = Object.keys(this.engine.save.completedCases).length;
      const nextIdx = Math.min(CASES.length - 1, this.engine.save.unlockedCaseIndex);
      const hasProgress = completedCount > 0;
      return `
      <div class="title-overlay">
        <div class="masthead-card">
          <div class="masthead-edition">THE DAILY CLARITY \u2022 INVESTIGATIVE COPY DESK</div>
          <div class="masthead-rule"></div>
          <div class="masthead-hero">
            <div class="masthead-portrait">
              ${this.renderVancePortrait("welcome", "vance-title-avatar")}
            </div>
            <div class="masthead-copy">
              <h1 class="game-title">PRESS-ROOM <span style="white-space: nowrap;">DE-SPINNER</span></h1>
              <p class="game-subtitle">
                Translate glossy corporate &amp; political PR spin into plain, verifiable facts before the press deadline hits!
              </p>
              <div class="title-badges">
                <span class="t-badge">\u{1F50D} Plain-English Decoder Lens</span>
                <span class="t-badge">\u{1F4CA} Hard Metrics vs. Spin</span>
                <span class="t-badge">\u{1F534} 5 Newsroom Cases</span>
              </div>
            </div>
          </div>

          <div class="title-actions">
            <button type="button" class="primary-cta" data-action="start-shift" data-case-index="0">
              ${hasProgress ? "REPLAY FROM CASE 1" : "START SHIFT"}
            </button>
            ${hasProgress ? `<button type="button" class="secondary-cta" data-action="start-shift" data-case-index="${nextIdx}">
                    CONTINUE CASE ${nextIdx + 1}
                  </button>` : ""}
          </div>

          ${this.engine.save.highScore > 0 ? `<div class="title-stats">HIGH SCORE: <strong>${this.engine.save.highScore}</strong> \u2022 CASES CLEARED: <strong>${completedCount}/${CASES.length}</strong></div>` : `<div class="title-stats">Guided tutorial with Editor Vance \u2022 Built for sharp readers</div>`}
        </div>
      </div>
    `;
    }
    renderVanceDock() {
      const v = this.engine.vance;
      return `
      <div class="vance-dock">
        ${this.renderVancePortrait(v.mood, "vance-avatar")}
        <div class="vance-bubble">
          <div class="vance-badge">${escapeHtml(v.badge ?? "EDITOR VANCE")}</div>
          <p class="vance-text">${escapeHtml(v.text)}</p>
        </div>
      </div>
    `;
    }
    renderDecoderModal(spinId) {
      const c = this.engine.currentCase;
      const phrase = c.spinPhrases.find((p) => p.id === spinId);
      if (!phrase) return "";
      return `
      <div class="modal-backdrop">
        <div class="decoder-modal" role="dialog" aria-label="Plain-English De-Spinner Lens">
          <div class="decoder-header">
            <img src="assets/sprites/decoder_lens.png" class="decoder-icon" alt="" />
            <div class="decoder-title-wrap">
              <div class="decoder-kicker">PLAIN-ENGLISH DE-SPINNER LENS</div>
              <div class="decoder-original">\u201C${escapeHtml(phrase.original)}\u201D</div>
            </div>
            <button type="button" class="modal-close" data-action="close-spin" aria-label="Close">\u2715</button>
          </div>

          ${phrase.requiresSourceCheck && !this.engine.state.player.sourceChecked && c.sourceDoc ? `<div class="decoder-source-hint">
                  <span>\u{1F4A1} Want the exact numbers? Inspect the Primary Source first!</span>
                  <button type="button" class="mini-source-btn" data-action="toggle-source">OPEN SOURCE</button>
                </div>` : ""}

          <div class="decoder-prompt">Choose the accurate, fair plain-English translation:</div>
          <div class="decoder-choices">
            ${phrase.choices.map(
        (ch) => `
                <button type="button" class="choice-btn" data-action="choose-spin" data-spin-id="${spinId}" data-choice-id="${ch.id}">
                  <span class="choice-letter">${ch.id.toUpperCase()}</span>
                  <span class="choice-text">${escapeHtml(ch.text)}</span>
                </button>`
      ).join("")}
          </div>

          ${this.engine.lastFeedback && this.engine.lastFeedback.type === "bad" ? `<div class="decoder-feedback bad">${escapeHtml(this.engine.lastFeedback.text)}</div>` : ""}
        </div>
      </div>
    `;
    }
    renderSourceModal() {
      const doc = this.engine.currentCase.sourceDoc;
      if (!doc) return "";
      return `
      <div class="modal-backdrop">
        <div class="source-modal" role="dialog" aria-label="Primary Source Document">
          <div class="modal-top">
            <div>
              <div class="modal-kicker">${escapeHtml(doc.sourceLabel)}</div>
              <h2 class="modal-title">${escapeHtml(doc.title)}</h2>
            </div>
            <button type="button" class="modal-close" data-action="toggle-source" aria-label="Close">\u2715</button>
          </div>
          <div class="source-date">${escapeHtml(doc.date)}</div>
          <ul class="source-list">
            ${doc.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
          <div class="source-summary">${escapeHtml(doc.summaryNote)}</div>
          <button type="button" class="primary-cta small-cta" data-action="toggle-source">BACK TO COPY DESK</button>
        </div>
      </div>
    `;
    }
    renderConceptModal(conceptId) {
      const def = CONCEPTS[conceptId];
      return `
      <div class="modal-backdrop">
        <div class="concept-modal" role="dialog" aria-label="Media Literacy Concept">
          <div class="concept-header">
            ${this.renderVancePortrait("explain", "vance-concept-avatar")}
            <div>
              <div class="modal-kicker">${escapeHtml(def.tag)}</div>
              <h2 class="modal-title">${escapeHtml(def.title)}</h2>
            </div>
          </div>
          <p class="concept-def">${escapeHtml(def.plainDefinition)}</p>
          <div class="concept-compare">
            <div class="compare-box spin-box">
              <div class="compare-label">PR SPIN</div>
              <div class="compare-val">${escapeHtml(def.exampleSpin)}</div>
            </div>
            <div class="compare-arrow">\u2192</div>
            <div class="compare-box fact-box">
              <div class="compare-label">PLAIN REALITY</div>
              <div class="compare-val">${escapeHtml(def.exampleFact)}</div>
            </div>
          </div>
          <div class="concept-why"><strong>Why it matters:</strong> ${escapeHtml(def.whyItMatters)}</div>
          <button type="button" class="primary-cta small-cta" data-action="close-concept">GOT IT \u2014 BACK TO DESK</button>
        </div>
      </div>
    `;
    }
    renderGlossaryModal() {
      const all = Object.values(CONCEPTS);
      return `
      <div class="modal-backdrop">
        <div class="glossary-modal" role="dialog" aria-label="Media Literacy Glossary">
          <div class="modal-top">
            <div>
              <div class="modal-kicker">COPY-EDITOR FIELD GUIDE</div>
              <h2 class="modal-title">Media Literacy Glossary</h2>
            </div>
            <button type="button" class="modal-close" data-action="toggle-glossary" aria-label="Close">\u2715</button>
          </div>
          <div class="glossary-grid">
            ${all.map(
        (item) => `
                <div class="glossary-item">
                  <div class="glossary-tag">${escapeHtml(item.tag)}</div>
                  <div class="glossary-name">${escapeHtml(item.title)}</div>
                  <p class="glossary-desc">${escapeHtml(item.plainDefinition)}</p>
                </div>`
      ).join("")}
          </div>
        </div>
      </div>
    `;
    }
    renderCaseSelectModal() {
      return `
      <div class="modal-backdrop">
        <div class="cases-modal" role="dialog" aria-label="Select Press Release Case">
          <div class="modal-top">
            <div>
              <div class="modal-kicker">NEWSROOM ASSIGNMENTS</div>
              <h2 class="modal-title">Choose a Case</h2>
            </div>
            <button type="button" class="modal-close" data-action="toggle-cases" aria-label="Close">\u2715</button>
          </div>
          <div class="case-list">
            ${CASES.map((cs, idx) => {
        const res = this.engine.save.completedCases[cs.id];
        const isCurrent = idx === this.engine.state.player.caseIndex;
        return `
                <button type="button" class="case-row ${isCurrent ? "current" : ""}" data-action="start-shift" data-case-index="${idx}">
                  <div class="case-row-left">
                    <span class="case-num">CASE ${cs.caseNumber}</span>
                    <span class="case-name">${escapeHtml(cs.company)} \u2014 ${escapeHtml(cs.beat)}</span>
                  </div>
                  <span class="case-status">${res ? `GRADE ${res.grade} \u2022 ${res.accuracy}%` : isCurrent ? "ACTIVE" : "PLAY"}</span>
                </button>`;
      }).join("")}
          </div>
        </div>
      </div>
    `;
    }
    renderSummaryModal() {
      const c = this.engine.currentCase;
      const res = this.engine.lastCaseResult;
      const isFinalCase = this.engine.state.player.caseIndex >= CASES.length - 1;
      return `
      <div class="modal-backdrop">
        <div class="summary-modal" role="dialog" aria-label="Shift Summary">
          <div class="summary-top">
            <div>
              <div class="modal-kicker">EDITION APPROVED \u2022 CASE ${c.caseNumber} CLEARED</div>
              <h2 class="modal-title">${escapeHtml(c.plainHeadline)}</h2>
            </div>
            <div class="grade-badge grade-${res?.grade ?? "A"}">${res?.grade ?? "A"}</div>
          </div>

          <div class="summary-stats">
            <div class="stat-box">
              <div class="stat-label">SHIFT SCORE</div>
              <div class="stat-val">${res?.score ?? this.engine.state.score}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">ACCURACY</div>
              <div class="stat-val">${res?.accuracy ?? 100}%</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">TIME LEFT</div>
              <div class="stat-val">${formatTime(res?.timeRemaining ?? 0)}</div>
            </div>
          </div>

          <div class="recap-list">
            <div class="section-kicker">EUPHEMISMS TRANSLATED</div>
            ${c.spinPhrases.map(
        (sp) => `
                <div class="recap-row">
                  <span class="recap-spin">\u201C${escapeHtml(sp.original)}\u201D</span>
                  <span class="recap-arrow">\u2192</span>
                  <span class="recap-fact">${escapeHtml(sp.plainTruth)}</span>
                </div>`
      ).join("")}
          </div>

          <div class="takeaway-box">
            <strong>Press-Room Takeaway:</strong> ${escapeHtml(c.takeaway)}
          </div>

          <div class="summary-actions">
            <button type="button" class="secondary-cta" data-action="replay-case">REPLAY CASE</button>
            <button type="button" class="primary-cta" data-action="next-case">
              ${isFinalCase ? "PLAY SHIFT AGAIN" : `NEXT: CASE ${c.caseNumber + 1}`}
            </button>
          </div>
        </div>
      </div>
    `;
    }
    renderGameOverModal() {
      const c = this.engine.currentCase;
      return `
      <div class="modal-backdrop">
        <div class="summary-modal gameover-modal" role="dialog" aria-label="Press Deadline Missed">
          <div class="concept-header">
            ${this.renderVancePortrait("skeptical", "vance-concept-avatar")}
            <div>
              <div class="modal-kicker">DEADLINE MISSED</div>
              <h2 class="modal-title">The Presses Rolled Without Us!</h2>
            </div>
          </div>
          <p class="concept-def">
            Time ran out on <strong>${escapeHtml(c.company)}</strong>, so the unedited PR spin almost slipped into print. Ready to take another crack at it?
          </p>
          <div class="summary-actions">
            <button type="button" class="secondary-cta" data-action="go-title">TITLE DESK</button>
            <button type="button" class="primary-cta" data-action="replay-case">RETRY CASE ${c.caseNumber}</button>
          </div>
        </div>
      </div>
    `;
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const canvas = document.getElementById("desk-canvas");
    const uiRoot = document.getElementById("ui-root");
    if (!canvas || !uiRoot) {
      throw new Error("Missing #desk-canvas or #ui-root elements");
    }
    const sound = new SoundController();
    const scene = new DeskScene(canvas);
    const engine = new GameEngine(sound);
    new PressRoomUI(uiRoot, engine, sound);
    engine.on("lens", (payload) => {
      scene.setLensActive(payload.active);
    });
    engine.on("spark", (payload) => {
      scene.triggerDecodeSpark(payload?.clientX, payload?.clientY);
    });
    engine.on("stamp", (payload) => {
      scene.triggerStampSlam(payload?.clientX, payload?.clientY);
    });
    engine.on("wrong", () => {
      scene.triggerWrongShake();
    });
    await engine.initStorage();
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (engine.state.activeConceptId) engine.closeConceptPopup();
        else if (engine.state.activeSpinId) engine.closeSpin();
        else if (engine.state.sourceDrawerOpen) engine.toggleSourceDrawer(false);
        else if (engine.state.glossaryOpen) engine.toggleGlossary(false);
        else if (engine.state.caseSelectOpen) engine.toggleCaseSelect(false);
      } else if (e.key.toLowerCase() === "m" && engine.state.screen === "playing") {
        sound.toggleMute();
        engine.emit("change");
      }
    });
    window.game = {
      get state() {
        return engine.state;
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          engine.update(stepDt);
          scene.setUrgent(
            engine.state.screen === "playing" && !engine.state.player.stamped && engine.state.player.timeRemaining <= 20
          );
          scene.update(stepDt);
        }
        scene.render();
      },
      pause() {
        engine.pause();
      },
      resume() {
        engine.resume();
      },
      startShift(caseIndex) {
        engine.startShift(caseIndex);
      },
      openSpin(spinId) {
        engine.openSpin(spinId);
      },
      selectSpinChoice(spinId, choiceId) {
        engine.selectSpinChoice(spinId, choiceId);
      },
      sortClaim(claimId, category) {
        engine.sortClaim(claimId, category);
      },
      approveCopy() {
        engine.approveCopy();
      }
    };
    let lastTs = performance.now();
    const loop = (ts) => {
      const dt = Math.min(0.1, Math.max(0, (ts - lastTs) / 1e3));
      lastTs = ts;
      engine.update(dt);
      scene.setUrgent(
        engine.state.screen === "playing" && !engine.state.player.stamped && engine.state.player.timeRemaining <= 20
      );
      scene.update(dt);
      scene.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4LmpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2RhdGEvY2FzZXMudHMiLCAiLi4vc3JjL2dhbWUudHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnaGlnaGxpZ2h0J1xuICB8ICdsZW5zT3BlbidcbiAgfCAnY29ycmVjdCdcbiAgfCAnd3JvbmcnXG4gIHwgJ3N0YW1wJ1xuICB8ICdwYXBlcidcbiAgfCAndGljaydcbiAgfCAnZmFuZmFyZSc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgdW5sb2NrZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdwcmVzc19yb29tX2Rlc3Bpbm5lcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9uZXdzcm9vbV9iZ20ubXAzJyxcbiAgICAgIGhpZ2hsaWdodDogJ2Fzc2V0cy9hdWRpby9zZnhfaGlnaGxpZ2h0LndhdicsXG4gICAgICBsZW5zT3BlbjogJ2Fzc2V0cy9hdWRpby9zZnhfbGVuc19vcGVuLndhdicsXG4gICAgICBjb3JyZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9jb3JyZWN0LndhdicsXG4gICAgICB3cm9uZzogJ2Fzc2V0cy9hdWRpby9zZnhfd3Jvbmcud2F2JyxcbiAgICAgIHN0YW1wOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdGFtcC53YXYnLFxuICAgICAgcGFwZXI6ICdhc3NldHMvYXVkaW8vc2Z4X3BhcGVyLndhdicsXG4gICAgICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gICAgICBmYW5mYXJlOiAnYXNzZXRzL2F1ZGlvL3NmeF9mYW5mYXJlLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRQbGF5QmdtKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkge1xuICAgICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG4gICAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICB2b2lkIHRoaXMucHJlbG9hZCgpLnRoZW4oKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI2LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI2LCBmYWRlTXM6IDMwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSB7XG4gICAgICB0aGlzLnVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB9XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwge1xuICAgICAgdm9sdW1lOiBvcHRzPy52b2x1bWUgPz8gMC43NSxcbiAgICAgIHJhdGU6IG9wdHM/LnJhdGUgPz8gMSxcbiAgICAgIGppdHRlcjogb3B0cz8uaml0dGVyID8/IDAuMDQsXG4gICAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEJ1cnN0UGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBhbHBoYTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgcm90OiBudW1iZXI7XG4gIHZyb3Q6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNob2NrUmluZyB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpbmVXaWR0aDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgRGVza1NjZW5lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJnSW1nOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGJnUmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgc2hha2VUaW1lID0gMDtcbiAgcHJpdmF0ZSBzaGFrZVN0cmVuZ3RoID0gMDtcbiAgcHJpdmF0ZSBsZW5zR2xvdyA9IDA7XG4gIHByaXZhdGUgbGVuc1RhcmdldFggPSAwLjU7XG4gIHByaXZhdGUgbGVuc1RhcmdldFkgPSAwLjU7XG4gIHByaXZhdGUgdXJnZW50TW9kZSA9IGZhbHNlO1xuXG4gIHByaXZhdGUgbW90ZXM6IER1c3RNb3RlW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IEJ1cnN0UGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHJpbmdzOiBTaG9ja1JpbmdbXSA9IFtdO1xuICBwcml2YXRlIG9uUmVzaXplQm91bmQ6ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLmJnSW1nID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnUmVhZHkgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5iZ0ltZy5zcmMgPSAnYXNzZXRzL2JhY2tncm91bmRzL2Rlc2tfYmcucG5nJztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjg7IGkrKykge1xuICAgICAgdGhpcy5tb3Rlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDA4LFxuICAgICAgICB2eTogLTAuMDA0IC0gTWF0aC5yYW5kb20oKSAqIDAuMDA3LFxuICAgICAgICByOiAxLjIgKyBNYXRoLnJhbmRvbSgpICogMi4yLFxuICAgICAgICBhbHBoYTogMC4xNCArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gKCkgPT4gdGhpcy5yZXNpemUoKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gIH1cblxuICBzZXRMZW5zQWN0aXZlKGFjdGl2ZTogYm9vbGVhbiwgbm9ybVggPSAwLjUsIG5vcm1ZID0gMC40NSk6IHZvaWQge1xuICAgIHRoaXMubGVuc0dsb3cgPSBhY3RpdmUgPyAxIDogMDtcbiAgICB0aGlzLmxlbnNUYXJnZXRYID0gbm9ybVg7XG4gICAgdGhpcy5sZW5zVGFyZ2V0WSA9IG5vcm1ZO1xuICB9XG5cbiAgc2V0VXJnZW50KHVyZ2VudDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudXJnZW50TW9kZSA9IHVyZ2VudDtcbiAgfVxuXG4gIHRyaWdnZXJEZWNvZGVTcGFyayhjbGllbnRYPzogbnVtYmVyLCBjbGllbnRZPzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgeCA9IGNsaWVudFggPz8gdGhpcy53aWR0aCAqIDAuNDI7XG4gICAgY29uc3QgeSA9IGNsaWVudFkgPz8gdGhpcy5oZWlnaHQgKiAwLjQ4O1xuICAgIGNvbnN0IGNvbG9ycyA9IFsnIzJkZDRiZicsICcjMzhiZGY4JywgJyNmYmJmMjQnLCAnI2ZlZjNjNyddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTg7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyAxOCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMzU7XG4gICAgICBjb25zdCBzcGQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxNDA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkIC0gMjAsXG4gICAgICAgIHNpemU6IDMgKyBNYXRoLnJhbmRvbSgpICogNCxcbiAgICAgICAgY29sb3I6IGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0sXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuMyxcbiAgICAgICAgcm90OiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSxcbiAgICAgICAgdnJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOCxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDEyLFxuICAgICAgbWF4UmFkaXVzOiAxMTAsXG4gICAgICBjb2xvcjogJyMyZGQ0YmYnLFxuICAgICAgYWxwaGE6IDAuNzUsXG4gICAgICBsaW5lV2lkdGg6IDMuNSxcbiAgICB9KTtcbiAgfVxuXG4gIHRyaWdnZXJTdGFtcFNsYW0oY2xpZW50WD86IG51bWJlciwgY2xpZW50WT86IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHggPSBjbGllbnRYID8/IHRoaXMud2lkdGggKiAwLjQ1O1xuICAgIGNvbnN0IHkgPSBjbGllbnRZID8/IHRoaXMuaGVpZ2h0ICogMC41MjtcbiAgICB0aGlzLnNoYWtlVGltZSA9IDAuMzg7XG4gICAgdGhpcy5zaGFrZVN0cmVuZ3RoID0gMTA7XG5cbiAgICBjb25zdCBjb2xvcnMgPSBbJyNkYzI2MjYnLCAnI2I5MWMxYycsICcjZWY0NDQ0JywgJyM5OTFiMWInLCAnI2ZiYmYyNCddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzY7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gOTAgKyBNYXRoLnJhbmRvbSgpICogMjYwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCAtIDMwLFxuICAgICAgICBzaXplOiA0ICsgTWF0aC5yYW5kb20oKSAqIDcsXG4gICAgICAgIGNvbG9yOiBjb2xvcnNbaSAlIGNvbG9ycy5sZW5ndGhdLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC43ICsgTWF0aC5yYW5kb20oKSAqIDAuNCxcbiAgICAgICAgcm90OiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSxcbiAgICAgICAgdnJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTAsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgcmFkaXVzOiAyMCxcbiAgICAgIG1heFJhZGl1czogMjEwLFxuICAgICAgY29sb3I6ICcjZGMyNjI2JyxcbiAgICAgIGFscGhhOiAwLjg1LFxuICAgICAgbGluZVdpZHRoOiA2LFxuICAgIH0pO1xuICB9XG5cbiAgdHJpZ2dlcldyb25nU2hha2UoKTogdm9pZCB7XG4gICAgdGhpcy5zaGFrZVRpbWUgPSAwLjIyO1xuICAgIHRoaXMuc2hha2VTdHJlbmd0aCA9IDU7XG4gIH1cblxuICB1cGRhdGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcbiAgICBpZiAodGhpcy5zaGFrZVRpbWUgPiAwKSB7XG4gICAgICB0aGlzLnNoYWtlVGltZSA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lIC0gZHQpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBtLnggKz0gbS52eCAqIGR0O1xuICAgICAgbS55ICs9IG0udnkgKiBkdDtcbiAgICAgIGlmIChtLnkgPCAtMC4wMikge1xuICAgICAgICBtLnkgPSAxLjAyO1xuICAgICAgICBtLnggPSBNYXRoLnJhbmRvbSgpO1xuICAgICAgfVxuICAgICAgaWYgKG0ueCA8IC0wLjAyKSBtLnggPSAxLjAyO1xuICAgICAgaWYgKG0ueCA+IDEuMDIpIG0ueCA9IC0wLjAyO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eSArPSAyNjAgKiBkdDtcbiAgICAgIHAudnggKj0gMC45NjtcbiAgICAgIHAucm90ICs9IHAudnJvdCAqIGR0O1xuICAgICAgcC5hbHBoYSA9IDEgLSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpbmdzW2ldO1xuICAgICAgci5yYWRpdXMgKz0gKHIubWF4UmFkaXVzIC0gci5yYWRpdXMpICogTWF0aC5taW4oMSwgZHQgKiA4KTtcbiAgICAgIHIuYWxwaGEgLT0gZHQgKiAxLjY1O1xuICAgICAgaWYgKHIuYWxwaGEgPD0gMCkge1xuICAgICAgICB0aGlzLnJpbmdzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIGxldCBveCA9IDA7XG4gICAgbGV0IG95ID0gMDtcbiAgICBpZiAodGhpcy5zaGFrZVRpbWUgPiAwKSB7XG4gICAgICBjb25zdCBtYWcgPSB0aGlzLnNoYWtlU3RyZW5ndGggKiAodGhpcy5zaGFrZVRpbWUgLyAwLjM4KTtcbiAgICAgIG94ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogbWFnICogMjtcbiAgICAgIG95ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogbWFnICogMjtcbiAgICAgIGN0eC50cmFuc2xhdGUob3gsIG95KTtcbiAgICB9XG5cbiAgICAvLyBGYWxsYmFjayByaWNoIG1haG9nYW55IGdyYWRpZW50IHdoaWxlIGltYWdlIGxvYWRzXG4gICAgY29uc3Qgd29vZEdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLndpZHRoICogMC43OCxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC4xNCxcbiAgICAgIDMwLFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC41LFxuICAgICAgTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC45XG4gICAgKTtcbiAgICB3b29kR3JhZC5hZGRDb2xvclN0b3AoMCwgJyM1YTM4MjInKTtcbiAgICB3b29kR3JhZC5hZGRDb2xvclN0b3AoMC40NSwgJyMzYjIyMTQnKTtcbiAgICB3b29kR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMxZDEwMDknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gd29vZEdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KC0xNiwgLTE2LCB0aGlzLndpZHRoICsgMzIsIHRoaXMuaGVpZ2h0ICsgMzIpO1xuXG4gICAgLy8gRHJhdyBnZW5lcmF0ZWQgcHJlc3Mtcm9vbSBkZXNrIGJhY2tncm91bmQgY292ZXItZml0dGVkXG4gICAgaWYgKHRoaXMuYmdSZWFkeSAmJiB0aGlzLmJnSW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IGltZ1cgPSB0aGlzLmJnSW1nLm5hdHVyYWxXaWR0aDtcbiAgICAgIGNvbnN0IGltZ0ggPSB0aGlzLmJnSW1nLm5hdHVyYWxIZWlnaHQ7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KFxuICAgICAgICAodGhpcy53aWR0aCArIDI0KSAvIGltZ1csXG4gICAgICAgICh0aGlzLmhlaWdodCArIDI0KSAvIGltZ0hcbiAgICAgICk7XG4gICAgICBjb25zdCBkcmF3VyA9IGltZ1cgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRyYXdIID0gaW1nSCAqIHNjYWxlO1xuICAgICAgY29uc3QgZHggPSAodGhpcy53aWR0aCAtIGRyYXdXKSAqIDAuNTtcbiAgICAgIGNvbnN0IGR5ID0gKHRoaXMuaGVpZ2h0IC0gZHJhd0gpICogMC41O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1nLCBkeCwgZHksIGRyYXdXLCBkcmF3SCk7XG4gICAgfVxuXG4gICAgLy8gV2FybSBiYW5rZXIncyBsYW1wIGdsb3cgYnJlYXRoaW5nIGZyb20gdG9wLXJpZ2h0XG4gICAgY29uc3QgbGFtcFB1bHNlID0gMC4yMiArIE1hdGguc2luKHRoaXMudGltZSAqIDEuNikgKiAwLjA0O1xuICAgIGNvbnN0IGxhbXBHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy53aWR0aCAqIDAuODYsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuMTIsXG4gICAgICAxMCxcbiAgICAgIHRoaXMud2lkdGggKiAwLjgyLFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjIsXG4gICAgICBNYXRoLm1heCh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjYyXG4gICAgKTtcbiAgICBsYW1wR3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjU1LCAyMjQsIDEzMCwgJHtsYW1wUHVsc2V9KWApO1xuICAgIGxhbXBHcmFkLmFkZENvbG9yU3RvcCgwLjQ1LCBgcmdiYSg0NSwgMTY4LCAxMjAsICR7bGFtcFB1bHNlICogMC4zNX0pYCk7XG4gICAgbGFtcEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDAsIDAsIDAsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGxhbXBHcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyBTdWJ0bGUgZGFyayB2aWduZXR0ZSBmb3IgY3Jpc3AgcGFwZXIvVUkgY29udHJhc3RcbiAgICBjb25zdCB2aWcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjUsXG4gICAgICBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjI4LFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC41LFxuICAgICAgTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC43OFxuICAgICk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgxNSwgOSwgNSwgMC4xMiknKTtcbiAgICB2aWcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEwLCA2LCAzLCAwLjU2KScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB2aWc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIFVyZ2VudCBkZWFkbGluZSBwdWxzZSBhbG9uZyBlZGdlcyB3aGVuIDwgMjBzXG4gICAgaWYgKHRoaXMudXJnZW50TW9kZSkge1xuICAgICAgY29uc3QgdXJnQWxwaGEgPSAwLjA4ICsgTWF0aC5hYnMoTWF0aC5zaW4odGhpcy50aW1lICogNSkpICogMC4xNDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDIzOSwgNjgsIDY4LCAke3VyZ0FscGhhfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE4O1xuICAgICAgY3R4LnN0cm9rZVJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBEZS1TcGlubmVyIExlbnMgc3VidGxlIGN5YW4gaGFsb1xuICAgIGlmICh0aGlzLmxlbnNHbG93ID4gMC4wMSkge1xuICAgICAgY29uc3QgbHggPSB0aGlzLndpZHRoICogdGhpcy5sZW5zVGFyZ2V0WDtcbiAgICAgIGNvbnN0IGx5ID0gdGhpcy5oZWlnaHQgKiB0aGlzLmxlbnNUYXJnZXRZO1xuICAgICAgY29uc3QgciA9IDEzMCArIE1hdGguc2luKHRoaXMudGltZSAqIDQpICogMTQ7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGx4LCBseSwgMTIsIGx4LCBseSwgcik7XG4gICAgICBnLmFkZENvbG9yU3RvcCgwLCAncmdiYSg0NSwgMjEyLCAxOTEsIDAuMjApJyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSg0NSwgMjEyLCAxOTEsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobHgsIGx5LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIEZsb2F0aW5nIHdhcm0gZHVzdCBtb3Rlc1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBjb25zdCB0d2lua2xlID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiAyICsgbS5waGFzZSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjU1LCAyMzIsIDE3NSwgJHttLmFscGhhICogdHdpbmtsZX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobS54ICogdGhpcy53aWR0aCwgbS55ICogdGhpcy5oZWlnaHQsIG0uciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBTaG9jayByaW5nc1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJpbmdzKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gci5jb2xvcjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWF4KDAsIHIuYWxwaGEpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHIubGluZVdpZHRoO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhyLngsIHIueSwgci5yYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gSW5rIC8gU3BhcmsgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShwLngsIHAueSk7XG4gICAgICBjdHgucm90YXRlKHAucm90KTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWF4KDAsIHAuYWxwaGEpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguZmlsbFJlY3QoLXAuc2l6ZSAqIDAuNSwgLXAuc2l6ZSAqIDAuNSwgcC5zaXplLCBwLnNpemUpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCB7IENhc2VEYXRhLCBDb25jZXB0RGVmLCBDb25jZXB0SWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPENvbmNlcHRJZCwgQ29uY2VwdERlZj4gPSB7XG4gIGV1cGhlbWlzbToge1xuICAgIGlkOiAnZXVwaGVtaXNtJyxcbiAgICB0aXRsZTogJ0V1cGhlbWlzbScsXG4gICAgdGFnOiAnUFIgU1BJTiBUT09MJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBwb2xpdGUsIHNvZnQsIG9yIGZhbmN5LXNvdW5kaW5nIHBocmFzZSB1c2VkIHRvIGRpc2d1aXNlIGhhcnNoLCB1bnBvcHVsYXIsIG9yIGVtYmFycmFzc2luZyBuZXdzLicsXG4gICAgZXhhbXBsZVNwaW46ICdcIlN0cmF0ZWdpYyB3b3JrZm9yY2UgcmlnaHRzaXppbmdcIicsXG4gICAgZXhhbXBsZUZhY3Q6ICdcIkxheWluZyBvZmYgMTgwIGVtcGxveWVlc1wiJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnVHJhbnNsYXRpbmcgZXVwaGVtaXNtcyBpbnRvIGV2ZXJ5ZGF5IHdvcmRzIGhlbHBzIHJlYWRlcnMgdW5kZXJzdGFuZCB3aGF0IGFjdHVhbGx5IGhhcHBlbmVkLicsXG4gIH0sXG4gIGhhcmRfbWV0cmljOiB7XG4gICAgaWQ6ICdoYXJkX21ldHJpYycsXG4gICAgdGl0bGU6ICdIYXJkIE1ldHJpYyB2cy4gVmFndWUgU3BpbicsXG4gICAgdGFnOiAnRkFDVC1DSEVDS0lORycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgSGFyZCBNZXRyaWMgaXMgYSBzcGVjaWZpYyBudW1iZXIsIGRhdGUsIG9yIHZlcmlmaWFibGUgZmFjdCB5b3UgY2FuIGNoZWNrLiBWYWd1ZSBTcGluIHVzZXMgdXBiZWF0IGJ1enp3b3JkcyB3aXRoIG5vIHByb29mLicsXG4gICAgZXhhbXBsZVNwaW46ICdcIldvcmxkLWNsYXNzIGlubm92YXRpb24gbW9tZW50dW1cIicsXG4gICAgZXhhbXBsZUZhY3Q6ICdcIk9wZXJhdGluZyBjb3N0cyByb3NlIDE0JSBzaW5jZSBNYXJjaFwiJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnRmFpciByZXBvcnRpbmcgbGVhZHMgd2l0aCBjaGVja2FibGUgZmFjdHMgYW5kIGxlYXZlcyBlbXB0eSBzbG9nYW5zIG9uIHRoZSBjdXR0aW5nLXJvb20gZmxvb3IuJyxcbiAgfSxcbiAgcGFzc2l2ZV92b2ljZToge1xuICAgIGlkOiAncGFzc2l2ZV92b2ljZScsXG4gICAgdGl0bGU6ICdQYXNzaXZlIFZvaWNlIChIaWRpbmcgV2hvIEFjdGVkKScsXG4gICAgdGFnOiAnTEFOR1VBR0UgVFJJQ0snLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdXcml0aW5nIGEgc2VudGVuY2Ugc28gdGhlIGFjdGlvbiBoYXBwZW5zIFwiYnkgaXRzZWxmXCIgd2l0aG91dCBuYW1pbmcgdGhlIHBlcnNvbiBvciBvcmdhbml6YXRpb24gcmVzcG9uc2libGUuJyxcbiAgICBleGFtcGxlU3BpbjogJ1wiU2VydmljZSBkZWxheXMgd2VyZSBleHBlcmllbmNlZCBieSBjb21tdXRlcnNcIicsXG4gICAgZXhhbXBsZUZhY3Q6ICdcIk1ldHJvTG9vcCBkZWxheWVkIDQyJSBvZiBtb3JuaW5nIHRyYWluc1wiJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnQXNraW5nIFwiV2hvIGRpZCB0aGlzP1wiIHJldmVhbHMgYWNjb3VudGFiaWxpdHkgdGhhdCBQUiB3cml0ZXJzIG9mdGVuIHRyeSB0byBibHVyLicsXG4gIH0sXG4gIHNocmlua2ZsYXRpb246IHtcbiAgICBpZDogJ3Nocmlua2ZsYXRpb24nLFxuICAgIHRpdGxlOiAnU2hyaW5rZmxhdGlvbiBGcmFtaW5nJyxcbiAgICB0YWc6ICdDT05TVU1FUiBMSVRFUkFDWScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ01ha2luZyBhIHByb2R1Y3QgcGFja2FnZSBzbWFsbGVyIHdoaWxlIGtlZXBpbmcgdGhlIHByaWNlIHRoZSBzYW1lXHUyMDE0dGhlbiBjYWxsaW5nIGl0IGEgXCJoYW5keSBuZXcgc2l6ZVwiIGluIGEgcHJlc3MgcmVsZWFzZS4nLFxuICAgIGV4YW1wbGVTcGluOiAnXCJTdHJlYW1saW5lZCBwb2NrZXQtZnJpZW5kbHkgcG9ydGlvbiBoYXJtb255XCInLFxuICAgIGV4YW1wbGVGYWN0OiAnXCIyNSUgZmV3ZXIgY2hpcHMgZm9yIHRoZSBzYW1lICQ0LjUwIHByaWNlXCInLFxuICAgIHdoeUl0TWF0dGVyczpcbiAgICAgICdDaGVja2luZyB1bml0IHdlaWdodCBhbmQgcHJpY2UgcmV2ZWFscyBoaWRkZW4gY29zdCBpbmNyZWFzZXMgdGhhdCBjYXRjaHkgcGFja2FnaW5nIGhpZGVzLicsXG4gIH0sXG4gIHNvdXJjZV9jaGVjazoge1xuICAgIGlkOiAnc291cmNlX2NoZWNrJyxcbiAgICB0aXRsZTogJ0Nyb3NzLUNoZWNraW5nIFByaW1hcnkgU291cmNlcycsXG4gICAgdGFnOiAnTkVXU1JPT00gVE9PTCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0NvbXBhcmluZyBhIHByZXNzIHJlbGVhc2UgYWdhaW5zdCBpbmRlcGVuZGVudCByZWNvcmRzXHUyMDE0bGlrZSBudXRyaXRpb24gbGFiZWxzLCBwdWJsaWMgZmlsaW5ncywgb3IgYnVkZ2V0IHRhYmxlcy4nLFxuICAgIGV4YW1wbGVTcGluOiAnXCJNaW5vciBhZGp1c3RtZW50IHRvIHBhY2thZ2Ugc3BlY3NcIicsXG4gICAgZXhhbXBsZUZhY3Q6ICdMYWJlbCBBcmNoaXZlOiBOZXQgd2VpZ2h0IGRyb3BwZWQgZnJvbSAxMiBveiB0byA5IG96JyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnQSBwcmVzcyByZWxlYXNlIGlzIG9ubHkgb25lIHNpZGUgb2YgdGhlIHN0b3J5LiBSZWFsIGNvcHkgZWRpdG9ycyB2ZXJpZnkgY2xhaW1zIGFnYWluc3QgcHJpbWFyeSBkb2N1bWVudHMuJyxcbiAgfSxcbiAgZ3JlZW53YXNoaW5nOiB7XG4gICAgaWQ6ICdncmVlbndhc2hpbmcnLFxuICAgIHRpdGxlOiAnR3JlZW53YXNoaW5nJyxcbiAgICB0YWc6ICdQUiBTUElOIFRPT0wnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdVc2luZyBuYXR1cmUgd29yZHMgYW5kIGVjby1mcmllbmRseSBpbWFnZXJ5IHRvIG1ha2UgYSBjb21wYW55IGxvb2sgZ3JlZW5lciB0aGFuIGl0cyBhY3R1YWwgZW52aXJvbm1lbnRhbCByZWNvcmQuJyxcbiAgICBleGFtcGxlU3BpbjogJ1wiTmF0dXJlLWluc3BpcmVkIGNhcmJvbiBoYXJtb255IGluaXRpYXRpdmVcIicsXG4gICAgZXhhbXBsZUZhY3Q6ICdcIk9ubHkgNiUgb2YgcG93ZXIgY2FtZSBmcm9tIHNvbGFyOyBjb2FsIHJvc2UgOSVcIicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ0xvb2sgcGFzdCBncmVlbiBidXp6d29yZHMgYW5kIGNoZWNrIG1lYXN1cmFibGUgcGVyY2VudGFnZXMgYW5kIG9mZmljaWFsIGVtaXNzaW9ucyByZXBvcnRzLicsXG4gIH0sXG4gIGNoZXJyeV9waWNraW5nOiB7XG4gICAgaWQ6ICdjaGVycnlfcGlja2luZycsXG4gICAgdGl0bGU6ICdDaGVycnktUGlja2luZyAmIEZyYW1pbmcnLFxuICAgIHRhZzogJ0RBVEEgTElURVJBQ1knLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdTcG90bGlnaHRpbmcgb25lIHNtYWxsIHBvc2l0aXZlIG51bWJlciB3aGlsZSBoaWRpbmcgYSBtdWNoIGxhcmdlciBjdXQgb3IgbmVnYXRpdmUgaW1wYWN0IGluIHRoZSBmaW5lIHByaW50LicsXG4gICAgZXhhbXBsZVNwaW46ICdcIjEwMCUgaW5jcmVhc2UgaW4gZGlnaXRhbCB0YWJsZXQgbGljZW5zZXMhXCInLFxuICAgIGV4YW1wbGVGYWN0OiAnXCJDdXQgJDQyMCwwMDAgZnJvbSBzY2hvb2wgbGlicmFyaWVzIGFuZCBhcnQgY2xhc3Nlc1wiJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnUGVyY2VudGFnZXMgd2l0aG91dCB0b3RhbHMgY2FuIG1pc2xlYWQgcmVhZGVycy4gQWx3YXlzIGNvbXBhcmUgdGhlIGZ1bGwgYnVkZ2V0IHNpZGUgYnkgc2lkZS4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENBU0VTOiBDYXNlRGF0YVtdID0gW1xuICB7XG4gICAgaWQ6ICdjYXNlLTEtY2xvdWRzcHJvdXQnLFxuICAgIGNhc2VOdW1iZXI6IDEsXG4gICAgYmVhdDogJ1RFQ0ggU1RBUlRVUCcsXG4gICAgY29tcGFueTogJ0Nsb3VkU3Byb3V0IFRlY2hub2xvZ2llcycsXG4gICAgY29tcGFueVRhZ2xpbmU6ICdQUkVTUyBPRkZJQ0UgXHUyMDIyIFNJTElDT04gSEFSQk9SJyxcbiAgICByZWxlYXNlRGF0ZTogJ09DVCAxNCBcdTIwMjIgRk9SIElNTUVESUFURSBSRUxFQVNFJyxcbiAgICBwckhlYWRsaW5lOiAnQ2xvdWRTcHJvdXQgVW52ZWlscyBBZ2lsZSBGdXR1cmUtUmVhZHkgUmVzdHJ1Y3R1cmluZycsXG4gICAgcGxhaW5IZWFkbGluZTogJ0Nsb3VkU3Byb3V0IExheXMgT2ZmIDE4MCBTdGFmZiBhbmQgQ2FuY2VscyBGcmVlIEFwcCBUaWVyJyxcbiAgICBkZWFkbGluZVNlY29uZHM6IDE4MCxcbiAgICBpc1R1dG9yaWFsOiB0cnVlLFxuICAgIGludHJvQ29uY2VwdHM6IFsnZXVwaGVtaXNtJ10sXG4gICAgdmFuY2VJbnRybzpcbiAgICAgICdXZWxjb21lIHRvIHRoZSBjb3B5IGRlc2ssIHJvb2tpZSEgQ2xvdWRTcHJvdXQganVzdCBzZW50IG92ZXIgYSBzaGlueSBwcmVzcyByZWxlYXNlLiBUYXAgdGhlIGZpcnN0IGdsb3dpbmcgcGhyYXNlIHRvIGZpcmUgdXAgdGhlIERlLVNwaW5uZXIgTGVucy4nLFxuICAgIHZhbmNlTWlkSGludDpcbiAgICAgICdOaWNlIHRyYW5zbGF0aW9uISBOb3cgZmluaXNoIGRlY29kaW5nIHRoZSBnbG93aW5nIHNwaW4gcGhyYXNlcywgdGhlbiBzb3J0IHRoZSBjbGFpbXMgb24geW91ciBDbGlwYm9hcmQgaW50byBIYXJkIE1ldHJpY3MgdnMuIFZhZ3VlIFNwaW4uJyxcbiAgICB2YW5jZVJlYWR5OlxuICAgICAgJ1NoYXJwIGNvcHkhIEV2ZXJ5IGV1cGhlbWlzbSBpcyBkZWNvZGVkIGFuZCB5b3VyIGZhY3RzIGFyZSBzb3J0ZWQuIFNsYW0gdGhhdCByZWQgQVBQUk9WRUQgc3RhbXAgdG8gc2VuZCBpdCB0byBwcmludCEnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgIFtcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICd0ZXh0JyxcbiAgICAgICAgICB0ZXh0OiAnVG8gYWNjZWxlcmF0ZSBvdXIgbmV4dCBjaGFwdGVyIG9mIHN5bmVyZ3ksIENsb3VkU3Byb3V0IGlzIGxhdW5jaGluZyBhICcsXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3NwaW4nLCBzcGluSWQ6ICdjMS1zMScgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICd0ZXh0JyxcbiAgICAgICAgICB0ZXh0OiAnIGFmZmVjdGluZyAxODAgZnVsbC10aW1lIGVtcGxveWVlcyBhY3Jvc3MgZW5naW5lZXJpbmcgYW5kIGN1c3RvbWVyIHN1cHBvcnQgZWZmZWN0aXZlIEZyaWRheS4nLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIFtcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICd0ZXh0JyxcbiAgICAgICAgICB0ZXh0OiAnSW4gYWRkaXRpb24sIG91ciBiZWxvdmVkIFN0YXJ0ZXIgQXBwIHdpbGwgdW5kZXJnbyBhICcsXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3NwaW4nLCBzcGluSWQ6ICdjMS1zMicgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICd0ZXh0JyxcbiAgICAgICAgICB0ZXh0OiAnIG9uIE5vdmVtYmVyIDEsIG1vdmluZyBhbGwgNDUsMDAwIHN0dWRlbnQgdXNlcnMgb250byB0aGUgJDEyL21vbnRoIFBybyBQbGFuLiBMZWFkZXJzaGlwIHJlbWFpbnMgY29tbWl0dGVkIHRvICcsXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3NwaW4nLCBzcGluSWQ6ICdjMS1zMycgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICd0ZXh0JyxcbiAgICAgICAgICB0ZXh0OiAnIGFzIHF1YXJ0ZXJseSBvcGVyYXRpbmcgY29zdHMgY2xpbWJlZCAxNCUgdGhpcyB5ZWFyLicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIF0sXG4gICAgc3BpblBocmFzZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMS1zMScsXG4gICAgICAgIG9yaWdpbmFsOiAnc3RyYXRlZ2ljIHdvcmtmb3JjZSByaWdodHNpemluZycsXG4gICAgICAgIHBsYWluVHJ1dGg6ICdsYXlpbmcgb2ZmIDE4MCB3b3JrZXJzJyxcbiAgICAgICAgY29uY2VwdElkOiAnZXVwaGVtaXNtJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYScsXG4gICAgICAgICAgICB0ZXh0OiAnbGF5aW5nIG9mZiAxODAgd29ya2VycycsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1Nwb3Qgb24hIFwiV29ya2ZvcmNlIHJpZ2h0c2l6aW5nXCIgaXMgY2xhc3NpYyBjb3Jwb3JhdGUgc3BpbiBmb3IgbGF5b2Zmcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiJyxcbiAgICAgICAgICAgIHRleHQ6ICdyZWJhbGFuY2luZyB0ZWFtIHN5bmVyZ3kgZm9yIGdyb3d0aCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdzdGlsbF9zcGluJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnQ2FyZWZ1bFx1MjAxNHRoYXQgaXMgc3RpbGwgdmFndWUgUFIgc3BpbiEgUGljayB0aGUgcGxhaW4tRW5nbGlzaCByZWFsaXR5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MnLFxuICAgICAgICAgICAgdGV4dDogJ3NodXR0aW5nIGRvd24gdGhlIGVudGlyZSBjb21wYW55IGZvcmV2ZXInLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhZ2dlcmF0ZWQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUb28gZmFyISBHb29kIHJlcG9ydGluZyBpcyBhY2N1cmF0ZSBhbmQgZmFpclx1MjAxNHRoZXkgYXJlIGN1dHRpbmcgMTgwIGpvYnMsIG5vdCBjbG9zaW5nIGNvbXBsZXRlbHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMS1zMicsXG4gICAgICAgIG9yaWdpbmFsOiAncGxhbm5lZCBsZWdhY3kgc3Vuc2V0dGluZycsXG4gICAgICAgIHBsYWluVHJ1dGg6ICdjYW5jZWxpbmcgdGhlIGZyZWUgYXBwJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYScsXG4gICAgICAgICAgICB0ZXh0OiAndXBncmFkaW5nIHRoZSBhcHAgd2l0aCBzdW5zZXQgdGhlbWVzJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ3N0aWxsX3NwaW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdcIlN1bnNldHRpbmdcIiBoYXMgbm90aGluZyB0byBkbyB3aXRoIHZpc3VhbCB0aGVtZXNcdTIwMTRpdCBtZWFucyBzaHV0dGluZyBhIHByb2R1Y3QgZG93bi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiJyxcbiAgICAgICAgICAgIHRleHQ6ICdjYW5jZWxpbmcgdGhlIGZyZWUgYXBwJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnQmluZ28hIFwiTGVnYWN5IHN1bnNldHRpbmdcIiBtZWFucyBkaXNjb250aW51aW5nIGEgcHJvZHVjdCBvciBzZXJ2aWNlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MnLFxuICAgICAgICAgICAgdGV4dDogJ2Jhbm5pbmcgc3R1ZGVudHMgZnJvbSB1c2luZyBjb21wdXRlcnMnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhZ2dlcmF0ZWQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdTdGljayBzdHJpY3RseSB0byB3aGF0IHRoZSBmYWN0cyBzdXBwb3J0XHUyMDE0dGhleSBhcmUgZW5kaW5nIHRoZSBmcmVlIHBsYW4sIG5vdCBiYW5uaW5nIGNvbXB1dGVycy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLXMzJyxcbiAgICAgICAgb3JpZ2luYWw6ICd1bmxvY2tpbmcgc3Rha2Vob2xkZXIgdmFsdWUnLFxuICAgICAgICBwbGFpblRydXRoOiAnYm9vc3RpbmcgaW52ZXN0b3IgcHJvZml0cycsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EnLFxuICAgICAgICAgICAgdGV4dDogJ2dpdmluZyBmcmVlIHJld2FyZHMgdG8gZXZlcnkgY3VzdG9tZXInLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnc3RpbGxfc3BpbicsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0N1c3RvbWVycyBhcmUgYWN0dWFsbHkgcGF5aW5nIG1vcmUgaGVyZVx1MjAxNGxvb2sgYXQgd2hvIGJlbmVmaXRzIGZpbmFuY2lhbGx5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2InLFxuICAgICAgICAgICAgdGV4dDogJ3NlY3JldGx5IGhvYXJkaW5nIGdvbGQgaW4gYSB2YXVsdCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFnZ2VyYXRlZCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0tlZXAgaXQgZ3JvdW5kZWQhIEZhaXIgZWRpdG9ycyBhdm9pZCB3aWxkIGd1ZXNzZXMgYW5kIHN0aWNrIHRvIHBsYWluIG1lYW5pbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYycsXG4gICAgICAgICAgICB0ZXh0OiAnYm9vc3RpbmcgaW52ZXN0b3IgcHJvZml0cycsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0V4YWN0bHkgcmlnaHQhIFwiVW5sb2NraW5nIHN0YWtlaG9sZGVyIHZhbHVlXCIgdXN1YWxseSBtZWFucyByYWlzaW5nIHByb2ZpdCBtYXJnaW5zIGZvciBzaGFyZWhvbGRlcnMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNsYWltczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MxLWNsMScsXG4gICAgICAgIHRleHQ6ICcxODAgZnVsbC10aW1lIGVtcGxveWVlcyBsb3NlIGpvYnMgb24gRnJpZGF5JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdmYWN0JyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdTcGVjaWZpYyBoZWFkY291bnQgYW5kIGRhdGVcdTIwMTRhIHZlcmlmaWFibGUgSGFyZCBNZXRyaWMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzEtY2wyJyxcbiAgICAgICAgdGV4dDogJ0FjY2VsZXJhdGluZyBvdXIgbmV4dCBjaGFwdGVyIG9mIHN5bmVyZ3knLFxuICAgICAgICBjYXRlZ29yeTogJ3NwaW4nLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1VwYmVhdCBidXp6d29yZHMgd2l0aCBubyBtZWFzdXJhYmxlIHByb29mXHUyMDE0cHVyZSBWYWd1ZSBTcGluLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLWNsMycsXG4gICAgICAgIHRleHQ6ICc0NSwwMDAgc3R1ZGVudCB1c2VycyBtb3ZlZCB0byAkMTIvbW9udGggcGxhbicsXG4gICAgICAgIGNhdGVnb3J5OiAnZmFjdCcsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnQ29uY3JldGUgdXNlciBjb3VudCBhbmQgcHJpY2VcdTIwMTRhIHZlcmlmaWFibGUgSGFyZCBNZXRyaWMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB0YWtlYXdheTpcbiAgICAgICdDb3Jwb3JhdGUgbGF5b2ZmIG1lbW9zIG9mdGVuIHJlcGxhY2UgYmx1bnQgd29yZHMgbGlrZSBcImZpcmluZ1wiIG9yIFwiY2FuY2VsaW5nXCIgd2l0aCB1cGJlYXQgd29yZHMgbGlrZSBcInJpZ2h0c2l6aW5nXCIgYW5kIFwic3Vuc2V0dGluZy5cIicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2UtMi1tZXRyb2xvb3AnLFxuICAgIGNhc2VOdW1iZXI6IDIsXG4gICAgYmVhdDogJ0NJVFkgVFJBTlNJVCcsXG4gICAgY29tcGFueTogJ01ldHJvTG9vcCBUcmFuc2l0IEF1dGhvcml0eScsXG4gICAgY29tcGFueVRhZ2xpbmU6ICdQVUJMSUMgQUZGQUlSUyBcdTIwMjIgRE9XTlRPV04nLFxuICAgIHJlbGVhc2VEYXRlOiAnT0NUIDE1IFx1MjAyMiBTRVJWSUNFIEJVTExFVElOJyxcbiAgICBwckhlYWRsaW5lOiAnTWV0cm9Mb29wIEFubm91bmNlcyBSaWRlci1DZW50cmljIE5ldHdvcmsgUmVjYWxpYnJhdGlvbicsXG4gICAgcGxhaW5IZWFkbGluZTogJ01ldHJvTG9vcCBDdXRzIE5pZ2h0IFRyYWlucyBhbmQgUmFpc2VzIEJ1cyBGYXJlcyBieSA1MCBDZW50cycsXG4gICAgZGVhZGxpbmVTZWNvbmRzOiAxNjAsXG4gICAgaW50cm9Db25jZXB0czogWydwYXNzaXZlX3ZvaWNlJ10sXG4gICAgdmFuY2VJbnRybzpcbiAgICAgICdDYXNlIDIganVzdCBoaXQgdGhlIHdpcmUhIFdhdGNoIG91dCBmb3IgUGFzc2l2ZSBWb2ljZVx1MjAxNHdoZW4gYW4gYWdlbmN5IGhpZGVzIHdobyBjYXVzZWQgYSBwcm9ibGVtLiBEZWNvZGUgdGhlIHNwaW4gYW5kIHNvcnQgdGhlIGNsYWltcy4nLFxuICAgIHZhbmNlTWlkSGludDpcbiAgICAgICdLZWVwIGRpZ2dpbmchIEFzayBcIldobyBhY3R1YWxseSBtYWRlIHRoaXMgZGVjaXNpb24/XCIgd2hlbmV2ZXIgYSBzZW50ZW5jZSBzb3VuZHMgbGlrZSBkZWxheXMgaGFwcGVuZWQgYnkgbWFnaWMuJyxcbiAgICB2YW5jZVJlYWR5OlxuICAgICAgJ0NsZWFyLCBmYWlyLCBhbmQgYWNjb3VudGFiaWxpdHktZmlyc3QhIFN0YW1wIHRoaXMgdHJhbnNpdCByZXBvcnQgQVBQUk9WRUQgYmVmb3JlIGRlYWRsaW5lLicsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgW1xuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICdEdXJpbmcgT2N0b2JlciwgJyxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAnc3BpbicsIHNwaW5JZDogJ2MyLXMxJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICcgb24gdGhlIEJsdWUgTGluZSBhcyAzOCUgb2YgbW9ybmluZyB0cmFpbnMgYXJyaXZlZCBtb3JlIHRoYW4gMTIgbWludXRlcyBsYXRlLiBTdGFydGluZyBNb25kYXksIE1ldHJvTG9vcCB3aWxsIGJlZ2luIGEgJyxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAnc3BpbicsIHNwaW5JZDogJ2MyLXMyJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICcgdGhhdCBlbGltaW5hdGVzIGFsbCByYWlsIHNlcnZpY2UgYWZ0ZXIgMTA6MDAgUE0uJyxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgICBbXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAndGV4dCcsXG4gICAgICAgICAgdGV4dDogJ1RvIGtlZXAgb3VyIHdvcmxkLWNsYXNzIHRyYW5zaXQgdmlzaW9uIHZpYnJhbnQsIHJpZGVycyB3aWxsIGFsc28gc2VlIGEgJyxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAnc3BpbicsIHNwaW5JZDogJ2MyLXMzJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICcgcmFpc2luZyBzaW5nbGUtcmlkZSBidXMgdGlja2V0cyBmcm9tICQyLjAwIHRvICQyLjUwLicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIF0sXG4gICAgc3BpblBocmFzZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1zMScsXG4gICAgICAgIG9yaWdpbmFsOiAnc2NoZWR1bGUgdmFyaWFuY2Ugd2FzIGV4cGVyaWVuY2VkJyxcbiAgICAgICAgcGxhaW5UcnV0aDogJ01ldHJvTG9vcCBkZWxheWVkIG1vcm5pbmcgdHJhaW5zJyxcbiAgICAgICAgY29uY2VwdElkOiAncGFzc2l2ZV92b2ljZScsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EnLFxuICAgICAgICAgICAgdGV4dDogJ01ldHJvTG9vcCBkZWxheWVkIG1vcm5pbmcgdHJhaW5zJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnR3JlYXQgY2F0Y2ghIEFjdGl2ZSB2b2ljZSBuYW1lcyB3aG8gaXMgcmVzcG9uc2libGUgaW5zdGVhZCBvZiBsZXR0aW5nIGRlbGF5cyBcImp1c3QgaGFwcGVuLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYicsXG4gICAgICAgICAgICB0ZXh0OiAnZmxleGlibGUgYXJyaXZhbCB3aW5kb3dzIG9jY3VycmVkIG5hdHVyYWxseScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdzdGlsbF9zcGluJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnU3RpbGwgcGFzc2l2ZSBhbmQgZXVwaGVtaXN0aWMhIE5hbWUgdGhlIHRyYW5zaXQgYWdlbmN5IGFuZCB0aGUgYWN0dWFsIGRlbGF5cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjJyxcbiAgICAgICAgICAgIHRleHQ6ICd0cmFpbiBkcml2ZXJzIHJlZnVzZWQgdG8gd29yayBhbGwgbW9udGgnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhZ2dlcmF0ZWQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdUaGVyZSBpcyBubyBldmlkZW5jZSBvZiBhIHN0cmlrZVx1MjAxNHN0aWNrIHN0cmljdGx5IHRvIHRoZSBkb2N1bWVudGVkIGRlbGF5cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyLXMyJyxcbiAgICAgICAgb3JpZ2luYWw6ICd0ZW1wb3JhcnkgbmV0d29yayByZWNhbGlicmF0aW9uJyxcbiAgICAgICAgcGxhaW5UcnV0aDogJ2N1dHRpbmcgbGF0ZS1uaWdodCB0cmFpbiBzZXJ2aWNlJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYScsXG4gICAgICAgICAgICB0ZXh0OiAndHVuaW5nIHRoZSB0cmFja3MgZm9yIGZhc3RlciBzcGVlZHMnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnc3RpbGxfc3BpbicsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0xvb2sgYXQgdGhlIHJlc3Qgb2YgdGhlIHNlbnRlbmNlOiB0aGV5IGFyZSBlbGltaW5hdGluZyBhbGwgcmFpbCBzZXJ2aWNlIGFmdGVyIDEwIFBNLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2InLFxuICAgICAgICAgICAgdGV4dDogJ2N1dHRpbmcgbGF0ZS1uaWdodCB0cmFpbiBzZXJ2aWNlJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnQ2xlYW4gdHJhbnNsYXRpb24hIFwiUmVjYWxpYnJhdGlvblwiIHNvZnRlbnMgYSBjb25jcmV0ZSBzZXJ2aWNlIGN1dC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjJyxcbiAgICAgICAgICAgIHRleHQ6ICdjbG9zaW5nIGV2ZXJ5IGJ1cyBhbmQgdHJhaW4gcGVybWFuZW50bHknLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhZ2dlcmF0ZWQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdPbmx5IHJhaWwgc2VydmljZSBhZnRlciAxMDowMCBQTSBpcyBiZWluZyBjdXRcdTIwMTRrZWVwIHRoZSBmYWN0cyBleGFjdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyLXMzJyxcbiAgICAgICAgb3JpZ2luYWw6ICdtb2Rlc3QgZmFyZSBhbGlnbm1lbnQnLFxuICAgICAgICBwbGFpblRydXRoOiAnYSA1MC1jZW50IHRpY2tldCBwcmljZSBoaWtlJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYScsXG4gICAgICAgICAgICB0ZXh0OiAnYSA1MC1jZW50IHRpY2tldCBwcmljZSBoaWtlJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnWWVzISBcIkZhcmUgYWxpZ25tZW50XCIgaXMgYSBwb2xpdGUgZGlzZ3Vpc2UgZm9yIHJhaXNpbmcgdGlja2V0IHByaWNlcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiJyxcbiAgICAgICAgICAgIHRleHQ6ICdoYXJtb25pemluZyByaWRlciBjb250cmlidXRpb24gdGllcnMnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnc3RpbGxfc3BpbicsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoYXQgc291bmRzIHN0cmFpZ2h0IG91dCBvZiBhIFBSIGhhbmRib29rISBTYXkgXCJwcmljZSBoaWtlXCIgcGxhaW5seS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjJyxcbiAgICAgICAgICAgIHRleHQ6ICd0cmlwbGluZyB0aGUgY29zdCBvZiBldmVyeSByaWRlJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWdnZXJhdGVkJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnR29pbmcgZnJvbSAkMi4wMCB0byAkMi41MCBpcyBhIDI1JSAoNTAtY2VudCkgaW5jcmVhc2UsIG5vdCB0cmlwbGUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNsYWltczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MyLWNsMScsXG4gICAgICAgIHRleHQ6ICczOCUgb2YgbW9ybmluZyB0cmFpbnMgYXJyaXZlZCAxMisgbWludXRlcyBsYXRlJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdmYWN0JyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdFeGFjdCBwZXJjZW50YWdlIGFuZCBkZWxheSB0aHJlc2hvbGRcdTIwMTR2ZXJpZmlhYmxlIEhhcmQgTWV0cmljLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyLWNsMicsXG4gICAgICAgIHRleHQ6ICdLZWVwaW5nIG91ciB3b3JsZC1jbGFzcyB0cmFuc2l0IHZpc2lvbiB2aWJyYW50JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdzcGluJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdGZWVsLWdvb2Qgc2xvZ2FuIHdpdGggemVybyB0ZXN0YWJsZSBkZXRhaWxzXHUyMDE0VmFndWUgU3Bpbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1jbDMnLFxuICAgICAgICB0ZXh0OiAnU2luZ2xlLXJpZGUgYnVzIHRpY2tldHMgcmlzZSBmcm9tICQyLjAwIHRvICQyLjUwJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdmYWN0JyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdTcGVjaWZpYyBiZWZvcmUtYW5kLWFmdGVyIHByaWNlc1x1MjAxNHZlcmlmaWFibGUgSGFyZCBNZXRyaWMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzItY2w0JyxcbiAgICAgICAgdGV4dDogJ1JpZGVyLWNlbnRyaWMgZXhjZWxsZW5jZSBmb3IgZXZlcnkgam91cm5leScsXG4gICAgICAgIGNhdGVnb3J5OiAnc3BpbicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnTWFya2V0aW5nIGZsdWZmIHRoYXQgY2Fubm90IGJlIG1lYXN1cmVkXHUyMDE0VmFndWUgU3Bpbi4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHRha2Vhd2F5OlxuICAgICAgJ1Bhc3NpdmUgcGhyYXNlcyBsaWtlIFwiZGVsYXlzIHdlcmUgZXhwZXJpZW5jZWRcIiBoaWRlIHdobyBtYWRlIHRoZSBtaXN0YWtlLiBHb29kIGpvdXJuYWxpc3RzIHJld3JpdGUgdGhlbSBpbiBhY3RpdmUgdm9pY2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS0zLWNydW5jaGJpdGUnLFxuICAgIGNhc2VOdW1iZXI6IDMsXG4gICAgYmVhdDogJ0NPTlNVTUVSIEdPT0RTJyxcbiAgICBjb21wYW55OiAnQ3J1bmNoQml0ZSBTbmFja3MgQ28uJyxcbiAgICBjb21wYW55VGFnbGluZTogJ0JSQU5EIFNUVURJTyBcdTIwMjIgQ0hJQ0FHTycsXG4gICAgcmVsZWFzZURhdGU6ICdPQ1QgMTYgXHUyMDIyIFBST0RVQ1QgTkVXUycsXG4gICAgcHJIZWFkbGluZTogJ0NydW5jaEJpdGUgQ2VsZWJyYXRlcyBTbGVlayBOZXcgUG9ja2V0LUZyaWVuZGx5IENoaXAgQmFncycsXG4gICAgcGxhaW5IZWFkbGluZTogJ0NydW5jaEJpdGUgU2hyaW5rcyBDaGlwIEJhZ3MgYnkgMjUlIFdoaWxlIEtlZXBpbmcgJDQuNTAgUHJpY2UnLFxuICAgIGRlYWRsaW5lU2Vjb25kczogMTY1LFxuICAgIGludHJvQ29uY2VwdHM6IFsnc2hyaW5rZmxhdGlvbicsICdzb3VyY2VfY2hlY2snXSxcbiAgICB2YW5jZUludHJvOlxuICAgICAgJ1RpbWUgdG8gbGV2ZWwgdXAgeW91ciB0b29sa2l0ISBDcnVuY2hCaXRlIHNheXMgdGhlaXIgbmV3IGJhZyBpcyBcInBvcnRpb24gaGFybW9ueVwiXHUyMDE0dXNlIHRoZSBDSEVDSyBTT1VSQ0UgZHJhd2VyIHRvIGluc3BlY3QgdGhlIHJlYWwgbnV0cml0aW9uIGxhYmVsIScsXG4gICAgdmFuY2VNaWRIaW50OlxuICAgICAgJ0NoZWNrIHRoZSBMYWJlbCBBcmNoaXZlIG9uIHlvdXIgQ2xpcGJvYXJkIHdoZW5ldmVyIGEgY29tcGFueSBoaWRlcyBleGFjdCBudW1iZXJzLicsXG4gICAgdmFuY2VSZWFkeTpcbiAgICAgICdDb25zdW1lcnMgZGVzZXJ2ZSB0byBrbm93IHdoYXQgdGhleSBhcmUgcGF5aW5nIGZvci4gU2xhbSB0aGF0IEFQUFJPVkVEIHN0YW1wIScsXG4gICAgc291cmNlRG9jOiB7XG4gICAgICB0aXRsZTogJ0NvbnN1bWVyIExhYmVsIEFyY2hpdmUgXHUyMDE0IENydW5jaEJpdGUgU2VhIFNhbHQnLFxuICAgICAgc291cmNlTGFiZWw6ICdQUklNQVJZIFNPVVJDRSBcdTIwMjIgU1RPUkUgU0hFTEYgQVVESVQnLFxuICAgICAgZGF0ZTogJ1ZlcmlmaWVkIE9jdCAxNicsXG4gICAgICBoaWdobGlnaHRzOiBbXG4gICAgICAgICdPTEQgQkFHIChTZXB0KTogTmV0IFdlaWdodCAxMiBveiBcdTIwMTQgUmV0YWlsIFByaWNlICQ0LjUwICgkMC4zOC9veiknLFxuICAgICAgICAnTkVXIEJBRyAoT2N0KTogTmV0IFdlaWdodCA5IG96IFx1MjAxNCBSZXRhaWwgUHJpY2UgJDQuNTAgKCQwLjUwL296KScsXG4gICAgICAgICdTYW1lIG91dGVyIGJhZyBoZWlnaHQ7IDMxJSBoaWdoZXIgcHJpY2UgcGVyIG91bmNlLicsXG4gICAgICBdLFxuICAgICAgc3VtbWFyeU5vdGU6XG4gICAgICAgICdQYWNrYWdlIHdlaWdodCBkcm9wcGVkIGJ5IDMgb3VuY2VzICgyNSUgbGVzcyBmb29kKSB3aXRoIHplcm8gcHJpY2UgcmVkdWN0aW9uLicsXG4gICAgfSxcbiAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICBbXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAndGV4dCcsXG4gICAgICAgICAgdGV4dDogJ0xpc3RlbmluZyBjbG9zZWx5IHRvIG1vZGVybiBzbmFja2VycywgQ3J1bmNoQml0ZSBpcyBwcm91ZCB0byBpbnRyb2R1Y2UgJyxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAnc3BpbicsIHNwaW5JZDogJ2MzLXMxJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICcgYWNyb3NzIG91ciBmbGFnc2hpcCBTZWEgU2FsdCBQb3RhdG8gQ2hpcHMgbGluZSB0aGlzIG1vbnRoLicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgICAgW1xuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICdUaGFua3MgdG8gJyxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAnc3BpbicsIHNwaW5JZDogJ2MzLXMyJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICcsIHNob3BwZXJzIGNhbiBlbmpveSB0aGUgZXhhY3Qgc2FtZSBzaGVsZiBwcmljZSBvZiAkNC41MCB3aGlsZSBvdXIgY3Jpc3BpZXIgYmFnIGRlbGl2ZXJzICcsXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3NwaW4nLCBzcGluSWQ6ICdjMy1zMycgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICd0ZXh0JyxcbiAgICAgICAgICB0ZXh0OiAnIGZvciBidXN5IGZhbWlsaWVzIG9uIHRoZSBnby4nLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICBdLFxuICAgIHNwaW5QaHJhc2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtczEnLFxuICAgICAgICBvcmlnaW5hbDogJ3N0cmVhbWxpbmVkIHBvcnRpb24gaGFybW9ueScsXG4gICAgICAgIHBsYWluVHJ1dGg6ICdwdXR0aW5nIDI1JSBmZXdlciBjaGlwcyBpbiB0aGUgYmFnJyxcbiAgICAgICAgY29uY2VwdElkOiAnc2hyaW5rZmxhdGlvbicsXG4gICAgICAgIHJlcXVpcmVzU291cmNlQ2hlY2s6IHRydWUsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EnLFxuICAgICAgICAgICAgdGV4dDogJ3B1dHRpbmcgMjUlIGZld2VyIGNoaXBzIGluIHRoZSBiYWcnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdOYWlsZWQgaXQhIENyb3NzLWNoZWNraW5nIHRoZSBsYWJlbCBwcm92ZWQgdGhlIGJhZyBzaHJhbmsgZnJvbSAxMiBveiB0byA5IG96LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2InLFxuICAgICAgICAgICAgdGV4dDogJ2N1cmF0aW5nIGJhbGFuY2VkIHNuYWNrIGVyZ29ub21pY3MnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnc3RpbGxfc3BpbicsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoYXQgaXMgc3RpbGwgUFIgZmx1ZmZcdTIwMTRjaGVjayB0aGUgTGFiZWwgQXJjaGl2ZSBmb3Igd2hhdCBhY3R1YWxseSBjaGFuZ2VkLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MnLFxuICAgICAgICAgICAgdGV4dDogJ3NlbGxpbmcgY29tcGxldGVseSBlbXB0eSBiYWdzIG9mIGFpcicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFnZ2VyYXRlZCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoZXJlIGFyZSBzdGlsbCA5IG91bmNlcyBvZiBjaGlwcyBpbnNpZGVcdTIwMTRzdGljayB0byB0aGUgZXhhY3QgMjUlIGN1dC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzLXMyJyxcbiAgICAgICAgb3JpZ2luYWw6ICdpbmdyZWRpZW50IGNvc3Qgb3B0aW1pemF0aW9uJyxcbiAgICAgICAgcGxhaW5UcnV0aDogJ2N1dHRpbmcgZm9vZCBxdWFudGl0eSB0byBrZWVwIHByb2ZpdHMgdXAnLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhJyxcbiAgICAgICAgICAgIHRleHQ6ICdhZGRpbmcgZXhwZW5zaXZlIGdvdXJtZXQgcG90YXRvZXMnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnc3RpbGxfc3BpbicsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1wiQ29zdCBvcHRpbWl6YXRpb25cIiBtZWFucyBzcGVuZGluZyBsZXNzIHRvIG1ha2UgZWFjaCBiYWcsIG5vdCBtb3JlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2InLFxuICAgICAgICAgICAgdGV4dDogJ2N1dHRpbmcgZm9vZCBxdWFudGl0eSB0byBrZWVwIHByb2ZpdHMgdXAnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdSaWdodCBvbiB0YXJnZXQhIExlc3MgcHJvZHVjdCBhdCB0aGUgc2FtZSBwcmljZSByYWlzZXMgdGhlIGNvbXBhbnlcdTIwMTlzIG1hcmdpbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjJyxcbiAgICAgICAgICAgIHRleHQ6ICdyZXBsYWNpbmcgcG90YXRvZXMgd2l0aCBjYXJkYm9hcmQnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhZ2dlcmF0ZWQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdXaG9hLCBubyB3aWxkIGNsYWltcyB3aXRob3V0IHByb29mISBTdGljayB0byB0aGUgdmVyaWZpZWQgd2VpZ2h0IGN1dC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzLXMzJyxcbiAgICAgICAgb3JpZ2luYWw6ICd1bmNoYW5nZWQgZXZlcnlkYXkgYWZmb3JkYWJpbGl0eScsXG4gICAgICAgIHBsYWluVHJ1dGg6ICdhIGhpZGRlbiAzMSUgcHJpY2UgaGlrZSBwZXIgb3VuY2UnLFxuICAgICAgICByZXF1aXJlc1NvdXJjZUNoZWNrOiB0cnVlLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhJyxcbiAgICAgICAgICAgIHRleHQ6ICdhIGhpZGRlbiAzMSUgcHJpY2UgaGlrZSBwZXIgb3VuY2UnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdTaGFycCBtYXRoISBTYW1lICQ0LjUwIHByaWNlIGZvciA5IG96IGluc3RlYWQgb2YgMTIgb3ogY29zdHMgMzElIG1vcmUgcGVyIG91bmNlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2InLFxuICAgICAgICAgICAgdGV4dDogJ2J1ZGdldC1mcmllbmRseSBmYW1pbHkgdmFsdWUnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnc3RpbGxfc3BpbicsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1BheWluZyB0aGUgc2FtZSBmb3IgMjUlIGxlc3MgZm9vZCBpcyBub3QgbW9yZSBhZmZvcmRhYmxlXHUyMDE0Y2hlY2sgdGhlIHVuaXQgcHJpY2UhJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYycsXG4gICAgICAgICAgICB0ZXh0OiAncmFpc2luZyB0aGUgYmFnIHByaWNlIHRvICQ5LjAwJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWdnZXJhdGVkJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnVGhlIHN0aWNrZXIgcHJpY2Ugc3RheWVkICQ0LjUwXHUyMDE0dGhlIGhpa2UgaXMgaW4gdGhlIHByaWNlIHBlciBvdW5jZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2xhaW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtY2wxJyxcbiAgICAgICAgdGV4dDogJ05ldCB3ZWlnaHQgZmVsbCBmcm9tIDEyIG96IHRvIDkgb3ogKExhYmVsIEFyY2hpdmUpJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdmYWN0JyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdEaXJlY3RseSB2ZXJpZmllZCBvbiB0aGUgbnV0cml0aW9uIGxhYmVsXHUyMDE0YSBIYXJkIE1ldHJpYy4nLFxuICAgICAgICByZXF1aXJlc1NvdXJjZUNoZWNrOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1jbDInLFxuICAgICAgICB0ZXh0OiAnTGlzdGVuaW5nIGNsb3NlbHkgdG8gbW9kZXJuIHNuYWNrZXJzJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdzcGluJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdXYXJtIFBSIHN0b3J5dGVsbGluZyB3aXRoIG5vIHZlcmlmaWFibGUgZXZpZGVuY2VcdTIwMTRWYWd1ZSBTcGluLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzLWNsMycsXG4gICAgICAgIHRleHQ6ICdSZXRhaWwgc2hlbGYgcHJpY2UgcmVtYWlucyAkNC41MCBwZXIgYmFnJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdmYWN0JyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdDaGVja2FibGUgcmV0YWlsIHByaWNlXHUyMDE0YSBIYXJkIE1ldHJpYy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1jbDQnLFxuICAgICAgICB0ZXh0OiAnU2xlZWsgbmV3IHBvY2tldC1mcmllbmRseSBlbmpveW1lbnQnLFxuICAgICAgICBjYXRlZ29yeTogJ3NwaW4nLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1Bvc2l0aXZlIGZyYW1pbmcgZGVzaWduZWQgdG8gZGlzdHJhY3QgZnJvbSBhIHNtYWxsZXIgYmFnXHUyMDE0VmFndWUgU3Bpbi4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHRha2Vhd2F5OlxuICAgICAgJ1Nocmlua2ZsYXRpb24gaGlkZXMgcHJpY2UgaGlrZXMgYmVoaW5kIFwibmV3IGNvbnZlbmllbnQgc2l6ZXMuXCIgQWx3YXlzIGNvbXBhcmUgdW5pdCBwcmljZSAoY29zdCBwZXIgb3VuY2Ugb3IgZ3JhbSkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS00LXN1bmdyaWQnLFxuICAgIGNhc2VOdW1iZXI6IDQsXG4gICAgYmVhdDogJ0VORVJHWSAmIENMSU1BVEUnLFxuICAgIGNvbXBhbnk6ICdTdW5HcmlkIEVuZXJneSBDb3JwLicsXG4gICAgY29tcGFueVRhZ2xpbmU6ICdTVVNUQUlOQUJJTElUWSBERVNLIFx1MjAyMiBIT1VTVE9OJyxcbiAgICByZWxlYXNlRGF0ZTogJ09DVCAxNyBcdTIwMjIgQU5OVUFMIFJFUE9SVCcsXG4gICAgcHJIZWFkbGluZTogJ1N1bkdyaWQgUGlvbmVlcnMgQm9sZCBFY28tRm9yd2FyZCBUcmFuc2l0aW9uIFN5bmVyZ3knLFxuICAgIHBsYWluSGVhZGxpbmU6ICdTdW5HcmlkIEVtaXNzaW9ucyBSb3NlIDklIFdoaWxlIE9ubHkgNiUgb2YgUG93ZXIgV2FzIFNvbGFyJyxcbiAgICBkZWFkbGluZVNlY29uZHM6IDE2NSxcbiAgICBpbnRyb0NvbmNlcHRzOiBbJ2dyZWVud2FzaGluZyddLFxuICAgIHZhbmNlSW50cm86XG4gICAgICAnU3VuR3JpZFx1MjAxOXMgcmVsZWFzZSBpcyBjb3ZlcmVkIGluIGxlYWZ5IGJ1enp3b3JkcyEgT3BlbiB0aGUgUHVibGljIEVtaXNzaW9ucyBGaWxpbmcgaW4gQ0hFQ0sgU09VUkNFIHRvIHRlc3QgdGhlaXIgZ3JlZW4gY2xhaW1zIGFnYWluc3QgcmVhbCBkYXRhLicsXG4gICAgdmFuY2VNaWRIaW50OlxuICAgICAgJ1dhdGNoIGZvciBHcmVlbndhc2hpbmdcdTIwMTRjb21wYXJlIHRoZWlyIGVjby1zbG9nYW5zIHRvIHRoZSB2ZXJpZmllZCBtZWdhd2F0dCBudW1iZXJzIGluIHRoZSBmaWxpbmcuJyxcbiAgICB2YW5jZVJlYWR5OlxuICAgICAgJ1lvdSBjdXQgcmlnaHQgdGhyb3VnaCB0aGUgZ3JlZW53YXNoaW5nISBTdGFtcCB0aGlzIHJlcG9ydCBBUFBST1ZFRC4nLFxuICAgIHNvdXJjZURvYzoge1xuICAgICAgdGl0bGU6ICdTdGF0ZSBFbmVyZ3kgQ29tbWlzc2lvbiBcdTIwMTQgQW5udWFsIEVtaXNzaW9ucyBGaWxpbmcnLFxuICAgICAgc291cmNlTGFiZWw6ICdQUklNQVJZIFNPVVJDRSBcdTIwMjIgUFVCTElDIFJFQ09SRCAjNDQwOCcsXG4gICAgICBkYXRlOiAnRmlsZWQgT2N0IDEwJyxcbiAgICAgIGhpZ2hsaWdodHM6IFtcbiAgICAgICAgJ1RvdGFsIEVsZWN0cmljaXR5IE1peDogODElIENvYWwgJiBHYXMsIDEzJSBOdWNsZWFyLCA2JSBTb2xhci9XaW5kJyxcbiAgICAgICAgJ1llYXItb3Zlci1ZZWFyIENhcmJvbiBFbWlzc2lvbnM6IFVQICs5LjIlICh0d28gbmV3IGdhcyBwbGFudHMgb3BlbmVkKScsXG4gICAgICAgICdBZHZlcnRpc2luZyBTcGVuZCBvbiBcIkdyZWVuIEZ1dHVyZVwiIEFkczogJDE4IG1pbGxpb24gdnMuICQ0IG1pbGxpb24gb24gc29sYXIgcGFuZWxzJyxcbiAgICAgIF0sXG4gICAgICBzdW1tYXJ5Tm90ZTpcbiAgICAgICAgJ0NvbXBhbnkgc3BlbnQgNC41XHUwMEQ3IG1vcmUgb24gZWNvLXRoZW1lZCBhZHZlcnRpc2luZyB0aGFuIG9uIGJ1aWxkaW5nIHNvbGFyIGNhcGFjaXR5LicsXG4gICAgfSxcbiAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICBbXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAndGV4dCcsXG4gICAgICAgICAgdGV4dDogJ1N1bkdyaWQgaXMgcHJvdWQgdG8gY2hhbXBpb24gYW4gJyxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAnc3BpbicsIHNwaW5JZDogJ2M0LXMxJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICcgd2l0aCAkMTggbWlsbGlvbiBkZWRpY2F0ZWQgdG8gc2hhcmluZyBvdXIgZ3JlZW4gdmlzaW9uIGFjcm9zcyBiaWxsYm9hcmRzIGFuZCBicm9hZGNhc3RzLicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgICAgW1xuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICdXaGlsZSBvdXIgZ3JpZCBjb250aW51ZXMgJyxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAnc3BpbicsIHNwaW5JZDogJ2M0LXMyJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICcgYXQgdHdvIG5ld2x5IGNvbnN0cnVjdGVkIHRoZXJtYWwgc3RhdGlvbnMsIHdlIGFjaGlldmVkICcsXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3NwaW4nLCBzcGluSWQ6ICdjNC1zMycgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICd0ZXh0JyxcbiAgICAgICAgICB0ZXh0OiAnIGFzIHNvbGFyIHJlYWNoZWQgNiUgb2YgdG90YWwgZ2VuZXJhdGlvbiwgcHJvdmluZyBvdXIgJyxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAnc3BpbicsIHNwaW5JZDogJ2M0LXM0JyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICcgZm9yIGdlbmVyYXRpb25zIHRvIGNvbWUuJyxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgXSxcbiAgICBzcGluUGhyYXNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M0LXMxJyxcbiAgICAgICAgb3JpZ2luYWw6ICdlY28tZm9yd2FyZCBhd2FyZW5lc3MgaW52ZXN0bWVudCcsXG4gICAgICAgIHBsYWluVHJ1dGg6ICdzcGVuZGluZyAkMThNIG9uIGdyZWVuLXRoZW1lZCBhZHMnLFxuICAgICAgICBjb25jZXB0SWQ6ICdncmVlbndhc2hpbmcnLFxuICAgICAgICByZXF1aXJlc1NvdXJjZUNoZWNrOiB0cnVlLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhJyxcbiAgICAgICAgICAgIHRleHQ6ICdzcGVuZGluZyAkMThNIG9uIGdyZWVuLXRoZW1lZCBhZHMnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdTcG90IG9uISBTcGVuZGluZyBtaWxsaW9ucyBvbiBhZHMgYWJvdXQgYmVpbmcgZ3JlZW4gaXMgbm90IHRoZSBzYW1lIGFzIGJ1aWxkaW5nIGNsZWFuIGVuZXJneS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiJyxcbiAgICAgICAgICAgIHRleHQ6ICdidWlsZGluZyAkMThNIHdvcnRoIG9mIHNvbGFyIGZhcm1zJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ3N0aWxsX3NwaW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdDaGVjayB0aGUgZmlsaW5nISBPbmx5ICQ0TSB3ZW50IHRvIHNvbGFyIHBhbmVsc1x1MjAxNHRoZSAkMThNIHdhcyBmb3IgYWR2ZXJ0aXNpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYycsXG4gICAgICAgICAgICB0ZXh0OiAnaWxsZWdhbGx5IGJyaWJpbmcgd2VhdGhlciByZXBvcnRlcnMnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnZXhhZ2dlcmF0ZWQnLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdTdGljayB0byB0aGUgcHVibGljIGZpbGluZ1x1MjAxNHRoZXJlIGlzIG5vIGV2aWRlbmNlIG9mIGJyaWJlcnksIG9ubHkgaGVhdnkgYWQgc3BlbmRpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNC1zMicsXG4gICAgICAgIG9yaWdpbmFsOiAncmVsaWFibGUgbGVnYWN5IGZ1ZWwgc3Rld2FyZHNoaXAnLFxuICAgICAgICBwbGFpblRydXRoOiAnYnVybmluZyBtb3JlIGNvYWwgYW5kIG5hdHVyYWwgZ2FzJyxcbiAgICAgICAgcmVxdWlyZXNTb3VyY2VDaGVjazogdHJ1ZSxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYScsXG4gICAgICAgICAgICB0ZXh0OiAncHJlc2VydmluZyBoaXN0b3JpYyBtdXNldW0gZW5naW5lcycsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdzdGlsbF9zcGluJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnXCJMZWdhY3kgZnVlbFwiIGlzIGEgZXVwaGVtaXNtIGZvciBmb3NzaWwgZnVlbHMgKGNvYWwgYW5kIG5hdHVyYWwgZ2FzKS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiJyxcbiAgICAgICAgICAgIHRleHQ6ICdidXJuaW5nIG1vcmUgY29hbCBhbmQgbmF0dXJhbCBnYXMnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdDbGVhciBhcyBkYXkhIFRoZSBmaWxpbmcgc2hvd3MgODElIGZvc3NpbCBmdWVscyBhbmQgdHdvIG5ldyBnYXMgcGxhbnRzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MnLFxuICAgICAgICAgICAgdGV4dDogJ3R1cm5pbmcgb2ZmIGFsbCBwb3dlciB0byB0aGUgY2l0eScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFnZ2VyYXRlZCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ05vIHBvd2VyIHNodXRvZmYgb2NjdXJyZWRcdTIwMTR0aGV5IGV4cGFuZGVkIGZvc3NpbC1mdWVsIHBvd2VyIGdlbmVyYXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNC1zMycsXG4gICAgICAgIG9yaWdpbmFsOiAnbWlsZXN0b25lIHJlbmV3YWJsZSBtb21lbnR1bScsXG4gICAgICAgIHBsYWluVHJ1dGg6ICdvbmx5IDYlIHNvbGFyIHdoaWxlIGVtaXNzaW9ucyByb3NlIDklJyxcbiAgICAgICAgcmVxdWlyZXNTb3VyY2VDaGVjazogdHJ1ZSxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYScsXG4gICAgICAgICAgICB0ZXh0OiAnb25seSA2JSBzb2xhciB3aGlsZSBlbWlzc2lvbnMgcm9zZSA5JScsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0dyZWF0IGNvbnRleHQhIFBhaXJpbmcgdGhlIDYlIHNvbGFyIHNoYXJlIHdpdGggdGhlIDkuMiUgZW1pc3Npb25zIHJpc2UgZ2l2ZXMgdGhlIGZ1bGwgcGljdHVyZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiJyxcbiAgICAgICAgICAgIHRleHQ6ICdsZWFkaW5nIHRoZSBwbGFuZXQgaW4gY2xlYW4gd2luZCBwb3dlcicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdzdGlsbF9zcGluJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnVGhhdCByZXBlYXRzIHRoZSBjb21wYW55XHUyMDE5cyBncmVlbndhc2hpbmcgd2l0aG91dCB0aGUgcmVhbCBudW1iZXJzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MnLFxuICAgICAgICAgICAgdGV4dDogJ3plcm8gcmVuZXdhYmxlIGVuZXJneSBvZiBhbnkga2luZCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFnZ2VyYXRlZCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0JlIHByZWNpc2U6IHNvbGFyL3dpbmQgaXMgNiUgb2YgdGhlaXIgbWl4LCBub3QgemVyby4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0LXM0JyxcbiAgICAgICAgb3JpZ2luYWw6ICdwbGFuZXQtcG9zaXRpdmUgaGFybW9ueScsXG4gICAgICAgIHBsYWluVHJ1dGg6ICd1bnZlcmlmaWVkIGVjby1tYXJrZXRpbmcgc2xvZ2FuJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYScsXG4gICAgICAgICAgICB0ZXh0OiAnY2VydGlmaWVkIHplcm8tY2FyYm9uIGVsZWN0cmljaXR5JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ3N0aWxsX3NwaW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdFbWlzc2lvbnMgYWN0dWFsbHkgd2VudCB1cCA5LjIlXHUyMDE0dGhpcyBwaHJhc2UgaGFzIG5vIG1lYXN1cmFibGUgYmFja2luZy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiJyxcbiAgICAgICAgICAgIHRleHQ6ICd1bnZlcmlmaWVkIGVjby1tYXJrZXRpbmcgc2xvZ2FuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnRXhhY3RseSEgQ2FsbGluZyBpdCBvdXQgYXMgYW4gdW52ZXJpZmllZCBzbG9nYW4ga2VlcHMgeW91ciByZXBvcnRpbmcgaG9uZXN0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MnLFxuICAgICAgICAgICAgdGV4dDogJ2Egc2VjcmV0IHBsYW4gdG8gbWVsdCBnbGFjaWVycycsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFnZ2VyYXRlZCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ0tlZXAgeW91ciB0b25lIHByb2Zlc3Npb25hbCBhbmQgZmFjdHVhbFx1MjAxNG5ldmVyIGludmVudCBjYXJ0b29uIG1vdGl2ZXMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNsYWltczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M0LWNsMScsXG4gICAgICAgIHRleHQ6ICdDYXJib24gZW1pc3Npb25zIGluY3JlYXNlZCA5LjIlIHllYXItb3Zlci15ZWFyJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdmYWN0JyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdNZWFzdXJlZCBpbiB0aGUgU3RhdGUgRW5lcmd5IENvbW1pc3Npb24gZmlsaW5nXHUyMDE0SGFyZCBNZXRyaWMuJyxcbiAgICAgICAgcmVxdWlyZXNTb3VyY2VDaGVjazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzQtY2wyJyxcbiAgICAgICAgdGV4dDogJ0JvbGQgZWNvLWZvcndhcmQgdHJhbnNpdGlvbiBzeW5lcmd5JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdzcGluJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdDbGFzc2ljIGdyZWVud2FzaGluZyBidXp6d29yZHMgd2l0aCBubyBwcm9vZlx1MjAxNFZhZ3VlIFNwaW4uJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzQtY2wzJyxcbiAgICAgICAgdGV4dDogJ0NvbXBhbnkgc3BlbnQgJDE4TSBvbiBncmVlbiBhZHMgdnMuICQ0TSBvbiBzb2xhcicsXG4gICAgICAgIGNhdGVnb3J5OiAnZmFjdCcsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnVmVyaWZpYWJsZSBkb2xsYXIgZmlndXJlcyBmcm9tIHRoZSBwdWJsaWMgZmlsaW5nXHUyMDE0SGFyZCBNZXRyaWMuJyxcbiAgICAgICAgcmVxdWlyZXNTb3VyY2VDaGVjazogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzQtY2w0JyxcbiAgICAgICAgdGV4dDogJ0NoYW1waW9uaW5nIG5hdHVyZSBmb3IgZ2VuZXJhdGlvbnMgdG8gY29tZScsXG4gICAgICAgIGNhdGVnb3J5OiAnc3BpbicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnRW1vdGlvbmFsIHNsb2dhbiB1bnN1cHBvcnRlZCBieSB0aGUgZW1pc3Npb25zIGRhdGFcdTIwMTRWYWd1ZSBTcGluLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdGFrZWF3YXk6XG4gICAgICAnR3JlZW53YXNoaW5nIGRyZXNzZXMgdXAgcmlzaW5nIHBvbGx1dGlvbiBpbiBsZWFmeSB3b3Jkcy4gQWx3YXlzIGNvbXBhcmUgZWNvLWNsYWltcyBhZ2FpbnN0IGFjdHVhbCBwZXJjZW50YWdlcyBhbmQgc3BlbmRpbmcuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS01LW9ha3JpZGdlJyxcbiAgICBjYXNlTnVtYmVyOiA1LFxuICAgIGJlYXQ6ICdFRFVDQVRJT04gJiBCVURHRVQnLFxuICAgIGNvbXBhbnk6ICdPYWtyaWRnZSBVbmlmaWVkIFNjaG9vbCBEaXN0cmljdCcsXG4gICAgY29tcGFueVRhZ2xpbmU6ICdPRkZJQ0UgT0YgQ09NTVVOSUNBVElPTlMgXHUyMDIyIE9BS1JJREdFJyxcbiAgICByZWxlYXNlRGF0ZTogJ09DVCAxOCBcdTIwMjIgQlVER0VUIEJSSUVGSU5HJyxcbiAgICBwckhlYWRsaW5lOiAnT2FrcmlkZ2UgRG91YmxlcyBEaWdpdGFsIExlYXJuaW5nIExpY2Vuc2VzIGluIEJvbGQgVGVjaCBMZWFwIScsXG4gICAgcGxhaW5IZWFkbGluZTogJ09ha3JpZGdlIEN1dHMgJDQyMEsgRnJvbSBMaWJyYXJpZXMgJiBBcnRzIHRvIEZ1bmQgJDE4SyBUYWJsZXQgQXBwJyxcbiAgICBkZWFkbGluZVNlY29uZHM6IDE3MCxcbiAgICBpbnRyb0NvbmNlcHRzOiBbJ2NoZXJyeV9waWNraW5nJ10sXG4gICAgdmFuY2VJbnRybzpcbiAgICAgICdGaW5hbCBkZWFkbGluZSBvZiB0aGUgc2hpZnQhIFRoaXMgZGlzdHJpY3QgbWVtbyBzaG91dHMgXCIxMDAlIGluY3JlYXNlIVwiXHUyMDE0Y2hlY2sgdGhlIExpbmUtSXRlbSBCdWRnZXQgU2hlZXQgaW4gQ0hFQ0sgU09VUkNFIHRvIHNwb3QgQ2hlcnJ5LVBpY2tpbmcuJyxcbiAgICB2YW5jZU1pZEhpbnQ6XG4gICAgICAnQWx3YXlzIGNvbXBhcmUgc21hbGwgcGVyY2VudGFnZSBnYWlucyBhZ2FpbnN0IHRoZSBhY3R1YWwgZG9sbGFyIHRvdGFscyBpbiB0aGUgYnVkZ2V0IScsXG4gICAgdmFuY2VSZWFkeTpcbiAgICAgICdGcm9udC1wYWdlIG1hdGVyaWFsISBZb3VcdTIwMTl2ZSBnb3QgdGhlIGluc3RpbmN0cyBvZiBhIHNlYXNvbmVkIGludmVzdGlnYXRpdmUgZWRpdG9yLiBTbGFtIEFQUFJPVkVEIScsXG4gICAgc291cmNlRG9jOiB7XG4gICAgICB0aXRsZTogJ09ha3JpZGdlIERpc3RyaWN0IFx1MjAxNCBGWTI2IExpbmUtSXRlbSBCdWRnZXQgU3VtbWFyeScsXG4gICAgICBzb3VyY2VMYWJlbDogJ1BSSU1BUlkgU09VUkNFIFx1MjAyMiBQVUJMSUMgQk9BUkQgUEFDS0VUJyxcbiAgICAgIGRhdGU6ICdBcHByb3ZlZCBPY3QgMTcnLFxuICAgICAgaGlnaGxpZ2h0czogW1xuICAgICAgICAnRGlnaXRhbCBRdWl6IEFwcCBMaWNlbnNlczogJDksMDAwIFx1MjE5MiAkMTgsMDAwICgrMTAwJSBpbmNyZWFzZSwgKyQ5LDAwMCknLFxuICAgICAgICAnU2Nob29sIExpYnJhcnkgQm9va3MgJiBMaWJyYXJpYW5zOiAkMzgwLDAwMCBcdTIxOTIgJDE0MCwwMDAgKC0kMjQwLDAwMCBjdXQpJyxcbiAgICAgICAgJ0VsZW1lbnRhcnkgTXVzaWMgJiBBcnQgUHJvZ3JhbXM6ICQyNjAsMDAwIFx1MjE5MiAkODAsMDAwICgtJDE4MCwwMDAgY3V0KScsXG4gICAgICAgICdOZXQgU3R1ZGVudCBQcm9ncmFtIEltcGFjdDogLSQ0MTEsMDAwIG92ZXJhbGwgcmVkdWN0aW9uJyxcbiAgICAgIF0sXG4gICAgICBzdW1tYXJ5Tm90ZTpcbiAgICAgICAgJ1RoZSBoaWdobGlnaHRlZCBcIjEwMCUgaW5jcmVhc2VcIiBpcyAkOSwwMDAsIHdoaWxlIGxpYnJhcmllcyBhbmQgYXJ0cyBsb3N0ICQ0MjAsMDAwIGNvbWJpbmVkLicsXG4gICAgfSxcbiAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICBbXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAndGV4dCcsXG4gICAgICAgICAgdGV4dDogJ09ha3JpZGdlIGlzIHRocmlsbGVkIHRvIGFubm91bmNlIGEgJyxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAnc3BpbicsIHNwaW5JZDogJ2M1LXMxJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICcgYXMgd2UgZXhwYW5kIG91ciBkaWdpdGFsIHF1aXogYXBwIGJ1ZGdldCBmcm9tICQ5LDAwMCB0byAkMTgsMDAwIHRoaXMgZmFsbC4nLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIFtcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICd0ZXh0JyxcbiAgICAgICAgICB0ZXh0OiAnVG8gc3VwcG9ydCB0aGlzIGZ1dHVyZS1mb2N1c2VkIHZpc2lvbiwgdGhlIGJvYXJkIGFwcHJvdmVkIGEgJyxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAnc3BpbicsIHNwaW5JZDogJ2M1LXMyJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3RleHQnLFxuICAgICAgICAgIHRleHQ6ICcgYWxvbmdzaWRlICcsXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3NwaW4nLCBzcGluSWQ6ICdjNS1zMycgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICd0ZXh0JyxcbiAgICAgICAgICB0ZXh0OiAnIGFjcm9zcyBhbGwgZm91ciBlbGVtZW50YXJ5IGNhbXB1c2VzLCBlbnN1cmluZyAnLFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICdzcGluJywgc3BpbklkOiAnYzUtczQnIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAndGV4dCcsXG4gICAgICAgICAgdGV4dDogJyBmb3IgZXZlcnkgT2FrcmlkZ2UgaG91c2Vob2xkLicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIF0sXG4gICAgc3BpblBocmFzZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNS1zMScsXG4gICAgICAgIG9yaWdpbmFsOiAnaGlzdG9yaWMgMTAwJSB0ZWNoIGZ1bmRpbmcgc3VyZ2UnLFxuICAgICAgICBwbGFpblRydXRoOiAnYSAkOSwwMDAgcXVpei1hcHAgaW5jcmVhc2UnLFxuICAgICAgICBjb25jZXB0SWQ6ICdjaGVycnlfcGlja2luZycsXG4gICAgICAgIHJlcXVpcmVzU291cmNlQ2hlY2s6IHRydWUsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EnLFxuICAgICAgICAgICAgdGV4dDogJ2EgJDksMDAwIHF1aXotYXBwIGluY3JlYXNlJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnQnJpbGxpYW50ISBcIjEwMCUgc3VyZ2VcIiBzb3VuZHMgaHVnZSB1bnRpbCB5b3Ugc2VlIGl0IGlzIG9ubHkgJDksMDAwIG5leHQgdG8gJDQyMCwwMDAgaW4gY3V0cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiJyxcbiAgICAgICAgICAgIHRleHQ6ICdkb3VibGluZyB0aGUgZW50aXJlIHNjaG9vbCBkaXN0cmljdCBidWRnZXQnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHRyYXBUeXBlOiAnc3RpbGxfc3BpbicsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoYXQgaXMgdGhlIGV4YWN0IG1pc2NvbmNlcHRpb24gdGhlIGNoZXJyeS1waWNrZWQgcGVyY2VudGFnZSB3YW50cyByZWFkZXJzIHRvIG1ha2UhJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYycsXG4gICAgICAgICAgICB0ZXh0OiAnYnV5aW5nIGV2ZXJ5IHN0dWRlbnQgYSBicmFuZC1uZXcgbGFwdG9wJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWdnZXJhdGVkJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnQ2hlY2sgdGhlIGJ1ZGdldCBzaGVldFx1MjAxNGl0IG9ubHkgY292ZXJzIHF1aXogYXBwIHNvZnR3YXJlIGxpY2Vuc2VzLCBub3QgbGFwdG9wcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1LXMyJyxcbiAgICAgICAgb3JpZ2luYWw6ICdkeW5hbWljIHJlc291cmNlIHJlYWxsb2NhdGlvbicsXG4gICAgICAgIHBsYWluVHJ1dGg6ICdjdXR0aW5nICQyNDAsMDAwIGZyb20gc2Nob29sIGxpYnJhcmllcycsXG4gICAgICAgIHJlcXVpcmVzU291cmNlQ2hlY2s6IHRydWUsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2EnLFxuICAgICAgICAgICAgdGV4dDogJ21vdmluZyBib29rcyBvbnRvIHNoaW5pZXIgc2hlbHZlcycsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdzdGlsbF9zcGluJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnXCJSZXNvdXJjZSByZWFsbG9jYXRpb25cIiBoZXJlIGhpZGVzIGEgJDI0MCwwMDAgbGlicmFyeSBjdXRcdTIwMTRjaGVjayB0aGUgYm9hcmQgcGFja2V0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2InLFxuICAgICAgICAgICAgdGV4dDogJ2N1dHRpbmcgJDI0MCwwMDAgZnJvbSBzY2hvb2wgbGlicmFyaWVzJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnRXhhY3QgYW5kIGZhaXIhIE5hbWluZyB0aGUgcmVhbCBkb2xsYXIgY3V0IGdpdmVzIHBhcmVudHMgdGhlIGZhY3RzIHRoZXkgbmVlZC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjJyxcbiAgICAgICAgICAgIHRleHQ6ICdkZW1vbGlzaGluZyBhbGwgZm91ciBzY2hvb2wgYnVpbGRpbmdzJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ2V4YWdnZXJhdGVkJyxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnU3RheSBhY2N1cmF0ZVx1MjAxNGxpYnJhcnkgZnVuZGluZyB3YXMgY3V0IGJ5ICQyNDAsMDAwLCBub3QgdGhlIGJ1aWxkaW5ncyB0aGVtc2VsdmVzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzUtczMnLFxuICAgICAgICBvcmlnaW5hbDogJ2NyZWF0aXZlIGVucmljaG1lbnQgY29uc29saWRhdGlvbicsXG4gICAgICAgIHBsYWluVHJ1dGg6ICdzbGFzaGluZyAkMTgwLDAwMCBmcm9tIG11c2ljIGFuZCBhcnQnLFxuICAgICAgICByZXF1aXJlc1NvdXJjZUNoZWNrOiB0cnVlLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdhJyxcbiAgICAgICAgICAgIHRleHQ6ICdzbGFzaGluZyAkMTgwLDAwMCBmcm9tIG11c2ljIGFuZCBhcnQnLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdSaWdodCBvbiB0aGUgbW9uZXkhIFwiQ29uc29saWRhdGlvblwiIG9mdGVuIGRpc2d1aXNlcyBkZWVwIHByb2dyYW0gY3V0cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiJyxcbiAgICAgICAgICAgIHRleHQ6ICdjb21iaW5pbmcgYXJ0IGFuZCBtdXNpYyBpbnRvIG1lZ2EtZmVzdGl2YWxzJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ3N0aWxsX3NwaW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdMb29rIGF0IHRoZSBsaW5lIGl0ZW06IG11c2ljIGFuZCBhcnQgZHJvcHBlZCBmcm9tICQyNjAsMDAwIGRvd24gdG8gJDgwLDAwMC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjJyxcbiAgICAgICAgICAgIHRleHQ6ICdjYW5jZWxpbmcgbWF0aCBhbmQgc2NpZW5jZSBjbGFzc2VzIHRvbycsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFnZ2VyYXRlZCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1RoZSBidWRnZXQgc2hlZXQgb25seSBkb2N1bWVudHMgY3V0cyB0byBsaWJyYXJpZXMsIG11c2ljLCBhbmQgYXJ0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzUtczQnLFxuICAgICAgICBvcmlnaW5hbDogJ21vZGVybiBmaXNjYWwgc3Rld2FyZHNoaXAnLFxuICAgICAgICBwbGFpblRydXRoOiAnYW4gb3ZlcmFsbCAkNDExLDAwMCBzdHVkZW50IHByb2dyYW0gY3V0JyxcbiAgICAgICAgcmVxdWlyZXNTb3VyY2VDaGVjazogdHJ1ZSxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYScsXG4gICAgICAgICAgICB0ZXh0OiAnbW9yZSBmdW5kaW5nIGZvciBldmVyeSBzaW5nbGUgY2xhc3Nyb29tJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICB0cmFwVHlwZTogJ3N0aWxsX3NwaW4nLFxuICAgICAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgICAgICdBZGQgdXAgdGhlIGJ1ZGdldCBsaW5lczogKyQ5SyBtaW51cyAkNDIwSyBpcyBhIG5ldCBjdXQgb2YgJDQxMSwwMDAuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYicsXG4gICAgICAgICAgICB0ZXh0OiAnYW4gb3ZlcmFsbCAkNDExLDAwMCBzdHVkZW50IHByb2dyYW0gY3V0JyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICAgICAnTWFzdGVyZnVsIGNvcHkgZWRpdGluZyEgUHV0dGluZyB0aGUgbmV0IHRvdGFsIGluIHBsYWluIHZpZXcgZGVmZWF0cyBjaGVycnktcGlja2luZy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjJyxcbiAgICAgICAgICAgIHRleHQ6ICd0aGUgZGlzdHJpY3QgZ29pbmcgY29tcGxldGVseSBiYW5rcnVwdCcsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgdHJhcFR5cGU6ICdleGFnZ2VyYXRlZCcsXG4gICAgICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAgICAgJ1JlcG9ydCB0aGUgdmVyaWZpZWQgLSQ0MTEsMDAwIG5ldCBjdXQgd2l0aG91dCBzcGVjdWxhdGluZyBhYm91dCBiYW5rcnVwdGN5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjbGFpbXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNS1jbDEnLFxuICAgICAgICB0ZXh0OiAnTGlicmFyeSBmdW5kaW5nIGRyb3BwZWQgJDI0MCwwMDA7IGFydHMgZHJvcHBlZCAkMTgwLDAwMCcsXG4gICAgICAgIGNhdGVnb3J5OiAnZmFjdCcsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnTGluZS1pdGVtIGZpZ3VyZXMgZnJvbSB0aGUgcHVibGljIGJvYXJkIHBhY2tldFx1MjAxNEhhcmQgTWV0cmljLicsXG4gICAgICAgIHJlcXVpcmVzU291cmNlQ2hlY2s6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1LWNsMicsXG4gICAgICAgIHRleHQ6ICdGdXR1cmUtZm9jdXNlZCB2aXNpb24gZm9yIGV2ZXJ5IGhvdXNlaG9sZCcsXG4gICAgICAgIGNhdGVnb3J5OiAnc3BpbicsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnVXBiZWF0IHBvbGl0aWNhbCBmcmFtaW5nIHdpdGggbm8gY29uY3JldGUgcHJvb2ZcdTIwMTRWYWd1ZSBTcGluLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1LWNsMycsXG4gICAgICAgIHRleHQ6ICdRdWl6IGFwcCBsaWNlbnNlIHNwZW5kaW5nIHJvc2UgZnJvbSAkOSwwMDAgdG8gJDE4LDAwMCcsXG4gICAgICAgIGNhdGVnb3J5OiAnZmFjdCcsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnVHJ1ZSBkb2xsYXIgZmlndXJlc1x1MjAxNGEgSGFyZCBNZXRyaWMgKGV2ZW4gaWYgY2hlcnJ5LXBpY2tlZCBpbiB0aGUgaGVhZGxpbmUhKS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNS1jbDQnLFxuICAgICAgICB0ZXh0OiAnQm9sZCBsZWFwIGludG8gbW9kZXJuIGV4Y2VsbGVuY2UnLFxuICAgICAgICBjYXRlZ29yeTogJ3NwaW4nLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1ZhZ3VlIHByYWlzZSB1c2VkIHRvIGRpc3RyYWN0IGZyb20gbWFqb3IgY3V0c1x1MjAxNFZhZ3VlIFNwaW4uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB0YWtlYXdheTpcbiAgICAgICdBIGRyYW1hdGljIHBlcmNlbnRhZ2UgKFwiMTAwJSBpbmNyZWFzZSFcIikgY2FuIGhpZGUgdGlueSBkb2xsYXIgYW1vdW50cyB3aGlsZSBidXJ5aW5nIG1hc3NpdmUgY3V0cy4gQWx3YXlzIGFzazogXCIxMDAlIG9mIGhvdyBtdWNoP1wiJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDQVNFUywgQ09OQ0VQVFMgfSBmcm9tICcuL2RhdGEvY2FzZXMnO1xuaW1wb3J0IHtcbiAgQ2FzZURhdGEsXG4gIENhc2VSZXN1bHQsXG4gIENvbmNlcHRJZCxcbiAgUnVudGltZUdhbWVTdGF0ZSxcbiAgU2F2ZURhdGEsXG4gIFZhbmNlTW9vZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcblxuY29uc3QgU0FWRV9LRVkgPSAncHJlc3Nfcm9vbV9kZXNwaW5uZXJfc2F2ZV92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHVubG9ja2VkQ2FzZUluZGV4OiAwLFxuICBoaWdoU2NvcmU6IDAsXG4gIGNvbXBsZXRlZENhc2VzOiB7fSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgVmFuY2VNZXNzYWdlIHtcbiAgbW9vZDogVmFuY2VNb29kO1xuICB0ZXh0OiBzdHJpbmc7XG4gIGJhZGdlPzogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZUVuZ2luZSBleHRlbmRzIEV2ZW50RW1pdHRlciB7XG4gIHB1YmxpYyBzdGF0ZTogUnVudGltZUdhbWVTdGF0ZTtcbiAgcHVibGljIHNhdmU6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHB1YmxpYyBkZWNvZGVkU3BpbklkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwdWJsaWMgc29ydGVkQ2xhaW1zID0gbmV3IE1hcDxzdHJpbmcsICdmYWN0JyB8ICdzcGluJz4oKTtcbiAgcHVibGljIG1pc3Rha2VzID0gMDtcbiAgcHVibGljIHRvdGFsQXR0ZW1wdHMgPSAwO1xuICBwdWJsaWMgbGFzdEZlZWRiYWNrOiB7IHR5cGU6ICdnb29kJyB8ICdiYWQnIHwgJ2luZm8nOyB0ZXh0OiBzdHJpbmcgfSB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgbGFzdENhc2VSZXN1bHQ6IENhc2VSZXN1bHQgfCBudWxsID0gbnVsbDtcbiAgcHVibGljIHZhbmNlOiBWYW5jZU1lc3NhZ2UgPSB7XG4gICAgbW9vZDogJ3dlbGNvbWUnLFxuICAgIHRleHQ6ICdSZWFkeSB0byBjdXQgdGhyb3VnaCBjb3Jwb3JhdGUgc3BpbiBhbmQgcHJpbnQgdGhlIHBsYWluIHRydXRoPycsXG4gICAgYmFkZ2U6ICdFRElUT1IgVkFOQ0UnLFxuICB9O1xuXG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBsYXN0V2hvbGVTZWNvbmQgPSAwO1xuICBwcml2YXRlIHN0YW1wVGltZW91dCA9IDA7XG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3Ioc291bmQ6IFNvdW5kQ29udHJvbGxlcikge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5zb3VuZCA9IHNvdW5kO1xuICAgIGNvbnN0IGZpcnN0Q2FzZSA9IENBU0VTWzBdO1xuICAgIHRoaXMuc3RhdGUgPSB7XG4gICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGNhc2VJbmRleDogMCxcbiAgICAgICAgZGVjb2RlZENvdW50OiAwLFxuICAgICAgICB0b3RhbFNwaW5Db3VudDogZmlyc3RDYXNlLnNwaW5QaHJhc2VzLmxlbmd0aCxcbiAgICAgICAgc29ydGVkQ291bnQ6IDAsXG4gICAgICAgIHRvdGFsQ2xhaW1Db3VudDogZmlyc3RDYXNlLmNsYWltcy5sZW5ndGgsXG4gICAgICAgIHNvdXJjZUNoZWNrZWQ6ICFmaXJzdENhc2Uuc291cmNlRG9jLFxuICAgICAgICBhY2N1cmFjeTogMTAwLFxuICAgICAgICB0aW1lUmVtYWluaW5nOiBmaXJzdENhc2UuZGVhZGxpbmVTZWNvbmRzLFxuICAgICAgICBzdGFtcGVkOiBmYWxzZSxcbiAgICAgIH0sXG4gICAgICBwYXVzZWQ6IGZhbHNlLFxuICAgICAgYWN0aXZlU3BpbklkOiBudWxsLFxuICAgICAgYWN0aXZlQ29uY2VwdElkOiBudWxsLFxuICAgICAgc291cmNlRHJhd2VyT3BlbjogZmFsc2UsXG4gICAgICBnbG9zc2FyeU9wZW46IGZhbHNlLFxuICAgICAgY2FzZVNlbGVjdE9wZW46IGZhbHNlLFxuICAgICAgdHV0b3JpYWxTdGVwOiAwLFxuICAgIH07XG4gIH1cblxuICBhc3luYyBpbml0U3RvcmFnZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlID0ge1xuICAgICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgICAgdW5sb2NrZWRDYXNlSW5kZXg6IE51bWJlci5pc0Zpbml0ZShyYXcudW5sb2NrZWRDYXNlSW5kZXgpXG4gICAgICAgICAgICA/IE1hdGgubWF4KDAsIE1hdGgubWluKENBU0VTLmxlbmd0aCAtIDEsIE51bWJlcihyYXcudW5sb2NrZWRDYXNlSW5kZXgpKSlcbiAgICAgICAgICAgIDogMCxcbiAgICAgICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaFNjb3JlKSA/IE51bWJlcihyYXcuaGlnaFNjb3JlKSA6IDAsXG4gICAgICAgICAgY29tcGxldGVkQ2FzZXM6XG4gICAgICAgICAgICByYXcuY29tcGxldGVkQ2FzZXMgJiYgdHlwZW9mIHJhdy5jb21wbGV0ZWRDYXNlcyA9PT0gJ29iamVjdCdcbiAgICAgICAgICAgICAgPyB7IC4uLnJhdy5jb21wbGV0ZWRDYXNlcyB9XG4gICAgICAgICAgICAgIDoge30sXG4gICAgICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KHJhdy5zZWVuQ29uY2VwdHMpXG4gICAgICAgICAgICA/IHJhdy5zZWVuQ29uY2VwdHMuZmlsdGVyKChjKTogYyBpcyBDb25jZXB0SWQgPT4gYyBpbiBDT05DRVBUUylcbiAgICAgICAgICAgIDogW10sXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLnNhdmUgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgICB9XG5cbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgW1NBVkVfS0VZXTogdGhpcy5zYXZlLFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgICApO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICBnZXQgY3VycmVudENhc2UoKTogQ2FzZURhdGEge1xuICAgIHJldHVybiBDQVNFU1t0aGlzLnN0YXRlLnBsYXllci5jYXNlSW5kZXhdID8/IENBU0VTWzBdO1xuICB9XG5cbiAgaXNSZWFkeVRvQXBwcm92ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZTtcbiAgICByZXR1cm4gKFxuICAgICAgdGhpcy5kZWNvZGVkU3Bpbklkcy5zaXplID49IGMuc3BpblBocmFzZXMubGVuZ3RoICYmXG4gICAgICB0aGlzLnNvcnRlZENsYWltcy5zaXplID49IGMuY2xhaW1zLmxlbmd0aCAmJlxuICAgICAgIXRoaXMuc3RhdGUucGxheWVyLnN0YW1wZWRcbiAgICApO1xuICB9XG5cbiAgc3RhcnRTaGlmdChjYXNlSW5kZXg/OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFBsYXlCZ20oKTtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ3BhcGVyJywgeyB2b2x1bWU6IDAuNyB9KTtcblxuICAgIGNvbnN0IGlkeCA9XG4gICAgICBjYXNlSW5kZXggIT09IHVuZGVmaW5lZFxuICAgICAgICA/IE1hdGgubWF4KDAsIE1hdGgubWluKENBU0VTLmxlbmd0aCAtIDEsIGNhc2VJbmRleCkpXG4gICAgICAgIDogMDtcbiAgICBjb25zdCBjID0gQ0FTRVNbaWR4XTtcblxuICAgIHRoaXMuZGVjb2RlZFNwaW5JZHMuY2xlYXIoKTtcbiAgICB0aGlzLnNvcnRlZENsYWltcy5jbGVhcigpO1xuICAgIHRoaXMubWlzdGFrZXMgPSAwO1xuICAgIHRoaXMudG90YWxBdHRlbXB0cyA9IDA7XG4gICAgdGhpcy5sYXN0RmVlZGJhY2sgPSBudWxsO1xuICAgIHRoaXMubGFzdENhc2VSZXN1bHQgPSBudWxsO1xuICAgIHRoaXMuc3RhbXBUaW1lb3V0ID0gMDtcblxuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVTcGluSWQgPSBudWxsO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlQ29uY2VwdElkID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLnNvdXJjZURyYXdlck9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLnN0YXRlLmdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuc3RhdGUuY2FzZVNlbGVjdE9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9IGMuaXNUdXRvcmlhbCA/IDEgOiAwO1xuXG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIgPSB7XG4gICAgICBjYXNlSW5kZXg6IGlkeCxcbiAgICAgIGRlY29kZWRDb3VudDogMCxcbiAgICAgIHRvdGFsU3BpbkNvdW50OiBjLnNwaW5QaHJhc2VzLmxlbmd0aCxcbiAgICAgIHNvcnRlZENvdW50OiAwLFxuICAgICAgdG90YWxDbGFpbUNvdW50OiBjLmNsYWltcy5sZW5ndGgsXG4gICAgICBzb3VyY2VDaGVja2VkOiAhYy5zb3VyY2VEb2MsXG4gICAgICBhY2N1cmFjeTogMTAwLFxuICAgICAgdGltZVJlbWFpbmluZzogYy5kZWFkbGluZVNlY29uZHMsXG4gICAgICBzdGFtcGVkOiBmYWxzZSxcbiAgICB9O1xuICAgIHRoaXMubGFzdFdob2xlU2Vjb25kID0gTWF0aC5jZWlsKGMuZGVhZGxpbmVTZWNvbmRzKTtcblxuICAgIHRoaXMudmFuY2UgPSB7XG4gICAgICBtb29kOiBjLmlzVHV0b3JpYWwgPyAnZXhwbGFpbicgOiAnd2VsY29tZScsXG4gICAgICB0ZXh0OiBjLnZhbmNlSW50cm8sXG4gICAgICBiYWRnZTogYy5pc1R1dG9yaWFsID8gJ1RVVE9SSUFMIFx1MjAyMiBTVEVQIDEnIDogYENBU0UgJHtjLmNhc2VOdW1iZXJ9IEJSSUVGYCxcbiAgICB9O1xuXG4gICAgLy8gVHJpZ2dlciBpbnRybyBjb25jZXB0IHBvcHVwIGZvciBub24tdHV0b3JpYWwgY2FzZXMgaWYgdW5zZWVuXG4gICAgaWYgKCFjLmlzVHV0b3JpYWwpIHtcbiAgICAgIGNvbnN0IHVuc2VlbiA9IGMuaW50cm9Db25jZXB0cy5maW5kKChpZCkgPT4gIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoaWQpKTtcbiAgICAgIGlmICh1bnNlZW4pIHtcbiAgICAgICAgdGhpcy5vcGVuQ29uY2VwdFBvcHVwKHVuc2Vlbik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgfVxuXG4gIG9wZW5Db25jZXB0UG9wdXAoaWQ6IENvbmNlcHRJZCwgbWFya1NlZW4gPSB0cnVlKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVDb25jZXB0SWQgPSBpZDtcbiAgICBpZiAobWFya1NlZW4gJiYgIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoaWQpKSB7XG4gICAgICB0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLnB1c2goaWQpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICBjbG9zZUNvbmNlcHRQb3B1cCgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZUNvbmNlcHRJZCA9IG51bGw7XG4gICAgdGhpcy5zb3VuZC5wbGF5KCdoaWdobGlnaHQnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgb3BlblNwaW4oc3BpbklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnBsYXllci5zdGFtcGVkKSByZXR1cm47XG4gICAgaWYgKHRoaXMuZGVjb2RlZFNwaW5JZHMuaGFzKHNwaW5JZCkpIHJldHVybjtcblxuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIGNvbnN0IHBocmFzZSA9IGMuc3BpblBocmFzZXMuZmluZCgocCkgPT4gcC5pZCA9PT0gc3BpbklkKTtcbiAgICBpZiAoIXBocmFzZSkgcmV0dXJuO1xuXG4gICAgdGhpcy5zb3VuZC5wbGF5KCdsZW5zT3BlbicsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlU3BpbklkID0gc3BpbklkO1xuICAgIHRoaXMubGFzdEZlZWRiYWNrID0gbnVsbDtcblxuICAgIC8vIFRyaWdnZXIgdHV0b3JpYWwgRXVwaGVtaXNtIGNvbmNlcHQgcG9wdXAgb24gZmlyc3QgY2xpY2sgaW4gQ2FzZSAxXG4gICAgaWYgKHBocmFzZS5jb25jZXB0SWQgJiYgIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMocGhyYXNlLmNvbmNlcHRJZCkpIHtcbiAgICAgIHRoaXMub3BlbkNvbmNlcHRQb3B1cChwaHJhc2UuY29uY2VwdElkLCB0cnVlKTtcbiAgICB9XG5cbiAgICBpZiAocGhyYXNlLnJlcXVpcmVzU291cmNlQ2hlY2sgJiYgIXRoaXMuc3RhdGUucGxheWVyLnNvdXJjZUNoZWNrZWQgJiYgYy5zb3VyY2VEb2MpIHtcbiAgICAgIHRoaXMudmFuY2UgPSB7XG4gICAgICAgIG1vb2Q6ICdza2VwdGljYWwnLFxuICAgICAgICB0ZXh0OiBgVGlwOiBUYXAgXCJDSEVDSyBTT1VSQ0VcIiBvbiB0aGUgQ2xpcGJvYXJkIHRvIGluc3BlY3QgdGhlICR7Yy5zb3VyY2VEb2MudGl0bGV9IGJlZm9yZSBjaG9vc2luZyFgLFxuICAgICAgICBiYWRnZTogJ0ZBQ1QtQ0hFQ0sgVElQJyxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdsZW5zJywgeyBhY3RpdmU6IHRydWUgfSk7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgfVxuXG4gIGNsb3NlU3BpbigpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZVNwaW5JZCA9IG51bGw7XG4gICAgdGhpcy5lbWl0KCdsZW5zJywgeyBhY3RpdmU6IGZhbHNlIH0pO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICBzZWxlY3RTcGluQ2hvaWNlKHNwaW5JZDogc3RyaW5nLCBjaG9pY2VJZDogc3RyaW5nLCBjbGllbnRYPzogbnVtYmVyLCBjbGllbnRZPzogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5wbGF5ZXIuc3RhbXBlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIGNvbnN0IHBocmFzZSA9IGMuc3BpblBocmFzZXMuZmluZCgocCkgPT4gcC5pZCA9PT0gc3BpbklkKTtcbiAgICBpZiAoIXBocmFzZSB8fCB0aGlzLmRlY29kZWRTcGluSWRzLmhhcyhzcGluSWQpKSByZXR1cm47XG4gICAgY29uc3QgY2hvaWNlID0gcGhyYXNlLmNob2ljZXMuZmluZCgoY2gpID0+IGNoLmlkID09PSBjaG9pY2VJZCk7XG4gICAgaWYgKCFjaG9pY2UpIHJldHVybjtcblxuICAgIHRoaXMudG90YWxBdHRlbXB0cyArPSAxO1xuXG4gICAgaWYgKGNob2ljZS5pc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuZGVjb2RlZFNwaW5JZHMuYWRkKHNwaW5JZCk7XG4gICAgICB0aGlzLnN0YXRlLnBsYXllci5kZWNvZGVkQ291bnQgPSB0aGlzLmRlY29kZWRTcGluSWRzLnNpemU7XG4gICAgICB0aGlzLnN0YXRlLnNjb3JlICs9IDE1MDtcbiAgICAgIHRoaXMuc3RhdGUuYWN0aXZlU3BpbklkID0gbnVsbDtcbiAgICAgIHRoaXMudXBkYXRlQWNjdXJhY3koKTtcbiAgICAgIHRoaXMuc291bmQucGxheSgnY29ycmVjdCcsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgICB0aGlzLmxhc3RGZWVkYmFjayA9IHsgdHlwZTogJ2dvb2QnLCB0ZXh0OiBjaG9pY2UuZmVlZGJhY2sgfTtcblxuICAgICAgdGhpcy5lbWl0KCdsZW5zJywgeyBhY3RpdmU6IGZhbHNlIH0pO1xuICAgICAgdGhpcy5lbWl0KCdzcGFyaycsIHsgY2xpZW50WCwgY2xpZW50WSB9KTtcblxuICAgICAgaWYgKGMuaXNUdXRvcmlhbCAmJiB0aGlzLmRlY29kZWRTcGluSWRzLnNpemUgPT09IDEpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgICB0aGlzLnZhbmNlID0ge1xuICAgICAgICAgIG1vb2Q6ICdjZWxlYnJhdGUnLFxuICAgICAgICAgIHRleHQ6ICdOYWlsZWQgaXQhIFwiU3RyYXRlZ2ljIHdvcmtmb3JjZSByaWdodHNpemluZ1wiIG1lYW5zIGxheW9mZnMuIE5vdyBkZWNvZGUgdGhlIG90aGVyIGdsb3dpbmcgcGhyYXNlcywgdGhlbiBzb3J0IHRoZSBjbGFpbXMgb24geW91ciBDbGlwYm9hcmQhJyxcbiAgICAgICAgICBiYWRnZTogJ1RVVE9SSUFMIFx1MjAyMiBTVEVQIDInLFxuICAgICAgICB9O1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmlzUmVhZHlUb0FwcHJvdmUoKSkge1xuICAgICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9IGMuaXNUdXRvcmlhbCA/IDQgOiAwO1xuICAgICAgICB0aGlzLnZhbmNlID0ge1xuICAgICAgICAgIG1vb2Q6ICdjZWxlYnJhdGUnLFxuICAgICAgICAgIHRleHQ6IGMudmFuY2VSZWFkeSxcbiAgICAgICAgICBiYWRnZTogJ1JFQURZIEZPUiBQUklOVCcsXG4gICAgICAgIH07XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuZGVjb2RlZFNwaW5JZHMuc2l6ZSA9PT0gYy5zcGluUGhyYXNlcy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPSBjLmlzVHV0b3JpYWwgPyAzIDogMDtcbiAgICAgICAgaWYgKCF0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKCdoYXJkX21ldHJpYycpKSB7XG4gICAgICAgICAgdGhpcy5vcGVuQ29uY2VwdFBvcHVwKCdoYXJkX21ldHJpYycsIHRydWUpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMudmFuY2UgPSB7XG4gICAgICAgICAgbW9vZDogJ2V4cGxhaW4nLFxuICAgICAgICAgIHRleHQ6ICdBbGwgc3BpbiBwaHJhc2VzIGRlY29kZWQhIE5vdyBzb3J0IGVhY2ggY2xhaW0gb24gdGhlIENsaXBib2FyZCBpbnRvIEZBQ1QgKEhhcmQgTWV0cmljKSBvciBTUElOIChWYWd1ZSBCdXp6d29yZHMpLicsXG4gICAgICAgICAgYmFkZ2U6IGMuaXNUdXRvcmlhbCA/ICdUVVRPUklBTCBcdTIwMjIgU1RFUCAzJyA6ICdTT1JUIENMQUlNUycsXG4gICAgICAgIH07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnZhbmNlID0ge1xuICAgICAgICAgIG1vb2Q6ICdjZWxlYnJhdGUnLFxuICAgICAgICAgIHRleHQ6IGNob2ljZS5mZWVkYmFjayxcbiAgICAgICAgICBiYWRnZTogJ0NMRUFOIFRSQU5TTEFUSU9OJyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5taXN0YWtlcyArPSAxO1xuICAgICAgdGhpcy5zdGF0ZS5zY29yZSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuc2NvcmUgLSAyNSk7XG4gICAgICB0aGlzLnN0YXRlLnBsYXllci50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoNSwgdGhpcy5zdGF0ZS5wbGF5ZXIudGltZVJlbWFpbmluZyAtIDUpO1xuICAgICAgdGhpcy51cGRhdGVBY2N1cmFjeSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCd3cm9uZycsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICAgICAgdGhpcy5sYXN0RmVlZGJhY2sgPSB7IHR5cGU6ICdiYWQnLCB0ZXh0OiBjaG9pY2UuZmVlZGJhY2sgfTtcbiAgICAgIHRoaXMudmFuY2UgPSB7XG4gICAgICAgIG1vb2Q6ICdza2VwdGljYWwnLFxuICAgICAgICB0ZXh0OiBjaG9pY2UuZmVlZGJhY2ssXG4gICAgICAgIGJhZGdlOiBjaG9pY2UudHJhcFR5cGUgPT09ICdleGFnZ2VyYXRlZCcgPyAnQVZPSUQgRVhBR0dFUkFUSU9OJyA6ICdTVElMTCBTUElOIScsXG4gICAgICB9O1xuICAgICAgdGhpcy5lbWl0KCd3cm9uZycpO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICBzb3J0Q2xhaW0oY2xhaW1JZDogc3RyaW5nLCBjYXRlZ29yeTogJ2ZhY3QnIHwgJ3NwaW4nLCBjbGllbnRYPzogbnVtYmVyLCBjbGllbnRZPzogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5wbGF5ZXIuc3RhbXBlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIGNvbnN0IGNsYWltID0gYy5jbGFpbXMuZmluZCgoY2wpID0+IGNsLmlkID09PSBjbGFpbUlkKTtcbiAgICBpZiAoIWNsYWltIHx8IHRoaXMuc29ydGVkQ2xhaW1zLmhhcyhjbGFpbUlkKSkgcmV0dXJuO1xuXG4gICAgaWYgKCF0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKCdoYXJkX21ldHJpYycpKSB7XG4gICAgICB0aGlzLm9wZW5Db25jZXB0UG9wdXAoJ2hhcmRfbWV0cmljJywgdHJ1ZSk7XG4gICAgfVxuXG4gICAgdGhpcy50b3RhbEF0dGVtcHRzICs9IDE7XG5cbiAgICBpZiAoY2xhaW0uY2F0ZWdvcnkgPT09IGNhdGVnb3J5KSB7XG4gICAgICB0aGlzLnNvcnRlZENsYWltcy5zZXQoY2xhaW1JZCwgY2F0ZWdvcnkpO1xuICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIuc29ydGVkQ291bnQgPSB0aGlzLnNvcnRlZENsYWltcy5zaXplO1xuICAgICAgdGhpcy5zdGF0ZS5zY29yZSArPSAxMDA7XG4gICAgICB0aGlzLnVwZGF0ZUFjY3VyYWN5KCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ2NvcnJlY3QnLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgICAgIHRoaXMubGFzdEZlZWRiYWNrID0geyB0eXBlOiAnZ29vZCcsIHRleHQ6IGNsYWltLmV4cGxhbmF0aW9uIH07XG4gICAgICB0aGlzLmVtaXQoJ3NwYXJrJywgeyBjbGllbnRYLCBjbGllbnRZIH0pO1xuXG4gICAgICBpZiAodGhpcy5pc1JlYWR5VG9BcHByb3ZlKCkpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPSBjLmlzVHV0b3JpYWwgPyA0IDogMDtcbiAgICAgICAgdGhpcy52YW5jZSA9IHtcbiAgICAgICAgICBtb29kOiAnY2VsZWJyYXRlJyxcbiAgICAgICAgICB0ZXh0OiBjLnZhbmNlUmVhZHksXG4gICAgICAgICAgYmFkZ2U6ICdSRUFEWSBGT1IgUFJJTlQnLFxuICAgICAgICB9O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy52YW5jZSA9IHtcbiAgICAgICAgICBtb29kOiAnY2VsZWJyYXRlJyxcbiAgICAgICAgICB0ZXh0OiBjbGFpbS5leHBsYW5hdGlvbixcbiAgICAgICAgICBiYWRnZTogY2F0ZWdvcnkgPT09ICdmYWN0JyA/ICdIQVJEIE1FVFJJQyBWRVJJRklFRCcgOiAnVkFHVUUgU1BJTiBGTEFHR0VEJyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5taXN0YWtlcyArPSAxO1xuICAgICAgdGhpcy5zdGF0ZS5zY29yZSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuc2NvcmUgLSAyMCk7XG4gICAgICB0aGlzLnN0YXRlLnBsYXllci50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoNSwgdGhpcy5zdGF0ZS5wbGF5ZXIudGltZVJlbWFpbmluZyAtIDQpO1xuICAgICAgdGhpcy51cGRhdGVBY2N1cmFjeSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCd3cm9uZycsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgICAgY29uc3QgaGludCA9XG4gICAgICAgIGNsYWltLmNhdGVnb3J5ID09PSAnZmFjdCdcbiAgICAgICAgICA/ICdMb29rIGNsb3NlbHlcdTIwMTR0aGF0IGNsYWltIGhhcyBhIHNwZWNpZmljIG51bWJlciwgZGF0ZSwgb3IgY2hlY2thYmxlIHJlY29yZC4gVGhhdCBtYWtlcyBpdCBhIEhBUkQgTUVUUklDISdcbiAgICAgICAgICA6ICdObyBtZWFzdXJhYmxlIHByb29mIG9yIG51bWJlcnMgdGhlcmVcdTIwMTRqdXN0IHVwYmVhdCBidXp6d29yZHMuIFRoYXQgYmVsb25ncyBpbiBWQUdVRSBTUElOISc7XG4gICAgICB0aGlzLmxhc3RGZWVkYmFjayA9IHsgdHlwZTogJ2JhZCcsIHRleHQ6IGhpbnQgfTtcbiAgICAgIHRoaXMudmFuY2UgPSB7XG4gICAgICAgIG1vb2Q6ICdza2VwdGljYWwnLFxuICAgICAgICB0ZXh0OiBoaW50LFxuICAgICAgICBiYWRnZTogJ0NIRUNLIEFHQUlOJyxcbiAgICAgIH07XG4gICAgICB0aGlzLmVtaXQoJ3dyb25nJyk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgfVxuXG4gIHRvZ2dsZVNvdXJjZURyYXdlcihvcGVuPzogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIGlmICghYy5zb3VyY2VEb2MpIHJldHVybjtcbiAgICBjb25zdCBuZXh0ID0gb3BlbiA/PyAhdGhpcy5zdGF0ZS5zb3VyY2VEcmF3ZXJPcGVuO1xuICAgIHRoaXMuc3RhdGUuc291cmNlRHJhd2VyT3BlbiA9IG5leHQ7XG4gICAgaWYgKG5leHQpIHtcbiAgICAgIHRoaXMuc291bmQucGxheSgncGFwZXInLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgICAgIGlmICghdGhpcy5zdGF0ZS5wbGF5ZXIuc291cmNlQ2hlY2tlZCkge1xuICAgICAgICB0aGlzLnN0YXRlLnBsYXllci5zb3VyY2VDaGVja2VkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zdGF0ZS5zY29yZSArPSA3NTtcbiAgICAgICAgdGhpcy52YW5jZSA9IHtcbiAgICAgICAgICBtb29kOiAnZXhwbGFpbicsXG4gICAgICAgICAgdGV4dDogYFNtYXJ0IG1vdmUhIENvbXBhcmluZyB0aGUgcHJlc3MgcmVsZWFzZSB0byBcIiR7Yy5zb3VyY2VEb2MudGl0bGV9XCIgZXhwb3NlcyB0aGUgcmVhbCBudW1iZXJzLmAsXG4gICAgICAgICAgYmFkZ2U6ICdTT1VSQ0UgVkVSSUZJRUQnLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgdG9nZ2xlR2xvc3Nhcnkob3Blbj86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmdsb3NzYXJ5T3BlbiA9IG9wZW4gPz8gIXRoaXMuc3RhdGUuZ2xvc3NhcnlPcGVuO1xuICAgIGlmICh0aGlzLnN0YXRlLmdsb3NzYXJ5T3Blbikge1xuICAgICAgdGhpcy5zdGF0ZS5jYXNlU2VsZWN0T3BlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdwYXBlcicsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgIH1cbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgdG9nZ2xlQ2FzZVNlbGVjdChvcGVuPzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuY2FzZVNlbGVjdE9wZW4gPSBvcGVuID8/ICF0aGlzLnN0YXRlLmNhc2VTZWxlY3RPcGVuO1xuICAgIGlmICh0aGlzLnN0YXRlLmNhc2VTZWxlY3RPcGVuKSB7XG4gICAgICB0aGlzLnN0YXRlLmdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdwYXBlcicsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgIH1cbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgYXBwcm92ZUNvcHkoY2xpZW50WD86IG51bWJlciwgY2xpZW50WT86IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5pc1JlYWR5VG9BcHByb3ZlKCkpIHJldHVybjtcblxuICAgIHRoaXMuc3RhdGUucGxheWVyLnN0YW1wZWQgPSB0cnVlO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlU3BpbklkID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLnNvdXJjZURyYXdlck9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ3N0YW1wJywgeyB2b2x1bWU6IDAuOTUgfSk7XG4gICAgdGhpcy5lbWl0KCdzdGFtcCcsIHsgY2xpZW50WCwgY2xpZW50WSB9KTtcblxuICAgIC8vIENhbGN1bGF0ZSBib251cyAmIGdyYWRlXG4gICAgY29uc3QgdGltZUJvbnVzID0gTWF0aC5yb3VuZCh0aGlzLnN0YXRlLnBsYXllci50aW1lUmVtYWluaW5nICogMik7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSArPSB0aW1lQm9udXM7XG4gICAgY29uc3QgYWNjID0gdGhpcy5zdGF0ZS5wbGF5ZXIuYWNjdXJhY3k7XG4gICAgY29uc3QgZ3JhZGU6ICdTJyB8ICdBJyB8ICdCJyB8ICdDJyA9XG4gICAgICBhY2MgPj0gOTUgJiYgdGhpcy5taXN0YWtlcyA9PT0gMFxuICAgICAgICA/ICdTJ1xuICAgICAgICA6IGFjYyA+PSA4NVxuICAgICAgICAgID8gJ0EnXG4gICAgICAgICAgOiBhY2MgPj0gNzBcbiAgICAgICAgICAgID8gJ0InXG4gICAgICAgICAgICA6ICdDJztcblxuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIGNvbnN0IHJlc3VsdDogQ2FzZVJlc3VsdCA9IHtcbiAgICAgIGNhc2VJZDogYy5pZCxcbiAgICAgIHNjb3JlOiB0aGlzLnN0YXRlLnNjb3JlLFxuICAgICAgYWNjdXJhY3k6IGFjYyxcbiAgICAgIHRpbWVSZW1haW5pbmc6IE1hdGgucm91bmQodGhpcy5zdGF0ZS5wbGF5ZXIudGltZVJlbWFpbmluZyksXG4gICAgICBncmFkZSxcbiAgICAgIG1pc3Rha2VzOiB0aGlzLm1pc3Rha2VzLFxuICAgIH07XG4gICAgdGhpcy5sYXN0Q2FzZVJlc3VsdCA9IHJlc3VsdDtcblxuICAgIC8vIFBlcnNpc3QgcHJvZ3Jlc3NcbiAgICB0aGlzLnNhdmUuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlLmhpZ2hTY29yZSwgdGhpcy5zdGF0ZS5zY29yZSk7XG4gICAgdGhpcy5zYXZlLnVubG9ja2VkQ2FzZUluZGV4ID0gTWF0aC5tYXgoXG4gICAgICB0aGlzLnNhdmUudW5sb2NrZWRDYXNlSW5kZXgsXG4gICAgICBNYXRoLm1pbihDQVNFUy5sZW5ndGggLSAxLCB0aGlzLnN0YXRlLnBsYXllci5jYXNlSW5kZXggKyAxKVxuICAgICk7XG4gICAgY29uc3QgcHJldiA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRDYXNlc1tjLmlkXTtcbiAgICBpZiAoIXByZXYgfHwgcmVzdWx0LnNjb3JlID4gcHJldi5zY29yZSkge1xuICAgICAgdGhpcy5zYXZlLmNvbXBsZXRlZENhc2VzW2MuaWRdID0gcmVzdWx0O1xuICAgIH1cbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgdGhpcy5zYXZlKTtcblxuICAgIHRoaXMuc3RhbXBUaW1lb3V0ID0gMS4xNTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgbmV4dENhc2UoKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dElkeCA9IHRoaXMuc3RhdGUucGxheWVyLmNhc2VJbmRleCArIDE7XG4gICAgaWYgKG5leHRJZHggPCBDQVNFUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuc3RhcnRTaGlmdChuZXh0SWR4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gUmVwbGF5IGZyb20gY2FzZSAxIGtlZXBpbmcgY3VtdWxhdGl2ZSBoaWdoIHNjb3JlXG4gICAgICB0aGlzLnN0YXRlLnNjb3JlID0gMDtcbiAgICAgIHRoaXMuc3RhcnRTaGlmdCgwKTtcbiAgICB9XG4gIH1cblxuICByZXBsYXlDYXNlKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRTaGlmdCh0aGlzLnN0YXRlLnBsYXllci5jYXNlSW5kZXgpO1xuICB9XG5cbiAgZ29Ub1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZVNwaW5JZCA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVDb25jZXB0SWQgPSBudWxsO1xuICAgIHRoaXMuc3RhdGUuc291cmNlRHJhd2VyT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuc3RhdGUuZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5jYXNlU2VsZWN0T3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuZW1pdCgnbGVucycsIHsgYWN0aXZlOiBmYWxzZSB9KTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgcGF1c2UoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5wYXVzZWQgPSB0cnVlO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICByZXN1bWUoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgLy8gSGFuZGxlIHBvc3Qtc3RhbXAgYmVhdCBiZWZvcmUgc2hvd2luZyBzdW1tYXJ5IG1vZGFsXG4gICAgaWYgKHRoaXMuc3RhdGUucGxheWVyLnN0YW1wZWQpIHtcbiAgICAgIGlmICh0aGlzLnN0YW1wVGltZW91dCA+IDApIHtcbiAgICAgICAgdGhpcy5zdGFtcFRpbWVvdXQgLT0gZHQ7XG4gICAgICAgIGlmICh0aGlzLnN0YW1wVGltZW91dCA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnc3VtbWFyeSc7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdmYW5mYXJlJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gICAgICAgICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFBhdXNlIGRlYWRsaW5lIGNsb2NrIHdoaWxlIHJlYWRpbmcgYW4gZWR1Y2F0aW9uYWwgY29uY2VwdCBwb3B1cCBvciBnbG9zc2FyeVxuICAgIGlmICh0aGlzLnN0YXRlLmFjdGl2ZUNvbmNlcHRJZCB8fCB0aGlzLnN0YXRlLmdsb3NzYXJ5T3BlbiB8fCB0aGlzLnN0YXRlLmNhc2VTZWxlY3RPcGVuKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUucGxheWVyLnRpbWVSZW1haW5pbmcgLSBkdCk7XG4gICAgY29uc3Qgd2hvbGUgPSBNYXRoLmNlaWwodGhpcy5zdGF0ZS5wbGF5ZXIudGltZVJlbWFpbmluZyk7XG4gICAgaWYgKHdob2xlICE9PSB0aGlzLmxhc3RXaG9sZVNlY29uZCkge1xuICAgICAgdGhpcy5sYXN0V2hvbGVTZWNvbmQgPSB3aG9sZTtcbiAgICAgIGlmICh3aG9sZSA8PSAyMCAmJiB3aG9sZSA+IDApIHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCd0aWNrJywgeyB2b2x1bWU6IDAuNDUsIHJhdGU6IHdob2xlIDw9IDEwID8gMS4xNSA6IDEuMCB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdCgndGljaycpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YXRlLnBsYXllci50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMuc291bmQucGxheSgnd3JvbmcnLCB7IHZvbHVtZTogMC44NSwgcmF0ZTogMC44IH0pO1xuICAgICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUFjY3VyYWN5KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRvdGFsQXR0ZW1wdHMgPD0gMCkge1xuICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIuYWNjdXJhY3kgPSAxMDA7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGNvcnJlY3QgPSBNYXRoLm1heCgwLCB0aGlzLnRvdGFsQXR0ZW1wdHMgLSB0aGlzLm1pc3Rha2VzKTtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5hY2N1cmFjeSA9IE1hdGgucm91bmQoKGNvcnJlY3QgLyB0aGlzLnRvdGFsQXR0ZW1wdHMpICogMTAwKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlPy4oKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENBU0VTLCBDT05DRVBUUyB9IGZyb20gJy4vZGF0YS9jYXNlcyc7XG5pbXBvcnQgeyBHYW1lRW5naW5lIH0gZnJvbSAnLi9nYW1lJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ29uY2VwdElkLCBWYW5jZU1vb2QgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgTU9PRF9JTkRFWDogUmVjb3JkPFZhbmNlTW9vZCwgbnVtYmVyPiA9IHtcbiAgd2VsY29tZTogMCxcbiAgZXhwbGFpbjogMSxcbiAgY2VsZWJyYXRlOiAyLFxuICBza2VwdGljYWw6IDMsXG59O1xuXG5mdW5jdGlvbiBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHN0clxuICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xufVxuXG5mdW5jdGlvbiBmb3JtYXRUaW1lKHNlY29uZHM6IG51bWJlcik6IHN0cmluZyB7XG4gIGNvbnN0IHMgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwoc2Vjb25kcykpO1xuICBjb25zdCBtID0gTWF0aC5mbG9vcihzIC8gNjApO1xuICBjb25zdCByZW0gPSBzICUgNjA7XG4gIHJldHVybiBgJHttfToke3JlbS50b1N0cmluZygpLnBhZFN0YXJ0KDIsICcwJyl9YDtcbn1cblxuZXhwb3J0IGNsYXNzIFByZXNzUm9vbVVJIHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmdpbmU6IEdhbWVFbmdpbmU7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSB0aW1lckVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzQ29hcnNlID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGVuZ2luZTogR2FtZUVuZ2luZSwgc291bmQ6IFNvdW5kQ29udHJvbGxlcikge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5lbmdpbmUgPSBlbmdpbmU7XG4gICAgdGhpcy5zb3VuZCA9IHNvdW5kO1xuICAgIHRoaXMuaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPz8gZmFsc2U7XG5cbiAgICB0aGlzLmVuZ2luZS5vbignY2hhbmdlJywgKCkgPT4gdGhpcy5yZW5kZXIoKSk7XG4gICAgdGhpcy5lbmdpbmUub24oJ3RpY2snLCAoKSA9PiB0aGlzLnVwZGF0ZVRpbWVyT25seSgpKTtcblxuICAgIHRoaXMucm9vdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChldikgPT4gdGhpcy5oYW5kbGVDbGljayhldikpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRpbWVyT25seSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGltZXJFbCkgcmV0dXJuO1xuICAgIGNvbnN0IHQgPSB0aGlzLmVuZ2luZS5zdGF0ZS5wbGF5ZXIudGltZVJlbWFpbmluZztcbiAgICB0aGlzLnRpbWVyRWwudGV4dENvbnRlbnQgPSBmb3JtYXRUaW1lKHQpO1xuICAgIHRoaXMudGltZXJFbC5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCB0IDw9IDIwKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ2xpY2soZXY6IE1vdXNlRXZlbnQpOiB2b2lkIHtcbiAgICBjb25zdCB0YXJnZXQgPSBldi50YXJnZXQgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgIGlmICghdGFyZ2V0KSByZXR1cm47XG4gICAgY29uc3QgYnRuID0gdGFyZ2V0LmNsb3Nlc3Q8SFRNTEVsZW1lbnQ+KCdbZGF0YS1hY3Rpb25dJyk7XG4gICAgaWYgKCFidG4pIHJldHVybjtcblxuICAgIGNvbnN0IGFjdGlvbiA9IGJ0bi5kYXRhc2V0LmFjdGlvbjtcbiAgICBjb25zdCBjeCA9IGV2LmNsaWVudFggfHwgd2luZG93LmlubmVyV2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSBldi5jbGllbnRZIHx8IHdpbmRvdy5pbm5lckhlaWdodCAqIDAuNTtcblxuICAgIHN3aXRjaCAoYWN0aW9uKSB7XG4gICAgICBjYXNlICdzdGFydC1zaGlmdCc6IHtcbiAgICAgICAgY29uc3QgaWR4U3RyID0gYnRuLmRhdGFzZXQuY2FzZUluZGV4O1xuICAgICAgICBjb25zdCBpZHggPSBpZHhTdHIgIT09IHVuZGVmaW5lZCA/IE51bWJlcihpZHhTdHIpIDogMDtcbiAgICAgICAgdGhpcy5lbmdpbmUuc3RhcnRTaGlmdChOdW1iZXIuaXNGaW5pdGUoaWR4KSA/IGlkeCA6IDApO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ29wZW4tc3Bpbic6IHtcbiAgICAgICAgY29uc3Qgc3BpbklkID0gYnRuLmRhdGFzZXQuc3BpbklkO1xuICAgICAgICBpZiAoc3BpbklkKSB0aGlzLmVuZ2luZS5vcGVuU3BpbihzcGluSWQpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ2Nsb3NlLXNwaW4nOiB7XG4gICAgICAgIHRoaXMuZW5naW5lLmNsb3NlU3BpbigpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ2Nob29zZS1zcGluJzoge1xuICAgICAgICBjb25zdCBzcGluSWQgPSBidG4uZGF0YXNldC5zcGluSWQ7XG4gICAgICAgIGNvbnN0IGNob2ljZUlkID0gYnRuLmRhdGFzZXQuY2hvaWNlSWQ7XG4gICAgICAgIGlmIChzcGluSWQgJiYgY2hvaWNlSWQpIHtcbiAgICAgICAgICB0aGlzLmVuZ2luZS5zZWxlY3RTcGluQ2hvaWNlKHNwaW5JZCwgY2hvaWNlSWQsIGN4LCBjeSk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdzb3J0LWNsYWltJzoge1xuICAgICAgICBjb25zdCBjbGFpbUlkID0gYnRuLmRhdGFzZXQuY2xhaW1JZDtcbiAgICAgICAgY29uc3QgY2F0ID0gYnRuLmRhdGFzZXQuY2F0ZWdvcnkgYXMgJ2ZhY3QnIHwgJ3NwaW4nIHwgdW5kZWZpbmVkO1xuICAgICAgICBpZiAoY2xhaW1JZCAmJiAoY2F0ID09PSAnZmFjdCcgfHwgY2F0ID09PSAnc3BpbicpKSB7XG4gICAgICAgICAgdGhpcy5lbmdpbmUuc29ydENsYWltKGNsYWltSWQsIGNhdCwgY3gsIGN5KTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3RvZ2dsZS1zb3VyY2UnOiB7XG4gICAgICAgIHRoaXMuZW5naW5lLnRvZ2dsZVNvdXJjZURyYXdlcigpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ2FwcHJvdmUtY29weSc6IHtcbiAgICAgICAgdGhpcy5lbmdpbmUuYXBwcm92ZUNvcHkoY3gsIGN5KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdjbG9zZS1jb25jZXB0Jzoge1xuICAgICAgICB0aGlzLmVuZ2luZS5jbG9zZUNvbmNlcHRQb3B1cCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ29wZW4tY29uY2VwdCc6IHtcbiAgICAgICAgY29uc3QgY2lkID0gYnRuLmRhdGFzZXQuY29uY2VwdElkIGFzIENvbmNlcHRJZCB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKGNpZCAmJiBjaWQgaW4gQ09OQ0VQVFMpIHtcbiAgICAgICAgICB0aGlzLmVuZ2luZS5vcGVuQ29uY2VwdFBvcHVwKGNpZCwgZmFsc2UpO1xuICAgICAgICB9XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAndG9nZ2xlLWdsb3NzYXJ5Jzoge1xuICAgICAgICB0aGlzLmVuZ2luZS50b2dnbGVHbG9zc2FyeSgpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3RvZ2dsZS1jYXNlcyc6IHtcbiAgICAgICAgdGhpcy5lbmdpbmUudG9nZ2xlQ2FzZVNlbGVjdCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3RvZ2dsZS1tdXRlJzoge1xuICAgICAgICB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICduZXh0LWNhc2UnOiB7XG4gICAgICAgIHRoaXMuZW5naW5lLm5leHRDYXNlKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAncmVwbGF5LWNhc2UnOiB7XG4gICAgICAgIHRoaXMuZW5naW5lLnJlcGxheUNhc2UoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdnby10aXRsZSc6IHtcbiAgICAgICAgdGhpcy5lbmdpbmUuZ29Ub1RpdGxlKCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgZGVmYXVsdDpcbiAgICAgICAgYnJlYWs7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJWYW5jZVBvcnRyYWl0KG1vb2Q6IFZhbmNlTW9vZCwgc2l6ZUNsYXNzID0gJ3ZhbmNlLWF2YXRhcicpOiBzdHJpbmcge1xuICAgIGNvbnN0IGlkeCA9IE1PT0RfSU5ERVhbbW9vZF0gPz8gMDtcbiAgICAvLyA0eDEgc3ByaXRlc2hlZXQ6IGJhY2tncm91bmQtc2l6ZSA0MDAlIDEwMCUsIG9mZnNldCAwJSwgMzMuMzMzJSwgNjYuNjY2JSwgMTAwJVxuICAgIGNvbnN0IHBvc1ggPSAoaWR4IC8gMykgKiAxMDA7XG4gICAgcmV0dXJuIGA8ZGl2IGNsYXNzPVwiJHtzaXplQ2xhc3N9XCIgc3R5bGU9XCJiYWNrZ3JvdW5kLXBvc2l0aW9uOiAke3Bvc1h9JSAwJTtcIiByb2xlPVwiaW1nXCIgYXJpYS1sYWJlbD1cIkVkaXRvciBWYW5jZSAoJHttb29kfSlcIj48L2Rpdj5gO1xuICB9XG5cbiAgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0ID0gdGhpcy5lbmdpbmUuc3RhdGU7XG4gICAgY29uc3QgYyA9IHRoaXMuZW5naW5lLmN1cnJlbnRDYXNlO1xuXG4gICAgaWYgKHN0LnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aW1lckVsID0gbnVsbDtcbiAgICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSB0aGlzLnJlbmRlclRpdGxlU2NyZWVuKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLmlzTXV0ZWQoKTtcbiAgICBjb25zdCB1cmdlbnQgPSBzdC5wbGF5ZXIudGltZVJlbWFpbmluZyA8PSAyMDtcbiAgICBjb25zdCByZWFkeSA9IHRoaXMuZW5naW5lLmlzUmVhZHlUb0FwcHJvdmUoKTtcblxuICAgIGxldCBtb2RhbEh0bWwgPSAnJztcbiAgICBpZiAoc3Quc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICBtb2RhbEh0bWwgPSB0aGlzLnJlbmRlckdhbWVPdmVyTW9kYWwoKTtcbiAgICB9IGVsc2UgaWYgKHN0LnNjcmVlbiA9PT0gJ3N1bW1hcnknKSB7XG4gICAgICBtb2RhbEh0bWwgPSB0aGlzLnJlbmRlclN1bW1hcnlNb2RhbCgpO1xuICAgIH0gZWxzZSBpZiAoc3QuYWN0aXZlQ29uY2VwdElkKSB7XG4gICAgICBtb2RhbEh0bWwgPSB0aGlzLnJlbmRlckNvbmNlcHRNb2RhbChzdC5hY3RpdmVDb25jZXB0SWQpO1xuICAgIH0gZWxzZSBpZiAoc3Quc291cmNlRHJhd2VyT3BlbiAmJiBjLnNvdXJjZURvYykge1xuICAgICAgbW9kYWxIdG1sID0gdGhpcy5yZW5kZXJTb3VyY2VNb2RhbCgpO1xuICAgIH0gZWxzZSBpZiAoc3QuYWN0aXZlU3BpbklkKSB7XG4gICAgICBtb2RhbEh0bWwgPSB0aGlzLnJlbmRlckRlY29kZXJNb2RhbChzdC5hY3RpdmVTcGluSWQpO1xuICAgIH0gZWxzZSBpZiAoc3QuZ2xvc3NhcnlPcGVuKSB7XG4gICAgICBtb2RhbEh0bWwgPSB0aGlzLnJlbmRlckdsb3NzYXJ5TW9kYWwoKTtcbiAgICB9IGVsc2UgaWYgKHN0LmNhc2VTZWxlY3RPcGVuKSB7XG4gICAgICBtb2RhbEh0bWwgPSB0aGlzLnJlbmRlckNhc2VTZWxlY3RNb2RhbCgpO1xuICAgIH1cbiAgICBjb25zdCBoYXNNb2RhbCA9IG1vZGFsSHRtbC5sZW5ndGggPiAwO1xuXG4gICAgY29uc3QgaHRtbCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJnYW1lLXNoZWxsICR7aGFzTW9kYWwgPyAnaGFzLW1vZGFsJyA6ICcnfVwiPlxuICAgICAgICA8aGVhZGVyIGNsYXNzPVwiaHVkLWJhclwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtZ3JvdXAgaHVkLWxlZnRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCBjYXNlLXBpbGxcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwaWxsLWxhYmVsXCI+Q0FTRSAke2MuY2FzZU51bWJlcn0vJHtDQVNFUy5sZW5ndGh9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpbGwtdmFsdWVcIj4ke2VzY2FwZUh0bWwoYy5iZWF0KX08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCBjbG9jay1waWxsXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbC1sYWJlbFwiPkRFQURMSU5FPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpbGwtdmFsdWUgY2xvY2stZGlnaXRzICR7dXJnZW50ID8gJ3VyZ2VudCcgOiAnJ31cIiBpZD1cImh1ZC1jbG9ja1wiPiR7Zm9ybWF0VGltZShzdC5wbGF5ZXIudGltZVJlbWFpbmluZyl9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwIGh1ZC1jZW50ZXJcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCBzY29yZS1waWxsXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbC1sYWJlbFwiPlNDT1JFPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpbGwtdmFsdWVcIj4ke3N0LnNjb3JlfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsIGFjYy1waWxsXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbC1sYWJlbFwiPkFDQ1VSQUNZPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpbGwtdmFsdWVcIj4ke3N0LnBsYXllci5hY2N1cmFjeX0lPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwIGh1ZC1yaWdodFwiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1nbG9zc2FyeVwiIHRpdGxlPVwiTWVkaWEgTGl0ZXJhY3kgR2xvc3NhcnlcIj5HTE9TU0FSWTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1jYXNlc1wiIHRpdGxlPVwiU3dpdGNoIENhc2VcIj5DQVNFUzwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG4gaWNvbi1idG5cIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1tdXRlXCIgYXJpYS1sYWJlbD1cIlRvZ2dsZSBNdXRlXCI+JHttdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSd9PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvaGVhZGVyPlxuXG4gICAgICAgIDxtYWluIGNsYXNzPVwiZGVzay13b3Jrc3BhY2VcIj5cbiAgICAgICAgICA8c2VjdGlvbiBjbGFzcz1cInBhcGVyLWNvbHVtblwiIGFyaWEtbGFiZWw9XCJQcmVzcyBSZWxlYXNlIENvcHlcIj5cbiAgICAgICAgICAgIDxhcnRpY2xlIGNsYXNzPVwicHJlc3Mtc2hlZXQgJHtzdC5wbGF5ZXIuc3RhbXBlZCA/ICdpcy1zdGFtcGVkJyA6ICcnfVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2hlZXQtbGV0dGVyaGVhZFwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZXR0ZXJoZWFkLWxlZnRcIj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21wYW55LW5hbWVcIj4ke2VzY2FwZUh0bWwoYy5jb21wYW55KX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21wYW55LXN1YlwiPiR7ZXNjYXBlSHRtbChjLmNvbXBhbnlUYWdsaW5lKX08L2Rpdj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVsZWFzZS10YWdcIj4ke2VzY2FwZUh0bWwoYy5yZWxlYXNlRGF0ZSl9PC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzaGVldC1oZWFkbGluZS1ibG9ja1wiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwci1oZWFkbGluZS1sYWJlbFwiPk9SSUdJTkFMIFBSIEhFQURMSU5FPC9kaXY+XG4gICAgICAgICAgICAgICAgPGgxIGNsYXNzPVwicHItaGVhZGxpbmVcIj4ke2VzY2FwZUh0bWwoYy5wckhlYWRsaW5lKX08L2gxPlxuICAgICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2hlZXQtaW5zdHJ1Y3Rpb25cIj5cbiAgICAgICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL2RlY29kZXJfbGVucy5wbmdcIiBjbGFzcz1cImlubGluZS1sZW5zLWljb25cIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgICAgICAgIDxzcGFuPiR7dGhpcy5pc0NvYXJzZSA/ICdUYXAnIDogJ0NsaWNrJ30gZ2xvd2luZyBQUiBzcGluIHBocmFzZXMgdG8gZGVjb2RlIHRoZW0gaW50byBwbGFpbiBmYWN0cyAoJHtzdC5wbGF5ZXIuZGVjb2RlZENvdW50fS8ke3N0LnBsYXllci50b3RhbFNwaW5Db3VudH0pPC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2hlZXQtYm9keVwiPlxuICAgICAgICAgICAgICAgICR7Yy5wYXJhZ3JhcGhzXG4gICAgICAgICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAgICAgICAocGFyYSkgPT5cbiAgICAgICAgICAgICAgICAgICAgICBgPHAgY2xhc3M9XCJwci1wYXJhZ3JhcGhcIj4ke3BhcmFcbiAgICAgICAgICAgICAgICAgICAgICAgIC5tYXAoKHNlZykgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgICBpZiAoc2VnLnR5cGUgPT09ICd0ZXh0Jykge1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJldHVybiBlc2NhcGVIdG1sKHNlZy50ZXh0ID8/ICcnKTtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBzcGluSWQgPSBzZWcuc3BpbklkID8/ICcnO1xuICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBwaHJhc2UgPSBjLnNwaW5QaHJhc2VzLmZpbmQoKHApID0+IHAuaWQgPT09IHNwaW5JZCk7XG4gICAgICAgICAgICAgICAgICAgICAgICAgIGlmICghcGhyYXNlKSByZXR1cm4gJyc7XG4gICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IGlzRGVjb2RlZCA9IHRoaXMuZW5naW5lLmRlY29kZWRTcGluSWRzLmhhcyhzcGluSWQpO1xuICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBpc0FjdGl2ZSA9IHN0LmFjdGl2ZVNwaW5JZCA9PT0gc3BpbklkO1xuICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBpc0ZpcnN0SGludCA9XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgYy5pc1R1dG9yaWFsICYmXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgc3QudHV0b3JpYWxTdGVwID09PSAxICYmXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgc3BpbklkID09PSBjLnNwaW5QaHJhc2VzWzBdLmlkICYmXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgIWlzRGVjb2RlZDtcblxuICAgICAgICAgICAgICAgICAgICAgICAgICBpZiAoaXNEZWNvZGVkKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGA8c3BhbiBjbGFzcz1cInNwaW4tZGVjb2RlZFwiIHRpdGxlPVwiT3JpZ2luYWwgc3BpbjogJHtlc2NhcGVIdG1sKHBocmFzZS5vcmlnaW5hbCl9XCI+PGRlbCBjbGFzcz1cInNwaW4tb2xkXCI+JHtlc2NhcGVIdG1sKHBocmFzZS5vcmlnaW5hbCl9PC9kZWw+IDxzdHJvbmcgY2xhc3M9XCJzcGluLXRydXRoXCI+JHtlc2NhcGVIdG1sKHBocmFzZS5wbGFpblRydXRoKX08L3N0cm9uZz48L3NwYW4+YDtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic3Bpbi10b2tlbiAke2lzQWN0aXZlID8gJ2FjdGl2ZScgOiAnJ30gJHtpc0ZpcnN0SGludCA/ICdwdWxzZS1oaW50JyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwib3Blbi1zcGluXCIgZGF0YS1zcGluLWlkPVwiJHtzcGluSWR9XCI+XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzcGluLXRva2VuLXRleHRcIj4ke2VzY2FwZUh0bWwocGhyYXNlLm9yaWdpbmFsKX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzcGluLWJhZGdlXCI+REVDT0RFPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgICAgICA8L2J1dHRvbj5gO1xuICAgICAgICAgICAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgICAgICAgICAgICAgIC5qb2luKCcnKX08L3A+YFxuICAgICAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgICAke1xuICAgICAgICAgICAgICAgIHN0LnBsYXllci5zdGFtcGVkXG4gICAgICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiYXBwcm92ZWQtc3RhbXAtb3ZlcmxheVwiPlxuICAgICAgICAgICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvc3RhbXBfYXBwcm92ZWQucG5nXCIgYWx0PVwiQVBQUk9WRURcIiBjbGFzcz1cImFwcHJvdmVkLXN0YW1wLWltZ1wiIC8+XG4gICAgICAgICAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgPC9hcnRpY2xlPlxuXG4gICAgICAgICAgICAke3RoaXMucmVuZGVyVmFuY2VEb2NrKCl9XG4gICAgICAgICAgPC9zZWN0aW9uPlxuXG4gICAgICAgICAgPGFzaWRlIGNsYXNzPVwiY2xpcGJvYXJkLWNvbHVtblwiIGFyaWEtbGFiZWw9XCJDb3B5IEVkaXRvciBDbGlwYm9hcmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjbGlwYm9hcmQtY2FyZFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2xpcGJvYXJkLWNsaXBcIj48L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNsaXBib2FyZC1oZWFkZXJcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNsaXBib2FyZC10aXRsZVwiPkNPUFkgREVTSyBDTElQQk9BUkQ8L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjbGlwYm9hcmQtcHJvZ3Jlc3NcIj4ke3N0LnBsYXllci5zb3J0ZWRDb3VudH0vJHtzdC5wbGF5ZXIudG90YWxDbGFpbUNvdW50fSBTT1JURUQ8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgYy5zb3VyY2VEb2NcbiAgICAgICAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJzb3VyY2UtYmFyXCI+XG4gICAgICAgICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJzb3VyY2UtYnRuICR7IXN0LnBsYXllci5zb3VyY2VDaGVja2VkID8gJ3B1bHNlLWFtYmVyJyA6ICdjaGVja2VkJ31cIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1zb3VyY2VcIj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuPlx1RDgzRFx1RENDMSAke3N0LnBsYXllci5zb3VyY2VDaGVja2VkID8gJ1NPVVJDRSBWRVJJRklFRCBcdTIwMTQgVklFVycgOiAnQ0hFQ0sgUFJJTUFSWSBTT1VSQ0UnfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNsYWltcy1zZWN0aW9uXCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24ta2lja2VyXCI+U09SVCBDTEFJTVM6IEhBUkQgTUVUUklDIFZTLiBWQUdVRSBTUElOPC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNsYWltcy1saXN0XCI+XG4gICAgICAgICAgICAgICAgICAke2MuY2xhaW1zXG4gICAgICAgICAgICAgICAgICAgIC5tYXAoKGNsKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgY29uc3Qgc29ydGVkID0gdGhpcy5lbmdpbmUuc29ydGVkQ2xhaW1zLmdldChjbC5pZCk7XG4gICAgICAgICAgICAgICAgICAgICAgaWYgKHNvcnRlZCkge1xuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGA8ZGl2IGNsYXNzPVwiY2xhaW0tY2FyZCBzb3J0ZWQgc29ydGVkLSR7c29ydGVkfVwiPlxuICAgICAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2xhaW0tdGV4dFwiPiR7ZXNjYXBlSHRtbChjbC50ZXh0KX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzb3J0ZWQtcGlsbCBwaWxsLSR7c29ydGVkfVwiPiR7c29ydGVkID09PSAnZmFjdCcgPyAnXHUyNzEzIEhBUkQgTUVUUklDJyA6ICdcdTI3MTUgVkFHVUUgU1BJTid9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgICAgPC9kaXY+YDtcbiAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGA8ZGl2IGNsYXNzPVwiY2xhaW0tY2FyZFwiPlxuICAgICAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNsYWltLXRleHRcIj4ke2VzY2FwZUh0bWwoY2wudGV4dCl9PC9kaXY+XG4gICAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2xhaW0tYWN0aW9uc1wiPlxuICAgICAgICAgICAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInNvcnQtYnRuIGJ0bi1mYWN0XCIgZGF0YS1hY3Rpb249XCJzb3J0LWNsYWltXCIgZGF0YS1jbGFpbS1pZD1cIiR7Y2wuaWR9XCIgZGF0YS1jYXRlZ29yeT1cImZhY3RcIj5IQVJEIE1FVFJJQzwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInNvcnQtYnRuIGJ0bi1zcGluXCIgZGF0YS1hY3Rpb249XCJzb3J0LWNsYWltXCIgZGF0YS1jbGFpbS1pZD1cIiR7Y2wuaWR9XCIgZGF0YS1jYXRlZ29yeT1cInNwaW5cIj5WQUdVRSBTUElOPC9idXR0b24+XG4gICAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5gO1xuICAgICAgICAgICAgICAgICAgICB9KVxuICAgICAgICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJoZWFkbGluZS1wcmV2aWV3ICR7cmVhZHkgPyAncmVhZHknIDogJyd9XCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24ta2lja2VyXCI+UExBSU4tRU5HTElTSCBIRUFETElORTwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwbGFpbi1oZWFkbGluZS10ZXh0XCI+XG4gICAgICAgICAgICAgICAgICAke1xuICAgICAgICAgICAgICAgICAgICByZWFkeSB8fCBzdC5wbGF5ZXIuc3RhbXBlZFxuICAgICAgICAgICAgICAgICAgICAgID8gZXNjYXBlSHRtbChjLnBsYWluSGVhZGxpbmUpXG4gICAgICAgICAgICAgICAgICAgICAgOiAnRGVjb2RlIGFsbCBzcGluIHBocmFzZXMgJiBzb3J0IGFsbCBjbGFpbXMgdG8gdW5sb2NrIHRoZSBmYWlyIGhlYWRsaW5lLi4uJ1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImFwcHJvdmUtYnRuICR7cmVhZHkgPyAncmVhZHknIDogJyd9XCIgZGF0YS1hY3Rpb249XCJhcHByb3ZlLWNvcHlcIiAke3JlYWR5ID8gJycgOiAnZGlzYWJsZWQnfT5cbiAgICAgICAgICAgICAgICAke1xuICAgICAgICAgICAgICAgICAgc3QucGxheWVyLnN0YW1wZWRcbiAgICAgICAgICAgICAgICAgICAgPyAnXHUyNzEzIFNFTlQgVE8gUFJFU1MhJ1xuICAgICAgICAgICAgICAgICAgICA6IHJlYWR5XG4gICAgICAgICAgICAgICAgICAgICAgPyAnXHVEODNEXHVERDM0IFNMQU0gQVBQUk9WRUQgU1RBTVAnXG4gICAgICAgICAgICAgICAgICAgICAgOiBgREVDT0RFICR7c3QucGxheWVyLmRlY29kZWRDb3VudH0vJHtzdC5wbGF5ZXIudG90YWxTcGluQ291bnR9IFx1MjAyMiBTT1JUICR7c3QucGxheWVyLnNvcnRlZENvdW50fS8ke3N0LnBsYXllci50b3RhbENsYWltQ291bnR9YFxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2FzaWRlPlxuICAgICAgICA8L21haW4+XG5cbiAgICAgICAgJHttb2RhbEh0bWx9XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGh0bWw7XG4gICAgdGhpcy50aW1lckVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNodWQtY2xvY2snKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGl0bGVTY3JlZW4oKTogc3RyaW5nIHtcbiAgICBjb25zdCBjb21wbGV0ZWRDb3VudCA9IE9iamVjdC5rZXlzKHRoaXMuZW5naW5lLnNhdmUuY29tcGxldGVkQ2FzZXMpLmxlbmd0aDtcbiAgICBjb25zdCBuZXh0SWR4ID0gTWF0aC5taW4oQ0FTRVMubGVuZ3RoIC0gMSwgdGhpcy5lbmdpbmUuc2F2ZS51bmxvY2tlZENhc2VJbmRleCk7XG4gICAgY29uc3QgaGFzUHJvZ3Jlc3MgPSBjb21wbGV0ZWRDb3VudCA+IDA7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLW92ZXJsYXlcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1hc3RoZWFkLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWFzdGhlYWQtZWRpdGlvblwiPlRIRSBEQUlMWSBDTEFSSVRZIFx1MjAyMiBJTlZFU1RJR0FUSVZFIENPUFkgREVTSzwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtYXN0aGVhZC1ydWxlXCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1hc3RoZWFkLWhlcm9cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtYXN0aGVhZC1wb3J0cmFpdFwiPlxuICAgICAgICAgICAgICAke3RoaXMucmVuZGVyVmFuY2VQb3J0cmFpdCgnd2VsY29tZScsICd2YW5jZS10aXRsZS1hdmF0YXInKX1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1hc3RoZWFkLWNvcHlcIj5cbiAgICAgICAgICAgICAgPGgxIGNsYXNzPVwiZ2FtZS10aXRsZVwiPlBSRVNTLVJPT00gPHNwYW4gc3R5bGU9XCJ3aGl0ZS1zcGFjZTogbm93cmFwO1wiPkRFLVNQSU5ORVI8L3NwYW4+PC9oMT5cbiAgICAgICAgICAgICAgPHAgY2xhc3M9XCJnYW1lLXN1YnRpdGxlXCI+XG4gICAgICAgICAgICAgICAgVHJhbnNsYXRlIGdsb3NzeSBjb3Jwb3JhdGUgJmFtcDsgcG9saXRpY2FsIFBSIHNwaW4gaW50byBwbGFpbiwgdmVyaWZpYWJsZSBmYWN0cyBiZWZvcmUgdGhlIHByZXNzIGRlYWRsaW5lIGhpdHMhXG4gICAgICAgICAgICAgIDwvcD5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWJhZGdlc1wiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidC1iYWRnZVwiPlx1RDgzRFx1REQwRCBQbGFpbi1FbmdsaXNoIERlY29kZXIgTGVuczwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInQtYmFkZ2VcIj5cdUQ4M0RcdURDQ0EgSGFyZCBNZXRyaWNzIHZzLiBTcGluPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidC1iYWRnZVwiPlx1RDgzRFx1REQzNCA1IE5ld3Nyb29tIENhc2VzPC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1jdGFcIiBkYXRhLWFjdGlvbj1cInN0YXJ0LXNoaWZ0XCIgZGF0YS1jYXNlLWluZGV4PVwiMFwiPlxuICAgICAgICAgICAgICAke2hhc1Byb2dyZXNzID8gJ1JFUExBWSBGUk9NIENBU0UgMScgOiAnU1RBUlQgU0hJRlQnfVxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBoYXNQcm9ncmVzc1xuICAgICAgICAgICAgICAgID8gYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic2Vjb25kYXJ5LWN0YVwiIGRhdGEtYWN0aW9uPVwic3RhcnQtc2hpZnRcIiBkYXRhLWNhc2UtaW5kZXg9XCIke25leHRJZHh9XCI+XG4gICAgICAgICAgICAgICAgICAgIENPTlRJTlVFIENBU0UgJHtuZXh0SWR4ICsgMX1cbiAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPmBcbiAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgdGhpcy5lbmdpbmUuc2F2ZS5oaWdoU2NvcmUgPiAwXG4gICAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJ0aXRsZS1zdGF0c1wiPkhJR0ggU0NPUkU6IDxzdHJvbmc+JHt0aGlzLmVuZ2luZS5zYXZlLmhpZ2hTY29yZX08L3N0cm9uZz4gXHUyMDIyIENBU0VTIENMRUFSRUQ6IDxzdHJvbmc+JHtjb21wbGV0ZWRDb3VudH0vJHtDQVNFUy5sZW5ndGh9PC9zdHJvbmc+PC9kaXY+YFxuICAgICAgICAgICAgICA6IGA8ZGl2IGNsYXNzPVwidGl0bGUtc3RhdHNcIj5HdWlkZWQgdHV0b3JpYWwgd2l0aCBFZGl0b3IgVmFuY2UgXHUyMDIyIEJ1aWx0IGZvciBzaGFycCByZWFkZXJzPC9kaXY+YFxuICAgICAgICAgIH1cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJWYW5jZURvY2soKTogc3RyaW5nIHtcbiAgICBjb25zdCB2ID0gdGhpcy5lbmdpbmUudmFuY2U7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ2YW5jZS1kb2NrXCI+XG4gICAgICAgICR7dGhpcy5yZW5kZXJWYW5jZVBvcnRyYWl0KHYubW9vZCwgJ3ZhbmNlLWF2YXRhcicpfVxuICAgICAgICA8ZGl2IGNsYXNzPVwidmFuY2UtYnViYmxlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInZhbmNlLWJhZGdlXCI+JHtlc2NhcGVIdG1sKHYuYmFkZ2UgPz8gJ0VESVRPUiBWQU5DRScpfTwvZGl2PlxuICAgICAgICAgIDxwIGNsYXNzPVwidmFuY2UtdGV4dFwiPiR7ZXNjYXBlSHRtbCh2LnRleHQpfTwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEZWNvZGVyTW9kYWwoc3BpbklkOiBzdHJpbmcpOiBzdHJpbmcge1xuICAgIGNvbnN0IGMgPSB0aGlzLmVuZ2luZS5jdXJyZW50Q2FzZTtcbiAgICBjb25zdCBwaHJhc2UgPSBjLnNwaW5QaHJhc2VzLmZpbmQoKHApID0+IHAuaWQgPT09IHNwaW5JZCk7XG4gICAgaWYgKCFwaHJhc2UpIHJldHVybiAnJztcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRlY29kZXItbW9kYWxcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIlBsYWluLUVuZ2xpc2ggRGUtU3Bpbm5lciBMZW5zXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRlY29kZXItaGVhZGVyXCI+XG4gICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL2RlY29kZXJfbGVucy5wbmdcIiBjbGFzcz1cImRlY29kZXItaWNvblwiIGFsdD1cIlwiIC8+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVjb2Rlci10aXRsZS13cmFwXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZWNvZGVyLWtpY2tlclwiPlBMQUlOLUVOR0xJU0ggREUtU1BJTk5FUiBMRU5TPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZWNvZGVyLW9yaWdpbmFsXCI+XHUyMDFDJHtlc2NhcGVIdG1sKHBocmFzZS5vcmlnaW5hbCl9XHUyMDFEPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibW9kYWwtY2xvc2VcIiBkYXRhLWFjdGlvbj1cImNsb3NlLXNwaW5cIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICR7XG4gICAgICAgICAgICBwaHJhc2UucmVxdWlyZXNTb3VyY2VDaGVjayAmJiAhdGhpcy5lbmdpbmUuc3RhdGUucGxheWVyLnNvdXJjZUNoZWNrZWQgJiYgYy5zb3VyY2VEb2NcbiAgICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cImRlY29kZXItc291cmNlLWhpbnRcIj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuPlx1RDgzRFx1RENBMSBXYW50IHRoZSBleGFjdCBudW1iZXJzPyBJbnNwZWN0IHRoZSBQcmltYXJ5IFNvdXJjZSBmaXJzdCE8L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cIm1pbmktc291cmNlLWJ0blwiIGRhdGEtYWN0aW9uPVwidG9nZ2xlLXNvdXJjZVwiPk9QRU4gU09VUkNFPC9idXR0b24+XG4gICAgICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgfVxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRlY29kZXItcHJvbXB0XCI+Q2hvb3NlIHRoZSBhY2N1cmF0ZSwgZmFpciBwbGFpbi1FbmdsaXNoIHRyYW5zbGF0aW9uOjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZWNvZGVyLWNob2ljZXNcIj5cbiAgICAgICAgICAgICR7cGhyYXNlLmNob2ljZXNcbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAoY2gpID0+IGBcbiAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImNob2ljZS1idG5cIiBkYXRhLWFjdGlvbj1cImNob29zZS1zcGluXCIgZGF0YS1zcGluLWlkPVwiJHtzcGluSWR9XCIgZGF0YS1jaG9pY2UtaWQ9XCIke2NoLmlkfVwiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtbGV0dGVyXCI+JHtjaC5pZC50b1VwcGVyQ2FzZSgpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLXRleHRcIj4ke2VzY2FwZUh0bWwoY2gudGV4dCl9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvYnV0dG9uPmBcbiAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgdGhpcy5lbmdpbmUubGFzdEZlZWRiYWNrICYmIHRoaXMuZW5naW5lLmxhc3RGZWVkYmFjay50eXBlID09PSAnYmFkJ1xuICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiZGVjb2Rlci1mZWVkYmFjayBiYWRcIj4ke2VzY2FwZUh0bWwodGhpcy5lbmdpbmUubGFzdEZlZWRiYWNrLnRleHQpfTwvZGl2PmBcbiAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgIH1cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTb3VyY2VNb2RhbCgpOiBzdHJpbmcge1xuICAgIGNvbnN0IGRvYyA9IHRoaXMuZW5naW5lLmN1cnJlbnRDYXNlLnNvdXJjZURvYztcbiAgICBpZiAoIWRvYykgcmV0dXJuICcnO1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNvdXJjZS1tb2RhbFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLWxhYmVsPVwiUHJpbWFyeSBTb3VyY2UgRG9jdW1lbnRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtdG9wXCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+JHtlc2NhcGVIdG1sKGRvYy5zb3VyY2VMYWJlbCl9PC9kaXY+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtlc2NhcGVIdG1sKGRvYy50aXRsZSl9PC9oMj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJtb2RhbC1jbG9zZVwiIGRhdGEtYWN0aW9uPVwidG9nZ2xlLXNvdXJjZVwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzb3VyY2UtZGF0ZVwiPiR7ZXNjYXBlSHRtbChkb2MuZGF0ZSl9PC9kaXY+XG4gICAgICAgICAgPHVsIGNsYXNzPVwic291cmNlLWxpc3RcIj5cbiAgICAgICAgICAgICR7ZG9jLmhpZ2hsaWdodHMubWFwKChoKSA9PiBgPGxpPiR7ZXNjYXBlSHRtbChoKX08L2xpPmApLmpvaW4oJycpfVxuICAgICAgICAgIDwvdWw+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNvdXJjZS1zdW1tYXJ5XCI+JHtlc2NhcGVIdG1sKGRvYy5zdW1tYXJ5Tm90ZSl9PC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwcmltYXJ5LWN0YSBzbWFsbC1jdGFcIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1zb3VyY2VcIj5CQUNLIFRPIENPUFkgREVTSzwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNvbmNlcHRNb2RhbChjb25jZXB0SWQ6IENvbmNlcHRJZCk6IHN0cmluZyB7XG4gICAgY29uc3QgZGVmID0gQ09OQ0VQVFNbY29uY2VwdElkXTtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LW1vZGFsXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJNZWRpYSBMaXRlcmFjeSBDb25jZXB0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtaGVhZGVyXCI+XG4gICAgICAgICAgICAke3RoaXMucmVuZGVyVmFuY2VQb3J0cmFpdCgnZXhwbGFpbicsICd2YW5jZS1jb25jZXB0LWF2YXRhcicpfVxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPiR7ZXNjYXBlSHRtbChkZWYudGFnKX08L2Rpdj5cbiAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2VzY2FwZUh0bWwoZGVmLnRpdGxlKX08L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJjb25jZXB0LWRlZlwiPiR7ZXNjYXBlSHRtbChkZWYucGxhaW5EZWZpbml0aW9uKX08L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtY29tcGFyZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbXBhcmUtYm94IHNwaW4tYm94XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21wYXJlLWxhYmVsXCI+UFIgU1BJTjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29tcGFyZS12YWxcIj4ke2VzY2FwZUh0bWwoZGVmLmV4YW1wbGVTcGluKX08L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbXBhcmUtYXJyb3dcIj5cdTIxOTI8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21wYXJlLWJveCBmYWN0LWJveFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29tcGFyZS1sYWJlbFwiPlBMQUlOIFJFQUxJVFk8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbXBhcmUtdmFsXCI+JHtlc2NhcGVIdG1sKGRlZi5leGFtcGxlRmFjdCl9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC13aHlcIj48c3Ryb25nPldoeSBpdCBtYXR0ZXJzOjwvc3Ryb25nPiAke2VzY2FwZUh0bWwoZGVmLndoeUl0TWF0dGVycyl9PC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwcmltYXJ5LWN0YSBzbWFsbC1jdGFcIiBkYXRhLWFjdGlvbj1cImNsb3NlLWNvbmNlcHRcIj5HT1QgSVQgXHUyMDE0IEJBQ0sgVE8gREVTSzwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckdsb3NzYXJ5TW9kYWwoKTogc3RyaW5nIHtcbiAgICBjb25zdCBhbGwgPSBPYmplY3QudmFsdWVzKENPTkNFUFRTKTtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1tb2RhbFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLWxhYmVsPVwiTWVkaWEgTGl0ZXJhY3kgR2xvc3NhcnlcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtdG9wXCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+Q09QWS1FRElUT1IgRklFTEQgR1VJREU8L2Rpdj5cbiAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5NZWRpYSBMaXRlcmFjeSBHbG9zc2FyeTwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibW9kYWwtY2xvc2VcIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1nbG9zc2FyeVwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1ncmlkXCI+XG4gICAgICAgICAgICAke2FsbFxuICAgICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAgIChpdGVtKSA9PiBgXG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10YWdcIj4ke2VzY2FwZUh0bWwoaXRlbS50YWcpfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LW5hbWVcIj4ke2VzY2FwZUh0bWwoaXRlbS50aXRsZSl9PC9kaXY+XG4gICAgICAgICAgICAgICAgICA8cCBjbGFzcz1cImdsb3NzYXJ5LWRlc2NcIj4ke2VzY2FwZUh0bWwoaXRlbS5wbGFpbkRlZmluaXRpb24pfTwvcD5cbiAgICAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNhc2VTZWxlY3RNb2RhbCgpOiBzdHJpbmcge1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhc2VzLW1vZGFsXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJTZWxlY3QgUHJlc3MgUmVsZWFzZSBDYXNlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRvcFwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPk5FV1NST09NIEFTU0lHTk1FTlRTPC9kaXY+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+Q2hvb3NlIGEgQ2FzZTwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibW9kYWwtY2xvc2VcIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1jYXNlc1wiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXNlLWxpc3RcIj5cbiAgICAgICAgICAgICR7Q0FTRVMubWFwKChjcywgaWR4KSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IHJlcyA9IHRoaXMuZW5naW5lLnNhdmUuY29tcGxldGVkQ2FzZXNbY3MuaWRdO1xuICAgICAgICAgICAgICBjb25zdCBpc0N1cnJlbnQgPSBpZHggPT09IHRoaXMuZW5naW5lLnN0YXRlLnBsYXllci5jYXNlSW5kZXg7XG4gICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJjYXNlLXJvdyAke2lzQ3VycmVudCA/ICdjdXJyZW50JyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwic3RhcnQtc2hpZnRcIiBkYXRhLWNhc2UtaW5kZXg9XCIke2lkeH1cIj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXNlLXJvdy1sZWZ0XCI+XG4gICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FzZS1udW1cIj5DQVNFICR7Y3MuY2FzZU51bWJlcn08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FzZS1uYW1lXCI+JHtlc2NhcGVIdG1sKGNzLmNvbXBhbnkpfSBcdTIwMTQgJHtlc2NhcGVIdG1sKGNzLmJlYXQpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYXNlLXN0YXR1c1wiPiR7cmVzID8gYEdSQURFICR7cmVzLmdyYWRlfSBcdTIwMjIgJHtyZXMuYWNjdXJhY3l9JWAgOiBpc0N1cnJlbnQgPyAnQUNUSVZFJyA6ICdQTEFZJ308L3NwYW4+XG4gICAgICAgICAgICAgICAgPC9idXR0b24+YDtcbiAgICAgICAgICAgIH0pLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN1bW1hcnlNb2RhbCgpOiBzdHJpbmcge1xuICAgIGNvbnN0IGMgPSB0aGlzLmVuZ2luZS5jdXJyZW50Q2FzZTtcbiAgICBjb25zdCByZXMgPSB0aGlzLmVuZ2luZS5sYXN0Q2FzZVJlc3VsdDtcbiAgICBjb25zdCBpc0ZpbmFsQ2FzZSA9IHRoaXMuZW5naW5lLnN0YXRlLnBsYXllci5jYXNlSW5kZXggPj0gQ0FTRVMubGVuZ3RoIC0gMTtcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktbW9kYWxcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIlNoaWZ0IFN1bW1hcnlcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS10b3BcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5FRElUSU9OIEFQUFJPVkVEIFx1MjAyMiBDQVNFICR7Yy5jYXNlTnVtYmVyfSBDTEVBUkVEPC9kaXY+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtlc2NhcGVIdG1sKGMucGxhaW5IZWFkbGluZSl9PC9oMj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdyYWRlLWJhZGdlIGdyYWRlLSR7cmVzPy5ncmFkZSA/PyAnQSd9XCI+JHtyZXM/LmdyYWRlID8/ICdBJ308L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRzXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtbGFiZWxcIj5TSElGVCBTQ09SRTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC12YWxcIj4ke3Jlcz8uc2NvcmUgPz8gdGhpcy5lbmdpbmUuc3RhdGUuc2NvcmV9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1sYWJlbFwiPkFDQ1VSQUNZPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXZhbFwiPiR7cmVzPy5hY2N1cmFjeSA/PyAxMDB9JTwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtbGFiZWxcIj5USU1FIExFRlQ8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdmFsXCI+JHtmb3JtYXRUaW1lKHJlcz8udGltZVJlbWFpbmluZyA/PyAwKX08L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlY2FwLWxpc3RcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzZWN0aW9uLWtpY2tlclwiPkVVUEhFTUlTTVMgVFJBTlNMQVRFRDwvZGl2PlxuICAgICAgICAgICAgJHtjLnNwaW5QaHJhc2VzXG4gICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgKHNwKSA9PiBgXG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlY2FwLXJvd1wiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyZWNhcC1zcGluXCI+XHUyMDFDJHtlc2NhcGVIdG1sKHNwLm9yaWdpbmFsKX1cdTIwMUQ8L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInJlY2FwLWFycm93XCI+XHUyMTkyPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyZWNhcC1mYWN0XCI+JHtlc2NhcGVIdG1sKHNwLnBsYWluVHJ1dGgpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRha2Vhd2F5LWJveFwiPlxuICAgICAgICAgICAgPHN0cm9uZz5QcmVzcy1Sb29tIFRha2Vhd2F5Ojwvc3Ryb25nPiAke2VzY2FwZUh0bWwoYy50YWtlYXdheSl9XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInNlY29uZGFyeS1jdGFcIiBkYXRhLWFjdGlvbj1cInJlcGxheS1jYXNlXCI+UkVQTEFZIENBU0U8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1jdGFcIiBkYXRhLWFjdGlvbj1cIm5leHQtY2FzZVwiPlxuICAgICAgICAgICAgICAke2lzRmluYWxDYXNlID8gJ1BMQVkgU0hJRlQgQUdBSU4nIDogYE5FWFQ6IENBU0UgJHtjLmNhc2VOdW1iZXIgKyAxfWB9XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYW1lT3Zlck1vZGFsKCk6IHN0cmluZyB7XG4gICAgY29uc3QgYyA9IHRoaXMuZW5naW5lLmN1cnJlbnRDYXNlO1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktbW9kYWwgZ2FtZW92ZXItbW9kYWxcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIlByZXNzIERlYWRsaW5lIE1pc3NlZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWhlYWRlclwiPlxuICAgICAgICAgICAgJHt0aGlzLnJlbmRlclZhbmNlUG9ydHJhaXQoJ3NrZXB0aWNhbCcsICd2YW5jZS1jb25jZXB0LWF2YXRhcicpfVxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPkRFQURMSU5FIE1JU1NFRDwvZGl2PlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlRoZSBQcmVzc2VzIFJvbGxlZCBXaXRob3V0IFVzITwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8cCBjbGFzcz1cImNvbmNlcHQtZGVmXCI+XG4gICAgICAgICAgICBUaW1lIHJhbiBvdXQgb24gPHN0cm9uZz4ke2VzY2FwZUh0bWwoYy5jb21wYW55KX08L3N0cm9uZz4sIHNvIHRoZSB1bmVkaXRlZCBQUiBzcGluIGFsbW9zdCBzbGlwcGVkIGludG8gcHJpbnQuIFJlYWR5IHRvIHRha2UgYW5vdGhlciBjcmFjayBhdCBpdD9cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJzZWNvbmRhcnktY3RhXCIgZGF0YS1hY3Rpb249XCJnby10aXRsZVwiPlRJVExFIERFU0s8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1jdGFcIiBkYXRhLWFjdGlvbj1cInJlcGxheS1jYXNlXCI+UkVUUlkgQ0FTRSAke2MuY2FzZU51bWJlcn08L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBEZXNrU2NlbmUgfSBmcm9tICcuL3NjZW5lJztcbmltcG9ydCB7IEdhbWVFbmdpbmUgfSBmcm9tICcuL2dhbWUnO1xuaW1wb3J0IHsgUHJlc3NSb29tVUkgfSBmcm9tICcuL3VpJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGxiYWNrIHNhZmVseSBpZiBmb250IGxvYWRpbmcgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNrLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKSBhcyBIVE1MRWxlbWVudCB8IG51bGw7XG4gIGlmICghY2FudmFzIHx8ICF1aVJvb3QpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2Rlc2stY2FudmFzIG9yICN1aS1yb290IGVsZW1lbnRzJyk7XG4gIH1cblxuICBjb25zdCBzb3VuZCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgc2NlbmUgPSBuZXcgRGVza1NjZW5lKGNhbnZhcyk7XG4gIGNvbnN0IGVuZ2luZSA9IG5ldyBHYW1lRW5naW5lKHNvdW5kKTtcbiAgbmV3IFByZXNzUm9vbVVJKHVpUm9vdCwgZW5naW5lLCBzb3VuZCk7XG5cbiAgZW5naW5lLm9uKCdsZW5zJywgKHBheWxvYWQ6IHsgYWN0aXZlOiBib29sZWFuIH0pID0+IHtcbiAgICBzY2VuZS5zZXRMZW5zQWN0aXZlKHBheWxvYWQuYWN0aXZlKTtcbiAgfSk7XG4gIGVuZ2luZS5vbignc3BhcmsnLCAocGF5bG9hZDogeyBjbGllbnRYPzogbnVtYmVyOyBjbGllbnRZPzogbnVtYmVyIH0pID0+IHtcbiAgICBzY2VuZS50cmlnZ2VyRGVjb2RlU3BhcmsocGF5bG9hZD8uY2xpZW50WCwgcGF5bG9hZD8uY2xpZW50WSk7XG4gIH0pO1xuICBlbmdpbmUub24oJ3N0YW1wJywgKHBheWxvYWQ6IHsgY2xpZW50WD86IG51bWJlcjsgY2xpZW50WT86IG51bWJlciB9KSA9PiB7XG4gICAgc2NlbmUudHJpZ2dlclN0YW1wU2xhbShwYXlsb2FkPy5jbGllbnRYLCBwYXlsb2FkPy5jbGllbnRZKTtcbiAgfSk7XG4gIGVuZ2luZS5vbignd3JvbmcnLCAoKSA9PiB7XG4gICAgc2NlbmUudHJpZ2dlcldyb25nU2hha2UoKTtcbiAgfSk7XG5cbiAgYXdhaXQgZW5naW5lLmluaXRTdG9yYWdlKCk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBkZXNrdG9wIGFjY2Vzc2liaWxpdHkgKEVzY2FwZSBjbG9zZXMgcG9wdXBzLCBNIG11dGVzKVxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgaWYgKGVuZ2luZS5zdGF0ZS5hY3RpdmVDb25jZXB0SWQpIGVuZ2luZS5jbG9zZUNvbmNlcHRQb3B1cCgpO1xuICAgICAgZWxzZSBpZiAoZW5naW5lLnN0YXRlLmFjdGl2ZVNwaW5JZCkgZW5naW5lLmNsb3NlU3BpbigpO1xuICAgICAgZWxzZSBpZiAoZW5naW5lLnN0YXRlLnNvdXJjZURyYXdlck9wZW4pIGVuZ2luZS50b2dnbGVTb3VyY2VEcmF3ZXIoZmFsc2UpO1xuICAgICAgZWxzZSBpZiAoZW5naW5lLnN0YXRlLmdsb3NzYXJ5T3BlbikgZW5naW5lLnRvZ2dsZUdsb3NzYXJ5KGZhbHNlKTtcbiAgICAgIGVsc2UgaWYgKGVuZ2luZS5zdGF0ZS5jYXNlU2VsZWN0T3BlbikgZW5naW5lLnRvZ2dsZUNhc2VTZWxlY3QoZmFsc2UpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ20nICYmIGVuZ2luZS5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgZW5naW5lLmVtaXQoJ2NoYW5nZScpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBlbmdpbmUuc3RhdGU7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBlbmdpbmUudXBkYXRlKHN0ZXBEdCk7XG4gICAgICAgIHNjZW5lLnNldFVyZ2VudChcbiAgICAgICAgICBlbmdpbmUuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiZcbiAgICAgICAgICAgICFlbmdpbmUuc3RhdGUucGxheWVyLnN0YW1wZWQgJiZcbiAgICAgICAgICAgIGVuZ2luZS5zdGF0ZS5wbGF5ZXIudGltZVJlbWFpbmluZyA8PSAyMFxuICAgICAgICApO1xuICAgICAgICBzY2VuZS51cGRhdGUoc3RlcER0KTtcbiAgICAgIH1cbiAgICAgIHNjZW5lLnJlbmRlcigpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBlbmdpbmUucGF1c2UoKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGVuZ2luZS5yZXN1bWUoKTtcbiAgICB9LFxuICAgIHN0YXJ0U2hpZnQoY2FzZUluZGV4PzogbnVtYmVyKSB7XG4gICAgICBlbmdpbmUuc3RhcnRTaGlmdChjYXNlSW5kZXgpO1xuICAgIH0sXG4gICAgb3BlblNwaW4oc3BpbklkOiBzdHJpbmcpIHtcbiAgICAgIGVuZ2luZS5vcGVuU3BpbihzcGluSWQpO1xuICAgIH0sXG4gICAgc2VsZWN0U3BpbkNob2ljZShzcGluSWQ6IHN0cmluZywgY2hvaWNlSWQ6IHN0cmluZykge1xuICAgICAgZW5naW5lLnNlbGVjdFNwaW5DaG9pY2Uoc3BpbklkLCBjaG9pY2VJZCk7XG4gICAgfSxcbiAgICBzb3J0Q2xhaW0oY2xhaW1JZDogc3RyaW5nLCBjYXRlZ29yeTogJ2ZhY3QnIHwgJ3NwaW4nKSB7XG4gICAgICBlbmdpbmUuc29ydENsYWltKGNsYWltSWQsIGNhdGVnb3J5KTtcbiAgICB9LFxuICAgIGFwcHJvdmVDb3B5KCkge1xuICAgICAgZW5naW5lLmFwcHJvdmVDb3B5KCk7XG4gICAgfSxcbiAgfTtcblxuICBsZXQgbGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGNvbnN0IGxvb3AgPSAodHM6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCAodHMgLSBsYXN0VHMpIC8gMTAwMCkpO1xuICAgIGxhc3RUcyA9IHRzO1xuICAgIGVuZ2luZS51cGRhdGUoZHQpO1xuICAgIHNjZW5lLnNldFVyZ2VudChcbiAgICAgIGVuZ2luZS5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJlxuICAgICAgICAhZW5naW5lLnN0YXRlLnBsYXllci5zdGFtcGVkICYmXG4gICAgICAgIGVuZ2luZS5zdGF0ZS5wbGF5ZXIudGltZVJlbWFpbmluZyA8PSAyMFxuICAgICk7XG4gICAgc2NlbmUudXBkYXRlKGR0KTtcbiAgICBzY2VuZS5yZW5kZXIoKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbn1cblxudm9pZCBib290KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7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O0FBQUEsVUFDWixTQUFTO0FBQUEsWUFDUDtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLGNBQ1YsVUFDRTtBQUFBLFlBQ0o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUNFO0FBQUEsWUFDSjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxjQUNWLFVBQ0U7QUFBQSxZQUNKO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixZQUFZO0FBQUEsVUFDWixTQUFTO0FBQUEsWUFDUDtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLGNBQ1YsVUFDRTtBQUFBLFlBQ0o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsY0FDVixVQUNFO0FBQUEsWUFDSjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQ0U7QUFBQSxZQUNKO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTjtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sVUFBVTtBQUFBLFVBQ1YsYUFBYTtBQUFBLFFBQ2Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixVQUFVO0FBQUEsVUFDVixhQUFhO0FBQUEsUUFDZjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFVBQVU7QUFBQSxVQUNWLGFBQWE7QUFBQSxRQUNmO0FBQUEsTUFDRjtBQUFBLE1BQ0EsVUFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxnQkFBZ0I7QUFBQSxNQUNoQixhQUFhO0FBQUEsTUFDYixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixpQkFBaUI7QUFBQSxNQUNqQixlQUFlLENBQUMsZUFBZTtBQUFBLE1BQy9CLFlBQ0U7QUFBQSxNQUNGLGNBQ0U7QUFBQSxNQUNGLFlBQ0U7QUFBQSxNQUNGLFlBQVk7QUFBQSxRQUNWO0FBQUEsVUFDRTtBQUFBLFlBQ0UsTUFBTTtBQUFBLFlBQ04sTUFBTTtBQUFBLFVBQ1I7QUFBQSxVQUNBLEVBQUUsTUFBTSxRQUFRLFFBQVEsUUFBUTtBQUFBLFVBQ2hDO0FBQUEsWUFDRSxNQUFNO0FBQUEsWUFDTixNQUFNO0FBQUEsVUFDUjtBQUFBLFVBQ0EsRUFBRSxNQUFNLFFBQVEsUUFBUSxRQUFRO0FBQUEsVUFDaEM7QUFBQSxZQUNFLE1BQU07QUFBQSxZQUNOLE1BQU07QUFBQSxVQUNSO0FBQUEsUUFDRjtBQUFBLFFBQ0E7QUFBQSxVQUNFO0FBQUEsWUFDRSxNQUFNO0FBQUEsWUFDTixNQUFNO0FBQUEsVUFDUjtBQUFBLFVBQ0EsRUFBRSxNQUFNLFFBQVEsUUFBUSxRQUFRO0FBQUEsVUFDaEM7QUFBQSxZQUNFLE1BQU07QUFBQSxZQUNOLE1BQU07QUFBQSxVQUNSO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGFBQWE7QUFBQSxRQUNYO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixZQUFZO0FBQUEsVUFDWixXQUFXO0FBQUEsVUFDWCxTQUFTO0FBQUEsWUFDUDtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFDRTtBQUFBLFlBQ0o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsY0FDVixVQUNFO0FBQUEsWUFDSjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxjQUNWLFVBQ0U7QUFBQSxZQUNKO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixZQUFZO0FBQUEsVUFDWixTQUFTO0FBQUEsWUFDUDtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFBVTtBQUFBLGNBQ1YsVUFDRTtBQUFBLFlBQ0o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUNFO0FBQUEsWUFDSjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxjQUNWLFVBQ0U7QUFBQSxZQUNKO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixZQUFZO0FBQUEsVUFDWixTQUFTO0FBQUEsWUFDUDtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sV0FBVztBQUFBLGNBQ1gsVUFDRTtBQUFBLFlBQ0o7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixXQUFXO0FBQUEsY0FDWCxVQUFVO0FBQUEsY0FDVixVQUNFO0FBQUEsWUFDSjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLFdBQVc7QUFBQSxjQUNYLFVBQVU7QUFBQSxjQUNWLFVBQ0U7QUFBQSxZQUNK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O0FBQ2pCLGVBQU8sS0FBSyxRQUFRO0FBQUEsTUFDdEI7QUFBQSxJQUNGLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sT0FBTztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssV0FBVyxJQUFJLEdBQUcsQ0FBQztBQUN2RCxjQUFNLFNBQVMsVUFBVTtBQUN6QixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsaUJBQU8sT0FBTyxNQUFNO0FBQ3BCLGdCQUFNO0FBQUEsWUFDSixPQUFPLE1BQU0sV0FBVyxhQUN0QixDQUFDLE9BQU8sTUFBTSxPQUFPLFdBQ3JCLE9BQU8sTUFBTSxPQUFPLGlCQUFpQjtBQUFBLFVBQ3pDO0FBQ0EsZ0JBQU0sT0FBTyxNQUFNO0FBQUEsUUFDckI7QUFDQSxjQUFNLE9BQU87QUFBQSxNQUNmO0FBQUEsTUFDQSxRQUFRO0FBQ04sZUFBTyxNQUFNO0FBQUEsTUFDZjtBQUFBLE1BQ0EsU0FBUztBQUNQLGVBQU8sT0FBTztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxXQUFXLFdBQW9CO0FBQzdCLGVBQU8sV0FBVyxTQUFTO0FBQUEsTUFDN0I7QUFBQSxNQUNBLFNBQVMsUUFBZ0I7QUFDdkIsZUFBTyxTQUFTLE1BQU07QUFBQSxNQUN4QjtBQUFBLE1BQ0EsaUJBQWlCLFFBQWdCLFVBQWtCO0FBQ2pELGVBQU8saUJBQWlCLFFBQVEsUUFBUTtBQUFBLE1BQzFDO0FBQUEsTUFDQSxVQUFVLFNBQWlCLFVBQTJCO0FBQ3BELGVBQU8sVUFBVSxTQUFTLFFBQVE7QUFBQSxNQUNwQztBQUFBLE1BQ0EsY0FBYztBQUNaLGVBQU8sWUFBWTtBQUFBLE1BQ3JCO0FBQUEsSUFDRjtBQUVBLFFBQUksU0FBUyxZQUFZLElBQUk7QUFDN0IsVUFBTSxPQUFPLENBQUMsT0FBZTtBQUMzQixZQUFNLEtBQUssS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLElBQUksS0FBSyxVQUFVLEdBQUksQ0FBQztBQUMxRCxlQUFTO0FBQ1QsYUFBTyxPQUFPLEVBQUU7QUFDaEIsWUFBTTtBQUFBLFFBQ0osT0FBTyxNQUFNLFdBQVcsYUFDdEIsQ0FBQyxPQUFPLE1BQU0sT0FBTyxXQUNyQixPQUFPLE1BQU0sT0FBTyxpQkFBaUI7QUFBQSxNQUN6QztBQUNBLFlBQU0sT0FBTyxFQUFFO0FBQ2YsWUFBTSxPQUFPO0FBQ2IsNEJBQXNCLElBQUk7QUFBQSxJQUM1QjtBQUNBLDBCQUFzQixJQUFJO0FBQUEsRUFDNUI7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJFdmVudEVtaXR0ZXIiXQp9Cg==
