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

  // ../tmp/pf-build-phaser-shim-q4ksb0/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-q4ksb0/phaser-global-shim.cjs"(exports, module) {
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
  async function deleteState(key) {
    const storage = getPillowfort()?.storage;
    if (storage?.delete) {
      try {
        await callHostStorage(storage, () => storage.delete(key));
        return;
      } catch {
      }
    }
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
    }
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
  var CouncilAudio = class {
    manager;
    loaded = false;
    currentBgm = null;
    unlocked = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "guardrails_of_tomorrow_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStart(mode = "council") {
      this.manager.unlock();
      this.unlocked = true;
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load({
          bgm_council: "assets/audio/bgm_council.mp3",
          bgm_debate: "assets/audio/bgm_debate.mp3",
          click: "assets/audio/sfx_click.wav",
          meter_up: "assets/audio/sfx_meter_up.wav",
          meter_down: "assets/audio/sfx_meter_down.wav",
          gavel: "assets/audio/sfx_gavel.wav",
          alert: "assets/audio/sfx_alert.wav",
          chime: "assets/audio/sfx_chime.wav",
          tick: "assets/audio/sfx_tick.wav",
          ratify: "assets/audio/sfx_ratify.wav"
        });
      }
      this.setBgmMode(mode);
    }
    setBgmMode(mode) {
      if (!this.unlocked) return;
      if (this.currentBgm === mode) return;
      this.currentBgm = mode;
      const key = mode === "debate" ? "bgm_debate" : "bgm_council";
      this.manager.playBgm(key, { loop: true, fadeMs: 650 });
    }
    playSfx(name, volume = 1) {
      if (!this.unlocked) return;
      this.manager.playSfx(name, { volume });
    }
    toggleMute() {
      this.manager.unlock();
      this.unlocked = true;
      const next = !this.manager.isMuted();
      this.manager.setMuted(next);
      return next;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/scenes/CouncilScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/briefs.ts
  var METER_META = {
    innovation: {
      label: "Innovation Speed",
      short: "Innovation",
      color: "#38bdf8",
      desc: "How fast helpful new technology reaches schools, clinics, and neighborhoods."
    },
    rights: {
      label: "Individual Rights",
      short: "Rights",
      color: "#a78bfa",
      desc: "Personal privacy, Informed Consent, and control over your own voice and body."
    },
    equity: {
      label: "Equity",
      short: "Equity",
      color: "#34d399",
      desc: "Fair treatment for every community, checking for Algorithmic Bias before harm happens."
    },
    safety: {
      label: "Safety",
      short: "Safety",
      color: "#fbbf24",
      desc: "Protection from accidents, fraud, leaks, and unsafe automation."
    }
  };
  var ADVISORS = [
    {
      id: "ethicist",
      name: "Dr. Maya Lin",
      role: "Bioethicist",
      accent: "#2dd4bf",
      spriteKey: "advisor_ethicist",
      imagePath: "assets/sprites/advisor_ethicist.png",
      focusMeter: "rights"
    },
    {
      id: "engineer",
      name: "Devon Park",
      role: "Systems Engineer",
      accent: "#38bdf8",
      spriteKey: "advisor_engineer",
      imagePath: "assets/sprites/advisor_engineer.png",
      focusMeter: "innovation"
    },
    {
      id: "advocate",
      name: "Elena Morales",
      role: "Community Advocate",
      accent: "#34d399",
      spriteKey: "advisor_advocate",
      imagePath: "assets/sprites/advisor_advocate.png",
      focusMeter: "equity"
    },
    {
      id: "legal",
      name: "Marcus Vance",
      role: "Legal Counsel",
      accent: "#fbbf24",
      spriteKey: "advisor_legal",
      imagePath: "assets/sprites/advisor_legal.png",
      focusMeter: "safety"
    }
  ];
  var POLICY_BRIEFS = [
    {
      id: "facial_recognition",
      number: 1,
      title: "Facial Recognition in Public Schools & Transit",
      category: "Brief 1 of 5 \u2022 Biometrics & Public Space",
      scenario: "City transit and local schools want to install automatic face-scanning cameras at entrances to speed up attendance and spot trespassers. Critics warn that Biometric Data is permanent and that Algorithmic Bias causes false matches on students.",
      realWorldContext: "Real-world civic boards weigh faster entry and campus security against student privacy and fair testing.",
      advisorNotes: {
        ethicist: "A faceprint cannot be changed like a password. Without Informed Consent, students lose control over their own identity just to walk into class.",
        engineer: "If we ban all smart cameras, we lose helpful safety alerts. Using strict accuracy testing and short auto-delete windows gives us safer tech.",
        advocate: "Tests show face scanners misidentify students of color and younger kids far more often. One wrong alert can unfairly embarrass or detain an innocent teen.",
        legal: "Schools can face lawsuits if Biometric Data leaks or gets shared with outside agencies. Clear retention limits and Human-in-the-Loop rules protect everyone."
      },
      clauses: [
        {
          id: "fr_open",
          title: "Fast-Track Campus & Transit Rollout",
          description: "Deploy face scanners at all gates immediately with a central 1-year log to maximize speed and security alerts.",
          deltas: { innovation: 16, rights: -22, equity: -16, safety: 14 },
          outcomeNote: "Fast rollout boosted security speed, but families raised strong privacy and fairness concerns."
        },
        {
          id: "fr_guardrails",
          title: "Opt-In Access + Accuracy Guardrails",
          description: "Allow badge-tap by default; face scan is strictly optional with Informed Consent, quarterly Algorithmic Bias audits, and 24-hour auto-delete.",
          deltas: { innovation: 6, rights: 10, equity: 10, safety: 6 },
          outcomeNote: "Balanced opt-in guardrails protected student dignity while keeping modern safety tools viable."
        },
        {
          id: "fr_moratorium",
          title: "Strict Public-Space Ban",
          description: "Prohibit facial recognition in schools and transit completely for 5 years until independent national standards exist.",
          deltas: { innovation: -18, rights: 18, equity: 12, safety: -8 },
          outcomeNote: "The ban safeguarded student privacy, though transit teams worried about slower emergency response."
        }
      ],
      civicTool: {
        id: "consent_checklist",
        name: "Civic Tool: Consent Checklist",
        wizardTitle: "New Civic Tool: Consent Checklist",
        wizardBody: "Real ethics councils pair laws with practical checklists! Toggle up to 2 everyday safeguards below to fine-tune your treaty clause before ratifying.",
        prompt: "Select up to 2 practical safeguards to attach to Brief 1:",
        mode: "multi",
        maxSelections: 2,
        options: [
          {
            id: "cc_plain_form",
            label: "1-Page Plain-Language Family Notice",
            hint: "+5 Rights, +4 Equity",
            deltas: { rights: 5, equity: 4 }
          },
          {
            id: "cc_human_review",
            label: "Require Human-in-the-Loop Alert Check",
            hint: "+6 Safety, +4 Equity, -3 Innovation",
            deltas: { safety: 6, equity: 4, innovation: -3 }
          },
          {
            id: "cc_sandbox",
            label: "90-Day Pilot Sandbox with Open Metrics",
            hint: "+6 Innovation, +3 Safety",
            deltas: { innovation: 6, safety: 3 }
          }
        ]
      }
    },
    {
      id: "synthetic_voices",
      number: 2,
      title: "Synthetic Voices & AI Authorship",
      category: "Brief 2 of 5 \u2022 Media Literacy & Consent",
      scenario: "New voice-cloning apps let students with speech disabilities communicate in natural voices, and help teachers translate lessons. However, Synthetic Media is also being used for prank calls, scam impersonations, and copying musicians without permission.",
      realWorldContext: "Media literacy councils protect creative ownership and accessibility while stopping deceptive deepfakes.",
      advisorNotes: {
        ethicist: "Your voice is part of your personal identity. Cloning anyone\u2019s voice without explicit Informed Consent crosses a fundamental ethical line.",
        engineer: "Digital watermarks and open provenance tags let assistive voice tools thrive while helping phones flag fake scam calls automatically.",
        advocate: "Small artists and multilingual students need affordable creative tools\u2014do not lock assistive speech tech behind expensive corporate licenses.",
        legal: "Clear authorship labels and strict penalties for non-consensual impersonation give schools and courts enforceable rules."
      },
      clauses: [
        {
          id: "sv_unrestricted",
          title: "Open Creative Market (Minimal Rules)",
          description: "Allow any voice cloning and AI authorship tool with only voluntary labels so startups can innovate rapidly.",
          deltas: { innovation: 18, rights: -18, equity: -10, safety: -18 },
          outcomeNote: "Open tools accelerated creative apps, but voice scams and uncredited copying surged."
        },
        {
          id: "sv_watermark",
          title: "Consent-First + Mandatory Watermarks",
          description: "Require verified voice-owner Informed Consent, invisible provenance watermarks on Synthetic Media, and free licenses for accessibility tools.",
          deltas: { innovation: 8, rights: 12, equity: 10, safety: 10 },
          outcomeNote: "Verified consent and watermarks curbed scams while supporting assistive speech tech."
        },
        {
          id: "sv_lockdown",
          title: "Heavy Licensing & School Ban",
          description: "Ban AI voice and text generators in public schools and require government permits for every Synthetic Media model.",
          deltas: { innovation: -20, rights: 10, equity: -12, safety: 14 },
          outcomeNote: "Strict permits cut deepfakes, but students needing assistive voice tools lost valuable support."
        }
      ],
      civicTool: {
        id: "attribution_stamp",
        name: "Civic Tool: Disclosure & Attribution Stamp",
        wizardTitle: "New Civic Tool: Disclosure & Attribution Stamp",
        wizardBody: "Media literacy relies on transparent labels! Choose 1 standard disclosure stamp that every AI tool in your district must display.",
        prompt: "Choose 1 public disclosure rule to attach to Brief 2:",
        mode: "single",
        maxSelections: 1,
        options: [
          {
            id: "as_audio_chime",
            label: 'Audible "AI-Generated" Tag on Cloned Audio',
            hint: "+7 Safety, +4 Rights, -3 Innovation",
            deltas: { safety: 7, rights: 4, innovation: -3 }
          },
          {
            id: "as_creator_credit",
            label: "Creator Credit & Royalty Ledger",
            hint: "+7 Equity, +5 Rights",
            deltas: { equity: 7, rights: 5 }
          },
          {
            id: "as_assistive_fast",
            label: "Fast-Track Assistive Speech Exemption",
            hint: "+7 Innovation, +5 Equity",
            deltas: { innovation: 7, equity: 5 }
          }
        ]
      }
    },
    {
      id: "genetic_screening",
      number: 3,
      title: "Genetic Screening & Health Privacy",
      category: "Brief 3 of 5 \u2022 Bioethics & DNA Privacy",
      scenario: "A new low-cost Genetic Screening program can spot treatable childhood heart and metabolic conditions from a quick cheek swab. Hospitals want to pool DNA records to speed up cures, while families fear a Data Broker or insurer could misuse their results.",
      realWorldContext: "Bioethics boards balance life-saving medical research against lifelong genetic privacy and discrimination risks.",
      advisorNotes: {
        ethicist: "DNA tells stories not just about you, but about your parents and siblings too. Families must have the right to opt out or erase samples at any time.",
        engineer: "Privacy-preserving encryption lets researchers spot disease patterns without ever seeing a patient\u2019s name or home address.",
        advocate: "Historically, medical databases under-represented minority communities\u2014making treatments less accurate for them. Fair access matters as much as privacy.",
        legal: "A strict firewall banning insurers and any Data Broker from touching screening records is essential before a single swab is collected."
      },
      clauses: [
        {
          id: "gs_commercial",
          title: "Shared Research & Biotech Marketplace",
          description: "Auto-enroll clinics and allow de-identified DNA datasets to be licensed to private biotech firms to fund faster cures.",
          deltas: { innovation: 18, rights: -20, equity: -10, safety: 6 },
          outcomeNote: "Shared DNA datasets sped up drug discovery, but families feared re-identification and broker sales."
        },
        {
          id: "gs_firewall",
          title: "Strict Medical Firewall + Opt-In Research",
          description: "Offer free voluntary Genetic Screening with encrypted storage, zero Data Broker access, and separate Informed Consent for research.",
          deltas: { innovation: 8, rights: 12, equity: 10, safety: 10 },
          outcomeNote: "The medical firewall built family confidence while advancing life-saving early screening."
        },
        {
          id: "gs_paper_only",
          title: "Clinic-Only Records (No Digital Sharing)",
          description: "Keep every DNA result isolated on local clinic records with no shared research network allowed.",
          deltas: { innovation: -18, rights: 16, equity: -8, safety: 4 },
          outcomeNote: "Local-only records maximized privacy, but rare-disease research slowed sharply."
        }
      ],
      civicTool: {
        id: "privacy_impact",
        name: "Civic Tool: Privacy Impact Assessment",
        wizardTitle: "New Civic Tool: Privacy Impact Assessment",
        wizardBody: "Before hospitals launch a health-tech system, they run a Privacy Impact Assessment (PIA) to catch leaks early. Pick up to 2 PIA protections below.",
        prompt: "Select up to 2 Privacy Impact Assessment safeguards:",
        mode: "multi",
        maxSelections: 2,
        options: [
          {
            id: "pia_delete",
            label: "Right to Delete Sample at Age 18",
            hint: "+7 Rights, +3 Safety",
            deltas: { rights: 7, safety: 3 }
          },
          {
            id: "pia_equity_fund",
            label: "Free Counseling & Access for Rural Clinics",
            hint: "+8 Equity, -2 Innovation",
            deltas: { equity: 8, innovation: -2 }
          },
          {
            id: "pia_anon_api",
            label: "Encrypted Research Sandbox for Universities",
            hint: "+7 Innovation, +4 Safety",
            deltas: { innovation: 7, safety: 4 }
          }
        ]
      }
    },
    {
      id: "automated_hiring",
      number: 4,
      title: "Automated Hiring & Equity Audits",
      category: "Brief 4 of 5 \u2022 Fairness & Opportunity",
      scenario: "Local employers and summer youth-internship programs adopted AI resume screeners to sort 10,000 applications in minutes. Community testers discovered Algorithmic Bias: the model penalized applicants from certain zip codes and non-traditional schools.",
      realWorldContext: "City councils increasingly require independent bias audits and human appeals for automated hiring tools.",
      advisorNotes: {
        ethicist: "When an algorithm quietly rejects a student\u2019s first internship without explanation, it strips away fairness and transparency.",
        engineer: "We can strip zip-code proxies and run automated fairness benchmarks every month\u2014faster than manual review if designed carefully.",
        advocate: "Affected job seekers deserve a voice! A Public Comment Period lets students and workers point out blind spots engineers miss.",
        legal: "Requiring an Audit Trail and a Human-in-the-Loop appeal process prevents unlawful discrimination claims."
      },
      clauses: [
        {
          id: "ah_speed",
          title: "Self-Regulated Fast Screening",
          description: "Let employers tune their own AI screeners privately to keep hiring costs low and response times instant.",
          deltas: { innovation: 16, rights: -12, equity: -22, safety: -8 },
          outcomeNote: "Hiring stayed rapid, but zip-code bias deepened distrust among young applicants."
        },
        {
          id: "ah_audited",
          title: "Independent Bias Audits + Human Appeal",
          description: "Require annual third-party Algorithmic Bias audits, plain-language rejection reasons, and Human-in-the-Loop review on request.",
          deltas: { innovation: 4, rights: 10, equity: 16, safety: 8 },
          outcomeNote: "Audited hiring tools plus human appeals caught unfair filters while keeping applications moving."
        },
        {
          id: "ah_manual",
          title: "Ban Automated Screening Completely",
          description: "Require 100% manual human reading for every resume in city-funded programs, banning AI sorting tools.",
          deltas: { innovation: -18, rights: 8, equity: 10, safety: 4 },
          outcomeNote: "Manual review removed AI bias, though small employers struggled with huge backlogs."
        }
      ],
      civicTool: {
        id: "public_comment",
        name: "Civic Tool: Public Comment Period",
        wizardTitle: "New Civic Tool: Public Comment Period",
        wizardBody: "In real civic governance, leaders open a Public Comment Period so residents can propose amendments before a rule becomes final. Adopt 1 citizen amendment below!",
        prompt: "Read citizen feedback and adopt 1 community amendment:",
        mode: "single",
        maxSelections: 1,
        options: [
          {
            id: "pc_student",
            label: 'High Schooler Testimony: "Show applicants what skills were scored."',
            hint: "+7 Rights, +5 Equity",
            deltas: { rights: 7, equity: 5 }
          },
          {
            id: "pc_smallbiz",
            label: 'Small Business Owner: "Provide a free city-vetted fair screener."',
            hint: "+7 Innovation, +5 Equity",
            deltas: { innovation: 7, equity: 5 }
          },
          {
            id: "pc_watchdog",
            label: 'Civic Watchdog: "Publish an open annual Audit Trail report."',
            hint: "+6 Safety, +6 Equity, -2 Innovation",
            deltas: { safety: 6, equity: 6, innovation: -2 }
          }
        ]
      }
    },
    {
      id: "emergency_drones",
      number: 5,
      title: "Autonomous Emergency Drones & Safety",
      category: "Brief 5 of 5 \u2022 Final Charter Ratification",
      scenario: "An Autonomous System of medical drones can fly defibrillators and allergy injectors to parks and schools in 90 seconds\u2014five times faster than traffic. Residents love the life-saving speed, but worry about backyard camera privacy and low-altitude crash risks.",
      realWorldContext: "Final council charters combine safety engineering, flight-log transparency, and emergency oversight boards.",
      advisorNotes: {
        ethicist: "Emergency life-saving tech earns trust when cameras strictly point downward at the landing pad and never record neighborhoods.",
        engineer: "Redundant parachutes, obstacle radar, and dedicated aerial corridors make these drones dramatically safer than road traffic.",
        advocate: "Make sure drone hubs are placed in underserved neighborhoods first\u2014not only wealthy downtown districts.",
        legal: "Publish an open Audit Trail for every flight and require a certified human supervisor with an instant emergency kill-switch."
      },
      clauses: [
        {
          id: "ed_rapid",
          title: "Citywide Instant Drone Network",
          description: "Approve 24/7 autonomous flights across all neighborhoods with continuous HD navigation recording to train faster routes.",
          deltas: { innovation: 18, rights: -20, equity: 4, safety: -12 },
          outcomeNote: "Response times dropped dramatically, but backyard filming and near-miss reports sparked uproar."
        },
        {
          id: "ed_charter",
          title: "Safety-Corridor Medical Charter",
          description: "Deploy drones in underserved & school zones first with parachute failsafes, downward-only blurred sensors, and an open flight Audit Trail.",
          deltas: { innovation: 10, rights: 8, equity: 12, safety: 14 },
          outcomeNote: "Life-saving drones launched safely with strong privacy shields and neighborhood-first coverage."
        },
        {
          id: "ed_grounded",
          title: "Delay Drones Until 2030",
          description: "Keep emergency medical deliveries road-only until federal aviation agencies complete multi-year urban studies.",
          deltas: { innovation: -20, rights: 12, equity: -10, safety: 6 },
          outcomeNote: "Skies stayed quiet, but clinics lost precious minutes during cardiac and allergy emergencies."
        }
      ],
      civicTool: {
        id: "oversight_charter",
        name: "Civic Tool: Oversight & Kill-Switch Charter",
        wizardTitle: "Final Civic Tool: Oversight Charter",
        wizardBody: "Great treaties don\u2019t end at signing\u2014they include ongoing accountability! Choose up to 2 oversight rules to seal the Guardrails of Tomorrow Charter.",
        prompt: "Select up to 2 permanent oversight mechanisms:",
        mode: "multi",
        maxSelections: 2,
        options: [
          {
            id: "oc_killswitch",
            label: "Instant Human-in-the-Loop Emergency Kill-Switch",
            hint: "+8 Safety, -2 Innovation",
            deltas: { safety: 8, innovation: -2 }
          },
          {
            id: "oc_open_logs",
            label: "Public Flight Audit Trail & Privacy Blur",
            hint: "+7 Rights, +4 Safety",
            deltas: { rights: 7, safety: 4 }
          },
          {
            id: "oc_youth_seat",
            label: "Youth & Community Seat on Review Board",
            hint: "+7 Equity, +4 Innovation",
            deltas: { equity: 7, innovation: 4 }
          }
        ]
      }
    }
  ];

  // src/scenes/CouncilScene.ts
  var CouncilScene = class extends import_phaser.default.Scene {
    bg;
    alertOverlay;
    tableGraphics;
    sealSprite;
    advisorNodes = [];
    rippleRings = [];
    ambientDust = [];
    fxGraphics;
    meters = { innovation: 55, rights: 55, equity: 55, safety: 55 };
    displayMeters = { innovation: 55, rights: 55, equity: 55, safety: 55 };
    activeAdvisor = "ethicist";
    alertMode = false;
    elapsed = 0;
    resizeHandler;
    constructor() {
      super("CouncilScene");
    }
    preload() {
      this.load.image("council_chamber", "assets/backgrounds/council_chamber.png");
      this.load.image("council_seal", "assets/sprites/council_seal.png");
      for (const adv of ADVISORS) {
        this.load.image(adv.spriteKey, adv.imagePath);
      }
    }
    create() {
      this.advisorNodes = [];
      this.rippleRings = [];
      this.ambientDust = [];
      this.elapsed = 0;
      this.bg = this.add.image(0, 0, "council_chamber").setOrigin(0.5);
      this.alertOverlay = this.add.rectangle(0, 0, 100, 100, 725794, 0.28).setOrigin(0.5);
      this.tableGraphics = this.add.graphics();
      this.sealSprite = this.add.image(0, 0, "council_seal").setOrigin(0.5);
      this.fxGraphics = this.add.graphics();
      const angles = [-Math.PI * 0.9, -Math.PI * 0.68, -Math.PI * 0.32, -Math.PI * 0.1];
      ADVISORS.forEach((adv, idx) => {
        const container = this.add.container(0, 0);
        const ring = this.add.graphics();
        const avatar = this.add.image(0, 0, adv.spriteKey).setOrigin(0.5);
        const badgeBg = this.add.graphics();
        const shortName = adv.name.replace(/^Dr\.\s+/, "").split(" ")[0];
        const nameText = this.add.text(0, 38, shortName, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "12px",
          color: "#f3f6fc",
          fontStyle: "bold"
        }).setOrigin(0.5);
        container.add([ring, avatar, badgeBg, nameText]);
        this.advisorNodes.push({
          id: adv.id,
          container,
          ring,
          avatar,
          badgeBg,
          nameText,
          angle: angles[idx],
          baseYOffset: idx * 1.3
        });
      });
      for (let i = 0; i < 24; i++) {
        this.ambientDust.push({
          x: Math.random() * this.scale.width,
          y: Math.random() * this.scale.height,
          vx: (Math.random() - 0.5) * 10,
          vy: -4 - Math.random() * 8,
          r: 1.2 + Math.random() * 1.8,
          alpha: 0.14 + Math.random() * 0.25
        });
      }
      this.layoutScene();
      this.resizeHandler = () => this.layoutScene();
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
    }
    setMeters(next) {
      this.meters = { ...next };
    }
    setActiveAdvisor(id) {
      this.activeAdvisor = id;
    }
    setAlertMode(active) {
      this.alertMode = active;
    }
    triggerGavelPulse(color = 15122796) {
      const { cx, cy, tableRadius } = this.getTableGeometry();
      this.rippleRings.push({
        x: cx,
        y: cy,
        radius: tableRadius * 0.24,
        maxRadius: tableRadius * 1.45,
        alpha: 0.9,
        color
      });
      if (this.sealSprite) {
        this.tweens.killTweensOf(this.sealSprite);
        const baseScale = this.sealSprite.getData("baseScale") || 0.42;
        this.sealSprite.setScale(baseScale * 1.16);
        this.tweens.add({
          targets: this.sealSprite,
          scale: baseScale,
          duration: 320,
          ease: "Back.easeOut"
        });
      }
    }
    getTableGeometry() {
      const w = this.scale.width;
      const h = this.scale.height;
      const isShort = h < 520;
      const cx = w * 0.5;
      const cy = isShort ? h * 0.4 : h * 0.36;
      const tableRadius = Math.max(70, Math.min(w * 0.2, h * 0.19, 165));
      return { cx, cy, tableRadius };
    }
    layoutScene() {
      if (!this.bg || !this.scale) return;
      const w = this.scale.width;
      const h = this.scale.height;
      const scaleX = w / this.bg.width;
      const scaleY = h / this.bg.height;
      const coverScale = Math.max(scaleX, scaleY) * 1.06;
      const { cx, cy, tableRadius } = this.getTableGeometry();
      this.bg.setPosition(w * 0.5, h * 0.5);
      this.bg.setScale(coverScale);
      this.alertOverlay.setPosition(w * 0.5, h * 0.5);
      this.alertOverlay.setSize(w, h);
      const sealScale = Math.max(0.24, Math.min(0.46, tableRadius * 0.84 / 256));
      this.sealSprite.setPosition(cx, cy);
      this.sealSprite.setScale(sealScale);
      this.sealSprite.setData("baseScale", sealScale);
      const avatarScale = Math.max(0.18, Math.min(0.28, tableRadius * 0.44 / 256));
      const seatRadius = tableRadius * 1.24;
      for (const node of this.advisorNodes) {
        const ax = cx + Math.cos(node.angle) * seatRadius * 1.35;
        const ay = cy + Math.sin(node.angle) * seatRadius * 0.82;
        node.container.setPosition(ax, ay);
        node.avatar.setScale(avatarScale);
        const r = 128 * avatarScale;
        node.nameText.setPosition(0, r + 13);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.elapsed += dt;
      const keys = ["innovation", "rights", "equity", "safety"];
      for (const k of keys) {
        this.displayMeters[k] += (this.meters[k] - this.displayMeters[k]) * Math.min(1, dt * 6);
      }
      if (this.alertMode) {
        const pulse = 0.34 + Math.sin(this.elapsed * 4.5) * 0.08;
        this.alertOverlay.setFillStyle(2755604, pulse);
      } else {
        this.alertOverlay.setFillStyle(725794, 0.28);
      }
      if (this.sealSprite) {
        this.sealSprite.rotation = Math.sin(this.elapsed * 0.35) * 0.04;
      }
      this.drawTableRings();
      this.drawAdvisors();
      this.drawEffects(dt);
    }
    drawTableRings() {
      const g = this.tableGraphics;
      g.clear();
      const { cx, cy, tableRadius } = this.getTableGeometry();
      const haloColor = this.alertMode ? 16281969 : 15122796;
      const haloAlpha = this.alertMode ? 0.24 + Math.sin(this.elapsed * 5) * 0.1 : 0.16 + Math.sin(this.elapsed * 1.5) * 0.04;
      g.lineStyle(2, haloColor, haloAlpha);
      g.strokeCircle(cx, cy, tableRadius * 0.92);
      const arcRadius = tableRadius * 0.68;
      const arcThickness = Math.max(5, tableRadius * 0.055);
      const quadrantSpecs = [
        { key: "innovation", startDeg: -172, endDeg: -98 },
        { key: "rights", startDeg: -82, endDeg: -8 },
        { key: "equity", startDeg: 8, endDeg: 82 },
        { key: "safety", startDeg: 98, endDeg: 172 }
      ];
      for (const spec of quadrantSpecs) {
        const val = import_phaser.default.Math.Clamp(this.displayMeters[spec.key], 0, 100);
        const isOutOfZone = val < 25 || val > 85;
        const hex = parseInt(METER_META[spec.key].color.replace("#", ""), 16);
        const startRad = import_phaser.default.Math.DegToRad(spec.startDeg);
        const fullEndRad = import_phaser.default.Math.DegToRad(spec.endDeg);
        const fillEndRad = import_phaser.default.Math.Linear(startRad, fullEndRad, val / 100);
        g.lineStyle(arcThickness, 989742, 0.72);
        g.beginPath();
        g.arc(cx, cy, arcRadius, startRad, fullEndRad, false);
        g.strokePath();
        const strokeColor = isOutOfZone && Math.sin(this.elapsed * 7) > 0 ? 16281969 : hex;
        g.lineStyle(arcThickness, strokeColor, 0.92);
        g.beginPath();
        g.arc(cx, cy, arcRadius, startRad, fillEndRad, false);
        g.strokePath();
      }
    }
    drawAdvisors() {
      const { cx, cy, tableRadius } = this.getTableGeometry();
      const seatRadius = tableRadius * 1.24;
      for (const node of this.advisorNodes) {
        const isActive = node.id === this.activeAdvisor;
        const bob = Math.sin(this.elapsed * 2.1 + node.baseYOffset) * 2.2;
        const ax = cx + Math.cos(node.angle) * seatRadius * 1.35;
        const ay = cy + Math.sin(node.angle) * seatRadius * 0.82 + bob;
        node.container.setPosition(ax, ay);
        const profile = ADVISORS.find((a) => a.id === node.id);
        const accentHex = parseInt(profile.accent.replace("#", ""), 16);
        const r = 128 * node.avatar.scaleX + 5;
        node.ring.clear();
        node.ring.fillStyle(857897, 0.86);
        node.ring.fillCircle(0, 0, r);
        if (isActive) {
          const pulseR = r + 4 + Math.sin(this.elapsed * 5) * 2.5;
          node.ring.lineStyle(2.5, accentHex, 0.92);
          node.ring.strokeCircle(0, 0, pulseR);
        } else {
          node.ring.lineStyle(1.5, 15122796, 0.42);
          node.ring.strokeCircle(0, 0, r);
        }
        node.badgeBg.clear();
        const tw = node.nameText.width + 12;
        node.badgeBg.fillStyle(725794, 0.84);
        node.badgeBg.fillRoundedRect(-tw / 2, r + 4, tw, 18, 6);
      }
    }
    drawEffects(dt) {
      const g = this.fxGraphics;
      g.clear();
      for (let i = this.rippleRings.length - 1; i >= 0; i--) {
        const ring = this.rippleRings[i];
        ring.radius += dt * 210;
        ring.alpha -= dt * 1.15;
        if (ring.alpha <= 0 || ring.radius >= ring.maxRadius) {
          this.rippleRings.splice(i, 1);
          continue;
        }
        g.lineStyle(3, ring.color, ring.alpha);
        g.strokeCircle(ring.x, ring.y, ring.radius);
      }
      const w = this.scale.width;
      const h = this.scale.height;
      for (const p of this.ambientDust) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        g.fillStyle(this.alertMode ? 16557477 : 15122796, p.alpha);
        g.fillCircle(p.x, p.y, p.r);
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/debates.ts
  var DEBATE_SCENARIOS = {
    rights: {
      id: "debate_rights",
      title: "Emergency Town Hall: Privacy & Rights Backlash",
      reason: "Individual Rights drifted outside the 25\u201385% Healthy Zone! Citizens demand answers.",
      triggerMeter: "rights",
      rounds: [
        {
          speaker: "Jordan Patel",
          role: "11th Grade Student",
          concern: '"It feels like our faces and voices are being tracked everywhere without asking us first. How do we know our personal data won\u2019t follow us forever?"',
          options: [
            {
              stance: "Empathetic Listening",
              text: "Acknowledge students\u2019 fear and commit to plain-language opt-in forms immediately.",
              trustDelta: 14,
              meterDeltas: { rights: 12, equity: 4 },
              feedback: "Jordan nods\u2014families appreciate being heard with concrete consent promises."
            },
            {
              stance: "Corrective Guardrail",
              text: "Add a strict 30-day auto-delete rule and independent privacy audit starting this week.",
              trustDelta: 16,
              meterDeltas: { rights: 15, safety: 5, innovation: -3 },
              feedback: "Strong guardrail! The crowd applauds the enforceable deletion timer."
            },
            {
              stance: "Data & Evidence",
              text: "Share the encryption report showing how records are scrambled before storage.",
              trustDelta: 8,
              meterDeltas: { rights: 6, innovation: 4 },
              feedback: "Helpful transparency, though some parents still want stronger opt-out rights."
            },
            {
              stance: "Rush the Vote",
              text: "Tell the crowd that privacy delays progress and move on to the next agenda item.",
              trustDelta: -15,
              meterDeltas: { rights: -6, equity: -4 },
              feedback: "Murmurs ripple through the hall\u2014dismissing concerns erodes Public Trust."
            }
          ]
        },
        {
          speaker: "Samira Al-Mansoor",
          role: "Parent & Nurse",
          concern: '"Who gets penalized if a vendor sells our family\u2019s data to a Data Broker? Rules mean nothing without real accountability."',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Enact automatic contract termination and heavy fines for any unauthorized data sharing.",
              trustDelta: 15,
              meterDeltas: { rights: 12, safety: 8 },
              feedback: "Clear enforcement wins over skeptical parents across the chamber."
            },
            {
              stance: "Empathetic Listening",
              text: "Invite parent representatives onto the quarterly Privacy Impact Assessment board.",
              trustDelta: 13,
              meterDeltas: { rights: 9, equity: 8 },
              feedback: "Giving families a seat at the table calms the room."
            },
            {
              stance: "Data & Evidence",
              text: "Publish a public vendor scorecard every quarter so citizens can inspect compliance.",
              trustDelta: 11,
              meterDeltas: { rights: 7, safety: 5 },
              feedback: "Open scorecards boost confidence in council oversight."
            },
            {
              stance: "Rush the Vote",
              text: 'Promise vendors "usually follow guidelines" and close public comments early.',
              trustDelta: -14,
              meterDeltas: { rights: -5, safety: -5 },
              feedback: "The hall grows tense\u2014citizens expect enforceable protections."
            }
          ]
        },
        {
          speaker: "Coach Rivera",
          role: "Community Center Director",
          concern: '"Can we keep the helpful parts of this technology without forcing every neighbor to give up their privacy?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Guarantee a zero-penalty non-digital alternative at every school and clinic.",
              trustDelta: 16,
              meterDeltas: { rights: 12, equity: 10 },
              feedback: "Applause! Offering an equal non-digital option restores balance."
            },
            {
              stance: "Data & Evidence",
              text: "Run a 60-day opt-in pilot and publish the results before deciding next steps.",
              trustDelta: 12,
              meterDeltas: { innovation: 6, rights: 8 },
              feedback: "A measured pilot satisfies both innovators and cautious families."
            },
            {
              stance: "Empathetic Listening",
              text: "Host monthly neighborhood office hours to review any citizen complaints.",
              trustDelta: 10,
              meterDeltas: { rights: 8, equity: 6 },
              feedback: "Neighbors appreciate the open door and respectful tone."
            },
            {
              stance: "Rush the Vote",
              text: "Insist everyone must use the same system to keep costs down.",
              trustDelta: -12,
              meterDeltas: { rights: -6, equity: -6 },
              feedback: "Forcing participation deepens public frustration."
            }
          ]
        }
      ]
    },
    innovation: {
      id: "debate_innovation",
      title: "Emergency Town Hall: Stalled Progress & Bottlenecks",
      reason: "Innovation Speed drifted outside the 25\u201385% Healthy Zone! Hospitals and educators are speaking up.",
      triggerMeter: "innovation",
      rounds: [
        {
          speaker: "Dr. Kenji Sato",
          role: "Pediatric Clinic Lead",
          concern: '"Our clinic waits months for approvals on simple assistive tools. Can we keep strong guardrails without blocking life-saving help?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Create a fast-track Safety Sandbox for verified medical and accessibility tools.",
              trustDelta: 16,
              meterDeltas: { innovation: 15, safety: 5 },
              feedback: "Dr. Sato smiles\u2014a Safety Sandbox speeds up cures without cutting corners!"
            },
            {
              stance: "Data & Evidence",
              text: "Set a clear 30-day review clock so teams know exact standards upfront.",
              trustDelta: 13,
              meterDeltas: { innovation: 12, equity: 4 },
              feedback: "Predictable rules help small labs and schools plan responsibly."
            },
            {
              stance: "Empathetic Listening",
              text: "Thank clinicians for speaking up and form a joint medical-ethics fast committee.",
              trustDelta: 11,
              meterDeltas: { innovation: 9, rights: 4 },
              feedback: "Warm collaboration eases tension in the auditorium."
            },
            {
              stance: "Rush the Vote",
              text: "Scrap all reviews immediately and let any product launch untested.",
              trustDelta: -14,
              meterDeltas: { innovation: 8, safety: -12, rights: -8 },
              feedback: "Dropping every guardrail alarms parents and legal advisors alike!"
            }
          ]
        },
        {
          speaker: "Tasha Brooks",
          role: "High School Robotics Teacher",
          concern: '"Students want to learn responsible AI engineering, not fear every new tool. How does the council support ethical innovation?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Fund open-source classroom testbeds with built-in privacy and fairness templates.",
              trustDelta: 15,
              meterDeltas: { innovation: 14, equity: 8 },
              feedback: "Cheers from the student section\u2014safe learning sandboxes spark excitement!"
            },
            {
              stance: "Data & Evidence",
              text: 'Publish clear "Green-Light" checklists so educators know what is already approved.',
              trustDelta: 12,
              meterDeltas: { innovation: 11, safety: 4 },
              feedback: "Clear checklists remove guesswork for teachers."
            },
            {
              stance: "Empathetic Listening",
              text: "Invite student builders to demo ethical projects at the next council session.",
              trustDelta: 11,
              meterDeltas: { innovation: 8, equity: 7 },
              feedback: "Students feel respected as future civic builders."
            },
            {
              stance: "Rush the Vote",
              text: "Tell schools to wait until next decade before touching emerging tech.",
              trustDelta: -13,
              meterDeltas: { innovation: -8, equity: -4 },
              feedback: "Educators sigh\u2014avoiding technology doesn\u2019t prepare students for tomorrow."
            }
          ]
        },
        {
          speaker: "Priya Nair",
          role: "Accessibility App Founder",
          concern: '"Giant corporations can afford expensive legal permits, but tiny community startups cannot. Will our voice tools survive?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Waive audit fees for non-profits and small accessibility teams using open standards.",
              trustDelta: 16,
              meterDeltas: { innovation: 12, equity: 12 },
              feedback: "Brilliant compromise\u2014protecting small ethical builders lifts both Equity and Innovation."
            },
            {
              stance: "Data & Evidence",
              text: "Provide shared city testing labs so small teams can verify safety at zero cost.",
              trustDelta: 14,
              meterDeltas: { innovation: 11, safety: 6 },
              feedback: "Practical public infrastructure earns enthusiastic nods."
            },
            {
              stance: "Empathetic Listening",
              text: "Promise to review permit paperwork and cut redundant forms in half.",
              trustDelta: 10,
              meterDeltas: { innovation: 9, rights: 3 },
              feedback: "A welcome step toward smarter, leaner governance."
            },
            {
              stance: "Rush the Vote",
              text: "Reply that only large companies should build regulated technology.",
              trustDelta: -15,
              meterDeltas: { innovation: -6, equity: -10 },
              feedback: "The audience protests\u2014fair innovation should include community builders!"
            }
          ]
        }
      ]
    },
    equity: {
      id: "debate_equity",
      title: "Emergency Town Hall: Fairness & Bias Protest",
      reason: "Equity drifted outside the 25\u201385% Healthy Zone! Community groups demand fair treatment.",
      triggerMeter: "equity",
      rounds: [
        {
          speaker: "Mateo Cruz",
          role: "Youth Internship Applicant",
          concern: '"Neighbors from our zip code keep getting flagged or rejected by automated systems. Why wasn\u2019t this tested on diverse communities first?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Pause biased modules immediately and require diverse accuracy benchmarks before relaunch.",
              trustDelta: 16,
              meterDeltas: { equity: 16, safety: 5, innovation: -3 },
              feedback: "Standing ovation\u2014pausing unfair software shows real civic courage."
            },
            {
              stance: "Empathetic Listening",
              text: "Apologize for the blind spot and guarantee human review for every affected applicant.",
              trustDelta: 14,
              meterDeltas: { equity: 13, rights: 6 },
              feedback: "Mateo appreciates the direct accountability and immediate human review."
            },
            {
              stance: "Data & Evidence",
              text: "Release the full neighborhood error-rate breakdown publicly by Friday.",
              trustDelta: 11,
              meterDeltas: { equity: 9, rights: 4 },
              feedback: "Transparency is a good start, and citizens will watch the follow-up closely."
            },
            {
              stance: "Rush the Vote",
              text: "Claim math cannot be biased and keep the current system unchanged.",
              trustDelta: -16,
              meterDeltas: { equity: -8, rights: -4 },
              feedback: "Boos echo across the room\u2014data reflects human history and must be audited!"
            }
          ]
        },
        {
          speaker: "Grace Okafor",
          role: "Public Library Director",
          concern: '"Not every family has high-speed internet or a smartphone. If civic tools are digital-only, who gets left behind?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Fund library kiosks and multilingual paper alternatives for every council program.",
              trustDelta: 15,
              meterDeltas: { equity: 14, rights: 5 },
              feedback: "Accessible public kiosks ensure every resident has an equal voice."
            },
            {
              stance: "Empathetic Listening",
              text: "Partner with libraries and community centers to co-design future rollouts.",
              trustDelta: 13,
              meterDeltas: { equity: 11, innovation: 3 },
              feedback: "Grace smiles\u2014co-designing with libraries prevents exclusion."
            },
            {
              stance: "Data & Evidence",
              text: "Track neighborhood access rates monthly and reallocate funding where gaps appear.",
              trustDelta: 12,
              meterDeltas: { equity: 10, safety: 3 },
              feedback: "Measurable equity goals build lasting accountability."
            },
            {
              stance: "Rush the Vote",
              text: "Say everyone will eventually buy smartphones so no backup is needed.",
              trustDelta: -14,
              meterDeltas: { equity: -8 },
              feedback: "Dismissing the digital divide hurts Public Trust."
            }
          ]
        },
        {
          speaker: "Hannah Kim",
          role: "Disability Rights Advocate",
          concern: '"Will assistive technology stay affordable and accessible for students who rely on it every day?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Guarantee public funding and open-access exemptions for verified assistive tech.",
              trustDelta: 16,
              meterDeltas: { equity: 14, innovation: 6 },
              feedback: "Warm applause\u2014inclusive guardrails lift everyone up!"
            },
            {
              stance: "Empathetic Listening",
              text: "Establish a permanent Disability Advisory Seat on the ethics council.",
              trustDelta: 14,
              meterDeltas: { equity: 12, rights: 6 },
              feedback: "Permanent representation strengthens trust across the city."
            },
            {
              stance: "Data & Evidence",
              text: "Require universal accessibility testing on every city-approved app.",
              trustDelta: 12,
              meterDeltas: { equity: 10, safety: 4 },
              feedback: "Universal testing makes tech better for all residents."
            },
            {
              stance: "Rush the Vote",
              text: "Leave accessibility up to private market pricing.",
              trustDelta: -14,
              meterDeltas: { equity: -8 },
              feedback: "Citizens object\u2014basic accessibility is a civic right, not a luxury."
            }
          ]
        }
      ]
    },
    safety: {
      id: "debate_safety",
      title: "Emergency Town Hall: Public Safety Alert",
      reason: "Safety drifted outside the 25\u201385% Healthy Zone! Emergency responders and parents want answers.",
      triggerMeter: "safety",
      rounds: [
        {
          speaker: "Chief Marcus Bell",
          role: "Fire & Rescue Coordinator",
          concern: '"When automated systems fail without a Human-in-the-Loop backup, seconds matter. What stops a glitch from causing real harm?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Mandate physical kill-switches, failsafe modes, and live human supervision.",
              trustDelta: 16,
              meterDeltas: { safety: 16, rights: 4, innovation: -2 },
              feedback: "Chief Bell salutes\u2014redundant failsafes are the gold standard of safety."
            },
            {
              stance: "Data & Evidence",
              text: "Require 1,000 hours of stress-test simulations before public deployment.",
              trustDelta: 14,
              meterDeltas: { safety: 13, innovation: 4 },
              feedback: "Rigorous stress testing reassures engineers and residents alike."
            },
            {
              stance: "Empathetic Listening",
              text: "Bring first responders directly into every safety review before voting.",
              trustDelta: 12,
              meterDeltas: { safety: 10, equity: 4 },
              feedback: "Frontline responders appreciate having a real voice in safety policy."
            },
            {
              stance: "Rush the Vote",
              text: "Say glitches are rare and push forward without extra testing.",
              trustDelta: -16,
              meterDeltas: { safety: -8, rights: -4 },
              feedback: "Gasps across the chamber\u2014gambling with public safety destroys trust."
            }
          ]
        },
        {
          speaker: "Lydia Morales",
          role: "Neighborhood Watch Volunteer",
          concern: '"Scammers are already using fake voices and unverified apps to trick seniors. How will the council protect vulnerable neighbors?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Launch a rapid scam-alert hotline and require verified caller/media provenance.",
              trustDelta: 15,
              meterDeltas: { safety: 14, rights: 6 },
              feedback: "Practical protections calm anxious families immediately."
            },
            {
              stance: "Empathetic Listening",
              text: "Host free family media-literacy workshops at every neighborhood school.",
              trustDelta: 13,
              meterDeltas: { safety: 10, equity: 8 },
              feedback: "Empowering families with media literacy is a huge hit!"
            },
            {
              stance: "Data & Evidence",
              text: "Publish weekly threat updates and require an Audit Trail for all civic vendors.",
              trustDelta: 11,
              meterDeltas: { safety: 11, innovation: 2 },
              feedback: "Open threat tracking keeps everyone informed."
            },
            {
              stance: "Rush the Vote",
              text: "Tell residents it is their own responsibility to spot deepfakes.",
              trustDelta: -14,
              meterDeltas: { safety: -7, equity: -5 },
              feedback: "Blaming citizens for sophisticated scams sparks outrage."
            }
          ]
        },
        {
          speaker: "Owen Takahashi",
          role: "School Safety Officer",
          concern: '"If a system malfunctions during school hours, how quickly can we pause it and switch back to manual procedures?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Require one-tap manual override switches and regular safety drills.",
              trustDelta: 16,
              meterDeltas: { safety: 14, rights: 4 },
              feedback: "Clear manual overrides restore confidence across the whole hall."
            },
            {
              stance: "Data & Evidence",
              text: "Create an automatic rollback trigger whenever error rates exceed 1%.",
              trustDelta: 14,
              meterDeltas: { safety: 12, innovation: 5 },
              feedback: "Smart engineering thresholds impress both staff and parents."
            },
            {
              stance: "Empathetic Listening",
              text: "Guarantee school staff full authority to pause any tech that feels unsafe.",
              trustDelta: 12,
              meterDeltas: { safety: 10, equity: 5 },
              feedback: "Trusting local educators calms the room."
            },
            {
              stance: "Rush the Vote",
              text: "Keep override controls locked to outside vendor headquarters.",
              trustDelta: -15,
              meterDeltas: { safety: -8, rights: -4 },
              feedback: "Residents reject outsourcing local emergency control."
            }
          ]
        }
      ]
    },
    midterm: {
      id: "debate_midterm",
      title: "Mid-Term Public Town Hall: Defend Your Guardrails",
      reason: "Your meters are balanced, so citizens gathered for a live Mid-Term Hearing to test your trade-offs!",
      triggerMeter: "midterm",
      rounds: [
        {
          speaker: "Amina Diallo",
          role: "Student Journalist",
          concern: '"Your council has walked a careful line so far\u2014but some say compromises are too slow, while others fear hidden loopholes. How do you defend your balance?"',
          options: [
            {
              stance: "Empathetic Listening",
              text: "Explain that every guardrail protects real people while keeping helpful doors open.",
              trustDelta: 14,
              meterDeltas: { rights: 5, equity: 5 },
              feedback: "Amina jots down your quote\u2014students respect honest, human-centered reasoning."
            },
            {
              stance: "Data & Evidence",
              text: "Point to the public Audit Trail showing both safety metrics and innovation milestones.",
              trustDelta: 15,
              meterDeltas: { innovation: 5, safety: 5 },
              feedback: "Backing values with open numbers earns strong applause."
            },
            {
              stance: "Corrective Guardrail",
              text: "Propose an automatic 6-month review clause so any loophole gets patched fast.",
              trustDelta: 16,
              meterDeltas: { safety: 6, rights: 4, equity: 4 },
              feedback: "Smart adaptive governance! The audience loves built-in checkups."
            },
            {
              stance: "Rush the Vote",
              text: "Say the council already decided and public hearings waste valuable time.",
              trustDelta: -14,
              meterDeltas: { rights: -6, equity: -6 },
              feedback: "Dismissing student journalists quickly sours the mood."
            }
          ]
        },
        {
          speaker: "Carlos Mendez",
          role: "Local Tech Mentor",
          concern: '"When new AI or bioethics breakthroughs arrive next year, how will ordinary families keep up with the jargon?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Mandate plain-language K\u201312 summaries and open glossaries for every future brief.",
              trustDelta: 16,
              meterDeltas: { equity: 7, rights: 6 },
              feedback: "Clear civic language empowers students and parents together!"
            },
            {
              stance: "Data & Evidence",
              text: "Publish interactive trade-off scorecards so citizens can see every pros-and-cons shift.",
              trustDelta: 14,
              meterDeltas: { innovation: 5, equity: 5 },
              feedback: "Visual transparency makes complex policy easy to understand."
            },
            {
              stance: "Empathetic Listening",
              text: "Host quarterly family town halls in schools and libraries across the district.",
              trustDelta: 13,
              meterDeltas: { equity: 6, safety: 4 },
              feedback: "Neighbors warmly applaud the commitment to listening."
            },
            {
              stance: "Rush the Vote",
              text: "Leave technical rules to specialists behind closed doors.",
              trustDelta: -15,
              meterDeltas: { rights: -6, equity: -7 },
              feedback: "Closed-door decisions undermine democratic trust."
            }
          ]
        },
        {
          speaker: "Dr. Helen Cho",
          role: "Public Health Researcher",
          concern: '"As you head into the final two briefs, what principle will guide your toughest trade-off?"',
          options: [
            {
              stance: "Corrective Guardrail",
              text: "Keep all four pillars\u2014Innovation, Rights, Equity, and Safety\u2014in balance with human dignity first.",
              trustDelta: 16,
              meterDeltas: { innovation: 4, rights: 4, equity: 4, safety: 4 },
              feedback: "A unifying vision! Public Trust surges as the chamber cheers."
            },
            {
              stance: "Data & Evidence",
              text: "Test every rule with real-world pilots and adjust quickly when evidence changes.",
              trustDelta: 13,
              meterDeltas: { innovation: 6, safety: 5 },
              feedback: "Evidence-driven leadership earns thoughtful nods."
            },
            {
              stance: "Empathetic Listening",
              text: "Listen first to the communities most affected before signing any treaty clause.",
              trustDelta: 14,
              meterDeltas: { equity: 7, rights: 5 },
              feedback: "Community-first empathy resonates deeply across the room."
            },
            {
              stance: "Rush the Vote",
              text: "Prioritize speed above everything else and fix mistakes later.",
              trustDelta: -14,
              meterDeltas: { innovation: 4, safety: -8, rights: -6 },
              feedback: 'The crowd groans\u2014"move fast and break things" doesn\u2019t fit human lives.'
            }
          ]
        }
      ]
    }
  };

  // src/data/glossary.ts
  var GLOSSARY_ENTRIES = [
    {
      term: "Biometric Data",
      plainTitle: "Biometric Data (Body-Based ID)",
      definition: "Unique physical traits\u2014like your face shape, fingerprints, or voiceprint\u2014used by computers to recognize who you are.",
      example: "Unlike a password, you cannot reset your face or fingerprint if a database gets leaked."
    },
    {
      term: "Informed Consent",
      plainTitle: "Informed Consent (Clear Permission)",
      definition: 'Saying "yes" only after someone explains\u2014in plain words\u2014what data they collect, why they need it, and what happens if you say "no."',
      example: "A school form that clearly asks parents and students before turning on a new camera feature."
    },
    {
      term: "Algorithmic Bias",
      plainTitle: "Algorithmic Bias (Unfair Computer Patterns)",
      definition: "When a computer program treats some groups of people less fairly because it learned from incomplete or lopsided past examples.",
      example: "A face scanner trained mostly on adult faces that makes more mistakes on kids or darker skin tones."
    },
    {
      term: "Synthetic Media",
      plainTitle: "Synthetic Media (AI-Made Audio or Video)",
      definition: "Voices, photos, or videos created or edited by AI rather than recorded directly from a real person.",
      example: "An AI voice clone that can read a book aloud\u2014or pretend to be a principal making a fake announcement."
    },
    {
      term: "Genetic Screening",
      plainTitle: "Genetic Screening (DNA Health Check)",
      definition: "Testing a tiny saliva or blood sample to look for inherited health clues written in a person\u2019s DNA.",
      example: "Spotting a treatable heart condition early so doctors can keep a student athlete safe."
    },
    {
      term: "Data Broker",
      plainTitle: "Data Broker (Information Reseller)",
      definition: "A company that collects personal information from apps or records and sells it to advertisers, insurers, or other organizations.",
      example: "When health-app quiz answers get sold to outside marketing companies without users realizing it."
    },
    {
      term: "Human-in-the-Loop",
      plainTitle: "Human-in-the-Loop (Real Person Review)",
      definition: "A safety rule requiring a trained person to check and approve important AI decisions before they affect someone\u2019s life.",
      example: "A hiring manager reading an application themselves instead of letting software reject it automatically."
    },
    {
      term: "Audit Trail",
      plainTitle: "Audit Trail (Accountability Log)",
      definition: "A tamper-proof record showing who used a tech system, when they used it, and why\u2014so mistakes can be caught and fixed.",
      example: "Flight logs for emergency drones so residents can verify cameras were only on during actual rescues."
    },
    {
      term: "Privacy Impact Assessment",
      plainTitle: "Privacy Impact Assessment (Safety Check Before Launch)",
      definition: "A structured checklist teams fill out before launching a new technology to spot privacy risks and fix them early.",
      example: "Checking how long hospital DNA records are stored and who has the encryption key."
    },
    {
      term: "Public Comment Period",
      plainTitle: "Public Comment Period (Community Listening Window)",
      definition: "An official time when students, families, and neighbors can read a draft rule and suggest changes before leaders vote.",
      example: "A city council posting a draft hiring-AI rule online for 30 days so local workers can share concerns."
    },
    {
      term: "Autonomous System",
      plainTitle: "Autonomous System (Self-Steering Tech)",
      definition: "A machine or software that uses sensors and rules to navigate or act on its own without a human steering every second.",
      example: "A medical delivery drone that charts a safe path around trees and buildings to deliver a defibrillator."
    }
  ];
  function findGlossaryEntry(term) {
    const lower = term.toLowerCase();
    return GLOSSARY_ENTRIES.find((g) => g.term.toLowerCase() === lower);
  }
  function linkGlossaryTerms(text) {
    let html = escapeHtml(text);
    const sorted = [...GLOSSARY_ENTRIES].sort((a, b) => b.term.length - a.term.length);
    for (const entry of sorted) {
      const escaped = entry.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`\\b(${escaped})\\b`, "gi");
      html = html.replace(
        regex,
        `<span role="button" tabindex="0" class="term-link interactive" data-term="${escapeHtml(entry.term)}" title="Tap for plain-language definition">$1</span>`
      );
    }
    return html;
  }
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // src/ui/CouncilUI.ts
  var METER_KEYS = ["innovation", "rights", "equity", "safety"];
  var HEALTHY_MIN = 25;
  var HEALTHY_MAX = 85;
  var DEBATE_ROUND_SECONDS = 15;
  var TUTORIAL_STEPS = [
    {
      eyebrow: "Onboarding \u2022 Step 1 of 4",
      title: "Welcome, Council Chair!",
      body: "Technology moves faster than laws. Across 5 emerging-tech policy briefs, you will craft practical guardrails\u2014protecting human dignity without blocking life-saving innovation."
    },
    {
      eyebrow: "Onboarding \u2022 Step 2 of 4",
      title: "Watch the Four Ethical Balance Meters",
      body: "At the top of your screen are 4 synchronized meters: Innovation Speed, Individual Rights, Equity, and Safety. Keep all four inside the dashed 25%\u201385% Healthy Zone."
    },
    {
      eyebrow: "Onboarding \u2022 Step 3 of 4",
      title: "Consult Advisors & Preview Trade-Offs",
      body: "Tap any of the 4 multidisciplinary advisors to hear their perspective. Hover or tap a Policy Clause to preview how it shifts all four meters before you ratify. Tap any dotted blue word for a Plain-Language Definition!"
    },
    {
      eyebrow: "Onboarding \u2022 Step 4 of 4",
      title: "Civic Tools & Town Hall Debates",
      body: "Each brief unlocks a realistic governance tool (like Consent Checklists and Impact Assessments). If any meter drifts outside 25%\u201385%, an Emergency Town Hall Debate begins\u2014use the timed Response Wheel to calm citizens and restore balance!"
    }
  ];
  var CouncilUI = class extends eventemitter3_default {
    root;
    screen = "title";
    briefIndex = 0;
    meters = { innovation: 55, rights: 55, equity: 55, safety: 55 };
    publicTrust = 75;
    score = 0;
    decisions = [];
    seenWizards = /* @__PURE__ */ new Set();
    midtermDone = false;
    tutorialCompleted = false;
    tutorialStep = 0;
    activeAdvisor = "ethicist";
    selectedClauseId = null;
    hoveredClauseId = null;
    selectedToolIds = /* @__PURE__ */ new Set();
    // Debate state
    activeDebate = null;
    debateRoundIndex = 0;
    debateTimeLeft = DEBATE_ROUND_SECONDS;
    debateLocked = false;
    debateFeedback = "";
    lastTickWhole = DEBATE_ROUND_SECONDS;
    // Modal state
    wizardQueue = [];
    activeWizard = null;
    glossaryOpen = false;
    focusedGlossaryTerm = null;
    // Persistence
    savedRun = null;
    lifetime = { bestScore: 0, bestRating: "None Yet", completedTerms: 0 };
    isMuted = false;
    paused = false;
    // Cached DOM refs
    hudTop;
    titleOverlay;
    briefShell;
    debateOverlay;
    modalBackdrop;
    toastBanner;
    toastTimer = null;
    constructor(root) {
      super();
      this.root = root;
      for (const adv of ADVISORS) {
        const img = new Image();
        img.src = adv.imagePath;
      }
      this.buildShellDOM();
      this.bindGlobalKeys();
      this.renderAll();
    }
    hydratePersistence(saved, lifetime, muted) {
      this.savedRun = saved && saved.briefIndex < POLICY_BRIEFS.length ? saved : null;
      this.lifetime = lifetime;
      this.isMuted = muted;
      this.renderTitle();
      this.renderHudTop();
    }
    setMutedState(muted) {
      this.isMuted = muted;
      this.renderHudTop();
      this.renderTitle();
    }
    getScreen() {
      return this.screen;
    }
    getPublicState() {
      const inHealthyZone = METER_KEYS.every(
        (k) => this.meters[k] >= HEALTHY_MIN && this.meters[k] <= HEALTHY_MAX
      );
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, Math.ceil(this.publicTrust / 25)),
        briefIndex: this.briefIndex,
        meters: { ...this.meters },
        publicTrust: this.publicTrust,
        inHealthyZone,
        player: {
          chairName: "Council Chair",
          decisionsMade: this.decisions.length
        }
      };
    }
    getSnapshotForSave() {
      return {
        schemaVersion: 1,
        briefIndex: this.briefIndex,
        meters: { ...this.meters },
        publicTrust: this.publicTrust,
        score: this.score,
        decisions: [...this.decisions],
        seenWizards: Array.from(this.seenWizards),
        midtermDone: this.midtermDone,
        tutorialCompleted: this.tutorialCompleted
      };
    }
    setPaused(p) {
      this.paused = p;
    }
    /**
     * Advances real-time debate timer (called from rAF loop and window.game.sim).
     */
    tick(dtSeconds) {
      if (this.paused) return;
      if (this.screen !== "debate" || !this.activeDebate || this.debateLocked || this.activeWizard || this.glossaryOpen) {
        return;
      }
      this.debateTimeLeft = Math.max(0, this.debateTimeLeft - dtSeconds);
      const whole = Math.ceil(this.debateTimeLeft);
      if (whole !== this.lastTickWhole && whole > 0 && whole <= 5) {
        this.lastTickWhole = whole;
        this.emit("sfx", "tick");
      }
      this.updateDebateTimerDOM();
      if (this.debateTimeLeft <= 0) {
        this.handleDebateTimeout();
      }
    }
    startNewGame(skipTutorial = false) {
      this.emit("unlockAudio", "council");
      this.emit("sfx", "gavel");
      this.emit("clearSave");
      this.savedRun = null;
      this.briefIndex = 0;
      this.meters = { innovation: 55, rights: 55, equity: 55, safety: 55 };
      this.publicTrust = 75;
      this.score = 0;
      this.decisions = [];
      this.seenWizards.clear();
      this.midtermDone = false;
      this.selectedClauseId = null;
      this.hoveredClauseId = null;
      this.selectedToolIds.clear();
      this.activeAdvisor = "ethicist";
      this.activeDebate = null;
      this.activeWizard = null;
      this.wizardQueue = [];
      this.glossaryOpen = false;
      this.emit("metersChanged", { ...this.meters });
      this.emit("advisorSelected", this.activeAdvisor);
      this.emit("alertModeChanged", false);
      this.emit("gavelPulse", 15122796);
      if (!skipTutorial) {
        this.screen = "tutorial";
        this.tutorialStep = 0;
      } else {
        this.tutorialCompleted = true;
        this.screen = "playing";
        this.queueBriefWizardIfNeeded();
      }
      this.renderAll();
    }
    continueSavedGame() {
      if (!this.savedRun) {
        this.startNewGame(false);
        return;
      }
      this.emit("unlockAudio", "council");
      this.emit("sfx", "gavel");
      this.briefIndex = Math.min(this.savedRun.briefIndex, POLICY_BRIEFS.length - 1);
      this.meters = { ...this.savedRun.meters };
      this.publicTrust = this.savedRun.publicTrust;
      this.score = this.savedRun.score;
      this.decisions = [...this.savedRun.decisions];
      this.seenWizards = new Set(this.savedRun.seenWizards);
      this.midtermDone = this.savedRun.midtermDone;
      this.tutorialCompleted = true;
      this.selectedClauseId = null;
      this.hoveredClauseId = null;
      this.selectedToolIds.clear();
      this.activeAdvisor = "ethicist";
      this.screen = "playing";
      this.emit("metersChanged", { ...this.meters });
      this.emit("advisorSelected", this.activeAdvisor);
      this.emit("alertModeChanged", false);
      this.renderAll();
    }
    triggerEmergencyDebate(key) {
      const scenario = DEBATE_SCENARIOS[key];
      this.activeDebate = scenario;
      this.debateRoundIndex = 0;
      this.debateTimeLeft = DEBATE_ROUND_SECONDS;
      this.lastTickWhole = DEBATE_ROUND_SECONDS;
      this.debateLocked = false;
      this.debateFeedback = "";
      this.screen = "debate";
      this.emit("alertModeChanged", true);
      this.emit("bgmMode", "debate");
      this.emit("sfx", "alert");
      this.emit("gavelPulse", 16281969);
      if (!this.seenWizards.has("debate_intro")) {
        this.seenWizards.add("debate_intro");
        this.enqueueWizard({
          eyebrow: "New System \u2022 Real-Time Town Hall",
          title: "Emergency Town Hall & Response Wheel",
          body: "Citizens have gathered to challenge your council! Read each speaker\u2019s concern and pick a balanced response on the Timed Response Wheel (or press keys 1\u20134) before the clock runs out to restore Public Trust and stabilize your meters."
        });
      }
      this.renderAll();
    }
    buildShellDOM() {
      this.root.innerHTML = `
      <header class="hud-top interactive" id="hud-top"></header>
      <main class="stage-workspace">
        <section class="brief-shell interactive" id="brief-shell"></section>
      </main>
      <div class="title-overlay interactive" id="title-overlay"></div>
      <div class="debate-overlay interactive" id="debate-overlay"></div>
      <div class="modal-backdrop interactive" id="modal-backdrop"></div>
      <div class="toast-banner" id="toast-banner"></div>
    `;
      this.hudTop = this.root.querySelector("#hud-top");
      this.titleOverlay = this.root.querySelector("#title-overlay");
      this.briefShell = this.root.querySelector("#brief-shell");
      this.debateOverlay = this.root.querySelector("#debate-overlay");
      this.modalBackdrop = this.root.querySelector("#modal-backdrop");
      this.toastBanner = this.root.querySelector("#toast-banner");
      this.root.addEventListener("click", (ev) => {
        const target = ev.target;
        const termBtn = target?.closest(".term-link");
        if (termBtn && termBtn.dataset.term) {
          ev.stopPropagation();
          this.openGlossary(termBtn.dataset.term);
        }
      });
    }
    bindGlobalKeys() {
      window.addEventListener("keydown", (ev) => {
        if (this.glossaryOpen && ev.key === "Escape") {
          this.closeGlossary();
          return;
        }
        if (this.screen === "tutorial" && (ev.key === "Enter" || ev.key === " ")) {
          ev.preventDefault();
          if (this.tutorialStep >= TUTORIAL_STEPS.length - 1) {
            this.tutorialCompleted = true;
            this.screen = "playing";
            this.queueBriefWizardIfNeeded();
            this.renderAll();
          } else {
            this.tutorialStep += 1;
            this.renderModal();
          }
          return;
        }
        if (this.activeWizard && (ev.key === "Enter" || ev.key === " ")) {
          ev.preventDefault();
          this.activeWizard = this.wizardQueue.shift() ?? null;
          this.renderAll();
          return;
        }
        if (this.screen === "playing" && !this.glossaryOpen && !this.activeWizard) {
          const brief = POLICY_BRIEFS[this.briefIndex];
          if (brief) {
            const idx = parseInt(ev.key, 10) - 1;
            if (idx >= 0 && idx < brief.clauses.length) {
              this.selectedClauseId = brief.clauses[idx].id;
              this.emit("sfx", "click");
              this.renderHudTop();
              this.renderBrief();
              return;
            }
            if ((ev.key === "Enter" || ev.key === " ") && this.selectedClauseId) {
              ev.preventDefault();
              this.ratifyCurrentBrief();
              return;
            }
            if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") {
              const cur = brief.clauses.findIndex((c) => c.id === this.selectedClauseId);
              const next = (cur + 1) % brief.clauses.length;
              this.selectedClauseId = brief.clauses[next].id;
              this.emit("sfx", "click");
              this.renderHudTop();
              this.renderBrief();
              return;
            }
            if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") {
              const cur = brief.clauses.findIndex((c) => c.id === this.selectedClauseId);
              const prev = cur <= 0 ? brief.clauses.length - 1 : cur - 1;
              this.selectedClauseId = brief.clauses[prev].id;
              this.emit("sfx", "click");
              this.renderHudTop();
              this.renderBrief();
              return;
            }
          }
        }
        if (this.screen === "debate" && !this.debateLocked && !this.activeWizard && !this.glossaryOpen) {
          const idx = parseInt(ev.key, 10) - 1;
          if (idx >= 0 && idx < 4) {
            this.chooseDebateOption(idx);
          }
        }
      });
    }
    showToast(msg) {
      this.toastBanner.textContent = msg;
      this.toastBanner.classList.add("show");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.remove("show");
        this.toastTimer = null;
      }, 2400);
    }
    enqueueWizard(w) {
      if (!this.activeWizard) {
        this.activeWizard = w;
      } else {
        this.wizardQueue.push(w);
      }
    }
    queueBriefWizardIfNeeded() {
      const brief = POLICY_BRIEFS[this.briefIndex];
      if (!brief) return;
      const key = `tool_${brief.civicTool.id}`;
      if (!this.seenWizards.has(key)) {
        this.seenWizards.add(key);
        this.enqueueWizard({
          eyebrow: `Civic Governance Tool \u2022 Brief ${brief.number}`,
          title: brief.civicTool.wizardTitle,
          body: brief.civicTool.wizardBody
        });
      }
    }
    getCurrentPreviewDeltas() {
      const deltas = { innovation: 0, rights: 0, equity: 0, safety: 0 };
      if (this.screen !== "playing") return deltas;
      const brief = POLICY_BRIEFS[this.briefIndex];
      if (!brief) return deltas;
      const previewClauseId = this.hoveredClauseId ?? this.selectedClauseId;
      if (previewClauseId) {
        const clause = brief.clauses.find((c) => c.id === previewClauseId);
        if (clause) {
          for (const k of METER_KEYS) deltas[k] += clause.deltas[k];
        }
      }
      for (const opt of brief.civicTool.options) {
        if (this.selectedToolIds.has(opt.id)) {
          for (const k of METER_KEYS) {
            deltas[k] += opt.deltas[k] ?? 0;
          }
        }
      }
      return deltas;
    }
    renderAll() {
      this.renderTitle();
      this.renderHudTop();
      this.renderBrief();
      this.renderDebate();
      this.renderModal();
    }
    renderTitle() {
      if (this.screen !== "title") {
        this.titleOverlay.classList.add("hidden");
        return;
      }
      this.titleOverlay.classList.remove("hidden");
      const continueBtn = this.savedRun ? `<button type="button" class="btn-secondary" id="btn-continue">Continue Brief ${this.savedRun.briefIndex + 1}/5</button>` : "";
      const recordLine = this.lifetime.completedTerms > 0 ? `<div class="pillar-tag" style="color: var(--gold); border-color: rgba(230,193,108,0.45);">Best Rating: ${escapeHtml(this.lifetime.bestRating)} (${this.lifetime.bestScore} pts)</div>` : "";
      this.titleOverlay.innerHTML = `
      <div class="title-card">
        <img class="title-seal" src="assets/sprites/council_seal.png" alt="Council Seal" />
        <div class="title-eyebrow">Ethical Tech &amp; Bioethics Advisory Council</div>
        <h1 class="title-heading">Guardrails of Tomorrow</h1>
        <p class="title-sub">
          Technology races ahead of laws. Chair a multidisciplinary advisory council to craft practical guardrails across 5 emerging-tech policy briefs\u2014protecting human dignity without blocking life-saving innovation.
        </p>
        <div class="title-pillars">
          <span class="pillar-tag" style="color: var(--innovation);">Innovation Speed</span>
          <span class="pillar-tag" style="color: var(--rights);">Individual Rights</span>
          <span class="pillar-tag" style="color: var(--equity);">Equity</span>
          <span class="pillar-tag" style="color: var(--safety);">Safety</span>
          ${recordLine}
        </div>
        <div class="title-cta-row">
          <button type="button" class="btn-primary" id="btn-start">Start Council Session</button>
          ${continueBtn}
          <button type="button" class="btn-mini" id="btn-title-mute" aria-label="Toggle Audio">${this.isMuted ? "\u{1F507} Muted" : "\u{1F50A} Audio On"}</button>
        </div>
      </div>
    `;
      this.titleOverlay.querySelector("#btn-start")?.addEventListener("click", () => {
        this.startNewGame(false);
      });
      this.titleOverlay.querySelector("#btn-continue")?.addEventListener("click", () => {
        this.continueSavedGame();
      });
      this.titleOverlay.querySelector("#btn-title-mute")?.addEventListener("click", () => {
        this.emit("toggleMute");
      });
    }
    renderHudTop() {
      const showHud = this.screen !== "title";
      this.hudTop.classList.toggle("visible", showHud);
      if (!showHud) return;
      const deltas = this.getCurrentPreviewDeltas();
      const briefNum = Math.min(this.briefIndex + 1, POLICY_BRIEFS.length);
      const meterCardsHtml = METER_KEYS.map((key) => {
        const meta = METER_META[key];
        const val = Math.round(this.meters[key]);
        const d = deltas[key];
        const projected = Math.max(0, Math.min(100, val + d));
        const isOut = val < HEALTHY_MIN || val > HEALTHY_MAX;
        const deltaClass = d > 0 ? "pos show" : d < 0 ? "neg show" : "";
        const deltaText = d > 0 ? `+${d}` : d < 0 ? `${d}` : "";
        const prevLeft = Math.min(val, projected);
        const prevWidth = Math.abs(projected - val);
        const prevColor = d >= 0 ? "#6ee7b7" : "#f87171";
        const prevShow = d !== 0 ? "show" : "";
        return `
        <div class="meter-card ${isOut ? "alert" : ""}" title="${escapeHtml(meta.desc)} (Healthy Zone: 25%\u201385%)">
          <div class="meter-header">
            <span class="meter-label">
              <span class="meter-dot" style="background:${meta.color};"></span>
              ${escapeHtml(meta.label)}
            </span>
            <span class="meter-val-wrap">
              <span>${val}%</span>
              <span class="meter-delta ${deltaClass}">${deltaText}</span>
            </span>
          </div>
          <div class="meter-track">
            <div class="meter-safe-zone" title="Healthy Zone: 25%\u201385%"></div>
            <div class="meter-fill" style="width:${val}%; background:${meta.color};"></div>
            <div class="meter-preview ${prevShow}" style="left:${prevLeft}%; width:${prevWidth}%; background:${prevColor};"></div>
          </div>
        </div>
      `;
      }).join("");
      this.hudTop.innerHTML = `
      <div class="hud-meta-row">
        <div class="hud-brand">
          <span>\u2696\uFE0F Guardrails of Tomorrow</span>
          <span class="hud-pill">Brief ${briefNum} / ${POLICY_BRIEFS.length}</span>
          <span class="hud-pill">Trust: ${this.publicTrust}%</span>
          <span class="hud-pill" style="color: var(--text-muted);">Target: 25\u201385%</span>
        </div>
        <div class="hud-actions">
          <button type="button" class="btn-mini" id="btn-glossary">\u{1F4D6} Glossary</button>
          <button type="button" class="btn-mini" id="btn-mute">${this.isMuted ? "\u{1F507}" : "\u{1F50A}"}</button>
        </div>
      </div>
      <div class="meters-grid">
        ${meterCardsHtml}
      </div>
    `;
      this.hudTop.querySelector("#btn-glossary")?.addEventListener("click", () => {
        this.openGlossary(null);
      });
      this.hudTop.querySelector("#btn-mute")?.addEventListener("click", () => {
        this.emit("toggleMute");
      });
    }
    renderBrief() {
      const show = this.screen === "playing" && !this.activeWizard && !this.glossaryOpen;
      this.briefShell.classList.toggle("visible", show);
      if (!show) return;
      const brief = POLICY_BRIEFS[this.briefIndex];
      if (!brief) return;
      const advisorButtonsHtml = ADVISORS.map((adv) => {
        const isActive = adv.id === this.activeAdvisor;
        return `
        <button type="button" class="advisor-btn ${isActive ? "active" : ""}" data-advisor="${adv.id}">
          <img class="advisor-avatar" src="${adv.imagePath}" alt="${escapeHtml(adv.name)}" />
          <div class="advisor-meta">
            <div class="advisor-name">${escapeHtml(adv.name)}</div>
            <div class="advisor-role">${escapeHtml(adv.role)}</div>
          </div>
        </button>
      `;
      }).join("");
      const activeAdvObj = ADVISORS.find((a) => a.id === this.activeAdvisor) ?? ADVISORS[0];
      const activeNoteHtml = linkGlossaryTerms(brief.advisorNotes[this.activeAdvisor]);
      const clausesHtml = brief.clauses.map((clause) => {
        const isSel = clause.id === this.selectedClauseId;
        const chips = METER_KEYS.map((k) => {
          const v = clause.deltas[k];
          if (v === 0) return "";
          const cls = v > 0 ? "pos" : "neg";
          const sign = v > 0 ? "+" : "";
          return `<span class="delta-chip ${cls}">${METER_META[k].short} ${sign}${v}</span>`;
        }).join("");
        return `
          <div role="button" tabindex="0" class="clause-card ${isSel ? "selected" : ""}" data-clause="${clause.id}">
            <div>
              <div class="clause-title">${escapeHtml(clause.title)}</div>
              <div class="clause-desc">${linkGlossaryTerms(clause.description)}</div>
            </div>
            <div class="clause-badges">${chips}</div>
          </div>
        `;
      }).join("");
      const tool = brief.civicTool;
      const toolOptionsHtml = tool.options.map((opt) => {
        const active = this.selectedToolIds.has(opt.id);
        return `
          <button type="button" class="tool-toggle ${active ? "active" : ""}" data-tool="${opt.id}">
            <span>${active ? "\u2611" : "\u2610"}</span>
            <span>${escapeHtml(opt.label)} <em style="color:var(--gold); font-style:normal;">(${escapeHtml(opt.hint)})</em></span>
          </button>
        `;
      }).join("");
      this.briefShell.innerHTML = `
      <div class="brief-top">
        <div>
          <div class="brief-kicker">${escapeHtml(brief.category)}</div>
          <h2 class="brief-title">${escapeHtml(brief.title)}</h2>
          <p class="brief-scenario">${linkGlossaryTerms(brief.scenario)}</p>
        </div>
      </div>

      <div class="advisors-bar">${advisorButtonsHtml}</div>
      <div class="advisor-quote">
        <strong>${escapeHtml(activeAdvObj.name)} (${escapeHtml(activeAdvObj.role)}):</strong>
        ${activeNoteHtml}
      </div>

      <div class="clauses-grid">${clausesHtml}</div>

      <div class="civic-tool-box">
        <div class="civic-tool-head">
          <span class="civic-tool-title">\u{1F6E0}\uFE0F ${escapeHtml(tool.name)}</span>
          <span class="civic-tool-sub">${escapeHtml(tool.prompt)} (${this.selectedToolIds.size}/${tool.maxSelections} selected)</span>
        </div>
        <div class="tool-options">${toolOptionsHtml}</div>
      </div>

      <div class="brief-footer">
        <span class="brief-hint">
          ${this.selectedClauseId ? "Review the live meter preview above, then ratify your guardrail." : "Select a Policy Clause above to preview its trade-offs on all 4 meters."}
        </span>
        <button type="button" class="btn-primary" id="btn-ratify" ${this.selectedClauseId ? "" : "disabled"}>
          Ratify Policy Clause \u2696\uFE0F
        </button>
      </div>
    `;
      this.briefShell.querySelectorAll("[data-advisor]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.advisor;
          this.activeAdvisor = id;
          this.emit("advisorSelected", id);
          this.emit("sfx", "chime");
          this.renderBrief();
        });
      });
      this.briefShell.querySelectorAll("[data-clause]").forEach((btn) => {
        const id = btn.dataset.clause;
        btn.addEventListener("mouseenter", () => {
          this.hoveredClauseId = id;
          this.renderHudTop();
        });
        btn.addEventListener("mouseleave", () => {
          if (this.hoveredClauseId === id) {
            this.hoveredClauseId = null;
            this.renderHudTop();
          }
        });
        btn.addEventListener("focus", () => {
          this.hoveredClauseId = id;
          this.renderHudTop();
        });
        btn.addEventListener("click", (ev) => {
          if (ev.target?.closest(".term-link")) return;
          this.selectedClauseId = id;
          this.emit("sfx", "click");
          this.renderHudTop();
          this.renderBrief();
        });
      });
      this.briefShell.querySelectorAll("[data-tool]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.tool;
          if (this.selectedToolIds.has(id)) {
            this.selectedToolIds.delete(id);
          } else {
            if (tool.mode === "single") {
              this.selectedToolIds.clear();
            } else if (this.selectedToolIds.size >= tool.maxSelections) {
              const first = this.selectedToolIds.values().next().value;
              if (first) this.selectedToolIds.delete(first);
            }
            this.selectedToolIds.add(id);
          }
          this.emit("sfx", "click");
          this.renderHudTop();
          this.renderBrief();
        });
      });
      this.briefShell.querySelector("#btn-ratify")?.addEventListener("click", () => {
        this.ratifyCurrentBrief();
      });
    }
    ratifyCurrentBrief() {
      const brief = POLICY_BRIEFS[this.briefIndex];
      if (!brief || !this.selectedClauseId) return;
      const clause = brief.clauses.find((c) => c.id === this.selectedClauseId);
      if (!clause) return;
      const deltas = this.getCurrentPreviewDeltas();
      const nextMeters = {
        innovation: Math.max(0, Math.min(100, this.meters.innovation + deltas.innovation)),
        rights: Math.max(0, Math.min(100, this.meters.rights + deltas.rights)),
        equity: Math.max(0, Math.min(100, this.meters.equity + deltas.equity)),
        safety: Math.max(0, Math.min(100, this.meters.safety + deltas.safety))
      };
      this.meters = nextMeters;
      let healthyCount = 0;
      for (const k of METER_KEYS) {
        if (this.meters[k] >= HEALTHY_MIN && this.meters[k] <= HEALTHY_MAX) {
          healthyCount++;
        }
      }
      const briefScore = healthyCount * 45 + this.selectedToolIds.size * 20;
      this.score += briefScore;
      if (healthyCount === 4) {
        this.publicTrust = Math.min(100, this.publicTrust + 5);
      } else {
        this.publicTrust = Math.max(15, this.publicTrust - (4 - healthyCount) * 6);
      }
      const chosenTools = brief.civicTool.options.filter((o) => this.selectedToolIds.has(o.id)).map((o) => o.label);
      this.decisions.push({
        briefNumber: brief.number,
        briefTitle: brief.title,
        clauseTitle: clause.title,
        toolChoices: chosenTools,
        metersAfter: { ...this.meters }
      });
      this.emit("metersChanged", { ...this.meters });
      this.emit("sfx", "gavel");
      this.emit("gavelPulse", healthyCount === 4 ? 3462041 : 16498468);
      this.showToast(`Brief ${brief.number} Ratified: ${clause.title}`);
      this.briefIndex += 1;
      this.selectedClauseId = null;
      this.hoveredClauseId = null;
      this.selectedToolIds.clear();
      if (this.briefIndex < POLICY_BRIEFS.length) {
        this.emit("saveCheckpoint", this.getSnapshotForSave());
      }
      const worstOut = this.findOutOfZoneMeter();
      if (worstOut) {
        this.triggerEmergencyDebate(worstOut);
        return;
      }
      if (this.briefIndex === 3 && !this.midtermDone) {
        this.midtermDone = true;
        this.triggerEmergencyDebate("midterm");
        return;
      }
      if (this.briefIndex >= POLICY_BRIEFS.length) {
        this.finishTerm();
        return;
      }
      this.queueBriefWizardIfNeeded();
      this.renderAll();
    }
    findOutOfZoneMeter() {
      let worstKey = null;
      let worstDist = 0;
      for (const k of METER_KEYS) {
        const v = this.meters[k];
        if (v < HEALTHY_MIN) {
          const d = HEALTHY_MIN - v;
          if (d > worstDist) {
            worstDist = d;
            worstKey = k;
          }
        } else if (v > HEALTHY_MAX) {
          const d = v - HEALTHY_MAX;
          if (d > worstDist) {
            worstDist = d;
            worstKey = k;
          }
        }
      }
      return worstKey;
    }
    renderDebate() {
      const show = this.screen === "debate" && !!this.activeDebate && !this.activeWizard && !this.glossaryOpen;
      this.debateOverlay.classList.toggle("visible", show);
      if (!show || !this.activeDebate) return;
      const round = this.activeDebate.rounds[this.debateRoundIndex];
      if (!round) return;
      const wheelBtnsHtml = round.options.map(
        (opt, idx) => `
          <button type="button" class="wheel-btn" data-wheel="${idx}" ${this.debateLocked ? "disabled" : ""}>
            <span class="wheel-btn-tag">[${idx + 1}] ${escapeHtml(opt.stance)}</span>
            <span class="wheel-btn-text">${escapeHtml(opt.text)}</span>
          </button>
        `
      ).join("");
      this.debateOverlay.innerHTML = `
      <div class="debate-card">
        <div class="debate-header">
          <span class="debate-badge">\u{1F6A8} ${escapeHtml(this.activeDebate.title)}</span>
          <span class="trust-pill">Round ${this.debateRoundIndex + 1} / ${this.activeDebate.rounds.length} \u2022 Public Trust: ${this.publicTrust}%</span>
        </div>
        <div style="font-size:13px; color: var(--text-muted);">${escapeHtml(this.activeDebate.reason)}</div>
        <div class="citizen-box">
          <div class="citizen-speaker">${escapeHtml(round.speaker)} \u2014 ${escapeHtml(round.role)}</div>
          <div class="citizen-quote">${linkGlossaryTerms(round.concern)}</div>
        </div>
        <div class="wheel-layout">
          ${wheelBtnsHtml.split("</button>").slice(0, 2).join("</button>") + "</button>"}
          <div class="wheel-timer-center">
            <svg class="wheel-timer-svg" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="8"></circle>
              <circle id="wheel-timer-arc" cx="50" cy="50" r="42" fill="none" stroke="#e6c16c" stroke-width="8" stroke-linecap="round" stroke-dasharray="263.89" stroke-dashoffset="0"></circle>
            </svg>
            <div class="wheel-timer-text">
              <span id="wheel-timer-num">${Math.ceil(this.debateTimeLeft)}</span>
              <span class="wheel-timer-sub">SEC</span>
            </div>
          </div>
          ${wheelBtnsHtml.split("</button>").slice(2, 4).join("</button>") + "</button>"}
        </div>
        <div class="debate-feedback">${escapeHtml(this.debateFeedback)}</div>
      </div>
    `;
      this.updateDebateTimerDOM();
      this.debateOverlay.querySelectorAll("[data-wheel]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = parseInt(btn.dataset.wheel, 10);
          this.chooseDebateOption(idx);
        });
      });
    }
    updateDebateTimerDOM() {
      const arc = this.debateOverlay.querySelector("#wheel-timer-arc");
      const num = this.debateOverlay.querySelector("#wheel-timer-num");
      const ratio = Math.max(0, Math.min(1, this.debateTimeLeft / DEBATE_ROUND_SECONDS));
      const circumference = 263.89;
      if (arc) {
        arc.setAttribute("stroke-dashoffset", String(circumference * (1 - ratio)));
        arc.setAttribute("stroke", this.debateTimeLeft <= 5 ? "#f87171" : "#e6c16c");
      }
      if (num) {
        num.textContent = String(Math.ceil(this.debateTimeLeft));
      }
    }
    chooseDebateOption(index) {
      if (!this.activeDebate || this.debateLocked) return;
      const round = this.activeDebate.rounds[this.debateRoundIndex];
      const opt = round?.options[index];
      if (!opt) return;
      this.debateLocked = true;
      this.publicTrust = Math.max(5, Math.min(100, this.publicTrust + opt.trustDelta));
      this.score = Math.max(0, this.score + (opt.trustDelta > 0 ? opt.trustDelta * 5 : 0));
      for (const k of METER_KEYS) {
        const d = opt.meterDeltas[k] ?? 0;
        if (d !== 0) {
          if (this.meters[k] > HEALTHY_MAX && d > 0) {
            this.meters[k] = Math.max(55, this.meters[k] - Math.round(d * 0.65));
          } else {
            this.meters[k] = Math.max(0, Math.min(100, this.meters[k] + d));
          }
        }
      }
      this.debateFeedback = opt.feedback;
      this.emit("metersChanged", { ...this.meters });
      this.emit("sfx", opt.trustDelta >= 0 ? "meter_up" : "meter_down");
      this.emit("gavelPulse", opt.trustDelta >= 0 ? 3462041 : 16281969);
      this.renderHudTop();
      this.renderDebate();
      window.setTimeout(() => this.advanceDebateRound(), 1150);
    }
    handleDebateTimeout() {
      if (this.debateLocked) return;
      this.debateLocked = true;
      this.publicTrust = Math.max(5, this.publicTrust - 10);
      this.debateFeedback = "Time expired! The audience grew restless waiting for an answer (-10% Trust).";
      this.emit("sfx", "meter_down");
      this.renderHudTop();
      this.renderDebate();
      window.setTimeout(() => this.advanceDebateRound(), 1150);
    }
    advanceDebateRound() {
      if (!this.activeDebate) return;
      this.debateRoundIndex += 1;
      if (this.debateRoundIndex < this.activeDebate.rounds.length) {
        this.debateTimeLeft = DEBATE_ROUND_SECONDS;
        this.lastTickWhole = DEBATE_ROUND_SECONDS;
        this.debateLocked = false;
        this.debateFeedback = "";
        this.renderDebate();
        return;
      }
      this.activeDebate = null;
      this.emit("alertModeChanged", false);
      this.emit("bgmMode", "council");
      this.emit("sfx", "ratify");
      this.showToast("Town Hall Concluded \u2014 Council Reconvened!");
      if (this.briefIndex >= POLICY_BRIEFS.length) {
        this.finishTerm();
        return;
      }
      this.screen = "playing";
      this.emit("saveCheckpoint", this.getSnapshotForSave());
      this.queueBriefWizardIfNeeded();
      this.renderAll();
    }
    finishTerm() {
      this.screen = "gameover";
      this.emit("alertModeChanged", false);
      this.emit("bgmMode", "council");
      this.emit("sfx", "ratify");
      this.emit("gavelPulse", 15122796);
      this.emit("clearSave");
      this.savedRun = null;
      const healthyCount = METER_KEYS.filter(
        (k) => this.meters[k] >= HEALTHY_MIN && this.meters[k] <= HEALTHY_MAX
      ).length;
      const finalScore = this.score + this.publicTrust * 4 + healthyCount * 75;
      this.score = finalScore;
      const rating = this.computeRating(healthyCount, this.publicTrust);
      const nextLifetime = {
        bestScore: Math.max(this.lifetime.bestScore, finalScore),
        bestRating: finalScore >= this.lifetime.bestScore ? rating.title : this.lifetime.bestRating,
        completedTerms: this.lifetime.completedTerms + 1
      };
      this.lifetime = nextLifetime;
      this.emit("recordLifetime", nextLifetime);
      this.renderAll();
    }
    computeRating(healthyCount, trust) {
      if (healthyCount === 4 && trust >= 80) {
        return {
          title: "Luminary Civic Architect",
          summary: "All four ethical pillars finished inside the Healthy Zone with soaring Public Trust!"
        };
      }
      if (healthyCount >= 3 && trust >= 60) {
        return {
          title: "Balanced Tech Steward",
          summary: "You navigated tough real-world trade-offs with thoughtful guardrails and steady public confidence."
        };
      }
      if (healthyCount >= 2) {
        return {
          title: "Pragmatic Policy Reformer",
          summary: "You passed practical rules under pressure, though a few ethical pillars still need future tuning."
        };
      }
      return {
        title: "Turbulent Trailblazer",
        summary: "Your council pushed bold decisions\u2014replay to discover how Civic Tools and balanced clauses keep all 4 meters healthy!"
      };
    }
    openGlossary(term) {
      this.glossaryOpen = true;
      this.focusedGlossaryTerm = term;
      this.emit("sfx", "chime");
      this.renderModal();
    }
    closeGlossary() {
      this.glossaryOpen = false;
      this.focusedGlossaryTerm = null;
      this.emit("sfx", "click");
      this.renderModal();
    }
    renderModal() {
      if (this.glossaryOpen) {
        this.modalBackdrop.classList.add("visible");
        const focused = this.focusedGlossaryTerm ? findGlossaryEntry(this.focusedGlossaryTerm) : null;
        const entries = focused ? [focused] : GLOSSARY_ENTRIES;
        this.modalBackdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-eyebrow">Plain-Language Civic Glossary</div>
          <h2 class="modal-title">${focused ? escapeHtml(focused.plainTitle) : "Key Terms in Plain Language"}</h2>
          <div class="glossary-list">
            ${entries.map(
          (e) => `
              <div class="glossary-item">
                <div class="glossary-term">${escapeHtml(e.plainTitle)}</div>
                <div class="glossary-def">${escapeHtml(e.definition)}</div>
                <div class="glossary-def" style="margin-top:4px; color:#e6c16c;"><strong>Example:</strong> ${escapeHtml(e.example)}</div>
              </div>
            `
        ).join("")}
          </div>
          <div class="modal-actions">
            ${focused ? '<button type="button" class="btn-secondary" id="btn-all-terms">View All Terms</button>' : ""}
            <button type="button" class="btn-primary" id="btn-close-glossary">Got It</button>
          </div>
        </div>
      `;
        this.modalBackdrop.querySelector("#btn-all-terms")?.addEventListener("click", () => {
          this.focusedGlossaryTerm = null;
          this.renderModal();
        });
        this.modalBackdrop.querySelector("#btn-close-glossary")?.addEventListener("click", () => {
          this.closeGlossary();
        });
        return;
      }
      if (this.screen === "tutorial") {
        this.modalBackdrop.classList.add("visible");
        const step = TUTORIAL_STEPS[this.tutorialStep];
        const isLast = this.tutorialStep >= TUTORIAL_STEPS.length - 1;
        this.modalBackdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-eyebrow">${escapeHtml(step.eyebrow)}</div>
          <h2 class="modal-title">${escapeHtml(step.title)}</h2>
          <div class="modal-body">${escapeHtml(step.body)}</div>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" id="btn-skip-tut">Skip Tutorial</button>
            <button type="button" class="btn-primary" id="btn-next-tut">${isLast ? "Begin Brief 1" : "Next \u2192"}</button>
          </div>
        </div>
      `;
        this.modalBackdrop.querySelector("#btn-skip-tut")?.addEventListener("click", () => {
          this.emit("sfx", "click");
          this.tutorialCompleted = true;
          this.screen = "playing";
          this.queueBriefWizardIfNeeded();
          this.renderAll();
        });
        this.modalBackdrop.querySelector("#btn-next-tut")?.addEventListener("click", () => {
          this.emit("sfx", "click");
          if (isLast) {
            this.tutorialCompleted = true;
            this.screen = "playing";
            this.queueBriefWizardIfNeeded();
            this.renderAll();
          } else {
            this.tutorialStep += 1;
            this.renderModal();
          }
        });
        return;
      }
      if (this.activeWizard) {
        this.modalBackdrop.classList.add("visible");
        this.modalBackdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-eyebrow">${escapeHtml(this.activeWizard.eyebrow)}</div>
          <h2 class="modal-title">${escapeHtml(this.activeWizard.title)}</h2>
          <div class="modal-body">${linkGlossaryTerms(this.activeWizard.body)}</div>
          <div class="modal-actions">
            <button type="button" class="btn-primary" id="btn-dismiss-wizard">Continue</button>
          </div>
        </div>
      `;
        this.modalBackdrop.querySelector("#btn-dismiss-wizard")?.addEventListener("click", () => {
          this.emit("sfx", "click");
          this.activeWizard = this.wizardQueue.shift() ?? null;
          this.renderAll();
        });
        return;
      }
      if (this.screen === "gameover") {
        this.modalBackdrop.classList.add("visible");
        const healthyCount = METER_KEYS.filter(
          (k) => this.meters[k] >= HEALTHY_MIN && this.meters[k] <= HEALTHY_MAX
        ).length;
        const rating = this.computeRating(healthyCount, this.publicTrust);
        const metersHtml = METER_KEYS.map((k) => {
          const val = Math.round(this.meters[k]);
          const ok = val >= HEALTHY_MIN && val <= HEALTHY_MAX;
          return `
          <div class="summary-meter" style="border: 1px solid ${ok ? "rgba(52,211,153,0.45)" : "rgba(248,113,113,0.55)"};">
            <span style="color:${METER_META[k].color};">${escapeHtml(METER_META[k].label)}</span>
            <span>${val}% ${ok ? "\u2713" : "\u26A0\uFE0F"}</span>
          </div>
        `;
        }).join("");
        const logHtml = this.decisions.map(
          (d) => `
          <div class="summary-log-item">
            <strong>Brief ${d.briefNumber}:</strong> ${escapeHtml(d.clauseTitle)}
            ${d.toolChoices.length ? `<br/><span style="color:var(--text-muted);">Guardrails: ${escapeHtml(d.toolChoices.join(" \u2022 "))}</span>` : ""}
          </div>
        `
        ).join("");
        this.modalBackdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-eyebrow">End-of-Term Council Summary</div>
          <h2 class="modal-title">\u{1F3C6} ${escapeHtml(rating.title)}</h2>
          <div class="modal-body">${escapeHtml(rating.summary)}</div>
          <div class="hud-meta-row" style="justify-content:flex-start;">
            <span class="hud-pill" style="color:var(--gold);">Civic Score: ${this.score}</span>
            <span class="hud-pill">Public Trust: ${this.publicTrust}%</span>
            <span class="hud-pill">Healthy Pillars: ${healthyCount} / 4</span>
          </div>
          <div class="summary-meters">${metersHtml}</div>
          <div class="summary-log">${logHtml}</div>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" id="btn-summary-title">Main Menu</button>
            <button type="button" class="btn-primary" id="btn-new-term">Start New Term</button>
          </div>
        </div>
      `;
        this.modalBackdrop.querySelector("#btn-new-term")?.addEventListener("click", () => {
          this.startNewGame(true);
        });
        this.modalBackdrop.querySelector("#btn-summary-title")?.addEventListener("click", () => {
          this.emit("sfx", "click");
          this.screen = "title";
          this.renderAll();
        });
        return;
      }
      this.modalBackdrop.classList.remove("visible");
      this.modalBackdrop.innerHTML = "";
    }
  };

  // src/main.ts
  var SAVE_KEY = "guardrails_run_v1";
  var LIFETIME_KEY = "guardrails_lifetime_v1";
  var DEFAULT_LIFETIME = {
    bestScore: 0,
    bestRating: "None Yet",
    completedTerms: 0
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const uiRoot = document.getElementById("ui-root");
    const gameRoot = document.getElementById("game-root");
    if (!uiRoot || !gameRoot) return;
    const audio = new CouncilAudio();
    const councilScene = new CouncilScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: gameRoot,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0b1322",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [councilScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
        });
      }
    });
    const ui = new CouncilUI(uiRoot);
    ui.on("metersChanged", (m) => {
      if (councilScene.scene?.isActive()) {
        councilScene.setMeters(m);
      }
    });
    ui.on("advisorSelected", (adv) => {
      if (councilScene.scene?.isActive()) {
        councilScene.setActiveAdvisor(adv);
      }
    });
    ui.on("alertModeChanged", (alert) => {
      if (councilScene.scene?.isActive()) {
        councilScene.setAlertMode(alert);
      }
    });
    ui.on("gavelPulse", (color) => {
      if (councilScene.scene?.isActive()) {
        councilScene.triggerGavelPulse(color);
      }
    });
    ui.on("unlockAudio", (mode) => {
      void audio.unlockAndStart(mode);
    });
    ui.on("bgmMode", (mode) => {
      audio.setBgmMode(mode);
    });
    ui.on("sfx", (name) => {
      audio.playSfx(name);
    });
    ui.on("toggleMute", () => {
      const muted = audio.toggleMute();
      ui.setMutedState(muted);
    });
    ui.on("saveCheckpoint", (snapshot) => {
      void saveState(SAVE_KEY, snapshot);
    });
    ui.on("clearSave", () => {
      void deleteState(SAVE_KEY);
    });
    ui.on("recordLifetime", (records) => {
      void saveState(LIFETIME_KEY, records);
    });
    const [savedRun, lifetime] = await Promise.all([
      loadState(SAVE_KEY, null),
      loadState(LIFETIME_KEY, DEFAULT_LIFETIME)
    ]);
    ui.hydratePersistence(savedRun, { ...DEFAULT_LIFETIME, ...lifetime }, audio.isMuted());
    registerAutoSave(
      () => {
        const screen = ui.getScreen();
        if (screen === "playing" || screen === "debate") {
          return { [SAVE_KEY]: ui.getSnapshotForSave() };
        }
        return void 0;
      },
      { intervalMs: 12e3 }
    );
    let lastTime = performance.now();
    function frameLoop(now) {
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      ui.tick(dt);
      requestAnimationFrame(frameLoop);
    }
    requestAnimationFrame(frameLoop);
    window.game = {
      get state() {
        return ui.getPublicState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          ui.tick(dt);
        }
      },
      pause() {
        ui.setPaused(true);
        if (councilScene.scene?.isActive()) {
          councilScene.scene.pause();
        }
      },
      resume() {
        ui.setPaused(false);
        if (councilScene.scene?.isPaused()) {
          councilScene.scene.resume();
        }
      },
      startNewGame(skipTutorial = false) {
        ui.startNewGame(skipTutorial);
      },
      triggerEmergencyDemo() {
        ui.triggerEmergencyDebate("rights");
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXE0a3NiMC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ291bmNpbFNjZW5lLnRzIiwgIi4uL3NyYy9kYXRhL2JyaWVmcy50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9kYXRhL2RlYmF0ZXMudHMiLCAiLi4vc3JjL2RhdGEvZ2xvc3NhcnkudHMiLCAiLi4vc3JjL3VpL0NvdW5jaWxVSS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHtcbiAgZGVsZXRlU3RhdGUsXG4gIGxvYWRTdGF0ZSxcbiAgcmVnaXN0ZXJBdXRvU2F2ZSxcbiAgc2F2ZVN0YXRlLFxufSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENvdW5jaWxBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ291bmNpbFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQ291bmNpbFNjZW5lJztcbmltcG9ydCB0eXBlIHsgTGlmZXRpbWVSZWNvcmRzLCBTYXZlZFJ1blN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBDb3VuY2lsVUkgfSBmcm9tICcuL3VpL0NvdW5jaWxVSSc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2d1YXJkcmFpbHNfcnVuX3YxJztcbmNvbnN0IExJRkVUSU1FX0tFWSA9ICdndWFyZHJhaWxzX2xpZmV0aW1lX3YxJztcblxuY29uc3QgREVGQVVMVF9MSUZFVElNRTogTGlmZXRpbWVSZWNvcmRzID0ge1xuICBiZXN0U2NvcmU6IDAsXG4gIGJlc3RSYXRpbmc6ICdOb25lIFlldCcsXG4gIGNvbXBsZXRlZFRlcm1zOiAwLFxufTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBFbnN1cmUgb2ZmbGluZSBPRkwgZm9udHMgYXJlIHJlYWR5IGJlZm9yZSBQaGFzZXIgcmVuZGVycyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGdyYWNlZnVsbHkgaWYgZm9udCBBUEkgaXMgdW5hdmFpbGFibGVcbiAgICB9XG4gIH1cblxuICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpO1xuICBjb25zdCBnYW1lUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLXJvb3QnKTtcbiAgaWYgKCF1aVJvb3QgfHwgIWdhbWVSb290KSByZXR1cm47XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgQ291bmNpbEF1ZGlvKCk7XG4gIGNvbnN0IGNvdW5jaWxTY2VuZSA9IG5ldyBDb3VuY2lsU2NlbmUoKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6IGdhbWVSb290LFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGIxMzIyJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbY291bmNpbFNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBzYWZlbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgY29uc3QgdWkgPSBuZXcgQ291bmNpbFVJKHVpUm9vdCk7XG5cbiAgLy8gV2lyZSBVSSA8LT4gUGhhc2VyIFNjZW5lIDwtPiBBdWRpbyA8LT4gU3RvcmFnZVxuICB1aS5vbignbWV0ZXJzQ2hhbmdlZCcsIChtKSA9PiB7XG4gICAgaWYgKGNvdW5jaWxTY2VuZS5zY2VuZT8uaXNBY3RpdmUoKSkge1xuICAgICAgY291bmNpbFNjZW5lLnNldE1ldGVycyhtKTtcbiAgICB9XG4gIH0pO1xuICB1aS5vbignYWR2aXNvclNlbGVjdGVkJywgKGFkdikgPT4ge1xuICAgIGlmIChjb3VuY2lsU2NlbmUuc2NlbmU/LmlzQWN0aXZlKCkpIHtcbiAgICAgIGNvdW5jaWxTY2VuZS5zZXRBY3RpdmVBZHZpc29yKGFkdik7XG4gICAgfVxuICB9KTtcbiAgdWkub24oJ2FsZXJ0TW9kZUNoYW5nZWQnLCAoYWxlcnQpID0+IHtcbiAgICBpZiAoY291bmNpbFNjZW5lLnNjZW5lPy5pc0FjdGl2ZSgpKSB7XG4gICAgICBjb3VuY2lsU2NlbmUuc2V0QWxlcnRNb2RlKGFsZXJ0KTtcbiAgICB9XG4gIH0pO1xuICB1aS5vbignZ2F2ZWxQdWxzZScsIChjb2xvcikgPT4ge1xuICAgIGlmIChjb3VuY2lsU2NlbmUuc2NlbmU/LmlzQWN0aXZlKCkpIHtcbiAgICAgIGNvdW5jaWxTY2VuZS50cmlnZ2VyR2F2ZWxQdWxzZShjb2xvcik7XG4gICAgfVxuICB9KTtcbiAgdWkub24oJ3VubG9ja0F1ZGlvJywgKG1vZGUpID0+IHtcbiAgICB2b2lkIGF1ZGlvLnVubG9ja0FuZFN0YXJ0KG1vZGUpO1xuICB9KTtcbiAgdWkub24oJ2JnbU1vZGUnLCAobW9kZSkgPT4ge1xuICAgIGF1ZGlvLnNldEJnbU1vZGUobW9kZSk7XG4gIH0pO1xuICB1aS5vbignc2Z4JywgKG5hbWUpID0+IHtcbiAgICBhdWRpby5wbGF5U2Z4KG5hbWUpO1xuICB9KTtcbiAgdWkub24oJ3RvZ2dsZU11dGUnLCAoKSA9PiB7XG4gICAgY29uc3QgbXV0ZWQgPSBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdWkuc2V0TXV0ZWRTdGF0ZShtdXRlZCk7XG4gIH0pO1xuICB1aS5vbignc2F2ZUNoZWNrcG9pbnQnLCAoc25hcHNob3QpID0+IHtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgc25hcHNob3QpO1xuICB9KTtcbiAgdWkub24oJ2NsZWFyU2F2ZScsICgpID0+IHtcbiAgICB2b2lkIGRlbGV0ZVN0YXRlKFNBVkVfS0VZKTtcbiAgfSk7XG4gIHVpLm9uKCdyZWNvcmRMaWZldGltZScsIChyZWNvcmRzKSA9PiB7XG4gICAgdm9pZCBzYXZlU3RhdGUoTElGRVRJTUVfS0VZLCByZWNvcmRzKTtcbiAgfSk7XG5cbiAgLy8gSHlkcmF0ZSBwZXJzaXN0ZW50IHN0YXRlIGZyb20gQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybVxuICBjb25zdCBbc2F2ZWRSdW4sIGxpZmV0aW1lXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICBsb2FkU3RhdGU8U2F2ZWRSdW5TdGF0ZSB8IG51bGw+KFNBVkVfS0VZLCBudWxsKSxcbiAgICBsb2FkU3RhdGU8TGlmZXRpbWVSZWNvcmRzPihMSUZFVElNRV9LRVksIERFRkFVTFRfTElGRVRJTUUpLFxuICBdKTtcbiAgdWkuaHlkcmF0ZVBlcnNpc3RlbmNlKHNhdmVkUnVuLCB7IC4uLkRFRkFVTFRfTElGRVRJTUUsIC4uLmxpZmV0aW1lIH0sIGF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAoKSA9PiB7XG4gICAgICBjb25zdCBzY3JlZW4gPSB1aS5nZXRTY3JlZW4oKTtcbiAgICAgIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJyB8fCBzY3JlZW4gPT09ICdkZWJhdGUnKSB7XG4gICAgICAgIHJldHVybiB7IFtTQVZFX0tFWV06IHVpLmdldFNuYXBzaG90Rm9yU2F2ZSgpIH07XG4gICAgICB9XG4gICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgIH0sXG4gICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9LFxuICApO1xuXG4gIC8vIFJlYWwtdGltZSB0aWNrZXIgZm9yIGRlYmF0ZSByZXNwb25zZSB3aGVlbFxuICBsZXQgbGFzdFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgZnVuY3Rpb24gZnJhbWVMb29wKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIChub3cgLSBsYXN0VGltZSkgLyAxMDAwKSk7XG4gICAgbGFzdFRpbWUgPSBub3c7XG4gICAgdWkudGljayhkdCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGZyYW1lTG9vcCk7XG4gIH1cbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGZyYW1lTG9vcCk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBhdXRvbWF0ZWQgcGxheXRlc3RzXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiB1aS5nZXRQdWJsaWNTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHVpLnRpY2soZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICB1aS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgICBpZiAoY291bmNpbFNjZW5lLnNjZW5lPy5pc0FjdGl2ZSgpKSB7XG4gICAgICAgIGNvdW5jaWxTY2VuZS5zY2VuZS5wYXVzZSgpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgdWkuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICAgIGlmIChjb3VuY2lsU2NlbmUuc2NlbmU/LmlzUGF1c2VkKCkpIHtcbiAgICAgICAgY291bmNpbFNjZW5lLnNjZW5lLnJlc3VtZSgpO1xuICAgICAgfVxuICAgIH0sXG4gICAgc3RhcnROZXdHYW1lKHNraXBUdXRvcmlhbCA9IGZhbHNlKSB7XG4gICAgICB1aS5zdGFydE5ld0dhbWUoc2tpcFR1dG9yaWFsKTtcbiAgICB9LFxuICAgIHRyaWdnZXJFbWVyZ2VuY3lEZW1vKCkge1xuICAgICAgdWkudHJpZ2dlckVtZXJnZW5jeURlYmF0ZSgncmlnaHRzJyk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBDb3VuY2lsQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjdXJyZW50QmdtOiAnY291bmNpbCcgfCAnZGViYXRlJyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHVubG9ja2VkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdndWFyZHJhaWxzX29mX3RvbW9ycm93X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgdW5sb2NrQW5kU3RhcnQobW9kZTogJ2NvdW5jaWwnIHwgJ2RlYmF0ZScgPSAnY291bmNpbCcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgICBiZ21fY291bmNpbDogJ2Fzc2V0cy9hdWRpby9iZ21fY291bmNpbC5tcDMnLFxuICAgICAgICBiZ21fZGViYXRlOiAnYXNzZXRzL2F1ZGlvL2JnbV9kZWJhdGUubXAzJyxcbiAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICAgIG1ldGVyX3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9tZXRlcl91cC53YXYnLFxuICAgICAgICBtZXRlcl9kb3duOiAnYXNzZXRzL2F1ZGlvL3NmeF9tZXRlcl9kb3duLndhdicsXG4gICAgICAgIGdhdmVsOiAnYXNzZXRzL2F1ZGlvL3NmeF9nYXZlbC53YXYnLFxuICAgICAgICBhbGVydDogJ2Fzc2V0cy9hdWRpby9zZnhfYWxlcnQud2F2JyxcbiAgICAgICAgY2hpbWU6ICdhc3NldHMvYXVkaW8vc2Z4X2NoaW1lLndhdicsXG4gICAgICAgIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgICAgICAgcmF0aWZ5OiAnYXNzZXRzL2F1ZGlvL3NmeF9yYXRpZnkud2F2JyxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLnNldEJnbU1vZGUobW9kZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0QmdtTW9kZShtb2RlOiAnY291bmNpbCcgfCAnZGViYXRlJyk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLmN1cnJlbnRCZ20gPT09IG1vZGUpIHJldHVybjtcbiAgICB0aGlzLmN1cnJlbnRCZ20gPSBtb2RlO1xuICAgIGNvbnN0IGtleSA9IG1vZGUgPT09ICdkZWJhdGUnID8gJ2JnbV9kZWJhdGUnIDogJ2JnbV9jb3VuY2lsJztcbiAgICB0aGlzLm1hbmFnZXIucGxheUJnbShrZXksIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA2NTAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChcbiAgICBuYW1lOiAnY2xpY2snIHwgJ21ldGVyX3VwJyB8ICdtZXRlcl9kb3duJyB8ICdnYXZlbCcgfCAnYWxlcnQnIHwgJ2NoaW1lJyB8ICd0aWNrJyB8ICdyYXRpZnknLFxuICAgIHZvbHVtZSA9IDEsXG4gICk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KG5hbWUsIHsgdm9sdW1lIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMudW5sb2NrZWQgPSB0cnVlO1xuICAgIGNvbnN0IG5leHQgPSAhdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgICB0aGlzLm1hbmFnZXIuc2V0TXV0ZWQobmV4dCk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEFEVklTT1JTLCBNRVRFUl9NRVRBIH0gZnJvbSAnLi4vZGF0YS9icmllZnMnO1xuaW1wb3J0IHR5cGUgeyBBZHZpc29ySWQsIE1ldGVyS2V5LCBNZXRlclN0YXRlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgQWR2aXNvck5vZGUge1xuICBpZDogQWR2aXNvcklkO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgYXZhdGFyOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGJhZGdlQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgbmFtZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBhbmdsZTogbnVtYmVyO1xuICBiYXNlWU9mZnNldDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQ291bmNpbFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBhbGVydE92ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIHRhYmxlR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc2VhbFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBhZHZpc29yTm9kZXM6IEFkdmlzb3JOb2RlW10gPSBbXTtcbiAgcHJpdmF0ZSByaXBwbGVSaW5nczogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlcjsgcmFkaXVzOiBudW1iZXI7IG1heFJhZGl1czogbnVtYmVyOyBhbHBoYTogbnVtYmVyOyBjb2xvcjogbnVtYmVyIH0+ID0gW107XG4gIHByaXZhdGUgYW1iaWVudER1c3Q6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHZ4OiBudW1iZXI7IHZ5OiBudW1iZXI7IHI6IG51bWJlcjsgYWxwaGE6IG51bWJlciB9PiA9IFtdO1xuICBwcml2YXRlIGZ4R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBtZXRlcnM6IE1ldGVyU3RhdGUgPSB7IGlubm92YXRpb246IDU1LCByaWdodHM6IDU1LCBlcXVpdHk6IDU1LCBzYWZldHk6IDU1IH07XG4gIHByaXZhdGUgZGlzcGxheU1ldGVyczogTWV0ZXJTdGF0ZSA9IHsgaW5ub3ZhdGlvbjogNTUsIHJpZ2h0czogNTUsIGVxdWl0eTogNTUsIHNhZmV0eTogNTUgfTtcbiAgcHJpdmF0ZSBhY3RpdmVBZHZpc29yOiBBZHZpc29ySWQgPSAnZXRoaWNpc3QnO1xuICBwcml2YXRlIGFsZXJ0TW9kZSA9IGZhbHNlO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ0NvdW5jaWxTY2VuZScpO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvdW5jaWxfY2hhbWJlcicsICdhc3NldHMvYmFja2dyb3VuZHMvY291bmNpbF9jaGFtYmVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY291bmNpbF9zZWFsJywgJ2Fzc2V0cy9zcHJpdGVzL2NvdW5jaWxfc2VhbC5wbmcnKTtcbiAgICBmb3IgKGNvbnN0IGFkdiBvZiBBRFZJU09SUykge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKGFkdi5zcHJpdGVLZXksIGFkdi5pbWFnZVBhdGgpO1xuICAgIH1cbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmFkdmlzb3JOb2RlcyA9IFtdO1xuICAgIHRoaXMucmlwcGxlUmluZ3MgPSBbXTtcbiAgICB0aGlzLmFtYmllbnREdXN0ID0gW107XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcblxuICAgIC8vIEZ1bGwtYmxlZWQgdG9wLWRvd24gY291bmNpbCBjaGFtYmVyXG4gICAgdGhpcy5iZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjb3VuY2lsX2NoYW1iZXInKS5zZXRPcmlnaW4oMC41KTtcblxuICAgIC8vIFN1YnRsZSBkYXJrIHZpZ25ldHRlIC8gYWxlcnQgdGludCBvdmVybGF5XG4gICAgdGhpcy5hbGVydE92ZXJsYXkgPSB0aGlzLmFkZC5yZWN0YW5nbGUoMCwgMCwgMTAwLCAxMDAsIDB4MGIxMzIyLCAwLjI4KS5zZXRPcmlnaW4oMC41KTtcblxuICAgIC8vIFRhYmxlIGhvbG9ncmFwaGljIGV0aGljYWwgYmFsYW5jZSByaW5nIGdyYXBoaWNzXG4gICAgdGhpcy50YWJsZUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIC8vIENlbnRyYWwgYnJhc3MgJiBuYXZ5IGNvdW5jaWwgc2VhbCBlbWJsZW1cbiAgICB0aGlzLnNlYWxTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY291bmNpbF9zZWFsJykuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAvLyBQYXJ0aWNsZSAvIHJpcHBsZSBsYXllclxuICAgIHRoaXMuZnhHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICAvLyA0IEFkdmlzb3IgbWVkYWxsaW9ucyBzZWF0ZWQgY2xlYW5seSBhbG9uZyB0aGUgdXBwZXItbGVmdCBhbmQgdXBwZXItcmlnaHQgYXJjcyBvZiB0aGUgdHJlYXR5IHRhYmxlXG4gICAgY29uc3QgYW5nbGVzID0gWy1NYXRoLlBJICogMC45MCwgLU1hdGguUEkgKiAwLjY4LCAtTWF0aC5QSSAqIDAuMzIsIC1NYXRoLlBJICogMC4xMF07XG4gICAgQURWSVNPUlMuZm9yRWFjaCgoYWR2LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICAgIGNvbnN0IHJpbmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgICAgY29uc3QgYXZhdGFyID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgYWR2LnNwcml0ZUtleSkuc2V0T3JpZ2luKDAuNSk7XG4gICAgICBjb25zdCBiYWRnZUJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIGNvbnN0IHNob3J0TmFtZSA9IGFkdi5uYW1lLnJlcGxhY2UoL15EclxcLlxccysvLCAnJykuc3BsaXQoJyAnKVswXTtcbiAgICAgIGNvbnN0IG5hbWVUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMzgsIHNob3J0TmFtZSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2YzZjZmYycsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29udGFpbmVyLmFkZChbcmluZywgYXZhdGFyLCBiYWRnZUJnLCBuYW1lVGV4dF0pO1xuICAgICAgdGhpcy5hZHZpc29yTm9kZXMucHVzaCh7XG4gICAgICAgIGlkOiBhZHYuaWQsXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgcmluZyxcbiAgICAgICAgYXZhdGFyLFxuICAgICAgICBiYWRnZUJnLFxuICAgICAgICBuYW1lVGV4dCxcbiAgICAgICAgYW5nbGU6IGFuZ2xlc1tpZHhdLFxuICAgICAgICBiYXNlWU9mZnNldDogaWR4ICogMS4zLFxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBTZWVkIGdlbnRsZSBmbG9hdGluZyBkdXN0IG1vdGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICB0aGlzLmFtYmllbnREdXN0LnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogdGhpcy5zY2FsZS53aWR0aCxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIHRoaXMuc2NhbGUuaGVpZ2h0LFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTAsXG4gICAgICAgIHZ5OiAtNCAtIE1hdGgucmFuZG9tKCkgKiA4LFxuICAgICAgICByOiAxLjIgKyBNYXRoLnJhbmRvbSgpICogMS44LFxuICAgICAgICBhbHBoYTogMC4xNCArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5sYXlvdXRTY2VuZSgpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKCkgPT4gdGhpcy5sYXlvdXRTY2VuZSgpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0TWV0ZXJzKG5leHQ6IE1ldGVyU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLm1ldGVycyA9IHsgLi4ubmV4dCB9O1xuICB9XG5cbiAgcHVibGljIHNldEFjdGl2ZUFkdmlzb3IoaWQ6IEFkdmlzb3JJZCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlQWR2aXNvciA9IGlkO1xuICB9XG5cbiAgcHVibGljIHNldEFsZXJ0TW9kZShhY3RpdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmFsZXJ0TW9kZSA9IGFjdGl2ZTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyR2F2ZWxQdWxzZShjb2xvciA9IDB4ZTZjMTZjKTogdm9pZCB7XG4gICAgY29uc3QgeyBjeCwgY3ksIHRhYmxlUmFkaXVzIH0gPSB0aGlzLmdldFRhYmxlR2VvbWV0cnkoKTtcbiAgICB0aGlzLnJpcHBsZVJpbmdzLnB1c2goe1xuICAgICAgeDogY3gsXG4gICAgICB5OiBjeSxcbiAgICAgIHJhZGl1czogdGFibGVSYWRpdXMgKiAwLjI0LFxuICAgICAgbWF4UmFkaXVzOiB0YWJsZVJhZGl1cyAqIDEuNDUsXG4gICAgICBhbHBoYTogMC45LFxuICAgICAgY29sb3IsXG4gICAgfSk7XG4gICAgaWYgKHRoaXMuc2VhbFNwcml0ZSkge1xuICAgICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuc2VhbFNwcml0ZSk7XG4gICAgICBjb25zdCBiYXNlU2NhbGUgPSB0aGlzLnNlYWxTcHJpdGUuZ2V0RGF0YSgnYmFzZVNjYWxlJykgfHwgMC40MjtcbiAgICAgIHRoaXMuc2VhbFNwcml0ZS5zZXRTY2FsZShiYXNlU2NhbGUgKiAxLjE2KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHRoaXMuc2VhbFNwcml0ZSxcbiAgICAgICAgc2NhbGU6IGJhc2VTY2FsZSxcbiAgICAgICAgZHVyYXRpb246IDMyMCxcbiAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldFRhYmxlR2VvbWV0cnkoKTogeyBjeDogbnVtYmVyOyBjeTogbnVtYmVyOyB0YWJsZVJhZGl1czogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBpc1Nob3J0ID0gaCA8IDUyMDtcbiAgICBjb25zdCBjeCA9IHcgKiAwLjU7XG4gICAgY29uc3QgY3kgPSBpc1Nob3J0ID8gaCAqIDAuNDAgOiBoICogMC4zNjtcbiAgICBjb25zdCB0YWJsZVJhZGl1cyA9IE1hdGgubWF4KDcwLCBNYXRoLm1pbih3ICogMC4yMCwgaCAqIDAuMTksIDE2NSkpO1xuICAgIHJldHVybiB7IGN4LCBjeSwgdGFibGVSYWRpdXMgfTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnIHx8ICF0aGlzLnNjYWxlKSByZXR1cm47XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gQ292ZXIgc2NhbGluZyBmb3IgY291bmNpbF9jaGFtYmVyLnBuZyAoMjA0OHgxMDI0KSBcdTIwMTQgYWx3YXlzIGZpbGwgZnVsbCB2aWV3cG9ydCBlZGdlLXRvLWVkZ2VcbiAgICBjb25zdCBzY2FsZVggPSB3IC8gdGhpcy5iZy53aWR0aDtcbiAgICBjb25zdCBzY2FsZVkgPSBoIC8gdGhpcy5iZy5oZWlnaHQ7XG4gICAgY29uc3QgY292ZXJTY2FsZSA9IE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKSAqIDEuMDY7XG4gICAgY29uc3QgeyBjeCwgY3ksIHRhYmxlUmFkaXVzIH0gPSB0aGlzLmdldFRhYmxlR2VvbWV0cnkoKTtcblxuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgdGhpcy5iZy5zZXRTY2FsZShjb3ZlclNjYWxlKTtcblxuICAgIHRoaXMuYWxlcnRPdmVybGF5LnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpO1xuICAgIHRoaXMuYWxlcnRPdmVybGF5LnNldFNpemUodywgaCk7XG5cbiAgICBjb25zdCBzZWFsU2NhbGUgPSBNYXRoLm1heCgwLjI0LCBNYXRoLm1pbigwLjQ2LCAodGFibGVSYWRpdXMgKiAwLjg0KSAvIDI1NikpO1xuICAgIHRoaXMuc2VhbFNwcml0ZS5zZXRQb3NpdGlvbihjeCwgY3kpO1xuICAgIHRoaXMuc2VhbFNwcml0ZS5zZXRTY2FsZShzZWFsU2NhbGUpO1xuICAgIHRoaXMuc2VhbFNwcml0ZS5zZXREYXRhKCdiYXNlU2NhbGUnLCBzZWFsU2NhbGUpO1xuXG4gICAgY29uc3QgYXZhdGFyU2NhbGUgPSBNYXRoLm1heCgwLjE4LCBNYXRoLm1pbigwLjI4LCAodGFibGVSYWRpdXMgKiAwLjQ0KSAvIDI1NikpO1xuICAgIGNvbnN0IHNlYXRSYWRpdXMgPSB0YWJsZVJhZGl1cyAqIDEuMjQ7XG5cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5hZHZpc29yTm9kZXMpIHtcbiAgICAgIGNvbnN0IGF4ID0gY3ggKyBNYXRoLmNvcyhub2RlLmFuZ2xlKSAqIHNlYXRSYWRpdXMgKiAxLjM1O1xuICAgICAgY29uc3QgYXkgPSBjeSArIE1hdGguc2luKG5vZGUuYW5nbGUpICogc2VhdFJhZGl1cyAqIDAuODI7XG4gICAgICBub2RlLmNvbnRhaW5lci5zZXRQb3NpdGlvbihheCwgYXkpO1xuICAgICAgbm9kZS5hdmF0YXIuc2V0U2NhbGUoYXZhdGFyU2NhbGUpO1xuICAgICAgY29uc3QgciA9IDEyOCAqIGF2YXRhclNjYWxlO1xuICAgICAgbm9kZS5uYW1lVGV4dC5zZXRQb3NpdGlvbigwLCByICsgMTMpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuXG4gICAgLy8gU21vb3RobHkgaW50ZXJwb2xhdGUgZGlzcGxheWVkIG1ldGVyc1xuICAgIGNvbnN0IGtleXM6IE1ldGVyS2V5W10gPSBbJ2lubm92YXRpb24nLCAncmlnaHRzJywgJ2VxdWl0eScsICdzYWZldHknXTtcbiAgICBmb3IgKGNvbnN0IGsgb2Yga2V5cykge1xuICAgICAgdGhpcy5kaXNwbGF5TWV0ZXJzW2tdICs9ICh0aGlzLm1ldGVyc1trXSAtIHRoaXMuZGlzcGxheU1ldGVyc1trXSkgKiBNYXRoLm1pbigxLCBkdCAqIDYpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBhbGVydCB0aW50XG4gICAgaWYgKHRoaXMuYWxlcnRNb2RlKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuMzQgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA0LjUpICogMC4wODtcbiAgICAgIHRoaXMuYWxlcnRPdmVybGF5LnNldEZpbGxTdHlsZSgweDJhMGMxNCwgcHVsc2UpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFsZXJ0T3ZlcmxheS5zZXRGaWxsU3R5bGUoMHgwYjEzMjIsIDAuMjgpO1xuICAgIH1cblxuICAgIC8vIEdlbnRsZSBzZWFsIHJvdGF0aW9uXG4gICAgaWYgKHRoaXMuc2VhbFNwcml0ZSkge1xuICAgICAgdGhpcy5zZWFsU3ByaXRlLnJvdGF0aW9uID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC4zNSkgKiAwLjA0O1xuICAgIH1cblxuICAgIHRoaXMuZHJhd1RhYmxlUmluZ3MoKTtcbiAgICB0aGlzLmRyYXdBZHZpc29ycygpO1xuICAgIHRoaXMuZHJhd0VmZmVjdHMoZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VGFibGVSaW5ncygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy50YWJsZUdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHsgY3gsIGN5LCB0YWJsZVJhZGl1cyB9ID0gdGhpcy5nZXRUYWJsZUdlb21ldHJ5KCk7XG5cbiAgICAvLyBPdXRlciBzdWJ0bGUgZ29sZCBoYWxvXG4gICAgY29uc3QgaGFsb0NvbG9yID0gdGhpcy5hbGVydE1vZGUgPyAweGY4NzE3MSA6IDB4ZTZjMTZjO1xuICAgIGNvbnN0IGhhbG9BbHBoYSA9IHRoaXMuYWxlcnRNb2RlXG4gICAgICA/IDAuMjQgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA1KSAqIDAuMVxuICAgICAgOiAwLjE2ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS41KSAqIDAuMDQ7XG5cbiAgICBnLmxpbmVTdHlsZSgyLCBoYWxvQ29sb3IsIGhhbG9BbHBoYSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCB0YWJsZVJhZGl1cyAqIDAuOTIpO1xuXG4gICAgLy8gNCBTeW5jaHJvbml6ZWQgRXRoaWNhbCBCYWxhbmNlIEFyY3MgYXJvdW5kIHRoZSBjZW50cmFsIGNvdW5jaWwgc2VhbFxuICAgIGNvbnN0IGFyY1JhZGl1cyA9IHRhYmxlUmFkaXVzICogMC42ODtcbiAgICBjb25zdCBhcmNUaGlja25lc3MgPSBNYXRoLm1heCg1LCB0YWJsZVJhZGl1cyAqIDAuMDU1KTtcbiAgICBjb25zdCBxdWFkcmFudFNwZWNzOiBBcnJheTx7IGtleTogTWV0ZXJLZXk7IHN0YXJ0RGVnOiBudW1iZXI7IGVuZERlZzogbnVtYmVyIH0+ID0gW1xuICAgICAgeyBrZXk6ICdpbm5vdmF0aW9uJywgc3RhcnREZWc6IC0xNzIsIGVuZERlZzogLTk4IH0sXG4gICAgICB7IGtleTogJ3JpZ2h0cycsIHN0YXJ0RGVnOiAtODIsIGVuZERlZzogLTggfSxcbiAgICAgIHsga2V5OiAnZXF1aXR5Jywgc3RhcnREZWc6IDgsIGVuZERlZzogODIgfSxcbiAgICAgIHsga2V5OiAnc2FmZXR5Jywgc3RhcnREZWc6IDk4LCBlbmREZWc6IDE3MiB9LFxuICAgIF07XG5cbiAgICBmb3IgKGNvbnN0IHNwZWMgb2YgcXVhZHJhbnRTcGVjcykge1xuICAgICAgY29uc3QgdmFsID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5kaXNwbGF5TWV0ZXJzW3NwZWMua2V5XSwgMCwgMTAwKTtcbiAgICAgIGNvbnN0IGlzT3V0T2Zab25lID0gdmFsIDwgMjUgfHwgdmFsID4gODU7XG4gICAgICBjb25zdCBoZXggPSBwYXJzZUludChNRVRFUl9NRVRBW3NwZWMua2V5XS5jb2xvci5yZXBsYWNlKCcjJywgJycpLCAxNik7XG4gICAgICBjb25zdCBzdGFydFJhZCA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKHNwZWMuc3RhcnREZWcpO1xuICAgICAgY29uc3QgZnVsbEVuZFJhZCA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKHNwZWMuZW5kRGVnKTtcbiAgICAgIGNvbnN0IGZpbGxFbmRSYWQgPSBQaGFzZXIuTWF0aC5MaW5lYXIoc3RhcnRSYWQsIGZ1bGxFbmRSYWQsIHZhbCAvIDEwMCk7XG5cbiAgICAgIC8vIFRyYWNrIGJhY2tncm91bmRcbiAgICAgIGcubGluZVN0eWxlKGFyY1RoaWNrbmVzcywgMHgwZjFhMmUsIDAuNzIpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcuYXJjKGN4LCBjeSwgYXJjUmFkaXVzLCBzdGFydFJhZCwgZnVsbEVuZFJhZCwgZmFsc2UpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIEFjdGl2ZSB2YWx1ZSBmaWxsXG4gICAgICBjb25zdCBzdHJva2VDb2xvciA9IGlzT3V0T2Zab25lICYmIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDcpID4gMCA/IDB4Zjg3MTcxIDogaGV4O1xuICAgICAgZy5saW5lU3R5bGUoYXJjVGhpY2tuZXNzLCBzdHJva2VDb2xvciwgMC45Mik7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5hcmMoY3gsIGN5LCBhcmNSYWRpdXMsIHN0YXJ0UmFkLCBmaWxsRW5kUmFkLCBmYWxzZSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdBZHZpc29ycygpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN4LCBjeSwgdGFibGVSYWRpdXMgfSA9IHRoaXMuZ2V0VGFibGVHZW9tZXRyeSgpO1xuICAgIGNvbnN0IHNlYXRSYWRpdXMgPSB0YWJsZVJhZGl1cyAqIDEuMjQ7XG5cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5hZHZpc29yTm9kZXMpIHtcbiAgICAgIGNvbnN0IGlzQWN0aXZlID0gbm9kZS5pZCA9PT0gdGhpcy5hY3RpdmVBZHZpc29yO1xuICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi4xICsgbm9kZS5iYXNlWU9mZnNldCkgKiAyLjI7XG4gICAgICBjb25zdCBheCA9IGN4ICsgTWF0aC5jb3Mobm9kZS5hbmdsZSkgKiBzZWF0UmFkaXVzICogMS4zNTtcbiAgICAgIGNvbnN0IGF5ID0gY3kgKyBNYXRoLnNpbihub2RlLmFuZ2xlKSAqIHNlYXRSYWRpdXMgKiAwLjgyICsgYm9iO1xuICAgICAgbm9kZS5jb250YWluZXIuc2V0UG9zaXRpb24oYXgsIGF5KTtcblxuICAgICAgY29uc3QgcHJvZmlsZSA9IEFEVklTT1JTLmZpbmQoKGEpID0+IGEuaWQgPT09IG5vZGUuaWQpITtcbiAgICAgIGNvbnN0IGFjY2VudEhleCA9IHBhcnNlSW50KHByb2ZpbGUuYWNjZW50LnJlcGxhY2UoJyMnLCAnJyksIDE2KTtcbiAgICAgIGNvbnN0IHIgPSAxMjggKiBub2RlLmF2YXRhci5zY2FsZVggKyA1O1xuXG4gICAgICBub2RlLnJpbmcuY2xlYXIoKTtcbiAgICAgIC8vIFNvZnQgZGFyayBiYWNraW5nIGRpc2NcbiAgICAgIG5vZGUucmluZy5maWxsU3R5bGUoMHgwZDE3MjksIDAuODYpO1xuICAgICAgbm9kZS5yaW5nLmZpbGxDaXJjbGUoMCwgMCwgcik7XG5cbiAgICAgIGlmIChpc0FjdGl2ZSkge1xuICAgICAgICBjb25zdCBwdWxzZVIgPSByICsgNCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDUpICogMi41O1xuICAgICAgICBub2RlLnJpbmcubGluZVN0eWxlKDIuNSwgYWNjZW50SGV4LCAwLjkyKTtcbiAgICAgICAgbm9kZS5yaW5nLnN0cm9rZUNpcmNsZSgwLCAwLCBwdWxzZVIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgbm9kZS5yaW5nLmxpbmVTdHlsZSgxLjUsIDB4ZTZjMTZjLCAwLjQyKTtcbiAgICAgICAgbm9kZS5yaW5nLnN0cm9rZUNpcmNsZSgwLCAwLCByKTtcbiAgICAgIH1cblxuICAgICAgbm9kZS5iYWRnZUJnLmNsZWFyKCk7XG4gICAgICBjb25zdCB0dyA9IG5vZGUubmFtZVRleHQud2lkdGggKyAxMjtcbiAgICAgIG5vZGUuYmFkZ2VCZy5maWxsU3R5bGUoMHgwYjEzMjIsIDAuODQpO1xuICAgICAgbm9kZS5iYWRnZUJnLmZpbGxSb3VuZGVkUmVjdCgtdHcgLyAyLCByICsgNCwgdHcsIDE4LCA2KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdFZmZlY3RzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5meEdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIC8vIFVwZGF0ZSAmIGRyYXcgcmlwcGxlIHJpbmdzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmlwcGxlUmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHJpbmcgPSB0aGlzLnJpcHBsZVJpbmdzW2ldO1xuICAgICAgcmluZy5yYWRpdXMgKz0gZHQgKiAyMTA7XG4gICAgICByaW5nLmFscGhhIC09IGR0ICogMS4xNTtcbiAgICAgIGlmIChyaW5nLmFscGhhIDw9IDAgfHwgcmluZy5yYWRpdXMgPj0gcmluZy5tYXhSYWRpdXMpIHtcbiAgICAgICAgdGhpcy5yaXBwbGVSaW5ncy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgZy5saW5lU3R5bGUoMywgcmluZy5jb2xvciwgcmluZy5hbHBoYSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShyaW5nLngsIHJpbmcueSwgcmluZy5yYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSAmIGRyYXcgc3VidGxlIGFtYmllbnQgZHVzdFxuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5hbWJpZW50RHVzdCkge1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBpZiAocC55IDwgLTEwKSB7XG4gICAgICAgIHAueSA9IGggKyAxMDtcbiAgICAgICAgcC54ID0gTWF0aC5yYW5kb20oKSAqIHc7XG4gICAgICB9XG4gICAgICBpZiAocC54IDwgLTEwKSBwLnggPSB3ICsgMTA7XG4gICAgICBpZiAocC54ID4gdyArIDEwKSBwLnggPSAtMTA7XG4gICAgICBnLmZpbGxTdHlsZSh0aGlzLmFsZXJ0TW9kZSA/IDB4ZmNhNWE1IDogMHhlNmMxNmMsIHAuYWxwaGEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnIpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQWR2aXNvclByb2ZpbGUsIE1ldGVyS2V5LCBQb2xpY3lCcmllZiB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE1FVEVSX01FVEE6IFJlY29yZDxcbiAgTWV0ZXJLZXksXG4gIHsgbGFiZWw6IHN0cmluZzsgc2hvcnQ6IHN0cmluZzsgY29sb3I6IHN0cmluZzsgZGVzYzogc3RyaW5nIH1cbj4gPSB7XG4gIGlubm92YXRpb246IHtcbiAgICBsYWJlbDogJ0lubm92YXRpb24gU3BlZWQnLFxuICAgIHNob3J0OiAnSW5ub3ZhdGlvbicsXG4gICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICBkZXNjOiAnSG93IGZhc3QgaGVscGZ1bCBuZXcgdGVjaG5vbG9neSByZWFjaGVzIHNjaG9vbHMsIGNsaW5pY3MsIGFuZCBuZWlnaGJvcmhvb2RzLicsXG4gIH0sXG4gIHJpZ2h0czoge1xuICAgIGxhYmVsOiAnSW5kaXZpZHVhbCBSaWdodHMnLFxuICAgIHNob3J0OiAnUmlnaHRzJyxcbiAgICBjb2xvcjogJyNhNzhiZmEnLFxuICAgIGRlc2M6ICdQZXJzb25hbCBwcml2YWN5LCBJbmZvcm1lZCBDb25zZW50LCBhbmQgY29udHJvbCBvdmVyIHlvdXIgb3duIHZvaWNlIGFuZCBib2R5LicsXG4gIH0sXG4gIGVxdWl0eToge1xuICAgIGxhYmVsOiAnRXF1aXR5JyxcbiAgICBzaG9ydDogJ0VxdWl0eScsXG4gICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICBkZXNjOiAnRmFpciB0cmVhdG1lbnQgZm9yIGV2ZXJ5IGNvbW11bml0eSwgY2hlY2tpbmcgZm9yIEFsZ29yaXRobWljIEJpYXMgYmVmb3JlIGhhcm0gaGFwcGVucy4nLFxuICB9LFxuICBzYWZldHk6IHtcbiAgICBsYWJlbDogJ1NhZmV0eScsXG4gICAgc2hvcnQ6ICdTYWZldHknLFxuICAgIGNvbG9yOiAnI2ZiYmYyNCcsXG4gICAgZGVzYzogJ1Byb3RlY3Rpb24gZnJvbSBhY2NpZGVudHMsIGZyYXVkLCBsZWFrcywgYW5kIHVuc2FmZSBhdXRvbWF0aW9uLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQURWSVNPUlM6IEFkdmlzb3JQcm9maWxlW10gPSBbXG4gIHtcbiAgICBpZDogJ2V0aGljaXN0JyxcbiAgICBuYW1lOiAnRHIuIE1heWEgTGluJyxcbiAgICByb2xlOiAnQmlvZXRoaWNpc3QnLFxuICAgIGFjY2VudDogJyMyZGQ0YmYnLFxuICAgIHNwcml0ZUtleTogJ2Fkdmlzb3JfZXRoaWNpc3QnLFxuICAgIGltYWdlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2Fkdmlzb3JfZXRoaWNpc3QucG5nJyxcbiAgICBmb2N1c01ldGVyOiAncmlnaHRzJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZW5naW5lZXInLFxuICAgIG5hbWU6ICdEZXZvbiBQYXJrJyxcbiAgICByb2xlOiAnU3lzdGVtcyBFbmdpbmVlcicsXG4gICAgYWNjZW50OiAnIzM4YmRmOCcsXG4gICAgc3ByaXRlS2V5OiAnYWR2aXNvcl9lbmdpbmVlcicsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvYWR2aXNvcl9lbmdpbmVlci5wbmcnLFxuICAgIGZvY3VzTWV0ZXI6ICdpbm5vdmF0aW9uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWR2b2NhdGUnLFxuICAgIG5hbWU6ICdFbGVuYSBNb3JhbGVzJyxcbiAgICByb2xlOiAnQ29tbXVuaXR5IEFkdm9jYXRlJyxcbiAgICBhY2NlbnQ6ICcjMzRkMzk5JyxcbiAgICBzcHJpdGVLZXk6ICdhZHZpc29yX2Fkdm9jYXRlJyxcbiAgICBpbWFnZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9hZHZpc29yX2Fkdm9jYXRlLnBuZycsXG4gICAgZm9jdXNNZXRlcjogJ2VxdWl0eScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xlZ2FsJyxcbiAgICBuYW1lOiAnTWFyY3VzIFZhbmNlJyxcbiAgICByb2xlOiAnTGVnYWwgQ291bnNlbCcsXG4gICAgYWNjZW50OiAnI2ZiYmYyNCcsXG4gICAgc3ByaXRlS2V5OiAnYWR2aXNvcl9sZWdhbCcsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvYWR2aXNvcl9sZWdhbC5wbmcnLFxuICAgIGZvY3VzTWV0ZXI6ICdzYWZldHknLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFBPTElDWV9CUklFRlM6IFBvbGljeUJyaWVmW10gPSBbXG4gIHtcbiAgICBpZDogJ2ZhY2lhbF9yZWNvZ25pdGlvbicsXG4gICAgbnVtYmVyOiAxLFxuICAgIHRpdGxlOiAnRmFjaWFsIFJlY29nbml0aW9uIGluIFB1YmxpYyBTY2hvb2xzICYgVHJhbnNpdCcsXG4gICAgY2F0ZWdvcnk6ICdCcmllZiAxIG9mIDUgXHUyMDIyIEJpb21ldHJpY3MgJiBQdWJsaWMgU3BhY2UnLFxuICAgIHNjZW5hcmlvOlxuICAgICAgJ0NpdHkgdHJhbnNpdCBhbmQgbG9jYWwgc2Nob29scyB3YW50IHRvIGluc3RhbGwgYXV0b21hdGljIGZhY2Utc2Nhbm5pbmcgY2FtZXJhcyBhdCBlbnRyYW5jZXMgdG8gc3BlZWQgdXAgYXR0ZW5kYW5jZSBhbmQgc3BvdCB0cmVzcGFzc2Vycy4gQ3JpdGljcyB3YXJuIHRoYXQgQmlvbWV0cmljIERhdGEgaXMgcGVybWFuZW50IGFuZCB0aGF0IEFsZ29yaXRobWljIEJpYXMgY2F1c2VzIGZhbHNlIG1hdGNoZXMgb24gc3R1ZGVudHMuJyxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ1JlYWwtd29ybGQgY2l2aWMgYm9hcmRzIHdlaWdoIGZhc3RlciBlbnRyeSBhbmQgY2FtcHVzIHNlY3VyaXR5IGFnYWluc3Qgc3R1ZGVudCBwcml2YWN5IGFuZCBmYWlyIHRlc3RpbmcuJyxcbiAgICBhZHZpc29yTm90ZXM6IHtcbiAgICAgIGV0aGljaXN0OlxuICAgICAgICAnQSBmYWNlcHJpbnQgY2Fubm90IGJlIGNoYW5nZWQgbGlrZSBhIHBhc3N3b3JkLiBXaXRob3V0IEluZm9ybWVkIENvbnNlbnQsIHN0dWRlbnRzIGxvc2UgY29udHJvbCBvdmVyIHRoZWlyIG93biBpZGVudGl0eSBqdXN0IHRvIHdhbGsgaW50byBjbGFzcy4nLFxuICAgICAgZW5naW5lZXI6XG4gICAgICAgICdJZiB3ZSBiYW4gYWxsIHNtYXJ0IGNhbWVyYXMsIHdlIGxvc2UgaGVscGZ1bCBzYWZldHkgYWxlcnRzLiBVc2luZyBzdHJpY3QgYWNjdXJhY3kgdGVzdGluZyBhbmQgc2hvcnQgYXV0by1kZWxldGUgd2luZG93cyBnaXZlcyB1cyBzYWZlciB0ZWNoLicsXG4gICAgICBhZHZvY2F0ZTpcbiAgICAgICAgJ1Rlc3RzIHNob3cgZmFjZSBzY2FubmVycyBtaXNpZGVudGlmeSBzdHVkZW50cyBvZiBjb2xvciBhbmQgeW91bmdlciBraWRzIGZhciBtb3JlIG9mdGVuLiBPbmUgd3JvbmcgYWxlcnQgY2FuIHVuZmFpcmx5IGVtYmFycmFzcyBvciBkZXRhaW4gYW4gaW5ub2NlbnQgdGVlbi4nLFxuICAgICAgbGVnYWw6XG4gICAgICAgICdTY2hvb2xzIGNhbiBmYWNlIGxhd3N1aXRzIGlmIEJpb21ldHJpYyBEYXRhIGxlYWtzIG9yIGdldHMgc2hhcmVkIHdpdGggb3V0c2lkZSBhZ2VuY2llcy4gQ2xlYXIgcmV0ZW50aW9uIGxpbWl0cyBhbmQgSHVtYW4taW4tdGhlLUxvb3AgcnVsZXMgcHJvdGVjdCBldmVyeW9uZS4nLFxuICAgIH0sXG4gICAgY2xhdXNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2ZyX29wZW4nLFxuICAgICAgICB0aXRsZTogJ0Zhc3QtVHJhY2sgQ2FtcHVzICYgVHJhbnNpdCBSb2xsb3V0JyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0RlcGxveSBmYWNlIHNjYW5uZXJzIGF0IGFsbCBnYXRlcyBpbW1lZGlhdGVseSB3aXRoIGEgY2VudHJhbCAxLXllYXIgbG9nIHRvIG1heGltaXplIHNwZWVkIGFuZCBzZWN1cml0eSBhbGVydHMuJyxcbiAgICAgICAgZGVsdGFzOiB7IGlubm92YXRpb246ICsxNiwgcmlnaHRzOiAtMjIsIGVxdWl0eTogLTE2LCBzYWZldHk6ICsxNCB9LFxuICAgICAgICBvdXRjb21lTm90ZTogJ0Zhc3Qgcm9sbG91dCBib29zdGVkIHNlY3VyaXR5IHNwZWVkLCBidXQgZmFtaWxpZXMgcmFpc2VkIHN0cm9uZyBwcml2YWN5IGFuZCBmYWlybmVzcyBjb25jZXJucy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdmcl9ndWFyZHJhaWxzJyxcbiAgICAgICAgdGl0bGU6ICdPcHQtSW4gQWNjZXNzICsgQWNjdXJhY3kgR3VhcmRyYWlscycsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdBbGxvdyBiYWRnZS10YXAgYnkgZGVmYXVsdDsgZmFjZSBzY2FuIGlzIHN0cmljdGx5IG9wdGlvbmFsIHdpdGggSW5mb3JtZWQgQ29uc2VudCwgcXVhcnRlcmx5IEFsZ29yaXRobWljIEJpYXMgYXVkaXRzLCBhbmQgMjQtaG91ciBhdXRvLWRlbGV0ZS4nLFxuICAgICAgICBkZWx0YXM6IHsgaW5ub3ZhdGlvbjogKzYsIHJpZ2h0czogKzEwLCBlcXVpdHk6ICsxMCwgc2FmZXR5OiArNiB9LFxuICAgICAgICBvdXRjb21lTm90ZTogJ0JhbGFuY2VkIG9wdC1pbiBndWFyZHJhaWxzIHByb3RlY3RlZCBzdHVkZW50IGRpZ25pdHkgd2hpbGUga2VlcGluZyBtb2Rlcm4gc2FmZXR5IHRvb2xzIHZpYWJsZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdmcl9tb3JhdG9yaXVtJyxcbiAgICAgICAgdGl0bGU6ICdTdHJpY3QgUHVibGljLVNwYWNlIEJhbicsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdQcm9oaWJpdCBmYWNpYWwgcmVjb2duaXRpb24gaW4gc2Nob29scyBhbmQgdHJhbnNpdCBjb21wbGV0ZWx5IGZvciA1IHllYXJzIHVudGlsIGluZGVwZW5kZW50IG5hdGlvbmFsIHN0YW5kYXJkcyBleGlzdC4nLFxuICAgICAgICBkZWx0YXM6IHsgaW5ub3ZhdGlvbjogLTE4LCByaWdodHM6ICsxOCwgZXF1aXR5OiArMTIsIHNhZmV0eTogLTggfSxcbiAgICAgICAgb3V0Y29tZU5vdGU6ICdUaGUgYmFuIHNhZmVndWFyZGVkIHN0dWRlbnQgcHJpdmFjeSwgdGhvdWdoIHRyYW5zaXQgdGVhbXMgd29ycmllZCBhYm91dCBzbG93ZXIgZW1lcmdlbmN5IHJlc3BvbnNlLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2l2aWNUb29sOiB7XG4gICAgICBpZDogJ2NvbnNlbnRfY2hlY2tsaXN0JyxcbiAgICAgIG5hbWU6ICdDaXZpYyBUb29sOiBDb25zZW50IENoZWNrbGlzdCcsXG4gICAgICB3aXphcmRUaXRsZTogJ05ldyBDaXZpYyBUb29sOiBDb25zZW50IENoZWNrbGlzdCcsXG4gICAgICB3aXphcmRCb2R5OlxuICAgICAgICAnUmVhbCBldGhpY3MgY291bmNpbHMgcGFpciBsYXdzIHdpdGggcHJhY3RpY2FsIGNoZWNrbGlzdHMhIFRvZ2dsZSB1cCB0byAyIGV2ZXJ5ZGF5IHNhZmVndWFyZHMgYmVsb3cgdG8gZmluZS10dW5lIHlvdXIgdHJlYXR5IGNsYXVzZSBiZWZvcmUgcmF0aWZ5aW5nLicsXG4gICAgICBwcm9tcHQ6ICdTZWxlY3QgdXAgdG8gMiBwcmFjdGljYWwgc2FmZWd1YXJkcyB0byBhdHRhY2ggdG8gQnJpZWYgMTonLFxuICAgICAgbW9kZTogJ211bHRpJyxcbiAgICAgIG1heFNlbGVjdGlvbnM6IDIsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2NjX3BsYWluX2Zvcm0nLFxuICAgICAgICAgIGxhYmVsOiAnMS1QYWdlIFBsYWluLUxhbmd1YWdlIEZhbWlseSBOb3RpY2UnLFxuICAgICAgICAgIGhpbnQ6ICcrNSBSaWdodHMsICs0IEVxdWl0eScsXG4gICAgICAgICAgZGVsdGFzOiB7IHJpZ2h0czogNSwgZXF1aXR5OiA0IH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2NjX2h1bWFuX3JldmlldycsXG4gICAgICAgICAgbGFiZWw6ICdSZXF1aXJlIEh1bWFuLWluLXRoZS1Mb29wIEFsZXJ0IENoZWNrJyxcbiAgICAgICAgICBoaW50OiAnKzYgU2FmZXR5LCArNCBFcXVpdHksIC0zIElubm92YXRpb24nLFxuICAgICAgICAgIGRlbHRhczogeyBzYWZldHk6IDYsIGVxdWl0eTogNCwgaW5ub3ZhdGlvbjogLTMgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnY2Nfc2FuZGJveCcsXG4gICAgICAgICAgbGFiZWw6ICc5MC1EYXkgUGlsb3QgU2FuZGJveCB3aXRoIE9wZW4gTWV0cmljcycsXG4gICAgICAgICAgaGludDogJys2IElubm92YXRpb24sICszIFNhZmV0eScsXG4gICAgICAgICAgZGVsdGFzOiB7IGlubm92YXRpb246IDYsIHNhZmV0eTogMyB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdzeW50aGV0aWNfdm9pY2VzJyxcbiAgICBudW1iZXI6IDIsXG4gICAgdGl0bGU6ICdTeW50aGV0aWMgVm9pY2VzICYgQUkgQXV0aG9yc2hpcCcsXG4gICAgY2F0ZWdvcnk6ICdCcmllZiAyIG9mIDUgXHUyMDIyIE1lZGlhIExpdGVyYWN5ICYgQ29uc2VudCcsXG4gICAgc2NlbmFyaW86XG4gICAgICAnTmV3IHZvaWNlLWNsb25pbmcgYXBwcyBsZXQgc3R1ZGVudHMgd2l0aCBzcGVlY2ggZGlzYWJpbGl0aWVzIGNvbW11bmljYXRlIGluIG5hdHVyYWwgdm9pY2VzLCBhbmQgaGVscCB0ZWFjaGVycyB0cmFuc2xhdGUgbGVzc29ucy4gSG93ZXZlciwgU3ludGhldGljIE1lZGlhIGlzIGFsc28gYmVpbmcgdXNlZCBmb3IgcHJhbmsgY2FsbHMsIHNjYW0gaW1wZXJzb25hdGlvbnMsIGFuZCBjb3B5aW5nIG11c2ljaWFucyB3aXRob3V0IHBlcm1pc3Npb24uJyxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ01lZGlhIGxpdGVyYWN5IGNvdW5jaWxzIHByb3RlY3QgY3JlYXRpdmUgb3duZXJzaGlwIGFuZCBhY2Nlc3NpYmlsaXR5IHdoaWxlIHN0b3BwaW5nIGRlY2VwdGl2ZSBkZWVwZmFrZXMuJyxcbiAgICBhZHZpc29yTm90ZXM6IHtcbiAgICAgIGV0aGljaXN0OlxuICAgICAgICAnWW91ciB2b2ljZSBpcyBwYXJ0IG9mIHlvdXIgcGVyc29uYWwgaWRlbnRpdHkuIENsb25pbmcgYW55b25lXHUyMDE5cyB2b2ljZSB3aXRob3V0IGV4cGxpY2l0IEluZm9ybWVkIENvbnNlbnQgY3Jvc3NlcyBhIGZ1bmRhbWVudGFsIGV0aGljYWwgbGluZS4nLFxuICAgICAgZW5naW5lZXI6XG4gICAgICAgICdEaWdpdGFsIHdhdGVybWFya3MgYW5kIG9wZW4gcHJvdmVuYW5jZSB0YWdzIGxldCBhc3Npc3RpdmUgdm9pY2UgdG9vbHMgdGhyaXZlIHdoaWxlIGhlbHBpbmcgcGhvbmVzIGZsYWcgZmFrZSBzY2FtIGNhbGxzIGF1dG9tYXRpY2FsbHkuJyxcbiAgICAgIGFkdm9jYXRlOlxuICAgICAgICAnU21hbGwgYXJ0aXN0cyBhbmQgbXVsdGlsaW5ndWFsIHN0dWRlbnRzIG5lZWQgYWZmb3JkYWJsZSBjcmVhdGl2ZSB0b29sc1x1MjAxNGRvIG5vdCBsb2NrIGFzc2lzdGl2ZSBzcGVlY2ggdGVjaCBiZWhpbmQgZXhwZW5zaXZlIGNvcnBvcmF0ZSBsaWNlbnNlcy4nLFxuICAgICAgbGVnYWw6XG4gICAgICAgICdDbGVhciBhdXRob3JzaGlwIGxhYmVscyBhbmQgc3RyaWN0IHBlbmFsdGllcyBmb3Igbm9uLWNvbnNlbnN1YWwgaW1wZXJzb25hdGlvbiBnaXZlIHNjaG9vbHMgYW5kIGNvdXJ0cyBlbmZvcmNlYWJsZSBydWxlcy4nLFxuICAgIH0sXG4gICAgY2xhdXNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3N2X3VucmVzdHJpY3RlZCcsXG4gICAgICAgIHRpdGxlOiAnT3BlbiBDcmVhdGl2ZSBNYXJrZXQgKE1pbmltYWwgUnVsZXMpJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0FsbG93IGFueSB2b2ljZSBjbG9uaW5nIGFuZCBBSSBhdXRob3JzaGlwIHRvb2wgd2l0aCBvbmx5IHZvbHVudGFyeSBsYWJlbHMgc28gc3RhcnR1cHMgY2FuIGlubm92YXRlIHJhcGlkbHkuJyxcbiAgICAgICAgZGVsdGFzOiB7IGlubm92YXRpb246ICsxOCwgcmlnaHRzOiAtMTgsIGVxdWl0eTogLTEwLCBzYWZldHk6IC0xOCB9LFxuICAgICAgICBvdXRjb21lTm90ZTogJ09wZW4gdG9vbHMgYWNjZWxlcmF0ZWQgY3JlYXRpdmUgYXBwcywgYnV0IHZvaWNlIHNjYW1zIGFuZCB1bmNyZWRpdGVkIGNvcHlpbmcgc3VyZ2VkLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3N2X3dhdGVybWFyaycsXG4gICAgICAgIHRpdGxlOiAnQ29uc2VudC1GaXJzdCArIE1hbmRhdG9yeSBXYXRlcm1hcmtzJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1JlcXVpcmUgdmVyaWZpZWQgdm9pY2Utb3duZXIgSW5mb3JtZWQgQ29uc2VudCwgaW52aXNpYmxlIHByb3ZlbmFuY2Ugd2F0ZXJtYXJrcyBvbiBTeW50aGV0aWMgTWVkaWEsIGFuZCBmcmVlIGxpY2Vuc2VzIGZvciBhY2Nlc3NpYmlsaXR5IHRvb2xzLicsXG4gICAgICAgIGRlbHRhczogeyBpbm5vdmF0aW9uOiArOCwgcmlnaHRzOiArMTIsIGVxdWl0eTogKzEwLCBzYWZldHk6ICsxMCB9LFxuICAgICAgICBvdXRjb21lTm90ZTogJ1ZlcmlmaWVkIGNvbnNlbnQgYW5kIHdhdGVybWFya3MgY3VyYmVkIHNjYW1zIHdoaWxlIHN1cHBvcnRpbmcgYXNzaXN0aXZlIHNwZWVjaCB0ZWNoLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3N2X2xvY2tkb3duJyxcbiAgICAgICAgdGl0bGU6ICdIZWF2eSBMaWNlbnNpbmcgJiBTY2hvb2wgQmFuJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0JhbiBBSSB2b2ljZSBhbmQgdGV4dCBnZW5lcmF0b3JzIGluIHB1YmxpYyBzY2hvb2xzIGFuZCByZXF1aXJlIGdvdmVybm1lbnQgcGVybWl0cyBmb3IgZXZlcnkgU3ludGhldGljIE1lZGlhIG1vZGVsLicsXG4gICAgICAgIGRlbHRhczogeyBpbm5vdmF0aW9uOiAtMjAsIHJpZ2h0czogKzEwLCBlcXVpdHk6IC0xMiwgc2FmZXR5OiArMTQgfSxcbiAgICAgICAgb3V0Y29tZU5vdGU6ICdTdHJpY3QgcGVybWl0cyBjdXQgZGVlcGZha2VzLCBidXQgc3R1ZGVudHMgbmVlZGluZyBhc3Npc3RpdmUgdm9pY2UgdG9vbHMgbG9zdCB2YWx1YWJsZSBzdXBwb3J0LicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2l2aWNUb29sOiB7XG4gICAgICBpZDogJ2F0dHJpYnV0aW9uX3N0YW1wJyxcbiAgICAgIG5hbWU6ICdDaXZpYyBUb29sOiBEaXNjbG9zdXJlICYgQXR0cmlidXRpb24gU3RhbXAnLFxuICAgICAgd2l6YXJkVGl0bGU6ICdOZXcgQ2l2aWMgVG9vbDogRGlzY2xvc3VyZSAmIEF0dHJpYnV0aW9uIFN0YW1wJyxcbiAgICAgIHdpemFyZEJvZHk6XG4gICAgICAgICdNZWRpYSBsaXRlcmFjeSByZWxpZXMgb24gdHJhbnNwYXJlbnQgbGFiZWxzISBDaG9vc2UgMSBzdGFuZGFyZCBkaXNjbG9zdXJlIHN0YW1wIHRoYXQgZXZlcnkgQUkgdG9vbCBpbiB5b3VyIGRpc3RyaWN0IG11c3QgZGlzcGxheS4nLFxuICAgICAgcHJvbXB0OiAnQ2hvb3NlIDEgcHVibGljIGRpc2Nsb3N1cmUgcnVsZSB0byBhdHRhY2ggdG8gQnJpZWYgMjonLFxuICAgICAgbW9kZTogJ3NpbmdsZScsXG4gICAgICBtYXhTZWxlY3Rpb25zOiAxLFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdhc19hdWRpb19jaGltZScsXG4gICAgICAgICAgbGFiZWw6ICdBdWRpYmxlIFwiQUktR2VuZXJhdGVkXCIgVGFnIG9uIENsb25lZCBBdWRpbycsXG4gICAgICAgICAgaGludDogJys3IFNhZmV0eSwgKzQgUmlnaHRzLCAtMyBJbm5vdmF0aW9uJyxcbiAgICAgICAgICBkZWx0YXM6IHsgc2FmZXR5OiA3LCByaWdodHM6IDQsIGlubm92YXRpb246IC0zIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2FzX2NyZWF0b3JfY3JlZGl0JyxcbiAgICAgICAgICBsYWJlbDogJ0NyZWF0b3IgQ3JlZGl0ICYgUm95YWx0eSBMZWRnZXInLFxuICAgICAgICAgIGhpbnQ6ICcrNyBFcXVpdHksICs1IFJpZ2h0cycsXG4gICAgICAgICAgZGVsdGFzOiB7IGVxdWl0eTogNywgcmlnaHRzOiA1IH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2FzX2Fzc2lzdGl2ZV9mYXN0JyxcbiAgICAgICAgICBsYWJlbDogJ0Zhc3QtVHJhY2sgQXNzaXN0aXZlIFNwZWVjaCBFeGVtcHRpb24nLFxuICAgICAgICAgIGhpbnQ6ICcrNyBJbm5vdmF0aW9uLCArNSBFcXVpdHknLFxuICAgICAgICAgIGRlbHRhczogeyBpbm5vdmF0aW9uOiA3LCBlcXVpdHk6IDUgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ2VuZXRpY19zY3JlZW5pbmcnLFxuICAgIG51bWJlcjogMyxcbiAgICB0aXRsZTogJ0dlbmV0aWMgU2NyZWVuaW5nICYgSGVhbHRoIFByaXZhY3knLFxuICAgIGNhdGVnb3J5OiAnQnJpZWYgMyBvZiA1IFx1MjAyMiBCaW9ldGhpY3MgJiBETkEgUHJpdmFjeScsXG4gICAgc2NlbmFyaW86XG4gICAgICAnQSBuZXcgbG93LWNvc3QgR2VuZXRpYyBTY3JlZW5pbmcgcHJvZ3JhbSBjYW4gc3BvdCB0cmVhdGFibGUgY2hpbGRob29kIGhlYXJ0IGFuZCBtZXRhYm9saWMgY29uZGl0aW9ucyBmcm9tIGEgcXVpY2sgY2hlZWsgc3dhYi4gSG9zcGl0YWxzIHdhbnQgdG8gcG9vbCBETkEgcmVjb3JkcyB0byBzcGVlZCB1cCBjdXJlcywgd2hpbGUgZmFtaWxpZXMgZmVhciBhIERhdGEgQnJva2VyIG9yIGluc3VyZXIgY291bGQgbWlzdXNlIHRoZWlyIHJlc3VsdHMuJyxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ0Jpb2V0aGljcyBib2FyZHMgYmFsYW5jZSBsaWZlLXNhdmluZyBtZWRpY2FsIHJlc2VhcmNoIGFnYWluc3QgbGlmZWxvbmcgZ2VuZXRpYyBwcml2YWN5IGFuZCBkaXNjcmltaW5hdGlvbiByaXNrcy4nLFxuICAgIGFkdmlzb3JOb3Rlczoge1xuICAgICAgZXRoaWNpc3Q6XG4gICAgICAgICdETkEgdGVsbHMgc3RvcmllcyBub3QganVzdCBhYm91dCB5b3UsIGJ1dCBhYm91dCB5b3VyIHBhcmVudHMgYW5kIHNpYmxpbmdzIHRvby4gRmFtaWxpZXMgbXVzdCBoYXZlIHRoZSByaWdodCB0byBvcHQgb3V0IG9yIGVyYXNlIHNhbXBsZXMgYXQgYW55IHRpbWUuJyxcbiAgICAgIGVuZ2luZWVyOlxuICAgICAgICAnUHJpdmFjeS1wcmVzZXJ2aW5nIGVuY3J5cHRpb24gbGV0cyByZXNlYXJjaGVycyBzcG90IGRpc2Vhc2UgcGF0dGVybnMgd2l0aG91dCBldmVyIHNlZWluZyBhIHBhdGllbnRcdTIwMTlzIG5hbWUgb3IgaG9tZSBhZGRyZXNzLicsXG4gICAgICBhZHZvY2F0ZTpcbiAgICAgICAgJ0hpc3RvcmljYWxseSwgbWVkaWNhbCBkYXRhYmFzZXMgdW5kZXItcmVwcmVzZW50ZWQgbWlub3JpdHkgY29tbXVuaXRpZXNcdTIwMTRtYWtpbmcgdHJlYXRtZW50cyBsZXNzIGFjY3VyYXRlIGZvciB0aGVtLiBGYWlyIGFjY2VzcyBtYXR0ZXJzIGFzIG11Y2ggYXMgcHJpdmFjeS4nLFxuICAgICAgbGVnYWw6XG4gICAgICAgICdBIHN0cmljdCBmaXJld2FsbCBiYW5uaW5nIGluc3VyZXJzIGFuZCBhbnkgRGF0YSBCcm9rZXIgZnJvbSB0b3VjaGluZyBzY3JlZW5pbmcgcmVjb3JkcyBpcyBlc3NlbnRpYWwgYmVmb3JlIGEgc2luZ2xlIHN3YWIgaXMgY29sbGVjdGVkLicsXG4gICAgfSxcbiAgICBjbGF1c2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZ3NfY29tbWVyY2lhbCcsXG4gICAgICAgIHRpdGxlOiAnU2hhcmVkIFJlc2VhcmNoICYgQmlvdGVjaCBNYXJrZXRwbGFjZScsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdBdXRvLWVucm9sbCBjbGluaWNzIGFuZCBhbGxvdyBkZS1pZGVudGlmaWVkIEROQSBkYXRhc2V0cyB0byBiZSBsaWNlbnNlZCB0byBwcml2YXRlIGJpb3RlY2ggZmlybXMgdG8gZnVuZCBmYXN0ZXIgY3VyZXMuJyxcbiAgICAgICAgZGVsdGFzOiB7IGlubm92YXRpb246ICsxOCwgcmlnaHRzOiAtMjAsIGVxdWl0eTogLTEwLCBzYWZldHk6ICs2IH0sXG4gICAgICAgIG91dGNvbWVOb3RlOiAnU2hhcmVkIEROQSBkYXRhc2V0cyBzcGVkIHVwIGRydWcgZGlzY292ZXJ5LCBidXQgZmFtaWxpZXMgZmVhcmVkIHJlLWlkZW50aWZpY2F0aW9uIGFuZCBicm9rZXIgc2FsZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZ3NfZmlyZXdhbGwnLFxuICAgICAgICB0aXRsZTogJ1N0cmljdCBNZWRpY2FsIEZpcmV3YWxsICsgT3B0LUluIFJlc2VhcmNoJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ09mZmVyIGZyZWUgdm9sdW50YXJ5IEdlbmV0aWMgU2NyZWVuaW5nIHdpdGggZW5jcnlwdGVkIHN0b3JhZ2UsIHplcm8gRGF0YSBCcm9rZXIgYWNjZXNzLCBhbmQgc2VwYXJhdGUgSW5mb3JtZWQgQ29uc2VudCBmb3IgcmVzZWFyY2guJyxcbiAgICAgICAgZGVsdGFzOiB7IGlubm92YXRpb246ICs4LCByaWdodHM6ICsxMiwgZXF1aXR5OiArMTAsIHNhZmV0eTogKzEwIH0sXG4gICAgICAgIG91dGNvbWVOb3RlOiAnVGhlIG1lZGljYWwgZmlyZXdhbGwgYnVpbHQgZmFtaWx5IGNvbmZpZGVuY2Ugd2hpbGUgYWR2YW5jaW5nIGxpZmUtc2F2aW5nIGVhcmx5IHNjcmVlbmluZy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdnc19wYXBlcl9vbmx5JyxcbiAgICAgICAgdGl0bGU6ICdDbGluaWMtT25seSBSZWNvcmRzIChObyBEaWdpdGFsIFNoYXJpbmcpJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0tlZXAgZXZlcnkgRE5BIHJlc3VsdCBpc29sYXRlZCBvbiBsb2NhbCBjbGluaWMgcmVjb3JkcyB3aXRoIG5vIHNoYXJlZCByZXNlYXJjaCBuZXR3b3JrIGFsbG93ZWQuJyxcbiAgICAgICAgZGVsdGFzOiB7IGlubm92YXRpb246IC0xOCwgcmlnaHRzOiArMTYsIGVxdWl0eTogLTgsIHNhZmV0eTogKzQgfSxcbiAgICAgICAgb3V0Y29tZU5vdGU6ICdMb2NhbC1vbmx5IHJlY29yZHMgbWF4aW1pemVkIHByaXZhY3ksIGJ1dCByYXJlLWRpc2Vhc2UgcmVzZWFyY2ggc2xvd2VkIHNoYXJwbHkuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjaXZpY1Rvb2w6IHtcbiAgICAgIGlkOiAncHJpdmFjeV9pbXBhY3QnLFxuICAgICAgbmFtZTogJ0NpdmljIFRvb2w6IFByaXZhY3kgSW1wYWN0IEFzc2Vzc21lbnQnLFxuICAgICAgd2l6YXJkVGl0bGU6ICdOZXcgQ2l2aWMgVG9vbDogUHJpdmFjeSBJbXBhY3QgQXNzZXNzbWVudCcsXG4gICAgICB3aXphcmRCb2R5OlxuICAgICAgICAnQmVmb3JlIGhvc3BpdGFscyBsYXVuY2ggYSBoZWFsdGgtdGVjaCBzeXN0ZW0sIHRoZXkgcnVuIGEgUHJpdmFjeSBJbXBhY3QgQXNzZXNzbWVudCAoUElBKSB0byBjYXRjaCBsZWFrcyBlYXJseS4gUGljayB1cCB0byAyIFBJQSBwcm90ZWN0aW9ucyBiZWxvdy4nLFxuICAgICAgcHJvbXB0OiAnU2VsZWN0IHVwIHRvIDIgUHJpdmFjeSBJbXBhY3QgQXNzZXNzbWVudCBzYWZlZ3VhcmRzOicsXG4gICAgICBtb2RlOiAnbXVsdGknLFxuICAgICAgbWF4U2VsZWN0aW9uczogMixcbiAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAncGlhX2RlbGV0ZScsXG4gICAgICAgICAgbGFiZWw6ICdSaWdodCB0byBEZWxldGUgU2FtcGxlIGF0IEFnZSAxOCcsXG4gICAgICAgICAgaGludDogJys3IFJpZ2h0cywgKzMgU2FmZXR5JyxcbiAgICAgICAgICBkZWx0YXM6IHsgcmlnaHRzOiA3LCBzYWZldHk6IDMgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAncGlhX2VxdWl0eV9mdW5kJyxcbiAgICAgICAgICBsYWJlbDogJ0ZyZWUgQ291bnNlbGluZyAmIEFjY2VzcyBmb3IgUnVyYWwgQ2xpbmljcycsXG4gICAgICAgICAgaGludDogJys4IEVxdWl0eSwgLTIgSW5ub3ZhdGlvbicsXG4gICAgICAgICAgZGVsdGFzOiB7IGVxdWl0eTogOCwgaW5ub3ZhdGlvbjogLTIgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAncGlhX2Fub25fYXBpJyxcbiAgICAgICAgICBsYWJlbDogJ0VuY3J5cHRlZCBSZXNlYXJjaCBTYW5kYm94IGZvciBVbml2ZXJzaXRpZXMnLFxuICAgICAgICAgIGhpbnQ6ICcrNyBJbm5vdmF0aW9uLCArNCBTYWZldHknLFxuICAgICAgICAgIGRlbHRhczogeyBpbm5vdmF0aW9uOiA3LCBzYWZldHk6IDQgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYXV0b21hdGVkX2hpcmluZycsXG4gICAgbnVtYmVyOiA0LFxuICAgIHRpdGxlOiAnQXV0b21hdGVkIEhpcmluZyAmIEVxdWl0eSBBdWRpdHMnLFxuICAgIGNhdGVnb3J5OiAnQnJpZWYgNCBvZiA1IFx1MjAyMiBGYWlybmVzcyAmIE9wcG9ydHVuaXR5JyxcbiAgICBzY2VuYXJpbzpcbiAgICAgICdMb2NhbCBlbXBsb3llcnMgYW5kIHN1bW1lciB5b3V0aC1pbnRlcm5zaGlwIHByb2dyYW1zIGFkb3B0ZWQgQUkgcmVzdW1lIHNjcmVlbmVycyB0byBzb3J0IDEwLDAwMCBhcHBsaWNhdGlvbnMgaW4gbWludXRlcy4gQ29tbXVuaXR5IHRlc3RlcnMgZGlzY292ZXJlZCBBbGdvcml0aG1pYyBCaWFzOiB0aGUgbW9kZWwgcGVuYWxpemVkIGFwcGxpY2FudHMgZnJvbSBjZXJ0YWluIHppcCBjb2RlcyBhbmQgbm9uLXRyYWRpdGlvbmFsIHNjaG9vbHMuJyxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ0NpdHkgY291bmNpbHMgaW5jcmVhc2luZ2x5IHJlcXVpcmUgaW5kZXBlbmRlbnQgYmlhcyBhdWRpdHMgYW5kIGh1bWFuIGFwcGVhbHMgZm9yIGF1dG9tYXRlZCBoaXJpbmcgdG9vbHMuJyxcbiAgICBhZHZpc29yTm90ZXM6IHtcbiAgICAgIGV0aGljaXN0OlxuICAgICAgICAnV2hlbiBhbiBhbGdvcml0aG0gcXVpZXRseSByZWplY3RzIGEgc3R1ZGVudFx1MjAxOXMgZmlyc3QgaW50ZXJuc2hpcCB3aXRob3V0IGV4cGxhbmF0aW9uLCBpdCBzdHJpcHMgYXdheSBmYWlybmVzcyBhbmQgdHJhbnNwYXJlbmN5LicsXG4gICAgICBlbmdpbmVlcjpcbiAgICAgICAgJ1dlIGNhbiBzdHJpcCB6aXAtY29kZSBwcm94aWVzIGFuZCBydW4gYXV0b21hdGVkIGZhaXJuZXNzIGJlbmNobWFya3MgZXZlcnkgbW9udGhcdTIwMTRmYXN0ZXIgdGhhbiBtYW51YWwgcmV2aWV3IGlmIGRlc2lnbmVkIGNhcmVmdWxseS4nLFxuICAgICAgYWR2b2NhdGU6XG4gICAgICAgICdBZmZlY3RlZCBqb2Igc2Vla2VycyBkZXNlcnZlIGEgdm9pY2UhIEEgUHVibGljIENvbW1lbnQgUGVyaW9kIGxldHMgc3R1ZGVudHMgYW5kIHdvcmtlcnMgcG9pbnQgb3V0IGJsaW5kIHNwb3RzIGVuZ2luZWVycyBtaXNzLicsXG4gICAgICBsZWdhbDpcbiAgICAgICAgJ1JlcXVpcmluZyBhbiBBdWRpdCBUcmFpbCBhbmQgYSBIdW1hbi1pbi10aGUtTG9vcCBhcHBlYWwgcHJvY2VzcyBwcmV2ZW50cyB1bmxhd2Z1bCBkaXNjcmltaW5hdGlvbiBjbGFpbXMuJyxcbiAgICB9LFxuICAgIGNsYXVzZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhaF9zcGVlZCcsXG4gICAgICAgIHRpdGxlOiAnU2VsZi1SZWd1bGF0ZWQgRmFzdCBTY3JlZW5pbmcnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnTGV0IGVtcGxveWVycyB0dW5lIHRoZWlyIG93biBBSSBzY3JlZW5lcnMgcHJpdmF0ZWx5IHRvIGtlZXAgaGlyaW5nIGNvc3RzIGxvdyBhbmQgcmVzcG9uc2UgdGltZXMgaW5zdGFudC4nLFxuICAgICAgICBkZWx0YXM6IHsgaW5ub3ZhdGlvbjogKzE2LCByaWdodHM6IC0xMiwgZXF1aXR5OiAtMjIsIHNhZmV0eTogLTggfSxcbiAgICAgICAgb3V0Y29tZU5vdGU6ICdIaXJpbmcgc3RheWVkIHJhcGlkLCBidXQgemlwLWNvZGUgYmlhcyBkZWVwZW5lZCBkaXN0cnVzdCBhbW9uZyB5b3VuZyBhcHBsaWNhbnRzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2FoX2F1ZGl0ZWQnLFxuICAgICAgICB0aXRsZTogJ0luZGVwZW5kZW50IEJpYXMgQXVkaXRzICsgSHVtYW4gQXBwZWFsJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1JlcXVpcmUgYW5udWFsIHRoaXJkLXBhcnR5IEFsZ29yaXRobWljIEJpYXMgYXVkaXRzLCBwbGFpbi1sYW5ndWFnZSByZWplY3Rpb24gcmVhc29ucywgYW5kIEh1bWFuLWluLXRoZS1Mb29wIHJldmlldyBvbiByZXF1ZXN0LicsXG4gICAgICAgIGRlbHRhczogeyBpbm5vdmF0aW9uOiArNCwgcmlnaHRzOiArMTAsIGVxdWl0eTogKzE2LCBzYWZldHk6ICs4IH0sXG4gICAgICAgIG91dGNvbWVOb3RlOiAnQXVkaXRlZCBoaXJpbmcgdG9vbHMgcGx1cyBodW1hbiBhcHBlYWxzIGNhdWdodCB1bmZhaXIgZmlsdGVycyB3aGlsZSBrZWVwaW5nIGFwcGxpY2F0aW9ucyBtb3ZpbmcuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYWhfbWFudWFsJyxcbiAgICAgICAgdGl0bGU6ICdCYW4gQXV0b21hdGVkIFNjcmVlbmluZyBDb21wbGV0ZWx5JyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1JlcXVpcmUgMTAwJSBtYW51YWwgaHVtYW4gcmVhZGluZyBmb3IgZXZlcnkgcmVzdW1lIGluIGNpdHktZnVuZGVkIHByb2dyYW1zLCBiYW5uaW5nIEFJIHNvcnRpbmcgdG9vbHMuJyxcbiAgICAgICAgZGVsdGFzOiB7IGlubm92YXRpb246IC0xOCwgcmlnaHRzOiArOCwgZXF1aXR5OiArMTAsIHNhZmV0eTogKzQgfSxcbiAgICAgICAgb3V0Y29tZU5vdGU6ICdNYW51YWwgcmV2aWV3IHJlbW92ZWQgQUkgYmlhcywgdGhvdWdoIHNtYWxsIGVtcGxveWVycyBzdHJ1Z2dsZWQgd2l0aCBodWdlIGJhY2tsb2dzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2l2aWNUb29sOiB7XG4gICAgICBpZDogJ3B1YmxpY19jb21tZW50JyxcbiAgICAgIG5hbWU6ICdDaXZpYyBUb29sOiBQdWJsaWMgQ29tbWVudCBQZXJpb2QnLFxuICAgICAgd2l6YXJkVGl0bGU6ICdOZXcgQ2l2aWMgVG9vbDogUHVibGljIENvbW1lbnQgUGVyaW9kJyxcbiAgICAgIHdpemFyZEJvZHk6XG4gICAgICAgICdJbiByZWFsIGNpdmljIGdvdmVybmFuY2UsIGxlYWRlcnMgb3BlbiBhIFB1YmxpYyBDb21tZW50IFBlcmlvZCBzbyByZXNpZGVudHMgY2FuIHByb3Bvc2UgYW1lbmRtZW50cyBiZWZvcmUgYSBydWxlIGJlY29tZXMgZmluYWwuIEFkb3B0IDEgY2l0aXplbiBhbWVuZG1lbnQgYmVsb3chJyxcbiAgICAgIHByb21wdDogJ1JlYWQgY2l0aXplbiBmZWVkYmFjayBhbmQgYWRvcHQgMSBjb21tdW5pdHkgYW1lbmRtZW50OicsXG4gICAgICBtb2RlOiAnc2luZ2xlJyxcbiAgICAgIG1heFNlbGVjdGlvbnM6IDEsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3BjX3N0dWRlbnQnLFxuICAgICAgICAgIGxhYmVsOiAnSGlnaCBTY2hvb2xlciBUZXN0aW1vbnk6IFwiU2hvdyBhcHBsaWNhbnRzIHdoYXQgc2tpbGxzIHdlcmUgc2NvcmVkLlwiJyxcbiAgICAgICAgICBoaW50OiAnKzcgUmlnaHRzLCArNSBFcXVpdHknLFxuICAgICAgICAgIGRlbHRhczogeyByaWdodHM6IDcsIGVxdWl0eTogNSB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdwY19zbWFsbGJpeicsXG4gICAgICAgICAgbGFiZWw6ICdTbWFsbCBCdXNpbmVzcyBPd25lcjogXCJQcm92aWRlIGEgZnJlZSBjaXR5LXZldHRlZCBmYWlyIHNjcmVlbmVyLlwiJyxcbiAgICAgICAgICBoaW50OiAnKzcgSW5ub3ZhdGlvbiwgKzUgRXF1aXR5JyxcbiAgICAgICAgICBkZWx0YXM6IHsgaW5ub3ZhdGlvbjogNywgZXF1aXR5OiA1IH0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3BjX3dhdGNoZG9nJyxcbiAgICAgICAgICBsYWJlbDogJ0NpdmljIFdhdGNoZG9nOiBcIlB1Ymxpc2ggYW4gb3BlbiBhbm51YWwgQXVkaXQgVHJhaWwgcmVwb3J0LlwiJyxcbiAgICAgICAgICBoaW50OiAnKzYgU2FmZXR5LCArNiBFcXVpdHksIC0yIElubm92YXRpb24nLFxuICAgICAgICAgIGRlbHRhczogeyBzYWZldHk6IDYsIGVxdWl0eTogNiwgaW5ub3ZhdGlvbjogLTIgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZW1lcmdlbmN5X2Ryb25lcycsXG4gICAgbnVtYmVyOiA1LFxuICAgIHRpdGxlOiAnQXV0b25vbW91cyBFbWVyZ2VuY3kgRHJvbmVzICYgU2FmZXR5JyxcbiAgICBjYXRlZ29yeTogJ0JyaWVmIDUgb2YgNSBcdTIwMjIgRmluYWwgQ2hhcnRlciBSYXRpZmljYXRpb24nLFxuICAgIHNjZW5hcmlvOlxuICAgICAgJ0FuIEF1dG9ub21vdXMgU3lzdGVtIG9mIG1lZGljYWwgZHJvbmVzIGNhbiBmbHkgZGVmaWJyaWxsYXRvcnMgYW5kIGFsbGVyZ3kgaW5qZWN0b3JzIHRvIHBhcmtzIGFuZCBzY2hvb2xzIGluIDkwIHNlY29uZHNcdTIwMTRmaXZlIHRpbWVzIGZhc3RlciB0aGFuIHRyYWZmaWMuIFJlc2lkZW50cyBsb3ZlIHRoZSBsaWZlLXNhdmluZyBzcGVlZCwgYnV0IHdvcnJ5IGFib3V0IGJhY2t5YXJkIGNhbWVyYSBwcml2YWN5IGFuZCBsb3ctYWx0aXR1ZGUgY3Jhc2ggcmlza3MuJyxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ0ZpbmFsIGNvdW5jaWwgY2hhcnRlcnMgY29tYmluZSBzYWZldHkgZW5naW5lZXJpbmcsIGZsaWdodC1sb2cgdHJhbnNwYXJlbmN5LCBhbmQgZW1lcmdlbmN5IG92ZXJzaWdodCBib2FyZHMuJyxcbiAgICBhZHZpc29yTm90ZXM6IHtcbiAgICAgIGV0aGljaXN0OlxuICAgICAgICAnRW1lcmdlbmN5IGxpZmUtc2F2aW5nIHRlY2ggZWFybnMgdHJ1c3Qgd2hlbiBjYW1lcmFzIHN0cmljdGx5IHBvaW50IGRvd253YXJkIGF0IHRoZSBsYW5kaW5nIHBhZCBhbmQgbmV2ZXIgcmVjb3JkIG5laWdoYm9yaG9vZHMuJyxcbiAgICAgIGVuZ2luZWVyOlxuICAgICAgICAnUmVkdW5kYW50IHBhcmFjaHV0ZXMsIG9ic3RhY2xlIHJhZGFyLCBhbmQgZGVkaWNhdGVkIGFlcmlhbCBjb3JyaWRvcnMgbWFrZSB0aGVzZSBkcm9uZXMgZHJhbWF0aWNhbGx5IHNhZmVyIHRoYW4gcm9hZCB0cmFmZmljLicsXG4gICAgICBhZHZvY2F0ZTpcbiAgICAgICAgJ01ha2Ugc3VyZSBkcm9uZSBodWJzIGFyZSBwbGFjZWQgaW4gdW5kZXJzZXJ2ZWQgbmVpZ2hib3Job29kcyBmaXJzdFx1MjAxNG5vdCBvbmx5IHdlYWx0aHkgZG93bnRvd24gZGlzdHJpY3RzLicsXG4gICAgICBsZWdhbDpcbiAgICAgICAgJ1B1Ymxpc2ggYW4gb3BlbiBBdWRpdCBUcmFpbCBmb3IgZXZlcnkgZmxpZ2h0IGFuZCByZXF1aXJlIGEgY2VydGlmaWVkIGh1bWFuIHN1cGVydmlzb3Igd2l0aCBhbiBpbnN0YW50IGVtZXJnZW5jeSBraWxsLXN3aXRjaC4nLFxuICAgIH0sXG4gICAgY2xhdXNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2VkX3JhcGlkJyxcbiAgICAgICAgdGl0bGU6ICdDaXR5d2lkZSBJbnN0YW50IERyb25lIE5ldHdvcmsnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnQXBwcm92ZSAyNC83IGF1dG9ub21vdXMgZmxpZ2h0cyBhY3Jvc3MgYWxsIG5laWdoYm9yaG9vZHMgd2l0aCBjb250aW51b3VzIEhEIG5hdmlnYXRpb24gcmVjb3JkaW5nIHRvIHRyYWluIGZhc3RlciByb3V0ZXMuJyxcbiAgICAgICAgZGVsdGFzOiB7IGlubm92YXRpb246ICsxOCwgcmlnaHRzOiAtMjAsIGVxdWl0eTogKzQsIHNhZmV0eTogLTEyIH0sXG4gICAgICAgIG91dGNvbWVOb3RlOiAnUmVzcG9uc2UgdGltZXMgZHJvcHBlZCBkcmFtYXRpY2FsbHksIGJ1dCBiYWNreWFyZCBmaWxtaW5nIGFuZCBuZWFyLW1pc3MgcmVwb3J0cyBzcGFya2VkIHVwcm9hci4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdlZF9jaGFydGVyJyxcbiAgICAgICAgdGl0bGU6ICdTYWZldHktQ29ycmlkb3IgTWVkaWNhbCBDaGFydGVyJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0RlcGxveSBkcm9uZXMgaW4gdW5kZXJzZXJ2ZWQgJiBzY2hvb2wgem9uZXMgZmlyc3Qgd2l0aCBwYXJhY2h1dGUgZmFpbHNhZmVzLCBkb3dud2FyZC1vbmx5IGJsdXJyZWQgc2Vuc29ycywgYW5kIGFuIG9wZW4gZmxpZ2h0IEF1ZGl0IFRyYWlsLicsXG4gICAgICAgIGRlbHRhczogeyBpbm5vdmF0aW9uOiArMTAsIHJpZ2h0czogKzgsIGVxdWl0eTogKzEyLCBzYWZldHk6ICsxNCB9LFxuICAgICAgICBvdXRjb21lTm90ZTogJ0xpZmUtc2F2aW5nIGRyb25lcyBsYXVuY2hlZCBzYWZlbHkgd2l0aCBzdHJvbmcgcHJpdmFjeSBzaGllbGRzIGFuZCBuZWlnaGJvcmhvb2QtZmlyc3QgY292ZXJhZ2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZWRfZ3JvdW5kZWQnLFxuICAgICAgICB0aXRsZTogJ0RlbGF5IERyb25lcyBVbnRpbCAyMDMwJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0tlZXAgZW1lcmdlbmN5IG1lZGljYWwgZGVsaXZlcmllcyByb2FkLW9ubHkgdW50aWwgZmVkZXJhbCBhdmlhdGlvbiBhZ2VuY2llcyBjb21wbGV0ZSBtdWx0aS15ZWFyIHVyYmFuIHN0dWRpZXMuJyxcbiAgICAgICAgZGVsdGFzOiB7IGlubm92YXRpb246IC0yMCwgcmlnaHRzOiArMTIsIGVxdWl0eTogLTEwLCBzYWZldHk6ICs2IH0sXG4gICAgICAgIG91dGNvbWVOb3RlOiAnU2tpZXMgc3RheWVkIHF1aWV0LCBidXQgY2xpbmljcyBsb3N0IHByZWNpb3VzIG1pbnV0ZXMgZHVyaW5nIGNhcmRpYWMgYW5kIGFsbGVyZ3kgZW1lcmdlbmNpZXMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjaXZpY1Rvb2w6IHtcbiAgICAgIGlkOiAnb3ZlcnNpZ2h0X2NoYXJ0ZXInLFxuICAgICAgbmFtZTogJ0NpdmljIFRvb2w6IE92ZXJzaWdodCAmIEtpbGwtU3dpdGNoIENoYXJ0ZXInLFxuICAgICAgd2l6YXJkVGl0bGU6ICdGaW5hbCBDaXZpYyBUb29sOiBPdmVyc2lnaHQgQ2hhcnRlcicsXG4gICAgICB3aXphcmRCb2R5OlxuICAgICAgICAnR3JlYXQgdHJlYXRpZXMgZG9uXHUyMDE5dCBlbmQgYXQgc2lnbmluZ1x1MjAxNHRoZXkgaW5jbHVkZSBvbmdvaW5nIGFjY291bnRhYmlsaXR5ISBDaG9vc2UgdXAgdG8gMiBvdmVyc2lnaHQgcnVsZXMgdG8gc2VhbCB0aGUgR3VhcmRyYWlscyBvZiBUb21vcnJvdyBDaGFydGVyLicsXG4gICAgICBwcm9tcHQ6ICdTZWxlY3QgdXAgdG8gMiBwZXJtYW5lbnQgb3ZlcnNpZ2h0IG1lY2hhbmlzbXM6JyxcbiAgICAgIG1vZGU6ICdtdWx0aScsXG4gICAgICBtYXhTZWxlY3Rpb25zOiAyLFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvY19raWxsc3dpdGNoJyxcbiAgICAgICAgICBsYWJlbDogJ0luc3RhbnQgSHVtYW4taW4tdGhlLUxvb3AgRW1lcmdlbmN5IEtpbGwtU3dpdGNoJyxcbiAgICAgICAgICBoaW50OiAnKzggU2FmZXR5LCAtMiBJbm5vdmF0aW9uJyxcbiAgICAgICAgICBkZWx0YXM6IHsgc2FmZXR5OiA4LCBpbm5vdmF0aW9uOiAtMiB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvY19vcGVuX2xvZ3MnLFxuICAgICAgICAgIGxhYmVsOiAnUHVibGljIEZsaWdodCBBdWRpdCBUcmFpbCAmIFByaXZhY3kgQmx1cicsXG4gICAgICAgICAgaGludDogJys3IFJpZ2h0cywgKzQgU2FmZXR5JyxcbiAgICAgICAgICBkZWx0YXM6IHsgcmlnaHRzOiA3LCBzYWZldHk6IDQgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnb2NfeW91dGhfc2VhdCcsXG4gICAgICAgICAgbGFiZWw6ICdZb3V0aCAmIENvbW11bml0eSBTZWF0IG9uIFJldmlldyBCb2FyZCcsXG4gICAgICAgICAgaGludDogJys3IEVxdWl0eSwgKzQgSW5ub3ZhdGlvbicsXG4gICAgICAgICAgZGVsdGFzOiB7IGVxdWl0eTogNywgaW5ub3ZhdGlvbjogNCB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICB9LFxuXTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgdHlwZSB7IERlYmF0ZVNjZW5hcmlvLCBNZXRlcktleSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IERFQkFURV9TQ0VOQVJJT1M6IFJlY29yZDxNZXRlcktleSB8ICdtaWR0ZXJtJywgRGViYXRlU2NlbmFyaW8+ID0ge1xuICByaWdodHM6IHtcbiAgICBpZDogJ2RlYmF0ZV9yaWdodHMnLFxuICAgIHRpdGxlOiAnRW1lcmdlbmN5IFRvd24gSGFsbDogUHJpdmFjeSAmIFJpZ2h0cyBCYWNrbGFzaCcsXG4gICAgcmVhc29uOiAnSW5kaXZpZHVhbCBSaWdodHMgZHJpZnRlZCBvdXRzaWRlIHRoZSAyNVx1MjAxMzg1JSBIZWFsdGh5IFpvbmUhIENpdGl6ZW5zIGRlbWFuZCBhbnN3ZXJzLicsXG4gICAgdHJpZ2dlck1ldGVyOiAncmlnaHRzJyxcbiAgICByb3VuZHM6IFtcbiAgICAgIHtcbiAgICAgICAgc3BlYWtlcjogJ0pvcmRhbiBQYXRlbCcsXG4gICAgICAgIHJvbGU6ICcxMXRoIEdyYWRlIFN0dWRlbnQnLFxuICAgICAgICBjb25jZXJuOlxuICAgICAgICAgICdcIkl0IGZlZWxzIGxpa2Ugb3VyIGZhY2VzIGFuZCB2b2ljZXMgYXJlIGJlaW5nIHRyYWNrZWQgZXZlcnl3aGVyZSB3aXRob3V0IGFza2luZyB1cyBmaXJzdC4gSG93IGRvIHdlIGtub3cgb3VyIHBlcnNvbmFsIGRhdGEgd29uXHUyMDE5dCBmb2xsb3cgdXMgZm9yZXZlcj9cIicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdFbXBhdGhldGljIExpc3RlbmluZycsXG4gICAgICAgICAgICB0ZXh0OiAnQWNrbm93bGVkZ2Ugc3R1ZGVudHNcdTIwMTkgZmVhciBhbmQgY29tbWl0IHRvIHBsYWluLWxhbmd1YWdlIG9wdC1pbiBmb3JtcyBpbW1lZGlhdGVseS4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzE0LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgcmlnaHRzOiArMTIsIGVxdWl0eTogKzQgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnSm9yZGFuIG5vZHNcdTIwMTRmYW1pbGllcyBhcHByZWNpYXRlIGJlaW5nIGhlYXJkIHdpdGggY29uY3JldGUgY29uc2VudCBwcm9taXNlcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnQ29ycmVjdGl2ZSBHdWFyZHJhaWwnLFxuICAgICAgICAgICAgdGV4dDogJ0FkZCBhIHN0cmljdCAzMC1kYXkgYXV0by1kZWxldGUgcnVsZSBhbmQgaW5kZXBlbmRlbnQgcHJpdmFjeSBhdWRpdCBzdGFydGluZyB0aGlzIHdlZWsuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICsxNixcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IHJpZ2h0czogKzE1LCBzYWZldHk6ICs1LCBpbm5vdmF0aW9uOiAtMyB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTdHJvbmcgZ3VhcmRyYWlsISBUaGUgY3Jvd2QgYXBwbGF1ZHMgdGhlIGVuZm9yY2VhYmxlIGRlbGV0aW9uIHRpbWVyLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdEYXRhICYgRXZpZGVuY2UnLFxuICAgICAgICAgICAgdGV4dDogJ1NoYXJlIHRoZSBlbmNyeXB0aW9uIHJlcG9ydCBzaG93aW5nIGhvdyByZWNvcmRzIGFyZSBzY3JhbWJsZWQgYmVmb3JlIHN0b3JhZ2UuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICs4LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgcmlnaHRzOiArNiwgaW5ub3ZhdGlvbjogKzQgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnSGVscGZ1bCB0cmFuc3BhcmVuY3ksIHRob3VnaCBzb21lIHBhcmVudHMgc3RpbGwgd2FudCBzdHJvbmdlciBvcHQtb3V0IHJpZ2h0cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnUnVzaCB0aGUgVm90ZScsXG4gICAgICAgICAgICB0ZXh0OiAnVGVsbCB0aGUgY3Jvd2QgdGhhdCBwcml2YWN5IGRlbGF5cyBwcm9ncmVzcyBhbmQgbW92ZSBvbiB0byB0aGUgbmV4dCBhZ2VuZGEgaXRlbS4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogLTE1LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgcmlnaHRzOiAtNiwgZXF1aXR5OiAtNCB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdNdXJtdXJzIHJpcHBsZSB0aHJvdWdoIHRoZSBoYWxsXHUyMDE0ZGlzbWlzc2luZyBjb25jZXJucyBlcm9kZXMgUHVibGljIFRydXN0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHNwZWFrZXI6ICdTYW1pcmEgQWwtTWFuc29vcicsXG4gICAgICAgIHJvbGU6ICdQYXJlbnQgJiBOdXJzZScsXG4gICAgICAgIGNvbmNlcm46XG4gICAgICAgICAgJ1wiV2hvIGdldHMgcGVuYWxpemVkIGlmIGEgdmVuZG9yIHNlbGxzIG91ciBmYW1pbHlcdTIwMTlzIGRhdGEgdG8gYSBEYXRhIEJyb2tlcj8gUnVsZXMgbWVhbiBub3RoaW5nIHdpdGhvdXQgcmVhbCBhY2NvdW50YWJpbGl0eS5cIicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdDb3JyZWN0aXZlIEd1YXJkcmFpbCcsXG4gICAgICAgICAgICB0ZXh0OiAnRW5hY3QgYXV0b21hdGljIGNvbnRyYWN0IHRlcm1pbmF0aW9uIGFuZCBoZWF2eSBmaW5lcyBmb3IgYW55IHVuYXV0aG9yaXplZCBkYXRhIHNoYXJpbmcuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICsxNSxcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IHJpZ2h0czogKzEyLCBzYWZldHk6ICs4IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ0NsZWFyIGVuZm9yY2VtZW50IHdpbnMgb3ZlciBza2VwdGljYWwgcGFyZW50cyBhY3Jvc3MgdGhlIGNoYW1iZXIuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0VtcGF0aGV0aWMgTGlzdGVuaW5nJyxcbiAgICAgICAgICAgIHRleHQ6ICdJbnZpdGUgcGFyZW50IHJlcHJlc2VudGF0aXZlcyBvbnRvIHRoZSBxdWFydGVybHkgUHJpdmFjeSBJbXBhY3QgQXNzZXNzbWVudCBib2FyZC4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzEzLFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgcmlnaHRzOiArOSwgZXF1aXR5OiArOCB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdHaXZpbmcgZmFtaWxpZXMgYSBzZWF0IGF0IHRoZSB0YWJsZSBjYWxtcyB0aGUgcm9vbS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRGF0YSAmIEV2aWRlbmNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdQdWJsaXNoIGEgcHVibGljIHZlbmRvciBzY29yZWNhcmQgZXZlcnkgcXVhcnRlciBzbyBjaXRpemVucyBjYW4gaW5zcGVjdCBjb21wbGlhbmNlLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTEsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyByaWdodHM6ICs3LCBzYWZldHk6ICs1IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ09wZW4gc2NvcmVjYXJkcyBib29zdCBjb25maWRlbmNlIGluIGNvdW5jaWwgb3ZlcnNpZ2h0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdSdXNoIHRoZSBWb3RlJyxcbiAgICAgICAgICAgIHRleHQ6ICdQcm9taXNlIHZlbmRvcnMgXCJ1c3VhbGx5IGZvbGxvdyBndWlkZWxpbmVzXCIgYW5kIGNsb3NlIHB1YmxpYyBjb21tZW50cyBlYXJseS4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogLTE0LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgcmlnaHRzOiAtNSwgc2FmZXR5OiAtNSB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGUgaGFsbCBncm93cyB0ZW5zZVx1MjAxNGNpdGl6ZW5zIGV4cGVjdCBlbmZvcmNlYWJsZSBwcm90ZWN0aW9ucy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzcGVha2VyOiAnQ29hY2ggUml2ZXJhJyxcbiAgICAgICAgcm9sZTogJ0NvbW11bml0eSBDZW50ZXIgRGlyZWN0b3InLFxuICAgICAgICBjb25jZXJuOlxuICAgICAgICAgICdcIkNhbiB3ZSBrZWVwIHRoZSBoZWxwZnVsIHBhcnRzIG9mIHRoaXMgdGVjaG5vbG9neSB3aXRob3V0IGZvcmNpbmcgZXZlcnkgbmVpZ2hib3IgdG8gZ2l2ZSB1cCB0aGVpciBwcml2YWN5P1wiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0NvcnJlY3RpdmUgR3VhcmRyYWlsJyxcbiAgICAgICAgICAgIHRleHQ6ICdHdWFyYW50ZWUgYSB6ZXJvLXBlbmFsdHkgbm9uLWRpZ2l0YWwgYWx0ZXJuYXRpdmUgYXQgZXZlcnkgc2Nob29sIGFuZCBjbGluaWMuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICsxNixcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IHJpZ2h0czogKzEyLCBlcXVpdHk6ICsxMCB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdBcHBsYXVzZSEgT2ZmZXJpbmcgYW4gZXF1YWwgbm9uLWRpZ2l0YWwgb3B0aW9uIHJlc3RvcmVzIGJhbGFuY2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0RhdGEgJiBFdmlkZW5jZScsXG4gICAgICAgICAgICB0ZXh0OiAnUnVuIGEgNjAtZGF5IG9wdC1pbiBwaWxvdCBhbmQgcHVibGlzaCB0aGUgcmVzdWx0cyBiZWZvcmUgZGVjaWRpbmcgbmV4dCBzdGVwcy4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzEyLFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgaW5ub3ZhdGlvbjogKzYsIHJpZ2h0czogKzggfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQSBtZWFzdXJlZCBwaWxvdCBzYXRpc2ZpZXMgYm90aCBpbm5vdmF0b3JzIGFuZCBjYXV0aW91cyBmYW1pbGllcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRW1wYXRoZXRpYyBMaXN0ZW5pbmcnLFxuICAgICAgICAgICAgdGV4dDogJ0hvc3QgbW9udGhseSBuZWlnaGJvcmhvb2Qgb2ZmaWNlIGhvdXJzIHRvIHJldmlldyBhbnkgY2l0aXplbiBjb21wbGFpbnRzLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTAsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyByaWdodHM6ICs4LCBlcXVpdHk6ICs2IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ05laWdoYm9ycyBhcHByZWNpYXRlIHRoZSBvcGVuIGRvb3IgYW5kIHJlc3BlY3RmdWwgdG9uZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnUnVzaCB0aGUgVm90ZScsXG4gICAgICAgICAgICB0ZXh0OiAnSW5zaXN0IGV2ZXJ5b25lIG11c3QgdXNlIHRoZSBzYW1lIHN5c3RlbSB0byBrZWVwIGNvc3RzIGRvd24uJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6IC0xMixcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IHJpZ2h0czogLTYsIGVxdWl0eTogLTYgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRm9yY2luZyBwYXJ0aWNpcGF0aW9uIGRlZXBlbnMgcHVibGljIGZydXN0cmF0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICBpbm5vdmF0aW9uOiB7XG4gICAgaWQ6ICdkZWJhdGVfaW5ub3ZhdGlvbicsXG4gICAgdGl0bGU6ICdFbWVyZ2VuY3kgVG93biBIYWxsOiBTdGFsbGVkIFByb2dyZXNzICYgQm90dGxlbmVja3MnLFxuICAgIHJlYXNvbjogJ0lubm92YXRpb24gU3BlZWQgZHJpZnRlZCBvdXRzaWRlIHRoZSAyNVx1MjAxMzg1JSBIZWFsdGh5IFpvbmUhIEhvc3BpdGFscyBhbmQgZWR1Y2F0b3JzIGFyZSBzcGVha2luZyB1cC4nLFxuICAgIHRyaWdnZXJNZXRlcjogJ2lubm92YXRpb24nLFxuICAgIHJvdW5kczogW1xuICAgICAge1xuICAgICAgICBzcGVha2VyOiAnRHIuIEtlbmppIFNhdG8nLFxuICAgICAgICByb2xlOiAnUGVkaWF0cmljIENsaW5pYyBMZWFkJyxcbiAgICAgICAgY29uY2VybjpcbiAgICAgICAgICAnXCJPdXIgY2xpbmljIHdhaXRzIG1vbnRocyBmb3IgYXBwcm92YWxzIG9uIHNpbXBsZSBhc3Npc3RpdmUgdG9vbHMuIENhbiB3ZSBrZWVwIHN0cm9uZyBndWFyZHJhaWxzIHdpdGhvdXQgYmxvY2tpbmcgbGlmZS1zYXZpbmcgaGVscD9cIicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdDb3JyZWN0aXZlIEd1YXJkcmFpbCcsXG4gICAgICAgICAgICB0ZXh0OiAnQ3JlYXRlIGEgZmFzdC10cmFjayBTYWZldHkgU2FuZGJveCBmb3IgdmVyaWZpZWQgbWVkaWNhbCBhbmQgYWNjZXNzaWJpbGl0eSB0b29scy4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzE2LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgaW5ub3ZhdGlvbjogKzE1LCBzYWZldHk6ICs1IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ0RyLiBTYXRvIHNtaWxlc1x1MjAxNGEgU2FmZXR5IFNhbmRib3ggc3BlZWRzIHVwIGN1cmVzIHdpdGhvdXQgY3V0dGluZyBjb3JuZXJzIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdEYXRhICYgRXZpZGVuY2UnLFxuICAgICAgICAgICAgdGV4dDogJ1NldCBhIGNsZWFyIDMwLWRheSByZXZpZXcgY2xvY2sgc28gdGVhbXMga25vdyBleGFjdCBzdGFuZGFyZHMgdXBmcm9udC4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzEzLFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgaW5ub3ZhdGlvbjogKzEyLCBlcXVpdHk6ICs0IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ1ByZWRpY3RhYmxlIHJ1bGVzIGhlbHAgc21hbGwgbGFicyBhbmQgc2Nob29scyBwbGFuIHJlc3BvbnNpYmx5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdFbXBhdGhldGljIExpc3RlbmluZycsXG4gICAgICAgICAgICB0ZXh0OiAnVGhhbmsgY2xpbmljaWFucyBmb3Igc3BlYWtpbmcgdXAgYW5kIGZvcm0gYSBqb2ludCBtZWRpY2FsLWV0aGljcyBmYXN0IGNvbW1pdHRlZS4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzExLFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgaW5ub3ZhdGlvbjogKzksIHJpZ2h0czogKzQgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnV2FybSBjb2xsYWJvcmF0aW9uIGVhc2VzIHRlbnNpb24gaW4gdGhlIGF1ZGl0b3JpdW0uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ1J1c2ggdGhlIFZvdGUnLFxuICAgICAgICAgICAgdGV4dDogJ1NjcmFwIGFsbCByZXZpZXdzIGltbWVkaWF0ZWx5IGFuZCBsZXQgYW55IHByb2R1Y3QgbGF1bmNoIHVudGVzdGVkLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiAtMTQsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBpbm5vdmF0aW9uOiArOCwgc2FmZXR5OiAtMTIsIHJpZ2h0czogLTggfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRHJvcHBpbmcgZXZlcnkgZ3VhcmRyYWlsIGFsYXJtcyBwYXJlbnRzIGFuZCBsZWdhbCBhZHZpc29ycyBhbGlrZSEnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzcGVha2VyOiAnVGFzaGEgQnJvb2tzJyxcbiAgICAgICAgcm9sZTogJ0hpZ2ggU2Nob29sIFJvYm90aWNzIFRlYWNoZXInLFxuICAgICAgICBjb25jZXJuOlxuICAgICAgICAgICdcIlN0dWRlbnRzIHdhbnQgdG8gbGVhcm4gcmVzcG9uc2libGUgQUkgZW5naW5lZXJpbmcsIG5vdCBmZWFyIGV2ZXJ5IG5ldyB0b29sLiBIb3cgZG9lcyB0aGUgY291bmNpbCBzdXBwb3J0IGV0aGljYWwgaW5ub3ZhdGlvbj9cIicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdDb3JyZWN0aXZlIEd1YXJkcmFpbCcsXG4gICAgICAgICAgICB0ZXh0OiAnRnVuZCBvcGVuLXNvdXJjZSBjbGFzc3Jvb20gdGVzdGJlZHMgd2l0aCBidWlsdC1pbiBwcml2YWN5IGFuZCBmYWlybmVzcyB0ZW1wbGF0ZXMuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICsxNSxcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IGlubm92YXRpb246ICsxNCwgZXF1aXR5OiArOCB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDaGVlcnMgZnJvbSB0aGUgc3R1ZGVudCBzZWN0aW9uXHUyMDE0c2FmZSBsZWFybmluZyBzYW5kYm94ZXMgc3BhcmsgZXhjaXRlbWVudCEnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRGF0YSAmIEV2aWRlbmNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdQdWJsaXNoIGNsZWFyIFwiR3JlZW4tTGlnaHRcIiBjaGVja2xpc3RzIHNvIGVkdWNhdG9ycyBrbm93IHdoYXQgaXMgYWxyZWFkeSBhcHByb3ZlZC4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzEyLFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgaW5ub3ZhdGlvbjogKzExLCBzYWZldHk6ICs0IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ0NsZWFyIGNoZWNrbGlzdHMgcmVtb3ZlIGd1ZXNzd29yayBmb3IgdGVhY2hlcnMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0VtcGF0aGV0aWMgTGlzdGVuaW5nJyxcbiAgICAgICAgICAgIHRleHQ6ICdJbnZpdGUgc3R1ZGVudCBidWlsZGVycyB0byBkZW1vIGV0aGljYWwgcHJvamVjdHMgYXQgdGhlIG5leHQgY291bmNpbCBzZXNzaW9uLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTEsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBpbm5vdmF0aW9uOiArOCwgZXF1aXR5OiArNyB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTdHVkZW50cyBmZWVsIHJlc3BlY3RlZCBhcyBmdXR1cmUgY2l2aWMgYnVpbGRlcnMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ1J1c2ggdGhlIFZvdGUnLFxuICAgICAgICAgICAgdGV4dDogJ1RlbGwgc2Nob29scyB0byB3YWl0IHVudGlsIG5leHQgZGVjYWRlIGJlZm9yZSB0b3VjaGluZyBlbWVyZ2luZyB0ZWNoLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiAtMTMsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBpbm5vdmF0aW9uOiAtOCwgZXF1aXR5OiAtNCB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFZHVjYXRvcnMgc2lnaFx1MjAxNGF2b2lkaW5nIHRlY2hub2xvZ3kgZG9lc25cdTIwMTl0IHByZXBhcmUgc3R1ZGVudHMgZm9yIHRvbW9ycm93LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHNwZWFrZXI6ICdQcml5YSBOYWlyJyxcbiAgICAgICAgcm9sZTogJ0FjY2Vzc2liaWxpdHkgQXBwIEZvdW5kZXInLFxuICAgICAgICBjb25jZXJuOlxuICAgICAgICAgICdcIkdpYW50IGNvcnBvcmF0aW9ucyBjYW4gYWZmb3JkIGV4cGVuc2l2ZSBsZWdhbCBwZXJtaXRzLCBidXQgdGlueSBjb21tdW5pdHkgc3RhcnR1cHMgY2Fubm90LiBXaWxsIG91ciB2b2ljZSB0b29scyBzdXJ2aXZlP1wiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0NvcnJlY3RpdmUgR3VhcmRyYWlsJyxcbiAgICAgICAgICAgIHRleHQ6ICdXYWl2ZSBhdWRpdCBmZWVzIGZvciBub24tcHJvZml0cyBhbmQgc21hbGwgYWNjZXNzaWJpbGl0eSB0ZWFtcyB1c2luZyBvcGVuIHN0YW5kYXJkcy4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzE2LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgaW5ub3ZhdGlvbjogKzEyLCBlcXVpdHk6ICsxMiB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdCcmlsbGlhbnQgY29tcHJvbWlzZVx1MjAxNHByb3RlY3Rpbmcgc21hbGwgZXRoaWNhbCBidWlsZGVycyBsaWZ0cyBib3RoIEVxdWl0eSBhbmQgSW5ub3ZhdGlvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRGF0YSAmIEV2aWRlbmNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdQcm92aWRlIHNoYXJlZCBjaXR5IHRlc3RpbmcgbGFicyBzbyBzbWFsbCB0ZWFtcyBjYW4gdmVyaWZ5IHNhZmV0eSBhdCB6ZXJvIGNvc3QuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICsxNCxcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IGlubm92YXRpb246ICsxMSwgc2FmZXR5OiArNiB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdQcmFjdGljYWwgcHVibGljIGluZnJhc3RydWN0dXJlIGVhcm5zIGVudGh1c2lhc3RpYyBub2RzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdFbXBhdGhldGljIExpc3RlbmluZycsXG4gICAgICAgICAgICB0ZXh0OiAnUHJvbWlzZSB0byByZXZpZXcgcGVybWl0IHBhcGVyd29yayBhbmQgY3V0IHJlZHVuZGFudCBmb3JtcyBpbiBoYWxmLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTAsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBpbm5vdmF0aW9uOiArOSwgcmlnaHRzOiArMyB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdBIHdlbGNvbWUgc3RlcCB0b3dhcmQgc21hcnRlciwgbGVhbmVyIGdvdmVybmFuY2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ1J1c2ggdGhlIFZvdGUnLFxuICAgICAgICAgICAgdGV4dDogJ1JlcGx5IHRoYXQgb25seSBsYXJnZSBjb21wYW5pZXMgc2hvdWxkIGJ1aWxkIHJlZ3VsYXRlZCB0ZWNobm9sb2d5LicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiAtMTUsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBpbm5vdmF0aW9uOiAtNiwgZXF1aXR5OiAtMTAgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVGhlIGF1ZGllbmNlIHByb3Rlc3RzXHUyMDE0ZmFpciBpbm5vdmF0aW9uIHNob3VsZCBpbmNsdWRlIGNvbW11bml0eSBidWlsZGVycyEnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgZXF1aXR5OiB7XG4gICAgaWQ6ICdkZWJhdGVfZXF1aXR5JyxcbiAgICB0aXRsZTogJ0VtZXJnZW5jeSBUb3duIEhhbGw6IEZhaXJuZXNzICYgQmlhcyBQcm90ZXN0JyxcbiAgICByZWFzb246ICdFcXVpdHkgZHJpZnRlZCBvdXRzaWRlIHRoZSAyNVx1MjAxMzg1JSBIZWFsdGh5IFpvbmUhIENvbW11bml0eSBncm91cHMgZGVtYW5kIGZhaXIgdHJlYXRtZW50LicsXG4gICAgdHJpZ2dlck1ldGVyOiAnZXF1aXR5JyxcbiAgICByb3VuZHM6IFtcbiAgICAgIHtcbiAgICAgICAgc3BlYWtlcjogJ01hdGVvIENydXonLFxuICAgICAgICByb2xlOiAnWW91dGggSW50ZXJuc2hpcCBBcHBsaWNhbnQnLFxuICAgICAgICBjb25jZXJuOlxuICAgICAgICAgICdcIk5laWdoYm9ycyBmcm9tIG91ciB6aXAgY29kZSBrZWVwIGdldHRpbmcgZmxhZ2dlZCBvciByZWplY3RlZCBieSBhdXRvbWF0ZWQgc3lzdGVtcy4gV2h5IHdhc25cdTIwMTl0IHRoaXMgdGVzdGVkIG9uIGRpdmVyc2UgY29tbXVuaXRpZXMgZmlyc3Q/XCInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnQ29ycmVjdGl2ZSBHdWFyZHJhaWwnLFxuICAgICAgICAgICAgdGV4dDogJ1BhdXNlIGJpYXNlZCBtb2R1bGVzIGltbWVkaWF0ZWx5IGFuZCByZXF1aXJlIGRpdmVyc2UgYWNjdXJhY3kgYmVuY2htYXJrcyBiZWZvcmUgcmVsYXVuY2guJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICsxNixcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IGVxdWl0eTogKzE2LCBzYWZldHk6ICs1LCBpbm5vdmF0aW9uOiAtMyB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdTdGFuZGluZyBvdmF0aW9uXHUyMDE0cGF1c2luZyB1bmZhaXIgc29mdHdhcmUgc2hvd3MgcmVhbCBjaXZpYyBjb3VyYWdlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdFbXBhdGhldGljIExpc3RlbmluZycsXG4gICAgICAgICAgICB0ZXh0OiAnQXBvbG9naXplIGZvciB0aGUgYmxpbmQgc3BvdCBhbmQgZ3VhcmFudGVlIGh1bWFuIHJldmlldyBmb3IgZXZlcnkgYWZmZWN0ZWQgYXBwbGljYW50LicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTQsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBlcXVpdHk6ICsxMywgcmlnaHRzOiArNiB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdNYXRlbyBhcHByZWNpYXRlcyB0aGUgZGlyZWN0IGFjY291bnRhYmlsaXR5IGFuZCBpbW1lZGlhdGUgaHVtYW4gcmV2aWV3LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdEYXRhICYgRXZpZGVuY2UnLFxuICAgICAgICAgICAgdGV4dDogJ1JlbGVhc2UgdGhlIGZ1bGwgbmVpZ2hib3Job29kIGVycm9yLXJhdGUgYnJlYWtkb3duIHB1YmxpY2x5IGJ5IEZyaWRheS4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzExLFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgZXF1aXR5OiArOSwgcmlnaHRzOiArNCB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUcmFuc3BhcmVuY3kgaXMgYSBnb29kIHN0YXJ0LCBhbmQgY2l0aXplbnMgd2lsbCB3YXRjaCB0aGUgZm9sbG93LXVwIGNsb3NlbHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ1J1c2ggdGhlIFZvdGUnLFxuICAgICAgICAgICAgdGV4dDogJ0NsYWltIG1hdGggY2Fubm90IGJlIGJpYXNlZCBhbmQga2VlcCB0aGUgY3VycmVudCBzeXN0ZW0gdW5jaGFuZ2VkLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiAtMTYsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBlcXVpdHk6IC04LCByaWdodHM6IC00IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Jvb3MgZWNobyBhY3Jvc3MgdGhlIHJvb21cdTIwMTRkYXRhIHJlZmxlY3RzIGh1bWFuIGhpc3RvcnkgYW5kIG11c3QgYmUgYXVkaXRlZCEnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzcGVha2VyOiAnR3JhY2UgT2thZm9yJyxcbiAgICAgICAgcm9sZTogJ1B1YmxpYyBMaWJyYXJ5IERpcmVjdG9yJyxcbiAgICAgICAgY29uY2VybjpcbiAgICAgICAgICAnXCJOb3QgZXZlcnkgZmFtaWx5IGhhcyBoaWdoLXNwZWVkIGludGVybmV0IG9yIGEgc21hcnRwaG9uZS4gSWYgY2l2aWMgdG9vbHMgYXJlIGRpZ2l0YWwtb25seSwgd2hvIGdldHMgbGVmdCBiZWhpbmQ/XCInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnQ29ycmVjdGl2ZSBHdWFyZHJhaWwnLFxuICAgICAgICAgICAgdGV4dDogJ0Z1bmQgbGlicmFyeSBraW9za3MgYW5kIG11bHRpbGluZ3VhbCBwYXBlciBhbHRlcm5hdGl2ZXMgZm9yIGV2ZXJ5IGNvdW5jaWwgcHJvZ3JhbS4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzE1LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgZXF1aXR5OiArMTQsIHJpZ2h0czogKzUgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQWNjZXNzaWJsZSBwdWJsaWMga2lvc2tzIGVuc3VyZSBldmVyeSByZXNpZGVudCBoYXMgYW4gZXF1YWwgdm9pY2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0VtcGF0aGV0aWMgTGlzdGVuaW5nJyxcbiAgICAgICAgICAgIHRleHQ6ICdQYXJ0bmVyIHdpdGggbGlicmFyaWVzIGFuZCBjb21tdW5pdHkgY2VudGVycyB0byBjby1kZXNpZ24gZnV0dXJlIHJvbGxvdXRzLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTMsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBlcXVpdHk6ICsxMSwgaW5ub3ZhdGlvbjogKzMgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnR3JhY2Ugc21pbGVzXHUyMDE0Y28tZGVzaWduaW5nIHdpdGggbGlicmFyaWVzIHByZXZlbnRzIGV4Y2x1c2lvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRGF0YSAmIEV2aWRlbmNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdUcmFjayBuZWlnaGJvcmhvb2QgYWNjZXNzIHJhdGVzIG1vbnRobHkgYW5kIHJlYWxsb2NhdGUgZnVuZGluZyB3aGVyZSBnYXBzIGFwcGVhci4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzEyLFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgZXF1aXR5OiArMTAsIHNhZmV0eTogKzMgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnTWVhc3VyYWJsZSBlcXVpdHkgZ29hbHMgYnVpbGQgbGFzdGluZyBhY2NvdW50YWJpbGl0eS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnUnVzaCB0aGUgVm90ZScsXG4gICAgICAgICAgICB0ZXh0OiAnU2F5IGV2ZXJ5b25lIHdpbGwgZXZlbnR1YWxseSBidXkgc21hcnRwaG9uZXMgc28gbm8gYmFja3VwIGlzIG5lZWRlZC4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogLTE0LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgZXF1aXR5OiAtOCB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdEaXNtaXNzaW5nIHRoZSBkaWdpdGFsIGRpdmlkZSBodXJ0cyBQdWJsaWMgVHJ1c3QuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgc3BlYWtlcjogJ0hhbm5haCBLaW0nLFxuICAgICAgICByb2xlOiAnRGlzYWJpbGl0eSBSaWdodHMgQWR2b2NhdGUnLFxuICAgICAgICBjb25jZXJuOlxuICAgICAgICAgICdcIldpbGwgYXNzaXN0aXZlIHRlY2hub2xvZ3kgc3RheSBhZmZvcmRhYmxlIGFuZCBhY2Nlc3NpYmxlIGZvciBzdHVkZW50cyB3aG8gcmVseSBvbiBpdCBldmVyeSBkYXk/XCInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnQ29ycmVjdGl2ZSBHdWFyZHJhaWwnLFxuICAgICAgICAgICAgdGV4dDogJ0d1YXJhbnRlZSBwdWJsaWMgZnVuZGluZyBhbmQgb3Blbi1hY2Nlc3MgZXhlbXB0aW9ucyBmb3IgdmVyaWZpZWQgYXNzaXN0aXZlIHRlY2guJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICsxNixcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IGVxdWl0eTogKzE0LCBpbm5vdmF0aW9uOiArNiB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdXYXJtIGFwcGxhdXNlXHUyMDE0aW5jbHVzaXZlIGd1YXJkcmFpbHMgbGlmdCBldmVyeW9uZSB1cCEnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRW1wYXRoZXRpYyBMaXN0ZW5pbmcnLFxuICAgICAgICAgICAgdGV4dDogJ0VzdGFibGlzaCBhIHBlcm1hbmVudCBEaXNhYmlsaXR5IEFkdmlzb3J5IFNlYXQgb24gdGhlIGV0aGljcyBjb3VuY2lsLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTQsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBlcXVpdHk6ICsxMiwgcmlnaHRzOiArNiB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdQZXJtYW5lbnQgcmVwcmVzZW50YXRpb24gc3RyZW5ndGhlbnMgdHJ1c3QgYWNyb3NzIHRoZSBjaXR5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdEYXRhICYgRXZpZGVuY2UnLFxuICAgICAgICAgICAgdGV4dDogJ1JlcXVpcmUgdW5pdmVyc2FsIGFjY2Vzc2liaWxpdHkgdGVzdGluZyBvbiBldmVyeSBjaXR5LWFwcHJvdmVkIGFwcC4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzEyLFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgZXF1aXR5OiArMTAsIHNhZmV0eTogKzQgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnVW5pdmVyc2FsIHRlc3RpbmcgbWFrZXMgdGVjaCBiZXR0ZXIgZm9yIGFsbCByZXNpZGVudHMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ1J1c2ggdGhlIFZvdGUnLFxuICAgICAgICAgICAgdGV4dDogJ0xlYXZlIGFjY2Vzc2liaWxpdHkgdXAgdG8gcHJpdmF0ZSBtYXJrZXQgcHJpY2luZy4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogLTE0LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgZXF1aXR5OiAtOCB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdDaXRpemVucyBvYmplY3RcdTIwMTRiYXNpYyBhY2Nlc3NpYmlsaXR5IGlzIGEgY2l2aWMgcmlnaHQsIG5vdCBhIGx1eHVyeS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgc2FmZXR5OiB7XG4gICAgaWQ6ICdkZWJhdGVfc2FmZXR5JyxcbiAgICB0aXRsZTogJ0VtZXJnZW5jeSBUb3duIEhhbGw6IFB1YmxpYyBTYWZldHkgQWxlcnQnLFxuICAgIHJlYXNvbjogJ1NhZmV0eSBkcmlmdGVkIG91dHNpZGUgdGhlIDI1XHUyMDEzODUlIEhlYWx0aHkgWm9uZSEgRW1lcmdlbmN5IHJlc3BvbmRlcnMgYW5kIHBhcmVudHMgd2FudCBhbnN3ZXJzLicsXG4gICAgdHJpZ2dlck1ldGVyOiAnc2FmZXR5JyxcbiAgICByb3VuZHM6IFtcbiAgICAgIHtcbiAgICAgICAgc3BlYWtlcjogJ0NoaWVmIE1hcmN1cyBCZWxsJyxcbiAgICAgICAgcm9sZTogJ0ZpcmUgJiBSZXNjdWUgQ29vcmRpbmF0b3InLFxuICAgICAgICBjb25jZXJuOlxuICAgICAgICAgICdcIldoZW4gYXV0b21hdGVkIHN5c3RlbXMgZmFpbCB3aXRob3V0IGEgSHVtYW4taW4tdGhlLUxvb3AgYmFja3VwLCBzZWNvbmRzIG1hdHRlci4gV2hhdCBzdG9wcyBhIGdsaXRjaCBmcm9tIGNhdXNpbmcgcmVhbCBoYXJtP1wiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0NvcnJlY3RpdmUgR3VhcmRyYWlsJyxcbiAgICAgICAgICAgIHRleHQ6ICdNYW5kYXRlIHBoeXNpY2FsIGtpbGwtc3dpdGNoZXMsIGZhaWxzYWZlIG1vZGVzLCBhbmQgbGl2ZSBodW1hbiBzdXBlcnZpc2lvbi4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzE2LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgc2FmZXR5OiArMTYsIHJpZ2h0czogKzQsIGlubm92YXRpb246IC0yIH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ0NoaWVmIEJlbGwgc2FsdXRlc1x1MjAxNHJlZHVuZGFudCBmYWlsc2FmZXMgYXJlIHRoZSBnb2xkIHN0YW5kYXJkIG9mIHNhZmV0eS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRGF0YSAmIEV2aWRlbmNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdSZXF1aXJlIDEsMDAwIGhvdXJzIG9mIHN0cmVzcy10ZXN0IHNpbXVsYXRpb25zIGJlZm9yZSBwdWJsaWMgZGVwbG95bWVudC4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzE0LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgc2FmZXR5OiArMTMsIGlubm92YXRpb246ICs0IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ1JpZ29yb3VzIHN0cmVzcyB0ZXN0aW5nIHJlYXNzdXJlcyBlbmdpbmVlcnMgYW5kIHJlc2lkZW50cyBhbGlrZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRW1wYXRoZXRpYyBMaXN0ZW5pbmcnLFxuICAgICAgICAgICAgdGV4dDogJ0JyaW5nIGZpcnN0IHJlc3BvbmRlcnMgZGlyZWN0bHkgaW50byBldmVyeSBzYWZldHkgcmV2aWV3IGJlZm9yZSB2b3RpbmcuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICsxMixcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IHNhZmV0eTogKzEwLCBlcXVpdHk6ICs0IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Zyb250bGluZSByZXNwb25kZXJzIGFwcHJlY2lhdGUgaGF2aW5nIGEgcmVhbCB2b2ljZSBpbiBzYWZldHkgcG9saWN5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdSdXNoIHRoZSBWb3RlJyxcbiAgICAgICAgICAgIHRleHQ6ICdTYXkgZ2xpdGNoZXMgYXJlIHJhcmUgYW5kIHB1c2ggZm9yd2FyZCB3aXRob3V0IGV4dHJhIHRlc3RpbmcuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6IC0xNixcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IHNhZmV0eTogLTgsIHJpZ2h0czogLTQgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnR2FzcHMgYWNyb3NzIHRoZSBjaGFtYmVyXHUyMDE0Z2FtYmxpbmcgd2l0aCBwdWJsaWMgc2FmZXR5IGRlc3Ryb3lzIHRydXN0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHNwZWFrZXI6ICdMeWRpYSBNb3JhbGVzJyxcbiAgICAgICAgcm9sZTogJ05laWdoYm9yaG9vZCBXYXRjaCBWb2x1bnRlZXInLFxuICAgICAgICBjb25jZXJuOlxuICAgICAgICAgICdcIlNjYW1tZXJzIGFyZSBhbHJlYWR5IHVzaW5nIGZha2Ugdm9pY2VzIGFuZCB1bnZlcmlmaWVkIGFwcHMgdG8gdHJpY2sgc2VuaW9ycy4gSG93IHdpbGwgdGhlIGNvdW5jaWwgcHJvdGVjdCB2dWxuZXJhYmxlIG5laWdoYm9ycz9cIicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdDb3JyZWN0aXZlIEd1YXJkcmFpbCcsXG4gICAgICAgICAgICB0ZXh0OiAnTGF1bmNoIGEgcmFwaWQgc2NhbS1hbGVydCBob3RsaW5lIGFuZCByZXF1aXJlIHZlcmlmaWVkIGNhbGxlci9tZWRpYSBwcm92ZW5hbmNlLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTUsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBzYWZldHk6ICsxNCwgcmlnaHRzOiArNiB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdQcmFjdGljYWwgcHJvdGVjdGlvbnMgY2FsbSBhbnhpb3VzIGZhbWlsaWVzIGltbWVkaWF0ZWx5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdFbXBhdGhldGljIExpc3RlbmluZycsXG4gICAgICAgICAgICB0ZXh0OiAnSG9zdCBmcmVlIGZhbWlseSBtZWRpYS1saXRlcmFjeSB3b3Jrc2hvcHMgYXQgZXZlcnkgbmVpZ2hib3Job29kIHNjaG9vbC4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogKzEzLFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgc2FmZXR5OiArMTAsIGVxdWl0eTogKzggfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRW1wb3dlcmluZyBmYW1pbGllcyB3aXRoIG1lZGlhIGxpdGVyYWN5IGlzIGEgaHVnZSBoaXQhJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0RhdGEgJiBFdmlkZW5jZScsXG4gICAgICAgICAgICB0ZXh0OiAnUHVibGlzaCB3ZWVrbHkgdGhyZWF0IHVwZGF0ZXMgYW5kIHJlcXVpcmUgYW4gQXVkaXQgVHJhaWwgZm9yIGFsbCBjaXZpYyB2ZW5kb3JzLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTEsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBzYWZldHk6ICsxMSwgaW5ub3ZhdGlvbjogKzIgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnT3BlbiB0aHJlYXQgdHJhY2tpbmcga2VlcHMgZXZlcnlvbmUgaW5mb3JtZWQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ1J1c2ggdGhlIFZvdGUnLFxuICAgICAgICAgICAgdGV4dDogJ1RlbGwgcmVzaWRlbnRzIGl0IGlzIHRoZWlyIG93biByZXNwb25zaWJpbGl0eSB0byBzcG90IGRlZXBmYWtlcy4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogLTE0LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgc2FmZXR5OiAtNywgZXF1aXR5OiAtNSB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdCbGFtaW5nIGNpdGl6ZW5zIGZvciBzb3BoaXN0aWNhdGVkIHNjYW1zIHNwYXJrcyBvdXRyYWdlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHNwZWFrZXI6ICdPd2VuIFRha2FoYXNoaScsXG4gICAgICAgIHJvbGU6ICdTY2hvb2wgU2FmZXR5IE9mZmljZXInLFxuICAgICAgICBjb25jZXJuOlxuICAgICAgICAgICdcIklmIGEgc3lzdGVtIG1hbGZ1bmN0aW9ucyBkdXJpbmcgc2Nob29sIGhvdXJzLCBob3cgcXVpY2tseSBjYW4gd2UgcGF1c2UgaXQgYW5kIHN3aXRjaCBiYWNrIHRvIG1hbnVhbCBwcm9jZWR1cmVzP1wiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0NvcnJlY3RpdmUgR3VhcmRyYWlsJyxcbiAgICAgICAgICAgIHRleHQ6ICdSZXF1aXJlIG9uZS10YXAgbWFudWFsIG92ZXJyaWRlIHN3aXRjaGVzIGFuZCByZWd1bGFyIHNhZmV0eSBkcmlsbHMuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICsxNixcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IHNhZmV0eTogKzE0LCByaWdodHM6ICs0IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ0NsZWFyIG1hbnVhbCBvdmVycmlkZXMgcmVzdG9yZSBjb25maWRlbmNlIGFjcm9zcyB0aGUgd2hvbGUgaGFsbC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRGF0YSAmIEV2aWRlbmNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdDcmVhdGUgYW4gYXV0b21hdGljIHJvbGxiYWNrIHRyaWdnZXIgd2hlbmV2ZXIgZXJyb3IgcmF0ZXMgZXhjZWVkIDElLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTQsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBzYWZldHk6ICsxMiwgaW5ub3ZhdGlvbjogKzUgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnU21hcnQgZW5naW5lZXJpbmcgdGhyZXNob2xkcyBpbXByZXNzIGJvdGggc3RhZmYgYW5kIHBhcmVudHMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0VtcGF0aGV0aWMgTGlzdGVuaW5nJyxcbiAgICAgICAgICAgIHRleHQ6ICdHdWFyYW50ZWUgc2Nob29sIHN0YWZmIGZ1bGwgYXV0aG9yaXR5IHRvIHBhdXNlIGFueSB0ZWNoIHRoYXQgZmVlbHMgdW5zYWZlLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTIsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBzYWZldHk6ICsxMCwgZXF1aXR5OiArNSB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdUcnVzdGluZyBsb2NhbCBlZHVjYXRvcnMgY2FsbXMgdGhlIHJvb20uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ1J1c2ggdGhlIFZvdGUnLFxuICAgICAgICAgICAgdGV4dDogJ0tlZXAgb3ZlcnJpZGUgY29udHJvbHMgbG9ja2VkIHRvIG91dHNpZGUgdmVuZG9yIGhlYWRxdWFydGVycy4nLFxuICAgICAgICAgICAgdHJ1c3REZWx0YTogLTE1LFxuICAgICAgICAgICAgbWV0ZXJEZWx0YXM6IHsgc2FmZXR5OiAtOCwgcmlnaHRzOiAtNCB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdSZXNpZGVudHMgcmVqZWN0IG91dHNvdXJjaW5nIGxvY2FsIGVtZXJnZW5jeSBjb250cm9sLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICBtaWR0ZXJtOiB7XG4gICAgaWQ6ICdkZWJhdGVfbWlkdGVybScsXG4gICAgdGl0bGU6ICdNaWQtVGVybSBQdWJsaWMgVG93biBIYWxsOiBEZWZlbmQgWW91ciBHdWFyZHJhaWxzJyxcbiAgICByZWFzb246ICdZb3VyIG1ldGVycyBhcmUgYmFsYW5jZWQsIHNvIGNpdGl6ZW5zIGdhdGhlcmVkIGZvciBhIGxpdmUgTWlkLVRlcm0gSGVhcmluZyB0byB0ZXN0IHlvdXIgdHJhZGUtb2ZmcyEnLFxuICAgIHRyaWdnZXJNZXRlcjogJ21pZHRlcm0nLFxuICAgIHJvdW5kczogW1xuICAgICAge1xuICAgICAgICBzcGVha2VyOiAnQW1pbmEgRGlhbGxvJyxcbiAgICAgICAgcm9sZTogJ1N0dWRlbnQgSm91cm5hbGlzdCcsXG4gICAgICAgIGNvbmNlcm46XG4gICAgICAgICAgJ1wiWW91ciBjb3VuY2lsIGhhcyB3YWxrZWQgYSBjYXJlZnVsIGxpbmUgc28gZmFyXHUyMDE0YnV0IHNvbWUgc2F5IGNvbXByb21pc2VzIGFyZSB0b28gc2xvdywgd2hpbGUgb3RoZXJzIGZlYXIgaGlkZGVuIGxvb3Bob2xlcy4gSG93IGRvIHlvdSBkZWZlbmQgeW91ciBiYWxhbmNlP1wiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0VtcGF0aGV0aWMgTGlzdGVuaW5nJyxcbiAgICAgICAgICAgIHRleHQ6ICdFeHBsYWluIHRoYXQgZXZlcnkgZ3VhcmRyYWlsIHByb3RlY3RzIHJlYWwgcGVvcGxlIHdoaWxlIGtlZXBpbmcgaGVscGZ1bCBkb29ycyBvcGVuLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTQsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyByaWdodHM6ICs1LCBlcXVpdHk6ICs1IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ0FtaW5hIGpvdHMgZG93biB5b3VyIHF1b3RlXHUyMDE0c3R1ZGVudHMgcmVzcGVjdCBob25lc3QsIGh1bWFuLWNlbnRlcmVkIHJlYXNvbmluZy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRGF0YSAmIEV2aWRlbmNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdQb2ludCB0byB0aGUgcHVibGljIEF1ZGl0IFRyYWlsIHNob3dpbmcgYm90aCBzYWZldHkgbWV0cmljcyBhbmQgaW5ub3ZhdGlvbiBtaWxlc3RvbmVzLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTUsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBpbm5vdmF0aW9uOiArNSwgc2FmZXR5OiArNSB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdCYWNraW5nIHZhbHVlcyB3aXRoIG9wZW4gbnVtYmVycyBlYXJucyBzdHJvbmcgYXBwbGF1c2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0NvcnJlY3RpdmUgR3VhcmRyYWlsJyxcbiAgICAgICAgICAgIHRleHQ6ICdQcm9wb3NlIGFuIGF1dG9tYXRpYyA2LW1vbnRoIHJldmlldyBjbGF1c2Ugc28gYW55IGxvb3Bob2xlIGdldHMgcGF0Y2hlZCBmYXN0LicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTYsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBzYWZldHk6ICs2LCByaWdodHM6ICs0LCBlcXVpdHk6ICs0IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ1NtYXJ0IGFkYXB0aXZlIGdvdmVybmFuY2UhIFRoZSBhdWRpZW5jZSBsb3ZlcyBidWlsdC1pbiBjaGVja3Vwcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnUnVzaCB0aGUgVm90ZScsXG4gICAgICAgICAgICB0ZXh0OiAnU2F5IHRoZSBjb3VuY2lsIGFscmVhZHkgZGVjaWRlZCBhbmQgcHVibGljIGhlYXJpbmdzIHdhc3RlIHZhbHVhYmxlIHRpbWUuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6IC0xNCxcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IHJpZ2h0czogLTYsIGVxdWl0eTogLTYgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnRGlzbWlzc2luZyBzdHVkZW50IGpvdXJuYWxpc3RzIHF1aWNrbHkgc291cnMgdGhlIG1vb2QuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgc3BlYWtlcjogJ0NhcmxvcyBNZW5kZXonLFxuICAgICAgICByb2xlOiAnTG9jYWwgVGVjaCBNZW50b3InLFxuICAgICAgICBjb25jZXJuOlxuICAgICAgICAgICdcIldoZW4gbmV3IEFJIG9yIGJpb2V0aGljcyBicmVha3Rocm91Z2hzIGFycml2ZSBuZXh0IHllYXIsIGhvdyB3aWxsIG9yZGluYXJ5IGZhbWlsaWVzIGtlZXAgdXAgd2l0aCB0aGUgamFyZ29uP1wiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0NvcnJlY3RpdmUgR3VhcmRyYWlsJyxcbiAgICAgICAgICAgIHRleHQ6ICdNYW5kYXRlIHBsYWluLWxhbmd1YWdlIEtcdTIwMTMxMiBzdW1tYXJpZXMgYW5kIG9wZW4gZ2xvc3NhcmllcyBmb3IgZXZlcnkgZnV0dXJlIGJyaWVmLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTYsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBlcXVpdHk6ICs3LCByaWdodHM6ICs2IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ0NsZWFyIGNpdmljIGxhbmd1YWdlIGVtcG93ZXJzIHN0dWRlbnRzIGFuZCBwYXJlbnRzIHRvZ2V0aGVyIScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzdGFuY2U6ICdEYXRhICYgRXZpZGVuY2UnLFxuICAgICAgICAgICAgdGV4dDogJ1B1Ymxpc2ggaW50ZXJhY3RpdmUgdHJhZGUtb2ZmIHNjb3JlY2FyZHMgc28gY2l0aXplbnMgY2FuIHNlZSBldmVyeSBwcm9zLWFuZC1jb25zIHNoaWZ0LicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTQsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBpbm5vdmF0aW9uOiArNSwgZXF1aXR5OiArNSB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdWaXN1YWwgdHJhbnNwYXJlbmN5IG1ha2VzIGNvbXBsZXggcG9saWN5IGVhc3kgdG8gdW5kZXJzdGFuZC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRW1wYXRoZXRpYyBMaXN0ZW5pbmcnLFxuICAgICAgICAgICAgdGV4dDogJ0hvc3QgcXVhcnRlcmx5IGZhbWlseSB0b3duIGhhbGxzIGluIHNjaG9vbHMgYW5kIGxpYnJhcmllcyBhY3Jvc3MgdGhlIGRpc3RyaWN0LicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTMsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBlcXVpdHk6ICs2LCBzYWZldHk6ICs0IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ05laWdoYm9ycyB3YXJtbHkgYXBwbGF1ZCB0aGUgY29tbWl0bWVudCB0byBsaXN0ZW5pbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ1J1c2ggdGhlIFZvdGUnLFxuICAgICAgICAgICAgdGV4dDogJ0xlYXZlIHRlY2huaWNhbCBydWxlcyB0byBzcGVjaWFsaXN0cyBiZWhpbmQgY2xvc2VkIGRvb3JzLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiAtMTUsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyByaWdodHM6IC02LCBlcXVpdHk6IC03IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ0Nsb3NlZC1kb29yIGRlY2lzaW9ucyB1bmRlcm1pbmUgZGVtb2NyYXRpYyB0cnVzdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzcGVha2VyOiAnRHIuIEhlbGVuIENobycsXG4gICAgICAgIHJvbGU6ICdQdWJsaWMgSGVhbHRoIFJlc2VhcmNoZXInLFxuICAgICAgICBjb25jZXJuOlxuICAgICAgICAgICdcIkFzIHlvdSBoZWFkIGludG8gdGhlIGZpbmFsIHR3byBicmllZnMsIHdoYXQgcHJpbmNpcGxlIHdpbGwgZ3VpZGUgeW91ciB0b3VnaGVzdCB0cmFkZS1vZmY/XCInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnQ29ycmVjdGl2ZSBHdWFyZHJhaWwnLFxuICAgICAgICAgICAgdGV4dDogJ0tlZXAgYWxsIGZvdXIgcGlsbGFyc1x1MjAxNElubm92YXRpb24sIFJpZ2h0cywgRXF1aXR5LCBhbmQgU2FmZXR5XHUyMDE0aW4gYmFsYW5jZSB3aXRoIGh1bWFuIGRpZ25pdHkgZmlyc3QuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICsxNixcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IGlubm92YXRpb246ICs0LCByaWdodHM6ICs0LCBlcXVpdHk6ICs0LCBzYWZldHk6ICs0IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ0EgdW5pZnlpbmcgdmlzaW9uISBQdWJsaWMgVHJ1c3Qgc3VyZ2VzIGFzIHRoZSBjaGFtYmVyIGNoZWVycy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3RhbmNlOiAnRGF0YSAmIEV2aWRlbmNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdUZXN0IGV2ZXJ5IHJ1bGUgd2l0aCByZWFsLXdvcmxkIHBpbG90cyBhbmQgYWRqdXN0IHF1aWNrbHkgd2hlbiBldmlkZW5jZSBjaGFuZ2VzLicsXG4gICAgICAgICAgICB0cnVzdERlbHRhOiArMTMsXG4gICAgICAgICAgICBtZXRlckRlbHRhczogeyBpbm5vdmF0aW9uOiArNiwgc2FmZXR5OiArNSB9LFxuICAgICAgICAgICAgZmVlZGJhY2s6ICdFdmlkZW5jZS1kcml2ZW4gbGVhZGVyc2hpcCBlYXJucyB0aG91Z2h0ZnVsIG5vZHMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ0VtcGF0aGV0aWMgTGlzdGVuaW5nJyxcbiAgICAgICAgICAgIHRleHQ6ICdMaXN0ZW4gZmlyc3QgdG8gdGhlIGNvbW11bml0aWVzIG1vc3QgYWZmZWN0ZWQgYmVmb3JlIHNpZ25pbmcgYW55IHRyZWF0eSBjbGF1c2UuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6ICsxNCxcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IGVxdWl0eTogKzcsIHJpZ2h0czogKzUgfSxcbiAgICAgICAgICAgIGZlZWRiYWNrOiAnQ29tbXVuaXR5LWZpcnN0IGVtcGF0aHkgcmVzb25hdGVzIGRlZXBseSBhY3Jvc3MgdGhlIHJvb20uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHN0YW5jZTogJ1J1c2ggdGhlIFZvdGUnLFxuICAgICAgICAgICAgdGV4dDogJ1ByaW9yaXRpemUgc3BlZWQgYWJvdmUgZXZlcnl0aGluZyBlbHNlIGFuZCBmaXggbWlzdGFrZXMgbGF0ZXIuJyxcbiAgICAgICAgICAgIHRydXN0RGVsdGE6IC0xNCxcbiAgICAgICAgICAgIG1ldGVyRGVsdGFzOiB7IGlubm92YXRpb246ICs0LCBzYWZldHk6IC04LCByaWdodHM6IC02IH0sXG4gICAgICAgICAgICBmZWVkYmFjazogJ1RoZSBjcm93ZCBncm9hbnNcdTIwMTRcIm1vdmUgZmFzdCBhbmQgYnJlYWsgdGhpbmdzXCIgZG9lc25cdTIwMTl0IGZpdCBodW1hbiBsaXZlcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG59O1xuIiwgImltcG9ydCB0eXBlIHsgR2xvc3NhcnlFbnRyeSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0VOVFJJRVM6IEdsb3NzYXJ5RW50cnlbXSA9IFtcbiAge1xuICAgIHRlcm06ICdCaW9tZXRyaWMgRGF0YScsXG4gICAgcGxhaW5UaXRsZTogJ0Jpb21ldHJpYyBEYXRhIChCb2R5LUJhc2VkIElEKScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdVbmlxdWUgcGh5c2ljYWwgdHJhaXRzXHUyMDE0bGlrZSB5b3VyIGZhY2Ugc2hhcGUsIGZpbmdlcnByaW50cywgb3Igdm9pY2VwcmludFx1MjAxNHVzZWQgYnkgY29tcHV0ZXJzIHRvIHJlY29nbml6ZSB3aG8geW91IGFyZS4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnVW5saWtlIGEgcGFzc3dvcmQsIHlvdSBjYW5ub3QgcmVzZXQgeW91ciBmYWNlIG9yIGZpbmdlcnByaW50IGlmIGEgZGF0YWJhc2UgZ2V0cyBsZWFrZWQuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdJbmZvcm1lZCBDb25zZW50JyxcbiAgICBwbGFpblRpdGxlOiAnSW5mb3JtZWQgQ29uc2VudCAoQ2xlYXIgUGVybWlzc2lvbiknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnU2F5aW5nIFwieWVzXCIgb25seSBhZnRlciBzb21lb25lIGV4cGxhaW5zXHUyMDE0aW4gcGxhaW4gd29yZHNcdTIwMTR3aGF0IGRhdGEgdGhleSBjb2xsZWN0LCB3aHkgdGhleSBuZWVkIGl0LCBhbmQgd2hhdCBoYXBwZW5zIGlmIHlvdSBzYXkgXCJuby5cIicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdBIHNjaG9vbCBmb3JtIHRoYXQgY2xlYXJseSBhc2tzIHBhcmVudHMgYW5kIHN0dWRlbnRzIGJlZm9yZSB0dXJuaW5nIG9uIGEgbmV3IGNhbWVyYSBmZWF0dXJlLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQWxnb3JpdGhtaWMgQmlhcycsXG4gICAgcGxhaW5UaXRsZTogJ0FsZ29yaXRobWljIEJpYXMgKFVuZmFpciBDb21wdXRlciBQYXR0ZXJucyknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnV2hlbiBhIGNvbXB1dGVyIHByb2dyYW0gdHJlYXRzIHNvbWUgZ3JvdXBzIG9mIHBlb3BsZSBsZXNzIGZhaXJseSBiZWNhdXNlIGl0IGxlYXJuZWQgZnJvbSBpbmNvbXBsZXRlIG9yIGxvcHNpZGVkIHBhc3QgZXhhbXBsZXMuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0EgZmFjZSBzY2FubmVyIHRyYWluZWQgbW9zdGx5IG9uIGFkdWx0IGZhY2VzIHRoYXQgbWFrZXMgbW9yZSBtaXN0YWtlcyBvbiBraWRzIG9yIGRhcmtlciBza2luIHRvbmVzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnU3ludGhldGljIE1lZGlhJyxcbiAgICBwbGFpblRpdGxlOiAnU3ludGhldGljIE1lZGlhIChBSS1NYWRlIEF1ZGlvIG9yIFZpZGVvKScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdWb2ljZXMsIHBob3Rvcywgb3IgdmlkZW9zIGNyZWF0ZWQgb3IgZWRpdGVkIGJ5IEFJIHJhdGhlciB0aGFuIHJlY29yZGVkIGRpcmVjdGx5IGZyb20gYSByZWFsIHBlcnNvbi4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnQW4gQUkgdm9pY2UgY2xvbmUgdGhhdCBjYW4gcmVhZCBhIGJvb2sgYWxvdWRcdTIwMTRvciBwcmV0ZW5kIHRvIGJlIGEgcHJpbmNpcGFsIG1ha2luZyBhIGZha2UgYW5ub3VuY2VtZW50LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnR2VuZXRpYyBTY3JlZW5pbmcnLFxuICAgIHBsYWluVGl0bGU6ICdHZW5ldGljIFNjcmVlbmluZyAoRE5BIEhlYWx0aCBDaGVjayknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnVGVzdGluZyBhIHRpbnkgc2FsaXZhIG9yIGJsb29kIHNhbXBsZSB0byBsb29rIGZvciBpbmhlcml0ZWQgaGVhbHRoIGNsdWVzIHdyaXR0ZW4gaW4gYSBwZXJzb25cdTIwMTlzIEROQS4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnU3BvdHRpbmcgYSB0cmVhdGFibGUgaGVhcnQgY29uZGl0aW9uIGVhcmx5IHNvIGRvY3RvcnMgY2FuIGtlZXAgYSBzdHVkZW50IGF0aGxldGUgc2FmZS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0RhdGEgQnJva2VyJyxcbiAgICBwbGFpblRpdGxlOiAnRGF0YSBCcm9rZXIgKEluZm9ybWF0aW9uIFJlc2VsbGVyKScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIGNvbXBhbnkgdGhhdCBjb2xsZWN0cyBwZXJzb25hbCBpbmZvcm1hdGlvbiBmcm9tIGFwcHMgb3IgcmVjb3JkcyBhbmQgc2VsbHMgaXQgdG8gYWR2ZXJ0aXNlcnMsIGluc3VyZXJzLCBvciBvdGhlciBvcmdhbml6YXRpb25zLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdXaGVuIGhlYWx0aC1hcHAgcXVpeiBhbnN3ZXJzIGdldCBzb2xkIHRvIG91dHNpZGUgbWFya2V0aW5nIGNvbXBhbmllcyB3aXRob3V0IHVzZXJzIHJlYWxpemluZyBpdC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0h1bWFuLWluLXRoZS1Mb29wJyxcbiAgICBwbGFpblRpdGxlOiAnSHVtYW4taW4tdGhlLUxvb3AgKFJlYWwgUGVyc29uIFJldmlldyknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBzYWZldHkgcnVsZSByZXF1aXJpbmcgYSB0cmFpbmVkIHBlcnNvbiB0byBjaGVjayBhbmQgYXBwcm92ZSBpbXBvcnRhbnQgQUkgZGVjaXNpb25zIGJlZm9yZSB0aGV5IGFmZmVjdCBzb21lb25lXHUyMDE5cyBsaWZlLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdBIGhpcmluZyBtYW5hZ2VyIHJlYWRpbmcgYW4gYXBwbGljYXRpb24gdGhlbXNlbHZlcyBpbnN0ZWFkIG9mIGxldHRpbmcgc29mdHdhcmUgcmVqZWN0IGl0IGF1dG9tYXRpY2FsbHkuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdBdWRpdCBUcmFpbCcsXG4gICAgcGxhaW5UaXRsZTogJ0F1ZGl0IFRyYWlsIChBY2NvdW50YWJpbGl0eSBMb2cpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgdGFtcGVyLXByb29mIHJlY29yZCBzaG93aW5nIHdobyB1c2VkIGEgdGVjaCBzeXN0ZW0sIHdoZW4gdGhleSB1c2VkIGl0LCBhbmQgd2h5XHUyMDE0c28gbWlzdGFrZXMgY2FuIGJlIGNhdWdodCBhbmQgZml4ZWQuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0ZsaWdodCBsb2dzIGZvciBlbWVyZ2VuY3kgZHJvbmVzIHNvIHJlc2lkZW50cyBjYW4gdmVyaWZ5IGNhbWVyYXMgd2VyZSBvbmx5IG9uIGR1cmluZyBhY3R1YWwgcmVzY3Vlcy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1ByaXZhY3kgSW1wYWN0IEFzc2Vzc21lbnQnLFxuICAgIHBsYWluVGl0bGU6ICdQcml2YWN5IEltcGFjdCBBc3Nlc3NtZW50IChTYWZldHkgQ2hlY2sgQmVmb3JlIExhdW5jaCknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBzdHJ1Y3R1cmVkIGNoZWNrbGlzdCB0ZWFtcyBmaWxsIG91dCBiZWZvcmUgbGF1bmNoaW5nIGEgbmV3IHRlY2hub2xvZ3kgdG8gc3BvdCBwcml2YWN5IHJpc2tzIGFuZCBmaXggdGhlbSBlYXJseS4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnQ2hlY2tpbmcgaG93IGxvbmcgaG9zcGl0YWwgRE5BIHJlY29yZHMgYXJlIHN0b3JlZCBhbmQgd2hvIGhhcyB0aGUgZW5jcnlwdGlvbiBrZXkuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdQdWJsaWMgQ29tbWVudCBQZXJpb2QnLFxuICAgIHBsYWluVGl0bGU6ICdQdWJsaWMgQ29tbWVudCBQZXJpb2QgKENvbW11bml0eSBMaXN0ZW5pbmcgV2luZG93KScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBbiBvZmZpY2lhbCB0aW1lIHdoZW4gc3R1ZGVudHMsIGZhbWlsaWVzLCBhbmQgbmVpZ2hib3JzIGNhbiByZWFkIGEgZHJhZnQgcnVsZSBhbmQgc3VnZ2VzdCBjaGFuZ2VzIGJlZm9yZSBsZWFkZXJzIHZvdGUuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0EgY2l0eSBjb3VuY2lsIHBvc3RpbmcgYSBkcmFmdCBoaXJpbmctQUkgcnVsZSBvbmxpbmUgZm9yIDMwIGRheXMgc28gbG9jYWwgd29ya2VycyBjYW4gc2hhcmUgY29uY2VybnMuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdBdXRvbm9tb3VzIFN5c3RlbScsXG4gICAgcGxhaW5UaXRsZTogJ0F1dG9ub21vdXMgU3lzdGVtIChTZWxmLVN0ZWVyaW5nIFRlY2gpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgbWFjaGluZSBvciBzb2Z0d2FyZSB0aGF0IHVzZXMgc2Vuc29ycyBhbmQgcnVsZXMgdG8gbmF2aWdhdGUgb3IgYWN0IG9uIGl0cyBvd24gd2l0aG91dCBhIGh1bWFuIHN0ZWVyaW5nIGV2ZXJ5IHNlY29uZC4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnQSBtZWRpY2FsIGRlbGl2ZXJ5IGRyb25lIHRoYXQgY2hhcnRzIGEgc2FmZSBwYXRoIGFyb3VuZCB0cmVlcyBhbmQgYnVpbGRpbmdzIHRvIGRlbGl2ZXIgYSBkZWZpYnJpbGxhdG9yLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZmluZEdsb3NzYXJ5RW50cnkodGVybTogc3RyaW5nKTogR2xvc3NhcnlFbnRyeSB8IHVuZGVmaW5lZCB7XG4gIGNvbnN0IGxvd2VyID0gdGVybS50b0xvd2VyQ2FzZSgpO1xuICByZXR1cm4gR0xPU1NBUllfRU5UUklFUy5maW5kKChnKSA9PiBnLnRlcm0udG9Mb3dlckNhc2UoKSA9PT0gbG93ZXIpO1xufVxuXG4vKipcbiAqIFdyYXBzIGtub3duIHBsYWluLWxhbmd1YWdlIGdsb3NzYXJ5IHRlcm1zIGluIGNsaWNrYWJsZSA8YnV0dG9uIGNsYXNzPVwidGVybS1saW5rXCI+IGVsZW1lbnRzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gbGlua0dsb3NzYXJ5VGVybXModGV4dDogc3RyaW5nKTogc3RyaW5nIHtcbiAgbGV0IGh0bWwgPSBlc2NhcGVIdG1sKHRleHQpO1xuICAvLyBTb3J0IGxvbmdlc3QgZmlyc3Qgc28gbXVsdGktd29yZCB0ZXJtcyBtYXRjaCBiZWZvcmUgc3Vic3RyaW5nc1xuICBjb25zdCBzb3J0ZWQgPSBbLi4uR0xPU1NBUllfRU5UUklFU10uc29ydCgoYSwgYikgPT4gYi50ZXJtLmxlbmd0aCAtIGEudGVybS5sZW5ndGgpO1xuICBmb3IgKGNvbnN0IGVudHJ5IG9mIHNvcnRlZCkge1xuICAgIGNvbnN0IGVzY2FwZWQgPSBlbnRyeS50ZXJtLnJlcGxhY2UoL1suKis/XiR7fSgpfFtcXF1cXFxcXS9nLCAnXFxcXCQmJyk7XG4gICAgY29uc3QgcmVnZXggPSBuZXcgUmVnRXhwKGBcXFxcYigke2VzY2FwZWR9KVxcXFxiYCwgJ2dpJyk7XG4gICAgaHRtbCA9IGh0bWwucmVwbGFjZShcbiAgICAgIHJlZ2V4LFxuICAgICAgYDxzcGFuIHJvbGU9XCJidXR0b25cIiB0YWJpbmRleD1cIjBcIiBjbGFzcz1cInRlcm0tbGluayBpbnRlcmFjdGl2ZVwiIGRhdGEtdGVybT1cIiR7ZXNjYXBlSHRtbChlbnRyeS50ZXJtKX1cIiB0aXRsZT1cIlRhcCBmb3IgcGxhaW4tbGFuZ3VhZ2UgZGVmaW5pdGlvblwiPiQxPC9zcGFuPmAsXG4gICAgKTtcbiAgfVxuICByZXR1cm4gaHRtbDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGVzY2FwZUh0bWwoc3RyOiBzdHJpbmcpOiBzdHJpbmcge1xuICByZXR1cm4gc3RyXG4gICAgLnJlcGxhY2UoLyYvZywgJyZhbXA7JylcbiAgICAucmVwbGFjZSgvPC9nLCAnJmx0OycpXG4gICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgIC5yZXBsYWNlKC9cIi9nLCAnJnF1b3Q7Jyk7XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IEFEVklTT1JTLCBNRVRFUl9NRVRBLCBQT0xJQ1lfQlJJRUZTIH0gZnJvbSAnLi4vZGF0YS9icmllZnMnO1xuaW1wb3J0IHsgREVCQVRFX1NDRU5BUklPUyB9IGZyb20gJy4uL2RhdGEvZGViYXRlcyc7XG5pbXBvcnQgeyBlc2NhcGVIdG1sLCBmaW5kR2xvc3NhcnlFbnRyeSwgR0xPU1NBUllfRU5UUklFUywgbGlua0dsb3NzYXJ5VGVybXMgfSBmcm9tICcuLi9kYXRhL2dsb3NzYXJ5JztcbmltcG9ydCB0eXBlIHtcbiAgQWR2aXNvcklkLFxuICBEZWJhdGVTY2VuYXJpbyxcbiAgRGVjaXNpb25SZWNvcmQsXG4gIEdhbWVTY3JlZW4sXG4gIExpZmV0aW1lUmVjb3JkcyxcbiAgTWV0ZXJLZXksXG4gIE1ldGVyU3RhdGUsXG4gIFBvbGljeUJyaWVmLFxuICBTYXZlZFJ1blN0YXRlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IE1FVEVSX0tFWVM6IE1ldGVyS2V5W10gPSBbJ2lubm92YXRpb24nLCAncmlnaHRzJywgJ2VxdWl0eScsICdzYWZldHknXTtcbmNvbnN0IEhFQUxUSFlfTUlOID0gMjU7XG5jb25zdCBIRUFMVEhZX01BWCA9IDg1O1xuY29uc3QgREVCQVRFX1JPVU5EX1NFQ09ORFMgPSAxNTtcblxuaW50ZXJmYWNlIFR1dG9yaWFsU3RlcCB7XG4gIGV5ZWJyb3c6IHN0cmluZztcbiAgdGl0bGU6IHN0cmluZztcbiAgYm9keTogc3RyaW5nO1xufVxuXG5jb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICBleWVicm93OiAnT25ib2FyZGluZyBcdTIwMjIgU3RlcCAxIG9mIDQnLFxuICAgIHRpdGxlOiAnV2VsY29tZSwgQ291bmNpbCBDaGFpciEnLFxuICAgIGJvZHk6ICdUZWNobm9sb2d5IG1vdmVzIGZhc3RlciB0aGFuIGxhd3MuIEFjcm9zcyA1IGVtZXJnaW5nLXRlY2ggcG9saWN5IGJyaWVmcywgeW91IHdpbGwgY3JhZnQgcHJhY3RpY2FsIGd1YXJkcmFpbHNcdTIwMTRwcm90ZWN0aW5nIGh1bWFuIGRpZ25pdHkgd2l0aG91dCBibG9ja2luZyBsaWZlLXNhdmluZyBpbm5vdmF0aW9uLicsXG4gIH0sXG4gIHtcbiAgICBleWVicm93OiAnT25ib2FyZGluZyBcdTIwMjIgU3RlcCAyIG9mIDQnLFxuICAgIHRpdGxlOiAnV2F0Y2ggdGhlIEZvdXIgRXRoaWNhbCBCYWxhbmNlIE1ldGVycycsXG4gICAgYm9keTogJ0F0IHRoZSB0b3Agb2YgeW91ciBzY3JlZW4gYXJlIDQgc3luY2hyb25pemVkIG1ldGVyczogSW5ub3ZhdGlvbiBTcGVlZCwgSW5kaXZpZHVhbCBSaWdodHMsIEVxdWl0eSwgYW5kIFNhZmV0eS4gS2VlcCBhbGwgZm91ciBpbnNpZGUgdGhlIGRhc2hlZCAyNSVcdTIwMTM4NSUgSGVhbHRoeSBab25lLicsXG4gIH0sXG4gIHtcbiAgICBleWVicm93OiAnT25ib2FyZGluZyBcdTIwMjIgU3RlcCAzIG9mIDQnLFxuICAgIHRpdGxlOiAnQ29uc3VsdCBBZHZpc29ycyAmIFByZXZpZXcgVHJhZGUtT2ZmcycsXG4gICAgYm9keTogJ1RhcCBhbnkgb2YgdGhlIDQgbXVsdGlkaXNjaXBsaW5hcnkgYWR2aXNvcnMgdG8gaGVhciB0aGVpciBwZXJzcGVjdGl2ZS4gSG92ZXIgb3IgdGFwIGEgUG9saWN5IENsYXVzZSB0byBwcmV2aWV3IGhvdyBpdCBzaGlmdHMgYWxsIGZvdXIgbWV0ZXJzIGJlZm9yZSB5b3UgcmF0aWZ5LiBUYXAgYW55IGRvdHRlZCBibHVlIHdvcmQgZm9yIGEgUGxhaW4tTGFuZ3VhZ2UgRGVmaW5pdGlvbiEnLFxuICB9LFxuICB7XG4gICAgZXllYnJvdzogJ09uYm9hcmRpbmcgXHUyMDIyIFN0ZXAgNCBvZiA0JyxcbiAgICB0aXRsZTogJ0NpdmljIFRvb2xzICYgVG93biBIYWxsIERlYmF0ZXMnLFxuICAgIGJvZHk6ICdFYWNoIGJyaWVmIHVubG9ja3MgYSByZWFsaXN0aWMgZ292ZXJuYW5jZSB0b29sIChsaWtlIENvbnNlbnQgQ2hlY2tsaXN0cyBhbmQgSW1wYWN0IEFzc2Vzc21lbnRzKS4gSWYgYW55IG1ldGVyIGRyaWZ0cyBvdXRzaWRlIDI1JVx1MjAxMzg1JSwgYW4gRW1lcmdlbmN5IFRvd24gSGFsbCBEZWJhdGUgYmVnaW5zXHUyMDE0dXNlIHRoZSB0aW1lZCBSZXNwb25zZSBXaGVlbCB0byBjYWxtIGNpdGl6ZW5zIGFuZCByZXN0b3JlIGJhbGFuY2UhJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ291bmNpbEV2ZW50cyB7XG4gIG1ldGVyc0NoYW5nZWQ6IFtNZXRlclN0YXRlXTtcbiAgYWR2aXNvclNlbGVjdGVkOiBbQWR2aXNvcklkXTtcbiAgYWxlcnRNb2RlQ2hhbmdlZDogW2Jvb2xlYW5dO1xuICBnYXZlbFB1bHNlOiBbbnVtYmVyXTtcbiAgc2Z4OiBbJ2NsaWNrJyB8ICdtZXRlcl91cCcgfCAnbWV0ZXJfZG93bicgfCAnZ2F2ZWwnIHwgJ2FsZXJ0JyB8ICdjaGltZScgfCAndGljaycgfCAncmF0aWZ5J107XG4gIGJnbU1vZGU6IFsnY291bmNpbCcgfCAnZGViYXRlJ107XG4gIHVubG9ja0F1ZGlvOiBbJ2NvdW5jaWwnIHwgJ2RlYmF0ZSddO1xuICB0b2dnbGVNdXRlOiBbXTtcbiAgc2F2ZUNoZWNrcG9pbnQ6IFtTYXZlZFJ1blN0YXRlXTtcbiAgY2xlYXJTYXZlOiBbXTtcbiAgcmVjb3JkTGlmZXRpbWU6IFtMaWZldGltZVJlY29yZHNdO1xufVxuXG5leHBvcnQgY2xhc3MgQ291bmNpbFVJIGV4dGVuZHMgRXZlbnRFbWl0dGVyPENvdW5jaWxFdmVudHM+IHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIGJyaWVmSW5kZXggPSAwO1xuICBwcml2YXRlIG1ldGVyczogTWV0ZXJTdGF0ZSA9IHsgaW5ub3ZhdGlvbjogNTUsIHJpZ2h0czogNTUsIGVxdWl0eTogNTUsIHNhZmV0eTogNTUgfTtcbiAgcHJpdmF0ZSBwdWJsaWNUcnVzdCA9IDc1O1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBkZWNpc2lvbnM6IERlY2lzaW9uUmVjb3JkW10gPSBbXTtcbiAgcHJpdmF0ZSBzZWVuV2l6YXJkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIG1pZHRlcm1Eb25lID0gZmFsc2U7XG4gIHByaXZhdGUgdHV0b3JpYWxDb21wbGV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwO1xuXG4gIHByaXZhdGUgYWN0aXZlQWR2aXNvcjogQWR2aXNvcklkID0gJ2V0aGljaXN0JztcbiAgcHJpdmF0ZSBzZWxlY3RlZENsYXVzZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcmVkQ2xhdXNlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlbGVjdGVkVG9vbElkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gIC8vIERlYmF0ZSBzdGF0ZVxuICBwcml2YXRlIGFjdGl2ZURlYmF0ZTogRGViYXRlU2NlbmFyaW8gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkZWJhdGVSb3VuZEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBkZWJhdGVUaW1lTGVmdCA9IERFQkFURV9ST1VORF9TRUNPTkRTO1xuICBwcml2YXRlIGRlYmF0ZUxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIGRlYmF0ZUZlZWRiYWNrID0gJyc7XG4gIHByaXZhdGUgbGFzdFRpY2tXaG9sZSA9IERFQkFURV9ST1VORF9TRUNPTkRTO1xuXG4gIC8vIE1vZGFsIHN0YXRlXG4gIHByaXZhdGUgd2l6YXJkUXVldWU6IEFycmF5PHsgZXllYnJvdzogc3RyaW5nOyB0aXRsZTogc3RyaW5nOyBib2R5OiBzdHJpbmcgfT4gPSBbXTtcbiAgcHJpdmF0ZSBhY3RpdmVXaXphcmQ6IHsgZXllYnJvdzogc3RyaW5nOyB0aXRsZTogc3RyaW5nOyBib2R5OiBzdHJpbmcgfSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGdsb3NzYXJ5T3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIGZvY3VzZWRHbG9zc2FyeVRlcm06IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFBlcnNpc3RlbmNlXG4gIHByaXZhdGUgc2F2ZWRSdW46IFNhdmVkUnVuU3RhdGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsaWZldGltZTogTGlmZXRpbWVSZWNvcmRzID0geyBiZXN0U2NvcmU6IDAsIGJlc3RSYXRpbmc6ICdOb25lIFlldCcsIGNvbXBsZXRlZFRlcm1zOiAwIH07XG4gIHByaXZhdGUgaXNNdXRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIENhY2hlZCBET00gcmVmc1xuICBwcml2YXRlIGh1ZFRvcCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJyaWVmU2hlbGwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkZWJhdGVPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxCYWNrZHJvcCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0QmFubmVyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQpIHtcbiAgICBzdXBlcigpO1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgZm9yIChjb25zdCBhZHYgb2YgQURWSVNPUlMpIHtcbiAgICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgICAgaW1nLnNyYyA9IGFkdi5pbWFnZVBhdGg7XG4gICAgfVxuICAgIHRoaXMuYnVpbGRTaGVsbERPTSgpO1xuICAgIHRoaXMuYmluZEdsb2JhbEtleXMoKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHVibGljIGh5ZHJhdGVQZXJzaXN0ZW5jZShzYXZlZDogU2F2ZWRSdW5TdGF0ZSB8IG51bGwsIGxpZmV0aW1lOiBMaWZldGltZVJlY29yZHMsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zYXZlZFJ1biA9IHNhdmVkICYmIHNhdmVkLmJyaWVmSW5kZXggPCBQT0xJQ1lfQlJJRUZTLmxlbmd0aCA/IHNhdmVkIDogbnVsbDtcbiAgICB0aGlzLmxpZmV0aW1lID0gbGlmZXRpbWU7XG4gICAgdGhpcy5pc011dGVkID0gbXV0ZWQ7XG4gICAgdGhpcy5yZW5kZXJUaXRsZSgpO1xuICAgIHRoaXMucmVuZGVySHVkVG9wKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWRTdGF0ZShtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaXNNdXRlZCA9IG11dGVkO1xuICAgIHRoaXMucmVuZGVySHVkVG9wKCk7XG4gICAgdGhpcy5yZW5kZXJUaXRsZSgpO1xuICB9XG5cbiAgcHVibGljIGdldFNjcmVlbigpOiBHYW1lU2NyZWVuIHtcbiAgICByZXR1cm4gdGhpcy5zY3JlZW47XG4gIH1cblxuICBwdWJsaWMgZ2V0UHVibGljU3RhdGUoKSB7XG4gICAgY29uc3QgaW5IZWFsdGh5Wm9uZSA9IE1FVEVSX0tFWVMuZXZlcnkoXG4gICAgICAoaykgPT4gdGhpcy5tZXRlcnNba10gPj0gSEVBTFRIWV9NSU4gJiYgdGhpcy5tZXRlcnNba10gPD0gSEVBTFRIWV9NQVgsXG4gICAgKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGguY2VpbCh0aGlzLnB1YmxpY1RydXN0IC8gMjUpKSxcbiAgICAgIGJyaWVmSW5kZXg6IHRoaXMuYnJpZWZJbmRleCxcbiAgICAgIG1ldGVyczogeyAuLi50aGlzLm1ldGVycyB9LFxuICAgICAgcHVibGljVHJ1c3Q6IHRoaXMucHVibGljVHJ1c3QsXG4gICAgICBpbkhlYWx0aHlab25lLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGNoYWlyTmFtZTogJ0NvdW5jaWwgQ2hhaXInLFxuICAgICAgICBkZWNpc2lvbnNNYWRlOiB0aGlzLmRlY2lzaW9ucy5sZW5ndGgsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3RGb3JTYXZlKCk6IFNhdmVkUnVuU3RhdGUge1xuICAgIHJldHVybiB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgYnJpZWZJbmRleDogdGhpcy5icmllZkluZGV4LFxuICAgICAgbWV0ZXJzOiB7IC4uLnRoaXMubWV0ZXJzIH0sXG4gICAgICBwdWJsaWNUcnVzdDogdGhpcy5wdWJsaWNUcnVzdCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgZGVjaXNpb25zOiBbLi4udGhpcy5kZWNpc2lvbnNdLFxuICAgICAgc2VlbldpemFyZHM6IEFycmF5LmZyb20odGhpcy5zZWVuV2l6YXJkcyksXG4gICAgICBtaWR0ZXJtRG9uZTogdGhpcy5taWR0ZXJtRG9uZSxcbiAgICAgIHR1dG9yaWFsQ29tcGxldGVkOiB0aGlzLnR1dG9yaWFsQ29tcGxldGVkLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHA7XG4gIH1cblxuICAvKipcbiAgICogQWR2YW5jZXMgcmVhbC10aW1lIGRlYmF0ZSB0aW1lciAoY2FsbGVkIGZyb20gckFGIGxvb3AgYW5kIHdpbmRvdy5nYW1lLnNpbSkuXG4gICAqL1xuICBwdWJsaWMgdGljayhkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ2RlYmF0ZScgfHwgIXRoaXMuYWN0aXZlRGViYXRlIHx8IHRoaXMuZGViYXRlTG9ja2VkIHx8IHRoaXMuYWN0aXZlV2l6YXJkIHx8IHRoaXMuZ2xvc3NhcnlPcGVuKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5kZWJhdGVUaW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMuZGViYXRlVGltZUxlZnQgLSBkdFNlY29uZHMpO1xuICAgIGNvbnN0IHdob2xlID0gTWF0aC5jZWlsKHRoaXMuZGViYXRlVGltZUxlZnQpO1xuICAgIGlmICh3aG9sZSAhPT0gdGhpcy5sYXN0VGlja1dob2xlICYmIHdob2xlID4gMCAmJiB3aG9sZSA8PSA1KSB7XG4gICAgICB0aGlzLmxhc3RUaWNrV2hvbGUgPSB3aG9sZTtcbiAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ3RpY2snKTtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVEZWJhdGVUaW1lckRPTSgpO1xuXG4gICAgaWYgKHRoaXMuZGViYXRlVGltZUxlZnQgPD0gMCkge1xuICAgICAgdGhpcy5oYW5kbGVEZWJhdGVUaW1lb3V0KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3R2FtZShza2lwVHV0b3JpYWwgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuZW1pdCgndW5sb2NrQXVkaW8nLCAnY291bmNpbCcpO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2dhdmVsJyk7XG4gICAgdGhpcy5lbWl0KCdjbGVhclNhdmUnKTtcbiAgICB0aGlzLnNhdmVkUnVuID0gbnVsbDtcblxuICAgIHRoaXMuYnJpZWZJbmRleCA9IDA7XG4gICAgdGhpcy5tZXRlcnMgPSB7IGlubm92YXRpb246IDU1LCByaWdodHM6IDU1LCBlcXVpdHk6IDU1LCBzYWZldHk6IDU1IH07XG4gICAgdGhpcy5wdWJsaWNUcnVzdCA9IDc1O1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuZGVjaXNpb25zID0gW107XG4gICAgdGhpcy5zZWVuV2l6YXJkcy5jbGVhcigpO1xuICAgIHRoaXMubWlkdGVybURvbmUgPSBmYWxzZTtcbiAgICB0aGlzLnNlbGVjdGVkQ2xhdXNlSWQgPSBudWxsO1xuICAgIHRoaXMuaG92ZXJlZENsYXVzZUlkID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkVG9vbElkcy5jbGVhcigpO1xuICAgIHRoaXMuYWN0aXZlQWR2aXNvciA9ICdldGhpY2lzdCc7XG4gICAgdGhpcy5hY3RpdmVEZWJhdGUgPSBudWxsO1xuICAgIHRoaXMuYWN0aXZlV2l6YXJkID0gbnVsbDtcbiAgICB0aGlzLndpemFyZFF1ZXVlID0gW107XG4gICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBmYWxzZTtcblxuICAgIHRoaXMuZW1pdCgnbWV0ZXJzQ2hhbmdlZCcsIHsgLi4udGhpcy5tZXRlcnMgfSk7XG4gICAgdGhpcy5lbWl0KCdhZHZpc29yU2VsZWN0ZWQnLCB0aGlzLmFjdGl2ZUFkdmlzb3IpO1xuICAgIHRoaXMuZW1pdCgnYWxlcnRNb2RlQ2hhbmdlZCcsIGZhbHNlKTtcbiAgICB0aGlzLmVtaXQoJ2dhdmVsUHVsc2UnLCAweGU2YzE2Yyk7XG5cbiAgICBpZiAoIXNraXBUdXRvcmlhbCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAndHV0b3JpYWwnO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgdGhpcy5xdWV1ZUJyaWVmV2l6YXJkSWZOZWVkZWQoKTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgfVxuXG4gIHB1YmxpYyBjb250aW51ZVNhdmVkR2FtZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2F2ZWRSdW4pIHtcbiAgICAgIHRoaXMuc3RhcnROZXdHYW1lKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5lbWl0KCd1bmxvY2tBdWRpbycsICdjb3VuY2lsJyk7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnZ2F2ZWwnKTtcblxuICAgIHRoaXMuYnJpZWZJbmRleCA9IE1hdGgubWluKHRoaXMuc2F2ZWRSdW4uYnJpZWZJbmRleCwgUE9MSUNZX0JSSUVGUy5sZW5ndGggLSAxKTtcbiAgICB0aGlzLm1ldGVycyA9IHsgLi4udGhpcy5zYXZlZFJ1bi5tZXRlcnMgfTtcbiAgICB0aGlzLnB1YmxpY1RydXN0ID0gdGhpcy5zYXZlZFJ1bi5wdWJsaWNUcnVzdDtcbiAgICB0aGlzLnNjb3JlID0gdGhpcy5zYXZlZFJ1bi5zY29yZTtcbiAgICB0aGlzLmRlY2lzaW9ucyA9IFsuLi50aGlzLnNhdmVkUnVuLmRlY2lzaW9uc107XG4gICAgdGhpcy5zZWVuV2l6YXJkcyA9IG5ldyBTZXQodGhpcy5zYXZlZFJ1bi5zZWVuV2l6YXJkcyk7XG4gICAgdGhpcy5taWR0ZXJtRG9uZSA9IHRoaXMuc2F2ZWRSdW4ubWlkdGVybURvbmU7XG4gICAgdGhpcy50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgdGhpcy5zZWxlY3RlZENsYXVzZUlkID0gbnVsbDtcbiAgICB0aGlzLmhvdmVyZWRDbGF1c2VJZCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFRvb2xJZHMuY2xlYXIoKTtcbiAgICB0aGlzLmFjdGl2ZUFkdmlzb3IgPSAnZXRoaWNpc3QnO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuXG4gICAgdGhpcy5lbWl0KCdtZXRlcnNDaGFuZ2VkJywgeyAuLi50aGlzLm1ldGVycyB9KTtcbiAgICB0aGlzLmVtaXQoJ2Fkdmlzb3JTZWxlY3RlZCcsIHRoaXMuYWN0aXZlQWR2aXNvcik7XG4gICAgdGhpcy5lbWl0KCdhbGVydE1vZGVDaGFuZ2VkJywgZmFsc2UpO1xuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckVtZXJnZW5jeURlYmF0ZShrZXk6IE1ldGVyS2V5IHwgJ21pZHRlcm0nKTogdm9pZCB7XG4gICAgY29uc3Qgc2NlbmFyaW8gPSBERUJBVEVfU0NFTkFSSU9TW2tleV07XG4gICAgdGhpcy5hY3RpdmVEZWJhdGUgPSBzY2VuYXJpbztcbiAgICB0aGlzLmRlYmF0ZVJvdW5kSW5kZXggPSAwO1xuICAgIHRoaXMuZGViYXRlVGltZUxlZnQgPSBERUJBVEVfUk9VTkRfU0VDT05EUztcbiAgICB0aGlzLmxhc3RUaWNrV2hvbGUgPSBERUJBVEVfUk9VTkRfU0VDT05EUztcbiAgICB0aGlzLmRlYmF0ZUxvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMuZGViYXRlRmVlZGJhY2sgPSAnJztcbiAgICB0aGlzLnNjcmVlbiA9ICdkZWJhdGUnO1xuXG4gICAgdGhpcy5lbWl0KCdhbGVydE1vZGVDaGFuZ2VkJywgdHJ1ZSk7XG4gICAgdGhpcy5lbWl0KCdiZ21Nb2RlJywgJ2RlYmF0ZScpO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2FsZXJ0Jyk7XG4gICAgdGhpcy5lbWl0KCdnYXZlbFB1bHNlJywgMHhmODcxNzEpO1xuXG4gICAgaWYgKCF0aGlzLnNlZW5XaXphcmRzLmhhcygnZGViYXRlX2ludHJvJykpIHtcbiAgICAgIHRoaXMuc2VlbldpemFyZHMuYWRkKCdkZWJhdGVfaW50cm8nKTtcbiAgICAgIHRoaXMuZW5xdWV1ZVdpemFyZCh7XG4gICAgICAgIGV5ZWJyb3c6ICdOZXcgU3lzdGVtIFx1MjAyMiBSZWFsLVRpbWUgVG93biBIYWxsJyxcbiAgICAgICAgdGl0bGU6ICdFbWVyZ2VuY3kgVG93biBIYWxsICYgUmVzcG9uc2UgV2hlZWwnLFxuICAgICAgICBib2R5OiAnQ2l0aXplbnMgaGF2ZSBnYXRoZXJlZCB0byBjaGFsbGVuZ2UgeW91ciBjb3VuY2lsISBSZWFkIGVhY2ggc3BlYWtlclx1MjAxOXMgY29uY2VybiBhbmQgcGljayBhIGJhbGFuY2VkIHJlc3BvbnNlIG9uIHRoZSBUaW1lZCBSZXNwb25zZSBXaGVlbCAob3IgcHJlc3Mga2V5cyAxXHUyMDEzNCkgYmVmb3JlIHRoZSBjbG9jayBydW5zIG91dCB0byByZXN0b3JlIFB1YmxpYyBUcnVzdCBhbmQgc3RhYmlsaXplIHlvdXIgbWV0ZXJzLicsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNoZWxsRE9NKCk6IHZvaWQge1xuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8aGVhZGVyIGNsYXNzPVwiaHVkLXRvcCBpbnRlcmFjdGl2ZVwiIGlkPVwiaHVkLXRvcFwiPjwvaGVhZGVyPlxuICAgICAgPG1haW4gY2xhc3M9XCJzdGFnZS13b3Jrc3BhY2VcIj5cbiAgICAgICAgPHNlY3Rpb24gY2xhc3M9XCJicmllZi1zaGVsbCBpbnRlcmFjdGl2ZVwiIGlkPVwiYnJpZWYtc2hlbGxcIj48L3NlY3Rpb24+XG4gICAgICA8L21haW4+XG4gICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtb3ZlcmxheSBpbnRlcmFjdGl2ZVwiIGlkPVwidGl0bGUtb3ZlcmxheVwiPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImRlYmF0ZS1vdmVybGF5IGludGVyYWN0aXZlXCIgaWQ9XCJkZWJhdGUtb3ZlcmxheVwiPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wIGludGVyYWN0aXZlXCIgaWQ9XCJtb2RhbC1iYWNrZHJvcFwiPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInRvYXN0LWJhbm5lclwiIGlkPVwidG9hc3QtYmFubmVyXCI+PC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMuaHVkVG9wID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNodWQtdG9wJykhO1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyN0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMuYnJpZWZTaGVsbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnJpZWYtc2hlbGwnKSE7XG4gICAgdGhpcy5kZWJhdGVPdmVybGF5ID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNkZWJhdGUtb3ZlcmxheScpITtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI21vZGFsLWJhY2tkcm9wJykhO1xuICAgIHRoaXMudG9hc3RCYW5uZXIgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3RvYXN0LWJhbm5lcicpITtcblxuICAgIC8vIERlbGVnYXRlZCBjbGljayBoYW5kbGVyIGZvciBpbmxpbmUgcGxhaW4tbGFuZ3VhZ2UgZ2xvc3NhcnkgdGVybXMgYW55d2hlcmUgaW4gI3VpLXJvb3RcbiAgICB0aGlzLnJvb3QuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZXYpID0+IHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IGV2LnRhcmdldCBhcyBIVE1MRWxlbWVudCB8IG51bGw7XG4gICAgICBjb25zdCB0ZXJtQnRuID0gdGFyZ2V0Py5jbG9zZXN0KCcudGVybS1saW5rJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgICAgaWYgKHRlcm1CdG4gJiYgdGVybUJ0bi5kYXRhc2V0LnRlcm0pIHtcbiAgICAgICAgZXYuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KHRlcm1CdG4uZGF0YXNldC50ZXJtKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEdsb2JhbEtleXMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZXYpID0+IHtcbiAgICAgIGlmICh0aGlzLmdsb3NzYXJ5T3BlbiAmJiBldi5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIHRoaXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0dXRvcmlhbCcgJiYgKGV2LmtleSA9PT0gJ0VudGVyJyB8fCBldi5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID49IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgICAgICB0aGlzLnF1ZXVlQnJpZWZXaXphcmRJZk5lZWRlZCgpO1xuICAgICAgICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgKz0gMTtcbiAgICAgICAgICB0aGlzLnJlbmRlck1vZGFsKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuYWN0aXZlV2l6YXJkICYmIChldi5rZXkgPT09ICdFbnRlcicgfHwgZXYua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYWN0aXZlV2l6YXJkID0gdGhpcy53aXphcmRRdWV1ZS5zaGlmdCgpID8/IG51bGw7XG4gICAgICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmdsb3NzYXJ5T3BlbiAmJiAhdGhpcy5hY3RpdmVXaXphcmQpIHtcbiAgICAgICAgY29uc3QgYnJpZWYgPSBQT0xJQ1lfQlJJRUZTW3RoaXMuYnJpZWZJbmRleF07XG4gICAgICAgIGlmIChicmllZikge1xuICAgICAgICAgIGNvbnN0IGlkeCA9IHBhcnNlSW50KGV2LmtleSwgMTApIC0gMTtcbiAgICAgICAgICBpZiAoaWR4ID49IDAgJiYgaWR4IDwgYnJpZWYuY2xhdXNlcy5sZW5ndGgpIHtcbiAgICAgICAgICAgIHRoaXMuc2VsZWN0ZWRDbGF1c2VJZCA9IGJyaWVmLmNsYXVzZXNbaWR4XS5pZDtcbiAgICAgICAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgICAgICAgICB0aGlzLnJlbmRlckh1ZFRvcCgpO1xuICAgICAgICAgICAgdGhpcy5yZW5kZXJCcmllZigpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cbiAgICAgICAgICBpZiAoKGV2LmtleSA9PT0gJ0VudGVyJyB8fCBldi5rZXkgPT09ICcgJykgJiYgdGhpcy5zZWxlY3RlZENsYXVzZUlkKSB7XG4gICAgICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy5yYXRpZnlDdXJyZW50QnJpZWYoKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKGV2LmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGV2LmtleSA9PT0gJ2QnIHx8IGV2LmtleSA9PT0gJ0QnKSB7XG4gICAgICAgICAgICBjb25zdCBjdXIgPSBicmllZi5jbGF1c2VzLmZpbmRJbmRleCgoYykgPT4gYy5pZCA9PT0gdGhpcy5zZWxlY3RlZENsYXVzZUlkKTtcbiAgICAgICAgICAgIGNvbnN0IG5leHQgPSAoY3VyICsgMSkgJSBicmllZi5jbGF1c2VzLmxlbmd0aDtcbiAgICAgICAgICAgIHRoaXMuc2VsZWN0ZWRDbGF1c2VJZCA9IGJyaWVmLmNsYXVzZXNbbmV4dF0uaWQ7XG4gICAgICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgICAgICAgICAgdGhpcy5yZW5kZXJIdWRUb3AoKTtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyQnJpZWYoKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKGV2LmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZXYua2V5ID09PSAnYScgfHwgZXYua2V5ID09PSAnQScpIHtcbiAgICAgICAgICAgIGNvbnN0IGN1ciA9IGJyaWVmLmNsYXVzZXMuZmluZEluZGV4KChjKSA9PiBjLmlkID09PSB0aGlzLnNlbGVjdGVkQ2xhdXNlSWQpO1xuICAgICAgICAgICAgY29uc3QgcHJldiA9IGN1ciA8PSAwID8gYnJpZWYuY2xhdXNlcy5sZW5ndGggLSAxIDogY3VyIC0gMTtcbiAgICAgICAgICAgIHRoaXMuc2VsZWN0ZWRDbGF1c2VJZCA9IGJyaWVmLmNsYXVzZXNbcHJldl0uaWQ7XG4gICAgICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgICAgICAgICAgdGhpcy5yZW5kZXJIdWRUb3AoKTtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyQnJpZWYoKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2RlYmF0ZScgJiYgIXRoaXMuZGViYXRlTG9ja2VkICYmICF0aGlzLmFjdGl2ZVdpemFyZCAmJiAhdGhpcy5nbG9zc2FyeU9wZW4pIHtcbiAgICAgICAgY29uc3QgaWR4ID0gcGFyc2VJbnQoZXYua2V5LCAxMCkgLSAxO1xuICAgICAgICBpZiAoaWR4ID49IDAgJiYgaWR4IDwgNCkge1xuICAgICAgICAgIHRoaXMuY2hvb3NlRGViYXRlT3B0aW9uKGlkeCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RvYXN0KG1zZzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdEJhbm5lci50ZXh0Q29udGVudCA9IG1zZztcbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Nob3cnKTtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgfVxuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnc2hvdycpO1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gbnVsbDtcbiAgICB9LCAyNDAwKTtcbiAgfVxuXG4gIHByaXZhdGUgZW5xdWV1ZVdpemFyZCh3OiB7IGV5ZWJyb3c6IHN0cmluZzsgdGl0bGU6IHN0cmluZzsgYm9keTogc3RyaW5nIH0pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlV2l6YXJkKSB7XG4gICAgICB0aGlzLmFjdGl2ZVdpemFyZCA9IHc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMud2l6YXJkUXVldWUucHVzaCh3KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHF1ZXVlQnJpZWZXaXphcmRJZk5lZWRlZCgpOiB2b2lkIHtcbiAgICBjb25zdCBicmllZiA9IFBPTElDWV9CUklFRlNbdGhpcy5icmllZkluZGV4XTtcbiAgICBpZiAoIWJyaWVmKSByZXR1cm47XG4gICAgY29uc3Qga2V5ID0gYHRvb2xfJHticmllZi5jaXZpY1Rvb2wuaWR9YDtcbiAgICBpZiAoIXRoaXMuc2VlbldpemFyZHMuaGFzKGtleSkpIHtcbiAgICAgIHRoaXMuc2VlbldpemFyZHMuYWRkKGtleSk7XG4gICAgICB0aGlzLmVucXVldWVXaXphcmQoe1xuICAgICAgICBleWVicm93OiBgQ2l2aWMgR292ZXJuYW5jZSBUb29sIFx1MjAyMiBCcmllZiAke2JyaWVmLm51bWJlcn1gLFxuICAgICAgICB0aXRsZTogYnJpZWYuY2l2aWNUb29sLndpemFyZFRpdGxlLFxuICAgICAgICBib2R5OiBicmllZi5jaXZpY1Rvb2wud2l6YXJkQm9keSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudFByZXZpZXdEZWx0YXMoKTogTWV0ZXJTdGF0ZSB7XG4gICAgY29uc3QgZGVsdGFzOiBNZXRlclN0YXRlID0geyBpbm5vdmF0aW9uOiAwLCByaWdodHM6IDAsIGVxdWl0eTogMCwgc2FmZXR5OiAwIH07XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBkZWx0YXM7XG4gICAgY29uc3QgYnJpZWYgPSBQT0xJQ1lfQlJJRUZTW3RoaXMuYnJpZWZJbmRleF07XG4gICAgaWYgKCFicmllZikgcmV0dXJuIGRlbHRhcztcblxuICAgIGNvbnN0IHByZXZpZXdDbGF1c2VJZCA9IHRoaXMuaG92ZXJlZENsYXVzZUlkID8/IHRoaXMuc2VsZWN0ZWRDbGF1c2VJZDtcbiAgICBpZiAocHJldmlld0NsYXVzZUlkKSB7XG4gICAgICBjb25zdCBjbGF1c2UgPSBicmllZi5jbGF1c2VzLmZpbmQoKGMpID0+IGMuaWQgPT09IHByZXZpZXdDbGF1c2VJZCk7XG4gICAgICBpZiAoY2xhdXNlKSB7XG4gICAgICAgIGZvciAoY29uc3QgayBvZiBNRVRFUl9LRVlTKSBkZWx0YXNba10gKz0gY2xhdXNlLmRlbHRhc1trXTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IG9wdCBvZiBicmllZi5jaXZpY1Rvb2wub3B0aW9ucykge1xuICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRUb29sSWRzLmhhcyhvcHQuaWQpKSB7XG4gICAgICAgIGZvciAoY29uc3QgayBvZiBNRVRFUl9LRVlTKSB7XG4gICAgICAgICAgZGVsdGFzW2tdICs9IG9wdC5kZWx0YXNba10gPz8gMDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBkZWx0YXM7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFsbCgpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlclRpdGxlKCk7XG4gICAgdGhpcy5yZW5kZXJIdWRUb3AoKTtcbiAgICB0aGlzLnJlbmRlckJyaWVmKCk7XG4gICAgdGhpcy5yZW5kZXJEZWJhdGUoKTtcbiAgICB0aGlzLnJlbmRlck1vZGFsKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgY29udGludWVCdG4gPSB0aGlzLnNhdmVkUnVuXG4gICAgICA/IGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBpZD1cImJ0bi1jb250aW51ZVwiPkNvbnRpbnVlIEJyaWVmICR7dGhpcy5zYXZlZFJ1bi5icmllZkluZGV4ICsgMX0vNTwvYnV0dG9uPmBcbiAgICAgIDogJyc7XG4gICAgY29uc3QgcmVjb3JkTGluZSA9XG4gICAgICB0aGlzLmxpZmV0aW1lLmNvbXBsZXRlZFRlcm1zID4gMFxuICAgICAgICA/IGA8ZGl2IGNsYXNzPVwicGlsbGFyLXRhZ1wiIHN0eWxlPVwiY29sb3I6IHZhcigtLWdvbGQpOyBib3JkZXItY29sb3I6IHJnYmEoMjMwLDE5MywxMDgsMC40NSk7XCI+QmVzdCBSYXRpbmc6ICR7ZXNjYXBlSHRtbCh0aGlzLmxpZmV0aW1lLmJlc3RSYXRpbmcpfSAoJHt0aGlzLmxpZmV0aW1lLmJlc3RTY29yZX0gcHRzKTwvZGl2PmBcbiAgICAgICAgOiAnJztcblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkXCI+XG4gICAgICAgIDxpbWcgY2xhc3M9XCJ0aXRsZS1zZWFsXCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvY291bmNpbF9zZWFsLnBuZ1wiIGFsdD1cIkNvdW5jaWwgU2VhbFwiIC8+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1leWVicm93XCI+RXRoaWNhbCBUZWNoICZhbXA7IEJpb2V0aGljcyBBZHZpc29yeSBDb3VuY2lsPC9kaXY+XG4gICAgICAgIDxoMSBjbGFzcz1cInRpdGxlLWhlYWRpbmdcIj5HdWFyZHJhaWxzIG9mIFRvbW9ycm93PC9oMT5cbiAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJcIj5cbiAgICAgICAgICBUZWNobm9sb2d5IHJhY2VzIGFoZWFkIG9mIGxhd3MuIENoYWlyIGEgbXVsdGlkaXNjaXBsaW5hcnkgYWR2aXNvcnkgY291bmNpbCB0byBjcmFmdCBwcmFjdGljYWwgZ3VhcmRyYWlscyBhY3Jvc3MgNSBlbWVyZ2luZy10ZWNoIHBvbGljeSBicmllZnNcdTIwMTRwcm90ZWN0aW5nIGh1bWFuIGRpZ25pdHkgd2l0aG91dCBibG9ja2luZyBsaWZlLXNhdmluZyBpbm5vdmF0aW9uLlxuICAgICAgICA8L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1waWxsYXJzXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJwaWxsYXItdGFnXCIgc3R5bGU9XCJjb2xvcjogdmFyKC0taW5ub3ZhdGlvbik7XCI+SW5ub3ZhdGlvbiBTcGVlZDwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpbGxhci10YWdcIiBzdHlsZT1cImNvbG9yOiB2YXIoLS1yaWdodHMpO1wiPkluZGl2aWR1YWwgUmlnaHRzPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbGFyLXRhZ1wiIHN0eWxlPVwiY29sb3I6IHZhcigtLWVxdWl0eSk7XCI+RXF1aXR5PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbGFyLXRhZ1wiIHN0eWxlPVwiY29sb3I6IHZhcigtLXNhZmV0eSk7XCI+U2FmZXR5PC9zcGFuPlxuICAgICAgICAgICR7cmVjb3JkTGluZX1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jdGEtcm93XCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLXN0YXJ0XCI+U3RhcnQgQ291bmNpbCBTZXNzaW9uPC9idXR0b24+XG4gICAgICAgICAgJHtjb250aW51ZUJ0bn1cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1taW5pXCIgaWQ9XCJidG4tdGl0bGUtbXV0ZVwiIGFyaWEtbGFiZWw9XCJUb2dnbGUgQXVkaW9cIj4ke3RoaXMuaXNNdXRlZCA/ICdcdUQ4M0RcdUREMDcgTXV0ZWQnIDogJ1x1RDgzRFx1REQwQSBBdWRpbyBPbid9PC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc3RhcnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0TmV3R2FtZShmYWxzZSk7XG4gICAgfSk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkucXVlcnlTZWxlY3RvcignI2J0bi1jb250aW51ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY29udGludWVTYXZlZEdhbWUoKTtcbiAgICB9KTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5xdWVyeVNlbGVjdG9yKCcjYnRuLXRpdGxlLW11dGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVtaXQoJ3RvZ2dsZU11dGUnKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySHVkVG9wKCk6IHZvaWQge1xuICAgIGNvbnN0IHNob3dIdWQgPSB0aGlzLnNjcmVlbiAhPT0gJ3RpdGxlJztcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgc2hvd0h1ZCk7XG4gICAgaWYgKCFzaG93SHVkKSByZXR1cm47XG5cbiAgICBjb25zdCBkZWx0YXMgPSB0aGlzLmdldEN1cnJlbnRQcmV2aWV3RGVsdGFzKCk7XG4gICAgY29uc3QgYnJpZWZOdW0gPSBNYXRoLm1pbih0aGlzLmJyaWVmSW5kZXggKyAxLCBQT0xJQ1lfQlJJRUZTLmxlbmd0aCk7XG5cbiAgICBjb25zdCBtZXRlckNhcmRzSHRtbCA9IE1FVEVSX0tFWVMubWFwKChrZXkpID0+IHtcbiAgICAgIGNvbnN0IG1ldGEgPSBNRVRFUl9NRVRBW2tleV07XG4gICAgICBjb25zdCB2YWwgPSBNYXRoLnJvdW5kKHRoaXMubWV0ZXJzW2tleV0pO1xuICAgICAgY29uc3QgZCA9IGRlbHRhc1trZXldO1xuICAgICAgY29uc3QgcHJvamVjdGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB2YWwgKyBkKSk7XG4gICAgICBjb25zdCBpc091dCA9IHZhbCA8IEhFQUxUSFlfTUlOIHx8IHZhbCA+IEhFQUxUSFlfTUFYO1xuXG4gICAgICBjb25zdCBkZWx0YUNsYXNzID0gZCA+IDAgPyAncG9zIHNob3cnIDogZCA8IDAgPyAnbmVnIHNob3cnIDogJyc7XG4gICAgICBjb25zdCBkZWx0YVRleHQgPSBkID4gMCA/IGArJHtkfWAgOiBkIDwgMCA/IGAke2R9YCA6ICcnO1xuXG4gICAgICAvLyBQcmV2aWV3IGJhciBzZWdtZW50XG4gICAgICBjb25zdCBwcmV2TGVmdCA9IE1hdGgubWluKHZhbCwgcHJvamVjdGVkKTtcbiAgICAgIGNvbnN0IHByZXZXaWR0aCA9IE1hdGguYWJzKHByb2plY3RlZCAtIHZhbCk7XG4gICAgICBjb25zdCBwcmV2Q29sb3IgPSBkID49IDAgPyAnIzZlZTdiNycgOiAnI2Y4NzE3MSc7XG4gICAgICBjb25zdCBwcmV2U2hvdyA9IGQgIT09IDAgPyAnc2hvdycgOiAnJztcblxuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLWNhcmQgJHtpc091dCA/ICdhbGVydCcgOiAnJ31cIiB0aXRsZT1cIiR7ZXNjYXBlSHRtbChtZXRhLmRlc2MpfSAoSGVhbHRoeSBab25lOiAyNSVcdTIwMTM4NSUpXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLWhlYWRlclwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRlci1sYWJlbFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldGVyLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke21ldGEuY29sb3J9O1wiPjwvc3Bhbj5cbiAgICAgICAgICAgICAgJHtlc2NhcGVIdG1sKG1ldGEubGFiZWwpfVxuICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZXRlci12YWwtd3JhcFwiPlxuICAgICAgICAgICAgICA8c3Bhbj4ke3ZhbH0lPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1ldGVyLWRlbHRhICR7ZGVsdGFDbGFzc31cIj4ke2RlbHRhVGV4dH08L3NwYW4+XG4gICAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLXRyYWNrXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItc2FmZS16b25lXCIgdGl0bGU9XCJIZWFsdGh5IFpvbmU6IDI1JVx1MjAxMzg1JVwiPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7dmFsfSU7IGJhY2tncm91bmQ6JHttZXRhLmNvbG9yfTtcIj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci1wcmV2aWV3ICR7cHJldlNob3d9XCIgc3R5bGU9XCJsZWZ0OiR7cHJldkxlZnR9JTsgd2lkdGg6JHtwcmV2V2lkdGh9JTsgYmFja2dyb3VuZDoke3ByZXZDb2xvcn07XCI+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIHRoaXMuaHVkVG9wLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtbWV0YS1yb3dcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1icmFuZFwiPlxuICAgICAgICAgIDxzcGFuPlx1MjY5Nlx1RkUwRiBHdWFyZHJhaWxzIG9mIFRvbW9ycm93PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXBpbGxcIj5CcmllZiAke2JyaWVmTnVtfSAvICR7UE9MSUNZX0JSSUVGUy5sZW5ndGh9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXBpbGxcIj5UcnVzdDogJHt0aGlzLnB1YmxpY1RydXN0fSU8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtcGlsbFwiIHN0eWxlPVwiY29sb3I6IHZhcigtLXRleHQtbXV0ZWQpO1wiPlRhcmdldDogMjVcdTIwMTM4NSU8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWFjdGlvbnNcIj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1taW5pXCIgaWQ9XCJidG4tZ2xvc3NhcnlcIj5cdUQ4M0RcdURDRDYgR2xvc3Nhcnk8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1taW5pXCIgaWQ9XCJidG4tbXV0ZVwiPiR7dGhpcy5pc011dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJ308L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtZXRlcnMtZ3JpZFwiPlxuICAgICAgICAke21ldGVyQ2FyZHNIdG1sfVxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMuaHVkVG9wLnF1ZXJ5U2VsZWN0b3IoJyNidG4tZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeShudWxsKTtcbiAgICB9KTtcbiAgICB0aGlzLmh1ZFRvcC5xdWVyeVNlbGVjdG9yKCcjYnRuLW11dGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVtaXQoJ3RvZ2dsZU11dGUnKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQnJpZWYoKTogdm9pZCB7XG4gICAgY29uc3Qgc2hvdyA9IHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuYWN0aXZlV2l6YXJkICYmICF0aGlzLmdsb3NzYXJ5T3BlbjtcbiAgICB0aGlzLmJyaWVmU2hlbGwuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIHNob3cpO1xuICAgIGlmICghc2hvdykgcmV0dXJuO1xuXG4gICAgY29uc3QgYnJpZWY6IFBvbGljeUJyaWVmIHwgdW5kZWZpbmVkID0gUE9MSUNZX0JSSUVGU1t0aGlzLmJyaWVmSW5kZXhdO1xuICAgIGlmICghYnJpZWYpIHJldHVybjtcblxuICAgIGNvbnN0IGFkdmlzb3JCdXR0b25zSHRtbCA9IEFEVklTT1JTLm1hcCgoYWR2KSA9PiB7XG4gICAgICBjb25zdCBpc0FjdGl2ZSA9IGFkdi5pZCA9PT0gdGhpcy5hY3RpdmVBZHZpc29yO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJhZHZpc29yLWJ0biAke2lzQWN0aXZlID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLWFkdmlzb3I9XCIke2Fkdi5pZH1cIj5cbiAgICAgICAgICA8aW1nIGNsYXNzPVwiYWR2aXNvci1hdmF0YXJcIiBzcmM9XCIke2Fkdi5pbWFnZVBhdGh9XCIgYWx0PVwiJHtlc2NhcGVIdG1sKGFkdi5uYW1lKX1cIiAvPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJhZHZpc29yLW1ldGFcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhZHZpc29yLW5hbWVcIj4ke2VzY2FwZUh0bWwoYWR2Lm5hbWUpfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImFkdmlzb3Itcm9sZVwiPiR7ZXNjYXBlSHRtbChhZHYucm9sZSl9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIGNvbnN0IGFjdGl2ZUFkdk9iaiA9IEFEVklTT1JTLmZpbmQoKGEpID0+IGEuaWQgPT09IHRoaXMuYWN0aXZlQWR2aXNvcikgPz8gQURWSVNPUlNbMF07XG4gICAgY29uc3QgYWN0aXZlTm90ZUh0bWwgPSBsaW5rR2xvc3NhcnlUZXJtcyhicmllZi5hZHZpc29yTm90ZXNbdGhpcy5hY3RpdmVBZHZpc29yXSk7XG5cbiAgICBjb25zdCBjbGF1c2VzSHRtbCA9IGJyaWVmLmNsYXVzZXNcbiAgICAgIC5tYXAoKGNsYXVzZSkgPT4ge1xuICAgICAgICBjb25zdCBpc1NlbCA9IGNsYXVzZS5pZCA9PT0gdGhpcy5zZWxlY3RlZENsYXVzZUlkO1xuICAgICAgICBjb25zdCBjaGlwcyA9IE1FVEVSX0tFWVMubWFwKChrKSA9PiB7XG4gICAgICAgICAgY29uc3QgdiA9IGNsYXVzZS5kZWx0YXNba107XG4gICAgICAgICAgaWYgKHYgPT09IDApIHJldHVybiAnJztcbiAgICAgICAgICBjb25zdCBjbHMgPSB2ID4gMCA/ICdwb3MnIDogJ25lZyc7XG4gICAgICAgICAgY29uc3Qgc2lnbiA9IHYgPiAwID8gJysnIDogJyc7XG4gICAgICAgICAgcmV0dXJuIGA8c3BhbiBjbGFzcz1cImRlbHRhLWNoaXAgJHtjbHN9XCI+JHtNRVRFUl9NRVRBW2tdLnNob3J0fSAke3NpZ259JHt2fTwvc3Bhbj5gO1xuICAgICAgICB9KS5qb2luKCcnKTtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8ZGl2IHJvbGU9XCJidXR0b25cIiB0YWJpbmRleD1cIjBcIiBjbGFzcz1cImNsYXVzZS1jYXJkICR7aXNTZWwgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1jbGF1c2U9XCIke2NsYXVzZS5pZH1cIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjbGF1c2UtdGl0bGVcIj4ke2VzY2FwZUh0bWwoY2xhdXNlLnRpdGxlKX08L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNsYXVzZS1kZXNjXCI+JHtsaW5rR2xvc3NhcnlUZXJtcyhjbGF1c2UuZGVzY3JpcHRpb24pfTwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2xhdXNlLWJhZGdlc1wiPiR7Y2hpcHN9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3QgdG9vbCA9IGJyaWVmLmNpdmljVG9vbDtcbiAgICBjb25zdCB0b29sT3B0aW9uc0h0bWwgPSB0b29sLm9wdGlvbnNcbiAgICAgIC5tYXAoKG9wdCkgPT4ge1xuICAgICAgICBjb25zdCBhY3RpdmUgPSB0aGlzLnNlbGVjdGVkVG9vbElkcy5oYXMob3B0LmlkKTtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInRvb2wtdG9nZ2xlICR7YWN0aXZlID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLXRvb2w9XCIke29wdC5pZH1cIj5cbiAgICAgICAgICAgIDxzcGFuPiR7YWN0aXZlID8gJ1x1MjYxMScgOiAnXHUyNjEwJ308L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj4ke2VzY2FwZUh0bWwob3B0LmxhYmVsKX0gPGVtIHN0eWxlPVwiY29sb3I6dmFyKC0tZ29sZCk7IGZvbnQtc3R5bGU6bm9ybWFsO1wiPigke2VzY2FwZUh0bWwob3B0LmhpbnQpfSk8L2VtPjwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLmJyaWVmU2hlbGwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImJyaWVmLXRvcFwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJicmllZi1raWNrZXJcIj4ke2VzY2FwZUh0bWwoYnJpZWYuY2F0ZWdvcnkpfTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cImJyaWVmLXRpdGxlXCI+JHtlc2NhcGVIdG1sKGJyaWVmLnRpdGxlKX08L2gyPlxuICAgICAgICAgIDxwIGNsYXNzPVwiYnJpZWYtc2NlbmFyaW9cIj4ke2xpbmtHbG9zc2FyeVRlcm1zKGJyaWVmLnNjZW5hcmlvKX08L3A+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJhZHZpc29ycy1iYXJcIj4ke2Fkdmlzb3JCdXR0b25zSHRtbH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJhZHZpc29yLXF1b3RlXCI+XG4gICAgICAgIDxzdHJvbmc+JHtlc2NhcGVIdG1sKGFjdGl2ZUFkdk9iai5uYW1lKX0gKCR7ZXNjYXBlSHRtbChhY3RpdmVBZHZPYmoucm9sZSl9KTo8L3N0cm9uZz5cbiAgICAgICAgJHthY3RpdmVOb3RlSHRtbH1cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiY2xhdXNlcy1ncmlkXCI+JHtjbGF1c2VzSHRtbH08L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cImNpdmljLXRvb2wtYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaXZpYy10b29sLWhlYWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNpdmljLXRvb2wtdGl0bGVcIj5cdUQ4M0RcdURFRTBcdUZFMEYgJHtlc2NhcGVIdG1sKHRvb2wubmFtZSl9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2l2aWMtdG9vbC1zdWJcIj4ke2VzY2FwZUh0bWwodG9vbC5wcm9tcHQpfSAoJHt0aGlzLnNlbGVjdGVkVG9vbElkcy5zaXplfS8ke3Rvb2wubWF4U2VsZWN0aW9uc30gc2VsZWN0ZWQpPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRvb2wtb3B0aW9uc1wiPiR7dG9vbE9wdGlvbnNIdG1sfTwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJicmllZi1mb290ZXJcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJicmllZi1oaW50XCI+XG4gICAgICAgICAgJHt0aGlzLnNlbGVjdGVkQ2xhdXNlSWQgPyAnUmV2aWV3IHRoZSBsaXZlIG1ldGVyIHByZXZpZXcgYWJvdmUsIHRoZW4gcmF0aWZ5IHlvdXIgZ3VhcmRyYWlsLicgOiAnU2VsZWN0IGEgUG9saWN5IENsYXVzZSBhYm92ZSB0byBwcmV2aWV3IGl0cyB0cmFkZS1vZmZzIG9uIGFsbCA0IG1ldGVycy4nfVxuICAgICAgICA8L3NwYW4+XG4gICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1yYXRpZnlcIiAke3RoaXMuc2VsZWN0ZWRDbGF1c2VJZCA/ICcnIDogJ2Rpc2FibGVkJ30+XG4gICAgICAgICAgUmF0aWZ5IFBvbGljeSBDbGF1c2UgXHUyNjk2XHVGRTBGXG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIC8vIEJpbmQgYWR2aXNvciBjbGlja3NcbiAgICB0aGlzLmJyaWVmU2hlbGwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWFkdmlzb3JdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkID0gYnRuLmRhdGFzZXQuYWR2aXNvciBhcyBBZHZpc29ySWQ7XG4gICAgICAgIHRoaXMuYWN0aXZlQWR2aXNvciA9IGlkO1xuICAgICAgICB0aGlzLmVtaXQoJ2Fkdmlzb3JTZWxlY3RlZCcsIGlkKTtcbiAgICAgICAgdGhpcy5lbWl0KCdzZngnLCAnY2hpbWUnKTtcbiAgICAgICAgdGhpcy5yZW5kZXJCcmllZigpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBCaW5kIGNsYXVzZSBob3Zlci9mb2N1cy9jbGlja1xuICAgIHRoaXMuYnJpZWZTaGVsbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtY2xhdXNlXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgY29uc3QgaWQgPSBidG4uZGF0YXNldC5jbGF1c2UhO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ21vdXNlZW50ZXInLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuaG92ZXJlZENsYXVzZUlkID0gaWQ7XG4gICAgICAgIHRoaXMucmVuZGVySHVkVG9wKCk7XG4gICAgICB9KTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdtb3VzZWxlYXZlJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5ob3ZlcmVkQ2xhdXNlSWQgPT09IGlkKSB7XG4gICAgICAgICAgdGhpcy5ob3ZlcmVkQ2xhdXNlSWQgPSBudWxsO1xuICAgICAgICAgIHRoaXMucmVuZGVySHVkVG9wKCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3VzJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmhvdmVyZWRDbGF1c2VJZCA9IGlkO1xuICAgICAgICB0aGlzLnJlbmRlckh1ZFRvcCgpO1xuICAgICAgfSk7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZXYpID0+IHtcbiAgICAgICAgaWYgKChldi50YXJnZXQgYXMgSFRNTEVsZW1lbnQpPy5jbG9zZXN0KCcudGVybS1saW5rJykpIHJldHVybjtcbiAgICAgICAgdGhpcy5zZWxlY3RlZENsYXVzZUlkID0gaWQ7XG4gICAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMucmVuZGVySHVkVG9wKCk7XG4gICAgICAgIHRoaXMucmVuZGVyQnJpZWYoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gQmluZCBjaXZpYyB0b29sIHRvZ2dsZXNcbiAgICB0aGlzLmJyaWVmU2hlbGwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXRvb2xdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkID0gYnRuLmRhdGFzZXQudG9vbCE7XG4gICAgICAgIGlmICh0aGlzLnNlbGVjdGVkVG9vbElkcy5oYXMoaWQpKSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZFRvb2xJZHMuZGVsZXRlKGlkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBpZiAodG9vbC5tb2RlID09PSAnc2luZ2xlJykge1xuICAgICAgICAgICAgdGhpcy5zZWxlY3RlZFRvb2xJZHMuY2xlYXIoKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc2VsZWN0ZWRUb29sSWRzLnNpemUgPj0gdG9vbC5tYXhTZWxlY3Rpb25zKSB7XG4gICAgICAgICAgICBjb25zdCBmaXJzdCA9IHRoaXMuc2VsZWN0ZWRUb29sSWRzLnZhbHVlcygpLm5leHQoKS52YWx1ZTtcbiAgICAgICAgICAgIGlmIChmaXJzdCkgdGhpcy5zZWxlY3RlZFRvb2xJZHMuZGVsZXRlKGZpcnN0KTtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZFRvb2xJZHMuYWRkKGlkKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgICAgICB0aGlzLnJlbmRlckh1ZFRvcCgpO1xuICAgICAgICB0aGlzLnJlbmRlckJyaWVmKCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIEJpbmQgcmF0aWZ5IGJ1dHRvblxuICAgIHRoaXMuYnJpZWZTaGVsbC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJhdGlmeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucmF0aWZ5Q3VycmVudEJyaWVmKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJhdGlmeUN1cnJlbnRCcmllZigpOiB2b2lkIHtcbiAgICBjb25zdCBicmllZiA9IFBPTElDWV9CUklFRlNbdGhpcy5icmllZkluZGV4XTtcbiAgICBpZiAoIWJyaWVmIHx8ICF0aGlzLnNlbGVjdGVkQ2xhdXNlSWQpIHJldHVybjtcbiAgICBjb25zdCBjbGF1c2UgPSBicmllZi5jbGF1c2VzLmZpbmQoKGMpID0+IGMuaWQgPT09IHRoaXMuc2VsZWN0ZWRDbGF1c2VJZCk7XG4gICAgaWYgKCFjbGF1c2UpIHJldHVybjtcblxuICAgIGNvbnN0IGRlbHRhcyA9IHRoaXMuZ2V0Q3VycmVudFByZXZpZXdEZWx0YXMoKTtcbiAgICBjb25zdCBuZXh0TWV0ZXJzOiBNZXRlclN0YXRlID0ge1xuICAgICAgaW5ub3ZhdGlvbjogTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLm1ldGVycy5pbm5vdmF0aW9uICsgZGVsdGFzLmlubm92YXRpb24pKSxcbiAgICAgIHJpZ2h0czogTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLm1ldGVycy5yaWdodHMgKyBkZWx0YXMucmlnaHRzKSksXG4gICAgICBlcXVpdHk6IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdGhpcy5tZXRlcnMuZXF1aXR5ICsgZGVsdGFzLmVxdWl0eSkpLFxuICAgICAgc2FmZXR5OiBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHRoaXMubWV0ZXJzLnNhZmV0eSArIGRlbHRhcy5zYWZldHkpKSxcbiAgICB9O1xuXG4gICAgdGhpcy5tZXRlcnMgPSBuZXh0TWV0ZXJzO1xuXG4gICAgLy8gU2NvcmUgY2FsY3VsYXRpb246IHJld2FyZCBzdGF5aW5nIGluc2lkZSAyNVx1MjAxMzg1JSBoZWFsdGh5IHpvbmUgKyBjaXZpYyB0b29sIGFkb3B0aW9uXG4gICAgbGV0IGhlYWx0aHlDb3VudCA9IDA7XG4gICAgZm9yIChjb25zdCBrIG9mIE1FVEVSX0tFWVMpIHtcbiAgICAgIGlmICh0aGlzLm1ldGVyc1trXSA+PSBIRUFMVEhZX01JTiAmJiB0aGlzLm1ldGVyc1trXSA8PSBIRUFMVEhZX01BWCkge1xuICAgICAgICBoZWFsdGh5Q291bnQrKztcbiAgICAgIH1cbiAgICB9XG4gICAgY29uc3QgYnJpZWZTY29yZSA9IGhlYWx0aHlDb3VudCAqIDQ1ICsgdGhpcy5zZWxlY3RlZFRvb2xJZHMuc2l6ZSAqIDIwO1xuICAgIHRoaXMuc2NvcmUgKz0gYnJpZWZTY29yZTtcbiAgICBpZiAoaGVhbHRoeUNvdW50ID09PSA0KSB7XG4gICAgICB0aGlzLnB1YmxpY1RydXN0ID0gTWF0aC5taW4oMTAwLCB0aGlzLnB1YmxpY1RydXN0ICsgNSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucHVibGljVHJ1c3QgPSBNYXRoLm1heCgxNSwgdGhpcy5wdWJsaWNUcnVzdCAtICg0IC0gaGVhbHRoeUNvdW50KSAqIDYpO1xuICAgIH1cblxuICAgIGNvbnN0IGNob3NlblRvb2xzID0gYnJpZWYuY2l2aWNUb29sLm9wdGlvbnNcbiAgICAgIC5maWx0ZXIoKG8pID0+IHRoaXMuc2VsZWN0ZWRUb29sSWRzLmhhcyhvLmlkKSlcbiAgICAgIC5tYXAoKG8pID0+IG8ubGFiZWwpO1xuXG4gICAgdGhpcy5kZWNpc2lvbnMucHVzaCh7XG4gICAgICBicmllZk51bWJlcjogYnJpZWYubnVtYmVyLFxuICAgICAgYnJpZWZUaXRsZTogYnJpZWYudGl0bGUsXG4gICAgICBjbGF1c2VUaXRsZTogY2xhdXNlLnRpdGxlLFxuICAgICAgdG9vbENob2ljZXM6IGNob3NlblRvb2xzLFxuICAgICAgbWV0ZXJzQWZ0ZXI6IHsgLi4udGhpcy5tZXRlcnMgfSxcbiAgICB9KTtcblxuICAgIHRoaXMuZW1pdCgnbWV0ZXJzQ2hhbmdlZCcsIHsgLi4udGhpcy5tZXRlcnMgfSk7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnZ2F2ZWwnKTtcbiAgICB0aGlzLmVtaXQoJ2dhdmVsUHVsc2UnLCBoZWFsdGh5Q291bnQgPT09IDQgPyAweDM0ZDM5OSA6IDB4ZmJiZjI0KTtcbiAgICB0aGlzLnNob3dUb2FzdChgQnJpZWYgJHticmllZi5udW1iZXJ9IFJhdGlmaWVkOiAke2NsYXVzZS50aXRsZX1gKTtcblxuICAgIC8vIEFkdmFuY2UgYnJpZWYgaW5kZXhcbiAgICB0aGlzLmJyaWVmSW5kZXggKz0gMTtcbiAgICB0aGlzLnNlbGVjdGVkQ2xhdXNlSWQgPSBudWxsO1xuICAgIHRoaXMuaG92ZXJlZENsYXVzZUlkID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkVG9vbElkcy5jbGVhcigpO1xuXG4gICAgLy8gUGVyc2lzdCBjaGVja3BvaW50XG4gICAgaWYgKHRoaXMuYnJpZWZJbmRleCA8IFBPTElDWV9CUklFRlMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmVtaXQoJ3NhdmVDaGVja3BvaW50JywgdGhpcy5nZXRTbmFwc2hvdEZvclNhdmUoKSk7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgZm9yIG91dC1vZi1yYW5nZSBFbWVyZ2VuY3kgUmV2aWV3IVxuICAgIGNvbnN0IHdvcnN0T3V0ID0gdGhpcy5maW5kT3V0T2Zab25lTWV0ZXIoKTtcbiAgICBpZiAod29yc3RPdXQpIHtcbiAgICAgIHRoaXMudHJpZ2dlckVtZXJnZW5jeURlYmF0ZSh3b3JzdE91dCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gTWlkLVRlcm0gUHVibGljIFRvd24gSGFsbCBhZnRlciBCcmllZiAzIGlmIG5vIGVtZXJnZW5jeSBkZWJhdGUgaGFwcGVuZWQgeWV0XG4gICAgaWYgKHRoaXMuYnJpZWZJbmRleCA9PT0gMyAmJiAhdGhpcy5taWR0ZXJtRG9uZSkge1xuICAgICAgdGhpcy5taWR0ZXJtRG9uZSA9IHRydWU7XG4gICAgICB0aGlzLnRyaWdnZXJFbWVyZ2VuY3lEZWJhdGUoJ21pZHRlcm0nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiBhbGwgNSBicmllZnMgY29tcGxldGVcbiAgICBpZiAodGhpcy5icmllZkluZGV4ID49IFBPTElDWV9CUklFRlMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmZpbmlzaFRlcm0oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnF1ZXVlQnJpZWZXaXphcmRJZk5lZWRlZCgpO1xuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmRPdXRPZlpvbmVNZXRlcigpOiBNZXRlcktleSB8IG51bGwge1xuICAgIGxldCB3b3JzdEtleTogTWV0ZXJLZXkgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgd29yc3REaXN0ID0gMDtcbiAgICBmb3IgKGNvbnN0IGsgb2YgTUVURVJfS0VZUykge1xuICAgICAgY29uc3QgdiA9IHRoaXMubWV0ZXJzW2tdO1xuICAgICAgaWYgKHYgPCBIRUFMVEhZX01JTikge1xuICAgICAgICBjb25zdCBkID0gSEVBTFRIWV9NSU4gLSB2O1xuICAgICAgICBpZiAoZCA+IHdvcnN0RGlzdCkge1xuICAgICAgICAgIHdvcnN0RGlzdCA9IGQ7XG4gICAgICAgICAgd29yc3RLZXkgPSBrO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHYgPiBIRUFMVEhZX01BWCkge1xuICAgICAgICBjb25zdCBkID0gdiAtIEhFQUxUSFlfTUFYO1xuICAgICAgICBpZiAoZCA+IHdvcnN0RGlzdCkge1xuICAgICAgICAgIHdvcnN0RGlzdCA9IGQ7XG4gICAgICAgICAgd29yc3RLZXkgPSBrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiB3b3JzdEtleTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRGViYXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNob3cgPSB0aGlzLnNjcmVlbiA9PT0gJ2RlYmF0ZScgJiYgISF0aGlzLmFjdGl2ZURlYmF0ZSAmJiAhdGhpcy5hY3RpdmVXaXphcmQgJiYgIXRoaXMuZ2xvc3NhcnlPcGVuO1xuICAgIHRoaXMuZGViYXRlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgc2hvdyk7XG4gICAgaWYgKCFzaG93IHx8ICF0aGlzLmFjdGl2ZURlYmF0ZSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgcm91bmQgPSB0aGlzLmFjdGl2ZURlYmF0ZS5yb3VuZHNbdGhpcy5kZWJhdGVSb3VuZEluZGV4XTtcbiAgICBpZiAoIXJvdW5kKSByZXR1cm47XG5cbiAgICBjb25zdCB3aGVlbEJ0bnNIdG1sID0gcm91bmQub3B0aW9uc1xuICAgICAgLm1hcChcbiAgICAgICAgKG9wdCwgaWR4KSA9PiBgXG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJ3aGVlbC1idG5cIiBkYXRhLXdoZWVsPVwiJHtpZHh9XCIgJHt0aGlzLmRlYmF0ZUxvY2tlZCA/ICdkaXNhYmxlZCcgOiAnJ30+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cIndoZWVsLWJ0bi10YWdcIj5bJHtpZHggKyAxfV0gJHtlc2NhcGVIdG1sKG9wdC5zdGFuY2UpfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwid2hlZWwtYnRuLXRleHRcIj4ke2VzY2FwZUh0bWwob3B0LnRleHQpfTwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgYCxcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMuZGViYXRlT3ZlcmxheS5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZGViYXRlLWNhcmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRlYmF0ZS1oZWFkZXJcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImRlYmF0ZS1iYWRnZVwiPlx1RDgzRFx1REVBOCAke2VzY2FwZUh0bWwodGhpcy5hY3RpdmVEZWJhdGUudGl0bGUpfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInRydXN0LXBpbGxcIj5Sb3VuZCAke3RoaXMuZGViYXRlUm91bmRJbmRleCArIDF9IC8gJHt0aGlzLmFjdGl2ZURlYmF0ZS5yb3VuZHMubGVuZ3RofSBcdTIwMjIgUHVibGljIFRydXN0OiAke3RoaXMucHVibGljVHJ1c3R9JTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTNweDsgY29sb3I6IHZhcigtLXRleHQtbXV0ZWQpO1wiPiR7ZXNjYXBlSHRtbCh0aGlzLmFjdGl2ZURlYmF0ZS5yZWFzb24pfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2l0aXplbi1ib3hcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2l0aXplbi1zcGVha2VyXCI+JHtlc2NhcGVIdG1sKHJvdW5kLnNwZWFrZXIpfSBcdTIwMTQgJHtlc2NhcGVIdG1sKHJvdW5kLnJvbGUpfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaXRpemVuLXF1b3RlXCI+JHtsaW5rR2xvc3NhcnlUZXJtcyhyb3VuZC5jb25jZXJuKX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ3aGVlbC1sYXlvdXRcIj5cbiAgICAgICAgICAke3doZWVsQnRuc0h0bWwuc3BsaXQoJzwvYnV0dG9uPicpLnNsaWNlKDAsIDIpLmpvaW4oJzwvYnV0dG9uPicpICsgJzwvYnV0dG9uPid9XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIndoZWVsLXRpbWVyLWNlbnRlclwiPlxuICAgICAgICAgICAgPHN2ZyBjbGFzcz1cIndoZWVsLXRpbWVyLXN2Z1wiIHZpZXdCb3g9XCIwIDAgMTAwIDEwMFwiPlxuICAgICAgICAgICAgICA8Y2lyY2xlIGN4PVwiNTBcIiBjeT1cIjUwXCIgcj1cIjQyXCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCJyZ2JhKDI1NSwyNTUsMjU1LDAuMTIpXCIgc3Ryb2tlLXdpZHRoPVwiOFwiPjwvY2lyY2xlPlxuICAgICAgICAgICAgICA8Y2lyY2xlIGlkPVwid2hlZWwtdGltZXItYXJjXCIgY3g9XCI1MFwiIGN5PVwiNTBcIiByPVwiNDJcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiNlNmMxNmNcIiBzdHJva2Utd2lkdGg9XCI4XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIHN0cm9rZS1kYXNoYXJyYXk9XCIyNjMuODlcIiBzdHJva2UtZGFzaG9mZnNldD1cIjBcIj48L2NpcmNsZT5cbiAgICAgICAgICAgIDwvc3ZnPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIndoZWVsLXRpbWVyLXRleHRcIj5cbiAgICAgICAgICAgICAgPHNwYW4gaWQ9XCJ3aGVlbC10aW1lci1udW1cIj4ke01hdGguY2VpbCh0aGlzLmRlYmF0ZVRpbWVMZWZ0KX08L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwid2hlZWwtdGltZXItc3ViXCI+U0VDPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgJHt3aGVlbEJ0bnNIdG1sLnNwbGl0KCc8L2J1dHRvbj4nKS5zbGljZSgyLCA0KS5qb2luKCc8L2J1dHRvbj4nKSArICc8L2J1dHRvbj4nfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRlYmF0ZS1mZWVkYmFja1wiPiR7ZXNjYXBlSHRtbCh0aGlzLmRlYmF0ZUZlZWRiYWNrKX08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnVwZGF0ZURlYmF0ZVRpbWVyRE9NKCk7XG5cbiAgICB0aGlzLmRlYmF0ZU92ZXJsYXkucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXdoZWVsXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBpZHggPSBwYXJzZUludChidG4uZGF0YXNldC53aGVlbCEsIDEwKTtcbiAgICAgICAgdGhpcy5jaG9vc2VEZWJhdGVPcHRpb24oaWR4KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZWJhdGVUaW1lckRPTSgpOiB2b2lkIHtcbiAgICBjb25zdCBhcmMgPSB0aGlzLmRlYmF0ZU92ZXJsYXkucXVlcnlTZWxlY3RvcignI3doZWVsLXRpbWVyLWFyYycpIGFzIFNWR0NpcmNsZUVsZW1lbnQgfCBudWxsO1xuICAgIGNvbnN0IG51bSA9IHRoaXMuZGViYXRlT3ZlcmxheS5xdWVyeVNlbGVjdG9yKCcjd2hlZWwtdGltZXItbnVtJyk7XG4gICAgY29uc3QgcmF0aW8gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0aGlzLmRlYmF0ZVRpbWVMZWZ0IC8gREVCQVRFX1JPVU5EX1NFQ09ORFMpKTtcbiAgICBjb25zdCBjaXJjdW1mZXJlbmNlID0gMjYzLjg5O1xuICAgIGlmIChhcmMpIHtcbiAgICAgIGFyYy5zZXRBdHRyaWJ1dGUoJ3N0cm9rZS1kYXNob2Zmc2V0JywgU3RyaW5nKGNpcmN1bWZlcmVuY2UgKiAoMSAtIHJhdGlvKSkpO1xuICAgICAgYXJjLnNldEF0dHJpYnV0ZSgnc3Ryb2tlJywgdGhpcy5kZWJhdGVUaW1lTGVmdCA8PSA1ID8gJyNmODcxNzEnIDogJyNlNmMxNmMnKTtcbiAgICB9XG4gICAgaWYgKG51bSkge1xuICAgICAgbnVtLnRleHRDb250ZW50ID0gU3RyaW5nKE1hdGguY2VpbCh0aGlzLmRlYmF0ZVRpbWVMZWZ0KSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjaG9vc2VEZWJhdGVPcHRpb24oaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVEZWJhdGUgfHwgdGhpcy5kZWJhdGVMb2NrZWQpIHJldHVybjtcbiAgICBjb25zdCByb3VuZCA9IHRoaXMuYWN0aXZlRGViYXRlLnJvdW5kc1t0aGlzLmRlYmF0ZVJvdW5kSW5kZXhdO1xuICAgIGNvbnN0IG9wdCA9IHJvdW5kPy5vcHRpb25zW2luZGV4XTtcbiAgICBpZiAoIW9wdCkgcmV0dXJuO1xuXG4gICAgdGhpcy5kZWJhdGVMb2NrZWQgPSB0cnVlO1xuICAgIHRoaXMucHVibGljVHJ1c3QgPSBNYXRoLm1heCg1LCBNYXRoLm1pbigxMDAsIHRoaXMucHVibGljVHJ1c3QgKyBvcHQudHJ1c3REZWx0YSkpO1xuICAgIHRoaXMuc2NvcmUgPSBNYXRoLm1heCgwLCB0aGlzLnNjb3JlICsgKG9wdC50cnVzdERlbHRhID4gMCA/IG9wdC50cnVzdERlbHRhICogNSA6IDApKTtcblxuICAgIGZvciAoY29uc3QgayBvZiBNRVRFUl9LRVlTKSB7XG4gICAgICBjb25zdCBkID0gb3B0Lm1ldGVyRGVsdGFzW2tdID8/IDA7XG4gICAgICBpZiAoZCAhPT0gMCkge1xuICAgICAgICAvLyBQdWxsIG1ldGVycyBnZW50bHkgYmFjayB0b3dhcmQgaGVhbHRoeSBjZW50ZXIgd2hlbiBjb3JyZWN0aXZlXG4gICAgICAgIGlmICh0aGlzLm1ldGVyc1trXSA+IEhFQUxUSFlfTUFYICYmIGQgPiAwKSB7XG4gICAgICAgICAgdGhpcy5tZXRlcnNba10gPSBNYXRoLm1heCg1NSwgdGhpcy5tZXRlcnNba10gLSBNYXRoLnJvdW5kKGQgKiAwLjY1KSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5tZXRlcnNba10gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHRoaXMubWV0ZXJzW2tdICsgZCkpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5kZWJhdGVGZWVkYmFjayA9IG9wdC5mZWVkYmFjaztcbiAgICB0aGlzLmVtaXQoJ21ldGVyc0NoYW5nZWQnLCB7IC4uLnRoaXMubWV0ZXJzIH0pO1xuICAgIHRoaXMuZW1pdCgnc2Z4Jywgb3B0LnRydXN0RGVsdGEgPj0gMCA/ICdtZXRlcl91cCcgOiAnbWV0ZXJfZG93bicpO1xuICAgIHRoaXMuZW1pdCgnZ2F2ZWxQdWxzZScsIG9wdC50cnVzdERlbHRhID49IDAgPyAweDM0ZDM5OSA6IDB4Zjg3MTcxKTtcblxuICAgIHRoaXMucmVuZGVySHVkVG9wKCk7XG4gICAgdGhpcy5yZW5kZXJEZWJhdGUoKTtcblxuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHRoaXMuYWR2YW5jZURlYmF0ZVJvdW5kKCksIDExNTApO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVEZWJhdGVUaW1lb3V0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmRlYmF0ZUxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMuZGViYXRlTG9ja2VkID0gdHJ1ZTtcbiAgICB0aGlzLnB1YmxpY1RydXN0ID0gTWF0aC5tYXgoNSwgdGhpcy5wdWJsaWNUcnVzdCAtIDEwKTtcbiAgICB0aGlzLmRlYmF0ZUZlZWRiYWNrID0gJ1RpbWUgZXhwaXJlZCEgVGhlIGF1ZGllbmNlIGdyZXcgcmVzdGxlc3Mgd2FpdGluZyBmb3IgYW4gYW5zd2VyICgtMTAlIFRydXN0KS4nO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ21ldGVyX2Rvd24nKTtcbiAgICB0aGlzLnJlbmRlckh1ZFRvcCgpO1xuICAgIHRoaXMucmVuZGVyRGViYXRlKCk7XG4gICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4gdGhpcy5hZHZhbmNlRGViYXRlUm91bmQoKSwgMTE1MCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VEZWJhdGVSb3VuZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlRGViYXRlKSByZXR1cm47XG4gICAgdGhpcy5kZWJhdGVSb3VuZEluZGV4ICs9IDE7XG4gICAgaWYgKHRoaXMuZGViYXRlUm91bmRJbmRleCA8IHRoaXMuYWN0aXZlRGViYXRlLnJvdW5kcy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuZGViYXRlVGltZUxlZnQgPSBERUJBVEVfUk9VTkRfU0VDT05EUztcbiAgICAgIHRoaXMubGFzdFRpY2tXaG9sZSA9IERFQkFURV9ST1VORF9TRUNPTkRTO1xuICAgICAgdGhpcy5kZWJhdGVMb2NrZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuZGViYXRlRmVlZGJhY2sgPSAnJztcbiAgICAgIHRoaXMucmVuZGVyRGViYXRlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gRGViYXRlIGZpbmlzaGVkIVxuICAgIHRoaXMuYWN0aXZlRGViYXRlID0gbnVsbDtcbiAgICB0aGlzLmVtaXQoJ2FsZXJ0TW9kZUNoYW5nZWQnLCBmYWxzZSk7XG4gICAgdGhpcy5lbWl0KCdiZ21Nb2RlJywgJ2NvdW5jaWwnKTtcbiAgICB0aGlzLmVtaXQoJ3NmeCcsICdyYXRpZnknKTtcbiAgICB0aGlzLnNob3dUb2FzdCgnVG93biBIYWxsIENvbmNsdWRlZCBcdTIwMTQgQ291bmNpbCBSZWNvbnZlbmVkIScpO1xuXG4gICAgaWYgKHRoaXMuYnJpZWZJbmRleCA+PSBQT0xJQ1lfQlJJRUZTLmxlbmd0aCkge1xuICAgICAgdGhpcy5maW5pc2hUZXJtKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5lbWl0KCdzYXZlQ2hlY2twb2ludCcsIHRoaXMuZ2V0U25hcHNob3RGb3JTYXZlKCkpO1xuICAgIHRoaXMucXVldWVCcmllZldpemFyZElmTmVlZGVkKCk7XG4gICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVGVybSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5lbWl0KCdhbGVydE1vZGVDaGFuZ2VkJywgZmFsc2UpO1xuICAgIHRoaXMuZW1pdCgnYmdtTW9kZScsICdjb3VuY2lsJyk7XG4gICAgdGhpcy5lbWl0KCdzZngnLCAncmF0aWZ5Jyk7XG4gICAgdGhpcy5lbWl0KCdnYXZlbFB1bHNlJywgMHhlNmMxNmMpO1xuICAgIHRoaXMuZW1pdCgnY2xlYXJTYXZlJyk7XG4gICAgdGhpcy5zYXZlZFJ1biA9IG51bGw7XG5cbiAgICBjb25zdCBoZWFsdGh5Q291bnQgPSBNRVRFUl9LRVlTLmZpbHRlcihcbiAgICAgIChrKSA9PiB0aGlzLm1ldGVyc1trXSA+PSBIRUFMVEhZX01JTiAmJiB0aGlzLm1ldGVyc1trXSA8PSBIRUFMVEhZX01BWCxcbiAgICApLmxlbmd0aDtcblxuICAgIGNvbnN0IGZpbmFsU2NvcmUgPSB0aGlzLnNjb3JlICsgdGhpcy5wdWJsaWNUcnVzdCAqIDQgKyBoZWFsdGh5Q291bnQgKiA3NTtcbiAgICB0aGlzLnNjb3JlID0gZmluYWxTY29yZTtcblxuICAgIGNvbnN0IHJhdGluZyA9IHRoaXMuY29tcHV0ZVJhdGluZyhoZWFsdGh5Q291bnQsIHRoaXMucHVibGljVHJ1c3QpO1xuICAgIGNvbnN0IG5leHRMaWZldGltZTogTGlmZXRpbWVSZWNvcmRzID0ge1xuICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLmxpZmV0aW1lLmJlc3RTY29yZSwgZmluYWxTY29yZSksXG4gICAgICBiZXN0UmF0aW5nOiBmaW5hbFNjb3JlID49IHRoaXMubGlmZXRpbWUuYmVzdFNjb3JlID8gcmF0aW5nLnRpdGxlIDogdGhpcy5saWZldGltZS5iZXN0UmF0aW5nLFxuICAgICAgY29tcGxldGVkVGVybXM6IHRoaXMubGlmZXRpbWUuY29tcGxldGVkVGVybXMgKyAxLFxuICAgIH07XG4gICAgdGhpcy5saWZldGltZSA9IG5leHRMaWZldGltZTtcbiAgICB0aGlzLmVtaXQoJ3JlY29yZExpZmV0aW1lJywgbmV4dExpZmV0aW1lKTtcblxuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVSYXRpbmcoaGVhbHRoeUNvdW50OiBudW1iZXIsIHRydXN0OiBudW1iZXIpOiB7IHRpdGxlOiBzdHJpbmc7IHN1bW1hcnk6IHN0cmluZyB9IHtcbiAgICBpZiAoaGVhbHRoeUNvdW50ID09PSA0ICYmIHRydXN0ID49IDgwKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB0aXRsZTogJ0x1bWluYXJ5IENpdmljIEFyY2hpdGVjdCcsXG4gICAgICAgIHN1bW1hcnk6ICdBbGwgZm91ciBldGhpY2FsIHBpbGxhcnMgZmluaXNoZWQgaW5zaWRlIHRoZSBIZWFsdGh5IFpvbmUgd2l0aCBzb2FyaW5nIFB1YmxpYyBUcnVzdCEnLFxuICAgICAgfTtcbiAgICB9XG4gICAgaWYgKGhlYWx0aHlDb3VudCA+PSAzICYmIHRydXN0ID49IDYwKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB0aXRsZTogJ0JhbGFuY2VkIFRlY2ggU3Rld2FyZCcsXG4gICAgICAgIHN1bW1hcnk6ICdZb3UgbmF2aWdhdGVkIHRvdWdoIHJlYWwtd29ybGQgdHJhZGUtb2ZmcyB3aXRoIHRob3VnaHRmdWwgZ3VhcmRyYWlscyBhbmQgc3RlYWR5IHB1YmxpYyBjb25maWRlbmNlLicsXG4gICAgICB9O1xuICAgIH1cbiAgICBpZiAoaGVhbHRoeUNvdW50ID49IDIpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHRpdGxlOiAnUHJhZ21hdGljIFBvbGljeSBSZWZvcm1lcicsXG4gICAgICAgIHN1bW1hcnk6ICdZb3UgcGFzc2VkIHByYWN0aWNhbCBydWxlcyB1bmRlciBwcmVzc3VyZSwgdGhvdWdoIGEgZmV3IGV0aGljYWwgcGlsbGFycyBzdGlsbCBuZWVkIGZ1dHVyZSB0dW5pbmcuJyxcbiAgICAgIH07XG4gICAgfVxuICAgIHJldHVybiB7XG4gICAgICB0aXRsZTogJ1R1cmJ1bGVudCBUcmFpbGJsYXplcicsXG4gICAgICBzdW1tYXJ5OiAnWW91ciBjb3VuY2lsIHB1c2hlZCBib2xkIGRlY2lzaW9uc1x1MjAxNHJlcGxheSB0byBkaXNjb3ZlciBob3cgQ2l2aWMgVG9vbHMgYW5kIGJhbGFuY2VkIGNsYXVzZXMga2VlcCBhbGwgNCBtZXRlcnMgaGVhbHRoeSEnLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIG9wZW5HbG9zc2FyeSh0ZXJtOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU9wZW4gPSB0cnVlO1xuICAgIHRoaXMuZm9jdXNlZEdsb3NzYXJ5VGVybSA9IHRlcm07XG4gICAgdGhpcy5lbWl0KCdzZngnLCAnY2hpbWUnKTtcbiAgICB0aGlzLnJlbmRlck1vZGFsKCk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmZvY3VzZWRHbG9zc2FyeVRlcm0gPSBudWxsO1xuICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgdGhpcy5yZW5kZXJNb2RhbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNb2RhbCgpOiB2b2lkIHtcbiAgICAvLyBQcmlvcml0eTogR2xvc3NhcnkgPiBUdXRvcmlhbCA+IFdpemFyZCA+IEVuZC1vZi1UZXJtIFN1bW1hcnlcbiAgICBpZiAodGhpcy5nbG9zc2FyeU9wZW4pIHtcbiAgICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgICBjb25zdCBmb2N1c2VkID0gdGhpcy5mb2N1c2VkR2xvc3NhcnlUZXJtID8gZmluZEdsb3NzYXJ5RW50cnkodGhpcy5mb2N1c2VkR2xvc3NhcnlUZXJtKSA6IG51bGw7XG4gICAgICBjb25zdCBlbnRyaWVzID0gZm9jdXNlZCA/IFtmb2N1c2VkXSA6IEdMT1NTQVJZX0VOVFJJRVM7XG5cbiAgICAgIHRoaXMubW9kYWxCYWNrZHJvcC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5QbGFpbi1MYW5ndWFnZSBDaXZpYyBHbG9zc2FyeTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtmb2N1c2VkID8gZXNjYXBlSHRtbChmb2N1c2VkLnBsYWluVGl0bGUpIDogJ0tleSBUZXJtcyBpbiBQbGFpbiBMYW5ndWFnZSd9PC9oMj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktbGlzdFwiPlxuICAgICAgICAgICAgJHtlbnRyaWVzXG4gICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgKGUpID0+IGBcbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPiR7ZXNjYXBlSHRtbChlLnBsYWluVGl0bGUpfTwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2VzY2FwZUh0bWwoZS5kZWZpbml0aW9uKX08L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktZGVmXCIgc3R5bGU9XCJtYXJnaW4tdG9wOjRweDsgY29sb3I6I2U2YzE2YztcIj48c3Ryb25nPkV4YW1wbGU6PC9zdHJvbmc+ICR7ZXNjYXBlSHRtbChlLmV4YW1wbGUpfTwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIGAsXG4gICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICAke2ZvY3VzZWQgPyAnPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgaWQ9XCJidG4tYWxsLXRlcm1zXCI+VmlldyBBbGwgVGVybXM8L2J1dHRvbj4nIDogJyd9XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tY2xvc2UtZ2xvc3NhcnlcIj5Hb3QgSXQ8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICB0aGlzLm1vZGFsQmFja2Ryb3AucXVlcnlTZWxlY3RvcignI2J0bi1hbGwtdGVybXMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuZm9jdXNlZEdsb3NzYXJ5VGVybSA9IG51bGw7XG4gICAgICAgIHRoaXMucmVuZGVyTW9kYWwoKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5tb2RhbEJhY2tkcm9wLnF1ZXJ5U2VsZWN0b3IoJyNidG4tY2xvc2UtZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndHV0b3JpYWwnKSB7XG4gICAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwXTtcbiAgICAgIGNvbnN0IGlzTGFzdCA9IHRoaXMudHV0b3JpYWxTdGVwID49IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDE7XG5cbiAgICAgIHRoaXMubW9kYWxCYWNrZHJvcC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj4ke2VzY2FwZUh0bWwoc3RlcC5leWVicm93KX08L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7ZXNjYXBlSHRtbChzdGVwLnRpdGxlKX08L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtlc2NhcGVIdG1sKHN0ZXAuYm9keSl9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGlkPVwiYnRuLXNraXAtdHV0XCI+U2tpcCBUdXRvcmlhbDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLW5leHQtdHV0XCI+JHtpc0xhc3QgPyAnQmVnaW4gQnJpZWYgMScgOiAnTmV4dCBcdTIxOTInfTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIHRoaXMubW9kYWxCYWNrZHJvcC5xdWVyeVNlbGVjdG9yKCcjYnRuLXNraXAtdHV0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgICAgICB0aGlzLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICAgIHRoaXMucXVldWVCcmllZldpemFyZElmTmVlZGVkKCk7XG4gICAgICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMubW9kYWxCYWNrZHJvcC5xdWVyeVNlbGVjdG9yKCcjYnRuLW5leHQtdHV0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgICAgICBpZiAoaXNMYXN0KSB7XG4gICAgICAgICAgdGhpcy50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICAgICAgdGhpcy5xdWV1ZUJyaWVmV2l6YXJkSWZOZWVkZWQoKTtcbiAgICAgICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMudHV0b3JpYWxTdGVwICs9IDE7XG4gICAgICAgICAgdGhpcy5yZW5kZXJNb2RhbCgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hY3RpdmVXaXphcmQpIHtcbiAgICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgICB0aGlzLm1vZGFsQmFja2Ryb3AuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1leWVicm93XCI+JHtlc2NhcGVIdG1sKHRoaXMuYWN0aXZlV2l6YXJkLmV5ZWJyb3cpfTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtlc2NhcGVIdG1sKHRoaXMuYWN0aXZlV2l6YXJkLnRpdGxlKX08L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtsaW5rR2xvc3NhcnlUZXJtcyh0aGlzLmFjdGl2ZVdpemFyZC5ib2R5KX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLWRpc21pc3Mtd2l6YXJkXCI+Q29udGludWU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5tb2RhbEJhY2tkcm9wLnF1ZXJ5U2VsZWN0b3IoJyNidG4tZGlzbWlzcy13aXphcmQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuZW1pdCgnc2Z4JywgJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuYWN0aXZlV2l6YXJkID0gdGhpcy53aXphcmRRdWV1ZS5zaGlmdCgpID8/IG51bGw7XG4gICAgICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgICBjb25zdCBoZWFsdGh5Q291bnQgPSBNRVRFUl9LRVlTLmZpbHRlcihcbiAgICAgICAgKGspID0+IHRoaXMubWV0ZXJzW2tdID49IEhFQUxUSFlfTUlOICYmIHRoaXMubWV0ZXJzW2tdIDw9IEhFQUxUSFlfTUFYLFxuICAgICAgKS5sZW5ndGg7XG4gICAgICBjb25zdCByYXRpbmcgPSB0aGlzLmNvbXB1dGVSYXRpbmcoaGVhbHRoeUNvdW50LCB0aGlzLnB1YmxpY1RydXN0KTtcblxuICAgICAgY29uc3QgbWV0ZXJzSHRtbCA9IE1FVEVSX0tFWVMubWFwKChrKSA9PiB7XG4gICAgICAgIGNvbnN0IHZhbCA9IE1hdGgucm91bmQodGhpcy5tZXRlcnNba10pO1xuICAgICAgICBjb25zdCBvayA9IHZhbCA+PSBIRUFMVEhZX01JTiAmJiB2YWwgPD0gSEVBTFRIWV9NQVg7XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktbWV0ZXJcIiBzdHlsZT1cImJvcmRlcjogMXB4IHNvbGlkICR7b2sgPyAncmdiYSg1MiwyMTEsMTUzLDAuNDUpJyA6ICdyZ2JhKDI0OCwxMTMsMTEzLDAuNTUpJ307XCI+XG4gICAgICAgICAgICA8c3BhbiBzdHlsZT1cImNvbG9yOiR7TUVURVJfTUVUQVtrXS5jb2xvcn07XCI+JHtlc2NhcGVIdG1sKE1FVEVSX01FVEFba10ubGFiZWwpfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPiR7dmFsfSUgJHtvayA/ICdcdTI3MTMnIDogJ1x1MjZBMFx1RkUwRid9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfSkuam9pbignJyk7XG5cbiAgICAgIGNvbnN0IGxvZ0h0bWwgPSB0aGlzLmRlY2lzaW9uc1xuICAgICAgICAubWFwKFxuICAgICAgICAgIChkKSA9PiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktbG9nLWl0ZW1cIj5cbiAgICAgICAgICAgIDxzdHJvbmc+QnJpZWYgJHtkLmJyaWVmTnVtYmVyfTo8L3N0cm9uZz4gJHtlc2NhcGVIdG1sKGQuY2xhdXNlVGl0bGUpfVxuICAgICAgICAgICAgJHtkLnRvb2xDaG9pY2VzLmxlbmd0aCA/IGA8YnIvPjxzcGFuIHN0eWxlPVwiY29sb3I6dmFyKC0tdGV4dC1tdXRlZCk7XCI+R3VhcmRyYWlsczogJHtlc2NhcGVIdG1sKGQudG9vbENob2ljZXMuam9pbignIFx1MjAyMiAnKSl9PC9zcGFuPmAgOiAnJ31cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYCxcbiAgICAgICAgKVxuICAgICAgICAuam9pbignJyk7XG5cbiAgICAgIHRoaXMubW9kYWxCYWNrZHJvcC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5FbmQtb2YtVGVybSBDb3VuY2lsIFN1bW1hcnk8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlx1RDgzQ1x1REZDNiAke2VzY2FwZUh0bWwocmF0aW5nLnRpdGxlKX08L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtlc2NhcGVIdG1sKHJhdGluZy5zdW1tYXJ5KX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLW1ldGEtcm93XCIgc3R5bGU9XCJqdXN0aWZ5LWNvbnRlbnQ6ZmxleC1zdGFydDtcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXBpbGxcIiBzdHlsZT1cImNvbG9yOnZhcigtLWdvbGQpO1wiPkNpdmljIFNjb3JlOiAke3RoaXMuc2NvcmV9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtcGlsbFwiPlB1YmxpYyBUcnVzdDogJHt0aGlzLnB1YmxpY1RydXN0fSU8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1waWxsXCI+SGVhbHRoeSBQaWxsYXJzOiAke2hlYWx0aHlDb3VudH0gLyA0PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LW1ldGVyc1wiPiR7bWV0ZXJzSHRtbH08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1sb2dcIj4ke2xvZ0h0bWx9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGlkPVwiYnRuLXN1bW1hcnktdGl0bGVcIj5NYWluIE1lbnU8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1uZXctdGVybVwiPlN0YXJ0IE5ldyBUZXJtPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgdGhpcy5tb2RhbEJhY2tkcm9wLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbmV3LXRlcm0nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc3RhcnROZXdHYW1lKHRydWUpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLm1vZGFsQmFja2Ryb3AucXVlcnlTZWxlY3RvcignI2J0bi1zdW1tYXJ5LXRpdGxlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmVtaXQoJ3NmeCcsICdjbGljaycpO1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5pbm5lckhUTUwgPSAnJztcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxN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YUFBYSxFQUFFLFlBQVksSUFBSyxRQUFRLEVBQUc7QUFBQSxjQUMzQyxVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLFFBQVE7QUFBQSxjQUNSLE1BQU07QUFBQSxjQUNOLFlBQVk7QUFBQSxjQUNaLGFBQWEsRUFBRSxZQUFZLElBQUssUUFBUSxFQUFHO0FBQUEsY0FDM0MsVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FDRSxRQUFRO0FBQUEsY0FDUixNQUFNO0FBQUEsY0FDTixZQUFZO0FBQUEsY0FDWixhQUFhLEVBQUUsWUFBWSxHQUFJLFFBQVEsRUFBRztBQUFBLGNBQzFDLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsUUFBUTtBQUFBLGNBQ1IsTUFBTTtBQUFBLGNBQ04sWUFBWTtBQUFBLGNBQ1osYUFBYSxFQUFFLFlBQVksR0FBSSxRQUFRLEtBQUssUUFBUSxHQUFHO0FBQUEsY0FDdkQsVUFBVTtBQUFBLFlBQ1o7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLFFBQ0E7QUFBQSxVQUNFLFNBQVM7QUFBQSxVQUNULE1BQU07QUFBQSxVQUNOLFNBQ0U7QUFBQSxVQUNGLFNBQVM7QUFBQSxZQUNQO0FBQUEsY0FDRSxRQUFRO0FBQUEsY0FDUixNQUFNO0FBQUEsY0FDTixZQUFZO0FBQUEsY0FDWixhQUFhLEVBQUUsWUFBWSxJQUFLLFFBQVEsRUFBRztBQUFBLGNBQzNDLFVBQVU7QUFBQSxZQUNaO0FBQUEsWUFDQTtBQUFBLGNBQ0UsUUFBUTtBQUFBLGNBQ1IsTUFBTTtBQUFBLGNBQ04sWUFBWTtBQUFBLGNBQ1osYUFBYSxFQUFFLFlBQVksSUFBSyxRQUFRLEVBQUc7QUFBQSxjQUMzQyxVQUFVO0FBQUEsWUFDWjtBQUFBLFlBQ0E7QUFBQSxjQUNFLFFBQVE7QUFBQSxjQUNSLE1BQU07QUFBQSxjQUNOLFlBQVk7QUFBQSxjQUNaLGFBQWEsRUFBRSxZQUFZLEdBQUksUUFBUSxFQUFHO0FBQUEsY0FDMUMsVUFBVTtBQUFBLFlBQ1o7QUFBQSxZQUNBO0FBQUEsY0FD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TUFDRSxNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixZQUNFO0FBQUEsTUFDRixTQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxNQUNaLFlBQ0U7QUFBQSxNQUNGLFNBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sWUFBWTtBQUFBLE1BQ1osWUFDRTtBQUFBLE1BQ0YsU0FDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixZQUNFO0FBQUEsTUFDRixTQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxNQUNaLFlBQ0U7QUFBQSxNQUNGLFNBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sWUFBWTtBQUFBLE1BQ1osWUFDRTtBQUFBLE1BQ0YsU0FDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixZQUNFO0FBQUEsTUFDRixTQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxNQUNaLFlBQ0U7QUFBQSxNQUNGLFNBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sWUFBWTtBQUFBLE1BQ1osWUFDRTtBQUFBLE1BQ0YsU0FDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixZQUNFO0FBQUEsTUFDRixTQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxNQUNaLFlBQ0U7QUFBQSxNQUNGLFNBQ0U7QUFBQSxJQUNKO0FBQUEsRUFDRjtBQUVPLFdBQVMsa0JBQWtCLE1BQXlDO0FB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QyxZQUFZO0FBQ25DLFdBQUssVUFBVSxjQUFjLE9BQU87QUFBQSxJQUN0QyxDQUFDO0FBR0QsVUFBTSxDQUFDLFVBQVUsUUFBUSxJQUFJLE1BQU0sUUFBUSxJQUFJO0FBQUEsTUFDN0MsVUFBZ0MsVUFBVSxJQUFJO0FBQUEsTUFDOUMsVUFBMkIsY0FBYyxnQkFBZ0I7QUFBQSxJQUMzRCxDQUFDO0FBQ0QsT0FBRyxtQkFBbUIsVUFBVSxFQUFFLEdBQUcsa0JBQWtCLEdBQUcsU0FBUyxHQUFHLE1BQU0sUUFBUSxDQUFDO0FBRXJGO0FBQUEsTUFDRSxNQUFNO0FBQ0osY0FBTSxTQUFTLEdBQUcsVUFBVTtBQUM1QixZQUFJLFdBQVcsYUFBYSxXQUFXLFVBQVU7QUFDL0MsaUJBQU8sRUFBRSxDQUFDLFFBQVEsR0FBRyxHQUFHLG1CQUFtQixFQUFFO0FBQUEsUUFDL0M7QUFDQSxlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsRUFBRSxZQUFZLEtBQU07QUFBQSxJQUN0QjtBQUdBLFFBQUksV0FBVyxZQUFZLElBQUk7QUFDL0IsYUFBUyxVQUFVLEtBQW1CO0FBQ3BDLFlBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksSUFBSSxNQUFNLFlBQVksR0FBSSxDQUFDO0FBQzdELGlCQUFXO0FBQ1gsU0FBRyxLQUFLLEVBQUU7QUFDViw0QkFBc0IsU0FBUztBQUFBLElBQ2pDO0FBQ0EsMEJBQXNCLFNBQVM7QUFHL0IsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPLEdBQUcsZUFBZTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssVUFBVSxJQUFJLENBQUM7QUFDbkQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGFBQUcsS0FBSyxFQUFFO0FBQUEsUUFDWjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixXQUFHLFVBQVUsSUFBSTtBQUNqQixZQUFJLGFBQWEsT0FBTyxTQUFTLEdBQUc7QUFDbEMsdUJBQWEsTUFBTSxNQUFNO0FBQUEsUUFDM0I7QUFBQSxNQUNGO0FBQUEsTUFDQSxTQUFTO0FBQ1AsV0FBRyxVQUFVLEtBQUs7QUFDbEIsWUFBSSxhQUFhLE9BQU8sU0FBUyxHQUFHO0FBQ2xDLHVCQUFhLE1BQU0sT0FBTztBQUFBLFFBQzVCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsYUFBYSxlQUFlLE9BQU87QUFDakMsV0FBRyxhQUFhLFlBQVk7QUFBQSxNQUM5QjtBQUFBLE1BQ0EsdUJBQXVCO0FBQ3JCLFdBQUcsdUJBQXVCLFFBQVE7QUFBQSxNQUNwQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciJdCn0K
