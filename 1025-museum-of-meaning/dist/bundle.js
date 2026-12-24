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

  // ../tmp/pf-build-phaser-shim-INSWNs/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-INSWNs/phaser-global-shim.cjs"(exports, module) {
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
  var AUDIO_TRACKS = {
    bgm: "assets/audio/gallery_bgm.mp3",
    place: "assets/audio/sfx_place.wav",
    tooltip: "assets/audio/sfx_tooltip.wav",
    dialogue: "assets/audio/sfx_dialogue.wav",
    reputation: "assets/audio/sfx_reputation.wav",
    spark: "assets/audio/sfx_spark.wav",
    room_complete: "assets/audio/sfx_room_complete.wav"
  };
  var GalleryAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "museum_of_meaning_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load(AUDIO_TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playSfx(key, rate = 1) {
      this.manager.unlock();
      this.manager.playSfx(key, { rate, jitter: 0.03 });
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/scenes/GalleryScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/content.ts
  var AESTHETIC_LENSES = {
    form: {
      id: "form",
      name: "Form",
      formalTerm: "Formalism",
      shortDef: "Focuses on what you can see: lines, shapes, colors, symmetry, and balance.",
      plainExample: "Noticing how a bold blue square calms your eyes through pure color and clean edges.",
      guidingQuestion: "How do the shapes, colors, and patterns work together?",
      colorHex: "#2b679b",
      colorInt: 2844571
    },
    expression: {
      id: "expression",
      name: "Emotional Expression",
      formalTerm: "Expressionism",
      shortDef: "Focuses on feelings, mood, energy, and the artist sharing an inner experience.",
      plainExample: "Feeling joy, awe, or nostalgia from vibrant brushstrokes or lively community imagery.",
      guidingQuestion: "What feeling or personal voice does this artwork spark in you?",
      colorHex: "#c44a3f",
      colorInt: 12864063
    },
    context: {
      id: "context",
      name: "Cultural Context",
      formalTerm: "Institutional & Cultural Theory",
      shortDef: "Focuses on history, community, traditions, and where or why the work is displayed.",
      plainExample: "Understanding a ceremonial mask or street mural through the people and stories behind it.",
      guidingQuestion: "What community, tradition, or conversation gives this work meaning?",
      colorHex: "#6e4c8f",
      colorInt: 7228559
    },
    craft: {
      id: "craft",
      name: "Craft & Function",
      formalTerm: "Functional Design",
      shortDef: "Focuses on skilled hands, materials, technique, and beauty in everyday usefulness.",
      plainExample: "Admiring how a potter balances clay thickness and glaze so a bowl feels great to hold.",
      guidingQuestion: "What skill, material mastery, or useful purpose makes this work shine?",
      colorHex: "#2b7a57",
      colorInt: 2849367
    }
  };
  var LENS_ORDER = ["form", "expression", "context", "craft"];
  var ARTWORKS = [
    {
      id: "monochrome",
      title: "Blue Horizon Study",
      artistLine: "Minimalist Studio, 1964",
      medium: "Acrylic on linen canvas",
      displayType: "wall",
      textureKey: "art_monochrome",
      thumbPath: "assets/artworks/thumbs/art_monochrome.png",
      shortDesc: "A luminous ultramarine square floating inside a calm pale frame. Simple at a glance, deeply hypnotic up close.",
      strongLenses: ["form", "expression"],
      plaqueOptions: [
        "Notice how pure color and crisp geometry quiet the room.",
        "Stand close for five seconds: does the blue feel peaceful or bold?",
        "Sometimes removing extra details lets a single color speak."
      ],
      critique: {
        visitorKind: "skeptic",
        visitorName: "Arthur",
        visitorRole: "Playful Skeptic",
        quote: "Hold on\u2014anyone with tape and blue paint could make a square! Why does this belong in a museum?",
        choices: [
          {
            id: "mono_form",
            lensId: "form",
            label: "Defend with Form",
            text: "Look closely at the proportions and glow of that blue. Formalism says pure color, edge, and balance can move us without needing a picture of a thing.",
            visitorReply: "Huh\u2026 when I step back, the square really does seem to float! I never noticed the light border before.",
            insight: "Formalism values visual elements\u2014like color, shape, and proportion\u2014for their own sake.",
            reputationBase: 120,
            sparkBase: 30
          },
          {
            id: "mono_expr",
            lensId: "expression",
            label: "Defend with Emotional Expression",
            text: "Art does not need lots of details to create a mood. The artist distilled the quiet awe of a twilight sky into one intense emotional color.",
            visitorReply: "Fair point! It actually feels surprisingly peaceful\u2014like staring at deep water.",
            insight: "Expressionism asks whether an artwork communicates a genuine mood or feeling.",
            reputationBase: 110,
            sparkBase: 25
          },
          {
            id: "mono_weak",
            lensId: "weak",
            label: "Brush off the question",
            text: "Well, it is in a fancy frame and famous collectors like it, so it must be art.",
            visitorReply: "Hmm, a fancy frame alone does not convince me! I want to know what makes it meaningful.",
            insight: "Good curators explain *why* a piece matters rather than relying on price or status alone.",
            reputationBase: 40,
            sparkBase: 10
          }
        ]
      }
    },
    {
      id: "bowl",
      title: "Quiet Vessel",
      artistLine: "Kiln Collective, 2022",
      medium: "Hand-thrown stoneware & celadon glaze",
      displayType: "pedestal",
      textureKey: "art_bowl",
      thumbPath: "assets/artworks/thumbs/art_bowl.png",
      shortDesc: "A softly curved ceramic bowl with a translucent green glaze and warm unglazed clay rim.",
      strongLenses: ["craft", "form"],
      plaqueOptions: [
        "Shaped by hand on a spinning wheel so its weight rests lightly in your palms.",
        "Everyday objects can carry centuries of kiln mastery and quiet grace.",
        "Look at the swirling glaze pool inside\u2014each firing is one of a kind."
      ],
      critique: {
        visitorKind: "skeptic",
        visitorName: "Arthur",
        visitorRole: "Playful Skeptic",
        quote: "Isn\u2019t a ceramic bowl just for soup? Why put a kitchen dish on a marble pedestal?",
        choices: [
          {
            id: "bowl_craft",
            lensId: "craft",
            label: "Defend with Craft & Function",
            text: "Functional Design celebrates everyday usefulness elevated by mastery! Balancing clay thickness, heat, and glaze takes years of skill.",
            visitorReply: "You know, I would actually feel happier eating soup from something crafted with that much care!",
            insight: "Functional Design bridges art and daily life\u2014usefulness does not disqualify something from being art.",
            reputationBase: 120,
            sparkBase: 30
          },
          {
            id: "bowl_form",
            lensId: "form",
            label: "Defend with Form",
            text: "Even without holding soup, look at its gentle curve, glossy celadon swirl, and contrast with the raw clay rim\u2014it is a sculpture in balance.",
            visitorReply: "Oh, I see the swirling green pattern inside now. It really is sculptural!",
            insight: "Viewing a useful object through Form highlights its shape, texture, and visual harmony.",
            reputationBase: 110,
            sparkBase: 25
          },
          {
            id: "bowl_weak",
            lensId: "weak",
            label: "Say it is too fragile to use",
            text: "It is art because nobody is allowed to touch or use it anymore.",
            visitorReply: 'That sounds a bit sad for a bowl! Surely its beauty comes from more than a "Do Not Touch" sign.',
            insight: "Museums protect fragile objects, but the artistry comes from how they were designed and made.",
            reputationBase: 40,
            sparkBase: 10
          }
        ]
      }
    },
    {
      id: "mural",
      title: "Neighborhood Pulse",
      artistLine: "Eastside Youth Muralists, 2023",
      medium: "Acrylic & spray pigment on panel",
      displayType: "wall",
      textureKey: "art_mural",
      thumbPath: "assets/artworks/thumbs/art_mural.png",
      shortDesc: "Bold rising sunbeams, reaching hands, and neighborhood rooftops bursting with coral, teal, and gold.",
      strongLenses: ["context", "expression"],
      plaqueOptions: [
        "Painted collaboratively by neighbors to celebrate belonging and shared hope.",
        "Warm coral and sunlit gold turn a city wall into a gathering place.",
        "Street murals bring public voices directly into the story of art."
      ],
      critique: {
        visitorKind: "student",
        visitorName: "Maya",
        visitorRole: "Curious Student",
        quote: "Wait\u2014this looks like the murals by my bus stop! Can neighborhood street art really belong in a museum?",
        choices: [
          {
            id: "mural_context",
            lensId: "context",
            label: "Defend with Cultural Context",
            text: "Absolutely! Cultural Context shows that art grows from real communities. Displaying it here honors the neighborhood voices who created it.",
            visitorReply: "That is awesome! It makes me feel like my own neighborhood\u2019s stories matter in a museum.",
            insight: "Institutional & Cultural Theory explores how communities and museums decide whose stories get shared.",
            reputationBase: 120,
            sparkBase: 30
          },
          {
            id: "mural_expr",
            lensId: "expression",
            label: "Defend with Emotional Expression",
            text: "Look at those reaching hands and bright sunrise colors\u2014you can practically feel the pride, warmth, and energy of the artists.",
            visitorReply: "Yes! It instantly puts me in a good mood\u2014I want to sketch those colors in my notebook!",
            insight: "Expressionism highlights how colors and symbols transmit joy, hope, and human connection.",
            reputationBase: 110,
            sparkBase: 25
          },
          {
            id: "mural_weak",
            lensId: "weak",
            label: "Say street art only counts indoors",
            text: "It only became real art once we put a wooden frame around it and hung it here.",
            visitorReply: "Wait, so the mural outside my school isn\u2019t art? That doesn\u2019t seem right!",
            insight: "A museum frame spotlights an artwork, but great street art already holds meaning in its neighborhood.",
            reputationBase: 40,
            sparkBase: 10
          }
        ]
      }
    },
    {
      id: "fresco",
      title: "Sunlit Courtyard",
      artistLine: "Renaissance Plaster Workshop, c. 1490",
      medium: "Mineral pigment on wet lime plaster",
      displayType: "wall",
      textureKey: "art_fresco",
      thumbPath: "assets/artworks/thumbs/art_fresco.png",
      shortDesc: "Arched stone walkways and tall cypress trees painted in crisp geometric perspective using warm earth pigments.",
      strongLenses: ["form", "craft"],
      plaqueOptions: [
        "Notice how every archway pulls your gaze smoothly toward the sunlit center.",
        "Artists had to paint fast\u2014mineral pigments bond permanently into wet plaster.",
        "Classical geometry turns a flat wall into a window onto a quiet courtyard."
      ],
      critique: {
        visitorKind: "lover",
        visitorName: "Elena",
        visitorRole: "Art Enthusiast",
        quote: "I love how peaceful this fresco feels, yet it looks so mathematical! What makes old plaster paintings so admired?",
        choices: [
          {
            id: "fresco_form",
            lensId: "form",
            label: "Defend with Form",
            text: "Look at the repeating arches and vanishing point\u2014the artist used geometric perspective to create calm harmony and depth.",
            visitorReply: "Oh! My eyes travel straight down the columns into the garden. That geometry is pure magic!",
            insight: "Formalism reveals how visual structure\u2014like perspective and symmetry\u2014guides our eyes.",
            reputationBase: 120,
            sparkBase: 30
          },
          {
            id: "fresco_craft",
            lensId: "craft",
            label: "Defend with Craft & Function",
            text: "Fresco painters mixed mineral pigments into wet plaster before it dried\u2014no undo button! That technical mastery helped it survive for centuries.",
            visitorReply: "No undo button?! Knowing how fast and carefully they worked makes me admire every brushstroke!",
            insight: "Craft & Function appreciates the demanding techniques and durable materials behind an artwork.",
            reputationBase: 110,
            sparkBase: 25
          },
          {
            id: "fresco_weak",
            lensId: "weak",
            label: "Say older is always better",
            text: "Anything over 500 years old is automatically better than modern art.",
            visitorReply: "Age is fascinating, sure, but I think new art can be just as moving as old art!",
            insight: "Age gives historical value, yet every era\u2014past and present\u2014offers rich artistic ideas.",
            reputationBase: 40,
            sparkBase: 10
          }
        ]
      }
    },
    {
      id: "pixel",
      title: "Algorithmic Garden",
      artistLine: "Lin & Code Studio, 2025",
      medium: "Generative pixel display",
      displayType: "wall",
      textureKey: "art_pixel",
      thumbPath: "assets/artworks/thumbs/art_pixel.png",
      shortDesc: "Symmetrical glowing blossoms woven from mathematical rules, shimmering in indigo, cyan, and amber.",
      strongLenses: ["form", "context"],
      plaqueOptions: [
        "Code can be a paintbrush: human rules guide every symmetrical petal.",
        "Tiny pixel grids bloom into kaleidoscopic geometry before your eyes.",
        "Digital artists expand what tools count as creative expression today."
      ],
      critique: {
        visitorKind: "student",
        visitorName: "Maya",
        visitorRole: "Curious Student",
        quote: "Whoa, cool pixels! Wait\u2014if the artist wrote computer code to generate these flowers, does it still count as real art?",
        choices: [
          {
            id: "pixel_form",
            lensId: "form",
            label: "Defend with Form",
            text: "Totally! The artist designed the symmetry, rhythm, and glowing color palette. Code is just a new tool for creating stunning visual form.",
            visitorReply: "Like how math and art team up! I want to try coding my own pixel patterns after school!",
            insight: "Artists have always adopted new tools\u2014from brushes to cameras to code\u2014to craft compelling form.",
            reputationBase: 120,
            sparkBase: 30
          },
          {
            id: "pixel_context",
            lensId: "context",
            label: "Defend with Cultural Context",
            text: "Every era invents new art mediums. Just as photography was once questioned, digital generative art reflects our connected modern world.",
            visitorReply: "Whoa, people used to debate whether cameras were art too? That puts digital art in perspective!",
            insight: "Cultural Context reminds us that definitions of art evolve alongside society and technology.",
            reputationBase: 115,
            sparkBase: 28
          },
          {
            id: "pixel_weak",
            lensId: "weak",
            label: "Say computers do all the work",
            text: "The computer basically made it by itself, we just liked the neon lights.",
            visitorReply: "Aw, I bet the programmer worked super hard designing those rules and colors!",
            insight: "Behind generative art is a human creator making intentional choices about rules, color, and mood.",
            reputationBase: 40,
            sparkBase: 10
          }
        ]
      }
    },
    {
      id: "textile",
      title: "Ancestral Loom",
      artistLine: "Highland Weavers Guild",
      medium: "Hand-dyed wool tapestry",
      displayType: "wall",
      textureKey: "art_textile",
      thumbPath: "assets/artworks/thumbs/art_textile.png",
      shortDesc: "Interlocking diamond and zigzag motifs dyed with natural terracotta, indigo, and ochre wool.",
      strongLenses: ["craft", "context"],
      plaqueOptions: [
        "Each diamond motif carries weaving patterns passed down across generations.",
        "Spun, naturally dyed, and hand-loomed\u2014textile art blends warmth with precision.",
        "Look closely at the woven rhythm: thread becomes storytelling."
      ],
      critique: {
        visitorKind: "lover",
        visitorName: "Elena",
        visitorRole: "Art Enthusiast",
        quote: "These woven patterns are breathtaking! Why did older museums sometimes leave textiles out of fine-art galleries?",
        choices: [
          {
            id: "textile_context",
            lensId: "context",
            label: "Defend with Cultural Context",
            text: 'In the past, some institutions unfairly separated "craft" from "fine art." Today we recognize woven tapestries as vital cultural storytelling.',
            visitorReply: "I am so glad museums are broadening the story! Every diamond motif feels rich with heritage.",
            insight: "Institutional Theory helps us notice\u2014and question\u2014how museums choose what traditions get honored.",
            reputationBase: 120,
            sparkBase: 30
          },
          {
            id: "textile_craft",
            lensId: "craft",
            label: "Defend with Craft & Function",
            text: "Dyeing wool from plants and keeping exact tension across hundreds of threads takes extraordinary skill\u2014and it warms a home while beautifying it.",
            visitorReply: "Combining warmth, patience, and mathematical precision\u2014that truly is mastery!",
            insight: "Craft & Function celebrates the deep knowledge embedded in hands-on making.",
            reputationBase: 115,
            sparkBase: 28
          },
          {
            id: "textile_weak",
            lensId: "weak",
            label: "Call it just a nice rug",
            text: "Honestly, it is mostly here because the colors match our wooden floor.",
            visitorReply: "Oh dear\u2014there is clearly generations of artistry here, much more than matching decor!",
            insight: "Honoring an artwork means engaging with its makers and tradition, not just its decorative match.",
            reputationBase: 40,
            sparkBase: 10
          }
        ]
      }
    },
    {
      id: "kinetic",
      title: "Wind Pendulum",
      artistLine: "Mid-Century Sculpture Lab, 1958",
      medium: "Brushed brass, painted steel & stone",
      displayType: "pedestal",
      textureKey: "art_kinetic",
      thumbPath: "assets/artworks/thumbs/art_kinetic.png",
      shortDesc: "Delicate brass arms holding balanced primary-colored crescents and spheres that sway gently in air currents.",
      strongLenses: ["form", "craft"],
      plaqueOptions: [
        "A gentle breeze turns engineering balance into a quiet dance.",
        "Primary red, blue, and black shapes trace ever-changing constellations in midair.",
        "Sculpture does not have to stay still\u2014motion itself can be part of the form."
      ],
      critique: {
        visitorKind: "skeptic",
        visitorName: "Arthur",
        visitorRole: "Playful Skeptic",
        quote: "Is this a sculpture or a science-class mobile? It keeps moving every time someone walks past!",
        choices: [
          {
            id: "kinetic_form",
            lensId: "form",
            label: "Defend with Form",
            text: "Movement *is* the composition! Its balanced shapes and primary colors redraw fresh geometric harmony every second.",
            visitorReply: "Aha! So it is a drawing in three-dimensional space that never repeats the exact same pose!",
            insight: "Formalism can include time and motion\u2014kinetic art turns balance itself into visual rhythm.",
            reputationBase: 120,
            sparkBase: 30
          },
          {
            id: "kinetic_craft",
            lensId: "craft",
            label: "Defend with Craft & Function",
            text: "Look at the physics and metalwork! Every brass joint is weighted to the gram so the whole sculpture floats effortlessly.",
            visitorReply: "Precision engineering meets playfulness\u2014I have to respect that kind of craftsmanship!",
            insight: "Art and engineering often work hand-in-hand in kinetic and functional design.",
            reputationBase: 115,
            sparkBase: 28
          },
          {
            id: "kinetic_weak",
            lensId: "weak",
            label: "Tell them not to breathe near it",
            text: "Please stand still so it stops moving\u2014sculptures are supposed to stay frozen.",
            visitorReply: "Wait, I think the artist actually *wanted* it to sway with the breeze!",
            insight: "Kinetic artists invite gentle motion and interaction as part of the viewer\u2019s experience.",
            reputationBase: 40,
            sparkBase: 10
          }
        ]
      }
    },
    {
      id: "mask",
      title: "Festival Sun Mask",
      artistLine: "Carvers of the Solstice Tradition",
      medium: "Carved hardwood & mineral pigments",
      displayType: "wall",
      textureKey: "art_mask",
      thumbPath: "assets/artworks/thumbs/art_mask.png",
      shortDesc: "Radiant carved sun rays and bold ochre, crimson, and chalk motifs created for seasonal community celebrations.",
      strongLenses: ["context", "expression"],
      plaqueOptions: [
        "Created to be worn in music and dance during seasonal community festivals.",
        "Bold carved rays and earth pigments radiate celebration and reverence.",
        "Imagine this mask alive in firelight, drumming, and shared joy."
      ],
      critique: {
        visitorKind: "lover",
        visitorName: "Elena",
        visitorRole: "Art Enthusiast",
        quote: "This mask feels so powerful! Should we think of it as a museum sculpture, or as part of a living celebration?",
        choices: [
          {
            id: "mask_context",
            lensId: "context",
            label: "Defend with Cultural Context",
            text: "Both\u2014by sharing its cultural story! Remembering the festival music and community purpose keeps its true meaning alive here.",
            visitorReply: "Knowing it was made for dance and seasonal celebration makes the carved sun rays feel alive!",
            insight: "Cultural Context helps museum visitors respect an object\u2019s living heritage and original purpose.",
            reputationBase: 120,
            sparkBase: 30
          },
          {
            id: "mask_expr",
            lensId: "expression",
            label: "Defend with Emotional Expression",
            text: "Feel the bold rhythm of those carved eyes and radiating sunbeams\u2014it channels awe, courage, and festive energy straight to the viewer.",
            visitorReply: "Yes! Even hanging quietly on the wall, it carries such dramatic presence and warmth.",
            insight: "Expressionism connects us to the powerful emotions embedded in symbolic art.",
            reputationBase: 115,
            sparkBase: 28
          },
          {
            id: "mask_weak",
            lensId: "weak",
            label: "Ignore its original use",
            text: "Forget where it came from\u2014just treat it like a spooky wall decoration.",
            visitorReply: 'Oh, calling a cherished festival mask "just a decoration" misses its whole heart!',
            insight: "Thoughtful curators honor the people and traditions behind cultural works.",
            reputationBase: 40,
            sparkBase: 10
          }
        ]
      }
    }
  ];
  var ROOMS = [
    {
      id: "everyday_beauty",
      index: 0,
      title: "Room 1: Everyday Beauty",
      subtitle: "What makes something count as art?",
      themeGoal: "Curate 3 exhibits and answer each visitor\u2019s critique using an Aesthetic Lens.",
      requirePlaque: false,
      minDistinctLenses: 2,
      slots: [
        { id: "r1_wall_left", label: "West Wall Frame", displayType: "wall", nx: 0.24, ny: 0.3 },
        { id: "r1_pedestal_mid", label: "Center Marble Pedestal", displayType: "pedestal", nx: 0.5, ny: 0.48 },
        { id: "r1_wall_right", label: "East Wall Frame", displayType: "wall", nx: 0.76, ny: 0.3 }
      ]
    },
    {
      id: "voices_and_stories",
      index: 1,
      title: "Room 2: Voices & Stories",
      subtitle: "Real-World Museum Curation: Wall Plaques & Balanced Lenses",
      themeGoal: "Curate 4 exhibits with Wall-Label Plaques across at least 3 Aesthetic Lenses!",
      requirePlaque: true,
      minDistinctLenses: 3,
      slots: [
        { id: "r2_wall_1", label: "North-West Alcove", displayType: "wall", nx: 0.2, ny: 0.29 },
        { id: "r2_wall_2", label: "Center Gallery Wall", displayType: "wall", nx: 0.5, ny: 0.28 },
        { id: "r2_wall_3", label: "North-East Alcove", displayType: "wall", nx: 0.8, ny: 0.29 },
        { id: "r2_pedestal", label: "Sculpture Plinth", displayType: "pedestal", nx: 0.5, ny: 0.54 }
      ]
    }
  ];
  var CONCEPT_POPUPS = {
    intro_welcome: {
      id: "intro_welcome",
      badge: "Curator Orientation",
      title: "Welcome, Museum Curator!",
      paragraphs: [
        'People disagree all the time about what counts as "real art." Is a minimalist blue square art? What about a handmade soup bowl or a street mural?',
        "In this gallery, you will choose artworks for each station, pair each piece with an Aesthetic Lens (a philosophy of art), and answer playful visitor critiques!"
      ],
      highlight: "First Step: Tap any glowing gallery frame or pedestal to place your first artwork.",
      cta: "Start Curating"
    },
    concept_lenses: {
      id: "concept_lenses",
      badge: "New Concept: Aesthetic Lenses",
      title: "Four Ways to Defend Art",
      paragraphs: [
        'Philosophers use different "lenses" to explain why an artwork moves us:',
        "\u2022 Form (Formalism): lines, shapes, colors, and balance.\n\u2022 Emotional Expression (Expressionism): mood, feelings, and personal voice.\n\u2022 Cultural Context (Institutional Theory): history, community, and traditions.\n\u2022 Craft & Function (Functional Design): skilled hands, materials, and everyday use."
      ],
      highlight: "Tip: Matching an artwork with a lens that fits it well earns extra Debate Spark!",
      cta: "Got It!"
    },
    concept_critique: {
      id: "concept_critique",
      badge: "New System: Visitor Critiques",
      title: "A Visitor Has a Question!",
      paragraphs: [
        'When you place an artwork, curious museum visitors stroll over to inspect it. Watch for the speech bubble ("?") above their head!',
        "Tap the visitor to defend your exhibit. Using the Aesthetic Lens you chose earns bonus Reputation Score and Debate Spark."
      ],
      highlight: "Real-world skill: Listening to skeptics and explaining ideas clearly builds thoughtful discussion.",
      cta: "Answer Visitor"
    },
    concept_plaque: {
      id: "concept_plaque",
      badge: "Real-World Museum Tool",
      title: "Wall-Label Plaques",
      paragraphs: [
        'Welcome to Room 2! Real museum curators write short "wall labels" next to each artwork to spark curiosity without telling visitors what to think.',
        "When curating Room 2, you will also choose a Wall-Label Plaque message to guide your visitors\u2019 eyes."
      ],
      highlight: "Bonus Goal: Include at least 3 different Aesthetic Lenses in Room 2 for a Balanced Exhibition Bonus!",
      cta: "Begin Room 2"
    },
    concept_balance: {
      id: "concept_balance",
      badge: "Curator Tip",
      title: "Balancing Perspectives",
      paragraphs: [
        "Great exhibitions don\u2019t rely on just one theory of art\u2014they invite visitors to compare Form, Emotion, Culture, and Craft side-by-side."
      ],
      highlight: "Watch the 4 colored Lens Dots in the top bar to track your room\u2019s variety!",
      cta: "Sounds Great"
    }
  };
  function getCuratorRank(score) {
    if (score >= 950) {
      return {
        title: "Master of Meaning",
        summary: "Your galleries sparked vibrant, balanced debate across every artistic tradition!"
      };
    }
    if (score >= 700) {
      return {
        title: "Senior Aesthetics Curator",
        summary: "Visitors left inspired, thoughtful, and eager to look closer at everyday beauty."
      };
    }
    if (score >= 450) {
      return {
        title: "Gallery Guide",
        summary: "A welcoming exhibition that opened eyes to how many forms art can take."
      };
    }
    return {
      title: "Apprentice Curator",
      summary: "A promising opening! Try pairing artworks with lenses that highlight their strengths."
    };
  }
  function getArtworkById(id) {
    if (!id) return void 0;
    return ARTWORKS.find((a) => a.id === id);
  }

  // src/scenes/GalleryScene.ts
  var GalleryScene = class extends import_phaser.default.Scene {
    gameState;
    floorTile;
    archGfx;
    roomBannerText;
    plants = [];
    curatorContainer;
    curatorSprite;
    curatorTarget = { x: 640, y: 480 };
    curatorBob = 0;
    stations = /* @__PURE__ */ new Map();
    visitors = /* @__PURE__ */ new Map();
    sparkleGfx;
    sparkles = [];
    elapsed = 0;
    // Room world bounds computed dynamically on resize
    roomRect = { x: 60, y: 76, w: 1160, h: 580 };
    onResizeBound;
    unsubscribers = [];
    constructor() {
      super("GalleryScene");
    }
    init(data) {
      this.gameState = data.gameState;
      this.stations.clear();
      this.visitors.clear();
      this.plants = [];
      this.sparkles = [];
      this.unsubscribers = [];
    }
    preload() {
      this.load.image("gallery_floor", "assets/backgrounds/gallery_floor.png");
      this.load.image("curator", "assets/sprites/curator.png");
      this.load.image("visitor_student", "assets/sprites/visitor_student.png");
      this.load.image("visitor_skeptic", "assets/sprites/visitor_skeptic.png");
      this.load.image("visitor_lover", "assets/sprites/visitor_lover.png");
      this.load.image("pedestal", "assets/sprites/pedestal.png");
      this.load.image("plant", "assets/sprites/plant.png");
      for (const art of ARTWORKS) {
        this.load.image(art.textureKey, `assets/artworks/${art.textureKey}.png`);
      }
    }
    create() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.floorTile = this.add.tileSprite(0, 0, w, h, "gallery_floor").setOrigin(0, 0);
      this.floorTile.setTileScale(0.32, 0.32);
      this.archGfx = this.add.graphics();
      this.roomBannerText = this.add.text(w / 2, 100, "", {
        fontFamily: "SpectralDisplay, Georgia, serif",
        fontSize: "20px",
        color: "#6b5b47"
      }).setOrigin(0.5, 0.5).setAlpha(0.82);
      for (let i = 0; i < 2; i++) {
        const p = this.add.image(0, 0, "plant").setOrigin(0.5, 0.96);
        this.plants.push(p);
      }
      this.curatorContainer = this.add.container(w * 0.5, h * 0.72).setDepth(35);
      const shadow = this.add.ellipse(0, 0, 44, 14, 1709071, 0.25);
      this.curatorSprite = this.add.image(0, 2, "curator").setOrigin(0.5, 0.98);
      this.curatorContainer.add([shadow, this.curatorSprite]);
      this.sparkleGfx = this.add.graphics().setDepth(60);
      this.input.on("pointerdown", (pointer, currentlyOver) => {
        if (this.gameState.screen !== "playing" || this.gameState.activeModal) return;
        if (currentlyOver.length > 0) return;
        const clampedX = import_phaser.default.Math.Clamp(pointer.x, this.roomRect.x + 48, this.roomRect.x + this.roomRect.w - 48);
        const clampedY = import_phaser.default.Math.Clamp(pointer.y, this.roomRect.y + this.roomRect.h * 0.34, this.roomRect.y + this.roomRect.h - 36);
        this.curatorTarget.x = clampedX;
        this.curatorTarget.y = clampedY;
      });
      this.buildRoomStations();
      this.layoutScene();
      this.onResizeBound = () => this.layoutScene();
      this.scale.on("resize", this.onResizeBound);
      const onRoomChanged = () => {
        this.buildRoomStations();
        this.layoutScene();
      };
      const onSlotCurated = (payload) => {
        this.refreshStationVisual(payload.slotId);
        this.spawnVisitorForSlot(payload.slotId);
        const st = this.stations.get(payload.slotId);
        if (st) {
          this.emitSparkles(st.container.x, st.container.y - 20, 12882747, 14);
        }
      };
      const onCritiqueResolved = (payload) => {
        const vis = this.visitors.get(payload.slotId);
        if (vis) {
          vis.answered = true;
          this.drawVisitorBubble(vis);
          this.emitSparkles(vis.container.x, vis.container.y - 72, 15251789, 22);
        }
        this.refreshStationVisual(payload.slotId);
      };
      this.gameState.on("roomChanged", onRoomChanged);
      this.gameState.on("slotCurated", onSlotCurated);
      this.gameState.on("critiqueResolved", onCritiqueResolved);
      this.unsubscribers.push(
        () => this.gameState.off("roomChanged", onRoomChanged),
        () => this.gameState.off("slotCurated", onSlotCurated),
        () => this.gameState.off("critiqueResolved", onCritiqueResolved)
      );
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
        for (const unsub of this.unsubscribers) unsub();
        this.unsubscribers = [];
      });
      this.events.emit("sceneReady");
    }
    clearRoomObjects() {
      for (const st of this.stations.values()) {
        st.spotlight.destroy();
        st.container.destroy();
        st.hitZone.destroy();
      }
      this.stations.clear();
      for (const vis of this.visitors.values()) {
        vis.container.destroy();
        vis.hitZone.destroy();
      }
      this.visitors.clear();
    }
    buildRoomStations() {
      this.clearRoomObjects();
      const room = this.gameState.currentRoom;
      for (const slotCfg of room.slots) {
        const spotlight = this.add.graphics().setDepth(5);
        const container = this.add.container(0, 0).setDepth(slotCfg.displayType === "wall" ? 12 : 24);
        const frameBg = this.add.graphics();
        const pulseRing = this.add.circle(0, 0, 30, 12882747, 0.18).setStrokeStyle(2.5, 12882747, 0.85);
        const plusLabel = this.add.text(0, 0, "+", {
          fontFamily: "SpectralDisplay, Georgia, serif",
          fontSize: "30px",
          color: "#9c7023"
        }).setOrigin(0.5, 0.5);
        const lensBadge = this.add.circle(38, 38, 9, 2844571, 1).setStrokeStyle(2, 16777215, 1).setVisible(false);
        const plaqueRect = this.add.rectangle(58, 12, 22, 15, 16776697, 0.95).setStrokeStyle(1.2, 12563101, 1).setVisible(false);
        container.add([frameBg, pulseRing, plusLabel, plaqueRect, lensBadge]);
        const hitZone = this.add.zone(0, 0, 120, 120).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true }).setDepth(30);
        hitZone.on("pointerdown", () => {
          if (this.gameState.screen !== "playing" || this.gameState.activeModal) return;
          this.curatorTarget.x = container.x;
          this.curatorTarget.y = Math.min(this.roomRect.y + this.roomRect.h - 46, container.y + 92);
          this.gameState.emit("requestOpenCuration", slotCfg.id);
        });
        const visual = {
          config: slotCfg,
          container,
          frameBg,
          pulseRing,
          plusLabel,
          artSprite: null,
          lensBadge,
          plaqueRect,
          spotlight,
          hitZone
        };
        this.stations.set(slotCfg.id, visual);
        this.refreshStationVisual(slotCfg.id);
      }
    }
    refreshStationVisual(slotId) {
      const st = this.stations.get(slotId);
      const slotState = this.gameState.getSlot(slotId);
      if (!st || !slotState) return;
      const isPedestal = st.config.displayType === "pedestal";
      const scaleFactor = this.getScaleFactor();
      const frameW = Math.round((isPedestal ? 92 : 112) * scaleFactor);
      const frameH = Math.round((isPedestal ? 92 : 104) * scaleFactor);
      st.frameBg.clear();
      if (isPedestal) {
        st.frameBg.fillStyle(2038034, 0.16);
        st.frameBg.fillEllipse(0, 32 * scaleFactor, 92 * scaleFactor, 26 * scaleFactor);
      } else {
        st.frameBg.fillStyle(2038034, 0.14);
        st.frameBg.fillRoundedRect(-frameW / 2 + 4, -frameH / 2 + 5, frameW, frameH, 8);
        st.frameBg.fillStyle(16776697, 1);
        st.frameBg.fillRoundedRect(-frameW / 2, -frameH / 2, frameW, frameH, 8);
        const borderCol = slotState.lensId ? AESTHETIC_LENSES[slotState.lensId].colorInt : 12882747;
        st.frameBg.lineStyle(slotState.artworkId ? 3.5 : 2.5, borderCol, slotState.artworkId ? 1 : 0.72);
        st.frameBg.strokeRoundedRect(-frameW / 2, -frameH / 2, frameW, frameH, 8);
      }
      const existingPed = st.container.getByName("pedestal_base");
      if (isPedestal) {
        if (!existingPed) {
          const ped = this.add.image(0, 34 * scaleFactor, "pedestal").setOrigin(0.5, 0.96).setName("pedestal_base");
          st.container.addAt(ped, 1);
          ped.setScale(0.36 * scaleFactor);
        } else {
          existingPed.setPosition(0, 34 * scaleFactor);
          existingPed.setScale(0.36 * scaleFactor);
        }
      }
      const artwork = getArtworkById(slotState.artworkId);
      if (artwork) {
        st.pulseRing.setVisible(false);
        st.plusLabel.setVisible(false);
        if (!st.artSprite) {
          st.artSprite = this.add.image(0, 0, artwork.textureKey).setOrigin(0.5, 0.5);
          st.container.add(st.artSprite);
        } else {
          st.artSprite.setTexture(artwork.textureKey);
        }
        const opaqueCenterY = {
          art_fresco: 0.5,
          art_bowl: 0.5,
          art_mural: 0.53,
          art_pixel: 0.68,
          art_textile: 0.69,
          art_kinetic: 0.69,
          art_monochrome: 0.68,
          art_mask: 0.68
        };
        const originY = opaqueCenterY[artwork.textureKey] ?? 0.5;
        st.artSprite.setOrigin(0.5, originY);
        const targetSize = (isPedestal ? 74 : 84) * scaleFactor;
        const artScale = targetSize / 320;
        st.artSprite.setScale(artScale);
        st.artSprite.setPosition(0, isPedestal ? -44 * scaleFactor : 0);
        st.artSprite.setVisible(true);
        if (slotState.lensId) {
          const lens = AESTHETIC_LENSES[slotState.lensId];
          st.lensBadge.setFillStyle(lens.colorInt, 1).setPosition(frameW * 0.44, frameH * 0.44).setVisible(true);
          st.container.bringToTop(st.lensBadge);
        }
        st.plaqueRect.setPosition(frameW * 0.5 + 16 * scaleFactor, 12 * scaleFactor).setVisible(Boolean(slotState.plaqueText));
      } else {
        if (st.artSprite) {
          st.artSprite.setVisible(false);
        }
        st.lensBadge.setVisible(false);
        st.plaqueRect.setVisible(false);
        st.pulseRing.setPosition(0, isPedestal ? -28 * scaleFactor : 0).setVisible(true);
        st.plusLabel.setPosition(0, isPedestal ? -28 * scaleFactor : 0).setVisible(true);
      }
    }
    spawnVisitorForSlot(slotId) {
      const slotState = this.gameState.getSlot(slotId);
      const st = this.stations.get(slotId);
      if (!slotState?.artworkId || !st) return;
      const artwork = getArtworkById(slotState.artworkId);
      if (!artwork) return;
      const existing = this.visitors.get(slotId);
      if (existing) {
        existing.container.destroy();
        existing.hitZone.destroy();
        this.visitors.delete(slotId);
      }
      const kind = artwork.critique.visitorKind;
      const texKey = `visitor_${kind}`;
      const startX = this.roomRect.x + this.roomRect.w * 0.5 + import_phaser.default.Math.Between(-50, 50);
      const startY = this.roomRect.y + this.roomRect.h - 14;
      const scaleFactor = this.getScaleFactor();
      const container = this.add.container(startX, startY).setDepth(32);
      const shadow = this.add.ellipse(0, 0, 42 * scaleFactor, 13 * scaleFactor, 1709071, 0.24);
      const sprite = this.add.image(0, 2, texKey).setOrigin(0.5, 0.98).setScale(0.36 * scaleFactor);
      const bubbleBg = this.add.graphics();
      const bubbleText = this.add.text(0, -112 * scaleFactor, "?", {
        fontFamily: "SpectralDisplay, Georgia, serif",
        fontSize: `${Math.round(20 * scaleFactor)}px`,
        color: "#fffdf9"
      }).setOrigin(0.5, 0.5);
      container.add([shadow, sprite, bubbleBg, bubbleText]);
      const hitZone = this.add.zone(startX, startY - 52 * scaleFactor, 86 * scaleFactor, 124 * scaleFactor).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true }).setDepth(42);
      hitZone.on("pointerdown", () => {
        if (this.gameState.screen !== "playing" || this.gameState.activeModal) return;
        const vis = this.visitors.get(slotId);
        if (!vis || !vis.arrived) return;
        this.curatorTarget.x = import_phaser.default.Math.Clamp(vis.container.x + 56 * scaleFactor, this.roomRect.x + 50, this.roomRect.x + this.roomRect.w - 50);
        this.curatorTarget.y = vis.container.y + 8;
        this.gameState.emit("requestOpenCritique", slotId);
      });
      const targetOffsetX = st.config.nx < 0.4 ? 36 * scaleFactor : st.config.nx > 0.6 ? -36 * scaleFactor : -44 * scaleFactor;
      const targetOffsetY = st.config.displayType === "pedestal" ? 88 * scaleFactor : 112 * scaleFactor;
      const visitorVisual = {
        slotId,
        kind,
        container,
        sprite,
        bubbleBg,
        bubbleText,
        hitZone,
        targetX: st.container.x + targetOffsetX,
        targetY: Math.min(this.roomRect.y + this.roomRect.h - 42, st.container.y + targetOffsetY),
        arrived: false,
        answered: false,
        bobPhase: Math.random() * Math.PI * 2
      };
      this.drawVisitorBubble(visitorVisual);
      this.visitors.set(slotId, visitorVisual);
    }
    drawVisitorBubble(vis) {
      const sf = this.getScaleFactor();
      const by = -112 * sf;
      vis.bubbleBg.clear();
      if (!vis.arrived) {
        vis.bubbleText.setVisible(false);
        return;
      }
      const bgCol = vis.answered ? 2849367 : 12864063;
      vis.bubbleBg.fillStyle(bgCol, 1);
      vis.bubbleBg.lineStyle(2, 16776697, 1);
      vis.bubbleBg.fillCircle(0, by, 18 * sf);
      vis.bubbleBg.strokeCircle(0, by, 18 * sf);
      vis.bubbleText.setPosition(0, by).setText(vis.answered ? "\u2605" : "?").setVisible(true);
    }
    getScaleFactor() {
      const w = this.scale.width;
      const h = this.scale.height;
      return import_phaser.default.Math.Clamp(Math.min(w / 1180, h / 680), 0.56, 1.15);
    }
    layoutScene() {
      const w = this.scale.width;
      const h = this.scale.height;
      const sf = this.getScaleFactor();
      this.floorTile.setSize(w, h);
      const isNarrow = w < 680;
      const topPad = isNarrow ? Math.max(122, h * 0.15) : Math.max(66, h * 0.11);
      const botPad = Math.max(76, h * 0.13);
      const sidePad = Math.max(18, w * 0.04);
      this.roomRect = {
        x: sidePad,
        y: topPad,
        w: Math.max(300, w - sidePad * 2),
        h: Math.max(260, h - topPad - botPad)
      };
      const r = this.roomRect;
      const wallH = Math.round(r.h * 0.34);
      this.archGfx.clear();
      this.archGfx.fillStyle(2169621, 0.35);
      this.archGfx.fillRoundedRect(r.x - 10, r.y - 10, r.w + 20, r.h + 20, 18);
      this.archGfx.fillStyle(16117732, 1);
      this.archGfx.fillRoundedRect(r.x, r.y, r.w, wallH, { tl: 14, tr: 14, bl: 0, br: 0 });
      this.archGfx.lineStyle(1, 14866631, 0.8);
      const panelCount = 6;
      for (let i = 1; i < panelCount; i++) {
        const px = r.x + r.w / panelCount * i;
        this.archGfx.lineBetween(px, r.y + 8, px, r.y + wallH - 12);
      }
      this.archGfx.fillStyle(14273977, 1);
      this.archGfx.fillRect(r.x, r.y + wallH - 12, r.w, 12);
      this.archGfx.fillStyle(12882747, 0.9);
      this.archGfx.fillRect(r.x + 12, r.y + 14, r.w - 24, 3);
      this.archGfx.fillStyle(2038034, 0.12);
      this.archGfx.fillRect(r.x, r.y + wallH, r.w, 14);
      this.archGfx.lineStyle(3, 12099453, 0.85);
      this.archGfx.strokeRoundedRect(r.x, r.y, r.w, r.h, 14);
      const benchW = Math.round(156 * sf);
      const benchH = Math.round(32 * sf);
      const benchX = r.x + r.w * 0.5 - benchW / 2;
      const benchY = r.y + r.h * 0.81;
      this.archGfx.fillStyle(1709071, 0.16);
      this.archGfx.fillRoundedRect(benchX + 4, benchY + 6, benchW, benchH, 8);
      this.archGfx.fillStyle(8149307, 1);
      this.archGfx.fillRoundedRect(benchX, benchY, benchW, benchH, 7);
      this.archGfx.lineStyle(2, 5848358, 1);
      this.archGfx.strokeRoundedRect(benchX, benchY, benchW, benchH, 7);
      this.archGfx.lineStyle(1, 10188114, 0.65);
      this.archGfx.lineBetween(benchX + 10, benchY + benchH * 0.35, benchX + benchW - 10, benchY + benchH * 0.35);
      this.archGfx.lineBetween(benchX + 10, benchY + benchH * 0.65, benchX + benchW - 10, benchY + benchH * 0.65);
      this.roomBannerText.setText(this.gameState.currentRoom.title.toUpperCase()).setFontSize(`${Math.round(14 * sf + 4)}px`).setPosition(r.x + r.w * 0.5, r.y + 30 * sf);
      if (this.plants.length >= 2) {
        this.plants[0].setPosition(r.x + 42 * sf, r.y + wallH + 22 * sf).setScale(0.38 * sf).setDepth(18);
        this.plants[1].setPosition(r.x + r.w - 42 * sf, r.y + wallH + 22 * sf).setScale(0.38 * sf).setDepth(18);
      }
      for (const st of this.stations.values()) {
        const sx = r.x + r.w * st.config.nx;
        const sy = st.config.displayType === "wall" ? r.y + wallH * 0.58 : r.y + r.h * Math.max(0.52, st.config.ny);
        st.container.setPosition(sx, sy);
        st.hitZone.setPosition(sx, sy).setSize(130 * sf, 124 * sf);
        st.spotlight.clear();
        st.spotlight.fillStyle(16774614, 0.16);
        st.spotlight.beginPath();
        st.spotlight.moveTo(sx - 18 * sf, r.y + 10);
        st.spotlight.lineTo(sx + 18 * sf, r.y + 10);
        st.spotlight.lineTo(sx + 78 * sf, sy + 64 * sf);
        st.spotlight.lineTo(sx - 78 * sf, sy + 64 * sf);
        st.spotlight.closePath();
        st.spotlight.fillPath();
        this.refreshStationVisual(st.config.id);
      }
      this.curatorSprite.setScale(0.38 * sf);
      if (this.curatorContainer.x < r.x + 40 || this.curatorContainer.x > r.x + r.w - 40) {
        this.curatorContainer.x = r.x + r.w * 0.5;
        this.curatorTarget.x = this.curatorContainer.x;
      }
      if (this.curatorContainer.y < r.y + wallH + 20 || this.curatorContainer.y > r.y + r.h - 30) {
        this.curatorContainer.y = r.y + r.h * 0.72;
        this.curatorTarget.y = this.curatorContainer.y;
      }
      for (const vis of this.visitors.values()) {
        vis.sprite.setScale(0.36 * sf);
        const st = this.stations.get(vis.slotId);
        if (st) {
          const targetOffsetX = st.config.nx < 0.4 ? 36 * sf : st.config.nx > 0.6 ? -36 * sf : -44 * sf;
          const targetOffsetY = st.config.displayType === "pedestal" ? 88 * sf : 112 * sf;
          vis.targetX = st.container.x + targetOffsetX;
          vis.targetY = Math.min(r.y + r.h - 42, st.container.y + targetOffsetY);
          if (vis.arrived) {
            vis.container.setPosition(vis.targetX, vis.targetY);
          }
        }
        vis.hitZone.setPosition(vis.container.x, vis.container.y - 52 * sf).setSize(86 * sf, 124 * sf);
        this.drawVisitorBubble(vis);
      }
    }
    emitSparkles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + Math.random() * 0.4;
        const spd = 45 + Math.random() * 85;
        this.sparkles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 25,
          life: 0.7 + Math.random() * 0.45,
          color,
          size: 3 + Math.random() * 3.5
        });
      }
    }
    stepSimulation(dtSec) {
      this.elapsed += dtSec;
      const pulseScale = 1 + Math.sin(this.elapsed * 3.2) * 0.08;
      for (const st of this.stations.values()) {
        if (st.pulseRing.visible) {
          st.pulseRing.setScale(pulseScale);
        }
      }
      const dx = this.curatorTarget.x - this.curatorContainer.x;
      const dy = this.curatorTarget.y - this.curatorContainer.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        const speed = 260;
        const step = Math.min(dist, speed * dtSec);
        this.curatorContainer.x += dx / dist * step;
        this.curatorContainer.y += dy / dist * step;
        this.curatorBob += dtSec * 12;
        this.curatorSprite.y = 2 - Math.abs(Math.sin(this.curatorBob)) * 5;
        this.curatorSprite.setFlipX(dx < -2);
      } else {
        this.curatorSprite.y = 2 + Math.sin(this.elapsed * 2.2) * 1.2;
      }
      this.gameState.playerPos.x = this.curatorContainer.x;
      this.gameState.playerPos.y = this.curatorContainer.y;
      const sf = this.getScaleFactor();
      for (const vis of this.visitors.values()) {
        if (!vis.arrived) {
          const vdx = vis.targetX - vis.container.x;
          const vdy = vis.targetY - vis.container.y;
          const vdist = Math.hypot(vdx, vdy);
          if (vdist <= 4) {
            vis.container.setPosition(vis.targetX, vis.targetY);
            vis.arrived = true;
            this.drawVisitorBubble(vis);
            this.gameState.markVisitorArrived(vis.slotId);
          } else {
            const vStep = Math.min(vdist, 195 * dtSec);
            vis.container.x += vdx / vdist * vStep;
            vis.container.y += vdy / vdist * vStep;
            vis.bobPhase += dtSec * 11;
            vis.sprite.y = 2 - Math.abs(Math.sin(vis.bobPhase)) * 4.5;
            vis.sprite.setFlipX(vdx < -2);
          }
        } else {
          const bob = Math.sin(this.elapsed * 3.5 + vis.bobPhase) * 3.2 * sf;
          vis.bubbleBg.y = vis.answered ? 0 : bob;
          vis.bubbleText.y = -112 * sf + (vis.answered ? 0 : bob);
          vis.sprite.y = 2;
        }
        vis.hitZone.setPosition(vis.container.x, vis.container.y - 52 * sf);
      }
      this.sparkleGfx.clear();
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const p = this.sparkles[i];
        p.life -= dtSec;
        if (p.life <= 0) {
          this.sparkles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.vy += 90 * dtSec;
        const alpha = import_phaser.default.Math.Clamp(p.life, 0, 1);
        this.sparkleGfx.fillStyle(p.color, alpha);
        this.sparkleGfx.fillCircle(p.x, p.y, p.size * alpha);
      }
    }
    update(_time, delta) {
      const dtSec = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dtSec);
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/state.ts
  var DEFAULT_PROFILE = {
    schemaVersion: 1,
    highScore: 0,
    bestSpark: 0,
    bestRank: "",
    roomsCompleted: 0
  };
  var GalleryGameState = class extends eventemitter3_default {
    screen = "title";
    roomIndex = 0;
    score = 0;
    spark = 0;
    lives = 3;
    tutorialStep = "select_slot";
    activeModal = null;
    slots = [];
    usedArtworkIdsAcrossRun = /* @__PURE__ */ new Set();
    seenConcepts = /* @__PURE__ */ new Set();
    profile = { ...DEFAULT_PROFILE };
    playerPos = { x: 640, y: 480 };
    unsubscribeAutoSave = null;
    constructor() {
      super();
      this.initRoomSlots(0);
    }
    async hydrateProfile() {
      try {
        const raw = await loadState("museum_profile", DEFAULT_PROFILE);
        if (raw && typeof raw === "object") {
          this.profile = {
            schemaVersion: 1,
            highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
            bestSpark: Number.isFinite(raw.bestSpark) ? Number(raw.bestSpark) : 0,
            bestRank: typeof raw.bestRank === "string" ? raw.bestRank : "",
            roomsCompleted: Number.isFinite(raw.roomsCompleted) ? Number(raw.roomsCompleted) : 0
          };
        }
      } catch {
        this.profile = { ...DEFAULT_PROFILE };
      }
      this.emit("stateChanged");
    }
    enableAutoSave() {
      if (this.unsubscribeAutoSave) return;
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          museum_profile: this.buildUpdatedProfile()
        }),
        { intervalMs: 15e3 }
      );
    }
    buildUpdatedProfile() {
      const rank = getCuratorRank(Math.max(this.profile.highScore, this.score)).title;
      return {
        schemaVersion: 1,
        highScore: Math.max(this.profile.highScore, this.score),
        bestSpark: Math.max(this.profile.bestSpark, this.spark),
        bestRank: this.score >= this.profile.highScore && this.score > 0 ? rank : this.profile.bestRank,
        roomsCompleted: this.profile.roomsCompleted
      };
    }
    async persistCheckpoint() {
      this.profile = this.buildUpdatedProfile();
      try {
        await saveState("museum_profile", this.profile);
      } catch {
      }
    }
    get currentRoom() {
      return ROOMS[Math.min(this.roomIndex, ROOMS.length - 1)];
    }
    initRoomSlots(roomIndex) {
      this.roomIndex = roomIndex;
      const room = this.currentRoom;
      this.slots = room.slots.map((s) => ({
        slotId: s.id,
        artworkId: null,
        lensId: null,
        plaqueText: null,
        visitorArrived: false,
        critiqueAnswered: false,
        visitorQuoteEarned: null,
        lastReputationEarned: 0
      }));
    }
    startNewRun() {
      this.screen = "playing";
      this.score = 0;
      this.spark = 0;
      this.lives = 3;
      this.usedArtworkIdsAcrossRun.clear();
      this.seenConcepts.clear();
      this.tutorialStep = "select_slot";
      this.activeModal = null;
      this.initRoomSlots(0);
      this.enableAutoSave();
      this.emit("roomChanged", 0);
      this.emit("stateChanged");
      this.triggerConceptOnce("intro_welcome");
    }
    advanceToNextRoom() {
      if (this.roomIndex + 1 < ROOMS.length) {
        this.profile.roomsCompleted = Math.max(this.profile.roomsCompleted, this.roomIndex + 1);
        this.initRoomSlots(this.roomIndex + 1);
        this.tutorialStep = "done";
        this.activeModal = null;
        this.emit("roomChanged", this.roomIndex);
        this.emit("stateChanged");
        void this.persistCheckpoint();
        this.triggerConceptOnce("concept_plaque");
      } else {
        this.profile.roomsCompleted = Math.max(this.profile.roomsCompleted, ROOMS.length);
        this.screen = "gameover";
        this.emit("stateChanged");
        this.emit("exhibitionFinished");
        void this.persistCheckpoint();
      }
    }
    triggerConceptOnce(id) {
      if (this.seenConcepts.has(id)) return false;
      this.seenConcepts.add(id);
      this.activeModal = `concept:${id}`;
      this.emit("showConcept", id);
      this.emit("stateChanged");
      return true;
    }
    getSlot(slotId) {
      return this.slots.find((s) => s.slotId === slotId);
    }
    getSlotIndex(slotId) {
      return this.slots.findIndex((s) => s.slotId === slotId);
    }
    getDistinctLensesInRoom() {
      const set = /* @__PURE__ */ new Set();
      for (const s of this.slots) {
        if (s.lensId) set.add(s.lensId);
      }
      return Array.from(set);
    }
    getCuratedCount() {
      return this.slots.filter((s) => s.artworkId !== null).length;
    }
    getAnsweredCount() {
      return this.slots.filter((s) => s.critiqueAnswered).length;
    }
    isRoomComplete() {
      return this.slots.length > 0 && this.slots.every((s) => s.artworkId !== null && s.critiqueAnswered);
    }
    curateSlot(slotId, artworkId, lensId, plaqueText) {
      const slot = this.getSlot(slotId);
      const artwork = getArtworkById(artworkId);
      if (!slot || !artwork) return false;
      if (slot.artworkId && slot.artworkId !== artworkId) {
        this.usedArtworkIdsAcrossRun.delete(slot.artworkId);
      }
      slot.artworkId = artworkId;
      slot.lensId = lensId;
      slot.plaqueText = plaqueText || artwork.plaqueOptions[0];
      slot.visitorArrived = false;
      slot.critiqueAnswered = false;
      this.usedArtworkIdsAcrossRun.add(artworkId);
      const strongFit = artwork.strongLenses.includes(lensId);
      this.score += strongFit ? 50 : 30;
      this.spark += strongFit ? 15 : 10;
      if (this.tutorialStep === "select_slot" || this.tutorialStep === "curate_first") {
        this.tutorialStep = "answer_visitor";
      }
      this.emit("slotCurated", { slotId, artworkId, lensId, strongFit });
      this.emit("stateChanged");
      return true;
    }
    markVisitorArrived(slotId) {
      const slot = this.getSlot(slotId);
      if (!slot || slot.visitorArrived) return;
      slot.visitorArrived = true;
      this.emit("visitorArrived", slotId);
      this.emit("stateChanged");
      if (this.roomIndex === 0 && this.getAnsweredCount() === 0) {
        this.triggerConceptOnce("concept_critique");
      }
    }
    resolveCritique(slotId, choiceId) {
      const slot = this.getSlot(slotId);
      if (!slot || !slot.artworkId || !slot.lensId) return null;
      const artwork = getArtworkById(slot.artworkId);
      if (!artwork) return null;
      const choice = artwork.critique.choices.find((c) => c.id === choiceId);
      if (!choice) return null;
      const matchedLens = choice.lensId === slot.lensId;
      const strongArtworkLens = choice.lensId !== "weak" && artwork.strongLenses.includes(choice.lensId);
      let rep = choice.reputationBase;
      let spk = choice.sparkBase;
      if (matchedLens) {
        rep += 45;
        spk += 15;
      }
      if (strongArtworkLens) {
        rep += 20;
        spk += 5;
      }
      if (!slot.critiqueAnswered) {
        this.score += rep;
        this.spark += spk;
        slot.critiqueAnswered = true;
        slot.visitorQuoteEarned = choice.visitorReply;
        slot.lastReputationEarned = rep;
      }
      if (this.tutorialStep === "answer_visitor") {
        this.tutorialStep = this.isRoomComplete() ? "done" : "finish_room";
      } else if (this.isRoomComplete()) {
        this.tutorialStep = "done";
      }
      const result = {
        slotId,
        choice,
        matchedLens,
        strongArtworkLens,
        reputationEarned: rep,
        sparkEarned: spk
      };
      this.emit("critiqueResolved", result);
      this.emit("stateChanged");
      if (this.isRoomComplete()) {
        const distinctCount = this.getDistinctLensesInRoom().length;
        const meetsBalance = distinctCount >= this.currentRoom.minDistinctLenses;
        if (meetsBalance) {
          this.score += 100;
          this.spark += 30;
        }
        void this.persistCheckpoint();
        this.emit("roomCompleted", {
          room: this.currentRoom,
          distinctLenses: distinctCount,
          meetsBalance
        });
      }
      return result;
    }
    getAvailableArtworksForSlot(slotId) {
      const slot = this.getSlot(slotId);
      const roomSlotCfg = this.currentRoom.slots.find((s) => s.id === slotId);
      const displayType = roomSlotCfg?.displayType;
      const sorted = [...ARTWORKS].sort((a, b) => {
        const aMatch = a.displayType === displayType ? 0 : 1;
        const bMatch = b.displayType === displayType ? 0 : 1;
        return aMatch - bMatch;
      });
      return sorted.map((artwork) => {
        const usedElsewhere = this.usedArtworkIdsAcrossRun.has(artwork.id) && slot?.artworkId !== artwork.id;
        return { artwork, usedElsewhere };
      });
    }
    getGuideInstruction() {
      const waitingVisitor = this.slots.find((s) => s.artworkId && s.visitorArrived && !s.critiqueAnswered);
      const approachingVisitor = this.slots.find((s) => s.artworkId && !s.visitorArrived && !s.critiqueAnswered);
      const emptySlot = this.slots.find((s) => !s.artworkId);
      if (this.roomIndex === 0) {
        if (this.tutorialStep === "select_slot" && emptySlot) {
          return {
            badge: "Step 1 of 3",
            text: "Tap a glowing gallery frame or marble pedestal to place your first artwork."
          };
        }
        if (waitingVisitor) {
          return {
            badge: "Step 2 of 3",
            text: 'A museum visitor has a question! Tap their "?" bubble to defend your exhibit.'
          };
        }
        if (approachingVisitor) {
          return {
            badge: "Step 2 of 3",
            text: "A museum visitor is strolling over to inspect your new exhibit..."
          };
        }
        if (emptySlot) {
          return {
            badge: "Step 3 of 3",
            text: `Curate the remaining exhibits (${this.getCuratedCount()}/${this.slots.length}) and answer each visitor!`
          };
        }
      }
      if (waitingVisitor) {
        return {
          badge: "Visitor Critique",
          text: 'Tap the visitor with the "?" bubble to discuss your aesthetic lens!'
        };
      }
      if (emptySlot) {
        const distinct = this.getDistinctLensesInRoom().length;
        const goal = this.currentRoom.minDistinctLenses;
        return {
          badge: this.currentRoom.requirePlaque ? "Room 2 Goal" : "Curator Goal",
          text: `Place artworks in open stations (${this.getCuratedCount()}/${this.slots.length}). Distinct lenses used: ${distinct}/${goal}.`
        };
      }
      return {
        badge: "Exhibition Ready",
        text: "All exhibits curated and defended! Review your gallery results."
      };
    }
    getSnapshot() {
      return {
        screen: this.screen,
        roomIndex: this.roomIndex,
        score: this.score,
        spark: this.spark,
        lives: this.lives,
        curatedCount: this.getCuratedCount(),
        answeredCount: this.getAnsweredCount(),
        totalSlots: this.slots.length,
        tutorialStep: this.tutorialStep,
        activeModal: this.activeModal,
        player: { x: Math.round(this.playerPos.x), y: Math.round(this.playerPos.y) }
      };
    }
    getLensSummary(lensId) {
      return AESTHETIC_LENSES[lensId];
    }
  };

  // src/ui/OverlayUI.ts
  var VISITOR_PORTRAITS = {
    student: "assets/sprites/portraits/visitor_student.png",
    skeptic: "assets/sprites/portraits/visitor_skeptic.png",
    lover: "assets/sprites/portraits/visitor_lover.png"
  };
  var OverlayUI = class {
    state;
    audio;
    titleScreen = document.getElementById("title-screen");
    titleBestRecord = document.getElementById("title-best-record");
    btnStart = document.getElementById("btn-start");
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    hudRoomName = document.getElementById("hud-room-name");
    hudProgress = document.getElementById("hud-progress");
    hudScore = document.getElementById("hud-score");
    hudSpark = document.getElementById("hud-spark");
    hudLensDots = document.getElementById("hud-lens-dots");
    guideBadge = document.getElementById("guide-badge");
    guideText = document.getElementById("guide-text");
    quickActions = document.getElementById("quick-actions");
    btnGlossary = document.getElementById("btn-glossary");
    btnMute = document.getElementById("btn-mute");
    modalHost = document.getElementById("modal-host");
    pendingRoomComplete = null;
    constructor(state, audio) {
      this.state = state;
      this.audio = audio;
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("place");
        this.state.startNewRun();
      });
      window.addEventListener("keydown", (e) => {
        if (this.state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.audio.playSfx("place");
          this.state.startNewRun();
        }
      });
      this.btnGlossary.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("tooltip");
        this.openGlossaryModal();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "Sound Off" : "Sound On";
      });
      this.state.on("stateChanged", () => this.renderHud());
      this.state.on("showConcept", (id) => this.openConceptModal(id));
      this.state.on("requestOpenCuration", (slotId) => this.openCurationModal(slotId));
      this.state.on("requestOpenCritique", (slotId) => this.openCritiqueModal(slotId));
      this.state.on("roomCompleted", (info) => {
        this.pendingRoomComplete = info;
      });
      this.state.on("exhibitionFinished", () => this.openFinalSummaryModal());
      this.btnMute.textContent = this.audio.isMuted() ? "Sound Off" : "Sound On";
      this.renderHud();
    }
    renderHud() {
      const isTitle = this.state.screen === "title";
      this.titleScreen.classList.toggle("hidden", !isTitle);
      this.hudTop.classList.toggle("hidden", isTitle);
      this.hudBottom.classList.toggle("hidden", isTitle);
      if (this.state.profile.highScore > 0) {
        this.titleBestRecord.textContent = `Best Reputation: ${this.state.profile.highScore} \u2022 ${this.state.profile.bestRank || "Curator"}`;
      } else {
        this.titleBestRecord.textContent = "Interactive K\u201312 Aesthetics & Museum Curation";
      }
      if (isTitle) return;
      const room = this.state.currentRoom;
      this.hudRoomName.textContent = room.title;
      this.hudProgress.textContent = `${this.state.getAnsweredCount()}/${this.state.slots.length} Defended`;
      this.hudScore.textContent = String(this.state.score);
      this.hudSpark.textContent = String(this.state.spark);
      const activeLenses = new Set(this.state.getDistinctLensesInRoom());
      this.hudLensDots.innerHTML = "";
      for (const lid of LENS_ORDER) {
        const def = AESTHETIC_LENSES[lid];
        const dot = document.createElement("span");
        dot.className = `lens-dot${activeLenses.has(lid) ? " active" : ""}`;
        dot.style.backgroundColor = def.colorHex;
        dot.title = `${def.name} (${def.formalTerm})`;
        this.hudLensDots.appendChild(dot);
      }
      const guide = this.state.getGuideInstruction();
      this.guideBadge.textContent = guide.badge;
      this.guideText.textContent = guide.text;
      this.quickActions.innerHTML = "";
      const waitingSlot = this.state.slots.find((s) => s.artworkId && s.visitorArrived && !s.critiqueAnswered);
      if (waitingSlot && !this.state.activeModal) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-primary";
        btn.textContent = "Answer Waiting Visitor (?)";
        btn.addEventListener("click", () => {
          this.audio.playSfx("dialogue");
          this.openCritiqueModal(waitingSlot.slotId);
        });
        this.quickActions.appendChild(btn);
      } else if (this.state.isRoomComplete() && !this.state.activeModal && this.state.screen === "playing") {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-primary";
        btn.textContent = this.state.roomIndex + 1 < ROOMS.length ? "Open Room Review \u2192" : "View Final Rank \u2192";
        btn.addEventListener("click", () => {
          this.audio.playSfx("room_complete");
          this.openRoomReviewModal();
        });
        this.quickActions.appendChild(btn);
      }
    }
    closeModal() {
      this.modalHost.classList.add("hidden");
      this.modalHost.innerHTML = "";
      this.state.activeModal = null;
      this.renderHud();
    }
    openConceptModal(id) {
      const def = CONCEPT_POPUPS[id];
      if (!def) return;
      this.audio.playSfx("tooltip");
      this.state.activeModal = `concept:${id}`;
      const paragraphsHtml = def.paragraphs.map((p) => `<p style="margin:0 0 8px 0; white-space: pre-line; font-size:15px; line-height:1.5;">${escapeHtml(p)}</p>`).join("");
      this.modalHost.innerHTML = `
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div>
            <div class="section-label" style="margin-bottom:2px;">${escapeHtml(def.badge)}</div>
            <h2 class="modal-title">${escapeHtml(def.title)}</h2>
          </div>
        </div>
        <div class="modal-body">
          ${paragraphsHtml}
          <div class="concept-box"><strong>${escapeHtml(def.highlight)}</strong></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-primary" id="btn-concept-ok">${escapeHtml(def.cta)}</button>
        </div>
      </div>
    `;
      this.modalHost.classList.remove("hidden");
      const okBtn = document.getElementById("btn-concept-ok");
      okBtn.addEventListener("click", () => {
        this.audio.playSfx("tooltip");
        this.closeModal();
        if (id === "concept_critique") {
          const waiting = this.state.slots.find((s) => s.artworkId && s.visitorArrived && !s.critiqueAnswered);
          if (waiting) {
            this.openCritiqueModal(waiting.slotId);
          }
        }
      });
    }
    openGlossaryModal() {
      this.state.activeModal = "glossary";
      const cardsHtml = LENS_ORDER.map((lid) => {
        const l = AESTHETIC_LENSES[lid];
        return `
        <div class="lens-card" style="border-left: 5px solid ${l.colorHex}; cursor: default;">
          <div class="lens-card-head">
            <span class="lens-card-name" style="color:${l.colorHex}">${escapeHtml(l.name)}</span>
            <span class="lens-card-aka">${escapeHtml(l.formalTerm)}</span>
          </div>
          <div class="lens-card-desc" style="color:var(--ink);">${escapeHtml(l.shortDef)}</div>
          <div class="lens-card-desc"><em>Example:</em> ${escapeHtml(l.plainExample)}</div>
        </div>
      `;
      }).join("");
      this.modalHost.innerHTML = `
      <div class="modal-panel">
        <div class="modal-header">
          <div>
            <div class="section-label" style="margin-bottom:2px;">Plain-Language Guide</div>
            <h2 class="modal-title">The 4 Aesthetic Lenses</h2>
            <p class="modal-subtitle">Philosophers use these four ideas to explain why artworks move us.</p>
          </div>
          <button type="button" class="btn btn-secondary" id="btn-glossary-close">Close</button>
        </div>
        <div class="modal-body">
          <div class="lens-grid">${cardsHtml}</div>
        </div>
      </div>
    `;
      this.modalHost.classList.remove("hidden");
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.audio.playSfx("tooltip");
        this.closeModal();
      });
    }
    openCurationModal(slotId) {
      const slot = this.state.getSlot(slotId);
      const roomSlot = this.state.currentRoom.slots.find((s) => s.id === slotId);
      if (!slot || !roomSlot) return;
      this.audio.playSfx("tooltip");
      this.state.activeModal = `curate:${slotId}`;
      const available = this.state.getAvailableArtworksForSlot(slotId);
      let selectedArtId = slot.artworkId || available.find((a) => !a.usedElsewhere)?.artwork.id || available[0].artwork.id;
      let selectedLens = slot.lensId || "form";
      let selectedPlaqueIdx = 0;
      const requirePlaque = this.state.currentRoom.requirePlaque;
      const renderBody = () => {
        const selectedArt = getArtworkById(selectedArtId);
        if (selectedPlaqueIdx >= selectedArt.plaqueOptions.length) {
          selectedPlaqueIdx = 0;
        }
        const artCardsHtml = available.map(({ artwork, usedElsewhere }) => {
          const sel = artwork.id === selectedArtId ? "selected" : "";
          const used = usedElsewhere ? "used" : "";
          const tag = usedElsewhere ? "Already Placed" : artwork.medium;
          return `
            <button type="button" class="art-card ${sel} ${used}" data-art="${artwork.id}" ${usedElsewhere ? "disabled" : ""}>
              <div class="art-thumb-wrap">
                <img src="${artwork.thumbPath}" alt="${escapeHtml(artwork.title)}" />
              </div>
              <div class="art-card-title">${escapeHtml(artwork.title)}</div>
              <div class="art-card-meta">${escapeHtml(tag)}</div>
            </button>
          `;
        }).join("");
        const lensCardsHtml = LENS_ORDER.map((lid) => {
          const l = AESTHETIC_LENSES[lid];
          const sel = lid === selectedLens ? "selected" : "";
          return `
          <button type="button" class="lens-card ${sel}" data-lens="${lid}" style="border-color: ${sel ? l.colorHex : ""};">
            <div class="lens-card-head">
              <span class="lens-card-name" style="color:${l.colorHex}">${escapeHtml(l.name)}</span>
              <span class="lens-card-aka">${escapeHtml(l.formalTerm)}</span>
            </div>
            <div class="lens-card-desc">${escapeHtml(l.shortDef)}</div>
          </button>
        `;
        }).join("");
        const plaqueHtml = requirePlaque ? `
          <div>
            <div class="section-label">3. Choose a Museum Wall-Label Plaque</div>
            <div class="plaque-list">
              ${selectedArt.plaqueOptions.map(
          (txt, idx) => `
                  <button type="button" class="plaque-option ${idx === selectedPlaqueIdx ? "selected" : ""}" data-plaque="${idx}">
                    \u201C${escapeHtml(txt)}\u201D
                  </button>
                `
        ).join("")}
            </div>
          </div>
        ` : "";
        this.modalHost.innerHTML = `
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <div class="section-label" style="margin-bottom:2px;">Curating Station</div>
              <h2 class="modal-title">${escapeHtml(roomSlot.label)}</h2>
              <p class="modal-subtitle">${escapeHtml(selectedArt.title)} \u2014 ${escapeHtml(selectedArt.shortDesc)}</p>
            </div>
            <button type="button" class="btn btn-secondary" id="btn-curate-cancel">Cancel</button>
          </div>
          <div class="modal-body">
            <div>
              <div class="section-label">1. Select an Artwork</div>
              <div class="artwork-grid">${artCardsHtml}</div>
            </div>
            <div>
              <div class="section-label">2. Pair with an Aesthetic Lens</div>
              <div class="lens-grid">${lensCardsHtml}</div>
            </div>
            ${plaqueHtml}
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="btn-curate-help">? Lens Guide</button>
            <button type="button" class="btn btn-primary" id="btn-curate-confirm">Place Exhibit</button>
          </div>
        </div>
      `;
        this.modalHost.querySelectorAll("[data-art]").forEach((el) => {
          el.addEventListener("click", () => {
            if (el.disabled) return;
            selectedArtId = el.dataset.art;
            selectedPlaqueIdx = 0;
            this.audio.playSfx("tooltip", 1.05);
            renderBody();
          });
        });
        this.modalHost.querySelectorAll("[data-lens]").forEach((el) => {
          el.addEventListener("click", () => {
            selectedLens = el.dataset.lens;
            this.audio.playSfx("tooltip", 1.12);
            renderBody();
          });
        });
        this.modalHost.querySelectorAll("[data-plaque]").forEach((el) => {
          el.addEventListener("click", () => {
            selectedPlaqueIdx = Number(el.dataset.plaque);
            this.audio.playSfx("tooltip", 1);
            renderBody();
          });
        });
        document.getElementById("btn-curate-cancel").addEventListener("click", () => {
          this.audio.playSfx("tooltip", 0.9);
          this.closeModal();
        });
        document.getElementById("btn-curate-help").addEventListener("click", () => {
          this.audio.playSfx("tooltip");
          this.openGlossaryModal();
        });
        document.getElementById("btn-curate-confirm").addEventListener("click", () => {
          const art = getArtworkById(selectedArtId);
          const plaque = art.plaqueOptions[selectedPlaqueIdx] || art.plaqueOptions[0];
          this.audio.playSfx("place");
          this.closeModal();
          this.state.curateSlot(slotId, selectedArtId, selectedLens, plaque);
        });
      };
      renderBody();
      this.modalHost.classList.remove("hidden");
    }
    openCritiqueModal(slotId) {
      const slot = this.state.getSlot(slotId);
      if (!slot || !slot.artworkId || !slot.lensId) return;
      const artwork = getArtworkById(slot.artworkId);
      if (!artwork) return;
      this.audio.playSfx("dialogue");
      this.state.activeModal = `critique:${slotId}`;
      const activeLens = AESTHETIC_LENSES[slot.lensId];
      const critique = artwork.critique;
      const portraitUrl = VISITOR_PORTRAITS[critique.visitorKind] || VISITOR_PORTRAITS.student;
      const renderChoices = (resolution) => {
        const plaqueStrip = slot.plaqueText ? `<div style="font-size:12px; color:var(--ink-soft); margin-top:6px;"><em>Wall Plaque:</em> \u201C${escapeHtml(slot.plaqueText)}\u201D</div>` : "";
        let bottomSection = "";
        if (!resolution) {
          const choicesHtml = critique.choices.map((c) => {
            const isMatched = c.lensId === slot.lensId;
            const lensColor = c.lensId === "weak" ? "#7a7267" : AESTHETIC_LENSES[c.lensId].colorHex;
            const badgeText = isMatched ? `${c.label} \u2605 Matches Your Lens!` : c.label;
            return `
              <button type="button" class="dialogue-btn ${isMatched ? "matched" : ""}" data-choice="${c.id}">
                <span class="dialogue-tag" style="color:${lensColor}">${escapeHtml(badgeText)}</span>
                <span class="dialogue-text">\u201C${escapeHtml(c.text)}\u201D</span>
              </button>
            `;
          }).join("");
          bottomSection = `
          <div>
            <div class="section-label">How will you defend \u201C${escapeHtml(artwork.title)}\u201D?</div>
            <div class="dialogue-options">${choicesHtml}</div>
          </div>
        `;
        } else {
          const isStrong = resolution.choice.lensId !== "weak";
          bottomSection = `
          <div class="outcome-box ${isStrong ? "" : "mild"}">
            <div class="critique-speaker" style="color:${isStrong ? "#2b7a57" : "#9c7023"}">
              ${escapeHtml(critique.visitorName)} Replies:
            </div>
            <p class="critique-quote" style="font-size:16px;">\u201C${escapeHtml(resolution.choice.visitorReply)}\u201D</p>
            <div style="font-size:13px; color:var(--ink-soft); line-height:1.4;">
              <strong>Key Takeaway:</strong> ${escapeHtml(resolution.choice.insight)}
            </div>
            <div class="outcome-rewards">
              <span class="reward-pill">+${resolution.reputationEarned} Reputation</span>
              <span class="reward-pill">+${resolution.sparkEarned} Debate Spark</span>
              ${resolution.matchedLens ? '<span class="reward-pill" style="border-color:var(--brass);">\u2605 Lens Match Bonus!</span>' : ""}
            </div>
          </div>
        `;
        }
        this.modalHost.innerHTML = `
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <div class="section-label" style="margin-bottom:2px;">Visitor Critique</div>
              <h2 class="modal-title">${escapeHtml(artwork.title)}</h2>
              <p class="modal-subtitle">
                Your Lens: <strong style="color:${activeLens.colorHex}">${escapeHtml(activeLens.name)} (${escapeHtml(activeLens.formalTerm)})</strong>
              </p>
            </div>
            ${!resolution ? '<button type="button" class="btn btn-secondary" id="btn-crit-close">Later</button>' : ""}
          </div>
          <div class="modal-body">
            <div class="critique-stage">
              <img class="critique-portrait" src="${portraitUrl}" alt="${escapeHtml(critique.visitorName)}" />
              <div class="critique-speech">
                <div class="critique-speaker">${escapeHtml(critique.visitorName)} \u2022 ${escapeHtml(critique.visitorRole)}</div>
                <p class="critique-quote">\u201C${escapeHtml(critique.quote)}\u201D</p>
                ${plaqueStrip}
              </div>
              <img class="critique-art-mini" src="${artwork.thumbPath}" alt="${escapeHtml(artwork.title)}" />
            </div>
            ${bottomSection}
          </div>
          ${resolution ? `<div class="modal-footer">
                   <button type="button" class="btn btn-primary" id="btn-crit-done">Continue</button>
                 </div>` : ""}
        </div>
      `;
        const closeBtn = document.getElementById("btn-crit-close");
        if (closeBtn) {
          closeBtn.addEventListener("click", () => {
            this.audio.playSfx("tooltip");
            this.closeModal();
          });
        }
        this.modalHost.querySelectorAll("[data-choice]").forEach((el) => {
          el.addEventListener("click", () => {
            const cid = el.dataset.choice;
            const res = this.state.resolveCritique(slotId, cid);
            if (res) {
              this.audio.playSfx(res.choice.lensId === "weak" ? "dialogue" : "reputation");
              renderChoices(res);
            }
          });
        });
        const doneBtn = document.getElementById("btn-crit-done");
        if (doneBtn) {
          doneBtn.addEventListener("click", () => {
            this.audio.playSfx("spark");
            this.closeModal();
            if (this.pendingRoomComplete) {
              this.openRoomReviewModal();
            }
          });
        }
      };
      renderChoices(null);
      this.modalHost.classList.remove("hidden");
    }
    openRoomReviewModal() {
      const info = this.pendingRoomComplete || {
        distinctLenses: this.state.getDistinctLensesInRoom().length,
        meetsBalance: this.state.getDistinctLensesInRoom().length >= this.state.currentRoom.minDistinctLenses
      };
      this.pendingRoomComplete = null;
      this.audio.playSfx("room_complete");
      this.state.activeModal = "room_review";
      const room = this.state.currentRoom;
      const hasNextRoom = this.state.roomIndex + 1 < ROOMS.length;
      const guestbookHtml = this.state.slots.map((s) => {
        const art = getArtworkById(s.artworkId);
        const lens = s.lensId ? AESTHETIC_LENSES[s.lensId] : null;
        return `
          <div class="guestbook-quote">
            <strong style="color:var(--ink)">${escapeHtml(art?.title || "Exhibit")}</strong>
            ${lens ? `<span style="color:${lens.colorHex}; font-weight:700;"> \u2022 ${escapeHtml(lens.name)}</span>` : ""}
            <div style="margin-top:3px;">\u201C${escapeHtml(s.visitorQuoteEarned || "A thought-provoking exhibit!")}\u201D</div>
          </div>
        `;
      }).join("");
      this.modalHost.innerHTML = `
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div>
            <div class="section-label" style="margin-bottom:2px;">Exhibition Complete!</div>
            <h2 class="modal-title">${escapeHtml(room.title)}</h2>
            <p class="modal-subtitle">${escapeHtml(room.subtitle)}</p>
          </div>
        </div>
        <div class="modal-body">
          <div class="outcome-rewards">
            <span class="reward-pill">Reputation: ${this.state.score}</span>
            <span class="reward-pill">Debate Spark: ${this.state.spark}</span>
            <span class="reward-pill">Lenses Used: ${info.distinctLenses}/4</span>
            ${info.meetsBalance ? '<span class="reward-pill" style="border-color:var(--brass);">\u2605 Balanced Room +100</span>' : ""}
          </div>
          <div>
            <div class="section-label">Visitor Guestbook Feedback</div>
            <div style="display:flex; flex-direction:column; gap:8px;">${guestbookHtml}</div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-primary" id="btn-room-next">
            ${hasNextRoom ? "Open Room 2: Voices & Stories \u2192" : "See Final Curator Rank \u2192"}
          </button>
        </div>
      </div>
    `;
      this.modalHost.classList.remove("hidden");
      document.getElementById("btn-room-next").addEventListener("click", () => {
        this.audio.playSfx("place");
        this.closeModal();
        this.state.advanceToNextRoom();
      });
    }
    openFinalSummaryModal() {
      this.audio.playSfx("room_complete");
      this.state.activeModal = "final_summary";
      const rank = getCuratorRank(this.state.score);
      this.modalHost.innerHTML = `
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div>
            <div class="section-label" style="margin-bottom:2px;">Grand Exhibition Triumph</div>
            <h2 class="modal-title">Museum of Meaning</h2>
          </div>
        </div>
        <div class="modal-body" style="text-align:center;">
          <div>
            <div class="section-label">Curator Rank Earned</div>
            <div class="rank-badge">${escapeHtml(rank.title)}</div>
          </div>
          <p style="margin:4px 0; font-size:15px; line-height:1.5; color:var(--ink-soft);">
            ${escapeHtml(rank.summary)}
          </p>
          <div class="outcome-rewards" style="justify-content:center;">
            <span class="reward-pill">Final Reputation: ${this.state.score}</span>
            <span class="reward-pill">Debate Spark: ${this.state.spark}</span>
            <span class="reward-pill">Best Score: ${this.state.profile.highScore}</span>
          </div>
          <div class="concept-box" style="text-align:left;">
            <strong>What You Practiced:</strong> Real curators defend diverse traditions using Form, Emotional Expression, Cultural Context, and Craft &amp; Function\u2014helping visitors see everyday objects and bold ideas with fresh eyes!
          </div>
        </div>
        <div class="modal-footer" style="justify-content:center;">
          <button type="button" class="btn btn-primary" id="btn-play-again">Curate a New Exhibition</button>
        </div>
      </div>
    `;
      this.modalHost.classList.remove("hidden");
      document.getElementById("btn-play-again").addEventListener("click", () => {
        this.audio.playSfx("place");
        this.closeModal();
        this.state.startNewRun();
      });
    }
  };
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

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
    try {
      await document.fonts.ready;
    } catch {
    }
    const audio = new GalleryAudio();
    void audio.preload();
    const gameState = new GalleryGameState();
    void gameState.hydrateProfile();
    const ui = new OverlayUI(gameState, audio);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#2c251e",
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
      scene: [GalleryScene]
    });
    game.scene.start("GalleryScene", { gameState });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return gameState.getSnapshot();
      },
      sim(seconds) {
        const scene = game.scene.getScene("GalleryScene");
        if (!scene || !scene.scene.isActive()) return;
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("GalleryScene");
      },
      resume() {
        game.scene.resume("GalleryScene");
      },
      startGame() {
        audio.unlockAndStartBgm();
        gameState.startNewRun();
      },
      openSlot(slotIndex) {
        const slot = gameState.slots[slotIndex];
        if (slot) ui.openCurationModal(slot.slotId);
      },
      openCritique(slotIndex) {
        const slot = gameState.slots[slotIndex];
        if (slot) ui.openCritiqueModal(slot.slotId);
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUlOU1dOcy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvR2FsbGVyeVNjZW5lLnRzIiwgIi4uL3NyYy9kYXRhL2NvbnRlbnQudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvc3RhdGUudHMiLCAiLi4vc3JjL3VpL092ZXJsYXlVSS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgR2FsbGVyeUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBHYWxsZXJ5U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9HYWxsZXJ5U2NlbmUnO1xuaW1wb3J0IHsgR2FsbGVyeUdhbWVTdGF0ZSB9IGZyb20gJy4vc3RhdGUnO1xuaW1wb3J0IHsgT3ZlcmxheVVJIH0gZnJvbSAnLi91aS9PdmVybGF5VUknO1xuXG5mdW5jdGlvbiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZ2FtZTogUGhhc2VyLkdhbWUpOiB2b2lkIHtcbiAgY29uc3Qgbm9kZXMgPSAoZ2FtZS5yZW5kZXJlciBhcyB1bmtub3duIGFzIHsgcmVuZGVyTm9kZXM/OiB7IGdldE5vZGU/OiAobmFtZTogc3RyaW5nKSA9PiBhbnkgfSB9KVxuICAgID8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKTtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKTtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIGN0eDogYW55LCBnbzogYW55LCBlbDogYW55KSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gZmFsbGJhY2sgaWYgZm9udHMgQVBJIHVuYXZhaWxhYmxlXG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBHYWxsZXJ5QXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3QgZ2FtZVN0YXRlID0gbmV3IEdhbGxlcnlHYW1lU3RhdGUoKTtcbiAgdm9pZCBnYW1lU3RhdGUuaHlkcmF0ZVByb2ZpbGUoKTtcblxuICBjb25zdCB1aSA9IG5ldyBPdmVybGF5VUkoZ2FtZVN0YXRlLCBhdWRpbyk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMyYzI1MWUnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdCxcbiAgICB9LFxuICAgIHNjZW5lOiBbR2FsbGVyeVNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gU3RhcnQgR2FsbGVyeVNjZW5lIHBhc3NpbmcgZ2FtZVN0YXRlXG4gIGdhbWUuc2NlbmUuc3RhcnQoJ0dhbGxlcnlTY2VuZScsIHsgZ2FtZVN0YXRlIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gZ2FtZVN0YXRlLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzY2VuZSA9IGdhbWUuc2NlbmUuZ2V0U2NlbmUoJ0dhbGxlcnlTY2VuZScpIGFzIEdhbGxlcnlTY2VuZSB8IHVuZGVmaW5lZDtcbiAgICAgIGlmICghc2NlbmUgfHwgIXNjZW5lLnNjZW5lLmlzQWN0aXZlKCkpIHJldHVybjtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdHYWxsZXJ5U2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucmVzdW1lKCdHYWxsZXJ5U2NlbmUnKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBnYW1lU3RhdGUuc3RhcnROZXdSdW4oKTtcbiAgICB9LFxuICAgIG9wZW5TbG90KHNsb3RJbmRleDogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzbG90ID0gZ2FtZVN0YXRlLnNsb3RzW3Nsb3RJbmRleF07XG4gICAgICBpZiAoc2xvdCkgdWkub3BlbkN1cmF0aW9uTW9kYWwoc2xvdC5zbG90SWQpO1xuICAgIH0sXG4gICAgb3BlbkNyaXRpcXVlKHNsb3RJbmRleDogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzbG90ID0gZ2FtZVN0YXRlLnNsb3RzW3Nsb3RJbmRleF07XG4gICAgICBpZiAoc2xvdCkgdWkub3BlbkNyaXRpcXVlTW9kYWwoc2xvdC5zbG90SWQpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAncGxhY2UnXG4gIHwgJ3Rvb2x0aXAnXG4gIHwgJ2RpYWxvZ3VlJ1xuICB8ICdyZXB1dGF0aW9uJ1xuICB8ICdzcGFyaydcbiAgfCAncm9vbV9jb21wbGV0ZSc7XG5cbmNvbnN0IEFVRElPX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2dhbGxlcnlfYmdtLm1wMycsXG4gIHBsYWNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9wbGFjZS53YXYnLFxuICB0b29sdGlwOiAnYXNzZXRzL2F1ZGlvL3NmeF90b29sdGlwLndhdicsXG4gIGRpYWxvZ3VlOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaWFsb2d1ZS53YXYnLFxuICByZXB1dGF0aW9uOiAnYXNzZXRzL2F1ZGlvL3NmeF9yZXB1dGF0aW9uLndhdicsXG4gIHNwYXJrOiAnYXNzZXRzL2F1ZGlvL3NmeF9zcGFyay53YXYnLFxuICByb29tX2NvbXBsZXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9yb29tX2NvbXBsZXRlLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgR2FsbGVyeUF1ZGlvIHtcbiAgcHJpdmF0ZSByZWFkb25seSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnbXVzZXVtX29mX21lYW5pbmdfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChBVURJT19UUkFDS1MpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGlmIGJyb3dzZXIgZGVmZXJzIGRlY29kZSBiZWZvcmUgZ2VzdHVyZVxuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVNmeChrZXk6IFNmeEtleSwgcmF0ZSA9IDEuMCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgcmF0ZSwgaml0dGVyOiAwLjAzIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBBRVNUSEVUSUNfTEVOU0VTLCBBUlRXT1JLUywgZ2V0QXJ0d29ya0J5SWQgfSBmcm9tICcuLi9kYXRhL2NvbnRlbnQnO1xuaW1wb3J0IHR5cGUgeyBHYWxsZXJ5R2FtZVN0YXRlIH0gZnJvbSAnLi4vc3RhdGUnO1xuaW1wb3J0IHR5cGUgeyBSb29tU2xvdENvbmZpZywgVmlzaXRvcktpbmQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBTdGF0aW9uVmlzdWFsIHtcbiAgY29uZmlnOiBSb29tU2xvdENvbmZpZztcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBmcmFtZUJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHB1bHNlUmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcGx1c0xhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgYXJ0U3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCBudWxsO1xuICBsZW5zQmFkZ2U6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHBsYXF1ZVJlY3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHNwb3RsaWdodDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBoaXRab25lOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbn1cblxuaW50ZXJmYWNlIFZpc2l0b3JWaXN1YWwge1xuICBzbG90SWQ6IHN0cmluZztcbiAga2luZDogVmlzaXRvcktpbmQ7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGJ1YmJsZUJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGJ1YmJsZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBoaXRab25lOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbiAgdGFyZ2V0WDogbnVtYmVyO1xuICB0YXJnZXRZOiBudW1iZXI7XG4gIGFycml2ZWQ6IGJvb2xlYW47XG4gIGFuc3dlcmVkOiBib29sZWFuO1xuICBib2JQaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgR2FsbGVyeVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBnYW1lU3RhdGUhOiBHYWxsZXJ5R2FtZVN0YXRlO1xuICBwcml2YXRlIGZsb29yVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGFyY2hHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcm9vbUJhbm5lclRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBwbGFudHM6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gIHByaXZhdGUgY3VyYXRvckNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgY3VyYXRvclNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjdXJhdG9yVGFyZ2V0ID0geyB4OiA2NDAsIHk6IDQ4MCB9O1xuICBwcml2YXRlIGN1cmF0b3JCb2IgPSAwO1xuICBwcml2YXRlIHN0YXRpb25zID0gbmV3IE1hcDxzdHJpbmcsIFN0YXRpb25WaXN1YWw+KCk7XG4gIHByaXZhdGUgdmlzaXRvcnMgPSBuZXcgTWFwPHN0cmluZywgVmlzaXRvclZpc3VhbD4oKTtcbiAgcHJpdmF0ZSBzcGFya2xlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNwYXJrbGVzOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB2eDogbnVtYmVyOyB2eTogbnVtYmVyOyBsaWZlOiBudW1iZXI7IGNvbG9yOiBudW1iZXI7IHNpemU6IG51bWJlciB9W10gPSBbXTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcblxuICAvLyBSb29tIHdvcmxkIGJvdW5kcyBjb21wdXRlZCBkeW5hbWljYWxseSBvbiByZXNpemVcbiAgcHJpdmF0ZSByb29tUmVjdCA9IHsgeDogNjAsIHk6IDc2LCB3OiAxMTYwLCBoOiA1ODAgfTtcbiAgcHJpdmF0ZSBvblJlc2l6ZUJvdW5kPzogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSB1bnN1YnNjcmliZXJzOiAoKCkgPT4gdm9pZClbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdHYWxsZXJ5U2NlbmUnKTtcbiAgfVxuXG4gIGluaXQoZGF0YTogeyBnYW1lU3RhdGU6IEdhbGxlcnlHYW1lU3RhdGUgfSk6IHZvaWQge1xuICAgIHRoaXMuZ2FtZVN0YXRlID0gZGF0YS5nYW1lU3RhdGU7XG4gICAgdGhpcy5zdGF0aW9ucy5jbGVhcigpO1xuICAgIHRoaXMudmlzaXRvcnMuY2xlYXIoKTtcbiAgICB0aGlzLnBsYW50cyA9IFtdO1xuICAgIHRoaXMuc3BhcmtsZXMgPSBbXTtcbiAgICB0aGlzLnVuc3Vic2NyaWJlcnMgPSBbXTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnYWxsZXJ5X2Zsb29yJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9nYWxsZXJ5X2Zsb29yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY3VyYXRvcicsICdhc3NldHMvc3ByaXRlcy9jdXJhdG9yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmlzaXRvcl9zdHVkZW50JywgJ2Fzc2V0cy9zcHJpdGVzL3Zpc2l0b3Jfc3R1ZGVudC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Zpc2l0b3Jfc2tlcHRpYycsICdhc3NldHMvc3ByaXRlcy92aXNpdG9yX3NrZXB0aWMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd2aXNpdG9yX2xvdmVyJywgJ2Fzc2V0cy9zcHJpdGVzL3Zpc2l0b3JfbG92ZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwZWRlc3RhbCcsICdhc3NldHMvc3ByaXRlcy9wZWRlc3RhbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BsYW50JywgJ2Fzc2V0cy9zcHJpdGVzL3BsYW50LnBuZycpO1xuXG4gICAgZm9yIChjb25zdCBhcnQgb2YgQVJUV09SS1MpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZShhcnQudGV4dHVyZUtleSwgYGFzc2V0cy9hcnR3b3Jrcy8ke2FydC50ZXh0dXJlS2V5fS5wbmdgKTtcbiAgICB9XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgdGhpcy5mbG9vclRpbGUgPSB0aGlzLmFkZC50aWxlU3ByaXRlKDAsIDAsIHcsIGgsICdnYWxsZXJ5X2Zsb29yJykuc2V0T3JpZ2luKDAsIDApO1xuICAgIHRoaXMuZmxvb3JUaWxlLnNldFRpbGVTY2FsZSgwLjMyLCAwLjMyKTtcblxuICAgIHRoaXMuYXJjaEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5yb29tQmFubmVyVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh3IC8gMiwgMTAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWxEaXNwbGF5LCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjBweCcsXG4gICAgICAgIGNvbG9yOiAnIzZiNWI0NycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXRBbHBoYSgwLjgyKTtcblxuICAgIC8vIERlY29yYXRpdmUgcG90dGVkIHBsYW50c1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3BsYW50Jykuc2V0T3JpZ2luKDAuNSwgMC45Nik7XG4gICAgICB0aGlzLnBsYW50cy5wdXNoKHApO1xuICAgIH1cblxuICAgIC8vIEN1cmF0b3IgY2hhcmFjdGVyXG4gICAgdGhpcy5jdXJhdG9yQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKHcgKiAwLjUsIGggKiAwLjcyKS5zZXREZXB0aCgzNSk7XG4gICAgY29uc3Qgc2hhZG93ID0gdGhpcy5hZGQuZWxsaXBzZSgwLCAwLCA0NCwgMTQsIDB4MWExNDBmLCAwLjI1KTtcbiAgICB0aGlzLmN1cmF0b3JTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAyLCAnY3VyYXRvcicpLnNldE9yaWdpbigwLjUsIDAuOTgpO1xuICAgIHRoaXMuY3VyYXRvckNvbnRhaW5lci5hZGQoW3NoYWRvdywgdGhpcy5jdXJhdG9yU3ByaXRlXSk7XG5cbiAgICB0aGlzLnNwYXJrbGVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYwKTtcblxuICAgIC8vIENsaWNrIG9uIGZsb29yIHRvIHdhbGsgY3VyYXRvciBhcm91bmRcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgY3VycmVudGx5T3ZlcjogUGhhc2VyLkdhbWVPYmplY3RzLkdhbWVPYmplY3RbXSkgPT4ge1xuICAgICAgaWYgKHRoaXMuZ2FtZVN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuZ2FtZVN0YXRlLmFjdGl2ZU1vZGFsKSByZXR1cm47XG4gICAgICBpZiAoY3VycmVudGx5T3Zlci5sZW5ndGggPiAwKSByZXR1cm47XG4gICAgICBjb25zdCBjbGFtcGVkWCA9IFBoYXNlci5NYXRoLkNsYW1wKHBvaW50ZXIueCwgdGhpcy5yb29tUmVjdC54ICsgNDgsIHRoaXMucm9vbVJlY3QueCArIHRoaXMucm9vbVJlY3QudyAtIDQ4KTtcbiAgICAgIGNvbnN0IGNsYW1wZWRZID0gUGhhc2VyLk1hdGguQ2xhbXAocG9pbnRlci55LCB0aGlzLnJvb21SZWN0LnkgKyB0aGlzLnJvb21SZWN0LmggKiAwLjM0LCB0aGlzLnJvb21SZWN0LnkgKyB0aGlzLnJvb21SZWN0LmggLSAzNik7XG4gICAgICB0aGlzLmN1cmF0b3JUYXJnZXQueCA9IGNsYW1wZWRYO1xuICAgICAgdGhpcy5jdXJhdG9yVGFyZ2V0LnkgPSBjbGFtcGVkWTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnVpbGRSb29tU3RhdGlvbnMoKTtcbiAgICB0aGlzLmxheW91dFNjZW5lKCk7XG5cbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoKSA9PiB0aGlzLmxheW91dFNjZW5lKCk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcblxuICAgIC8vIEJpbmQgZ2FtZVN0YXRlIGV2ZW50c1xuICAgIGNvbnN0IG9uUm9vbUNoYW5nZWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJ1aWxkUm9vbVN0YXRpb25zKCk7XG4gICAgICB0aGlzLmxheW91dFNjZW5lKCk7XG4gICAgfTtcbiAgICBjb25zdCBvblNsb3RDdXJhdGVkID0gKHBheWxvYWQ6IHsgc2xvdElkOiBzdHJpbmc7IGFydHdvcmtJZDogc3RyaW5nOyBsZW5zSWQ6IHN0cmluZyB9KSA9PiB7XG4gICAgICB0aGlzLnJlZnJlc2hTdGF0aW9uVmlzdWFsKHBheWxvYWQuc2xvdElkKTtcbiAgICAgIHRoaXMuc3Bhd25WaXNpdG9yRm9yU2xvdChwYXlsb2FkLnNsb3RJZCk7XG4gICAgICBjb25zdCBzdCA9IHRoaXMuc3RhdGlvbnMuZ2V0KHBheWxvYWQuc2xvdElkKTtcbiAgICAgIGlmIChzdCkge1xuICAgICAgICB0aGlzLmVtaXRTcGFya2xlcyhzdC5jb250YWluZXIueCwgc3QuY29udGFpbmVyLnkgLSAyMCwgMHhjNDkzM2IsIDE0KTtcbiAgICAgIH1cbiAgICB9O1xuICAgIGNvbnN0IG9uQ3JpdGlxdWVSZXNvbHZlZCA9IChwYXlsb2FkOiB7IHNsb3RJZDogc3RyaW5nIH0pID0+IHtcbiAgICAgIGNvbnN0IHZpcyA9IHRoaXMudmlzaXRvcnMuZ2V0KHBheWxvYWQuc2xvdElkKTtcbiAgICAgIGlmICh2aXMpIHtcbiAgICAgICAgdmlzLmFuc3dlcmVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5kcmF3VmlzaXRvckJ1YmJsZSh2aXMpO1xuICAgICAgICB0aGlzLmVtaXRTcGFya2xlcyh2aXMuY29udGFpbmVyLngsIHZpcy5jb250YWluZXIueSAtIDcyLCAweGU4Yjk0ZCwgMjIpO1xuICAgICAgfVxuICAgICAgdGhpcy5yZWZyZXNoU3RhdGlvblZpc3VhbChwYXlsb2FkLnNsb3RJZCk7XG4gICAgfTtcblxuICAgIHRoaXMuZ2FtZVN0YXRlLm9uKCdyb29tQ2hhbmdlZCcsIG9uUm9vbUNoYW5nZWQpO1xuICAgIHRoaXMuZ2FtZVN0YXRlLm9uKCdzbG90Q3VyYXRlZCcsIG9uU2xvdEN1cmF0ZWQpO1xuICAgIHRoaXMuZ2FtZVN0YXRlLm9uKCdjcml0aXF1ZVJlc29sdmVkJywgb25Dcml0aXF1ZVJlc29sdmVkKTtcblxuICAgIHRoaXMudW5zdWJzY3JpYmVycy5wdXNoKFxuICAgICAgKCkgPT4gdGhpcy5nYW1lU3RhdGUub2ZmKCdyb29tQ2hhbmdlZCcsIG9uUm9vbUNoYW5nZWQpLFxuICAgICAgKCkgPT4gdGhpcy5nYW1lU3RhdGUub2ZmKCdzbG90Q3VyYXRlZCcsIG9uU2xvdEN1cmF0ZWQpLFxuICAgICAgKCkgPT4gdGhpcy5nYW1lU3RhdGUub2ZmKCdjcml0aXF1ZVJlc29sdmVkJywgb25Dcml0aXF1ZVJlc29sdmVkKSxcbiAgICApO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5vblJlc2l6ZUJvdW5kKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgICAgfVxuICAgICAgZm9yIChjb25zdCB1bnN1YiBvZiB0aGlzLnVuc3Vic2NyaWJlcnMpIHVuc3ViKCk7XG4gICAgICB0aGlzLnVuc3Vic2NyaWJlcnMgPSBbXTtcbiAgICB9KTtcblxuICAgIHRoaXMuZXZlbnRzLmVtaXQoJ3NjZW5lUmVhZHknKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJSb29tT2JqZWN0cygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHN0IG9mIHRoaXMuc3RhdGlvbnMudmFsdWVzKCkpIHtcbiAgICAgIHN0LnNwb3RsaWdodC5kZXN0cm95KCk7XG4gICAgICBzdC5jb250YWluZXIuZGVzdHJveSgpO1xuICAgICAgc3QuaGl0Wm9uZS5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuc3RhdGlvbnMuY2xlYXIoKTtcblxuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMudmlzaXRvcnMudmFsdWVzKCkpIHtcbiAgICAgIHZpcy5jb250YWluZXIuZGVzdHJveSgpO1xuICAgICAgdmlzLmhpdFpvbmUuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLnZpc2l0b3JzLmNsZWFyKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUm9vbVN0YXRpb25zKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJSb29tT2JqZWN0cygpO1xuICAgIGNvbnN0IHJvb20gPSB0aGlzLmdhbWVTdGF0ZS5jdXJyZW50Um9vbTtcblxuICAgIGZvciAoY29uc3Qgc2xvdENmZyBvZiByb29tLnNsb3RzKSB7XG4gICAgICBjb25zdCBzcG90bGlnaHQgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKHNsb3RDZmcuZGlzcGxheVR5cGUgPT09ICd3YWxsJyA/IDEyIDogMjQpO1xuICAgICAgY29uc3QgZnJhbWVCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBwdWxzZVJpbmcgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgMzAsIDB4YzQ5MzNiLCAwLjE4KS5zZXRTdHJva2VTdHlsZSgyLjUsIDB4YzQ5MzNiLCAwLjg1KTtcbiAgICAgIGNvbnN0IHBsdXNMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsICcrJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbERpc3BsYXksIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzMwcHgnLFxuICAgICAgICAgIGNvbG9yOiAnIzljNzAyMycsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgICBjb25zdCBsZW5zQmFkZ2UgPSB0aGlzLmFkZC5jaXJjbGUoMzgsIDM4LCA5LCAweDJiNjc5YiwgMSkuc2V0U3Ryb2tlU3R5bGUoMiwgMHhmZmZmZmYsIDEpLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgY29uc3QgcGxhcXVlUmVjdCA9IHRoaXMuYWRkXG4gICAgICAgIC5yZWN0YW5nbGUoNTgsIDEyLCAyMiwgMTUsIDB4ZmZmZGY5LCAwLjk1KVxuICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMS4yLCAweGJmYjI5ZCwgMSlcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICBjb250YWluZXIuYWRkKFtmcmFtZUJnLCBwdWxzZVJpbmcsIHBsdXNMYWJlbCwgcGxhcXVlUmVjdCwgbGVuc0JhZGdlXSk7XG5cbiAgICAgIGNvbnN0IGhpdFpvbmUgPSB0aGlzLmFkZFxuICAgICAgICAuem9uZSgwLCAwLCAxMjAsIDEyMClcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KVxuICAgICAgICAuc2V0RGVwdGgoMzApO1xuXG4gICAgICBoaXRab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuZ2FtZVN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuZ2FtZVN0YXRlLmFjdGl2ZU1vZGFsKSByZXR1cm47XG4gICAgICAgIHRoaXMuY3VyYXRvclRhcmdldC54ID0gY29udGFpbmVyLng7XG4gICAgICAgIHRoaXMuY3VyYXRvclRhcmdldC55ID0gTWF0aC5taW4odGhpcy5yb29tUmVjdC55ICsgdGhpcy5yb29tUmVjdC5oIC0gNDYsIGNvbnRhaW5lci55ICsgOTIpO1xuICAgICAgICB0aGlzLmdhbWVTdGF0ZS5lbWl0KCdyZXF1ZXN0T3BlbkN1cmF0aW9uJywgc2xvdENmZy5pZCk7XG4gICAgICB9KTtcblxuICAgICAgY29uc3QgdmlzdWFsOiBTdGF0aW9uVmlzdWFsID0ge1xuICAgICAgICBjb25maWc6IHNsb3RDZmcsXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgZnJhbWVCZyxcbiAgICAgICAgcHVsc2VSaW5nLFxuICAgICAgICBwbHVzTGFiZWwsXG4gICAgICAgIGFydFNwcml0ZTogbnVsbCxcbiAgICAgICAgbGVuc0JhZGdlLFxuICAgICAgICBwbGFxdWVSZWN0LFxuICAgICAgICBzcG90bGlnaHQsXG4gICAgICAgIGhpdFpvbmUsXG4gICAgICB9O1xuICAgICAgdGhpcy5zdGF0aW9ucy5zZXQoc2xvdENmZy5pZCwgdmlzdWFsKTtcbiAgICAgIHRoaXMucmVmcmVzaFN0YXRpb25WaXN1YWwoc2xvdENmZy5pZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoU3RhdGlvblZpc3VhbChzbG90SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHN0ID0gdGhpcy5zdGF0aW9ucy5nZXQoc2xvdElkKTtcbiAgICBjb25zdCBzbG90U3RhdGUgPSB0aGlzLmdhbWVTdGF0ZS5nZXRTbG90KHNsb3RJZCk7XG4gICAgaWYgKCFzdCB8fCAhc2xvdFN0YXRlKSByZXR1cm47XG5cbiAgICBjb25zdCBpc1BlZGVzdGFsID0gc3QuY29uZmlnLmRpc3BsYXlUeXBlID09PSAncGVkZXN0YWwnO1xuICAgIGNvbnN0IHNjYWxlRmFjdG9yID0gdGhpcy5nZXRTY2FsZUZhY3RvcigpO1xuICAgIGNvbnN0IGZyYW1lVyA9IE1hdGgucm91bmQoKGlzUGVkZXN0YWwgPyA5MiA6IDExMikgKiBzY2FsZUZhY3Rvcik7XG4gICAgY29uc3QgZnJhbWVIID0gTWF0aC5yb3VuZCgoaXNQZWRlc3RhbCA/IDkyIDogMTA0KSAqIHNjYWxlRmFjdG9yKTtcblxuICAgIHN0LmZyYW1lQmcuY2xlYXIoKTtcbiAgICBpZiAoaXNQZWRlc3RhbCkge1xuICAgICAgLy8gU29mdCBmbG9vciBzaGFkb3cgKyBwZWRlc3RhbCB2aXN1YWwgZHJhd24gdmlhIGltYWdlIG9yIHN1YnRsZSBiYXNlXG4gICAgICBzdC5mcmFtZUJnLmZpbGxTdHlsZSgweDFmMTkxMiwgMC4xNik7XG4gICAgICBzdC5mcmFtZUJnLmZpbGxFbGxpcHNlKDAsIDMyICogc2NhbGVGYWN0b3IsIDkyICogc2NhbGVGYWN0b3IsIDI2ICogc2NhbGVGYWN0b3IpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBHZW9tZXRyaWMgd2FsbCBhbGNvdmUgZnJhbWVcbiAgICAgIHN0LmZyYW1lQmcuZmlsbFN0eWxlKDB4MWYxOTEyLCAwLjE0KTtcbiAgICAgIHN0LmZyYW1lQmcuZmlsbFJvdW5kZWRSZWN0KC1mcmFtZVcgLyAyICsgNCwgLWZyYW1lSCAvIDIgKyA1LCBmcmFtZVcsIGZyYW1lSCwgOCk7XG4gICAgICBzdC5mcmFtZUJnLmZpbGxTdHlsZSgweGZmZmRmOSwgMSk7XG4gICAgICBzdC5mcmFtZUJnLmZpbGxSb3VuZGVkUmVjdCgtZnJhbWVXIC8gMiwgLWZyYW1lSCAvIDIsIGZyYW1lVywgZnJhbWVILCA4KTtcbiAgICAgIGNvbnN0IGJvcmRlckNvbCA9IHNsb3RTdGF0ZS5sZW5zSWQgPyBBRVNUSEVUSUNfTEVOU0VTW3Nsb3RTdGF0ZS5sZW5zSWRdLmNvbG9ySW50IDogMHhjNDkzM2I7XG4gICAgICBzdC5mcmFtZUJnLmxpbmVTdHlsZShzbG90U3RhdGUuYXJ0d29ya0lkID8gMy41IDogMi41LCBib3JkZXJDb2wsIHNsb3RTdGF0ZS5hcnR3b3JrSWQgPyAxIDogMC43Mik7XG4gICAgICBzdC5mcmFtZUJnLnN0cm9rZVJvdW5kZWRSZWN0KC1mcmFtZVcgLyAyLCAtZnJhbWVIIC8gMiwgZnJhbWVXLCBmcmFtZUgsIDgpO1xuICAgIH1cblxuICAgIC8vIEVuc3VyZSBwZWRlc3RhbCBzcHJpdGUgZXhpc3RzIHVuZGVyIHBlZGVzdGFsIHNsb3RcbiAgICBjb25zdCBleGlzdGluZ1BlZCA9IHN0LmNvbnRhaW5lci5nZXRCeU5hbWUoJ3BlZGVzdGFsX2Jhc2UnKSBhcyBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCBudWxsO1xuICAgIGlmIChpc1BlZGVzdGFsKSB7XG4gICAgICBpZiAoIWV4aXN0aW5nUGVkKSB7XG4gICAgICAgIGNvbnN0IHBlZCA9IHRoaXMuYWRkLmltYWdlKDAsIDM0ICogc2NhbGVGYWN0b3IsICdwZWRlc3RhbCcpLnNldE9yaWdpbigwLjUsIDAuOTYpLnNldE5hbWUoJ3BlZGVzdGFsX2Jhc2UnKTtcbiAgICAgICAgc3QuY29udGFpbmVyLmFkZEF0KHBlZCwgMSk7XG4gICAgICAgIHBlZC5zZXRTY2FsZSgwLjM2ICogc2NhbGVGYWN0b3IpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZXhpc3RpbmdQZWQuc2V0UG9zaXRpb24oMCwgMzQgKiBzY2FsZUZhY3Rvcik7XG4gICAgICAgIGV4aXN0aW5nUGVkLnNldFNjYWxlKDAuMzYgKiBzY2FsZUZhY3Rvcik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgYXJ0d29yayA9IGdldEFydHdvcmtCeUlkKHNsb3RTdGF0ZS5hcnR3b3JrSWQpO1xuICAgIGlmIChhcnR3b3JrKSB7XG4gICAgICBzdC5wdWxzZVJpbmcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICBzdC5wbHVzTGFiZWwuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgIGlmICghc3QuYXJ0U3ByaXRlKSB7XG4gICAgICAgIHN0LmFydFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIGFydHdvcmsudGV4dHVyZUtleSkuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgICAgc3QuY29udGFpbmVyLmFkZChzdC5hcnRTcHJpdGUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3QuYXJ0U3ByaXRlLnNldFRleHR1cmUoYXJ0d29yay50ZXh0dXJlS2V5KTtcbiAgICAgIH1cblxuICAgICAgLy8gUGFkZGVkIHBvd2VyLW9mLXR3byB0ZXh0dXJlcyBoYXZlIGJvdHRvbS1hbmNob3JlZCBvcGFxdWUgYXJ0d29yayByZWdpb25zO1xuICAgICAgLy8gYWxpZ24gdXNpbmcgZWFjaCB0ZXh0dXJlJ3MgdHJ1ZSBvcGFxdWUgY2VudGVyIGFuZCBvcGFxdWUgc2l6ZSAofjMyMHB4KS5cbiAgICAgIGNvbnN0IG9wYXF1ZUNlbnRlclk6IFJlY29yZDxzdHJpbmcsIG51bWJlcj4gPSB7XG4gICAgICAgIGFydF9mcmVzY286IDAuNTAsXG4gICAgICAgIGFydF9ib3dsOiAwLjUwLFxuICAgICAgICBhcnRfbXVyYWw6IDAuNTMsXG4gICAgICAgIGFydF9waXhlbDogMC42OCxcbiAgICAgICAgYXJ0X3RleHRpbGU6IDAuNjksXG4gICAgICAgIGFydF9raW5ldGljOiAwLjY5LFxuICAgICAgICBhcnRfbW9ub2Nocm9tZTogMC42OCxcbiAgICAgICAgYXJ0X21hc2s6IDAuNjgsXG4gICAgICB9O1xuICAgICAgY29uc3Qgb3JpZ2luWSA9IG9wYXF1ZUNlbnRlcllbYXJ0d29yay50ZXh0dXJlS2V5XSA/PyAwLjU7XG4gICAgICBzdC5hcnRTcHJpdGUuc2V0T3JpZ2luKDAuNSwgb3JpZ2luWSk7XG5cbiAgICAgIGNvbnN0IHRhcmdldFNpemUgPSAoaXNQZWRlc3RhbCA/IDc0IDogODQpICogc2NhbGVGYWN0b3I7XG4gICAgICBjb25zdCBhcnRTY2FsZSA9IHRhcmdldFNpemUgLyAzMjA7XG4gICAgICBzdC5hcnRTcHJpdGUuc2V0U2NhbGUoYXJ0U2NhbGUpO1xuICAgICAgc3QuYXJ0U3ByaXRlLnNldFBvc2l0aW9uKDAsIGlzUGVkZXN0YWwgPyAtNDQgKiBzY2FsZUZhY3RvciA6IDApO1xuICAgICAgc3QuYXJ0U3ByaXRlLnNldFZpc2libGUodHJ1ZSk7XG5cbiAgICAgIGlmIChzbG90U3RhdGUubGVuc0lkKSB7XG4gICAgICAgIGNvbnN0IGxlbnMgPSBBRVNUSEVUSUNfTEVOU0VTW3Nsb3RTdGF0ZS5sZW5zSWRdO1xuICAgICAgICBzdC5sZW5zQmFkZ2VcbiAgICAgICAgICAuc2V0RmlsbFN0eWxlKGxlbnMuY29sb3JJbnQsIDEpXG4gICAgICAgICAgLnNldFBvc2l0aW9uKGZyYW1lVyAqIDAuNDQsIGZyYW1lSCAqIDAuNDQpXG4gICAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIHN0LmNvbnRhaW5lci5icmluZ1RvVG9wKHN0LmxlbnNCYWRnZSk7XG4gICAgICB9XG5cbiAgICAgIHN0LnBsYXF1ZVJlY3RcbiAgICAgICAgLnNldFBvc2l0aW9uKGZyYW1lVyAqIDAuNSArIDE2ICogc2NhbGVGYWN0b3IsIDEyICogc2NhbGVGYWN0b3IpXG4gICAgICAgIC5zZXRWaXNpYmxlKEJvb2xlYW4oc2xvdFN0YXRlLnBsYXF1ZVRleHQpKTtcbiAgICB9IGVsc2Uge1xuICAgICAgaWYgKHN0LmFydFNwcml0ZSkge1xuICAgICAgICBzdC5hcnRTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG4gICAgICBzdC5sZW5zQmFkZ2Uuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICBzdC5wbGFxdWVSZWN0LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgc3QucHVsc2VSaW5nLnNldFBvc2l0aW9uKDAsIGlzUGVkZXN0YWwgPyAtMjggKiBzY2FsZUZhY3RvciA6IDApLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICBzdC5wbHVzTGFiZWwuc2V0UG9zaXRpb24oMCwgaXNQZWRlc3RhbCA/IC0yOCAqIHNjYWxlRmFjdG9yIDogMCkuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduVmlzaXRvckZvclNsb3Qoc2xvdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBzbG90U3RhdGUgPSB0aGlzLmdhbWVTdGF0ZS5nZXRTbG90KHNsb3RJZCk7XG4gICAgY29uc3Qgc3QgPSB0aGlzLnN0YXRpb25zLmdldChzbG90SWQpO1xuICAgIGlmICghc2xvdFN0YXRlPy5hcnR3b3JrSWQgfHwgIXN0KSByZXR1cm47XG5cbiAgICBjb25zdCBhcnR3b3JrID0gZ2V0QXJ0d29ya0J5SWQoc2xvdFN0YXRlLmFydHdvcmtJZCk7XG4gICAgaWYgKCFhcnR3b3JrKSByZXR1cm47XG5cbiAgICBjb25zdCBleGlzdGluZyA9IHRoaXMudmlzaXRvcnMuZ2V0KHNsb3RJZCk7XG4gICAgaWYgKGV4aXN0aW5nKSB7XG4gICAgICBleGlzdGluZy5jb250YWluZXIuZGVzdHJveSgpO1xuICAgICAgZXhpc3RpbmcuaGl0Wm9uZS5kZXN0cm95KCk7XG4gICAgICB0aGlzLnZpc2l0b3JzLmRlbGV0ZShzbG90SWQpO1xuICAgIH1cblxuICAgIGNvbnN0IGtpbmQgPSBhcnR3b3JrLmNyaXRpcXVlLnZpc2l0b3JLaW5kO1xuICAgIGNvbnN0IHRleEtleSA9IGB2aXNpdG9yXyR7a2luZH1gO1xuICAgIGNvbnN0IHN0YXJ0WCA9IHRoaXMucm9vbVJlY3QueCArIHRoaXMucm9vbVJlY3QudyAqIDAuNSArIFBoYXNlci5NYXRoLkJldHdlZW4oLTUwLCA1MCk7XG4gICAgY29uc3Qgc3RhcnRZID0gdGhpcy5yb29tUmVjdC55ICsgdGhpcy5yb29tUmVjdC5oIC0gMTQ7XG4gICAgY29uc3Qgc2NhbGVGYWN0b3IgPSB0aGlzLmdldFNjYWxlRmFjdG9yKCk7XG5cbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoc3RhcnRYLCBzdGFydFkpLnNldERlcHRoKDMyKTtcbiAgICBjb25zdCBzaGFkb3cgPSB0aGlzLmFkZC5lbGxpcHNlKDAsIDAsIDQyICogc2NhbGVGYWN0b3IsIDEzICogc2NhbGVGYWN0b3IsIDB4MWExNDBmLCAwLjI0KTtcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAyLCB0ZXhLZXkpLnNldE9yaWdpbigwLjUsIDAuOTgpLnNldFNjYWxlKDAuMzYgKiBzY2FsZUZhY3Rvcik7XG4gICAgY29uc3QgYnViYmxlQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IGJ1YmJsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTExMiAqIHNjYWxlRmFjdG9yLCAnPycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsRGlzcGxheSwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5yb3VuZCgyMCAqIHNjYWxlRmFjdG9yKX1weGAsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmRmOScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICBjb250YWluZXIuYWRkKFtzaGFkb3csIHNwcml0ZSwgYnViYmxlQmcsIGJ1YmJsZVRleHRdKTtcblxuICAgIGNvbnN0IGhpdFpvbmUgPSB0aGlzLmFkZFxuICAgICAgLnpvbmUoc3RhcnRYLCBzdGFydFkgLSA1MiAqIHNjYWxlRmFjdG9yLCA4NiAqIHNjYWxlRmFjdG9yLCAxMjQgKiBzY2FsZUZhY3RvcilcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pXG4gICAgICAuc2V0RGVwdGgoNDIpO1xuXG4gICAgaGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5nYW1lU3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5nYW1lU3RhdGUuYWN0aXZlTW9kYWwpIHJldHVybjtcbiAgICAgIGNvbnN0IHZpcyA9IHRoaXMudmlzaXRvcnMuZ2V0KHNsb3RJZCk7XG4gICAgICBpZiAoIXZpcyB8fCAhdmlzLmFycml2ZWQpIHJldHVybjtcbiAgICAgIHRoaXMuY3VyYXRvclRhcmdldC54ID0gUGhhc2VyLk1hdGguQ2xhbXAodmlzLmNvbnRhaW5lci54ICsgNTYgKiBzY2FsZUZhY3RvciwgdGhpcy5yb29tUmVjdC54ICsgNTAsIHRoaXMucm9vbVJlY3QueCArIHRoaXMucm9vbVJlY3QudyAtIDUwKTtcbiAgICAgIHRoaXMuY3VyYXRvclRhcmdldC55ID0gdmlzLmNvbnRhaW5lci55ICsgODtcbiAgICAgIHRoaXMuZ2FtZVN0YXRlLmVtaXQoJ3JlcXVlc3RPcGVuQ3JpdGlxdWUnLCBzbG90SWQpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgdGFyZ2V0T2Zmc2V0WCA9IHN0LmNvbmZpZy5ueCA8IDAuNCA/IDM2ICogc2NhbGVGYWN0b3IgOiBzdC5jb25maWcubnggPiAwLjYgPyAtMzYgKiBzY2FsZUZhY3RvciA6IC00NCAqIHNjYWxlRmFjdG9yO1xuICAgIGNvbnN0IHRhcmdldE9mZnNldFkgPSBzdC5jb25maWcuZGlzcGxheVR5cGUgPT09ICdwZWRlc3RhbCcgPyA4OCAqIHNjYWxlRmFjdG9yIDogMTEyICogc2NhbGVGYWN0b3I7XG5cbiAgICBjb25zdCB2aXNpdG9yVmlzdWFsOiBWaXNpdG9yVmlzdWFsID0ge1xuICAgICAgc2xvdElkLFxuICAgICAga2luZCxcbiAgICAgIGNvbnRhaW5lcixcbiAgICAgIHNwcml0ZSxcbiAgICAgIGJ1YmJsZUJnLFxuICAgICAgYnViYmxlVGV4dCxcbiAgICAgIGhpdFpvbmUsXG4gICAgICB0YXJnZXRYOiBzdC5jb250YWluZXIueCArIHRhcmdldE9mZnNldFgsXG4gICAgICB0YXJnZXRZOiBNYXRoLm1pbih0aGlzLnJvb21SZWN0LnkgKyB0aGlzLnJvb21SZWN0LmggLSA0Miwgc3QuY29udGFpbmVyLnkgKyB0YXJnZXRPZmZzZXRZKSxcbiAgICAgIGFycml2ZWQ6IGZhbHNlLFxuICAgICAgYW5zd2VyZWQ6IGZhbHNlLFxuICAgICAgYm9iUGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICB9O1xuXG4gICAgdGhpcy5kcmF3VmlzaXRvckJ1YmJsZSh2aXNpdG9yVmlzdWFsKTtcbiAgICB0aGlzLnZpc2l0b3JzLnNldChzbG90SWQsIHZpc2l0b3JWaXN1YWwpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VmlzaXRvckJ1YmJsZSh2aXM6IFZpc2l0b3JWaXN1YWwpOiB2b2lkIHtcbiAgICBjb25zdCBzZiA9IHRoaXMuZ2V0U2NhbGVGYWN0b3IoKTtcbiAgICBjb25zdCBieSA9IC0xMTIgKiBzZjtcbiAgICB2aXMuYnViYmxlQmcuY2xlYXIoKTtcbiAgICBpZiAoIXZpcy5hcnJpdmVkKSB7XG4gICAgICB2aXMuYnViYmxlVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgYmdDb2wgPSB2aXMuYW5zd2VyZWQgPyAweDJiN2E1NyA6IDB4YzQ0YTNmO1xuICAgIHZpcy5idWJibGVCZy5maWxsU3R5bGUoYmdDb2wsIDEpO1xuICAgIHZpcy5idWJibGVCZy5saW5lU3R5bGUoMiwgMHhmZmZkZjksIDEpO1xuICAgIHZpcy5idWJibGVCZy5maWxsQ2lyY2xlKDAsIGJ5LCAxOCAqIHNmKTtcbiAgICB2aXMuYnViYmxlQmcuc3Ryb2tlQ2lyY2xlKDAsIGJ5LCAxOCAqIHNmKTtcbiAgICB2aXMuYnViYmxlVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKDAsIGJ5KVxuICAgICAgLnNldFRleHQodmlzLmFuc3dlcmVkID8gJ1x1MjYwNScgOiAnPycpXG4gICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U2NhbGVGYWN0b3IoKTogbnVtYmVyIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgcmV0dXJuIFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKHcgLyAxMTgwLCBoIC8gNjgwKSwgMC41NiwgMS4xNSk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBzZiA9IHRoaXMuZ2V0U2NhbGVGYWN0b3IoKTtcblxuICAgIHRoaXMuZmxvb3JUaWxlLnNldFNpemUodywgaCk7XG5cbiAgICAvLyBSZXNlcnZlIGNsZWFuIHRvcCBtYXJnaW4gZm9yIEhVRCAmIGJvdHRvbSBtYXJnaW4gZm9yIEd1aWRlIEJhbm5lclxuICAgIGNvbnN0IGlzTmFycm93ID0gdyA8IDY4MDtcbiAgICBjb25zdCB0b3BQYWQgPSBpc05hcnJvdyA/IE1hdGgubWF4KDEyMiwgaCAqIDAuMTUpIDogTWF0aC5tYXgoNjYsIGggKiAwLjExKTtcbiAgICBjb25zdCBib3RQYWQgPSBNYXRoLm1heCg3NiwgaCAqIDAuMTMpO1xuICAgIGNvbnN0IHNpZGVQYWQgPSBNYXRoLm1heCgxOCwgdyAqIDAuMDQpO1xuICAgIHRoaXMucm9vbVJlY3QgPSB7XG4gICAgICB4OiBzaWRlUGFkLFxuICAgICAgeTogdG9wUGFkLFxuICAgICAgdzogTWF0aC5tYXgoMzAwLCB3IC0gc2lkZVBhZCAqIDIpLFxuICAgICAgaDogTWF0aC5tYXgoMjYwLCBoIC0gdG9wUGFkIC0gYm90UGFkKSxcbiAgICB9O1xuXG4gICAgY29uc3QgciA9IHRoaXMucm9vbVJlY3Q7XG4gICAgY29uc3Qgd2FsbEggPSBNYXRoLnJvdW5kKHIuaCAqIDAuMzQpO1xuXG4gICAgLy8gQXJjaGl0ZWN0dXJhbCBtb2Rlcm4gbXVzZXVtIHdhbGxzLCB3YWluc2NvdGluZywgYnJhc3MgcmFpbCAmIGJlbmNoXG4gICAgdGhpcy5hcmNoR2Z4LmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgb3V0ZXIgdmlnbmV0dGUgc2hhZG93XG4gICAgdGhpcy5hcmNoR2Z4LmZpbGxTdHlsZSgweDIxMWIxNSwgMC4zNSk7XG4gICAgdGhpcy5hcmNoR2Z4LmZpbGxSb3VuZGVkUmVjdChyLnggLSAxMCwgci55IC0gMTAsIHIudyArIDIwLCByLmggKyAyMCwgMTgpO1xuXG4gICAgLy8gV2FybSBnYWxsZXJ5IGJhY2sgd2FsbCAoY3JlYW0gcGxhc3RlcilcbiAgICB0aGlzLmFyY2hHZnguZmlsbFN0eWxlKDB4ZjVlZmU0LCAxKTtcbiAgICB0aGlzLmFyY2hHZnguZmlsbFJvdW5kZWRSZWN0KHIueCwgci55LCByLncsIHdhbGxILCB7IHRsOiAxNCwgdHI6IDE0LCBibDogMCwgYnI6IDAgfSk7XG5cbiAgICAvLyBTdWJ0bGUgdmVydGljYWwgYXJjaGl0ZWN0dXJhbCB3YWxsIHBhbmVsc1xuICAgIHRoaXMuYXJjaEdmeC5saW5lU3R5bGUoMSwgMHhlMmQ4YzcsIDAuOCk7XG4gICAgY29uc3QgcGFuZWxDb3VudCA9IDY7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwYW5lbENvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHB4ID0gci54ICsgKHIudyAvIHBhbmVsQ291bnQpICogaTtcbiAgICAgIHRoaXMuYXJjaEdmeC5saW5lQmV0d2VlbihweCwgci55ICsgOCwgcHgsIHIueSArIHdhbGxIIC0gMTIpO1xuICAgIH1cblxuICAgIC8vIFdhcm0gYnJhc3MgcGljdHVyZSByYWlsICYgd29vZGVuIGJhc2Vib2FyZFxuICAgIHRoaXMuYXJjaEdmeC5maWxsU3R5bGUoMHhkOWNkYjksIDEpO1xuICAgIHRoaXMuYXJjaEdmeC5maWxsUmVjdChyLngsIHIueSArIHdhbGxIIC0gMTIsIHIudywgMTIpO1xuICAgIHRoaXMuYXJjaEdmeC5maWxsU3R5bGUoMHhjNDkzM2IsIDAuOSk7XG4gICAgdGhpcy5hcmNoR2Z4LmZpbGxSZWN0KHIueCArIDEyLCByLnkgKyAxNCwgci53IC0gMjQsIDMpO1xuXG4gICAgLy8gRmxvb3IgY29udGFjdCBzaGFkb3cgdW5kZXIgYmFjayB3YWxsXG4gICAgdGhpcy5hcmNoR2Z4LmZpbGxTdHlsZSgweDFmMTkxMiwgMC4xMik7XG4gICAgdGhpcy5hcmNoR2Z4LmZpbGxSZWN0KHIueCwgci55ICsgd2FsbEgsIHIudywgMTQpO1xuXG4gICAgLy8gT3V0ZXIgYXJjaGl0ZWN0dXJhbCBib3JkZXIgYXJvdW5kIGdhbGxlcnkgZmxvb3JcbiAgICB0aGlzLmFyY2hHZngubGluZVN0eWxlKDMsIDB4Yjg5ZjdkLCAwLjg1KTtcbiAgICB0aGlzLmFyY2hHZnguc3Ryb2tlUm91bmRlZFJlY3Qoci54LCByLnksIHIudywgci5oLCAxNCk7XG5cbiAgICAvLyBTbGVlayBtb2Rlcm4gd29vZGVuIG11c2V1bSBiZW5jaCBuZWFyIGJvdHRvbSBjZW50ZXJcbiAgICBjb25zdCBiZW5jaFcgPSBNYXRoLnJvdW5kKDE1NiAqIHNmKTtcbiAgICBjb25zdCBiZW5jaEggPSBNYXRoLnJvdW5kKDMyICogc2YpO1xuICAgIGNvbnN0IGJlbmNoWCA9IHIueCArIHIudyAqIDAuNSAtIGJlbmNoVyAvIDI7XG4gICAgY29uc3QgYmVuY2hZID0gci55ICsgci5oICogMC44MTtcbiAgICB0aGlzLmFyY2hHZnguZmlsbFN0eWxlKDB4MWExNDBmLCAwLjE2KTtcbiAgICB0aGlzLmFyY2hHZnguZmlsbFJvdW5kZWRSZWN0KGJlbmNoWCArIDQsIGJlbmNoWSArIDYsIGJlbmNoVywgYmVuY2hILCA4KTtcbiAgICB0aGlzLmFyY2hHZnguZmlsbFN0eWxlKDB4N2M1OTNiLCAxKTtcbiAgICB0aGlzLmFyY2hHZnguZmlsbFJvdW5kZWRSZWN0KGJlbmNoWCwgYmVuY2hZLCBiZW5jaFcsIGJlbmNoSCwgNyk7XG4gICAgdGhpcy5hcmNoR2Z4LmxpbmVTdHlsZSgyLCAweDU5M2QyNiwgMSk7XG4gICAgdGhpcy5hcmNoR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KGJlbmNoWCwgYmVuY2hZLCBiZW5jaFcsIGJlbmNoSCwgNyk7XG4gICAgdGhpcy5hcmNoR2Z4LmxpbmVTdHlsZSgxLCAweDliNzU1MiwgMC42NSk7XG4gICAgdGhpcy5hcmNoR2Z4LmxpbmVCZXR3ZWVuKGJlbmNoWCArIDEwLCBiZW5jaFkgKyBiZW5jaEggKiAwLjM1LCBiZW5jaFggKyBiZW5jaFcgLSAxMCwgYmVuY2hZICsgYmVuY2hIICogMC4zNSk7XG4gICAgdGhpcy5hcmNoR2Z4LmxpbmVCZXR3ZWVuKGJlbmNoWCArIDEwLCBiZW5jaFkgKyBiZW5jaEggKiAwLjY1LCBiZW5jaFggKyBiZW5jaFcgLSAxMCwgYmVuY2hZICsgYmVuY2hIICogMC42NSk7XG5cbiAgICAvLyBTdWJ0bGUgYXJjaGl0ZWN0dXJhbCByb29tIHRpdGxlIGVuZ3JhdmVkIG9uIHRvcCB3YWxsXG4gICAgdGhpcy5yb29tQmFubmVyVGV4dFxuICAgICAgLnNldFRleHQodGhpcy5nYW1lU3RhdGUuY3VycmVudFJvb20udGl0bGUudG9VcHBlckNhc2UoKSlcbiAgICAgIC5zZXRGb250U2l6ZShgJHtNYXRoLnJvdW5kKDE0ICogc2YgKyA0KX1weGApXG4gICAgICAuc2V0UG9zaXRpb24oci54ICsgci53ICogMC41LCByLnkgKyAzMCAqIHNmKTtcblxuICAgIC8vIFBvc2l0aW9uIHBvdHRlZCBwbGFudHMgaW4gY29ybmVycyBvZiB0aGUgZ2FsbGVyeVxuICAgIGlmICh0aGlzLnBsYW50cy5sZW5ndGggPj0gMikge1xuICAgICAgdGhpcy5wbGFudHNbMF1cbiAgICAgICAgLnNldFBvc2l0aW9uKHIueCArIDQyICogc2YsIHIueSArIHdhbGxIICsgMjIgKiBzZilcbiAgICAgICAgLnNldFNjYWxlKDAuMzggKiBzZilcbiAgICAgICAgLnNldERlcHRoKDE4KTtcbiAgICAgIHRoaXMucGxhbnRzWzFdXG4gICAgICAgIC5zZXRQb3NpdGlvbihyLnggKyByLncgLSA0MiAqIHNmLCByLnkgKyB3YWxsSCArIDIyICogc2YpXG4gICAgICAgIC5zZXRTY2FsZSgwLjM4ICogc2YpXG4gICAgICAgIC5zZXREZXB0aCgxOCk7XG4gICAgfVxuXG4gICAgLy8gUG9zaXRpb24gc3RhdGlvbnMgJiB3YXJtIHRyYWNrLWxpZ2h0IHNwb3RsaWdodHNcbiAgICBmb3IgKGNvbnN0IHN0IG9mIHRoaXMuc3RhdGlvbnMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IHN4ID0gci54ICsgci53ICogc3QuY29uZmlnLm54O1xuICAgICAgY29uc3Qgc3kgPVxuICAgICAgICBzdC5jb25maWcuZGlzcGxheVR5cGUgPT09ICd3YWxsJ1xuICAgICAgICAgID8gci55ICsgd2FsbEggKiAwLjU4XG4gICAgICAgICAgOiByLnkgKyByLmggKiBNYXRoLm1heCgwLjUyLCBzdC5jb25maWcubnkpO1xuXG4gICAgICBzdC5jb250YWluZXIuc2V0UG9zaXRpb24oc3gsIHN5KTtcbiAgICAgIHN0LmhpdFpvbmUuc2V0UG9zaXRpb24oc3gsIHN5KS5zZXRTaXplKDEzMCAqIHNmLCAxMjQgKiBzZik7XG5cbiAgICAgIC8vIERyYXcgd2FybSBjZWlsaW5nIHNwb3RsaWdodCBjb25lXG4gICAgICBzdC5zcG90bGlnaHQuY2xlYXIoKTtcbiAgICAgIHN0LnNwb3RsaWdodC5maWxsU3R5bGUoMHhmZmY1ZDYsIDAuMTYpO1xuICAgICAgc3Quc3BvdGxpZ2h0LmJlZ2luUGF0aCgpO1xuICAgICAgc3Quc3BvdGxpZ2h0Lm1vdmVUbyhzeCAtIDE4ICogc2YsIHIueSArIDEwKTtcbiAgICAgIHN0LnNwb3RsaWdodC5saW5lVG8oc3ggKyAxOCAqIHNmLCByLnkgKyAxMCk7XG4gICAgICBzdC5zcG90bGlnaHQubGluZVRvKHN4ICsgNzggKiBzZiwgc3kgKyA2NCAqIHNmKTtcbiAgICAgIHN0LnNwb3RsaWdodC5saW5lVG8oc3ggLSA3OCAqIHNmLCBzeSArIDY0ICogc2YpO1xuICAgICAgc3Quc3BvdGxpZ2h0LmNsb3NlUGF0aCgpO1xuICAgICAgc3Quc3BvdGxpZ2h0LmZpbGxQYXRoKCk7XG5cbiAgICAgIHRoaXMucmVmcmVzaFN0YXRpb25WaXN1YWwoc3QuY29uZmlnLmlkKTtcbiAgICB9XG5cbiAgICAvLyBSZXBvc2l0aW9uIGN1cmF0b3IgaW5zaWRlIHJvb20gYm91bmRzXG4gICAgdGhpcy5jdXJhdG9yU3ByaXRlLnNldFNjYWxlKDAuMzggKiBzZik7XG4gICAgaWYgKHRoaXMuY3VyYXRvckNvbnRhaW5lci54IDwgci54ICsgNDAgfHwgdGhpcy5jdXJhdG9yQ29udGFpbmVyLnggPiByLnggKyByLncgLSA0MCkge1xuICAgICAgdGhpcy5jdXJhdG9yQ29udGFpbmVyLnggPSByLnggKyByLncgKiAwLjU7XG4gICAgICB0aGlzLmN1cmF0b3JUYXJnZXQueCA9IHRoaXMuY3VyYXRvckNvbnRhaW5lci54O1xuICAgIH1cbiAgICBpZiAodGhpcy5jdXJhdG9yQ29udGFpbmVyLnkgPCByLnkgKyB3YWxsSCArIDIwIHx8IHRoaXMuY3VyYXRvckNvbnRhaW5lci55ID4gci55ICsgci5oIC0gMzApIHtcbiAgICAgIHRoaXMuY3VyYXRvckNvbnRhaW5lci55ID0gci55ICsgci5oICogMC43MjtcbiAgICAgIHRoaXMuY3VyYXRvclRhcmdldC55ID0gdGhpcy5jdXJhdG9yQ29udGFpbmVyLnk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHZpc2l0b3IgcG9zaXRpb25zL3NjYWxlcyBvbiByZXNpemVcbiAgICBmb3IgKGNvbnN0IHZpcyBvZiB0aGlzLnZpc2l0b3JzLnZhbHVlcygpKSB7XG4gICAgICB2aXMuc3ByaXRlLnNldFNjYWxlKDAuMzYgKiBzZik7XG4gICAgICBjb25zdCBzdCA9IHRoaXMuc3RhdGlvbnMuZ2V0KHZpcy5zbG90SWQpO1xuICAgICAgaWYgKHN0KSB7XG4gICAgICAgIGNvbnN0IHRhcmdldE9mZnNldFggPSBzdC5jb25maWcubnggPCAwLjQgPyAzNiAqIHNmIDogc3QuY29uZmlnLm54ID4gMC42ID8gLTM2ICogc2YgOiAtNDQgKiBzZjtcbiAgICAgICAgY29uc3QgdGFyZ2V0T2Zmc2V0WSA9IHN0LmNvbmZpZy5kaXNwbGF5VHlwZSA9PT0gJ3BlZGVzdGFsJyA/IDg4ICogc2YgOiAxMTIgKiBzZjtcbiAgICAgICAgdmlzLnRhcmdldFggPSBzdC5jb250YWluZXIueCArIHRhcmdldE9mZnNldFg7XG4gICAgICAgIHZpcy50YXJnZXRZID0gTWF0aC5taW4oci55ICsgci5oIC0gNDIsIHN0LmNvbnRhaW5lci55ICsgdGFyZ2V0T2Zmc2V0WSk7XG4gICAgICAgIGlmICh2aXMuYXJyaXZlZCkge1xuICAgICAgICAgIHZpcy5jb250YWluZXIuc2V0UG9zaXRpb24odmlzLnRhcmdldFgsIHZpcy50YXJnZXRZKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdmlzLmhpdFpvbmUuc2V0UG9zaXRpb24odmlzLmNvbnRhaW5lci54LCB2aXMuY29udGFpbmVyLnkgLSA1MiAqIHNmKS5zZXRTaXplKDg2ICogc2YsIDEyNCAqIHNmKTtcbiAgICAgIHRoaXMuZHJhd1Zpc2l0b3JCdWJibGUodmlzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVtaXRTcGFya2xlcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIE1hdGgucmFuZG9tKCkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGQgPSA0NSArIE1hdGgucmFuZG9tKCkgKiA4NTtcbiAgICAgIHRoaXMuc3BhcmtsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCAtIDI1LFxuICAgICAgICBsaWZlOiAwLjcgKyBNYXRoLnJhbmRvbSgpICogMC40NSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDMgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgc3RlcFNpbXVsYXRpb24oZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdFNlYztcblxuICAgIC8vIFB1bHNlIGVtcHR5IHN0YXRpb24gcmluZ3MgZ2VudGx5XG4gICAgY29uc3QgcHVsc2VTY2FsZSA9IDEgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjIpICogMC4wODtcbiAgICBmb3IgKGNvbnN0IHN0IG9mIHRoaXMuc3RhdGlvbnMudmFsdWVzKCkpIHtcbiAgICAgIGlmIChzdC5wdWxzZVJpbmcudmlzaWJsZSkge1xuICAgICAgICBzdC5wdWxzZVJpbmcuc2V0U2NhbGUocHVsc2VTY2FsZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIGN1cmF0b3IgbW92ZW1lbnRcbiAgICBjb25zdCBkeCA9IHRoaXMuY3VyYXRvclRhcmdldC54IC0gdGhpcy5jdXJhdG9yQ29udGFpbmVyLng7XG4gICAgY29uc3QgZHkgPSB0aGlzLmN1cmF0b3JUYXJnZXQueSAtIHRoaXMuY3VyYXRvckNvbnRhaW5lci55O1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgaWYgKGRpc3QgPiAzKSB7XG4gICAgICBjb25zdCBzcGVlZCA9IDI2MDtcbiAgICAgIGNvbnN0IHN0ZXAgPSBNYXRoLm1pbihkaXN0LCBzcGVlZCAqIGR0U2VjKTtcbiAgICAgIHRoaXMuY3VyYXRvckNvbnRhaW5lci54ICs9IChkeCAvIGRpc3QpICogc3RlcDtcbiAgICAgIHRoaXMuY3VyYXRvckNvbnRhaW5lci55ICs9IChkeSAvIGRpc3QpICogc3RlcDtcbiAgICAgIHRoaXMuY3VyYXRvckJvYiArPSBkdFNlYyAqIDEyO1xuICAgICAgdGhpcy5jdXJhdG9yU3ByaXRlLnkgPSAyIC0gTWF0aC5hYnMoTWF0aC5zaW4odGhpcy5jdXJhdG9yQm9iKSkgKiA1O1xuICAgICAgdGhpcy5jdXJhdG9yU3ByaXRlLnNldEZsaXBYKGR4IDwgLTIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmN1cmF0b3JTcHJpdGUueSA9IDIgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjIpICogMS4yO1xuICAgIH1cbiAgICB0aGlzLmdhbWVTdGF0ZS5wbGF5ZXJQb3MueCA9IHRoaXMuY3VyYXRvckNvbnRhaW5lci54O1xuICAgIHRoaXMuZ2FtZVN0YXRlLnBsYXllclBvcy55ID0gdGhpcy5jdXJhdG9yQ29udGFpbmVyLnk7XG5cbiAgICAvLyBWaXNpdG9yIG1vdmVtZW50ICYgZ2VudGxlIGJvdW5jZSBvbiBzcGVlY2ggYnViYmxlc1xuICAgIGNvbnN0IHNmID0gdGhpcy5nZXRTY2FsZUZhY3RvcigpO1xuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMudmlzaXRvcnMudmFsdWVzKCkpIHtcbiAgICAgIGlmICghdmlzLmFycml2ZWQpIHtcbiAgICAgICAgY29uc3QgdmR4ID0gdmlzLnRhcmdldFggLSB2aXMuY29udGFpbmVyLng7XG4gICAgICAgIGNvbnN0IHZkeSA9IHZpcy50YXJnZXRZIC0gdmlzLmNvbnRhaW5lci55O1xuICAgICAgICBjb25zdCB2ZGlzdCA9IE1hdGguaHlwb3QodmR4LCB2ZHkpO1xuICAgICAgICBpZiAodmRpc3QgPD0gNCkge1xuICAgICAgICAgIHZpcy5jb250YWluZXIuc2V0UG9zaXRpb24odmlzLnRhcmdldFgsIHZpcy50YXJnZXRZKTtcbiAgICAgICAgICB2aXMuYXJyaXZlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5kcmF3VmlzaXRvckJ1YmJsZSh2aXMpO1xuICAgICAgICAgIHRoaXMuZ2FtZVN0YXRlLm1hcmtWaXNpdG9yQXJyaXZlZCh2aXMuc2xvdElkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjb25zdCB2U3RlcCA9IE1hdGgubWluKHZkaXN0LCAxOTUgKiBkdFNlYyk7XG4gICAgICAgICAgdmlzLmNvbnRhaW5lci54ICs9ICh2ZHggLyB2ZGlzdCkgKiB2U3RlcDtcbiAgICAgICAgICB2aXMuY29udGFpbmVyLnkgKz0gKHZkeSAvIHZkaXN0KSAqIHZTdGVwO1xuICAgICAgICAgIHZpcy5ib2JQaGFzZSArPSBkdFNlYyAqIDExO1xuICAgICAgICAgIHZpcy5zcHJpdGUueSA9IDIgLSBNYXRoLmFicyhNYXRoLnNpbih2aXMuYm9iUGhhc2UpKSAqIDQuNTtcbiAgICAgICAgICB2aXMuc3ByaXRlLnNldEZsaXBYKHZkeCA8IC0yKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMy41ICsgdmlzLmJvYlBoYXNlKSAqIDMuMiAqIHNmO1xuICAgICAgICB2aXMuYnViYmxlQmcueSA9IHZpcy5hbnN3ZXJlZCA/IDAgOiBib2I7XG4gICAgICAgIHZpcy5idWJibGVUZXh0LnkgPSAtMTEyICogc2YgKyAodmlzLmFuc3dlcmVkID8gMCA6IGJvYik7XG4gICAgICAgIHZpcy5zcHJpdGUueSA9IDI7XG4gICAgICB9XG4gICAgICB2aXMuaGl0Wm9uZS5zZXRQb3NpdGlvbih2aXMuY29udGFpbmVyLngsIHZpcy5jb250YWluZXIueSAtIDUyICogc2YpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBjZWxlYnJhdGlvbiBzcGFya2xlc1xuICAgIHRoaXMuc3BhcmtsZUdmeC5jbGVhcigpO1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5zcGFya2xlc1tpXTtcbiAgICAgIHAubGlmZSAtPSBkdFNlYztcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnNwYXJrbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIGR0U2VjO1xuICAgICAgcC55ICs9IHAudnkgKiBkdFNlYztcbiAgICAgIHAudnkgKz0gOTAgKiBkdFNlYztcbiAgICAgIGNvbnN0IGFscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAocC5saWZlLCAwLCAxKTtcbiAgICAgIHRoaXMuc3BhcmtsZUdmeC5maWxsU3R5bGUocC5jb2xvciwgYWxwaGEpO1xuICAgICAgdGhpcy5zcGFya2xlR2Z4LmZpbGxDaXJjbGUocC54LCBwLnksIHAuc2l6ZSAqIGFscGhhKTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0U2VjID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0U2VjKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHtcbiAgQWVzdGhldGljTGVuc0RlZixcbiAgQWVzdGhldGljTGVuc0lkLFxuICBBcnR3b3JrRGVmLFxuICBDb25jZXB0UG9wdXBJZCxcbiAgUm9vbUNvbmZpZyxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQUVTVEhFVElDX0xFTlNFUzogUmVjb3JkPEFlc3RoZXRpY0xlbnNJZCwgQWVzdGhldGljTGVuc0RlZj4gPSB7XG4gIGZvcm06IHtcbiAgICBpZDogJ2Zvcm0nLFxuICAgIG5hbWU6ICdGb3JtJyxcbiAgICBmb3JtYWxUZXJtOiAnRm9ybWFsaXNtJyxcbiAgICBzaG9ydERlZjogJ0ZvY3VzZXMgb24gd2hhdCB5b3UgY2FuIHNlZTogbGluZXMsIHNoYXBlcywgY29sb3JzLCBzeW1tZXRyeSwgYW5kIGJhbGFuY2UuJyxcbiAgICBwbGFpbkV4YW1wbGU6ICdOb3RpY2luZyBob3cgYSBib2xkIGJsdWUgc3F1YXJlIGNhbG1zIHlvdXIgZXllcyB0aHJvdWdoIHB1cmUgY29sb3IgYW5kIGNsZWFuIGVkZ2VzLicsXG4gICAgZ3VpZGluZ1F1ZXN0aW9uOiAnSG93IGRvIHRoZSBzaGFwZXMsIGNvbG9ycywgYW5kIHBhdHRlcm5zIHdvcmsgdG9nZXRoZXI/JyxcbiAgICBjb2xvckhleDogJyMyYjY3OWInLFxuICAgIGNvbG9ySW50OiAweDJiNjc5YixcbiAgfSxcbiAgZXhwcmVzc2lvbjoge1xuICAgIGlkOiAnZXhwcmVzc2lvbicsXG4gICAgbmFtZTogJ0Vtb3Rpb25hbCBFeHByZXNzaW9uJyxcbiAgICBmb3JtYWxUZXJtOiAnRXhwcmVzc2lvbmlzbScsXG4gICAgc2hvcnREZWY6ICdGb2N1c2VzIG9uIGZlZWxpbmdzLCBtb29kLCBlbmVyZ3ksIGFuZCB0aGUgYXJ0aXN0IHNoYXJpbmcgYW4gaW5uZXIgZXhwZXJpZW5jZS4nLFxuICAgIHBsYWluRXhhbXBsZTogJ0ZlZWxpbmcgam95LCBhd2UsIG9yIG5vc3RhbGdpYSBmcm9tIHZpYnJhbnQgYnJ1c2hzdHJva2VzIG9yIGxpdmVseSBjb21tdW5pdHkgaW1hZ2VyeS4nLFxuICAgIGd1aWRpbmdRdWVzdGlvbjogJ1doYXQgZmVlbGluZyBvciBwZXJzb25hbCB2b2ljZSBkb2VzIHRoaXMgYXJ0d29yayBzcGFyayBpbiB5b3U/JyxcbiAgICBjb2xvckhleDogJyNjNDRhM2YnLFxuICAgIGNvbG9ySW50OiAweGM0NGEzZixcbiAgfSxcbiAgY29udGV4dDoge1xuICAgIGlkOiAnY29udGV4dCcsXG4gICAgbmFtZTogJ0N1bHR1cmFsIENvbnRleHQnLFxuICAgIGZvcm1hbFRlcm06ICdJbnN0aXR1dGlvbmFsICYgQ3VsdHVyYWwgVGhlb3J5JyxcbiAgICBzaG9ydERlZjogJ0ZvY3VzZXMgb24gaGlzdG9yeSwgY29tbXVuaXR5LCB0cmFkaXRpb25zLCBhbmQgd2hlcmUgb3Igd2h5IHRoZSB3b3JrIGlzIGRpc3BsYXllZC4nLFxuICAgIHBsYWluRXhhbXBsZTogJ1VuZGVyc3RhbmRpbmcgYSBjZXJlbW9uaWFsIG1hc2sgb3Igc3RyZWV0IG11cmFsIHRocm91Z2ggdGhlIHBlb3BsZSBhbmQgc3RvcmllcyBiZWhpbmQgaXQuJyxcbiAgICBndWlkaW5nUXVlc3Rpb246ICdXaGF0IGNvbW11bml0eSwgdHJhZGl0aW9uLCBvciBjb252ZXJzYXRpb24gZ2l2ZXMgdGhpcyB3b3JrIG1lYW5pbmc/JyxcbiAgICBjb2xvckhleDogJyM2ZTRjOGYnLFxuICAgIGNvbG9ySW50OiAweDZlNGM4ZixcbiAgfSxcbiAgY3JhZnQ6IHtcbiAgICBpZDogJ2NyYWZ0JyxcbiAgICBuYW1lOiAnQ3JhZnQgJiBGdW5jdGlvbicsXG4gICAgZm9ybWFsVGVybTogJ0Z1bmN0aW9uYWwgRGVzaWduJyxcbiAgICBzaG9ydERlZjogJ0ZvY3VzZXMgb24gc2tpbGxlZCBoYW5kcywgbWF0ZXJpYWxzLCB0ZWNobmlxdWUsIGFuZCBiZWF1dHkgaW4gZXZlcnlkYXkgdXNlZnVsbmVzcy4nLFxuICAgIHBsYWluRXhhbXBsZTogJ0FkbWlyaW5nIGhvdyBhIHBvdHRlciBiYWxhbmNlcyBjbGF5IHRoaWNrbmVzcyBhbmQgZ2xhemUgc28gYSBib3dsIGZlZWxzIGdyZWF0IHRvIGhvbGQuJyxcbiAgICBndWlkaW5nUXVlc3Rpb246ICdXaGF0IHNraWxsLCBtYXRlcmlhbCBtYXN0ZXJ5LCBvciB1c2VmdWwgcHVycG9zZSBtYWtlcyB0aGlzIHdvcmsgc2hpbmU/JyxcbiAgICBjb2xvckhleDogJyMyYjdhNTcnLFxuICAgIGNvbG9ySW50OiAweDJiN2E1NyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBMRU5TX09SREVSOiBBZXN0aGV0aWNMZW5zSWRbXSA9IFsnZm9ybScsICdleHByZXNzaW9uJywgJ2NvbnRleHQnLCAnY3JhZnQnXTtcblxuZXhwb3J0IGNvbnN0IEFSVFdPUktTOiBBcnR3b3JrRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ21vbm9jaHJvbWUnLFxuICAgIHRpdGxlOiAnQmx1ZSBIb3Jpem9uIFN0dWR5JyxcbiAgICBhcnRpc3RMaW5lOiAnTWluaW1hbGlzdCBTdHVkaW8sIDE5NjQnLFxuICAgIG1lZGl1bTogJ0FjcnlsaWMgb24gbGluZW4gY2FudmFzJyxcbiAgICBkaXNwbGF5VHlwZTogJ3dhbGwnLFxuICAgIHRleHR1cmVLZXk6ICdhcnRfbW9ub2Nocm9tZScsXG4gICAgdGh1bWJQYXRoOiAnYXNzZXRzL2FydHdvcmtzL3RodW1icy9hcnRfbW9ub2Nocm9tZS5wbmcnLFxuICAgIHNob3J0RGVzYzogJ0EgbHVtaW5vdXMgdWx0cmFtYXJpbmUgc3F1YXJlIGZsb2F0aW5nIGluc2lkZSBhIGNhbG0gcGFsZSBmcmFtZS4gU2ltcGxlIGF0IGEgZ2xhbmNlLCBkZWVwbHkgaHlwbm90aWMgdXAgY2xvc2UuJyxcbiAgICBzdHJvbmdMZW5zZXM6IFsnZm9ybScsICdleHByZXNzaW9uJ10sXG4gICAgcGxhcXVlT3B0aW9uczogW1xuICAgICAgJ05vdGljZSBob3cgcHVyZSBjb2xvciBhbmQgY3Jpc3AgZ2VvbWV0cnkgcXVpZXQgdGhlIHJvb20uJyxcbiAgICAgICdTdGFuZCBjbG9zZSBmb3IgZml2ZSBzZWNvbmRzOiBkb2VzIHRoZSBibHVlIGZlZWwgcGVhY2VmdWwgb3IgYm9sZD8nLFxuICAgICAgJ1NvbWV0aW1lcyByZW1vdmluZyBleHRyYSBkZXRhaWxzIGxldHMgYSBzaW5nbGUgY29sb3Igc3BlYWsuJyxcbiAgICBdLFxuICAgIGNyaXRpcXVlOiB7XG4gICAgICB2aXNpdG9yS2luZDogJ3NrZXB0aWMnLFxuICAgICAgdmlzaXRvck5hbWU6ICdBcnRodXInLFxuICAgICAgdmlzaXRvclJvbGU6ICdQbGF5ZnVsIFNrZXB0aWMnLFxuICAgICAgcXVvdGU6ICdIb2xkIG9uXHUyMDE0YW55b25lIHdpdGggdGFwZSBhbmQgYmx1ZSBwYWludCBjb3VsZCBtYWtlIGEgc3F1YXJlISBXaHkgZG9lcyB0aGlzIGJlbG9uZyBpbiBhIG11c2V1bT8nLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdtb25vX2Zvcm0nLFxuICAgICAgICAgIGxlbnNJZDogJ2Zvcm0nLFxuICAgICAgICAgIGxhYmVsOiAnRGVmZW5kIHdpdGggRm9ybScsXG4gICAgICAgICAgdGV4dDogJ0xvb2sgY2xvc2VseSBhdCB0aGUgcHJvcG9ydGlvbnMgYW5kIGdsb3cgb2YgdGhhdCBibHVlLiBGb3JtYWxpc20gc2F5cyBwdXJlIGNvbG9yLCBlZGdlLCBhbmQgYmFsYW5jZSBjYW4gbW92ZSB1cyB3aXRob3V0IG5lZWRpbmcgYSBwaWN0dXJlIG9mIGEgdGhpbmcuJyxcbiAgICAgICAgICB2aXNpdG9yUmVwbHk6ICdIdWhcdTIwMjYgd2hlbiBJIHN0ZXAgYmFjaywgdGhlIHNxdWFyZSByZWFsbHkgZG9lcyBzZWVtIHRvIGZsb2F0ISBJIG5ldmVyIG5vdGljZWQgdGhlIGxpZ2h0IGJvcmRlciBiZWZvcmUuJyxcbiAgICAgICAgICBpbnNpZ2h0OiAnRm9ybWFsaXNtIHZhbHVlcyB2aXN1YWwgZWxlbWVudHNcdTIwMTRsaWtlIGNvbG9yLCBzaGFwZSwgYW5kIHByb3BvcnRpb25cdTIwMTRmb3IgdGhlaXIgb3duIHNha2UuJyxcbiAgICAgICAgICByZXB1dGF0aW9uQmFzZTogMTIwLFxuICAgICAgICAgIHNwYXJrQmFzZTogMzAsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ21vbm9fZXhwcicsXG4gICAgICAgICAgbGVuc0lkOiAnZXhwcmVzc2lvbicsXG4gICAgICAgICAgbGFiZWw6ICdEZWZlbmQgd2l0aCBFbW90aW9uYWwgRXhwcmVzc2lvbicsXG4gICAgICAgICAgdGV4dDogJ0FydCBkb2VzIG5vdCBuZWVkIGxvdHMgb2YgZGV0YWlscyB0byBjcmVhdGUgYSBtb29kLiBUaGUgYXJ0aXN0IGRpc3RpbGxlZCB0aGUgcXVpZXQgYXdlIG9mIGEgdHdpbGlnaHQgc2t5IGludG8gb25lIGludGVuc2UgZW1vdGlvbmFsIGNvbG9yLicsXG4gICAgICAgICAgdmlzaXRvclJlcGx5OiAnRmFpciBwb2ludCEgSXQgYWN0dWFsbHkgZmVlbHMgc3VycHJpc2luZ2x5IHBlYWNlZnVsXHUyMDE0bGlrZSBzdGFyaW5nIGF0IGRlZXAgd2F0ZXIuJyxcbiAgICAgICAgICBpbnNpZ2h0OiAnRXhwcmVzc2lvbmlzbSBhc2tzIHdoZXRoZXIgYW4gYXJ0d29yayBjb21tdW5pY2F0ZXMgYSBnZW51aW5lIG1vb2Qgb3IgZmVlbGluZy4nLFxuICAgICAgICAgIHJlcHV0YXRpb25CYXNlOiAxMTAsXG4gICAgICAgICAgc3BhcmtCYXNlOiAyNSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnbW9ub193ZWFrJyxcbiAgICAgICAgICBsZW5zSWQ6ICd3ZWFrJyxcbiAgICAgICAgICBsYWJlbDogJ0JydXNoIG9mZiB0aGUgcXVlc3Rpb24nLFxuICAgICAgICAgIHRleHQ6ICdXZWxsLCBpdCBpcyBpbiBhIGZhbmN5IGZyYW1lIGFuZCBmYW1vdXMgY29sbGVjdG9ycyBsaWtlIGl0LCBzbyBpdCBtdXN0IGJlIGFydC4nLFxuICAgICAgICAgIHZpc2l0b3JSZXBseTogJ0htbSwgYSBmYW5jeSBmcmFtZSBhbG9uZSBkb2VzIG5vdCBjb252aW5jZSBtZSEgSSB3YW50IHRvIGtub3cgd2hhdCBtYWtlcyBpdCBtZWFuaW5nZnVsLicsXG4gICAgICAgICAgaW5zaWdodDogJ0dvb2QgY3VyYXRvcnMgZXhwbGFpbiAqd2h5KiBhIHBpZWNlIG1hdHRlcnMgcmF0aGVyIHRoYW4gcmVseWluZyBvbiBwcmljZSBvciBzdGF0dXMgYWxvbmUuJyxcbiAgICAgICAgICByZXB1dGF0aW9uQmFzZTogNDAsXG4gICAgICAgICAgc3BhcmtCYXNlOiAxMCxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYm93bCcsXG4gICAgdGl0bGU6ICdRdWlldCBWZXNzZWwnLFxuICAgIGFydGlzdExpbmU6ICdLaWxuIENvbGxlY3RpdmUsIDIwMjInLFxuICAgIG1lZGl1bTogJ0hhbmQtdGhyb3duIHN0b25ld2FyZSAmIGNlbGFkb24gZ2xhemUnLFxuICAgIGRpc3BsYXlUeXBlOiAncGVkZXN0YWwnLFxuICAgIHRleHR1cmVLZXk6ICdhcnRfYm93bCcsXG4gICAgdGh1bWJQYXRoOiAnYXNzZXRzL2FydHdvcmtzL3RodW1icy9hcnRfYm93bC5wbmcnLFxuICAgIHNob3J0RGVzYzogJ0Egc29mdGx5IGN1cnZlZCBjZXJhbWljIGJvd2wgd2l0aCBhIHRyYW5zbHVjZW50IGdyZWVuIGdsYXplIGFuZCB3YXJtIHVuZ2xhemVkIGNsYXkgcmltLicsXG4gICAgc3Ryb25nTGVuc2VzOiBbJ2NyYWZ0JywgJ2Zvcm0nXSxcbiAgICBwbGFxdWVPcHRpb25zOiBbXG4gICAgICAnU2hhcGVkIGJ5IGhhbmQgb24gYSBzcGlubmluZyB3aGVlbCBzbyBpdHMgd2VpZ2h0IHJlc3RzIGxpZ2h0bHkgaW4geW91ciBwYWxtcy4nLFxuICAgICAgJ0V2ZXJ5ZGF5IG9iamVjdHMgY2FuIGNhcnJ5IGNlbnR1cmllcyBvZiBraWxuIG1hc3RlcnkgYW5kIHF1aWV0IGdyYWNlLicsXG4gICAgICAnTG9vayBhdCB0aGUgc3dpcmxpbmcgZ2xhemUgcG9vbCBpbnNpZGVcdTIwMTRlYWNoIGZpcmluZyBpcyBvbmUgb2YgYSBraW5kLicsXG4gICAgXSxcbiAgICBjcml0aXF1ZToge1xuICAgICAgdmlzaXRvcktpbmQ6ICdza2VwdGljJyxcbiAgICAgIHZpc2l0b3JOYW1lOiAnQXJ0aHVyJyxcbiAgICAgIHZpc2l0b3JSb2xlOiAnUGxheWZ1bCBTa2VwdGljJyxcbiAgICAgIHF1b3RlOiAnSXNuXHUyMDE5dCBhIGNlcmFtaWMgYm93bCBqdXN0IGZvciBzb3VwPyBXaHkgcHV0IGEga2l0Y2hlbiBkaXNoIG9uIGEgbWFyYmxlIHBlZGVzdGFsPycsXG4gICAgICBjaG9pY2VzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2Jvd2xfY3JhZnQnLFxuICAgICAgICAgIGxlbnNJZDogJ2NyYWZ0JyxcbiAgICAgICAgICBsYWJlbDogJ0RlZmVuZCB3aXRoIENyYWZ0ICYgRnVuY3Rpb24nLFxuICAgICAgICAgIHRleHQ6ICdGdW5jdGlvbmFsIERlc2lnbiBjZWxlYnJhdGVzIGV2ZXJ5ZGF5IHVzZWZ1bG5lc3MgZWxldmF0ZWQgYnkgbWFzdGVyeSEgQmFsYW5jaW5nIGNsYXkgdGhpY2tuZXNzLCBoZWF0LCBhbmQgZ2xhemUgdGFrZXMgeWVhcnMgb2Ygc2tpbGwuJyxcbiAgICAgICAgICB2aXNpdG9yUmVwbHk6ICdZb3Uga25vdywgSSB3b3VsZCBhY3R1YWxseSBmZWVsIGhhcHBpZXIgZWF0aW5nIHNvdXAgZnJvbSBzb21ldGhpbmcgY3JhZnRlZCB3aXRoIHRoYXQgbXVjaCBjYXJlIScsXG4gICAgICAgICAgaW5zaWdodDogJ0Z1bmN0aW9uYWwgRGVzaWduIGJyaWRnZXMgYXJ0IGFuZCBkYWlseSBsaWZlXHUyMDE0dXNlZnVsbmVzcyBkb2VzIG5vdCBkaXNxdWFsaWZ5IHNvbWV0aGluZyBmcm9tIGJlaW5nIGFydC4nLFxuICAgICAgICAgIHJlcHV0YXRpb25CYXNlOiAxMjAsXG4gICAgICAgICAgc3BhcmtCYXNlOiAzMCxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnYm93bF9mb3JtJyxcbiAgICAgICAgICBsZW5zSWQ6ICdmb3JtJyxcbiAgICAgICAgICBsYWJlbDogJ0RlZmVuZCB3aXRoIEZvcm0nLFxuICAgICAgICAgIHRleHQ6ICdFdmVuIHdpdGhvdXQgaG9sZGluZyBzb3VwLCBsb29rIGF0IGl0cyBnZW50bGUgY3VydmUsIGdsb3NzeSBjZWxhZG9uIHN3aXJsLCBhbmQgY29udHJhc3Qgd2l0aCB0aGUgcmF3IGNsYXkgcmltXHUyMDE0aXQgaXMgYSBzY3VscHR1cmUgaW4gYmFsYW5jZS4nLFxuICAgICAgICAgIHZpc2l0b3JSZXBseTogJ09oLCBJIHNlZSB0aGUgc3dpcmxpbmcgZ3JlZW4gcGF0dGVybiBpbnNpZGUgbm93LiBJdCByZWFsbHkgaXMgc2N1bHB0dXJhbCEnLFxuICAgICAgICAgIGluc2lnaHQ6ICdWaWV3aW5nIGEgdXNlZnVsIG9iamVjdCB0aHJvdWdoIEZvcm0gaGlnaGxpZ2h0cyBpdHMgc2hhcGUsIHRleHR1cmUsIGFuZCB2aXN1YWwgaGFybW9ueS4nLFxuICAgICAgICAgIHJlcHV0YXRpb25CYXNlOiAxMTAsXG4gICAgICAgICAgc3BhcmtCYXNlOiAyNSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnYm93bF93ZWFrJyxcbiAgICAgICAgICBsZW5zSWQ6ICd3ZWFrJyxcbiAgICAgICAgICBsYWJlbDogJ1NheSBpdCBpcyB0b28gZnJhZ2lsZSB0byB1c2UnLFxuICAgICAgICAgIHRleHQ6ICdJdCBpcyBhcnQgYmVjYXVzZSBub2JvZHkgaXMgYWxsb3dlZCB0byB0b3VjaCBvciB1c2UgaXQgYW55bW9yZS4nLFxuICAgICAgICAgIHZpc2l0b3JSZXBseTogJ1RoYXQgc291bmRzIGEgYml0IHNhZCBmb3IgYSBib3dsISBTdXJlbHkgaXRzIGJlYXV0eSBjb21lcyBmcm9tIG1vcmUgdGhhbiBhIFwiRG8gTm90IFRvdWNoXCIgc2lnbi4nLFxuICAgICAgICAgIGluc2lnaHQ6ICdNdXNldW1zIHByb3RlY3QgZnJhZ2lsZSBvYmplY3RzLCBidXQgdGhlIGFydGlzdHJ5IGNvbWVzIGZyb20gaG93IHRoZXkgd2VyZSBkZXNpZ25lZCBhbmQgbWFkZS4nLFxuICAgICAgICAgIHJlcHV0YXRpb25CYXNlOiA0MCxcbiAgICAgICAgICBzcGFya0Jhc2U6IDEwLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdtdXJhbCcsXG4gICAgdGl0bGU6ICdOZWlnaGJvcmhvb2QgUHVsc2UnLFxuICAgIGFydGlzdExpbmU6ICdFYXN0c2lkZSBZb3V0aCBNdXJhbGlzdHMsIDIwMjMnLFxuICAgIG1lZGl1bTogJ0FjcnlsaWMgJiBzcHJheSBwaWdtZW50IG9uIHBhbmVsJyxcbiAgICBkaXNwbGF5VHlwZTogJ3dhbGwnLFxuICAgIHRleHR1cmVLZXk6ICdhcnRfbXVyYWwnLFxuICAgIHRodW1iUGF0aDogJ2Fzc2V0cy9hcnR3b3Jrcy90aHVtYnMvYXJ0X211cmFsLnBuZycsXG4gICAgc2hvcnREZXNjOiAnQm9sZCByaXNpbmcgc3VuYmVhbXMsIHJlYWNoaW5nIGhhbmRzLCBhbmQgbmVpZ2hib3Job29kIHJvb2Z0b3BzIGJ1cnN0aW5nIHdpdGggY29yYWwsIHRlYWwsIGFuZCBnb2xkLicsXG4gICAgc3Ryb25nTGVuc2VzOiBbJ2NvbnRleHQnLCAnZXhwcmVzc2lvbiddLFxuICAgIHBsYXF1ZU9wdGlvbnM6IFtcbiAgICAgICdQYWludGVkIGNvbGxhYm9yYXRpdmVseSBieSBuZWlnaGJvcnMgdG8gY2VsZWJyYXRlIGJlbG9uZ2luZyBhbmQgc2hhcmVkIGhvcGUuJyxcbiAgICAgICdXYXJtIGNvcmFsIGFuZCBzdW5saXQgZ29sZCB0dXJuIGEgY2l0eSB3YWxsIGludG8gYSBnYXRoZXJpbmcgcGxhY2UuJyxcbiAgICAgICdTdHJlZXQgbXVyYWxzIGJyaW5nIHB1YmxpYyB2b2ljZXMgZGlyZWN0bHkgaW50byB0aGUgc3Rvcnkgb2YgYXJ0LicsXG4gICAgXSxcbiAgICBjcml0aXF1ZToge1xuICAgICAgdmlzaXRvcktpbmQ6ICdzdHVkZW50JyxcbiAgICAgIHZpc2l0b3JOYW1lOiAnTWF5YScsXG4gICAgICB2aXNpdG9yUm9sZTogJ0N1cmlvdXMgU3R1ZGVudCcsXG4gICAgICBxdW90ZTogJ1dhaXRcdTIwMTR0aGlzIGxvb2tzIGxpa2UgdGhlIG11cmFscyBieSBteSBidXMgc3RvcCEgQ2FuIG5laWdoYm9yaG9vZCBzdHJlZXQgYXJ0IHJlYWxseSBiZWxvbmcgaW4gYSBtdXNldW0/JyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnbXVyYWxfY29udGV4dCcsXG4gICAgICAgICAgbGVuc0lkOiAnY29udGV4dCcsXG4gICAgICAgICAgbGFiZWw6ICdEZWZlbmQgd2l0aCBDdWx0dXJhbCBDb250ZXh0JyxcbiAgICAgICAgICB0ZXh0OiAnQWJzb2x1dGVseSEgQ3VsdHVyYWwgQ29udGV4dCBzaG93cyB0aGF0IGFydCBncm93cyBmcm9tIHJlYWwgY29tbXVuaXRpZXMuIERpc3BsYXlpbmcgaXQgaGVyZSBob25vcnMgdGhlIG5laWdoYm9yaG9vZCB2b2ljZXMgd2hvIGNyZWF0ZWQgaXQuJyxcbiAgICAgICAgICB2aXNpdG9yUmVwbHk6ICdUaGF0IGlzIGF3ZXNvbWUhIEl0IG1ha2VzIG1lIGZlZWwgbGlrZSBteSBvd24gbmVpZ2hib3Job29kXHUyMDE5cyBzdG9yaWVzIG1hdHRlciBpbiBhIG11c2V1bS4nLFxuICAgICAgICAgIGluc2lnaHQ6ICdJbnN0aXR1dGlvbmFsICYgQ3VsdHVyYWwgVGhlb3J5IGV4cGxvcmVzIGhvdyBjb21tdW5pdGllcyBhbmQgbXVzZXVtcyBkZWNpZGUgd2hvc2Ugc3RvcmllcyBnZXQgc2hhcmVkLicsXG4gICAgICAgICAgcmVwdXRhdGlvbkJhc2U6IDEyMCxcbiAgICAgICAgICBzcGFya0Jhc2U6IDMwLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdtdXJhbF9leHByJyxcbiAgICAgICAgICBsZW5zSWQ6ICdleHByZXNzaW9uJyxcbiAgICAgICAgICBsYWJlbDogJ0RlZmVuZCB3aXRoIEVtb3Rpb25hbCBFeHByZXNzaW9uJyxcbiAgICAgICAgICB0ZXh0OiAnTG9vayBhdCB0aG9zZSByZWFjaGluZyBoYW5kcyBhbmQgYnJpZ2h0IHN1bnJpc2UgY29sb3JzXHUyMDE0eW91IGNhbiBwcmFjdGljYWxseSBmZWVsIHRoZSBwcmlkZSwgd2FybXRoLCBhbmQgZW5lcmd5IG9mIHRoZSBhcnRpc3RzLicsXG4gICAgICAgICAgdmlzaXRvclJlcGx5OiAnWWVzISBJdCBpbnN0YW50bHkgcHV0cyBtZSBpbiBhIGdvb2QgbW9vZFx1MjAxNEkgd2FudCB0byBza2V0Y2ggdGhvc2UgY29sb3JzIGluIG15IG5vdGVib29rIScsXG4gICAgICAgICAgaW5zaWdodDogJ0V4cHJlc3Npb25pc20gaGlnaGxpZ2h0cyBob3cgY29sb3JzIGFuZCBzeW1ib2xzIHRyYW5zbWl0IGpveSwgaG9wZSwgYW5kIGh1bWFuIGNvbm5lY3Rpb24uJyxcbiAgICAgICAgICByZXB1dGF0aW9uQmFzZTogMTEwLFxuICAgICAgICAgIHNwYXJrQmFzZTogMjUsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ211cmFsX3dlYWsnLFxuICAgICAgICAgIGxlbnNJZDogJ3dlYWsnLFxuICAgICAgICAgIGxhYmVsOiAnU2F5IHN0cmVldCBhcnQgb25seSBjb3VudHMgaW5kb29ycycsXG4gICAgICAgICAgdGV4dDogJ0l0IG9ubHkgYmVjYW1lIHJlYWwgYXJ0IG9uY2Ugd2UgcHV0IGEgd29vZGVuIGZyYW1lIGFyb3VuZCBpdCBhbmQgaHVuZyBpdCBoZXJlLicsXG4gICAgICAgICAgdmlzaXRvclJlcGx5OiAnV2FpdCwgc28gdGhlIG11cmFsIG91dHNpZGUgbXkgc2Nob29sIGlzblx1MjAxOXQgYXJ0PyBUaGF0IGRvZXNuXHUyMDE5dCBzZWVtIHJpZ2h0IScsXG4gICAgICAgICAgaW5zaWdodDogJ0EgbXVzZXVtIGZyYW1lIHNwb3RsaWdodHMgYW4gYXJ0d29yaywgYnV0IGdyZWF0IHN0cmVldCBhcnQgYWxyZWFkeSBob2xkcyBtZWFuaW5nIGluIGl0cyBuZWlnaGJvcmhvb2QuJyxcbiAgICAgICAgICByZXB1dGF0aW9uQmFzZTogNDAsXG4gICAgICAgICAgc3BhcmtCYXNlOiAxMCxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZnJlc2NvJyxcbiAgICB0aXRsZTogJ1N1bmxpdCBDb3VydHlhcmQnLFxuICAgIGFydGlzdExpbmU6ICdSZW5haXNzYW5jZSBQbGFzdGVyIFdvcmtzaG9wLCBjLiAxNDkwJyxcbiAgICBtZWRpdW06ICdNaW5lcmFsIHBpZ21lbnQgb24gd2V0IGxpbWUgcGxhc3RlcicsXG4gICAgZGlzcGxheVR5cGU6ICd3YWxsJyxcbiAgICB0ZXh0dXJlS2V5OiAnYXJ0X2ZyZXNjbycsXG4gICAgdGh1bWJQYXRoOiAnYXNzZXRzL2FydHdvcmtzL3RodW1icy9hcnRfZnJlc2NvLnBuZycsXG4gICAgc2hvcnREZXNjOiAnQXJjaGVkIHN0b25lIHdhbGt3YXlzIGFuZCB0YWxsIGN5cHJlc3MgdHJlZXMgcGFpbnRlZCBpbiBjcmlzcCBnZW9tZXRyaWMgcGVyc3BlY3RpdmUgdXNpbmcgd2FybSBlYXJ0aCBwaWdtZW50cy4nLFxuICAgIHN0cm9uZ0xlbnNlczogWydmb3JtJywgJ2NyYWZ0J10sXG4gICAgcGxhcXVlT3B0aW9uczogW1xuICAgICAgJ05vdGljZSBob3cgZXZlcnkgYXJjaHdheSBwdWxscyB5b3VyIGdhemUgc21vb3RobHkgdG93YXJkIHRoZSBzdW5saXQgY2VudGVyLicsXG4gICAgICAnQXJ0aXN0cyBoYWQgdG8gcGFpbnQgZmFzdFx1MjAxNG1pbmVyYWwgcGlnbWVudHMgYm9uZCBwZXJtYW5lbnRseSBpbnRvIHdldCBwbGFzdGVyLicsXG4gICAgICAnQ2xhc3NpY2FsIGdlb21ldHJ5IHR1cm5zIGEgZmxhdCB3YWxsIGludG8gYSB3aW5kb3cgb250byBhIHF1aWV0IGNvdXJ0eWFyZC4nLFxuICAgIF0sXG4gICAgY3JpdGlxdWU6IHtcbiAgICAgIHZpc2l0b3JLaW5kOiAnbG92ZXInLFxuICAgICAgdmlzaXRvck5hbWU6ICdFbGVuYScsXG4gICAgICB2aXNpdG9yUm9sZTogJ0FydCBFbnRodXNpYXN0JyxcbiAgICAgIHF1b3RlOiAnSSBsb3ZlIGhvdyBwZWFjZWZ1bCB0aGlzIGZyZXNjbyBmZWVscywgeWV0IGl0IGxvb2tzIHNvIG1hdGhlbWF0aWNhbCEgV2hhdCBtYWtlcyBvbGQgcGxhc3RlciBwYWludGluZ3Mgc28gYWRtaXJlZD8nLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdmcmVzY29fZm9ybScsXG4gICAgICAgICAgbGVuc0lkOiAnZm9ybScsXG4gICAgICAgICAgbGFiZWw6ICdEZWZlbmQgd2l0aCBGb3JtJyxcbiAgICAgICAgICB0ZXh0OiAnTG9vayBhdCB0aGUgcmVwZWF0aW5nIGFyY2hlcyBhbmQgdmFuaXNoaW5nIHBvaW50XHUyMDE0dGhlIGFydGlzdCB1c2VkIGdlb21ldHJpYyBwZXJzcGVjdGl2ZSB0byBjcmVhdGUgY2FsbSBoYXJtb255IGFuZCBkZXB0aC4nLFxuICAgICAgICAgIHZpc2l0b3JSZXBseTogJ09oISBNeSBleWVzIHRyYXZlbCBzdHJhaWdodCBkb3duIHRoZSBjb2x1bW5zIGludG8gdGhlIGdhcmRlbi4gVGhhdCBnZW9tZXRyeSBpcyBwdXJlIG1hZ2ljIScsXG4gICAgICAgICAgaW5zaWdodDogJ0Zvcm1hbGlzbSByZXZlYWxzIGhvdyB2aXN1YWwgc3RydWN0dXJlXHUyMDE0bGlrZSBwZXJzcGVjdGl2ZSBhbmQgc3ltbWV0cnlcdTIwMTRndWlkZXMgb3VyIGV5ZXMuJyxcbiAgICAgICAgICByZXB1dGF0aW9uQmFzZTogMTIwLFxuICAgICAgICAgIHNwYXJrQmFzZTogMzAsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2ZyZXNjb19jcmFmdCcsXG4gICAgICAgICAgbGVuc0lkOiAnY3JhZnQnLFxuICAgICAgICAgIGxhYmVsOiAnRGVmZW5kIHdpdGggQ3JhZnQgJiBGdW5jdGlvbicsXG4gICAgICAgICAgdGV4dDogJ0ZyZXNjbyBwYWludGVycyBtaXhlZCBtaW5lcmFsIHBpZ21lbnRzIGludG8gd2V0IHBsYXN0ZXIgYmVmb3JlIGl0IGRyaWVkXHUyMDE0bm8gdW5kbyBidXR0b24hIFRoYXQgdGVjaG5pY2FsIG1hc3RlcnkgaGVscGVkIGl0IHN1cnZpdmUgZm9yIGNlbnR1cmllcy4nLFxuICAgICAgICAgIHZpc2l0b3JSZXBseTogJ05vIHVuZG8gYnV0dG9uPyEgS25vd2luZyBob3cgZmFzdCBhbmQgY2FyZWZ1bGx5IHRoZXkgd29ya2VkIG1ha2VzIG1lIGFkbWlyZSBldmVyeSBicnVzaHN0cm9rZSEnLFxuICAgICAgICAgIGluc2lnaHQ6ICdDcmFmdCAmIEZ1bmN0aW9uIGFwcHJlY2lhdGVzIHRoZSBkZW1hbmRpbmcgdGVjaG5pcXVlcyBhbmQgZHVyYWJsZSBtYXRlcmlhbHMgYmVoaW5kIGFuIGFydHdvcmsuJyxcbiAgICAgICAgICByZXB1dGF0aW9uQmFzZTogMTEwLFxuICAgICAgICAgIHNwYXJrQmFzZTogMjUsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2ZyZXNjb193ZWFrJyxcbiAgICAgICAgICBsZW5zSWQ6ICd3ZWFrJyxcbiAgICAgICAgICBsYWJlbDogJ1NheSBvbGRlciBpcyBhbHdheXMgYmV0dGVyJyxcbiAgICAgICAgICB0ZXh0OiAnQW55dGhpbmcgb3ZlciA1MDAgeWVhcnMgb2xkIGlzIGF1dG9tYXRpY2FsbHkgYmV0dGVyIHRoYW4gbW9kZXJuIGFydC4nLFxuICAgICAgICAgIHZpc2l0b3JSZXBseTogJ0FnZSBpcyBmYXNjaW5hdGluZywgc3VyZSwgYnV0IEkgdGhpbmsgbmV3IGFydCBjYW4gYmUganVzdCBhcyBtb3ZpbmcgYXMgb2xkIGFydCEnLFxuICAgICAgICAgIGluc2lnaHQ6ICdBZ2UgZ2l2ZXMgaGlzdG9yaWNhbCB2YWx1ZSwgeWV0IGV2ZXJ5IGVyYVx1MjAxNHBhc3QgYW5kIHByZXNlbnRcdTIwMTRvZmZlcnMgcmljaCBhcnRpc3RpYyBpZGVhcy4nLFxuICAgICAgICAgIHJlcHV0YXRpb25CYXNlOiA0MCxcbiAgICAgICAgICBzcGFya0Jhc2U6IDEwLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdwaXhlbCcsXG4gICAgdGl0bGU6ICdBbGdvcml0aG1pYyBHYXJkZW4nLFxuICAgIGFydGlzdExpbmU6ICdMaW4gJiBDb2RlIFN0dWRpbywgMjAyNScsXG4gICAgbWVkaXVtOiAnR2VuZXJhdGl2ZSBwaXhlbCBkaXNwbGF5JyxcbiAgICBkaXNwbGF5VHlwZTogJ3dhbGwnLFxuICAgIHRleHR1cmVLZXk6ICdhcnRfcGl4ZWwnLFxuICAgIHRodW1iUGF0aDogJ2Fzc2V0cy9hcnR3b3Jrcy90aHVtYnMvYXJ0X3BpeGVsLnBuZycsXG4gICAgc2hvcnREZXNjOiAnU3ltbWV0cmljYWwgZ2xvd2luZyBibG9zc29tcyB3b3ZlbiBmcm9tIG1hdGhlbWF0aWNhbCBydWxlcywgc2hpbW1lcmluZyBpbiBpbmRpZ28sIGN5YW4sIGFuZCBhbWJlci4nLFxuICAgIHN0cm9uZ0xlbnNlczogWydmb3JtJywgJ2NvbnRleHQnXSxcbiAgICBwbGFxdWVPcHRpb25zOiBbXG4gICAgICAnQ29kZSBjYW4gYmUgYSBwYWludGJydXNoOiBodW1hbiBydWxlcyBndWlkZSBldmVyeSBzeW1tZXRyaWNhbCBwZXRhbC4nLFxuICAgICAgJ1RpbnkgcGl4ZWwgZ3JpZHMgYmxvb20gaW50byBrYWxlaWRvc2NvcGljIGdlb21ldHJ5IGJlZm9yZSB5b3VyIGV5ZXMuJyxcbiAgICAgICdEaWdpdGFsIGFydGlzdHMgZXhwYW5kIHdoYXQgdG9vbHMgY291bnQgYXMgY3JlYXRpdmUgZXhwcmVzc2lvbiB0b2RheS4nLFxuICAgIF0sXG4gICAgY3JpdGlxdWU6IHtcbiAgICAgIHZpc2l0b3JLaW5kOiAnc3R1ZGVudCcsXG4gICAgICB2aXNpdG9yTmFtZTogJ01heWEnLFxuICAgICAgdmlzaXRvclJvbGU6ICdDdXJpb3VzIFN0dWRlbnQnLFxuICAgICAgcXVvdGU6ICdXaG9hLCBjb29sIHBpeGVscyEgV2FpdFx1MjAxNGlmIHRoZSBhcnRpc3Qgd3JvdGUgY29tcHV0ZXIgY29kZSB0byBnZW5lcmF0ZSB0aGVzZSBmbG93ZXJzLCBkb2VzIGl0IHN0aWxsIGNvdW50IGFzIHJlYWwgYXJ0PycsXG4gICAgICBjaG9pY2VzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3BpeGVsX2Zvcm0nLFxuICAgICAgICAgIGxlbnNJZDogJ2Zvcm0nLFxuICAgICAgICAgIGxhYmVsOiAnRGVmZW5kIHdpdGggRm9ybScsXG4gICAgICAgICAgdGV4dDogJ1RvdGFsbHkhIFRoZSBhcnRpc3QgZGVzaWduZWQgdGhlIHN5bW1ldHJ5LCByaHl0aG0sIGFuZCBnbG93aW5nIGNvbG9yIHBhbGV0dGUuIENvZGUgaXMganVzdCBhIG5ldyB0b29sIGZvciBjcmVhdGluZyBzdHVubmluZyB2aXN1YWwgZm9ybS4nLFxuICAgICAgICAgIHZpc2l0b3JSZXBseTogJ0xpa2UgaG93IG1hdGggYW5kIGFydCB0ZWFtIHVwISBJIHdhbnQgdG8gdHJ5IGNvZGluZyBteSBvd24gcGl4ZWwgcGF0dGVybnMgYWZ0ZXIgc2Nob29sIScsXG4gICAgICAgICAgaW5zaWdodDogJ0FydGlzdHMgaGF2ZSBhbHdheXMgYWRvcHRlZCBuZXcgdG9vbHNcdTIwMTRmcm9tIGJydXNoZXMgdG8gY2FtZXJhcyB0byBjb2RlXHUyMDE0dG8gY3JhZnQgY29tcGVsbGluZyBmb3JtLicsXG4gICAgICAgICAgcmVwdXRhdGlvbkJhc2U6IDEyMCxcbiAgICAgICAgICBzcGFya0Jhc2U6IDMwLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdwaXhlbF9jb250ZXh0JyxcbiAgICAgICAgICBsZW5zSWQ6ICdjb250ZXh0JyxcbiAgICAgICAgICBsYWJlbDogJ0RlZmVuZCB3aXRoIEN1bHR1cmFsIENvbnRleHQnLFxuICAgICAgICAgIHRleHQ6ICdFdmVyeSBlcmEgaW52ZW50cyBuZXcgYXJ0IG1lZGl1bXMuIEp1c3QgYXMgcGhvdG9ncmFwaHkgd2FzIG9uY2UgcXVlc3Rpb25lZCwgZGlnaXRhbCBnZW5lcmF0aXZlIGFydCByZWZsZWN0cyBvdXIgY29ubmVjdGVkIG1vZGVybiB3b3JsZC4nLFxuICAgICAgICAgIHZpc2l0b3JSZXBseTogJ1dob2EsIHBlb3BsZSB1c2VkIHRvIGRlYmF0ZSB3aGV0aGVyIGNhbWVyYXMgd2VyZSBhcnQgdG9vPyBUaGF0IHB1dHMgZGlnaXRhbCBhcnQgaW4gcGVyc3BlY3RpdmUhJyxcbiAgICAgICAgICBpbnNpZ2h0OiAnQ3VsdHVyYWwgQ29udGV4dCByZW1pbmRzIHVzIHRoYXQgZGVmaW5pdGlvbnMgb2YgYXJ0IGV2b2x2ZSBhbG9uZ3NpZGUgc29jaWV0eSBhbmQgdGVjaG5vbG9neS4nLFxuICAgICAgICAgIHJlcHV0YXRpb25CYXNlOiAxMTUsXG4gICAgICAgICAgc3BhcmtCYXNlOiAyOCxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAncGl4ZWxfd2VhaycsXG4gICAgICAgICAgbGVuc0lkOiAnd2VhaycsXG4gICAgICAgICAgbGFiZWw6ICdTYXkgY29tcHV0ZXJzIGRvIGFsbCB0aGUgd29yaycsXG4gICAgICAgICAgdGV4dDogJ1RoZSBjb21wdXRlciBiYXNpY2FsbHkgbWFkZSBpdCBieSBpdHNlbGYsIHdlIGp1c3QgbGlrZWQgdGhlIG5lb24gbGlnaHRzLicsXG4gICAgICAgICAgdmlzaXRvclJlcGx5OiAnQXcsIEkgYmV0IHRoZSBwcm9ncmFtbWVyIHdvcmtlZCBzdXBlciBoYXJkIGRlc2lnbmluZyB0aG9zZSBydWxlcyBhbmQgY29sb3JzIScsXG4gICAgICAgICAgaW5zaWdodDogJ0JlaGluZCBnZW5lcmF0aXZlIGFydCBpcyBhIGh1bWFuIGNyZWF0b3IgbWFraW5nIGludGVudGlvbmFsIGNob2ljZXMgYWJvdXQgcnVsZXMsIGNvbG9yLCBhbmQgbW9vZC4nLFxuICAgICAgICAgIHJlcHV0YXRpb25CYXNlOiA0MCxcbiAgICAgICAgICBzcGFya0Jhc2U6IDEwLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICd0ZXh0aWxlJyxcbiAgICB0aXRsZTogJ0FuY2VzdHJhbCBMb29tJyxcbiAgICBhcnRpc3RMaW5lOiAnSGlnaGxhbmQgV2VhdmVycyBHdWlsZCcsXG4gICAgbWVkaXVtOiAnSGFuZC1keWVkIHdvb2wgdGFwZXN0cnknLFxuICAgIGRpc3BsYXlUeXBlOiAnd2FsbCcsXG4gICAgdGV4dHVyZUtleTogJ2FydF90ZXh0aWxlJyxcbiAgICB0aHVtYlBhdGg6ICdhc3NldHMvYXJ0d29ya3MvdGh1bWJzL2FydF90ZXh0aWxlLnBuZycsXG4gICAgc2hvcnREZXNjOiAnSW50ZXJsb2NraW5nIGRpYW1vbmQgYW5kIHppZ3phZyBtb3RpZnMgZHllZCB3aXRoIG5hdHVyYWwgdGVycmFjb3R0YSwgaW5kaWdvLCBhbmQgb2NocmUgd29vbC4nLFxuICAgIHN0cm9uZ0xlbnNlczogWydjcmFmdCcsICdjb250ZXh0J10sXG4gICAgcGxhcXVlT3B0aW9uczogW1xuICAgICAgJ0VhY2ggZGlhbW9uZCBtb3RpZiBjYXJyaWVzIHdlYXZpbmcgcGF0dGVybnMgcGFzc2VkIGRvd24gYWNyb3NzIGdlbmVyYXRpb25zLicsXG4gICAgICAnU3B1biwgbmF0dXJhbGx5IGR5ZWQsIGFuZCBoYW5kLWxvb21lZFx1MjAxNHRleHRpbGUgYXJ0IGJsZW5kcyB3YXJtdGggd2l0aCBwcmVjaXNpb24uJyxcbiAgICAgICdMb29rIGNsb3NlbHkgYXQgdGhlIHdvdmVuIHJoeXRobTogdGhyZWFkIGJlY29tZXMgc3Rvcnl0ZWxsaW5nLicsXG4gICAgXSxcbiAgICBjcml0aXF1ZToge1xuICAgICAgdmlzaXRvcktpbmQ6ICdsb3ZlcicsXG4gICAgICB2aXNpdG9yTmFtZTogJ0VsZW5hJyxcbiAgICAgIHZpc2l0b3JSb2xlOiAnQXJ0IEVudGh1c2lhc3QnLFxuICAgICAgcXVvdGU6ICdUaGVzZSB3b3ZlbiBwYXR0ZXJucyBhcmUgYnJlYXRodGFraW5nISBXaHkgZGlkIG9sZGVyIG11c2V1bXMgc29tZXRpbWVzIGxlYXZlIHRleHRpbGVzIG91dCBvZiBmaW5lLWFydCBnYWxsZXJpZXM/JyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAndGV4dGlsZV9jb250ZXh0JyxcbiAgICAgICAgICBsZW5zSWQ6ICdjb250ZXh0JyxcbiAgICAgICAgICBsYWJlbDogJ0RlZmVuZCB3aXRoIEN1bHR1cmFsIENvbnRleHQnLFxuICAgICAgICAgIHRleHQ6ICdJbiB0aGUgcGFzdCwgc29tZSBpbnN0aXR1dGlvbnMgdW5mYWlybHkgc2VwYXJhdGVkIFwiY3JhZnRcIiBmcm9tIFwiZmluZSBhcnQuXCIgVG9kYXkgd2UgcmVjb2duaXplIHdvdmVuIHRhcGVzdHJpZXMgYXMgdml0YWwgY3VsdHVyYWwgc3Rvcnl0ZWxsaW5nLicsXG4gICAgICAgICAgdmlzaXRvclJlcGx5OiAnSSBhbSBzbyBnbGFkIG11c2V1bXMgYXJlIGJyb2FkZW5pbmcgdGhlIHN0b3J5ISBFdmVyeSBkaWFtb25kIG1vdGlmIGZlZWxzIHJpY2ggd2l0aCBoZXJpdGFnZS4nLFxuICAgICAgICAgIGluc2lnaHQ6ICdJbnN0aXR1dGlvbmFsIFRoZW9yeSBoZWxwcyB1cyBub3RpY2VcdTIwMTRhbmQgcXVlc3Rpb25cdTIwMTRob3cgbXVzZXVtcyBjaG9vc2Ugd2hhdCB0cmFkaXRpb25zIGdldCBob25vcmVkLicsXG4gICAgICAgICAgcmVwdXRhdGlvbkJhc2U6IDEyMCxcbiAgICAgICAgICBzcGFya0Jhc2U6IDMwLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICd0ZXh0aWxlX2NyYWZ0JyxcbiAgICAgICAgICBsZW5zSWQ6ICdjcmFmdCcsXG4gICAgICAgICAgbGFiZWw6ICdEZWZlbmQgd2l0aCBDcmFmdCAmIEZ1bmN0aW9uJyxcbiAgICAgICAgICB0ZXh0OiAnRHllaW5nIHdvb2wgZnJvbSBwbGFudHMgYW5kIGtlZXBpbmcgZXhhY3QgdGVuc2lvbiBhY3Jvc3MgaHVuZHJlZHMgb2YgdGhyZWFkcyB0YWtlcyBleHRyYW9yZGluYXJ5IHNraWxsXHUyMDE0YW5kIGl0IHdhcm1zIGEgaG9tZSB3aGlsZSBiZWF1dGlmeWluZyBpdC4nLFxuICAgICAgICAgIHZpc2l0b3JSZXBseTogJ0NvbWJpbmluZyB3YXJtdGgsIHBhdGllbmNlLCBhbmQgbWF0aGVtYXRpY2FsIHByZWNpc2lvblx1MjAxNHRoYXQgdHJ1bHkgaXMgbWFzdGVyeSEnLFxuICAgICAgICAgIGluc2lnaHQ6ICdDcmFmdCAmIEZ1bmN0aW9uIGNlbGVicmF0ZXMgdGhlIGRlZXAga25vd2xlZGdlIGVtYmVkZGVkIGluIGhhbmRzLW9uIG1ha2luZy4nLFxuICAgICAgICAgIHJlcHV0YXRpb25CYXNlOiAxMTUsXG4gICAgICAgICAgc3BhcmtCYXNlOiAyOCxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAndGV4dGlsZV93ZWFrJyxcbiAgICAgICAgICBsZW5zSWQ6ICd3ZWFrJyxcbiAgICAgICAgICBsYWJlbDogJ0NhbGwgaXQganVzdCBhIG5pY2UgcnVnJyxcbiAgICAgICAgICB0ZXh0OiAnSG9uZXN0bHksIGl0IGlzIG1vc3RseSBoZXJlIGJlY2F1c2UgdGhlIGNvbG9ycyBtYXRjaCBvdXIgd29vZGVuIGZsb29yLicsXG4gICAgICAgICAgdmlzaXRvclJlcGx5OiAnT2ggZGVhclx1MjAxNHRoZXJlIGlzIGNsZWFybHkgZ2VuZXJhdGlvbnMgb2YgYXJ0aXN0cnkgaGVyZSwgbXVjaCBtb3JlIHRoYW4gbWF0Y2hpbmcgZGVjb3IhJyxcbiAgICAgICAgICBpbnNpZ2h0OiAnSG9ub3JpbmcgYW4gYXJ0d29yayBtZWFucyBlbmdhZ2luZyB3aXRoIGl0cyBtYWtlcnMgYW5kIHRyYWRpdGlvbiwgbm90IGp1c3QgaXRzIGRlY29yYXRpdmUgbWF0Y2guJyxcbiAgICAgICAgICByZXB1dGF0aW9uQmFzZTogNDAsXG4gICAgICAgICAgc3BhcmtCYXNlOiAxMCxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAna2luZXRpYycsXG4gICAgdGl0bGU6ICdXaW5kIFBlbmR1bHVtJyxcbiAgICBhcnRpc3RMaW5lOiAnTWlkLUNlbnR1cnkgU2N1bHB0dXJlIExhYiwgMTk1OCcsXG4gICAgbWVkaXVtOiAnQnJ1c2hlZCBicmFzcywgcGFpbnRlZCBzdGVlbCAmIHN0b25lJyxcbiAgICBkaXNwbGF5VHlwZTogJ3BlZGVzdGFsJyxcbiAgICB0ZXh0dXJlS2V5OiAnYXJ0X2tpbmV0aWMnLFxuICAgIHRodW1iUGF0aDogJ2Fzc2V0cy9hcnR3b3Jrcy90aHVtYnMvYXJ0X2tpbmV0aWMucG5nJyxcbiAgICBzaG9ydERlc2M6ICdEZWxpY2F0ZSBicmFzcyBhcm1zIGhvbGRpbmcgYmFsYW5jZWQgcHJpbWFyeS1jb2xvcmVkIGNyZXNjZW50cyBhbmQgc3BoZXJlcyB0aGF0IHN3YXkgZ2VudGx5IGluIGFpciBjdXJyZW50cy4nLFxuICAgIHN0cm9uZ0xlbnNlczogWydmb3JtJywgJ2NyYWZ0J10sXG4gICAgcGxhcXVlT3B0aW9uczogW1xuICAgICAgJ0EgZ2VudGxlIGJyZWV6ZSB0dXJucyBlbmdpbmVlcmluZyBiYWxhbmNlIGludG8gYSBxdWlldCBkYW5jZS4nLFxuICAgICAgJ1ByaW1hcnkgcmVkLCBibHVlLCBhbmQgYmxhY2sgc2hhcGVzIHRyYWNlIGV2ZXItY2hhbmdpbmcgY29uc3RlbGxhdGlvbnMgaW4gbWlkYWlyLicsXG4gICAgICAnU2N1bHB0dXJlIGRvZXMgbm90IGhhdmUgdG8gc3RheSBzdGlsbFx1MjAxNG1vdGlvbiBpdHNlbGYgY2FuIGJlIHBhcnQgb2YgdGhlIGZvcm0uJyxcbiAgICBdLFxuICAgIGNyaXRpcXVlOiB7XG4gICAgICB2aXNpdG9yS2luZDogJ3NrZXB0aWMnLFxuICAgICAgdmlzaXRvck5hbWU6ICdBcnRodXInLFxuICAgICAgdmlzaXRvclJvbGU6ICdQbGF5ZnVsIFNrZXB0aWMnLFxuICAgICAgcXVvdGU6ICdJcyB0aGlzIGEgc2N1bHB0dXJlIG9yIGEgc2NpZW5jZS1jbGFzcyBtb2JpbGU/IEl0IGtlZXBzIG1vdmluZyBldmVyeSB0aW1lIHNvbWVvbmUgd2Fsa3MgcGFzdCEnLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdraW5ldGljX2Zvcm0nLFxuICAgICAgICAgIGxlbnNJZDogJ2Zvcm0nLFxuICAgICAgICAgIGxhYmVsOiAnRGVmZW5kIHdpdGggRm9ybScsXG4gICAgICAgICAgdGV4dDogJ01vdmVtZW50ICppcyogdGhlIGNvbXBvc2l0aW9uISBJdHMgYmFsYW5jZWQgc2hhcGVzIGFuZCBwcmltYXJ5IGNvbG9ycyByZWRyYXcgZnJlc2ggZ2VvbWV0cmljIGhhcm1vbnkgZXZlcnkgc2Vjb25kLicsXG4gICAgICAgICAgdmlzaXRvclJlcGx5OiAnQWhhISBTbyBpdCBpcyBhIGRyYXdpbmcgaW4gdGhyZWUtZGltZW5zaW9uYWwgc3BhY2UgdGhhdCBuZXZlciByZXBlYXRzIHRoZSBleGFjdCBzYW1lIHBvc2UhJyxcbiAgICAgICAgICBpbnNpZ2h0OiAnRm9ybWFsaXNtIGNhbiBpbmNsdWRlIHRpbWUgYW5kIG1vdGlvblx1MjAxNGtpbmV0aWMgYXJ0IHR1cm5zIGJhbGFuY2UgaXRzZWxmIGludG8gdmlzdWFsIHJoeXRobS4nLFxuICAgICAgICAgIHJlcHV0YXRpb25CYXNlOiAxMjAsXG4gICAgICAgICAgc3BhcmtCYXNlOiAzMCxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAna2luZXRpY19jcmFmdCcsXG4gICAgICAgICAgbGVuc0lkOiAnY3JhZnQnLFxuICAgICAgICAgIGxhYmVsOiAnRGVmZW5kIHdpdGggQ3JhZnQgJiBGdW5jdGlvbicsXG4gICAgICAgICAgdGV4dDogJ0xvb2sgYXQgdGhlIHBoeXNpY3MgYW5kIG1ldGFsd29yayEgRXZlcnkgYnJhc3Mgam9pbnQgaXMgd2VpZ2h0ZWQgdG8gdGhlIGdyYW0gc28gdGhlIHdob2xlIHNjdWxwdHVyZSBmbG9hdHMgZWZmb3J0bGVzc2x5LicsXG4gICAgICAgICAgdmlzaXRvclJlcGx5OiAnUHJlY2lzaW9uIGVuZ2luZWVyaW5nIG1lZXRzIHBsYXlmdWxuZXNzXHUyMDE0SSBoYXZlIHRvIHJlc3BlY3QgdGhhdCBraW5kIG9mIGNyYWZ0c21hbnNoaXAhJyxcbiAgICAgICAgICBpbnNpZ2h0OiAnQXJ0IGFuZCBlbmdpbmVlcmluZyBvZnRlbiB3b3JrIGhhbmQtaW4taGFuZCBpbiBraW5ldGljIGFuZCBmdW5jdGlvbmFsIGRlc2lnbi4nLFxuICAgICAgICAgIHJlcHV0YXRpb25CYXNlOiAxMTUsXG4gICAgICAgICAgc3BhcmtCYXNlOiAyOCxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAna2luZXRpY193ZWFrJyxcbiAgICAgICAgICBsZW5zSWQ6ICd3ZWFrJyxcbiAgICAgICAgICBsYWJlbDogJ1RlbGwgdGhlbSBub3QgdG8gYnJlYXRoZSBuZWFyIGl0JyxcbiAgICAgICAgICB0ZXh0OiAnUGxlYXNlIHN0YW5kIHN0aWxsIHNvIGl0IHN0b3BzIG1vdmluZ1x1MjAxNHNjdWxwdHVyZXMgYXJlIHN1cHBvc2VkIHRvIHN0YXkgZnJvemVuLicsXG4gICAgICAgICAgdmlzaXRvclJlcGx5OiAnV2FpdCwgSSB0aGluayB0aGUgYXJ0aXN0IGFjdHVhbGx5ICp3YW50ZWQqIGl0IHRvIHN3YXkgd2l0aCB0aGUgYnJlZXplIScsXG4gICAgICAgICAgaW5zaWdodDogJ0tpbmV0aWMgYXJ0aXN0cyBpbnZpdGUgZ2VudGxlIG1vdGlvbiBhbmQgaW50ZXJhY3Rpb24gYXMgcGFydCBvZiB0aGUgdmlld2VyXHUyMDE5cyBleHBlcmllbmNlLicsXG4gICAgICAgICAgcmVwdXRhdGlvbkJhc2U6IDQwLFxuICAgICAgICAgIHNwYXJrQmFzZTogMTAsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ21hc2snLFxuICAgIHRpdGxlOiAnRmVzdGl2YWwgU3VuIE1hc2snLFxuICAgIGFydGlzdExpbmU6ICdDYXJ2ZXJzIG9mIHRoZSBTb2xzdGljZSBUcmFkaXRpb24nLFxuICAgIG1lZGl1bTogJ0NhcnZlZCBoYXJkd29vZCAmIG1pbmVyYWwgcGlnbWVudHMnLFxuICAgIGRpc3BsYXlUeXBlOiAnd2FsbCcsXG4gICAgdGV4dHVyZUtleTogJ2FydF9tYXNrJyxcbiAgICB0aHVtYlBhdGg6ICdhc3NldHMvYXJ0d29ya3MvdGh1bWJzL2FydF9tYXNrLnBuZycsXG4gICAgc2hvcnREZXNjOiAnUmFkaWFudCBjYXJ2ZWQgc3VuIHJheXMgYW5kIGJvbGQgb2NocmUsIGNyaW1zb24sIGFuZCBjaGFsayBtb3RpZnMgY3JlYXRlZCBmb3Igc2Vhc29uYWwgY29tbXVuaXR5IGNlbGVicmF0aW9ucy4nLFxuICAgIHN0cm9uZ0xlbnNlczogWydjb250ZXh0JywgJ2V4cHJlc3Npb24nXSxcbiAgICBwbGFxdWVPcHRpb25zOiBbXG4gICAgICAnQ3JlYXRlZCB0byBiZSB3b3JuIGluIG11c2ljIGFuZCBkYW5jZSBkdXJpbmcgc2Vhc29uYWwgY29tbXVuaXR5IGZlc3RpdmFscy4nLFxuICAgICAgJ0JvbGQgY2FydmVkIHJheXMgYW5kIGVhcnRoIHBpZ21lbnRzIHJhZGlhdGUgY2VsZWJyYXRpb24gYW5kIHJldmVyZW5jZS4nLFxuICAgICAgJ0ltYWdpbmUgdGhpcyBtYXNrIGFsaXZlIGluIGZpcmVsaWdodCwgZHJ1bW1pbmcsIGFuZCBzaGFyZWQgam95LicsXG4gICAgXSxcbiAgICBjcml0aXF1ZToge1xuICAgICAgdmlzaXRvcktpbmQ6ICdsb3ZlcicsXG4gICAgICB2aXNpdG9yTmFtZTogJ0VsZW5hJyxcbiAgICAgIHZpc2l0b3JSb2xlOiAnQXJ0IEVudGh1c2lhc3QnLFxuICAgICAgcXVvdGU6ICdUaGlzIG1hc2sgZmVlbHMgc28gcG93ZXJmdWwhIFNob3VsZCB3ZSB0aGluayBvZiBpdCBhcyBhIG11c2V1bSBzY3VscHR1cmUsIG9yIGFzIHBhcnQgb2YgYSBsaXZpbmcgY2VsZWJyYXRpb24/JyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnbWFza19jb250ZXh0JyxcbiAgICAgICAgICBsZW5zSWQ6ICdjb250ZXh0JyxcbiAgICAgICAgICBsYWJlbDogJ0RlZmVuZCB3aXRoIEN1bHR1cmFsIENvbnRleHQnLFxuICAgICAgICAgIHRleHQ6ICdCb3RoXHUyMDE0Ynkgc2hhcmluZyBpdHMgY3VsdHVyYWwgc3RvcnkhIFJlbWVtYmVyaW5nIHRoZSBmZXN0aXZhbCBtdXNpYyBhbmQgY29tbXVuaXR5IHB1cnBvc2Uga2VlcHMgaXRzIHRydWUgbWVhbmluZyBhbGl2ZSBoZXJlLicsXG4gICAgICAgICAgdmlzaXRvclJlcGx5OiAnS25vd2luZyBpdCB3YXMgbWFkZSBmb3IgZGFuY2UgYW5kIHNlYXNvbmFsIGNlbGVicmF0aW9uIG1ha2VzIHRoZSBjYXJ2ZWQgc3VuIHJheXMgZmVlbCBhbGl2ZSEnLFxuICAgICAgICAgIGluc2lnaHQ6ICdDdWx0dXJhbCBDb250ZXh0IGhlbHBzIG11c2V1bSB2aXNpdG9ycyByZXNwZWN0IGFuIG9iamVjdFx1MjAxOXMgbGl2aW5nIGhlcml0YWdlIGFuZCBvcmlnaW5hbCBwdXJwb3NlLicsXG4gICAgICAgICAgcmVwdXRhdGlvbkJhc2U6IDEyMCxcbiAgICAgICAgICBzcGFya0Jhc2U6IDMwLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdtYXNrX2V4cHInLFxuICAgICAgICAgIGxlbnNJZDogJ2V4cHJlc3Npb24nLFxuICAgICAgICAgIGxhYmVsOiAnRGVmZW5kIHdpdGggRW1vdGlvbmFsIEV4cHJlc3Npb24nLFxuICAgICAgICAgIHRleHQ6ICdGZWVsIHRoZSBib2xkIHJoeXRobSBvZiB0aG9zZSBjYXJ2ZWQgZXllcyBhbmQgcmFkaWF0aW5nIHN1bmJlYW1zXHUyMDE0aXQgY2hhbm5lbHMgYXdlLCBjb3VyYWdlLCBhbmQgZmVzdGl2ZSBlbmVyZ3kgc3RyYWlnaHQgdG8gdGhlIHZpZXdlci4nLFxuICAgICAgICAgIHZpc2l0b3JSZXBseTogJ1llcyEgRXZlbiBoYW5naW5nIHF1aWV0bHkgb24gdGhlIHdhbGwsIGl0IGNhcnJpZXMgc3VjaCBkcmFtYXRpYyBwcmVzZW5jZSBhbmQgd2FybXRoLicsXG4gICAgICAgICAgaW5zaWdodDogJ0V4cHJlc3Npb25pc20gY29ubmVjdHMgdXMgdG8gdGhlIHBvd2VyZnVsIGVtb3Rpb25zIGVtYmVkZGVkIGluIHN5bWJvbGljIGFydC4nLFxuICAgICAgICAgIHJlcHV0YXRpb25CYXNlOiAxMTUsXG4gICAgICAgICAgc3BhcmtCYXNlOiAyOCxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnbWFza193ZWFrJyxcbiAgICAgICAgICBsZW5zSWQ6ICd3ZWFrJyxcbiAgICAgICAgICBsYWJlbDogJ0lnbm9yZSBpdHMgb3JpZ2luYWwgdXNlJyxcbiAgICAgICAgICB0ZXh0OiAnRm9yZ2V0IHdoZXJlIGl0IGNhbWUgZnJvbVx1MjAxNGp1c3QgdHJlYXQgaXQgbGlrZSBhIHNwb29reSB3YWxsIGRlY29yYXRpb24uJyxcbiAgICAgICAgICB2aXNpdG9yUmVwbHk6ICdPaCwgY2FsbGluZyBhIGNoZXJpc2hlZCBmZXN0aXZhbCBtYXNrIFwianVzdCBhIGRlY29yYXRpb25cIiBtaXNzZXMgaXRzIHdob2xlIGhlYXJ0IScsXG4gICAgICAgICAgaW5zaWdodDogJ1Rob3VnaHRmdWwgY3VyYXRvcnMgaG9ub3IgdGhlIHBlb3BsZSBhbmQgdHJhZGl0aW9ucyBiZWhpbmQgY3VsdHVyYWwgd29ya3MuJyxcbiAgICAgICAgICByZXB1dGF0aW9uQmFzZTogNDAsXG4gICAgICAgICAgc3BhcmtCYXNlOiAxMCxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBST09NUzogUm9vbUNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6ICdldmVyeWRheV9iZWF1dHknLFxuICAgIGluZGV4OiAwLFxuICAgIHRpdGxlOiAnUm9vbSAxOiBFdmVyeWRheSBCZWF1dHknLFxuICAgIHN1YnRpdGxlOiAnV2hhdCBtYWtlcyBzb21ldGhpbmcgY291bnQgYXMgYXJ0PycsXG4gICAgdGhlbWVHb2FsOiAnQ3VyYXRlIDMgZXhoaWJpdHMgYW5kIGFuc3dlciBlYWNoIHZpc2l0b3JcdTIwMTlzIGNyaXRpcXVlIHVzaW5nIGFuIEFlc3RoZXRpYyBMZW5zLicsXG4gICAgcmVxdWlyZVBsYXF1ZTogZmFsc2UsXG4gICAgbWluRGlzdGluY3RMZW5zZXM6IDIsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgaWQ6ICdyMV93YWxsX2xlZnQnLCBsYWJlbDogJ1dlc3QgV2FsbCBGcmFtZScsIGRpc3BsYXlUeXBlOiAnd2FsbCcsIG54OiAwLjI0LCBueTogMC4zMCB9LFxuICAgICAgeyBpZDogJ3IxX3BlZGVzdGFsX21pZCcsIGxhYmVsOiAnQ2VudGVyIE1hcmJsZSBQZWRlc3RhbCcsIGRpc3BsYXlUeXBlOiAncGVkZXN0YWwnLCBueDogMC41MCwgbnk6IDAuNDggfSxcbiAgICAgIHsgaWQ6ICdyMV93YWxsX3JpZ2h0JywgbGFiZWw6ICdFYXN0IFdhbGwgRnJhbWUnLCBkaXNwbGF5VHlwZTogJ3dhbGwnLCBueDogMC43Niwgbnk6IDAuMzAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICd2b2ljZXNfYW5kX3N0b3JpZXMnLFxuICAgIGluZGV4OiAxLFxuICAgIHRpdGxlOiAnUm9vbSAyOiBWb2ljZXMgJiBTdG9yaWVzJyxcbiAgICBzdWJ0aXRsZTogJ1JlYWwtV29ybGQgTXVzZXVtIEN1cmF0aW9uOiBXYWxsIFBsYXF1ZXMgJiBCYWxhbmNlZCBMZW5zZXMnLFxuICAgIHRoZW1lR29hbDogJ0N1cmF0ZSA0IGV4aGliaXRzIHdpdGggV2FsbC1MYWJlbCBQbGFxdWVzIGFjcm9zcyBhdCBsZWFzdCAzIEFlc3RoZXRpYyBMZW5zZXMhJyxcbiAgICByZXF1aXJlUGxhcXVlOiB0cnVlLFxuICAgIG1pbkRpc3RpbmN0TGVuc2VzOiAzLFxuICAgIHNsb3RzOiBbXG4gICAgICB7IGlkOiAncjJfd2FsbF8xJywgbGFiZWw6ICdOb3J0aC1XZXN0IEFsY292ZScsIGRpc3BsYXlUeXBlOiAnd2FsbCcsIG54OiAwLjIwLCBueTogMC4yOSB9LFxuICAgICAgeyBpZDogJ3IyX3dhbGxfMicsIGxhYmVsOiAnQ2VudGVyIEdhbGxlcnkgV2FsbCcsIGRpc3BsYXlUeXBlOiAnd2FsbCcsIG54OiAwLjUwLCBueTogMC4yOCB9LFxuICAgICAgeyBpZDogJ3IyX3dhbGxfMycsIGxhYmVsOiAnTm9ydGgtRWFzdCBBbGNvdmUnLCBkaXNwbGF5VHlwZTogJ3dhbGwnLCBueDogMC44MCwgbnk6IDAuMjkgfSxcbiAgICAgIHsgaWQ6ICdyMl9wZWRlc3RhbCcsIGxhYmVsOiAnU2N1bHB0dXJlIFBsaW50aCcsIGRpc3BsYXlUeXBlOiAncGVkZXN0YWwnLCBueDogMC41MCwgbnk6IDAuNTQgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGludGVyZmFjZSBDb25jZXB0UG9wdXBEZWYge1xuICBpZDogQ29uY2VwdFBvcHVwSWQ7XG4gIGJhZGdlOiBzdHJpbmc7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIHBhcmFncmFwaHM6IHN0cmluZ1tdO1xuICBoaWdobGlnaHQ6IHN0cmluZztcbiAgY3RhOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX1BPUFVQUzogUmVjb3JkPENvbmNlcHRQb3B1cElkLCBDb25jZXB0UG9wdXBEZWY+ID0ge1xuICBpbnRyb193ZWxjb21lOiB7XG4gICAgaWQ6ICdpbnRyb193ZWxjb21lJyxcbiAgICBiYWRnZTogJ0N1cmF0b3IgT3JpZW50YXRpb24nLFxuICAgIHRpdGxlOiAnV2VsY29tZSwgTXVzZXVtIEN1cmF0b3IhJyxcbiAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICAnUGVvcGxlIGRpc2FncmVlIGFsbCB0aGUgdGltZSBhYm91dCB3aGF0IGNvdW50cyBhcyBcInJlYWwgYXJ0LlwiIElzIGEgbWluaW1hbGlzdCBibHVlIHNxdWFyZSBhcnQ/IFdoYXQgYWJvdXQgYSBoYW5kbWFkZSBzb3VwIGJvd2wgb3IgYSBzdHJlZXQgbXVyYWw/JyxcbiAgICAgICdJbiB0aGlzIGdhbGxlcnksIHlvdSB3aWxsIGNob29zZSBhcnR3b3JrcyBmb3IgZWFjaCBzdGF0aW9uLCBwYWlyIGVhY2ggcGllY2Ugd2l0aCBhbiBBZXN0aGV0aWMgTGVucyAoYSBwaGlsb3NvcGh5IG9mIGFydCksIGFuZCBhbnN3ZXIgcGxheWZ1bCB2aXNpdG9yIGNyaXRpcXVlcyEnLFxuICAgIF0sXG4gICAgaGlnaGxpZ2h0OiAnRmlyc3QgU3RlcDogVGFwIGFueSBnbG93aW5nIGdhbGxlcnkgZnJhbWUgb3IgcGVkZXN0YWwgdG8gcGxhY2UgeW91ciBmaXJzdCBhcnR3b3JrLicsXG4gICAgY3RhOiAnU3RhcnQgQ3VyYXRpbmcnLFxuICB9LFxuICBjb25jZXB0X2xlbnNlczoge1xuICAgIGlkOiAnY29uY2VwdF9sZW5zZXMnLFxuICAgIGJhZGdlOiAnTmV3IENvbmNlcHQ6IEFlc3RoZXRpYyBMZW5zZXMnLFxuICAgIHRpdGxlOiAnRm91ciBXYXlzIHRvIERlZmVuZCBBcnQnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdQaGlsb3NvcGhlcnMgdXNlIGRpZmZlcmVudCBcImxlbnNlc1wiIHRvIGV4cGxhaW4gd2h5IGFuIGFydHdvcmsgbW92ZXMgdXM6JyxcbiAgICAgICdcdTIwMjIgRm9ybSAoRm9ybWFsaXNtKTogbGluZXMsIHNoYXBlcywgY29sb3JzLCBhbmQgYmFsYW5jZS5cXG5cdTIwMjIgRW1vdGlvbmFsIEV4cHJlc3Npb24gKEV4cHJlc3Npb25pc20pOiBtb29kLCBmZWVsaW5ncywgYW5kIHBlcnNvbmFsIHZvaWNlLlxcblx1MjAyMiBDdWx0dXJhbCBDb250ZXh0IChJbnN0aXR1dGlvbmFsIFRoZW9yeSk6IGhpc3RvcnksIGNvbW11bml0eSwgYW5kIHRyYWRpdGlvbnMuXFxuXHUyMDIyIENyYWZ0ICYgRnVuY3Rpb24gKEZ1bmN0aW9uYWwgRGVzaWduKTogc2tpbGxlZCBoYW5kcywgbWF0ZXJpYWxzLCBhbmQgZXZlcnlkYXkgdXNlLicsXG4gICAgXSxcbiAgICBoaWdobGlnaHQ6ICdUaXA6IE1hdGNoaW5nIGFuIGFydHdvcmsgd2l0aCBhIGxlbnMgdGhhdCBmaXRzIGl0IHdlbGwgZWFybnMgZXh0cmEgRGViYXRlIFNwYXJrIScsXG4gICAgY3RhOiAnR290IEl0IScsXG4gIH0sXG4gIGNvbmNlcHRfY3JpdGlxdWU6IHtcbiAgICBpZDogJ2NvbmNlcHRfY3JpdGlxdWUnLFxuICAgIGJhZGdlOiAnTmV3IFN5c3RlbTogVmlzaXRvciBDcml0aXF1ZXMnLFxuICAgIHRpdGxlOiAnQSBWaXNpdG9yIEhhcyBhIFF1ZXN0aW9uIScsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ1doZW4geW91IHBsYWNlIGFuIGFydHdvcmssIGN1cmlvdXMgbXVzZXVtIHZpc2l0b3JzIHN0cm9sbCBvdmVyIHRvIGluc3BlY3QgaXQuIFdhdGNoIGZvciB0aGUgc3BlZWNoIGJ1YmJsZSAoXCI/XCIpIGFib3ZlIHRoZWlyIGhlYWQhJyxcbiAgICAgICdUYXAgdGhlIHZpc2l0b3IgdG8gZGVmZW5kIHlvdXIgZXhoaWJpdC4gVXNpbmcgdGhlIEFlc3RoZXRpYyBMZW5zIHlvdSBjaG9zZSBlYXJucyBib251cyBSZXB1dGF0aW9uIFNjb3JlIGFuZCBEZWJhdGUgU3BhcmsuJyxcbiAgICBdLFxuICAgIGhpZ2hsaWdodDogJ1JlYWwtd29ybGQgc2tpbGw6IExpc3RlbmluZyB0byBza2VwdGljcyBhbmQgZXhwbGFpbmluZyBpZGVhcyBjbGVhcmx5IGJ1aWxkcyB0aG91Z2h0ZnVsIGRpc2N1c3Npb24uJyxcbiAgICBjdGE6ICdBbnN3ZXIgVmlzaXRvcicsXG4gIH0sXG4gIGNvbmNlcHRfcGxhcXVlOiB7XG4gICAgaWQ6ICdjb25jZXB0X3BsYXF1ZScsXG4gICAgYmFkZ2U6ICdSZWFsLVdvcmxkIE11c2V1bSBUb29sJyxcbiAgICB0aXRsZTogJ1dhbGwtTGFiZWwgUGxhcXVlcycsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAgJ1dlbGNvbWUgdG8gUm9vbSAyISBSZWFsIG11c2V1bSBjdXJhdG9ycyB3cml0ZSBzaG9ydCBcIndhbGwgbGFiZWxzXCIgbmV4dCB0byBlYWNoIGFydHdvcmsgdG8gc3BhcmsgY3VyaW9zaXR5IHdpdGhvdXQgdGVsbGluZyB2aXNpdG9ycyB3aGF0IHRvIHRoaW5rLicsXG4gICAgICAnV2hlbiBjdXJhdGluZyBSb29tIDIsIHlvdSB3aWxsIGFsc28gY2hvb3NlIGEgV2FsbC1MYWJlbCBQbGFxdWUgbWVzc2FnZSB0byBndWlkZSB5b3VyIHZpc2l0b3JzXHUyMDE5IGV5ZXMuJyxcbiAgICBdLFxuICAgIGhpZ2hsaWdodDogJ0JvbnVzIEdvYWw6IEluY2x1ZGUgYXQgbGVhc3QgMyBkaWZmZXJlbnQgQWVzdGhldGljIExlbnNlcyBpbiBSb29tIDIgZm9yIGEgQmFsYW5jZWQgRXhoaWJpdGlvbiBCb251cyEnLFxuICAgIGN0YTogJ0JlZ2luIFJvb20gMicsXG4gIH0sXG4gIGNvbmNlcHRfYmFsYW5jZToge1xuICAgIGlkOiAnY29uY2VwdF9iYWxhbmNlJyxcbiAgICBiYWRnZTogJ0N1cmF0b3IgVGlwJyxcbiAgICB0aXRsZTogJ0JhbGFuY2luZyBQZXJzcGVjdGl2ZXMnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdHcmVhdCBleGhpYml0aW9ucyBkb25cdTIwMTl0IHJlbHkgb24ganVzdCBvbmUgdGhlb3J5IG9mIGFydFx1MjAxNHRoZXkgaW52aXRlIHZpc2l0b3JzIHRvIGNvbXBhcmUgRm9ybSwgRW1vdGlvbiwgQ3VsdHVyZSwgYW5kIENyYWZ0IHNpZGUtYnktc2lkZS4nLFxuICAgIF0sXG4gICAgaGlnaGxpZ2h0OiAnV2F0Y2ggdGhlIDQgY29sb3JlZCBMZW5zIERvdHMgaW4gdGhlIHRvcCBiYXIgdG8gdHJhY2sgeW91ciByb29tXHUyMDE5cyB2YXJpZXR5IScsXG4gICAgY3RhOiAnU291bmRzIEdyZWF0JyxcbiAgfSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRDdXJhdG9yUmFuayhzY29yZTogbnVtYmVyKTogeyB0aXRsZTogc3RyaW5nOyBzdW1tYXJ5OiBzdHJpbmcgfSB7XG4gIGlmIChzY29yZSA+PSA5NTApIHtcbiAgICByZXR1cm4ge1xuICAgICAgdGl0bGU6ICdNYXN0ZXIgb2YgTWVhbmluZycsXG4gICAgICBzdW1tYXJ5OiAnWW91ciBnYWxsZXJpZXMgc3BhcmtlZCB2aWJyYW50LCBiYWxhbmNlZCBkZWJhdGUgYWNyb3NzIGV2ZXJ5IGFydGlzdGljIHRyYWRpdGlvbiEnLFxuICAgIH07XG4gIH1cbiAgaWYgKHNjb3JlID49IDcwMCkge1xuICAgIHJldHVybiB7XG4gICAgICB0aXRsZTogJ1NlbmlvciBBZXN0aGV0aWNzIEN1cmF0b3InLFxuICAgICAgc3VtbWFyeTogJ1Zpc2l0b3JzIGxlZnQgaW5zcGlyZWQsIHRob3VnaHRmdWwsIGFuZCBlYWdlciB0byBsb29rIGNsb3NlciBhdCBldmVyeWRheSBiZWF1dHkuJyxcbiAgICB9O1xuICB9XG4gIGlmIChzY29yZSA+PSA0NTApIHtcbiAgICByZXR1cm4ge1xuICAgICAgdGl0bGU6ICdHYWxsZXJ5IEd1aWRlJyxcbiAgICAgIHN1bW1hcnk6ICdBIHdlbGNvbWluZyBleGhpYml0aW9uIHRoYXQgb3BlbmVkIGV5ZXMgdG8gaG93IG1hbnkgZm9ybXMgYXJ0IGNhbiB0YWtlLicsXG4gICAgfTtcbiAgfVxuICByZXR1cm4ge1xuICAgIHRpdGxlOiAnQXBwcmVudGljZSBDdXJhdG9yJyxcbiAgICBzdW1tYXJ5OiAnQSBwcm9taXNpbmcgb3BlbmluZyEgVHJ5IHBhaXJpbmcgYXJ0d29ya3Mgd2l0aCBsZW5zZXMgdGhhdCBoaWdobGlnaHQgdGhlaXIgc3RyZW5ndGhzLicsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRBcnR3b3JrQnlJZChpZDogc3RyaW5nIHwgbnVsbCk6IEFydHdvcmtEZWYgfCB1bmRlZmluZWQge1xuICBpZiAoIWlkKSByZXR1cm4gdW5kZWZpbmVkO1xuICByZXR1cm4gQVJUV09SS1MuZmluZCgoYSkgPT4gYS5pZCA9PT0gaWQpO1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHtcbiAgQUVTVEhFVElDX0xFTlNFUyxcbiAgQVJUV09SS1MsXG4gIFJPT01TLFxuICBnZXRBcnR3b3JrQnlJZCxcbiAgZ2V0Q3VyYXRvclJhbmssXG59IGZyb20gJy4vZGF0YS9jb250ZW50JztcbmltcG9ydCB0eXBlIHtcbiAgQWVzdGhldGljTGVuc0lkLFxuICBDb25jZXB0UG9wdXBJZCxcbiAgRGlhbG9ndWVDaG9pY2VEZWYsXG4gIEV4aGliaXRTbG90U3RhdGUsXG4gIEdhbWVTY3JlZW5TdGF0ZSxcbiAgUm9vbUNvbmZpZyxcbiAgU2F2ZWRQcm9maWxlLFxuICBUdXRvcmlhbFN0ZXAsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1BST0ZJTEU6IFNhdmVkUHJvZmlsZSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0U3Bhcms6IDAsXG4gIGJlc3RSYW5rOiAnJyxcbiAgcm9vbXNDb21wbGV0ZWQ6IDAsXG59O1xuXG5leHBvcnQgaW50ZXJmYWNlIENyaXRpcXVlUmVzb2x1dGlvbiB7XG4gIHNsb3RJZDogc3RyaW5nO1xuICBjaG9pY2U6IERpYWxvZ3VlQ2hvaWNlRGVmO1xuICBtYXRjaGVkTGVuczogYm9vbGVhbjtcbiAgc3Ryb25nQXJ0d29ya0xlbnM6IGJvb2xlYW47XG4gIHJlcHV0YXRpb25FYXJuZWQ6IG51bWJlcjtcbiAgc3BhcmtFYXJuZWQ6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEdhbGxlcnlHYW1lU3RhdGUgZXh0ZW5kcyBFdmVudEVtaXR0ZXIge1xuICBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcm9vbUluZGV4ID0gMDtcbiAgc2NvcmUgPSAwO1xuICBzcGFyayA9IDA7XG4gIGxpdmVzID0gMztcbiAgdHV0b3JpYWxTdGVwOiBUdXRvcmlhbFN0ZXAgPSAnc2VsZWN0X3Nsb3QnO1xuICBhY3RpdmVNb2RhbDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHNsb3RzOiBFeGhpYml0U2xvdFN0YXRlW10gPSBbXTtcbiAgdXNlZEFydHdvcmtJZHNBY3Jvc3NSdW4gPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxDb25jZXB0UG9wdXBJZD4oKTtcbiAgcHJvZmlsZTogU2F2ZWRQcm9maWxlID0geyAuLi5ERUZBVUxUX1BST0ZJTEUgfTtcbiAgcGxheWVyUG9zID0geyB4OiA2NDAsIHk6IDQ4MCB9O1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5pbml0Um9vbVNsb3RzKDApO1xuICB9XG5cbiAgYXN5bmMgaHlkcmF0ZVByb2ZpbGUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVkUHJvZmlsZT4+KCdtdXNldW1fcHJvZmlsZScsIERFRkFVTFRfUFJPRklMRSk7XG4gICAgICBpZiAocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMucHJvZmlsZSA9IHtcbiAgICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gTnVtYmVyKHJhdy5oaWdoU2NvcmUpIDogMCxcbiAgICAgICAgICBiZXN0U3Bhcms6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFNwYXJrKSA/IE51bWJlcihyYXcuYmVzdFNwYXJrKSA6IDAsXG4gICAgICAgICAgYmVzdFJhbms6IHR5cGVvZiByYXcuYmVzdFJhbmsgPT09ICdzdHJpbmcnID8gcmF3LmJlc3RSYW5rIDogJycsXG4gICAgICAgICAgcm9vbXNDb21wbGV0ZWQ6IE51bWJlci5pc0Zpbml0ZShyYXcucm9vbXNDb21wbGV0ZWQpID8gTnVtYmVyKHJhdy5yb29tc0NvbXBsZXRlZCkgOiAwLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5wcm9maWxlID0geyAuLi5ERUZBVUxUX1BST0ZJTEUgfTtcbiAgICB9XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgfVxuXG4gIGVuYWJsZUF1dG9TYXZlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUpIHJldHVybjtcbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgbXVzZXVtX3Byb2ZpbGU6IHRoaXMuYnVpbGRVcGRhdGVkUHJvZmlsZSgpLFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDE1MDAwIH0sXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRVcGRhdGVkUHJvZmlsZSgpOiBTYXZlZFByb2ZpbGUge1xuICAgIGNvbnN0IHJhbmsgPSBnZXRDdXJhdG9yUmFuayhNYXRoLm1heCh0aGlzLnByb2ZpbGUuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSkudGl0bGU7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMucHJvZmlsZS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgYmVzdFNwYXJrOiBNYXRoLm1heCh0aGlzLnByb2ZpbGUuYmVzdFNwYXJrLCB0aGlzLnNwYXJrKSxcbiAgICAgIGJlc3RSYW5rOiB0aGlzLnNjb3JlID49IHRoaXMucHJvZmlsZS5oaWdoU2NvcmUgJiYgdGhpcy5zY29yZSA+IDAgPyByYW5rIDogdGhpcy5wcm9maWxlLmJlc3RSYW5rLFxuICAgICAgcm9vbXNDb21wbGV0ZWQ6IHRoaXMucHJvZmlsZS5yb29tc0NvbXBsZXRlZCxcbiAgICB9O1xuICB9XG5cbiAgYXN5bmMgcGVyc2lzdENoZWNrcG9pbnQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5wcm9maWxlID0gdGhpcy5idWlsZFVwZGF0ZWRQcm9maWxlKCk7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHNhdmVTdGF0ZSgnbXVzZXVtX3Byb2ZpbGUnLCB0aGlzLnByb2ZpbGUpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gaWdub3JlIHN0b3JhZ2UgZXJyb3JzIGluIHJlc3RyaWN0ZWQgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgZ2V0IGN1cnJlbnRSb29tKCk6IFJvb21Db25maWcge1xuICAgIHJldHVybiBST09NU1tNYXRoLm1pbih0aGlzLnJvb21JbmRleCwgUk9PTVMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgaW5pdFJvb21TbG90cyhyb29tSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucm9vbUluZGV4ID0gcm9vbUluZGV4O1xuICAgIGNvbnN0IHJvb20gPSB0aGlzLmN1cnJlbnRSb29tO1xuICAgIHRoaXMuc2xvdHMgPSByb29tLnNsb3RzLm1hcCgocykgPT4gKHtcbiAgICAgIHNsb3RJZDogcy5pZCxcbiAgICAgIGFydHdvcmtJZDogbnVsbCxcbiAgICAgIGxlbnNJZDogbnVsbCxcbiAgICAgIHBsYXF1ZVRleHQ6IG51bGwsXG4gICAgICB2aXNpdG9yQXJyaXZlZDogZmFsc2UsXG4gICAgICBjcml0aXF1ZUFuc3dlcmVkOiBmYWxzZSxcbiAgICAgIHZpc2l0b3JRdW90ZUVhcm5lZDogbnVsbCxcbiAgICAgIGxhc3RSZXB1dGF0aW9uRWFybmVkOiAwLFxuICAgIH0pKTtcbiAgfVxuXG4gIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3BhcmsgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgIHRoaXMudXNlZEFydHdvcmtJZHNBY3Jvc3NSdW4uY2xlYXIoKTtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5jbGVhcigpO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gJ3NlbGVjdF9zbG90JztcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gbnVsbDtcbiAgICB0aGlzLmluaXRSb29tU2xvdHMoMCk7XG4gICAgdGhpcy5lbmFibGVBdXRvU2F2ZSgpO1xuICAgIHRoaXMuZW1pdCgncm9vbUNoYW5nZWQnLCAwKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIHRoaXMudHJpZ2dlckNvbmNlcHRPbmNlKCdpbnRyb193ZWxjb21lJyk7XG4gIH1cblxuICBhZHZhbmNlVG9OZXh0Um9vbSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yb29tSW5kZXggKyAxIDwgUk9PTVMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnByb2ZpbGUucm9vbXNDb21wbGV0ZWQgPSBNYXRoLm1heCh0aGlzLnByb2ZpbGUucm9vbXNDb21wbGV0ZWQsIHRoaXMucm9vbUluZGV4ICsgMSk7XG4gICAgICB0aGlzLmluaXRSb29tU2xvdHModGhpcy5yb29tSW5kZXggKyAxKTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gJ2RvbmUnO1xuICAgICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG4gICAgICB0aGlzLmVtaXQoJ3Jvb21DaGFuZ2VkJywgdGhpcy5yb29tSW5kZXgpO1xuICAgICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgICAgIHZvaWQgdGhpcy5wZXJzaXN0Q2hlY2twb2ludCgpO1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdE9uY2UoJ2NvbmNlcHRfcGxhcXVlJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucHJvZmlsZS5yb29tc0NvbXBsZXRlZCA9IE1hdGgubWF4KHRoaXMucHJvZmlsZS5yb29tc0NvbXBsZXRlZCwgUk9PTVMubGVuZ3RoKTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG4gICAgICB0aGlzLmVtaXQoJ2V4aGliaXRpb25GaW5pc2hlZCcpO1xuICAgICAgdm9pZCB0aGlzLnBlcnNpc3RDaGVja3BvaW50KCk7XG4gICAgfVxuICB9XG5cbiAgdHJpZ2dlckNvbmNlcHRPbmNlKGlkOiBDb25jZXB0UG9wdXBJZCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNlZW5Db25jZXB0cy5oYXMoaWQpKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGlkKTtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gYGNvbmNlcHQ6JHtpZH1gO1xuICAgIHRoaXMuZW1pdCgnc2hvd0NvbmNlcHQnLCBpZCk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIGdldFNsb3Qoc2xvdElkOiBzdHJpbmcpOiBFeGhpYml0U2xvdFN0YXRlIHwgdW5kZWZpbmVkIHtcbiAgICByZXR1cm4gdGhpcy5zbG90cy5maW5kKChzKSA9PiBzLnNsb3RJZCA9PT0gc2xvdElkKTtcbiAgfVxuXG4gIGdldFNsb3RJbmRleChzbG90SWQ6IHN0cmluZyk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuc2xvdHMuZmluZEluZGV4KChzKSA9PiBzLnNsb3RJZCA9PT0gc2xvdElkKTtcbiAgfVxuXG4gIGdldERpc3RpbmN0TGVuc2VzSW5Sb29tKCk6IEFlc3RoZXRpY0xlbnNJZFtdIHtcbiAgICBjb25zdCBzZXQgPSBuZXcgU2V0PEFlc3RoZXRpY0xlbnNJZD4oKTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zbG90cykge1xuICAgICAgaWYgKHMubGVuc0lkKSBzZXQuYWRkKHMubGVuc0lkKTtcbiAgICB9XG4gICAgcmV0dXJuIEFycmF5LmZyb20oc2V0KTtcbiAgfVxuXG4gIGdldEN1cmF0ZWRDb3VudCgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnNsb3RzLmZpbHRlcigocykgPT4gcy5hcnR3b3JrSWQgIT09IG51bGwpLmxlbmd0aDtcbiAgfVxuXG4gIGdldEFuc3dlcmVkQ291bnQoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5zbG90cy5maWx0ZXIoKHMpID0+IHMuY3JpdGlxdWVBbnN3ZXJlZCkubGVuZ3RoO1xuICB9XG5cbiAgaXNSb29tQ29tcGxldGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuc2xvdHMubGVuZ3RoID4gMCAmJiB0aGlzLnNsb3RzLmV2ZXJ5KChzKSA9PiBzLmFydHdvcmtJZCAhPT0gbnVsbCAmJiBzLmNyaXRpcXVlQW5zd2VyZWQpO1xuICB9XG5cbiAgY3VyYXRlU2xvdChcbiAgICBzbG90SWQ6IHN0cmluZyxcbiAgICBhcnR3b3JrSWQ6IHN0cmluZyxcbiAgICBsZW5zSWQ6IEFlc3RoZXRpY0xlbnNJZCxcbiAgICBwbGFxdWVUZXh0OiBzdHJpbmcgfCBudWxsLFxuICApOiBib29sZWFuIHtcbiAgICBjb25zdCBzbG90ID0gdGhpcy5nZXRTbG90KHNsb3RJZCk7XG4gICAgY29uc3QgYXJ0d29yayA9IGdldEFydHdvcmtCeUlkKGFydHdvcmtJZCk7XG4gICAgaWYgKCFzbG90IHx8ICFhcnR3b3JrKSByZXR1cm4gZmFsc2U7XG5cbiAgICBpZiAoc2xvdC5hcnR3b3JrSWQgJiYgc2xvdC5hcnR3b3JrSWQgIT09IGFydHdvcmtJZCkge1xuICAgICAgdGhpcy51c2VkQXJ0d29ya0lkc0Fjcm9zc1J1bi5kZWxldGUoc2xvdC5hcnR3b3JrSWQpO1xuICAgIH1cblxuICAgIHNsb3QuYXJ0d29ya0lkID0gYXJ0d29ya0lkO1xuICAgIHNsb3QubGVuc0lkID0gbGVuc0lkO1xuICAgIHNsb3QucGxhcXVlVGV4dCA9IHBsYXF1ZVRleHQgfHwgYXJ0d29yay5wbGFxdWVPcHRpb25zWzBdO1xuICAgIHNsb3QudmlzaXRvckFycml2ZWQgPSBmYWxzZTtcbiAgICBzbG90LmNyaXRpcXVlQW5zd2VyZWQgPSBmYWxzZTtcbiAgICB0aGlzLnVzZWRBcnR3b3JrSWRzQWNyb3NzUnVuLmFkZChhcnR3b3JrSWQpO1xuXG4gICAgLy8gQmFzZSBwbGFjZW1lbnQgcmV3YXJkXG4gICAgY29uc3Qgc3Ryb25nRml0ID0gYXJ0d29yay5zdHJvbmdMZW5zZXMuaW5jbHVkZXMobGVuc0lkKTtcbiAgICB0aGlzLnNjb3JlICs9IHN0cm9uZ0ZpdCA/IDUwIDogMzA7XG4gICAgdGhpcy5zcGFyayArPSBzdHJvbmdGaXQgPyAxNSA6IDEwO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAnc2VsZWN0X3Nsb3QnIHx8IHRoaXMudHV0b3JpYWxTdGVwID09PSAnY3VyYXRlX2ZpcnN0Jykge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAnYW5zd2VyX3Zpc2l0b3InO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnc2xvdEN1cmF0ZWQnLCB7IHNsb3RJZCwgYXJ0d29ya0lkLCBsZW5zSWQsIHN0cm9uZ0ZpdCB9KTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgbWFya1Zpc2l0b3JBcnJpdmVkKHNsb3RJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3Qgc2xvdCA9IHRoaXMuZ2V0U2xvdChzbG90SWQpO1xuICAgIGlmICghc2xvdCB8fCBzbG90LnZpc2l0b3JBcnJpdmVkKSByZXR1cm47XG4gICAgc2xvdC52aXNpdG9yQXJyaXZlZCA9IHRydWU7XG4gICAgdGhpcy5lbWl0KCd2aXNpdG9yQXJyaXZlZCcsIHNsb3RJZCk7XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnKTtcblxuICAgIGlmICh0aGlzLnJvb21JbmRleCA9PT0gMCAmJiB0aGlzLmdldEFuc3dlcmVkQ291bnQoKSA9PT0gMCkge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdE9uY2UoJ2NvbmNlcHRfY3JpdGlxdWUnKTtcbiAgICB9XG4gIH1cblxuICByZXNvbHZlQ3JpdGlxdWUoc2xvdElkOiBzdHJpbmcsIGNob2ljZUlkOiBzdHJpbmcpOiBDcml0aXF1ZVJlc29sdXRpb24gfCBudWxsIHtcbiAgICBjb25zdCBzbG90ID0gdGhpcy5nZXRTbG90KHNsb3RJZCk7XG4gICAgaWYgKCFzbG90IHx8ICFzbG90LmFydHdvcmtJZCB8fCAhc2xvdC5sZW5zSWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGFydHdvcmsgPSBnZXRBcnR3b3JrQnlJZChzbG90LmFydHdvcmtJZCk7XG4gICAgaWYgKCFhcnR3b3JrKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjaG9pY2UgPSBhcnR3b3JrLmNyaXRpcXVlLmNob2ljZXMuZmluZCgoYykgPT4gYy5pZCA9PT0gY2hvaWNlSWQpO1xuICAgIGlmICghY2hvaWNlKSByZXR1cm4gbnVsbDtcblxuICAgIGNvbnN0IG1hdGNoZWRMZW5zID0gY2hvaWNlLmxlbnNJZCA9PT0gc2xvdC5sZW5zSWQ7XG4gICAgY29uc3Qgc3Ryb25nQXJ0d29ya0xlbnMgPVxuICAgICAgY2hvaWNlLmxlbnNJZCAhPT0gJ3dlYWsnICYmIGFydHdvcmsuc3Ryb25nTGVuc2VzLmluY2x1ZGVzKGNob2ljZS5sZW5zSWQpO1xuXG4gICAgbGV0IHJlcCA9IGNob2ljZS5yZXB1dGF0aW9uQmFzZTtcbiAgICBsZXQgc3BrID0gY2hvaWNlLnNwYXJrQmFzZTtcbiAgICBpZiAobWF0Y2hlZExlbnMpIHtcbiAgICAgIHJlcCArPSA0NTtcbiAgICAgIHNwayArPSAxNTtcbiAgICB9XG4gICAgaWYgKHN0cm9uZ0FydHdvcmtMZW5zKSB7XG4gICAgICByZXAgKz0gMjA7XG4gICAgICBzcGsgKz0gNTtcbiAgICB9XG5cbiAgICBpZiAoIXNsb3QuY3JpdGlxdWVBbnN3ZXJlZCkge1xuICAgICAgdGhpcy5zY29yZSArPSByZXA7XG4gICAgICB0aGlzLnNwYXJrICs9IHNwaztcbiAgICAgIHNsb3QuY3JpdGlxdWVBbnN3ZXJlZCA9IHRydWU7XG4gICAgICBzbG90LnZpc2l0b3JRdW90ZUVhcm5lZCA9IGNob2ljZS52aXNpdG9yUmVwbHk7XG4gICAgICBzbG90Lmxhc3RSZXB1dGF0aW9uRWFybmVkID0gcmVwO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gJ2Fuc3dlcl92aXNpdG9yJykge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSB0aGlzLmlzUm9vbUNvbXBsZXRlKCkgPyAnZG9uZScgOiAnZmluaXNoX3Jvb20nO1xuICAgIH0gZWxzZSBpZiAodGhpcy5pc1Jvb21Db21wbGV0ZSgpKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9ICdkb25lJztcbiAgICB9XG5cbiAgICBjb25zdCByZXN1bHQ6IENyaXRpcXVlUmVzb2x1dGlvbiA9IHtcbiAgICAgIHNsb3RJZCxcbiAgICAgIGNob2ljZSxcbiAgICAgIG1hdGNoZWRMZW5zLFxuICAgICAgc3Ryb25nQXJ0d29ya0xlbnMsXG4gICAgICByZXB1dGF0aW9uRWFybmVkOiByZXAsXG4gICAgICBzcGFya0Vhcm5lZDogc3BrLFxuICAgIH07XG5cbiAgICB0aGlzLmVtaXQoJ2NyaXRpcXVlUmVzb2x2ZWQnLCByZXN1bHQpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJyk7XG5cbiAgICBpZiAodGhpcy5pc1Jvb21Db21wbGV0ZSgpKSB7XG4gICAgICAvLyBSb29tIGJhbGFuY2UgYm9udXMhXG4gICAgICBjb25zdCBkaXN0aW5jdENvdW50ID0gdGhpcy5nZXREaXN0aW5jdExlbnNlc0luUm9vbSgpLmxlbmd0aDtcbiAgICAgIGNvbnN0IG1lZXRzQmFsYW5jZSA9IGRpc3RpbmN0Q291bnQgPj0gdGhpcy5jdXJyZW50Um9vbS5taW5EaXN0aW5jdExlbnNlcztcbiAgICAgIGlmIChtZWV0c0JhbGFuY2UpIHtcbiAgICAgICAgdGhpcy5zY29yZSArPSAxMDA7XG4gICAgICAgIHRoaXMuc3BhcmsgKz0gMzA7XG4gICAgICB9XG4gICAgICB2b2lkIHRoaXMucGVyc2lzdENoZWNrcG9pbnQoKTtcbiAgICAgIHRoaXMuZW1pdCgncm9vbUNvbXBsZXRlZCcsIHtcbiAgICAgICAgcm9vbTogdGhpcy5jdXJyZW50Um9vbSxcbiAgICAgICAgZGlzdGluY3RMZW5zZXM6IGRpc3RpbmN0Q291bnQsXG4gICAgICAgIG1lZXRzQmFsYW5jZSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHJldHVybiByZXN1bHQ7XG4gIH1cblxuICBnZXRBdmFpbGFibGVBcnR3b3Jrc0ZvclNsb3Qoc2xvdElkOiBzdHJpbmcpOiB7IGFydHdvcms6IHR5cGVvZiBBUlRXT1JLU1tudW1iZXJdOyB1c2VkRWxzZXdoZXJlOiBib29sZWFuIH1bXSB7XG4gICAgY29uc3Qgc2xvdCA9IHRoaXMuZ2V0U2xvdChzbG90SWQpO1xuICAgIGNvbnN0IHJvb21TbG90Q2ZnID0gdGhpcy5jdXJyZW50Um9vbS5zbG90cy5maW5kKChzKSA9PiBzLmlkID09PSBzbG90SWQpO1xuICAgIGNvbnN0IGRpc3BsYXlUeXBlID0gcm9vbVNsb3RDZmc/LmRpc3BsYXlUeXBlO1xuXG4gICAgLy8gU29ydCBtYXRjaGluZyBkaXNwbGF5VHlwZSBmaXJzdCwgdGhlbiBvdGhlcnMgc28gcGxheWVyIGFsd2F5cyBoYXMgY2hvaWNlc1xuICAgIGNvbnN0IHNvcnRlZCA9IFsuLi5BUlRXT1JLU10uc29ydCgoYSwgYikgPT4ge1xuICAgICAgY29uc3QgYU1hdGNoID0gYS5kaXNwbGF5VHlwZSA9PT0gZGlzcGxheVR5cGUgPyAwIDogMTtcbiAgICAgIGNvbnN0IGJNYXRjaCA9IGIuZGlzcGxheVR5cGUgPT09IGRpc3BsYXlUeXBlID8gMCA6IDE7XG4gICAgICByZXR1cm4gYU1hdGNoIC0gYk1hdGNoO1xuICAgIH0pO1xuXG4gICAgcmV0dXJuIHNvcnRlZC5tYXAoKGFydHdvcmspID0+IHtcbiAgICAgIGNvbnN0IHVzZWRFbHNld2hlcmUgPVxuICAgICAgICB0aGlzLnVzZWRBcnR3b3JrSWRzQWNyb3NzUnVuLmhhcyhhcnR3b3JrLmlkKSAmJiBzbG90Py5hcnR3b3JrSWQgIT09IGFydHdvcmsuaWQ7XG4gICAgICByZXR1cm4geyBhcnR3b3JrLCB1c2VkRWxzZXdoZXJlIH07XG4gICAgfSk7XG4gIH1cblxuICBnZXRHdWlkZUluc3RydWN0aW9uKCk6IHsgYmFkZ2U6IHN0cmluZzsgdGV4dDogc3RyaW5nIH0ge1xuICAgIGNvbnN0IHdhaXRpbmdWaXNpdG9yID0gdGhpcy5zbG90cy5maW5kKChzKSA9PiBzLmFydHdvcmtJZCAmJiBzLnZpc2l0b3JBcnJpdmVkICYmICFzLmNyaXRpcXVlQW5zd2VyZWQpO1xuICAgIGNvbnN0IGFwcHJvYWNoaW5nVmlzaXRvciA9IHRoaXMuc2xvdHMuZmluZCgocykgPT4gcy5hcnR3b3JrSWQgJiYgIXMudmlzaXRvckFycml2ZWQgJiYgIXMuY3JpdGlxdWVBbnN3ZXJlZCk7XG4gICAgY29uc3QgZW1wdHlTbG90ID0gdGhpcy5zbG90cy5maW5kKChzKSA9PiAhcy5hcnR3b3JrSWQpO1xuXG4gICAgaWYgKHRoaXMucm9vbUluZGV4ID09PSAwKSB7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09ICdzZWxlY3Rfc2xvdCcgJiYgZW1wdHlTbG90KSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgYmFkZ2U6ICdTdGVwIDEgb2YgMycsXG4gICAgICAgICAgdGV4dDogJ1RhcCBhIGdsb3dpbmcgZ2FsbGVyeSBmcmFtZSBvciBtYXJibGUgcGVkZXN0YWwgdG8gcGxhY2UgeW91ciBmaXJzdCBhcnR3b3JrLicsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICBpZiAod2FpdGluZ1Zpc2l0b3IpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBiYWRnZTogJ1N0ZXAgMiBvZiAzJyxcbiAgICAgICAgICB0ZXh0OiAnQSBtdXNldW0gdmlzaXRvciBoYXMgYSBxdWVzdGlvbiEgVGFwIHRoZWlyIFwiP1wiIGJ1YmJsZSB0byBkZWZlbmQgeW91ciBleGhpYml0LicsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICBpZiAoYXBwcm9hY2hpbmdWaXNpdG9yKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgYmFkZ2U6ICdTdGVwIDIgb2YgMycsXG4gICAgICAgICAgdGV4dDogJ0EgbXVzZXVtIHZpc2l0b3IgaXMgc3Ryb2xsaW5nIG92ZXIgdG8gaW5zcGVjdCB5b3VyIG5ldyBleGhpYml0Li4uJyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIGlmIChlbXB0eVNsb3QpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBiYWRnZTogJ1N0ZXAgMyBvZiAzJyxcbiAgICAgICAgICB0ZXh0OiBgQ3VyYXRlIHRoZSByZW1haW5pbmcgZXhoaWJpdHMgKCR7dGhpcy5nZXRDdXJhdGVkQ291bnQoKX0vJHt0aGlzLnNsb3RzLmxlbmd0aH0pIGFuZCBhbnN3ZXIgZWFjaCB2aXNpdG9yIWAsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHdhaXRpbmdWaXNpdG9yKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBiYWRnZTogJ1Zpc2l0b3IgQ3JpdGlxdWUnLFxuICAgICAgICB0ZXh0OiAnVGFwIHRoZSB2aXNpdG9yIHdpdGggdGhlIFwiP1wiIGJ1YmJsZSB0byBkaXNjdXNzIHlvdXIgYWVzdGhldGljIGxlbnMhJyxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgaWYgKGVtcHR5U2xvdCkge1xuICAgICAgY29uc3QgZGlzdGluY3QgPSB0aGlzLmdldERpc3RpbmN0TGVuc2VzSW5Sb29tKCkubGVuZ3RoO1xuICAgICAgY29uc3QgZ29hbCA9IHRoaXMuY3VycmVudFJvb20ubWluRGlzdGluY3RMZW5zZXM7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBiYWRnZTogdGhpcy5jdXJyZW50Um9vbS5yZXF1aXJlUGxhcXVlID8gJ1Jvb20gMiBHb2FsJyA6ICdDdXJhdG9yIEdvYWwnLFxuICAgICAgICB0ZXh0OiBgUGxhY2UgYXJ0d29ya3MgaW4gb3BlbiBzdGF0aW9ucyAoJHt0aGlzLmdldEN1cmF0ZWRDb3VudCgpfS8ke3RoaXMuc2xvdHMubGVuZ3RofSkuIERpc3RpbmN0IGxlbnNlcyB1c2VkOiAke2Rpc3RpbmN0fS8ke2dvYWx9LmAsXG4gICAgICB9O1xuICAgIH1cblxuICAgIHJldHVybiB7XG4gICAgICBiYWRnZTogJ0V4aGliaXRpb24gUmVhZHknLFxuICAgICAgdGV4dDogJ0FsbCBleGhpYml0cyBjdXJhdGVkIGFuZCBkZWZlbmRlZCEgUmV2aWV3IHlvdXIgZ2FsbGVyeSByZXN1bHRzLicsXG4gICAgfTtcbiAgfVxuXG4gIGdldFNuYXBzaG90KCk6IEdhbWVTY3JlZW5TdGF0ZSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICByb29tSW5kZXg6IHRoaXMucm9vbUluZGV4LFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBzcGFyazogdGhpcy5zcGFyayxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgY3VyYXRlZENvdW50OiB0aGlzLmdldEN1cmF0ZWRDb3VudCgpLFxuICAgICAgYW5zd2VyZWRDb3VudDogdGhpcy5nZXRBbnN3ZXJlZENvdW50KCksXG4gICAgICB0b3RhbFNsb3RzOiB0aGlzLnNsb3RzLmxlbmd0aCxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBhY3RpdmVNb2RhbDogdGhpcy5hY3RpdmVNb2RhbCxcbiAgICAgIHBsYXllcjogeyB4OiBNYXRoLnJvdW5kKHRoaXMucGxheWVyUG9zLngpLCB5OiBNYXRoLnJvdW5kKHRoaXMucGxheWVyUG9zLnkpIH0sXG4gICAgfTtcbiAgfVxuXG4gIGdldExlbnNTdW1tYXJ5KGxlbnNJZDogQWVzdGhldGljTGVuc0lkKSB7XG4gICAgcmV0dXJuIEFFU1RIRVRJQ19MRU5TRVNbbGVuc0lkXTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIEFFU1RIRVRJQ19MRU5TRVMsXG4gIENPTkNFUFRfUE9QVVBTLFxuICBMRU5TX09SREVSLFxuICBST09NUyxcbiAgZ2V0QXJ0d29ya0J5SWQsXG4gIGdldEN1cmF0b3JSYW5rLFxufSBmcm9tICcuLi9kYXRhL2NvbnRlbnQnO1xuaW1wb3J0IHR5cGUgeyBHYWxsZXJ5QXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IENyaXRpcXVlUmVzb2x1dGlvbiwgR2FsbGVyeUdhbWVTdGF0ZSB9IGZyb20gJy4uL3N0YXRlJztcbmltcG9ydCB0eXBlIHsgQWVzdGhldGljTGVuc0lkLCBDb25jZXB0UG9wdXBJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgVklTSVRPUl9QT1JUUkFJVFM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIHN0dWRlbnQ6ICdhc3NldHMvc3ByaXRlcy9wb3J0cmFpdHMvdmlzaXRvcl9zdHVkZW50LnBuZycsXG4gIHNrZXB0aWM6ICdhc3NldHMvc3ByaXRlcy9wb3J0cmFpdHMvdmlzaXRvcl9za2VwdGljLnBuZycsXG4gIGxvdmVyOiAnYXNzZXRzL3Nwcml0ZXMvcG9ydHJhaXRzL3Zpc2l0b3JfbG92ZXIucG5nJyxcbn07XG5cbmV4cG9ydCBjbGFzcyBPdmVybGF5VUkge1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YXRlOiBHYWxsZXJ5R2FtZVN0YXRlO1xuICBwcml2YXRlIHJlYWRvbmx5IGF1ZGlvOiBHYWxsZXJ5QXVkaW87XG5cbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zY3JlZW4nKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVCZXN0UmVjb3JkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3QtcmVjb3JkJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFJvb21OYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yb29tLW5hbWUnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkUHJvZ3Jlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByb2dyZXNzJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRTcGFyayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3BhcmsnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkTGVuc0RvdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxlbnMtZG90cycpITtcbiAgcHJpdmF0ZSByZWFkb25seSBndWlkZUJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLWJhZGdlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGd1aWRlVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdndWlkZS10ZXh0JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHF1aWNrQWN0aW9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdxdWljay1hY3Rpb25zJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bkdsb3NzYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBtb2RhbEhvc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtaG9zdCcpITtcblxuICBwcml2YXRlIHBlbmRpbmdSb29tQ29tcGxldGU6IHsgZGlzdGluY3RMZW5zZXM6IG51bWJlcjsgbWVldHNCYWxhbmNlOiBib29sZWFuIH0gfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihzdGF0ZTogR2FsbGVyeUdhbWVTdGF0ZSwgYXVkaW86IEdhbGxlcnlBdWRpbykge1xuICAgIHRoaXMuc3RhdGUgPSBzdGF0ZTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwbGFjZScpO1xuICAgICAgdGhpcy5zdGF0ZS5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwbGFjZScpO1xuICAgICAgICB0aGlzLnN0YXRlLnN0YXJ0TmV3UnVuKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkdsb3NzYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0b29sdGlwJyk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU291bmQgT2ZmJyA6ICdTb3VuZCBPbic7XG4gICAgfSk7XG5cbiAgICB0aGlzLnN0YXRlLm9uKCdzdGF0ZUNoYW5nZWQnLCAoKSA9PiB0aGlzLnJlbmRlckh1ZCgpKTtcbiAgICB0aGlzLnN0YXRlLm9uKCdzaG93Q29uY2VwdCcsIChpZDogQ29uY2VwdFBvcHVwSWQpID0+IHRoaXMub3BlbkNvbmNlcHRNb2RhbChpZCkpO1xuICAgIHRoaXMuc3RhdGUub24oJ3JlcXVlc3RPcGVuQ3VyYXRpb24nLCAoc2xvdElkOiBzdHJpbmcpID0+IHRoaXMub3BlbkN1cmF0aW9uTW9kYWwoc2xvdElkKSk7XG4gICAgdGhpcy5zdGF0ZS5vbigncmVxdWVzdE9wZW5Dcml0aXF1ZScsIChzbG90SWQ6IHN0cmluZykgPT4gdGhpcy5vcGVuQ3JpdGlxdWVNb2RhbChzbG90SWQpKTtcbiAgICB0aGlzLnN0YXRlLm9uKCdyb29tQ29tcGxldGVkJywgKGluZm86IHsgZGlzdGluY3RMZW5zZXM6IG51bWJlcjsgbWVldHNCYWxhbmNlOiBib29sZWFuIH0pID0+IHtcbiAgICAgIHRoaXMucGVuZGluZ1Jvb21Db21wbGV0ZSA9IGluZm87XG4gICAgfSk7XG4gICAgdGhpcy5zdGF0ZS5vbignZXhoaWJpdGlvbkZpbmlzaGVkJywgKCkgPT4gdGhpcy5vcGVuRmluYWxTdW1tYXJ5TW9kYWwoKSk7XG5cbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdTb3VuZCBPZmYnIDogJ1NvdW5kIE9uJztcbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJIdWQoKTogdm9pZCB7XG4gICAgY29uc3QgaXNUaXRsZSA9IHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIHRoaXMudGl0bGVTY3JlZW4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzVGl0bGUpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzVGl0bGUpO1xuICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzVGl0bGUpO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUucHJvZmlsZS5oaWdoU2NvcmUgPiAwKSB7XG4gICAgICB0aGlzLnRpdGxlQmVzdFJlY29yZC50ZXh0Q29udGVudCA9IGBCZXN0IFJlcHV0YXRpb246ICR7dGhpcy5zdGF0ZS5wcm9maWxlLmhpZ2hTY29yZX0gXHUyMDIyICR7dGhpcy5zdGF0ZS5wcm9maWxlLmJlc3RSYW5rIHx8ICdDdXJhdG9yJ31gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRpdGxlQmVzdFJlY29yZC50ZXh0Q29udGVudCA9ICdJbnRlcmFjdGl2ZSBLXHUyMDEzMTIgQWVzdGhldGljcyAmIE11c2V1bSBDdXJhdGlvbic7XG4gICAgfVxuXG4gICAgaWYgKGlzVGl0bGUpIHJldHVybjtcblxuICAgIGNvbnN0IHJvb20gPSB0aGlzLnN0YXRlLmN1cnJlbnRSb29tO1xuICAgIHRoaXMuaHVkUm9vbU5hbWUudGV4dENvbnRlbnQgPSByb29tLnRpdGxlO1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3MudGV4dENvbnRlbnQgPSBgJHt0aGlzLnN0YXRlLmdldEFuc3dlcmVkQ291bnQoKX0vJHt0aGlzLnN0YXRlLnNsb3RzLmxlbmd0aH0gRGVmZW5kZWRgO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zdGF0ZS5zY29yZSk7XG4gICAgdGhpcy5odWRTcGFyay50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnN0YXRlLnNwYXJrKTtcblxuICAgIC8vIFJlbmRlciA0IGNvbG9yLWNvZGVkIGxlbnMgZG90c1xuICAgIGNvbnN0IGFjdGl2ZUxlbnNlcyA9IG5ldyBTZXQodGhpcy5zdGF0ZS5nZXREaXN0aW5jdExlbnNlc0luUm9vbSgpKTtcbiAgICB0aGlzLmh1ZExlbnNEb3RzLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgbGlkIG9mIExFTlNfT1JERVIpIHtcbiAgICAgIGNvbnN0IGRlZiA9IEFFU1RIRVRJQ19MRU5TRVNbbGlkXTtcbiAgICAgIGNvbnN0IGRvdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGRvdC5jbGFzc05hbWUgPSBgbGVucy1kb3Qke2FjdGl2ZUxlbnNlcy5oYXMobGlkKSA/ICcgYWN0aXZlJyA6ICcnfWA7XG4gICAgICBkb3Quc3R5bGUuYmFja2dyb3VuZENvbG9yID0gZGVmLmNvbG9ySGV4O1xuICAgICAgZG90LnRpdGxlID0gYCR7ZGVmLm5hbWV9ICgke2RlZi5mb3JtYWxUZXJtfSlgO1xuICAgICAgdGhpcy5odWRMZW5zRG90cy5hcHBlbmRDaGlsZChkb3QpO1xuICAgIH1cblxuICAgIC8vIEd1aWRlIGJhbm5lclxuICAgIGNvbnN0IGd1aWRlID0gdGhpcy5zdGF0ZS5nZXRHdWlkZUluc3RydWN0aW9uKCk7XG4gICAgdGhpcy5ndWlkZUJhZGdlLnRleHRDb250ZW50ID0gZ3VpZGUuYmFkZ2U7XG4gICAgdGhpcy5ndWlkZVRleHQudGV4dENvbnRlbnQgPSBndWlkZS50ZXh0O1xuXG4gICAgLy8gSGVscGZ1bCBxdWljay1hY3Rpb24gYnV0dG9uIHdoZW4gYSB2aXNpdG9yIGlzIHdhaXRpbmcgb3Igcm9vbSBpcyByZWFkeVxuICAgIHRoaXMucXVpY2tBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IHdhaXRpbmdTbG90ID0gdGhpcy5zdGF0ZS5zbG90cy5maW5kKChzKSA9PiBzLmFydHdvcmtJZCAmJiBzLnZpc2l0b3JBcnJpdmVkICYmICFzLmNyaXRpcXVlQW5zd2VyZWQpO1xuICAgIGlmICh3YWl0aW5nU2xvdCAmJiAhdGhpcy5zdGF0ZS5hY3RpdmVNb2RhbCkge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdidG4gYnRuLXByaW1hcnknO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gJ0Fuc3dlciBXYWl0aW5nIFZpc2l0b3IgKD8pJztcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkaWFsb2d1ZScpO1xuICAgICAgICB0aGlzLm9wZW5Dcml0aXF1ZU1vZGFsKHdhaXRpbmdTbG90LnNsb3RJZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMucXVpY2tBY3Rpb25zLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLmlzUm9vbUNvbXBsZXRlKCkgJiYgIXRoaXMuc3RhdGUuYWN0aXZlTW9kYWwgJiYgdGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdidG4gYnRuLXByaW1hcnknO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gdGhpcy5zdGF0ZS5yb29tSW5kZXggKyAxIDwgUk9PTVMubGVuZ3RoID8gJ09wZW4gUm9vbSBSZXZpZXcgXHUyMTkyJyA6ICdWaWV3IEZpbmFsIFJhbmsgXHUyMTkyJztcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdyb29tX2NvbXBsZXRlJyk7XG4gICAgICAgIHRoaXMub3BlblJvb21SZXZpZXdNb2RhbCgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnF1aWNrQWN0aW9ucy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsSG9zdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsSG9zdC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZU1vZGFsID0gbnVsbDtcbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICB9XG5cbiAgb3BlbkNvbmNlcHRNb2RhbChpZDogQ29uY2VwdFBvcHVwSWQpOiB2b2lkIHtcbiAgICBjb25zdCBkZWYgPSBDT05DRVBUX1BPUFVQU1tpZF07XG4gICAgaWYgKCFkZWYpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Rvb2x0aXAnKTtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZU1vZGFsID0gYGNvbmNlcHQ6JHtpZH1gO1xuXG4gICAgY29uc3QgcGFyYWdyYXBoc0h0bWwgPSBkZWYucGFyYWdyYXBoc1xuICAgICAgLm1hcCgocCkgPT4gYDxwIHN0eWxlPVwibWFyZ2luOjAgMCA4cHggMDsgd2hpdGUtc3BhY2U6IHByZS1saW5lOyBmb250LXNpemU6MTVweDsgbGluZS1oZWlnaHQ6MS41O1wiPiR7ZXNjYXBlSHRtbChwKX08L3A+YClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMubW9kYWxIb3N0LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1wYW5lbCBuYXJyb3dcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdGlvbi1sYWJlbFwiIHN0eWxlPVwibWFyZ2luLWJvdHRvbToycHg7XCI+JHtlc2NhcGVIdG1sKGRlZi5iYWRnZSl9PC9kaXY+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7ZXNjYXBlSHRtbChkZWYudGl0bGUpfTwvaDI+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgICR7cGFyYWdyYXBoc0h0bWx9XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtYm94XCI+PHN0cm9uZz4ke2VzY2FwZUh0bWwoZGVmLmhpZ2hsaWdodCl9PC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1jb25jZXB0LW9rXCI+JHtlc2NhcGVIdG1sKGRlZi5jdGEpfTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5tb2RhbEhvc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCBva0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1vaycpITtcbiAgICBva0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndG9vbHRpcCcpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAvLyBJZiB0aGlzIHdhcyB0aGUgY3JpdGlxdWUgY29uY2VwdCBwb3B1cCwganVtcCByaWdodCBpbnRvIHRoZSB3YWl0aW5nIHZpc2l0b3IhXG4gICAgICBpZiAoaWQgPT09ICdjb25jZXB0X2NyaXRpcXVlJykge1xuICAgICAgICBjb25zdCB3YWl0aW5nID0gdGhpcy5zdGF0ZS5zbG90cy5maW5kKChzKSA9PiBzLmFydHdvcmtJZCAmJiBzLnZpc2l0b3JBcnJpdmVkICYmICFzLmNyaXRpcXVlQW5zd2VyZWQpO1xuICAgICAgICBpZiAod2FpdGluZykge1xuICAgICAgICAgIHRoaXMub3BlbkNyaXRpcXVlTW9kYWwod2FpdGluZy5zbG90SWQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBvcGVuR2xvc3NhcnlNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZU1vZGFsID0gJ2dsb3NzYXJ5JztcbiAgICBjb25zdCBjYXJkc0h0bWwgPSBMRU5TX09SREVSLm1hcCgobGlkKSA9PiB7XG4gICAgICBjb25zdCBsID0gQUVTVEhFVElDX0xFTlNFU1tsaWRdO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImxlbnMtY2FyZFwiIHN0eWxlPVwiYm9yZGVyLWxlZnQ6IDVweCBzb2xpZCAke2wuY29sb3JIZXh9OyBjdXJzb3I6IGRlZmF1bHQ7XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxlbnMtY2FyZC1oZWFkXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImxlbnMtY2FyZC1uYW1lXCIgc3R5bGU9XCJjb2xvcjoke2wuY29sb3JIZXh9XCI+JHtlc2NhcGVIdG1sKGwubmFtZSl9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsZW5zLWNhcmQtYWthXCI+JHtlc2NhcGVIdG1sKGwuZm9ybWFsVGVybSl9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZW5zLWNhcmQtZGVzY1wiIHN0eWxlPVwiY29sb3I6dmFyKC0taW5rKTtcIj4ke2VzY2FwZUh0bWwobC5zaG9ydERlZil9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxlbnMtY2FyZC1kZXNjXCI+PGVtPkV4YW1wbGU6PC9lbT4gJHtlc2NhcGVIdG1sKGwucGxhaW5FeGFtcGxlKX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5tb2RhbEhvc3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXBhbmVsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24tbGFiZWxcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206MnB4O1wiPlBsYWluLUxhbmd1YWdlIEd1aWRlPC9kaXY+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlRoZSA0IEFlc3RoZXRpYyBMZW5zZXM8L2gyPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1zdWJ0aXRsZVwiPlBoaWxvc29waGVycyB1c2UgdGhlc2UgZm91ciBpZGVhcyB0byBleHBsYWluIHdoeSBhcnR3b3JrcyBtb3ZlIHVzLjwvcD5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0biBidG4tc2Vjb25kYXJ5XCIgaWQ9XCJidG4tZ2xvc3NhcnktY2xvc2VcIj5DbG9zZTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibGVucy1ncmlkXCI+JHtjYXJkc0h0bWx9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm1vZGFsSG9zdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0b29sdGlwJyk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIG9wZW5DdXJhdGlvbk1vZGFsKHNsb3RJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3Qgc2xvdCA9IHRoaXMuc3RhdGUuZ2V0U2xvdChzbG90SWQpO1xuICAgIGNvbnN0IHJvb21TbG90ID0gdGhpcy5zdGF0ZS5jdXJyZW50Um9vbS5zbG90cy5maW5kKChzKSA9PiBzLmlkID09PSBzbG90SWQpO1xuICAgIGlmICghc2xvdCB8fCAhcm9vbVNsb3QpIHJldHVybjtcblxuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndG9vbHRpcCcpO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlTW9kYWwgPSBgY3VyYXRlOiR7c2xvdElkfWA7XG5cbiAgICBjb25zdCBhdmFpbGFibGUgPSB0aGlzLnN0YXRlLmdldEF2YWlsYWJsZUFydHdvcmtzRm9yU2xvdChzbG90SWQpO1xuICAgIGxldCBzZWxlY3RlZEFydElkOiBzdHJpbmcgPVxuICAgICAgc2xvdC5hcnR3b3JrSWQgfHwgYXZhaWxhYmxlLmZpbmQoKGEpID0+ICFhLnVzZWRFbHNld2hlcmUpPy5hcnR3b3JrLmlkIHx8IGF2YWlsYWJsZVswXS5hcnR3b3JrLmlkO1xuICAgIGxldCBzZWxlY3RlZExlbnM6IEFlc3RoZXRpY0xlbnNJZCA9IHNsb3QubGVuc0lkIHx8ICdmb3JtJztcbiAgICBsZXQgc2VsZWN0ZWRQbGFxdWVJZHggPSAwO1xuXG4gICAgY29uc3QgcmVxdWlyZVBsYXF1ZSA9IHRoaXMuc3RhdGUuY3VycmVudFJvb20ucmVxdWlyZVBsYXF1ZTtcblxuICAgIGNvbnN0IHJlbmRlckJvZHkgPSAoKSA9PiB7XG4gICAgICBjb25zdCBzZWxlY3RlZEFydCA9IGdldEFydHdvcmtCeUlkKHNlbGVjdGVkQXJ0SWQpITtcbiAgICAgIGlmIChzZWxlY3RlZFBsYXF1ZUlkeCA+PSBzZWxlY3RlZEFydC5wbGFxdWVPcHRpb25zLmxlbmd0aCkge1xuICAgICAgICBzZWxlY3RlZFBsYXF1ZUlkeCA9IDA7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGFydENhcmRzSHRtbCA9IGF2YWlsYWJsZVxuICAgICAgICAubWFwKCh7IGFydHdvcmssIHVzZWRFbHNld2hlcmUgfSkgPT4ge1xuICAgICAgICAgIGNvbnN0IHNlbCA9IGFydHdvcmsuaWQgPT09IHNlbGVjdGVkQXJ0SWQgPyAnc2VsZWN0ZWQnIDogJyc7XG4gICAgICAgICAgY29uc3QgdXNlZCA9IHVzZWRFbHNld2hlcmUgPyAndXNlZCcgOiAnJztcbiAgICAgICAgICBjb25zdCB0YWcgPSB1c2VkRWxzZXdoZXJlID8gJ0FscmVhZHkgUGxhY2VkJyA6IGFydHdvcmsubWVkaXVtO1xuICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImFydC1jYXJkICR7c2VsfSAke3VzZWR9XCIgZGF0YS1hcnQ9XCIke2FydHdvcmsuaWR9XCIgJHt1c2VkRWxzZXdoZXJlID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImFydC10aHVtYi13cmFwXCI+XG4gICAgICAgICAgICAgICAgPGltZyBzcmM9XCIke2FydHdvcmsudGh1bWJQYXRofVwiIGFsdD1cIiR7ZXNjYXBlSHRtbChhcnR3b3JrLnRpdGxlKX1cIiAvPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImFydC1jYXJkLXRpdGxlXCI+JHtlc2NhcGVIdG1sKGFydHdvcmsudGl0bGUpfTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYXJ0LWNhcmQtbWV0YVwiPiR7ZXNjYXBlSHRtbCh0YWcpfTwvZGl2PlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgYDtcbiAgICAgICAgfSlcbiAgICAgICAgLmpvaW4oJycpO1xuXG4gICAgICBjb25zdCBsZW5zQ2FyZHNIdG1sID0gTEVOU19PUkRFUi5tYXAoKGxpZCkgPT4ge1xuICAgICAgICBjb25zdCBsID0gQUVTVEhFVElDX0xFTlNFU1tsaWRdO1xuICAgICAgICBjb25zdCBzZWwgPSBsaWQgPT09IHNlbGVjdGVkTGVucyA/ICdzZWxlY3RlZCcgOiAnJztcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImxlbnMtY2FyZCAke3NlbH1cIiBkYXRhLWxlbnM9XCIke2xpZH1cIiBzdHlsZT1cImJvcmRlci1jb2xvcjogJHtzZWwgPyBsLmNvbG9ySGV4IDogJyd9O1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxlbnMtY2FyZC1oZWFkXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGVucy1jYXJkLW5hbWVcIiBzdHlsZT1cImNvbG9yOiR7bC5jb2xvckhleH1cIj4ke2VzY2FwZUh0bWwobC5uYW1lKX08L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGVucy1jYXJkLWFrYVwiPiR7ZXNjYXBlSHRtbChsLmZvcm1hbFRlcm0pfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxlbnMtY2FyZC1kZXNjXCI+JHtlc2NhcGVIdG1sKGwuc2hvcnREZWYpfTwvZGl2PlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICBgO1xuICAgICAgfSkuam9pbignJyk7XG5cbiAgICAgIGNvbnN0IHBsYXF1ZUh0bWwgPSByZXF1aXJlUGxhcXVlXG4gICAgICAgID8gYFxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdGlvbi1sYWJlbFwiPjMuIENob29zZSBhIE11c2V1bSBXYWxsLUxhYmVsIFBsYXF1ZTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBsYXF1ZS1saXN0XCI+XG4gICAgICAgICAgICAgICR7c2VsZWN0ZWRBcnQucGxhcXVlT3B0aW9uc1xuICAgICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgICAodHh0LCBpZHgpID0+IGBcbiAgICAgICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicGxhcXVlLW9wdGlvbiAke2lkeCA9PT0gc2VsZWN0ZWRQbGFxdWVJZHggPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1wbGFxdWU9XCIke2lkeH1cIj5cbiAgICAgICAgICAgICAgICAgICAgXHUyMDFDJHtlc2NhcGVIdG1sKHR4dCl9XHUyMDFEXG4gICAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICBgLFxuICAgICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYFxuICAgICAgICA6ICcnO1xuXG4gICAgICB0aGlzLm1vZGFsSG9zdC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1wYW5lbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzZWN0aW9uLWxhYmVsXCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjJweDtcIj5DdXJhdGluZyBTdGF0aW9uPC9kaXY+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtlc2NhcGVIdG1sKHJvb21TbG90LmxhYmVsKX08L2gyPlxuICAgICAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLXN1YnRpdGxlXCI+JHtlc2NhcGVIdG1sKHNlbGVjdGVkQXJ0LnRpdGxlKX0gXHUyMDE0ICR7ZXNjYXBlSHRtbChzZWxlY3RlZEFydC5zaG9ydERlc2MpfTwvcD5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4gYnRuLXNlY29uZGFyeVwiIGlkPVwiYnRuLWN1cmF0ZS1jYW5jZWxcIj5DYW5jZWw8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24tbGFiZWxcIj4xLiBTZWxlY3QgYW4gQXJ0d29yazwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYXJ0d29yay1ncmlkXCI+JHthcnRDYXJkc0h0bWx9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzZWN0aW9uLWxhYmVsXCI+Mi4gUGFpciB3aXRoIGFuIEFlc3RoZXRpYyBMZW5zPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZW5zLWdyaWRcIj4ke2xlbnNDYXJkc0h0bWx9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICR7cGxhcXVlSHRtbH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0biBidG4tc2Vjb25kYXJ5XCIgaWQ9XCJidG4tY3VyYXRlLWhlbHBcIj4/IExlbnMgR3VpZGU8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tY3VyYXRlLWNvbmZpcm1cIj5QbGFjZSBFeGhpYml0PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgdGhpcy5tb2RhbEhvc3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWFydF0nKS5mb3JFYWNoKChlbCkgPT4ge1xuICAgICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBpZiAoZWwuZGlzYWJsZWQpIHJldHVybjtcbiAgICAgICAgICBzZWxlY3RlZEFydElkID0gZWwuZGF0YXNldC5hcnQhO1xuICAgICAgICAgIHNlbGVjdGVkUGxhcXVlSWR4ID0gMDtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Rvb2x0aXAnLCAxLjA1KTtcbiAgICAgICAgICByZW5kZXJCb2R5KCk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMubW9kYWxIb3N0LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1sZW5zXScpLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHNlbGVjdGVkTGVucyA9IGVsLmRhdGFzZXQubGVucyBhcyBBZXN0aGV0aWNMZW5zSWQ7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0b29sdGlwJywgMS4xMik7XG4gICAgICAgICAgcmVuZGVyQm9keSgpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLm1vZGFsSG9zdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtcGxhcXVlXScpLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHNlbGVjdGVkUGxhcXVlSWR4ID0gTnVtYmVyKGVsLmRhdGFzZXQucGxhcXVlKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Rvb2x0aXAnLCAxLjApO1xuICAgICAgICAgIHJlbmRlckJvZHkoKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcblxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jdXJhdGUtY2FuY2VsJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Rvb2x0aXAnLCAwLjkpO1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIH0pO1xuXG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWN1cmF0ZS1oZWxwJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Rvb2x0aXAnKTtcbiAgICAgICAgdGhpcy5vcGVuR2xvc3NhcnlNb2RhbCgpO1xuICAgICAgfSk7XG5cbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY3VyYXRlLWNvbmZpcm0nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGFydCA9IGdldEFydHdvcmtCeUlkKHNlbGVjdGVkQXJ0SWQpITtcbiAgICAgICAgY29uc3QgcGxhcXVlID0gYXJ0LnBsYXF1ZU9wdGlvbnNbc2VsZWN0ZWRQbGFxdWVJZHhdIHx8IGFydC5wbGFxdWVPcHRpb25zWzBdO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BsYWNlJyk7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICB0aGlzLnN0YXRlLmN1cmF0ZVNsb3Qoc2xvdElkLCBzZWxlY3RlZEFydElkLCBzZWxlY3RlZExlbnMsIHBsYXF1ZSk7XG4gICAgICB9KTtcbiAgICB9O1xuXG4gICAgcmVuZGVyQm9keSgpO1xuICAgIHRoaXMubW9kYWxIb3N0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgLy8gRmlyc3QgdGltZSBvcGVuaW5nIGN1cmF0aW9uIGRyYXdlcj8gU2hvdyBsZW5zZXMgdGlwIGFmdGVyIGNsb3Npbmc/IEJldHRlcjogbGV0IHBsYXllciBzZWUgbGVuc2VzIHJpZ2h0IHRoZXJlIGNsZWFubHkuXG4gIH1cblxuICBvcGVuQ3JpdGlxdWVNb2RhbChzbG90SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHNsb3QgPSB0aGlzLnN0YXRlLmdldFNsb3Qoc2xvdElkKTtcbiAgICBpZiAoIXNsb3QgfHwgIXNsb3QuYXJ0d29ya0lkIHx8ICFzbG90LmxlbnNJZCkgcmV0dXJuO1xuICAgIGNvbnN0IGFydHdvcmsgPSBnZXRBcnR3b3JrQnlJZChzbG90LmFydHdvcmtJZCk7XG4gICAgaWYgKCFhcnR3b3JrKSByZXR1cm47XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2RpYWxvZ3VlJyk7XG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVNb2RhbCA9IGBjcml0aXF1ZToke3Nsb3RJZH1gO1xuXG4gICAgY29uc3QgYWN0aXZlTGVucyA9IEFFU1RIRVRJQ19MRU5TRVNbc2xvdC5sZW5zSWRdO1xuICAgIGNvbnN0IGNyaXRpcXVlID0gYXJ0d29yay5jcml0aXF1ZTtcbiAgICBjb25zdCBwb3J0cmFpdFVybCA9IFZJU0lUT1JfUE9SVFJBSVRTW2NyaXRpcXVlLnZpc2l0b3JLaW5kXSB8fCBWSVNJVE9SX1BPUlRSQUlUUy5zdHVkZW50O1xuXG4gICAgY29uc3QgcmVuZGVyQ2hvaWNlcyA9IChyZXNvbHV0aW9uOiBDcml0aXF1ZVJlc29sdXRpb24gfCBudWxsKSA9PiB7XG4gICAgICBjb25zdCBwbGFxdWVTdHJpcCA9IHNsb3QucGxhcXVlVGV4dFxuICAgICAgICA/IGA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7IGNvbG9yOnZhcigtLWluay1zb2Z0KTsgbWFyZ2luLXRvcDo2cHg7XCI+PGVtPldhbGwgUGxhcXVlOjwvZW0+IFx1MjAxQyR7ZXNjYXBlSHRtbChzbG90LnBsYXF1ZVRleHQpfVx1MjAxRDwvZGl2PmBcbiAgICAgICAgOiAnJztcblxuICAgICAgbGV0IGJvdHRvbVNlY3Rpb24gPSAnJztcbiAgICAgIGlmICghcmVzb2x1dGlvbikge1xuICAgICAgICBjb25zdCBjaG9pY2VzSHRtbCA9IGNyaXRpcXVlLmNob2ljZXNcbiAgICAgICAgICAubWFwKChjKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBpc01hdGNoZWQgPSBjLmxlbnNJZCA9PT0gc2xvdC5sZW5zSWQ7XG4gICAgICAgICAgICBjb25zdCBsZW5zQ29sb3IgPSBjLmxlbnNJZCA9PT0gJ3dlYWsnID8gJyM3YTcyNjcnIDogQUVTVEhFVElDX0xFTlNFU1tjLmxlbnNJZF0uY29sb3JIZXg7XG4gICAgICAgICAgICBjb25zdCBiYWRnZVRleHQgPSBpc01hdGNoZWRcbiAgICAgICAgICAgICAgPyBgJHtjLmxhYmVsfSBcdTI2MDUgTWF0Y2hlcyBZb3VyIExlbnMhYFxuICAgICAgICAgICAgICA6IGMubGFiZWw7XG4gICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImRpYWxvZ3VlLWJ0biAke2lzTWF0Y2hlZCA/ICdtYXRjaGVkJyA6ICcnfVwiIGRhdGEtY2hvaWNlPVwiJHtjLmlkfVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZGlhbG9ndWUtdGFnXCIgc3R5bGU9XCJjb2xvcjoke2xlbnNDb2xvcn1cIj4ke2VzY2FwZUh0bWwoYmFkZ2VUZXh0KX08L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJkaWFsb2d1ZS10ZXh0XCI+XHUyMDFDJHtlc2NhcGVIdG1sKGMudGV4dCl9XHUyMDFEPC9zcGFuPlxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIGA7XG4gICAgICAgICAgfSlcbiAgICAgICAgICAuam9pbignJyk7XG5cbiAgICAgICAgYm90dG9tU2VjdGlvbiA9IGBcbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24tbGFiZWxcIj5Ib3cgd2lsbCB5b3UgZGVmZW5kIFx1MjAxQyR7ZXNjYXBlSHRtbChhcnR3b3JrLnRpdGxlKX1cdTIwMUQ/PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGlhbG9ndWUtb3B0aW9uc1wiPiR7Y2hvaWNlc0h0bWx9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBpc1N0cm9uZyA9IHJlc29sdXRpb24uY2hvaWNlLmxlbnNJZCAhPT0gJ3dlYWsnO1xuICAgICAgICBib3R0b21TZWN0aW9uID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJvdXRjb21lLWJveCAke2lzU3Ryb25nID8gJycgOiAnbWlsZCd9XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3JpdGlxdWUtc3BlYWtlclwiIHN0eWxlPVwiY29sb3I6JHtpc1N0cm9uZyA/ICcjMmI3YTU3JyA6ICcjOWM3MDIzJ31cIj5cbiAgICAgICAgICAgICAgJHtlc2NhcGVIdG1sKGNyaXRpcXVlLnZpc2l0b3JOYW1lKX0gUmVwbGllczpcbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJjcml0aXF1ZS1xdW90ZVwiIHN0eWxlPVwiZm9udC1zaXplOjE2cHg7XCI+XHUyMDFDJHtlc2NhcGVIdG1sKHJlc29sdXRpb24uY2hvaWNlLnZpc2l0b3JSZXBseSl9XHUyMDFEPC9wPlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4OyBjb2xvcjp2YXIoLS1pbmstc29mdCk7IGxpbmUtaGVpZ2h0OjEuNDtcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz5LZXkgVGFrZWF3YXk6PC9zdHJvbmc+ICR7ZXNjYXBlSHRtbChyZXNvbHV0aW9uLmNob2ljZS5pbnNpZ2h0KX1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm91dGNvbWUtcmV3YXJkc1wiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInJld2FyZC1waWxsXCI+KyR7cmVzb2x1dGlvbi5yZXB1dGF0aW9uRWFybmVkfSBSZXB1dGF0aW9uPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInJld2FyZC1waWxsXCI+KyR7cmVzb2x1dGlvbi5zcGFya0Vhcm5lZH0gRGViYXRlIFNwYXJrPC9zcGFuPlxuICAgICAgICAgICAgICAke3Jlc29sdXRpb24ubWF0Y2hlZExlbnMgPyAnPHNwYW4gY2xhc3M9XCJyZXdhcmQtcGlsbFwiIHN0eWxlPVwiYm9yZGVyLWNvbG9yOnZhcigtLWJyYXNzKTtcIj5cdTI2MDUgTGVucyBNYXRjaCBCb251cyE8L3NwYW4+JyA6ICcnfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB9XG5cbiAgICAgIHRoaXMubW9kYWxIb3N0LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXBhbmVsXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24tbGFiZWxcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206MnB4O1wiPlZpc2l0b3IgQ3JpdGlxdWU8L2Rpdj5cbiAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2VzY2FwZUh0bWwoYXJ0d29yay50aXRsZSl9PC9oMj5cbiAgICAgICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1zdWJ0aXRsZVwiPlxuICAgICAgICAgICAgICAgIFlvdXIgTGVuczogPHN0cm9uZyBzdHlsZT1cImNvbG9yOiR7YWN0aXZlTGVucy5jb2xvckhleH1cIj4ke2VzY2FwZUh0bWwoYWN0aXZlTGVucy5uYW1lKX0gKCR7ZXNjYXBlSHRtbChhY3RpdmVMZW5zLmZvcm1hbFRlcm0pfSk8L3N0cm9uZz5cbiAgICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAkeyFyZXNvbHV0aW9uID8gJzxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnlcIiBpZD1cImJ0bi1jcml0LWNsb3NlXCI+TGF0ZXI8L2J1dHRvbj4nIDogJyd9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjcml0aXF1ZS1zdGFnZVwiPlxuICAgICAgICAgICAgICA8aW1nIGNsYXNzPVwiY3JpdGlxdWUtcG9ydHJhaXRcIiBzcmM9XCIke3BvcnRyYWl0VXJsfVwiIGFsdD1cIiR7ZXNjYXBlSHRtbChjcml0aXF1ZS52aXNpdG9yTmFtZSl9XCIgLz5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNyaXRpcXVlLXNwZWVjaFwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjcml0aXF1ZS1zcGVha2VyXCI+JHtlc2NhcGVIdG1sKGNyaXRpcXVlLnZpc2l0b3JOYW1lKX0gXHUyMDIyICR7ZXNjYXBlSHRtbChjcml0aXF1ZS52aXNpdG9yUm9sZSl9PC9kaXY+XG4gICAgICAgICAgICAgICAgPHAgY2xhc3M9XCJjcml0aXF1ZS1xdW90ZVwiPlx1MjAxQyR7ZXNjYXBlSHRtbChjcml0aXF1ZS5xdW90ZSl9XHUyMDFEPC9wPlxuICAgICAgICAgICAgICAgICR7cGxhcXVlU3RyaXB9XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8aW1nIGNsYXNzPVwiY3JpdGlxdWUtYXJ0LW1pbmlcIiBzcmM9XCIke2FydHdvcmsudGh1bWJQYXRofVwiIGFsdD1cIiR7ZXNjYXBlSHRtbChhcnR3b3JrLnRpdGxlKX1cIiAvPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAke2JvdHRvbVNlY3Rpb259XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIHJlc29sdXRpb25cbiAgICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tY3JpdC1kb25lXCI+Q29udGludWU8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IGNsb3NlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jcml0LWNsb3NlJyk7XG4gICAgICBpZiAoY2xvc2VCdG4pIHtcbiAgICAgICAgY2xvc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0b29sdGlwJyk7XG4gICAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICB0aGlzLm1vZGFsSG9zdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtY2hvaWNlXScpLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGNpZCA9IGVsLmRhdGFzZXQuY2hvaWNlITtcbiAgICAgICAgICBjb25zdCByZXMgPSB0aGlzLnN0YXRlLnJlc29sdmVDcml0aXF1ZShzbG90SWQsIGNpZCk7XG4gICAgICAgICAgaWYgKHJlcykge1xuICAgICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KHJlcy5jaG9pY2UubGVuc0lkID09PSAnd2VhaycgPyAnZGlhbG9ndWUnIDogJ3JlcHV0YXRpb24nKTtcbiAgICAgICAgICAgIHJlbmRlckNob2ljZXMocmVzKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IGRvbmVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNyaXQtZG9uZScpO1xuICAgICAgaWYgKGRvbmVCdG4pIHtcbiAgICAgICAgZG9uZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NwYXJrJyk7XG4gICAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgICAgaWYgKHRoaXMucGVuZGluZ1Jvb21Db21wbGV0ZSkge1xuICAgICAgICAgICAgdGhpcy5vcGVuUm9vbVJldmlld01vZGFsKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgcmVuZGVyQ2hvaWNlcyhudWxsKTtcbiAgICB0aGlzLm1vZGFsSG9zdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIG9wZW5Sb29tUmV2aWV3TW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgaW5mbyA9IHRoaXMucGVuZGluZ1Jvb21Db21wbGV0ZSB8fCB7XG4gICAgICBkaXN0aW5jdExlbnNlczogdGhpcy5zdGF0ZS5nZXREaXN0aW5jdExlbnNlc0luUm9vbSgpLmxlbmd0aCxcbiAgICAgIG1lZXRzQmFsYW5jZTogdGhpcy5zdGF0ZS5nZXREaXN0aW5jdExlbnNlc0luUm9vbSgpLmxlbmd0aCA+PSB0aGlzLnN0YXRlLmN1cnJlbnRSb29tLm1pbkRpc3RpbmN0TGVuc2VzLFxuICAgIH07XG4gICAgdGhpcy5wZW5kaW5nUm9vbUNvbXBsZXRlID0gbnVsbDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Jvb21fY29tcGxldGUnKTtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZU1vZGFsID0gJ3Jvb21fcmV2aWV3JztcblxuICAgIGNvbnN0IHJvb20gPSB0aGlzLnN0YXRlLmN1cnJlbnRSb29tO1xuICAgIGNvbnN0IGhhc05leHRSb29tID0gdGhpcy5zdGF0ZS5yb29tSW5kZXggKyAxIDwgUk9PTVMubGVuZ3RoO1xuXG4gICAgY29uc3QgZ3Vlc3Rib29rSHRtbCA9IHRoaXMuc3RhdGUuc2xvdHNcbiAgICAgIC5tYXAoKHMpID0+IHtcbiAgICAgICAgY29uc3QgYXJ0ID0gZ2V0QXJ0d29ya0J5SWQocy5hcnR3b3JrSWQpO1xuICAgICAgICBjb25zdCBsZW5zID0gcy5sZW5zSWQgPyBBRVNUSEVUSUNfTEVOU0VTW3MubGVuc0lkXSA6IG51bGw7XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImd1ZXN0Ym9vay1xdW90ZVwiPlxuICAgICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImNvbG9yOnZhcigtLWluaylcIj4ke2VzY2FwZUh0bWwoYXJ0Py50aXRsZSB8fCAnRXhoaWJpdCcpfTwvc3Ryb25nPlxuICAgICAgICAgICAgJHtsZW5zID8gYDxzcGFuIHN0eWxlPVwiY29sb3I6JHtsZW5zLmNvbG9ySGV4fTsgZm9udC13ZWlnaHQ6NzAwO1wiPiBcdTIwMjIgJHtlc2NhcGVIdG1sKGxlbnMubmFtZSl9PC9zcGFuPmAgOiAnJ31cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJtYXJnaW4tdG9wOjNweDtcIj5cdTIwMUMke2VzY2FwZUh0bWwocy52aXNpdG9yUXVvdGVFYXJuZWQgfHwgJ0EgdGhvdWdodC1wcm92b2tpbmcgZXhoaWJpdCEnKX1cdTIwMUQ8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsSG9zdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtcGFuZWwgbmFycm93XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24tbGFiZWxcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206MnB4O1wiPkV4aGliaXRpb24gQ29tcGxldGUhPC9kaXY+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7ZXNjYXBlSHRtbChyb29tLnRpdGxlKX08L2gyPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1zdWJ0aXRsZVwiPiR7ZXNjYXBlSHRtbChyb29tLnN1YnRpdGxlKX08L3A+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJvdXRjb21lLXJld2FyZHNcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmV3YXJkLXBpbGxcIj5SZXB1dGF0aW9uOiAke3RoaXMuc3RhdGUuc2NvcmV9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyZXdhcmQtcGlsbFwiPkRlYmF0ZSBTcGFyazogJHt0aGlzLnN0YXRlLnNwYXJrfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmV3YXJkLXBpbGxcIj5MZW5zZXMgVXNlZDogJHtpbmZvLmRpc3RpbmN0TGVuc2VzfS80PC9zcGFuPlxuICAgICAgICAgICAgJHtpbmZvLm1lZXRzQmFsYW5jZSA/ICc8c3BhbiBjbGFzcz1cInJld2FyZC1waWxsXCIgc3R5bGU9XCJib3JkZXItY29sb3I6dmFyKC0tYnJhc3MpO1wiPlx1MjYwNSBCYWxhbmNlZCBSb29tICsxMDA8L3NwYW4+JyA6ICcnfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdGlvbi1sYWJlbFwiPlZpc2l0b3IgR3Vlc3Rib29rIEZlZWRiYWNrPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4OyBmbGV4LWRpcmVjdGlvbjpjb2x1bW47IGdhcDo4cHg7XCI+JHtndWVzdGJvb2tIdG1sfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tcm9vbS1uZXh0XCI+XG4gICAgICAgICAgICAke2hhc05leHRSb29tID8gJ09wZW4gUm9vbSAyOiBWb2ljZXMgJiBTdG9yaWVzIFx1MjE5MicgOiAnU2VlIEZpbmFsIEN1cmF0b3IgUmFuayBcdTIxOTInfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5tb2RhbEhvc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJvb20tbmV4dCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGxhY2UnKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgdGhpcy5zdGF0ZS5hZHZhbmNlVG9OZXh0Um9vbSgpO1xuICAgIH0pO1xuICB9XG5cbiAgb3BlbkZpbmFsU3VtbWFyeU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncm9vbV9jb21wbGV0ZScpO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlTW9kYWwgPSAnZmluYWxfc3VtbWFyeSc7XG4gICAgY29uc3QgcmFuayA9IGdldEN1cmF0b3JSYW5rKHRoaXMuc3RhdGUuc2NvcmUpO1xuXG4gICAgdGhpcy5tb2RhbEhvc3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXBhbmVsIG5hcnJvd1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzZWN0aW9uLWxhYmVsXCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjJweDtcIj5HcmFuZCBFeGhpYml0aW9uIFRyaXVtcGg8L2Rpdj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+TXVzZXVtIG9mIE1lYW5pbmc8L2gyPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIiBzdHlsZT1cInRleHQtYWxpZ246Y2VudGVyO1wiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdGlvbi1sYWJlbFwiPkN1cmF0b3IgUmFuayBFYXJuZWQ8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyYW5rLWJhZGdlXCI+JHtlc2NhcGVIdG1sKHJhbmsudGl0bGUpfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxwIHN0eWxlPVwibWFyZ2luOjRweCAwOyBmb250LXNpemU6MTVweDsgbGluZS1oZWlnaHQ6MS41OyBjb2xvcjp2YXIoLS1pbmstc29mdCk7XCI+XG4gICAgICAgICAgICAke2VzY2FwZUh0bWwocmFuay5zdW1tYXJ5KX1cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm91dGNvbWUtcmV3YXJkc1wiIHN0eWxlPVwianVzdGlmeS1jb250ZW50OmNlbnRlcjtcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmV3YXJkLXBpbGxcIj5GaW5hbCBSZXB1dGF0aW9uOiAke3RoaXMuc3RhdGUuc2NvcmV9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyZXdhcmQtcGlsbFwiPkRlYmF0ZSBTcGFyazogJHt0aGlzLnN0YXRlLnNwYXJrfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmV3YXJkLXBpbGxcIj5CZXN0IFNjb3JlOiAke3RoaXMuc3RhdGUucHJvZmlsZS5oaWdoU2NvcmV9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJveFwiIHN0eWxlPVwidGV4dC1hbGlnbjpsZWZ0O1wiPlxuICAgICAgICAgICAgPHN0cm9uZz5XaGF0IFlvdSBQcmFjdGljZWQ6PC9zdHJvbmc+IFJlYWwgY3VyYXRvcnMgZGVmZW5kIGRpdmVyc2UgdHJhZGl0aW9ucyB1c2luZyBGb3JtLCBFbW90aW9uYWwgRXhwcmVzc2lvbiwgQ3VsdHVyYWwgQ29udGV4dCwgYW5kIENyYWZ0ICZhbXA7IEZ1bmN0aW9uXHUyMDE0aGVscGluZyB2aXNpdG9ycyBzZWUgZXZlcnlkYXkgb2JqZWN0cyBhbmQgYm9sZCBpZGVhcyB3aXRoIGZyZXNoIGV5ZXMhXG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCIgc3R5bGU9XCJqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyO1wiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgaWQ9XCJidG4tcGxheS1hZ2FpblwiPkN1cmF0ZSBhIE5ldyBFeGhpYml0aW9uPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm1vZGFsSG9zdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGxhY2UnKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgdGhpcy5zdGF0ZS5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuICB9XG59XG5cbmZ1bmN0aW9uIGVzY2FwZUh0bWwoc3RyOiBzdHJpbmcpOiBzdHJpbmcge1xuICByZXR1cm4gc3RyXG4gICAgLnJlcGxhY2UoLyYvZywgJyZhbXA7JylcbiAgICAucmVwbGFjZSgvPC9nLCAnJmx0OycpXG4gICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgIC5yZXBsYWNlKC9cIi9nLCAnJnF1b3Q7JylcbiAgICAucmVwbGFjZSgvJy9nLCAnJiMzOTsnKTtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFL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YztBQUNoRCxZQUFJLENBQUMsU0FBUyxDQUFDLE1BQU0sTUFBTSxTQUFTLEVBQUc7QUFDdkMsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLEVBQUUsQ0FBQztBQUNqRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsZ0JBQU0sZUFBZSxFQUFFO0FBQUEsUUFDekI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxNQUFNLE1BQU0sY0FBYztBQUFBLE1BQ2pDO0FBQUEsTUFDQSxTQUFTO0FBQ1AsYUFBSyxNQUFNLE9BQU8sY0FBYztBQUFBLE1BQ2xDO0FBQUEsTUFDQSxZQUFZO0FBQ1YsY0FBTSxrQkFBa0I7QUFDeEIsa0JBQVUsWUFBWTtBQUFBLE1BQ3hCO0FBQUEsTUFDQSxTQUFTLFdBQW1CO0FBQzFCLGNBQU0sT0FBTyxVQUFVLE1BQU0sU0FBUztBQUN0QyxZQUFJLEtBQU0sSUFBRyxrQkFBa0IsS0FBSyxNQUFNO0FBQUEsTUFDNUM7QUFBQSxNQUNBLGFBQWEsV0FBbUI7QUFDOUIsY0FBTSxPQUFPLFVBQVUsTUFBTSxTQUFTO0FBQ3RDLFlBQUksS0FBTSxJQUFHLGtCQUFrQixLQUFLLE1BQU07QUFBQSxNQUM1QztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciJdCn0K
