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

  // ../tmp/pf-build-phaser-shim-kQV0rJ/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-kQV0rJ/phaser-global-shim.cjs"(exports, module) {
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
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "pawsitive_habit_lab_mute",
        defaultSfxMinGapMs: 45
      });
    }
    async initAndPreload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_lab.mp3",
        bell: "assets/audio/sfx_bell.wav",
        treat: "assets/audio/sfx_treat.wav",
        sparkle: "assets/audio/sfx_sparkle.wav",
        redirect: "assets/audio/sfx_redirect.wav",
        click: "assets/audio/sfx_click.wav",
        stage_clear: "assets/audio/sfx_stage_clear.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, jitter = 0.04) {
      this.manager.unlock();
      this.manager.playSfx(key, { jitter });
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/content.ts
  var CONCEPTS = {
    classical: {
      id: "classical",
      badge: "Stage 1 \u2022 Learning by Association",
      title: "Classical Conditioning",
      body: "When a neutral cue (like a silver bell) is paired several times with something naturally wonderful (like a tasty treat), the brain links them together. Soon, the bell ALONE sparks happy anticipation!",
      realWorldTip: "In real life, a cheerful 5-minute tidy-up song at home or a calm chime in class becomes a friendly cue that automatically helps students feel ready to transition."
    },
    operant: {
      id: "operant",
      badge: "Stage 2 \u2022 Learning by Consequences",
      title: "Operant Conditioning",
      body: "While Classical Conditioning pairs automatic cues, Operant Conditioning shapes voluntary choices! When a helpful action leads to a good outcome, that habit grows stronger on our Balance Scale Fulcrum.",
      realWorldTip: "Every time you praise effort, remove a study distraction, or practice a steady routine, you are using humane Operant Conditioning."
    },
    positive_reinf: {
      id: "positive_reinf",
      badge: "Tool 1 \u2022 + Add Reward",
      title: "Positive Reinforcement",
      body: "\u201CPositive\u201D in psychology means ADDING something. Positive Reinforcement means adding a pleasant reward\u2014like a dog biscuit, warm praise, or a star sticker\u2014right after a helpful behavior so it happens more often.",
      realWorldTip: "Specific praise like \u201CI love how calmly you waited!\u201D works even better than generic praise for both rescue dogs and K\u201312 learners."
    },
    negative_reinf: {
      id: "negative_reinf",
      badge: "Tool 2 \u2022 \u2212 Remove Annoyance",
      title: "Negative Reinforcement",
      body: "\u201CNegative\u201D in psychology means SUBTRACTING something\u2014just like a minus sign! Negative Reinforcement strengthens a good habit by REMOVING an unpleasant annoyance (like turning off a loud vacuum or blocking hallway noise).",
      mythBuster: "NOT Punishment! Punishment tries to stop a behavior by adding something harsh. Negative Reinforcement is kind and helpful: it REMOVES an annoyance to make a calm habit feel great.",
      realWorldTip: "Buckling a seatbelt stops the annoying car beep, and putting on cozy headphones removes noisy distractions during reading time!"
    },
    extinction: {
      id: "extinction",
      badge: "Tool 3 \u2022 \u25CB Withhold Reward",
      title: "Extinction",
      body: "Sometimes an unhelpful habit (like jumping up on guests) keeps happening because it accidentally earns attention. Extinction means calmly withholding that reward\u2014no scolding, just quiet patience\u2014until the habit fades away.",
      realWorldTip: "As soon as all four paws touch the floor\u2014or a student raises a quiet hand\u2014immediately switch back to warm Positive Reinforcement!"
    },
    schedules: {
      id: "schedules",
      badge: "Stage 3 \u2022 Sticky Habit Science",
      title: "Fixed vs. Variable Ratio Schedules",
      body: "A Fixed Ratio schedule rewards every exact Nth try (like every 3rd rep)\u2014amazing for teaching a brand-new habit! A Variable Ratio schedule rewards after a surprise number of tries, making habits ultra-sticky even when rewards pause.",
      realWorldTip: "Teachers and parents can start a new routine with Fixed Ratio rewards, then gradually shift to Variable Ratio \u201Csurprise praise\u201D so kids stay motivated on their own!"
    }
  };
  var OPERANT_SCENARIOS = [
    {
      id: "sit_calmly",
      title: "Goal 1 of 4: Calm Doorway Sit",
      subjectLabel: "Barnaby sits politely on his mat!",
      goalText: "Barnaby chose to sit calmly by the door. Which tool strengthens this helpful habit by ADDING something pleasant?",
      propFrame: -1,
      barnabyFrame: 0,
      correctTool: "positive",
      successMessage: "Sparkling praise! Adding a biscuit & warm praise is Positive Reinforcement (+ Add Reward).",
      unlockConcept: "positive_reinf",
      wrongHints: {
        positive: "",
        negative: "Gentle nudge: There is no loud annoyance to remove here\u2014try ADDING a pleasant reward!",
        extinction: "Gentle nudge: Extinction fades out unhelpful habits. Here we want to GROW Barnaby\u2019s calm sit!"
      }
    },
    {
      id: "vacuum_relief",
      title: "Goal 2 of 4: Quiet Vacuum Relief",
      subjectLabel: "A noisy toy vacuum is buzzing nearby!",
      goalText: "Barnaby steps bravely onto his calm mat, and you turn OFF the loud vacuum noise. Which tool removes an annoyance to strengthen his calm mat habit?",
      propFrame: 1,
      // toy vacuum
      barnabyFrame: 2,
      correctTool: "negative",
      successMessage: "Spot on! Turning off the noisy vacuum REMOVES an annoyance\u2014that is Negative Reinforcement (never punishment!).",
      unlockConcept: "negative_reinf",
      wrongHints: {
        positive: "Gentle nudge: Look closely\u2014we are SUBTRACTING the loud vacuum noise, not adding a treat!",
        negative: "",
        extinction: "Gentle nudge: We aren\u2019t ignoring a habit here\u2014we are REMOVING a loud annoyance to reward calm bravery!"
      }
    },
    {
      id: "calm_paws",
      title: "Goal 3 of 4: Four Paws on the Floor",
      subjectLabel: "Barnaby is bouncing up for attention!",
      goalText: "Barnaby jumps up excitedly because jumping used to earn pets. Which humane tool calmly withholds attention until his paws return to the floor?",
      propFrame: 0,
      // butterfly
      barnabyFrame: 3,
      correctTool: "extinction",
      successMessage: "Kind and calm! Withholding the accidental reward is Extinction\u2014then we praise the moment all four paws land!",
      unlockConcept: "extinction",
      wrongHints: {
        positive: "Gentle nudge: Giving a treat right while he jumps would accidentally strengthen jumping! Try withholding the reward.",
        negative: "Gentle nudge: There isn\u2019t an annoyance to turn off here\u2014try calmly withholding attention (Extinction).",
        extinction: ""
      }
    },
    {
      id: "reading_headphones",
      title: "Goal 4 of 4: Classroom Reading Focus",
      subjectLabel: "Hallway chatter makes reading tricky!",
      goalText: "A student opens their book in the Reading Corner and slips on cozy noise-canceling headphones to block loud hallway chatter. Which tool is this?",
      propFrame: 2,
      // books
      barnabyFrame: 0,
      correctTool: "negative",
      successMessage: "Brilliant real-world match! Blocking distracting noise REMOVES an annoyance\u2014humane Negative Reinforcement!",
      unlockConcept: "negative_reinf",
      wrongHints: {
        positive: "Gentle nudge: The headphones don\u2019t add a prize\u2014they SUBTRACT distracting hallway noise!",
        negative: "",
        extinction: "Gentle nudge: We want to strengthen reading focus by removing an annoyance, not fade out a habit."
      }
    }
  ];
  var CLASSROOM_LOOPS = [
    {
      id: "homework_routine",
      title: "Classroom Loop 1 of 3: Homework Launch",
      setting: "After-School Study Desk",
      goalText: "A 4th-grader is building a brand-new 15-minute homework habit from scratch. Which humane recipe builds a NEW habit fastest?",
      propFrame: 3,
      options: [
        {
          id: "pos_fixed",
          label: "+ Praise & Sticker (Fixed Ratio)",
          detail: "Reward every completed session at first",
          isCorrect: true,
          feedback: "Yes! Positive Reinforcement on a Fixed Ratio makes a brand-new routine predictable and encouraging!"
        },
        {
          id: "ext_only",
          label: "\u25CB Extinction Only",
          detail: "Give zero feedback after homework",
          isCorrect: false,
          feedback: "Gentle nudge: Extinction fades habits away! A brand-new homework habit needs warm, steady reinforcement first."
        },
        {
          id: "neg_var",
          label: "\u2212 Surprise Annoyance Removal",
          detail: "Only remove noise on random days",
          isCorrect: false,
          feedback: "Gentle nudge: Starting a brand-new habit works best with predictable Positive Reinforcement (Fixed Ratio)."
        }
      ]
    },
    {
      id: "reading_corner",
      title: "Classroom Loop 2 of 3: Reading Corner Focus",
      setting: "Cozy Classroom Reading Nook",
      goalText: "Students already know how to read quietly, and you want their reading habit to stay ULTRA-STICKY all semester. What works best?",
      propFrame: 2,
      options: [
        {
          id: "neg_vr",
          label: "\u2212 Quiet Space + Variable Ratio Praise",
          detail: "Remove noise + surprise star bookmarks",
          isCorrect: true,
          feedback: "Ultra-sticky mastery! Removing noise (Negative Reinf.) + surprise Variable Ratio praise keeps focus strong!"
        },
        {
          id: "fixed_every",
          label: "+ Candy Every Single Page",
          detail: "Fixed reward every 1 page forever",
          isCorrect: false,
          feedback: "Gentle nudge: Rewarding every single page forever fades quickly the moment treats stop\u2014Variable Ratio stays sticky!"
        },
        {
          id: "ignore_reading",
          label: "\u25CB Extinction for Reading",
          detail: "Never acknowledge quiet reading",
          isCorrect: false,
          feedback: "Gentle nudge: Extinction weakens a habit. Try combining a quiet space with Variable Ratio surprise praise!"
        }
      ]
    },
    {
      id: "calm_down_corner",
      title: "Classroom Loop 3 of 3: Calm-Down Corner",
      setting: "Classroom Calm-Down Cushion",
      goalText: "When frustrated, a student shouts out for attention instead of visiting the Calm-Down Cushion. What humane loop reshapes this habit?",
      propFrame: 3,
      options: [
        {
          id: "ext_plus_pos",
          label: "\u25CB Extinction for Shouts + Praise Cushion",
          detail: "Calmly don\u2019t reward shouting; celebrate cushion use",
          isCorrect: true,
          feedback: "Wonderful humane design! Extinction fades shouting while Positive Reinforcement grows healthy calm-down skills!"
        },
        {
          id: "reward_shout",
          label: "+ Immediate Spotlight for Shouting",
          detail: "Give big attention during shouting",
          isCorrect: false,
          feedback: "Gentle nudge: Big attention during shouting accidentally reinforces it! Try Extinction for shouts + Positive praise for the cushion."
        },
        {
          id: "fixed_bell",
          label: "\u{1F514} Ring Bell Only",
          detail: "Ring a bell with no follow-up",
          isCorrect: false,
          feedback: "Gentle nudge: A bell alone doesn\u2019t teach the calm-down choice\u2014pair Extinction for shouting with Positive Reinforcement for the cushion!"
        }
      ]
    }
  ];

  // src/scenes/LabScene.ts
  var VARIABLE_REWARD_PATTERN = [false, true, false, false, true, true, false, true, false, true];
  var LabScene = class extends import_phaser.default.Scene {
    audio;
    ui;
    // Core game state
    screen = "title";
    stage = "classical";
    score = 0;
    habitStrength = 20;
    distractionWeight = 35;
    tutorialStep = 0;
    // 0: try bell alone, 1..3: pair bell+treat, 4: bell-only test
    classicalPairings = 0;
    operantIndex = 0;
    schedulePhase = "experiment";
    unlockedConcepts = /* @__PURE__ */ new Set();
    seenConcepts = /* @__PURE__ */ new Set();
    // Classical pairing state
    bellWindowTimer = 0;
    bellWindowMax = 4.5;
    isDistracted = false;
    distractionShownInStage1 = false;
    distractionCooldown = 0;
    // Schedule experiment state (Stage 3A)
    scheduleType = "fixed";
    fixedTrials = 0;
    variableTrials = 0;
    fixedStickiness = 28;
    variableStickiness = 28;
    fixedPips = [];
    variablePips = [];
    testingPause = false;
    pauseStep = 0;
    pauseCompleted = false;
    // Classroom loop state (Stage 3B)
    classroomIndex = 0;
    // Display objects
    bgImage;
    rugHighlight;
    dropZoneRing;
    barnabyShadow;
    barnaby;
    barnabyBubble;
    barnabyBubbleBg;
    barnabyBubbleText;
    propSprite;
    distractionSprite;
    redirectCueContainer;
    // Balance Scale Fulcrum display
    fulcrumContainer;
    fulcrumGraphics;
    fulcrumLabel;
    fulcrumMeterText;
    currentBeamAngle = 0.14;
    beamAngularVel = 0;
    // Schedule Meter display (Stage 3A)
    scheduleMeterContainer;
    scheduleMeterGraphics;
    scheduleFixedText;
    scheduleVarText;
    // Interactive draggable stations
    stations = [];
    pairingRing;
    sparkles;
    // Layout coordinates
    centerX = 640;
    centerY = 360;
    matCenterX = 640;
    matCenterY = 385;
    isPortrait = false;
    animTime = 0;
    celebrateTimer = 0;
    // Bound handlers for cleanup
    onResizeBound;
    constructor(audio, ui) {
      super({ key: "LabScene" });
      this.audio = audio;
      this.ui = ui;
    }
    init() {
      this.screen = "title";
      this.stage = "classical";
      this.score = 0;
      this.habitStrength = 20;
      this.distractionWeight = 38;
      this.tutorialStep = 0;
      this.classicalPairings = 0;
      this.operantIndex = 0;
      this.schedulePhase = "experiment";
      this.bellWindowTimer = 0;
      this.isDistracted = false;
      this.distractionShownInStage1 = false;
      this.distractionCooldown = 0;
      this.scheduleType = "fixed";
      this.fixedTrials = 0;
      this.variableTrials = 0;
      this.fixedStickiness = 28;
      this.variableStickiness = 28;
      this.fixedPips = [];
      this.variablePips = [];
      this.testingPause = false;
      this.pauseStep = 0;
      this.pauseCompleted = false;
      this.classroomIndex = 0;
      this.celebrateTimer = 0;
      this.unlockedConcepts.clear();
      this.seenConcepts.clear();
      this.stations = [];
    }
    preload() {
      this.load.image("lab_floor", "assets/backgrounds/lab_floor.png");
      this.load.spritesheet("barnaby", "assets/sprites/barnaby_sheet_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("lab_tools", "assets/sprites/lab_tools_sheet_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("classroom_props", "assets/sprites/classroom_props_sheet_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
    }
    create() {
      this.createSparkleTexture();
      this.bgImage = this.add.image(0, 0, "lab_floor").setOrigin(0.5);
      this.rugHighlight = this.add.graphics();
      this.dropZoneRing = this.add.graphics();
      this.pairingRing = this.add.graphics();
      this.barnabyShadow = this.add.ellipse(0, 0, 120, 36, 6047282, 0.18);
      this.barnaby = this.add.sprite(0, 0, "barnaby", 0).setOrigin(0.5, 0.78);
      this.propSprite = this.add.sprite(0, 0, "classroom_props", 1).setOrigin(0.5).setVisible(false);
      this.distractionSprite = this.add.sprite(0, 0, "classroom_props", 0).setOrigin(0.5).setVisible(false).setDepth(14);
      this.redirectCueContainer = this.createRedirectCue();
      this.redirectCueContainer.setVisible(false).setDepth(18);
      this.barnabyBubble = this.add.container(0, 0).setDepth(16);
      this.barnabyBubbleBg = this.add.graphics();
      this.barnabyBubbleText = this.add.text(0, 0, "Woof! Ready to learn!", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "15px",
        color: "#473225",
        align: "center"
      }).setOrigin(0.5);
      this.barnabyBubble.add([this.barnabyBubbleBg, this.barnabyBubbleText]);
      this.createFulcrumWidget();
      this.createScheduleMeterWidget();
      this.sparkles = this.add.particles(0, 0, "sparkle_star", {
        speed: { min: 65, max: 190 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.9, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: { min: 450, max: 850 },
        tint: [16106577, 9225634, 9094376, 15895677, 16777215],
        emitting: false
      }).setDepth(25);
      this.layoutScene(this.scale.width, this.scale.height);
      this.onResizeBound = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.onResizeBound);
      });
      this.input.on("drag", (_pointer, obj, dragX, dragY) => {
        obj.x = dragX;
        obj.y = dragY;
        this.updateDropZoneFeedback(dragX, dragY);
      });
      this.input.on("dragend", (_pointer, obj) => {
        const station = this.stations.find((s) => s.container === obj);
        if (!station) return;
        this.dropZoneRing.clear();
        const distToMat = import_phaser.default.Math.Distance.Between(obj.x, obj.y, this.matCenterX, this.matCenterY);
        const dropRadius = this.isPortrait ? 130 : 165;
        this.tweens.add({
          targets: obj,
          x: station.homeX,
          y: station.homeY,
          duration: 210,
          ease: "Back.easeOut"
        });
        if (distToMat <= dropRadius) {
          this.handleStationActivated(station.id);
        }
      });
      this.ui?.setSceneReady(true);
      this.updateBubble("Hi! I\u2019m Barnaby! \u{1F43E}");
      this.pushHudSnapshot();
    }
    createSparkleTexture() {
      if (this.textures.exists("sparkle_star")) return;
      const size = 32;
      const tex = this.textures.createCanvas("sparkle_star", size, size);
      if (!tex) return;
      const ctx = tex.getContext();
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      const cx = size / 2;
      const cy = size / 2;
      const outer = 14;
      const inner = 5;
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = i * Math.PI / 4;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      tex.refresh();
    }
    createRedirectCue() {
      const c = this.add.container(0, 0);
      const bg = this.add.graphics();
      bg.fillStyle(16774380, 0.96);
      bg.lineStyle(3, 15895677, 1);
      bg.fillRoundedRect(-96, -24, 192, 48, 24);
      bg.strokeRoundedRect(-96, -24, 192, 48, 24);
      const txt = this.add.text(0, 0, "\u2728 Guide Focus Back", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "17px",
        color: "#C95B4C"
      }).setOrigin(0.5);
      c.add([bg, txt]);
      c.setInteractive(new import_phaser.default.Geom.Rectangle(-96, -24, 192, 48), import_phaser.default.Geom.Rectangle.Contains);
      c.on("pointerdown", () => {
        if (!this.isDistracted) return;
        this.resolveGentleRedirection();
      });
      return c;
    }
    createFulcrumWidget() {
      this.fulcrumContainer = this.add.container(0, 0).setDepth(12);
      this.fulcrumGraphics = this.add.graphics();
      this.fulcrumLabel = this.add.text(0, -68, "Balance Scale Fulcrum", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "15px",
        color: "#6B4A35"
      }).setOrigin(0.5);
      const leftPanLbl = this.add.text(-76, 38, "Habit", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "11px",
        color: "#4A8B64",
        fontStyle: "bold"
      }).setOrigin(0.5);
      const rightPanLbl = this.add.text(76, 38, "Distraction", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "11px",
        color: "#C95B4C",
        fontStyle: "bold"
      }).setOrigin(0.5);
      this.fulcrumMeterText = this.add.text(0, 62, "Habit Strength: 20%", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#4A8B64",
        fontStyle: "bold"
      }).setOrigin(0.5);
      this.fulcrumContainer.add([
        this.fulcrumGraphics,
        this.fulcrumLabel,
        leftPanLbl,
        rightPanLbl,
        this.fulcrumMeterText
      ]);
    }
    createScheduleMeterWidget() {
      this.scheduleMeterContainer = this.add.container(0, 0).setDepth(12).setVisible(false);
      this.scheduleMeterGraphics = this.add.graphics();
      this.scheduleFixedText = this.add.text(-132, -46, "Fixed Ratio: 28%", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#3A7CA5",
        fontStyle: "bold"
      }).setOrigin(0, 0.5);
      this.scheduleVarText = this.add.text(-132, 16, "Variable Ratio: 28%", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "13px",
        color: "#4A8B64",
        fontStyle: "bold"
      }).setOrigin(0, 0.5);
      this.scheduleMeterContainer.add([
        this.scheduleMeterGraphics,
        this.scheduleFixedText,
        this.scheduleVarText
      ]);
    }
    startNewGame() {
      this.audio.unlockAndStartBgm();
      this.audio.play("click");
      this.screen = "playing";
      this.stage = "classical";
      this.score = 0;
      this.habitStrength = 18;
      this.distractionWeight = 42;
      this.tutorialStep = 0;
      this.classicalPairings = 0;
      this.operantIndex = 0;
      this.schedulePhase = "experiment";
      this.bellWindowTimer = 0;
      this.isDistracted = false;
      this.distractionShownInStage1 = false;
      this.scheduleType = "fixed";
      this.fixedTrials = 0;
      this.variableTrials = 0;
      this.fixedStickiness = 28;
      this.variableStickiness = 28;
      this.fixedPips = [];
      this.variablePips = [];
      this.testingPause = false;
      this.pauseStep = 0;
      this.pauseCompleted = false;
      this.classroomIndex = 0;
      this.unlockedConcepts.clear();
      this.seenConcepts.clear();
      this.setupStage1Classical();
      this.pushHudSnapshot();
    }
    skipToStage(target) {
      this.screen = target === "complete" ? "gameover" : "playing";
      this.stage = target;
      if (target === "classical") {
        this.setupStage1Classical();
      } else if (target === "operant") {
        this.unlockedConcepts.add("classical");
        this.seenConcepts.add("classical");
        this.setupStage2Operant(false);
      } else if (target === "schedules") {
        this.unlockedConcepts.add("classical");
        this.unlockedConcepts.add("operant");
        this.unlockedConcepts.add("positive_reinf");
        this.unlockedConcepts.add("negative_reinf");
        this.unlockedConcepts.add("extinction");
        this.setupStage3Schedules(false);
      } else if (target === "complete") {
        this.finishLab();
      }
      this.pushHudSnapshot();
    }
    // --- STAGE 1: Interactive Tutorial + Classical Conditioning ---
    setupStage1Classical() {
      this.clearStations();
      this.propSprite.setVisible(false);
      this.distractionSprite.setVisible(false);
      this.redirectCueContainer.setVisible(false);
      this.scheduleMeterContainer.setVisible(false);
      this.ui.renderStage3Panel(null);
      this.barnaby.setFrame(0);
      this.updateBubble("Try ringing the Bell!");
      this.createStation("bell", 0, "Silver Bell", "Neutral Cue", 16775137, 15251796);
      this.createStation("treat", 1, "Treat Bowl", "Natural Reward", 15661553, 9225634);
      this.layoutStations();
      this.pushHudSnapshot();
    }
    // --- STAGE 2: Operant Conditioning ---
    setupStage2Operant(showIntroModal = true) {
      this.stage = "operant";
      this.operantIndex = 0;
      this.bellWindowTimer = 0;
      this.isDistracted = false;
      this.distractionSprite.setVisible(false);
      this.redirectCueContainer.setVisible(false);
      this.scheduleMeterContainer.setVisible(false);
      this.ui.renderStage3Panel(null);
      this.clearStations();
      this.createStation("positive", 1, "+ Positive Reinf.", "Add Reward", 15661553, 9225634);
      this.createStation("negative", 2, "\u2212 Negative Reinf.", "Remove Annoyance", 15595260, 9094376);
      this.createStation("extinction", 3, "\u25CB Extinction", "Withhold Reward", 16774124, 15895677);
      this.layoutStations();
      this.loadOperantScenario(0);
      this.unlockedConcepts.add("operant");
      if (showIntroModal && !this.seenConcepts.has("operant")) {
        this.seenConcepts.add("operant");
        this.ui.showConcept("operant");
      }
      this.pushHudSnapshot();
    }
    loadOperantScenario(index) {
      const scenario = OPERANT_SCENARIOS[index];
      if (!scenario) {
        this.setupStage3Schedules(true);
        return;
      }
      this.operantIndex = index;
      this.barnaby.setFrame(scenario.barnabyFrame);
      this.updateBubble(scenario.subjectLabel);
      if (scenario.propFrame >= 0) {
        this.propSprite.setFrame(scenario.propFrame).setVisible(true);
      } else {
        this.propSprite.setVisible(false);
      }
      this.pushHudSnapshot();
    }
    // --- STAGE 3: Reinforcement Schedules + Classroom Habit-Loop Board ---
    setupStage3Schedules(showIntroModal = true) {
      this.stage = "schedules";
      this.schedulePhase = "experiment";
      this.clearStations();
      this.isDistracted = false;
      this.distractionSprite.setVisible(false);
      this.redirectCueContainer.setVisible(false);
      this.propSprite.setVisible(false);
      this.barnaby.setFrame(0);
      this.scheduleMeterContainer.setVisible(true);
      this.updateBubble("Test Fixed vs. Variable!");
      this.unlockedConcepts.add("schedules");
      if (showIntroModal && !this.seenConcepts.has("schedules")) {
        this.seenConcepts.add("schedules");
        this.ui.showConcept("schedules");
      }
      this.layoutScene(this.scale.width, this.scale.height);
      this.syncStage3UI();
      this.pushHudSnapshot();
    }
    handleScheduleSelect(type) {
      if (this.stage !== "schedules" || this.schedulePhase !== "experiment" || this.testingPause) return;
      this.audio.play("click");
      this.scheduleType = type;
      this.updateBubble(
        type === "fixed" ? "Fixed: Treat every 3rd try!" : "Variable: Surprise treat!"
      );
      this.syncStage3UI();
      this.pushHudSnapshot();
    }
    handleScheduleTrial() {
      if (this.stage !== "schedules" || this.schedulePhase !== "experiment") return;
      if (this.testingPause) {
        this.pauseStep += 1;
        this.audio.play("redirect");
        this.fixedStickiness = Math.max(12, this.fixedStickiness - 24);
        this.variableStickiness = Math.max(68, this.variableStickiness - 5);
        this.fixedPips.push(false);
        this.variablePips.push(false);
        if (this.fixedPips.length > 9) this.fixedPips.shift();
        if (this.variablePips.length > 9) this.variablePips.shift();
        this.habitStrength = this.variableStickiness;
        this.distractionWeight = Math.max(18, 100 - this.variableStickiness);
        this.barnaby.setFrame(1);
        this.updateBubble(`No treat! Variable stays ${Math.round(this.variableStickiness)}% sticky!`);
        if (this.pauseStep >= 3) {
          this.testingPause = false;
          this.pauseCompleted = true;
          this.score += 150;
          this.audio.play("stage_clear");
          this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 25);
          this.ui.showToast(
            "Aha! Fixed Ratio faded fast, while Variable Ratio stayed ultra-sticky! Ready for Classroom Loops!",
            "praise",
            4200
          );
        }
        this.syncStage3UI();
        this.pushHudSnapshot();
        return;
      }
      if (this.scheduleType === "fixed") {
        if (this.fixedTrials >= 6) {
          this.ui.showToast("Switch to Variable Ratio (Surprise!) to compare both schedules!", "redirect");
          return;
        }
        this.fixedTrials += 1;
        const rewarded = this.fixedTrials % 3 === 0;
        this.fixedPips.push(rewarded);
        if (this.fixedPips.length > 9) this.fixedPips.shift();
        if (rewarded) {
          this.audio.play("treat");
          this.audio.play("sparkle");
          this.fixedStickiness = Math.min(82, this.fixedStickiness + 24);
          this.score += 25;
          this.barnaby.setFrame(3);
          this.celebrateTimer = 1;
          this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 20);
          this.updateBubble("Yum! Reward on try #" + this.fixedTrials + "!");
        } else {
          this.audio.play("click");
          this.fixedStickiness = Math.min(72, this.fixedStickiness + 6);
          this.barnaby.setFrame(0);
          this.updateBubble(`Good sit! (${this.fixedTrials % 3}/3 toward treat)`);
        }
        this.habitStrength = this.fixedStickiness;
        this.distractionWeight = Math.max(20, 95 - this.fixedStickiness);
      } else {
        if (this.variableTrials >= 6) {
          this.ui.showToast('Now tap "Test No-Reward Pause!" to see which habit stays sticky!', "redirect");
          return;
        }
        this.variableTrials += 1;
        const rewarded = VARIABLE_REWARD_PATTERN[(this.variableTrials - 1) % VARIABLE_REWARD_PATTERN.length];
        this.variablePips.push(rewarded);
        if (this.variablePips.length > 9) this.variablePips.shift();
        if (rewarded) {
          this.audio.play("treat");
          this.audio.play("sparkle");
          this.variableStickiness = Math.min(96, this.variableStickiness + 22);
          this.score += 30;
          this.barnaby.setFrame(3);
          this.celebrateTimer = 1;
          this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 20);
          this.updateBubble("Surprise treat! Extra exciting! \u2728");
        } else {
          this.audio.play("click");
          this.variableStickiness = Math.min(90, this.variableStickiness + 8);
          this.barnaby.setFrame(1);
          this.updateBubble("Maybe next try! Staying eager!");
        }
        this.habitStrength = this.variableStickiness;
        this.distractionWeight = Math.max(12, 95 - this.variableStickiness);
      }
      this.syncStage3UI();
      this.pushHudSnapshot();
    }
    handleSchedulePauseTest() {
      if (this.stage !== "schedules" || this.schedulePhase !== "experiment") return;
      this.audio.play("bell");
      this.testingPause = true;
      this.pauseStep = 0;
      this.updateBubble("Treats paused! Watch both meters!");
      this.ui.showToast("No treats for 3 tries\u2014tap Practice Sit to compare how fast each habit fades!", "redirect", 3600);
      this.syncStage3UI();
      this.pushHudSnapshot();
    }
    enterClassroomBoard() {
      this.audio.play("click");
      this.schedulePhase = "classroom";
      this.classroomIndex = 0;
      this.scheduleMeterContainer.setVisible(false);
      this.loadClassroomScenario(0);
      this.syncStage3UI();
      this.pushHudSnapshot();
    }
    loadClassroomScenario(idx) {
      const sc = CLASSROOM_LOOPS[idx];
      if (!sc) {
        this.finishLab();
        return;
      }
      this.classroomIndex = idx;
      this.propSprite.setFrame(sc.propFrame).setVisible(true);
      this.barnaby.setFrame(1);
      this.updateBubble(sc.setting);
      this.syncStage3UI();
      this.pushHudSnapshot();
    }
    handleClassroomChoice(optionId) {
      const sc = CLASSROOM_LOOPS[this.classroomIndex];
      if (!sc) return;
      const picked = sc.options.find((o) => o.id === optionId);
      if (!picked) return;
      if (picked.isCorrect) {
        this.audio.play("sparkle");
        this.score += 100;
        this.habitStrength = Math.min(100, this.habitStrength + 12);
        this.distractionWeight = Math.max(10, this.distractionWeight - 8);
        this.barnaby.setFrame(3);
        this.celebrateTimer = 1.2;
        this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 25);
        this.ui.showToast(picked.feedback, "praise", 3400);
        this.time.delayedCall(1100, () => {
          if (this.stage === "schedules" && this.schedulePhase === "classroom") {
            this.loadClassroomScenario(this.classroomIndex + 1);
          }
        });
      } else {
        this.audio.play("redirect");
        this.distractionWeight = Math.min(60, this.distractionWeight + 5);
        this.ui.showToast(picked.feedback, "redirect", 3800);
      }
      this.pushHudSnapshot();
    }
    finishLab() {
      this.stage = "complete";
      this.screen = "gameover";
      this.audio.play("stage_clear");
      this.barnaby.setFrame(3);
      this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 25);
      this.ui.renderStage3Panel(null);
      this.ui.showCompletion(this.score, Array.from(this.unlockedConcepts));
      this.pushHudSnapshot();
    }
    // --- STATION CREATION & INTERACTION ---
    clearStations() {
      for (const s of this.stations) {
        s.container.destroy();
      }
      this.stations = [];
    }
    createStation(id, toolFrame, title, subtitle, fillColor, borderColor) {
      const cardW = this.isPortrait ? 114 : 158;
      const cardH = this.isPortrait ? 104 : 114;
      const container = this.add.container(0, 0).setDepth(15);
      const glow = this.add.graphics();
      const bg = this.add.graphics();
      bg.fillStyle(fillColor, 0.96);
      bg.lineStyle(3, borderColor, 1);
      bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
      bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
      const icon = this.add.sprite(0, -24, "lab_tools", toolFrame).setOrigin(0.5);
      const iconScale = this.isPortrait ? 0.175 : 0.215;
      icon.setScale(iconScale);
      const lbl = this.add.text(0, 24, title, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: this.isPortrait ? "13px" : "15px",
        color: "#473225",
        align: "center"
      }).setOrigin(0.5);
      const sub = this.add.text(0, 42, subtitle, {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: this.isPortrait ? "11px" : "12px",
        color: "#6F5342",
        align: "center"
      }).setOrigin(0.5);
      container.add([glow, bg, icon, lbl, sub]);
      container.setSize(cardW, cardH);
      container.setInteractive({ useHandCursor: true, draggable: true });
      this.input.setDraggable(container);
      let pointerDownTime = 0;
      let startX = 0;
      let startY = 0;
      container.on("pointerdown", (pointer) => {
        pointerDownTime = this.time.now;
        startX = pointer.x;
        startY = pointer.y;
      });
      container.on("pointerup", (pointer) => {
        const moved = import_phaser.default.Math.Distance.Between(startX, startY, pointer.x, pointer.y);
        if (moved < 14 && this.time.now - pointerDownTime < 350) {
          this.handleStationActivated(id);
        }
      });
      this.stations.push({
        id,
        container,
        homeX: 0,
        homeY: 0,
        bg,
        glow,
        enabled: true
      });
    }
    handleStationActivated(stationId) {
      if (this.screen !== "playing" || this.ui.isModalOpen()) return;
      if (this.isDistracted) {
        this.audio.play("redirect");
        this.ui.showToast('Barnaby spotted a paper butterfly! Tap "Guide Focus Back" gently first.', "redirect");
        return;
      }
      if (this.stage === "classical") {
        this.handleClassicalAction(stationId);
      } else if (this.stage === "operant") {
        this.handleOperantAction(stationId);
      }
    }
    handleClassicalAction(stationId) {
      if (stationId === "bell") {
        this.audio.play("bell");
        this.tweens.add({
          targets: this.barnaby,
          scaleY: this.barnaby.scaleY * 1.07,
          duration: 110,
          yoyo: true
        });
        if (this.tutorialStep === 0) {
          this.tutorialStep = 1;
          this.barnaby.setFrame(2);
          this.updateBubble("Hmm? Just a bell sound...");
          this.ui.showToast(
            "Notice: The bell is a NEUTRAL cue right now! Now ring the Bell, then quickly give a Treat to pair them.",
            "redirect",
            4200
          );
          this.pushHudSnapshot();
          return;
        }
        if (this.classicalPairings >= 3) {
          this.audio.play("sparkle");
          this.score += 120;
          this.habitStrength = 92;
          this.distractionWeight = 14;
          this.barnaby.setFrame(3);
          this.celebrateTimer = 1.6;
          this.updateBubble("Yay!! Bell means Treat! \u{1F43E}\u2728");
          this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 25);
          this.unlockedConcepts.add("classical");
          this.seenConcepts.add("classical");
          this.time.delayedCall(900, () => {
            this.ui.showConcept("classical", () => {
              this.setupStage2Operant(true);
            });
          });
          this.pushHudSnapshot();
          return;
        }
        this.bellWindowTimer = this.bellWindowMax;
        this.barnaby.setFrame(0);
        this.updateBubble("Ding! Now drag or tap the Treat!");
        this.pushHudSnapshot();
      } else if (stationId === "treat") {
        if (this.tutorialStep === 0) {
          this.audio.play("redirect");
          this.ui.showToast("First, try ringing the Silver Bell alone so we can see how Barnaby reacts!", "redirect");
          return;
        }
        if (this.classicalPairings >= 3) {
          this.audio.play("redirect");
          this.ui.showToast("Test time! Ring the Silver Bell ALONE (no treat) to see if Barnaby anticipates!", "redirect");
          return;
        }
        if (this.bellWindowTimer > 0) {
          this.bellWindowTimer = 0;
          this.classicalPairings += 1;
          this.score += 60;
          this.habitStrength = Math.min(82, 22 + this.classicalPairings * 20);
          this.distractionWeight = Math.max(18, 42 - this.classicalPairings * 7);
          this.audio.play("treat");
          this.audio.play("sparkle");
          this.barnaby.setFrame(1);
          this.celebrateTimer = 1.1;
          this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 20);
          this.updateBubble(`Paired ${this.classicalPairings}/3! Yummy!`);
          this.ui.showToast(
            `Great pairing (${this.classicalPairings}/3)! Barnaby\u2019s brain is linking Bell \u2192 Treat!`,
            "praise",
            2800
          );
          if (this.classicalPairings === 2 && !this.distractionShownInStage1) {
            this.distractionShownInStage1 = true;
            this.time.delayedCall(1250, () => {
              if (this.stage === "classical" && this.classicalPairings === 2) {
                this.triggerDistraction();
              }
            });
          }
        } else {
          this.audio.play("redirect");
          this.ui.showToast("Ring the Silver Bell FIRST, then quickly give the Treat so they pair together!", "redirect");
        }
        this.pushHudSnapshot();
      }
    }
    handleOperantAction(tool) {
      const scenario = OPERANT_SCENARIOS[this.operantIndex];
      if (!scenario) return;
      if (tool === scenario.correctTool) {
        this.audio.play("sparkle");
        if (tool === "positive") this.audio.play("treat");
        this.score += 100;
        this.habitStrength = Math.min(96, this.habitStrength + 14);
        this.distractionWeight = Math.max(12, this.distractionWeight - 8);
        this.barnaby.setFrame(3);
        this.celebrateTimer = 1.2;
        this.updateBubble("Woof! Great choice! \u2728");
        this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 22);
        this.ui.showToast(scenario.successMessage, "praise", 3400);
        this.unlockedConcepts.add(scenario.unlockConcept);
        const shouldShowConcept = !this.seenConcepts.has(scenario.unlockConcept);
        if (shouldShowConcept) {
          this.seenConcepts.add(scenario.unlockConcept);
        }
        this.time.delayedCall(950, () => {
          if (this.stage !== "operant") return;
          const advance = () => this.loadOperantScenario(this.operantIndex + 1);
          if (shouldShowConcept) {
            this.ui.showConcept(scenario.unlockConcept, advance);
          } else {
            advance();
          }
        });
      } else {
        this.audio.play("redirect");
        this.distractionWeight = Math.min(68, this.distractionWeight + 6);
        this.barnaby.setFrame(2);
        this.ui.showToast(scenario.wrongHints[tool], "redirect", 4200);
      }
      this.pushHudSnapshot();
    }
    triggerDistraction() {
      this.isDistracted = true;
      this.distractionWeight = Math.min(72, this.distractionWeight + 24);
      this.barnaby.setFrame(2);
      this.distractionSprite.setVisible(true);
      this.redirectCueContainer.setVisible(true);
      this.audio.play("redirect");
      this.updateBubble("Ooh! A paper butterfly!");
      this.pushHudSnapshot();
    }
    resolveGentleRedirection() {
      this.isDistracted = false;
      this.distractionSprite.setVisible(false);
      this.redirectCueContainer.setVisible(false);
      this.distractionWeight = Math.max(18, this.distractionWeight - 24);
      this.score += 40;
      this.audio.play("sparkle");
      this.barnaby.setFrame(1);
      this.celebrateTimer = 0.8;
      this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 16);
      this.updateBubble("Back on the mat! Ready! \u{1F43E}");
      this.ui.showToast(
        "Gentle redirection! Guiding focus back calmly\u2014never scolding\u2014keeps learning safe and happy.",
        "praise",
        3500
      );
      this.pushHudSnapshot();
    }
    triggerPraiseBurst(x, y) {
      this.sparkles.explode(22, x, y);
    }
    updateBubble(text) {
      this.barnabyBubbleText.setText(text);
      const padX = 14;
      const padY = 8;
      const w = Math.max(120, this.barnabyBubbleText.width + padX * 2);
      const h = this.barnabyBubbleText.height + padY * 2;
      this.barnabyBubbleBg.clear();
      this.barnabyBubbleBg.fillStyle(16776696, 0.96);
      this.barnabyBubbleBg.lineStyle(2.5, 14270371, 1);
      this.barnabyBubbleBg.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
      this.barnabyBubbleBg.strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
      this.barnabyBubbleBg.fillTriangle(-7, h / 2 - 1, 7, h / 2 - 1, 0, h / 2 + 9);
    }
    updateDropZoneFeedback(dragX, dragY) {
      const dist = import_phaser.default.Math.Distance.Between(dragX, dragY, this.matCenterX, this.matCenterY);
      const radius = this.isPortrait ? 122 : 148;
      this.dropZoneRing.clear();
      const isInside = dist <= radius;
      this.dropZoneRing.lineStyle(isInside ? 5 : 3, isInside ? 4885348 : 9225634, isInside ? 0.9 : 0.5);
      this.dropZoneRing.fillStyle(9225634, isInside ? 0.16 : 0.06);
      this.dropZoneRing.fillCircle(this.matCenterX, this.matCenterY, radius * 0.72);
      this.dropZoneRing.strokeCircle(this.matCenterX, this.matCenterY, radius * 0.72);
    }
    layoutScene(width, height) {
      this.centerX = width / 2;
      this.centerY = height / 2;
      this.isPortrait = height > width;
      if (this.bgImage) {
        const scaleX = width / 2048;
        const scaleY = height / 1024;
        const bgScale = Math.max(scaleX, scaleY);
        this.bgImage.setPosition(this.centerX, this.centerY).setScale(bgScale);
      }
      const isShortLandscape = !this.isPortrait && height < 460;
      this.matCenterX = this.centerX;
      this.matCenterY = this.isPortrait ? height * 0.6 : isShortLandscape ? height * 0.47 : height * 0.52;
      const dogScale = this.isPortrait ? import_phaser.default.Math.Clamp(width / 1180, 0.28, 0.4) : isShortLandscape ? 0.26 : import_phaser.default.Math.Clamp(Math.min(width, height) / 1420, 0.36, 0.52);
      this.barnaby.setPosition(this.matCenterX, this.matCenterY + (isShortLandscape ? 16 : 38)).setScale(dogScale);
      this.barnabyShadow.setPosition(this.matCenterX, this.matCenterY + (isShortLandscape ? 22 : 46)).setSize(134 * (dogScale / 0.44), 36 * (dogScale / 0.44));
      this.barnabyBubble.setPosition(
        this.matCenterX,
        this.matCenterY - (this.isPortrait ? 84 : isShortLandscape ? 58 : 112)
      );
      const propOffsetX = this.isPortrait ? 105 : 165;
      this.propSprite.setPosition(this.matCenterX + propOffsetX, this.matCenterY + 18).setScale(dogScale * 0.68);
      this.redirectCueContainer.setPosition(this.matCenterX, this.matCenterY + 72);
      if (this.isPortrait) {
        this.fulcrumContainer.setPosition(this.centerX, Math.max(242, height * 0.3)).setScale(0.76);
      } else {
        const fx = Math.max(118, width * 0.16);
        const fy = isShortLandscape ? height * 0.56 : height * 0.5;
        const fScale = isShortLandscape ? 0.68 : Math.min(1, width / 1100);
        this.fulcrumContainer.setPosition(fx, fy).setScale(fScale);
      }
      if (this.isPortrait) {
        this.scheduleMeterContainer.setPosition(this.centerX, Math.max(378, height * 0.46)).setScale(0.76);
      } else {
        const sx = Math.min(width - 150, width * 0.82);
        const sy = isShortLandscape ? height * 0.56 : height * 0.5;
        const sScale = isShortLandscape ? 0.68 : Math.min(1, width / 1120);
        this.scheduleMeterContainer.setPosition(sx, sy).setScale(sScale);
      }
      this.layoutStations();
    }
    layoutStations() {
      const count = this.stations.length;
      if (count === 0) return;
      const width = this.scale.width;
      const height = this.scale.height;
      const isShortLandscape = !this.isPortrait && height < 460;
      const cardScale = isShortLandscape ? 0.72 : 1;
      const y = this.isPortrait ? height - 105 : isShortLandscape ? height - 52 : height - 92;
      const spacing = this.isPortrait ? Math.min(126, (width - 28) / count) : Math.min(isShortLandscape ? 142 : 192, (width - 80) / count);
      const startX = this.centerX - (count - 1) * spacing / 2;
      this.stations.forEach((s, idx) => {
        s.homeX = startX + idx * spacing;
        s.homeY = y;
        s.container.setPosition(s.homeX, s.homeY).setScale(cardScale);
      });
    }
    stepSimulation(dtSec) {
      this.animTime += dtSec;
      if (this.barnaby) {
        const baseY = this.matCenterY + 34;
        const bob = Math.sin(this.animTime * 3) * 3.5;
        this.barnaby.y = baseY + bob;
      }
      if (this.celebrateTimer > 0) {
        this.celebrateTimer -= dtSec;
        if (this.celebrateTimer <= 0 && !this.isDistracted) {
          this.barnaby.setFrame(this.stage === "schedules" && this.variableStickiness > 65 ? 1 : 0);
        }
      }
      if (this.bellWindowTimer > 0) {
        this.bellWindowTimer = Math.max(0, this.bellWindowTimer - dtSec);
        if (this.bellWindowTimer === 0 && this.stage === "classical" && this.classicalPairings < 3) {
          this.updateBubble("Oops, window closed! Ring Bell again!");
        }
      }
      if (this.isDistracted && this.distractionSprite.visible) {
        const bx = this.matCenterX - 95 + Math.cos(this.animTime * 2.6) * 28;
        const by = this.matCenterY - 46 + Math.sin(this.animTime * 4.4) * 18;
        this.distractionSprite.setPosition(bx, by).setScale(0.18 + Math.sin(this.animTime * 8) * 0.015);
        this.redirectCueContainer.setScale(1 + Math.sin(this.animTime * 5) * 0.04);
      }
      const balanceDelta = (this.distractionWeight - this.habitStrength) / 100;
      const targetAngle = import_phaser.default.Math.Clamp(balanceDelta * 0.42, -0.34, 0.34);
      const springK = 18;
      const damping = 5.2;
      const accel = (targetAngle - this.currentBeamAngle) * springK - this.beamAngularVel * damping;
      this.beamAngularVel += accel * dtSec;
      this.currentBeamAngle += this.beamAngularVel * dtSec;
      this.drawFulcrum();
      this.drawPairingRing();
      this.drawStationHighlights();
      if (this.scheduleMeterContainer.visible) {
        this.drawScheduleMeter();
      }
    }
    update(_time, delta) {
      const dtSec = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dtSec);
    }
    drawPairingRing() {
      this.pairingRing.clear();
      if (this.stage === "classical" && this.bellWindowTimer > 0) {
        const pct = this.bellWindowTimer / this.bellWindowMax;
        const radius = this.isPortrait ? 78 : 94;
        this.pairingRing.lineStyle(6, 16106577, 0.9);
        this.pairingRing.beginPath();
        this.pairingRing.arc(
          this.matCenterX,
          this.matCenterY + 6,
          radius,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * pct,
          false
        );
        this.pairingRing.strokePath();
      }
    }
    drawStationHighlights() {
      const pulse = 0.55 + 0.45 * Math.sin(this.animTime * 5.2);
      for (const s of this.stations) {
        s.glow.clear();
        let highlight = false;
        if (this.stage === "classical" && !this.isDistracted) {
          if (s.id === "bell" && (this.tutorialStep === 0 || this.bellWindowTimer <= 0)) {
            highlight = true;
          } else if (s.id === "treat" && this.bellWindowTimer > 0 && this.classicalPairings < 3) {
            highlight = true;
          }
        }
        if (highlight) {
          const w = this.isPortrait ? 122 : 166;
          const h = this.isPortrait ? 112 : 122;
          s.glow.lineStyle(4, 16106577, pulse);
          s.glow.strokeRoundedRect(-w / 2, -h / 2, w, h, 20);
        }
      }
    }
    drawFulcrum() {
      const g = this.fulcrumGraphics;
      g.clear();
      g.fillStyle(16775662, 0.92);
      g.lineStyle(2.5, 14270371, 1);
      g.fillRoundedRect(-118, -86, 236, 164, 20);
      g.strokeRoundedRect(-118, -86, 236, 164, 20);
      g.fillStyle(14264179, 1);
      g.fillRoundedRect(-44, 24, 88, 12, 6);
      g.fillStyle(15895677, 1);
      g.lineStyle(2, 7031349, 1);
      g.fillTriangle(0, -14, -18, 24, 18, 24);
      g.strokeTriangle(0, -14, -18, 24, 18, 24);
      const halfLen = 78;
      const cos = Math.cos(this.currentBeamAngle);
      const sin = Math.sin(this.currentBeamAngle);
      const lx = -halfLen * cos;
      const ly = -14 - halfLen * sin;
      const rx = halfLen * cos;
      const ry = -14 + halfLen * sin;
      g.lineStyle(6, 7031349, 1);
      g.lineBetween(lx, ly, rx, ry);
      g.fillStyle(16106577, 1);
      g.fillCircle(0, -14, 7);
      g.lineStyle(2, 7031349, 0.8);
      g.lineBetween(lx, ly, lx - 14, ly + 22);
      g.lineBetween(lx, ly, lx + 14, ly + 22);
      g.fillStyle(9225634, 1);
      g.fillRoundedRect(lx - 22, ly + 20, 44, 10, 5);
      const starCount = Math.max(1, Math.round(this.habitStrength / 25));
      g.fillStyle(16106577, 1);
      for (let i = 0; i < starCount; i++) {
        g.fillCircle(lx - 10 + i * 7, ly + 15, 4.5);
      }
      g.lineStyle(2, 7031349, 0.8);
      g.lineBetween(rx, ry, rx - 14, ry + 22);
      g.lineBetween(rx, ry, rx + 14, ry + 22);
      g.fillStyle(15895677, 0.9);
      g.fillRoundedRect(rx - 22, ry + 20, 44, 10, 5);
      const distCount = Math.max(1, Math.round(this.distractionWeight / 28));
      g.fillStyle(9094376, 1);
      for (let i = 0; i < distCount; i++) {
        g.fillCircle(rx - 8 + i * 7, ry + 15, 4);
      }
      this.fulcrumMeterText.setText(`Habit Strength: ${Math.round(this.habitStrength)}%`);
    }
    drawScheduleMeter() {
      const g = this.scheduleMeterGraphics;
      g.clear();
      g.fillStyle(16775662, 0.94);
      g.lineStyle(2.5, 14270371, 1);
      g.fillRoundedRect(-146, -86, 292, 164, 20);
      g.strokeRoundedRect(-146, -86, 292, 164, 20);
      this.scheduleFixedText.setText(`Fixed Ratio Stickiness: ${Math.round(this.fixedStickiness)}%`);
      g.fillStyle(15265780, 1);
      g.fillRoundedRect(-132, -32, 264, 14, 7);
      g.fillStyle(9094376, 1);
      g.fillRoundedRect(-132, -32, 264 * this.fixedStickiness / 100, 14, 7);
      this.fixedPips.forEach((rewarded, i) => {
        g.fillStyle(rewarded ? 16106577 : 14270371, 1);
        g.fillCircle(-124 + i * 28, -8, rewarded ? 6 : 4);
      });
      this.scheduleVarText.setText(`Variable Ratio Stickiness: ${Math.round(this.variableStickiness)}%`);
      g.fillStyle(15201516, 1);
      g.fillRoundedRect(-132, 30, 264, 14, 7);
      g.fillStyle(4885348, 1);
      g.fillRoundedRect(-132, 30, 264 * this.variableStickiness / 100, 14, 7);
      this.variablePips.forEach((rewarded, i) => {
        g.fillStyle(rewarded ? 16106577 : 14270371, 1);
        g.fillCircle(-124 + i * 28, 54, rewarded ? 6 : 4);
      });
    }
    syncStage3UI() {
      if (this.stage !== "schedules") {
        this.ui.renderStage3Panel(null);
        return;
      }
      const viewState = this.schedulePhase === "experiment" ? {
        mode: "experiment",
        scheduleType: this.scheduleType,
        fixedTrials: this.fixedTrials,
        variableTrials: this.variableTrials,
        fixedStickiness: this.fixedStickiness,
        variableStickiness: this.variableStickiness,
        testingPause: this.testingPause,
        pauseStep: this.pauseStep,
        canAdvanceToClassroom: this.pauseCompleted
      } : {
        mode: "classroom",
        scheduleType: this.scheduleType,
        fixedTrials: this.fixedTrials,
        variableTrials: this.variableTrials,
        fixedStickiness: this.fixedStickiness,
        variableStickiness: this.variableStickiness,
        testingPause: false,
        pauseStep: 0,
        canAdvanceToClassroom: false,
        classroomScenario: CLASSROOM_LOOPS[this.classroomIndex],
        classroomIndex: this.classroomIndex,
        classroomTotal: CLASSROOM_LOOPS.length
      };
      this.ui.renderStage3Panel(viewState);
    }
    getCurrentPrompt() {
      if (this.stage === "classical") {
        if (this.isDistracted) {
          return {
            tag: "Gentle Redirection",
            text: 'Barnaby got distracted by a paper butterfly! Tap "Guide Focus Back" gently to help him refocus.'
          };
        }
        if (this.tutorialStep === 0) {
          return {
            tag: "Tutorial \u2022 Step 1",
            text: "Drag (or tap) the Silver Bell onto Barnaby to see how he reacts to a brand-new neutral cue."
          };
        }
        if (this.classicalPairings < 3) {
          return {
            tag: `Stage 1 \u2022 Classical Pairing (${this.classicalPairings}/3)`,
            text: this.bellWindowTimer > 0 ? "Quick! Drag (or tap) the Treat Bowl to Barnaby while the golden pairing ring is active!" : "Ring the Silver Bell first, then quickly give Barnaby a Treat to pair them together!"
          };
        }
        return {
          tag: "Stage 1 \u2022 Conditioning Test!",
          text: "Now ring the Silver Bell ALONE (no treat!) to test if Barnaby learned the association!"
        };
      }
      if (this.stage === "operant") {
        const sc = OPERANT_SCENARIOS[this.operantIndex];
        return {
          tag: sc ? sc.title : "Stage 2 \u2022 Operant Conditioning",
          text: sc ? sc.goalText : ""
        };
      }
      if (this.stage === "schedules") {
        if (this.schedulePhase === "experiment") {
          if (this.testingPause) {
            return {
              tag: "Stage 3 \u2022 Extinction Resistance Test",
              text: 'Tap "Practice Sit Trial" with NO treats and watch how Variable Ratio stays much stickier than Fixed Ratio!'
            };
          }
          if (this.pauseCompleted) {
            return {
              tag: "Stage 3 \u2022 Discovery Unlocked!",
              text: 'Variable Ratio stayed ultra-sticky! Tap "Classroom Habit Board \u2192" to apply this to real K\u201312 routines.'
            };
          }
          return {
            tag: "Stage 3 \u2022 Schedule Calibration Lab",
            text: "Run at least 3 trials on Fixed Ratio AND 3 trials on Variable Ratio, then test a No-Reward Pause!"
          };
        }
        const sc = CLASSROOM_LOOPS[this.classroomIndex];
        return {
          tag: sc ? sc.title : "Classroom Habit-Loop Board",
          text: sc ? sc.goalText : ""
        };
      }
      return { tag: "", text: "" };
    }
    pushHudSnapshot() {
      if (!this.ui) return;
      const prompt = this.getCurrentPrompt();
      const stageNumber = this.stage === "classical" ? 1 : this.stage === "operant" ? 2 : 3;
      const stageName = this.stage === "classical" ? "Classical Lab" : this.stage === "operant" ? "Operant Match" : this.stage === "schedules" ? this.schedulePhase === "experiment" ? "Schedule Lab" : "Classroom Board" : "Master Trainer";
      const snapshot = {
        screen: this.screen,
        stage: this.stage,
        stageNumber,
        stageName,
        score: this.score,
        habitStrength: this.habitStrength,
        distractionWeight: this.distractionWeight,
        unlockedConcepts: Array.from(this.unlockedConcepts),
        promptTag: prompt.tag,
        promptText: prompt.text
      };
      this.ui.updateHud(snapshot);
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/ui/OverlayUI.ts
  var OverlayUI = class extends eventemitter3_default {
    titleOverlay;
    hudTop;
    hudStage;
    hudStageName;
    hudScore;
    btnStart;
    btnGuide;
    btnMute;
    promptBanner;
    promptTag;
    promptText;
    redirectToast;
    toastTimer = null;
    conceptModal;
    conceptBadge;
    conceptTitle;
    conceptBody;
    conceptMyth;
    conceptTip;
    btnConceptOk;
    guideModal;
    guideList;
    btnGuideClose;
    completeModal;
    completeSummary;
    completeBadges;
    btnPlayAgain;
    stage3Panel;
    unlockedConcepts = [];
    conceptCloseCallback = null;
    sceneReady = false;
    constructor() {
      super();
      this.titleOverlay = document.getElementById("title-overlay");
      this.hudTop = document.getElementById("hud-top");
      this.hudStage = document.getElementById("hud-stage");
      this.hudStageName = document.getElementById("hud-stage-name");
      this.hudScore = document.getElementById("hud-score");
      this.btnStart = document.getElementById("btn-start");
      this.btnGuide = document.getElementById("btn-guide");
      this.btnMute = document.getElementById("btn-mute");
      this.promptBanner = document.getElementById("prompt-banner");
      this.promptTag = document.getElementById("prompt-tag");
      this.promptText = document.getElementById("prompt-text");
      this.redirectToast = document.getElementById("redirect-toast");
      this.conceptModal = document.getElementById("concept-modal");
      this.conceptBadge = document.getElementById("concept-badge");
      this.conceptTitle = document.getElementById("concept-title");
      this.conceptBody = document.getElementById("concept-body");
      this.conceptMyth = document.getElementById("concept-myth");
      this.conceptTip = document.getElementById("concept-tip");
      this.btnConceptOk = document.getElementById("btn-concept-ok");
      this.guideModal = document.getElementById("guide-modal");
      this.guideList = document.getElementById("guide-list");
      this.btnGuideClose = document.getElementById("btn-guide-close");
      this.completeModal = document.getElementById("complete-modal");
      this.completeSummary = document.getElementById("complete-summary");
      this.completeBadges = document.getElementById("complete-badges");
      this.btnPlayAgain = document.getElementById("btn-play-again");
      this.stage3Panel = document.getElementById("stage3-panel");
      this.btnStart.disabled = true;
      this.bindEvents();
    }
    setSceneReady(ready) {
      this.sceneReady = ready;
      this.btnStart.disabled = !ready;
    }
    bindEvents() {
      const triggerStart = () => {
        if (!this.sceneReady) return;
        this.titleOverlay.classList.add("hidden");
        this.hudTop.style.visibility = "visible";
        this.emit("start-game");
      };
      this.btnStart.addEventListener("click", triggerStart);
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay) triggerStart();
      });
      this.btnMute.addEventListener("click", () => {
        this.emit("toggle-mute");
      });
      this.btnGuide.addEventListener("click", () => {
        this.emit("ui-click");
        this.openGuide();
      });
      this.btnGuideClose.addEventListener("click", () => {
        this.emit("ui-click");
        this.guideModal.classList.add("hidden");
      });
      this.btnConceptOk.addEventListener("click", () => {
        this.emit("ui-click");
        this.conceptModal.classList.add("hidden");
        const cb = this.conceptCloseCallback;
        this.conceptCloseCallback = null;
        cb?.();
      });
      this.btnPlayAgain.addEventListener("click", () => {
        this.emit("ui-click");
        this.completeModal.classList.add("hidden");
        this.emit("play-again");
      });
    }
    setMutedState(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    updateHud(snapshot) {
      this.unlockedConcepts = [...snapshot.unlockedConcepts];
      if (snapshot.screen === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.hudTop.style.visibility = "hidden";
        this.promptBanner.classList.add("hidden");
        this.stage3Panel.classList.add("hidden");
        this.completeModal.classList.add("hidden");
        return;
      }
      this.titleOverlay.classList.add("hidden");
      this.hudTop.style.visibility = "visible";
      this.hudStage.textContent = snapshot.stage === "complete" ? "Lab Complete" : `Stage ${snapshot.stageNumber}/3`;
      this.hudStageName.textContent = snapshot.stageName;
      this.hudScore.textContent = `\u2605 ${snapshot.score}`;
      if (snapshot.promptText) {
        this.promptBanner.classList.remove("hidden");
        this.promptTag.textContent = snapshot.promptTag;
        this.promptText.textContent = snapshot.promptText;
      } else {
        this.promptBanner.classList.add("hidden");
      }
    }
    showConcept(conceptId, onClose) {
      const entry = CONCEPTS[conceptId];
      if (!entry) {
        onClose?.();
        return;
      }
      this.conceptBadge.textContent = entry.badge;
      this.conceptTitle.textContent = entry.title;
      this.conceptBody.textContent = entry.body;
      if (entry.mythBuster) {
        this.conceptMyth.classList.remove("hidden");
        this.conceptMyth.innerHTML = `<strong>Important Myth-Buster:</strong> ${entry.mythBuster}`;
      } else {
        this.conceptMyth.classList.add("hidden");
        this.conceptMyth.textContent = "";
      }
      this.conceptTip.innerHTML = `<strong>Real-World Tip:</strong> ${entry.realWorldTip}`;
      this.conceptCloseCallback = onClose ?? null;
      this.conceptModal.classList.remove("hidden");
    }
    isModalOpen() {
      return !this.conceptModal.classList.contains("hidden") || !this.guideModal.classList.contains("hidden") || !this.completeModal.classList.contains("hidden") || !this.titleOverlay.classList.contains("hidden");
    }
    showToast(message, kind = "redirect", durationMs = 3400) {
      this.redirectToast.textContent = message;
      this.redirectToast.classList.remove("praise");
      if (kind === "praise") {
        this.redirectToast.classList.add("praise");
      }
      this.redirectToast.classList.add("visible");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.redirectToast.classList.remove("visible");
        this.toastTimer = null;
      }, durationMs);
    }
    openGuide() {
      this.guideList.innerHTML = "";
      if (this.unlockedConcepts.length === 0) {
        const empty = document.createElement("div");
        empty.className = "guide-item";
        empty.innerHTML = "<h4>Start Exploring!</h4><p>Complete lab activities to unlock plain-language conditioning cards here.</p>";
        this.guideList.appendChild(empty);
      } else {
        for (const id of this.unlockedConcepts) {
          const c = CONCEPTS[id];
          const div = document.createElement("div");
          div.className = "guide-item";
          div.innerHTML = `<h4>${c.title}</h4><p>${c.body}</p>`;
          this.guideList.appendChild(div);
        }
      }
      this.guideModal.classList.remove("hidden");
    }
    renderStage3Panel(state) {
      if (!state) {
        this.stage3Panel.classList.add("hidden");
        this.stage3Panel.innerHTML = "";
        return;
      }
      this.stage3Panel.classList.remove("hidden");
      this.stage3Panel.innerHTML = "";
      if (state.mode === "experiment") {
        const topRow = document.createElement("div");
        topRow.className = "stage3-row";
        const btnFixed = document.createElement("button");
        btnFixed.type = "button";
        btnFixed.className = `choice-btn ${state.scheduleType === "fixed" ? "active" : ""}`;
        btnFixed.textContent = `Fixed Ratio (Every 3) \u2022 ${state.fixedTrials}/6`;
        btnFixed.disabled = state.testingPause;
        btnFixed.addEventListener("click", () => this.emit("schedule-select", "fixed"));
        const btnVar = document.createElement("button");
        btnVar.type = "button";
        btnVar.className = `choice-btn ${state.scheduleType === "variable" ? "active" : ""}`;
        btnVar.textContent = `Variable Ratio (Surprise!) \u2022 ${state.variableTrials}/6`;
        btnVar.disabled = state.testingPause;
        btnVar.addEventListener("click", () => this.emit("schedule-select", "variable"));
        topRow.append(btnFixed, btnVar);
        const actionRow = document.createElement("div");
        actionRow.className = "stage3-row";
        const btnTrial = document.createElement("button");
        btnTrial.type = "button";
        btnTrial.className = "choice-btn primary";
        btnTrial.textContent = state.testingPause ? `Pause Step ${state.pauseStep}/3 (No Treat)` : "\u{1F43E} Practice Sit Trial";
        btnTrial.addEventListener("click", () => this.emit("schedule-trial"));
        actionRow.appendChild(btnTrial);
        const bothReady = state.fixedTrials >= 3 && state.variableTrials >= 3;
        if (bothReady && !state.testingPause && !state.canAdvanceToClassroom) {
          const btnPause = document.createElement("button");
          btnPause.type = "button";
          btnPause.className = "choice-btn coral";
          btnPause.textContent = "\u23F8 Test No-Reward Pause!";
          btnPause.addEventListener("click", () => this.emit("schedule-pause-test"));
          actionRow.appendChild(btnPause);
        }
        if (state.canAdvanceToClassroom) {
          const btnNext = document.createElement("button");
          btnNext.type = "button";
          btnNext.className = "choice-btn sky";
          btnNext.textContent = "\u{1F3EB} Classroom Habit Board \u2192";
          btnNext.addEventListener("click", () => this.emit("enter-classroom-board"));
          actionRow.appendChild(btnNext);
        }
        this.stage3Panel.append(topRow, actionRow);
      } else if (state.mode === "classroom" && state.classroomScenario) {
        const scenario = state.classroomScenario;
        const row = document.createElement("div");
        row.className = "stage3-row";
        for (const opt of scenario.options) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-btn";
          btn.innerHTML = `<div>${opt.label}</div><div style="font-size:12px;font-weight:400;opacity:0.85;">${opt.detail}</div>`;
          btn.addEventListener("click", () => this.emit("classroom-choice", opt.id));
          row.appendChild(btn);
        }
        this.stage3Panel.appendChild(row);
      }
    }
    showCompletion(score, unlocked) {
      this.stage3Panel.classList.add("hidden");
      this.promptBanner.classList.add("hidden");
      this.completeSummary.textContent = `You earned \u2605 ${score} Habit Stars helping Barnaby and designing humane classroom habit loops!`;
      this.completeBadges.innerHTML = "";
      for (const id of unlocked) {
        const tag = document.createElement("span");
        tag.className = "mini-tag";
        tag.textContent = `\u2713 ${CONCEPTS[id].title}`;
        this.completeBadges.appendChild(tag);
      }
      this.completeModal.classList.remove("hidden");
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
    const audio = new LabAudio();
    void audio.initAndPreload();
    const ui = new OverlayUI();
    ui.setMutedState(audio.isMuted());
    const labScene = new LabScene(audio, ui);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#F7EFE0",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [labScene]
    });
    game.events.once("ready", () => {
      game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    });
    ui.on("start-game", () => {
      labScene.startNewGame();
    });
    ui.on("play-again", () => {
      labScene.startNewGame();
    });
    ui.on("toggle-mute", () => {
      const muted = audio.toggleMute();
      ui.setMutedState(muted);
    });
    ui.on("ui-click", () => {
      audio.play("click");
    });
    ui.on("schedule-select", (type) => {
      labScene.handleScheduleSelect(type);
    });
    ui.on("schedule-trial", () => {
      labScene.handleScheduleTrial();
    });
    ui.on("schedule-pause-test", () => {
      labScene.handleSchedulePauseTest();
    });
    ui.on("enter-classroom-board", () => {
      labScene.enterClassroomBoard();
    });
    ui.on("classroom-choice", (optionId) => {
      labScene.handleClassroomChoice(optionId);
    });
    window.game = {
      get state() {
        return {
          screen: labScene.screen,
          stage: labScene.stage,
          score: labScene.score,
          lives: 3,
          habitStrength: Math.round(labScene.habitStrength),
          distractionWeight: Math.round(labScene.distractionWeight),
          tutorialStep: labScene.tutorialStep,
          classicalPairings: labScene.classicalPairings,
          operantIndex: labScene.operantIndex,
          schedulePhase: labScene.schedulePhase,
          player: {
            x: Math.round(labScene.scale?.width ? labScene.scale.width / 2 : 640),
            y: Math.round(labScene.scale?.height ? labScene.scale.height / 2 : 360)
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          labScene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("LabScene");
      },
      resume() {
        game.scene.resume("LabScene");
      },
      startGame() {
        labScene.startNewGame();
      },
      skipToStage(stage) {
        labScene.skipToStage(stage);
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWtRVjBySi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvTGFiU2NlbmUudHMiLCAiLi4vc3JjL2NvbnRlbnQudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvdWkvT3ZlcmxheVVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgTGFiU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9MYWJTY2VuZSc7XG5pbXBvcnQgeyBPdmVybGF5VUkgfSBmcm9tICcuL3VpL092ZXJsYXlVSSc7XG5pbXBvcnQgdHlwZSB7IExhYlN0YWdlLCBTY2hlZHVsZVR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgY3VyYXRlZCBvZmZsaW5lIE9GTCBmb250cyBiZWZvcmUgcmVuZGVyaW5nIGNhbnZhcyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgd2l0aCBmYWxsYmFjayBmb250IGlmIGZvbnQgQVBJIGZhaWxzXG4gICAgfVxuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgTGFiQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5pbml0QW5kUHJlbG9hZCgpO1xuXG4gIGNvbnN0IHVpID0gbmV3IE92ZXJsYXlVSSgpO1xuICB1aS5zZXRNdXRlZFN0YXRlKGF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgY29uc3QgbGFiU2NlbmUgPSBuZXcgTGFiU2NlbmUoYXVkaW8sIHVpKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnI0Y3RUZFMCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUidcbiAgICB9LFxuICAgIHNjZW5lOiBbbGFiU2NlbmVdXG4gIH0pO1xuXG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9KTtcbiAgfSk7XG5cbiAgLy8gV2lyZSBVSSBPdmVybGF5IGV2ZW50cyAtPiBMYWJTY2VuZSArIEF1ZGlvXG4gIHVpLm9uKCdzdGFydC1nYW1lJywgKCkgPT4ge1xuICAgIGxhYlNjZW5lLnN0YXJ0TmV3R2FtZSgpO1xuICB9KTtcblxuICB1aS5vbigncGxheS1hZ2FpbicsICgpID0+IHtcbiAgICBsYWJTY2VuZS5zdGFydE5ld0dhbWUoKTtcbiAgfSk7XG5cbiAgdWkub24oJ3RvZ2dsZS1tdXRlJywgKCkgPT4ge1xuICAgIGNvbnN0IG11dGVkID0gYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHVpLnNldE11dGVkU3RhdGUobXV0ZWQpO1xuICB9KTtcblxuICB1aS5vbigndWktY2xpY2snLCAoKSA9PiB7XG4gICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgfSk7XG5cbiAgdWkub24oJ3NjaGVkdWxlLXNlbGVjdCcsICh0eXBlOiBTY2hlZHVsZVR5cGUpID0+IHtcbiAgICBsYWJTY2VuZS5oYW5kbGVTY2hlZHVsZVNlbGVjdCh0eXBlKTtcbiAgfSk7XG5cbiAgdWkub24oJ3NjaGVkdWxlLXRyaWFsJywgKCkgPT4ge1xuICAgIGxhYlNjZW5lLmhhbmRsZVNjaGVkdWxlVHJpYWwoKTtcbiAgfSk7XG5cbiAgdWkub24oJ3NjaGVkdWxlLXBhdXNlLXRlc3QnLCAoKSA9PiB7XG4gICAgbGFiU2NlbmUuaGFuZGxlU2NoZWR1bGVQYXVzZVRlc3QoKTtcbiAgfSk7XG5cbiAgdWkub24oJ2VudGVyLWNsYXNzcm9vbS1ib2FyZCcsICgpID0+IHtcbiAgICBsYWJTY2VuZS5lbnRlckNsYXNzcm9vbUJvYXJkKCk7XG4gIH0pO1xuXG4gIHVpLm9uKCdjbGFzc3Jvb20tY2hvaWNlJywgKG9wdGlvbklkOiBzdHJpbmcpID0+IHtcbiAgICBsYWJTY2VuZS5oYW5kbGVDbGFzc3Jvb21DaG9pY2Uob3B0aW9uSWQpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IGxhYlNjZW5lLnNjcmVlbixcbiAgICAgICAgc3RhZ2U6IGxhYlNjZW5lLnN0YWdlLFxuICAgICAgICBzY29yZTogbGFiU2NlbmUuc2NvcmUsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBoYWJpdFN0cmVuZ3RoOiBNYXRoLnJvdW5kKGxhYlNjZW5lLmhhYml0U3RyZW5ndGgpLFxuICAgICAgICBkaXN0cmFjdGlvbldlaWdodDogTWF0aC5yb3VuZChsYWJTY2VuZS5kaXN0cmFjdGlvbldlaWdodCksXG4gICAgICAgIHR1dG9yaWFsU3RlcDogbGFiU2NlbmUudHV0b3JpYWxTdGVwLFxuICAgICAgICBjbGFzc2ljYWxQYWlyaW5nczogbGFiU2NlbmUuY2xhc3NpY2FsUGFpcmluZ3MsXG4gICAgICAgIG9wZXJhbnRJbmRleDogbGFiU2NlbmUub3BlcmFudEluZGV4LFxuICAgICAgICBzY2hlZHVsZVBoYXNlOiBsYWJTY2VuZS5zY2hlZHVsZVBoYXNlLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICB4OiBNYXRoLnJvdW5kKGxhYlNjZW5lLnNjYWxlPy53aWR0aCA/IGxhYlNjZW5lLnNjYWxlLndpZHRoIC8gMiA6IDY0MCksXG4gICAgICAgICAgeTogTWF0aC5yb3VuZChsYWJTY2VuZS5zY2FsZT8uaGVpZ2h0ID8gbGFiU2NlbmUuc2NhbGUuaGVpZ2h0IC8gMiA6IDM2MClcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGxhYlNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnTGFiU2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucmVzdW1lKCdMYWJTY2VuZScpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgbGFiU2NlbmUuc3RhcnROZXdHYW1lKCk7XG4gICAgfSxcbiAgICBza2lwVG9TdGFnZShzdGFnZTogTGFiU3RhZ2UpIHtcbiAgICAgIGxhYlNjZW5lLnNraXBUb1N0YWdlKHN0YWdlKTtcbiAgICB9XG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncGF3c2l0aXZlX2hhYml0X2xhYl9tdXRlJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDVcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXRBbmRQcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2xhYi5tcDMnLFxuICAgICAgYmVsbDogJ2Fzc2V0cy9hdWRpby9zZnhfYmVsbC53YXYnLFxuICAgICAgdHJlYXQ6ICdhc3NldHMvYXVkaW8vc2Z4X3RyZWF0LndhdicsXG4gICAgICBzcGFya2xlOiAnYXNzZXRzL2F1ZGlvL3NmeF9zcGFya2xlLndhdicsXG4gICAgICByZWRpcmVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfcmVkaXJlY3Qud2F2JyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgc3RhZ2VfY2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YWdlX2NsZWFyLndhdidcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6ICdiZWxsJyB8ICd0cmVhdCcgfCAnc3BhcmtsZScgfCAncmVkaXJlY3QnIHwgJ2NsaWNrJyB8ICdzdGFnZV9jbGVhcicsIGppdHRlciA9IDAuMDQpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCB7IGppdHRlciB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDTEFTU1JPT01fTE9PUFMsIE9QRVJBTlRfU0NFTkFSSU9TIH0gZnJvbSAnLi4vY29udGVudCc7XG5pbXBvcnQgdHlwZSB7IExhYkF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBPdmVybGF5VUksIFN0YWdlM1NjaGVkdWxlVmlld1N0YXRlIH0gZnJvbSAnLi4vdWkvT3ZlcmxheVVJJztcbmltcG9ydCB0eXBlIHtcbiAgQ29uY2VwdElkLFxuICBHYW1lU2NyZWVuLFxuICBIdWRTbmFwc2hvdCxcbiAgTGFiU3RhZ2UsXG4gIE9wZXJhbnRUb29sSWQsXG4gIFNjaGVkdWxlVHlwZVxufSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBEcmFnZ2FibGVTdGF0aW9uIHtcbiAgaWQ6IHN0cmluZztcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBob21lWDogbnVtYmVyO1xuICBob21lWTogbnVtYmVyO1xuICBiZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBnbG93OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGVuYWJsZWQ6IGJvb2xlYW47XG59XG5cbmNvbnN0IFZBUklBQkxFX1JFV0FSRF9QQVRURVJOID0gW2ZhbHNlLCB0cnVlLCBmYWxzZSwgZmFsc2UsIHRydWUsIHRydWUsIGZhbHNlLCB0cnVlLCBmYWxzZSwgdHJ1ZV07XG5cbmV4cG9ydCBjbGFzcyBMYWJTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYXVkaW8hOiBMYWJBdWRpbztcbiAgcHJpdmF0ZSB1aSE6IE92ZXJsYXlVSTtcblxuICAvLyBDb3JlIGdhbWUgc3RhdGVcbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyBzdGFnZTogTGFiU3RhZ2UgPSAnY2xhc3NpY2FsJztcbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIGhhYml0U3RyZW5ndGggPSAyMDtcbiAgcHVibGljIGRpc3RyYWN0aW9uV2VpZ2h0ID0gMzU7XG4gIHB1YmxpYyB0dXRvcmlhbFN0ZXAgPSAwOyAvLyAwOiB0cnkgYmVsbCBhbG9uZSwgMS4uMzogcGFpciBiZWxsK3RyZWF0LCA0OiBiZWxsLW9ubHkgdGVzdFxuICBwdWJsaWMgY2xhc3NpY2FsUGFpcmluZ3MgPSAwO1xuICBwdWJsaWMgb3BlcmFudEluZGV4ID0gMDtcbiAgcHVibGljIHNjaGVkdWxlUGhhc2U6ICdleHBlcmltZW50JyB8ICdjbGFzc3Jvb20nID0gJ2V4cGVyaW1lbnQnO1xuXG4gIHByaXZhdGUgdW5sb2NrZWRDb25jZXB0cyA9IG5ldyBTZXQ8Q29uY2VwdElkPigpO1xuICBwcml2YXRlIHNlZW5Db25jZXB0cyA9IG5ldyBTZXQ8Q29uY2VwdElkPigpO1xuXG4gIC8vIENsYXNzaWNhbCBwYWlyaW5nIHN0YXRlXG4gIHByaXZhdGUgYmVsbFdpbmRvd1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBiZWxsV2luZG93TWF4ID0gNC41O1xuICBwcml2YXRlIGlzRGlzdHJhY3RlZCA9IGZhbHNlO1xuICBwcml2YXRlIGRpc3RyYWN0aW9uU2hvd25JblN0YWdlMSA9IGZhbHNlO1xuICBwcml2YXRlIGRpc3RyYWN0aW9uQ29vbGRvd24gPSAwO1xuXG4gIC8vIFNjaGVkdWxlIGV4cGVyaW1lbnQgc3RhdGUgKFN0YWdlIDNBKVxuICBwcml2YXRlIHNjaGVkdWxlVHlwZTogU2NoZWR1bGVUeXBlID0gJ2ZpeGVkJztcbiAgcHJpdmF0ZSBmaXhlZFRyaWFscyA9IDA7XG4gIHByaXZhdGUgdmFyaWFibGVUcmlhbHMgPSAwO1xuICBwcml2YXRlIGZpeGVkU3RpY2tpbmVzcyA9IDI4O1xuICBwcml2YXRlIHZhcmlhYmxlU3RpY2tpbmVzcyA9IDI4O1xuICBwcml2YXRlIGZpeGVkUGlwczogYm9vbGVhbltdID0gW107XG4gIHByaXZhdGUgdmFyaWFibGVQaXBzOiBib29sZWFuW10gPSBbXTtcbiAgcHJpdmF0ZSB0ZXN0aW5nUGF1c2UgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYXVzZVN0ZXAgPSAwO1xuICBwcml2YXRlIHBhdXNlQ29tcGxldGVkID0gZmFsc2U7XG5cbiAgLy8gQ2xhc3Nyb29tIGxvb3Agc3RhdGUgKFN0YWdlIDNCKVxuICBwcml2YXRlIGNsYXNzcm9vbUluZGV4ID0gMDtcblxuICAvLyBEaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJ1Z0hpZ2hsaWdodCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkcm9wWm9uZVJpbmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYmFybmFieVNoYWRvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5FbGxpcHNlO1xuICBwcml2YXRlIGJhcm5hYnkhOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBwcml2YXRlIGJhcm5hYnlCdWJibGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGJhcm5hYnlCdWJibGVCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBiYXJuYWJ5QnViYmxlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHByb3BTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBwcml2YXRlIGRpc3RyYWN0aW9uU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSByZWRpcmVjdEN1ZUNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG5cbiAgLy8gQmFsYW5jZSBTY2FsZSBGdWxjcnVtIGRpc3BsYXlcbiAgcHJpdmF0ZSBmdWxjcnVtQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBmdWxjcnVtR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnVsY3J1bUxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZnVsY3J1bU1ldGVyVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGN1cnJlbnRCZWFtQW5nbGUgPSAwLjE0O1xuICBwcml2YXRlIGJlYW1Bbmd1bGFyVmVsID0gMDtcblxuICAvLyBTY2hlZHVsZSBNZXRlciBkaXNwbGF5IChTdGFnZSAzQSlcbiAgcHJpdmF0ZSBzY2hlZHVsZU1ldGVyQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBzY2hlZHVsZU1ldGVyR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc2NoZWR1bGVGaXhlZFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBzY2hlZHVsZVZhclRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBJbnRlcmFjdGl2ZSBkcmFnZ2FibGUgc3RhdGlvbnNcbiAgcHJpdmF0ZSBzdGF0aW9uczogRHJhZ2dhYmxlU3RhdGlvbltdID0gW107XG4gIHByaXZhdGUgcGFpcmluZ1JpbmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3BhcmtsZXMhOiBQaGFzZXIuR2FtZU9iamVjdHMuUGFydGljbGVzLlBhcnRpY2xlRW1pdHRlcjtcblxuICAvLyBMYXlvdXQgY29vcmRpbmF0ZXNcbiAgcHJpdmF0ZSBjZW50ZXJYID0gNjQwO1xuICBwcml2YXRlIGNlbnRlclkgPSAzNjA7XG4gIHByaXZhdGUgbWF0Q2VudGVyWCA9IDY0MDtcbiAgcHJpdmF0ZSBtYXRDZW50ZXJZID0gMzg1O1xuICBwcml2YXRlIGlzUG9ydHJhaXQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhbmltVGltZSA9IDA7XG4gIHByaXZhdGUgY2VsZWJyYXRlVGltZXIgPSAwO1xuXG4gIC8vIEJvdW5kIGhhbmRsZXJzIGZvciBjbGVhbnVwXG4gIHByaXZhdGUgb25SZXNpemVCb3VuZCE6IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihhdWRpbzogTGFiQXVkaW8sIHVpOiBPdmVybGF5VUkpIHtcbiAgICBzdXBlcih7IGtleTogJ0xhYlNjZW5lJyB9KTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy51aSA9IHVpO1xuICB9XG5cbiAgaW5pdCgpOiB2b2lkIHtcblxuICAgIC8vIFJlc2V0IHBlci1ydW4gZmxhZ3Mgc2FmZWx5IGZvciBzaW5nbGV0b24gc2NlbmUgcmVzdGFydHNcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5zdGFnZSA9ICdjbGFzc2ljYWwnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuaGFiaXRTdHJlbmd0aCA9IDIwO1xuICAgIHRoaXMuZGlzdHJhY3Rpb25XZWlnaHQgPSAzODtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5jbGFzc2ljYWxQYWlyaW5ncyA9IDA7XG4gICAgdGhpcy5vcGVyYW50SW5kZXggPSAwO1xuICAgIHRoaXMuc2NoZWR1bGVQaGFzZSA9ICdleHBlcmltZW50JztcbiAgICB0aGlzLmJlbGxXaW5kb3dUaW1lciA9IDA7XG4gICAgdGhpcy5pc0Rpc3RyYWN0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmRpc3RyYWN0aW9uU2hvd25JblN0YWdlMSA9IGZhbHNlO1xuICAgIHRoaXMuZGlzdHJhY3Rpb25Db29sZG93biA9IDA7XG5cbiAgICB0aGlzLnNjaGVkdWxlVHlwZSA9ICdmaXhlZCc7XG4gICAgdGhpcy5maXhlZFRyaWFscyA9IDA7XG4gICAgdGhpcy52YXJpYWJsZVRyaWFscyA9IDA7XG4gICAgdGhpcy5maXhlZFN0aWNraW5lc3MgPSAyODtcbiAgICB0aGlzLnZhcmlhYmxlU3RpY2tpbmVzcyA9IDI4O1xuICAgIHRoaXMuZml4ZWRQaXBzID0gW107XG4gICAgdGhpcy52YXJpYWJsZVBpcHMgPSBbXTtcbiAgICB0aGlzLnRlc3RpbmdQYXVzZSA9IGZhbHNlO1xuICAgIHRoaXMucGF1c2VTdGVwID0gMDtcbiAgICB0aGlzLnBhdXNlQ29tcGxldGVkID0gZmFsc2U7XG4gICAgdGhpcy5jbGFzc3Jvb21JbmRleCA9IDA7XG4gICAgdGhpcy5jZWxlYnJhdGVUaW1lciA9IDA7XG5cbiAgICB0aGlzLnVubG9ja2VkQ29uY2VwdHMuY2xlYXIoKTtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5jbGVhcigpO1xuICAgIHRoaXMuc3RhdGlvbnMgPSBbXTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdsYWJfZmxvb3InLCAnYXNzZXRzL2JhY2tncm91bmRzL2xhYl9mbG9vci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ2Jhcm5hYnknLCAnYXNzZXRzL3Nwcml0ZXMvYmFybmFieV9zaGVldF80eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMlxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnbGFiX3Rvb2xzJywgJ2Fzc2V0cy9zcHJpdGVzL2xhYl90b29sc19zaGVldF80eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMlxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnY2xhc3Nyb29tX3Byb3BzJywgJ2Fzc2V0cy9zcHJpdGVzL2NsYXNzcm9vbV9wcm9wc19zaGVldF80eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMlxuICAgIH0pO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuY3JlYXRlU3BhcmtsZVRleHR1cmUoKTtcblxuICAgIC8vIEJhY2tncm91bmQgbGFiIGZsb29yXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2xhYl9mbG9vcicpLnNldE9yaWdpbigwLjUpO1xuXG4gICAgLy8gU3VidGxlIHNvZnQgZHJvcC16b25lIGhpZ2hsaWdodCBvbiB0aGUgdHJhaW5pbmcgbWF0XG4gICAgdGhpcy5ydWdIaWdobGlnaHQgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuZHJvcFpvbmVSaW5nID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnBhaXJpbmdSaW5nID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIC8vIEJhcm5hYnkgc2hhZG93ICsgc3ByaXRlXG4gICAgdGhpcy5iYXJuYWJ5U2hhZG93ID0gdGhpcy5hZGQuZWxsaXBzZSgwLCAwLCAxMjAsIDM2LCAweDVjNDYzMiwgMC4xOCk7XG4gICAgdGhpcy5iYXJuYWJ5ID0gdGhpcy5hZGQuc3ByaXRlKDAsIDAsICdiYXJuYWJ5JywgMCkuc2V0T3JpZ2luKDAuNSwgMC43OCk7XG5cbiAgICAvLyBTaWRlIHByb3AgKHZhY3V1bSwgYm9va3MsIGN1c2hpb24sIGV0Yy4pXG4gICAgdGhpcy5wcm9wU3ByaXRlID0gdGhpcy5hZGQuc3ByaXRlKDAsIDAsICdjbGFzc3Jvb21fcHJvcHMnLCAxKS5zZXRPcmlnaW4oMC41KS5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIERpc3RyYWN0aW9uIGJ1dHRlcmZseVxuICAgIHRoaXMuZGlzdHJhY3Rpb25TcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLnNwcml0ZSgwLCAwLCAnY2xhc3Nyb29tX3Byb3BzJywgMClcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpXG4gICAgICAuc2V0RGVwdGgoMTQpO1xuXG4gICAgLy8gR2VudGxlIHJlZGlyZWN0aW9uIGN1ZSBvdmVyIEJhcm5hYnkgd2hlbiBkaXN0cmFjdGVkXG4gICAgdGhpcy5yZWRpcmVjdEN1ZUNvbnRhaW5lciA9IHRoaXMuY3JlYXRlUmVkaXJlY3RDdWUoKTtcbiAgICB0aGlzLnJlZGlyZWN0Q3VlQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpLnNldERlcHRoKDE4KTtcblxuICAgIC8vIEJhcm5hYnkgc3BlZWNoL3Rob3VnaHQgYnViYmxlXG4gICAgdGhpcy5iYXJuYWJ5QnViYmxlID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDE2KTtcbiAgICB0aGlzLmJhcm5hYnlCdWJibGVCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5iYXJuYWJ5QnViYmxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnV29vZiEgUmVhZHkgdG8gbGVhcm4hJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcjogJyM0NzMyMjUnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcidcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5iYXJuYWJ5QnViYmxlLmFkZChbdGhpcy5iYXJuYWJ5QnViYmxlQmcsIHRoaXMuYmFybmFieUJ1YmJsZVRleHRdKTtcblxuICAgIC8vIEJhbGFuY2UgU2NhbGUgRnVsY3J1bSBBcHBhcmF0dXNcbiAgICB0aGlzLmNyZWF0ZUZ1bGNydW1XaWRnZXQoKTtcblxuICAgIC8vIFNjaGVkdWxlIE1ldGVyIEFwcGFyYXR1cyAoU3RhZ2UgM0EpXG4gICAgdGhpcy5jcmVhdGVTY2hlZHVsZU1ldGVyV2lkZ2V0KCk7XG5cbiAgICAvLyBTcGFya2xpbmcgcHJhaXNlIHBhcnRpY2xlc1xuICAgIHRoaXMuc3BhcmtsZXMgPSB0aGlzLmFkZFxuICAgICAgLnBhcnRpY2xlcygwLCAwLCAnc3BhcmtsZV9zdGFyJywge1xuICAgICAgICBzcGVlZDogeyBtaW46IDY1LCBtYXg6IDE5MCB9LFxuICAgICAgICBhbmdsZTogeyBtaW46IDAsIG1heDogMzYwIH0sXG4gICAgICAgIHNjYWxlOiB7IHN0YXJ0OiAwLjksIGVuZDogMCB9LFxuICAgICAgICBhbHBoYTogeyBzdGFydDogMSwgZW5kOiAwIH0sXG4gICAgICAgIGxpZmVzcGFuOiB7IG1pbjogNDUwLCBtYXg6IDg1MCB9LFxuICAgICAgICB0aW50OiBbMHhmNWM0NTEsIDB4OGNjNWEyLCAweDhhYzRlOCwgMHhmMjhjN2QsIDB4ZmZmZmZmXSxcbiAgICAgICAgZW1pdHRpbmc6IGZhbHNlXG4gICAgICB9KVxuICAgICAgLnNldERlcHRoKDI1KTtcblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgfSk7XG5cbiAgICAvLyBHbG9iYWwgZHJhZyBoYW5kbGVyc1xuICAgIHRoaXMuaW5wdXQub24oJ2RyYWcnLCAoX3BvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyLCBvYmo6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIsIGRyYWdYOiBudW1iZXIsIGRyYWdZOiBudW1iZXIpID0+IHtcbiAgICAgIG9iai54ID0gZHJhZ1g7XG4gICAgICBvYmoueSA9IGRyYWdZO1xuICAgICAgdGhpcy51cGRhdGVEcm9wWm9uZUZlZWRiYWNrKGRyYWdYLCBkcmFnWSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdkcmFnZW5kJywgKF9wb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgb2JqOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyKSA9PiB7XG4gICAgICBjb25zdCBzdGF0aW9uID0gdGhpcy5zdGF0aW9ucy5maW5kKChzKSA9PiBzLmNvbnRhaW5lciA9PT0gb2JqKTtcbiAgICAgIGlmICghc3RhdGlvbikgcmV0dXJuO1xuICAgICAgdGhpcy5kcm9wWm9uZVJpbmcuY2xlYXIoKTtcblxuICAgICAgY29uc3QgZGlzdFRvTWF0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihvYmoueCwgb2JqLnksIHRoaXMubWF0Q2VudGVyWCwgdGhpcy5tYXRDZW50ZXJZKTtcbiAgICAgIGNvbnN0IGRyb3BSYWRpdXMgPSB0aGlzLmlzUG9ydHJhaXQgPyAxMzAgOiAxNjU7XG5cbiAgICAgIC8vIFJldHVybiBzdGF0aW9uIHNtb290aGx5IHRvIGl0cyBob21lIHNsb3RcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IG9iaixcbiAgICAgICAgeDogc3RhdGlvbi5ob21lWCxcbiAgICAgICAgeTogc3RhdGlvbi5ob21lWSxcbiAgICAgICAgZHVyYXRpb246IDIxMCxcbiAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCdcbiAgICAgIH0pO1xuXG4gICAgICBpZiAoZGlzdFRvTWF0IDw9IGRyb3BSYWRpdXMpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVTdGF0aW9uQWN0aXZhdGVkKHN0YXRpb24uaWQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gVGVsbCBVSSBvdmVybGF5IHdlIGFyZSByZWFkeSB0byBzdGFydFxuICAgIHRoaXMudWk/LnNldFNjZW5lUmVhZHkodHJ1ZSk7XG4gICAgdGhpcy51cGRhdGVCdWJibGUoJ0hpISBJXHUyMDE5bSBCYXJuYWJ5ISBcdUQ4M0RcdURDM0UnKTtcbiAgICB0aGlzLnB1c2hIdWRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVTcGFya2xlVGV4dHVyZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50ZXh0dXJlcy5leGlzdHMoJ3NwYXJrbGVfc3RhcicpKSByZXR1cm47XG4gICAgY29uc3Qgc2l6ZSA9IDMyO1xuICAgIGNvbnN0IHRleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCdzcGFya2xlX3N0YXInLCBzaXplLCBzaXplKTtcbiAgICBpZiAoIXRleCkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRleC5nZXRDb250ZXh0KCk7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCBzaXplLCBzaXplKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBjeCA9IHNpemUgLyAyO1xuICAgIGNvbnN0IGN5ID0gc2l6ZSAvIDI7XG4gICAgY29uc3Qgb3V0ZXIgPSAxNDtcbiAgICBjb25zdCBpbm5lciA9IDU7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4OyBpKyspIHtcbiAgICAgIGNvbnN0IHIgPSBpICUgMiA9PT0gMCA/IG91dGVyIDogaW5uZXI7XG4gICAgICBjb25zdCBhID0gKGkgKiBNYXRoLlBJKSAvIDQ7XG4gICAgICBjb25zdCBweCA9IGN4ICsgTWF0aC5jb3MoYSkgKiByO1xuICAgICAgY29uc3QgcHkgPSBjeSArIE1hdGguc2luKGEpICogcjtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICB9XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgdGV4LnJlZnJlc2goKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlUmVkaXJlY3RDdWUoKTogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lciB7XG4gICAgY29uc3QgYyA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgYmcuZmlsbFN0eWxlKDB4ZmZmNGVjLCAwLjk2KTtcbiAgICBiZy5saW5lU3R5bGUoMywgMHhmMjhjN2QsIDEpO1xuICAgIGJnLmZpbGxSb3VuZGVkUmVjdCgtOTYsIC0yNCwgMTkyLCA0OCwgMjQpO1xuICAgIGJnLnN0cm9rZVJvdW5kZWRSZWN0KC05NiwgLTI0LCAxOTIsIDQ4LCAyNCk7XG5cbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1x1MjcyOCBHdWlkZSBGb2N1cyBCYWNrJywge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxN3B4JyxcbiAgICAgICAgY29sb3I6ICcjQzk1QjRDJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGMuYWRkKFtiZywgdHh0XSk7XG4gICAgYy5zZXRJbnRlcmFjdGl2ZShuZXcgUGhhc2VyLkdlb20uUmVjdGFuZ2xlKC05NiwgLTI0LCAxOTIsIDQ4KSwgUGhhc2VyLkdlb20uUmVjdGFuZ2xlLkNvbnRhaW5zKTtcbiAgICBjLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0Rpc3RyYWN0ZWQpIHJldHVybjtcbiAgICAgIHRoaXMucmVzb2x2ZUdlbnRsZVJlZGlyZWN0aW9uKCk7XG4gICAgfSk7XG4gICAgcmV0dXJuIGM7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUZ1bGNydW1XaWRnZXQoKTogdm9pZCB7XG4gICAgdGhpcy5mdWxjcnVtQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDEyKTtcbiAgICB0aGlzLmZ1bGNydW1HcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5mdWxjcnVtTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTY4LCAnQmFsYW5jZSBTY2FsZSBGdWxjcnVtJywge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgY29sb3I6ICcjNkI0QTM1J1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICBjb25zdCBsZWZ0UGFuTGJsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KC03NiwgMzgsICdIYWJpdCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjNEE4QjY0JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCdcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgY29uc3QgcmlnaHRQYW5MYmwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoNzYsIDM4LCAnRGlzdHJhY3Rpb24nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI0M5NUI0QycsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMuZnVsY3J1bU1ldGVyVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCA2MiwgJ0hhYml0IFN0cmVuZ3RoOiAyMCUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnIzRBOEI2NCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy5mdWxjcnVtQ29udGFpbmVyLmFkZChbXG4gICAgICB0aGlzLmZ1bGNydW1HcmFwaGljcyxcbiAgICAgIHRoaXMuZnVsY3J1bUxhYmVsLFxuICAgICAgbGVmdFBhbkxibCxcbiAgICAgIHJpZ2h0UGFuTGJsLFxuICAgICAgdGhpcy5mdWxjcnVtTWV0ZXJUZXh0XG4gICAgXSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVNjaGVkdWxlTWV0ZXJXaWRnZXQoKTogdm9pZCB7XG4gICAgdGhpcy5zY2hlZHVsZU1ldGVyQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDEyKS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnNjaGVkdWxlTWV0ZXJHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5zY2hlZHVsZUZpeGVkVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgtMTMyLCAtNDYsICdGaXhlZCBSYXRpbzogMjglJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyMzQTdDQTUnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcbiAgICB0aGlzLnNjaGVkdWxlVmFyVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgtMTMyLCAxNiwgJ1ZhcmlhYmxlIFJhdGlvOiAyOCUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnIzRBOEI2NCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuICAgIHRoaXMuc2NoZWR1bGVNZXRlckNvbnRhaW5lci5hZGQoW1xuICAgICAgdGhpcy5zY2hlZHVsZU1ldGVyR3JhcGhpY3MsXG4gICAgICB0aGlzLnNjaGVkdWxlRml4ZWRUZXh0LFxuICAgICAgdGhpcy5zY2hlZHVsZVZhclRleHRcbiAgICBdKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld0dhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhZ2UgPSAnY2xhc3NpY2FsJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmhhYml0U3RyZW5ndGggPSAxODtcbiAgICB0aGlzLmRpc3RyYWN0aW9uV2VpZ2h0ID0gNDI7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMuY2xhc3NpY2FsUGFpcmluZ3MgPSAwO1xuICAgIHRoaXMub3BlcmFudEluZGV4ID0gMDtcbiAgICB0aGlzLnNjaGVkdWxlUGhhc2UgPSAnZXhwZXJpbWVudCc7XG4gICAgdGhpcy5iZWxsV2luZG93VGltZXIgPSAwO1xuICAgIHRoaXMuaXNEaXN0cmFjdGVkID0gZmFsc2U7XG4gICAgdGhpcy5kaXN0cmFjdGlvblNob3duSW5TdGFnZTEgPSBmYWxzZTtcblxuICAgIHRoaXMuc2NoZWR1bGVUeXBlID0gJ2ZpeGVkJztcbiAgICB0aGlzLmZpeGVkVHJpYWxzID0gMDtcbiAgICB0aGlzLnZhcmlhYmxlVHJpYWxzID0gMDtcbiAgICB0aGlzLmZpeGVkU3RpY2tpbmVzcyA9IDI4O1xuICAgIHRoaXMudmFyaWFibGVTdGlja2luZXNzID0gMjg7XG4gICAgdGhpcy5maXhlZFBpcHMgPSBbXTtcbiAgICB0aGlzLnZhcmlhYmxlUGlwcyA9IFtdO1xuICAgIHRoaXMudGVzdGluZ1BhdXNlID0gZmFsc2U7XG4gICAgdGhpcy5wYXVzZVN0ZXAgPSAwO1xuICAgIHRoaXMucGF1c2VDb21wbGV0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNsYXNzcm9vbUluZGV4ID0gMDtcblxuICAgIHRoaXMudW5sb2NrZWRDb25jZXB0cy5jbGVhcigpO1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmNsZWFyKCk7XG5cbiAgICB0aGlzLnNldHVwU3RhZ2UxQ2xhc3NpY2FsKCk7XG4gICAgdGhpcy5wdXNoSHVkU25hcHNob3QoKTtcbiAgfVxuXG4gIHB1YmxpYyBza2lwVG9TdGFnZSh0YXJnZXQ6IExhYlN0YWdlKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSB0YXJnZXQgPT09ICdjb21wbGV0ZScgPyAnZ2FtZW92ZXInIDogJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhZ2UgPSB0YXJnZXQ7XG4gICAgaWYgKHRhcmdldCA9PT0gJ2NsYXNzaWNhbCcpIHtcbiAgICAgIHRoaXMuc2V0dXBTdGFnZTFDbGFzc2ljYWwoKTtcbiAgICB9IGVsc2UgaWYgKHRhcmdldCA9PT0gJ29wZXJhbnQnKSB7XG4gICAgICB0aGlzLnVubG9ja2VkQ29uY2VwdHMuYWRkKCdjbGFzc2ljYWwnKTtcbiAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZCgnY2xhc3NpY2FsJyk7XG4gICAgICB0aGlzLnNldHVwU3RhZ2UyT3BlcmFudChmYWxzZSk7XG4gICAgfSBlbHNlIGlmICh0YXJnZXQgPT09ICdzY2hlZHVsZXMnKSB7XG4gICAgICB0aGlzLnVubG9ja2VkQ29uY2VwdHMuYWRkKCdjbGFzc2ljYWwnKTtcbiAgICAgIHRoaXMudW5sb2NrZWRDb25jZXB0cy5hZGQoJ29wZXJhbnQnKTtcbiAgICAgIHRoaXMudW5sb2NrZWRDb25jZXB0cy5hZGQoJ3Bvc2l0aXZlX3JlaW5mJyk7XG4gICAgICB0aGlzLnVubG9ja2VkQ29uY2VwdHMuYWRkKCduZWdhdGl2ZV9yZWluZicpO1xuICAgICAgdGhpcy51bmxvY2tlZENvbmNlcHRzLmFkZCgnZXh0aW5jdGlvbicpO1xuICAgICAgdGhpcy5zZXR1cFN0YWdlM1NjaGVkdWxlcyhmYWxzZSk7XG4gICAgfSBlbHNlIGlmICh0YXJnZXQgPT09ICdjb21wbGV0ZScpIHtcbiAgICAgIHRoaXMuZmluaXNoTGFiKCk7XG4gICAgfVxuICAgIHRoaXMucHVzaEh1ZFNuYXBzaG90KCk7XG4gIH1cblxuICAvLyAtLS0gU1RBR0UgMTogSW50ZXJhY3RpdmUgVHV0b3JpYWwgKyBDbGFzc2ljYWwgQ29uZGl0aW9uaW5nIC0tLVxuICBwcml2YXRlIHNldHVwU3RhZ2UxQ2xhc3NpY2FsKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJTdGF0aW9ucygpO1xuICAgIHRoaXMucHJvcFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmRpc3RyYWN0aW9uU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMucmVkaXJlY3RDdWVDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5zY2hlZHVsZU1ldGVyQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMudWkucmVuZGVyU3RhZ2UzUGFuZWwobnVsbCk7XG4gICAgdGhpcy5iYXJuYWJ5LnNldEZyYW1lKDApO1xuICAgIHRoaXMudXBkYXRlQnViYmxlKCdUcnkgcmluZ2luZyB0aGUgQmVsbCEnKTtcblxuICAgIHRoaXMuY3JlYXRlU3RhdGlvbignYmVsbCcsIDAsICdTaWx2ZXIgQmVsbCcsICdOZXV0cmFsIEN1ZScsIDB4ZmZmN2UxLCAweGU4Yjk1NCk7XG4gICAgdGhpcy5jcmVhdGVTdGF0aW9uKCd0cmVhdCcsIDEsICdUcmVhdCBCb3dsJywgJ05hdHVyYWwgUmV3YXJkJywgMHhlZWY5ZjEsIDB4OGNjNWEyKTtcbiAgICB0aGlzLmxheW91dFN0YXRpb25zKCk7XG4gICAgdGhpcy5wdXNoSHVkU25hcHNob3QoKTtcbiAgfVxuXG4gIC8vIC0tLSBTVEFHRSAyOiBPcGVyYW50IENvbmRpdGlvbmluZyAtLS1cbiAgcHJpdmF0ZSBzZXR1cFN0YWdlMk9wZXJhbnQoc2hvd0ludHJvTW9kYWwgPSB0cnVlKTogdm9pZCB7XG4gICAgdGhpcy5zdGFnZSA9ICdvcGVyYW50JztcbiAgICB0aGlzLm9wZXJhbnRJbmRleCA9IDA7XG4gICAgdGhpcy5iZWxsV2luZG93VGltZXIgPSAwO1xuICAgIHRoaXMuaXNEaXN0cmFjdGVkID0gZmFsc2U7XG4gICAgdGhpcy5kaXN0cmFjdGlvblNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnJlZGlyZWN0Q3VlQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuc2NoZWR1bGVNZXRlckNvbnRhaW5lci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnVpLnJlbmRlclN0YWdlM1BhbmVsKG51bGwpO1xuICAgIHRoaXMuY2xlYXJTdGF0aW9ucygpO1xuXG4gICAgdGhpcy5jcmVhdGVTdGF0aW9uKCdwb3NpdGl2ZScsIDEsICcrIFBvc2l0aXZlIFJlaW5mLicsICdBZGQgUmV3YXJkJywgMHhlZWY5ZjEsIDB4OGNjNWEyKTtcbiAgICB0aGlzLmNyZWF0ZVN0YXRpb24oJ25lZ2F0aXZlJywgMiwgJ1x1MjIxMiBOZWdhdGl2ZSBSZWluZi4nLCAnUmVtb3ZlIEFubm95YW5jZScsIDB4ZWRmNmZjLCAweDhhYzRlOCk7XG4gICAgdGhpcy5jcmVhdGVTdGF0aW9uKCdleHRpbmN0aW9uJywgMywgJ1x1MjVDQiBFeHRpbmN0aW9uJywgJ1dpdGhob2xkIFJld2FyZCcsIDB4ZmZmM2VjLCAweGYyOGM3ZCk7XG4gICAgdGhpcy5sYXlvdXRTdGF0aW9ucygpO1xuXG4gICAgdGhpcy5sb2FkT3BlcmFudFNjZW5hcmlvKDApO1xuICAgIHRoaXMudW5sb2NrZWRDb25jZXB0cy5hZGQoJ29wZXJhbnQnKTtcbiAgICBpZiAoc2hvd0ludHJvTW9kYWwgJiYgIXRoaXMuc2VlbkNvbmNlcHRzLmhhcygnb3BlcmFudCcpKSB7XG4gICAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoJ29wZXJhbnQnKTtcbiAgICAgIHRoaXMudWkuc2hvd0NvbmNlcHQoJ29wZXJhbnQnKTtcbiAgICB9XG4gICAgdGhpcy5wdXNoSHVkU25hcHNob3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZE9wZXJhbnRTY2VuYXJpbyhpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2NlbmFyaW8gPSBPUEVSQU5UX1NDRU5BUklPU1tpbmRleF07XG4gICAgaWYgKCFzY2VuYXJpbykge1xuICAgICAgdGhpcy5zZXR1cFN0YWdlM1NjaGVkdWxlcyh0cnVlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5vcGVyYW50SW5kZXggPSBpbmRleDtcbiAgICB0aGlzLmJhcm5hYnkuc2V0RnJhbWUoc2NlbmFyaW8uYmFybmFieUZyYW1lKTtcbiAgICB0aGlzLnVwZGF0ZUJ1YmJsZShzY2VuYXJpby5zdWJqZWN0TGFiZWwpO1xuXG4gICAgaWYgKHNjZW5hcmlvLnByb3BGcmFtZSA+PSAwKSB7XG4gICAgICB0aGlzLnByb3BTcHJpdGUuc2V0RnJhbWUoc2NlbmFyaW8ucHJvcEZyYW1lKS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnByb3BTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfVxuICAgIHRoaXMucHVzaEh1ZFNuYXBzaG90KCk7XG4gIH1cblxuICAvLyAtLS0gU1RBR0UgMzogUmVpbmZvcmNlbWVudCBTY2hlZHVsZXMgKyBDbGFzc3Jvb20gSGFiaXQtTG9vcCBCb2FyZCAtLS1cbiAgcHJpdmF0ZSBzZXR1cFN0YWdlM1NjaGVkdWxlcyhzaG93SW50cm9Nb2RhbCA9IHRydWUpOiB2b2lkIHtcbiAgICB0aGlzLnN0YWdlID0gJ3NjaGVkdWxlcyc7XG4gICAgdGhpcy5zY2hlZHVsZVBoYXNlID0gJ2V4cGVyaW1lbnQnO1xuICAgIHRoaXMuY2xlYXJTdGF0aW9ucygpO1xuICAgIHRoaXMuaXNEaXN0cmFjdGVkID0gZmFsc2U7XG4gICAgdGhpcy5kaXN0cmFjdGlvblNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnJlZGlyZWN0Q3VlQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMucHJvcFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmJhcm5hYnkuc2V0RnJhbWUoMCk7XG4gICAgdGhpcy5zY2hlZHVsZU1ldGVyQ29udGFpbmVyLnNldFZpc2libGUodHJ1ZSk7XG4gICAgdGhpcy51cGRhdGVCdWJibGUoJ1Rlc3QgRml4ZWQgdnMuIFZhcmlhYmxlIScpO1xuXG4gICAgdGhpcy51bmxvY2tlZENvbmNlcHRzLmFkZCgnc2NoZWR1bGVzJyk7XG4gICAgaWYgKHNob3dJbnRyb01vZGFsICYmICF0aGlzLnNlZW5Db25jZXB0cy5oYXMoJ3NjaGVkdWxlcycpKSB7XG4gICAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoJ3NjaGVkdWxlcycpO1xuICAgICAgdGhpcy51aS5zaG93Q29uY2VwdCgnc2NoZWR1bGVzJyk7XG4gICAgfVxuXG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5zeW5jU3RhZ2UzVUkoKTtcbiAgICB0aGlzLnB1c2hIdWRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHVibGljIGhhbmRsZVNjaGVkdWxlU2VsZWN0KHR5cGU6IFNjaGVkdWxlVHlwZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YWdlICE9PSAnc2NoZWR1bGVzJyB8fCB0aGlzLnNjaGVkdWxlUGhhc2UgIT09ICdleHBlcmltZW50JyB8fCB0aGlzLnRlc3RpbmdQYXVzZSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICB0aGlzLnNjaGVkdWxlVHlwZSA9IHR5cGU7XG4gICAgdGhpcy51cGRhdGVCdWJibGUoXG4gICAgICB0eXBlID09PSAnZml4ZWQnID8gJ0ZpeGVkOiBUcmVhdCBldmVyeSAzcmQgdHJ5IScgOiAnVmFyaWFibGU6IFN1cnByaXNlIHRyZWF0ISdcbiAgICApO1xuICAgIHRoaXMuc3luY1N0YWdlM1VJKCk7XG4gICAgdGhpcy5wdXNoSHVkU25hcHNob3QoKTtcbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVTY2hlZHVsZVRyaWFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YWdlICE9PSAnc2NoZWR1bGVzJyB8fCB0aGlzLnNjaGVkdWxlUGhhc2UgIT09ICdleHBlcmltZW50JykgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMudGVzdGluZ1BhdXNlKSB7XG4gICAgICB0aGlzLnBhdXNlU3RlcCArPSAxO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdyZWRpcmVjdCcpO1xuICAgICAgLy8gRml4ZWQgcmF0aW8gZHJvcHMgc2hhcnBseSBkdXJpbmcgZXh0aW5jdGlvbiBwYXVzZTsgdmFyaWFibGUgc3RheXMgc3RpY2t5IVxuICAgICAgdGhpcy5maXhlZFN0aWNraW5lc3MgPSBNYXRoLm1heCgxMiwgdGhpcy5maXhlZFN0aWNraW5lc3MgLSAyNCk7XG4gICAgICB0aGlzLnZhcmlhYmxlU3RpY2tpbmVzcyA9IE1hdGgubWF4KDY4LCB0aGlzLnZhcmlhYmxlU3RpY2tpbmVzcyAtIDUpO1xuICAgICAgdGhpcy5maXhlZFBpcHMucHVzaChmYWxzZSk7XG4gICAgICB0aGlzLnZhcmlhYmxlUGlwcy5wdXNoKGZhbHNlKTtcbiAgICAgIGlmICh0aGlzLmZpeGVkUGlwcy5sZW5ndGggPiA5KSB0aGlzLmZpeGVkUGlwcy5zaGlmdCgpO1xuICAgICAgaWYgKHRoaXMudmFyaWFibGVQaXBzLmxlbmd0aCA+IDkpIHRoaXMudmFyaWFibGVQaXBzLnNoaWZ0KCk7XG5cbiAgICAgIHRoaXMuaGFiaXRTdHJlbmd0aCA9IHRoaXMudmFyaWFibGVTdGlja2luZXNzO1xuICAgICAgdGhpcy5kaXN0cmFjdGlvbldlaWdodCA9IE1hdGgubWF4KDE4LCAxMDAgLSB0aGlzLnZhcmlhYmxlU3RpY2tpbmVzcyk7XG4gICAgICB0aGlzLmJhcm5hYnkuc2V0RnJhbWUoMSk7XG4gICAgICB0aGlzLnVwZGF0ZUJ1YmJsZShgTm8gdHJlYXQhIFZhcmlhYmxlIHN0YXlzICR7TWF0aC5yb3VuZCh0aGlzLnZhcmlhYmxlU3RpY2tpbmVzcyl9JSBzdGlja3khYCk7XG5cbiAgICAgIGlmICh0aGlzLnBhdXNlU3RlcCA+PSAzKSB7XG4gICAgICAgIHRoaXMudGVzdGluZ1BhdXNlID0gZmFsc2U7XG4gICAgICAgIHRoaXMucGF1c2VDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdzdGFnZV9jbGVhcicpO1xuICAgICAgICB0aGlzLnRyaWdnZXJQcmFpc2VCdXJzdCh0aGlzLm1hdENlbnRlclgsIHRoaXMubWF0Q2VudGVyWSAtIDI1KTtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgICAgJ0FoYSEgRml4ZWQgUmF0aW8gZmFkZWQgZmFzdCwgd2hpbGUgVmFyaWFibGUgUmF0aW8gc3RheWVkIHVsdHJhLXN0aWNreSEgUmVhZHkgZm9yIENsYXNzcm9vbSBMb29wcyEnLFxuICAgICAgICAgICdwcmFpc2UnLFxuICAgICAgICAgIDQyMDBcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3luY1N0YWdlM1VJKCk7XG4gICAgICB0aGlzLnB1c2hIdWRTbmFwc2hvdCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjaGVkdWxlVHlwZSA9PT0gJ2ZpeGVkJykge1xuICAgICAgaWYgKHRoaXMuZml4ZWRUcmlhbHMgPj0gNikge1xuICAgICAgICB0aGlzLnVpLnNob3dUb2FzdCgnU3dpdGNoIHRvIFZhcmlhYmxlIFJhdGlvIChTdXJwcmlzZSEpIHRvIGNvbXBhcmUgYm90aCBzY2hlZHVsZXMhJywgJ3JlZGlyZWN0Jyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuZml4ZWRUcmlhbHMgKz0gMTtcbiAgICAgIGNvbnN0IHJld2FyZGVkID0gdGhpcy5maXhlZFRyaWFscyAlIDMgPT09IDA7XG4gICAgICB0aGlzLmZpeGVkUGlwcy5wdXNoKHJld2FyZGVkKTtcbiAgICAgIGlmICh0aGlzLmZpeGVkUGlwcy5sZW5ndGggPiA5KSB0aGlzLmZpeGVkUGlwcy5zaGlmdCgpO1xuXG4gICAgICBpZiAocmV3YXJkZWQpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd0cmVhdCcpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NwYXJrbGUnKTtcbiAgICAgICAgdGhpcy5maXhlZFN0aWNraW5lc3MgPSBNYXRoLm1pbig4MiwgdGhpcy5maXhlZFN0aWNraW5lc3MgKyAyNCk7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMjU7XG4gICAgICAgIHRoaXMuYmFybmFieS5zZXRGcmFtZSgzKTtcbiAgICAgICAgdGhpcy5jZWxlYnJhdGVUaW1lciA9IDEuMDtcbiAgICAgICAgdGhpcy50cmlnZ2VyUHJhaXNlQnVyc3QodGhpcy5tYXRDZW50ZXJYLCB0aGlzLm1hdENlbnRlclkgLSAyMCk7XG4gICAgICAgIHRoaXMudXBkYXRlQnViYmxlKCdZdW0hIFJld2FyZCBvbiB0cnkgIycgKyB0aGlzLmZpeGVkVHJpYWxzICsgJyEnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5maXhlZFN0aWNraW5lc3MgPSBNYXRoLm1pbig3MiwgdGhpcy5maXhlZFN0aWNraW5lc3MgKyA2KTtcbiAgICAgICAgdGhpcy5iYXJuYWJ5LnNldEZyYW1lKDApO1xuICAgICAgICB0aGlzLnVwZGF0ZUJ1YmJsZShgR29vZCBzaXQhICgke3RoaXMuZml4ZWRUcmlhbHMgJSAzfS8zIHRvd2FyZCB0cmVhdClgKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuaGFiaXRTdHJlbmd0aCA9IHRoaXMuZml4ZWRTdGlja2luZXNzO1xuICAgICAgdGhpcy5kaXN0cmFjdGlvbldlaWdodCA9IE1hdGgubWF4KDIwLCA5NSAtIHRoaXMuZml4ZWRTdGlja2luZXNzKTtcbiAgICB9IGVsc2Uge1xuICAgICAgaWYgKHRoaXMudmFyaWFibGVUcmlhbHMgPj0gNikge1xuICAgICAgICB0aGlzLnVpLnNob3dUb2FzdCgnTm93IHRhcCBcIlRlc3QgTm8tUmV3YXJkIFBhdXNlIVwiIHRvIHNlZSB3aGljaCBoYWJpdCBzdGF5cyBzdGlja3khJywgJ3JlZGlyZWN0Jyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMudmFyaWFibGVUcmlhbHMgKz0gMTtcbiAgICAgIGNvbnN0IHJld2FyZGVkID0gVkFSSUFCTEVfUkVXQVJEX1BBVFRFUk5bKHRoaXMudmFyaWFibGVUcmlhbHMgLSAxKSAlIFZBUklBQkxFX1JFV0FSRF9QQVRURVJOLmxlbmd0aF07XG4gICAgICB0aGlzLnZhcmlhYmxlUGlwcy5wdXNoKHJld2FyZGVkKTtcbiAgICAgIGlmICh0aGlzLnZhcmlhYmxlUGlwcy5sZW5ndGggPiA5KSB0aGlzLnZhcmlhYmxlUGlwcy5zaGlmdCgpO1xuXG4gICAgICBpZiAocmV3YXJkZWQpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd0cmVhdCcpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NwYXJrbGUnKTtcbiAgICAgICAgdGhpcy52YXJpYWJsZVN0aWNraW5lc3MgPSBNYXRoLm1pbig5NiwgdGhpcy52YXJpYWJsZVN0aWNraW5lc3MgKyAyMik7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMzA7XG4gICAgICAgIHRoaXMuYmFybmFieS5zZXRGcmFtZSgzKTtcbiAgICAgICAgdGhpcy5jZWxlYnJhdGVUaW1lciA9IDEuMDtcbiAgICAgICAgdGhpcy50cmlnZ2VyUHJhaXNlQnVyc3QodGhpcy5tYXRDZW50ZXJYLCB0aGlzLm1hdENlbnRlclkgLSAyMCk7XG4gICAgICAgIHRoaXMudXBkYXRlQnViYmxlKCdTdXJwcmlzZSB0cmVhdCEgRXh0cmEgZXhjaXRpbmchIFx1MjcyOCcpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLnZhcmlhYmxlU3RpY2tpbmVzcyA9IE1hdGgubWluKDkwLCB0aGlzLnZhcmlhYmxlU3RpY2tpbmVzcyArIDgpO1xuICAgICAgICB0aGlzLmJhcm5hYnkuc2V0RnJhbWUoMSk7XG4gICAgICAgIHRoaXMudXBkYXRlQnViYmxlKCdNYXliZSBuZXh0IHRyeSEgU3RheWluZyBlYWdlciEnKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuaGFiaXRTdHJlbmd0aCA9IHRoaXMudmFyaWFibGVTdGlja2luZXNzO1xuICAgICAgdGhpcy5kaXN0cmFjdGlvbldlaWdodCA9IE1hdGgubWF4KDEyLCA5NSAtIHRoaXMudmFyaWFibGVTdGlja2luZXNzKTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNTdGFnZTNVSSgpO1xuICAgIHRoaXMucHVzaEh1ZFNuYXBzaG90KCk7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlU2NoZWR1bGVQYXVzZVRlc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhZ2UgIT09ICdzY2hlZHVsZXMnIHx8IHRoaXMuc2NoZWR1bGVQaGFzZSAhPT0gJ2V4cGVyaW1lbnQnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5KCdiZWxsJyk7XG4gICAgdGhpcy50ZXN0aW5nUGF1c2UgPSB0cnVlO1xuICAgIHRoaXMucGF1c2VTdGVwID0gMDtcbiAgICB0aGlzLnVwZGF0ZUJ1YmJsZSgnVHJlYXRzIHBhdXNlZCEgV2F0Y2ggYm90aCBtZXRlcnMhJyk7XG4gICAgdGhpcy51aS5zaG93VG9hc3QoJ05vIHRyZWF0cyBmb3IgMyB0cmllc1x1MjAxNHRhcCBQcmFjdGljZSBTaXQgdG8gY29tcGFyZSBob3cgZmFzdCBlYWNoIGhhYml0IGZhZGVzIScsICdyZWRpcmVjdCcsIDM2MDApO1xuICAgIHRoaXMuc3luY1N0YWdlM1VJKCk7XG4gICAgdGhpcy5wdXNoSHVkU25hcHNob3QoKTtcbiAgfVxuXG4gIHB1YmxpYyBlbnRlckNsYXNzcm9vbUJvYXJkKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICB0aGlzLnNjaGVkdWxlUGhhc2UgPSAnY2xhc3Nyb29tJztcbiAgICB0aGlzLmNsYXNzcm9vbUluZGV4ID0gMDtcbiAgICB0aGlzLnNjaGVkdWxlTWV0ZXJDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5sb2FkQ2xhc3Nyb29tU2NlbmFyaW8oMCk7XG4gICAgdGhpcy5zeW5jU3RhZ2UzVUkoKTtcbiAgICB0aGlzLnB1c2hIdWRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkQ2xhc3Nyb29tU2NlbmFyaW8oaWR4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzYyA9IENMQVNTUk9PTV9MT09QU1tpZHhdO1xuICAgIGlmICghc2MpIHtcbiAgICAgIHRoaXMuZmluaXNoTGFiKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuY2xhc3Nyb29tSW5kZXggPSBpZHg7XG4gICAgdGhpcy5wcm9wU3ByaXRlLnNldEZyYW1lKHNjLnByb3BGcmFtZSkuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB0aGlzLmJhcm5hYnkuc2V0RnJhbWUoMSk7XG4gICAgdGhpcy51cGRhdGVCdWJibGUoc2Muc2V0dGluZyk7XG4gICAgdGhpcy5zeW5jU3RhZ2UzVUkoKTtcbiAgICB0aGlzLnB1c2hIdWRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHVibGljIGhhbmRsZUNsYXNzcm9vbUNob2ljZShvcHRpb25JZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3Qgc2MgPSBDTEFTU1JPT01fTE9PUFNbdGhpcy5jbGFzc3Jvb21JbmRleF07XG4gICAgaWYgKCFzYykgcmV0dXJuO1xuICAgIGNvbnN0IHBpY2tlZCA9IHNjLm9wdGlvbnMuZmluZCgobykgPT4gby5pZCA9PT0gb3B0aW9uSWQpO1xuICAgIGlmICghcGlja2VkKSByZXR1cm47XG5cbiAgICBpZiAocGlja2VkLmlzQ29ycmVjdCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzcGFya2xlJyk7XG4gICAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICAgIHRoaXMuaGFiaXRTdHJlbmd0aCA9IE1hdGgubWluKDEwMCwgdGhpcy5oYWJpdFN0cmVuZ3RoICsgMTIpO1xuICAgICAgdGhpcy5kaXN0cmFjdGlvbldlaWdodCA9IE1hdGgubWF4KDEwLCB0aGlzLmRpc3RyYWN0aW9uV2VpZ2h0IC0gOCk7XG4gICAgICB0aGlzLmJhcm5hYnkuc2V0RnJhbWUoMyk7XG4gICAgICB0aGlzLmNlbGVicmF0ZVRpbWVyID0gMS4yO1xuICAgICAgdGhpcy50cmlnZ2VyUHJhaXNlQnVyc3QodGhpcy5tYXRDZW50ZXJYLCB0aGlzLm1hdENlbnRlclkgLSAyNSk7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChwaWNrZWQuZmVlZGJhY2ssICdwcmFpc2UnLCAzNDAwKTtcblxuICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDExMDAsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc3RhZ2UgPT09ICdzY2hlZHVsZXMnICYmIHRoaXMuc2NoZWR1bGVQaGFzZSA9PT0gJ2NsYXNzcm9vbScpIHtcbiAgICAgICAgICB0aGlzLmxvYWRDbGFzc3Jvb21TY2VuYXJpbyh0aGlzLmNsYXNzcm9vbUluZGV4ICsgMSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3JlZGlyZWN0Jyk7XG4gICAgICB0aGlzLmRpc3RyYWN0aW9uV2VpZ2h0ID0gTWF0aC5taW4oNjAsIHRoaXMuZGlzdHJhY3Rpb25XZWlnaHQgKyA1KTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KHBpY2tlZC5mZWVkYmFjaywgJ3JlZGlyZWN0JywgMzgwMCk7XG4gICAgfVxuICAgIHRoaXMucHVzaEh1ZFNuYXBzaG90KCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaExhYigpOiB2b2lkIHtcbiAgICB0aGlzLnN0YWdlID0gJ2NvbXBsZXRlJztcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdzdGFnZV9jbGVhcicpO1xuICAgIHRoaXMuYmFybmFieS5zZXRGcmFtZSgzKTtcbiAgICB0aGlzLnRyaWdnZXJQcmFpc2VCdXJzdCh0aGlzLm1hdENlbnRlclgsIHRoaXMubWF0Q2VudGVyWSAtIDI1KTtcbiAgICB0aGlzLnVpLnJlbmRlclN0YWdlM1BhbmVsKG51bGwpO1xuICAgIHRoaXMudWkuc2hvd0NvbXBsZXRpb24odGhpcy5zY29yZSwgQXJyYXkuZnJvbSh0aGlzLnVubG9ja2VkQ29uY2VwdHMpKTtcbiAgICB0aGlzLnB1c2hIdWRTbmFwc2hvdCgpO1xuICB9XG5cbiAgLy8gLS0tIFNUQVRJT04gQ1JFQVRJT04gJiBJTlRFUkFDVElPTiAtLS1cbiAgcHJpdmF0ZSBjbGVhclN0YXRpb25zKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0YXRpb25zKSB7XG4gICAgICBzLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuc3RhdGlvbnMgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlU3RhdGlvbihcbiAgICBpZDogc3RyaW5nLFxuICAgIHRvb2xGcmFtZTogbnVtYmVyLFxuICAgIHRpdGxlOiBzdHJpbmcsXG4gICAgc3VidGl0bGU6IHN0cmluZyxcbiAgICBmaWxsQ29sb3I6IG51bWJlcixcbiAgICBib3JkZXJDb2xvcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGNhcmRXID0gdGhpcy5pc1BvcnRyYWl0ID8gMTE0IDogMTU4O1xuICAgIGNvbnN0IGNhcmRIID0gdGhpcy5pc1BvcnRyYWl0ID8gMTA0IDogMTE0O1xuXG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDE1KTtcbiAgICBjb25zdCBnbG93ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICBiZy5maWxsU3R5bGUoZmlsbENvbG9yLCAwLjk2KTtcbiAgICBiZy5saW5lU3R5bGUoMywgYm9yZGVyQ29sb3IsIDEpO1xuICAgIGJnLmZpbGxSb3VuZGVkUmVjdCgtY2FyZFcgLyAyLCAtY2FyZEggLyAyLCBjYXJkVywgY2FyZEgsIDE4KTtcbiAgICBiZy5zdHJva2VSb3VuZGVkUmVjdCgtY2FyZFcgLyAyLCAtY2FyZEggLyAyLCBjYXJkVywgY2FyZEgsIDE4KTtcblxuICAgIGNvbnN0IGljb24gPSB0aGlzLmFkZC5zcHJpdGUoMCwgLTI0LCAnbGFiX3Rvb2xzJywgdG9vbEZyYW1lKS5zZXRPcmlnaW4oMC41KTtcbiAgICBjb25zdCBpY29uU2NhbGUgPSB0aGlzLmlzUG9ydHJhaXQgPyAwLjE3NSA6IDAuMjE1O1xuICAgIGljb24uc2V0U2NhbGUoaWNvblNjYWxlKTtcblxuICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAyNCwgdGl0bGUsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmlzUG9ydHJhaXQgPyAnMTNweCcgOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnIzQ3MzIyNScsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IHN1YiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCA0Miwgc3VidGl0bGUsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IHRoaXMuaXNQb3J0cmFpdCA/ICcxMXB4JyA6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjNkY1MzQyJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29udGFpbmVyLmFkZChbZ2xvdywgYmcsIGljb24sIGxibCwgc3ViXSk7XG4gICAgY29udGFpbmVyLnNldFNpemUoY2FyZFcsIGNhcmRIKTtcbiAgICBjb250YWluZXIuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlLCBkcmFnZ2FibGU6IHRydWUgfSk7XG4gICAgdGhpcy5pbnB1dC5zZXREcmFnZ2FibGUoY29udGFpbmVyKTtcblxuICAgIC8vIEFsc28gYWxsb3cgcXVpY2sgdGFwL2NsaWNrIGZvciBlZmZvcnRsZXNzIG1vYmlsZSAmIGRlc2t0b3AgZXJnb25vbWljcyFcbiAgICBsZXQgcG9pbnRlckRvd25UaW1lID0gMDtcbiAgICBsZXQgc3RhcnRYID0gMDtcbiAgICBsZXQgc3RhcnRZID0gMDtcbiAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBwb2ludGVyRG93blRpbWUgPSB0aGlzLnRpbWUubm93O1xuICAgICAgc3RhcnRYID0gcG9pbnRlci54O1xuICAgICAgc3RhcnRZID0gcG9pbnRlci55O1xuICAgIH0pO1xuICAgIGNvbnRhaW5lci5vbigncG9pbnRlcnVwJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBjb25zdCBtb3ZlZCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4oc3RhcnRYLCBzdGFydFksIHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIGlmIChtb3ZlZCA8IDE0ICYmIHRoaXMudGltZS5ub3cgLSBwb2ludGVyRG93blRpbWUgPCAzNTApIHtcbiAgICAgICAgdGhpcy5oYW5kbGVTdGF0aW9uQWN0aXZhdGVkKGlkKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuc3RhdGlvbnMucHVzaCh7XG4gICAgICBpZCxcbiAgICAgIGNvbnRhaW5lcixcbiAgICAgIGhvbWVYOiAwLFxuICAgICAgaG9tZVk6IDAsXG4gICAgICBiZyxcbiAgICAgIGdsb3csXG4gICAgICBlbmFibGVkOiB0cnVlXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVN0YXRpb25BY3RpdmF0ZWQoc3RhdGlvbklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnVpLmlzTW9kYWxPcGVuKCkpIHJldHVybjtcblxuICAgIGlmICh0aGlzLmlzRGlzdHJhY3RlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdyZWRpcmVjdCcpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ0Jhcm5hYnkgc3BvdHRlZCBhIHBhcGVyIGJ1dHRlcmZseSEgVGFwIFwiR3VpZGUgRm9jdXMgQmFja1wiIGdlbnRseSBmaXJzdC4nLCAncmVkaXJlY3QnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGFnZSA9PT0gJ2NsYXNzaWNhbCcpIHtcbiAgICAgIHRoaXMuaGFuZGxlQ2xhc3NpY2FsQWN0aW9uKHN0YXRpb25JZCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YWdlID09PSAnb3BlcmFudCcpIHtcbiAgICAgIHRoaXMuaGFuZGxlT3BlcmFudEFjdGlvbihzdGF0aW9uSWQgYXMgT3BlcmFudFRvb2xJZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDbGFzc2ljYWxBY3Rpb24oc3RhdGlvbklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoc3RhdGlvbklkID09PSAnYmVsbCcpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnYmVsbCcpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogdGhpcy5iYXJuYWJ5LFxuICAgICAgICBzY2FsZVk6IHRoaXMuYmFybmFieS5zY2FsZVkgKiAxLjA3LFxuICAgICAgICBkdXJhdGlvbjogMTEwLFxuICAgICAgICB5b3lvOiB0cnVlXG4gICAgICB9KTtcblxuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICAgIC8vIFN0ZXAgMDogTmV1dHJhbCBzdGltdWx1cyBkZW1vbnN0cmF0aW9uXG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgICAgdGhpcy5iYXJuYWJ5LnNldEZyYW1lKDIpO1xuICAgICAgICB0aGlzLnVwZGF0ZUJ1YmJsZSgnSG1tPyBKdXN0IGEgYmVsbCBzb3VuZC4uLicpO1xuICAgICAgICB0aGlzLnVpLnNob3dUb2FzdChcbiAgICAgICAgICAnTm90aWNlOiBUaGUgYmVsbCBpcyBhIE5FVVRSQUwgY3VlIHJpZ2h0IG5vdyEgTm93IHJpbmcgdGhlIEJlbGwsIHRoZW4gcXVpY2tseSBnaXZlIGEgVHJlYXQgdG8gcGFpciB0aGVtLicsXG4gICAgICAgICAgJ3JlZGlyZWN0JyxcbiAgICAgICAgICA0MjAwXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMucHVzaEh1ZFNuYXBzaG90KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuY2xhc3NpY2FsUGFpcmluZ3MgPj0gMykge1xuICAgICAgICAvLyBGaW5hbCBUZXN0OiBCZWxsIEFMT05FIHRyaWdnZXJzIGNvbmRpdGlvbmVkIGhhcHB5IGFudGljaXBhdGlvbiFcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdzcGFya2xlJyk7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMTIwO1xuICAgICAgICB0aGlzLmhhYml0U3RyZW5ndGggPSA5MjtcbiAgICAgICAgdGhpcy5kaXN0cmFjdGlvbldlaWdodCA9IDE0O1xuICAgICAgICB0aGlzLmJhcm5hYnkuc2V0RnJhbWUoMyk7XG4gICAgICAgIHRoaXMuY2VsZWJyYXRlVGltZXIgPSAxLjY7XG4gICAgICAgIHRoaXMudXBkYXRlQnViYmxlKCdZYXkhISBCZWxsIG1lYW5zIFRyZWF0ISBcdUQ4M0RcdURDM0VcdTI3MjgnKTtcbiAgICAgICAgdGhpcy50cmlnZ2VyUHJhaXNlQnVyc3QodGhpcy5tYXRDZW50ZXJYLCB0aGlzLm1hdENlbnRlclkgLSAyNSk7XG5cbiAgICAgICAgdGhpcy51bmxvY2tlZENvbmNlcHRzLmFkZCgnY2xhc3NpY2FsJyk7XG4gICAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZCgnY2xhc3NpY2FsJyk7XG4gICAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg5MDAsICgpID0+IHtcbiAgICAgICAgICB0aGlzLnVpLnNob3dDb25jZXB0KCdjbGFzc2ljYWwnLCAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLnNldHVwU3RhZ2UyT3BlcmFudCh0cnVlKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMucHVzaEh1ZFNuYXBzaG90KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gT3BlbiBwYWlyaW5nIHdpbmRvdyFcbiAgICAgIHRoaXMuYmVsbFdpbmRvd1RpbWVyID0gdGhpcy5iZWxsV2luZG93TWF4O1xuICAgICAgdGhpcy5iYXJuYWJ5LnNldEZyYW1lKDApO1xuICAgICAgdGhpcy51cGRhdGVCdWJibGUoJ0RpbmchIE5vdyBkcmFnIG9yIHRhcCB0aGUgVHJlYXQhJyk7XG4gICAgICB0aGlzLnB1c2hIdWRTbmFwc2hvdCgpO1xuICAgIH0gZWxzZSBpZiAoc3RhdGlvbklkID09PSAndHJlYXQnKSB7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDApIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdyZWRpcmVjdCcpO1xuICAgICAgICB0aGlzLnVpLnNob3dUb2FzdCgnRmlyc3QsIHRyeSByaW5naW5nIHRoZSBTaWx2ZXIgQmVsbCBhbG9uZSBzbyB3ZSBjYW4gc2VlIGhvdyBCYXJuYWJ5IHJlYWN0cyEnLCAncmVkaXJlY3QnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5jbGFzc2ljYWxQYWlyaW5ncyA+PSAzKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgncmVkaXJlY3QnKTtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ1Rlc3QgdGltZSEgUmluZyB0aGUgU2lsdmVyIEJlbGwgQUxPTkUgKG5vIHRyZWF0KSB0byBzZWUgaWYgQmFybmFieSBhbnRpY2lwYXRlcyEnLCAncmVkaXJlY3QnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5iZWxsV2luZG93VGltZXIgPiAwKSB7XG4gICAgICAgIC8vIFN1Y2Nlc3NmdWwgQ2xhc3NpY2FsIFBhaXJpbmchXG4gICAgICAgIHRoaXMuYmVsbFdpbmRvd1RpbWVyID0gMDtcbiAgICAgICAgdGhpcy5jbGFzc2ljYWxQYWlyaW5ncyArPSAxO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDYwO1xuICAgICAgICB0aGlzLmhhYml0U3RyZW5ndGggPSBNYXRoLm1pbig4MiwgMjIgKyB0aGlzLmNsYXNzaWNhbFBhaXJpbmdzICogMjApO1xuICAgICAgICB0aGlzLmRpc3RyYWN0aW9uV2VpZ2h0ID0gTWF0aC5tYXgoMTgsIDQyIC0gdGhpcy5jbGFzc2ljYWxQYWlyaW5ncyAqIDcpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RyZWF0Jyk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3BhcmtsZScpO1xuICAgICAgICB0aGlzLmJhcm5hYnkuc2V0RnJhbWUoMSk7XG4gICAgICAgIHRoaXMuY2VsZWJyYXRlVGltZXIgPSAxLjE7XG4gICAgICAgIHRoaXMudHJpZ2dlclByYWlzZUJ1cnN0KHRoaXMubWF0Q2VudGVyWCwgdGhpcy5tYXRDZW50ZXJZIC0gMjApO1xuICAgICAgICB0aGlzLnVwZGF0ZUJ1YmJsZShgUGFpcmVkICR7dGhpcy5jbGFzc2ljYWxQYWlyaW5nc30vMyEgWXVtbXkhYCk7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KFxuICAgICAgICAgIGBHcmVhdCBwYWlyaW5nICgke3RoaXMuY2xhc3NpY2FsUGFpcmluZ3N9LzMpISBCYXJuYWJ5XHUyMDE5cyBicmFpbiBpcyBsaW5raW5nIEJlbGwgXHUyMTkyIFRyZWF0IWAsXG4gICAgICAgICAgJ3ByYWlzZScsXG4gICAgICAgICAgMjgwMFxuICAgICAgICApO1xuXG4gICAgICAgIC8vIFRyaWdnZXIgYSBnZW50bGUgcGxheWZ1bCBkaXN0cmFjdGlvbiBhZnRlciBwYWlyaW5nICMyXG4gICAgICAgIGlmICh0aGlzLmNsYXNzaWNhbFBhaXJpbmdzID09PSAyICYmICF0aGlzLmRpc3RyYWN0aW9uU2hvd25JblN0YWdlMSkge1xuICAgICAgICAgIHRoaXMuZGlzdHJhY3Rpb25TaG93bkluU3RhZ2UxID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMTI1MCwgKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHRoaXMuc3RhZ2UgPT09ICdjbGFzc2ljYWwnICYmIHRoaXMuY2xhc3NpY2FsUGFpcmluZ3MgPT09IDIpIHtcbiAgICAgICAgICAgICAgdGhpcy50cmlnZ2VyRGlzdHJhY3Rpb24oKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdyZWRpcmVjdCcpO1xuICAgICAgICB0aGlzLnVpLnNob3dUb2FzdCgnUmluZyB0aGUgU2lsdmVyIEJlbGwgRklSU1QsIHRoZW4gcXVpY2tseSBnaXZlIHRoZSBUcmVhdCBzbyB0aGV5IHBhaXIgdG9nZXRoZXIhJywgJ3JlZGlyZWN0Jyk7XG4gICAgICB9XG4gICAgICB0aGlzLnB1c2hIdWRTbmFwc2hvdCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlT3BlcmFudEFjdGlvbih0b29sOiBPcGVyYW50VG9vbElkKTogdm9pZCB7XG4gICAgY29uc3Qgc2NlbmFyaW8gPSBPUEVSQU5UX1NDRU5BUklPU1t0aGlzLm9wZXJhbnRJbmRleF07XG4gICAgaWYgKCFzY2VuYXJpbykgcmV0dXJuO1xuXG4gICAgaWYgKHRvb2wgPT09IHNjZW5hcmlvLmNvcnJlY3RUb29sKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NwYXJrbGUnKTtcbiAgICAgIGlmICh0b29sID09PSAncG9zaXRpdmUnKSB0aGlzLmF1ZGlvLnBsYXkoJ3RyZWF0Jyk7XG4gICAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICAgIHRoaXMuaGFiaXRTdHJlbmd0aCA9IE1hdGgubWluKDk2LCB0aGlzLmhhYml0U3RyZW5ndGggKyAxNCk7XG4gICAgICB0aGlzLmRpc3RyYWN0aW9uV2VpZ2h0ID0gTWF0aC5tYXgoMTIsIHRoaXMuZGlzdHJhY3Rpb25XZWlnaHQgLSA4KTtcbiAgICAgIHRoaXMuYmFybmFieS5zZXRGcmFtZSgzKTtcbiAgICAgIHRoaXMuY2VsZWJyYXRlVGltZXIgPSAxLjI7XG4gICAgICB0aGlzLnVwZGF0ZUJ1YmJsZSgnV29vZiEgR3JlYXQgY2hvaWNlISBcdTI3MjgnKTtcbiAgICAgIHRoaXMudHJpZ2dlclByYWlzZUJ1cnN0KHRoaXMubWF0Q2VudGVyWCwgdGhpcy5tYXRDZW50ZXJZIC0gMjIpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3Qoc2NlbmFyaW8uc3VjY2Vzc01lc3NhZ2UsICdwcmFpc2UnLCAzNDAwKTtcblxuICAgICAgdGhpcy51bmxvY2tlZENvbmNlcHRzLmFkZChzY2VuYXJpby51bmxvY2tDb25jZXB0KTtcbiAgICAgIGNvbnN0IHNob3VsZFNob3dDb25jZXB0ID0gIXRoaXMuc2VlbkNvbmNlcHRzLmhhcyhzY2VuYXJpby51bmxvY2tDb25jZXB0KTtcbiAgICAgIGlmIChzaG91bGRTaG93Q29uY2VwdCkge1xuICAgICAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoc2NlbmFyaW8udW5sb2NrQ29uY2VwdCk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg5NTAsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc3RhZ2UgIT09ICdvcGVyYW50JykgcmV0dXJuO1xuICAgICAgICBjb25zdCBhZHZhbmNlID0gKCkgPT4gdGhpcy5sb2FkT3BlcmFudFNjZW5hcmlvKHRoaXMub3BlcmFudEluZGV4ICsgMSk7XG4gICAgICAgIGlmIChzaG91bGRTaG93Q29uY2VwdCkge1xuICAgICAgICAgIHRoaXMudWkuc2hvd0NvbmNlcHQoc2NlbmFyaW8udW5sb2NrQ29uY2VwdCwgYWR2YW5jZSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgYWR2YW5jZSgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdyZWRpcmVjdCcpO1xuICAgICAgdGhpcy5kaXN0cmFjdGlvbldlaWdodCA9IE1hdGgubWluKDY4LCB0aGlzLmRpc3RyYWN0aW9uV2VpZ2h0ICsgNik7XG4gICAgICB0aGlzLmJhcm5hYnkuc2V0RnJhbWUoMik7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChzY2VuYXJpby53cm9uZ0hpbnRzW3Rvb2xdLCAncmVkaXJlY3QnLCA0MjAwKTtcbiAgICB9XG4gICAgdGhpcy5wdXNoSHVkU25hcHNob3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckRpc3RyYWN0aW9uKCk6IHZvaWQge1xuICAgIHRoaXMuaXNEaXN0cmFjdGVkID0gdHJ1ZTtcbiAgICB0aGlzLmRpc3RyYWN0aW9uV2VpZ2h0ID0gTWF0aC5taW4oNzIsIHRoaXMuZGlzdHJhY3Rpb25XZWlnaHQgKyAyNCk7XG4gICAgdGhpcy5iYXJuYWJ5LnNldEZyYW1lKDIpO1xuICAgIHRoaXMuZGlzdHJhY3Rpb25TcHJpdGUuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB0aGlzLnJlZGlyZWN0Q3VlQ29udGFpbmVyLnNldFZpc2libGUodHJ1ZSk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdyZWRpcmVjdCcpO1xuICAgIHRoaXMudXBkYXRlQnViYmxlKCdPb2ghIEEgcGFwZXIgYnV0dGVyZmx5IScpO1xuICAgIHRoaXMucHVzaEh1ZFNuYXBzaG90KCk7XG4gIH1cblxuICBwcml2YXRlIHJlc29sdmVHZW50bGVSZWRpcmVjdGlvbigpOiB2b2lkIHtcbiAgICB0aGlzLmlzRGlzdHJhY3RlZCA9IGZhbHNlO1xuICAgIHRoaXMuZGlzdHJhY3Rpb25TcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5yZWRpcmVjdEN1ZUNvbnRhaW5lci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmRpc3RyYWN0aW9uV2VpZ2h0ID0gTWF0aC5tYXgoMTgsIHRoaXMuZGlzdHJhY3Rpb25XZWlnaHQgLSAyNCk7XG4gICAgdGhpcy5zY29yZSArPSA0MDtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NwYXJrbGUnKTtcbiAgICB0aGlzLmJhcm5hYnkuc2V0RnJhbWUoMSk7XG4gICAgdGhpcy5jZWxlYnJhdGVUaW1lciA9IDAuODtcbiAgICB0aGlzLnRyaWdnZXJQcmFpc2VCdXJzdCh0aGlzLm1hdENlbnRlclgsIHRoaXMubWF0Q2VudGVyWSAtIDE2KTtcbiAgICB0aGlzLnVwZGF0ZUJ1YmJsZSgnQmFjayBvbiB0aGUgbWF0ISBSZWFkeSEgXHVEODNEXHVEQzNFJyk7XG4gICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAnR2VudGxlIHJlZGlyZWN0aW9uISBHdWlkaW5nIGZvY3VzIGJhY2sgY2FsbWx5XHUyMDE0bmV2ZXIgc2NvbGRpbmdcdTIwMTRrZWVwcyBsZWFybmluZyBzYWZlIGFuZCBoYXBweS4nLFxuICAgICAgJ3ByYWlzZScsXG4gICAgICAzNTAwXG4gICAgKTtcbiAgICB0aGlzLnB1c2hIdWRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyUHJhaXNlQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNwYXJrbGVzLmV4cGxvZGUoMjIsIHgsIHkpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCdWJibGUodGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5iYXJuYWJ5QnViYmxlVGV4dC5zZXRUZXh0KHRleHQpO1xuICAgIGNvbnN0IHBhZFggPSAxNDtcbiAgICBjb25zdCBwYWRZID0gODtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMTIwLCB0aGlzLmJhcm5hYnlCdWJibGVUZXh0LndpZHRoICsgcGFkWCAqIDIpO1xuICAgIGNvbnN0IGggPSB0aGlzLmJhcm5hYnlCdWJibGVUZXh0LmhlaWdodCArIHBhZFkgKiAyO1xuICAgIHRoaXMuYmFybmFieUJ1YmJsZUJnLmNsZWFyKCk7XG4gICAgdGhpcy5iYXJuYWJ5QnViYmxlQmcuZmlsbFN0eWxlKDB4ZmZmZGY4LCAwLjk2KTtcbiAgICB0aGlzLmJhcm5hYnlCdWJibGVCZy5saW5lU3R5bGUoMi41LCAweGQ5YmZhMywgMSk7XG4gICAgdGhpcy5iYXJuYWJ5QnViYmxlQmcuZmlsbFJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCAxNCk7XG4gICAgdGhpcy5iYXJuYWJ5QnViYmxlQmcuc3Ryb2tlUm91bmRlZFJlY3QoLXcgLyAyLCAtaCAvIDIsIHcsIGgsIDE0KTtcbiAgICAvLyBTbWFsbCBwb2ludGVyIHRhaWxcbiAgICB0aGlzLmJhcm5hYnlCdWJibGVCZy5maWxsVHJpYW5nbGUoLTcsIGggLyAyIC0gMSwgNywgaCAvIDIgLSAxLCAwLCBoIC8gMiArIDkpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEcm9wWm9uZUZlZWRiYWNrKGRyYWdYOiBudW1iZXIsIGRyYWdZOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihkcmFnWCwgZHJhZ1ksIHRoaXMubWF0Q2VudGVyWCwgdGhpcy5tYXRDZW50ZXJZKTtcbiAgICBjb25zdCByYWRpdXMgPSB0aGlzLmlzUG9ydHJhaXQgPyAxMjIgOiAxNDg7XG4gICAgdGhpcy5kcm9wWm9uZVJpbmcuY2xlYXIoKTtcbiAgICBjb25zdCBpc0luc2lkZSA9IGRpc3QgPD0gcmFkaXVzO1xuICAgIHRoaXMuZHJvcFpvbmVSaW5nLmxpbmVTdHlsZShpc0luc2lkZSA/IDUgOiAzLCBpc0luc2lkZSA/IDB4NGE4YjY0IDogMHg4Y2M1YTIsIGlzSW5zaWRlID8gMC45IDogMC41KTtcbiAgICB0aGlzLmRyb3Bab25lUmluZy5maWxsU3R5bGUoMHg4Y2M1YTIsIGlzSW5zaWRlID8gMC4xNiA6IDAuMDYpO1xuICAgIHRoaXMuZHJvcFpvbmVSaW5nLmZpbGxDaXJjbGUodGhpcy5tYXRDZW50ZXJYLCB0aGlzLm1hdENlbnRlclksIHJhZGl1cyAqIDAuNzIpO1xuICAgIHRoaXMuZHJvcFpvbmVSaW5nLnN0cm9rZUNpcmNsZSh0aGlzLm1hdENlbnRlclgsIHRoaXMubWF0Q2VudGVyWSwgcmFkaXVzICogMC43Mik7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jZW50ZXJYID0gd2lkdGggLyAyO1xuICAgIHRoaXMuY2VudGVyWSA9IGhlaWdodCAvIDI7XG4gICAgdGhpcy5pc1BvcnRyYWl0ID0gaGVpZ2h0ID4gd2lkdGg7XG5cbiAgICAvLyBDb3Zlci1zY2FsZSBiYWNrZ3JvdW5kXG4gICAgaWYgKHRoaXMuYmdJbWFnZSkge1xuICAgICAgY29uc3Qgc2NhbGVYID0gd2lkdGggLyAyMDQ4O1xuICAgICAgY29uc3Qgc2NhbGVZID0gaGVpZ2h0IC8gMTAyNDtcbiAgICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heChzY2FsZVgsIHNjYWxlWSk7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclkpLnNldFNjYWxlKGJnU2NhbGUpO1xuICAgIH1cblxuICAgIC8vIENlbnRlciBvZiB0cmFpbmluZyBtYXQgbGVhdmVzIHJvb20gZm9yIHRvcCBIVUQvcHJvbXB0IGFuZCBib3R0b20gY2FyZHNcbiAgICBjb25zdCBpc1Nob3J0TGFuZHNjYXBlID0gIXRoaXMuaXNQb3J0cmFpdCAmJiBoZWlnaHQgPCA0NjA7XG4gICAgdGhpcy5tYXRDZW50ZXJYID0gdGhpcy5jZW50ZXJYO1xuICAgIHRoaXMubWF0Q2VudGVyWSA9IHRoaXMuaXNQb3J0cmFpdCA/IGhlaWdodCAqIDAuNjAgOiBpc1Nob3J0TGFuZHNjYXBlID8gaGVpZ2h0ICogMC40NyA6IGhlaWdodCAqIDAuNTI7XG5cbiAgICBjb25zdCBkb2dTY2FsZSA9IHRoaXMuaXNQb3J0cmFpdFxuICAgICAgPyBQaGFzZXIuTWF0aC5DbGFtcCh3aWR0aCAvIDExODAsIDAuMjgsIDAuNDApXG4gICAgICA6IGlzU2hvcnRMYW5kc2NhcGVcbiAgICAgICAgPyAwLjI2XG4gICAgICAgIDogUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4od2lkdGgsIGhlaWdodCkgLyAxNDIwLCAwLjM2LCAwLjUyKTtcblxuICAgIHRoaXMuYmFybmFieS5zZXRQb3NpdGlvbih0aGlzLm1hdENlbnRlclgsIHRoaXMubWF0Q2VudGVyWSArIChpc1Nob3J0TGFuZHNjYXBlID8gMTYgOiAzOCkpLnNldFNjYWxlKGRvZ1NjYWxlKTtcbiAgICB0aGlzLmJhcm5hYnlTaGFkb3dcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLm1hdENlbnRlclgsIHRoaXMubWF0Q2VudGVyWSArIChpc1Nob3J0TGFuZHNjYXBlID8gMjIgOiA0NikpXG4gICAgICAuc2V0U2l6ZSgxMzQgKiAoZG9nU2NhbGUgLyAwLjQ0KSwgMzYgKiAoZG9nU2NhbGUgLyAwLjQ0KSk7XG5cbiAgICB0aGlzLmJhcm5hYnlCdWJibGUuc2V0UG9zaXRpb24oXG4gICAgICB0aGlzLm1hdENlbnRlclgsXG4gICAgICB0aGlzLm1hdENlbnRlclkgLSAodGhpcy5pc1BvcnRyYWl0ID8gODQgOiBpc1Nob3J0TGFuZHNjYXBlID8gNTggOiAxMTIpXG4gICAgKTtcblxuICAgIGNvbnN0IHByb3BPZmZzZXRYID0gdGhpcy5pc1BvcnRyYWl0ID8gMTA1IDogMTY1O1xuICAgIHRoaXMucHJvcFNwcml0ZVxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMubWF0Q2VudGVyWCArIHByb3BPZmZzZXRYLCB0aGlzLm1hdENlbnRlclkgKyAxOClcbiAgICAgIC5zZXRTY2FsZShkb2dTY2FsZSAqIDAuNjgpO1xuXG4gICAgdGhpcy5yZWRpcmVjdEN1ZUNvbnRhaW5lci5zZXRQb3NpdGlvbih0aGlzLm1hdENlbnRlclgsIHRoaXMubWF0Q2VudGVyWSArIDcyKTtcblxuICAgIC8vIFBvc2l0aW9uIEJhbGFuY2UgU2NhbGUgRnVsY3J1bSBuZWF0bHkgdG8gdGhlIGxlZnQgKGxhbmRzY2FwZSkgb3IgYmVsb3cgcHJvbXB0IGJhbm5lciAocG9ydHJhaXQpXG4gICAgaWYgKHRoaXMuaXNQb3J0cmFpdCkge1xuICAgICAgdGhpcy5mdWxjcnVtQ29udGFpbmVyLnNldFBvc2l0aW9uKHRoaXMuY2VudGVyWCwgTWF0aC5tYXgoMjQyLCBoZWlnaHQgKiAwLjMwKSkuc2V0U2NhbGUoMC43Nik7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGZ4ID0gTWF0aC5tYXgoMTE4LCB3aWR0aCAqIDAuMTYpO1xuICAgICAgY29uc3QgZnkgPSBpc1Nob3J0TGFuZHNjYXBlID8gaGVpZ2h0ICogMC41NiA6IGhlaWdodCAqIDAuNTA7XG4gICAgICBjb25zdCBmU2NhbGUgPSBpc1Nob3J0TGFuZHNjYXBlID8gMC42OCA6IE1hdGgubWluKDEsIHdpZHRoIC8gMTEwMCk7XG4gICAgICB0aGlzLmZ1bGNydW1Db250YWluZXIuc2V0UG9zaXRpb24oZngsIGZ5KS5zZXRTY2FsZShmU2NhbGUpO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIFNjaGVkdWxlIE1ldGVyIHRvIHRoZSByaWdodCAobGFuZHNjYXBlKSBvciBiZWxvdyBmdWxjcnVtIChwb3J0cmFpdClcbiAgICBpZiAodGhpcy5pc1BvcnRyYWl0KSB7XG4gICAgICB0aGlzLnNjaGVkdWxlTWV0ZXJDb250YWluZXIuc2V0UG9zaXRpb24odGhpcy5jZW50ZXJYLCBNYXRoLm1heCgzNzgsIGhlaWdodCAqIDAuNDYpKS5zZXRTY2FsZSgwLjc2KTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3Qgc3ggPSBNYXRoLm1pbih3aWR0aCAtIDE1MCwgd2lkdGggKiAwLjgyKTtcbiAgICAgIGNvbnN0IHN5ID0gaXNTaG9ydExhbmRzY2FwZSA/IGhlaWdodCAqIDAuNTYgOiBoZWlnaHQgKiAwLjUwO1xuICAgICAgY29uc3Qgc1NjYWxlID0gaXNTaG9ydExhbmRzY2FwZSA/IDAuNjggOiBNYXRoLm1pbigxLCB3aWR0aCAvIDExMjApO1xuICAgICAgdGhpcy5zY2hlZHVsZU1ldGVyQ29udGFpbmVyLnNldFBvc2l0aW9uKHN4LCBzeSkuc2V0U2NhbGUoc1NjYWxlKTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dFN0YXRpb25zKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFN0YXRpb25zKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvdW50ID0gdGhpcy5zdGF0aW9ucy5sZW5ndGg7XG4gICAgaWYgKGNvdW50ID09PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCB3aWR0aCA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaGVpZ2h0ID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgaXNTaG9ydExhbmRzY2FwZSA9ICF0aGlzLmlzUG9ydHJhaXQgJiYgaGVpZ2h0IDwgNDYwO1xuICAgIGNvbnN0IGNhcmRTY2FsZSA9IGlzU2hvcnRMYW5kc2NhcGUgPyAwLjcyIDogMTtcbiAgICBjb25zdCB5ID0gdGhpcy5pc1BvcnRyYWl0ID8gaGVpZ2h0IC0gMTA1IDogaXNTaG9ydExhbmRzY2FwZSA/IGhlaWdodCAtIDUyIDogaGVpZ2h0IC0gOTI7XG4gICAgY29uc3Qgc3BhY2luZyA9IHRoaXMuaXNQb3J0cmFpdFxuICAgICAgPyBNYXRoLm1pbigxMjYsICh3aWR0aCAtIDI4KSAvIGNvdW50KVxuICAgICAgOiBNYXRoLm1pbihpc1Nob3J0TGFuZHNjYXBlID8gMTQyIDogMTkyLCAod2lkdGggLSA4MCkgLyBjb3VudCk7XG4gICAgY29uc3Qgc3RhcnRYID0gdGhpcy5jZW50ZXJYIC0gKChjb3VudCAtIDEpICogc3BhY2luZykgLyAyO1xuXG4gICAgdGhpcy5zdGF0aW9ucy5mb3JFYWNoKChzLCBpZHgpID0+IHtcbiAgICAgIHMuaG9tZVggPSBzdGFydFggKyBpZHggKiBzcGFjaW5nO1xuICAgICAgcy5ob21lWSA9IHk7XG4gICAgICBzLmNvbnRhaW5lci5zZXRQb3NpdGlvbihzLmhvbWVYLCBzLmhvbWVZKS5zZXRTY2FsZShjYXJkU2NhbGUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmFuaW1UaW1lICs9IGR0U2VjO1xuXG4gICAgLy8gR2VudGxlIGlkbGUgYnJlYXRoaW5nIG9uIEJhcm5hYnlcbiAgICBpZiAodGhpcy5iYXJuYWJ5KSB7XG4gICAgICBjb25zdCBiYXNlWSA9IHRoaXMubWF0Q2VudGVyWSArIDM0O1xuICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDMuMCkgKiAzLjU7XG4gICAgICB0aGlzLmJhcm5hYnkueSA9IGJhc2VZICsgYm9iO1xuICAgIH1cblxuICAgIC8vIENlbGVicmF0aW9uIHRpbWVyIHJlc2V0XG4gICAgaWYgKHRoaXMuY2VsZWJyYXRlVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmNlbGVicmF0ZVRpbWVyIC09IGR0U2VjO1xuICAgICAgaWYgKHRoaXMuY2VsZWJyYXRlVGltZXIgPD0gMCAmJiAhdGhpcy5pc0Rpc3RyYWN0ZWQpIHtcbiAgICAgICAgdGhpcy5iYXJuYWJ5LnNldEZyYW1lKHRoaXMuc3RhZ2UgPT09ICdzY2hlZHVsZXMnICYmIHRoaXMudmFyaWFibGVTdGlja2luZXNzID4gNjUgPyAxIDogMCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2xhc3NpY2FsIHBhaXJpbmcgd2luZG93IHRpbWVyXG4gICAgaWYgKHRoaXMuYmVsbFdpbmRvd1RpbWVyID4gMCkge1xuICAgICAgdGhpcy5iZWxsV2luZG93VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmJlbGxXaW5kb3dUaW1lciAtIGR0U2VjKTtcbiAgICAgIGlmICh0aGlzLmJlbGxXaW5kb3dUaW1lciA9PT0gMCAmJiB0aGlzLnN0YWdlID09PSAnY2xhc3NpY2FsJyAmJiB0aGlzLmNsYXNzaWNhbFBhaXJpbmdzIDwgMykge1xuICAgICAgICB0aGlzLnVwZGF0ZUJ1YmJsZSgnT29wcywgd2luZG93IGNsb3NlZCEgUmluZyBCZWxsIGFnYWluIScpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEZsdXR0ZXJpbmcgZGlzdHJhY3Rpb24gYnV0dGVyZmx5IGFuaW1hdGlvblxuICAgIGlmICh0aGlzLmlzRGlzdHJhY3RlZCAmJiB0aGlzLmRpc3RyYWN0aW9uU3ByaXRlLnZpc2libGUpIHtcbiAgICAgIGNvbnN0IGJ4ID0gdGhpcy5tYXRDZW50ZXJYIC0gOTUgKyBNYXRoLmNvcyh0aGlzLmFuaW1UaW1lICogMi42KSAqIDI4O1xuICAgICAgY29uc3QgYnkgPSB0aGlzLm1hdENlbnRlclkgLSA0NiArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA0LjQpICogMTg7XG4gICAgICB0aGlzLmRpc3RyYWN0aW9uU3ByaXRlLnNldFBvc2l0aW9uKGJ4LCBieSkuc2V0U2NhbGUoMC4xOCArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA4KSAqIDAuMDE1KTtcbiAgICAgIHRoaXMucmVkaXJlY3RDdWVDb250YWluZXIuc2V0U2NhbGUoMSArIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA1KSAqIDAuMDQpO1xuICAgIH1cblxuICAgIC8vIFNwcmluZyBwaHlzaWNzIGZvciBCYWxhbmNlIFNjYWxlIEZ1bGNydW0gYmVhbVxuICAgIC8vIFBvc2l0aXZlIGhhYml0U3RyZW5ndGggdGlsdHMgYmVhbSBkb3duIG9uIGxlZnQgKG5lZ2F0aXZlIGFuZ2xlKTsgaGlnaGVyIGRpc3RyYWN0aW9uIHRpbHRzIHJpZ2h0XG4gICAgY29uc3QgYmFsYW5jZURlbHRhID0gKHRoaXMuZGlzdHJhY3Rpb25XZWlnaHQgLSB0aGlzLmhhYml0U3RyZW5ndGgpIC8gMTAwO1xuICAgIGNvbnN0IHRhcmdldEFuZ2xlID0gUGhhc2VyLk1hdGguQ2xhbXAoYmFsYW5jZURlbHRhICogMC40MiwgLTAuMzQsIDAuMzQpO1xuICAgIGNvbnN0IHNwcmluZ0sgPSAxODtcbiAgICBjb25zdCBkYW1waW5nID0gNS4yO1xuICAgIGNvbnN0IGFjY2VsID0gKHRhcmdldEFuZ2xlIC0gdGhpcy5jdXJyZW50QmVhbUFuZ2xlKSAqIHNwcmluZ0sgLSB0aGlzLmJlYW1Bbmd1bGFyVmVsICogZGFtcGluZztcbiAgICB0aGlzLmJlYW1Bbmd1bGFyVmVsICs9IGFjY2VsICogZHRTZWM7XG4gICAgdGhpcy5jdXJyZW50QmVhbUFuZ2xlICs9IHRoaXMuYmVhbUFuZ3VsYXJWZWwgKiBkdFNlYztcblxuICAgIHRoaXMuZHJhd0Z1bGNydW0oKTtcbiAgICB0aGlzLmRyYXdQYWlyaW5nUmluZygpO1xuICAgIHRoaXMuZHJhd1N0YXRpb25IaWdobGlnaHRzKCk7XG4gICAgaWYgKHRoaXMuc2NoZWR1bGVNZXRlckNvbnRhaW5lci52aXNpYmxlKSB7XG4gICAgICB0aGlzLmRyYXdTY2hlZHVsZU1ldGVyKCk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdFNlYyA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdFNlYyk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQYWlyaW5nUmluZygpOiB2b2lkIHtcbiAgICB0aGlzLnBhaXJpbmdSaW5nLmNsZWFyKCk7XG4gICAgaWYgKHRoaXMuc3RhZ2UgPT09ICdjbGFzc2ljYWwnICYmIHRoaXMuYmVsbFdpbmRvd1RpbWVyID4gMCkge1xuICAgICAgY29uc3QgcGN0ID0gdGhpcy5iZWxsV2luZG93VGltZXIgLyB0aGlzLmJlbGxXaW5kb3dNYXg7XG4gICAgICBjb25zdCByYWRpdXMgPSB0aGlzLmlzUG9ydHJhaXQgPyA3OCA6IDk0O1xuICAgICAgdGhpcy5wYWlyaW5nUmluZy5saW5lU3R5bGUoNiwgMHhmNWM0NTEsIDAuOSk7XG4gICAgICB0aGlzLnBhaXJpbmdSaW5nLmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5wYWlyaW5nUmluZy5hcmMoXG4gICAgICAgIHRoaXMubWF0Q2VudGVyWCxcbiAgICAgICAgdGhpcy5tYXRDZW50ZXJZICsgNixcbiAgICAgICAgcmFkaXVzLFxuICAgICAgICAtTWF0aC5QSSAvIDIsXG4gICAgICAgIC1NYXRoLlBJIC8gMiArIE1hdGguUEkgKiAyICogcGN0LFxuICAgICAgICBmYWxzZVxuICAgICAgKTtcbiAgICAgIHRoaXMucGFpcmluZ1Jpbmcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N0YXRpb25IaWdobGlnaHRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNS4yKTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zdGF0aW9ucykge1xuICAgICAgcy5nbG93LmNsZWFyKCk7XG4gICAgICBsZXQgaGlnaGxpZ2h0ID0gZmFsc2U7XG4gICAgICBpZiAodGhpcy5zdGFnZSA9PT0gJ2NsYXNzaWNhbCcgJiYgIXRoaXMuaXNEaXN0cmFjdGVkKSB7XG4gICAgICAgIGlmIChzLmlkID09PSAnYmVsbCcgJiYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwIHx8IHRoaXMuYmVsbFdpbmRvd1RpbWVyIDw9IDApKSB7XG4gICAgICAgICAgaGlnaGxpZ2h0ID0gdHJ1ZTtcbiAgICAgICAgfSBlbHNlIGlmIChzLmlkID09PSAndHJlYXQnICYmIHRoaXMuYmVsbFdpbmRvd1RpbWVyID4gMCAmJiB0aGlzLmNsYXNzaWNhbFBhaXJpbmdzIDwgMykge1xuICAgICAgICAgIGhpZ2hsaWdodCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmIChoaWdobGlnaHQpIHtcbiAgICAgICAgY29uc3QgdyA9IHRoaXMuaXNQb3J0cmFpdCA/IDEyMiA6IDE2NjtcbiAgICAgICAgY29uc3QgaCA9IHRoaXMuaXNQb3J0cmFpdCA/IDExMiA6IDEyMjtcbiAgICAgICAgcy5nbG93LmxpbmVTdHlsZSg0LCAweGY1YzQ1MSwgcHVsc2UpO1xuICAgICAgICBzLmdsb3cuc3Ryb2tlUm91bmRlZFJlY3QoLXcgLyAyLCAtaCAvIDIsIHcsIGgsIDIwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdGdWxjcnVtKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmZ1bGNydW1HcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBTb2Z0IGNyZWFtIGNhcmQgYmFja2luZ1xuICAgIGcuZmlsbFN0eWxlKDB4ZmZmOWVlLCAwLjkyKTtcbiAgICBnLmxpbmVTdHlsZSgyLjUsIDB4ZDliZmEzLCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtMTE4LCAtODYsIDIzNiwgMTY0LCAyMCk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCgtMTE4LCAtODYsIDIzNiwgMTY0LCAyMCk7XG5cbiAgICAvLyBCYXNlICYgdHJpYW5ndWxhciBjb3JhbCBmdWxjcnVtXG4gICAgZy5maWxsU3R5bGUoMHhkOWE3NzMsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KC00NCwgMjQsIDg4LCAxMiwgNik7XG4gICAgZy5maWxsU3R5bGUoMHhmMjhjN2QsIDEpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4NmI0YTM1LCAxKTtcbiAgICBnLmZpbGxUcmlhbmdsZSgwLCAtMTQsIC0xOCwgMjQsIDE4LCAyNCk7XG4gICAgZy5zdHJva2VUcmlhbmdsZSgwLCAtMTQsIC0xOCwgMjQsIDE4LCAyNCk7XG5cbiAgICAvLyBUaWx0aW5nIGJlYW1cbiAgICBjb25zdCBoYWxmTGVuID0gNzg7XG4gICAgY29uc3QgY29zID0gTWF0aC5jb3ModGhpcy5jdXJyZW50QmVhbUFuZ2xlKTtcbiAgICBjb25zdCBzaW4gPSBNYXRoLnNpbih0aGlzLmN1cnJlbnRCZWFtQW5nbGUpO1xuICAgIGNvbnN0IGx4ID0gLWhhbGZMZW4gKiBjb3M7XG4gICAgY29uc3QgbHkgPSAtMTQgLSBoYWxmTGVuICogc2luO1xuICAgIGNvbnN0IHJ4ID0gaGFsZkxlbiAqIGNvcztcbiAgICBjb25zdCByeSA9IC0xNCArIGhhbGZMZW4gKiBzaW47XG5cbiAgICBnLmxpbmVTdHlsZSg2LCAweDZiNGEzNSwgMSk7XG4gICAgZy5saW5lQmV0d2VlbihseCwgbHksIHJ4LCByeSk7XG4gICAgZy5maWxsU3R5bGUoMHhmNWM0NTEsIDEpO1xuICAgIGcuZmlsbENpcmNsZSgwLCAtMTQsIDcpO1xuXG4gICAgLy8gTGVmdCBQYW46IEhhYml0IFN0cmVuZ3RoIChTYWdlICsgR29sZClcbiAgICBnLmxpbmVTdHlsZSgyLCAweDZiNGEzNSwgMC44KTtcbiAgICBnLmxpbmVCZXR3ZWVuKGx4LCBseSwgbHggLSAxNCwgbHkgKyAyMik7XG4gICAgZy5saW5lQmV0d2VlbihseCwgbHksIGx4ICsgMTQsIGx5ICsgMjIpO1xuICAgIGcuZmlsbFN0eWxlKDB4OGNjNWEyLCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChseCAtIDIyLCBseSArIDIwLCA0NCwgMTAsIDUpO1xuICAgIC8vIEhhYml0IHN0YXIgd2VpZ2h0cyBwcm9wb3J0aW9uYWwgdG8gaGFiaXRTdHJlbmd0aFxuICAgIGNvbnN0IHN0YXJDb3VudCA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQodGhpcy5oYWJpdFN0cmVuZ3RoIC8gMjUpKTtcbiAgICBnLmZpbGxTdHlsZSgweGY1YzQ1MSwgMSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGFyQ291bnQ7IGkrKykge1xuICAgICAgZy5maWxsQ2lyY2xlKGx4IC0gMTAgKyBpICogNywgbHkgKyAxNSwgNC41KTtcbiAgICB9XG5cbiAgICAvLyBSaWdodCBQYW46IERpc3RyYWN0aW9uIC8gRmFkZSAoU2t5L0NvcmFsKVxuICAgIGcubGluZVN0eWxlKDIsIDB4NmI0YTM1LCAwLjgpO1xuICAgIGcubGluZUJldHdlZW4ocngsIHJ5LCByeCAtIDE0LCByeSArIDIyKTtcbiAgICBnLmxpbmVCZXR3ZWVuKHJ4LCByeSwgcnggKyAxNCwgcnkgKyAyMik7XG4gICAgZy5maWxsU3R5bGUoMHhmMjhjN2QsIDAuOSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QocnggLSAyMiwgcnkgKyAyMCwgNDQsIDEwLCA1KTtcbiAgICBjb25zdCBkaXN0Q291bnQgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHRoaXMuZGlzdHJhY3Rpb25XZWlnaHQgLyAyOCkpO1xuICAgIGcuZmlsbFN0eWxlKDB4OGFjNGU4LCAxKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGRpc3RDb3VudDsgaSsrKSB7XG4gICAgICBnLmZpbGxDaXJjbGUocnggLSA4ICsgaSAqIDcsIHJ5ICsgMTUsIDQpO1xuICAgIH1cblxuICAgIHRoaXMuZnVsY3J1bU1ldGVyVGV4dC5zZXRUZXh0KGBIYWJpdCBTdHJlbmd0aDogJHtNYXRoLnJvdW5kKHRoaXMuaGFiaXRTdHJlbmd0aCl9JWApO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2NoZWR1bGVNZXRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5zY2hlZHVsZU1ldGVyR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgZy5maWxsU3R5bGUoMHhmZmY5ZWUsIDAuOTQpO1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHhkOWJmYTMsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KC0xNDYsIC04NiwgMjkyLCAxNjQsIDIwKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KC0xNDYsIC04NiwgMjkyLCAxNjQsIDIwKTtcblxuICAgIC8vIEZpeGVkIFJhdGlvIGJhciAmIHBpcHNcbiAgICB0aGlzLnNjaGVkdWxlRml4ZWRUZXh0LnNldFRleHQoYEZpeGVkIFJhdGlvIFN0aWNraW5lc3M6ICR7TWF0aC5yb3VuZCh0aGlzLmZpeGVkU3RpY2tpbmVzcyl9JWApO1xuICAgIGcuZmlsbFN0eWxlKDB4ZThlZmY0LCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtMTMyLCAtMzIsIDI2NCwgMTQsIDcpO1xuICAgIGcuZmlsbFN0eWxlKDB4OGFjNGU4LCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtMTMyLCAtMzIsICgyNjQgKiB0aGlzLmZpeGVkU3RpY2tpbmVzcykgLyAxMDAsIDE0LCA3KTtcblxuICAgIHRoaXMuZml4ZWRQaXBzLmZvckVhY2goKHJld2FyZGVkLCBpKSA9PiB7XG4gICAgICBnLmZpbGxTdHlsZShyZXdhcmRlZCA/IDB4ZjVjNDUxIDogMHhkOWJmYTMsIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKC0xMjQgKyBpICogMjgsIC04LCByZXdhcmRlZCA/IDYgOiA0KTtcbiAgICB9KTtcblxuICAgIC8vIFZhcmlhYmxlIFJhdGlvIGJhciAmIHBpcHNcbiAgICB0aGlzLnNjaGVkdWxlVmFyVGV4dC5zZXRUZXh0KGBWYXJpYWJsZSBSYXRpbyBTdGlja2luZXNzOiAke01hdGgucm91bmQodGhpcy52YXJpYWJsZVN0aWNraW5lc3MpfSVgKTtcbiAgICBnLmZpbGxTdHlsZSgweGU3ZjRlYywgMSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoLTEzMiwgMzAsIDI2NCwgMTQsIDcpO1xuICAgIGcuZmlsbFN0eWxlKDB4NGE4YjY0LCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtMTMyLCAzMCwgKDI2NCAqIHRoaXMudmFyaWFibGVTdGlja2luZXNzKSAvIDEwMCwgMTQsIDcpO1xuXG4gICAgdGhpcy52YXJpYWJsZVBpcHMuZm9yRWFjaCgocmV3YXJkZWQsIGkpID0+IHtcbiAgICAgIGcuZmlsbFN0eWxlKHJld2FyZGVkID8gMHhmNWM0NTEgOiAweGQ5YmZhMywgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUoLTEyNCArIGkgKiAyOCwgNTQsIHJld2FyZGVkID8gNiA6IDQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jU3RhZ2UzVUkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhZ2UgIT09ICdzY2hlZHVsZXMnKSB7XG4gICAgICB0aGlzLnVpLnJlbmRlclN0YWdlM1BhbmVsKG51bGwpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHZpZXdTdGF0ZTogU3RhZ2UzU2NoZWR1bGVWaWV3U3RhdGUgPVxuICAgICAgdGhpcy5zY2hlZHVsZVBoYXNlID09PSAnZXhwZXJpbWVudCdcbiAgICAgICAgPyB7XG4gICAgICAgICAgICBtb2RlOiAnZXhwZXJpbWVudCcsXG4gICAgICAgICAgICBzY2hlZHVsZVR5cGU6IHRoaXMuc2NoZWR1bGVUeXBlLFxuICAgICAgICAgICAgZml4ZWRUcmlhbHM6IHRoaXMuZml4ZWRUcmlhbHMsXG4gICAgICAgICAgICB2YXJpYWJsZVRyaWFsczogdGhpcy52YXJpYWJsZVRyaWFscyxcbiAgICAgICAgICAgIGZpeGVkU3RpY2tpbmVzczogdGhpcy5maXhlZFN0aWNraW5lc3MsXG4gICAgICAgICAgICB2YXJpYWJsZVN0aWNraW5lc3M6IHRoaXMudmFyaWFibGVTdGlja2luZXNzLFxuICAgICAgICAgICAgdGVzdGluZ1BhdXNlOiB0aGlzLnRlc3RpbmdQYXVzZSxcbiAgICAgICAgICAgIHBhdXNlU3RlcDogdGhpcy5wYXVzZVN0ZXAsXG4gICAgICAgICAgICBjYW5BZHZhbmNlVG9DbGFzc3Jvb206IHRoaXMucGF1c2VDb21wbGV0ZWRcbiAgICAgICAgICB9XG4gICAgICAgIDoge1xuICAgICAgICAgICAgbW9kZTogJ2NsYXNzcm9vbScsXG4gICAgICAgICAgICBzY2hlZHVsZVR5cGU6IHRoaXMuc2NoZWR1bGVUeXBlLFxuICAgICAgICAgICAgZml4ZWRUcmlhbHM6IHRoaXMuZml4ZWRUcmlhbHMsXG4gICAgICAgICAgICB2YXJpYWJsZVRyaWFsczogdGhpcy52YXJpYWJsZVRyaWFscyxcbiAgICAgICAgICAgIGZpeGVkU3RpY2tpbmVzczogdGhpcy5maXhlZFN0aWNraW5lc3MsXG4gICAgICAgICAgICB2YXJpYWJsZVN0aWNraW5lc3M6IHRoaXMudmFyaWFibGVTdGlja2luZXNzLFxuICAgICAgICAgICAgdGVzdGluZ1BhdXNlOiBmYWxzZSxcbiAgICAgICAgICAgIHBhdXNlU3RlcDogMCxcbiAgICAgICAgICAgIGNhbkFkdmFuY2VUb0NsYXNzcm9vbTogZmFsc2UsXG4gICAgICAgICAgICBjbGFzc3Jvb21TY2VuYXJpbzogQ0xBU1NST09NX0xPT1BTW3RoaXMuY2xhc3Nyb29tSW5kZXhdLFxuICAgICAgICAgICAgY2xhc3Nyb29tSW5kZXg6IHRoaXMuY2xhc3Nyb29tSW5kZXgsXG4gICAgICAgICAgICBjbGFzc3Jvb21Ub3RhbDogQ0xBU1NST09NX0xPT1BTLmxlbmd0aFxuICAgICAgICAgIH07XG5cbiAgICB0aGlzLnVpLnJlbmRlclN0YWdlM1BhbmVsKHZpZXdTdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRQcm9tcHQoKTogeyB0YWc6IHN0cmluZzsgdGV4dDogc3RyaW5nIH0ge1xuICAgIGlmICh0aGlzLnN0YWdlID09PSAnY2xhc3NpY2FsJykge1xuICAgICAgaWYgKHRoaXMuaXNEaXN0cmFjdGVkKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgdGFnOiAnR2VudGxlIFJlZGlyZWN0aW9uJyxcbiAgICAgICAgICB0ZXh0OiAnQmFybmFieSBnb3QgZGlzdHJhY3RlZCBieSBhIHBhcGVyIGJ1dHRlcmZseSEgVGFwIFwiR3VpZGUgRm9jdXMgQmFja1wiIGdlbnRseSB0byBoZWxwIGhpbSByZWZvY3VzLidcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHRhZzogJ1R1dG9yaWFsIFx1MjAyMiBTdGVwIDEnLFxuICAgICAgICAgIHRleHQ6ICdEcmFnIChvciB0YXApIHRoZSBTaWx2ZXIgQmVsbCBvbnRvIEJhcm5hYnkgdG8gc2VlIGhvdyBoZSByZWFjdHMgdG8gYSBicmFuZC1uZXcgbmV1dHJhbCBjdWUuJ1xuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuY2xhc3NpY2FsUGFpcmluZ3MgPCAzKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgdGFnOiBgU3RhZ2UgMSBcdTIwMjIgQ2xhc3NpY2FsIFBhaXJpbmcgKCR7dGhpcy5jbGFzc2ljYWxQYWlyaW5nc30vMylgLFxuICAgICAgICAgIHRleHQ6XG4gICAgICAgICAgICB0aGlzLmJlbGxXaW5kb3dUaW1lciA+IDBcbiAgICAgICAgICAgICAgPyAnUXVpY2shIERyYWcgKG9yIHRhcCkgdGhlIFRyZWF0IEJvd2wgdG8gQmFybmFieSB3aGlsZSB0aGUgZ29sZGVuIHBhaXJpbmcgcmluZyBpcyBhY3RpdmUhJ1xuICAgICAgICAgICAgICA6ICdSaW5nIHRoZSBTaWx2ZXIgQmVsbCBmaXJzdCwgdGhlbiBxdWlja2x5IGdpdmUgQmFybmFieSBhIFRyZWF0IHRvIHBhaXIgdGhlbSB0b2dldGhlciEnXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICByZXR1cm4ge1xuICAgICAgICB0YWc6ICdTdGFnZSAxIFx1MjAyMiBDb25kaXRpb25pbmcgVGVzdCEnLFxuICAgICAgICB0ZXh0OiAnTm93IHJpbmcgdGhlIFNpbHZlciBCZWxsIEFMT05FIChubyB0cmVhdCEpIHRvIHRlc3QgaWYgQmFybmFieSBsZWFybmVkIHRoZSBhc3NvY2lhdGlvbiEnXG4gICAgICB9O1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YWdlID09PSAnb3BlcmFudCcpIHtcbiAgICAgIGNvbnN0IHNjID0gT1BFUkFOVF9TQ0VOQVJJT1NbdGhpcy5vcGVyYW50SW5kZXhdO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgdGFnOiBzYyA/IHNjLnRpdGxlIDogJ1N0YWdlIDIgXHUyMDIyIE9wZXJhbnQgQ29uZGl0aW9uaW5nJyxcbiAgICAgICAgdGV4dDogc2MgPyBzYy5nb2FsVGV4dCA6ICcnXG4gICAgICB9O1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YWdlID09PSAnc2NoZWR1bGVzJykge1xuICAgICAgaWYgKHRoaXMuc2NoZWR1bGVQaGFzZSA9PT0gJ2V4cGVyaW1lbnQnKSB7XG4gICAgICAgIGlmICh0aGlzLnRlc3RpbmdQYXVzZSkge1xuICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICB0YWc6ICdTdGFnZSAzIFx1MjAyMiBFeHRpbmN0aW9uIFJlc2lzdGFuY2UgVGVzdCcsXG4gICAgICAgICAgICB0ZXh0OiAnVGFwIFwiUHJhY3RpY2UgU2l0IFRyaWFsXCIgd2l0aCBOTyB0cmVhdHMgYW5kIHdhdGNoIGhvdyBWYXJpYWJsZSBSYXRpbyBzdGF5cyBtdWNoIHN0aWNraWVyIHRoYW4gRml4ZWQgUmF0aW8hJ1xuICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMucGF1c2VDb21wbGV0ZWQpIHtcbiAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgdGFnOiAnU3RhZ2UgMyBcdTIwMjIgRGlzY292ZXJ5IFVubG9ja2VkIScsXG4gICAgICAgICAgICB0ZXh0OiAnVmFyaWFibGUgUmF0aW8gc3RheWVkIHVsdHJhLXN0aWNreSEgVGFwIFwiQ2xhc3Nyb29tIEhhYml0IEJvYXJkIFx1MjE5MlwiIHRvIGFwcGx5IHRoaXMgdG8gcmVhbCBLXHUyMDEzMTIgcm91dGluZXMuJ1xuICAgICAgICAgIH07XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICB0YWc6ICdTdGFnZSAzIFx1MjAyMiBTY2hlZHVsZSBDYWxpYnJhdGlvbiBMYWInLFxuICAgICAgICAgIHRleHQ6ICdSdW4gYXQgbGVhc3QgMyB0cmlhbHMgb24gRml4ZWQgUmF0aW8gQU5EIDMgdHJpYWxzIG9uIFZhcmlhYmxlIFJhdGlvLCB0aGVuIHRlc3QgYSBOby1SZXdhcmQgUGF1c2UhJ1xuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgY29uc3Qgc2MgPSBDTEFTU1JPT01fTE9PUFNbdGhpcy5jbGFzc3Jvb21JbmRleF07XG4gICAgICByZXR1cm4ge1xuICAgICAgICB0YWc6IHNjID8gc2MudGl0bGUgOiAnQ2xhc3Nyb29tIEhhYml0LUxvb3AgQm9hcmQnLFxuICAgICAgICB0ZXh0OiBzYyA/IHNjLmdvYWxUZXh0IDogJydcbiAgICAgIH07XG4gICAgfVxuXG4gICAgcmV0dXJuIHsgdGFnOiAnJywgdGV4dDogJycgfTtcbiAgfVxuXG4gIHByaXZhdGUgcHVzaEh1ZFNuYXBzaG90KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51aSkgcmV0dXJuO1xuICAgIGNvbnN0IHByb21wdCA9IHRoaXMuZ2V0Q3VycmVudFByb21wdCgpO1xuICAgIGNvbnN0IHN0YWdlTnVtYmVyID1cbiAgICAgIHRoaXMuc3RhZ2UgPT09ICdjbGFzc2ljYWwnID8gMSA6IHRoaXMuc3RhZ2UgPT09ICdvcGVyYW50JyA/IDIgOiAzO1xuICAgIGNvbnN0IHN0YWdlTmFtZSA9XG4gICAgICB0aGlzLnN0YWdlID09PSAnY2xhc3NpY2FsJ1xuICAgICAgICA/ICdDbGFzc2ljYWwgTGFiJ1xuICAgICAgICA6IHRoaXMuc3RhZ2UgPT09ICdvcGVyYW50J1xuICAgICAgICAgID8gJ09wZXJhbnQgTWF0Y2gnXG4gICAgICAgICAgOiB0aGlzLnN0YWdlID09PSAnc2NoZWR1bGVzJ1xuICAgICAgICAgICAgPyB0aGlzLnNjaGVkdWxlUGhhc2UgPT09ICdleHBlcmltZW50J1xuICAgICAgICAgICAgICA/ICdTY2hlZHVsZSBMYWInXG4gICAgICAgICAgICAgIDogJ0NsYXNzcm9vbSBCb2FyZCdcbiAgICAgICAgICAgIDogJ01hc3RlciBUcmFpbmVyJztcblxuICAgIGNvbnN0IHNuYXBzaG90OiBIdWRTbmFwc2hvdCA9IHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzdGFnZTogdGhpcy5zdGFnZSxcbiAgICAgIHN0YWdlTnVtYmVyLFxuICAgICAgc3RhZ2VOYW1lLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBoYWJpdFN0cmVuZ3RoOiB0aGlzLmhhYml0U3RyZW5ndGgsXG4gICAgICBkaXN0cmFjdGlvbldlaWdodDogdGhpcy5kaXN0cmFjdGlvbldlaWdodCxcbiAgICAgIHVubG9ja2VkQ29uY2VwdHM6IEFycmF5LmZyb20odGhpcy51bmxvY2tlZENvbmNlcHRzKSxcbiAgICAgIHByb21wdFRhZzogcHJvbXB0LnRhZyxcbiAgICAgIHByb21wdFRleHQ6IHByb21wdC50ZXh0XG4gICAgfTtcbiAgICB0aGlzLnVpLnVwZGF0ZUh1ZChzbmFwc2hvdCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENsYXNzcm9vbUxvb3BTY2VuYXJpbywgQ29uY2VwdEVudHJ5LCBDb25jZXB0SWQsIE9wZXJhbnRTY2VuYXJpbyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRFbnRyeT4gPSB7XG4gIGNsYXNzaWNhbDoge1xuICAgIGlkOiAnY2xhc3NpY2FsJyxcbiAgICBiYWRnZTogJ1N0YWdlIDEgXHUyMDIyIExlYXJuaW5nIGJ5IEFzc29jaWF0aW9uJyxcbiAgICB0aXRsZTogJ0NsYXNzaWNhbCBDb25kaXRpb25pbmcnLFxuICAgIGJvZHk6ICdXaGVuIGEgbmV1dHJhbCBjdWUgKGxpa2UgYSBzaWx2ZXIgYmVsbCkgaXMgcGFpcmVkIHNldmVyYWwgdGltZXMgd2l0aCBzb21ldGhpbmcgbmF0dXJhbGx5IHdvbmRlcmZ1bCAobGlrZSBhIHRhc3R5IHRyZWF0KSwgdGhlIGJyYWluIGxpbmtzIHRoZW0gdG9nZXRoZXIuIFNvb24sIHRoZSBiZWxsIEFMT05FIHNwYXJrcyBoYXBweSBhbnRpY2lwYXRpb24hJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnSW4gcmVhbCBsaWZlLCBhIGNoZWVyZnVsIDUtbWludXRlIHRpZHktdXAgc29uZyBhdCBob21lIG9yIGEgY2FsbSBjaGltZSBpbiBjbGFzcyBiZWNvbWVzIGEgZnJpZW5kbHkgY3VlIHRoYXQgYXV0b21hdGljYWxseSBoZWxwcyBzdHVkZW50cyBmZWVsIHJlYWR5IHRvIHRyYW5zaXRpb24uJ1xuICB9LFxuICBvcGVyYW50OiB7XG4gICAgaWQ6ICdvcGVyYW50JyxcbiAgICBiYWRnZTogJ1N0YWdlIDIgXHUyMDIyIExlYXJuaW5nIGJ5IENvbnNlcXVlbmNlcycsXG4gICAgdGl0bGU6ICdPcGVyYW50IENvbmRpdGlvbmluZycsXG4gICAgYm9keTogJ1doaWxlIENsYXNzaWNhbCBDb25kaXRpb25pbmcgcGFpcnMgYXV0b21hdGljIGN1ZXMsIE9wZXJhbnQgQ29uZGl0aW9uaW5nIHNoYXBlcyB2b2x1bnRhcnkgY2hvaWNlcyEgV2hlbiBhIGhlbHBmdWwgYWN0aW9uIGxlYWRzIHRvIGEgZ29vZCBvdXRjb21lLCB0aGF0IGhhYml0IGdyb3dzIHN0cm9uZ2VyIG9uIG91ciBCYWxhbmNlIFNjYWxlIEZ1bGNydW0uJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnRXZlcnkgdGltZSB5b3UgcHJhaXNlIGVmZm9ydCwgcmVtb3ZlIGEgc3R1ZHkgZGlzdHJhY3Rpb24sIG9yIHByYWN0aWNlIGEgc3RlYWR5IHJvdXRpbmUsIHlvdSBhcmUgdXNpbmcgaHVtYW5lIE9wZXJhbnQgQ29uZGl0aW9uaW5nLidcbiAgfSxcbiAgcG9zaXRpdmVfcmVpbmY6IHtcbiAgICBpZDogJ3Bvc2l0aXZlX3JlaW5mJyxcbiAgICBiYWRnZTogJ1Rvb2wgMSBcdTIwMjIgKyBBZGQgUmV3YXJkJyxcbiAgICB0aXRsZTogJ1Bvc2l0aXZlIFJlaW5mb3JjZW1lbnQnLFxuICAgIGJvZHk6ICdcdTIwMUNQb3NpdGl2ZVx1MjAxRCBpbiBwc3ljaG9sb2d5IG1lYW5zIEFERElORyBzb21ldGhpbmcuIFBvc2l0aXZlIFJlaW5mb3JjZW1lbnQgbWVhbnMgYWRkaW5nIGEgcGxlYXNhbnQgcmV3YXJkXHUyMDE0bGlrZSBhIGRvZyBiaXNjdWl0LCB3YXJtIHByYWlzZSwgb3IgYSBzdGFyIHN0aWNrZXJcdTIwMTRyaWdodCBhZnRlciBhIGhlbHBmdWwgYmVoYXZpb3Igc28gaXQgaGFwcGVucyBtb3JlIG9mdGVuLicsXG4gICAgcmVhbFdvcmxkVGlwOlxuICAgICAgJ1NwZWNpZmljIHByYWlzZSBsaWtlIFx1MjAxQ0kgbG92ZSBob3cgY2FsbWx5IHlvdSB3YWl0ZWQhXHUyMDFEIHdvcmtzIGV2ZW4gYmV0dGVyIHRoYW4gZ2VuZXJpYyBwcmFpc2UgZm9yIGJvdGggcmVzY3VlIGRvZ3MgYW5kIEtcdTIwMTMxMiBsZWFybmVycy4nXG4gIH0sXG4gIG5lZ2F0aXZlX3JlaW5mOiB7XG4gICAgaWQ6ICduZWdhdGl2ZV9yZWluZicsXG4gICAgYmFkZ2U6ICdUb29sIDIgXHUyMDIyIFx1MjIxMiBSZW1vdmUgQW5ub3lhbmNlJyxcbiAgICB0aXRsZTogJ05lZ2F0aXZlIFJlaW5mb3JjZW1lbnQnLFxuICAgIGJvZHk6ICdcdTIwMUNOZWdhdGl2ZVx1MjAxRCBpbiBwc3ljaG9sb2d5IG1lYW5zIFNVQlRSQUNUSU5HIHNvbWV0aGluZ1x1MjAxNGp1c3QgbGlrZSBhIG1pbnVzIHNpZ24hIE5lZ2F0aXZlIFJlaW5mb3JjZW1lbnQgc3RyZW5ndGhlbnMgYSBnb29kIGhhYml0IGJ5IFJFTU9WSU5HIGFuIHVucGxlYXNhbnQgYW5ub3lhbmNlIChsaWtlIHR1cm5pbmcgb2ZmIGEgbG91ZCB2YWN1dW0gb3IgYmxvY2tpbmcgaGFsbHdheSBub2lzZSkuJyxcbiAgICBteXRoQnVzdGVyOlxuICAgICAgJ05PVCBQdW5pc2htZW50ISBQdW5pc2htZW50IHRyaWVzIHRvIHN0b3AgYSBiZWhhdmlvciBieSBhZGRpbmcgc29tZXRoaW5nIGhhcnNoLiBOZWdhdGl2ZSBSZWluZm9yY2VtZW50IGlzIGtpbmQgYW5kIGhlbHBmdWw6IGl0IFJFTU9WRVMgYW4gYW5ub3lhbmNlIHRvIG1ha2UgYSBjYWxtIGhhYml0IGZlZWwgZ3JlYXQuJyxcbiAgICByZWFsV29ybGRUaXA6XG4gICAgICAnQnVja2xpbmcgYSBzZWF0YmVsdCBzdG9wcyB0aGUgYW5ub3lpbmcgY2FyIGJlZXAsIGFuZCBwdXR0aW5nIG9uIGNvenkgaGVhZHBob25lcyByZW1vdmVzIG5vaXN5IGRpc3RyYWN0aW9ucyBkdXJpbmcgcmVhZGluZyB0aW1lISdcbiAgfSxcbiAgZXh0aW5jdGlvbjoge1xuICAgIGlkOiAnZXh0aW5jdGlvbicsXG4gICAgYmFkZ2U6ICdUb29sIDMgXHUyMDIyIFx1MjVDQiBXaXRoaG9sZCBSZXdhcmQnLFxuICAgIHRpdGxlOiAnRXh0aW5jdGlvbicsXG4gICAgYm9keTogJ1NvbWV0aW1lcyBhbiB1bmhlbHBmdWwgaGFiaXQgKGxpa2UganVtcGluZyB1cCBvbiBndWVzdHMpIGtlZXBzIGhhcHBlbmluZyBiZWNhdXNlIGl0IGFjY2lkZW50YWxseSBlYXJucyBhdHRlbnRpb24uIEV4dGluY3Rpb24gbWVhbnMgY2FsbWx5IHdpdGhob2xkaW5nIHRoYXQgcmV3YXJkXHUyMDE0bm8gc2NvbGRpbmcsIGp1c3QgcXVpZXQgcGF0aWVuY2VcdTIwMTR1bnRpbCB0aGUgaGFiaXQgZmFkZXMgYXdheS4nLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdBcyBzb29uIGFzIGFsbCBmb3VyIHBhd3MgdG91Y2ggdGhlIGZsb29yXHUyMDE0b3IgYSBzdHVkZW50IHJhaXNlcyBhIHF1aWV0IGhhbmRcdTIwMTRpbW1lZGlhdGVseSBzd2l0Y2ggYmFjayB0byB3YXJtIFBvc2l0aXZlIFJlaW5mb3JjZW1lbnQhJ1xuICB9LFxuICBzY2hlZHVsZXM6IHtcbiAgICBpZDogJ3NjaGVkdWxlcycsXG4gICAgYmFkZ2U6ICdTdGFnZSAzIFx1MjAyMiBTdGlja3kgSGFiaXQgU2NpZW5jZScsXG4gICAgdGl0bGU6ICdGaXhlZCB2cy4gVmFyaWFibGUgUmF0aW8gU2NoZWR1bGVzJyxcbiAgICBib2R5OiAnQSBGaXhlZCBSYXRpbyBzY2hlZHVsZSByZXdhcmRzIGV2ZXJ5IGV4YWN0IE50aCB0cnkgKGxpa2UgZXZlcnkgM3JkIHJlcClcdTIwMTRhbWF6aW5nIGZvciB0ZWFjaGluZyBhIGJyYW5kLW5ldyBoYWJpdCEgQSBWYXJpYWJsZSBSYXRpbyBzY2hlZHVsZSByZXdhcmRzIGFmdGVyIGEgc3VycHJpc2UgbnVtYmVyIG9mIHRyaWVzLCBtYWtpbmcgaGFiaXRzIHVsdHJhLXN0aWNreSBldmVuIHdoZW4gcmV3YXJkcyBwYXVzZS4nLFxuICAgIHJlYWxXb3JsZFRpcDpcbiAgICAgICdUZWFjaGVycyBhbmQgcGFyZW50cyBjYW4gc3RhcnQgYSBuZXcgcm91dGluZSB3aXRoIEZpeGVkIFJhdGlvIHJld2FyZHMsIHRoZW4gZ3JhZHVhbGx5IHNoaWZ0IHRvIFZhcmlhYmxlIFJhdGlvIFx1MjAxQ3N1cnByaXNlIHByYWlzZVx1MjAxRCBzbyBraWRzIHN0YXkgbW90aXZhdGVkIG9uIHRoZWlyIG93biEnXG4gIH1cbn07XG5cbmV4cG9ydCBjb25zdCBPUEVSQU5UX1NDRU5BUklPUzogT3BlcmFudFNjZW5hcmlvW10gPSBbXG4gIHtcbiAgICBpZDogJ3NpdF9jYWxtbHknLFxuICAgIHRpdGxlOiAnR29hbCAxIG9mIDQ6IENhbG0gRG9vcndheSBTaXQnLFxuICAgIHN1YmplY3RMYWJlbDogJ0Jhcm5hYnkgc2l0cyBwb2xpdGVseSBvbiBoaXMgbWF0IScsXG4gICAgZ29hbFRleHQ6ICdCYXJuYWJ5IGNob3NlIHRvIHNpdCBjYWxtbHkgYnkgdGhlIGRvb3IuIFdoaWNoIHRvb2wgc3RyZW5ndGhlbnMgdGhpcyBoZWxwZnVsIGhhYml0IGJ5IEFERElORyBzb21ldGhpbmcgcGxlYXNhbnQ/JyxcbiAgICBwcm9wRnJhbWU6IC0xLFxuICAgIGJhcm5hYnlGcmFtZTogMCxcbiAgICBjb3JyZWN0VG9vbDogJ3Bvc2l0aXZlJyxcbiAgICBzdWNjZXNzTWVzc2FnZTogJ1NwYXJrbGluZyBwcmFpc2UhIEFkZGluZyBhIGJpc2N1aXQgJiB3YXJtIHByYWlzZSBpcyBQb3NpdGl2ZSBSZWluZm9yY2VtZW50ICgrIEFkZCBSZXdhcmQpLicsXG4gICAgdW5sb2NrQ29uY2VwdDogJ3Bvc2l0aXZlX3JlaW5mJyxcbiAgICB3cm9uZ0hpbnRzOiB7XG4gICAgICBwb3NpdGl2ZTogJycsXG4gICAgICBuZWdhdGl2ZTogJ0dlbnRsZSBudWRnZTogVGhlcmUgaXMgbm8gbG91ZCBhbm5veWFuY2UgdG8gcmVtb3ZlIGhlcmVcdTIwMTR0cnkgQURESU5HIGEgcGxlYXNhbnQgcmV3YXJkIScsXG4gICAgICBleHRpbmN0aW9uOiAnR2VudGxlIG51ZGdlOiBFeHRpbmN0aW9uIGZhZGVzIG91dCB1bmhlbHBmdWwgaGFiaXRzLiBIZXJlIHdlIHdhbnQgdG8gR1JPVyBCYXJuYWJ5XHUyMDE5cyBjYWxtIHNpdCEnXG4gICAgfVxuICB9LFxuICB7XG4gICAgaWQ6ICd2YWN1dW1fcmVsaWVmJyxcbiAgICB0aXRsZTogJ0dvYWwgMiBvZiA0OiBRdWlldCBWYWN1dW0gUmVsaWVmJyxcbiAgICBzdWJqZWN0TGFiZWw6ICdBIG5vaXN5IHRveSB2YWN1dW0gaXMgYnV6emluZyBuZWFyYnkhJyxcbiAgICBnb2FsVGV4dDogJ0Jhcm5hYnkgc3RlcHMgYnJhdmVseSBvbnRvIGhpcyBjYWxtIG1hdCwgYW5kIHlvdSB0dXJuIE9GRiB0aGUgbG91ZCB2YWN1dW0gbm9pc2UuIFdoaWNoIHRvb2wgcmVtb3ZlcyBhbiBhbm5veWFuY2UgdG8gc3RyZW5ndGhlbiBoaXMgY2FsbSBtYXQgaGFiaXQ/JyxcbiAgICBwcm9wRnJhbWU6IDEsIC8vIHRveSB2YWN1dW1cbiAgICBiYXJuYWJ5RnJhbWU6IDIsXG4gICAgY29ycmVjdFRvb2w6ICduZWdhdGl2ZScsXG4gICAgc3VjY2Vzc01lc3NhZ2U6ICdTcG90IG9uISBUdXJuaW5nIG9mZiB0aGUgbm9pc3kgdmFjdXVtIFJFTU9WRVMgYW4gYW5ub3lhbmNlXHUyMDE0dGhhdCBpcyBOZWdhdGl2ZSBSZWluZm9yY2VtZW50IChuZXZlciBwdW5pc2htZW50ISkuJyxcbiAgICB1bmxvY2tDb25jZXB0OiAnbmVnYXRpdmVfcmVpbmYnLFxuICAgIHdyb25nSGludHM6IHtcbiAgICAgIHBvc2l0aXZlOiAnR2VudGxlIG51ZGdlOiBMb29rIGNsb3NlbHlcdTIwMTR3ZSBhcmUgU1VCVFJBQ1RJTkcgdGhlIGxvdWQgdmFjdXVtIG5vaXNlLCBub3QgYWRkaW5nIGEgdHJlYXQhJyxcbiAgICAgIG5lZ2F0aXZlOiAnJyxcbiAgICAgIGV4dGluY3Rpb246ICdHZW50bGUgbnVkZ2U6IFdlIGFyZW5cdTIwMTl0IGlnbm9yaW5nIGEgaGFiaXQgaGVyZVx1MjAxNHdlIGFyZSBSRU1PVklORyBhIGxvdWQgYW5ub3lhbmNlIHRvIHJld2FyZCBjYWxtIGJyYXZlcnkhJ1xuICAgIH1cbiAgfSxcbiAge1xuICAgIGlkOiAnY2FsbV9wYXdzJyxcbiAgICB0aXRsZTogJ0dvYWwgMyBvZiA0OiBGb3VyIFBhd3Mgb24gdGhlIEZsb29yJyxcbiAgICBzdWJqZWN0TGFiZWw6ICdCYXJuYWJ5IGlzIGJvdW5jaW5nIHVwIGZvciBhdHRlbnRpb24hJyxcbiAgICBnb2FsVGV4dDogJ0Jhcm5hYnkganVtcHMgdXAgZXhjaXRlZGx5IGJlY2F1c2UganVtcGluZyB1c2VkIHRvIGVhcm4gcGV0cy4gV2hpY2ggaHVtYW5lIHRvb2wgY2FsbWx5IHdpdGhob2xkcyBhdHRlbnRpb24gdW50aWwgaGlzIHBhd3MgcmV0dXJuIHRvIHRoZSBmbG9vcj8nLFxuICAgIHByb3BGcmFtZTogMCwgLy8gYnV0dGVyZmx5XG4gICAgYmFybmFieUZyYW1lOiAzLFxuICAgIGNvcnJlY3RUb29sOiAnZXh0aW5jdGlvbicsXG4gICAgc3VjY2Vzc01lc3NhZ2U6ICdLaW5kIGFuZCBjYWxtISBXaXRoaG9sZGluZyB0aGUgYWNjaWRlbnRhbCByZXdhcmQgaXMgRXh0aW5jdGlvblx1MjAxNHRoZW4gd2UgcHJhaXNlIHRoZSBtb21lbnQgYWxsIGZvdXIgcGF3cyBsYW5kIScsXG4gICAgdW5sb2NrQ29uY2VwdDogJ2V4dGluY3Rpb24nLFxuICAgIHdyb25nSGludHM6IHtcbiAgICAgIHBvc2l0aXZlOiAnR2VudGxlIG51ZGdlOiBHaXZpbmcgYSB0cmVhdCByaWdodCB3aGlsZSBoZSBqdW1wcyB3b3VsZCBhY2NpZGVudGFsbHkgc3RyZW5ndGhlbiBqdW1waW5nISBUcnkgd2l0aGhvbGRpbmcgdGhlIHJld2FyZC4nLFxuICAgICAgbmVnYXRpdmU6ICdHZW50bGUgbnVkZ2U6IFRoZXJlIGlzblx1MjAxOXQgYW4gYW5ub3lhbmNlIHRvIHR1cm4gb2ZmIGhlcmVcdTIwMTR0cnkgY2FsbWx5IHdpdGhob2xkaW5nIGF0dGVudGlvbiAoRXh0aW5jdGlvbikuJyxcbiAgICAgIGV4dGluY3Rpb246ICcnXG4gICAgfVxuICB9LFxuICB7XG4gICAgaWQ6ICdyZWFkaW5nX2hlYWRwaG9uZXMnLFxuICAgIHRpdGxlOiAnR29hbCA0IG9mIDQ6IENsYXNzcm9vbSBSZWFkaW5nIEZvY3VzJyxcbiAgICBzdWJqZWN0TGFiZWw6ICdIYWxsd2F5IGNoYXR0ZXIgbWFrZXMgcmVhZGluZyB0cmlja3khJyxcbiAgICBnb2FsVGV4dDogJ0Egc3R1ZGVudCBvcGVucyB0aGVpciBib29rIGluIHRoZSBSZWFkaW5nIENvcm5lciBhbmQgc2xpcHMgb24gY296eSBub2lzZS1jYW5jZWxpbmcgaGVhZHBob25lcyB0byBibG9jayBsb3VkIGhhbGx3YXkgY2hhdHRlci4gV2hpY2ggdG9vbCBpcyB0aGlzPycsXG4gICAgcHJvcEZyYW1lOiAyLCAvLyBib29rc1xuICAgIGJhcm5hYnlGcmFtZTogMCxcbiAgICBjb3JyZWN0VG9vbDogJ25lZ2F0aXZlJyxcbiAgICBzdWNjZXNzTWVzc2FnZTogJ0JyaWxsaWFudCByZWFsLXdvcmxkIG1hdGNoISBCbG9ja2luZyBkaXN0cmFjdGluZyBub2lzZSBSRU1PVkVTIGFuIGFubm95YW5jZVx1MjAxNGh1bWFuZSBOZWdhdGl2ZSBSZWluZm9yY2VtZW50IScsXG4gICAgdW5sb2NrQ29uY2VwdDogJ25lZ2F0aXZlX3JlaW5mJyxcbiAgICB3cm9uZ0hpbnRzOiB7XG4gICAgICBwb3NpdGl2ZTogJ0dlbnRsZSBudWRnZTogVGhlIGhlYWRwaG9uZXMgZG9uXHUyMDE5dCBhZGQgYSBwcml6ZVx1MjAxNHRoZXkgU1VCVFJBQ1QgZGlzdHJhY3RpbmcgaGFsbHdheSBub2lzZSEnLFxuICAgICAgbmVnYXRpdmU6ICcnLFxuICAgICAgZXh0aW5jdGlvbjogJ0dlbnRsZSBudWRnZTogV2Ugd2FudCB0byBzdHJlbmd0aGVuIHJlYWRpbmcgZm9jdXMgYnkgcmVtb3ZpbmcgYW4gYW5ub3lhbmNlLCBub3QgZmFkZSBvdXQgYSBoYWJpdC4nXG4gICAgfVxuICB9XG5dO1xuXG5leHBvcnQgY29uc3QgQ0xBU1NST09NX0xPT1BTOiBDbGFzc3Jvb21Mb29wU2NlbmFyaW9bXSA9IFtcbiAge1xuICAgIGlkOiAnaG9tZXdvcmtfcm91dGluZScsXG4gICAgdGl0bGU6ICdDbGFzc3Jvb20gTG9vcCAxIG9mIDM6IEhvbWV3b3JrIExhdW5jaCcsXG4gICAgc2V0dGluZzogJ0FmdGVyLVNjaG9vbCBTdHVkeSBEZXNrJyxcbiAgICBnb2FsVGV4dDogJ0EgNHRoLWdyYWRlciBpcyBidWlsZGluZyBhIGJyYW5kLW5ldyAxNS1taW51dGUgaG9tZXdvcmsgaGFiaXQgZnJvbSBzY3JhdGNoLiBXaGljaCBodW1hbmUgcmVjaXBlIGJ1aWxkcyBhIE5FVyBoYWJpdCBmYXN0ZXN0PycsXG4gICAgcHJvcEZyYW1lOiAzLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwb3NfZml4ZWQnLFxuICAgICAgICBsYWJlbDogJysgUHJhaXNlICYgU3RpY2tlciAoRml4ZWQgUmF0aW8pJyxcbiAgICAgICAgZGV0YWlsOiAnUmV3YXJkIGV2ZXJ5IGNvbXBsZXRlZCBzZXNzaW9uIGF0IGZpcnN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmZWVkYmFjazogJ1llcyEgUG9zaXRpdmUgUmVpbmZvcmNlbWVudCBvbiBhIEZpeGVkIFJhdGlvIG1ha2VzIGEgYnJhbmQtbmV3IHJvdXRpbmUgcHJlZGljdGFibGUgYW5kIGVuY291cmFnaW5nISdcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZXh0X29ubHknLFxuICAgICAgICBsYWJlbDogJ1x1MjVDQiBFeHRpbmN0aW9uIE9ubHknLFxuICAgICAgICBkZXRhaWw6ICdHaXZlIHplcm8gZmVlZGJhY2sgYWZ0ZXIgaG9tZXdvcmsnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ0dlbnRsZSBudWRnZTogRXh0aW5jdGlvbiBmYWRlcyBoYWJpdHMgYXdheSEgQSBicmFuZC1uZXcgaG9tZXdvcmsgaGFiaXQgbmVlZHMgd2FybSwgc3RlYWR5IHJlaW5mb3JjZW1lbnQgZmlyc3QuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICduZWdfdmFyJyxcbiAgICAgICAgbGFiZWw6ICdcdTIyMTIgU3VycHJpc2UgQW5ub3lhbmNlIFJlbW92YWwnLFxuICAgICAgICBkZXRhaWw6ICdPbmx5IHJlbW92ZSBub2lzZSBvbiByYW5kb20gZGF5cycsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnR2VudGxlIG51ZGdlOiBTdGFydGluZyBhIGJyYW5kLW5ldyBoYWJpdCB3b3JrcyBiZXN0IHdpdGggcHJlZGljdGFibGUgUG9zaXRpdmUgUmVpbmZvcmNlbWVudCAoRml4ZWQgUmF0aW8pLidcbiAgICAgIH1cbiAgICBdXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JlYWRpbmdfY29ybmVyJyxcbiAgICB0aXRsZTogJ0NsYXNzcm9vbSBMb29wIDIgb2YgMzogUmVhZGluZyBDb3JuZXIgRm9jdXMnLFxuICAgIHNldHRpbmc6ICdDb3p5IENsYXNzcm9vbSBSZWFkaW5nIE5vb2snLFxuICAgIGdvYWxUZXh0OiAnU3R1ZGVudHMgYWxyZWFkeSBrbm93IGhvdyB0byByZWFkIHF1aWV0bHksIGFuZCB5b3Ugd2FudCB0aGVpciByZWFkaW5nIGhhYml0IHRvIHN0YXkgVUxUUkEtU1RJQ0tZIGFsbCBzZW1lc3Rlci4gV2hhdCB3b3JrcyBiZXN0PycsXG4gICAgcHJvcEZyYW1lOiAyLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICduZWdfdnInLFxuICAgICAgICBsYWJlbDogJ1x1MjIxMiBRdWlldCBTcGFjZSArIFZhcmlhYmxlIFJhdGlvIFByYWlzZScsXG4gICAgICAgIGRldGFpbDogJ1JlbW92ZSBub2lzZSArIHN1cnByaXNlIHN0YXIgYm9va21hcmtzJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmZWVkYmFjazogJ1VsdHJhLXN0aWNreSBtYXN0ZXJ5ISBSZW1vdmluZyBub2lzZSAoTmVnYXRpdmUgUmVpbmYuKSArIHN1cnByaXNlIFZhcmlhYmxlIFJhdGlvIHByYWlzZSBrZWVwcyBmb2N1cyBzdHJvbmchJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdmaXhlZF9ldmVyeScsXG4gICAgICAgIGxhYmVsOiAnKyBDYW5keSBFdmVyeSBTaW5nbGUgUGFnZScsXG4gICAgICAgIGRldGFpbDogJ0ZpeGVkIHJld2FyZCBldmVyeSAxIHBhZ2UgZm9yZXZlcicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnR2VudGxlIG51ZGdlOiBSZXdhcmRpbmcgZXZlcnkgc2luZ2xlIHBhZ2UgZm9yZXZlciBmYWRlcyBxdWlja2x5IHRoZSBtb21lbnQgdHJlYXRzIHN0b3BcdTIwMTRWYXJpYWJsZSBSYXRpbyBzdGF5cyBzdGlja3khJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdpZ25vcmVfcmVhZGluZycsXG4gICAgICAgIGxhYmVsOiAnXHUyNUNCIEV4dGluY3Rpb24gZm9yIFJlYWRpbmcnLFxuICAgICAgICBkZXRhaWw6ICdOZXZlciBhY2tub3dsZWRnZSBxdWlldCByZWFkaW5nJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdHZW50bGUgbnVkZ2U6IEV4dGluY3Rpb24gd2Vha2VucyBhIGhhYml0LiBUcnkgY29tYmluaW5nIGEgcXVpZXQgc3BhY2Ugd2l0aCBWYXJpYWJsZSBSYXRpbyBzdXJwcmlzZSBwcmFpc2UhJ1xuICAgICAgfVxuICAgIF1cbiAgfSxcbiAge1xuICAgIGlkOiAnY2FsbV9kb3duX2Nvcm5lcicsXG4gICAgdGl0bGU6ICdDbGFzc3Jvb20gTG9vcCAzIG9mIDM6IENhbG0tRG93biBDb3JuZXInLFxuICAgIHNldHRpbmc6ICdDbGFzc3Jvb20gQ2FsbS1Eb3duIEN1c2hpb24nLFxuICAgIGdvYWxUZXh0OiAnV2hlbiBmcnVzdHJhdGVkLCBhIHN0dWRlbnQgc2hvdXRzIG91dCBmb3IgYXR0ZW50aW9uIGluc3RlYWQgb2YgdmlzaXRpbmcgdGhlIENhbG0tRG93biBDdXNoaW9uLiBXaGF0IGh1bWFuZSBsb29wIHJlc2hhcGVzIHRoaXMgaGFiaXQ/JyxcbiAgICBwcm9wRnJhbWU6IDMsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2V4dF9wbHVzX3BvcycsXG4gICAgICAgIGxhYmVsOiAnXHUyNUNCIEV4dGluY3Rpb24gZm9yIFNob3V0cyArIFByYWlzZSBDdXNoaW9uJyxcbiAgICAgICAgZGV0YWlsOiAnQ2FsbWx5IGRvblx1MjAxOXQgcmV3YXJkIHNob3V0aW5nOyBjZWxlYnJhdGUgY3VzaGlvbiB1c2UnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOiAnV29uZGVyZnVsIGh1bWFuZSBkZXNpZ24hIEV4dGluY3Rpb24gZmFkZXMgc2hvdXRpbmcgd2hpbGUgUG9zaXRpdmUgUmVpbmZvcmNlbWVudCBncm93cyBoZWFsdGh5IGNhbG0tZG93biBza2lsbHMhJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyZXdhcmRfc2hvdXQnLFxuICAgICAgICBsYWJlbDogJysgSW1tZWRpYXRlIFNwb3RsaWdodCBmb3IgU2hvdXRpbmcnLFxuICAgICAgICBkZXRhaWw6ICdHaXZlIGJpZyBhdHRlbnRpb24gZHVyaW5nIHNob3V0aW5nJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdHZW50bGUgbnVkZ2U6IEJpZyBhdHRlbnRpb24gZHVyaW5nIHNob3V0aW5nIGFjY2lkZW50YWxseSByZWluZm9yY2VzIGl0ISBUcnkgRXh0aW5jdGlvbiBmb3Igc2hvdXRzICsgUG9zaXRpdmUgcHJhaXNlIGZvciB0aGUgY3VzaGlvbi4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ZpeGVkX2JlbGwnLFxuICAgICAgICBsYWJlbDogJ1x1RDgzRFx1REQxNCBSaW5nIEJlbGwgT25seScsXG4gICAgICAgIGRldGFpbDogJ1JpbmcgYSBiZWxsIHdpdGggbm8gZm9sbG93LXVwJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdHZW50bGUgbnVkZ2U6IEEgYmVsbCBhbG9uZSBkb2Vzblx1MjAxOXQgdGVhY2ggdGhlIGNhbG0tZG93biBjaG9pY2VcdTIwMTRwYWlyIEV4dGluY3Rpb24gZm9yIHNob3V0aW5nIHdpdGggUG9zaXRpdmUgUmVpbmZvcmNlbWVudCBmb3IgdGhlIGN1c2hpb24hJ1xuICAgICAgfVxuICAgIF1cbiAgfVxuXTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgQ09OQ0VQVFMgfSBmcm9tICcuLi9jb250ZW50JztcbmltcG9ydCB0eXBlIHtcbiAgQ2xhc3Nyb29tTG9vcFNjZW5hcmlvLFxuICBDb25jZXB0SWQsXG4gIEh1ZFNuYXBzaG90LFxuICBTY2hlZHVsZVR5cGVcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFN0YWdlM1NjaGVkdWxlVmlld1N0YXRlIHtcbiAgbW9kZTogJ2V4cGVyaW1lbnQnIHwgJ2NsYXNzcm9vbSc7XG4gIHNjaGVkdWxlVHlwZTogU2NoZWR1bGVUeXBlO1xuICBmaXhlZFRyaWFsczogbnVtYmVyO1xuICB2YXJpYWJsZVRyaWFsczogbnVtYmVyO1xuICBmaXhlZFN0aWNraW5lc3M6IG51bWJlcjtcbiAgdmFyaWFibGVTdGlja2luZXNzOiBudW1iZXI7XG4gIHRlc3RpbmdQYXVzZTogYm9vbGVhbjtcbiAgcGF1c2VTdGVwOiBudW1iZXI7XG4gIGNhbkFkdmFuY2VUb0NsYXNzcm9vbTogYm9vbGVhbjtcbiAgY2xhc3Nyb29tU2NlbmFyaW8/OiBDbGFzc3Jvb21Mb29wU2NlbmFyaW87XG4gIGNsYXNzcm9vbUluZGV4PzogbnVtYmVyO1xuICBjbGFzc3Jvb21Ub3RhbD86IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIE92ZXJsYXlVSSBleHRlbmRzIEV2ZW50RW1pdHRlciB7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUb3A6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFN0YWdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdGFnZU5hbWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR3VpZGU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcHJvbXB0QmFubmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwcm9tcHRUYWc6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHByb21wdFRleHQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcmVkaXJlY3RUb2FzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdE15dGg6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRUaXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkNvbmNlcHRPazogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBndWlkZU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBndWlkZUxpc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkd1aWRlQ2xvc2U6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY29tcGxldGVNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29tcGxldGVTdW1tYXJ5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb21wbGV0ZUJhZGdlczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUGxheUFnYWluOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHN0YWdlM1BhbmVsOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHVubG9ja2VkQ29uY2VwdHM6IENvbmNlcHRJZFtdID0gW107XG4gIHByaXZhdGUgY29uY2VwdENsb3NlQ2FsbGJhY2s6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNjZW5lUmVhZHkgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcigpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5odWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgICB0aGlzLmh1ZFN0YWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFnZScpITtcbiAgICB0aGlzLmh1ZFN0YWdlTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhZ2UtbmFtZScpITtcbiAgICB0aGlzLmh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgICB0aGlzLmJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuR3VpZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnByb21wdEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9tcHQtYmFubmVyJykhO1xuICAgIHRoaXMucHJvbXB0VGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb21wdC10YWcnKSE7XG4gICAgdGhpcy5wcm9tcHRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb21wdC10ZXh0JykhO1xuICAgIHRoaXMucmVkaXJlY3RUb2FzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWRpcmVjdC10b2FzdCcpITtcblxuICAgIHRoaXMuY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gICAgdGhpcy5jb25jZXB0QmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1iYWRnZScpITtcbiAgICB0aGlzLmNvbmNlcHRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpdGxlJykhO1xuICAgIHRoaXMuY29uY2VwdEJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1ib2R5JykhO1xuICAgIHRoaXMuY29uY2VwdE15dGggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1teXRoJykhO1xuICAgIHRoaXMuY29uY2VwdFRpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpcCcpITtcbiAgICB0aGlzLmJ0bkNvbmNlcHRPayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1vaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5ndWlkZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLW1vZGFsJykhO1xuICAgIHRoaXMuZ3VpZGVMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLWxpc3QnKSE7XG4gICAgdGhpcy5idG5HdWlkZUNsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ndWlkZS1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5jb21wbGV0ZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLW1vZGFsJykhO1xuICAgIHRoaXMuY29tcGxldGVTdW1tYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLXN1bW1hcnknKSE7XG4gICAgdGhpcy5jb21wbGV0ZUJhZGdlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS1iYWRnZXMnKSE7XG4gICAgdGhpcy5idG5QbGF5QWdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuc3RhZ2UzUGFuZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhZ2UzLXBhbmVsJykhO1xuXG4gICAgLy8gRGlzYWJsZSBzdGFydCBidXR0b24gYnJpZWZseSB1bnRpbCBzY2VuZSBpcyByZWFkeVxuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSB0cnVlO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBzZXRTY2VuZVJlYWR5KHJlYWR5OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuZVJlYWR5ID0gcmVhZHk7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9ICFyZWFkeTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCB0cmlnZ2VyU3RhcnQgPSAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuc2NlbmVSZWFkeSkgcmV0dXJuO1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZFRvcC5zdHlsZS52aXNpYmlsaXR5ID0gJ3Zpc2libGUnO1xuICAgICAgdGhpcy5lbWl0KCdzdGFydC1nYW1lJyk7XG4gICAgfTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCB0cmlnZ2VyU3RhcnQpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy50aXRsZU92ZXJsYXkpIHRyaWdnZXJTdGFydCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd0b2dnbGUtbXV0ZScpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HdWlkZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWktY2xpY2snKTtcbiAgICAgIHRoaXMub3Blbkd1aWRlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkd1aWRlQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVtaXQoJ3VpLWNsaWNrJyk7XG4gICAgICB0aGlzLmd1aWRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNvbmNlcHRPay5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWktY2xpY2snKTtcbiAgICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgY29uc3QgY2IgPSB0aGlzLmNvbmNlcHRDbG9zZUNhbGxiYWNrO1xuICAgICAgdGhpcy5jb25jZXB0Q2xvc2VDYWxsYmFjayA9IG51bGw7XG4gICAgICBjYj8uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBsYXlBZ2Fpbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWktY2xpY2snKTtcbiAgICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZW1pdCgncGxheS1hZ2FpbicpO1xuICAgIH0pO1xuICB9XG5cbiAgc2V0TXV0ZWRTdGF0ZShtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgfVxuXG4gIHVwZGF0ZUh1ZChzbmFwc2hvdDogSHVkU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja2VkQ29uY2VwdHMgPSBbLi4uc25hcHNob3QudW5sb2NrZWRDb25jZXB0c107XG5cbiAgICBpZiAoc25hcHNob3Quc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaHVkVG9wLnN0eWxlLnZpc2liaWxpdHkgPSAnaGlkZGVuJztcbiAgICAgIHRoaXMucHJvbXB0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zdGFnZTNQYW5lbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcC5zdHlsZS52aXNpYmlsaXR5ID0gJ3Zpc2libGUnO1xuXG4gICAgdGhpcy5odWRTdGFnZS50ZXh0Q29udGVudCA9XG4gICAgICBzbmFwc2hvdC5zdGFnZSA9PT0gJ2NvbXBsZXRlJyA/ICdMYWIgQ29tcGxldGUnIDogYFN0YWdlICR7c25hcHNob3Quc3RhZ2VOdW1iZXJ9LzNgO1xuICAgIHRoaXMuaHVkU3RhZ2VOYW1lLnRleHRDb250ZW50ID0gc25hcHNob3Quc3RhZ2VOYW1lO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgXHUyNjA1ICR7c25hcHNob3Quc2NvcmV9YDtcblxuICAgIGlmIChzbmFwc2hvdC5wcm9tcHRUZXh0KSB7XG4gICAgICB0aGlzLnByb21wdEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucHJvbXB0VGFnLnRleHRDb250ZW50ID0gc25hcHNob3QucHJvbXB0VGFnO1xuICAgICAgdGhpcy5wcm9tcHRUZXh0LnRleHRDb250ZW50ID0gc25hcHNob3QucHJvbXB0VGV4dDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wcm9tcHRCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgc2hvd0NvbmNlcHQoY29uY2VwdElkOiBDb25jZXB0SWQsIG9uQ2xvc2U/OiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgY29uc3QgZW50cnkgPSBDT05DRVBUU1tjb25jZXB0SWRdO1xuICAgIGlmICghZW50cnkpIHtcbiAgICAgIG9uQ2xvc2U/LigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmNvbmNlcHRCYWRnZS50ZXh0Q29udGVudCA9IGVudHJ5LmJhZGdlO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gZW50cnkudGl0bGU7XG4gICAgdGhpcy5jb25jZXB0Qm9keS50ZXh0Q29udGVudCA9IGVudHJ5LmJvZHk7XG5cbiAgICBpZiAoZW50cnkubXl0aEJ1c3Rlcikge1xuICAgICAgdGhpcy5jb25jZXB0TXl0aC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY29uY2VwdE15dGguaW5uZXJIVE1MID0gYDxzdHJvbmc+SW1wb3J0YW50IE15dGgtQnVzdGVyOjwvc3Ryb25nPiAke2VudHJ5Lm15dGhCdXN0ZXJ9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb25jZXB0TXl0aC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY29uY2VwdE15dGgudGV4dENvbnRlbnQgPSAnJztcbiAgICB9XG5cbiAgICB0aGlzLmNvbmNlcHRUaXAuaW5uZXJIVE1MID0gYDxzdHJvbmc+UmVhbC1Xb3JsZCBUaXA6PC9zdHJvbmc+ICR7ZW50cnkucmVhbFdvcmxkVGlwfWA7XG4gICAgdGhpcy5jb25jZXB0Q2xvc2VDYWxsYmFjayA9IG9uQ2xvc2UgPz8gbnVsbDtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGlzTW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAoXG4gICAgICAhdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMuZ3VpZGVNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpIHx8XG4gICAgICAhdGhpcy5jb21wbGV0ZU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHxcbiAgICAgICF0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpXG4gICAgKTtcbiAgfVxuXG4gIHNob3dUb2FzdChtZXNzYWdlOiBzdHJpbmcsIGtpbmQ6ICdyZWRpcmVjdCcgfCAncHJhaXNlJyA9ICdyZWRpcmVjdCcsIGR1cmF0aW9uTXMgPSAzNDAwKTogdm9pZCB7XG4gICAgdGhpcy5yZWRpcmVjdFRvYXN0LnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLnJlZGlyZWN0VG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgncHJhaXNlJyk7XG4gICAgaWYgKGtpbmQgPT09ICdwcmFpc2UnKSB7XG4gICAgICB0aGlzLnJlZGlyZWN0VG9hc3QuY2xhc3NMaXN0LmFkZCgncHJhaXNlJyk7XG4gICAgfVxuICAgIHRoaXMucmVkaXJlY3RUb2FzdC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG5cbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgfVxuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMucmVkaXJlY3RUb2FzdC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgPSBudWxsO1xuICAgIH0sIGR1cmF0aW9uTXMpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR3VpZGUoKTogdm9pZCB7XG4gICAgdGhpcy5ndWlkZUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgaWYgKHRoaXMudW5sb2NrZWRDb25jZXB0cy5sZW5ndGggPT09IDApIHtcbiAgICAgIGNvbnN0IGVtcHR5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBlbXB0eS5jbGFzc05hbWUgPSAnZ3VpZGUtaXRlbSc7XG4gICAgICBlbXB0eS5pbm5lckhUTUwgPVxuICAgICAgICAnPGg0PlN0YXJ0IEV4cGxvcmluZyE8L2g0PjxwPkNvbXBsZXRlIGxhYiBhY3Rpdml0aWVzIHRvIHVubG9jayBwbGFpbi1sYW5ndWFnZSBjb25kaXRpb25pbmcgY2FyZHMgaGVyZS48L3A+JztcbiAgICAgIHRoaXMuZ3VpZGVMaXN0LmFwcGVuZENoaWxkKGVtcHR5KTtcbiAgICB9IGVsc2Uge1xuICAgICAgZm9yIChjb25zdCBpZCBvZiB0aGlzLnVubG9ja2VkQ29uY2VwdHMpIHtcbiAgICAgICAgY29uc3QgYyA9IENPTkNFUFRTW2lkXTtcbiAgICAgICAgY29uc3QgZGl2ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIGRpdi5jbGFzc05hbWUgPSAnZ3VpZGUtaXRlbSc7XG4gICAgICAgIGRpdi5pbm5lckhUTUwgPSBgPGg0PiR7Yy50aXRsZX08L2g0PjxwPiR7Yy5ib2R5fTwvcD5gO1xuICAgICAgICB0aGlzLmd1aWRlTGlzdC5hcHBlbmRDaGlsZChkaXYpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmd1aWRlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICByZW5kZXJTdGFnZTNQYW5lbChzdGF0ZTogU3RhZ2UzU2NoZWR1bGVWaWV3U3RhdGUgfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKCFzdGF0ZSkge1xuICAgICAgdGhpcy5zdGFnZTNQYW5lbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3RhZ2UzUGFuZWwuaW5uZXJIVE1MID0gJyc7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5zdGFnZTNQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN0YWdlM1BhbmVsLmlubmVySFRNTCA9ICcnO1xuXG4gICAgaWYgKHN0YXRlLm1vZGUgPT09ICdleHBlcmltZW50Jykge1xuICAgICAgY29uc3QgdG9wUm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICB0b3BSb3cuY2xhc3NOYW1lID0gJ3N0YWdlMy1yb3cnO1xuXG4gICAgICBjb25zdCBidG5GaXhlZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuRml4ZWQudHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuRml4ZWQuY2xhc3NOYW1lID0gYGNob2ljZS1idG4gJHtzdGF0ZS5zY2hlZHVsZVR5cGUgPT09ICdmaXhlZCcgPyAnYWN0aXZlJyA6ICcnfWA7XG4gICAgICBidG5GaXhlZC50ZXh0Q29udGVudCA9IGBGaXhlZCBSYXRpbyAoRXZlcnkgMykgXHUyMDIyICR7c3RhdGUuZml4ZWRUcmlhbHN9LzZgO1xuICAgICAgYnRuRml4ZWQuZGlzYWJsZWQgPSBzdGF0ZS50ZXN0aW5nUGF1c2U7XG4gICAgICBidG5GaXhlZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuZW1pdCgnc2NoZWR1bGUtc2VsZWN0JywgJ2ZpeGVkJykpO1xuXG4gICAgICBjb25zdCBidG5WYXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0blZhci50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG5WYXIuY2xhc3NOYW1lID0gYGNob2ljZS1idG4gJHtzdGF0ZS5zY2hlZHVsZVR5cGUgPT09ICd2YXJpYWJsZScgPyAnYWN0aXZlJyA6ICcnfWA7XG4gICAgICBidG5WYXIudGV4dENvbnRlbnQgPSBgVmFyaWFibGUgUmF0aW8gKFN1cnByaXNlISkgXHUyMDIyICR7c3RhdGUudmFyaWFibGVUcmlhbHN9LzZgO1xuICAgICAgYnRuVmFyLmRpc2FibGVkID0gc3RhdGUudGVzdGluZ1BhdXNlO1xuICAgICAgYnRuVmFyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5lbWl0KCdzY2hlZHVsZS1zZWxlY3QnLCAndmFyaWFibGUnKSk7XG5cbiAgICAgIHRvcFJvdy5hcHBlbmQoYnRuRml4ZWQsIGJ0blZhcik7XG5cbiAgICAgIGNvbnN0IGFjdGlvblJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgYWN0aW9uUm93LmNsYXNzTmFtZSA9ICdzdGFnZTMtcm93JztcblxuICAgICAgY29uc3QgYnRuVHJpYWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0blRyaWFsLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0blRyaWFsLmNsYXNzTmFtZSA9ICdjaG9pY2UtYnRuIHByaW1hcnknO1xuICAgICAgYnRuVHJpYWwudGV4dENvbnRlbnQgPSBzdGF0ZS50ZXN0aW5nUGF1c2VcbiAgICAgICAgPyBgUGF1c2UgU3RlcCAke3N0YXRlLnBhdXNlU3RlcH0vMyAoTm8gVHJlYXQpYFxuICAgICAgICA6ICdcdUQ4M0RcdURDM0UgUHJhY3RpY2UgU2l0IFRyaWFsJztcbiAgICAgIGJ0blRyaWFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5lbWl0KCdzY2hlZHVsZS10cmlhbCcpKTtcbiAgICAgIGFjdGlvblJvdy5hcHBlbmRDaGlsZChidG5UcmlhbCk7XG5cbiAgICAgIGNvbnN0IGJvdGhSZWFkeSA9IHN0YXRlLmZpeGVkVHJpYWxzID49IDMgJiYgc3RhdGUudmFyaWFibGVUcmlhbHMgPj0gMztcbiAgICAgIGlmIChib3RoUmVhZHkgJiYgIXN0YXRlLnRlc3RpbmdQYXVzZSAmJiAhc3RhdGUuY2FuQWR2YW5jZVRvQ2xhc3Nyb29tKSB7XG4gICAgICAgIGNvbnN0IGJ0blBhdXNlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0blBhdXNlLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgYnRuUGF1c2UuY2xhc3NOYW1lID0gJ2Nob2ljZS1idG4gY29yYWwnO1xuICAgICAgICBidG5QYXVzZS50ZXh0Q29udGVudCA9ICdcdTIzRjggVGVzdCBOby1SZXdhcmQgUGF1c2UhJztcbiAgICAgICAgYnRuUGF1c2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmVtaXQoJ3NjaGVkdWxlLXBhdXNlLXRlc3QnKSk7XG4gICAgICAgIGFjdGlvblJvdy5hcHBlbmRDaGlsZChidG5QYXVzZSk7XG4gICAgICB9XG5cbiAgICAgIGlmIChzdGF0ZS5jYW5BZHZhbmNlVG9DbGFzc3Jvb20pIHtcbiAgICAgICAgY29uc3QgYnRuTmV4dCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG5OZXh0LnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgYnRuTmV4dC5jbGFzc05hbWUgPSAnY2hvaWNlLWJ0biBza3knO1xuICAgICAgICBidG5OZXh0LnRleHRDb250ZW50ID0gJ1x1RDgzQ1x1REZFQiBDbGFzc3Jvb20gSGFiaXQgQm9hcmQgXHUyMTkyJztcbiAgICAgICAgYnRuTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuZW1pdCgnZW50ZXItY2xhc3Nyb29tLWJvYXJkJykpO1xuICAgICAgICBhY3Rpb25Sb3cuYXBwZW5kQ2hpbGQoYnRuTmV4dCk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuc3RhZ2UzUGFuZWwuYXBwZW5kKHRvcFJvdywgYWN0aW9uUm93KTtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLm1vZGUgPT09ICdjbGFzc3Jvb20nICYmIHN0YXRlLmNsYXNzcm9vbVNjZW5hcmlvKSB7XG4gICAgICBjb25zdCBzY2VuYXJpbyA9IHN0YXRlLmNsYXNzcm9vbVNjZW5hcmlvO1xuICAgICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICByb3cuY2xhc3NOYW1lID0gJ3N0YWdlMy1yb3cnO1xuXG4gICAgICBmb3IgKGNvbnN0IG9wdCBvZiBzY2VuYXJpby5vcHRpb25zKSB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2Nob2ljZS1idG4nO1xuICAgICAgICBidG4uaW5uZXJIVE1MID0gYDxkaXY+JHtvcHQubGFiZWx9PC9kaXY+PGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2ZvbnQtd2VpZ2h0OjQwMDtvcGFjaXR5OjAuODU7XCI+JHtvcHQuZGV0YWlsfTwvZGl2PmA7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuZW1pdCgnY2xhc3Nyb29tLWNob2ljZScsIG9wdC5pZCkpO1xuICAgICAgICByb3cuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3RhZ2UzUGFuZWwuYXBwZW5kQ2hpbGQocm93KTtcbiAgICB9XG4gIH1cblxuICBzaG93Q29tcGxldGlvbihzY29yZTogbnVtYmVyLCB1bmxvY2tlZDogQ29uY2VwdElkW10pOiB2b2lkIHtcbiAgICB0aGlzLnN0YWdlM1BhbmVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucHJvbXB0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29tcGxldGVTdW1tYXJ5LnRleHRDb250ZW50ID0gYFlvdSBlYXJuZWQgXHUyNjA1ICR7c2NvcmV9IEhhYml0IFN0YXJzIGhlbHBpbmcgQmFybmFieSBhbmQgZGVzaWduaW5nIGh1bWFuZSBjbGFzc3Jvb20gaGFiaXQgbG9vcHMhYDtcbiAgICB0aGlzLmNvbXBsZXRlQmFkZ2VzLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaWQgb2YgdW5sb2NrZWQpIHtcbiAgICAgIGNvbnN0IHRhZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHRhZy5jbGFzc05hbWUgPSAnbWluaS10YWcnO1xuICAgICAgdGFnLnRleHRDb250ZW50ID0gYFx1MjcxMyAke0NPTkNFUFRTW2lkXS50aXRsZX1gO1xuICAgICAgdGhpcy5jb21wbGV0ZUJhZGdlcy5hcHBlbmRDaGlsZCh0YWcpO1xuICAgIH1cbiAgICB0aGlzLmNvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztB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QyxTQUF1QjtBQUMvQyxlQUFTLHFCQUFxQixJQUFJO0FBQUEsSUFDcEMsQ0FBQztBQUVELE9BQUcsR0FBRyxrQkFBa0IsTUFBTTtBQUM1QixlQUFTLG9CQUFvQjtBQUFBLElBQy9CLENBQUM7QUFFRCxPQUFHLEdBQUcsdUJBQXVCLE1BQU07QUFDakMsZUFBUyx3QkFBd0I7QUFBQSxJQUNuQyxDQUFDO0FBRUQsT0FBRyxHQUFHLHlCQUF5QixNQUFNO0FBQ25DLGVBQVMsb0JBQW9CO0FBQUEsSUFDL0IsQ0FBQztBQUVELE9BQUcsR0FBRyxvQkFBb0IsQ0FBQyxhQUFxQjtBQUM5QyxlQUFTLHNCQUFzQixRQUFRO0FBQUEsSUFDekMsQ0FBQztBQUdELFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTztBQUFBLFVBQ0wsUUFBUSxTQUFTO0FBQUEsVUFDakIsT0FBTyxTQUFTO0FBQUEsVUFDaEIsT0FBTyxTQUFTO0FBQUEsVUFDaEIsT0FBTztBQUFBLFVBQ1AsZUFBZSxLQUFLLE1BQU0sU0FBUyxhQUFhO0FBQUEsVUFDaEQsbUJBQW1CLEtBQUssTUFBTSxTQUFTLGlCQUFpQjtBQUFBLFVBQ3hELGNBQWMsU0FBUztBQUFBLFVBQ3ZCLG1CQUFtQixTQUFTO0FBQUEsVUFDNUIsY0FBYyxTQUFTO0FBQUEsVUFDdkIsZUFBZSxTQUFTO0FBQUEsVUFDeEIsUUFBUTtBQUFBLFlBQ04sR0FBRyxLQUFLLE1BQU0sU0FBUyxPQUFPLFFBQVEsU0FBUyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQUEsWUFDcEUsR0FBRyxLQUFLLE1BQU0sU0FBUyxPQUFPLFNBQVMsU0FBUyxNQUFNLFNBQVMsSUFBSSxHQUFHO0FBQUEsVUFDeEU7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixtQkFBUyxlQUFlLEVBQUU7QUFBQSxRQUM1QjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixhQUFLLE1BQU0sTUFBTSxVQUFVO0FBQUEsTUFDN0I7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxVQUFVO0FBQUEsTUFDOUI7QUFBQSxNQUNBLFlBQVk7QUFDVixpQkFBUyxhQUFhO0FBQUEsTUFDeEI7QUFBQSxNQUNBLFlBQVksT0FBaUI7QUFDM0IsaUJBQVMsWUFBWSxLQUFLO0FBQUEsTUFDNUI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiXQp9Cg==
