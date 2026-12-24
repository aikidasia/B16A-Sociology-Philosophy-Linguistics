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

  // ../tmp/pf-build-phaser-shim-3mRDPZ/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-3mRDPZ/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/studioAudio.ts
  var TRACKS = {
    bgm: "assets/audio/studio_bgm.mp3",
    click: "assets/audio/click.wav",
    deskOpen: "assets/audio/desk_open.wav",
    sliderTick: "assets/audio/slider_tick.wav",
    success: "assets/audio/success.wav",
    unlock: "assets/audio/unlock.wav",
    alert: "assets/audio/alert.wav",
    roundUp: "assets/audio/round_up.wav"
  };
  var StudioAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "civic_truth_lab_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async unlockAndStart() {
      this.audio.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.audio.load(TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.55, jitter: 0.04 });
    }
    playDeskOpen() {
      this.audio.playSfx("deskOpen", { volume: 0.62 });
    }
    playSliderTick() {
      this.audio.playSfx("sliderTick", { volume: 0.3, minGapMs: 70 });
    }
    playSuccess() {
      this.audio.playSfx("success", { volume: 0.72 });
    }
    playUnlock() {
      this.audio.playSfx("unlock", { volume: 0.72 });
    }
    playAlert() {
      this.audio.playSfx("alert", { volume: 0.65 });
    }
    playRoundUp() {
      this.audio.playSfx("roundUp", { volume: 0.75 });
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/content.ts
  var DESK_META = {
    psych: {
      name: "Psychology Desk",
      shortName: "Psychology",
      discipline: "Cognitive Framing",
      colorHex: "#f59e0b",
      colorNum: 16096779,
      icon: "\u{1F9E0}"
    },
    media: {
      name: "Media Literacy Desk",
      shortName: "Media Audit",
      discipline: "Misinformation Audit",
      colorHex: "#22d3ee",
      colorNum: 2282478,
      icon: "\u{1F50D}"
    },
    ethics: {
      name: "Philosophy & Ethics Desk",
      shortName: "Ethics",
      discipline: "Veil of Ignorance",
      colorHex: "#c084fc",
      colorNum: 12616956,
      icon: "\u2696\uFE0F"
    },
    ling: {
      name: "Linguistics & Sociology Desk",
      shortName: "Linguistics",
      discipline: "Jargon & Outreach",
      colorHex: "#34d399",
      colorNum: 3462041,
      icon: "\u{1F310}"
    }
  };
  var TUTORIAL_STEPS = [
    {
      id: 0,
      title: "Welcome to Civic Truth Lab",
      body: "You are Metrovale\u2019s Civic Humanities Director. Our city is voting on Measure T-7: adding electric shuttles and AI-managed bus lanes. Your mission is to help every resident make a calm, well-informed choice."
    },
    {
      id: 1,
      title: "Watch the City\u2019s Vital Meters",
      body: "At the top, track Public Trust (raise it high!), Polarization (lower it so neighbors listen instead of arguing), and Voter Readiness (fills as you finish all 4 desks across 4 campaign rounds)."
    },
    {
      id: 2,
      title: "Four Interconnected Humanities Desks",
      body: "Around the central City Holo-Table sit four glowing stations: Media Audit (cyan), Psychology (amber), Ethics (violet), and Linguistics (emerald). Each desk unlocks a real-world Policy Brief when completed."
    },
    {
      id: 3,
      title: "Your First Assignment: Psychology Desk",
      body: "Click or tap the glowing amber Psychology Desk (top-right on the studio floor, or in the bottom dock) to reframe an alarming transit rumor into calm, evidence-based language!",
      highlightDesk: "psych",
      actionRequired: true
    }
  ];
  var CONCEPT_GUIDES = {
    psych: {
      id: "concept_psych",
      desk: "psych",
      kicker: "New Concept \xB7 Psychology",
      title: "What Is Cognitive Framing?",
      plainDefinition: 'Cognitive framing is how the exact same fact feels totally different depending on the words and emotions wrapped around it. Alarmist or "us-vs-them" framing triggers fear and anger, making people stop listening.',
      realWorldExample: 'Everyday example: Saying "90% of buses arrive on time" feels reassuring, while "1 in 10 buses fails you every day!" uses the same math to spark outrage. Use the sliders to find a calm, honest, community-minded tone.',
      ctaLabel: "Got it \u2014 Open Psychology Desk"
    },
    media: {
      id: "concept_media",
      desk: "media",
      kicker: "New Concept \xB7 Media Literacy",
      title: "What Is Algorithmic Amplification?",
      plainDefinition: "Social media algorithms promote posts that get fast, emotional reactions\u2014even if the post uses cherry-picked numbers, missing sources, or automated bot accounts to look more popular than it really is.",
      realWorldExample: "Everyday example: A video shared 40,000 times in 10 minutes might be boosted by coordinated bots or a cropped chart. Auditing the tactics and adding primary sources helps voters see the full picture.",
      ctaLabel: "Got it \u2014 Open Media Audit Desk"
    },
    ethics: {
      id: "concept_ethics",
      desk: "ethics",
      kicker: "New Concept \xB7 Philosophy & Ethics",
      title: "What Is the Veil of Ignorance?",
      plainDefinition: "Proposed by philosopher John Rawls, the Veil of Ignorance is a fairness test: imagine designing city rules without knowing your own age, income, job, or ability. You would naturally make sure every group is treated fairly!",
      realWorldExample: "Everyday example: If you didn\u2019t know whether you\u2019d be a wheelchair rider, a senior on a fixed income, or a busy commuter, you\u2019d add accessibility and fare-cap clauses before approving a new transit rule.",
      ctaLabel: "Got it \u2014 Open Ethics Desk"
    },
    ling: {
      id: "concept_ling",
      desk: "ling",
      kicker: "New Concept \xB7 Linguistics & Sociology",
      title: "Why Translate Legal Jargon?",
      plainDefinition: "Jargon is specialized legal or technical wording that only experts easily understand. When ballot measures are packed with jargon or printed in only one language, whole neighborhoods get left out of democracy.",
      realWorldExample: 'Everyday example: Replacing "municipal right-of-way preemption" with "giving buses a clear green-light lane" lets students, parents, and multilingual families vote with confidence.',
      ctaLabel: "Got it \u2014 Open Linguistics Desk"
    }
  };
  var ROUNDS = [
    // ================= ROUND 1 =================
    {
      index: 0,
      badge: "Round 1 of 4",
      title: "Rumors on the Bus Line",
      cityPulse: "Measure T-7 was just announced. Flyers and viral posts are already heating up neighborhood group chats.",
      psych: {
        id: "r1_psych",
        roundIndex: 0,
        title: "Reframe the Downtown Shuttle Flyer",
        sourceLabel: "Viral Neighborhood Flyer",
        originalQuote: '"WARNING: City Hall\u2019s robot buses will DESTROY neighborhood parking and trap commuters in endless gridlock while downtown elites laugh!"',
        slider1Label: ["Alarmist / Fear", "Evidence-Based / Calm"],
        slider2Label: ["Us-vs-Them", "Shared Community"],
        target1: [68, 92],
        target2: [68, 95],
        previews: {
          low: '"WARNING: Robot buses will wreck your street parking while downtown planners ignore working families!"',
          mid: '"Measure T-7 adds electric shuttles on 3 corridors, though some drivers worry about losing curbside spots."',
          balanced: '"Measure T-7 proposes electric shuttles on 3 busy corridors to cut commute times by 18%, while keeping 94% of residential parking and adding public review."'
        },
        successNote: 'Replacing fear triggers and "us-vs-them" blame with concrete data (18% faster commutes, 94% parking kept) lowers defensiveness and invites real conversation.',
        brief: {
          id: "brief_r1_psych",
          roundIndex: 0,
          desk: "psych",
          title: "Debiasing Loss-Aversion Framing",
          summary: "People react twice as strongly to feared losses as to equal gains. Presenting clear facts alongside shared community goals keeps civic debates constructive.",
          keyTerm: "Cognitive Framing",
          keyDefinition: "Shaping how an audience interprets facts through word choice, emotional tone, and perspective."
        }
      },
      media: {
        id: "r1_media",
        roundIndex: 0,
        title: 'Audit the "Empty Bus" Viral Video',
        handle: "@MetroAlertNow \xB7 42.8K shares in 11 mins",
        viralStat: "\u26A1 Bot-like share spike detected",
        postBody: '"PROOF Measure T-7 is a total waste! Look at this brand-new electric bus with ZERO passengers on Oak Ave! No source needed\u2014just use your eyes! #CancelT7"',
        tactics: [
          { id: "cherry", label: "Cherry-Picked Snapshot (filmed at 5:15 AM test run)", isPresent: true },
          { id: "bots", label: "Bot Amplification (42.8K shares in 11 mins)", isPresent: true },
          { id: "nosource", label: "Missing Primary Source / Timestamp", isPresent: true },
          { id: "satire", label: "Labeled Comedy Satire", isPresent: false }
        ],
        actions: [
          {
            id: "ignore",
            label: "Leave it alone \u2014 people will figure it out",
            isBest: false,
            feedback: "Unchecked viral clips spread 6\xD7 faster than corrections. Adding verified context early helps voters."
          },
          {
            id: "context",
            label: "Attach Transit Log Timestamp & Flag Bot Spike",
            isBest: true,
            feedback: "Spot on! Showing the 5:15 AM pre-service safety test log and flagging coordinated bot shares restores clarity without attacking viewers."
          },
          {
            id: "delete_all",
            label: "Post an angry reply calling sharers gullible",
            isBest: false,
            feedback: "Shaming people increases polarization and makes them double down instead of checking the facts."
          }
        ],
        explanation: "The clip was filmed during a 5:15 AM driver safety test before passenger service began, then boosted by automated accounts.",
        brief: {
          id: "brief_r1_media",
          roundIndex: 0,
          desk: "media",
          title: "Spotting Out-of-Context Media",
          summary: "Always check when and where a viral clip was recorded, and watch for unnatural sharing spikes driven by automated accounts.",
          keyTerm: "Algorithmic Amplification",
          keyDefinition: "When platform ranking systems rapidly push high-outrage posts to huge audiences."
        }
      },
      ethics: {
        id: "r1_ethics",
        roundIndex: 0,
        title: "Fairness Test: Express Shuttle Stops",
        proposedRule: "Draft Rule 1A: Place new AI-routed electric shuttle stops only in high-fare downtown tech zones to pay off costs faster.",
        residents: [
          { id: "commuter", name: "Maya \xB7 Commuter", role: "Downtown office worker", baseImpact: "fair", baseNote: "Fast ride to work." },
          { id: "senior", name: "Mr. Alvarez \xB7 Senior", role: "Eastside retired teacher", baseImpact: "excluded", baseNote: "No shuttle stop near clinic." },
          { id: "student", name: "Devon \xB7 High Schooler", role: "Southside student", baseImpact: "strained", baseNote: "Must transfer twice to school." },
          { id: "wheelchair", name: "Priya \xB7 Accessibility Rider", role: "Uses power wheelchair", baseImpact: "excluded", baseNote: "Old buses lack level boarding." }
        ],
        clauses: [
          {
            id: "c_clinic",
            label: "Add Eastside Clinic & School Loop",
            description: "Guarantees stops at community clinics and public schools in every ward.",
            helps: { senior: "fair", student: "fair" },
            isRecommended: true
          },
          {
            id: "c_level",
            label: "Mandate Level-Boarding Ramps on All Shuttles",
            description: "Every new vehicle includes automated low-floor ramps and audio stop announcements.",
            helps: { wheelchair: "fair" },
            isRecommended: true
          },
          {
            id: "c_vip",
            label: "Offer Priority Wi-Fi for Express Pass Holders",
            description: "Adds faster Wi-Fi for premium monthly subscribers.",
            helps: { commuter: "fair" },
            isRecommended: false
          }
        ],
        maxClauses: 2,
        successNote: "Under the Veil of Ignorance, you protected seniors, students, and riders with disabilities\u2014not just the highest-paying downtown commuters!",
        brief: {
          id: "brief_r1_ethics",
          roundIndex: 0,
          desk: "ethics",
          title: "Applying the Veil of Ignorance",
          summary: "Testing a transit map without knowing which neighborhood you live in quickly reveals service gaps affecting seniors, students, and riders with disabilities.",
          keyTerm: "Veil of Ignorance",
          keyDefinition: "A philosophical thought experiment for designing fair rules without knowing your own place in society."
        }
      },
      ling: {
        id: "r1_ling",
        roundIndex: 0,
        title: "Translate the Shuttle Launch Clause",
        clauseParts: [
          "Measure T-7 authorizes ",
          { jargonId: "j1" },
          " along main avenues and provides ",
          { jargonId: "j2" },
          " for qualifying households."
        ],
        jargonItems: [
          {
            id: "j1",
            term: "municipal right-of-way preemption",
            options: [
              { id: "a", text: "green-light priority lanes for buses and shuttles", isClear: true },
              { id: "b", text: "statutory vehicular corridor exclusivity", isClear: false },
              { id: "c", text: "banning all family cars from the city", isClear: false }
            ]
          },
          {
            id: "j2",
            term: "means-tested fare-abatement subsidies",
            options: [
              { id: "a", text: "discounted bus passes for lower-income families", isClear: true },
              { id: "b", text: "fiscal revenue redistribution credits", isClear: false },
              { id: "c", text: "extra taxes on bus riders", isClear: false }
            ]
          }
        ],
        outreachChannels: [
          { id: "es", label: "Spanish & Mandarin Printed Guides", recommended: true },
          { id: "audio", label: "Large-Print & Audio Library Editions", recommended: true },
          { id: "pdf", label: "Legal-Only 80-Page PDF", recommended: false }
        ],
        successNote: "Clear everyday wording plus multilingual and audio guides ensure parents, students, and seniors all understand what Measure T-7 actually does!",
        brief: {
          id: "brief_r1_ling",
          roundIndex: 0,
          desk: "ling",
          title: "Plain Language Builds Civic Access",
          summary: "Replacing dense legal phrases with accurate everyday words\u2014and sharing them in community languages\u2014turns confusing ballots into informed votes.",
          keyTerm: "Legal Jargon",
          keyDefinition: "Technical legal phrasing that can unintentionally exclude everyday readers from civic decisions."
        }
      }
    },
    // ================= ROUND 2 =================
    {
      index: 1,
      badge: "Round 2 of 4",
      title: "Viral Feeds & Algorithm Waves",
      cityPulse: "A manipulated budget chart is trending online, and neighborhood groups are blaming each other over bus lane funding.",
      psych: {
        id: "r2_psych",
        roundIndex: 1,
        title: "Reframe the Tax-Split Radio Script",
        sourceLabel: "Talk-Radio Call-In Script",
        originalQuote: '"Suburban families are getting ROBBED blind to pay for shiny tech toys that only downtown hipsters will ever ride!"',
        slider1Label: ["Outrage / Blame", "Calm / Fact-Checked"],
        slider2Label: ["Suburb vs. City", "One Connected Metro"],
        target1: [70, 95],
        target2: [70, 95],
        previews: {
          low: '"Suburban taxpayers are being forced to fund downtown tech toys they will never use!"',
          mid: '"Measure T-7 uses a shared regional fund, though people disagree about which neighborhoods benefit first."',
          balanced: '"Measure T-7 invests across all 5 wards\u2014linking suburban park-and-ride hubs to downtown jobs and hospitals\u2014with an independent public budget tracker."'
        },
        successNote: 'Moving from regional rivalry ("suburbs vs. downtown") to shared benefits ("all 5 wards connected") reduces group polarization.',
        brief: {
          id: "brief_r2_psych",
          roundIndex: 1,
          desk: "psych",
          title: "Overcoming In-Group vs. Out-Group Bias",
          summary: 'Social psychology shows that framing a policy as "us vs. them" hardens tribal divides. Highlighting shared neighborhood goals builds cooperation.',
          keyTerm: "In-Group Bias",
          keyDefinition: "The tendency to favor people we see as part of our own group while viewing outsiders with suspicion."
        }
      },
      media: {
        id: "r2_media",
        roundIndex: 1,
        title: "Audit the Truncated Budget Graph",
        handle: "@CivicWatchDaily \xB7 19.4K reposts",
        viralStat: "\u{1F4CA} Altered Y-axis detected",
        postBody: '"SHOCKING: Bus maintenance costs SKYROCKETED 500% after electric pilots! (Graph Y-axis starts at $9.8M and ends at $10.0M\u2014making a 2% rise look like a cliff!)"',
        tactics: [
          { id: "axis", label: "Misleading Truncated Y-Axis Chart", isPresent: true },
          { id: "exag", label: 'Sensationalized Headline ("500% Skyrocket")', isPresent: true },
          { id: "peer", label: "Peer-Reviewed Independent Audit", isPresent: false }
        ],
        actions: [
          {
            id: "rechart",
            label: "Publish Zero-Baseline Chart & Full City Ledger",
            isBest: true,
            feedback: "Great media literacy! Showing the honest 0-to-$12M axis reveals the actual 2% seasonal change clearly."
          },
          {
            id: "hide",
            label: "Block everyone who shared the chart",
            isBest: false,
            feedback: "Blocking viewers without showing the accurate chart fuels suspicion instead of teaching chart literacy."
          }
        ],
        explanation: "Cropping a graph\u2019s vertical axis is a classic visual trick that makes tiny differences look dramatic.",
        brief: {
          id: "brief_r2_media",
          roundIndex: 1,
          desk: "media",
          title: "Visual Literacy & Truncated Axes",
          summary: "Always inspect the numbers on a chart\u2019s vertical axis. A cropped baseline can turn a 2% shift into a scary-looking cliff.",
          keyTerm: "Truncated Axis",
          keyDefinition: "Starting a graph above zero to visually exaggerate small changes in data."
        }
      },
      ethics: {
        id: "r2_ethics",
        roundIndex: 1,
        title: "Fairness Test: Night-Shift AI Routing",
        proposedRule: "Draft Rule 2B: Let the AI shut off low-ridership bus routes after 9 PM automatically to save electricity.",
        residents: [
          { id: "commuter", name: "Maya \xB7 Commuter", role: "9-to-5 office schedule", baseImpact: "fair", baseNote: "Already home by 6 PM." },
          { id: "gig", name: "Carlos \xB7 Night-Shift Nurse & Gig Worker", role: "Hospital shift ends at 11 PM", baseImpact: "excluded", baseNote: "Stranded without safe late ride." },
          { id: "student", name: "Devon \xB7 Evening Study", role: "Library & evening shift", baseImpact: "strained", baseNote: "Long dark walk home." },
          { id: "senior", name: "Mr. Alvarez \xB7 Senior", role: "Evening family dinners", baseImpact: "strained", baseNote: "Limited safe evening mobility." }
        ],
        clauses: [
          {
            id: "c_ondemand",
            label: "Guarantee On-Demand Micro-Shuttles After 9 PM",
            description: "Replaces empty large buses with smaller electric vans that still serve every late-night stop within 12 minutes.",
            helps: { gig: "fair", student: "fair", senior: "fair" },
            isRecommended: true
          },
          {
            id: "c_cutoff",
            label: "Save Energy by Ending Service at 8:30 PM",
            description: "Cuts power bills slightly but leaves late workers without transit.",
            helps: {},
            isRecommended: false
          }
        ],
        maxClauses: 1,
        successNote: "Smart ethical engineering! On-demand electric micro-shuttles save energy *and* keep night-shift workers, students, and seniors safely connected.",
        brief: {
          id: "brief_r2_ethics",
          roundIndex: 1,
          desk: "ethics",
          title: "Protecting Essential Night-Shift Riders",
          summary: "Pure efficiency algorithms often overlook small groups with vital needs. Ethical policy pairs energy savings with universal late-night access.",
          keyTerm: "Algorithmic Equity",
          keyDefinition: "Ensuring automated systems serve all community members fairly, not only the largest or wealthiest groups."
        }
      },
      ling: {
        id: "r2_ling",
        roundIndex: 1,
        title: "Translate the AI Data Privacy Notice",
        clauseParts: [
          "Shuttle sensors use ",
          { jargonId: "j1" },
          " and enforce ",
          { jargonId: "j2" },
          " so riders stay protected."
        ],
        jargonItems: [
          {
            id: "j1",
            term: "anonymized edge-telemetry aggregation",
            options: [
              { id: "a", text: "counting riders without saving faces or names", isClear: true },
              { id: "b", text: "decentralized biometric node ingestion", isClear: false },
              { id: "c", text: "posting rider photos on city websites", isClear: false }
            ]
          },
          {
            id: "j2",
            term: "zero-retention third-party non-monetization",
            options: [
              { id: "a", text: "never selling or keeping personal rider data", isClear: true },
              { id: "b", text: "commercial data-brokerage exclusion covenants", isClear: false },
              { id: "c", text: "selling ride logs to advertisers", isClear: false }
            ]
          }
        ],
        outreachChannels: [
          { id: "vi", label: "Vietnamese & Arabic Community Radio", recommended: true },
          { id: "youth", label: "Student Civic Visual Explainer", recommended: true },
          { id: "footnote", label: "Tiny 6pt Back-Page Footnote", recommended: false }
        ],
        successNote: "Residents immediately feel safer when privacy promises are written in plain, verifiable English and shared across community radio and schools!",
        brief: {
          id: "brief_r2_ling",
          roundIndex: 1,
          desk: "ling",
          title: "Transparent Privacy Communication",
          summary: "When people can\u2019t understand a privacy policy, they assume the worst. Plain language builds earned trust.",
          keyTerm: "Inclusive Outreach",
          keyDefinition: "Sharing civic information in the languages, formats, and local channels real communities actually use."
        }
      }
    },
    // ================= ROUND 3 =================
    {
      index: 2,
      badge: "Round 3 of 4",
      title: "AI Routing & Fairness Rules",
      cityPulse: "With election week approaching, residents are asking tough questions about AI safety, job transitions, and algorithmic bias.",
      psych: {
        id: "r3_psych",
        roundIndex: 2,
        title: "Reframe the Driver Automation Debate",
        sourceLabel: "Community Forum Poster",
        originalQuote: '"AI algorithms are coming to REPLACE human bus drivers overnight and hand our streets to soulless machines!"',
        slider1Label: ["Panic / Catastrophe", "Grounded / Solution-Focused"],
        slider2Label: ["Human vs. Machine", "Human-Centered Partnership"],
        target1: [70, 95],
        target2: [70, 95],
        previews: {
          low: '"Soulless AI machines are taking over our streets and firing veteran drivers overnight!"',
          mid: '"Measure T-7 introduces AI routing tools, which may change some transit jobs over time."',
          balanced: '"Measure T-7 keeps trained human Transit Ambassadors on every shuttle and funds paid upskilling so current drivers lead safety and rider support."'
        },
        successNote: "Acknowledging real job worries while showing concrete human-centered safeguards calms anxiety and builds trust.",
        brief: {
          id: "brief_r3_psych",
          roundIndex: 2,
          desk: "psych",
          title: "Validating Concerns Without Panic",
          summary: "Empathy plus concrete plans works far better than dismissing fears or stoking catastrophe.",
          keyTerm: "Catastrophizing",
          keyDefinition: "Framing a manageable challenge as an unavoidable disaster, which spikes stress and blocks problem-solving."
        }
      },
      media: {
        id: "r3_media",
        roundIndex: 2,
        title: "Audit the Synthetic Quote Graphic",
        handle: "@MetroRumors247 \xB7 31.2K shares",
        viralStat: "\u26A0\uFE0F Unverified quote card",
        postBody: `"BREAKING QUOTE from Transit Chief: 'We don\u2019t care if buses skip older neighborhoods, the AI decides everything!' \u2014 Share before they delete it!"`,
        tactics: [
          { id: "fakequote", label: "Fabricated / Out-of-Context Quote Graphic", isPresent: true },
          { id: "urgency", label: 'False Urgency ("Share before they delete it!")', isPresent: true },
          { id: "transcript", label: "Linked Official Town Hall Transcript", isPresent: false }
        ],
        actions: [
          {
            id: "verify",
            label: "Link Full Town Hall Video & Public Transcript",
            isBest: true,
            feedback: "Excellent! Linking the full unedited transcript shows the quote was fabricated and teaches voters to check primary recordings."
          },
          {
            id: "repost",
            label: 'Quote-tweet it with "Is this true?!"',
            isBest: false,
            feedback: "Amplifying unverified rumors\u2014even to ask questions\u2014feeds the algorithm and spreads the falsehood further."
          }
        ],
        explanation: 'Urgent "share before it\u2019s deleted!" prompts are designed to bypass your critical thinking before you verify the source.',
        brief: {
          id: "brief_r3_media",
          roundIndex: 2,
          desk: "media",
          title: "Resisting False Urgency",
          summary: 'Phrases like "share before they delete this" exploit emotion to stop you from checking primary transcripts or recordings.',
          keyTerm: "Primary Source Verification",
          keyDefinition: "Checking the original recording, document, or dataset instead of trusting a screenshot or meme."
        }
      },
      ethics: {
        id: "r3_ethics",
        roundIndex: 2,
        title: "Fairness Test: Surge-Pricing AI Algorithm",
        proposedRule: "Draft Rule 3C: Allow AI to raise shuttle fares automatically during rainstorms and rush hour to balance demand.",
        residents: [
          { id: "commuter", name: "Maya \xB7 Commuter", role: "Salaried worker", baseImpact: "strained", baseNote: "Unpredictable weekly budget." },
          { id: "gig", name: "Carlos \xB7 Hourly Worker", role: "Fixed hourly wage", baseImpact: "excluded", baseNote: "Cannot afford sudden 3\xD7 rain fares." },
          { id: "student", name: "Devon \xB7 High Schooler", role: "Student allowance", baseImpact: "excluded", baseNote: "Priced out during rainy mornings." },
          { id: "senior", name: "Mr. Alvarez \xB7 Senior", role: "Fixed pension", baseImpact: "excluded", baseNote: "Stranded during bad weather." }
        ],
        clauses: [
          {
            id: "c_cap",
            label: "Ban Weather Surge Pricing & Cap All Fares",
            description: "Keeps fares flat and predictable in rain, heatwaves, and rush hour, with free student and senior passes.",
            helps: { commuter: "fair", gig: "fair", student: "fair", senior: "fair" },
            isRecommended: true
          },
          {
            id: "c_surge",
            label: "Allow 2.5\xD7 Rainstorm Surge Fees",
            description: "Raises extra revenue during storms at riders\u2019 expense.",
            helps: {},
            isRecommended: false
          }
        ],
        maxClauses: 1,
        successNote: "Through the Veil of Ignorance, flat predictable fares protect everyone when they need transit most\u2014especially during bad weather!",
        brief: {
          id: "brief_r3_ethics",
          roundIndex: 2,
          desk: "ethics",
          title: "Fair Pricing Over Algorithmic Surges",
          summary: "Public transit is a shared civic utility. Capping fares ensures bad weather never prices working families, students, or seniors off the bus.",
          keyTerm: "Distributive Justice",
          keyDefinition: "Fairly sharing public benefits and costs across all members of a community."
        }
      },
      ling: {
        id: "r3_ling",
        roundIndex: 2,
        title: "Translate the Algorithmic Audit Clause",
        clauseParts: [
          "Every year, Measure T-7 requires ",
          { jargonId: "j1" },
          " with ",
          { jargonId: "j2" },
          " open to every resident."
        ],
        jargonItems: [
          {
            id: "j1",
            term: "independent disparate-impact algorithmic auditing",
            options: [
              { id: "a", text: "yearly fairness checks by outside experts", isClear: true },
              { id: "b", text: "stochastic regression bias diagnostics", isClear: false },
              { id: "c", text: "secret closed-door software updates", isClear: false }
            ]
          },
          {
            id: "j2",
            term: "binding citizen-oversight remediation",
            options: [
              { id: "a", text: "power for a resident board to fix unfair routes", isClear: true },
              { id: "b", text: "non-justiciable advisory memoranda", isClear: false },
              { id: "c", text: "canceling public meetings forever", isClear: false }
            ]
          }
        ],
        outreachChannels: [
          { id: "asl", label: "Captioned & ASL Video Briefings", recommended: true },
          { id: "town", label: "Translated Neighborhood Town Halls", recommended: true },
          { id: "memo", label: "Internal-Only Legal Memo", recommended: false }
        ],
        successNote: "Clear accountability rules translated into captioned videos and multilingual town halls empower residents to hold AI systems accountable!",
        brief: {
          id: "brief_r3_ling",
          roundIndex: 2,
          desk: "ling",
          title: "Democratic Accountability in Plain Words",
          summary: "Oversight only works when citizens know they have the right to review and fix public algorithms.",
          keyTerm: "Civic Transparency",
          keyDefinition: "Making public rules, data, and oversight powers easy for everyday people to read and use."
        }
      }
    },
    // ================= ROUND 4 =================
    {
      index: 3,
      badge: "Round 4 of 4",
      title: "Final Ballot Readiness",
      cityPulse: "Election Eve! Deliver a calm, verified, fair, and inclusive final voter guide so Metrovale casts a well-informed vote.",
      psych: {
        id: "r4_psych",
        roundIndex: 3,
        title: "Reframe the Election-Eve Civic Message",
        sourceLabel: "Citywide Broadcast Draft",
        originalQuote: '"If you don\u2019t vote YES tomorrow, Metrovale will collapse into chaos\u2014and anyone voting differently doesn\u2019t care about our future!"',
        slider1Label: ["Pressure / Guilt", "Respectful / Empowering"],
        slider2Label: ["Divisive Ultimatum", "Shared Civic Voice"],
        target1: [72, 96],
        target2: [72, 96],
        previews: {
          low: '"Vote our way tomorrow or watch Metrovale collapse\u2014opponents don\u2019t care about our future!"',
          mid: '"Election Day is tomorrow. Measure T-7 is a big decision, so please read a flyer before voting."',
          balanced: '"Tomorrow, every Metrovale voice counts. Review the verified facts, weigh the pros and trade-offs for your neighborhood, and cast an informed vote!"'
        },
        successNote: "Respecting voters\u2019 autonomy instead of pressuring them creates lasting civic trust\u2014whatever the ballot outcome!",
        brief: {
          id: "brief_r4_psych",
          roundIndex: 3,
          desk: "psych",
          title: "Respecting Voter Autonomy",
          summary: "Healthy democracies invite informed judgment rather than bullying or guilt-tripping neighbors.",
          keyTerm: "Psychological Reactance",
          keyDefinition: "When feeling pressured or manipulated makes people push back against a message\u2014even a good one."
        }
      },
      media: {
        id: "r4_media",
        roundIndex: 3,
        title: "Audit the Election-Eve Poll-Location Hoax",
        handle: "@MetroVotesInfo_99 \xB7 58.1K shares",
        viralStat: "\u{1F6A8} Lookalike spoof account",
        postBody: '"OFFICIAL UPDATE: Because of shuttle construction, Eastside voting booths moved to THURSDAY! Don\u2019t waste time going Tuesday!"',
        tactics: [
          { id: "spoof", label: "Impersonation / Lookalike Account Handle", isPresent: true },
          { id: "suppress", label: "False Voting Date Disinformation", isPresent: true },
          { id: "gov", label: "Verified Official City Elections Portal", isPresent: false }
        ],
        actions: [
          {
            id: "alert",
            label: "Flag Spoof Account & Pin Official Tuesday Polling Map",
            isBest: true,
            feedback: "Crucial catch! Stopping election-day date hoaxes protects every neighborhood\u2019s right to vote."
          },
          {
            id: "wait",
            label: "Wait until Wednesday to issue a correction",
            isBest: false,
            feedback: "Waiting until after polls close would disenfranchise Eastside voters!"
          }
        ],
        explanation: "Lookalike accounts often mimic official names with extra numbers to spread wrong voting dates or locations.",
        brief: {
          id: "brief_r4_media",
          roundIndex: 3,
          desk: "media",
          title: "Verifying Election Logistics",
          summary: "Always verify polling dates and locations directly on official civic websites\u2014never from lookalike social accounts.",
          keyTerm: "Disinformation",
          keyDefinition: "False information intentionally created to mislead people or disrupt civic participation."
        }
      },
      ethics: {
        id: "r4_ethics",
        roundIndex: 3,
        title: "Fairness Test: Final Charter Sign-Off",
        proposedRule: "Final Charter 4D: Lock in the transit rules for 10 years with no public review, so planners don\u2019t have to hold community hearings.",
        residents: [
          { id: "commuter", name: "Maya \xB7 Commuter", role: "Growing transit needs", baseImpact: "strained", baseNote: "Routes could get outdated." },
          { id: "senior", name: "Mr. Alvarez \xB7 Senior", role: "Eastside resident", baseImpact: "excluded", baseNote: "No voice if clinics move." },
          { id: "wheelchair", name: "Priya \xB7 Accessibility Rider", role: "Accessibility advocate", baseImpact: "excluded", baseNote: "Cannot flag broken ramps." },
          { id: "student", name: "Devon \xB7 Youth Representative", role: "Future voter", baseImpact: "strained", baseNote: "Zero youth input for a decade." }
        ],
        clauses: [
          {
            id: "c_review",
            label: "Annual Open Community Review & Adjustment",
            description: "Requires yearly neighborhood listening sessions so routes, ramps, and schedules evolve with real needs.",
            helps: { commuter: "fair", senior: "fair", wheelchair: "fair", student: "fair" },
            isRecommended: true
          },
          {
            id: "c_lock",
            label: "Keep 10-Year No-Change Lock",
            description: "Prevents residents from requesting route improvements.",
            helps: {},
            isRecommended: false
          }
        ],
        maxClauses: 1,
        successNote: "A fair society stays open to feedback! Annual public reviews keep Measure T-7 accountable to every generation of Metrovale residents.",
        brief: {
          id: "brief_r4_ethics",
          roundIndex: 3,
          desk: "ethics",
          title: "Iterative Democratic Fairness",
          summary: "Even well-designed policies need regular community check-ins so no neighborhood is left behind as a city grows.",
          keyTerm: "Procedural Justice",
          keyDefinition: "Ensuring the process for making and updating rules is open, transparent, and gives everyone a voice."
        }
      },
      ling: {
        id: "r4_ling",
        roundIndex: 3,
        title: "Publish the Final Multilingual Voter Guide",
        clauseParts: [
          "A YES vote approves ",
          { jargonId: "j1" },
          ", while a NO vote keeps ",
          { jargonId: "j2" },
          " without new ballot funding."
        ],
        jargonItems: [
          {
            id: "j1",
            term: "phased multimodal electrification with equitable governance",
            options: [
              { id: "a", text: "step-by-step electric shuttles with public fairness checks", isClear: true },
              { id: "b", text: "tiered municipal rolling-stock transition covenants", isClear: false },
              { id: "c", text: "instant mandatory robot taxis for everyone", isClear: false }
            ]
          },
          {
            id: "j2",
            term: "status-quo baseline diesel-fleet operations",
            options: [
              { id: "a", text: "our current bus routes and schedules as they are today", isClear: true },
              { id: "b", text: "legacy internal-combustion transit stasis", isClear: false },
              { id: "c", text: "shutting down every bus in the city", isClear: false }
            ]
          }
        ],
        outreachChannels: [
          { id: "all_lang", label: "6-Language Voter Guide (Print + Audio + Web)", recommended: true },
          { id: "school", label: "Family & K\u201312 Civic Discussion Sheet", recommended: true },
          { id: "jargon_only", label: "Unedited Legal Filing Only", recommended: false }
        ],
        successNote: "Your balanced, jargon-free, 6-language voter guide reached every corner of Metrovale. The city is ready for Ballot Day!",
        brief: {
          id: "brief_r4_ling",
          roundIndex: 3,
          desk: "ling",
          title: "Nonpartisan Ballot Clarity",
          summary: "Explaining both YES and NO outcomes honestly in plain language helps every family feel respected and ready to vote.",
          keyTerm: "Civic Synthesis",
          keyDefinition: "Bringing psychology, media literacy, ethics, and clear language together so a diverse community can decide wisely."
        }
      }
    }
  ];

  // src/state/gameState.ts
  var GameStore = class extends eventemitter3_default {
    screen = "title";
    roundIndex = 0;
    publicTrust = 45;
    polarization = 55;
    voterReadiness = 10;
    completedTaskIds = /* @__PURE__ */ new Set();
    unlockedBriefs = [];
    seenConcepts = /* @__PURE__ */ new Set();
    activeDesk = null;
    tutorialStep = 0;
    // 0..TUTORIAL_STEPS.length-1, -1 when finished
    pendingRoundBanner = null;
    elapsedSeconds = 0;
    getSnapshot() {
      const score = Math.max(
        0,
        Math.round(this.publicTrust * 10 + (100 - this.polarization) * 8 + this.unlockedBriefs.length * 40)
      );
      return {
        screen: this.screen,
        score,
        lives: 3,
        roundIndex: this.roundIndex,
        publicTrust: this.publicTrust,
        polarization: this.polarization,
        voterReadiness: this.voterReadiness,
        completedTaskIds: Array.from(this.completedTaskIds),
        unlockedBriefIds: this.unlockedBriefs.map((b) => b.id),
        activeDesk: this.activeDesk,
        tutorialStep: this.tutorialStep,
        player: {
          role: "Civic Humanities Director",
          activeDesk: this.activeDesk,
          completedCount: this.completedTaskIds.size
        }
      };
    }
    startGame() {
      this.screen = "playing";
      this.roundIndex = 0;
      this.publicTrust = 45;
      this.polarization = 55;
      this.voterReadiness = 10;
      this.completedTaskIds.clear();
      this.unlockedBriefs = [];
      this.seenConcepts.clear();
      this.activeDesk = null;
      this.tutorialStep = 0;
      this.pendingRoundBanner = null;
      this.emit("change", this.getSnapshot());
    }
    resetToPlaying() {
      this.startGame();
      this.tutorialStep = -1;
      this.emit("change", this.getSnapshot());
    }
    openDesk(desk) {
      if (this.screen !== "playing") return;
      this.activeDesk = desk;
      if (desk === "psych" && this.tutorialStep === TUTORIAL_STEPS.length - 1) {
        this.tutorialStep = -1;
      }
      this.emit("deskOpened", desk);
      this.emit("change", this.getSnapshot());
    }
    advanceTutorial() {
      if (this.tutorialStep < 0) return;
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.tutorialStep += 1;
      } else {
        this.tutorialStep = -1;
      }
      this.emit("change", this.getSnapshot());
    }
    skipTutorial() {
      this.tutorialStep = -1;
      this.emit("change", this.getSnapshot());
    }
    markConceptSeen(conceptId) {
      this.seenConcepts.add(conceptId);
    }
    isTaskCompleted(taskId) {
      return this.completedTaskIds.has(taskId);
    }
    getCurrentRound() {
      return ROUNDS[Math.min(this.roundIndex, ROUNDS.length - 1)];
    }
    getTaskIdForDesk(desk, roundIdx = this.roundIndex) {
      const r = ROUNDS[Math.min(roundIdx, ROUNDS.length - 1)];
      return r[desk].id;
    }
    completeTask(desk, taskId, trustDelta, polarDelta, brief) {
      if (this.completedTaskIds.has(taskId)) return false;
      this.completedTaskIds.add(taskId);
      this.publicTrust = Math.max(0, Math.min(100, this.publicTrust + trustDelta));
      this.polarization = Math.max(0, Math.min(100, this.polarization + polarDelta));
      const totalTasks = ROUNDS.length * 4;
      this.voterReadiness = Math.min(
        100,
        Math.round(10 + this.completedTaskIds.size / totalTasks * 90)
      );
      if (!this.unlockedBriefs.some((b) => b.id === brief.id)) {
        this.unlockedBriefs.push(brief);
      }
      this.emit("taskCompleted", { desk, trustDelta, polarDelta, brief });
      const r = this.getCurrentRound();
      const roundDone = this.completedTaskIds.has(r.psych.id) && this.completedTaskIds.has(r.media.id) && this.completedTaskIds.has(r.ethics.id) && this.completedTaskIds.has(r.ling.id);
      if (roundDone) {
        if (this.roundIndex < ROUNDS.length - 1) {
          this.roundIndex += 1;
          this.pendingRoundBanner = this.roundIndex;
          this.emit("roundAdvanced", this.roundIndex);
        } else {
          this.activeDesk = null;
          this.screen = "gameover";
          this.emit("gameOver", this.getSnapshot());
        }
      }
      this.emit("change", this.getSnapshot());
      return true;
    }
    dismissRoundBanner() {
      this.pendingRoundBanner = null;
      this.emit("change", this.getSnapshot());
    }
    stepSim(seconds) {
      this.elapsedSeconds += seconds;
    }
  };

  // src/scenes/StudioScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var StudioScene = class extends import_phaser.default.Scene {
    store;
    onDeskSelect;
    bg;
    vignette;
    conduitGfx;
    cityContainer;
    citySprite;
    cityHalo;
    cityPulseText;
    desks = /* @__PURE__ */ new Map();
    packets = [];
    motes = [];
    elapsed = 0;
    boundResize;
    boundStoreChange;
    constructor() {
      super({ key: "StudioScene" });
    }
    bindDependencies(store, onDeskSelect) {
      this.store = store;
      this.onDeskSelect = onDeskSelect;
    }
    preload() {
      if (!this.textures.exists("studio_bg")) {
        this.load.image("studio_bg", "assets/backgrounds/studio_bg.png");
      }
      if (!this.textures.exists("city_hub")) {
        this.load.image("city_hub", "assets/sprites/city_hub.png");
      }
      if (!this.textures.exists("desk_psych")) {
        this.load.image("desk_psych", "assets/sprites/desk_psych.png");
      }
      if (!this.textures.exists("desk_media")) {
        this.load.image("desk_media", "assets/sprites/desk_media.png");
      }
      if (!this.textures.exists("desk_ethics")) {
        this.load.image("desk_ethics", "assets/sprites/desk_ethics.png");
      }
      if (!this.textures.exists("desk_ling")) {
        this.load.image("desk_ling", "assets/sprites/desk_ling.png");
      }
    }
    create() {
      this.desks.clear();
      this.packets = [];
      this.motes = [];
      this.elapsed = 0;
      this.bg = this.add.image(0, 0, "studio_bg").setOrigin(0.5);
      this.vignette = this.add.graphics();
      this.conduitGfx = this.add.graphics();
      for (let i = 0; i < 24; i++) {
        const arc = this.add.circle(
          import_phaser.default.Math.Between(40, Math.max(200, this.scale.width - 40)),
          import_phaser.default.Math.Between(40, Math.max(200, this.scale.height - 40)),
          import_phaser.default.Math.Between(2, 4),
          3718648,
          0.35
        );
        this.motes.push({
          arc,
          vx: import_phaser.default.Math.FloatBetween(-12, 12),
          vy: import_phaser.default.Math.FloatBetween(-14, -4)
        });
      }
      this.cityContainer = this.add.container(0, 0);
      this.cityHalo = this.add.circle(0, 6, 118, 2282478, 0.14).setStrokeStyle(2.5, 3718648, 0.7);
      this.citySprite = this.add.image(0, 0, "city_hub").setOrigin(0.5);
      this.cityPulseText = this.add.text(0, 108, "METROVALE HUB", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        color: "#e2f1ff",
        backgroundColor: "#0c182c",
        padding: { x: 10, y: 4 }
      }).setOrigin(0.5);
      this.cityContainer.add([this.cityHalo, this.citySprite, this.cityPulseText]);
      const deskConfigs = [
        { id: "media", tex: "desk_media" },
        // Top-left cyan conduit
        { id: "psych", tex: "desk_psych" },
        // Top-right amber conduit
        { id: "ethics", tex: "desk_ethics" },
        // Bottom-left violet conduit
        { id: "ling", tex: "desk_ling" }
        // Bottom-right emerald conduit
      ];
      for (const cfg of deskConfigs) {
        const meta = DESK_META[cfg.id];
        const container = this.add.container(0, 0);
        const pulseRing = this.add.circle(0, 10, 74, meta.colorNum, 0.08).setStrokeStyle(2.5, meta.colorNum, 0.75);
        const ring = this.add.circle(0, 10, 64, meta.colorNum, 0.14).setStrokeStyle(2, meta.colorNum, 0.85);
        const sprite = this.add.image(0, 0, cfg.tex).setOrigin(0.5);
        const badgeBg = this.add.graphics();
        const nameText = this.add.text(0, 72, meta.shortName.toUpperCase(), {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "14px",
          color: "#ffffff",
          stroke: "#07101f",
          strokeThickness: 3
        }).setOrigin(0.5);
        const statusText = this.add.text(0, 91, "NEW TASK", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "11px",
          color: "#fde68a",
          backgroundColor: "#17253d",
          padding: { x: 8, y: 2 }
        }).setOrigin(0.5);
        container.add([pulseRing, ring, sprite, badgeBg, nameText, statusText]);
        const hitArea = new import_phaser.default.Geom.Circle(0, 8, 86);
        container.setInteractive(hitArea, import_phaser.default.Geom.Circle.Contains);
        if (container.input) {
          container.input.cursor = "pointer";
        }
        container.on("pointerover", () => {
          this.tweens.add({ targets: sprite, scale: sprite.scale * 1.06, duration: 130, ease: "Quad.easeOut" });
          ring.setFillStyle(meta.colorNum, 0.28);
        });
        container.on("pointerout", () => {
          this.layoutStudio(this.scale.width, this.scale.height);
          ring.setFillStyle(meta.colorNum, 0.14);
        });
        container.on("pointerdown", () => {
          if (this.store.screen === "playing") {
            this.onDeskSelect(cfg.id);
          }
        });
        this.desks.set(cfg.id, {
          id: cfg.id,
          container,
          sprite,
          ring,
          pulseRing,
          badgeBg,
          nameText,
          statusText,
          baseX: 0,
          baseY: 0,
          colorNum: meta.colorNum
        });
        for (let p = 0; p < 2; p++) {
          const dot = this.add.circle(0, 0, 4.5, meta.colorNum, 0.9);
          this.packets.push({
            dot,
            deskId: cfg.id,
            progress: p * 0.5,
            speed: 0.28 + p * 0.06,
            dir: p % 2 === 0 ? 1 : -1
          });
        }
      }
      this.layoutStudio(this.scale.width, this.scale.height);
      this.syncVisualState();
      this.boundResize = (gameSize) => {
        if (!this.sys || !this.sys.isActive()) return;
        this.layoutStudio(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundResize);
      this.boundStoreChange = () => {
        if (!this.sys || !this.sys.isActive()) return;
        this.syncVisualState();
      };
      this.store.on("change", this.boundStoreChange);
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        if (this.boundResize) this.scale.off("resize", this.boundResize);
        if (this.boundStoreChange) this.store.off("change", this.boundStoreChange);
      });
    }
    layoutStudio(w, h) {
      const cx = w * 0.5;
      const cy = h * 0.51;
      const isPortrait = h > w * 1.05;
      const minDim = Math.min(w, h);
      if (this.bg) {
        const bgScale = Math.max(w / 2048, h / 1024);
        this.bg.setPosition(cx, cy).setScale(bgScale);
      }
      if (this.vignette) {
        this.vignette.clear();
        this.vignette.fillStyle(462104, 0.34);
        this.vignette.fillRect(0, 0, w, h);
      }
      const hubScale = import_phaser.default.Math.Clamp(minDim / 960, 0.36, 0.62);
      if (this.cityContainer) {
        this.cityContainer.setPosition(cx, cy);
        this.citySprite.setScale(hubScale);
        this.cityHalo.setScale(hubScale * 1.45);
        this.cityPulseText.setY(Math.round(135 * hubScale + 18));
      }
      const dx = isPortrait ? w * 0.27 : Math.min(w * 0.29, 360);
      const dy = isPortrait ? h * 0.21 : Math.min(h * 0.23, 175);
      const deskScale = import_phaser.default.Math.Clamp(minDim / 900, 0.42, 0.72);
      const coords = {
        media: [cx - dx, cy - dy],
        psych: [cx + dx, cy - dy],
        ethics: [cx - dx, cy + dy],
        ling: [cx + dx, cy + dy]
      };
      for (const [id, node] of this.desks.entries()) {
        const [px, py] = coords[id];
        node.baseX = px;
        node.baseY = py;
        node.container.setPosition(px, py);
        node.sprite.setScale(deskScale);
        node.ring.setScale(deskScale * 1.15);
        node.pulseRing.setScale(deskScale * 1.25);
        const labelY = Math.round(92 * deskScale + 16);
        node.nameText.setY(labelY);
        node.statusText.setY(labelY + 21);
        node.badgeBg.clear();
        node.badgeBg.fillStyle(594725, 0.82);
        node.badgeBg.fillRoundedRect(-64, labelY - 12, 128, 44, 10);
        node.badgeBg.lineStyle(1.5, node.colorNum, 0.55);
        node.badgeBg.strokeRoundedRect(-64, labelY - 12, 128, 44, 10);
      }
      if (this.conduitGfx) {
        this.conduitGfx.clear();
        for (const node of this.desks.values()) {
          this.conduitGfx.lineStyle(4, node.colorNum, 0.22);
          this.conduitGfx.beginPath();
          this.conduitGfx.moveTo(cx, cy);
          this.conduitGfx.lineTo(node.baseX, node.baseY);
          this.conduitGfx.strokePath();
          this.conduitGfx.lineStyle(1.5, node.colorNum, 0.65);
          this.conduitGfx.beginPath();
          this.conduitGfx.moveTo(cx, cy);
          this.conduitGfx.lineTo(node.baseX, node.baseY);
          this.conduitGfx.strokePath();
        }
      }
    }
    syncVisualState() {
      if (!this.store || !this.cityHalo) return;
      const harmony = (this.store.publicTrust + (100 - this.store.polarization)) / 200;
      const haloColor = harmony >= 0.65 ? 3462041 : harmony >= 0.45 ? 3718648 : 16096779;
      this.cityHalo.setFillStyle(haloColor, 0.16);
      this.cityHalo.setStrokeStyle(3, haloColor, 0.8);
      this.cityPulseText.setText(`METROVALE \xB7 TRUST ${this.store.publicTrust}%`);
      const tutStep = this.store.tutorialStep >= 0 && this.store.tutorialStep < TUTORIAL_STEPS.length ? TUTORIAL_STEPS[this.store.tutorialStep] : null;
      for (const [id, node] of this.desks.entries()) {
        const taskId = this.store.getTaskIdForDesk(id);
        const done = this.store.isTaskCompleted(taskId);
        const isSpotlight = tutStep?.highlightDesk === id;
        if (done) {
          node.statusText.setText("COMPLETE \u2713");
          node.statusText.setColor("#6ee7b7");
        } else if (isSpotlight) {
          node.statusText.setText("START HERE \u2605");
          node.statusText.setColor("#fde047");
        } else {
          node.statusText.setText("ACTIVE TASK");
          node.statusText.setColor("#fde68a");
        }
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.1);
      this.elapsed += dt;
      const cx = this.scale.width * 0.5;
      const cy = this.scale.height * 0.51;
      if (this.cityHalo) {
        const pulse = 1 + Math.sin(this.elapsed * 2.2) * 0.04;
        this.cityHalo.setAlpha(0.75 + Math.sin(this.elapsed * 2.2) * 0.2);
        this.citySprite.setY(Math.sin(this.elapsed * 1.8) * 3);
        this.cityHalo.setScale(this.citySprite.scale * 1.45 * pulse);
      }
      const tutStep = this.store.tutorialStep >= 0 && this.store.tutorialStep < TUTORIAL_STEPS.length ? TUTORIAL_STEPS[this.store.tutorialStep] : null;
      for (const [id, node] of this.desks.entries()) {
        const done = this.store.isTaskCompleted(this.store.getTaskIdForDesk(id));
        const isSpotlight = tutStep?.highlightDesk === id;
        const wave = (Math.sin(this.elapsed * (isSpotlight ? 5.2 : 2.6) + node.baseX) + 1) * 0.5;
        if (done) {
          node.pulseRing.setAlpha(0.2);
        } else {
          node.pulseRing.setAlpha(isSpotlight ? 0.45 + wave * 0.5 : 0.25 + wave * 0.45);
          const baseScale = node.sprite.scale * 1.24;
          node.pulseRing.setScale(baseScale * (1 + wave * (isSpotlight ? 0.18 : 0.09)));
        }
      }
      for (const pkt of this.packets) {
        const node = this.desks.get(pkt.deskId);
        if (!node) continue;
        pkt.progress = (pkt.progress + dt * pkt.speed) % 1;
        const t = pkt.dir === 1 ? pkt.progress : 1 - pkt.progress;
        pkt.dot.setPosition(
          import_phaser.default.Math.Linear(node.baseX, cx, t),
          import_phaser.default.Math.Linear(node.baseY, cy, t)
        );
      }
      const w = this.scale.width;
      const h = this.scale.height;
      for (const m of this.motes) {
        m.arc.x += m.vx * dt;
        m.arc.y += m.vy * dt;
        if (m.arc.y < -10) {
          m.arc.y = h + 10;
          m.arc.x = import_phaser.default.Math.Between(20, Math.max(40, w - 20));
        }
        if (m.arc.x < -10) m.arc.x = w + 10;
        if (m.arc.x > w + 10) m.arc.x = -10;
      }
    }
  };

  // src/ui/DeskPanels.ts
  var DeskPanels = class {
    constructor(store, audio, callbacks) {
      this.store = store;
      this.audio = audio;
      this.callbacks = callbacks;
    }
    store;
    audio;
    callbacks;
    psychValues = {};
    mediaValues = {};
    ethicsValues = {};
    lingValues = {};
    reset() {
      this.psychValues = {};
      this.mediaValues = {};
      this.ethicsValues = {};
      this.lingValues = {};
    }
    renderDesk(desk, bodyEl, footerEl) {
      bodyEl.innerHTML = "";
      footerEl.innerHTML = "";
      const round = this.store.getCurrentRound();
      if (desk === "psych") {
        this.renderPsych(round.psych, bodyEl, footerEl);
      } else if (desk === "media") {
        this.renderMedia(round.media, bodyEl, footerEl);
      } else if (desk === "ethics") {
        this.renderEthics(round.ethics, bodyEl, footerEl);
      } else {
        this.renderLing(round.ling, bodyEl, footerEl);
      }
    }
    // ==================== 1. PSYCHOLOGY DESK ====================
    renderPsych(task, bodyEl, footerEl) {
      const done = this.store.isTaskCompleted(task.id);
      if (!this.psychValues[task.id]) {
        this.psychValues[task.id] = { s1: 22, s2: 18 };
      }
      const state = this.psychValues[task.id];
      const avg = (state.s1 + state.s2) / 2;
      const inTarget = state.s1 >= task.target1[0] && state.s1 <= task.target1[1] && state.s2 >= task.target2[0] && state.s2 <= task.target2[1];
      const previewText = inTarget || avg >= 70 ? task.previews.balanced : avg >= 42 ? task.previews.mid : task.previews.low;
      const moodLabel = inTarget ? "\u2713 Calm, Evidence-Based & Inclusive" : avg >= 45 ? "\u25D0 Getting Closer \u2014 Keep Balancing Both Sliders" : "\u26A0 High Emotional Polarization";
      bodyEl.innerHTML = `
      <div class="card-box">
        <div class="card-label">Incoming Statement \xB7 ${task.sourceLabel}</div>
        <p class="quote-text">${task.originalQuote}</p>
      </div>

      <div class="card-box" style="display:flex;flex-direction:column;gap:14px;">
        <div class="card-label">Tone Reframing Sliders (Tune Both to Balanced Evidence)</div>
        <div class="slider-group">
          <div class="slider-poles">
            <span>${task.slider1Label[0]}</span>
            <strong id="psych-v1" style="color:#fff">${state.s1}%</strong>
            <span>${task.slider1Label[1]}</span>
          </div>
          <input id="psych-s1" class="studio-slider" type="range" min="0" max="100" value="${state.s1}" ${done ? "disabled" : ""} />
        </div>
        <div class="slider-group">
          <div class="slider-poles">
            <span>${task.slider2Label[0]}</span>
            <strong id="psych-v2" style="color:#fff">${state.s2}%</strong>
            <span>${task.slider2Label[1]}</span>
          </div>
          <input id="psych-s2" class="studio-slider" type="range" min="0" max="100" value="${state.s2}" ${done ? "disabled" : ""} />
        </div>
      </div>

      <div class="live-preview-box">
        <div class="balance-readout">
          <span class="card-label" style="margin:0;color:#fde68a">Live Reframed Headline Preview</span>
          <span id="psych-mood" style="color:${inTarget ? "#6ee7b7" : "#fde68a"}">${moodLabel}</span>
        </div>
        <p id="psych-preview" class="quote-text" style="margin-top:8px;">${previewText}</p>
      </div>

      ${done || state.feedback ? `<div class="feedback-box ${state.ok === false && !done ? "warn" : ""}">
               <div class="feedback-title">${done ? "Brief Published \xB7 Policy Brief Unlocked!" : "Framing Check"}</div>
               <p class="feedback-text">${done ? task.successNote : state.feedback}</p>
             </div>` : ""}
    `;
      const s1El = bodyEl.querySelector("#psych-s1");
      const s2El = bodyEl.querySelector("#psych-s2");
      const v1El = bodyEl.querySelector("#psych-v1");
      const v2El = bodyEl.querySelector("#psych-v2");
      const prevEl = bodyEl.querySelector("#psych-preview");
      const moodEl = bodyEl.querySelector("#psych-mood");
      const updateLive = () => {
        if (!s1El || !s2El) return;
        state.s1 = Number(s1El.value);
        state.s2 = Number(s2El.value);
        this.audio.playSliderTick();
        if (v1El) v1El.textContent = `${state.s1}%`;
        if (v2El) v2El.textContent = `${state.s2}%`;
        const curAvg = (state.s1 + state.s2) / 2;
        const curTarget = state.s1 >= task.target1[0] && state.s1 <= task.target1[1] && state.s2 >= task.target2[0] && state.s2 <= task.target2[1];
        if (prevEl) {
          prevEl.textContent = curTarget || curAvg >= 70 ? task.previews.balanced : curAvg >= 42 ? task.previews.mid : task.previews.low;
        }
        if (moodEl) {
          moodEl.textContent = curTarget ? "\u2713 Calm, Evidence-Based & Inclusive" : curAvg >= 45 ? "\u25D0 Getting Closer \u2014 Keep Balancing Both Sliders" : "\u26A0 High Emotional Polarization";
          moodEl.style.color = curTarget ? "#6ee7b7" : "#fde68a";
        }
      };
      s1El?.addEventListener("input", updateLive);
      s2El?.addEventListener("input", updateLive);
      footerEl.innerHTML = `
      <span style="font-size:13px;color:var(--text-muted)">Goal: Move both sliders into the calm, community-focused zone (70%\u201395%).</span>
      <div style="display:flex;gap:8px;">
        <button id="desk-close-btn" class="btn-secondary">Back to Studio</button>
        ${done ? "" : `<button id="psych-submit-btn" class="btn-primary">Publish Reframed Brief</button>`}
      </div>
    `;
      footerEl.querySelector("#desk-close-btn")?.addEventListener("click", () => {
        this.audio.playClick();
        this.callbacks.onClose();
      });
      footerEl.querySelector("#psych-submit-btn")?.addEventListener("click", () => {
        const ok = state.s1 >= task.target1[0] - 5 && state.s1 <= 100 && state.s2 >= task.target2[0] - 5 && state.s2 <= 100;
        if (ok) {
          state.ok = true;
          state.feedback = task.successNote;
          this.callbacks.onComplete("psych", task.id, 4, -4, task.brief);
          this.renderPsych(task, bodyEl, footerEl);
        } else {
          this.audio.playAlert();
          state.ok = false;
          state.feedback = 'This draft still triggers too much fear or "us-vs-them" tension. Slide both bars further right toward Evidence-Based and Shared Community (above 65%) and publish again!';
          this.renderPsych(task, bodyEl, footerEl);
        }
      });
    }
    // ==================== 2. MEDIA LITERACY DESK ====================
    renderMedia(task, bodyEl, footerEl) {
      const done = this.store.isTaskCompleted(task.id);
      if (!this.mediaValues[task.id]) {
        this.mediaValues[task.id] = { tactics: /* @__PURE__ */ new Set(), action: null };
      }
      const state = this.mediaValues[task.id];
      bodyEl.innerHTML = `
      <div class="social-post">
        <div class="social-meta">
          <strong style="color:#fff">${task.handle}</strong>
          <span class="social-viral-tag">${task.viralStat}</span>
        </div>
        <p class="quote-text">${task.postBody}</p>
      </div>

      <div class="card-box">
        <div class="card-label">Step 1 \xB7 Select All Manipulation Tactics Present</div>
        <div class="chip-grid" id="media-tactics">
          ${task.tactics.map(
        (t) => `
            <button type="button" class="select-chip ${state.tactics.has(t.id) ? "selected" : ""}" data-tid="${t.id}" ${done ? "disabled" : ""}>
              ${state.tactics.has(t.id) ? "\u2611" : "\u2610"} ${t.label}
            </button>`
      ).join("")}
        </div>
      </div>

      <div class="card-box">
        <div class="card-label">Step 2 \xB7 Choose the Best Civic Fact-Check Action</div>
        <div style="display:flex;flex-direction:column;gap:8px;" id="media-actions">
          ${task.actions.map(
        (a) => `
            <button type="button" class="select-chip ${state.action === a.id ? "selected" : ""}" data-aid="${a.id}" ${done ? "disabled" : ""}>
              ${state.action === a.id ? "\u25CF" : "\u25CB"} ${a.label}
            </button>`
      ).join("")}
        </div>
      </div>

      ${done || state.feedback ? `<div class="feedback-box ${state.ok === false && !done ? "warn" : ""}">
               <div class="feedback-title">${done ? "Audit Complete \xB7 Policy Brief Unlocked!" : "Audit Feedback"}</div>
               <p class="feedback-text">${done ? task.explanation : state.feedback}</p>
             </div>` : ""}
    `;
      bodyEl.querySelectorAll("[data-tid]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (done) return;
          this.audio.playClick();
          const tid = btn.dataset.tid;
          if (state.tactics.has(tid)) state.tactics.delete(tid);
          else state.tactics.add(tid);
          this.renderMedia(task, bodyEl, footerEl);
        });
      });
      bodyEl.querySelectorAll("[data-aid]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (done) return;
          this.audio.playClick();
          state.action = btn.dataset.aid;
          this.renderMedia(task, bodyEl, footerEl);
        });
      });
      footerEl.innerHTML = `
      <span style="font-size:13px;color:var(--text-muted)">Spot the misleading tactics, then pick the most constructive fact-check.</span>
      <div style="display:flex;gap:8px;">
        <button id="desk-close-btn" class="btn-secondary">Back to Studio</button>
        ${done ? "" : `<button id="media-submit-btn" class="btn-primary">Publish Fact-Check</button>`}
      </div>
    `;
      footerEl.querySelector("#desk-close-btn")?.addEventListener("click", () => {
        this.audio.playClick();
        this.callbacks.onClose();
      });
      footerEl.querySelector("#media-submit-btn")?.addEventListener("click", () => {
        const chosenAction = task.actions.find((a) => a.id === state.action);
        if (!chosenAction) {
          this.audio.playAlert();
          state.ok = false;
          state.feedback = "Choose a civic fact-check action in Step 2 before publishing!";
          this.renderMedia(task, bodyEl, footerEl);
          return;
        }
        const trueIds = task.tactics.filter((t) => t.isPresent).map((t) => t.id);
        const falsePicked = task.tactics.some((t) => !t.isPresent && state.tactics.has(t.id));
        const matchedTrue = trueIds.filter((id) => state.tactics.has(id)).length;
        if (chosenAction.isBest && matchedTrue >= Math.max(1, trueIds.length - 1) && !falsePicked) {
          state.ok = true;
          state.feedback = `${chosenAction.feedback} ${task.explanation}`;
          this.callbacks.onComplete("media", task.id, 4, -4, task.brief);
          this.renderMedia(task, bodyEl, footerEl);
        } else {
          this.audio.playAlert();
          state.ok = false;
          state.feedback = !chosenAction.isBest ? chosenAction.feedback : "Double-check Step 1: make sure you flagged the real manipulation tactics (and skipped tactics that are not present in this post).";
          this.renderMedia(task, bodyEl, footerEl);
        }
      });
    }
    // ==================== 3. PHILOSOPHY & ETHICS DESK ====================
    renderEthics(task, bodyEl, footerEl) {
      const done = this.store.isTaskCompleted(task.id);
      if (!this.ethicsValues[task.id]) {
        this.ethicsValues[task.id] = { veilOn: false, clauses: /* @__PURE__ */ new Set() };
      }
      const state = this.ethicsValues[task.id];
      const getImpact = (residentId, base) => {
        let current = base;
        for (const c of task.clauses) {
          if (state.clauses.has(c.id) && c.helps[residentId]) {
            current = c.helps[residentId];
          }
        }
        return current;
      };
      const allFair = task.residents.every((r) => getImpact(r.id, r.baseImpact) === "fair");
      bodyEl.innerHTML = `
      <div class="card-box">
        <div class="card-label">Proposed Measure T-7 Rule</div>
        <p class="quote-text">${task.proposedRule}</p>
      </div>

      <div class="veil-bar">
        <div>
          <strong style="font-family:var(--font-display);color:#e9d5ff">
            ${state.veilOn ? "\u{1F7E3} Veil of Ignorance ACTIVE" : "\u26AA Step 1 \xB7 Activate Veil of Ignorance"}
          </strong>
          <div style="font-size:13px;color:var(--text-muted)">
            ${state.veilOn ? "Your personal identity is hidden! You could be any resident below\u2014make sure every group is treated fairly." : "Mask your own identity first so you judge this transit rule from every resident\u2019s shoes."}
          </div>
        </div>
        <button id="veil-toggle-btn" class="btn-secondary" style="border-color:var(--accent-ethics)" ${done ? "disabled" : ""}>
          ${state.veilOn ? "Veil Active \u2713" : "Activate Veil"}
        </button>
      </div>

      <div class="resident-grid">
        ${task.residents.map((r, idx) => {
        const impact = getImpact(r.id, r.baseImpact);
        const label = impact === "fair" ? "FAIR \u2713" : impact === "strained" ? "STRAINED" : "EXCLUDED \u2715";
        return `
            <div class="resident-card">
              <div class="resident-name">${state.veilOn ? `Resident #${idx + 1} (${r.role})` : r.name}</div>
              <span class="impact-pill ${impact}">${label}</span>
              <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
                ${impact === "fair" ? "Protected & served fairly." : r.baseNote}
              </div>
            </div>`;
      }).join("")}
      </div>

      <div class="card-box">
        <div class="card-label">Step 2 \xB7 Add Fairness Clauses (Choose up to ${task.maxClauses})</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${task.clauses.map(
        (c) => `
            <button type="button" class="clause-btn ${state.clauses.has(c.id) ? "selected" : ""}" data-cid="${c.id}" ${done ? "disabled" : ""}>
              <div>
                <div style="font-family:var(--font-display);color:#fff">${state.clauses.has(c.id) ? "\u2611" : "\u2610"} ${c.label}</div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${c.description}</div>
              </div>
            </button>`
      ).join("")}
        </div>
      </div>

      ${done || state.feedback ? `<div class="feedback-box ${state.ok === false && !done ? "warn" : ""}">
               <div class="feedback-title">${done ? "Veil Test Passed \xB7 Policy Brief Unlocked!" : "Fairness Check"}</div>
               <p class="feedback-text">${done ? task.successNote : state.feedback}</p>
             </div>` : ""}
    `;
      bodyEl.querySelector("#veil-toggle-btn")?.addEventListener("click", () => {
        if (done) return;
        this.audio.playDeskOpen();
        state.veilOn = true;
        this.renderEthics(task, bodyEl, footerEl);
      });
      bodyEl.querySelectorAll("[data-cid]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (done) return;
          this.audio.playClick();
          const cid = btn.dataset.cid;
          if (state.clauses.has(cid)) {
            state.clauses.delete(cid);
          } else {
            if (state.clauses.size >= task.maxClauses) {
              const first = state.clauses.values().next().value;
              if (first) state.clauses.delete(first);
            }
            state.clauses.add(cid);
          }
          this.renderEthics(task, bodyEl, footerEl);
        });
      });
      footerEl.innerHTML = `
      <span style="font-size:13px;color:var(--text-muted)">${allFair ? "All resident groups are FAIR!" : "Turn every Strained/Excluded resident group to FAIR."}</span>
      <div style="display:flex;gap:8px;">
        <button id="desk-close-btn" class="btn-secondary">Back to Studio</button>
        ${done ? "" : `<button id="ethics-submit-btn" class="btn-primary">Run Veil Test</button>`}
      </div>
    `;
      footerEl.querySelector("#desk-close-btn")?.addEventListener("click", () => {
        this.audio.playClick();
        this.callbacks.onClose();
      });
      footerEl.querySelector("#ethics-submit-btn")?.addEventListener("click", () => {
        if (!state.veilOn) {
          this.audio.playAlert();
          state.ok = false;
          state.feedback = 'First click "Activate Veil" so you test the rule without knowing which resident you will be!';
          this.renderEthics(task, bodyEl, footerEl);
          return;
        }
        if (allFair) {
          state.ok = true;
          state.feedback = task.successNote;
          this.callbacks.onComplete("ethics", task.id, 4, -3, task.brief);
          this.renderEthics(task, bodyEl, footerEl);
        } else {
          this.audio.playAlert();
          state.ok = false;
          state.feedback = "Some residents are still Strained or Excluded! Under the Veil of Ignorance, adjust your Fairness Clauses until every resident group shows FAIR \u2713.";
          this.renderEthics(task, bodyEl, footerEl);
        }
      });
    }
    // ==================== 4. LINGUISTICS & SOCIOLOGY DESK ====================
    renderLing(task, bodyEl, footerEl) {
      const done = this.store.isTaskCompleted(task.id);
      if (!this.lingValues[task.id]) {
        this.lingValues[task.id] = {
          activeJargon: task.jargonItems[0]?.id ?? null,
          picks: {},
          channels: /* @__PURE__ */ new Set()
        };
      }
      const state = this.lingValues[task.id];
      const clauseHtml = task.clauseParts.map((part) => {
        if (typeof part === "string") return part;
        const item = task.jargonItems.find((j) => j.id === part.jargonId);
        const pickedOpt = item.options.find((o) => o.id === state.picks[item.id]);
        const isActive = state.activeJargon === item.id;
        return `<button type="button" class="jargon-token ${isActive ? "active" : ""} ${pickedOpt ? "translated" : ""}" data-jid="${item.id}">
          ${pickedOpt ? `\u2713 ${pickedOpt.text}` : `\u270E ${item.term}`}
        </button>`;
      }).join("");
      const activeItem = task.jargonItems.find((j) => j.id === state.activeJargon);
      bodyEl.innerHTML = `
      <div class="card-box">
        <div class="card-label">Step 1 \xB7 Click Each Highlighted Jargon Term to Translate It</div>
        <div class="jargon-clause">${clauseHtml}</div>
      </div>

      ${activeItem && !done ? `<div class="card-box" style="border-color:rgba(52,211,153,0.45)">
               <div class="card-label" style="color:#6ee7b7">Jargon Translator \xB7 "${activeItem.term}"</div>
               <div style="display:flex;flex-direction:column;gap:8px;">
                 ${activeItem.options.map(
        (o) => `
                   <button type="button" class="select-chip ${state.picks[activeItem.id] === o.id ? "selected" : ""}" data-oid="${o.id}" style="${state.picks[activeItem.id] === o.id ? "border-color:var(--accent-ling);background:rgba(52,211,153,0.22)" : ""}">
                     ${state.picks[activeItem.id] === o.id ? "\u25CF" : "\u25CB"} ${o.text}
                   </button>`
      ).join("")}
               </div>
             </div>` : ""}

      <div class="card-box">
        <div class="card-label">Step 2 \xB7 Choose Inclusive Multilingual Outreach Channels</div>
        <div class="chip-grid">
          ${task.outreachChannels.map(
        (ch) => `
            <button type="button" class="select-chip ${state.channels.has(ch.id) ? "selected" : ""}" data-chid="${ch.id}" ${done ? "disabled" : ""} style="${state.channels.has(ch.id) ? "border-color:var(--accent-ling);background:rgba(52,211,153,0.22)" : ""}">
              ${state.channels.has(ch.id) ? "\u2611" : "\u2610"} ${ch.label}
            </button>`
      ).join("")}
        </div>
      </div>

      ${done || state.feedback ? `<div class="feedback-box ${state.ok === false && !done ? "warn" : ""}">
               <div class="feedback-title">${done ? "Outreach Published \xB7 Policy Brief Unlocked!" : "Clarity Check"}</div>
               <p class="feedback-text">${done ? task.successNote : state.feedback}</p>
             </div>` : ""}
    `;
      bodyEl.querySelectorAll("[data-jid]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (done) return;
          this.audio.playClick();
          state.activeJargon = btn.dataset.jid;
          this.renderLing(task, bodyEl, footerEl);
        });
      });
      bodyEl.querySelectorAll("[data-oid]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (done || !activeItem) return;
          this.audio.playClick();
          state.picks[activeItem.id] = btn.dataset.oid;
          const nextUnpicked = task.jargonItems.find((j) => !state.picks[j.id]);
          if (nextUnpicked) state.activeJargon = nextUnpicked.id;
          this.renderLing(task, bodyEl, footerEl);
        });
      });
      bodyEl.querySelectorAll("[data-chid]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (done) return;
          this.audio.playClick();
          const chid = btn.dataset.chid;
          if (state.channels.has(chid)) state.channels.delete(chid);
          else state.channels.add(chid);
          this.renderLing(task, bodyEl, footerEl);
        });
      });
      footerEl.innerHTML = `
      <span style="font-size:13px;color:var(--text-muted)">Translate all jargon into accurate plain English and pick inclusive channels.</span>
      <div style="display:flex;gap:8px;">
        <button id="desk-close-btn" class="btn-secondary">Back to Studio</button>
        ${done ? "" : `<button id="ling-submit-btn" class="btn-primary">Publish Voter Guide</button>`}
      </div>
    `;
      footerEl.querySelector("#desk-close-btn")?.addEventListener("click", () => {
        this.audio.playClick();
        this.callbacks.onClose();
      });
      footerEl.querySelector("#ling-submit-btn")?.addEventListener("click", () => {
        const allTranslated = task.jargonItems.every((j) => Boolean(state.picks[j.id]));
        if (!allTranslated) {
          this.audio.playAlert();
          state.ok = false;
          state.feedback = "Click every highlighted jargon term in Step 1 and pick a plain-English translation!";
          this.renderLing(task, bodyEl, footerEl);
          return;
        }
        const allClear = task.jargonItems.every((j) => {
          const picked = j.options.find((o) => o.id === state.picks[j.id]);
          return Boolean(picked?.isClear);
        });
        const recChannels = task.outreachChannels.filter((c) => c.recommended);
        const pickedRec = recChannels.filter((c) => state.channels.has(c.id)).length;
        const pickedBad = task.outreachChannels.some((c) => !c.recommended && state.channels.has(c.id));
        if (allClear && pickedRec >= 1 && !pickedBad) {
          state.ok = true;
          state.feedback = task.successNote;
          this.callbacks.onComplete("ling", task.id, 4, -3, task.brief);
          this.renderLing(task, bodyEl, footerEl);
        } else {
          this.audio.playAlert();
          state.ok = false;
          state.feedback = !allClear ? "One of your translations is still confusing jargon or inaccurate! Click each chip to choose the clearest, most honest everyday phrasing." : "Select inclusive multilingual or accessible outreach channels (and avoid legal-only formats) so every neighborhood can read the guide!";
          this.renderLing(task, bodyEl, footerEl);
        }
      });
    }
  };

  // src/ui/StudioUI.ts
  var StudioUI = class {
    constructor(root, store, audio) {
      this.store = store;
      this.audio = audio;
      this.root = root;
      this.panels = new DeskPanels(store, audio, {
        onComplete: (desk, taskId, trustDelta, polarDelta, brief) => {
          this.audio.playSuccess();
          const completed = this.store.completeTask(desk, taskId, trustDelta, polarDelta, brief);
          if (completed) {
            setTimeout(() => this.audio.playUnlock(), 220);
          }
        },
        onClose: () => {
          this.store.openDesk(null);
        }
      });
      this.buildShell();
      this.store.on("change", (snap) => this.render(snap));
      this.store.on("roundAdvanced", () => {
        this.audio.playRoundUp();
        this.store.openDesk(null);
      });
      this.store.on("gameOver", () => {
        this.audio.playRoundUp();
      });
      this.render(this.store.getSnapshot());
    }
    store;
    audio;
    root;
    panels;
    pendingConcept = null;
    pendingDeskAfterConcept = null;
    briefsOpen = false;
    // Cached DOM references
    titleEl;
    hudTopEl;
    hudBottomEl;
    tutorialEl;
    consoleBackdropEl;
    consoleKickerEl;
    consoleTitleEl;
    consoleBodyEl;
    consoleFooterEl;
    consoleHelpBtn;
    conceptOverlayEl;
    briefsOverlayEl;
    roundOverlayEl;
    outcomeOverlayEl;
    requestOpenDesk(desk) {
      if (this.store.screen !== "playing") return;
      this.audio.playDeskOpen();
      const guide = CONCEPT_GUIDES[desk];
      if (guide && !this.store.seenConcepts.has(guide.id)) {
        this.store.markConceptSeen(guide.id);
        this.pendingConcept = guide;
        this.pendingDeskAfterConcept = desk;
        if (this.store.tutorialStep === TUTORIAL_STEPS.length - 1 && desk === "psych") {
          this.store.skipTutorial();
        }
        this.renderConceptModal();
        this.render(this.store.getSnapshot());
        return;
      }
      this.store.openDesk(desk);
      this.renderConsole(desk);
    }
    buildShell() {
      this.root.innerHTML = `
      <!-- Top HUD -->
      <header class="hud-top interactive hidden" id="hud-top">
        <div class="hud-brand">
          <span class="hud-round-badge" id="hud-round-badge">Round 1 of 4</span>
          <span class="hud-round-title" id="hud-round-title">Rumors on the Bus Line</span>
        </div>

        <div class="hud-meters">
          <div class="meter-box">
            <div class="meter-label"><span>Public Trust</span><strong id="val-trust">45%</strong></div>
            <div class="meter-track"><div class="meter-fill trust" id="bar-trust" style="width:45%"></div></div>
          </div>
          <div class="meter-box">
            <div class="meter-label"><span>Polarization</span><strong id="val-polar">55%</strong></div>
            <div class="meter-track"><div class="meter-fill polar" id="bar-polar" style="width:55%"></div></div>
          </div>
          <div class="meter-box">
            <div class="meter-label"><span>Voter Readiness</span><strong id="val-ready">10%</strong></div>
            <div class="meter-track"><div class="meter-fill ready" id="bar-ready" style="width:10%"></div></div>
          </div>
        </div>

        <div class="hud-actions">
          <button class="hud-btn" id="btn-briefs" type="button">
            Briefs <span class="brief-pill" id="val-briefs">0/16</span>
          </button>
          <button class="hud-btn" id="btn-mute" type="button" aria-label="Toggle audio">\u{1F50A}</button>
        </div>
      </header>

      <!-- Bottom Quick-Switch Desk Dock -->
      <footer class="hud-bottom interactive hidden" id="hud-bottom">
        <div class="desk-dock" id="desk-dock">
          ${["media", "psych", "ethics", "ling"].map((id) => {
        const m = DESK_META[id];
        return `
              <button class="dock-btn" data-desk="${id}" type="button">
                <span class="dock-dot" style="background:${m.colorHex}"></span>
                <span>${m.shortName}</span>
                <span class="dock-status pending" id="dock-status-${id}">NEW</span>
              </button>`;
      }).join("")}
        </div>
      </footer>

      <!-- Title Overlay -->
      <section class="title-overlay" id="title-overlay">
        <div class="title-card">
          <div class="title-badge">Metrovale Civic Simulation \xB7 Measure T-7</div>
          <h1 class="title-heading">Civic Truth Lab</h1>
          <p class="title-subtitle">
            Step into the Civic Humanities Director\u2019s studio. Guide a diverse city through a controversial Transit &amp; AI ballot measure by harmonizing psychology, media literacy, ethics, and clear language.
          </p>
          <div class="title-pillars">
            <div class="pillar-pill" style="border-color:rgba(245,158,11,0.45)">Psychology<span>Tone Reframing</span></div>
            <div class="pillar-pill" style="border-color:rgba(34,211,238,0.45)">Media Audit<span>Spot Misinfo</span></div>
            <div class="pillar-pill" style="border-color:rgba(192,132,252,0.45)">Ethics<span>Veil of Ignorance</span></div>
            <div class="pillar-pill" style="border-color:rgba(52,211,153,0.45)">Linguistics<span>Plain Language</span></div>
          </div>
          <button class="btn-primary" id="btn-start-game" type="button">Enter Civic Studio</button>
        </div>
      </section>

      <!-- Interactive Tutorial Card -->
      <aside class="tutorial-card hidden" id="tutorial-card">
        <div class="tutorial-header">
          <span class="tutorial-step-tag" id="tut-step-tag">GUIDED TOUR \xB7 1 / 4</span>
          <button class="btn-secondary" id="tut-skip-btn" type="button" style="min-height:32px;padding:4px 10px;font-size:12px;">Skip Tour</button>
        </div>
        <h2 class="tutorial-title" id="tut-title"></h2>
        <p class="tutorial-body" id="tut-body"></p>
        <div class="tutorial-actions">
          <span id="tut-hint" style="font-size:12px;color:var(--gold)"></span>
          <button class="btn-primary" id="tut-next-btn" type="button" style="padding:9px 20px;font-size:15px;">Next \u2192</button>
        </div>
      </aside>

      <!-- Desk Console Modal -->
      <div class="console-backdrop hidden" id="console-backdrop">
        <div class="console-panel" role="dialog" aria-modal="true">
          <div class="console-header">
            <div class="console-title-group">
              <span class="console-kicker" id="console-kicker">PSYCHOLOGY DESK</span>
              <h2 class="console-title" id="console-title">Task Title</h2>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <button class="hud-btn" id="console-help-btn" type="button">? Concept Guide</button>
              <button class="hud-btn" id="console-x-btn" type="button" aria-label="Close desk">\u2715</button>
            </div>
          </div>
          <div class="console-body" id="console-body"></div>
          <div class="console-footer" id="console-footer"></div>
        </div>
      </div>

      <!-- Automatic Concept Guide Pop-Up -->
      <div class="modal-overlay hidden" id="concept-overlay">
        <div class="modal-card" id="concept-card"></div>
      </div>

      <!-- Policy Briefs Drawer Modal -->
      <div class="modal-overlay hidden" id="briefs-overlay">
        <div class="modal-card" id="briefs-card"></div>
      </div>

      <!-- Round Synthesis Banner Modal -->
      <div class="modal-overlay hidden" id="round-overlay">
        <div class="modal-card" id="round-card"></div>
      </div>

      <!-- Final Ballot Outcome Modal -->
      <div class="modal-overlay hidden" id="outcome-overlay">
        <div class="modal-card" id="outcome-card"></div>
      </div>
    `;
      this.titleEl = this.root.querySelector("#title-overlay");
      this.hudTopEl = this.root.querySelector("#hud-top");
      this.hudBottomEl = this.root.querySelector("#hud-bottom");
      this.tutorialEl = this.root.querySelector("#tutorial-card");
      this.consoleBackdropEl = this.root.querySelector("#console-backdrop");
      this.consoleKickerEl = this.root.querySelector("#console-kicker");
      this.consoleTitleEl = this.root.querySelector("#console-title");
      this.consoleBodyEl = this.root.querySelector("#console-body");
      this.consoleFooterEl = this.root.querySelector("#console-footer");
      this.consoleHelpBtn = this.root.querySelector("#console-help-btn");
      this.conceptOverlayEl = this.root.querySelector("#concept-overlay");
      this.briefsOverlayEl = this.root.querySelector("#briefs-overlay");
      this.roundOverlayEl = this.root.querySelector("#round-overlay");
      this.outcomeOverlayEl = this.root.querySelector("#outcome-overlay");
      this.root.querySelector("#btn-start-game").addEventListener("click", () => {
        void this.audio.unlockAndStart();
        this.audio.playClick();
        this.panels.reset();
        this.store.startGame();
      });
      this.root.querySelector("#btn-mute").addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        const btn = this.root.querySelector("#btn-mute");
        btn.textContent = muted ? "Sound: Off" : "Sound: On";
      });
      this.root.querySelector("#btn-briefs").addEventListener("click", () => {
        this.audio.playClick();
        this.briefsOpen = !this.briefsOpen;
        this.renderBriefsModal();
      });
      this.root.querySelectorAll(".dock-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const desk = btn.dataset.desk;
          this.requestOpenDesk(desk);
        });
      });
      this.root.querySelector("#tut-next-btn").addEventListener("click", () => {
        this.audio.playClick();
        if (this.store.tutorialStep === TUTORIAL_STEPS.length - 1) {
          this.requestOpenDesk("psych");
        } else {
          this.store.advanceTutorial();
        }
      });
      this.root.querySelector("#tut-skip-btn").addEventListener("click", () => {
        this.audio.playClick();
        this.store.skipTutorial();
      });
      this.root.querySelector("#console-x-btn").addEventListener("click", () => {
        this.audio.playClick();
        this.store.openDesk(null);
      });
      this.consoleHelpBtn.addEventListener("click", () => {
        if (!this.store.activeDesk) return;
        this.audio.playClick();
        this.pendingConcept = CONCEPT_GUIDES[this.store.activeDesk];
        this.pendingDeskAfterConcept = null;
        this.renderConceptModal();
        this.render(this.store.getSnapshot());
      });
    }
    render(snap) {
      const isPlaying = snap.screen === "playing";
      const isTitle = snap.screen === "title";
      const isOver = snap.screen === "gameover";
      const anyFullModal = isTitle || isOver || Boolean(this.pendingConcept) || this.briefsOpen || this.store.pendingRoundBanner !== null;
      this.titleEl.classList.toggle("hidden", !isTitle);
      this.hudTopEl.classList.toggle("hidden", anyFullModal);
      this.hudBottomEl.classList.toggle("hidden", !isPlaying || anyFullModal || Boolean(snap.activeDesk));
      const round = this.store.getCurrentRound();
      this.root.querySelector("#hud-round-badge").textContent = round.badge;
      this.root.querySelector("#hud-round-title").textContent = round.title;
      this.root.querySelector("#val-trust").textContent = `${snap.publicTrust}%`;
      this.root.querySelector("#val-polar").textContent = `${snap.polarization}%`;
      this.root.querySelector("#val-ready").textContent = `${snap.voterReadiness}%`;
      this.root.querySelector("#bar-trust").style.width = `${snap.publicTrust}%`;
      this.root.querySelector("#bar-polar").style.width = `${snap.polarization}%`;
      this.root.querySelector("#bar-ready").style.width = `${snap.voterReadiness}%`;
      this.root.querySelector("#val-briefs").textContent = `${snap.unlockedBriefIds.length}/${ROUNDS.length * 4}`;
      for (const id of ["media", "psych", "ethics", "ling"]) {
        const btn = this.root.querySelector(`.dock-btn[data-desk="${id}"]`);
        btn.classList.toggle("active", snap.activeDesk === id);
        const badge = this.root.querySelector(`#dock-status-${id}`);
        const done = this.store.isTaskCompleted(this.store.getTaskIdForDesk(id));
        badge.textContent = done ? "DONE \u2713" : "NEW";
        badge.className = `dock-status ${done ? "done" : "pending"}`;
      }
      const showTut = isPlaying && snap.tutorialStep >= 0 && snap.tutorialStep < TUTORIAL_STEPS.length && !snap.activeDesk && !this.pendingConcept && this.store.pendingRoundBanner === null;
      this.tutorialEl.classList.toggle("hidden", !showTut);
      if (showTut) {
        const step = TUTORIAL_STEPS[snap.tutorialStep];
        this.root.querySelector("#tut-step-tag").textContent = `GUIDED TOUR \xB7 ${snap.tutorialStep + 1} / ${TUTORIAL_STEPS.length}`;
        this.root.querySelector("#tut-title").textContent = step.title;
        this.root.querySelector("#tut-body").textContent = step.body;
        this.root.querySelector("#tut-hint").textContent = step.actionRequired ? "Tap the glowing amber Psychology Desk or click Start First Task \u2192" : "";
        this.root.querySelector("#tut-next-btn").textContent = step.actionRequired ? "Open Psychology Desk \u2192" : "Next \u2192";
      }
      if (isPlaying && snap.activeDesk && !this.pendingConcept) {
        this.renderConsole(snap.activeDesk);
        this.consoleBackdropEl.classList.remove("hidden");
      } else {
        this.consoleBackdropEl.classList.add("hidden");
      }
      if (isPlaying && this.store.pendingRoundBanner !== null) {
        this.renderRoundBanner(this.store.pendingRoundBanner);
        this.roundOverlayEl.classList.remove("hidden");
      } else {
        this.roundOverlayEl.classList.add("hidden");
      }
      if (isOver) {
        this.renderOutcomeModal(snap);
        this.outcomeOverlayEl.classList.remove("hidden");
      } else {
        this.outcomeOverlayEl.classList.add("hidden");
      }
    }
    renderConsole(desk) {
      const meta = DESK_META[desk];
      const round = this.store.getCurrentRound();
      const taskTitle = round[desk].title;
      this.consoleKickerEl.textContent = `${meta.name} \xB7 ${meta.discipline}`;
      this.consoleKickerEl.style.color = meta.colorHex;
      this.consoleTitleEl.textContent = taskTitle;
      this.panels.renderDesk(desk, this.consoleBodyEl, this.consoleFooterEl);
    }
    renderConceptModal() {
      const guide = this.pendingConcept;
      if (!guide) {
        this.conceptOverlayEl.classList.add("hidden");
        return;
      }
      const card = this.root.querySelector("#concept-card");
      card.innerHTML = `
      <div class="modal-kicker">${guide.kicker}</div>
      <h2 class="modal-title">${guide.title}</h2>
      <p class="modal-body">${guide.plainDefinition}</p>
      <div class="example-box">${guide.realWorldExample}</div>
      <div style="display:flex;justify-content:flex-end;">
        <button class="btn-primary" id="concept-ok-btn" type="button">${guide.ctaLabel}</button>
      </div>
    `;
      this.conceptOverlayEl.classList.remove("hidden");
      card.querySelector("#concept-ok-btn").addEventListener("click", () => {
        this.audio.playClick();
        const targetDesk = this.pendingDeskAfterConcept;
        this.pendingConcept = null;
        this.pendingDeskAfterConcept = null;
        this.conceptOverlayEl.classList.add("hidden");
        if (targetDesk) {
          this.store.openDesk(targetDesk);
          this.renderConsole(targetDesk);
        }
      });
    }
    renderBriefsModal() {
      if (!this.briefsOpen) {
        this.briefsOverlayEl.classList.add("hidden");
        return;
      }
      const card = this.root.querySelector("#briefs-card");
      const unlocked = this.store.unlockedBriefs;
      card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <div class="modal-kicker">Civic Archive \xB7 Policy Briefs</div>
          <h2 class="modal-title" style="margin-bottom:2px;">Unlocked Insights (${unlocked.length} / ${ROUNDS.length * 4})</h2>
        </div>
        <button class="hud-btn" id="briefs-close-btn" type="button">\u2715 Close</button>
      </div>
      <div class="brief-list">
        ${unlocked.length === 0 ? `<div class="brief-item">Complete your first desk assignment to unlock your first real-world Policy Brief and glossary card!</div>` : unlocked.map(
        (b) => `
              <div class="brief-item" style="border-left:4px solid ${DESK_META[b.desk].colorHex}">
                <div style="font-family:var(--font-display);font-size:12px;color:${DESK_META[b.desk].colorHex};text-transform:uppercase;">
                  ${DESK_META[b.desk].name} \xB7 Round ${b.roundIndex + 1}
                </div>
                <div style="font-family:var(--font-display);font-size:16px;color:#fff;margin:2px 0 4px 0;">${b.title}</div>
                <p style="font-size:13px;color:var(--text-main);margin:0 0 6px 0;line-height:1.45;">${b.summary}</p>
                <div style="font-size:12px;color:var(--text-muted);">
                  <strong style="color:#fde68a">${b.keyTerm}:</strong> ${b.keyDefinition}
                </div>
              </div>`
      ).join("")}
      </div>
    `;
      this.briefsOverlayEl.classList.remove("hidden");
      card.querySelector("#briefs-close-btn").addEventListener("click", () => {
        this.audio.playClick();
        this.briefsOpen = false;
        this.briefsOverlayEl.classList.add("hidden");
        this.render(this.store.getSnapshot());
      });
    }
    renderRoundBanner(roundIndex) {
      const r = ROUNDS[roundIndex];
      const card = this.root.querySelector("#round-card");
      card.innerHTML = `
      <div class="modal-kicker">Round Complete \xB7 Metrovale Update</div>
      <h2 class="modal-title">${r.badge}: ${r.title}</h2>
      <p class="modal-body">${r.cityPulse}</p>
      <div class="example-box">
        Public Trust is now <strong>${this.store.publicTrust}%</strong> and Polarization has shifted to <strong>${this.store.polarization}%</strong>. All four desks have fresh assignments ready!
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button class="btn-primary" id="round-continue-btn" type="button">Begin ${r.badge} \u2192</button>
      </div>
    `;
      card.querySelector("#round-continue-btn").addEventListener("click", () => {
        this.audio.playClick();
        this.store.dismissRoundBanner();
      });
    }
    renderOutcomeModal(snap) {
      const harmony = Math.round((snap.publicTrust + (100 - snap.polarization)) / 2);
      const tier = harmony >= 80 ? {
        title: "United & Informed Civic Model",
        desc: "Metrovale cast a record-turnout, well-informed vote on Measure T-7! Neighbors debated calmly, misinformation fell flat, fairness safeguards protected every ward, and multilingual guides reached every home."
      } : harmony >= 60 ? {
        title: "Constructive Civic Consensus",
        desc: "Residents went to the polls with strong clarity and lower polarization. Your four humanities desks turned a heated transit debate into a thoughtful community decision."
      } : {
        title: "Close & Spirited Ballot",
        desc: "Metrovale completed its vote on Measure T-7, though some neighborhoods still felt hesitant. Replay to boost Public Trust even higher!"
      };
      const card = this.root.querySelector("#outcome-card");
      card.innerHTML = `
      <div class="modal-kicker">Measure T-7 \xB7 Final Ballot Outcome</div>
      <h2 class="modal-title">${tier.title}</h2>
      <p class="modal-body">${tier.desc}</p>
      <div class="outcome-stats">
        <div class="stat-tile">
          <div class="num" style="color:var(--trust)">${snap.publicTrust}%</div>
          <div class="lbl">Public Trust</div>
        </div>
        <div class="stat-tile">
          <div class="num" style="color:var(--polar)">${snap.polarization}%</div>
          <div class="lbl">Polarization</div>
        </div>
        <div class="stat-tile">
          <div class="num" style="color:var(--gold)">${snap.unlockedBriefIds.length}</div>
          <div class="lbl">Policy Briefs</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <button class="btn-secondary" id="outcome-briefs-btn" type="button">Review Policy Briefs</button>
        <button class="btn-primary" id="outcome-replay-btn" type="button">Play Again</button>
      </div>
    `;
      card.querySelector("#outcome-briefs-btn").addEventListener("click", () => {
        this.audio.playClick();
        this.briefsOpen = true;
        this.renderBriefsModal();
      });
      card.querySelector("#outcome-replay-btn").addEventListener("click", () => {
        this.audio.playClick();
        this.panels.reset();
        this.store.resetToPlaying();
      });
    }
  };

  // src/main.ts
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const store = new GameStore();
    const audio = new StudioAudio();
    const uiRoot = document.getElementById("ui-root");
    const ui = new StudioUI(uiRoot, store, audio);
    const studioScene = new StudioScene();
    studioScene.bindDependencies(store, (desk) => {
      ui.requestOpenDesk(desk);
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0b1220",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [studioScene]
    });
    const syncWindowHandle = () => {
      if (window.game) {
        window.game.state = store.getSnapshot();
      }
    };
    window.game = {
      state: store.getSnapshot(),
      sim(seconds) {
        store.stepSim(seconds);
        syncWindowHandle();
      },
      pause() {
        game.scene.pause("StudioScene");
      },
      resume() {
        game.scene.resume("StudioScene");
      },
      openDesk(desk) {
        ui.requestOpenDesk(desk);
        syncWindowHandle();
      },
      completeCurrentDeskForTest() {
        const desk = store.activeDesk ?? "psych";
        const round = store.getCurrentRound();
        const task = round[desk];
        store.completeTask(desk, task.id, 4, -4, task.brief);
        syncWindowHandle();
      }
    };
    store.on("change", syncWindowHandle);
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTNtUkRQWi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL3N0dWRpb0F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2RhdGEvY29udGVudC50cyIsICIuLi9zcmMvc3RhdGUvZ2FtZVN0YXRlLnRzIiwgIi4uL3NyYy9zY2VuZXMvU3R1ZGlvU2NlbmUudHMiLCAiLi4vc3JjL3VpL0Rlc2tQYW5lbHMudHMiLCAiLi4vc3JjL3VpL1N0dWRpb1VJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgdHlwZSB7IERlc2tJZCB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgU3R1ZGlvQXVkaW8gfSBmcm9tICcuL2F1ZGlvL3N0dWRpb0F1ZGlvJztcbmltcG9ydCB7IEdhbWVTdG9yZSB9IGZyb20gJy4vc3RhdGUvZ2FtZVN0YXRlJztcbmltcG9ydCB7IFN0dWRpb1NjZW5lIH0gZnJvbSAnLi9zY2VuZXMvU3R1ZGlvU2NlbmUnO1xuaW1wb3J0IHsgU3R1ZGlvVUkgfSBmcm9tICcuL3VpL1N0dWRpb1VJJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgfVxuXG4gIGNvbnN0IHN0b3JlID0gbmV3IEdhbWVTdG9yZSgpO1xuICBjb25zdCBhdWRpbyA9IG5ldyBTdHVkaW9BdWRpbygpO1xuICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpITtcbiAgY29uc3QgdWkgPSBuZXcgU3R1ZGlvVUkodWlSb290LCBzdG9yZSwgYXVkaW8pO1xuXG4gIGNvbnN0IHN0dWRpb1NjZW5lID0gbmV3IFN0dWRpb1NjZW5lKCk7XG4gIHN0dWRpb1NjZW5lLmJpbmREZXBlbmRlbmNpZXMoc3RvcmUsIChkZXNrOiBEZXNrSWQpID0+IHtcbiAgICB1aS5yZXF1ZXN0T3BlbkRlc2soZGVzayk7XG4gIH0pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzBiMTIyMCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW3N0dWRpb1NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyBhbmQgaW5zcGVjdGlvblxuICBjb25zdCBzeW5jV2luZG93SGFuZGxlID0gKCkgPT4ge1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSBzdG9yZS5nZXRTbmFwc2hvdCgpO1xuICAgIH1cbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBzdGF0ZTogc3RvcmUuZ2V0U25hcHNob3QoKSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBzdG9yZS5zdGVwU2ltKHNlY29uZHMpO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdTdHVkaW9TY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ1N0dWRpb1NjZW5lJyk7XG4gICAgfSxcbiAgICBvcGVuRGVzayhkZXNrOiBEZXNrSWQpIHtcbiAgICAgIHVpLnJlcXVlc3RPcGVuRGVzayhkZXNrKTtcbiAgICAgIHN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICB9LFxuICAgIGNvbXBsZXRlQ3VycmVudERlc2tGb3JUZXN0KCkge1xuICAgICAgY29uc3QgZGVzayA9IHN0b3JlLmFjdGl2ZURlc2sgPz8gJ3BzeWNoJztcbiAgICAgIGNvbnN0IHJvdW5kID0gc3RvcmUuZ2V0Q3VycmVudFJvdW5kKCk7XG4gICAgICBjb25zdCB0YXNrID0gcm91bmRbZGVza107XG4gICAgICBzdG9yZS5jb21wbGV0ZVRhc2soZGVzaywgdGFzay5pZCwgNCwgLTQsIHRhc2suYnJpZWYpO1xuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH0sXG4gIH07XG5cbiAgc3RvcmUub24oJ2NoYW5nZScsIHN5bmNXaW5kb3dIYW5kbGUpO1xuXG4gIC8vIEd1YXJkIFdlYkdMIGNvbnRleHQgbG9zcyBjbGVhbmx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoUGhhc2VyLkNvcmUuRXZlbnRzLlJFQURZLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL3N0dWRpb19iZ20ubXAzJyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vY2xpY2sud2F2JyxcbiAgZGVza09wZW46ICdhc3NldHMvYXVkaW8vZGVza19vcGVuLndhdicsXG4gIHNsaWRlclRpY2s6ICdhc3NldHMvYXVkaW8vc2xpZGVyX3RpY2sud2F2JyxcbiAgc3VjY2VzczogJ2Fzc2V0cy9hdWRpby9zdWNjZXNzLndhdicsXG4gIHVubG9jazogJ2Fzc2V0cy9hdWRpby91bmxvY2sud2F2JyxcbiAgYWxlcnQ6ICdhc3NldHMvYXVkaW8vYWxlcnQud2F2JyxcbiAgcm91bmRVcDogJ2Fzc2V0cy9hdWRpby9yb3VuZF91cC53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFN0dWRpb0F1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjaXZpY190cnV0aF9sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAzNSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyB1bmxvY2tBbmRTdGFydCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZChUUkFDS1MpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURlc2tPcGVuKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZGVza09wZW4nLCB7IHZvbHVtZTogMC42MiB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2xpZGVyVGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NsaWRlclRpY2snLCB7IHZvbHVtZTogMC4zLCBtaW5HYXBNczogNzAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVN1Y2Nlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdWNjZXNzJywgeyB2b2x1bWU6IDAuNzIgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVubG9jaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VubG9jaycsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlBbGVydCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2FsZXJ0JywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVJvdW5kVXAoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdyb3VuZFVwJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCB0eXBlIHsgQ29uY2VwdEd1aWRlLCBEZXNrSWQsIFJvdW5kRGF0YSwgVHV0b3JpYWxTdGVwIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgREVTS19NRVRBOiBSZWNvcmQ8XG4gIERlc2tJZCxcbiAgeyBuYW1lOiBzdHJpbmc7IHNob3J0TmFtZTogc3RyaW5nOyBkaXNjaXBsaW5lOiBzdHJpbmc7IGNvbG9ySGV4OiBzdHJpbmc7IGNvbG9yTnVtOiBudW1iZXI7IGljb246IHN0cmluZyB9XG4+ID0ge1xuICBwc3ljaDoge1xuICAgIG5hbWU6ICdQc3ljaG9sb2d5IERlc2snLFxuICAgIHNob3J0TmFtZTogJ1BzeWNob2xvZ3knLFxuICAgIGRpc2NpcGxpbmU6ICdDb2duaXRpdmUgRnJhbWluZycsXG4gICAgY29sb3JIZXg6ICcjZjU5ZTBiJyxcbiAgICBjb2xvck51bTogMHhmNTllMGIsXG4gICAgaWNvbjogJ1x1RDgzRVx1RERFMCcsXG4gIH0sXG4gIG1lZGlhOiB7XG4gICAgbmFtZTogJ01lZGlhIExpdGVyYWN5IERlc2snLFxuICAgIHNob3J0TmFtZTogJ01lZGlhIEF1ZGl0JyxcbiAgICBkaXNjaXBsaW5lOiAnTWlzaW5mb3JtYXRpb24gQXVkaXQnLFxuICAgIGNvbG9ySGV4OiAnIzIyZDNlZScsXG4gICAgY29sb3JOdW06IDB4MjJkM2VlLFxuICAgIGljb246ICdcdUQ4M0RcdUREMEQnLFxuICB9LFxuICBldGhpY3M6IHtcbiAgICBuYW1lOiAnUGhpbG9zb3BoeSAmIEV0aGljcyBEZXNrJyxcbiAgICBzaG9ydE5hbWU6ICdFdGhpY3MnLFxuICAgIGRpc2NpcGxpbmU6ICdWZWlsIG9mIElnbm9yYW5jZScsXG4gICAgY29sb3JIZXg6ICcjYzA4NGZjJyxcbiAgICBjb2xvck51bTogMHhjMDg0ZmMsXG4gICAgaWNvbjogJ1x1MjY5Nlx1RkUwRicsXG4gIH0sXG4gIGxpbmc6IHtcbiAgICBuYW1lOiAnTGluZ3Vpc3RpY3MgJiBTb2Npb2xvZ3kgRGVzaycsXG4gICAgc2hvcnROYW1lOiAnTGluZ3Vpc3RpY3MnLFxuICAgIGRpc2NpcGxpbmU6ICdKYXJnb24gJiBPdXRyZWFjaCcsXG4gICAgY29sb3JIZXg6ICcjMzRkMzk5JyxcbiAgICBjb2xvck51bTogMHgzNGQzOTksXG4gICAgaWNvbjogJ1x1RDgzQ1x1REYxMCcsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6IDAsXG4gICAgdGl0bGU6ICdXZWxjb21lIHRvIENpdmljIFRydXRoIExhYicsXG4gICAgYm9keTogJ1lvdSBhcmUgTWV0cm92YWxlXHUyMDE5cyBDaXZpYyBIdW1hbml0aWVzIERpcmVjdG9yLiBPdXIgY2l0eSBpcyB2b3Rpbmcgb24gTWVhc3VyZSBULTc6IGFkZGluZyBlbGVjdHJpYyBzaHV0dGxlcyBhbmQgQUktbWFuYWdlZCBidXMgbGFuZXMuIFlvdXIgbWlzc2lvbiBpcyB0byBoZWxwIGV2ZXJ5IHJlc2lkZW50IG1ha2UgYSBjYWxtLCB3ZWxsLWluZm9ybWVkIGNob2ljZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDEsXG4gICAgdGl0bGU6ICdXYXRjaCB0aGUgQ2l0eVx1MjAxOXMgVml0YWwgTWV0ZXJzJyxcbiAgICBib2R5OiAnQXQgdGhlIHRvcCwgdHJhY2sgUHVibGljIFRydXN0IChyYWlzZSBpdCBoaWdoISksIFBvbGFyaXphdGlvbiAobG93ZXIgaXQgc28gbmVpZ2hib3JzIGxpc3RlbiBpbnN0ZWFkIG9mIGFyZ3VpbmcpLCBhbmQgVm90ZXIgUmVhZGluZXNzIChmaWxscyBhcyB5b3UgZmluaXNoIGFsbCA0IGRlc2tzIGFjcm9zcyA0IGNhbXBhaWduIHJvdW5kcykuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIHRpdGxlOiAnRm91ciBJbnRlcmNvbm5lY3RlZCBIdW1hbml0aWVzIERlc2tzJyxcbiAgICBib2R5OiAnQXJvdW5kIHRoZSBjZW50cmFsIENpdHkgSG9sby1UYWJsZSBzaXQgZm91ciBnbG93aW5nIHN0YXRpb25zOiBNZWRpYSBBdWRpdCAoY3lhbiksIFBzeWNob2xvZ3kgKGFtYmVyKSwgRXRoaWNzICh2aW9sZXQpLCBhbmQgTGluZ3Vpc3RpY3MgKGVtZXJhbGQpLiBFYWNoIGRlc2sgdW5sb2NrcyBhIHJlYWwtd29ybGQgUG9saWN5IEJyaWVmIHdoZW4gY29tcGxldGVkLicsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICB0aXRsZTogJ1lvdXIgRmlyc3QgQXNzaWdubWVudDogUHN5Y2hvbG9neSBEZXNrJyxcbiAgICBib2R5OiAnQ2xpY2sgb3IgdGFwIHRoZSBnbG93aW5nIGFtYmVyIFBzeWNob2xvZ3kgRGVzayAodG9wLXJpZ2h0IG9uIHRoZSBzdHVkaW8gZmxvb3IsIG9yIGluIHRoZSBib3R0b20gZG9jaykgdG8gcmVmcmFtZSBhbiBhbGFybWluZyB0cmFuc2l0IHJ1bW9yIGludG8gY2FsbSwgZXZpZGVuY2UtYmFzZWQgbGFuZ3VhZ2UhJyxcbiAgICBoaWdobGlnaHREZXNrOiAncHN5Y2gnLFxuICAgIGFjdGlvblJlcXVpcmVkOiB0cnVlLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfR1VJREVTOiBSZWNvcmQ8RGVza0lkLCBDb25jZXB0R3VpZGU+ID0ge1xuICBwc3ljaDoge1xuICAgIGlkOiAnY29uY2VwdF9wc3ljaCcsXG4gICAgZGVzazogJ3BzeWNoJyxcbiAgICBraWNrZXI6ICdOZXcgQ29uY2VwdCBcdTAwQjcgUHN5Y2hvbG9neScsXG4gICAgdGl0bGU6ICdXaGF0IElzIENvZ25pdGl2ZSBGcmFtaW5nPycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0NvZ25pdGl2ZSBmcmFtaW5nIGlzIGhvdyB0aGUgZXhhY3Qgc2FtZSBmYWN0IGZlZWxzIHRvdGFsbHkgZGlmZmVyZW50IGRlcGVuZGluZyBvbiB0aGUgd29yZHMgYW5kIGVtb3Rpb25zIHdyYXBwZWQgYXJvdW5kIGl0LiBBbGFybWlzdCBvciBcInVzLXZzLXRoZW1cIiBmcmFtaW5nIHRyaWdnZXJzIGZlYXIgYW5kIGFuZ2VyLCBtYWtpbmcgcGVvcGxlIHN0b3AgbGlzdGVuaW5nLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdFdmVyeWRheSBleGFtcGxlOiBTYXlpbmcgXCI5MCUgb2YgYnVzZXMgYXJyaXZlIG9uIHRpbWVcIiBmZWVscyByZWFzc3VyaW5nLCB3aGlsZSBcIjEgaW4gMTAgYnVzZXMgZmFpbHMgeW91IGV2ZXJ5IGRheSFcIiB1c2VzIHRoZSBzYW1lIG1hdGggdG8gc3Bhcmsgb3V0cmFnZS4gVXNlIHRoZSBzbGlkZXJzIHRvIGZpbmQgYSBjYWxtLCBob25lc3QsIGNvbW11bml0eS1taW5kZWQgdG9uZS4nLFxuICAgIGN0YUxhYmVsOiAnR290IGl0IFx1MjAxNCBPcGVuIFBzeWNob2xvZ3kgRGVzaycsXG4gIH0sXG4gIG1lZGlhOiB7XG4gICAgaWQ6ICdjb25jZXB0X21lZGlhJyxcbiAgICBkZXNrOiAnbWVkaWEnLFxuICAgIGtpY2tlcjogJ05ldyBDb25jZXB0IFx1MDBCNyBNZWRpYSBMaXRlcmFjeScsXG4gICAgdGl0bGU6ICdXaGF0IElzIEFsZ29yaXRobWljIEFtcGxpZmljYXRpb24/JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnU29jaWFsIG1lZGlhIGFsZ29yaXRobXMgcHJvbW90ZSBwb3N0cyB0aGF0IGdldCBmYXN0LCBlbW90aW9uYWwgcmVhY3Rpb25zXHUyMDE0ZXZlbiBpZiB0aGUgcG9zdCB1c2VzIGNoZXJyeS1waWNrZWQgbnVtYmVycywgbWlzc2luZyBzb3VyY2VzLCBvciBhdXRvbWF0ZWQgYm90IGFjY291bnRzIHRvIGxvb2sgbW9yZSBwb3B1bGFyIHRoYW4gaXQgcmVhbGx5IGlzLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdFdmVyeWRheSBleGFtcGxlOiBBIHZpZGVvIHNoYXJlZCA0MCwwMDAgdGltZXMgaW4gMTAgbWludXRlcyBtaWdodCBiZSBib29zdGVkIGJ5IGNvb3JkaW5hdGVkIGJvdHMgb3IgYSBjcm9wcGVkIGNoYXJ0LiBBdWRpdGluZyB0aGUgdGFjdGljcyBhbmQgYWRkaW5nIHByaW1hcnkgc291cmNlcyBoZWxwcyB2b3RlcnMgc2VlIHRoZSBmdWxsIHBpY3R1cmUuJyxcbiAgICBjdGFMYWJlbDogJ0dvdCBpdCBcdTIwMTQgT3BlbiBNZWRpYSBBdWRpdCBEZXNrJyxcbiAgfSxcbiAgZXRoaWNzOiB7XG4gICAgaWQ6ICdjb25jZXB0X2V0aGljcycsXG4gICAgZGVzazogJ2V0aGljcycsXG4gICAga2lja2VyOiAnTmV3IENvbmNlcHQgXHUwMEI3IFBoaWxvc29waHkgJiBFdGhpY3MnLFxuICAgIHRpdGxlOiAnV2hhdCBJcyB0aGUgVmVpbCBvZiBJZ25vcmFuY2U/JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnUHJvcG9zZWQgYnkgcGhpbG9zb3BoZXIgSm9obiBSYXdscywgdGhlIFZlaWwgb2YgSWdub3JhbmNlIGlzIGEgZmFpcm5lc3MgdGVzdDogaW1hZ2luZSBkZXNpZ25pbmcgY2l0eSBydWxlcyB3aXRob3V0IGtub3dpbmcgeW91ciBvd24gYWdlLCBpbmNvbWUsIGpvYiwgb3IgYWJpbGl0eS4gWW91IHdvdWxkIG5hdHVyYWxseSBtYWtlIHN1cmUgZXZlcnkgZ3JvdXAgaXMgdHJlYXRlZCBmYWlybHkhJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0V2ZXJ5ZGF5IGV4YW1wbGU6IElmIHlvdSBkaWRuXHUyMDE5dCBrbm93IHdoZXRoZXIgeW91XHUyMDE5ZCBiZSBhIHdoZWVsY2hhaXIgcmlkZXIsIGEgc2VuaW9yIG9uIGEgZml4ZWQgaW5jb21lLCBvciBhIGJ1c3kgY29tbXV0ZXIsIHlvdVx1MjAxOWQgYWRkIGFjY2Vzc2liaWxpdHkgYW5kIGZhcmUtY2FwIGNsYXVzZXMgYmVmb3JlIGFwcHJvdmluZyBhIG5ldyB0cmFuc2l0IHJ1bGUuJyxcbiAgICBjdGFMYWJlbDogJ0dvdCBpdCBcdTIwMTQgT3BlbiBFdGhpY3MgRGVzaycsXG4gIH0sXG4gIGxpbmc6IHtcbiAgICBpZDogJ2NvbmNlcHRfbGluZycsXG4gICAgZGVzazogJ2xpbmcnLFxuICAgIGtpY2tlcjogJ05ldyBDb25jZXB0IFx1MDBCNyBMaW5ndWlzdGljcyAmIFNvY2lvbG9neScsXG4gICAgdGl0bGU6ICdXaHkgVHJhbnNsYXRlIExlZ2FsIEphcmdvbj8nLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdKYXJnb24gaXMgc3BlY2lhbGl6ZWQgbGVnYWwgb3IgdGVjaG5pY2FsIHdvcmRpbmcgdGhhdCBvbmx5IGV4cGVydHMgZWFzaWx5IHVuZGVyc3RhbmQuIFdoZW4gYmFsbG90IG1lYXN1cmVzIGFyZSBwYWNrZWQgd2l0aCBqYXJnb24gb3IgcHJpbnRlZCBpbiBvbmx5IG9uZSBsYW5ndWFnZSwgd2hvbGUgbmVpZ2hib3Job29kcyBnZXQgbGVmdCBvdXQgb2YgZGVtb2NyYWN5LicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdFdmVyeWRheSBleGFtcGxlOiBSZXBsYWNpbmcgXCJtdW5pY2lwYWwgcmlnaHQtb2Ytd2F5IHByZWVtcHRpb25cIiB3aXRoIFwiZ2l2aW5nIGJ1c2VzIGEgY2xlYXIgZ3JlZW4tbGlnaHQgbGFuZVwiIGxldHMgc3R1ZGVudHMsIHBhcmVudHMsIGFuZCBtdWx0aWxpbmd1YWwgZmFtaWxpZXMgdm90ZSB3aXRoIGNvbmZpZGVuY2UuJyxcbiAgICBjdGFMYWJlbDogJ0dvdCBpdCBcdTIwMTQgT3BlbiBMaW5ndWlzdGljcyBEZXNrJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBST1VORFM6IFJvdW5kRGF0YVtdID0gW1xuICAvLyA9PT09PT09PT09PT09PT09PSBST1VORCAxID09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpbmRleDogMCxcbiAgICBiYWRnZTogJ1JvdW5kIDEgb2YgNCcsXG4gICAgdGl0bGU6ICdSdW1vcnMgb24gdGhlIEJ1cyBMaW5lJyxcbiAgICBjaXR5UHVsc2U6ICdNZWFzdXJlIFQtNyB3YXMganVzdCBhbm5vdW5jZWQuIEZseWVycyBhbmQgdmlyYWwgcG9zdHMgYXJlIGFscmVhZHkgaGVhdGluZyB1cCBuZWlnaGJvcmhvb2QgZ3JvdXAgY2hhdHMuJyxcbiAgICBwc3ljaDoge1xuICAgICAgaWQ6ICdyMV9wc3ljaCcsXG4gICAgICByb3VuZEluZGV4OiAwLFxuICAgICAgdGl0bGU6ICdSZWZyYW1lIHRoZSBEb3dudG93biBTaHV0dGxlIEZseWVyJyxcbiAgICAgIHNvdXJjZUxhYmVsOiAnVmlyYWwgTmVpZ2hib3Job29kIEZseWVyJyxcbiAgICAgIG9yaWdpbmFsUXVvdGU6XG4gICAgICAgICdcIldBUk5JTkc6IENpdHkgSGFsbFx1MjAxOXMgcm9ib3QgYnVzZXMgd2lsbCBERVNUUk9ZIG5laWdoYm9yaG9vZCBwYXJraW5nIGFuZCB0cmFwIGNvbW11dGVycyBpbiBlbmRsZXNzIGdyaWRsb2NrIHdoaWxlIGRvd250b3duIGVsaXRlcyBsYXVnaCFcIicsXG4gICAgICBzbGlkZXIxTGFiZWw6IFsnQWxhcm1pc3QgLyBGZWFyJywgJ0V2aWRlbmNlLUJhc2VkIC8gQ2FsbSddLFxuICAgICAgc2xpZGVyMkxhYmVsOiBbJ1VzLXZzLVRoZW0nLCAnU2hhcmVkIENvbW11bml0eSddLFxuICAgICAgdGFyZ2V0MTogWzY4LCA5Ml0sXG4gICAgICB0YXJnZXQyOiBbNjgsIDk1XSxcbiAgICAgIHByZXZpZXdzOiB7XG4gICAgICAgIGxvdzogJ1wiV0FSTklORzogUm9ib3QgYnVzZXMgd2lsbCB3cmVjayB5b3VyIHN0cmVldCBwYXJraW5nIHdoaWxlIGRvd250b3duIHBsYW5uZXJzIGlnbm9yZSB3b3JraW5nIGZhbWlsaWVzIVwiJyxcbiAgICAgICAgbWlkOiAnXCJNZWFzdXJlIFQtNyBhZGRzIGVsZWN0cmljIHNodXR0bGVzIG9uIDMgY29ycmlkb3JzLCB0aG91Z2ggc29tZSBkcml2ZXJzIHdvcnJ5IGFib3V0IGxvc2luZyBjdXJic2lkZSBzcG90cy5cIicsXG4gICAgICAgIGJhbGFuY2VkOlxuICAgICAgICAgICdcIk1lYXN1cmUgVC03IHByb3Bvc2VzIGVsZWN0cmljIHNodXR0bGVzIG9uIDMgYnVzeSBjb3JyaWRvcnMgdG8gY3V0IGNvbW11dGUgdGltZXMgYnkgMTglLCB3aGlsZSBrZWVwaW5nIDk0JSBvZiByZXNpZGVudGlhbCBwYXJraW5nIGFuZCBhZGRpbmcgcHVibGljIHJldmlldy5cIicsXG4gICAgICB9LFxuICAgICAgc3VjY2Vzc05vdGU6XG4gICAgICAgICdSZXBsYWNpbmcgZmVhciB0cmlnZ2VycyBhbmQgXCJ1cy12cy10aGVtXCIgYmxhbWUgd2l0aCBjb25jcmV0ZSBkYXRhICgxOCUgZmFzdGVyIGNvbW11dGVzLCA5NCUgcGFya2luZyBrZXB0KSBsb3dlcnMgZGVmZW5zaXZlbmVzcyBhbmQgaW52aXRlcyByZWFsIGNvbnZlcnNhdGlvbi4nLFxuICAgICAgYnJpZWY6IHtcbiAgICAgICAgaWQ6ICdicmllZl9yMV9wc3ljaCcsXG4gICAgICAgIHJvdW5kSW5kZXg6IDAsXG4gICAgICAgIGRlc2s6ICdwc3ljaCcsXG4gICAgICAgIHRpdGxlOiAnRGViaWFzaW5nIExvc3MtQXZlcnNpb24gRnJhbWluZycsXG4gICAgICAgIHN1bW1hcnk6ICdQZW9wbGUgcmVhY3QgdHdpY2UgYXMgc3Ryb25nbHkgdG8gZmVhcmVkIGxvc3NlcyBhcyB0byBlcXVhbCBnYWlucy4gUHJlc2VudGluZyBjbGVhciBmYWN0cyBhbG9uZ3NpZGUgc2hhcmVkIGNvbW11bml0eSBnb2FscyBrZWVwcyBjaXZpYyBkZWJhdGVzIGNvbnN0cnVjdGl2ZS4nLFxuICAgICAgICBrZXlUZXJtOiAnQ29nbml0aXZlIEZyYW1pbmcnLFxuICAgICAgICBrZXlEZWZpbml0aW9uOiAnU2hhcGluZyBob3cgYW4gYXVkaWVuY2UgaW50ZXJwcmV0cyBmYWN0cyB0aHJvdWdoIHdvcmQgY2hvaWNlLCBlbW90aW9uYWwgdG9uZSwgYW5kIHBlcnNwZWN0aXZlLicsXG4gICAgICB9LFxuICAgIH0sXG4gICAgbWVkaWE6IHtcbiAgICAgIGlkOiAncjFfbWVkaWEnLFxuICAgICAgcm91bmRJbmRleDogMCxcbiAgICAgIHRpdGxlOiAnQXVkaXQgdGhlIFwiRW1wdHkgQnVzXCIgVmlyYWwgVmlkZW8nLFxuICAgICAgaGFuZGxlOiAnQE1ldHJvQWxlcnROb3cgXHUwMEI3IDQyLjhLIHNoYXJlcyBpbiAxMSBtaW5zJyxcbiAgICAgIHZpcmFsU3RhdDogJ1x1MjZBMSBCb3QtbGlrZSBzaGFyZSBzcGlrZSBkZXRlY3RlZCcsXG4gICAgICBwb3N0Qm9keTpcbiAgICAgICAgJ1wiUFJPT0YgTWVhc3VyZSBULTcgaXMgYSB0b3RhbCB3YXN0ZSEgTG9vayBhdCB0aGlzIGJyYW5kLW5ldyBlbGVjdHJpYyBidXMgd2l0aCBaRVJPIHBhc3NlbmdlcnMgb24gT2FrIEF2ZSEgTm8gc291cmNlIG5lZWRlZFx1MjAxNGp1c3QgdXNlIHlvdXIgZXllcyEgI0NhbmNlbFQ3XCInLFxuICAgICAgdGFjdGljczogW1xuICAgICAgICB7IGlkOiAnY2hlcnJ5JywgbGFiZWw6ICdDaGVycnktUGlja2VkIFNuYXBzaG90IChmaWxtZWQgYXQgNToxNSBBTSB0ZXN0IHJ1biknLCBpc1ByZXNlbnQ6IHRydWUgfSxcbiAgICAgICAgeyBpZDogJ2JvdHMnLCBsYWJlbDogJ0JvdCBBbXBsaWZpY2F0aW9uICg0Mi44SyBzaGFyZXMgaW4gMTEgbWlucyknLCBpc1ByZXNlbnQ6IHRydWUgfSxcbiAgICAgICAgeyBpZDogJ25vc291cmNlJywgbGFiZWw6ICdNaXNzaW5nIFByaW1hcnkgU291cmNlIC8gVGltZXN0YW1wJywgaXNQcmVzZW50OiB0cnVlIH0sXG4gICAgICAgIHsgaWQ6ICdzYXRpcmUnLCBsYWJlbDogJ0xhYmVsZWQgQ29tZWR5IFNhdGlyZScsIGlzUHJlc2VudDogZmFsc2UgfSxcbiAgICAgIF0sXG4gICAgICBhY3Rpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2lnbm9yZScsXG4gICAgICAgICAgbGFiZWw6ICdMZWF2ZSBpdCBhbG9uZSBcdTIwMTQgcGVvcGxlIHdpbGwgZmlndXJlIGl0IG91dCcsXG4gICAgICAgICAgaXNCZXN0OiBmYWxzZSxcbiAgICAgICAgICBmZWVkYmFjazogJ1VuY2hlY2tlZCB2aXJhbCBjbGlwcyBzcHJlYWQgNlx1MDBENyBmYXN0ZXIgdGhhbiBjb3JyZWN0aW9ucy4gQWRkaW5nIHZlcmlmaWVkIGNvbnRleHQgZWFybHkgaGVscHMgdm90ZXJzLicsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2NvbnRleHQnLFxuICAgICAgICAgIGxhYmVsOiAnQXR0YWNoIFRyYW5zaXQgTG9nIFRpbWVzdGFtcCAmIEZsYWcgQm90IFNwaWtlJyxcbiAgICAgICAgICBpc0Jlc3Q6IHRydWUsXG4gICAgICAgICAgZmVlZGJhY2s6ICdTcG90IG9uISBTaG93aW5nIHRoZSA1OjE1IEFNIHByZS1zZXJ2aWNlIHNhZmV0eSB0ZXN0IGxvZyBhbmQgZmxhZ2dpbmcgY29vcmRpbmF0ZWQgYm90IHNoYXJlcyByZXN0b3JlcyBjbGFyaXR5IHdpdGhvdXQgYXR0YWNraW5nIHZpZXdlcnMuJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnZGVsZXRlX2FsbCcsXG4gICAgICAgICAgbGFiZWw6ICdQb3N0IGFuIGFuZ3J5IHJlcGx5IGNhbGxpbmcgc2hhcmVycyBndWxsaWJsZScsXG4gICAgICAgICAgaXNCZXN0OiBmYWxzZSxcbiAgICAgICAgICBmZWVkYmFjazogJ1NoYW1pbmcgcGVvcGxlIGluY3JlYXNlcyBwb2xhcml6YXRpb24gYW5kIG1ha2VzIHRoZW0gZG91YmxlIGRvd24gaW5zdGVhZCBvZiBjaGVja2luZyB0aGUgZmFjdHMuJyxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgJ1RoZSBjbGlwIHdhcyBmaWxtZWQgZHVyaW5nIGEgNToxNSBBTSBkcml2ZXIgc2FmZXR5IHRlc3QgYmVmb3JlIHBhc3NlbmdlciBzZXJ2aWNlIGJlZ2FuLCB0aGVuIGJvb3N0ZWQgYnkgYXV0b21hdGVkIGFjY291bnRzLicsXG4gICAgICBicmllZjoge1xuICAgICAgICBpZDogJ2JyaWVmX3IxX21lZGlhJyxcbiAgICAgICAgcm91bmRJbmRleDogMCxcbiAgICAgICAgZGVzazogJ21lZGlhJyxcbiAgICAgICAgdGl0bGU6ICdTcG90dGluZyBPdXQtb2YtQ29udGV4dCBNZWRpYScsXG4gICAgICAgIHN1bW1hcnk6ICdBbHdheXMgY2hlY2sgd2hlbiBhbmQgd2hlcmUgYSB2aXJhbCBjbGlwIHdhcyByZWNvcmRlZCwgYW5kIHdhdGNoIGZvciB1bm5hdHVyYWwgc2hhcmluZyBzcGlrZXMgZHJpdmVuIGJ5IGF1dG9tYXRlZCBhY2NvdW50cy4nLFxuICAgICAgICBrZXlUZXJtOiAnQWxnb3JpdGhtaWMgQW1wbGlmaWNhdGlvbicsXG4gICAgICAgIGtleURlZmluaXRpb246ICdXaGVuIHBsYXRmb3JtIHJhbmtpbmcgc3lzdGVtcyByYXBpZGx5IHB1c2ggaGlnaC1vdXRyYWdlIHBvc3RzIHRvIGh1Z2UgYXVkaWVuY2VzLicsXG4gICAgICB9LFxuICAgIH0sXG4gICAgZXRoaWNzOiB7XG4gICAgICBpZDogJ3IxX2V0aGljcycsXG4gICAgICByb3VuZEluZGV4OiAwLFxuICAgICAgdGl0bGU6ICdGYWlybmVzcyBUZXN0OiBFeHByZXNzIFNodXR0bGUgU3RvcHMnLFxuICAgICAgcHJvcG9zZWRSdWxlOlxuICAgICAgICAnRHJhZnQgUnVsZSAxQTogUGxhY2UgbmV3IEFJLXJvdXRlZCBlbGVjdHJpYyBzaHV0dGxlIHN0b3BzIG9ubHkgaW4gaGlnaC1mYXJlIGRvd250b3duIHRlY2ggem9uZXMgdG8gcGF5IG9mZiBjb3N0cyBmYXN0ZXIuJyxcbiAgICAgIHJlc2lkZW50czogW1xuICAgICAgICB7IGlkOiAnY29tbXV0ZXInLCBuYW1lOiAnTWF5YSBcdTAwQjcgQ29tbXV0ZXInLCByb2xlOiAnRG93bnRvd24gb2ZmaWNlIHdvcmtlcicsIGJhc2VJbXBhY3Q6ICdmYWlyJywgYmFzZU5vdGU6ICdGYXN0IHJpZGUgdG8gd29yay4nIH0sXG4gICAgICAgIHsgaWQ6ICdzZW5pb3InLCBuYW1lOiAnTXIuIEFsdmFyZXogXHUwMEI3IFNlbmlvcicsIHJvbGU6ICdFYXN0c2lkZSByZXRpcmVkIHRlYWNoZXInLCBiYXNlSW1wYWN0OiAnZXhjbHVkZWQnLCBiYXNlTm90ZTogJ05vIHNodXR0bGUgc3RvcCBuZWFyIGNsaW5pYy4nIH0sXG4gICAgICAgIHsgaWQ6ICdzdHVkZW50JywgbmFtZTogJ0Rldm9uIFx1MDBCNyBIaWdoIFNjaG9vbGVyJywgcm9sZTogJ1NvdXRoc2lkZSBzdHVkZW50JywgYmFzZUltcGFjdDogJ3N0cmFpbmVkJywgYmFzZU5vdGU6ICdNdXN0IHRyYW5zZmVyIHR3aWNlIHRvIHNjaG9vbC4nIH0sXG4gICAgICAgIHsgaWQ6ICd3aGVlbGNoYWlyJywgbmFtZTogJ1ByaXlhIFx1MDBCNyBBY2Nlc3NpYmlsaXR5IFJpZGVyJywgcm9sZTogJ1VzZXMgcG93ZXIgd2hlZWxjaGFpcicsIGJhc2VJbXBhY3Q6ICdleGNsdWRlZCcsIGJhc2VOb3RlOiAnT2xkIGJ1c2VzIGxhY2sgbGV2ZWwgYm9hcmRpbmcuJyB9LFxuICAgICAgXSxcbiAgICAgIGNsYXVzZXM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnY19jbGluaWMnLFxuICAgICAgICAgIGxhYmVsOiAnQWRkIEVhc3RzaWRlIENsaW5pYyAmIFNjaG9vbCBMb29wJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ0d1YXJhbnRlZXMgc3RvcHMgYXQgY29tbXVuaXR5IGNsaW5pY3MgYW5kIHB1YmxpYyBzY2hvb2xzIGluIGV2ZXJ5IHdhcmQuJyxcbiAgICAgICAgICBoZWxwczogeyBzZW5pb3I6ICdmYWlyJywgc3R1ZGVudDogJ2ZhaXInIH0sXG4gICAgICAgICAgaXNSZWNvbW1lbmRlZDogdHJ1ZSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnY19sZXZlbCcsXG4gICAgICAgICAgbGFiZWw6ICdNYW5kYXRlIExldmVsLUJvYXJkaW5nIFJhbXBzIG9uIEFsbCBTaHV0dGxlcycsXG4gICAgICAgICAgZGVzY3JpcHRpb246ICdFdmVyeSBuZXcgdmVoaWNsZSBpbmNsdWRlcyBhdXRvbWF0ZWQgbG93LWZsb29yIHJhbXBzIGFuZCBhdWRpbyBzdG9wIGFubm91bmNlbWVudHMuJyxcbiAgICAgICAgICBoZWxwczogeyB3aGVlbGNoYWlyOiAnZmFpcicgfSxcbiAgICAgICAgICBpc1JlY29tbWVuZGVkOiB0cnVlLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdjX3ZpcCcsXG4gICAgICAgICAgbGFiZWw6ICdPZmZlciBQcmlvcml0eSBXaS1GaSBmb3IgRXhwcmVzcyBQYXNzIEhvbGRlcnMnLFxuICAgICAgICAgIGRlc2NyaXB0aW9uOiAnQWRkcyBmYXN0ZXIgV2ktRmkgZm9yIHByZW1pdW0gbW9udGhseSBzdWJzY3JpYmVycy4nLFxuICAgICAgICAgIGhlbHBzOiB7IGNvbW11dGVyOiAnZmFpcicgfSxcbiAgICAgICAgICBpc1JlY29tbWVuZGVkOiBmYWxzZSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgICBtYXhDbGF1c2VzOiAyLFxuICAgICAgc3VjY2Vzc05vdGU6XG4gICAgICAgICdVbmRlciB0aGUgVmVpbCBvZiBJZ25vcmFuY2UsIHlvdSBwcm90ZWN0ZWQgc2VuaW9ycywgc3R1ZGVudHMsIGFuZCByaWRlcnMgd2l0aCBkaXNhYmlsaXRpZXNcdTIwMTRub3QganVzdCB0aGUgaGlnaGVzdC1wYXlpbmcgZG93bnRvd24gY29tbXV0ZXJzIScsXG4gICAgICBicmllZjoge1xuICAgICAgICBpZDogJ2JyaWVmX3IxX2V0aGljcycsXG4gICAgICAgIHJvdW5kSW5kZXg6IDAsXG4gICAgICAgIGRlc2s6ICdldGhpY3MnLFxuICAgICAgICB0aXRsZTogJ0FwcGx5aW5nIHRoZSBWZWlsIG9mIElnbm9yYW5jZScsXG4gICAgICAgIHN1bW1hcnk6ICdUZXN0aW5nIGEgdHJhbnNpdCBtYXAgd2l0aG91dCBrbm93aW5nIHdoaWNoIG5laWdoYm9yaG9vZCB5b3UgbGl2ZSBpbiBxdWlja2x5IHJldmVhbHMgc2VydmljZSBnYXBzIGFmZmVjdGluZyBzZW5pb3JzLCBzdHVkZW50cywgYW5kIHJpZGVycyB3aXRoIGRpc2FiaWxpdGllcy4nLFxuICAgICAgICBrZXlUZXJtOiAnVmVpbCBvZiBJZ25vcmFuY2UnLFxuICAgICAgICBrZXlEZWZpbml0aW9uOiAnQSBwaGlsb3NvcGhpY2FsIHRob3VnaHQgZXhwZXJpbWVudCBmb3IgZGVzaWduaW5nIGZhaXIgcnVsZXMgd2l0aG91dCBrbm93aW5nIHlvdXIgb3duIHBsYWNlIGluIHNvY2lldHkuJyxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBsaW5nOiB7XG4gICAgICBpZDogJ3IxX2xpbmcnLFxuICAgICAgcm91bmRJbmRleDogMCxcbiAgICAgIHRpdGxlOiAnVHJhbnNsYXRlIHRoZSBTaHV0dGxlIExhdW5jaCBDbGF1c2UnLFxuICAgICAgY2xhdXNlUGFydHM6IFtcbiAgICAgICAgJ01lYXN1cmUgVC03IGF1dGhvcml6ZXMgJyxcbiAgICAgICAgeyBqYXJnb25JZDogJ2oxJyB9LFxuICAgICAgICAnIGFsb25nIG1haW4gYXZlbnVlcyBhbmQgcHJvdmlkZXMgJyxcbiAgICAgICAgeyBqYXJnb25JZDogJ2oyJyB9LFxuICAgICAgICAnIGZvciBxdWFsaWZ5aW5nIGhvdXNlaG9sZHMuJyxcbiAgICAgIF0sXG4gICAgICBqYXJnb25JdGVtczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdqMScsXG4gICAgICAgICAgdGVybTogJ211bmljaXBhbCByaWdodC1vZi13YXkgcHJlZW1wdGlvbicsXG4gICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgeyBpZDogJ2EnLCB0ZXh0OiAnZ3JlZW4tbGlnaHQgcHJpb3JpdHkgbGFuZXMgZm9yIGJ1c2VzIGFuZCBzaHV0dGxlcycsIGlzQ2xlYXI6IHRydWUgfSxcbiAgICAgICAgICAgIHsgaWQ6ICdiJywgdGV4dDogJ3N0YXR1dG9yeSB2ZWhpY3VsYXIgY29ycmlkb3IgZXhjbHVzaXZpdHknLCBpc0NsZWFyOiBmYWxzZSB9LFxuICAgICAgICAgICAgeyBpZDogJ2MnLCB0ZXh0OiAnYmFubmluZyBhbGwgZmFtaWx5IGNhcnMgZnJvbSB0aGUgY2l0eScsIGlzQ2xlYXI6IGZhbHNlIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnajInLFxuICAgICAgICAgIHRlcm06ICdtZWFucy10ZXN0ZWQgZmFyZS1hYmF0ZW1lbnQgc3Vic2lkaWVzJyxcbiAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICB7IGlkOiAnYScsIHRleHQ6ICdkaXNjb3VudGVkIGJ1cyBwYXNzZXMgZm9yIGxvd2VyLWluY29tZSBmYW1pbGllcycsIGlzQ2xlYXI6IHRydWUgfSxcbiAgICAgICAgICAgIHsgaWQ6ICdiJywgdGV4dDogJ2Zpc2NhbCByZXZlbnVlIHJlZGlzdHJpYnV0aW9uIGNyZWRpdHMnLCBpc0NsZWFyOiBmYWxzZSB9LFxuICAgICAgICAgICAgeyBpZDogJ2MnLCB0ZXh0OiAnZXh0cmEgdGF4ZXMgb24gYnVzIHJpZGVycycsIGlzQ2xlYXI6IGZhbHNlIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgICBvdXRyZWFjaENoYW5uZWxzOiBbXG4gICAgICAgIHsgaWQ6ICdlcycsIGxhYmVsOiAnU3BhbmlzaCAmIE1hbmRhcmluIFByaW50ZWQgR3VpZGVzJywgcmVjb21tZW5kZWQ6IHRydWUgfSxcbiAgICAgICAgeyBpZDogJ2F1ZGlvJywgbGFiZWw6ICdMYXJnZS1QcmludCAmIEF1ZGlvIExpYnJhcnkgRWRpdGlvbnMnLCByZWNvbW1lbmRlZDogdHJ1ZSB9LFxuICAgICAgICB7IGlkOiAncGRmJywgbGFiZWw6ICdMZWdhbC1Pbmx5IDgwLVBhZ2UgUERGJywgcmVjb21tZW5kZWQ6IGZhbHNlIH0sXG4gICAgICBdLFxuICAgICAgc3VjY2Vzc05vdGU6XG4gICAgICAgICdDbGVhciBldmVyeWRheSB3b3JkaW5nIHBsdXMgbXVsdGlsaW5ndWFsIGFuZCBhdWRpbyBndWlkZXMgZW5zdXJlIHBhcmVudHMsIHN0dWRlbnRzLCBhbmQgc2VuaW9ycyBhbGwgdW5kZXJzdGFuZCB3aGF0IE1lYXN1cmUgVC03IGFjdHVhbGx5IGRvZXMhJyxcbiAgICAgIGJyaWVmOiB7XG4gICAgICAgIGlkOiAnYnJpZWZfcjFfbGluZycsXG4gICAgICAgIHJvdW5kSW5kZXg6IDAsXG4gICAgICAgIGRlc2s6ICdsaW5nJyxcbiAgICAgICAgdGl0bGU6ICdQbGFpbiBMYW5ndWFnZSBCdWlsZHMgQ2l2aWMgQWNjZXNzJyxcbiAgICAgICAgc3VtbWFyeTogJ1JlcGxhY2luZyBkZW5zZSBsZWdhbCBwaHJhc2VzIHdpdGggYWNjdXJhdGUgZXZlcnlkYXkgd29yZHNcdTIwMTRhbmQgc2hhcmluZyB0aGVtIGluIGNvbW11bml0eSBsYW5ndWFnZXNcdTIwMTR0dXJucyBjb25mdXNpbmcgYmFsbG90cyBpbnRvIGluZm9ybWVkIHZvdGVzLicsXG4gICAgICAgIGtleVRlcm06ICdMZWdhbCBKYXJnb24nLFxuICAgICAgICBrZXlEZWZpbml0aW9uOiAnVGVjaG5pY2FsIGxlZ2FsIHBocmFzaW5nIHRoYXQgY2FuIHVuaW50ZW50aW9uYWxseSBleGNsdWRlIGV2ZXJ5ZGF5IHJlYWRlcnMgZnJvbSBjaXZpYyBkZWNpc2lvbnMuJyxcbiAgICAgIH0sXG4gICAgfSxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PSBST1VORCAyID09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpbmRleDogMSxcbiAgICBiYWRnZTogJ1JvdW5kIDIgb2YgNCcsXG4gICAgdGl0bGU6ICdWaXJhbCBGZWVkcyAmIEFsZ29yaXRobSBXYXZlcycsXG4gICAgY2l0eVB1bHNlOiAnQSBtYW5pcHVsYXRlZCBidWRnZXQgY2hhcnQgaXMgdHJlbmRpbmcgb25saW5lLCBhbmQgbmVpZ2hib3Job29kIGdyb3VwcyBhcmUgYmxhbWluZyBlYWNoIG90aGVyIG92ZXIgYnVzIGxhbmUgZnVuZGluZy4nLFxuICAgIHBzeWNoOiB7XG4gICAgICBpZDogJ3IyX3BzeWNoJyxcbiAgICAgIHJvdW5kSW5kZXg6IDEsXG4gICAgICB0aXRsZTogJ1JlZnJhbWUgdGhlIFRheC1TcGxpdCBSYWRpbyBTY3JpcHQnLFxuICAgICAgc291cmNlTGFiZWw6ICdUYWxrLVJhZGlvIENhbGwtSW4gU2NyaXB0JyxcbiAgICAgIG9yaWdpbmFsUXVvdGU6XG4gICAgICAgICdcIlN1YnVyYmFuIGZhbWlsaWVzIGFyZSBnZXR0aW5nIFJPQkJFRCBibGluZCB0byBwYXkgZm9yIHNoaW55IHRlY2ggdG95cyB0aGF0IG9ubHkgZG93bnRvd24gaGlwc3RlcnMgd2lsbCBldmVyIHJpZGUhXCInLFxuICAgICAgc2xpZGVyMUxhYmVsOiBbJ091dHJhZ2UgLyBCbGFtZScsICdDYWxtIC8gRmFjdC1DaGVja2VkJ10sXG4gICAgICBzbGlkZXIyTGFiZWw6IFsnU3VidXJiIHZzLiBDaXR5JywgJ09uZSBDb25uZWN0ZWQgTWV0cm8nXSxcbiAgICAgIHRhcmdldDE6IFs3MCwgOTVdLFxuICAgICAgdGFyZ2V0MjogWzcwLCA5NV0sXG4gICAgICBwcmV2aWV3czoge1xuICAgICAgICBsb3c6ICdcIlN1YnVyYmFuIHRheHBheWVycyBhcmUgYmVpbmcgZm9yY2VkIHRvIGZ1bmQgZG93bnRvd24gdGVjaCB0b3lzIHRoZXkgd2lsbCBuZXZlciB1c2UhXCInLFxuICAgICAgICBtaWQ6ICdcIk1lYXN1cmUgVC03IHVzZXMgYSBzaGFyZWQgcmVnaW9uYWwgZnVuZCwgdGhvdWdoIHBlb3BsZSBkaXNhZ3JlZSBhYm91dCB3aGljaCBuZWlnaGJvcmhvb2RzIGJlbmVmaXQgZmlyc3QuXCInLFxuICAgICAgICBiYWxhbmNlZDpcbiAgICAgICAgICAnXCJNZWFzdXJlIFQtNyBpbnZlc3RzIGFjcm9zcyBhbGwgNSB3YXJkc1x1MjAxNGxpbmtpbmcgc3VidXJiYW4gcGFyay1hbmQtcmlkZSBodWJzIHRvIGRvd250b3duIGpvYnMgYW5kIGhvc3BpdGFsc1x1MjAxNHdpdGggYW4gaW5kZXBlbmRlbnQgcHVibGljIGJ1ZGdldCB0cmFja2VyLlwiJyxcbiAgICAgIH0sXG4gICAgICBzdWNjZXNzTm90ZTpcbiAgICAgICAgJ01vdmluZyBmcm9tIHJlZ2lvbmFsIHJpdmFscnkgKFwic3VidXJicyB2cy4gZG93bnRvd25cIikgdG8gc2hhcmVkIGJlbmVmaXRzIChcImFsbCA1IHdhcmRzIGNvbm5lY3RlZFwiKSByZWR1Y2VzIGdyb3VwIHBvbGFyaXphdGlvbi4nLFxuICAgICAgYnJpZWY6IHtcbiAgICAgICAgaWQ6ICdicmllZl9yMl9wc3ljaCcsXG4gICAgICAgIHJvdW5kSW5kZXg6IDEsXG4gICAgICAgIGRlc2s6ICdwc3ljaCcsXG4gICAgICAgIHRpdGxlOiAnT3ZlcmNvbWluZyBJbi1Hcm91cCB2cy4gT3V0LUdyb3VwIEJpYXMnLFxuICAgICAgICBzdW1tYXJ5OiAnU29jaWFsIHBzeWNob2xvZ3kgc2hvd3MgdGhhdCBmcmFtaW5nIGEgcG9saWN5IGFzIFwidXMgdnMuIHRoZW1cIiBoYXJkZW5zIHRyaWJhbCBkaXZpZGVzLiBIaWdobGlnaHRpbmcgc2hhcmVkIG5laWdoYm9yaG9vZCBnb2FscyBidWlsZHMgY29vcGVyYXRpb24uJyxcbiAgICAgICAga2V5VGVybTogJ0luLUdyb3VwIEJpYXMnLFxuICAgICAgICBrZXlEZWZpbml0aW9uOiAnVGhlIHRlbmRlbmN5IHRvIGZhdm9yIHBlb3BsZSB3ZSBzZWUgYXMgcGFydCBvZiBvdXIgb3duIGdyb3VwIHdoaWxlIHZpZXdpbmcgb3V0c2lkZXJzIHdpdGggc3VzcGljaW9uLicsXG4gICAgICB9LFxuICAgIH0sXG4gICAgbWVkaWE6IHtcbiAgICAgIGlkOiAncjJfbWVkaWEnLFxuICAgICAgcm91bmRJbmRleDogMSxcbiAgICAgIHRpdGxlOiAnQXVkaXQgdGhlIFRydW5jYXRlZCBCdWRnZXQgR3JhcGgnLFxuICAgICAgaGFuZGxlOiAnQENpdmljV2F0Y2hEYWlseSBcdTAwQjcgMTkuNEsgcmVwb3N0cycsXG4gICAgICB2aXJhbFN0YXQ6ICdcdUQ4M0RcdURDQ0EgQWx0ZXJlZCBZLWF4aXMgZGV0ZWN0ZWQnLFxuICAgICAgcG9zdEJvZHk6XG4gICAgICAgICdcIlNIT0NLSU5HOiBCdXMgbWFpbnRlbmFuY2UgY29zdHMgU0tZUk9DS0VURUQgNTAwJSBhZnRlciBlbGVjdHJpYyBwaWxvdHMhIChHcmFwaCBZLWF4aXMgc3RhcnRzIGF0ICQ5LjhNIGFuZCBlbmRzIGF0ICQxMC4wTVx1MjAxNG1ha2luZyBhIDIlIHJpc2UgbG9vayBsaWtlIGEgY2xpZmYhKVwiJyxcbiAgICAgIHRhY3RpY3M6IFtcbiAgICAgICAgeyBpZDogJ2F4aXMnLCBsYWJlbDogJ01pc2xlYWRpbmcgVHJ1bmNhdGVkIFktQXhpcyBDaGFydCcsIGlzUHJlc2VudDogdHJ1ZSB9LFxuICAgICAgICB7IGlkOiAnZXhhZycsIGxhYmVsOiAnU2Vuc2F0aW9uYWxpemVkIEhlYWRsaW5lIChcIjUwMCUgU2t5cm9ja2V0XCIpJywgaXNQcmVzZW50OiB0cnVlIH0sXG4gICAgICAgIHsgaWQ6ICdwZWVyJywgbGFiZWw6ICdQZWVyLVJldmlld2VkIEluZGVwZW5kZW50IEF1ZGl0JywgaXNQcmVzZW50OiBmYWxzZSB9LFxuICAgICAgXSxcbiAgICAgIGFjdGlvbnM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAncmVjaGFydCcsXG4gICAgICAgICAgbGFiZWw6ICdQdWJsaXNoIFplcm8tQmFzZWxpbmUgQ2hhcnQgJiBGdWxsIENpdHkgTGVkZ2VyJyxcbiAgICAgICAgICBpc0Jlc3Q6IHRydWUsXG4gICAgICAgICAgZmVlZGJhY2s6ICdHcmVhdCBtZWRpYSBsaXRlcmFjeSEgU2hvd2luZyB0aGUgaG9uZXN0IDAtdG8tJDEyTSBheGlzIHJldmVhbHMgdGhlIGFjdHVhbCAyJSBzZWFzb25hbCBjaGFuZ2UgY2xlYXJseS4nLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdoaWRlJyxcbiAgICAgICAgICBsYWJlbDogJ0Jsb2NrIGV2ZXJ5b25lIHdobyBzaGFyZWQgdGhlIGNoYXJ0JyxcbiAgICAgICAgICBpc0Jlc3Q6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrOiAnQmxvY2tpbmcgdmlld2VycyB3aXRob3V0IHNob3dpbmcgdGhlIGFjY3VyYXRlIGNoYXJ0IGZ1ZWxzIHN1c3BpY2lvbiBpbnN0ZWFkIG9mIHRlYWNoaW5nIGNoYXJ0IGxpdGVyYWN5LicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICdDcm9wcGluZyBhIGdyYXBoXHUyMDE5cyB2ZXJ0aWNhbCBheGlzIGlzIGEgY2xhc3NpYyB2aXN1YWwgdHJpY2sgdGhhdCBtYWtlcyB0aW55IGRpZmZlcmVuY2VzIGxvb2sgZHJhbWF0aWMuJyxcbiAgICAgIGJyaWVmOiB7XG4gICAgICAgIGlkOiAnYnJpZWZfcjJfbWVkaWEnLFxuICAgICAgICByb3VuZEluZGV4OiAxLFxuICAgICAgICBkZXNrOiAnbWVkaWEnLFxuICAgICAgICB0aXRsZTogJ1Zpc3VhbCBMaXRlcmFjeSAmIFRydW5jYXRlZCBBeGVzJyxcbiAgICAgICAgc3VtbWFyeTogJ0Fsd2F5cyBpbnNwZWN0IHRoZSBudW1iZXJzIG9uIGEgY2hhcnRcdTIwMTlzIHZlcnRpY2FsIGF4aXMuIEEgY3JvcHBlZCBiYXNlbGluZSBjYW4gdHVybiBhIDIlIHNoaWZ0IGludG8gYSBzY2FyeS1sb29raW5nIGNsaWZmLicsXG4gICAgICAgIGtleVRlcm06ICdUcnVuY2F0ZWQgQXhpcycsXG4gICAgICAgIGtleURlZmluaXRpb246ICdTdGFydGluZyBhIGdyYXBoIGFib3ZlIHplcm8gdG8gdmlzdWFsbHkgZXhhZ2dlcmF0ZSBzbWFsbCBjaGFuZ2VzIGluIGRhdGEuJyxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBldGhpY3M6IHtcbiAgICAgIGlkOiAncjJfZXRoaWNzJyxcbiAgICAgIHJvdW5kSW5kZXg6IDEsXG4gICAgICB0aXRsZTogJ0ZhaXJuZXNzIFRlc3Q6IE5pZ2h0LVNoaWZ0IEFJIFJvdXRpbmcnLFxuICAgICAgcHJvcG9zZWRSdWxlOlxuICAgICAgICAnRHJhZnQgUnVsZSAyQjogTGV0IHRoZSBBSSBzaHV0IG9mZiBsb3ctcmlkZXJzaGlwIGJ1cyByb3V0ZXMgYWZ0ZXIgOSBQTSBhdXRvbWF0aWNhbGx5IHRvIHNhdmUgZWxlY3RyaWNpdHkuJyxcbiAgICAgIHJlc2lkZW50czogW1xuICAgICAgICB7IGlkOiAnY29tbXV0ZXInLCBuYW1lOiAnTWF5YSBcdTAwQjcgQ29tbXV0ZXInLCByb2xlOiAnOS10by01IG9mZmljZSBzY2hlZHVsZScsIGJhc2VJbXBhY3Q6ICdmYWlyJywgYmFzZU5vdGU6ICdBbHJlYWR5IGhvbWUgYnkgNiBQTS4nIH0sXG4gICAgICAgIHsgaWQ6ICdnaWcnLCBuYW1lOiAnQ2FybG9zIFx1MDBCNyBOaWdodC1TaGlmdCBOdXJzZSAmIEdpZyBXb3JrZXInLCByb2xlOiAnSG9zcGl0YWwgc2hpZnQgZW5kcyBhdCAxMSBQTScsIGJhc2VJbXBhY3Q6ICdleGNsdWRlZCcsIGJhc2VOb3RlOiAnU3RyYW5kZWQgd2l0aG91dCBzYWZlIGxhdGUgcmlkZS4nIH0sXG4gICAgICAgIHsgaWQ6ICdzdHVkZW50JywgbmFtZTogJ0Rldm9uIFx1MDBCNyBFdmVuaW5nIFN0dWR5Jywgcm9sZTogJ0xpYnJhcnkgJiBldmVuaW5nIHNoaWZ0JywgYmFzZUltcGFjdDogJ3N0cmFpbmVkJywgYmFzZU5vdGU6ICdMb25nIGRhcmsgd2FsayBob21lLicgfSxcbiAgICAgICAgeyBpZDogJ3NlbmlvcicsIG5hbWU6ICdNci4gQWx2YXJleiBcdTAwQjcgU2VuaW9yJywgcm9sZTogJ0V2ZW5pbmcgZmFtaWx5IGRpbm5lcnMnLCBiYXNlSW1wYWN0OiAnc3RyYWluZWQnLCBiYXNlTm90ZTogJ0xpbWl0ZWQgc2FmZSBldmVuaW5nIG1vYmlsaXR5LicgfSxcbiAgICAgIF0sXG4gICAgICBjbGF1c2VzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2Nfb25kZW1hbmQnLFxuICAgICAgICAgIGxhYmVsOiAnR3VhcmFudGVlIE9uLURlbWFuZCBNaWNyby1TaHV0dGxlcyBBZnRlciA5IFBNJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ1JlcGxhY2VzIGVtcHR5IGxhcmdlIGJ1c2VzIHdpdGggc21hbGxlciBlbGVjdHJpYyB2YW5zIHRoYXQgc3RpbGwgc2VydmUgZXZlcnkgbGF0ZS1uaWdodCBzdG9wIHdpdGhpbiAxMiBtaW51dGVzLicsXG4gICAgICAgICAgaGVscHM6IHsgZ2lnOiAnZmFpcicsIHN0dWRlbnQ6ICdmYWlyJywgc2VuaW9yOiAnZmFpcicgfSxcbiAgICAgICAgICBpc1JlY29tbWVuZGVkOiB0cnVlLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdjX2N1dG9mZicsXG4gICAgICAgICAgbGFiZWw6ICdTYXZlIEVuZXJneSBieSBFbmRpbmcgU2VydmljZSBhdCA4OjMwIFBNJyxcbiAgICAgICAgICBkZXNjcmlwdGlvbjogJ0N1dHMgcG93ZXIgYmlsbHMgc2xpZ2h0bHkgYnV0IGxlYXZlcyBsYXRlIHdvcmtlcnMgd2l0aG91dCB0cmFuc2l0LicsXG4gICAgICAgICAgaGVscHM6IHt9LFxuICAgICAgICAgIGlzUmVjb21tZW5kZWQ6IGZhbHNlLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIG1heENsYXVzZXM6IDEsXG4gICAgICBzdWNjZXNzTm90ZTpcbiAgICAgICAgJ1NtYXJ0IGV0aGljYWwgZW5naW5lZXJpbmchIE9uLWRlbWFuZCBlbGVjdHJpYyBtaWNyby1zaHV0dGxlcyBzYXZlIGVuZXJneSAqYW5kKiBrZWVwIG5pZ2h0LXNoaWZ0IHdvcmtlcnMsIHN0dWRlbnRzLCBhbmQgc2VuaW9ycyBzYWZlbHkgY29ubmVjdGVkLicsXG4gICAgICBicmllZjoge1xuICAgICAgICBpZDogJ2JyaWVmX3IyX2V0aGljcycsXG4gICAgICAgIHJvdW5kSW5kZXg6IDEsXG4gICAgICAgIGRlc2s6ICdldGhpY3MnLFxuICAgICAgICB0aXRsZTogJ1Byb3RlY3RpbmcgRXNzZW50aWFsIE5pZ2h0LVNoaWZ0IFJpZGVycycsXG4gICAgICAgIHN1bW1hcnk6ICdQdXJlIGVmZmljaWVuY3kgYWxnb3JpdGhtcyBvZnRlbiBvdmVybG9vayBzbWFsbCBncm91cHMgd2l0aCB2aXRhbCBuZWVkcy4gRXRoaWNhbCBwb2xpY3kgcGFpcnMgZW5lcmd5IHNhdmluZ3Mgd2l0aCB1bml2ZXJzYWwgbGF0ZS1uaWdodCBhY2Nlc3MuJyxcbiAgICAgICAga2V5VGVybTogJ0FsZ29yaXRobWljIEVxdWl0eScsXG4gICAgICAgIGtleURlZmluaXRpb246ICdFbnN1cmluZyBhdXRvbWF0ZWQgc3lzdGVtcyBzZXJ2ZSBhbGwgY29tbXVuaXR5IG1lbWJlcnMgZmFpcmx5LCBub3Qgb25seSB0aGUgbGFyZ2VzdCBvciB3ZWFsdGhpZXN0IGdyb3Vwcy4nLFxuICAgICAgfSxcbiAgICB9LFxuICAgIGxpbmc6IHtcbiAgICAgIGlkOiAncjJfbGluZycsXG4gICAgICByb3VuZEluZGV4OiAxLFxuICAgICAgdGl0bGU6ICdUcmFuc2xhdGUgdGhlIEFJIERhdGEgUHJpdmFjeSBOb3RpY2UnLFxuICAgICAgY2xhdXNlUGFydHM6IFtcbiAgICAgICAgJ1NodXR0bGUgc2Vuc29ycyB1c2UgJyxcbiAgICAgICAgeyBqYXJnb25JZDogJ2oxJyB9LFxuICAgICAgICAnIGFuZCBlbmZvcmNlICcsXG4gICAgICAgIHsgamFyZ29uSWQ6ICdqMicgfSxcbiAgICAgICAgJyBzbyByaWRlcnMgc3RheSBwcm90ZWN0ZWQuJyxcbiAgICAgIF0sXG4gICAgICBqYXJnb25JdGVtczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdqMScsXG4gICAgICAgICAgdGVybTogJ2Fub255bWl6ZWQgZWRnZS10ZWxlbWV0cnkgYWdncmVnYXRpb24nLFxuICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgIHsgaWQ6ICdhJywgdGV4dDogJ2NvdW50aW5nIHJpZGVycyB3aXRob3V0IHNhdmluZyBmYWNlcyBvciBuYW1lcycsIGlzQ2xlYXI6IHRydWUgfSxcbiAgICAgICAgICAgIHsgaWQ6ICdiJywgdGV4dDogJ2RlY2VudHJhbGl6ZWQgYmlvbWV0cmljIG5vZGUgaW5nZXN0aW9uJywgaXNDbGVhcjogZmFsc2UgfSxcbiAgICAgICAgICAgIHsgaWQ6ICdjJywgdGV4dDogJ3Bvc3RpbmcgcmlkZXIgcGhvdG9zIG9uIGNpdHkgd2Vic2l0ZXMnLCBpc0NsZWFyOiBmYWxzZSB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2oyJyxcbiAgICAgICAgICB0ZXJtOiAnemVyby1yZXRlbnRpb24gdGhpcmQtcGFydHkgbm9uLW1vbmV0aXphdGlvbicsXG4gICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgeyBpZDogJ2EnLCB0ZXh0OiAnbmV2ZXIgc2VsbGluZyBvciBrZWVwaW5nIHBlcnNvbmFsIHJpZGVyIGRhdGEnLCBpc0NsZWFyOiB0cnVlIH0sXG4gICAgICAgICAgICB7IGlkOiAnYicsIHRleHQ6ICdjb21tZXJjaWFsIGRhdGEtYnJva2VyYWdlIGV4Y2x1c2lvbiBjb3ZlbmFudHMnLCBpc0NsZWFyOiBmYWxzZSB9LFxuICAgICAgICAgICAgeyBpZDogJ2MnLCB0ZXh0OiAnc2VsbGluZyByaWRlIGxvZ3MgdG8gYWR2ZXJ0aXNlcnMnLCBpc0NsZWFyOiBmYWxzZSB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgICAgb3V0cmVhY2hDaGFubmVsczogW1xuICAgICAgICB7IGlkOiAndmknLCBsYWJlbDogJ1ZpZXRuYW1lc2UgJiBBcmFiaWMgQ29tbXVuaXR5IFJhZGlvJywgcmVjb21tZW5kZWQ6IHRydWUgfSxcbiAgICAgICAgeyBpZDogJ3lvdXRoJywgbGFiZWw6ICdTdHVkZW50IENpdmljIFZpc3VhbCBFeHBsYWluZXInLCByZWNvbW1lbmRlZDogdHJ1ZSB9LFxuICAgICAgICB7IGlkOiAnZm9vdG5vdGUnLCBsYWJlbDogJ1RpbnkgNnB0IEJhY2stUGFnZSBGb290bm90ZScsIHJlY29tbWVuZGVkOiBmYWxzZSB9LFxuICAgICAgXSxcbiAgICAgIHN1Y2Nlc3NOb3RlOlxuICAgICAgICAnUmVzaWRlbnRzIGltbWVkaWF0ZWx5IGZlZWwgc2FmZXIgd2hlbiBwcml2YWN5IHByb21pc2VzIGFyZSB3cml0dGVuIGluIHBsYWluLCB2ZXJpZmlhYmxlIEVuZ2xpc2ggYW5kIHNoYXJlZCBhY3Jvc3MgY29tbXVuaXR5IHJhZGlvIGFuZCBzY2hvb2xzIScsXG4gICAgICBicmllZjoge1xuICAgICAgICBpZDogJ2JyaWVmX3IyX2xpbmcnLFxuICAgICAgICByb3VuZEluZGV4OiAxLFxuICAgICAgICBkZXNrOiAnbGluZycsXG4gICAgICAgIHRpdGxlOiAnVHJhbnNwYXJlbnQgUHJpdmFjeSBDb21tdW5pY2F0aW9uJyxcbiAgICAgICAgc3VtbWFyeTogJ1doZW4gcGVvcGxlIGNhblx1MjAxOXQgdW5kZXJzdGFuZCBhIHByaXZhY3kgcG9saWN5LCB0aGV5IGFzc3VtZSB0aGUgd29yc3QuIFBsYWluIGxhbmd1YWdlIGJ1aWxkcyBlYXJuZWQgdHJ1c3QuJyxcbiAgICAgICAga2V5VGVybTogJ0luY2x1c2l2ZSBPdXRyZWFjaCcsXG4gICAgICAgIGtleURlZmluaXRpb246ICdTaGFyaW5nIGNpdmljIGluZm9ybWF0aW9uIGluIHRoZSBsYW5ndWFnZXMsIGZvcm1hdHMsIGFuZCBsb2NhbCBjaGFubmVscyByZWFsIGNvbW11bml0aWVzIGFjdHVhbGx5IHVzZS4nLFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09IFJPVU5EIDMgPT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGluZGV4OiAyLFxuICAgIGJhZGdlOiAnUm91bmQgMyBvZiA0JyxcbiAgICB0aXRsZTogJ0FJIFJvdXRpbmcgJiBGYWlybmVzcyBSdWxlcycsXG4gICAgY2l0eVB1bHNlOiAnV2l0aCBlbGVjdGlvbiB3ZWVrIGFwcHJvYWNoaW5nLCByZXNpZGVudHMgYXJlIGFza2luZyB0b3VnaCBxdWVzdGlvbnMgYWJvdXQgQUkgc2FmZXR5LCBqb2IgdHJhbnNpdGlvbnMsIGFuZCBhbGdvcml0aG1pYyBiaWFzLicsXG4gICAgcHN5Y2g6IHtcbiAgICAgIGlkOiAncjNfcHN5Y2gnLFxuICAgICAgcm91bmRJbmRleDogMixcbiAgICAgIHRpdGxlOiAnUmVmcmFtZSB0aGUgRHJpdmVyIEF1dG9tYXRpb24gRGViYXRlJyxcbiAgICAgIHNvdXJjZUxhYmVsOiAnQ29tbXVuaXR5IEZvcnVtIFBvc3RlcicsXG4gICAgICBvcmlnaW5hbFF1b3RlOlxuICAgICAgICAnXCJBSSBhbGdvcml0aG1zIGFyZSBjb21pbmcgdG8gUkVQTEFDRSBodW1hbiBidXMgZHJpdmVycyBvdmVybmlnaHQgYW5kIGhhbmQgb3VyIHN0cmVldHMgdG8gc291bGxlc3MgbWFjaGluZXMhXCInLFxuICAgICAgc2xpZGVyMUxhYmVsOiBbJ1BhbmljIC8gQ2F0YXN0cm9waGUnLCAnR3JvdW5kZWQgLyBTb2x1dGlvbi1Gb2N1c2VkJ10sXG4gICAgICBzbGlkZXIyTGFiZWw6IFsnSHVtYW4gdnMuIE1hY2hpbmUnLCAnSHVtYW4tQ2VudGVyZWQgUGFydG5lcnNoaXAnXSxcbiAgICAgIHRhcmdldDE6IFs3MCwgOTVdLFxuICAgICAgdGFyZ2V0MjogWzcwLCA5NV0sXG4gICAgICBwcmV2aWV3czoge1xuICAgICAgICBsb3c6ICdcIlNvdWxsZXNzIEFJIG1hY2hpbmVzIGFyZSB0YWtpbmcgb3ZlciBvdXIgc3RyZWV0cyBhbmQgZmlyaW5nIHZldGVyYW4gZHJpdmVycyBvdmVybmlnaHQhXCInLFxuICAgICAgICBtaWQ6ICdcIk1lYXN1cmUgVC03IGludHJvZHVjZXMgQUkgcm91dGluZyB0b29scywgd2hpY2ggbWF5IGNoYW5nZSBzb21lIHRyYW5zaXQgam9icyBvdmVyIHRpbWUuXCInLFxuICAgICAgICBiYWxhbmNlZDpcbiAgICAgICAgICAnXCJNZWFzdXJlIFQtNyBrZWVwcyB0cmFpbmVkIGh1bWFuIFRyYW5zaXQgQW1iYXNzYWRvcnMgb24gZXZlcnkgc2h1dHRsZSBhbmQgZnVuZHMgcGFpZCB1cHNraWxsaW5nIHNvIGN1cnJlbnQgZHJpdmVycyBsZWFkIHNhZmV0eSBhbmQgcmlkZXIgc3VwcG9ydC5cIicsXG4gICAgICB9LFxuICAgICAgc3VjY2Vzc05vdGU6XG4gICAgICAgICdBY2tub3dsZWRnaW5nIHJlYWwgam9iIHdvcnJpZXMgd2hpbGUgc2hvd2luZyBjb25jcmV0ZSBodW1hbi1jZW50ZXJlZCBzYWZlZ3VhcmRzIGNhbG1zIGFueGlldHkgYW5kIGJ1aWxkcyB0cnVzdC4nLFxuICAgICAgYnJpZWY6IHtcbiAgICAgICAgaWQ6ICdicmllZl9yM19wc3ljaCcsXG4gICAgICAgIHJvdW5kSW5kZXg6IDIsXG4gICAgICAgIGRlc2s6ICdwc3ljaCcsXG4gICAgICAgIHRpdGxlOiAnVmFsaWRhdGluZyBDb25jZXJucyBXaXRob3V0IFBhbmljJyxcbiAgICAgICAgc3VtbWFyeTogJ0VtcGF0aHkgcGx1cyBjb25jcmV0ZSBwbGFucyB3b3JrcyBmYXIgYmV0dGVyIHRoYW4gZGlzbWlzc2luZyBmZWFycyBvciBzdG9raW5nIGNhdGFzdHJvcGhlLicsXG4gICAgICAgIGtleVRlcm06ICdDYXRhc3Ryb3BoaXppbmcnLFxuICAgICAgICBrZXlEZWZpbml0aW9uOiAnRnJhbWluZyBhIG1hbmFnZWFibGUgY2hhbGxlbmdlIGFzIGFuIHVuYXZvaWRhYmxlIGRpc2FzdGVyLCB3aGljaCBzcGlrZXMgc3RyZXNzIGFuZCBibG9ja3MgcHJvYmxlbS1zb2x2aW5nLicsXG4gICAgICB9LFxuICAgIH0sXG4gICAgbWVkaWE6IHtcbiAgICAgIGlkOiAncjNfbWVkaWEnLFxuICAgICAgcm91bmRJbmRleDogMixcbiAgICAgIHRpdGxlOiAnQXVkaXQgdGhlIFN5bnRoZXRpYyBRdW90ZSBHcmFwaGljJyxcbiAgICAgIGhhbmRsZTogJ0BNZXRyb1J1bW9yczI0NyBcdTAwQjcgMzEuMksgc2hhcmVzJyxcbiAgICAgIHZpcmFsU3RhdDogJ1x1MjZBMFx1RkUwRiBVbnZlcmlmaWVkIHF1b3RlIGNhcmQnLFxuICAgICAgcG9zdEJvZHk6XG4gICAgICAgICdcIkJSRUFLSU5HIFFVT1RFIGZyb20gVHJhbnNpdCBDaGllZjogXFwnV2UgZG9uXHUyMDE5dCBjYXJlIGlmIGJ1c2VzIHNraXAgb2xkZXIgbmVpZ2hib3Job29kcywgdGhlIEFJIGRlY2lkZXMgZXZlcnl0aGluZyFcXCcgXHUyMDE0IFNoYXJlIGJlZm9yZSB0aGV5IGRlbGV0ZSBpdCFcIicsXG4gICAgICB0YWN0aWNzOiBbXG4gICAgICAgIHsgaWQ6ICdmYWtlcXVvdGUnLCBsYWJlbDogJ0ZhYnJpY2F0ZWQgLyBPdXQtb2YtQ29udGV4dCBRdW90ZSBHcmFwaGljJywgaXNQcmVzZW50OiB0cnVlIH0sXG4gICAgICAgIHsgaWQ6ICd1cmdlbmN5JywgbGFiZWw6ICdGYWxzZSBVcmdlbmN5IChcIlNoYXJlIGJlZm9yZSB0aGV5IGRlbGV0ZSBpdCFcIiknLCBpc1ByZXNlbnQ6IHRydWUgfSxcbiAgICAgICAgeyBpZDogJ3RyYW5zY3JpcHQnLCBsYWJlbDogJ0xpbmtlZCBPZmZpY2lhbCBUb3duIEhhbGwgVHJhbnNjcmlwdCcsIGlzUHJlc2VudDogZmFsc2UgfSxcbiAgICAgIF0sXG4gICAgICBhY3Rpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3ZlcmlmeScsXG4gICAgICAgICAgbGFiZWw6ICdMaW5rIEZ1bGwgVG93biBIYWxsIFZpZGVvICYgUHVibGljIFRyYW5zY3JpcHQnLFxuICAgICAgICAgIGlzQmVzdDogdHJ1ZSxcbiAgICAgICAgICBmZWVkYmFjazogJ0V4Y2VsbGVudCEgTGlua2luZyB0aGUgZnVsbCB1bmVkaXRlZCB0cmFuc2NyaXB0IHNob3dzIHRoZSBxdW90ZSB3YXMgZmFicmljYXRlZCBhbmQgdGVhY2hlcyB2b3RlcnMgdG8gY2hlY2sgcHJpbWFyeSByZWNvcmRpbmdzLicsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3JlcG9zdCcsXG4gICAgICAgICAgbGFiZWw6ICdRdW90ZS10d2VldCBpdCB3aXRoIFwiSXMgdGhpcyB0cnVlPyFcIicsXG4gICAgICAgICAgaXNCZXN0OiBmYWxzZSxcbiAgICAgICAgICBmZWVkYmFjazogJ0FtcGxpZnlpbmcgdW52ZXJpZmllZCBydW1vcnNcdTIwMTRldmVuIHRvIGFzayBxdWVzdGlvbnNcdTIwMTRmZWVkcyB0aGUgYWxnb3JpdGhtIGFuZCBzcHJlYWRzIHRoZSBmYWxzZWhvb2QgZnVydGhlci4nLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAnVXJnZW50IFwic2hhcmUgYmVmb3JlIGl0XHUyMDE5cyBkZWxldGVkIVwiIHByb21wdHMgYXJlIGRlc2lnbmVkIHRvIGJ5cGFzcyB5b3VyIGNyaXRpY2FsIHRoaW5raW5nIGJlZm9yZSB5b3UgdmVyaWZ5IHRoZSBzb3VyY2UuJyxcbiAgICAgIGJyaWVmOiB7XG4gICAgICAgIGlkOiAnYnJpZWZfcjNfbWVkaWEnLFxuICAgICAgICByb3VuZEluZGV4OiAyLFxuICAgICAgICBkZXNrOiAnbWVkaWEnLFxuICAgICAgICB0aXRsZTogJ1Jlc2lzdGluZyBGYWxzZSBVcmdlbmN5JyxcbiAgICAgICAgc3VtbWFyeTogJ1BocmFzZXMgbGlrZSBcInNoYXJlIGJlZm9yZSB0aGV5IGRlbGV0ZSB0aGlzXCIgZXhwbG9pdCBlbW90aW9uIHRvIHN0b3AgeW91IGZyb20gY2hlY2tpbmcgcHJpbWFyeSB0cmFuc2NyaXB0cyBvciByZWNvcmRpbmdzLicsXG4gICAgICAgIGtleVRlcm06ICdQcmltYXJ5IFNvdXJjZSBWZXJpZmljYXRpb24nLFxuICAgICAgICBrZXlEZWZpbml0aW9uOiAnQ2hlY2tpbmcgdGhlIG9yaWdpbmFsIHJlY29yZGluZywgZG9jdW1lbnQsIG9yIGRhdGFzZXQgaW5zdGVhZCBvZiB0cnVzdGluZyBhIHNjcmVlbnNob3Qgb3IgbWVtZS4nLFxuICAgICAgfSxcbiAgICB9LFxuICAgIGV0aGljczoge1xuICAgICAgaWQ6ICdyM19ldGhpY3MnLFxuICAgICAgcm91bmRJbmRleDogMixcbiAgICAgIHRpdGxlOiAnRmFpcm5lc3MgVGVzdDogU3VyZ2UtUHJpY2luZyBBSSBBbGdvcml0aG0nLFxuICAgICAgcHJvcG9zZWRSdWxlOlxuICAgICAgICAnRHJhZnQgUnVsZSAzQzogQWxsb3cgQUkgdG8gcmFpc2Ugc2h1dHRsZSBmYXJlcyBhdXRvbWF0aWNhbGx5IGR1cmluZyByYWluc3Rvcm1zIGFuZCBydXNoIGhvdXIgdG8gYmFsYW5jZSBkZW1hbmQuJyxcbiAgICAgIHJlc2lkZW50czogW1xuICAgICAgICB7IGlkOiAnY29tbXV0ZXInLCBuYW1lOiAnTWF5YSBcdTAwQjcgQ29tbXV0ZXInLCByb2xlOiAnU2FsYXJpZWQgd29ya2VyJywgYmFzZUltcGFjdDogJ3N0cmFpbmVkJywgYmFzZU5vdGU6ICdVbnByZWRpY3RhYmxlIHdlZWtseSBidWRnZXQuJyB9LFxuICAgICAgICB7IGlkOiAnZ2lnJywgbmFtZTogJ0NhcmxvcyBcdTAwQjcgSG91cmx5IFdvcmtlcicsIHJvbGU6ICdGaXhlZCBob3VybHkgd2FnZScsIGJhc2VJbXBhY3Q6ICdleGNsdWRlZCcsIGJhc2VOb3RlOiAnQ2Fubm90IGFmZm9yZCBzdWRkZW4gM1x1MDBENyByYWluIGZhcmVzLicgfSxcbiAgICAgICAgeyBpZDogJ3N0dWRlbnQnLCBuYW1lOiAnRGV2b24gXHUwMEI3IEhpZ2ggU2Nob29sZXInLCByb2xlOiAnU3R1ZGVudCBhbGxvd2FuY2UnLCBiYXNlSW1wYWN0OiAnZXhjbHVkZWQnLCBiYXNlTm90ZTogJ1ByaWNlZCBvdXQgZHVyaW5nIHJhaW55IG1vcm5pbmdzLicgfSxcbiAgICAgICAgeyBpZDogJ3NlbmlvcicsIG5hbWU6ICdNci4gQWx2YXJleiBcdTAwQjcgU2VuaW9yJywgcm9sZTogJ0ZpeGVkIHBlbnNpb24nLCBiYXNlSW1wYWN0OiAnZXhjbHVkZWQnLCBiYXNlTm90ZTogJ1N0cmFuZGVkIGR1cmluZyBiYWQgd2VhdGhlci4nIH0sXG4gICAgICBdLFxuICAgICAgY2xhdXNlczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdjX2NhcCcsXG4gICAgICAgICAgbGFiZWw6ICdCYW4gV2VhdGhlciBTdXJnZSBQcmljaW5nICYgQ2FwIEFsbCBGYXJlcycsXG4gICAgICAgICAgZGVzY3JpcHRpb246ICdLZWVwcyBmYXJlcyBmbGF0IGFuZCBwcmVkaWN0YWJsZSBpbiByYWluLCBoZWF0d2F2ZXMsIGFuZCBydXNoIGhvdXIsIHdpdGggZnJlZSBzdHVkZW50IGFuZCBzZW5pb3IgcGFzc2VzLicsXG4gICAgICAgICAgaGVscHM6IHsgY29tbXV0ZXI6ICdmYWlyJywgZ2lnOiAnZmFpcicsIHN0dWRlbnQ6ICdmYWlyJywgc2VuaW9yOiAnZmFpcicgfSxcbiAgICAgICAgICBpc1JlY29tbWVuZGVkOiB0cnVlLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdjX3N1cmdlJyxcbiAgICAgICAgICBsYWJlbDogJ0FsbG93IDIuNVx1MDBENyBSYWluc3Rvcm0gU3VyZ2UgRmVlcycsXG4gICAgICAgICAgZGVzY3JpcHRpb246ICdSYWlzZXMgZXh0cmEgcmV2ZW51ZSBkdXJpbmcgc3Rvcm1zIGF0IHJpZGVyc1x1MjAxOSBleHBlbnNlLicsXG4gICAgICAgICAgaGVscHM6IHt9LFxuICAgICAgICAgIGlzUmVjb21tZW5kZWQ6IGZhbHNlLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIG1heENsYXVzZXM6IDEsXG4gICAgICBzdWNjZXNzTm90ZTpcbiAgICAgICAgJ1Rocm91Z2ggdGhlIFZlaWwgb2YgSWdub3JhbmNlLCBmbGF0IHByZWRpY3RhYmxlIGZhcmVzIHByb3RlY3QgZXZlcnlvbmUgd2hlbiB0aGV5IG5lZWQgdHJhbnNpdCBtb3N0XHUyMDE0ZXNwZWNpYWxseSBkdXJpbmcgYmFkIHdlYXRoZXIhJyxcbiAgICAgIGJyaWVmOiB7XG4gICAgICAgIGlkOiAnYnJpZWZfcjNfZXRoaWNzJyxcbiAgICAgICAgcm91bmRJbmRleDogMixcbiAgICAgICAgZGVzazogJ2V0aGljcycsXG4gICAgICAgIHRpdGxlOiAnRmFpciBQcmljaW5nIE92ZXIgQWxnb3JpdGhtaWMgU3VyZ2VzJyxcbiAgICAgICAgc3VtbWFyeTogJ1B1YmxpYyB0cmFuc2l0IGlzIGEgc2hhcmVkIGNpdmljIHV0aWxpdHkuIENhcHBpbmcgZmFyZXMgZW5zdXJlcyBiYWQgd2VhdGhlciBuZXZlciBwcmljZXMgd29ya2luZyBmYW1pbGllcywgc3R1ZGVudHMsIG9yIHNlbmlvcnMgb2ZmIHRoZSBidXMuJyxcbiAgICAgICAga2V5VGVybTogJ0Rpc3RyaWJ1dGl2ZSBKdXN0aWNlJyxcbiAgICAgICAga2V5RGVmaW5pdGlvbjogJ0ZhaXJseSBzaGFyaW5nIHB1YmxpYyBiZW5lZml0cyBhbmQgY29zdHMgYWNyb3NzIGFsbCBtZW1iZXJzIG9mIGEgY29tbXVuaXR5LicsXG4gICAgICB9LFxuICAgIH0sXG4gICAgbGluZzoge1xuICAgICAgaWQ6ICdyM19saW5nJyxcbiAgICAgIHJvdW5kSW5kZXg6IDIsXG4gICAgICB0aXRsZTogJ1RyYW5zbGF0ZSB0aGUgQWxnb3JpdGhtaWMgQXVkaXQgQ2xhdXNlJyxcbiAgICAgIGNsYXVzZVBhcnRzOiBbXG4gICAgICAgICdFdmVyeSB5ZWFyLCBNZWFzdXJlIFQtNyByZXF1aXJlcyAnLFxuICAgICAgICB7IGphcmdvbklkOiAnajEnIH0sXG4gICAgICAgICcgd2l0aCAnLFxuICAgICAgICB7IGphcmdvbklkOiAnajInIH0sXG4gICAgICAgICcgb3BlbiB0byBldmVyeSByZXNpZGVudC4nLFxuICAgICAgXSxcbiAgICAgIGphcmdvbkl0ZW1zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2oxJyxcbiAgICAgICAgICB0ZXJtOiAnaW5kZXBlbmRlbnQgZGlzcGFyYXRlLWltcGFjdCBhbGdvcml0aG1pYyBhdWRpdGluZycsXG4gICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgeyBpZDogJ2EnLCB0ZXh0OiAneWVhcmx5IGZhaXJuZXNzIGNoZWNrcyBieSBvdXRzaWRlIGV4cGVydHMnLCBpc0NsZWFyOiB0cnVlIH0sXG4gICAgICAgICAgICB7IGlkOiAnYicsIHRleHQ6ICdzdG9jaGFzdGljIHJlZ3Jlc3Npb24gYmlhcyBkaWFnbm9zdGljcycsIGlzQ2xlYXI6IGZhbHNlIH0sXG4gICAgICAgICAgICB7IGlkOiAnYycsIHRleHQ6ICdzZWNyZXQgY2xvc2VkLWRvb3Igc29mdHdhcmUgdXBkYXRlcycsIGlzQ2xlYXI6IGZhbHNlIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnajInLFxuICAgICAgICAgIHRlcm06ICdiaW5kaW5nIGNpdGl6ZW4tb3ZlcnNpZ2h0IHJlbWVkaWF0aW9uJyxcbiAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICB7IGlkOiAnYScsIHRleHQ6ICdwb3dlciBmb3IgYSByZXNpZGVudCBib2FyZCB0byBmaXggdW5mYWlyIHJvdXRlcycsIGlzQ2xlYXI6IHRydWUgfSxcbiAgICAgICAgICAgIHsgaWQ6ICdiJywgdGV4dDogJ25vbi1qdXN0aWNpYWJsZSBhZHZpc29yeSBtZW1vcmFuZGEnLCBpc0NsZWFyOiBmYWxzZSB9LFxuICAgICAgICAgICAgeyBpZDogJ2MnLCB0ZXh0OiAnY2FuY2VsaW5nIHB1YmxpYyBtZWV0aW5ncyBmb3JldmVyJywgaXNDbGVhcjogZmFsc2UgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIG91dHJlYWNoQ2hhbm5lbHM6IFtcbiAgICAgICAgeyBpZDogJ2FzbCcsIGxhYmVsOiAnQ2FwdGlvbmVkICYgQVNMIFZpZGVvIEJyaWVmaW5ncycsIHJlY29tbWVuZGVkOiB0cnVlIH0sXG4gICAgICAgIHsgaWQ6ICd0b3duJywgbGFiZWw6ICdUcmFuc2xhdGVkIE5laWdoYm9yaG9vZCBUb3duIEhhbGxzJywgcmVjb21tZW5kZWQ6IHRydWUgfSxcbiAgICAgICAgeyBpZDogJ21lbW8nLCBsYWJlbDogJ0ludGVybmFsLU9ubHkgTGVnYWwgTWVtbycsIHJlY29tbWVuZGVkOiBmYWxzZSB9LFxuICAgICAgXSxcbiAgICAgIHN1Y2Nlc3NOb3RlOlxuICAgICAgICAnQ2xlYXIgYWNjb3VudGFiaWxpdHkgcnVsZXMgdHJhbnNsYXRlZCBpbnRvIGNhcHRpb25lZCB2aWRlb3MgYW5kIG11bHRpbGluZ3VhbCB0b3duIGhhbGxzIGVtcG93ZXIgcmVzaWRlbnRzIHRvIGhvbGQgQUkgc3lzdGVtcyBhY2NvdW50YWJsZSEnLFxuICAgICAgYnJpZWY6IHtcbiAgICAgICAgaWQ6ICdicmllZl9yM19saW5nJyxcbiAgICAgICAgcm91bmRJbmRleDogMixcbiAgICAgICAgZGVzazogJ2xpbmcnLFxuICAgICAgICB0aXRsZTogJ0RlbW9jcmF0aWMgQWNjb3VudGFiaWxpdHkgaW4gUGxhaW4gV29yZHMnLFxuICAgICAgICBzdW1tYXJ5OiAnT3ZlcnNpZ2h0IG9ubHkgd29ya3Mgd2hlbiBjaXRpemVucyBrbm93IHRoZXkgaGF2ZSB0aGUgcmlnaHQgdG8gcmV2aWV3IGFuZCBmaXggcHVibGljIGFsZ29yaXRobXMuJyxcbiAgICAgICAga2V5VGVybTogJ0NpdmljIFRyYW5zcGFyZW5jeScsXG4gICAgICAgIGtleURlZmluaXRpb246ICdNYWtpbmcgcHVibGljIHJ1bGVzLCBkYXRhLCBhbmQgb3ZlcnNpZ2h0IHBvd2VycyBlYXN5IGZvciBldmVyeWRheSBwZW9wbGUgdG8gcmVhZCBhbmQgdXNlLicsXG4gICAgICB9LFxuICAgIH0sXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT0gUk9VTkQgNCA9PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaW5kZXg6IDMsXG4gICAgYmFkZ2U6ICdSb3VuZCA0IG9mIDQnLFxuICAgIHRpdGxlOiAnRmluYWwgQmFsbG90IFJlYWRpbmVzcycsXG4gICAgY2l0eVB1bHNlOiAnRWxlY3Rpb24gRXZlISBEZWxpdmVyIGEgY2FsbSwgdmVyaWZpZWQsIGZhaXIsIGFuZCBpbmNsdXNpdmUgZmluYWwgdm90ZXIgZ3VpZGUgc28gTWV0cm92YWxlIGNhc3RzIGEgd2VsbC1pbmZvcm1lZCB2b3RlLicsXG4gICAgcHN5Y2g6IHtcbiAgICAgIGlkOiAncjRfcHN5Y2gnLFxuICAgICAgcm91bmRJbmRleDogMyxcbiAgICAgIHRpdGxlOiAnUmVmcmFtZSB0aGUgRWxlY3Rpb24tRXZlIENpdmljIE1lc3NhZ2UnLFxuICAgICAgc291cmNlTGFiZWw6ICdDaXR5d2lkZSBCcm9hZGNhc3QgRHJhZnQnLFxuICAgICAgb3JpZ2luYWxRdW90ZTpcbiAgICAgICAgJ1wiSWYgeW91IGRvblx1MjAxOXQgdm90ZSBZRVMgdG9tb3Jyb3csIE1ldHJvdmFsZSB3aWxsIGNvbGxhcHNlIGludG8gY2hhb3NcdTIwMTRhbmQgYW55b25lIHZvdGluZyBkaWZmZXJlbnRseSBkb2Vzblx1MjAxOXQgY2FyZSBhYm91dCBvdXIgZnV0dXJlIVwiJyxcbiAgICAgIHNsaWRlcjFMYWJlbDogWydQcmVzc3VyZSAvIEd1aWx0JywgJ1Jlc3BlY3RmdWwgLyBFbXBvd2VyaW5nJ10sXG4gICAgICBzbGlkZXIyTGFiZWw6IFsnRGl2aXNpdmUgVWx0aW1hdHVtJywgJ1NoYXJlZCBDaXZpYyBWb2ljZSddLFxuICAgICAgdGFyZ2V0MTogWzcyLCA5Nl0sXG4gICAgICB0YXJnZXQyOiBbNzIsIDk2XSxcbiAgICAgIHByZXZpZXdzOiB7XG4gICAgICAgIGxvdzogJ1wiVm90ZSBvdXIgd2F5IHRvbW9ycm93IG9yIHdhdGNoIE1ldHJvdmFsZSBjb2xsYXBzZVx1MjAxNG9wcG9uZW50cyBkb25cdTIwMTl0IGNhcmUgYWJvdXQgb3VyIGZ1dHVyZSFcIicsXG4gICAgICAgIG1pZDogJ1wiRWxlY3Rpb24gRGF5IGlzIHRvbW9ycm93LiBNZWFzdXJlIFQtNyBpcyBhIGJpZyBkZWNpc2lvbiwgc28gcGxlYXNlIHJlYWQgYSBmbHllciBiZWZvcmUgdm90aW5nLlwiJyxcbiAgICAgICAgYmFsYW5jZWQ6XG4gICAgICAgICAgJ1wiVG9tb3Jyb3csIGV2ZXJ5IE1ldHJvdmFsZSB2b2ljZSBjb3VudHMuIFJldmlldyB0aGUgdmVyaWZpZWQgZmFjdHMsIHdlaWdoIHRoZSBwcm9zIGFuZCB0cmFkZS1vZmZzIGZvciB5b3VyIG5laWdoYm9yaG9vZCwgYW5kIGNhc3QgYW4gaW5mb3JtZWQgdm90ZSFcIicsXG4gICAgICB9LFxuICAgICAgc3VjY2Vzc05vdGU6XG4gICAgICAgICdSZXNwZWN0aW5nIHZvdGVyc1x1MjAxOSBhdXRvbm9teSBpbnN0ZWFkIG9mIHByZXNzdXJpbmcgdGhlbSBjcmVhdGVzIGxhc3RpbmcgY2l2aWMgdHJ1c3RcdTIwMTR3aGF0ZXZlciB0aGUgYmFsbG90IG91dGNvbWUhJyxcbiAgICAgIGJyaWVmOiB7XG4gICAgICAgIGlkOiAnYnJpZWZfcjRfcHN5Y2gnLFxuICAgICAgICByb3VuZEluZGV4OiAzLFxuICAgICAgICBkZXNrOiAncHN5Y2gnLFxuICAgICAgICB0aXRsZTogJ1Jlc3BlY3RpbmcgVm90ZXIgQXV0b25vbXknLFxuICAgICAgICBzdW1tYXJ5OiAnSGVhbHRoeSBkZW1vY3JhY2llcyBpbnZpdGUgaW5mb3JtZWQganVkZ21lbnQgcmF0aGVyIHRoYW4gYnVsbHlpbmcgb3IgZ3VpbHQtdHJpcHBpbmcgbmVpZ2hib3JzLicsXG4gICAgICAgIGtleVRlcm06ICdQc3ljaG9sb2dpY2FsIFJlYWN0YW5jZScsXG4gICAgICAgIGtleURlZmluaXRpb246ICdXaGVuIGZlZWxpbmcgcHJlc3N1cmVkIG9yIG1hbmlwdWxhdGVkIG1ha2VzIHBlb3BsZSBwdXNoIGJhY2sgYWdhaW5zdCBhIG1lc3NhZ2VcdTIwMTRldmVuIGEgZ29vZCBvbmUuJyxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBtZWRpYToge1xuICAgICAgaWQ6ICdyNF9tZWRpYScsXG4gICAgICByb3VuZEluZGV4OiAzLFxuICAgICAgdGl0bGU6ICdBdWRpdCB0aGUgRWxlY3Rpb24tRXZlIFBvbGwtTG9jYXRpb24gSG9heCcsXG4gICAgICBoYW5kbGU6ICdATWV0cm9Wb3Rlc0luZm9fOTkgXHUwMEI3IDU4LjFLIHNoYXJlcycsXG4gICAgICB2aXJhbFN0YXQ6ICdcdUQ4M0RcdURFQTggTG9va2FsaWtlIHNwb29mIGFjY291bnQnLFxuICAgICAgcG9zdEJvZHk6XG4gICAgICAgICdcIk9GRklDSUFMIFVQREFURTogQmVjYXVzZSBvZiBzaHV0dGxlIGNvbnN0cnVjdGlvbiwgRWFzdHNpZGUgdm90aW5nIGJvb3RocyBtb3ZlZCB0byBUSFVSU0RBWSEgRG9uXHUyMDE5dCB3YXN0ZSB0aW1lIGdvaW5nIFR1ZXNkYXkhXCInLFxuICAgICAgdGFjdGljczogW1xuICAgICAgICB7IGlkOiAnc3Bvb2YnLCBsYWJlbDogJ0ltcGVyc29uYXRpb24gLyBMb29rYWxpa2UgQWNjb3VudCBIYW5kbGUnLCBpc1ByZXNlbnQ6IHRydWUgfSxcbiAgICAgICAgeyBpZDogJ3N1cHByZXNzJywgbGFiZWw6ICdGYWxzZSBWb3RpbmcgRGF0ZSBEaXNpbmZvcm1hdGlvbicsIGlzUHJlc2VudDogdHJ1ZSB9LFxuICAgICAgICB7IGlkOiAnZ292JywgbGFiZWw6ICdWZXJpZmllZCBPZmZpY2lhbCBDaXR5IEVsZWN0aW9ucyBQb3J0YWwnLCBpc1ByZXNlbnQ6IGZhbHNlIH0sXG4gICAgICBdLFxuICAgICAgYWN0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdhbGVydCcsXG4gICAgICAgICAgbGFiZWw6ICdGbGFnIFNwb29mIEFjY291bnQgJiBQaW4gT2ZmaWNpYWwgVHVlc2RheSBQb2xsaW5nIE1hcCcsXG4gICAgICAgICAgaXNCZXN0OiB0cnVlLFxuICAgICAgICAgIGZlZWRiYWNrOiAnQ3J1Y2lhbCBjYXRjaCEgU3RvcHBpbmcgZWxlY3Rpb24tZGF5IGRhdGUgaG9heGVzIHByb3RlY3RzIGV2ZXJ5IG5laWdoYm9yaG9vZFx1MjAxOXMgcmlnaHQgdG8gdm90ZS4nLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICd3YWl0JyxcbiAgICAgICAgICBsYWJlbDogJ1dhaXQgdW50aWwgV2VkbmVzZGF5IHRvIGlzc3VlIGEgY29ycmVjdGlvbicsXG4gICAgICAgICAgaXNCZXN0OiBmYWxzZSxcbiAgICAgICAgICBmZWVkYmFjazogJ1dhaXRpbmcgdW50aWwgYWZ0ZXIgcG9sbHMgY2xvc2Ugd291bGQgZGlzZW5mcmFuY2hpc2UgRWFzdHNpZGUgdm90ZXJzIScsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICdMb29rYWxpa2UgYWNjb3VudHMgb2Z0ZW4gbWltaWMgb2ZmaWNpYWwgbmFtZXMgd2l0aCBleHRyYSBudW1iZXJzIHRvIHNwcmVhZCB3cm9uZyB2b3RpbmcgZGF0ZXMgb3IgbG9jYXRpb25zLicsXG4gICAgICBicmllZjoge1xuICAgICAgICBpZDogJ2JyaWVmX3I0X21lZGlhJyxcbiAgICAgICAgcm91bmRJbmRleDogMyxcbiAgICAgICAgZGVzazogJ21lZGlhJyxcbiAgICAgICAgdGl0bGU6ICdWZXJpZnlpbmcgRWxlY3Rpb24gTG9naXN0aWNzJyxcbiAgICAgICAgc3VtbWFyeTogJ0Fsd2F5cyB2ZXJpZnkgcG9sbGluZyBkYXRlcyBhbmQgbG9jYXRpb25zIGRpcmVjdGx5IG9uIG9mZmljaWFsIGNpdmljIHdlYnNpdGVzXHUyMDE0bmV2ZXIgZnJvbSBsb29rYWxpa2Ugc29jaWFsIGFjY291bnRzLicsXG4gICAgICAgIGtleVRlcm06ICdEaXNpbmZvcm1hdGlvbicsXG4gICAgICAgIGtleURlZmluaXRpb246ICdGYWxzZSBpbmZvcm1hdGlvbiBpbnRlbnRpb25hbGx5IGNyZWF0ZWQgdG8gbWlzbGVhZCBwZW9wbGUgb3IgZGlzcnVwdCBjaXZpYyBwYXJ0aWNpcGF0aW9uLicsXG4gICAgICB9LFxuICAgIH0sXG4gICAgZXRoaWNzOiB7XG4gICAgICBpZDogJ3I0X2V0aGljcycsXG4gICAgICByb3VuZEluZGV4OiAzLFxuICAgICAgdGl0bGU6ICdGYWlybmVzcyBUZXN0OiBGaW5hbCBDaGFydGVyIFNpZ24tT2ZmJyxcbiAgICAgIHByb3Bvc2VkUnVsZTpcbiAgICAgICAgJ0ZpbmFsIENoYXJ0ZXIgNEQ6IExvY2sgaW4gdGhlIHRyYW5zaXQgcnVsZXMgZm9yIDEwIHllYXJzIHdpdGggbm8gcHVibGljIHJldmlldywgc28gcGxhbm5lcnMgZG9uXHUyMDE5dCBoYXZlIHRvIGhvbGQgY29tbXVuaXR5IGhlYXJpbmdzLicsXG4gICAgICByZXNpZGVudHM6IFtcbiAgICAgICAgeyBpZDogJ2NvbW11dGVyJywgbmFtZTogJ01heWEgXHUwMEI3IENvbW11dGVyJywgcm9sZTogJ0dyb3dpbmcgdHJhbnNpdCBuZWVkcycsIGJhc2VJbXBhY3Q6ICdzdHJhaW5lZCcsIGJhc2VOb3RlOiAnUm91dGVzIGNvdWxkIGdldCBvdXRkYXRlZC4nIH0sXG4gICAgICAgIHsgaWQ6ICdzZW5pb3InLCBuYW1lOiAnTXIuIEFsdmFyZXogXHUwMEI3IFNlbmlvcicsIHJvbGU6ICdFYXN0c2lkZSByZXNpZGVudCcsIGJhc2VJbXBhY3Q6ICdleGNsdWRlZCcsIGJhc2VOb3RlOiAnTm8gdm9pY2UgaWYgY2xpbmljcyBtb3ZlLicgfSxcbiAgICAgICAgeyBpZDogJ3doZWVsY2hhaXInLCBuYW1lOiAnUHJpeWEgXHUwMEI3IEFjY2Vzc2liaWxpdHkgUmlkZXInLCByb2xlOiAnQWNjZXNzaWJpbGl0eSBhZHZvY2F0ZScsIGJhc2VJbXBhY3Q6ICdleGNsdWRlZCcsIGJhc2VOb3RlOiAnQ2Fubm90IGZsYWcgYnJva2VuIHJhbXBzLicgfSxcbiAgICAgICAgeyBpZDogJ3N0dWRlbnQnLCBuYW1lOiAnRGV2b24gXHUwMEI3IFlvdXRoIFJlcHJlc2VudGF0aXZlJywgcm9sZTogJ0Z1dHVyZSB2b3RlcicsIGJhc2VJbXBhY3Q6ICdzdHJhaW5lZCcsIGJhc2VOb3RlOiAnWmVybyB5b3V0aCBpbnB1dCBmb3IgYSBkZWNhZGUuJyB9LFxuICAgICAgXSxcbiAgICAgIGNsYXVzZXM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnY19yZXZpZXcnLFxuICAgICAgICAgIGxhYmVsOiAnQW5udWFsIE9wZW4gQ29tbXVuaXR5IFJldmlldyAmIEFkanVzdG1lbnQnLFxuICAgICAgICAgIGRlc2NyaXB0aW9uOiAnUmVxdWlyZXMgeWVhcmx5IG5laWdoYm9yaG9vZCBsaXN0ZW5pbmcgc2Vzc2lvbnMgc28gcm91dGVzLCByYW1wcywgYW5kIHNjaGVkdWxlcyBldm9sdmUgd2l0aCByZWFsIG5lZWRzLicsXG4gICAgICAgICAgaGVscHM6IHsgY29tbXV0ZXI6ICdmYWlyJywgc2VuaW9yOiAnZmFpcicsIHdoZWVsY2hhaXI6ICdmYWlyJywgc3R1ZGVudDogJ2ZhaXInIH0sXG4gICAgICAgICAgaXNSZWNvbW1lbmRlZDogdHJ1ZSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnY19sb2NrJyxcbiAgICAgICAgICBsYWJlbDogJ0tlZXAgMTAtWWVhciBOby1DaGFuZ2UgTG9jaycsXG4gICAgICAgICAgZGVzY3JpcHRpb246ICdQcmV2ZW50cyByZXNpZGVudHMgZnJvbSByZXF1ZXN0aW5nIHJvdXRlIGltcHJvdmVtZW50cy4nLFxuICAgICAgICAgIGhlbHBzOiB7fSxcbiAgICAgICAgICBpc1JlY29tbWVuZGVkOiBmYWxzZSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgICBtYXhDbGF1c2VzOiAxLFxuICAgICAgc3VjY2Vzc05vdGU6XG4gICAgICAgICdBIGZhaXIgc29jaWV0eSBzdGF5cyBvcGVuIHRvIGZlZWRiYWNrISBBbm51YWwgcHVibGljIHJldmlld3Mga2VlcCBNZWFzdXJlIFQtNyBhY2NvdW50YWJsZSB0byBldmVyeSBnZW5lcmF0aW9uIG9mIE1ldHJvdmFsZSByZXNpZGVudHMuJyxcbiAgICAgIGJyaWVmOiB7XG4gICAgICAgIGlkOiAnYnJpZWZfcjRfZXRoaWNzJyxcbiAgICAgICAgcm91bmRJbmRleDogMyxcbiAgICAgICAgZGVzazogJ2V0aGljcycsXG4gICAgICAgIHRpdGxlOiAnSXRlcmF0aXZlIERlbW9jcmF0aWMgRmFpcm5lc3MnLFxuICAgICAgICBzdW1tYXJ5OiAnRXZlbiB3ZWxsLWRlc2lnbmVkIHBvbGljaWVzIG5lZWQgcmVndWxhciBjb21tdW5pdHkgY2hlY2staW5zIHNvIG5vIG5laWdoYm9yaG9vZCBpcyBsZWZ0IGJlaGluZCBhcyBhIGNpdHkgZ3Jvd3MuJyxcbiAgICAgICAga2V5VGVybTogJ1Byb2NlZHVyYWwgSnVzdGljZScsXG4gICAgICAgIGtleURlZmluaXRpb246ICdFbnN1cmluZyB0aGUgcHJvY2VzcyBmb3IgbWFraW5nIGFuZCB1cGRhdGluZyBydWxlcyBpcyBvcGVuLCB0cmFuc3BhcmVudCwgYW5kIGdpdmVzIGV2ZXJ5b25lIGEgdm9pY2UuJyxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBsaW5nOiB7XG4gICAgICBpZDogJ3I0X2xpbmcnLFxuICAgICAgcm91bmRJbmRleDogMyxcbiAgICAgIHRpdGxlOiAnUHVibGlzaCB0aGUgRmluYWwgTXVsdGlsaW5ndWFsIFZvdGVyIEd1aWRlJyxcbiAgICAgIGNsYXVzZVBhcnRzOiBbXG4gICAgICAgICdBIFlFUyB2b3RlIGFwcHJvdmVzICcsXG4gICAgICAgIHsgamFyZ29uSWQ6ICdqMScgfSxcbiAgICAgICAgJywgd2hpbGUgYSBOTyB2b3RlIGtlZXBzICcsXG4gICAgICAgIHsgamFyZ29uSWQ6ICdqMicgfSxcbiAgICAgICAgJyB3aXRob3V0IG5ldyBiYWxsb3QgZnVuZGluZy4nLFxuICAgICAgXSxcbiAgICAgIGphcmdvbkl0ZW1zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2oxJyxcbiAgICAgICAgICB0ZXJtOiAncGhhc2VkIG11bHRpbW9kYWwgZWxlY3RyaWZpY2F0aW9uIHdpdGggZXF1aXRhYmxlIGdvdmVybmFuY2UnLFxuICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgIHsgaWQ6ICdhJywgdGV4dDogJ3N0ZXAtYnktc3RlcCBlbGVjdHJpYyBzaHV0dGxlcyB3aXRoIHB1YmxpYyBmYWlybmVzcyBjaGVja3MnLCBpc0NsZWFyOiB0cnVlIH0sXG4gICAgICAgICAgICB7IGlkOiAnYicsIHRleHQ6ICd0aWVyZWQgbXVuaWNpcGFsIHJvbGxpbmctc3RvY2sgdHJhbnNpdGlvbiBjb3ZlbmFudHMnLCBpc0NsZWFyOiBmYWxzZSB9LFxuICAgICAgICAgICAgeyBpZDogJ2MnLCB0ZXh0OiAnaW5zdGFudCBtYW5kYXRvcnkgcm9ib3QgdGF4aXMgZm9yIGV2ZXJ5b25lJywgaXNDbGVhcjogZmFsc2UgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdqMicsXG4gICAgICAgICAgdGVybTogJ3N0YXR1cy1xdW8gYmFzZWxpbmUgZGllc2VsLWZsZWV0IG9wZXJhdGlvbnMnLFxuICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgIHsgaWQ6ICdhJywgdGV4dDogJ291ciBjdXJyZW50IGJ1cyByb3V0ZXMgYW5kIHNjaGVkdWxlcyBhcyB0aGV5IGFyZSB0b2RheScsIGlzQ2xlYXI6IHRydWUgfSxcbiAgICAgICAgICAgIHsgaWQ6ICdiJywgdGV4dDogJ2xlZ2FjeSBpbnRlcm5hbC1jb21idXN0aW9uIHRyYW5zaXQgc3Rhc2lzJywgaXNDbGVhcjogZmFsc2UgfSxcbiAgICAgICAgICAgIHsgaWQ6ICdjJywgdGV4dDogJ3NodXR0aW5nIGRvd24gZXZlcnkgYnVzIGluIHRoZSBjaXR5JywgaXNDbGVhcjogZmFsc2UgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIG91dHJlYWNoQ2hhbm5lbHM6IFtcbiAgICAgICAgeyBpZDogJ2FsbF9sYW5nJywgbGFiZWw6ICc2LUxhbmd1YWdlIFZvdGVyIEd1aWRlIChQcmludCArIEF1ZGlvICsgV2ViKScsIHJlY29tbWVuZGVkOiB0cnVlIH0sXG4gICAgICAgIHsgaWQ6ICdzY2hvb2wnLCBsYWJlbDogJ0ZhbWlseSAmIEtcdTIwMTMxMiBDaXZpYyBEaXNjdXNzaW9uIFNoZWV0JywgcmVjb21tZW5kZWQ6IHRydWUgfSxcbiAgICAgICAgeyBpZDogJ2phcmdvbl9vbmx5JywgbGFiZWw6ICdVbmVkaXRlZCBMZWdhbCBGaWxpbmcgT25seScsIHJlY29tbWVuZGVkOiBmYWxzZSB9LFxuICAgICAgXSxcbiAgICAgIHN1Y2Nlc3NOb3RlOlxuICAgICAgICAnWW91ciBiYWxhbmNlZCwgamFyZ29uLWZyZWUsIDYtbGFuZ3VhZ2Ugdm90ZXIgZ3VpZGUgcmVhY2hlZCBldmVyeSBjb3JuZXIgb2YgTWV0cm92YWxlLiBUaGUgY2l0eSBpcyByZWFkeSBmb3IgQmFsbG90IERheSEnLFxuICAgICAgYnJpZWY6IHtcbiAgICAgICAgaWQ6ICdicmllZl9yNF9saW5nJyxcbiAgICAgICAgcm91bmRJbmRleDogMyxcbiAgICAgICAgZGVzazogJ2xpbmcnLFxuICAgICAgICB0aXRsZTogJ05vbnBhcnRpc2FuIEJhbGxvdCBDbGFyaXR5JyxcbiAgICAgICAgc3VtbWFyeTogJ0V4cGxhaW5pbmcgYm90aCBZRVMgYW5kIE5PIG91dGNvbWVzIGhvbmVzdGx5IGluIHBsYWluIGxhbmd1YWdlIGhlbHBzIGV2ZXJ5IGZhbWlseSBmZWVsIHJlc3BlY3RlZCBhbmQgcmVhZHkgdG8gdm90ZS4nLFxuICAgICAgICBrZXlUZXJtOiAnQ2l2aWMgU3ludGhlc2lzJyxcbiAgICAgICAga2V5RGVmaW5pdGlvbjogJ0JyaW5naW5nIHBzeWNob2xvZ3ksIG1lZGlhIGxpdGVyYWN5LCBldGhpY3MsIGFuZCBjbGVhciBsYW5ndWFnZSB0b2dldGhlciBzbyBhIGRpdmVyc2UgY29tbXVuaXR5IGNhbiBkZWNpZGUgd2lzZWx5LicsXG4gICAgICB9LFxuICAgIH0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgdHlwZSB7IERlc2tJZCwgR2FtZVN0YXRlU25hcHNob3QsIFBvbGljeUJyaWVmLCBTY3JlZW5Nb2RlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgUk9VTkRTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4uL2RhdGEvY29udGVudCc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZUV2ZW50cyB7XG4gIGNoYW5nZTogKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4gdm9pZDtcbiAgZGVza09wZW5lZDogKGRlc2s6IERlc2tJZCB8IG51bGwpID0+IHZvaWQ7XG4gIHRhc2tDb21wbGV0ZWQ6IChwYXlsb2FkOiB7IGRlc2s6IERlc2tJZDsgdHJ1c3REZWx0YTogbnVtYmVyOyBwb2xhckRlbHRhOiBudW1iZXI7IGJyaWVmOiBQb2xpY3lCcmllZiB9KSA9PiB2b2lkO1xuICByb3VuZEFkdmFuY2VkOiAocm91bmRJbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBnYW1lT3ZlcjogKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEdhbWVTdG9yZSBleHRlbmRzIEV2ZW50RW1pdHRlcjxHYW1lRXZlbnRzPiB7XG4gIHB1YmxpYyBzY3JlZW46IFNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICBwdWJsaWMgcm91bmRJbmRleCA9IDA7XG4gIHB1YmxpYyBwdWJsaWNUcnVzdCA9IDQ1O1xuICBwdWJsaWMgcG9sYXJpemF0aW9uID0gNTU7XG4gIHB1YmxpYyB2b3RlclJlYWRpbmVzcyA9IDEwO1xuICBwdWJsaWMgY29tcGxldGVkVGFza0lkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwdWJsaWMgdW5sb2NrZWRCcmllZnM6IFBvbGljeUJyaWVmW10gPSBbXTtcbiAgcHVibGljIHNlZW5Db25jZXB0cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwdWJsaWMgYWN0aXZlRGVzazogRGVza0lkIHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyB0dXRvcmlhbFN0ZXAgPSAwOyAvLyAwLi5UVVRPUklBTF9TVEVQUy5sZW5ndGgtMSwgLTEgd2hlbiBmaW5pc2hlZFxuICBwdWJsaWMgcGVuZGluZ1JvdW5kQmFubmVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHVibGljIGVsYXBzZWRTZWNvbmRzID0gMDtcblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IHNjb3JlID0gTWF0aC5tYXgoXG4gICAgICAwLFxuICAgICAgTWF0aC5yb3VuZCh0aGlzLnB1YmxpY1RydXN0ICogMTAgKyAoMTAwIC0gdGhpcy5wb2xhcml6YXRpb24pICogOCArIHRoaXMudW5sb2NrZWRCcmllZnMubGVuZ3RoICogNDApLFxuICAgICk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgcm91bmRJbmRleDogdGhpcy5yb3VuZEluZGV4LFxuICAgICAgcHVibGljVHJ1c3Q6IHRoaXMucHVibGljVHJ1c3QsXG4gICAgICBwb2xhcml6YXRpb246IHRoaXMucG9sYXJpemF0aW9uLFxuICAgICAgdm90ZXJSZWFkaW5lc3M6IHRoaXMudm90ZXJSZWFkaW5lc3MsXG4gICAgICBjb21wbGV0ZWRUYXNrSWRzOiBBcnJheS5mcm9tKHRoaXMuY29tcGxldGVkVGFza0lkcyksXG4gICAgICB1bmxvY2tlZEJyaWVmSWRzOiB0aGlzLnVubG9ja2VkQnJpZWZzLm1hcCgoYikgPT4gYi5pZCksXG4gICAgICBhY3RpdmVEZXNrOiB0aGlzLmFjdGl2ZURlc2ssXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHJvbGU6ICdDaXZpYyBIdW1hbml0aWVzIERpcmVjdG9yJyxcbiAgICAgICAgYWN0aXZlRGVzazogdGhpcy5hY3RpdmVEZXNrLFxuICAgICAgICBjb21wbGV0ZWRDb3VudDogdGhpcy5jb21wbGV0ZWRUYXNrSWRzLnNpemUsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucm91bmRJbmRleCA9IDA7XG4gICAgdGhpcy5wdWJsaWNUcnVzdCA9IDQ1O1xuICAgIHRoaXMucG9sYXJpemF0aW9uID0gNTU7XG4gICAgdGhpcy52b3RlclJlYWRpbmVzcyA9IDEwO1xuICAgIHRoaXMuY29tcGxldGVkVGFza0lkcy5jbGVhcigpO1xuICAgIHRoaXMudW5sb2NrZWRCcmllZnMgPSBbXTtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5jbGVhcigpO1xuICAgIHRoaXMuYWN0aXZlRGVzayA9IG51bGw7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMucGVuZGluZ1JvdW5kQmFubmVyID0gbnVsbDtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgcmVzZXRUb1BsYXlpbmcoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IC0xOyAvLyBPbiByZXBsYXksIHNraXAgaW50cm8gdG91ciBhdXRvbWF0aWNhbGx5XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHVibGljIG9wZW5EZXNrKGRlc2s6IERlc2tJZCB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlRGVzayA9IGRlc2s7XG4gICAgaWYgKGRlc2sgPT09ICdwc3ljaCcgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gLTE7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnZGVza09wZW5lZCcsIGRlc2spO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwIDwgMCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwICs9IDE7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gLTE7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBza2lwVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgbWFya0NvbmNlcHRTZWVuKGNvbmNlcHRJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGNvbmNlcHRJZCk7XG4gIH1cblxuICBwdWJsaWMgaXNUYXNrQ29tcGxldGVkKHRhc2tJZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuY29tcGxldGVkVGFza0lkcy5oYXModGFza0lkKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDdXJyZW50Um91bmQoKSB7XG4gICAgcmV0dXJuIFJPVU5EU1tNYXRoLm1pbih0aGlzLnJvdW5kSW5kZXgsIFJPVU5EUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwdWJsaWMgZ2V0VGFza0lkRm9yRGVzayhkZXNrOiBEZXNrSWQsIHJvdW5kSWR4ID0gdGhpcy5yb3VuZEluZGV4KTogc3RyaW5nIHtcbiAgICBjb25zdCByID0gUk9VTkRTW01hdGgubWluKHJvdW5kSWR4LCBST1VORFMubGVuZ3RoIC0gMSldO1xuICAgIHJldHVybiByW2Rlc2tdLmlkO1xuICB9XG5cbiAgcHVibGljIGNvbXBsZXRlVGFzayhcbiAgICBkZXNrOiBEZXNrSWQsXG4gICAgdGFza0lkOiBzdHJpbmcsXG4gICAgdHJ1c3REZWx0YTogbnVtYmVyLFxuICAgIHBvbGFyRGVsdGE6IG51bWJlcixcbiAgICBicmllZjogUG9saWN5QnJpZWYsXG4gICk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLmNvbXBsZXRlZFRhc2tJZHMuaGFzKHRhc2tJZCkpIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMuY29tcGxldGVkVGFza0lkcy5hZGQodGFza0lkKTtcbiAgICB0aGlzLnB1YmxpY1RydXN0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLnB1YmxpY1RydXN0ICsgdHJ1c3REZWx0YSkpO1xuICAgIHRoaXMucG9sYXJpemF0aW9uID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLnBvbGFyaXphdGlvbiArIHBvbGFyRGVsdGEpKTtcblxuICAgIGNvbnN0IHRvdGFsVGFza3MgPSBST1VORFMubGVuZ3RoICogNDtcbiAgICB0aGlzLnZvdGVyUmVhZGluZXNzID0gTWF0aC5taW4oXG4gICAgICAxMDAsXG4gICAgICBNYXRoLnJvdW5kKDEwICsgKHRoaXMuY29tcGxldGVkVGFza0lkcy5zaXplIC8gdG90YWxUYXNrcykgKiA5MCksXG4gICAgKTtcblxuICAgIGlmICghdGhpcy51bmxvY2tlZEJyaWVmcy5zb21lKChiKSA9PiBiLmlkID09PSBicmllZi5pZCkpIHtcbiAgICAgIHRoaXMudW5sb2NrZWRCcmllZnMucHVzaChicmllZik7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCd0YXNrQ29tcGxldGVkJywgeyBkZXNrLCB0cnVzdERlbHRhLCBwb2xhckRlbHRhLCBicmllZiB9KTtcblxuICAgIC8vIENoZWNrIGlmIGFsbCA0IGRlc2tzIGluIHRoZSBjdXJyZW50IHJvdW5kIGFyZSBjb21wbGV0ZWRcbiAgICBjb25zdCByID0gdGhpcy5nZXRDdXJyZW50Um91bmQoKTtcbiAgICBjb25zdCByb3VuZERvbmUgPVxuICAgICAgdGhpcy5jb21wbGV0ZWRUYXNrSWRzLmhhcyhyLnBzeWNoLmlkKSAmJlxuICAgICAgdGhpcy5jb21wbGV0ZWRUYXNrSWRzLmhhcyhyLm1lZGlhLmlkKSAmJlxuICAgICAgdGhpcy5jb21wbGV0ZWRUYXNrSWRzLmhhcyhyLmV0aGljcy5pZCkgJiZcbiAgICAgIHRoaXMuY29tcGxldGVkVGFza0lkcy5oYXMoci5saW5nLmlkKTtcblxuICAgIGlmIChyb3VuZERvbmUpIHtcbiAgICAgIGlmICh0aGlzLnJvdW5kSW5kZXggPCBST1VORFMubGVuZ3RoIC0gMSkge1xuICAgICAgICB0aGlzLnJvdW5kSW5kZXggKz0gMTtcbiAgICAgICAgdGhpcy5wZW5kaW5nUm91bmRCYW5uZXIgPSB0aGlzLnJvdW5kSW5kZXg7XG4gICAgICAgIHRoaXMuZW1pdCgncm91bmRBZHZhbmNlZCcsIHRoaXMucm91bmRJbmRleCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmFjdGl2ZURlc2sgPSBudWxsO1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICAgIHRoaXMuZW1pdCgnZ2FtZU92ZXInLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzUm91bmRCYW5uZXIoKTogdm9pZCB7XG4gICAgdGhpcy5wZW5kaW5nUm91bmRCYW5uZXIgPSBudWxsO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZFNlY29uZHMgKz0gc2Vjb25kcztcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgRGVza0lkIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgREVTS19NRVRBLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4uL2RhdGEvY29udGVudCc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTdG9yZSB9IGZyb20gJy4uL3N0YXRlL2dhbWVTdGF0ZSc7XG5cbmludGVyZmFjZSBEZXNrTm9kZSB7XG4gIGlkOiBEZXNrSWQ7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHB1bHNlUmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgYmFkZ2VCZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBuYW1lVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHN0YXR1c1RleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBiYXNlWDogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xuICBjb2xvck51bTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRGF0YVBhY2tldCB7XG4gIGRvdDogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgZGVza0lkOiBEZXNrSWQ7XG4gIHByb2dyZXNzOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGRpcjogMSB8IC0xO1xufVxuXG5leHBvcnQgY2xhc3MgU3R1ZGlvU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHN0b3JlITogR2FtZVN0b3JlO1xuICBwcml2YXRlIG9uRGVza1NlbGVjdCE6IChkZXNrOiBEZXNrSWQpID0+IHZvaWQ7XG5cbiAgcHJpdmF0ZSBiZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB2aWduZXR0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjb25kdWl0R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNpdHlDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGNpdHlTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY2l0eUhhbG8hOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBwcml2YXRlIGNpdHlQdWxzZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBkZXNrczogTWFwPERlc2tJZCwgRGVza05vZGU+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIHBhY2tldHM6IERhdGFQYWNrZXRbXSA9IFtdO1xuICBwcml2YXRlIG1vdGVzOiB7IGFyYzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYzsgdng6IG51bWJlcjsgdnk6IG51bWJlciB9W10gPSBbXTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcblxuICBwcml2YXRlIGJvdW5kUmVzaXplPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuICBwcml2YXRlIGJvdW5kU3RvcmVDaGFuZ2U/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnU3R1ZGlvU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGJpbmREZXBlbmRlbmNpZXMoc3RvcmU6IEdhbWVTdG9yZSwgb25EZXNrU2VsZWN0OiAoZGVzazogRGVza0lkKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5zdG9yZSA9IHN0b3JlO1xuICAgIHRoaXMub25EZXNrU2VsZWN0ID0gb25EZXNrU2VsZWN0O1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnc3R1ZGlvX2JnJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnc3R1ZGlvX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9zdHVkaW9fYmcucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2NpdHlfaHViJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnY2l0eV9odWInLCAnYXNzZXRzL3Nwcml0ZXMvY2l0eV9odWIucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2Rlc2tfcHN5Y2gnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdkZXNrX3BzeWNoJywgJ2Fzc2V0cy9zcHJpdGVzL2Rlc2tfcHN5Y2gucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2Rlc2tfbWVkaWEnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdkZXNrX21lZGlhJywgJ2Fzc2V0cy9zcHJpdGVzL2Rlc2tfbWVkaWEucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2Rlc2tfZXRoaWNzJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnZGVza19ldGhpY3MnLCAnYXNzZXRzL3Nwcml0ZXMvZGVza19ldGhpY3MucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2Rlc2tfbGluZycpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Rlc2tfbGluZycsICdhc3NldHMvc3ByaXRlcy9kZXNrX2xpbmcucG5nJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRlc2tzLmNsZWFyKCk7XG4gICAgdGhpcy5wYWNrZXRzID0gW107XG4gICAgdGhpcy5tb3RlcyA9IFtdO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG5cbiAgICAvLyAxLiBTdHVkaW8gZmxvb3IgYmFja2dyb3VuZFxuICAgIHRoaXMuYmcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc3R1ZGlvX2JnJykuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy52aWduZXR0ZSA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5jb25kdWl0R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIC8vIDIuIEFtYmllbnQgY2l2aWMgc2VudGltZW50IG1vdGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICBjb25zdCBhcmMgPSB0aGlzLmFkZC5jaXJjbGUoXG4gICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oNDAsIE1hdGgubWF4KDIwMCwgdGhpcy5zY2FsZS53aWR0aCAtIDQwKSksXG4gICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oNDAsIE1hdGgubWF4KDIwMCwgdGhpcy5zY2FsZS5oZWlnaHQgLSA0MCkpLFxuICAgICAgICBQaGFzZXIuTWF0aC5CZXR3ZWVuKDIsIDQpLFxuICAgICAgICAweDM4YmRmOCxcbiAgICAgICAgMC4zNSxcbiAgICAgICk7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICBhcmMsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTEyLCAxMiksXG4gICAgICAgIHZ5OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTE0LCAtNCksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyAzLiBDZW50cmFsIENpdHkgSG9sby1UYWJsZVxuICAgIHRoaXMuY2l0eUNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICB0aGlzLmNpdHlIYWxvID0gdGhpcy5hZGQuY2lyY2xlKDAsIDYsIDExOCwgMHgyMmQzZWUsIDAuMTQpLnNldFN0cm9rZVN0eWxlKDIuNSwgMHgzOGJkZjgsIDAuNyk7XG4gICAgdGhpcy5jaXR5U3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NpdHlfaHViJykuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5jaXR5UHVsc2VUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDEwOCwgJ01FVFJPVkFMRSBIVUInLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnI2UyZjFmZicsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwYzE4MmMnLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDEwLCB5OiA0IH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMuY2l0eUNvbnRhaW5lci5hZGQoW3RoaXMuY2l0eUhhbG8sIHRoaXMuY2l0eVNwcml0ZSwgdGhpcy5jaXR5UHVsc2VUZXh0XSk7XG5cbiAgICAvLyA0LiBGb3VyIEludGVyY29ubmVjdGVkIEh1bWFuaXRpZXMgRGVza3MgKG1hdGNoZWQgdG8gc3R1ZGlvX2JnIGNvbmR1aXQgY29sb3JzISlcbiAgICBjb25zdCBkZXNrQ29uZmlnczogeyBpZDogRGVza0lkOyB0ZXg6IHN0cmluZyB9W10gPSBbXG4gICAgICB7IGlkOiAnbWVkaWEnLCB0ZXg6ICdkZXNrX21lZGlhJyB9LCAgIC8vIFRvcC1sZWZ0IGN5YW4gY29uZHVpdFxuICAgICAgeyBpZDogJ3BzeWNoJywgdGV4OiAnZGVza19wc3ljaCcgfSwgICAvLyBUb3AtcmlnaHQgYW1iZXIgY29uZHVpdFxuICAgICAgeyBpZDogJ2V0aGljcycsIHRleDogJ2Rlc2tfZXRoaWNzJyB9LCAvLyBCb3R0b20tbGVmdCB2aW9sZXQgY29uZHVpdFxuICAgICAgeyBpZDogJ2xpbmcnLCB0ZXg6ICdkZXNrX2xpbmcnIH0sICAgICAvLyBCb3R0b20tcmlnaHQgZW1lcmFsZCBjb25kdWl0XG4gICAgXTtcblxuICAgIGZvciAoY29uc3QgY2ZnIG9mIGRlc2tDb25maWdzKSB7XG4gICAgICBjb25zdCBtZXRhID0gREVTS19NRVRBW2NmZy5pZF07XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCk7XG5cbiAgICAgIGNvbnN0IHB1bHNlUmluZyA9IHRoaXMuYWRkXG4gICAgICAgIC5jaXJjbGUoMCwgMTAsIDc0LCBtZXRhLmNvbG9yTnVtLCAwLjA4KVxuICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMi41LCBtZXRhLmNvbG9yTnVtLCAwLjc1KTtcbiAgICAgIGNvbnN0IHJpbmcgPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKDAsIDEwLCA2NCwgbWV0YS5jb2xvck51bSwgMC4xNClcbiAgICAgICAgLnNldFN0cm9rZVN0eWxlKDIsIG1ldGEuY29sb3JOdW0sIDAuODUpO1xuXG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCBjZmcudGV4KS5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29uc3QgYmFkZ2VCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBuYW1lVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDcyLCBtZXRhLnNob3J0TmFtZS50b1VwcGVyQ2FzZSgpLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgICAgc3Ryb2tlOiAnIzA3MTAxZicsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAgIGNvbnN0IHN0YXR1c1RleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCA5MSwgJ05FVyBUQVNLJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZGU2OGEnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMxNzI1M2QnLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW3B1bHNlUmluZywgcmluZywgc3ByaXRlLCBiYWRnZUJnLCBuYW1lVGV4dCwgc3RhdHVzVGV4dF0pO1xuXG4gICAgICBjb25zdCBoaXRBcmVhID0gbmV3IFBoYXNlci5HZW9tLkNpcmNsZSgwLCA4LCA4Nik7XG4gICAgICBjb250YWluZXIuc2V0SW50ZXJhY3RpdmUoaGl0QXJlYSwgUGhhc2VyLkdlb20uQ2lyY2xlLkNvbnRhaW5zKTtcbiAgICAgIGlmIChjb250YWluZXIuaW5wdXQpIHtcbiAgICAgICAgY29udGFpbmVyLmlucHV0LmN1cnNvciA9ICdwb2ludGVyJztcbiAgICAgIH1cblxuICAgICAgY29udGFpbmVyLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHsgdGFyZ2V0czogc3ByaXRlLCBzY2FsZTogc3ByaXRlLnNjYWxlICogMS4wNiwgZHVyYXRpb246IDEzMCwgZWFzZTogJ1F1YWQuZWFzZU91dCcgfSk7XG4gICAgICAgIHJpbmcuc2V0RmlsbFN0eWxlKG1ldGEuY29sb3JOdW0sIDAuMjgpO1xuICAgICAgfSk7XG4gICAgICBjb250YWluZXIub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICAgIHRoaXMubGF5b3V0U3R1ZGlvKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICAgICAgcmluZy5zZXRGaWxsU3R5bGUobWV0YS5jb2xvck51bSwgMC4xNCk7XG4gICAgICB9KTtcbiAgICAgIGNvbnRhaW5lci5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnN0b3JlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy5vbkRlc2tTZWxlY3QoY2ZnLmlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuZGVza3Muc2V0KGNmZy5pZCwge1xuICAgICAgICBpZDogY2ZnLmlkLFxuICAgICAgICBjb250YWluZXIsXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgcmluZyxcbiAgICAgICAgcHVsc2VSaW5nLFxuICAgICAgICBiYWRnZUJnLFxuICAgICAgICBuYW1lVGV4dCxcbiAgICAgICAgc3RhdHVzVGV4dCxcbiAgICAgICAgYmFzZVg6IDAsXG4gICAgICAgIGJhc2VZOiAwLFxuICAgICAgICBjb2xvck51bTogbWV0YS5jb2xvck51bSxcbiAgICAgIH0pO1xuXG4gICAgICAvLyAyIGRhdGEgcGFja2V0cyBwZXIgZGVzayBjb25kdWl0XG4gICAgICBmb3IgKGxldCBwID0gMDsgcCA8IDI7IHArKykge1xuICAgICAgICBjb25zdCBkb3QgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgNC41LCBtZXRhLmNvbG9yTnVtLCAwLjkpO1xuICAgICAgICB0aGlzLnBhY2tldHMucHVzaCh7XG4gICAgICAgICAgZG90LFxuICAgICAgICAgIGRlc2tJZDogY2ZnLmlkLFxuICAgICAgICAgIHByb2dyZXNzOiBwICogMC41LFxuICAgICAgICAgIHNwZWVkOiAwLjI4ICsgcCAqIDAuMDYsXG4gICAgICAgICAgZGlyOiBwICUgMiA9PT0gMCA/IDEgOiAtMSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSW5pdGlhbCBsYXlvdXQgJiBzeW5jXG4gICAgdGhpcy5sYXlvdXRTdHVkaW8odGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuc3luY1Zpc3VhbFN0YXRlKCk7XG5cbiAgICAvLyBMaXN0ZW5lcnMgKGNsZWFuZWQgdXAgb24gc2h1dGRvd24pXG4gICAgdGhpcy5ib3VuZFJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnN5cyB8fCAhdGhpcy5zeXMuaXNBY3RpdmUoKSkgcmV0dXJuO1xuICAgICAgdGhpcy5sYXlvdXRTdHVkaW8oZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplKTtcblxuICAgIHRoaXMuYm91bmRTdG9yZUNoYW5nZSA9ICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5zeXMgfHwgIXRoaXMuc3lzLmlzQWN0aXZlKCkpIHJldHVybjtcbiAgICAgIHRoaXMuc3luY1Zpc3VhbFN0YXRlKCk7XG4gICAgfTtcbiAgICB0aGlzLnN0b3JlLm9uKCdjaGFuZ2UnLCB0aGlzLmJvdW5kU3RvcmVDaGFuZ2UpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZShQaGFzZXIuU2NlbmVzLkV2ZW50cy5TSFVURE9XTiwgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYm91bmRSZXNpemUpIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplKTtcbiAgICAgIGlmICh0aGlzLmJvdW5kU3RvcmVDaGFuZ2UpIHRoaXMuc3RvcmUub2ZmKCdjaGFuZ2UnLCB0aGlzLmJvdW5kU3RvcmVDaGFuZ2UpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTdHVkaW8odzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHcgKiAwLjU7XG4gICAgY29uc3QgY3kgPSBoICogMC41MTtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaCA+IHcgKiAxLjA1O1xuICAgIGNvbnN0IG1pbkRpbSA9IE1hdGgubWluKHcsIGgpO1xuXG4gICAgLy8gQmFja2dyb3VuZCBjb3ZlclxuICAgIGlmICh0aGlzLmJnKSB7XG4gICAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodyAvIDIwNDgsIGggLyAxMDI0KTtcbiAgICAgIHRoaXMuYmcuc2V0UG9zaXRpb24oY3gsIGN5KS5zZXRTY2FsZShiZ1NjYWxlKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgZGFyayBlZGdlIHZpZ25ldHRlIHNvIEhVRCBhbHdheXMgcG9wc1xuICAgIGlmICh0aGlzLnZpZ25ldHRlKSB7XG4gICAgICB0aGlzLnZpZ25ldHRlLmNsZWFyKCk7XG4gICAgICB0aGlzLnZpZ25ldHRlLmZpbGxTdHlsZSgweDA3MGQxOCwgMC4zNCk7XG4gICAgICB0aGlzLnZpZ25ldHRlLmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICAgIH1cblxuICAgIC8vIENlbnRyYWwgY2l0eSB0YWJsZVxuICAgIGNvbnN0IGh1YlNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAobWluRGltIC8gOTYwLCAwLjM2LCAwLjYyKTtcbiAgICBpZiAodGhpcy5jaXR5Q29udGFpbmVyKSB7XG4gICAgICB0aGlzLmNpdHlDb250YWluZXIuc2V0UG9zaXRpb24oY3gsIGN5KTtcbiAgICAgIHRoaXMuY2l0eVNwcml0ZS5zZXRTY2FsZShodWJTY2FsZSk7XG4gICAgICB0aGlzLmNpdHlIYWxvLnNldFNjYWxlKGh1YlNjYWxlICogMS40NSk7XG4gICAgICB0aGlzLmNpdHlQdWxzZVRleHQuc2V0WShNYXRoLnJvdW5kKDEzNSAqIGh1YlNjYWxlICsgMTgpKTtcbiAgICB9XG5cbiAgICAvLyA0IGRlc2sgcG9zaXRpb25zIChzYWZlIGZyb20gdG9wIEhVRCBhbmQgYm90dG9tIGRvY2sgb24gYm90aCBkZXNrdG9wICYgbW9iaWxlKVxuICAgIGNvbnN0IGR4ID0gaXNQb3J0cmFpdCA/IHcgKiAwLjI3IDogTWF0aC5taW4odyAqIDAuMjksIDM2MCk7XG4gICAgY29uc3QgZHkgPSBpc1BvcnRyYWl0ID8gaCAqIDAuMjEgOiBNYXRoLm1pbihoICogMC4yMywgMTc1KTtcbiAgICBjb25zdCBkZXNrU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChtaW5EaW0gLyA5MDAsIDAuNDIsIDAuNzIpO1xuXG4gICAgY29uc3QgY29vcmRzOiBSZWNvcmQ8RGVza0lkLCBbbnVtYmVyLCBudW1iZXJdPiA9IHtcbiAgICAgIG1lZGlhOiBbY3ggLSBkeCwgY3kgLSBkeV0sXG4gICAgICBwc3ljaDogW2N4ICsgZHgsIGN5IC0gZHldLFxuICAgICAgZXRoaWNzOiBbY3ggLSBkeCwgY3kgKyBkeV0sXG4gICAgICBsaW5nOiBbY3ggKyBkeCwgY3kgKyBkeV0sXG4gICAgfTtcblxuICAgIGZvciAoY29uc3QgW2lkLCBub2RlXSBvZiB0aGlzLmRlc2tzLmVudHJpZXMoKSkge1xuICAgICAgY29uc3QgW3B4LCBweV0gPSBjb29yZHNbaWRdO1xuICAgICAgbm9kZS5iYXNlWCA9IHB4O1xuICAgICAgbm9kZS5iYXNlWSA9IHB5O1xuICAgICAgbm9kZS5jb250YWluZXIuc2V0UG9zaXRpb24ocHgsIHB5KTtcbiAgICAgIG5vZGUuc3ByaXRlLnNldFNjYWxlKGRlc2tTY2FsZSk7XG4gICAgICBub2RlLnJpbmcuc2V0U2NhbGUoZGVza1NjYWxlICogMS4xNSk7XG4gICAgICBub2RlLnB1bHNlUmluZy5zZXRTY2FsZShkZXNrU2NhbGUgKiAxLjI1KTtcblxuICAgICAgY29uc3QgbGFiZWxZID0gTWF0aC5yb3VuZCg5MiAqIGRlc2tTY2FsZSArIDE2KTtcbiAgICAgIG5vZGUubmFtZVRleHQuc2V0WShsYWJlbFkpO1xuICAgICAgbm9kZS5zdGF0dXNUZXh0LnNldFkobGFiZWxZICsgMjEpO1xuXG4gICAgICBub2RlLmJhZGdlQmcuY2xlYXIoKTtcbiAgICAgIG5vZGUuYmFkZ2VCZy5maWxsU3R5bGUoMHgwOTEzMjUsIDAuODIpO1xuICAgICAgbm9kZS5iYWRnZUJnLmZpbGxSb3VuZGVkUmVjdCgtNjQsIGxhYmVsWSAtIDEyLCAxMjgsIDQ0LCAxMCk7XG4gICAgICBub2RlLmJhZGdlQmcubGluZVN0eWxlKDEuNSwgbm9kZS5jb2xvck51bSwgMC41NSk7XG4gICAgICBub2RlLmJhZGdlQmcuc3Ryb2tlUm91bmRlZFJlY3QoLTY0LCBsYWJlbFkgLSAxMiwgMTI4LCA0NCwgMTApO1xuICAgIH1cblxuICAgIC8vIEdsb3dpbmcgY29uZHVpdCBsaW5lcyBjb25uZWN0aW5nIGVhY2ggZGVzayB0byBjZW50cmFsIGNpdHkgaHViXG4gICAgaWYgKHRoaXMuY29uZHVpdEdmeCkge1xuICAgICAgdGhpcy5jb25kdWl0R2Z4LmNsZWFyKCk7XG4gICAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5kZXNrcy52YWx1ZXMoKSkge1xuICAgICAgICB0aGlzLmNvbmR1aXRHZngubGluZVN0eWxlKDQsIG5vZGUuY29sb3JOdW0sIDAuMjIpO1xuICAgICAgICB0aGlzLmNvbmR1aXRHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMuY29uZHVpdEdmeC5tb3ZlVG8oY3gsIGN5KTtcbiAgICAgICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVUbyhub2RlLmJhc2VYLCBub2RlLmJhc2VZKTtcbiAgICAgICAgdGhpcy5jb25kdWl0R2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgICB0aGlzLmNvbmR1aXRHZngubGluZVN0eWxlKDEuNSwgbm9kZS5jb2xvck51bSwgMC42NSk7XG4gICAgICAgIHRoaXMuY29uZHVpdEdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5jb25kdWl0R2Z4Lm1vdmVUbyhjeCwgY3kpO1xuICAgICAgICB0aGlzLmNvbmR1aXRHZngubGluZVRvKG5vZGUuYmFzZVgsIG5vZGUuYmFzZVkpO1xuICAgICAgICB0aGlzLmNvbmR1aXRHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzeW5jVmlzdWFsU3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0b3JlIHx8ICF0aGlzLmNpdHlIYWxvKSByZXR1cm47XG5cbiAgICAvLyBTaGlmdCBjaXR5IGhhbG8gY29sb3IgYmFzZWQgb24gVHJ1c3QgdnMgUG9sYXJpemF0aW9uXG4gICAgY29uc3QgaGFybW9ueSA9ICh0aGlzLnN0b3JlLnB1YmxpY1RydXN0ICsgKDEwMCAtIHRoaXMuc3RvcmUucG9sYXJpemF0aW9uKSkgLyAyMDA7XG4gICAgY29uc3QgaGFsb0NvbG9yID0gaGFybW9ueSA+PSAwLjY1ID8gMHgzNGQzOTkgOiBoYXJtb255ID49IDAuNDUgPyAweDM4YmRmOCA6IDB4ZjU5ZTBiO1xuICAgIHRoaXMuY2l0eUhhbG8uc2V0RmlsbFN0eWxlKGhhbG9Db2xvciwgMC4xNik7XG4gICAgdGhpcy5jaXR5SGFsby5zZXRTdHJva2VTdHlsZSgzLCBoYWxvQ29sb3IsIDAuOCk7XG4gICAgdGhpcy5jaXR5UHVsc2VUZXh0LnNldFRleHQoYE1FVFJPVkFMRSBcdTAwQjcgVFJVU1QgJHt0aGlzLnN0b3JlLnB1YmxpY1RydXN0fSVgKTtcblxuICAgIGNvbnN0IHR1dFN0ZXAgPVxuICAgICAgdGhpcy5zdG9yZS50dXRvcmlhbFN0ZXAgPj0gMCAmJiB0aGlzLnN0b3JlLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aFxuICAgICAgICA/IFRVVE9SSUFMX1NURVBTW3RoaXMuc3RvcmUudHV0b3JpYWxTdGVwXVxuICAgICAgICA6IG51bGw7XG5cbiAgICBmb3IgKGNvbnN0IFtpZCwgbm9kZV0gb2YgdGhpcy5kZXNrcy5lbnRyaWVzKCkpIHtcbiAgICAgIGNvbnN0IHRhc2tJZCA9IHRoaXMuc3RvcmUuZ2V0VGFza0lkRm9yRGVzayhpZCk7XG4gICAgICBjb25zdCBkb25lID0gdGhpcy5zdG9yZS5pc1Rhc2tDb21wbGV0ZWQodGFza0lkKTtcbiAgICAgIGNvbnN0IGlzU3BvdGxpZ2h0ID0gdHV0U3RlcD8uaGlnaGxpZ2h0RGVzayA9PT0gaWQ7XG5cbiAgICAgIGlmIChkb25lKSB7XG4gICAgICAgIG5vZGUuc3RhdHVzVGV4dC5zZXRUZXh0KCdDT01QTEVURSBcdTI3MTMnKTtcbiAgICAgICAgbm9kZS5zdGF0dXNUZXh0LnNldENvbG9yKCcjNmVlN2I3Jyk7XG4gICAgICB9IGVsc2UgaWYgKGlzU3BvdGxpZ2h0KSB7XG4gICAgICAgIG5vZGUuc3RhdHVzVGV4dC5zZXRUZXh0KCdTVEFSVCBIRVJFIFx1MjYwNScpO1xuICAgICAgICBub2RlLnN0YXR1c1RleHQuc2V0Q29sb3IoJyNmZGUwNDcnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG5vZGUuc3RhdHVzVGV4dC5zZXRUZXh0KCdBQ1RJVkUgVEFTSycpO1xuICAgICAgICBub2RlLnN0YXR1c1RleHQuc2V0Q29sb3IoJyNmZGU2OGEnKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4xKTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICBjb25zdCBjeCA9IHRoaXMuc2NhbGUud2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0aGlzLnNjYWxlLmhlaWdodCAqIDAuNTE7XG5cbiAgICAvLyBHZW50bGUgaG9sbyBicmVhdGhpbmcgb24gY2l0eSB0YWJsZVxuICAgIGlmICh0aGlzLmNpdHlIYWxvKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjIpICogMC4wNDtcbiAgICAgIHRoaXMuY2l0eUhhbG8uc2V0QWxwaGEoMC43NSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMikgKiAwLjIpO1xuICAgICAgdGhpcy5jaXR5U3ByaXRlLnNldFkoTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS44KSAqIDMpO1xuICAgICAgdGhpcy5jaXR5SGFsby5zZXRTY2FsZSh0aGlzLmNpdHlTcHJpdGUuc2NhbGUgKiAxLjQ1ICogcHVsc2UpO1xuICAgIH1cblxuICAgIC8vIFB1bHNlIHJpbmdzIG9uIHBlbmRpbmcgZGVza3MgKGV4dHJhIGJyaWdodCBmb3IgdHV0b3JpYWwgc3BvdGxpZ2h0KVxuICAgIGNvbnN0IHR1dFN0ZXAgPVxuICAgICAgdGhpcy5zdG9yZS50dXRvcmlhbFN0ZXAgPj0gMCAmJiB0aGlzLnN0b3JlLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aFxuICAgICAgICA/IFRVVE9SSUFMX1NURVBTW3RoaXMuc3RvcmUudHV0b3JpYWxTdGVwXVxuICAgICAgICA6IG51bGw7XG5cbiAgICBmb3IgKGNvbnN0IFtpZCwgbm9kZV0gb2YgdGhpcy5kZXNrcy5lbnRyaWVzKCkpIHtcbiAgICAgIGNvbnN0IGRvbmUgPSB0aGlzLnN0b3JlLmlzVGFza0NvbXBsZXRlZCh0aGlzLnN0b3JlLmdldFRhc2tJZEZvckRlc2soaWQpKTtcbiAgICAgIGNvbnN0IGlzU3BvdGxpZ2h0ID0gdHV0U3RlcD8uaGlnaGxpZ2h0RGVzayA9PT0gaWQ7XG4gICAgICBjb25zdCB3YXZlID0gKE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIChpc1Nwb3RsaWdodCA/IDUuMiA6IDIuNikgKyBub2RlLmJhc2VYKSArIDEpICogMC41O1xuICAgICAgaWYgKGRvbmUpIHtcbiAgICAgICAgbm9kZS5wdWxzZVJpbmcuc2V0QWxwaGEoMC4yKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG5vZGUucHVsc2VSaW5nLnNldEFscGhhKGlzU3BvdGxpZ2h0ID8gMC40NSArIHdhdmUgKiAwLjUgOiAwLjI1ICsgd2F2ZSAqIDAuNDUpO1xuICAgICAgICBjb25zdCBiYXNlU2NhbGUgPSBub2RlLnNwcml0ZS5zY2FsZSAqIDEuMjQ7XG4gICAgICAgIG5vZGUucHVsc2VSaW5nLnNldFNjYWxlKGJhc2VTY2FsZSAqICgxICsgd2F2ZSAqIChpc1Nwb3RsaWdodCA/IDAuMTggOiAwLjA5KSkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE1vdmUgZGF0YSBwYWNrZXRzIGFsb25nIGNvbmR1aXRzXG4gICAgZm9yIChjb25zdCBwa3Qgb2YgdGhpcy5wYWNrZXRzKSB7XG4gICAgICBjb25zdCBub2RlID0gdGhpcy5kZXNrcy5nZXQocGt0LmRlc2tJZCk7XG4gICAgICBpZiAoIW5vZGUpIGNvbnRpbnVlO1xuICAgICAgcGt0LnByb2dyZXNzID0gKHBrdC5wcm9ncmVzcyArIGR0ICogcGt0LnNwZWVkKSAlIDE7XG4gICAgICBjb25zdCB0ID0gcGt0LmRpciA9PT0gMSA/IHBrdC5wcm9ncmVzcyA6IDEgLSBwa3QucHJvZ3Jlc3M7XG4gICAgICBwa3QuZG90LnNldFBvc2l0aW9uKFxuICAgICAgICBQaGFzZXIuTWF0aC5MaW5lYXIobm9kZS5iYXNlWCwgY3gsIHQpLFxuICAgICAgICBQaGFzZXIuTWF0aC5MaW5lYXIobm9kZS5iYXNlWSwgY3ksIHQpLFxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBGbG9hdCBhbWJpZW50IG1vdGVzXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBtLmFyYy54ICs9IG0udnggKiBkdDtcbiAgICAgIG0uYXJjLnkgKz0gbS52eSAqIGR0O1xuICAgICAgaWYgKG0uYXJjLnkgPCAtMTApIHtcbiAgICAgICAgbS5hcmMueSA9IGggKyAxMDtcbiAgICAgICAgbS5hcmMueCA9IFBoYXNlci5NYXRoLkJldHdlZW4oMjAsIE1hdGgubWF4KDQwLCB3IC0gMjApKTtcbiAgICAgIH1cbiAgICAgIGlmIChtLmFyYy54IDwgLTEwKSBtLmFyYy54ID0gdyArIDEwO1xuICAgICAgaWYgKG0uYXJjLnggPiB3ICsgMTApIG0uYXJjLnggPSAtMTA7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBEZXNrSWQsIEltcGFjdExldmVsLCBQb2xpY3lCcmllZiB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB0eXBlIHsgR2FtZVN0b3JlIH0gZnJvbSAnLi4vc3RhdGUvZ2FtZVN0YXRlJztcbmltcG9ydCB0eXBlIHsgU3R1ZGlvQXVkaW8gfSBmcm9tICcuLi9hdWRpby9zdHVkaW9BdWRpbyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgRGVza1BhbmVsQ2FsbGJhY2tzIHtcbiAgb25Db21wbGV0ZTogKGRlc2s6IERlc2tJZCwgdGFza0lkOiBzdHJpbmcsIHRydXN0RGVsdGE6IG51bWJlciwgcG9sYXJEZWx0YTogbnVtYmVyLCBicmllZjogUG9saWN5QnJpZWYpID0+IHZvaWQ7XG4gIG9uQ2xvc2U6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBEZXNrUGFuZWxzIHtcbiAgcHJpdmF0ZSBwc3ljaFZhbHVlczogUmVjb3JkPHN0cmluZywgeyBzMTogbnVtYmVyOyBzMjogbnVtYmVyOyBmZWVkYmFjaz86IHN0cmluZzsgb2s/OiBib29sZWFuIH0+ID0ge307XG4gIHByaXZhdGUgbWVkaWFWYWx1ZXM6IFJlY29yZDxzdHJpbmcsIHsgdGFjdGljczogU2V0PHN0cmluZz47IGFjdGlvbjogc3RyaW5nIHwgbnVsbDsgZmVlZGJhY2s/OiBzdHJpbmc7IG9rPzogYm9vbGVhbiB9PiA9IHt9O1xuICBwcml2YXRlIGV0aGljc1ZhbHVlczogUmVjb3JkPHN0cmluZywgeyB2ZWlsT246IGJvb2xlYW47IGNsYXVzZXM6IFNldDxzdHJpbmc+OyBmZWVkYmFjaz86IHN0cmluZzsgb2s/OiBib29sZWFuIH0+ID0ge307XG4gIHByaXZhdGUgbGluZ1ZhbHVlczogUmVjb3JkPFxuICAgIHN0cmluZyxcbiAgICB7XG4gICAgICBhY3RpdmVKYXJnb246IHN0cmluZyB8IG51bGw7XG4gICAgICBwaWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nPjtcbiAgICAgIGNoYW5uZWxzOiBTZXQ8c3RyaW5nPjtcbiAgICAgIGZlZWRiYWNrPzogc3RyaW5nO1xuICAgICAgb2s/OiBib29sZWFuO1xuICAgIH1cbiAgPiA9IHt9O1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIHByaXZhdGUgc3RvcmU6IEdhbWVTdG9yZSxcbiAgICBwcml2YXRlIGF1ZGlvOiBTdHVkaW9BdWRpbyxcbiAgICBwcml2YXRlIGNhbGxiYWNrczogRGVza1BhbmVsQ2FsbGJhY2tzLFxuICApIHt9XG5cbiAgcHVibGljIHJlc2V0KCk6IHZvaWQge1xuICAgIHRoaXMucHN5Y2hWYWx1ZXMgPSB7fTtcbiAgICB0aGlzLm1lZGlhVmFsdWVzID0ge307XG4gICAgdGhpcy5ldGhpY3NWYWx1ZXMgPSB7fTtcbiAgICB0aGlzLmxpbmdWYWx1ZXMgPSB7fTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJEZXNrKFxuICAgIGRlc2s6IERlc2tJZCxcbiAgICBib2R5RWw6IEhUTUxFbGVtZW50LFxuICAgIGZvb3RlckVsOiBIVE1MRWxlbWVudCxcbiAgKTogdm9pZCB7XG4gICAgYm9keUVsLmlubmVySFRNTCA9ICcnO1xuICAgIGZvb3RlckVsLmlubmVySFRNTCA9ICcnO1xuXG4gICAgY29uc3Qgcm91bmQgPSB0aGlzLnN0b3JlLmdldEN1cnJlbnRSb3VuZCgpO1xuICAgIGlmIChkZXNrID09PSAncHN5Y2gnKSB7XG4gICAgICB0aGlzLnJlbmRlclBzeWNoKHJvdW5kLnBzeWNoLCBib2R5RWwsIGZvb3RlckVsKTtcbiAgICB9IGVsc2UgaWYgKGRlc2sgPT09ICdtZWRpYScpIHtcbiAgICAgIHRoaXMucmVuZGVyTWVkaWEocm91bmQubWVkaWEsIGJvZHlFbCwgZm9vdGVyRWwpO1xuICAgIH0gZWxzZSBpZiAoZGVzayA9PT0gJ2V0aGljcycpIHtcbiAgICAgIHRoaXMucmVuZGVyRXRoaWNzKHJvdW5kLmV0aGljcywgYm9keUVsLCBmb290ZXJFbCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVuZGVyTGluZyhyb3VuZC5saW5nLCBib2R5RWwsIGZvb3RlckVsKTtcbiAgICB9XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSAxLiBQU1lDSE9MT0dZIERFU0sgPT09PT09PT09PT09PT09PT09PT1cbiAgcHJpdmF0ZSByZW5kZXJQc3ljaChcbiAgICB0YXNrOiBSZXR1cm5UeXBlPEdhbWVTdG9yZVsnZ2V0Q3VycmVudFJvdW5kJ10+Wydwc3ljaCddLFxuICAgIGJvZHlFbDogSFRNTEVsZW1lbnQsXG4gICAgZm9vdGVyRWw6IEhUTUxFbGVtZW50LFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBkb25lID0gdGhpcy5zdG9yZS5pc1Rhc2tDb21wbGV0ZWQodGFzay5pZCk7XG4gICAgaWYgKCF0aGlzLnBzeWNoVmFsdWVzW3Rhc2suaWRdKSB7XG4gICAgICB0aGlzLnBzeWNoVmFsdWVzW3Rhc2suaWRdID0geyBzMTogMjIsIHMyOiAxOCB9O1xuICAgIH1cbiAgICBjb25zdCBzdGF0ZSA9IHRoaXMucHN5Y2hWYWx1ZXNbdGFzay5pZF07XG5cbiAgICBjb25zdCBhdmcgPSAoc3RhdGUuczEgKyBzdGF0ZS5zMikgLyAyO1xuICAgIGNvbnN0IGluVGFyZ2V0ID1cbiAgICAgIHN0YXRlLnMxID49IHRhc2sudGFyZ2V0MVswXSAmJlxuICAgICAgc3RhdGUuczEgPD0gdGFzay50YXJnZXQxWzFdICYmXG4gICAgICBzdGF0ZS5zMiA+PSB0YXNrLnRhcmdldDJbMF0gJiZcbiAgICAgIHN0YXRlLnMyIDw9IHRhc2sudGFyZ2V0MlsxXTtcblxuICAgIGNvbnN0IHByZXZpZXdUZXh0ID1cbiAgICAgIGluVGFyZ2V0IHx8IGF2ZyA+PSA3MFxuICAgICAgICA/IHRhc2sucHJldmlld3MuYmFsYW5jZWRcbiAgICAgICAgOiBhdmcgPj0gNDJcbiAgICAgICAgICA/IHRhc2sucHJldmlld3MubWlkXG4gICAgICAgICAgOiB0YXNrLnByZXZpZXdzLmxvdztcblxuICAgIGNvbnN0IG1vb2RMYWJlbCA9IGluVGFyZ2V0XG4gICAgICA/ICdcdTI3MTMgQ2FsbSwgRXZpZGVuY2UtQmFzZWQgJiBJbmNsdXNpdmUnXG4gICAgICA6IGF2ZyA+PSA0NVxuICAgICAgICA/ICdcdTI1RDAgR2V0dGluZyBDbG9zZXIgXHUyMDE0IEtlZXAgQmFsYW5jaW5nIEJvdGggU2xpZGVycydcbiAgICAgICAgOiAnXHUyNkEwIEhpZ2ggRW1vdGlvbmFsIFBvbGFyaXphdGlvbic7XG5cbiAgICBib2R5RWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImNhcmQtYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWxhYmVsXCI+SW5jb21pbmcgU3RhdGVtZW50IFx1MDBCNyAke3Rhc2suc291cmNlTGFiZWx9PC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwicXVvdGUtdGV4dFwiPiR7dGFzay5vcmlnaW5hbFF1b3RlfTwvcD5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1ib3hcIiBzdHlsZT1cImRpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1bW47Z2FwOjE0cHg7XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWxhYmVsXCI+VG9uZSBSZWZyYW1pbmcgU2xpZGVycyAoVHVuZSBCb3RoIHRvIEJhbGFuY2VkIEV2aWRlbmNlKTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWdyb3VwXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1wb2xlc1wiPlxuICAgICAgICAgICAgPHNwYW4+JHt0YXNrLnNsaWRlcjFMYWJlbFswXX08L3NwYW4+XG4gICAgICAgICAgICA8c3Ryb25nIGlkPVwicHN5Y2gtdjFcIiBzdHlsZT1cImNvbG9yOiNmZmZcIj4ke3N0YXRlLnMxfSU8L3N0cm9uZz5cbiAgICAgICAgICAgIDxzcGFuPiR7dGFzay5zbGlkZXIxTGFiZWxbMV19PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxpbnB1dCBpZD1cInBzeWNoLXMxXCIgY2xhc3M9XCJzdHVkaW8tc2xpZGVyXCIgdHlwZT1cInJhbmdlXCIgbWluPVwiMFwiIG1heD1cIjEwMFwiIHZhbHVlPVwiJHtzdGF0ZS5zMX1cIiAke2RvbmUgPyAnZGlzYWJsZWQnIDogJyd9IC8+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLWdyb3VwXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1wb2xlc1wiPlxuICAgICAgICAgICAgPHNwYW4+JHt0YXNrLnNsaWRlcjJMYWJlbFswXX08L3NwYW4+XG4gICAgICAgICAgICA8c3Ryb25nIGlkPVwicHN5Y2gtdjJcIiBzdHlsZT1cImNvbG9yOiNmZmZcIj4ke3N0YXRlLnMyfSU8L3N0cm9uZz5cbiAgICAgICAgICAgIDxzcGFuPiR7dGFzay5zbGlkZXIyTGFiZWxbMV19PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxpbnB1dCBpZD1cInBzeWNoLXMyXCIgY2xhc3M9XCJzdHVkaW8tc2xpZGVyXCIgdHlwZT1cInJhbmdlXCIgbWluPVwiMFwiIG1heD1cIjEwMFwiIHZhbHVlPVwiJHtzdGF0ZS5zMn1cIiAke2RvbmUgPyAnZGlzYWJsZWQnIDogJyd9IC8+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJsaXZlLXByZXZpZXctYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJiYWxhbmNlLXJlYWRvdXRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhcmQtbGFiZWxcIiBzdHlsZT1cIm1hcmdpbjowO2NvbG9yOiNmZGU2OGFcIj5MaXZlIFJlZnJhbWVkIEhlYWRsaW5lIFByZXZpZXc8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gaWQ9XCJwc3ljaC1tb29kXCIgc3R5bGU9XCJjb2xvcjoke2luVGFyZ2V0ID8gJyM2ZWU3YjcnIDogJyNmZGU2OGEnfVwiPiR7bW9vZExhYmVsfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGlkPVwicHN5Y2gtcHJldmlld1wiIGNsYXNzPVwicXVvdGUtdGV4dFwiIHN0eWxlPVwibWFyZ2luLXRvcDo4cHg7XCI+JHtwcmV2aWV3VGV4dH08L3A+XG4gICAgICA8L2Rpdj5cblxuICAgICAgJHtcbiAgICAgICAgZG9uZSB8fCBzdGF0ZS5mZWVkYmFja1xuICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJmZWVkYmFjay1ib3ggJHtzdGF0ZS5vayA9PT0gZmFsc2UgJiYgIWRvbmUgPyAnd2FybicgOiAnJ31cIj5cbiAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay10aXRsZVwiPiR7ZG9uZSA/ICdCcmllZiBQdWJsaXNoZWQgXHUwMEI3IFBvbGljeSBCcmllZiBVbmxvY2tlZCEnIDogJ0ZyYW1pbmcgQ2hlY2snfTwvZGl2PlxuICAgICAgICAgICAgICAgPHAgY2xhc3M9XCJmZWVkYmFjay10ZXh0XCI+JHtkb25lID8gdGFzay5zdWNjZXNzTm90ZSA6IHN0YXRlLmZlZWRiYWNrfTwvcD5cbiAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgOiAnJ1xuICAgICAgfVxuICAgIGA7XG5cbiAgICBjb25zdCBzMUVsID0gYm9keUVsLnF1ZXJ5U2VsZWN0b3I8SFRNTElucHV0RWxlbWVudD4oJyNwc3ljaC1zMScpO1xuICAgIGNvbnN0IHMyRWwgPSBib2R5RWwucXVlcnlTZWxlY3RvcjxIVE1MSW5wdXRFbGVtZW50PignI3BzeWNoLXMyJyk7XG4gICAgY29uc3QgdjFFbCA9IGJvZHlFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignI3BzeWNoLXYxJyk7XG4gICAgY29uc3QgdjJFbCA9IGJvZHlFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignI3BzeWNoLXYyJyk7XG4gICAgY29uc3QgcHJldkVsID0gYm9keUVsLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCcjcHN5Y2gtcHJldmlldycpO1xuICAgIGNvbnN0IG1vb2RFbCA9IGJvZHlFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignI3BzeWNoLW1vb2QnKTtcblxuICAgIGNvbnN0IHVwZGF0ZUxpdmUgPSAoKSA9PiB7XG4gICAgICBpZiAoIXMxRWwgfHwgIXMyRWwpIHJldHVybjtcbiAgICAgIHN0YXRlLnMxID0gTnVtYmVyKHMxRWwudmFsdWUpO1xuICAgICAgc3RhdGUuczIgPSBOdW1iZXIoczJFbC52YWx1ZSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTbGlkZXJUaWNrKCk7XG4gICAgICBpZiAodjFFbCkgdjFFbC50ZXh0Q29udGVudCA9IGAke3N0YXRlLnMxfSVgO1xuICAgICAgaWYgKHYyRWwpIHYyRWwudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5zMn0lYDtcbiAgICAgIGNvbnN0IGN1ckF2ZyA9IChzdGF0ZS5zMSArIHN0YXRlLnMyKSAvIDI7XG4gICAgICBjb25zdCBjdXJUYXJnZXQgPVxuICAgICAgICBzdGF0ZS5zMSA+PSB0YXNrLnRhcmdldDFbMF0gJiZcbiAgICAgICAgc3RhdGUuczEgPD0gdGFzay50YXJnZXQxWzFdICYmXG4gICAgICAgIHN0YXRlLnMyID49IHRhc2sudGFyZ2V0MlswXSAmJlxuICAgICAgICBzdGF0ZS5zMiA8PSB0YXNrLnRhcmdldDJbMV07XG4gICAgICBpZiAocHJldkVsKSB7XG4gICAgICAgIHByZXZFbC50ZXh0Q29udGVudCA9XG4gICAgICAgICAgY3VyVGFyZ2V0IHx8IGN1ckF2ZyA+PSA3MFxuICAgICAgICAgICAgPyB0YXNrLnByZXZpZXdzLmJhbGFuY2VkXG4gICAgICAgICAgICA6IGN1ckF2ZyA+PSA0MlxuICAgICAgICAgICAgICA/IHRhc2sucHJldmlld3MubWlkXG4gICAgICAgICAgICAgIDogdGFzay5wcmV2aWV3cy5sb3c7XG4gICAgICB9XG4gICAgICBpZiAobW9vZEVsKSB7XG4gICAgICAgIG1vb2RFbC50ZXh0Q29udGVudCA9IGN1clRhcmdldFxuICAgICAgICAgID8gJ1x1MjcxMyBDYWxtLCBFdmlkZW5jZS1CYXNlZCAmIEluY2x1c2l2ZSdcbiAgICAgICAgICA6IGN1ckF2ZyA+PSA0NVxuICAgICAgICAgICAgPyAnXHUyNUQwIEdldHRpbmcgQ2xvc2VyIFx1MjAxNCBLZWVwIEJhbGFuY2luZyBCb3RoIFNsaWRlcnMnXG4gICAgICAgICAgICA6ICdcdTI2QTAgSGlnaCBFbW90aW9uYWwgUG9sYXJpemF0aW9uJztcbiAgICAgICAgbW9vZEVsLnN0eWxlLmNvbG9yID0gY3VyVGFyZ2V0ID8gJyM2ZWU3YjcnIDogJyNmZGU2OGEnO1xuICAgICAgfVxuICAgIH07XG5cbiAgICBzMUVsPy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsIHVwZGF0ZUxpdmUpO1xuICAgIHMyRWw/LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgdXBkYXRlTGl2ZSk7XG5cbiAgICBmb290ZXJFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2NvbG9yOnZhcigtLXRleHQtbXV0ZWQpXCI+R29hbDogTW92ZSBib3RoIHNsaWRlcnMgaW50byB0aGUgY2FsbSwgY29tbXVuaXR5LWZvY3VzZWQgem9uZSAoNzAlXHUyMDEzOTUlKS48L3NwYW4+XG4gICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2dhcDo4cHg7XCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJkZXNrLWNsb3NlLWJ0blwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiPkJhY2sgdG8gU3R1ZGlvPC9idXR0b24+XG4gICAgICAgICR7XG4gICAgICAgICAgZG9uZVxuICAgICAgICAgICAgPyAnJ1xuICAgICAgICAgICAgOiBgPGJ1dHRvbiBpZD1cInBzeWNoLXN1Ym1pdC1idG5cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCI+UHVibGlzaCBSZWZyYW1lZCBCcmllZjwvYnV0dG9uPmBcbiAgICAgICAgfVxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGZvb3RlckVsLnF1ZXJ5U2VsZWN0b3IoJyNkZXNrLWNsb3NlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNsb3NlKCk7XG4gICAgfSk7XG5cbiAgICBmb290ZXJFbC5xdWVyeVNlbGVjdG9yKCcjcHN5Y2gtc3VibWl0LWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG9rID1cbiAgICAgICAgc3RhdGUuczEgPj0gdGFzay50YXJnZXQxWzBdIC0gNSAmJlxuICAgICAgICBzdGF0ZS5zMSA8PSAxMDAgJiZcbiAgICAgICAgc3RhdGUuczIgPj0gdGFzay50YXJnZXQyWzBdIC0gNSAmJlxuICAgICAgICBzdGF0ZS5zMiA8PSAxMDA7XG4gICAgICBpZiAob2spIHtcbiAgICAgICAgc3RhdGUub2sgPSB0cnVlO1xuICAgICAgICBzdGF0ZS5mZWVkYmFjayA9IHRhc2suc3VjY2Vzc05vdGU7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29tcGxldGUoJ3BzeWNoJywgdGFzay5pZCwgNCwgLTQsIHRhc2suYnJpZWYpO1xuICAgICAgICB0aGlzLnJlbmRlclBzeWNoKHRhc2ssIGJvZHlFbCwgZm9vdGVyRWwpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QWxlcnQoKTtcbiAgICAgICAgc3RhdGUub2sgPSBmYWxzZTtcbiAgICAgICAgc3RhdGUuZmVlZGJhY2sgPVxuICAgICAgICAgICdUaGlzIGRyYWZ0IHN0aWxsIHRyaWdnZXJzIHRvbyBtdWNoIGZlYXIgb3IgXCJ1cy12cy10aGVtXCIgdGVuc2lvbi4gU2xpZGUgYm90aCBiYXJzIGZ1cnRoZXIgcmlnaHQgdG93YXJkIEV2aWRlbmNlLUJhc2VkIGFuZCBTaGFyZWQgQ29tbXVuaXR5IChhYm92ZSA2NSUpIGFuZCBwdWJsaXNoIGFnYWluISc7XG4gICAgICAgIHRoaXMucmVuZGVyUHN5Y2godGFzaywgYm9keUVsLCBmb290ZXJFbCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSAyLiBNRURJQSBMSVRFUkFDWSBERVNLID09PT09PT09PT09PT09PT09PT09XG4gIHByaXZhdGUgcmVuZGVyTWVkaWEoXG4gICAgdGFzazogUmV0dXJuVHlwZTxHYW1lU3RvcmVbJ2dldEN1cnJlbnRSb3VuZCddPlsnbWVkaWEnXSxcbiAgICBib2R5RWw6IEhUTUxFbGVtZW50LFxuICAgIGZvb3RlckVsOiBIVE1MRWxlbWVudCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZG9uZSA9IHRoaXMuc3RvcmUuaXNUYXNrQ29tcGxldGVkKHRhc2suaWQpO1xuICAgIGlmICghdGhpcy5tZWRpYVZhbHVlc1t0YXNrLmlkXSkge1xuICAgICAgdGhpcy5tZWRpYVZhbHVlc1t0YXNrLmlkXSA9IHsgdGFjdGljczogbmV3IFNldCgpLCBhY3Rpb246IG51bGwgfTtcbiAgICB9XG4gICAgY29uc3Qgc3RhdGUgPSB0aGlzLm1lZGlhVmFsdWVzW3Rhc2suaWRdO1xuXG4gICAgYm9keUVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzb2NpYWwtcG9zdFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic29jaWFsLW1ldGFcIj5cbiAgICAgICAgICA8c3Ryb25nIHN0eWxlPVwiY29sb3I6I2ZmZlwiPiR7dGFzay5oYW5kbGV9PC9zdHJvbmc+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzb2NpYWwtdmlyYWwtdGFnXCI+JHt0YXNrLnZpcmFsU3RhdH08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cInF1b3RlLXRleHRcIj4ke3Rhc2sucG9zdEJvZHl9PC9wPlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWJveFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1sYWJlbFwiPlN0ZXAgMSBcdTAwQjcgU2VsZWN0IEFsbCBNYW5pcHVsYXRpb24gVGFjdGljcyBQcmVzZW50PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaGlwLWdyaWRcIiBpZD1cIm1lZGlhLXRhY3RpY3NcIj5cbiAgICAgICAgICAke3Rhc2sudGFjdGljc1xuICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgKHQpID0+IGBcbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic2VsZWN0LWNoaXAgJHtzdGF0ZS50YWN0aWNzLmhhcyh0LmlkKSA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLXRpZD1cIiR7dC5pZH1cIiAke2RvbmUgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgICAke3N0YXRlLnRhY3RpY3MuaGFzKHQuaWQpID8gJ1x1MjYxMScgOiAnXHUyNjEwJ30gJHt0LmxhYmVsfVxuICAgICAgICAgICAgPC9idXR0b24+YCxcbiAgICAgICAgICAgIClcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cImNhcmQtYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWxhYmVsXCI+U3RlcCAyIFx1MDBCNyBDaG9vc2UgdGhlIEJlc3QgQ2l2aWMgRmFjdC1DaGVjayBBY3Rpb248L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1bW47Z2FwOjhweDtcIiBpZD1cIm1lZGlhLWFjdGlvbnNcIj5cbiAgICAgICAgICAke3Rhc2suYWN0aW9uc1xuICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgKGEpID0+IGBcbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic2VsZWN0LWNoaXAgJHtzdGF0ZS5hY3Rpb24gPT09IGEuaWQgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1haWQ9XCIke2EuaWR9XCIgJHtkb25lID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAgICAgJHtzdGF0ZS5hY3Rpb24gPT09IGEuaWQgPyAnXHUyNUNGJyA6ICdcdTI1Q0InfSAke2EubGFiZWx9XG4gICAgICAgICAgICA8L2J1dHRvbj5gLFxuICAgICAgICAgICAgKVxuICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICAke1xuICAgICAgICBkb25lIHx8IHN0YXRlLmZlZWRiYWNrXG4gICAgICAgICAgPyBgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJveCAke3N0YXRlLm9rID09PSBmYWxzZSAmJiAhZG9uZSA/ICd3YXJuJyA6ICcnfVwiPlxuICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLXRpdGxlXCI+JHtkb25lID8gJ0F1ZGl0IENvbXBsZXRlIFx1MDBCNyBQb2xpY3kgQnJpZWYgVW5sb2NrZWQhJyA6ICdBdWRpdCBGZWVkYmFjayd9PC9kaXY+XG4gICAgICAgICAgICAgICA8cCBjbGFzcz1cImZlZWRiYWNrLXRleHRcIj4ke2RvbmUgPyB0YXNrLmV4cGxhbmF0aW9uIDogc3RhdGUuZmVlZGJhY2t9PC9wPlxuICAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICA6ICcnXG4gICAgICB9XG4gICAgYDtcblxuICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtdGlkXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoZG9uZSkgcmV0dXJuO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICBjb25zdCB0aWQgPSBidG4uZGF0YXNldC50aWQhO1xuICAgICAgICBpZiAoc3RhdGUudGFjdGljcy5oYXModGlkKSkgc3RhdGUudGFjdGljcy5kZWxldGUodGlkKTtcbiAgICAgICAgZWxzZSBzdGF0ZS50YWN0aWNzLmFkZCh0aWQpO1xuICAgICAgICB0aGlzLnJlbmRlck1lZGlhKHRhc2ssIGJvZHlFbCwgZm9vdGVyRWwpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBib2R5RWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWFpZF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGRvbmUpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgc3RhdGUuYWN0aW9uID0gYnRuLmRhdGFzZXQuYWlkITtcbiAgICAgICAgdGhpcy5yZW5kZXJNZWRpYSh0YXNrLCBib2R5RWwsIGZvb3RlckVsKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgZm9vdGVyRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTNweDtjb2xvcjp2YXIoLS10ZXh0LW11dGVkKVwiPlNwb3QgdGhlIG1pc2xlYWRpbmcgdGFjdGljcywgdGhlbiBwaWNrIHRoZSBtb3N0IGNvbnN0cnVjdGl2ZSBmYWN0LWNoZWNrLjwvc3Bhbj5cbiAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7Z2FwOjhweDtcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cImRlc2stY2xvc2UtYnRuXCIgY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCI+QmFjayB0byBTdHVkaW88L2J1dHRvbj5cbiAgICAgICAgJHtkb25lID8gJycgOiBgPGJ1dHRvbiBpZD1cIm1lZGlhLXN1Ym1pdC1idG5cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCI+UHVibGlzaCBGYWN0LUNoZWNrPC9idXR0b24+YH1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBmb290ZXJFbC5xdWVyeVNlbGVjdG9yKCcjZGVzay1jbG9zZS1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbG9zZSgpO1xuICAgIH0pO1xuXG4gICAgZm9vdGVyRWwucXVlcnlTZWxlY3RvcignI21lZGlhLXN1Ym1pdC1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBjaG9zZW5BY3Rpb24gPSB0YXNrLmFjdGlvbnMuZmluZCgoYSkgPT4gYS5pZCA9PT0gc3RhdGUuYWN0aW9uKTtcbiAgICAgIGlmICghY2hvc2VuQWN0aW9uKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUFsZXJ0KCk7XG4gICAgICAgIHN0YXRlLm9rID0gZmFsc2U7XG4gICAgICAgIHN0YXRlLmZlZWRiYWNrID0gJ0Nob29zZSBhIGNpdmljIGZhY3QtY2hlY2sgYWN0aW9uIGluIFN0ZXAgMiBiZWZvcmUgcHVibGlzaGluZyEnO1xuICAgICAgICB0aGlzLnJlbmRlck1lZGlhKHRhc2ssIGJvZHlFbCwgZm9vdGVyRWwpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHRydWVJZHMgPSB0YXNrLnRhY3RpY3MuZmlsdGVyKCh0KSA9PiB0LmlzUHJlc2VudCkubWFwKCh0KSA9PiB0LmlkKTtcbiAgICAgIGNvbnN0IGZhbHNlUGlja2VkID0gdGFzay50YWN0aWNzLnNvbWUoKHQpID0+ICF0LmlzUHJlc2VudCAmJiBzdGF0ZS50YWN0aWNzLmhhcyh0LmlkKSk7XG4gICAgICBjb25zdCBtYXRjaGVkVHJ1ZSA9IHRydWVJZHMuZmlsdGVyKChpZCkgPT4gc3RhdGUudGFjdGljcy5oYXMoaWQpKS5sZW5ndGg7XG5cbiAgICAgIGlmIChjaG9zZW5BY3Rpb24uaXNCZXN0ICYmIG1hdGNoZWRUcnVlID49IE1hdGgubWF4KDEsIHRydWVJZHMubGVuZ3RoIC0gMSkgJiYgIWZhbHNlUGlja2VkKSB7XG4gICAgICAgIHN0YXRlLm9rID0gdHJ1ZTtcbiAgICAgICAgc3RhdGUuZmVlZGJhY2sgPSBgJHtjaG9zZW5BY3Rpb24uZmVlZGJhY2t9ICR7dGFzay5leHBsYW5hdGlvbn1gO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbXBsZXRlKCdtZWRpYScsIHRhc2suaWQsIDQsIC00LCB0YXNrLmJyaWVmKTtcbiAgICAgICAgdGhpcy5yZW5kZXJNZWRpYSh0YXNrLCBib2R5RWwsIGZvb3RlckVsKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUFsZXJ0KCk7XG4gICAgICAgIHN0YXRlLm9rID0gZmFsc2U7XG4gICAgICAgIHN0YXRlLmZlZWRiYWNrID0gIWNob3NlbkFjdGlvbi5pc0Jlc3RcbiAgICAgICAgICA/IGNob3NlbkFjdGlvbi5mZWVkYmFja1xuICAgICAgICAgIDogJ0RvdWJsZS1jaGVjayBTdGVwIDE6IG1ha2Ugc3VyZSB5b3UgZmxhZ2dlZCB0aGUgcmVhbCBtYW5pcHVsYXRpb24gdGFjdGljcyAoYW5kIHNraXBwZWQgdGFjdGljcyB0aGF0IGFyZSBub3QgcHJlc2VudCBpbiB0aGlzIHBvc3QpLic7XG4gICAgICAgIHRoaXMucmVuZGVyTWVkaWEodGFzaywgYm9keUVsLCBmb290ZXJFbCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSAzLiBQSElMT1NPUEhZICYgRVRISUNTIERFU0sgPT09PT09PT09PT09PT09PT09PT1cbiAgcHJpdmF0ZSByZW5kZXJFdGhpY3MoXG4gICAgdGFzazogUmV0dXJuVHlwZTxHYW1lU3RvcmVbJ2dldEN1cnJlbnRSb3VuZCddPlsnZXRoaWNzJ10sXG4gICAgYm9keUVsOiBIVE1MRWxlbWVudCxcbiAgICBmb290ZXJFbDogSFRNTEVsZW1lbnQsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGRvbmUgPSB0aGlzLnN0b3JlLmlzVGFza0NvbXBsZXRlZCh0YXNrLmlkKTtcbiAgICBpZiAoIXRoaXMuZXRoaWNzVmFsdWVzW3Rhc2suaWRdKSB7XG4gICAgICB0aGlzLmV0aGljc1ZhbHVlc1t0YXNrLmlkXSA9IHsgdmVpbE9uOiBmYWxzZSwgY2xhdXNlczogbmV3IFNldCgpIH07XG4gICAgfVxuICAgIGNvbnN0IHN0YXRlID0gdGhpcy5ldGhpY3NWYWx1ZXNbdGFzay5pZF07XG5cbiAgICBjb25zdCBnZXRJbXBhY3QgPSAocmVzaWRlbnRJZDogc3RyaW5nLCBiYXNlOiBJbXBhY3RMZXZlbCk6IEltcGFjdExldmVsID0+IHtcbiAgICAgIGxldCBjdXJyZW50ID0gYmFzZTtcbiAgICAgIGZvciAoY29uc3QgYyBvZiB0YXNrLmNsYXVzZXMpIHtcbiAgICAgICAgaWYgKHN0YXRlLmNsYXVzZXMuaGFzKGMuaWQpICYmIGMuaGVscHNbcmVzaWRlbnRJZF0pIHtcbiAgICAgICAgICBjdXJyZW50ID0gYy5oZWxwc1tyZXNpZGVudElkXSE7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybiBjdXJyZW50O1xuICAgIH07XG5cbiAgICBjb25zdCBhbGxGYWlyID0gdGFzay5yZXNpZGVudHMuZXZlcnkoKHIpID0+IGdldEltcGFjdChyLmlkLCByLmJhc2VJbXBhY3QpID09PSAnZmFpcicpO1xuXG4gICAgYm9keUVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWJveFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1sYWJlbFwiPlByb3Bvc2VkIE1lYXN1cmUgVC03IFJ1bGU8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJxdW90ZS10ZXh0XCI+JHt0YXNrLnByb3Bvc2VkUnVsZX08L3A+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cInZlaWwtYmFyXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtZGlzcGxheSk7Y29sb3I6I2U5ZDVmZlwiPlxuICAgICAgICAgICAgJHtzdGF0ZS52ZWlsT24gPyAnXHVEODNEXHVERkUzIFZlaWwgb2YgSWdub3JhbmNlIEFDVElWRScgOiAnXHUyNkFBIFN0ZXAgMSBcdTAwQjcgQWN0aXZhdGUgVmVpbCBvZiBJZ25vcmFuY2UnfVxuICAgICAgICAgIDwvc3Ryb25nPlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTNweDtjb2xvcjp2YXIoLS10ZXh0LW11dGVkKVwiPlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgc3RhdGUudmVpbE9uXG4gICAgICAgICAgICAgICAgPyAnWW91ciBwZXJzb25hbCBpZGVudGl0eSBpcyBoaWRkZW4hIFlvdSBjb3VsZCBiZSBhbnkgcmVzaWRlbnQgYmVsb3dcdTIwMTRtYWtlIHN1cmUgZXZlcnkgZ3JvdXAgaXMgdHJlYXRlZCBmYWlybHkuJ1xuICAgICAgICAgICAgICAgIDogJ01hc2sgeW91ciBvd24gaWRlbnRpdHkgZmlyc3Qgc28geW91IGp1ZGdlIHRoaXMgdHJhbnNpdCBydWxlIGZyb20gZXZlcnkgcmVzaWRlbnRcdTIwMTlzIHNob2VzLidcbiAgICAgICAgICAgIH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gaWQ9XCJ2ZWlsLXRvZ2dsZS1idG5cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBzdHlsZT1cImJvcmRlci1jb2xvcjp2YXIoLS1hY2NlbnQtZXRoaWNzKVwiICR7ZG9uZSA/ICdkaXNhYmxlZCcgOiAnJ30+XG4gICAgICAgICAgJHtzdGF0ZS52ZWlsT24gPyAnVmVpbCBBY3RpdmUgXHUyNzEzJyA6ICdBY3RpdmF0ZSBWZWlsJ31cbiAgICAgICAgPC9idXR0b24+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cInJlc2lkZW50LWdyaWRcIj5cbiAgICAgICAgJHt0YXNrLnJlc2lkZW50c1xuICAgICAgICAgIC5tYXAoKHIsIGlkeCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgaW1wYWN0ID0gZ2V0SW1wYWN0KHIuaWQsIHIuYmFzZUltcGFjdCk7XG4gICAgICAgICAgICBjb25zdCBsYWJlbCA9IGltcGFjdCA9PT0gJ2ZhaXInID8gJ0ZBSVIgXHUyNzEzJyA6IGltcGFjdCA9PT0gJ3N0cmFpbmVkJyA/ICdTVFJBSU5FRCcgOiAnRVhDTFVERUQgXHUyNzE1JztcbiAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVzaWRlbnQtY2FyZFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVzaWRlbnQtbmFtZVwiPiR7c3RhdGUudmVpbE9uID8gYFJlc2lkZW50ICMke2lkeCArIDF9ICgke3Iucm9sZX0pYCA6IHIubmFtZX08L2Rpdj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJpbXBhY3QtcGlsbCAke2ltcGFjdH1cIj4ke2xhYmVsfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOnZhcigtLXRleHQtbXV0ZWQpO21hcmdpbi10b3A6MnB4O1wiPlxuICAgICAgICAgICAgICAgICR7aW1wYWN0ID09PSAnZmFpcicgPyAnUHJvdGVjdGVkICYgc2VydmVkIGZhaXJseS4nIDogci5iYXNlTm90ZX1cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5gO1xuICAgICAgICAgIH0pXG4gICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWJveFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1sYWJlbFwiPlN0ZXAgMiBcdTAwQjcgQWRkIEZhaXJuZXNzIENsYXVzZXMgKENob29zZSB1cCB0byAke3Rhc2subWF4Q2xhdXNlc30pPC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7ZmxleC1kaXJlY3Rpb246Y29sdW1uO2dhcDo4cHg7XCI+XG4gICAgICAgICAgJHt0YXNrLmNsYXVzZXNcbiAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgIChjKSA9PiBgXG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImNsYXVzZS1idG4gJHtzdGF0ZS5jbGF1c2VzLmhhcyhjLmlkKSA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLWNpZD1cIiR7Yy5pZH1cIiAke2RvbmUgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LWRpc3BsYXkpO2NvbG9yOiNmZmZcIj4ke3N0YXRlLmNsYXVzZXMuaGFzKGMuaWQpID8gJ1x1MjYxMScgOiAnXHUyNjEwJ30gJHtjLmxhYmVsfTwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDtjb2xvcjp2YXIoLS10ZXh0LW11dGVkKTttYXJnaW4tdG9wOjJweDtcIj4ke2MuZGVzY3JpcHRpb259PC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9idXR0b24+YCxcbiAgICAgICAgICAgIClcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgJHtcbiAgICAgICAgZG9uZSB8fCBzdGF0ZS5mZWVkYmFja1xuICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJmZWVkYmFjay1ib3ggJHtzdGF0ZS5vayA9PT0gZmFsc2UgJiYgIWRvbmUgPyAnd2FybicgOiAnJ31cIj5cbiAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay10aXRsZVwiPiR7ZG9uZSA/ICdWZWlsIFRlc3QgUGFzc2VkIFx1MDBCNyBQb2xpY3kgQnJpZWYgVW5sb2NrZWQhJyA6ICdGYWlybmVzcyBDaGVjayd9PC9kaXY+XG4gICAgICAgICAgICAgICA8cCBjbGFzcz1cImZlZWRiYWNrLXRleHRcIj4ke2RvbmUgPyB0YXNrLnN1Y2Nlc3NOb3RlIDogc3RhdGUuZmVlZGJhY2t9PC9wPlxuICAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICA6ICcnXG4gICAgICB9XG4gICAgYDtcblxuICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yKCcjdmVpbC10b2dnbGUtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKGRvbmUpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8ucGxheURlc2tPcGVuKCk7XG4gICAgICBzdGF0ZS52ZWlsT24gPSB0cnVlO1xuICAgICAgdGhpcy5yZW5kZXJFdGhpY3ModGFzaywgYm9keUVsLCBmb290ZXJFbCk7XG4gICAgfSk7XG5cbiAgICBib2R5RWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWNpZF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGRvbmUpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgY29uc3QgY2lkID0gYnRuLmRhdGFzZXQuY2lkITtcbiAgICAgICAgaWYgKHN0YXRlLmNsYXVzZXMuaGFzKGNpZCkpIHtcbiAgICAgICAgICBzdGF0ZS5jbGF1c2VzLmRlbGV0ZShjaWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGlmIChzdGF0ZS5jbGF1c2VzLnNpemUgPj0gdGFzay5tYXhDbGF1c2VzKSB7XG4gICAgICAgICAgICBjb25zdCBmaXJzdCA9IHN0YXRlLmNsYXVzZXMudmFsdWVzKCkubmV4dCgpLnZhbHVlO1xuICAgICAgICAgICAgaWYgKGZpcnN0KSBzdGF0ZS5jbGF1c2VzLmRlbGV0ZShmaXJzdCk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHN0YXRlLmNsYXVzZXMuYWRkKGNpZCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZW5kZXJFdGhpY3ModGFzaywgYm9keUVsLCBmb290ZXJFbCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGZvb3RlckVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxzcGFuIHN0eWxlPVwiZm9udC1zaXplOjEzcHg7Y29sb3I6dmFyKC0tdGV4dC1tdXRlZClcIj4ke2FsbEZhaXIgPyAnQWxsIHJlc2lkZW50IGdyb3VwcyBhcmUgRkFJUiEnIDogJ1R1cm4gZXZlcnkgU3RyYWluZWQvRXhjbHVkZWQgcmVzaWRlbnQgZ3JvdXAgdG8gRkFJUi4nfTwvc3Bhbj5cbiAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7Z2FwOjhweDtcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cImRlc2stY2xvc2UtYnRuXCIgY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCI+QmFjayB0byBTdHVkaW88L2J1dHRvbj5cbiAgICAgICAgJHtkb25lID8gJycgOiBgPGJ1dHRvbiBpZD1cImV0aGljcy1zdWJtaXQtYnRuXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiPlJ1biBWZWlsIFRlc3Q8L2J1dHRvbj5gfVxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGZvb3RlckVsLnF1ZXJ5U2VsZWN0b3IoJyNkZXNrLWNsb3NlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNsb3NlKCk7XG4gICAgfSk7XG5cbiAgICBmb290ZXJFbC5xdWVyeVNlbGVjdG9yKCcjZXRoaWNzLXN1Ym1pdC1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoIXN0YXRlLnZlaWxPbikge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlBbGVydCgpO1xuICAgICAgICBzdGF0ZS5vayA9IGZhbHNlO1xuICAgICAgICBzdGF0ZS5mZWVkYmFjayA9ICdGaXJzdCBjbGljayBcIkFjdGl2YXRlIFZlaWxcIiBzbyB5b3UgdGVzdCB0aGUgcnVsZSB3aXRob3V0IGtub3dpbmcgd2hpY2ggcmVzaWRlbnQgeW91IHdpbGwgYmUhJztcbiAgICAgICAgdGhpcy5yZW5kZXJFdGhpY3ModGFzaywgYm9keUVsLCBmb290ZXJFbCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChhbGxGYWlyKSB7XG4gICAgICAgIHN0YXRlLm9rID0gdHJ1ZTtcbiAgICAgICAgc3RhdGUuZmVlZGJhY2sgPSB0YXNrLnN1Y2Nlc3NOb3RlO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbXBsZXRlKCdldGhpY3MnLCB0YXNrLmlkLCA0LCAtMywgdGFzay5icmllZik7XG4gICAgICAgIHRoaXMucmVuZGVyRXRoaWNzKHRhc2ssIGJvZHlFbCwgZm9vdGVyRWwpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QWxlcnQoKTtcbiAgICAgICAgc3RhdGUub2sgPSBmYWxzZTtcbiAgICAgICAgc3RhdGUuZmVlZGJhY2sgPVxuICAgICAgICAgICdTb21lIHJlc2lkZW50cyBhcmUgc3RpbGwgU3RyYWluZWQgb3IgRXhjbHVkZWQhIFVuZGVyIHRoZSBWZWlsIG9mIElnbm9yYW5jZSwgYWRqdXN0IHlvdXIgRmFpcm5lc3MgQ2xhdXNlcyB1bnRpbCBldmVyeSByZXNpZGVudCBncm91cCBzaG93cyBGQUlSIFx1MjcxMy4nO1xuICAgICAgICB0aGlzLnJlbmRlckV0aGljcyh0YXNrLCBib2R5RWwsIGZvb3RlckVsKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IDQuIExJTkdVSVNUSUNTICYgU09DSU9MT0dZIERFU0sgPT09PT09PT09PT09PT09PT09PT1cbiAgcHJpdmF0ZSByZW5kZXJMaW5nKFxuICAgIHRhc2s6IFJldHVyblR5cGU8R2FtZVN0b3JlWydnZXRDdXJyZW50Um91bmQnXT5bJ2xpbmcnXSxcbiAgICBib2R5RWw6IEhUTUxFbGVtZW50LFxuICAgIGZvb3RlckVsOiBIVE1MRWxlbWVudCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZG9uZSA9IHRoaXMuc3RvcmUuaXNUYXNrQ29tcGxldGVkKHRhc2suaWQpO1xuICAgIGlmICghdGhpcy5saW5nVmFsdWVzW3Rhc2suaWRdKSB7XG4gICAgICB0aGlzLmxpbmdWYWx1ZXNbdGFzay5pZF0gPSB7XG4gICAgICAgIGFjdGl2ZUphcmdvbjogdGFzay5qYXJnb25JdGVtc1swXT8uaWQgPz8gbnVsbCxcbiAgICAgICAgcGlja3M6IHt9LFxuICAgICAgICBjaGFubmVsczogbmV3IFNldCgpLFxuICAgICAgfTtcbiAgICB9XG4gICAgY29uc3Qgc3RhdGUgPSB0aGlzLmxpbmdWYWx1ZXNbdGFzay5pZF07XG5cbiAgICBjb25zdCBjbGF1c2VIdG1sID0gdGFzay5jbGF1c2VQYXJ0c1xuICAgICAgLm1hcCgocGFydCkgPT4ge1xuICAgICAgICBpZiAodHlwZW9mIHBhcnQgPT09ICdzdHJpbmcnKSByZXR1cm4gcGFydDtcbiAgICAgICAgY29uc3QgaXRlbSA9IHRhc2suamFyZ29uSXRlbXMuZmluZCgoaikgPT4gai5pZCA9PT0gcGFydC5qYXJnb25JZCkhO1xuICAgICAgICBjb25zdCBwaWNrZWRPcHQgPSBpdGVtLm9wdGlvbnMuZmluZCgobykgPT4gby5pZCA9PT0gc3RhdGUucGlja3NbaXRlbS5pZF0pO1xuICAgICAgICBjb25zdCBpc0FjdGl2ZSA9IHN0YXRlLmFjdGl2ZUphcmdvbiA9PT0gaXRlbS5pZDtcbiAgICAgICAgcmV0dXJuIGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImphcmdvbi10b2tlbiAke2lzQWN0aXZlID8gJ2FjdGl2ZScgOiAnJ30gJHtwaWNrZWRPcHQgPyAndHJhbnNsYXRlZCcgOiAnJ31cIiBkYXRhLWppZD1cIiR7aXRlbS5pZH1cIj5cbiAgICAgICAgICAke3BpY2tlZE9wdCA/IGBcdTI3MTMgJHtwaWNrZWRPcHQudGV4dH1gIDogYFx1MjcwRSAke2l0ZW0udGVybX1gfVxuICAgICAgICA8L2J1dHRvbj5gO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGNvbnN0IGFjdGl2ZUl0ZW0gPSB0YXNrLmphcmdvbkl0ZW1zLmZpbmQoKGopID0+IGouaWQgPT09IHN0YXRlLmFjdGl2ZUphcmdvbik7XG5cbiAgICBib2R5RWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImNhcmQtYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWxhYmVsXCI+U3RlcCAxIFx1MDBCNyBDbGljayBFYWNoIEhpZ2hsaWdodGVkIEphcmdvbiBUZXJtIHRvIFRyYW5zbGF0ZSBJdDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiamFyZ29uLWNsYXVzZVwiPiR7Y2xhdXNlSHRtbH08L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICAke1xuICAgICAgICBhY3RpdmVJdGVtICYmICFkb25lXG4gICAgICAgICAgPyBgPGRpdiBjbGFzcz1cImNhcmQtYm94XCIgc3R5bGU9XCJib3JkZXItY29sb3I6cmdiYSg1MiwyMTEsMTUzLDAuNDUpXCI+XG4gICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1sYWJlbFwiIHN0eWxlPVwiY29sb3I6IzZlZTdiN1wiPkphcmdvbiBUcmFuc2xhdG9yIFx1MDBCNyBcIiR7YWN0aXZlSXRlbS50ZXJtfVwiPC9kaXY+XG4gICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtnYXA6OHB4O1wiPlxuICAgICAgICAgICAgICAgICAke2FjdGl2ZUl0ZW0ub3B0aW9uc1xuICAgICAgICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgICAgICAobykgPT4gYFxuICAgICAgICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic2VsZWN0LWNoaXAgJHtzdGF0ZS5waWNrc1thY3RpdmVJdGVtLmlkXSA9PT0gby5pZCA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLW9pZD1cIiR7by5pZH1cIiBzdHlsZT1cIiR7c3RhdGUucGlja3NbYWN0aXZlSXRlbS5pZF0gPT09IG8uaWQgPyAnYm9yZGVyLWNvbG9yOnZhcigtLWFjY2VudC1saW5nKTtiYWNrZ3JvdW5kOnJnYmEoNTIsMjExLDE1MywwLjIyKScgOiAnJ31cIj5cbiAgICAgICAgICAgICAgICAgICAgICR7c3RhdGUucGlja3NbYWN0aXZlSXRlbS5pZF0gPT09IG8uaWQgPyAnXHUyNUNGJyA6ICdcdTI1Q0InfSAke28udGV4dH1cbiAgICAgICAgICAgICAgICAgICA8L2J1dHRvbj5gLFxuICAgICAgICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgOiAnJ1xuICAgICAgfVxuXG4gICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1ib3hcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtbGFiZWxcIj5TdGVwIDIgXHUwMEI3IENob29zZSBJbmNsdXNpdmUgTXVsdGlsaW5ndWFsIE91dHJlYWNoIENoYW5uZWxzPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaGlwLWdyaWRcIj5cbiAgICAgICAgICAke3Rhc2sub3V0cmVhY2hDaGFubmVsc1xuICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgKGNoKSA9PiBgXG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInNlbGVjdC1jaGlwICR7c3RhdGUuY2hhbm5lbHMuaGFzKGNoLmlkKSA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLWNoaWQ9XCIke2NoLmlkfVwiICR7ZG9uZSA/ICdkaXNhYmxlZCcgOiAnJ30gc3R5bGU9XCIke3N0YXRlLmNoYW5uZWxzLmhhcyhjaC5pZCkgPyAnYm9yZGVyLWNvbG9yOnZhcigtLWFjY2VudC1saW5nKTtiYWNrZ3JvdW5kOnJnYmEoNTIsMjExLDE1MywwLjIyKScgOiAnJ31cIj5cbiAgICAgICAgICAgICAgJHtzdGF0ZS5jaGFubmVscy5oYXMoY2guaWQpID8gJ1x1MjYxMScgOiAnXHUyNjEwJ30gJHtjaC5sYWJlbH1cbiAgICAgICAgICAgIDwvYnV0dG9uPmAsXG4gICAgICAgICAgICApXG4gICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgICR7XG4gICAgICAgIGRvbmUgfHwgc3RhdGUuZmVlZGJhY2tcbiAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stYm94ICR7c3RhdGUub2sgPT09IGZhbHNlICYmICFkb25lID8gJ3dhcm4nIDogJyd9XCI+XG4gICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stdGl0bGVcIj4ke2RvbmUgPyAnT3V0cmVhY2ggUHVibGlzaGVkIFx1MDBCNyBQb2xpY3kgQnJpZWYgVW5sb2NrZWQhJyA6ICdDbGFyaXR5IENoZWNrJ308L2Rpdj5cbiAgICAgICAgICAgICAgIDxwIGNsYXNzPVwiZmVlZGJhY2stdGV4dFwiPiR7ZG9uZSA/IHRhc2suc3VjY2Vzc05vdGUgOiBzdGF0ZS5mZWVkYmFja308L3A+XG4gICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgIDogJydcbiAgICAgIH1cbiAgICBgO1xuXG4gICAgYm9keUVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1qaWRdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChkb25lKSByZXR1cm47XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHN0YXRlLmFjdGl2ZUphcmdvbiA9IGJ0bi5kYXRhc2V0LmppZCE7XG4gICAgICAgIHRoaXMucmVuZGVyTGluZyh0YXNrLCBib2R5RWwsIGZvb3RlckVsKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgYm9keUVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1vaWRdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmIChkb25lIHx8ICFhY3RpdmVJdGVtKSByZXR1cm47XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHN0YXRlLnBpY2tzW2FjdGl2ZUl0ZW0uaWRdID0gYnRuLmRhdGFzZXQub2lkITtcbiAgICAgICAgLy8gQXV0by1hZHZhbmNlIHRvIG5leHQgdW50cmFuc2xhdGVkIGphcmdvbiB0ZXJtXG4gICAgICAgIGNvbnN0IG5leHRVbnBpY2tlZCA9IHRhc2suamFyZ29uSXRlbXMuZmluZCgoaikgPT4gIXN0YXRlLnBpY2tzW2ouaWRdKTtcbiAgICAgICAgaWYgKG5leHRVbnBpY2tlZCkgc3RhdGUuYWN0aXZlSmFyZ29uID0gbmV4dFVucGlja2VkLmlkO1xuICAgICAgICB0aGlzLnJlbmRlckxpbmcodGFzaywgYm9keUVsLCBmb290ZXJFbCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGJvZHlFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtY2hpZF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGRvbmUpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgY29uc3QgY2hpZCA9IGJ0bi5kYXRhc2V0LmNoaWQhO1xuICAgICAgICBpZiAoc3RhdGUuY2hhbm5lbHMuaGFzKGNoaWQpKSBzdGF0ZS5jaGFubmVscy5kZWxldGUoY2hpZCk7XG4gICAgICAgIGVsc2Ugc3RhdGUuY2hhbm5lbHMuYWRkKGNoaWQpO1xuICAgICAgICB0aGlzLnJlbmRlckxpbmcodGFzaywgYm9keUVsLCBmb290ZXJFbCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGZvb3RlckVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxzcGFuIHN0eWxlPVwiZm9udC1zaXplOjEzcHg7Y29sb3I6dmFyKC0tdGV4dC1tdXRlZClcIj5UcmFuc2xhdGUgYWxsIGphcmdvbiBpbnRvIGFjY3VyYXRlIHBsYWluIEVuZ2xpc2ggYW5kIHBpY2sgaW5jbHVzaXZlIGNoYW5uZWxzLjwvc3Bhbj5cbiAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7Z2FwOjhweDtcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cImRlc2stY2xvc2UtYnRuXCIgY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCI+QmFjayB0byBTdHVkaW88L2J1dHRvbj5cbiAgICAgICAgJHtkb25lID8gJycgOiBgPGJ1dHRvbiBpZD1cImxpbmctc3VibWl0LWJ0blwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5QdWJsaXNoIFZvdGVyIEd1aWRlPC9idXR0b24+YH1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBmb290ZXJFbC5xdWVyeVNlbGVjdG9yKCcjZGVzay1jbG9zZS1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbG9zZSgpO1xuICAgIH0pO1xuXG4gICAgZm9vdGVyRWwucXVlcnlTZWxlY3RvcignI2xpbmctc3VibWl0LWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IGFsbFRyYW5zbGF0ZWQgPSB0YXNrLmphcmdvbkl0ZW1zLmV2ZXJ5KChqKSA9PiBCb29sZWFuKHN0YXRlLnBpY2tzW2ouaWRdKSk7XG4gICAgICBpZiAoIWFsbFRyYW5zbGF0ZWQpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QWxlcnQoKTtcbiAgICAgICAgc3RhdGUub2sgPSBmYWxzZTtcbiAgICAgICAgc3RhdGUuZmVlZGJhY2sgPSAnQ2xpY2sgZXZlcnkgaGlnaGxpZ2h0ZWQgamFyZ29uIHRlcm0gaW4gU3RlcCAxIGFuZCBwaWNrIGEgcGxhaW4tRW5nbGlzaCB0cmFuc2xhdGlvbiEnO1xuICAgICAgICB0aGlzLnJlbmRlckxpbmcodGFzaywgYm9keUVsLCBmb290ZXJFbCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgY29uc3QgYWxsQ2xlYXIgPSB0YXNrLmphcmdvbkl0ZW1zLmV2ZXJ5KChqKSA9PiB7XG4gICAgICAgIGNvbnN0IHBpY2tlZCA9IGoub3B0aW9ucy5maW5kKChvKSA9PiBvLmlkID09PSBzdGF0ZS5waWNrc1tqLmlkXSk7XG4gICAgICAgIHJldHVybiBCb29sZWFuKHBpY2tlZD8uaXNDbGVhcik7XG4gICAgICB9KTtcblxuICAgICAgY29uc3QgcmVjQ2hhbm5lbHMgPSB0YXNrLm91dHJlYWNoQ2hhbm5lbHMuZmlsdGVyKChjKSA9PiBjLnJlY29tbWVuZGVkKTtcbiAgICAgIGNvbnN0IHBpY2tlZFJlYyA9IHJlY0NoYW5uZWxzLmZpbHRlcigoYykgPT4gc3RhdGUuY2hhbm5lbHMuaGFzKGMuaWQpKS5sZW5ndGg7XG4gICAgICBjb25zdCBwaWNrZWRCYWQgPSB0YXNrLm91dHJlYWNoQ2hhbm5lbHMuc29tZSgoYykgPT4gIWMucmVjb21tZW5kZWQgJiYgc3RhdGUuY2hhbm5lbHMuaGFzKGMuaWQpKTtcblxuICAgICAgaWYgKGFsbENsZWFyICYmIHBpY2tlZFJlYyA+PSAxICYmICFwaWNrZWRCYWQpIHtcbiAgICAgICAgc3RhdGUub2sgPSB0cnVlO1xuICAgICAgICBzdGF0ZS5mZWVkYmFjayA9IHRhc2suc3VjY2Vzc05vdGU7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29tcGxldGUoJ2xpbmcnLCB0YXNrLmlkLCA0LCAtMywgdGFzay5icmllZik7XG4gICAgICAgIHRoaXMucmVuZGVyTGluZyh0YXNrLCBib2R5RWwsIGZvb3RlckVsKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUFsZXJ0KCk7XG4gICAgICAgIHN0YXRlLm9rID0gZmFsc2U7XG4gICAgICAgIHN0YXRlLmZlZWRiYWNrID0gIWFsbENsZWFyXG4gICAgICAgICAgPyAnT25lIG9mIHlvdXIgdHJhbnNsYXRpb25zIGlzIHN0aWxsIGNvbmZ1c2luZyBqYXJnb24gb3IgaW5hY2N1cmF0ZSEgQ2xpY2sgZWFjaCBjaGlwIHRvIGNob29zZSB0aGUgY2xlYXJlc3QsIG1vc3QgaG9uZXN0IGV2ZXJ5ZGF5IHBocmFzaW5nLidcbiAgICAgICAgICA6ICdTZWxlY3QgaW5jbHVzaXZlIG11bHRpbGluZ3VhbCBvciBhY2Nlc3NpYmxlIG91dHJlYWNoIGNoYW5uZWxzIChhbmQgYXZvaWQgbGVnYWwtb25seSBmb3JtYXRzKSBzbyBldmVyeSBuZWlnaGJvcmhvb2QgY2FuIHJlYWQgdGhlIGd1aWRlISc7XG4gICAgICAgIHRoaXMucmVuZGVyTGluZyh0YXNrLCBib2R5RWwsIGZvb3RlckVsKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ29uY2VwdEd1aWRlLCBEZXNrSWQsIEdhbWVTdGF0ZVNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgQ09OQ0VQVF9HVUlERVMsIERFU0tfTUVUQSwgUk9VTkRTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4uL2RhdGEvY29udGVudCc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTdG9yZSB9IGZyb20gJy4uL3N0YXRlL2dhbWVTdGF0ZSc7XG5pbXBvcnQgdHlwZSB7IFN0dWRpb0F1ZGlvIH0gZnJvbSAnLi4vYXVkaW8vc3R1ZGlvQXVkaW8nO1xuaW1wb3J0IHsgRGVza1BhbmVscyB9IGZyb20gJy4vRGVza1BhbmVscyc7XG5cbmV4cG9ydCBjbGFzcyBTdHVkaW9VSSB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGFuZWxzOiBEZXNrUGFuZWxzO1xuICBwcml2YXRlIHBlbmRpbmdDb25jZXB0OiBDb25jZXB0R3VpZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwZW5kaW5nRGVza0FmdGVyQ29uY2VwdDogRGVza0lkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYnJpZWZzT3BlbiA9IGZhbHNlO1xuXG4gIC8vIENhY2hlZCBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIHRpdGxlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUb3BFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJvdHRvbUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbnNvbGVCYWNrZHJvcEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uc29sZUtpY2tlckVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uc29sZVRpdGxlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25zb2xlQm9keUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uc29sZUZvb3RlckVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uc29sZUhlbHBCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0T3ZlcmxheUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnJpZWZzT3ZlcmxheUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcm91bmRPdmVybGF5RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBvdXRjb21lT3ZlcmxheUVsITogSFRNTEVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgcm9vdDogSFRNTEVsZW1lbnQsXG4gICAgcHJpdmF0ZSBzdG9yZTogR2FtZVN0b3JlLFxuICAgIHByaXZhdGUgYXVkaW86IFN0dWRpb0F1ZGlvLFxuICApIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMucGFuZWxzID0gbmV3IERlc2tQYW5lbHMoc3RvcmUsIGF1ZGlvLCB7XG4gICAgICBvbkNvbXBsZXRlOiAoZGVzaywgdGFza0lkLCB0cnVzdERlbHRhLCBwb2xhckRlbHRhLCBicmllZikgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTdWNjZXNzKCk7XG4gICAgICAgIGNvbnN0IGNvbXBsZXRlZCA9IHRoaXMuc3RvcmUuY29tcGxldGVUYXNrKGRlc2ssIHRhc2tJZCwgdHJ1c3REZWx0YSwgcG9sYXJEZWx0YSwgYnJpZWYpO1xuICAgICAgICBpZiAoY29tcGxldGVkKSB7XG4gICAgICAgICAgc2V0VGltZW91dCgoKSA9PiB0aGlzLmF1ZGlvLnBsYXlVbmxvY2soKSwgMjIwKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIG9uQ2xvc2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zdG9yZS5vcGVuRGVzayhudWxsKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmJ1aWxkU2hlbGwoKTtcbiAgICB0aGlzLnN0b3JlLm9uKCdjaGFuZ2UnLCAoc25hcCkgPT4gdGhpcy5yZW5kZXIoc25hcCkpO1xuICAgIHRoaXMuc3RvcmUub24oJ3JvdW5kQWR2YW5jZWQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlSb3VuZFVwKCk7XG4gICAgICB0aGlzLnN0b3JlLm9wZW5EZXNrKG51bGwpO1xuICAgIH0pO1xuICAgIHRoaXMuc3RvcmUub24oJ2dhbWVPdmVyJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Um91bmRVcCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZW5kZXIodGhpcy5zdG9yZS5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyByZXF1ZXN0T3BlbkRlc2soZGVzazogRGVza0lkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RvcmUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlEZXNrT3BlbigpO1xuXG4gICAgLy8gQXV0by1zaG93IHBsYWluLWxhbmd1YWdlIGNvbmNlcHQgZ3VpZGUgdGhlIGZpcnN0IHRpbWUgYSBkZXNrIGlzIG9wZW5lZFxuICAgIGNvbnN0IGd1aWRlID0gQ09OQ0VQVF9HVUlERVNbZGVza107XG4gICAgaWYgKGd1aWRlICYmICF0aGlzLnN0b3JlLnNlZW5Db25jZXB0cy5oYXMoZ3VpZGUuaWQpKSB7XG4gICAgICB0aGlzLnN0b3JlLm1hcmtDb25jZXB0U2VlbihndWlkZS5pZCk7XG4gICAgICB0aGlzLnBlbmRpbmdDb25jZXB0ID0gZ3VpZGU7XG4gICAgICB0aGlzLnBlbmRpbmdEZXNrQWZ0ZXJDb25jZXB0ID0gZGVzaztcbiAgICAgIGlmICh0aGlzLnN0b3JlLnR1dG9yaWFsU3RlcCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSAmJiBkZXNrID09PSAncHN5Y2gnKSB7XG4gICAgICAgIHRoaXMuc3RvcmUuc2tpcFR1dG9yaWFsKCk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlckNvbmNlcHRNb2RhbCgpO1xuICAgICAgdGhpcy5yZW5kZXIodGhpcy5zdG9yZS5nZXRTbmFwc2hvdCgpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnN0b3JlLm9wZW5EZXNrKGRlc2spO1xuICAgIHRoaXMucmVuZGVyQ29uc29sZShkZXNrKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTaGVsbCgpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPCEtLSBUb3AgSFVEIC0tPlxuICAgICAgPGhlYWRlciBjbGFzcz1cImh1ZC10b3AgaW50ZXJhY3RpdmUgaGlkZGVuXCIgaWQ9XCJodWQtdG9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtYnJhbmRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1yb3VuZC1iYWRnZVwiIGlkPVwiaHVkLXJvdW5kLWJhZGdlXCI+Um91bmQgMSBvZiA0PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXJvdW5kLXRpdGxlXCIgaWQ9XCJodWQtcm91bmQtdGl0bGVcIj5SdW1vcnMgb24gdGhlIEJ1cyBMaW5lPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLW1ldGVyc1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci1ib3hcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci1sYWJlbFwiPjxzcGFuPlB1YmxpYyBUcnVzdDwvc3Bhbj48c3Ryb25nIGlkPVwidmFsLXRydXN0XCI+NDUlPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItdHJhY2tcIj48ZGl2IGNsYXNzPVwibWV0ZXItZmlsbCB0cnVzdFwiIGlkPVwiYmFyLXRydXN0XCIgc3R5bGU9XCJ3aWR0aDo0NSVcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItYm94XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItbGFiZWxcIj48c3Bhbj5Qb2xhcml6YXRpb248L3NwYW4+PHN0cm9uZyBpZD1cInZhbC1wb2xhclwiPjU1JTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLXRyYWNrXCI+PGRpdiBjbGFzcz1cIm1ldGVyLWZpbGwgcG9sYXJcIiBpZD1cImJhci1wb2xhclwiIHN0eWxlPVwid2lkdGg6NTUlXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLWJveFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLWxhYmVsXCI+PHNwYW4+Vm90ZXIgUmVhZGluZXNzPC9zcGFuPjxzdHJvbmcgaWQ9XCJ2YWwtcmVhZHlcIj4xMCU8L3N0cm9uZz48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci10cmFja1wiPjxkaXYgY2xhc3M9XCJtZXRlci1maWxsIHJlYWR5XCIgaWQ9XCJiYXItcmVhZHlcIiBzdHlsZT1cIndpZHRoOjEwJVwiPjwvZGl2PjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWFjdGlvbnNcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWJ0blwiIGlkPVwiYnRuLWJyaWVmc1wiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICAgIEJyaWVmcyA8c3BhbiBjbGFzcz1cImJyaWVmLXBpbGxcIiBpZD1cInZhbC1icmllZnNcIj4wLzE2PC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJodWQtYnRuXCIgaWQ9XCJidG4tbXV0ZVwiIHR5cGU9XCJidXR0b25cIiBhcmlhLWxhYmVsPVwiVG9nZ2xlIGF1ZGlvXCI+XHVEODNEXHVERDBBPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9oZWFkZXI+XG5cbiAgICAgIDwhLS0gQm90dG9tIFF1aWNrLVN3aXRjaCBEZXNrIERvY2sgLS0+XG4gICAgICA8Zm9vdGVyIGNsYXNzPVwiaHVkLWJvdHRvbSBpbnRlcmFjdGl2ZSBoaWRkZW5cIiBpZD1cImh1ZC1ib3R0b21cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRlc2stZG9ja1wiIGlkPVwiZGVzay1kb2NrXCI+XG4gICAgICAgICAgJHsoWydtZWRpYScsICdwc3ljaCcsICdldGhpY3MnLCAnbGluZyddIGFzIERlc2tJZFtdKVxuICAgICAgICAgICAgLm1hcCgoaWQpID0+IHtcbiAgICAgICAgICAgICAgY29uc3QgbSA9IERFU0tfTUVUQVtpZF07XG4gICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJkb2NrLWJ0blwiIGRhdGEtZGVzaz1cIiR7aWR9XCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZG9jay1kb3RcIiBzdHlsZT1cImJhY2tncm91bmQ6JHttLmNvbG9ySGV4fVwiPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3Bhbj4ke20uc2hvcnROYW1lfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRvY2stc3RhdHVzIHBlbmRpbmdcIiBpZD1cImRvY2stc3RhdHVzLSR7aWR9XCI+TkVXPC9zcGFuPlxuICAgICAgICAgICAgICA8L2J1dHRvbj5gO1xuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Zvb3Rlcj5cblxuICAgICAgPCEtLSBUaXRsZSBPdmVybGF5IC0tPlxuICAgICAgPHNlY3Rpb24gY2xhc3M9XCJ0aXRsZS1vdmVybGF5XCIgaWQ9XCJ0aXRsZS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWJhZGdlXCI+TWV0cm92YWxlIENpdmljIFNpbXVsYXRpb24gXHUwMEI3IE1lYXN1cmUgVC03PC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPkNpdmljIFRydXRoIExhYjwvaDE+XG4gICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJ0aXRsZVwiPlxuICAgICAgICAgICAgU3RlcCBpbnRvIHRoZSBDaXZpYyBIdW1hbml0aWVzIERpcmVjdG9yXHUyMDE5cyBzdHVkaW8uIEd1aWRlIGEgZGl2ZXJzZSBjaXR5IHRocm91Z2ggYSBjb250cm92ZXJzaWFsIFRyYW5zaXQgJmFtcDsgQUkgYmFsbG90IG1lYXN1cmUgYnkgaGFybW9uaXppbmcgcHN5Y2hvbG9neSwgbWVkaWEgbGl0ZXJhY3ksIGV0aGljcywgYW5kIGNsZWFyIGxhbmd1YWdlLlxuICAgICAgICAgIDwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGlsbGFyc1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci1waWxsXCIgc3R5bGU9XCJib3JkZXItY29sb3I6cmdiYSgyNDUsMTU4LDExLDAuNDUpXCI+UHN5Y2hvbG9neTxzcGFuPlRvbmUgUmVmcmFtaW5nPC9zcGFuPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci1waWxsXCIgc3R5bGU9XCJib3JkZXItY29sb3I6cmdiYSgzNCwyMTEsMjM4LDAuNDUpXCI+TWVkaWEgQXVkaXQ8c3Bhbj5TcG90IE1pc2luZm88L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLXBpbGxcIiBzdHlsZT1cImJvcmRlci1jb2xvcjpyZ2JhKDE5MiwxMzIsMjUyLDAuNDUpXCI+RXRoaWNzPHNwYW4+VmVpbCBvZiBJZ25vcmFuY2U8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLXBpbGxcIiBzdHlsZT1cImJvcmRlci1jb2xvcjpyZ2JhKDUyLDIxMSwxNTMsMC40NSlcIj5MaW5ndWlzdGljczxzcGFuPlBsYWluIExhbmd1YWdlPC9zcGFuPjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLXN0YXJ0LWdhbWVcIiB0eXBlPVwiYnV0dG9uXCI+RW50ZXIgQ2l2aWMgU3R1ZGlvPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9zZWN0aW9uPlxuXG4gICAgICA8IS0tIEludGVyYWN0aXZlIFR1dG9yaWFsIENhcmQgLS0+XG4gICAgICA8YXNpZGUgY2xhc3M9XCJ0dXRvcmlhbC1jYXJkIGhpZGRlblwiIGlkPVwidHV0b3JpYWwtY2FyZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtaGVhZGVyXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0dXRvcmlhbC1zdGVwLXRhZ1wiIGlkPVwidHV0LXN0ZXAtdGFnXCI+R1VJREVEIFRPVVIgXHUwMEI3IDEgLyA0PC9zcGFuPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgaWQ9XCJ0dXQtc2tpcC1idG5cIiB0eXBlPVwiYnV0dG9uXCIgc3R5bGU9XCJtaW4taGVpZ2h0OjMycHg7cGFkZGluZzo0cHggMTBweDtmb250LXNpemU6MTJweDtcIj5Ta2lwIFRvdXI8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxoMiBjbGFzcz1cInR1dG9yaWFsLXRpdGxlXCIgaWQ9XCJ0dXQtdGl0bGVcIj48L2gyPlxuICAgICAgICA8cCBjbGFzcz1cInR1dG9yaWFsLWJvZHlcIiBpZD1cInR1dC1ib2R5XCI+PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtYWN0aW9uc1wiPlxuICAgICAgICAgIDxzcGFuIGlkPVwidHV0LWhpbnRcIiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOnZhcigtLWdvbGQpXCI+PC9zcGFuPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwidHV0LW5leHQtYnRuXCIgdHlwZT1cImJ1dHRvblwiIHN0eWxlPVwicGFkZGluZzo5cHggMjBweDtmb250LXNpemU6MTVweDtcIj5OZXh0IFx1MjE5MjwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvYXNpZGU+XG5cbiAgICAgIDwhLS0gRGVzayBDb25zb2xlIE1vZGFsIC0tPlxuICAgICAgPGRpdiBjbGFzcz1cImNvbnNvbGUtYmFja2Ryb3AgaGlkZGVuXCIgaWQ9XCJjb25zb2xlLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb25zb2xlLXBhbmVsXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbW9kYWw9XCJ0cnVlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnNvbGUtaGVhZGVyXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uc29sZS10aXRsZS1ncm91cFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbnNvbGUta2lja2VyXCIgaWQ9XCJjb25zb2xlLWtpY2tlclwiPlBTWUNIT0xPR1kgREVTSzwvc3Bhbj5cbiAgICAgICAgICAgICAgPGgyIGNsYXNzPVwiY29uc29sZS10aXRsZVwiIGlkPVwiY29uc29sZS10aXRsZVwiPlRhc2sgVGl0bGU8L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2dhcDo4cHg7YWxpZ24taXRlbXM6Y2VudGVyO1wiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWJ0blwiIGlkPVwiY29uc29sZS1oZWxwLWJ0blwiIHR5cGU9XCJidXR0b25cIj4/IENvbmNlcHQgR3VpZGU8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBpZD1cImNvbnNvbGUteC1idG5cIiB0eXBlPVwiYnV0dG9uXCIgYXJpYS1sYWJlbD1cIkNsb3NlIGRlc2tcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25zb2xlLWJvZHlcIiBpZD1cImNvbnNvbGUtYm9keVwiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25zb2xlLWZvb3RlclwiIGlkPVwiY29uc29sZS1mb290ZXJcIj48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBBdXRvbWF0aWMgQ29uY2VwdCBHdWlkZSBQb3AtVXAgLS0+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtb3ZlcmxheSBoaWRkZW5cIiBpZD1cImNvbmNlcHQtb3ZlcmxheVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiIGlkPVwiY29uY2VwdC1jYXJkXCI+PC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBQb2xpY3kgQnJpZWZzIERyYXdlciBNb2RhbCAtLT5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1vdmVybGF5IGhpZGRlblwiIGlkPVwiYnJpZWZzLW92ZXJsYXlcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiBpZD1cImJyaWVmcy1jYXJkXCI+PC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBSb3VuZCBTeW50aGVzaXMgQmFubmVyIE1vZGFsIC0tPlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLW92ZXJsYXkgaGlkZGVuXCIgaWQ9XCJyb3VuZC1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCIgaWQ9XCJyb3VuZC1jYXJkXCI+PC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBGaW5hbCBCYWxsb3QgT3V0Y29tZSBNb2RhbCAtLT5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1vdmVybGF5IGhpZGRlblwiIGlkPVwib3V0Y29tZS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCIgaWQ9XCJvdXRjb21lLWNhcmRcIj48L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnRpdGxlRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5odWRUb3BFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjaHVkLXRvcCcpITtcbiAgICB0aGlzLmh1ZEJvdHRvbUVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNodWQtYm90dG9tJykhO1xuICAgIHRoaXMudHV0b3JpYWxFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdHV0b3JpYWwtY2FyZCcpITtcbiAgICB0aGlzLmNvbnNvbGVCYWNrZHJvcEVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNjb25zb2xlLWJhY2tkcm9wJykhO1xuICAgIHRoaXMuY29uc29sZUtpY2tlckVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNjb25zb2xlLWtpY2tlcicpITtcbiAgICB0aGlzLmNvbnNvbGVUaXRsZUVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNjb25zb2xlLXRpdGxlJykhO1xuICAgIHRoaXMuY29uc29sZUJvZHlFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjY29uc29sZS1ib2R5JykhO1xuICAgIHRoaXMuY29uc29sZUZvb3RlckVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNjb25zb2xlLWZvb3RlcicpITtcbiAgICB0aGlzLmNvbnNvbGVIZWxwQnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNjb25zb2xlLWhlbHAtYnRuJykhO1xuICAgIHRoaXMuY29uY2VwdE92ZXJsYXlFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjY29uY2VwdC1vdmVybGF5JykhO1xuICAgIHRoaXMuYnJpZWZzT3ZlcmxheUVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNicmllZnMtb3ZlcmxheScpITtcbiAgICB0aGlzLnJvdW5kT3ZlcmxheUVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNyb3VuZC1vdmVybGF5JykhO1xuICAgIHRoaXMub3V0Y29tZU92ZXJsYXlFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjb3V0Y29tZS1vdmVybGF5JykhO1xuXG4gICAgLy8gV2lyZSBwcmltYXJ5IGJ1dHRvbnNcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zdGFydC1nYW1lJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5wYW5lbHMucmVzZXQoKTtcbiAgICAgIHRoaXMuc3RvcmUuc3RhcnRHYW1lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1tdXRlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIGNvbnN0IGJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW11dGUnKSE7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTb3VuZDogT2ZmJyA6ICdTb3VuZDogT24nO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tYnJpZWZzJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuYnJpZWZzT3BlbiA9ICF0aGlzLmJyaWVmc09wZW47XG4gICAgICB0aGlzLnJlbmRlckJyaWVmc01vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5kb2NrLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBkZXNrID0gYnRuLmRhdGFzZXQuZGVzayBhcyBEZXNrSWQ7XG4gICAgICAgIHRoaXMucmVxdWVzdE9wZW5EZXNrKGRlc2spO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3R1dC1uZXh0LWJ0bicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICBpZiAodGhpcy5zdG9yZS50dXRvcmlhbFN0ZXAgPT09IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy5yZXF1ZXN0T3BlbkRlc2soJ3BzeWNoJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0b3JlLmFkdmFuY2VUdXRvcmlhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyN0dXQtc2tpcC1idG4nKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zdG9yZS5za2lwVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjY29uc29sZS14LWJ0bicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnN0b3JlLm9wZW5EZXNrKG51bGwpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jb25zb2xlSGVscEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5zdG9yZS5hY3RpdmVEZXNrKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5wZW5kaW5nQ29uY2VwdCA9IENPTkNFUFRfR1VJREVTW3RoaXMuc3RvcmUuYWN0aXZlRGVza107XG4gICAgICB0aGlzLnBlbmRpbmdEZXNrQWZ0ZXJDb25jZXB0ID0gbnVsbDtcbiAgICAgIHRoaXMucmVuZGVyQ29uY2VwdE1vZGFsKCk7XG4gICAgICB0aGlzLnJlbmRlcih0aGlzLnN0b3JlLmdldFNuYXBzaG90KCkpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXIoc25hcDogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBpc1BsYXlpbmcgPSBzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIGNvbnN0IGlzVGl0bGUgPSBzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICBjb25zdCBpc092ZXIgPSBzbmFwLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJztcblxuICAgIGNvbnN0IGFueUZ1bGxNb2RhbCA9XG4gICAgICBpc1RpdGxlIHx8XG4gICAgICBpc092ZXIgfHxcbiAgICAgIEJvb2xlYW4odGhpcy5wZW5kaW5nQ29uY2VwdCkgfHxcbiAgICAgIHRoaXMuYnJpZWZzT3BlbiB8fFxuICAgICAgdGhpcy5zdG9yZS5wZW5kaW5nUm91bmRCYW5uZXIgIT09IG51bGw7XG5cbiAgICB0aGlzLnRpdGxlRWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzVGl0bGUpO1xuICAgIHRoaXMuaHVkVG9wRWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgYW55RnVsbE1vZGFsKTtcbiAgICB0aGlzLmh1ZEJvdHRvbUVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1BsYXlpbmcgfHwgYW55RnVsbE1vZGFsIHx8IEJvb2xlYW4oc25hcC5hY3RpdmVEZXNrKSk7XG5cbiAgICAvLyBVcGRhdGUgSFVEIG1ldGVycyAmIHJvdW5kIHRleHRcbiAgICBjb25zdCByb3VuZCA9IHRoaXMuc3RvcmUuZ2V0Q3VycmVudFJvdW5kKCk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNodWQtcm91bmQtYmFkZ2UnKSEudGV4dENvbnRlbnQgPSByb3VuZC5iYWRnZTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1yb3VuZC10aXRsZScpIS50ZXh0Q29udGVudCA9IHJvdW5kLnRpdGxlO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdmFsLXRydXN0JykhLnRleHRDb250ZW50ID0gYCR7c25hcC5wdWJsaWNUcnVzdH0lYDtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3ZhbC1wb2xhcicpIS50ZXh0Q29udGVudCA9IGAke3NuYXAucG9sYXJpemF0aW9ufSVgO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdmFsLXJlYWR5JykhLnRleHRDb250ZW50ID0gYCR7c25hcC52b3RlclJlYWRpbmVzc30lYDtcbiAgICAodGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNiYXItdHJ1c3QnKSBhcyBIVE1MRWxlbWVudCkuc3R5bGUud2lkdGggPSBgJHtzbmFwLnB1YmxpY1RydXN0fSVgO1xuICAgICh0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2Jhci1wb2xhcicpIGFzIEhUTUxFbGVtZW50KS5zdHlsZS53aWR0aCA9IGAke3NuYXAucG9sYXJpemF0aW9ufSVgO1xuICAgICh0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2Jhci1yZWFkeScpIGFzIEhUTUxFbGVtZW50KS5zdHlsZS53aWR0aCA9IGAke3NuYXAudm90ZXJSZWFkaW5lc3N9JWA7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyN2YWwtYnJpZWZzJykhLnRleHRDb250ZW50ID0gYCR7c25hcC51bmxvY2tlZEJyaWVmSWRzLmxlbmd0aH0vJHtST1VORFMubGVuZ3RoICogNH1gO1xuXG4gICAgLy8gVXBkYXRlIGJvdHRvbSBkZXNrIGRvY2tcbiAgICBmb3IgKGNvbnN0IGlkIG9mIFsnbWVkaWEnLCAncHN5Y2gnLCAnZXRoaWNzJywgJ2xpbmcnXSBhcyBEZXNrSWRbXSkge1xuICAgICAgY29uc3QgYnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoYC5kb2NrLWJ0bltkYXRhLWRlc2s9XCIke2lkfVwiXWApITtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLmFjdGl2ZURlc2sgPT09IGlkKTtcbiAgICAgIGNvbnN0IGJhZGdlID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoYCNkb2NrLXN0YXR1cy0ke2lkfWApITtcbiAgICAgIGNvbnN0IGRvbmUgPSB0aGlzLnN0b3JlLmlzVGFza0NvbXBsZXRlZCh0aGlzLnN0b3JlLmdldFRhc2tJZEZvckRlc2soaWQpKTtcbiAgICAgIGJhZGdlLnRleHRDb250ZW50ID0gZG9uZSA/ICdET05FIFx1MjcxMycgOiAnTkVXJztcbiAgICAgIGJhZGdlLmNsYXNzTmFtZSA9IGBkb2NrLXN0YXR1cyAke2RvbmUgPyAnZG9uZScgOiAncGVuZGluZyd9YDtcbiAgICB9XG5cbiAgICAvLyBUdXRvcmlhbCBjYXJkIHZpc2liaWxpdHlcbiAgICBjb25zdCBzaG93VHV0ID1cbiAgICAgIGlzUGxheWluZyAmJlxuICAgICAgc25hcC50dXRvcmlhbFN0ZXAgPj0gMCAmJlxuICAgICAgc25hcC50dXRvcmlhbFN0ZXAgPCBUVVRPUklBTF9TVEVQUy5sZW5ndGggJiZcbiAgICAgICFzbmFwLmFjdGl2ZURlc2sgJiZcbiAgICAgICF0aGlzLnBlbmRpbmdDb25jZXB0ICYmXG4gICAgICB0aGlzLnN0b3JlLnBlbmRpbmdSb3VuZEJhbm5lciA9PT0gbnVsbDtcblxuICAgIHRoaXMudHV0b3JpYWxFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvd1R1dCk7XG4gICAgaWYgKHNob3dUdXQpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1tzbmFwLnR1dG9yaWFsU3RlcF07XG4gICAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3R1dC1zdGVwLXRhZycpIS50ZXh0Q29udGVudCA9IGBHVUlERUQgVE9VUiBcdTAwQjcgJHtzbmFwLnR1dG9yaWFsU3RlcCArIDF9IC8gJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdHV0LXRpdGxlJykhLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdHV0LWJvZHknKSEudGV4dENvbnRlbnQgPSBzdGVwLmJvZHk7XG4gICAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3R1dC1oaW50JykhLnRleHRDb250ZW50ID0gc3RlcC5hY3Rpb25SZXF1aXJlZFxuICAgICAgICA/ICdUYXAgdGhlIGdsb3dpbmcgYW1iZXIgUHN5Y2hvbG9neSBEZXNrIG9yIGNsaWNrIFN0YXJ0IEZpcnN0IFRhc2sgXHUyMTkyJ1xuICAgICAgICA6ICcnO1xuICAgICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyN0dXQtbmV4dC1idG4nKSEudGV4dENvbnRlbnQgPSBzdGVwLmFjdGlvblJlcXVpcmVkXG4gICAgICAgID8gJ09wZW4gUHN5Y2hvbG9neSBEZXNrIFx1MjE5MidcbiAgICAgICAgOiAnTmV4dCBcdTIxOTInO1xuICAgIH1cblxuICAgIC8vIERlc2sgY29uc29sZSB2aXNpYmlsaXR5XG4gICAgaWYgKGlzUGxheWluZyAmJiBzbmFwLmFjdGl2ZURlc2sgJiYgIXRoaXMucGVuZGluZ0NvbmNlcHQpIHtcbiAgICAgIHRoaXMucmVuZGVyQ29uc29sZShzbmFwLmFjdGl2ZURlc2spO1xuICAgICAgdGhpcy5jb25zb2xlQmFja2Ryb3BFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb25zb2xlQmFja2Ryb3BFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBSb3VuZCBhZHZhbmNlIGJhbm5lclxuICAgIGlmIChpc1BsYXlpbmcgJiYgdGhpcy5zdG9yZS5wZW5kaW5nUm91bmRCYW5uZXIgIT09IG51bGwpIHtcbiAgICAgIHRoaXMucmVuZGVyUm91bmRCYW5uZXIodGhpcy5zdG9yZS5wZW5kaW5nUm91bmRCYW5uZXIpO1xuICAgICAgdGhpcy5yb3VuZE92ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yb3VuZE92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBCYWxsb3QgT3V0Y29tZSBzY3JlZW5cbiAgICBpZiAoaXNPdmVyKSB7XG4gICAgICB0aGlzLnJlbmRlck91dGNvbWVNb2RhbChzbmFwKTtcbiAgICAgIHRoaXMub3V0Y29tZU92ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5vdXRjb21lT3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ29uc29sZShkZXNrOiBEZXNrSWQpOiB2b2lkIHtcbiAgICBjb25zdCBtZXRhID0gREVTS19NRVRBW2Rlc2tdO1xuICAgIGNvbnN0IHJvdW5kID0gdGhpcy5zdG9yZS5nZXRDdXJyZW50Um91bmQoKTtcbiAgICBjb25zdCB0YXNrVGl0bGUgPSByb3VuZFtkZXNrXS50aXRsZTtcblxuICAgIHRoaXMuY29uc29sZUtpY2tlckVsLnRleHRDb250ZW50ID0gYCR7bWV0YS5uYW1lfSBcdTAwQjcgJHttZXRhLmRpc2NpcGxpbmV9YDtcbiAgICB0aGlzLmNvbnNvbGVLaWNrZXJFbC5zdHlsZS5jb2xvciA9IG1ldGEuY29sb3JIZXg7XG4gICAgdGhpcy5jb25zb2xlVGl0bGVFbC50ZXh0Q29udGVudCA9IHRhc2tUaXRsZTtcbiAgICB0aGlzLnBhbmVscy5yZW5kZXJEZXNrKGRlc2ssIHRoaXMuY29uc29sZUJvZHlFbCwgdGhpcy5jb25zb2xlRm9vdGVyRWwpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDb25jZXB0TW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgZ3VpZGUgPSB0aGlzLnBlbmRpbmdDb25jZXB0O1xuICAgIGlmICghZ3VpZGUpIHtcbiAgICAgIHRoaXMuY29uY2VwdE92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgY2FyZCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjY29uY2VwdC1jYXJkJykhO1xuICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPiR7Z3VpZGUua2lja2VyfTwvZGl2PlxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2d1aWRlLnRpdGxlfTwvaDI+XG4gICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke2d1aWRlLnBsYWluRGVmaW5pdGlvbn08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwiZXhhbXBsZS1ib3hcIj4ke2d1aWRlLnJlYWxXb3JsZEV4YW1wbGV9PC9kaXY+XG4gICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpmbGV4LWVuZDtcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJjb25jZXB0LW9rLWJ0blwiIHR5cGU9XCJidXR0b25cIj4ke2d1aWRlLmN0YUxhYmVsfTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLmNvbmNlcHRPdmVybGF5RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjYXJkLnF1ZXJ5U2VsZWN0b3IoJyNjb25jZXB0LW9rLWJ0bicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICBjb25zdCB0YXJnZXREZXNrID0gdGhpcy5wZW5kaW5nRGVza0FmdGVyQ29uY2VwdDtcbiAgICAgIHRoaXMucGVuZGluZ0NvbmNlcHQgPSBudWxsO1xuICAgICAgdGhpcy5wZW5kaW5nRGVza0FmdGVyQ29uY2VwdCA9IG51bGw7XG4gICAgICB0aGlzLmNvbmNlcHRPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBpZiAodGFyZ2V0RGVzaykge1xuICAgICAgICB0aGlzLnN0b3JlLm9wZW5EZXNrKHRhcmdldERlc2spO1xuICAgICAgICB0aGlzLnJlbmRlckNvbnNvbGUodGFyZ2V0RGVzayk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckJyaWVmc01vZGFsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5icmllZnNPcGVuKSB7XG4gICAgICB0aGlzLmJyaWVmc092ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgY2FyZCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnJpZWZzLWNhcmQnKSE7XG4gICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnN0b3JlLnVubG9ja2VkQnJpZWZzO1xuXG4gICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2FsaWduLWl0ZW1zOmNlbnRlcjtnYXA6MTBweDtcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+Q2l2aWMgQXJjaGl2ZSBcdTAwQjcgUG9saWN5IEJyaWVmczwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjJweDtcIj5VbmxvY2tlZCBJbnNpZ2h0cyAoJHt1bmxvY2tlZC5sZW5ndGh9IC8gJHtST1VORFMubGVuZ3RoICogNH0pPC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJodWQtYnRuXCIgaWQ9XCJicmllZnMtY2xvc2UtYnRuXCIgdHlwZT1cImJ1dHRvblwiPlx1MjcxNSBDbG9zZTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiYnJpZWYtbGlzdFwiPlxuICAgICAgICAke1xuICAgICAgICAgIHVubG9ja2VkLmxlbmd0aCA9PT0gMFxuICAgICAgICAgICAgPyBgPGRpdiBjbGFzcz1cImJyaWVmLWl0ZW1cIj5Db21wbGV0ZSB5b3VyIGZpcnN0IGRlc2sgYXNzaWdubWVudCB0byB1bmxvY2sgeW91ciBmaXJzdCByZWFsLXdvcmxkIFBvbGljeSBCcmllZiBhbmQgZ2xvc3NhcnkgY2FyZCE8L2Rpdj5gXG4gICAgICAgICAgICA6IHVubG9ja2VkXG4gICAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAgIChiKSA9PiBgXG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJicmllZi1pdGVtXCIgc3R5bGU9XCJib3JkZXItbGVmdDo0cHggc29saWQgJHtERVNLX01FVEFbYi5kZXNrXS5jb2xvckhleH1cIj5cbiAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1kaXNwbGF5KTtmb250LXNpemU6MTJweDtjb2xvcjoke0RFU0tfTUVUQVtiLmRlc2tdLmNvbG9ySGV4fTt0ZXh0LXRyYW5zZm9ybTp1cHBlcmNhc2U7XCI+XG4gICAgICAgICAgICAgICAgICAke0RFU0tfTUVUQVtiLmRlc2tdLm5hbWV9IFx1MDBCNyBSb3VuZCAke2Iucm91bmRJbmRleCArIDF9XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtZGlzcGxheSk7Zm9udC1zaXplOjE2cHg7Y29sb3I6I2ZmZjttYXJnaW46MnB4IDAgNHB4IDA7XCI+JHtiLnRpdGxlfTwvZGl2PlxuICAgICAgICAgICAgICAgIDxwIHN0eWxlPVwiZm9udC1zaXplOjEzcHg7Y29sb3I6dmFyKC0tdGV4dC1tYWluKTttYXJnaW46MCAwIDZweCAwO2xpbmUtaGVpZ2h0OjEuNDU7XCI+JHtiLnN1bW1hcnl9PC9wPlxuICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDtjb2xvcjp2YXIoLS10ZXh0LW11dGVkKTtcIj5cbiAgICAgICAgICAgICAgICAgIDxzdHJvbmcgc3R5bGU9XCJjb2xvcjojZmRlNjhhXCI+JHtiLmtleVRlcm19Ojwvc3Ryb25nPiAke2Iua2V5RGVmaW5pdGlvbn1cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+YCxcbiAgICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgICAgLmpvaW4oJycpXG4gICAgICAgIH1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLmJyaWVmc092ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBjYXJkLnF1ZXJ5U2VsZWN0b3IoJyNicmllZnMtY2xvc2UtYnRuJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuYnJpZWZzT3BlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5icmllZnNPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnJlbmRlcih0aGlzLnN0b3JlLmdldFNuYXBzaG90KCkpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJSb3VuZEJhbm5lcihyb3VuZEluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCByID0gUk9VTkRTW3JvdW5kSW5kZXhdO1xuICAgIGNvbnN0IGNhcmQgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3JvdW5kLWNhcmQnKSE7XG4gICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+Um91bmQgQ29tcGxldGUgXHUwMEI3IE1ldHJvdmFsZSBVcGRhdGU8L2Rpdj5cbiAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtyLmJhZGdlfTogJHtyLnRpdGxlfTwvaDI+XG4gICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke3IuY2l0eVB1bHNlfTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJleGFtcGxlLWJveFwiPlxuICAgICAgICBQdWJsaWMgVHJ1c3QgaXMgbm93IDxzdHJvbmc+JHt0aGlzLnN0b3JlLnB1YmxpY1RydXN0fSU8L3N0cm9uZz4gYW5kIFBvbGFyaXphdGlvbiBoYXMgc2hpZnRlZCB0byA8c3Ryb25nPiR7dGhpcy5zdG9yZS5wb2xhcml6YXRpb259JTwvc3Ryb25nPi4gQWxsIGZvdXIgZGVza3MgaGF2ZSBmcmVzaCBhc3NpZ25tZW50cyByZWFkeSFcbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6ZmxleC1lbmQ7XCI+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwicm91bmQtY29udGludWUtYnRuXCIgdHlwZT1cImJ1dHRvblwiPkJlZ2luICR7ci5iYWRnZX0gXHUyMTkyPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIGNhcmQucXVlcnlTZWxlY3RvcignI3JvdW5kLWNvbnRpbnVlLWJ0bicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnN0b3JlLmRpc21pc3NSb3VuZEJhbm5lcigpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJPdXRjb21lTW9kYWwoc25hcDogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBoYXJtb255ID0gTWF0aC5yb3VuZCgoc25hcC5wdWJsaWNUcnVzdCArICgxMDAgLSBzbmFwLnBvbGFyaXphdGlvbikpIC8gMik7XG4gICAgY29uc3QgdGllciA9XG4gICAgICBoYXJtb255ID49IDgwXG4gICAgICAgID8ge1xuICAgICAgICAgICAgdGl0bGU6ICdVbml0ZWQgJiBJbmZvcm1lZCBDaXZpYyBNb2RlbCcsXG4gICAgICAgICAgICBkZXNjOiAnTWV0cm92YWxlIGNhc3QgYSByZWNvcmQtdHVybm91dCwgd2VsbC1pbmZvcm1lZCB2b3RlIG9uIE1lYXN1cmUgVC03ISBOZWlnaGJvcnMgZGViYXRlZCBjYWxtbHksIG1pc2luZm9ybWF0aW9uIGZlbGwgZmxhdCwgZmFpcm5lc3Mgc2FmZWd1YXJkcyBwcm90ZWN0ZWQgZXZlcnkgd2FyZCwgYW5kIG11bHRpbGluZ3VhbCBndWlkZXMgcmVhY2hlZCBldmVyeSBob21lLicsXG4gICAgICAgICAgfVxuICAgICAgICA6IGhhcm1vbnkgPj0gNjBcbiAgICAgICAgICA/IHtcbiAgICAgICAgICAgICAgdGl0bGU6ICdDb25zdHJ1Y3RpdmUgQ2l2aWMgQ29uc2Vuc3VzJyxcbiAgICAgICAgICAgICAgZGVzYzogJ1Jlc2lkZW50cyB3ZW50IHRvIHRoZSBwb2xscyB3aXRoIHN0cm9uZyBjbGFyaXR5IGFuZCBsb3dlciBwb2xhcml6YXRpb24uIFlvdXIgZm91ciBodW1hbml0aWVzIGRlc2tzIHR1cm5lZCBhIGhlYXRlZCB0cmFuc2l0IGRlYmF0ZSBpbnRvIGEgdGhvdWdodGZ1bCBjb21tdW5pdHkgZGVjaXNpb24uJyxcbiAgICAgICAgICAgIH1cbiAgICAgICAgICA6IHtcbiAgICAgICAgICAgICAgdGl0bGU6ICdDbG9zZSAmIFNwaXJpdGVkIEJhbGxvdCcsXG4gICAgICAgICAgICAgIGRlc2M6ICdNZXRyb3ZhbGUgY29tcGxldGVkIGl0cyB2b3RlIG9uIE1lYXN1cmUgVC03LCB0aG91Z2ggc29tZSBuZWlnaGJvcmhvb2RzIHN0aWxsIGZlbHQgaGVzaXRhbnQuIFJlcGxheSB0byBib29zdCBQdWJsaWMgVHJ1c3QgZXZlbiBoaWdoZXIhJyxcbiAgICAgICAgICAgIH07XG5cbiAgICBjb25zdCBjYXJkID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNvdXRjb21lLWNhcmQnKSE7XG4gICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+TWVhc3VyZSBULTcgXHUwMEI3IEZpbmFsIEJhbGxvdCBPdXRjb21lPC9kaXY+XG4gICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7dGllci50aXRsZX08L2gyPlxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHt0aWVyLmRlc2N9PC9wPlxuICAgICAgPGRpdiBjbGFzcz1cIm91dGNvbWUtc3RhdHNcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJudW1cIiBzdHlsZT1cImNvbG9yOnZhcigtLXRydXN0KVwiPiR7c25hcC5wdWJsaWNUcnVzdH0lPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxibFwiPlB1YmxpYyBUcnVzdDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJudW1cIiBzdHlsZT1cImNvbG9yOnZhcigtLXBvbGFyKVwiPiR7c25hcC5wb2xhcml6YXRpb259JTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsYmxcIj5Qb2xhcml6YXRpb248L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibnVtXCIgc3R5bGU9XCJjb2xvcjp2YXIoLS1nb2xkKVwiPiR7c25hcC51bmxvY2tlZEJyaWVmSWRzLmxlbmd0aH08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibGJsXCI+UG9saWN5IEJyaWVmczwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjEwcHg7ZmxleC13cmFwOndyYXA7XCI+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgaWQ9XCJvdXRjb21lLWJyaWVmcy1idG5cIiB0eXBlPVwiYnV0dG9uXCI+UmV2aWV3IFBvbGljeSBCcmllZnM8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJvdXRjb21lLXJlcGxheS1idG5cIiB0eXBlPVwiYnV0dG9uXCI+UGxheSBBZ2FpbjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGNhcmQucXVlcnlTZWxlY3RvcignI291dGNvbWUtYnJpZWZzLWJ0bicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmJyaWVmc09wZW4gPSB0cnVlO1xuICAgICAgdGhpcy5yZW5kZXJCcmllZnNNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgY2FyZC5xdWVyeVNlbGVjdG9yKCcjb3V0Y29tZS1yZXBsYXktYnRuJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMucGFuZWxzLnJlc2V0KCk7XG4gICAgICB0aGlzLnN0b3JlLnJlc2V0VG9QbGF5aW5nKCk7XG4gICAgfSk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdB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QUNqQyxjQUFNLFFBQVEsTUFBTSxnQkFBZ0I7QUFDcEMsY0FBTSxPQUFPLE1BQU0sSUFBSTtBQUN2QixjQUFNLGFBQWEsTUFBTSxLQUFLLElBQUksR0FBRyxJQUFJLEtBQUssS0FBSztBQUNuRCx5QkFBaUI7QUFBQSxNQUNuQjtBQUFBLElBQ0Y7QUFFQSxVQUFNLEdBQUcsVUFBVSxnQkFBZ0I7QUFHbkMsU0FBSyxPQUFPLEtBQUssZUFBQUEsUUFBTyxLQUFLLE9BQU8sT0FBTyxNQUFNO0FBQy9DLFlBQU0sU0FBUyxLQUFLO0FBQ3BCLFVBQUksUUFBUTtBQUNWLGVBQU8saUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDakQsWUFBRSxlQUFlO0FBQUEsUUFDbkIsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGLENBQUM7QUFBQSxFQUNIO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
