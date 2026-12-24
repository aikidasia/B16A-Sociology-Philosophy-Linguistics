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

  // ../tmp/pf-build-phaser-shim-dCElkJ/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-dCElkJ/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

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

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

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

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameEvents = new eventemitter3_default();

  // src/audio.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_atlas.mp3",
    pickup: "assets/audio/sfx_pickup.wav",
    tick: "assets/audio/sfx_tick.wav",
    correct: "assets/audio/sfx_correct.wav",
    badge_spin: "assets/audio/sfx_badge_spin.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    rewind: "assets/audio/sfx_rewind.wav",
    dialogue: "assets/audio/sfx_dialogue.wav",
    victory: "assets/audio/sfx_victory.wav"
  };
  var GameAudio = class {
    manager;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "cultural_norms_compass_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      if (!this.loadingPromise) {
        this.loadingPromise = this.manager.load(TRACKS).then(() => {
          this.loaded = true;
        }).catch(() => {
          this.loaded = true;
        });
      }
      await this.loadingPromise;
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        void this.preload().then(() => {
          if (!this.manager.isMuted()) {
            this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        });
      }
    }
    playSfx(key, opts) {
      if (!this.loaded) return;
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && this.bgmStarted) {
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
      gameEvents.emit("audio:mute-changed", muted);
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var audio = new GameAudio();

  // src/scenes/MainScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/curriculum.ts
  var GATE_META = {
    folkways: {
      title: "FOLKWAYS",
      subtitle: "Polite Habits",
      keyHint: "1",
      color: 1994611,
      hex: "#1e6f73",
      spriteKey: "gate_folkways"
    },
    mores: {
      title: "MORES",
      subtitle: "Moral Codes",
      keyHint: "2",
      color: 12749609,
      hex: "#9c6f1c",
      spriteKey: "gate_mores"
    },
    taboos: {
      title: "TABOOS",
      subtitle: "Strictly Forbidden",
      keyHint: "3",
      color: 13130290,
      hex: "#c85a32",
      spriteKey: "gate_taboos"
    }
  };
  var CONCEPTS = {
    welcome: {
      id: "welcome",
      kicker: "Elder Mentor \u2022 Expedition Briefing",
      title: "Welcome to the Cultural Norms Compass!",
      speaker: "Dr. Arun, Field Sociologist",
      body: "Every culture has unwritten social scripts called norms. Together, we will sort real-world customs on the conveyor belt by how strongly a community enforces them. If you ever make a misstep, our gentle Rewind Compass lets you learn and try again!",
      vocab: [
        {
          term: "Folkways",
          definition: "Everyday polite habits and manners (like table etiquette or greetings). Breaking one feels awkward, not immoral.",
          tone: "folkway"
        },
        {
          term: "Mores (MOR-ayz)",
          definition: "Important moral values about right and wrong (like honesty and respecting elders). Communities take these seriously.",
          tone: "more"
        },
        {
          term: "Taboos",
          definition: "Strictly forbidden behaviors that cross deep sacred or cultural boundaries, bringing strong social rejection.",
          tone: "taboo"
        }
      ],
      ctaLabel: "Start Guided Sort"
    },
    relativism: {
      id: "relativism",
      kicker: "New Sociology Concept \u2022 Traveler Dispatch",
      title: "Cultural Relativism vs. Ethnocentrism",
      speaker: "Dr. Arun, Field Sociologist",
      body: "Now that you know how norms work, a traveler needs your advice! When visiting a new place, sociologists practice Cultural Relativism instead of Ethnocentrism.",
      vocab: [
        {
          term: "Cultural Relativism",
          definition: 'Understanding a custom inside its own cultural context\u2014asking "What does this mean here?" with curiosity and respect.',
          tone: "relativism"
        },
        {
          term: "Ethnocentrism",
          definition: 'Judging another culture as "weird" or "wrong" just because it differs from your own habits.',
          tone: "ethno"
        }
      ],
      ctaLabel: "Guide Traveler"
    },
    sanctions: {
      id: "sanctions",
      kicker: "Wave 2 Briefing \u2022 How Norms Are Enforced",
      title: "Social Sanctions: Informal & Formal",
      speaker: "Dr. Arun, Field Sociologist",
      body: "How do communities encourage people to follow norms? Through Sanctions\u2014reactions that reward respectful choices or discourage rule-breaking.",
      vocab: [
        {
          term: "Informal Sanctions",
          definition: "Everyday reactions like a warm smile, a thank-you, or a raised eyebrow when someone skips a folkway.",
          tone: "folkway"
        },
        {
          term: "Formal Sanctions",
          definition: "Official rewards or consequences\u2014such as school rules, fines, or laws\u2014that protect serious mores and taboos.",
          tone: "more"
        }
      ],
      ctaLabel: "Begin Wave 2"
    },
    socialization: {
      id: "socialization",
      kicker: "Wave 3 Briefing \u2022 Where We Learn Norms",
      title: "Agents of Socialization",
      speaker: "Dr. Arun, Field Sociologist",
      body: "Nobody is born knowing unwritten social rules! We learn them throughout life from Agents of Socialization\u2014our families, schools, friend groups, and media.",
      vocab: [
        {
          term: "Socialization Agents",
          definition: "The people and groups (family, teachers, peers, community elders) who pass down everyday folkways, moral mores, and taboos.",
          tone: "relativism"
        },
        {
          term: "Field Sociologist Skill",
          definition: "Notice both the custom and its norm strength as the dispatch belt speeds up in our final wave!",
          tone: "more"
        }
      ],
      ctaLabel: "Begin Final Wave"
    }
  };
  var CUSTOM_CARDS = [
    // WAVE 1 (6 cards — first 2 are interactive guided tutorial cards)
    {
      id: "w1_noodles",
      wave: 1,
      title: "Slurping Hot Noodles",
      region: "Japan",
      shortDesc: "Compliments the chef at a ramen shop",
      category: "folkways",
      icon: "icon_dining",
      explanation: "Slurping ramen in Japan is a Folkway\u2014an everyday dining custom that cools the noodles and signals the meal is delicious!",
      sanctionNote: "Informal positive sanction: A happy smile from the chef.",
      isTutorial: true,
      tutorialHint: 'Dr. Arun: "Everyday polite dining habits are FOLKWAYS! Drag or tap this card into the teal Folkways gate."'
    },
    {
      id: "w1_promises",
      wave: 1,
      title: "Keeping a Promise",
      region: "Global",
      shortDesc: "Honoring your word to neighbors",
      category: "mores",
      icon: "icon_community",
      explanation: "Keeping promises is a More\u2014a core moral value that builds honesty and trust across an entire community.",
      sanctionNote: "Breaking a more damages community trust and reputation.",
      isTutorial: true,
      tutorialHint: 'Dr. Arun: "Core moral values like honesty are MORES! Sort this card into the golden Mores gate."'
    },
    {
      id: "w1_shoes",
      wave: 1,
      title: "Shoes Off at Doorway",
      region: "Korea & Japan",
      shortDesc: "Leaving street shoes in the entryway",
      category: "folkways",
      icon: "icon_greeting",
      explanation: "Removing shoes at the door is a polite Folkway that keeps home floors clean and comfortable.",
      sanctionNote: "Informal sanction: A polite reminder and a pair of house slippers."
    },
    {
      id: "w1_elders",
      wave: 1,
      title: "Respecting Elders",
      region: "Kenya & Global",
      shortDesc: "Greeting older community members first",
      category: "mores",
      icon: "icon_community",
      explanation: "Showing care and deference to elders is a deeply held More reflecting moral gratitude for community wisdom.",
      sanctionNote: "Strong community disapproval follows if elders are ignored."
    },
    {
      id: "w1_head_touch",
      wave: 1,
      title: "Touching a Sacred Head",
      region: "Thailand",
      shortDesc: "Patting someone on top of the head",
      category: "taboos",
      icon: "icon_sacred",
      explanation: "In traditional Thai culture, the head is considered the most sacred part of the body, so touching it is a Taboo.",
      sanctionNote: "Strong negative sanction: Deep offense and immediate shock."
    },
    {
      id: "w1_shrine_boots",
      wave: 1,
      title: "Muddy Boots in a Shrine",
      region: "Global",
      shortDesc: "Tracking mud onto sacred temple floors",
      category: "taboos",
      icon: "icon_sacred",
      explanation: "Disrespecting a sacred space violates a strict cultural boundary, making it a Taboo.",
      sanctionNote: "Formal & informal sanction: Being asked to leave immediately."
    },
    // WAVE 2 (6 cards — Sanctions in Action)
    {
      id: "w2_bow",
      wave: 2,
      title: "Greeting with a Bow",
      region: "Japan",
      shortDesc: "Polite everyday bow instead of handshake",
      category: "folkways",
      icon: "icon_greeting",
      explanation: "Bowing is an everyday Folkway for polite greetings. Travelers who forget usually just receive a friendly smile.",
      sanctionNote: "Informal positive sanction: A warm bow returned in kind."
    },
    {
      id: "w2_right_hand",
      wave: 2,
      title: "Passing Food Right-Handed",
      region: "Morocco & India",
      shortDesc: "Sharing dishes with the right hand",
      category: "folkways",
      icon: "icon_dining",
      explanation: "Using the right hand at shared meals is a traditional dining Folkway practiced across many regions.",
      sanctionNote: "Informal sanction: A gentle host tip for new guests."
    },
    {
      id: "w2_honor_box",
      wave: 2,
      title: "Paying an Honor Box",
      region: "Switzerland",
      shortDesc: "Leaving fair payment at an unstaffed stand",
      category: "mores",
      icon: "icon_community",
      explanation: "Honesty at an unstaffed farm stand is a More\u2014stealing violates shared moral ethics and local laws.",
      sanctionNote: "Formal & informal sanction: Community trust or legal penalty."
    },
    {
      id: "w2_lost_wallet",
      wave: 2,
      title: "Returning a Lost Wallet",
      region: "Global",
      shortDesc: "Turning in found money untouched",
      category: "mores",
      icon: "icon_community",
      explanation: "Returning lost belongings is a Moral Code (More) rooted in fairness and empathy for neighbors.",
      sanctionNote: "Positive sanction: Deep gratitude and community praise."
    },
    {
      id: "w2_chopsticks",
      wave: 2,
      title: "Upright Chopsticks in Rice",
      region: "East Asia",
      shortDesc: "Sticking chopsticks straight up in a bowl",
      category: "taboos",
      icon: "icon_dining",
      explanation: "Standing chopsticks upright in rice mirrors funeral incense rituals, making it a serious dining Taboo.",
      sanctionNote: "Strong negative sanction: Shocked silence at the table."
    },
    {
      id: "w2_memorial",
      wave: 2,
      title: "Defacing a Memorial",
      region: "Global",
      shortDesc: "Carving names onto ancestral monuments",
      category: "taboos",
      icon: "icon_sacred",
      explanation: "Harming a sacred or ancestral memorial crosses a strict cultural Taboo and carries serious formal sanctions.",
      sanctionNote: "Formal sanction: Legal fines and strong public condemnation."
    },
    // WAVE 3 (6 cards — Socialization Agents & Master Dispatch)
    {
      id: "w3_host_gift",
      wave: 3,
      title: "Bringing Fruit for a Host",
      region: "China & Brazil",
      shortDesc: "Small thank-you gift when visiting",
      category: "folkways",
      icon: "icon_greeting",
      explanation: "Bringing a small gift like fruit or tea is a warm Folkway learned from family socialization.",
      sanctionNote: "Informal positive sanction: Gracious hospitality."
    },
    {
      id: "w3_queue",
      wave: 3,
      title: "Waiting in a Bus Queue",
      region: "United Kingdom",
      shortDesc: "Lining up calmly in arrival order",
      category: "folkways",
      icon: "icon_greeting",
      explanation: "Forming a neat queue is an everyday Folkway taught in schools and public spaces.",
      sanctionNote: "Informal sanction: Polite tutting or side-glances if skipped."
    },
    {
      id: "w3_truth_witness",
      wave: 3,
      title: "Truthful Community Witness",
      region: "Global",
      shortDesc: "Telling the truth to protect fairness",
      category: "mores",
      icon: "icon_community",
      explanation: "Speaking honestly when someone could be harmed is a vital More reinforced by both conscience and law.",
      sanctionNote: "Formal sanction: Truthfulness is required by courts."
    },
    {
      id: "w3_clean_water",
      wave: 3,
      title: "Protecting Shared Water",
      region: "Global",
      shortDesc: "Keeping village wells and rivers clean",
      category: "mores",
      icon: "icon_community",
      explanation: "Protecting shared drinking water is a critical More because the whole community depends on it.",
      sanctionNote: "Formal & moral sanction: Protecting public health."
    },
    {
      id: "w3_mock_ceremony",
      wave: 3,
      title: "Mocking a Sacred Rite",
      region: "Global",
      shortDesc: "Laughing loudly during a solemn ceremony",
      category: "taboos",
      icon: "icon_sacred",
      explanation: "Ridiculing a sacred ceremony breaks a strict cultural Taboo and deeply hurts the hosting community.",
      sanctionNote: "Strong social sanction: Immediate removal from the ceremony."
    },
    {
      id: "w3_sacred_silence",
      wave: 3,
      title: "Breaking Sacred Silence",
      region: "Global",
      shortDesc: "Playing loud music in a sanctuary",
      category: "taboos",
      icon: "icon_sacred",
      explanation: "Disrupting a designated sacred silence sanctuary crosses a strictly enforced Taboo.",
      sanctionNote: "Strong negative sanction: Immediate intervention by guardians."
    }
  ];
  var TRAVELER_SCENARIOS = [
    {
      id: "scenario_kyoto",
      afterWave: 1,
      location: "Kyoto, Japan",
      stampTitle: "Kyoto Etiquette Stamp",
      travelerRole: "Student Exchange Traveler",
      situation: "Maya is eating steaming ramen at a cozy Kyoto shop. Diners around her are slurping their noodles loudly. Maya was taught at home that slurping is rude. How should she respond?",
      choices: [
        {
          id: "kyoto_rel",
          label: "Practice Cultural Relativism: Smile, recognize that slurping compliments the chef here, and enjoy her meal respectfully.",
          isRelativism: true,
          feedback: "Wonderful Cultural Relativism! Maya understood the custom within Japanese dining culture instead of judging it by her home habits."
        },
        {
          id: "kyoto_ethno",
          label: "Judge with Ethnocentrism: Frown at the other diners and whisper that everyone here has terrible table manners.",
          isRelativism: false,
          feedback: "That is Ethnocentrism\u2014judging another culture by your own rules. Let us rewind and try viewing the custom in its local context!"
        }
      ]
    },
    {
      id: "scenario_bangkok",
      afterWave: 2,
      location: "Bangkok, Thailand",
      stampTitle: "Sacred Respect Stamp",
      travelerRole: "Youth Photojournalist",
      situation: "Leo visits a peaceful temple courtyard in Bangkok. A sign reminds visitors to cover their shoulders, remove shoes indoors, and never pat anyone on the head. What should Leo do?",
      choices: [
        {
          id: "bangkok_ethno",
          label: "Dismiss the local norms: Complain that these rules are inconvenient and walk past the sign without taking off his shoes.",
          isRelativism: false,
          feedback: "Dismissing a host community\u2019s sacred boundaries is ethnocentric and triggers strong negative sanctions. Try the respectful approach!"
        },
        {
          id: "bangkok_rel",
          label: "Honor the local context: Slip off his shoes, follow the dress code, and ask a guide what the customs symbolize.",
          isRelativism: true,
          feedback: "Respectful Cultural Relativism! By honoring local taboos and asking curious questions, Leo builds genuine cross-cultural trust."
        }
      ]
    },
    {
      id: "scenario_marrakech",
      afterWave: 3,
      location: "Marrakech, Morocco",
      stampTitle: "Global Relativism Stamp",
      travelerRole: "Cultural Exchange Guest",
      situation: "A welcoming family in Marrakech invites Sam to share a warm stew from a central clay tagine using flatbread and the right hand. Sam usually eats with a fork. What is the best choice?",
      choices: [
        {
          id: "marrakech_rel",
          label: "Embrace the shared custom: Thank the hosts warmly, watch how they scoop bread with the right hand, and join in!",
          isRelativism: true,
          feedback: "Master Sociologist! Sam practiced Cultural Relativism, connecting warmly with the hosts through their dining folkway."
        },
        {
          id: "marrakech_ethno",
          label: "Insist on home habits: Tell the hosts that eating without forks is uncivilized and refuse to taste the shared dish.",
          isRelativism: false,
          feedback: 'Calling another culture\u2019s dining tradition "uncivilized" is classic Ethnocentrism. Let us rewind and choose curiosity and respect!'
        }
      ]
    }
  ];
  var TOTAL_WAVES = 3;

  // src/scenes/MainScene.ts
  var CATEGORIES = ["folkways", "mores", "taboos"];
  var MainScene = class extends import_phaser.default.Scene {
    screen = "title";
    score = 0;
    badges = 0;
    wave = 1;
    sortedInWave = 0;
    rewindsUsed = 0;
    stamps = [];
    unlockedConcepts = [];
    activeModal = "none";
    isPaused = false;
    tutorialStep = 0;
    waveQueue = [];
    activeCards = [];
    selectedCardId = null;
    spawnTimer = 0;
    tickTimer = 0;
    beltRewindTimer = 0;
    pendingConceptAfterScenario = null;
    pendingScenarioId = null;
    // Visual objects
    bgImage;
    conveyorShadow;
    conveyorBelt;
    conveyorRails;
    tutorialGuideGfx;
    tutorialBannerBg;
    tutorialBannerText;
    gates = {};
    // Layout metrics
    beltY = 260;
    beltH = 156;
    beltLeft = 24;
    beltRight = 1256;
    cardW = 216;
    cardH = 124;
    // Save callback hook
    onMilestoneSave;
    initialSave;
    boundKeyHandler;
    constructor() {
      super("MainScene");
    }
    init() {
      this.screen = "title";
      this.score = 0;
      this.badges = 0;
      this.wave = 1;
      this.sortedInWave = 0;
      this.rewindsUsed = 0;
      this.stamps = [];
      this.unlockedConcepts = ["welcome"];
      this.activeModal = "none";
      this.isPaused = false;
      this.tutorialStep = 0;
      this.waveQueue = [];
      this.activeCards = [];
      this.selectedCardId = null;
      this.spawnTimer = 0;
      this.tickTimer = 0;
      this.beltRewindTimer = 0;
      this.pendingConceptAfterScenario = null;
      this.pendingScenarioId = null;
    }
    preload() {
      this.load.image("desk_parchment", "assets/backgrounds/desk_parchment.png");
      this.load.image("conveyor_tile", "assets/sprites/conveyor_tile.png");
      this.load.image("mentor_portrait", "assets/sprites/mentor_portrait.png");
      this.load.image("compass_badge", "assets/sprites/compass_badge.png");
      this.load.image("passport_stamp", "assets/sprites/passport_stamp.png");
      this.load.image("gate_folkways", "assets/sprites/gate_folkways.png");
      this.load.image("gate_mores", "assets/sprites/gate_mores.png");
      this.load.image("gate_taboos", "assets/sprites/gate_taboos.png");
      this.load.image("icon_dining", "assets/sprites/icon_dining.png");
      this.load.image("icon_greeting", "assets/sprites/icon_greeting.png");
      this.load.image("icon_community", "assets/sprites/icon_community.png");
      this.load.image("icon_sacred", "assets/sprites/icon_sacred.png");
    }
    create() {
      this.bgImage = this.add.image(0, 0, "desk_parchment").setOrigin(0.5).setDepth(0);
      this.conveyorShadow = this.add.graphics().setDepth(2);
      this.conveyorBelt = this.add.tileSprite(0, 0, 800, 160, "conveyor_tile").setOrigin(0.5).setDepth(3);
      this.conveyorRails = this.add.graphics().setDepth(4);
      this.gates = {};
      for (const cat of CATEGORIES) {
        this.gates[cat] = this.createGateVisual(cat);
      }
      this.tutorialGuideGfx = this.add.graphics().setDepth(15);
      this.tutorialBannerBg = this.add.graphics().setDepth(16);
      this.tutorialBannerText = this.add.text(0, 0, "", {
        fontFamily: "VarelaBody, sans-serif",
        fontSize: "15px",
        color: "#fffaf0",
        align: "center",
        wordWrap: { width: 640 }
      }).setOrigin(0.5).setDepth(17).setVisible(false);
      this.layoutScene(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        if (!this.scene.isActive()) return;
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.input.on("dragstart", (_pointer, go) => {
        if (this.screen !== "playing" || this.activeModal !== "none") return;
        const card = this.activeCards.find((c) => c.container === go);
        if (!card || card.isRewinding) return;
        audio.unlockAndStartBgm();
        audio.playSfx("pickup");
        card.isDragging = true;
        this.selectedCardId = card.data.id;
        card.container.setDepth(40);
        this.tweens.add({ targets: card.container, scale: 1.06, duration: 90, ease: "Quad.easeOut" });
        this.refreshSelectionRings();
      });
      this.input.on(
        "drag",
        (_pointer, go, dragX, dragY) => {
          const card = this.activeCards.find((c) => c.container === go);
          if (!card || !card.isDragging) return;
          card.container.setPosition(dragX, dragY);
          this.highlightHoveredGate(dragX, dragY);
        }
      );
      this.input.on("dragend", (_pointer, go) => {
        const card = this.activeCards.find((c) => c.container === go);
        if (!card || !card.isDragging) return;
        card.isDragging = false;
        this.clearGateHighlights();
        const gate = this.findGateAt(card.container.x, card.container.y);
        if (gate) {
          this.evaluateSort(card, gate.category);
        } else {
          card.container.setDepth(20);
          this.tweens.add({
            targets: card.container,
            x: card.beltX,
            y: card.beltY,
            scale: 1,
            duration: 180,
            ease: "Back.easeOut"
          });
        }
      });
      const onStart = () => this.startExpedition();
      const onRestart = () => this.restartExpedition();
      const onDismissConcept = () => this.handleDismissConcept();
      const onDismissRewind = () => this.handleDismissRewind();
      const onScenarioComplete = (scenarioId, stampTitle) => this.handleScenarioComplete(scenarioId, stampTitle);
      const onToggleJournal = (open) => this.handleToggleJournal(open);
      const onSortShortcut = (cat) => this.sortActiveCard(cat);
      gameEvents.on("ui:start", onStart);
      gameEvents.on("ui:restart", onRestart);
      gameEvents.on("ui:dismiss-concept", onDismissConcept);
      gameEvents.on("ui:dismiss-rewind", onDismissRewind);
      gameEvents.on("ui:scenario-complete", onScenarioComplete);
      gameEvents.on("ui:toggle-journal", onToggleJournal);
      gameEvents.on("ui:sort-shortcut", onSortShortcut);
      this.boundKeyHandler = (e) => {
        if (e.repeat) return;
        const key = e.key.toLowerCase();
        if (key === "m") {
          audio.toggleMute();
          return;
        }
        if (this.screen === "title" && (key === "enter" || key === " ")) {
          e.preventDefault();
          this.startExpedition();
          return;
        }
        if (this.screen !== "playing") return;
        if (this.activeModal === "none") {
          if (key === "1") this.sortActiveCard("folkways");
          else if (key === "2") this.sortActiveCard("mores");
          else if (key === "3") this.sortActiveCard("taboos");
          else if (key === "j") gameEvents.emit("ui:toggle-journal", true);
        } else if (this.activeModal === "concept" && (key === "enter" || key === " ")) {
          e.preventDefault();
          this.handleDismissConcept();
        } else if (this.activeModal === "rewind" && (key === "enter" || key === " ")) {
          e.preventDefault();
          this.handleDismissRewind();
        } else if (this.activeModal === "journal" && (key === "escape" || key === "j")) {
          gameEvents.emit("ui:toggle-journal", false);
        }
      };
      window.addEventListener("keydown", this.boundKeyHandler);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
        gameEvents.off("ui:start", onStart);
        gameEvents.off("ui:restart", onRestart);
        gameEvents.off("ui:dismiss-concept", onDismissConcept);
        gameEvents.off("ui:dismiss-rewind", onDismissRewind);
        gameEvents.off("ui:scenario-complete", onScenarioComplete);
        gameEvents.off("ui:toggle-journal", onToggleJournal);
        gameEvents.off("ui:sort-shortcut", onSortShortcut);
        if (this.boundKeyHandler) {
          window.removeEventListener("keydown", this.boundKeyHandler);
        }
      });
      this.emitHud();
    }
    createGateVisual(category) {
      const meta = GATE_META[category];
      const container = this.add.container(0, 0).setDepth(10);
      const glow = this.add.graphics();
      const plate = this.add.graphics();
      const sprite = this.add.image(0, -14, meta.spriteKey).setOrigin(0.5);
      const titleText = this.add.text(0, 52, meta.title, {
        fontFamily: "SpectralDisplay, Georgia, serif",
        fontSize: "19px",
        color: "#fffaf0",
        stroke: "#2b1a12",
        strokeThickness: 3
      }).setOrigin(0.5);
      const subText = this.add.text(0, 73, meta.subtitle, {
        fontFamily: "VarelaBody, sans-serif",
        fontSize: "12px",
        color: "#f6ecd7"
      }).setOrigin(0.5);
      const keyBadge = this.add.text(0, 0, meta.keyHint, {
        fontFamily: "VarelaBody, sans-serif",
        fontSize: "13px",
        color: "#3b281e",
        backgroundColor: "#f6ecd7",
        padding: { left: 6, right: 6, top: 2, bottom: 2 }
      }).setOrigin(0.5);
      container.add([glow, plate, sprite, titleText, subText, keyBadge]);
      container.setInteractive(new import_phaser.default.Geom.Rectangle(-100, -90, 200, 180), import_phaser.default.Geom.Rectangle.Contains);
      container.on("pointerdown", () => {
        if (this.screen !== "playing" || this.activeModal !== "none") return;
        audio.unlockAndStartBgm();
        this.sortActiveCard(category);
      });
      return {
        category,
        container,
        glow,
        plate,
        sprite,
        titleText,
        subText,
        keyBadge,
        x: 0,
        y: 0,
        w: 200,
        h: 170
      };
    }
    layoutScene(width, height) {
      const isPortrait = height > width;
      const isCompactLandscape = height < 460;
      const bgScale = Math.max(width / 2048, height / 1024);
      this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);
      const topSafe = isCompactLandscape ? 48 : isPortrait ? 78 : 66;
      const bottomSafe = isCompactLandscape ? 24 : 38;
      const usableH = Math.max(240, height - topSafe - bottomSafe);
      this.beltH = import_phaser.default.Math.Clamp(Math.round(usableH * (isPortrait ? 0.25 : 0.28)), 108, 174);
      this.beltY = Math.round(topSafe + usableH * (isPortrait ? 0.34 : 0.33));
      this.beltLeft = Math.max(12, Math.round(width * 0.03));
      this.beltRight = width - this.beltLeft;
      const beltW = this.beltRight - this.beltLeft;
      this.conveyorBelt.setPosition(width / 2, this.beltY);
      this.conveyorBelt.setSize(beltW, this.beltH);
      const tileScale = this.beltH / 1024;
      this.conveyorBelt.setTileScale(tileScale, tileScale);
      this.conveyorShadow.clear();
      this.conveyorShadow.fillStyle(2496013, 0.38);
      this.conveyorShadow.fillRoundedRect(
        this.beltLeft - 6,
        this.beltY - this.beltH / 2 + 8,
        beltW + 12,
        this.beltH + 4,
        14
      );
      this.conveyorRails.clear();
      this.conveyorRails.lineStyle(4, 3876894, 0.95);
      this.conveyorRails.strokeRoundedRect(
        this.beltLeft,
        this.beltY - this.beltH / 2,
        beltW,
        this.beltH,
        10
      );
      this.conveyorRails.fillStyle(14263361, 1);
      this.conveyorRails.fillRoundedRect(this.beltLeft - 8, this.beltY - this.beltH / 2 - 4, 14, this.beltH + 8, 6);
      this.conveyorRails.fillRoundedRect(this.beltRight - 6, this.beltY - this.beltH / 2 - 4, 14, this.beltH + 8, 6);
      this.conveyorRails.lineStyle(2, 3876894, 1);
      this.conveyorRails.strokeRoundedRect(this.beltLeft - 8, this.beltY - this.beltH / 2 - 4, 14, this.beltH + 8, 6);
      this.conveyorRails.strokeRoundedRect(this.beltRight - 6, this.beltY - this.beltH / 2 - 4, 14, this.beltH + 8, 6);
      this.cardH = Math.round(this.beltH * (isCompactLandscape ? 0.86 : 0.8));
      this.cardW = import_phaser.default.Math.Clamp(
        Math.round(this.cardH * (isCompactLandscape ? 2.15 : isPortrait ? 1.55 : 1.74)),
        176,
        246
      );
      for (const card of this.activeCards) {
        card.beltY = this.beltY;
        if (!card.isDragging) {
          card.container.y = this.beltY;
        }
      }
      const gateAreaTop = this.beltY + this.beltH / 2 + (isCompactLandscape ? 10 : 20);
      const gateAreaBottom = height - bottomSafe - 6;
      const gateAreaH = Math.max(115, gateAreaBottom - gateAreaTop);
      const gateCenterY = Math.round(gateAreaTop + gateAreaH * 0.5);
      const sidePad = Math.max(12, Math.round(width * 0.04));
      const gap = isPortrait ? 10 : 22;
      const gateW = Math.min(265, Math.floor((width - sidePad * 2 - gap * 2) / 3));
      const gateH = import_phaser.default.Math.Clamp(Math.round(gateAreaH * 0.92), 116, 210);
      const totalGatesW = gateW * 3 + gap * 2;
      const startX = Math.round((width - totalGatesW) / 2 + gateW / 2);
      const isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches;
      CATEGORIES.forEach((cat, idx) => {
        const g = this.gates[cat];
        const meta = GATE_META[cat];
        g.x = startX + idx * (gateW + gap);
        g.y = gateCenterY;
        g.w = gateW;
        g.h = gateH;
        g.container.setPosition(g.x, g.y);
        if (g.container.input?.hitArea) {
          g.container.input.hitArea.setTo(-gateW / 2, -gateH / 2, gateW, gateH);
        }
        g.plate.clear();
        g.plate.fillStyle(2956050, 0.32);
        g.plate.fillRoundedRect(-gateW / 2 + 4, -gateH / 2 + 6, gateW, gateH, 16);
        g.plate.fillStyle(16182487, 0.92);
        g.plate.fillRoundedRect(-gateW / 2, -gateH / 2, gateW, gateH, 16);
        g.plate.lineStyle(3, meta.color, 1);
        g.plate.strokeRoundedRect(-gateW / 2, -gateH / 2, gateW, gateH, 16);
        const bannerH = isCompactLandscape ? 38 : isPortrait ? 44 : 48;
        g.plate.fillStyle(meta.color, 0.96);
        g.plate.fillRoundedRect(-gateW / 2 + 4, gateH / 2 - bannerH - 4, gateW - 8, bannerH, 11);
        const maxSpriteH = gateH - bannerH - 18;
        const maxSpriteW = gateW - 22;
        const tex = this.textures.get(meta.spriteKey).getSourceImage();
        const srcW = tex?.width || 256;
        const srcH = tex?.height || 256;
        const visualBoost = cat === "taboos" ? 1.24 : 1.04;
        const scale = Math.min(maxSpriteW / srcW, maxSpriteH / srcH) * visualBoost;
        g.sprite.setScale(scale);
        g.sprite.setPosition(0, -bannerH / 2 - 2);
        const titleSize = isPortrait ? gateW < 120 ? 13 : 15 : isCompactLandscape ? 14 : 18;
        const subSize = isPortrait ? 10 : isCompactLandscape ? 10 : 12;
        g.titleText.setFontSize(titleSize).setPosition(0, gateH / 2 - bannerH + (isCompactLandscape ? 10 : 13));
        g.subText.setFontSize(subSize).setPosition(0, gateH / 2 - (isCompactLandscape ? 12 : 14));
        g.keyBadge.setPosition(gateW / 2 - 18, -gateH / 2 + 16).setVisible(!isCoarsePointer && gateW >= 130);
      });
      this.updateTutorialVisuals();
    }
    startExpedition() {
      audio.unlockAndStartBgm();
      audio.playSfx("dialogue");
      this.screen = "playing";
      this.score = 0;
      this.badges = 0;
      this.wave = 1;
      this.sortedInWave = 0;
      this.rewindsUsed = 0;
      this.stamps = [];
      this.unlockedConcepts = ["welcome"];
      this.tutorialStep = 0;
      this.clearActiveCards();
      this.loadWaveQueue(1);
      this.showConcept("welcome");
    }
    restartExpedition() {
      this.startExpedition();
    }
    loadWaveQueue(waveNum) {
      this.wave = waveNum;
      this.sortedInWave = 0;
      this.waveQueue = CUSTOM_CARDS.filter((c) => c.wave === waveNum);
      this.spawnTimer = 0.25;
    }
    showConcept(conceptId) {
      const concept = CONCEPTS[conceptId];
      if (!concept) return;
      if (!this.unlockedConcepts.includes(conceptId)) {
        this.unlockedConcepts.push(conceptId);
      }
      this.activeModal = "concept";
      audio.playSfx("dialogue");
      gameEvents.emit("modal:concept", concept);
      this.emitHud();
    }
    handleDismissConcept() {
      if (this.activeModal !== "concept") return;
      this.activeModal = "none";
      audio.playSfx("pickup");
      if (this.pendingScenarioId) {
        const scenario = TRAVELER_SCENARIOS.find((s) => s.id === this.pendingScenarioId);
        this.pendingScenarioId = null;
        if (scenario) {
          this.activeModal = "scenario";
          audio.playSfx("dialogue");
          gameEvents.emit("modal:scenario", scenario);
          this.emitHud();
          return;
        }
      }
      if (this.activeCards.length === 0 && this.waveQueue.length > 0) {
        this.spawnNextCard();
      }
      this.emitHud();
    }
    handleDismissRewind() {
      if (this.activeModal !== "rewind") return;
      this.activeModal = "none";
      audio.playSfx("pickup");
      this.emitHud();
    }
    handleToggleJournal(open) {
      if (open && this.activeModal === "none") {
        this.activeModal = "journal";
        audio.playSfx("pickup");
        this.emitHud();
      } else if (!open && this.activeModal === "journal") {
        this.activeModal = "none";
        audio.playSfx("pickup");
        this.emitHud();
      }
    }
    handleScenarioComplete(_scenarioId, stampTitle) {
      if (!this.stamps.includes(stampTitle)) {
        this.stamps.push(stampTitle);
      }
      this.score += 250;
      this.badges += 1;
      this.activeModal = "none";
      audio.playSfx("stamp");
      this.spawnCelebrationBurst(this.scale.width / 2, this.scale.height / 2, "passport_stamp");
      this.onMilestoneSave?.(this.getSnapshot());
      if (this.wave < TOTAL_WAVES) {
        const nextWave = this.wave + 1;
        this.loadWaveQueue(nextWave);
        const conceptId = this.pendingConceptAfterScenario;
        this.pendingConceptAfterScenario = null;
        if (conceptId) {
          this.showConcept(conceptId);
        } else {
          this.emitHud();
        }
      } else {
        this.screen = "gameover";
        this.activeModal = "victory";
        audio.playSfx("victory");
        const snap = this.getSnapshot();
        this.onMilestoneSave?.(snap);
        gameEvents.emit("modal:victory", snap);
        this.emitHud();
      }
    }
    clearActiveCards() {
      for (const c of this.activeCards) {
        c.container.destroy();
      }
      this.activeCards = [];
      this.selectedCardId = null;
    }
    spawnNextCard() {
      const data = this.waveQueue.shift();
      if (!data) return;
      const w = this.cardW;
      const h = this.cardH;
      const startX = this.beltLeft + w * 0.45;
      const startY = this.beltY;
      const container = this.add.container(startX, startY).setDepth(20);
      const selectRing = this.add.graphics();
      const bg = this.add.graphics();
      bg.fillStyle(2824720, 0.28);
      bg.fillRoundedRect(-w / 2 + 3, -h / 2 + 5, w, h, 14);
      bg.fillStyle(16775920, 1);
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
      bg.lineStyle(3, 3876894, 1);
      bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
      bg.lineStyle(1.5, 14263361, 0.65);
      bg.strokeRoundedRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 10);
      const iconSize = Math.min(72, Math.round(h * 0.62));
      const iconX = -w / 2 + iconSize * 0.56 + 10;
      const icon = this.add.image(iconX, 0, data.icon).setDisplaySize(iconSize, iconSize);
      const textLeft = iconX + iconSize * 0.5 + 10;
      const textWrapW = Math.max(82, w / 2 - textLeft - 10);
      const regionText = this.add.text(textLeft, -h / 2 + (h < 105 ? 10 : 14), data.region.toUpperCase(), {
        fontFamily: "VarelaBody, sans-serif",
        fontSize: h < 105 ? "10px" : "11px",
        color: "#1e6f73",
        fontStyle: "bold"
      }).setOrigin(0, 0);
      const titleText = this.add.text(textLeft, -h / 2 + (h < 105 ? 24 : 30), data.title, {
        fontFamily: "SpectralDisplay, Georgia, serif",
        fontSize: h < 105 ? "13px" : "15.5px",
        color: "#3b281e",
        wordWrap: { width: textWrapW }
      }).setOrigin(0, 0);
      const descY = Math.min(h / 2 - (h < 105 ? 28 : 34), titleText.y + titleText.height + 5);
      const descText = this.add.text(textLeft, descY, data.shortDesc, {
        fontFamily: "VarelaBody, sans-serif",
        fontSize: h < 105 ? "10px" : "11.5px",
        color: "#6b4d3b",
        wordWrap: { width: textWrapW }
      }).setOrigin(0, 0);
      container.add([selectRing, bg, icon, regionText, titleText, descText]);
      container.setSize(w, h);
      container.setInteractive({ draggable: true, useHandCursor: true });
      container.on("pointerdown", () => {
        if (this.screen !== "playing" || this.activeModal !== "none") return;
        audio.unlockAndStartBgm();
        this.selectedCardId = data.id;
        this.refreshSelectionRings();
      });
      const card = {
        data,
        container,
        bg,
        selectRing,
        icon,
        regionText,
        titleText,
        descText,
        width: w,
        height: h,
        isDragging: false,
        isRewinding: false,
        beltX: startX,
        beltY: startY
      };
      this.activeCards.push(card);
      if (!this.selectedCardId) {
        this.selectedCardId = data.id;
      }
      container.setScale(0.75);
      this.tweens.add({ targets: container, scale: 1, duration: 220, ease: "Back.easeOut" });
      this.refreshSelectionRings();
      this.updateTutorialVisuals();
    }
    refreshSelectionRings() {
      for (const card of this.activeCards) {
        card.selectRing.clear();
        if (card.data.id === this.selectedCardId) {
          card.selectRing.lineStyle(4, 14263361, 0.95);
          card.selectRing.strokeRoundedRect(
            -card.width / 2 - 5,
            -card.height / 2 - 5,
            card.width + 10,
            card.height + 10,
            17
          );
        }
      }
    }
    findGateAt(x, y) {
      for (const cat of CATEGORIES) {
        const g = this.gates[cat];
        if (x >= g.x - g.w / 2 - 14 && x <= g.x + g.w / 2 + 14 && y >= g.y - g.h / 2 - 14 && y <= g.y + g.h / 2 + 14) {
          return g;
        }
      }
      return null;
    }
    highlightHoveredGate(x, y) {
      const hovered = this.findGateAt(x, y);
      for (const cat of CATEGORIES) {
        const g = this.gates[cat];
        g.glow.clear();
        if (hovered && hovered.category === cat) {
          g.glow.lineStyle(6, 14263361, 0.95);
          g.glow.strokeRoundedRect(-g.w / 2 - 6, -g.h / 2 - 6, g.w + 12, g.h + 12, 20);
          g.container.setScale(1.04);
        } else {
          g.container.setScale(1);
        }
      }
    }
    clearGateHighlights() {
      for (const cat of CATEGORIES) {
        const g = this.gates[cat];
        g.glow.clear();
        g.container.setScale(1);
      }
    }
    sortActiveCard(category) {
      if (this.screen !== "playing" || this.activeModal !== "none") return false;
      if (this.activeCards.length === 0) return false;
      let card = this.activeCards.find((c) => c.data.id === this.selectedCardId && !c.isRewinding);
      if (!card) {
        const eligible = this.activeCards.filter((c) => !c.isRewinding);
        if (eligible.length === 0) return false;
        eligible.sort((a, b) => b.beltX - a.beltX);
        card = eligible[0];
      }
      const gate = this.gates[category];
      card.isDragging = false;
      card.container.setDepth(40);
      this.tweens.add({
        targets: card.container,
        x: gate.x,
        y: gate.y - 12,
        scale: 0.85,
        duration: 160,
        ease: "Quad.easeInOut",
        onComplete: () => {
          this.evaluateSort(card, category);
        }
      });
      return true;
    }
    evaluateSort(card, chosenGate) {
      if (!this.activeCards.includes(card)) return;
      const gate = this.gates[chosenGate];
      if (card.data.category === chosenGate) {
        audio.playSfx("correct");
        audio.playSfx("badge_spin", { volume: 0.6 });
        this.score += 100;
        this.badges += 1;
        this.sortedInWave += 1;
        if (card.data.isTutorial) {
          this.tutorialStep += 1;
        }
        this.activeCards = this.activeCards.filter((c) => c !== card);
        card.container.destroy();
        if (this.selectedCardId === card.data.id) {
          this.selectedCardId = this.activeCards[0]?.data.id ?? null;
          this.refreshSelectionRings();
        }
        this.tweens.add({
          targets: gate.container,
          scale: 1.09,
          duration: 110,
          yoyo: true,
          ease: "Quad.easeOut"
        });
        this.spawnCelebrationBurst(gate.x, gate.y - 26, "compass_badge");
        this.spawnFloatingText(gate.x, gate.y - 54, "+100 \u2022 Compass Badge!", "#fffaf0", GATE_META[chosenGate].hex);
        this.updateTutorialVisuals();
        this.checkWaveComplete();
        this.emitHud();
      } else {
        this.triggerGentleRewind(card, chosenGate);
      }
    }
    triggerGentleRewind(card, chosenGate) {
      if (card.isRewinding) return;
      card.isRewinding = true;
      this.rewindsUsed += 1;
      this.beltRewindTimer = 0.55;
      audio.playSfx("rewind");
      const safeX = this.beltLeft + card.width * 0.55;
      card.beltX = safeX;
      card.beltY = this.beltY;
      card.container.setDepth(20);
      this.tweens.add({
        targets: card.container,
        x: safeX,
        y: this.beltY,
        scale: 1,
        duration: 420,
        ease: "Cubic.easeOut",
        onComplete: () => {
          card.isRewinding = false;
        }
      });
      this.selectedCardId = card.data.id;
      this.refreshSelectionRings();
      this.activeModal = "rewind";
      gameEvents.emit("modal:rewind", { card: card.data, chosenGate });
      this.emitHud();
    }
    checkWaveComplete() {
      if (this.waveQueue.length > 0 || this.activeCards.length > 0) {
        if (this.activeCards.length === 0 && this.waveQueue.length > 0) {
          this.spawnTimer = 0.25;
        }
        return;
      }
      const scenario = TRAVELER_SCENARIOS.find((s) => s.afterWave === this.wave);
      if (!scenario) return;
      if (this.wave === 1) {
        this.pendingScenarioId = scenario.id;
        this.pendingConceptAfterScenario = "sanctions";
        this.showConcept("relativism");
      } else if (this.wave === 2) {
        this.pendingConceptAfterScenario = "socialization";
        this.activeModal = "scenario";
        audio.playSfx("dialogue");
        gameEvents.emit("modal:scenario", scenario);
        this.emitHud();
      } else {
        this.pendingConceptAfterScenario = null;
        this.activeModal = "scenario";
        audio.playSfx("dialogue");
        gameEvents.emit("modal:scenario", scenario);
        this.emitHud();
      }
    }
    spawnCelebrationBurst(x, y, textureKey) {
      const glowRing = this.add.circle(x, y, 42, 16241268, 0.55).setDepth(48);
      this.tweens.add({
        targets: glowRing,
        scale: 2.1,
        alpha: 0,
        duration: 680,
        ease: "Cubic.easeOut",
        onComplete: () => glowRing.destroy()
      });
      const badge = this.add.image(x, y, textureKey).setDisplaySize(78, 78).setDepth(50).setScale(0.25);
      this.tweens.add({
        targets: badge,
        scale: 0.44,
        angle: 360,
        y: y - 34,
        duration: 620,
        ease: "Back.easeOut",
        onComplete: () => {
          this.tweens.add({
            targets: badge,
            alpha: 0,
            y: y - 62,
            duration: 360,
            onComplete: () => badge.destroy()
          });
        }
      });
      const colors = [14263361, 1994611, 13130290, 16775920];
      for (let i = 0; i < 12; i++) {
        const ang = Math.PI * 2 * i / 12;
        const dist = import_phaser.default.Math.Between(36, 78);
        const dot = this.add.circle(x, y, import_phaser.default.Math.Between(3, 6), colors[i % colors.length], 1).setDepth(49);
        this.tweens.add({
          targets: dot,
          x: x + Math.cos(ang) * dist,
          y: y + Math.sin(ang) * dist - 14,
          alpha: 0,
          scale: 0.2,
          duration: 560,
          ease: "Quad.easeOut",
          onComplete: () => dot.destroy()
        });
      }
    }
    spawnFloatingText(x, y, label, color, bgColor) {
      const txt = this.add.text(x, y, label, {
        fontFamily: "VarelaBody, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color,
        backgroundColor: bgColor,
        padding: { left: 10, right: 10, top: 4, bottom: 4 }
      }).setOrigin(0.5).setDepth(55);
      this.tweens.add({
        targets: txt,
        y: y - 42,
        alpha: 0,
        duration: 950,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    updateTutorialVisuals() {
      this.tutorialGuideGfx.clear();
      this.tutorialBannerBg.clear();
      const tutCard = this.activeCards.find((c) => c.data.isTutorial);
      if (!tutCard || this.screen !== "playing" || this.activeModal !== "none") {
        this.tutorialBannerText.setVisible(false);
        return;
      }
      const hint = tutCard.data.tutorialHint ?? "";
      const w = this.scale.width;
      const isCompact = this.scale.height < 460;
      const bannerW = Math.min(680, w - 28);
      const bannerY = Math.max(isCompact ? 54 : 74, this.beltY - this.beltH / 2 - (isCompact ? 20 : 28));
      this.tutorialBannerText.setFontSize(isCompact ? "12px" : "14px").setWordWrapWidth(bannerW - 26).setText(hint).setPosition(w / 2, bannerY).setVisible(true);
      const bH = Math.max(30, this.tutorialBannerText.height + 12);
      this.tutorialBannerBg.fillStyle(2825493, 0.9);
      this.tutorialBannerBg.fillRoundedRect(w / 2 - bannerW / 2, bannerY - bH / 2, bannerW, bH, 12);
      this.tutorialBannerBg.lineStyle(2, 14263361, 0.95);
      this.tutorialBannerBg.strokeRoundedRect(w / 2 - bannerW / 2, bannerY - bH / 2, bannerW, bH, 12);
      const targetGate = this.gates[tutCard.data.category];
      const pulse = 0.65 + 0.35 * Math.sin(this.time.now * 6e-3);
      this.tutorialGuideGfx.lineStyle(5, 15909198, pulse);
      this.tutorialGuideGfx.strokeRoundedRect(
        targetGate.x - targetGate.w / 2 - 7,
        targetGate.y - targetGate.h / 2 - 7,
        targetGate.w + 14,
        targetGate.h + 14,
        20
      );
      this.tutorialGuideGfx.lineStyle(3, 15909198, 0.72 * pulse);
      this.tutorialGuideGfx.beginPath();
      this.tutorialGuideGfx.moveTo(tutCard.container.x, tutCard.container.y + tutCard.height / 2);
      this.tutorialGuideGfx.lineTo(targetGate.x, targetGate.y - targetGate.h / 2 - 8);
      this.tutorialGuideGfx.strokePath();
    }
    stepSimulation(dtSec) {
      if (this.isPaused) return;
      if (this.screen === "title") {
        this.conveyorBelt.tilePositionX -= 28 * dtSec;
        return;
      }
      if (this.screen !== "playing") return;
      if (this.beltRewindTimer > 0) {
        this.beltRewindTimer = Math.max(0, this.beltRewindTimer - dtSec);
        this.conveyorBelt.tilePositionX += 110 * dtSec;
      }
      if (this.activeModal !== "none") return;
      const hasTutorialCard = this.activeCards.some((c) => c.data.isTutorial);
      const centerStopX = this.scale.width * 0.5;
      const baseSpeed = this.wave === 1 ? 48 : this.wave === 2 ? 62 : 76;
      let anyMoving = false;
      for (const card of this.activeCards) {
        if (card.isDragging || card.isRewinding) continue;
        if (card.data.isTutorial && card.beltX >= centerStopX) {
          continue;
        }
        card.beltX += baseSpeed * dtSec;
        card.container.x = card.beltX;
        card.container.y = card.beltY;
        anyMoving = true;
        if (card.beltX + card.width * 0.42 >= this.beltRight) {
          this.triggerGentleRewind(card, "missed");
          return;
        }
      }
      if (anyMoving) {
        this.conveyorBelt.tilePositionX -= baseSpeed * dtSec;
        this.tickTimer += dtSec;
        if (this.tickTimer >= 1.15) {
          this.tickTimer = 0;
          audio.playSfx("tick", { volume: 0.25 });
        }
      }
      if (this.waveQueue.length > 0 && !hasTutorialCard) {
        const maxConcurrent = this.wave === 1 ? 1 : 2;
        if (this.activeCards.length < maxConcurrent) {
          const leftmost = this.activeCards.reduce(
            (minX, c) => Math.min(minX, c.beltX),
            Number.POSITIVE_INFINITY
          );
          const minGap = this.cardW + 76;
          if (this.activeCards.length === 0 || leftmost - this.beltLeft > minGap) {
            this.spawnTimer -= dtSec;
            if (this.spawnTimer <= 0) {
              this.spawnNextCard();
              this.spawnTimer = this.wave === 2 ? 2.4 : 1.9;
            }
          }
        }
      }
      if (hasTutorialCard) {
        this.updateTutorialVisuals();
      }
    }
    update(_time, delta) {
      const dtSec = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dtSec);
    }
    getSnapshot() {
      const totalInWave = CUSTOM_CARDS.filter((c) => c.wave === this.wave).length;
      return {
        screen: this.screen,
        score: this.score,
        badges: this.badges,
        wave: this.wave,
        totalWaves: TOTAL_WAVES,
        sortedInWave: this.sortedInWave,
        totalInWave,
        stamps: [...this.stamps],
        rewindsUsed: this.rewindsUsed,
        unlockedConcepts: [...this.unlockedConcepts],
        isPaused: this.isPaused,
        activeModal: this.activeModal,
        tutorialStep: this.tutorialStep
      };
    }
    getActiveCardId() {
      return this.activeCards[0]?.data.id ?? null;
    }
    getSelectedCardId() {
      return this.selectedCardId;
    }
    setPaused(paused) {
      this.isPaused = paused;
      this.emitHud();
    }
    advanceActiveModal() {
      if (this.activeModal === "concept") this.handleDismissConcept();
      else if (this.activeModal === "rewind") this.handleDismissRewind();
      else if (this.activeModal === "journal") this.handleToggleJournal(false);
    }
    emitHud() {
      gameEvents.emit("hud:update", this.getSnapshot());
    }
  };

  // src/ui/overlay.ts
  var OverlayUI = class {
    root;
    titleEl;
    hudBarEl;
    hintEl;
    modalBackdropEl;
    modalCardEl;
    scoreValEl;
    badgeValEl;
    waveValEl;
    stampValEl;
    muteBtnEl;
    latestHud = null;
    saveData;
    constructor(root, saveData) {
      this.root = root;
      this.saveData = saveData;
      this.buildBaseDom();
      this.bindEvents();
    }
    buildBaseDom() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const hintText = isCoarse ? "Drag a custom card into a gate, or tap a card and tap a gate!" : "Drag cards into gates, click a gate, or press 1 (Folkways) \u2022 2 (Mores) \u2022 3 (Taboos)";
      this.root.innerHTML = `
      <div class="hud-bar hidden" id="hud-bar">
        <div class="hud-group">
          <div class="hud-pill" title="Score">
            <span class="label">Score</span>
            <span id="hud-score">0</span>
          </div>
          <div class="hud-pill" title="Compass Badges">
            <img src="assets/sprites/compass_badge.png" alt="Badge">
            <span id="hud-badges">0</span>
          </div>
          <div class="hud-pill" title="Wave Progress">
            <span class="label">Wave</span>
            <span id="hud-wave">1/3 (0/6)</span>
          </div>
          <div class="hud-pill" title="Passport Stamps">
            <img src="assets/sprites/passport_stamp.png" alt="Passport">
            <span id="hud-stamps">0/3</span>
          </div>
        </div>
        <div class="hud-group">
          <button class="hud-btn accent" id="btn-journal" type="button">Field Journal</button>
          <button class="hud-btn" id="btn-mute" type="button" aria-label="Toggle Audio">Sound On</button>
        </div>
      </div>

      <div class="control-hint hidden" id="control-hint">${hintText}</div>

      <div class="title-screen" id="title-screen">
        <div class="title-panel">
          <img class="title-emblem" src="assets/sprites/compass_badge.png" alt="Cultural Norms Compass Emblem">
          <h1 class="title-heading">Cultural Norms Compass</h1>
          <p class="title-subtitle">
            Step into a field sociologist's studio! Sort global customs by norm strength and guide travelers with Cultural Relativism.
          </p>
          <div class="norm-pills">
            <span class="norm-pill folkway">Folkways \u2022 Polite Habits</span>
            <span class="norm-pill more">Mores \u2022 Moral Codes</span>
            <span class="norm-pill taboo">Taboos \u2022 Strictly Forbidden</span>
          </div>
          <button class="primary-btn" id="btn-start" type="button">Begin Expedition</button>
          <div class="saved-badge-note" id="saved-note"></div>
        </div>
      </div>

      <div class="modal-backdrop hidden" id="modal-backdrop">
        <div class="parchment-card" id="modal-card"></div>
      </div>
    `;
      this.titleEl = this.root.querySelector("#title-screen");
      this.hudBarEl = this.root.querySelector("#hud-bar");
      this.hintEl = this.root.querySelector("#control-hint");
      this.modalBackdropEl = this.root.querySelector("#modal-backdrop");
      this.modalCardEl = this.root.querySelector("#modal-card");
      this.scoreValEl = this.root.querySelector("#hud-score");
      this.badgeValEl = this.root.querySelector("#hud-badges");
      this.waveValEl = this.root.querySelector("#hud-wave");
      this.stampValEl = this.root.querySelector("#hud-stamps");
      this.muteBtnEl = this.root.querySelector("#btn-mute");
      this.updateSavedNote();
      const startBtn = this.root.querySelector("#btn-start");
      startBtn.addEventListener("click", () => {
        gameEvents.emit("ui:start");
      });
      const journalBtn = this.root.querySelector("#btn-journal");
      journalBtn.addEventListener("click", () => {
        if (this.latestHud?.activeModal === "journal") {
          gameEvents.emit("ui:toggle-journal", false);
        } else {
          gameEvents.emit("ui:toggle-journal", true);
        }
      });
      this.muteBtnEl.addEventListener("click", () => {
        audio.toggleMute();
      });
      this.updateMuteLabel(audio.isMuted());
    }
    updateSavedNote() {
      const noteEl = this.root.querySelector("#saved-note");
      if (!noteEl) return;
      if (this.saveData.highScore > 0 || this.saveData.unlockedStamps.length > 0) {
        noteEl.textContent = `Best Score: ${this.saveData.highScore} \u2022 Passport Stamps Earned: ${this.saveData.unlockedStamps.length}/3`;
      } else {
        noteEl.textContent = "Guided by Dr. Arun \u2022 K-12 Sociology Adventure";
      }
    }
    updateMuteLabel(muted) {
      this.muteBtnEl.textContent = muted ? "Muted" : "Sound On";
    }
    bindEvents() {
      gameEvents.on("hud:update", (snap) => {
        this.latestHud = snap;
        this.scoreValEl.textContent = String(snap.score);
        this.badgeValEl.textContent = String(snap.badges);
        this.waveValEl.textContent = `${snap.wave}/${snap.totalWaves} (${snap.sortedInWave}/${snap.totalInWave})`;
        this.stampValEl.textContent = `${snap.stamps.length}/3`;
        const onTitle = snap.screen === "title";
        this.titleEl.classList.toggle("hidden", !onTitle);
        this.hudBarEl.classList.toggle("hidden", onTitle);
        this.hintEl.classList.toggle("hidden", onTitle || snap.activeModal !== "none");
        if (snap.activeModal === "journal") {
          this.renderJournalModal(snap);
        } else if (snap.activeModal === "none") {
          this.modalBackdropEl.classList.add("hidden");
        }
      });
      gameEvents.on("modal:concept", (concept) => this.renderConceptModal(concept));
      gameEvents.on("modal:rewind", (notice) => this.renderRewindModal(notice));
      gameEvents.on("modal:scenario", (scenario) => this.renderScenarioModal(scenario));
      gameEvents.on("modal:victory", (snap) => this.renderVictoryModal(snap));
      gameEvents.on("audio:mute-changed", (muted) => this.updateMuteLabel(muted));
    }
    renderConceptModal(concept) {
      const vocabHtml = concept.vocab.map(
        (v) => `
        <div class="vocab-item ${v.tone}">
          <strong>${v.term}:</strong> ${v.definition}
        </div>
      `
      ).join("");
      this.modalCardEl.innerHTML = `
      <div class="mentor-header">
        <img class="mentor-avatar" src="assets/sprites/mentor_portrait.png" alt="Dr. Arun">
        <div>
          <div class="modal-kicker">${concept.kicker}</div>
          <h2 class="modal-title">${concept.title}</h2>
        </div>
      </div>
      <p class="modal-body">${concept.body}</p>
      <div class="vocab-list">${vocabHtml}</div>
      <div class="modal-actions">
        <button class="primary-btn" id="btn-concept-ok" type="button">${concept.ctaLabel}</button>
      </div>
    `;
      this.modalBackdropEl.classList.remove("hidden");
      this.modalCardEl.querySelector("#btn-concept-ok")?.addEventListener("click", () => {
        gameEvents.emit("ui:dismiss-concept");
      });
    }
    renderRewindModal(notice) {
      const trueMeta = GATE_META[notice.card.category];
      const reasonIntro = notice.chosenGate === "missed" ? `<strong>${notice.card.title}</strong> reached the end of the conveyor belt! Let's rewind it gently and look closer.` : `Good try! You sorted <strong>${notice.card.title}</strong> into <strong>${GATE_META[notice.chosenGate].title}</strong>, but it actually belongs in <strong>${trueMeta.title}</strong>.`;
      this.modalCardEl.innerHTML = `
      <div class="mentor-header">
        <img class="mentor-avatar" src="assets/sprites/mentor_portrait.png" alt="Dr. Arun">
        <div>
          <div class="modal-kicker">Gentle Rewind Compass \u2022 Learn & Retry</div>
          <h2 class="modal-title">${notice.card.title} (${notice.card.region})</h2>
        </div>
      </div>
      <p class="modal-body">${reasonIntro}</p>
      <div class="vocab-list">
        <div class="vocab-item ${notice.card.category === "folkways" ? "folkway" : notice.card.category === "mores" ? "more" : "taboo"}">
          <strong>Why ${trueMeta.title}?</strong> ${notice.card.explanation}
        </div>
        <div class="vocab-item relativism">
          <strong>Social Sanction:</strong> ${notice.card.sanctionNote}
        </div>
      </div>
      <div class="modal-actions">
        <button class="primary-btn" id="btn-rewind-retry" type="button">Rewind & Try Again</button>
      </div>
    `;
      this.modalBackdropEl.classList.remove("hidden");
      this.modalCardEl.querySelector("#btn-rewind-retry")?.addEventListener("click", () => {
        gameEvents.emit("ui:dismiss-rewind");
      });
    }
    renderScenarioModal(scenario) {
      this.modalCardEl.innerHTML = `
      <div class="mentor-header">
        <img class="mentor-avatar" src="assets/sprites/mentor_portrait.png" alt="Dr. Arun">
        <div>
          <div class="modal-kicker">Traveler Dispatch \u2022 ${scenario.location}</div>
          <h2 class="modal-title">${scenario.travelerRole}</h2>
        </div>
      </div>
      <div class="scenario-box">${scenario.situation}</div>
      <div class="choice-grid" id="scenario-choices">
        ${scenario.choices.map(
        (c) => `
          <button class="choice-btn" data-choice-id="${c.id}" type="button">${c.label}</button>
        `
      ).join("")}
      </div>
      <div id="scenario-feedback"></div>
    `;
      this.modalBackdropEl.classList.remove("hidden");
      const feedbackEl = this.modalCardEl.querySelector("#scenario-feedback");
      const choiceBtns = this.modalCardEl.querySelectorAll(".choice-btn");
      choiceBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const choiceId = btn.dataset.choiceId;
          const choice = scenario.choices.find((c) => c.id === choiceId);
          if (!choice) return;
          if (choice.isRelativism) {
            audio.playSfx("badge_spin");
            choiceBtns.forEach((b) => b.disabled = true);
            feedbackEl.innerHTML = `
            <div class="feedback-banner success">
              <strong>Cultural Relativism Achieved!</strong> ${choice.feedback}
              <div class="stamp-celebration">
                <img src="assets/sprites/passport_stamp.png" alt="Passport Stamp">
                <div>
                  <strong>Passport Milestone Stamped!</strong><br>
                  <span>${scenario.stampTitle} (+250 pts & Compass Badge)</span>
                </div>
              </div>
            </div>
            <div class="modal-actions">
              <button class="primary-btn" id="btn-scenario-next" type="button">Continue Expedition</button>
            </div>
          `;
            feedbackEl.querySelector("#btn-scenario-next")?.addEventListener("click", () => {
              gameEvents.emit("ui:scenario-complete", scenario.id, scenario.stampTitle);
            });
          } else {
            audio.playSfx("rewind");
            feedbackEl.innerHTML = `
            <div class="feedback-banner rewind">
              <strong>Ethnocentrism Detected \u2014 Gentle Rewind:</strong> ${choice.feedback}
            </div>
          `;
          }
        });
      });
    }
    renderJournalModal(snap) {
      const unlockedTerms = snap.unlockedConcepts.map((id) => CONCEPTS[id]).filter(Boolean).flatMap((c) => c.vocab);
      const stampsHtml = TRAVELER_SCENARIOS.map((s) => {
        const earned = snap.stamps.includes(s.stampTitle);
        return `
        <div class="stamp-card ${earned ? "" : "locked"}">
          <img src="assets/sprites/passport_stamp.png" alt="${s.stampTitle}">
          <strong>${s.stampTitle}</strong><br>
          <span>${earned ? s.location : "Locked"}</span>
        </div>
      `;
      }).join("");
      this.modalCardEl.innerHTML = `
      <div class="mentor-header">
        <img class="mentor-avatar" src="assets/sprites/compass_badge.png" alt="Field Journal">
        <div>
          <div class="modal-kicker">Sociologist's Field Notebook</div>
          <h2 class="modal-title">Glossary & Passport Milestones</h2>
        </div>
      </div>
      <div class="stamps-row">${stampsHtml}</div>
      <div class="vocab-list">
        ${unlockedTerms.map(
        (v) => `
          <div class="vocab-item ${v.tone}">
            <strong>${v.term}:</strong> ${v.definition}
          </div>
        `
      ).join("")}
      </div>
      <div class="modal-actions">
        <button class="primary-btn" id="btn-journal-close" type="button">Back to Sorting Desk</button>
      </div>
    `;
      this.modalBackdropEl.classList.remove("hidden");
      this.modalCardEl.querySelector("#btn-journal-close")?.addEventListener("click", () => {
        gameEvents.emit("ui:toggle-journal", false);
      });
    }
    renderVictoryModal(snap) {
      const stampsHtml = TRAVELER_SCENARIOS.map(
        (s) => `
      <div class="stamp-card">
        <img src="assets/sprites/passport_stamp.png" alt="${s.stampTitle}">
        <strong>${s.stampTitle}</strong><br>
        <span>${s.location}</span>
      </div>
    `
      ).join("");
      this.modalCardEl.innerHTML = `
      <div class="mentor-header">
        <img class="mentor-avatar" src="assets/sprites/mentor_portrait.png" alt="Dr. Arun">
        <div>
          <div class="modal-kicker">Expedition Complete \u2022 Master Sociologist</div>
          <h2 class="modal-title">Global Passport Complete!</h2>
        </div>
      </div>
      <p class="modal-body">
        Bravo! You decoded Folkways, Mores, Taboos, and Social Sanctions across every wave\u2014and guided travelers with genuine Cultural Relativism.
      </p>
      <div class="stamps-row">${stampsHtml}</div>
      <div class="vocab-list">
        <div class="vocab-item relativism">
          <strong>Final Score:</strong> ${snap.score} points \u2022 <strong>Compass Badges:</strong> ${snap.badges} \u2022 <strong>Gentle Rewinds Used:</strong> ${snap.rewindsUsed}
        </div>
      </div>
      <div class="modal-actions">
        <button class="secondary-btn" id="btn-victory-journal" type="button">View Field Journal</button>
        <button class="primary-btn" id="btn-play-again" type="button">Play Again</button>
      </div>
    `;
      this.modalBackdropEl.classList.remove("hidden");
      this.modalCardEl.querySelector("#btn-play-again")?.addEventListener("click", () => {
        gameEvents.emit("ui:restart");
      });
      this.modalCardEl.querySelector("#btn-victory-journal")?.addEventListener("click", () => {
        this.renderJournalModal(snap);
      });
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestBadges: 0,
    completedExpeditions: 0,
    unlockedStamps: []
  };
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
      if (submitter._renderOptions) {
        submitter._renderOptions.wrapFrame = !hwRepeat;
      }
      if (hwRepeat && this.uvMatrix?.quad) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function hydrateSave() {
    const raw = await loadState("cultural_norms_compass_save", DEFAULT_SAVE);
    if (!raw || typeof raw !== "object") return { ...DEFAULT_SAVE };
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
      bestBadges: Number.isFinite(raw.bestBadges) ? Number(raw.bestBadges) : 0,
      completedExpeditions: Number.isFinite(raw.completedExpeditions) ? Number(raw.completedExpeditions) : 0,
      unlockedStamps: Array.isArray(raw.unlockedStamps) ? raw.unlockedStamps.map(String) : []
    };
  }
  async function bootstrap() {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => void 0);
    }
    const saved = await hydrateSave();
    void audio.preload();
    const uiRoot = document.getElementById("ui-root");
    if (uiRoot) {
      new OverlayUI(uiRoot, saved);
    }
    const mainScene = new MainScene();
    mainScene.initialSave = saved;
    const persistProgress = (snap) => {
      const mergedStamps = Array.from(/* @__PURE__ */ new Set([...saved.unlockedStamps, ...snap.stamps]));
      saved.highScore = Math.max(saved.highScore, snap.score);
      saved.bestBadges = Math.max(saved.bestBadges, snap.badges);
      saved.unlockedStamps = mergedStamps;
      if (snap.screen === "gameover") {
        saved.completedExpeditions += 1;
      }
      void saveState("cultural_norms_compass_save", saved);
    };
    mainScene.onMilestoneSave = persistProgress;
    registerAutoSave(() => saved, { intervalMs: 15e3, key: "cultural_norms_compass_save" });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#2b1d15",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [mainScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        const snap = mainScene.getSnapshot();
        return {
          ...snap,
          lives: 3,
          player: {
            activeCardId: mainScene.getActiveCardId(),
            selectedCardId: mainScene.getSelectedCardId()
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          mainScene.stepSimulation(dt);
        }
      },
      pause() {
        mainScene.setPaused(true);
      },
      resume() {
        mainScene.setPaused(false);
      },
      startExpedition() {
        mainScene.startExpedition();
      },
      sortActiveCard(category) {
        return mainScene.sortActiveCard(category);
      },
      advanceModal() {
        mainScene.advanceActiveModal();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWRDRWxrSi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvZXZlbnRzLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2NlbmVzL01haW5TY2VuZS50cyIsICIuLi9zcmMvZGF0YS9jdXJyaWN1bHVtLnRzIiwgIi4uL3NyYy91aS9vdmVybGF5LnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgYXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IE1haW5TY2VuZSB9IGZyb20gJy4vc2NlbmVzL01haW5TY2VuZSc7XG5pbXBvcnQgdHlwZSB7IEh1ZFNuYXBzaG90LCBOb3JtQ2F0ZWdvcnksIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBPdmVybGF5VUkgfSBmcm9tICcuL3VpL292ZXJsYXknO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RCYWRnZXM6IDAsXG4gIGNvbXBsZXRlZEV4cGVkaXRpb25zOiAwLFxuICB1bmxvY2tlZFN0YW1wczogW10sXG59O1xuXG5mdW5jdGlvbiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZ2FtZTogUGhhc2VyLkdhbWUpOiB2b2lkIHtcbiAgY29uc3Qgbm9kZXMgPSAoZ2FtZS5yZW5kZXJlciBhcyB1bmtub3duIGFzIHsgcmVuZGVyTm9kZXM/OiB7IGdldE5vZGU/OiAoazogc3RyaW5nKSA9PiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB9IH0pXG4gICAgPy5yZW5kZXJOb2RlcztcbiAgY29uc3Qgc3VibWl0dGVyID0gbm9kZXM/LmdldE5vZGU/LignU3VibWl0dGVyVGlsZVNwcml0ZScpIGFzXG4gICAgfCB7IF9yZW5kZXJPcHRpb25zPzogeyB3cmFwRnJhbWU/OiBib29sZWFuIH0gfVxuICAgIHwgdW5kZWZpbmVkO1xuICBjb25zdCB0ZXh0dXJlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1RleHR1cmVyVGlsZVNwcml0ZScpIGFzXG4gICAgfCB7XG4gICAgICAgIF9od1JlcGVhdFBhdGNoZWQ/OiBib29sZWFuO1xuICAgICAgICBydW4/OiAoY3R4OiB1bmtub3duLCBnbzogeyBpc0Nyb3BwZWQ/OiBib29sZWFuIH0sIGVsOiB1bmtub3duKSA9PiB2b2lkO1xuICAgICAgICBmcmFtZT86IHtcbiAgICAgICAgICB1MDogbnVtYmVyO1xuICAgICAgICAgIHYwOiBudW1iZXI7XG4gICAgICAgICAgdTE6IG51bWJlcjtcbiAgICAgICAgICB2MTogbnVtYmVyO1xuICAgICAgICAgIHNvdXJjZT86IHsgZ2xUZXh0dXJlPzogeyB3cmFwUzogbnVtYmVyOyB3cmFwVDogbnVtYmVyIH0gfTtcbiAgICAgICAgfTtcbiAgICAgICAgdXZNYXRyaXg/OiB7IHF1YWQ6IG51bWJlcltdIH07XG4gICAgICB9XG4gICAgfCB1bmRlZmluZWQ7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkIHx8ICF0ZXh0dXJlci5ydW4pIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uIChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGYudTAgPT09IDAgJiZcbiAgICAgIGYudjAgPT09IDEgJiZcbiAgICAgIGYudTEgPT09IDEgJiZcbiAgICAgIGYudjEgPT09IDA7XG4gICAgaWYgKHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucykge1xuICAgICAgc3VibWl0dGVyLl9yZW5kZXJPcHRpb25zLndyYXBGcmFtZSA9ICFod1JlcGVhdDtcbiAgICB9XG4gICAgaWYgKGh3UmVwZWF0ICYmIHRoaXMudXZNYXRyaXg/LnF1YWQpIHtcbiAgICAgIGNvbnN0IHEgPSB0aGlzLnV2TWF0cml4LnF1YWQ7XG4gICAgICBxWzFdID0gMSAtIHFbMV07XG4gICAgICBxWzNdID0gMSAtIHFbM107XG4gICAgICBxWzVdID0gMSAtIHFbNV07XG4gICAgICBxWzddID0gMSAtIHFbN107XG4gICAgfVxuICB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oJ2N1bHR1cmFsX25vcm1zX2NvbXBhc3Nfc2F2ZScsIERFRkFVTFRfU0FWRSk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSByZXR1cm4geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gTnVtYmVyKHJhdy5oaWdoU2NvcmUpIDogMCxcbiAgICBiZXN0QmFkZ2VzOiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RCYWRnZXMpID8gTnVtYmVyKHJhdy5iZXN0QmFkZ2VzKSA6IDAsXG4gICAgY29tcGxldGVkRXhwZWRpdGlvbnM6IE51bWJlci5pc0Zpbml0ZShyYXcuY29tcGxldGVkRXhwZWRpdGlvbnMpID8gTnVtYmVyKHJhdy5jb21wbGV0ZWRFeHBlZGl0aW9ucykgOiAwLFxuICAgIHVubG9ja2VkU3RhbXBzOiBBcnJheS5pc0FycmF5KHJhdy51bmxvY2tlZFN0YW1wcykgPyByYXcudW5sb2NrZWRTdGFtcHMubWFwKFN0cmluZykgOiBbXSxcbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcbiAgfVxuXG4gIGNvbnN0IHNhdmVkID0gYXdhaXQgaHlkcmF0ZVNhdmUoKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgaWYgKHVpUm9vdCkge1xuICAgIG5ldyBPdmVybGF5VUkodWlSb290LCBzYXZlZCk7XG4gIH1cblxuICBjb25zdCBtYWluU2NlbmUgPSBuZXcgTWFpblNjZW5lKCk7XG4gIG1haW5TY2VuZS5pbml0aWFsU2F2ZSA9IHNhdmVkO1xuXG4gIGNvbnN0IHBlcnNpc3RQcm9ncmVzcyA9IChzbmFwOiBIdWRTbmFwc2hvdCkgPT4ge1xuICAgIGNvbnN0IG1lcmdlZFN0YW1wcyA9IEFycmF5LmZyb20obmV3IFNldChbLi4uc2F2ZWQudW5sb2NrZWRTdGFtcHMsIC4uLnNuYXAuc3RhbXBzXSkpO1xuICAgIHNhdmVkLmhpZ2hTY29yZSA9IE1hdGgubWF4KHNhdmVkLmhpZ2hTY29yZSwgc25hcC5zY29yZSk7XG4gICAgc2F2ZWQuYmVzdEJhZGdlcyA9IE1hdGgubWF4KHNhdmVkLmJlc3RCYWRnZXMsIHNuYXAuYmFkZ2VzKTtcbiAgICBzYXZlZC51bmxvY2tlZFN0YW1wcyA9IG1lcmdlZFN0YW1wcztcbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHNhdmVkLmNvbXBsZXRlZEV4cGVkaXRpb25zICs9IDE7XG4gICAgfVxuICAgIHZvaWQgc2F2ZVN0YXRlKCdjdWx0dXJhbF9ub3Jtc19jb21wYXNzX3NhdmUnLCBzYXZlZCk7XG4gIH07XG5cbiAgbWFpblNjZW5lLm9uTWlsZXN0b25lU2F2ZSA9IHBlcnNpc3RQcm9ncmVzcztcbiAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiBzYXZlZCwgeyBpbnRlcnZhbE1zOiAxNTAwMCwga2V5OiAnY3VsdHVyYWxfbm9ybXNfY29tcGFzc19zYXZlJyB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzJiMWQxNScsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0LFxuICAgIH0sXG4gICAgc2NlbmU6IFttYWluU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGRlYnVnZ2luZ1xuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBzbmFwID0gbWFpblNjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICAuLi5zbmFwLFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgYWN0aXZlQ2FyZElkOiBtYWluU2NlbmUuZ2V0QWN0aXZlQ2FyZElkKCksXG4gICAgICAgICAgc2VsZWN0ZWRDYXJkSWQ6IG1haW5TY2VuZS5nZXRTZWxlY3RlZENhcmRJZCgpLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIG1haW5TY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIG1haW5TY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBtYWluU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0RXhwZWRpdGlvbigpIHtcbiAgICAgIG1haW5TY2VuZS5zdGFydEV4cGVkaXRpb24oKTtcbiAgICB9LFxuICAgIHNvcnRBY3RpdmVDYXJkKGNhdGVnb3J5OiBOb3JtQ2F0ZWdvcnkpIHtcbiAgICAgIHJldHVybiBtYWluU2NlbmUuc29ydEFjdGl2ZUNhcmQoY2F0ZWdvcnkpO1xuICAgIH0sXG4gICAgYWR2YW5jZU1vZGFsKCkge1xuICAgICAgbWFpblNjZW5lLmFkdmFuY2VBY3RpdmVNb2RhbCgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgdHlwZSB7XG4gIENvbmNlcHRQb3B1cERhdGEsXG4gIEh1ZFNuYXBzaG90LFxuICBOb3JtQ2F0ZWdvcnksXG4gIFJld2luZE5vdGljZURhdGEsXG4gIFRyYXZlbGVyU2NlbmFyaW9EYXRhLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBHYW1lRXZlbnRzIHtcbiAgJ2h1ZDp1cGRhdGUnOiAoc25hcHNob3Q6IEh1ZFNuYXBzaG90KSA9PiB2b2lkO1xuICAnbW9kYWw6Y29uY2VwdCc6IChjb25jZXB0OiBDb25jZXB0UG9wdXBEYXRhKSA9PiB2b2lkO1xuICAnbW9kYWw6cmV3aW5kJzogKG5vdGljZTogUmV3aW5kTm90aWNlRGF0YSkgPT4gdm9pZDtcbiAgJ21vZGFsOnNjZW5hcmlvJzogKHNjZW5hcmlvOiBUcmF2ZWxlclNjZW5hcmlvRGF0YSkgPT4gdm9pZDtcbiAgJ21vZGFsOnZpY3RvcnknOiAoc25hcHNob3Q6IEh1ZFNuYXBzaG90KSA9PiB2b2lkO1xuICAndWk6c3RhcnQnOiAoKSA9PiB2b2lkO1xuICAndWk6cmVzdGFydCc6ICgpID0+IHZvaWQ7XG4gICd1aTpkaXNtaXNzLWNvbmNlcHQnOiAoKSA9PiB2b2lkO1xuICAndWk6ZGlzbWlzcy1yZXdpbmQnOiAoKSA9PiB2b2lkO1xuICAndWk6c2NlbmFyaW8tY29tcGxldGUnOiAoc2NlbmFyaW9JZDogc3RyaW5nLCBzdGFtcFRpdGxlOiBzdHJpbmcpID0+IHZvaWQ7XG4gICd1aTp0b2dnbGUtam91cm5hbCc6IChvcGVuOiBib29sZWFuKSA9PiB2b2lkO1xuICAndWk6dG9nZ2xlLW11dGUnOiAoKSA9PiB2b2lkO1xuICAndWk6c29ydC1zaG9ydGN1dCc6IChjYXRlZ29yeTogTm9ybUNhdGVnb3J5KSA9PiB2b2lkO1xuICAnYXVkaW86bXV0ZS1jaGFuZ2VkJzogKG11dGVkOiBib29sZWFuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY29uc3QgZ2FtZUV2ZW50cyA9IG5ldyBFdmVudEVtaXR0ZXI8R2FtZUV2ZW50cz4oKTtcbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGdhbWVFdmVudHMgfSBmcm9tICcuL2V2ZW50cyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3BpY2t1cCdcbiAgfCAndGljaydcbiAgfCAnY29ycmVjdCdcbiAgfCAnYmFkZ2Vfc3BpbidcbiAgfCAnc3RhbXAnXG4gIHwgJ3Jld2luZCdcbiAgfCAnZGlhbG9ndWUnXG4gIHwgJ3ZpY3RvcnknO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fYXRsYXMubXAzJyxcbiAgcGlja3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXAud2F2JyxcbiAgdGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdGljay53YXYnLFxuICBjb3JyZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9jb3JyZWN0LndhdicsXG4gIGJhZGdlX3NwaW46ICdhc3NldHMvYXVkaW8vc2Z4X2JhZGdlX3NwaW4ud2F2JyxcbiAgc3RhbXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YW1wLndhdicsXG4gIHJld2luZDogJ2Fzc2V0cy9hdWRpby9zZnhfcmV3aW5kLndhdicsXG4gIGRpYWxvZ3VlOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaWFsb2d1ZS53YXYnLFxuICB2aWN0b3J5OiAnYXNzZXRzL2F1ZGlvL3NmeF92aWN0b3J5LndhdicsXG59O1xuXG5jbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkaW5nUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2N1bHR1cmFsX25vcm1zX2NvbXBhc3NfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICB0aGlzLmxvYWRpbmdQcm9taXNlID0gdGhpcy5tYW5hZ2VyXG4gICAgICAgIC5sb2FkKFRSQUNLUylcbiAgICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgfSlcbiAgICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgIH0pO1xuICAgIH1cbiAgICBhd2FpdCB0aGlzLmxvYWRpbmdQcm9taXNlO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdm9pZCB0aGlzLnByZWxvYWQoKS50aGVuKCgpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSB7XG4gICAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVNmeChrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogMzAwIH0pO1xuICAgIH1cbiAgICBnYW1lRXZlbnRzLmVtaXQoJ2F1ZGlvOm11dGUtY2hhbmdlZCcsIG11dGVkKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBhdWRpbyA9IG5ldyBHYW1lQXVkaW8oKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBhdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIENPTkNFUFRTLFxuICBDVVNUT01fQ0FSRFMsXG4gIEdBVEVfTUVUQSxcbiAgVE9UQUxfV0FWRVMsXG4gIFRSQVZFTEVSX1NDRU5BUklPUyxcbn0gZnJvbSAnLi4vZGF0YS9jdXJyaWN1bHVtJztcbmltcG9ydCB7IGdhbWVFdmVudHMgfSBmcm9tICcuLi9ldmVudHMnO1xuaW1wb3J0IHR5cGUge1xuICBDdXN0b21DYXJkRGF0YSxcbiAgR2FtZVNjcmVlbixcbiAgSHVkU25hcHNob3QsXG4gIE5vcm1DYXRlZ29yeSxcbiAgU2F2ZURhdGEsXG59IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIEdhdGVWaXN1YWwge1xuICBjYXRlZ29yeTogTm9ybUNhdGVnb3J5O1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIGdsb3c6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcGxhdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHRpdGxlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHN1YlRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBrZXlCYWRnZTogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEFjdGl2ZUNhcmQge1xuICBkYXRhOiBDdXN0b21DYXJkRGF0YTtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBiZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBzZWxlY3RSaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGljb246IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcmVnaW9uVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHRpdGxlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGRlc2NUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgd2lkdGg6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG4gIGlzRHJhZ2dpbmc6IGJvb2xlYW47XG4gIGlzUmV3aW5kaW5nOiBib29sZWFuO1xuICBiZWx0WDogbnVtYmVyO1xuICBiZWx0WTogbnVtYmVyO1xufVxuXG5jb25zdCBDQVRFR09SSUVTOiBOb3JtQ2F0ZWdvcnlbXSA9IFsnZm9sa3dheXMnLCAnbW9yZXMnLCAndGFib29zJ107XG5cbmV4cG9ydCBjbGFzcyBNYWluU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGJhZGdlcyA9IDA7XG4gIHByaXZhdGUgd2F2ZSA9IDE7XG4gIHByaXZhdGUgc29ydGVkSW5XYXZlID0gMDtcbiAgcHJpdmF0ZSByZXdpbmRzVXNlZCA9IDA7XG4gIHByaXZhdGUgc3RhbXBzOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIHVubG9ja2VkQ29uY2VwdHM6IHN0cmluZ1tdID0gW107XG4gIHByaXZhdGUgYWN0aXZlTW9kYWw6IEh1ZFNuYXBzaG90WydhY3RpdmVNb2RhbCddID0gJ25vbmUnO1xuICBwcml2YXRlIGlzUGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDtcblxuICBwcml2YXRlIHdhdmVRdWV1ZTogQ3VzdG9tQ2FyZERhdGFbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZUNhcmRzOiBBY3RpdmVDYXJkW10gPSBbXTtcbiAgcHJpdmF0ZSBzZWxlY3RlZENhcmRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDA7XG4gIHByaXZhdGUgdGlja1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBiZWx0UmV3aW5kVGltZXIgPSAwO1xuICBwcml2YXRlIHBlbmRpbmdDb25jZXB0QWZ0ZXJTY2VuYXJpbzogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGVuZGluZ1NjZW5hcmlvSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFZpc3VhbCBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb252ZXlvclNoYWRvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjb252ZXlvckJlbHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBjb252ZXlvclJhaWxzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHR1dG9yaWFsR3VpZGVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXJCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB0dXRvcmlhbEJhbm5lclRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBnYXRlczogUmVjb3JkPE5vcm1DYXRlZ29yeSwgR2F0ZVZpc3VhbD4gPSB7fSBhcyBSZWNvcmQ8Tm9ybUNhdGVnb3J5LCBHYXRlVmlzdWFsPjtcblxuICAvLyBMYXlvdXQgbWV0cmljc1xuICBwcml2YXRlIGJlbHRZID0gMjYwO1xuICBwcml2YXRlIGJlbHRIID0gMTU2O1xuICBwcml2YXRlIGJlbHRMZWZ0ID0gMjQ7XG4gIHByaXZhdGUgYmVsdFJpZ2h0ID0gMTI1NjtcbiAgcHJpdmF0ZSBjYXJkVyA9IDIxNjtcbiAgcHJpdmF0ZSBjYXJkSCA9IDEyNDtcblxuICAvLyBTYXZlIGNhbGxiYWNrIGhvb2tcbiAgcHVibGljIG9uTWlsZXN0b25lU2F2ZT86IChzbmFwc2hvdDogSHVkU25hcHNob3QpID0+IHZvaWQ7XG4gIHB1YmxpYyBpbml0aWFsU2F2ZT86IFNhdmVEYXRhO1xuXG4gIHByaXZhdGUgYm91bmRLZXlIYW5kbGVyPzogKGU6IEtleWJvYXJkRXZlbnQpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ01haW5TY2VuZScpO1xuICB9XG5cbiAgaW5pdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5iYWRnZXMgPSAwO1xuICAgIHRoaXMud2F2ZSA9IDE7XG4gICAgdGhpcy5zb3J0ZWRJbldhdmUgPSAwO1xuICAgIHRoaXMucmV3aW5kc1VzZWQgPSAwO1xuICAgIHRoaXMuc3RhbXBzID0gW107XG4gICAgdGhpcy51bmxvY2tlZENvbmNlcHRzID0gWyd3ZWxjb21lJ107XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdub25lJztcbiAgICB0aGlzLmlzUGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMud2F2ZVF1ZXVlID0gW107XG4gICAgdGhpcy5hY3RpdmVDYXJkcyA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRDYXJkSWQgPSBudWxsO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDA7XG4gICAgdGhpcy50aWNrVGltZXIgPSAwO1xuICAgIHRoaXMuYmVsdFJld2luZFRpbWVyID0gMDtcbiAgICB0aGlzLnBlbmRpbmdDb25jZXB0QWZ0ZXJTY2VuYXJpbyA9IG51bGw7XG4gICAgdGhpcy5wZW5kaW5nU2NlbmFyaW9JZCA9IG51bGw7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVza19wYXJjaG1lbnQnLCAnYXNzZXRzL2JhY2tncm91bmRzL2Rlc2tfcGFyY2htZW50LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29udmV5b3JfdGlsZScsICdhc3NldHMvc3ByaXRlcy9jb252ZXlvcl90aWxlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWVudG9yX3BvcnRyYWl0JywgJ2Fzc2V0cy9zcHJpdGVzL21lbnRvcl9wb3J0cmFpdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvbXBhc3NfYmFkZ2UnLCAnYXNzZXRzL3Nwcml0ZXMvY29tcGFzc19iYWRnZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Bhc3Nwb3J0X3N0YW1wJywgJ2Fzc2V0cy9zcHJpdGVzL3Bhc3Nwb3J0X3N0YW1wLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ2F0ZV9mb2xrd2F5cycsICdhc3NldHMvc3ByaXRlcy9nYXRlX2ZvbGt3YXlzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ2F0ZV9tb3JlcycsICdhc3NldHMvc3ByaXRlcy9nYXRlX21vcmVzLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ2F0ZV90YWJvb3MnLCAnYXNzZXRzL3Nwcml0ZXMvZ2F0ZV90YWJvb3MucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdpY29uX2RpbmluZycsICdhc3NldHMvc3ByaXRlcy9pY29uX2RpbmluZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2ljb25fZ3JlZXRpbmcnLCAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9ncmVldGluZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2ljb25fY29tbXVuaXR5JywgJ2Fzc2V0cy9zcHJpdGVzL2ljb25fY29tbXVuaXR5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaWNvbl9zYWNyZWQnLCAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9zYWNyZWQucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gMS4gQmFja2dyb3VuZCBkZXNrIHBhcmNobWVudFxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdkZXNrX3BhcmNobWVudCcpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gQ29udmV5b3Igc2hhZG93LCBUaWxlU3ByaXRlIGJlbHQsIGFuZCBkZWNvcmF0aXZlIGJyYXNzIHJvbGxlcnNcbiAgICB0aGlzLmNvbnZleW9yU2hhZG93ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmNvbnZleW9yQmVsdCA9IHRoaXMuYWRkLnRpbGVTcHJpdGUoMCwgMCwgODAwLCAxNjAsICdjb252ZXlvcl90aWxlJykuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoMyk7XG4gICAgdGhpcy5jb252ZXlvclJhaWxzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcblxuICAgIC8vIDMuIFNvcnRpbmcgR2F0ZXNcbiAgICB0aGlzLmdhdGVzID0ge30gYXMgUmVjb3JkPE5vcm1DYXRlZ29yeSwgR2F0ZVZpc3VhbD47XG4gICAgZm9yIChjb25zdCBjYXQgb2YgQ0FURUdPUklFUykge1xuICAgICAgdGhpcy5nYXRlc1tjYXRdID0gdGhpcy5jcmVhdGVHYXRlVmlzdWFsKGNhdCk7XG4gICAgfVxuXG4gICAgLy8gNC4gVHV0b3JpYWwgZ3VpZGUgZ3JhcGhpY3MgJiBtZW50b3IgaGludCBzdHJpcFxuICAgIHRoaXMudHV0b3JpYWxHdWlkZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTUpO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTYpO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFCb2R5LCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmYWYwJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICB3b3JkV3JhcDogeyB3aWR0aDogNjQwIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMTcpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyA1LiBMYXlvdXQgZm9yIGluaXRpYWwgdmlld3BvcnRcbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIDYuIFJlc2l6ZSBsaXN0ZW5lciAoY2xlYW5lZCB1cCBvbiBzaHV0ZG93bilcbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnNjZW5lLmlzQWN0aXZlKCkpIHJldHVybjtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgICAvLyA3LiBQb2ludGVyIGRyYWcgaGFuZGxlcnNcbiAgICB0aGlzLmlucHV0Lm9uKCdkcmFnc3RhcnQnLCAoX3BvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyLCBnbzogUGhhc2VyLkdhbWVPYmplY3RzLkdhbWVPYmplY3QpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuYWN0aXZlTW9kYWwgIT09ICdub25lJykgcmV0dXJuO1xuICAgICAgY29uc3QgY2FyZCA9IHRoaXMuYWN0aXZlQ2FyZHMuZmluZCgoYykgPT4gYy5jb250YWluZXIgPT09IGdvKTtcbiAgICAgIGlmICghY2FyZCB8fCBjYXJkLmlzUmV3aW5kaW5nKSByZXR1cm47XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgYXVkaW8ucGxheVNmeCgncGlja3VwJyk7XG4gICAgICBjYXJkLmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5zZWxlY3RlZENhcmRJZCA9IGNhcmQuZGF0YS5pZDtcbiAgICAgIGNhcmQuY29udGFpbmVyLnNldERlcHRoKDQwKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7IHRhcmdldHM6IGNhcmQuY29udGFpbmVyLCBzY2FsZTogMS4wNiwgZHVyYXRpb246IDkwLCBlYXNlOiAnUXVhZC5lYXNlT3V0JyB9KTtcbiAgICAgIHRoaXMucmVmcmVzaFNlbGVjdGlvblJpbmdzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKFxuICAgICAgJ2RyYWcnLFxuICAgICAgKF9wb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgZ286IFBoYXNlci5HYW1lT2JqZWN0cy5HYW1lT2JqZWN0LCBkcmFnWDogbnVtYmVyLCBkcmFnWTogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLmFjdGl2ZUNhcmRzLmZpbmQoKGMpID0+IGMuY29udGFpbmVyID09PSBnbyk7XG4gICAgICAgIGlmICghY2FyZCB8fCAhY2FyZC5pc0RyYWdnaW5nKSByZXR1cm47XG4gICAgICAgIGNhcmQuY29udGFpbmVyLnNldFBvc2l0aW9uKGRyYWdYLCBkcmFnWSk7XG4gICAgICAgIHRoaXMuaGlnaGxpZ2h0SG92ZXJlZEdhdGUoZHJhZ1gsIGRyYWdZKTtcbiAgICAgIH1cbiAgICApO1xuXG4gICAgdGhpcy5pbnB1dC5vbignZHJhZ2VuZCcsIChfcG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIsIGdvOiBQaGFzZXIuR2FtZU9iamVjdHMuR2FtZU9iamVjdCkgPT4ge1xuICAgICAgY29uc3QgY2FyZCA9IHRoaXMuYWN0aXZlQ2FyZHMuZmluZCgoYykgPT4gYy5jb250YWluZXIgPT09IGdvKTtcbiAgICAgIGlmICghY2FyZCB8fCAhY2FyZC5pc0RyYWdnaW5nKSByZXR1cm47XG4gICAgICBjYXJkLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuY2xlYXJHYXRlSGlnaGxpZ2h0cygpO1xuXG4gICAgICBjb25zdCBnYXRlID0gdGhpcy5maW5kR2F0ZUF0KGNhcmQuY29udGFpbmVyLngsIGNhcmQuY29udGFpbmVyLnkpO1xuICAgICAgaWYgKGdhdGUpIHtcbiAgICAgICAgdGhpcy5ldmFsdWF0ZVNvcnQoY2FyZCwgZ2F0ZS5jYXRlZ29yeSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjYXJkLmNvbnRhaW5lci5zZXREZXB0aCgyMCk7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogY2FyZC5jb250YWluZXIsXG4gICAgICAgICAgeDogY2FyZC5iZWx0WCxcbiAgICAgICAgICB5OiBjYXJkLmJlbHRZLFxuICAgICAgICAgIHNjYWxlOiAxLFxuICAgICAgICAgIGR1cmF0aW9uOiAxODAsXG4gICAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gOC4gRXZlbnQgYnVzIGJpbmRpbmdzXG4gICAgY29uc3Qgb25TdGFydCA9ICgpID0+IHRoaXMuc3RhcnRFeHBlZGl0aW9uKCk7XG4gICAgY29uc3Qgb25SZXN0YXJ0ID0gKCkgPT4gdGhpcy5yZXN0YXJ0RXhwZWRpdGlvbigpO1xuICAgIGNvbnN0IG9uRGlzbWlzc0NvbmNlcHQgPSAoKSA9PiB0aGlzLmhhbmRsZURpc21pc3NDb25jZXB0KCk7XG4gICAgY29uc3Qgb25EaXNtaXNzUmV3aW5kID0gKCkgPT4gdGhpcy5oYW5kbGVEaXNtaXNzUmV3aW5kKCk7XG4gICAgY29uc3Qgb25TY2VuYXJpb0NvbXBsZXRlID0gKHNjZW5hcmlvSWQ6IHN0cmluZywgc3RhbXBUaXRsZTogc3RyaW5nKSA9PlxuICAgICAgdGhpcy5oYW5kbGVTY2VuYXJpb0NvbXBsZXRlKHNjZW5hcmlvSWQsIHN0YW1wVGl0bGUpO1xuICAgIGNvbnN0IG9uVG9nZ2xlSm91cm5hbCA9IChvcGVuOiBib29sZWFuKSA9PiB0aGlzLmhhbmRsZVRvZ2dsZUpvdXJuYWwob3Blbik7XG4gICAgY29uc3Qgb25Tb3J0U2hvcnRjdXQgPSAoY2F0OiBOb3JtQ2F0ZWdvcnkpID0+IHRoaXMuc29ydEFjdGl2ZUNhcmQoY2F0KTtcblxuICAgIGdhbWVFdmVudHMub24oJ3VpOnN0YXJ0Jywgb25TdGFydCk7XG4gICAgZ2FtZUV2ZW50cy5vbigndWk6cmVzdGFydCcsIG9uUmVzdGFydCk7XG4gICAgZ2FtZUV2ZW50cy5vbigndWk6ZGlzbWlzcy1jb25jZXB0Jywgb25EaXNtaXNzQ29uY2VwdCk7XG4gICAgZ2FtZUV2ZW50cy5vbigndWk6ZGlzbWlzcy1yZXdpbmQnLCBvbkRpc21pc3NSZXdpbmQpO1xuICAgIGdhbWVFdmVudHMub24oJ3VpOnNjZW5hcmlvLWNvbXBsZXRlJywgb25TY2VuYXJpb0NvbXBsZXRlKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd1aTp0b2dnbGUtam91cm5hbCcsIG9uVG9nZ2xlSm91cm5hbCk7XG4gICAgZ2FtZUV2ZW50cy5vbigndWk6c29ydC1zaG9ydGN1dCcsIG9uU29ydFNob3J0Y3V0KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0cyAoMS8yLzMgdG8gc29ydCwgTSB0byBtdXRlLCBKIGZvciBqb3VybmFsLCBFbnRlci9TcGFjZSB0byBhZHZhbmNlKVxuICAgIHRoaXMuYm91bmRLZXlIYW5kbGVyID0gKGU6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICAgIGlmIChlLnJlcGVhdCkgcmV0dXJuO1xuICAgICAgY29uc3Qga2V5ID0gZS5rZXkudG9Mb3dlckNhc2UoKTtcbiAgICAgIGlmIChrZXkgPT09ICdtJykge1xuICAgICAgICBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRFeHBlZGl0aW9uKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ25vbmUnKSB7XG4gICAgICAgIGlmIChrZXkgPT09ICcxJykgdGhpcy5zb3J0QWN0aXZlQ2FyZCgnZm9sa3dheXMnKTtcbiAgICAgICAgZWxzZSBpZiAoa2V5ID09PSAnMicpIHRoaXMuc29ydEFjdGl2ZUNhcmQoJ21vcmVzJyk7XG4gICAgICAgIGVsc2UgaWYgKGtleSA9PT0gJzMnKSB0aGlzLnNvcnRBY3RpdmVDYXJkKCd0YWJvb3MnKTtcbiAgICAgICAgZWxzZSBpZiAoa2V5ID09PSAnaicpIGdhbWVFdmVudHMuZW1pdCgndWk6dG9nZ2xlLWpvdXJuYWwnLCB0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ2NvbmNlcHQnICYmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5oYW5kbGVEaXNtaXNzQ29uY2VwdCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZU1vZGFsID09PSAncmV3aW5kJyAmJiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuaGFuZGxlRGlzbWlzc1Jld2luZCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZU1vZGFsID09PSAnam91cm5hbCcgJiYgKGtleSA9PT0gJ2VzY2FwZScgfHwga2V5ID09PSAnaicpKSB7XG4gICAgICAgIGdhbWVFdmVudHMuZW1pdCgndWk6dG9nZ2xlLWpvdXJuYWwnLCBmYWxzZSk7XG4gICAgICB9XG4gICAgfTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMuYm91bmRLZXlIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICAgIGdhbWVFdmVudHMub2ZmKCd1aTpzdGFydCcsIG9uU3RhcnQpO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3VpOnJlc3RhcnQnLCBvblJlc3RhcnQpO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3VpOmRpc21pc3MtY29uY2VwdCcsIG9uRGlzbWlzc0NvbmNlcHQpO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3VpOmRpc21pc3MtcmV3aW5kJywgb25EaXNtaXNzUmV3aW5kKTtcbiAgICAgIGdhbWVFdmVudHMub2ZmKCd1aTpzY2VuYXJpby1jb21wbGV0ZScsIG9uU2NlbmFyaW9Db21wbGV0ZSk7XG4gICAgICBnYW1lRXZlbnRzLm9mZigndWk6dG9nZ2xlLWpvdXJuYWwnLCBvblRvZ2dsZUpvdXJuYWwpO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3VpOnNvcnQtc2hvcnRjdXQnLCBvblNvcnRTaG9ydGN1dCk7XG4gICAgICBpZiAodGhpcy5ib3VuZEtleUhhbmRsZXIpIHtcbiAgICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLmJvdW5kS2V5SGFuZGxlcik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlR2F0ZVZpc3VhbChjYXRlZ29yeTogTm9ybUNhdGVnb3J5KTogR2F0ZVZpc3VhbCB7XG4gICAgY29uc3QgbWV0YSA9IEdBVEVfTUVUQVtjYXRlZ29yeV07XG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDEwKTtcbiAgICBjb25zdCBnbG93ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBjb25zdCBwbGF0ZSA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgLTE0LCBtZXRhLnNwcml0ZUtleSkuc2V0T3JpZ2luKDAuNSk7XG4gICAgY29uc3QgdGl0bGVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDUyLCBtZXRhLnRpdGxlLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbERpc3BsYXksIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOXB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmYWYwJyxcbiAgICAgICAgc3Ryb2tlOiAnIzJiMWExMicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgY29uc3Qgc3ViVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCA3MywgbWV0YS5zdWJ0aXRsZSwge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhQm9keSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnI2Y2ZWNkNycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIGNvbnN0IGtleUJhZGdlID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsIG1ldGEua2V5SGludCwge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhQm9keSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnIzNiMjgxZScsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmNmVjZDcnLFxuICAgICAgICBwYWRkaW5nOiB7IGxlZnQ6IDYsIHJpZ2h0OiA2LCB0b3A6IDIsIGJvdHRvbTogMiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnRhaW5lci5hZGQoW2dsb3csIHBsYXRlLCBzcHJpdGUsIHRpdGxlVGV4dCwgc3ViVGV4dCwga2V5QmFkZ2VdKTtcblxuICAgIC8vIENsaWNrIC8gdGFwIGdhdGUgdG8gc29ydCBjdXJyZW50bHkgc2VsZWN0ZWQgKG9yIGxlYWRpbmcpIGNhcmRcbiAgICBjb250YWluZXIuc2V0SW50ZXJhY3RpdmUobmV3IFBoYXNlci5HZW9tLlJlY3RhbmdsZSgtMTAwLCAtOTAsIDIwMCwgMTgwKSwgUGhhc2VyLkdlb20uUmVjdGFuZ2xlLkNvbnRhaW5zKTtcbiAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVNb2RhbCAhPT0gJ25vbmUnKSByZXR1cm47XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zb3J0QWN0aXZlQ2FyZChjYXRlZ29yeSk7XG4gICAgfSk7XG5cbiAgICByZXR1cm4ge1xuICAgICAgY2F0ZWdvcnksXG4gICAgICBjb250YWluZXIsXG4gICAgICBnbG93LFxuICAgICAgcGxhdGUsXG4gICAgICBzcHJpdGUsXG4gICAgICB0aXRsZVRleHQsXG4gICAgICBzdWJUZXh0LFxuICAgICAga2V5QmFkZ2UsXG4gICAgICB4OiAwLFxuICAgICAgeTogMCxcbiAgICAgIHc6IDIwMCxcbiAgICAgIGg6IDE3MCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoZWlnaHQgPiB3aWR0aDtcbiAgICBjb25zdCBpc0NvbXBhY3RMYW5kc2NhcGUgPSBoZWlnaHQgPCA0NjA7XG5cbiAgICAvLyAxLiBDb3ZlciBiYWNrZ3JvdW5kIGRlc2sgbmljZWx5XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHdpZHRoIC8gMjA0OCwgaGVpZ2h0IC8gMTAyNCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHdpZHRoIC8gMiwgaGVpZ2h0IC8gMikuc2V0U2NhbGUoYmdTY2FsZSk7XG5cbiAgICAvLyAyLiBDb252ZXlvciBiYW5kIG1ldHJpY3NcbiAgICBjb25zdCB0b3BTYWZlID0gaXNDb21wYWN0TGFuZHNjYXBlID8gNDggOiBpc1BvcnRyYWl0ID8gNzggOiA2NjtcbiAgICBjb25zdCBib3R0b21TYWZlID0gaXNDb21wYWN0TGFuZHNjYXBlID8gMjQgOiAzODtcbiAgICBjb25zdCB1c2FibGVIID0gTWF0aC5tYXgoMjQwLCBoZWlnaHQgLSB0b3BTYWZlIC0gYm90dG9tU2FmZSk7XG5cbiAgICB0aGlzLmJlbHRIID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5yb3VuZCh1c2FibGVIICogKGlzUG9ydHJhaXQgPyAwLjI1IDogMC4yOCkpLCAxMDgsIDE3NCk7XG4gICAgdGhpcy5iZWx0WSA9IE1hdGgucm91bmQodG9wU2FmZSArIHVzYWJsZUggKiAoaXNQb3J0cmFpdCA/IDAuMzQgOiAwLjMzKSk7XG4gICAgdGhpcy5iZWx0TGVmdCA9IE1hdGgubWF4KDEyLCBNYXRoLnJvdW5kKHdpZHRoICogMC4wMykpO1xuICAgIHRoaXMuYmVsdFJpZ2h0ID0gd2lkdGggLSB0aGlzLmJlbHRMZWZ0O1xuICAgIGNvbnN0IGJlbHRXID0gdGhpcy5iZWx0UmlnaHQgLSB0aGlzLmJlbHRMZWZ0O1xuXG4gICAgdGhpcy5jb252ZXlvckJlbHQuc2V0UG9zaXRpb24od2lkdGggLyAyLCB0aGlzLmJlbHRZKTtcbiAgICB0aGlzLmNvbnZleW9yQmVsdC5zZXRTaXplKGJlbHRXLCB0aGlzLmJlbHRIKTtcbiAgICBjb25zdCB0aWxlU2NhbGUgPSB0aGlzLmJlbHRIIC8gMTAyNDtcbiAgICB0aGlzLmNvbnZleW9yQmVsdC5zZXRUaWxlU2NhbGUodGlsZVNjYWxlLCB0aWxlU2NhbGUpO1xuXG4gICAgdGhpcy5jb252ZXlvclNoYWRvdy5jbGVhcigpO1xuICAgIHRoaXMuY29udmV5b3JTaGFkb3cuZmlsbFN0eWxlKDB4MjYxNjBkLCAwLjM4KTtcbiAgICB0aGlzLmNvbnZleW9yU2hhZG93LmZpbGxSb3VuZGVkUmVjdChcbiAgICAgIHRoaXMuYmVsdExlZnQgLSA2LFxuICAgICAgdGhpcy5iZWx0WSAtIHRoaXMuYmVsdEggLyAyICsgOCxcbiAgICAgIGJlbHRXICsgMTIsXG4gICAgICB0aGlzLmJlbHRIICsgNCxcbiAgICAgIDE0XG4gICAgKTtcblxuICAgIHRoaXMuY29udmV5b3JSYWlscy5jbGVhcigpO1xuICAgIHRoaXMuY29udmV5b3JSYWlscy5saW5lU3R5bGUoNCwgMHgzYjI4MWUsIDAuOTUpO1xuICAgIHRoaXMuY29udmV5b3JSYWlscy5zdHJva2VSb3VuZGVkUmVjdChcbiAgICAgIHRoaXMuYmVsdExlZnQsXG4gICAgICB0aGlzLmJlbHRZIC0gdGhpcy5iZWx0SCAvIDIsXG4gICAgICBiZWx0VyxcbiAgICAgIHRoaXMuYmVsdEgsXG4gICAgICAxMFxuICAgICk7XG4gICAgLy8gQnJhc3MgZW5kIHJvbGxlcnNcbiAgICB0aGlzLmNvbnZleW9yUmFpbHMuZmlsbFN0eWxlKDB4ZDlhNDQxLCAxKTtcbiAgICB0aGlzLmNvbnZleW9yUmFpbHMuZmlsbFJvdW5kZWRSZWN0KHRoaXMuYmVsdExlZnQgLSA4LCB0aGlzLmJlbHRZIC0gdGhpcy5iZWx0SCAvIDIgLSA0LCAxNCwgdGhpcy5iZWx0SCArIDgsIDYpO1xuICAgIHRoaXMuY29udmV5b3JSYWlscy5maWxsUm91bmRlZFJlY3QodGhpcy5iZWx0UmlnaHQgLSA2LCB0aGlzLmJlbHRZIC0gdGhpcy5iZWx0SCAvIDIgLSA0LCAxNCwgdGhpcy5iZWx0SCArIDgsIDYpO1xuICAgIHRoaXMuY29udmV5b3JSYWlscy5saW5lU3R5bGUoMiwgMHgzYjI4MWUsIDEpO1xuICAgIHRoaXMuY29udmV5b3JSYWlscy5zdHJva2VSb3VuZGVkUmVjdCh0aGlzLmJlbHRMZWZ0IC0gOCwgdGhpcy5iZWx0WSAtIHRoaXMuYmVsdEggLyAyIC0gNCwgMTQsIHRoaXMuYmVsdEggKyA4LCA2KTtcbiAgICB0aGlzLmNvbnZleW9yUmFpbHMuc3Ryb2tlUm91bmRlZFJlY3QodGhpcy5iZWx0UmlnaHQgLSA2LCB0aGlzLmJlbHRZIC0gdGhpcy5iZWx0SCAvIDIgLSA0LCAxNCwgdGhpcy5iZWx0SCArIDgsIDYpO1xuXG4gICAgLy8gMy4gQ2FyZCBkaW1lbnNpb25zIHNjYWxlZCB0byBiZWx0XG4gICAgdGhpcy5jYXJkSCA9IE1hdGgucm91bmQodGhpcy5iZWx0SCAqIChpc0NvbXBhY3RMYW5kc2NhcGUgPyAwLjg2IDogMC44KSk7XG4gICAgdGhpcy5jYXJkVyA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgTWF0aC5yb3VuZCh0aGlzLmNhcmRIICogKGlzQ29tcGFjdExhbmRzY2FwZSA/IDIuMTUgOiBpc1BvcnRyYWl0ID8gMS41NSA6IDEuNzQpKSxcbiAgICAgIDE3NixcbiAgICAgIDI0NlxuICAgICk7XG5cbiAgICAvLyBSZXBvc2l0aW9uIGFjdGl2ZSBjYXJkcyBzbW9vdGhseSBvbnRvIHVwZGF0ZWQgYmVsdFlcbiAgICBmb3IgKGNvbnN0IGNhcmQgb2YgdGhpcy5hY3RpdmVDYXJkcykge1xuICAgICAgY2FyZC5iZWx0WSA9IHRoaXMuYmVsdFk7XG4gICAgICBpZiAoIWNhcmQuaXNEcmFnZ2luZykge1xuICAgICAgICBjYXJkLmNvbnRhaW5lci55ID0gdGhpcy5iZWx0WTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBUaHJlZSBzb3J0aW5nIGdhdGVzIGV2ZW5seSBzcGFjZWQgYmVsb3cgdGhlIGNvbnZleW9yXG4gICAgY29uc3QgZ2F0ZUFyZWFUb3AgPSB0aGlzLmJlbHRZICsgdGhpcy5iZWx0SCAvIDIgKyAoaXNDb21wYWN0TGFuZHNjYXBlID8gMTAgOiAyMCk7XG4gICAgY29uc3QgZ2F0ZUFyZWFCb3R0b20gPSBoZWlnaHQgLSBib3R0b21TYWZlIC0gNjtcbiAgICBjb25zdCBnYXRlQXJlYUggPSBNYXRoLm1heCgxMTUsIGdhdGVBcmVhQm90dG9tIC0gZ2F0ZUFyZWFUb3ApO1xuICAgIGNvbnN0IGdhdGVDZW50ZXJZID0gTWF0aC5yb3VuZChnYXRlQXJlYVRvcCArIGdhdGVBcmVhSCAqIDAuNSk7XG5cbiAgICBjb25zdCBzaWRlUGFkID0gTWF0aC5tYXgoMTIsIE1hdGgucm91bmQod2lkdGggKiAwLjA0KSk7XG4gICAgY29uc3QgZ2FwID0gaXNQb3J0cmFpdCA/IDEwIDogMjI7XG4gICAgY29uc3QgZ2F0ZVcgPSBNYXRoLm1pbigyNjUsIE1hdGguZmxvb3IoKHdpZHRoIC0gc2lkZVBhZCAqIDIgLSBnYXAgKiAyKSAvIDMpKTtcbiAgICBjb25zdCBnYXRlSCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQoZ2F0ZUFyZWFIICogMC45MiksIDExNiwgMjEwKTtcbiAgICBjb25zdCB0b3RhbEdhdGVzVyA9IGdhdGVXICogMyArIGdhcCAqIDI7XG4gICAgY29uc3Qgc3RhcnRYID0gTWF0aC5yb3VuZCgod2lkdGggLSB0b3RhbEdhdGVzVykgLyAyICsgZ2F0ZVcgLyAyKTtcblxuICAgIGNvbnN0IGlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcblxuICAgIENBVEVHT1JJRVMuZm9yRWFjaCgoY2F0LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLmdhdGVzW2NhdF07XG4gICAgICBjb25zdCBtZXRhID0gR0FURV9NRVRBW2NhdF07XG4gICAgICBnLnggPSBzdGFydFggKyBpZHggKiAoZ2F0ZVcgKyBnYXApO1xuICAgICAgZy55ID0gZ2F0ZUNlbnRlclk7XG4gICAgICBnLncgPSBnYXRlVztcbiAgICAgIGcuaCA9IGdhdGVIO1xuICAgICAgZy5jb250YWluZXIuc2V0UG9zaXRpb24oZy54LCBnLnkpO1xuXG4gICAgICAvLyBVcGRhdGUgaW50ZXJhY3RpdmUgaGl0IGFyZWFcbiAgICAgIGlmIChnLmNvbnRhaW5lci5pbnB1dD8uaGl0QXJlYSkge1xuICAgICAgICAoZy5jb250YWluZXIuaW5wdXQuaGl0QXJlYSBhcyBQaGFzZXIuR2VvbS5SZWN0YW5nbGUpLnNldFRvKC1nYXRlVyAvIDIsIC1nYXRlSCAvIDIsIGdhdGVXLCBnYXRlSCk7XG4gICAgICB9XG5cbiAgICAgIC8vIERyYXcgd2FybSByZWNlcHRpb24gcGxhdGVcbiAgICAgIGcucGxhdGUuY2xlYXIoKTtcbiAgICAgIGcucGxhdGUuZmlsbFN0eWxlKDB4MmQxYjEyLCAwLjMyKTtcbiAgICAgIGcucGxhdGUuZmlsbFJvdW5kZWRSZWN0KC1nYXRlVyAvIDIgKyA0LCAtZ2F0ZUggLyAyICsgNiwgZ2F0ZVcsIGdhdGVILCAxNik7XG4gICAgICBnLnBsYXRlLmZpbGxTdHlsZSgweGY2ZWNkNywgMC45Mik7XG4gICAgICBnLnBsYXRlLmZpbGxSb3VuZGVkUmVjdCgtZ2F0ZVcgLyAyLCAtZ2F0ZUggLyAyLCBnYXRlVywgZ2F0ZUgsIDE2KTtcbiAgICAgIGcucGxhdGUubGluZVN0eWxlKDMsIG1ldGEuY29sb3IsIDEpO1xuICAgICAgZy5wbGF0ZS5zdHJva2VSb3VuZGVkUmVjdCgtZ2F0ZVcgLyAyLCAtZ2F0ZUggLyAyLCBnYXRlVywgZ2F0ZUgsIDE2KTtcblxuICAgICAgLy8gTGFiZWwgYmFubmVyIGJhciBhdCBib3R0b20gb2YgZ2F0ZSBwbGF0ZVxuICAgICAgY29uc3QgYmFubmVySCA9IGlzQ29tcGFjdExhbmRzY2FwZSA/IDM4IDogaXNQb3J0cmFpdCA/IDQ0IDogNDg7XG4gICAgICBnLnBsYXRlLmZpbGxTdHlsZShtZXRhLmNvbG9yLCAwLjk2KTtcbiAgICAgIGcucGxhdGUuZmlsbFJvdW5kZWRSZWN0KC1nYXRlVyAvIDIgKyA0LCBnYXRlSCAvIDIgLSBiYW5uZXJIIC0gNCwgZ2F0ZVcgLSA4LCBiYW5uZXJILCAxMSk7XG5cbiAgICAgIC8vIFNjYWxlIGdhdGUgcmFzdGVyIHNwcml0ZSB1bmlmb3JtbHkgaW5zaWRlIHVwcGVyIGJheVxuICAgICAgY29uc3QgbWF4U3ByaXRlSCA9IGdhdGVIIC0gYmFubmVySCAtIDE4O1xuICAgICAgY29uc3QgbWF4U3ByaXRlVyA9IGdhdGVXIC0gMjI7XG4gICAgICBjb25zdCB0ZXggPSB0aGlzLnRleHR1cmVzLmdldChtZXRhLnNwcml0ZUtleSkuZ2V0U291cmNlSW1hZ2UoKSBhcyBIVE1MSW1hZ2VFbGVtZW50O1xuICAgICAgY29uc3Qgc3JjVyA9IHRleD8ud2lkdGggfHwgMjU2O1xuICAgICAgY29uc3Qgc3JjSCA9IHRleD8uaGVpZ2h0IHx8IDI1NjtcbiAgICAgIC8vIGdhdGVfdGFib29zIGlzIDUxMng1MTIgd2l0aCB3aWRlciB0cmF5OyBub3JtYWxpemUgdmlzdWFsIGZpbGxcbiAgICAgIGNvbnN0IHZpc3VhbEJvb3N0ID0gY2F0ID09PSAndGFib29zJyA/IDEuMjQgOiAxLjA0O1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1pbihtYXhTcHJpdGVXIC8gc3JjVywgbWF4U3ByaXRlSCAvIHNyY0gpICogdmlzdWFsQm9vc3Q7XG4gICAgICBnLnNwcml0ZS5zZXRTY2FsZShzY2FsZSk7XG4gICAgICBnLnNwcml0ZS5zZXRQb3NpdGlvbigwLCAtYmFubmVySCAvIDIgLSAyKTtcblxuICAgICAgLy8gVGV4dCBzaXplc1xuICAgICAgY29uc3QgdGl0bGVTaXplID0gaXNQb3J0cmFpdCA/IChnYXRlVyA8IDEyMCA/IDEzIDogMTUpIDogaXNDb21wYWN0TGFuZHNjYXBlID8gMTQgOiAxODtcbiAgICAgIGNvbnN0IHN1YlNpemUgPSBpc1BvcnRyYWl0ID8gMTAgOiBpc0NvbXBhY3RMYW5kc2NhcGUgPyAxMCA6IDEyO1xuICAgICAgZy50aXRsZVRleHRcbiAgICAgICAgLnNldEZvbnRTaXplKHRpdGxlU2l6ZSlcbiAgICAgICAgLnNldFBvc2l0aW9uKDAsIGdhdGVIIC8gMiAtIGJhbm5lckggKyAoaXNDb21wYWN0TGFuZHNjYXBlID8gMTAgOiAxMykpO1xuICAgICAgZy5zdWJUZXh0XG4gICAgICAgIC5zZXRGb250U2l6ZShzdWJTaXplKVxuICAgICAgICAuc2V0UG9zaXRpb24oMCwgZ2F0ZUggLyAyIC0gKGlzQ29tcGFjdExhbmRzY2FwZSA/IDEyIDogMTQpKTtcblxuICAgICAgZy5rZXlCYWRnZVxuICAgICAgICAuc2V0UG9zaXRpb24oZ2F0ZVcgLyAyIC0gMTgsIC1nYXRlSCAvIDIgKyAxNilcbiAgICAgICAgLnNldFZpc2libGUoIWlzQ29hcnNlUG9pbnRlciAmJiBnYXRlVyA+PSAxMzApO1xuICAgIH0pO1xuXG4gICAgLy8gNS4gVHV0b3JpYWwgYmFubmVyIHBsYWNlbWVudCBhYm92ZSBjb252ZXlvclxuICAgIHRoaXMudXBkYXRlVHV0b3JpYWxWaXN1YWxzKCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRFeHBlZGl0aW9uKCk6IHZvaWQge1xuICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgYXVkaW8ucGxheVNmeCgnZGlhbG9ndWUnKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmJhZGdlcyA9IDA7XG4gICAgdGhpcy53YXZlID0gMTtcbiAgICB0aGlzLnNvcnRlZEluV2F2ZSA9IDA7XG4gICAgdGhpcy5yZXdpbmRzVXNlZCA9IDA7XG4gICAgdGhpcy5zdGFtcHMgPSBbXTtcbiAgICB0aGlzLnVubG9ja2VkQ29uY2VwdHMgPSBbJ3dlbGNvbWUnXTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5jbGVhckFjdGl2ZUNhcmRzKCk7XG4gICAgdGhpcy5sb2FkV2F2ZVF1ZXVlKDEpO1xuICAgIHRoaXMuc2hvd0NvbmNlcHQoJ3dlbGNvbWUnKTtcbiAgfVxuXG4gIHB1YmxpYyByZXN0YXJ0RXhwZWRpdGlvbigpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJ0RXhwZWRpdGlvbigpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkV2F2ZVF1ZXVlKHdhdmVOdW06IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMud2F2ZSA9IHdhdmVOdW07XG4gICAgdGhpcy5zb3J0ZWRJbldhdmUgPSAwO1xuICAgIHRoaXMud2F2ZVF1ZXVlID0gQ1VTVE9NX0NBUkRTLmZpbHRlcigoYykgPT4gYy53YXZlID09PSB3YXZlTnVtKTtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjI1O1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93Q29uY2VwdChjb25jZXB0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGNvbmNlcHQgPSBDT05DRVBUU1tjb25jZXB0SWRdO1xuICAgIGlmICghY29uY2VwdCkgcmV0dXJuO1xuICAgIGlmICghdGhpcy51bmxvY2tlZENvbmNlcHRzLmluY2x1ZGVzKGNvbmNlcHRJZCkpIHtcbiAgICAgIHRoaXMudW5sb2NrZWRDb25jZXB0cy5wdXNoKGNvbmNlcHRJZCk7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnY29uY2VwdCc7XG4gICAgYXVkaW8ucGxheVNmeCgnZGlhbG9ndWUnKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ21vZGFsOmNvbmNlcHQnLCBjb25jZXB0KTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlRGlzbWlzc0NvbmNlcHQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwgIT09ICdjb25jZXB0JykgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnbm9uZSc7XG4gICAgYXVkaW8ucGxheVNmeCgncGlja3VwJyk7XG5cbiAgICBpZiAodGhpcy5wZW5kaW5nU2NlbmFyaW9JZCkge1xuICAgICAgY29uc3Qgc2NlbmFyaW8gPSBUUkFWRUxFUl9TQ0VOQVJJT1MuZmluZCgocykgPT4gcy5pZCA9PT0gdGhpcy5wZW5kaW5nU2NlbmFyaW9JZCk7XG4gICAgICB0aGlzLnBlbmRpbmdTY2VuYXJpb0lkID0gbnVsbDtcbiAgICAgIGlmIChzY2VuYXJpbykge1xuICAgICAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ3NjZW5hcmlvJztcbiAgICAgICAgYXVkaW8ucGxheVNmeCgnZGlhbG9ndWUnKTtcbiAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCdtb2RhbDpzY2VuYXJpbycsIHNjZW5hcmlvKTtcbiAgICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTcGF3biBmaXJzdCBjYXJkIGltbWVkaWF0ZWx5IGlmIGJlbHQgaXMgZW1wdHlcbiAgICBpZiAodGhpcy5hY3RpdmVDYXJkcy5sZW5ndGggPT09IDAgJiYgdGhpcy53YXZlUXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5zcGF3bk5leHRDYXJkKCk7XG4gICAgfVxuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVEaXNtaXNzUmV3aW5kKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZU1vZGFsICE9PSAncmV3aW5kJykgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnbm9uZSc7XG4gICAgYXVkaW8ucGxheVNmeCgncGlja3VwJyk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVRvZ2dsZUpvdXJuYWwob3BlbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChvcGVuICYmIHRoaXMuYWN0aXZlTW9kYWwgPT09ICdub25lJykge1xuICAgICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdqb3VybmFsJztcbiAgICAgIGF1ZGlvLnBsYXlTZngoJ3BpY2t1cCcpO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfSBlbHNlIGlmICghb3BlbiAmJiB0aGlzLmFjdGl2ZU1vZGFsID09PSAnam91cm5hbCcpIHtcbiAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnbm9uZSc7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdwaWNrdXAnKTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlU2NlbmFyaW9Db21wbGV0ZShfc2NlbmFyaW9JZDogc3RyaW5nLCBzdGFtcFRpdGxlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc3RhbXBzLmluY2x1ZGVzKHN0YW1wVGl0bGUpKSB7XG4gICAgICB0aGlzLnN0YW1wcy5wdXNoKHN0YW1wVGl0bGUpO1xuICAgIH1cbiAgICB0aGlzLnNjb3JlICs9IDI1MDtcbiAgICB0aGlzLmJhZGdlcyArPSAxO1xuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnbm9uZSc7XG4gICAgYXVkaW8ucGxheVNmeCgnc3RhbXAnKTtcbiAgICB0aGlzLnNwYXduQ2VsZWJyYXRpb25CdXJzdCh0aGlzLnNjYWxlLndpZHRoIC8gMiwgdGhpcy5zY2FsZS5oZWlnaHQgLyAyLCAncGFzc3BvcnRfc3RhbXAnKTtcblxuICAgIHRoaXMub25NaWxlc3RvbmVTYXZlPy4odGhpcy5nZXRTbmFwc2hvdCgpKTtcblxuICAgIGlmICh0aGlzLndhdmUgPCBUT1RBTF9XQVZFUykge1xuICAgICAgY29uc3QgbmV4dFdhdmUgPSB0aGlzLndhdmUgKyAxO1xuICAgICAgdGhpcy5sb2FkV2F2ZVF1ZXVlKG5leHRXYXZlKTtcbiAgICAgIGNvbnN0IGNvbmNlcHRJZCA9IHRoaXMucGVuZGluZ0NvbmNlcHRBZnRlclNjZW5hcmlvO1xuICAgICAgdGhpcy5wZW5kaW5nQ29uY2VwdEFmdGVyU2NlbmFyaW8gPSBudWxsO1xuICAgICAgaWYgKGNvbmNlcHRJZCkge1xuICAgICAgICB0aGlzLnNob3dDb25jZXB0KGNvbmNlcHRJZCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRXhwZWRpdGlvbiBDb21wbGV0ZSFcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAndmljdG9yeSc7XG4gICAgICBhdWRpby5wbGF5U2Z4KCd2aWN0b3J5Jyk7XG4gICAgICBjb25zdCBzbmFwID0gdGhpcy5nZXRTbmFwc2hvdCgpO1xuICAgICAgdGhpcy5vbk1pbGVzdG9uZVNhdmU/LihzbmFwKTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgnbW9kYWw6dmljdG9yeScsIHNuYXApO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckFjdGl2ZUNhcmRzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmFjdGl2ZUNhcmRzKSB7XG4gICAgICBjLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlQ2FyZHMgPSBbXTtcbiAgICB0aGlzLnNlbGVjdGVkQ2FyZElkID0gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25OZXh0Q2FyZCgpOiB2b2lkIHtcbiAgICBjb25zdCBkYXRhID0gdGhpcy53YXZlUXVldWUuc2hpZnQoKTtcbiAgICBpZiAoIWRhdGEpIHJldHVybjtcblxuICAgIGNvbnN0IHcgPSB0aGlzLmNhcmRXO1xuICAgIGNvbnN0IGggPSB0aGlzLmNhcmRIO1xuICAgIGNvbnN0IHN0YXJ0WCA9IHRoaXMuYmVsdExlZnQgKyB3ICogMC40NTtcbiAgICBjb25zdCBzdGFydFkgPSB0aGlzLmJlbHRZO1xuXG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKHN0YXJ0WCwgc3RhcnRZKS5zZXREZXB0aCgyMCk7XG4gICAgY29uc3Qgc2VsZWN0UmluZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgY29uc3QgYmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgLy8gV2FybSBwYXJjaG1lbnQgY2FyZCB3aXRoIHdhbG51dCBib3JkZXJcbiAgICBiZy5maWxsU3R5bGUoMHgyYjFhMTAsIDAuMjgpO1xuICAgIGJnLmZpbGxSb3VuZGVkUmVjdCgtdyAvIDIgKyAzLCAtaCAvIDIgKyA1LCB3LCBoLCAxNCk7XG4gICAgYmcuZmlsbFN0eWxlKDB4ZmZmYWYwLCAxKTtcbiAgICBiZy5maWxsUm91bmRlZFJlY3QoLXcgLyAyLCAtaCAvIDIsIHcsIGgsIDE0KTtcbiAgICBiZy5saW5lU3R5bGUoMywgMHgzYjI4MWUsIDEpO1xuICAgIGJnLnN0cm9rZVJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCAxNCk7XG5cbiAgICAvLyBTdWJ0bGUgaW5uZXIgYW50aXF1ZSBnb2xkIHRyaW1cbiAgICBiZy5saW5lU3R5bGUoMS41LCAweGQ5YTQ0MSwgMC42NSk7XG4gICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QoLXcgLyAyICsgNSwgLWggLyAyICsgNSwgdyAtIDEwLCBoIC0gMTAsIDEwKTtcblxuICAgIC8vIEljb24gb24gbGVmdFxuICAgIGNvbnN0IGljb25TaXplID0gTWF0aC5taW4oNzIsIE1hdGgucm91bmQoaCAqIDAuNjIpKTtcbiAgICBjb25zdCBpY29uWCA9IC13IC8gMiArIGljb25TaXplICogMC41NiArIDEwO1xuICAgIGNvbnN0IGljb24gPSB0aGlzLmFkZC5pbWFnZShpY29uWCwgMCwgZGF0YS5pY29uKS5zZXREaXNwbGF5U2l6ZShpY29uU2l6ZSwgaWNvblNpemUpO1xuXG4gICAgLy8gVGV4dCBjb2x1bW4gb24gcmlnaHRcbiAgICBjb25zdCB0ZXh0TGVmdCA9IGljb25YICsgaWNvblNpemUgKiAwLjUgKyAxMDtcbiAgICBjb25zdCB0ZXh0V3JhcFcgPSBNYXRoLm1heCg4MiwgdyAvIDIgLSB0ZXh0TGVmdCAtIDEwKTtcblxuICAgIGNvbnN0IHJlZ2lvblRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQodGV4dExlZnQsIC1oIC8gMiArIChoIDwgMTA1ID8gMTAgOiAxNCksIGRhdGEucmVnaW9uLnRvVXBwZXJDYXNlKCksIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYUJvZHksIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogaCA8IDEwNSA/ICcxMHB4JyA6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjMWU2ZjczJyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwKTtcblxuICAgIGNvbnN0IHRpdGxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh0ZXh0TGVmdCwgLWggLyAyICsgKGggPCAxMDUgPyAyNCA6IDMwKSwgZGF0YS50aXRsZSwge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWxEaXNwbGF5LCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiBoIDwgMTA1ID8gJzEzcHgnIDogJzE1LjVweCcsXG4gICAgICAgIGNvbG9yOiAnIzNiMjgxZScsXG4gICAgICAgIHdvcmRXcmFwOiB7IHdpZHRoOiB0ZXh0V3JhcFcgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDApO1xuXG4gICAgY29uc3QgZGVzY1kgPSBNYXRoLm1pbihoIC8gMiAtIChoIDwgMTA1ID8gMjggOiAzNCksIHRpdGxlVGV4dC55ICsgdGl0bGVUZXh0LmhlaWdodCArIDUpO1xuICAgIGNvbnN0IGRlc2NUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHRleHRMZWZ0LCBkZXNjWSwgZGF0YS5zaG9ydERlc2MsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYUJvZHksIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogaCA8IDEwNSA/ICcxMHB4JyA6ICcxMS41cHgnLFxuICAgICAgICBjb2xvcjogJyM2YjRkM2InLFxuICAgICAgICB3b3JkV3JhcDogeyB3aWR0aDogdGV4dFdyYXBXIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwKTtcblxuICAgIGNvbnRhaW5lci5hZGQoW3NlbGVjdFJpbmcsIGJnLCBpY29uLCByZWdpb25UZXh0LCB0aXRsZVRleHQsIGRlc2NUZXh0XSk7XG4gICAgY29udGFpbmVyLnNldFNpemUodywgaCk7XG4gICAgY29udGFpbmVyLnNldEludGVyYWN0aXZlKHsgZHJhZ2dhYmxlOiB0cnVlLCB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuXG4gICAgY29udGFpbmVyLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuYWN0aXZlTW9kYWwgIT09ICdub25lJykgcmV0dXJuO1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2VsZWN0ZWRDYXJkSWQgPSBkYXRhLmlkO1xuICAgICAgdGhpcy5yZWZyZXNoU2VsZWN0aW9uUmluZ3MoKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGNhcmQ6IEFjdGl2ZUNhcmQgPSB7XG4gICAgICBkYXRhLFxuICAgICAgY29udGFpbmVyLFxuICAgICAgYmcsXG4gICAgICBzZWxlY3RSaW5nLFxuICAgICAgaWNvbixcbiAgICAgIHJlZ2lvblRleHQsXG4gICAgICB0aXRsZVRleHQsXG4gICAgICBkZXNjVGV4dCxcbiAgICAgIHdpZHRoOiB3LFxuICAgICAgaGVpZ2h0OiBoLFxuICAgICAgaXNEcmFnZ2luZzogZmFsc2UsXG4gICAgICBpc1Jld2luZGluZzogZmFsc2UsXG4gICAgICBiZWx0WDogc3RhcnRYLFxuICAgICAgYmVsdFk6IHN0YXJ0WSxcbiAgICB9O1xuXG4gICAgdGhpcy5hY3RpdmVDYXJkcy5wdXNoKGNhcmQpO1xuICAgIGlmICghdGhpcy5zZWxlY3RlZENhcmRJZCkge1xuICAgICAgdGhpcy5zZWxlY3RlZENhcmRJZCA9IGRhdGEuaWQ7XG4gICAgfVxuXG4gICAgLy8gUG9wLWluIGVudHJhbmNlXG4gICAgY29udGFpbmVyLnNldFNjYWxlKDAuNzUpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7IHRhcmdldHM6IGNvbnRhaW5lciwgc2NhbGU6IDEsIGR1cmF0aW9uOiAyMjAsIGVhc2U6ICdCYWNrLmVhc2VPdXQnIH0pO1xuICAgIHRoaXMucmVmcmVzaFNlbGVjdGlvblJpbmdzKCk7XG4gICAgdGhpcy51cGRhdGVUdXRvcmlhbFZpc3VhbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaFNlbGVjdGlvblJpbmdzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgY2FyZCBvZiB0aGlzLmFjdGl2ZUNhcmRzKSB7XG4gICAgICBjYXJkLnNlbGVjdFJpbmcuY2xlYXIoKTtcbiAgICAgIGlmIChjYXJkLmRhdGEuaWQgPT09IHRoaXMuc2VsZWN0ZWRDYXJkSWQpIHtcbiAgICAgICAgY2FyZC5zZWxlY3RSaW5nLmxpbmVTdHlsZSg0LCAweGQ5YTQ0MSwgMC45NSk7XG4gICAgICAgIGNhcmQuc2VsZWN0UmluZy5zdHJva2VSb3VuZGVkUmVjdChcbiAgICAgICAgICAtY2FyZC53aWR0aCAvIDIgLSA1LFxuICAgICAgICAgIC1jYXJkLmhlaWdodCAvIDIgLSA1LFxuICAgICAgICAgIGNhcmQud2lkdGggKyAxMCxcbiAgICAgICAgICBjYXJkLmhlaWdodCArIDEwLFxuICAgICAgICAgIDE3XG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5kR2F0ZUF0KHg6IG51bWJlciwgeTogbnVtYmVyKTogR2F0ZVZpc3VhbCB8IG51bGwge1xuICAgIGZvciAoY29uc3QgY2F0IG9mIENBVEVHT1JJRVMpIHtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLmdhdGVzW2NhdF07XG4gICAgICBpZiAoXG4gICAgICAgIHggPj0gZy54IC0gZy53IC8gMiAtIDE0ICYmXG4gICAgICAgIHggPD0gZy54ICsgZy53IC8gMiArIDE0ICYmXG4gICAgICAgIHkgPj0gZy55IC0gZy5oIC8gMiAtIDE0ICYmXG4gICAgICAgIHkgPD0gZy55ICsgZy5oIC8gMiArIDE0XG4gICAgICApIHtcbiAgICAgICAgcmV0dXJuIGc7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWdobGlnaHRIb3ZlcmVkR2F0ZSh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGhvdmVyZWQgPSB0aGlzLmZpbmRHYXRlQXQoeCwgeSk7XG4gICAgZm9yIChjb25zdCBjYXQgb2YgQ0FURUdPUklFUykge1xuICAgICAgY29uc3QgZyA9IHRoaXMuZ2F0ZXNbY2F0XTtcbiAgICAgIGcuZ2xvdy5jbGVhcigpO1xuICAgICAgaWYgKGhvdmVyZWQgJiYgaG92ZXJlZC5jYXRlZ29yeSA9PT0gY2F0KSB7XG4gICAgICAgIGcuZ2xvdy5saW5lU3R5bGUoNiwgMHhkOWE0NDEsIDAuOTUpO1xuICAgICAgICBnLmdsb3cuc3Ryb2tlUm91bmRlZFJlY3QoLWcudyAvIDIgLSA2LCAtZy5oIC8gMiAtIDYsIGcudyArIDEyLCBnLmggKyAxMiwgMjApO1xuICAgICAgICBnLmNvbnRhaW5lci5zZXRTY2FsZSgxLjA0KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGcuY29udGFpbmVyLnNldFNjYWxlKDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJHYXRlSGlnaGxpZ2h0cygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGNhdCBvZiBDQVRFR09SSUVTKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5nYXRlc1tjYXRdO1xuICAgICAgZy5nbG93LmNsZWFyKCk7XG4gICAgICBnLmNvbnRhaW5lci5zZXRTY2FsZSgxKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc29ydEFjdGl2ZUNhcmQoY2F0ZWdvcnk6IE5vcm1DYXRlZ29yeSk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuYWN0aXZlTW9kYWwgIT09ICdub25lJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmFjdGl2ZUNhcmRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgbGV0IGNhcmQgPSB0aGlzLmFjdGl2ZUNhcmRzLmZpbmQoKGMpID0+IGMuZGF0YS5pZCA9PT0gdGhpcy5zZWxlY3RlZENhcmRJZCAmJiAhYy5pc1Jld2luZGluZyk7XG4gICAgaWYgKCFjYXJkKSB7XG4gICAgICAvLyBQaWNrIHRoZSBmdXJ0aGVzdC1yaWdodCBhY3RpdmUgY2FyZCBvbiB0aGUgY29udmV5b3JcbiAgICAgIGNvbnN0IGVsaWdpYmxlID0gdGhpcy5hY3RpdmVDYXJkcy5maWx0ZXIoKGMpID0+ICFjLmlzUmV3aW5kaW5nKTtcbiAgICAgIGlmIChlbGlnaWJsZS5sZW5ndGggPT09IDApIHJldHVybiBmYWxzZTtcbiAgICAgIGVsaWdpYmxlLnNvcnQoKGEsIGIpID0+IGIuYmVsdFggLSBhLmJlbHRYKTtcbiAgICAgIGNhcmQgPSBlbGlnaWJsZVswXTtcbiAgICB9XG5cbiAgICBjb25zdCBnYXRlID0gdGhpcy5nYXRlc1tjYXRlZ29yeV07XG4gICAgY2FyZC5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgY2FyZC5jb250YWluZXIuc2V0RGVwdGgoNDApO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBjYXJkLmNvbnRhaW5lcixcbiAgICAgIHg6IGdhdGUueCxcbiAgICAgIHk6IGdhdGUueSAtIDEyLFxuICAgICAgc2NhbGU6IDAuODUsXG4gICAgICBkdXJhdGlvbjogMTYwLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZUluT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5ldmFsdWF0ZVNvcnQoY2FyZCEsIGNhdGVnb3J5KTtcbiAgICAgIH0sXG4gICAgfSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIGV2YWx1YXRlU29ydChjYXJkOiBBY3RpdmVDYXJkLCBjaG9zZW5HYXRlOiBOb3JtQ2F0ZWdvcnkpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlQ2FyZHMuaW5jbHVkZXMoY2FyZCkpIHJldHVybjtcbiAgICBjb25zdCBnYXRlID0gdGhpcy5nYXRlc1tjaG9zZW5HYXRlXTtcblxuICAgIGlmIChjYXJkLmRhdGEuY2F0ZWdvcnkgPT09IGNob3NlbkdhdGUpIHtcbiAgICAgIC8vIENPUlJFQ1QgU09SVCFcbiAgICAgIGF1ZGlvLnBsYXlTZngoJ2NvcnJlY3QnKTtcbiAgICAgIGF1ZGlvLnBsYXlTZngoJ2JhZGdlX3NwaW4nLCB7IHZvbHVtZTogMC42IH0pO1xuXG4gICAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICAgIHRoaXMuYmFkZ2VzICs9IDE7XG4gICAgICB0aGlzLnNvcnRlZEluV2F2ZSArPSAxO1xuICAgICAgaWYgKGNhcmQuZGF0YS5pc1R1dG9yaWFsKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwICs9IDE7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlbW92ZSBjYXJkIGNsZWFubHlcbiAgICAgIHRoaXMuYWN0aXZlQ2FyZHMgPSB0aGlzLmFjdGl2ZUNhcmRzLmZpbHRlcigoYykgPT4gYyAhPT0gY2FyZCk7XG4gICAgICBjYXJkLmNvbnRhaW5lci5kZXN0cm95KCk7XG5cbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkQ2FyZElkID09PSBjYXJkLmRhdGEuaWQpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZENhcmRJZCA9IHRoaXMuYWN0aXZlQ2FyZHNbMF0/LmRhdGEuaWQgPz8gbnVsbDtcbiAgICAgICAgdGhpcy5yZWZyZXNoU2VsZWN0aW9uUmluZ3MoKTtcbiAgICAgIH1cblxuICAgICAgLy8gR2F0ZSBib3VuY2UgJiBzcGlubmluZyBnbG93aW5nIGNvbXBhc3MgYmFkZ2UhXG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBnYXRlLmNvbnRhaW5lcixcbiAgICAgICAgc2NhbGU6IDEuMDksXG4gICAgICAgIGR1cmF0aW9uOiAxMTAsXG4gICAgICAgIHlveW86IHRydWUsXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLnNwYXduQ2VsZWJyYXRpb25CdXJzdChnYXRlLngsIGdhdGUueSAtIDI2LCAnY29tcGFzc19iYWRnZScpO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChnYXRlLngsIGdhdGUueSAtIDU0LCAnKzEwMCBcdTIwMjIgQ29tcGFzcyBCYWRnZSEnLCAnI2ZmZmFmMCcsIEdBVEVfTUVUQVtjaG9zZW5HYXRlXS5oZXgpO1xuXG4gICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVmlzdWFscygpO1xuICAgICAgdGhpcy5jaGVja1dhdmVDb21wbGV0ZSgpO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEdFTlRMRSBSRVdJTkQgU0FGRVRZIE5FVCFcbiAgICAgIHRoaXMudHJpZ2dlckdlbnRsZVJld2luZChjYXJkLCBjaG9zZW5HYXRlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJHZW50bGVSZXdpbmQoY2FyZDogQWN0aXZlQ2FyZCwgY2hvc2VuR2F0ZTogTm9ybUNhdGVnb3J5IHwgJ21pc3NlZCcpOiB2b2lkIHtcbiAgICBpZiAoY2FyZC5pc1Jld2luZGluZykgcmV0dXJuO1xuICAgIGNhcmQuaXNSZXdpbmRpbmcgPSB0cnVlO1xuICAgIHRoaXMucmV3aW5kc1VzZWQgKz0gMTtcbiAgICB0aGlzLmJlbHRSZXdpbmRUaW1lciA9IDAuNTU7XG4gICAgYXVkaW8ucGxheVNmeCgncmV3aW5kJyk7XG5cbiAgICBjb25zdCBzYWZlWCA9IHRoaXMuYmVsdExlZnQgKyBjYXJkLndpZHRoICogMC41NTtcbiAgICBjYXJkLmJlbHRYID0gc2FmZVg7XG4gICAgY2FyZC5iZWx0WSA9IHRoaXMuYmVsdFk7XG4gICAgY2FyZC5jb250YWluZXIuc2V0RGVwdGgoMjApO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGNhcmQuY29udGFpbmVyLFxuICAgICAgeDogc2FmZVgsXG4gICAgICB5OiB0aGlzLmJlbHRZLFxuICAgICAgc2NhbGU6IDEsXG4gICAgICBkdXJhdGlvbjogNDIwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICBjYXJkLmlzUmV3aW5kaW5nID0gZmFsc2U7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5zZWxlY3RlZENhcmRJZCA9IGNhcmQuZGF0YS5pZDtcbiAgICB0aGlzLnJlZnJlc2hTZWxlY3Rpb25SaW5ncygpO1xuICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAncmV3aW5kJztcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ21vZGFsOnJld2luZCcsIHsgY2FyZDogY2FyZC5kYXRhLCBjaG9zZW5HYXRlIH0pO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1dhdmVDb21wbGV0ZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy53YXZlUXVldWUubGVuZ3RoID4gMCB8fCB0aGlzLmFjdGl2ZUNhcmRzLmxlbmd0aCA+IDApIHtcbiAgICAgIC8vIFNwYXduIG5leHQgY2FyZCBzb29uZXIgaWYgYmVsdCBpcyBlbXB0eVxuICAgICAgaWYgKHRoaXMuYWN0aXZlQ2FyZHMubGVuZ3RoID09PSAwICYmIHRoaXMud2F2ZVF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy5zcGF3blRpbWVyID0gMC4yNTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBBbGwgY2FyZHMgaW4gY3VycmVudCB3YXZlIHNvcnRlZCEgVHJpZ2dlciB0cmF2ZWxlciBzY2VuYXJpby5cbiAgICBjb25zdCBzY2VuYXJpbyA9IFRSQVZFTEVSX1NDRU5BUklPUy5maW5kKChzKSA9PiBzLmFmdGVyV2F2ZSA9PT0gdGhpcy53YXZlKTtcbiAgICBpZiAoIXNjZW5hcmlvKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy53YXZlID09PSAxKSB7XG4gICAgICB0aGlzLnBlbmRpbmdTY2VuYXJpb0lkID0gc2NlbmFyaW8uaWQ7XG4gICAgICB0aGlzLnBlbmRpbmdDb25jZXB0QWZ0ZXJTY2VuYXJpbyA9ICdzYW5jdGlvbnMnO1xuICAgICAgdGhpcy5zaG93Q29uY2VwdCgncmVsYXRpdmlzbScpO1xuICAgIH0gZWxzZSBpZiAodGhpcy53YXZlID09PSAyKSB7XG4gICAgICB0aGlzLnBlbmRpbmdDb25jZXB0QWZ0ZXJTY2VuYXJpbyA9ICdzb2NpYWxpemF0aW9uJztcbiAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSAnc2NlbmFyaW8nO1xuICAgICAgYXVkaW8ucGxheVNmeCgnZGlhbG9ndWUnKTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgnbW9kYWw6c2NlbmFyaW8nLCBzY2VuYXJpbyk7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wZW5kaW5nQ29uY2VwdEFmdGVyU2NlbmFyaW8gPSBudWxsO1xuICAgICAgdGhpcy5hY3RpdmVNb2RhbCA9ICdzY2VuYXJpbyc7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdkaWFsb2d1ZScpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCdtb2RhbDpzY2VuYXJpbycsIHNjZW5hcmlvKTtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25DZWxlYnJhdGlvbkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCB0ZXh0dXJlS2V5OiBzdHJpbmcpOiB2b2lkIHtcbiAgICAvLyBTcGlubmluZywgZ2xvd2luZyBDdWx0dXJhbC1Db21wYXNzIEJhZGdlIG9yIFBhc3Nwb3J0IFN0YW1wXG4gICAgY29uc3QgZ2xvd1JpbmcgPSB0aGlzLmFkZC5jaXJjbGUoeCwgeSwgNDIsIDB4ZjdkMjc0LCAwLjU1KS5zZXREZXB0aCg0OCk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGdsb3dSaW5nLFxuICAgICAgc2NhbGU6IDIuMSxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDY4MCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IGdsb3dSaW5nLmRlc3Ryb3koKSxcbiAgICB9KTtcblxuICAgIGNvbnN0IGJhZGdlID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwgdGV4dHVyZUtleSkuc2V0RGlzcGxheVNpemUoNzgsIDc4KS5zZXREZXB0aCg1MCkuc2V0U2NhbGUoMC4yNSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGJhZGdlLFxuICAgICAgc2NhbGU6IDAuNDQsXG4gICAgICBhbmdsZTogMzYwLFxuICAgICAgeTogeSAtIDM0LFxuICAgICAgZHVyYXRpb246IDYyMCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IGJhZGdlLFxuICAgICAgICAgIGFscGhhOiAwLFxuICAgICAgICAgIHk6IHkgLSA2MixcbiAgICAgICAgICBkdXJhdGlvbjogMzYwLFxuICAgICAgICAgIG9uQ29tcGxldGU6ICgpID0+IGJhZGdlLmRlc3Ryb3koKSxcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgLy8gV2FybSBjb25mZXR0aSBkb3RzXG4gICAgY29uc3QgY29sb3JzID0gWzB4ZDlhNDQxLCAweDFlNmY3MywgMHhjODVhMzIsIDB4ZmZmYWYwXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEyOyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gMTI7XG4gICAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguQmV0d2VlbigzNiwgNzgpO1xuICAgICAgY29uc3QgZG90ID0gdGhpcy5hZGQuY2lyY2xlKHgsIHksIFBoYXNlci5NYXRoLkJldHdlZW4oMywgNiksIGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0sIDEpLnNldERlcHRoKDQ5KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGRvdCxcbiAgICAgICAgeDogeCArIE1hdGguY29zKGFuZykgKiBkaXN0LFxuICAgICAgICB5OiB5ICsgTWF0aC5zaW4oYW5nKSAqIGRpc3QgLSAxNCxcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIHNjYWxlOiAwLjIsXG4gICAgICAgIGR1cmF0aW9uOiA1NjAsXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBkb3QuZGVzdHJveSgpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgbGFiZWw6IHN0cmluZywgY29sb3I6IHN0cmluZywgYmdDb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIGxhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFCb2R5LCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6IGJnQ29sb3IsXG4gICAgICAgIHBhZGRpbmc6IHsgbGVmdDogMTAsIHJpZ2h0OiAxMCwgdG9wOiA0LCBib3R0b206IDQgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCg1NSk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdHh0LFxuICAgICAgeTogeSAtIDQyLFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogOTUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdHh0LmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHV0b3JpYWxWaXN1YWxzKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxHdWlkZUdmeC5jbGVhcigpO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJCZy5jbGVhcigpO1xuXG4gICAgY29uc3QgdHV0Q2FyZCA9IHRoaXMuYWN0aXZlQ2FyZHMuZmluZCgoYykgPT4gYy5kYXRhLmlzVHV0b3JpYWwpO1xuICAgIGlmICghdHV0Q2FyZCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuYWN0aXZlTW9kYWwgIT09ICdub25lJykge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lclRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgaGludCA9IHR1dENhcmQuZGF0YS50dXRvcmlhbEhpbnQgPz8gJyc7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaXNDb21wYWN0ID0gdGhpcy5zY2FsZS5oZWlnaHQgPCA0NjA7XG4gICAgY29uc3QgYmFubmVyVyA9IE1hdGgubWluKDY4MCwgdyAtIDI4KTtcbiAgICBjb25zdCBiYW5uZXJZID0gTWF0aC5tYXgoaXNDb21wYWN0ID8gNTQgOiA3NCwgdGhpcy5iZWx0WSAtIHRoaXMuYmVsdEggLyAyIC0gKGlzQ29tcGFjdCA/IDIwIDogMjgpKTtcblxuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJUZXh0XG4gICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzEycHgnIDogJzE0cHgnKVxuICAgICAgLnNldFdvcmRXcmFwV2lkdGgoYmFubmVyVyAtIDI2KVxuICAgICAgLnNldFRleHQoaGludClcbiAgICAgIC5zZXRQb3NpdGlvbih3IC8gMiwgYmFubmVyWSlcbiAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuXG4gICAgY29uc3QgYkggPSBNYXRoLm1heCgzMCwgdGhpcy50dXRvcmlhbEJhbm5lclRleHQuaGVpZ2h0ICsgMTIpO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJCZy5maWxsU3R5bGUoMHgyYjFkMTUsIDAuOSk7XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lckJnLmZpbGxSb3VuZGVkUmVjdCh3IC8gMiAtIGJhbm5lclcgLyAyLCBiYW5uZXJZIC0gYkggLyAyLCBiYW5uZXJXLCBiSCwgMTIpO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJCZy5saW5lU3R5bGUoMiwgMHhkOWE0NDEsIDAuOTUpO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXJCZy5zdHJva2VSb3VuZGVkUmVjdCh3IC8gMiAtIGJhbm5lclcgLyAyLCBiYW5uZXJZIC0gYkggLyAyLCBiYW5uZXJXLCBiSCwgMTIpO1xuXG4gICAgLy8gSGlnaGxpZ2h0IHRhcmdldCBnYXRlIHdpdGggcHVsc2luZyBnb2xkZW4gaGFsbyAmIGd1aWRlIGxpbmVcbiAgICBjb25zdCB0YXJnZXRHYXRlID0gdGhpcy5nYXRlc1t0dXRDYXJkLmRhdGEuY2F0ZWdvcnldO1xuICAgIGNvbnN0IHB1bHNlID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLnRpbWUubm93ICogMC4wMDYpO1xuICAgIHRoaXMudHV0b3JpYWxHdWlkZUdmeC5saW5lU3R5bGUoNSwgMHhmMmMxNGUsIHB1bHNlKTtcbiAgICB0aGlzLnR1dG9yaWFsR3VpZGVHZnguc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICB0YXJnZXRHYXRlLnggLSB0YXJnZXRHYXRlLncgLyAyIC0gNyxcbiAgICAgIHRhcmdldEdhdGUueSAtIHRhcmdldEdhdGUuaCAvIDIgLSA3LFxuICAgICAgdGFyZ2V0R2F0ZS53ICsgMTQsXG4gICAgICB0YXJnZXRHYXRlLmggKyAxNCxcbiAgICAgIDIwXG4gICAgKTtcblxuICAgIC8vIFN1YnRsZSBndWlkaW5nIGxpbmUgZnJvbSBjYXJkIHRvIHRhcmdldCBnYXRlXG4gICAgdGhpcy50dXRvcmlhbEd1aWRlR2Z4LmxpbmVTdHlsZSgzLCAweGYyYzE0ZSwgMC43MiAqIHB1bHNlKTtcbiAgICB0aGlzLnR1dG9yaWFsR3VpZGVHZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy50dXRvcmlhbEd1aWRlR2Z4Lm1vdmVUbyh0dXRDYXJkLmNvbnRhaW5lci54LCB0dXRDYXJkLmNvbnRhaW5lci55ICsgdHV0Q2FyZC5oZWlnaHQgLyAyKTtcbiAgICB0aGlzLnR1dG9yaWFsR3VpZGVHZngubGluZVRvKHRhcmdldEdhdGUueCwgdGFyZ2V0R2F0ZS55IC0gdGFyZ2V0R2F0ZS5oIC8gMiAtIDgpO1xuICAgIHRoaXMudHV0b3JpYWxHdWlkZUdmeC5zdHJva2VQYXRoKCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmlzUGF1c2VkKSByZXR1cm47XG5cbiAgICAvLyBHZW50bGUgYW1iaWVudCBjb252ZXlvciBtb3Rpb24gb24gVGl0bGUgc2NyZWVuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmNvbnZleW9yQmVsdC50aWxlUG9zaXRpb25YIC09IDI4ICogZHRTZWM7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIEJyaWVmIHZpc3VhbCByZXdpbmQgYW5pbWF0aW9uIG9uIGJlbHRcbiAgICBpZiAodGhpcy5iZWx0UmV3aW5kVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmJlbHRSZXdpbmRUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuYmVsdFJld2luZFRpbWVyIC0gZHRTZWMpO1xuICAgICAgdGhpcy5jb252ZXlvckJlbHQudGlsZVBvc2l0aW9uWCArPSAxMTAgKiBkdFNlYztcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCAhPT0gJ25vbmUnKSByZXR1cm47XG5cbiAgICAvLyBUdXRvcmlhbCBjYXJkIGdlbnRseSBwYXVzZXMgbmVhciBjZW50ZXIgc28gc3R1ZGVudHMgY2FuIHJlYWQgd2l0aG91dCBzdHJlc3NcbiAgICBjb25zdCBoYXNUdXRvcmlhbENhcmQgPSB0aGlzLmFjdGl2ZUNhcmRzLnNvbWUoKGMpID0+IGMuZGF0YS5pc1R1dG9yaWFsKTtcbiAgICBjb25zdCBjZW50ZXJTdG9wWCA9IHRoaXMuc2NhbGUud2lkdGggKiAwLjU7XG4gICAgY29uc3QgYmFzZVNwZWVkID0gdGhpcy53YXZlID09PSAxID8gNDggOiB0aGlzLndhdmUgPT09IDIgPyA2MiA6IDc2O1xuXG4gICAgbGV0IGFueU1vdmluZyA9IGZhbHNlO1xuICAgIGZvciAoY29uc3QgY2FyZCBvZiB0aGlzLmFjdGl2ZUNhcmRzKSB7XG4gICAgICBpZiAoY2FyZC5pc0RyYWdnaW5nIHx8IGNhcmQuaXNSZXdpbmRpbmcpIGNvbnRpbnVlO1xuXG4gICAgICBpZiAoY2FyZC5kYXRhLmlzVHV0b3JpYWwgJiYgY2FyZC5iZWx0WCA+PSBjZW50ZXJTdG9wWCkge1xuICAgICAgICAvLyBIb2xkIGdlbnRseSBhdCBjZW50ZXIgZHVyaW5nIGd1aWRlZCB0dXRvcmlhbFxuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgY2FyZC5iZWx0WCArPSBiYXNlU3BlZWQgKiBkdFNlYztcbiAgICAgIGNhcmQuY29udGFpbmVyLnggPSBjYXJkLmJlbHRYO1xuICAgICAgY2FyZC5jb250YWluZXIueSA9IGNhcmQuYmVsdFk7XG4gICAgICBhbnlNb3ZpbmcgPSB0cnVlO1xuXG4gICAgICAvLyBSZWFjaGVkIGVuZCBvZiBjb252ZXlvciB3aXRob3V0IGJlaW5nIHNvcnRlZCAtPiBnZW50bGUgcmV3aW5kIVxuICAgICAgaWYgKGNhcmQuYmVsdFggKyBjYXJkLndpZHRoICogMC40MiA+PSB0aGlzLmJlbHRSaWdodCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJHZW50bGVSZXdpbmQoY2FyZCwgJ21pc3NlZCcpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGFueU1vdmluZykge1xuICAgICAgdGhpcy5jb252ZXlvckJlbHQudGlsZVBvc2l0aW9uWCAtPSBiYXNlU3BlZWQgKiBkdFNlYztcbiAgICAgIHRoaXMudGlja1RpbWVyICs9IGR0U2VjO1xuICAgICAgaWYgKHRoaXMudGlja1RpbWVyID49IDEuMTUpIHtcbiAgICAgICAgdGhpcy50aWNrVGltZXIgPSAwO1xuICAgICAgICBhdWRpby5wbGF5U2Z4KCd0aWNrJywgeyB2b2x1bWU6IDAuMjUgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gbmV4dCBjYXJkIHdoZW4gc3BhY2luZyBhbGxvd3MgKG5ldmVyIHNwYXduIGEgc2Vjb25kIGNhcmQgZHVyaW5nIGd1aWRlZCB0dXRvcmlhbClcbiAgICBpZiAodGhpcy53YXZlUXVldWUubGVuZ3RoID4gMCAmJiAhaGFzVHV0b3JpYWxDYXJkKSB7XG4gICAgICBjb25zdCBtYXhDb25jdXJyZW50ID0gdGhpcy53YXZlID09PSAxID8gMSA6IDI7XG4gICAgICBpZiAodGhpcy5hY3RpdmVDYXJkcy5sZW5ndGggPCBtYXhDb25jdXJyZW50KSB7XG4gICAgICAgIGNvbnN0IGxlZnRtb3N0ID0gdGhpcy5hY3RpdmVDYXJkcy5yZWR1Y2UoXG4gICAgICAgICAgKG1pblgsIGMpID0+IE1hdGgubWluKG1pblgsIGMuYmVsdFgpLFxuICAgICAgICAgIE51bWJlci5QT1NJVElWRV9JTkZJTklUWVxuICAgICAgICApO1xuICAgICAgICBjb25zdCBtaW5HYXAgPSB0aGlzLmNhcmRXICsgNzY7XG4gICAgICAgIGlmICh0aGlzLmFjdGl2ZUNhcmRzLmxlbmd0aCA9PT0gMCB8fCBsZWZ0bW9zdCAtIHRoaXMuYmVsdExlZnQgPiBtaW5HYXApIHtcbiAgICAgICAgICB0aGlzLnNwYXduVGltZXIgLT0gZHRTZWM7XG4gICAgICAgICAgaWYgKHRoaXMuc3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICAgICAgICB0aGlzLnNwYXduTmV4dENhcmQoKTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25UaW1lciA9IHRoaXMud2F2ZSA9PT0gMiA/IDIuNCA6IDEuOTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoaGFzVHV0b3JpYWxDYXJkKSB7XG4gICAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVmlzdWFscygpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHRTZWMgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHRTZWMpO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEh1ZFNuYXBzaG90IHtcbiAgICBjb25zdCB0b3RhbEluV2F2ZSA9IENVU1RPTV9DQVJEUy5maWx0ZXIoKGMpID0+IGMud2F2ZSA9PT0gdGhpcy53YXZlKS5sZW5ndGg7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGJhZGdlczogdGhpcy5iYWRnZXMsXG4gICAgICB3YXZlOiB0aGlzLndhdmUsXG4gICAgICB0b3RhbFdhdmVzOiBUT1RBTF9XQVZFUyxcbiAgICAgIHNvcnRlZEluV2F2ZTogdGhpcy5zb3J0ZWRJbldhdmUsXG4gICAgICB0b3RhbEluV2F2ZSxcbiAgICAgIHN0YW1wczogWy4uLnRoaXMuc3RhbXBzXSxcbiAgICAgIHJld2luZHNVc2VkOiB0aGlzLnJld2luZHNVc2VkLFxuICAgICAgdW5sb2NrZWRDb25jZXB0czogWy4uLnRoaXMudW5sb2NrZWRDb25jZXB0c10sXG4gICAgICBpc1BhdXNlZDogdGhpcy5pc1BhdXNlZCxcbiAgICAgIGFjdGl2ZU1vZGFsOiB0aGlzLmFjdGl2ZU1vZGFsLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdldEFjdGl2ZUNhcmRJZCgpOiBzdHJpbmcgfCBudWxsIHtcbiAgICByZXR1cm4gdGhpcy5hY3RpdmVDYXJkc1swXT8uZGF0YS5pZCA/PyBudWxsO1xuICB9XG5cbiAgcHVibGljIGdldFNlbGVjdGVkQ2FyZElkKCk6IHN0cmluZyB8IG51bGwge1xuICAgIHJldHVybiB0aGlzLnNlbGVjdGVkQ2FyZElkO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzUGF1c2VkID0gcGF1c2VkO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHVibGljIGFkdmFuY2VBY3RpdmVNb2RhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ2NvbmNlcHQnKSB0aGlzLmhhbmRsZURpc21pc3NDb25jZXB0KCk7XG4gICAgZWxzZSBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ3Jld2luZCcpIHRoaXMuaGFuZGxlRGlzbWlzc1Jld2luZCgpO1xuICAgIGVsc2UgaWYgKHRoaXMuYWN0aXZlTW9kYWwgPT09ICdqb3VybmFsJykgdGhpcy5oYW5kbGVUb2dnbGVKb3VybmFsKGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdEh1ZCgpOiB2b2lkIHtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ2h1ZDp1cGRhdGUnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBDb25jZXB0UG9wdXBEYXRhLFxuICBDdXN0b21DYXJkRGF0YSxcbiAgTm9ybUNhdGVnb3J5LFxuICBUcmF2ZWxlclNjZW5hcmlvRGF0YSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgR0FURV9NRVRBOiBSZWNvcmQ8XG4gIE5vcm1DYXRlZ29yeSxcbiAge1xuICAgIHRpdGxlOiBzdHJpbmc7XG4gICAgc3VidGl0bGU6IHN0cmluZztcbiAgICBrZXlIaW50OiBzdHJpbmc7XG4gICAgY29sb3I6IG51bWJlcjtcbiAgICBoZXg6IHN0cmluZztcbiAgICBzcHJpdGVLZXk6IHN0cmluZztcbiAgfVxuPiA9IHtcbiAgZm9sa3dheXM6IHtcbiAgICB0aXRsZTogJ0ZPTEtXQVlTJyxcbiAgICBzdWJ0aXRsZTogJ1BvbGl0ZSBIYWJpdHMnLFxuICAgIGtleUhpbnQ6ICcxJyxcbiAgICBjb2xvcjogMHgxZTZmNzMsXG4gICAgaGV4OiAnIzFlNmY3MycsXG4gICAgc3ByaXRlS2V5OiAnZ2F0ZV9mb2xrd2F5cycsXG4gIH0sXG4gIG1vcmVzOiB7XG4gICAgdGl0bGU6ICdNT1JFUycsXG4gICAgc3VidGl0bGU6ICdNb3JhbCBDb2RlcycsXG4gICAga2V5SGludDogJzInLFxuICAgIGNvbG9yOiAweGMyOGIyOSxcbiAgICBoZXg6ICcjOWM2ZjFjJyxcbiAgICBzcHJpdGVLZXk6ICdnYXRlX21vcmVzJyxcbiAgfSxcbiAgdGFib29zOiB7XG4gICAgdGl0bGU6ICdUQUJPT1MnLFxuICAgIHN1YnRpdGxlOiAnU3RyaWN0bHkgRm9yYmlkZGVuJyxcbiAgICBrZXlIaW50OiAnMycsXG4gICAgY29sb3I6IDB4Yzg1YTMyLFxuICAgIGhleDogJyNjODVhMzInLFxuICAgIHNwcml0ZUtleTogJ2dhdGVfdGFib29zJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdFBvcHVwRGF0YT4gPSB7XG4gIHdlbGNvbWU6IHtcbiAgICBpZDogJ3dlbGNvbWUnLFxuICAgIGtpY2tlcjogJ0VsZGVyIE1lbnRvciBcdTIwMjIgRXhwZWRpdGlvbiBCcmllZmluZycsXG4gICAgdGl0bGU6ICdXZWxjb21lIHRvIHRoZSBDdWx0dXJhbCBOb3JtcyBDb21wYXNzIScsXG4gICAgc3BlYWtlcjogJ0RyLiBBcnVuLCBGaWVsZCBTb2Npb2xvZ2lzdCcsXG4gICAgYm9keTpcbiAgICAgICdFdmVyeSBjdWx0dXJlIGhhcyB1bndyaXR0ZW4gc29jaWFsIHNjcmlwdHMgY2FsbGVkIG5vcm1zLiBUb2dldGhlciwgd2Ugd2lsbCBzb3J0IHJlYWwtd29ybGQgY3VzdG9tcyBvbiB0aGUgY29udmV5b3IgYmVsdCBieSBob3cgc3Ryb25nbHkgYSBjb21tdW5pdHkgZW5mb3JjZXMgdGhlbS4gSWYgeW91IGV2ZXIgbWFrZSBhIG1pc3N0ZXAsIG91ciBnZW50bGUgUmV3aW5kIENvbXBhc3MgbGV0cyB5b3UgbGVhcm4gYW5kIHRyeSBhZ2FpbiEnLFxuICAgIHZvY2FiOiBbXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdGb2xrd2F5cycsXG4gICAgICAgIGRlZmluaXRpb246ICdFdmVyeWRheSBwb2xpdGUgaGFiaXRzIGFuZCBtYW5uZXJzIChsaWtlIHRhYmxlIGV0aXF1ZXR0ZSBvciBncmVldGluZ3MpLiBCcmVha2luZyBvbmUgZmVlbHMgYXdrd2FyZCwgbm90IGltbW9yYWwuJyxcbiAgICAgICAgdG9uZTogJ2ZvbGt3YXknLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGVybTogJ01vcmVzIChNT1ItYXl6KScsXG4gICAgICAgIGRlZmluaXRpb246ICdJbXBvcnRhbnQgbW9yYWwgdmFsdWVzIGFib3V0IHJpZ2h0IGFuZCB3cm9uZyAobGlrZSBob25lc3R5IGFuZCByZXNwZWN0aW5nIGVsZGVycykuIENvbW11bml0aWVzIHRha2UgdGhlc2Ugc2VyaW91c2x5LicsXG4gICAgICAgIHRvbmU6ICdtb3JlJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdUYWJvb3MnLFxuICAgICAgICBkZWZpbml0aW9uOiAnU3RyaWN0bHkgZm9yYmlkZGVuIGJlaGF2aW9ycyB0aGF0IGNyb3NzIGRlZXAgc2FjcmVkIG9yIGN1bHR1cmFsIGJvdW5kYXJpZXMsIGJyaW5naW5nIHN0cm9uZyBzb2NpYWwgcmVqZWN0aW9uLicsXG4gICAgICAgIHRvbmU6ICd0YWJvbycsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY3RhTGFiZWw6ICdTdGFydCBHdWlkZWQgU29ydCcsXG4gIH0sXG4gIHJlbGF0aXZpc206IHtcbiAgICBpZDogJ3JlbGF0aXZpc20nLFxuICAgIGtpY2tlcjogJ05ldyBTb2Npb2xvZ3kgQ29uY2VwdCBcdTIwMjIgVHJhdmVsZXIgRGlzcGF0Y2gnLFxuICAgIHRpdGxlOiAnQ3VsdHVyYWwgUmVsYXRpdmlzbSB2cy4gRXRobm9jZW50cmlzbScsXG4gICAgc3BlYWtlcjogJ0RyLiBBcnVuLCBGaWVsZCBTb2Npb2xvZ2lzdCcsXG4gICAgYm9keTpcbiAgICAgICdOb3cgdGhhdCB5b3Uga25vdyBob3cgbm9ybXMgd29yaywgYSB0cmF2ZWxlciBuZWVkcyB5b3VyIGFkdmljZSEgV2hlbiB2aXNpdGluZyBhIG5ldyBwbGFjZSwgc29jaW9sb2dpc3RzIHByYWN0aWNlIEN1bHR1cmFsIFJlbGF0aXZpc20gaW5zdGVhZCBvZiBFdGhub2NlbnRyaXNtLicsXG4gICAgdm9jYWI6IFtcbiAgICAgIHtcbiAgICAgICAgdGVybTogJ0N1bHR1cmFsIFJlbGF0aXZpc20nLFxuICAgICAgICBkZWZpbml0aW9uOiAnVW5kZXJzdGFuZGluZyBhIGN1c3RvbSBpbnNpZGUgaXRzIG93biBjdWx0dXJhbCBjb250ZXh0XHUyMDE0YXNraW5nIFwiV2hhdCBkb2VzIHRoaXMgbWVhbiBoZXJlP1wiIHdpdGggY3VyaW9zaXR5IGFuZCByZXNwZWN0LicsXG4gICAgICAgIHRvbmU6ICdyZWxhdGl2aXNtJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdFdGhub2NlbnRyaXNtJyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ0p1ZGdpbmcgYW5vdGhlciBjdWx0dXJlIGFzIFwid2VpcmRcIiBvciBcIndyb25nXCIganVzdCBiZWNhdXNlIGl0IGRpZmZlcnMgZnJvbSB5b3VyIG93biBoYWJpdHMuJyxcbiAgICAgICAgdG9uZTogJ2V0aG5vJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjdGFMYWJlbDogJ0d1aWRlIFRyYXZlbGVyJyxcbiAgfSxcbiAgc2FuY3Rpb25zOiB7XG4gICAgaWQ6ICdzYW5jdGlvbnMnLFxuICAgIGtpY2tlcjogJ1dhdmUgMiBCcmllZmluZyBcdTIwMjIgSG93IE5vcm1zIEFyZSBFbmZvcmNlZCcsXG4gICAgdGl0bGU6ICdTb2NpYWwgU2FuY3Rpb25zOiBJbmZvcm1hbCAmIEZvcm1hbCcsXG4gICAgc3BlYWtlcjogJ0RyLiBBcnVuLCBGaWVsZCBTb2Npb2xvZ2lzdCcsXG4gICAgYm9keTpcbiAgICAgICdIb3cgZG8gY29tbXVuaXRpZXMgZW5jb3VyYWdlIHBlb3BsZSB0byBmb2xsb3cgbm9ybXM/IFRocm91Z2ggU2FuY3Rpb25zXHUyMDE0cmVhY3Rpb25zIHRoYXQgcmV3YXJkIHJlc3BlY3RmdWwgY2hvaWNlcyBvciBkaXNjb3VyYWdlIHJ1bGUtYnJlYWtpbmcuJyxcbiAgICB2b2NhYjogW1xuICAgICAge1xuICAgICAgICB0ZXJtOiAnSW5mb3JtYWwgU2FuY3Rpb25zJyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ0V2ZXJ5ZGF5IHJlYWN0aW9ucyBsaWtlIGEgd2FybSBzbWlsZSwgYSB0aGFuay15b3UsIG9yIGEgcmFpc2VkIGV5ZWJyb3cgd2hlbiBzb21lb25lIHNraXBzIGEgZm9sa3dheS4nLFxuICAgICAgICB0b25lOiAnZm9sa3dheScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXJtOiAnRm9ybWFsIFNhbmN0aW9ucycsXG4gICAgICAgIGRlZmluaXRpb246ICdPZmZpY2lhbCByZXdhcmRzIG9yIGNvbnNlcXVlbmNlc1x1MjAxNHN1Y2ggYXMgc2Nob29sIHJ1bGVzLCBmaW5lcywgb3IgbGF3c1x1MjAxNHRoYXQgcHJvdGVjdCBzZXJpb3VzIG1vcmVzIGFuZCB0YWJvb3MuJyxcbiAgICAgICAgdG9uZTogJ21vcmUnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGN0YUxhYmVsOiAnQmVnaW4gV2F2ZSAyJyxcbiAgfSxcbiAgc29jaWFsaXphdGlvbjoge1xuICAgIGlkOiAnc29jaWFsaXphdGlvbicsXG4gICAga2lja2VyOiAnV2F2ZSAzIEJyaWVmaW5nIFx1MjAyMiBXaGVyZSBXZSBMZWFybiBOb3JtcycsXG4gICAgdGl0bGU6ICdBZ2VudHMgb2YgU29jaWFsaXphdGlvbicsXG4gICAgc3BlYWtlcjogJ0RyLiBBcnVuLCBGaWVsZCBTb2Npb2xvZ2lzdCcsXG4gICAgYm9keTpcbiAgICAgICdOb2JvZHkgaXMgYm9ybiBrbm93aW5nIHVud3JpdHRlbiBzb2NpYWwgcnVsZXMhIFdlIGxlYXJuIHRoZW0gdGhyb3VnaG91dCBsaWZlIGZyb20gQWdlbnRzIG9mIFNvY2lhbGl6YXRpb25cdTIwMTRvdXIgZmFtaWxpZXMsIHNjaG9vbHMsIGZyaWVuZCBncm91cHMsIGFuZCBtZWRpYS4nLFxuICAgIHZvY2FiOiBbXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdTb2NpYWxpemF0aW9uIEFnZW50cycsXG4gICAgICAgIGRlZmluaXRpb246ICdUaGUgcGVvcGxlIGFuZCBncm91cHMgKGZhbWlseSwgdGVhY2hlcnMsIHBlZXJzLCBjb21tdW5pdHkgZWxkZXJzKSB3aG8gcGFzcyBkb3duIGV2ZXJ5ZGF5IGZvbGt3YXlzLCBtb3JhbCBtb3JlcywgYW5kIHRhYm9vcy4nLFxuICAgICAgICB0b25lOiAncmVsYXRpdmlzbScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXJtOiAnRmllbGQgU29jaW9sb2dpc3QgU2tpbGwnLFxuICAgICAgICBkZWZpbml0aW9uOiAnTm90aWNlIGJvdGggdGhlIGN1c3RvbSBhbmQgaXRzIG5vcm0gc3RyZW5ndGggYXMgdGhlIGRpc3BhdGNoIGJlbHQgc3BlZWRzIHVwIGluIG91ciBmaW5hbCB3YXZlIScsXG4gICAgICAgIHRvbmU6ICdtb3JlJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjdGFMYWJlbDogJ0JlZ2luIEZpbmFsIFdhdmUnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENVU1RPTV9DQVJEUzogQ3VzdG9tQ2FyZERhdGFbXSA9IFtcbiAgLy8gV0FWRSAxICg2IGNhcmRzIFx1MjAxNCBmaXJzdCAyIGFyZSBpbnRlcmFjdGl2ZSBndWlkZWQgdHV0b3JpYWwgY2FyZHMpXG4gIHtcbiAgICBpZDogJ3cxX25vb2RsZXMnLFxuICAgIHdhdmU6IDEsXG4gICAgdGl0bGU6ICdTbHVycGluZyBIb3QgTm9vZGxlcycsXG4gICAgcmVnaW9uOiAnSmFwYW4nLFxuICAgIHNob3J0RGVzYzogJ0NvbXBsaW1lbnRzIHRoZSBjaGVmIGF0IGEgcmFtZW4gc2hvcCcsXG4gICAgY2F0ZWdvcnk6ICdmb2xrd2F5cycsXG4gICAgaWNvbjogJ2ljb25fZGluaW5nJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdTbHVycGluZyByYW1lbiBpbiBKYXBhbiBpcyBhIEZvbGt3YXlcdTIwMTRhbiBldmVyeWRheSBkaW5pbmcgY3VzdG9tIHRoYXQgY29vbHMgdGhlIG5vb2RsZXMgYW5kIHNpZ25hbHMgdGhlIG1lYWwgaXMgZGVsaWNpb3VzIScsXG4gICAgc2FuY3Rpb25Ob3RlOiAnSW5mb3JtYWwgcG9zaXRpdmUgc2FuY3Rpb246IEEgaGFwcHkgc21pbGUgZnJvbSB0aGUgY2hlZi4nLFxuICAgIGlzVHV0b3JpYWw6IHRydWUsXG4gICAgdHV0b3JpYWxIaW50OiAnRHIuIEFydW46IFwiRXZlcnlkYXkgcG9saXRlIGRpbmluZyBoYWJpdHMgYXJlIEZPTEtXQVlTISBEcmFnIG9yIHRhcCB0aGlzIGNhcmQgaW50byB0aGUgdGVhbCBGb2xrd2F5cyBnYXRlLlwiJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndzFfcHJvbWlzZXMnLFxuICAgIHdhdmU6IDEsXG4gICAgdGl0bGU6ICdLZWVwaW5nIGEgUHJvbWlzZScsXG4gICAgcmVnaW9uOiAnR2xvYmFsJyxcbiAgICBzaG9ydERlc2M6ICdIb25vcmluZyB5b3VyIHdvcmQgdG8gbmVpZ2hib3JzJyxcbiAgICBjYXRlZ29yeTogJ21vcmVzJyxcbiAgICBpY29uOiAnaWNvbl9jb21tdW5pdHknLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ0tlZXBpbmcgcHJvbWlzZXMgaXMgYSBNb3JlXHUyMDE0YSBjb3JlIG1vcmFsIHZhbHVlIHRoYXQgYnVpbGRzIGhvbmVzdHkgYW5kIHRydXN0IGFjcm9zcyBhbiBlbnRpcmUgY29tbXVuaXR5LicsXG4gICAgc2FuY3Rpb25Ob3RlOiAnQnJlYWtpbmcgYSBtb3JlIGRhbWFnZXMgY29tbXVuaXR5IHRydXN0IGFuZCByZXB1dGF0aW9uLicsXG4gICAgaXNUdXRvcmlhbDogdHJ1ZSxcbiAgICB0dXRvcmlhbEhpbnQ6ICdEci4gQXJ1bjogXCJDb3JlIG1vcmFsIHZhbHVlcyBsaWtlIGhvbmVzdHkgYXJlIE1PUkVTISBTb3J0IHRoaXMgY2FyZCBpbnRvIHRoZSBnb2xkZW4gTW9yZXMgZ2F0ZS5cIicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3cxX3Nob2VzJyxcbiAgICB3YXZlOiAxLFxuICAgIHRpdGxlOiAnU2hvZXMgT2ZmIGF0IERvb3J3YXknLFxuICAgIHJlZ2lvbjogJ0tvcmVhICYgSmFwYW4nLFxuICAgIHNob3J0RGVzYzogJ0xlYXZpbmcgc3RyZWV0IHNob2VzIGluIHRoZSBlbnRyeXdheScsXG4gICAgY2F0ZWdvcnk6ICdmb2xrd2F5cycsXG4gICAgaWNvbjogJ2ljb25fZ3JlZXRpbmcnLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ1JlbW92aW5nIHNob2VzIGF0IHRoZSBkb29yIGlzIGEgcG9saXRlIEZvbGt3YXkgdGhhdCBrZWVwcyBob21lIGZsb29ycyBjbGVhbiBhbmQgY29tZm9ydGFibGUuJyxcbiAgICBzYW5jdGlvbk5vdGU6ICdJbmZvcm1hbCBzYW5jdGlvbjogQSBwb2xpdGUgcmVtaW5kZXIgYW5kIGEgcGFpciBvZiBob3VzZSBzbGlwcGVycy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd3MV9lbGRlcnMnLFxuICAgIHdhdmU6IDEsXG4gICAgdGl0bGU6ICdSZXNwZWN0aW5nIEVsZGVycycsXG4gICAgcmVnaW9uOiAnS2VueWEgJiBHbG9iYWwnLFxuICAgIHNob3J0RGVzYzogJ0dyZWV0aW5nIG9sZGVyIGNvbW11bml0eSBtZW1iZXJzIGZpcnN0JyxcbiAgICBjYXRlZ29yeTogJ21vcmVzJyxcbiAgICBpY29uOiAnaWNvbl9jb21tdW5pdHknLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ1Nob3dpbmcgY2FyZSBhbmQgZGVmZXJlbmNlIHRvIGVsZGVycyBpcyBhIGRlZXBseSBoZWxkIE1vcmUgcmVmbGVjdGluZyBtb3JhbCBncmF0aXR1ZGUgZm9yIGNvbW11bml0eSB3aXNkb20uJyxcbiAgICBzYW5jdGlvbk5vdGU6ICdTdHJvbmcgY29tbXVuaXR5IGRpc2FwcHJvdmFsIGZvbGxvd3MgaWYgZWxkZXJzIGFyZSBpZ25vcmVkLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3cxX2hlYWRfdG91Y2gnLFxuICAgIHdhdmU6IDEsXG4gICAgdGl0bGU6ICdUb3VjaGluZyBhIFNhY3JlZCBIZWFkJyxcbiAgICByZWdpb246ICdUaGFpbGFuZCcsXG4gICAgc2hvcnREZXNjOiAnUGF0dGluZyBzb21lb25lIG9uIHRvcCBvZiB0aGUgaGVhZCcsXG4gICAgY2F0ZWdvcnk6ICd0YWJvb3MnLFxuICAgIGljb246ICdpY29uX3NhY3JlZCcsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnSW4gdHJhZGl0aW9uYWwgVGhhaSBjdWx0dXJlLCB0aGUgaGVhZCBpcyBjb25zaWRlcmVkIHRoZSBtb3N0IHNhY3JlZCBwYXJ0IG9mIHRoZSBib2R5LCBzbyB0b3VjaGluZyBpdCBpcyBhIFRhYm9vLicsXG4gICAgc2FuY3Rpb25Ob3RlOiAnU3Ryb25nIG5lZ2F0aXZlIHNhbmN0aW9uOiBEZWVwIG9mZmVuc2UgYW5kIGltbWVkaWF0ZSBzaG9jay4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd3MV9zaHJpbmVfYm9vdHMnLFxuICAgIHdhdmU6IDEsXG4gICAgdGl0bGU6ICdNdWRkeSBCb290cyBpbiBhIFNocmluZScsXG4gICAgcmVnaW9uOiAnR2xvYmFsJyxcbiAgICBzaG9ydERlc2M6ICdUcmFja2luZyBtdWQgb250byBzYWNyZWQgdGVtcGxlIGZsb29ycycsXG4gICAgY2F0ZWdvcnk6ICd0YWJvb3MnLFxuICAgIGljb246ICdpY29uX3NhY3JlZCcsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnRGlzcmVzcGVjdGluZyBhIHNhY3JlZCBzcGFjZSB2aW9sYXRlcyBhIHN0cmljdCBjdWx0dXJhbCBib3VuZGFyeSwgbWFraW5nIGl0IGEgVGFib28uJyxcbiAgICBzYW5jdGlvbk5vdGU6ICdGb3JtYWwgJiBpbmZvcm1hbCBzYW5jdGlvbjogQmVpbmcgYXNrZWQgdG8gbGVhdmUgaW1tZWRpYXRlbHkuJyxcbiAgfSxcblxuICAvLyBXQVZFIDIgKDYgY2FyZHMgXHUyMDE0IFNhbmN0aW9ucyBpbiBBY3Rpb24pXG4gIHtcbiAgICBpZDogJ3cyX2JvdycsXG4gICAgd2F2ZTogMixcbiAgICB0aXRsZTogJ0dyZWV0aW5nIHdpdGggYSBCb3cnLFxuICAgIHJlZ2lvbjogJ0phcGFuJyxcbiAgICBzaG9ydERlc2M6ICdQb2xpdGUgZXZlcnlkYXkgYm93IGluc3RlYWQgb2YgaGFuZHNoYWtlJyxcbiAgICBjYXRlZ29yeTogJ2ZvbGt3YXlzJyxcbiAgICBpY29uOiAnaWNvbl9ncmVldGluZycsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnQm93aW5nIGlzIGFuIGV2ZXJ5ZGF5IEZvbGt3YXkgZm9yIHBvbGl0ZSBncmVldGluZ3MuIFRyYXZlbGVycyB3aG8gZm9yZ2V0IHVzdWFsbHkganVzdCByZWNlaXZlIGEgZnJpZW5kbHkgc21pbGUuJyxcbiAgICBzYW5jdGlvbk5vdGU6ICdJbmZvcm1hbCBwb3NpdGl2ZSBzYW5jdGlvbjogQSB3YXJtIGJvdyByZXR1cm5lZCBpbiBraW5kLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3cyX3JpZ2h0X2hhbmQnLFxuICAgIHdhdmU6IDIsXG4gICAgdGl0bGU6ICdQYXNzaW5nIEZvb2QgUmlnaHQtSGFuZGVkJyxcbiAgICByZWdpb246ICdNb3JvY2NvICYgSW5kaWEnLFxuICAgIHNob3J0RGVzYzogJ1NoYXJpbmcgZGlzaGVzIHdpdGggdGhlIHJpZ2h0IGhhbmQnLFxuICAgIGNhdGVnb3J5OiAnZm9sa3dheXMnLFxuICAgIGljb246ICdpY29uX2RpbmluZycsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnVXNpbmcgdGhlIHJpZ2h0IGhhbmQgYXQgc2hhcmVkIG1lYWxzIGlzIGEgdHJhZGl0aW9uYWwgZGluaW5nIEZvbGt3YXkgcHJhY3RpY2VkIGFjcm9zcyBtYW55IHJlZ2lvbnMuJyxcbiAgICBzYW5jdGlvbk5vdGU6ICdJbmZvcm1hbCBzYW5jdGlvbjogQSBnZW50bGUgaG9zdCB0aXAgZm9yIG5ldyBndWVzdHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndzJfaG9ub3JfYm94JyxcbiAgICB3YXZlOiAyLFxuICAgIHRpdGxlOiAnUGF5aW5nIGFuIEhvbm9yIEJveCcsXG4gICAgcmVnaW9uOiAnU3dpdHplcmxhbmQnLFxuICAgIHNob3J0RGVzYzogJ0xlYXZpbmcgZmFpciBwYXltZW50IGF0IGFuIHVuc3RhZmZlZCBzdGFuZCcsXG4gICAgY2F0ZWdvcnk6ICdtb3JlcycsXG4gICAgaWNvbjogJ2ljb25fY29tbXVuaXR5JyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdIb25lc3R5IGF0IGFuIHVuc3RhZmZlZCBmYXJtIHN0YW5kIGlzIGEgTW9yZVx1MjAxNHN0ZWFsaW5nIHZpb2xhdGVzIHNoYXJlZCBtb3JhbCBldGhpY3MgYW5kIGxvY2FsIGxhd3MuJyxcbiAgICBzYW5jdGlvbk5vdGU6ICdGb3JtYWwgJiBpbmZvcm1hbCBzYW5jdGlvbjogQ29tbXVuaXR5IHRydXN0IG9yIGxlZ2FsIHBlbmFsdHkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndzJfbG9zdF93YWxsZXQnLFxuICAgIHdhdmU6IDIsXG4gICAgdGl0bGU6ICdSZXR1cm5pbmcgYSBMb3N0IFdhbGxldCcsXG4gICAgcmVnaW9uOiAnR2xvYmFsJyxcbiAgICBzaG9ydERlc2M6ICdUdXJuaW5nIGluIGZvdW5kIG1vbmV5IHVudG91Y2hlZCcsXG4gICAgY2F0ZWdvcnk6ICdtb3JlcycsXG4gICAgaWNvbjogJ2ljb25fY29tbXVuaXR5JyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdSZXR1cm5pbmcgbG9zdCBiZWxvbmdpbmdzIGlzIGEgTW9yYWwgQ29kZSAoTW9yZSkgcm9vdGVkIGluIGZhaXJuZXNzIGFuZCBlbXBhdGh5IGZvciBuZWlnaGJvcnMuJyxcbiAgICBzYW5jdGlvbk5vdGU6ICdQb3NpdGl2ZSBzYW5jdGlvbjogRGVlcCBncmF0aXR1ZGUgYW5kIGNvbW11bml0eSBwcmFpc2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndzJfY2hvcHN0aWNrcycsXG4gICAgd2F2ZTogMixcbiAgICB0aXRsZTogJ1VwcmlnaHQgQ2hvcHN0aWNrcyBpbiBSaWNlJyxcbiAgICByZWdpb246ICdFYXN0IEFzaWEnLFxuICAgIHNob3J0RGVzYzogJ1N0aWNraW5nIGNob3BzdGlja3Mgc3RyYWlnaHQgdXAgaW4gYSBib3dsJyxcbiAgICBjYXRlZ29yeTogJ3RhYm9vcycsXG4gICAgaWNvbjogJ2ljb25fZGluaW5nJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdTdGFuZGluZyBjaG9wc3RpY2tzIHVwcmlnaHQgaW4gcmljZSBtaXJyb3JzIGZ1bmVyYWwgaW5jZW5zZSByaXR1YWxzLCBtYWtpbmcgaXQgYSBzZXJpb3VzIGRpbmluZyBUYWJvby4nLFxuICAgIHNhbmN0aW9uTm90ZTogJ1N0cm9uZyBuZWdhdGl2ZSBzYW5jdGlvbjogU2hvY2tlZCBzaWxlbmNlIGF0IHRoZSB0YWJsZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd3Ml9tZW1vcmlhbCcsXG4gICAgd2F2ZTogMixcbiAgICB0aXRsZTogJ0RlZmFjaW5nIGEgTWVtb3JpYWwnLFxuICAgIHJlZ2lvbjogJ0dsb2JhbCcsXG4gICAgc2hvcnREZXNjOiAnQ2FydmluZyBuYW1lcyBvbnRvIGFuY2VzdHJhbCBtb251bWVudHMnLFxuICAgIGNhdGVnb3J5OiAndGFib29zJyxcbiAgICBpY29uOiAnaWNvbl9zYWNyZWQnLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ0hhcm1pbmcgYSBzYWNyZWQgb3IgYW5jZXN0cmFsIG1lbW9yaWFsIGNyb3NzZXMgYSBzdHJpY3QgY3VsdHVyYWwgVGFib28gYW5kIGNhcnJpZXMgc2VyaW91cyBmb3JtYWwgc2FuY3Rpb25zLicsXG4gICAgc2FuY3Rpb25Ob3RlOiAnRm9ybWFsIHNhbmN0aW9uOiBMZWdhbCBmaW5lcyBhbmQgc3Ryb25nIHB1YmxpYyBjb25kZW1uYXRpb24uJyxcbiAgfSxcblxuICAvLyBXQVZFIDMgKDYgY2FyZHMgXHUyMDE0IFNvY2lhbGl6YXRpb24gQWdlbnRzICYgTWFzdGVyIERpc3BhdGNoKVxuICB7XG4gICAgaWQ6ICd3M19ob3N0X2dpZnQnLFxuICAgIHdhdmU6IDMsXG4gICAgdGl0bGU6ICdCcmluZ2luZyBGcnVpdCBmb3IgYSBIb3N0JyxcbiAgICByZWdpb246ICdDaGluYSAmIEJyYXppbCcsXG4gICAgc2hvcnREZXNjOiAnU21hbGwgdGhhbmsteW91IGdpZnQgd2hlbiB2aXNpdGluZycsXG4gICAgY2F0ZWdvcnk6ICdmb2xrd2F5cycsXG4gICAgaWNvbjogJ2ljb25fZ3JlZXRpbmcnLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ0JyaW5naW5nIGEgc21hbGwgZ2lmdCBsaWtlIGZydWl0IG9yIHRlYSBpcyBhIHdhcm0gRm9sa3dheSBsZWFybmVkIGZyb20gZmFtaWx5IHNvY2lhbGl6YXRpb24uJyxcbiAgICBzYW5jdGlvbk5vdGU6ICdJbmZvcm1hbCBwb3NpdGl2ZSBzYW5jdGlvbjogR3JhY2lvdXMgaG9zcGl0YWxpdHkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndzNfcXVldWUnLFxuICAgIHdhdmU6IDMsXG4gICAgdGl0bGU6ICdXYWl0aW5nIGluIGEgQnVzIFF1ZXVlJyxcbiAgICByZWdpb246ICdVbml0ZWQgS2luZ2RvbScsXG4gICAgc2hvcnREZXNjOiAnTGluaW5nIHVwIGNhbG1seSBpbiBhcnJpdmFsIG9yZGVyJyxcbiAgICBjYXRlZ29yeTogJ2ZvbGt3YXlzJyxcbiAgICBpY29uOiAnaWNvbl9ncmVldGluZycsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnRm9ybWluZyBhIG5lYXQgcXVldWUgaXMgYW4gZXZlcnlkYXkgRm9sa3dheSB0YXVnaHQgaW4gc2Nob29scyBhbmQgcHVibGljIHNwYWNlcy4nLFxuICAgIHNhbmN0aW9uTm90ZTogJ0luZm9ybWFsIHNhbmN0aW9uOiBQb2xpdGUgdHV0dGluZyBvciBzaWRlLWdsYW5jZXMgaWYgc2tpcHBlZC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd3M190cnV0aF93aXRuZXNzJyxcbiAgICB3YXZlOiAzLFxuICAgIHRpdGxlOiAnVHJ1dGhmdWwgQ29tbXVuaXR5IFdpdG5lc3MnLFxuICAgIHJlZ2lvbjogJ0dsb2JhbCcsXG4gICAgc2hvcnREZXNjOiAnVGVsbGluZyB0aGUgdHJ1dGggdG8gcHJvdGVjdCBmYWlybmVzcycsXG4gICAgY2F0ZWdvcnk6ICdtb3JlcycsXG4gICAgaWNvbjogJ2ljb25fY29tbXVuaXR5JyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdTcGVha2luZyBob25lc3RseSB3aGVuIHNvbWVvbmUgY291bGQgYmUgaGFybWVkIGlzIGEgdml0YWwgTW9yZSByZWluZm9yY2VkIGJ5IGJvdGggY29uc2NpZW5jZSBhbmQgbGF3LicsXG4gICAgc2FuY3Rpb25Ob3RlOiAnRm9ybWFsIHNhbmN0aW9uOiBUcnV0aGZ1bG5lc3MgaXMgcmVxdWlyZWQgYnkgY291cnRzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3czX2NsZWFuX3dhdGVyJyxcbiAgICB3YXZlOiAzLFxuICAgIHRpdGxlOiAnUHJvdGVjdGluZyBTaGFyZWQgV2F0ZXInLFxuICAgIHJlZ2lvbjogJ0dsb2JhbCcsXG4gICAgc2hvcnREZXNjOiAnS2VlcGluZyB2aWxsYWdlIHdlbGxzIGFuZCByaXZlcnMgY2xlYW4nLFxuICAgIGNhdGVnb3J5OiAnbW9yZXMnLFxuICAgIGljb246ICdpY29uX2NvbW11bml0eScsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnUHJvdGVjdGluZyBzaGFyZWQgZHJpbmtpbmcgd2F0ZXIgaXMgYSBjcml0aWNhbCBNb3JlIGJlY2F1c2UgdGhlIHdob2xlIGNvbW11bml0eSBkZXBlbmRzIG9uIGl0LicsXG4gICAgc2FuY3Rpb25Ob3RlOiAnRm9ybWFsICYgbW9yYWwgc2FuY3Rpb246IFByb3RlY3RpbmcgcHVibGljIGhlYWx0aC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd3M19tb2NrX2NlcmVtb255JyxcbiAgICB3YXZlOiAzLFxuICAgIHRpdGxlOiAnTW9ja2luZyBhIFNhY3JlZCBSaXRlJyxcbiAgICByZWdpb246ICdHbG9iYWwnLFxuICAgIHNob3J0RGVzYzogJ0xhdWdoaW5nIGxvdWRseSBkdXJpbmcgYSBzb2xlbW4gY2VyZW1vbnknLFxuICAgIGNhdGVnb3J5OiAndGFib29zJyxcbiAgICBpY29uOiAnaWNvbl9zYWNyZWQnLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ1JpZGljdWxpbmcgYSBzYWNyZWQgY2VyZW1vbnkgYnJlYWtzIGEgc3RyaWN0IGN1bHR1cmFsIFRhYm9vIGFuZCBkZWVwbHkgaHVydHMgdGhlIGhvc3RpbmcgY29tbXVuaXR5LicsXG4gICAgc2FuY3Rpb25Ob3RlOiAnU3Ryb25nIHNvY2lhbCBzYW5jdGlvbjogSW1tZWRpYXRlIHJlbW92YWwgZnJvbSB0aGUgY2VyZW1vbnkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndzNfc2FjcmVkX3NpbGVuY2UnLFxuICAgIHdhdmU6IDMsXG4gICAgdGl0bGU6ICdCcmVha2luZyBTYWNyZWQgU2lsZW5jZScsXG4gICAgcmVnaW9uOiAnR2xvYmFsJyxcbiAgICBzaG9ydERlc2M6ICdQbGF5aW5nIGxvdWQgbXVzaWMgaW4gYSBzYW5jdHVhcnknLFxuICAgIGNhdGVnb3J5OiAndGFib29zJyxcbiAgICBpY29uOiAnaWNvbl9zYWNyZWQnLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ0Rpc3J1cHRpbmcgYSBkZXNpZ25hdGVkIHNhY3JlZCBzaWxlbmNlIHNhbmN0dWFyeSBjcm9zc2VzIGEgc3RyaWN0bHkgZW5mb3JjZWQgVGFib28uJyxcbiAgICBzYW5jdGlvbk5vdGU6ICdTdHJvbmcgbmVnYXRpdmUgc2FuY3Rpb246IEltbWVkaWF0ZSBpbnRlcnZlbnRpb24gYnkgZ3VhcmRpYW5zLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFJBVkVMRVJfU0NFTkFSSU9TOiBUcmF2ZWxlclNjZW5hcmlvRGF0YVtdID0gW1xuICB7XG4gICAgaWQ6ICdzY2VuYXJpb19reW90bycsXG4gICAgYWZ0ZXJXYXZlOiAxLFxuICAgIGxvY2F0aW9uOiAnS3lvdG8sIEphcGFuJyxcbiAgICBzdGFtcFRpdGxlOiAnS3lvdG8gRXRpcXVldHRlIFN0YW1wJyxcbiAgICB0cmF2ZWxlclJvbGU6ICdTdHVkZW50IEV4Y2hhbmdlIFRyYXZlbGVyJyxcbiAgICBzaXR1YXRpb246XG4gICAgICAnTWF5YSBpcyBlYXRpbmcgc3RlYW1pbmcgcmFtZW4gYXQgYSBjb3p5IEt5b3RvIHNob3AuIERpbmVycyBhcm91bmQgaGVyIGFyZSBzbHVycGluZyB0aGVpciBub29kbGVzIGxvdWRseS4gTWF5YSB3YXMgdGF1Z2h0IGF0IGhvbWUgdGhhdCBzbHVycGluZyBpcyBydWRlLiBIb3cgc2hvdWxkIHNoZSByZXNwb25kPycsXG4gICAgY2hvaWNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2t5b3RvX3JlbCcsXG4gICAgICAgIGxhYmVsOlxuICAgICAgICAgICdQcmFjdGljZSBDdWx0dXJhbCBSZWxhdGl2aXNtOiBTbWlsZSwgcmVjb2duaXplIHRoYXQgc2x1cnBpbmcgY29tcGxpbWVudHMgdGhlIGNoZWYgaGVyZSwgYW5kIGVuam95IGhlciBtZWFsIHJlc3BlY3RmdWxseS4nLFxuICAgICAgICBpc1JlbGF0aXZpc206IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdXb25kZXJmdWwgQ3VsdHVyYWwgUmVsYXRpdmlzbSEgTWF5YSB1bmRlcnN0b29kIHRoZSBjdXN0b20gd2l0aGluIEphcGFuZXNlIGRpbmluZyBjdWx0dXJlIGluc3RlYWQgb2YganVkZ2luZyBpdCBieSBoZXIgaG9tZSBoYWJpdHMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAna3lvdG9fZXRobm8nLFxuICAgICAgICBsYWJlbDpcbiAgICAgICAgICAnSnVkZ2Ugd2l0aCBFdGhub2NlbnRyaXNtOiBGcm93biBhdCB0aGUgb3RoZXIgZGluZXJzIGFuZCB3aGlzcGVyIHRoYXQgZXZlcnlvbmUgaGVyZSBoYXMgdGVycmlibGUgdGFibGUgbWFubmVycy4nLFxuICAgICAgICBpc1JlbGF0aXZpc206IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnVGhhdCBpcyBFdGhub2NlbnRyaXNtXHUyMDE0anVkZ2luZyBhbm90aGVyIGN1bHR1cmUgYnkgeW91ciBvd24gcnVsZXMuIExldCB1cyByZXdpbmQgYW5kIHRyeSB2aWV3aW5nIHRoZSBjdXN0b20gaW4gaXRzIGxvY2FsIGNvbnRleHQhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2NlbmFyaW9fYmFuZ2tvaycsXG4gICAgYWZ0ZXJXYXZlOiAyLFxuICAgIGxvY2F0aW9uOiAnQmFuZ2tvaywgVGhhaWxhbmQnLFxuICAgIHN0YW1wVGl0bGU6ICdTYWNyZWQgUmVzcGVjdCBTdGFtcCcsXG4gICAgdHJhdmVsZXJSb2xlOiAnWW91dGggUGhvdG9qb3VybmFsaXN0JyxcbiAgICBzaXR1YXRpb246XG4gICAgICAnTGVvIHZpc2l0cyBhIHBlYWNlZnVsIHRlbXBsZSBjb3VydHlhcmQgaW4gQmFuZ2tvay4gQSBzaWduIHJlbWluZHMgdmlzaXRvcnMgdG8gY292ZXIgdGhlaXIgc2hvdWxkZXJzLCByZW1vdmUgc2hvZXMgaW5kb29ycywgYW5kIG5ldmVyIHBhdCBhbnlvbmUgb24gdGhlIGhlYWQuIFdoYXQgc2hvdWxkIExlbyBkbz8nLFxuICAgIGNob2ljZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiYW5na29rX2V0aG5vJyxcbiAgICAgICAgbGFiZWw6XG4gICAgICAgICAgJ0Rpc21pc3MgdGhlIGxvY2FsIG5vcm1zOiBDb21wbGFpbiB0aGF0IHRoZXNlIHJ1bGVzIGFyZSBpbmNvbnZlbmllbnQgYW5kIHdhbGsgcGFzdCB0aGUgc2lnbiB3aXRob3V0IHRha2luZyBvZmYgaGlzIHNob2VzLicsXG4gICAgICAgIGlzUmVsYXRpdmlzbTogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdEaXNtaXNzaW5nIGEgaG9zdCBjb21tdW5pdHlcdTIwMTlzIHNhY3JlZCBib3VuZGFyaWVzIGlzIGV0aG5vY2VudHJpYyBhbmQgdHJpZ2dlcnMgc3Ryb25nIG5lZ2F0aXZlIHNhbmN0aW9ucy4gVHJ5IHRoZSByZXNwZWN0ZnVsIGFwcHJvYWNoIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Jhbmdrb2tfcmVsJyxcbiAgICAgICAgbGFiZWw6XG4gICAgICAgICAgJ0hvbm9yIHRoZSBsb2NhbCBjb250ZXh0OiBTbGlwIG9mZiBoaXMgc2hvZXMsIGZvbGxvdyB0aGUgZHJlc3MgY29kZSwgYW5kIGFzayBhIGd1aWRlIHdoYXQgdGhlIGN1c3RvbXMgc3ltYm9saXplLicsXG4gICAgICAgIGlzUmVsYXRpdmlzbTogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1Jlc3BlY3RmdWwgQ3VsdHVyYWwgUmVsYXRpdmlzbSEgQnkgaG9ub3JpbmcgbG9jYWwgdGFib29zIGFuZCBhc2tpbmcgY3VyaW91cyBxdWVzdGlvbnMsIExlbyBidWlsZHMgZ2VudWluZSBjcm9zcy1jdWx0dXJhbCB0cnVzdC4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzY2VuYXJpb19tYXJyYWtlY2gnLFxuICAgIGFmdGVyV2F2ZTogMyxcbiAgICBsb2NhdGlvbjogJ01hcnJha2VjaCwgTW9yb2NjbycsXG4gICAgc3RhbXBUaXRsZTogJ0dsb2JhbCBSZWxhdGl2aXNtIFN0YW1wJyxcbiAgICB0cmF2ZWxlclJvbGU6ICdDdWx0dXJhbCBFeGNoYW5nZSBHdWVzdCcsXG4gICAgc2l0dWF0aW9uOlxuICAgICAgJ0Egd2VsY29taW5nIGZhbWlseSBpbiBNYXJyYWtlY2ggaW52aXRlcyBTYW0gdG8gc2hhcmUgYSB3YXJtIHN0ZXcgZnJvbSBhIGNlbnRyYWwgY2xheSB0YWdpbmUgdXNpbmcgZmxhdGJyZWFkIGFuZCB0aGUgcmlnaHQgaGFuZC4gU2FtIHVzdWFsbHkgZWF0cyB3aXRoIGEgZm9yay4gV2hhdCBpcyB0aGUgYmVzdCBjaG9pY2U/JyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWFycmFrZWNoX3JlbCcsXG4gICAgICAgIGxhYmVsOlxuICAgICAgICAgICdFbWJyYWNlIHRoZSBzaGFyZWQgY3VzdG9tOiBUaGFuayB0aGUgaG9zdHMgd2FybWx5LCB3YXRjaCBob3cgdGhleSBzY29vcCBicmVhZCB3aXRoIHRoZSByaWdodCBoYW5kLCBhbmQgam9pbiBpbiEnLFxuICAgICAgICBpc1JlbGF0aXZpc206IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdNYXN0ZXIgU29jaW9sb2dpc3QhIFNhbSBwcmFjdGljZWQgQ3VsdHVyYWwgUmVsYXRpdmlzbSwgY29ubmVjdGluZyB3YXJtbHkgd2l0aCB0aGUgaG9zdHMgdGhyb3VnaCB0aGVpciBkaW5pbmcgZm9sa3dheS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtYXJyYWtlY2hfZXRobm8nLFxuICAgICAgICBsYWJlbDpcbiAgICAgICAgICAnSW5zaXN0IG9uIGhvbWUgaGFiaXRzOiBUZWxsIHRoZSBob3N0cyB0aGF0IGVhdGluZyB3aXRob3V0IGZvcmtzIGlzIHVuY2l2aWxpemVkIGFuZCByZWZ1c2UgdG8gdGFzdGUgdGhlIHNoYXJlZCBkaXNoLicsXG4gICAgICAgIGlzUmVsYXRpdmlzbTogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdDYWxsaW5nIGFub3RoZXIgY3VsdHVyZVx1MjAxOXMgZGluaW5nIHRyYWRpdGlvbiBcInVuY2l2aWxpemVkXCIgaXMgY2xhc3NpYyBFdGhub2NlbnRyaXNtLiBMZXQgdXMgcmV3aW5kIGFuZCBjaG9vc2UgY3VyaW9zaXR5IGFuZCByZXNwZWN0IScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVE9UQUxfV0FWRVMgPSAzO1xuIiwgImltcG9ydCB7IGF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgQ09OQ0VQVFMsIEdBVEVfTUVUQSwgVFJBVkVMRVJfU0NFTkFSSU9TIH0gZnJvbSAnLi4vZGF0YS9jdXJyaWN1bHVtJztcbmltcG9ydCB7IGdhbWVFdmVudHMgfSBmcm9tICcuLi9ldmVudHMnO1xuaW1wb3J0IHR5cGUge1xuICBDb25jZXB0UG9wdXBEYXRhLFxuICBIdWRTbmFwc2hvdCxcbiAgUmV3aW5kTm90aWNlRGF0YSxcbiAgU2F2ZURhdGEsXG4gIFRyYXZlbGVyU2NlbmFyaW9EYXRhLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBPdmVybGF5VUkge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCYXJFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhpbnRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsQmFja2Ryb3BFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsQ2FyZEVsITogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzY29yZVZhbEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFkZ2VWYWxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdhdmVWYWxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YW1wVmFsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuRWwhOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGxhdGVzdEh1ZDogSHVkU25hcHNob3QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzYXZlRGF0YTogU2F2ZURhdGE7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIHNhdmVEYXRhOiBTYXZlRGF0YSkge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5zYXZlRGF0YSA9IHNhdmVEYXRhO1xuICAgIHRoaXMuYnVpbGRCYXNlRG9tKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQmFzZURvbSgpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBjb25zdCBoaW50VGV4dCA9IGlzQ29hcnNlXG4gICAgICA/ICdEcmFnIGEgY3VzdG9tIGNhcmQgaW50byBhIGdhdGUsIG9yIHRhcCBhIGNhcmQgYW5kIHRhcCBhIGdhdGUhJ1xuICAgICAgOiAnRHJhZyBjYXJkcyBpbnRvIGdhdGVzLCBjbGljayBhIGdhdGUsIG9yIHByZXNzIDEgKEZvbGt3YXlzKSBcdTIwMjIgMiAoTW9yZXMpIFx1MjAyMiAzIChUYWJvb3MpJztcblxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLWJhciBoaWRkZW5cIiBpZD1cImh1ZC1iYXJcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbFwiIHRpdGxlPVwiU2NvcmVcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGFiZWxcIj5TY29yZTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGlkPVwiaHVkLXNjb3JlXCI+MDwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIiB0aXRsZT1cIkNvbXBhc3MgQmFkZ2VzXCI+XG4gICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL2NvbXBhc3NfYmFkZ2UucG5nXCIgYWx0PVwiQmFkZ2VcIj5cbiAgICAgICAgICAgIDxzcGFuIGlkPVwiaHVkLWJhZGdlc1wiPjA8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCIgdGl0bGU9XCJXYXZlIFByb2dyZXNzXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImxhYmVsXCI+V2F2ZTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGlkPVwiaHVkLXdhdmVcIj4xLzMgKDAvNik8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCIgdGl0bGU9XCJQYXNzcG9ydCBTdGFtcHNcIj5cbiAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvcGFzc3BvcnRfc3RhbXAucG5nXCIgYWx0PVwiUGFzc3BvcnRcIj5cbiAgICAgICAgICAgIDxzcGFuIGlkPVwiaHVkLXN0YW1wc1wiPjAvMzwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtZ3JvdXBcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWJ0biBhY2NlbnRcIiBpZD1cImJ0bi1qb3VybmFsXCIgdHlwZT1cImJ1dHRvblwiPkZpZWxkIEpvdXJuYWw8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWJ0blwiIGlkPVwiYnRuLW11dGVcIiB0eXBlPVwiYnV0dG9uXCIgYXJpYS1sYWJlbD1cIlRvZ2dsZSBBdWRpb1wiPlNvdW5kIE9uPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9sLWhpbnQgaGlkZGVuXCIgaWQ9XCJjb250cm9sLWhpbnRcIj4ke2hpbnRUZXh0fTwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtc2NyZWVuXCIgaWQ9XCJ0aXRsZS1zY3JlZW5cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXBhbmVsXCI+XG4gICAgICAgICAgPGltZyBjbGFzcz1cInRpdGxlLWVtYmxlbVwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL2NvbXBhc3NfYmFkZ2UucG5nXCIgYWx0PVwiQ3VsdHVyYWwgTm9ybXMgQ29tcGFzcyBFbWJsZW1cIj5cbiAgICAgICAgICA8aDEgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCI+Q3VsdHVyYWwgTm9ybXMgQ29tcGFzczwvaDE+XG4gICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJ0aXRsZVwiPlxuICAgICAgICAgICAgU3RlcCBpbnRvIGEgZmllbGQgc29jaW9sb2dpc3QncyBzdHVkaW8hIFNvcnQgZ2xvYmFsIGN1c3RvbXMgYnkgbm9ybSBzdHJlbmd0aCBhbmQgZ3VpZGUgdHJhdmVsZXJzIHdpdGggQ3VsdHVyYWwgUmVsYXRpdmlzbS5cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm5vcm0tcGlsbHNcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibm9ybS1waWxsIGZvbGt3YXlcIj5Gb2xrd2F5cyBcdTIwMjIgUG9saXRlIEhhYml0czwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibm9ybS1waWxsIG1vcmVcIj5Nb3JlcyBcdTIwMjIgTW9yYWwgQ29kZXM8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm5vcm0tcGlsbCB0YWJvb1wiPlRhYm9vcyBcdTIwMjIgU3RyaWN0bHkgRm9yYmlkZGVuPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLXN0YXJ0XCIgdHlwZT1cImJ1dHRvblwiPkJlZ2luIEV4cGVkaXRpb248L2J1dHRvbj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2F2ZWQtYmFkZ2Utbm90ZVwiIGlkPVwic2F2ZWQtbm90ZVwiPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3AgaGlkZGVuXCIgaWQ9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicGFyY2htZW50LWNhcmRcIiBpZD1cIm1vZGFsLWNhcmRcIj48L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnRpdGxlRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3RpdGxlLXNjcmVlbicpIGFzIEhUTUxFbGVtZW50O1xuICAgIHRoaXMuaHVkQmFyRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1iYXInKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmhpbnRFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjY29udHJvbC1oaW50JykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI21vZGFsLWJhY2tkcm9wJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5tb2RhbENhcmRFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjbW9kYWwtY2FyZCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gICAgdGhpcy5zY29yZVZhbEVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNodWQtc2NvcmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLmJhZGdlVmFsRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1iYWRnZXMnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLndhdmVWYWxFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjaHVkLXdhdmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnN0YW1wVmFsRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1zdGFtcHMnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLm11dGVCdG5FbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMudXBkYXRlU2F2ZWROb3RlKCk7XG5cbiAgICBjb25zdCBzdGFydEJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOnN0YXJ0Jyk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBqb3VybmFsQnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tam91cm5hbCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIGpvdXJuYWxCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5sYXRlc3RIdWQ/LmFjdGl2ZU1vZGFsID09PSAnam91cm5hbCcpIHtcbiAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTp0b2dnbGUtam91cm5hbCcsIGZhbHNlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhbWVFdmVudHMuZW1pdCgndWk6dG9nZ2xlLWpvdXJuYWwnLCB0cnVlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMubXV0ZUJ0bkVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoYXVkaW8uaXNNdXRlZCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU2F2ZWROb3RlKCk6IHZvaWQge1xuICAgIGNvbnN0IG5vdGVFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjc2F2ZWQtbm90ZScpIGFzIEhUTUxFbGVtZW50O1xuICAgIGlmICghbm90ZUVsKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlID4gMCB8fCB0aGlzLnNhdmVEYXRhLnVubG9ja2VkU3RhbXBzLmxlbmd0aCA+IDApIHtcbiAgICAgIG5vdGVFbC50ZXh0Q29udGVudCA9IGBCZXN0IFNjb3JlOiAke3RoaXMuc2F2ZURhdGEuaGlnaFNjb3JlfSBcdTIwMjIgUGFzc3BvcnQgU3RhbXBzIEVhcm5lZDogJHt0aGlzLnNhdmVEYXRhLnVubG9ja2VkU3RhbXBzLmxlbmd0aH0vM2A7XG4gICAgfSBlbHNlIHtcbiAgICAgIG5vdGVFbC50ZXh0Q29udGVudCA9ICdHdWlkZWQgYnkgRHIuIEFydW4gXHUyMDIyIEstMTIgU29jaW9sb2d5IEFkdmVudHVyZSc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlTGFiZWwobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVCdG5FbC50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCBPbic7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgZ2FtZUV2ZW50cy5vbignaHVkOnVwZGF0ZScsIChzbmFwKSA9PiB7XG4gICAgICB0aGlzLmxhdGVzdEh1ZCA9IHNuYXA7XG4gICAgICB0aGlzLnNjb3JlVmFsRWwudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgICB0aGlzLmJhZGdlVmFsRWwudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5iYWRnZXMpO1xuICAgICAgdGhpcy53YXZlVmFsRWwudGV4dENvbnRlbnQgPSBgJHtzbmFwLndhdmV9LyR7c25hcC50b3RhbFdhdmVzfSAoJHtzbmFwLnNvcnRlZEluV2F2ZX0vJHtzbmFwLnRvdGFsSW5XYXZlfSlgO1xuICAgICAgdGhpcy5zdGFtcFZhbEVsLnRleHRDb250ZW50ID0gYCR7c25hcC5zdGFtcHMubGVuZ3RofS8zYDtcblxuICAgICAgY29uc3Qgb25UaXRsZSA9IHNuYXAuc2NyZWVuID09PSAndGl0bGUnO1xuICAgICAgdGhpcy50aXRsZUVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFvblRpdGxlKTtcbiAgICAgIHRoaXMuaHVkQmFyRWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgb25UaXRsZSk7XG4gICAgICB0aGlzLmhpbnRFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBvblRpdGxlIHx8IHNuYXAuYWN0aXZlTW9kYWwgIT09ICdub25lJyk7XG5cbiAgICAgIGlmIChzbmFwLmFjdGl2ZU1vZGFsID09PSAnam91cm5hbCcpIHtcbiAgICAgICAgdGhpcy5yZW5kZXJKb3VybmFsTW9kYWwoc25hcCk7XG4gICAgICB9IGVsc2UgaWYgKHNuYXAuYWN0aXZlTW9kYWwgPT09ICdub25lJykge1xuICAgICAgICB0aGlzLm1vZGFsQmFja2Ryb3BFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGdhbWVFdmVudHMub24oJ21vZGFsOmNvbmNlcHQnLCAoY29uY2VwdCkgPT4gdGhpcy5yZW5kZXJDb25jZXB0TW9kYWwoY29uY2VwdCkpO1xuICAgIGdhbWVFdmVudHMub24oJ21vZGFsOnJld2luZCcsIChub3RpY2UpID0+IHRoaXMucmVuZGVyUmV3aW5kTW9kYWwobm90aWNlKSk7XG4gICAgZ2FtZUV2ZW50cy5vbignbW9kYWw6c2NlbmFyaW8nLCAoc2NlbmFyaW8pID0+IHRoaXMucmVuZGVyU2NlbmFyaW9Nb2RhbChzY2VuYXJpbykpO1xuICAgIGdhbWVFdmVudHMub24oJ21vZGFsOnZpY3RvcnknLCAoc25hcCkgPT4gdGhpcy5yZW5kZXJWaWN0b3J5TW9kYWwoc25hcCkpO1xuICAgIGdhbWVFdmVudHMub24oJ2F1ZGlvOm11dGUtY2hhbmdlZCcsIChtdXRlZCkgPT4gdGhpcy51cGRhdGVNdXRlTGFiZWwobXV0ZWQpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ29uY2VwdE1vZGFsKGNvbmNlcHQ6IENvbmNlcHRQb3B1cERhdGEpOiB2b2lkIHtcbiAgICBjb25zdCB2b2NhYkh0bWwgPSBjb25jZXB0LnZvY2FiXG4gICAgICAubWFwKFxuICAgICAgICAodikgPT4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwidm9jYWItaXRlbSAke3YudG9uZX1cIj5cbiAgICAgICAgICA8c3Ryb25nPiR7di50ZXJtfTo8L3N0cm9uZz4gJHt2LmRlZmluaXRpb259XG4gICAgICAgIDwvZGl2PlxuICAgICAgYFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5tb2RhbENhcmRFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibWVudG9yLWhlYWRlclwiPlxuICAgICAgICA8aW1nIGNsYXNzPVwibWVudG9yLWF2YXRhclwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL21lbnRvcl9wb3J0cmFpdC5wbmdcIiBhbHQ9XCJEci4gQXJ1blwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj4ke2NvbmNlcHQua2lja2VyfTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtjb25jZXB0LnRpdGxlfTwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke2NvbmNlcHQuYm9keX08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwidm9jYWItbGlzdFwiPiR7dm9jYWJIdG1sfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktYnRuXCIgaWQ9XCJidG4tY29uY2VwdC1va1wiIHR5cGU9XCJidXR0b25cIj4ke2NvbmNlcHQuY3RhTGFiZWx9PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbENhcmRFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLWNvbmNlcHQtb2snKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOmRpc21pc3MtY29uY2VwdCcpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJSZXdpbmRNb2RhbChub3RpY2U6IFJld2luZE5vdGljZURhdGEpOiB2b2lkIHtcbiAgICBjb25zdCB0cnVlTWV0YSA9IEdBVEVfTUVUQVtub3RpY2UuY2FyZC5jYXRlZ29yeV07XG4gICAgY29uc3QgcmVhc29uSW50cm8gPVxuICAgICAgbm90aWNlLmNob3NlbkdhdGUgPT09ICdtaXNzZWQnXG4gICAgICAgID8gYDxzdHJvbmc+JHtub3RpY2UuY2FyZC50aXRsZX08L3N0cm9uZz4gcmVhY2hlZCB0aGUgZW5kIG9mIHRoZSBjb252ZXlvciBiZWx0ISBMZXQncyByZXdpbmQgaXQgZ2VudGx5IGFuZCBsb29rIGNsb3Nlci5gXG4gICAgICAgIDogYEdvb2QgdHJ5ISBZb3Ugc29ydGVkIDxzdHJvbmc+JHtub3RpY2UuY2FyZC50aXRsZX08L3N0cm9uZz4gaW50byA8c3Ryb25nPiR7R0FURV9NRVRBW25vdGljZS5jaG9zZW5HYXRlXS50aXRsZX08L3N0cm9uZz4sIGJ1dCBpdCBhY3R1YWxseSBiZWxvbmdzIGluIDxzdHJvbmc+JHt0cnVlTWV0YS50aXRsZX08L3N0cm9uZz4uYDtcblxuICAgIHRoaXMubW9kYWxDYXJkRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1lbnRvci1oZWFkZXJcIj5cbiAgICAgICAgPGltZyBjbGFzcz1cIm1lbnRvci1hdmF0YXJcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9tZW50b3JfcG9ydHJhaXQucG5nXCIgYWx0PVwiRHIuIEFydW5cIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+R2VudGxlIFJld2luZCBDb21wYXNzIFx1MjAyMiBMZWFybiAmIFJldHJ5PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke25vdGljZS5jYXJkLnRpdGxlfSAoJHtub3RpY2UuY2FyZC5yZWdpb259KTwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke3JlYXNvbkludHJvfTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJ2b2NhYi1saXN0XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ2b2NhYi1pdGVtICR7bm90aWNlLmNhcmQuY2F0ZWdvcnkgPT09ICdmb2xrd2F5cycgPyAnZm9sa3dheScgOiBub3RpY2UuY2FyZC5jYXRlZ29yeSA9PT0gJ21vcmVzJyA/ICdtb3JlJyA6ICd0YWJvbyd9XCI+XG4gICAgICAgICAgPHN0cm9uZz5XaHkgJHt0cnVlTWV0YS50aXRsZX0/PC9zdHJvbmc+ICR7bm90aWNlLmNhcmQuZXhwbGFuYXRpb259XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidm9jYWItaXRlbSByZWxhdGl2aXNtXCI+XG4gICAgICAgICAgPHN0cm9uZz5Tb2NpYWwgU2FuY3Rpb246PC9zdHJvbmc+ICR7bm90aWNlLmNhcmQuc2FuY3Rpb25Ob3RlfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktYnRuXCIgaWQ9XCJidG4tcmV3aW5kLXJldHJ5XCIgdHlwZT1cImJ1dHRvblwiPlJld2luZCAmIFRyeSBBZ2FpbjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxDYXJkRWwucXVlcnlTZWxlY3RvcignI2J0bi1yZXdpbmQtcmV0cnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOmRpc21pc3MtcmV3aW5kJyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNjZW5hcmlvTW9kYWwoc2NlbmFyaW86IFRyYXZlbGVyU2NlbmFyaW9EYXRhKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbENhcmRFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibWVudG9yLWhlYWRlclwiPlxuICAgICAgICA8aW1nIGNsYXNzPVwibWVudG9yLWF2YXRhclwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL21lbnRvcl9wb3J0cmFpdC5wbmdcIiBhbHQ9XCJEci4gQXJ1blwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5UcmF2ZWxlciBEaXNwYXRjaCBcdTIwMjIgJHtzY2VuYXJpby5sb2NhdGlvbn08L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7c2NlbmFyaW8udHJhdmVsZXJSb2xlfTwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic2NlbmFyaW8tYm94XCI+JHtzY2VuYXJpby5zaXR1YXRpb259PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWdyaWRcIiBpZD1cInNjZW5hcmlvLWNob2ljZXNcIj5cbiAgICAgICAgJHtzY2VuYXJpby5jaG9pY2VzXG4gICAgICAgICAgLm1hcChcbiAgICAgICAgICAgIChjKSA9PiBgXG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1idG5cIiBkYXRhLWNob2ljZS1pZD1cIiR7Yy5pZH1cIiB0eXBlPVwiYnV0dG9uXCI+JHtjLmxhYmVsfTwvYnV0dG9uPlxuICAgICAgICBgXG4gICAgICAgICAgKVxuICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBpZD1cInNjZW5hcmlvLWZlZWRiYWNrXCI+PC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgZmVlZGJhY2tFbCA9IHRoaXMubW9kYWxDYXJkRWwucXVlcnlTZWxlY3RvcignI3NjZW5hcmlvLWZlZWRiYWNrJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgY29uc3QgY2hvaWNlQnRucyA9IHRoaXMubW9kYWxDYXJkRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5jaG9pY2UtYnRuJyk7XG5cbiAgICBjaG9pY2VCdG5zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBjaG9pY2VJZCA9IGJ0bi5kYXRhc2V0LmNob2ljZUlkO1xuICAgICAgICBjb25zdCBjaG9pY2UgPSBzY2VuYXJpby5jaG9pY2VzLmZpbmQoKGMpID0+IGMuaWQgPT09IGNob2ljZUlkKTtcbiAgICAgICAgaWYgKCFjaG9pY2UpIHJldHVybjtcblxuICAgICAgICBpZiAoY2hvaWNlLmlzUmVsYXRpdmlzbSkge1xuICAgICAgICAgIGF1ZGlvLnBsYXlTZngoJ2JhZGdlX3NwaW4nKTtcbiAgICAgICAgICBjaG9pY2VCdG5zLmZvckVhY2goKGIpID0+IChiLmRpc2FibGVkID0gdHJ1ZSkpO1xuICAgICAgICAgIGZlZWRiYWNrRWwuaW5uZXJIVE1MID0gYFxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJhbm5lciBzdWNjZXNzXCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+Q3VsdHVyYWwgUmVsYXRpdmlzbSBBY2hpZXZlZCE8L3N0cm9uZz4gJHtjaG9pY2UuZmVlZGJhY2t9XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGFtcC1jZWxlYnJhdGlvblwiPlxuICAgICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvcGFzc3BvcnRfc3RhbXAucG5nXCIgYWx0PVwiUGFzc3BvcnQgU3RhbXBcIj5cbiAgICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgICAgPHN0cm9uZz5QYXNzcG9ydCBNaWxlc3RvbmUgU3RhbXBlZCE8L3N0cm9uZz48YnI+XG4gICAgICAgICAgICAgICAgICA8c3Bhbj4ke3NjZW5hcmlvLnN0YW1wVGl0bGV9ICgrMjUwIHB0cyAmIENvbXBhc3MgQmFkZ2UpPC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktYnRuXCIgaWQ9XCJidG4tc2NlbmFyaW8tbmV4dFwiIHR5cGU9XCJidXR0b25cIj5Db250aW51ZSBFeHBlZGl0aW9uPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICBgO1xuICAgICAgICAgIGZlZWRiYWNrRWwucXVlcnlTZWxlY3RvcignI2J0bi1zY2VuYXJpby1uZXh0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpzY2VuYXJpby1jb21wbGV0ZScsIHNjZW5hcmlvLmlkLCBzY2VuYXJpby5zdGFtcFRpdGxlKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBhdWRpby5wbGF5U2Z4KCdyZXdpbmQnKTtcbiAgICAgICAgICBmZWVkYmFja0VsLmlubmVySFRNTCA9IGBcbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1iYW5uZXIgcmV3aW5kXCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+RXRobm9jZW50cmlzbSBEZXRlY3RlZCBcdTIwMTQgR2VudGxlIFJld2luZDo8L3N0cm9uZz4gJHtjaG9pY2UuZmVlZGJhY2t9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICBgO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySm91cm5hbE1vZGFsKHNuYXA6IEh1ZFNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgdW5sb2NrZWRUZXJtcyA9IHNuYXAudW5sb2NrZWRDb25jZXB0c1xuICAgICAgLm1hcCgoaWQpID0+IENPTkNFUFRTW2lkXSlcbiAgICAgIC5maWx0ZXIoQm9vbGVhbilcbiAgICAgIC5mbGF0TWFwKChjKSA9PiBjLnZvY2FiKTtcblxuICAgIGNvbnN0IHN0YW1wc0h0bWwgPSBUUkFWRUxFUl9TQ0VOQVJJT1MubWFwKChzKSA9PiB7XG4gICAgICBjb25zdCBlYXJuZWQgPSBzbmFwLnN0YW1wcy5pbmNsdWRlcyhzLnN0YW1wVGl0bGUpO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YW1wLWNhcmQgJHtlYXJuZWQgPyAnJyA6ICdsb2NrZWQnfVwiPlxuICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvcGFzc3BvcnRfc3RhbXAucG5nXCIgYWx0PVwiJHtzLnN0YW1wVGl0bGV9XCI+XG4gICAgICAgICAgPHN0cm9uZz4ke3Muc3RhbXBUaXRsZX08L3N0cm9uZz48YnI+XG4gICAgICAgICAgPHNwYW4+JHtlYXJuZWQgPyBzLmxvY2F0aW9uIDogJ0xvY2tlZCd9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsQ2FyZEVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtZW50b3ItaGVhZGVyXCI+XG4gICAgICAgIDxpbWcgY2xhc3M9XCJtZW50b3ItYXZhdGFyXCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvY29tcGFzc19iYWRnZS5wbmdcIiBhbHQ9XCJGaWVsZCBKb3VybmFsXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPlNvY2lvbG9naXN0J3MgRmllbGQgTm90ZWJvb2s8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPkdsb3NzYXJ5ICYgUGFzc3BvcnQgTWlsZXN0b25lczwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhbXBzLXJvd1wiPiR7c3RhbXBzSHRtbH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJ2b2NhYi1saXN0XCI+XG4gICAgICAgICR7dW5sb2NrZWRUZXJtc1xuICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAodikgPT4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2b2NhYi1pdGVtICR7di50b25lfVwiPlxuICAgICAgICAgICAgPHN0cm9uZz4ke3YudGVybX06PC9zdHJvbmc+ICR7di5kZWZpbml0aW9ufVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgXG4gICAgICAgICAgKVxuICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktYnRuXCIgaWQ9XCJidG4tam91cm5hbC1jbG9zZVwiIHR5cGU9XCJidXR0b25cIj5CYWNrIHRvIFNvcnRpbmcgRGVzazwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxDYXJkRWwucXVlcnlTZWxlY3RvcignI2J0bi1qb3VybmFsLWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTp0b2dnbGUtam91cm5hbCcsIGZhbHNlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVmljdG9yeU1vZGFsKHNuYXA6IEh1ZFNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3Qgc3RhbXBzSHRtbCA9IFRSQVZFTEVSX1NDRU5BUklPUy5tYXAoXG4gICAgICAocykgPT4gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0YW1wLWNhcmRcIj5cbiAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9wYXNzcG9ydF9zdGFtcC5wbmdcIiBhbHQ9XCIke3Muc3RhbXBUaXRsZX1cIj5cbiAgICAgICAgPHN0cm9uZz4ke3Muc3RhbXBUaXRsZX08L3N0cm9uZz48YnI+XG4gICAgICAgIDxzcGFuPiR7cy5sb2NhdGlvbn08L3NwYW4+XG4gICAgICA8L2Rpdj5cbiAgICBgXG4gICAgKS5qb2luKCcnKTtcblxuICAgIHRoaXMubW9kYWxDYXJkRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1lbnRvci1oZWFkZXJcIj5cbiAgICAgICAgPGltZyBjbGFzcz1cIm1lbnRvci1hdmF0YXJcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9tZW50b3JfcG9ydHJhaXQucG5nXCIgYWx0PVwiRHIuIEFydW5cIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+RXhwZWRpdGlvbiBDb21wbGV0ZSBcdTIwMjIgTWFzdGVyIFNvY2lvbG9naXN0PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5HbG9iYWwgUGFzc3BvcnQgQ29tcGxldGUhPC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICBCcmF2byEgWW91IGRlY29kZWQgRm9sa3dheXMsIE1vcmVzLCBUYWJvb3MsIGFuZCBTb2NpYWwgU2FuY3Rpb25zIGFjcm9zcyBldmVyeSB3YXZlXHUyMDE0YW5kIGd1aWRlZCB0cmF2ZWxlcnMgd2l0aCBnZW51aW5lIEN1bHR1cmFsIFJlbGF0aXZpc20uXG4gICAgICA8L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhbXBzLXJvd1wiPiR7c3RhbXBzSHRtbH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJ2b2NhYi1saXN0XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ2b2NhYi1pdGVtIHJlbGF0aXZpc21cIj5cbiAgICAgICAgICA8c3Ryb25nPkZpbmFsIFNjb3JlOjwvc3Ryb25nPiAke3NuYXAuc2NvcmV9IHBvaW50cyBcdTIwMjIgPHN0cm9uZz5Db21wYXNzIEJhZGdlczo8L3N0cm9uZz4gJHtzbmFwLmJhZGdlc30gXHUyMDIyIDxzdHJvbmc+R2VudGxlIFJld2luZHMgVXNlZDo8L3N0cm9uZz4gJHtzbmFwLnJld2luZHNVc2VkfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInNlY29uZGFyeS1idG5cIiBpZD1cImJ0bi12aWN0b3J5LWpvdXJuYWxcIiB0eXBlPVwiYnV0dG9uXCI+VmlldyBGaWVsZCBKb3VybmFsPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLXBsYXktYWdhaW5cIiB0eXBlPVwiYnV0dG9uXCI+UGxheSBBZ2FpbjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxDYXJkRWwucXVlcnlTZWxlY3RvcignI2J0bi1wbGF5LWFnYWluJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpyZXN0YXJ0Jyk7XG4gICAgfSk7XG4gICAgdGhpcy5tb2RhbENhcmRFbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXZpY3Rvcnktam91cm5hbCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucmVuZGVySm91cm5hbE1vZGFsKHNuYXApO1xuICAgIH0pO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFHLElBQUksV0FBVyxTQUFTLElBQUksR0FDOUMsTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRyxTQUFRLFFBQVEsR0FBRyxJQUFJLFVBQVUsUUFBUTtBQUFBLGlCQUMzRCxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUUsR0FBSSxTQUFRLFFBQVEsR0FBRyxFQUFFLEtBQUssUUFBUTtBQUFBLFlBQ2hFLFNBQVEsUUFBUSxHQUFHLElBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxHQUFHLFFBQVE7QUFFM0Qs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QUFNO0FBQUEsVUFDTixZQUFZO0FBQUEsVUFDWixNQUFNO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxVQUNFLE1BQU07QUFBQSxVQUNOLFlBQVk7QUFBQSxVQUNaLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsTUFBTTtBQUFBLFVBQ04sWUFBWTtBQUFBLFVBQ1osTUFBTTtBQUFBLFFBQ1I7QUFBQSxNQUNGO0FBQUEsTUFDQSxVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0EsWUFBWTtBQUFBLE1BQ1YsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLE1BQ1QsTUFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0w7QUFBQSxVQUNFLE1BQU07QUFBQSxVQUNOLFlBQVk7QUFBQSxVQUNaLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsTUFBTTtBQUFBLFVBQ04sWUFBWTtBQUFBLFVBQ1osTUFBTTtBQUFBLFFBQ1I7QUFBQSxNQUNGO0FBQUEsTUFDQSxVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0EsV0FBVztBQUFBLE1BQ1QsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLE1BQ1QsTUFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0w7QUFBQSxVQUNFLE1BQU07QUFBQSxVQUNOLFlBQVk7QUFBQSxVQUNaLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsTUFBTTtBQUFBLFVBQ04sWUFBWTtBQUFBLFVBQ1osTUFBTTtBQUFBLFFBQ1I7QUFBQSxNQUNGO0FBQUEsTUFDQSxVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0EsZUFBZTtBQUFBLE1BQ2IsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLE1BQ1QsTUFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0w7QUFBQSxVQUNFLE1BQU07QUFBQSxVQUNOLFlBQVk7QUFBQSxVQUNaLE1BQU07QUFBQSxRQUNSO0FBQUEsUUFDQTtBQUFBLFVBQ0UsTUFBTTtBQUFBLFVBQ04sWUFBWTtBQUFBLFVBQ1osTUFBTTtBQUFBLFFBQ1I7QUFBQSxNQUNGO0FBQUEsTUFDQSxVQUFVO0FBQUEsSUFDWjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGVBQWlDO0FBQUE7QUFBQSxJQUU1QztBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsV0FBVztBQUFBLE1BQ1gsVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sYUFDRTtBQUFBLE1BQ0YsY0FBYztBQUFBLE1BQ2QsWUFBWTtBQUFBLE1BQ1osY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsV0FBVztBQUFBLE1BQ1gsVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sYUFDRTtBQUFBLE1BQ0YsY0FBYztBQUFBLE1BQ2QsWUFBWTtBQUFBLE1BQ1osY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsV0FBVztBQUFBLE1BQ1gsVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sYUFDRTtBQUFBLE1BQ0YsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsV0FBVztBQUFBLE1BQ1gsVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sYUFDRTtBQUFBLE1BQ0YsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsV0FBVztBQUFBLE1BQ1gsVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sYUFDRTtBQUFBLE1BQ0YsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsV0FBVztBQUFBLE1BQ1gsVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sYUFDRTtBQUFBLE1BQ0YsY0FBYztBQUFBLElBQ2hCO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixhQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixhQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixhQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixhQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixhQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixhQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsSUFDaEI7QUFBQTtBQUFBLElBR0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLGFBQ0U7QUFBQSxNQUNGLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLGFBQ0U7QUFBQSxNQUNGLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLGFBQ0U7QUFBQSxNQUNGLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLGFBQ0U7QUFBQSxNQUNGLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLGFBQ0U7QUFBQSxNQUNGLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLGFBQ0U7QUFBQSxNQUNGLGNBQWM7QUFBQSxJQUNoQjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLHFCQUE2QztBQUFBLElBQ3hEO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixjQUFjO0FBQUEsTUFDZCxXQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsUUFDUDtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osT0FDRTtBQUFBLFVBQ0YsY0FBYztBQUFBLFVBQ2QsVUFDRTtBQUFBLFFBQ0o7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixPQUNFO0FBQUEsVUFDRixjQUFjO0FBQUEsVUFDZCxVQUNFO0FBQUEsUUFDSjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osV0FBVztBQUFBLE1BQ1gsVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLE1BQ1osY0FBYztBQUFBLE1BQ2QsV0FDRTtBQUFBLE1BQ0YsU0FBUztBQUFBLFFBQ1A7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQ0U7QUFBQSxVQUNGLGNBQWM7QUFBQSxVQUNkLFVBQ0U7QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osT0FDRTtBQUFBLFVBQ0YsY0FBYztBQUFBLFVBQ2QsVUFDRTtBQUFBLFFBQ0o7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLGNBQWM7QUFBQSxNQUNkLFdBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxRQUNQO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixPQUNFO0FBQUEsVUFDRixjQUFjO0FBQUEsVUFDZCxVQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQ0U7QUFBQSxVQUNGLGNBQWM7QUFBQSxVQUNkLFVBQ0U7QUFBQSxRQUNKO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRU8sTUFBTSxjQUFjOzs7QUQ5WTNCLE1BQU0sYUFBNkIsQ0FBQyxZQUFZLFNBQVMsUUFBUTtBQUUxRCxNQUFNLFlBQU4sY0FBd0IsY0FBQUMsUUFBTyxNQUFNO0FBQUEsSUFDbEMsU0FBcUI7QUFBQSxJQUNyQixRQUFRO0FBQUEsSUFDUixTQUFTO0FBQUEsSUFDVCxPQUFPO0FBQUEsSUFDUCxlQUFlO0FBQUEsSUFDZixjQUFjO0FBQUEsSUFDZCxTQUFtQixDQUFDO0FBQUEsSUFDcEIsbUJBQTZCLENBQUM7QUFBQSxJQUM5QixjQUEwQztBQUFBLElBQzFDLFdBQVc7QUFBQSxJQUNYLGVBQWU7QUFBQSxJQUVmLFlBQThCLENBQUM7QUFBQSxJQUMvQixjQUE0QixDQUFDO0FBQUEsSUFDN0IsaUJBQWdDO0FBQUEsSUFDaEMsYUFBYTtBQUFBLElBQ2IsWUFBWTtBQUFBLElBQ1osa0JBQWtCO0FBQUEsSUFDbEIsOEJBQTZDO0FBQUEsSUFDN0Msb0JBQW1DO0FBQUE7QUFBQSxJQUduQztBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0EsUUFBMEMsQ0FBQztBQUFBO0FBQUEsSUFHM0MsUUFBUTtBQUFBLElBQ1IsUUFBUTtBQUFBLElBQ1IsV0FBVztBQUFBLElBQ1gsWUFBWTtBQUFBLElBQ1osUUFBUTtBQUFBLElBQ1IsUUFBUTtBQUFBO0FBQUEsSUFHVDtBQUFBLElBQ0E7QUFBQSxJQUVDO0FBQUEsSUFFUixjQUFjO0FBQ1osWUFBTSxXQUFXO0FBQUEsSUFDbkI7QUFBQSxJQUVBLE9BQWE7QUFDWCxXQUFLLFNBQVM7QUFDZCxXQUFLLFFBQVE7QUFDYixXQUFLLFNBQVM7QUFDZCxXQUFLLE9BQU87QUFDWixXQUFLLGVBQWU7QUFDcEIsV0FBSyxjQUFjO0FBQ25CLFdBQUssU0FBUyxDQUFDO0FBQ2YsV0FBSyxtQkFBbUIsQ0FBQyxTQUFTO0FBQ2xDLFdBQUssY0FBYztBQUNuQixXQUFLLFdBQVc7QUFDaEIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssWUFBWSxDQUFDO0FBQ2xCLFdBQUssY0FBYyxDQUFDO0FBQ3BCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssYUFBYTtBQUNsQixXQUFLLFlBQVk7QUFDakIsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyw4QkFBOEI7QUFDbkMsV0FBSyxvQkFBb0I7QUFBQSxJQUMzQjtBQUFBLElBRUEsVUFBZ0I7QUFDZCxXQUFLLEtBQUssTUFBTSxrQkFBa0IsdUNBQXVDO0FBQ3pFLFdBQUssS0FBSyxNQUFNLGlCQUFpQixrQ0FBa0M7QUFDbkUsV0FBSyxLQUFLLE1BQU0sbUJBQW1CLG9DQUFvQztBQUN2RSxXQUFLLEtBQUssTUFBTSxpQkFBaUIsa0NBQWtDO0FBQ25FLFdBQUssS0FBSyxNQUFNLGtCQUFrQixtQ0FBbUM7QUFDckUsV0FBSyxLQUFLLE1BQU0saUJBQWlCLGtDQUFrQztBQUNuRSxXQUFLLEtBQUssTUFBTSxjQUFjLCtCQUErQjtBQUM3RCxXQUFLLEtBQUssTUFBTSxlQUFlLGdDQUFnQztBQUMvRCxXQUFLLEtBQUssTUFBTSxlQUFlLGdDQUFnQztBQUMvRCxXQUFLLEtBQUssTUFBTSxpQkFBaUIsa0NBQWtDO0FBQ25FLFdBQUssS0FBSyxNQUFNLGtCQUFrQixtQ0FBbUM7QUFDckUsV0FBSyxLQUFLLE1BQU0sZUFBZSxnQ0FBZ0M7QUFBQSxJQUNqRTtBQUFBLElBRUEsU0FBZTtBQUViLFdBQUssVUFBVSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsZ0JBQWdCLEVBQUUsVUFBVSxHQUFHLEVBQUUsU0FBUyxDQUFDO0FBRy9FLFdBQUssaUJBQWlCLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBQ3BELFdBQUssZUFBZSxLQUFLLElBQUksV0FBVyxHQUFHLEdBQUcsS0FBSyxLQUFLLGVBQWUsRUFBRSxVQUFVLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFDbEcsV0FBSyxnQkFBZ0IsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFHbkQsV0FBSyxRQUFRLENBQUM7QUFDZCxpQkFBVyxPQUFPLFlBQVk7QUFDNUIsYUFBSyxNQUFNLEdBQUcsSUFBSSxLQUFLLGlCQUFpQixHQUFHO0FBQUEsTUFDN0M7QUFHQSxXQUFLLG1CQUFtQixLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsRUFBRTtBQUN2RCxXQUFLLG1CQUFtQixLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsRUFBRTtBQUN2RCxXQUFLLHFCQUFxQixLQUFLLElBQzVCLEtBQUssR0FBRyxHQUFHLElBQUk7QUFBQSxRQUNkLFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxRQUNQLFVBQVUsRUFBRSxPQUFPLElBQUk7QUFBQSxNQUN6QixDQUFDLEVBQ0EsVUFBVSxHQUFHLEVBQ2IsU0FBUyxFQUFFLEVBQ1gsV0FBVyxLQUFLO0FBR25CLFdBQUssWUFBWSxLQUFLLE1BQU0sT0FBTyxLQUFLLE1BQU0sTUFBTTtBQUdwRCxZQUFNLFdBQVcsQ0FBQyxhQUFrQztBQUNsRCxZQUFJLENBQUMsS0FBSyxNQUFNLFNBQVMsRUFBRztBQUM1QixhQUFLLFlBQVksU0FBUyxPQUFPLFNBQVMsTUFBTTtBQUFBLE1BQ2xEO0FBQ0EsV0FBSyxNQUFNLEdBQUcsVUFBVSxRQUFRO0FBR2hDLFdBQUssTUFBTSxHQUFHLGFBQWEsQ0FBQyxVQUFnQyxPQUFzQztBQUNoRyxZQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssZ0JBQWdCLE9BQVE7QUFDOUQsY0FBTSxPQUFPLEtBQUssWUFBWSxLQUFLLENBQUMsTUFBTSxFQUFFLGNBQWMsRUFBRTtBQUM1RCxZQUFJLENBQUMsUUFBUSxLQUFLLFlBQWE7QUFDL0IsY0FBTSxrQkFBa0I7QUFDeEIsY0FBTSxRQUFRLFFBQVE7QUFDdEIsYUFBSyxhQUFhO0FBQ2xCLGFBQUssaUJBQWlCLEtBQUssS0FBSztBQUNoQyxhQUFLLFVBQVUsU0FBUyxFQUFFO0FBQzFCLGFBQUssT0FBTyxJQUFJLEVBQUUsU0FBUyxLQUFLLFdBQVcsT0FBTyxNQUFNLFVBQVUsSUFBSSxNQUFNLGVBQWUsQ0FBQztBQUM1RixhQUFLLHNCQUFzQjtBQUFBLE1BQzdCLENBQUM7QUFFRCxXQUFLLE1BQU07QUFBQSxRQUNUO0FBQUEsUUFDQSxDQUFDLFVBQWdDLElBQW1DLE9BQWUsVUFBa0I7QUFDbkcsZ0JBQU0sT0FBTyxLQUFLLFlBQVksS0FBSyxDQUFDLE1BQU0sRUFBRSxjQUFjLEVBQUU7QUFDNUQsY0FBSSxDQUFDLFFBQVEsQ0FBQyxLQUFLLFdBQVk7QUFDL0IsZUFBSyxVQUFVLFlBQVksT0FBTyxLQUFLO0FBQ3ZDLGVBQUsscUJBQXFCLE9BQU8sS0FBSztBQUFBLFFBQ3hDO0FBQUEsTUFDRjtBQUVBLFdBQUssTUFBTSxHQUFHLFdBQVcsQ0FBQyxVQUFnQyxPQUFzQztBQUM5RixjQUFNLE9BQU8sS0FBSyxZQUFZLEtBQUssQ0FBQyxNQUFNLEVBQUUsY0FBYyxFQUFFO0FBQzVELFlBQUksQ0FBQyxRQUFRLENBQUMsS0FBSyxXQUFZO0FBQy9CLGFBQUssYUFBYTtBQUNsQixhQUFLLG9CQUFvQjtBQUV6QixjQUFNLE9BQU8sS0FBSyxXQUFXLEtBQUssVUFBVSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQy9ELFlBQUksTUFBTTtBQUNSLGVBQUssYUFBYSxNQUFNLEtBQUssUUFBUTtBQUFBLFFBQ3ZDLE9BQU87QUFDTCxlQUFLLFVBQVUsU0FBUyxFQUFFO0FBQzFCLGVBQUssT0FBTyxJQUFJO0FBQUEsWUFDZCxTQUFTLEtBQUs7QUFBQSxZQUNkLEdBQUcsS0FBSztBQUFBLFlBQ1IsR0FBRyxLQUFLO0FBQUEsWUFDUixPQUFPO0FBQUEsWUFDUCxVQUFVO0FBQUEsWUFDVixNQUFNO0FBQUEsVUFDUixDQUFDO0FBQUEsUUFDSDtBQUFBLE1BQ0YsQ0FBQztBQUdELFlBQU0sVUFBVSxNQUFNLEtBQUssZ0JBQWdCO0FBQzNDLFlBQU0sWUFBWSxNQUFNLEtBQUssa0JBQWtCO0FBQy9DLFlBQU0sbUJBQW1CLE1BQU0sS0FBSyxxQkFBcUI7QUFDekQsWUFBTSxrQkFBa0IsTUFBTSxLQUFLLG9CQUFvQjtBQUN2RCxZQUFNLHFCQUFxQixDQUFDLFlBQW9CLGVBQzlDLEtBQUssdUJBQXVCLFlBQVksVUFBVTtBQUNwRCxZQUFNLGtCQUFrQixDQUFDLFNBQWtCLEtBQUssb0JBQW9CLElBQUk7QUFDeEUsWUFBTSxpQkFBaUIsQ0FBQyxRQUFzQixLQUFLLGVBQWUsR0FBRztBQUVyRSxpQkFBVyxHQUFHLFlBQVksT0FBTztBQUNqQyxpQkFBVyxHQUFHLGNBQWMsU0FBUztBQUNyQyxpQkFBVyxHQUFHLHNCQUFzQixnQkFBZ0I7QUFDcEQsaUJBQVcsR0FBRyxxQkFBcUIsZUFBZTtBQUNsRCxpQkFBVyxHQUFHLHdCQUF3QixrQkFBa0I7QUFDeEQsaUJBQVcsR0FBRyxxQkFBcUIsZUFBZTtBQUNsRCxpQkFBVyxHQUFHLG9CQUFvQixjQUFjO0FBR2hELFdBQUssa0JBQWtCLENBQUMsTUFBcUI7QUFDM0MsWUFBSSxFQUFFLE9BQVE7QUFDZCxjQUFNLE1BQU0sRUFBRSxJQUFJLFlBQVk7QUFDOUIsWUFBSSxRQUFRLEtBQUs7QUFDZixnQkFBTSxXQUFXO0FBQ2pCO0FBQUEsUUFDRjtBQUNBLFlBQUksS0FBSyxXQUFXLFlBQVksUUFBUSxXQUFXLFFBQVEsTUFBTTtBQUMvRCxZQUFFLGVBQWU7QUFDakIsZUFBSyxnQkFBZ0I7QUFDckI7QUFBQSxRQUNGO0FBQ0EsWUFBSSxLQUFLLFdBQVcsVUFBVztBQUMvQixZQUFJLEtBQUssZ0JBQWdCLFFBQVE7QUFDL0IsY0FBSSxRQUFRLElBQUssTUFBSyxlQUFlLFVBQVU7QUFBQSxtQkFDdEMsUUFBUSxJQUFLLE1BQUssZUFBZSxPQUFPO0FBQUEsbUJBQ3hDLFFBQVEsSUFBSyxNQUFLLGVBQWUsUUFBUTtBQUFBLG1CQUN6QyxRQUFRLElBQUssWUFBVyxLQUFLLHFCQUFxQixJQUFJO0FBQUEsUUFDakUsV0FBVyxLQUFLLGdCQUFnQixjQUFjLFFBQVEsV0FBVyxRQUFRLE1BQU07QUFDN0UsWUFBRSxlQUFlO0FBQ2pCLGVBQUsscUJBQXFCO0FBQUEsUUFDNUIsV0FBVyxLQUFLLGdCQUFnQixhQUFhLFFBQVEsV0FBVyxRQUFRLE1BQU07QUFDNUUsWUFBRSxlQUFlO0FBQ2pCLGVBQUssb0JBQW9CO0FBQUEsUUFDM0IsV0FBVyxLQUFLLGdCQUFnQixjQUFjLFFBQVEsWUFBWSxRQUFRLE1BQU07QUFDOUUscUJBQVcsS0FBSyxxQkFBcUIsS0FBSztBQUFBLFFBQzVDO0FBQUEsTUFDRjtBQUNBLGFBQU8saUJBQWlCLFdBQVcsS0FBSyxlQUFlO0FBRXZELFdBQUssT0FBTyxLQUFLLFlBQVksTUFBTTtBQUNqQyxhQUFLLE1BQU0sSUFBSSxVQUFVLFFBQVE7QUFDakMsbUJBQVcsSUFBSSxZQUFZLE9BQU87QUFDbEMsbUJBQVcsSUFBSSxjQUFjLFNBQVM7QUFDdEMsbUJBQVcsSUFBSSxzQkFBc0IsZ0JBQWdCO0FBQ3JELG1CQUFXLElBQUkscUJBQXFCLGVBQWU7QUFDbkQsbUJBQVcsSUFBSSx3QkFBd0Isa0JBQWtCO0FBQ3pELG1CQUFXLElBQUkscUJBQXFCLGVBQWU7QUFDbkQsbUJBQVcsSUFBSSxvQkFBb0IsY0FBYztBQUNqRCxZQUFJLEtBQUssaUJBQWlCO0FBQ3hCLGlCQUFPLG9CQUFvQixXQUFXLEtBQUssZUFBZTtBQUFBLFFBQzVEO0FBQUEsTUFDRixDQUFDO0FBRUQsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRVEsaUJBQWlCLFVBQW9DO0FBQzNELFlBQU0sT0FBTyxVQUFVLFFBQVE7QUFDL0IsWUFBTSxZQUFZLEtBQUssSUFBSSxVQUFVLEdBQUcsQ0FBQyxFQUFFLFNBQVMsRUFBRTtBQUN0RCxZQUFNLE9BQU8sS0FBSyxJQUFJLFNBQVM7QUFDL0IsWUFBTSxRQUFRLEtBQUssSUFBSSxTQUFTO0FBQ2hDLFlBQU0sU0FBUyxLQUFLLElBQUksTUFBTSxHQUFHLEtBQUssS0FBSyxTQUFTLEVBQUUsVUFBVSxHQUFHO0FBQ25FLFlBQU0sWUFBWSxLQUFLLElBQ3BCLEtBQUssR0FBRyxJQUFJLEtBQUssT0FBTztBQUFBLFFBQ3ZCLFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLGlCQUFpQjtBQUFBLE1BQ25CLENBQUMsRUFDQSxVQUFVLEdBQUc7QUFDaEIsWUFBTSxVQUFVLEtBQUssSUFDbEIsS0FBSyxHQUFHLElBQUksS0FBSyxVQUFVO0FBQUEsUUFDMUIsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsT0FBTztBQUFBLE1BQ1QsQ0FBQyxFQUNBLFVBQVUsR0FBRztBQUNoQixZQUFNLFdBQVcsS0FBSyxJQUNuQixLQUFLLEdBQUcsR0FBRyxLQUFLLFNBQVM7QUFBQSxRQUN4QixZQUFZO0FBQUEsUUFDWixVQUFVO0FBQUEsUUFDVixPQUFPO0FBQUEsUUFDUCxpQkFBaUI7QUFBQSxRQUNqQixTQUFTLEVBQUUsTUFBTSxHQUFHLE9BQU8sR0FBRyxLQUFLLEdBQUcsUUFBUSxFQUFFO0FBQUEsTUFDbEQsQ0FBQyxFQUNBLFVBQVUsR0FBRztBQUVoQixnQkFBVSxJQUFJLENBQUMsTUFBTSxPQUFPLFFBQVEsV0FBVyxTQUFTLFFBQVEsQ0FBQztBQUdqRSxnQkFBVSxlQUFlLElBQUksY0FBQUEsUUFBTyxLQUFLLFVBQVUsTUFBTSxLQUFLLEtBQUssR0FBRyxHQUFHLGNBQUFBLFFBQU8sS0FBSyxVQUFVLFFBQVE7QUFDdkcsZ0JBQVUsR0FBRyxlQUFlLE1BQU07QUFDaEMsWUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLGdCQUFnQixPQUFRO0FBQzlELGNBQU0sa0JBQWtCO0FBQ3hCLGFBQUssZUFBZSxRQUFRO0FBQUEsTUFDOUIsQ0FBQztBQUVELGFBQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsR0FBRztBQUFBLFFBQ0gsR0FBRztBQUFBLFFBQ0gsR0FBRztBQUFBLFFBQ0gsR0FBRztBQUFBLE1BQ0w7QUFBQSxJQUNGO0FBQUEsSUFFUSxZQUFZLE9BQWUsUUFBc0I7QUFDdkQsWUFBTSxhQUFhLFNBQVM7QUFDNUIsWUFBTSxxQkFBcUIsU0FBUztBQUdwQyxZQUFNLFVBQVUsS0FBSyxJQUFJLFFBQVEsTUFBTSxTQUFTLElBQUk7QUFDcEQsV0FBSyxRQUFRLFlBQVksUUFBUSxHQUFHLFNBQVMsQ0FBQyxFQUFFLFNBQVMsT0FBTztBQUdoRSxZQUFNLFVBQVUscUJBQXFCLEtBQUssYUFBYSxLQUFLO0FBQzVELFlBQU0sYUFBYSxxQkFBcUIsS0FBSztBQUM3QyxZQUFNLFVBQVUsS0FBSyxJQUFJLEtBQUssU0FBUyxVQUFVLFVBQVU7QUFFM0QsV0FBSyxRQUFRLGNBQUFBLFFBQU8sS0FBSyxNQUFNLEtBQUssTUFBTSxXQUFXLGFBQWEsT0FBTyxLQUFLLEdBQUcsS0FBSyxHQUFHO0FBQ3pGLFdBQUssUUFBUSxLQUFLLE1BQU0sVUFBVSxXQUFXLGFBQWEsT0FBTyxLQUFLO0FBQ3RFLFdBQUssV0FBVyxLQUFLLElBQUksSUFBSSxLQUFLLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFDckQsV0FBSyxZQUFZLFFBQVEsS0FBSztBQUM5QixZQUFNLFFBQVEsS0FBSyxZQUFZLEtBQUs7QUFFcEMsV0FBSyxhQUFhLFlBQVksUUFBUSxHQUFHLEtBQUssS0FBSztBQUNuRCxXQUFLLGFBQWEsUUFBUSxPQUFPLEtBQUssS0FBSztBQUMzQyxZQUFNLFlBQVksS0FBSyxRQUFRO0FBQy9CLFdBQUssYUFBYSxhQUFhLFdBQVcsU0FBUztBQUVuRCxXQUFLLGVBQWUsTUFBTTtBQUMxQixXQUFLLGVBQWUsVUFBVSxTQUFVLElBQUk7QUFDNUMsV0FBSyxlQUFlO0FBQUEsUUFDbEIsS0FBSyxXQUFXO0FBQUEsUUFDaEIsS0FBSyxRQUFRLEtBQUssUUFBUSxJQUFJO0FBQUEsUUFDOUIsUUFBUTtBQUFBLFFBQ1IsS0FBSyxRQUFRO0FBQUEsUUFDYjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLGNBQWMsTUFBTTtBQUN6QixXQUFLLGNBQWMsVUFBVSxHQUFHLFNBQVUsSUFBSTtBQUM5QyxXQUFLLGNBQWM7QUFBQSxRQUNqQixLQUFLO0FBQUEsUUFDTCxLQUFLLFFBQVEsS0FBSyxRQUFRO0FBQUEsUUFDMUI7QUFBQSxRQUNBLEtBQUs7QUFBQSxRQUNMO0FBQUEsTUFDRjtBQUVBLFdBQUssY0FBYyxVQUFVLFVBQVUsQ0FBQztBQUN4QyxXQUFLLGNBQWMsZ0JBQWdCLEtBQUssV0FBVyxHQUFHLEtBQUssUUFBUSxLQUFLLFFBQVEsSUFBSSxHQUFHLElBQUksS0FBSyxRQUFRLEdBQUcsQ0FBQztBQUM1RyxXQUFLLGNBQWMsZ0JBQWdCLEtBQUssWUFBWSxHQUFHLEtBQUssUUFBUSxLQUFLLFFBQVEsSUFBSSxHQUFHLElBQUksS0FBSyxRQUFRLEdBQUcsQ0FBQztBQUM3RyxXQUFLLGNBQWMsVUFBVSxHQUFHLFNBQVUsQ0FBQztBQUMzQyxXQUFLLGNBQWMsa0JBQWtCLEtBQUssV0FBVyxHQUFHLEtBQUssUUFBUSxLQUFLLFFBQVEsSUFBSSxHQUFHLElBQUksS0FBSyxRQUFRLEdBQUcsQ0FBQztBQUM5RyxXQUFLLGNBQWMsa0JBQWtCLEtBQUssWUFBWSxHQUFHLEtBQUssUUFBUSxLQUFLLFFBQVEsSUFBSSxHQUFHLElBQUksS0FBSyxRQUFRLEdBQUcsQ0FBQztBQUcvRyxXQUFLLFFBQVEsS0FBSyxNQUFNLEtBQUssU0FBUyxxQkFBcUIsT0FBTyxJQUFJO0FBQ3RFLFdBQUssUUFBUSxjQUFBQSxRQUFPLEtBQUs7QUFBQSxRQUN2QixLQUFLLE1BQU0sS0FBSyxTQUFTLHFCQUFxQixPQUFPLGFBQWEsT0FBTyxLQUFLO0FBQUEsUUFDOUU7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUdBLGlCQUFXLFFBQVEsS0FBSyxhQUFhO0FBQ25DLGFBQUssUUFBUSxLQUFLO0FBQ2xCLFlBQUksQ0FBQyxLQUFLLFlBQVk7QUFDcEIsZUFBSyxVQUFVLElBQUksS0FBSztBQUFBLFFBQzFCO0FBQUEsTUFDRjtBQUdBLFlBQU0sY0FBYyxLQUFLLFFBQVEsS0FBSyxRQUFRLEtBQUsscUJBQXFCLEtBQUs7QUFDN0UsWUFBTSxpQkFBaUIsU0FBUyxhQUFhO0FBQzdDLFlBQU0sWUFBWSxLQUFLLElBQUksS0FBSyxpQkFBaUIsV0FBVztBQUM1RCxZQUFNLGNBQWMsS0FBSyxNQUFNLGNBQWMsWUFBWSxHQUFHO0FBRTVELFlBQU0sVUFBVSxLQUFLLElBQUksSUFBSSxLQUFLLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFDckQsWUFBTSxNQUFNLGFBQWEsS0FBSztBQUM5QixZQUFNLFFBQVEsS0FBSyxJQUFJLEtBQUssS0FBSyxPQUFPLFFBQVEsVUFBVSxJQUFJLE1BQU0sS0FBSyxDQUFDLENBQUM7QUFDM0UsWUFBTSxRQUFRLGNBQUFBLFFBQU8sS0FBSyxNQUFNLEtBQUssTUFBTSxZQUFZLElBQUksR0FBRyxLQUFLLEdBQUc7QUFDdEUsWUFBTSxjQUFjLFFBQVEsSUFBSSxNQUFNO0FBQ3RDLFlBQU0sU0FBUyxLQUFLLE9BQU8sUUFBUSxlQUFlLElBQUksUUFBUSxDQUFDO0FBRS9ELFlBQU0sa0JBQWtCLE9BQU8sYUFBYSxtQkFBbUIsRUFBRTtBQUVqRSxpQkFBVyxRQUFRLENBQUMsS0FBSyxRQUFRO0FBQy9CLGNBQU0sSUFBSSxLQUFLLE1BQU0sR0FBRztBQUN4QixjQUFNLE9BQU8sVUFBVSxHQUFHO0FBQzFCLFVBQUUsSUFBSSxTQUFTLE9BQU8sUUFBUTtBQUM5QixVQUFFLElBQUk7QUFDTixVQUFFLElBQUk7QUFDTixVQUFFLElBQUk7QUFDTixVQUFFLFVBQVUsWUFBWSxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBR2hDLFlBQUksRUFBRSxVQUFVLE9BQU8sU0FBUztBQUM5QixVQUFDLEVBQUUsVUFBVSxNQUFNLFFBQWtDLE1BQU0sQ0FBQyxRQUFRLEdBQUcsQ0FBQyxRQUFRLEdBQUcsT0FBTyxLQUFLO0FBQUEsUUFDakc7QUFHQSxVQUFFLE1BQU0sTUFBTTtBQUNkLFVBQUUsTUFBTSxVQUFVLFNBQVUsSUFBSTtBQUNoQyxVQUFFLE1BQU0sZ0JBQWdCLENBQUMsUUFBUSxJQUFJLEdBQUcsQ0FBQyxRQUFRLElBQUksR0FBRyxPQUFPLE9BQU8sRUFBRTtBQUN4RSxVQUFFLE1BQU0sVUFBVSxVQUFVLElBQUk7QUFDaEMsVUFBRSxNQUFNLGdCQUFnQixDQUFDLFFBQVEsR0FBRyxDQUFDLFFBQVEsR0FBRyxPQUFPLE9BQU8sRUFBRTtBQUNoRSxVQUFFLE1BQU0sVUFBVSxHQUFHLEtBQUssT0FBTyxDQUFDO0FBQ2xDLFVBQUUsTUFBTSxrQkFBa0IsQ0FBQyxRQUFRLEdBQUcsQ0FBQyxRQUFRLEdBQUcsT0FBTyxPQUFPLEVBQUU7QUFHbEUsY0FBTSxVQUFVLHFCQUFxQixLQUFLLGFBQWEsS0FBSztBQUM1RCxVQUFFLE1BQU0sVUFBVSxLQUFLLE9BQU8sSUFBSTtBQUNsQyxVQUFFLE1BQU0sZ0JBQWdCLENBQUMsUUFBUSxJQUFJLEdBQUcsUUFBUSxJQUFJLFVBQVUsR0FBRyxRQUFRLEdBQUcsU0FBUyxFQUFFO0FBR3ZGLGNBQU0sYUFBYSxRQUFRLFVBQVU7QUFDckMsY0FBTSxhQUFhLFFBQVE7QUFDM0IsY0FBTSxNQUFNLEtBQUssU0FBUyxJQUFJLEtBQUssU0FBUyxFQUFFLGVBQWU7QUFDN0QsY0FBTSxPQUFPLEtBQUssU0FBUztBQUMzQixjQUFNLE9BQU8sS0FBSyxVQUFVO0FBRTVCLGNBQU0sY0FBYyxRQUFRLFdBQVcsT0FBTztBQUM5QyxjQUFNLFFBQVEsS0FBSyxJQUFJLGFBQWEsTUFBTSxhQUFhLElBQUksSUFBSTtBQUMvRCxVQUFFLE9BQU8sU0FBUyxLQUFLO0FBQ3ZCLFVBQUUsT0FBTyxZQUFZLEdBQUcsQ0FBQyxVQUFVLElBQUksQ0FBQztBQUd4QyxjQUFNLFlBQVksYUFBYyxRQUFRLE1BQU0sS0FBSyxLQUFNLHFCQUFxQixLQUFLO0FBQ25GLGNBQU0sVUFBVSxhQUFhLEtBQUsscUJBQXFCLEtBQUs7QUFDNUQsVUFBRSxVQUNDLFlBQVksU0FBUyxFQUNyQixZQUFZLEdBQUcsUUFBUSxJQUFJLFdBQVcscUJBQXFCLEtBQUssR0FBRztBQUN0RSxVQUFFLFFBQ0MsWUFBWSxPQUFPLEVBQ25CLFlBQVksR0FBRyxRQUFRLEtBQUsscUJBQXFCLEtBQUssR0FBRztBQUU1RCxVQUFFLFNBQ0MsWUFBWSxRQUFRLElBQUksSUFBSSxDQUFDLFFBQVEsSUFBSSxFQUFFLEVBQzNDLFdBQVcsQ0FBQyxtQkFBbUIsU0FBUyxHQUFHO0FBQUEsTUFDaEQsQ0FBQztBQUdELFdBQUssc0JBQXNCO0FBQUEsSUFDN0I7QUFBQSxJQUVPLGtCQUF3QjtBQUM3QixZQUFNLGtCQUFrQjtBQUN4QixZQUFNLFFBQVEsVUFBVTtBQUN4QixXQUFLLFNBQVM7QUFDZCxXQUFLLFFBQVE7QUFDYixXQUFLLFNBQVM7QUFDZCxXQUFLLE9BQU87QUFDWixXQUFLLGVBQWU7QUFDcEIsV0FBSyxjQUFjO0FBQ25CLFdBQUssU0FBUyxDQUFDO0FBQ2YsV0FBSyxtQkFBbUIsQ0FBQyxTQUFTO0FBQ2xDLFdBQUssZUFBZTtBQUNwQixXQUFLLGlCQUFpQjtBQUN0QixXQUFLLGNBQWMsQ0FBQztBQUNwQixXQUFLLFlBQVksU0FBUztBQUFBLElBQzVCO0FBQUEsSUFFTyxvQkFBMEI7QUFDL0IsV0FBSyxnQkFBZ0I7QUFBQSxJQUN2QjtBQUFBLElBRVEsY0FBYyxTQUF1QjtBQUMzQyxXQUFLLE9BQU87QUFDWixXQUFLLGVBQWU7QUFDcEIsV0FBSyxZQUFZLGFBQWEsT0FBTyxDQUFDLE1BQU0sRUFBRSxTQUFTLE9BQU87QUFDOUQsV0FBSyxhQUFhO0FBQUEsSUFDcEI7QUFBQSxJQUVRLFlBQVksV0FBeUI7QUFDM0MsWUFBTSxVQUFVLFNBQVMsU0FBUztBQUNsQyxVQUFJLENBQUMsUUFBUztBQUNkLFVBQUksQ0FBQyxLQUFLLGlCQUFpQixTQUFTLFNBQVMsR0FBRztBQUM5QyxhQUFLLGlCQUFpQixLQUFLLFNBQVM7QUFBQSxNQUN0QztBQUNBLFdBQUssY0FBYztBQUNuQixZQUFNLFFBQVEsVUFBVTtBQUN4QixpQkFBVyxLQUFLLGlCQUFpQixPQUFPO0FBQ3hDLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVRLHVCQUE2QjtBQUNuQyxVQUFJLEtBQUssZ0JBQWdCLFVBQVc7QUFDcEMsV0FBSyxjQUFjO0FBQ25CLFlBQU0sUUFBUSxRQUFRO0FBRXRCLFVBQUksS0FBSyxtQkFBbUI7QUFDMUIsY0FBTSxXQUFXLG1CQUFtQixLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sS0FBSyxpQkFBaUI7QUFDL0UsYUFBSyxvQkFBb0I7QUFDekIsWUFBSSxVQUFVO0FBQ1osZUFBSyxjQUFjO0FBQ25CLGdCQUFNLFFBQVEsVUFBVTtBQUN4QixxQkFBVyxLQUFLLGtCQUFrQixRQUFRO0FBQzFDLGVBQUssUUFBUTtBQUNiO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxVQUFJLEtBQUssWUFBWSxXQUFXLEtBQUssS0FBSyxVQUFVLFNBQVMsR0FBRztBQUM5RCxhQUFLLGNBQWM7QUFBQSxNQUNyQjtBQUNBLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVRLHNCQUE0QjtBQUNsQyxVQUFJLEtBQUssZ0JBQWdCLFNBQVU7QUFDbkMsV0FBSyxjQUFjO0FBQ25CLFlBQU0sUUFBUSxRQUFRO0FBQ3RCLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVRLG9CQUFvQixNQUFxQjtBQUMvQyxVQUFJLFFBQVEsS0FBSyxnQkFBZ0IsUUFBUTtBQUN2QyxhQUFLLGNBQWM7QUFDbkIsY0FBTSxRQUFRLFFBQVE7QUFDdEIsYUFBSyxRQUFRO0FBQUEsTUFDZixXQUFXLENBQUMsUUFBUSxLQUFLLGdCQUFnQixXQUFXO0FBQ2xELGFBQUssY0FBYztBQUNuQixjQUFNLFFBQVEsUUFBUTtBQUN0QixhQUFLLFFBQVE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBLElBRVEsdUJBQXVCLGFBQXFCLFlBQTBCO0FBQzVFLFVBQUksQ0FBQyxLQUFLLE9BQU8sU0FBUyxVQUFVLEdBQUc7QUFDckMsYUFBSyxPQUFPLEtBQUssVUFBVTtBQUFBLE1BQzdCO0FBQ0EsV0FBSyxTQUFTO0FBQ2QsV0FBSyxVQUFVO0FBQ2YsV0FBSyxjQUFjO0FBQ25CLFlBQU0sUUFBUSxPQUFPO0FBQ3JCLFdBQUssc0JBQXNCLEtBQUssTUFBTSxRQUFRLEdBQUcsS0FBSyxNQUFNLFNBQVMsR0FBRyxnQkFBZ0I7QUFFeEYsV0FBSyxrQkFBa0IsS0FBSyxZQUFZLENBQUM7QUFFekMsVUFBSSxLQUFLLE9BQU8sYUFBYTtBQUMzQixjQUFNLFdBQVcsS0FBSyxPQUFPO0FBQzdCLGFBQUssY0FBYyxRQUFRO0FBQzNCLGNBQU0sWUFBWSxLQUFLO0FBQ3ZCLGFBQUssOEJBQThCO0FBQ25DLFlBQUksV0FBVztBQUNiLGVBQUssWUFBWSxTQUFTO0FBQUEsUUFDNUIsT0FBTztBQUNMLGVBQUssUUFBUTtBQUFBLFFBQ2Y7QUFBQSxNQUNGLE9BQU87QUFFTCxhQUFLLFNBQVM7QUFDZCxhQUFLLGNBQWM7QUFDbkIsY0FBTSxRQUFRLFNBQVM7QUFDdkIsY0FBTSxPQUFPLEtBQUssWUFBWTtBQUM5QixhQUFLLGtCQUFrQixJQUFJO0FBQzNCLG1CQUFXLEtBQUssaUJBQWlCLElBQUk7QUFDckMsYUFBSyxRQUFRO0FBQUEsTUFDZjtBQUFBLElBQ0Y7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixpQkFBVyxLQUFLLEtBQUssYUFBYTtBQUNoQyxVQUFFLFVBQVUsUUFBUTtBQUFBLE1BQ3RCO0FBQ0EsV0FBSyxjQUFjLENBQUM7QUFDcEIsV0FBSyxpQkFBaUI7QUFBQSxJQUN4QjtBQUFBLElBRVEsZ0JBQXNCO0FBQzVCLFlBQU0sT0FBTyxLQUFLLFVBQVUsTUFBTTtBQUNsQyxVQUFJLENBQUMsS0FBTTtBQUVYLFlBQU0sSUFBSSxLQUFLO0FBQ2YsWUFBTSxJQUFJLEtBQUs7QUFDZixZQUFNLFNBQVMsS0FBSyxXQUFXLElBQUk7QUFDbkMsWUFBTSxTQUFTLEtBQUs7QUFFcEIsWUFBTSxZQUFZLEtBQUssSUFBSSxVQUFVLFFBQVEsTUFBTSxFQUFFLFNBQVMsRUFBRTtBQUNoRSxZQUFNLGFBQWEsS0FBSyxJQUFJLFNBQVM7QUFDckMsWUFBTSxLQUFLLEtBQUssSUFBSSxTQUFTO0FBRzdCLFNBQUcsVUFBVSxTQUFVLElBQUk7QUFDM0IsU0FBRyxnQkFBZ0IsQ0FBQyxJQUFJLElBQUksR0FBRyxDQUFDLElBQUksSUFBSSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQ25ELFNBQUcsVUFBVSxVQUFVLENBQUM7QUFDeEIsU0FBRyxnQkFBZ0IsQ0FBQyxJQUFJLEdBQUcsQ0FBQyxJQUFJLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFDM0MsU0FBRyxVQUFVLEdBQUcsU0FBVSxDQUFDO0FBQzNCLFNBQUcsa0JBQWtCLENBQUMsSUFBSSxHQUFHLENBQUMsSUFBSSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBRzdDLFNBQUcsVUFBVSxLQUFLLFVBQVUsSUFBSTtBQUNoQyxTQUFHLGtCQUFrQixDQUFDLElBQUksSUFBSSxHQUFHLENBQUMsSUFBSSxJQUFJLEdBQUcsSUFBSSxJQUFJLElBQUksSUFBSSxFQUFFO0FBRy9ELFlBQU0sV0FBVyxLQUFLLElBQUksSUFBSSxLQUFLLE1BQU0sSUFBSSxJQUFJLENBQUM7QUFDbEQsWUFBTSxRQUFRLENBQUMsSUFBSSxJQUFJLFdBQVcsT0FBTztBQUN6QyxZQUFNLE9BQU8sS0FBSyxJQUFJLE1BQU0sT0FBTyxHQUFHLEtBQUssSUFBSSxFQUFFLGVBQWUsVUFBVSxRQUFRO0FBR2xGLFlBQU0sV0FBVyxRQUFRLFdBQVcsTUFBTTtBQUMxQyxZQUFNLFlBQVksS0FBSyxJQUFJLElBQUksSUFBSSxJQUFJLFdBQVcsRUFBRTtBQUVwRCxZQUFNLGFBQWEsS0FBSyxJQUNyQixLQUFLLFVBQVUsQ0FBQyxJQUFJLEtBQUssSUFBSSxNQUFNLEtBQUssS0FBSyxLQUFLLE9BQU8sWUFBWSxHQUFHO0FBQUEsUUFDdkUsWUFBWTtBQUFBLFFBQ1osVUFBVSxJQUFJLE1BQU0sU0FBUztBQUFBLFFBQzdCLE9BQU87QUFBQSxRQUNQLFdBQVc7QUFBQSxNQUNiLENBQUMsRUFDQSxVQUFVLEdBQUcsQ0FBQztBQUVqQixZQUFNLFlBQVksS0FBSyxJQUNwQixLQUFLLFVBQVUsQ0FBQyxJQUFJLEtBQUssSUFBSSxNQUFNLEtBQUssS0FBSyxLQUFLLE9BQU87QUFBQSxRQUN4RCxZQUFZO0FBQUEsUUFDWixVQUFVLElBQUksTUFBTSxTQUFTO0FBQUEsUUFDN0IsT0FBTztBQUFBLFFBQ1AsVUFBVSxFQUFFLE9BQU8sVUFBVTtBQUFBLE1BQy9CLENBQUMsRUFDQSxVQUFVLEdBQUcsQ0FBQztBQUVqQixZQUFNLFFBQVEsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLE1BQU0sS0FBSyxLQUFLLFVBQVUsSUFBSSxVQUFVLFNBQVMsQ0FBQztBQUN0RixZQUFNLFdBQVcsS0FBSyxJQUNuQixLQUFLLFVBQVUsT0FBTyxLQUFLLFdBQVc7QUFBQSxRQUNyQyxZQUFZO0FBQUEsUUFDWixVQUFVLElBQUksTUFBTSxTQUFTO0FBQUEsUUFDN0IsT0FBTztBQUFBLFFBQ1AsVUFBVSxFQUFFLE9BQU8sVUFBVTtBQUFBLE1BQy9CLENBQUMsRUFDQSxVQUFVLEdBQUcsQ0FBQztBQUVqQixnQkFBVSxJQUFJLENBQUMsWUFBWSxJQUFJLE1BQU0sWUFBWSxXQUFXLFFBQVEsQ0FBQztBQUNyRSxnQkFBVSxRQUFRLEdBQUcsQ0FBQztBQUN0QixnQkFBVSxlQUFlLEVBQUUsV0FBVyxNQUFNLGVBQWUsS0FBSyxDQUFDO0FBRWpFLGdCQUFVLEdBQUcsZUFBZSxNQUFNO0FBQ2hDLFlBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxnQkFBZ0IsT0FBUTtBQUM5RCxjQUFNLGtCQUFrQjtBQUN4QixhQUFLLGlCQUFpQixLQUFLO0FBQzNCLGFBQUssc0JBQXNCO0FBQUEsTUFDN0IsQ0FBQztBQUVELFlBQU0sT0FBbUI7QUFBQSxRQUN2QjtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLFlBQVk7QUFBQSxRQUNaLGFBQWE7QUFBQSxRQUNiLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxNQUNUO0FBRUEsV0FBSyxZQUFZLEtBQUssSUFBSTtBQUMxQixVQUFJLENBQUMsS0FBSyxnQkFBZ0I7QUFDeEIsYUFBSyxpQkFBaUIsS0FBSztBQUFBLE1BQzdCO0FBR0EsZ0JBQVUsU0FBUyxJQUFJO0FBQ3ZCLFdBQUssT0FBTyxJQUFJLEVBQUUsU0FBUyxXQUFXLE9BQU8sR0FBRyxVQUFVLEtBQUssTUFBTSxlQUFlLENBQUM7QUFDckYsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSyxzQkFBc0I7QUFBQSxJQUM3QjtBQUFBLElBRVEsd0JBQThCO0FBQ3BDLGlCQUFXLFFBQVEsS0FBSyxhQUFhO0FBQ25DLGFBQUssV0FBVyxNQUFNO0FBQ3RCLFlBQUksS0FBSyxLQUFLLE9BQU8sS0FBSyxnQkFBZ0I7QUFDeEMsZUFBSyxXQUFXLFVBQVUsR0FBRyxVQUFVLElBQUk7QUFDM0MsZUFBSyxXQUFXO0FBQUEsWUFDZCxDQUFDLEtBQUssUUFBUSxJQUFJO0FBQUEsWUFDbEIsQ0FBQyxLQUFLLFNBQVMsSUFBSTtBQUFBLFlBQ25CLEtBQUssUUFBUTtBQUFBLFlBQ2IsS0FBSyxTQUFTO0FBQUEsWUFDZDtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQVcsR0FBVyxHQUE4QjtBQUMxRCxpQkFBVyxPQUFPLFlBQVk7QUFDNUIsY0FBTSxJQUFJLEtBQUssTUFBTSxHQUFHO0FBQ3hCLFlBQ0UsS0FBSyxFQUFFLElBQUksRUFBRSxJQUFJLElBQUksTUFDckIsS0FBSyxFQUFFLElBQUksRUFBRSxJQUFJLElBQUksTUFDckIsS0FBSyxFQUFFLElBQUksRUFBRSxJQUFJLElBQUksTUFDckIsS0FBSyxFQUFFLElBQUksRUFBRSxJQUFJLElBQUksSUFDckI7QUFDQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQSxNQUNGO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLHFCQUFxQixHQUFXLEdBQWlCO0FBQ3ZELFlBQU0sVUFBVSxLQUFLLFdBQVcsR0FBRyxDQUFDO0FBQ3BDLGlCQUFXLE9BQU8sWUFBWTtBQUM1QixjQUFNLElBQUksS0FBSyxNQUFNLEdBQUc7QUFDeEIsVUFBRSxLQUFLLE1BQU07QUFDYixZQUFJLFdBQVcsUUFBUSxhQUFhLEtBQUs7QUFDdkMsWUFBRSxLQUFLLFVBQVUsR0FBRyxVQUFVLElBQUk7QUFDbEMsWUFBRSxLQUFLLGtCQUFrQixDQUFDLEVBQUUsSUFBSSxJQUFJLEdBQUcsQ0FBQyxFQUFFLElBQUksSUFBSSxHQUFHLEVBQUUsSUFBSSxJQUFJLEVBQUUsSUFBSSxJQUFJLEVBQUU7QUFDM0UsWUFBRSxVQUFVLFNBQVMsSUFBSTtBQUFBLFFBQzNCLE9BQU87QUFDTCxZQUFFLFVBQVUsU0FBUyxDQUFDO0FBQUEsUUFDeEI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsc0JBQTRCO0FBQ2xDLGlCQUFXLE9BQU8sWUFBWTtBQUM1QixjQUFNLElBQUksS0FBSyxNQUFNLEdBQUc7QUFDeEIsVUFBRSxLQUFLLE1BQU07QUFDYixVQUFFLFVBQVUsU0FBUyxDQUFDO0FBQUEsTUFDeEI7QUFBQSxJQUNGO0FBQUEsSUFFTyxlQUFlLFVBQWlDO0FBQ3JELFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxnQkFBZ0IsT0FBUSxRQUFPO0FBQ3JFLFVBQUksS0FBSyxZQUFZLFdBQVcsRUFBRyxRQUFPO0FBRTFDLFVBQUksT0FBTyxLQUFLLFlBQVksS0FBSyxDQUFDLE1BQU0sRUFBRSxLQUFLLE9BQU8sS0FBSyxrQkFBa0IsQ0FBQyxFQUFFLFdBQVc7QUFDM0YsVUFBSSxDQUFDLE1BQU07QUFFVCxjQUFNLFdBQVcsS0FBSyxZQUFZLE9BQU8sQ0FBQyxNQUFNLENBQUMsRUFBRSxXQUFXO0FBQzlELFlBQUksU0FBUyxXQUFXLEVBQUcsUUFBTztBQUNsQyxpQkFBUyxLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUUsUUFBUSxFQUFFLEtBQUs7QUFDekMsZUFBTyxTQUFTLENBQUM7QUFBQSxNQUNuQjtBQUVBLFlBQU0sT0FBTyxLQUFLLE1BQU0sUUFBUTtBQUNoQyxXQUFLLGFBQWE7QUFDbEIsV0FBSyxVQUFVLFNBQVMsRUFBRTtBQUMxQixXQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ2QsU0FBUyxLQUFLO0FBQUEsUUFDZCxHQUFHLEtBQUs7QUFBQSxRQUNSLEdBQUcsS0FBSyxJQUFJO0FBQUEsUUFDWixPQUFPO0FBQUEsUUFDUCxVQUFVO0FBQUEsUUFDVixNQUFNO0FBQUEsUUFDTixZQUFZLE1BQU07QUFDaEIsZUFBSyxhQUFhLE1BQU8sUUFBUTtBQUFBLFFBQ25DO0FBQUEsTUFDRixDQUFDO0FBQ0QsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLGFBQWEsTUFBa0IsWUFBZ0M7QUFDckUsVUFBSSxDQUFDLEtBQUssWUFBWSxTQUFTLElBQUksRUFBRztBQUN0QyxZQUFNLE9BQU8sS0FBSyxNQUFNLFVBQVU7QUFFbEMsVUFBSSxLQUFLLEtBQUssYUFBYSxZQUFZO0FBRXJDLGNBQU0sUUFBUSxTQUFTO0FBQ3ZCLGNBQU0sUUFBUSxjQUFjLEVBQUUsUUFBUSxJQUFJLENBQUM7QUFFM0MsYUFBSyxTQUFTO0FBQ2QsYUFBSyxVQUFVO0FBQ2YsYUFBSyxnQkFBZ0I7QUFDckIsWUFBSSxLQUFLLEtBQUssWUFBWTtBQUN4QixlQUFLLGdCQUFnQjtBQUFBLFFBQ3ZCO0FBR0EsYUFBSyxjQUFjLEtBQUssWUFBWSxPQUFPLENBQUMsTUFBTSxNQUFNLElBQUk7QUFDNUQsYUFBSyxVQUFVLFFBQVE7QUFFdkIsWUFBSSxLQUFLLG1CQUFtQixLQUFLLEtBQUssSUFBSTtBQUN4QyxlQUFLLGlCQUFpQixLQUFLLFlBQVksQ0FBQyxHQUFHLEtBQUssTUFBTTtBQUN0RCxlQUFLLHNCQUFzQjtBQUFBLFFBQzdCO0FBR0EsYUFBSyxPQUFPLElBQUk7QUFBQSxVQUNkLFNBQVMsS0FBSztBQUFBLFVBQ2QsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFVBQ04sTUFBTTtBQUFBLFFBQ1IsQ0FBQztBQUNELGFBQUssc0JBQXNCLEtBQUssR0FBRyxLQUFLLElBQUksSUFBSSxlQUFlO0FBQy9ELGFBQUssa0JBQWtCLEtBQUssR0FBRyxLQUFLLElBQUksSUFBSSw4QkFBeUIsV0FBVyxVQUFVLFVBQVUsRUFBRSxHQUFHO0FBRXpHLGFBQUssc0JBQXNCO0FBQzNCLGFBQUssa0JBQWtCO0FBQ3ZCLGFBQUssUUFBUTtBQUFBLE1BQ2YsT0FBTztBQUVMLGFBQUssb0JBQW9CLE1BQU0sVUFBVTtBQUFBLE1BQzNDO0FBQUEsSUFDRjtBQUFBLElBRVEsb0JBQW9CLE1BQWtCLFlBQTJDO0FBQ3ZGLFVBQUksS0FBSyxZQUFhO0FBQ3RCLFdBQUssY0FBYztBQUNuQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxrQkFBa0I7QUFDdkIsWUFBTSxRQUFRLFFBQVE7QUFFdEIsWUFBTSxRQUFRLEtBQUssV0FBVyxLQUFLLFFBQVE7QUFDM0MsV0FBSyxRQUFRO0FBQ2IsV0FBSyxRQUFRLEtBQUs7QUFDbEIsV0FBSyxVQUFVLFNBQVMsRUFBRTtBQUUxQixXQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ2QsU0FBUyxLQUFLO0FBQUEsUUFDZCxHQUFHO0FBQUEsUUFDSCxHQUFHLEtBQUs7QUFBQSxRQUNSLE9BQU87QUFBQSxRQUNQLFVBQVU7QUFBQSxRQUNWLE1BQU07QUFBQSxRQUNOLFlBQVksTUFBTTtBQUNoQixlQUFLLGNBQWM7QUFBQSxRQUNyQjtBQUFBLE1BQ0YsQ0FBQztBQUVELFdBQUssaUJBQWlCLEtBQUssS0FBSztBQUNoQyxXQUFLLHNCQUFzQjtBQUMzQixXQUFLLGNBQWM7QUFDbkIsaUJBQVcsS0FBSyxnQkFBZ0IsRUFBRSxNQUFNLEtBQUssTUFBTSxXQUFXLENBQUM7QUFDL0QsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRVEsb0JBQTBCO0FBQ2hDLFVBQUksS0FBSyxVQUFVLFNBQVMsS0FBSyxLQUFLLFlBQVksU0FBUyxHQUFHO0FBRTVELFlBQUksS0FBSyxZQUFZLFdBQVcsS0FBSyxLQUFLLFVBQVUsU0FBUyxHQUFHO0FBQzlELGVBQUssYUFBYTtBQUFBLFFBQ3BCO0FBQ0E7QUFBQSxNQUNGO0FBR0EsWUFBTSxXQUFXLG1CQUFtQixLQUFLLENBQUMsTUFBTSxFQUFFLGNBQWMsS0FBSyxJQUFJO0FBQ3pFLFVBQUksQ0FBQyxTQUFVO0FBRWYsVUFBSSxLQUFLLFNBQVMsR0FBRztBQUNuQixhQUFLLG9CQUFvQixTQUFTO0FBQ2xDLGFBQUssOEJBQThCO0FBQ25DLGFBQUssWUFBWSxZQUFZO0FBQUEsTUFDL0IsV0FBVyxLQUFLLFNBQVMsR0FBRztBQUMxQixhQUFLLDhCQUE4QjtBQUNuQyxhQUFLLGNBQWM7QUFDbkIsY0FBTSxRQUFRLFVBQVU7QUFDeEIsbUJBQVcsS0FBSyxrQkFBa0IsUUFBUTtBQUMxQyxhQUFLLFFBQVE7QUFBQSxNQUNmLE9BQU87QUFDTCxhQUFLLDhCQUE4QjtBQUNuQyxhQUFLLGNBQWM7QUFDbkIsY0FBTSxRQUFRLFVBQVU7QUFDeEIsbUJBQVcsS0FBSyxrQkFBa0IsUUFBUTtBQUMxQyxhQUFLLFFBQVE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBLElBRVEsc0JBQXNCLEdBQVcsR0FBVyxZQUEwQjtBQUU1RSxZQUFNLFdBQVcsS0FBSyxJQUFJLE9BQU8sR0FBRyxHQUFHLElBQUksVUFBVSxJQUFJLEVBQUUsU0FBUyxFQUFFO0FBQ3RFLFdBQUssT0FBTyxJQUFJO0FBQUEsUUFDZCxTQUFTO0FBQUEsUUFDVCxPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxVQUFVO0FBQUEsUUFDVixNQUFNO0FBQUEsUUFDTixZQUFZLE1BQU0sU0FBUyxRQUFRO0FBQUEsTUFDckMsQ0FBQztBQUVELFlBQU0sUUFBUSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsVUFBVSxFQUFFLGVBQWUsSUFBSSxFQUFFLEVBQUUsU0FBUyxFQUFFLEVBQUUsU0FBUyxJQUFJO0FBQ2hHLFdBQUssT0FBTyxJQUFJO0FBQUEsUUFDZCxTQUFTO0FBQUEsUUFDVCxPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxHQUFHLElBQUk7QUFBQSxRQUNQLFVBQVU7QUFBQSxRQUNWLE1BQU07QUFBQSxRQUNOLFlBQVksTUFBTTtBQUNoQixlQUFLLE9BQU8sSUFBSTtBQUFBLFlBQ2QsU0FBUztBQUFBLFlBQ1QsT0FBTztBQUFBLFlBQ1AsR0FBRyxJQUFJO0FBQUEsWUFDUCxVQUFVO0FBQUEsWUFDVixZQUFZLE1BQU0sTUFBTSxRQUFRO0FBQUEsVUFDbEMsQ0FBQztBQUFBLFFBQ0g7QUFBQSxNQUNGLENBQUM7QUFHRCxZQUFNLFNBQVMsQ0FBQyxVQUFVLFNBQVUsVUFBVSxRQUFRO0FBQ3RELGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sTUFBTyxLQUFLLEtBQUssSUFBSSxJQUFLO0FBQ2hDLGNBQU0sT0FBTyxjQUFBQSxRQUFPLEtBQUssUUFBUSxJQUFJLEVBQUU7QUFDdkMsY0FBTSxNQUFNLEtBQUssSUFBSSxPQUFPLEdBQUcsR0FBRyxjQUFBQSxRQUFPLEtBQUssUUFBUSxHQUFHLENBQUMsR0FBRyxPQUFPLElBQUksT0FBTyxNQUFNLEdBQUcsQ0FBQyxFQUFFLFNBQVMsRUFBRTtBQUN0RyxhQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ2QsU0FBUztBQUFBLFVBQ1QsR0FBRyxJQUFJLEtBQUssSUFBSSxHQUFHLElBQUk7QUFBQSxVQUN2QixHQUFHLElBQUksS0FBSyxJQUFJLEdBQUcsSUFBSSxPQUFPO0FBQUEsVUFDOUIsT0FBTztBQUFBLFVBQ1AsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsTUFBTTtBQUFBLFVBQ04sWUFBWSxNQUFNLElBQUksUUFBUTtBQUFBLFFBQ2hDLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRVEsa0JBQWtCLEdBQVcsR0FBVyxPQUFlLE9BQWUsU0FBdUI7QUFDbkcsWUFBTSxNQUFNLEtBQUssSUFDZCxLQUFLLEdBQUcsR0FBRyxPQUFPO0FBQUEsUUFDakIsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1g7QUFBQSxRQUNBLGlCQUFpQjtBQUFBLFFBQ2pCLFNBQVMsRUFBRSxNQUFNLElBQUksT0FBTyxJQUFJLEtBQUssR0FBRyxRQUFRLEVBQUU7QUFBQSxNQUNwRCxDQUFDLEVBQ0EsVUFBVSxHQUFHLEVBQ2IsU0FBUyxFQUFFO0FBRWQsV0FBSyxPQUFPLElBQUk7QUFBQSxRQUNkLFNBQVM7QUFBQSxRQUNULEdBQUcsSUFBSTtBQUFBLFFBQ1AsT0FBTztBQUFBLFFBQ1AsVUFBVTtBQUFBLFFBQ1YsTUFBTTtBQUFBLFFBQ04sWUFBWSxNQUFNLElBQUksUUFBUTtBQUFBLE1BQ2hDLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSx3QkFBOEI7QUFDcEMsV0FBSyxpQkFBaUIsTUFBTTtBQUM1QixXQUFLLGlCQUFpQixNQUFNO0FBRTVCLFlBQU0sVUFBVSxLQUFLLFlBQVksS0FBSyxDQUFDLE1BQU0sRUFBRSxLQUFLLFVBQVU7QUFDOUQsVUFBSSxDQUFDLFdBQVcsS0FBSyxXQUFXLGFBQWEsS0FBSyxnQkFBZ0IsUUFBUTtBQUN4RSxhQUFLLG1CQUFtQixXQUFXLEtBQUs7QUFDeEM7QUFBQSxNQUNGO0FBRUEsWUFBTSxPQUFPLFFBQVEsS0FBSyxnQkFBZ0I7QUFDMUMsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixZQUFNLFlBQVksS0FBSyxNQUFNLFNBQVM7QUFDdEMsWUFBTSxVQUFVLEtBQUssSUFBSSxLQUFLLElBQUksRUFBRTtBQUNwQyxZQUFNLFVBQVUsS0FBSyxJQUFJLFlBQVksS0FBSyxJQUFJLEtBQUssUUFBUSxLQUFLLFFBQVEsS0FBSyxZQUFZLEtBQUssR0FBRztBQUVqRyxXQUFLLG1CQUNGLFlBQVksWUFBWSxTQUFTLE1BQU0sRUFDdkMsaUJBQWlCLFVBQVUsRUFBRSxFQUM3QixRQUFRLElBQUksRUFDWixZQUFZLElBQUksR0FBRyxPQUFPLEVBQzFCLFdBQVcsSUFBSTtBQUVsQixZQUFNLEtBQUssS0FBSyxJQUFJLElBQUksS0FBSyxtQkFBbUIsU0FBUyxFQUFFO0FBQzNELFdBQUssaUJBQWlCLFVBQVUsU0FBVSxHQUFHO0FBQzdDLFdBQUssaUJBQWlCLGdCQUFnQixJQUFJLElBQUksVUFBVSxHQUFHLFVBQVUsS0FBSyxHQUFHLFNBQVMsSUFBSSxFQUFFO0FBQzVGLFdBQUssaUJBQWlCLFVBQVUsR0FBRyxVQUFVLElBQUk7QUFDakQsV0FBSyxpQkFBaUIsa0JBQWtCLElBQUksSUFBSSxVQUFVLEdBQUcsVUFBVSxLQUFLLEdBQUcsU0FBUyxJQUFJLEVBQUU7QUFHOUYsWUFBTSxhQUFhLEtBQUssTUFBTSxRQUFRLEtBQUssUUFBUTtBQUNuRCxZQUFNLFFBQVEsT0FBTyxPQUFPLEtBQUssSUFBSSxLQUFLLEtBQUssTUFBTSxJQUFLO0FBQzFELFdBQUssaUJBQWlCLFVBQVUsR0FBRyxVQUFVLEtBQUs7QUFDbEQsV0FBSyxpQkFBaUI7QUFBQSxRQUNwQixXQUFXLElBQUksV0FBVyxJQUFJLElBQUk7QUFBQSxRQUNsQyxXQUFXLElBQUksV0FBVyxJQUFJLElBQUk7QUFBQSxRQUNsQyxXQUFXLElBQUk7QUFBQSxRQUNmLFdBQVcsSUFBSTtBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBR0EsV0FBSyxpQkFBaUIsVUFBVSxHQUFHLFVBQVUsT0FBTyxLQUFLO0FBQ3pELFdBQUssaUJBQWlCLFVBQVU7QUFDaEMsV0FBSyxpQkFBaUIsT0FBTyxRQUFRLFVBQVUsR0FBRyxRQUFRLFVBQVUsSUFBSSxRQUFRLFNBQVMsQ0FBQztBQUMxRixXQUFLLGlCQUFpQixPQUFPLFdBQVcsR0FBRyxXQUFXLElBQUksV0FBVyxJQUFJLElBQUksQ0FBQztBQUM5RSxXQUFLLGlCQUFpQixXQUFXO0FBQUEsSUFDbkM7QUFBQSxJQUVPLGVBQWUsT0FBcUI7QUFDekMsVUFBSSxLQUFLLFNBQVU7QUFHbkIsVUFBSSxLQUFLLFdBQVcsU0FBUztBQUMzQixhQUFLLGFBQWEsaUJBQWlCLEtBQUs7QUFDeEM7QUFBQSxNQUNGO0FBRUEsVUFBSSxLQUFLLFdBQVcsVUFBVztBQUcvQixVQUFJLEtBQUssa0JBQWtCLEdBQUc7QUFDNUIsYUFBSyxrQkFBa0IsS0FBSyxJQUFJLEdBQUcsS0FBSyxrQkFBa0IsS0FBSztBQUMvRCxhQUFLLGFBQWEsaUJBQWlCLE1BQU07QUFBQSxNQUMzQztBQUVBLFVBQUksS0FBSyxnQkFBZ0IsT0FBUTtBQUdqQyxZQUFNLGtCQUFrQixLQUFLLFlBQVksS0FBSyxDQUFDLE1BQU0sRUFBRSxLQUFLLFVBQVU7QUFDdEUsWUFBTSxjQUFjLEtBQUssTUFBTSxRQUFRO0FBQ3ZDLFlBQU0sWUFBWSxLQUFLLFNBQVMsSUFBSSxLQUFLLEtBQUssU0FBUyxJQUFJLEtBQUs7QUFFaEUsVUFBSSxZQUFZO0FBQ2hCLGlCQUFXLFFBQVEsS0FBSyxhQUFhO0FBQ25DLFlBQUksS0FBSyxjQUFjLEtBQUssWUFBYTtBQUV6QyxZQUFJLEtBQUssS0FBSyxjQUFjLEtBQUssU0FBUyxhQUFhO0FBRXJEO0FBQUEsUUFDRjtBQUVBLGFBQUssU0FBUyxZQUFZO0FBQzFCLGFBQUssVUFBVSxJQUFJLEtBQUs7QUFDeEIsYUFBSyxVQUFVLElBQUksS0FBSztBQUN4QixvQkFBWTtBQUdaLFlBQUksS0FBSyxRQUFRLEtBQUssUUFBUSxRQUFRLEtBQUssV0FBVztBQUNwRCxlQUFLLG9CQUFvQixNQUFNLFFBQVE7QUFDdkM7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLFVBQUksV0FBVztBQUNiLGFBQUssYUFBYSxpQkFBaUIsWUFBWTtBQUMvQyxhQUFLLGFBQWE7QUFDbEIsWUFBSSxLQUFLLGFBQWEsTUFBTTtBQUMxQixlQUFLLFlBQVk7QUFDakIsZ0JBQU0sUUFBUSxRQUFRLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFBQSxRQUN4QztBQUFBLE1BQ0Y7QUFHQSxVQUFJLEtBQUssVUFBVSxTQUFTLEtBQUssQ0FBQyxpQkFBaUI7QUFDakQsY0FBTSxnQkFBZ0IsS0FBSyxTQUFTLElBQUksSUFBSTtBQUM1QyxZQUFJLEtBQUssWUFBWSxTQUFTLGVBQWU7QUFDM0MsZ0JBQU0sV0FBVyxLQUFLLFlBQVk7QUFBQSxZQUNoQyxDQUFDLE1BQU0sTUFBTSxLQUFLLElBQUksTUFBTSxFQUFFLEtBQUs7QUFBQSxZQUNuQyxPQUFPO0FBQUEsVUFDVDtBQUNBLGdCQUFNLFNBQVMsS0FBSyxRQUFRO0FBQzVCLGNBQUksS0FBSyxZQUFZLFdBQVcsS0FBSyxXQUFXLEtBQUssV0FBVyxRQUFRO0FBQ3RFLGlCQUFLLGNBQWM7QUFDbkIsZ0JBQUksS0FBSyxjQUFjLEdBQUc7QUFDeEIsbUJBQUssY0FBYztBQUNuQixtQkFBSyxhQUFhLEtBQUssU0FBUyxJQUFJLE1BQU07QUFBQSxZQUM1QztBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLFVBQUksaUJBQWlCO0FBQ25CLGFBQUssc0JBQXNCO0FBQUEsTUFDN0I7QUFBQSxJQUNGO0FBQUEsSUFFQSxPQUFPLE9BQWUsT0FBcUI7QUFDekMsWUFBTSxRQUFRLEtBQUssSUFBSSxRQUFRLEtBQU0sSUFBSTtBQUN6QyxXQUFLLGVBQWUsS0FBSztBQUFBLElBQzNCO0FBQUEsSUFFTyxjQUEyQjtBQUNoQyxZQUFNLGNBQWMsYUFBYSxPQUFPLENBQUMsTUFBTSxFQUFFLFNBQVMsS0FBSyxJQUFJLEVBQUU7QUFDckUsYUFBTztBQUFBLFFBQ0wsUUFBUSxLQUFLO0FBQUEsUUFDYixPQUFPLEtBQUs7QUFBQSxRQUNaLFFBQVEsS0FBSztBQUFBLFFBQ2IsTUFBTSxLQUFLO0FBQUEsUUFDWCxZQUFZO0FBQUEsUUFDWixjQUFjLEtBQUs7QUFBQSxRQUNuQjtBQUFBLFFBQ0EsUUFBUSxDQUFDLEdBQUcsS0FBSyxNQUFNO0FBQUEsUUFDdkIsYUFBYSxLQUFLO0FBQUEsUUFDbEIsa0JBQWtCLENBQUMsR0FBRyxLQUFLLGdCQUFnQjtBQUFBLFFBQzNDLFVBQVUsS0FBSztBQUFBLFFBQ2YsYUFBYSxLQUFLO0FBQUEsUUFDbEIsY0FBYyxLQUFLO0FBQUEsTUFDckI7QUFBQSxJQUNGO0FBQUEsSUFFTyxrQkFBaUM7QUFDdEMsYUFBTyxLQUFLLFlBQVksQ0FBQyxHQUFHLEtBQUssTUFBTTtBQUFBLElBQ3pDO0FBQUEsSUFFTyxvQkFBbUM7QUFDeEMsYUFBTyxLQUFLO0FBQUEsSUFDZDtBQUFBLElBRU8sVUFBVSxRQUF1QjtBQUN0QyxXQUFLLFdBQVc7QUFDaEIsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRU8scUJBQTJCO0FBQ2hDLFVBQUksS0FBSyxnQkFBZ0IsVUFBVyxNQUFLLHFCQUFxQjtBQUFBLGVBQ3JELEtBQUssZ0JBQWdCLFNBQVUsTUFBSyxvQkFBb0I7QUFBQSxlQUN4RCxLQUFLLGdCQUFnQixVQUFXLE1BQUssb0JBQW9CLEtBQUs7QUFBQSxJQUN6RTtBQUFBLElBRVEsVUFBZ0I7QUFDdEIsaUJBQVcsS0FBSyxjQUFjLEtBQUssWUFBWSxDQUFDO0FBQUEsSUFDbEQ7QUFBQSxFQUNGOzs7QUV4bkNPLE1BQU0sWUFBTixNQUFnQjtBQUFBLElBQ2I7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQSxZQUFnQztBQUFBLElBQ2hDO0FBQUEsSUFFUixZQUFZLE1BQW1CLFVBQW9CO0FBQ2pELFdBQUssT0FBTztBQUNaLFdBQUssV0FBVztBQUNoQixXQUFLLGFBQWE7QUFDbEIsV0FBSyxXQUFXO0FBQUEsSUFDbEI7QUFBQSxJQUVRLGVBQXFCO0FBQzNCLFlBQU0sV0FBVyxPQUFPLGFBQWEsbUJBQW1CLEVBQUU7QUFDMUQsWUFBTSxXQUFXLFdBQ2Isa0VBQ0E7QUFFSixXQUFLLEtBQUssWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsMkRBMEJpQyxRQUFRO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUF3Qi9ELFdBQUssVUFBVSxLQUFLLEtBQUssY0FBYyxlQUFlO0FBQ3RELFdBQUssV0FBVyxLQUFLLEtBQUssY0FBYyxVQUFVO0FBQ2xELFdBQUssU0FBUyxLQUFLLEtBQUssY0FBYyxlQUFlO0FBQ3JELFdBQUssa0JBQWtCLEtBQUssS0FBSyxjQUFjLGlCQUFpQjtBQUNoRSxXQUFLLGNBQWMsS0FBSyxLQUFLLGNBQWMsYUFBYTtBQUV4RCxXQUFLLGFBQWEsS0FBSyxLQUFLLGNBQWMsWUFBWTtBQUN0RCxXQUFLLGFBQWEsS0FBSyxLQUFLLGNBQWMsYUFBYTtBQUN2RCxXQUFLLFlBQVksS0FBSyxLQUFLLGNBQWMsV0FBVztBQUNwRCxXQUFLLGFBQWEsS0FBSyxLQUFLLGNBQWMsYUFBYTtBQUN2RCxXQUFLLFlBQVksS0FBSyxLQUFLLGNBQWMsV0FBVztBQUVwRCxXQUFLLGdCQUFnQjtBQUVyQixZQUFNLFdBQVcsS0FBSyxLQUFLLGNBQWMsWUFBWTtBQUNyRCxlQUFTLGlCQUFpQixTQUFTLE1BQU07QUFDdkMsbUJBQVcsS0FBSyxVQUFVO0FBQUEsTUFDNUIsQ0FBQztBQUVELFlBQU0sYUFBYSxLQUFLLEtBQUssY0FBYyxjQUFjO0FBQ3pELGlCQUFXLGlCQUFpQixTQUFTLE1BQU07QUFDekMsWUFBSSxLQUFLLFdBQVcsZ0JBQWdCLFdBQVc7QUFDN0MscUJBQVcsS0FBSyxxQkFBcUIsS0FBSztBQUFBLFFBQzVDLE9BQU87QUFDTCxxQkFBVyxLQUFLLHFCQUFxQixJQUFJO0FBQUEsUUFDM0M7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLFVBQVUsaUJBQWlCLFNBQVMsTUFBTTtBQUM3QyxjQUFNLFdBQVc7QUFBQSxNQUNuQixDQUFDO0FBRUQsV0FBSyxnQkFBZ0IsTUFBTSxRQUFRLENBQUM7QUFBQSxJQUN0QztBQUFBLElBRVEsa0JBQXdCO0FBQzlCLFlBQU0sU0FBUyxLQUFLLEtBQUssY0FBYyxhQUFhO0FBQ3BELFVBQUksQ0FBQyxPQUFRO0FBQ2IsVUFBSSxLQUFLLFNBQVMsWUFBWSxLQUFLLEtBQUssU0FBUyxlQUFlLFNBQVMsR0FBRztBQUMxRSxlQUFPLGNBQWMsZUFBZSxLQUFLLFNBQVMsU0FBUyxtQ0FBOEIsS0FBSyxTQUFTLGVBQWUsTUFBTTtBQUFBLE1BQzlILE9BQU87QUFDTCxlQUFPLGNBQWM7QUFBQSxNQUN2QjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGdCQUFnQixPQUFzQjtBQUM1QyxXQUFLLFVBQVUsY0FBYyxRQUFRLFVBQVU7QUFBQSxJQUNqRDtBQUFBLElBRVEsYUFBbUI7QUFDekIsaUJBQVcsR0FBRyxjQUFjLENBQUMsU0FBUztBQUNwQyxhQUFLLFlBQVk7QUFDakIsYUFBSyxXQUFXLGNBQWMsT0FBTyxLQUFLLEtBQUs7QUFDL0MsYUFBSyxXQUFXLGNBQWMsT0FBTyxLQUFLLE1BQU07QUFDaEQsYUFBSyxVQUFVLGNBQWMsR0FBRyxLQUFLLElBQUksSUFBSSxLQUFLLFVBQVUsS0FBSyxLQUFLLFlBQVksSUFBSSxLQUFLLFdBQVc7QUFDdEcsYUFBSyxXQUFXLGNBQWMsR0FBRyxLQUFLLE9BQU8sTUFBTTtBQUVuRCxjQUFNLFVBQVUsS0FBSyxXQUFXO0FBQ2hDLGFBQUssUUFBUSxVQUFVLE9BQU8sVUFBVSxDQUFDLE9BQU87QUFDaEQsYUFBSyxTQUFTLFVBQVUsT0FBTyxVQUFVLE9BQU87QUFDaEQsYUFBSyxPQUFPLFVBQVUsT0FBTyxVQUFVLFdBQVcsS0FBSyxnQkFBZ0IsTUFBTTtBQUU3RSxZQUFJLEtBQUssZ0JBQWdCLFdBQVc7QUFDbEMsZUFBSyxtQkFBbUIsSUFBSTtBQUFBLFFBQzlCLFdBQVcsS0FBSyxnQkFBZ0IsUUFBUTtBQUN0QyxlQUFLLGdCQUFnQixVQUFVLElBQUksUUFBUTtBQUFBLFFBQzdDO0FBQUEsTUFDRixDQUFDO0FBRUQsaUJBQVcsR0FBRyxpQkFBaUIsQ0FBQyxZQUFZLEtBQUssbUJBQW1CLE9BQU8sQ0FBQztBQUM1RSxpQkFBVyxHQUFHLGdCQUFnQixDQUFDLFdBQVcsS0FBSyxrQkFBa0IsTUFBTSxDQUFDO0FBQ3hFLGlCQUFXLEdBQUcsa0JBQWtCLENBQUMsYUFBYSxLQUFLLG9CQUFvQixRQUFRLENBQUM7QUFDaEYsaUJBQVcsR0FBRyxpQkFBaUIsQ0FBQyxTQUFTLEtBQUssbUJBQW1CLElBQUksQ0FBQztBQUN0RSxpQkFBVyxHQUFHLHNCQUFzQixDQUFDLFVBQVUsS0FBSyxnQkFBZ0IsS0FBSyxDQUFDO0FBQUEsSUFDNUU7QUFBQSxJQUVRLG1CQUFtQixTQUFpQztBQUMxRCxZQUFNLFlBQVksUUFBUSxNQUN2QjtBQUFBLFFBQ0MsQ0FBQyxNQUFNO0FBQUEsaUNBQ2tCLEVBQUUsSUFBSTtBQUFBLG9CQUNuQixFQUFFLElBQUksY0FBYyxFQUFFLFVBQVU7QUFBQTtBQUFBO0FBQUEsTUFHOUMsRUFDQyxLQUFLLEVBQUU7QUFFVixXQUFLLFlBQVksWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBLHNDQUlLLFFBQVEsTUFBTTtBQUFBLG9DQUNoQixRQUFRLEtBQUs7QUFBQTtBQUFBO0FBQUEsOEJBR25CLFFBQVEsSUFBSTtBQUFBLGdDQUNWLFNBQVM7QUFBQTtBQUFBLHdFQUUrQixRQUFRLFFBQVE7QUFBQTtBQUFBO0FBSXBGLFdBQUssZ0JBQWdCLFVBQVUsT0FBTyxRQUFRO0FBQzlDLFdBQUssWUFBWSxjQUFjLGlCQUFpQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDakYsbUJBQVcsS0FBSyxvQkFBb0I7QUFBQSxNQUN0QyxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsa0JBQWtCLFFBQWdDO0FBQ3hELFlBQU0sV0FBVyxVQUFVLE9BQU8sS0FBSyxRQUFRO0FBQy9DLFlBQU0sY0FDSixPQUFPLGVBQWUsV0FDbEIsV0FBVyxPQUFPLEtBQUssS0FBSyw0RkFDNUIsZ0NBQWdDLE9BQU8sS0FBSyxLQUFLLDBCQUEwQixVQUFVLE9BQU8sVUFBVSxFQUFFLEtBQUssaURBQWlELFNBQVMsS0FBSztBQUVsTCxXQUFLLFlBQVksWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsb0NBS0csT0FBTyxLQUFLLEtBQUssS0FBSyxPQUFPLEtBQUssTUFBTTtBQUFBO0FBQUE7QUFBQSw4QkFHOUMsV0FBVztBQUFBO0FBQUEsaUNBRVIsT0FBTyxLQUFLLGFBQWEsYUFBYSxZQUFZLE9BQU8sS0FBSyxhQUFhLFVBQVUsU0FBUyxPQUFPO0FBQUEsd0JBQzlHLFNBQVMsS0FBSyxjQUFjLE9BQU8sS0FBSyxXQUFXO0FBQUE7QUFBQTtBQUFBLDhDQUc3QixPQUFPLEtBQUssWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQVFsRSxXQUFLLGdCQUFnQixVQUFVLE9BQU8sUUFBUTtBQUM5QyxXQUFLLFlBQVksY0FBYyxtQkFBbUIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ25GLG1CQUFXLEtBQUssbUJBQW1CO0FBQUEsTUFDckMsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLG9CQUFvQixVQUFzQztBQUNoRSxXQUFLLFlBQVksWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBLCtEQUl5QixTQUFTLFFBQVE7QUFBQSxvQ0FDdkMsU0FBUyxZQUFZO0FBQUE7QUFBQTtBQUFBLGtDQUd2QixTQUFTLFNBQVM7QUFBQTtBQUFBLFVBRTFDLFNBQVMsUUFDUjtBQUFBLFFBQ0MsQ0FBQyxNQUFNO0FBQUEsdURBQ29DLEVBQUUsRUFBRSxtQkFBbUIsRUFBRSxLQUFLO0FBQUE7QUFBQSxNQUUzRSxFQUNDLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBS2YsV0FBSyxnQkFBZ0IsVUFBVSxPQUFPLFFBQVE7QUFFOUMsWUFBTSxhQUFhLEtBQUssWUFBWSxjQUFjLG9CQUFvQjtBQUN0RSxZQUFNLGFBQWEsS0FBSyxZQUFZLGlCQUFvQyxhQUFhO0FBRXJGLGlCQUFXLFFBQVEsQ0FBQyxRQUFRO0FBQzFCLFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxnQkFBTSxXQUFXLElBQUksUUFBUTtBQUM3QixnQkFBTSxTQUFTLFNBQVMsUUFBUSxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sUUFBUTtBQUM3RCxjQUFJLENBQUMsT0FBUTtBQUViLGNBQUksT0FBTyxjQUFjO0FBQ3ZCLGtCQUFNLFFBQVEsWUFBWTtBQUMxQix1QkFBVyxRQUFRLENBQUMsTUFBTyxFQUFFLFdBQVcsSUFBSztBQUM3Qyx1QkFBVyxZQUFZO0FBQUE7QUFBQSwrREFFOEIsT0FBTyxRQUFRO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSwwQkFLcEQsU0FBUyxVQUFVO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFRbkMsdUJBQVcsY0FBYyxvQkFBb0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzlFLHlCQUFXLEtBQUssd0JBQXdCLFNBQVMsSUFBSSxTQUFTLFVBQVU7QUFBQSxZQUMxRSxDQUFDO0FBQUEsVUFDSCxPQUFPO0FBQ0wsa0JBQU0sUUFBUSxRQUFRO0FBQ3RCLHVCQUFXLFlBQVk7QUFBQTtBQUFBLDhFQUV3QyxPQUFPLFFBQVE7QUFBQTtBQUFBO0FBQUEsVUFHaEY7QUFBQSxRQUNGLENBQUM7QUFBQSxNQUNILENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxtQkFBbUIsTUFBeUI7QUFDbEQsWUFBTSxnQkFBZ0IsS0FBSyxpQkFDeEIsSUFBSSxDQUFDLE9BQU8sU0FBUyxFQUFFLENBQUMsRUFDeEIsT0FBTyxPQUFPLEVBQ2QsUUFBUSxDQUFDLE1BQU0sRUFBRSxLQUFLO0FBRXpCLFlBQU0sYUFBYSxtQkFBbUIsSUFBSSxDQUFDLE1BQU07QUFDL0MsY0FBTSxTQUFTLEtBQUssT0FBTyxTQUFTLEVBQUUsVUFBVTtBQUNoRCxlQUFPO0FBQUEsaUNBQ29CLFNBQVMsS0FBSyxRQUFRO0FBQUEsOERBQ08sRUFBRSxVQUFVO0FBQUEsb0JBQ3RELEVBQUUsVUFBVTtBQUFBLGtCQUNkLFNBQVMsRUFBRSxXQUFXLFFBQVE7QUFBQTtBQUFBO0FBQUEsTUFHNUMsQ0FBQyxFQUFFLEtBQUssRUFBRTtBQUVWLFdBQUssWUFBWSxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxnQ0FRRCxVQUFVO0FBQUE7QUFBQSxVQUVoQyxjQUNDO0FBQUEsUUFDQyxDQUFDLE1BQU07QUFBQSxtQ0FDZ0IsRUFBRSxJQUFJO0FBQUEsc0JBQ25CLEVBQUUsSUFBSSxjQUFjLEVBQUUsVUFBVTtBQUFBO0FBQUE7QUFBQSxNQUc1QyxFQUNDLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQU9mLFdBQUssZ0JBQWdCLFVBQVUsT0FBTyxRQUFRO0FBQzlDLFdBQUssWUFBWSxjQUFjLG9CQUFvQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDcEYsbUJBQVcsS0FBSyxxQkFBcUIsS0FBSztBQUFBLE1BQzVDLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxtQkFBbUIsTUFBeUI7QUFDbEQsWUFBTSxhQUFhLG1CQUFtQjtBQUFBLFFBQ3BDLENBQUMsTUFBTTtBQUFBO0FBQUEsNERBRStDLEVBQUUsVUFBVTtBQUFBLGtCQUN0RCxFQUFFLFVBQVU7QUFBQSxnQkFDZCxFQUFFLFFBQVE7QUFBQTtBQUFBO0FBQUEsTUFHdEIsRUFBRSxLQUFLLEVBQUU7QUFFVCxXQUFLLFlBQVksWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsZ0NBV0QsVUFBVTtBQUFBO0FBQUE7QUFBQSwwQ0FHQSxLQUFLLEtBQUssbURBQThDLEtBQUssTUFBTSxpREFBNEMsS0FBSyxXQUFXO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFTckssV0FBSyxnQkFBZ0IsVUFBVSxPQUFPLFFBQVE7QUFDOUMsV0FBSyxZQUFZLGNBQWMsaUJBQWlCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUNqRixtQkFBVyxLQUFLLFlBQVk7QUFBQSxNQUM5QixDQUFDO0FBQ0QsV0FBSyxZQUFZLGNBQWMsc0JBQXNCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUN0RixhQUFLLG1CQUFtQixJQUFJO0FBQUEsTUFDOUIsQ0FBQztBQUFBLElBQ0g7QUFBQSxFQUNGOzs7QVIvWEEsTUFBTSxlQUF5QjtBQUFBLElBQzdCLGVBQWU7QUFBQSxJQUNmLFdBQVc7QUFBQSxJQUNYLFlBQVk7QUFBQSxJQUNaLHNCQUFzQjtBQUFBLElBQ3RCLGdCQUFnQixDQUFDO0FBQUEsRUFDbkI7QUFFQSxXQUFTLCtCQUErQixNQUF5QjtBQUMvRCxVQUFNLFFBQVMsS0FBSyxVQUNoQjtBQUNKLFVBQU0sWUFBWSxPQUFPLFVBQVUscUJBQXFCO0FBR3hELFVBQU0sV0FBVyxPQUFPLFVBQVUsb0JBQW9CO0FBY3RELFFBQUksQ0FBQyxhQUFhLENBQUMsWUFBWSxTQUFTLG9CQUFvQixDQUFDLFNBQVMsSUFBSztBQUMzRSxhQUFTLG1CQUFtQjtBQUM1QixVQUFNLFVBQVUsU0FBUztBQUN6QixhQUFTLE1BQU0sU0FBVSxLQUFjLElBQTZCLElBQWE7QUFDL0UsY0FBUSxLQUFLLE1BQU0sS0FBSyxJQUFJLEVBQUU7QUFDOUIsWUFBTSxJQUFJLEtBQUs7QUFDZixZQUFNLFFBQVEsR0FBRyxRQUFRO0FBQ3pCLFlBQU0sV0FDSixDQUFDLEdBQUcsYUFDSixPQUFPLFVBQVUsZUFBQUMsUUFBTyxTQUFTLFNBQVMsVUFDMUMsT0FBTyxVQUFVLGVBQUFBLFFBQU8sU0FBUyxTQUFTLFVBQzFDLEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTztBQUNYLFVBQUksVUFBVSxnQkFBZ0I7QUFDNUIsa0JBQVUsZUFBZSxZQUFZLENBQUM7QUFBQSxNQUN4QztBQUNBLFVBQUksWUFBWSxLQUFLLFVBQVUsTUFBTTtBQUNuQyxjQUFNLElBQUksS0FBSyxTQUFTO0FBQ3hCLFVBQUUsQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDO0FBQ2QsVUFBRSxDQUFDLElBQUksSUFBSSxFQUFFLENBQUM7QUFDZCxVQUFFLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQztBQUNkLFVBQUUsQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDO0FBQUEsTUFDaEI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLGlCQUFlLGNBQWlDO0FBQzlDLFVBQU0sTUFBTSxNQUFNLFVBQTZCLCtCQUErQixZQUFZO0FBQzFGLFFBQUksQ0FBQyxPQUFPLE9BQU8sUUFBUSxTQUFVLFFBQU8sRUFBRSxHQUFHLGFBQWE7QUFDOUQsV0FBTztBQUFBLE1BQ0wsZUFBZTtBQUFBLE1BQ2YsV0FBVyxPQUFPLFNBQVMsSUFBSSxTQUFTLElBQUksT0FBTyxJQUFJLFNBQVMsSUFBSTtBQUFBLE1BQ3BFLFlBQVksT0FBTyxTQUFTLElBQUksVUFBVSxJQUFJLE9BQU8sSUFBSSxVQUFVLElBQUk7QUFBQSxNQUN2RSxzQkFBc0IsT0FBTyxTQUFTLElBQUksb0JBQW9CLElBQUksT0FBTyxJQUFJLG9CQUFvQixJQUFJO0FBQUEsTUFDckcsZ0JBQWdCLE1BQU0sUUFBUSxJQUFJLGNBQWMsSUFBSSxJQUFJLGVBQWUsSUFBSSxNQUFNLElBQUksQ0FBQztBQUFBLElBQ3hGO0FBQUEsRUFDRjtBQUVBLGlCQUFlLFlBQTJCO0FBQ3hDLFFBQUksU0FBUyxPQUFPLE9BQU87QUFDekIsWUFBTSxTQUFTLE1BQU0sTUFBTSxNQUFNLE1BQU0sTUFBUztBQUFBLElBQ2xEO0FBRUEsVUFBTSxRQUFRLE1BQU0sWUFBWTtBQUNoQyxTQUFLLE1BQU0sUUFBUTtBQUVuQixVQUFNLFNBQVMsU0FBUyxlQUFlLFNBQVM7QUFDaEQsUUFBSSxRQUFRO0FBQ1YsVUFBSSxVQUFVLFFBQVEsS0FBSztBQUFBLElBQzdCO0FBRUEsVUFBTSxZQUFZLElBQUksVUFBVTtBQUNoQyxjQUFVLGNBQWM7QUFFeEIsVUFBTSxrQkFBa0IsQ0FBQyxTQUFzQjtBQUM3QyxZQUFNLGVBQWUsTUFBTSxLQUFLLG9CQUFJLElBQUksQ0FBQyxHQUFHLE1BQU0sZ0JBQWdCLEdBQUcsS0FBSyxNQUFNLENBQUMsQ0FBQztBQUNsRixZQUFNLFlBQVksS0FBSyxJQUFJLE1BQU0sV0FBVyxLQUFLLEtBQUs7QUFDdEQsWUFBTSxhQUFhLEtBQUssSUFBSSxNQUFNLFlBQVksS0FBSyxNQUFNO0FBQ3pELFlBQU0saUJBQWlCO0FBQ3ZCLFVBQUksS0FBSyxXQUFXLFlBQVk7QUFDOUIsY0FBTSx3QkFBd0I7QUFBQSxNQUNoQztBQUNBLFdBQUssVUFBVSwrQkFBK0IsS0FBSztBQUFBLElBQ3JEO0FBRUEsY0FBVSxrQkFBa0I7QUFDNUIscUJBQWlCLE1BQU0sT0FBTyxFQUFFLFlBQVksTUFBTyxLQUFLLDhCQUE4QixDQUFDO0FBRXZGLFVBQU0sT0FBTyxJQUFJLGVBQUFBLFFBQU8sS0FBSztBQUFBLE1BQzNCLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixPQUFPLE9BQU87QUFBQSxRQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFdBQVc7QUFBQSxRQUNULFVBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxPQUFPLENBQUMsU0FBUztBQUFBLElBQ25CLENBQUM7QUFHRCxTQUFLLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDdkQsUUFBRSxlQUFlO0FBQUEsSUFDbkIsQ0FBQztBQUdELFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsY0FBTSxPQUFPLFVBQVUsWUFBWTtBQUNuQyxlQUFPO0FBQUEsVUFDTCxHQUFHO0FBQUEsVUFDSCxPQUFPO0FBQUEsVUFDUCxRQUFRO0FBQUEsWUFDTixjQUFjLFVBQVUsZ0JBQWdCO0FBQUEsWUFDeEMsZ0JBQWdCLFVBQVUsa0JBQWtCO0FBQUEsVUFDOUM7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixvQkFBVSxlQUFlLEVBQUU7QUFBQSxRQUM3QjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixrQkFBVSxVQUFVLElBQUk7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsU0FBUztBQUNQLGtCQUFVLFVBQVUsS0FBSztBQUFBLE1BQzNCO0FBQUEsTUFDQSxrQkFBa0I7QUFDaEIsa0JBQVUsZ0JBQWdCO0FBQUEsTUFDNUI7QUFBQSxNQUNBLGVBQWUsVUFBd0I7QUFDckMsZUFBTyxVQUFVLGVBQWUsUUFBUTtBQUFBLE1BQzFDO0FBQUEsTUFDQSxlQUFlO0FBQ2Isa0JBQVUsbUJBQW1CO0FBQUEsTUFDL0I7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
