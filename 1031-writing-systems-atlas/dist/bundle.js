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

  // ../tmp/pf-build-phaser-shim-41Uyrp/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-41Uyrp/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/atlasAudio.ts
  var AtlasAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "writing_systems_atlas_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_atlas.mp3",
        route: "assets/audio/sfx_route.wav",
        correct: "assets/audio/sfx_correct.wav",
        wrong: "assets/audio/sfx_wrong.wav",
        guide: "assets/audio/sfx_guide.wav",
        outage: "assets/audio/sfx_outage.wav",
        shift_clear: "assets/audio/sfx_shift_clear.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    toggleMute() {
      this.mgr.unlock();
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    playRoute() {
      this.mgr.playSfx("route", { volume: 0.65, jitter: 0.06 });
    }
    playCorrect(streak = 1) {
      const rate = Math.min(1.22, 0.96 + Math.min(streak, 8) * 0.03);
      this.mgr.playSfx("correct", { volume: 0.78, rate });
    }
    playWrong() {
      this.mgr.playSfx("wrong", { volume: 0.72 });
    }
    playGuide() {
      this.mgr.playSfx("guide", { volume: 0.58 });
    }
    playOutage() {
      this.mgr.playSfx("outage", { volume: 0.75 });
    }
    playShiftClear() {
      this.mgr.playSfx("shift_clear", { volume: 0.8 });
    }
    /**
     * Synthesizes a distinct, musical acoustic signature for each of the 5 writing systems
     * on the shared AudioContext -> sfxGain bus so power-outage sorting works cleanly by ear.
     */
    playScriptCue(family) {
      if (this.mgr.isMuted()) return;
      const ctx = this.mgr.context;
      const dest = this.mgr.sfxGain;
      if (!ctx || !dest) return;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {
        });
      }
      const now = ctx.currentTime + 0.02;
      const scheduleTone = (startOffset, freq, dur, type, peakGain) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(1e-4, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + startOffset + dur);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + dur + 0.02);
      };
      switch (family) {
        case "logogram":
          scheduleTone(0, 261.63, 0.58, "sine", 0.34);
          scheduleTone(0, 392, 0.52, "triangle", 0.22);
          scheduleTone(0, 523.25, 0.44, "sine", 0.16);
          break;
        case "syllabary":
          scheduleTone(0, 523.25, 0.12, "triangle", 0.28);
          scheduleTone(0.14, 587.33, 0.12, "triangle", 0.28);
          scheduleTone(0.28, 659.25, 0.12, "triangle", 0.28);
          scheduleTone(0.42, 783.99, 0.14, "triangle", 0.25);
          break;
        case "abjad":
          scheduleTone(0, 293.66, 0.09, "sawtooth", 0.16);
          scheduleTone(0.19, 349.23, 0.09, "sawtooth", 0.16);
          scheduleTone(0.38, 440, 0.11, "sawtooth", 0.16);
          break;
        case "abugida":
          scheduleTone(0, 220, 0.56, "triangle", 0.22);
          scheduleTone(0.08, 659.25, 0.14, "sine", 0.2);
          scheduleTone(0.22, 880, 0.16, "sine", 0.22);
          scheduleTone(0.36, 783.99, 0.16, "sine", 0.18);
          break;
        case "alphabet":
          scheduleTone(0, 329.63, 0.11, "sine", 0.22);
          scheduleTone(0.11, 523.25, 0.11, "sine", 0.24);
          scheduleTone(0.24, 392, 0.11, "sine", 0.22);
          scheduleTone(0.35, 659.25, 0.13, "sine", 0.24);
          break;
      }
    }
  };

  // src/scenes/AtlasScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/scripts.ts
  var SCRIPT_FAMILIES = {
    logogram: {
      id: "logogram",
      name: "Logograms",
      shortName: "Logogram",
      keyNumber: 1,
      colorHex: "#b83b2e",
      colorInt: 12073774,
      emblem: "\u5B57",
      tagline: "Meaning + Sound Blocks",
      plainDefinition: "Each character encodes a whole word or meaningful unit (morpheme) together with its sound\u2014like Chinese Hanzi.",
      realWorldExample: "Chinese Hanzi & Japanese Kanji",
      anatomyExample: "\u5C71 (sh\u0101n = mountain) \xB7 \u4F60\u597D (n\u01D0 h\u01CEo = hello)",
      anatomyNote: "One compact square block carries both a core meaning and a spoken syllable, rather than spelling out individual A-B-C letters.",
      acousticDescription: "Deep resonant bell chord \u2014 meaning and sound fused in one unified strike.",
      sortingTip: "Look for dense, balanced square characters where just 1\u20134 blocks hold a full greeting or city name."
    },
    syllabary: {
      id: "syllabary",
      name: "Syllabaries",
      shortName: "Syllabary",
      keyNumber: 2,
      colorHex: "#2b4b7a",
      colorInt: 2837370,
      emblem: "\u304B",
      tagline: "Whole Syllable Signs",
      plainDefinition: "Each symbol stands for one complete spoken syllable (like ka, ki, ku, or sa), not a single consonant or vowel\u2014like Japanese Kana.",
      realWorldExample: "Japanese Hiragana & Katakana, Cherokee",
      anatomyExample: "\u3055 + \u304F + \u3089  \u2192  sa-ku-ra (cherry blossom)",
      anatomyNote: 'You cannot split \u3055 (sa) into a separate "s" piece and "a" piece\u2014the whole brushstroke is the syllable "sa".',
      acousticDescription: "Crisp, even wooden beats \u2014 one steady pulse per syllable (ka-ki-ku).",
      sortingTip: "Watch for flowing Hiragana or crisp angular Katakana where every character equals one spoken beat."
    },
    abjad: {
      id: "abjad",
      name: "Abjads",
      shortName: "Abjad",
      keyNumber: 3,
      colorHex: "#2b6f5c",
      colorInt: 2846556,
      emblem: "\u0633",
      tagline: "Consonant Skeletons",
      plainDefinition: "Letters mainly write the consonants, while short vowels are left out or shown with tiny optional marks\u2014like Arabic and Hebrew.",
      realWorldExample: "Arabic & Hebrew scripts (read right-to-left)",
      anatomyExample: "\u0633\u0644\u0627\u0645  \u2192  s-l-\u0101-m  (sal\u0101m = peace / hello)",
      anatomyNote: 'Think of reading "WTR" as "water"\u2014fluent readers fill in the short vowels from context and root patterns!',
      acousticDescription: "Dry plucked consonant root strokes with airy pauses where short vowels are omitted.",
      sortingTip: "Spot flowing connected Arabic or squared Hebrew letters built around a strong consonant skeleton."
    },
    abugida: {
      id: "abugida",
      name: "Abugidas",
      shortName: "Abugida",
      keyNumber: 4,
      colorHex: "#6d3d68",
      colorInt: 7159144,
      emblem: "\u0915",
      tagline: "Consonant Core + Vowel Marks",
      plainDefinition: 'Every consonant letter already includes a default vowel ("a"), and small diacritic marks attach above, below, or beside it to change the vowel.',
      realWorldExample: "Devanagari (Hindi/Sanskrit), Burmese, Ge\u02BDez",
      anatomyExample: "\u0915 (ka) \u2192 \u0915\u093F (ki) \u2192 \u0915\u0941 (ku) \xB7 \u0928\u092E\u0938\u094D\u0924\u0947 (namaste)",
      anatomyNote: "Unlike an alphabet, the vowel isn\u2019t a full standalone letter\u2014it orbits the consonant core like a satellite mark!",
      acousticDescription: "Warm drone core with bright orbiting grace-note chimes representing attached vowel diacritics.",
      sortingTip: "Look for Devanagari\u2019s top connecting bar (shirorekha) or rounded Burmese loops with orbiting vowel hooks."
    },
    alphabet: {
      id: "alphabet",
      name: "Alphabets",
      shortName: "Alphabet",
      keyNumber: 5,
      colorHex: "#b56528",
      colorInt: 11887912,
      emblem: "A",
      tagline: "Separate Consonants & Vowels",
      plainDefinition: "Consonants and vowels each get their own equal, independent letters arranged side-by-side\u2014like Latin, Greek, and Cyrillic.",
      realWorldExample: "Latin (English/Spanish), Greek, Cyrillic, Hangul",
      anatomyExample: "P - a - r - i - s  (5 equal C & V letters)",
      anatomyNote: "Every consonant and every vowel sits on the baseline as its own standalone character.",
      acousticDescription: "Clear alternating paired tones \u2014 separate consonant and vowel notes side by side.",
      sortingTip: "Every vowel (A, E, I, O, U) has its own full-sized letter right next to the consonants."
    }
  };
  var FAMILY_ORDER = [
    "logogram",
    "syllabary",
    "abjad",
    "abugida",
    "alphabet"
  ];
  var WORD_ENTRIES = [
    // --- LOGOGRAMS (Chinese Hanzi) ---
    {
      id: "logo_nihao",
      family: "logogram",
      scriptText: "\u4F60\u597D",
      pronunciation: "n\u01D0 h\u01CEo",
      meaning: 'Hello (lit. "you good")',
      language: "Mandarin Chinese",
      category: "greeting",
      structureHint: "2 meaning+sound blocks",
      outageHint: '2 unified meaning-blocks: "you" + "good"',
      hazard: "none",
      minShift: 1
    },
    {
      id: "logo_beijing",
      family: "logogram",
      scriptText: "\u5317\u4EAC",
      pronunciation: "B\u011Bij\u012Bng",
      meaning: 'Beijing (lit. "North Capital")',
      language: "Mandarin Chinese",
      category: "place",
      structureHint: "2 meaning+sound blocks",
      outageHint: '2 meaning-blocks: "north" + "capital"',
      hazard: "none",
      minShift: 1
    },
    {
      id: "logo_shanghai",
      family: "logogram",
      scriptText: "\u4E0A\u6D77",
      pronunciation: "Sh\xE0ngh\u01CEi",
      meaning: 'Shanghai (lit. "Upon the Sea")',
      language: "Mandarin Chinese",
      category: "place",
      structureHint: "2 meaning+sound blocks",
      outageHint: '2 meaning-blocks: "upon" + "sea"',
      hazard: "none",
      minShift: 1
    },
    {
      id: "logo_xiexie",
      family: "logogram",
      scriptText: "\u8C22\u8C22",
      pronunciation: "xi\xE8xie",
      meaning: "Thank you",
      language: "Mandarin Chinese",
      category: "greeting",
      structureHint: "2 repeated meaning blocks",
      outageHint: "Doubled meaning-block for gratitude",
      hazard: "none",
      minShift: 1
    },
    {
      id: "logo_zhongguo",
      family: "logogram",
      scriptText: "\u4E2D\u56FD",
      pronunciation: "Zh\u014Dnggu\xF3",
      meaning: 'China (lit. "Middle Kingdom")',
      language: "Mandarin Chinese",
      category: "place",
      structureHint: "2 meaning+sound blocks",
      outageHint: '2 meaning-blocks: "center" + "nation"',
      hazard: "none",
      minShift: 1
    },
    {
      id: "logo_kafei_loan",
      family: "logogram",
      scriptText: "\u5496\u5561",
      pronunciation: "k\u0101f\u0113i",
      meaning: "Coffee (loanword in Hanzi)",
      language: "Mandarin Chinese",
      category: "word",
      structureHint: "2 Hanzi blocks (mouth radical)",
      outageHint: 'Sounds like "coffee", encoded in 2 meaning-sound blocks',
      hazard: "loanword",
      hazardNote: 'Loanword alert! It sounds like "coffee", but it is written using Chinese Logograms (Hanzi)!',
      minShift: 2
    },
    {
      id: "logo_tokyo_kanji",
      family: "logogram",
      scriptText: "\u6771\u4EAC",
      pronunciation: "T\u014Dky\u014D",
      meaning: 'Tokyo (lit. "East Capital")',
      language: "Japanese Kanji",
      category: "place",
      structureHint: "2 Kanji meaning blocks",
      outageHint: 'Japanese city written in 2 Kanji meaning-blocks ("east" + "capital")',
      hazard: "false_cognate",
      hazardNote: "Tricky! Tokyo is in Japan, but \u6771+\u4EAC are Kanji Logograms (not Kana syllabary)!",
      minShift: 3
    },
    // --- ALPHABETS (Latin & Greek/Cyrillic examples) ---
    {
      id: "alpha_hello",
      family: "alphabet",
      scriptText: "Hello",
      pronunciation: "he-lo",
      meaning: "Hello",
      language: "English (Latin)",
      category: "greeting",
      structureHint: "5 separate C & V letters",
      outageHint: "5 individual consonant & vowel letters side by side",
      hazard: "none",
      minShift: 1
    },
    {
      id: "alpha_paris",
      family: "alphabet",
      scriptText: "Paris",
      pronunciation: "pa-ris",
      meaning: "Paris (Capital of France)",
      language: "French (Latin)",
      category: "place",
      structureHint: "5 separate C & V letters",
      outageHint: "C-V-C-V-C separate equal letters",
      hazard: "none",
      minShift: 1
    },
    {
      id: "alpha_hola",
      family: "alphabet",
      scriptText: "Hola",
      pronunciation: "o-la",
      meaning: "Hello",
      language: "Spanish (Latin)",
      category: "greeting",
      structureHint: "4 separate C & V letters",
      outageHint: "4 individual baseline letters (H-o-l-a)",
      hazard: "none",
      minShift: 1
    },
    {
      id: "alpha_athens",
      family: "alphabet",
      scriptText: "\u0391\u03B8\u03AE\u03BD\u03B1",
      pronunciation: "A-th\xED-na",
      meaning: "Athens (Capital of Greece)",
      language: "Greek Alphabet",
      category: "place",
      structureHint: "5 separate Greek C & V letters",
      outageHint: "Greek alphabet: separate letters for A, th, i, n, a",
      hazard: "none",
      minShift: 1
    },
    {
      id: "alpha_nairobi",
      family: "alphabet",
      scriptText: "Nairobi",
      pronunciation: "nai-ro-bi",
      meaning: "Nairobi (Capital of Kenya)",
      language: "Swahili / English (Latin)",
      category: "place",
      structureHint: "7 separate C & V letters",
      outageHint: "7 standalone consonant and vowel letters",
      hazard: "none",
      minShift: 1
    },
    {
      id: "alpha_sushi_loan",
      family: "alphabet",
      scriptText: "Sushi",
      pronunciation: "su-shi",
      meaning: "Sushi (Japanese word in Latin)",
      language: "English (Latin)",
      category: "word",
      structureHint: "5 separate Latin letters",
      outageHint: "Borrowed from Japanese, spelled with 5 separate C & V letters",
      hazard: "loanword",
      hazardNote: 'Loanword alert! "Sushi" is a Japanese word, but here it is spelled with the Latin Alphabet!',
      minShift: 2
    },
    {
      id: "alpha_safari_loan",
      family: "alphabet",
      scriptText: "Safari",
      pronunciation: "sa-fa-ri",
      meaning: "Journey (Swahili/Arabic origin in Latin)",
      language: "English (Latin)",
      category: "word",
      structureHint: "6 separate Latin letters",
      outageHint: "Borrowed word spelled with equal C-V-C-V-C-V letters",
      hazard: "loanword",
      hazardNote: "Loanword alert! Originated from Arabic/Swahili, but written here in the Latin Alphabet!",
      minShift: 3
    },
    // --- SYLLABARIES (Japanese Hiragana & Katakana) ---
    {
      id: "syl_konnichiwa",
      family: "syllabary",
      scriptText: "\u3053\u3093\u306B\u3061\u306F",
      pronunciation: "ko-n-ni-chi-wa",
      meaning: "Hello / Good afternoon",
      language: "Japanese Hiragana",
      category: "greeting",
      structureHint: "5 whole-syllable Kana signs",
      outageHint: "5 even syllable pulses: ko-n-ni-chi-wa",
      hazard: "none",
      minShift: 2
    },
    {
      id: "syl_sakura",
      family: "syllabary",
      scriptText: "\u3055\u304F\u3089",
      pronunciation: "sa-ku-ra",
      meaning: "Cherry blossom",
      language: "Japanese Hiragana",
      category: "word",
      structureHint: "3 whole-syllable signs (sa+ku+ra)",
      outageHint: "3 even syllable beats: sa \xB7 ku \xB7 ra",
      hazard: "none",
      minShift: 2
    },
    {
      id: "syl_osaka",
      family: "syllabary",
      scriptText: "\u304A\u304A\u3055\u304B",
      pronunciation: "o-o-sa-ka",
      meaning: "Osaka (City in Japan)",
      language: "Japanese Hiragana",
      category: "place",
      structureHint: "4 whole-syllable Kana signs",
      outageHint: "4 steady syllable signs: o \xB7 o \xB7 sa \xB7 ka",
      hazard: "none",
      minShift: 2
    },
    {
      id: "syl_arigato",
      family: "syllabary",
      scriptText: "\u3042\u308A\u304C\u3068\u3046",
      pronunciation: "a-ri-ga-to-u",
      meaning: "Thank you",
      language: "Japanese Hiragana",
      category: "greeting",
      structureHint: "5 whole-syllable Kana signs",
      outageHint: "5 even syllable pulses: a-ri-ga-to-u",
      hazard: "none",
      minShift: 2
    },
    {
      id: "syl_kohi_loan",
      family: "syllabary",
      scriptText: "\u30B3\u30FC\u30D2\u30FC",
      pronunciation: "k\u014D-h\u012B",
      meaning: "Coffee (loanword in Katakana)",
      language: "Japanese Katakana",
      category: "word",
      structureHint: "Katakana syllable signs",
      outageHint: 'Loanword "coffee" encoded as Japanese Katakana syllable beats',
      hazard: "loanword",
      hazardNote: 'Loanword alert! "K\u014Dh\u012B" sounds like English "coffee", but Katakana is a Syllabary!',
      minShift: 2
    },
    {
      id: "syl_tokyo_kana",
      family: "syllabary",
      scriptText: "\u3068\u3046\u304D\u3087\u3046",
      pronunciation: "to-u-kyo-u",
      meaning: "Tokyo (spelled in Hiragana)",
      language: "Japanese Hiragana",
      category: "place",
      structureHint: "4 Hiragana syllable signs",
      outageHint: "City name spelled purely in Hiragana syllable beats",
      hazard: "false_cognate",
      hazardNote: "Look closely! Unlike \u6771\u4EAC (Kanji Logogram), \u3068\u3046\u304D\u3087\u3046 uses Hiragana Syllabary signs!",
      minShift: 3
    },
    // --- ABJADS (Arabic & Hebrew) ---
    {
      id: "abj_salam",
      family: "abjad",
      scriptText: "\u0633\u0644\u0627\u0645",
      pronunciation: "s-l-\u0101-m (sal\u0101m)",
      meaning: "Peace / Hello",
      language: "Arabic",
      category: "greeting",
      structureHint: "Consonant root s-l-m",
      outageHint: "Consonant skeleton S-L-M (short vowels omitted)",
      hazard: "none",
      minShift: 3
    },
    {
      id: "abj_cairo",
      family: "abjad",
      scriptText: "\u0627\u0644\u0642\u0627\u0647\u0631\u0629",
      pronunciation: "al-q-h-r-h (Al-Q\u0101hira)",
      meaning: "Cairo (Capital of Egypt)",
      language: "Arabic",
      category: "place",
      structureHint: "Connected consonant skeleton",
      outageHint: "Right-to-left consonant root for Cairo",
      hazard: "none",
      minShift: 3
    },
    {
      id: "abj_marhaba",
      family: "abjad",
      scriptText: "\u0645\u0631\u062D\u0628\u0627",
      pronunciation: "m-r-\u1E25-b-\u0101 (mar\u1E25aban)",
      meaning: "Welcome / Hello",
      language: "Arabic",
      category: "greeting",
      structureHint: "Consonant skeleton m-r-\u1E25-b",
      outageHint: 'Consonant root M-R-H-B with unwritten short "a"s',
      hazard: "none",
      minShift: 3
    },
    {
      id: "abj_shalom",
      family: "abjad",
      scriptText: "\u05E9\u05DC\u05D5\u05DD",
      pronunciation: "sh-l-w-m (shal\u014Dm)",
      meaning: "Peace / Hello",
      language: "Hebrew",
      category: "greeting",
      structureHint: "Hebrew consonant root sh-l-m",
      outageHint: "Hebrew consonant skeleton SH-L-M (vowels omitted)",
      hazard: "none",
      minShift: 3
    },
    {
      id: "abj_baghdad",
      family: "abjad",
      scriptText: "\u0628\u063A\u062F\u0627\u062F",
      pronunciation: "b-gh-d-\u0101-d (Baghd\u0101d)",
      meaning: "Baghdad (Capital of Iraq)",
      language: "Arabic",
      category: "place",
      structureHint: "Consonant skeleton b-gh-d-d",
      outageHint: "Consonant root B-GH-D-D (short vowel implied)",
      hazard: "none",
      minShift: 3
    },
    {
      id: "abj_tilifun_loan",
      family: "abjad",
      scriptText: "\u062A\u0644\u0641\u0648\u0646",
      pronunciation: "t-l-f-\u016B-n (tilif\u016Bn)",
      meaning: "Telephone (loanword in Arabic)",
      language: "Arabic",
      category: "word",
      structureHint: "Consonant skeleton t-l-f-n",
      outageHint: 'Loanword "telephone" stripped to consonant skeleton T-L-F-N',
      hazard: "loanword",
      hazardNote: 'Loanword alert! It sounds like "telephone", written as an Arabic Abjad consonant skeleton!',
      minShift: 3
    },
    // --- ABUGIDAS (Devanagari & Burmese) ---
    {
      id: "abu_namaste",
      family: "abugida",
      scriptText: "\u0928\u092E\u0938\u094D\u0924\u0947",
      pronunciation: "na-ma-st\u0113",
      meaning: "Hello / Respectful greeting",
      language: "Hindi (Devanagari)",
      category: "greeting",
      structureHint: 'Consonant cores + top "e" mark',
      outageHint: 'Consonant cores with built-in "a" + orbiting "e" mark',
      hazard: "none",
      minShift: 4
    },
    {
      id: "abu_delhi",
      family: "abugida",
      scriptText: "\u0926\u093F\u0932\u094D\u0932\u0940",
      pronunciation: "di-ll\u012B",
      meaning: "Delhi (Capital of India)",
      language: "Hindi (Devanagari)",
      category: "place",
      structureHint: 'Consonant cores + side "i" hooks',
      outageHint: 'Consonant cores with orbiting left & right "i" vowel hooks',
      hazard: "none",
      minShift: 4
    },
    {
      id: "abu_mumbai",
      family: "abugida",
      scriptText: "\u092E\u0941\u0902\u092C\u0908",
      pronunciation: "mu-m-ba-\u012B",
      meaning: "Mumbai (City in India)",
      language: "Hindi (Devanagari)",
      category: "place",
      structureHint: 'Consonant core + lower "u" curl',
      outageHint: 'Consonant core with attached lower "u" vowel diacritic',
      hazard: "none",
      minShift: 4
    },
    {
      id: "abu_mingalaba",
      family: "abugida",
      scriptText: "\u1019\u1004\u103A\u1039\u1002\u101C\u102C\u1015\u102B",
      pronunciation: "min-ga-la-ba",
      meaning: "Hello / Auspiciousness to you",
      language: "Burmese",
      category: "greeting",
      structureHint: "Rounded consonant cores + vowel marks",
      outageHint: "Burmese consonant circles with orbiting vowel strokes",
      hazard: "none",
      minShift: 4
    },
    {
      id: "abu_yangon",
      family: "abugida",
      scriptText: "\u101B\u1014\u103A\u1000\u102F\u1014\u103A",
      pronunciation: "yan-gon",
      meaning: "Yangon (City in Myanmar)",
      language: "Burmese",
      category: "place",
      structureHint: "Consonant cores + lower vowel mark",
      outageHint: "Burmese consonant cores with attached vowel diacritics",
      hazard: "none",
      minShift: 4
    },
    {
      id: "abu_computer_loan",
      family: "abugida",
      scriptText: "\u0915\u0902\u092A\u094D\u092F\u0942\u091F\u0930",
      pronunciation: "ka-m-py\u016B-\u1E6Da-r",
      meaning: "Computer (loanword in Devanagari)",
      language: "Hindi (Devanagari)",
      category: "word",
      structureHint: "Consonant cores + orbiting marks",
      outageHint: 'Loanword "computer" built from consonant cores + vowel marks',
      hazard: "loanword",
      hazardNote: 'Loanword alert! Sounds like English "computer", written in Devanagari Abugida!',
      minShift: 4
    },
    {
      id: "abu_dhanyavad",
      family: "abugida",
      scriptText: "\u0927\u0928\u094D\u092F\u0935\u093E\u0926",
      pronunciation: "dha-nya-v\u0101-d",
      meaning: "Thank you",
      language: "Hindi (Devanagari)",
      category: "greeting",
      structureHint: 'Consonant cores + side "\u0101" bar',
      outageHint: 'Devanagari consonant cores with default "a" + side vowel bar',
      hazard: "none",
      minShift: 4
    }
  ];
  var SHIFTS = [
    {
      shiftNumber: 1,
      title: "Foundations of Script",
      subtitle: "Logograms vs. Alphabets",
      activeFamilies: ["logogram", "alphabet"],
      targetSorts: 6,
      beltSpeed: 48,
      spawnInterval: 4,
      loanwordChance: 0,
      falseCognateChance: 0,
      hasPowerOutage: false
    },
    {
      shiftNumber: 2,
      title: "Syllable Pulses & Loanwords",
      subtitle: "+ Syllabaries & Loanword Hazards",
      activeFamilies: ["logogram", "syllabary", "alphabet"],
      targetSorts: 8,
      beltSpeed: 54,
      spawnInterval: 3.7,
      loanwordChance: 0.25,
      falseCognateChance: 0,
      hasPowerOutage: false
    },
    {
      shiftNumber: 3,
      title: "Consonant Roots & Lookalikes",
      subtitle: "+ Abjads & False Cognates",
      activeFamilies: ["logogram", "syllabary", "abjad", "alphabet"],
      targetSorts: 10,
      beltSpeed: 58,
      spawnInterval: 3.5,
      loanwordChance: 0.2,
      falseCognateChance: 0.22,
      hasPowerOutage: false
    },
    {
      shiftNumber: 4,
      title: "Orbiting Vowels & Dimmed Lanterns",
      subtitle: "All 5 Families + Archival Power Outage",
      activeFamilies: ["logogram", "syllabary", "abjad", "abugida", "alphabet"],
      targetSorts: 11,
      beltSpeed: 62,
      spawnInterval: 3.4,
      loanwordChance: 0.2,
      falseCognateChance: 0.15,
      hasPowerOutage: true,
      outageAtSortIndex: 5,
      outageDurationSorts: 3
    },
    {
      shiftNumber: 5,
      title: "Grand Curator\u2019s Archive",
      subtitle: "Full Global Mastery Challenge",
      activeFamilies: ["logogram", "syllabary", "abjad", "abugida", "alphabet"],
      targetSorts: 14,
      beltSpeed: 70,
      spawnInterval: 3.1,
      loanwordChance: 0.24,
      falseCognateChance: 0.2,
      hasPowerOutage: true,
      outageAtSortIndex: 7,
      outageDurationSorts: 4
    }
  ];
  var CONCEPT_GUIDES = {
    family_logogram: {
      id: "family_logogram",
      badge: "Script Family 1",
      badgeColor: "#b83b2e",
      title: "Logograms (Meaning + Sound)",
      body: SCRIPT_FAMILIES.logogram.plainDefinition,
      exampleGlyph: SCRIPT_FAMILIES.logogram.anatomyExample,
      exampleNote: SCRIPT_FAMILIES.logogram.anatomyNote,
      tip: `Curator Tip: ${SCRIPT_FAMILIES.logogram.sortingTip}`
    },
    family_alphabet: {
      id: "family_alphabet",
      badge: "Script Family 5",
      badgeColor: "#b56528",
      title: "Alphabets (Separate Consonants & Vowels)",
      body: SCRIPT_FAMILIES.alphabet.plainDefinition,
      exampleGlyph: SCRIPT_FAMILIES.alphabet.anatomyExample,
      exampleNote: SCRIPT_FAMILIES.alphabet.anatomyNote,
      tip: `Curator Tip: ${SCRIPT_FAMILIES.alphabet.sortingTip}`
    },
    family_syllabary: {
      id: "family_syllabary",
      badge: "New Script Family",
      badgeColor: "#2b4b7a",
      title: "Syllabaries (Whole Syllable Signs)",
      body: SCRIPT_FAMILIES.syllabary.plainDefinition,
      exampleGlyph: SCRIPT_FAMILIES.syllabary.anatomyExample,
      exampleNote: SCRIPT_FAMILIES.syllabary.anatomyNote,
      tip: `Curator Tip: ${SCRIPT_FAMILIES.syllabary.sortingTip}`
    },
    family_abjad: {
      id: "family_abjad",
      badge: "New Script Family",
      badgeColor: "#2b6f5c",
      title: "Abjads (Consonant Skeletons)",
      body: SCRIPT_FAMILIES.abjad.plainDefinition,
      exampleGlyph: SCRIPT_FAMILIES.abjad.anatomyExample,
      exampleNote: SCRIPT_FAMILIES.abjad.anatomyNote,
      tip: `Curator Tip: ${SCRIPT_FAMILIES.abjad.sortingTip}`
    },
    family_abugida: {
      id: "family_abugida",
      badge: "New Script Family",
      badgeColor: "#6d3d68",
      title: "Abugidas (Consonant Core + Vowel Marks)",
      body: SCRIPT_FAMILIES.abugida.plainDefinition,
      exampleGlyph: SCRIPT_FAMILIES.abugida.anatomyExample,
      exampleNote: SCRIPT_FAMILIES.abugida.anatomyNote,
      tip: `Curator Tip: ${SCRIPT_FAMILIES.abugida.sortingTip}`
    },
    hazard_loanword: {
      id: "hazard_loanword",
      badge: "Sorting Hazard",
      badgeColor: "#b83b2e",
      title: "Watch Out for Loanwords!",
      body: 'Languages borrow words from each other all the time\u2014like "coffee" or "sushi". A wax-sealed Loanword scroll sounds familiar, so it can trick you into picking the wrong gate!',
      exampleGlyph: "\u30B3\u30FC\u30D2\u30FC (k\u014Dh\u012B = coffee)",
      exampleNote: 'Even though it sounds like English "coffee", it is written in Japanese Katakana\u2014so route it to Syllabaries!',
      tip: "Always sort by HOW the script encodes speech, not by which language originally invented the word."
    },
    hazard_false_cognate: {
      id: "hazard_false_cognate",
      badge: "Sorting Hazard",
      badgeColor: "#9e2d22",
      title: "Watch Out for Script Lookalikes!",
      body: "Some places and languages use more than one writing system! For example, Tokyo can be written in Kanji (Logograms) OR Hiragana (Syllabary).",
      exampleGlyph: "\u6771\u4EAC (Logogram)  vs.  \u3068\u3046\u304D\u3087\u3046 (Syllabary)",
      exampleNote: "Same city, same pronunciation\u2014completely different writing architecture!",
      tip: "Inspect the characters closely before pulling the sorting lever."
    },
    event_power_outage: {
      id: "event_power_outage",
      badge: "Archival Event",
      badgeColor: "#2b4b7a",
      title: "Archival Power Outage!",
      body: "The archive lanterns have flickered out, veiling the ink on incoming scrolls! Rely on the structural clue and the musical acoustic signature of each writing system.",
      exampleGlyph: "\u{1F514} Bell = Logogram \xB7 \u{1F941} Beats = Syllabary \xB7 \u{1F3BB} Plucked = Abjad \xB7 \u{1F3B6} Drone+Chime = Abugida \xB7 \u{1F3B9} Pairs = Alphabet",
      exampleNote: 'Tap "Cue" (or press R) anytime to replay the current scroll\u2019s acoustic pattern.',
      tip: "Complete a few outage scrolls to restore full lantern light!"
    }
  };

  // src/scenes/AtlasScene.ts
  var AtlasScene = class extends import_phaser.default.Scene {
    bridge;
    // Visual layers
    deskBg;
    beltSprite;
    railGraphics;
    diverterHub;
    outageOverlay;
    particleGraphics;
    // Layout geometry
    cx = 640;
    beltTop = 80;
    hubY = 410;
    beltWidth = 170;
    // Gates & tokens
    gates = [];
    tokens = [];
    particles = [];
    // Gameplay state
    screen = "title";
    currentShiftNum = 1;
    activeShift = SHIFTS[0];
    score = 0;
    lives = 5;
    streak = 0;
    bestStreak = 0;
    correctCount = 0;
    totalAttempts = 0;
    shiftProgress = 0;
    selectedGateIndex = 0;
    powerOutage = false;
    outageSortsRemaining = 0;
    outageTriggeredThisShift = false;
    paused = false;
    guideQueue = [];
    spawnTimer = 0;
    tokenSeq = 0;
    recentWordIds = [];
    tutorialStep = 0;
    hubTargetAngle = 0;
    pulseClock = 0;
    gamepadCooldown = 0;
    resizeBound = false;
    constructor() {
      super({ key: "AtlasScene" });
    }
    setBridge(bridge) {
      this.bridge = bridge;
    }
    preload() {
      this.load.image("atlas_desk", "assets/backgrounds/atlas_desk.png");
      this.load.image("conveyor_belt", "assets/backgrounds/conveyor_belt_strip.png");
      this.load.image("scroll_token", "assets/sprites/scroll_token.png");
      this.load.image("hazard_token", "assets/sprites/hazard_token.png");
      this.load.image("sorting_gate", "assets/sprites/sorting_gate.png");
      this.load.image("diverter_hub", "assets/sprites/diverter_hub.png");
    }
    create() {
      this.tokens = [];
      this.gates = [];
      this.particles = [];
      this.guideQueue = [];
      this.paused = false;
      this.selectedGateIndex = 0;
      this.screen = "title";
      this.deskBg = this.add.image(0, 0, "atlas_desk").setOrigin(0.5, 0.5).setDepth(0);
      this.railGraphics = this.add.graphics().setDepth(2);
      this.beltSprite = this.add.tileSprite(0, 0, 170, 360, "conveyor_belt").setOrigin(0.5, 0).setDepth(3);
      this.diverterHub = this.add.image(0, 0, "diverter_hub").setOrigin(0.5, 0.5).setDepth(12);
      this.outageOverlay = this.add.graphics().setDepth(15);
      this.particleGraphics = this.add.graphics().setDepth(25);
      this.rebuildGates(["logogram", "syllabary", "abjad", "abugida", "alphabet"]);
      this.handleResize();
      if (!this.resizeBound) {
        this.scale.on("resize", this.handleResize, this);
        this.resizeBound = true;
      }
      this.events.once("shutdown", () => {
        if (this.resizeBound) {
          this.scale.off("resize", this.handleResize, this);
          this.resizeBound = false;
        }
      });
      this.bindKeyboard();
      this.bridge.overlay.showTitle();
      this.bridge.overlay.updateHud(this.getSnapshot());
    }
    bindKeyboard() {
      const kb = this.input.keyboard;
      if (!kb) return;
      kb.on("keydown", (ev) => {
        if (ev.repeat) return;
        if (ev.key === "Escape") {
          if (this.bridge.overlay.isModalOpen()) {
            this.bridge.overlay.closeGuide();
            this.bridge.overlay.closeLexicon();
          }
          return;
        }
        if (ev.key === "m" || ev.key === "M") {
          const muted = this.bridge.audio.toggleMute();
          this.bridge.overlay.setMuted(muted);
          return;
        }
        if (ev.key === "l" || ev.key === "L") {
          if (this.screen === "playing" || this.screen === "tutorial" || this.screen === "title") {
            this.bridge.overlay.toggleLexicon();
          }
          return;
        }
        if (this.bridge.overlay.isModalOpen()) {
          if (ev.key === "Enter" || ev.key === " ") {
            this.bridge.overlay.closeGuide();
          }
          return;
        }
        if (this.screen !== "playing" && this.screen !== "tutorial") return;
        if (ev.key === "r" || ev.key === "R") {
          this.replayCurrentTokenCue();
          return;
        }
        if (ev.key >= "1" && ev.key <= "5") {
          const num = Number(ev.key);
          const byKeyNum = this.gates.findIndex((g) => SCRIPT_FAMILIES[g.family].keyNumber === num);
          const targetIdx = byKeyNum >= 0 ? byKeyNum : num - 1;
          if (targetIdx >= 0 && targetIdx < this.gates.length) {
            this.selectGate(targetIdx);
            this.routeActiveTokenToGate(targetIdx);
          }
          return;
        }
        if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") {
          this.selectGate((this.selectedGateIndex - 1 + this.gates.length) % this.gates.length);
          return;
        }
        if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") {
          this.selectGate((this.selectedGateIndex + 1) % this.gates.length);
          return;
        }
        if (ev.key === " " || ev.key === "Enter" || ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") {
          ev.preventDefault();
          this.routeActiveTokenToGate(this.selectedGateIndex);
        }
      });
    }
    // --- Public Control Methods (called from Overlay & window.game) ---
    startGame(skipTutorial = false) {
      this.bridge.audio.unlockAndStartBgm();
      this.bridge.overlay.hideTitle();
      this.score = 0;
      this.bestStreak = 0;
      this.streak = 0;
      this.correctCount = 0;
      this.totalAttempts = 0;
      if (!skipTutorial && !this.bridge.saveData.tutorialCompleted) {
        this.startTutorial();
      } else {
        const startShift = skipTutorial ? Math.max(1, this.bridge.saveData.highestShift) : 1;
        this.startShift(startShift);
      }
    }
    startTutorial() {
      this.clearTokens();
      this.screen = "tutorial";
      this.tutorialStep = 0;
      this.lives = 5;
      this.powerOutage = false;
      this.rebuildGates(["logogram", "alphabet"]);
      this.selectGate(0);
      this.handleResize();
      const nihao = WORD_ENTRIES.find((w) => w.id === "logo_nihao") ?? WORD_ENTRIES[0];
      const tok = this.spawnSpecificToken(nihao, false);
      tok.progress = 0.62;
      this.positionTokenOnBelt(tok);
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const actionHint = isCoarse ? "Tap the <strong>Logograms</strong> gate" : "Click the <strong>Logograms</strong> gate (or press <strong>1</strong>)";
      this.bridge.overlay.showTutorialBanner(
        "Step 1 / 3",
        `Welcome, Curator! This scroll shows <strong>\u4F60\u597D (n\u01D0 h\u01CEo)</strong>\u2014two Chinese meaning+sound blocks. ${actionHint} to sort it!`,
        false
      );
      this.bridge.overlay.updateHud(this.getSnapshot());
    }
    advanceTutorialBanner() {
      if (this.screen !== "tutorial") return;
      if (this.tutorialStep >= 2) {
        this.finishTutorial();
      }
    }
    skipTutorial() {
      this.finishTutorial();
    }
    finishTutorial() {
      this.bridge.overlay.hideTutorialBanner();
      this.bridge.saveData.tutorialCompleted = true;
      this.bridge.onSaveChanged();
      this.startShift(1);
    }
    startShift(shiftNumber) {
      const clamped = Math.max(1, Math.min(SHIFTS.length, shiftNumber));
      this.currentShiftNum = clamped;
      this.activeShift = SHIFTS[clamped - 1];
      this.screen = "playing";
      this.lives = 5;
      this.shiftProgress = 0;
      this.streak = 0;
      this.powerOutage = false;
      this.outageSortsRemaining = 0;
      this.outageTriggeredThisShift = false;
      this.spawnTimer = 0.5;
      this.recentWordIds = [];
      this.clearTokens();
      this.rebuildGates(this.activeShift.activeFamilies);
      this.selectGate(0);
      this.handleResize();
      this.guideQueue = [];
      for (const fam of this.activeShift.activeFamilies) {
        const guideKey = `family_${fam}`;
        if (!this.bridge.saveData.seenGuides.includes(guideKey) && CONCEPT_GUIDES[guideKey]) {
          this.guideQueue.push(CONCEPT_GUIDES[guideKey]);
        }
      }
      this.presentNextGuideIfAny();
      this.bridge.overlay.updateHud(this.getSnapshot());
    }
    startNextShift() {
      if (this.currentShiftNum < SHIFTS.length) {
        this.startShift(this.currentShiftNum + 1);
      } else {
        this.score = 0;
        this.correctCount = 0;
        this.totalAttempts = 0;
        this.bestStreak = 0;
        this.startShift(1);
      }
    }
    retryCurrentShift() {
      this.startShift(this.currentShiftNum);
    }
    onGuideDismissed() {
      if (this.guideQueue.length > 0) {
        this.presentNextGuideIfAny();
      } else {
        this.paused = false;
      }
    }
    setModalPaused(isPaused) {
      this.paused = isPaused;
    }
    replayCurrentTokenCue() {
      const active = this.getFrontBeltToken();
      if (active) {
        this.bridge.audio.unlockAndStartBgm();
        this.bridge.audio.playScriptCue(active.word.family);
        this.bridge.overlay.showFeedback(
          `Acoustic Cue: ${SCRIPT_FAMILIES[active.word.family].acousticDescription}`,
          "info"
        );
      }
    }
    // --- Core Simulation Loop ---
    update(_time, deltaMs) {
      const dt = Math.min(0.05, Math.max(1e-3, deltaMs / 1e3));
      this.pollHardwareGamepad(dt);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.pulseClock += dt;
      const currentRad = this.diverterHub.rotation;
      const diff = import_phaser.default.Math.Angle.Wrap(this.hubTargetAngle - currentRad);
      this.diverterHub.rotation = currentRad + diff * Math.min(1, dt * 14);
      this.updateParticles(dt);
      if (this.screen === "title") {
        this.beltSprite.tilePositionY -= 36 * dt;
        return;
      }
      if (this.paused || this.bridge.overlay.isModalOpen()) {
        this.renderGateHighlights();
        return;
      }
      if (this.screen === "tutorial") {
        this.beltSprite.tilePositionY -= 22 * dt;
        this.updateRoutingTokens(dt);
        this.renderGateHighlights();
        return;
      }
      if (this.screen !== "playing") {
        return;
      }
      const speedFactor = this.powerOutage ? 0.72 : 1;
      const visualSpeed = this.activeShift.beltSpeed * speedFactor;
      this.beltSprite.tilePositionY -= visualSpeed * dt;
      const beltTokens = this.tokens.filter((t) => t.state === "belt");
      this.spawnTimer -= dt;
      if (beltTokens.length === 0 && this.spawnTimer > 0.45) {
        this.spawnTimer = 0.45;
      }
      if (this.spawnTimer <= 0 && beltTokens.length < 3) {
        const topOccupied = beltTokens.some((t) => t.progress < 0.34);
        if (!topOccupied) {
          this.spawnNextShiftToken();
          this.spawnTimer = this.activeShift.spawnInterval;
        }
      }
      const beltLength = Math.max(160, this.hubY - this.beltTop);
      const progressRate = visualSpeed / beltLength * (this.scale.height / 720);
      for (let i = this.tokens.length - 1; i >= 0; i--) {
        const tok = this.tokens[i];
        if (tok.state === "belt") {
          tok.progress += progressRate * dt;
          this.positionTokenOnBelt(tok);
          if (tok.obscured && !tok.cuePlayed && tok === this.getFrontBeltToken()) {
            tok.cuePlayed = true;
            this.bridge.audio.playScriptCue(tok.word.family);
          }
          if (tok.progress >= 1) {
            this.dispatchTokenToGate(tok, this.selectedGateIndex);
          }
        }
      }
      this.updateRoutingTokens(dt);
      this.renderGateHighlights();
    }
    updateRoutingTokens(dt) {
      for (let i = this.tokens.length - 1; i >= 0; i--) {
        const tok = this.tokens[i];
        if (tok.state !== "routing") continue;
        tok.routeT += dt * 3.8;
        const t = Math.min(1, tok.routeT);
        const ease = 1 - Math.pow(1 - t, 3);
        const gate = this.gates[tok.routeTargetGateIndex];
        if (gate) {
          tok.container.x = import_phaser.default.Math.Linear(tok.startX, gate.x, ease);
          tok.container.y = import_phaser.default.Math.Linear(tok.startY, gate.y - 6, ease);
          tok.container.setScale(import_phaser.default.Math.Linear(1, 0.72, ease));
        }
        if (t >= 1) {
          this.evaluateTokenArrival(tok);
          tok.container.destroy();
          this.tokens.splice(i, 1);
        }
      }
    }
    pollHardwareGamepad(dt) {
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown -= dt;
        return;
      }
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      for (const pad of pads) {
        if (!pad || !pad.connected) continue;
        const ax = pad.axes[0] ?? 0;
        const left = pad.buttons[14]?.pressed || ax < -0.5;
        const right = pad.buttons[15]?.pressed || ax > 0.5;
        const aBtn = pad.buttons[0]?.pressed;
        const xBtn = pad.buttons[2]?.pressed;
        if (left && this.gates.length > 0) {
          this.selectGate((this.selectedGateIndex - 1 + this.gates.length) % this.gates.length);
          this.gamepadCooldown = 0.22;
          return;
        }
        if (right && this.gates.length > 0) {
          this.selectGate((this.selectedGateIndex + 1) % this.gates.length);
          this.gamepadCooldown = 0.22;
          return;
        }
        if (aBtn) {
          if (this.screen === "title") {
            this.startGame(false);
          } else if (this.bridge.overlay.isModalOpen()) {
            this.bridge.overlay.closeGuide();
          } else {
            this.routeActiveTokenToGate(this.selectedGateIndex);
          }
          this.gamepadCooldown = 0.26;
          return;
        }
        if (xBtn) {
          this.replayCurrentTokenCue();
          this.gamepadCooldown = 0.35;
          return;
        }
      }
    }
    // --- Gate & Token Mechanics ---
    routeActiveTokenToGate(gateIndex) {
      if (this.paused || this.bridge.overlay.isModalOpen()) return false;
      if (this.screen !== "playing" && this.screen !== "tutorial") return false;
      if (gateIndex < 0 || gateIndex >= this.gates.length) return false;
      this.selectGate(gateIndex);
      const active = this.getFrontBeltToken();
      if (!active) return false;
      if (this.screen === "tutorial") {
        const targetGate = this.gates[gateIndex];
        if (targetGate.family !== active.word.family) {
          this.bridge.audio.playWrong();
          const rightFam = SCRIPT_FAMILIES[active.word.family];
          this.bridge.overlay.showFeedback(
            `Not quite! "${active.word.scriptText}" belongs in ${rightFam.name} (${rightFam.tagline}). Try that gate!`,
            "wrong"
          );
          return false;
        }
      }
      this.dispatchTokenToGate(active, gateIndex);
      return true;
    }
    dispatchTokenToGate(tok, gateIndex) {
      const safeIdx = Math.max(0, Math.min(this.gates.length - 1, gateIndex));
      tok.state = "routing";
      tok.routeTargetGateIndex = safeIdx;
      tok.routeT = 0;
      tok.startX = tok.container.x;
      tok.startY = tok.container.y;
      this.bridge.audio.playRoute();
      if (navigator.vibrate) {
        try {
          navigator.vibrate(12);
        } catch {
        }
      }
    }
    evaluateTokenArrival(tok) {
      const gate = this.gates[tok.routeTargetGateIndex];
      if (!gate) return;
      const isCorrect = gate.family === tok.word.family;
      const expectedFam = SCRIPT_FAMILIES[tok.word.family];
      if (this.screen === "tutorial") {
        this.spawnBurst(gate.x, gate.y, expectedFam.colorInt, 18);
        this.bridge.audio.playCorrect(1);
        this.unlockWord(tok.word.id);
        if (this.tutorialStep === 0) {
          this.tutorialStep = 1;
          const hello = WORD_ENTRIES.find((w) => w.id === "alpha_hello") ?? WORD_ENTRIES[7];
          const nextTok = this.spawnSpecificToken(hello, false);
          nextTok.progress = 0.62;
          this.positionTokenOnBelt(nextTok);
          this.selectGate(1);
          const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
          const hint = isCoarse ? "Tap the <strong>Alphabets</strong> gate" : "Click the <strong>Alphabets</strong> gate (or press <strong>5</strong>)";
          this.bridge.overlay.showTutorialBanner(
            "Step 2 / 3",
            `Splendid! Now inspect <strong>Hello</strong>\u2014separate consonant &amp; vowel letters side-by-side. ${hint}!`,
            false
          );
        } else if (this.tutorialStep === 1) {
          this.tutorialStep = 2;
          this.bridge.overlay.showTutorialBanner(
            "Step 3 / 3",
            `You\u2019re ready! Sort scrolls before they reach the hub, build Streaks, and open the <strong>Lexicon</strong> anytime to review decoded words.`,
            true,
            "Start Shift 1"
          );
        }
        this.bridge.overlay.updateHud(this.getSnapshot());
        return;
      }
      this.totalAttempts += 1;
      if (isCorrect) {
        this.correctCount += 1;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const hazardBonus = tok.word.hazard !== "none" ? 50 : 0;
        const outageBonus = tok.obscured ? 40 : 0;
        const points = 100 + Math.min(this.streak - 1, 8) * 20 + hazardBonus + outageBonus;
        this.score += points;
        this.shiftProgress += 1;
        this.unlockWord(tok.word.id);
        this.bridge.audio.playCorrect(this.streak);
        this.spawnBurst(gate.x, gate.y, expectedFam.colorInt, 20);
        const meaningNote = `${tok.word.scriptText} (${tok.word.pronunciation}) = "${tok.word.meaning}" \xB7 +${points}`;
        this.bridge.overlay.showFeedback(meaningNote, "correct");
        if (this.score > this.bridge.saveData.highScore) {
          this.bridge.saveData.highScore = this.score;
          this.bridge.onSaveChanged();
        }
        if (this.powerOutage) {
          this.outageSortsRemaining -= 1;
          if (this.outageSortsRemaining <= 0) {
            this.setPowerOutage(false);
            this.bridge.overlay.showFeedback("Lanterns restored! Full archival visibility is back.", "correct");
          }
        } else if (this.activeShift.hasPowerOutage && !this.outageTriggeredThisShift && this.activeShift.outageAtSortIndex !== void 0 && this.shiftProgress >= this.activeShift.outageAtSortIndex) {
          this.triggerPowerOutage();
        }
        if (this.shiftProgress >= this.activeShift.targetSorts) {
          this.completeShift();
        }
      } else {
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.bridge.audio.playWrong();
        this.spawnBurst(gate.x, gate.y, 14239803, 12);
        this.cameras.main.shake(180, 4e-3);
        const explanation = tok.word.hazardNote ?? `${tok.word.scriptText} (${tok.word.language}) is ${expectedFam.name}: ${tok.word.structureHint}.`;
        this.bridge.overlay.showFeedback(explanation, "wrong");
        if (this.lives <= 0) {
          this.triggerGameOver();
        }
      }
      this.bridge.overlay.updateHud(this.getSnapshot());
    }
    triggerPowerOutage() {
      this.outageTriggeredThisShift = true;
      this.outageSortsRemaining = this.activeShift.outageDurationSorts ?? 3;
      this.setPowerOutage(true);
      this.bridge.audio.playOutage();
      for (const tok of this.tokens) {
        if (tok.state === "belt") {
          this.applyTokenObscuredState(tok, true);
        }
      }
      this.queueGuideOnce("event_power_outage");
    }
    setPowerOutage(active) {
      this.powerOutage = active;
      this.drawOutageOverlay();
      this.bridge.overlay.updateHud(this.getSnapshot());
    }
    completeShift() {
      this.screen = "shift_complete";
      this.setPowerOutage(false);
      this.clearTokens();
      this.bridge.audio.playShiftClear();
      const nextUnlocked = Math.min(SHIFTS.length, this.currentShiftNum + 1);
      if (nextUnlocked > this.bridge.saveData.highestShift) {
        this.bridge.saveData.highestShift = nextUnlocked;
      }
      this.bridge.saveData.highScore = Math.max(this.bridge.saveData.highScore, this.score);
      this.bridge.onSaveChanged();
      this.bridge.overlay.showSummary({
        won: true,
        shift: this.currentShiftNum,
        hasNextShift: this.currentShiftNum < SHIFTS.length,
        score: this.score,
        accuracy: this.getAccuracy(),
        bestStreak: this.bestStreak,
        shiftTitle: this.activeShift.title
      });
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.setPowerOutage(false);
      this.clearTokens();
      this.bridge.overlay.showSummary({
        won: false,
        shift: this.currentShiftNum,
        hasNextShift: false,
        score: this.score,
        accuracy: this.getAccuracy(),
        bestStreak: this.bestStreak,
        shiftTitle: this.activeShift.title
      });
    }
    // --- Spawning & Guides ---
    spawnNextShiftToken() {
      const activeSet = new Set(this.activeShift.activeFamilies);
      const eligible = WORD_ENTRIES.filter(
        (w) => activeSet.has(w.family) && w.minShift <= this.currentShiftNum
      );
      const roll = Math.random();
      let pool = eligible.filter((w) => w.hazard === "none");
      if (roll < this.activeShift.loanwordChance) {
        const loans = eligible.filter((w) => w.hazard === "loanword");
        if (loans.length > 0) pool = loans;
      } else if (roll < this.activeShift.loanwordChance + this.activeShift.falseCognateChance) {
        const fcs = eligible.filter((w) => w.hazard === "false_cognate");
        if (fcs.length > 0) pool = fcs;
      }
      const fresh = pool.filter((w) => !this.recentWordIds.includes(w.id));
      const pickPool = fresh.length > 0 ? fresh : pool.length > 0 ? pool : eligible;
      const word = pickPool[Math.floor(Math.random() * pickPool.length)];
      this.recentWordIds.push(word.id);
      if (this.recentWordIds.length > 4) this.recentWordIds.shift();
      this.spawnSpecificToken(word, this.powerOutage);
      if (word.hazard === "loanword") {
        this.queueGuideOnce("hazard_loanword");
      } else if (word.hazard === "false_cognate") {
        this.queueGuideOnce("hazard_false_cognate");
      }
    }
    spawnSpecificToken(word, obscured) {
      const isHazard = word.hazard !== "none";
      const texKey = isHazard ? "hazard_token" : "scroll_token";
      const container = this.add.container(this.cx, this.beltTop).setDepth(10);
      const bgSprite = this.add.image(0, 0, texKey).setOrigin(0.5, 0.5);
      const scale = this.getTokenScale();
      bgSprite.setScale(scale);
      const scriptTextObj = this.add.text(0, -18, word.scriptText, {
        fontFamily: '"Spectral", "Noto Sans", "Segoe UI", sans-serif',
        fontSize: "28px",
        fontStyle: "bold",
        color: "#1e2330",
        align: "center"
      }).setOrigin(0.5, 0.5);
      const pronTextObj = this.add.text(0, 12, word.pronunciation, {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: "15px",
        fontStyle: "bold",
        color: "#5a4328",
        align: "center"
      }).setOrigin(0.5, 0.5);
      const hintTextObj = this.add.text(0, 31, word.structureHint, {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: "12px",
        color: "#4b463d",
        align: "center",
        wordWrap: { width: 210 }
      }).setOrigin(0.5, 0.5);
      const hazardLabel = word.hazard === "loanword" ? "LOANWORD" : word.hazard === "false_cognate" ? "LOOKALIKE" : "";
      const hazardPill = this.add.text(0, -45, hazardLabel, {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#fffaf0",
        backgroundColor: "#b83b2e",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5, 0.5).setVisible(isHazard);
      container.add([bgSprite, scriptTextObj, pronTextObj, hintTextObj, hazardPill]);
      const tok = {
        id: `tok_${++this.tokenSeq}`,
        word,
        progress: 0,
        state: "belt",
        routeTargetGateIndex: 0,
        routeT: 0,
        startX: this.cx,
        startY: this.beltTop,
        obscured,
        cuePlayed: false,
        container,
        bgSprite,
        scriptTextObj,
        pronTextObj,
        hintTextObj,
        hazardPill
      };
      this.applyTokenObscuredState(tok, obscured);
      this.tokens.push(tok);
      this.positionTokenOnBelt(tok);
      return tok;
    }
    applyTokenObscuredState(tok, obscured) {
      tok.obscured = obscured;
      if (obscured) {
        tok.scriptTextObj.setText("\u2726  \u2022 \u2022 \u2022  \u2726");
        tok.scriptTextObj.setColor("#7b5b2a");
        tok.pronTextObj.setText(`Cue: ${tok.word.pronunciation}`);
        tok.hintTextObj.setText(tok.word.outageHint);
      } else {
        tok.scriptTextObj.setText(tok.word.scriptText);
        tok.scriptTextObj.setColor("#1e2330");
        tok.pronTextObj.setText(tok.word.pronunciation);
        tok.hintTextObj.setText(tok.word.structureHint);
      }
    }
    positionTokenOnBelt(tok) {
      const y = import_phaser.default.Math.Linear(this.beltTop + 26, this.hubY - 46, Math.min(1, tok.progress));
      tok.container.setPosition(this.cx, y);
    }
    getFrontBeltToken() {
      let front = null;
      for (const tok of this.tokens) {
        if (tok.state !== "belt") continue;
        if (!front || tok.progress > front.progress) {
          front = tok;
        }
      }
      return front;
    }
    clearTokens() {
      for (const tok of this.tokens) {
        tok.container.destroy();
      }
      this.tokens = [];
    }
    queueGuideOnce(guideId) {
      if (this.bridge.saveData.seenGuides.includes(guideId)) return;
      const guide = CONCEPT_GUIDES[guideId];
      if (!guide) return;
      if (this.guideQueue.some((g) => g.id === guideId)) return;
      this.guideQueue.push(guide);
      if (!this.bridge.overlay.isModalOpen()) {
        this.presentNextGuideIfAny();
      }
    }
    presentNextGuideIfAny() {
      const next = this.guideQueue.shift();
      if (!next) return;
      if (!this.bridge.saveData.seenGuides.includes(next.id)) {
        this.bridge.saveData.seenGuides.push(next.id);
        this.bridge.onSaveChanged();
      }
      this.paused = true;
      this.bridge.audio.playGuide();
      this.bridge.overlay.showGuide(next);
    }
    unlockWord(wordId) {
      if (!this.bridge.saveData.unlockedWords.includes(wordId)) {
        this.bridge.saveData.unlockedWords.push(wordId);
        this.bridge.overlay.unlockWord(wordId);
        this.bridge.onSaveChanged();
      }
    }
    // --- Gate Construction & Responsive Layout ---
    rebuildGates(families) {
      for (const g of this.gates) {
        g.container.destroy();
      }
      this.gates = [];
      families.forEach((famId, idx) => {
        const def = SCRIPT_FAMILIES[famId];
        const container = this.add.container(0, 0).setDepth(8);
        const sprite = this.add.image(0, 0, "sorting_gate").setOrigin(0.5, 0.5);
        const highlightRect = this.add.graphics();
        const badgeBg = this.add.graphics();
        const emblemText = this.add.text(0, -18, def.emblem, {
          fontFamily: '"Spectral", "Noto Sans", sans-serif',
          fontSize: "26px",
          fontStyle: "bold",
          color: "#fffaf0"
        }).setOrigin(0.5, 0.5);
        const nameText = this.add.text(0, 12, def.name, {
          fontFamily: '"Spectral", Georgia, serif',
          fontSize: "15px",
          fontStyle: "bold",
          color: "#fffaf0",
          stroke: "#1e160d",
          strokeThickness: 3
        }).setOrigin(0.5, 0.5);
        const subText = this.add.text(0, 29, def.tagline, {
          fontFamily: '"Spectral", Georgia, serif',
          fontSize: "11px",
          color: "#f7ead0",
          stroke: "#1e160d",
          strokeThickness: 2
        }).setOrigin(0.5, 0.5);
        const keyBadge = this.add.text(0, -42, `${def.keyNumber}`, {
          fontFamily: '"Spectral", Georgia, serif',
          fontSize: "12px",
          fontStyle: "bold",
          color: "#fffaf0",
          backgroundColor: def.colorHex,
          padding: { x: 6, y: 1 }
        }).setOrigin(0.5, 0.5);
        container.add([highlightRect, sprite, badgeBg, emblemText, nameText, subText, keyBadge]);
        const gateView = {
          family: famId,
          index: idx,
          x: 0,
          y: 0,
          width: 160,
          height: 112,
          container,
          sprite,
          highlightRect,
          badgeBg,
          emblemText,
          nameText,
          subText,
          keyBadge
        };
        sprite.setInteractive({ useHandCursor: true });
        sprite.on("pointerdown", () => {
          this.bridge.audio.unlockAndStartBgm();
          this.routeActiveTokenToGate(idx);
        });
        sprite.on("pointerover", () => {
          if (this.screen === "playing" || this.screen === "tutorial") {
            this.selectGate(idx);
          }
        });
        this.gates.push(gateView);
      });
      this.selectedGateIndex = Math.min(this.selectedGateIndex, Math.max(0, this.gates.length - 1));
    }
    selectGate(index) {
      if (this.gates.length === 0) return;
      this.selectedGateIndex = Math.max(0, Math.min(this.gates.length - 1, index));
      const gate = this.gates[this.selectedGateIndex];
      if (gate) {
        const angleToGate = import_phaser.default.Math.Angle.Between(this.cx, this.hubY, gate.x, gate.y);
        this.hubTargetAngle = angleToGate - Math.PI / 2;
      }
      this.renderGateHighlights();
    }
    renderGateHighlights() {
      const pulse = 0.55 + 0.45 * Math.sin(this.pulseClock * 6);
      const activeToken = this.getFrontBeltToken();
      const tutorialTargetFam = this.screen === "tutorial" ? activeToken?.word.family : null;
      for (let i = 0; i < this.gates.length; i++) {
        const g = this.gates[i];
        const def = SCRIPT_FAMILIES[g.family];
        const isSelected = i === this.selectedGateIndex;
        const isTutTarget = tutorialTargetFam === g.family;
        g.highlightRect.clear();
        if (isSelected || isTutTarget) {
          const strokeColor = isTutTarget ? 16769149 : def.colorInt;
          const alpha = isTutTarget ? 0.65 + pulse * 0.35 : 0.85;
          g.highlightRect.lineStyle(isTutTarget ? 5 : 4, strokeColor, alpha);
          g.highlightRect.strokeRoundedRect(
            -g.width / 2 - 4,
            -g.height / 2 - 4,
            g.width + 8,
            g.height + 8,
            12
          );
        }
        g.badgeBg.clear();
        g.badgeBg.fillStyle(def.colorInt, 0.88);
        g.badgeBg.fillRoundedRect(-g.width * 0.38, -g.height * 0.34, g.width * 0.76, g.height * 0.68, 8);
        g.badgeBg.lineStyle(1.5, 15189624, 0.9);
        g.badgeBg.strokeRoundedRect(-g.width * 0.38, -g.height * 0.34, g.width * 0.76, g.height * 0.68, 8);
      }
    }
    getTokenScale() {
      const w = this.scale.width;
      const h = this.scale.height;
      const base = Math.min(w / 1e3, h / 680);
      return import_phaser.default.Math.Clamp(base * 0.72, 0.48, 0.72);
    }
    handleResize() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (w <= 0 || h <= 0) return;
      const isPortrait = h > w * 1.05;
      this.cx = w / 2;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.deskBg.setPosition(w / 2, h / 2).setScale(bgScale);
      this.beltTop = isPortrait ? Math.max(136, h * 0.16) : Math.max(60, h * 0.09);
      const twoRowGates = isPortrait && this.gates.length >= 4;
      this.hubY = twoRowGates ? h * 0.52 : h * 0.61;
      this.beltWidth = import_phaser.default.Math.Clamp(w * (isPortrait ? 0.44 : 0.19), 130, 210);
      const beltHeight = Math.max(120, this.hubY - this.beltTop + 10);
      const beltScale = this.beltWidth / 256;
      this.beltSprite.setPosition(this.cx, this.beltTop).setSize(this.beltWidth, beltHeight).setTileScale(beltScale, beltScale);
      const hubSize = import_phaser.default.Math.Clamp(Math.min(w, h) * 0.17, 74, 118);
      this.diverterHub.setPosition(this.cx, this.hubY).setDisplaySize(hubSize, hubSize);
      const count = this.gates.length;
      const marginX = isPortrait ? 14 : 28;
      const bottomMargin = isPortrait ? 18 : 20;
      if (twoRowGates) {
        const topCount = Math.ceil(count / 2);
        const botCount = count - topCount;
        const availH = h - (this.hubY + hubSize * 0.55) - bottomMargin;
        const rowH = Math.min(106, Math.max(76, (availH - 14) / 2));
        const row1Y = this.hubY + hubSize * 0.55 + rowH * 0.5 + 4;
        const row2Y = row1Y + rowH + 12;
        const placeRow = (startIdx, rowCount, yPos) => {
          const gap = 10;
          const gateW = Math.min(148, (w - marginX * 2 - gap * (rowCount - 1)) / rowCount);
          const totalW = gateW * rowCount + gap * (rowCount - 1);
          const startX = this.cx - totalW / 2 + gateW / 2;
          for (let i = 0; i < rowCount; i++) {
            this.layoutSingleGate(this.gates[startIdx + i], startX + i * (gateW + gap), yPos, gateW, rowH);
          }
        };
        placeRow(0, topCount, row1Y);
        placeRow(topCount, botCount, row2Y);
      } else {
        const gap = isPortrait ? 12 : 16;
        const maxGateW = count <= 2 ? 210 : count === 3 ? 195 : 178;
        const gateW = Math.min(maxGateW, (w - marginX * 2 - gap * Math.max(0, count - 1)) / Math.max(1, count));
        const gateH = import_phaser.default.Math.Clamp(h * 0.2, 84, 126);
        const totalW = gateW * count + gap * Math.max(0, count - 1);
        const startX = this.cx - totalW / 2 + gateW / 2;
        const gateY = Math.min(h - gateH / 2 - bottomMargin, this.hubY + hubSize * 0.65 + gateH * 0.62);
        for (let i = 0; i < count; i++) {
          this.layoutSingleGate(this.gates[i], startX + i * (gateW + gap), gateY, gateW, gateH);
        }
      }
      this.railGraphics.clear();
      for (const g of this.gates) {
        const def = SCRIPT_FAMILIES[g.family];
        this.railGraphics.lineStyle(6, 3811868, 0.55);
        this.railGraphics.beginPath();
        this.railGraphics.moveTo(this.cx, this.hubY);
        this.railGraphics.lineTo(g.x, g.y - g.height * 0.25);
        this.railGraphics.strokePath();
        this.railGraphics.lineStyle(2.5, def.colorInt, 0.85);
        this.railGraphics.beginPath();
        this.railGraphics.moveTo(this.cx, this.hubY);
        this.railGraphics.lineTo(g.x, g.y - g.height * 0.25);
        this.railGraphics.strokePath();
      }
      const tokenScale = this.getTokenScale();
      for (const tok of this.tokens) {
        tok.bgSprite.setScale(tokenScale);
        if (tok.state === "belt") {
          this.positionTokenOnBelt(tok);
        }
      }
      this.selectGate(this.selectedGateIndex);
      this.drawOutageOverlay();
    }
    layoutSingleGate(g, x, y, gateW, gateH) {
      g.x = x;
      g.y = y;
      g.width = gateW;
      g.height = gateH;
      g.container.setPosition(x, y);
      const scaleX = gateW / 320;
      const scaleY = gateH / 235;
      const uniform = Math.min(scaleX, scaleY) * 1.05;
      g.sprite.setScale(uniform);
      const compact = gateW < 128;
      g.emblemText.setPosition(0, -gateH * 0.16).setFontSize(compact ? "21px" : "26px");
      g.nameText.setPosition(0, gateH * 0.11).setFontSize(compact ? "13px" : "15px");
      g.subText.setPosition(0, gateH * 0.27).setVisible(!compact);
      g.keyBadge.setPosition(0, -gateH * 0.45);
    }
    drawOutageOverlay() {
      this.outageOverlay.clear();
      if (!this.powerOutage) return;
      const w = this.scale.width;
      const h = this.scale.height;
      this.outageOverlay.fillStyle(789012, 0.52);
      this.outageOverlay.fillRect(0, 0, w, h);
    }
    // --- Particle Juice ---
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const speed = 70 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3,
          color: i % 3 === 0 ? 15189624 : color,
          size: 3 + Math.random() * 4
        });
      }
    }
    updateParticles(dt) {
      this.particleGraphics.clear();
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 220 * dt;
        const alpha = 1 - p.life / p.maxLife;
        this.particleGraphics.fillStyle(p.color, alpha);
        this.particleGraphics.fillCircle(p.x, p.y, p.size * alpha);
      }
    }
    // --- State Snapshot for HUD & window.game ---
    getAccuracy() {
      if (this.totalAttempts === 0) return 100;
      return Math.round(this.correctCount / this.totalAttempts * 100);
    }
    getSnapshot() {
      const front = this.getFrontBeltToken();
      const activeToken = front ? {
        id: front.id,
        wordId: front.word.id,
        family: front.word.family,
        scriptText: front.word.scriptText,
        hazard: front.word.hazard,
        progress: Number(front.progress.toFixed(3)),
        obscured: front.obscured
      } : null;
      const selectedGate = this.gates[this.selectedGateIndex]?.family ?? "logogram";
      return {
        screen: this.screen,
        shift: this.currentShiftNum,
        score: this.score,
        highScore: this.bridge?.saveData.highScore ?? 0,
        lives: this.lives,
        streak: this.streak,
        bestStreak: this.bestStreak,
        correctCount: this.correctCount,
        totalAttempts: this.totalAttempts,
        accuracy: this.getAccuracy(),
        shiftProgress: this.shiftProgress,
        shiftTarget: this.activeShift.targetSorts,
        selectedGateIndex: this.selectedGateIndex,
        activeGates: this.gates.map((g) => g.family),
        powerOutage: this.powerOutage,
        modalOpen: this.bridge?.overlay.isModalOpen() ?? false,
        tutorialStep: this.tutorialStep,
        activeToken,
        player: {
          selectedGate,
          score: this.score,
          streak: this.streak
        }
      };
    }
  };

  // src/state/storage.ts
  var SAVE_KEY = "writing_systems_atlas_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    highestShift: 1,
    tutorialCompleted: false,
    unlockedWords: [],
    seenGuides: []
  };
  async function loadAtlasSave() {
    const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE, unlockedWords: [], seenGuides: [] };
    }
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      highestShift: Number.isFinite(raw.highestShift) ? Math.max(1, Math.min(5, Number(raw.highestShift))) : 1,
      tutorialCompleted: Boolean(raw.tutorialCompleted),
      unlockedWords: Array.isArray(raw.unlockedWords) ? raw.unlockedWords.filter((x) => typeof x === "string") : [],
      seenGuides: Array.isArray(raw.seenGuides) ? raw.seenGuides.filter((x) => typeof x === "string") : []
    };
  }
  async function saveAtlasSave(data) {
    await saveState(SAVE_KEY, data);
  }
  function bindAtlasAutoSave(getter) {
    return registerAutoSave(() => getter(), {
      intervalMs: 12e3,
      key: SAVE_KEY
    });
  }

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/ui/overlay.ts
  var OverlayController = class extends eventemitter3_default {
    titleOverlay;
    hudBar;
    hudShift;
    hudScore;
    hudAcc;
    hudStreak;
    hudLives;
    btnMute;
    btnStart;
    btnStartSkipTut;
    outageBanner;
    tutorialStrip;
    tutorialText;
    btnTutNext;
    feedbackToast;
    guideModal;
    guideBadge;
    guideTitle;
    guideBody;
    guideExampleGlyph;
    guideExampleNote;
    guideTip;
    lexiconModal;
    lexiconContent;
    lexCount;
    tabFamilies;
    tabArchive;
    summaryModal;
    summaryKicker;
    summaryTitle;
    summaryDesc;
    sumScore;
    sumAcc;
    sumStreak;
    btnSummaryNext;
    feedbackTimer = null;
    lexiconTab = "families";
    unlockedWords = /* @__PURE__ */ new Set();
    lexiconOpen = false;
    guideOpen = false;
    constructor() {
      super();
      const byId = (id) => {
        const el = document.getElementById(id);
        if (!el) throw new Error(`Missing UI element #${id}`);
        return el;
      };
      this.titleOverlay = byId("title-overlay");
      this.hudBar = byId("hud-bar");
      this.hudShift = byId("hud-shift");
      this.hudScore = byId("hud-score");
      this.hudAcc = byId("hud-acc");
      this.hudStreak = byId("hud-streak");
      this.hudLives = byId("hud-lives");
      this.btnMute = byId("btn-mute");
      this.btnStart = byId("btn-start");
      this.btnStartSkipTut = byId("btn-start-skip-tut");
      this.outageBanner = byId("outage-banner");
      this.tutorialStrip = byId("tutorial-strip");
      this.tutorialText = byId("tutorial-text");
      this.btnTutNext = byId("btn-tut-next");
      this.feedbackToast = byId("feedback-toast");
      this.guideModal = byId("guide-modal");
      this.guideBadge = byId("guide-badge");
      this.guideTitle = byId("guide-title");
      this.guideBody = byId("guide-body");
      this.guideExampleGlyph = byId("guide-example-glyph");
      this.guideExampleNote = byId("guide-example-note");
      this.guideTip = byId("guide-tip");
      this.lexiconModal = byId("lexicon-modal");
      this.lexiconContent = byId("lexicon-content");
      this.lexCount = byId("lex-count");
      this.tabFamilies = byId("tab-families");
      this.tabArchive = byId("tab-archive");
      this.summaryModal = byId("summary-modal");
      this.summaryKicker = byId("summary-kicker");
      this.summaryTitle = byId("summary-title");
      this.summaryDesc = byId("summary-desc");
      this.sumScore = byId("sum-score");
      this.sumAcc = byId("sum-acc");
      this.sumStreak = byId("sum-streak");
      this.btnSummaryNext = byId("btn-summary-next");
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const hintEl = document.getElementById("title-controls-hint");
      if (hintEl) {
        hintEl.textContent = isCoarse ? "Tap any sorting gate to route incoming speech scrolls." : "Click any sorting gate \u2014 or press keys 1\u20135 / Left-Right + Space to route scrolls.";
      }
      this.bindEvents(byId);
    }
    bindEvents(byId) {
      this.btnStart.addEventListener("click", () => this.emit("start", false));
      this.btnStartSkipTut.addEventListener("click", () => this.emit("start", true));
      byId("btn-title-lexicon").addEventListener("click", () => this.openLexicon());
      byId("btn-lexicon").addEventListener("click", () => this.toggleLexicon());
      byId("btn-summary-lexicon").addEventListener("click", () => this.openLexicon());
      byId("btn-lexicon-close").addEventListener("click", () => this.closeLexicon());
      this.tabFamilies.addEventListener("click", () => {
        this.lexiconTab = "families";
        this.renderLexicon();
      });
      this.tabArchive.addEventListener("click", () => {
        this.lexiconTab = "archive";
        this.renderLexicon();
      });
      byId("btn-guide-ok").addEventListener("click", () => this.closeGuide());
      byId("btn-tut-next").addEventListener("click", () => this.emit("tutorialNext"));
      byId("btn-tut-skip").addEventListener("click", () => this.emit("tutorialSkip"));
      byId("btn-listen").addEventListener("click", () => this.emit("replayCue"));
      byId("btn-outage-cue").addEventListener("click", () => this.emit("replayCue"));
      this.btnMute.addEventListener("click", () => this.emit("toggleMute"));
      this.btnSummaryNext.addEventListener("click", () => {
        this.summaryModal.classList.add("hidden");
        this.emit("nextShift");
      });
      byId("btn-summary-retry").addEventListener("click", () => {
        this.summaryModal.classList.add("hidden");
        this.emit("retryShift");
      });
    }
    applySaveData(save) {
      this.unlockedWords = new Set(save.unlockedWords);
      this.lexCount.textContent = String(this.unlockedWords.size);
      if (save.tutorialCompleted && save.highestShift > 1) {
        this.btnStartSkipTut.textContent = `Continue (Shift ${save.highestShift})`;
        this.btnStartSkipTut.classList.remove("hidden");
      } else {
        this.btnStartSkipTut.classList.add("hidden");
      }
    }
    unlockWord(wordId) {
      this.unlockedWords.add(wordId);
      this.lexCount.textContent = String(this.unlockedWords.size);
    }
    setMuted(muted) {
      this.btnMute.textContent = muted ? "Audio: Off" : "Audio: On";
    }
    isModalOpen() {
      return this.guideOpen || this.lexiconOpen;
    }
    showTitle() {
      this.titleOverlay.classList.remove("hidden");
      this.hudBar.classList.add("hidden");
      this.outageBanner.classList.add("hidden");
      this.tutorialStrip.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
    }
    hideTitle() {
      this.titleOverlay.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
    }
    updateHud(state) {
      this.hudShift.textContent = state.screen === "tutorial" ? "Tutorial" : `${state.shift}/5 (${state.shiftProgress}/${state.shiftTarget})`;
      this.hudScore.textContent = String(state.score);
      this.hudAcc.textContent = `${state.accuracy}%`;
      this.hudStreak.textContent = String(state.streak);
      this.hudLives.textContent = String(state.lives);
      if (state.powerOutage && state.screen === "playing") {
        this.outageBanner.classList.remove("hidden");
      } else {
        this.outageBanner.classList.add("hidden");
      }
    }
    showTutorialBanner(badge, htmlText, showNextBtn, nextLabel = "Got It") {
      this.tutorialText.innerHTML = `<span class="tut-badge">${badge}</span>${htmlText}`;
      const skipBtn = document.getElementById("btn-tut-skip");
      if (showNextBtn) {
        this.btnTutNext.textContent = nextLabel;
        this.btnTutNext.classList.remove("hidden");
        skipBtn?.classList.add("hidden");
      } else {
        this.btnTutNext.classList.add("hidden");
        skipBtn?.classList.remove("hidden");
      }
      this.tutorialStrip.classList.remove("hidden");
    }
    hideTutorialBanner() {
      this.tutorialStrip.classList.add("hidden");
    }
    showFeedback(message, kind) {
      this.feedbackToast.textContent = message;
      this.feedbackToast.className = `feedback-toast ${kind}`;
      this.feedbackToast.classList.remove("hidden");
      if (this.feedbackTimer !== null) {
        window.clearTimeout(this.feedbackTimer);
      }
      this.feedbackTimer = window.setTimeout(() => {
        this.feedbackToast.classList.add("hidden");
        this.feedbackTimer = null;
      }, kind === "wrong" ? 3600 : 2200);
    }
    showGuide(guide) {
      this.guideOpen = true;
      this.guideBadge.textContent = guide.badge;
      this.guideBadge.style.background = guide.badgeColor;
      this.guideTitle.textContent = guide.title;
      this.guideBody.textContent = guide.body;
      this.guideExampleGlyph.textContent = guide.exampleGlyph;
      this.guideExampleNote.textContent = guide.exampleNote;
      this.guideTip.textContent = guide.tip;
      this.guideModal.classList.remove("hidden");
    }
    closeGuide() {
      if (!this.guideOpen) return;
      this.guideOpen = false;
      this.guideModal.classList.add("hidden");
      this.emit("guideDismissed");
    }
    openLexicon() {
      this.lexiconOpen = true;
      this.renderLexicon();
      this.lexiconModal.classList.remove("hidden");
      this.emit("lexiconToggled", true);
    }
    closeLexicon() {
      if (!this.lexiconOpen) return;
      this.lexiconOpen = false;
      this.lexiconModal.classList.add("hidden");
      this.emit("lexiconToggled", false);
    }
    toggleLexicon() {
      if (this.lexiconOpen) {
        this.closeLexicon();
      } else {
        this.openLexicon();
      }
    }
    renderLexicon() {
      this.tabFamilies.classList.toggle("active", this.lexiconTab === "families");
      this.tabArchive.classList.toggle("active", this.lexiconTab === "archive");
      this.lexiconContent.innerHTML = "";
      if (this.lexiconTab === "families") {
        for (const id of FAMILY_ORDER) {
          const fam = SCRIPT_FAMILIES[id];
          const card = document.createElement("div");
          card.className = "lex-card";
          card.innerHTML = `
          <div class="lex-card-top">
            <span class="lex-glyph">${fam.emblem} ${fam.name}</span>
            <span class="lex-tag" style="background:${fam.colorHex};">Key ${fam.keyNumber}</span>
          </div>
          <div class="lex-meta"><strong>${fam.tagline}</strong></div>
          <div class="lex-meta">${fam.plainDefinition}</div>
          <div class="lex-meta" style="margin-top:4px;color:#1e2330;"><strong>Example:</strong> ${fam.anatomyExample}</div>
          <div class="lex-meta" style="font-style:italic;">Outage Cue: ${fam.acousticDescription}</div>
        `;
          this.lexiconContent.appendChild(card);
        }
      } else {
        for (const word of WORD_ENTRIES) {
          const unlocked = this.unlockedWords.has(word.id);
          const fam = SCRIPT_FAMILIES[word.family];
          const card = document.createElement("div");
          card.className = unlocked ? "lex-card" : "lex-card locked";
          if (unlocked) {
            card.innerHTML = `
            <div class="lex-card-top">
              <span class="lex-glyph">${word.scriptText}</span>
              <span class="lex-tag" style="background:${fam.colorHex};">${fam.shortName}</span>
            </div>
            <div class="lex-meta"><strong>${word.pronunciation}</strong> \u2014 ${word.meaning}</div>
            <div class="lex-meta">${word.language} \xB7 ${word.structureHint}</div>
          `;
          } else {
            card.innerHTML = `
            <div class="lex-card-top">
              <span class="lex-glyph">???</span>
              <span class="lex-tag" style="background:#7a6f5d;">Locked</span>
            </div>
            <div class="lex-meta">Decode this ${word.category} in Shift ${word.minShift}+ to add it to your archive.</div>
          `;
          }
          this.lexiconContent.appendChild(card);
        }
      }
    }
    showSummary(opts) {
      this.summaryKicker.textContent = opts.won ? `Shift ${opts.shift} Complete` : "Archive Jammed";
      this.summaryTitle.textContent = opts.won ? opts.hasNextShift ? opts.shiftTitle : "Grand Atlas Mastered!" : "Out of Archival Seals";
      this.summaryDesc.textContent = opts.won ? opts.hasNextShift ? "Splendid curatorial sorting! Ready to unlock the next writing system?" : "You have mastered all 5 global writing systems\u2014Logograms, Syllabaries, Abjads, Abugidas, and Alphabets!" : "Too many scrolls slipped past or misrouted. Review the Lexicon and try this shift again!";
      this.sumScore.textContent = String(opts.score);
      this.sumAcc.textContent = `${opts.accuracy}%`;
      this.sumStreak.textContent = String(opts.bestStreak);
      if (opts.won && opts.hasNextShift) {
        this.btnSummaryNext.textContent = `Start Shift ${opts.shift + 1}`;
        this.btnSummaryNext.classList.remove("hidden");
      } else if (opts.won && !opts.hasNextShift) {
        this.btnSummaryNext.textContent = "Play Again (Shift 1)";
        this.btnSummaryNext.classList.remove("hidden");
      } else {
        this.btnSummaryNext.classList.add("hidden");
      }
      this.summaryModal.classList.remove("hidden");
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
      submitter._renderOptions.wrapFrame = !hwRepeat;
      if (hwRepeat) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new AtlasAudio();
    const overlay = new OverlayController();
    const saveData = await loadAtlasSave();
    overlay.applySaveData(saveData);
    overlay.setMuted(audio.isMuted());
    audio.preload().catch(() => {
    });
    const atlasScene = new AtlasScene();
    atlasScene.setBridge({
      audio,
      overlay,
      saveData,
      onSaveChanged: () => {
        saveAtlasSave(saveData).catch(() => {
        });
      }
    });
    bindAtlasAutoSave(() => saveData);
    overlay.on("start", (skipTutorial) => atlasScene.startGame(skipTutorial));
    overlay.on("guideDismissed", () => atlasScene.onGuideDismissed());
    overlay.on("tutorialNext", () => atlasScene.advanceTutorialBanner());
    overlay.on("tutorialSkip", () => atlasScene.skipTutorial());
    overlay.on("replayCue", () => atlasScene.replayCurrentTokenCue());
    overlay.on("toggleMute", () => {
      const muted = audio.toggleMute();
      overlay.setMuted(muted);
    });
    overlay.on("lexiconToggled", (open) => atlasScene.setModalPaused(open));
    overlay.on("nextShift", () => atlasScene.startNextShift());
    overlay.on("retryShift", () => atlasScene.retryCurrentShift());
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#2b1f16",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [atlasScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return atlasScene.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          atlasScene.stepSimulation(dt);
        }
      },
      pause() {
        atlasScene.setModalPaused(true);
      },
      resume() {
        atlasScene.setModalPaused(false);
      },
      routeToGate(gateIndex) {
        return atlasScene.routeActiveTokenToGate(gateIndex);
      },
      startGame(skipTutorial = false) {
        atlasScene.startGame(skipTutorial);
      },
      dismissModal() {
        overlay.closeGuide();
        overlay.closeLexicon();
      }
    };
  }
  boot().catch((err) => {
    console.error("Failed to boot Writing Systems Atlas:", err);
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTQxVXlycC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL2F0bGFzQXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9BdGxhc1NjZW5lLnRzIiwgIi4uL3NyYy9kYXRhL3NjcmlwdHMudHMiLCAiLi4vc3JjL3N0YXRlL3N0b3JhZ2UudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvdWkvb3ZlcmxheS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQXRsYXNBdWRpbyB9IGZyb20gJy4vYXVkaW8vYXRsYXNBdWRpbyc7XG5pbXBvcnQgeyBBdGxhc1NjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQXRsYXNTY2VuZSc7XG5pbXBvcnQgeyBiaW5kQXRsYXNBdXRvU2F2ZSwgbG9hZEF0bGFzU2F2ZSwgc2F2ZUF0bGFzU2F2ZSB9IGZyb20gJy4vc3RhdGUvc3RvcmFnZSc7XG5pbXBvcnQgeyBPdmVybGF5Q29udHJvbGxlciB9IGZyb20gJy4vdWkvb3ZlcmxheSc7XG5cbi8qKlxuICogUGhhc2VyIDQgVGlsZVNwcml0ZSBoYXJkd2FyZS1yZXBlYXQgcGF0Y2ggdG8gZWxpbWluYXRlIDEtMnB4IG1pcG1hcCBVViBzZWFtc1xuICogd2hlbiBMSU5FQVJfTUlQTUFQX0xJTkVBUiBpcyBhY3RpdmUgb24gV2ViR0wgMS5cbiAqL1xuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgYW55KT8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKTtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKTtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIGN0eDogYW55LCBnbzogYW55LCBlbDogYW55KSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgYnVuZGxlZCBTcGVjdHJhbCBvZmZsaW5lIGZvbnRzIGJlZm9yZSBkcmF3aW5nIFBoYXNlciBjYW52YXMgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gcHJvY2VlZCB3aXRoIGZhbGxiYWNrXG4gICAgfVxuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgQXRsYXNBdWRpbygpO1xuICBjb25zdCBvdmVybGF5ID0gbmV3IE92ZXJsYXlDb250cm9sbGVyKCk7XG4gIGNvbnN0IHNhdmVEYXRhID0gYXdhaXQgbG9hZEF0bGFzU2F2ZSgpO1xuXG4gIG92ZXJsYXkuYXBwbHlTYXZlRGF0YShzYXZlRGF0YSk7XG4gIG92ZXJsYXkuc2V0TXV0ZWQoYXVkaW8uaXNNdXRlZCgpKTtcblxuICAvLyBQcmVsb2FkIGF1ZGlvIGFzc2V0cyBhc3luY2hyb25vdXNseVxuICBhdWRpby5wcmVsb2FkKCkuY2F0Y2goKCkgPT4ge30pO1xuXG4gIGNvbnN0IGF0bGFzU2NlbmUgPSBuZXcgQXRsYXNTY2VuZSgpO1xuICBhdGxhc1NjZW5lLnNldEJyaWRnZSh7XG4gICAgYXVkaW8sXG4gICAgb3ZlcmxheSxcbiAgICBzYXZlRGF0YSxcbiAgICBvblNhdmVDaGFuZ2VkOiAoKSA9PiB7XG4gICAgICBzYXZlQXRsYXNTYXZlKHNhdmVEYXRhKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfVxuICB9KTtcblxuICBiaW5kQXRsYXNBdXRvU2F2ZSgoKSA9PiBzYXZlRGF0YSk7XG5cbiAgLy8gV2lyZSBvdmVybGF5IGV2ZW50cyB0byBzY2VuZVxuICBvdmVybGF5Lm9uKCdzdGFydCcsIChza2lwVHV0b3JpYWwpID0+IGF0bGFzU2NlbmUuc3RhcnRHYW1lKHNraXBUdXRvcmlhbCkpO1xuICBvdmVybGF5Lm9uKCdndWlkZURpc21pc3NlZCcsICgpID0+IGF0bGFzU2NlbmUub25HdWlkZURpc21pc3NlZCgpKTtcbiAgb3ZlcmxheS5vbigndHV0b3JpYWxOZXh0JywgKCkgPT4gYXRsYXNTY2VuZS5hZHZhbmNlVHV0b3JpYWxCYW5uZXIoKSk7XG4gIG92ZXJsYXkub24oJ3R1dG9yaWFsU2tpcCcsICgpID0+IGF0bGFzU2NlbmUuc2tpcFR1dG9yaWFsKCkpO1xuICBvdmVybGF5Lm9uKCdyZXBsYXlDdWUnLCAoKSA9PiBhdGxhc1NjZW5lLnJlcGxheUN1cnJlbnRUb2tlbkN1ZSgpKTtcbiAgb3ZlcmxheS5vbigndG9nZ2xlTXV0ZScsICgpID0+IHtcbiAgICBjb25zdCBtdXRlZCA9IGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBvdmVybGF5LnNldE11dGVkKG11dGVkKTtcbiAgfSk7XG4gIG92ZXJsYXkub24oJ2xleGljb25Ub2dnbGVkJywgKG9wZW4pID0+IGF0bGFzU2NlbmUuc2V0TW9kYWxQYXVzZWQob3BlbikpO1xuICBvdmVybGF5Lm9uKCduZXh0U2hpZnQnLCAoKSA9PiBhdGxhc1NjZW5lLnN0YXJ0TmV4dFNoaWZ0KCkpO1xuICBvdmVybGF5Lm9uKCdyZXRyeVNoaWZ0JywgKCkgPT4gYXRsYXNTY2VuZS5yZXRyeUN1cnJlbnRTaGlmdCgpKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMyYjFmMTYnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUlxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUidcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdFxuICAgIH0sXG4gICAgc2NlbmU6IFthdGxhc1NjZW5lXVxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGRlYnVnICYgcGxheXRlc3QgaGFuZGxlXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBhdGxhc1NjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBhdGxhc1NjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgYXRsYXNTY2VuZS5zZXRNb2RhbFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGF0bGFzU2NlbmUuc2V0TW9kYWxQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgcm91dGVUb0dhdGUoZ2F0ZUluZGV4OiBudW1iZXIpIHtcbiAgICAgIHJldHVybiBhdGxhc1NjZW5lLnJvdXRlQWN0aXZlVG9rZW5Ub0dhdGUoZ2F0ZUluZGV4KTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZShza2lwVHV0b3JpYWwgPSBmYWxzZSkge1xuICAgICAgYXRsYXNTY2VuZS5zdGFydEdhbWUoc2tpcFR1dG9yaWFsKTtcbiAgICB9LFxuICAgIGRpc21pc3NNb2RhbCgpIHtcbiAgICAgIG92ZXJsYXkuY2xvc2VHdWlkZSgpO1xuICAgICAgb3ZlcmxheS5jbG9zZUxleGljb24oKTtcbiAgICB9XG4gIH07XG59XG5cbmJvb3QoKS5jYXRjaCgoZXJyKSA9PiB7XG4gIGNvbnNvbGUuZXJyb3IoJ0ZhaWxlZCB0byBib290IFdyaXRpbmcgU3lzdGVtcyBBdGxhczonLCBlcnIpO1xufSk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHsgU2NyaXB0RmFtaWx5SWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBBdGxhc0F1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3dyaXRpbmdfc3lzdGVtc19hdGxhc19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1XG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1nci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fYXRsYXMubXAzJyxcbiAgICAgIHJvdXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9yb3V0ZS53YXYnLFxuICAgICAgY29ycmVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfY29ycmVjdC53YXYnLFxuICAgICAgd3Jvbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dyb25nLndhdicsXG4gICAgICBndWlkZTogJ2Fzc2V0cy9hdWRpby9zZnhfZ3VpZGUud2F2JyxcbiAgICAgIG91dGFnZTogJ2Fzc2V0cy9hdWRpby9zZnhfb3V0YWdlLndhdicsXG4gICAgICBzaGlmdF9jbGVhcjogJ2Fzc2V0cy9hdWRpby9zZnhfc2hpZnRfY2xlYXIud2F2J1xuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHBsYXlSb3V0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdyb3V0ZScsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDYgfSk7XG4gIH1cblxuICBwbGF5Q29ycmVjdChzdHJlYWsgPSAxKTogdm9pZCB7XG4gICAgY29uc3QgcmF0ZSA9IE1hdGgubWluKDEuMjIsIDAuOTYgKyBNYXRoLm1pbihzdHJlYWssIDgpICogMC4wMyk7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY29ycmVjdCcsIHsgdm9sdW1lOiAwLjc4LCByYXRlIH0pO1xuICB9XG5cbiAgcGxheVdyb25nKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3dyb25nJywgeyB2b2x1bWU6IDAuNzIgfSk7XG4gIH1cblxuICBwbGF5R3VpZGUoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnZ3VpZGUnLCB7IHZvbHVtZTogMC41OCB9KTtcbiAgfVxuXG4gIHBsYXlPdXRhZ2UoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnb3V0YWdlJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gIH1cblxuICBwbGF5U2hpZnRDbGVhcigpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdzaGlmdF9jbGVhcicsIHsgdm9sdW1lOiAwLjggfSk7XG4gIH1cblxuICAvKipcbiAgICogU3ludGhlc2l6ZXMgYSBkaXN0aW5jdCwgbXVzaWNhbCBhY291c3RpYyBzaWduYXR1cmUgZm9yIGVhY2ggb2YgdGhlIDUgd3JpdGluZyBzeXN0ZW1zXG4gICAqIG9uIHRoZSBzaGFyZWQgQXVkaW9Db250ZXh0IC0+IHNmeEdhaW4gYnVzIHNvIHBvd2VyLW91dGFnZSBzb3J0aW5nIHdvcmtzIGNsZWFubHkgYnkgZWFyLlxuICAgKi9cbiAgcGxheVNjcmlwdEN1ZShmYW1pbHk6IFNjcmlwdEZhbWlseUlkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWdyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWdyLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMubWdyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWRlc3QpIHJldHVybjtcbiAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgY3R4LnJlc3VtZSgpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWUgKyAwLjAyO1xuXG4gICAgY29uc3Qgc2NoZWR1bGVUb25lID0gKFxuICAgICAgc3RhcnRPZmZzZXQ6IG51bWJlcixcbiAgICAgIGZyZXE6IG51bWJlcixcbiAgICAgIGR1cjogbnVtYmVyLFxuICAgICAgdHlwZTogT3NjaWxsYXRvclR5cGUsXG4gICAgICBwZWFrR2FpbjogbnVtYmVyXG4gICAgKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyArIHN0YXJ0T2Zmc2V0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIHN0YXJ0T2Zmc2V0KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKHBlYWtHYWluLCBub3cgKyBzdGFydE9mZnNldCArIDAuMDE1KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgc3RhcnRPZmZzZXQgKyBkdXIpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgICBvc2Muc3RhcnQobm93ICsgc3RhcnRPZmZzZXQpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgc3RhcnRPZmZzZXQgKyBkdXIgKyAwLjAyKTtcbiAgICB9O1xuXG4gICAgc3dpdGNoIChmYW1pbHkpIHtcbiAgICAgIGNhc2UgJ2xvZ29ncmFtJzpcbiAgICAgICAgLy8gRGVlcCBzaW5nbGUgcmVzb25hbnQgdGVtcGxlIGJlbGwgY2hvcmQgKG1lYW5pbmcgKyBzb3VuZCBmdXNlZCBpbiBvbmUgdW5pZmllZCBzdHJpa2UpXG4gICAgICAgIHNjaGVkdWxlVG9uZSgwLjAsIDI2MS42MywgMC41OCwgJ3NpbmUnLCAwLjM0KTtcbiAgICAgICAgc2NoZWR1bGVUb25lKDAuMCwgMzkyLjAsIDAuNTIsICd0cmlhbmdsZScsIDAuMjIpO1xuICAgICAgICBzY2hlZHVsZVRvbmUoMC4wLCA1MjMuMjUsIDAuNDQsICdzaW5lJywgMC4xNik7XG4gICAgICAgIGJyZWFrO1xuXG4gICAgICBjYXNlICdzeWxsYWJhcnknOlxuICAgICAgICAvLyBDcmlzcCwgZXZlbiB3b29kZW4gbWFyaW1iYSBzeWxsYWJsZSBiZWF0cyAoa2EgLSBraSAtIGt1KVxuICAgICAgICBzY2hlZHVsZVRvbmUoMC4wLCA1MjMuMjUsIDAuMTIsICd0cmlhbmdsZScsIDAuMjgpO1xuICAgICAgICBzY2hlZHVsZVRvbmUoMC4xNCwgNTg3LjMzLCAwLjEyLCAndHJpYW5nbGUnLCAwLjI4KTtcbiAgICAgICAgc2NoZWR1bGVUb25lKDAuMjgsIDY1OS4yNSwgMC4xMiwgJ3RyaWFuZ2xlJywgMC4yOCk7XG4gICAgICAgIHNjaGVkdWxlVG9uZSgwLjQyLCA3ODMuOTksIDAuMTQsICd0cmlhbmdsZScsIDAuMjUpO1xuICAgICAgICBicmVhaztcblxuICAgICAgY2FzZSAnYWJqYWQnOlxuICAgICAgICAvLyBEcnkgcGx1Y2tlZCBjb25zb25hbnQgcm9vdCB0cmlhZCB3aXRoIGFpcnkgZ2FwcyAodm93ZWxzIG9taXR0ZWQpXG4gICAgICAgIHNjaGVkdWxlVG9uZSgwLjAsIDI5My42NiwgMC4wOSwgJ3Nhd3Rvb3RoJywgMC4xNik7XG4gICAgICAgIHNjaGVkdWxlVG9uZSgwLjE5LCAzNDkuMjMsIDAuMDksICdzYXd0b290aCcsIDAuMTYpO1xuICAgICAgICBzY2hlZHVsZVRvbmUoMC4zOCwgNDQwLjAsIDAuMTEsICdzYXd0b290aCcsIDAuMTYpO1xuICAgICAgICBicmVhaztcblxuICAgICAgY2FzZSAnYWJ1Z2lkYSc6XG4gICAgICAgIC8vIFN1c3RhaW5lZCBjb25zb25hbnQgZHJvbmUgY29yZSArIGJyaWdodCBvcmJpdGluZyB2b3dlbCBncmFjZSBjaGltZXNcbiAgICAgICAgc2NoZWR1bGVUb25lKDAuMCwgMjIwLjAsIDAuNTYsICd0cmlhbmdsZScsIDAuMjIpO1xuICAgICAgICBzY2hlZHVsZVRvbmUoMC4wOCwgNjU5LjI1LCAwLjE0LCAnc2luZScsIDAuMik7XG4gICAgICAgIHNjaGVkdWxlVG9uZSgwLjIyLCA4ODAuMCwgMC4xNiwgJ3NpbmUnLCAwLjIyKTtcbiAgICAgICAgc2NoZWR1bGVUb25lKDAuMzYsIDc4My45OSwgMC4xNiwgJ3NpbmUnLCAwLjE4KTtcbiAgICAgICAgYnJlYWs7XG5cbiAgICAgIGNhc2UgJ2FscGhhYmV0JzpcbiAgICAgICAgLy8gQ2xlYXIgYWx0ZXJuYXRpbmcgcGFpcmVkIGNvbnNvbmFudCAobG93KSAmIHZvd2VsIChoaWdoKSBub3RlcyBzaWRlIGJ5IHNpZGVcbiAgICAgICAgc2NoZWR1bGVUb25lKDAuMCwgMzI5LjYzLCAwLjExLCAnc2luZScsIDAuMjIpO1xuICAgICAgICBzY2hlZHVsZVRvbmUoMC4xMSwgNTIzLjI1LCAwLjExLCAnc2luZScsIDAuMjQpO1xuICAgICAgICBzY2hlZHVsZVRvbmUoMC4yNCwgMzkyLjAsIDAuMTEsICdzaW5lJywgMC4yMik7XG4gICAgICAgIHNjaGVkdWxlVG9uZSgwLjM1LCA2NTkuMjUsIDAuMTMsICdzaW5lJywgMC4yNCk7XG4gICAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEF0bGFzQXVkaW8gfSBmcm9tICcuLi9hdWRpby9hdGxhc0F1ZGlvJztcbmltcG9ydCB7XG4gIENPTkNFUFRfR1VJREVTLFxuICBTQ1JJUFRfRkFNSUxJRVMsXG4gIFNISUZUUyxcbiAgV09SRF9FTlRSSUVTXG59IGZyb20gJy4uL2RhdGEvc2NyaXB0cyc7XG5pbXBvcnQge1xuICBBY3RpdmVUb2tlblNuYXBzaG90LFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgR3VpZGVNb2RhbFBheWxvYWQsXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5Nb2RlLFxuICBTY3JpcHRGYW1pbHlJZCxcbiAgU2hpZnREZWYsXG4gIFdvcmRFbnRyeVxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBPdmVybGF5Q29udHJvbGxlciB9IGZyb20gJy4uL3VpL292ZXJsYXknO1xuXG5pbnRlcmZhY2UgR2F0ZVZpZXcge1xuICBmYW1pbHk6IFNjcmlwdEZhbWlseUlkO1xuICBpbmRleDogbnVtYmVyO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgd2lkdGg6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGhpZ2hsaWdodFJlY3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgYmFkZ2VCZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBlbWJsZW1UZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgbmFtZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBzdWJUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAga2V5QmFkZ2U6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xufVxuXG5pbnRlcmZhY2UgU2Nyb2xsVG9rZW4ge1xuICBpZDogc3RyaW5nO1xuICB3b3JkOiBXb3JkRW50cnk7XG4gIHByb2dyZXNzOiBudW1iZXI7IC8vIDAgKHRvcCBvZiBiZWx0KSAtPiAxIChkaXZlcnRlciBodWIpXG4gIHN0YXRlOiAnYmVsdCcgfCAncm91dGluZyc7XG4gIHJvdXRlVGFyZ2V0R2F0ZUluZGV4OiBudW1iZXI7XG4gIHJvdXRlVDogbnVtYmVyO1xuICBzdGFydFg6IG51bWJlcjtcbiAgc3RhcnRZOiBudW1iZXI7XG4gIG9ic2N1cmVkOiBib29sZWFuO1xuICBjdWVQbGF5ZWQ6IGJvb2xlYW47XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgYmdTcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgc2NyaXB0VGV4dE9iajogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByb25UZXh0T2JqOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgaGludFRleHRPYmo6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBoYXphcmRQaWxsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBBdGxhc1NjZW5lQnJpZGdlIHtcbiAgYXVkaW86IEF0bGFzQXVkaW87XG4gIG92ZXJsYXk6IE92ZXJsYXlDb250cm9sbGVyO1xuICBzYXZlRGF0YTogU2F2ZURhdGE7XG4gIG9uU2F2ZUNoYW5nZWQ6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBBdGxhc1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBicmlkZ2UhOiBBdGxhc1NjZW5lQnJpZGdlO1xuXG4gIC8vIFZpc3VhbCBsYXllcnNcbiAgcHJpdmF0ZSBkZXNrQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYmVsdFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIHJhaWxHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkaXZlcnRlckh1YiE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBvdXRhZ2VPdmVybGF5ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHBhcnRpY2xlR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgLy8gTGF5b3V0IGdlb21ldHJ5XG4gIHByaXZhdGUgY3ggPSA2NDA7XG4gIHByaXZhdGUgYmVsdFRvcCA9IDgwO1xuICBwcml2YXRlIGh1YlkgPSA0MTA7XG4gIHByaXZhdGUgYmVsdFdpZHRoID0gMTcwO1xuXG4gIC8vIEdhdGVzICYgdG9rZW5zXG4gIHByaXZhdGUgZ2F0ZXM6IEdhdGVWaWV3W10gPSBbXTtcbiAgcHJpdmF0ZSB0b2tlbnM6IFNjcm9sbFRva2VuW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IEFycmF5PHtcbiAgICB4OiBudW1iZXI7XG4gICAgeTogbnVtYmVyO1xuICAgIHZ4OiBudW1iZXI7XG4gICAgdnk6IG51bWJlcjtcbiAgICBsaWZlOiBudW1iZXI7XG4gICAgbWF4TGlmZTogbnVtYmVyO1xuICAgIGNvbG9yOiBudW1iZXI7XG4gICAgc2l6ZTogbnVtYmVyO1xuICB9PiA9IFtdO1xuXG4gIC8vIEdhbWVwbGF5IHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBjdXJyZW50U2hpZnROdW0gPSAxO1xuICBwcml2YXRlIGFjdGl2ZVNoaWZ0OiBTaGlmdERlZiA9IFNISUZUU1swXTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSA1O1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgY29ycmVjdENvdW50ID0gMDtcbiAgcHJpdmF0ZSB0b3RhbEF0dGVtcHRzID0gMDtcbiAgcHJpdmF0ZSBzaGlmdFByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBzZWxlY3RlZEdhdGVJbmRleCA9IDA7XG4gIHByaXZhdGUgcG93ZXJPdXRhZ2UgPSBmYWxzZTtcbiAgcHJpdmF0ZSBvdXRhZ2VTb3J0c1JlbWFpbmluZyA9IDA7XG4gIHByaXZhdGUgb3V0YWdlVHJpZ2dlcmVkVGhpc1NoaWZ0ID0gZmFsc2U7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgZ3VpZGVRdWV1ZTogR3VpZGVNb2RhbFBheWxvYWRbXSA9IFtdO1xuICBwcml2YXRlIHNwYXduVGltZXIgPSAwO1xuICBwcml2YXRlIHRva2VuU2VxID0gMDtcbiAgcHJpdmF0ZSByZWNlbnRXb3JkSWRzOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgaHViVGFyZ2V0QW5nbGUgPSAwO1xuICBwcml2YXRlIHB1bHNlQ2xvY2sgPSAwO1xuICBwcml2YXRlIGdhbWVwYWRDb29sZG93biA9IDA7XG4gIHByaXZhdGUgcmVzaXplQm91bmQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0F0bGFzU2NlbmUnIH0pO1xuICB9XG5cbiAgc2V0QnJpZGdlKGJyaWRnZTogQXRsYXNTY2VuZUJyaWRnZSk6IHZvaWQge1xuICAgIHRoaXMuYnJpZGdlID0gYnJpZGdlO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2F0bGFzX2Rlc2snLCAnYXNzZXRzL2JhY2tncm91bmRzL2F0bGFzX2Rlc2sucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjb252ZXlvcl9iZWx0JywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb252ZXlvcl9iZWx0X3N0cmlwLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2Nyb2xsX3Rva2VuJywgJ2Fzc2V0cy9zcHJpdGVzL3Njcm9sbF90b2tlbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2hhemFyZF90b2tlbicsICdhc3NldHMvc3ByaXRlcy9oYXphcmRfdG9rZW4ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzb3J0aW5nX2dhdGUnLCAnYXNzZXRzL3Nwcml0ZXMvc29ydGluZ19nYXRlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGl2ZXJ0ZXJfaHViJywgJ2Fzc2V0cy9zcHJpdGVzL2RpdmVydGVyX2h1Yi5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIHN0YXRlIGNsZWFubHlcbiAgICB0aGlzLnRva2VucyA9IFtdO1xuICAgIHRoaXMuZ2F0ZXMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuZ3VpZGVRdWV1ZSA9IFtdO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zZWxlY3RlZEdhdGVJbmRleCA9IDA7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBkZXNrXG4gICAgdGhpcy5kZXNrQmcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYXRsYXNfZGVzaycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyAyLiBEZWNvcmF0aXZlIGJyYXNzIGd1aWRlIHJhaWxzIGZyb20gZGl2ZXJ0ZXIgaHViIHRvIGdhdGVzXG4gICAgdGhpcy5yYWlsR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuXG4gICAgLy8gMy4gU2Nyb2xsaW5nIGNvbnZleW9yIGJlbHQgVGlsZVNwcml0ZSAoMjU2eDEwMjQgcG93ZXItb2YtdHdvKVxuICAgIHRoaXMuYmVsdFNwcml0ZSA9IHRoaXMuYWRkLnRpbGVTcHJpdGUoMCwgMCwgMTcwLCAzNjAsICdjb252ZXlvcl9iZWx0Jykuc2V0T3JpZ2luKDAuNSwgMCkuc2V0RGVwdGgoMyk7XG5cbiAgICAvLyA0LiBEaXZlcnRlciBBc3Ryb2xhYmUgSHViXG4gICAgdGhpcy5kaXZlcnRlckh1YiA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdkaXZlcnRlcl9odWInKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDEyKTtcblxuICAgIC8vIDUuIEFyY2hpdmFsIFBvd2VyIE91dGFnZSB3YXJtIGRhcmtuZXNzIHZlaWxcbiAgICB0aGlzLm91dGFnZU92ZXJsYXkgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE1KTtcblxuICAgIC8vIDYuIFBhcnRpY2xlIGJ1cnN0IGxheWVyXG4gICAgdGhpcy5wYXJ0aWNsZUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyNSk7XG5cbiAgICAvLyBCdWlsZCBkZWZhdWx0IDUtZ2F0ZSBzaG93Y2FzZSBiZWhpbmQgdGl0bGUgc2NyZWVuXG4gICAgdGhpcy5yZWJ1aWxkR2F0ZXMoWydsb2dvZ3JhbScsICdzeWxsYWJhcnknLCAnYWJqYWQnLCAnYWJ1Z2lkYScsICdhbHBoYWJldCddKTtcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuXG4gICAgaWYgKCF0aGlzLnJlc2l6ZUJvdW5kKSB7XG4gICAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgICB0aGlzLnJlc2l6ZUJvdW5kID0gdHJ1ZTtcbiAgICB9XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUJvdW5kKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgICAgIHRoaXMucmVzaXplQm91bmQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG4gICAgdGhpcy5icmlkZ2Uub3ZlcmxheS5zaG93VGl0bGUoKTtcbiAgICB0aGlzLmJyaWRnZS5vdmVybGF5LnVwZGF0ZUh1ZCh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmQoKTogdm9pZCB7XG4gICAgY29uc3Qga2IgPSB0aGlzLmlucHV0LmtleWJvYXJkO1xuICAgIGlmICgha2IpIHJldHVybjtcblxuICAgIGtiLm9uKCdrZXlkb3duJywgKGV2OiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBpZiAoZXYucmVwZWF0KSByZXR1cm47XG5cbiAgICAgIGlmIChldi5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIGlmICh0aGlzLmJyaWRnZS5vdmVybGF5LmlzTW9kYWxPcGVuKCkpIHtcbiAgICAgICAgICB0aGlzLmJyaWRnZS5vdmVybGF5LmNsb3NlR3VpZGUoKTtcbiAgICAgICAgICB0aGlzLmJyaWRnZS5vdmVybGF5LmNsb3NlTGV4aWNvbigpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGV2LmtleSA9PT0gJ20nIHx8IGV2LmtleSA9PT0gJ00nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5icmlkZ2UuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLmJyaWRnZS5vdmVybGF5LnNldE11dGVkKG11dGVkKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoZXYua2V5ID09PSAnbCcgfHwgZXYua2V5ID09PSAnTCcpIHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgfHwgdGhpcy5zY3JlZW4gPT09ICd0dXRvcmlhbCcgfHwgdGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgICB0aGlzLmJyaWRnZS5vdmVybGF5LnRvZ2dsZUxleGljb24oKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmJyaWRnZS5vdmVybGF5LmlzTW9kYWxPcGVuKCkpIHtcbiAgICAgICAgaWYgKGV2LmtleSA9PT0gJ0VudGVyJyB8fCBldi5rZXkgPT09ICcgJykge1xuICAgICAgICAgIHRoaXMuYnJpZGdlLm92ZXJsYXkuY2xvc2VHdWlkZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgJiYgdGhpcy5zY3JlZW4gIT09ICd0dXRvcmlhbCcpIHJldHVybjtcblxuICAgICAgaWYgKGV2LmtleSA9PT0gJ3InIHx8IGV2LmtleSA9PT0gJ1InKSB7XG4gICAgICAgIHRoaXMucmVwbGF5Q3VycmVudFRva2VuQ3VlKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gTnVtYmVyIGtleXMgMS01IHJvdXRlIGRpcmVjdGx5IHRvIGdhdGUgbWF0Y2hpbmcgdGhhdCBmYW1pbHkga2V5TnVtYmVyIChvciB2aXNpYmxlIGdhdGUgaW5kZXgpXG4gICAgICBpZiAoZXYua2V5ID49ICcxJyAmJiBldi5rZXkgPD0gJzUnKSB7XG4gICAgICAgIGNvbnN0IG51bSA9IE51bWJlcihldi5rZXkpO1xuICAgICAgICBjb25zdCBieUtleU51bSA9IHRoaXMuZ2F0ZXMuZmluZEluZGV4KChnKSA9PiBTQ1JJUFRfRkFNSUxJRVNbZy5mYW1pbHldLmtleU51bWJlciA9PT0gbnVtKTtcbiAgICAgICAgY29uc3QgdGFyZ2V0SWR4ID0gYnlLZXlOdW0gPj0gMCA/IGJ5S2V5TnVtIDogbnVtIC0gMTtcbiAgICAgICAgaWYgKHRhcmdldElkeCA+PSAwICYmIHRhcmdldElkeCA8IHRoaXMuZ2F0ZXMubGVuZ3RoKSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RHYXRlKHRhcmdldElkeCk7XG4gICAgICAgICAgdGhpcy5yb3V0ZUFjdGl2ZVRva2VuVG9HYXRlKHRhcmdldElkeCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoZXYua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBldi5rZXkgPT09ICdhJyB8fCBldi5rZXkgPT09ICdBJykge1xuICAgICAgICB0aGlzLnNlbGVjdEdhdGUoKHRoaXMuc2VsZWN0ZWRHYXRlSW5kZXggLSAxICsgdGhpcy5nYXRlcy5sZW5ndGgpICUgdGhpcy5nYXRlcy5sZW5ndGgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChldi5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBldi5rZXkgPT09ICdkJyB8fCBldi5rZXkgPT09ICdEJykge1xuICAgICAgICB0aGlzLnNlbGVjdEdhdGUoKHRoaXMuc2VsZWN0ZWRHYXRlSW5kZXggKyAxKSAlIHRoaXMuZ2F0ZXMubGVuZ3RoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoZXYua2V5ID09PSAnICcgfHwgZXYua2V5ID09PSAnRW50ZXInIHx8IGV2LmtleSA9PT0gJ0Fycm93RG93bicgfHwgZXYua2V5ID09PSAncycgfHwgZXYua2V5ID09PSAnUycpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5yb3V0ZUFjdGl2ZVRva2VuVG9HYXRlKHRoaXMuc2VsZWN0ZWRHYXRlSW5kZXgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgLy8gLS0tIFB1YmxpYyBDb250cm9sIE1ldGhvZHMgKGNhbGxlZCBmcm9tIE92ZXJsYXkgJiB3aW5kb3cuZ2FtZSkgLS0tXG5cbiAgc3RhcnRHYW1lKHNraXBUdXRvcmlhbCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5icmlkZ2UuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmJyaWRnZS5vdmVybGF5LmhpZGVUaXRsZSgpO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuY29ycmVjdENvdW50ID0gMDtcbiAgICB0aGlzLnRvdGFsQXR0ZW1wdHMgPSAwO1xuXG4gICAgaWYgKCFza2lwVHV0b3JpYWwgJiYgIXRoaXMuYnJpZGdlLnNhdmVEYXRhLnR1dG9yaWFsQ29tcGxldGVkKSB7XG4gICAgICB0aGlzLnN0YXJ0VHV0b3JpYWwoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3Qgc3RhcnRTaGlmdCA9IHNraXBUdXRvcmlhbCA/IE1hdGgubWF4KDEsIHRoaXMuYnJpZGdlLnNhdmVEYXRhLmhpZ2hlc3RTaGlmdCkgOiAxO1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KHN0YXJ0U2hpZnQpO1xuICAgIH1cbiAgfVxuXG4gIHN0YXJ0VHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhclRva2VucygpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3R1dG9yaWFsJztcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDU7XG4gICAgdGhpcy5wb3dlck91dGFnZSA9IGZhbHNlO1xuICAgIHRoaXMucmVidWlsZEdhdGVzKFsnbG9nb2dyYW0nLCAnYWxwaGFiZXQnXSk7XG4gICAgdGhpcy5zZWxlY3RHYXRlKDApO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG5cbiAgICAvLyBTcGF3biBmaXJzdCBndWlkZWQgc2Nyb2xsIChDaGluZXNlIExvZ29ncmFtOiBcdTRGNjBcdTU5N0QpXG4gICAgY29uc3QgbmloYW8gPSBXT1JEX0VOVFJJRVMuZmluZCgodykgPT4gdy5pZCA9PT0gJ2xvZ29fbmloYW8nKSA/PyBXT1JEX0VOVFJJRVNbMF07XG4gICAgY29uc3QgdG9rID0gdGhpcy5zcGF3blNwZWNpZmljVG9rZW4obmloYW8sIGZhbHNlKTtcbiAgICB0b2sucHJvZ3Jlc3MgPSAwLjYyO1xuICAgIHRoaXMucG9zaXRpb25Ub2tlbk9uQmVsdCh0b2spO1xuXG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgY29uc3QgYWN0aW9uSGludCA9IGlzQ29hcnNlID8gJ1RhcCB0aGUgPHN0cm9uZz5Mb2dvZ3JhbXM8L3N0cm9uZz4gZ2F0ZScgOiAnQ2xpY2sgdGhlIDxzdHJvbmc+TG9nb2dyYW1zPC9zdHJvbmc+IGdhdGUgKG9yIHByZXNzIDxzdHJvbmc+MTwvc3Ryb25nPiknO1xuICAgIHRoaXMuYnJpZGdlLm92ZXJsYXkuc2hvd1R1dG9yaWFsQmFubmVyKFxuICAgICAgJ1N0ZXAgMSAvIDMnLFxuICAgICAgYFdlbGNvbWUsIEN1cmF0b3IhIFRoaXMgc2Nyb2xsIHNob3dzIDxzdHJvbmc+XHU0RjYwXHU1OTdEIChuXHUwMUQwIGhcdTAxQ0VvKTwvc3Ryb25nPlx1MjAxNHR3byBDaGluZXNlIG1lYW5pbmcrc291bmQgYmxvY2tzLiAke2FjdGlvbkhpbnR9IHRvIHNvcnQgaXQhYCxcbiAgICAgIGZhbHNlXG4gICAgKTtcbiAgICB0aGlzLmJyaWRnZS5vdmVybGF5LnVwZGF0ZUh1ZCh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgYWR2YW5jZVR1dG9yaWFsQmFubmVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3R1dG9yaWFsJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA+PSAyKSB7XG4gICAgICB0aGlzLmZpbmlzaFR1dG9yaWFsKCk7XG4gICAgfVxuICB9XG5cbiAgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy5icmlkZ2Uub3ZlcmxheS5oaWRlVHV0b3JpYWxCYW5uZXIoKTtcbiAgICB0aGlzLmJyaWRnZS5zYXZlRGF0YS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgdGhpcy5icmlkZ2Uub25TYXZlQ2hhbmdlZCgpO1xuICAgIHRoaXMuc3RhcnRTaGlmdCgxKTtcbiAgfVxuXG4gIHN0YXJ0U2hpZnQoc2hpZnROdW1iZXI6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgxLCBNYXRoLm1pbihTSElGVFMubGVuZ3RoLCBzaGlmdE51bWJlcikpO1xuICAgIHRoaXMuY3VycmVudFNoaWZ0TnVtID0gY2xhbXBlZDtcbiAgICB0aGlzLmFjdGl2ZVNoaWZ0ID0gU0hJRlRTW2NsYW1wZWQgLSAxXTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxpdmVzID0gNTtcbiAgICB0aGlzLnNoaWZ0UHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnBvd2VyT3V0YWdlID0gZmFsc2U7XG4gICAgdGhpcy5vdXRhZ2VTb3J0c1JlbWFpbmluZyA9IDA7XG4gICAgdGhpcy5vdXRhZ2VUcmlnZ2VyZWRUaGlzU2hpZnQgPSBmYWxzZTtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjU7XG4gICAgdGhpcy5yZWNlbnRXb3JkSWRzID0gW107XG4gICAgdGhpcy5jbGVhclRva2VucygpO1xuXG4gICAgdGhpcy5yZWJ1aWxkR2F0ZXModGhpcy5hY3RpdmVTaGlmdC5hY3RpdmVGYW1pbGllcyk7XG4gICAgdGhpcy5zZWxlY3RHYXRlKDApO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG5cbiAgICAvLyBRdWV1ZSBhdXRvbWF0aWMgcGxhaW4tbGFuZ3VhZ2UgZ3VpZGVzIGZvciBuZXdseSB1bmxvY2tlZCBzY3JpcHQgZmFtaWxpZXNcbiAgICB0aGlzLmd1aWRlUXVldWUgPSBbXTtcbiAgICBmb3IgKGNvbnN0IGZhbSBvZiB0aGlzLmFjdGl2ZVNoaWZ0LmFjdGl2ZUZhbWlsaWVzKSB7XG4gICAgICBjb25zdCBndWlkZUtleSA9IGBmYW1pbHlfJHtmYW19YDtcbiAgICAgIGlmICghdGhpcy5icmlkZ2Uuc2F2ZURhdGEuc2Vlbkd1aWRlcy5pbmNsdWRlcyhndWlkZUtleSkgJiYgQ09OQ0VQVF9HVUlERVNbZ3VpZGVLZXldKSB7XG4gICAgICAgIHRoaXMuZ3VpZGVRdWV1ZS5wdXNoKENPTkNFUFRfR1VJREVTW2d1aWRlS2V5XSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5wcmVzZW50TmV4dEd1aWRlSWZBbnkoKTtcbiAgICB0aGlzLmJyaWRnZS5vdmVybGF5LnVwZGF0ZUh1ZCh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgc3RhcnROZXh0U2hpZnQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY3VycmVudFNoaWZ0TnVtIDwgU0hJRlRTLmxlbmd0aCkge1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KHRoaXMuY3VycmVudFNoaWZ0TnVtICsgMSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgICAgdGhpcy5jb3JyZWN0Q291bnQgPSAwO1xuICAgICAgdGhpcy50b3RhbEF0dGVtcHRzID0gMDtcbiAgICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgICB0aGlzLnN0YXJ0U2hpZnQoMSk7XG4gICAgfVxuICB9XG5cbiAgcmV0cnlDdXJyZW50U2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydFNoaWZ0KHRoaXMuY3VycmVudFNoaWZ0TnVtKTtcbiAgfVxuXG4gIG9uR3VpZGVEaXNtaXNzZWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ3VpZGVRdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnByZXNlbnROZXh0R3VpZGVJZkFueSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHNldE1vZGFsUGF1c2VkKGlzUGF1c2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBpc1BhdXNlZDtcbiAgfVxuXG4gIHJlcGxheUN1cnJlbnRUb2tlbkN1ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmdldEZyb250QmVsdFRva2VuKCk7XG4gICAgaWYgKGFjdGl2ZSkge1xuICAgICAgdGhpcy5icmlkZ2UuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYnJpZGdlLmF1ZGlvLnBsYXlTY3JpcHRDdWUoYWN0aXZlLndvcmQuZmFtaWx5KTtcbiAgICAgIHRoaXMuYnJpZGdlLm92ZXJsYXkuc2hvd0ZlZWRiYWNrKFxuICAgICAgICBgQWNvdXN0aWMgQ3VlOiAke1NDUklQVF9GQU1JTElFU1thY3RpdmUud29yZC5mYW1pbHldLmFjb3VzdGljRGVzY3JpcHRpb259YCxcbiAgICAgICAgJ2luZm8nXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIC8vIC0tLSBDb3JlIFNpbXVsYXRpb24gTG9vcCAtLS1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGFNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgZGVsdGFNcyAvIDEwMDApKTtcbiAgICB0aGlzLnBvbGxIYXJkd2FyZUdhbWVwYWQoZHQpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnB1bHNlQ2xvY2sgKz0gZHQ7XG5cbiAgICAvLyBTbW9vdGhseSByb3RhdGUgZGl2ZXJ0ZXIgaHViIHBvaW50ZXIgdG93YXJkIHNlbGVjdGVkIGdhdGVcbiAgICBjb25zdCBjdXJyZW50UmFkID0gdGhpcy5kaXZlcnRlckh1Yi5yb3RhdGlvbjtcbiAgICBjb25zdCBkaWZmID0gUGhhc2VyLk1hdGguQW5nbGUuV3JhcCh0aGlzLmh1YlRhcmdldEFuZ2xlIC0gY3VycmVudFJhZCk7XG4gICAgdGhpcy5kaXZlcnRlckh1Yi5yb3RhdGlvbiA9IGN1cnJlbnRSYWQgKyBkaWZmICogTWF0aC5taW4oMSwgZHQgKiAxNCk7XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzIGV2ZW4gaWYgcGF1c2VkXG4gICAgdGhpcy51cGRhdGVQYXJ0aWNsZXMoZHQpO1xuXG4gICAgLy8gU2Nyb2xsIGJlbHQgZ2VudGx5IG9uIHRpdGxlIHNjcmVlbiBmb3IgbGl2aW5nIGF0bW9zcGhlcmVcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuYmVsdFNwcml0ZS50aWxlUG9zaXRpb25ZIC09IDM2ICogZHQ7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGF1c2VkIHx8IHRoaXMuYnJpZGdlLm92ZXJsYXkuaXNNb2RhbE9wZW4oKSkge1xuICAgICAgdGhpcy5yZW5kZXJHYXRlSGlnaGxpZ2h0cygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJykge1xuICAgICAgdGhpcy5iZWx0U3ByaXRlLnRpbGVQb3NpdGlvblkgLT0gMjIgKiBkdDtcbiAgICAgIHRoaXMudXBkYXRlUm91dGluZ1Rva2VucyhkdCk7XG4gICAgICB0aGlzLnJlbmRlckdhdGVIaWdobGlnaHRzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgZ2FtZXBsYXlcbiAgICBjb25zdCBzcGVlZEZhY3RvciA9IHRoaXMucG93ZXJPdXRhZ2UgPyAwLjcyIDogMS4wO1xuICAgIGNvbnN0IHZpc3VhbFNwZWVkID0gdGhpcy5hY3RpdmVTaGlmdC5iZWx0U3BlZWQgKiBzcGVlZEZhY3RvcjtcbiAgICB0aGlzLmJlbHRTcHJpdGUudGlsZVBvc2l0aW9uWSAtPSB2aXN1YWxTcGVlZCAqIGR0O1xuXG4gICAgLy8gU3Bhd24gbmV3IHNjcm9sbCBpZiBuZWVkZWRcbiAgICBjb25zdCBiZWx0VG9rZW5zID0gdGhpcy50b2tlbnMuZmlsdGVyKCh0KSA9PiB0LnN0YXRlID09PSAnYmVsdCcpO1xuICAgIHRoaXMuc3Bhd25UaW1lciAtPSBkdDtcbiAgICBpZiAoYmVsdFRva2Vucy5sZW5ndGggPT09IDAgJiYgdGhpcy5zcGF3blRpbWVyID4gMC40NSkge1xuICAgICAgdGhpcy5zcGF3blRpbWVyID0gMC40NTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3Bhd25UaW1lciA8PSAwICYmIGJlbHRUb2tlbnMubGVuZ3RoIDwgMykge1xuICAgICAgY29uc3QgdG9wT2NjdXBpZWQgPSBiZWx0VG9rZW5zLnNvbWUoKHQpID0+IHQucHJvZ3Jlc3MgPCAwLjM0KTtcbiAgICAgIGlmICghdG9wT2NjdXBpZWQpIHtcbiAgICAgICAgdGhpcy5zcGF3bk5leHRTaGlmdFRva2VuKCk7XG4gICAgICAgIHRoaXMuc3Bhd25UaW1lciA9IHRoaXMuYWN0aXZlU2hpZnQuc3Bhd25JbnRlcnZhbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBZHZhbmNlIGJlbHQgdG9rZW5zXG4gICAgY29uc3QgYmVsdExlbmd0aCA9IE1hdGgubWF4KDE2MCwgdGhpcy5odWJZIC0gdGhpcy5iZWx0VG9wKTtcbiAgICBjb25zdCBwcm9ncmVzc1JhdGUgPSAodmlzdWFsU3BlZWQgLyBiZWx0TGVuZ3RoKSAqICh0aGlzLnNjYWxlLmhlaWdodCAvIDcyMCk7XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy50b2tlbnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHRvayA9IHRoaXMudG9rZW5zW2ldO1xuICAgICAgaWYgKHRvay5zdGF0ZSA9PT0gJ2JlbHQnKSB7XG4gICAgICAgIHRvay5wcm9ncmVzcyArPSBwcm9ncmVzc1JhdGUgKiBkdDtcbiAgICAgICAgdGhpcy5wb3NpdGlvblRva2VuT25CZWx0KHRvayk7XG5cbiAgICAgICAgLy8gUGxheSBhY291c3RpYyBjdWUgYXV0b21hdGljYWxseSBvbmNlIGR1cmluZyBvdXRhZ2UgYXMgc29vbiBhcyB0b2tlbiBiZWNvbWVzIGZyb250bW9zdFxuICAgICAgICBpZiAodG9rLm9ic2N1cmVkICYmICF0b2suY3VlUGxheWVkICYmIHRvayA9PT0gdGhpcy5nZXRGcm9udEJlbHRUb2tlbigpKSB7XG4gICAgICAgICAgdG9rLmN1ZVBsYXllZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5icmlkZ2UuYXVkaW8ucGxheVNjcmlwdEN1ZSh0b2sud29yZC5mYW1pbHkpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gSWYgc2Nyb2xsIHJlYWNoZXMgdGhlIGJvdHRvbSBvZiB0aGUgY29udmV5b3Igd2l0aG91dCBiZWluZyBzb3J0ZWQsIGF1dG8tcm91dGUgdG8gY3VycmVudGx5IHNlbGVjdGVkIGdhdGVcbiAgICAgICAgaWYgKHRvay5wcm9ncmVzcyA+PSAxLjApIHtcbiAgICAgICAgICB0aGlzLmRpc3BhdGNoVG9rZW5Ub0dhdGUodG9rLCB0aGlzLnNlbGVjdGVkR2F0ZUluZGV4KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudXBkYXRlUm91dGluZ1Rva2VucyhkdCk7XG4gICAgdGhpcy5yZW5kZXJHYXRlSGlnaGxpZ2h0cygpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVSb3V0aW5nVG9rZW5zKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy50b2tlbnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHRvayA9IHRoaXMudG9rZW5zW2ldO1xuICAgICAgaWYgKHRvay5zdGF0ZSAhPT0gJ3JvdXRpbmcnKSBjb250aW51ZTtcblxuICAgICAgdG9rLnJvdXRlVCArPSBkdCAqIDMuODtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCB0b2sucm91dGVUKTtcbiAgICAgIGNvbnN0IGVhc2UgPSAxIC0gTWF0aC5wb3coMSAtIHQsIDMpO1xuICAgICAgY29uc3QgZ2F0ZSA9IHRoaXMuZ2F0ZXNbdG9rLnJvdXRlVGFyZ2V0R2F0ZUluZGV4XTtcbiAgICAgIGlmIChnYXRlKSB7XG4gICAgICAgIHRvay5jb250YWluZXIueCA9IFBoYXNlci5NYXRoLkxpbmVhcih0b2suc3RhcnRYLCBnYXRlLngsIGVhc2UpO1xuICAgICAgICB0b2suY29udGFpbmVyLnkgPSBQaGFzZXIuTWF0aC5MaW5lYXIodG9rLnN0YXJ0WSwgZ2F0ZS55IC0gNiwgZWFzZSk7XG4gICAgICAgIHRvay5jb250YWluZXIuc2V0U2NhbGUoUGhhc2VyLk1hdGguTGluZWFyKDEsIDAuNzIsIGVhc2UpKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHQgPj0gMSkge1xuICAgICAgICB0aGlzLmV2YWx1YXRlVG9rZW5BcnJpdmFsKHRvayk7XG4gICAgICAgIHRvay5jb250YWluZXIuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnRva2Vucy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb2xsSGFyZHdhcmVHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5nYW1lcGFkQ29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biAtPSBkdDtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgaWYgKCFwYWQgfHwgIXBhZC5jb25uZWN0ZWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYXggPSBwYWQuYXhlc1swXSA/PyAwO1xuICAgICAgY29uc3QgbGVmdCA9IHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZCB8fCBheCA8IC0wLjU7XG4gICAgICBjb25zdCByaWdodCA9IHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCB8fCBheCA+IDAuNTtcbiAgICAgIGNvbnN0IGFCdG4gPSBwYWQuYnV0dG9uc1swXT8ucHJlc3NlZDtcbiAgICAgIGNvbnN0IHhCdG4gPSBwYWQuYnV0dG9uc1syXT8ucHJlc3NlZDtcblxuICAgICAgaWYgKGxlZnQgJiYgdGhpcy5nYXRlcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0R2F0ZSgodGhpcy5zZWxlY3RlZEdhdGVJbmRleCAtIDEgKyB0aGlzLmdhdGVzLmxlbmd0aCkgJSB0aGlzLmdhdGVzLmxlbmd0aCk7XG4gICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yMjtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHJpZ2h0ICYmIHRoaXMuZ2F0ZXMubGVuZ3RoID4gMCkge1xuICAgICAgICB0aGlzLnNlbGVjdEdhdGUoKHRoaXMuc2VsZWN0ZWRHYXRlSW5kZXggKyAxKSAlIHRoaXMuZ2F0ZXMubGVuZ3RoKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjIyO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoYUJ0bikge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0R2FtZShmYWxzZSk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5icmlkZ2Uub3ZlcmxheS5pc01vZGFsT3BlbigpKSB7XG4gICAgICAgICAgdGhpcy5icmlkZ2Uub3ZlcmxheS5jbG9zZUd1aWRlKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5yb3V0ZUFjdGl2ZVRva2VuVG9HYXRlKHRoaXMuc2VsZWN0ZWRHYXRlSW5kZXgpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yNjtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHhCdG4pIHtcbiAgICAgICAgdGhpcy5yZXBsYXlDdXJyZW50VG9rZW5DdWUoKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjM1O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgLy8gLS0tIEdhdGUgJiBUb2tlbiBNZWNoYW5pY3MgLS0tXG5cbiAgcHVibGljIHJvdXRlQWN0aXZlVG9rZW5Ub0dhdGUoZ2F0ZUluZGV4OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5wYXVzZWQgfHwgdGhpcy5icmlkZ2Uub3ZlcmxheS5pc01vZGFsT3BlbigpKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgJiYgdGhpcy5zY3JlZW4gIT09ICd0dXRvcmlhbCcpIHJldHVybiBmYWxzZTtcbiAgICBpZiAoZ2F0ZUluZGV4IDwgMCB8fCBnYXRlSW5kZXggPj0gdGhpcy5nYXRlcy5sZW5ndGgpIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMuc2VsZWN0R2F0ZShnYXRlSW5kZXgpO1xuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuZ2V0RnJvbnRCZWx0VG9rZW4oKTtcbiAgICBpZiAoIWFjdGl2ZSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgLy8gVHV0b3JpYWwgZ3VhcmRyYWlsOiBnZW50bHkgcHJvbXB0IGlmIHBsYXllciBwaWNrcyB0aGUgd3JvbmcgZ2F0ZSBkdXJpbmcgdHV0b3JpYWxcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgIGNvbnN0IHRhcmdldEdhdGUgPSB0aGlzLmdhdGVzW2dhdGVJbmRleF07XG4gICAgICBpZiAodGFyZ2V0R2F0ZS5mYW1pbHkgIT09IGFjdGl2ZS53b3JkLmZhbWlseSkge1xuICAgICAgICB0aGlzLmJyaWRnZS5hdWRpby5wbGF5V3JvbmcoKTtcbiAgICAgICAgY29uc3QgcmlnaHRGYW0gPSBTQ1JJUFRfRkFNSUxJRVNbYWN0aXZlLndvcmQuZmFtaWx5XTtcbiAgICAgICAgdGhpcy5icmlkZ2Uub3ZlcmxheS5zaG93RmVlZGJhY2soXG4gICAgICAgICAgYE5vdCBxdWl0ZSEgXCIke2FjdGl2ZS53b3JkLnNjcmlwdFRleHR9XCIgYmVsb25ncyBpbiAke3JpZ2h0RmFtLm5hbWV9ICgke3JpZ2h0RmFtLnRhZ2xpbmV9KS4gVHJ5IHRoYXQgZ2F0ZSFgLFxuICAgICAgICAgICd3cm9uZydcbiAgICAgICAgKTtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZGlzcGF0Y2hUb2tlblRvR2F0ZShhY3RpdmUsIGdhdGVJbmRleCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIGRpc3BhdGNoVG9rZW5Ub0dhdGUodG9rOiBTY3JvbGxUb2tlbiwgZ2F0ZUluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzYWZlSWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4odGhpcy5nYXRlcy5sZW5ndGggLSAxLCBnYXRlSW5kZXgpKTtcbiAgICB0b2suc3RhdGUgPSAncm91dGluZyc7XG4gICAgdG9rLnJvdXRlVGFyZ2V0R2F0ZUluZGV4ID0gc2FmZUlkeDtcbiAgICB0b2sucm91dGVUID0gMDtcbiAgICB0b2suc3RhcnRYID0gdG9rLmNvbnRhaW5lci54O1xuICAgIHRvay5zdGFydFkgPSB0b2suY29udGFpbmVyLnk7XG4gICAgdGhpcy5icmlkZ2UuYXVkaW8ucGxheVJvdXRlKCk7XG4gICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICB0cnkge1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZSgxMik7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gaWdub3JlIHVuc3VwcG9ydGVkXG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZVRva2VuQXJyaXZhbCh0b2s6IFNjcm9sbFRva2VuKTogdm9pZCB7XG4gICAgY29uc3QgZ2F0ZSA9IHRoaXMuZ2F0ZXNbdG9rLnJvdXRlVGFyZ2V0R2F0ZUluZGV4XTtcbiAgICBpZiAoIWdhdGUpIHJldHVybjtcblxuICAgIGNvbnN0IGlzQ29ycmVjdCA9IGdhdGUuZmFtaWx5ID09PSB0b2sud29yZC5mYW1pbHk7XG4gICAgY29uc3QgZXhwZWN0ZWRGYW0gPSBTQ1JJUFRfRkFNSUxJRVNbdG9rLndvcmQuZmFtaWx5XTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJykge1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KGdhdGUueCwgZ2F0ZS55LCBleHBlY3RlZEZhbS5jb2xvckludCwgMTgpO1xuICAgICAgdGhpcy5icmlkZ2UuYXVkaW8ucGxheUNvcnJlY3QoMSk7XG4gICAgICB0aGlzLnVubG9ja1dvcmQodG9rLndvcmQuaWQpO1xuXG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDApIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgICBjb25zdCBoZWxsbyA9IFdPUkRfRU5UUklFUy5maW5kKCh3KSA9PiB3LmlkID09PSAnYWxwaGFfaGVsbG8nKSA/PyBXT1JEX0VOVFJJRVNbN107XG4gICAgICAgIGNvbnN0IG5leHRUb2sgPSB0aGlzLnNwYXduU3BlY2lmaWNUb2tlbihoZWxsbywgZmFsc2UpO1xuICAgICAgICBuZXh0VG9rLnByb2dyZXNzID0gMC42MjtcbiAgICAgICAgdGhpcy5wb3NpdGlvblRva2VuT25CZWx0KG5leHRUb2spO1xuICAgICAgICB0aGlzLnNlbGVjdEdhdGUoMSk7XG4gICAgICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgICAgICBjb25zdCBoaW50ID0gaXNDb2Fyc2UgPyAnVGFwIHRoZSA8c3Ryb25nPkFscGhhYmV0czwvc3Ryb25nPiBnYXRlJyA6ICdDbGljayB0aGUgPHN0cm9uZz5BbHBoYWJldHM8L3N0cm9uZz4gZ2F0ZSAob3IgcHJlc3MgPHN0cm9uZz41PC9zdHJvbmc+KSc7XG4gICAgICAgIHRoaXMuYnJpZGdlLm92ZXJsYXkuc2hvd1R1dG9yaWFsQmFubmVyKFxuICAgICAgICAgICdTdGVwIDIgLyAzJyxcbiAgICAgICAgICBgU3BsZW5kaWQhIE5vdyBpbnNwZWN0IDxzdHJvbmc+SGVsbG88L3N0cm9uZz5cdTIwMTRzZXBhcmF0ZSBjb25zb25hbnQgJmFtcDsgdm93ZWwgbGV0dGVycyBzaWRlLWJ5LXNpZGUuICR7aGludH0hYCxcbiAgICAgICAgICBmYWxzZVxuICAgICAgICApO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICAgIHRoaXMuYnJpZGdlLm92ZXJsYXkuc2hvd1R1dG9yaWFsQmFubmVyKFxuICAgICAgICAgICdTdGVwIDMgLyAzJyxcbiAgICAgICAgICBgWW91XHUyMDE5cmUgcmVhZHkhIFNvcnQgc2Nyb2xscyBiZWZvcmUgdGhleSByZWFjaCB0aGUgaHViLCBidWlsZCBTdHJlYWtzLCBhbmQgb3BlbiB0aGUgPHN0cm9uZz5MZXhpY29uPC9zdHJvbmc+IGFueXRpbWUgdG8gcmV2aWV3IGRlY29kZWQgd29yZHMuYCxcbiAgICAgICAgICB0cnVlLFxuICAgICAgICAgICdTdGFydCBTaGlmdCAxJ1xuICAgICAgICApO1xuICAgICAgfVxuICAgICAgdGhpcy5icmlkZ2Uub3ZlcmxheS51cGRhdGVIdWQodGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBOb3JtYWwgc2hpZnQgZXZhbHVhdGlvblxuICAgIHRoaXMudG90YWxBdHRlbXB0cyArPSAxO1xuXG4gICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgdGhpcy5jb3JyZWN0Q291bnQgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcbiAgICAgIGNvbnN0IGhhemFyZEJvbnVzID0gdG9rLndvcmQuaGF6YXJkICE9PSAnbm9uZScgPyA1MCA6IDA7XG4gICAgICBjb25zdCBvdXRhZ2VCb251cyA9IHRvay5vYnNjdXJlZCA/IDQwIDogMDtcbiAgICAgIGNvbnN0IHBvaW50cyA9IDEwMCArIE1hdGgubWluKHRoaXMuc3RyZWFrIC0gMSwgOCkgKiAyMCArIGhhemFyZEJvbnVzICsgb3V0YWdlQm9udXM7XG4gICAgICB0aGlzLnNjb3JlICs9IHBvaW50cztcbiAgICAgIHRoaXMuc2hpZnRQcm9ncmVzcyArPSAxO1xuICAgICAgdGhpcy51bmxvY2tXb3JkKHRvay53b3JkLmlkKTtcblxuICAgICAgdGhpcy5icmlkZ2UuYXVkaW8ucGxheUNvcnJlY3QodGhpcy5zdHJlYWspO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KGdhdGUueCwgZ2F0ZS55LCBleHBlY3RlZEZhbS5jb2xvckludCwgMjApO1xuXG4gICAgICBjb25zdCBtZWFuaW5nTm90ZSA9IGAke3Rvay53b3JkLnNjcmlwdFRleHR9ICgke3Rvay53b3JkLnByb251bmNpYXRpb259KSA9IFwiJHt0b2sud29yZC5tZWFuaW5nfVwiIFx1MDBCNyArJHtwb2ludHN9YDtcbiAgICAgIHRoaXMuYnJpZGdlLm92ZXJsYXkuc2hvd0ZlZWRiYWNrKG1lYW5pbmdOb3RlLCAnY29ycmVjdCcpO1xuXG4gICAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuYnJpZGdlLnNhdmVEYXRhLmhpZ2hTY29yZSkge1xuICAgICAgICB0aGlzLmJyaWRnZS5zYXZlRGF0YS5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgICB0aGlzLmJyaWRnZS5vblNhdmVDaGFuZ2VkKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEhhbmRsZSBwb3dlciBvdXRhZ2UgcHJvZ3Jlc3Npb25cbiAgICAgIGlmICh0aGlzLnBvd2VyT3V0YWdlKSB7XG4gICAgICAgIHRoaXMub3V0YWdlU29ydHNSZW1haW5pbmcgLT0gMTtcbiAgICAgICAgaWYgKHRoaXMub3V0YWdlU29ydHNSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICAgIHRoaXMuc2V0UG93ZXJPdXRhZ2UoZmFsc2UpO1xuICAgICAgICAgIHRoaXMuYnJpZGdlLm92ZXJsYXkuc2hvd0ZlZWRiYWNrKCdMYW50ZXJucyByZXN0b3JlZCEgRnVsbCBhcmNoaXZhbCB2aXNpYmlsaXR5IGlzIGJhY2suJywgJ2NvcnJlY3QnKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgdGhpcy5hY3RpdmVTaGlmdC5oYXNQb3dlck91dGFnZSAmJlxuICAgICAgICAhdGhpcy5vdXRhZ2VUcmlnZ2VyZWRUaGlzU2hpZnQgJiZcbiAgICAgICAgdGhpcy5hY3RpdmVTaGlmdC5vdXRhZ2VBdFNvcnRJbmRleCAhPT0gdW5kZWZpbmVkICYmXG4gICAgICAgIHRoaXMuc2hpZnRQcm9ncmVzcyA+PSB0aGlzLmFjdGl2ZVNoaWZ0Lm91dGFnZUF0U29ydEluZGV4XG4gICAgICApIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyUG93ZXJPdXRhZ2UoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgc2hpZnQgY29tcGxldGlvblxuICAgICAgaWYgKHRoaXMuc2hpZnRQcm9ncmVzcyA+PSB0aGlzLmFjdGl2ZVNoaWZ0LnRhcmdldFNvcnRzKSB7XG4gICAgICAgIHRoaXMuY29tcGxldGVTaGlmdCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgICAgdGhpcy5icmlkZ2UuYXVkaW8ucGxheVdyb25nKCk7XG4gICAgICB0aGlzLnNwYXduQnVyc3QoZ2F0ZS54LCBnYXRlLnksIDB4ZDk0ODNiLCAxMik7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA0KTtcblxuICAgICAgY29uc3QgZXhwbGFuYXRpb24gPVxuICAgICAgICB0b2sud29yZC5oYXphcmROb3RlID8/XG4gICAgICAgIGAke3Rvay53b3JkLnNjcmlwdFRleHR9ICgke3Rvay53b3JkLmxhbmd1YWdlfSkgaXMgJHtleHBlY3RlZEZhbS5uYW1lfTogJHt0b2sud29yZC5zdHJ1Y3R1cmVIaW50fS5gO1xuICAgICAgdGhpcy5icmlkZ2Uub3ZlcmxheS5zaG93RmVlZGJhY2soZXhwbGFuYXRpb24sICd3cm9uZycpO1xuXG4gICAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5icmlkZ2Uub3ZlcmxheS51cGRhdGVIdWQodGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlclBvd2VyT3V0YWdlKCk6IHZvaWQge1xuICAgIHRoaXMub3V0YWdlVHJpZ2dlcmVkVGhpc1NoaWZ0ID0gdHJ1ZTtcbiAgICB0aGlzLm91dGFnZVNvcnRzUmVtYWluaW5nID0gdGhpcy5hY3RpdmVTaGlmdC5vdXRhZ2VEdXJhdGlvblNvcnRzID8/IDM7XG4gICAgdGhpcy5zZXRQb3dlck91dGFnZSh0cnVlKTtcbiAgICB0aGlzLmJyaWRnZS5hdWRpby5wbGF5T3V0YWdlKCk7XG5cbiAgICAvLyBWZWlsIGFueSBjdXJyZW50bHkgYWN0aXZlIGJlbHQgdG9rZW5zXG4gICAgZm9yIChjb25zdCB0b2sgb2YgdGhpcy50b2tlbnMpIHtcbiAgICAgIGlmICh0b2suc3RhdGUgPT09ICdiZWx0Jykge1xuICAgICAgICB0aGlzLmFwcGx5VG9rZW5PYnNjdXJlZFN0YXRlKHRvaywgdHJ1ZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5xdWV1ZUd1aWRlT25jZSgnZXZlbnRfcG93ZXJfb3V0YWdlJyk7XG4gIH1cblxuICBwcml2YXRlIHNldFBvd2VyT3V0YWdlKGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucG93ZXJPdXRhZ2UgPSBhY3RpdmU7XG4gICAgdGhpcy5kcmF3T3V0YWdlT3ZlcmxheSgpO1xuICAgIHRoaXMuYnJpZGdlLm92ZXJsYXkudXBkYXRlSHVkKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlU2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnc2hpZnRfY29tcGxldGUnO1xuICAgIHRoaXMuc2V0UG93ZXJPdXRhZ2UoZmFsc2UpO1xuICAgIHRoaXMuY2xlYXJUb2tlbnMoKTtcbiAgICB0aGlzLmJyaWRnZS5hdWRpby5wbGF5U2hpZnRDbGVhcigpO1xuXG4gICAgY29uc3QgbmV4dFVubG9ja2VkID0gTWF0aC5taW4oU0hJRlRTLmxlbmd0aCwgdGhpcy5jdXJyZW50U2hpZnROdW0gKyAxKTtcbiAgICBpZiAobmV4dFVubG9ja2VkID4gdGhpcy5icmlkZ2Uuc2F2ZURhdGEuaGlnaGVzdFNoaWZ0KSB7XG4gICAgICB0aGlzLmJyaWRnZS5zYXZlRGF0YS5oaWdoZXN0U2hpZnQgPSBuZXh0VW5sb2NrZWQ7XG4gICAgfVxuICAgIHRoaXMuYnJpZGdlLnNhdmVEYXRhLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuYnJpZGdlLnNhdmVEYXRhLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy5icmlkZ2Uub25TYXZlQ2hhbmdlZCgpO1xuXG4gICAgdGhpcy5icmlkZ2Uub3ZlcmxheS5zaG93U3VtbWFyeSh7XG4gICAgICB3b246IHRydWUsXG4gICAgICBzaGlmdDogdGhpcy5jdXJyZW50U2hpZnROdW0sXG4gICAgICBoYXNOZXh0U2hpZnQ6IHRoaXMuY3VycmVudFNoaWZ0TnVtIDwgU0hJRlRTLmxlbmd0aCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgYWNjdXJhY3k6IHRoaXMuZ2V0QWNjdXJhY3koKSxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIHNoaWZ0VGl0bGU6IHRoaXMuYWN0aXZlU2hpZnQudGl0bGVcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckdhbWVPdmVyKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnNldFBvd2VyT3V0YWdlKGZhbHNlKTtcbiAgICB0aGlzLmNsZWFyVG9rZW5zKCk7XG5cbiAgICB0aGlzLmJyaWRnZS5vdmVybGF5LnNob3dTdW1tYXJ5KHtcbiAgICAgIHdvbjogZmFsc2UsXG4gICAgICBzaGlmdDogdGhpcy5jdXJyZW50U2hpZnROdW0sXG4gICAgICBoYXNOZXh0U2hpZnQ6IGZhbHNlLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBhY2N1cmFjeTogdGhpcy5nZXRBY2N1cmFjeSgpLFxuICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgc2hpZnRUaXRsZTogdGhpcy5hY3RpdmVTaGlmdC50aXRsZVxuICAgIH0pO1xuICB9XG5cbiAgLy8gLS0tIFNwYXduaW5nICYgR3VpZGVzIC0tLVxuXG4gIHByaXZhdGUgc3Bhd25OZXh0U2hpZnRUb2tlbigpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmVTZXQgPSBuZXcgU2V0KHRoaXMuYWN0aXZlU2hpZnQuYWN0aXZlRmFtaWxpZXMpO1xuICAgIGNvbnN0IGVsaWdpYmxlID0gV09SRF9FTlRSSUVTLmZpbHRlcihcbiAgICAgICh3KSA9PiBhY3RpdmVTZXQuaGFzKHcuZmFtaWx5KSAmJiB3Lm1pblNoaWZ0IDw9IHRoaXMuY3VycmVudFNoaWZ0TnVtXG4gICAgKTtcblxuICAgIGNvbnN0IHJvbGwgPSBNYXRoLnJhbmRvbSgpO1xuICAgIGxldCBwb29sID0gZWxpZ2libGUuZmlsdGVyKCh3KSA9PiB3LmhhemFyZCA9PT0gJ25vbmUnKTtcbiAgICBpZiAocm9sbCA8IHRoaXMuYWN0aXZlU2hpZnQubG9hbndvcmRDaGFuY2UpIHtcbiAgICAgIGNvbnN0IGxvYW5zID0gZWxpZ2libGUuZmlsdGVyKCh3KSA9PiB3LmhhemFyZCA9PT0gJ2xvYW53b3JkJyk7XG4gICAgICBpZiAobG9hbnMubGVuZ3RoID4gMCkgcG9vbCA9IGxvYW5zO1xuICAgIH0gZWxzZSBpZiAocm9sbCA8IHRoaXMuYWN0aXZlU2hpZnQubG9hbndvcmRDaGFuY2UgKyB0aGlzLmFjdGl2ZVNoaWZ0LmZhbHNlQ29nbmF0ZUNoYW5jZSkge1xuICAgICAgY29uc3QgZmNzID0gZWxpZ2libGUuZmlsdGVyKCh3KSA9PiB3LmhhemFyZCA9PT0gJ2ZhbHNlX2NvZ25hdGUnKTtcbiAgICAgIGlmIChmY3MubGVuZ3RoID4gMCkgcG9vbCA9IGZjcztcbiAgICB9XG5cbiAgICBjb25zdCBmcmVzaCA9IHBvb2wuZmlsdGVyKCh3KSA9PiAhdGhpcy5yZWNlbnRXb3JkSWRzLmluY2x1ZGVzKHcuaWQpKTtcbiAgICBjb25zdCBwaWNrUG9vbCA9IGZyZXNoLmxlbmd0aCA+IDAgPyBmcmVzaCA6IHBvb2wubGVuZ3RoID4gMCA/IHBvb2wgOiBlbGlnaWJsZTtcbiAgICBjb25zdCB3b3JkID0gcGlja1Bvb2xbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogcGlja1Bvb2wubGVuZ3RoKV07XG5cbiAgICB0aGlzLnJlY2VudFdvcmRJZHMucHVzaCh3b3JkLmlkKTtcbiAgICBpZiAodGhpcy5yZWNlbnRXb3JkSWRzLmxlbmd0aCA+IDQpIHRoaXMucmVjZW50V29yZElkcy5zaGlmdCgpO1xuXG4gICAgdGhpcy5zcGF3blNwZWNpZmljVG9rZW4od29yZCwgdGhpcy5wb3dlck91dGFnZSk7XG5cbiAgICBpZiAod29yZC5oYXphcmQgPT09ICdsb2Fud29yZCcpIHtcbiAgICAgIHRoaXMucXVldWVHdWlkZU9uY2UoJ2hhemFyZF9sb2Fud29yZCcpO1xuICAgIH0gZWxzZSBpZiAod29yZC5oYXphcmQgPT09ICdmYWxzZV9jb2duYXRlJykge1xuICAgICAgdGhpcy5xdWV1ZUd1aWRlT25jZSgnaGF6YXJkX2ZhbHNlX2NvZ25hdGUnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BlY2lmaWNUb2tlbih3b3JkOiBXb3JkRW50cnksIG9ic2N1cmVkOiBib29sZWFuKTogU2Nyb2xsVG9rZW4ge1xuICAgIGNvbnN0IGlzSGF6YXJkID0gd29yZC5oYXphcmQgIT09ICdub25lJztcbiAgICBjb25zdCB0ZXhLZXkgPSBpc0hhemFyZCA/ICdoYXphcmRfdG9rZW4nIDogJ3Njcm9sbF90b2tlbic7XG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKHRoaXMuY3gsIHRoaXMuYmVsdFRvcCkuc2V0RGVwdGgoMTApO1xuXG4gICAgY29uc3QgYmdTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCB0ZXhLZXkpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgY29uc3Qgc2NhbGUgPSB0aGlzLmdldFRva2VuU2NhbGUoKTtcbiAgICBiZ1Nwcml0ZS5zZXRTY2FsZShzY2FsZSk7XG5cbiAgICBjb25zdCBzY3JpcHRUZXh0T2JqID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC0xOCwgd29yZC5zY3JpcHRUZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwZWN0cmFsXCIsIFwiTm90byBTYW5zXCIsIFwiU2Vnb2UgVUlcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjhweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMxZTIzMzAnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcidcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIGNvbnN0IHByb25UZXh0T2JqID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDEyLCB3b3JkLnByb251bmNpYXRpb24sIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BlY3RyYWxcIiwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjNWE0MzI4JyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICBjb25zdCBoaW50VGV4dE9iaiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAzMSwgd29yZC5zdHJ1Y3R1cmVIaW50LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjNGI0NjNkJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICB3b3JkV3JhcDogeyB3aWR0aDogMjEwIH1cbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIGNvbnN0IGhhemFyZExhYmVsID1cbiAgICAgIHdvcmQuaGF6YXJkID09PSAnbG9hbndvcmQnXG4gICAgICAgID8gJ0xPQU5XT1JEJ1xuICAgICAgICA6IHdvcmQuaGF6YXJkID09PSAnZmFsc2VfY29nbmF0ZSdcbiAgICAgICAgPyAnTE9PS0FMSUtFJ1xuICAgICAgICA6ICcnO1xuXG4gICAgY29uc3QgaGF6YXJkUGlsbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtNDUsIGhhemFyZExhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmFmMCcsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNiODNiMmUnLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDIgfVxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0VmlzaWJsZShpc0hhemFyZCk7XG5cbiAgICBjb250YWluZXIuYWRkKFtiZ1Nwcml0ZSwgc2NyaXB0VGV4dE9iaiwgcHJvblRleHRPYmosIGhpbnRUZXh0T2JqLCBoYXphcmRQaWxsXSk7XG5cbiAgICBjb25zdCB0b2s6IFNjcm9sbFRva2VuID0ge1xuICAgICAgaWQ6IGB0b2tfJHsrK3RoaXMudG9rZW5TZXF9YCxcbiAgICAgIHdvcmQsXG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIHN0YXRlOiAnYmVsdCcsXG4gICAgICByb3V0ZVRhcmdldEdhdGVJbmRleDogMCxcbiAgICAgIHJvdXRlVDogMCxcbiAgICAgIHN0YXJ0WDogdGhpcy5jeCxcbiAgICAgIHN0YXJ0WTogdGhpcy5iZWx0VG9wLFxuICAgICAgb2JzY3VyZWQsXG4gICAgICBjdWVQbGF5ZWQ6IGZhbHNlLFxuICAgICAgY29udGFpbmVyLFxuICAgICAgYmdTcHJpdGUsXG4gICAgICBzY3JpcHRUZXh0T2JqLFxuICAgICAgcHJvblRleHRPYmosXG4gICAgICBoaW50VGV4dE9iaixcbiAgICAgIGhhemFyZFBpbGxcbiAgICB9O1xuXG4gICAgdGhpcy5hcHBseVRva2VuT2JzY3VyZWRTdGF0ZSh0b2ssIG9ic2N1cmVkKTtcbiAgICB0aGlzLnRva2Vucy5wdXNoKHRvayk7XG4gICAgdGhpcy5wb3NpdGlvblRva2VuT25CZWx0KHRvayk7XG4gICAgcmV0dXJuIHRvaztcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlUb2tlbk9ic2N1cmVkU3RhdGUodG9rOiBTY3JvbGxUb2tlbiwgb2JzY3VyZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0b2sub2JzY3VyZWQgPSBvYnNjdXJlZDtcbiAgICBpZiAob2JzY3VyZWQpIHtcbiAgICAgIHRvay5zY3JpcHRUZXh0T2JqLnNldFRleHQoJ1x1MjcyNiAgXHUyMDIyIFx1MjAyMiBcdTIwMjIgIFx1MjcyNicpO1xuICAgICAgdG9rLnNjcmlwdFRleHRPYmouc2V0Q29sb3IoJyM3YjViMmEnKTtcbiAgICAgIHRvay5wcm9uVGV4dE9iai5zZXRUZXh0KGBDdWU6ICR7dG9rLndvcmQucHJvbnVuY2lhdGlvbn1gKTtcbiAgICAgIHRvay5oaW50VGV4dE9iai5zZXRUZXh0KHRvay53b3JkLm91dGFnZUhpbnQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0b2suc2NyaXB0VGV4dE9iai5zZXRUZXh0KHRvay53b3JkLnNjcmlwdFRleHQpO1xuICAgICAgdG9rLnNjcmlwdFRleHRPYmouc2V0Q29sb3IoJyMxZTIzMzAnKTtcbiAgICAgIHRvay5wcm9uVGV4dE9iai5zZXRUZXh0KHRvay53b3JkLnByb251bmNpYXRpb24pO1xuICAgICAgdG9rLmhpbnRUZXh0T2JqLnNldFRleHQodG9rLndvcmQuc3RydWN0dXJlSGludCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb3NpdGlvblRva2VuT25CZWx0KHRvazogU2Nyb2xsVG9rZW4pOiB2b2lkIHtcbiAgICBjb25zdCB5ID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuYmVsdFRvcCArIDI2LCB0aGlzLmh1YlkgLSA0NiwgTWF0aC5taW4oMSwgdG9rLnByb2dyZXNzKSk7XG4gICAgdG9rLmNvbnRhaW5lci5zZXRQb3NpdGlvbih0aGlzLmN4LCB5KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RnJvbnRCZWx0VG9rZW4oKTogU2Nyb2xsVG9rZW4gfCBudWxsIHtcbiAgICBsZXQgZnJvbnQ6IFNjcm9sbFRva2VuIHwgbnVsbCA9IG51bGw7XG4gICAgZm9yIChjb25zdCB0b2sgb2YgdGhpcy50b2tlbnMpIHtcbiAgICAgIGlmICh0b2suc3RhdGUgIT09ICdiZWx0JykgY29udGludWU7XG4gICAgICBpZiAoIWZyb250IHx8IHRvay5wcm9ncmVzcyA+IGZyb250LnByb2dyZXNzKSB7XG4gICAgICAgIGZyb250ID0gdG9rO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZnJvbnQ7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyVG9rZW5zKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdG9rIG9mIHRoaXMudG9rZW5zKSB7XG4gICAgICB0b2suY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy50b2tlbnMgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgcXVldWVHdWlkZU9uY2UoZ3VpZGVJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYnJpZGdlLnNhdmVEYXRhLnNlZW5HdWlkZXMuaW5jbHVkZXMoZ3VpZGVJZCkpIHJldHVybjtcbiAgICBjb25zdCBndWlkZSA9IENPTkNFUFRfR1VJREVTW2d1aWRlSWRdO1xuICAgIGlmICghZ3VpZGUpIHJldHVybjtcbiAgICBpZiAodGhpcy5ndWlkZVF1ZXVlLnNvbWUoKGcpID0+IGcuaWQgPT09IGd1aWRlSWQpKSByZXR1cm47XG4gICAgdGhpcy5ndWlkZVF1ZXVlLnB1c2goZ3VpZGUpO1xuICAgIGlmICghdGhpcy5icmlkZ2Uub3ZlcmxheS5pc01vZGFsT3BlbigpKSB7XG4gICAgICB0aGlzLnByZXNlbnROZXh0R3VpZGVJZkFueSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcHJlc2VudE5leHRHdWlkZUlmQW55KCk6IHZvaWQge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLmd1aWRlUXVldWUuc2hpZnQoKTtcbiAgICBpZiAoIW5leHQpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuYnJpZGdlLnNhdmVEYXRhLnNlZW5HdWlkZXMuaW5jbHVkZXMobmV4dC5pZCkpIHtcbiAgICAgIHRoaXMuYnJpZGdlLnNhdmVEYXRhLnNlZW5HdWlkZXMucHVzaChuZXh0LmlkKTtcbiAgICAgIHRoaXMuYnJpZGdlLm9uU2F2ZUNoYW5nZWQoKTtcbiAgICB9XG4gICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgIHRoaXMuYnJpZGdlLmF1ZGlvLnBsYXlHdWlkZSgpO1xuICAgIHRoaXMuYnJpZGdlLm92ZXJsYXkuc2hvd0d1aWRlKG5leHQpO1xuICB9XG5cbiAgcHJpdmF0ZSB1bmxvY2tXb3JkKHdvcmRJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJyaWRnZS5zYXZlRGF0YS51bmxvY2tlZFdvcmRzLmluY2x1ZGVzKHdvcmRJZCkpIHtcbiAgICAgIHRoaXMuYnJpZGdlLnNhdmVEYXRhLnVubG9ja2VkV29yZHMucHVzaCh3b3JkSWQpO1xuICAgICAgdGhpcy5icmlkZ2Uub3ZlcmxheS51bmxvY2tXb3JkKHdvcmRJZCk7XG4gICAgICB0aGlzLmJyaWRnZS5vblNhdmVDaGFuZ2VkKCk7XG4gICAgfVxuICB9XG5cbiAgLy8gLS0tIEdhdGUgQ29uc3RydWN0aW9uICYgUmVzcG9uc2l2ZSBMYXlvdXQgLS0tXG5cbiAgcHJpdmF0ZSByZWJ1aWxkR2F0ZXMoZmFtaWxpZXM6IFNjcmlwdEZhbWlseUlkW10pOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGcgb2YgdGhpcy5nYXRlcykge1xuICAgICAgZy5jb250YWluZXIuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmdhdGVzID0gW107XG5cbiAgICBmYW1pbGllcy5mb3JFYWNoKChmYW1JZCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBkZWYgPSBTQ1JJUFRfRkFNSUxJRVNbZmFtSWRdO1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDgpO1xuXG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc29ydGluZ19nYXRlJykuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgIGNvbnN0IGhpZ2hsaWdodFJlY3QgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgICAgY29uc3QgYmFkZ2VCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICAgIGNvbnN0IGVtYmxlbVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAtMTgsIGRlZi5lbWJsZW0sIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGVjdHJhbFwiLCBcIk5vdG8gU2Fuc1wiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzI2cHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmFmMCdcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICAgIGNvbnN0IG5hbWVUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMTIsIGRlZi5uYW1lLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BlY3RyYWxcIiwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmYWYwJyxcbiAgICAgICAgICBzdHJva2U6ICcjMWUxNjBkJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDNcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICAgIGNvbnN0IHN1YlRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAyOSwgZGVmLnRhZ2xpbmUsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGVjdHJhbFwiLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmN2VhZDAnLFxuICAgICAgICAgIHN0cm9rZTogJyMxZTE2MGQnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogMlxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgICAgY29uc3Qga2V5QmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAtNDIsIGAke2RlZi5rZXlOdW1iZXJ9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmFmMCcsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiBkZWYuY29sb3JIZXgsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAxIH1cbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW2hpZ2hsaWdodFJlY3QsIHNwcml0ZSwgYmFkZ2VCZywgZW1ibGVtVGV4dCwgbmFtZVRleHQsIHN1YlRleHQsIGtleUJhZGdlXSk7XG5cbiAgICAgIGNvbnN0IGdhdGVWaWV3OiBHYXRlVmlldyA9IHtcbiAgICAgICAgZmFtaWx5OiBmYW1JZCxcbiAgICAgICAgaW5kZXg6IGlkeCxcbiAgICAgICAgeDogMCxcbiAgICAgICAgeTogMCxcbiAgICAgICAgd2lkdGg6IDE2MCxcbiAgICAgICAgaGVpZ2h0OiAxMTIsXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICBoaWdobGlnaHRSZWN0LFxuICAgICAgICBiYWRnZUJnLFxuICAgICAgICBlbWJsZW1UZXh0LFxuICAgICAgICBuYW1lVGV4dCxcbiAgICAgICAgc3ViVGV4dCxcbiAgICAgICAga2V5QmFkZ2VcbiAgICAgIH07XG5cbiAgICAgIHNwcml0ZS5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgICBzcHJpdGUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmJyaWRnZS5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnJvdXRlQWN0aXZlVG9rZW5Ub0dhdGUoaWR4KTtcbiAgICAgIH0pO1xuICAgICAgc3ByaXRlLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgfHwgdGhpcy5zY3JlZW4gPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdEdhdGUoaWR4KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuZ2F0ZXMucHVzaChnYXRlVmlldyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNlbGVjdGVkR2F0ZUluZGV4ID0gTWF0aC5taW4odGhpcy5zZWxlY3RlZEdhdGVJbmRleCwgTWF0aC5tYXgoMCwgdGhpcy5nYXRlcy5sZW5ndGggLSAxKSk7XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdEdhdGUoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmdhdGVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0ZWRHYXRlSW5kZXggPSBNYXRoLm1heCgwLCBNYXRoLm1pbih0aGlzLmdhdGVzLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgY29uc3QgZ2F0ZSA9IHRoaXMuZ2F0ZXNbdGhpcy5zZWxlY3RlZEdhdGVJbmRleF07XG4gICAgaWYgKGdhdGUpIHtcbiAgICAgIC8vIERpdmVydGVyIGh1YiBwb2ludGVyIGltYWdlIHBvaW50cyBzdHJhaWdodCBkb3duIChQSS8yKTsgY29tcHV0ZSBhbmdsZSBmcm9tIGh1YiB0byBnYXRlXG4gICAgICBjb25zdCBhbmdsZVRvR2F0ZSA9IFBoYXNlci5NYXRoLkFuZ2xlLkJldHdlZW4odGhpcy5jeCwgdGhpcy5odWJZLCBnYXRlLngsIGdhdGUueSk7XG4gICAgICB0aGlzLmh1YlRhcmdldEFuZ2xlID0gYW5nbGVUb0dhdGUgLSBNYXRoLlBJIC8gMjtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJHYXRlSGlnaGxpZ2h0cygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYXRlSGlnaGxpZ2h0cygpOiB2b2lkIHtcbiAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4odGhpcy5wdWxzZUNsb2NrICogNik7XG4gICAgY29uc3QgYWN0aXZlVG9rZW4gPSB0aGlzLmdldEZyb250QmVsdFRva2VuKCk7XG4gICAgY29uc3QgdHV0b3JpYWxUYXJnZXRGYW0gPSB0aGlzLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJyA/IGFjdGl2ZVRva2VuPy53b3JkLmZhbWlseSA6IG51bGw7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZ2F0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLmdhdGVzW2ldO1xuICAgICAgY29uc3QgZGVmID0gU0NSSVBUX0ZBTUlMSUVTW2cuZmFtaWx5XTtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBpID09PSB0aGlzLnNlbGVjdGVkR2F0ZUluZGV4O1xuICAgICAgY29uc3QgaXNUdXRUYXJnZXQgPSB0dXRvcmlhbFRhcmdldEZhbSA9PT0gZy5mYW1pbHk7XG5cbiAgICAgIGcuaGlnaGxpZ2h0UmVjdC5jbGVhcigpO1xuICAgICAgaWYgKGlzU2VsZWN0ZWQgfHwgaXNUdXRUYXJnZXQpIHtcbiAgICAgICAgY29uc3Qgc3Ryb2tlQ29sb3IgPSBpc1R1dFRhcmdldCA/IDB4ZmZlMDdkIDogZGVmLmNvbG9ySW50O1xuICAgICAgICBjb25zdCBhbHBoYSA9IGlzVHV0VGFyZ2V0ID8gMC42NSArIHB1bHNlICogMC4zNSA6IDAuODU7XG4gICAgICAgIGcuaGlnaGxpZ2h0UmVjdC5saW5lU3R5bGUoaXNUdXRUYXJnZXQgPyA1IDogNCwgc3Ryb2tlQ29sb3IsIGFscGhhKTtcbiAgICAgICAgZy5oaWdobGlnaHRSZWN0LnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgICAgIC1nLndpZHRoIC8gMiAtIDQsXG4gICAgICAgICAgLWcuaGVpZ2h0IC8gMiAtIDQsXG4gICAgICAgICAgZy53aWR0aCArIDgsXG4gICAgICAgICAgZy5oZWlnaHQgKyA4LFxuICAgICAgICAgIDEyXG4gICAgICAgICk7XG4gICAgICB9XG5cbiAgICAgIC8vIENvbG9yLWNvZGVkIGluayBwbGF0ZSBiZWhpbmQgZW1ibGVtICYgbGFiZWwgZm9yIHN0cm9uZyBjb250cmFzdFxuICAgICAgZy5iYWRnZUJnLmNsZWFyKCk7XG4gICAgICBnLmJhZGdlQmcuZmlsbFN0eWxlKGRlZi5jb2xvckludCwgMC44OCk7XG4gICAgICBnLmJhZGdlQmcuZmlsbFJvdW5kZWRSZWN0KC1nLndpZHRoICogMC4zOCwgLWcuaGVpZ2h0ICogMC4zNCwgZy53aWR0aCAqIDAuNzYsIGcuaGVpZ2h0ICogMC42OCwgOCk7XG4gICAgICBnLmJhZGdlQmcubGluZVN0eWxlKDEuNSwgMHhlN2M2NzgsIDAuOSk7XG4gICAgICBnLmJhZGdlQmcuc3Ryb2tlUm91bmRlZFJlY3QoLWcud2lkdGggKiAwLjM4LCAtZy5oZWlnaHQgKiAwLjM0LCBnLndpZHRoICogMC43NiwgZy5oZWlnaHQgKiAwLjY4LCA4KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldFRva2VuU2NhbGUoKTogbnVtYmVyIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgYmFzZSA9IE1hdGgubWluKHcgLyAxMDAwLCBoIC8gNjgwKTtcbiAgICByZXR1cm4gUGhhc2VyLk1hdGguQ2xhbXAoYmFzZSAqIDAuNzIsIDAuNDgsIDAuNzIpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGlmICh3IDw9IDAgfHwgaCA8PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaCA+IHcgKiAxLjA1O1xuICAgIHRoaXMuY3ggPSB3IC8gMjtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgZGVzayBjbGVhbmx5XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyAyMDQ4LCBoIC8gMTAyNCk7XG4gICAgdGhpcy5kZXNrQmcuc2V0UG9zaXRpb24odyAvIDIsIGggLyAyKS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIC8vIEJlbHQgJiBkaXZlcnRlciBnZW9tZXRyeVxuICAgIHRoaXMuYmVsdFRvcCA9IGlzUG9ydHJhaXQgPyBNYXRoLm1heCgxMzYsIGggKiAwLjE2KSA6IE1hdGgubWF4KDYwLCBoICogMC4wOSk7XG4gICAgY29uc3QgdHdvUm93R2F0ZXMgPSBpc1BvcnRyYWl0ICYmIHRoaXMuZ2F0ZXMubGVuZ3RoID49IDQ7XG4gICAgdGhpcy5odWJZID0gdHdvUm93R2F0ZXMgPyBoICogMC41MiA6IGggKiAwLjYxO1xuICAgIHRoaXMuYmVsdFdpZHRoID0gUGhhc2VyLk1hdGguQ2xhbXAodyAqIChpc1BvcnRyYWl0ID8gMC40NCA6IDAuMTkpLCAxMzAsIDIxMCk7XG5cbiAgICBjb25zdCBiZWx0SGVpZ2h0ID0gTWF0aC5tYXgoMTIwLCB0aGlzLmh1YlkgLSB0aGlzLmJlbHRUb3AgKyAxMCk7XG4gICAgY29uc3QgYmVsdFNjYWxlID0gdGhpcy5iZWx0V2lkdGggLyAyNTY7XG4gICAgdGhpcy5iZWx0U3ByaXRlXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5jeCwgdGhpcy5iZWx0VG9wKVxuICAgICAgLnNldFNpemUodGhpcy5iZWx0V2lkdGgsIGJlbHRIZWlnaHQpXG4gICAgICAuc2V0VGlsZVNjYWxlKGJlbHRTY2FsZSwgYmVsdFNjYWxlKTtcblxuICAgIGNvbnN0IGh1YlNpemUgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbih3LCBoKSAqIDAuMTcsIDc0LCAxMTgpO1xuICAgIHRoaXMuZGl2ZXJ0ZXJIdWIuc2V0UG9zaXRpb24odGhpcy5jeCwgdGhpcy5odWJZKS5zZXREaXNwbGF5U2l6ZShodWJTaXplLCBodWJTaXplKTtcblxuICAgIC8vIEFycmFuZ2UgZ2F0ZXMgY2xlYW5seSBhY3Jvc3MgYm90dG9tIHNhZmUgem9uZVxuICAgIGNvbnN0IGNvdW50ID0gdGhpcy5nYXRlcy5sZW5ndGg7XG4gICAgY29uc3QgbWFyZ2luWCA9IGlzUG9ydHJhaXQgPyAxNCA6IDI4O1xuICAgIGNvbnN0IGJvdHRvbU1hcmdpbiA9IGlzUG9ydHJhaXQgPyAxOCA6IDIwO1xuXG4gICAgaWYgKHR3b1Jvd0dhdGVzKSB7XG4gICAgICBjb25zdCB0b3BDb3VudCA9IE1hdGguY2VpbChjb3VudCAvIDIpO1xuICAgICAgY29uc3QgYm90Q291bnQgPSBjb3VudCAtIHRvcENvdW50O1xuICAgICAgY29uc3QgYXZhaWxIID0gaCAtICh0aGlzLmh1YlkgKyBodWJTaXplICogMC41NSkgLSBib3R0b21NYXJnaW47XG4gICAgICBjb25zdCByb3dIID0gTWF0aC5taW4oMTA2LCBNYXRoLm1heCg3NiwgKGF2YWlsSCAtIDE0KSAvIDIpKTtcbiAgICAgIGNvbnN0IHJvdzFZID0gdGhpcy5odWJZICsgaHViU2l6ZSAqIDAuNTUgKyByb3dIICogMC41ICsgNDtcbiAgICAgIGNvbnN0IHJvdzJZID0gcm93MVkgKyByb3dIICsgMTI7XG5cbiAgICAgIGNvbnN0IHBsYWNlUm93ID0gKHN0YXJ0SWR4OiBudW1iZXIsIHJvd0NvdW50OiBudW1iZXIsIHlQb3M6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBnYXAgPSAxMDtcbiAgICAgICAgY29uc3QgZ2F0ZVcgPSBNYXRoLm1pbigxNDgsICh3IC0gbWFyZ2luWCAqIDIgLSBnYXAgKiAocm93Q291bnQgLSAxKSkgLyByb3dDb3VudCk7XG4gICAgICAgIGNvbnN0IHRvdGFsVyA9IGdhdGVXICogcm93Q291bnQgKyBnYXAgKiAocm93Q291bnQgLSAxKTtcbiAgICAgICAgY29uc3Qgc3RhcnRYID0gdGhpcy5jeCAtIHRvdGFsVyAvIDIgKyBnYXRlVyAvIDI7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcm93Q291bnQ7IGkrKykge1xuICAgICAgICAgIHRoaXMubGF5b3V0U2luZ2xlR2F0ZSh0aGlzLmdhdGVzW3N0YXJ0SWR4ICsgaV0sIHN0YXJ0WCArIGkgKiAoZ2F0ZVcgKyBnYXApLCB5UG9zLCBnYXRlVywgcm93SCk7XG4gICAgICAgIH1cbiAgICAgIH07XG5cbiAgICAgIHBsYWNlUm93KDAsIHRvcENvdW50LCByb3cxWSk7XG4gICAgICBwbGFjZVJvdyh0b3BDb3VudCwgYm90Q291bnQsIHJvdzJZKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZ2FwID0gaXNQb3J0cmFpdCA/IDEyIDogMTY7XG4gICAgICBjb25zdCBtYXhHYXRlVyA9IGNvdW50IDw9IDIgPyAyMTAgOiBjb3VudCA9PT0gMyA/IDE5NSA6IDE3ODtcbiAgICAgIGNvbnN0IGdhdGVXID0gTWF0aC5taW4obWF4R2F0ZVcsICh3IC0gbWFyZ2luWCAqIDIgLSBnYXAgKiBNYXRoLm1heCgwLCBjb3VudCAtIDEpKSAvIE1hdGgubWF4KDEsIGNvdW50KSk7XG4gICAgICBjb25zdCBnYXRlSCA9IFBoYXNlci5NYXRoLkNsYW1wKGggKiAwLjIsIDg0LCAxMjYpO1xuICAgICAgY29uc3QgdG90YWxXID0gZ2F0ZVcgKiBjb3VudCArIGdhcCAqIE1hdGgubWF4KDAsIGNvdW50IC0gMSk7XG4gICAgICBjb25zdCBzdGFydFggPSB0aGlzLmN4IC0gdG90YWxXIC8gMiArIGdhdGVXIC8gMjtcbiAgICAgIGNvbnN0IGdhdGVZID0gTWF0aC5taW4oaCAtIGdhdGVIIC8gMiAtIGJvdHRvbU1hcmdpbiwgdGhpcy5odWJZICsgaHViU2l6ZSAqIDAuNjUgKyBnYXRlSCAqIDAuNjIpO1xuXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgICAgdGhpcy5sYXlvdXRTaW5nbGVHYXRlKHRoaXMuZ2F0ZXNbaV0sIHN0YXJ0WCArIGkgKiAoZ2F0ZVcgKyBnYXApLCBnYXRlWSwgZ2F0ZVcsIGdhdGVIKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEcmF3IGJyYXNzIGd1aWRlIHJhaWxzIGNvbm5lY3RpbmcgZGl2ZXJ0ZXIgaHViIHRvIGVhY2ggZ2F0ZVxuICAgIHRoaXMucmFpbEdyYXBoaWNzLmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBnIG9mIHRoaXMuZ2F0ZXMpIHtcbiAgICAgIGNvbnN0IGRlZiA9IFNDUklQVF9GQU1JTElFU1tnLmZhbWlseV07XG4gICAgICB0aGlzLnJhaWxHcmFwaGljcy5saW5lU3R5bGUoNiwgMHgzYTJhMWMsIDAuNTUpO1xuICAgICAgdGhpcy5yYWlsR3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLnJhaWxHcmFwaGljcy5tb3ZlVG8odGhpcy5jeCwgdGhpcy5odWJZKTtcbiAgICAgIHRoaXMucmFpbEdyYXBoaWNzLmxpbmVUbyhnLngsIGcueSAtIGcuaGVpZ2h0ICogMC4yNSk7XG4gICAgICB0aGlzLnJhaWxHcmFwaGljcy5zdHJva2VQYXRoKCk7XG5cbiAgICAgIHRoaXMucmFpbEdyYXBoaWNzLmxpbmVTdHlsZSgyLjUsIGRlZi5jb2xvckludCwgMC44NSk7XG4gICAgICB0aGlzLnJhaWxHcmFwaGljcy5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMucmFpbEdyYXBoaWNzLm1vdmVUbyh0aGlzLmN4LCB0aGlzLmh1YlkpO1xuICAgICAgdGhpcy5yYWlsR3JhcGhpY3MubGluZVRvKGcueCwgZy55IC0gZy5oZWlnaHQgKiAwLjI1KTtcbiAgICAgIHRoaXMucmFpbEdyYXBoaWNzLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBSZXBvc2l0aW9uIGFjdGl2ZSBiZWx0IHRva2Vuc1xuICAgIGNvbnN0IHRva2VuU2NhbGUgPSB0aGlzLmdldFRva2VuU2NhbGUoKTtcbiAgICBmb3IgKGNvbnN0IHRvayBvZiB0aGlzLnRva2Vucykge1xuICAgICAgdG9rLmJnU3ByaXRlLnNldFNjYWxlKHRva2VuU2NhbGUpO1xuICAgICAgaWYgKHRvay5zdGF0ZSA9PT0gJ2JlbHQnKSB7XG4gICAgICAgIHRoaXMucG9zaXRpb25Ub2tlbk9uQmVsdCh0b2spO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc2VsZWN0R2F0ZSh0aGlzLnNlbGVjdGVkR2F0ZUluZGV4KTtcbiAgICB0aGlzLmRyYXdPdXRhZ2VPdmVybGF5KCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNpbmdsZUdhdGUoZzogR2F0ZVZpZXcsIHg6IG51bWJlciwgeTogbnVtYmVyLCBnYXRlVzogbnVtYmVyLCBnYXRlSDogbnVtYmVyKTogdm9pZCB7XG4gICAgZy54ID0geDtcbiAgICBnLnkgPSB5O1xuICAgIGcud2lkdGggPSBnYXRlVztcbiAgICBnLmhlaWdodCA9IGdhdGVIO1xuICAgIGcuY29udGFpbmVyLnNldFBvc2l0aW9uKHgsIHkpO1xuXG4gICAgLy8gc29ydGluZ19nYXRlLnBuZyBpcyA1MTJ4MjU2IHdpdGggYm9keSAzMjB4MjM1OyBzY2FsZSB1bmlmb3JtbHkgdG8gZml0IGNsZWFubHlcbiAgICBjb25zdCBzY2FsZVggPSBnYXRlVyAvIDMyMDtcbiAgICBjb25zdCBzY2FsZVkgPSBnYXRlSCAvIDIzNTtcbiAgICBjb25zdCB1bmlmb3JtID0gTWF0aC5taW4oc2NhbGVYLCBzY2FsZVkpICogMS4wNTtcbiAgICBnLnNwcml0ZS5zZXRTY2FsZSh1bmlmb3JtKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSBnYXRlVyA8IDEyODtcbiAgICBnLmVtYmxlbVRleHQuc2V0UG9zaXRpb24oMCwgLWdhdGVIICogMC4xNikuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcyMXB4JyA6ICcyNnB4Jyk7XG4gICAgZy5uYW1lVGV4dC5zZXRQb3NpdGlvbigwLCBnYXRlSCAqIDAuMTEpLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTNweCcgOiAnMTVweCcpO1xuICAgIGcuc3ViVGV4dC5zZXRQb3NpdGlvbigwLCBnYXRlSCAqIDAuMjcpLnNldFZpc2libGUoIWNvbXBhY3QpO1xuICAgIGcua2V5QmFkZ2Uuc2V0UG9zaXRpb24oMCwgLWdhdGVIICogMC40NSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdPdXRhZ2VPdmVybGF5KCk6IHZvaWQge1xuICAgIHRoaXMub3V0YWdlT3ZlcmxheS5jbGVhcigpO1xuICAgIGlmICghdGhpcy5wb3dlck91dGFnZSkgcmV0dXJuO1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICB0aGlzLm91dGFnZU92ZXJsYXkuZmlsbFN0eWxlKDB4MGMwYTE0LCAwLjUyKTtcbiAgICB0aGlzLm91dGFnZU92ZXJsYXkuZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gIH1cblxuICAvLyAtLS0gUGFydGljbGUgSnVpY2UgLS0tXG5cbiAgcHJpdmF0ZSBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGVlZCA9IDcwICsgTWF0aC5yYW5kb20oKSAqIDE0MDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDMwLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMyxcbiAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gMHhlN2M2NzggOiBjb2xvcixcbiAgICAgICAgc2l6ZTogMyArIE1hdGgucmFuZG9tKCkgKiA0XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBhcnRpY2xlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wYXJ0aWNsZUdyYXBoaWNzLmNsZWFyKCk7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ5ICs9IDIyMCAqIGR0O1xuICAgICAgY29uc3QgYWxwaGEgPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgICAgdGhpcy5wYXJ0aWNsZUdyYXBoaWNzLmZpbGxTdHlsZShwLmNvbG9yLCBhbHBoYSk7XG4gICAgICB0aGlzLnBhcnRpY2xlR3JhcGhpY3MuZmlsbENpcmNsZShwLngsIHAueSwgcC5zaXplICogYWxwaGEpO1xuICAgIH1cbiAgfVxuXG4gIC8vIC0tLSBTdGF0ZSBTbmFwc2hvdCBmb3IgSFVEICYgd2luZG93LmdhbWUgLS0tXG5cbiAgcHJpdmF0ZSBnZXRBY2N1cmFjeSgpOiBudW1iZXIge1xuICAgIGlmICh0aGlzLnRvdGFsQXR0ZW1wdHMgPT09IDApIHJldHVybiAxMDA7XG4gICAgcmV0dXJuIE1hdGgucm91bmQoKHRoaXMuY29ycmVjdENvdW50IC8gdGhpcy50b3RhbEF0dGVtcHRzKSAqIDEwMCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGZyb250ID0gdGhpcy5nZXRGcm9udEJlbHRUb2tlbigpO1xuICAgIGNvbnN0IGFjdGl2ZVRva2VuOiBBY3RpdmVUb2tlblNuYXBzaG90IHwgbnVsbCA9IGZyb250XG4gICAgICA/IHtcbiAgICAgICAgICBpZDogZnJvbnQuaWQsXG4gICAgICAgICAgd29yZElkOiBmcm9udC53b3JkLmlkLFxuICAgICAgICAgIGZhbWlseTogZnJvbnQud29yZC5mYW1pbHksXG4gICAgICAgICAgc2NyaXB0VGV4dDogZnJvbnQud29yZC5zY3JpcHRUZXh0LFxuICAgICAgICAgIGhhemFyZDogZnJvbnQud29yZC5oYXphcmQsXG4gICAgICAgICAgcHJvZ3Jlc3M6IE51bWJlcihmcm9udC5wcm9ncmVzcy50b0ZpeGVkKDMpKSxcbiAgICAgICAgICBvYnNjdXJlZDogZnJvbnQub2JzY3VyZWRcbiAgICAgICAgfVxuICAgICAgOiBudWxsO1xuXG4gICAgY29uc3Qgc2VsZWN0ZWRHYXRlID0gdGhpcy5nYXRlc1t0aGlzLnNlbGVjdGVkR2F0ZUluZGV4XT8uZmFtaWx5ID8/ICdsb2dvZ3JhbSc7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNoaWZ0OiB0aGlzLmN1cnJlbnRTaGlmdE51bSxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLmJyaWRnZT8uc2F2ZURhdGEuaGlnaFNjb3JlID8/IDAsXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICBjb3JyZWN0Q291bnQ6IHRoaXMuY29ycmVjdENvdW50LFxuICAgICAgdG90YWxBdHRlbXB0czogdGhpcy50b3RhbEF0dGVtcHRzLFxuICAgICAgYWNjdXJhY3k6IHRoaXMuZ2V0QWNjdXJhY3koKSxcbiAgICAgIHNoaWZ0UHJvZ3Jlc3M6IHRoaXMuc2hpZnRQcm9ncmVzcyxcbiAgICAgIHNoaWZ0VGFyZ2V0OiB0aGlzLmFjdGl2ZVNoaWZ0LnRhcmdldFNvcnRzLFxuICAgICAgc2VsZWN0ZWRHYXRlSW5kZXg6IHRoaXMuc2VsZWN0ZWRHYXRlSW5kZXgsXG4gICAgICBhY3RpdmVHYXRlczogdGhpcy5nYXRlcy5tYXAoKGcpID0+IGcuZmFtaWx5KSxcbiAgICAgIHBvd2VyT3V0YWdlOiB0aGlzLnBvd2VyT3V0YWdlLFxuICAgICAgbW9kYWxPcGVuOiB0aGlzLmJyaWRnZT8ub3ZlcmxheS5pc01vZGFsT3BlbigpID8/IGZhbHNlLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgIGFjdGl2ZVRva2VuLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHNlbGVjdGVkR2F0ZSxcbiAgICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICAgIHN0cmVhazogdGhpcy5zdHJlYWtcbiAgICAgIH1cbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHsgR3VpZGVNb2RhbFBheWxvYWQsIFNjcmlwdEZhbWlseURlZiwgU2NyaXB0RmFtaWx5SWQsIFNoaWZ0RGVmLCBXb3JkRW50cnkgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBTQ1JJUFRfRkFNSUxJRVM6IFJlY29yZDxTY3JpcHRGYW1pbHlJZCwgU2NyaXB0RmFtaWx5RGVmPiA9IHtcbiAgbG9nb2dyYW06IHtcbiAgICBpZDogJ2xvZ29ncmFtJyxcbiAgICBuYW1lOiAnTG9nb2dyYW1zJyxcbiAgICBzaG9ydE5hbWU6ICdMb2dvZ3JhbScsXG4gICAga2V5TnVtYmVyOiAxLFxuICAgIGNvbG9ySGV4OiAnI2I4M2IyZScsXG4gICAgY29sb3JJbnQ6IDB4YjgzYjJlLFxuICAgIGVtYmxlbTogJ1x1NUI1NycsXG4gICAgdGFnbGluZTogJ01lYW5pbmcgKyBTb3VuZCBCbG9ja3MnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdFYWNoIGNoYXJhY3RlciBlbmNvZGVzIGEgd2hvbGUgd29yZCBvciBtZWFuaW5nZnVsIHVuaXQgKG1vcnBoZW1lKSB0b2dldGhlciB3aXRoIGl0cyBzb3VuZFx1MjAxNGxpa2UgQ2hpbmVzZSBIYW56aS4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6ICdDaGluZXNlIEhhbnppICYgSmFwYW5lc2UgS2FuamknLFxuICAgIGFuYXRvbXlFeGFtcGxlOiAnXHU1QzcxIChzaFx1MDEwMW4gPSBtb3VudGFpbikgXHUwMEI3IFx1NEY2MFx1NTk3RCAoblx1MDFEMCBoXHUwMUNFbyA9IGhlbGxvKScsXG4gICAgYW5hdG9teU5vdGU6XG4gICAgICAnT25lIGNvbXBhY3Qgc3F1YXJlIGJsb2NrIGNhcnJpZXMgYm90aCBhIGNvcmUgbWVhbmluZyBhbmQgYSBzcG9rZW4gc3lsbGFibGUsIHJhdGhlciB0aGFuIHNwZWxsaW5nIG91dCBpbmRpdmlkdWFsIEEtQi1DIGxldHRlcnMuJyxcbiAgICBhY291c3RpY0Rlc2NyaXB0aW9uOiAnRGVlcCByZXNvbmFudCBiZWxsIGNob3JkIFx1MjAxNCBtZWFuaW5nIGFuZCBzb3VuZCBmdXNlZCBpbiBvbmUgdW5pZmllZCBzdHJpa2UuJyxcbiAgICBzb3J0aW5nVGlwOiAnTG9vayBmb3IgZGVuc2UsIGJhbGFuY2VkIHNxdWFyZSBjaGFyYWN0ZXJzIHdoZXJlIGp1c3QgMVx1MjAxMzQgYmxvY2tzIGhvbGQgYSBmdWxsIGdyZWV0aW5nIG9yIGNpdHkgbmFtZS4nXG4gIH0sXG4gIHN5bGxhYmFyeToge1xuICAgIGlkOiAnc3lsbGFiYXJ5JyxcbiAgICBuYW1lOiAnU3lsbGFiYXJpZXMnLFxuICAgIHNob3J0TmFtZTogJ1N5bGxhYmFyeScsXG4gICAga2V5TnVtYmVyOiAyLFxuICAgIGNvbG9ySGV4OiAnIzJiNGI3YScsXG4gICAgY29sb3JJbnQ6IDB4MmI0YjdhLFxuICAgIGVtYmxlbTogJ1x1MzA0QicsXG4gICAgdGFnbGluZTogJ1dob2xlIFN5bGxhYmxlIFNpZ25zJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnRWFjaCBzeW1ib2wgc3RhbmRzIGZvciBvbmUgY29tcGxldGUgc3Bva2VuIHN5bGxhYmxlIChsaWtlIGthLCBraSwga3UsIG9yIHNhKSwgbm90IGEgc2luZ2xlIGNvbnNvbmFudCBvciB2b3dlbFx1MjAxNGxpa2UgSmFwYW5lc2UgS2FuYS4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6ICdKYXBhbmVzZSBIaXJhZ2FuYSAmIEthdGFrYW5hLCBDaGVyb2tlZScsXG4gICAgYW5hdG9teUV4YW1wbGU6ICdcdTMwNTUgKyBcdTMwNEYgKyBcdTMwODkgIFx1MjE5MiAgc2Eta3UtcmEgKGNoZXJyeSBibG9zc29tKScsXG4gICAgYW5hdG9teU5vdGU6XG4gICAgICAnWW91IGNhbm5vdCBzcGxpdCBcdTMwNTUgKHNhKSBpbnRvIGEgc2VwYXJhdGUgXCJzXCIgcGllY2UgYW5kIFwiYVwiIHBpZWNlXHUyMDE0dGhlIHdob2xlIGJydXNoc3Ryb2tlIGlzIHRoZSBzeWxsYWJsZSBcInNhXCIuJyxcbiAgICBhY291c3RpY0Rlc2NyaXB0aW9uOiAnQ3Jpc3AsIGV2ZW4gd29vZGVuIGJlYXRzIFx1MjAxNCBvbmUgc3RlYWR5IHB1bHNlIHBlciBzeWxsYWJsZSAoa2Eta2kta3UpLicsXG4gICAgc29ydGluZ1RpcDogJ1dhdGNoIGZvciBmbG93aW5nIEhpcmFnYW5hIG9yIGNyaXNwIGFuZ3VsYXIgS2F0YWthbmEgd2hlcmUgZXZlcnkgY2hhcmFjdGVyIGVxdWFscyBvbmUgc3Bva2VuIGJlYXQuJ1xuICB9LFxuICBhYmphZDoge1xuICAgIGlkOiAnYWJqYWQnLFxuICAgIG5hbWU6ICdBYmphZHMnLFxuICAgIHNob3J0TmFtZTogJ0FiamFkJyxcbiAgICBrZXlOdW1iZXI6IDMsXG4gICAgY29sb3JIZXg6ICcjMmI2ZjVjJyxcbiAgICBjb2xvckludDogMHgyYjZmNWMsXG4gICAgZW1ibGVtOiAnXHUwNjMzJyxcbiAgICB0YWdsaW5lOiAnQ29uc29uYW50IFNrZWxldG9ucycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0xldHRlcnMgbWFpbmx5IHdyaXRlIHRoZSBjb25zb25hbnRzLCB3aGlsZSBzaG9ydCB2b3dlbHMgYXJlIGxlZnQgb3V0IG9yIHNob3duIHdpdGggdGlueSBvcHRpb25hbCBtYXJrc1x1MjAxNGxpa2UgQXJhYmljIGFuZCBIZWJyZXcuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOiAnQXJhYmljICYgSGVicmV3IHNjcmlwdHMgKHJlYWQgcmlnaHQtdG8tbGVmdCknLFxuICAgIGFuYXRvbXlFeGFtcGxlOiAnXHUwNjMzXHUwNjQ0XHUwNjI3XHUwNjQ1ICBcdTIxOTIgIHMtbC1cdTAxMDEtbSAgKHNhbFx1MDEwMW0gPSBwZWFjZSAvIGhlbGxvKScsXG4gICAgYW5hdG9teU5vdGU6XG4gICAgICAnVGhpbmsgb2YgcmVhZGluZyBcIldUUlwiIGFzIFwid2F0ZXJcIlx1MjAxNGZsdWVudCByZWFkZXJzIGZpbGwgaW4gdGhlIHNob3J0IHZvd2VscyBmcm9tIGNvbnRleHQgYW5kIHJvb3QgcGF0dGVybnMhJyxcbiAgICBhY291c3RpY0Rlc2NyaXB0aW9uOiAnRHJ5IHBsdWNrZWQgY29uc29uYW50IHJvb3Qgc3Ryb2tlcyB3aXRoIGFpcnkgcGF1c2VzIHdoZXJlIHNob3J0IHZvd2VscyBhcmUgb21pdHRlZC4nLFxuICAgIHNvcnRpbmdUaXA6ICdTcG90IGZsb3dpbmcgY29ubmVjdGVkIEFyYWJpYyBvciBzcXVhcmVkIEhlYnJldyBsZXR0ZXJzIGJ1aWx0IGFyb3VuZCBhIHN0cm9uZyBjb25zb25hbnQgc2tlbGV0b24uJ1xuICB9LFxuICBhYnVnaWRhOiB7XG4gICAgaWQ6ICdhYnVnaWRhJyxcbiAgICBuYW1lOiAnQWJ1Z2lkYXMnLFxuICAgIHNob3J0TmFtZTogJ0FidWdpZGEnLFxuICAgIGtleU51bWJlcjogNCxcbiAgICBjb2xvckhleDogJyM2ZDNkNjgnLFxuICAgIGNvbG9ySW50OiAweDZkM2Q2OCxcbiAgICBlbWJsZW06ICdcdTA5MTUnLFxuICAgIHRhZ2xpbmU6ICdDb25zb25hbnQgQ29yZSArIFZvd2VsIE1hcmtzJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnRXZlcnkgY29uc29uYW50IGxldHRlciBhbHJlYWR5IGluY2x1ZGVzIGEgZGVmYXVsdCB2b3dlbCAoXCJhXCIpLCBhbmQgc21hbGwgZGlhY3JpdGljIG1hcmtzIGF0dGFjaCBhYm92ZSwgYmVsb3csIG9yIGJlc2lkZSBpdCB0byBjaGFuZ2UgdGhlIHZvd2VsLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTogJ0RldmFuYWdhcmkgKEhpbmRpL1NhbnNrcml0KSwgQnVybWVzZSwgR2VcdTAyQkRleicsXG4gICAgYW5hdG9teUV4YW1wbGU6ICdcdTA5MTUgKGthKSBcdTIxOTIgXHUwOTE1XHUwOTNGIChraSkgXHUyMTkyIFx1MDkxNVx1MDk0MSAoa3UpIFx1MDBCNyBcdTA5MjhcdTA5MkVcdTA5MzhcdTA5NERcdTA5MjRcdTA5NDcgKG5hbWFzdGUpJyxcbiAgICBhbmF0b215Tm90ZTpcbiAgICAgICdVbmxpa2UgYW4gYWxwaGFiZXQsIHRoZSB2b3dlbCBpc25cdTIwMTl0IGEgZnVsbCBzdGFuZGFsb25lIGxldHRlclx1MjAxNGl0IG9yYml0cyB0aGUgY29uc29uYW50IGNvcmUgbGlrZSBhIHNhdGVsbGl0ZSBtYXJrIScsXG4gICAgYWNvdXN0aWNEZXNjcmlwdGlvbjogJ1dhcm0gZHJvbmUgY29yZSB3aXRoIGJyaWdodCBvcmJpdGluZyBncmFjZS1ub3RlIGNoaW1lcyByZXByZXNlbnRpbmcgYXR0YWNoZWQgdm93ZWwgZGlhY3JpdGljcy4nLFxuICAgIHNvcnRpbmdUaXA6ICdMb29rIGZvciBEZXZhbmFnYXJpXHUyMDE5cyB0b3AgY29ubmVjdGluZyBiYXIgKHNoaXJvcmVraGEpIG9yIHJvdW5kZWQgQnVybWVzZSBsb29wcyB3aXRoIG9yYml0aW5nIHZvd2VsIGhvb2tzLidcbiAgfSxcbiAgYWxwaGFiZXQ6IHtcbiAgICBpZDogJ2FscGhhYmV0JyxcbiAgICBuYW1lOiAnQWxwaGFiZXRzJyxcbiAgICBzaG9ydE5hbWU6ICdBbHBoYWJldCcsXG4gICAga2V5TnVtYmVyOiA1LFxuICAgIGNvbG9ySGV4OiAnI2I1NjUyOCcsXG4gICAgY29sb3JJbnQ6IDB4YjU2NTI4LFxuICAgIGVtYmxlbTogJ0EnLFxuICAgIHRhZ2xpbmU6ICdTZXBhcmF0ZSBDb25zb25hbnRzICYgVm93ZWxzJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQ29uc29uYW50cyBhbmQgdm93ZWxzIGVhY2ggZ2V0IHRoZWlyIG93biBlcXVhbCwgaW5kZXBlbmRlbnQgbGV0dGVycyBhcnJhbmdlZCBzaWRlLWJ5LXNpZGVcdTIwMTRsaWtlIExhdGluLCBHcmVlaywgYW5kIEN5cmlsbGljLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTogJ0xhdGluIChFbmdsaXNoL1NwYW5pc2gpLCBHcmVlaywgQ3lyaWxsaWMsIEhhbmd1bCcsXG4gICAgYW5hdG9teUV4YW1wbGU6ICdQIC0gYSAtIHIgLSBpIC0gcyAgKDUgZXF1YWwgQyAmIFYgbGV0dGVycyknLFxuICAgIGFuYXRvbXlOb3RlOlxuICAgICAgJ0V2ZXJ5IGNvbnNvbmFudCBhbmQgZXZlcnkgdm93ZWwgc2l0cyBvbiB0aGUgYmFzZWxpbmUgYXMgaXRzIG93biBzdGFuZGFsb25lIGNoYXJhY3Rlci4nLFxuICAgIGFjb3VzdGljRGVzY3JpcHRpb246ICdDbGVhciBhbHRlcm5hdGluZyBwYWlyZWQgdG9uZXMgXHUyMDE0IHNlcGFyYXRlIGNvbnNvbmFudCBhbmQgdm93ZWwgbm90ZXMgc2lkZSBieSBzaWRlLicsXG4gICAgc29ydGluZ1RpcDogJ0V2ZXJ5IHZvd2VsIChBLCBFLCBJLCBPLCBVKSBoYXMgaXRzIG93biBmdWxsLXNpemVkIGxldHRlciByaWdodCBuZXh0IHRvIHRoZSBjb25zb25hbnRzLidcbiAgfVxufTtcblxuZXhwb3J0IGNvbnN0IEZBTUlMWV9PUkRFUjogU2NyaXB0RmFtaWx5SWRbXSA9IFtcbiAgJ2xvZ29ncmFtJyxcbiAgJ3N5bGxhYmFyeScsXG4gICdhYmphZCcsXG4gICdhYnVnaWRhJyxcbiAgJ2FscGhhYmV0J1xuXTtcblxuZXhwb3J0IGNvbnN0IFdPUkRfRU5UUklFUzogV29yZEVudHJ5W10gPSBbXG4gIC8vIC0tLSBMT0dPR1JBTVMgKENoaW5lc2UgSGFuemkpIC0tLVxuICB7XG4gICAgaWQ6ICdsb2dvX25paGFvJyxcbiAgICBmYW1pbHk6ICdsb2dvZ3JhbScsXG4gICAgc2NyaXB0VGV4dDogJ1x1NEY2MFx1NTk3RCcsXG4gICAgcHJvbnVuY2lhdGlvbjogJ25cdTAxRDAgaFx1MDFDRW8nLFxuICAgIG1lYW5pbmc6ICdIZWxsbyAobGl0LiBcInlvdSBnb29kXCIpJyxcbiAgICBsYW5ndWFnZTogJ01hbmRhcmluIENoaW5lc2UnLFxuICAgIGNhdGVnb3J5OiAnZ3JlZXRpbmcnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICcyIG1lYW5pbmcrc291bmQgYmxvY2tzJyxcbiAgICBvdXRhZ2VIaW50OiAnMiB1bmlmaWVkIG1lYW5pbmctYmxvY2tzOiBcInlvdVwiICsgXCJnb29kXCInLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAxXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xvZ29fYmVpamluZycsXG4gICAgZmFtaWx5OiAnbG9nb2dyYW0nLFxuICAgIHNjcmlwdFRleHQ6ICdcdTUzMTdcdTRFQUMnLFxuICAgIHByb251bmNpYXRpb246ICdCXHUwMTFCaWpcdTAxMkJuZycsXG4gICAgbWVhbmluZzogJ0JlaWppbmcgKGxpdC4gXCJOb3J0aCBDYXBpdGFsXCIpJyxcbiAgICBsYW5ndWFnZTogJ01hbmRhcmluIENoaW5lc2UnLFxuICAgIGNhdGVnb3J5OiAncGxhY2UnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICcyIG1lYW5pbmcrc291bmQgYmxvY2tzJyxcbiAgICBvdXRhZ2VIaW50OiAnMiBtZWFuaW5nLWJsb2NrczogXCJub3J0aFwiICsgXCJjYXBpdGFsXCInLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAxXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xvZ29fc2hhbmdoYWknLFxuICAgIGZhbWlseTogJ2xvZ29ncmFtJyxcbiAgICBzY3JpcHRUZXh0OiAnXHU0RTBBXHU2RDc3JyxcbiAgICBwcm9udW5jaWF0aW9uOiAnU2hcdTAwRTBuZ2hcdTAxQ0VpJyxcbiAgICBtZWFuaW5nOiAnU2hhbmdoYWkgKGxpdC4gXCJVcG9uIHRoZSBTZWFcIiknLFxuICAgIGxhbmd1YWdlOiAnTWFuZGFyaW4gQ2hpbmVzZScsXG4gICAgY2F0ZWdvcnk6ICdwbGFjZScsXG4gICAgc3RydWN0dXJlSGludDogJzIgbWVhbmluZytzb3VuZCBibG9ja3MnLFxuICAgIG91dGFnZUhpbnQ6ICcyIG1lYW5pbmctYmxvY2tzOiBcInVwb25cIiArIFwic2VhXCInLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAxXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xvZ29feGlleGllJyxcbiAgICBmYW1pbHk6ICdsb2dvZ3JhbScsXG4gICAgc2NyaXB0VGV4dDogJ1x1OEMyMlx1OEMyMicsXG4gICAgcHJvbnVuY2lhdGlvbjogJ3hpXHUwMEU4eGllJyxcbiAgICBtZWFuaW5nOiAnVGhhbmsgeW91JyxcbiAgICBsYW5ndWFnZTogJ01hbmRhcmluIENoaW5lc2UnLFxuICAgIGNhdGVnb3J5OiAnZ3JlZXRpbmcnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICcyIHJlcGVhdGVkIG1lYW5pbmcgYmxvY2tzJyxcbiAgICBvdXRhZ2VIaW50OiAnRG91YmxlZCBtZWFuaW5nLWJsb2NrIGZvciBncmF0aXR1ZGUnLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAxXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xvZ29femhvbmdndW8nLFxuICAgIGZhbWlseTogJ2xvZ29ncmFtJyxcbiAgICBzY3JpcHRUZXh0OiAnXHU0RTJEXHU1NkZEJyxcbiAgICBwcm9udW5jaWF0aW9uOiAnWmhcdTAxNERuZ2d1XHUwMEYzJyxcbiAgICBtZWFuaW5nOiAnQ2hpbmEgKGxpdC4gXCJNaWRkbGUgS2luZ2RvbVwiKScsXG4gICAgbGFuZ3VhZ2U6ICdNYW5kYXJpbiBDaGluZXNlJyxcbiAgICBjYXRlZ29yeTogJ3BsYWNlJyxcbiAgICBzdHJ1Y3R1cmVIaW50OiAnMiBtZWFuaW5nK3NvdW5kIGJsb2NrcycsXG4gICAgb3V0YWdlSGludDogJzIgbWVhbmluZy1ibG9ja3M6IFwiY2VudGVyXCIgKyBcIm5hdGlvblwiJyxcbiAgICBoYXphcmQ6ICdub25lJyxcbiAgICBtaW5TaGlmdDogMVxuICB9LFxuICB7XG4gICAgaWQ6ICdsb2dvX2thZmVpX2xvYW4nLFxuICAgIGZhbWlseTogJ2xvZ29ncmFtJyxcbiAgICBzY3JpcHRUZXh0OiAnXHU1NDk2XHU1NTYxJyxcbiAgICBwcm9udW5jaWF0aW9uOiAna1x1MDEwMWZcdTAxMTNpJyxcbiAgICBtZWFuaW5nOiAnQ29mZmVlIChsb2Fud29yZCBpbiBIYW56aSknLFxuICAgIGxhbmd1YWdlOiAnTWFuZGFyaW4gQ2hpbmVzZScsXG4gICAgY2F0ZWdvcnk6ICd3b3JkJyxcbiAgICBzdHJ1Y3R1cmVIaW50OiAnMiBIYW56aSBibG9ja3MgKG1vdXRoIHJhZGljYWwpJyxcbiAgICBvdXRhZ2VIaW50OiAnU291bmRzIGxpa2UgXCJjb2ZmZWVcIiwgZW5jb2RlZCBpbiAyIG1lYW5pbmctc291bmQgYmxvY2tzJyxcbiAgICBoYXphcmQ6ICdsb2Fud29yZCcsXG4gICAgaGF6YXJkTm90ZTogJ0xvYW53b3JkIGFsZXJ0ISBJdCBzb3VuZHMgbGlrZSBcImNvZmZlZVwiLCBidXQgaXQgaXMgd3JpdHRlbiB1c2luZyBDaGluZXNlIExvZ29ncmFtcyAoSGFuemkpIScsXG4gICAgbWluU2hpZnQ6IDJcbiAgfSxcbiAge1xuICAgIGlkOiAnbG9nb190b2t5b19rYW5qaScsXG4gICAgZmFtaWx5OiAnbG9nb2dyYW0nLFxuICAgIHNjcmlwdFRleHQ6ICdcdTY3NzFcdTRFQUMnLFxuICAgIHByb251bmNpYXRpb246ICdUXHUwMTREa3lcdTAxNEQnLFxuICAgIG1lYW5pbmc6ICdUb2t5byAobGl0LiBcIkVhc3QgQ2FwaXRhbFwiKScsXG4gICAgbGFuZ3VhZ2U6ICdKYXBhbmVzZSBLYW5qaScsXG4gICAgY2F0ZWdvcnk6ICdwbGFjZScsXG4gICAgc3RydWN0dXJlSGludDogJzIgS2FuamkgbWVhbmluZyBibG9ja3MnLFxuICAgIG91dGFnZUhpbnQ6ICdKYXBhbmVzZSBjaXR5IHdyaXR0ZW4gaW4gMiBLYW5qaSBtZWFuaW5nLWJsb2NrcyAoXCJlYXN0XCIgKyBcImNhcGl0YWxcIiknLFxuICAgIGhhemFyZDogJ2ZhbHNlX2NvZ25hdGUnLFxuICAgIGhhemFyZE5vdGU6ICdUcmlja3khIFRva3lvIGlzIGluIEphcGFuLCBidXQgXHU2NzcxK1x1NEVBQyBhcmUgS2FuamkgTG9nb2dyYW1zIChub3QgS2FuYSBzeWxsYWJhcnkpIScsXG4gICAgbWluU2hpZnQ6IDNcbiAgfSxcblxuICAvLyAtLS0gQUxQSEFCRVRTIChMYXRpbiAmIEdyZWVrL0N5cmlsbGljIGV4YW1wbGVzKSAtLS1cbiAge1xuICAgIGlkOiAnYWxwaGFfaGVsbG8nLFxuICAgIGZhbWlseTogJ2FscGhhYmV0JyxcbiAgICBzY3JpcHRUZXh0OiAnSGVsbG8nLFxuICAgIHByb251bmNpYXRpb246ICdoZS1sbycsXG4gICAgbWVhbmluZzogJ0hlbGxvJyxcbiAgICBsYW5ndWFnZTogJ0VuZ2xpc2ggKExhdGluKScsXG4gICAgY2F0ZWdvcnk6ICdncmVldGluZycsXG4gICAgc3RydWN0dXJlSGludDogJzUgc2VwYXJhdGUgQyAmIFYgbGV0dGVycycsXG4gICAgb3V0YWdlSGludDogJzUgaW5kaXZpZHVhbCBjb25zb25hbnQgJiB2b3dlbCBsZXR0ZXJzIHNpZGUgYnkgc2lkZScsXG4gICAgaGF6YXJkOiAnbm9uZScsXG4gICAgbWluU2hpZnQ6IDFcbiAgfSxcbiAge1xuICAgIGlkOiAnYWxwaGFfcGFyaXMnLFxuICAgIGZhbWlseTogJ2FscGhhYmV0JyxcbiAgICBzY3JpcHRUZXh0OiAnUGFyaXMnLFxuICAgIHByb251bmNpYXRpb246ICdwYS1yaXMnLFxuICAgIG1lYW5pbmc6ICdQYXJpcyAoQ2FwaXRhbCBvZiBGcmFuY2UpJyxcbiAgICBsYW5ndWFnZTogJ0ZyZW5jaCAoTGF0aW4pJyxcbiAgICBjYXRlZ29yeTogJ3BsYWNlJyxcbiAgICBzdHJ1Y3R1cmVIaW50OiAnNSBzZXBhcmF0ZSBDICYgViBsZXR0ZXJzJyxcbiAgICBvdXRhZ2VIaW50OiAnQy1WLUMtVi1DIHNlcGFyYXRlIGVxdWFsIGxldHRlcnMnLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAxXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FscGhhX2hvbGEnLFxuICAgIGZhbWlseTogJ2FscGhhYmV0JyxcbiAgICBzY3JpcHRUZXh0OiAnSG9sYScsXG4gICAgcHJvbnVuY2lhdGlvbjogJ28tbGEnLFxuICAgIG1lYW5pbmc6ICdIZWxsbycsXG4gICAgbGFuZ3VhZ2U6ICdTcGFuaXNoIChMYXRpbiknLFxuICAgIGNhdGVnb3J5OiAnZ3JlZXRpbmcnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICc0IHNlcGFyYXRlIEMgJiBWIGxldHRlcnMnLFxuICAgIG91dGFnZUhpbnQ6ICc0IGluZGl2aWR1YWwgYmFzZWxpbmUgbGV0dGVycyAoSC1vLWwtYSknLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAxXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FscGhhX2F0aGVucycsXG4gICAgZmFtaWx5OiAnYWxwaGFiZXQnLFxuICAgIHNjcmlwdFRleHQ6ICdcdTAzOTFcdTAzQjhcdTAzQUVcdTAzQkRcdTAzQjEnLFxuICAgIHByb251bmNpYXRpb246ICdBLXRoXHUwMEVELW5hJyxcbiAgICBtZWFuaW5nOiAnQXRoZW5zIChDYXBpdGFsIG9mIEdyZWVjZSknLFxuICAgIGxhbmd1YWdlOiAnR3JlZWsgQWxwaGFiZXQnLFxuICAgIGNhdGVnb3J5OiAncGxhY2UnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICc1IHNlcGFyYXRlIEdyZWVrIEMgJiBWIGxldHRlcnMnLFxuICAgIG91dGFnZUhpbnQ6ICdHcmVlayBhbHBoYWJldDogc2VwYXJhdGUgbGV0dGVycyBmb3IgQSwgdGgsIGksIG4sIGEnLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAxXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FscGhhX25haXJvYmknLFxuICAgIGZhbWlseTogJ2FscGhhYmV0JyxcbiAgICBzY3JpcHRUZXh0OiAnTmFpcm9iaScsXG4gICAgcHJvbnVuY2lhdGlvbjogJ25haS1yby1iaScsXG4gICAgbWVhbmluZzogJ05haXJvYmkgKENhcGl0YWwgb2YgS2VueWEpJyxcbiAgICBsYW5ndWFnZTogJ1N3YWhpbGkgLyBFbmdsaXNoIChMYXRpbiknLFxuICAgIGNhdGVnb3J5OiAncGxhY2UnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICc3IHNlcGFyYXRlIEMgJiBWIGxldHRlcnMnLFxuICAgIG91dGFnZUhpbnQ6ICc3IHN0YW5kYWxvbmUgY29uc29uYW50IGFuZCB2b3dlbCBsZXR0ZXJzJyxcbiAgICBoYXphcmQ6ICdub25lJyxcbiAgICBtaW5TaGlmdDogMVxuICB9LFxuICB7XG4gICAgaWQ6ICdhbHBoYV9zdXNoaV9sb2FuJyxcbiAgICBmYW1pbHk6ICdhbHBoYWJldCcsXG4gICAgc2NyaXB0VGV4dDogJ1N1c2hpJyxcbiAgICBwcm9udW5jaWF0aW9uOiAnc3Utc2hpJyxcbiAgICBtZWFuaW5nOiAnU3VzaGkgKEphcGFuZXNlIHdvcmQgaW4gTGF0aW4pJyxcbiAgICBsYW5ndWFnZTogJ0VuZ2xpc2ggKExhdGluKScsXG4gICAgY2F0ZWdvcnk6ICd3b3JkJyxcbiAgICBzdHJ1Y3R1cmVIaW50OiAnNSBzZXBhcmF0ZSBMYXRpbiBsZXR0ZXJzJyxcbiAgICBvdXRhZ2VIaW50OiAnQm9ycm93ZWQgZnJvbSBKYXBhbmVzZSwgc3BlbGxlZCB3aXRoIDUgc2VwYXJhdGUgQyAmIFYgbGV0dGVycycsXG4gICAgaGF6YXJkOiAnbG9hbndvcmQnLFxuICAgIGhhemFyZE5vdGU6ICdMb2Fud29yZCBhbGVydCEgXCJTdXNoaVwiIGlzIGEgSmFwYW5lc2Ugd29yZCwgYnV0IGhlcmUgaXQgaXMgc3BlbGxlZCB3aXRoIHRoZSBMYXRpbiBBbHBoYWJldCEnLFxuICAgIG1pblNoaWZ0OiAyXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FscGhhX3NhZmFyaV9sb2FuJyxcbiAgICBmYW1pbHk6ICdhbHBoYWJldCcsXG4gICAgc2NyaXB0VGV4dDogJ1NhZmFyaScsXG4gICAgcHJvbnVuY2lhdGlvbjogJ3NhLWZhLXJpJyxcbiAgICBtZWFuaW5nOiAnSm91cm5leSAoU3dhaGlsaS9BcmFiaWMgb3JpZ2luIGluIExhdGluKScsXG4gICAgbGFuZ3VhZ2U6ICdFbmdsaXNoIChMYXRpbiknLFxuICAgIGNhdGVnb3J5OiAnd29yZCcsXG4gICAgc3RydWN0dXJlSGludDogJzYgc2VwYXJhdGUgTGF0aW4gbGV0dGVycycsXG4gICAgb3V0YWdlSGludDogJ0JvcnJvd2VkIHdvcmQgc3BlbGxlZCB3aXRoIGVxdWFsIEMtVi1DLVYtQy1WIGxldHRlcnMnLFxuICAgIGhhemFyZDogJ2xvYW53b3JkJyxcbiAgICBoYXphcmROb3RlOiAnTG9hbndvcmQgYWxlcnQhIE9yaWdpbmF0ZWQgZnJvbSBBcmFiaWMvU3dhaGlsaSwgYnV0IHdyaXR0ZW4gaGVyZSBpbiB0aGUgTGF0aW4gQWxwaGFiZXQhJyxcbiAgICBtaW5TaGlmdDogM1xuICB9LFxuXG4gIC8vIC0tLSBTWUxMQUJBUklFUyAoSmFwYW5lc2UgSGlyYWdhbmEgJiBLYXRha2FuYSkgLS0tXG4gIHtcbiAgICBpZDogJ3N5bF9rb25uaWNoaXdhJyxcbiAgICBmYW1pbHk6ICdzeWxsYWJhcnknLFxuICAgIHNjcmlwdFRleHQ6ICdcdTMwNTNcdTMwOTNcdTMwNkJcdTMwNjFcdTMwNkYnLFxuICAgIHByb251bmNpYXRpb246ICdrby1uLW5pLWNoaS13YScsXG4gICAgbWVhbmluZzogJ0hlbGxvIC8gR29vZCBhZnRlcm5vb24nLFxuICAgIGxhbmd1YWdlOiAnSmFwYW5lc2UgSGlyYWdhbmEnLFxuICAgIGNhdGVnb3J5OiAnZ3JlZXRpbmcnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICc1IHdob2xlLXN5bGxhYmxlIEthbmEgc2lnbnMnLFxuICAgIG91dGFnZUhpbnQ6ICc1IGV2ZW4gc3lsbGFibGUgcHVsc2VzOiBrby1uLW5pLWNoaS13YScsXG4gICAgaGF6YXJkOiAnbm9uZScsXG4gICAgbWluU2hpZnQ6IDJcbiAgfSxcbiAge1xuICAgIGlkOiAnc3lsX3Nha3VyYScsXG4gICAgZmFtaWx5OiAnc3lsbGFiYXJ5JyxcbiAgICBzY3JpcHRUZXh0OiAnXHUzMDU1XHUzMDRGXHUzMDg5JyxcbiAgICBwcm9udW5jaWF0aW9uOiAnc2Eta3UtcmEnLFxuICAgIG1lYW5pbmc6ICdDaGVycnkgYmxvc3NvbScsXG4gICAgbGFuZ3VhZ2U6ICdKYXBhbmVzZSBIaXJhZ2FuYScsXG4gICAgY2F0ZWdvcnk6ICd3b3JkJyxcbiAgICBzdHJ1Y3R1cmVIaW50OiAnMyB3aG9sZS1zeWxsYWJsZSBzaWducyAoc2Era3UrcmEpJyxcbiAgICBvdXRhZ2VIaW50OiAnMyBldmVuIHN5bGxhYmxlIGJlYXRzOiBzYSBcdTAwQjcga3UgXHUwMEI3IHJhJyxcbiAgICBoYXphcmQ6ICdub25lJyxcbiAgICBtaW5TaGlmdDogMlxuICB9LFxuICB7XG4gICAgaWQ6ICdzeWxfb3Nha2EnLFxuICAgIGZhbWlseTogJ3N5bGxhYmFyeScsXG4gICAgc2NyaXB0VGV4dDogJ1x1MzA0QVx1MzA0QVx1MzA1NVx1MzA0QicsXG4gICAgcHJvbnVuY2lhdGlvbjogJ28tby1zYS1rYScsXG4gICAgbWVhbmluZzogJ09zYWthIChDaXR5IGluIEphcGFuKScsXG4gICAgbGFuZ3VhZ2U6ICdKYXBhbmVzZSBIaXJhZ2FuYScsXG4gICAgY2F0ZWdvcnk6ICdwbGFjZScsXG4gICAgc3RydWN0dXJlSGludDogJzQgd2hvbGUtc3lsbGFibGUgS2FuYSBzaWducycsXG4gICAgb3V0YWdlSGludDogJzQgc3RlYWR5IHN5bGxhYmxlIHNpZ25zOiBvIFx1MDBCNyBvIFx1MDBCNyBzYSBcdTAwQjcga2EnLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAyXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N5bF9hcmlnYXRvJyxcbiAgICBmYW1pbHk6ICdzeWxsYWJhcnknLFxuICAgIHNjcmlwdFRleHQ6ICdcdTMwNDJcdTMwOEFcdTMwNENcdTMwNjhcdTMwNDYnLFxuICAgIHByb251bmNpYXRpb246ICdhLXJpLWdhLXRvLXUnLFxuICAgIG1lYW5pbmc6ICdUaGFuayB5b3UnLFxuICAgIGxhbmd1YWdlOiAnSmFwYW5lc2UgSGlyYWdhbmEnLFxuICAgIGNhdGVnb3J5OiAnZ3JlZXRpbmcnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICc1IHdob2xlLXN5bGxhYmxlIEthbmEgc2lnbnMnLFxuICAgIG91dGFnZUhpbnQ6ICc1IGV2ZW4gc3lsbGFibGUgcHVsc2VzOiBhLXJpLWdhLXRvLXUnLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAyXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N5bF9rb2hpX2xvYW4nLFxuICAgIGZhbWlseTogJ3N5bGxhYmFyeScsXG4gICAgc2NyaXB0VGV4dDogJ1x1MzBCM1x1MzBGQ1x1MzBEMlx1MzBGQycsXG4gICAgcHJvbnVuY2lhdGlvbjogJ2tcdTAxNEQtaFx1MDEyQicsXG4gICAgbWVhbmluZzogJ0NvZmZlZSAobG9hbndvcmQgaW4gS2F0YWthbmEpJyxcbiAgICBsYW5ndWFnZTogJ0phcGFuZXNlIEthdGFrYW5hJyxcbiAgICBjYXRlZ29yeTogJ3dvcmQnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICdLYXRha2FuYSBzeWxsYWJsZSBzaWducycsXG4gICAgb3V0YWdlSGludDogJ0xvYW53b3JkIFwiY29mZmVlXCIgZW5jb2RlZCBhcyBKYXBhbmVzZSBLYXRha2FuYSBzeWxsYWJsZSBiZWF0cycsXG4gICAgaGF6YXJkOiAnbG9hbndvcmQnLFxuICAgIGhhemFyZE5vdGU6ICdMb2Fud29yZCBhbGVydCEgXCJLXHUwMTREaFx1MDEyQlwiIHNvdW5kcyBsaWtlIEVuZ2xpc2ggXCJjb2ZmZWVcIiwgYnV0IEthdGFrYW5hIGlzIGEgU3lsbGFiYXJ5IScsXG4gICAgbWluU2hpZnQ6IDJcbiAgfSxcbiAge1xuICAgIGlkOiAnc3lsX3Rva3lvX2thbmEnLFxuICAgIGZhbWlseTogJ3N5bGxhYmFyeScsXG4gICAgc2NyaXB0VGV4dDogJ1x1MzA2OFx1MzA0Nlx1MzA0RFx1MzA4N1x1MzA0NicsXG4gICAgcHJvbnVuY2lhdGlvbjogJ3RvLXUta3lvLXUnLFxuICAgIG1lYW5pbmc6ICdUb2t5byAoc3BlbGxlZCBpbiBIaXJhZ2FuYSknLFxuICAgIGxhbmd1YWdlOiAnSmFwYW5lc2UgSGlyYWdhbmEnLFxuICAgIGNhdGVnb3J5OiAncGxhY2UnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICc0IEhpcmFnYW5hIHN5bGxhYmxlIHNpZ25zJyxcbiAgICBvdXRhZ2VIaW50OiAnQ2l0eSBuYW1lIHNwZWxsZWQgcHVyZWx5IGluIEhpcmFnYW5hIHN5bGxhYmxlIGJlYXRzJyxcbiAgICBoYXphcmQ6ICdmYWxzZV9jb2duYXRlJyxcbiAgICBoYXphcmROb3RlOiAnTG9vayBjbG9zZWx5ISBVbmxpa2UgXHU2NzcxXHU0RUFDIChLYW5qaSBMb2dvZ3JhbSksIFx1MzA2OFx1MzA0Nlx1MzA0RFx1MzA4N1x1MzA0NiB1c2VzIEhpcmFnYW5hIFN5bGxhYmFyeSBzaWducyEnLFxuICAgIG1pblNoaWZ0OiAzXG4gIH0sXG5cbiAgLy8gLS0tIEFCSkFEUyAoQXJhYmljICYgSGVicmV3KSAtLS1cbiAge1xuICAgIGlkOiAnYWJqX3NhbGFtJyxcbiAgICBmYW1pbHk6ICdhYmphZCcsXG4gICAgc2NyaXB0VGV4dDogJ1x1MDYzM1x1MDY0NFx1MDYyN1x1MDY0NScsXG4gICAgcHJvbnVuY2lhdGlvbjogJ3MtbC1cdTAxMDEtbSAoc2FsXHUwMTAxbSknLFxuICAgIG1lYW5pbmc6ICdQZWFjZSAvIEhlbGxvJyxcbiAgICBsYW5ndWFnZTogJ0FyYWJpYycsXG4gICAgY2F0ZWdvcnk6ICdncmVldGluZycsXG4gICAgc3RydWN0dXJlSGludDogJ0NvbnNvbmFudCByb290IHMtbC1tJyxcbiAgICBvdXRhZ2VIaW50OiAnQ29uc29uYW50IHNrZWxldG9uIFMtTC1NIChzaG9ydCB2b3dlbHMgb21pdHRlZCknLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAzXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Fial9jYWlybycsXG4gICAgZmFtaWx5OiAnYWJqYWQnLFxuICAgIHNjcmlwdFRleHQ6ICdcdTA2MjdcdTA2NDRcdTA2NDJcdTA2MjdcdTA2NDdcdTA2MzFcdTA2MjknLFxuICAgIHByb251bmNpYXRpb246ICdhbC1xLWgtci1oIChBbC1RXHUwMTAxaGlyYSknLFxuICAgIG1lYW5pbmc6ICdDYWlybyAoQ2FwaXRhbCBvZiBFZ3lwdCknLFxuICAgIGxhbmd1YWdlOiAnQXJhYmljJyxcbiAgICBjYXRlZ29yeTogJ3BsYWNlJyxcbiAgICBzdHJ1Y3R1cmVIaW50OiAnQ29ubmVjdGVkIGNvbnNvbmFudCBza2VsZXRvbicsXG4gICAgb3V0YWdlSGludDogJ1JpZ2h0LXRvLWxlZnQgY29uc29uYW50IHJvb3QgZm9yIENhaXJvJyxcbiAgICBoYXphcmQ6ICdub25lJyxcbiAgICBtaW5TaGlmdDogM1xuICB9LFxuICB7XG4gICAgaWQ6ICdhYmpfbWFyaGFiYScsXG4gICAgZmFtaWx5OiAnYWJqYWQnLFxuICAgIHNjcmlwdFRleHQ6ICdcdTA2NDVcdTA2MzFcdTA2MkRcdTA2MjhcdTA2MjcnLFxuICAgIHByb251bmNpYXRpb246ICdtLXItXHUxRTI1LWItXHUwMTAxIChtYXJcdTFFMjVhYmFuKScsXG4gICAgbWVhbmluZzogJ1dlbGNvbWUgLyBIZWxsbycsXG4gICAgbGFuZ3VhZ2U6ICdBcmFiaWMnLFxuICAgIGNhdGVnb3J5OiAnZ3JlZXRpbmcnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICdDb25zb25hbnQgc2tlbGV0b24gbS1yLVx1MUUyNS1iJyxcbiAgICBvdXRhZ2VIaW50OiAnQ29uc29uYW50IHJvb3QgTS1SLUgtQiB3aXRoIHVud3JpdHRlbiBzaG9ydCBcImFcInMnLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAzXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Fial9zaGFsb20nLFxuICAgIGZhbWlseTogJ2FiamFkJyxcbiAgICBzY3JpcHRUZXh0OiAnXHUwNUU5XHUwNURDXHUwNUQ1XHUwNUREJyxcbiAgICBwcm9udW5jaWF0aW9uOiAnc2gtbC13LW0gKHNoYWxcdTAxNERtKScsXG4gICAgbWVhbmluZzogJ1BlYWNlIC8gSGVsbG8nLFxuICAgIGxhbmd1YWdlOiAnSGVicmV3JyxcbiAgICBjYXRlZ29yeTogJ2dyZWV0aW5nJyxcbiAgICBzdHJ1Y3R1cmVIaW50OiAnSGVicmV3IGNvbnNvbmFudCByb290IHNoLWwtbScsXG4gICAgb3V0YWdlSGludDogJ0hlYnJldyBjb25zb25hbnQgc2tlbGV0b24gU0gtTC1NICh2b3dlbHMgb21pdHRlZCknLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiAzXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Fial9iYWdoZGFkJyxcbiAgICBmYW1pbHk6ICdhYmphZCcsXG4gICAgc2NyaXB0VGV4dDogJ1x1MDYyOFx1MDYzQVx1MDYyRlx1MDYyN1x1MDYyRicsXG4gICAgcHJvbnVuY2lhdGlvbjogJ2ItZ2gtZC1cdTAxMDEtZCAoQmFnaGRcdTAxMDFkKScsXG4gICAgbWVhbmluZzogJ0JhZ2hkYWQgKENhcGl0YWwgb2YgSXJhcSknLFxuICAgIGxhbmd1YWdlOiAnQXJhYmljJyxcbiAgICBjYXRlZ29yeTogJ3BsYWNlJyxcbiAgICBzdHJ1Y3R1cmVIaW50OiAnQ29uc29uYW50IHNrZWxldG9uIGItZ2gtZC1kJyxcbiAgICBvdXRhZ2VIaW50OiAnQ29uc29uYW50IHJvb3QgQi1HSC1ELUQgKHNob3J0IHZvd2VsIGltcGxpZWQpJyxcbiAgICBoYXphcmQ6ICdub25lJyxcbiAgICBtaW5TaGlmdDogM1xuICB9LFxuICB7XG4gICAgaWQ6ICdhYmpfdGlsaWZ1bl9sb2FuJyxcbiAgICBmYW1pbHk6ICdhYmphZCcsXG4gICAgc2NyaXB0VGV4dDogJ1x1MDYyQVx1MDY0NFx1MDY0MVx1MDY0OFx1MDY0NicsXG4gICAgcHJvbnVuY2lhdGlvbjogJ3QtbC1mLVx1MDE2Qi1uICh0aWxpZlx1MDE2Qm4pJyxcbiAgICBtZWFuaW5nOiAnVGVsZXBob25lIChsb2Fud29yZCBpbiBBcmFiaWMpJyxcbiAgICBsYW5ndWFnZTogJ0FyYWJpYycsXG4gICAgY2F0ZWdvcnk6ICd3b3JkJyxcbiAgICBzdHJ1Y3R1cmVIaW50OiAnQ29uc29uYW50IHNrZWxldG9uIHQtbC1mLW4nLFxuICAgIG91dGFnZUhpbnQ6ICdMb2Fud29yZCBcInRlbGVwaG9uZVwiIHN0cmlwcGVkIHRvIGNvbnNvbmFudCBza2VsZXRvbiBULUwtRi1OJyxcbiAgICBoYXphcmQ6ICdsb2Fud29yZCcsXG4gICAgaGF6YXJkTm90ZTogJ0xvYW53b3JkIGFsZXJ0ISBJdCBzb3VuZHMgbGlrZSBcInRlbGVwaG9uZVwiLCB3cml0dGVuIGFzIGFuIEFyYWJpYyBBYmphZCBjb25zb25hbnQgc2tlbGV0b24hJyxcbiAgICBtaW5TaGlmdDogM1xuICB9LFxuXG4gIC8vIC0tLSBBQlVHSURBUyAoRGV2YW5hZ2FyaSAmIEJ1cm1lc2UpIC0tLVxuICB7XG4gICAgaWQ6ICdhYnVfbmFtYXN0ZScsXG4gICAgZmFtaWx5OiAnYWJ1Z2lkYScsXG4gICAgc2NyaXB0VGV4dDogJ1x1MDkyOFx1MDkyRVx1MDkzOFx1MDk0RFx1MDkyNFx1MDk0NycsXG4gICAgcHJvbnVuY2lhdGlvbjogJ25hLW1hLXN0XHUwMTEzJyxcbiAgICBtZWFuaW5nOiAnSGVsbG8gLyBSZXNwZWN0ZnVsIGdyZWV0aW5nJyxcbiAgICBsYW5ndWFnZTogJ0hpbmRpIChEZXZhbmFnYXJpKScsXG4gICAgY2F0ZWdvcnk6ICdncmVldGluZycsXG4gICAgc3RydWN0dXJlSGludDogJ0NvbnNvbmFudCBjb3JlcyArIHRvcCBcImVcIiBtYXJrJyxcbiAgICBvdXRhZ2VIaW50OiAnQ29uc29uYW50IGNvcmVzIHdpdGggYnVpbHQtaW4gXCJhXCIgKyBvcmJpdGluZyBcImVcIiBtYXJrJyxcbiAgICBoYXphcmQ6ICdub25lJyxcbiAgICBtaW5TaGlmdDogNFxuICB9LFxuICB7XG4gICAgaWQ6ICdhYnVfZGVsaGknLFxuICAgIGZhbWlseTogJ2FidWdpZGEnLFxuICAgIHNjcmlwdFRleHQ6ICdcdTA5MjZcdTA5M0ZcdTA5MzJcdTA5NERcdTA5MzJcdTA5NDAnLFxuICAgIHByb251bmNpYXRpb246ICdkaS1sbFx1MDEyQicsXG4gICAgbWVhbmluZzogJ0RlbGhpIChDYXBpdGFsIG9mIEluZGlhKScsXG4gICAgbGFuZ3VhZ2U6ICdIaW5kaSAoRGV2YW5hZ2FyaSknLFxuICAgIGNhdGVnb3J5OiAncGxhY2UnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICdDb25zb25hbnQgY29yZXMgKyBzaWRlIFwiaVwiIGhvb2tzJyxcbiAgICBvdXRhZ2VIaW50OiAnQ29uc29uYW50IGNvcmVzIHdpdGggb3JiaXRpbmcgbGVmdCAmIHJpZ2h0IFwiaVwiIHZvd2VsIGhvb2tzJyxcbiAgICBoYXphcmQ6ICdub25lJyxcbiAgICBtaW5TaGlmdDogNFxuICB9LFxuICB7XG4gICAgaWQ6ICdhYnVfbXVtYmFpJyxcbiAgICBmYW1pbHk6ICdhYnVnaWRhJyxcbiAgICBzY3JpcHRUZXh0OiAnXHUwOTJFXHUwOTQxXHUwOTAyXHUwOTJDXHUwOTA4JyxcbiAgICBwcm9udW5jaWF0aW9uOiAnbXUtbS1iYS1cdTAxMkInLFxuICAgIG1lYW5pbmc6ICdNdW1iYWkgKENpdHkgaW4gSW5kaWEpJyxcbiAgICBsYW5ndWFnZTogJ0hpbmRpIChEZXZhbmFnYXJpKScsXG4gICAgY2F0ZWdvcnk6ICdwbGFjZScsXG4gICAgc3RydWN0dXJlSGludDogJ0NvbnNvbmFudCBjb3JlICsgbG93ZXIgXCJ1XCIgY3VybCcsXG4gICAgb3V0YWdlSGludDogJ0NvbnNvbmFudCBjb3JlIHdpdGggYXR0YWNoZWQgbG93ZXIgXCJ1XCIgdm93ZWwgZGlhY3JpdGljJyxcbiAgICBoYXphcmQ6ICdub25lJyxcbiAgICBtaW5TaGlmdDogNFxuICB9LFxuICB7XG4gICAgaWQ6ICdhYnVfbWluZ2FsYWJhJyxcbiAgICBmYW1pbHk6ICdhYnVnaWRhJyxcbiAgICBzY3JpcHRUZXh0OiAnXHUxMDE5XHUxMDA0XHUxMDNBXHUxMDM5XHUxMDAyXHUxMDFDXHUxMDJDXHUxMDE1XHUxMDJCJyxcbiAgICBwcm9udW5jaWF0aW9uOiAnbWluLWdhLWxhLWJhJyxcbiAgICBtZWFuaW5nOiAnSGVsbG8gLyBBdXNwaWNpb3VzbmVzcyB0byB5b3UnLFxuICAgIGxhbmd1YWdlOiAnQnVybWVzZScsXG4gICAgY2F0ZWdvcnk6ICdncmVldGluZycsXG4gICAgc3RydWN0dXJlSGludDogJ1JvdW5kZWQgY29uc29uYW50IGNvcmVzICsgdm93ZWwgbWFya3MnLFxuICAgIG91dGFnZUhpbnQ6ICdCdXJtZXNlIGNvbnNvbmFudCBjaXJjbGVzIHdpdGggb3JiaXRpbmcgdm93ZWwgc3Ryb2tlcycsXG4gICAgaGF6YXJkOiAnbm9uZScsXG4gICAgbWluU2hpZnQ6IDRcbiAgfSxcbiAge1xuICAgIGlkOiAnYWJ1X3lhbmdvbicsXG4gICAgZmFtaWx5OiAnYWJ1Z2lkYScsXG4gICAgc2NyaXB0VGV4dDogJ1x1MTAxQlx1MTAxNFx1MTAzQVx1MTAwMFx1MTAyRlx1MTAxNFx1MTAzQScsXG4gICAgcHJvbnVuY2lhdGlvbjogJ3lhbi1nb24nLFxuICAgIG1lYW5pbmc6ICdZYW5nb24gKENpdHkgaW4gTXlhbm1hciknLFxuICAgIGxhbmd1YWdlOiAnQnVybWVzZScsXG4gICAgY2F0ZWdvcnk6ICdwbGFjZScsXG4gICAgc3RydWN0dXJlSGludDogJ0NvbnNvbmFudCBjb3JlcyArIGxvd2VyIHZvd2VsIG1hcmsnLFxuICAgIG91dGFnZUhpbnQ6ICdCdXJtZXNlIGNvbnNvbmFudCBjb3JlcyB3aXRoIGF0dGFjaGVkIHZvd2VsIGRpYWNyaXRpY3MnLFxuICAgIGhhemFyZDogJ25vbmUnLFxuICAgIG1pblNoaWZ0OiA0XG4gIH0sXG4gIHtcbiAgICBpZDogJ2FidV9jb21wdXRlcl9sb2FuJyxcbiAgICBmYW1pbHk6ICdhYnVnaWRhJyxcbiAgICBzY3JpcHRUZXh0OiAnXHUwOTE1XHUwOTAyXHUwOTJBXHUwOTREXHUwOTJGXHUwOTQyXHUwOTFGXHUwOTMwJyxcbiAgICBwcm9udW5jaWF0aW9uOiAna2EtbS1weVx1MDE2Qi1cdTFFNkRhLXInLFxuICAgIG1lYW5pbmc6ICdDb21wdXRlciAobG9hbndvcmQgaW4gRGV2YW5hZ2FyaSknLFxuICAgIGxhbmd1YWdlOiAnSGluZGkgKERldmFuYWdhcmkpJyxcbiAgICBjYXRlZ29yeTogJ3dvcmQnLFxuICAgIHN0cnVjdHVyZUhpbnQ6ICdDb25zb25hbnQgY29yZXMgKyBvcmJpdGluZyBtYXJrcycsXG4gICAgb3V0YWdlSGludDogJ0xvYW53b3JkIFwiY29tcHV0ZXJcIiBidWlsdCBmcm9tIGNvbnNvbmFudCBjb3JlcyArIHZvd2VsIG1hcmtzJyxcbiAgICBoYXphcmQ6ICdsb2Fud29yZCcsXG4gICAgaGF6YXJkTm90ZTogJ0xvYW53b3JkIGFsZXJ0ISBTb3VuZHMgbGlrZSBFbmdsaXNoIFwiY29tcHV0ZXJcIiwgd3JpdHRlbiBpbiBEZXZhbmFnYXJpIEFidWdpZGEhJyxcbiAgICBtaW5TaGlmdDogNFxuICB9LFxuICB7XG4gICAgaWQ6ICdhYnVfZGhhbnlhdmFkJyxcbiAgICBmYW1pbHk6ICdhYnVnaWRhJyxcbiAgICBzY3JpcHRUZXh0OiAnXHUwOTI3XHUwOTI4XHUwOTREXHUwOTJGXHUwOTM1XHUwOTNFXHUwOTI2JyxcbiAgICBwcm9udW5jaWF0aW9uOiAnZGhhLW55YS12XHUwMTAxLWQnLFxuICAgIG1lYW5pbmc6ICdUaGFuayB5b3UnLFxuICAgIGxhbmd1YWdlOiAnSGluZGkgKERldmFuYWdhcmkpJyxcbiAgICBjYXRlZ29yeTogJ2dyZWV0aW5nJyxcbiAgICBzdHJ1Y3R1cmVIaW50OiAnQ29uc29uYW50IGNvcmVzICsgc2lkZSBcIlx1MDEwMVwiIGJhcicsXG4gICAgb3V0YWdlSGludDogJ0RldmFuYWdhcmkgY29uc29uYW50IGNvcmVzIHdpdGggZGVmYXVsdCBcImFcIiArIHNpZGUgdm93ZWwgYmFyJyxcbiAgICBoYXphcmQ6ICdub25lJyxcbiAgICBtaW5TaGlmdDogNFxuICB9XG5dO1xuXG5leHBvcnQgY29uc3QgU0hJRlRTOiBTaGlmdERlZltdID0gW1xuICB7XG4gICAgc2hpZnROdW1iZXI6IDEsXG4gICAgdGl0bGU6ICdGb3VuZGF0aW9ucyBvZiBTY3JpcHQnLFxuICAgIHN1YnRpdGxlOiAnTG9nb2dyYW1zIHZzLiBBbHBoYWJldHMnLFxuICAgIGFjdGl2ZUZhbWlsaWVzOiBbJ2xvZ29ncmFtJywgJ2FscGhhYmV0J10sXG4gICAgdGFyZ2V0U29ydHM6IDYsXG4gICAgYmVsdFNwZWVkOiA0OCxcbiAgICBzcGF3bkludGVydmFsOiA0LjAsXG4gICAgbG9hbndvcmRDaGFuY2U6IDAsXG4gICAgZmFsc2VDb2duYXRlQ2hhbmNlOiAwLFxuICAgIGhhc1Bvd2VyT3V0YWdlOiBmYWxzZVxuICB9LFxuICB7XG4gICAgc2hpZnROdW1iZXI6IDIsXG4gICAgdGl0bGU6ICdTeWxsYWJsZSBQdWxzZXMgJiBMb2Fud29yZHMnLFxuICAgIHN1YnRpdGxlOiAnKyBTeWxsYWJhcmllcyAmIExvYW53b3JkIEhhemFyZHMnLFxuICAgIGFjdGl2ZUZhbWlsaWVzOiBbJ2xvZ29ncmFtJywgJ3N5bGxhYmFyeScsICdhbHBoYWJldCddLFxuICAgIHRhcmdldFNvcnRzOiA4LFxuICAgIGJlbHRTcGVlZDogNTQsXG4gICAgc3Bhd25JbnRlcnZhbDogMy43LFxuICAgIGxvYW53b3JkQ2hhbmNlOiAwLjI1LFxuICAgIGZhbHNlQ29nbmF0ZUNoYW5jZTogMCxcbiAgICBoYXNQb3dlck91dGFnZTogZmFsc2VcbiAgfSxcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiAzLFxuICAgIHRpdGxlOiAnQ29uc29uYW50IFJvb3RzICYgTG9va2FsaWtlcycsXG4gICAgc3VidGl0bGU6ICcrIEFiamFkcyAmIEZhbHNlIENvZ25hdGVzJyxcbiAgICBhY3RpdmVGYW1pbGllczogWydsb2dvZ3JhbScsICdzeWxsYWJhcnknLCAnYWJqYWQnLCAnYWxwaGFiZXQnXSxcbiAgICB0YXJnZXRTb3J0czogMTAsXG4gICAgYmVsdFNwZWVkOiA1OCxcbiAgICBzcGF3bkludGVydmFsOiAzLjUsXG4gICAgbG9hbndvcmRDaGFuY2U6IDAuMixcbiAgICBmYWxzZUNvZ25hdGVDaGFuY2U6IDAuMjIsXG4gICAgaGFzUG93ZXJPdXRhZ2U6IGZhbHNlXG4gIH0sXG4gIHtcbiAgICBzaGlmdE51bWJlcjogNCxcbiAgICB0aXRsZTogJ09yYml0aW5nIFZvd2VscyAmIERpbW1lZCBMYW50ZXJucycsXG4gICAgc3VidGl0bGU6ICdBbGwgNSBGYW1pbGllcyArIEFyY2hpdmFsIFBvd2VyIE91dGFnZScsXG4gICAgYWN0aXZlRmFtaWxpZXM6IFsnbG9nb2dyYW0nLCAnc3lsbGFiYXJ5JywgJ2FiamFkJywgJ2FidWdpZGEnLCAnYWxwaGFiZXQnXSxcbiAgICB0YXJnZXRTb3J0czogMTEsXG4gICAgYmVsdFNwZWVkOiA2MixcbiAgICBzcGF3bkludGVydmFsOiAzLjQsXG4gICAgbG9hbndvcmRDaGFuY2U6IDAuMixcbiAgICBmYWxzZUNvZ25hdGVDaGFuY2U6IDAuMTUsXG4gICAgaGFzUG93ZXJPdXRhZ2U6IHRydWUsXG4gICAgb3V0YWdlQXRTb3J0SW5kZXg6IDUsXG4gICAgb3V0YWdlRHVyYXRpb25Tb3J0czogM1xuICB9LFxuICB7XG4gICAgc2hpZnROdW1iZXI6IDUsXG4gICAgdGl0bGU6ICdHcmFuZCBDdXJhdG9yXHUyMDE5cyBBcmNoaXZlJyxcbiAgICBzdWJ0aXRsZTogJ0Z1bGwgR2xvYmFsIE1hc3RlcnkgQ2hhbGxlbmdlJyxcbiAgICBhY3RpdmVGYW1pbGllczogWydsb2dvZ3JhbScsICdzeWxsYWJhcnknLCAnYWJqYWQnLCAnYWJ1Z2lkYScsICdhbHBoYWJldCddLFxuICAgIHRhcmdldFNvcnRzOiAxNCxcbiAgICBiZWx0U3BlZWQ6IDcwLFxuICAgIHNwYXduSW50ZXJ2YWw6IDMuMSxcbiAgICBsb2Fud29yZENoYW5jZTogMC4yNCxcbiAgICBmYWxzZUNvZ25hdGVDaGFuY2U6IDAuMixcbiAgICBoYXNQb3dlck91dGFnZTogdHJ1ZSxcbiAgICBvdXRhZ2VBdFNvcnRJbmRleDogNyxcbiAgICBvdXRhZ2VEdXJhdGlvblNvcnRzOiA0XG4gIH1cbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX0dVSURFUzogUmVjb3JkPHN0cmluZywgR3VpZGVNb2RhbFBheWxvYWQ+ID0ge1xuICBmYW1pbHlfbG9nb2dyYW06IHtcbiAgICBpZDogJ2ZhbWlseV9sb2dvZ3JhbScsXG4gICAgYmFkZ2U6ICdTY3JpcHQgRmFtaWx5IDEnLFxuICAgIGJhZGdlQ29sb3I6ICcjYjgzYjJlJyxcbiAgICB0aXRsZTogJ0xvZ29ncmFtcyAoTWVhbmluZyArIFNvdW5kKScsXG4gICAgYm9keTogU0NSSVBUX0ZBTUlMSUVTLmxvZ29ncmFtLnBsYWluRGVmaW5pdGlvbixcbiAgICBleGFtcGxlR2x5cGg6IFNDUklQVF9GQU1JTElFUy5sb2dvZ3JhbS5hbmF0b215RXhhbXBsZSxcbiAgICBleGFtcGxlTm90ZTogU0NSSVBUX0ZBTUlMSUVTLmxvZ29ncmFtLmFuYXRvbXlOb3RlLFxuICAgIHRpcDogYEN1cmF0b3IgVGlwOiAke1NDUklQVF9GQU1JTElFUy5sb2dvZ3JhbS5zb3J0aW5nVGlwfWBcbiAgfSxcbiAgZmFtaWx5X2FscGhhYmV0OiB7XG4gICAgaWQ6ICdmYW1pbHlfYWxwaGFiZXQnLFxuICAgIGJhZGdlOiAnU2NyaXB0IEZhbWlseSA1JyxcbiAgICBiYWRnZUNvbG9yOiAnI2I1NjUyOCcsXG4gICAgdGl0bGU6ICdBbHBoYWJldHMgKFNlcGFyYXRlIENvbnNvbmFudHMgJiBWb3dlbHMpJyxcbiAgICBib2R5OiBTQ1JJUFRfRkFNSUxJRVMuYWxwaGFiZXQucGxhaW5EZWZpbml0aW9uLFxuICAgIGV4YW1wbGVHbHlwaDogU0NSSVBUX0ZBTUlMSUVTLmFscGhhYmV0LmFuYXRvbXlFeGFtcGxlLFxuICAgIGV4YW1wbGVOb3RlOiBTQ1JJUFRfRkFNSUxJRVMuYWxwaGFiZXQuYW5hdG9teU5vdGUsXG4gICAgdGlwOiBgQ3VyYXRvciBUaXA6ICR7U0NSSVBUX0ZBTUlMSUVTLmFscGhhYmV0LnNvcnRpbmdUaXB9YFxuICB9LFxuICBmYW1pbHlfc3lsbGFiYXJ5OiB7XG4gICAgaWQ6ICdmYW1pbHlfc3lsbGFiYXJ5JyxcbiAgICBiYWRnZTogJ05ldyBTY3JpcHQgRmFtaWx5JyxcbiAgICBiYWRnZUNvbG9yOiAnIzJiNGI3YScsXG4gICAgdGl0bGU6ICdTeWxsYWJhcmllcyAoV2hvbGUgU3lsbGFibGUgU2lnbnMpJyxcbiAgICBib2R5OiBTQ1JJUFRfRkFNSUxJRVMuc3lsbGFiYXJ5LnBsYWluRGVmaW5pdGlvbixcbiAgICBleGFtcGxlR2x5cGg6IFNDUklQVF9GQU1JTElFUy5zeWxsYWJhcnkuYW5hdG9teUV4YW1wbGUsXG4gICAgZXhhbXBsZU5vdGU6IFNDUklQVF9GQU1JTElFUy5zeWxsYWJhcnkuYW5hdG9teU5vdGUsXG4gICAgdGlwOiBgQ3VyYXRvciBUaXA6ICR7U0NSSVBUX0ZBTUlMSUVTLnN5bGxhYmFyeS5zb3J0aW5nVGlwfWBcbiAgfSxcbiAgZmFtaWx5X2FiamFkOiB7XG4gICAgaWQ6ICdmYW1pbHlfYWJqYWQnLFxuICAgIGJhZGdlOiAnTmV3IFNjcmlwdCBGYW1pbHknLFxuICAgIGJhZGdlQ29sb3I6ICcjMmI2ZjVjJyxcbiAgICB0aXRsZTogJ0FiamFkcyAoQ29uc29uYW50IFNrZWxldG9ucyknLFxuICAgIGJvZHk6IFNDUklQVF9GQU1JTElFUy5hYmphZC5wbGFpbkRlZmluaXRpb24sXG4gICAgZXhhbXBsZUdseXBoOiBTQ1JJUFRfRkFNSUxJRVMuYWJqYWQuYW5hdG9teUV4YW1wbGUsXG4gICAgZXhhbXBsZU5vdGU6IFNDUklQVF9GQU1JTElFUy5hYmphZC5hbmF0b215Tm90ZSxcbiAgICB0aXA6IGBDdXJhdG9yIFRpcDogJHtTQ1JJUFRfRkFNSUxJRVMuYWJqYWQuc29ydGluZ1RpcH1gXG4gIH0sXG4gIGZhbWlseV9hYnVnaWRhOiB7XG4gICAgaWQ6ICdmYW1pbHlfYWJ1Z2lkYScsXG4gICAgYmFkZ2U6ICdOZXcgU2NyaXB0IEZhbWlseScsXG4gICAgYmFkZ2VDb2xvcjogJyM2ZDNkNjgnLFxuICAgIHRpdGxlOiAnQWJ1Z2lkYXMgKENvbnNvbmFudCBDb3JlICsgVm93ZWwgTWFya3MpJyxcbiAgICBib2R5OiBTQ1JJUFRfRkFNSUxJRVMuYWJ1Z2lkYS5wbGFpbkRlZmluaXRpb24sXG4gICAgZXhhbXBsZUdseXBoOiBTQ1JJUFRfRkFNSUxJRVMuYWJ1Z2lkYS5hbmF0b215RXhhbXBsZSxcbiAgICBleGFtcGxlTm90ZTogU0NSSVBUX0ZBTUlMSUVTLmFidWdpZGEuYW5hdG9teU5vdGUsXG4gICAgdGlwOiBgQ3VyYXRvciBUaXA6ICR7U0NSSVBUX0ZBTUlMSUVTLmFidWdpZGEuc29ydGluZ1RpcH1gXG4gIH0sXG4gIGhhemFyZF9sb2Fud29yZDoge1xuICAgIGlkOiAnaGF6YXJkX2xvYW53b3JkJyxcbiAgICBiYWRnZTogJ1NvcnRpbmcgSGF6YXJkJyxcbiAgICBiYWRnZUNvbG9yOiAnI2I4M2IyZScsXG4gICAgdGl0bGU6ICdXYXRjaCBPdXQgZm9yIExvYW53b3JkcyEnLFxuICAgIGJvZHk6ICdMYW5ndWFnZXMgYm9ycm93IHdvcmRzIGZyb20gZWFjaCBvdGhlciBhbGwgdGhlIHRpbWVcdTIwMTRsaWtlIFwiY29mZmVlXCIgb3IgXCJzdXNoaVwiLiBBIHdheC1zZWFsZWQgTG9hbndvcmQgc2Nyb2xsIHNvdW5kcyBmYW1pbGlhciwgc28gaXQgY2FuIHRyaWNrIHlvdSBpbnRvIHBpY2tpbmcgdGhlIHdyb25nIGdhdGUhJyxcbiAgICBleGFtcGxlR2x5cGg6ICdcdTMwQjNcdTMwRkNcdTMwRDJcdTMwRkMgKGtcdTAxNERoXHUwMTJCID0gY29mZmVlKScsXG4gICAgZXhhbXBsZU5vdGU6ICdFdmVuIHRob3VnaCBpdCBzb3VuZHMgbGlrZSBFbmdsaXNoIFwiY29mZmVlXCIsIGl0IGlzIHdyaXR0ZW4gaW4gSmFwYW5lc2UgS2F0YWthbmFcdTIwMTRzbyByb3V0ZSBpdCB0byBTeWxsYWJhcmllcyEnLFxuICAgIHRpcDogJ0Fsd2F5cyBzb3J0IGJ5IEhPVyB0aGUgc2NyaXB0IGVuY29kZXMgc3BlZWNoLCBub3QgYnkgd2hpY2ggbGFuZ3VhZ2Ugb3JpZ2luYWxseSBpbnZlbnRlZCB0aGUgd29yZC4nXG4gIH0sXG4gIGhhemFyZF9mYWxzZV9jb2duYXRlOiB7XG4gICAgaWQ6ICdoYXphcmRfZmFsc2VfY29nbmF0ZScsXG4gICAgYmFkZ2U6ICdTb3J0aW5nIEhhemFyZCcsXG4gICAgYmFkZ2VDb2xvcjogJyM5ZTJkMjInLFxuICAgIHRpdGxlOiAnV2F0Y2ggT3V0IGZvciBTY3JpcHQgTG9va2FsaWtlcyEnLFxuICAgIGJvZHk6ICdTb21lIHBsYWNlcyBhbmQgbGFuZ3VhZ2VzIHVzZSBtb3JlIHRoYW4gb25lIHdyaXRpbmcgc3lzdGVtISBGb3IgZXhhbXBsZSwgVG9reW8gY2FuIGJlIHdyaXR0ZW4gaW4gS2FuamkgKExvZ29ncmFtcykgT1IgSGlyYWdhbmEgKFN5bGxhYmFyeSkuJyxcbiAgICBleGFtcGxlR2x5cGg6ICdcdTY3NzFcdTRFQUMgKExvZ29ncmFtKSAgdnMuICBcdTMwNjhcdTMwNDZcdTMwNERcdTMwODdcdTMwNDYgKFN5bGxhYmFyeSknLFxuICAgIGV4YW1wbGVOb3RlOiAnU2FtZSBjaXR5LCBzYW1lIHByb251bmNpYXRpb25cdTIwMTRjb21wbGV0ZWx5IGRpZmZlcmVudCB3cml0aW5nIGFyY2hpdGVjdHVyZSEnLFxuICAgIHRpcDogJ0luc3BlY3QgdGhlIGNoYXJhY3RlcnMgY2xvc2VseSBiZWZvcmUgcHVsbGluZyB0aGUgc29ydGluZyBsZXZlci4nXG4gIH0sXG4gIGV2ZW50X3Bvd2VyX291dGFnZToge1xuICAgIGlkOiAnZXZlbnRfcG93ZXJfb3V0YWdlJyxcbiAgICBiYWRnZTogJ0FyY2hpdmFsIEV2ZW50JyxcbiAgICBiYWRnZUNvbG9yOiAnIzJiNGI3YScsXG4gICAgdGl0bGU6ICdBcmNoaXZhbCBQb3dlciBPdXRhZ2UhJyxcbiAgICBib2R5OiAnVGhlIGFyY2hpdmUgbGFudGVybnMgaGF2ZSBmbGlja2VyZWQgb3V0LCB2ZWlsaW5nIHRoZSBpbmsgb24gaW5jb21pbmcgc2Nyb2xscyEgUmVseSBvbiB0aGUgc3RydWN0dXJhbCBjbHVlIGFuZCB0aGUgbXVzaWNhbCBhY291c3RpYyBzaWduYXR1cmUgb2YgZWFjaCB3cml0aW5nIHN5c3RlbS4nLFxuICAgIGV4YW1wbGVHbHlwaDogJ1x1RDgzRFx1REQxNCBCZWxsID0gTG9nb2dyYW0gXHUwMEI3IFx1RDgzRVx1REQ0MSBCZWF0cyA9IFN5bGxhYmFyeSBcdTAwQjcgXHVEODNDXHVERkJCIFBsdWNrZWQgPSBBYmphZCBcdTAwQjcgXHVEODNDXHVERkI2IERyb25lK0NoaW1lID0gQWJ1Z2lkYSBcdTAwQjcgXHVEODNDXHVERkI5IFBhaXJzID0gQWxwaGFiZXQnLFxuICAgIGV4YW1wbGVOb3RlOiAnVGFwIFwiQ3VlXCIgKG9yIHByZXNzIFIpIGFueXRpbWUgdG8gcmVwbGF5IHRoZSBjdXJyZW50IHNjcm9sbFx1MjAxOXMgYWNvdXN0aWMgcGF0dGVybi4nLFxuICAgIHRpcDogJ0NvbXBsZXRlIGEgZmV3IG91dGFnZSBzY3JvbGxzIHRvIHJlc3RvcmUgZnVsbCBsYW50ZXJuIGxpZ2h0ISdcbiAgfVxufTtcbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU2F2ZURhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3dyaXRpbmdfc3lzdGVtc19hdGxhc192MSc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGhpZ2hlc3RTaGlmdDogMSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxuICB1bmxvY2tlZFdvcmRzOiBbXSxcbiAgc2Vlbkd1aWRlczogW11cbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkQXRsYXNTYXZlKCk6IFByb21pc2U8U2F2ZURhdGE+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4geyAuLi5ERUZBVUxUX1NBVkUsIHVubG9ja2VkV29yZHM6IFtdLCBzZWVuR3VpZGVzOiBbXSB9O1xuICB9XG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaFNjb3JlKSA/IE1hdGgubWF4KDAsIE51bWJlcihyYXcuaGlnaFNjb3JlKSkgOiAwLFxuICAgIGhpZ2hlc3RTaGlmdDogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoZXN0U2hpZnQpID8gTWF0aC5tYXgoMSwgTWF0aC5taW4oNSwgTnVtYmVyKHJhdy5oaWdoZXN0U2hpZnQpKSkgOiAxLFxuICAgIHR1dG9yaWFsQ29tcGxldGVkOiBCb29sZWFuKHJhdy50dXRvcmlhbENvbXBsZXRlZCksXG4gICAgdW5sb2NrZWRXb3JkczogQXJyYXkuaXNBcnJheShyYXcudW5sb2NrZWRXb3JkcykgPyByYXcudW5sb2NrZWRXb3Jkcy5maWx0ZXIoKHgpOiB4IGlzIHN0cmluZyA9PiB0eXBlb2YgeCA9PT0gJ3N0cmluZycpIDogW10sXG4gICAgc2Vlbkd1aWRlczogQXJyYXkuaXNBcnJheShyYXcuc2Vlbkd1aWRlcykgPyByYXcuc2Vlbkd1aWRlcy5maWx0ZXIoKHgpOiB4IGlzIHN0cmluZyA9PiB0eXBlb2YgeCA9PT0gJ3N0cmluZycpIDogW11cbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVBdGxhc1NhdmUoZGF0YTogU2F2ZURhdGEpOiBQcm9taXNlPHZvaWQ+IHtcbiAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBkYXRhKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJpbmRBdGxhc0F1dG9TYXZlKGdldHRlcjogKCkgPT4gU2F2ZURhdGEpOiAoKSA9PiB2b2lkIHtcbiAgcmV0dXJuIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gZ2V0dGVyKCksIHtcbiAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgICBrZXk6IFNBVkVfS0VZXG4gIH0pO1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBGQU1JTFlfT1JERVIsIFNDUklQVF9GQU1JTElFUywgV09SRF9FTlRSSUVTIH0gZnJvbSAnLi4vZGF0YS9zY3JpcHRzJztcbmltcG9ydCB7IEdhbWVTdGF0ZVNuYXBzaG90LCBHdWlkZU1vZGFsUGF5bG9hZCwgU2F2ZURhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgT3ZlcmxheUV2ZW50cyB7XG4gIHN0YXJ0OiAoc2tpcFR1dG9yaWFsOiBib29sZWFuKSA9PiB2b2lkO1xuICBndWlkZURpc21pc3NlZDogKCkgPT4gdm9pZDtcbiAgdHV0b3JpYWxOZXh0OiAoKSA9PiB2b2lkO1xuICB0dXRvcmlhbFNraXA6ICgpID0+IHZvaWQ7XG4gIHJlcGxheUN1ZTogKCkgPT4gdm9pZDtcbiAgdG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgbGV4aWNvblRvZ2dsZWQ6IChvcGVuOiBib29sZWFuKSA9PiB2b2lkO1xuICBuZXh0U2hpZnQ6ICgpID0+IHZvaWQ7XG4gIHJldHJ5U2hpZnQ6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBPdmVybGF5Q29udHJvbGxlciBleHRlbmRzIEV2ZW50RW1pdHRlcjxPdmVybGF5RXZlbnRzPiB7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNoaWZ0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQWNjOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdHJlYWs6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZExpdmVzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnRTa2lwVHV0OiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG91dGFnZUJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxTdHJpcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxUZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5UdXROZXh0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja1RvYXN0OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGd1aWRlTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGd1aWRlQmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGd1aWRlVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGd1aWRlQm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ3VpZGVFeGFtcGxlR2x5cGg6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGd1aWRlRXhhbXBsZU5vdGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGd1aWRlVGlwOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGxleGljb25Nb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGV4aWNvbkNvbnRlbnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxleENvdW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0YWJGYW1pbGllczogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGFiQXJjaGl2ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlLaWNrZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeURlc2M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1BY2M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVN0cmVhazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3VtbWFyeU5leHQ6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZmVlZGJhY2tUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGV4aWNvblRhYjogJ2ZhbWlsaWVzJyB8ICdhcmNoaXZlJyA9ICdmYW1pbGllcyc7XG4gIHByaXZhdGUgdW5sb2NrZWRXb3JkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGxleGljb25PcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgZ3VpZGVPcGVuID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcblxuICAgIGNvbnN0IGJ5SWQgPSA8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCA9PiB7XG4gICAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBVSSBlbGVtZW50ICMke2lkfWApO1xuICAgICAgcmV0dXJuIGVsIGFzIFQ7XG4gICAgfTtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gYnlJZCgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMuaHVkQmFyID0gYnlJZCgnaHVkLWJhcicpO1xuICAgIHRoaXMuaHVkU2hpZnQgPSBieUlkKCdodWQtc2hpZnQnKTtcbiAgICB0aGlzLmh1ZFNjb3JlID0gYnlJZCgnaHVkLXNjb3JlJyk7XG4gICAgdGhpcy5odWRBY2MgPSBieUlkKCdodWQtYWNjJyk7XG4gICAgdGhpcy5odWRTdHJlYWsgPSBieUlkKCdodWQtc3RyZWFrJyk7XG4gICAgdGhpcy5odWRMaXZlcyA9IGJ5SWQoJ2h1ZC1saXZlcycpO1xuICAgIHRoaXMuYnRuTXV0ZSA9IGJ5SWQoJ2J0bi1tdXRlJyk7XG4gICAgdGhpcy5idG5TdGFydCA9IGJ5SWQoJ2J0bi1zdGFydCcpO1xuICAgIHRoaXMuYnRuU3RhcnRTa2lwVHV0ID0gYnlJZCgnYnRuLXN0YXJ0LXNraXAtdHV0Jyk7XG5cbiAgICB0aGlzLm91dGFnZUJhbm5lciA9IGJ5SWQoJ291dGFnZS1iYW5uZXInKTtcbiAgICB0aGlzLnR1dG9yaWFsU3RyaXAgPSBieUlkKCd0dXRvcmlhbC1zdHJpcCcpO1xuICAgIHRoaXMudHV0b3JpYWxUZXh0ID0gYnlJZCgndHV0b3JpYWwtdGV4dCcpO1xuICAgIHRoaXMuYnRuVHV0TmV4dCA9IGJ5SWQoJ2J0bi10dXQtbmV4dCcpO1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdCA9IGJ5SWQoJ2ZlZWRiYWNrLXRvYXN0Jyk7XG5cbiAgICB0aGlzLmd1aWRlTW9kYWwgPSBieUlkKCdndWlkZS1tb2RhbCcpO1xuICAgIHRoaXMuZ3VpZGVCYWRnZSA9IGJ5SWQoJ2d1aWRlLWJhZGdlJyk7XG4gICAgdGhpcy5ndWlkZVRpdGxlID0gYnlJZCgnZ3VpZGUtdGl0bGUnKTtcbiAgICB0aGlzLmd1aWRlQm9keSA9IGJ5SWQoJ2d1aWRlLWJvZHknKTtcbiAgICB0aGlzLmd1aWRlRXhhbXBsZUdseXBoID0gYnlJZCgnZ3VpZGUtZXhhbXBsZS1nbHlwaCcpO1xuICAgIHRoaXMuZ3VpZGVFeGFtcGxlTm90ZSA9IGJ5SWQoJ2d1aWRlLWV4YW1wbGUtbm90ZScpO1xuICAgIHRoaXMuZ3VpZGVUaXAgPSBieUlkKCdndWlkZS10aXAnKTtcblxuICAgIHRoaXMubGV4aWNvbk1vZGFsID0gYnlJZCgnbGV4aWNvbi1tb2RhbCcpO1xuICAgIHRoaXMubGV4aWNvbkNvbnRlbnQgPSBieUlkKCdsZXhpY29uLWNvbnRlbnQnKTtcbiAgICB0aGlzLmxleENvdW50ID0gYnlJZCgnbGV4LWNvdW50Jyk7XG4gICAgdGhpcy50YWJGYW1pbGllcyA9IGJ5SWQoJ3RhYi1mYW1pbGllcycpO1xuICAgIHRoaXMudGFiQXJjaGl2ZSA9IGJ5SWQoJ3RhYi1hcmNoaXZlJyk7XG5cbiAgICB0aGlzLnN1bW1hcnlNb2RhbCA9IGJ5SWQoJ3N1bW1hcnktbW9kYWwnKTtcbiAgICB0aGlzLnN1bW1hcnlLaWNrZXIgPSBieUlkKCdzdW1tYXJ5LWtpY2tlcicpO1xuICAgIHRoaXMuc3VtbWFyeVRpdGxlID0gYnlJZCgnc3VtbWFyeS10aXRsZScpO1xuICAgIHRoaXMuc3VtbWFyeURlc2MgPSBieUlkKCdzdW1tYXJ5LWRlc2MnKTtcbiAgICB0aGlzLnN1bVNjb3JlID0gYnlJZCgnc3VtLXNjb3JlJyk7XG4gICAgdGhpcy5zdW1BY2MgPSBieUlkKCdzdW0tYWNjJyk7XG4gICAgdGhpcy5zdW1TdHJlYWsgPSBieUlkKCdzdW0tc3RyZWFrJyk7XG4gICAgdGhpcy5idG5TdW1tYXJ5TmV4dCA9IGJ5SWQoJ2J0bi1zdW1tYXJ5LW5leHQnKTtcblxuICAgIC8vIFVwZGF0ZSBjb250cm9sIGhpbnQgZm9yIHRvdWNoIHZzIGRlc2t0b3BcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBjb25zdCBoaW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtY29udHJvbHMtaGludCcpO1xuICAgIGlmIChoaW50RWwpIHtcbiAgICAgIGhpbnRFbC50ZXh0Q29udGVudCA9IGlzQ29hcnNlXG4gICAgICAgID8gJ1RhcCBhbnkgc29ydGluZyBnYXRlIHRvIHJvdXRlIGluY29taW5nIHNwZWVjaCBzY3JvbGxzLidcbiAgICAgICAgOiAnQ2xpY2sgYW55IHNvcnRpbmcgZ2F0ZSBcdTIwMTQgb3IgcHJlc3Mga2V5cyAxXHUyMDEzNSAvIExlZnQtUmlnaHQgKyBTcGFjZSB0byByb3V0ZSBzY3JvbGxzLic7XG4gICAgfVxuXG4gICAgdGhpcy5iaW5kRXZlbnRzKGJ5SWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKGJ5SWQ6IDxUIGV4dGVuZHMgSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpID0+IFQpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5lbWl0KCdzdGFydCcsIGZhbHNlKSk7XG4gICAgdGhpcy5idG5TdGFydFNraXBUdXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmVtaXQoJ3N0YXJ0JywgdHJ1ZSkpO1xuXG4gICAgYnlJZCgnYnRuLXRpdGxlLWxleGljb24nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMub3BlbkxleGljb24oKSk7XG4gICAgYnlJZCgnYnRuLWxleGljb24nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMudG9nZ2xlTGV4aWNvbigpKTtcbiAgICBieUlkKCdidG4tc3VtbWFyeS1sZXhpY29uJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLm9wZW5MZXhpY29uKCkpO1xuICAgIGJ5SWQoJ2J0bi1sZXhpY29uLWNsb3NlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsb3NlTGV4aWNvbigpKTtcblxuICAgIHRoaXMudGFiRmFtaWxpZXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmxleGljb25UYWIgPSAnZmFtaWxpZXMnO1xuICAgICAgdGhpcy5yZW5kZXJMZXhpY29uKCk7XG4gICAgfSk7XG4gICAgdGhpcy50YWJBcmNoaXZlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5sZXhpY29uVGFiID0gJ2FyY2hpdmUnO1xuICAgICAgdGhpcy5yZW5kZXJMZXhpY29uKCk7XG4gICAgfSk7XG5cbiAgICBieUlkKCdidG4tZ3VpZGUtb2snKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VHdWlkZSgpKTtcbiAgICBieUlkKCdidG4tdHV0LW5leHQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuZW1pdCgndHV0b3JpYWxOZXh0JykpO1xuICAgIGJ5SWQoJ2J0bi10dXQtc2tpcCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5lbWl0KCd0dXRvcmlhbFNraXAnKSk7XG4gICAgYnlJZCgnYnRuLWxpc3RlbicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5lbWl0KCdyZXBsYXlDdWUnKSk7XG4gICAgYnlJZCgnYnRuLW91dGFnZS1jdWUnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuZW1pdCgncmVwbGF5Q3VlJykpO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuZW1pdCgndG9nZ2xlTXV0ZScpKTtcblxuICAgIHRoaXMuYnRuU3VtbWFyeU5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZW1pdCgnbmV4dFNoaWZ0Jyk7XG4gICAgfSk7XG4gICAgYnlJZCgnYnRuLXN1bW1hcnktcmV0cnknKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5lbWl0KCdyZXRyeVNoaWZ0Jyk7XG4gICAgfSk7XG4gIH1cblxuICBhcHBseVNhdmVEYXRhKHNhdmU6IFNhdmVEYXRhKTogdm9pZCB7XG4gICAgdGhpcy51bmxvY2tlZFdvcmRzID0gbmV3IFNldChzYXZlLnVubG9ja2VkV29yZHMpO1xuICAgIHRoaXMubGV4Q291bnQudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy51bmxvY2tlZFdvcmRzLnNpemUpO1xuICAgIGlmIChzYXZlLnR1dG9yaWFsQ29tcGxldGVkICYmIHNhdmUuaGlnaGVzdFNoaWZ0ID4gMSkge1xuICAgICAgdGhpcy5idG5TdGFydFNraXBUdXQudGV4dENvbnRlbnQgPSBgQ29udGludWUgKFNoaWZ0ICR7c2F2ZS5oaWdoZXN0U2hpZnR9KWA7XG4gICAgICB0aGlzLmJ0blN0YXJ0U2tpcFR1dC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5TdGFydFNraXBUdXQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgdW5sb2NrV29yZCh3b3JkSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrZWRXb3Jkcy5hZGQod29yZElkKTtcbiAgICB0aGlzLmxleENvdW50LnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMudW5sb2NrZWRXb3Jkcy5zaXplKTtcbiAgfVxuXG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQXVkaW86IE9mZicgOiAnQXVkaW86IE9uJztcbiAgfVxuXG4gIGlzTW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmd1aWRlT3BlbiB8fCB0aGlzLmxleGljb25PcGVuO1xuICB9XG5cbiAgc2hvd1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMub3V0YWdlQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudHV0b3JpYWxTdHJpcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGhpZGVUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHVwZGF0ZUh1ZChzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFNoaWZ0LnRleHRDb250ZW50ID1cbiAgICAgIHN0YXRlLnNjcmVlbiA9PT0gJ3R1dG9yaWFsJ1xuICAgICAgICA/ICdUdXRvcmlhbCdcbiAgICAgICAgOiBgJHtzdGF0ZS5zaGlmdH0vNSAoJHtzdGF0ZS5zaGlmdFByb2dyZXNzfS8ke3N0YXRlLnNoaWZ0VGFyZ2V0fSlgO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuc2NvcmUpO1xuICAgIHRoaXMuaHVkQWNjLnRleHRDb250ZW50ID0gYCR7c3RhdGUuYWNjdXJhY3l9JWA7XG4gICAgdGhpcy5odWRTdHJlYWsudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuc3RyZWFrKTtcbiAgICB0aGlzLmh1ZExpdmVzLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLmxpdmVzKTtcblxuICAgIGlmIChzdGF0ZS5wb3dlck91dGFnZSAmJiBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5vdXRhZ2VCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMub3V0YWdlQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHNob3dUdXRvcmlhbEJhbm5lcihiYWRnZTogc3RyaW5nLCBodG1sVGV4dDogc3RyaW5nLCBzaG93TmV4dEJ0bjogYm9vbGVhbiwgbmV4dExhYmVsID0gJ0dvdCBJdCcpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsVGV4dC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJ0dXQtYmFkZ2VcIj4ke2JhZGdlfTwvc3Bhbj4ke2h0bWxUZXh0fWA7XG4gICAgY29uc3Qgc2tpcEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LXNraXAnKTtcbiAgICBpZiAoc2hvd05leHRCdG4pIHtcbiAgICAgIHRoaXMuYnRuVHV0TmV4dC50ZXh0Q29udGVudCA9IG5leHRMYWJlbDtcbiAgICAgIHRoaXMuYnRuVHV0TmV4dC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHNraXBCdG4/LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJ0blR1dE5leHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBza2lwQnRuPy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG4gICAgdGhpcy50dXRvcmlhbFN0cmlwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgaGlkZVR1dG9yaWFsQmFubmVyKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxTdHJpcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dGZWVkYmFjayhtZXNzYWdlOiBzdHJpbmcsIGtpbmQ6ICdjb3JyZWN0JyB8ICd3cm9uZycgfCAnaW5mbycpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrVG9hc3QudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC5jbGFzc05hbWUgPSBgZmVlZGJhY2stdG9hc3QgJHtraW5kfWA7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGlmICh0aGlzLmZlZWRiYWNrVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5mZWVkYmFja1RpbWVyKTtcbiAgICB9XG4gICAgdGhpcy5mZWVkYmFja1RpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gbnVsbDtcbiAgICB9LCBraW5kID09PSAnd3JvbmcnID8gMzYwMCA6IDIyMDApO1xuICB9XG5cbiAgc2hvd0d1aWRlKGd1aWRlOiBHdWlkZU1vZGFsUGF5bG9hZCk6IHZvaWQge1xuICAgIHRoaXMuZ3VpZGVPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLmd1aWRlQmFkZ2UudGV4dENvbnRlbnQgPSBndWlkZS5iYWRnZTtcbiAgICB0aGlzLmd1aWRlQmFkZ2Uuc3R5bGUuYmFja2dyb3VuZCA9IGd1aWRlLmJhZGdlQ29sb3I7XG4gICAgdGhpcy5ndWlkZVRpdGxlLnRleHRDb250ZW50ID0gZ3VpZGUudGl0bGU7XG4gICAgdGhpcy5ndWlkZUJvZHkudGV4dENvbnRlbnQgPSBndWlkZS5ib2R5O1xuICAgIHRoaXMuZ3VpZGVFeGFtcGxlR2x5cGgudGV4dENvbnRlbnQgPSBndWlkZS5leGFtcGxlR2x5cGg7XG4gICAgdGhpcy5ndWlkZUV4YW1wbGVOb3RlLnRleHRDb250ZW50ID0gZ3VpZGUuZXhhbXBsZU5vdGU7XG4gICAgdGhpcy5ndWlkZVRpcC50ZXh0Q29udGVudCA9IGd1aWRlLnRpcDtcbiAgICB0aGlzLmd1aWRlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBjbG9zZUd1aWRlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5ndWlkZU9wZW4pIHJldHVybjtcbiAgICB0aGlzLmd1aWRlT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuZ3VpZGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVtaXQoJ2d1aWRlRGlzbWlzc2VkJyk7XG4gIH1cblxuICBvcGVuTGV4aWNvbigpOiB2b2lkIHtcbiAgICB0aGlzLmxleGljb25PcGVuID0gdHJ1ZTtcbiAgICB0aGlzLnJlbmRlckxleGljb24oKTtcbiAgICB0aGlzLmxleGljb25Nb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVtaXQoJ2xleGljb25Ub2dnbGVkJywgdHJ1ZSk7XG4gIH1cblxuICBjbG9zZUxleGljb24oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxleGljb25PcGVuKSByZXR1cm47XG4gICAgdGhpcy5sZXhpY29uT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMubGV4aWNvbk1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZW1pdCgnbGV4aWNvblRvZ2dsZWQnLCBmYWxzZSk7XG4gIH1cblxuICB0b2dnbGVMZXhpY29uKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmxleGljb25PcGVuKSB7XG4gICAgICB0aGlzLmNsb3NlTGV4aWNvbigpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm9wZW5MZXhpY29uKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJMZXhpY29uKCk6IHZvaWQge1xuICAgIHRoaXMudGFiRmFtaWxpZXMuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5sZXhpY29uVGFiID09PSAnZmFtaWxpZXMnKTtcbiAgICB0aGlzLnRhYkFyY2hpdmUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5sZXhpY29uVGFiID09PSAnYXJjaGl2ZScpO1xuICAgIHRoaXMubGV4aWNvbkNvbnRlbnQuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBpZiAodGhpcy5sZXhpY29uVGFiID09PSAnZmFtaWxpZXMnKSB7XG4gICAgICBmb3IgKGNvbnN0IGlkIG9mIEZBTUlMWV9PUkRFUikge1xuICAgICAgICBjb25zdCBmYW0gPSBTQ1JJUFRfRkFNSUxJRVNbaWRdO1xuICAgICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ2xleC1jYXJkJztcbiAgICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxleC1jYXJkLXRvcFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsZXgtZ2x5cGhcIj4ke2ZhbS5lbWJsZW19ICR7ZmFtLm5hbWV9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsZXgtdGFnXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7ZmFtLmNvbG9ySGV4fTtcIj5LZXkgJHtmYW0ua2V5TnVtYmVyfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibGV4LW1ldGFcIj48c3Ryb25nPiR7ZmFtLnRhZ2xpbmV9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxleC1tZXRhXCI+JHtmYW0ucGxhaW5EZWZpbml0aW9ufTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZXgtbWV0YVwiIHN0eWxlPVwibWFyZ2luLXRvcDo0cHg7Y29sb3I6IzFlMjMzMDtcIj48c3Ryb25nPkV4YW1wbGU6PC9zdHJvbmc+ICR7ZmFtLmFuYXRvbXlFeGFtcGxlfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZXgtbWV0YVwiIHN0eWxlPVwiZm9udC1zdHlsZTppdGFsaWM7XCI+T3V0YWdlIEN1ZTogJHtmYW0uYWNvdXN0aWNEZXNjcmlwdGlvbn08L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgICAgdGhpcy5sZXhpY29uQ29udGVudC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgZm9yIChjb25zdCB3b3JkIG9mIFdPUkRfRU5UUklFUykge1xuICAgICAgICBjb25zdCB1bmxvY2tlZCA9IHRoaXMudW5sb2NrZWRXb3Jkcy5oYXMod29yZC5pZCk7XG4gICAgICAgIGNvbnN0IGZhbSA9IFNDUklQVF9GQU1JTElFU1t3b3JkLmZhbWlseV07XG4gICAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgY2FyZC5jbGFzc05hbWUgPSB1bmxvY2tlZCA/ICdsZXgtY2FyZCcgOiAnbGV4LWNhcmQgbG9ja2VkJztcbiAgICAgICAgaWYgKHVubG9ja2VkKSB7XG4gICAgICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGV4LWNhcmQtdG9wXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGV4LWdseXBoXCI+JHt3b3JkLnNjcmlwdFRleHR9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImxleC10YWdcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtmYW0uY29sb3JIZXh9O1wiPiR7ZmFtLnNob3J0TmFtZX08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZXgtbWV0YVwiPjxzdHJvbmc+JHt3b3JkLnByb251bmNpYXRpb259PC9zdHJvbmc+IFx1MjAxNCAke3dvcmQubWVhbmluZ308L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZXgtbWV0YVwiPiR7d29yZC5sYW5ndWFnZX0gXHUwMEI3ICR7d29yZC5zdHJ1Y3R1cmVIaW50fTwvZGl2PlxuICAgICAgICAgIGA7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGV4LWNhcmQtdG9wXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGV4LWdseXBoXCI+Pz8/PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImxleC10YWdcIiBzdHlsZT1cImJhY2tncm91bmQ6IzdhNmY1ZDtcIj5Mb2NrZWQ8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZXgtbWV0YVwiPkRlY29kZSB0aGlzICR7d29yZC5jYXRlZ29yeX0gaW4gU2hpZnQgJHt3b3JkLm1pblNoaWZ0fSsgdG8gYWRkIGl0IHRvIHlvdXIgYXJjaGl2ZS48L2Rpdj5cbiAgICAgICAgICBgO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMubGV4aWNvbkNvbnRlbnQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgc2hvd1N1bW1hcnkob3B0czoge1xuICAgIHdvbjogYm9vbGVhbjtcbiAgICBzaGlmdDogbnVtYmVyO1xuICAgIGhhc05leHRTaGlmdDogYm9vbGVhbjtcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIGFjY3VyYWN5OiBudW1iZXI7XG4gICAgYmVzdFN0cmVhazogbnVtYmVyO1xuICAgIHNoaWZ0VGl0bGU6IHN0cmluZztcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMuc3VtbWFyeUtpY2tlci50ZXh0Q29udGVudCA9IG9wdHMud29uID8gYFNoaWZ0ICR7b3B0cy5zaGlmdH0gQ29tcGxldGVgIDogJ0FyY2hpdmUgSmFtbWVkJztcbiAgICB0aGlzLnN1bW1hcnlUaXRsZS50ZXh0Q29udGVudCA9IG9wdHMud29uXG4gICAgICA/IG9wdHMuaGFzTmV4dFNoaWZ0XG4gICAgICAgID8gb3B0cy5zaGlmdFRpdGxlXG4gICAgICAgIDogJ0dyYW5kIEF0bGFzIE1hc3RlcmVkISdcbiAgICAgIDogJ091dCBvZiBBcmNoaXZhbCBTZWFscyc7XG4gICAgdGhpcy5zdW1tYXJ5RGVzYy50ZXh0Q29udGVudCA9IG9wdHMud29uXG4gICAgICA/IG9wdHMuaGFzTmV4dFNoaWZ0XG4gICAgICAgID8gJ1NwbGVuZGlkIGN1cmF0b3JpYWwgc29ydGluZyEgUmVhZHkgdG8gdW5sb2NrIHRoZSBuZXh0IHdyaXRpbmcgc3lzdGVtPydcbiAgICAgICAgOiAnWW91IGhhdmUgbWFzdGVyZWQgYWxsIDUgZ2xvYmFsIHdyaXRpbmcgc3lzdGVtc1x1MjAxNExvZ29ncmFtcywgU3lsbGFiYXJpZXMsIEFiamFkcywgQWJ1Z2lkYXMsIGFuZCBBbHBoYWJldHMhJ1xuICAgICAgOiAnVG9vIG1hbnkgc2Nyb2xscyBzbGlwcGVkIHBhc3Qgb3IgbWlzcm91dGVkLiBSZXZpZXcgdGhlIExleGljb24gYW5kIHRyeSB0aGlzIHNoaWZ0IGFnYWluISc7XG5cbiAgICB0aGlzLnN1bVNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKG9wdHMuc2NvcmUpO1xuICAgIHRoaXMuc3VtQWNjLnRleHRDb250ZW50ID0gYCR7b3B0cy5hY2N1cmFjeX0lYDtcbiAgICB0aGlzLnN1bVN0cmVhay50ZXh0Q29udGVudCA9IFN0cmluZyhvcHRzLmJlc3RTdHJlYWspO1xuXG4gICAgaWYgKG9wdHMud29uICYmIG9wdHMuaGFzTmV4dFNoaWZ0KSB7XG4gICAgICB0aGlzLmJ0blN1bW1hcnlOZXh0LnRleHRDb250ZW50ID0gYFN0YXJ0IFNoaWZ0ICR7b3B0cy5zaGlmdCArIDF9YDtcbiAgICAgIHRoaXMuYnRuU3VtbWFyeU5leHQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIGlmIChvcHRzLndvbiAmJiAhb3B0cy5oYXNOZXh0U2hpZnQpIHtcbiAgICAgIHRoaXMuYnRuU3VtbWFyeU5leHQudGV4dENvbnRlbnQgPSAnUGxheSBBZ2FpbiAoU2hpZnQgMSknO1xuICAgICAgdGhpcy5idG5TdW1tYXJ5TmV4dC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5TdW1tYXJ5TmV4dC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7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VixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLElBQ1o7QUFBQTtBQUFBLElBR0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxJQUNaO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLElBQ1o7QUFBQTtBQUFBLElBR0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsSUFDWjtBQUFBO0FBQUEsSUFHQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2YsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsTUFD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LFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxXQUFXO0FBQUEsUUFDVCxVQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsT0FBTyxDQUFDLFVBQVU7QUFBQSxJQUNwQixDQUFDO0FBR0QsU0FBSyxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3ZELFFBQUUsZUFBZTtBQUFBLElBQ25CLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sV0FBVyxZQUFZO0FBQUEsTUFDaEM7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIscUJBQVcsZUFBZSxFQUFFO0FBQUEsUUFDOUI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sbUJBQVcsZUFBZSxJQUFJO0FBQUEsTUFDaEM7QUFBQSxNQUNBLFNBQVM7QUFDUCxtQkFBVyxlQUFlLEtBQUs7QUFBQSxNQUNqQztBQUFBLE1BQ0EsWUFBWSxXQUFtQjtBQUM3QixlQUFPLFdBQVcsdUJBQXVCLFNBQVM7QUFBQSxNQUNwRDtBQUFBLE1BQ0EsVUFBVSxlQUFlLE9BQU87QUFDOUIsbUJBQVcsVUFBVSxZQUFZO0FBQUEsTUFDbkM7QUFBQSxNQUNBLGVBQWU7QUFDYixnQkFBUSxXQUFXO0FBQ25CLGdCQUFRLGFBQWE7QUFBQSxNQUN2QjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxFQUFFLE1BQU0sQ0FBQyxRQUFRO0FBQ3BCLFlBQVEsTUFBTSx5Q0FBeUMsR0FBRztBQUFBLEVBQzVELENBQUM7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIl0KfQo=
