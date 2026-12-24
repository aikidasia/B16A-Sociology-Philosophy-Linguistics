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

  // ../tmp/pf-build-phaser-shim-aStgLJ/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-aStgLJ/phaser-global-shim.cjs"(exports, module) {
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
  var AUDIO_MANIFEST = {
    bgm: "assets/audio/bgm_newsroom.mp3",
    paper: "assets/audio/sfx_paper.wav",
    discover: "assets/audio/sfx_discover.wav",
    link: "assets/audio/sfx_link.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    tick: "assets/audio/sfx_tick.wav",
    popup: "assets/audio/sfx_popup.wav",
    click: "assets/audio/sfx_click.wav",
    nudge: "assets/audio/sfx_nudge.wav",
    fanfare: "assets/audio/sfx_fanfare.wav"
  };
  var AudioController = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muteStorageKey: "truth_lens_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load(AUDIO_MANIFEST);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    playSfx(key, volume = 0.75) {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        void this.manager.load(AUDIO_MANIFEST).then(() => {
          this.manager.playSfx(key, { volume });
        });
        return;
      }
      this.manager.playSfx(key, { volume });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/data/case1.ts
  var CASE_1_DURATION_SECONDS = 180;
  var MEDIA_QUESTIONS = [
    {
      id: "q1",
      number: 1,
      question: "Who made this?",
      clueId: "byline",
      shortAnswer: "Written by a paid PR consultant, not an independent reporter."
    },
    {
      id: "q2",
      number: 2,
      question: "Who paid for it?",
      clueId: "sponsor",
      shortAnswer: 'Apex Land Group paid $18,500 for this undisclosed "Spotlight" story.'
    },
    {
      id: "q3",
      number: 3,
      question: "What is the purpose & target?",
      clueId: "headline",
      shortAnswer: "Persuade local families before tonight\u2019s Town Council vote."
    },
    {
      id: "q4",
      number: 4,
      question: "What techniques persuade?",
      clueId: "photo",
      shortAnswer: "Photo cropping hid protesters and a bulldozer on the right side."
    },
    {
      id: "q5",
      number: 5,
      question: "What was left out?",
      clueId: "counterdata",
      shortAnswer: "Omitted park loss (12 acres), +35% school traffic, and 3 displaced shops."
    }
  ];
  var CASE_1_CLUES = {
    byline: {
      id: "byline",
      label: "Byline & Author",
      questionId: "q1",
      revealNote: 'Audit Note: Derek Vance is listed as a "Special Contributor"\u2014our newsroom records show he is a public relations consultant hired by real estate developers, not an independent journalist!',
      concept: {
        id: "concept_byline",
        term: "Byline & Authorship",
        questionLabel: "Core Question #1: Who made this?",
        plainDefinition: "A byline tells you who wrote a news story. Checking the author\u2019s job or background helps you spot if they are an independent reporter or someone hired to promote a product or project.",
        realWorldTip: "Before trusting an article or video, tap the creator\u2019s name. Ask: Are they an independent journalist, an expert, or a paid promoter?"
      },
      points: 200
    },
    sponsor: {
      id: "sponsor",
      label: "Hidden Sponsorship",
      questionId: "q2",
      requiresCrossReference: true,
      revealNote: 'Funding Trail Linked! "Oakridge Civic Partners" is funded by $18,500 from Apex Land Group\u2014the exact real estate developer building Greenfield Plaza.',
      concept: {
        id: "concept_sponsor",
        term: "Undisclosed Sponsor & Funding Trail",
        questionLabel: "Core Question #2: Who paid for it?",
        plainDefinition: 'Sometimes an advertisement is dressed up to look like a regular news article (called "sponsored content"). When the real payer hides behind a friendly-sounding group name, readers are misled.',
        realWorldTip: 'Look for small labels like "Partner Content," "Presented By," or "Promoted," and trace who actually funds the group!'
      },
      points: 300
    },
    headline: {
      id: "headline",
      label: "Headline & Framing",
      questionId: "q3",
      revealNote: 'Framing Check: Calling the project "A Win for Everyone!" right before tonight\u2019s Town Council vote uses loaded language to steer undecided parents and homeowners.',
      concept: {
        id: "concept_framing",
        term: "Purpose, Target Audience & Loaded Language",
        questionLabel: "Core Question #3: What is the purpose & who is the target?",
        plainDefinition: 'Headlines are written to grab attention and set a mood. "Loaded language" uses big emotional claims ("A Win for Everyone!") instead of neutral facts to push a specific audience to agree.',
        realWorldTip: "Ask yourself: Is this headline trying to inform me calmly, or push me to feel excited, angry, or rushed into a decision?"
      },
      points: 200
    },
    photo: {
      id: "photo",
      label: "Cropped Photo Context",
      questionId: "q4",
      revealNote: 'Photo Uncropped! The original wide shot reveals dozens of local residents holding "SAVE OUR PARK" and "TOO MUCH TRAFFIC" signs right beside a yellow bulldozer.',
      concept: {
        id: "concept_cropping",
        term: "Photo Cropping & Visual Framing",
        questionLabel: "Core Question #4: What techniques are used to persuade?",
        plainDefinition: "Cropping cuts off the edges of a photo. By cutting out protesters or construction equipment, a single photograph can make a controversial event look calm and popular.",
        realWorldTip: "Remember that every photo shows only what fits inside the camera frame. Always wonder: What might be standing just outside the edges?"
      },
      points: 250
    },
    counterdata: {
      id: "counterdata",
      label: "Omitted Counter-Data",
      questionId: "q5",
      revealNote: "Missing Data Found! The official Town Planning Report warns the plaza removes 12 acres of Willow Creek Park, adds +35% rush-hour traffic near Oakridge Middle School, and displaces 3 family shops.",
      concept: {
        id: "concept_omitted",
        term: "Omitted Counter-Data (Cherry-Picking)",
        questionLabel: "Core Question #5: What was left out?",
        plainDefinition: 'Cherry-picking means sharing only the numbers that sound good ("40 new jobs!") while leaving out important downsides or opposing viewpoints.',
        realWorldTip: "When a post highlights one exciting statistic, ask: What costs, trade-offs, or other voices are missing from this story?"
      },
      points: 250
    }
  };
  var DISCLOSURE_ENTRIES = [
    {
      id: "disc_utilities",
      date: "Oct 04",
      amount: "$4,200",
      from: "Apex Land Group",
      to: "Oakridge Water & Power",
      memo: "Standard site-survey permit fee for Parcel 14B.",
      isSponsorMatch: false,
      matchFeedback: 'That is a normal utility permit fee\u2014keep checking for a payment linked to the newspaper or "Civic Partners"!'
    },
    {
      id: "disc_sponsorship",
      date: "Oct 18",
      amount: "$18,500",
      from: "Apex Land Group (via Oakridge Civic Partners)",
      to: "The Oakridge Daily \u2014 Ad Desk",
      memo: '"Civic Spotlight" front-page feature package for Greenfield Plaza prior to Town Council vote.',
      isSponsorMatch: true,
      matchFeedback: 'Direct match! Apex Land Group secretly paid $18,500 through "Oakridge Civic Partners" to run this glowing story.'
    },
    {
      id: "disc_pr_retainer",
      date: "Oct 12",
      amount: "$3,800",
      from: "Apex Land Group",
      to: "Derek Vance Communications LLC",
      memo: "Copywriting & community outreach articles for Greenfield Plaza campaign.",
      isSponsorMatch: false,
      isBylineBonus: true,
      matchFeedback: "Great eye! That confirms author Derek Vance was on Apex\u2019s payroll\u2014now click the $18,500 newspaper payment to link the Sponsorship tag!"
    },
    {
      id: "disc_catering",
      date: "Oct 20",
      amount: "$950",
      from: "Apex Land Group",
      to: "Maple Street Bakery",
      memo: "Coffee and pastries for ribbon-cutting photo opportunity.",
      isSponsorMatch: false,
      matchFeedback: "That is just catering for the photo shoot\u2014look for a payment made directly to The Oakridge Daily!"
    }
  ];
  var VERDICT_OPTIONS = [
    {
      id: "transparent",
      title: "Transparent & Balanced",
      description: "Independent reporting with clear sources, full context, and no hidden funding.",
      isCorrect: false
    },
    {
      id: "needs_context",
      title: "Needs Minor Context",
      description: "Mostly independent news, just missing one or two minor details.",
      isCorrect: false
    },
    {
      id: "misleading_sponsored",
      title: "Misleading / Undisclosed Sponsor",
      description: "Paid developer promotion disguised as news\u2014cropped photo, loaded headline, and missing counter-data.",
      isCorrect: true
    }
  ];
  var TUTORIAL_STEPS = [
    {
      id: "step_byline",
      tag: "Step 1 of 4",
      message: 'Welcome, Auditor! Click or tap the glowing BYLINE ("By Derek Vance") to check Question #1: Who made this?',
      targetClue: "byline",
      targetTab: "article"
    },
    {
      id: "step_sponsor",
      tag: "Step 2 of 4",
      message: 'Great find! Now tap the SPONSORSHIP tag ("Presented by Oakridge Civic Partners") to trace who paid for this story.',
      targetClue: "sponsor",
      targetTab: "article"
    },
    {
      id: "step_crossref",
      tag: "Step 3 of 4",
      message: 'Switch to the "Financial Disclosure" tab and click the matching payment to The Oakridge Daily to prove the Funding Trail!',
      targetTab: "disclosure",
      targetDisclosureId: "disc_sponsorship"
    },
    {
      id: "step_independent",
      tag: "Step 4 of 4",
      message: "You\u2019ve got the hang of it! Inspect the Headline, Cropped Photo, and Job Stats box before the Town Meeting clock hits 0:00, then submit your Verdict!"
    }
  ];
  var AUDIT_BADGES = {
    funding: {
      id: "funding",
      name: "Funding Trail Sleuth",
      description: "Cross-referenced financial disclosures to uncover an undisclosed sponsor."
    },
    framer: {
      id: "framer",
      name: "Frame Breaker",
      description: "Uncropped the news photograph to reveal hidden community context."
    },
    missing_data: {
      id: "missing_data",
      name: "Missing-Data Detective",
      description: "Spotted cherry-picked job stats and uncovered omitted impact data."
    },
    five_questions: {
      id: "five_questions",
      name: "5-Question Master",
      description: "Answered all 5 Core Media Literacy Questions before broadcast!"
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var bus = new eventemitter3_default();

  // src/gameController.ts
  var GameController = class {
    constructor(audio) {
      this.audio = audio;
    }
    audio;
    screen = "title";
    score = 0;
    lives = 3;
    timeRemaining = CASE_1_DURATION_SECONDS;
    paused = false;
    activeTab = "article";
    foundClues = /* @__PURE__ */ new Set();
    sponsorStarted = false;
    sponsorLinked = false;
    bonusBylineMatched = false;
    tutorialActive = true;
    tutorialStepIndex = 0;
    activeConcept = null;
    seenConcepts = /* @__PURE__ */ new Set();
    verdictModalOpen = false;
    selectedVerdict = null;
    verdictSubmitted = false;
    verdictCorrect = false;
    earnedBadges = [];
    hintedClue = null;
    hintedDisclosureId = null;
    lastTickWholeSecond = CASE_1_DURATION_SECONDS;
    pointerX = 640;
    pointerY = 360;
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        timeRemaining: Math.max(0, Math.ceil(this.timeRemaining)),
        paused: this.paused,
        activeTab: this.activeTab,
        foundClues: Array.from(this.foundClues),
        sponsorStarted: this.sponsorStarted,
        sponsorLinked: this.sponsorLinked,
        tutorialStepIndex: this.tutorialStepIndex,
        tutorialActive: this.tutorialActive,
        activeConcept: this.activeConcept,
        verdictModalOpen: this.verdictModalOpen,
        selectedVerdict: this.selectedVerdict,
        verdictSubmitted: this.verdictSubmitted,
        verdictCorrect: this.verdictCorrect,
        earnedBadges: [...this.earnedBadges],
        player: {
          x: Math.round(this.pointerX),
          y: Math.round(this.pointerY),
          cluesFound: this.foundClues.size,
          totalClues: Object.keys(CASE_1_CLUES).length
        }
      };
    }
    getHintState() {
      return {
        clue: this.hintedClue,
        disclosureId: this.hintedDisclosureId
      };
    }
    setPointer(x, y) {
      this.pointerX = x;
      this.pointerY = y;
      bus.emit("pointer:lens", { x, y });
    }
    startAudit() {
      void this.audio.unlockAndStartBgm();
      this.audio.playSfx("paper", 0.8);
      this.screen = "playing";
      this.score = 0;
      this.lives = 3;
      this.timeRemaining = CASE_1_DURATION_SECONDS;
      this.lastTickWholeSecond = CASE_1_DURATION_SECONDS;
      this.paused = false;
      this.activeTab = "article";
      this.foundClues.clear();
      this.sponsorStarted = false;
      this.sponsorLinked = false;
      this.bonusBylineMatched = false;
      this.tutorialActive = true;
      this.tutorialStepIndex = 0;
      this.activeConcept = null;
      this.seenConcepts.clear();
      this.verdictModalOpen = false;
      this.selectedVerdict = null;
      this.verdictSubmitted = false;
      this.verdictCorrect = false;
      this.earnedBadges = [];
      this.hintedClue = null;
      this.hintedDisclosureId = null;
      bus.emit("fx:flash", { color: 16638023, alpha: 0.14 });
      this.emitState();
    }
    resetCase() {
      this.startAudit();
    }
    sim(seconds) {
      if (seconds <= 0) return;
      if (this.screen !== "playing") return;
      if (this.paused || this.activeConcept || this.verdictModalOpen || this.verdictSubmitted) {
        return;
      }
      this.timeRemaining = Math.max(0, this.timeRemaining - seconds);
      const wholeSec = Math.ceil(this.timeRemaining);
      if (wholeSec !== this.lastTickWholeSecond) {
        this.lastTickWholeSecond = wholeSec;
        if (wholeSec <= 30 && wholeSec > 0) {
          this.audio.playSfx("tick", 0.45);
        }
        if (wholeSec === 0) {
          this.audio.playSfx("popup", 0.7);
          this.verdictModalOpen = true;
          bus.emit(
            "ui:toast",
            "Town Meeting Broadcast is starting! Submit your Audit Verdict now."
          );
        }
        this.emitState();
      }
    }
    togglePause() {
      if (this.screen !== "playing") return;
      this.paused = !this.paused;
      this.audio.playSfx("click", 0.65);
      this.emitState();
    }
    pause() {
      this.paused = true;
      this.emitState();
    }
    resume() {
      this.paused = false;
      this.emitState();
    }
    skipTutorial() {
      this.tutorialActive = false;
      this.audio.playSfx("click", 0.6);
      this.emitState();
    }
    setActiveTab(tab) {
      if (this.activeTab === tab) return;
      this.activeTab = tab;
      this.audio.playSfx("paper", 0.75);
      this.emitState();
    }
    dismissConcept() {
      if (!this.activeConcept) return;
      this.activeConcept = null;
      this.audio.playSfx("click", 0.65);
      this.emitState();
    }
    inspectClue(clueId, clientX, clientY) {
      if (this.screen !== "playing") return;
      const clue = CASE_1_CLUES[clueId];
      if (!clue) return;
      this.hintedClue = null;
      const fxX = clientX ?? this.pointerX;
      const fxY = clientY ?? this.pointerY;
      if (clueId === "sponsor" && !this.sponsorLinked) {
        this.sponsorStarted = true;
        this.audio.playSfx("discover", 0.8);
        bus.emit("fx:pulse", { x: fxX, y: fxY, color: 15381256 });
        bus.emit("fx:flash", { color: 15381256, alpha: 0.14 });
        if (this.tutorialActive && this.tutorialStepIndex === 1) {
          this.tutorialStepIndex = 2;
        }
        bus.emit(
          "ui:toast",
          'Suspicious sponsor tag! Open "Financial Disclosure" tab to trace who paid for it.'
        );
        this.emitState();
        return;
      }
      if (this.foundClues.has(clueId)) {
        this.audio.playSfx("popup", 0.65);
        this.activeConcept = clue.concept;
        this.emitState();
        return;
      }
      this.foundClues.add(clueId);
      this.score += clue.points;
      this.audio.playSfx("discover", 0.85);
      bus.emit("fx:pulse", { x: fxX, y: fxY, color: 3003583 });
      bus.emit("fx:flash", { color: 3003583, alpha: 0.16 });
      if (this.tutorialActive && this.tutorialStepIndex === 0 && clueId === "byline") {
        this.tutorialStepIndex = 1;
      }
      if (!this.seenConcepts.has(clue.concept.id)) {
        this.seenConcepts.add(clue.concept.id);
        this.activeConcept = clue.concept;
        this.audio.playSfx("popup", 0.6);
      }
      this.checkAllCluesFoundToast();
      this.emitState();
    }
    selectDisclosure(entryId, clientX, clientY) {
      if (this.screen !== "playing") return false;
      const entry = DISCLOSURE_ENTRIES.find((e) => e.id === entryId);
      if (!entry) return false;
      this.hintedDisclosureId = null;
      const fxX = clientX ?? this.pointerX;
      const fxY = clientY ?? this.pointerY;
      if (entry.isSponsorMatch) {
        if (this.sponsorLinked) {
          bus.emit("ui:toast", "Funding Trail already verified! Return to the News Article tab.");
          return true;
        }
        this.sponsorStarted = true;
        this.sponsorLinked = true;
        this.foundClues.add("sponsor");
        this.score += CASE_1_CLUES.sponsor.points;
        this.audio.playSfx("link", 0.9);
        bus.emit("fx:pulse", { x: fxX, y: fxY, color: 3003583 });
        bus.emit("fx:flash", { color: 3003583, alpha: 0.2 });
        if (this.tutorialActive && this.tutorialStepIndex <= 2) {
          this.tutorialStepIndex = 3;
        }
        if (!this.seenConcepts.has(CASE_1_CLUES.sponsor.concept.id)) {
          this.seenConcepts.add(CASE_1_CLUES.sponsor.concept.id);
          this.activeConcept = CASE_1_CLUES.sponsor.concept;
        }
        this.checkAllCluesFoundToast();
        this.emitState();
        return true;
      }
      if (entry.isBylineBonus && !this.bonusBylineMatched) {
        this.bonusBylineMatched = true;
        this.score += 75;
        this.audio.playSfx("discover", 0.7);
        bus.emit("fx:pulse", { x: fxX, y: fxY, color: 15381256 });
        bus.emit("ui:toast", entry.matchFeedback);
        this.emitState();
        return true;
      }
      this.audio.playSfx("nudge", 0.7);
      bus.emit("ui:toast", entry.matchFeedback);
      return false;
    }
    triggerHint() {
      if (this.screen !== "playing") return;
      this.audio.playSfx("popup", 0.7);
      if (this.sponsorStarted && !this.sponsorLinked) {
        this.activeTab = "disclosure";
        this.hintedDisclosureId = "disc_sponsorship";
        bus.emit(
          "ui:toast",
          "Hint: Look for the $18,500 payment to The Oakridge Daily on this sheet!"
        );
        this.emitState();
        return;
      }
      const order = ["byline", "sponsor", "headline", "photo", "counterdata"];
      const nextMissing = order.find((id) => !this.foundClues.has(id));
      if (nextMissing) {
        this.activeTab = "article";
        this.hintedClue = nextMissing;
        bus.emit(
          "ui:toast",
          `Hint: Inspect the highlighted "${CASE_1_CLUES[nextMissing].label}" section!`
        );
      } else {
        bus.emit(
          "ui:toast",
          'All 5 clues uncovered! Click "Submit Audit Verdict" to finish Case 1.'
        );
      }
      this.emitState();
    }
    openVerdictModal() {
      if (this.screen !== "playing") return;
      if (this.foundClues.size < 3 && this.timeRemaining > 0) {
        this.audio.playSfx("nudge", 0.7);
        bus.emit(
          "ui:toast",
          `Find at least 3 clues before submitting your verdict (${this.foundClues.size}/5 found).`
        );
        return;
      }
      this.audio.playSfx("popup", 0.75);
      this.verdictModalOpen = true;
      this.emitState();
    }
    closeVerdictModal() {
      if (this.verdictSubmitted) return;
      this.verdictModalOpen = false;
      this.audio.playSfx("click", 0.6);
      this.emitState();
    }
    selectVerdictOption(verdictId) {
      this.selectedVerdict = verdictId;
      this.audio.playSfx("click", 0.65);
      this.emitState();
    }
    submitVerdict(verdictId) {
      const choiceId = verdictId ?? this.selectedVerdict;
      if (!choiceId) {
        this.audio.playSfx("nudge", 0.7);
        bus.emit("ui:toast", "Choose a transparency rating before stamping your verdict!");
        return;
      }
      const option = VERDICT_OPTIONS.find((v) => v.id === choiceId);
      if (!option) return;
      this.selectedVerdict = choiceId;
      this.verdictSubmitted = true;
      this.verdictCorrect = option.isCorrect;
      this.verdictModalOpen = true;
      this.screen = "gameover";
      if (option.isCorrect) {
        const timeBonus = Math.round(this.timeRemaining * 2);
        this.score += 350 + timeBonus;
      } else {
        this.lives = Math.max(1, this.lives - 1);
      }
      const badges = [];
      if (this.sponsorLinked) badges.push(AUDIT_BADGES.funding);
      if (this.foundClues.has("photo")) badges.push(AUDIT_BADGES.framer);
      if (this.foundClues.has("counterdata")) badges.push(AUDIT_BADGES.missing_data);
      if (this.foundClues.size === 5 && option.isCorrect) {
        badges.push(AUDIT_BADGES.five_questions);
      }
      this.earnedBadges = badges;
      this.audio.playSfx("stamp", 0.9);
      if (option.isCorrect) {
        this.audio.playSfx("fanfare", 0.8);
        bus.emit("fx:celebrate");
      } else {
        bus.emit("fx:flash", { color: 16096779, alpha: 0.18 });
      }
      this.emitState();
    }
    reviewDossier() {
      this.verdictModalOpen = false;
      this.screen = "playing";
      this.paused = true;
      this.audio.playSfx("paper", 0.7);
      this.emitState();
    }
    checkAllCluesFoundToast() {
      if (this.foundClues.size === 5) {
        bus.emit(
          "ui:toast",
          'All 5 Core Questions answered! Click "Submit Audit Verdict" to stamp your report.'
        );
      }
    }
    getActiveTutorialStep() {
      if (!this.tutorialActive) return null;
      return TUTORIAL_STEPS[this.tutorialStepIndex] ?? null;
    }
    emitState() {
      bus.emit("state:changed", this.getSnapshot());
    }
  };

  // src/scenes/DeskScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var DeskScene = class extends import_phaser.default.Scene {
    bgImage;
    lampGlow;
    coffeeProp;
    pressProp;
    lensSprite;
    lensRing;
    flashRect;
    targetLensX = 0;
    targetLensY = 0;
    lensInitialized = false;
    lampTime = 0;
    onResizeBound;
    onPulseBound;
    onFlashBound;
    onCelebrateBound;
    onPointerLensBound;
    constructor() {
      super({ key: "DeskScene" });
    }
    preload() {
      if (!this.textures.exists("newsroom_desk")) {
        this.load.image("newsroom_desk", "assets/backgrounds/newsroom_desk.png");
      }
      if (!this.textures.exists("magnifying_lens")) {
        this.load.image("magnifying_lens", "assets/sprites/magnifying_lens.png");
      }
      if (!this.textures.exists("audit_badge")) {
        this.load.image("audit_badge", "assets/sprites/audit_badge.png");
      }
      if (!this.textures.exists("desk_coffee")) {
        this.load.image("desk_coffee", "assets/sprites/desk_coffee.png");
      }
      if (!this.textures.exists("desk_presspass")) {
        this.load.image("desk_presspass", "assets/sprites/desk_presspass.png");
      }
    }
    create() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.lensInitialized = false;
      this.lampTime = 0;
      this.bgImage = this.add.image(w / 2, h / 2, "newsroom_desk").setDepth(0);
      this.lampGlow = this.add.circle(w * 0.12, h * 0.12, Math.max(w, h) * 0.34, 16766336, 0.08).setDepth(1).setBlendMode(import_phaser.default.BlendModes.ADD);
      this.coffeeProp = this.add.image(w - 78, 86, "desk_coffee").setDepth(2).setAlpha(0.92);
      this.pressProp = this.add.image(82, h - 78, "desk_presspass").setDepth(2).setRotation(-0.18).setAlpha(0.9);
      this.targetLensX = w * 0.5;
      this.targetLensY = h * 0.45;
      this.lensRing = this.add.circle(this.targetLensX, this.targetLensY, 34, 3003583, 0.08).setStrokeStyle(2.5, 3003583, 0.72).setDepth(18);
      this.lensSprite = this.add.image(this.targetLensX, this.targetLensY, "magnifying_lens").setOrigin(0.35, 0.35).setDepth(19).setAlpha(0.92);
      this.flashRect = this.add.rectangle(w / 2, h / 2, w, h, 3003583, 0).setDepth(30).setBlendMode(import_phaser.default.BlendModes.ADD);
      this.applyLayout(w, h);
      this.input.on("pointermove", (pointer) => {
        this.targetLensX = pointer.x;
        this.targetLensY = pointer.y;
        this.lensInitialized = true;
      });
      this.onResizeBound = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.onPointerLensBound = (pos) => {
        this.targetLensX = pos.x;
        this.targetLensY = pos.y;
        this.lensInitialized = true;
      };
      bus.on("pointer:lens", this.onPointerLensBound);
      this.onPulseBound = (payload) => {
        const px = payload.x ?? this.targetLensX;
        const py = payload.y ?? this.targetLensY;
        this.targetLensX = px;
        this.targetLensY = py;
        this.spawnLensPulse(px, py, payload.color ?? 3003583);
      };
      bus.on("fx:pulse", this.onPulseBound);
      this.onFlashBound = (payload) => {
        this.triggerScreenFlash(payload.color ?? 3003583, payload.alpha ?? 0.2);
      };
      bus.on("fx:flash", this.onFlashBound);
      this.onCelebrateBound = () => {
        this.spawnBadgeCelebration();
      };
      bus.on("fx:celebrate", this.onCelebrateBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) this.scale.off("resize", this.onResizeBound);
        if (this.onPointerLensBound) bus.off("pointer:lens", this.onPointerLensBound);
        if (this.onPulseBound) bus.off("fx:pulse", this.onPulseBound);
        if (this.onFlashBound) bus.off("fx:flash", this.onFlashBound);
        if (this.onCelebrateBound) bus.off("fx:celebrate", this.onCelebrateBound);
      });
    }
    applyLayout(w, h) {
      if (this.bgImage) {
        this.bgImage.setPosition(w / 2, h / 2);
        const scaleX = w / this.bgImage.width;
        const scaleY = h / this.bgImage.height;
        const coverScale = Math.max(scaleX, scaleY);
        this.bgImage.setScale(coverScale);
      }
      if (this.lampGlow) {
        this.lampGlow.setPosition(w * 0.1, h * 0.1);
        this.lampGlow.setRadius(Math.max(w, h) * 0.32);
      }
      const propScale = import_phaser.default.Math.Clamp(Math.min(w, h) / 1400, 0.34, 0.56);
      if (this.coffeeProp) {
        this.coffeeProp.setScale(propScale);
        this.coffeeProp.setPosition(w - 64 * propScale * 2, 74);
      }
      if (this.pressProp) {
        this.pressProp.setScale(propScale * 1.05);
        this.pressProp.setPosition(76, h - 66);
      }
      const lensScale = import_phaser.default.Math.Clamp(Math.min(w, h) / 2100, 0.24, 0.36);
      if (this.lensSprite) {
        this.lensSprite.setScale(lensScale);
      }
      if (this.flashRect) {
        this.flashRect.setPosition(w / 2, h / 2);
        this.flashRect.setSize(w, h);
      }
      if (!this.lensInitialized) {
        this.targetLensX = w * 0.5;
        this.targetLensY = h * 0.45;
      }
    }
    spawnLensPulse(x, y, color) {
      const ring1 = this.add.circle(x, y, 22, color, 0.14).setStrokeStyle(4, color, 0.95).setDepth(24);
      this.tweens.add({
        targets: ring1,
        scale: 3.1,
        alpha: 0,
        duration: 540,
        ease: "Cubic.easeOut",
        onComplete: () => ring1.destroy()
      });
      const ring2 = this.add.circle(x, y, 16, 16638023, 0.08).setStrokeStyle(2.5, 16638023, 0.85).setDepth(23);
      this.tweens.add({
        targets: ring2,
        scale: 2.3,
        alpha: 0,
        delay: 75,
        duration: 480,
        ease: "Quad.easeOut",
        onComplete: () => ring2.destroy()
      });
      for (let i = 0; i < 8; i++) {
        const angle = Math.PI * 2 * i / 8;
        const spark = this.add.circle(x, y, 4, i % 2 === 0 ? 16638023 : color, 0.95).setDepth(25);
        const dist = 48 + i % 3 * 18;
        this.tweens.add({
          targets: spark,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          scale: 0.2,
          alpha: 0,
          duration: 460,
          ease: "Cubic.easeOut",
          onComplete: () => spark.destroy()
        });
      }
    }
    triggerScreenFlash(color, alpha) {
      if (!this.flashRect) return;
      this.tweens.killTweensOf(this.flashRect);
      this.flashRect.setFillStyle(color, alpha);
      this.flashRect.setAlpha(1);
      this.tweens.add({
        targets: this.flashRect,
        alpha: 0,
        duration: 360,
        ease: "Quad.easeOut"
      });
    }
    spawnBadgeCelebration() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.triggerScreenFlash(16638023, 0.24);
      for (let i = 0; i < 6; i++) {
        const bx = w * (0.18 + i * 0.13);
        const by = h + 40;
        const badge = this.add.image(bx, by, "audit_badge").setScale(0.24).setDepth(26).setAlpha(0.95);
        this.tweens.add({
          targets: badge,
          y: h * (0.22 + i % 3 * 0.12),
          rotation: (i % 2 === 0 ? 1 : -1) * 0.45,
          alpha: 0,
          duration: 1400 + i * 110,
          ease: "Cubic.easeOut",
          onComplete: () => badge.destroy()
        });
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta, 50) / 1e3;
      this.lampTime += dt;
      if (this.lampGlow) {
        this.lampGlow.setAlpha(0.065 + Math.sin(this.lampTime * 1.4) * 0.02);
      }
      if (this.lensSprite && this.lensRing) {
        const lerpFactor = Math.min(1, dt * 14);
        const nextX = import_phaser.default.Math.Linear(this.lensSprite.x, this.targetLensX, lerpFactor);
        const nextY = import_phaser.default.Math.Linear(this.lensSprite.y, this.targetLensY, lerpFactor);
        this.lensSprite.setPosition(nextX, nextY);
        this.lensRing.setPosition(nextX, nextY);
        const ringPulse = 1 + Math.sin(this.lampTime * 4.2) * 0.06;
        this.lensRing.setScale(ringPulse);
      }
    }
  };

  // src/ui/DeskUI.ts
  function formatClock(totalSeconds) {
    const s = Math.max(0, Math.ceil(totalSeconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  var DeskUI = class {
    constructor(root, controller, audio) {
      this.controller = controller;
      this.audio = audio;
      this.root = root;
      this.buildDOM();
      this.bindEvents();
      this.render(this.controller.getSnapshot());
    }
    controller;
    audio;
    root;
    titleOverlay;
    gameShell;
    hudClock;
    hudScore;
    hudClues;
    pauseBtn;
    muteBtn;
    tutorialBanner;
    tutorialTag;
    tutorialText;
    tabArticleBtn;
    tabDisclosureBtn;
    articlePane;
    disclosurePane;
    questionsList;
    verdictCtaBtn;
    modalLayer;
    toastEl;
    toastTimer = null;
    buildDOM() {
      this.root.innerHTML = `
      <!-- TITLE OVERLAY -->
      <div class="title-overlay" id="title-overlay">
        <div class="title-card">
          <div class="title-kicker">
            <span>MEDIA LITERACY INVESTIGATION</span>
          </div>
          <h1 class="title-heading">Truth Lens: Media Audit</h1>
          <div class="title-case-banner">CASE 01: THE TOWN DEVELOPMENT SCOOP</div>
          <p class="title-subtitle">
            Every news story is built from choices\u2014headlines, photos, and funding.
            Inspect the dossier and uncover hidden incentives before the town meeting broadcast!
          </p>
          <div class="title-pillars">
            <span class="title-pillar">1. Who made this?</span>
            <span class="title-pillar">2. Who paid for it?</span>
            <span class="title-pillar">3. What is the purpose?</span>
            <span class="title-pillar">4. How does it persuade?</span>
            <span class="title-pillar">5. What was left out?</span>
          </div>
          <div class="title-actions">
            <button type="button" class="btn-primary" id="btn-start-audit">START AUDIT</button>
            <button type="button" class="btn-secondary" id="btn-title-mute">Sound: ON</button>
          </div>
        </div>
      </div>

      <!-- MAIN GAMEPLAY DESK HUD + WORKSPACE -->
      <div id="game-shell" class="hidden" style="display:flex;flex-direction:column;height:100%;min-height:0;">
        <header class="hud-bar interactive">
          <div class="hud-brand">
            <img src="assets/sprites/audit_badge.png" alt="Audit Seal" class="hud-badge-icon" />
            <div>
              <div class="hud-case-title">Case 01: Town Development Scoop</div>
              <div class="hud-case-sub">Audit the story before tonight\u2019s public town meeting</div>
            </div>
          </div>

          <div class="hud-metrics">
            <div class="hud-pill" id="hud-clues">Clues: 0/5</div>
            <div class="hud-pill" id="hud-score">Score: 0</div>
            <div class="hud-pill hud-clock" id="hud-clock">ON AIR 03:00</div>
          </div>

          <div class="hud-controls">
            <button type="button" class="hud-btn" id="btn-hint" title="Highlight next clue (H)">Hint</button>
            <button type="button" class="hud-btn" id="btn-pause" title="Pause clock (P)">Pause</button>
            <button type="button" class="hud-btn" id="btn-mute" title="Toggle audio (M)">Sound</button>
          </div>
        </header>

        <div class="tutorial-banner interactive" id="tutorial-banner">
          <span class="tutorial-step-tag" id="tutorial-tag">Step 1 of 4</span>
          <div class="tutorial-text" id="tutorial-text"></div>
          <button type="button" class="tutorial-skip" id="btn-skip-tutorial">Skip Guide</button>
        </div>

        <main class="desk-workspace">
          <!-- LEFT: EVIDENCE DOSSIER FOLDER -->
          <section class="dossier-column interactive">
            <div class="folder-tabs" role="tablist">
              <button type="button" class="folder-tab active" id="tab-article" role="tab">
                <span>News Article Dossier</span>
              </button>
              <button type="button" class="folder-tab" id="tab-disclosure" role="tab">
                <span>Financial Disclosure</span>
                <span class="tab-dot hidden" id="disclosure-dot"></span>
              </button>
            </div>

            <div class="dossier-sheet" id="dossier-sheet">
              <!-- TAB 1: NEWS ARTICLE -->
              <div id="pane-article">
                <div class="paper-masthead">
                  <div class="paper-name">The Oakridge Daily</div>
                  <div class="paper-meta">SPECIAL TOWN MEETING EDITION \u2022 OCT 22</div>
                </div>

                <!-- HOTSPOT: HEADLINE -->
                <button type="button" class="hotspot" data-clue="headline" id="hs-headline">
                  <span class="hotspot-tag" id="tag-headline">Inspect Headline</span>
                  <h2 class="article-headline">Greenfield Plaza: A Win for Everyone!</h2>
                  <p class="article-deck">
                    "100% supported by local leaders\u2014approve the new shopping plaza at tonight\u2019s Town Council vote!"
                  </p>
                  <div class="clue-reveal-note hidden" id="note-headline"></div>
                </button>

                <!-- HOTSPOTS: BYLINE & SPONSORSHIP -->
                <div class="article-meta-row">
                  <button type="button" class="hotspot" data-clue="byline" id="hs-byline">
                    <span class="hotspot-tag" id="tag-byline">Inspect Byline</span>
                    <div class="byline-text">By Derek Vance</div>
                    <div class="byline-sub">Special Community Contributor</div>
                    <div class="clue-reveal-note hidden" id="note-byline"></div>
                  </button>

                  <button type="button" class="hotspot" data-clue="sponsor" id="hs-sponsor">
                    <span class="hotspot-tag" id="tag-sponsor">Inspect Sponsor Tag</span>
                    <div class="byline-text">Presented by Oakridge Civic Partners</div>
                    <div class="byline-sub">Civic Spotlight Series \u2022 Ad-Supported</div>
                    <div class="clue-reveal-note hidden" id="note-sponsor"></div>
                  </button>
                </div>

                <!-- HOTSPOT: CROPPED PHOTO -->
                <button type="button" class="hotspot" data-clue="photo" id="hs-photo">
                  <span class="hotspot-tag" id="tag-photo">Inspect News Photo</span>
                  <div class="photo-box">
                    <img src="assets/sprites/photo_full.png" alt="Greenfield Plaza Ribbon Cutting" class="photo-img" />
                    <span class="photo-crop-badge" id="photo-crop-badge">CROPPED FRAME \u2014 TAP TO EXPAND</span>
                  </div>
                  <p class="photo-caption" id="photo-caption">
                    "Smiles all around at the Greenfield Plaza site announcement this morning."
                  </p>
                  <div class="clue-reveal-note hidden" id="note-photo"></div>
                </button>

                <!-- ARTICLE COPY + OMITTED COUNTER-DATA HOTSPOT -->
                <div class="article-body-grid">
                  <div>
                    <p class="article-copy">
                      OAKRIDGE \u2014 Tonight at 7:00 PM, town residents will gather to vote on rezoning Willow Creek\u2019s edge for Greenfield Plaza, a sleek retail and luxury condo complex.
                    </p>
                    <p class="article-copy">
                      Project boosters say the development brings modern energy and fresh storefronts. "Anyone who loves Oakridge should vote YES tonight without delay," the article urges.
                    </p>
                  </div>

                  <button type="button" class="hotspot" data-clue="counterdata" id="hs-counterdata">
                    <span class="hotspot-tag" id="tag-counterdata">Inspect Fact Box</span>
                    <div class="stat-callout-title">BY THE NUMBERS</div>
                    <div class="stat-callout-big">+40 New Retail Jobs!</div>
                    <p class="article-copy" style="margin-bottom:0;">
                      "Projected to add 40 part-time jobs and modernize the east corridor."
                    </p>
                    <div class="clue-reveal-note hidden" id="note-counterdata"></div>
                  </button>
                </div>
              </div>

              <!-- TAB 2: DEVELOPER FINANCIAL DISCLOSURE -->
              <div id="pane-disclosure" class="hidden">
                <div class="disclosure-header">
                  <div>
                    <h3 class="disclosure-title">PUBLIC FINANCIAL DISCLOSURE \u2014 FORM 4B</h3>
                    <div class="paper-meta">FILER: APEX LAND GROUP (GREENFIELD PLAZA DEVELOPER) \u2022 Q4</div>
                  </div>
                  <button type="button" class="hud-btn" style="color:#1e293b;border-color:#94a3b8;background:#fff;" id="btn-back-article">
                    Back to Article
                  </button>
                </div>

                <div class="disclosure-banner" id="disclosure-instruction">
                  Cross-Reference Task: Click the payment record below that proves who funded the "Oakridge Civic Partners" feature in The Oakridge Daily.
                </div>

                <div class="disclosure-list" id="disclosure-list"></div>
              </div>
            </div>
          </section>

          <!-- RIGHT: 5 CORE MEDIA LITERACY QUESTIONS CHECKLIST -->
          <aside class="sidebar-panel interactive">
            <h2 class="sidebar-heading">5 Core Questions</h2>
            <p class="sidebar-sub">Ask these before trusting or sharing any story:</p>
            <div class="questions-list" id="questions-list"></div>
            <div class="sidebar-footer">
              <button type="button" class="verdict-cta" id="btn-open-verdict">
                Submit Audit Verdict (0/5)
              </button>
            </div>
          </aside>
        </main>
      </div>

      <!-- MODAL LAYER (CONCEPT CARDS / VERDICT / PAUSE) -->
      <div id="modal-layer" class="modal-backdrop hidden"></div>

      <!-- TOAST FEEDBACK -->
      <div id="toast-banner" class="toast-banner hidden"></div>

      <!-- FLOATING MAGNIFYING LENS OVER DOSSIERS -->
      <div id="lens-cursor" class="lens-cursor" aria-hidden="true">
        <img src="assets/sprites/magnifying_lens.png" alt="" />
      </div>
    `;
      this.titleOverlay = this.root.querySelector("#title-overlay");
      this.gameShell = this.root.querySelector("#game-shell");
      this.hudClock = this.root.querySelector("#hud-clock");
      this.hudScore = this.root.querySelector("#hud-score");
      this.hudClues = this.root.querySelector("#hud-clues");
      this.pauseBtn = this.root.querySelector("#btn-pause");
      this.muteBtn = this.root.querySelector("#btn-mute");
      this.tutorialBanner = this.root.querySelector("#tutorial-banner");
      this.tutorialTag = this.root.querySelector("#tutorial-tag");
      this.tutorialText = this.root.querySelector("#tutorial-text");
      this.tabArticleBtn = this.root.querySelector("#tab-article");
      this.tabDisclosureBtn = this.root.querySelector("#tab-disclosure");
      this.articlePane = this.root.querySelector("#pane-article");
      this.disclosurePane = this.root.querySelector("#pane-disclosure");
      this.questionsList = this.root.querySelector("#questions-list");
      this.verdictCtaBtn = this.root.querySelector("#btn-open-verdict");
      this.modalLayer = this.root.querySelector("#modal-layer");
      this.toastEl = this.root.querySelector("#toast-banner");
    }
    bindEvents() {
      const lensEl = this.root.querySelector("#lens-cursor");
      window.addEventListener("pointermove", (e) => {
        this.controller.setPointer(e.clientX, e.clientY);
        if (lensEl && e.pointerType !== "touch") {
          const snap = this.controller.getSnapshot();
          const showLens = snap.screen === "playing" && !snap.activeConcept && !snap.verdictModalOpen && !snap.paused;
          lensEl.classList.toggle("visible", showLens);
          if (showLens) {
            lensEl.style.transform = `translate(${e.clientX - 22}px, ${e.clientY - 22}px)`;
          }
        }
      });
      bus.on("fx:pulse", (payload) => {
        if (payload.x === void 0 || payload.y === void 0) return;
        const ring = document.createElement("div");
        ring.className = "lens-pulse-fx";
        ring.style.left = `${payload.x}px`;
        ring.style.top = `${payload.y}px`;
        if (payload.color === 15381256) {
          ring.style.borderColor = "#eab308";
        }
        this.root.appendChild(ring);
        window.setTimeout(() => ring.remove(), 560);
      });
      this.root.querySelector("#btn-start-audit")?.addEventListener("click", () => {
        this.controller.startAudit();
      });
      this.root.querySelector("#btn-title-mute")?.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteButtons();
      });
      this.root.querySelector("#btn-hint")?.addEventListener("click", () => {
        this.controller.triggerHint();
      });
      this.pauseBtn.addEventListener("click", () => {
        this.controller.togglePause();
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteButtons();
      });
      this.root.querySelector("#btn-skip-tutorial")?.addEventListener("click", () => {
        this.controller.skipTutorial();
      });
      this.tabArticleBtn.addEventListener("click", () => {
        this.controller.setActiveTab("article");
      });
      this.tabDisclosureBtn.addEventListener("click", () => {
        this.controller.setActiveTab("disclosure");
      });
      this.root.querySelector("#btn-back-article")?.addEventListener("click", () => {
        this.controller.setActiveTab("article");
      });
      const hotspots = this.root.querySelectorAll(".hotspot[data-clue]");
      hotspots.forEach((btn) => {
        btn.addEventListener("click", (e) => {
          const clueId = btn.dataset.clue;
          const rect = btn.getBoundingClientRect();
          const cx = e.clientX || rect.left + rect.width / 2;
          const cy = e.clientY || rect.top + rect.height / 2;
          this.controller.inspectClue(clueId, cx, cy);
        });
      });
      this.verdictCtaBtn.addEventListener("click", () => {
        this.controller.openVerdictModal();
      });
      bus.on("state:changed", (state) => this.render(state));
      bus.on("ui:toast", (msg) => this.showToast(msg));
    }
    updateMuteButtons() {
      const muted = this.audio.isMuted();
      const titleMute = this.root.querySelector("#btn-title-mute");
      if (titleMute) titleMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
      this.muteBtn.textContent = muted ? "Muted" : "Sound";
      this.muteBtn.classList.toggle("active", muted);
    }
    showToast(message) {
      this.toastEl.textContent = message;
      this.toastEl.classList.remove("hidden");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.classList.add("hidden");
        this.toastTimer = null;
      }, 3600);
    }
    render(state) {
      this.updateMuteButtons();
      const onTitle = state.screen === "title";
      this.titleOverlay.classList.toggle("hidden", !onTitle);
      this.gameShell.classList.toggle("hidden", onTitle);
      if (onTitle) {
        this.modalLayer.classList.add("hidden");
        return;
      }
      this.hudClues.textContent = `Clues: ${state.foundClues.length}/5`;
      this.hudScore.textContent = `Score: ${state.score}`;
      this.hudClock.textContent = `ON AIR ${formatClock(state.timeRemaining)}`;
      this.hudClock.classList.toggle("urgent", state.timeRemaining <= 45);
      this.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
      this.pauseBtn.classList.toggle("active", state.paused);
      const tutStep = this.controller.getActiveTutorialStep();
      if (tutStep && !state.verdictSubmitted) {
        this.tutorialBanner.classList.remove("hidden");
        this.tutorialTag.textContent = tutStep.tag;
        this.tutorialText.textContent = tutStep.message;
      } else {
        this.tutorialBanner.classList.add("hidden");
      }
      const isArticle = state.activeTab === "article";
      this.tabArticleBtn.classList.toggle("active", isArticle);
      this.tabDisclosureBtn.classList.toggle("active", !isArticle);
      this.articlePane.classList.toggle("hidden", !isArticle);
      this.disclosurePane.classList.toggle("hidden", isArticle);
      const needsCrossRef = state.sponsorStarted && !state.sponsorLinked;
      this.tabDisclosureBtn.classList.toggle("pulse-attention", needsCrossRef && isArticle);
      this.root.querySelector("#disclosure-dot")?.classList.toggle("hidden", !needsCrossRef);
      const hintState = this.controller.getHintState();
      const clueIds = ["headline", "byline", "sponsor", "photo", "counterdata"];
      clueIds.forEach((id) => {
        const el = this.root.querySelector(`#hs-${id}`);
        const tag = this.root.querySelector(`#tag-${id}`);
        const note = this.root.querySelector(`#note-${id}`);
        if (!el || !tag || !note) return;
        const found = state.foundClues.includes(id);
        const isSponsorPending = id === "sponsor" && state.sponsorStarted && !state.sponsorLinked;
        const isGuided = Boolean(tutStep && tutStep.targetClue === id && !found);
        const isHinted = hintState.clue === id;
        el.classList.toggle("found", found);
        el.classList.toggle("needs-link", isSponsorPending);
        el.classList.toggle("guided", isGuided);
        el.classList.toggle("hinted", isHinted);
        if (found) {
          tag.textContent = `VERIFIED \u2022 ${CASE_1_CLUES[id].label}`;
          note.textContent = CASE_1_CLUES[id].revealNote;
          note.classList.remove("hidden");
        } else if (isSponsorPending) {
          tag.textContent = "CROSS-REFERENCE IN DISCLOSURE TAB";
          note.textContent = 'Step 2: Open the "Financial Disclosure" tab above and click the matching payment to The Oakridge Daily!';
          note.classList.remove("hidden");
        } else {
          tag.textContent = `Inspect ${CASE_1_CLUES[id].label}`;
          note.classList.add("hidden");
        }
      });
      const photoBadge = this.root.querySelector("#photo-crop-badge");
      const photoCaption = this.root.querySelector("#photo-caption");
      if (photoBadge && photoCaption) {
        if (state.foundClues.includes("photo")) {
          photoBadge.textContent = "FULL UNCROPPED PHOTO REVEALED!";
          photoCaption.textContent = "Original wide shot: Residents protest park loss and traffic right beside the developer\u2019s bulldozer!";
        } else {
          photoBadge.textContent = "CROPPED FRAME \u2014 TAP TO EXPAND";
          photoCaption.textContent = '"Smiles all around at the Greenfield Plaza site announcement this morning."';
        }
      }
      this.renderDisclosureList(state, hintState.disclosureId, tutStep?.targetDisclosureId);
      this.renderQuestionsList(state);
      const ready = state.foundClues.length >= 4 || state.timeRemaining === 0;
      this.verdictCtaBtn.classList.toggle("ready", ready);
      this.verdictCtaBtn.textContent = state.verdictSubmitted ? "View Audit Results" : `Submit Audit Verdict (${state.foundClues.length}/5)`;
      this.renderModal(state);
    }
    renderDisclosureList(state, hintedId, guidedId) {
      const list = this.root.querySelector("#disclosure-list");
      const banner = this.root.querySelector("#disclosure-instruction");
      if (!list || !banner) return;
      if (state.sponsorLinked) {
        banner.textContent = 'Funding Trail Verified! Apex Land Group paid $18,500 through "Oakridge Civic Partners" to run this story. Return to the News Article tab to check the remaining clues.';
      } else {
        banner.textContent = 'Cross-Reference Task: Click the payment record below that proves who funded the "Oakridge Civic Partners" feature in The Oakridge Daily.';
      }
      list.innerHTML = "";
      DISCLOSURE_ENTRIES.forEach((entry) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "disclosure-row";
        if (entry.isSponsorMatch && state.sponsorLinked) {
          btn.classList.add("matched");
        }
        if (!state.sponsorLinked && (hintedId === entry.id || guidedId === entry.id && state.activeTab === "disclosure")) {
          btn.classList.add("hinted");
        }
        btn.innerHTML = `
        <div class="disclosure-top">
          <span class="disclosure-amount">${entry.amount}</span>
          <span class="disclosure-date">${entry.date} ${entry.isSponsorMatch && state.sponsorLinked ? "\u2022 LINKED MATCH" : ""}</span>
        </div>
        <div class="disclosure-parties">${entry.from} \u2192 ${entry.to}</div>
        <div class="disclosure-memo">${entry.memo}</div>
      `;
        btn.addEventListener("click", (e) => {
          const rect = btn.getBoundingClientRect();
          const ok = this.controller.selectDisclosure(
            entry.id,
            e.clientX || rect.left + rect.width / 2,
            e.clientY || rect.top + rect.height / 2
          );
          if (!ok) {
            btn.classList.add("wrong-shake");
            window.setTimeout(() => btn.classList.remove("wrong-shake"), 360);
          }
        });
        list.appendChild(btn);
      });
    }
    renderQuestionsList(state) {
      this.questionsList.innerHTML = "";
      MEDIA_QUESTIONS.forEach((q) => {
        const answered = state.foundClues.includes(q.clueId);
        const item = document.createElement("div");
        item.className = `question-item${answered ? " answered" : ""}`;
        item.innerHTML = `
        <div class="question-check">${answered ? "\u2713" : q.number}</div>
        <div>
          <div class="question-title">${q.question}</div>
          <div class="question-answer">${answered ? q.shortAnswer : "Inspect the dossier to find out..."}</div>
        </div>
      `;
        this.questionsList.appendChild(item);
      });
    }
    renderModal(state) {
      if (state.activeConcept) {
        const c = state.activeConcept;
        this.modalLayer.classList.remove("hidden");
        this.modalLayer.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-kicker">${c.questionLabel}</div>
          <h3 class="modal-title">Media Literacy Term: ${c.term}</h3>
          <p class="modal-body">${c.plainDefinition}</p>
          <div class="modal-tip">
            <strong>Real-World Habit:</strong> ${c.realWorldTip}
          </div>
          <div class="modal-actions">
            <button type="button" class="btn-primary" id="btn-close-concept">Got It! Continue</button>
          </div>
        </div>
      `;
        this.modalLayer.querySelector("#btn-close-concept")?.addEventListener("click", () => this.controller.dismissConcept());
        return;
      }
      if (state.verdictModalOpen) {
        this.modalLayer.classList.remove("hidden");
        if (!state.verdictSubmitted) {
          this.modalLayer.innerHTML = `
          <div class="modal-card" role="dialog" aria-modal="true">
            <div class="modal-kicker">TOWN MEETING BROADCAST AUDIT</div>
            <h3 class="modal-title">Rate This Story\u2019s Transparency</h3>
            <p class="modal-body">
              You uncovered <strong>${state.foundClues.length} of 5</strong> clues. Based on your evidence, how should we label <em>"Greenfield Plaza: A Win for Everyone!"</em> before tonight\u2019s vote?
            </p>
            <div class="verdict-options" id="verdict-options"></div>
            <div class="modal-actions">
              <button type="button" class="btn-secondary" id="btn-cancel-verdict">Keep Inspecting</button>
              <button type="button" class="btn-primary" id="btn-stamp-verdict">Stamp Verdict</button>
            </div>
          </div>
        `;
          const optContainer = this.modalLayer.querySelector("#verdict-options");
          VERDICT_OPTIONS.forEach((opt) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `verdict-option${state.selectedVerdict === opt.id ? " selected" : ""}`;
            btn.innerHTML = `
            <div class="verdict-option-title">${opt.title}</div>
            <div class="verdict-option-desc">${opt.description}</div>
          `;
            btn.addEventListener("click", () => this.controller.selectVerdictOption(opt.id));
            optContainer.appendChild(btn);
          });
          this.modalLayer.querySelector("#btn-cancel-verdict")?.addEventListener("click", () => this.controller.closeVerdictModal());
          this.modalLayer.querySelector("#btn-stamp-verdict")?.addEventListener("click", () => this.controller.submitVerdict());
        } else {
          const heading = state.verdictCorrect ? "Audit Complete: Hidden Sponsor Exposed!" : "Audit Logged \u2014 Review the Evidence!";
          const summary = state.verdictCorrect ? "Spot-on judgment! You proved Apex Land Group secretly paid $18,500 for this article, uncropped the hidden protest photo, and surfaced the missing park & traffic data before the town vote." : 'Close! Take another look at the Funding Trail and cropped photo: Apex Land Group secretly paid $18,500 for this story, making it "Misleading / Undisclosed Sponsor."';
          const badgesHtml = state.earnedBadges.length > 0 ? state.earnedBadges.map(
            (b) => `
                <span class="earned-badge" title="${b.description}">
                  <img src="assets/sprites/audit_badge.png" alt="" />
                  <span>${b.name}</span>
                </span>
              `
          ).join("") : '<span class="earned-badge"><span>Junior Auditor</span></span>';
          this.modalLayer.innerHTML = `
          <div class="modal-card" role="dialog" aria-modal="true">
            <div class="results-hero">
              <img src="assets/sprites/audit_badge.png" alt="Audit Seal" class="results-seal" />
              <div>
                <div class="modal-kicker">CASE 01 REPORT \u2022 FINAL SCORE: ${state.score}</div>
                <h3 class="modal-title" style="margin-bottom:0;">${heading}</h3>
              </div>
            </div>
            <p class="modal-body">${summary}</p>
            <div class="badges-row">${badgesHtml}</div>
            <div class="modal-tip">
              <strong>Takeaway for Real Life:</strong> Whenever you read a viral post, video, or local scoop, run the 5 Core Questions\u2014especially <em>Who paid for it?</em> and <em>What was left out?</em>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn-secondary" id="btn-review-dossier">Review Dossier</button>
              <button type="button" class="btn-primary" id="btn-play-again">Play Case Again</button>
            </div>
          </div>
        `;
          this.modalLayer.querySelector("#btn-review-dossier")?.addEventListener("click", () => this.controller.reviewDossier());
          this.modalLayer.querySelector("#btn-play-again")?.addEventListener("click", () => this.controller.resetCase());
        }
        return;
      }
      if (state.paused && !state.verdictSubmitted) {
        this.modalLayer.classList.remove("hidden");
        this.modalLayer.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true" style="max-width:420px;text-align:center;">
          <div class="modal-kicker">BROADCAST CLOCK PAUSED</div>
          <h3 class="modal-title">Take Your Time!</h3>
          <p class="modal-body">
            The Town Meeting countdown is paused. Ready to keep investigating the Greenfield Plaza dossier?
          </p>
          <div class="modal-actions" style="justify-content:center;">
            <button type="button" class="btn-primary" id="btn-resume-audit">Resume Audit</button>
          </div>
        </div>
      `;
        this.modalLayer.querySelector("#btn-resume-audit")?.addEventListener("click", () => this.controller.resume());
        return;
      }
      this.modalLayer.classList.add("hidden");
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new AudioController();
    const controller = new GameController(audio);
    const container = document.getElementById("game-container");
    const uiRoot = document.getElementById("ui-root");
    if (!container || !uiRoot) {
      throw new Error("Missing #game-container or #ui-root");
    }
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#1a1410",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [DeskScene]
    });
    phaserGame.events.once("ready", () => {
      const canvas = phaserGame.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    new DeskUI(uiRoot, controller, audio);
    let lastTime = performance.now();
    const tickLoop = (now) => {
      const dt = Math.min(0.25, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      controller.sim(dt);
      requestAnimationFrame(tickLoop);
    };
    requestAnimationFrame(tickLoop);
    window.addEventListener("keydown", (e) => {
      const snap = controller.getSnapshot();
      if (snap.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        controller.startAudit();
        return;
      }
      if (snap.screen !== "playing") return;
      if (snap.activeConcept && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
        e.preventDefault();
        controller.dismissConcept();
        return;
      }
      if (e.key === "h" || e.key === "H") {
        controller.triggerHint();
      } else if (e.key === "p" || e.key === "P") {
        controller.togglePause();
      } else if (e.key === "m" || e.key === "M") {
        audio.toggleMute();
      } else if (e.key === "Tab") {
        e.preventDefault();
        controller.setActiveTab(snap.activeTab === "article" ? "disclosure" : "article");
      }
    });
    window.game = {
      get state() {
        return controller.getSnapshot();
      },
      sim(seconds) {
        controller.sim(seconds);
      },
      pause() {
        controller.pause();
      },
      resume() {
        controller.resume();
      },
      startAudit() {
        controller.startAudit();
      },
      inspectClue(clueId) {
        controller.inspectClue(clueId);
      },
      selectDisclosure(entryId) {
        controller.selectDisclosure(entryId);
      },
      submitVerdict(verdictId) {
        controller.submitVerdict(verdictId);
      },
      resetCase() {
        controller.resetCase();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWFTdGdMSi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9kYXRhL2Nhc2UxLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2V2ZW50cy50cyIsICIuLi9zcmMvZ2FtZUNvbnRyb2xsZXIudHMiLCAiLi4vc3JjL3NjZW5lcy9EZXNrU2NlbmUudHMiLCAiLi4vc3JjL3VpL0Rlc2tVSS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBHYW1lQ29udHJvbGxlciB9IGZyb20gJy4vZ2FtZUNvbnRyb2xsZXInO1xuaW1wb3J0IHsgRGVza1NjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRGVza1NjZW5lJztcbmltcG9ydCB7IERlc2tVSSB9IGZyb20gJy4vdWkvRGVza1VJJztcbmltcG9ydCB0eXBlIHsgQ2x1ZUlkLCBWZXJkaWN0SWQgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgY2hlY2sgcmVqZWN0cyBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBBdWRpb0NvbnRyb2xsZXIoKTtcbiAgY29uc3QgY29udHJvbGxlciA9IG5ldyBHYW1lQ29udHJvbGxlcihhdWRpbyk7XG5cbiAgY29uc3QgY29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY29udGFpbmVyJyk7XG4gIGNvbnN0IHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290Jyk7XG4gIGlmICghY29udGFpbmVyIHx8ICF1aVJvb3QpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2dhbWUtY29udGFpbmVyIG9yICN1aS1yb290Jyk7XG4gIH1cblxuICBjb25zdCBwaGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6IGNvbnRhaW5lcixcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzFhMTQxMCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW0Rlc2tTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEd1YXJkIFdlYkdMIGNvbnRleHQgbG9zcyBjbGVhbmx5XG4gIHBoYXNlckdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IHBoYXNlckdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICBuZXcgRGVza1VJKHVpUm9vdCwgY29udHJvbGxlciwgYXVkaW8pO1xuXG4gIC8vIFJlYWwtdGltZSAxLXNlY29uZCBzaW11bGF0aW9uIHRpY2sgZHJpdmVuIGJ5IHJBRlxuICBsZXQgbGFzdFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgY29uc3QgdGlja0xvb3AgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMjUsIE1hdGgubWF4KDAsIChub3cgLSBsYXN0VGltZSkgLyAxMDAwKSk7XG4gICAgbGFzdFRpbWUgPSBub3c7XG4gICAgY29udHJvbGxlci5zaW0oZHQpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrTG9vcCk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrTG9vcCk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBkZXNrdG9wIGFjY2Vzc2liaWxpdHlcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGNvbnN0IHNuYXAgPSBjb250cm9sbGVyLmdldFNuYXBzaG90KCk7XG4gICAgaWYgKHNuYXAuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgY29udHJvbGxlci5zdGFydEF1ZGl0KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzbmFwLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBpZiAoc25hcC5hY3RpdmVDb25jZXB0ICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnIHx8IGUua2V5ID09PSAnRXNjYXBlJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGNvbnRyb2xsZXIuZGlzbWlzc0NvbmNlcHQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoZS5rZXkgPT09ICdoJyB8fCBlLmtleSA9PT0gJ0gnKSB7XG4gICAgICBjb250cm9sbGVyLnRyaWdnZXJIaW50KCk7XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3AnIHx8IGUua2V5ID09PSAnUCcpIHtcbiAgICAgIGNvbnRyb2xsZXIudG9nZ2xlUGF1c2UoKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdUYWInKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBjb250cm9sbGVyLnNldEFjdGl2ZVRhYihzbmFwLmFjdGl2ZVRhYiA9PT0gJ2FydGljbGUnID8gJ2Rpc2Nsb3N1cmUnIDogJ2FydGljbGUnKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGRlYnVnICYgcGxheXRlc3QgaGFuZGxlXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBjb250cm9sbGVyLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb250cm9sbGVyLnNpbShzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgY29udHJvbGxlci5wYXVzZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgY29udHJvbGxlci5yZXN1bWUoKTtcbiAgICB9LFxuICAgIHN0YXJ0QXVkaXQoKSB7XG4gICAgICBjb250cm9sbGVyLnN0YXJ0QXVkaXQoKTtcbiAgICB9LFxuICAgIGluc3BlY3RDbHVlKGNsdWVJZDogQ2x1ZUlkKSB7XG4gICAgICBjb250cm9sbGVyLmluc3BlY3RDbHVlKGNsdWVJZCk7XG4gICAgfSxcbiAgICBzZWxlY3REaXNjbG9zdXJlKGVudHJ5SWQ6IHN0cmluZykge1xuICAgICAgY29udHJvbGxlci5zZWxlY3REaXNjbG9zdXJlKGVudHJ5SWQpO1xuICAgIH0sXG4gICAgc3VibWl0VmVyZGljdCh2ZXJkaWN0SWQ6IFZlcmRpY3RJZCkge1xuICAgICAgY29udHJvbGxlci5zdWJtaXRWZXJkaWN0KHZlcmRpY3RJZCk7XG4gICAgfSxcbiAgICByZXNldENhc2UoKSB7XG4gICAgICBjb250cm9sbGVyLnJlc2V0Q2FzZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdwYXBlcidcbiAgfCAnZGlzY292ZXInXG4gIHwgJ2xpbmsnXG4gIHwgJ3N0YW1wJ1xuICB8ICd0aWNrJ1xuICB8ICdwb3B1cCdcbiAgfCAnY2xpY2snXG4gIHwgJ251ZGdlJ1xuICB8ICdmYW5mYXJlJztcblxuY29uc3QgQVVESU9fTUFOSUZFU1Q6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbmV3c3Jvb20ubXAzJyxcbiAgcGFwZXI6ICdhc3NldHMvYXVkaW8vc2Z4X3BhcGVyLndhdicsXG4gIGRpc2NvdmVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaXNjb3Zlci53YXYnLFxuICBsaW5rOiAnYXNzZXRzL2F1ZGlvL3NmeF9saW5rLndhdicsXG4gIHN0YW1wOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdGFtcC53YXYnLFxuICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gIHBvcHVwOiAnYXNzZXRzL2F1ZGlvL3NmeF9wb3B1cC53YXYnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgbnVkZ2U6ICdhc3NldHMvYXVkaW8vc2Z4X251ZGdlLndhdicsXG4gIGZhbmZhcmU6ICdhc3NldHMvYXVkaW8vc2Z4X2ZhbmZhcmUud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBBdWRpb0NvbnRyb2xsZXIge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd0cnV0aF9sZW5zX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyB1bmxvY2tBbmRTdGFydEJnbSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoQVVESU9fTUFOSUZFU1QpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVNmeChrZXk6IFNmeEtleSwgdm9sdW1lID0gMC43NSk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICB2b2lkIHRoaXMubWFuYWdlci5sb2FkKEFVRElPX01BTklGRVNUKS50aGVuKCgpID0+IHtcbiAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCB7IHZvbHVtZSB9KTtcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgdm9sdW1lIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIEF1ZGl0QmFkZ2VEZWYsXG4gIENsdWVEZWYsXG4gIENsdWVJZCxcbiAgRGlzY2xvc3VyZUVudHJ5LFxuICBNZWRpYVF1ZXN0aW9uRGVmLFxuICBUdXRvcmlhbFN0ZXAsXG4gIFZlcmRpY3RPcHRpb24sXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENBU0VfMV9EVVJBVElPTl9TRUNPTkRTID0gMTgwOyAvLyAzOjAwIGJlZm9yZSB0aGUgUHVibGljIFRvd24gTWVldGluZyBCcm9hZGNhc3RcblxuZXhwb3J0IGNvbnN0IE1FRElBX1FVRVNUSU9OUzogTWVkaWFRdWVzdGlvbkRlZltdID0gW1xuICB7XG4gICAgaWQ6ICdxMScsXG4gICAgbnVtYmVyOiAxLFxuICAgIHF1ZXN0aW9uOiAnV2hvIG1hZGUgdGhpcz8nLFxuICAgIGNsdWVJZDogJ2J5bGluZScsXG4gICAgc2hvcnRBbnN3ZXI6ICdXcml0dGVuIGJ5IGEgcGFpZCBQUiBjb25zdWx0YW50LCBub3QgYW4gaW5kZXBlbmRlbnQgcmVwb3J0ZXIuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncTInLFxuICAgIG51bWJlcjogMixcbiAgICBxdWVzdGlvbjogJ1dobyBwYWlkIGZvciBpdD8nLFxuICAgIGNsdWVJZDogJ3Nwb25zb3InLFxuICAgIHNob3J0QW5zd2VyOiAnQXBleCBMYW5kIEdyb3VwIHBhaWQgJDE4LDUwMCBmb3IgdGhpcyB1bmRpc2Nsb3NlZCBcIlNwb3RsaWdodFwiIHN0b3J5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3EzJyxcbiAgICBudW1iZXI6IDMsXG4gICAgcXVlc3Rpb246ICdXaGF0IGlzIHRoZSBwdXJwb3NlICYgdGFyZ2V0PycsXG4gICAgY2x1ZUlkOiAnaGVhZGxpbmUnLFxuICAgIHNob3J0QW5zd2VyOiAnUGVyc3VhZGUgbG9jYWwgZmFtaWxpZXMgYmVmb3JlIHRvbmlnaHRcdTIwMTlzIFRvd24gQ291bmNpbCB2b3RlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3E0JyxcbiAgICBudW1iZXI6IDQsXG4gICAgcXVlc3Rpb246ICdXaGF0IHRlY2huaXF1ZXMgcGVyc3VhZGU/JyxcbiAgICBjbHVlSWQ6ICdwaG90bycsXG4gICAgc2hvcnRBbnN3ZXI6ICdQaG90byBjcm9wcGluZyBoaWQgcHJvdGVzdGVycyBhbmQgYSBidWxsZG96ZXIgb24gdGhlIHJpZ2h0IHNpZGUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncTUnLFxuICAgIG51bWJlcjogNSxcbiAgICBxdWVzdGlvbjogJ1doYXQgd2FzIGxlZnQgb3V0PycsXG4gICAgY2x1ZUlkOiAnY291bnRlcmRhdGEnLFxuICAgIHNob3J0QW5zd2VyOiAnT21pdHRlZCBwYXJrIGxvc3MgKDEyIGFjcmVzKSwgKzM1JSBzY2hvb2wgdHJhZmZpYywgYW5kIDMgZGlzcGxhY2VkIHNob3BzLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ0FTRV8xX0NMVUVTOiBSZWNvcmQ8Q2x1ZUlkLCBDbHVlRGVmPiA9IHtcbiAgYnlsaW5lOiB7XG4gICAgaWQ6ICdieWxpbmUnLFxuICAgIGxhYmVsOiAnQnlsaW5lICYgQXV0aG9yJyxcbiAgICBxdWVzdGlvbklkOiAncTEnLFxuICAgIHJldmVhbE5vdGU6XG4gICAgICAnQXVkaXQgTm90ZTogRGVyZWsgVmFuY2UgaXMgbGlzdGVkIGFzIGEgXCJTcGVjaWFsIENvbnRyaWJ1dG9yXCJcdTIwMTRvdXIgbmV3c3Jvb20gcmVjb3JkcyBzaG93IGhlIGlzIGEgcHVibGljIHJlbGF0aW9ucyBjb25zdWx0YW50IGhpcmVkIGJ5IHJlYWwgZXN0YXRlIGRldmVsb3BlcnMsIG5vdCBhbiBpbmRlcGVuZGVudCBqb3VybmFsaXN0IScsXG4gICAgY29uY2VwdDoge1xuICAgICAgaWQ6ICdjb25jZXB0X2J5bGluZScsXG4gICAgICB0ZXJtOiAnQnlsaW5lICYgQXV0aG9yc2hpcCcsXG4gICAgICBxdWVzdGlvbkxhYmVsOiAnQ29yZSBRdWVzdGlvbiAjMTogV2hvIG1hZGUgdGhpcz8nLFxuICAgICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgICAnQSBieWxpbmUgdGVsbHMgeW91IHdobyB3cm90ZSBhIG5ld3Mgc3RvcnkuIENoZWNraW5nIHRoZSBhdXRob3JcdTIwMTlzIGpvYiBvciBiYWNrZ3JvdW5kIGhlbHBzIHlvdSBzcG90IGlmIHRoZXkgYXJlIGFuIGluZGVwZW5kZW50IHJlcG9ydGVyIG9yIHNvbWVvbmUgaGlyZWQgdG8gcHJvbW90ZSBhIHByb2R1Y3Qgb3IgcHJvamVjdC4nLFxuICAgICAgcmVhbFdvcmxkVGlwOlxuICAgICAgICAnQmVmb3JlIHRydXN0aW5nIGFuIGFydGljbGUgb3IgdmlkZW8sIHRhcCB0aGUgY3JlYXRvclx1MjAxOXMgbmFtZS4gQXNrOiBBcmUgdGhleSBhbiBpbmRlcGVuZGVudCBqb3VybmFsaXN0LCBhbiBleHBlcnQsIG9yIGEgcGFpZCBwcm9tb3Rlcj8nLFxuICAgIH0sXG4gICAgcG9pbnRzOiAyMDAsXG4gIH0sXG4gIHNwb25zb3I6IHtcbiAgICBpZDogJ3Nwb25zb3InLFxuICAgIGxhYmVsOiAnSGlkZGVuIFNwb25zb3JzaGlwJyxcbiAgICBxdWVzdGlvbklkOiAncTInLFxuICAgIHJlcXVpcmVzQ3Jvc3NSZWZlcmVuY2U6IHRydWUsXG4gICAgcmV2ZWFsTm90ZTpcbiAgICAgICdGdW5kaW5nIFRyYWlsIExpbmtlZCEgXCJPYWtyaWRnZSBDaXZpYyBQYXJ0bmVyc1wiIGlzIGZ1bmRlZCBieSAkMTgsNTAwIGZyb20gQXBleCBMYW5kIEdyb3VwXHUyMDE0dGhlIGV4YWN0IHJlYWwgZXN0YXRlIGRldmVsb3BlciBidWlsZGluZyBHcmVlbmZpZWxkIFBsYXphLicsXG4gICAgY29uY2VwdDoge1xuICAgICAgaWQ6ICdjb25jZXB0X3Nwb25zb3InLFxuICAgICAgdGVybTogJ1VuZGlzY2xvc2VkIFNwb25zb3IgJiBGdW5kaW5nIFRyYWlsJyxcbiAgICAgIHF1ZXN0aW9uTGFiZWw6ICdDb3JlIFF1ZXN0aW9uICMyOiBXaG8gcGFpZCBmb3IgaXQ/JyxcbiAgICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICAgJ1NvbWV0aW1lcyBhbiBhZHZlcnRpc2VtZW50IGlzIGRyZXNzZWQgdXAgdG8gbG9vayBsaWtlIGEgcmVndWxhciBuZXdzIGFydGljbGUgKGNhbGxlZCBcInNwb25zb3JlZCBjb250ZW50XCIpLiBXaGVuIHRoZSByZWFsIHBheWVyIGhpZGVzIGJlaGluZCBhIGZyaWVuZGx5LXNvdW5kaW5nIGdyb3VwIG5hbWUsIHJlYWRlcnMgYXJlIG1pc2xlZC4nLFxuICAgICAgcmVhbFdvcmxkVGlwOlxuICAgICAgICAnTG9vayBmb3Igc21hbGwgbGFiZWxzIGxpa2UgXCJQYXJ0bmVyIENvbnRlbnQsXCIgXCJQcmVzZW50ZWQgQnksXCIgb3IgXCJQcm9tb3RlZCxcIiBhbmQgdHJhY2Ugd2hvIGFjdHVhbGx5IGZ1bmRzIHRoZSBncm91cCEnLFxuICAgIH0sXG4gICAgcG9pbnRzOiAzMDAsXG4gIH0sXG4gIGhlYWRsaW5lOiB7XG4gICAgaWQ6ICdoZWFkbGluZScsXG4gICAgbGFiZWw6ICdIZWFkbGluZSAmIEZyYW1pbmcnLFxuICAgIHF1ZXN0aW9uSWQ6ICdxMycsXG4gICAgcmV2ZWFsTm90ZTpcbiAgICAgICdGcmFtaW5nIENoZWNrOiBDYWxsaW5nIHRoZSBwcm9qZWN0IFwiQSBXaW4gZm9yIEV2ZXJ5b25lIVwiIHJpZ2h0IGJlZm9yZSB0b25pZ2h0XHUyMDE5cyBUb3duIENvdW5jaWwgdm90ZSB1c2VzIGxvYWRlZCBsYW5ndWFnZSB0byBzdGVlciB1bmRlY2lkZWQgcGFyZW50cyBhbmQgaG9tZW93bmVycy4nLFxuICAgIGNvbmNlcHQ6IHtcbiAgICAgIGlkOiAnY29uY2VwdF9mcmFtaW5nJyxcbiAgICAgIHRlcm06ICdQdXJwb3NlLCBUYXJnZXQgQXVkaWVuY2UgJiBMb2FkZWQgTGFuZ3VhZ2UnLFxuICAgICAgcXVlc3Rpb25MYWJlbDogJ0NvcmUgUXVlc3Rpb24gIzM6IFdoYXQgaXMgdGhlIHB1cnBvc2UgJiB3aG8gaXMgdGhlIHRhcmdldD8nLFxuICAgICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgICAnSGVhZGxpbmVzIGFyZSB3cml0dGVuIHRvIGdyYWIgYXR0ZW50aW9uIGFuZCBzZXQgYSBtb29kLiBcIkxvYWRlZCBsYW5ndWFnZVwiIHVzZXMgYmlnIGVtb3Rpb25hbCBjbGFpbXMgKFwiQSBXaW4gZm9yIEV2ZXJ5b25lIVwiKSBpbnN0ZWFkIG9mIG5ldXRyYWwgZmFjdHMgdG8gcHVzaCBhIHNwZWNpZmljIGF1ZGllbmNlIHRvIGFncmVlLicsXG4gICAgICByZWFsV29ybGRUaXA6XG4gICAgICAgICdBc2sgeW91cnNlbGY6IElzIHRoaXMgaGVhZGxpbmUgdHJ5aW5nIHRvIGluZm9ybSBtZSBjYWxtbHksIG9yIHB1c2ggbWUgdG8gZmVlbCBleGNpdGVkLCBhbmdyeSwgb3IgcnVzaGVkIGludG8gYSBkZWNpc2lvbj8nLFxuICAgIH0sXG4gICAgcG9pbnRzOiAyMDAsXG4gIH0sXG4gIHBob3RvOiB7XG4gICAgaWQ6ICdwaG90bycsXG4gICAgbGFiZWw6ICdDcm9wcGVkIFBob3RvIENvbnRleHQnLFxuICAgIHF1ZXN0aW9uSWQ6ICdxNCcsXG4gICAgcmV2ZWFsTm90ZTpcbiAgICAgICdQaG90byBVbmNyb3BwZWQhIFRoZSBvcmlnaW5hbCB3aWRlIHNob3QgcmV2ZWFscyBkb3plbnMgb2YgbG9jYWwgcmVzaWRlbnRzIGhvbGRpbmcgXCJTQVZFIE9VUiBQQVJLXCIgYW5kIFwiVE9PIE1VQ0ggVFJBRkZJQ1wiIHNpZ25zIHJpZ2h0IGJlc2lkZSBhIHllbGxvdyBidWxsZG96ZXIuJyxcbiAgICBjb25jZXB0OiB7XG4gICAgICBpZDogJ2NvbmNlcHRfY3JvcHBpbmcnLFxuICAgICAgdGVybTogJ1Bob3RvIENyb3BwaW5nICYgVmlzdWFsIEZyYW1pbmcnLFxuICAgICAgcXVlc3Rpb25MYWJlbDogJ0NvcmUgUXVlc3Rpb24gIzQ6IFdoYXQgdGVjaG5pcXVlcyBhcmUgdXNlZCB0byBwZXJzdWFkZT8nLFxuICAgICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgICAnQ3JvcHBpbmcgY3V0cyBvZmYgdGhlIGVkZ2VzIG9mIGEgcGhvdG8uIEJ5IGN1dHRpbmcgb3V0IHByb3Rlc3RlcnMgb3IgY29uc3RydWN0aW9uIGVxdWlwbWVudCwgYSBzaW5nbGUgcGhvdG9ncmFwaCBjYW4gbWFrZSBhIGNvbnRyb3ZlcnNpYWwgZXZlbnQgbG9vayBjYWxtIGFuZCBwb3B1bGFyLicsXG4gICAgICByZWFsV29ybGRUaXA6XG4gICAgICAgICdSZW1lbWJlciB0aGF0IGV2ZXJ5IHBob3RvIHNob3dzIG9ubHkgd2hhdCBmaXRzIGluc2lkZSB0aGUgY2FtZXJhIGZyYW1lLiBBbHdheXMgd29uZGVyOiBXaGF0IG1pZ2h0IGJlIHN0YW5kaW5nIGp1c3Qgb3V0c2lkZSB0aGUgZWRnZXM/JyxcbiAgICB9LFxuICAgIHBvaW50czogMjUwLFxuICB9LFxuICBjb3VudGVyZGF0YToge1xuICAgIGlkOiAnY291bnRlcmRhdGEnLFxuICAgIGxhYmVsOiAnT21pdHRlZCBDb3VudGVyLURhdGEnLFxuICAgIHF1ZXN0aW9uSWQ6ICdxNScsXG4gICAgcmV2ZWFsTm90ZTpcbiAgICAgICdNaXNzaW5nIERhdGEgRm91bmQhIFRoZSBvZmZpY2lhbCBUb3duIFBsYW5uaW5nIFJlcG9ydCB3YXJucyB0aGUgcGxhemEgcmVtb3ZlcyAxMiBhY3JlcyBvZiBXaWxsb3cgQ3JlZWsgUGFyaywgYWRkcyArMzUlIHJ1c2gtaG91ciB0cmFmZmljIG5lYXIgT2FrcmlkZ2UgTWlkZGxlIFNjaG9vbCwgYW5kIGRpc3BsYWNlcyAzIGZhbWlseSBzaG9wcy4nLFxuICAgIGNvbmNlcHQ6IHtcbiAgICAgIGlkOiAnY29uY2VwdF9vbWl0dGVkJyxcbiAgICAgIHRlcm06ICdPbWl0dGVkIENvdW50ZXItRGF0YSAoQ2hlcnJ5LVBpY2tpbmcpJyxcbiAgICAgIHF1ZXN0aW9uTGFiZWw6ICdDb3JlIFF1ZXN0aW9uICM1OiBXaGF0IHdhcyBsZWZ0IG91dD8nLFxuICAgICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgICAnQ2hlcnJ5LXBpY2tpbmcgbWVhbnMgc2hhcmluZyBvbmx5IHRoZSBudW1iZXJzIHRoYXQgc291bmQgZ29vZCAoXCI0MCBuZXcgam9icyFcIikgd2hpbGUgbGVhdmluZyBvdXQgaW1wb3J0YW50IGRvd25zaWRlcyBvciBvcHBvc2luZyB2aWV3cG9pbnRzLicsXG4gICAgICByZWFsV29ybGRUaXA6XG4gICAgICAgICdXaGVuIGEgcG9zdCBoaWdobGlnaHRzIG9uZSBleGNpdGluZyBzdGF0aXN0aWMsIGFzazogV2hhdCBjb3N0cywgdHJhZGUtb2Zmcywgb3Igb3RoZXIgdm9pY2VzIGFyZSBtaXNzaW5nIGZyb20gdGhpcyBzdG9yeT8nLFxuICAgIH0sXG4gICAgcG9pbnRzOiAyNTAsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgRElTQ0xPU1VSRV9FTlRSSUVTOiBEaXNjbG9zdXJlRW50cnlbXSA9IFtcbiAge1xuICAgIGlkOiAnZGlzY191dGlsaXRpZXMnLFxuICAgIGRhdGU6ICdPY3QgMDQnLFxuICAgIGFtb3VudDogJyQ0LDIwMCcsXG4gICAgZnJvbTogJ0FwZXggTGFuZCBHcm91cCcsXG4gICAgdG86ICdPYWtyaWRnZSBXYXRlciAmIFBvd2VyJyxcbiAgICBtZW1vOiAnU3RhbmRhcmQgc2l0ZS1zdXJ2ZXkgcGVybWl0IGZlZSBmb3IgUGFyY2VsIDE0Qi4nLFxuICAgIGlzU3BvbnNvck1hdGNoOiBmYWxzZSxcbiAgICBtYXRjaEZlZWRiYWNrOlxuICAgICAgJ1RoYXQgaXMgYSBub3JtYWwgdXRpbGl0eSBwZXJtaXQgZmVlXHUyMDE0a2VlcCBjaGVja2luZyBmb3IgYSBwYXltZW50IGxpbmtlZCB0byB0aGUgbmV3c3BhcGVyIG9yIFwiQ2l2aWMgUGFydG5lcnNcIiEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkaXNjX3Nwb25zb3JzaGlwJyxcbiAgICBkYXRlOiAnT2N0IDE4JyxcbiAgICBhbW91bnQ6ICckMTgsNTAwJyxcbiAgICBmcm9tOiAnQXBleCBMYW5kIEdyb3VwICh2aWEgT2FrcmlkZ2UgQ2l2aWMgUGFydG5lcnMpJyxcbiAgICB0bzogJ1RoZSBPYWtyaWRnZSBEYWlseSBcdTIwMTQgQWQgRGVzaycsXG4gICAgbWVtbzogJ1wiQ2l2aWMgU3BvdGxpZ2h0XCIgZnJvbnQtcGFnZSBmZWF0dXJlIHBhY2thZ2UgZm9yIEdyZWVuZmllbGQgUGxhemEgcHJpb3IgdG8gVG93biBDb3VuY2lsIHZvdGUuJyxcbiAgICBpc1Nwb25zb3JNYXRjaDogdHJ1ZSxcbiAgICBtYXRjaEZlZWRiYWNrOlxuICAgICAgJ0RpcmVjdCBtYXRjaCEgQXBleCBMYW5kIEdyb3VwIHNlY3JldGx5IHBhaWQgJDE4LDUwMCB0aHJvdWdoIFwiT2FrcmlkZ2UgQ2l2aWMgUGFydG5lcnNcIiB0byBydW4gdGhpcyBnbG93aW5nIHN0b3J5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Rpc2NfcHJfcmV0YWluZXInLFxuICAgIGRhdGU6ICdPY3QgMTInLFxuICAgIGFtb3VudDogJyQzLDgwMCcsXG4gICAgZnJvbTogJ0FwZXggTGFuZCBHcm91cCcsXG4gICAgdG86ICdEZXJlayBWYW5jZSBDb21tdW5pY2F0aW9ucyBMTEMnLFxuICAgIG1lbW86ICdDb3B5d3JpdGluZyAmIGNvbW11bml0eSBvdXRyZWFjaCBhcnRpY2xlcyBmb3IgR3JlZW5maWVsZCBQbGF6YSBjYW1wYWlnbi4nLFxuICAgIGlzU3BvbnNvck1hdGNoOiBmYWxzZSxcbiAgICBpc0J5bGluZUJvbnVzOiB0cnVlLFxuICAgIG1hdGNoRmVlZGJhY2s6XG4gICAgICAnR3JlYXQgZXllISBUaGF0IGNvbmZpcm1zIGF1dGhvciBEZXJlayBWYW5jZSB3YXMgb24gQXBleFx1MjAxOXMgcGF5cm9sbFx1MjAxNG5vdyBjbGljayB0aGUgJDE4LDUwMCBuZXdzcGFwZXIgcGF5bWVudCB0byBsaW5rIHRoZSBTcG9uc29yc2hpcCB0YWchJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZGlzY19jYXRlcmluZycsXG4gICAgZGF0ZTogJ09jdCAyMCcsXG4gICAgYW1vdW50OiAnJDk1MCcsXG4gICAgZnJvbTogJ0FwZXggTGFuZCBHcm91cCcsXG4gICAgdG86ICdNYXBsZSBTdHJlZXQgQmFrZXJ5JyxcbiAgICBtZW1vOiAnQ29mZmVlIGFuZCBwYXN0cmllcyBmb3IgcmliYm9uLWN1dHRpbmcgcGhvdG8gb3Bwb3J0dW5pdHkuJyxcbiAgICBpc1Nwb25zb3JNYXRjaDogZmFsc2UsXG4gICAgbWF0Y2hGZWVkYmFjazpcbiAgICAgICdUaGF0IGlzIGp1c3QgY2F0ZXJpbmcgZm9yIHRoZSBwaG90byBzaG9vdFx1MjAxNGxvb2sgZm9yIGEgcGF5bWVudCBtYWRlIGRpcmVjdGx5IHRvIFRoZSBPYWtyaWRnZSBEYWlseSEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFZFUkRJQ1RfT1BUSU9OUzogVmVyZGljdE9wdGlvbltdID0gW1xuICB7XG4gICAgaWQ6ICd0cmFuc3BhcmVudCcsXG4gICAgdGl0bGU6ICdUcmFuc3BhcmVudCAmIEJhbGFuY2VkJyxcbiAgICBkZXNjcmlwdGlvbjogJ0luZGVwZW5kZW50IHJlcG9ydGluZyB3aXRoIGNsZWFyIHNvdXJjZXMsIGZ1bGwgY29udGV4dCwgYW5kIG5vIGhpZGRlbiBmdW5kaW5nLicsXG4gICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbmVlZHNfY29udGV4dCcsXG4gICAgdGl0bGU6ICdOZWVkcyBNaW5vciBDb250ZXh0JyxcbiAgICBkZXNjcmlwdGlvbjogJ01vc3RseSBpbmRlcGVuZGVudCBuZXdzLCBqdXN0IG1pc3Npbmcgb25lIG9yIHR3byBtaW5vciBkZXRhaWxzLicsXG4gICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWlzbGVhZGluZ19zcG9uc29yZWQnLFxuICAgIHRpdGxlOiAnTWlzbGVhZGluZyAvIFVuZGlzY2xvc2VkIFNwb25zb3InLFxuICAgIGRlc2NyaXB0aW9uOiAnUGFpZCBkZXZlbG9wZXIgcHJvbW90aW9uIGRpc2d1aXNlZCBhcyBuZXdzXHUyMDE0Y3JvcHBlZCBwaG90bywgbG9hZGVkIGhlYWRsaW5lLCBhbmQgbWlzc2luZyBjb3VudGVyLWRhdGEuJyxcbiAgICBpc0NvcnJlY3Q6IHRydWUsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6ICdzdGVwX2J5bGluZScsXG4gICAgdGFnOiAnU3RlcCAxIG9mIDQnLFxuICAgIG1lc3NhZ2U6XG4gICAgICAnV2VsY29tZSwgQXVkaXRvciEgQ2xpY2sgb3IgdGFwIHRoZSBnbG93aW5nIEJZTElORSAoXCJCeSBEZXJlayBWYW5jZVwiKSB0byBjaGVjayBRdWVzdGlvbiAjMTogV2hvIG1hZGUgdGhpcz8nLFxuICAgIHRhcmdldENsdWU6ICdieWxpbmUnLFxuICAgIHRhcmdldFRhYjogJ2FydGljbGUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdGVwX3Nwb25zb3InLFxuICAgIHRhZzogJ1N0ZXAgMiBvZiA0JyxcbiAgICBtZXNzYWdlOlxuICAgICAgJ0dyZWF0IGZpbmQhIE5vdyB0YXAgdGhlIFNQT05TT1JTSElQIHRhZyAoXCJQcmVzZW50ZWQgYnkgT2FrcmlkZ2UgQ2l2aWMgUGFydG5lcnNcIikgdG8gdHJhY2Ugd2hvIHBhaWQgZm9yIHRoaXMgc3RvcnkuJyxcbiAgICB0YXJnZXRDbHVlOiAnc3BvbnNvcicsXG4gICAgdGFyZ2V0VGFiOiAnYXJ0aWNsZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZXBfY3Jvc3NyZWYnLFxuICAgIHRhZzogJ1N0ZXAgMyBvZiA0JyxcbiAgICBtZXNzYWdlOlxuICAgICAgJ1N3aXRjaCB0byB0aGUgXCJGaW5hbmNpYWwgRGlzY2xvc3VyZVwiIHRhYiBhbmQgY2xpY2sgdGhlIG1hdGNoaW5nIHBheW1lbnQgdG8gVGhlIE9ha3JpZGdlIERhaWx5IHRvIHByb3ZlIHRoZSBGdW5kaW5nIFRyYWlsIScsXG4gICAgdGFyZ2V0VGFiOiAnZGlzY2xvc3VyZScsXG4gICAgdGFyZ2V0RGlzY2xvc3VyZUlkOiAnZGlzY19zcG9uc29yc2hpcCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZXBfaW5kZXBlbmRlbnQnLFxuICAgIHRhZzogJ1N0ZXAgNCBvZiA0JyxcbiAgICBtZXNzYWdlOlxuICAgICAgJ1lvdVx1MjAxOXZlIGdvdCB0aGUgaGFuZyBvZiBpdCEgSW5zcGVjdCB0aGUgSGVhZGxpbmUsIENyb3BwZWQgUGhvdG8sIGFuZCBKb2IgU3RhdHMgYm94IGJlZm9yZSB0aGUgVG93biBNZWV0aW5nIGNsb2NrIGhpdHMgMDowMCwgdGhlbiBzdWJtaXQgeW91ciBWZXJkaWN0IScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQVVESVRfQkFER0VTOiBSZWNvcmQ8c3RyaW5nLCBBdWRpdEJhZGdlRGVmPiA9IHtcbiAgZnVuZGluZzoge1xuICAgIGlkOiAnZnVuZGluZycsXG4gICAgbmFtZTogJ0Z1bmRpbmcgVHJhaWwgU2xldXRoJyxcbiAgICBkZXNjcmlwdGlvbjogJ0Nyb3NzLXJlZmVyZW5jZWQgZmluYW5jaWFsIGRpc2Nsb3N1cmVzIHRvIHVuY292ZXIgYW4gdW5kaXNjbG9zZWQgc3BvbnNvci4nLFxuICB9LFxuICBmcmFtZXI6IHtcbiAgICBpZDogJ2ZyYW1lcicsXG4gICAgbmFtZTogJ0ZyYW1lIEJyZWFrZXInLFxuICAgIGRlc2NyaXB0aW9uOiAnVW5jcm9wcGVkIHRoZSBuZXdzIHBob3RvZ3JhcGggdG8gcmV2ZWFsIGhpZGRlbiBjb21tdW5pdHkgY29udGV4dC4nLFxuICB9LFxuICBtaXNzaW5nX2RhdGE6IHtcbiAgICBpZDogJ21pc3NpbmdfZGF0YScsXG4gICAgbmFtZTogJ01pc3NpbmctRGF0YSBEZXRlY3RpdmUnLFxuICAgIGRlc2NyaXB0aW9uOiAnU3BvdHRlZCBjaGVycnktcGlja2VkIGpvYiBzdGF0cyBhbmQgdW5jb3ZlcmVkIG9taXR0ZWQgaW1wYWN0IGRhdGEuJyxcbiAgfSxcbiAgZml2ZV9xdWVzdGlvbnM6IHtcbiAgICBpZDogJ2ZpdmVfcXVlc3Rpb25zJyxcbiAgICBuYW1lOiAnNS1RdWVzdGlvbiBNYXN0ZXInLFxuICAgIGRlc2NyaXB0aW9uOiAnQW5zd2VyZWQgYWxsIDUgQ29yZSBNZWRpYSBMaXRlcmFjeSBRdWVzdGlvbnMgYmVmb3JlIGJyb2FkY2FzdCEnLFxuICB9LFxufTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGVTbmFwc2hvdCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFB1bHNlRnhQYXlsb2FkIHtcbiAgeD86IG51bWJlcjtcbiAgeT86IG51bWJlcjtcbiAgY29sb3I/OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgRmxhc2hGeFBheWxvYWQge1xuICBjb2xvcj86IG51bWJlcjtcbiAgYWxwaGE/OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZUV2ZW50cyB7XG4gICdzdGF0ZTpjaGFuZ2VkJzogKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4gdm9pZDtcbiAgJ2Z4OnB1bHNlJzogKHBheWxvYWQ6IFB1bHNlRnhQYXlsb2FkKSA9PiB2b2lkO1xuICAnZng6Zmxhc2gnOiAocGF5bG9hZDogRmxhc2hGeFBheWxvYWQpID0+IHZvaWQ7XG4gICdmeDpjZWxlYnJhdGUnOiAoKSA9PiB2b2lkO1xuICAndWk6dG9hc3QnOiAobWVzc2FnZTogc3RyaW5nKSA9PiB2b2lkO1xuICAncG9pbnRlcjpsZW5zJzogKHBvczogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9KSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY29uc3QgYnVzID0gbmV3IEV2ZW50RW1pdHRlcjxHYW1lRXZlbnRzPigpO1xuIiwgImltcG9ydCB7XG4gIEFVRElUX0JBREdFUyxcbiAgQ0FTRV8xX0NMVUVTLFxuICBDQVNFXzFfRFVSQVRJT05fU0VDT05EUyxcbiAgRElTQ0xPU1VSRV9FTlRSSUVTLFxuICBUVVRPUklBTF9TVEVQUyxcbiAgVkVSRElDVF9PUFRJT05TLFxufSBmcm9tICcuL2RhdGEvY2FzZTEnO1xuaW1wb3J0IHsgYnVzIH0gZnJvbSAnLi9ldmVudHMnO1xuaW1wb3J0IHR5cGUgeyBBdWRpb0NvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB0eXBlIHtcbiAgQXVkaXRCYWRnZURlZixcbiAgQ2x1ZUlkLFxuICBDb25jZXB0Q2FyZERlZixcbiAgRG9zc2llclRhYixcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFZlcmRpY3RJZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBHYW1lQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSAzO1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmcgPSBDQVNFXzFfRFVSQVRJT05fU0VDT05EUztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhY3RpdmVUYWI6IERvc3NpZXJUYWIgPSAnYXJ0aWNsZSc7XG4gIHByaXZhdGUgZm91bmRDbHVlcyA9IG5ldyBTZXQ8Q2x1ZUlkPigpO1xuICBwcml2YXRlIHNwb25zb3JTdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgc3BvbnNvckxpbmtlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJvbnVzQnlsaW5lTWF0Y2hlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgdHV0b3JpYWxBY3RpdmUgPSB0cnVlO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVDb25jZXB0OiBDb25jZXB0Q2FyZERlZiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlZW5Db25jZXB0cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gIHByaXZhdGUgdmVyZGljdE1vZGFsT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIHNlbGVjdGVkVmVyZGljdDogVmVyZGljdElkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdmVyZGljdFN1Ym1pdHRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHZlcmRpY3RDb3JyZWN0ID0gZmFsc2U7XG4gIHByaXZhdGUgZWFybmVkQmFkZ2VzOiBBdWRpdEJhZGdlRGVmW10gPSBbXTtcblxuICBwcml2YXRlIGhpbnRlZENsdWU6IENsdWVJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhpbnRlZERpc2Nsb3N1cmVJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFRpY2tXaG9sZVNlY29uZCA9IENBU0VfMV9EVVJBVElPTl9TRUNPTkRTO1xuICBwcml2YXRlIHBvaW50ZXJYID0gNjQwO1xuICBwcml2YXRlIHBvaW50ZXJZID0gMzYwO1xuXG4gIGNvbnN0cnVjdG9yKHByaXZhdGUgYXVkaW86IEF1ZGlvQ29udHJvbGxlcikge31cblxuICBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgdGltZVJlbWFpbmluZzogTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHRoaXMudGltZVJlbWFpbmluZykpLFxuICAgICAgcGF1c2VkOiB0aGlzLnBhdXNlZCxcbiAgICAgIGFjdGl2ZVRhYjogdGhpcy5hY3RpdmVUYWIsXG4gICAgICBmb3VuZENsdWVzOiBBcnJheS5mcm9tKHRoaXMuZm91bmRDbHVlcyksXG4gICAgICBzcG9uc29yU3RhcnRlZDogdGhpcy5zcG9uc29yU3RhcnRlZCxcbiAgICAgIHNwb25zb3JMaW5rZWQ6IHRoaXMuc3BvbnNvckxpbmtlZCxcbiAgICAgIHR1dG9yaWFsU3RlcEluZGV4OiB0aGlzLnR1dG9yaWFsU3RlcEluZGV4LFxuICAgICAgdHV0b3JpYWxBY3RpdmU6IHRoaXMudHV0b3JpYWxBY3RpdmUsXG4gICAgICBhY3RpdmVDb25jZXB0OiB0aGlzLmFjdGl2ZUNvbmNlcHQsXG4gICAgICB2ZXJkaWN0TW9kYWxPcGVuOiB0aGlzLnZlcmRpY3RNb2RhbE9wZW4sXG4gICAgICBzZWxlY3RlZFZlcmRpY3Q6IHRoaXMuc2VsZWN0ZWRWZXJkaWN0LFxuICAgICAgdmVyZGljdFN1Ym1pdHRlZDogdGhpcy52ZXJkaWN0U3VibWl0dGVkLFxuICAgICAgdmVyZGljdENvcnJlY3Q6IHRoaXMudmVyZGljdENvcnJlY3QsXG4gICAgICBlYXJuZWRCYWRnZXM6IFsuLi50aGlzLmVhcm5lZEJhZGdlc10sXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJYKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJZKSxcbiAgICAgICAgY2x1ZXNGb3VuZDogdGhpcy5mb3VuZENsdWVzLnNpemUsXG4gICAgICAgIHRvdGFsQ2x1ZXM6IE9iamVjdC5rZXlzKENBU0VfMV9DTFVFUykubGVuZ3RoLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgZ2V0SGludFN0YXRlKCk6IHsgY2x1ZTogQ2x1ZUlkIHwgbnVsbDsgZGlzY2xvc3VyZUlkOiBzdHJpbmcgfCBudWxsIH0ge1xuICAgIHJldHVybiB7XG4gICAgICBjbHVlOiB0aGlzLmhpbnRlZENsdWUsXG4gICAgICBkaXNjbG9zdXJlSWQ6IHRoaXMuaGludGVkRGlzY2xvc3VyZUlkLFxuICAgIH07XG4gIH1cblxuICBzZXRQb2ludGVyKHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wb2ludGVyWCA9IHg7XG4gICAgdGhpcy5wb2ludGVyWSA9IHk7XG4gICAgYnVzLmVtaXQoJ3BvaW50ZXI6bGVucycsIHsgeCwgeSB9KTtcbiAgfVxuXG4gIHN0YXJ0QXVkaXQoKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwYXBlcicsIDAuOCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gQ0FTRV8xX0RVUkFUSU9OX1NFQ09ORFM7XG4gICAgdGhpcy5sYXN0VGlja1dob2xlU2Vjb25kID0gQ0FTRV8xX0RVUkFUSU9OX1NFQ09ORFM7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmFjdGl2ZVRhYiA9ICdhcnRpY2xlJztcbiAgICB0aGlzLmZvdW5kQ2x1ZXMuY2xlYXIoKTtcbiAgICB0aGlzLnNwb25zb3JTdGFydGVkID0gZmFsc2U7XG4gICAgdGhpcy5zcG9uc29yTGlua2VkID0gZmFsc2U7XG4gICAgdGhpcy5ib251c0J5bGluZU1hdGNoZWQgPSBmYWxzZTtcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID0gMDtcbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHQgPSBudWxsO1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmNsZWFyKCk7XG4gICAgdGhpcy52ZXJkaWN0TW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5zZWxlY3RlZFZlcmRpY3QgPSBudWxsO1xuICAgIHRoaXMudmVyZGljdFN1Ym1pdHRlZCA9IGZhbHNlO1xuICAgIHRoaXMudmVyZGljdENvcnJlY3QgPSBmYWxzZTtcbiAgICB0aGlzLmVhcm5lZEJhZGdlcyA9IFtdO1xuICAgIHRoaXMuaGludGVkQ2x1ZSA9IG51bGw7XG4gICAgdGhpcy5oaW50ZWREaXNjbG9zdXJlSWQgPSBudWxsO1xuICAgIGJ1cy5lbWl0KCdmeDpmbGFzaCcsIHsgY29sb3I6IDB4ZmRlMDQ3LCBhbHBoYTogMC4xNCB9KTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcmVzZXRDYXNlKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRBdWRpdCgpO1xuICB9XG5cbiAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChzZWNvbmRzIDw9IDApIHJldHVybjtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnBhdXNlZCB8fCB0aGlzLmFjdGl2ZUNvbmNlcHQgfHwgdGhpcy52ZXJkaWN0TW9kYWxPcGVuIHx8IHRoaXMudmVyZGljdFN1Ym1pdHRlZCkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMudGltZVJlbWFpbmluZyAtIHNlY29uZHMpO1xuICAgIGNvbnN0IHdob2xlU2VjID0gTWF0aC5jZWlsKHRoaXMudGltZVJlbWFpbmluZyk7XG4gICAgaWYgKHdob2xlU2VjICE9PSB0aGlzLmxhc3RUaWNrV2hvbGVTZWNvbmQpIHtcbiAgICAgIHRoaXMubGFzdFRpY2tXaG9sZVNlY29uZCA9IHdob2xlU2VjO1xuICAgICAgaWYgKHdob2xlU2VjIDw9IDMwICYmIHdob2xlU2VjID4gMCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpY2snLCAwLjQ1KTtcbiAgICAgIH1cbiAgICAgIGlmICh3aG9sZVNlYyA9PT0gMCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BvcHVwJywgMC43KTtcbiAgICAgICAgdGhpcy52ZXJkaWN0TW9kYWxPcGVuID0gdHJ1ZTtcbiAgICAgICAgYnVzLmVtaXQoXG4gICAgICAgICAgJ3VpOnRvYXN0JyxcbiAgICAgICAgICAnVG93biBNZWV0aW5nIEJyb2FkY2FzdCBpcyBzdGFydGluZyEgU3VibWl0IHlvdXIgQXVkaXQgVmVyZGljdCBub3cuJ1xuICAgICAgICApO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9XG4gIH1cblxuICB0b2dnbGVQYXVzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMucGF1c2VkID0gIXRoaXMucGF1c2VkO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCAwLjY1KTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcGF1c2UoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICByZXN1bWUoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgMC42KTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgc2V0QWN0aXZlVGFiKHRhYjogRG9zc2llclRhYik6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZVRhYiA9PT0gdGFiKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVUYWIgPSB0YWI7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwYXBlcicsIDAuNzUpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBkaXNtaXNzQ29uY2VwdCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlQ29uY2VwdCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IG51bGw7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIDAuNjUpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBpbnNwZWN0Q2x1ZShjbHVlSWQ6IENsdWVJZCwgY2xpZW50WD86IG51bWJlciwgY2xpZW50WT86IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgY2x1ZSA9IENBU0VfMV9DTFVFU1tjbHVlSWRdO1xuICAgIGlmICghY2x1ZSkgcmV0dXJuO1xuXG4gICAgdGhpcy5oaW50ZWRDbHVlID0gbnVsbDtcbiAgICBjb25zdCBmeFggPSBjbGllbnRYID8/IHRoaXMucG9pbnRlclg7XG4gICAgY29uc3QgZnhZID0gY2xpZW50WSA/PyB0aGlzLnBvaW50ZXJZO1xuXG4gICAgLy8gU3BlY2lhbCAyLXN0ZXAgZmxvdyBmb3IgVW5kaXNjbG9zZWQgU3BvbnNvciBjcm9zcy1yZWZlcmVuY2VcbiAgICBpZiAoY2x1ZUlkID09PSAnc3BvbnNvcicgJiYgIXRoaXMuc3BvbnNvckxpbmtlZCkge1xuICAgICAgdGhpcy5zcG9uc29yU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2Rpc2NvdmVyJywgMC44KTtcbiAgICAgIGJ1cy5lbWl0KCdmeDpwdWxzZScsIHsgeDogZnhYLCB5OiBmeFksIGNvbG9yOiAweGVhYjMwOCB9KTtcbiAgICAgIGJ1cy5lbWl0KCdmeDpmbGFzaCcsIHsgY29sb3I6IDB4ZWFiMzA4LCBhbHBoYTogMC4xNCB9KTtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPT09IDEpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDI7XG4gICAgICB9XG4gICAgICBidXMuZW1pdChcbiAgICAgICAgJ3VpOnRvYXN0JyxcbiAgICAgICAgJ1N1c3BpY2lvdXMgc3BvbnNvciB0YWchIE9wZW4gXCJGaW5hbmNpYWwgRGlzY2xvc3VyZVwiIHRhYiB0byB0cmFjZSB3aG8gcGFpZCBmb3IgaXQuJ1xuICAgICAgKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZm91bmRDbHVlcy5oYXMoY2x1ZUlkKSkge1xuICAgICAgLy8gQWxsb3cgcmUtcmVhZGluZyB0aGUgcGxhaW4tbGFuZ3VhZ2UgY29uY2VwdCBjYXJkIGFueXRpbWVcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncG9wdXAnLCAwLjY1KTtcbiAgICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IGNsdWUuY29uY2VwdDtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5mb3VuZENsdWVzLmFkZChjbHVlSWQpO1xuICAgIHRoaXMuc2NvcmUgKz0gY2x1ZS5wb2ludHM7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkaXNjb3ZlcicsIDAuODUpO1xuICAgIGJ1cy5lbWl0KCdmeDpwdWxzZScsIHsgeDogZnhYLCB5OiBmeFksIGNvbG9yOiAweDJkZDRiZiB9KTtcbiAgICBidXMuZW1pdCgnZng6Zmxhc2gnLCB7IGNvbG9yOiAweDJkZDRiZiwgYWxwaGE6IDAuMTYgfSk7XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID09PSAwICYmIGNsdWVJZCA9PT0gJ2J5bGluZScpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSAxO1xuICAgIH1cblxuICAgIGlmICghdGhpcy5zZWVuQ29uY2VwdHMuaGFzKGNsdWUuY29uY2VwdC5pZCkpIHtcbiAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChjbHVlLmNvbmNlcHQuaWQpO1xuICAgICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gY2x1ZS5jb25jZXB0O1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwb3B1cCcsIDAuNik7XG4gICAgfVxuXG4gICAgdGhpcy5jaGVja0FsbENsdWVzRm91bmRUb2FzdCgpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBzZWxlY3REaXNjbG9zdXJlKGVudHJ5SWQ6IHN0cmluZywgY2xpZW50WD86IG51bWJlciwgY2xpZW50WT86IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgZW50cnkgPSBESVNDTE9TVVJFX0VOVFJJRVMuZmluZCgoZSkgPT4gZS5pZCA9PT0gZW50cnlJZCk7XG4gICAgaWYgKCFlbnRyeSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgdGhpcy5oaW50ZWREaXNjbG9zdXJlSWQgPSBudWxsO1xuICAgIGNvbnN0IGZ4WCA9IGNsaWVudFggPz8gdGhpcy5wb2ludGVyWDtcbiAgICBjb25zdCBmeFkgPSBjbGllbnRZID8/IHRoaXMucG9pbnRlclk7XG5cbiAgICBpZiAoZW50cnkuaXNTcG9uc29yTWF0Y2gpIHtcbiAgICAgIGlmICh0aGlzLnNwb25zb3JMaW5rZWQpIHtcbiAgICAgICAgYnVzLmVtaXQoJ3VpOnRvYXN0JywgJ0Z1bmRpbmcgVHJhaWwgYWxyZWFkeSB2ZXJpZmllZCEgUmV0dXJuIHRvIHRoZSBOZXdzIEFydGljbGUgdGFiLicpO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3BvbnNvclN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5zcG9uc29yTGlua2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMuZm91bmRDbHVlcy5hZGQoJ3Nwb25zb3InKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gQ0FTRV8xX0NMVUVTLnNwb25zb3IucG9pbnRzO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdsaW5rJywgMC45KTtcbiAgICAgIGJ1cy5lbWl0KCdmeDpwdWxzZScsIHsgeDogZnhYLCB5OiBmeFksIGNvbG9yOiAweDJkZDRiZiB9KTtcbiAgICAgIGJ1cy5lbWl0KCdmeDpmbGFzaCcsIHsgY29sb3I6IDB4MmRkNGJmLCBhbHBoYTogMC4yIH0pO1xuXG4gICAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcEluZGV4IDw9IDIpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDM7XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5zZWVuQ29uY2VwdHMuaGFzKENBU0VfMV9DTFVFUy5zcG9uc29yLmNvbmNlcHQuaWQpKSB7XG4gICAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChDQVNFXzFfQ0xVRVMuc3BvbnNvci5jb25jZXB0LmlkKTtcbiAgICAgICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gQ0FTRV8xX0NMVUVTLnNwb25zb3IuY29uY2VwdDtcbiAgICAgIH1cblxuICAgICAgdGhpcy5jaGVja0FsbENsdWVzRm91bmRUb2FzdCgpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGlmIChlbnRyeS5pc0J5bGluZUJvbnVzICYmICF0aGlzLmJvbnVzQnlsaW5lTWF0Y2hlZCkge1xuICAgICAgdGhpcy5ib251c0J5bGluZU1hdGNoZWQgPSB0cnVlO1xuICAgICAgdGhpcy5zY29yZSArPSA3NTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZGlzY292ZXInLCAwLjcpO1xuICAgICAgYnVzLmVtaXQoJ2Z4OnB1bHNlJywgeyB4OiBmeFgsIHk6IGZ4WSwgY29sb3I6IDB4ZWFiMzA4IH0pO1xuICAgICAgYnVzLmVtaXQoJ3VpOnRvYXN0JywgZW50cnkubWF0Y2hGZWVkYmFjayk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdudWRnZScsIDAuNyk7XG4gICAgYnVzLmVtaXQoJ3VpOnRvYXN0JywgZW50cnkubWF0Y2hGZWVkYmFjayk7XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgdHJpZ2dlckhpbnQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BvcHVwJywgMC43KTtcblxuICAgIGlmICh0aGlzLnNwb25zb3JTdGFydGVkICYmICF0aGlzLnNwb25zb3JMaW5rZWQpIHtcbiAgICAgIHRoaXMuYWN0aXZlVGFiID0gJ2Rpc2Nsb3N1cmUnO1xuICAgICAgdGhpcy5oaW50ZWREaXNjbG9zdXJlSWQgPSAnZGlzY19zcG9uc29yc2hpcCc7XG4gICAgICBidXMuZW1pdChcbiAgICAgICAgJ3VpOnRvYXN0JyxcbiAgICAgICAgJ0hpbnQ6IExvb2sgZm9yIHRoZSAkMTgsNTAwIHBheW1lbnQgdG8gVGhlIE9ha3JpZGdlIERhaWx5IG9uIHRoaXMgc2hlZXQhJ1xuICAgICAgKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgb3JkZXI6IENsdWVJZFtdID0gWydieWxpbmUnLCAnc3BvbnNvcicsICdoZWFkbGluZScsICdwaG90bycsICdjb3VudGVyZGF0YSddO1xuICAgIGNvbnN0IG5leHRNaXNzaW5nID0gb3JkZXIuZmluZCgoaWQpID0+ICF0aGlzLmZvdW5kQ2x1ZXMuaGFzKGlkKSk7XG4gICAgaWYgKG5leHRNaXNzaW5nKSB7XG4gICAgICB0aGlzLmFjdGl2ZVRhYiA9ICdhcnRpY2xlJztcbiAgICAgIHRoaXMuaGludGVkQ2x1ZSA9IG5leHRNaXNzaW5nO1xuICAgICAgYnVzLmVtaXQoXG4gICAgICAgICd1aTp0b2FzdCcsXG4gICAgICAgIGBIaW50OiBJbnNwZWN0IHRoZSBoaWdobGlnaHRlZCBcIiR7Q0FTRV8xX0NMVUVTW25leHRNaXNzaW5nXS5sYWJlbH1cIiBzZWN0aW9uIWBcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGJ1cy5lbWl0KFxuICAgICAgICAndWk6dG9hc3QnLFxuICAgICAgICAnQWxsIDUgY2x1ZXMgdW5jb3ZlcmVkISBDbGljayBcIlN1Ym1pdCBBdWRpdCBWZXJkaWN0XCIgdG8gZmluaXNoIENhc2UgMS4nXG4gICAgICApO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgb3BlblZlcmRpY3RNb2RhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLmZvdW5kQ2x1ZXMuc2l6ZSA8IDMgJiYgdGhpcy50aW1lUmVtYWluaW5nID4gMCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdudWRnZScsIDAuNyk7XG4gICAgICBidXMuZW1pdChcbiAgICAgICAgJ3VpOnRvYXN0JyxcbiAgICAgICAgYEZpbmQgYXQgbGVhc3QgMyBjbHVlcyBiZWZvcmUgc3VibWl0dGluZyB5b3VyIHZlcmRpY3QgKCR7dGhpcy5mb3VuZENsdWVzLnNpemV9LzUgZm91bmQpLmBcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncG9wdXAnLCAwLjc1KTtcbiAgICB0aGlzLnZlcmRpY3RNb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBjbG9zZVZlcmRpY3RNb2RhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy52ZXJkaWN0U3VibWl0dGVkKSByZXR1cm47XG4gICAgdGhpcy52ZXJkaWN0TW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIDAuNik7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHNlbGVjdFZlcmRpY3RPcHRpb24odmVyZGljdElkOiBWZXJkaWN0SWQpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkVmVyZGljdCA9IHZlcmRpY3RJZDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgMC42NSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHN1Ym1pdFZlcmRpY3QodmVyZGljdElkPzogVmVyZGljdElkKTogdm9pZCB7XG4gICAgY29uc3QgY2hvaWNlSWQgPSB2ZXJkaWN0SWQgPz8gdGhpcy5zZWxlY3RlZFZlcmRpY3Q7XG4gICAgaWYgKCFjaG9pY2VJZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdudWRnZScsIDAuNyk7XG4gICAgICBidXMuZW1pdCgndWk6dG9hc3QnLCAnQ2hvb3NlIGEgdHJhbnNwYXJlbmN5IHJhdGluZyBiZWZvcmUgc3RhbXBpbmcgeW91ciB2ZXJkaWN0IScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG9wdGlvbiA9IFZFUkRJQ1RfT1BUSU9OUy5maW5kKCh2KSA9PiB2LmlkID09PSBjaG9pY2VJZCk7XG4gICAgaWYgKCFvcHRpb24pIHJldHVybjtcblxuICAgIHRoaXMuc2VsZWN0ZWRWZXJkaWN0ID0gY2hvaWNlSWQ7XG4gICAgdGhpcy52ZXJkaWN0U3VibWl0dGVkID0gdHJ1ZTtcbiAgICB0aGlzLnZlcmRpY3RDb3JyZWN0ID0gb3B0aW9uLmlzQ29ycmVjdDtcbiAgICB0aGlzLnZlcmRpY3RNb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcblxuICAgIGlmIChvcHRpb24uaXNDb3JyZWN0KSB7XG4gICAgICBjb25zdCB0aW1lQm9udXMgPSBNYXRoLnJvdW5kKHRoaXMudGltZVJlbWFpbmluZyAqIDIpO1xuICAgICAgdGhpcy5zY29yZSArPSAzNTAgKyB0aW1lQm9udXM7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgxLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgfVxuXG4gICAgLy8gQ29tcHV0ZSBlYXJuZWQgZ2xvd2luZyBBdWRpdCBCYWRnZXNcbiAgICBjb25zdCBiYWRnZXM6IEF1ZGl0QmFkZ2VEZWZbXSA9IFtdO1xuICAgIGlmICh0aGlzLnNwb25zb3JMaW5rZWQpIGJhZGdlcy5wdXNoKEFVRElUX0JBREdFUy5mdW5kaW5nKTtcbiAgICBpZiAodGhpcy5mb3VuZENsdWVzLmhhcygncGhvdG8nKSkgYmFkZ2VzLnB1c2goQVVESVRfQkFER0VTLmZyYW1lcik7XG4gICAgaWYgKHRoaXMuZm91bmRDbHVlcy5oYXMoJ2NvdW50ZXJkYXRhJykpIGJhZGdlcy5wdXNoKEFVRElUX0JBREdFUy5taXNzaW5nX2RhdGEpO1xuICAgIGlmICh0aGlzLmZvdW5kQ2x1ZXMuc2l6ZSA9PT0gNSAmJiBvcHRpb24uaXNDb3JyZWN0KSB7XG4gICAgICBiYWRnZXMucHVzaChBVURJVF9CQURHRVMuZml2ZV9xdWVzdGlvbnMpO1xuICAgIH1cbiAgICB0aGlzLmVhcm5lZEJhZGdlcyA9IGJhZGdlcztcblxuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc3RhbXAnLCAwLjkpO1xuICAgIGlmIChvcHRpb24uaXNDb3JyZWN0KSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2ZhbmZhcmUnLCAwLjgpO1xuICAgICAgYnVzLmVtaXQoJ2Z4OmNlbGVicmF0ZScpO1xuICAgIH0gZWxzZSB7XG4gICAgICBidXMuZW1pdCgnZng6Zmxhc2gnLCB7IGNvbG9yOiAweGY1OWUwYiwgYWxwaGE6IDAuMTggfSk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHJldmlld0Rvc3NpZXIoKTogdm9pZCB7XG4gICAgdGhpcy52ZXJkaWN0TW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGFwZXInLCAwLjcpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrQWxsQ2x1ZXNGb3VuZFRvYXN0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmZvdW5kQ2x1ZXMuc2l6ZSA9PT0gNSkge1xuICAgICAgYnVzLmVtaXQoXG4gICAgICAgICd1aTp0b2FzdCcsXG4gICAgICAgICdBbGwgNSBDb3JlIFF1ZXN0aW9ucyBhbnN3ZXJlZCEgQ2xpY2sgXCJTdWJtaXQgQXVkaXQgVmVyZGljdFwiIHRvIHN0YW1wIHlvdXIgcmVwb3J0LidcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgZ2V0QWN0aXZlVHV0b3JpYWxTdGVwKCkge1xuICAgIGlmICghdGhpcy50dXRvcmlhbEFjdGl2ZSkgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwSW5kZXhdID8/IG51bGw7XG4gIH1cblxuICBwcml2YXRlIGVtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICBidXMuZW1pdCgnc3RhdGU6Y2hhbmdlZCcsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBidXMsIHR5cGUgRmxhc2hGeFBheWxvYWQsIHR5cGUgUHVsc2VGeFBheWxvYWQgfSBmcm9tICcuLi9ldmVudHMnO1xuXG5leHBvcnQgY2xhc3MgRGVza1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZ0ltYWdlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGxhbXBHbG93PzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBjb2ZmZWVQcm9wPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHByZXNzUHJvcD86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsZW5zU3ByaXRlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGxlbnNSaW5nPzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBmbGFzaFJlY3Q/OiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuXG4gIHByaXZhdGUgdGFyZ2V0TGVuc1ggPSAwO1xuICBwcml2YXRlIHRhcmdldExlbnNZID0gMDtcbiAgcHJpdmF0ZSBsZW5zSW5pdGlhbGl6ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYW1wVGltZSA9IDA7XG5cbiAgcHJpdmF0ZSBvblJlc2l6ZUJvdW5kPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUHVsc2VCb3VuZD86IChwYXlsb2FkOiBQdWxzZUZ4UGF5bG9hZCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvbkZsYXNoQm91bmQ/OiAocGF5bG9hZDogRmxhc2hGeFBheWxvYWQpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25DZWxlYnJhdGVCb3VuZD86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25Qb2ludGVyTGVuc0JvdW5kPzogKHBvczogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9KSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnRGVza1NjZW5lJyB9KTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnbmV3c3Jvb21fZGVzaycpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ25ld3Nyb29tX2Rlc2snLCAnYXNzZXRzL2JhY2tncm91bmRzL25ld3Nyb29tX2Rlc2sucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ21hZ25pZnlpbmdfbGVucycpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ21hZ25pZnlpbmdfbGVucycsICdhc3NldHMvc3ByaXRlcy9tYWduaWZ5aW5nX2xlbnMucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2F1ZGl0X2JhZGdlJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnYXVkaXRfYmFkZ2UnLCAnYXNzZXRzL3Nwcml0ZXMvYXVkaXRfYmFkZ2UucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2Rlc2tfY29mZmVlJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnZGVza19jb2ZmZWUnLCAnYXNzZXRzL3Nwcml0ZXMvZGVza19jb2ZmZWUucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2Rlc2tfcHJlc3NwYXNzJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnZGVza19wcmVzc3Bhc3MnLCAnYXNzZXRzL3Nwcml0ZXMvZGVza19wcmVzc3Bhc3MucG5nJyk7XG4gICAgfVxuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICB0aGlzLmxlbnNJbml0aWFsaXplZCA9IGZhbHNlO1xuICAgIHRoaXMubGFtcFRpbWUgPSAwO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCB3YWxudXQgJiBlbWVyYWxkIGxlYXRoZXIgYmxvdHRlciBkZXNrXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UodyAvIDIsIGggLyAyLCAnbmV3c3Jvb21fZGVzaycpLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gU3VidGxlIHdhcm0gZGVzayBsYW1wIGdsb3cgaW4gdXBwZXItbGVmdCBjb3JuZXJcbiAgICB0aGlzLmxhbXBHbG93ID0gdGhpcy5hZGRcbiAgICAgIC5jaXJjbGUodyAqIDAuMTIsIGggKiAwLjEyLCBNYXRoLm1heCh3LCBoKSAqIDAuMzQsIDB4ZmZkNTgwLCAwLjA4KVxuICAgICAgLnNldERlcHRoKDEpXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERCk7XG5cbiAgICAvLyAzLiBEZWNvcmF0aXZlIHRvcC1kb3duIG5ld3Nyb29tIGRlc2sgcHJvcHMgZnJhbWluZyB0aGUgZWRnZXNcbiAgICB0aGlzLmNvZmZlZVByb3AgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHcgLSA3OCwgODYsICdkZXNrX2NvZmZlZScpXG4gICAgICAuc2V0RGVwdGgoMilcbiAgICAgIC5zZXRBbHBoYSgwLjkyKTtcblxuICAgIHRoaXMucHJlc3NQcm9wID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSg4MiwgaCAtIDc4LCAnZGVza19wcmVzc3Bhc3MnKVxuICAgICAgLnNldERlcHRoKDIpXG4gICAgICAuc2V0Um90YXRpb24oLTAuMTgpXG4gICAgICAuc2V0QWxwaGEoMC45KTtcblxuICAgIC8vIDQuIEludGVyYWN0aXZlIGdsb3dpbmcgbWFnbmlmeWluZyBnbGFzcyArIG9wdGljYWwgcmV0aWNsZSByaW5nXG4gICAgdGhpcy50YXJnZXRMZW5zWCA9IHcgKiAwLjU7XG4gICAgdGhpcy50YXJnZXRMZW5zWSA9IGggKiAwLjQ1O1xuICAgIHRoaXMubGVuc1JpbmcgPSB0aGlzLmFkZFxuICAgICAgLmNpcmNsZSh0aGlzLnRhcmdldExlbnNYLCB0aGlzLnRhcmdldExlbnNZLCAzNCwgMHgyZGQ0YmYsIDAuMDgpXG4gICAgICAuc2V0U3Ryb2tlU3R5bGUoMi41LCAweDJkZDRiZiwgMC43MilcbiAgICAgIC5zZXREZXB0aCgxOCk7XG5cbiAgICB0aGlzLmxlbnNTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHRoaXMudGFyZ2V0TGVuc1gsIHRoaXMudGFyZ2V0TGVuc1ksICdtYWduaWZ5aW5nX2xlbnMnKVxuICAgICAgLnNldE9yaWdpbigwLjM1LCAwLjM1KVxuICAgICAgLnNldERlcHRoKDE5KVxuICAgICAgLnNldEFscGhhKDAuOTIpO1xuXG4gICAgLy8gNS4gU2NyZWVuIGZsYXNoIG92ZXJsYXlcbiAgICB0aGlzLmZsYXNoUmVjdCA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKHcgLyAyLCBoIC8gMiwgdywgaCwgMHgyZGQ0YmYsIDApXG4gICAgICAuc2V0RGVwdGgoMzApXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERCk7XG5cbiAgICB0aGlzLmFwcGx5TGF5b3V0KHcsIGgpO1xuXG4gICAgLy8gUG9pbnRlciB0cmFja2luZyBvbiBjYW52YXMgaXRzZWxmXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMudGFyZ2V0TGVuc1ggPSBwb2ludGVyLng7XG4gICAgICB0aGlzLnRhcmdldExlbnNZID0gcG9pbnRlci55O1xuICAgICAgdGhpcy5sZW5zSW5pdGlhbGl6ZWQgPSB0cnVlO1xuICAgIH0pO1xuXG4gICAgLy8gRXZlbnQgYnVzIGxpc3RlbmVyc1xuICAgIHRoaXMub25SZXNpemVCb3VuZCA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5hcHBseUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG5cbiAgICB0aGlzLm9uUG9pbnRlckxlbnNCb3VuZCA9IChwb3M6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSkgPT4ge1xuICAgICAgdGhpcy50YXJnZXRMZW5zWCA9IHBvcy54O1xuICAgICAgdGhpcy50YXJnZXRMZW5zWSA9IHBvcy55O1xuICAgICAgdGhpcy5sZW5zSW5pdGlhbGl6ZWQgPSB0cnVlO1xuICAgIH07XG4gICAgYnVzLm9uKCdwb2ludGVyOmxlbnMnLCB0aGlzLm9uUG9pbnRlckxlbnNCb3VuZCk7XG5cbiAgICB0aGlzLm9uUHVsc2VCb3VuZCA9IChwYXlsb2FkOiBQdWxzZUZ4UGF5bG9hZCkgPT4ge1xuICAgICAgY29uc3QgcHggPSBwYXlsb2FkLnggPz8gdGhpcy50YXJnZXRMZW5zWDtcbiAgICAgIGNvbnN0IHB5ID0gcGF5bG9hZC55ID8/IHRoaXMudGFyZ2V0TGVuc1k7XG4gICAgICB0aGlzLnRhcmdldExlbnNYID0gcHg7XG4gICAgICB0aGlzLnRhcmdldExlbnNZID0gcHk7XG4gICAgICB0aGlzLnNwYXduTGVuc1B1bHNlKHB4LCBweSwgcGF5bG9hZC5jb2xvciA/PyAweDJkZDRiZik7XG4gICAgfTtcbiAgICBidXMub24oJ2Z4OnB1bHNlJywgdGhpcy5vblB1bHNlQm91bmQpO1xuXG4gICAgdGhpcy5vbkZsYXNoQm91bmQgPSAocGF5bG9hZDogRmxhc2hGeFBheWxvYWQpID0+IHtcbiAgICAgIHRoaXMudHJpZ2dlclNjcmVlbkZsYXNoKHBheWxvYWQuY29sb3IgPz8gMHgyZGQ0YmYsIHBheWxvYWQuYWxwaGEgPz8gMC4yKTtcbiAgICB9O1xuICAgIGJ1cy5vbignZng6Zmxhc2gnLCB0aGlzLm9uRmxhc2hCb3VuZCk7XG5cbiAgICB0aGlzLm9uQ2VsZWJyYXRlQm91bmQgPSAoKSA9PiB7XG4gICAgICB0aGlzLnNwYXduQmFkZ2VDZWxlYnJhdGlvbigpO1xuICAgIH07XG4gICAgYnVzLm9uKCdmeDpjZWxlYnJhdGUnLCB0aGlzLm9uQ2VsZWJyYXRlQm91bmQpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5vblJlc2l6ZUJvdW5kKSB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgIGlmICh0aGlzLm9uUG9pbnRlckxlbnNCb3VuZCkgYnVzLm9mZigncG9pbnRlcjpsZW5zJywgdGhpcy5vblBvaW50ZXJMZW5zQm91bmQpO1xuICAgICAgaWYgKHRoaXMub25QdWxzZUJvdW5kKSBidXMub2ZmKCdmeDpwdWxzZScsIHRoaXMub25QdWxzZUJvdW5kKTtcbiAgICAgIGlmICh0aGlzLm9uRmxhc2hCb3VuZCkgYnVzLm9mZignZng6Zmxhc2gnLCB0aGlzLm9uRmxhc2hCb3VuZCk7XG4gICAgICBpZiAodGhpcy5vbkNlbGVicmF0ZUJvdW5kKSBidXMub2ZmKCdmeDpjZWxlYnJhdGUnLCB0aGlzLm9uQ2VsZWJyYXRlQm91bmQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpO1xuICAgICAgY29uc3Qgc2NhbGVYID0gdyAvIHRoaXMuYmdJbWFnZS53aWR0aDtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IGggLyB0aGlzLmJnSW1hZ2UuaGVpZ2h0O1xuICAgICAgY29uc3QgY292ZXJTY2FsZSA9IE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRTY2FsZShjb3ZlclNjYWxlKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5sYW1wR2xvdykge1xuICAgICAgdGhpcy5sYW1wR2xvdy5zZXRQb3NpdGlvbih3ICogMC4xLCBoICogMC4xKTtcbiAgICAgIHRoaXMubGFtcEdsb3cuc2V0UmFkaXVzKE1hdGgubWF4KHcsIGgpICogMC4zMik7XG4gICAgfVxuXG4gICAgY29uc3QgcHJvcFNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4odywgaCkgLyAxNDAwLCAwLjM0LCAwLjU2KTtcbiAgICBpZiAodGhpcy5jb2ZmZWVQcm9wKSB7XG4gICAgICB0aGlzLmNvZmZlZVByb3Auc2V0U2NhbGUocHJvcFNjYWxlKTtcbiAgICAgIHRoaXMuY29mZmVlUHJvcC5zZXRQb3NpdGlvbih3IC0gNjQgKiBwcm9wU2NhbGUgKiAyLCA3NCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucHJlc3NQcm9wKSB7XG4gICAgICB0aGlzLnByZXNzUHJvcC5zZXRTY2FsZShwcm9wU2NhbGUgKiAxLjA1KTtcbiAgICAgIHRoaXMucHJlc3NQcm9wLnNldFBvc2l0aW9uKDc2LCBoIC0gNjYpO1xuICAgIH1cblxuICAgIGNvbnN0IGxlbnNTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKHcsIGgpIC8gMjEwMCwgMC4yNCwgMC4zNik7XG4gICAgaWYgKHRoaXMubGVuc1Nwcml0ZSkge1xuICAgICAgdGhpcy5sZW5zU3ByaXRlLnNldFNjYWxlKGxlbnNTY2FsZSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZmxhc2hSZWN0KSB7XG4gICAgICB0aGlzLmZsYXNoUmVjdC5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpO1xuICAgICAgdGhpcy5mbGFzaFJlY3Quc2V0U2l6ZSh3LCBoKTtcbiAgICB9XG5cbiAgICBpZiAoIXRoaXMubGVuc0luaXRpYWxpemVkKSB7XG4gICAgICB0aGlzLnRhcmdldExlbnNYID0gdyAqIDAuNTtcbiAgICAgIHRoaXMudGFyZ2V0TGVuc1kgPSBoICogMC40NTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduTGVuc1B1bHNlKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gUHJpbWFyeSBleHBhbmRpbmcgYnJpZ2h0IHB1bHNlIHJpbmdcbiAgICBjb25zdCByaW5nMSA9IHRoaXMuYWRkXG4gICAgICAuY2lyY2xlKHgsIHksIDIyLCBjb2xvciwgMC4xNClcbiAgICAgIC5zZXRTdHJva2VTdHlsZSg0LCBjb2xvciwgMC45NSlcbiAgICAgIC5zZXREZXB0aCgyNCk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogcmluZzEsXG4gICAgICBzY2FsZTogMy4xLFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogNTQwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gcmluZzEuZGVzdHJveSgpLFxuICAgIH0pO1xuXG4gICAgLy8gU2Vjb25kYXJ5IGdvbGQgc2hpbW1lciByaW5nXG4gICAgY29uc3QgcmluZzIgPSB0aGlzLmFkZFxuICAgICAgLmNpcmNsZSh4LCB5LCAxNiwgMHhmZGUwNDcsIDAuMDgpXG4gICAgICAuc2V0U3Ryb2tlU3R5bGUoMi41LCAweGZkZTA0NywgMC44NSlcbiAgICAgIC5zZXREZXB0aCgyMyk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogcmluZzIsXG4gICAgICBzY2FsZTogMi4zLFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkZWxheTogNzUsXG4gICAgICBkdXJhdGlvbjogNDgwLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiByaW5nMi5kZXN0cm95KCksXG4gICAgfSk7XG5cbiAgICAvLyBDcmlzcCBzcGFya2xlIGJ1cnN0c1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gODtcbiAgICAgIGNvbnN0IHNwYXJrID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZSh4LCB5LCA0LCBpICUgMiA9PT0gMCA/IDB4ZmRlMDQ3IDogY29sb3IsIDAuOTUpXG4gICAgICAgIC5zZXREZXB0aCgyNSk7XG4gICAgICBjb25zdCBkaXN0ID0gNDggKyAoaSAlIDMpICogMTg7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBzcGFyayxcbiAgICAgICAgeDogeCArIE1hdGguY29zKGFuZ2xlKSAqIGRpc3QsXG4gICAgICAgIHk6IHkgKyBNYXRoLnNpbihhbmdsZSkgKiBkaXN0LFxuICAgICAgICBzY2FsZTogMC4yLFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgZHVyYXRpb246IDQ2MCxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBzcGFyay5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJTY3JlZW5GbGFzaChjb2xvcjogbnVtYmVyLCBhbHBoYTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmZsYXNoUmVjdCkgcmV0dXJuO1xuICAgIHRoaXMudHdlZW5zLmtpbGxUd2VlbnNPZih0aGlzLmZsYXNoUmVjdCk7XG4gICAgdGhpcy5mbGFzaFJlY3Quc2V0RmlsbFN0eWxlKGNvbG9yLCBhbHBoYSk7XG4gICAgdGhpcy5mbGFzaFJlY3Quc2V0QWxwaGEoMSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuZmxhc2hSZWN0LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogMzYwLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQmFkZ2VDZWxlYnJhdGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgdGhpcy50cmlnZ2VyU2NyZWVuRmxhc2goMHhmZGUwNDcsIDAuMjQpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCBieCA9IHcgKiAoMC4xOCArIGkgKiAwLjEzKTtcbiAgICAgIGNvbnN0IGJ5ID0gaCArIDQwO1xuICAgICAgY29uc3QgYmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoYngsIGJ5LCAnYXVkaXRfYmFkZ2UnKVxuICAgICAgICAuc2V0U2NhbGUoMC4yNClcbiAgICAgICAgLnNldERlcHRoKDI2KVxuICAgICAgICAuc2V0QWxwaGEoMC45NSk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBiYWRnZSxcbiAgICAgICAgeTogaCAqICgwLjIyICsgKGkgJSAzKSAqIDAuMTIpLFxuICAgICAgICByb3RhdGlvbjogKGkgJSAyID09PSAwID8gMSA6IC0xKSAqIDAuNDUsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBkdXJhdGlvbjogMTQwMCArIGkgKiAxMTAsXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gYmFkZ2UuZGVzdHJveSgpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhLCA1MCkgLyAxMDAwO1xuICAgIHRoaXMubGFtcFRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5sYW1wR2xvdykge1xuICAgICAgdGhpcy5sYW1wR2xvdy5zZXRBbHBoYSgwLjA2NSArIE1hdGguc2luKHRoaXMubGFtcFRpbWUgKiAxLjQpICogMC4wMik7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubGVuc1Nwcml0ZSAmJiB0aGlzLmxlbnNSaW5nKSB7XG4gICAgICBjb25zdCBsZXJwRmFjdG9yID0gTWF0aC5taW4oMSwgZHQgKiAxNCk7XG4gICAgICBjb25zdCBuZXh0WCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmxlbnNTcHJpdGUueCwgdGhpcy50YXJnZXRMZW5zWCwgbGVycEZhY3Rvcik7XG4gICAgICBjb25zdCBuZXh0WSA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmxlbnNTcHJpdGUueSwgdGhpcy50YXJnZXRMZW5zWSwgbGVycEZhY3Rvcik7XG4gICAgICB0aGlzLmxlbnNTcHJpdGUuc2V0UG9zaXRpb24obmV4dFgsIG5leHRZKTtcbiAgICAgIHRoaXMubGVuc1Jpbmcuc2V0UG9zaXRpb24obmV4dFgsIG5leHRZKTtcbiAgICAgIGNvbnN0IHJpbmdQdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLmxhbXBUaW1lICogNC4yKSAqIDAuMDY7XG4gICAgICB0aGlzLmxlbnNSaW5nLnNldFNjYWxlKHJpbmdQdWxzZSk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQ0FTRV8xX0NMVUVTLFxuICBESVNDTE9TVVJFX0VOVFJJRVMsXG4gIE1FRElBX1FVRVNUSU9OUyxcbiAgVkVSRElDVF9PUFRJT05TLFxufSBmcm9tICcuLi9kYXRhL2Nhc2UxJztcbmltcG9ydCB7IGJ1cyB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQgdHlwZSB7IEF1ZGlvQ29udHJvbGxlciB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgR2FtZUNvbnRyb2xsZXIgfSBmcm9tICcuLi9nYW1lQ29udHJvbGxlcic7XG5pbXBvcnQgdHlwZSB7IENsdWVJZCwgR2FtZVN0YXRlU25hcHNob3QgfSBmcm9tICcuLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGZvcm1hdENsb2NrKHRvdGFsU2Vjb25kczogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgcyA9IE1hdGgubWF4KDAsIE1hdGguY2VpbCh0b3RhbFNlY29uZHMpKTtcbiAgY29uc3QgbWlucyA9IE1hdGguZmxvb3IocyAvIDYwKTtcbiAgY29uc3Qgc2VjcyA9IHMgJSA2MDtcbiAgcmV0dXJuIGAke1N0cmluZyhtaW5zKS5wYWRTdGFydCgyLCAnMCcpfToke1N0cmluZyhzZWNzKS5wYWRTdGFydCgyLCAnMCcpfWA7XG59XG5cbmV4cG9ydCBjbGFzcyBEZXNrVUkge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdhbWVTaGVsbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZENsb2NrITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRDbHVlcyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBhdXNlQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsQmFubmVyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxUYWchOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFRleHQhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHRhYkFydGljbGVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0YWJEaXNjbG9zdXJlQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYXJ0aWNsZVBhbmUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkaXNjbG9zdXJlUGFuZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHF1ZXN0aW9uc0xpc3QhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2ZXJkaWN0Q3RhQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtb2RhbExheWVyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIHJvb3Q6IEhUTUxFbGVtZW50LFxuICAgIHByaXZhdGUgY29udHJvbGxlcjogR2FtZUNvbnRyb2xsZXIsXG4gICAgcHJpdmF0ZSBhdWRpbzogQXVkaW9Db250cm9sbGVyXG4gICkge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5idWlsZERPTSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVuZGVyKHRoaXMuY29udHJvbGxlci5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRET00oKTogdm9pZCB7XG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDwhLS0gVElUTEUgT1ZFUkxBWSAtLT5cbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1vdmVybGF5XCIgaWQ9XCJ0aXRsZS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWtpY2tlclwiPlxuICAgICAgICAgICAgPHNwYW4+TUVESUEgTElURVJBQ1kgSU5WRVNUSUdBVElPTjwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aDEgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCI+VHJ1dGggTGVuczogTWVkaWEgQXVkaXQ8L2gxPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXNlLWJhbm5lclwiPkNBU0UgMDE6IFRIRSBUT1dOIERFVkVMT1BNRU5UIFNDT09QPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJ0aXRsZVwiPlxuICAgICAgICAgICAgRXZlcnkgbmV3cyBzdG9yeSBpcyBidWlsdCBmcm9tIGNob2ljZXNcdTIwMTRoZWFkbGluZXMsIHBob3RvcywgYW5kIGZ1bmRpbmcuXG4gICAgICAgICAgICBJbnNwZWN0IHRoZSBkb3NzaWVyIGFuZCB1bmNvdmVyIGhpZGRlbiBpbmNlbnRpdmVzIGJlZm9yZSB0aGUgdG93biBtZWV0aW5nIGJyb2FkY2FzdCFcbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXBpbGxhcnNcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGl0bGUtcGlsbGFyXCI+MS4gV2hvIG1hZGUgdGhpcz88L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRpdGxlLXBpbGxhclwiPjIuIFdobyBwYWlkIGZvciBpdD88L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRpdGxlLXBpbGxhclwiPjMuIFdoYXQgaXMgdGhlIHB1cnBvc2U/PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0aXRsZS1waWxsYXJcIj40LiBIb3cgZG9lcyBpdCBwZXJzdWFkZT88L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRpdGxlLXBpbGxhclwiPjUuIFdoYXQgd2FzIGxlZnQgb3V0Pzwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLXN0YXJ0LWF1ZGl0XCI+U1RBUlQgQVVESVQ8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGlkPVwiYnRuLXRpdGxlLW11dGVcIj5Tb3VuZDogT048L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBNQUlOIEdBTUVQTEFZIERFU0sgSFVEICsgV09SS1NQQUNFIC0tPlxuICAgICAgPGRpdiBpZD1cImdhbWUtc2hlbGxcIiBjbGFzcz1cImhpZGRlblwiIHN0eWxlPVwiZGlzcGxheTpmbGV4O2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtoZWlnaHQ6MTAwJTttaW4taGVpZ2h0OjA7XCI+XG4gICAgICAgIDxoZWFkZXIgY2xhc3M9XCJodWQtYmFyIGludGVyYWN0aXZlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1icmFuZFwiPlxuICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9hdWRpdF9iYWRnZS5wbmdcIiBhbHQ9XCJBdWRpdCBTZWFsXCIgY2xhc3M9XCJodWQtYmFkZ2UtaWNvblwiIC8+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWNhc2UtdGl0bGVcIj5DYXNlIDAxOiBUb3duIERldmVsb3BtZW50IFNjb29wPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtY2FzZS1zdWJcIj5BdWRpdCB0aGUgc3RvcnkgYmVmb3JlIHRvbmlnaHRcdTIwMTlzIHB1YmxpYyB0b3duIG1lZXRpbmc8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1tZXRyaWNzXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIiBpZD1cImh1ZC1jbHVlc1wiPkNsdWVzOiAwLzU8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbFwiIGlkPVwiaHVkLXNjb3JlXCI+U2NvcmU6IDA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCBodWQtY2xvY2tcIiBpZD1cImh1ZC1jbG9ja1wiPk9OIEFJUiAwMzowMDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1jb250cm9sc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJodWQtYnRuXCIgaWQ9XCJidG4taGludFwiIHRpdGxlPVwiSGlnaGxpZ2h0IG5leHQgY2x1ZSAoSClcIj5IaW50PC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImh1ZC1idG5cIiBpZD1cImJ0bi1wYXVzZVwiIHRpdGxlPVwiUGF1c2UgY2xvY2sgKFApXCI+UGF1c2U8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiaHVkLWJ0blwiIGlkPVwiYnRuLW11dGVcIiB0aXRsZT1cIlRvZ2dsZSBhdWRpbyAoTSlcIj5Tb3VuZDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2hlYWRlcj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtYmFubmVyIGludGVyYWN0aXZlXCIgaWQ9XCJ0dXRvcmlhbC1iYW5uZXJcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInR1dG9yaWFsLXN0ZXAtdGFnXCIgaWQ9XCJ0dXRvcmlhbC10YWdcIj5TdGVwIDEgb2YgNDwvc3Bhbj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtdGV4dFwiIGlkPVwidHV0b3JpYWwtdGV4dFwiPjwvZGl2PlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwidHV0b3JpYWwtc2tpcFwiIGlkPVwiYnRuLXNraXAtdHV0b3JpYWxcIj5Ta2lwIEd1aWRlPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxtYWluIGNsYXNzPVwiZGVzay13b3Jrc3BhY2VcIj5cbiAgICAgICAgICA8IS0tIExFRlQ6IEVWSURFTkNFIERPU1NJRVIgRk9MREVSIC0tPlxuICAgICAgICAgIDxzZWN0aW9uIGNsYXNzPVwiZG9zc2llci1jb2x1bW4gaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmb2xkZXItdGFic1wiIHJvbGU9XCJ0YWJsaXN0XCI+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiZm9sZGVyLXRhYiBhY3RpdmVcIiBpZD1cInRhYi1hcnRpY2xlXCIgcm9sZT1cInRhYlwiPlxuICAgICAgICAgICAgICAgIDxzcGFuPk5ld3MgQXJ0aWNsZSBEb3NzaWVyPC9zcGFuPlxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJmb2xkZXItdGFiXCIgaWQ9XCJ0YWItZGlzY2xvc3VyZVwiIHJvbGU9XCJ0YWJcIj5cbiAgICAgICAgICAgICAgICA8c3Bhbj5GaW5hbmNpYWwgRGlzY2xvc3VyZTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRhYi1kb3QgaGlkZGVuXCIgaWQ9XCJkaXNjbG9zdXJlLWRvdFwiPjwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRvc3NpZXItc2hlZXRcIiBpZD1cImRvc3NpZXItc2hlZXRcIj5cbiAgICAgICAgICAgICAgPCEtLSBUQUIgMTogTkVXUyBBUlRJQ0xFIC0tPlxuICAgICAgICAgICAgICA8ZGl2IGlkPVwicGFuZS1hcnRpY2xlXCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBhcGVyLW1hc3RoZWFkXCI+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFwZXItbmFtZVwiPlRoZSBPYWtyaWRnZSBEYWlseTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBhcGVyLW1ldGFcIj5TUEVDSUFMIFRPV04gTUVFVElORyBFRElUSU9OIFx1MjAyMiBPQ1QgMjI8L2Rpdj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgICAgIDwhLS0gSE9UU1BPVDogSEVBRExJTkUgLS0+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJob3RzcG90XCIgZGF0YS1jbHVlPVwiaGVhZGxpbmVcIiBpZD1cImhzLWhlYWRsaW5lXCI+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImhvdHNwb3QtdGFnXCIgaWQ9XCJ0YWctaGVhZGxpbmVcIj5JbnNwZWN0IEhlYWRsaW5lPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPGgyIGNsYXNzPVwiYXJ0aWNsZS1oZWFkbGluZVwiPkdyZWVuZmllbGQgUGxhemE6IEEgV2luIGZvciBFdmVyeW9uZSE8L2gyPlxuICAgICAgICAgICAgICAgICAgPHAgY2xhc3M9XCJhcnRpY2xlLWRlY2tcIj5cbiAgICAgICAgICAgICAgICAgICAgXCIxMDAlIHN1cHBvcnRlZCBieSBsb2NhbCBsZWFkZXJzXHUyMDE0YXBwcm92ZSB0aGUgbmV3IHNob3BwaW5nIHBsYXphIGF0IHRvbmlnaHRcdTIwMTlzIFRvd24gQ291bmNpbCB2b3RlIVwiXG4gICAgICAgICAgICAgICAgICA8L3A+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2x1ZS1yZXZlYWwtbm90ZSBoaWRkZW5cIiBpZD1cIm5vdGUtaGVhZGxpbmVcIj48L2Rpdj5cbiAgICAgICAgICAgICAgICA8L2J1dHRvbj5cblxuICAgICAgICAgICAgICAgIDwhLS0gSE9UU1BPVFM6IEJZTElORSAmIFNQT05TT1JTSElQIC0tPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhcnRpY2xlLW1ldGEtcm93XCI+XG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImhvdHNwb3RcIiBkYXRhLWNsdWU9XCJieWxpbmVcIiBpZD1cImhzLWJ5bGluZVwiPlxuICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImhvdHNwb3QtdGFnXCIgaWQ9XCJ0YWctYnlsaW5lXCI+SW5zcGVjdCBCeWxpbmU8L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJieWxpbmUtdGV4dFwiPkJ5IERlcmVrIFZhbmNlPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJieWxpbmUtc3ViXCI+U3BlY2lhbCBDb21tdW5pdHkgQ29udHJpYnV0b3I8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNsdWUtcmV2ZWFsLW5vdGUgaGlkZGVuXCIgaWQ9XCJub3RlLWJ5bGluZVwiPjwvZGl2PlxuICAgICAgICAgICAgICAgICAgPC9idXR0b24+XG5cbiAgICAgICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiaG90c3BvdFwiIGRhdGEtY2x1ZT1cInNwb25zb3JcIiBpZD1cImhzLXNwb25zb3JcIj5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJob3RzcG90LXRhZ1wiIGlkPVwidGFnLXNwb25zb3JcIj5JbnNwZWN0IFNwb25zb3IgVGFnPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYnlsaW5lLXRleHRcIj5QcmVzZW50ZWQgYnkgT2FrcmlkZ2UgQ2l2aWMgUGFydG5lcnM8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJ5bGluZS1zdWJcIj5DaXZpYyBTcG90bGlnaHQgU2VyaWVzIFx1MjAyMiBBZC1TdXBwb3J0ZWQ8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNsdWUtcmV2ZWFsLW5vdGUgaGlkZGVuXCIgaWQ9XCJub3RlLXNwb25zb3JcIj48L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgICAgPCEtLSBIT1RTUE9UOiBDUk9QUEVEIFBIT1RPIC0tPlxuICAgICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiaG90c3BvdFwiIGRhdGEtY2x1ZT1cInBob3RvXCIgaWQ9XCJocy1waG90b1wiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJob3RzcG90LXRhZ1wiIGlkPVwidGFnLXBob3RvXCI+SW5zcGVjdCBOZXdzIFBob3RvPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBob3RvLWJveFwiPlxuICAgICAgICAgICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL3Bob3RvX2Z1bGwucG5nXCIgYWx0PVwiR3JlZW5maWVsZCBQbGF6YSBSaWJib24gQ3V0dGluZ1wiIGNsYXNzPVwicGhvdG8taW1nXCIgLz5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwaG90by1jcm9wLWJhZGdlXCIgaWQ9XCJwaG90by1jcm9wLWJhZGdlXCI+Q1JPUFBFRCBGUkFNRSBcdTIwMTQgVEFQIFRPIEVYUEFORDwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgPHAgY2xhc3M9XCJwaG90by1jYXB0aW9uXCIgaWQ9XCJwaG90by1jYXB0aW9uXCI+XG4gICAgICAgICAgICAgICAgICAgIFwiU21pbGVzIGFsbCBhcm91bmQgYXQgdGhlIEdyZWVuZmllbGQgUGxhemEgc2l0ZSBhbm5vdW5jZW1lbnQgdGhpcyBtb3JuaW5nLlwiXG4gICAgICAgICAgICAgICAgICA8L3A+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2x1ZS1yZXZlYWwtbm90ZSBoaWRkZW5cIiBpZD1cIm5vdGUtcGhvdG9cIj48L2Rpdj5cbiAgICAgICAgICAgICAgICA8L2J1dHRvbj5cblxuICAgICAgICAgICAgICAgIDwhLS0gQVJUSUNMRSBDT1BZICsgT01JVFRFRCBDT1VOVEVSLURBVEEgSE9UU1BPVCAtLT5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYXJ0aWNsZS1ib2R5LWdyaWRcIj5cbiAgICAgICAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwiYXJ0aWNsZS1jb3B5XCI+XG4gICAgICAgICAgICAgICAgICAgICAgT0FLUklER0UgXHUyMDE0IFRvbmlnaHQgYXQgNzowMCBQTSwgdG93biByZXNpZGVudHMgd2lsbCBnYXRoZXIgdG8gdm90ZSBvbiByZXpvbmluZyBXaWxsb3cgQ3JlZWtcdTIwMTlzIGVkZ2UgZm9yIEdyZWVuZmllbGQgUGxhemEsIGEgc2xlZWsgcmV0YWlsIGFuZCBsdXh1cnkgY29uZG8gY29tcGxleC5cbiAgICAgICAgICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgICAgICAgICA8cCBjbGFzcz1cImFydGljbGUtY29weVwiPlxuICAgICAgICAgICAgICAgICAgICAgIFByb2plY3QgYm9vc3RlcnMgc2F5IHRoZSBkZXZlbG9wbWVudCBicmluZ3MgbW9kZXJuIGVuZXJneSBhbmQgZnJlc2ggc3RvcmVmcm9udHMuIFwiQW55b25lIHdobyBsb3ZlcyBPYWtyaWRnZSBzaG91bGQgdm90ZSBZRVMgdG9uaWdodCB3aXRob3V0IGRlbGF5LFwiIHRoZSBhcnRpY2xlIHVyZ2VzLlxuICAgICAgICAgICAgICAgICAgICA8L3A+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJob3RzcG90XCIgZGF0YS1jbHVlPVwiY291bnRlcmRhdGFcIiBpZD1cImhzLWNvdW50ZXJkYXRhXCI+XG4gICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaG90c3BvdC10YWdcIiBpZD1cInRhZy1jb3VudGVyZGF0YVwiPkluc3BlY3QgRmFjdCBCb3g8L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNhbGxvdXQtdGl0bGVcIj5CWSBUSEUgTlVNQkVSUzwvZGl2PlxuICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jYWxsb3V0LWJpZ1wiPis0MCBOZXcgUmV0YWlsIEpvYnMhPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwiYXJ0aWNsZS1jb3B5XCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjA7XCI+XG4gICAgICAgICAgICAgICAgICAgICAgXCJQcm9qZWN0ZWQgdG8gYWRkIDQwIHBhcnQtdGltZSBqb2JzIGFuZCBtb2Rlcm5pemUgdGhlIGVhc3QgY29ycmlkb3IuXCJcbiAgICAgICAgICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2x1ZS1yZXZlYWwtbm90ZSBoaWRkZW5cIiBpZD1cIm5vdGUtY291bnRlcmRhdGFcIj48L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgICA8IS0tIFRBQiAyOiBERVZFTE9QRVIgRklOQU5DSUFMIERJU0NMT1NVUkUgLS0+XG4gICAgICAgICAgICAgIDxkaXYgaWQ9XCJwYW5lLWRpc2Nsb3N1cmVcIiBjbGFzcz1cImhpZGRlblwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkaXNjbG9zdXJlLWhlYWRlclwiPlxuICAgICAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICAgICAgPGgzIGNsYXNzPVwiZGlzY2xvc3VyZS10aXRsZVwiPlBVQkxJQyBGSU5BTkNJQUwgRElTQ0xPU1VSRSBcdTIwMTQgRk9STSA0QjwvaDM+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYXBlci1tZXRhXCI+RklMRVI6IEFQRVggTEFORCBHUk9VUCAoR1JFRU5GSUVMRCBQTEFaQSBERVZFTE9QRVIpIFx1MjAyMiBRNDwvZGl2PlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImh1ZC1idG5cIiBzdHlsZT1cImNvbG9yOiMxZTI5M2I7Ym9yZGVyLWNvbG9yOiM5NGEzYjg7YmFja2dyb3VuZDojZmZmO1wiIGlkPVwiYnRuLWJhY2stYXJ0aWNsZVwiPlxuICAgICAgICAgICAgICAgICAgICBCYWNrIHRvIEFydGljbGVcbiAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRpc2Nsb3N1cmUtYmFubmVyXCIgaWQ9XCJkaXNjbG9zdXJlLWluc3RydWN0aW9uXCI+XG4gICAgICAgICAgICAgICAgICBDcm9zcy1SZWZlcmVuY2UgVGFzazogQ2xpY2sgdGhlIHBheW1lbnQgcmVjb3JkIGJlbG93IHRoYXQgcHJvdmVzIHdobyBmdW5kZWQgdGhlIFwiT2FrcmlkZ2UgQ2l2aWMgUGFydG5lcnNcIiBmZWF0dXJlIGluIFRoZSBPYWtyaWRnZSBEYWlseS5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkaXNjbG9zdXJlLWxpc3RcIiBpZD1cImRpc2Nsb3N1cmUtbGlzdFwiPjwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvc2VjdGlvbj5cblxuICAgICAgICAgIDwhLS0gUklHSFQ6IDUgQ09SRSBNRURJQSBMSVRFUkFDWSBRVUVTVElPTlMgQ0hFQ0tMSVNUIC0tPlxuICAgICAgICAgIDxhc2lkZSBjbGFzcz1cInNpZGViYXItcGFuZWwgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cInNpZGViYXItaGVhZGluZ1wiPjUgQ29yZSBRdWVzdGlvbnM8L2gyPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJzaWRlYmFyLXN1YlwiPkFzayB0aGVzZSBiZWZvcmUgdHJ1c3Rpbmcgb3Igc2hhcmluZyBhbnkgc3Rvcnk6PC9wPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInF1ZXN0aW9ucy1saXN0XCIgaWQ9XCJxdWVzdGlvbnMtbGlzdFwiPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNpZGViYXItZm9vdGVyXCI+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwidmVyZGljdC1jdGFcIiBpZD1cImJ0bi1vcGVuLXZlcmRpY3RcIj5cbiAgICAgICAgICAgICAgICBTdWJtaXQgQXVkaXQgVmVyZGljdCAoMC81KVxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvYXNpZGU+XG4gICAgICAgIDwvbWFpbj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8IS0tIE1PREFMIExBWUVSIChDT05DRVBUIENBUkRTIC8gVkVSRElDVCAvIFBBVVNFKSAtLT5cbiAgICAgIDxkaXYgaWQ9XCJtb2RhbC1sYXllclwiIGNsYXNzPVwibW9kYWwtYmFja2Ryb3AgaGlkZGVuXCI+PC9kaXY+XG5cbiAgICAgIDwhLS0gVE9BU1QgRkVFREJBQ0sgLS0+XG4gICAgICA8ZGl2IGlkPVwidG9hc3QtYmFubmVyXCIgY2xhc3M9XCJ0b2FzdC1iYW5uZXIgaGlkZGVuXCI+PC9kaXY+XG5cbiAgICAgIDwhLS0gRkxPQVRJTkcgTUFHTklGWUlORyBMRU5TIE9WRVIgRE9TU0lFUlMgLS0+XG4gICAgICA8ZGl2IGlkPVwibGVucy1jdXJzb3JcIiBjbGFzcz1cImxlbnMtY3Vyc29yXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+XG4gICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvbWFnbmlmeWluZ19sZW5zLnBuZ1wiIGFsdD1cIlwiIC8+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5nYW1lU2hlbGwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2dhbWUtc2hlbGwnKSE7XG4gICAgdGhpcy5odWRDbG9jayA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjaHVkLWNsb2NrJykhO1xuICAgIHRoaXMuaHVkU2NvcmUgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC1zY29yZScpITtcbiAgICB0aGlzLmh1ZENsdWVzID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNodWQtY2x1ZXMnKSE7XG4gICAgdGhpcy5wYXVzZUJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXBhdXNlJykhO1xuICAgIHRoaXMubXV0ZUJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW11dGUnKSE7XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lciA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdHV0b3JpYWwtYmFubmVyJykhO1xuICAgIHRoaXMudHV0b3JpYWxUYWcgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3R1dG9yaWFsLXRhZycpITtcbiAgICB0aGlzLnR1dG9yaWFsVGV4dCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdHV0b3JpYWwtdGV4dCcpITtcblxuICAgIHRoaXMudGFiQXJ0aWNsZUJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdGFiLWFydGljbGUnKSE7XG4gICAgdGhpcy50YWJEaXNjbG9zdXJlQnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyN0YWItZGlzY2xvc3VyZScpITtcbiAgICB0aGlzLmFydGljbGVQYW5lID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNwYW5lLWFydGljbGUnKSE7XG4gICAgdGhpcy5kaXNjbG9zdXJlUGFuZSA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjcGFuZS1kaXNjbG9zdXJlJykhO1xuICAgIHRoaXMucXVlc3Rpb25zTGlzdCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjcXVlc3Rpb25zLWxpc3QnKSE7XG4gICAgdGhpcy52ZXJkaWN0Q3RhQnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tb3Blbi12ZXJkaWN0JykhO1xuXG4gICAgdGhpcy5tb2RhbExheWVyID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNtb2RhbC1sYXllcicpITtcbiAgICB0aGlzLnRvYXN0RWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3RvYXN0LWJhbm5lcicpITtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBsZW5zRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJyNsZW5zLWN1cnNvcicpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIuc2V0UG9pbnRlcihlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBpZiAobGVuc0VsICYmIGUucG9pbnRlclR5cGUgIT09ICd0b3VjaCcpIHtcbiAgICAgICAgY29uc3Qgc25hcCA9IHRoaXMuY29udHJvbGxlci5nZXRTbmFwc2hvdCgpO1xuICAgICAgICBjb25zdCBzaG93TGVucyA9XG4gICAgICAgICAgc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhc25hcC5hY3RpdmVDb25jZXB0ICYmICFzbmFwLnZlcmRpY3RNb2RhbE9wZW4gJiYgIXNuYXAucGF1c2VkO1xuICAgICAgICBsZW5zRWwuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIHNob3dMZW5zKTtcbiAgICAgICAgaWYgKHNob3dMZW5zKSB7XG4gICAgICAgICAgbGVuc0VsLnN0eWxlLnRyYW5zZm9ybSA9IGB0cmFuc2xhdGUoJHtlLmNsaWVudFggLSAyMn1weCwgJHtlLmNsaWVudFkgLSAyMn1weClgO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBidXMub24oJ2Z4OnB1bHNlJywgKHBheWxvYWQpID0+IHtcbiAgICAgIGlmIChwYXlsb2FkLnggPT09IHVuZGVmaW5lZCB8fCBwYXlsb2FkLnkgPT09IHVuZGVmaW5lZCkgcmV0dXJuO1xuICAgICAgY29uc3QgcmluZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcmluZy5jbGFzc05hbWUgPSAnbGVucy1wdWxzZS1meCc7XG4gICAgICByaW5nLnN0eWxlLmxlZnQgPSBgJHtwYXlsb2FkLnh9cHhgO1xuICAgICAgcmluZy5zdHlsZS50b3AgPSBgJHtwYXlsb2FkLnl9cHhgO1xuICAgICAgaWYgKHBheWxvYWQuY29sb3IgPT09IDB4ZWFiMzA4KSB7XG4gICAgICAgIHJpbmcuc3R5bGUuYm9yZGVyQ29sb3IgPSAnI2VhYjMwOCc7XG4gICAgICB9XG4gICAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQocmluZyk7XG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiByaW5nLnJlbW92ZSgpLCA1NjApO1xuICAgIH0pO1xuXG4gICAgLy8gVGl0bGUgc2NyZWVuIGJ1dHRvbnNcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zdGFydC1hdWRpdCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY29udHJvbGxlci5zdGFydEF1ZGl0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tdGl0bGUtbXV0ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9ucygpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIEhVRCBjb250cm9sc1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWhpbnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIudHJpZ2dlckhpbnQoKTtcbiAgICB9KTtcbiAgICB0aGlzLnBhdXNlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jb250cm9sbGVyLnRvZ2dsZVBhdXNlKCk7XG4gICAgfSk7XG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b25zKCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc2tpcC10dXRvcmlhbCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY29udHJvbGxlci5za2lwVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIC8vIEZvbGRlciB0YWJzXG4gICAgdGhpcy50YWJBcnRpY2xlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jb250cm9sbGVyLnNldEFjdGl2ZVRhYignYXJ0aWNsZScpO1xuICAgIH0pO1xuICAgIHRoaXMudGFiRGlzY2xvc3VyZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY29udHJvbGxlci5zZXRBY3RpdmVUYWIoJ2Rpc2Nsb3N1cmUnKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1iYWNrLWFydGljbGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIuc2V0QWN0aXZlVGFiKCdhcnRpY2xlJyk7XG4gICAgfSk7XG5cbiAgICAvLyBBcnRpY2xlIGhvdHNwb3RzXG4gICAgY29uc3QgaG90c3BvdHMgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5ob3RzcG90W2RhdGEtY2x1ZV0nKTtcbiAgICBob3RzcG90cy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgIGNvbnN0IGNsdWVJZCA9IGJ0bi5kYXRhc2V0LmNsdWUgYXMgQ2x1ZUlkO1xuICAgICAgICBjb25zdCByZWN0ID0gYnRuLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgICBjb25zdCBjeCA9IGUuY2xpZW50WCB8fCByZWN0LmxlZnQgKyByZWN0LndpZHRoIC8gMjtcbiAgICAgICAgY29uc3QgY3kgPSBlLmNsaWVudFkgfHwgcmVjdC50b3AgKyByZWN0LmhlaWdodCAvIDI7XG4gICAgICAgIHRoaXMuY29udHJvbGxlci5pbnNwZWN0Q2x1ZShjbHVlSWQsIGN4LCBjeSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIFZlcmRpY3QgQ1RBXG4gICAgdGhpcy52ZXJkaWN0Q3RhQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jb250cm9sbGVyLm9wZW5WZXJkaWN0TW9kYWwoKTtcbiAgICB9KTtcblxuICAgIC8vIEV2ZW50IGJ1cyBsaXN0ZW5lcnNcbiAgICBidXMub24oJ3N0YXRlOmNoYW5nZWQnLCAoc3RhdGUpID0+IHRoaXMucmVuZGVyKHN0YXRlKSk7XG4gICAgYnVzLm9uKCd1aTp0b2FzdCcsIChtc2cpID0+IHRoaXMuc2hvd1RvYXN0KG1zZykpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9ucygpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIGNvbnN0IHRpdGxlTXV0ZSA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXRpdGxlLW11dGUnKTtcbiAgICBpZiAodGl0bGVNdXRlKSB0aXRsZU11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTb3VuZDogT0ZGJyA6ICdTb3VuZDogT04nO1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCc7XG4gICAgdGhpcy5tdXRlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIG11dGVkKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RFbC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gbnVsbDtcbiAgICB9LCAzNjAwKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbnMoKTtcblxuICAgIC8vIFRpdGxlIHZzIFBsYXlpbmcgc2hlbGxcbiAgICBjb25zdCBvblRpdGxlID0gc3RhdGUuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFvblRpdGxlKTtcbiAgICB0aGlzLmdhbWVTaGVsbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBvblRpdGxlKTtcbiAgICBpZiAob25UaXRsZSkge1xuICAgICAgdGhpcy5tb2RhbExheWVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEhVRCBjb3VudGVyc1xuICAgIHRoaXMuaHVkQ2x1ZXMudGV4dENvbnRlbnQgPSBgQ2x1ZXM6ICR7c3RhdGUuZm91bmRDbHVlcy5sZW5ndGh9LzVgO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgU2NvcmU6ICR7c3RhdGUuc2NvcmV9YDtcbiAgICB0aGlzLmh1ZENsb2NrLnRleHRDb250ZW50ID0gYE9OIEFJUiAke2Zvcm1hdENsb2NrKHN0YXRlLnRpbWVSZW1haW5pbmcpfWA7XG4gICAgdGhpcy5odWRDbG9jay5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCBzdGF0ZS50aW1lUmVtYWluaW5nIDw9IDQ1KTtcbiAgICB0aGlzLnBhdXNlQnRuLnRleHRDb250ZW50ID0gc3RhdGUucGF1c2VkID8gJ1Jlc3VtZScgOiAnUGF1c2UnO1xuICAgIHRoaXMucGF1c2VCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc3RhdGUucGF1c2VkKTtcblxuICAgIC8vIFR1dG9yaWFsIGJhbm5lclxuICAgIGNvbnN0IHR1dFN0ZXAgPSB0aGlzLmNvbnRyb2xsZXIuZ2V0QWN0aXZlVHV0b3JpYWxTdGVwKCk7XG4gICAgaWYgKHR1dFN0ZXAgJiYgIXN0YXRlLnZlcmRpY3RTdWJtaXR0ZWQpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnR1dG9yaWFsVGFnLnRleHRDb250ZW50ID0gdHV0U3RlcC50YWc7XG4gICAgICB0aGlzLnR1dG9yaWFsVGV4dC50ZXh0Q29udGVudCA9IHR1dFN0ZXAubWVzc2FnZTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBUYWJzXG4gICAgY29uc3QgaXNBcnRpY2xlID0gc3RhdGUuYWN0aXZlVGFiID09PSAnYXJ0aWNsZSc7XG4gICAgdGhpcy50YWJBcnRpY2xlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGlzQXJ0aWNsZSk7XG4gICAgdGhpcy50YWJEaXNjbG9zdXJlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsICFpc0FydGljbGUpO1xuICAgIHRoaXMuYXJ0aWNsZVBhbmUuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzQXJ0aWNsZSk7XG4gICAgdGhpcy5kaXNjbG9zdXJlUGFuZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc0FydGljbGUpO1xuXG4gICAgY29uc3QgbmVlZHNDcm9zc1JlZiA9IHN0YXRlLnNwb25zb3JTdGFydGVkICYmICFzdGF0ZS5zcG9uc29yTGlua2VkO1xuICAgIHRoaXMudGFiRGlzY2xvc3VyZUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdwdWxzZS1hdHRlbnRpb24nLCBuZWVkc0Nyb3NzUmVmICYmIGlzQXJ0aWNsZSk7XG4gICAgdGhpcy5yb290XG4gICAgICAucXVlcnlTZWxlY3RvcignI2Rpc2Nsb3N1cmUtZG90JylcbiAgICAgID8uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIW5lZWRzQ3Jvc3NSZWYpO1xuXG4gICAgLy8gSG90c3BvdHMgc3RhdGVcbiAgICBjb25zdCBoaW50U3RhdGUgPSB0aGlzLmNvbnRyb2xsZXIuZ2V0SGludFN0YXRlKCk7XG4gICAgY29uc3QgY2x1ZUlkczogQ2x1ZUlkW10gPSBbJ2hlYWRsaW5lJywgJ2J5bGluZScsICdzcG9uc29yJywgJ3Bob3RvJywgJ2NvdW50ZXJkYXRhJ107XG4gICAgY2x1ZUlkcy5mb3JFYWNoKChpZCkgPT4ge1xuICAgICAgY29uc3QgZWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYCNocy0ke2lkfWApO1xuICAgICAgY29uc3QgdGFnID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGAjdGFnLSR7aWR9YCk7XG4gICAgICBjb25zdCBub3RlID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGAjbm90ZS0ke2lkfWApO1xuICAgICAgaWYgKCFlbCB8fCAhdGFnIHx8ICFub3RlKSByZXR1cm47XG5cbiAgICAgIGNvbnN0IGZvdW5kID0gc3RhdGUuZm91bmRDbHVlcy5pbmNsdWRlcyhpZCk7XG4gICAgICBjb25zdCBpc1Nwb25zb3JQZW5kaW5nID0gaWQgPT09ICdzcG9uc29yJyAmJiBzdGF0ZS5zcG9uc29yU3RhcnRlZCAmJiAhc3RhdGUuc3BvbnNvckxpbmtlZDtcbiAgICAgIGNvbnN0IGlzR3VpZGVkID0gQm9vbGVhbih0dXRTdGVwICYmIHR1dFN0ZXAudGFyZ2V0Q2x1ZSA9PT0gaWQgJiYgIWZvdW5kKTtcbiAgICAgIGNvbnN0IGlzSGludGVkID0gaGludFN0YXRlLmNsdWUgPT09IGlkO1xuXG4gICAgICBlbC5jbGFzc0xpc3QudG9nZ2xlKCdmb3VuZCcsIGZvdW5kKTtcbiAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ25lZWRzLWxpbmsnLCBpc1Nwb25zb3JQZW5kaW5nKTtcbiAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ2d1aWRlZCcsIGlzR3VpZGVkKTtcbiAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpbnRlZCcsIGlzSGludGVkKTtcblxuICAgICAgaWYgKGZvdW5kKSB7XG4gICAgICAgIHRhZy50ZXh0Q29udGVudCA9IGBWRVJJRklFRCBcdTIwMjIgJHtDQVNFXzFfQ0xVRVNbaWRdLmxhYmVsfWA7XG4gICAgICAgIG5vdGUudGV4dENvbnRlbnQgPSBDQVNFXzFfQ0xVRVNbaWRdLnJldmVhbE5vdGU7XG4gICAgICAgIG5vdGUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9IGVsc2UgaWYgKGlzU3BvbnNvclBlbmRpbmcpIHtcbiAgICAgICAgdGFnLnRleHRDb250ZW50ID0gJ0NST1NTLVJFRkVSRU5DRSBJTiBESVNDTE9TVVJFIFRBQic7XG4gICAgICAgIG5vdGUudGV4dENvbnRlbnQgPVxuICAgICAgICAgICdTdGVwIDI6IE9wZW4gdGhlIFwiRmluYW5jaWFsIERpc2Nsb3N1cmVcIiB0YWIgYWJvdmUgYW5kIGNsaWNrIHRoZSBtYXRjaGluZyBwYXltZW50IHRvIFRoZSBPYWtyaWRnZSBEYWlseSEnO1xuICAgICAgICBub3RlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGFnLnRleHRDb250ZW50ID0gYEluc3BlY3QgJHtDQVNFXzFfQ0xVRVNbaWRdLmxhYmVsfWA7XG4gICAgICAgIG5vdGUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBQaG90byBjcm9wIGJhZGdlIGNvcHlcbiAgICBjb25zdCBwaG90b0JhZGdlID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNwaG90by1jcm9wLWJhZGdlJyk7XG4gICAgY29uc3QgcGhvdG9DYXB0aW9uID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNwaG90by1jYXB0aW9uJyk7XG4gICAgaWYgKHBob3RvQmFkZ2UgJiYgcGhvdG9DYXB0aW9uKSB7XG4gICAgICBpZiAoc3RhdGUuZm91bmRDbHVlcy5pbmNsdWRlcygncGhvdG8nKSkge1xuICAgICAgICBwaG90b0JhZGdlLnRleHRDb250ZW50ID0gJ0ZVTEwgVU5DUk9QUEVEIFBIT1RPIFJFVkVBTEVEISc7XG4gICAgICAgIHBob3RvQ2FwdGlvbi50ZXh0Q29udGVudCA9XG4gICAgICAgICAgJ09yaWdpbmFsIHdpZGUgc2hvdDogUmVzaWRlbnRzIHByb3Rlc3QgcGFyayBsb3NzIGFuZCB0cmFmZmljIHJpZ2h0IGJlc2lkZSB0aGUgZGV2ZWxvcGVyXHUyMDE5cyBidWxsZG96ZXIhJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHBob3RvQmFkZ2UudGV4dENvbnRlbnQgPSAnQ1JPUFBFRCBGUkFNRSBcdTIwMTQgVEFQIFRPIEVYUEFORCc7XG4gICAgICAgIHBob3RvQ2FwdGlvbi50ZXh0Q29udGVudCA9XG4gICAgICAgICAgJ1wiU21pbGVzIGFsbCBhcm91bmQgYXQgdGhlIEdyZWVuZmllbGQgUGxhemEgc2l0ZSBhbm5vdW5jZW1lbnQgdGhpcyBtb3JuaW5nLlwiJztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEaXNjbG9zdXJlIGxpc3QgcmVuZGVyaW5nXG4gICAgdGhpcy5yZW5kZXJEaXNjbG9zdXJlTGlzdChzdGF0ZSwgaGludFN0YXRlLmRpc2Nsb3N1cmVJZCwgdHV0U3RlcD8udGFyZ2V0RGlzY2xvc3VyZUlkKTtcblxuICAgIC8vIDUgQ29yZSBRdWVzdGlvbnMgY2hlY2tsaXN0XG4gICAgdGhpcy5yZW5kZXJRdWVzdGlvbnNMaXN0KHN0YXRlKTtcblxuICAgIC8vIFZlcmRpY3QgQ1RBIGJ1dHRvblxuICAgIGNvbnN0IHJlYWR5ID0gc3RhdGUuZm91bmRDbHVlcy5sZW5ndGggPj0gNCB8fCBzdGF0ZS50aW1lUmVtYWluaW5nID09PSAwO1xuICAgIHRoaXMudmVyZGljdEN0YUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdyZWFkeScsIHJlYWR5KTtcbiAgICB0aGlzLnZlcmRpY3RDdGFCdG4udGV4dENvbnRlbnQgPSBzdGF0ZS52ZXJkaWN0U3VibWl0dGVkXG4gICAgICA/ICdWaWV3IEF1ZGl0IFJlc3VsdHMnXG4gICAgICA6IGBTdWJtaXQgQXVkaXQgVmVyZGljdCAoJHtzdGF0ZS5mb3VuZENsdWVzLmxlbmd0aH0vNSlgO1xuXG4gICAgLy8gTW9kYWxzXG4gICAgdGhpcy5yZW5kZXJNb2RhbChzdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckRpc2Nsb3N1cmVMaXN0KFxuICAgIHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgICBoaW50ZWRJZDogc3RyaW5nIHwgbnVsbCxcbiAgICBndWlkZWRJZD86IHN0cmluZ1xuICApOiB2b2lkIHtcbiAgICBjb25zdCBsaXN0ID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNkaXNjbG9zdXJlLWxpc3QnKTtcbiAgICBjb25zdCBiYW5uZXIgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2Rpc2Nsb3N1cmUtaW5zdHJ1Y3Rpb24nKTtcbiAgICBpZiAoIWxpc3QgfHwgIWJhbm5lcikgcmV0dXJuO1xuXG4gICAgaWYgKHN0YXRlLnNwb25zb3JMaW5rZWQpIHtcbiAgICAgIGJhbm5lci50ZXh0Q29udGVudCA9XG4gICAgICAgICdGdW5kaW5nIFRyYWlsIFZlcmlmaWVkISBBcGV4IExhbmQgR3JvdXAgcGFpZCAkMTgsNTAwIHRocm91Z2ggXCJPYWtyaWRnZSBDaXZpYyBQYXJ0bmVyc1wiIHRvIHJ1biB0aGlzIHN0b3J5LiBSZXR1cm4gdG8gdGhlIE5ld3MgQXJ0aWNsZSB0YWIgdG8gY2hlY2sgdGhlIHJlbWFpbmluZyBjbHVlcy4nO1xuICAgIH0gZWxzZSB7XG4gICAgICBiYW5uZXIudGV4dENvbnRlbnQgPVxuICAgICAgICAnQ3Jvc3MtUmVmZXJlbmNlIFRhc2s6IENsaWNrIHRoZSBwYXltZW50IHJlY29yZCBiZWxvdyB0aGF0IHByb3ZlcyB3aG8gZnVuZGVkIHRoZSBcIk9ha3JpZGdlIENpdmljIFBhcnRuZXJzXCIgZmVhdHVyZSBpbiBUaGUgT2FrcmlkZ2UgRGFpbHkuJztcbiAgICB9XG5cbiAgICBsaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIERJU0NMT1NVUkVfRU5UUklFUy5mb3JFYWNoKChlbnRyeSkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdkaXNjbG9zdXJlLXJvdyc7XG4gICAgICBpZiAoZW50cnkuaXNTcG9uc29yTWF0Y2ggJiYgc3RhdGUuc3BvbnNvckxpbmtlZCkge1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnbWF0Y2hlZCcpO1xuICAgICAgfVxuICAgICAgaWYgKCFzdGF0ZS5zcG9uc29yTGlua2VkICYmIChoaW50ZWRJZCA9PT0gZW50cnkuaWQgfHwgKGd1aWRlZElkID09PSBlbnRyeS5pZCAmJiBzdGF0ZS5hY3RpdmVUYWIgPT09ICdkaXNjbG9zdXJlJykpKSB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdoaW50ZWQnKTtcbiAgICAgIH1cblxuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImRpc2Nsb3N1cmUtdG9wXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJkaXNjbG9zdXJlLWFtb3VudFwiPiR7ZW50cnkuYW1vdW50fTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImRpc2Nsb3N1cmUtZGF0ZVwiPiR7ZW50cnkuZGF0ZX0gJHtlbnRyeS5pc1Nwb25zb3JNYXRjaCAmJiBzdGF0ZS5zcG9uc29yTGlua2VkID8gJ1x1MjAyMiBMSU5LRUQgTUFUQ0gnIDogJyd9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRpc2Nsb3N1cmUtcGFydGllc1wiPiR7ZW50cnkuZnJvbX0gXHUyMTkyICR7ZW50cnkudG99PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkaXNjbG9zdXJlLW1lbW9cIj4ke2VudHJ5Lm1lbW99PC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBjb25zdCByZWN0ID0gYnRuLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgICBjb25zdCBvayA9IHRoaXMuY29udHJvbGxlci5zZWxlY3REaXNjbG9zdXJlKFxuICAgICAgICAgIGVudHJ5LmlkLFxuICAgICAgICAgIGUuY2xpZW50WCB8fCByZWN0LmxlZnQgKyByZWN0LndpZHRoIC8gMixcbiAgICAgICAgICBlLmNsaWVudFkgfHwgcmVjdC50b3AgKyByZWN0LmhlaWdodCAvIDJcbiAgICAgICAgKTtcbiAgICAgICAgaWYgKCFvaykge1xuICAgICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCd3cm9uZy1zaGFrZScpO1xuICAgICAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCd3cm9uZy1zaGFrZScpLCAzNjApO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgbGlzdC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJRdWVzdGlvbnNMaXN0KHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMucXVlc3Rpb25zTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBNRURJQV9RVUVTVElPTlMuZm9yRWFjaCgocSkgPT4ge1xuICAgICAgY29uc3QgYW5zd2VyZWQgPSBzdGF0ZS5mb3VuZENsdWVzLmluY2x1ZGVzKHEuY2x1ZUlkKTtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gYHF1ZXN0aW9uLWl0ZW0ke2Fuc3dlcmVkID8gJyBhbnN3ZXJlZCcgOiAnJ31gO1xuICAgICAgaXRlbS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJxdWVzdGlvbi1jaGVja1wiPiR7YW5zd2VyZWQgPyAnXHUyNzEzJyA6IHEubnVtYmVyfTwvZGl2PlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJxdWVzdGlvbi10aXRsZVwiPiR7cS5xdWVzdGlvbn08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicXVlc3Rpb24tYW5zd2VyXCI+JHthbnN3ZXJlZCA/IHEuc2hvcnRBbnN3ZXIgOiAnSW5zcGVjdCB0aGUgZG9zc2llciB0byBmaW5kIG91dC4uLid9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMucXVlc3Rpb25zTGlzdC5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTW9kYWwoc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgLy8gUHJpb3JpdHkgMTogUGxhaW4tbGFuZ3VhZ2UgQ29uY2VwdCBFeHBsYW5hdGlvbiBDYXJkXG4gICAgaWYgKHN0YXRlLmFjdGl2ZUNvbmNlcHQpIHtcbiAgICAgIGNvbnN0IGMgPSBzdGF0ZS5hY3RpdmVDb25jZXB0O1xuICAgICAgdGhpcy5tb2RhbExheWVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5tb2RhbExheWVyLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+JHtjLnF1ZXN0aW9uTGFiZWx9PC9kaXY+XG4gICAgICAgICAgPGgzIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5NZWRpYSBMaXRlcmFjeSBUZXJtOiAke2MudGVybX08L2gzPlxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPiR7Yy5wbGFpbkRlZmluaXRpb259PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10aXBcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+UmVhbC1Xb3JsZCBIYWJpdDo8L3N0cm9uZz4gJHtjLnJlYWxXb3JsZFRpcH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLWNsb3NlLWNvbmNlcHRcIj5Hb3QgSXQhIENvbnRpbnVlPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMubW9kYWxMYXllclxuICAgICAgICAucXVlcnlTZWxlY3RvcignI2J0bi1jbG9zZS1jb25jZXB0JylcbiAgICAgICAgPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5kaXNtaXNzQ29uY2VwdCgpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBQcmlvcml0eSAyOiBWZXJkaWN0IFNlbGVjdGlvbiBvciBDYXNlIENvbXBsZXRlIFJlc3VsdHNcbiAgICBpZiAoc3RhdGUudmVyZGljdE1vZGFsT3Blbikge1xuICAgICAgdGhpcy5tb2RhbExheWVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgaWYgKCFzdGF0ZS52ZXJkaWN0U3VibWl0dGVkKSB7XG4gICAgICAgIHRoaXMubW9kYWxMYXllci5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5UT1dOIE1FRVRJTkcgQlJPQURDQVNUIEFVRElUPC9kaXY+XG4gICAgICAgICAgICA8aDMgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlJhdGUgVGhpcyBTdG9yeVx1MjAxOXMgVHJhbnNwYXJlbmN5PC9oMz5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgICAgICBZb3UgdW5jb3ZlcmVkIDxzdHJvbmc+JHtzdGF0ZS5mb3VuZENsdWVzLmxlbmd0aH0gb2YgNTwvc3Ryb25nPiBjbHVlcy4gQmFzZWQgb24geW91ciBldmlkZW5jZSwgaG93IHNob3VsZCB3ZSBsYWJlbCA8ZW0+XCJHcmVlbmZpZWxkIFBsYXphOiBBIFdpbiBmb3IgRXZlcnlvbmUhXCI8L2VtPiBiZWZvcmUgdG9uaWdodFx1MjAxOXMgdm90ZT9cbiAgICAgICAgICAgIDwvcD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2ZXJkaWN0LW9wdGlvbnNcIiBpZD1cInZlcmRpY3Qtb3B0aW9uc1wiPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgaWQ9XCJidG4tY2FuY2VsLXZlcmRpY3RcIj5LZWVwIEluc3BlY3Rpbmc8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiYnRuLXN0YW1wLXZlcmRpY3RcIj5TdGFtcCBWZXJkaWN0PC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgICAgY29uc3Qgb3B0Q29udGFpbmVyID0gdGhpcy5tb2RhbExheWVyLnF1ZXJ5U2VsZWN0b3IoJyN2ZXJkaWN0LW9wdGlvbnMnKSE7XG4gICAgICAgIFZFUkRJQ1RfT1BUSU9OUy5mb3JFYWNoKChvcHQpID0+IHtcbiAgICAgICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICAgIGJ0bi5jbGFzc05hbWUgPSBgdmVyZGljdC1vcHRpb24ke3N0YXRlLnNlbGVjdGVkVmVyZGljdCA9PT0gb3B0LmlkID8gJyBzZWxlY3RlZCcgOiAnJ31gO1xuICAgICAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidmVyZGljdC1vcHRpb24tdGl0bGVcIj4ke29wdC50aXRsZX08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2ZXJkaWN0LW9wdGlvbi1kZXNjXCI+JHtvcHQuZGVzY3JpcHRpb259PC9kaXY+XG4gICAgICAgICAgYDtcbiAgICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIuc2VsZWN0VmVyZGljdE9wdGlvbihvcHQuaWQpKTtcbiAgICAgICAgICBvcHRDb250YWluZXIuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgdGhpcy5tb2RhbExheWVyXG4gICAgICAgICAgLnF1ZXJ5U2VsZWN0b3IoJyNidG4tY2FuY2VsLXZlcmRpY3QnKVxuICAgICAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIuY2xvc2VWZXJkaWN0TW9kYWwoKSk7XG4gICAgICAgIHRoaXMubW9kYWxMYXllclxuICAgICAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLXN0YW1wLXZlcmRpY3QnKVxuICAgICAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIuc3VibWl0VmVyZGljdCgpKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGhlYWRpbmcgPSBzdGF0ZS52ZXJkaWN0Q29ycmVjdFxuICAgICAgICAgID8gJ0F1ZGl0IENvbXBsZXRlOiBIaWRkZW4gU3BvbnNvciBFeHBvc2VkISdcbiAgICAgICAgICA6ICdBdWRpdCBMb2dnZWQgXHUyMDE0IFJldmlldyB0aGUgRXZpZGVuY2UhJztcbiAgICAgICAgY29uc3Qgc3VtbWFyeSA9IHN0YXRlLnZlcmRpY3RDb3JyZWN0XG4gICAgICAgICAgPyAnU3BvdC1vbiBqdWRnbWVudCEgWW91IHByb3ZlZCBBcGV4IExhbmQgR3JvdXAgc2VjcmV0bHkgcGFpZCAkMTgsNTAwIGZvciB0aGlzIGFydGljbGUsIHVuY3JvcHBlZCB0aGUgaGlkZGVuIHByb3Rlc3QgcGhvdG8sIGFuZCBzdXJmYWNlZCB0aGUgbWlzc2luZyBwYXJrICYgdHJhZmZpYyBkYXRhIGJlZm9yZSB0aGUgdG93biB2b3RlLidcbiAgICAgICAgICA6ICdDbG9zZSEgVGFrZSBhbm90aGVyIGxvb2sgYXQgdGhlIEZ1bmRpbmcgVHJhaWwgYW5kIGNyb3BwZWQgcGhvdG86IEFwZXggTGFuZCBHcm91cCBzZWNyZXRseSBwYWlkICQxOCw1MDAgZm9yIHRoaXMgc3RvcnksIG1ha2luZyBpdCBcIk1pc2xlYWRpbmcgLyBVbmRpc2Nsb3NlZCBTcG9uc29yLlwiJztcblxuICAgICAgICBjb25zdCBiYWRnZXNIdG1sID1cbiAgICAgICAgICBzdGF0ZS5lYXJuZWRCYWRnZXMubGVuZ3RoID4gMFxuICAgICAgICAgICAgPyBzdGF0ZS5lYXJuZWRCYWRnZXNcbiAgICAgICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAgICAgKGIpID0+IGBcbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImVhcm5lZC1iYWRnZVwiIHRpdGxlPVwiJHtiLmRlc2NyaXB0aW9ufVwiPlxuICAgICAgICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9hdWRpdF9iYWRnZS5wbmdcIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgICAgICAgICAgPHNwYW4+JHtiLm5hbWV9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgICAgYFxuICAgICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgICAuam9pbignJylcbiAgICAgICAgICAgIDogJzxzcGFuIGNsYXNzPVwiZWFybmVkLWJhZGdlXCI+PHNwYW4+SnVuaW9yIEF1ZGl0b3I8L3NwYW4+PC9zcGFuPic7XG5cbiAgICAgICAgdGhpcy5tb2RhbExheWVyLmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlc3VsdHMtaGVyb1wiPlxuICAgICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL2F1ZGl0X2JhZGdlLnBuZ1wiIGFsdD1cIkF1ZGl0IFNlYWxcIiBjbGFzcz1cInJlc3VsdHMtc2VhbFwiIC8+XG4gICAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPkNBU0UgMDEgUkVQT1JUIFx1MjAyMiBGSU5BTCBTQ09SRTogJHtzdGF0ZS5zY29yZX08L2Rpdj5cbiAgICAgICAgICAgICAgICA8aDMgY2xhc3M9XCJtb2RhbC10aXRsZVwiIHN0eWxlPVwibWFyZ2luLWJvdHRvbTowO1wiPiR7aGVhZGluZ308L2gzPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtzdW1tYXJ5fTwvcD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYWRnZXMtcm93XCI+JHtiYWRnZXNIdG1sfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRpcFwiPlxuICAgICAgICAgICAgICA8c3Ryb25nPlRha2Vhd2F5IGZvciBSZWFsIExpZmU6PC9zdHJvbmc+IFdoZW5ldmVyIHlvdSByZWFkIGEgdmlyYWwgcG9zdCwgdmlkZW8sIG9yIGxvY2FsIHNjb29wLCBydW4gdGhlIDUgQ29yZSBRdWVzdGlvbnNcdTIwMTRlc3BlY2lhbGx5IDxlbT5XaG8gcGFpZCBmb3IgaXQ/PC9lbT4gYW5kIDxlbT5XaGF0IHdhcyBsZWZ0IG91dD88L2VtPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBpZD1cImJ0bi1yZXZpZXctZG9zc2llclwiPlJldmlldyBEb3NzaWVyPC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1wbGF5LWFnYWluXCI+UGxheSBDYXNlIEFnYWluPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgICAgdGhpcy5tb2RhbExheWVyXG4gICAgICAgICAgLnF1ZXJ5U2VsZWN0b3IoJyNidG4tcmV2aWV3LWRvc3NpZXInKVxuICAgICAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIucmV2aWV3RG9zc2llcigpKTtcbiAgICAgICAgdGhpcy5tb2RhbExheWVyXG4gICAgICAgICAgLnF1ZXJ5U2VsZWN0b3IoJyNidG4tcGxheS1hZ2FpbicpXG4gICAgICAgICAgPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5yZXNldENhc2UoKSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUHJpb3JpdHkgMzogUGF1c2UgT3ZlcmxheVxuICAgIGlmIChzdGF0ZS5wYXVzZWQgJiYgIXN0YXRlLnZlcmRpY3RTdWJtaXR0ZWQpIHtcbiAgICAgIHRoaXMubW9kYWxMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubW9kYWxMYXllci5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbW9kYWw9XCJ0cnVlXCIgc3R5bGU9XCJtYXgtd2lkdGg6NDIwcHg7dGV4dC1hbGlnbjpjZW50ZXI7XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPkJST0FEQ0FTVCBDTE9DSyBQQVVTRUQ8L2Rpdj5cbiAgICAgICAgICA8aDMgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlRha2UgWW91ciBUaW1lITwvaDM+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgICAgICBUaGUgVG93biBNZWV0aW5nIGNvdW50ZG93biBpcyBwYXVzZWQuIFJlYWR5IHRvIGtlZXAgaW52ZXN0aWdhdGluZyB0aGUgR3JlZW5maWVsZCBQbGF6YSBkb3NzaWVyP1xuICAgICAgICAgIDwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiIHN0eWxlPVwianVzdGlmeS1jb250ZW50OmNlbnRlcjtcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1yZXN1bWUtYXVkaXRcIj5SZXN1bWUgQXVkaXQ8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5tb2RhbExheWVyXG4gICAgICAgIC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJlc3VtZS1hdWRpdCcpXG4gICAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIucmVzdW1lKCkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMubW9kYWxMYXllci5jbGFzc0xpc3Qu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QUFFUixXQUFLLE9BQU87QUFDWixXQUFLLFNBQVM7QUFDZCxXQUFLLFdBQVc7QUFDaEIsV0FBSyxPQUFPLEtBQUssV0FBVyxZQUFZLENBQUM7QUFBQSxJQUMzQztBQUFBLElBUFU7QUFBQSxJQUNBO0FBQUEsSUExQkY7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBLGFBQTRCO0FBQUEsSUFhNUIsV0FBaUI7QUFDdkIsV0FBSyxLQUFLLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFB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SUFBSSxTQUFpQjtBQUNuQixtQkFBVyxJQUFJLE9BQU87QUFBQSxNQUN4QjtBQUFBLE1BQ0EsUUFBUTtBQUNOLG1CQUFXLE1BQU07QUFBQSxNQUNuQjtBQUFBLE1BQ0EsU0FBUztBQUNQLG1CQUFXLE9BQU87QUFBQSxNQUNwQjtBQUFBLE1BQ0EsYUFBYTtBQUNYLG1CQUFXLFdBQVc7QUFBQSxNQUN4QjtBQUFBLE1BQ0EsWUFBWSxRQUFnQjtBQUMxQixtQkFBVyxZQUFZLE1BQU07QUFBQSxNQUMvQjtBQUFBLE1BQ0EsaUJBQWlCLFNBQWlCO0FBQ2hDLG1CQUFXLGlCQUFpQixPQUFPO0FBQUEsTUFDckM7QUFBQSxNQUNBLGNBQWMsV0FBc0I7QUFDbEMsbUJBQVcsY0FBYyxTQUFTO0FBQUEsTUFDcEM7QUFBQSxNQUNBLFlBQVk7QUFDVixtQkFBVyxVQUFVO0FBQUEsTUFDdkI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
