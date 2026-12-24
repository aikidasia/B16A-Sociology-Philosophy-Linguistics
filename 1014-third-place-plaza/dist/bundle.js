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

  // ../tmp/pf-build-phaser-shim-Htno6D/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Htno6D/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_plaza.mp3",
    hover: "assets/audio/hover.wav",
    click: "assets/audio/click.wav",
    place: "assets/audio/place.wav",
    milestone: "assets/audio/milestone.wav",
    tutorial_done: "assets/audio/tutorial_done.wav",
    protest: "assets/audio/protest.wav",
    income: "assets/audio/income.wav"
  };
  var PlazaAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "third_place_plaza_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      try {
        await this.manager.load(TRACKS);
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      void this.manager.unlock().then(async () => {
        if (!this.loaded) {
          await this.preload();
        }
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
        }
      });
    }
    playSfx(key, rate = 1) {
      const jitter = key === "hover" ? 0.06 : key === "place" ? 0.04 : 0;
      const minGapMs = key === "hover" ? 75 : 40;
      this.manager.playSfx(key, { rate, jitter, minGapMs });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data.ts
  var GRID_SIZE = 8;
  var THIRD_PLACE_ORDER = [
    "library",
    "park",
    "transit_stop",
    "community_center",
    "night_market"
  ];
  var BUILDING_DEFS = {
    home: {
      id: "home",
      name: "Neighborhood Home",
      shortName: "Home",
      placeCategory: "First Place",
      cost: 0,
      baseTrust: 0,
      baseSafety: 0,
      baseHappiness: 0,
      incomeBonus: 5,
      spriteKey: "building_home",
      spritePath: "assets/sprites/home.png",
      baseWidthPx: 289,
      summary: 'A private family residence ("First Place"). Residents need welcoming public spaces nearby to meet neighbors.',
      proximityRule: "Grants bonus Civic Trust when next to Libraries, Parks, or Community Centers.",
      realWorldNote: 'Sociologist Ray Oldenburg called home our "First Place"\u2014essential for rest, but not enough on its own for community connection.'
    },
    office: {
      id: "office",
      name: "Neighborhood Office",
      shortName: "Office",
      placeCategory: "Second Place",
      cost: 0,
      baseTrust: 0,
      baseSafety: 0,
      baseHappiness: 0,
      incomeBonus: 8,
      spriteKey: "building_office",
      spritePath: "assets/sprites/office.png",
      baseWidthPx: 310,
      summary: 'A local workplace ("Second Place"). Without nearby plazas or transit, streets empty out after 5 PM.',
      proximityRule: "Grants bonus Foot-Traffic Safety when next to Transit Stops, Parks, or Night Markets.",
      realWorldNote: 'Workplaces are our "Second Place." Mixing them with welcoming Third Places keeps sidewalks lively all day and evening.'
    },
    library: {
      id: "library",
      name: "Public Library",
      shortName: "Library",
      placeCategory: "Third Place",
      cost: 120,
      baseTrust: 12,
      baseSafety: 7,
      baseHappiness: 9,
      incomeBonus: 6,
      spriteKey: "building_library",
      spritePath: "assets/sprites/library.png",
      baseWidthPx: 320,
      summary: "Free books, Wi-Fi, and quiet study tables where everyone is welcome without paying a dime.",
      proximityRule: "+6 Civic Trust & +4 Safety for each adjacent Home or Office.",
      realWorldNote: 'Public libraries are called "palaces for the people"\u2014they welcome kids, students, parents, and seniors as equals.'
    },
    park: {
      id: "park",
      name: "Shaded Park",
      shortName: "Park",
      placeCategory: "Third Place",
      cost: 90,
      baseTrust: 8,
      baseSafety: 8,
      baseHappiness: 13,
      incomeBonus: 4,
      spriteKey: "building_park",
      spritePath: "assets/sprites/park.png",
      baseWidthPx: 318,
      summary: "Cool shade trees, benches, and flowerbeds that invite casual chats and lower neighborhood stress.",
      proximityRule: "+5 Happiness & +4 Safety for each adjacent Home, Office, or Road.",
      realWorldNote: 'Even a small "pocket park" cools city streets, boosts mental health, and gives neighbors a natural place to say hello.'
    },
    transit_stop: {
      id: "transit_stop",
      name: "Transit Stop",
      shortName: "Transit",
      placeCategory: "Third Place",
      cost: 110,
      baseTrust: 7,
      baseSafety: 15,
      baseHappiness: 8,
      incomeBonus: 8,
      spriteKey: "building_transit_stop",
      spritePath: "assets/sprites/transit_stop.png",
      baseWidthPx: 320,
      summary: "A sheltered bus & bike pavilion that brings steady foot traffic and makes streets walkable for all ages.",
      proximityRule: "+6 Safety & +4 Trust when next to Roads, Offices, or Homes.",
      realWorldNote: 'Urban planner Jane Jacobs called steady sidewalk walkers "eyes on the street"\u2014active transit stops make blocks feel safer.'
    },
    community_center: {
      id: "community_center",
      name: "Community Center",
      shortName: "Comm. Center",
      placeCategory: "Third Place",
      cost: 160,
      baseTrust: 16,
      baseSafety: 9,
      baseHappiness: 15,
      incomeBonus: 10,
      spriteKey: "building_community_center",
      spritePath: "assets/sprites/community_center.png",
      baseWidthPx: 320,
      summary: "After-school art, town halls, and neighborhood potlucks that build lasting civic trust.",
      proximityRule: "+7 Trust & +6 Happiness for each adjacent Home or other Third Place.",
      realWorldNote: 'Shared community centers build "social capital"\u2014the trust and teamwork neighbors rely on during both celebrations and emergencies.'
    },
    night_market: {
      id: "night_market",
      name: "Night Market & Cafe",
      shortName: "Night Market",
      placeCategory: "Third Place",
      cost: 140,
      baseTrust: 11,
      baseSafety: 13,
      baseHappiness: 13,
      incomeBonus: 22,
      spriteKey: "building_night_market",
      spritePath: "assets/sprites/night_market.png",
      baseWidthPx: 318,
      summary: "String-lit food stalls and patio tables that keep plazas warm, lively, and economically vibrant after sunset.",
      proximityRule: "+6 Safety & +5 Trust for each adjacent Office or Third Place, plus +$22 block income!",
      realWorldNote: "Evening markets and sidewalk cafes support local small businesses while lighting up plazas so families feel safe walking at night."
    }
  };
  var CONCEPT_CARDS = {
    intro_places: {
      id: "intro_places",
      tag: "Welcome \u2022 Urban Sociology 101",
      title: "First, Second & Third Places",
      body: "Right now, this neighborhood only has First Places (private Homes) and Second Places (Work/Offices). Without shared public spaces, neighbors stay strangers and streets feel gray.",
      tip: "Your first mission: place 1 Public Library and 1 Shaded Park on empty lots near Homes or Offices to spark Civic Trust!",
      buttonLabel: "Start Building"
    },
    tutorial_complete: {
      id: "tutorial_complete",
      tag: "Tutorial Complete!",
      title: "The Block Is Coming Alive!",
      body: "Awesome work! Your Library and Shaded Park already brought warm color and walkers back to the sidewalks. You have now unlocked the full toolkit: Transit Stops, Community Centers, and Night Markets!",
      tip: "Neighborhood Goal: Reach 80% Civic Trust and 80% Foot-Traffic Safety to earn the Thriving Community Charter. Watch Happiness\u2014if it drops below 35%, residents may protest!",
      buttonLabel: "Keep Revitalizing"
    },
    proximity_bonus: {
      id: "proximity_bonus",
      tag: "Concept \u2022 Mixed-Use Proximity",
      title: "Walkable Neighbors Multiply Trust!",
      body: "When a Third Place sits right next to Homes or Offices, people can walk there in minutes instead of driving across town. That easy access creates a Proximity Bonus!",
      tip: 'Real-World Link: City planners call this "mixed-use design"\u2014putting parks, libraries, and cafes within a short walk of daily life.',
      buttonLabel: "Nice!"
    },
    transit_stop: {
      id: "transit_stop",
      tag: "New Third Place \u2022 Walkability",
      title: 'Transit Stop & "Eyes on the Street"',
      body: "A sheltered Transit Stop with bike racks and benches invites people of all ages to walk the block. Busy sidewalks naturally deter crime and boost Foot-Traffic Safety.",
      tip: "Placement Tip: Place Transit Stops next to Roads, Offices, or Homes for the biggest Safety boost!",
      buttonLabel: "Got It"
    },
    community_center: {
      id: "community_center",
      tag: "New Third Place \u2022 Social Capital",
      title: "Community Center & Civic Belonging",
      body: 'Community Centers host youth clubs, workshops, and town meetings. They build "social capital"\u2014the everyday trust that helps a neighborhood solve problems together.',
      tip: "Placement Tip: Cluster a Community Center near Homes or other Third Places to create a thriving civic hub!",
      buttonLabel: "Got It"
    },
    night_market: {
      id: "night_market",
      tag: "New Third Place \u2022 Evening Vitality",
      title: "Night Market & Local Economy",
      body: "Warm string lights, affordable food stalls, and outdoor seating keep plazas lively after offices close\u2014raising both Safety and periodic Community Funding (+$22)!",
      tip: "Placement Tip: Put Night Markets near Offices or Parks to turn quiet evening blocks into bustling plazas.",
      buttonLabel: "Got It"
    },
    protest_triggered: {
      id: "protest_triggered",
      tag: "Neighborhood Alert \u2022 Civic Voice",
      isAlert: true,
      title: "Resident Protest on the Avenue!",
      body: "Neighborhood Happiness dropped below 35%! Frustrated residents are gathering on the street with signs, slowing pedestrian traffic and reducing community income until their needs are heard.",
      tip: "How to Resolve: Listen to the community! Place a Shaded Park, Public Library, or Community Center to raise Happiness above 45% and peacefully resolve the protest.",
      buttonLabel: "Address Concerns"
    },
    protest_resolved: {
      id: "protest_resolved",
      tag: "Civic Breakthrough!",
      title: "Residents Heard \u2014 Protest Resolved!",
      body: "By investing in welcoming public spaces, you showed residents their voices matter. The roadblock has cleared, walkers are smiling, and Civic Trust jumped +5%!",
      tip: "Real-World Link: In healthy democracies, civic feedback helps cities discover where parks, transit, and libraries are needed most.",
      buttonLabel: "Celebrate!"
    },
    charter_won: {
      id: "charter_won",
      tag: "Milestone Achieved!",
      title: "Thriving Community Charter Earned!",
      body: "Congratulations, Urban Sociologist! Your neighborhood reached 80% Civic Trust and 80% Foot-Traffic Safety. Warm sunlit plazas, lively sidewalks, and welcoming Third Places have transformed the block.",
      tip: "You can keep designing your dream neighborhood in Sandbox Mode, or start a fresh block anytime!",
      buttonLabel: "Keep Designing"
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "First Place (Home)",
      definition: "Your private living space where you rest with family or roommates."
    },
    {
      term: "Second Place (Work / School)",
      definition: "Offices and workplaces where people spend productive hours."
    },
    {
      term: "Third Place (Community Spaces)",
      definition: "Welcoming, low-cost public hangouts\u2014like libraries, parks, cafes, and plazas\u2014where neighbors meet as equals."
    },
    {
      term: "Civic Trust",
      definition: "How much neighbors feel they can rely on each other and their community. Low trust makes streets feel gray and isolated."
    },
    {
      term: 'Foot-Traffic Safety ("Eyes on the Street")',
      definition: "When sidewalks are busy with walkers, commuters, and shoppers, streets naturally feel safer and friendlier."
    },
    {
      term: "Mixed-Use Proximity",
      definition: "Placing Third Places right next to Homes and Offices so everyone can walk there easily\u2014earning bonus Trust & Safety!"
    }
  ];
  var STARTER_GRID_MAP = [
    "..H.R..O",
    ".H..R.O.",
    "....R...",
    "RRRRRRRR",
    "...R....",
    ".H.R..O.",
    "..HR....",
    "...R...."
  ];

  // src/simulation.ts
  var INCOME_INTERVAL_SEC = 8;
  var NeighborhoodSimulation = class extends eventemitter3_default {
    grid = [];
    state;
    incomeTimer = 0;
    timeSinceLastBuild = 0;
    paused = false;
    constructor() {
      super();
      this.state = this.createInitialState();
      this.buildStarterGrid();
    }
    createInitialState() {
      return {
        screen: "title",
        budget: 550,
        civicTrust: 32,
        footTrafficSafety: 30,
        happiness: 42,
        score: 0,
        incomeRate: 45,
        incomeProgress: 0,
        tutorialStep: "intro",
        selectedTool: "library",
        protest: {
          active: false,
          gx: 3,
          gy: 3,
          elapsed: 0,
          cooldown: 0,
          count: 0
        },
        charterWon: false,
        thirdPlaceCount: 0,
        seenConcepts: [],
        elapsedSeconds: 0
      };
    }
    reset(startPlaying = false) {
      this.state = this.createInitialState();
      this.incomeTimer = 0;
      this.timeSinceLastBuild = 0;
      this.paused = false;
      this.buildStarterGrid();
      this.recomputeIncomeRate();
      if (startPlaying) {
        this.startGame();
      } else {
        this.emit("reset");
        this.emitState();
      }
    }
    buildStarterGrid() {
      this.grid = [];
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        const row = [];
        const rowStr = STARTER_GRID_MAP[gy] ?? "........";
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const ch = rowStr[gx] ?? ".";
          if (ch === "R") {
            row.push({ gx, gy, kind: "road", building: null, starter: true, placedAt: 0 });
          } else if (ch === "H") {
            row.push({ gx, gy, kind: "building", building: "home", starter: true, placedAt: 0 });
          } else if (ch === "O") {
            row.push({ gx, gy, kind: "building", building: "office", starter: true, placedAt: 0 });
          } else {
            row.push({ gx, gy, kind: "empty", building: null, starter: false, placedAt: 0 });
          }
        }
        this.grid.push(row);
      }
      this.recomputeIncomeRate();
    }
    startGame() {
      if (this.state.screen === "playing") return;
      this.state.screen = "playing";
      this.state.tutorialStep = "place_library";
      this.state.selectedTool = "library";
      this.emit("reset");
      this.emitState();
    }
    onModalDismissed(conceptId) {
      if (conceptId === "intro_places" && this.state.tutorialStep === "intro") {
        this.state.tutorialStep = "place_library";
        this.state.selectedTool = "library";
        this.emitState();
      }
    }
    setPaused(p) {
      this.paused = p;
    }
    isPaused() {
      return this.paused;
    }
    isToolUnlocked(tool) {
      const step = this.state.tutorialStep;
      if (step === "done") return true;
      if (step === "intro" || step === "place_library") {
        return tool === "library";
      }
      if (step === "place_park") {
        return tool === "park";
      }
      return true;
    }
    selectTool(tool) {
      if (!this.isToolUnlocked(tool)) return false;
      this.state.selectedTool = tool;
      this.emitState();
      if (this.state.tutorialStep === "done" && (tool === "transit_stop" || tool === "community_center" || tool === "night_market")) {
        this.showConceptOnce(tool);
      }
      return true;
    }
    getTile(gx, gy) {
      if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return null;
      return this.grid[gy][gx];
    }
    getNeighbors(gx, gy) {
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ];
      const out = [];
      for (const [dx, dy] of dirs) {
        const t = this.getTile(gx + dx, gy + dy);
        if (t) out.push(t);
      }
      return out;
    }
    evaluatePlacement(gx, gy, type) {
      const def = BUILDING_DEFS[type];
      let trustDelta = def.baseTrust;
      let safetyDelta = def.baseSafety;
      let happinessDelta = def.baseHappiness;
      const synergyTiles = [];
      const neighbors = this.getNeighbors(gx, gy);
      for (const n of neighbors) {
        if (type === "library") {
          if (n.building === "home" || n.building === "office") {
            trustDelta += 6;
            safetyDelta += 4;
            synergyTiles.push({ gx: n.gx, gy: n.gy, reason: "Walkable Access" });
          }
        } else if (type === "park") {
          if (n.building === "home" || n.building === "office") {
            happinessDelta += 5;
            safetyDelta += 4;
            synergyTiles.push({ gx: n.gx, gy: n.gy, reason: "Shaded Relief" });
          } else if (n.kind === "road") {
            safetyDelta += 3;
            happinessDelta += 2;
            synergyTiles.push({ gx: n.gx, gy: n.gy, reason: "Green Street" });
          }
        } else if (type === "transit_stop") {
          if (n.kind === "road") {
            safetyDelta += 6;
            trustDelta += 3;
            synergyTiles.push({ gx: n.gx, gy: n.gy, reason: "Direct Route" });
          } else if (n.building === "home" || n.building === "office") {
            safetyDelta += 5;
            trustDelta += 4;
            synergyTiles.push({ gx: n.gx, gy: n.gy, reason: "Commuter Link" });
          }
        } else if (type === "community_center") {
          if (n.building === "home" || this.isThirdPlace(n.building)) {
            trustDelta += 7;
            happinessDelta += 6;
            synergyTiles.push({ gx: n.gx, gy: n.gy, reason: "Civic Hub" });
          }
        } else if (type === "night_market") {
          if (n.building === "office" || this.isThirdPlace(n.building)) {
            safetyDelta += 6;
            trustDelta += 5;
            synergyTiles.push({ gx: n.gx, gy: n.gy, reason: "Evening Plaza" });
          }
        }
      }
      return { trustDelta, safetyDelta, happinessDelta, synergyTiles };
    }
    isThirdPlace(b) {
      return b !== null && THIRD_PLACE_ORDER.includes(b);
    }
    getRecommendedTutorialTiles(type) {
      const spots = [];
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const t = this.grid[gy][gx];
          if (t.kind !== "empty") continue;
          const evalRes = this.evaluatePlacement(gx, gy, type);
          if (evalRes.synergyTiles.length > 0) {
            spots.push({ gx, gy, score: evalRes.synergyTiles.length });
          }
        }
      }
      spots.sort((a, b) => b.score - a.score);
      return spots.slice(0, 4).map((s) => ({ gx: s.gx, gy: s.gy }));
    }
    canPlace(gx, gy, type) {
      if (!this.isToolUnlocked(type)) {
        return { ok: false, reason: "Complete the tutorial step first." };
      }
      const tile = this.getTile(gx, gy);
      if (!tile) return { ok: false, reason: "Out of bounds." };
      if (tile.kind !== "empty") {
        return { ok: false, reason: tile.kind === "road" ? "Cannot build on roads." : "Lot is already occupied." };
      }
      const def = BUILDING_DEFS[type];
      if (this.state.budget < def.cost) {
        return { ok: false, reason: `Need $${def.cost} (wait for block income).` };
      }
      return { ok: true };
    }
    placeBuilding(gx, gy, type) {
      const check = this.canPlace(gx, gy, type);
      if (!check.ok) return false;
      const tile = this.grid[gy][gx];
      const def = BUILDING_DEFS[type];
      const proximity = this.evaluatePlacement(gx, gy, type);
      tile.kind = "building";
      tile.building = type;
      tile.starter = false;
      tile.placedAt = this.state.elapsedSeconds;
      this.state.budget -= def.cost;
      this.state.civicTrust = this.clamp(this.state.civicTrust + proximity.trustDelta, 0, 100);
      this.state.footTrafficSafety = this.clamp(
        this.state.footTrafficSafety + proximity.safetyDelta,
        0,
        100
      );
      this.state.happiness = this.clamp(this.state.happiness + proximity.happinessDelta, 0, 100);
      this.state.thirdPlaceCount += 1;
      this.timeSinceLastBuild = 0;
      this.recomputeIncomeRate();
      this.recomputeScore();
      const eventPayload = { gx, gy, type, cost: def.cost, proximity };
      this.emit("placed", eventPayload);
      if (this.state.tutorialStep === "place_library" && type === "library") {
        this.state.tutorialStep = "place_park";
        this.state.selectedTool = "park";
      } else if (this.state.tutorialStep === "place_park" && type === "park") {
        this.state.tutorialStep = "done";
        this.emit("tutorial_done");
        this.showConceptOnce("tutorial_complete");
      } else if (this.state.tutorialStep === "done" && proximity.synergyTiles.length > 0) {
        this.showConceptOnce("proximity_bonus");
      }
      if (this.state.protest.active && this.state.happiness >= 45) {
        this.resolveProtest();
      }
      this.checkCharterMilestone();
      this.emitState();
      return true;
    }
    demolishTile(gx, gy) {
      if (this.state.tutorialStep !== "done") return false;
      const tile = this.getTile(gx, gy);
      if (!tile || tile.kind !== "building" || tile.starter || !tile.building) return false;
      const def = BUILDING_DEFS[tile.building];
      const refund = Math.round(def.cost * 0.5);
      tile.kind = "empty";
      tile.building = null;
      this.state.budget += refund;
      this.state.thirdPlaceCount = Math.max(0, this.state.thirdPlaceCount - 1);
      this.state.civicTrust = this.clamp(this.state.civicTrust - Math.round(def.baseTrust * 0.7), 5, 100);
      this.state.footTrafficSafety = this.clamp(
        this.state.footTrafficSafety - Math.round(def.baseSafety * 0.7),
        5,
        100
      );
      this.state.happiness = this.clamp(
        this.state.happiness - Math.round(def.baseHappiness * 0.9),
        10,
        100
      );
      this.recomputeIncomeRate();
      this.recomputeScore();
      const payload = { gx, gy, refund };
      this.emit("demolished", payload);
      if (this.state.happiness < 35 && !this.state.protest.active) {
        this.triggerProtest();
      }
      this.emitState();
      return true;
    }
    step(dt) {
      if (this.state.screen !== "playing" || this.paused) return;
      const clampedDt = Math.min(Math.max(dt, 0), 0.25);
      this.state.elapsedSeconds += clampedDt;
      if (this.state.tutorialStep !== "done") {
        return;
      }
      this.timeSinceLastBuild += clampedDt;
      this.incomeTimer += clampedDt;
      this.state.incomeProgress = Math.min(1, this.incomeTimer / INCOME_INTERVAL_SEC);
      if (this.state.protest.cooldown > 0) {
        this.state.protest.cooldown = Math.max(0, this.state.protest.cooldown - clampedDt);
      }
      if (this.state.protest.active) {
        this.state.protest.elapsed += clampedDt;
      }
      if (this.state.thirdPlaceCount < 4 && this.timeSinceLastBuild > 10 && !this.state.protest.active) {
        const driftRate = 1.45;
        this.state.happiness = this.clamp(this.state.happiness - driftRate * clampedDt, 20, 100);
        this.state.civicTrust = this.clamp(this.state.civicTrust - 0.35 * clampedDt, 12, 100);
        if (this.state.happiness < 35 && this.state.protest.cooldown <= 0) {
          this.triggerProtest();
        }
      }
      if (this.incomeTimer >= INCOME_INTERVAL_SEC) {
        this.incomeTimer -= INCOME_INTERVAL_SEC;
        this.state.incomeProgress = 0;
        const earned = this.state.incomeRate;
        this.state.budget += earned;
        this.emit("income", { amount: earned });
        this.recomputeScore();
      }
      this.emitState();
    }
    triggerProtest() {
      if (this.state.protest.active) return;
      const roadCandidates = [
        { gx: 4, gy: 3 },
        { gx: 3, gy: 3 },
        { gx: 2, gy: 3 },
        { gx: 4, gy: 2 }
      ];
      let chosen = roadCandidates[0];
      for (const c of roadCandidates) {
        const t = this.getTile(c.gx, c.gy);
        if (t && t.kind === "road") {
          chosen = c;
          break;
        }
      }
      this.state.protest.active = true;
      this.state.protest.gx = chosen.gx;
      this.state.protest.gy = chosen.gy;
      this.state.protest.elapsed = 0;
      this.state.protest.count += 1;
      if (this.state.happiness >= 35) {
        this.state.happiness = 31;
      }
      this.recomputeIncomeRate();
      this.emit("protest_start", { gx: chosen.gx, gy: chosen.gy });
      this.emit("concept", CONCEPT_CARDS.protest_triggered);
      if (!this.state.seenConcepts.includes("protest_triggered")) {
        this.state.seenConcepts.push("protest_triggered");
      }
      this.emitState();
    }
    resolveProtest() {
      if (!this.state.protest.active) return;
      const { gx, gy } = this.state.protest;
      this.state.protest.active = false;
      this.state.protest.cooldown = 35;
      this.state.civicTrust = this.clamp(this.state.civicTrust + 5, 0, 100);
      this.recomputeIncomeRate();
      this.recomputeScore();
      this.emit("protest_end", { gx, gy });
      this.emit("concept", CONCEPT_CARDS.protest_resolved);
    }
    checkCharterMilestone() {
      if (!this.state.charterWon && this.state.civicTrust >= 80 && this.state.footTrafficSafety >= 80) {
        this.state.charterWon = true;
        this.recomputeScore();
        this.emit("charter_won");
        this.showConceptOnce("charter_won");
      }
    }
    showConceptOnce(id) {
      if (this.state.seenConcepts.includes(id)) return;
      const card = CONCEPT_CARDS[id];
      if (!card) return;
      this.state.seenConcepts.push(id);
      this.emit("concept", card);
    }
    getConcept(id) {
      return CONCEPT_CARDS[id] ?? null;
    }
    recomputeIncomeRate() {
      let rate = 35;
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const b = this.grid[gy][gx].building;
          if (b) {
            rate += BUILDING_DEFS[b].incomeBonus;
          }
        }
      }
      if (this.state.protest.active) {
        rate = Math.max(20, rate - 18);
      }
      this.state.incomeRate = rate;
    }
    recomputeScore() {
      const raw = this.state.civicTrust * 12 + this.state.footTrafficSafety * 12 + this.state.happiness * 8 + this.state.thirdPlaceCount * 150 + (this.state.charterWon ? 1e3 : 0);
      this.state.score = Math.round(raw);
    }
    clamp(v, lo, hi) {
      return Math.max(lo, Math.min(hi, v));
    }
    emitState() {
      this.emit("state", this.state);
    }
    toSaveSnapshot() {
      const placed = [];
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const t = this.grid[gy][gx];
          if (!t.starter && t.building) {
            placed.push({ gx, gy, b: t.building });
          }
        }
      }
      return {
        schemaVersion: 1,
        budget: this.state.budget,
        civicTrust: Math.round(this.state.civicTrust),
        footTrafficSafety: Math.round(this.state.footTrafficSafety),
        happiness: Math.round(this.state.happiness),
        tutorialStep: this.state.tutorialStep,
        charterWon: this.state.charterWon,
        seenConcepts: this.state.seenConcepts,
        placed
      };
    }
  };

  // src/scenes/PlazaScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  function lerpChannel(a, b, t) {
    return Math.round(a + (b - a) * t);
  }
  function lerpHex(c1, c2, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const r = lerpChannel(c1 >> 16 & 255, c2 >> 16 & 255, clamped);
    const g = lerpChannel(c1 >> 8 & 255, c2 >> 8 & 255, clamped);
    const b = lerpChannel(c1 & 255, c2 & 255, clamped);
    return r << 16 | g << 8 | b;
  }
  var PlazaScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    onReadyCallback;
    // Layout geometry (recomputed on resize)
    tileW = 104;
    tileH = 52;
    originX = 640;
    originY = 170;
    panX = 0;
    panY = 0;
    zoomLevel = 1;
    // Graphics layers
    bgGraphics;
    groundGraphics;
    groundHighlightGraphics;
    overlayGraphics;
    pedestrianGraphics;
    buildingSprites = /* @__PURE__ */ new Map();
    ghostSprite;
    previewLabel;
    floatingLabels = [];
    // Pedestrians
    pedestrians = [];
    roadTiles = [];
    // Input tracking
    hoveredTile = null;
    isDragging = false;
    dragStartX = 0;
    dragStartY = 0;
    dragOriginPanX = 0;
    dragOriginPanY = 0;
    animTime = 0;
    visualTrust = 32;
    boundResize;
    constructor() {
      super({ key: "PlazaScene" });
    }
    configure(sim, audio, onReady) {
      this.sim = sim;
      this.audio = audio;
      this.onReadyCallback = onReady;
    }
    preload() {
      const types = Object.keys(BUILDING_DEFS);
      for (const key of types) {
        const def = BUILDING_DEFS[key];
        if (!this.textures.exists(def.spriteKey)) {
          this.load.image(def.spriteKey, def.spritePath);
        }
      }
    }
    create() {
      this.buildingSprites.clear();
      this.floatingLabels = [];
      this.pedestrians = [];
      this.hoveredTile = null;
      this.panX = 0;
      this.panY = 0;
      this.zoomLevel = 1;
      this.visualTrust = this.sim.state.civicTrust;
      this.bgGraphics = this.add.graphics().setDepth(-100);
      this.groundGraphics = this.add.graphics().setDepth(0);
      this.groundHighlightGraphics = this.add.graphics().setDepth(10);
      this.overlayGraphics = this.add.graphics().setDepth(500);
      this.pedestrianGraphics = this.add.graphics().setDepth(420);
      this.ghostSprite = this.add.image(0, 0, BUILDING_DEFS.library.spriteKey).setOrigin(0.5, 0.99).setAlpha(0.62).setVisible(false).setDepth(520);
      this.previewLabel = this.add.text(0, 0, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#fdf7ec",
        backgroundColor: "#38291ed9",
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5, 1).setDepth(900).setVisible(false);
      this.collectRoadTiles();
      this.computeLayout(this.scale.width, this.scale.height);
      this.rebuildBuildingSprites();
      this.spawnInitialPedestrians();
      this.input.on("pointerdown", (pointer) => {
        this.audio.unlockAndStartBgm();
        this.isDragging = false;
        this.dragStartX = pointer.x;
        this.dragStartY = pointer.y;
        this.dragOriginPanX = this.panX;
        this.dragOriginPanY = this.panY;
        this.updateHover(pointer.x, pointer.y);
      });
      this.input.on("pointermove", (pointer) => {
        if (pointer.isDown) {
          const dx = pointer.x - this.dragStartX;
          const dy = pointer.y - this.dragStartY;
          if (!this.isDragging && Math.hypot(dx, dy) > 10) {
            this.isDragging = true;
          }
          if (this.isDragging) {
            const maxPan = Math.max(120, this.tileW * 2.5);
            this.panX = import_phaser.default.Math.Clamp(this.dragOriginPanX + dx, -maxPan, maxPan);
            this.panY = import_phaser.default.Math.Clamp(this.dragOriginPanY + dy, -maxPan, maxPan);
            this.repositionAllSprites();
          }
        } else {
          this.updateHover(pointer.x, pointer.y);
        }
      });
      this.input.on("pointerup", (pointer) => {
        if (this.isDragging) {
          this.isDragging = false;
          return;
        }
        if (this.sim.state.screen !== "playing" || this.sim.isPaused()) return;
        const cell = this.screenToGrid(pointer.x, pointer.y);
        if (cell) {
          this.handleTileTap(cell.gx, cell.gy);
        }
      });
      this.input.on("wheel", (_p, _objs, _dx, dy) => {
        if (this.sim.state.screen !== "playing") return;
        const next = import_phaser.default.Math.Clamp(this.zoomLevel - dy * 7e-4, 0.78, 1.45);
        if (Math.abs(next - this.zoomLevel) > 1e-3) {
          this.zoomLevel = next;
          this.computeLayout(this.scale.width, this.scale.height);
          this.repositionAllSprites();
        }
      });
      const onPlaced = (ev) => this.onBuildingPlaced(ev);
      const onDemolished = (ev) => this.onBuildingDemolished(ev);
      const onReset = () => {
        this.panX = 0;
        this.panY = 0;
        this.zoomLevel = 1;
        this.collectRoadTiles();
        this.computeLayout(this.scale.width, this.scale.height);
        this.rebuildBuildingSprites();
        this.spawnInitialPedestrians();
      };
      const onIncome = ({ amount }) => {
        this.audio.playSfx("income");
        this.spawnFloatingText(
          this.originX,
          this.originY - this.tileH * 0.4,
          `+$${amount} Block Funding`,
          "#2e7d47"
        );
      };
      const onProtestStart = () => {
        this.audio.playSfx("protest");
        this.cameras.main.shake(180, 3e-3);
      };
      const onProtestEnd = ({ gx, gy }) => {
        this.audio.playSfx("milestone");
        const pos = this.gridToScreen(gx, gy);
        this.spawnFloatingText(pos.x, pos.y - 28, "Protest Resolved! +5 Trust", "#2e7d47");
      };
      const onTutorialDone = () => {
        this.audio.playSfx("tutorial_done");
      };
      const onCharterWon = () => {
        this.audio.playSfx("tutorial_done", 1.08);
      };
      this.sim.on("placed", onPlaced);
      this.sim.on("demolished", onDemolished);
      this.sim.on("reset", onReset);
      this.sim.on("income", onIncome);
      this.sim.on("protest_start", onProtestStart);
      this.sim.on("protest_end", onProtestEnd);
      this.sim.on("tutorial_done", onTutorialDone);
      this.sim.on("charter_won", onCharterWon);
      this.boundResize = (gameSize) => {
        this.computeLayout(gameSize.width, gameSize.height);
        this.repositionAllSprites();
      };
      this.scale.on("resize", this.boundResize);
      this.events.once("shutdown", () => {
        if (this.boundResize) {
          this.scale.off("resize", this.boundResize);
        }
        this.sim.off("placed", onPlaced);
        this.sim.off("demolished", onDemolished);
        this.sim.off("reset", onReset);
        this.sim.off("income", onIncome);
        this.sim.off("protest_start", onProtestStart);
        this.sim.off("protest_end", onProtestEnd);
        this.sim.off("tutorial_done", onTutorialDone);
        this.sim.off("charter_won", onCharterWon);
      });
      if (this.onReadyCallback) {
        this.onReadyCallback();
      }
    }
    collectRoadTiles() {
      this.roadTiles = [];
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const t = this.sim.getTile(gx, gy);
          if (t && t.kind === "road") {
            this.roadTiles.push({ gx, gy });
          }
        }
      }
    }
    computeLayout(viewW, viewH) {
      const isPortrait = viewH > viewW;
      const topSafe = isPortrait ? 148 : viewH < 460 ? 74 : 112;
      const bottomSafe = isPortrait ? 136 : viewH < 460 ? 96 : 126;
      const availW = Math.max(260, viewW - 36);
      const availH = Math.max(180, viewH - topSafe - bottomSafe);
      const maxTileWByWidth = availW / (GRID_SIZE + 0.6);
      const maxTileWByHeight = availH * 2 / (GRID_SIZE + 2.2);
      const baseTileW = Math.min(maxTileWByWidth, maxTileWByHeight, 134);
      this.tileW = Math.max(40, baseTileW * this.zoomLevel);
      this.tileH = this.tileW * 0.5;
      const totalGridH = GRID_SIZE * this.tileH;
      this.originX = viewW * 0.5 + this.panX;
      this.originY = topSafe + (availH - totalGridH) * 0.5 + this.tileH * 0.85 + this.panY;
    }
    gridToScreen(gx, gy) {
      return {
        x: this.originX + (gx - gy) * (this.tileW * 0.5),
        y: this.originY + (gx + gy) * (this.tileH * 0.5)
      };
    }
    screenToGrid(sx, sy) {
      const dx = sx - this.originX;
      const dy = sy - this.originY;
      const halfW = this.tileW * 0.5;
      const halfH = this.tileH * 0.5;
      const gx = Math.floor((dx / halfW + dy / halfH) * 0.5);
      const gy = Math.floor((dy / halfH - dx / halfW) * 0.5);
      if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return null;
      return { gx, gy };
    }
    updateHover(sx, sy) {
      if (this.sim.state.screen !== "playing" || this.sim.isPaused()) {
        this.hoveredTile = null;
        return;
      }
      const next = this.screenToGrid(sx, sy);
      const prev = this.hoveredTile;
      if (next && (!prev || prev.gx !== next.gx || prev.gy !== next.gy)) {
        this.audio.playSfx("hover");
      }
      this.hoveredTile = next;
    }
    handleTileTap(gx, gy) {
      const tool = this.sim.state.selectedTool;
      const tile = this.sim.getTile(gx, gy);
      if (!tile) return;
      if (tool === "inspect") {
        this.audio.playSfx("click");
        if (tile.building) {
          const def = BUILDING_DEFS[tile.building];
          this.sim.emit("inspect_tile", { tile, def });
        } else if (this.sim.state.protest.active && gx === this.sim.state.protest.gx && gy === this.sim.state.protest.gy) {
          const card = this.sim.getConcept("protest_triggered");
          if (card) this.sim.emit("concept", card);
        }
        return;
      }
      if (tool === "demolish") {
        if (this.sim.demolishTile(gx, gy)) {
          this.audio.playSfx("click", 0.8);
        }
        return;
      }
      const check = this.sim.canPlace(gx, gy, tool);
      if (check.ok) {
        this.sim.placeBuilding(gx, gy, tool);
      } else if (check.reason) {
        this.audio.playSfx("click", 0.65);
        const pos = this.gridToScreen(gx, gy);
        this.spawnFloatingText(pos.x, pos.y - 12, check.reason, "#b83b3b");
      }
    }
    rebuildBuildingSprites() {
      for (const spr of this.buildingSprites.values()) {
        spr.destroy();
      }
      this.buildingSprites.clear();
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const tile = this.sim.getTile(gx, gy);
          if (tile && tile.building) {
            this.createBuildingSprite(gx, gy, tile.building, false);
          }
        }
      }
    }
    createBuildingSprite(gx, gy, type, animatePop) {
      const def = BUILDING_DEFS[type];
      const key = `${gx},${gy}`;
      const existing = this.buildingSprites.get(key);
      if (existing) existing.destroy();
      const pos = this.gridToScreen(gx, gy);
      const scale = this.tileW * 1.04 / def.baseWidthPx;
      const spr = this.add.image(pos.x, pos.y + this.tileH * 0.52, def.spriteKey).setOrigin(0.5, 0.99).setScale(scale).setDepth(20 + (gx + gy) * 10 + gy * 0.1);
      this.buildingSprites.set(key, spr);
      if (animatePop) {
        spr.setScale(scale * 0.35, scale * 0.15);
        this.tweens.add({
          targets: spr,
          scaleX: scale * 1.07,
          scaleY: scale * 1.12,
          duration: 150,
          ease: "Back.easeOut",
          onComplete: () => {
            this.tweens.add({
              targets: spr,
              scaleX: scale,
              scaleY: scale,
              duration: 130,
              ease: "Sine.easeInOut"
            });
          }
        });
      }
      return spr;
    }
    repositionAllSprites() {
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const tile = this.sim.getTile(gx, gy);
          if (!tile || !tile.building) continue;
          const spr = this.buildingSprites.get(`${gx},${gy}`);
          if (!spr) continue;
          const def = BUILDING_DEFS[tile.building];
          const pos = this.gridToScreen(gx, gy);
          const scale = this.tileW * 1.04 / def.baseWidthPx;
          spr.setPosition(pos.x, pos.y + this.tileH * 0.52);
          spr.setScale(scale);
        }
      }
    }
    onBuildingPlaced(ev) {
      this.audio.playSfx("place");
      this.createBuildingSprite(ev.gx, ev.gy, ev.type, true);
      const pos = this.gridToScreen(ev.gx, ev.gy);
      this.spawnFloatingText(
        pos.x,
        pos.y - 34,
        `+${ev.proximity.trustDelta}% Trust \xB7 +${ev.proximity.safetyDelta}% Safety`,
        "#2e7d47"
      );
      this.spawnFloatingText(pos.x, pos.y - 12, `-$${ev.cost}`, "#b54a2b");
      if (ev.proximity.synergyTiles.length > 0) {
        this.audio.playSfx("milestone", 1.06);
      }
      for (let i = 0; i < 8; i++) {
        const ang = Math.PI * 2 * i / 8;
        const puff = this.add.circle(pos.x, pos.y + this.tileH * 0.25, 5, 16770208, 0.9).setDepth(600);
        this.tweens.add({
          targets: puff,
          x: pos.x + Math.cos(ang) * (this.tileW * 0.36),
          y: pos.y + this.tileH * 0.25 + Math.sin(ang) * (this.tileH * 0.36) - 10,
          alpha: 0,
          scale: 0.2,
          duration: 420,
          ease: "Cubic.easeOut",
          onComplete: () => puff.destroy()
        });
      }
    }
    onBuildingDemolished(ev) {
      const key = `${ev.gx},${ev.gy}`;
      const spr = this.buildingSprites.get(key);
      if (spr) {
        spr.destroy();
        this.buildingSprites.delete(key);
      }
      const pos = this.gridToScreen(ev.gx, ev.gy);
      this.spawnFloatingText(pos.x, pos.y - 18, `+$${ev.refund} Refund`, "#8b5e34");
    }
    spawnFloatingText(x, y, msg, color, skip = false) {
      if (skip) return;
      const txt = this.add.text(x, y, msg, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "17px",
        color,
        stroke: "#fffaf0",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(850);
      this.floatingLabels.push({
        text: txt,
        vy: -26,
        life: 0,
        maxLife: 1.45
      });
    }
    spawnInitialPedestrians() {
      this.pedestrians = [];
      for (let i = 0; i < 12; i++) {
        this.addPedestrian();
      }
    }
    addPedestrian() {
      if (this.roadTiles.length === 0) return;
      const start = this.roadTiles[Math.floor(Math.random() * this.roadTiles.length)];
      const next = this.pickNextRoadNeighbor(start.gx, start.gy);
      const palette = [13920835, 4885943, 6067310, 14852664, 9264012, 13062738];
      const hats = [16247767, 4929578, 15251796, 3893624];
      this.pedestrians.push({
        gx: start.gx,
        gy: start.gy,
        targetGx: next.gx,
        targetGy: next.gy,
        progress: Math.random(),
        speed: 0.42 + Math.random() * 0.34,
        shirtColor: palette[Math.floor(Math.random() * palette.length)],
        hatColor: hats[Math.floor(Math.random() * hats.length)],
        phase: Math.random() * Math.PI * 2,
        laneOffsetX: (Math.random() - 0.5) * 0.24,
        laneOffsetY: (Math.random() - 0.5) * 0.24
      });
    }
    pickNextRoadNeighbor(gx, gy, avoidGx = -1, avoidGy = -1) {
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ];
      const options = [];
      for (const [dx, dy] of dirs) {
        const t = this.sim.getTile(gx + dx, gy + dy);
        if (t && t.kind === "road") {
          options.push({ gx: t.gx, gy: t.gy });
        }
      }
      if (options.length === 0) return { gx, gy };
      const filtered = options.filter((o) => !(o.gx === avoidGx && o.gy === avoidGy));
      const pool = filtered.length > 0 ? filtered : options;
      return pool[Math.floor(Math.random() * pool.length)];
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.animTime += dt;
      this.sim.step(dt);
      this.visualTrust += (this.sim.state.civicTrust - this.visualTrust) * Math.min(1, dt * 3.5);
      const desiredPeds = Math.round(
        8 + (this.sim.state.footTrafficSafety + this.sim.state.civicTrust) / 200 * 22
      );
      if (this.pedestrians.length < desiredPeds) {
        this.addPedestrian();
      } else if (this.pedestrians.length > desiredPeds) {
        this.pedestrians.pop();
      }
      this.updatePedestrians(dt);
      this.updateFloatingLabels(dt);
      this.drawBackground();
      this.drawGround();
      this.drawPedestriansAndProtest();
      this.drawHoverAndOverlays();
      this.updateBuildingTints();
    }
    updatePedestrians(dt) {
      const protest = this.sim.state.protest;
      for (const p of this.pedestrians) {
        let speedMult = 1;
        if (protest.active) {
          const dist = Math.hypot(p.gx - protest.gx, p.gy - protest.gy);
          if (dist < 1.7) {
            speedMult = 0.25;
          }
        }
        p.progress += p.speed * speedMult * dt;
        p.phase += dt * 9 * speedMult;
        if (p.progress >= 1) {
          const prevGx = p.gx;
          const prevGy = p.gy;
          p.gx = p.targetGx;
          p.gy = p.targetGy;
          p.progress -= 1;
          const next = this.pickNextRoadNeighbor(p.gx, p.gy, prevGx, prevGy);
          p.targetGx = next.gx;
          p.targetGy = next.gy;
        }
      }
    }
    updateFloatingLabels(dt) {
      for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
        const fl = this.floatingLabels[i];
        fl.life += dt;
        fl.text.y += fl.vy * dt;
        const ratio = fl.life / fl.maxLife;
        fl.text.setAlpha(ratio > 0.65 ? Math.max(0, 1 - (ratio - 0.65) / 0.35) : 1);
        if (fl.life >= fl.maxLife) {
          fl.text.destroy();
          this.floatingLabels.splice(i, 1);
        }
      }
    }
    drawBackground() {
      const w = this.scale.width;
      const h = this.scale.height;
      const warmth = import_phaser.default.Math.Clamp((this.visualTrust - 15) / 70, 0, 1);
      const topCol = lerpHex(13225425, 16248023, warmth);
      const botCol = lerpHex(12107460, 15260094, warmth);
      this.bgGraphics.clear();
      this.bgGraphics.fillGradientStyle(topCol, topCol, botCol, botCol, 1);
      this.bgGraphics.fillRect(0, 0, w, h);
      if (warmth > 0.35) {
        const glowAlpha = (warmth - 0.35) * 0.22;
        this.bgGraphics.fillStyle(16774338, glowAlpha);
        this.bgGraphics.fillCircle(w * 0.5, this.originY + GRID_SIZE * this.tileH * 0.4, Math.max(w, h) * 0.42);
      }
    }
    drawGround() {
      const g = this.groundGraphics;
      g.clear();
      const warmth = import_phaser.default.Math.Clamp((this.visualTrust - 15) / 70, 0, 1);
      const hw = this.tileW * 0.5;
      const hh = this.tileH * 0.5;
      const slabDepth = Math.max(10, this.tileH * 0.32);
      const grassLight = lerpHex(11053992, 12047514, warmth);
      const grassDark = lerpHex(10396318, 11061642, warmth);
      const grassStroke = lerpHex(8949129, 9351284, warmth);
      const roadFill = lerpHex(10133155, 12234912, warmth);
      const sidewalkStroke = lerpHex(12041410, 15195336, warmth);
      const laneColor = lerpHex(13028304, 16643558, warmth);
      const earthLeft = lerpHex(8159365, 11045740, warmth);
      const earthRight = lerpHex(6909298, 9204053, warmth);
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        for (let gx = 0; gx < GRID_SIZE; gx++) {
          const tile = this.sim.getTile(gx, gy);
          if (!tile) continue;
          const { x, y } = this.gridToScreen(gx, gy);
          const top = { x, y: y - hh };
          const right = { x: x + hw, y };
          const bottom = { x, y: y + hh };
          const left = { x: x - hw, y };
          if (tile.kind === "road") {
            g.fillStyle(sidewalkStroke, 1);
            g.beginPath();
            g.moveTo(top.x, top.y);
            g.lineTo(right.x, right.y);
            g.lineTo(bottom.x, bottom.y);
            g.lineTo(left.x, left.y);
            g.closePath();
            g.fillPath();
            const inset = 0.8;
            g.fillStyle(roadFill, 1);
            g.beginPath();
            g.moveTo(x, y - hh * inset);
            g.lineTo(x + hw * inset, y);
            g.lineTo(x, y + hh * inset);
            g.lineTo(x - hw * inset, y);
            g.closePath();
            g.fillPath();
            g.lineStyle(1.5, laneColor, 0.55);
            const hasH = this.sim.getTile(gx - 1, gy)?.kind === "road" || this.sim.getTile(gx + 1, gy)?.kind === "road";
            const hasV = this.sim.getTile(gx, gy - 1)?.kind === "road" || this.sim.getTile(gx, gy + 1)?.kind === "road";
            if (hasH) {
              g.lineBetween(x - hw * 0.35, y - hh * 0.35, x + hw * 0.35, y + hh * 0.35);
            }
            if (hasV) {
              g.lineBetween(x + hw * 0.35, y - hh * 0.35, x - hw * 0.35, y + hh * 0.35);
            }
          } else {
            const isAlt = (gx + gy) % 2 === 0;
            g.fillStyle(isAlt ? grassLight : grassDark, 1);
            g.beginPath();
            g.moveTo(top.x, top.y);
            g.lineTo(right.x, right.y);
            g.lineTo(bottom.x, bottom.y);
            g.lineTo(left.x, left.y);
            g.closePath();
            g.fillPath();
            g.lineStyle(1, grassStroke, 0.65);
            g.strokePath();
            if (tile.kind === "empty" && warmth > 0.55) {
              const flowerAlpha = Math.min(1, (warmth - 0.55) * 2.2);
              const seed = (gx * 13 + gy * 7) % 5;
              if (seed < 3) {
                g.fillStyle(seed === 0 ? 16240736 : seed === 1 ? 15631730 : 16775399, flowerAlpha);
                g.fillCircle(x - hw * 0.22 + seed * 6, y - hh * 0.08, 2.3);
                g.fillCircle(x + hw * 0.18 - seed * 4, y + hh * 0.14, 2);
              }
            }
          }
          if (gy === GRID_SIZE - 1) {
            g.fillStyle(earthLeft, 1);
            g.beginPath();
            g.moveTo(left.x, left.y);
            g.lineTo(bottom.x, bottom.y);
            g.lineTo(bottom.x, bottom.y + slabDepth);
            g.lineTo(left.x, left.y + slabDepth);
            g.closePath();
            g.fillPath();
          }
          if (gx === GRID_SIZE - 1) {
            g.fillStyle(earthRight, 1);
            g.beginPath();
            g.moveTo(bottom.x, bottom.y);
            g.lineTo(right.x, right.y);
            g.lineTo(right.x, right.y + slabDepth);
            g.lineTo(bottom.x, bottom.y + slabDepth);
            g.closePath();
            g.fillPath();
          }
        }
      }
    }
    drawPedestriansAndProtest() {
      const g = this.pedestrianGraphics;
      g.clear();
      const warmth = import_phaser.default.Math.Clamp((this.visualTrust - 15) / 70, 0, 1);
      const scale = import_phaser.default.Math.Clamp(this.tileW / 100, 0.55, 1.25);
      for (const p of this.pedestrians) {
        const fx = p.gx + (p.targetGx - p.gx) * p.progress + p.laneOffsetX;
        const fy = p.gy + (p.targetGy - p.gy) * p.progress + p.laneOffsetY;
        const pos = this.gridToScreen(fx, fy);
        const bob = Math.abs(Math.sin(p.phase)) * 2.6 * scale;
        const coatColor = lerpHex(8159879, p.shirtColor, 0.35 + warmth * 0.65);
        g.fillStyle(2957592, 0.24);
        g.fillEllipse(pos.x, pos.y + 1, 7 * scale, 3.6 * scale);
        g.fillStyle(coatColor, 1);
        g.fillRoundedRect(
          pos.x - 3.2 * scale,
          pos.y - 10 * scale - bob,
          6.4 * scale,
          8.5 * scale,
          2.5 * scale
        );
        g.fillStyle(16110771, 1);
        g.fillCircle(pos.x, pos.y - 12.6 * scale - bob, 2.9 * scale);
        g.fillStyle(p.hatColor, 1);
        g.fillCircle(pos.x, pos.y - 13.7 * scale - bob, 2.3 * scale);
      }
      const protest = this.sim.state.protest;
      if (protest.active) {
        const pos = this.gridToScreen(protest.gx, protest.gy);
        const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 6);
        const hw = this.tileW * 0.46;
        const hh = this.tileH * 0.46;
        g.fillStyle(13715785, 0.22 + pulse * 0.16);
        g.beginPath();
        g.moveTo(pos.x, pos.y - hh);
        g.lineTo(pos.x + hw, pos.y);
        g.lineTo(pos.x, pos.y + hh);
        g.lineTo(pos.x - hw, pos.y);
        g.closePath();
        g.fillPath();
        g.lineStyle(2.5, 13715785, 0.85);
        g.strokePath();
        const coneOffsets = [
          [-16 * scale, 4 * scale],
          [16 * scale, -4 * scale]
        ];
        for (const [cx, cy] of coneOffsets) {
          g.fillStyle(15231532, 1);
          g.fillTriangle(
            pos.x + cx,
            pos.y + cy - 9 * scale,
            pos.x + cx - 4.5 * scale,
            pos.y + cy,
            pos.x + cx + 4.5 * scale,
            pos.y + cy
          );
        }
        const offsets = [
          [-12, -4, 0],
          [10, -2, 1.5],
          [-3, 6, 3],
          [4, -8, 4.5]
        ];
        for (const [ox, oy, ph] of offsets) {
          const px = pos.x + ox * scale;
          const py = pos.y + oy * scale;
          const signBob = Math.sin(this.animTime * 5.5 + ph) * 3 * scale;
          g.fillStyle(3811872, 0.28);
          g.fillEllipse(px, py + 1, 7 * scale, 3.5 * scale);
          g.fillStyle(12076606, 1);
          g.fillRoundedRect(px - 3 * scale, py - 9.5 * scale, 6 * scale, 8 * scale, 2 * scale);
          g.fillStyle(16110771, 1);
          g.fillCircle(px, py - 12 * scale, 2.8 * scale);
          g.lineStyle(1.6, 6046512, 1);
          g.lineBetween(px + 3 * scale, py - 6 * scale, px + 3 * scale, py - 19 * scale + signBob);
          g.fillStyle(16775399, 1);
          g.fillRoundedRect(
            px - 4 * scale,
            py - 25 * scale + signBob,
            14 * scale,
            8 * scale,
            2 * scale
          );
          g.lineStyle(1.4, 13715785, 1);
          g.strokeRoundedRect(
            px - 4 * scale,
            py - 25 * scale + signBob,
            14 * scale,
            8 * scale,
            2 * scale
          );
        }
      }
    }
    drawHoverAndOverlays() {
      const gh = this.groundHighlightGraphics;
      const g = this.overlayGraphics;
      gh.clear();
      g.clear();
      this.ghostSprite?.setVisible(false);
      this.previewLabel?.setVisible(false);
      if (this.sim.state.screen !== "playing" || this.sim.isPaused()) return;
      const hw = this.tileW * 0.5;
      const hh = this.tileH * 0.5;
      const step = this.sim.state.tutorialStep;
      if (step === "place_library" || step === "place_park") {
        const targetType = step === "place_library" ? "library" : "park";
        const spots = this.sim.getRecommendedTutorialTiles(targetType);
        const pulse = 0.45 + 0.4 * Math.sin(this.animTime * 4.2);
        for (const s of spots) {
          const { x, y } = this.gridToScreen(s.gx, s.gy);
          gh.fillStyle(16038210, 0.2 + pulse * 0.16);
          gh.beginPath();
          gh.moveTo(x, y - hh * 0.92);
          gh.lineTo(x + hw * 0.92, y);
          gh.lineTo(x, y + hh * 0.92);
          gh.lineTo(x - hw * 0.92, y);
          gh.closePath();
          gh.fillPath();
          gh.lineStyle(2.5, 15245100, 0.75 + pulse * 0.25);
          gh.strokePath();
        }
      }
      if (!this.hoveredTile) return;
      const { gx, gy } = this.hoveredTile;
      const tile = this.sim.getTile(gx, gy);
      if (!tile) return;
      const pos = this.gridToScreen(gx, gy);
      const tool = this.sim.state.selectedTool;
      if (tool === "inspect" || tool === "demolish") {
        const col = tool === "demolish" && !tile.starter && tile.building ? 13715785 : 4885943;
        gh.lineStyle(3, col, 0.9);
        gh.beginPath();
        gh.moveTo(pos.x, pos.y - hh);
        gh.lineTo(pos.x + hw, pos.y);
        gh.lineTo(pos.x, pos.y + hh);
        gh.lineTo(pos.x - hw, pos.y);
        gh.closePath();
        gh.strokePath();
        return;
      }
      const check = this.sim.canPlace(gx, gy, tool);
      const strokeColor = check.ok ? 4430946 : 13715785;
      const fillColor = check.ok ? 6067310 : 13715785;
      gh.fillStyle(fillColor, 0.24);
      gh.beginPath();
      gh.moveTo(pos.x, pos.y - hh);
      gh.lineTo(pos.x + hw, pos.y);
      gh.lineTo(pos.x, pos.y + hh);
      gh.lineTo(pos.x - hw, pos.y);
      gh.closePath();
      gh.fillPath();
      gh.lineStyle(3, strokeColor, 0.95);
      gh.strokePath();
      if (check.ok) {
        const def = BUILDING_DEFS[tool];
        const evalRes = this.sim.evaluatePlacement(gx, gy, tool);
        for (const syn of evalRes.synergyTiles) {
          const target = this.gridToScreen(syn.gx, syn.gy);
          g.lineStyle(3, 15906107, 0.9);
          g.lineBetween(pos.x, pos.y, target.x, target.y);
          g.fillStyle(15906107, 0.95);
          g.fillCircle(target.x, target.y, 4.5);
        }
        if (this.ghostSprite) {
          const scale = this.tileW * 1.04 / def.baseWidthPx;
          this.ghostSprite.setTexture(def.spriteKey).setPosition(pos.x, pos.y + this.tileH * 0.52).setScale(scale).setVisible(true);
        }
        if (this.previewLabel) {
          const bonusTag = evalRes.synergyTiles.length > 0 ? " \u2605 Synergy!" : "";
          this.previewLabel.setText(`-$${def.cost} \xB7 +${evalRes.trustDelta}% Trust \xB7 +${evalRes.safetyDelta}% Safety${bonusTag}`).setPosition(pos.x, pos.y - this.tileH * 1.15).setVisible(true);
        }
      }
    }
    updateBuildingTints() {
      const warmth = import_phaser.default.Math.Clamp((this.visualTrust - 20) / 45, 0, 1);
      const tintColor = lerpHex(13160406, 16777215, warmth);
      for (const spr of this.buildingSprites.values()) {
        if (warmth >= 0.98) {
          spr.clearTint();
        } else {
          spr.setTint(tintColor);
        }
      }
    }
  };

  // src/ui.ts
  var PlazaUI = class {
    sim;
    audio;
    // HUD elements
    uiLayer;
    topHud;
    bottomDock;
    titleOverlay;
    btnStart;
    buildBar;
    selectionHint;
    // Stat readouts
    valBudget;
    valIncome;
    barIncome;
    valTrust;
    barTrust;
    valSafety;
    barSafety;
    valHappy;
    barHappy;
    pillHappy;
    // Contextual banners
    tutorialBanner;
    tutorialStepBadge;
    tutorialText;
    protestPill;
    goalPill;
    // Concept modal
    conceptOverlay;
    conceptTag;
    conceptTitle;
    conceptBody;
    conceptTip;
    conceptExtra;
    conceptActions;
    activeConceptId = null;
    // Buttons
    btnMute;
    btnGuide;
    btnReset;
    buildCardButtons = /* @__PURE__ */ new Map();
    constructor(sim, audio) {
      this.sim = sim;
      this.audio = audio;
      this.uiLayer = this.el("ui-layer");
      this.topHud = this.el("top-hud");
      this.bottomDock = this.el("bottom-dock");
      this.titleOverlay = this.el("title-overlay");
      this.btnStart = this.el("btn-start");
      this.buildBar = this.el("build-bar");
      this.selectionHint = this.el("selection-hint");
      this.valBudget = this.el("val-budget");
      this.valIncome = this.el("val-income");
      this.barIncome = this.el("bar-income");
      this.valTrust = this.el("val-trust");
      this.barTrust = this.el("bar-trust");
      this.valSafety = this.el("val-safety");
      this.barSafety = this.el("bar-safety");
      this.valHappy = this.el("val-happy");
      this.barHappy = this.el("bar-happy");
      this.pillHappy = this.el("pill-happy");
      this.tutorialBanner = this.el("tutorial-banner");
      this.tutorialStepBadge = this.el("tutorial-step-badge");
      this.tutorialText = this.el("tutorial-text");
      this.protestPill = this.el("protest-pill");
      this.goalPill = this.el("goal-pill");
      this.conceptOverlay = this.el("concept-overlay");
      this.conceptTag = this.el("concept-tag");
      this.conceptTitle = this.el("concept-title");
      this.conceptBody = this.el("concept-body");
      this.conceptTip = this.el("concept-tip");
      this.conceptExtra = this.el("concept-extra");
      this.conceptActions = this.el("concept-actions");
      this.btnMute = this.el("btn-mute");
      this.btnGuide = this.el("btn-guide");
      this.btnReset = this.el("btn-reset");
      this.buildDockButtons();
      this.bindEvents();
      this.syncMuteIcon();
    }
    el(id) {
      const found = document.getElementById(id);
      if (!found) throw new Error(`Missing UI element #${id}`);
      return found;
    }
    setSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Start Revitalizing";
    }
    buildDockButtons() {
      this.buildBar.innerHTML = "";
      this.buildCardButtons.clear();
      for (const type of THIRD_PLACE_ORDER) {
        const def = BUILDING_DEFS[type];
        const btn = document.createElement("button");
        btn.className = "build-card";
        btn.dataset.tool = type;
        btn.innerHTML = `
        <img class="build-thumb" src="${def.spritePath}" alt="${def.name}" />
        <span class="build-name">${def.shortName}</span>
        <span class="build-cost">$${def.cost}</span>
      `;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          if (this.sim.selectTool(type)) {
            this.audio.playSfx("click");
          }
        });
        this.buildBar.appendChild(btn);
        this.buildCardButtons.set(type, btn);
      }
      const inspectBtn = document.createElement("button");
      inspectBtn.className = "build-card";
      inspectBtn.dataset.tool = "inspect";
      inspectBtn.innerHTML = `
      <span class="build-icon-text">\u{1F50D}</span>
      <span class="build-name">Inspect</span>
      <span class="build-cost">Info</span>
    `;
      inspectBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        if (this.sim.selectTool("inspect")) {
          this.audio.playSfx("click");
        }
      });
      this.buildBar.appendChild(inspectBtn);
      this.buildCardButtons.set("inspect", inspectBtn);
      const clearBtn = document.createElement("button");
      clearBtn.className = "build-card";
      clearBtn.dataset.tool = "demolish";
      clearBtn.innerHTML = `
      <span class="build-icon-text">\u{1F9F9}</span>
      <span class="build-name">Clear</span>
      <span class="build-cost">50% Back</span>
    `;
      clearBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        if (this.sim.selectTool("demolish")) {
          this.audio.playSfx("click");
        }
      });
      this.buildBar.appendChild(clearBtn);
      this.buildCardButtons.set("demolish", clearBtn);
    }
    bindEvents() {
      const startHandler = () => {
        if (this.btnStart.disabled) return;
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("click");
        this.titleOverlay.classList.add("hidden");
        this.sim.startGame();
      };
      this.btnStart.addEventListener("click", startHandler);
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay) startHandler();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.syncMuteIcon();
      });
      this.btnGuide.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("click");
        this.openGlossaryModal();
      });
      this.btnReset.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("click");
        this.hideModal();
        this.sim.reset(true);
      });
      this.protestPill.addEventListener("click", () => {
        this.audio.playSfx("click");
        const card = this.sim.getConcept("protest_triggered");
        if (card) this.showConceptModal(card);
      });
      window.addEventListener("keydown", (e) => {
        if (this.sim.state.screen !== "playing") return;
        if (e.key === "Escape") {
          if (this.activeConceptId) {
            this.dismissModal();
          } else {
            this.sim.selectTool("inspect");
          }
        } else if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.syncMuteIcon();
        } else if (e.key >= "1" && e.key <= "5") {
          const idx = Number(e.key) - 1;
          const tool = THIRD_PLACE_ORDER[idx];
          if (tool && this.sim.selectTool(tool)) {
            this.audio.playSfx("click");
          }
        }
      });
      this.sim.on("state", (state) => this.renderState(state));
      this.sim.on("concept", (card) => this.showConceptModal(card));
      this.sim.on("inspect_tile", ({ def }) => {
        this.showConceptModal({
          id: `inspect_${def.id}`,
          tag: `${def.placeCategory} \u2022 Building Info`,
          title: def.name,
          body: `${def.summary} ${def.proximityRule}`,
          tip: `Real-World Link: ${def.realWorldNote}`,
          buttonLabel: "Close"
        });
      });
    }
    syncMuteIcon() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    renderState(state) {
      const playing = state.screen === "playing";
      this.topHud.classList.toggle("visible", playing);
      this.bottomDock.classList.toggle("visible", playing);
      this.titleOverlay.classList.toggle("hidden", playing);
      this.valBudget.textContent = `$${Math.round(state.budget)}`;
      this.valIncome.textContent = `+$${state.incomeRate}`;
      this.barIncome.style.width = `${Math.round(state.incomeProgress * 100)}%`;
      const trust = Math.round(state.civicTrust);
      const safety = Math.round(state.footTrafficSafety);
      const happy = Math.round(state.happiness);
      this.valTrust.textContent = `${trust}%`;
      this.barTrust.style.width = `${trust}%`;
      this.valSafety.textContent = `${safety}%`;
      this.barSafety.style.width = `${safety}%`;
      this.valHappy.textContent = `${happy}%`;
      this.barHappy.style.width = `${happy}%`;
      this.pillHappy.classList.toggle("warning", happy < 38);
      if (playing && state.tutorialStep === "place_library") {
        this.tutorialBanner.classList.add("visible");
        this.tutorialStepBadge.textContent = "Step 1/2";
        this.tutorialText.textContent = "Homes (1st) & Offices (2nd) need Third Places! Place 1 Public Library on a glowing lot.";
      } else if (playing && state.tutorialStep === "place_park") {
        this.tutorialBanner.classList.add("visible");
        this.tutorialStepBadge.textContent = "Step 2/2";
        this.tutorialText.textContent = "Awesome! Now place 1 Shaded Park on a glowing lot to unlock all Third Places.";
      } else {
        this.tutorialBanner.classList.remove("visible");
      }
      this.protestPill.classList.toggle("visible", playing && state.protest.active);
      this.goalPill.classList.toggle(
        "visible",
        playing && state.tutorialStep === "done" && !state.protest.active
      );
      if (state.charterWon) {
        this.goalPill.innerHTML = "<span>\u{1F3C6} Thriving Community Charter Earned! (Sandbox Mode)</span>";
      } else {
        this.goalPill.innerHTML = `<span>\u{1F3DB}\uFE0F Charter Goal: Trust ${trust}/80% \xB7 Safety ${safety}/80%</span>`;
      }
      for (const [tool, btn] of this.buildCardButtons.entries()) {
        const unlocked = this.sim.isToolUnlocked(tool);
        const selected = state.selectedTool === tool;
        btn.disabled = !unlocked;
        btn.classList.toggle("selected", selected);
        const isTutorialTarget = state.tutorialStep === "place_library" && tool === "library" || state.tutorialStep === "place_park" && tool === "park";
        btn.classList.toggle("tutorial-target", isTutorialTarget);
        const costEl = btn.querySelector(".build-cost");
        if (costEl) {
          if (!unlocked) {
            costEl.textContent = "Locked";
            costEl.classList.remove("cant-afford");
          } else if (tool === "inspect") {
            costEl.textContent = "Info";
            costEl.classList.remove("cant-afford");
          } else if (tool === "demolish") {
            costEl.textContent = "50% Back";
            costEl.classList.remove("cant-afford");
          } else {
            const def = BUILDING_DEFS[tool];
            costEl.textContent = `$${def.cost}`;
            costEl.classList.toggle("cant-afford", state.budget < def.cost);
          }
        }
      }
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      const verb = isTouch ? "Tap" : "Click";
      if (state.selectedTool === "inspect") {
        this.selectionHint.textContent = `${verb} any building to learn its urban sociology role.`;
      } else if (state.selectedTool === "demolish") {
        this.selectionHint.textContent = `${verb} a Third Place you built to clear it for a 50% refund.`;
      } else {
        const def = BUILDING_DEFS[state.selectedTool];
        this.selectionHint.textContent = `${def.name} ($${def.cost}): ${def.proximityRule}`;
      }
    }
    showConceptModal(card) {
      this.activeConceptId = card.id;
      this.sim.setPaused(true);
      this.uiLayer.classList.add("modal-open");
      this.conceptTag.textContent = card.tag;
      this.conceptTag.classList.toggle("alert", Boolean(card.isAlert));
      this.conceptTitle.textContent = card.title;
      this.conceptBody.textContent = card.body;
      this.conceptTip.innerHTML = `<strong>Tip:</strong> ${card.tip}`;
      this.conceptExtra.innerHTML = "";
      this.conceptActions.innerHTML = "";
      const okBtn = document.createElement("button");
      okBtn.className = "primary-btn";
      okBtn.id = "btn-concept-ok";
      okBtn.textContent = card.buttonLabel ?? "Got It!";
      okBtn.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.dismissModal();
      });
      this.conceptActions.appendChild(okBtn);
      if (card.id === "charter_won") {
        const replayBtn = document.createElement("button");
        replayBtn.className = "secondary-btn";
        replayBtn.textContent = "New Block";
        replayBtn.addEventListener("click", () => {
          this.audio.playSfx("click");
          this.hideModal();
          this.sim.reset(true);
        });
        this.conceptActions.prepend(replayBtn);
      }
      this.conceptOverlay.classList.remove("hidden");
    }
    openGlossaryModal() {
      this.activeConceptId = "glossary";
      this.sim.setPaused(true);
      this.uiLayer.classList.add("modal-open");
      this.conceptTag.textContent = "Urban Sociology Field Guide";
      this.conceptTag.classList.remove("alert");
      this.conceptTitle.textContent = "Key Neighborhood Concepts";
      this.conceptBody.textContent = "Real urban sociologists study how everyday shared spaces build safer, friendlier cities.";
      this.conceptTip.innerHTML = "<strong>Controls:</strong> Select a Third Place below and click/tap empty lots. Drag to pan the neighborhood.";
      const listHtml = GLOSSARY_ENTRIES.map(
        (g) => `<div class="glossary-item"><strong>${g.term}</strong>${g.definition}</div>`
      ).join("");
      this.conceptExtra.innerHTML = `<div class="glossary-list">${listHtml}</div>`;
      this.conceptActions.innerHTML = "";
      const closeBtn = document.createElement("button");
      closeBtn.className = "primary-btn";
      closeBtn.id = "btn-concept-ok";
      closeBtn.textContent = "Back to Plaza";
      closeBtn.addEventListener("click", () => {
        this.audio.playSfx("click");
        this.dismissModal();
      });
      this.conceptActions.appendChild(closeBtn);
      this.conceptOverlay.classList.remove("hidden");
    }
    dismissModal() {
      const id = this.activeConceptId;
      this.hideModal();
      if (id) {
        this.sim.onModalDismissed(id);
      }
    }
    hideModal() {
      this.activeConceptId = null;
      this.conceptOverlay.classList.add("hidden");
      this.uiLayer.classList.remove("modal-open");
      this.sim.setPaused(false);
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new PlazaAudio();
    void audio.preload();
    const sim = new NeighborhoodSimulation();
    const ui = new PlazaUI(sim, audio);
    const scene = new PlazaScene();
    scene.configure(sim, audio, () => {
      ui.setSceneReady();
      sim.emitState();
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "phaser-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#e9e0d0",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        roundPixels: false
      },
      scene: [scene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    sim.on("charter_won", () => {
      void saveState("high_score", sim.state.score);
    });
    registerAutoSave(
      () => ({
        high_score: sim.state.score,
        save_slot_1: sim.toSaveSnapshot()
      }),
      { intervalMs: 15e3 }
    );
    const handle = {
      get state() {
        return {
          screen: sim.state.screen,
          score: sim.state.score,
          budget: Math.round(sim.state.budget),
          civicTrust: Math.round(sim.state.civicTrust),
          footTrafficSafety: Math.round(sim.state.footTrafficSafety),
          happiness: Math.round(sim.state.happiness),
          tutorialStep: sim.state.tutorialStep,
          protestActive: sim.state.protest.active,
          thirdPlaceCount: sim.state.thirdPlaceCount,
          charterWon: sim.state.charterWon
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.1));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
      },
      pause() {
        sim.setPaused(true);
      },
      resume() {
        sim.setPaused(false);
      },
      placeBuilding(gx, gy, type) {
        return sim.placeBuilding(gx, gy, type);
      },
      triggerProtest() {
        sim.triggerProtest();
      },
      dismissModal() {
        ui.dismissModal();
      }
    };
    window.game = handle;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUh0bm82RC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2RhdGEudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3NjZW5lcy9QbGF6YVNjZW5lLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBQbGF6YUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBOZWlnaGJvcmhvb2RTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IFBsYXphU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9QbGF6YVNjZW5lJztcbmltcG9ydCB7IFBsYXphVUkgfSBmcm9tICcuL3VpJztcbmltcG9ydCB7IFRoaXJkUGxhY2VUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEVuc3VyZSBvZmZsaW5lIE9GTCBmb250cyBhcmUgbG9hZGVkIGJlZm9yZSByZW5kZXJpbmcgQ2FudmFzIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBjbGVhbmx5IGlmIGZvbnQgQVBJIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBQbGF6YUF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHNpbSA9IG5ldyBOZWlnaGJvcmhvb2RTaW11bGF0aW9uKCk7XG4gIGNvbnN0IHVpID0gbmV3IFBsYXphVUkoc2ltLCBhdWRpbyk7XG4gIGNvbnN0IHNjZW5lID0gbmV3IFBsYXphU2NlbmUoKTtcblxuICBzY2VuZS5jb25maWd1cmUoc2ltLCBhdWRpbywgKCkgPT4ge1xuICAgIHVpLnNldFNjZW5lUmVhZHkoKTtcbiAgICBzaW0uZW1pdFN0YXRlKCk7XG4gIH0pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ3BoYXNlci1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZTllMGQwJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIHJvdW5kUGl4ZWxzOiBmYWxzZSxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gUGVyc2lzdCBoaWdoIHNjb3JlICYgYXV0by1zYXZlIG5laWdoYm9yaG9vZCBzbmFwc2hvdFxuICBzaW0ub24oJ2NoYXJ0ZXJfd29uJywgKCkgPT4ge1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdoaWdoX3Njb3JlJywgc2ltLnN0YXRlLnNjb3JlKTtcbiAgfSk7XG5cbiAgcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAoKSA9PiAoe1xuICAgICAgaGlnaF9zY29yZTogc2ltLnN0YXRlLnNjb3JlLFxuICAgICAgc2F2ZV9zbG90XzE6IHNpbS50b1NhdmVTbmFwc2hvdCgpLFxuICAgIH0pLFxuICAgIHsgaW50ZXJ2YWxNczogMTUwMDAgfVxuICApO1xuXG4gIC8vIERldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBhdXRvbWF0ZWQgcGxheXRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIGNvbnN0IGhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHNpbS5zdGF0ZS5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzaW0uc3RhdGUuc2NvcmUsXG4gICAgICAgIGJ1ZGdldDogTWF0aC5yb3VuZChzaW0uc3RhdGUuYnVkZ2V0KSxcbiAgICAgICAgY2l2aWNUcnVzdDogTWF0aC5yb3VuZChzaW0uc3RhdGUuY2l2aWNUcnVzdCksXG4gICAgICAgIGZvb3RUcmFmZmljU2FmZXR5OiBNYXRoLnJvdW5kKHNpbS5zdGF0ZS5mb290VHJhZmZpY1NhZmV0eSksXG4gICAgICAgIGhhcHBpbmVzczogTWF0aC5yb3VuZChzaW0uc3RhdGUuaGFwcGluZXNzKSxcbiAgICAgICAgdHV0b3JpYWxTdGVwOiBzaW0uc3RhdGUudHV0b3JpYWxTdGVwLFxuICAgICAgICBwcm90ZXN0QWN0aXZlOiBzaW0uc3RhdGUucHJvdGVzdC5hY3RpdmUsXG4gICAgICAgIHRoaXJkUGxhY2VDb3VudDogc2ltLnN0YXRlLnRoaXJkUGxhY2VDb3VudCxcbiAgICAgICAgY2hhcnRlcldvbjogc2ltLnN0YXRlLmNoYXJ0ZXJXb24sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMSkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICBzaW0uc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCk6IHZvaWQge1xuICAgICAgc2ltLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBwbGFjZUJ1aWxkaW5nKGd4OiBudW1iZXIsIGd5OiBudW1iZXIsIHR5cGU6IFRoaXJkUGxhY2VUeXBlKTogYm9vbGVhbiB7XG4gICAgICByZXR1cm4gc2ltLnBsYWNlQnVpbGRpbmcoZ3gsIGd5LCB0eXBlKTtcbiAgICB9LFxuICAgIHRyaWdnZXJQcm90ZXN0KCk6IHZvaWQge1xuICAgICAgc2ltLnRyaWdnZXJQcm90ZXN0KCk7XG4gICAgfSxcbiAgICBkaXNtaXNzTW9kYWwoKTogdm9pZCB7XG4gICAgICB1aS5kaXNtaXNzTW9kYWwoKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdob3ZlcidcbiAgfCAnY2xpY2snXG4gIHwgJ3BsYWNlJ1xuICB8ICdtaWxlc3RvbmUnXG4gIHwgJ3R1dG9yaWFsX2RvbmUnXG4gIHwgJ3Byb3Rlc3QnXG4gIHwgJ2luY29tZSc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9wbGF6YS5tcDMnLFxuICBob3ZlcjogJ2Fzc2V0cy9hdWRpby9ob3Zlci53YXYnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9jbGljay53YXYnLFxuICBwbGFjZTogJ2Fzc2V0cy9hdWRpby9wbGFjZS53YXYnLFxuICBtaWxlc3RvbmU6ICdhc3NldHMvYXVkaW8vbWlsZXN0b25lLndhdicsXG4gIHR1dG9yaWFsX2RvbmU6ICdhc3NldHMvYXVkaW8vdHV0b3JpYWxfZG9uZS53YXYnLFxuICBwcm90ZXN0OiAnYXNzZXRzL2F1ZGlvL3Byb3Rlc3Qud2F2JyxcbiAgaW5jb21lOiAnYXNzZXRzL2F1ZGlvL2luY29tZS53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFBsYXphQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd0aGlyZF9wbGFjZV9wbGF6YV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoVFJBQ0tTKTtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEF1ZGlvIGRlY29kZSBjYW4gd2FpdCB1bnRpbCBmaXJzdCBnZXN0dXJlIGluIHN0cmljdCBicm93c2Vyc1xuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5tYW5hZ2VyLnVubG9jaygpLnRoZW4oYXN5bmMgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgICBhd2FpdCB0aGlzLnByZWxvYWQoKTtcbiAgICAgIH1cbiAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwbGF5U2Z4KGtleTogU2Z4S2V5LCByYXRlID0gMS4wKTogdm9pZCB7XG4gICAgY29uc3Qgaml0dGVyID0ga2V5ID09PSAnaG92ZXInID8gMC4wNiA6IGtleSA9PT0gJ3BsYWNlJyA/IDAuMDQgOiAwO1xuICAgIGNvbnN0IG1pbkdhcE1zID0ga2V5ID09PSAnaG92ZXInID8gNzUgOiA0MDtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgcmF0ZSwgaml0dGVyLCBtaW5HYXBNcyB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHsgQnVpbGRpbmdEZWYsIEJ1aWxkaW5nVHlwZSwgQ29uY2VwdENhcmQsIFRoaXJkUGxhY2VUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHUklEX1NJWkUgPSA4O1xuXG5leHBvcnQgY29uc3QgVEhJUkRfUExBQ0VfT1JERVI6IFRoaXJkUGxhY2VUeXBlW10gPSBbXG4gICdsaWJyYXJ5JyxcbiAgJ3BhcmsnLFxuICAndHJhbnNpdF9zdG9wJyxcbiAgJ2NvbW11bml0eV9jZW50ZXInLFxuICAnbmlnaHRfbWFya2V0Jyxcbl07XG5cbmV4cG9ydCBjb25zdCBCVUlMRElOR19ERUZTOiBSZWNvcmQ8QnVpbGRpbmdUeXBlLCBCdWlsZGluZ0RlZj4gPSB7XG4gIGhvbWU6IHtcbiAgICBpZDogJ2hvbWUnLFxuICAgIG5hbWU6ICdOZWlnaGJvcmhvb2QgSG9tZScsXG4gICAgc2hvcnROYW1lOiAnSG9tZScsXG4gICAgcGxhY2VDYXRlZ29yeTogJ0ZpcnN0IFBsYWNlJyxcbiAgICBjb3N0OiAwLFxuICAgIGJhc2VUcnVzdDogMCxcbiAgICBiYXNlU2FmZXR5OiAwLFxuICAgIGJhc2VIYXBwaW5lc3M6IDAsXG4gICAgaW5jb21lQm9udXM6IDUsXG4gICAgc3ByaXRlS2V5OiAnYnVpbGRpbmdfaG9tZScsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2hvbWUucG5nJyxcbiAgICBiYXNlV2lkdGhQeDogMjg5LFxuICAgIHN1bW1hcnk6ICdBIHByaXZhdGUgZmFtaWx5IHJlc2lkZW5jZSAoXCJGaXJzdCBQbGFjZVwiKS4gUmVzaWRlbnRzIG5lZWQgd2VsY29taW5nIHB1YmxpYyBzcGFjZXMgbmVhcmJ5IHRvIG1lZXQgbmVpZ2hib3JzLicsXG4gICAgcHJveGltaXR5UnVsZTogJ0dyYW50cyBib251cyBDaXZpYyBUcnVzdCB3aGVuIG5leHQgdG8gTGlicmFyaWVzLCBQYXJrcywgb3IgQ29tbXVuaXR5IENlbnRlcnMuJyxcbiAgICByZWFsV29ybGROb3RlOiAnU29jaW9sb2dpc3QgUmF5IE9sZGVuYnVyZyBjYWxsZWQgaG9tZSBvdXIgXCJGaXJzdCBQbGFjZVwiXHUyMDE0ZXNzZW50aWFsIGZvciByZXN0LCBidXQgbm90IGVub3VnaCBvbiBpdHMgb3duIGZvciBjb21tdW5pdHkgY29ubmVjdGlvbi4nLFxuICB9LFxuICBvZmZpY2U6IHtcbiAgICBpZDogJ29mZmljZScsXG4gICAgbmFtZTogJ05laWdoYm9yaG9vZCBPZmZpY2UnLFxuICAgIHNob3J0TmFtZTogJ09mZmljZScsXG4gICAgcGxhY2VDYXRlZ29yeTogJ1NlY29uZCBQbGFjZScsXG4gICAgY29zdDogMCxcbiAgICBiYXNlVHJ1c3Q6IDAsXG4gICAgYmFzZVNhZmV0eTogMCxcbiAgICBiYXNlSGFwcGluZXNzOiAwLFxuICAgIGluY29tZUJvbnVzOiA4LFxuICAgIHNwcml0ZUtleTogJ2J1aWxkaW5nX29mZmljZScsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL29mZmljZS5wbmcnLFxuICAgIGJhc2VXaWR0aFB4OiAzMTAsXG4gICAgc3VtbWFyeTogJ0EgbG9jYWwgd29ya3BsYWNlIChcIlNlY29uZCBQbGFjZVwiKS4gV2l0aG91dCBuZWFyYnkgcGxhemFzIG9yIHRyYW5zaXQsIHN0cmVldHMgZW1wdHkgb3V0IGFmdGVyIDUgUE0uJyxcbiAgICBwcm94aW1pdHlSdWxlOiAnR3JhbnRzIGJvbnVzIEZvb3QtVHJhZmZpYyBTYWZldHkgd2hlbiBuZXh0IHRvIFRyYW5zaXQgU3RvcHMsIFBhcmtzLCBvciBOaWdodCBNYXJrZXRzLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1dvcmtwbGFjZXMgYXJlIG91ciBcIlNlY29uZCBQbGFjZS5cIiBNaXhpbmcgdGhlbSB3aXRoIHdlbGNvbWluZyBUaGlyZCBQbGFjZXMga2VlcHMgc2lkZXdhbGtzIGxpdmVseSBhbGwgZGF5IGFuZCBldmVuaW5nLicsXG4gIH0sXG4gIGxpYnJhcnk6IHtcbiAgICBpZDogJ2xpYnJhcnknLFxuICAgIG5hbWU6ICdQdWJsaWMgTGlicmFyeScsXG4gICAgc2hvcnROYW1lOiAnTGlicmFyeScsXG4gICAgcGxhY2VDYXRlZ29yeTogJ1RoaXJkIFBsYWNlJyxcbiAgICBjb3N0OiAxMjAsXG4gICAgYmFzZVRydXN0OiAxMixcbiAgICBiYXNlU2FmZXR5OiA3LFxuICAgIGJhc2VIYXBwaW5lc3M6IDksXG4gICAgaW5jb21lQm9udXM6IDYsXG4gICAgc3ByaXRlS2V5OiAnYnVpbGRpbmdfbGlicmFyeScsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2xpYnJhcnkucG5nJyxcbiAgICBiYXNlV2lkdGhQeDogMzIwLFxuICAgIHN1bW1hcnk6ICdGcmVlIGJvb2tzLCBXaS1GaSwgYW5kIHF1aWV0IHN0dWR5IHRhYmxlcyB3aGVyZSBldmVyeW9uZSBpcyB3ZWxjb21lIHdpdGhvdXQgcGF5aW5nIGEgZGltZS4nLFxuICAgIHByb3hpbWl0eVJ1bGU6ICcrNiBDaXZpYyBUcnVzdCAmICs0IFNhZmV0eSBmb3IgZWFjaCBhZGphY2VudCBIb21lIG9yIE9mZmljZS4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdQdWJsaWMgbGlicmFyaWVzIGFyZSBjYWxsZWQgXCJwYWxhY2VzIGZvciB0aGUgcGVvcGxlXCJcdTIwMTR0aGV5IHdlbGNvbWUga2lkcywgc3R1ZGVudHMsIHBhcmVudHMsIGFuZCBzZW5pb3JzIGFzIGVxdWFscy4nLFxuICB9LFxuICBwYXJrOiB7XG4gICAgaWQ6ICdwYXJrJyxcbiAgICBuYW1lOiAnU2hhZGVkIFBhcmsnLFxuICAgIHNob3J0TmFtZTogJ1BhcmsnLFxuICAgIHBsYWNlQ2F0ZWdvcnk6ICdUaGlyZCBQbGFjZScsXG4gICAgY29zdDogOTAsXG4gICAgYmFzZVRydXN0OiA4LFxuICAgIGJhc2VTYWZldHk6IDgsXG4gICAgYmFzZUhhcHBpbmVzczogMTMsXG4gICAgaW5jb21lQm9udXM6IDQsXG4gICAgc3ByaXRlS2V5OiAnYnVpbGRpbmdfcGFyaycsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3BhcmsucG5nJyxcbiAgICBiYXNlV2lkdGhQeDogMzE4LFxuICAgIHN1bW1hcnk6ICdDb29sIHNoYWRlIHRyZWVzLCBiZW5jaGVzLCBhbmQgZmxvd2VyYmVkcyB0aGF0IGludml0ZSBjYXN1YWwgY2hhdHMgYW5kIGxvd2VyIG5laWdoYm9yaG9vZCBzdHJlc3MuJyxcbiAgICBwcm94aW1pdHlSdWxlOiAnKzUgSGFwcGluZXNzICYgKzQgU2FmZXR5IGZvciBlYWNoIGFkamFjZW50IEhvbWUsIE9mZmljZSwgb3IgUm9hZC4nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdFdmVuIGEgc21hbGwgXCJwb2NrZXQgcGFya1wiIGNvb2xzIGNpdHkgc3RyZWV0cywgYm9vc3RzIG1lbnRhbCBoZWFsdGgsIGFuZCBnaXZlcyBuZWlnaGJvcnMgYSBuYXR1cmFsIHBsYWNlIHRvIHNheSBoZWxsby4nLFxuICB9LFxuICB0cmFuc2l0X3N0b3A6IHtcbiAgICBpZDogJ3RyYW5zaXRfc3RvcCcsXG4gICAgbmFtZTogJ1RyYW5zaXQgU3RvcCcsXG4gICAgc2hvcnROYW1lOiAnVHJhbnNpdCcsXG4gICAgcGxhY2VDYXRlZ29yeTogJ1RoaXJkIFBsYWNlJyxcbiAgICBjb3N0OiAxMTAsXG4gICAgYmFzZVRydXN0OiA3LFxuICAgIGJhc2VTYWZldHk6IDE1LFxuICAgIGJhc2VIYXBwaW5lc3M6IDgsXG4gICAgaW5jb21lQm9udXM6IDgsXG4gICAgc3ByaXRlS2V5OiAnYnVpbGRpbmdfdHJhbnNpdF9zdG9wJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvdHJhbnNpdF9zdG9wLnBuZycsXG4gICAgYmFzZVdpZHRoUHg6IDMyMCxcbiAgICBzdW1tYXJ5OiAnQSBzaGVsdGVyZWQgYnVzICYgYmlrZSBwYXZpbGlvbiB0aGF0IGJyaW5ncyBzdGVhZHkgZm9vdCB0cmFmZmljIGFuZCBtYWtlcyBzdHJlZXRzIHdhbGthYmxlIGZvciBhbGwgYWdlcy4nLFxuICAgIHByb3hpbWl0eVJ1bGU6ICcrNiBTYWZldHkgJiArNCBUcnVzdCB3aGVuIG5leHQgdG8gUm9hZHMsIE9mZmljZXMsIG9yIEhvbWVzLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1VyYmFuIHBsYW5uZXIgSmFuZSBKYWNvYnMgY2FsbGVkIHN0ZWFkeSBzaWRld2FsayB3YWxrZXJzIFwiZXllcyBvbiB0aGUgc3RyZWV0XCJcdTIwMTRhY3RpdmUgdHJhbnNpdCBzdG9wcyBtYWtlIGJsb2NrcyBmZWVsIHNhZmVyLicsXG4gIH0sXG4gIGNvbW11bml0eV9jZW50ZXI6IHtcbiAgICBpZDogJ2NvbW11bml0eV9jZW50ZXInLFxuICAgIG5hbWU6ICdDb21tdW5pdHkgQ2VudGVyJyxcbiAgICBzaG9ydE5hbWU6ICdDb21tLiBDZW50ZXInLFxuICAgIHBsYWNlQ2F0ZWdvcnk6ICdUaGlyZCBQbGFjZScsXG4gICAgY29zdDogMTYwLFxuICAgIGJhc2VUcnVzdDogMTYsXG4gICAgYmFzZVNhZmV0eTogOSxcbiAgICBiYXNlSGFwcGluZXNzOiAxNSxcbiAgICBpbmNvbWVCb251czogMTAsXG4gICAgc3ByaXRlS2V5OiAnYnVpbGRpbmdfY29tbXVuaXR5X2NlbnRlcicsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NvbW11bml0eV9jZW50ZXIucG5nJyxcbiAgICBiYXNlV2lkdGhQeDogMzIwLFxuICAgIHN1bW1hcnk6ICdBZnRlci1zY2hvb2wgYXJ0LCB0b3duIGhhbGxzLCBhbmQgbmVpZ2hib3Job29kIHBvdGx1Y2tzIHRoYXQgYnVpbGQgbGFzdGluZyBjaXZpYyB0cnVzdC4nLFxuICAgIHByb3hpbWl0eVJ1bGU6ICcrNyBUcnVzdCAmICs2IEhhcHBpbmVzcyBmb3IgZWFjaCBhZGphY2VudCBIb21lIG9yIG90aGVyIFRoaXJkIFBsYWNlLicsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1NoYXJlZCBjb21tdW5pdHkgY2VudGVycyBidWlsZCBcInNvY2lhbCBjYXBpdGFsXCJcdTIwMTR0aGUgdHJ1c3QgYW5kIHRlYW13b3JrIG5laWdoYm9ycyByZWx5IG9uIGR1cmluZyBib3RoIGNlbGVicmF0aW9ucyBhbmQgZW1lcmdlbmNpZXMuJyxcbiAgfSxcbiAgbmlnaHRfbWFya2V0OiB7XG4gICAgaWQ6ICduaWdodF9tYXJrZXQnLFxuICAgIG5hbWU6ICdOaWdodCBNYXJrZXQgJiBDYWZlJyxcbiAgICBzaG9ydE5hbWU6ICdOaWdodCBNYXJrZXQnLFxuICAgIHBsYWNlQ2F0ZWdvcnk6ICdUaGlyZCBQbGFjZScsXG4gICAgY29zdDogMTQwLFxuICAgIGJhc2VUcnVzdDogMTEsXG4gICAgYmFzZVNhZmV0eTogMTMsXG4gICAgYmFzZUhhcHBpbmVzczogMTMsXG4gICAgaW5jb21lQm9udXM6IDIyLFxuICAgIHNwcml0ZUtleTogJ2J1aWxkaW5nX25pZ2h0X21hcmtldCcsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL25pZ2h0X21hcmtldC5wbmcnLFxuICAgIGJhc2VXaWR0aFB4OiAzMTgsXG4gICAgc3VtbWFyeTogJ1N0cmluZy1saXQgZm9vZCBzdGFsbHMgYW5kIHBhdGlvIHRhYmxlcyB0aGF0IGtlZXAgcGxhemFzIHdhcm0sIGxpdmVseSwgYW5kIGVjb25vbWljYWxseSB2aWJyYW50IGFmdGVyIHN1bnNldC4nLFxuICAgIHByb3hpbWl0eVJ1bGU6ICcrNiBTYWZldHkgJiArNSBUcnVzdCBmb3IgZWFjaCBhZGphY2VudCBPZmZpY2Ugb3IgVGhpcmQgUGxhY2UsIHBsdXMgKyQyMiBibG9jayBpbmNvbWUhJyxcbiAgICByZWFsV29ybGROb3RlOiAnRXZlbmluZyBtYXJrZXRzIGFuZCBzaWRld2FsayBjYWZlcyBzdXBwb3J0IGxvY2FsIHNtYWxsIGJ1c2luZXNzZXMgd2hpbGUgbGlnaHRpbmcgdXAgcGxhemFzIHNvIGZhbWlsaWVzIGZlZWwgc2FmZSB3YWxraW5nIGF0IG5pZ2h0LicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9DQVJEUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdENhcmQ+ID0ge1xuICBpbnRyb19wbGFjZXM6IHtcbiAgICBpZDogJ2ludHJvX3BsYWNlcycsXG4gICAgdGFnOiAnV2VsY29tZSBcdTIwMjIgVXJiYW4gU29jaW9sb2d5IDEwMScsXG4gICAgdGl0bGU6ICdGaXJzdCwgU2Vjb25kICYgVGhpcmQgUGxhY2VzJyxcbiAgICBib2R5OlxuICAgICAgJ1JpZ2h0IG5vdywgdGhpcyBuZWlnaGJvcmhvb2Qgb25seSBoYXMgRmlyc3QgUGxhY2VzIChwcml2YXRlIEhvbWVzKSBhbmQgU2Vjb25kIFBsYWNlcyAoV29yay9PZmZpY2VzKS4gV2l0aG91dCBzaGFyZWQgcHVibGljIHNwYWNlcywgbmVpZ2hib3JzIHN0YXkgc3RyYW5nZXJzIGFuZCBzdHJlZXRzIGZlZWwgZ3JheS4nLFxuICAgIHRpcDpcbiAgICAgICdZb3VyIGZpcnN0IG1pc3Npb246IHBsYWNlIDEgUHVibGljIExpYnJhcnkgYW5kIDEgU2hhZGVkIFBhcmsgb24gZW1wdHkgbG90cyBuZWFyIEhvbWVzIG9yIE9mZmljZXMgdG8gc3BhcmsgQ2l2aWMgVHJ1c3QhJyxcbiAgICBidXR0b25MYWJlbDogJ1N0YXJ0IEJ1aWxkaW5nJyxcbiAgfSxcbiAgdHV0b3JpYWxfY29tcGxldGU6IHtcbiAgICBpZDogJ3R1dG9yaWFsX2NvbXBsZXRlJyxcbiAgICB0YWc6ICdUdXRvcmlhbCBDb21wbGV0ZSEnLFxuICAgIHRpdGxlOiAnVGhlIEJsb2NrIElzIENvbWluZyBBbGl2ZSEnLFxuICAgIGJvZHk6XG4gICAgICAnQXdlc29tZSB3b3JrISBZb3VyIExpYnJhcnkgYW5kIFNoYWRlZCBQYXJrIGFscmVhZHkgYnJvdWdodCB3YXJtIGNvbG9yIGFuZCB3YWxrZXJzIGJhY2sgdG8gdGhlIHNpZGV3YWxrcy4gWW91IGhhdmUgbm93IHVubG9ja2VkIHRoZSBmdWxsIHRvb2xraXQ6IFRyYW5zaXQgU3RvcHMsIENvbW11bml0eSBDZW50ZXJzLCBhbmQgTmlnaHQgTWFya2V0cyEnLFxuICAgIHRpcDpcbiAgICAgICdOZWlnaGJvcmhvb2QgR29hbDogUmVhY2ggODAlIENpdmljIFRydXN0IGFuZCA4MCUgRm9vdC1UcmFmZmljIFNhZmV0eSB0byBlYXJuIHRoZSBUaHJpdmluZyBDb21tdW5pdHkgQ2hhcnRlci4gV2F0Y2ggSGFwcGluZXNzXHUyMDE0aWYgaXQgZHJvcHMgYmVsb3cgMzUlLCByZXNpZGVudHMgbWF5IHByb3Rlc3QhJyxcbiAgICBidXR0b25MYWJlbDogJ0tlZXAgUmV2aXRhbGl6aW5nJyxcbiAgfSxcbiAgcHJveGltaXR5X2JvbnVzOiB7XG4gICAgaWQ6ICdwcm94aW1pdHlfYm9udXMnLFxuICAgIHRhZzogJ0NvbmNlcHQgXHUyMDIyIE1peGVkLVVzZSBQcm94aW1pdHknLFxuICAgIHRpdGxlOiAnV2Fsa2FibGUgTmVpZ2hib3JzIE11bHRpcGx5IFRydXN0IScsXG4gICAgYm9keTpcbiAgICAgICdXaGVuIGEgVGhpcmQgUGxhY2Ugc2l0cyByaWdodCBuZXh0IHRvIEhvbWVzIG9yIE9mZmljZXMsIHBlb3BsZSBjYW4gd2FsayB0aGVyZSBpbiBtaW51dGVzIGluc3RlYWQgb2YgZHJpdmluZyBhY3Jvc3MgdG93bi4gVGhhdCBlYXN5IGFjY2VzcyBjcmVhdGVzIGEgUHJveGltaXR5IEJvbnVzIScsXG4gICAgdGlwOlxuICAgICAgJ1JlYWwtV29ybGQgTGluazogQ2l0eSBwbGFubmVycyBjYWxsIHRoaXMgXCJtaXhlZC11c2UgZGVzaWduXCJcdTIwMTRwdXR0aW5nIHBhcmtzLCBsaWJyYXJpZXMsIGFuZCBjYWZlcyB3aXRoaW4gYSBzaG9ydCB3YWxrIG9mIGRhaWx5IGxpZmUuJyxcbiAgICBidXR0b25MYWJlbDogJ05pY2UhJyxcbiAgfSxcbiAgdHJhbnNpdF9zdG9wOiB7XG4gICAgaWQ6ICd0cmFuc2l0X3N0b3AnLFxuICAgIHRhZzogJ05ldyBUaGlyZCBQbGFjZSBcdTIwMjIgV2Fsa2FiaWxpdHknLFxuICAgIHRpdGxlOiAnVHJhbnNpdCBTdG9wICYgXCJFeWVzIG9uIHRoZSBTdHJlZXRcIicsXG4gICAgYm9keTpcbiAgICAgICdBIHNoZWx0ZXJlZCBUcmFuc2l0IFN0b3Agd2l0aCBiaWtlIHJhY2tzIGFuZCBiZW5jaGVzIGludml0ZXMgcGVvcGxlIG9mIGFsbCBhZ2VzIHRvIHdhbGsgdGhlIGJsb2NrLiBCdXN5IHNpZGV3YWxrcyBuYXR1cmFsbHkgZGV0ZXIgY3JpbWUgYW5kIGJvb3N0IEZvb3QtVHJhZmZpYyBTYWZldHkuJyxcbiAgICB0aXA6XG4gICAgICAnUGxhY2VtZW50IFRpcDogUGxhY2UgVHJhbnNpdCBTdG9wcyBuZXh0IHRvIFJvYWRzLCBPZmZpY2VzLCBvciBIb21lcyBmb3IgdGhlIGJpZ2dlc3QgU2FmZXR5IGJvb3N0IScsXG4gICAgYnV0dG9uTGFiZWw6ICdHb3QgSXQnLFxuICB9LFxuICBjb21tdW5pdHlfY2VudGVyOiB7XG4gICAgaWQ6ICdjb21tdW5pdHlfY2VudGVyJyxcbiAgICB0YWc6ICdOZXcgVGhpcmQgUGxhY2UgXHUyMDIyIFNvY2lhbCBDYXBpdGFsJyxcbiAgICB0aXRsZTogJ0NvbW11bml0eSBDZW50ZXIgJiBDaXZpYyBCZWxvbmdpbmcnLFxuICAgIGJvZHk6XG4gICAgICAnQ29tbXVuaXR5IENlbnRlcnMgaG9zdCB5b3V0aCBjbHVicywgd29ya3Nob3BzLCBhbmQgdG93biBtZWV0aW5ncy4gVGhleSBidWlsZCBcInNvY2lhbCBjYXBpdGFsXCJcdTIwMTR0aGUgZXZlcnlkYXkgdHJ1c3QgdGhhdCBoZWxwcyBhIG5laWdoYm9yaG9vZCBzb2x2ZSBwcm9ibGVtcyB0b2dldGhlci4nLFxuICAgIHRpcDpcbiAgICAgICdQbGFjZW1lbnQgVGlwOiBDbHVzdGVyIGEgQ29tbXVuaXR5IENlbnRlciBuZWFyIEhvbWVzIG9yIG90aGVyIFRoaXJkIFBsYWNlcyB0byBjcmVhdGUgYSB0aHJpdmluZyBjaXZpYyBodWIhJyxcbiAgICBidXR0b25MYWJlbDogJ0dvdCBJdCcsXG4gIH0sXG4gIG5pZ2h0X21hcmtldDoge1xuICAgIGlkOiAnbmlnaHRfbWFya2V0JyxcbiAgICB0YWc6ICdOZXcgVGhpcmQgUGxhY2UgXHUyMDIyIEV2ZW5pbmcgVml0YWxpdHknLFxuICAgIHRpdGxlOiAnTmlnaHQgTWFya2V0ICYgTG9jYWwgRWNvbm9teScsXG4gICAgYm9keTpcbiAgICAgICdXYXJtIHN0cmluZyBsaWdodHMsIGFmZm9yZGFibGUgZm9vZCBzdGFsbHMsIGFuZCBvdXRkb29yIHNlYXRpbmcga2VlcCBwbGF6YXMgbGl2ZWx5IGFmdGVyIG9mZmljZXMgY2xvc2VcdTIwMTRyYWlzaW5nIGJvdGggU2FmZXR5IGFuZCBwZXJpb2RpYyBDb21tdW5pdHkgRnVuZGluZyAoKyQyMikhJyxcbiAgICB0aXA6XG4gICAgICAnUGxhY2VtZW50IFRpcDogUHV0IE5pZ2h0IE1hcmtldHMgbmVhciBPZmZpY2VzIG9yIFBhcmtzIHRvIHR1cm4gcXVpZXQgZXZlbmluZyBibG9ja3MgaW50byBidXN0bGluZyBwbGF6YXMuJyxcbiAgICBidXR0b25MYWJlbDogJ0dvdCBJdCcsXG4gIH0sXG4gIHByb3Rlc3RfdHJpZ2dlcmVkOiB7XG4gICAgaWQ6ICdwcm90ZXN0X3RyaWdnZXJlZCcsXG4gICAgdGFnOiAnTmVpZ2hib3Job29kIEFsZXJ0IFx1MjAyMiBDaXZpYyBWb2ljZScsXG4gICAgaXNBbGVydDogdHJ1ZSxcbiAgICB0aXRsZTogJ1Jlc2lkZW50IFByb3Rlc3Qgb24gdGhlIEF2ZW51ZSEnLFxuICAgIGJvZHk6XG4gICAgICAnTmVpZ2hib3Job29kIEhhcHBpbmVzcyBkcm9wcGVkIGJlbG93IDM1JSEgRnJ1c3RyYXRlZCByZXNpZGVudHMgYXJlIGdhdGhlcmluZyBvbiB0aGUgc3RyZWV0IHdpdGggc2lnbnMsIHNsb3dpbmcgcGVkZXN0cmlhbiB0cmFmZmljIGFuZCByZWR1Y2luZyBjb21tdW5pdHkgaW5jb21lIHVudGlsIHRoZWlyIG5lZWRzIGFyZSBoZWFyZC4nLFxuICAgIHRpcDpcbiAgICAgICdIb3cgdG8gUmVzb2x2ZTogTGlzdGVuIHRvIHRoZSBjb21tdW5pdHkhIFBsYWNlIGEgU2hhZGVkIFBhcmssIFB1YmxpYyBMaWJyYXJ5LCBvciBDb21tdW5pdHkgQ2VudGVyIHRvIHJhaXNlIEhhcHBpbmVzcyBhYm92ZSA0NSUgYW5kIHBlYWNlZnVsbHkgcmVzb2x2ZSB0aGUgcHJvdGVzdC4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnQWRkcmVzcyBDb25jZXJucycsXG4gIH0sXG4gIHByb3Rlc3RfcmVzb2x2ZWQ6IHtcbiAgICBpZDogJ3Byb3Rlc3RfcmVzb2x2ZWQnLFxuICAgIHRhZzogJ0NpdmljIEJyZWFrdGhyb3VnaCEnLFxuICAgIHRpdGxlOiAnUmVzaWRlbnRzIEhlYXJkIFx1MjAxNCBQcm90ZXN0IFJlc29sdmVkIScsXG4gICAgYm9keTpcbiAgICAgICdCeSBpbnZlc3RpbmcgaW4gd2VsY29taW5nIHB1YmxpYyBzcGFjZXMsIHlvdSBzaG93ZWQgcmVzaWRlbnRzIHRoZWlyIHZvaWNlcyBtYXR0ZXIuIFRoZSByb2FkYmxvY2sgaGFzIGNsZWFyZWQsIHdhbGtlcnMgYXJlIHNtaWxpbmcsIGFuZCBDaXZpYyBUcnVzdCBqdW1wZWQgKzUlIScsXG4gICAgdGlwOlxuICAgICAgJ1JlYWwtV29ybGQgTGluazogSW4gaGVhbHRoeSBkZW1vY3JhY2llcywgY2l2aWMgZmVlZGJhY2sgaGVscHMgY2l0aWVzIGRpc2NvdmVyIHdoZXJlIHBhcmtzLCB0cmFuc2l0LCBhbmQgbGlicmFyaWVzIGFyZSBuZWVkZWQgbW9zdC4nLFxuICAgIGJ1dHRvbkxhYmVsOiAnQ2VsZWJyYXRlIScsXG4gIH0sXG4gIGNoYXJ0ZXJfd29uOiB7XG4gICAgaWQ6ICdjaGFydGVyX3dvbicsXG4gICAgdGFnOiAnTWlsZXN0b25lIEFjaGlldmVkIScsXG4gICAgdGl0bGU6ICdUaHJpdmluZyBDb21tdW5pdHkgQ2hhcnRlciBFYXJuZWQhJyxcbiAgICBib2R5OlxuICAgICAgJ0NvbmdyYXR1bGF0aW9ucywgVXJiYW4gU29jaW9sb2dpc3QhIFlvdXIgbmVpZ2hib3Job29kIHJlYWNoZWQgODAlIENpdmljIFRydXN0IGFuZCA4MCUgRm9vdC1UcmFmZmljIFNhZmV0eS4gV2FybSBzdW5saXQgcGxhemFzLCBsaXZlbHkgc2lkZXdhbGtzLCBhbmQgd2VsY29taW5nIFRoaXJkIFBsYWNlcyBoYXZlIHRyYW5zZm9ybWVkIHRoZSBibG9jay4nLFxuICAgIHRpcDpcbiAgICAgICdZb3UgY2FuIGtlZXAgZGVzaWduaW5nIHlvdXIgZHJlYW0gbmVpZ2hib3Job29kIGluIFNhbmRib3ggTW9kZSwgb3Igc3RhcnQgYSBmcmVzaCBibG9jayBhbnl0aW1lIScsXG4gICAgYnV0dG9uTGFiZWw6ICdLZWVwIERlc2lnbmluZycsXG4gIH0sXG59O1xuXG5leHBvcnQgaW50ZXJmYWNlIEdsb3NzYXJ5RW50cnkge1xuICB0ZXJtOiBzdHJpbmc7XG4gIGRlZmluaXRpb246IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0VOVFJJRVM6IEdsb3NzYXJ5RW50cnlbXSA9IFtcbiAge1xuICAgIHRlcm06ICdGaXJzdCBQbGFjZSAoSG9tZSknLFxuICAgIGRlZmluaXRpb246ICdZb3VyIHByaXZhdGUgbGl2aW5nIHNwYWNlIHdoZXJlIHlvdSByZXN0IHdpdGggZmFtaWx5IG9yIHJvb21tYXRlcy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1NlY29uZCBQbGFjZSAoV29yayAvIFNjaG9vbCknLFxuICAgIGRlZmluaXRpb246ICdPZmZpY2VzIGFuZCB3b3JrcGxhY2VzIHdoZXJlIHBlb3BsZSBzcGVuZCBwcm9kdWN0aXZlIGhvdXJzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnVGhpcmQgUGxhY2UgKENvbW11bml0eSBTcGFjZXMpJyxcbiAgICBkZWZpbml0aW9uOiAnV2VsY29taW5nLCBsb3ctY29zdCBwdWJsaWMgaGFuZ291dHNcdTIwMTRsaWtlIGxpYnJhcmllcywgcGFya3MsIGNhZmVzLCBhbmQgcGxhemFzXHUyMDE0d2hlcmUgbmVpZ2hib3JzIG1lZXQgYXMgZXF1YWxzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQ2l2aWMgVHJ1c3QnLFxuICAgIGRlZmluaXRpb246ICdIb3cgbXVjaCBuZWlnaGJvcnMgZmVlbCB0aGV5IGNhbiByZWx5IG9uIGVhY2ggb3RoZXIgYW5kIHRoZWlyIGNvbW11bml0eS4gTG93IHRydXN0IG1ha2VzIHN0cmVldHMgZmVlbCBncmF5IGFuZCBpc29sYXRlZC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0Zvb3QtVHJhZmZpYyBTYWZldHkgKFwiRXllcyBvbiB0aGUgU3RyZWV0XCIpJyxcbiAgICBkZWZpbml0aW9uOiAnV2hlbiBzaWRld2Fsa3MgYXJlIGJ1c3kgd2l0aCB3YWxrZXJzLCBjb21tdXRlcnMsIGFuZCBzaG9wcGVycywgc3RyZWV0cyBuYXR1cmFsbHkgZmVlbCBzYWZlciBhbmQgZnJpZW5kbGllci4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ01peGVkLVVzZSBQcm94aW1pdHknLFxuICAgIGRlZmluaXRpb246ICdQbGFjaW5nIFRoaXJkIFBsYWNlcyByaWdodCBuZXh0IHRvIEhvbWVzIGFuZCBPZmZpY2VzIHNvIGV2ZXJ5b25lIGNhbiB3YWxrIHRoZXJlIGVhc2lseVx1MjAxNGVhcm5pbmcgYm9udXMgVHJ1c3QgJiBTYWZldHkhJyxcbiAgfSxcbl07XG5cbi8qKlxuICogOHg4IFN0YXJ0ZXIgTmVpZ2hib3Job29kIE1hcDpcbiAqICdSJyA9IFJvYWQvU2lkZXdhbGtcbiAqICdIJyA9IEhvbWUgKEZpcnN0IFBsYWNlKVxuICogJ08nID0gT2ZmaWNlIChTZWNvbmQgUGxhY2UpXG4gKiAnLicgPSBFbXB0eSBCdWlsZGFibGUgTG90XG4gKi9cbmV4cG9ydCBjb25zdCBTVEFSVEVSX0dSSURfTUFQOiBzdHJpbmdbXSA9IFtcbiAgJy4uSC5SLi5PJyxcbiAgJy5ILi5SLk8uJyxcbiAgJy4uLi5SLi4uJyxcbiAgJ1JSUlJSUlJSJyxcbiAgJy4uLlIuLi4uJyxcbiAgJy5ILlIuLk8uJyxcbiAgJy4uSFIuLi4uJyxcbiAgJy4uLlIuLi4uJyxcbl07XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7XG4gIEJVSUxESU5HX0RFRlMsXG4gIENPTkNFUFRfQ0FSRFMsXG4gIEdSSURfU0laRSxcbiAgU1RBUlRFUl9HUklEX01BUCxcbiAgVEhJUkRfUExBQ0VfT1JERVIsXG59IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQge1xuICBCdWlsZGluZ1R5cGUsXG4gIENvbmNlcHRDYXJkLFxuICBOZWlnaGJvcmhvb2RTdGF0ZSxcbiAgUHJveGltaXR5UmVzdWx0LFxuICBUaGlyZFBsYWNlVHlwZSxcbiAgVGlsZURhdGEsXG4gIFRvb2xNb2RlLFxuICBUdXRvcmlhbFN0ZXAsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBJTkNPTUVfSU5URVJWQUxfU0VDID0gODtcblxuZXhwb3J0IGludGVyZmFjZSBQbGFjZW1lbnRFdmVudCB7XG4gIGd4OiBudW1iZXI7XG4gIGd5OiBudW1iZXI7XG4gIHR5cGU6IFRoaXJkUGxhY2VUeXBlO1xuICBjb3N0OiBudW1iZXI7XG4gIHByb3hpbWl0eTogUHJveGltaXR5UmVzdWx0O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIERlbW9saXNoRXZlbnQge1xuICBneDogbnVtYmVyO1xuICBneTogbnVtYmVyO1xuICByZWZ1bmQ6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIE5laWdoYm9yaG9vZFNpbXVsYXRpb24gZXh0ZW5kcyBFdmVudEVtaXR0ZXIge1xuICBwdWJsaWMgZ3JpZDogVGlsZURhdGFbXVtdID0gW107XG4gIHB1YmxpYyBzdGF0ZTogTmVpZ2hib3Job29kU3RhdGU7XG4gIHByaXZhdGUgaW5jb21lVGltZXIgPSAwO1xuICBwcml2YXRlIHRpbWVTaW5jZUxhc3RCdWlsZCA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5jcmVhdGVJbml0aWFsU3RhdGUoKTtcbiAgICB0aGlzLmJ1aWxkU3RhcnRlckdyaWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSW5pdGlhbFN0YXRlKCk6IE5laWdoYm9yaG9vZFN0YXRlIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgYnVkZ2V0OiA1NTAsXG4gICAgICBjaXZpY1RydXN0OiAzMixcbiAgICAgIGZvb3RUcmFmZmljU2FmZXR5OiAzMCxcbiAgICAgIGhhcHBpbmVzczogNDIsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGluY29tZVJhdGU6IDQ1LFxuICAgICAgaW5jb21lUHJvZ3Jlc3M6IDAsXG4gICAgICB0dXRvcmlhbFN0ZXA6ICdpbnRybycsXG4gICAgICBzZWxlY3RlZFRvb2w6ICdsaWJyYXJ5JyxcbiAgICAgIHByb3Rlc3Q6IHtcbiAgICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgICAgZ3g6IDMsXG4gICAgICAgIGd5OiAzLFxuICAgICAgICBlbGFwc2VkOiAwLFxuICAgICAgICBjb29sZG93bjogMCxcbiAgICAgICAgY291bnQ6IDAsXG4gICAgICB9LFxuICAgICAgY2hhcnRlcldvbjogZmFsc2UsXG4gICAgICB0aGlyZFBsYWNlQ291bnQ6IDAsXG4gICAgICBzZWVuQ29uY2VwdHM6IFtdLFxuICAgICAgZWxhcHNlZFNlY29uZHM6IDAsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldChzdGFydFBsYXlpbmcgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZSgpO1xuICAgIHRoaXMuaW5jb21lVGltZXIgPSAwO1xuICAgIHRoaXMudGltZVNpbmNlTGFzdEJ1aWxkID0gMDtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnVpbGRTdGFydGVyR3JpZCgpO1xuICAgIHRoaXMucmVjb21wdXRlSW5jb21lUmF0ZSgpO1xuICAgIGlmIChzdGFydFBsYXlpbmcpIHtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZW1pdCgncmVzZXQnKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFN0YXJ0ZXJHcmlkKCk6IHZvaWQge1xuICAgIHRoaXMuZ3JpZCA9IFtdO1xuICAgIGZvciAobGV0IGd5ID0gMDsgZ3kgPCBHUklEX1NJWkU7IGd5KyspIHtcbiAgICAgIGNvbnN0IHJvdzogVGlsZURhdGFbXSA9IFtdO1xuICAgICAgY29uc3Qgcm93U3RyID0gU1RBUlRFUl9HUklEX01BUFtneV0gPz8gJy4uLi4uLi4uJztcbiAgICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPCBHUklEX1NJWkU7IGd4KyspIHtcbiAgICAgICAgY29uc3QgY2ggPSByb3dTdHJbZ3hdID8/ICcuJztcbiAgICAgICAgaWYgKGNoID09PSAnUicpIHtcbiAgICAgICAgICByb3cucHVzaCh7IGd4LCBneSwga2luZDogJ3JvYWQnLCBidWlsZGluZzogbnVsbCwgc3RhcnRlcjogdHJ1ZSwgcGxhY2VkQXQ6IDAgfSk7XG4gICAgICAgIH0gZWxzZSBpZiAoY2ggPT09ICdIJykge1xuICAgICAgICAgIHJvdy5wdXNoKHsgZ3gsIGd5LCBraW5kOiAnYnVpbGRpbmcnLCBidWlsZGluZzogJ2hvbWUnLCBzdGFydGVyOiB0cnVlLCBwbGFjZWRBdDogMCB9KTtcbiAgICAgICAgfSBlbHNlIGlmIChjaCA9PT0gJ08nKSB7XG4gICAgICAgICAgcm93LnB1c2goeyBneCwgZ3ksIGtpbmQ6ICdidWlsZGluZycsIGJ1aWxkaW5nOiAnb2ZmaWNlJywgc3RhcnRlcjogdHJ1ZSwgcGxhY2VkQXQ6IDAgfSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcm93LnB1c2goeyBneCwgZ3ksIGtpbmQ6ICdlbXB0eScsIGJ1aWxkaW5nOiBudWxsLCBzdGFydGVyOiBmYWxzZSwgcGxhY2VkQXQ6IDAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuZ3JpZC5wdXNoKHJvdyk7XG4gICAgfVxuICAgIHRoaXMucmVjb21wdXRlSW5jb21lUmF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID0gJ3BsYWNlX2xpYnJhcnknO1xuICAgIHRoaXMuc3RhdGUuc2VsZWN0ZWRUb29sID0gJ2xpYnJhcnknO1xuICAgIHRoaXMuZW1pdCgncmVzZXQnKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIG9uTW9kYWxEaXNtaXNzZWQoY29uY2VwdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoY29uY2VwdElkID09PSAnaW50cm9fcGxhY2VzJyAmJiB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9PT0gJ2ludHJvJykge1xuICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPSAncGxhY2VfbGlicmFyeSc7XG4gICAgICB0aGlzLnN0YXRlLnNlbGVjdGVkVG9vbCA9ICdsaWJyYXJ5JztcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHVibGljIGlzUGF1c2VkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLnBhdXNlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc1Rvb2xVbmxvY2tlZCh0b29sOiBUb29sTW9kZSk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHN0ZXAgPSB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcDtcbiAgICBpZiAoc3RlcCA9PT0gJ2RvbmUnKSByZXR1cm4gdHJ1ZTtcbiAgICBpZiAoc3RlcCA9PT0gJ2ludHJvJyB8fCBzdGVwID09PSAncGxhY2VfbGlicmFyeScpIHtcbiAgICAgIHJldHVybiB0b29sID09PSAnbGlicmFyeSc7XG4gICAgfVxuICAgIGlmIChzdGVwID09PSAncGxhY2VfcGFyaycpIHtcbiAgICAgIHJldHVybiB0b29sID09PSAncGFyayc7XG4gICAgfVxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFRvb2wodG9vbDogVG9vbE1vZGUpOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuaXNUb29sVW5sb2NrZWQodG9vbCkpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLnN0YXRlLnNlbGVjdGVkVG9vbCA9IHRvb2w7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcblxuICAgIC8vIEZpcnN0LXRpbWUgZXhwbGFuYXRpb24gcG9wLXVwIGZvciBuZXdseSB1bmxvY2tlZCBUaGlyZCBQbGFjZXNcbiAgICBpZiAoXG4gICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9PT0gJ2RvbmUnICYmXG4gICAgICAodG9vbCA9PT0gJ3RyYW5zaXRfc3RvcCcgfHwgdG9vbCA9PT0gJ2NvbW11bml0eV9jZW50ZXInIHx8IHRvb2wgPT09ICduaWdodF9tYXJrZXQnKVxuICAgICkge1xuICAgICAgdGhpcy5zaG93Q29uY2VwdE9uY2UodG9vbCk7XG4gICAgfVxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGdldFRpbGUoZ3g6IG51bWJlciwgZ3k6IG51bWJlcik6IFRpbGVEYXRhIHwgbnVsbCB7XG4gICAgaWYgKGd4IDwgMCB8fCBneSA8IDAgfHwgZ3ggPj0gR1JJRF9TSVpFIHx8IGd5ID49IEdSSURfU0laRSkgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHRoaXMuZ3JpZFtneV1bZ3hdO1xuICB9XG5cbiAgcHVibGljIGdldE5laWdoYm9ycyhneDogbnVtYmVyLCBneTogbnVtYmVyKTogVGlsZURhdGFbXSB7XG4gICAgY29uc3QgZGlycyA9IFtcbiAgICAgIFsxLCAwXSxcbiAgICAgIFstMSwgMF0sXG4gICAgICBbMCwgMV0sXG4gICAgICBbMCwgLTFdLFxuICAgIF07XG4gICAgY29uc3Qgb3V0OiBUaWxlRGF0YVtdID0gW107XG4gICAgZm9yIChjb25zdCBbZHgsIGR5XSBvZiBkaXJzKSB7XG4gICAgICBjb25zdCB0ID0gdGhpcy5nZXRUaWxlKGd4ICsgZHgsIGd5ICsgZHkpO1xuICAgICAgaWYgKHQpIG91dC5wdXNoKHQpO1xuICAgIH1cbiAgICByZXR1cm4gb3V0O1xuICB9XG5cbiAgcHVibGljIGV2YWx1YXRlUGxhY2VtZW50KGd4OiBudW1iZXIsIGd5OiBudW1iZXIsIHR5cGU6IFRoaXJkUGxhY2VUeXBlKTogUHJveGltaXR5UmVzdWx0IHtcbiAgICBjb25zdCBkZWYgPSBCVUlMRElOR19ERUZTW3R5cGVdO1xuICAgIGxldCB0cnVzdERlbHRhID0gZGVmLmJhc2VUcnVzdDtcbiAgICBsZXQgc2FmZXR5RGVsdGEgPSBkZWYuYmFzZVNhZmV0eTtcbiAgICBsZXQgaGFwcGluZXNzRGVsdGEgPSBkZWYuYmFzZUhhcHBpbmVzcztcbiAgICBjb25zdCBzeW5lcmd5VGlsZXM6IEFycmF5PHsgZ3g6IG51bWJlcjsgZ3k6IG51bWJlcjsgcmVhc29uOiBzdHJpbmcgfT4gPSBbXTtcblxuICAgIGNvbnN0IG5laWdoYm9ycyA9IHRoaXMuZ2V0TmVpZ2hib3JzKGd4LCBneSk7XG4gICAgZm9yIChjb25zdCBuIG9mIG5laWdoYm9ycykge1xuICAgICAgaWYgKHR5cGUgPT09ICdsaWJyYXJ5Jykge1xuICAgICAgICBpZiAobi5idWlsZGluZyA9PT0gJ2hvbWUnIHx8IG4uYnVpbGRpbmcgPT09ICdvZmZpY2UnKSB7XG4gICAgICAgICAgdHJ1c3REZWx0YSArPSA2O1xuICAgICAgICAgIHNhZmV0eURlbHRhICs9IDQ7XG4gICAgICAgICAgc3luZXJneVRpbGVzLnB1c2goeyBneDogbi5neCwgZ3k6IG4uZ3ksIHJlYXNvbjogJ1dhbGthYmxlIEFjY2VzcycgfSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodHlwZSA9PT0gJ3BhcmsnKSB7XG4gICAgICAgIGlmIChuLmJ1aWxkaW5nID09PSAnaG9tZScgfHwgbi5idWlsZGluZyA9PT0gJ29mZmljZScpIHtcbiAgICAgICAgICBoYXBwaW5lc3NEZWx0YSArPSA1O1xuICAgICAgICAgIHNhZmV0eURlbHRhICs9IDQ7XG4gICAgICAgICAgc3luZXJneVRpbGVzLnB1c2goeyBneDogbi5neCwgZ3k6IG4uZ3ksIHJlYXNvbjogJ1NoYWRlZCBSZWxpZWYnIH0pO1xuICAgICAgICB9IGVsc2UgaWYgKG4ua2luZCA9PT0gJ3JvYWQnKSB7XG4gICAgICAgICAgc2FmZXR5RGVsdGEgKz0gMztcbiAgICAgICAgICBoYXBwaW5lc3NEZWx0YSArPSAyO1xuICAgICAgICAgIHN5bmVyZ3lUaWxlcy5wdXNoKHsgZ3g6IG4uZ3gsIGd5OiBuLmd5LCByZWFzb246ICdHcmVlbiBTdHJlZXQnIH0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHR5cGUgPT09ICd0cmFuc2l0X3N0b3AnKSB7XG4gICAgICAgIGlmIChuLmtpbmQgPT09ICdyb2FkJykge1xuICAgICAgICAgIHNhZmV0eURlbHRhICs9IDY7XG4gICAgICAgICAgdHJ1c3REZWx0YSArPSAzO1xuICAgICAgICAgIHN5bmVyZ3lUaWxlcy5wdXNoKHsgZ3g6IG4uZ3gsIGd5OiBuLmd5LCByZWFzb246ICdEaXJlY3QgUm91dGUnIH0pO1xuICAgICAgICB9IGVsc2UgaWYgKG4uYnVpbGRpbmcgPT09ICdob21lJyB8fCBuLmJ1aWxkaW5nID09PSAnb2ZmaWNlJykge1xuICAgICAgICAgIHNhZmV0eURlbHRhICs9IDU7XG4gICAgICAgICAgdHJ1c3REZWx0YSArPSA0O1xuICAgICAgICAgIHN5bmVyZ3lUaWxlcy5wdXNoKHsgZ3g6IG4uZ3gsIGd5OiBuLmd5LCByZWFzb246ICdDb21tdXRlciBMaW5rJyB9KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0eXBlID09PSAnY29tbXVuaXR5X2NlbnRlcicpIHtcbiAgICAgICAgaWYgKG4uYnVpbGRpbmcgPT09ICdob21lJyB8fCB0aGlzLmlzVGhpcmRQbGFjZShuLmJ1aWxkaW5nKSkge1xuICAgICAgICAgIHRydXN0RGVsdGEgKz0gNztcbiAgICAgICAgICBoYXBwaW5lc3NEZWx0YSArPSA2O1xuICAgICAgICAgIHN5bmVyZ3lUaWxlcy5wdXNoKHsgZ3g6IG4uZ3gsIGd5OiBuLmd5LCByZWFzb246ICdDaXZpYyBIdWInIH0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHR5cGUgPT09ICduaWdodF9tYXJrZXQnKSB7XG4gICAgICAgIGlmIChuLmJ1aWxkaW5nID09PSAnb2ZmaWNlJyB8fCB0aGlzLmlzVGhpcmRQbGFjZShuLmJ1aWxkaW5nKSkge1xuICAgICAgICAgIHNhZmV0eURlbHRhICs9IDY7XG4gICAgICAgICAgdHJ1c3REZWx0YSArPSA1O1xuICAgICAgICAgIHN5bmVyZ3lUaWxlcy5wdXNoKHsgZ3g6IG4uZ3gsIGd5OiBuLmd5LCByZWFzb246ICdFdmVuaW5nIFBsYXphJyB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiB7IHRydXN0RGVsdGEsIHNhZmV0eURlbHRhLCBoYXBwaW5lc3NEZWx0YSwgc3luZXJneVRpbGVzIH07XG4gIH1cblxuICBwdWJsaWMgaXNUaGlyZFBsYWNlKGI6IEJ1aWxkaW5nVHlwZSB8IG51bGwpOiBiIGlzIFRoaXJkUGxhY2VUeXBlIHtcbiAgICByZXR1cm4gYiAhPT0gbnVsbCAmJiAoVEhJUkRfUExBQ0VfT1JERVIgYXMgc3RyaW5nW10pLmluY2x1ZGVzKGIpO1xuICB9XG5cbiAgcHVibGljIGdldFJlY29tbWVuZGVkVHV0b3JpYWxUaWxlcyh0eXBlOiBUaGlyZFBsYWNlVHlwZSk6IEFycmF5PHsgZ3g6IG51bWJlcjsgZ3k6IG51bWJlciB9PiB7XG4gICAgY29uc3Qgc3BvdHM6IEFycmF5PHsgZ3g6IG51bWJlcjsgZ3k6IG51bWJlcjsgc2NvcmU6IG51bWJlciB9PiA9IFtdO1xuICAgIGZvciAobGV0IGd5ID0gMDsgZ3kgPCBHUklEX1NJWkU7IGd5KyspIHtcbiAgICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPCBHUklEX1NJWkU7IGd4KyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuZ3JpZFtneV1bZ3hdO1xuICAgICAgICBpZiAodC5raW5kICE9PSAnZW1wdHknKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgZXZhbFJlcyA9IHRoaXMuZXZhbHVhdGVQbGFjZW1lbnQoZ3gsIGd5LCB0eXBlKTtcbiAgICAgICAgaWYgKGV2YWxSZXMuc3luZXJneVRpbGVzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICBzcG90cy5wdXNoKHsgZ3gsIGd5LCBzY29yZTogZXZhbFJlcy5zeW5lcmd5VGlsZXMubGVuZ3RoIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHNwb3RzLnNvcnQoKGEsIGIpID0+IGIuc2NvcmUgLSBhLnNjb3JlKTtcbiAgICByZXR1cm4gc3BvdHMuc2xpY2UoMCwgNCkubWFwKChzKSA9PiAoeyBneDogcy5neCwgZ3k6IHMuZ3kgfSkpO1xuICB9XG5cbiAgcHVibGljIGNhblBsYWNlKGd4OiBudW1iZXIsIGd5OiBudW1iZXIsIHR5cGU6IFRoaXJkUGxhY2VUeXBlKTogeyBvazogYm9vbGVhbjsgcmVhc29uPzogc3RyaW5nIH0ge1xuICAgIGlmICghdGhpcy5pc1Rvb2xVbmxvY2tlZCh0eXBlKSkge1xuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246ICdDb21wbGV0ZSB0aGUgdHV0b3JpYWwgc3RlcCBmaXJzdC4nIH07XG4gICAgfVxuICAgIGNvbnN0IHRpbGUgPSB0aGlzLmdldFRpbGUoZ3gsIGd5KTtcbiAgICBpZiAoIXRpbGUpIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiAnT3V0IG9mIGJvdW5kcy4nIH07XG4gICAgaWYgKHRpbGUua2luZCAhPT0gJ2VtcHR5Jykge1xuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246IHRpbGUua2luZCA9PT0gJ3JvYWQnID8gJ0Nhbm5vdCBidWlsZCBvbiByb2Fkcy4nIDogJ0xvdCBpcyBhbHJlYWR5IG9jY3VwaWVkLicgfTtcbiAgICB9XG4gICAgY29uc3QgZGVmID0gQlVJTERJTkdfREVGU1t0eXBlXTtcbiAgICBpZiAodGhpcy5zdGF0ZS5idWRnZXQgPCBkZWYuY29zdCkge1xuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246IGBOZWVkICQke2RlZi5jb3N0fSAod2FpdCBmb3IgYmxvY2sgaW5jb21lKS5gIH07XG4gICAgfVxuICAgIHJldHVybiB7IG9rOiB0cnVlIH07XG4gIH1cblxuICBwdWJsaWMgcGxhY2VCdWlsZGluZyhneDogbnVtYmVyLCBneTogbnVtYmVyLCB0eXBlOiBUaGlyZFBsYWNlVHlwZSk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGNoZWNrID0gdGhpcy5jYW5QbGFjZShneCwgZ3ksIHR5cGUpO1xuICAgIGlmICghY2hlY2sub2spIHJldHVybiBmYWxzZTtcblxuICAgIGNvbnN0IHRpbGUgPSB0aGlzLmdyaWRbZ3ldW2d4XTtcbiAgICBjb25zdCBkZWYgPSBCVUlMRElOR19ERUZTW3R5cGVdO1xuICAgIGNvbnN0IHByb3hpbWl0eSA9IHRoaXMuZXZhbHVhdGVQbGFjZW1lbnQoZ3gsIGd5LCB0eXBlKTtcblxuICAgIHRpbGUua2luZCA9ICdidWlsZGluZyc7XG4gICAgdGlsZS5idWlsZGluZyA9IHR5cGU7XG4gICAgdGlsZS5zdGFydGVyID0gZmFsc2U7XG4gICAgdGlsZS5wbGFjZWRBdCA9IHRoaXMuc3RhdGUuZWxhcHNlZFNlY29uZHM7XG5cbiAgICB0aGlzLnN0YXRlLmJ1ZGdldCAtPSBkZWYuY29zdDtcbiAgICB0aGlzLnN0YXRlLmNpdmljVHJ1c3QgPSB0aGlzLmNsYW1wKHRoaXMuc3RhdGUuY2l2aWNUcnVzdCArIHByb3hpbWl0eS50cnVzdERlbHRhLCAwLCAxMDApO1xuICAgIHRoaXMuc3RhdGUuZm9vdFRyYWZmaWNTYWZldHkgPSB0aGlzLmNsYW1wKFxuICAgICAgdGhpcy5zdGF0ZS5mb290VHJhZmZpY1NhZmV0eSArIHByb3hpbWl0eS5zYWZldHlEZWx0YSxcbiAgICAgIDAsXG4gICAgICAxMDBcbiAgICApO1xuICAgIHRoaXMuc3RhdGUuaGFwcGluZXNzID0gdGhpcy5jbGFtcCh0aGlzLnN0YXRlLmhhcHBpbmVzcyArIHByb3hpbWl0eS5oYXBwaW5lc3NEZWx0YSwgMCwgMTAwKTtcbiAgICB0aGlzLnN0YXRlLnRoaXJkUGxhY2VDb3VudCArPSAxO1xuICAgIHRoaXMudGltZVNpbmNlTGFzdEJ1aWxkID0gMDtcblxuICAgIHRoaXMucmVjb21wdXRlSW5jb21lUmF0ZSgpO1xuICAgIHRoaXMucmVjb21wdXRlU2NvcmUoKTtcblxuICAgIGNvbnN0IGV2ZW50UGF5bG9hZDogUGxhY2VtZW50RXZlbnQgPSB7IGd4LCBneSwgdHlwZSwgY29zdDogZGVmLmNvc3QsIHByb3hpbWl0eSB9O1xuICAgIHRoaXMuZW1pdCgncGxhY2VkJywgZXZlbnRQYXlsb2FkKTtcblxuICAgIC8vIFR1dG9yaWFsIHByb2dyZXNzaW9uXG4gICAgaWYgKHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID09PSAncGxhY2VfbGlicmFyeScgJiYgdHlwZSA9PT0gJ2xpYnJhcnknKSB7XG4gICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9ICdwbGFjZV9wYXJrJztcbiAgICAgIHRoaXMuc3RhdGUuc2VsZWN0ZWRUb29sID0gJ3BhcmsnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPT09ICdwbGFjZV9wYXJrJyAmJiB0eXBlID09PSAncGFyaycpIHtcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID0gJ2RvbmUnO1xuICAgICAgdGhpcy5lbWl0KCd0dXRvcmlhbF9kb25lJyk7XG4gICAgICB0aGlzLnNob3dDb25jZXB0T25jZSgndHV0b3JpYWxfY29tcGxldGUnKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID09PSAnZG9uZScgJiYgcHJveGltaXR5LnN5bmVyZ3lUaWxlcy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnNob3dDb25jZXB0T25jZSgncHJveGltaXR5X2JvbnVzJyk7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgYWN0aXZlIHByb3Rlc3QgaXMgcmVzb2x2ZWRcbiAgICBpZiAodGhpcy5zdGF0ZS5wcm90ZXN0LmFjdGl2ZSAmJiB0aGlzLnN0YXRlLmhhcHBpbmVzcyA+PSA0NSkge1xuICAgICAgdGhpcy5yZXNvbHZlUHJvdGVzdCgpO1xuICAgIH1cblxuICAgIC8vIENoZWNrIENoYXJ0ZXIgVmljdG9yeSBNaWxlc3RvbmVcbiAgICB0aGlzLmNoZWNrQ2hhcnRlck1pbGVzdG9uZSgpO1xuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBkZW1vbGlzaFRpbGUoZ3g6IG51bWJlciwgZ3k6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCAhPT0gJ2RvbmUnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgdGlsZSA9IHRoaXMuZ2V0VGlsZShneCwgZ3kpO1xuICAgIGlmICghdGlsZSB8fCB0aWxlLmtpbmQgIT09ICdidWlsZGluZycgfHwgdGlsZS5zdGFydGVyIHx8ICF0aWxlLmJ1aWxkaW5nKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBkZWYgPSBCVUlMRElOR19ERUZTW3RpbGUuYnVpbGRpbmddO1xuICAgIGNvbnN0IHJlZnVuZCA9IE1hdGgucm91bmQoZGVmLmNvc3QgKiAwLjUpO1xuICAgIHRpbGUua2luZCA9ICdlbXB0eSc7XG4gICAgdGlsZS5idWlsZGluZyA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5idWRnZXQgKz0gcmVmdW5kO1xuICAgIHRoaXMuc3RhdGUudGhpcmRQbGFjZUNvdW50ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS50aGlyZFBsYWNlQ291bnQgLSAxKTtcbiAgICB0aGlzLnN0YXRlLmNpdmljVHJ1c3QgPSB0aGlzLmNsYW1wKHRoaXMuc3RhdGUuY2l2aWNUcnVzdCAtIE1hdGgucm91bmQoZGVmLmJhc2VUcnVzdCAqIDAuNyksIDUsIDEwMCk7XG4gICAgdGhpcy5zdGF0ZS5mb290VHJhZmZpY1NhZmV0eSA9IHRoaXMuY2xhbXAoXG4gICAgICB0aGlzLnN0YXRlLmZvb3RUcmFmZmljU2FmZXR5IC0gTWF0aC5yb3VuZChkZWYuYmFzZVNhZmV0eSAqIDAuNyksXG4gICAgICA1LFxuICAgICAgMTAwXG4gICAgKTtcbiAgICB0aGlzLnN0YXRlLmhhcHBpbmVzcyA9IHRoaXMuY2xhbXAoXG4gICAgICB0aGlzLnN0YXRlLmhhcHBpbmVzcyAtIE1hdGgucm91bmQoZGVmLmJhc2VIYXBwaW5lc3MgKiAwLjkpLFxuICAgICAgMTAsXG4gICAgICAxMDBcbiAgICApO1xuXG4gICAgdGhpcy5yZWNvbXB1dGVJbmNvbWVSYXRlKCk7XG4gICAgdGhpcy5yZWNvbXB1dGVTY29yZSgpO1xuXG4gICAgY29uc3QgcGF5bG9hZDogRGVtb2xpc2hFdmVudCA9IHsgZ3gsIGd5LCByZWZ1bmQgfTtcbiAgICB0aGlzLmVtaXQoJ2RlbW9saXNoZWQnLCBwYXlsb2FkKTtcblxuICAgIGlmICh0aGlzLnN0YXRlLmhhcHBpbmVzcyA8IDM1ICYmICF0aGlzLnN0YXRlLnByb3Rlc3QuYWN0aXZlKSB7XG4gICAgICB0aGlzLnRyaWdnZXJQcm90ZXN0KCk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKE1hdGgubWF4KGR0LCAwKSwgMC4yNSk7XG4gICAgdGhpcy5zdGF0ZS5lbGFwc2VkU2Vjb25kcyArPSBjbGFtcGVkRHQ7XG5cbiAgICAvLyBEdXJpbmcgdHV0b3JpYWwsIGtlZXAgbWV0ZXJzIGNhbG0gc28gb25ib2FyZGluZyBpcyB3ZWxjb21pbmdcbiAgICBpZiAodGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgIT09ICdkb25lJykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudGltZVNpbmNlTGFzdEJ1aWxkICs9IGNsYW1wZWREdDtcbiAgICB0aGlzLmluY29tZVRpbWVyICs9IGNsYW1wZWREdDtcbiAgICB0aGlzLnN0YXRlLmluY29tZVByb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5pbmNvbWVUaW1lciAvIElOQ09NRV9JTlRFUlZBTF9TRUMpO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUucHJvdGVzdC5jb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMuc3RhdGUucHJvdGVzdC5jb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUucHJvdGVzdC5jb29sZG93biAtIGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUucHJvdGVzdC5hY3RpdmUpIHtcbiAgICAgIHRoaXMuc3RhdGUucHJvdGVzdC5lbGFwc2VkICs9IGNsYW1wZWREdDtcbiAgICB9XG5cbiAgICAvLyBHZW50bGUgdXJiYW4gc3RhZ25hdGlvbiBwcmVzc3VyZSBpZiBibG9jayBoYXMgZmV3IFRoaXJkIFBsYWNlcyBhbmQgcGxheWVyIHdhaXRzXG4gICAgaWYgKHRoaXMuc3RhdGUudGhpcmRQbGFjZUNvdW50IDwgNCAmJiB0aGlzLnRpbWVTaW5jZUxhc3RCdWlsZCA+IDEwICYmICF0aGlzLnN0YXRlLnByb3Rlc3QuYWN0aXZlKSB7XG4gICAgICBjb25zdCBkcmlmdFJhdGUgPSAxLjQ1OyAvLyBkcm9wcyBoYXBwaW5lc3MgZ2VudGx5IHNvIHJlc2lkZW50cyB2b2ljZSBjb25jZXJuIGlmIG5lZ2xlY3RlZFxuICAgICAgdGhpcy5zdGF0ZS5oYXBwaW5lc3MgPSB0aGlzLmNsYW1wKHRoaXMuc3RhdGUuaGFwcGluZXNzIC0gZHJpZnRSYXRlICogY2xhbXBlZER0LCAyMCwgMTAwKTtcbiAgICAgIHRoaXMuc3RhdGUuY2l2aWNUcnVzdCA9IHRoaXMuY2xhbXAodGhpcy5zdGF0ZS5jaXZpY1RydXN0IC0gMC4zNSAqIGNsYW1wZWREdCwgMTIsIDEwMCk7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5oYXBwaW5lc3MgPCAzNSAmJiB0aGlzLnN0YXRlLnByb3Rlc3QuY29vbGRvd24gPD0gMCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJQcm90ZXN0KCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuaW5jb21lVGltZXIgPj0gSU5DT01FX0lOVEVSVkFMX1NFQykge1xuICAgICAgdGhpcy5pbmNvbWVUaW1lciAtPSBJTkNPTUVfSU5URVJWQUxfU0VDO1xuICAgICAgdGhpcy5zdGF0ZS5pbmNvbWVQcm9ncmVzcyA9IDA7XG4gICAgICBjb25zdCBlYXJuZWQgPSB0aGlzLnN0YXRlLmluY29tZVJhdGU7XG4gICAgICB0aGlzLnN0YXRlLmJ1ZGdldCArPSBlYXJuZWQ7XG4gICAgICB0aGlzLmVtaXQoJ2luY29tZScsIHsgYW1vdW50OiBlYXJuZWQgfSk7XG4gICAgICB0aGlzLnJlY29tcHV0ZVNjb3JlKCk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyUHJvdGVzdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5wcm90ZXN0LmFjdGl2ZSkgcmV0dXJuO1xuICAgIC8vIFBpY2sgYSBwcm9taW5lbnQgY2VudHJhbCByb2FkIHRpbGVcbiAgICBjb25zdCByb2FkQ2FuZGlkYXRlczogQXJyYXk8eyBneDogbnVtYmVyOyBneTogbnVtYmVyIH0+ID0gW1xuICAgICAgeyBneDogNCwgZ3k6IDMgfSxcbiAgICAgIHsgZ3g6IDMsIGd5OiAzIH0sXG4gICAgICB7IGd4OiAyLCBneTogMyB9LFxuICAgICAgeyBneDogNCwgZ3k6IDIgfSxcbiAgICBdO1xuICAgIGxldCBjaG9zZW4gPSByb2FkQ2FuZGlkYXRlc1swXTtcbiAgICBmb3IgKGNvbnN0IGMgb2Ygcm9hZENhbmRpZGF0ZXMpIHtcbiAgICAgIGNvbnN0IHQgPSB0aGlzLmdldFRpbGUoYy5neCwgYy5neSk7XG4gICAgICBpZiAodCAmJiB0LmtpbmQgPT09ICdyb2FkJykge1xuICAgICAgICBjaG9zZW4gPSBjO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN0YXRlLnByb3Rlc3QuYWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnN0YXRlLnByb3Rlc3QuZ3ggPSBjaG9zZW4uZ3g7XG4gICAgdGhpcy5zdGF0ZS5wcm90ZXN0Lmd5ID0gY2hvc2VuLmd5O1xuICAgIHRoaXMuc3RhdGUucHJvdGVzdC5lbGFwc2VkID0gMDtcbiAgICB0aGlzLnN0YXRlLnByb3Rlc3QuY291bnQgKz0gMTtcbiAgICBpZiAodGhpcy5zdGF0ZS5oYXBwaW5lc3MgPj0gMzUpIHtcbiAgICAgIHRoaXMuc3RhdGUuaGFwcGluZXNzID0gMzE7XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGVJbmNvbWVSYXRlKCk7XG4gICAgdGhpcy5lbWl0KCdwcm90ZXN0X3N0YXJ0JywgeyBneDogY2hvc2VuLmd4LCBneTogY2hvc2VuLmd5IH0pO1xuICAgIHRoaXMuZW1pdCgnY29uY2VwdCcsIENPTkNFUFRfQ0FSRFMucHJvdGVzdF90cmlnZ2VyZWQpO1xuICAgIGlmICghdGhpcy5zdGF0ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ3Byb3Rlc3RfdHJpZ2dlcmVkJykpIHtcbiAgICAgIHRoaXMuc3RhdGUuc2VlbkNvbmNlcHRzLnB1c2goJ3Byb3Rlc3RfdHJpZ2dlcmVkJyk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlc29sdmVQcm90ZXN0KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdGF0ZS5wcm90ZXN0LmFjdGl2ZSkgcmV0dXJuO1xuICAgIGNvbnN0IHsgZ3gsIGd5IH0gPSB0aGlzLnN0YXRlLnByb3Rlc3Q7XG4gICAgdGhpcy5zdGF0ZS5wcm90ZXN0LmFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc3RhdGUucHJvdGVzdC5jb29sZG93biA9IDM1O1xuICAgIHRoaXMuc3RhdGUuY2l2aWNUcnVzdCA9IHRoaXMuY2xhbXAodGhpcy5zdGF0ZS5jaXZpY1RydXN0ICsgNSwgMCwgMTAwKTtcbiAgICB0aGlzLnJlY29tcHV0ZUluY29tZVJhdGUoKTtcbiAgICB0aGlzLnJlY29tcHV0ZVNjb3JlKCk7XG4gICAgdGhpcy5lbWl0KCdwcm90ZXN0X2VuZCcsIHsgZ3gsIGd5IH0pO1xuICAgIHRoaXMuZW1pdCgnY29uY2VwdCcsIENPTkNFUFRfQ0FSRFMucHJvdGVzdF9yZXNvbHZlZCk7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrQ2hhcnRlck1pbGVzdG9uZSgpOiB2b2lkIHtcbiAgICBpZiAoXG4gICAgICAhdGhpcy5zdGF0ZS5jaGFydGVyV29uICYmXG4gICAgICB0aGlzLnN0YXRlLmNpdmljVHJ1c3QgPj0gODAgJiZcbiAgICAgIHRoaXMuc3RhdGUuZm9vdFRyYWZmaWNTYWZldHkgPj0gODBcbiAgICApIHtcbiAgICAgIHRoaXMuc3RhdGUuY2hhcnRlcldvbiA9IHRydWU7XG4gICAgICB0aGlzLnJlY29tcHV0ZVNjb3JlKCk7XG4gICAgICB0aGlzLmVtaXQoJ2NoYXJ0ZXJfd29uJyk7XG4gICAgICB0aGlzLnNob3dDb25jZXB0T25jZSgnY2hhcnRlcl93b24nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dDb25jZXB0T25jZShpZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGlkKSkgcmV0dXJuO1xuICAgIGNvbnN0IGNhcmQgPSBDT05DRVBUX0NBUkRTW2lkXTtcbiAgICBpZiAoIWNhcmQpIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLnNlZW5Db25jZXB0cy5wdXNoKGlkKTtcbiAgICB0aGlzLmVtaXQoJ2NvbmNlcHQnLCBjYXJkKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDb25jZXB0KGlkOiBzdHJpbmcpOiBDb25jZXB0Q2FyZCB8IG51bGwge1xuICAgIHJldHVybiBDT05DRVBUX0NBUkRTW2lkXSA/PyBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVJbmNvbWVSYXRlKCk6IHZvaWQge1xuICAgIGxldCByYXRlID0gMzU7XG4gICAgZm9yIChsZXQgZ3kgPSAwOyBneSA8IEdSSURfU0laRTsgZ3krKykge1xuICAgICAgZm9yIChsZXQgZ3ggPSAwOyBneCA8IEdSSURfU0laRTsgZ3grKykge1xuICAgICAgICBjb25zdCBiID0gdGhpcy5ncmlkW2d5XVtneF0uYnVpbGRpbmc7XG4gICAgICAgIGlmIChiKSB7XG4gICAgICAgICAgcmF0ZSArPSBCVUlMRElOR19ERUZTW2JdLmluY29tZUJvbnVzO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGlmICh0aGlzLnN0YXRlLnByb3Rlc3QuYWN0aXZlKSB7XG4gICAgICByYXRlID0gTWF0aC5tYXgoMjAsIHJhdGUgLSAxOCk7XG4gICAgfVxuICAgIHRoaXMuc3RhdGUuaW5jb21lUmF0ZSA9IHJhdGU7XG4gIH1cblxuICBwcml2YXRlIHJlY29tcHV0ZVNjb3JlKCk6IHZvaWQge1xuICAgIGNvbnN0IHJhdyA9XG4gICAgICB0aGlzLnN0YXRlLmNpdmljVHJ1c3QgKiAxMiArXG4gICAgICB0aGlzLnN0YXRlLmZvb3RUcmFmZmljU2FmZXR5ICogMTIgK1xuICAgICAgdGhpcy5zdGF0ZS5oYXBwaW5lc3MgKiA4ICtcbiAgICAgIHRoaXMuc3RhdGUudGhpcmRQbGFjZUNvdW50ICogMTUwICtcbiAgICAgICh0aGlzLnN0YXRlLmNoYXJ0ZXJXb24gPyAxMDAwIDogMCk7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSA9IE1hdGgucm91bmQocmF3KTtcbiAgfVxuXG4gIHByaXZhdGUgY2xhbXAodjogbnVtYmVyLCBsbzogbnVtYmVyLCBoaTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5tYXgobG8sIE1hdGgubWluKGhpLCB2KSk7XG4gIH1cblxuICBwdWJsaWMgZW1pdFN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZW1pdCgnc3RhdGUnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyB0b1NhdmVTbmFwc2hvdCgpOiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB7XG4gICAgY29uc3QgcGxhY2VkOiBBcnJheTx7IGd4OiBudW1iZXI7IGd5OiBudW1iZXI7IGI6IEJ1aWxkaW5nVHlwZSB9PiA9IFtdO1xuICAgIGZvciAobGV0IGd5ID0gMDsgZ3kgPCBHUklEX1NJWkU7IGd5KyspIHtcbiAgICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPCBHUklEX1NJWkU7IGd4KyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuZ3JpZFtneV1bZ3hdO1xuICAgICAgICBpZiAoIXQuc3RhcnRlciAmJiB0LmJ1aWxkaW5nKSB7XG4gICAgICAgICAgcGxhY2VkLnB1c2goeyBneCwgZ3ksIGI6IHQuYnVpbGRpbmcgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBidWRnZXQ6IHRoaXMuc3RhdGUuYnVkZ2V0LFxuICAgICAgY2l2aWNUcnVzdDogTWF0aC5yb3VuZCh0aGlzLnN0YXRlLmNpdmljVHJ1c3QpLFxuICAgICAgZm9vdFRyYWZmaWNTYWZldHk6IE1hdGgucm91bmQodGhpcy5zdGF0ZS5mb290VHJhZmZpY1NhZmV0eSksXG4gICAgICBoYXBwaW5lc3M6IE1hdGgucm91bmQodGhpcy5zdGF0ZS5oYXBwaW5lc3MpLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCxcbiAgICAgIGNoYXJ0ZXJXb246IHRoaXMuc3RhdGUuY2hhcnRlcldvbixcbiAgICAgIHNlZW5Db25jZXB0czogdGhpcy5zdGF0ZS5zZWVuQ29uY2VwdHMsXG4gICAgICBwbGFjZWQsXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEJVSUxESU5HX0RFRlMsIEdSSURfU0laRSB9IGZyb20gJy4uL2RhdGEnO1xuaW1wb3J0IHsgRGVtb2xpc2hFdmVudCwgTmVpZ2hib3Job29kU2ltdWxhdGlvbiwgUGxhY2VtZW50RXZlbnQgfSBmcm9tICcuLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEJ1aWxkaW5nVHlwZSwgVGhpcmRQbGFjZVR5cGUsIFRpbGVEYXRhIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgUGxhemFBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcblxuaW50ZXJmYWNlIFBlZGVzdHJpYW4ge1xuICBneDogbnVtYmVyO1xuICBneTogbnVtYmVyO1xuICB0YXJnZXRHeDogbnVtYmVyO1xuICB0YXJnZXRHeTogbnVtYmVyO1xuICBwcm9ncmVzczogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBzaGlydENvbG9yOiBudW1iZXI7XG4gIGhhdENvbG9yOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIGxhbmVPZmZzZXRYOiBudW1iZXI7XG4gIGxhbmVPZmZzZXRZOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0xhYmVsIHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5mdW5jdGlvbiBsZXJwQ2hhbm5lbChhOiBudW1iZXIsIGI6IG51bWJlciwgdDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgucm91bmQoYSArIChiIC0gYSkgKiB0KTtcbn1cblxuZnVuY3Rpb24gbGVycEhleChjMTogbnVtYmVyLCBjMjogbnVtYmVyLCB0OiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdCkpO1xuICBjb25zdCByID0gbGVycENoYW5uZWwoKGMxID4+IDE2KSAmIDB4ZmYsIChjMiA+PiAxNikgJiAweGZmLCBjbGFtcGVkKTtcbiAgY29uc3QgZyA9IGxlcnBDaGFubmVsKChjMSA+PiA4KSAmIDB4ZmYsIChjMiA+PiA4KSAmIDB4ZmYsIGNsYW1wZWQpO1xuICBjb25zdCBiID0gbGVycENoYW5uZWwoYzEgJiAweGZmLCBjMiAmIDB4ZmYsIGNsYW1wZWQpO1xuICByZXR1cm4gKHIgPDwgMTYpIHwgKGcgPDwgOCkgfCBiO1xufVxuXG5leHBvcnQgY2xhc3MgUGxhemFTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2ltITogTmVpZ2hib3Job29kU2ltdWxhdGlvbjtcbiAgcHJpdmF0ZSBhdWRpbyE6IFBsYXphQXVkaW87XG4gIHByaXZhdGUgb25SZWFkeUNhbGxiYWNrPzogKCkgPT4gdm9pZDtcblxuICAvLyBMYXlvdXQgZ2VvbWV0cnkgKHJlY29tcHV0ZWQgb24gcmVzaXplKVxuICBwcml2YXRlIHRpbGVXID0gMTA0O1xuICBwcml2YXRlIHRpbGVIID0gNTI7XG4gIHByaXZhdGUgb3JpZ2luWCA9IDY0MDtcbiAgcHJpdmF0ZSBvcmlnaW5ZID0gMTcwO1xuICBwcml2YXRlIHBhblggPSAwO1xuICBwcml2YXRlIHBhblkgPSAwO1xuICBwcml2YXRlIHpvb21MZXZlbCA9IDE7XG5cbiAgLy8gR3JhcGhpY3MgbGF5ZXJzXG4gIHByaXZhdGUgYmdHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBncm91bmRHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBncm91bmRIaWdobGlnaHRHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBvdmVybGF5R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGVkZXN0cmlhbkdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJ1aWxkaW5nU3ByaXRlczogTWFwPHN0cmluZywgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlPiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBnaG9zdFNwcml0ZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBwcmV2aWV3TGFiZWw/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBmbG9hdGluZ0xhYmVsczogRmxvYXRpbmdMYWJlbFtdID0gW107XG5cbiAgLy8gUGVkZXN0cmlhbnNcbiAgcHJpdmF0ZSBwZWRlc3RyaWFuczogUGVkZXN0cmlhbltdID0gW107XG4gIHByaXZhdGUgcm9hZFRpbGVzOiBBcnJheTx7IGd4OiBudW1iZXI7IGd5OiBudW1iZXIgfT4gPSBbXTtcblxuICAvLyBJbnB1dCB0cmFja2luZ1xuICBwcml2YXRlIGhvdmVyZWRUaWxlOiB7IGd4OiBudW1iZXI7IGd5OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRYID0gMDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRZID0gMDtcbiAgcHJpdmF0ZSBkcmFnT3JpZ2luUGFuWCA9IDA7XG4gIHByaXZhdGUgZHJhZ09yaWdpblBhblkgPSAwO1xuICBwcml2YXRlIGFuaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSB2aXN1YWxUcnVzdCA9IDMyO1xuXG4gIHByaXZhdGUgYm91bmRSZXNpemU/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdQbGF6YVNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBjb25maWd1cmUoXG4gICAgc2ltOiBOZWlnaGJvcmhvb2RTaW11bGF0aW9uLFxuICAgIGF1ZGlvOiBQbGF6YUF1ZGlvLFxuICAgIG9uUmVhZHk6ICgpID0+IHZvaWRcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5zaW0gPSBzaW07XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMub25SZWFkeUNhbGxiYWNrID0gb25SZWFkeTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgY29uc3QgdHlwZXMgPSBPYmplY3Qua2V5cyhCVUlMRElOR19ERUZTKSBhcyBCdWlsZGluZ1R5cGVbXTtcbiAgICBmb3IgKGNvbnN0IGtleSBvZiB0eXBlcykge1xuICAgICAgY29uc3QgZGVmID0gQlVJTERJTkdfREVGU1trZXldO1xuICAgICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cyhkZWYuc3ByaXRlS2V5KSkge1xuICAgICAgICB0aGlzLmxvYWQuaW1hZ2UoZGVmLnNwcml0ZUtleSwgZGVmLnNwcml0ZVBhdGgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ1aWxkaW5nU3ByaXRlcy5jbGVhcigpO1xuICAgIHRoaXMuZmxvYXRpbmdMYWJlbHMgPSBbXTtcbiAgICB0aGlzLnBlZGVzdHJpYW5zID0gW107XG4gICAgdGhpcy5ob3ZlcmVkVGlsZSA9IG51bGw7XG4gICAgdGhpcy5wYW5YID0gMDtcbiAgICB0aGlzLnBhblkgPSAwO1xuICAgIHRoaXMuem9vbUxldmVsID0gMTtcbiAgICB0aGlzLnZpc3VhbFRydXN0ID0gdGhpcy5zaW0uc3RhdGUuY2l2aWNUcnVzdDtcblxuICAgIHRoaXMuYmdHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoLTEwMCk7XG4gICAgdGhpcy5ncm91bmRHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5ncm91bmRIaWdobGlnaHRHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMub3ZlcmxheUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1MDApO1xuICAgIHRoaXMucGVkZXN0cmlhbkdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0MjApO1xuXG4gICAgdGhpcy5naG9zdFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgQlVJTERJTkdfREVGUy5saWJyYXJ5LnNwcml0ZUtleSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjk5KVxuICAgICAgLnNldEFscGhhKDAuNjIpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSlcbiAgICAgIC5zZXREZXB0aCg1MjApO1xuXG4gICAgdGhpcy5wcmV2aWV3TGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjZmRmN2VjJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzM4MjkxZWQ5JyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiA0IH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoOTAwKVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5jb2xsZWN0Um9hZFRpbGVzKCk7XG4gICAgdGhpcy5jb21wdXRlTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLnJlYnVpbGRCdWlsZGluZ1Nwcml0ZXMoKTtcbiAgICB0aGlzLnNwYXduSW5pdGlhbFBlZGVzdHJpYW5zKCk7XG5cbiAgICAvLyBQb2ludGVyIGlucHV0ICh0YXAtdG8tcGxhY2UgJiBkcmFnLXRvLXBhbilcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLmRyYWdTdGFydFggPSBwb2ludGVyLng7XG4gICAgICB0aGlzLmRyYWdTdGFydFkgPSBwb2ludGVyLnk7XG4gICAgICB0aGlzLmRyYWdPcmlnaW5QYW5YID0gdGhpcy5wYW5YO1xuICAgICAgdGhpcy5kcmFnT3JpZ2luUGFuWSA9IHRoaXMucGFuWTtcbiAgICAgIHRoaXMudXBkYXRlSG92ZXIocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmIChwb2ludGVyLmlzRG93bikge1xuICAgICAgICBjb25zdCBkeCA9IHBvaW50ZXIueCAtIHRoaXMuZHJhZ1N0YXJ0WDtcbiAgICAgICAgY29uc3QgZHkgPSBwb2ludGVyLnkgLSB0aGlzLmRyYWdTdGFydFk7XG4gICAgICAgIGlmICghdGhpcy5pc0RyYWdnaW5nICYmIE1hdGguaHlwb3QoZHgsIGR5KSA+IDEwKSB7XG4gICAgICAgICAgdGhpcy5pc0RyYWdnaW5nID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5pc0RyYWdnaW5nKSB7XG4gICAgICAgICAgY29uc3QgbWF4UGFuID0gTWF0aC5tYXgoMTIwLCB0aGlzLnRpbGVXICogMi41KTtcbiAgICAgICAgICB0aGlzLnBhblggPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmRyYWdPcmlnaW5QYW5YICsgZHgsIC1tYXhQYW4sIG1heFBhbik7XG4gICAgICAgICAgdGhpcy5wYW5ZID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5kcmFnT3JpZ2luUGFuWSArIGR5LCAtbWF4UGFuLCBtYXhQYW4pO1xuICAgICAgICAgIHRoaXMucmVwb3NpdGlvbkFsbFNwcml0ZXMoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy51cGRhdGVIb3Zlcihwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLmlzRHJhZ2dpbmcpIHtcbiAgICAgICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNpbS5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnNpbS5pc1BhdXNlZCgpKSByZXR1cm47XG4gICAgICBjb25zdCBjZWxsID0gdGhpcy5zY3JlZW5Ub0dyaWQocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgaWYgKGNlbGwpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVUaWxlVGFwKGNlbGwuZ3gsIGNlbGwuZ3kpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbignd2hlZWwnLCAoX3A6IHVua25vd24sIF9vYmpzOiB1bmtub3duLCBfZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBjb25zdCBuZXh0ID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy56b29tTGV2ZWwgLSBkeSAqIDAuMDAwNywgMC43OCwgMS40NSk7XG4gICAgICBpZiAoTWF0aC5hYnMobmV4dCAtIHRoaXMuem9vbUxldmVsKSA+IDAuMDAxKSB7XG4gICAgICAgIHRoaXMuem9vbUxldmVsID0gbmV4dDtcbiAgICAgICAgdGhpcy5jb21wdXRlTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICAgICAgdGhpcy5yZXBvc2l0aW9uQWxsU3ByaXRlcygpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gU2ltdWxhdGlvbiBldmVudHNcbiAgICBjb25zdCBvblBsYWNlZCA9IChldjogUGxhY2VtZW50RXZlbnQpID0+IHRoaXMub25CdWlsZGluZ1BsYWNlZChldik7XG4gICAgY29uc3Qgb25EZW1vbGlzaGVkID0gKGV2OiBEZW1vbGlzaEV2ZW50KSA9PiB0aGlzLm9uQnVpbGRpbmdEZW1vbGlzaGVkKGV2KTtcbiAgICBjb25zdCBvblJlc2V0ID0gKCkgPT4ge1xuICAgICAgdGhpcy5wYW5YID0gMDtcbiAgICAgIHRoaXMucGFuWSA9IDA7XG4gICAgICB0aGlzLnpvb21MZXZlbCA9IDE7XG4gICAgICB0aGlzLmNvbGxlY3RSb2FkVGlsZXMoKTtcbiAgICAgIHRoaXMuY29tcHV0ZUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgICB0aGlzLnJlYnVpbGRCdWlsZGluZ1Nwcml0ZXMoKTtcbiAgICAgIHRoaXMuc3Bhd25Jbml0aWFsUGVkZXN0cmlhbnMoKTtcbiAgICB9O1xuICAgIGNvbnN0IG9uSW5jb21lID0gKHsgYW1vdW50IH06IHsgYW1vdW50OiBudW1iZXIgfSkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdpbmNvbWUnKTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoXG4gICAgICAgIHRoaXMub3JpZ2luWCxcbiAgICAgICAgdGhpcy5vcmlnaW5ZIC0gdGhpcy50aWxlSCAqIDAuNCxcbiAgICAgICAgYCskJHthbW91bnR9IEJsb2NrIEZ1bmRpbmdgLFxuICAgICAgICAnIzJlN2Q0NydcbiAgICAgICk7XG4gICAgfTtcbiAgICBjb25zdCBvblByb3Rlc3RTdGFydCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncHJvdGVzdCcpO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTgwLCAwLjAwMyk7XG4gICAgfTtcbiAgICBjb25zdCBvblByb3Rlc3RFbmQgPSAoeyBneCwgZ3kgfTogeyBneDogbnVtYmVyOyBneTogbnVtYmVyIH0pID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbWlsZXN0b25lJyk7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmdyaWRUb1NjcmVlbihneCwgZ3kpO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChwb3MueCwgcG9zLnkgLSAyOCwgJ1Byb3Rlc3QgUmVzb2x2ZWQhICs1IFRydXN0JywgJyMyZTdkNDcnKTtcbiAgICB9O1xuICAgIGNvbnN0IG9uVHV0b3JpYWxEb25lID0gKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0dXRvcmlhbF9kb25lJyk7XG4gICAgfTtcbiAgICBjb25zdCBvbkNoYXJ0ZXJXb24gPSAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3R1dG9yaWFsX2RvbmUnLCAxLjA4KTtcbiAgICB9O1xuXG4gICAgdGhpcy5zaW0ub24oJ3BsYWNlZCcsIG9uUGxhY2VkKTtcbiAgICB0aGlzLnNpbS5vbignZGVtb2xpc2hlZCcsIG9uRGVtb2xpc2hlZCk7XG4gICAgdGhpcy5zaW0ub24oJ3Jlc2V0Jywgb25SZXNldCk7XG4gICAgdGhpcy5zaW0ub24oJ2luY29tZScsIG9uSW5jb21lKTtcbiAgICB0aGlzLnNpbS5vbigncHJvdGVzdF9zdGFydCcsIG9uUHJvdGVzdFN0YXJ0KTtcbiAgICB0aGlzLnNpbS5vbigncHJvdGVzdF9lbmQnLCBvblByb3Rlc3RFbmQpO1xuICAgIHRoaXMuc2ltLm9uKCd0dXRvcmlhbF9kb25lJywgb25UdXRvcmlhbERvbmUpO1xuICAgIHRoaXMuc2ltLm9uKCdjaGFydGVyX3dvbicsIG9uQ2hhcnRlcldvbik7XG5cbiAgICB0aGlzLmJvdW5kUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmNvbXB1dGVMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgICB0aGlzLnJlcG9zaXRpb25BbGxTcHJpdGVzKCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYm91bmRSZXNpemUpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemUpO1xuICAgICAgfVxuICAgICAgdGhpcy5zaW0ub2ZmKCdwbGFjZWQnLCBvblBsYWNlZCk7XG4gICAgICB0aGlzLnNpbS5vZmYoJ2RlbW9saXNoZWQnLCBvbkRlbW9saXNoZWQpO1xuICAgICAgdGhpcy5zaW0ub2ZmKCdyZXNldCcsIG9uUmVzZXQpO1xuICAgICAgdGhpcy5zaW0ub2ZmKCdpbmNvbWUnLCBvbkluY29tZSk7XG4gICAgICB0aGlzLnNpbS5vZmYoJ3Byb3Rlc3Rfc3RhcnQnLCBvblByb3Rlc3RTdGFydCk7XG4gICAgICB0aGlzLnNpbS5vZmYoJ3Byb3Rlc3RfZW5kJywgb25Qcm90ZXN0RW5kKTtcbiAgICAgIHRoaXMuc2ltLm9mZigndHV0b3JpYWxfZG9uZScsIG9uVHV0b3JpYWxEb25lKTtcbiAgICAgIHRoaXMuc2ltLm9mZignY2hhcnRlcl93b24nLCBvbkNoYXJ0ZXJXb24pO1xuICAgIH0pO1xuXG4gICAgaWYgKHRoaXMub25SZWFkeUNhbGxiYWNrKSB7XG4gICAgICB0aGlzLm9uUmVhZHlDYWxsYmFjaygpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY29sbGVjdFJvYWRUaWxlcygpOiB2b2lkIHtcbiAgICB0aGlzLnJvYWRUaWxlcyA9IFtdO1xuICAgIGZvciAobGV0IGd5ID0gMDsgZ3kgPCBHUklEX1NJWkU7IGd5KyspIHtcbiAgICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPCBHUklEX1NJWkU7IGd4KyspIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuc2ltLmdldFRpbGUoZ3gsIGd5KTtcbiAgICAgICAgaWYgKHQgJiYgdC5raW5kID09PSAncm9hZCcpIHtcbiAgICAgICAgICB0aGlzLnJvYWRUaWxlcy5wdXNoKHsgZ3gsIGd5IH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KHZpZXdXOiBudW1iZXIsIHZpZXdIOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gdmlld0ggPiB2aWV3VztcbiAgICBjb25zdCB0b3BTYWZlID0gaXNQb3J0cmFpdCA/IDE0OCA6IHZpZXdIIDwgNDYwID8gNzQgOiAxMTI7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGlzUG9ydHJhaXQgPyAxMzYgOiB2aWV3SCA8IDQ2MCA/IDk2IDogMTI2O1xuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDI2MCwgdmlld1cgLSAzNik7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTgwLCB2aWV3SCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAgIC8vIEFuIE54TiBpc29tZXRyaWMgZ3JpZCBzcGFucyB3aWR0aCA9IE4gKiB0aWxlVyBhbmQgaGVpZ2h0ID0gTiAqIHRpbGVIICsgcm9vZiBoZWFkcm9vbSAofjAuOTUgKiB0aWxlVylcbiAgICBjb25zdCBtYXhUaWxlV0J5V2lkdGggPSBhdmFpbFcgLyAoR1JJRF9TSVpFICsgMC42KTtcbiAgICBjb25zdCBtYXhUaWxlV0J5SGVpZ2h0ID0gKGF2YWlsSCAqIDIpIC8gKEdSSURfU0laRSArIDIuMik7XG4gICAgY29uc3QgYmFzZVRpbGVXID0gTWF0aC5taW4obWF4VGlsZVdCeVdpZHRoLCBtYXhUaWxlV0J5SGVpZ2h0LCAxMzQpO1xuXG4gICAgdGhpcy50aWxlVyA9IE1hdGgubWF4KDQwLCBiYXNlVGlsZVcgKiB0aGlzLnpvb21MZXZlbCk7XG4gICAgdGhpcy50aWxlSCA9IHRoaXMudGlsZVcgKiAwLjU7XG5cbiAgICBjb25zdCB0b3RhbEdyaWRIID0gR1JJRF9TSVpFICogdGhpcy50aWxlSDtcbiAgICB0aGlzLm9yaWdpblggPSB2aWV3VyAqIDAuNSArIHRoaXMucGFuWDtcbiAgICB0aGlzLm9yaWdpblkgPSB0b3BTYWZlICsgKGF2YWlsSCAtIHRvdGFsR3JpZEgpICogMC41ICsgdGhpcy50aWxlSCAqIDAuODUgKyB0aGlzLnBhblk7XG4gIH1cblxuICBwcml2YXRlIGdyaWRUb1NjcmVlbihneDogbnVtYmVyLCBneTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5vcmlnaW5YICsgKGd4IC0gZ3kpICogKHRoaXMudGlsZVcgKiAwLjUpLFxuICAgICAgeTogdGhpcy5vcmlnaW5ZICsgKGd4ICsgZ3kpICogKHRoaXMudGlsZUggKiAwLjUpLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHNjcmVlblRvR3JpZChzeDogbnVtYmVyLCBzeTogbnVtYmVyKTogeyBneDogbnVtYmVyOyBneTogbnVtYmVyIH0gfCBudWxsIHtcbiAgICBjb25zdCBkeCA9IHN4IC0gdGhpcy5vcmlnaW5YO1xuICAgIGNvbnN0IGR5ID0gc3kgLSB0aGlzLm9yaWdpblk7XG4gICAgY29uc3QgaGFsZlcgPSB0aGlzLnRpbGVXICogMC41O1xuICAgIGNvbnN0IGhhbGZIID0gdGhpcy50aWxlSCAqIDAuNTtcbiAgICBjb25zdCBneCA9IE1hdGguZmxvb3IoKGR4IC8gaGFsZlcgKyBkeSAvIGhhbGZIKSAqIDAuNSk7XG4gICAgY29uc3QgZ3kgPSBNYXRoLmZsb29yKChkeSAvIGhhbGZIIC0gZHggLyBoYWxmVykgKiAwLjUpO1xuICAgIGlmIChneCA8IDAgfHwgZ3kgPCAwIHx8IGd4ID49IEdSSURfU0laRSB8fCBneSA+PSBHUklEX1NJWkUpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IGd4LCBneSB9O1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIb3ZlcihzeDogbnVtYmVyLCBzeTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2ltLmlzUGF1c2VkKCkpIHtcbiAgICAgIHRoaXMuaG92ZXJlZFRpbGUgPSBudWxsO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBuZXh0ID0gdGhpcy5zY3JlZW5Ub0dyaWQoc3gsIHN5KTtcbiAgICBjb25zdCBwcmV2ID0gdGhpcy5ob3ZlcmVkVGlsZTtcbiAgICBpZiAobmV4dCAmJiAoIXByZXYgfHwgcHJldi5neCAhPT0gbmV4dC5neCB8fCBwcmV2Lmd5ICE9PSBuZXh0Lmd5KSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdob3ZlcicpO1xuICAgIH1cbiAgICB0aGlzLmhvdmVyZWRUaWxlID0gbmV4dDtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVGlsZVRhcChneDogbnVtYmVyLCBneTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdG9vbCA9IHRoaXMuc2ltLnN0YXRlLnNlbGVjdGVkVG9vbDtcbiAgICBjb25zdCB0aWxlID0gdGhpcy5zaW0uZ2V0VGlsZShneCwgZ3kpO1xuICAgIGlmICghdGlsZSkgcmV0dXJuO1xuXG4gICAgaWYgKHRvb2wgPT09ICdpbnNwZWN0Jykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgaWYgKHRpbGUuYnVpbGRpbmcpIHtcbiAgICAgICAgY29uc3QgZGVmID0gQlVJTERJTkdfREVGU1t0aWxlLmJ1aWxkaW5nXTtcbiAgICAgICAgdGhpcy5zaW0uZW1pdCgnaW5zcGVjdF90aWxlJywgeyB0aWxlLCBkZWYgfSk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2ltLnN0YXRlLnByb3Rlc3QuYWN0aXZlICYmIGd4ID09PSB0aGlzLnNpbS5zdGF0ZS5wcm90ZXN0Lmd4ICYmIGd5ID09PSB0aGlzLnNpbS5zdGF0ZS5wcm90ZXN0Lmd5KSB7XG4gICAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLnNpbS5nZXRDb25jZXB0KCdwcm90ZXN0X3RyaWdnZXJlZCcpO1xuICAgICAgICBpZiAoY2FyZCkgdGhpcy5zaW0uZW1pdCgnY29uY2VwdCcsIGNhcmQpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0b29sID09PSAnZGVtb2xpc2gnKSB7XG4gICAgICBpZiAodGhpcy5zaW0uZGVtb2xpc2hUaWxlKGd4LCBneSkpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIDAuOCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUGxhY2UgVGhpcmQgUGxhY2VcbiAgICBjb25zdCBjaGVjayA9IHRoaXMuc2ltLmNhblBsYWNlKGd4LCBneSwgdG9vbCk7XG4gICAgaWYgKGNoZWNrLm9rKSB7XG4gICAgICB0aGlzLnNpbS5wbGFjZUJ1aWxkaW5nKGd4LCBneSwgdG9vbCk7XG4gICAgfSBlbHNlIGlmIChjaGVjay5yZWFzb24pIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCAwLjY1KTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKGd4LCBneSk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHBvcy54LCBwb3MueSAtIDEyLCBjaGVjay5yZWFzb24sICcjYjgzYjNiJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkQnVpbGRpbmdTcHJpdGVzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3Qgc3ByIG9mIHRoaXMuYnVpbGRpbmdTcHJpdGVzLnZhbHVlcygpKSB7XG4gICAgICBzcHIuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmJ1aWxkaW5nU3ByaXRlcy5jbGVhcigpO1xuXG4gICAgZm9yIChsZXQgZ3kgPSAwOyBneSA8IEdSSURfU0laRTsgZ3krKykge1xuICAgICAgZm9yIChsZXQgZ3ggPSAwOyBneCA8IEdSSURfU0laRTsgZ3grKykge1xuICAgICAgICBjb25zdCB0aWxlID0gdGhpcy5zaW0uZ2V0VGlsZShneCwgZ3kpO1xuICAgICAgICBpZiAodGlsZSAmJiB0aWxlLmJ1aWxkaW5nKSB7XG4gICAgICAgICAgdGhpcy5jcmVhdGVCdWlsZGluZ1Nwcml0ZShneCwgZ3ksIHRpbGUuYnVpbGRpbmcsIGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQnVpbGRpbmdTcHJpdGUoXG4gICAgZ3g6IG51bWJlcixcbiAgICBneTogbnVtYmVyLFxuICAgIHR5cGU6IEJ1aWxkaW5nVHlwZSxcbiAgICBhbmltYXRlUG9wOiBib29sZWFuXG4gICk6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB7XG4gICAgY29uc3QgZGVmID0gQlVJTERJTkdfREVGU1t0eXBlXTtcbiAgICBjb25zdCBrZXkgPSBgJHtneH0sJHtneX1gO1xuICAgIGNvbnN0IGV4aXN0aW5nID0gdGhpcy5idWlsZGluZ1Nwcml0ZXMuZ2V0KGtleSk7XG4gICAgaWYgKGV4aXN0aW5nKSBleGlzdGluZy5kZXN0cm95KCk7XG5cbiAgICBjb25zdCBwb3MgPSB0aGlzLmdyaWRUb1NjcmVlbihneCwgZ3kpO1xuICAgIGNvbnN0IHNjYWxlID0gKHRoaXMudGlsZVcgKiAxLjA0KSAvIGRlZi5iYXNlV2lkdGhQeDtcblxuICAgIGNvbnN0IHNwciA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UocG9zLngsIHBvcy55ICsgdGhpcy50aWxlSCAqIDAuNTIsIGRlZi5zcHJpdGVLZXkpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC45OSlcbiAgICAgIC5zZXRTY2FsZShzY2FsZSlcbiAgICAgIC5zZXREZXB0aCgyMCArIChneCArIGd5KSAqIDEwICsgKGd5ICogMC4xKSk7XG5cbiAgICB0aGlzLmJ1aWxkaW5nU3ByaXRlcy5zZXQoa2V5LCBzcHIpO1xuXG4gICAgaWYgKGFuaW1hdGVQb3ApIHtcbiAgICAgIHNwci5zZXRTY2FsZShzY2FsZSAqIDAuMzUsIHNjYWxlICogMC4xNSk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBzcHIsXG4gICAgICAgIHNjYWxlWDogc2NhbGUgKiAxLjA3LFxuICAgICAgICBzY2FsZVk6IHNjYWxlICogMS4xMixcbiAgICAgICAgZHVyYXRpb246IDE1MCxcbiAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgICAgdGFyZ2V0czogc3ByLFxuICAgICAgICAgICAgc2NhbGVYOiBzY2FsZSxcbiAgICAgICAgICAgIHNjYWxlWTogc2NhbGUsXG4gICAgICAgICAgICBkdXJhdGlvbjogMTMwLFxuICAgICAgICAgICAgZWFzZTogJ1NpbmUuZWFzZUluT3V0JyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHJldHVybiBzcHI7XG4gIH1cblxuICBwcml2YXRlIHJlcG9zaXRpb25BbGxTcHJpdGVzKCk6IHZvaWQge1xuICAgIGZvciAobGV0IGd5ID0gMDsgZ3kgPCBHUklEX1NJWkU7IGd5KyspIHtcbiAgICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPCBHUklEX1NJWkU7IGd4KyspIHtcbiAgICAgICAgY29uc3QgdGlsZSA9IHRoaXMuc2ltLmdldFRpbGUoZ3gsIGd5KTtcbiAgICAgICAgaWYgKCF0aWxlIHx8ICF0aWxlLmJ1aWxkaW5nKSBjb250aW51ZTtcbiAgICAgICAgY29uc3Qgc3ByID0gdGhpcy5idWlsZGluZ1Nwcml0ZXMuZ2V0KGAke2d4fSwke2d5fWApO1xuICAgICAgICBpZiAoIXNwcikgY29udGludWU7XG4gICAgICAgIGNvbnN0IGRlZiA9IEJVSUxESU5HX0RFRlNbdGlsZS5idWlsZGluZ107XG4gICAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKGd4LCBneSk7XG4gICAgICAgIGNvbnN0IHNjYWxlID0gKHRoaXMudGlsZVcgKiAxLjA0KSAvIGRlZi5iYXNlV2lkdGhQeDtcbiAgICAgICAgc3ByLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSArIHRoaXMudGlsZUggKiAwLjUyKTtcbiAgICAgICAgc3ByLnNldFNjYWxlKHNjYWxlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9uQnVpbGRpbmdQbGFjZWQoZXY6IFBsYWNlbWVudEV2ZW50KTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwbGFjZScpO1xuICAgIHRoaXMuY3JlYXRlQnVpbGRpbmdTcHJpdGUoZXYuZ3gsIGV2Lmd5LCBldi50eXBlLCB0cnVlKTtcblxuICAgIGNvbnN0IHBvcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKGV2Lmd4LCBldi5neSk7XG4gICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChcbiAgICAgIHBvcy54LFxuICAgICAgcG9zLnkgLSAzNCxcbiAgICAgIGArJHtldi5wcm94aW1pdHkudHJ1c3REZWx0YX0lIFRydXN0IFx1MDBCNyArJHtldi5wcm94aW1pdHkuc2FmZXR5RGVsdGF9JSBTYWZldHlgLFxuICAgICAgJyMyZTdkNDcnXG4gICAgKTtcbiAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHBvcy54LCBwb3MueSAtIDEyLCBgLSQke2V2LmNvc3R9YCwgJyNiNTRhMmInKTtcblxuICAgIGlmIChldi5wcm94aW1pdHkuc3luZXJneVRpbGVzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbWlsZXN0b25lJywgMS4wNik7XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gd2FybSBjZWxlYnJhdG9yeSBkdXN0IHB1ZmZzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gODtcbiAgICAgIGNvbnN0IHB1ZmYgPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKHBvcy54LCBwb3MueSArIHRoaXMudGlsZUggKiAwLjI1LCA1LCAweGZmZTRhMCwgMC45KVxuICAgICAgICAuc2V0RGVwdGgoNjAwKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHB1ZmYsXG4gICAgICAgIHg6IHBvcy54ICsgTWF0aC5jb3MoYW5nKSAqICh0aGlzLnRpbGVXICogMC4zNiksXG4gICAgICAgIHk6IHBvcy55ICsgdGhpcy50aWxlSCAqIDAuMjUgKyBNYXRoLnNpbihhbmcpICogKHRoaXMudGlsZUggKiAwLjM2KSAtIDEwLFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgc2NhbGU6IDAuMixcbiAgICAgICAgZHVyYXRpb246IDQyMCxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBwdWZmLmRlc3Ryb3koKSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25CdWlsZGluZ0RlbW9saXNoZWQoZXY6IERlbW9saXNoRXZlbnQpOiB2b2lkIHtcbiAgICBjb25zdCBrZXkgPSBgJHtldi5neH0sJHtldi5neX1gO1xuICAgIGNvbnN0IHNwciA9IHRoaXMuYnVpbGRpbmdTcHJpdGVzLmdldChrZXkpO1xuICAgIGlmIChzcHIpIHtcbiAgICAgIHNwci5kZXN0cm95KCk7XG4gICAgICB0aGlzLmJ1aWxkaW5nU3ByaXRlcy5kZWxldGUoa2V5KTtcbiAgICB9XG4gICAgY29uc3QgcG9zID0gdGhpcy5ncmlkVG9TY3JlZW4oZXYuZ3gsIGV2Lmd5KTtcbiAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHBvcy54LCBwb3MueSAtIDE4LCBgKyQke2V2LnJlZnVuZH0gUmVmdW5kYCwgJyM4YjVlMzQnKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ1RleHQoXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBtc2c6IHN0cmluZyxcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIHNraXAgPSBmYWxzZVxuICApOiB2b2lkIHtcbiAgICBpZiAoc2tpcCkgcmV0dXJuO1xuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBtc2csIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTdweCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjZmZmYWYwJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDg1MCk7XG4gICAgdGhpcy5mbG9hdGluZ0xhYmVscy5wdXNoKHtcbiAgICAgIHRleHQ6IHR4dCxcbiAgICAgIHZ5OiAtMjYsXG4gICAgICBsaWZlOiAwLFxuICAgICAgbWF4TGlmZTogMS40NSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Jbml0aWFsUGVkZXN0cmlhbnMoKTogdm9pZCB7XG4gICAgdGhpcy5wZWRlc3RyaWFucyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTI7IGkrKykge1xuICAgICAgdGhpcy5hZGRQZWRlc3RyaWFuKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZGRQZWRlc3RyaWFuKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnJvYWRUaWxlcy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBjb25zdCBzdGFydCA9IHRoaXMucm9hZFRpbGVzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHRoaXMucm9hZFRpbGVzLmxlbmd0aCldO1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLnBpY2tOZXh0Um9hZE5laWdoYm9yKHN0YXJ0Lmd4LCBzdGFydC5neSk7XG4gICAgY29uc3QgcGFsZXR0ZSA9IFsweGQ0NmE0MywgMHg0YThkYjcsIDB4NWM5NDZlLCAweGUyYTIzOCwgMHg4ZDViOGMsIDB4Yzc1MjUyXTtcbiAgICBjb25zdCBoYXRzID0gWzB4ZjdlYmQ3LCAweDRiMzgyYSwgMHhlOGI5NTQsIDB4M2I2OTc4XTtcblxuICAgIHRoaXMucGVkZXN0cmlhbnMucHVzaCh7XG4gICAgICBneDogc3RhcnQuZ3gsXG4gICAgICBneTogc3RhcnQuZ3ksXG4gICAgICB0YXJnZXRHeDogbmV4dC5neCxcbiAgICAgIHRhcmdldEd5OiBuZXh0Lmd5LFxuICAgICAgcHJvZ3Jlc3M6IE1hdGgucmFuZG9tKCksXG4gICAgICBzcGVlZDogMC40MiArIE1hdGgucmFuZG9tKCkgKiAwLjM0LFxuICAgICAgc2hpcnRDb2xvcjogcGFsZXR0ZVtNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBwYWxldHRlLmxlbmd0aCldLFxuICAgICAgaGF0Q29sb3I6IGhhdHNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogaGF0cy5sZW5ndGgpXSxcbiAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBsYW5lT2Zmc2V0WDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4yNCxcbiAgICAgIGxhbmVPZmZzZXRZOiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjI0LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwaWNrTmV4dFJvYWROZWlnaGJvcihcbiAgICBneDogbnVtYmVyLFxuICAgIGd5OiBudW1iZXIsXG4gICAgYXZvaWRHeCA9IC0xLFxuICAgIGF2b2lkR3kgPSAtMVxuICApOiB7IGd4OiBudW1iZXI7IGd5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgZGlycyA9IFtcbiAgICAgIFsxLCAwXSxcbiAgICAgIFstMSwgMF0sXG4gICAgICBbMCwgMV0sXG4gICAgICBbMCwgLTFdLFxuICAgIF07XG4gICAgY29uc3Qgb3B0aW9uczogQXJyYXk8eyBneDogbnVtYmVyOyBneTogbnVtYmVyIH0+ID0gW107XG4gICAgZm9yIChjb25zdCBbZHgsIGR5XSBvZiBkaXJzKSB7XG4gICAgICBjb25zdCB0ID0gdGhpcy5zaW0uZ2V0VGlsZShneCArIGR4LCBneSArIGR5KTtcbiAgICAgIGlmICh0ICYmIHQua2luZCA9PT0gJ3JvYWQnKSB7XG4gICAgICAgIG9wdGlvbnMucHVzaCh7IGd4OiB0Lmd4LCBneTogdC5neSB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKG9wdGlvbnMubGVuZ3RoID09PSAwKSByZXR1cm4geyBneCwgZ3kgfTtcbiAgICBjb25zdCBmaWx0ZXJlZCA9IG9wdGlvbnMuZmlsdGVyKChvKSA9PiAhKG8uZ3ggPT09IGF2b2lkR3ggJiYgby5neSA9PT0gYXZvaWRHeSkpO1xuICAgIGNvbnN0IHBvb2wgPSBmaWx0ZXJlZC5sZW5ndGggPiAwID8gZmlsdGVyZWQgOiBvcHRpb25zO1xuICAgIHJldHVybiBwb29sW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHBvb2wubGVuZ3RoKV07XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjEpO1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG5cbiAgICAvLyBTdGVwIHNpbXVsYXRpb25cbiAgICB0aGlzLnNpbS5zdGVwKGR0KTtcblxuICAgIC8vIFNtb290aGx5IGludGVycG9sYXRlIHZpc3VhbCB0cnVzdCBmb3IgYXRtb3NwaGVyaWMgZGVzYXR1cmF0aW9uL2Jsb29tXG4gICAgdGhpcy52aXN1YWxUcnVzdCArPSAodGhpcy5zaW0uc3RhdGUuY2l2aWNUcnVzdCAtIHRoaXMudmlzdWFsVHJ1c3QpICogTWF0aC5taW4oMSwgZHQgKiAzLjUpO1xuXG4gICAgLy8gU2NhbGUgcGVkZXN0cmlhbiBwb3B1bGF0aW9uIHdpdGggRm9vdC1UcmFmZmljIFNhZmV0eSAmIFRydXN0XG4gICAgY29uc3QgZGVzaXJlZFBlZHMgPSBNYXRoLnJvdW5kKFxuICAgICAgOCArICgodGhpcy5zaW0uc3RhdGUuZm9vdFRyYWZmaWNTYWZldHkgKyB0aGlzLnNpbS5zdGF0ZS5jaXZpY1RydXN0KSAvIDIwMCkgKiAyMlxuICAgICk7XG4gICAgaWYgKHRoaXMucGVkZXN0cmlhbnMubGVuZ3RoIDwgZGVzaXJlZFBlZHMpIHtcbiAgICAgIHRoaXMuYWRkUGVkZXN0cmlhbigpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5wZWRlc3RyaWFucy5sZW5ndGggPiBkZXNpcmVkUGVkcykge1xuICAgICAgdGhpcy5wZWRlc3RyaWFucy5wb3AoKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVBlZGVzdHJpYW5zKGR0KTtcbiAgICB0aGlzLnVwZGF0ZUZsb2F0aW5nTGFiZWxzKGR0KTtcblxuICAgIC8vIFJlbmRlciBsYXllcnNcbiAgICB0aGlzLmRyYXdCYWNrZ3JvdW5kKCk7XG4gICAgdGhpcy5kcmF3R3JvdW5kKCk7XG4gICAgdGhpcy5kcmF3UGVkZXN0cmlhbnNBbmRQcm90ZXN0KCk7XG4gICAgdGhpcy5kcmF3SG92ZXJBbmRPdmVybGF5cygpO1xuICAgIHRoaXMudXBkYXRlQnVpbGRpbmdUaW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQZWRlc3RyaWFucyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcHJvdGVzdCA9IHRoaXMuc2ltLnN0YXRlLnByb3Rlc3Q7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGVkZXN0cmlhbnMpIHtcbiAgICAgIGxldCBzcGVlZE11bHQgPSAxO1xuICAgICAgaWYgKHByb3Rlc3QuYWN0aXZlKSB7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHAuZ3ggLSBwcm90ZXN0Lmd4LCBwLmd5IC0gcHJvdGVzdC5neSk7XG4gICAgICAgIGlmIChkaXN0IDwgMS43KSB7XG4gICAgICAgICAgc3BlZWRNdWx0ID0gMC4yNTsgLy8gcHJvdGVzdCBzbG93cyBmb290IHRyYWZmaWNcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcC5wcm9ncmVzcyArPSBwLnNwZWVkICogc3BlZWRNdWx0ICogZHQ7XG4gICAgICBwLnBoYXNlICs9IGR0ICogOSAqIHNwZWVkTXVsdDtcbiAgICAgIGlmIChwLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgY29uc3QgcHJldkd4ID0gcC5neDtcbiAgICAgICAgY29uc3QgcHJldkd5ID0gcC5neTtcbiAgICAgICAgcC5neCA9IHAudGFyZ2V0R3g7XG4gICAgICAgIHAuZ3kgPSBwLnRhcmdldEd5O1xuICAgICAgICBwLnByb2dyZXNzIC09IDE7XG4gICAgICAgIGNvbnN0IG5leHQgPSB0aGlzLnBpY2tOZXh0Um9hZE5laWdoYm9yKHAuZ3gsIHAuZ3ksIHByZXZHeCwgcHJldkd5KTtcbiAgICAgICAgcC50YXJnZXRHeCA9IG5leHQuZ3g7XG4gICAgICAgIHAudGFyZ2V0R3kgPSBuZXh0Lmd5O1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRmxvYXRpbmdMYWJlbHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmZsb2F0aW5nTGFiZWxzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmbCA9IHRoaXMuZmxvYXRpbmdMYWJlbHNbaV07XG4gICAgICBmbC5saWZlICs9IGR0O1xuICAgICAgZmwudGV4dC55ICs9IGZsLnZ5ICogZHQ7XG4gICAgICBjb25zdCByYXRpbyA9IGZsLmxpZmUgLyBmbC5tYXhMaWZlO1xuICAgICAgZmwudGV4dC5zZXRBbHBoYShyYXRpbyA+IDAuNjUgPyBNYXRoLm1heCgwLCAxIC0gKHJhdGlvIC0gMC42NSkgLyAwLjM1KSA6IDEpO1xuICAgICAgaWYgKGZsLmxpZmUgPj0gZmwubWF4TGlmZSkge1xuICAgICAgICBmbC50ZXh0LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5mbG9hdGluZ0xhYmVscy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2dyb3VuZCgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3Qgd2FybXRoID0gUGhhc2VyLk1hdGguQ2xhbXAoKHRoaXMudmlzdWFsVHJ1c3QgLSAxNSkgLyA3MCwgMCwgMSk7XG5cbiAgICBjb25zdCB0b3BDb2wgPSBsZXJwSGV4KDB4YzljZGQxLCAweGY3ZWNkNywgd2FybXRoKTtcbiAgICBjb25zdCBib3RDb2wgPSBsZXJwSGV4KDB4YjhiZWM0LCAweGU4ZDliZSwgd2FybXRoKTtcblxuICAgIHRoaXMuYmdHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMuYmdHcmFwaGljcy5maWxsR3JhZGllbnRTdHlsZSh0b3BDb2wsIHRvcENvbCwgYm90Q29sLCBib3RDb2wsIDEpO1xuICAgIHRoaXMuYmdHcmFwaGljcy5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBzdW5saXQgcmFkaWFsIGdsb3cgd2hlbiB0cnVzdCBpcyBibG9vbWluZ1xuICAgIGlmICh3YXJtdGggPiAwLjM1KSB7XG4gICAgICBjb25zdCBnbG93QWxwaGEgPSAod2FybXRoIC0gMC4zNSkgKiAwLjIyO1xuICAgICAgdGhpcy5iZ0dyYXBoaWNzLmZpbGxTdHlsZSgweGZmZjRjMiwgZ2xvd0FscGhhKTtcbiAgICAgIHRoaXMuYmdHcmFwaGljcy5maWxsQ2lyY2xlKHcgKiAwLjUsIHRoaXMub3JpZ2luWSArIEdSSURfU0laRSAqIHRoaXMudGlsZUggKiAwLjQsIE1hdGgubWF4KHcsIGgpICogMC40Mik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R3JvdW5kKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdyb3VuZEdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHdhcm10aCA9IFBoYXNlci5NYXRoLkNsYW1wKCh0aGlzLnZpc3VhbFRydXN0IC0gMTUpIC8gNzAsIDAsIDEpO1xuICAgIGNvbnN0IGh3ID0gdGhpcy50aWxlVyAqIDAuNTtcbiAgICBjb25zdCBoaCA9IHRoaXMudGlsZUggKiAwLjU7XG4gICAgY29uc3Qgc2xhYkRlcHRoID0gTWF0aC5tYXgoMTAsIHRoaXMudGlsZUggKiAwLjMyKTtcblxuICAgIC8vIENvbG9ycyBzaGlmdCBmcm9tIGRlc2F0dXJhdGVkIGNvb2wgZ3JheS1vbGl2ZSB0byB3YXJtIHN1bmxpdCBzYWdlICYgc2FuZHN0b25lXG4gICAgY29uc3QgZ3Jhc3NMaWdodCA9IGxlcnBIZXgoMHhhOGFiYTgsIDB4YjdkNDlhLCB3YXJtdGgpO1xuICAgIGNvbnN0IGdyYXNzRGFyayA9IGxlcnBIZXgoMHg5ZWEyOWUsIDB4YThjOThhLCB3YXJtdGgpO1xuICAgIGNvbnN0IGdyYXNzU3Ryb2tlID0gbGVycEhleCgweDg4OGQ4OSwgMHg4ZWIwNzQsIHdhcm10aCk7XG5cbiAgICBjb25zdCByb2FkRmlsbCA9IGxlcnBIZXgoMHg5YTllYTMsIDB4YmFiMGEwLCB3YXJtdGgpO1xuICAgIGNvbnN0IHNpZGV3YWxrU3Ryb2tlID0gbGVycEhleCgweGI3YmNjMiwgMHhlN2RjYzgsIHdhcm10aCk7XG4gICAgY29uc3QgbGFuZUNvbG9yID0gbGVycEhleCgweGM2Y2JkMCwgMHhmZGY1ZTYsIHdhcm10aCk7XG5cbiAgICBjb25zdCBlYXJ0aExlZnQgPSBsZXJwSGV4KDB4N2M4MDg1LCAweGE4OGI2Yywgd2FybXRoKTtcbiAgICBjb25zdCBlYXJ0aFJpZ2h0ID0gbGVycEhleCgweDY5NmQ3MiwgMHg4YzcxNTUsIHdhcm10aCk7XG5cbiAgICAvLyBEcmF3IGlzb21ldHJpYyB0aWxlc1xuICAgIGZvciAobGV0IGd5ID0gMDsgZ3kgPCBHUklEX1NJWkU7IGd5KyspIHtcbiAgICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPCBHUklEX1NJWkU7IGd4KyspIHtcbiAgICAgICAgY29uc3QgdGlsZSA9IHRoaXMuc2ltLmdldFRpbGUoZ3gsIGd5KTtcbiAgICAgICAgaWYgKCF0aWxlKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgeyB4LCB5IH0gPSB0aGlzLmdyaWRUb1NjcmVlbihneCwgZ3kpO1xuXG4gICAgICAgIGNvbnN0IHRvcCA9IHsgeCwgeTogeSAtIGhoIH07XG4gICAgICAgIGNvbnN0IHJpZ2h0ID0geyB4OiB4ICsgaHcsIHkgfTtcbiAgICAgICAgY29uc3QgYm90dG9tID0geyB4LCB5OiB5ICsgaGggfTtcbiAgICAgICAgY29uc3QgbGVmdCA9IHsgeDogeCAtIGh3LCB5IH07XG5cbiAgICAgICAgaWYgKHRpbGUua2luZCA9PT0gJ3JvYWQnKSB7XG4gICAgICAgICAgLy8gU2lkZXdhbGsgb3V0ZXIgYm9yZGVyICsgd2FybSBhdmVudWUgY2VudGVyXG4gICAgICAgICAgZy5maWxsU3R5bGUoc2lkZXdhbGtTdHJva2UsIDEpO1xuICAgICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgICAgZy5tb3ZlVG8odG9wLngsIHRvcC55KTtcbiAgICAgICAgICBnLmxpbmVUbyhyaWdodC54LCByaWdodC55KTtcbiAgICAgICAgICBnLmxpbmVUbyhib3R0b20ueCwgYm90dG9tLnkpO1xuICAgICAgICAgIGcubGluZVRvKGxlZnQueCwgbGVmdC55KTtcbiAgICAgICAgICBnLmNsb3NlUGF0aCgpO1xuICAgICAgICAgIGcuZmlsbFBhdGgoKTtcblxuICAgICAgICAgIC8vIElubmVyIGFzcGhhbHQvY29iYmxlIHJvYWRcbiAgICAgICAgICBjb25zdCBpbnNldCA9IDAuODtcbiAgICAgICAgICBnLmZpbGxTdHlsZShyb2FkRmlsbCwgMSk7XG4gICAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgICBnLm1vdmVUbyh4LCB5IC0gaGggKiBpbnNldCk7XG4gICAgICAgICAgZy5saW5lVG8oeCArIGh3ICogaW5zZXQsIHkpO1xuICAgICAgICAgIGcubGluZVRvKHgsIHkgKyBoaCAqIGluc2V0KTtcbiAgICAgICAgICBnLmxpbmVUbyh4IC0gaHcgKiBpbnNldCwgeSk7XG4gICAgICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgICAgICBnLmZpbGxQYXRoKCk7XG5cbiAgICAgICAgICAvLyBDcmlzcCBzdWJ0bGUgZGFzaGVkIGNlbnRlciBsaW5lIGFsb25nIHJvYWQgYXhpc1xuICAgICAgICAgIGcubGluZVN0eWxlKDEuNSwgbGFuZUNvbG9yLCAwLjU1KTtcbiAgICAgICAgICBjb25zdCBoYXNIID1cbiAgICAgICAgICAgIHRoaXMuc2ltLmdldFRpbGUoZ3ggLSAxLCBneSk/LmtpbmQgPT09ICdyb2FkJyB8fFxuICAgICAgICAgICAgdGhpcy5zaW0uZ2V0VGlsZShneCArIDEsIGd5KT8ua2luZCA9PT0gJ3JvYWQnO1xuICAgICAgICAgIGNvbnN0IGhhc1YgPVxuICAgICAgICAgICAgdGhpcy5zaW0uZ2V0VGlsZShneCwgZ3kgLSAxKT8ua2luZCA9PT0gJ3JvYWQnIHx8XG4gICAgICAgICAgICB0aGlzLnNpbS5nZXRUaWxlKGd4LCBneSArIDEpPy5raW5kID09PSAncm9hZCc7XG4gICAgICAgICAgaWYgKGhhc0gpIHtcbiAgICAgICAgICAgIGcubGluZUJldHdlZW4oeCAtIGh3ICogMC4zNSwgeSAtIGhoICogMC4zNSwgeCArIGh3ICogMC4zNSwgeSArIGhoICogMC4zNSk7XG4gICAgICAgICAgfVxuICAgICAgICAgIGlmIChoYXNWKSB7XG4gICAgICAgICAgICBnLmxpbmVCZXR3ZWVuKHggKyBodyAqIDAuMzUsIHkgLSBoaCAqIDAuMzUsIHggLSBodyAqIDAuMzUsIHkgKyBoaCAqIDAuMzUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjb25zdCBpc0FsdCA9IChneCArIGd5KSAlIDIgPT09IDA7XG4gICAgICAgICAgZy5maWxsU3R5bGUoaXNBbHQgPyBncmFzc0xpZ2h0IDogZ3Jhc3NEYXJrLCAxKTtcbiAgICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGcubW92ZVRvKHRvcC54LCB0b3AueSk7XG4gICAgICAgICAgZy5saW5lVG8ocmlnaHQueCwgcmlnaHQueSk7XG4gICAgICAgICAgZy5saW5lVG8oYm90dG9tLngsIGJvdHRvbS55KTtcbiAgICAgICAgICBnLmxpbmVUbyhsZWZ0LngsIGxlZnQueSk7XG4gICAgICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgICAgICBnLmZpbGxQYXRoKCk7XG5cbiAgICAgICAgICBnLmxpbmVTdHlsZSgxLCBncmFzc1N0cm9rZSwgMC42NSk7XG4gICAgICAgICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgICAvLyBCbG9vbWluZyB3aWxkZmxvd2VycyBvbiBlbXB0eSBsb3RzIHdoZW4gQ2l2aWMgVHJ1c3QgaXMgaGlnaCFcbiAgICAgICAgICBpZiAodGlsZS5raW5kID09PSAnZW1wdHknICYmIHdhcm10aCA+IDAuNTUpIHtcbiAgICAgICAgICAgIGNvbnN0IGZsb3dlckFscGhhID0gTWF0aC5taW4oMSwgKHdhcm10aCAtIDAuNTUpICogMi4yKTtcbiAgICAgICAgICAgIGNvbnN0IHNlZWQgPSAoZ3ggKiAxMyArIGd5ICogNykgJSA1O1xuICAgICAgICAgICAgaWYgKHNlZWQgPCAzKSB7XG4gICAgICAgICAgICAgIGcuZmlsbFN0eWxlKHNlZWQgPT09IDAgPyAweGY3ZDA2MCA6IHNlZWQgPT09IDEgPyAweGVlODU3MiA6IDB4ZmZmOGU3LCBmbG93ZXJBbHBoYSk7XG4gICAgICAgICAgICAgIGcuZmlsbENpcmNsZSh4IC0gaHcgKiAwLjIyICsgc2VlZCAqIDYsIHkgLSBoaCAqIDAuMDgsIDIuMyk7XG4gICAgICAgICAgICAgIGcuZmlsbENpcmNsZSh4ICsgaHcgKiAwLjE4IC0gc2VlZCAqIDQsIHkgKyBoaCAqIDAuMTQsIDIuMCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRGlvcmFtYSAzRCBzbGFiIHNpZGVzIG9uIGZyb250IGVkZ2VzXG4gICAgICAgIGlmIChneSA9PT0gR1JJRF9TSVpFIC0gMSkge1xuICAgICAgICAgIGcuZmlsbFN0eWxlKGVhcnRoTGVmdCwgMSk7XG4gICAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgICBnLm1vdmVUbyhsZWZ0LngsIGxlZnQueSk7XG4gICAgICAgICAgZy5saW5lVG8oYm90dG9tLngsIGJvdHRvbS55KTtcbiAgICAgICAgICBnLmxpbmVUbyhib3R0b20ueCwgYm90dG9tLnkgKyBzbGFiRGVwdGgpO1xuICAgICAgICAgIGcubGluZVRvKGxlZnQueCwgbGVmdC55ICsgc2xhYkRlcHRoKTtcbiAgICAgICAgICBnLmNsb3NlUGF0aCgpO1xuICAgICAgICAgIGcuZmlsbFBhdGgoKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoZ3ggPT09IEdSSURfU0laRSAtIDEpIHtcbiAgICAgICAgICBnLmZpbGxTdHlsZShlYXJ0aFJpZ2h0LCAxKTtcbiAgICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGcubW92ZVRvKGJvdHRvbS54LCBib3R0b20ueSk7XG4gICAgICAgICAgZy5saW5lVG8ocmlnaHQueCwgcmlnaHQueSk7XG4gICAgICAgICAgZy5saW5lVG8ocmlnaHQueCwgcmlnaHQueSArIHNsYWJEZXB0aCk7XG4gICAgICAgICAgZy5saW5lVG8oYm90dG9tLngsIGJvdHRvbS55ICsgc2xhYkRlcHRoKTtcbiAgICAgICAgICBnLmNsb3NlUGF0aCgpO1xuICAgICAgICAgIGcuZmlsbFBhdGgoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BlZGVzdHJpYW5zQW5kUHJvdGVzdCgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5wZWRlc3RyaWFuR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3Qgd2FybXRoID0gUGhhc2VyLk1hdGguQ2xhbXAoKHRoaXMudmlzdWFsVHJ1c3QgLSAxNSkgLyA3MCwgMCwgMSk7XG4gICAgY29uc3Qgc2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnRpbGVXIC8gMTAwLCAwLjU1LCAxLjI1KTtcblxuICAgIC8vIERyYXcgbGl2ZWx5IHBlZGVzdHJpYW5zIHdhbGtpbmcgc2lkZXdhbGtzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGVkZXN0cmlhbnMpIHtcbiAgICAgIGNvbnN0IGZ4ID0gcC5neCArIChwLnRhcmdldEd4IC0gcC5neCkgKiBwLnByb2dyZXNzICsgcC5sYW5lT2Zmc2V0WDtcbiAgICAgIGNvbnN0IGZ5ID0gcC5neSArIChwLnRhcmdldEd5IC0gcC5neSkgKiBwLnByb2dyZXNzICsgcC5sYW5lT2Zmc2V0WTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKGZ4LCBmeSk7XG4gICAgICBjb25zdCBib2IgPSBNYXRoLmFicyhNYXRoLnNpbihwLnBoYXNlKSkgKiAyLjYgKiBzY2FsZTtcblxuICAgICAgY29uc3QgY29hdENvbG9yID0gbGVycEhleCgweDdjODI4NywgcC5zaGlydENvbG9yLCAwLjM1ICsgd2FybXRoICogMC42NSk7XG5cbiAgICAgIC8vIEdyb3VuZCBzaGFkb3dcbiAgICAgIGcuZmlsbFN0eWxlKDB4MmQyMTE4LCAwLjI0KTtcbiAgICAgIGcuZmlsbEVsbGlwc2UocG9zLngsIHBvcy55ICsgMSwgNyAqIHNjYWxlLCAzLjYgKiBzY2FsZSk7XG5cbiAgICAgIC8vIEJvZHlcbiAgICAgIGcuZmlsbFN0eWxlKGNvYXRDb2xvciwgMSk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChcbiAgICAgICAgcG9zLnggLSAzLjIgKiBzY2FsZSxcbiAgICAgICAgcG9zLnkgLSAxMCAqIHNjYWxlIC0gYm9iLFxuICAgICAgICA2LjQgKiBzY2FsZSxcbiAgICAgICAgOC41ICogc2NhbGUsXG4gICAgICAgIDIuNSAqIHNjYWxlXG4gICAgICApO1xuXG4gICAgICAvLyBIZWFkXG4gICAgICBnLmZpbGxTdHlsZSgweGY1ZDRiMywgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUocG9zLngsIHBvcy55IC0gMTIuNiAqIHNjYWxlIC0gYm9iLCAyLjkgKiBzY2FsZSk7XG5cbiAgICAgIC8vIEhhaXIvSGF0IGFjY2VudFxuICAgICAgZy5maWxsU3R5bGUocC5oYXRDb2xvciwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUocG9zLngsIHBvcy55IC0gMTMuNyAqIHNjYWxlIC0gYm9iLCAyLjMgKiBzY2FsZSk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBSZXNpZGVudCBQcm90ZXN0IHJvYWRibG9jayBpZiBhY3RpdmUhXG4gICAgY29uc3QgcHJvdGVzdCA9IHRoaXMuc2ltLnN0YXRlLnByb3Rlc3Q7XG4gICAgaWYgKHByb3Rlc3QuYWN0aXZlKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmdyaWRUb1NjcmVlbihwcm90ZXN0Lmd4LCBwcm90ZXN0Lmd5KTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDYpO1xuXG4gICAgICAvLyBQdWxzaW5nIHJlZC9hbWJlciByb2FkYmxvY2sgaGlnaGxpZ2h0XG4gICAgICBjb25zdCBodyA9IHRoaXMudGlsZVcgKiAwLjQ2O1xuICAgICAgY29uc3QgaGggPSB0aGlzLnRpbGVIICogMC40NjtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZDE0OTQ5LCAwLjIyICsgcHVsc2UgKiAwLjE2KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhwb3MueCwgcG9zLnkgLSBoaCk7XG4gICAgICBnLmxpbmVUbyhwb3MueCArIGh3LCBwb3MueSk7XG4gICAgICBnLmxpbmVUbyhwb3MueCwgcG9zLnkgKyBoaCk7XG4gICAgICBnLmxpbmVUbyhwb3MueCAtIGh3LCBwb3MueSk7XG4gICAgICBnLmNsb3NlUGF0aCgpO1xuICAgICAgZy5maWxsUGF0aCgpO1xuICAgICAgZy5saW5lU3R5bGUoMi41LCAweGQxNDk0OSwgMC44NSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gUm9hZGJsb2NrIGNvbmVzXG4gICAgICBjb25zdCBjb25lT2Zmc2V0cyA9IFtcbiAgICAgICAgWy0xNiAqIHNjYWxlLCA0ICogc2NhbGVdLFxuICAgICAgICBbMTYgKiBzY2FsZSwgLTQgKiBzY2FsZV0sXG4gICAgICBdO1xuICAgICAgZm9yIChjb25zdCBbY3gsIGN5XSBvZiBjb25lT2Zmc2V0cykge1xuICAgICAgICBnLmZpbGxTdHlsZSgweGU4NmEyYywgMSk7XG4gICAgICAgIGcuZmlsbFRyaWFuZ2xlKFxuICAgICAgICAgIHBvcy54ICsgY3gsXG4gICAgICAgICAgcG9zLnkgKyBjeSAtIDkgKiBzY2FsZSxcbiAgICAgICAgICBwb3MueCArIGN4IC0gNC41ICogc2NhbGUsXG4gICAgICAgICAgcG9zLnkgKyBjeSxcbiAgICAgICAgICBwb3MueCArIGN4ICsgNC41ICogc2NhbGUsXG4gICAgICAgICAgcG9zLnkgKyBjeVxuICAgICAgICApO1xuICAgICAgfVxuXG4gICAgICAvLyA0IGFuaW1hdGVkIHByb3Rlc3RlcnMgaG9sZGluZyBwaWNrZXQgc2lnbnNcbiAgICAgIGNvbnN0IG9mZnNldHMgPSBbXG4gICAgICAgIFstMTIsIC00LCAwXSxcbiAgICAgICAgWzEwLCAtMiwgMS41XSxcbiAgICAgICAgWy0zLCA2LCAzLjBdLFxuICAgICAgICBbNCwgLTgsIDQuNV0sXG4gICAgICBdO1xuICAgICAgZm9yIChjb25zdCBbb3gsIG95LCBwaF0gb2Ygb2Zmc2V0cykge1xuICAgICAgICBjb25zdCBweCA9IHBvcy54ICsgb3ggKiBzY2FsZTtcbiAgICAgICAgY29uc3QgcHkgPSBwb3MueSArIG95ICogc2NhbGU7XG4gICAgICAgIGNvbnN0IHNpZ25Cb2IgPSBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNS41ICsgcGgpICogMyAqIHNjYWxlO1xuXG4gICAgICAgIGcuZmlsbFN0eWxlKDB4M2EyYTIwLCAwLjI4KTtcbiAgICAgICAgZy5maWxsRWxsaXBzZShweCwgcHkgKyAxLCA3ICogc2NhbGUsIDMuNSAqIHNjYWxlKTtcbiAgICAgICAgZy5maWxsU3R5bGUoMHhiODQ2M2UsIDEpO1xuICAgICAgICBnLmZpbGxSb3VuZGVkUmVjdChweCAtIDMgKiBzY2FsZSwgcHkgLSA5LjUgKiBzY2FsZSwgNiAqIHNjYWxlLCA4ICogc2NhbGUsIDIgKiBzY2FsZSk7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZjVkNGIzLCAxKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHB4LCBweSAtIDEyICogc2NhbGUsIDIuOCAqIHNjYWxlKTtcblxuICAgICAgICAvLyBQaWNrZXQgc2lnbiBzdGljayAmIHBsYWNhcmRcbiAgICAgICAgZy5saW5lU3R5bGUoMS42LCAweDVjNDMzMCwgMSk7XG4gICAgICAgIGcubGluZUJldHdlZW4ocHggKyAzICogc2NhbGUsIHB5IC0gNiAqIHNjYWxlLCBweCArIDMgKiBzY2FsZSwgcHkgLSAxOSAqIHNjYWxlICsgc2lnbkJvYik7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmOGU3LCAxKTtcbiAgICAgICAgZy5maWxsUm91bmRlZFJlY3QoXG4gICAgICAgICAgcHggLSA0ICogc2NhbGUsXG4gICAgICAgICAgcHkgLSAyNSAqIHNjYWxlICsgc2lnbkJvYixcbiAgICAgICAgICAxNCAqIHNjYWxlLFxuICAgICAgICAgIDggKiBzY2FsZSxcbiAgICAgICAgICAyICogc2NhbGVcbiAgICAgICAgKTtcbiAgICAgICAgZy5saW5lU3R5bGUoMS40LCAweGQxNDk0OSwgMSk7XG4gICAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICAgICAgcHggLSA0ICogc2NhbGUsXG4gICAgICAgICAgcHkgLSAyNSAqIHNjYWxlICsgc2lnbkJvYixcbiAgICAgICAgICAxNCAqIHNjYWxlLFxuICAgICAgICAgIDggKiBzY2FsZSxcbiAgICAgICAgICAyICogc2NhbGVcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdIb3ZlckFuZE92ZXJsYXlzKCk6IHZvaWQge1xuICAgIGNvbnN0IGdoID0gdGhpcy5ncm91bmRIaWdobGlnaHRHcmFwaGljcztcbiAgICBjb25zdCBnID0gdGhpcy5vdmVybGF5R3JhcGhpY3M7XG4gICAgZ2guY2xlYXIoKTtcbiAgICBnLmNsZWFyKCk7XG4gICAgdGhpcy5naG9zdFNwcml0ZT8uc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5wcmV2aWV3TGFiZWw/LnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2ltLmlzUGF1c2VkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IGh3ID0gdGhpcy50aWxlVyAqIDAuNTtcbiAgICBjb25zdCBoaCA9IHRoaXMudGlsZUggKiAwLjU7XG5cbiAgICAvLyBUdXRvcmlhbCBnbG93aW5nIHJlY29tbWVuZGVkIGxvdHMgKGRyYXduIG9uIGdyb3VuZCBwbGFuZSBiZWxvdyBidWlsZGluZ3MpXG4gICAgY29uc3Qgc3RlcCA9IHRoaXMuc2ltLnN0YXRlLnR1dG9yaWFsU3RlcDtcbiAgICBpZiAoc3RlcCA9PT0gJ3BsYWNlX2xpYnJhcnknIHx8IHN0ZXAgPT09ICdwbGFjZV9wYXJrJykge1xuICAgICAgY29uc3QgdGFyZ2V0VHlwZTogVGhpcmRQbGFjZVR5cGUgPSBzdGVwID09PSAncGxhY2VfbGlicmFyeScgPyAnbGlicmFyeScgOiAncGFyayc7XG4gICAgICBjb25zdCBzcG90cyA9IHRoaXMuc2ltLmdldFJlY29tbWVuZGVkVHV0b3JpYWxUaWxlcyh0YXJnZXRUeXBlKTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC40NSArIDAuNCAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA0LjIpO1xuXG4gICAgICBmb3IgKGNvbnN0IHMgb2Ygc3BvdHMpIHtcbiAgICAgICAgY29uc3QgeyB4LCB5IH0gPSB0aGlzLmdyaWRUb1NjcmVlbihzLmd4LCBzLmd5KTtcbiAgICAgICAgZ2guZmlsbFN0eWxlKDB4ZjRiOTQyLCAwLjIgKyBwdWxzZSAqIDAuMTYpO1xuICAgICAgICBnaC5iZWdpblBhdGgoKTtcbiAgICAgICAgZ2gubW92ZVRvKHgsIHkgLSBoaCAqIDAuOTIpO1xuICAgICAgICBnaC5saW5lVG8oeCArIGh3ICogMC45MiwgeSk7XG4gICAgICAgIGdoLmxpbmVUbyh4LCB5ICsgaGggKiAwLjkyKTtcbiAgICAgICAgZ2gubGluZVRvKHggLSBodyAqIDAuOTIsIHkpO1xuICAgICAgICBnaC5jbG9zZVBhdGgoKTtcbiAgICAgICAgZ2guZmlsbFBhdGgoKTtcbiAgICAgICAgZ2gubGluZVN0eWxlKDIuNSwgMHhlODlmMmMsIDAuNzUgKyBwdWxzZSAqIDAuMjUpO1xuICAgICAgICBnaC5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLmhvdmVyZWRUaWxlKSByZXR1cm47XG4gICAgY29uc3QgeyBneCwgZ3kgfSA9IHRoaXMuaG92ZXJlZFRpbGU7XG4gICAgY29uc3QgdGlsZSA9IHRoaXMuc2ltLmdldFRpbGUoZ3gsIGd5KTtcbiAgICBpZiAoIXRpbGUpIHJldHVybjtcblxuICAgIGNvbnN0IHBvcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKGd4LCBneSk7XG4gICAgY29uc3QgdG9vbCA9IHRoaXMuc2ltLnN0YXRlLnNlbGVjdGVkVG9vbDtcblxuICAgIGlmICh0b29sID09PSAnaW5zcGVjdCcgfHwgdG9vbCA9PT0gJ2RlbW9saXNoJykge1xuICAgICAgY29uc3QgY29sID0gdG9vbCA9PT0gJ2RlbW9saXNoJyAmJiAhdGlsZS5zdGFydGVyICYmIHRpbGUuYnVpbGRpbmcgPyAweGQxNDk0OSA6IDB4NGE4ZGI3O1xuICAgICAgZ2gubGluZVN0eWxlKDMsIGNvbCwgMC45KTtcbiAgICAgIGdoLmJlZ2luUGF0aCgpO1xuICAgICAgZ2gubW92ZVRvKHBvcy54LCBwb3MueSAtIGhoKTtcbiAgICAgIGdoLmxpbmVUbyhwb3MueCArIGh3LCBwb3MueSk7XG4gICAgICBnaC5saW5lVG8ocG9zLngsIHBvcy55ICsgaGgpO1xuICAgICAgZ2gubGluZVRvKHBvcy54IC0gaHcsIHBvcy55KTtcbiAgICAgIGdoLmNsb3NlUGF0aCgpO1xuICAgICAgZ2guc3Ryb2tlUGF0aCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFBsYWNlbWVudCBwcmV2aWV3IGZvciBUaGlyZCBQbGFjZSB0b29sXG4gICAgY29uc3QgY2hlY2sgPSB0aGlzLnNpbS5jYW5QbGFjZShneCwgZ3ksIHRvb2wpO1xuICAgIGNvbnN0IHN0cm9rZUNvbG9yID0gY2hlY2sub2sgPyAweDQzOWM2MiA6IDB4ZDE0OTQ5O1xuICAgIGNvbnN0IGZpbGxDb2xvciA9IGNoZWNrLm9rID8gMHg1Yzk0NmUgOiAweGQxNDk0OTtcblxuICAgIGdoLmZpbGxTdHlsZShmaWxsQ29sb3IsIDAuMjQpO1xuICAgIGdoLmJlZ2luUGF0aCgpO1xuICAgIGdoLm1vdmVUbyhwb3MueCwgcG9zLnkgLSBoaCk7XG4gICAgZ2gubGluZVRvKHBvcy54ICsgaHcsIHBvcy55KTtcbiAgICBnaC5saW5lVG8ocG9zLngsIHBvcy55ICsgaGgpO1xuICAgIGdoLmxpbmVUbyhwb3MueCAtIGh3LCBwb3MueSk7XG4gICAgZ2guY2xvc2VQYXRoKCk7XG4gICAgZ2guZmlsbFBhdGgoKTtcbiAgICBnaC5saW5lU3R5bGUoMywgc3Ryb2tlQ29sb3IsIDAuOTUpO1xuICAgIGdoLnN0cm9rZVBhdGgoKTtcblxuICAgIGlmIChjaGVjay5vaykge1xuICAgICAgY29uc3QgZGVmID0gQlVJTERJTkdfREVGU1t0b29sXTtcbiAgICAgIGNvbnN0IGV2YWxSZXMgPSB0aGlzLnNpbS5ldmFsdWF0ZVBsYWNlbWVudChneCwgZ3ksIHRvb2wpO1xuXG4gICAgICAvLyBEcmF3IGdvbGRlbiBzeW5lcmd5IGxpbmtzIHRvIGFkamFjZW50IEhvbWVzL09mZmljZXMvVGhpcmQgUGxhY2VzXG4gICAgICBmb3IgKGNvbnN0IHN5biBvZiBldmFsUmVzLnN5bmVyZ3lUaWxlcykge1xuICAgICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmdyaWRUb1NjcmVlbihzeW4uZ3gsIHN5bi5neSk7XG4gICAgICAgIGcubGluZVN0eWxlKDMsIDB4ZjJiNTNiLCAwLjkpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHBvcy54LCBwb3MueSwgdGFyZ2V0LngsIHRhcmdldC55KTtcbiAgICAgICAgZy5maWxsU3R5bGUoMHhmMmI1M2IsIDAuOTUpO1xuICAgICAgICBnLmZpbGxDaXJjbGUodGFyZ2V0LngsIHRhcmdldC55LCA0LjUpO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5naG9zdFNwcml0ZSkge1xuICAgICAgICBjb25zdCBzY2FsZSA9ICh0aGlzLnRpbGVXICogMS4wNCkgLyBkZWYuYmFzZVdpZHRoUHg7XG4gICAgICAgIHRoaXMuZ2hvc3RTcHJpdGVcbiAgICAgICAgICAuc2V0VGV4dHVyZShkZWYuc3ByaXRlS2V5KVxuICAgICAgICAgIC5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkgKyB0aGlzLnRpbGVIICogMC41MilcbiAgICAgICAgICAuc2V0U2NhbGUoc2NhbGUpXG4gICAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnByZXZpZXdMYWJlbCkge1xuICAgICAgICBjb25zdCBib251c1RhZyA9IGV2YWxSZXMuc3luZXJneVRpbGVzLmxlbmd0aCA+IDAgPyAnIFx1MjYwNSBTeW5lcmd5IScgOiAnJztcbiAgICAgICAgdGhpcy5wcmV2aWV3TGFiZWxcbiAgICAgICAgICAuc2V0VGV4dChgLSQke2RlZi5jb3N0fSBcdTAwQjcgKyR7ZXZhbFJlcy50cnVzdERlbHRhfSUgVHJ1c3QgXHUwMEI3ICske2V2YWxSZXMuc2FmZXR5RGVsdGF9JSBTYWZldHkke2JvbnVzVGFnfWApXG4gICAgICAgICAgLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSAtIHRoaXMudGlsZUggKiAxLjE1KVxuICAgICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQnVpbGRpbmdUaW50cygpOiB2b2lkIHtcbiAgICAvLyBTdWJ0bGUgY29vbCBkZXNhdHVyYXRpb24gdGludCB3aGVuIENpdmljIFRydXN0IGlzIGxvdzsgcHVyZSB3YXJtIHN1bmxpdCB3aGl0ZSB3aGVuIFRydXN0ID49IDU1JVxuICAgIGNvbnN0IHdhcm10aCA9IFBoYXNlci5NYXRoLkNsYW1wKCh0aGlzLnZpc3VhbFRydXN0IC0gMjApIC8gNDUsIDAsIDEpO1xuICAgIGNvbnN0IHRpbnRDb2xvciA9IGxlcnBIZXgoMHhjOGNmZDYsIDB4ZmZmZmZmLCB3YXJtdGgpO1xuICAgIGZvciAoY29uc3Qgc3ByIG9mIHRoaXMuYnVpbGRpbmdTcHJpdGVzLnZhbHVlcygpKSB7XG4gICAgICBpZiAod2FybXRoID49IDAuOTgpIHtcbiAgICAgICAgc3ByLmNsZWFyVGludCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3ByLnNldFRpbnQodGludENvbG9yKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBCVUlMRElOR19ERUZTLCBHTE9TU0FSWV9FTlRSSUVTLCBUSElSRF9QTEFDRV9PUkRFUiB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBOZWlnaGJvcmhvb2RTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEJ1aWxkaW5nRGVmLCBDb25jZXB0Q2FyZCwgTmVpZ2hib3Job29kU3RhdGUsIFRpbGVEYXRhLCBUb29sTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgUGxhemFBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgUGxhemFVSSB7XG4gIHByaXZhdGUgc2ltOiBOZWlnaGJvcmhvb2RTaW11bGF0aW9uO1xuICBwcml2YXRlIGF1ZGlvOiBQbGF6YUF1ZGlvO1xuXG4gIC8vIEhVRCBlbGVtZW50c1xuICBwcml2YXRlIHVpTGF5ZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvcEh1ZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYm90dG9tRG9jazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnVpbGRCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNlbGVjdGlvbkhpbnQ6IEhUTUxFbGVtZW50O1xuXG4gIC8vIFN0YXQgcmVhZG91dHNcbiAgcHJpdmF0ZSB2YWxCdWRnZXQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbEluY29tZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFySW5jb21lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxUcnVzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFyVHJ1c3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbFNhZmV0eTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFyU2FmZXR5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxIYXBweTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFySGFwcHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBpbGxIYXBweTogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gQ29udGV4dHVhbCBiYW5uZXJzXG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcEJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHByb3Rlc3RQaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb2FsUGlsbDogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gQ29uY2VwdCBtb2RhbFxuICBwcml2YXRlIGNvbmNlcHRPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0VGFnOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRCb2R5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0VGlwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0RXh0cmE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRBY3Rpb25zOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhY3RpdmVDb25jZXB0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIC8vIEJ1dHRvbnNcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5HdWlkZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzZXQ6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgYnVpbGRDYXJkQnV0dG9uczogTWFwPFRvb2xNb2RlLCBIVE1MQnV0dG9uRWxlbWVudD4gPSBuZXcgTWFwKCk7XG5cbiAgY29uc3RydWN0b3Ioc2ltOiBOZWlnaGJvcmhvb2RTaW11bGF0aW9uLCBhdWRpbzogUGxhemFBdWRpbykge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcblxuICAgIHRoaXMudWlMYXllciA9IHRoaXMuZWwoJ3VpLWxheWVyJyk7XG4gICAgdGhpcy50b3BIdWQgPSB0aGlzLmVsKCd0b3AtaHVkJyk7XG4gICAgdGhpcy5ib3R0b21Eb2NrID0gdGhpcy5lbCgnYm90dG9tLWRvY2snKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IHRoaXMuZWwoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmJ0blN0YXJ0ID0gdGhpcy5lbCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idWlsZEJhciA9IHRoaXMuZWwoJ2J1aWxkLWJhcicpO1xuICAgIHRoaXMuc2VsZWN0aW9uSGludCA9IHRoaXMuZWwoJ3NlbGVjdGlvbi1oaW50Jyk7XG5cbiAgICB0aGlzLnZhbEJ1ZGdldCA9IHRoaXMuZWwoJ3ZhbC1idWRnZXQnKTtcbiAgICB0aGlzLnZhbEluY29tZSA9IHRoaXMuZWwoJ3ZhbC1pbmNvbWUnKTtcbiAgICB0aGlzLmJhckluY29tZSA9IHRoaXMuZWwoJ2Jhci1pbmNvbWUnKTtcbiAgICB0aGlzLnZhbFRydXN0ID0gdGhpcy5lbCgndmFsLXRydXN0Jyk7XG4gICAgdGhpcy5iYXJUcnVzdCA9IHRoaXMuZWwoJ2Jhci10cnVzdCcpO1xuICAgIHRoaXMudmFsU2FmZXR5ID0gdGhpcy5lbCgndmFsLXNhZmV0eScpO1xuICAgIHRoaXMuYmFyU2FmZXR5ID0gdGhpcy5lbCgnYmFyLXNhZmV0eScpO1xuICAgIHRoaXMudmFsSGFwcHkgPSB0aGlzLmVsKCd2YWwtaGFwcHknKTtcbiAgICB0aGlzLmJhckhhcHB5ID0gdGhpcy5lbCgnYmFyLWhhcHB5Jyk7XG4gICAgdGhpcy5waWxsSGFwcHkgPSB0aGlzLmVsKCdwaWxsLWhhcHB5Jyk7XG5cbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyID0gdGhpcy5lbCgndHV0b3JpYWwtYmFubmVyJyk7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBCYWRnZSA9IHRoaXMuZWwoJ3R1dG9yaWFsLXN0ZXAtYmFkZ2UnKTtcbiAgICB0aGlzLnR1dG9yaWFsVGV4dCA9IHRoaXMuZWwoJ3R1dG9yaWFsLXRleHQnKTtcbiAgICB0aGlzLnByb3Rlc3RQaWxsID0gdGhpcy5lbCgncHJvdGVzdC1waWxsJyk7XG4gICAgdGhpcy5nb2FsUGlsbCA9IHRoaXMuZWwoJ2dvYWwtcGlsbCcpO1xuXG4gICAgdGhpcy5jb25jZXB0T3ZlcmxheSA9IHRoaXMuZWwoJ2NvbmNlcHQtb3ZlcmxheScpO1xuICAgIHRoaXMuY29uY2VwdFRhZyA9IHRoaXMuZWwoJ2NvbmNlcHQtdGFnJyk7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUgPSB0aGlzLmVsKCdjb25jZXB0LXRpdGxlJyk7XG4gICAgdGhpcy5jb25jZXB0Qm9keSA9IHRoaXMuZWwoJ2NvbmNlcHQtYm9keScpO1xuICAgIHRoaXMuY29uY2VwdFRpcCA9IHRoaXMuZWwoJ2NvbmNlcHQtdGlwJyk7XG4gICAgdGhpcy5jb25jZXB0RXh0cmEgPSB0aGlzLmVsKCdjb25jZXB0LWV4dHJhJyk7XG4gICAgdGhpcy5jb25jZXB0QWN0aW9ucyA9IHRoaXMuZWwoJ2NvbmNlcHQtYWN0aW9ucycpO1xuXG4gICAgdGhpcy5idG5NdXRlID0gdGhpcy5lbCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkd1aWRlID0gdGhpcy5lbCgnYnRuLWd1aWRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5SZXNldCA9IHRoaXMuZWwoJ2J0bi1yZXNldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5idWlsZERvY2tCdXR0b25zKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5zeW5jTXV0ZUljb24oKTtcbiAgfVxuXG4gIHByaXZhdGUgZWwoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBmb3VuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIWZvdW5kKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgVUkgZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gZm91bmQ7XG4gIH1cblxuICBwdWJsaWMgc2V0U2NlbmVSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdTdGFydCBSZXZpdGFsaXppbmcnO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZERvY2tCdXR0b25zKCk6IHZvaWQge1xuICAgIHRoaXMuYnVpbGRCYXIuaW5uZXJIVE1MID0gJyc7XG4gICAgdGhpcy5idWlsZENhcmRCdXR0b25zLmNsZWFyKCk7XG5cbiAgICBmb3IgKGNvbnN0IHR5cGUgb2YgVEhJUkRfUExBQ0VfT1JERVIpIHtcbiAgICAgIGNvbnN0IGRlZiA9IEJVSUxESU5HX0RFRlNbdHlwZV07XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnYnVpbGQtY2FyZCc7XG4gICAgICBidG4uZGF0YXNldC50b29sID0gdHlwZTtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxpbWcgY2xhc3M9XCJidWlsZC10aHVtYlwiIHNyYz1cIiR7ZGVmLnNwcml0ZVBhdGh9XCIgYWx0PVwiJHtkZWYubmFtZX1cIiAvPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImJ1aWxkLW5hbWVcIj4ke2RlZi5zaG9ydE5hbWV9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImJ1aWxkLWNvc3RcIj4kJHtkZWYuY29zdH08L3NwYW4+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGlmICh0aGlzLnNpbS5zZWxlY3RUb29sKHR5cGUpKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHRoaXMuYnVpbGRCYXIuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIHRoaXMuYnVpbGRDYXJkQnV0dG9ucy5zZXQodHlwZSwgYnRuKTtcbiAgICB9XG5cbiAgICAvLyBJbnNwZWN0IGJ1dHRvblxuICAgIGNvbnN0IGluc3BlY3RCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBpbnNwZWN0QnRuLmNsYXNzTmFtZSA9ICdidWlsZC1jYXJkJztcbiAgICBpbnNwZWN0QnRuLmRhdGFzZXQudG9vbCA9ICdpbnNwZWN0JztcbiAgICBpbnNwZWN0QnRuLmlubmVySFRNTCA9IGBcbiAgICAgIDxzcGFuIGNsYXNzPVwiYnVpbGQtaWNvbi10ZXh0XCI+XHVEODNEXHVERDBEPC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJidWlsZC1uYW1lXCI+SW5zcGVjdDwvc3Bhbj5cbiAgICAgIDxzcGFuIGNsYXNzPVwiYnVpbGQtY29zdFwiPkluZm88L3NwYW4+XG4gICAgYDtcbiAgICBpbnNwZWN0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2ltLnNlbGVjdFRvb2woJ2luc3BlY3QnKSkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5idWlsZEJhci5hcHBlbmRDaGlsZChpbnNwZWN0QnRuKTtcbiAgICB0aGlzLmJ1aWxkQ2FyZEJ1dHRvbnMuc2V0KCdpbnNwZWN0JywgaW5zcGVjdEJ0bik7XG5cbiAgICAvLyBDbGVhciAvIFJlZnVuZCBidXR0b25cbiAgICBjb25zdCBjbGVhckJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIGNsZWFyQnRuLmNsYXNzTmFtZSA9ICdidWlsZC1jYXJkJztcbiAgICBjbGVhckJ0bi5kYXRhc2V0LnRvb2wgPSAnZGVtb2xpc2gnO1xuICAgIGNsZWFyQnRuLmlubmVySFRNTCA9IGBcbiAgICAgIDxzcGFuIGNsYXNzPVwiYnVpbGQtaWNvbi10ZXh0XCI+XHVEODNFXHVEREY5PC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJidWlsZC1uYW1lXCI+Q2xlYXI8L3NwYW4+XG4gICAgICA8c3BhbiBjbGFzcz1cImJ1aWxkLWNvc3RcIj41MCUgQmFjazwvc3Bhbj5cbiAgICBgO1xuICAgIGNsZWFyQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2ltLnNlbGVjdFRvb2woJ2RlbW9saXNoJykpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuYnVpbGRCYXIuYXBwZW5kQ2hpbGQoY2xlYXJCdG4pO1xuICAgIHRoaXMuYnVpbGRDYXJkQnV0dG9ucy5zZXQoJ2RlbW9saXNoJywgY2xlYXJCdG4pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0SGFuZGxlciA9ICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmJ0blN0YXJ0LmRpc2FibGVkKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2ltLnN0YXJ0R2FtZSgpO1xuICAgIH07XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgc3RhcnRIYW5kbGVyKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMudGl0bGVPdmVybGF5KSBzdGFydEhhbmRsZXIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUljb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR3VpZGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5oaWRlTW9kYWwoKTtcbiAgICAgIHRoaXMuc2ltLnJlc2V0KHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5wcm90ZXN0UGlsbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLnNpbS5nZXRDb25jZXB0KCdwcm90ZXN0X3RyaWdnZXJlZCcpO1xuICAgICAgaWYgKGNhcmQpIHRoaXMuc2hvd0NvbmNlcHRNb2RhbChjYXJkKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNpbS5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICBpZiAodGhpcy5hY3RpdmVDb25jZXB0SWQpIHtcbiAgICAgICAgICB0aGlzLmRpc21pc3NNb2RhbCgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2ltLnNlbGVjdFRvb2woJ2luc3BlY3QnKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuc3luY011dGVJY29uKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID49ICcxJyAmJiBlLmtleSA8PSAnNScpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGUua2V5KSAtIDE7XG4gICAgICAgIGNvbnN0IHRvb2wgPSBUSElSRF9QTEFDRV9PUkRFUltpZHhdO1xuICAgICAgICBpZiAodG9vbCAmJiB0aGlzLnNpbS5zZWxlY3RUb29sKHRvb2wpKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBTaW11bGF0aW9uIGxpc3RlbmVyc1xuICAgIHRoaXMuc2ltLm9uKCdzdGF0ZScsIChzdGF0ZTogTmVpZ2hib3Job29kU3RhdGUpID0+IHRoaXMucmVuZGVyU3RhdGUoc3RhdGUpKTtcbiAgICB0aGlzLnNpbS5vbignY29uY2VwdCcsIChjYXJkOiBDb25jZXB0Q2FyZCkgPT4gdGhpcy5zaG93Q29uY2VwdE1vZGFsKGNhcmQpKTtcbiAgICB0aGlzLnNpbS5vbignaW5zcGVjdF90aWxlJywgKHsgZGVmIH06IHsgdGlsZTogVGlsZURhdGE7IGRlZjogQnVpbGRpbmdEZWYgfSkgPT4ge1xuICAgICAgdGhpcy5zaG93Q29uY2VwdE1vZGFsKHtcbiAgICAgICAgaWQ6IGBpbnNwZWN0XyR7ZGVmLmlkfWAsXG4gICAgICAgIHRhZzogYCR7ZGVmLnBsYWNlQ2F0ZWdvcnl9IFx1MjAyMiBCdWlsZGluZyBJbmZvYCxcbiAgICAgICAgdGl0bGU6IGRlZi5uYW1lLFxuICAgICAgICBib2R5OiBgJHtkZWYuc3VtbWFyeX0gJHtkZWYucHJveGltaXR5UnVsZX1gLFxuICAgICAgICB0aXA6IGBSZWFsLVdvcmxkIExpbms6ICR7ZGVmLnJlYWxXb3JsZE5vdGV9YCxcbiAgICAgICAgYnV0dG9uTGFiZWw6ICdDbG9zZScsXG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY011dGVJY29uKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICB9XG5cbiAgcHVibGljIHJlbmRlclN0YXRlKHN0YXRlOiBOZWlnaGJvcmhvb2RTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHBsYXlpbmcgPSBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICB0aGlzLnRvcEh1ZC5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgcGxheWluZyk7XG4gICAgdGhpcy5ib3R0b21Eb2NrLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBwbGF5aW5nKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBwbGF5aW5nKTtcblxuICAgIHRoaXMudmFsQnVkZ2V0LnRleHRDb250ZW50ID0gYCQke01hdGgucm91bmQoc3RhdGUuYnVkZ2V0KX1gO1xuICAgIHRoaXMudmFsSW5jb21lLnRleHRDb250ZW50ID0gYCskJHtzdGF0ZS5pbmNvbWVSYXRlfWA7XG4gICAgdGhpcy5iYXJJbmNvbWUuc3R5bGUud2lkdGggPSBgJHtNYXRoLnJvdW5kKHN0YXRlLmluY29tZVByb2dyZXNzICogMTAwKX0lYDtcblxuICAgIGNvbnN0IHRydXN0ID0gTWF0aC5yb3VuZChzdGF0ZS5jaXZpY1RydXN0KTtcbiAgICBjb25zdCBzYWZldHkgPSBNYXRoLnJvdW5kKHN0YXRlLmZvb3RUcmFmZmljU2FmZXR5KTtcbiAgICBjb25zdCBoYXBweSA9IE1hdGgucm91bmQoc3RhdGUuaGFwcGluZXNzKTtcblxuICAgIHRoaXMudmFsVHJ1c3QudGV4dENvbnRlbnQgPSBgJHt0cnVzdH0lYDtcbiAgICB0aGlzLmJhclRydXN0LnN0eWxlLndpZHRoID0gYCR7dHJ1c3R9JWA7XG5cbiAgICB0aGlzLnZhbFNhZmV0eS50ZXh0Q29udGVudCA9IGAke3NhZmV0eX0lYDtcbiAgICB0aGlzLmJhclNhZmV0eS5zdHlsZS53aWR0aCA9IGAke3NhZmV0eX0lYDtcblxuICAgIHRoaXMudmFsSGFwcHkudGV4dENvbnRlbnQgPSBgJHtoYXBweX0lYDtcbiAgICB0aGlzLmJhckhhcHB5LnN0eWxlLndpZHRoID0gYCR7aGFwcHl9JWA7XG4gICAgdGhpcy5waWxsSGFwcHkuY2xhc3NMaXN0LnRvZ2dsZSgnd2FybmluZycsIGhhcHB5IDwgMzgpO1xuXG4gICAgLy8gVHV0b3JpYWwgYmFubmVyXG4gICAgaWYgKHBsYXlpbmcgJiYgc3RhdGUudHV0b3JpYWxTdGVwID09PSAncGxhY2VfbGlicmFyeScpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBCYWRnZS50ZXh0Q29udGVudCA9ICdTdGVwIDEvMic7XG4gICAgICB0aGlzLnR1dG9yaWFsVGV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgICdIb21lcyAoMXN0KSAmIE9mZmljZXMgKDJuZCkgbmVlZCBUaGlyZCBQbGFjZXMhIFBsYWNlIDEgUHVibGljIExpYnJhcnkgb24gYSBnbG93aW5nIGxvdC4nO1xuICAgIH0gZWxzZSBpZiAocGxheWluZyAmJiBzdGF0ZS50dXRvcmlhbFN0ZXAgPT09ICdwbGFjZV9wYXJrJykge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcEJhZGdlLnRleHRDb250ZW50ID0gJ1N0ZXAgMi8yJztcbiAgICAgIHRoaXMudHV0b3JpYWxUZXh0LnRleHRDb250ZW50ID1cbiAgICAgICAgJ0F3ZXNvbWUhIE5vdyBwbGFjZSAxIFNoYWRlZCBQYXJrIG9uIGEgZ2xvd2luZyBsb3QgdG8gdW5sb2NrIGFsbCBUaGlyZCBQbGFjZXMuJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgfVxuXG4gICAgLy8gUHJvdGVzdCBhbGVydCBwaWxsXG4gICAgdGhpcy5wcm90ZXN0UGlsbC5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgcGxheWluZyAmJiBzdGF0ZS5wcm90ZXN0LmFjdGl2ZSk7XG5cbiAgICAvLyBDaGFydGVyIGdvYWwgcGlsbFxuICAgIHRoaXMuZ29hbFBpbGwuY2xhc3NMaXN0LnRvZ2dsZShcbiAgICAgICd2aXNpYmxlJyxcbiAgICAgIHBsYXlpbmcgJiYgc3RhdGUudHV0b3JpYWxTdGVwID09PSAnZG9uZScgJiYgIXN0YXRlLnByb3Rlc3QuYWN0aXZlXG4gICAgKTtcbiAgICBpZiAoc3RhdGUuY2hhcnRlcldvbikge1xuICAgICAgdGhpcy5nb2FsUGlsbC5pbm5lckhUTUwgPSAnPHNwYW4+XHVEODNDXHVERkM2IFRocml2aW5nIENvbW11bml0eSBDaGFydGVyIEVhcm5lZCEgKFNhbmRib3ggTW9kZSk8L3NwYW4+JztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5nb2FsUGlsbC5pbm5lckhUTUwgPSBgPHNwYW4+XHVEODNDXHVERkRCXHVGRTBGIENoYXJ0ZXIgR29hbDogVHJ1c3QgJHt0cnVzdH0vODAlIFx1MDBCNyBTYWZldHkgJHtzYWZldHl9LzgwJTwvc3Bhbj5gO1xuICAgIH1cblxuICAgIC8vIEJ1aWxkIGJhciBjYXJkc1xuICAgIGZvciAoY29uc3QgW3Rvb2wsIGJ0bl0gb2YgdGhpcy5idWlsZENhcmRCdXR0b25zLmVudHJpZXMoKSkge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnNpbS5pc1Rvb2xVbmxvY2tlZCh0b29sKTtcbiAgICAgIGNvbnN0IHNlbGVjdGVkID0gc3RhdGUuc2VsZWN0ZWRUb29sID09PSB0b29sO1xuICAgICAgYnRuLmRpc2FibGVkID0gIXVubG9ja2VkO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgc2VsZWN0ZWQpO1xuXG4gICAgICBjb25zdCBpc1R1dG9yaWFsVGFyZ2V0ID1cbiAgICAgICAgKHN0YXRlLnR1dG9yaWFsU3RlcCA9PT0gJ3BsYWNlX2xpYnJhcnknICYmIHRvb2wgPT09ICdsaWJyYXJ5JykgfHxcbiAgICAgICAgKHN0YXRlLnR1dG9yaWFsU3RlcCA9PT0gJ3BsYWNlX3BhcmsnICYmIHRvb2wgPT09ICdwYXJrJyk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgndHV0b3JpYWwtdGFyZ2V0JywgaXNUdXRvcmlhbFRhcmdldCk7XG5cbiAgICAgIGNvbnN0IGNvc3RFbCA9IGJ0bi5xdWVyeVNlbGVjdG9yKCcuYnVpbGQtY29zdCcpO1xuICAgICAgaWYgKGNvc3RFbCkge1xuICAgICAgICBpZiAoIXVubG9ja2VkKSB7XG4gICAgICAgICAgY29zdEVsLnRleHRDb250ZW50ID0gJ0xvY2tlZCc7XG4gICAgICAgICAgY29zdEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2NhbnQtYWZmb3JkJyk7XG4gICAgICAgIH0gZWxzZSBpZiAodG9vbCA9PT0gJ2luc3BlY3QnKSB7XG4gICAgICAgICAgY29zdEVsLnRleHRDb250ZW50ID0gJ0luZm8nO1xuICAgICAgICAgIGNvc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCdjYW50LWFmZm9yZCcpO1xuICAgICAgICB9IGVsc2UgaWYgKHRvb2wgPT09ICdkZW1vbGlzaCcpIHtcbiAgICAgICAgICBjb3N0RWwudGV4dENvbnRlbnQgPSAnNTAlIEJhY2snO1xuICAgICAgICAgIGNvc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCdjYW50LWFmZm9yZCcpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IGRlZiA9IEJVSUxESU5HX0RFRlNbdG9vbF07XG4gICAgICAgICAgY29zdEVsLnRleHRDb250ZW50ID0gYCQke2RlZi5jb3N0fWA7XG4gICAgICAgICAgY29zdEVsLmNsYXNzTGlzdC50b2dnbGUoJ2NhbnQtYWZmb3JkJywgc3RhdGUuYnVkZ2V0IDwgZGVmLmNvc3QpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU2VsZWN0aW9uIGhpbnRcbiAgICBjb25zdCBpc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBjb25zdCB2ZXJiID0gaXNUb3VjaCA/ICdUYXAnIDogJ0NsaWNrJztcbiAgICBpZiAoc3RhdGUuc2VsZWN0ZWRUb29sID09PSAnaW5zcGVjdCcpIHtcbiAgICAgIHRoaXMuc2VsZWN0aW9uSGludC50ZXh0Q29udGVudCA9IGAke3ZlcmJ9IGFueSBidWlsZGluZyB0byBsZWFybiBpdHMgdXJiYW4gc29jaW9sb2d5IHJvbGUuYDtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnNlbGVjdGVkVG9vbCA9PT0gJ2RlbW9saXNoJykge1xuICAgICAgdGhpcy5zZWxlY3Rpb25IaW50LnRleHRDb250ZW50ID0gYCR7dmVyYn0gYSBUaGlyZCBQbGFjZSB5b3UgYnVpbHQgdG8gY2xlYXIgaXQgZm9yIGEgNTAlIHJlZnVuZC5gO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBkZWYgPSBCVUlMRElOR19ERUZTW3N0YXRlLnNlbGVjdGVkVG9vbF07XG4gICAgICB0aGlzLnNlbGVjdGlvbkhpbnQudGV4dENvbnRlbnQgPSBgJHtkZWYubmFtZX0gKCQke2RlZi5jb3N0fSk6ICR7ZGVmLnByb3hpbWl0eVJ1bGV9YDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0NvbmNlcHRNb2RhbChjYXJkOiBDb25jZXB0Q2FyZCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gY2FyZC5pZDtcbiAgICB0aGlzLnNpbS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgdGhpcy51aUxheWVyLmNsYXNzTGlzdC5hZGQoJ21vZGFsLW9wZW4nKTtcblxuICAgIHRoaXMuY29uY2VwdFRhZy50ZXh0Q29udGVudCA9IGNhcmQudGFnO1xuICAgIHRoaXMuY29uY2VwdFRhZy5jbGFzc0xpc3QudG9nZ2xlKCdhbGVydCcsIEJvb2xlYW4oY2FyZC5pc0FsZXJ0KSk7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUudGV4dENvbnRlbnQgPSBjYXJkLnRpdGxlO1xuICAgIHRoaXMuY29uY2VwdEJvZHkudGV4dENvbnRlbnQgPSBjYXJkLmJvZHk7XG4gICAgdGhpcy5jb25jZXB0VGlwLmlubmVySFRNTCA9IGA8c3Ryb25nPlRpcDo8L3N0cm9uZz4gJHtjYXJkLnRpcH1gO1xuICAgIHRoaXMuY29uY2VwdEV4dHJhLmlubmVySFRNTCA9ICcnO1xuXG4gICAgdGhpcy5jb25jZXB0QWN0aW9ucy5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCBva0J0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIG9rQnRuLmNsYXNzTmFtZSA9ICdwcmltYXJ5LWJ0bic7XG4gICAgb2tCdG4uaWQgPSAnYnRuLWNvbmNlcHQtb2snO1xuICAgIG9rQnRuLnRleHRDb250ZW50ID0gY2FyZC5idXR0b25MYWJlbCA/PyAnR290IEl0ISc7XG4gICAgb2tCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmRpc21pc3NNb2RhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMuY29uY2VwdEFjdGlvbnMuYXBwZW5kQ2hpbGQob2tCdG4pO1xuXG4gICAgaWYgKGNhcmQuaWQgPT09ICdjaGFydGVyX3dvbicpIHtcbiAgICAgIGNvbnN0IHJlcGxheUJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgcmVwbGF5QnRuLmNsYXNzTmFtZSA9ICdzZWNvbmRhcnktYnRuJztcbiAgICAgIHJlcGxheUJ0bi50ZXh0Q29udGVudCA9ICdOZXcgQmxvY2snO1xuICAgICAgcmVwbGF5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuaGlkZU1vZGFsKCk7XG4gICAgICAgIHRoaXMuc2ltLnJlc2V0KHRydWUpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmNvbmNlcHRBY3Rpb25zLnByZXBlbmQocmVwbGF5QnRuKTtcbiAgICB9XG5cbiAgICB0aGlzLmNvbmNlcHRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR2xvc3NhcnlNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHRJZCA9ICdnbG9zc2FyeSc7XG4gICAgdGhpcy5zaW0uc2V0UGF1c2VkKHRydWUpO1xuICAgIHRoaXMudWlMYXllci5jbGFzc0xpc3QuYWRkKCdtb2RhbC1vcGVuJyk7XG5cbiAgICB0aGlzLmNvbmNlcHRUYWcudGV4dENvbnRlbnQgPSAnVXJiYW4gU29jaW9sb2d5IEZpZWxkIEd1aWRlJztcbiAgICB0aGlzLmNvbmNlcHRUYWcuY2xhc3NMaXN0LnJlbW92ZSgnYWxlcnQnKTtcbiAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9ICdLZXkgTmVpZ2hib3Job29kIENvbmNlcHRzJztcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID1cbiAgICAgICdSZWFsIHVyYmFuIHNvY2lvbG9naXN0cyBzdHVkeSBob3cgZXZlcnlkYXkgc2hhcmVkIHNwYWNlcyBidWlsZCBzYWZlciwgZnJpZW5kbGllciBjaXRpZXMuJztcbiAgICB0aGlzLmNvbmNlcHRUaXAuaW5uZXJIVE1MID1cbiAgICAgICc8c3Ryb25nPkNvbnRyb2xzOjwvc3Ryb25nPiBTZWxlY3QgYSBUaGlyZCBQbGFjZSBiZWxvdyBhbmQgY2xpY2svdGFwIGVtcHR5IGxvdHMuIERyYWcgdG8gcGFuIHRoZSBuZWlnaGJvcmhvb2QuJztcblxuICAgIGNvbnN0IGxpc3RIdG1sID0gR0xPU1NBUllfRU5UUklFUy5tYXAoXG4gICAgICAoZykgPT4gYDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+PHN0cm9uZz4ke2cudGVybX08L3N0cm9uZz4ke2cuZGVmaW5pdGlvbn08L2Rpdj5gXG4gICAgKS5qb2luKCcnKTtcbiAgICB0aGlzLmNvbmNlcHRFeHRyYS5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWxpc3RcIj4ke2xpc3RIdG1sfTwvZGl2PmA7XG5cbiAgICB0aGlzLmNvbmNlcHRBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IGNsb3NlQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgY2xvc2VCdG4uY2xhc3NOYW1lID0gJ3ByaW1hcnktYnRuJztcbiAgICBjbG9zZUJ0bi5pZCA9ICdidG4tY29uY2VwdC1vayc7XG4gICAgY2xvc2VCdG4udGV4dENvbnRlbnQgPSAnQmFjayB0byBQbGF6YSc7XG4gICAgY2xvc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmRpc21pc3NNb2RhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMuY29uY2VwdEFjdGlvbnMuYXBwZW5kQ2hpbGQoY2xvc2VCdG4pO1xuXG4gICAgdGhpcy5jb25jZXB0T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzTW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgaWQgPSB0aGlzLmFjdGl2ZUNvbmNlcHRJZDtcbiAgICB0aGlzLmhpZGVNb2RhbCgpO1xuICAgIGlmIChpZCkge1xuICAgICAgdGhpcy5zaW0ub25Nb2RhbERpc21pc3NlZChpZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoaWRlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSBudWxsO1xuICAgIHRoaXMuY29uY2VwdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy51aUxheWVyLmNsYXNzTGlzdC5yZW1vdmUoJ21vZGFsLW9wZW4nKTtcbiAgICB0aGlzLnNpbS5zZXRQYXVzZWQoZmFsc2UpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNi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
