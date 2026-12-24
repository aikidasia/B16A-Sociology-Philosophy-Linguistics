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

  // ../tmp/pf-build-phaser-shim-aYYPaJ/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-aYYPaJ/phaser-global-shim.cjs"(exports, module) {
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

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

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
  var AUDIO_TRACKS = {
    bgm_atlas: "assets/audio/bgm_atlas.mp3",
    pop: "assets/audio/sfx_pop.wav",
    comfort: "assets/audio/sfx_comfort.wav",
    hint: "assets/audio/sfx_hint.wav",
    notebook: "assets/audio/sfx_notebook.wav",
    transition: "assets/audio/sfx_transition.wav",
    fanfare: "assets/audio/sfx_fanfare.wav"
  };
  var AtlasAudio = class {
    audio;
    loadingPromise = null;
    tracksReady = false;
    unlocked = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "code_switch_atlas_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async initOnGesture() {
      if (!this.unlocked) {
        this.unlocked = true;
        try {
          await this.audio.unlock();
        } catch {
        }
      }
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio.load(AUDIO_TRACKS).then(() => {
          this.tracksReady = true;
        }).catch(() => {
        });
      }
      await this.loadingPromise;
      if (this.tracksReady && !this.bgmStarted) {
        this.bgmStarted = true;
        try {
          this.audio.playBgm("bgm_atlas", { loop: true, volume: 0.34, fadeMs: 600 });
        } catch {
        }
      }
    }
    playSfx(name) {
      if (!this.unlocked || !this.tracksReady) {
        void this.initOnGesture();
        return;
      }
      try {
        this.audio.playSfx(name, { volume: 0.75, jitter: 0.04 });
      } catch {
      }
    }
    toggleMute() {
      const nextMuted = !this.audio.isMuted();
      this.audio.setMuted(nextMuted);
      return nextMuted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/data/linguistics.ts
  var GLOSSARY_TERMS = {
    code_switching: {
      id: "code_switching",
      term: "Code-Switching",
      shortTag: "Core Skill",
      plainDefinition: "Shifting smoothly between different ways of speaking\u2014like dialects, slang, or formal language\u2014depending on who you are with and where you are.",
      everydayExample: `Saying "Y'all ready to eat?" at Grandma's table, then saying "Good evening, everyone, thank you for joining us" at a school presentation.`,
      realWorldTip: "Almost everyone code-switches every day! It is a superpower of social awareness, not a sign that one way of speaking is better than another."
    },
    register: {
      id: "register",
      term: "Social Register",
      shortTag: "Tone & Setting",
      plainDefinition: "The level of formality and style you choose for a specific situation\u2014such as Family Warmth, Peer Banter, or Formal Presentation.",
      everydayExample: "You wouldn't wear a tuxedo to play pickup basketball, and you wouldn't speak like a textbook while sharing cornbread with Grandma!",
      realWorldTip: "Reading the room helps you pick a register that makes your audience feel comfortable and respected."
    },
    rule_governed: {
      id: "rule_governed",
      term: "Rule-Governed Grammar",
      shortTag: "Linguistic Truth",
      plainDefinition: 'Every dialect follows consistent, predictable grammar rules\u2014even when those rules are different from "Standard" textbook English.',
      everydayExample: `In African American Vernacular English (AAVE), "She be working" means she works regularly, while "She working" means right now. Mixing those up actually breaks the dialect's grammar!`,
      realWorldTip: 'Linguists say no dialect is "broken" or "sloppy." Every regional variety has its own smart, organized system.'
    },
    habitual_aspect: {
      id: "habitual_aspect",
      term: "Habitual Aspect",
      shortTag: "Grammar Feature",
      plainDefinition: "A special verb form that shows an action happens regularly over time, rather than just once right now.",
      everydayExample: '"Grandma be baking pies every Sunday" tells you it is a weekly tradition\u2014something Standard English needs extra words like "usually" to say!',
      realWorldTip: "Many languages around the world (like Irish English and AAVE) have a built-in habitual aspect."
    },
    prestige_dialect: {
      id: "prestige_dialect",
      term: "Prestige Dialect",
      shortTag: "History & Society",
      plainDefinition: "The dialect that happens to be used in textbooks, newsrooms, and courts because of history and social power\u2014NOT because its grammar is more logical.",
      everydayExample: `Hundreds of years ago, London's regional dialect became "Standard" English simply because printing presses and lawmakers were centered there.`,
      realWorldTip: "Prestige is social, not linguistic! Knowing the prestige register opens doors, while honoring home dialects keeps communities strong."
    },
    authentic_voice: {
      id: "authentic_voice",
      term: "Authentic Voice",
      shortTag: "Identity & Pride",
      plainDefinition: "Staying proud of your community, stories, and perspective even when you switch into a formal register.",
      everydayExample: "In a Town Hall speech, you can use clear formal structure while warmly quoting your family's traditions and defending home dialects.",
      realWorldTip: "Agile code-switching means adding new tools to your voice\u2014never erasing where you come from."
    }
  };
  var DIALECT_RULES = {
    habitual_be: {
      id: "habitual_be",
      title: 'Habitual "Be"',
      variety: "African American Vernacular English (AAVE)",
      scenarioId: "kitchen",
      highlightPhrase: "be baking",
      exampleQuote: '"Your cousin Maya be baking peach cobbler every Sunday!"',
      plainRule: 'Using uninflected "be" + an "-ing" verb signals a regular, ongoing habit\u2014different from something happening only at this exact moment.',
      whyItMatters: "This adds an extra shade of meaning (Habitual Aspect) that Standard English cannot express with a single verb form!",
      glossaryLink: "habitual_aspect"
    },
    plural_yall: {
      id: "plural_yall",
      title: `Plural Second-Person "Y'all"`,
      variety: "Southern & General Regional U.S. English",
      scenarioId: "kitchen",
      highlightPhrase: "y'all",
      exampleQuote: `"Are y'all ready for seconds before the pie cools?"`,
      plainRule: `"Y'all" (from "you all") clearly distinguishes talking to a group ("y'all") from talking to one person ("you").`,
      whyItMatters: `Older English had "thou" (one person) and "ye" (a group). When "thou" disappeared, speakers invented smart plural pronouns like "y'all" and "yinz" to fill the gap!`
    },
    fixin_to: {
      id: "fixin_to",
      title: `"Fixin' To" Immediate Future`,
      variety: "Southern English & AAVE",
      scenarioId: "court",
      highlightPhrase: "fixin' to",
      exampleQuote: `"Grab your sneakers\u2014we're fixin' to tip off the next game!"`,
      plainRule: `"Fixin' to" (often spoken as "finna") marks an action that is about to happen very soon\u2014more immediate than a general "going to."`,
      whyItMatters: `It follows strict grammar: you can say "I'm fixin' to leave" (right now), not "I'm fixin' to graduate in six years."`
    },
    positive_anymore: {
      id: "positive_anymore",
      title: 'Positive "Anymore"',
      variety: "Midland & Midwest U.S. English",
      scenarioId: "court",
      highlightPhrase: "packed anymore",
      exampleQuote: '"This court gets super packed anymore on Friday afternoons."',
      plainRule: 'In Midland dialects, "anymore" can be used in positive statements to mean "nowadays" or "lately," showing a change over time.',
      whyItMatters: "Millions of speakers across Pennsylvania, Ohio, Indiana, and the Midwest use this consistent rule naturally every day."
    },
    double_modals: {
      id: "double_modals",
      title: 'Double Modals ("Might Could")',
      variety: "Southern & Appalachian English",
      scenarioId: "townhall",
      highlightPhrase: "might could",
      exampleQuote: '"The school board might could sponsor a student language fair."',
      plainRule: 'Pairing two helping verbs like "might could" softens a request or suggestion, making it extra polite and collaborative.',
      whyItMatters: 'It obeys strict word order: speakers say "might could" (never "could might"), proving it is a systematic grammar rule!'
    },
    a_prefixing: {
      id: "a_prefixing",
      title: 'A-Prefixing ("A-Gathering")',
      variety: "Appalachian & Historic English",
      scenarioId: "townhall",
      highlightPhrase: "a-gathering",
      exampleQuote: '"Neighbors have been a-gathering in this hall for sixty years."',
      plainRule: 'An "a-" prefix attaches to "-ing" action verbs that start with a stressed consonant sound (like "a-running" or "a-gathering"), never before vowels or nouns.',
      whyItMatters: 'This rule dates back centuries to historical English ("on gathering" -> "a-gathering") and follows precise sound patterns!'
    }
  };
  var SCENARIOS = {
    kitchen: {
      id: "kitchen",
      title: "Family Kitchen",
      shortName: "Family Dinner",
      register: "family",
      registerLabel: "Family Warmth",
      registerSubtitle: "Warm, relaxed, affectionate, and personal",
      accentColor: "#C85A32",
      bgKey: "bg_kitchen",
      portraitKey: "char_grandma",
      portraitPath: "assets/sprites/char_grandma.png",
      mapX: 0.31,
      mapY: 0.72,
      summary: "Start your fieldwork at Sunday dinner with Grandma Mae. Practice warm family register and spot your first dialect rules!",
      completionTakeaway: "Wonderful work at the dinner table! You matched Family Warmth without sounding stiff, and you logged real grammatical rules from everyday family speech.",
      turns: [
        {
          id: "kitchen_1",
          speakerName: "Grandma Mae",
          speakerRole: "Family Elder & Storyteller",
          portraitPath: "assets/sprites/char_grandma.png",
          prompt: "Pull up a chair, sweetheart! Your cousin Maya be baking peach cobbler every Sunday, and the whole house smells like heaven. How's that school language project going?",
          discoverableRuleId: "habitual_be",
          introduceConceptId: "rule_governed",
          audienceCue: "Target Register: Family Warmth \u2014 Be affectionate, relaxed, and genuine.",
          choices: [
            {
              id: "k1_match",
              toneLabel: "Family Warmth",
              toneKind: "match",
              text: `"Mmm, I smelled that cobbler from the porch! My project's going great, Grandma\u2014I'm mapping how families talk and why every way of speaking has real rules."`,
              isMatch: true,
              comfortDelta: 25,
              reactionTitle: "Warm Connection!",
              reactionText: '"Aww, listen to you! Come get a big spoonful\u2014you always know how to make this kitchen feel bright."',
              linguisticNote: "You matched Grandma's warmth and shared your project in friendly, everyday language.",
              burstColor: "warm"
            },
            {
              id: "k1_stiff",
              toneLabel: "Overly Stiff Academic",
              toneKind: "too-formal",
              text: '"Greetings, Grandmother. The olfactory aroma of your baked dessert is optimal. My sociolinguistic dissertation is progressing per schedule."',
              isMatch: false,
              comfortDelta: -5,
              reactionTitle: "Grandma Chuckles Gently",
              reactionText: `"Whoa there, Professor! 'Olfactory aroma'? Put down the dictionary at the dinner table, honey\u2014talk to me like family! Try another response."`,
              burstColor: "gold"
            },
            {
              id: "k1_slang",
              toneLabel: "Hype Peer Slang",
              toneKind: "too-casual",
              text: '"Yo, lowkey that cobbler slaps no cap, bruh. Project is mad chill, finna wrap it up."',
              isMatch: false,
              comfortDelta: -5,
              reactionTitle: "Grandma Raises a Playful Eyebrow",
              reactionText: `"Haha, 'no cap'? You're gonna have to translate that for your grandma! Save the court banter for your friends and give me some table warmth."`,
              burstColor: "gold"
            }
          ]
        },
        {
          id: "kitchen_2",
          speakerName: "Grandma Mae",
          speakerRole: "Family Elder & Storyteller",
          portraitPath: "assets/sprites/char_grandma.png",
          prompt: `I love that you're studying how people actually talk. Some folks used to tell me saying "y'all" wasn't proper, even though everybody knows right away who I'm talking to!`,
          discoverableRuleId: "plural_yall",
          introduceConceptId: "prestige_dialect",
          audienceCue: "Target Register: Family Warmth \u2014 Validate Grandma's voice with warmth and respect.",
          choices: [
            {
              id: "k2_match",
              toneLabel: "Warm & Affirming",
              toneKind: "match",
              text: `"Honestly, Grandma, linguists love 'y'all'! It does something textbook English can't\u2014it tells everyone you mean the whole table, not just one person."`,
              isMatch: true,
              comfortDelta: 30,
              reactionTitle: "Elder Pride Unlocked!",
              reactionText: '"Well look at that\u2014I knew it made sense! Pass the sweet tea, sweetheart, you just made my whole week."',
              linguisticNote: 'You explained a real linguistic truth ("prestige is social, not logical") in a cozy, family-friendly register!',
              burstColor: "warm"
            },
            {
              id: "k2_dismiss",
              toneLabel: "Textbook Correction",
              toneKind: "dismissive",
              text: `"Technically, 'you all' is more prestigious in formal writing, so we should probably avoid 'y'all' even at home."`,
              isMatch: false,
              comfortDelta: -8,
              reactionTitle: "Grandma Offers Gentle Wisdom",
              reactionText: `"Now wait a minute, honey\u2014knowing formal speech for a stage is great, but home speech isn't broken! Can you affirm our family voice instead?"`,
              burstColor: "gold"
            },
            {
              id: "k2_stiff",
              toneLabel: "Robotic Lecture",
              toneKind: "too-formal",
              text: '"Indeed. The second-person plural pronoun exhibits morphological efficiency relative to standardized English paradigms."',
              isMatch: false,
              comfortDelta: -5,
              reactionTitle: "Grandma Laughs Warmly",
              reactionText: `"My goodness, you swallowed a textbook before dinner! Tell me in plain, warm words why 'y'all' is so clever."`,
              burstColor: "gold"
            }
          ]
        }
      ]
    },
    court: {
      id: "court",
      title: "Community Basketball Court",
      shortName: "Park Court",
      register: "peer",
      registerLabel: "Peer Banter",
      registerSubtitle: "Upbeat, friendly, quick-witted, and authentic",
      accentColor: "#5A8F76",
      bgKey: "bg_court",
      portraitKey: "char_peer",
      portraitPath: "assets/sprites/char_peer.png",
      mapX: 0.81,
      mapY: 0.66,
      summary: "Meet Devon at the sunlit park court! Switch smoothly into friendly Peer Banter and map two regional grammar rules in action.",
      completionTakeaway: "Smooth footwork AND smooth code-switching! You matched the upbeat peer vibe on the court while spotting systematic regional grammar.",
      turns: [
        {
          id: "court_1",
          speakerName: "Devon",
          speakerRole: "Neighborhood Hoops Captain",
          portraitPath: "assets/sprites/char_peer.png",
          prompt: "Hey, glad you pulled up! Lace up quick\u2014we're fixin' to start a 3-on-3 run before the sun drops. You got time for a quick game, or are you on full detective duty with that notebook?",
          discoverableRuleId: "fixin_to",
          introduceConceptId: "code_switching",
          audienceCue: "Target Register: Peer Banter \u2014 Keep it lively, friendly, and natural.",
          choices: [
            {
              id: "c1_match",
              toneLabel: "Peer Banter",
              toneKind: "match",
              text: `"Always down for a quick run! Give me two minutes to stash my notebook and I'll guard the perimeter\u2014just don't leave me hanging on the pass!"`,
              isMatch: true,
              comfortDelta: 25,
              reactionTitle: "Squad Energy!",
              reactionText: `"Haha, bet! That's what I like to hear\u2014let's see if your jump shot is as sharp as your field notes!"`,
              linguisticNote: "Great agile shift! You moved from Family Warmth straight into upbeat Peer Banter.",
              burstColor: "sage"
            },
            {
              id: "c1_stiff",
              toneLabel: "Boardroom Formal",
              toneKind: "too-formal",
              text: '"Thank you for the invitation, Devon. I shall allocate fifteen minutes to recreational basketball prior to resuming my empirical documentation."',
              isMatch: false,
              comfortDelta: -5,
              reactionTitle: "Devon Grins & Teases",
              reactionText: `"Whoa, did you just send me a calendar invite on the blacktop? Relax, we're just hooping! Try keeping it casual and friendly."`,
              burstColor: "gold"
            },
            {
              id: "c1_family",
              toneLabel: "Overly Parental",
              toneKind: "too-casual",
              text: '"Oh sweetheart, make sure everyone drinks plenty of water and stretches their ankles carefully before we play."',
              isMatch: false,
              comfortDelta: -5,
              reactionTitle: "Devon Laughs",
              reactionText: '"Haha, alright Coach Grandma! Hydration is cool, but hit me with that teammate energy instead."',
              burstColor: "gold"
            }
          ]
        },
        {
          id: "court_2",
          speakerName: "Devon",
          speakerRole: "Neighborhood Hoops Captain",
          portraitPath: "assets/sprites/char_peer.png",
          prompt: "Good game! This court gets super packed anymore on Fridays\u2014half the block shows up. Wait, are you really gonna talk about how our neighborhood talks in front of the whole Town Hall?",
          discoverableRuleId: "positive_anymore",
          audienceCue: "Target Register: Peer Banter \u2014 Share excitement like a friend, not a stiff pamphlet.",
          choices: [
            {
              id: "c2_match",
              toneLabel: "Authentic Peer Pride",
              toneKind: "match",
              text: `"For real! I'm showing the council that phrases we use every day actually follow super smart grammar rules. You gotta come sit in the front row!"`,
              isMatch: true,
              comfortDelta: 30,
              reactionTitle: "Hype & Support!",
              reactionText: `"Count me in! Putting our neighborhood's voice on the big map? That's legendary. Go crush that presentation!"`,
              linguisticNote: "You shared your research clearly in Peer Banter\u2014inviting your friend in without sounding stiff.",
              burstColor: "sage"
            },
            {
              id: "c2_stiff",
              toneLabel: "Press Release",
              toneKind: "too-formal",
              text: '"Affirmative. I will deliver a formal civic address regarding regional syntactic variations at 18:00 hours. Attendance is encouraged."',
              isMatch: false,
              comfortDelta: -5,
              reactionTitle: "Devon Chuckles",
              reactionText: `"18:00 hours?! Bro, you're talking to me, not the mayor yet! Tell me like a friend why the presentation is gonna be cool."`,
              burstColor: "gold"
            },
            {
              id: "c2_dismiss",
              toneLabel: "Putting Down Slang",
              toneKind: "dismissive",
              text: `"Yeah, I'm going to explain why court slang is bad grammar and everyone should stop using it."`,
              isMatch: false,
              comfortDelta: -8,
              reactionTitle: "Devon Looks Surprised",
              reactionText: `"Wait, what? I thought your whole Atlas was about how every dialect has real rules! Let's re-frame that with pride."`,
              burstColor: "gold"
            }
          ]
        }
      ]
    },
    townhall: {
      id: "townhall",
      title: "Town Hall Auditorium",
      shortName: "Town Hall",
      register: "formal",
      registerLabel: "Formal Presentation",
      registerSubtitle: "Clear, poised, structured\u2014while keeping authentic pride",
      accentColor: "#1E2D40",
      bgKey: "bg_townhall",
      portraitKey: "char_council",
      portraitPath: "assets/sprites/char_council.png",
      mapX: 0.62,
      mapY: 0.25,
      summary: "Step up to the podium with Chairwoman Elena Morales! Code-switch into Formal Presentation register while celebrating your community's authentic voice.",
      completionTakeaway: "Standing ovation! You mastered Formal Presentation register while championing the core truth of sociolinguistics: every dialect is rule-governed, and prestige is social, not linguistic.",
      turns: [
        {
          id: "townhall_1",
          speakerName: "Chairwoman Elena Morales",
          speakerRole: "Town Council & School Board Chair",
          portraitPath: "assets/sprites/char_council.png",
          prompt: "Welcome to the podium! Neighbors have been a-gathering in this hall for sixty years, and we're eager to hear your student research. How would you open your presentation on our community's dialects?",
          discoverableRuleId: "a_prefixing",
          introduceConceptId: "authentic_voice",
          audienceCue: "Target Register: Formal Presentation \u2014 Poised, clear, and proud of your community.",
          choices: [
            {
              id: "t1_match",
              toneLabel: "Formal & Authentic",
              toneKind: "match",
              text: `"Good evening, Chairwoman Morales and neighbors. Today I'm proud to share our Code-Switch Atlas\u2014showing how every regional English variety in our town follows consistent, rule-governed grammar."`,
              isMatch: true,
              comfortDelta: 25,
              reactionTitle: "Poised Opening!",
              reactionText: `"What a clear, engaging opening! You have the whole council's attention\u2014please tell us what you discovered."`,
              linguisticNote: "You nailed Formal Presentation register\u2014respectful, clear, and brimming with pride in your community!",
              burstColor: "gold"
            },
            {
              id: "t1_slang",
              toneLabel: "Too Casual for Stage",
              toneKind: "too-casual",
              text: `"Yo what's up council squad! My notebook is lowkey fire, so check out these wild words I found around the block."`,
              isMatch: false,
              comfortDelta: -5,
              reactionTitle: "Chairwoman Morales Smiles Kindly",
              reactionText: `"I love your enthusiasm! For a Town Hall presentation, though, let's switch into our formal stage register so every resident and board member can follow clearly."`,
              burstColor: "warm"
            },
            {
              id: "t1_family",
              toneLabel: "Dinner-Table Casual",
              toneKind: "too-casual",
              text: `"Hey y'all, pass the mic\u2014Grandma made cobbler and told me to tell you guys our neighborhood talks great."`,
              isMatch: false,
              comfortDelta: -5,
              reactionTitle: "Gentle Podium Coaching",
              reactionText: `"That sounds so warm! Try framing your family's inspiration in a poised opening statement fit for the auditorium."`,
              burstColor: "warm"
            }
          ]
        },
        {
          id: "townhall_2",
          speakerName: "Chairwoman Elena Morales",
          speakerRole: "Town Council & School Board Chair",
          portraitPath: "assets/sprites/char_council.png",
          prompt: `That's fascinating. The school board might could sponsor a Community Language Fair next spring! Before we vote, one parent asks: "If we teach Standard English in school, does that mean home dialects are wrong?"`,
          discoverableRuleId: "double_modals",
          audienceCue: "Target Register: Formal Presentation \u2014 Answer clearly, accurately, and inclusively.",
          choices: [
            {
              id: "t2_match",
              toneLabel: "Clear Sociolinguist Answer",
              toneKind: "match",
              text: '"Not at all! Standard English is a prestige dialect shaped by history, not superior logic. Teaching students to code-switch adds a formal tool while honoring the rich, rule-governed dialects spoken at home."',
              isMatch: true,
              comfortDelta: 35,
              reactionTitle: "Unanimous Applause!",
              reactionText: '"Bravo! You answered that with clarity, respect, and real evidence. The Community Language Fair is officially approved!"',
              linguisticNote: "Masterful code-switching! You used Formal Presentation register to defend linguistic equality and authentic voice.",
              burstColor: "gold"
            },
            {
              id: "t2_dismiss",
              toneLabel: "Reinforcing Myth",
              toneKind: "dismissive",
              text: '"Yes, home dialects are broken grammar, so students should replace them completely with textbook English."',
              isMatch: false,
              comfortDelta: -10,
              reactionTitle: "Chairwoman Morales Prompts Reflection",
              reactionText: '"Wait\u2014remember what your own Field Notebook proved! Every dialect has consistent grammar rules. Try explaining how formal skills and home dialects work together."',
              burstColor: "warm"
            },
            {
              id: "t2_slang",
              toneLabel: "Informal Shrug",
              toneKind: "too-casual",
              text: `"Nah, chill out\u2014people just talk however they wanna vibe, it's no big deal."`,
              isMatch: false,
              comfortDelta: -5,
              reactionTitle: "Chairwoman Morales Guides You",
              reactionText: `"You've got the right spirit, but parents want to hear the linguistic reasoning clearly. Try giving a structured, reassuring presentation answer."`,
              burstColor: "warm"
            }
          ]
        }
      ]
    }
  };
  var SCENARIO_ORDER = ["kitchen", "court", "townhall"];
  var TUTORIAL_STEPS = [
    {
      step: 1,
      badge: "Step 1 of 3 \u2022 Welcome, Sociolinguist!",
      title: "Audience & Social Register",
      body: "Every place has its own vibe\u2014called a Social Register. Right now you're at Grandma's dinner table, where Family Warmth shines. Switching smoothly between settings is called Code-Switching!"
    },
    {
      step: 2,
      badge: "Step 2 of 3 \u2022 Reading the Room",
      title: "Watch the Comfort Meter",
      body: "Picking a response that fits the audience triggers colorful dialogue bursts and raises the Comfort Meter. Pick a mismatch? No worries\u2014elders and friends will give you a warm, funny hint so you can try again!"
    },
    {
      step: 3,
      badge: "Step 3 of 3 \u2022 Your Field Notebook",
      title: "Tap Glowing Dialect Phrases!",
      body: `Look for golden underlined phrases in speech bubbles (like "be baking" or "y'all"). Tap them to uncover the consistent grammar rules inside regional English and save them to your Field Notebook!`
    }
  ];

  // src/scenes/AtlasScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var AtlasScene = class extends import_phaser.default.Scene {
    bus;
    mode = "title";
    activeScenario = null;
    completedSet = /* @__PURE__ */ new Set();
    bgImage;
    vignetteOverlay;
    pinLayer;
    pins = [];
    ambientMotes = [];
    bgRect = { x: 0, y: 0, width: 1280, height: 720 };
    elapsed = 0;
    resizeHandler;
    constructor(bus) {
      super({ key: "AtlasScene" });
      this.bus = bus;
    }
    init() {
      this.pins = [];
      this.ambientMotes = [];
      this.elapsed = 0;
    }
    preload() {
      this.load.image("community_map", "assets/backgrounds/community_map.png");
      this.load.image("bg_kitchen", "assets/backgrounds/bg_kitchen.png");
      this.load.image("bg_court", "assets/backgrounds/bg_court.png");
      this.load.image("bg_townhall", "assets/backgrounds/bg_townhall.png");
      this.load.image("char_grandma", "assets/sprites/char_grandma.png");
      this.load.image("char_peer", "assets/sprites/char_peer.png");
      this.load.image("char_council", "assets/sprites/char_council.png");
    }
    create() {
      this.createParticleTexture();
      this.bgImage = this.add.image(0, 0, "community_map").setOrigin(0.5, 0.5).setDepth(0);
      this.vignetteOverlay = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 1977664, 0.12).setOrigin(0.5, 0.5).setDepth(5);
      this.createAmbientMotes();
      this.pinLayer = this.add.container(0, 0).setDepth(10);
      this.createMapPins();
      this.layout(this.scale.width, this.scale.height);
      this.syncVisualMode();
      this.resizeHandler = (gameSize) => {
        if (!this.scene || !this.bgImage) return;
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      this.bus.emit("scene:ready");
    }
    createParticleTexture() {
      if (this.textures.exists("burst_spark")) return;
      const canvasTex = this.textures.createCanvas("burst_spark", 24, 24);
      if (!canvasTex) return;
      const ctx = canvasTex.getContext();
      const grad = ctx.createRadialGradient(12, 12, 2, 12, 12, 12);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.5, "rgba(255,248,225,0.9)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 24, 24);
      canvasTex.refresh();
    }
    createAmbientMotes() {
      const colors = [16446696, 14723118, 15235677, 9028261];
      for (let i = 0; i < 20; i++) {
        const sprite = this.add.circle(
          import_phaser.default.Math.Between(0, Math.max(400, this.scale.width)),
          import_phaser.default.Math.Between(0, Math.max(400, this.scale.height)),
          import_phaser.default.Math.Between(2, 5),
          colors[i % colors.length],
          import_phaser.default.Math.FloatBetween(0.25, 0.55)
        ).setDepth(6);
        this.ambientMotes.push({
          sprite,
          vx: import_phaser.default.Math.FloatBetween(-10, 14),
          vy: import_phaser.default.Math.FloatBetween(-12, -4),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
    }
    createMapPins() {
      const colorMap = {
        kitchen: 13130290,
        court: 5934966,
        townhall: 1977664
      };
      for (const id of SCENARIO_ORDER) {
        const data = SCENARIOS[id];
        const container = this.add.container(0, 0);
        const pulseRing = this.add.circle(0, 0, 38, colorMap[id], 0.28);
        const shadow = this.add.ellipse(0, 38, 48, 14, 1977664, 0.32);
        const outerBadge = this.add.circle(0, 0, 32, 16446696, 1);
        outerBadge.setStrokeStyle(4, colorMap[id], 1);
        const portrait = this.add.image(0, 1, data.portraitKey).setDisplaySize(54, 54);
        const maskShape = this.make.graphics({ x: 0, y: 0 });
        maskShape.fillCircle(0, 0, 26);
        const labelBg = this.add.graphics();
        const labelW = 148;
        const labelH = 38;
        labelBg.fillStyle(16446696, 0.96);
        labelBg.lineStyle(2.5, colorMap[id], 1);
        labelBg.fillRoundedRect(-labelW / 2, 34, labelW, labelH, 12);
        labelBg.strokeRoundedRect(-labelW / 2, 34, labelW, labelH, 12);
        const titleTxt = this.add.text(0, 44, data.shortName, {
          fontFamily: '"Spectral", Georgia, serif',
          fontSize: "14px",
          fontStyle: "bold",
          color: "#1E2D40",
          align: "center"
        }).setOrigin(0.5, 0.5);
        const subTxt = this.add.text(0, 61, data.registerLabel, {
          fontFamily: '"Varela Round", sans-serif',
          fontSize: "11px",
          color: data.accentColor,
          align: "center"
        }).setOrigin(0.5, 0.5);
        const checkBadge = this.add.container(24, -24);
        const checkCircle = this.add.circle(0, 0, 12, 5934966, 1).setStrokeStyle(2, 16446696, 1);
        const checkText = this.add.text(0, 0, "\u2713", {
          fontFamily: '"Varela Round", sans-serif',
          fontSize: "14px",
          fontStyle: "bold",
          color: "#FAF4E8"
        }).setOrigin(0.5, 0.5);
        checkBadge.add([checkCircle, checkText]);
        checkBadge.setVisible(this.completedSet.has(id));
        const hitArea = this.add.rectangle(0, 18, 152, 114, 0, 1e-3).setInteractive({ useHandCursor: true });
        hitArea.on("pointerover", () => {
          this.tweens.add({
            targets: container,
            scale: 1.08,
            duration: 140,
            ease: "Back.easeOut"
          });
        });
        hitArea.on("pointerout", () => {
          this.tweens.add({
            targets: container,
            scale: 1,
            duration: 140,
            ease: "Sine.easeOut"
          });
        });
        hitArea.on("pointerdown", () => {
          if (this.mode === "map") {
            this.bus.emit("map:select", id);
          }
        });
        container.add([shadow, pulseRing, outerBadge, portrait, labelBg, titleTxt, subTxt, checkBadge, hitArea]);
        this.pinLayer.add(container);
        this.pins.push({
          id,
          container,
          pulseRing,
          checkBadge,
          baseY: 0
        });
      }
    }
    setMode(mode, scenarioId, completed) {
      this.mode = mode;
      this.activeScenario = scenarioId;
      this.completedSet = new Set(completed);
      this.syncVisualMode();
    }
    syncVisualMode() {
      if (!this.bgImage || !this.pinLayer) return;
      const targetTex = this.mode === "scenario" && this.activeScenario ? SCENARIOS[this.activeScenario].bgKey : "community_map";
      if (this.bgImage.texture.key !== targetTex && this.textures.exists(targetTex)) {
        this.bgImage.setTexture(targetTex);
        this.bgImage.setAlpha(0.75);
        this.tweens.add({
          targets: this.bgImage,
          alpha: 1,
          duration: 280,
          ease: "Sine.easeOut"
        });
      }
      const showPins = this.mode === "map";
      this.pinLayer.setVisible(showPins);
      for (const pin of this.pins) {
        pin.checkBadge.setVisible(this.completedSet.has(pin.id));
      }
      if (this.mode === "scenario") {
        this.vignetteOverlay.setFillStyle(1977664, 0.24);
      } else if (this.mode === "title") {
        this.vignetteOverlay.setFillStyle(1977664, 0.34);
      } else {
        this.vignetteOverlay.setFillStyle(1977664, 0.08);
      }
      this.layout(this.scale.width, this.scale.height);
    }
    triggerBurst(kind = "warm") {
      if (!this.textures.exists("burst_spark")) return;
      const palettes = {
        warm: [13130290, 15235677, 14723118, 16446696],
        gold: [14723118, 16175973, 16446696, 13130290],
        sage: [5934966, 9028261, 14723118, 16446696]
      };
      const colors = palettes[kind];
      const cx = this.scale.width * 0.5;
      const cy = this.scale.height * 0.34;
      const emitter = this.add.particles(cx, cy, "burst_spark", {
        speed: { min: 110, max: 320 },
        angle: { min: 0, max: 360 },
        scale: { start: 1.35, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: { min: 650, max: 1100 },
        gravityY: 160,
        tint: colors,
        quantity: 28,
        emitting: false
      }).setDepth(25);
      emitter.explode(28);
      this.time.delayedCall(1200, () => {
        emitter.destroy();
      });
    }
    layout(width, height) {
      if (!this.bgImage || width <= 0 || height <= 0) return;
      const texW = this.bgImage.width || 2048;
      const texH = this.bgImage.height || 1024;
      const scale = Math.max(width / texW, height / texH);
      const dispW = texW * scale;
      const dispH = texH * scale;
      this.bgImage.setPosition(width * 0.5, height * 0.5);
      this.bgImage.setDisplaySize(dispW, dispH);
      this.bgRect = {
        x: width * 0.5 - dispW * 0.5,
        y: height * 0.5 - dispH * 0.5,
        width: dispW,
        height: dispH
      };
      this.vignetteOverlay.setPosition(width * 0.5, height * 0.5);
      this.vignetteOverlay.setSize(width, height);
      const marginX = Math.min(92, width * 0.16);
      const marginTop = 96;
      const marginBottom = 104;
      const pinScale = width < 540 ? 0.82 : width < 900 ? 0.92 : 1;
      for (const pin of this.pins) {
        const data = SCENARIOS[pin.id];
        const rawX = this.bgRect.x + data.mapX * this.bgRect.width;
        const rawY = this.bgRect.y + data.mapY * this.bgRect.height;
        const clampedX = import_phaser.default.Math.Clamp(rawX, marginX, width - marginX);
        const clampedY = import_phaser.default.Math.Clamp(rawY, marginTop, height - marginBottom);
        pin.baseY = clampedY;
        pin.container.setPosition(clampedX, clampedY);
        pin.container.setScale(pinScale);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta, 50) / 1e3;
      this.elapsed += dt;
      if (this.mode === "map") {
        for (let i = 0; i < this.pins.length; i++) {
          const pin = this.pins[i];
          const wave = Math.sin(this.elapsed * 2.4 + i * 1.4);
          pin.container.y = pin.baseY + wave * 4;
          const pulse = 1 + 0.24 * (0.5 + 0.5 * Math.sin(this.elapsed * 3.1 + i));
          pin.pulseRing.setScale(pulse);
          pin.pulseRing.setAlpha(0.36 - (pulse - 1) * 0.9);
        }
      }
      const w = this.scale.width;
      const h = this.scale.height;
      for (const mote of this.ambientMotes) {
        mote.sprite.x += (mote.vx + Math.sin(this.elapsed + mote.phase) * 6) * dt;
        mote.sprite.y += mote.vy * dt;
        if (mote.sprite.y < -10) {
          mote.sprite.y = h + 10;
          mote.sprite.x = import_phaser.default.Math.Between(0, Math.max(100, w));
        }
        if (mote.sprite.x < -10) mote.sprite.x = w + 10;
        if (mote.sprite.x > w + 10) mote.sprite.x = -10;
      }
    }
  };

  // src/ui/OverlayController.ts
  function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  var OverlayController = class {
    root;
    cb;
    lastState;
    constructor(root, callbacks) {
      this.root = root;
      this.cb = callbacks;
      this.bindDelegatedEvents();
    }
    bindDelegatedEvents() {
      this.root.addEventListener("click", (ev) => {
        const target = ev.target?.closest("[data-action]");
        if (!target) return;
        const action = target.dataset.action;
        if (!action) return;
        switch (action) {
          case "start-fieldwork":
            this.cb.onStartFieldwork();
            break;
          case "explore-map":
            this.cb.onExploreMap();
            break;
          case "open-map":
            this.cb.onOpenMap();
            break;
          case "select-scenario": {
            const id = target.dataset.scenario;
            if (id) this.cb.onSelectScenario(id);
            break;
          }
          case "toggle-mute":
            this.cb.onToggleMute();
            break;
          case "toggle-notebook":
            this.cb.onSfx("pop");
            this.setModalState("notebook", !this.lastState.notebookOpen);
            break;
          case "toggle-glossary":
            this.cb.onSfx("pop");
            this.setModalState("glossary", !this.lastState.glossaryOpen);
            break;
          case "close-modals":
            this.cb.onSfx("pop");
            this.closeAllModals();
            break;
          case "collect-rule": {
            const ruleId = target.dataset.ruleId;
            if (ruleId) this.cb.onCollectRule(ruleId);
            break;
          }
          case "choose-response": {
            const choiceId = target.dataset.choiceId;
            if (!choiceId || !this.lastState.activeScenario) return;
            const turn = SCENARIOS[this.lastState.activeScenario].turns[this.lastState.turnIndex];
            const found = turn?.choices.find((c) => c.id === choiceId);
            if (found) this.cb.onChooseResponse(found);
            break;
          }
          case "advance-turn":
            this.cb.onAdvanceTurn();
            break;
          case "tutorial-next":
            this.cb.onSfx("pop");
            if (this.lastState.tutorialStep < TUTORIAL_STEPS.length) {
              this.render({
                ...this.lastState,
                tutorialStep: this.lastState.tutorialStep + 1
              });
            } else {
              this.cb.onFinishTutorial();
            }
            break;
          case "tutorial-skip":
            this.cb.onSfx("pop");
            this.cb.onFinishTutorial();
            break;
          case "dismiss-concept": {
            const conceptId = target.dataset.conceptId;
            if (conceptId) this.cb.onDismissConcept(conceptId);
            break;
          }
          case "dismiss-rule-popup":
            this.cb.onSfx("pop");
            this.render({ ...this.lastState, activeRulePopup: null });
            break;
          case "play-again":
            this.cb.onPlayAgain();
            break;
        }
      });
    }
    setModalState(kind, open) {
      if (!this.lastState) return;
      this.render({
        ...this.lastState,
        notebookOpen: kind === "notebook" ? open : false,
        glossaryOpen: kind === "glossary" ? open : false
      });
    }
    closeAllModals() {
      if (!this.lastState) return;
      this.render({
        ...this.lastState,
        notebookOpen: false,
        glossaryOpen: false,
        activeRulePopup: null
      });
    }
    render(state) {
      this.lastState = state;
      const totalRules = Object.keys(DIALECT_RULES).length;
      const foundRules = state.progress.discoveredRules.length;
      let html = "";
      if (state.mode === "title") {
        html += `
        <div class="title-screen" role="dialog" aria-label="Code-Switch Atlas Title">
          <div class="title-card">
            <div class="title-eyebrow">Sociolinguistics &amp; Register Studio</div>
            <h1 class="title-heading">Code-Switch Atlas</h1>
            <p class="title-tagline">
              Every dialect follows smart, consistent grammar rules\u2014and <strong>prestige is social, not linguistic</strong>.
              Map regional English across your neighborhood and code-switch smoothly without losing your authentic voice!
            </p>
            <div class="title-pill-row">
              <span class="pill pill-warm">Family Warmth</span>
              <span class="pill pill-sage">Peer Banter</span>
              <span class="pill pill-navy">Formal Presentation</span>
            </div>
            <div class="title-actions">
              <button
                class="btn btn-primary btn-lg"
                data-action="start-fieldwork"
                ${state.sceneReady ? "" : "disabled"}
              >
                Start Fieldwork
              </button>
              <button
                class="btn btn-secondary"
                data-action="explore-map"
                ${state.sceneReady ? "" : "disabled"}
              >
                Explore Community Map
              </button>
            </div>
            <div class="title-footnote">
              Interactive Family Dinner Tutorial &bull; Field Notebook &bull; K&ndash;12 &amp; Parent Friendly
            </div>
          </div>
        </div>
      `;
        this.root.innerHTML = html;
        return;
      }
      const activeData = state.activeScenario ? SCENARIOS[state.activeScenario] : null;
      const comfortPct = Math.max(0, Math.min(100, Math.round(state.comfort)));
      const moodText = comfortPct >= 80 ? "Thriving!" : comfortPct >= 55 ? "Warm & Connected" : "Finding Rhythm";
      html += `
      <header class="hud-bar">
        <div class="hud-left">
          <div class="hud-location-pill">
            <span class="hud-dot" style="background:${activeData ? activeData.accentColor : "#C85A32"}"></span>
            <span class="hud-loc-text">${activeData ? escapeHtml(activeData.title) : "Community Map"}</span>
          </div>
          ${state.mode === "scenario" ? `
            <div class="comfort-meter-box" aria-label="Comfort Meter ${comfortPct} percent">
              <div class="comfort-label-row">
                <span class="comfort-title">Comfort Meter</span>
                <span class="comfort-value">${comfortPct}% &middot; ${moodText}</span>
              </div>
              <div class="comfort-track">
                <div class="comfort-fill" style="width:${comfortPct}%"></div>
              </div>
            </div>
          ` : `
            <div class="hud-progress-pill">
              Scenarios: <strong>${state.progress.completedScenarios.length}/3</strong>
            </div>
          `}
        </div>
        <div class="hud-right">
          ${state.mode !== "map" ? `<button class="hud-btn" data-action="open-map" title="Community Map">Map</button>` : ""}
          <button class="hud-btn hud-btn-gold" data-action="toggle-notebook" title="Dialect Rule Field Notebook">
            Notebook <span class="badge-count">${foundRules}/${totalRules}</span>
          </button>
          <button class="hud-btn" data-action="toggle-glossary" title="Plain-Language Glossary &amp; Help">
            Glossary
          </button>
          <button class="hud-btn hud-btn-icon" data-action="toggle-mute" aria-label="Toggle Audio">
            ${state.muted ? "Muted" : "Sound"}
          </button>
        </div>
      </header>
    `;
      const hasModal = state.mode === "complete" || state.notebookOpen || state.glossaryOpen || Boolean(state.activeRulePopup) || state.tutorialStep > 0 && state.tutorialStep <= TUTORIAL_STEPS.length || Boolean(state.activeConceptPopup && state.tutorialStep === 0);
      if (!hasModal && state.mode === "map") {
        html += `
        <div class="map-dock">
          <div class="map-dock-header">
            <span class="map-dock-title">Tap a glowing pin on the map\u2014or pick a destination below:</span>
          </div>
          <div class="map-quick-grid">
            ${SCENARIO_ORDER.map((id) => {
          const s = SCENARIOS[id];
          const done = state.progress.completedScenarios.includes(id);
          return `
                <button class="map-quick-card ${done ? "is-done" : ""}" data-action="select-scenario" data-scenario="${id}">
                  <img class="map-quick-avatar" src="${s.portraitPath}" alt="${escapeHtml(s.shortName)}" />
                  <div class="map-quick-info">
                    <div class="map-quick-name">${escapeHtml(s.shortName)} ${done ? '<span class="done-tag">\u2713 Done</span>' : ""}</div>
                    <div class="map-quick-reg" style="color:${s.accentColor}">${escapeHtml(s.registerLabel)}</div>
                  </div>
                </button>
              `;
        }).join("")}
          </div>
        </div>
      `;
      }
      if (!hasModal && state.mode === "scenario" && activeData) {
        const turn = activeData.turns[state.turnIndex];
        if (turn) {
          const rule = turn.discoverableRuleId ? DIALECT_RULES[turn.discoverableRuleId] : null;
          const ruleCollected = rule ? state.progress.discoveredRules.includes(rule.id) : false;
          const promptHtml = this.formatPromptWithRule(turn.prompt, rule, ruleCollected);
          html += `
          <main class="table-stage">
            <section class="dialogue-table" aria-label="Register Dialogue Table">
              <div class="table-top-row">
                <div class="speaker-card">
                  <div class="portrait-frame" style="border-color:${activeData.accentColor}">
                    <img src="${turn.portraitPath}" alt="${escapeHtml(turn.speakerName)}" />
                  </div>
                  <div class="speaker-meta">
                    <div class="speaker-name">${escapeHtml(turn.speakerName)}</div>
                    <div class="speaker-role">${escapeHtml(turn.speakerRole)}</div>
                  </div>
                </div>
                <div class="register-compass">
                  <span class="register-badge" style="background:${activeData.accentColor}">
                    ${escapeHtml(activeData.registerLabel)}
                  </span>
                  <span class="turn-counter">Exchange ${state.turnIndex + 1} of ${activeData.turns.length}</span>
                </div>
              </div>

              <div class="speech-bubble">
                <p class="speech-text">${promptHtml}</p>
                ${rule ? `
                  <div class="rule-strip">
                    <button
                      class="rule-collect-btn ${ruleCollected ? "is-collected" : ""}"
                      data-action="collect-rule"
                      data-rule-id="${rule.id}"
                    >
                      ${ruleCollected ? `\u2713 Rule Logged: ${escapeHtml(rule.title)}` : `Tap highlighted "${escapeHtml(rule.highlightPhrase)}" or click here to log Dialect Rule!`}
                    </button>
                  </div>
                ` : ""}
              </div>

              <div class="audience-cue">${escapeHtml(turn.audienceCue)}</div>

              ${state.activeFeedback ? this.renderFeedbackBanner(state.activeFeedback.choice, state.activeFeedback.canAdvance, rule, ruleCollected) : ""}

              <div class="choices-grid ${state.activeFeedback?.canAdvance ? "is-locked" : ""}">
                ${turn.choices.map((choice) => {
            const isSelected = state.activeFeedback?.choice.id === choice.id;
            const cls = isSelected ? choice.isMatch ? "choice-card is-match" : "choice-card is-hint" : "choice-card";
            return `
                      <button
                        class="${cls}"
                        data-action="choose-response"
                        data-choice-id="${choice.id}"
                        ${state.activeFeedback?.canAdvance ? "disabled" : ""}
                      >
                        <div class="choice-header">
                          <span class="choice-tone-chip">${escapeHtml(choice.toneLabel)}</span>
                        </div>
                        <div class="choice-body">${escapeHtml(choice.text)}</div>
                      </button>
                    `;
          }).join("")}
              </div>
            </section>
          </main>
        `;
        }
      }
      if (hasModal) {
        let modalContent = "";
        if (state.notebookOpen) {
          modalContent = this.renderNotebookCard(state.progress.discoveredRules);
        } else if (state.glossaryOpen) {
          modalContent = this.renderGlossaryCard();
        } else if (state.activeRulePopup) {
          const r = state.activeRulePopup;
          modalContent = `
          <div class="modal-card rule-card" role="dialog" aria-label="Dialect Rule Discovered">
            <div class="modal-eyebrow">Field Notebook Entry Logged! &bull; ${escapeHtml(r.variety)}</div>
            <h2 class="modal-title">${escapeHtml(r.title)}</h2>
            <div class="quote-box">${escapeHtml(r.exampleQuote)}</div>
            <p class="modal-body"><strong>Consistent Grammar Rule:</strong> ${escapeHtml(r.plainRule)}</p>
            <div class="example-callout">
              <strong>Linguist Insight:</strong> ${escapeHtml(r.whyItMatters)}
            </div>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="dismiss-rule-popup">Awesome! Back to Conversation</button>
            </div>
          </div>
        `;
        } else if (state.tutorialStep > 0 && state.tutorialStep <= TUTORIAL_STEPS.length) {
          const t = TUTORIAL_STEPS[state.tutorialStep - 1];
          const isLast = state.tutorialStep === TUTORIAL_STEPS.length;
          modalContent = `
          <div class="modal-card wizard-card" role="dialog" aria-label="Interactive Tutorial">
            <div class="wizard-top">
              <img class="wizard-avatar" src="assets/sprites/char_grandma.png" alt="Grandma Mae" />
              <div>
                <div class="wizard-badge">${escapeHtml(t.badge)}</div>
                <h2 class="modal-title">${escapeHtml(t.title)}</h2>
              </div>
            </div>
            <p class="modal-body">${escapeHtml(t.body)}</p>
            <div class="wizard-dots">
              ${TUTORIAL_STEPS.map(
            (s) => `<span class="w-dot ${s.step === t.step ? "active" : ""}"></span>`
          ).join("")}
            </div>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="tutorial-next">
                ${isLast ? "Start Family Dinner!" : "Next Tip \u2192"}
              </button>
              <button class="btn btn-ghost" data-action="tutorial-skip">Skip Tutorial</button>
            </div>
          </div>
        `;
        } else if (state.activeConceptPopup) {
          const c = state.activeConceptPopup;
          modalContent = `
          <div class="modal-card concept-card" role="dialog" aria-label="New Concept: ${escapeHtml(c.term)}">
            <div class="modal-eyebrow">New Concept Discovered &bull; ${escapeHtml(c.shortTag)}</div>
            <h2 class="modal-title">${escapeHtml(c.term)}</h2>
            <p class="modal-body">${escapeHtml(c.plainDefinition)}</p>
            <div class="example-callout">
              <strong>Everyday Example:</strong> ${escapeHtml(c.everydayExample)}
            </div>
            <p class="tip-line"><strong>Why it matters:</strong> ${escapeHtml(c.realWorldTip)}</p>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="dismiss-concept" data-concept-id="${c.id}">
                Got It! (Saved to Glossary)
              </button>
            </div>
          </div>
        `;
        } else if (state.mode === "complete") {
          modalContent = `
          <div class="modal-card celebration-card" role="dialog" aria-label="Atlas Complete">
            <div class="modal-eyebrow">Community Fieldwork Complete!</div>
            <h2 class="modal-title">Master Code-Switch Sociolinguist</h2>
            <p class="modal-body">
              You navigated <strong>Family Warmth</strong>, <strong>Peer Banter</strong>, and <strong>Formal Presentation</strong>
              without ever losing your authentic voice\u2014and proved that every regional dialect follows real, rule-governed grammar!
            </p>
            <div class="stats-summary-grid">
              <div class="stat-box">
                <div class="stat-num">${foundRules}/${totalRules}</div>
                <div class="stat-lbl">Dialect Rules Mapped</div>
              </div>
              <div class="stat-box">
                <div class="stat-num">${state.progress.completedScenarios.length}/3</div>
                <div class="stat-lbl">Registers Mastered</div>
              </div>
              <div class="stat-box">
                <div class="stat-num">${state.progress.totalScore}</div>
                <div class="stat-lbl">Atlas Score</div>
              </div>
            </div>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="open-map">Keep Exploring Map</button>
              <button class="btn btn-secondary" data-action="toggle-notebook">Review Field Notebook</button>
              <button class="btn btn-ghost" data-action="play-again">Start Fresh Run</button>
            </div>
          </div>
        `;
        }
        html += `<main class="stage-modal-wrap">${modalContent}</main>`;
      }
      this.root.innerHTML = html;
    }
    formatPromptWithRule(prompt, rule, collected) {
      const safePrompt = escapeHtml(prompt);
      if (!rule) return safePrompt;
      const escapedPhrase = escapeHtml(rule.highlightPhrase);
      const idx = safePrompt.toLowerCase().indexOf(escapedPhrase.toLowerCase());
      if (idx === -1) return safePrompt;
      const before = safePrompt.slice(0, idx);
      const matched = safePrompt.slice(idx, idx + escapedPhrase.length);
      const after = safePrompt.slice(idx + escapedPhrase.length);
      return `${before}<button class="dialect-highlight ${collected ? "is-collected" : ""}" data-action="collect-rule" data-rule-id="${rule.id}" title="Tap to inspect &amp; log this dialect grammar rule">${matched}</button>${after}`;
    }
    renderFeedbackBanner(choice, canAdvance, rule, ruleCollected) {
      if (choice.isMatch) {
        return `
        <div class="feedback-banner is-success">
          <div class="feedback-content">
            <div class="feedback-title">\u2728 ${escapeHtml(choice.reactionTitle)} (+${choice.comfortDelta}% Comfort)</div>
            <div class="feedback-text">${escapeHtml(choice.reactionText)}</div>
            ${choice.linguisticNote ? `<div class="feedback-note">${escapeHtml(choice.linguisticNote)}</div>` : ""}
          </div>
          <div class="feedback-actions">
            ${rule && !ruleCollected ? `<button class="btn btn-gold-sm" data-action="collect-rule" data-rule-id="${rule.id}">Log "${escapeHtml(rule.highlightPhrase)}"</button>` : ""}
            ${canAdvance ? `<button class="btn btn-primary" data-action="advance-turn">Continue \u2192</button>` : ""}
          </div>
        </div>
      `;
      }
      return `
      <div class="feedback-banner is-hint">
        <div class="feedback-content">
          <div class="feedback-title">\u{1F4AC} ${escapeHtml(choice.reactionTitle)}</div>
          <div class="feedback-text">${escapeHtml(choice.reactionText)}</div>
        </div>
      </div>
    `;
    }
    renderNotebookCard(discoveredIds) {
      const allRules = Object.values(DIALECT_RULES);
      return `
      <div class="modal-card modal-wide" role="dialog" aria-label="Sociolinguist Field Notebook">
        <div class="modal-header-row">
          <div>
            <div class="modal-eyebrow">Real-World Sociolinguist Tool</div>
            <h2 class="modal-title">Dialect Rule Field Notebook (${discoveredIds.length}/${allRules.length})</h2>
          </div>
          <button class="btn btn-ghost btn-sm" data-action="close-modals">Close \u2715</button>
        </div>
        <p class="modal-sub">
          Every regional English variety has consistent, predictable grammar rules. Tap highlighted phrases during conversations to log all ${allRules.length} rules!
        </p>
        <div class="notebook-grid">
          ${allRules.map((rule) => {
        const found = discoveredIds.includes(rule.id);
        const locName = SCENARIOS[rule.scenarioId].shortName;
        if (!found) {
          return `
                  <div class="nb-entry is-locked">
                    <div class="nb-variety">${escapeHtml(locName)} &bull; Undiscovered Rule</div>
                    <div class="nb-title">??? (${escapeHtml(rule.variety)})</div>
                    <p class="nb-text">Visit <strong>${escapeHtml(locName)}</strong> and tap the glowing phrase in dialogue to uncover this grammatical rule.</p>
                  </div>
                `;
        }
        return `
                <div class="nb-entry is-found">
                  <div class="nb-variety">\u2713 ${escapeHtml(rule.variety)}</div>
                  <div class="nb-title">${escapeHtml(rule.title)}</div>
                  <div class="nb-quote">${escapeHtml(rule.exampleQuote)}</div>
                  <p class="nb-text"><strong>Rule:</strong> ${escapeHtml(rule.plainRule)}</p>
                  <p class="nb-why">${escapeHtml(rule.whyItMatters)}</p>
                </div>
              `;
      }).join("")}
        </div>
      </div>
    `;
    }
    renderGlossaryCard() {
      const terms = Object.values(GLOSSARY_TERMS);
      return `
      <div class="modal-card modal-wide" role="dialog" aria-label="Plain-Language Glossary">
        <div class="modal-header-row">
          <div>
            <div class="modal-eyebrow">K&ndash;12 &amp; Parent Friendly Guide</div>
            <h2 class="modal-title">Sociolinguistics Glossary</h2>
          </div>
          <button class="btn btn-ghost btn-sm" data-action="close-modals">Close \u2715</button>
        </div>
        <div class="glossary-grid">
          ${terms.map(
        (t) => `
              <div class="glossary-entry">
                <div class="gl-head">
                  <span class="gl-term">${escapeHtml(t.term)}</span>
                  <span class="gl-tag">${escapeHtml(t.shortTag)}</span>
                </div>
                <p class="gl-def">${escapeHtml(t.plainDefinition)}</p>
                <p class="gl-ex"><strong>Example:</strong> ${escapeHtml(t.everydayExample)}</p>
              </div>
            `
      ).join("")}
        </div>
      </div>
    `;
    }
  };

  // src/main.ts
  var SAVE_KEY = "code_switch_atlas_progress_v1";
  var DEFAULT_PROGRESS = {
    schemaVersion: 1,
    discoveredRules: [],
    seenConcepts: [],
    completedScenarios: [],
    tutorialCompleted: false,
    comfortByScenario: {
      kitchen: 45,
      court: 45,
      townhall: 45
    },
    totalScore: 0
  };
  function sanitizeProgress(raw) {
    if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_PROGRESS);
    const r = raw;
    const validRuleIds = new Set(Object.keys(DIALECT_RULES));
    const validConceptIds = new Set(Object.keys(GLOSSARY_TERMS));
    const validScenarios = new Set(SCENARIO_ORDER);
    const comfort = r.comfortByScenario && typeof r.comfortByScenario === "object" ? r.comfortByScenario : DEFAULT_PROGRESS.comfortByScenario;
    return {
      schemaVersion: 1,
      discoveredRules: Array.isArray(r.discoveredRules) ? r.discoveredRules.filter((id) => typeof id === "string" && validRuleIds.has(id)) : [],
      seenConcepts: Array.isArray(r.seenConcepts) ? r.seenConcepts.filter((id) => typeof id === "string" && validConceptIds.has(id)) : [],
      completedScenarios: Array.isArray(r.completedScenarios) ? r.completedScenarios.filter((id) => validScenarios.has(id)) : [],
      tutorialCompleted: Boolean(r.tutorialCompleted),
      comfortByScenario: {
        kitchen: Number.isFinite(comfort.kitchen) ? Math.max(0, Math.min(100, comfort.kitchen)) : 45,
        court: Number.isFinite(comfort.court) ? Math.max(0, Math.min(100, comfort.court)) : 45,
        townhall: Number.isFinite(comfort.townhall) ? Math.max(0, Math.min(100, comfort.townhall)) : 45
      },
      totalScore: Number.isFinite(r.totalScore) ? Math.max(0, Math.round(r.totalScore)) : 0
    };
  }
  var CodeSwitchAtlasApp = class {
    bus = new eventemitter3_default();
    audio = new AtlasAudio();
    atlasScene;
    game;
    overlay;
    state;
    unsubscribeAutoSave;
    constructor(progress) {
      this.state = {
        mode: "title",
        activeScenario: null,
        turnIndex: 0,
        comfort: 45,
        progress,
        tutorialStep: 0,
        activeFeedback: null,
        activeConceptPopup: null,
        activeRulePopup: null,
        notebookOpen: false,
        glossaryOpen: false,
        muted: this.audio.isMuted(),
        sceneReady: false
      };
      this.atlasScene = new AtlasScene(this.bus);
      const container = document.getElementById("game-container");
      if (!container) throw new Error("Missing #game-container");
      this.game = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: container,
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#1E2D40",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.atlasScene]
      });
      this.game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      const uiRoot = document.getElementById("ui-overlay");
      if (!uiRoot) throw new Error("Missing #ui-overlay");
      this.overlay = new OverlayController(uiRoot, {
        onStartFieldwork: () => this.handleStartFieldwork(),
        onExploreMap: () => this.handleOpenMap(),
        onSelectScenario: (id) => this.startScenario(id),
        onOpenMap: () => this.handleOpenMap(),
        onToggleMute: () => this.handleToggleMute(),
        onChooseResponse: (choice) => this.handleChooseResponse(choice),
        onAdvanceTurn: () => this.handleAdvanceTurn(),
        onCollectRule: (ruleId) => this.handleCollectRule(ruleId),
        onFinishTutorial: () => this.handleFinishTutorial(),
        onDismissConcept: (conceptId) => this.handleDismissConcept(conceptId),
        onPlayAgain: () => this.handlePlayAgain(),
        onSfx: (name) => this.audio.playSfx(name)
      });
      this.bus.on("scene:ready", () => {
        this.state.sceneReady = true;
        this.syncAndRender();
      });
      this.bus.on("map:select", (scenarioId) => {
        void this.audio.initOnGesture();
        this.startScenario(scenarioId);
      });
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({ [SAVE_KEY]: this.state.progress }),
        { intervalMs: 12e3 }
      );
      window.addEventListener("beforeunload", () => {
        this.unsubscribeAutoSave?.();
      });
      this.registerWindowHandle();
      this.syncAndRender();
    }
    persist() {
      void saveState(SAVE_KEY, this.state.progress);
    }
    handleStartFieldwork() {
      void this.audio.initOnGesture();
      this.audio.playSfx("transition");
      this.startScenario("kitchen");
    }
    handleOpenMap() {
      void this.audio.initOnGesture();
      this.audio.playSfx("transition");
      this.state = {
        ...this.state,
        mode: "map",
        activeScenario: null,
        activeFeedback: null,
        activeConceptPopup: null,
        activeRulePopup: null,
        notebookOpen: false,
        glossaryOpen: false,
        tutorialStep: 0
      };
      this.syncAndRender();
    }
    startScenario(id) {
      void this.audio.initOnGesture();
      this.audio.playSfx("transition");
      const isKitchenTutorial = id === "kitchen" && !this.state.progress.tutorialCompleted;
      const scenario = SCENARIOS[id];
      const firstTurn = scenario.turns[0];
      const conceptToIntro = !isKitchenTutorial && firstTurn?.introduceConceptId && !this.state.progress.seenConcepts.includes(firstTurn.introduceConceptId) ? GLOSSARY_TERMS[firstTurn.introduceConceptId] ?? null : null;
      this.state = {
        ...this.state,
        mode: "scenario",
        activeScenario: id,
        turnIndex: 0,
        comfort: Math.max(45, this.state.progress.comfortByScenario[id] || 45),
        tutorialStep: isKitchenTutorial ? 1 : 0,
        activeFeedback: null,
        activeConceptPopup: conceptToIntro,
        activeRulePopup: null,
        notebookOpen: false,
        glossaryOpen: false
      };
      this.syncAndRender();
    }
    handleFinishTutorial() {
      this.state.progress.tutorialCompleted = true;
      this.state.tutorialStep = 0;
      const scenario = this.state.activeScenario ? SCENARIOS[this.state.activeScenario] : null;
      const turn = scenario?.turns[this.state.turnIndex];
      if (turn?.introduceConceptId && !this.state.progress.seenConcepts.includes(turn.introduceConceptId)) {
        this.state.activeConceptPopup = GLOSSARY_TERMS[turn.introduceConceptId] ?? null;
      }
      this.persist();
      this.syncAndRender();
    }
    handleDismissConcept(conceptId) {
      this.audio.playSfx("pop");
      if (!this.state.progress.seenConcepts.includes(conceptId)) {
        this.state.progress.seenConcepts.push(conceptId);
        this.persist();
      }
      this.state.activeConceptPopup = null;
      this.syncAndRender();
    }
    handleCollectRule(ruleId) {
      const rule = DIALECT_RULES[ruleId];
      if (!rule) return;
      void this.audio.initOnGesture();
      const isNew = !this.state.progress.discoveredRules.includes(ruleId);
      if (isNew) {
        this.state.progress.discoveredRules.push(ruleId);
        this.state.progress.totalScore += 100;
        this.audio.playSfx("notebook");
        this.atlasScene.triggerBurst("gold");
        this.persist();
      } else {
        this.audio.playSfx("pop");
      }
      this.state.activeRulePopup = rule;
      this.syncAndRender();
    }
    handleChooseResponse(choice) {
      void this.audio.initOnGesture();
      if (!this.state.activeScenario) return;
      const nextComfort = Math.max(20, Math.min(100, this.state.comfort + choice.comfortDelta));
      this.state.comfort = nextComfort;
      this.state.progress.comfortByScenario[this.state.activeScenario] = nextComfort;
      if (choice.isMatch) {
        this.state.progress.totalScore += 150;
        this.audio.playSfx("comfort");
        this.atlasScene.triggerBurst(choice.burstColor ?? "warm");
        this.state.activeFeedback = { choice, canAdvance: true };
        this.persist();
      } else {
        this.audio.playSfx("hint");
        this.state.activeFeedback = { choice, canAdvance: false };
      }
      this.syncAndRender();
    }
    handleAdvanceTurn() {
      if (!this.state.activeScenario) return;
      const scenario = SCENARIOS[this.state.activeScenario];
      const nextIdx = this.state.turnIndex + 1;
      if (nextIdx < scenario.turns.length) {
        this.audio.playSfx("pop");
        const nextTurn = scenario.turns[nextIdx];
        const conceptToIntro = nextTurn.introduceConceptId && !this.state.progress.seenConcepts.includes(nextTurn.introduceConceptId) ? GLOSSARY_TERMS[nextTurn.introduceConceptId] ?? null : null;
        this.state = {
          ...this.state,
          turnIndex: nextIdx,
          activeFeedback: null,
          activeConceptPopup: conceptToIntro
        };
        this.syncAndRender();
        return;
      }
      if (!this.state.progress.completedScenarios.includes(scenario.id)) {
        this.state.progress.completedScenarios.push(scenario.id);
        this.state.progress.totalScore += 200;
      }
      this.persist();
      const allDone = SCENARIO_ORDER.every(
        (id) => this.state.progress.completedScenarios.includes(id)
      );
      if (allDone) {
        this.audio.playSfx("fanfare");
        this.atlasScene.triggerBurst("gold");
        this.state = {
          ...this.state,
          mode: "complete",
          activeScenario: null,
          activeFeedback: null
        };
      } else {
        this.audio.playSfx("fanfare");
        this.atlasScene.triggerBurst("sage");
        this.state = {
          ...this.state,
          mode: "map",
          activeScenario: null,
          activeFeedback: null
        };
      }
      this.syncAndRender();
    }
    handleToggleMute() {
      void this.audio.initOnGesture();
      const muted = this.audio.toggleMute();
      this.state.muted = muted;
      this.syncAndRender();
      return muted;
    }
    handlePlayAgain() {
      this.audio.playSfx("transition");
      this.state.progress = structuredClone(DEFAULT_PROGRESS);
      this.persist();
      this.startScenario("kitchen");
    }
    syncAndRender() {
      this.atlasScene.setMode(
        this.state.mode,
        this.state.activeScenario,
        this.state.progress.completedScenarios
      );
      this.overlay.render(this.state);
      this.updateWindowState();
    }
    updateWindowState() {
      const screenMap = {
        title: "title",
        map: "playing",
        scenario: "playing",
        complete: "gameover"
      };
      const active = this.state.activeScenario ? SCENARIOS[this.state.activeScenario] : null;
      if (window.game) {
        window.game.state = {
          screen: screenMap[this.state.mode],
          view: this.state.mode,
          activeScenario: this.state.activeScenario,
          turnIndex: this.state.turnIndex,
          score: this.state.progress.totalScore,
          comfort: this.state.comfort,
          lives: 3,
          discoveredRulesCount: this.state.progress.discoveredRules.length,
          totalRulesCount: Object.keys(DIALECT_RULES).length,
          completedScenariosCount: this.state.progress.completedScenarios.length,
          tutorialStep: this.state.tutorialStep,
          player: {
            x: active ? Math.round(active.mapX * 1e3) : 500,
            y: active ? Math.round(active.mapY * 1e3) : 500,
            location: active ? active.id : "community_map"
          }
        };
      }
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: "title",
          view: "title",
          activeScenario: null,
          turnIndex: 0,
          score: 0,
          comfort: 45,
          lives: 3,
          discoveredRulesCount: 0,
          totalRulesCount: Object.keys(DIALECT_RULES).length,
          completedScenariosCount: 0,
          tutorialStep: 0,
          player: { x: 500, y: 500, location: "community_map" }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) {
            this.atlasScene.update(i * 16.67, 16.67);
          }
        },
        pause: () => {
          this.game.loop.sleep();
        },
        resume: () => {
          this.game.loop.wake();
        },
        openMap: () => this.handleOpenMap(),
        startScenario: (id) => this.startScenario(id)
      };
    }
  };
  async function bootstrap() {
    try {
      if (document.fonts && document.fonts.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 1500))
        ]);
      }
    } catch {
    }
    const savedRaw = await loadState(SAVE_KEY, null);
    const progress = sanitizeProgress(savedRaw);
    new CodeSwitchAtlasApp(progress);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWFZWVBhSi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvbGluZ3Vpc3RpY3MudHMiLCAiLi4vc3JjL3NjZW5lcy9BdGxhc1NjZW5lLnRzIiwgIi4uL3NyYy91aS9PdmVybGF5Q29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBBdGxhc0F1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBESUFMRUNUX1JVTEVTLCBHTE9TU0FSWV9URVJNUywgU0NFTkFSSU9TLCBTQ0VOQVJJT19PUkRFUiB9IGZyb20gJy4vZGF0YS9saW5ndWlzdGljcyc7XG5pbXBvcnQgeyBBdGxhc1NjZW5lLCBTY2VuZUJ1c0V2ZW50cyB9IGZyb20gJy4vc2NlbmVzL0F0bGFzU2NlbmUnO1xuaW1wb3J0IHsgT3ZlcmxheUNvbnRyb2xsZXIsIE92ZXJsYXlSZW5kZXJTdGF0ZSB9IGZyb20gJy4vdWkvT3ZlcmxheUNvbnRyb2xsZXInO1xuaW1wb3J0IHsgRGlhbG9ndWVDaG9pY2UsIFNhdmVkUHJvZ3Jlc3MsIFNjZW5hcmlvSWQsIFNjcmVlbk1vZGUgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnY29kZV9zd2l0Y2hfYXRsYXNfcHJvZ3Jlc3NfdjEnO1xuXG5jb25zdCBERUZBVUxUX1BST0dSRVNTOiBTYXZlZFByb2dyZXNzID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBkaXNjb3ZlcmVkUnVsZXM6IFtdLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICBjb21wbGV0ZWRTY2VuYXJpb3M6IFtdLFxuICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG4gIGNvbWZvcnRCeVNjZW5hcmlvOiB7XG4gICAga2l0Y2hlbjogNDUsXG4gICAgY291cnQ6IDQ1LFxuICAgIHRvd25oYWxsOiA0NVxuICB9LFxuICB0b3RhbFNjb3JlOiAwXG59O1xuXG5mdW5jdGlvbiBzYW5pdGl6ZVByb2dyZXNzKHJhdzogdW5rbm93bik6IFNhdmVkUHJvZ3Jlc3Mge1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0JykgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1BST0dSRVNTKTtcbiAgY29uc3QgciA9IHJhdyBhcyBQYXJ0aWFsPFNhdmVkUHJvZ3Jlc3M+O1xuICBjb25zdCB2YWxpZFJ1bGVJZHMgPSBuZXcgU2V0KE9iamVjdC5rZXlzKERJQUxFQ1RfUlVMRVMpKTtcbiAgY29uc3QgdmFsaWRDb25jZXB0SWRzID0gbmV3IFNldChPYmplY3Qua2V5cyhHTE9TU0FSWV9URVJNUykpO1xuICBjb25zdCB2YWxpZFNjZW5hcmlvcyA9IG5ldyBTZXQ8U2NlbmFyaW9JZD4oU0NFTkFSSU9fT1JERVIpO1xuXG4gIGNvbnN0IGNvbWZvcnQgPSByLmNvbWZvcnRCeVNjZW5hcmlvICYmIHR5cGVvZiByLmNvbWZvcnRCeVNjZW5hcmlvID09PSAnb2JqZWN0J1xuICAgID8gci5jb21mb3J0QnlTY2VuYXJpb1xuICAgIDogREVGQVVMVF9QUk9HUkVTUy5jb21mb3J0QnlTY2VuYXJpbztcblxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgZGlzY292ZXJlZFJ1bGVzOiBBcnJheS5pc0FycmF5KHIuZGlzY292ZXJlZFJ1bGVzKVxuICAgICAgPyByLmRpc2NvdmVyZWRSdWxlcy5maWx0ZXIoKGlkKTogaWQgaXMgc3RyaW5nID0+IHR5cGVvZiBpZCA9PT0gJ3N0cmluZycgJiYgdmFsaWRSdWxlSWRzLmhhcyhpZCkpXG4gICAgICA6IFtdLFxuICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyLnNlZW5Db25jZXB0cylcbiAgICAgID8gci5zZWVuQ29uY2VwdHMuZmlsdGVyKChpZCk6IGlkIGlzIHN0cmluZyA9PiB0eXBlb2YgaWQgPT09ICdzdHJpbmcnICYmIHZhbGlkQ29uY2VwdElkcy5oYXMoaWQpKVxuICAgICAgOiBbXSxcbiAgICBjb21wbGV0ZWRTY2VuYXJpb3M6IEFycmF5LmlzQXJyYXkoci5jb21wbGV0ZWRTY2VuYXJpb3MpXG4gICAgICA/IHIuY29tcGxldGVkU2NlbmFyaW9zLmZpbHRlcigoaWQpOiBpZCBpcyBTY2VuYXJpb0lkID0+IHZhbGlkU2NlbmFyaW9zLmhhcyhpZCBhcyBTY2VuYXJpb0lkKSlcbiAgICAgIDogW10sXG4gICAgdHV0b3JpYWxDb21wbGV0ZWQ6IEJvb2xlYW4oci50dXRvcmlhbENvbXBsZXRlZCksXG4gICAgY29tZm9ydEJ5U2NlbmFyaW86IHtcbiAgICAgIGtpdGNoZW46IE51bWJlci5pc0Zpbml0ZShjb21mb3J0LmtpdGNoZW4pID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBjb21mb3J0LmtpdGNoZW4pKSA6IDQ1LFxuICAgICAgY291cnQ6IE51bWJlci5pc0Zpbml0ZShjb21mb3J0LmNvdXJ0KSA/IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgY29tZm9ydC5jb3VydCkpIDogNDUsXG4gICAgICB0b3duaGFsbDogTnVtYmVyLmlzRmluaXRlKGNvbWZvcnQudG93bmhhbGwpID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBjb21mb3J0LnRvd25oYWxsKSkgOiA0NVxuICAgIH0sXG4gICAgdG90YWxTY29yZTogTnVtYmVyLmlzRmluaXRlKHIudG90YWxTY29yZSkgPyBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKHIudG90YWxTY29yZSBhcyBudW1iZXIpKSA6IDBcbiAgfTtcbn1cblxuY2xhc3MgQ29kZVN3aXRjaEF0bGFzQXBwIHtcbiAgcHJpdmF0ZSBidXMgPSBuZXcgRXZlbnRFbWl0dGVyPFNjZW5lQnVzRXZlbnRzPigpO1xuICBwcml2YXRlIGF1ZGlvID0gbmV3IEF0bGFzQXVkaW8oKTtcbiAgcHJpdmF0ZSBhdGxhc1NjZW5lOiBBdGxhc1NjZW5lO1xuICBwcml2YXRlIGdhbWU6IFBoYXNlci5HYW1lO1xuICBwcml2YXRlIG92ZXJsYXk6IE92ZXJsYXlDb250cm9sbGVyO1xuICBwcml2YXRlIHN0YXRlOiBPdmVybGF5UmVuZGVyU3RhdGU7XG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZT86ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IocHJvZ3Jlc3M6IFNhdmVkUHJvZ3Jlc3MpIHtcbiAgICB0aGlzLnN0YXRlID0ge1xuICAgICAgbW9kZTogJ3RpdGxlJyxcbiAgICAgIGFjdGl2ZVNjZW5hcmlvOiBudWxsLFxuICAgICAgdHVybkluZGV4OiAwLFxuICAgICAgY29tZm9ydDogNDUsXG4gICAgICBwcm9ncmVzcyxcbiAgICAgIHR1dG9yaWFsU3RlcDogMCxcbiAgICAgIGFjdGl2ZUZlZWRiYWNrOiBudWxsLFxuICAgICAgYWN0aXZlQ29uY2VwdFBvcHVwOiBudWxsLFxuICAgICAgYWN0aXZlUnVsZVBvcHVwOiBudWxsLFxuICAgICAgbm90ZWJvb2tPcGVuOiBmYWxzZSxcbiAgICAgIGdsb3NzYXJ5T3BlbjogZmFsc2UsXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgICBzY2VuZVJlYWR5OiBmYWxzZVxuICAgIH07XG5cbiAgICB0aGlzLmF0bGFzU2NlbmUgPSBuZXcgQXRsYXNTY2VuZSh0aGlzLmJ1cyk7XG5cbiAgICBjb25zdCBjb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jb250YWluZXInKTtcbiAgICBpZiAoIWNvbnRhaW5lcikgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNnYW1lLWNvbnRhaW5lcicpO1xuXG4gICAgdGhpcy5nYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgICAgcGFyZW50OiBjb250YWluZXIsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMxRTJENDAnLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUlxuICAgICAgfSxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJ1xuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5hdGxhc1NjZW5lXVxuICAgIH0pO1xuXG4gICAgLy8gR3VhcmQgYWdhaW5zdCBXZWJHTCBjb250ZXh0IGxvc3NcbiAgICB0aGlzLmdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1vdmVybGF5Jyk7XG4gICAgaWYgKCF1aVJvb3QpIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjdWktb3ZlcmxheScpO1xuXG4gICAgdGhpcy5vdmVybGF5ID0gbmV3IE92ZXJsYXlDb250cm9sbGVyKHVpUm9vdCwge1xuICAgICAgb25TdGFydEZpZWxkd29yazogKCkgPT4gdGhpcy5oYW5kbGVTdGFydEZpZWxkd29yaygpLFxuICAgICAgb25FeHBsb3JlTWFwOiAoKSA9PiB0aGlzLmhhbmRsZU9wZW5NYXAoKSxcbiAgICAgIG9uU2VsZWN0U2NlbmFyaW86IChpZCkgPT4gdGhpcy5zdGFydFNjZW5hcmlvKGlkKSxcbiAgICAgIG9uT3Blbk1hcDogKCkgPT4gdGhpcy5oYW5kbGVPcGVuTWFwKCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHRoaXMuaGFuZGxlVG9nZ2xlTXV0ZSgpLFxuICAgICAgb25DaG9vc2VSZXNwb25zZTogKGNob2ljZSkgPT4gdGhpcy5oYW5kbGVDaG9vc2VSZXNwb25zZShjaG9pY2UpLFxuICAgICAgb25BZHZhbmNlVHVybjogKCkgPT4gdGhpcy5oYW5kbGVBZHZhbmNlVHVybigpLFxuICAgICAgb25Db2xsZWN0UnVsZTogKHJ1bGVJZCkgPT4gdGhpcy5oYW5kbGVDb2xsZWN0UnVsZShydWxlSWQpLFxuICAgICAgb25GaW5pc2hUdXRvcmlhbDogKCkgPT4gdGhpcy5oYW5kbGVGaW5pc2hUdXRvcmlhbCgpLFxuICAgICAgb25EaXNtaXNzQ29uY2VwdDogKGNvbmNlcHRJZCkgPT4gdGhpcy5oYW5kbGVEaXNtaXNzQ29uY2VwdChjb25jZXB0SWQpLFxuICAgICAgb25QbGF5QWdhaW46ICgpID0+IHRoaXMuaGFuZGxlUGxheUFnYWluKCksXG4gICAgICBvblNmeDogKG5hbWUpID0+IHRoaXMuYXVkaW8ucGxheVNmeChuYW1lKVxuICAgIH0pO1xuXG4gICAgdGhpcy5idXMub24oJ3NjZW5lOnJlYWR5JywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGF0ZS5zY2VuZVJlYWR5ID0gdHJ1ZTtcbiAgICAgIHRoaXMuc3luY0FuZFJlbmRlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idXMub24oJ21hcDpzZWxlY3QnLCAoc2NlbmFyaW9JZCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRPbkdlc3R1cmUoKTtcbiAgICAgIHRoaXMuc3RhcnRTY2VuYXJpbyhzY2VuYXJpb0lkKTtcbiAgICB9KTtcblxuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiAoeyBbU0FWRV9LRVldOiB0aGlzLnN0YXRlLnByb2dyZXNzIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9XG4gICAgKTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdiZWZvcmV1bmxvYWQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmU/LigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuc3luY0FuZFJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0KCk6IHZvaWQge1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnN0YXRlLnByb2dyZXNzKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlU3RhcnRGaWVsZHdvcmsoKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRPbkdlc3R1cmUoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RyYW5zaXRpb24nKTtcbiAgICAvLyBPbmJvYXJkaW5nIHN0YXJ0cyByaWdodCBhdCBGYW1pbHkgRGlubmVyIVxuICAgIHRoaXMuc3RhcnRTY2VuYXJpbygna2l0Y2hlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVPcGVuTWFwKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0T25HZXN0dXJlKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0cmFuc2l0aW9uJyk7XG4gICAgdGhpcy5zdGF0ZSA9IHtcbiAgICAgIC4uLnRoaXMuc3RhdGUsXG4gICAgICBtb2RlOiAnbWFwJyxcbiAgICAgIGFjdGl2ZVNjZW5hcmlvOiBudWxsLFxuICAgICAgYWN0aXZlRmVlZGJhY2s6IG51bGwsXG4gICAgICBhY3RpdmVDb25jZXB0UG9wdXA6IG51bGwsXG4gICAgICBhY3RpdmVSdWxlUG9wdXA6IG51bGwsXG4gICAgICBub3RlYm9va09wZW46IGZhbHNlLFxuICAgICAgZ2xvc3NhcnlPcGVuOiBmYWxzZSxcbiAgICAgIHR1dG9yaWFsU3RlcDogMFxuICAgIH07XG4gICAgdGhpcy5zeW5jQW5kUmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTY2VuYXJpbyhpZDogU2NlbmFyaW9JZCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0T25HZXN0dXJlKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0cmFuc2l0aW9uJyk7XG5cbiAgICBjb25zdCBpc0tpdGNoZW5UdXRvcmlhbCA9IGlkID09PSAna2l0Y2hlbicgJiYgIXRoaXMuc3RhdGUucHJvZ3Jlc3MudHV0b3JpYWxDb21wbGV0ZWQ7XG4gICAgY29uc3Qgc2NlbmFyaW8gPSBTQ0VOQVJJT1NbaWRdO1xuICAgIGNvbnN0IGZpcnN0VHVybiA9IHNjZW5hcmlvLnR1cm5zWzBdO1xuICAgIGNvbnN0IGNvbmNlcHRUb0ludHJvID1cbiAgICAgICFpc0tpdGNoZW5UdXRvcmlhbCAmJlxuICAgICAgZmlyc3RUdXJuPy5pbnRyb2R1Y2VDb25jZXB0SWQgJiZcbiAgICAgICF0aGlzLnN0YXRlLnByb2dyZXNzLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhmaXJzdFR1cm4uaW50cm9kdWNlQ29uY2VwdElkKVxuICAgICAgICA/IEdMT1NTQVJZX1RFUk1TW2ZpcnN0VHVybi5pbnRyb2R1Y2VDb25jZXB0SWRdID8/IG51bGxcbiAgICAgICAgOiBudWxsO1xuXG4gICAgdGhpcy5zdGF0ZSA9IHtcbiAgICAgIC4uLnRoaXMuc3RhdGUsXG4gICAgICBtb2RlOiAnc2NlbmFyaW8nLFxuICAgICAgYWN0aXZlU2NlbmFyaW86IGlkLFxuICAgICAgdHVybkluZGV4OiAwLFxuICAgICAgY29tZm9ydDogTWF0aC5tYXgoNDUsIHRoaXMuc3RhdGUucHJvZ3Jlc3MuY29tZm9ydEJ5U2NlbmFyaW9baWRdIHx8IDQ1KSxcbiAgICAgIHR1dG9yaWFsU3RlcDogaXNLaXRjaGVuVHV0b3JpYWwgPyAxIDogMCxcbiAgICAgIGFjdGl2ZUZlZWRiYWNrOiBudWxsLFxuICAgICAgYWN0aXZlQ29uY2VwdFBvcHVwOiBjb25jZXB0VG9JbnRybyxcbiAgICAgIGFjdGl2ZVJ1bGVQb3B1cDogbnVsbCxcbiAgICAgIG5vdGVib29rT3BlbjogZmFsc2UsXG4gICAgICBnbG9zc2FyeU9wZW46IGZhbHNlXG4gICAgfTtcblxuICAgIHRoaXMuc3luY0FuZFJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVGaW5pc2hUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnByb2dyZXNzLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9IDA7XG5cbiAgICAvLyBTaG93IGZpcnN0IGNvbmNlcHQgcG9wLXVwIGlmIG5vdCBzZWVuIHlldFxuICAgIGNvbnN0IHNjZW5hcmlvID0gdGhpcy5zdGF0ZS5hY3RpdmVTY2VuYXJpbyA/IFNDRU5BUklPU1t0aGlzLnN0YXRlLmFjdGl2ZVNjZW5hcmlvXSA6IG51bGw7XG4gICAgY29uc3QgdHVybiA9IHNjZW5hcmlvPy50dXJuc1t0aGlzLnN0YXRlLnR1cm5JbmRleF07XG4gICAgaWYgKFxuICAgICAgdHVybj8uaW50cm9kdWNlQ29uY2VwdElkICYmXG4gICAgICAhdGhpcy5zdGF0ZS5wcm9ncmVzcy5zZWVuQ29uY2VwdHMuaW5jbHVkZXModHVybi5pbnRyb2R1Y2VDb25jZXB0SWQpXG4gICAgKSB7XG4gICAgICB0aGlzLnN0YXRlLmFjdGl2ZUNvbmNlcHRQb3B1cCA9IEdMT1NTQVJZX1RFUk1TW3R1cm4uaW50cm9kdWNlQ29uY2VwdElkXSA/PyBudWxsO1xuICAgIH1cblxuICAgIHRoaXMucGVyc2lzdCgpO1xuICAgIHRoaXMuc3luY0FuZFJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVEaXNtaXNzQ29uY2VwdChjb25jZXB0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncG9wJyk7XG4gICAgaWYgKCF0aGlzLnN0YXRlLnByb2dyZXNzLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhjb25jZXB0SWQpKSB7XG4gICAgICB0aGlzLnN0YXRlLnByb2dyZXNzLnNlZW5Db25jZXB0cy5wdXNoKGNvbmNlcHRJZCk7XG4gICAgICB0aGlzLnBlcnNpc3QoKTtcbiAgICB9XG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVDb25jZXB0UG9wdXAgPSBudWxsO1xuICAgIHRoaXMuc3luY0FuZFJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDb2xsZWN0UnVsZShydWxlSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHJ1bGUgPSBESUFMRUNUX1JVTEVTW3J1bGVJZF07XG4gICAgaWYgKCFydWxlKSByZXR1cm47XG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRPbkdlc3R1cmUoKTtcblxuICAgIGNvbnN0IGlzTmV3ID0gIXRoaXMuc3RhdGUucHJvZ3Jlc3MuZGlzY292ZXJlZFJ1bGVzLmluY2x1ZGVzKHJ1bGVJZCk7XG4gICAgaWYgKGlzTmV3KSB7XG4gICAgICB0aGlzLnN0YXRlLnByb2dyZXNzLmRpc2NvdmVyZWRSdWxlcy5wdXNoKHJ1bGVJZCk7XG4gICAgICB0aGlzLnN0YXRlLnByb2dyZXNzLnRvdGFsU2NvcmUgKz0gMTAwO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdub3RlYm9vaycpO1xuICAgICAgdGhpcy5hdGxhc1NjZW5lLnRyaWdnZXJCdXJzdCgnZ29sZCcpO1xuICAgICAgdGhpcy5wZXJzaXN0KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncG9wJyk7XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVSdWxlUG9wdXAgPSBydWxlO1xuICAgIHRoaXMuc3luY0FuZFJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDaG9vc2VSZXNwb25zZShjaG9pY2U6IERpYWxvZ3VlQ2hvaWNlKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLmluaXRPbkdlc3R1cmUoKTtcbiAgICBpZiAoIXRoaXMuc3RhdGUuYWN0aXZlU2NlbmFyaW8pIHJldHVybjtcblxuICAgIGNvbnN0IG5leHRDb21mb3J0ID0gTWF0aC5tYXgoMjAsIE1hdGgubWluKDEwMCwgdGhpcy5zdGF0ZS5jb21mb3J0ICsgY2hvaWNlLmNvbWZvcnREZWx0YSkpO1xuICAgIHRoaXMuc3RhdGUuY29tZm9ydCA9IG5leHRDb21mb3J0O1xuICAgIHRoaXMuc3RhdGUucHJvZ3Jlc3MuY29tZm9ydEJ5U2NlbmFyaW9bdGhpcy5zdGF0ZS5hY3RpdmVTY2VuYXJpb10gPSBuZXh0Q29tZm9ydDtcblxuICAgIGlmIChjaG9pY2UuaXNNYXRjaCkge1xuICAgICAgdGhpcy5zdGF0ZS5wcm9ncmVzcy50b3RhbFNjb3JlICs9IDE1MDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY29tZm9ydCcpO1xuICAgICAgdGhpcy5hdGxhc1NjZW5lLnRyaWdnZXJCdXJzdChjaG9pY2UuYnVyc3RDb2xvciA/PyAnd2FybScpO1xuICAgICAgdGhpcy5zdGF0ZS5hY3RpdmVGZWVkYmFjayA9IHsgY2hvaWNlLCBjYW5BZHZhbmNlOiB0cnVlIH07XG4gICAgICB0aGlzLnBlcnNpc3QoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdoaW50Jyk7XG4gICAgICB0aGlzLnN0YXRlLmFjdGl2ZUZlZWRiYWNrID0geyBjaG9pY2UsIGNhbkFkdmFuY2U6IGZhbHNlIH07XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jQW5kUmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUFkdmFuY2VUdXJuKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdGF0ZS5hY3RpdmVTY2VuYXJpbykgcmV0dXJuO1xuICAgIGNvbnN0IHNjZW5hcmlvID0gU0NFTkFSSU9TW3RoaXMuc3RhdGUuYWN0aXZlU2NlbmFyaW9dO1xuICAgIGNvbnN0IG5leHRJZHggPSB0aGlzLnN0YXRlLnR1cm5JbmRleCArIDE7XG5cbiAgICBpZiAobmV4dElkeCA8IHNjZW5hcmlvLnR1cm5zLmxlbmd0aCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwb3AnKTtcbiAgICAgIGNvbnN0IG5leHRUdXJuID0gc2NlbmFyaW8udHVybnNbbmV4dElkeF07XG4gICAgICBjb25zdCBjb25jZXB0VG9JbnRybyA9XG4gICAgICAgIG5leHRUdXJuLmludHJvZHVjZUNvbmNlcHRJZCAmJlxuICAgICAgICAhdGhpcy5zdGF0ZS5wcm9ncmVzcy5zZWVuQ29uY2VwdHMuaW5jbHVkZXMobmV4dFR1cm4uaW50cm9kdWNlQ29uY2VwdElkKVxuICAgICAgICAgID8gR0xPU1NBUllfVEVSTVNbbmV4dFR1cm4uaW50cm9kdWNlQ29uY2VwdElkXSA/PyBudWxsXG4gICAgICAgICAgOiBudWxsO1xuXG4gICAgICB0aGlzLnN0YXRlID0ge1xuICAgICAgICAuLi50aGlzLnN0YXRlLFxuICAgICAgICB0dXJuSW5kZXg6IG5leHRJZHgsXG4gICAgICAgIGFjdGl2ZUZlZWRiYWNrOiBudWxsLFxuICAgICAgICBhY3RpdmVDb25jZXB0UG9wdXA6IGNvbmNlcHRUb0ludHJvXG4gICAgICB9O1xuICAgICAgdGhpcy5zeW5jQW5kUmVuZGVyKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gU2NlbmFyaW8gY29tcGxldGVkIVxuICAgIGlmICghdGhpcy5zdGF0ZS5wcm9ncmVzcy5jb21wbGV0ZWRTY2VuYXJpb3MuaW5jbHVkZXMoc2NlbmFyaW8uaWQpKSB7XG4gICAgICB0aGlzLnN0YXRlLnByb2dyZXNzLmNvbXBsZXRlZFNjZW5hcmlvcy5wdXNoKHNjZW5hcmlvLmlkKTtcbiAgICAgIHRoaXMuc3RhdGUucHJvZ3Jlc3MudG90YWxTY29yZSArPSAyMDA7XG4gICAgfVxuICAgIHRoaXMucGVyc2lzdCgpO1xuXG4gICAgY29uc3QgYWxsRG9uZSA9IFNDRU5BUklPX09SREVSLmV2ZXJ5KChpZCkgPT5cbiAgICAgIHRoaXMuc3RhdGUucHJvZ3Jlc3MuY29tcGxldGVkU2NlbmFyaW9zLmluY2x1ZGVzKGlkKVxuICAgICk7XG5cbiAgICBpZiAoYWxsRG9uZSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdmYW5mYXJlJyk7XG4gICAgICB0aGlzLmF0bGFzU2NlbmUudHJpZ2dlckJ1cnN0KCdnb2xkJyk7XG4gICAgICB0aGlzLnN0YXRlID0ge1xuICAgICAgICAuLi50aGlzLnN0YXRlLFxuICAgICAgICBtb2RlOiAnY29tcGxldGUnLFxuICAgICAgICBhY3RpdmVTY2VuYXJpbzogbnVsbCxcbiAgICAgICAgYWN0aXZlRmVlZGJhY2s6IG51bGxcbiAgICAgIH07XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZmFuZmFyZScpO1xuICAgICAgdGhpcy5hdGxhc1NjZW5lLnRyaWdnZXJCdXJzdCgnc2FnZScpO1xuICAgICAgdGhpcy5zdGF0ZSA9IHtcbiAgICAgICAgLi4udGhpcy5zdGF0ZSxcbiAgICAgICAgbW9kZTogJ21hcCcsXG4gICAgICAgIGFjdGl2ZVNjZW5hcmlvOiBudWxsLFxuICAgICAgICBhY3RpdmVGZWVkYmFjazogbnVsbFxuICAgICAgfTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNBbmRSZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdE9uR2VzdHVyZSgpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy5zdGF0ZS5tdXRlZCA9IG11dGVkO1xuICAgIHRoaXMuc3luY0FuZFJlbmRlcigpO1xuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUGxheUFnYWluKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndHJhbnNpdGlvbicpO1xuICAgIHRoaXMuc3RhdGUucHJvZ3Jlc3MgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9QUk9HUkVTUyk7XG4gICAgdGhpcy5wZXJzaXN0KCk7XG4gICAgdGhpcy5zdGFydFNjZW5hcmlvKCdraXRjaGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNBbmRSZW5kZXIoKTogdm9pZCB7XG4gICAgdGhpcy5hdGxhc1NjZW5lLnNldE1vZGUoXG4gICAgICB0aGlzLnN0YXRlLm1vZGUsXG4gICAgICB0aGlzLnN0YXRlLmFjdGl2ZVNjZW5hcmlvLFxuICAgICAgdGhpcy5zdGF0ZS5wcm9ncmVzcy5jb21wbGV0ZWRTY2VuYXJpb3NcbiAgICApO1xuICAgIHRoaXMub3ZlcmxheS5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gICAgdGhpcy51cGRhdGVXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVXaW5kb3dTdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzY3JlZW5NYXA6IFJlY29yZDxTY3JlZW5Nb2RlLCAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJz4gPSB7XG4gICAgICB0aXRsZTogJ3RpdGxlJyxcbiAgICAgIG1hcDogJ3BsYXlpbmcnLFxuICAgICAgc2NlbmFyaW86ICdwbGF5aW5nJyxcbiAgICAgIGNvbXBsZXRlOiAnZ2FtZW92ZXInXG4gICAgfTtcblxuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuc3RhdGUuYWN0aXZlU2NlbmFyaW8gPyBTQ0VOQVJJT1NbdGhpcy5zdGF0ZS5hY3RpdmVTY2VuYXJpb10gOiBudWxsO1xuXG4gICAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHtcbiAgICAgICAgc2NyZWVuOiBzY3JlZW5NYXBbdGhpcy5zdGF0ZS5tb2RlXSxcbiAgICAgICAgdmlldzogdGhpcy5zdGF0ZS5tb2RlLFxuICAgICAgICBhY3RpdmVTY2VuYXJpbzogdGhpcy5zdGF0ZS5hY3RpdmVTY2VuYXJpbyxcbiAgICAgICAgdHVybkluZGV4OiB0aGlzLnN0YXRlLnR1cm5JbmRleCxcbiAgICAgICAgc2NvcmU6IHRoaXMuc3RhdGUucHJvZ3Jlc3MudG90YWxTY29yZSxcbiAgICAgICAgY29tZm9ydDogdGhpcy5zdGF0ZS5jb21mb3J0LFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgZGlzY292ZXJlZFJ1bGVzQ291bnQ6IHRoaXMuc3RhdGUucHJvZ3Jlc3MuZGlzY292ZXJlZFJ1bGVzLmxlbmd0aCxcbiAgICAgICAgdG90YWxSdWxlc0NvdW50OiBPYmplY3Qua2V5cyhESUFMRUNUX1JVTEVTKS5sZW5ndGgsXG4gICAgICAgIGNvbXBsZXRlZFNjZW5hcmlvc0NvdW50OiB0aGlzLnN0YXRlLnByb2dyZXNzLmNvbXBsZXRlZFNjZW5hcmlvcy5sZW5ndGgsXG4gICAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAsXG4gICAgICAgIHBsYXllcjoge1xuICAgICAgICAgIHg6IGFjdGl2ZSA/IE1hdGgucm91bmQoYWN0aXZlLm1hcFggKiAxMDAwKSA6IDUwMCxcbiAgICAgICAgICB5OiBhY3RpdmUgPyBNYXRoLnJvdW5kKGFjdGl2ZS5tYXBZICogMTAwMCkgOiA1MDAsXG4gICAgICAgICAgbG9jYXRpb246IGFjdGl2ZSA/IGFjdGl2ZS5pZCA6ICdjb21tdW5pdHlfbWFwJ1xuICAgICAgICB9XG4gICAgICB9O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICAgIHZpZXc6ICd0aXRsZScsXG4gICAgICAgIGFjdGl2ZVNjZW5hcmlvOiBudWxsLFxuICAgICAgICB0dXJuSW5kZXg6IDAsXG4gICAgICAgIHNjb3JlOiAwLFxuICAgICAgICBjb21mb3J0OiA0NSxcbiAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgIGRpc2NvdmVyZWRSdWxlc0NvdW50OiAwLFxuICAgICAgICB0b3RhbFJ1bGVzQ291bnQ6IE9iamVjdC5rZXlzKERJQUxFQ1RfUlVMRVMpLmxlbmd0aCxcbiAgICAgICAgY29tcGxldGVkU2NlbmFyaW9zQ291bnQ6IDAsXG4gICAgICAgIHR1dG9yaWFsU3RlcDogMCxcbiAgICAgICAgcGxheWVyOiB7IHg6IDUwMCwgeTogNTAwLCBsb2NhdGlvbjogJ2NvbW11bml0eV9tYXAnIH1cbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLmF0bGFzU2NlbmUudXBkYXRlKGkgKiAxNi42NywgMTYuNjcpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5nYW1lLmxvb3Auc2xlZXAoKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5nYW1lLmxvb3Aud2FrZSgpO1xuICAgICAgfSxcbiAgICAgIG9wZW5NYXA6ICgpID0+IHRoaXMuaGFuZGxlT3Blbk1hcCgpLFxuICAgICAgc3RhcnRTY2VuYXJpbzogKGlkOiBTY2VuYXJpb0lkKSA9PiB0aGlzLnN0YXJ0U2NlbmFyaW8oaWQpXG4gICAgfTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgICAgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHNldFRpbWVvdXQocmVzb2x2ZSwgMTUwMCkpXG4gICAgICBdKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIFByb2NlZWQgY2xlYW5seSBpZiBmb250cyBBUEkgaXMgdW5hdmFpbGFibGVcbiAgfVxuXG4gIGNvbnN0IHNhdmVkUmF3ID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3MgfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gIGNvbnN0IHByb2dyZXNzID0gc2FuaXRpemVQcm9ncmVzcyhzYXZlZFJhdyk7XG4gIG5ldyBDb2RlU3dpdGNoQXRsYXNBcHAocHJvZ3Jlc3MpO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4TmFtZSA9ICdwb3AnIHwgJ2NvbWZvcnQnIHwgJ2hpbnQnIHwgJ25vdGVib29rJyB8ICd0cmFuc2l0aW9uJyB8ICdmYW5mYXJlJztcblxuY29uc3QgQVVESU9fVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ21fYXRsYXM6ICdhc3NldHMvYXVkaW8vYmdtX2F0bGFzLm1wMycsXG4gIHBvcDogJ2Fzc2V0cy9hdWRpby9zZnhfcG9wLndhdicsXG4gIGNvbWZvcnQ6ICdhc3NldHMvYXVkaW8vc2Z4X2NvbWZvcnQud2F2JyxcbiAgaGludDogJ2Fzc2V0cy9hdWRpby9zZnhfaGludC53YXYnLFxuICBub3RlYm9vazogJ2Fzc2V0cy9hdWRpby9zZnhfbm90ZWJvb2sud2F2JyxcbiAgdHJhbnNpdGlvbjogJ2Fzc2V0cy9hdWRpby9zZnhfdHJhbnNpdGlvbi53YXYnLFxuICBmYW5mYXJlOiAnYXNzZXRzL2F1ZGlvL3NmeF9mYW5mYXJlLndhdidcbn07XG5cbmV4cG9ydCBjbGFzcyBBdGxhc0F1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRpbmdQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdHJhY2tzUmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjb2RlX3N3aXRjaF9hdGxhc19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1XG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0T25HZXN0dXJlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkge1xuICAgICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZSBicm93c2VyIGF1dG9wbGF5IHJlc3RyaWN0aW9ucyBkdXJpbmcgaGVhZGxlc3MgcnVuc1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoIXRoaXMubG9hZGluZ1Byb21pc2UpIHtcbiAgICAgIHRoaXMubG9hZGluZ1Byb21pc2UgPSB0aGlzLmF1ZGlvXG4gICAgICAgIC5sb2FkKEFVRElPX1RSQUNLUylcbiAgICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICAgIHRoaXMudHJhY2tzUmVhZHkgPSB0cnVlO1xuICAgICAgICB9KVxuICAgICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAgIC8vIENvbnRpbnVlIGdyYWNlZnVsbHkgaWYgYW4gYXVkaW8gZmlsZSBmYWlscyB0byBkZWNvZGVcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIGF3YWl0IHRoaXMubG9hZGluZ1Byb21pc2U7XG4gICAgaWYgKHRoaXMudHJhY2tzUmVhZHkgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRyeSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtX2F0bGFzJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIFNhZmUgZmFsbGJhY2tcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwbGF5U2Z4KG5hbWU6IFNmeE5hbWUpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQgfHwgIXRoaXMudHJhY2tzUmVhZHkpIHtcbiAgICAgIHZvaWQgdGhpcy5pbml0T25HZXN0dXJlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRyeSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngobmFtZSwgeyB2b2x1bWU6IDAuNzUsIGppdHRlcjogMC4wNCB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNhZmUgZmFsbGJhY2tcbiAgICB9XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHRNdXRlZCA9ICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmF1ZGlvLnNldE11dGVkKG5leHRNdXRlZCk7XG4gICAgcmV0dXJuIG5leHRNdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IERpYWxlY3RSdWxlLCBHbG9zc2FyeVRlcm0sIFNjZW5hcmlvRGF0YSwgU2NlbmFyaW9JZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX1RFUk1TOiBSZWNvcmQ8c3RyaW5nLCBHbG9zc2FyeVRlcm0+ID0ge1xuICBjb2RlX3N3aXRjaGluZzoge1xuICAgIGlkOiAnY29kZV9zd2l0Y2hpbmcnLFxuICAgIHRlcm06ICdDb2RlLVN3aXRjaGluZycsXG4gICAgc2hvcnRUYWc6ICdDb3JlIFNraWxsJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnU2hpZnRpbmcgc21vb3RobHkgYmV0d2VlbiBkaWZmZXJlbnQgd2F5cyBvZiBzcGVha2luZ1x1MjAxNGxpa2UgZGlhbGVjdHMsIHNsYW5nLCBvciBmb3JtYWwgbGFuZ3VhZ2VcdTIwMTRkZXBlbmRpbmcgb24gd2hvIHlvdSBhcmUgd2l0aCBhbmQgd2hlcmUgeW91IGFyZS4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdTYXlpbmcgXCJZXFwnYWxsIHJlYWR5IHRvIGVhdD9cIiBhdCBHcmFuZG1hXFwncyB0YWJsZSwgdGhlbiBzYXlpbmcgXCJHb29kIGV2ZW5pbmcsIGV2ZXJ5b25lLCB0aGFuayB5b3UgZm9yIGpvaW5pbmcgdXNcIiBhdCBhIHNjaG9vbCBwcmVzZW50YXRpb24uJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnQWxtb3N0IGV2ZXJ5b25lIGNvZGUtc3dpdGNoZXMgZXZlcnkgZGF5ISBJdCBpcyBhIHN1cGVycG93ZXIgb2Ygc29jaWFsIGF3YXJlbmVzcywgbm90IGEgc2lnbiB0aGF0IG9uZSB3YXkgb2Ygc3BlYWtpbmcgaXMgYmV0dGVyIHRoYW4gYW5vdGhlci4nXG4gIH0sXG4gIHJlZ2lzdGVyOiB7XG4gICAgaWQ6ICdyZWdpc3RlcicsXG4gICAgdGVybTogJ1NvY2lhbCBSZWdpc3RlcicsXG4gICAgc2hvcnRUYWc6ICdUb25lICYgU2V0dGluZycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1RoZSBsZXZlbCBvZiBmb3JtYWxpdHkgYW5kIHN0eWxlIHlvdSBjaG9vc2UgZm9yIGEgc3BlY2lmaWMgc2l0dWF0aW9uXHUyMDE0c3VjaCBhcyBGYW1pbHkgV2FybXRoLCBQZWVyIEJhbnRlciwgb3IgRm9ybWFsIFByZXNlbnRhdGlvbi4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdZb3Ugd291bGRuXFwndCB3ZWFyIGEgdHV4ZWRvIHRvIHBsYXkgcGlja3VwIGJhc2tldGJhbGwsIGFuZCB5b3Ugd291bGRuXFwndCBzcGVhayBsaWtlIGEgdGV4dGJvb2sgd2hpbGUgc2hhcmluZyBjb3JuYnJlYWQgd2l0aCBHcmFuZG1hIScsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ1JlYWRpbmcgdGhlIHJvb20gaGVscHMgeW91IHBpY2sgYSByZWdpc3RlciB0aGF0IG1ha2VzIHlvdXIgYXVkaWVuY2UgZmVlbCBjb21mb3J0YWJsZSBhbmQgcmVzcGVjdGVkLidcbiAgfSxcbiAgcnVsZV9nb3Zlcm5lZDoge1xuICAgIGlkOiAncnVsZV9nb3Zlcm5lZCcsXG4gICAgdGVybTogJ1J1bGUtR292ZXJuZWQgR3JhbW1hcicsXG4gICAgc2hvcnRUYWc6ICdMaW5ndWlzdGljIFRydXRoJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnRXZlcnkgZGlhbGVjdCBmb2xsb3dzIGNvbnNpc3RlbnQsIHByZWRpY3RhYmxlIGdyYW1tYXIgcnVsZXNcdTIwMTRldmVuIHdoZW4gdGhvc2UgcnVsZXMgYXJlIGRpZmZlcmVudCBmcm9tIFwiU3RhbmRhcmRcIiB0ZXh0Ym9vayBFbmdsaXNoLicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ0luIEFmcmljYW4gQW1lcmljYW4gVmVybmFjdWxhciBFbmdsaXNoIChBQVZFKSwgXCJTaGUgYmUgd29ya2luZ1wiIG1lYW5zIHNoZSB3b3JrcyByZWd1bGFybHksIHdoaWxlIFwiU2hlIHdvcmtpbmdcIiBtZWFucyByaWdodCBub3cuIE1peGluZyB0aG9zZSB1cCBhY3R1YWxseSBicmVha3MgdGhlIGRpYWxlY3RcXCdzIGdyYW1tYXIhJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnTGluZ3Vpc3RzIHNheSBubyBkaWFsZWN0IGlzIFwiYnJva2VuXCIgb3IgXCJzbG9wcHkuXCIgRXZlcnkgcmVnaW9uYWwgdmFyaWV0eSBoYXMgaXRzIG93biBzbWFydCwgb3JnYW5pemVkIHN5c3RlbS4nXG4gIH0sXG4gIGhhYml0dWFsX2FzcGVjdDoge1xuICAgIGlkOiAnaGFiaXR1YWxfYXNwZWN0JyxcbiAgICB0ZXJtOiAnSGFiaXR1YWwgQXNwZWN0JyxcbiAgICBzaG9ydFRhZzogJ0dyYW1tYXIgRmVhdHVyZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0Egc3BlY2lhbCB2ZXJiIGZvcm0gdGhhdCBzaG93cyBhbiBhY3Rpb24gaGFwcGVucyByZWd1bGFybHkgb3ZlciB0aW1lLCByYXRoZXIgdGhhbiBqdXN0IG9uY2UgcmlnaHQgbm93LicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ1wiR3JhbmRtYSBiZSBiYWtpbmcgcGllcyBldmVyeSBTdW5kYXlcIiB0ZWxscyB5b3UgaXQgaXMgYSB3ZWVrbHkgdHJhZGl0aW9uXHUyMDE0c29tZXRoaW5nIFN0YW5kYXJkIEVuZ2xpc2ggbmVlZHMgZXh0cmEgd29yZHMgbGlrZSBcInVzdWFsbHlcIiB0byBzYXkhJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnTWFueSBsYW5ndWFnZXMgYXJvdW5kIHRoZSB3b3JsZCAobGlrZSBJcmlzaCBFbmdsaXNoIGFuZCBBQVZFKSBoYXZlIGEgYnVpbHQtaW4gaGFiaXR1YWwgYXNwZWN0LidcbiAgfSxcbiAgcHJlc3RpZ2VfZGlhbGVjdDoge1xuICAgIGlkOiAncHJlc3RpZ2VfZGlhbGVjdCcsXG4gICAgdGVybTogJ1ByZXN0aWdlIERpYWxlY3QnLFxuICAgIHNob3J0VGFnOiAnSGlzdG9yeSAmIFNvY2lldHknLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgZGlhbGVjdCB0aGF0IGhhcHBlbnMgdG8gYmUgdXNlZCBpbiB0ZXh0Ym9va3MsIG5ld3Nyb29tcywgYW5kIGNvdXJ0cyBiZWNhdXNlIG9mIGhpc3RvcnkgYW5kIHNvY2lhbCBwb3dlclx1MjAxNE5PVCBiZWNhdXNlIGl0cyBncmFtbWFyIGlzIG1vcmUgbG9naWNhbC4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdIdW5kcmVkcyBvZiB5ZWFycyBhZ28sIExvbmRvblxcJ3MgcmVnaW9uYWwgZGlhbGVjdCBiZWNhbWUgXCJTdGFuZGFyZFwiIEVuZ2xpc2ggc2ltcGx5IGJlY2F1c2UgcHJpbnRpbmcgcHJlc3NlcyBhbmQgbGF3bWFrZXJzIHdlcmUgY2VudGVyZWQgdGhlcmUuJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnUHJlc3RpZ2UgaXMgc29jaWFsLCBub3QgbGluZ3Vpc3RpYyEgS25vd2luZyB0aGUgcHJlc3RpZ2UgcmVnaXN0ZXIgb3BlbnMgZG9vcnMsIHdoaWxlIGhvbm9yaW5nIGhvbWUgZGlhbGVjdHMga2VlcHMgY29tbXVuaXRpZXMgc3Ryb25nLidcbiAgfSxcbiAgYXV0aGVudGljX3ZvaWNlOiB7XG4gICAgaWQ6ICdhdXRoZW50aWNfdm9pY2UnLFxuICAgIHRlcm06ICdBdXRoZW50aWMgVm9pY2UnLFxuICAgIHNob3J0VGFnOiAnSWRlbnRpdHkgJiBQcmlkZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1N0YXlpbmcgcHJvdWQgb2YgeW91ciBjb21tdW5pdHksIHN0b3JpZXMsIGFuZCBwZXJzcGVjdGl2ZSBldmVuIHdoZW4geW91IHN3aXRjaCBpbnRvIGEgZm9ybWFsIHJlZ2lzdGVyLicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ0luIGEgVG93biBIYWxsIHNwZWVjaCwgeW91IGNhbiB1c2UgY2xlYXIgZm9ybWFsIHN0cnVjdHVyZSB3aGlsZSB3YXJtbHkgcXVvdGluZyB5b3VyIGZhbWlseVxcJ3MgdHJhZGl0aW9ucyBhbmQgZGVmZW5kaW5nIGhvbWUgZGlhbGVjdHMuJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnQWdpbGUgY29kZS1zd2l0Y2hpbmcgbWVhbnMgYWRkaW5nIG5ldyB0b29scyB0byB5b3VyIHZvaWNlXHUyMDE0bmV2ZXIgZXJhc2luZyB3aGVyZSB5b3UgY29tZSBmcm9tLidcbiAgfVxufTtcblxuZXhwb3J0IGNvbnN0IERJQUxFQ1RfUlVMRVM6IFJlY29yZDxzdHJpbmcsIERpYWxlY3RSdWxlPiA9IHtcbiAgaGFiaXR1YWxfYmU6IHtcbiAgICBpZDogJ2hhYml0dWFsX2JlJyxcbiAgICB0aXRsZTogJ0hhYml0dWFsIFwiQmVcIicsXG4gICAgdmFyaWV0eTogJ0FmcmljYW4gQW1lcmljYW4gVmVybmFjdWxhciBFbmdsaXNoIChBQVZFKScsXG4gICAgc2NlbmFyaW9JZDogJ2tpdGNoZW4nLFxuICAgIGhpZ2hsaWdodFBocmFzZTogJ2JlIGJha2luZycsXG4gICAgZXhhbXBsZVF1b3RlOiAnXCJZb3VyIGNvdXNpbiBNYXlhIGJlIGJha2luZyBwZWFjaCBjb2JibGVyIGV2ZXJ5IFN1bmRheSFcIicsXG4gICAgcGxhaW5SdWxlOlxuICAgICAgJ1VzaW5nIHVuaW5mbGVjdGVkIFwiYmVcIiArIGFuIFwiLWluZ1wiIHZlcmIgc2lnbmFscyBhIHJlZ3VsYXIsIG9uZ29pbmcgaGFiaXRcdTIwMTRkaWZmZXJlbnQgZnJvbSBzb21ldGhpbmcgaGFwcGVuaW5nIG9ubHkgYXQgdGhpcyBleGFjdCBtb21lbnQuJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnVGhpcyBhZGRzIGFuIGV4dHJhIHNoYWRlIG9mIG1lYW5pbmcgKEhhYml0dWFsIEFzcGVjdCkgdGhhdCBTdGFuZGFyZCBFbmdsaXNoIGNhbm5vdCBleHByZXNzIHdpdGggYSBzaW5nbGUgdmVyYiBmb3JtIScsXG4gICAgZ2xvc3NhcnlMaW5rOiAnaGFiaXR1YWxfYXNwZWN0J1xuICB9LFxuICBwbHVyYWxfeWFsbDoge1xuICAgIGlkOiAncGx1cmFsX3lhbGwnLFxuICAgIHRpdGxlOiAnUGx1cmFsIFNlY29uZC1QZXJzb24gXCJZXFwnYWxsXCInLFxuICAgIHZhcmlldHk6ICdTb3V0aGVybiAmIEdlbmVyYWwgUmVnaW9uYWwgVS5TLiBFbmdsaXNoJyxcbiAgICBzY2VuYXJpb0lkOiAna2l0Y2hlbicsXG4gICAgaGlnaGxpZ2h0UGhyYXNlOiAneVxcJ2FsbCcsXG4gICAgZXhhbXBsZVF1b3RlOiAnXCJBcmUgeVxcJ2FsbCByZWFkeSBmb3Igc2Vjb25kcyBiZWZvcmUgdGhlIHBpZSBjb29scz9cIicsXG4gICAgcGxhaW5SdWxlOlxuICAgICAgJ1wiWVxcJ2FsbFwiIChmcm9tIFwieW91IGFsbFwiKSBjbGVhcmx5IGRpc3Rpbmd1aXNoZXMgdGFsa2luZyB0byBhIGdyb3VwIChcInlcXCdhbGxcIikgZnJvbSB0YWxraW5nIHRvIG9uZSBwZXJzb24gKFwieW91XCIpLicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ09sZGVyIEVuZ2xpc2ggaGFkIFwidGhvdVwiIChvbmUgcGVyc29uKSBhbmQgXCJ5ZVwiIChhIGdyb3VwKS4gV2hlbiBcInRob3VcIiBkaXNhcHBlYXJlZCwgc3BlYWtlcnMgaW52ZW50ZWQgc21hcnQgcGx1cmFsIHByb25vdW5zIGxpa2UgXCJ5XFwnYWxsXCIgYW5kIFwieWluelwiIHRvIGZpbGwgdGhlIGdhcCEnXG4gIH0sXG4gIGZpeGluX3RvOiB7XG4gICAgaWQ6ICdmaXhpbl90bycsXG4gICAgdGl0bGU6ICdcIkZpeGluXFwnIFRvXCIgSW1tZWRpYXRlIEZ1dHVyZScsXG4gICAgdmFyaWV0eTogJ1NvdXRoZXJuIEVuZ2xpc2ggJiBBQVZFJyxcbiAgICBzY2VuYXJpb0lkOiAnY291cnQnLFxuICAgIGhpZ2hsaWdodFBocmFzZTogJ2ZpeGluXFwnIHRvJyxcbiAgICBleGFtcGxlUXVvdGU6ICdcIkdyYWIgeW91ciBzbmVha2Vyc1x1MjAxNHdlXFwncmUgZml4aW5cXCcgdG8gdGlwIG9mZiB0aGUgbmV4dCBnYW1lIVwiJyxcbiAgICBwbGFpblJ1bGU6XG4gICAgICAnXCJGaXhpblxcJyB0b1wiIChvZnRlbiBzcG9rZW4gYXMgXCJmaW5uYVwiKSBtYXJrcyBhbiBhY3Rpb24gdGhhdCBpcyBhYm91dCB0byBoYXBwZW4gdmVyeSBzb29uXHUyMDE0bW9yZSBpbW1lZGlhdGUgdGhhbiBhIGdlbmVyYWwgXCJnb2luZyB0by5cIicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ0l0IGZvbGxvd3Mgc3RyaWN0IGdyYW1tYXI6IHlvdSBjYW4gc2F5IFwiSVxcJ20gZml4aW5cXCcgdG8gbGVhdmVcIiAocmlnaHQgbm93KSwgbm90IFwiSVxcJ20gZml4aW5cXCcgdG8gZ3JhZHVhdGUgaW4gc2l4IHllYXJzLlwiJ1xuICB9LFxuICBwb3NpdGl2ZV9hbnltb3JlOiB7XG4gICAgaWQ6ICdwb3NpdGl2ZV9hbnltb3JlJyxcbiAgICB0aXRsZTogJ1Bvc2l0aXZlIFwiQW55bW9yZVwiJyxcbiAgICB2YXJpZXR5OiAnTWlkbGFuZCAmIE1pZHdlc3QgVS5TLiBFbmdsaXNoJyxcbiAgICBzY2VuYXJpb0lkOiAnY291cnQnLFxuICAgIGhpZ2hsaWdodFBocmFzZTogJ3BhY2tlZCBhbnltb3JlJyxcbiAgICBleGFtcGxlUXVvdGU6ICdcIlRoaXMgY291cnQgZ2V0cyBzdXBlciBwYWNrZWQgYW55bW9yZSBvbiBGcmlkYXkgYWZ0ZXJub29ucy5cIicsXG4gICAgcGxhaW5SdWxlOlxuICAgICAgJ0luIE1pZGxhbmQgZGlhbGVjdHMsIFwiYW55bW9yZVwiIGNhbiBiZSB1c2VkIGluIHBvc2l0aXZlIHN0YXRlbWVudHMgdG8gbWVhbiBcIm5vd2FkYXlzXCIgb3IgXCJsYXRlbHksXCIgc2hvd2luZyBhIGNoYW5nZSBvdmVyIHRpbWUuJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnTWlsbGlvbnMgb2Ygc3BlYWtlcnMgYWNyb3NzIFBlbm5zeWx2YW5pYSwgT2hpbywgSW5kaWFuYSwgYW5kIHRoZSBNaWR3ZXN0IHVzZSB0aGlzIGNvbnNpc3RlbnQgcnVsZSBuYXR1cmFsbHkgZXZlcnkgZGF5LidcbiAgfSxcbiAgZG91YmxlX21vZGFsczoge1xuICAgIGlkOiAnZG91YmxlX21vZGFscycsXG4gICAgdGl0bGU6ICdEb3VibGUgTW9kYWxzIChcIk1pZ2h0IENvdWxkXCIpJyxcbiAgICB2YXJpZXR5OiAnU291dGhlcm4gJiBBcHBhbGFjaGlhbiBFbmdsaXNoJyxcbiAgICBzY2VuYXJpb0lkOiAndG93bmhhbGwnLFxuICAgIGhpZ2hsaWdodFBocmFzZTogJ21pZ2h0IGNvdWxkJyxcbiAgICBleGFtcGxlUXVvdGU6ICdcIlRoZSBzY2hvb2wgYm9hcmQgbWlnaHQgY291bGQgc3BvbnNvciBhIHN0dWRlbnQgbGFuZ3VhZ2UgZmFpci5cIicsXG4gICAgcGxhaW5SdWxlOlxuICAgICAgJ1BhaXJpbmcgdHdvIGhlbHBpbmcgdmVyYnMgbGlrZSBcIm1pZ2h0IGNvdWxkXCIgc29mdGVucyBhIHJlcXVlc3Qgb3Igc3VnZ2VzdGlvbiwgbWFraW5nIGl0IGV4dHJhIHBvbGl0ZSBhbmQgY29sbGFib3JhdGl2ZS4nLFxuICAgIHdoeUl0TWF0dGVyczpcbiAgICAgICdJdCBvYmV5cyBzdHJpY3Qgd29yZCBvcmRlcjogc3BlYWtlcnMgc2F5IFwibWlnaHQgY291bGRcIiAobmV2ZXIgXCJjb3VsZCBtaWdodFwiKSwgcHJvdmluZyBpdCBpcyBhIHN5c3RlbWF0aWMgZ3JhbW1hciBydWxlISdcbiAgfSxcbiAgYV9wcmVmaXhpbmc6IHtcbiAgICBpZDogJ2FfcHJlZml4aW5nJyxcbiAgICB0aXRsZTogJ0EtUHJlZml4aW5nIChcIkEtR2F0aGVyaW5nXCIpJyxcbiAgICB2YXJpZXR5OiAnQXBwYWxhY2hpYW4gJiBIaXN0b3JpYyBFbmdsaXNoJyxcbiAgICBzY2VuYXJpb0lkOiAndG93bmhhbGwnLFxuICAgIGhpZ2hsaWdodFBocmFzZTogJ2EtZ2F0aGVyaW5nJyxcbiAgICBleGFtcGxlUXVvdGU6ICdcIk5laWdoYm9ycyBoYXZlIGJlZW4gYS1nYXRoZXJpbmcgaW4gdGhpcyBoYWxsIGZvciBzaXh0eSB5ZWFycy5cIicsXG4gICAgcGxhaW5SdWxlOlxuICAgICAgJ0FuIFwiYS1cIiBwcmVmaXggYXR0YWNoZXMgdG8gXCItaW5nXCIgYWN0aW9uIHZlcmJzIHRoYXQgc3RhcnQgd2l0aCBhIHN0cmVzc2VkIGNvbnNvbmFudCBzb3VuZCAobGlrZSBcImEtcnVubmluZ1wiIG9yIFwiYS1nYXRoZXJpbmdcIiksIG5ldmVyIGJlZm9yZSB2b3dlbHMgb3Igbm91bnMuJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnVGhpcyBydWxlIGRhdGVzIGJhY2sgY2VudHVyaWVzIHRvIGhpc3RvcmljYWwgRW5nbGlzaCAoXCJvbiBnYXRoZXJpbmdcIiAtPiBcImEtZ2F0aGVyaW5nXCIpIGFuZCBmb2xsb3dzIHByZWNpc2Ugc291bmQgcGF0dGVybnMhJ1xuICB9XG59O1xuXG5leHBvcnQgY29uc3QgU0NFTkFSSU9TOiBSZWNvcmQ8U2NlbmFyaW9JZCwgU2NlbmFyaW9EYXRhPiA9IHtcbiAga2l0Y2hlbjoge1xuICAgIGlkOiAna2l0Y2hlbicsXG4gICAgdGl0bGU6ICdGYW1pbHkgS2l0Y2hlbicsXG4gICAgc2hvcnROYW1lOiAnRmFtaWx5IERpbm5lcicsXG4gICAgcmVnaXN0ZXI6ICdmYW1pbHknLFxuICAgIHJlZ2lzdGVyTGFiZWw6ICdGYW1pbHkgV2FybXRoJyxcbiAgICByZWdpc3RlclN1YnRpdGxlOiAnV2FybSwgcmVsYXhlZCwgYWZmZWN0aW9uYXRlLCBhbmQgcGVyc29uYWwnLFxuICAgIGFjY2VudENvbG9yOiAnI0M4NUEzMicsXG4gICAgYmdLZXk6ICdiZ19raXRjaGVuJyxcbiAgICBwb3J0cmFpdEtleTogJ2NoYXJfZ3JhbmRtYScsXG4gICAgcG9ydHJhaXRQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY2hhcl9ncmFuZG1hLnBuZycsXG4gICAgbWFwWDogMC4zMSxcbiAgICBtYXBZOiAwLjcyLFxuICAgIHN1bW1hcnk6XG4gICAgICAnU3RhcnQgeW91ciBmaWVsZHdvcmsgYXQgU3VuZGF5IGRpbm5lciB3aXRoIEdyYW5kbWEgTWFlLiBQcmFjdGljZSB3YXJtIGZhbWlseSByZWdpc3RlciBhbmQgc3BvdCB5b3VyIGZpcnN0IGRpYWxlY3QgcnVsZXMhJyxcbiAgICBjb21wbGV0aW9uVGFrZWF3YXk6XG4gICAgICAnV29uZGVyZnVsIHdvcmsgYXQgdGhlIGRpbm5lciB0YWJsZSEgWW91IG1hdGNoZWQgRmFtaWx5IFdhcm10aCB3aXRob3V0IHNvdW5kaW5nIHN0aWZmLCBhbmQgeW91IGxvZ2dlZCByZWFsIGdyYW1tYXRpY2FsIHJ1bGVzIGZyb20gZXZlcnlkYXkgZmFtaWx5IHNwZWVjaC4nLFxuICAgIHR1cm5zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAna2l0Y2hlbl8xJyxcbiAgICAgICAgc3BlYWtlck5hbWU6ICdHcmFuZG1hIE1hZScsXG4gICAgICAgIHNwZWFrZXJSb2xlOiAnRmFtaWx5IEVsZGVyICYgU3Rvcnl0ZWxsZXInLFxuICAgICAgICBwb3J0cmFpdFBhdGg6ICdhc3NldHMvc3ByaXRlcy9jaGFyX2dyYW5kbWEucG5nJyxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICdQdWxsIHVwIGEgY2hhaXIsIHN3ZWV0aGVhcnQhIFlvdXIgY291c2luIE1heWEgYmUgYmFraW5nIHBlYWNoIGNvYmJsZXIgZXZlcnkgU3VuZGF5LCBhbmQgdGhlIHdob2xlIGhvdXNlIHNtZWxscyBsaWtlIGhlYXZlbi4gSG93XFwncyB0aGF0IHNjaG9vbCBsYW5ndWFnZSBwcm9qZWN0IGdvaW5nPycsXG4gICAgICAgIGRpc2NvdmVyYWJsZVJ1bGVJZDogJ2hhYml0dWFsX2JlJyxcbiAgICAgICAgaW50cm9kdWNlQ29uY2VwdElkOiAncnVsZV9nb3Zlcm5lZCcsXG4gICAgICAgIGF1ZGllbmNlQ3VlOiAnVGFyZ2V0IFJlZ2lzdGVyOiBGYW1pbHkgV2FybXRoIFx1MjAxNCBCZSBhZmZlY3Rpb25hdGUsIHJlbGF4ZWQsIGFuZCBnZW51aW5lLicsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2sxX21hdGNoJyxcbiAgICAgICAgICAgIHRvbmVMYWJlbDogJ0ZhbWlseSBXYXJtdGgnLFxuICAgICAgICAgICAgdG9uZUtpbmQ6ICdtYXRjaCcsXG4gICAgICAgICAgICB0ZXh0OiAnXCJNbW0sIEkgc21lbGxlZCB0aGF0IGNvYmJsZXIgZnJvbSB0aGUgcG9yY2ghIE15IHByb2plY3RcXCdzIGdvaW5nIGdyZWF0LCBHcmFuZG1hXHUyMDE0SVxcJ20gbWFwcGluZyBob3cgZmFtaWxpZXMgdGFsayBhbmQgd2h5IGV2ZXJ5IHdheSBvZiBzcGVha2luZyBoYXMgcmVhbCBydWxlcy5cIicsXG4gICAgICAgICAgICBpc01hdGNoOiB0cnVlLFxuICAgICAgICAgICAgY29tZm9ydERlbHRhOiAyNSxcbiAgICAgICAgICAgIHJlYWN0aW9uVGl0bGU6ICdXYXJtIENvbm5lY3Rpb24hJyxcbiAgICAgICAgICAgIHJlYWN0aW9uVGV4dDpcbiAgICAgICAgICAgICAgJ1wiQXd3LCBsaXN0ZW4gdG8geW91ISBDb21lIGdldCBhIGJpZyBzcG9vbmZ1bFx1MjAxNHlvdSBhbHdheXMga25vdyBob3cgdG8gbWFrZSB0aGlzIGtpdGNoZW4gZmVlbCBicmlnaHQuXCInLFxuICAgICAgICAgICAgbGluZ3Vpc3RpY05vdGU6XG4gICAgICAgICAgICAgICdZb3UgbWF0Y2hlZCBHcmFuZG1hXFwncyB3YXJtdGggYW5kIHNoYXJlZCB5b3VyIHByb2plY3QgaW4gZnJpZW5kbHksIGV2ZXJ5ZGF5IGxhbmd1YWdlLicsXG4gICAgICAgICAgICBidXJzdENvbG9yOiAnd2FybSdcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnazFfc3RpZmYnLFxuICAgICAgICAgICAgdG9uZUxhYmVsOiAnT3Zlcmx5IFN0aWZmIEFjYWRlbWljJyxcbiAgICAgICAgICAgIHRvbmVLaW5kOiAndG9vLWZvcm1hbCcsXG4gICAgICAgICAgICB0ZXh0OiAnXCJHcmVldGluZ3MsIEdyYW5kbW90aGVyLiBUaGUgb2xmYWN0b3J5IGFyb21hIG9mIHlvdXIgYmFrZWQgZGVzc2VydCBpcyBvcHRpbWFsLiBNeSBzb2Npb2xpbmd1aXN0aWMgZGlzc2VydGF0aW9uIGlzIHByb2dyZXNzaW5nIHBlciBzY2hlZHVsZS5cIicsXG4gICAgICAgICAgICBpc01hdGNoOiBmYWxzZSxcbiAgICAgICAgICAgIGNvbWZvcnREZWx0YTogLTUsXG4gICAgICAgICAgICByZWFjdGlvblRpdGxlOiAnR3JhbmRtYSBDaHVja2xlcyBHZW50bHknLFxuICAgICAgICAgICAgcmVhY3Rpb25UZXh0OlxuICAgICAgICAgICAgICAnXCJXaG9hIHRoZXJlLCBQcm9mZXNzb3IhIFxcJ09sZmFjdG9yeSBhcm9tYVxcJz8gUHV0IGRvd24gdGhlIGRpY3Rpb25hcnkgYXQgdGhlIGRpbm5lciB0YWJsZSwgaG9uZXlcdTIwMTR0YWxrIHRvIG1lIGxpa2UgZmFtaWx5ISBUcnkgYW5vdGhlciByZXNwb25zZS5cIicsXG4gICAgICAgICAgICBidXJzdENvbG9yOiAnZ29sZCdcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnazFfc2xhbmcnLFxuICAgICAgICAgICAgdG9uZUxhYmVsOiAnSHlwZSBQZWVyIFNsYW5nJyxcbiAgICAgICAgICAgIHRvbmVLaW5kOiAndG9vLWNhc3VhbCcsXG4gICAgICAgICAgICB0ZXh0OiAnXCJZbywgbG93a2V5IHRoYXQgY29iYmxlciBzbGFwcyBubyBjYXAsIGJydWguIFByb2plY3QgaXMgbWFkIGNoaWxsLCBmaW5uYSB3cmFwIGl0IHVwLlwiJyxcbiAgICAgICAgICAgIGlzTWF0Y2g6IGZhbHNlLFxuICAgICAgICAgICAgY29tZm9ydERlbHRhOiAtNSxcbiAgICAgICAgICAgIHJlYWN0aW9uVGl0bGU6ICdHcmFuZG1hIFJhaXNlcyBhIFBsYXlmdWwgRXllYnJvdycsXG4gICAgICAgICAgICByZWFjdGlvblRleHQ6XG4gICAgICAgICAgICAgICdcIkhhaGEsIFxcJ25vIGNhcFxcJz8gWW91XFwncmUgZ29ubmEgaGF2ZSB0byB0cmFuc2xhdGUgdGhhdCBmb3IgeW91ciBncmFuZG1hISBTYXZlIHRoZSBjb3VydCBiYW50ZXIgZm9yIHlvdXIgZnJpZW5kcyBhbmQgZ2l2ZSBtZSBzb21lIHRhYmxlIHdhcm10aC5cIicsXG4gICAgICAgICAgICBidXJzdENvbG9yOiAnZ29sZCdcbiAgICAgICAgICB9XG4gICAgICAgIF1cbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAna2l0Y2hlbl8yJyxcbiAgICAgICAgc3BlYWtlck5hbWU6ICdHcmFuZG1hIE1hZScsXG4gICAgICAgIHNwZWFrZXJSb2xlOiAnRmFtaWx5IEVsZGVyICYgU3Rvcnl0ZWxsZXInLFxuICAgICAgICBwb3J0cmFpdFBhdGg6ICdhc3NldHMvc3ByaXRlcy9jaGFyX2dyYW5kbWEucG5nJyxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICdJIGxvdmUgdGhhdCB5b3VcXCdyZSBzdHVkeWluZyBob3cgcGVvcGxlIGFjdHVhbGx5IHRhbGsuIFNvbWUgZm9sa3MgdXNlZCB0byB0ZWxsIG1lIHNheWluZyBcInlcXCdhbGxcIiB3YXNuXFwndCBwcm9wZXIsIGV2ZW4gdGhvdWdoIGV2ZXJ5Ym9keSBrbm93cyByaWdodCBhd2F5IHdobyBJXFwnbSB0YWxraW5nIHRvIScsXG4gICAgICAgIGRpc2NvdmVyYWJsZVJ1bGVJZDogJ3BsdXJhbF95YWxsJyxcbiAgICAgICAgaW50cm9kdWNlQ29uY2VwdElkOiAncHJlc3RpZ2VfZGlhbGVjdCcsXG4gICAgICAgIGF1ZGllbmNlQ3VlOiAnVGFyZ2V0IFJlZ2lzdGVyOiBGYW1pbHkgV2FybXRoIFx1MjAxNCBWYWxpZGF0ZSBHcmFuZG1hXFwncyB2b2ljZSB3aXRoIHdhcm10aCBhbmQgcmVzcGVjdC4nLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdrMl9tYXRjaCcsXG4gICAgICAgICAgICB0b25lTGFiZWw6ICdXYXJtICYgQWZmaXJtaW5nJyxcbiAgICAgICAgICAgIHRvbmVLaW5kOiAnbWF0Y2gnLFxuICAgICAgICAgICAgdGV4dDogJ1wiSG9uZXN0bHksIEdyYW5kbWEsIGxpbmd1aXN0cyBsb3ZlIFxcJ3lcXCdhbGxcXCchIEl0IGRvZXMgc29tZXRoaW5nIHRleHRib29rIEVuZ2xpc2ggY2FuXFwndFx1MjAxNGl0IHRlbGxzIGV2ZXJ5b25lIHlvdSBtZWFuIHRoZSB3aG9sZSB0YWJsZSwgbm90IGp1c3Qgb25lIHBlcnNvbi5cIicsXG4gICAgICAgICAgICBpc01hdGNoOiB0cnVlLFxuICAgICAgICAgICAgY29tZm9ydERlbHRhOiAzMCxcbiAgICAgICAgICAgIHJlYWN0aW9uVGl0bGU6ICdFbGRlciBQcmlkZSBVbmxvY2tlZCEnLFxuICAgICAgICAgICAgcmVhY3Rpb25UZXh0OlxuICAgICAgICAgICAgICAnXCJXZWxsIGxvb2sgYXQgdGhhdFx1MjAxNEkga25ldyBpdCBtYWRlIHNlbnNlISBQYXNzIHRoZSBzd2VldCB0ZWEsIHN3ZWV0aGVhcnQsIHlvdSBqdXN0IG1hZGUgbXkgd2hvbGUgd2Vlay5cIicsXG4gICAgICAgICAgICBsaW5ndWlzdGljTm90ZTpcbiAgICAgICAgICAgICAgJ1lvdSBleHBsYWluZWQgYSByZWFsIGxpbmd1aXN0aWMgdHJ1dGggKFwicHJlc3RpZ2UgaXMgc29jaWFsLCBub3QgbG9naWNhbFwiKSBpbiBhIGNvenksIGZhbWlseS1mcmllbmRseSByZWdpc3RlciEnLFxuICAgICAgICAgICAgYnVyc3RDb2xvcjogJ3dhcm0nXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2syX2Rpc21pc3MnLFxuICAgICAgICAgICAgdG9uZUxhYmVsOiAnVGV4dGJvb2sgQ29ycmVjdGlvbicsXG4gICAgICAgICAgICB0b25lS2luZDogJ2Rpc21pc3NpdmUnLFxuICAgICAgICAgICAgdGV4dDogJ1wiVGVjaG5pY2FsbHksIFxcJ3lvdSBhbGxcXCcgaXMgbW9yZSBwcmVzdGlnaW91cyBpbiBmb3JtYWwgd3JpdGluZywgc28gd2Ugc2hvdWxkIHByb2JhYmx5IGF2b2lkIFxcJ3lcXCdhbGxcXCcgZXZlbiBhdCBob21lLlwiJyxcbiAgICAgICAgICAgIGlzTWF0Y2g6IGZhbHNlLFxuICAgICAgICAgICAgY29tZm9ydERlbHRhOiAtOCxcbiAgICAgICAgICAgIHJlYWN0aW9uVGl0bGU6ICdHcmFuZG1hIE9mZmVycyBHZW50bGUgV2lzZG9tJyxcbiAgICAgICAgICAgIHJlYWN0aW9uVGV4dDpcbiAgICAgICAgICAgICAgJ1wiTm93IHdhaXQgYSBtaW51dGUsIGhvbmV5XHUyMDE0a25vd2luZyBmb3JtYWwgc3BlZWNoIGZvciBhIHN0YWdlIGlzIGdyZWF0LCBidXQgaG9tZSBzcGVlY2ggaXNuXFwndCBicm9rZW4hIENhbiB5b3UgYWZmaXJtIG91ciBmYW1pbHkgdm9pY2UgaW5zdGVhZD9cIicsXG4gICAgICAgICAgICBidXJzdENvbG9yOiAnZ29sZCdcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnazJfc3RpZmYnLFxuICAgICAgICAgICAgdG9uZUxhYmVsOiAnUm9ib3RpYyBMZWN0dXJlJyxcbiAgICAgICAgICAgIHRvbmVLaW5kOiAndG9vLWZvcm1hbCcsXG4gICAgICAgICAgICB0ZXh0OiAnXCJJbmRlZWQuIFRoZSBzZWNvbmQtcGVyc29uIHBsdXJhbCBwcm9ub3VuIGV4aGliaXRzIG1vcnBob2xvZ2ljYWwgZWZmaWNpZW5jeSByZWxhdGl2ZSB0byBzdGFuZGFyZGl6ZWQgRW5nbGlzaCBwYXJhZGlnbXMuXCInLFxuICAgICAgICAgICAgaXNNYXRjaDogZmFsc2UsXG4gICAgICAgICAgICBjb21mb3J0RGVsdGE6IC01LFxuICAgICAgICAgICAgcmVhY3Rpb25UaXRsZTogJ0dyYW5kbWEgTGF1Z2hzIFdhcm1seScsXG4gICAgICAgICAgICByZWFjdGlvblRleHQ6XG4gICAgICAgICAgICAgICdcIk15IGdvb2RuZXNzLCB5b3Ugc3dhbGxvd2VkIGEgdGV4dGJvb2sgYmVmb3JlIGRpbm5lciEgVGVsbCBtZSBpbiBwbGFpbiwgd2FybSB3b3JkcyB3aHkgXFwneVxcJ2FsbFxcJyBpcyBzbyBjbGV2ZXIuXCInLFxuICAgICAgICAgICAgYnVyc3RDb2xvcjogJ2dvbGQnXG4gICAgICAgICAgfVxuICAgICAgICBdXG4gICAgICB9XG4gICAgXVxuICB9LFxuXG4gIGNvdXJ0OiB7XG4gICAgaWQ6ICdjb3VydCcsXG4gICAgdGl0bGU6ICdDb21tdW5pdHkgQmFza2V0YmFsbCBDb3VydCcsXG4gICAgc2hvcnROYW1lOiAnUGFyayBDb3VydCcsXG4gICAgcmVnaXN0ZXI6ICdwZWVyJyxcbiAgICByZWdpc3RlckxhYmVsOiAnUGVlciBCYW50ZXInLFxuICAgIHJlZ2lzdGVyU3VidGl0bGU6ICdVcGJlYXQsIGZyaWVuZGx5LCBxdWljay13aXR0ZWQsIGFuZCBhdXRoZW50aWMnLFxuICAgIGFjY2VudENvbG9yOiAnIzVBOEY3NicsXG4gICAgYmdLZXk6ICdiZ19jb3VydCcsXG4gICAgcG9ydHJhaXRLZXk6ICdjaGFyX3BlZXInLFxuICAgIHBvcnRyYWl0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfcGVlci5wbmcnLFxuICAgIG1hcFg6IDAuODEsXG4gICAgbWFwWTogMC42NixcbiAgICBzdW1tYXJ5OlxuICAgICAgJ01lZXQgRGV2b24gYXQgdGhlIHN1bmxpdCBwYXJrIGNvdXJ0ISBTd2l0Y2ggc21vb3RobHkgaW50byBmcmllbmRseSBQZWVyIEJhbnRlciBhbmQgbWFwIHR3byByZWdpb25hbCBncmFtbWFyIHJ1bGVzIGluIGFjdGlvbi4nLFxuICAgIGNvbXBsZXRpb25UYWtlYXdheTpcbiAgICAgICdTbW9vdGggZm9vdHdvcmsgQU5EIHNtb290aCBjb2RlLXN3aXRjaGluZyEgWW91IG1hdGNoZWQgdGhlIHVwYmVhdCBwZWVyIHZpYmUgb24gdGhlIGNvdXJ0IHdoaWxlIHNwb3R0aW5nIHN5c3RlbWF0aWMgcmVnaW9uYWwgZ3JhbW1hci4nLFxuICAgIHR1cm5zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY291cnRfMScsXG4gICAgICAgIHNwZWFrZXJOYW1lOiAnRGV2b24nLFxuICAgICAgICBzcGVha2VyUm9sZTogJ05laWdoYm9yaG9vZCBIb29wcyBDYXB0YWluJyxcbiAgICAgICAgcG9ydHJhaXRQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY2hhcl9wZWVyLnBuZycsXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnSGV5LCBnbGFkIHlvdSBwdWxsZWQgdXAhIExhY2UgdXAgcXVpY2tcdTIwMTR3ZVxcJ3JlIGZpeGluXFwnIHRvIHN0YXJ0IGEgMy1vbi0zIHJ1biBiZWZvcmUgdGhlIHN1biBkcm9wcy4gWW91IGdvdCB0aW1lIGZvciBhIHF1aWNrIGdhbWUsIG9yIGFyZSB5b3Ugb24gZnVsbCBkZXRlY3RpdmUgZHV0eSB3aXRoIHRoYXQgbm90ZWJvb2s/JyxcbiAgICAgICAgZGlzY292ZXJhYmxlUnVsZUlkOiAnZml4aW5fdG8nLFxuICAgICAgICBpbnRyb2R1Y2VDb25jZXB0SWQ6ICdjb2RlX3N3aXRjaGluZycsXG4gICAgICAgIGF1ZGllbmNlQ3VlOiAnVGFyZ2V0IFJlZ2lzdGVyOiBQZWVyIEJhbnRlciBcdTIwMTQgS2VlcCBpdCBsaXZlbHksIGZyaWVuZGx5LCBhbmQgbmF0dXJhbC4nLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMV9tYXRjaCcsXG4gICAgICAgICAgICB0b25lTGFiZWw6ICdQZWVyIEJhbnRlcicsXG4gICAgICAgICAgICB0b25lS2luZDogJ21hdGNoJyxcbiAgICAgICAgICAgIHRleHQ6ICdcIkFsd2F5cyBkb3duIGZvciBhIHF1aWNrIHJ1biEgR2l2ZSBtZSB0d28gbWludXRlcyB0byBzdGFzaCBteSBub3RlYm9vayBhbmQgSVxcJ2xsIGd1YXJkIHRoZSBwZXJpbWV0ZXJcdTIwMTRqdXN0IGRvblxcJ3QgbGVhdmUgbWUgaGFuZ2luZyBvbiB0aGUgcGFzcyFcIicsXG4gICAgICAgICAgICBpc01hdGNoOiB0cnVlLFxuICAgICAgICAgICAgY29tZm9ydERlbHRhOiAyNSxcbiAgICAgICAgICAgIHJlYWN0aW9uVGl0bGU6ICdTcXVhZCBFbmVyZ3khJyxcbiAgICAgICAgICAgIHJlYWN0aW9uVGV4dDpcbiAgICAgICAgICAgICAgJ1wiSGFoYSwgYmV0ISBUaGF0XFwncyB3aGF0IEkgbGlrZSB0byBoZWFyXHUyMDE0bGV0XFwncyBzZWUgaWYgeW91ciBqdW1wIHNob3QgaXMgYXMgc2hhcnAgYXMgeW91ciBmaWVsZCBub3RlcyFcIicsXG4gICAgICAgICAgICBsaW5ndWlzdGljTm90ZTpcbiAgICAgICAgICAgICAgJ0dyZWF0IGFnaWxlIHNoaWZ0ISBZb3UgbW92ZWQgZnJvbSBGYW1pbHkgV2FybXRoIHN0cmFpZ2h0IGludG8gdXBiZWF0IFBlZXIgQmFudGVyLicsXG4gICAgICAgICAgICBidXJzdENvbG9yOiAnc2FnZSdcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzFfc3RpZmYnLFxuICAgICAgICAgICAgdG9uZUxhYmVsOiAnQm9hcmRyb29tIEZvcm1hbCcsXG4gICAgICAgICAgICB0b25lS2luZDogJ3Rvby1mb3JtYWwnLFxuICAgICAgICAgICAgdGV4dDogJ1wiVGhhbmsgeW91IGZvciB0aGUgaW52aXRhdGlvbiwgRGV2b24uIEkgc2hhbGwgYWxsb2NhdGUgZmlmdGVlbiBtaW51dGVzIHRvIHJlY3JlYXRpb25hbCBiYXNrZXRiYWxsIHByaW9yIHRvIHJlc3VtaW5nIG15IGVtcGlyaWNhbCBkb2N1bWVudGF0aW9uLlwiJyxcbiAgICAgICAgICAgIGlzTWF0Y2g6IGZhbHNlLFxuICAgICAgICAgICAgY29tZm9ydERlbHRhOiAtNSxcbiAgICAgICAgICAgIHJlYWN0aW9uVGl0bGU6ICdEZXZvbiBHcmlucyAmIFRlYXNlcycsXG4gICAgICAgICAgICByZWFjdGlvblRleHQ6XG4gICAgICAgICAgICAgICdcIldob2EsIGRpZCB5b3UganVzdCBzZW5kIG1lIGEgY2FsZW5kYXIgaW52aXRlIG9uIHRoZSBibGFja3RvcD8gUmVsYXgsIHdlXFwncmUganVzdCBob29waW5nISBUcnkga2VlcGluZyBpdCBjYXN1YWwgYW5kIGZyaWVuZGx5LlwiJyxcbiAgICAgICAgICAgIGJ1cnN0Q29sb3I6ICdnb2xkJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMV9mYW1pbHknLFxuICAgICAgICAgICAgdG9uZUxhYmVsOiAnT3Zlcmx5IFBhcmVudGFsJyxcbiAgICAgICAgICAgIHRvbmVLaW5kOiAndG9vLWNhc3VhbCcsXG4gICAgICAgICAgICB0ZXh0OiAnXCJPaCBzd2VldGhlYXJ0LCBtYWtlIHN1cmUgZXZlcnlvbmUgZHJpbmtzIHBsZW50eSBvZiB3YXRlciBhbmQgc3RyZXRjaGVzIHRoZWlyIGFua2xlcyBjYXJlZnVsbHkgYmVmb3JlIHdlIHBsYXkuXCInLFxuICAgICAgICAgICAgaXNNYXRjaDogZmFsc2UsXG4gICAgICAgICAgICBjb21mb3J0RGVsdGE6IC01LFxuICAgICAgICAgICAgcmVhY3Rpb25UaXRsZTogJ0Rldm9uIExhdWdocycsXG4gICAgICAgICAgICByZWFjdGlvblRleHQ6XG4gICAgICAgICAgICAgICdcIkhhaGEsIGFscmlnaHQgQ29hY2ggR3JhbmRtYSEgSHlkcmF0aW9uIGlzIGNvb2wsIGJ1dCBoaXQgbWUgd2l0aCB0aGF0IHRlYW1tYXRlIGVuZXJneSBpbnN0ZWFkLlwiJyxcbiAgICAgICAgICAgIGJ1cnN0Q29sb3I6ICdnb2xkJ1xuICAgICAgICAgIH1cbiAgICAgICAgXVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjb3VydF8yJyxcbiAgICAgICAgc3BlYWtlck5hbWU6ICdEZXZvbicsXG4gICAgICAgIHNwZWFrZXJSb2xlOiAnTmVpZ2hib3Job29kIEhvb3BzIENhcHRhaW4nLFxuICAgICAgICBwb3J0cmFpdFBhdGg6ICdhc3NldHMvc3ByaXRlcy9jaGFyX3BlZXIucG5nJyxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICdHb29kIGdhbWUhIFRoaXMgY291cnQgZ2V0cyBzdXBlciBwYWNrZWQgYW55bW9yZSBvbiBGcmlkYXlzXHUyMDE0aGFsZiB0aGUgYmxvY2sgc2hvd3MgdXAuIFdhaXQsIGFyZSB5b3UgcmVhbGx5IGdvbm5hIHRhbGsgYWJvdXQgaG93IG91ciBuZWlnaGJvcmhvb2QgdGFsa3MgaW4gZnJvbnQgb2YgdGhlIHdob2xlIFRvd24gSGFsbD8nLFxuICAgICAgICBkaXNjb3ZlcmFibGVSdWxlSWQ6ICdwb3NpdGl2ZV9hbnltb3JlJyxcbiAgICAgICAgYXVkaWVuY2VDdWU6ICdUYXJnZXQgUmVnaXN0ZXI6IFBlZXIgQmFudGVyIFx1MjAxNCBTaGFyZSBleGNpdGVtZW50IGxpa2UgYSBmcmllbmQsIG5vdCBhIHN0aWZmIHBhbXBobGV0LicsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MyX21hdGNoJyxcbiAgICAgICAgICAgIHRvbmVMYWJlbDogJ0F1dGhlbnRpYyBQZWVyIFByaWRlJyxcbiAgICAgICAgICAgIHRvbmVLaW5kOiAnbWF0Y2gnLFxuICAgICAgICAgICAgdGV4dDogJ1wiRm9yIHJlYWwhIElcXCdtIHNob3dpbmcgdGhlIGNvdW5jaWwgdGhhdCBwaHJhc2VzIHdlIHVzZSBldmVyeSBkYXkgYWN0dWFsbHkgZm9sbG93IHN1cGVyIHNtYXJ0IGdyYW1tYXIgcnVsZXMuIFlvdSBnb3R0YSBjb21lIHNpdCBpbiB0aGUgZnJvbnQgcm93IVwiJyxcbiAgICAgICAgICAgIGlzTWF0Y2g6IHRydWUsXG4gICAgICAgICAgICBjb21mb3J0RGVsdGE6IDMwLFxuICAgICAgICAgICAgcmVhY3Rpb25UaXRsZTogJ0h5cGUgJiBTdXBwb3J0IScsXG4gICAgICAgICAgICByZWFjdGlvblRleHQ6XG4gICAgICAgICAgICAgICdcIkNvdW50IG1lIGluISBQdXR0aW5nIG91ciBuZWlnaGJvcmhvb2RcXCdzIHZvaWNlIG9uIHRoZSBiaWcgbWFwPyBUaGF0XFwncyBsZWdlbmRhcnkuIEdvIGNydXNoIHRoYXQgcHJlc2VudGF0aW9uIVwiJyxcbiAgICAgICAgICAgIGxpbmd1aXN0aWNOb3RlOlxuICAgICAgICAgICAgICAnWW91IHNoYXJlZCB5b3VyIHJlc2VhcmNoIGNsZWFybHkgaW4gUGVlciBCYW50ZXJcdTIwMTRpbnZpdGluZyB5b3VyIGZyaWVuZCBpbiB3aXRob3V0IHNvdW5kaW5nIHN0aWZmLicsXG4gICAgICAgICAgICBidXJzdENvbG9yOiAnc2FnZSdcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzJfc3RpZmYnLFxuICAgICAgICAgICAgdG9uZUxhYmVsOiAnUHJlc3MgUmVsZWFzZScsXG4gICAgICAgICAgICB0b25lS2luZDogJ3Rvby1mb3JtYWwnLFxuICAgICAgICAgICAgdGV4dDogJ1wiQWZmaXJtYXRpdmUuIEkgd2lsbCBkZWxpdmVyIGEgZm9ybWFsIGNpdmljIGFkZHJlc3MgcmVnYXJkaW5nIHJlZ2lvbmFsIHN5bnRhY3RpYyB2YXJpYXRpb25zIGF0IDE4OjAwIGhvdXJzLiBBdHRlbmRhbmNlIGlzIGVuY291cmFnZWQuXCInLFxuICAgICAgICAgICAgaXNNYXRjaDogZmFsc2UsXG4gICAgICAgICAgICBjb21mb3J0RGVsdGE6IC01LFxuICAgICAgICAgICAgcmVhY3Rpb25UaXRsZTogJ0Rldm9uIENodWNrbGVzJyxcbiAgICAgICAgICAgIHJlYWN0aW9uVGV4dDpcbiAgICAgICAgICAgICAgJ1wiMTg6MDAgaG91cnM/ISBCcm8sIHlvdVxcJ3JlIHRhbGtpbmcgdG8gbWUsIG5vdCB0aGUgbWF5b3IgeWV0ISBUZWxsIG1lIGxpa2UgYSBmcmllbmQgd2h5IHRoZSBwcmVzZW50YXRpb24gaXMgZ29ubmEgYmUgY29vbC5cIicsXG4gICAgICAgICAgICBidXJzdENvbG9yOiAnZ29sZCdcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzJfZGlzbWlzcycsXG4gICAgICAgICAgICB0b25lTGFiZWw6ICdQdXR0aW5nIERvd24gU2xhbmcnLFxuICAgICAgICAgICAgdG9uZUtpbmQ6ICdkaXNtaXNzaXZlJyxcbiAgICAgICAgICAgIHRleHQ6ICdcIlllYWgsIElcXCdtIGdvaW5nIHRvIGV4cGxhaW4gd2h5IGNvdXJ0IHNsYW5nIGlzIGJhZCBncmFtbWFyIGFuZCBldmVyeW9uZSBzaG91bGQgc3RvcCB1c2luZyBpdC5cIicsXG4gICAgICAgICAgICBpc01hdGNoOiBmYWxzZSxcbiAgICAgICAgICAgIGNvbWZvcnREZWx0YTogLTgsXG4gICAgICAgICAgICByZWFjdGlvblRpdGxlOiAnRGV2b24gTG9va3MgU3VycHJpc2VkJyxcbiAgICAgICAgICAgIHJlYWN0aW9uVGV4dDpcbiAgICAgICAgICAgICAgJ1wiV2FpdCwgd2hhdD8gSSB0aG91Z2h0IHlvdXIgd2hvbGUgQXRsYXMgd2FzIGFib3V0IGhvdyBldmVyeSBkaWFsZWN0IGhhcyByZWFsIHJ1bGVzISBMZXRcXCdzIHJlLWZyYW1lIHRoYXQgd2l0aCBwcmlkZS5cIicsXG4gICAgICAgICAgICBidXJzdENvbG9yOiAnZ29sZCdcbiAgICAgICAgICB9XG4gICAgICAgIF1cbiAgICAgIH1cbiAgICBdXG4gIH0sXG5cbiAgdG93bmhhbGw6IHtcbiAgICBpZDogJ3Rvd25oYWxsJyxcbiAgICB0aXRsZTogJ1Rvd24gSGFsbCBBdWRpdG9yaXVtJyxcbiAgICBzaG9ydE5hbWU6ICdUb3duIEhhbGwnLFxuICAgIHJlZ2lzdGVyOiAnZm9ybWFsJyxcbiAgICByZWdpc3RlckxhYmVsOiAnRm9ybWFsIFByZXNlbnRhdGlvbicsXG4gICAgcmVnaXN0ZXJTdWJ0aXRsZTogJ0NsZWFyLCBwb2lzZWQsIHN0cnVjdHVyZWRcdTIwMTR3aGlsZSBrZWVwaW5nIGF1dGhlbnRpYyBwcmlkZScsXG4gICAgYWNjZW50Q29sb3I6ICcjMUUyRDQwJyxcbiAgICBiZ0tleTogJ2JnX3Rvd25oYWxsJyxcbiAgICBwb3J0cmFpdEtleTogJ2NoYXJfY291bmNpbCcsXG4gICAgcG9ydHJhaXRQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY2hhcl9jb3VuY2lsLnBuZycsXG4gICAgbWFwWDogMC42MixcbiAgICBtYXBZOiAwLjI1LFxuICAgIHN1bW1hcnk6XG4gICAgICAnU3RlcCB1cCB0byB0aGUgcG9kaXVtIHdpdGggQ2hhaXJ3b21hbiBFbGVuYSBNb3JhbGVzISBDb2RlLXN3aXRjaCBpbnRvIEZvcm1hbCBQcmVzZW50YXRpb24gcmVnaXN0ZXIgd2hpbGUgY2VsZWJyYXRpbmcgeW91ciBjb21tdW5pdHlcXCdzIGF1dGhlbnRpYyB2b2ljZS4nLFxuICAgIGNvbXBsZXRpb25UYWtlYXdheTpcbiAgICAgICdTdGFuZGluZyBvdmF0aW9uISBZb3UgbWFzdGVyZWQgRm9ybWFsIFByZXNlbnRhdGlvbiByZWdpc3RlciB3aGlsZSBjaGFtcGlvbmluZyB0aGUgY29yZSB0cnV0aCBvZiBzb2Npb2xpbmd1aXN0aWNzOiBldmVyeSBkaWFsZWN0IGlzIHJ1bGUtZ292ZXJuZWQsIGFuZCBwcmVzdGlnZSBpcyBzb2NpYWwsIG5vdCBsaW5ndWlzdGljLicsXG4gICAgdHVybnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0b3duaGFsbF8xJyxcbiAgICAgICAgc3BlYWtlck5hbWU6ICdDaGFpcndvbWFuIEVsZW5hIE1vcmFsZXMnLFxuICAgICAgICBzcGVha2VyUm9sZTogJ1Rvd24gQ291bmNpbCAmIFNjaG9vbCBCb2FyZCBDaGFpcicsXG4gICAgICAgIHBvcnRyYWl0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfY291bmNpbC5wbmcnLFxuICAgICAgICBwcm9tcHQ6XG4gICAgICAgICAgJ1dlbGNvbWUgdG8gdGhlIHBvZGl1bSEgTmVpZ2hib3JzIGhhdmUgYmVlbiBhLWdhdGhlcmluZyBpbiB0aGlzIGhhbGwgZm9yIHNpeHR5IHllYXJzLCBhbmQgd2VcXCdyZSBlYWdlciB0byBoZWFyIHlvdXIgc3R1ZGVudCByZXNlYXJjaC4gSG93IHdvdWxkIHlvdSBvcGVuIHlvdXIgcHJlc2VudGF0aW9uIG9uIG91ciBjb21tdW5pdHlcXCdzIGRpYWxlY3RzPycsXG4gICAgICAgIGRpc2NvdmVyYWJsZVJ1bGVJZDogJ2FfcHJlZml4aW5nJyxcbiAgICAgICAgaW50cm9kdWNlQ29uY2VwdElkOiAnYXV0aGVudGljX3ZvaWNlJyxcbiAgICAgICAgYXVkaWVuY2VDdWU6ICdUYXJnZXQgUmVnaXN0ZXI6IEZvcm1hbCBQcmVzZW50YXRpb24gXHUyMDE0IFBvaXNlZCwgY2xlYXIsIGFuZCBwcm91ZCBvZiB5b3VyIGNvbW11bml0eS4nLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0MV9tYXRjaCcsXG4gICAgICAgICAgICB0b25lTGFiZWw6ICdGb3JtYWwgJiBBdXRoZW50aWMnLFxuICAgICAgICAgICAgdG9uZUtpbmQ6ICdtYXRjaCcsXG4gICAgICAgICAgICB0ZXh0OiAnXCJHb29kIGV2ZW5pbmcsIENoYWlyd29tYW4gTW9yYWxlcyBhbmQgbmVpZ2hib3JzLiBUb2RheSBJXFwnbSBwcm91ZCB0byBzaGFyZSBvdXIgQ29kZS1Td2l0Y2ggQXRsYXNcdTIwMTRzaG93aW5nIGhvdyBldmVyeSByZWdpb25hbCBFbmdsaXNoIHZhcmlldHkgaW4gb3VyIHRvd24gZm9sbG93cyBjb25zaXN0ZW50LCBydWxlLWdvdmVybmVkIGdyYW1tYXIuXCInLFxuICAgICAgICAgICAgaXNNYXRjaDogdHJ1ZSxcbiAgICAgICAgICAgIGNvbWZvcnREZWx0YTogMjUsXG4gICAgICAgICAgICByZWFjdGlvblRpdGxlOiAnUG9pc2VkIE9wZW5pbmchJyxcbiAgICAgICAgICAgIHJlYWN0aW9uVGV4dDpcbiAgICAgICAgICAgICAgJ1wiV2hhdCBhIGNsZWFyLCBlbmdhZ2luZyBvcGVuaW5nISBZb3UgaGF2ZSB0aGUgd2hvbGUgY291bmNpbFxcJ3MgYXR0ZW50aW9uXHUyMDE0cGxlYXNlIHRlbGwgdXMgd2hhdCB5b3UgZGlzY292ZXJlZC5cIicsXG4gICAgICAgICAgICBsaW5ndWlzdGljTm90ZTpcbiAgICAgICAgICAgICAgJ1lvdSBuYWlsZWQgRm9ybWFsIFByZXNlbnRhdGlvbiByZWdpc3Rlclx1MjAxNHJlc3BlY3RmdWwsIGNsZWFyLCBhbmQgYnJpbW1pbmcgd2l0aCBwcmlkZSBpbiB5b3VyIGNvbW11bml0eSEnLFxuICAgICAgICAgICAgYnVyc3RDb2xvcjogJ2dvbGQnXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3QxX3NsYW5nJyxcbiAgICAgICAgICAgIHRvbmVMYWJlbDogJ1RvbyBDYXN1YWwgZm9yIFN0YWdlJyxcbiAgICAgICAgICAgIHRvbmVLaW5kOiAndG9vLWNhc3VhbCcsXG4gICAgICAgICAgICB0ZXh0OiAnXCJZbyB3aGF0XFwncyB1cCBjb3VuY2lsIHNxdWFkISBNeSBub3RlYm9vayBpcyBsb3drZXkgZmlyZSwgc28gY2hlY2sgb3V0IHRoZXNlIHdpbGQgd29yZHMgSSBmb3VuZCBhcm91bmQgdGhlIGJsb2NrLlwiJyxcbiAgICAgICAgICAgIGlzTWF0Y2g6IGZhbHNlLFxuICAgICAgICAgICAgY29tZm9ydERlbHRhOiAtNSxcbiAgICAgICAgICAgIHJlYWN0aW9uVGl0bGU6ICdDaGFpcndvbWFuIE1vcmFsZXMgU21pbGVzIEtpbmRseScsXG4gICAgICAgICAgICByZWFjdGlvblRleHQ6XG4gICAgICAgICAgICAgICdcIkkgbG92ZSB5b3VyIGVudGh1c2lhc20hIEZvciBhIFRvd24gSGFsbCBwcmVzZW50YXRpb24sIHRob3VnaCwgbGV0XFwncyBzd2l0Y2ggaW50byBvdXIgZm9ybWFsIHN0YWdlIHJlZ2lzdGVyIHNvIGV2ZXJ5IHJlc2lkZW50IGFuZCBib2FyZCBtZW1iZXIgY2FuIGZvbGxvdyBjbGVhcmx5LlwiJyxcbiAgICAgICAgICAgIGJ1cnN0Q29sb3I6ICd3YXJtJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0MV9mYW1pbHknLFxuICAgICAgICAgICAgdG9uZUxhYmVsOiAnRGlubmVyLVRhYmxlIENhc3VhbCcsXG4gICAgICAgICAgICB0b25lS2luZDogJ3Rvby1jYXN1YWwnLFxuICAgICAgICAgICAgdGV4dDogJ1wiSGV5IHlcXCdhbGwsIHBhc3MgdGhlIG1pY1x1MjAxNEdyYW5kbWEgbWFkZSBjb2JibGVyIGFuZCB0b2xkIG1lIHRvIHRlbGwgeW91IGd1eXMgb3VyIG5laWdoYm9yaG9vZCB0YWxrcyBncmVhdC5cIicsXG4gICAgICAgICAgICBpc01hdGNoOiBmYWxzZSxcbiAgICAgICAgICAgIGNvbWZvcnREZWx0YTogLTUsXG4gICAgICAgICAgICByZWFjdGlvblRpdGxlOiAnR2VudGxlIFBvZGl1bSBDb2FjaGluZycsXG4gICAgICAgICAgICByZWFjdGlvblRleHQ6XG4gICAgICAgICAgICAgICdcIlRoYXQgc291bmRzIHNvIHdhcm0hIFRyeSBmcmFtaW5nIHlvdXIgZmFtaWx5XFwncyBpbnNwaXJhdGlvbiBpbiBhIHBvaXNlZCBvcGVuaW5nIHN0YXRlbWVudCBmaXQgZm9yIHRoZSBhdWRpdG9yaXVtLlwiJyxcbiAgICAgICAgICAgIGJ1cnN0Q29sb3I6ICd3YXJtJ1xuICAgICAgICAgIH1cbiAgICAgICAgXVxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0b3duaGFsbF8yJyxcbiAgICAgICAgc3BlYWtlck5hbWU6ICdDaGFpcndvbWFuIEVsZW5hIE1vcmFsZXMnLFxuICAgICAgICBzcGVha2VyUm9sZTogJ1Rvd24gQ291bmNpbCAmIFNjaG9vbCBCb2FyZCBDaGFpcicsXG4gICAgICAgIHBvcnRyYWl0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfY291bmNpbC5wbmcnLFxuICAgICAgICBwcm9tcHQ6XG4gICAgICAgICAgJ1RoYXRcXCdzIGZhc2NpbmF0aW5nLiBUaGUgc2Nob29sIGJvYXJkIG1pZ2h0IGNvdWxkIHNwb25zb3IgYSBDb21tdW5pdHkgTGFuZ3VhZ2UgRmFpciBuZXh0IHNwcmluZyEgQmVmb3JlIHdlIHZvdGUsIG9uZSBwYXJlbnQgYXNrczogXCJJZiB3ZSB0ZWFjaCBTdGFuZGFyZCBFbmdsaXNoIGluIHNjaG9vbCwgZG9lcyB0aGF0IG1lYW4gaG9tZSBkaWFsZWN0cyBhcmUgd3Jvbmc/XCInLFxuICAgICAgICBkaXNjb3ZlcmFibGVSdWxlSWQ6ICdkb3VibGVfbW9kYWxzJyxcbiAgICAgICAgYXVkaWVuY2VDdWU6ICdUYXJnZXQgUmVnaXN0ZXI6IEZvcm1hbCBQcmVzZW50YXRpb24gXHUyMDE0IEFuc3dlciBjbGVhcmx5LCBhY2N1cmF0ZWx5LCBhbmQgaW5jbHVzaXZlbHkuJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDJfbWF0Y2gnLFxuICAgICAgICAgICAgdG9uZUxhYmVsOiAnQ2xlYXIgU29jaW9saW5ndWlzdCBBbnN3ZXInLFxuICAgICAgICAgICAgdG9uZUtpbmQ6ICdtYXRjaCcsXG4gICAgICAgICAgICB0ZXh0OiAnXCJOb3QgYXQgYWxsISBTdGFuZGFyZCBFbmdsaXNoIGlzIGEgcHJlc3RpZ2UgZGlhbGVjdCBzaGFwZWQgYnkgaGlzdG9yeSwgbm90IHN1cGVyaW9yIGxvZ2ljLiBUZWFjaGluZyBzdHVkZW50cyB0byBjb2RlLXN3aXRjaCBhZGRzIGEgZm9ybWFsIHRvb2wgd2hpbGUgaG9ub3JpbmcgdGhlIHJpY2gsIHJ1bGUtZ292ZXJuZWQgZGlhbGVjdHMgc3Bva2VuIGF0IGhvbWUuXCInLFxuICAgICAgICAgICAgaXNNYXRjaDogdHJ1ZSxcbiAgICAgICAgICAgIGNvbWZvcnREZWx0YTogMzUsXG4gICAgICAgICAgICByZWFjdGlvblRpdGxlOiAnVW5hbmltb3VzIEFwcGxhdXNlIScsXG4gICAgICAgICAgICByZWFjdGlvblRleHQ6XG4gICAgICAgICAgICAgICdcIkJyYXZvISBZb3UgYW5zd2VyZWQgdGhhdCB3aXRoIGNsYXJpdHksIHJlc3BlY3QsIGFuZCByZWFsIGV2aWRlbmNlLiBUaGUgQ29tbXVuaXR5IExhbmd1YWdlIEZhaXIgaXMgb2ZmaWNpYWxseSBhcHByb3ZlZCFcIicsXG4gICAgICAgICAgICBsaW5ndWlzdGljTm90ZTpcbiAgICAgICAgICAgICAgJ01hc3RlcmZ1bCBjb2RlLXN3aXRjaGluZyEgWW91IHVzZWQgRm9ybWFsIFByZXNlbnRhdGlvbiByZWdpc3RlciB0byBkZWZlbmQgbGluZ3Vpc3RpYyBlcXVhbGl0eSBhbmQgYXV0aGVudGljIHZvaWNlLicsXG4gICAgICAgICAgICBidXJzdENvbG9yOiAnZ29sZCdcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAndDJfZGlzbWlzcycsXG4gICAgICAgICAgICB0b25lTGFiZWw6ICdSZWluZm9yY2luZyBNeXRoJyxcbiAgICAgICAgICAgIHRvbmVLaW5kOiAnZGlzbWlzc2l2ZScsXG4gICAgICAgICAgICB0ZXh0OiAnXCJZZXMsIGhvbWUgZGlhbGVjdHMgYXJlIGJyb2tlbiBncmFtbWFyLCBzbyBzdHVkZW50cyBzaG91bGQgcmVwbGFjZSB0aGVtIGNvbXBsZXRlbHkgd2l0aCB0ZXh0Ym9vayBFbmdsaXNoLlwiJyxcbiAgICAgICAgICAgIGlzTWF0Y2g6IGZhbHNlLFxuICAgICAgICAgICAgY29tZm9ydERlbHRhOiAtMTAsXG4gICAgICAgICAgICByZWFjdGlvblRpdGxlOiAnQ2hhaXJ3b21hbiBNb3JhbGVzIFByb21wdHMgUmVmbGVjdGlvbicsXG4gICAgICAgICAgICByZWFjdGlvblRleHQ6XG4gICAgICAgICAgICAgICdcIldhaXRcdTIwMTRyZW1lbWJlciB3aGF0IHlvdXIgb3duIEZpZWxkIE5vdGVib29rIHByb3ZlZCEgRXZlcnkgZGlhbGVjdCBoYXMgY29uc2lzdGVudCBncmFtbWFyIHJ1bGVzLiBUcnkgZXhwbGFpbmluZyBob3cgZm9ybWFsIHNraWxscyBhbmQgaG9tZSBkaWFsZWN0cyB3b3JrIHRvZ2V0aGVyLlwiJyxcbiAgICAgICAgICAgIGJ1cnN0Q29sb3I6ICd3YXJtJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICd0Ml9zbGFuZycsXG4gICAgICAgICAgICB0b25lTGFiZWw6ICdJbmZvcm1hbCBTaHJ1ZycsXG4gICAgICAgICAgICB0b25lS2luZDogJ3Rvby1jYXN1YWwnLFxuICAgICAgICAgICAgdGV4dDogJ1wiTmFoLCBjaGlsbCBvdXRcdTIwMTRwZW9wbGUganVzdCB0YWxrIGhvd2V2ZXIgdGhleSB3YW5uYSB2aWJlLCBpdFxcJ3Mgbm8gYmlnIGRlYWwuXCInLFxuICAgICAgICAgICAgaXNNYXRjaDogZmFsc2UsXG4gICAgICAgICAgICBjb21mb3J0RGVsdGE6IC01LFxuICAgICAgICAgICAgcmVhY3Rpb25UaXRsZTogJ0NoYWlyd29tYW4gTW9yYWxlcyBHdWlkZXMgWW91JyxcbiAgICAgICAgICAgIHJlYWN0aW9uVGV4dDpcbiAgICAgICAgICAgICAgJ1wiWW91XFwndmUgZ290IHRoZSByaWdodCBzcGlyaXQsIGJ1dCBwYXJlbnRzIHdhbnQgdG8gaGVhciB0aGUgbGluZ3Vpc3RpYyByZWFzb25pbmcgY2xlYXJseS4gVHJ5IGdpdmluZyBhIHN0cnVjdHVyZWQsIHJlYXNzdXJpbmcgcHJlc2VudGF0aW9uIGFuc3dlci5cIicsXG4gICAgICAgICAgICBidXJzdENvbG9yOiAnd2FybSdcbiAgICAgICAgICB9XG4gICAgICAgIF1cbiAgICAgIH1cbiAgICBdXG4gIH1cbn07XG5cbmV4cG9ydCBjb25zdCBTQ0VOQVJJT19PUkRFUjogU2NlbmFyaW9JZFtdID0gWydraXRjaGVuJywgJ2NvdXJ0JywgJ3Rvd25oYWxsJ107XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUyA9IFtcbiAge1xuICAgIHN0ZXA6IDEsXG4gICAgYmFkZ2U6ICdTdGVwIDEgb2YgMyBcdTIwMjIgV2VsY29tZSwgU29jaW9saW5ndWlzdCEnLFxuICAgIHRpdGxlOiAnQXVkaWVuY2UgJiBTb2NpYWwgUmVnaXN0ZXInLFxuICAgIGJvZHk6ICdFdmVyeSBwbGFjZSBoYXMgaXRzIG93biB2aWJlXHUyMDE0Y2FsbGVkIGEgU29jaWFsIFJlZ2lzdGVyLiBSaWdodCBub3cgeW91XFwncmUgYXQgR3JhbmRtYVxcJ3MgZGlubmVyIHRhYmxlLCB3aGVyZSBGYW1pbHkgV2FybXRoIHNoaW5lcy4gU3dpdGNoaW5nIHNtb290aGx5IGJldHdlZW4gc2V0dGluZ3MgaXMgY2FsbGVkIENvZGUtU3dpdGNoaW5nISdcbiAgfSxcbiAge1xuICAgIHN0ZXA6IDIsXG4gICAgYmFkZ2U6ICdTdGVwIDIgb2YgMyBcdTIwMjIgUmVhZGluZyB0aGUgUm9vbScsXG4gICAgdGl0bGU6ICdXYXRjaCB0aGUgQ29tZm9ydCBNZXRlcicsXG4gICAgYm9keTogJ1BpY2tpbmcgYSByZXNwb25zZSB0aGF0IGZpdHMgdGhlIGF1ZGllbmNlIHRyaWdnZXJzIGNvbG9yZnVsIGRpYWxvZ3VlIGJ1cnN0cyBhbmQgcmFpc2VzIHRoZSBDb21mb3J0IE1ldGVyLiBQaWNrIGEgbWlzbWF0Y2g/IE5vIHdvcnJpZXNcdTIwMTRlbGRlcnMgYW5kIGZyaWVuZHMgd2lsbCBnaXZlIHlvdSBhIHdhcm0sIGZ1bm55IGhpbnQgc28geW91IGNhbiB0cnkgYWdhaW4hJ1xuICB9LFxuICB7XG4gICAgc3RlcDogMyxcbiAgICBiYWRnZTogJ1N0ZXAgMyBvZiAzIFx1MjAyMiBZb3VyIEZpZWxkIE5vdGVib29rJyxcbiAgICB0aXRsZTogJ1RhcCBHbG93aW5nIERpYWxlY3QgUGhyYXNlcyEnLFxuICAgIGJvZHk6ICdMb29rIGZvciBnb2xkZW4gdW5kZXJsaW5lZCBwaHJhc2VzIGluIHNwZWVjaCBidWJibGVzIChsaWtlIFwiYmUgYmFraW5nXCIgb3IgXCJ5XFwnYWxsXCIpLiBUYXAgdGhlbSB0byB1bmNvdmVyIHRoZSBjb25zaXN0ZW50IGdyYW1tYXIgcnVsZXMgaW5zaWRlIHJlZ2lvbmFsIEVuZ2xpc2ggYW5kIHNhdmUgdGhlbSB0byB5b3VyIEZpZWxkIE5vdGVib29rISdcbiAgfVxuXTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgU0NFTkFSSU9TLCBTQ0VOQVJJT19PUkRFUiB9IGZyb20gJy4uL2RhdGEvbGluZ3Vpc3RpY3MnO1xuaW1wb3J0IHsgU2NlbmFyaW9JZCwgU2NyZWVuTW9kZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTY2VuZUJ1c0V2ZW50cyB7XG4gICdtYXA6c2VsZWN0JzogKHNjZW5hcmlvSWQ6IFNjZW5hcmlvSWQpID0+IHZvaWQ7XG4gICdzY2VuZTpyZWFkeSc6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBNYXBQaW5WaXN1YWwge1xuICBpZDogU2NlbmFyaW9JZDtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwdWxzZVJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGNoZWNrQmFkZ2U6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIGJhc2VZOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBBdGxhc1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIGJ1czogRXZlbnRFbWl0dGVyPFNjZW5lQnVzRXZlbnRzPjtcbiAgcHJpdmF0ZSBtb2RlOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBhY3RpdmVTY2VuYXJpbzogU2NlbmFyaW9JZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNvbXBsZXRlZFNldDogU2V0PFNjZW5hcmlvSWQ+ID0gbmV3IFNldCgpO1xuXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB2aWduZXR0ZU92ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIHBpbkxheWVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBwaW5zOiBNYXBQaW5WaXN1YWxbXSA9IFtdO1xuICBwcml2YXRlIGFtYmllbnRNb3RlczogQXJyYXk8e1xuICAgIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgICB2eDogbnVtYmVyO1xuICAgIHZ5OiBudW1iZXI7XG4gICAgcGhhc2U6IG51bWJlcjtcbiAgfT4gPSBbXTtcblxuICBwcml2YXRlIGJnUmVjdCA9IHsgeDogMCwgeTogMCwgd2lkdGg6IDEyODAsIGhlaWdodDogNzIwIH07XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihidXM6IEV2ZW50RW1pdHRlcjxTY2VuZUJ1c0V2ZW50cz4pIHtcbiAgICBzdXBlcih7IGtleTogJ0F0bGFzU2NlbmUnIH0pO1xuICAgIHRoaXMuYnVzID0gYnVzO1xuICB9XG5cbiAgaW5pdCgpOiB2b2lkIHtcbiAgICB0aGlzLnBpbnMgPSBbXTtcbiAgICB0aGlzLmFtYmllbnRNb3RlcyA9IFtdO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29tbXVuaXR5X21hcCcsICdhc3NldHMvYmFja2dyb3VuZHMvY29tbXVuaXR5X21hcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JnX2tpdGNoZW4nLCAnYXNzZXRzL2JhY2tncm91bmRzL2JnX2tpdGNoZW4ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19jb3VydCcsICdhc3NldHMvYmFja2dyb3VuZHMvYmdfY291cnQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ190b3duaGFsbCcsICdhc3NldHMvYmFja2dyb3VuZHMvYmdfdG93bmhhbGwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjaGFyX2dyYW5kbWEnLCAnYXNzZXRzL3Nwcml0ZXMvY2hhcl9ncmFuZG1hLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2hhcl9wZWVyJywgJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfcGVlci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NoYXJfY291bmNpbCcsICdhc3NldHMvc3ByaXRlcy9jaGFyX2NvdW5jaWwucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5jcmVhdGVQYXJ0aWNsZVRleHR1cmUoKTtcblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjb21tdW5pdHlfbWFwJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLnZpZ25ldHRlT3ZlcmxheSA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0LCAweDFlMmQ0MCwgMC4xMilcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNSk7XG5cbiAgICB0aGlzLmNyZWF0ZUFtYmllbnRNb3RlcygpO1xuICAgIHRoaXMucGluTGF5ZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMuY3JlYXRlTWFwUGlucygpO1xuXG4gICAgdGhpcy5sYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuc3luY1Zpc3VhbE1vZGUoKTtcblxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnNjZW5lIHx8ICF0aGlzLmJnSW1hZ2UpIHJldHVybjtcbiAgICAgIHRoaXMubGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgICAgdGhpcy5yZXNpemVIYW5kbGVyID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idXMuZW1pdCgnc2NlbmU6cmVhZHknKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlUGFydGljbGVUZXh0dXJlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRleHR1cmVzLmV4aXN0cygnYnVyc3Rfc3BhcmsnKSkgcmV0dXJuO1xuICAgIGNvbnN0IGNhbnZhc1RleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCdidXJzdF9zcGFyaycsIDI0LCAyNCk7XG4gICAgaWYgKCFjYW52YXNUZXgpIHJldHVybjtcbiAgICBjb25zdCBjdHggPSBjYW52YXNUZXguZ2V0Q29udGV4dCgpO1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMTIsIDEyLCAyLCAxMiwgMTIsIDEyKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsMjU1LDI1NSwxKScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoMjU1LDI0OCwyMjUsMC45KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwyNTUsMjU1LDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIDI0LCAyNCk7XG4gICAgY2FudmFzVGV4LnJlZnJlc2goKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQW1iaWVudE1vdGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbG9ycyA9IFsweGZhZjRlOCwgMHhlMGE4MmUsIDB4ZTg3YTVkLCAweDg5YzJhNV07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyMDsgaSsrKSB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oMCwgTWF0aC5tYXgoNDAwLCB0aGlzLnNjYWxlLndpZHRoKSksXG4gICAgICAgICAgUGhhc2VyLk1hdGguQmV0d2VlbigwLCBNYXRoLm1heCg0MDAsIHRoaXMuc2NhbGUuaGVpZ2h0KSksXG4gICAgICAgICAgUGhhc2VyLk1hdGguQmV0d2VlbigyLCA1KSxcbiAgICAgICAgICBjb2xvcnNbaSAlIGNvbG9ycy5sZW5ndGhdLFxuICAgICAgICAgIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjI1LCAwLjU1KVxuICAgICAgICApXG4gICAgICAgIC5zZXREZXB0aCg2KTtcbiAgICAgIHRoaXMuYW1iaWVudE1vdGVzLnB1c2goe1xuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTEwLCAxNCksXG4gICAgICAgIHZ5OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTEyLCAtNCksXG4gICAgICAgIHBoYXNlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZU1hcFBpbnMoKTogdm9pZCB7XG4gICAgY29uc3QgY29sb3JNYXA6IFJlY29yZDxTY2VuYXJpb0lkLCBudW1iZXI+ID0ge1xuICAgICAga2l0Y2hlbjogMHhjODVhMzIsXG4gICAgICBjb3VydDogMHg1YThmNzYsXG4gICAgICB0b3duaGFsbDogMHgxZTJkNDBcbiAgICB9O1xuXG4gICAgZm9yIChjb25zdCBpZCBvZiBTQ0VOQVJJT19PUkRFUikge1xuICAgICAgY29uc3QgZGF0YSA9IFNDRU5BUklPU1tpZF07XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCk7XG5cbiAgICAgIGNvbnN0IHB1bHNlUmluZyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCAzOCwgY29sb3JNYXBbaWRdLCAwLjI4KTtcbiAgICAgIGNvbnN0IHNoYWRvdyA9IHRoaXMuYWRkLmVsbGlwc2UoMCwgMzgsIDQ4LCAxNCwgMHgxZTJkNDAsIDAuMzIpO1xuXG4gICAgICAvLyBQaW4gdGVhcmRyb3AgLyBtZWRhbGxpb24gYmFja2luZ1xuICAgICAgY29uc3Qgb3V0ZXJCYWRnZSA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCAzMiwgMHhmYWY0ZTgsIDEpO1xuICAgICAgb3V0ZXJCYWRnZS5zZXRTdHJva2VTdHlsZSg0LCBjb2xvck1hcFtpZF0sIDEpO1xuXG4gICAgICBjb25zdCBwb3J0cmFpdCA9IHRoaXMuYWRkLmltYWdlKDAsIDEsIGRhdGEucG9ydHJhaXRLZXkpLnNldERpc3BsYXlTaXplKDU0LCA1NCk7XG4gICAgICBjb25zdCBtYXNrU2hhcGUgPSB0aGlzLm1ha2UuZ3JhcGhpY3MoeyB4OiAwLCB5OiAwIH0pO1xuICAgICAgbWFza1NoYXBlLmZpbGxDaXJjbGUoMCwgMCwgMjYpO1xuXG4gICAgICAvLyBDbGVhbiByb3VuZGVkIGxhYmVsIHBsYXRlIGJlbG93IHBpblxuICAgICAgY29uc3QgbGFiZWxCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBsYWJlbFcgPSAxNDg7XG4gICAgICBjb25zdCBsYWJlbEggPSAzODtcbiAgICAgIGxhYmVsQmcuZmlsbFN0eWxlKDB4ZmFmNGU4LCAwLjk2KTtcbiAgICAgIGxhYmVsQmcubGluZVN0eWxlKDIuNSwgY29sb3JNYXBbaWRdLCAxKTtcbiAgICAgIGxhYmVsQmcuZmlsbFJvdW5kZWRSZWN0KC1sYWJlbFcgLyAyLCAzNCwgbGFiZWxXLCBsYWJlbEgsIDEyKTtcbiAgICAgIGxhYmVsQmcuc3Ryb2tlUm91bmRlZFJlY3QoLWxhYmVsVyAvIDIsIDM0LCBsYWJlbFcsIGxhYmVsSCwgMTIpO1xuXG4gICAgICBjb25zdCB0aXRsZVR4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDQ0LCBkYXRhLnNob3J0TmFtZSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnIzFFMkQ0MCcsXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgICBjb25zdCBzdWJUeHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCA2MSwgZGF0YS5yZWdpc3RlckxhYmVsLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgY29sb3I6IGRhdGEuYWNjZW50Q29sb3IsXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgICAvLyBDaGVja21hcmsgYmFkZ2UgKHNob3duIHdoZW4gc2NlbmFyaW8gY29tcGxldGVkKVxuICAgICAgY29uc3QgY2hlY2tCYWRnZSA9IHRoaXMuYWRkLmNvbnRhaW5lcigyNCwgLTI0KTtcbiAgICAgIGNvbnN0IGNoZWNrQ2lyY2xlID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDEyLCAweDVhOGY3NiwgMSkuc2V0U3Ryb2tlU3R5bGUoMiwgMHhmYWY0ZTgsIDEpO1xuICAgICAgY29uc3QgY2hlY2tUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgJ1x1MjcxMycsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJWYXJlbGEgUm91bmRcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNGQUY0RTgnXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgY2hlY2tCYWRnZS5hZGQoW2NoZWNrQ2lyY2xlLCBjaGVja1RleHRdKTtcbiAgICAgIGNoZWNrQmFkZ2Uuc2V0VmlzaWJsZSh0aGlzLmNvbXBsZXRlZFNldC5oYXMoaWQpKTtcblxuICAgICAgLy8gSW50ZXJhY3RpdmUgaGl0IHpvbmUgY292ZXJpbmcgbWVkYWxsaW9uICsgbGFiZWxcbiAgICAgIGNvbnN0IGhpdEFyZWEgPSB0aGlzLmFkZFxuICAgICAgICAucmVjdGFuZ2xlKDAsIDE4LCAxNTIsIDExNCwgMHgwMDAwMDAsIDAuMDAxKVxuICAgICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuXG4gICAgICBoaXRBcmVhLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBjb250YWluZXIsXG4gICAgICAgICAgc2NhbGU6IDEuMDgsXG4gICAgICAgICAgZHVyYXRpb246IDE0MCxcbiAgICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0J1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgICAgaGl0QXJlYS5vbigncG9pbnRlcm91dCcsICgpID0+IHtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBjb250YWluZXIsXG4gICAgICAgICAgc2NhbGU6IDEuMCxcbiAgICAgICAgICBkdXJhdGlvbjogMTQwLFxuICAgICAgICAgIGVhc2U6ICdTaW5lLmVhc2VPdXQnXG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gICAgICBoaXRBcmVhLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ21hcCcpIHtcbiAgICAgICAgICB0aGlzLmJ1cy5lbWl0KCdtYXA6c2VsZWN0JywgaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgY29udGFpbmVyLmFkZChbc2hhZG93LCBwdWxzZVJpbmcsIG91dGVyQmFkZ2UsIHBvcnRyYWl0LCBsYWJlbEJnLCB0aXRsZVR4dCwgc3ViVHh0LCBjaGVja0JhZGdlLCBoaXRBcmVhXSk7XG4gICAgICB0aGlzLnBpbkxheWVyLmFkZChjb250YWluZXIpO1xuXG4gICAgICB0aGlzLnBpbnMucHVzaCh7XG4gICAgICAgIGlkLFxuICAgICAgICBjb250YWluZXIsXG4gICAgICAgIHB1bHNlUmluZyxcbiAgICAgICAgY2hlY2tCYWRnZSxcbiAgICAgICAgYmFzZVk6IDBcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRNb2RlKG1vZGU6IFNjcmVlbk1vZGUsIHNjZW5hcmlvSWQ6IFNjZW5hcmlvSWQgfCBudWxsLCBjb21wbGV0ZWQ6IFNjZW5hcmlvSWRbXSk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5hY3RpdmVTY2VuYXJpbyA9IHNjZW5hcmlvSWQ7XG4gICAgdGhpcy5jb21wbGV0ZWRTZXQgPSBuZXcgU2V0KGNvbXBsZXRlZCk7XG4gICAgdGhpcy5zeW5jVmlzdWFsTW9kZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVmlzdWFsTW9kZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCAhdGhpcy5waW5MYXllcikgcmV0dXJuO1xuXG4gICAgY29uc3QgdGFyZ2V0VGV4ID1cbiAgICAgIHRoaXMubW9kZSA9PT0gJ3NjZW5hcmlvJyAmJiB0aGlzLmFjdGl2ZVNjZW5hcmlvXG4gICAgICAgID8gU0NFTkFSSU9TW3RoaXMuYWN0aXZlU2NlbmFyaW9dLmJnS2V5XG4gICAgICAgIDogJ2NvbW11bml0eV9tYXAnO1xuXG4gICAgaWYgKHRoaXMuYmdJbWFnZS50ZXh0dXJlLmtleSAhPT0gdGFyZ2V0VGV4ICYmIHRoaXMudGV4dHVyZXMuZXhpc3RzKHRhcmdldFRleCkpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRUZXh0dXJlKHRhcmdldFRleCk7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0QWxwaGEoMC43NSk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLmJnSW1hZ2UsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBkdXJhdGlvbjogMjgwLFxuICAgICAgICBlYXNlOiAnU2luZS5lYXNlT3V0J1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgY29uc3Qgc2hvd1BpbnMgPSB0aGlzLm1vZGUgPT09ICdtYXAnO1xuICAgIHRoaXMucGluTGF5ZXIuc2V0VmlzaWJsZShzaG93UGlucyk7XG5cbiAgICBmb3IgKGNvbnN0IHBpbiBvZiB0aGlzLnBpbnMpIHtcbiAgICAgIHBpbi5jaGVja0JhZGdlLnNldFZpc2libGUodGhpcy5jb21wbGV0ZWRTZXQuaGFzKHBpbi5pZCkpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdzY2VuYXJpbycpIHtcbiAgICAgIHRoaXMudmlnbmV0dGVPdmVybGF5LnNldEZpbGxTdHlsZSgweDFlMmQ0MCwgMC4yNCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudmlnbmV0dGVPdmVybGF5LnNldEZpbGxTdHlsZSgweDFlMmQ0MCwgMC4zNCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudmlnbmV0dGVPdmVybGF5LnNldEZpbGxTdHlsZSgweDFlMmQ0MCwgMC4wOCk7XG4gICAgfVxuXG4gICAgdGhpcy5sYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJCdXJzdChraW5kOiAnd2FybScgfCAnZ29sZCcgfCAnc2FnZScgPSAnd2FybScpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdidXJzdF9zcGFyaycpKSByZXR1cm47XG4gICAgY29uc3QgcGFsZXR0ZXM6IFJlY29yZDwnd2FybScgfCAnZ29sZCcgfCAnc2FnZScsIG51bWJlcltdPiA9IHtcbiAgICAgIHdhcm06IFsweGM4NWEzMiwgMHhlODdhNWQsIDB4ZTBhODJlLCAweGZhZjRlOF0sXG4gICAgICBnb2xkOiBbMHhlMGE4MmUsIDB4ZjZkMzY1LCAweGZhZjRlOCwgMHhjODVhMzJdLFxuICAgICAgc2FnZTogWzB4NWE4Zjc2LCAweDg5YzJhNSwgMHhlMGE4MmUsIDB4ZmFmNGU4XVxuICAgIH07XG4gICAgY29uc3QgY29sb3JzID0gcGFsZXR0ZXNba2luZF07XG4gICAgY29uc3QgY3ggPSB0aGlzLnNjYWxlLndpZHRoICogMC41O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5zY2FsZS5oZWlnaHQgKiAwLjM0O1xuXG4gICAgY29uc3QgZW1pdHRlciA9IHRoaXMuYWRkXG4gICAgICAucGFydGljbGVzKGN4LCBjeSwgJ2J1cnN0X3NwYXJrJywge1xuICAgICAgICBzcGVlZDogeyBtaW46IDExMCwgbWF4OiAzMjAgfSxcbiAgICAgICAgYW5nbGU6IHsgbWluOiAwLCBtYXg6IDM2MCB9LFxuICAgICAgICBzY2FsZTogeyBzdGFydDogMS4zNSwgZW5kOiAwIH0sXG4gICAgICAgIGFscGhhOiB7IHN0YXJ0OiAxLCBlbmQ6IDAgfSxcbiAgICAgICAgbGlmZXNwYW46IHsgbWluOiA2NTAsIG1heDogMTEwMCB9LFxuICAgICAgICBncmF2aXR5WTogMTYwLFxuICAgICAgICB0aW50OiBjb2xvcnMsXG4gICAgICAgIHF1YW50aXR5OiAyOCxcbiAgICAgICAgZW1pdHRpbmc6IGZhbHNlXG4gICAgICB9KVxuICAgICAgLnNldERlcHRoKDI1KTtcblxuICAgIGVtaXR0ZXIuZXhwbG9kZSgyOCk7XG4gICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDEyMDAsICgpID0+IHtcbiAgICAgIGVtaXR0ZXIuZGVzdHJveSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCB3aWR0aCA8PSAwIHx8IGhlaWdodCA8PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCB0ZXhXID0gdGhpcy5iZ0ltYWdlLndpZHRoIHx8IDIwNDg7XG4gICAgY29uc3QgdGV4SCA9IHRoaXMuYmdJbWFnZS5oZWlnaHQgfHwgMTAyNDtcbiAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHdpZHRoIC8gdGV4VywgaGVpZ2h0IC8gdGV4SCk7XG4gICAgY29uc3QgZGlzcFcgPSB0ZXhXICogc2NhbGU7XG4gICAgY29uc3QgZGlzcEggPSB0ZXhIICogc2NhbGU7XG5cbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24od2lkdGggKiAwLjUsIGhlaWdodCAqIDAuNSk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldERpc3BsYXlTaXplKGRpc3BXLCBkaXNwSCk7XG5cbiAgICB0aGlzLmJnUmVjdCA9IHtcbiAgICAgIHg6IHdpZHRoICogMC41IC0gZGlzcFcgKiAwLjUsXG4gICAgICB5OiBoZWlnaHQgKiAwLjUgLSBkaXNwSCAqIDAuNSxcbiAgICAgIHdpZHRoOiBkaXNwVyxcbiAgICAgIGhlaWdodDogZGlzcEhcbiAgICB9O1xuXG4gICAgdGhpcy52aWduZXR0ZU92ZXJsYXkuc2V0UG9zaXRpb24od2lkdGggKiAwLjUsIGhlaWdodCAqIDAuNSk7XG4gICAgdGhpcy52aWduZXR0ZU92ZXJsYXkuc2V0U2l6ZSh3aWR0aCwgaGVpZ2h0KTtcblxuICAgIC8vIFBvc2l0aW9uIHRoZSAzIHBpbnMgY2xlYW5seSB3aXRoaW4gdmlzaWJsZSB2aWV3cG9ydCBib3VuZHNcbiAgICBjb25zdCBtYXJnaW5YID0gTWF0aC5taW4oOTIsIHdpZHRoICogMC4xNik7XG4gICAgY29uc3QgbWFyZ2luVG9wID0gOTY7XG4gICAgY29uc3QgbWFyZ2luQm90dG9tID0gMTA0O1xuICAgIGNvbnN0IHBpblNjYWxlID0gd2lkdGggPCA1NDAgPyAwLjgyIDogd2lkdGggPCA5MDAgPyAwLjkyIDogMS4wO1xuXG4gICAgZm9yIChjb25zdCBwaW4gb2YgdGhpcy5waW5zKSB7XG4gICAgICBjb25zdCBkYXRhID0gU0NFTkFSSU9TW3Bpbi5pZF07XG4gICAgICBjb25zdCByYXdYID0gdGhpcy5iZ1JlY3QueCArIGRhdGEubWFwWCAqIHRoaXMuYmdSZWN0LndpZHRoO1xuICAgICAgY29uc3QgcmF3WSA9IHRoaXMuYmdSZWN0LnkgKyBkYXRhLm1hcFkgKiB0aGlzLmJnUmVjdC5oZWlnaHQ7XG5cbiAgICAgIGNvbnN0IGNsYW1wZWRYID0gUGhhc2VyLk1hdGguQ2xhbXAocmF3WCwgbWFyZ2luWCwgd2lkdGggLSBtYXJnaW5YKTtcbiAgICAgIGNvbnN0IGNsYW1wZWRZID0gUGhhc2VyLk1hdGguQ2xhbXAocmF3WSwgbWFyZ2luVG9wLCBoZWlnaHQgLSBtYXJnaW5Cb3R0b20pO1xuXG4gICAgICBwaW4uYmFzZVkgPSBjbGFtcGVkWTtcbiAgICAgIHBpbi5jb250YWluZXIuc2V0UG9zaXRpb24oY2xhbXBlZFgsIGNsYW1wZWRZKTtcbiAgICAgIHBpbi5jb250YWluZXIuc2V0U2NhbGUocGluU2NhbGUpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSwgNTApIC8gMTAwMDtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICAvLyBHZW50bGUgcGluIGJvYmJpbmcgYW5kIHB1bHNlIHJpbmdzIG9uIHRoZSBDb21tdW5pdHkgTWFwXG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ21hcCcpIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5waW5zLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHBpbiA9IHRoaXMucGluc1tpXTtcbiAgICAgICAgY29uc3Qgd2F2ZSA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuNCArIGkgKiAxLjQpO1xuICAgICAgICBwaW4uY29udGFpbmVyLnkgPSBwaW4uYmFzZVkgKyB3YXZlICogNDtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAxICsgMC4yNCAqICgwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjEgKyBpKSk7XG4gICAgICAgIHBpbi5wdWxzZVJpbmcuc2V0U2NhbGUocHVsc2UpO1xuICAgICAgICBwaW4ucHVsc2VSaW5nLnNldEFscGhhKDAuMzYgLSAocHVsc2UgLSAxKSAqIDAuOSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRmxvYXRpbmcgd2FybSBzdW5saWdodCBtb3Rlc1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBmb3IgKGNvbnN0IG1vdGUgb2YgdGhpcy5hbWJpZW50TW90ZXMpIHtcbiAgICAgIG1vdGUuc3ByaXRlLnggKz0gKG1vdGUudnggKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKyBtb3RlLnBoYXNlKSAqIDYpICogZHQ7XG4gICAgICBtb3RlLnNwcml0ZS55ICs9IG1vdGUudnkgKiBkdDtcbiAgICAgIGlmIChtb3RlLnNwcml0ZS55IDwgLTEwKSB7XG4gICAgICAgIG1vdGUuc3ByaXRlLnkgPSBoICsgMTA7XG4gICAgICAgIG1vdGUuc3ByaXRlLnggPSBQaGFzZXIuTWF0aC5CZXR3ZWVuKDAsIE1hdGgubWF4KDEwMCwgdykpO1xuICAgICAgfVxuICAgICAgaWYgKG1vdGUuc3ByaXRlLnggPCAtMTApIG1vdGUuc3ByaXRlLnggPSB3ICsgMTA7XG4gICAgICBpZiAobW90ZS5zcHJpdGUueCA+IHcgKyAxMCkgbW90ZS5zcHJpdGUueCA9IC0xMDtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBESUFMRUNUX1JVTEVTLFxuICBHTE9TU0FSWV9URVJNUyxcbiAgU0NFTkFSSU9TLFxuICBTQ0VOQVJJT19PUkRFUixcbiAgVFVUT1JJQUxfU1RFUFNcbn0gZnJvbSAnLi4vZGF0YS9saW5ndWlzdGljcyc7XG5pbXBvcnQge1xuICBEaWFsb2d1ZUNob2ljZSxcbiAgRGlhbGVjdFJ1bGUsXG4gIEdsb3NzYXJ5VGVybSxcbiAgU2F2ZWRQcm9ncmVzcyxcbiAgU2NlbmFyaW9JZCxcbiAgU2NyZWVuTW9kZVxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgT3ZlcmxheUNhbGxiYWNrcyB7XG4gIG9uU3RhcnRGaWVsZHdvcms6ICgpID0+IHZvaWQ7XG4gIG9uRXhwbG9yZU1hcDogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RTY2VuYXJpbzogKGlkOiBTY2VuYXJpb0lkKSA9PiB2b2lkO1xuICBvbk9wZW5NYXA6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbiAgb25DaG9vc2VSZXNwb25zZTogKGNob2ljZTogRGlhbG9ndWVDaG9pY2UpID0+IHZvaWQ7XG4gIG9uQWR2YW5jZVR1cm46ICgpID0+IHZvaWQ7XG4gIG9uQ29sbGVjdFJ1bGU6IChydWxlSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25GaW5pc2hUdXRvcmlhbDogKCkgPT4gdm9pZDtcbiAgb25EaXNtaXNzQ29uY2VwdDogKGNvbmNlcHRJZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvblBsYXlBZ2FpbjogKCkgPT4gdm9pZDtcbiAgb25TZng6IChuYW1lOiAncG9wJyB8ICdjb21mb3J0JyB8ICdoaW50JyB8ICdub3RlYm9vaycgfCAndHJhbnNpdGlvbicgfCAnZmFuZmFyZScpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgT3ZlcmxheVJlbmRlclN0YXRlIHtcbiAgbW9kZTogU2NyZWVuTW9kZTtcbiAgYWN0aXZlU2NlbmFyaW86IFNjZW5hcmlvSWQgfCBudWxsO1xuICB0dXJuSW5kZXg6IG51bWJlcjtcbiAgY29tZm9ydDogbnVtYmVyO1xuICBwcm9ncmVzczogU2F2ZWRQcm9ncmVzcztcbiAgdHV0b3JpYWxTdGVwOiBudW1iZXI7IC8vIDAgPSBoaWRkZW4sIDEuLjMgPSBhY3RpdmUgc3RlcFxuICBhY3RpdmVGZWVkYmFjazoge1xuICAgIGNob2ljZTogRGlhbG9ndWVDaG9pY2U7XG4gICAgY2FuQWR2YW5jZTogYm9vbGVhbjtcbiAgfSB8IG51bGw7XG4gIGFjdGl2ZUNvbmNlcHRQb3B1cDogR2xvc3NhcnlUZXJtIHwgbnVsbDtcbiAgYWN0aXZlUnVsZVBvcHVwOiBEaWFsZWN0UnVsZSB8IG51bGw7XG4gIG5vdGVib29rT3BlbjogYm9vbGVhbjtcbiAgZ2xvc3NhcnlPcGVuOiBib29sZWFuO1xuICBtdXRlZDogYm9vbGVhbjtcbiAgc2NlbmVSZWFkeTogYm9vbGVhbjtcbn1cblxuZnVuY3Rpb24gZXNjYXBlSHRtbCh0ZXh0OiBzdHJpbmcpOiBzdHJpbmcge1xuICByZXR1cm4gdGV4dFxuICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xufVxuXG5leHBvcnQgY2xhc3MgT3ZlcmxheUNvbnRyb2xsZXIge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNiOiBPdmVybGF5Q2FsbGJhY2tzO1xuICBwcml2YXRlIGxhc3RTdGF0ZSE6IE92ZXJsYXlSZW5kZXJTdGF0ZTtcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCwgY2FsbGJhY2tzOiBPdmVybGF5Q2FsbGJhY2tzKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuYmluZERlbGVnYXRlZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRGVsZWdhdGVkRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMucm9vdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChldikgPT4ge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gKGV2LnRhcmdldCBhcyBIVE1MRWxlbWVudCB8IG51bGwpPy5jbG9zZXN0PEhUTUxFbGVtZW50PignW2RhdGEtYWN0aW9uXScpO1xuICAgICAgaWYgKCF0YXJnZXQpIHJldHVybjtcbiAgICAgIGNvbnN0IGFjdGlvbiA9IHRhcmdldC5kYXRhc2V0LmFjdGlvbjtcbiAgICAgIGlmICghYWN0aW9uKSByZXR1cm47XG5cbiAgICAgIHN3aXRjaCAoYWN0aW9uKSB7XG4gICAgICAgIGNhc2UgJ3N0YXJ0LWZpZWxkd29yayc6XG4gICAgICAgICAgdGhpcy5jYi5vblN0YXJ0RmllbGR3b3JrKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2V4cGxvcmUtbWFwJzpcbiAgICAgICAgICB0aGlzLmNiLm9uRXhwbG9yZU1hcCgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdvcGVuLW1hcCc6XG4gICAgICAgICAgdGhpcy5jYi5vbk9wZW5NYXAoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnc2VsZWN0LXNjZW5hcmlvJzoge1xuICAgICAgICAgIGNvbnN0IGlkID0gdGFyZ2V0LmRhdGFzZXQuc2NlbmFyaW8gYXMgU2NlbmFyaW9JZCB8IHVuZGVmaW5lZDtcbiAgICAgICAgICBpZiAoaWQpIHRoaXMuY2Iub25TZWxlY3RTY2VuYXJpbyhpZCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAndG9nZ2xlLW11dGUnOlxuICAgICAgICAgIHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3RvZ2dsZS1ub3RlYm9vayc6XG4gICAgICAgICAgdGhpcy5jYi5vblNmeCgncG9wJyk7XG4gICAgICAgICAgdGhpcy5zZXRNb2RhbFN0YXRlKCdub3RlYm9vaycsICF0aGlzLmxhc3RTdGF0ZS5ub3RlYm9va09wZW4pO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICd0b2dnbGUtZ2xvc3NhcnknOlxuICAgICAgICAgIHRoaXMuY2Iub25TZngoJ3BvcCcpO1xuICAgICAgICAgIHRoaXMuc2V0TW9kYWxTdGF0ZSgnZ2xvc3NhcnknLCAhdGhpcy5sYXN0U3RhdGUuZ2xvc3NhcnlPcGVuKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnY2xvc2UtbW9kYWxzJzpcbiAgICAgICAgICB0aGlzLmNiLm9uU2Z4KCdwb3AnKTtcbiAgICAgICAgICB0aGlzLmNsb3NlQWxsTW9kYWxzKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2NvbGxlY3QtcnVsZSc6IHtcbiAgICAgICAgICBjb25zdCBydWxlSWQgPSB0YXJnZXQuZGF0YXNldC5ydWxlSWQ7XG4gICAgICAgICAgaWYgKHJ1bGVJZCkgdGhpcy5jYi5vbkNvbGxlY3RSdWxlKHJ1bGVJZCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAnY2hvb3NlLXJlc3BvbnNlJzoge1xuICAgICAgICAgIGNvbnN0IGNob2ljZUlkID0gdGFyZ2V0LmRhdGFzZXQuY2hvaWNlSWQ7XG4gICAgICAgICAgaWYgKCFjaG9pY2VJZCB8fCAhdGhpcy5sYXN0U3RhdGUuYWN0aXZlU2NlbmFyaW8pIHJldHVybjtcbiAgICAgICAgICBjb25zdCB0dXJuID0gU0NFTkFSSU9TW3RoaXMubGFzdFN0YXRlLmFjdGl2ZVNjZW5hcmlvXS50dXJuc1t0aGlzLmxhc3RTdGF0ZS50dXJuSW5kZXhdO1xuICAgICAgICAgIGNvbnN0IGZvdW5kID0gdHVybj8uY2hvaWNlcy5maW5kKChjKSA9PiBjLmlkID09PSBjaG9pY2VJZCk7XG4gICAgICAgICAgaWYgKGZvdW5kKSB0aGlzLmNiLm9uQ2hvb3NlUmVzcG9uc2UoZm91bmQpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ2FkdmFuY2UtdHVybic6XG4gICAgICAgICAgdGhpcy5jYi5vbkFkdmFuY2VUdXJuKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3R1dG9yaWFsLW5leHQnOlxuICAgICAgICAgIHRoaXMuY2Iub25TZngoJ3BvcCcpO1xuICAgICAgICAgIGlmICh0aGlzLmxhc3RTdGF0ZS50dXRvcmlhbFN0ZXAgPCBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyKHtcbiAgICAgICAgICAgICAgLi4udGhpcy5sYXN0U3RhdGUsXG4gICAgICAgICAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy5sYXN0U3RhdGUudHV0b3JpYWxTdGVwICsgMVxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMuY2Iub25GaW5pc2hUdXRvcmlhbCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAndHV0b3JpYWwtc2tpcCc6XG4gICAgICAgICAgdGhpcy5jYi5vblNmeCgncG9wJyk7XG4gICAgICAgICAgdGhpcy5jYi5vbkZpbmlzaFR1dG9yaWFsKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2Rpc21pc3MtY29uY2VwdCc6IHtcbiAgICAgICAgICBjb25zdCBjb25jZXB0SWQgPSB0YXJnZXQuZGF0YXNldC5jb25jZXB0SWQ7XG4gICAgICAgICAgaWYgKGNvbmNlcHRJZCkgdGhpcy5jYi5vbkRpc21pc3NDb25jZXB0KGNvbmNlcHRJZCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgY2FzZSAnZGlzbWlzcy1ydWxlLXBvcHVwJzpcbiAgICAgICAgICB0aGlzLmNiLm9uU2Z4KCdwb3AnKTtcbiAgICAgICAgICB0aGlzLnJlbmRlcih7IC4uLnRoaXMubGFzdFN0YXRlLCBhY3RpdmVSdWxlUG9wdXA6IG51bGwgfSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3BsYXktYWdhaW4nOlxuICAgICAgICAgIHRoaXMuY2Iub25QbGF5QWdhaW4oKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0TW9kYWxTdGF0ZShraW5kOiAnbm90ZWJvb2snIHwgJ2dsb3NzYXJ5Jywgb3BlbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy5sYXN0U3RhdGUpIHJldHVybjtcbiAgICB0aGlzLnJlbmRlcih7XG4gICAgICAuLi50aGlzLmxhc3RTdGF0ZSxcbiAgICAgIG5vdGVib29rT3Blbjoga2luZCA9PT0gJ25vdGVib29rJyA/IG9wZW4gOiBmYWxzZSxcbiAgICAgIGdsb3NzYXJ5T3Blbjoga2luZCA9PT0gJ2dsb3NzYXJ5JyA/IG9wZW4gOiBmYWxzZVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjbG9zZUFsbE1vZGFscygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubGFzdFN0YXRlKSByZXR1cm47XG4gICAgdGhpcy5yZW5kZXIoe1xuICAgICAgLi4udGhpcy5sYXN0U3RhdGUsXG4gICAgICBub3RlYm9va09wZW46IGZhbHNlLFxuICAgICAgZ2xvc3NhcnlPcGVuOiBmYWxzZSxcbiAgICAgIGFjdGl2ZVJ1bGVQb3B1cDogbnVsbFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzdGF0ZTogT3ZlcmxheVJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0U3RhdGUgPSBzdGF0ZTtcbiAgICBjb25zdCB0b3RhbFJ1bGVzID0gT2JqZWN0LmtleXMoRElBTEVDVF9SVUxFUykubGVuZ3RoO1xuICAgIGNvbnN0IGZvdW5kUnVsZXMgPSBzdGF0ZS5wcm9ncmVzcy5kaXNjb3ZlcmVkUnVsZXMubGVuZ3RoO1xuXG4gICAgbGV0IGh0bWwgPSAnJztcblxuICAgIC8vIDEuIFRpdGxlIFNjcmVlbiBPdmVybGF5IChvdmVyIGxpdmUgYW5pbWF0ZWQgY29tbXVuaXR5IG1hcClcbiAgICBpZiAoc3RhdGUubW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgaHRtbCArPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1zY3JlZW5cIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIkNvZGUtU3dpdGNoIEF0bGFzIFRpdGxlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWNhcmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1leWVicm93XCI+U29jaW9saW5ndWlzdGljcyAmYW1wOyBSZWdpc3RlciBTdHVkaW88L2Rpdj5cbiAgICAgICAgICAgIDxoMSBjbGFzcz1cInRpdGxlLWhlYWRpbmdcIj5Db2RlLVN3aXRjaCBBdGxhczwvaDE+XG4gICAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXRhZ2xpbmVcIj5cbiAgICAgICAgICAgICAgRXZlcnkgZGlhbGVjdCBmb2xsb3dzIHNtYXJ0LCBjb25zaXN0ZW50IGdyYW1tYXIgcnVsZXNcdTIwMTRhbmQgPHN0cm9uZz5wcmVzdGlnZSBpcyBzb2NpYWwsIG5vdCBsaW5ndWlzdGljPC9zdHJvbmc+LlxuICAgICAgICAgICAgICBNYXAgcmVnaW9uYWwgRW5nbGlzaCBhY3Jvc3MgeW91ciBuZWlnaGJvcmhvb2QgYW5kIGNvZGUtc3dpdGNoIHNtb290aGx5IHdpdGhvdXQgbG9zaW5nIHlvdXIgYXV0aGVudGljIHZvaWNlIVxuICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXBpbGwtcm93XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbCBwaWxsLXdhcm1cIj5GYW1pbHkgV2FybXRoPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpbGwgcGlsbC1zYWdlXCI+UGVlciBCYW50ZXI8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbCBwaWxsLW5hdnlcIj5Gb3JtYWwgUHJlc2VudGF0aW9uPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYWN0aW9uc1wiPlxuICAgICAgICAgICAgICA8YnV0dG9uXG4gICAgICAgICAgICAgICAgY2xhc3M9XCJidG4gYnRuLXByaW1hcnkgYnRuLWxnXCJcbiAgICAgICAgICAgICAgICBkYXRhLWFjdGlvbj1cInN0YXJ0LWZpZWxkd29ya1wiXG4gICAgICAgICAgICAgICAgJHtzdGF0ZS5zY2VuZVJlYWR5ID8gJycgOiAnZGlzYWJsZWQnfVxuICAgICAgICAgICAgICA+XG4gICAgICAgICAgICAgICAgU3RhcnQgRmllbGR3b3JrXG4gICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uXG4gICAgICAgICAgICAgICAgY2xhc3M9XCJidG4gYnRuLXNlY29uZGFyeVwiXG4gICAgICAgICAgICAgICAgZGF0YS1hY3Rpb249XCJleHBsb3JlLW1hcFwiXG4gICAgICAgICAgICAgICAgJHtzdGF0ZS5zY2VuZVJlYWR5ID8gJycgOiAnZGlzYWJsZWQnfVxuICAgICAgICAgICAgICA+XG4gICAgICAgICAgICAgICAgRXhwbG9yZSBDb21tdW5pdHkgTWFwXG4gICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtZm9vdG5vdGVcIj5cbiAgICAgICAgICAgICAgSW50ZXJhY3RpdmUgRmFtaWx5IERpbm5lciBUdXRvcmlhbCAmYnVsbDsgRmllbGQgTm90ZWJvb2sgJmJ1bGw7IEsmbmRhc2g7MTIgJmFtcDsgUGFyZW50IEZyaWVuZGx5XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5yb290LmlubmVySFRNTCA9IGh0bWw7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gUGVyc2lzdGVudCBUb3AgSFVEIChNYXAsIFNjZW5hcmlvLCBDb21wbGV0ZSlcbiAgICBjb25zdCBhY3RpdmVEYXRhID0gc3RhdGUuYWN0aXZlU2NlbmFyaW8gPyBTQ0VOQVJJT1Nbc3RhdGUuYWN0aXZlU2NlbmFyaW9dIDogbnVsbDtcbiAgICBjb25zdCBjb21mb3J0UGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHN0YXRlLmNvbWZvcnQpKSk7XG4gICAgY29uc3QgbW9vZFRleHQgPVxuICAgICAgY29tZm9ydFBjdCA+PSA4MCA/ICdUaHJpdmluZyEnIDogY29tZm9ydFBjdCA+PSA1NSA/ICdXYXJtICYgQ29ubmVjdGVkJyA6ICdGaW5kaW5nIFJoeXRobSc7XG5cbiAgICBodG1sICs9IGBcbiAgICAgIDxoZWFkZXIgY2xhc3M9XCJodWQtYmFyXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtbGVmdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtbG9jYXRpb24tcGlsbFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtZG90XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7YWN0aXZlRGF0YSA/IGFjdGl2ZURhdGEuYWNjZW50Q29sb3IgOiAnI0M4NUEzMid9XCI+PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbG9jLXRleHRcIj4ke2FjdGl2ZURhdGEgPyBlc2NhcGVIdG1sKGFjdGl2ZURhdGEudGl0bGUpIDogJ0NvbW11bml0eSBNYXAnfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgc3RhdGUubW9kZSA9PT0gJ3NjZW5hcmlvJ1xuICAgICAgICAgICAgICA/IGBcbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21mb3J0LW1ldGVyLWJveFwiIGFyaWEtbGFiZWw9XCJDb21mb3J0IE1ldGVyICR7Y29tZm9ydFBjdH0gcGVyY2VudFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29tZm9ydC1sYWJlbC1yb3dcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbWZvcnQtdGl0bGVcIj5Db21mb3J0IE1ldGVyPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29tZm9ydC12YWx1ZVwiPiR7Y29tZm9ydFBjdH0lICZtaWRkb3Q7ICR7bW9vZFRleHR9PC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbWZvcnQtdHJhY2tcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29tZm9ydC1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke2NvbWZvcnRQY3R9JVwiPjwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIGBcbiAgICAgICAgICAgICAgOiBgXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXByb2dyZXNzLXBpbGxcIj5cbiAgICAgICAgICAgICAgU2NlbmFyaW9zOiA8c3Ryb25nPiR7c3RhdGUucHJvZ3Jlc3MuY29tcGxldGVkU2NlbmFyaW9zLmxlbmd0aH0vMzwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgYFxuICAgICAgICAgIH1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcmlnaHRcIj5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgc3RhdGUubW9kZSAhPT0gJ21hcCdcbiAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBkYXRhLWFjdGlvbj1cIm9wZW4tbWFwXCIgdGl0bGU9XCJDb21tdW5pdHkgTWFwXCI+TWFwPC9idXR0b24+YFxuICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgfVxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJodWQtYnRuIGh1ZC1idG4tZ29sZFwiIGRhdGEtYWN0aW9uPVwidG9nZ2xlLW5vdGVib29rXCIgdGl0bGU9XCJEaWFsZWN0IFJ1bGUgRmllbGQgTm90ZWJvb2tcIj5cbiAgICAgICAgICAgIE5vdGVib29rIDxzcGFuIGNsYXNzPVwiYmFkZ2UtY291bnRcIj4ke2ZvdW5kUnVsZXN9LyR7dG90YWxSdWxlc308L3NwYW4+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1nbG9zc2FyeVwiIHRpdGxlPVwiUGxhaW4tTGFuZ3VhZ2UgR2xvc3NhcnkgJmFtcDsgSGVscFwiPlxuICAgICAgICAgICAgR2xvc3NhcnlcbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWJ0biBodWQtYnRuLWljb25cIiBkYXRhLWFjdGlvbj1cInRvZ2dsZS1tdXRlXCIgYXJpYS1sYWJlbD1cIlRvZ2dsZSBBdWRpb1wiPlxuICAgICAgICAgICAgJHtzdGF0ZS5tdXRlZCA/ICdNdXRlZCcgOiAnU291bmQnfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvaGVhZGVyPlxuICAgIGA7XG5cbiAgICAvLyBEZXRlcm1pbmUgaWYgYSBmb2N1c2VkIG1vZGFsL3dpemFyZCBpcyBjdXJyZW50bHkgb3BlbiBzbyB3ZSBuZXZlciBvdmVybGFwIG9yIG9jY2x1ZGUgdW5kZXJseWluZyBjYXJkcyBvciB0aGUgdG9wIEhVRFxuICAgIGNvbnN0IGhhc01vZGFsID1cbiAgICAgIHN0YXRlLm1vZGUgPT09ICdjb21wbGV0ZScgfHxcbiAgICAgIHN0YXRlLm5vdGVib29rT3BlbiB8fFxuICAgICAgc3RhdGUuZ2xvc3NhcnlPcGVuIHx8XG4gICAgICBCb29sZWFuKHN0YXRlLmFjdGl2ZVJ1bGVQb3B1cCkgfHxcbiAgICAgIChzdGF0ZS50dXRvcmlhbFN0ZXAgPiAwICYmIHN0YXRlLnR1dG9yaWFsU3RlcCA8PSBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHx8XG4gICAgICBCb29sZWFuKHN0YXRlLmFjdGl2ZUNvbmNlcHRQb3B1cCAmJiBzdGF0ZS50dXRvcmlhbFN0ZXAgPT09IDApO1xuXG4gICAgLy8gMy4gQ29tbXVuaXR5IE1hcCBCb3R0b20gRG9jayAoY2xpY2thYmxlIHF1aWNrLWNhcmRzICsgaW5zdHJ1Y3Rpb24pXG4gICAgaWYgKCFoYXNNb2RhbCAmJiBzdGF0ZS5tb2RlID09PSAnbWFwJykge1xuICAgICAgaHRtbCArPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtYXAtZG9ja1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtYXAtZG9jay1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibWFwLWRvY2stdGl0bGVcIj5UYXAgYSBnbG93aW5nIHBpbiBvbiB0aGUgbWFwXHUyMDE0b3IgcGljayBhIGRlc3RpbmF0aW9uIGJlbG93Ojwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWFwLXF1aWNrLWdyaWRcIj5cbiAgICAgICAgICAgICR7U0NFTkFSSU9fT1JERVIubWFwKChpZCkgPT4ge1xuICAgICAgICAgICAgICBjb25zdCBzID0gU0NFTkFSSU9TW2lkXTtcbiAgICAgICAgICAgICAgY29uc3QgZG9uZSA9IHN0YXRlLnByb2dyZXNzLmNvbXBsZXRlZFNjZW5hcmlvcy5pbmNsdWRlcyhpZCk7XG4gICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm1hcC1xdWljay1jYXJkICR7ZG9uZSA/ICdpcy1kb25lJyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwic2VsZWN0LXNjZW5hcmlvXCIgZGF0YS1zY2VuYXJpbz1cIiR7aWR9XCI+XG4gICAgICAgICAgICAgICAgICA8aW1nIGNsYXNzPVwibWFwLXF1aWNrLWF2YXRhclwiIHNyYz1cIiR7cy5wb3J0cmFpdFBhdGh9XCIgYWx0PVwiJHtlc2NhcGVIdG1sKHMuc2hvcnROYW1lKX1cIiAvPlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1hcC1xdWljay1pbmZvXCI+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtYXAtcXVpY2stbmFtZVwiPiR7ZXNjYXBlSHRtbChzLnNob3J0TmFtZSl9ICR7ZG9uZSA/ICc8c3BhbiBjbGFzcz1cImRvbmUtdGFnXCI+XHUyNzEzIERvbmU8L3NwYW4+JyA6ICcnfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWFwLXF1aWNrLXJlZ1wiIHN0eWxlPVwiY29sb3I6JHtzLmFjY2VudENvbG9yfVwiPiR7ZXNjYXBlSHRtbChzLnJlZ2lzdGVyTGFiZWwpfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgIGA7XG4gICAgICAgICAgICB9KS5qb2luKCcnKX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIC8vIDQuIFNjZW5hcmlvIERpYWxvZ3VlICYgRGlwbG9tYWN5L1JlZ2lzdGVyIFRhYmxlXG4gICAgaWYgKCFoYXNNb2RhbCAmJiBzdGF0ZS5tb2RlID09PSAnc2NlbmFyaW8nICYmIGFjdGl2ZURhdGEpIHtcbiAgICAgIGNvbnN0IHR1cm4gPSBhY3RpdmVEYXRhLnR1cm5zW3N0YXRlLnR1cm5JbmRleF07XG4gICAgICBpZiAodHVybikge1xuICAgICAgICBjb25zdCBydWxlID0gdHVybi5kaXNjb3ZlcmFibGVSdWxlSWQgPyBESUFMRUNUX1JVTEVTW3R1cm4uZGlzY292ZXJhYmxlUnVsZUlkXSA6IG51bGw7XG4gICAgICAgIGNvbnN0IHJ1bGVDb2xsZWN0ZWQgPSBydWxlID8gc3RhdGUucHJvZ3Jlc3MuZGlzY292ZXJlZFJ1bGVzLmluY2x1ZGVzKHJ1bGUuaWQpIDogZmFsc2U7XG4gICAgICAgIGNvbnN0IHByb21wdEh0bWwgPSB0aGlzLmZvcm1hdFByb21wdFdpdGhSdWxlKHR1cm4ucHJvbXB0LCBydWxlLCBydWxlQ29sbGVjdGVkKTtcblxuICAgICAgICBodG1sICs9IGBcbiAgICAgICAgICA8bWFpbiBjbGFzcz1cInRhYmxlLXN0YWdlXCI+XG4gICAgICAgICAgICA8c2VjdGlvbiBjbGFzcz1cImRpYWxvZ3VlLXRhYmxlXCIgYXJpYS1sYWJlbD1cIlJlZ2lzdGVyIERpYWxvZ3VlIFRhYmxlXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0YWJsZS10b3Atcm93XCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNwZWFrZXItY2FyZFwiPlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBvcnRyYWl0LWZyYW1lXCIgc3R5bGU9XCJib3JkZXItY29sb3I6JHthY3RpdmVEYXRhLmFjY2VudENvbG9yfVwiPlxuICAgICAgICAgICAgICAgICAgICA8aW1nIHNyYz1cIiR7dHVybi5wb3J0cmFpdFBhdGh9XCIgYWx0PVwiJHtlc2NhcGVIdG1sKHR1cm4uc3BlYWtlck5hbWUpfVwiIC8+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzcGVha2VyLW1ldGFcIj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNwZWFrZXItbmFtZVwiPiR7ZXNjYXBlSHRtbCh0dXJuLnNwZWFrZXJOYW1lKX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNwZWFrZXItcm9sZVwiPiR7ZXNjYXBlSHRtbCh0dXJuLnNwZWFrZXJSb2xlKX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWdpc3Rlci1jb21wYXNzXCI+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInJlZ2lzdGVyLWJhZGdlXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7YWN0aXZlRGF0YS5hY2NlbnRDb2xvcn1cIj5cbiAgICAgICAgICAgICAgICAgICAgJHtlc2NhcGVIdG1sKGFjdGl2ZURhdGEucmVnaXN0ZXJMYWJlbCl9XG4gICAgICAgICAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInR1cm4tY291bnRlclwiPkV4Y2hhbmdlICR7c3RhdGUudHVybkluZGV4ICsgMX0gb2YgJHthY3RpdmVEYXRhLnR1cm5zLmxlbmd0aH08L3NwYW4+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzcGVlY2gtYnViYmxlXCI+XG4gICAgICAgICAgICAgICAgPHAgY2xhc3M9XCJzcGVlY2gtdGV4dFwiPiR7cHJvbXB0SHRtbH08L3A+XG4gICAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICAgIHJ1bGVcbiAgICAgICAgICAgICAgICAgICAgPyBgXG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicnVsZS1zdHJpcFwiPlxuICAgICAgICAgICAgICAgICAgICA8YnV0dG9uXG4gICAgICAgICAgICAgICAgICAgICAgY2xhc3M9XCJydWxlLWNvbGxlY3QtYnRuICR7cnVsZUNvbGxlY3RlZCA/ICdpcy1jb2xsZWN0ZWQnIDogJyd9XCJcbiAgICAgICAgICAgICAgICAgICAgICBkYXRhLWFjdGlvbj1cImNvbGxlY3QtcnVsZVwiXG4gICAgICAgICAgICAgICAgICAgICAgZGF0YS1ydWxlLWlkPVwiJHtydWxlLmlkfVwiXG4gICAgICAgICAgICAgICAgICAgID5cbiAgICAgICAgICAgICAgICAgICAgICAke1xuICAgICAgICAgICAgICAgICAgICAgICAgcnVsZUNvbGxlY3RlZFxuICAgICAgICAgICAgICAgICAgICAgICAgICA/IGBcdTI3MTMgUnVsZSBMb2dnZWQ6ICR7ZXNjYXBlSHRtbChydWxlLnRpdGxlKX1gXG4gICAgICAgICAgICAgICAgICAgICAgICAgIDogYFRhcCBoaWdobGlnaHRlZCBcIiR7ZXNjYXBlSHRtbChydWxlLmhpZ2hsaWdodFBocmFzZSl9XCIgb3IgY2xpY2sgaGVyZSB0byBsb2cgRGlhbGVjdCBSdWxlIWBcbiAgICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgYFxuICAgICAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYXVkaWVuY2UtY3VlXCI+JHtlc2NhcGVIdG1sKHR1cm4uYXVkaWVuY2VDdWUpfTwvZGl2PlxuXG4gICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgc3RhdGUuYWN0aXZlRmVlZGJhY2tcbiAgICAgICAgICAgICAgICAgID8gdGhpcy5yZW5kZXJGZWVkYmFja0Jhbm5lcihzdGF0ZS5hY3RpdmVGZWVkYmFjay5jaG9pY2UsIHN0YXRlLmFjdGl2ZUZlZWRiYWNrLmNhbkFkdmFuY2UsIHJ1bGUsIHJ1bGVDb2xsZWN0ZWQpXG4gICAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlcy1ncmlkICR7c3RhdGUuYWN0aXZlRmVlZGJhY2s/LmNhbkFkdmFuY2UgPyAnaXMtbG9ja2VkJyA6ICcnfVwiPlxuICAgICAgICAgICAgICAgICR7dHVybi5jaG9pY2VzXG4gICAgICAgICAgICAgICAgICAubWFwKChjaG9pY2UpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHN0YXRlLmFjdGl2ZUZlZWRiYWNrPy5jaG9pY2UuaWQgPT09IGNob2ljZS5pZDtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY2xzID0gaXNTZWxlY3RlZFxuICAgICAgICAgICAgICAgICAgICAgID8gY2hvaWNlLmlzTWF0Y2hcbiAgICAgICAgICAgICAgICAgICAgICAgID8gJ2Nob2ljZS1jYXJkIGlzLW1hdGNoJ1xuICAgICAgICAgICAgICAgICAgICAgICAgOiAnY2hvaWNlLWNhcmQgaXMtaGludCdcbiAgICAgICAgICAgICAgICAgICAgICA6ICdjaG9pY2UtY2FyZCc7XG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgICAgICAgICAgPGJ1dHRvblxuICAgICAgICAgICAgICAgICAgICAgICAgY2xhc3M9XCIke2Nsc31cIlxuICAgICAgICAgICAgICAgICAgICAgICAgZGF0YS1hY3Rpb249XCJjaG9vc2UtcmVzcG9uc2VcIlxuICAgICAgICAgICAgICAgICAgICAgICAgZGF0YS1jaG9pY2UtaWQ9XCIke2Nob2ljZS5pZH1cIlxuICAgICAgICAgICAgICAgICAgICAgICAgJHtzdGF0ZS5hY3RpdmVGZWVkYmFjaz8uY2FuQWR2YW5jZSA/ICdkaXNhYmxlZCcgOiAnJ31cbiAgICAgICAgICAgICAgICAgICAgICA+XG4gICAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWhlYWRlclwiPlxuICAgICAgICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNob2ljZS10b25lLWNoaXBcIj4ke2VzY2FwZUh0bWwoY2hvaWNlLnRvbmVMYWJlbCl9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWJvZHlcIj4ke2VzY2FwZUh0bWwoY2hvaWNlLnRleHQpfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICBgO1xuICAgICAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L3NlY3Rpb24+XG4gICAgICAgICAgPC9tYWluPlxuICAgICAgICBgO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIEZvY3VzZWQgTW9kYWwgU3RhZ2UgKGtlZXBzIFRvcCBIVUQgdW5vYnN0cnVjdGVkICYgYnJpZ2h0LCB6ZXJvIG92ZXJsYXBwaW5nIHRleHQhKVxuICAgIGlmIChoYXNNb2RhbCkge1xuICAgICAgbGV0IG1vZGFsQ29udGVudCA9ICcnO1xuICAgICAgaWYgKHN0YXRlLm5vdGVib29rT3Blbikge1xuICAgICAgICBtb2RhbENvbnRlbnQgPSB0aGlzLnJlbmRlck5vdGVib29rQ2FyZChzdGF0ZS5wcm9ncmVzcy5kaXNjb3ZlcmVkUnVsZXMpO1xuICAgICAgfSBlbHNlIGlmIChzdGF0ZS5nbG9zc2FyeU9wZW4pIHtcbiAgICAgICAgbW9kYWxDb250ZW50ID0gdGhpcy5yZW5kZXJHbG9zc2FyeUNhcmQoKTtcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUuYWN0aXZlUnVsZVBvcHVwKSB7XG4gICAgICAgIGNvbnN0IHIgPSBzdGF0ZS5hY3RpdmVSdWxlUG9wdXA7XG4gICAgICAgIG1vZGFsQ29udGVudCA9IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBydWxlLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIkRpYWxlY3QgUnVsZSBEaXNjb3ZlcmVkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPkZpZWxkIE5vdGVib29rIEVudHJ5IExvZ2dlZCEgJmJ1bGw7ICR7ZXNjYXBlSHRtbChyLnZhcmlldHkpfTwvZGl2PlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2VzY2FwZUh0bWwoci50aXRsZSl9PC9oMj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJxdW90ZS1ib3hcIj4ke2VzY2FwZUh0bWwoci5leGFtcGxlUXVvdGUpfTwvZGl2PlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+PHN0cm9uZz5Db25zaXN0ZW50IEdyYW1tYXIgUnVsZTo8L3N0cm9uZz4gJHtlc2NhcGVIdG1sKHIucGxhaW5SdWxlKX08L3A+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXhhbXBsZS1jYWxsb3V0XCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+TGluZ3Vpc3QgSW5zaWdodDo8L3N0cm9uZz4gJHtlc2NhcGVIdG1sKHIud2h5SXRNYXR0ZXJzKX1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwiZGlzbWlzcy1ydWxlLXBvcHVwXCI+QXdlc29tZSEgQmFjayB0byBDb252ZXJzYXRpb248L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfSBlbHNlIGlmIChzdGF0ZS50dXRvcmlhbFN0ZXAgPiAwICYmIHN0YXRlLnR1dG9yaWFsU3RlcCA8PSBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgICAgY29uc3QgdCA9IFRVVE9SSUFMX1NURVBTW3N0YXRlLnR1dG9yaWFsU3RlcCAtIDFdO1xuICAgICAgICBjb25zdCBpc0xhc3QgPSBzdGF0ZS50dXRvcmlhbFN0ZXAgPT09IFRVVE9SSUFMX1NURVBTLmxlbmd0aDtcbiAgICAgICAgbW9kYWxDb250ZW50ID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIHdpemFyZC1jYXJkXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJJbnRlcmFjdGl2ZSBUdXRvcmlhbFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIndpemFyZC10b3BcIj5cbiAgICAgICAgICAgICAgPGltZyBjbGFzcz1cIndpemFyZC1hdmF0YXJcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9jaGFyX2dyYW5kbWEucG5nXCIgYWx0PVwiR3JhbmRtYSBNYWVcIiAvPlxuICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aXphcmQtYmFkZ2VcIj4ke2VzY2FwZUh0bWwodC5iYWRnZSl9PC9kaXY+XG4gICAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2VzY2FwZUh0bWwodC50aXRsZSl9PC9oMj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPiR7ZXNjYXBlSHRtbCh0LmJvZHkpfTwvcD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aXphcmQtZG90c1wiPlxuICAgICAgICAgICAgICAke1RVVE9SSUFMX1NURVBTLm1hcChcbiAgICAgICAgICAgICAgICAocykgPT4gYDxzcGFuIGNsYXNzPVwidy1kb3QgJHtzLnN0ZXAgPT09IHQuc3RlcCA/ICdhY3RpdmUnIDogJyd9XCI+PC9zcGFuPmBcbiAgICAgICAgICAgICAgKS5qb2luKCcnKX1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwidHV0b3JpYWwtbmV4dFwiPlxuICAgICAgICAgICAgICAgICR7aXNMYXN0ID8gJ1N0YXJ0IEZhbWlseSBEaW5uZXIhJyA6ICdOZXh0IFRpcCBcdTIxOTInfVxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tZ2hvc3RcIiBkYXRhLWFjdGlvbj1cInR1dG9yaWFsLXNraXBcIj5Ta2lwIFR1dG9yaWFsPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH0gZWxzZSBpZiAoc3RhdGUuYWN0aXZlQ29uY2VwdFBvcHVwKSB7XG4gICAgICAgIGNvbnN0IGMgPSBzdGF0ZS5hY3RpdmVDb25jZXB0UG9wdXA7XG4gICAgICAgIG1vZGFsQ29udGVudCA9IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBjb25jZXB0LWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIk5ldyBDb25jZXB0OiAke2VzY2FwZUh0bWwoYy50ZXJtKX1cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1leWVicm93XCI+TmV3IENvbmNlcHQgRGlzY292ZXJlZCAmYnVsbDsgJHtlc2NhcGVIdG1sKGMuc2hvcnRUYWcpfTwvZGl2PlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2VzY2FwZUh0bWwoYy50ZXJtKX08L2gyPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtlc2NhcGVIdG1sKGMucGxhaW5EZWZpbml0aW9uKX08L3A+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXhhbXBsZS1jYWxsb3V0XCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+RXZlcnlkYXkgRXhhbXBsZTo8L3N0cm9uZz4gJHtlc2NhcGVIdG1sKGMuZXZlcnlkYXlFeGFtcGxlKX1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJ0aXAtbGluZVwiPjxzdHJvbmc+V2h5IGl0IG1hdHRlcnM6PC9zdHJvbmc+ICR7ZXNjYXBlSHRtbChjLnJlYWxXb3JsZFRpcCl9PC9wPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwiZGlzbWlzcy1jb25jZXB0XCIgZGF0YS1jb25jZXB0LWlkPVwiJHtjLmlkfVwiPlxuICAgICAgICAgICAgICAgIEdvdCBJdCEgKFNhdmVkIHRvIEdsb3NzYXJ5KVxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfSBlbHNlIGlmIChzdGF0ZS5tb2RlID09PSAnY29tcGxldGUnKSB7XG4gICAgICAgIG1vZGFsQ29udGVudCA9IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBjZWxlYnJhdGlvbi1jYXJkXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJBdGxhcyBDb21wbGV0ZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5Db21tdW5pdHkgRmllbGR3b3JrIENvbXBsZXRlITwvZGl2PlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5NYXN0ZXIgQ29kZS1Td2l0Y2ggU29jaW9saW5ndWlzdDwvaDI+XG4gICAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgICAgICAgWW91IG5hdmlnYXRlZCA8c3Ryb25nPkZhbWlseSBXYXJtdGg8L3N0cm9uZz4sIDxzdHJvbmc+UGVlciBCYW50ZXI8L3N0cm9uZz4sIGFuZCA8c3Ryb25nPkZvcm1hbCBQcmVzZW50YXRpb248L3N0cm9uZz5cbiAgICAgICAgICAgICAgd2l0aG91dCBldmVyIGxvc2luZyB5b3VyIGF1dGhlbnRpYyB2b2ljZVx1MjAxNGFuZCBwcm92ZWQgdGhhdCBldmVyeSByZWdpb25hbCBkaWFsZWN0IGZvbGxvd3MgcmVhbCwgcnVsZS1nb3Zlcm5lZCBncmFtbWFyIVxuICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXRzLXN1bW1hcnktZ3JpZFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1udW1cIj4ke2ZvdW5kUnVsZXN9LyR7dG90YWxSdWxlc308L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1sYmxcIj5EaWFsZWN0IFJ1bGVzIE1hcHBlZDwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtbnVtXCI+JHtzdGF0ZS5wcm9ncmVzcy5jb21wbGV0ZWRTY2VuYXJpb3MubGVuZ3RofS8zPC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtbGJsXCI+UmVnaXN0ZXJzIE1hc3RlcmVkPC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1udW1cIj4ke3N0YXRlLnByb2dyZXNzLnRvdGFsU2NvcmV9PC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtbGJsXCI+QXRsYXMgU2NvcmU8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBkYXRhLWFjdGlvbj1cIm9wZW4tbWFwXCI+S2VlcCBFeHBsb3JpbmcgTWFwPC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXNlY29uZGFyeVwiIGRhdGEtYWN0aW9uPVwidG9nZ2xlLW5vdGVib29rXCI+UmV2aWV3IEZpZWxkIE5vdGVib29rPC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLWdob3N0XCIgZGF0YS1hY3Rpb249XCJwbGF5LWFnYWluXCI+U3RhcnQgRnJlc2ggUnVuPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH1cblxuICAgICAgaHRtbCArPSBgPG1haW4gY2xhc3M9XCJzdGFnZS1tb2RhbC13cmFwXCI+JHttb2RhbENvbnRlbnR9PC9tYWluPmA7XG4gICAgfVxuXG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGh0bWw7XG4gIH1cblxuICBwcml2YXRlIGZvcm1hdFByb21wdFdpdGhSdWxlKFxuICAgIHByb21wdDogc3RyaW5nLFxuICAgIHJ1bGU6IERpYWxlY3RSdWxlIHwgbnVsbCxcbiAgICBjb2xsZWN0ZWQ6IGJvb2xlYW5cbiAgKTogc3RyaW5nIHtcbiAgICBjb25zdCBzYWZlUHJvbXB0ID0gZXNjYXBlSHRtbChwcm9tcHQpO1xuICAgIGlmICghcnVsZSkgcmV0dXJuIHNhZmVQcm9tcHQ7XG5cbiAgICBjb25zdCBlc2NhcGVkUGhyYXNlID0gZXNjYXBlSHRtbChydWxlLmhpZ2hsaWdodFBocmFzZSk7XG4gICAgY29uc3QgaWR4ID0gc2FmZVByb21wdC50b0xvd2VyQ2FzZSgpLmluZGV4T2YoZXNjYXBlZFBocmFzZS50b0xvd2VyQ2FzZSgpKTtcbiAgICBpZiAoaWR4ID09PSAtMSkgcmV0dXJuIHNhZmVQcm9tcHQ7XG5cbiAgICBjb25zdCBiZWZvcmUgPSBzYWZlUHJvbXB0LnNsaWNlKDAsIGlkeCk7XG4gICAgY29uc3QgbWF0Y2hlZCA9IHNhZmVQcm9tcHQuc2xpY2UoaWR4LCBpZHggKyBlc2NhcGVkUGhyYXNlLmxlbmd0aCk7XG4gICAgY29uc3QgYWZ0ZXIgPSBzYWZlUHJvbXB0LnNsaWNlKGlkeCArIGVzY2FwZWRQaHJhc2UubGVuZ3RoKTtcblxuICAgIHJldHVybiBgJHtiZWZvcmV9PGJ1dHRvbiBjbGFzcz1cImRpYWxlY3QtaGlnaGxpZ2h0ICR7Y29sbGVjdGVkID8gJ2lzLWNvbGxlY3RlZCcgOiAnJ31cIiBkYXRhLWFjdGlvbj1cImNvbGxlY3QtcnVsZVwiIGRhdGEtcnVsZS1pZD1cIiR7cnVsZS5pZH1cIiB0aXRsZT1cIlRhcCB0byBpbnNwZWN0ICZhbXA7IGxvZyB0aGlzIGRpYWxlY3QgZ3JhbW1hciBydWxlXCI+JHttYXRjaGVkfTwvYnV0dG9uPiR7YWZ0ZXJ9YDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRmVlZGJhY2tCYW5uZXIoXG4gICAgY2hvaWNlOiBEaWFsb2d1ZUNob2ljZSxcbiAgICBjYW5BZHZhbmNlOiBib29sZWFuLFxuICAgIHJ1bGU6IERpYWxlY3RSdWxlIHwgbnVsbCxcbiAgICBydWxlQ29sbGVjdGVkOiBib29sZWFuXG4gICk6IHN0cmluZyB7XG4gICAgaWYgKGNob2ljZS5pc01hdGNoKSB7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stYmFubmVyIGlzLXN1Y2Nlc3NcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stY29udGVudFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLXRpdGxlXCI+XHUyNzI4ICR7ZXNjYXBlSHRtbChjaG9pY2UucmVhY3Rpb25UaXRsZSl9ICgrJHtjaG9pY2UuY29tZm9ydERlbHRhfSUgQ29tZm9ydCk8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay10ZXh0XCI+JHtlc2NhcGVIdG1sKGNob2ljZS5yZWFjdGlvblRleHQpfTwvZGl2PlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgY2hvaWNlLmxpbmd1aXN0aWNOb3RlXG4gICAgICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cImZlZWRiYWNrLW5vdGVcIj4ke2VzY2FwZUh0bWwoY2hvaWNlLmxpbmd1aXN0aWNOb3RlKX08L2Rpdj5gXG4gICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1hY3Rpb25zXCI+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBydWxlICYmICFydWxlQ29sbGVjdGVkXG4gICAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tZ29sZC1zbVwiIGRhdGEtYWN0aW9uPVwiY29sbGVjdC1ydWxlXCIgZGF0YS1ydWxlLWlkPVwiJHtydWxlLmlkfVwiPkxvZyBcIiR7ZXNjYXBlSHRtbChydWxlLmhpZ2hsaWdodFBocmFzZSl9XCI8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgY2FuQWR2YW5jZVxuICAgICAgICAgICAgICAgID8gYDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBkYXRhLWFjdGlvbj1cImFkdmFuY2UtdHVyblwiPkNvbnRpbnVlIFx1MjE5MjwvYnV0dG9uPmBcbiAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJhbm5lciBpcy1oaW50XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1jb250ZW50XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLXRpdGxlXCI+XHVEODNEXHVEQ0FDICR7ZXNjYXBlSHRtbChjaG9pY2UucmVhY3Rpb25UaXRsZSl9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLXRleHRcIj4ke2VzY2FwZUh0bWwoY2hvaWNlLnJlYWN0aW9uVGV4dCl9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTm90ZWJvb2tDYXJkKGRpc2NvdmVyZWRJZHM6IHN0cmluZ1tdKTogc3RyaW5nIHtcbiAgICBjb25zdCBhbGxSdWxlcyA9IE9iamVjdC52YWx1ZXMoRElBTEVDVF9SVUxFUyk7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIG1vZGFsLXdpZGVcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIlNvY2lvbGluZ3Vpc3QgRmllbGQgTm90ZWJvb2tcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlci1yb3dcIj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5SZWFsLVdvcmxkIFNvY2lvbGluZ3Vpc3QgVG9vbDwvZGl2PlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5EaWFsZWN0IFJ1bGUgRmllbGQgTm90ZWJvb2sgKCR7ZGlzY292ZXJlZElkcy5sZW5ndGh9LyR7YWxsUnVsZXMubGVuZ3RofSk8L2gyPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLWdob3N0IGJ0bi1zbVwiIGRhdGEtYWN0aW9uPVwiY2xvc2UtbW9kYWxzXCI+Q2xvc2UgXHUyNzE1PC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLXN1YlwiPlxuICAgICAgICAgIEV2ZXJ5IHJlZ2lvbmFsIEVuZ2xpc2ggdmFyaWV0eSBoYXMgY29uc2lzdGVudCwgcHJlZGljdGFibGUgZ3JhbW1hciBydWxlcy4gVGFwIGhpZ2hsaWdodGVkIHBocmFzZXMgZHVyaW5nIGNvbnZlcnNhdGlvbnMgdG8gbG9nIGFsbCAke2FsbFJ1bGVzLmxlbmd0aH0gcnVsZXMhXG4gICAgICAgIDwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm5vdGVib29rLWdyaWRcIj5cbiAgICAgICAgICAke2FsbFJ1bGVzXG4gICAgICAgICAgICAubWFwKChydWxlKSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IGZvdW5kID0gZGlzY292ZXJlZElkcy5pbmNsdWRlcyhydWxlLmlkKTtcbiAgICAgICAgICAgICAgY29uc3QgbG9jTmFtZSA9IFNDRU5BUklPU1tydWxlLnNjZW5hcmlvSWRdLnNob3J0TmFtZTtcbiAgICAgICAgICAgICAgaWYgKCFmb3VuZCkge1xuICAgICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibmItZW50cnkgaXMtbG9ja2VkXCI+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJuYi12YXJpZXR5XCI+JHtlc2NhcGVIdG1sKGxvY05hbWUpfSAmYnVsbDsgVW5kaXNjb3ZlcmVkIFJ1bGU8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm5iLXRpdGxlXCI+Pz8/ICgke2VzY2FwZUh0bWwocnVsZS52YXJpZXR5KX0pPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwibmItdGV4dFwiPlZpc2l0IDxzdHJvbmc+JHtlc2NhcGVIdG1sKGxvY05hbWUpfTwvc3Ryb25nPiBhbmQgdGFwIHRoZSBnbG93aW5nIHBocmFzZSBpbiBkaWFsb2d1ZSB0byB1bmNvdmVyIHRoaXMgZ3JhbW1hdGljYWwgcnVsZS48L3A+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICBgO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm5iLWVudHJ5IGlzLWZvdW5kXCI+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibmItdmFyaWV0eVwiPlx1MjcxMyAke2VzY2FwZUh0bWwocnVsZS52YXJpZXR5KX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJuYi10aXRsZVwiPiR7ZXNjYXBlSHRtbChydWxlLnRpdGxlKX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJuYi1xdW90ZVwiPiR7ZXNjYXBlSHRtbChydWxlLmV4YW1wbGVRdW90ZSl9PC9kaXY+XG4gICAgICAgICAgICAgICAgICA8cCBjbGFzcz1cIm5iLXRleHRcIj48c3Ryb25nPlJ1bGU6PC9zdHJvbmc+ICR7ZXNjYXBlSHRtbChydWxlLnBsYWluUnVsZSl9PC9wPlxuICAgICAgICAgICAgICAgICAgPHAgY2xhc3M9XCJuYi13aHlcIj4ke2VzY2FwZUh0bWwocnVsZS53aHlJdE1hdHRlcnMpfTwvcD5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgYDtcbiAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyR2xvc3NhcnlDYXJkKCk6IHN0cmluZyB7XG4gICAgY29uc3QgdGVybXMgPSBPYmplY3QudmFsdWVzKEdMT1NTQVJZX1RFUk1TKTtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgbW9kYWwtd2lkZVwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLWxhYmVsPVwiUGxhaW4tTGFuZ3VhZ2UgR2xvc3NhcnlcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlci1yb3dcIj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5LJm5kYXNoOzEyICZhbXA7IFBhcmVudCBGcmllbmRseSBHdWlkZTwvZGl2PlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5Tb2Npb2xpbmd1aXN0aWNzIEdsb3NzYXJ5PC9oMj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1naG9zdCBidG4tc21cIiBkYXRhLWFjdGlvbj1cImNsb3NlLW1vZGFsc1wiPkNsb3NlIFx1MjcxNTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWdyaWRcIj5cbiAgICAgICAgICAke3Rlcm1zXG4gICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAodCkgPT4gYFxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktZW50cnlcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2wtaGVhZFwiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbC10ZXJtXCI+JHtlc2NhcGVIdG1sKHQudGVybSl9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbC10YWdcIj4ke2VzY2FwZUh0bWwodC5zaG9ydFRhZyl9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwiZ2wtZGVmXCI+JHtlc2NhcGVIdG1sKHQucGxhaW5EZWZpbml0aW9uKX08L3A+XG4gICAgICAgICAgICAgICAgPHAgY2xhc3M9XCJnbC1leFwiPjxzdHJvbmc+RXhhbXBsZTo8L3N0cm9uZz4gJHtlc2NhcGVIdG1sKHQuZXZlcnlkYXlFeGFtcGxlKX08L3A+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgYFxuICAgICAgICAgICAgKVxuICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtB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QUFLO0FBQUEsVUFDekM7QUFBQSxRQUNGO0FBQUEsUUFDQSxPQUFPLE1BQU07QUFDWCxlQUFLLEtBQUssS0FBSyxNQUFNO0FBQUEsUUFDdkI7QUFBQSxRQUNBLFFBQVEsTUFBTTtBQUNaLGVBQUssS0FBSyxLQUFLLEtBQUs7QUFBQSxRQUN0QjtBQUFBLFFBQ0EsU0FBUyxNQUFNLEtBQUssY0FBYztBQUFBLFFBQ2xDLGVBQWUsQ0FBQyxPQUFtQixLQUFLLGNBQWMsRUFBRTtBQUFBLE1BQzFEO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxpQkFBZSxZQUEyQjtBQUN4QyxRQUFJO0FBQ0YsVUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE9BQU87QUFDMUMsY0FBTSxRQUFRLEtBQUs7QUFBQSxVQUNqQixTQUFTLE1BQU07QUFBQSxVQUNmLElBQUksUUFBUSxDQUFDLFlBQVksV0FBVyxTQUFTLElBQUksQ0FBQztBQUFBLFFBQ3BELENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUVBLFVBQU0sV0FBVyxNQUFNLFVBQWdDLFVBQVUsSUFBSTtBQUNyRSxVQUFNLFdBQVcsaUJBQWlCLFFBQVE7QUFDMUMsUUFBSSxtQkFBbUIsUUFBUTtBQUFBLEVBQ2pDO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
