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

  // ../tmp/pf-build-phaser-shim-i0cXIX/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-i0cXIX/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/MuseumScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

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

  // src/data/philosophy.ts
  var GLOSSARY = {
    material: {
      key: "material",
      label: "Material Continuity (Physical Stuff)",
      shortDef: "Being made of the exact same physical parts or atoms.",
      plainExplanation: "Material Continuity says something stays the same object only if it is still made of the same physical pieces (like the original oak planks or the original atoms in your body).",
      realWorldExample: "If you repair a wooden skateboard by replacing a cracked wheel, most of the original stuff is still there. If you replace EVERY single part, zero original physical stuff remains!"
    },
    pattern: {
      key: "pattern",
      label: "Functional Pattern (Form & Design)",
      shortDef: "Keeping the same shape, blueprint, and job over time.",
      plainExplanation: "Functional Pattern says identity comes from how parts are arranged and work together smoothly\u2014even when individual parts are gradually swapped out.",
      realWorldExample: "A river is always filled with brand-new water molecules every second, yet we still call it the same river because its path and flowing pattern continue!"
    },
    memory: {
      key: "memory",
      label: "Psychological Continuity (Continuous Memory)",
      shortDef: "Connected memories, personality, and personal history over time.",
      plainExplanation: "Psychological Continuity says you are the same person as your younger self because your memories, thoughts, and personality form an unbroken chain from day to day.",
      realWorldExample: "You remember your 6th birthday even though almost all the cells in your skin have been replaced since then\u2014your memory thread connects past-you and today-you."
    },
    numerical: {
      key: "numerical",
      label: "Numerical vs. Qualitative Identity",
      shortDef: "Being the ONE exact same thing vs. being two identical twins.",
      plainExplanation: "Qualitative Identity means two things look and act exactly alike (like two brand-new baseballs from the same factory). Numerical Identity means they are literally ONE single object.",
      realWorldExample: "If a copy machine prints an exact duplicate of your notebook, the two notebooks are qualitatively identical\u2014but numerically they are TWO separate notebooks!"
    },
    ship_of_theseus: {
      key: "ship_of_theseus",
      label: "Ship of Theseus Paradox",
      shortDef: "If every plank of a ship is replaced, is it still the same ship?",
      plainExplanation: "An ancient Greek thought experiment recorded by Plutarch: sailors replace every rotting plank of a historic ship one by one over many years. Later, someone builds a second ship from all the discarded old planks. Which one is the real ship?",
      realWorldExample: "Historic wooden ships in real museums (like the USS Constitution) have had over 85% of their timber replaced during repairs\u2014yet historians still treat it as the same ship!"
    }
  };
  var CRITERION_META = {
    material: {
      label: "Physical Stuff",
      hint: "Same original matter / atoms?",
      glossaryKey: "material"
    },
    pattern: {
      label: "Functional Pattern",
      hint: "Same working structure / form?",
      glossaryKey: "pattern"
    },
    memory: {
      label: "Continuous Memory",
      hint: "Unbroken history / memories?",
      glossaryKey: "memory"
    }
  };
  var CONCEPT_WIZARDS = {
    welcome_museum: {
      id: "welcome_museum",
      eyebrow: "Onboarding Step 1 of 3 \u2022 Welcome Explorer!",
      title: "Welcome to Paradox Shipyard",
      body: "You are a Metaphysics Explorer! Your mission is to test three famous identity puzzles, record observations in your Identity Logbook, and defend your conclusions in the Philosopher Courtroom.",
      example: "Controls: Walk with WASD / Arrow keys, or simply Click / Tap anywhere on the blueprint floor or directly on an exhibit table to inspect it!"
    },
    drydock_intro: {
      id: "drydock_intro",
      eyebrow: "Exhibit 1 \u2022 Ship of Theseus",
      title: "Gradual Replacement & The Two Ships",
      body: "Over 10 years, replace each original Oak plank with a fresh Pine plank. Watch the old Oak planks stack up in the Discard Pile\u2014then assemble a SECOND ship from them!",
      example: "Big Question: When Ship A has 100% new Pine planks and Ship B has 100% original Oak planks, which ship is the real Ship of Theseus?"
    },
    discard_assembly: {
      id: "discard_assembly",
      eyebrow: "New Paradox Unlocked!",
      title: "The Second Ship (Numerical vs. Qualitative)",
      body: "Whoa! Now there are TWO ships in the harbor. Ship A kept its unbroken sailing history and form (Functional Pattern), while Ship B has all the original wood (Material Continuity).",
      example: "Real-World Link: Museums, vintage guitars, and family houses face this exact question whenever worn parts are restored!"
    },
    biolab_intro: {
      id: "biolab_intro",
      eyebrow: "Exhibit 2 \u2022 Cell Regeneration Lab",
      title: "Are You Still Made of the Same Stuff?",
      body: "Human bodies are like living ships! Slide the timeline from Year 0 to Year 10 to see how fast skin, blood, stomach, and bone cells replace themselves while your Functional Pattern and Continuous Memory stay connected.",
      example: "Fun Science Fact: Your stomach lining renews in days and your outer skin renews in weeks\u2014yet nobody thinks you become a stranger every month!"
    },
    teleporter_intro: {
      id: "teleporter_intro",
      eyebrow: "Exhibit 3 \u2022 Teleporter & Mind Upload",
      title: "Copying vs. Moving a Mind",
      body: "Test two futuristic machines: first a Destructive Teleporter (scans and rebuilds you elsewhere), then a Copy Branch (leaves the original behind AND makes a digital copy).",
      example: "Real-World Link: Think about copying a video game save file to the cloud. Both files share the same memories up to the moment of copying\u2014then they branch into two separate lives!"
    },
    outage_intro: {
      id: "outage_intro",
      eyebrow: "Emergency Drill \u2022 Power Outage!",
      title: "Secure the Museum Breakers!",
      body: "A sudden museum power surge tripped the brass Backup Power Switches! Walk or tap the flashing red-amber breaker boxes around the hall (or hit Quick-Lock Logbook) before the timer runs out.",
      example: "Real-World Lab Skill: Scientists and engineers always back up their logbooks and check surge protection so valuable experiment data is never lost!"
    },
    courtroom_intro: {
      id: "courtroom_intro",
      eyebrow: "Exhibit 4 \u2022 Philosopher Courtroom",
      title: "Present Your Logbook Evidence!",
      body: 'Three whimsical philosophers disagree about what makes something "the same" over time. In each round, pick a Logbook Note you recorded as evidence, then choose the philosophical argument that best defends your answer!',
      example: "Tip for Young Philosophers: In philosophy, there is rarely one lazy answer\u2014strong arguments connect real observations to clear definitions!"
    }
  };
  var ORGANS = [
    { id: "stomach", name: "Stomach Lining", turnoverText: "~5 days", yearsToReplace: 0.2, note: "Renews super fast to handle digestion." },
    { id: "skin", name: "Outer Skin", turnoverText: "~3\u20134 weeks", yearsToReplace: 0.5, note: "Fresh skin cells constantly rise to the surface." },
    { id: "blood", name: "Red Blood Cells", turnoverText: "~4 months", yearsToReplace: 1, note: "Bone marrow builds millions of new cells daily." },
    { id: "liver", name: "Liver Tissue", turnoverText: "~1\u20132 years", yearsToReplace: 2.5, note: "Repairs and regenerates steadily." },
    { id: "bone", name: "Skeleton / Bones", turnoverText: "~7\u201310 years", yearsToReplace: 9, note: "Slowly remodeled over a full decade!" },
    { id: "brain", name: "Neural Memory Web", turnoverText: "Pattern persists", yearsToReplace: 100, note: "Most brain neurons last a lifetime, keeping your memory thread intact!" }
  ];
  var COURT_ROUNDS = [
    {
      id: "round_ship",
      philosopherName: "Captain Matter",
      philosopherRole: "Champion of Physical Stuff",
      portraitPath: "assets/sprites/phil_matter.png",
      claim: "\u201CAhoy! Only Ship B\u2014built from the original Oak planks\u2014is the real Ship of Theseus! Same wood equals same ship. Case closed!\u201D",
      bestExhibitId: "drydock",
      stances: [
        {
          id: "pattern_counter",
          label: "Defend Functional Pattern (Ship A)",
          detail: "Ship A sailed continuously for 10 years with gradual repairs; Ship B was just a pile of lumber!",
          feedbackStrong: "Brilliant objection! Using your Dry Dock Logbook, you showed that Ship A kept continuous form and function every single year\u2014just like real historic ships!",
          feedbackPartial: "Good reasoning! Pairing this defense with your Dry Dock Logbook evidence makes your case against Captain Matter even stronger."
        },
        {
          id: "agree_matter",
          label: "Agree with Material Continuity (Ship B)",
          detail: "Original oak wood matters most; a ship is defined by its original physical materials.",
          feedbackStrong: "A bold Materialist stance! Your Dry Dock notes prove Ship B has 100% of the original Oak\u2014though Professor Pattern reminds you that Ship B stopped being a ship while in pieces!",
          feedbackPartial: "Clear philosophical stance! Next time, cite your Dry Dock Logbook to back up the exact plank counts."
        },
        {
          id: "hybrid_context",
          label: "Context-Based Identity (Both Count Differently)",
          detail: "Ship A is the active vessel (pattern), while Ship B is the material artifact (original wood).",
          feedbackStrong: "Masterful synthesis! Many modern philosophers agree: our word \u201Csame\u201D mixes together physical stuff and functional pattern, so both ships tell part of the story!",
          feedbackPartial: "Thoughtful nuance! Backing this up with your Dry Dock Logbook shows exactly how the two criteria split apart."
        }
      ]
    },
    {
      id: "round_cells",
      philosopherName: "Professor Pattern",
      philosopherRole: "Architect of Form & Function",
      portraitPath: "assets/sprites/phil_pattern.png",
      claim: "\u201CAha! Look at biology: human cells replace themselves constantly! That proves physical stuff NEVER matters\u2014only Functional Pattern keeps you \u2018you\u2019!\u201D",
      bestExhibitId: "biolab",
      stances: [
        {
          id: "pattern_and_memory",
          label: "Combine Pattern + Continuous Memory",
          detail: "Body cells swap out, so Functional Pattern AND Psychological Continuity (memories) work together.",
          feedbackStrong: "Outstanding science-meets-philosophy! Your Cell Lab log shows skin, blood, and bone renew over 7\u201310 years while your living pattern and neural memory web stay unbroken.",
          feedbackPartial: "Smart argument! Cite your Cell Regeneration Lab notes to show the exact organ renewal timelines."
        },
        {
          id: "pure_pattern",
          label: "Agree: Pure Functional Pattern",
          detail: "Just like a river with new water, your organized pattern is what makes you the same person.",
          feedbackStrong: "Strong defense! Your Cell Lab evidence backs up Professor Pattern cleanly\u2014though Judge Memory asks: what if someone lost all their memories?",
          feedbackPartial: "Good point! Adding your Cell Lab logbook evidence would prove how quickly body cells turn over."
        }
      ]
    },
    {
      id: "round_teleporter",
      philosopherName: "Judge Memory",
      philosopherRole: "Keeper of Psychological Continuity",
      portraitPath: "assets/sprites/phil_memory.png",
      claim: "\u201COrder in the harbor! If a mind-upload machine copies your memories into a second pod while you stay alive, BOTH versions remember being you. Does that break identity?\u201D",
      bestExhibitId: "teleporter",
      stances: [
        {
          id: "branching_breaks_numerical",
          label: "Numerical Identity Breaks on Branching!",
          detail: "Both copies are Qualitatively alike at first, but ONE person cannot literally be TWO separate people.",
          feedbackStrong: "Gavel-worthy philosophy! With your Teleporter Logbook, you nailed philosopher Derek Parfit\u2019s famous insight: branching splits Numerical Identity into two new paths, even when memories match!",
          feedbackPartial: "Sharp distinction! Citing your Teleporter Chamber notes makes the branching paradox crystal clear to the court."
        },
        {
          id: "memory_survives",
          label: "Psychological Continuity Still Matters Most",
          detail: "Even if identity branches, carrying forward memories and values is what we care about in survival.",
          feedbackStrong: "Deeply thoughtful! Judge Memory applauds your Teleporter evidence\u2014you distinguished strict one-to-one identity from what actually matters for personal survival.",
          feedbackPartial: "A compelling view! Backing it with your Teleporter Logbook shows how destructive vs. copy modes differ."
        }
      ]
    }
  ];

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

  // src/audio/sfx.ts
  var ShipyardAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "paradox_shipyard_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async unlockAndStart() {
      this.audio.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.audio.load({
          bgm: "assets/audio/bgm_shipyard.mp3",
          plank: "assets/audio/plank_click.wav",
          log: "assets/audio/log_jot.wav",
          switch: "assets/audio/switch_flip.wav",
          outage: "assets/audio/outage_hum.wav",
          gavel: "assets/audio/gavel_chime.wav",
          pop: "assets/audio/ui_pop.wav",
          celebrate: "assets/audio/celebrate.wav"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    play(key) {
      if (!this.loaded) return;
      this.audio.playSfx(key, { jitter: 0.04 });
    }
    toggleMute() {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };
  var shipyardAudio = new ShipyardAudio();

  // src/state/gameState.ts
  var SAVE_KEY = "paradox_shipyard_save_v1";
  function createInitialState() {
    return {
      screen: "title",
      score: 0,
      activeModal: null,
      activeWizard: null,
      tutorial: {
        active: true,
        step: 0,
        seenConcepts: []
      },
      drydock: {
        planksReplaced: Array(10).fill(false),
        shipBPlanks: 0,
        year: 0,
        mapping: { material: null, pattern: null, memory: null },
        logged: false
      },
      biolab: {
        year: 0,
        mapping: { material: null, pattern: null, memory: null },
        logged: false
      },
      teleporter: {
        mode: "destructive",
        hasRunDestructive: false,
        hasRunCopy: false,
        lastRunMode: null,
        mapping: { material: null, pattern: null, memory: null },
        logged: false
      },
      courtroom: {
        roundIndex: 0,
        selectedEvidenceId: null,
        selectedStance: null,
        roundSubmitted: false,
        roundFeedback: null,
        pointsEarned: 0,
        completed: false,
        chosenStances: []
      },
      outage: {
        active: false,
        timeRemaining: 0,
        maxTime: 24,
        switchesFixed: [true, true, true],
        outagesTriggered: 0,
        outagesResolved: 0,
        notesSecured: false
      },
      logbook: [],
      playerPos: { x: 640, y: 400 },
      muted: shipyardAudio.isMuted(),
      toast: null
    };
  }
  var GameStore = class extends eventemitter3_default {
    state = createInitialState();
    toastTimer = null;
    unsubAutoSave = null;
    outageCooldown = 38;
    async hydrate() {
      const saved = await loadState(SAVE_KEY, null);
      if (saved && typeof saved === "object" && Array.isArray(saved.logbook)) {
        const base = createInitialState();
        this.state = {
          ...base,
          ...saved,
          screen: "title",
          // Always start cleanly on title screen
          activeModal: null,
          activeWizard: null,
          toast: null,
          outage: { ...base.outage, outagesTriggered: saved.outage?.outagesTriggered ?? 0, outagesResolved: saved.outage?.outagesResolved ?? 0 },
          drydock: {
            ...base.drydock,
            ...saved.drydock ?? {},
            planksReplaced: Array.isArray(saved.drydock?.planksReplaced) && saved.drydock.planksReplaced.length === 10 ? saved.drydock.planksReplaced : base.drydock.planksReplaced
          },
          biolab: { ...base.biolab, ...saved.biolab ?? {} },
          teleporter: { ...base.teleporter, ...saved.teleporter ?? {} },
          courtroom: { ...base.courtroom, ...saved.courtroom ?? {} },
          tutorial: {
            ...base.tutorial,
            ...saved.tutorial ?? {},
            seenConcepts: Array.isArray(saved.tutorial?.seenConcepts) ? saved.tutorial.seenConcepts : []
          },
          muted: shipyardAudio.isMuted()
        };
      }
      this.emit("change", this.state);
    }
    startAutoSave() {
      if (this.unsubAutoSave) return;
      this.unsubAutoSave = registerAutoSave(
        () => ({
          [SAVE_KEY]: {
            score: this.state.score,
            tutorial: this.state.tutorial,
            drydock: this.state.drydock,
            biolab: this.state.biolab,
            teleporter: this.state.teleporter,
            courtroom: this.state.courtroom,
            logbook: this.state.logbook,
            playerPos: this.state.playerPos,
            outage: {
              outagesTriggered: this.state.outage.outagesTriggered,
              outagesResolved: this.state.outage.outagesResolved
            }
          }
        }),
        { intervalMs: 12e3 }
      );
    }
    checkpoint() {
      void saveState(SAVE_KEY, {
        score: this.state.score,
        tutorial: this.state.tutorial,
        drydock: this.state.drydock,
        biolab: this.state.biolab,
        teleporter: this.state.teleporter,
        courtroom: this.state.courtroom,
        logbook: this.state.logbook,
        playerPos: this.state.playerPos,
        outage: {
          outagesTriggered: this.state.outage.outagesTriggered,
          outagesResolved: this.state.outage.outagesResolved
        }
      });
    }
    startExpedition(resetProgress = false) {
      void shipyardAudio.unlockAndStart();
      if (resetProgress) {
        void deleteState(SAVE_KEY);
        this.state = createInitialState();
      }
      this.state.screen = "playing";
      this.state.activeModal = null;
      this.state.activeWizard = null;
      this.state.muted = shipyardAudio.isMuted();
      this.startAutoSave();
      shipyardAudio.play("pop");
      this.emit("change", this.state);
    }
    showToast(msg) {
      this.state.toast = msg;
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.state.toast = null;
        this.emit("change", this.state);
      }, 3400);
      this.emit("change", this.state);
    }
    triggerConceptWizard(key) {
      const wiz = CONCEPT_WIZARDS[key];
      if (!wiz) return;
      if (this.state.tutorial.seenConcepts.includes(key)) return;
      this.state.tutorial.seenConcepts.push(key);
      this.state.activeWizard = wiz;
      this.emit("change", this.state);
    }
    openCustomWizard(wizard) {
      this.state.activeWizard = wizard;
      shipyardAudio.play("pop");
      this.emit("change", this.state);
    }
    dismissWizard() {
      this.state.activeWizard = null;
      shipyardAudio.play("pop");
      this.emit("change", this.state);
    }
    openModal(modal) {
      if (this.state.screen !== "playing") return;
      this.state.activeModal = modal;
      shipyardAudio.play("pop");
      if (modal === "drydock") {
        if (this.state.tutorial.step === 0) this.state.tutorial.step = 1;
        this.triggerConceptWizard("drydock_intro");
      } else if (modal === "biolab") {
        this.triggerConceptWizard("biolab_intro");
      } else if (modal === "teleporter") {
        this.triggerConceptWizard("teleporter_intro");
      } else if (modal === "courtroom") {
        this.triggerConceptWizard("courtroom_intro");
      } else if (modal === "logbook" && this.state.tutorial.step === 1) {
        this.state.tutorial.step = 2;
      }
      this.emit("change", this.state);
    }
    closeModal() {
      this.state.activeModal = null;
      shipyardAudio.play("pop");
      if (this.state.logbook.length >= 1 && this.state.outage.outagesTriggered === 0 && !this.state.outage.active && !this.state.courtroom.completed) {
        this.triggerPowerOutage();
      }
      this.emit("change", this.state);
    }
    // ==================== EXHIBIT 1: DRY DOCK ====================
    togglePlank(index) {
      if (index < 0 || index >= 10) return;
      const dd = this.state.drydock;
      dd.planksReplaced[index] = !dd.planksReplaced[index];
      const replacedCount = dd.planksReplaced.filter(Boolean).length;
      dd.year = replacedCount;
      if (dd.shipBPlanks > replacedCount) {
        dd.shipBPlanks = replacedCount;
      }
      if (this.state.tutorial.step < 3 && replacedCount >= 1) {
        this.state.tutorial.step = 3;
        this.state.tutorial.active = false;
      }
      shipyardAudio.play("plank");
      this.emit("change", this.state);
    }
    setDryDockYear(year) {
      const clamped = Math.max(0, Math.min(10, Math.round(year)));
      const dd = this.state.drydock;
      dd.year = clamped;
      dd.planksReplaced = dd.planksReplaced.map((_, idx) => idx < clamped);
      if (dd.shipBPlanks > clamped) dd.shipBPlanks = clamped;
      if (this.state.tutorial.step < 3 && clamped >= 1) {
        this.state.tutorial.step = 3;
        this.state.tutorial.active = false;
      }
      shipyardAudio.play("plank");
      this.emit("change", this.state);
    }
    assembleShipB(all = false) {
      const dd = this.state.drydock;
      const discardCount = dd.planksReplaced.filter(Boolean).length;
      if (discardCount === 0) return;
      dd.shipBPlanks = all ? discardCount : Math.min(discardCount, dd.shipBPlanks + 1);
      shipyardAudio.play("plank");
      if (dd.shipBPlanks >= 5) {
        this.triggerConceptWizard("discard_assembly");
      }
      this.emit("change", this.state);
    }
    // ==================== EXHIBIT 2: CELL LAB ====================
    setBioLabYear(year) {
      this.state.biolab.year = Math.max(0, Math.min(10, Math.round(year)));
      shipyardAudio.play("pop");
      this.emit("change", this.state);
    }
    // ==================== EXHIBIT 3: TELEPORTER ====================
    setTeleporterMode(mode) {
      this.state.teleporter.mode = mode;
      shipyardAudio.play("pop");
      this.emit("change", this.state);
    }
    runTeleporterTest() {
      const tp = this.state.teleporter;
      tp.lastRunMode = tp.mode;
      if (tp.mode === "destructive") tp.hasRunDestructive = true;
      else tp.hasRunCopy = true;
      shipyardAudio.play("switch");
      this.emit("change", this.state);
    }
    // ==================== CRITERIA MAPPING & LOGBOOK ====================
    setCriterion(exhibit, key, verdict) {
      this.state[exhibit].mapping[key] = verdict;
      shipyardAudio.play("pop");
      this.emit("change", this.state);
    }
    saveExhibitLog(exhibit) {
      const target = this.state[exhibit];
      if (!target.mapping.material || !target.mapping.pattern || !target.mapping.memory) {
        this.showToast("Map all 3 identity criteria (Holds / Breaks) before logging!");
        return false;
      }
      const nowLabel = `Entry #${this.state.logbook.length + 1}`;
      let entry;
      if (exhibit === "drydock") {
        const replaced = this.state.drydock.planksReplaced.filter(Boolean).length;
        const shipB = this.state.drydock.shipBPlanks;
        entry = {
          id: "log_drydock",
          exhibitId: "drydock",
          timestamp: nowLabel,
          title: "Dry Dock: Ship of Theseus",
          summary: `Replaced ${replaced}/10 Oak planks with Pine over ${replaced} yrs; assembled ${shipB}/10 planks into Ship B. Physical stuff split from Functional Pattern!`,
          criteria: { ...target.mapping },
          realWorldLink: "Historic wooden ships & museum restorations replace worn timbers while preserving identity."
        };
      } else if (exhibit === "biolab") {
        entry = {
          id: "log_biolab",
          exhibitId: "biolab",
          timestamp: nowLabel,
          title: "Cell Lab: 10-Year Human Renewal",
          summary: `Observed Year ${this.state.biolab.year} cellular turnover: skin, blood, and bone cells renew while Functional Pattern & Neural Memories persist.`,
          criteria: { ...target.mapping },
          realWorldLink: "Every human grows up replacing billions of cells while remaining the same person."
        };
      } else {
        entry = {
          id: "log_teleporter",
          exhibitId: "teleporter",
          timestamp: nowLabel,
          title: "Teleporter: Destructive vs. Copy Branch",
          summary: `Tested ${this.state.teleporter.hasRunCopy ? "Copy Branching" : "Destructive Scan"}: two identical minds can share Qualitative Identity & Memories, yet Numerical Identity splits!`,
          criteria: { ...target.mapping },
          realWorldLink: "Cloud backups and digital cloning duplicate information without keeping one single physical instance."
        };
      }
      const existingIdx = this.state.logbook.findIndex((e) => e.exhibitId === exhibit);
      const firstTime = !target.logged;
      target.logged = true;
      if (existingIdx >= 0) {
        this.state.logbook[existingIdx] = { ...entry, timestamp: this.state.logbook[existingIdx].timestamp };
      } else {
        this.state.logbook.push(entry);
      }
      if (firstTime) {
        this.state.score += 150;
        shipyardAudio.play("celebrate");
        this.showToast(`Logged ${entry.title}! (+150 Insight Points)`);
      } else {
        shipyardAudio.play("log");
        this.showToast(`Updated ${entry.title} in Logbook!`);
      }
      this.checkpoint();
      this.emit("change", this.state);
      return true;
    }
    // ==================== POWER OUTAGES ====================
    triggerPowerOutage() {
      if (this.state.outage.active || this.state.screen !== "playing") return;
      this.state.outage.active = true;
      this.state.outage.timeRemaining = this.state.outage.maxTime;
      this.state.outage.switchesFixed = [false, false, false];
      this.state.outage.notesSecured = false;
      this.state.outage.outagesTriggered += 1;
      shipyardAudio.play("outage");
      this.triggerConceptWizard("outage_intro");
      this.emit("change", this.state);
    }
    fixPowerSwitch(index) {
      if (!this.state.outage.active) return;
      if (index < 0 || index > 2 || this.state.outage.switchesFixed[index]) return;
      this.state.outage.switchesFixed[index] = true;
      shipyardAudio.play("switch");
      if (this.state.outage.switchesFixed.every(Boolean)) {
        this.resolvePowerOutage(true);
      } else {
        const remaining = this.state.outage.switchesFixed.filter((v) => !v).length;
        this.showToast(`Breaker #${index + 1} restored! ${remaining} switch${remaining > 1 ? "es" : ""} left.`);
        this.emit("change", this.state);
      }
    }
    quickLockLogbookDuringOutage() {
      if (!this.state.outage.active || this.state.outage.notesSecured) return;
      this.state.outage.notesSecured = true;
      this.state.outage.timeRemaining = Math.min(this.state.outage.maxTime, this.state.outage.timeRemaining + 6);
      shipyardAudio.play("log");
      this.showToast("Logbook notes backed up to brass vault! (+6s buffer \u2014 flip switches to restore power)");
      this.emit("change", this.state);
    }
    resolvePowerOutage(byPlayer) {
      this.state.outage.active = false;
      this.state.outage.switchesFixed = [true, true, true];
      this.outageCooldown = 65;
      if (byPlayer) {
        this.state.outage.outagesResolved += 1;
        this.state.score += 100;
        shipyardAudio.play("celebrate");
        this.showToast("Museum power restored! All notes safe (+100 Insight Points)");
      } else {
        if (!this.state.outage.notesSecured) {
          if (!this.state.drydock.logged) this.state.drydock.mapping = { material: null, pattern: null, memory: null };
          if (!this.state.biolab.logged) this.state.biolab.mapping = { material: null, pattern: null, memory: null };
          if (!this.state.teleporter.logged) this.state.teleporter.mapping = { material: null, pattern: null, memory: null };
          this.showToast("Backup generator kicked in! Unsaved draft notes flickered\u2014archived Logbook entries stayed safe.");
        } else {
          this.showToast("Backup generator kicked in! Your Quick-Locked notes survived intact.");
        }
        shipyardAudio.play("switch");
      }
      this.checkpoint();
      this.emit("change", this.state);
    }
    tick(dtSeconds) {
      if (this.state.screen !== "playing") return;
      if (this.state.activeWizard) return;
      if (this.state.outage.active) {
        this.state.outage.timeRemaining = Math.max(0, this.state.outage.timeRemaining - dtSeconds);
        if (this.state.outage.timeRemaining <= 0) {
          this.resolvePowerOutage(false);
        } else {
          this.emit("tick", this.state);
        }
      } else if (this.state.logbook.length >= 2 && this.state.outage.outagesTriggered < 2 && !this.state.activeModal && !this.state.courtroom.completed) {
        this.outageCooldown -= dtSeconds;
        if (this.outageCooldown <= 0) {
          this.triggerPowerOutage();
        }
      }
    }
    // ==================== COURTROOM DEBATE ====================
    selectCourtEvidence(entryId) {
      this.state.courtroom.selectedEvidenceId = entryId;
      shipyardAudio.play("pop");
      this.emit("change", this.state);
    }
    selectCourtStance(stanceId) {
      this.state.courtroom.selectedStance = stanceId;
      shipyardAudio.play("pop");
      this.emit("change", this.state);
    }
    submitCourtRound() {
      const cr = this.state.courtroom;
      const round = COURT_ROUNDS[cr.roundIndex];
      if (!round || !cr.selectedEvidenceId || !cr.selectedStance) {
        this.showToast("Select both a Logbook Note and a Philosophical Defense first!");
        return;
      }
      const evidence = this.state.logbook.find((e) => e.id === cr.selectedEvidenceId);
      const stance = round.stances.find((s) => s.id === cr.selectedStance);
      if (!stance) return;
      const strongEvidence = evidence?.exhibitId === round.bestExhibitId;
      const pts = strongEvidence ? 150 : 90;
      cr.pointsEarned += pts;
      this.state.score += pts;
      cr.roundSubmitted = true;
      cr.roundFeedback = strongEvidence ? stance.feedbackStrong : stance.feedbackPartial;
      cr.chosenStances.push(stance.label);
      shipyardAudio.play("gavel");
      this.checkpoint();
      this.emit("change", this.state);
    }
    nextCourtRound() {
      const cr = this.state.courtroom;
      if (cr.roundIndex + 1 < COURT_ROUNDS.length) {
        cr.roundIndex += 1;
        cr.selectedEvidenceId = null;
        cr.selectedStance = null;
        cr.roundSubmitted = false;
        cr.roundFeedback = null;
        shipyardAudio.play("pop");
      } else {
        cr.completed = true;
        shipyardAudio.play("celebrate");
        this.checkpoint();
      }
      this.emit("change", this.state);
    }
    toggleMute() {
      this.state.muted = shipyardAudio.toggleMute();
      this.emit("change", this.state);
    }
    setPlayerPos(x, y) {
      this.state.playerPos.x = Math.round(x);
      this.state.playerPos.y = Math.round(y);
    }
  };
  var gameStore = new GameStore();

  // src/scenes/MuseumScene.ts
  var WORLD_W = 1280;
  var WORLD_H = 760;
  var EXHIBITS = [
    { id: "drydock", textureKey: "exhibit_drydock", label: "1. DRY DOCK", sublabel: "Ship of Theseus", x: 310, y: 225, scale: 0.44 },
    { id: "biolab", textureKey: "exhibit_biolab", label: "2. CELL LAB", sublabel: "10-Year Renewal", x: 965, y: 225, scale: 0.44 },
    { id: "teleporter", textureKey: "exhibit_teleporter", label: "3. TELEPORTER", sublabel: "Mind Upload Copy", x: 310, y: 550, scale: 0.44 },
    { id: "courtroom", textureKey: "exhibit_courtroom", label: "4. COURTROOM", sublabel: "Philosopher Debate", x: 965, y: 550, scale: 0.44 }
  ];
  var SWITCH_POSITIONS = [
    [640, 130],
    [125, 390],
    [1155, 390]
  ];
  var MuseumScene = class extends import_phaser.default.Scene {
    floorTile;
    connectorGfx;
    player;
    playerShadow;
    targetMarker;
    outageOverlay;
    switchSprites = [];
    switchRings = [];
    exhibitBadges = /* @__PURE__ */ new Map();
    promptText;
    keys;
    walkTarget = null;
    nearestExhibit = null;
    nearestSwitch = null;
    walkAnimReady = false;
    walkBobTime = 0;
    resizeHandler;
    storeListener;
    constructor() {
      super("MuseumScene");
    }
    preload() {
      this.load.image("blueprint_floor", "assets/backgrounds/blueprint_floor.png");
      this.load.image("explorer", "assets/sprites/explorer.png");
      this.load.image("exhibit_drydock", "assets/sprites/exhibit_drydock.png");
      this.load.image("exhibit_biolab", "assets/sprites/exhibit_biolab.png");
      this.load.image("exhibit_teleporter", "assets/sprites/exhibit_teleporter.png");
      this.load.image("exhibit_courtroom", "assets/sprites/exhibit_courtroom.png");
      this.load.spritesheet("power_switch", "assets/sprites/power_switch_2x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
      this.load.pack("explorer_walk_pack", "assets/explorer_walk/pack.json", "explorer_walk");
    }
    create() {
      this.walkTarget = null;
      this.nearestExhibit = null;
      this.nearestSwitch = null;
      this.switchSprites = [];
      this.switchRings = [];
      this.exhibitBadges.clear();
      this.walkAnimReady = this.anims.exists("explorer_walk");
      this.floorTile = this.add.tileSprite(WORLD_W / 2, WORLD_H / 2, 1680, 1680, "blueprint_floor");
      this.floorTile.setDepth(0);
      this.connectorGfx = this.add.graphics().setDepth(2);
      const compassLabel = this.add.text(WORLD_W / 2, WORLD_H / 2 - 70, "PARADOX SHIPYARD\nIDENTITY LAB", {
        fontFamily: "Space Mono, monospace",
        fontSize: "15px",
        color: "#67c8f5",
        align: "center"
      }).setOrigin(0.5).setAlpha(0.55).setDepth(2);
      compassLabel.setLineSpacing(4);
      for (const ex of EXHIBITS) {
        const shadow = this.add.ellipse(ex.x, ex.y + 62, 175, 58, 331805, 0.45).setDepth(4);
        shadow.setStrokeStyle(1.5, 5032432, 0.4);
        const sprite = this.add.image(ex.x, ex.y, ex.textureKey).setScale(ex.scale).setDepth(6);
        sprite.setInteractive({ useHandCursor: true });
        sprite.on("pointerdown", (pointer) => {
          pointer.event?.stopPropagation?.();
          if (gameStore.state.screen !== "playing" || gameStore.state.activeModal || gameStore.state.activeWizard) return;
          this.walkTarget = {
            x: ex.x,
            y: ex.y + 92,
            action: () => gameStore.openModal(ex.id)
          };
          this.showTargetMarker(ex.x, ex.y + 92);
        });
        const badge = this.add.text(ex.x, ex.y - 108, `${ex.label}
${ex.sublabel}`, {
          fontFamily: "Varela Round, sans-serif",
          fontSize: "14px",
          fontStyle: "bold",
          color: "#f6efe0",
          backgroundColor: "#0d223a",
          padding: { x: 10, y: 6 },
          align: "center"
        }).setOrigin(0.5).setDepth(15);
        this.exhibitBadges.set(ex.id, badge);
      }
      SWITCH_POSITIONS.forEach(([sx, sy], idx) => {
        const ring = this.add.circle(sx, sy, 44, 16734810, 0.2).setStrokeStyle(3, 16765286, 0.95).setDepth(4);
        ring.setVisible(false);
        this.switchRings.push(ring);
        const sw = this.add.sprite(sx, sy, "power_switch", 0).setScale(0.32).setDepth(7);
        sw.setInteractive({ useHandCursor: true });
        sw.on("pointerdown", (pointer) => {
          pointer.event?.stopPropagation?.();
          if (gameStore.state.screen !== "playing" || gameStore.state.activeModal || gameStore.state.activeWizard) return;
          if (!gameStore.state.outage.active) {
            gameStore.showToast(`Backup Breaker #${idx + 1}: Powered & steady.`);
            return;
          }
          this.walkTarget = {
            x: sx,
            y: sy + 46,
            action: () => gameStore.fixPowerSwitch(idx)
          };
          this.showTargetMarker(sx, sy + 46);
        });
        this.switchSprites.push(sw);
        this.add.text(sx, sy - 46, `BREAKER ${idx + 1}`, {
          fontFamily: "Space Mono, monospace",
          fontSize: "11px",
          color: "#9ad8f8",
          backgroundColor: "rgba(11,28,48,0.85)",
          padding: { x: 6, y: 3 }
        }).setOrigin(0.5).setDepth(12);
      });
      this.targetMarker = this.add.circle(0, 0, 14, 3065014, 0.25).setStrokeStyle(2, 3065014, 0.95).setDepth(5).setVisible(false);
      const startPos = gameStore.state.playerPos;
      this.playerShadow = this.add.ellipse(startPos.x, startPos.y + 4, 48, 16, 331805, 0.48).setDepth(8);
      this.player = this.add.sprite(startPos.x, startPos.y, "explorer").setScale(0.36).setDepth(10);
      this.player.setOrigin(0.5, 0.9844);
      this.promptText = this.add.text(startPos.x, startPos.y - 102, "", {
        fontFamily: "Varela Round, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#0b1c30",
        backgroundColor: "#f4c15d",
        padding: { x: 9, y: 5 }
      }).setOrigin(0.5).setDepth(18).setVisible(false);
      this.outageOverlay = this.add.rectangle(WORLD_W / 2, WORLD_H / 2, WORLD_W + 600, WORLD_H + 600, 1706249, 0.42).setDepth(14).setVisible(false);
      if (this.input.keyboard) {
        this.keys = {
          W: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          A: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A),
          S: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          D: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D),
          E: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.E),
          SPACE: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE),
          UP: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.UP),
          DOWN: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.DOWN),
          LEFT: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.LEFT),
          RIGHT: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.RIGHT)
        };
      }
      this.input.on("pointerdown", (pointer) => {
        if (gameStore.state.screen !== "playing" || gameStore.state.activeModal || gameStore.state.activeWizard) return;
        const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const clampedX = import_phaser.default.Math.Clamp(worldPt.x, 70, WORLD_W - 70);
        const clampedY = import_phaser.default.Math.Clamp(worldPt.y, 90, WORLD_H - 65);
        this.walkTarget = { x: clampedX, y: clampedY };
        this.showTargetMarker(clampedX, clampedY);
      });
      this.updateCameraLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.updateCameraLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.storeListener = () => this.syncWorldVisuals();
      gameStore.on("change", this.storeListener);
      this.syncWorldVisuals();
      this.events.once("shutdown", () => {
        if (this.resizeHandler) this.scale.off("resize", this.resizeHandler);
        if (this.storeListener) gameStore.off("change", this.storeListener);
      });
    }
    updateCameraLayout(width, height) {
      const cam = this.cameras.main;
      if (!cam) return;
      cam.setViewport(0, 0, width, height);
      const zoomX = width / (WORLD_W + 40);
      const zoomY = height / (WORLD_H + 80);
      const isPortrait = height > width;
      const zoom = isPortrait ? Math.max(0.58, width / 740) : Math.max(0.45, Math.min(zoomX, zoomY));
      cam.setZoom(zoom);
      cam.removeBounds();
      if (isPortrait) {
        cam.startFollow(this.player, true, 0.15, 0.15);
        cam.centerOn(this.player.x, this.player.y);
      } else {
        cam.stopFollow();
        cam.centerOn(WORLD_W / 2, WORLD_H / 2);
      }
    }
    showTargetMarker(x, y) {
      this.targetMarker.setPosition(x, y).setVisible(true).setScale(1);
      this.tweens.killTweensOf(this.targetMarker);
      this.tweens.add({
        targets: this.targetMarker,
        scale: 1.45,
        alpha: 0.25,
        duration: 500,
        yoyo: true,
        repeat: -1
      });
    }
    syncWorldVisuals() {
      const st = gameStore.state;
      this.connectorGfx.clear();
      const court = EXHIBITS.find((e) => e.id === "courtroom");
      for (const ex of EXHIBITS) {
        const isLogged = ex.id === "drydock" && st.drydock.logged || ex.id === "biolab" && st.biolab.logged || ex.id === "teleporter" && st.teleporter.logged || ex.id === "courtroom" && st.courtroom.completed;
        this.connectorGfx.lineStyle(2, isLogged ? 3065014 : 5032432, isLogged ? 0.78 : 0.35);
        this.connectorGfx.strokeRoundedRect(ex.x - 135, ex.y - 95, 270, 190, 18);
        if (ex.id !== "courtroom") {
          this.connectorGfx.lineStyle(isLogged ? 4 : 2, isLogged ? 3065014 : 5032432, isLogged ? 0.85 : 0.2);
          this.connectorGfx.beginPath();
          this.connectorGfx.moveTo(ex.x, ex.y);
          this.connectorGfx.lineTo(WORLD_W / 2, WORLD_H / 2);
          this.connectorGfx.lineTo(court.x, court.y);
          this.connectorGfx.strokePath();
        }
        const badge = this.exhibitBadges.get(ex.id);
        if (badge) {
          const mark = isLogged ? " \u2713" : "";
          badge.setText(`${ex.label}${mark}
${ex.sublabel}`);
          badge.setBackgroundColor(isLogged ? "#165b54" : "#0d223a");
        }
      }
      this.outageOverlay.setVisible(st.outage.active);
      this.switchSprites.forEach((sw, i) => {
        const fixed = st.outage.switchesFixed[i];
        sw.setFrame(fixed ? 0 : 1);
        this.switchRings[i].setVisible(st.outage.active && !fixed);
      });
    }
    stepSimulation(dtSeconds) {
      const st = gameStore.state;
      gameStore.tick(dtSeconds);
      if (st.outage.active) {
        const pulse = 0.85 + Math.sin(this.time.now * 0.01) * 0.25;
        this.switchRings.forEach((ring, i) => {
          if (!st.outage.switchesFixed[i]) {
            ring.setScale(pulse);
          }
        });
      }
      if (st.screen !== "playing" || st.activeModal || st.activeWizard) {
        this.promptText.setVisible(false);
        return;
      }
      let vx = 0;
      let vy = 0;
      if (this.keys) {
        if (this.keys.A.isDown || this.keys.LEFT.isDown) vx -= 1;
        if (this.keys.D.isDown || this.keys.RIGHT.isDown) vx += 1;
        if (this.keys.W.isDown || this.keys.UP.isDown) vy -= 1;
        if (this.keys.S.isDown || this.keys.DOWN.isDown) vy += 1;
      }
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads && pads[0];
      if (pad) {
        if (Math.abs(pad.axes[0]) > 0.2) vx += pad.axes[0];
        if (Math.abs(pad.axes[1]) > 0.2) vy += pad.axes[1];
        if (pad.buttons[0]?.pressed) this.triggerContextAction();
      }
      const speed = 285;
      let moving = false;
      if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
        this.walkTarget = null;
        this.targetMarker.setVisible(false);
        const len = Math.hypot(vx, vy) || 1;
        this.player.x = import_phaser.default.Math.Clamp(this.player.x + vx / len * speed * dtSeconds, 65, WORLD_W - 65);
        this.player.y = import_phaser.default.Math.Clamp(this.player.y + vy / len * speed * dtSeconds, 85, WORLD_H - 60);
        if (vx < -0.05) this.player.setFlipX(true);
        else if (vx > 0.05) this.player.setFlipX(false);
        moving = true;
      } else if (this.walkTarget) {
        const dx = this.walkTarget.x - this.player.x;
        const dy = this.walkTarget.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 10) {
          const action = this.walkTarget.action;
          this.walkTarget = null;
          this.targetMarker.setVisible(false);
          if (action) action();
        } else {
          const step = Math.min(dist, speed * dtSeconds);
          this.player.x += dx / dist * step;
          this.player.y += dy / dist * step;
          if (dx < -1) this.player.setFlipX(true);
          else if (dx > 1) this.player.setFlipX(false);
          moving = true;
        }
      }
      if (moving) {
        if (this.walkAnimReady) {
          if (this.player.anims.currentAnim?.key !== "explorer_walk") {
            this.player.play("explorer_walk");
          }
        } else {
          this.walkBobTime += dtSeconds * 12;
          this.player.setRotation(Math.sin(this.walkBobTime) * 0.06);
        }
      } else {
        if (this.walkAnimReady && this.player.anims.isPlaying) {
          this.player.stop();
          this.player.setTexture("explorer");
        }
        this.player.setRotation(0);
      }
      this.playerShadow.setPosition(this.player.x, this.player.y + 4);
      gameStore.setPlayerPos(this.player.x, this.player.y);
      this.nearestExhibit = null;
      this.nearestSwitch = null;
      if (st.outage.active) {
        let bestDist = 92;
        SWITCH_POSITIONS.forEach(([sx, sy], idx) => {
          if (st.outage.switchesFixed[idx]) return;
          const d = Math.hypot(this.player.x - sx, this.player.y - sy);
          if (d < bestDist) {
            bestDist = d;
            this.nearestSwitch = idx;
          }
        });
      }
      if (this.nearestSwitch === null) {
        let bestDist = 148;
        for (const ex of EXHIBITS) {
          const d = Math.hypot(this.player.x - ex.x, this.player.y - ex.y);
          if (d < bestDist) {
            bestDist = d;
            this.nearestExhibit = ex.id;
          }
        }
      }
      if (this.nearestSwitch !== null) {
        this.promptText.setText(`[E / Space] Flip Breaker #${this.nearestSwitch + 1}`).setPosition(this.player.x, this.player.y - 102).setVisible(true);
      } else if (this.nearestExhibit !== null) {
        const ex = EXHIBITS.find((e) => e.id === this.nearestExhibit);
        this.promptText.setText(`[E / Space] Inspect ${ex.label}`).setPosition(this.player.x, this.player.y - 102).setVisible(true);
      } else {
        this.promptText.setVisible(false);
      }
      if (this.keys && (import_phaser.default.Input.Keyboard.JustDown(this.keys.E) || import_phaser.default.Input.Keyboard.JustDown(this.keys.SPACE))) {
        this.triggerContextAction();
      }
    }
    triggerContextAction() {
      if (this.nearestSwitch !== null) {
        gameStore.fixPowerSwitch(this.nearestSwitch);
      } else if (this.nearestExhibit !== null) {
        gameStore.openModal(this.nearestExhibit);
      }
    }
    update(_time, delta) {
      this.stepSimulation(Math.min(delta / 1e3, 0.05));
    }
  };

  // src/ui/OverlayUI.ts
  var OverlayUI = class {
    root;
    isCoarsePointer;
    constructor(root) {
      this.root = root;
      this.isCoarsePointer = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      gameStore.on("change", () => this.render());
      gameStore.on("tick", () => this.updateTimerOnly());
      this.root.addEventListener("click", (e) => this.handleClick(e));
      this.root.addEventListener("input", (e) => this.handleInput(e));
      this.render();
    }
    updateTimerOnly() {
      const el = this.root.querySelector("[data-outage-timer]");
      if (el) {
        el.textContent = `${Math.ceil(gameStore.state.outage.timeRemaining)}s`;
      }
    }
    handleInput(e) {
      const target = e.target;
      if (!target) return;
      if (target.dataset.slider === "drydock-year") {
        gameStore.setDryDockYear(Number(target.value));
      } else if (target.dataset.slider === "biolab-year") {
        gameStore.setBioLabYear(Number(target.value));
      }
    }
    handleClick(e) {
      const target = e.target?.closest("[data-action]");
      if (!target) return;
      const action = target.dataset.action;
      switch (action) {
        case "start-game":
          gameStore.startExpedition(false);
          break;
        case "new-game":
          gameStore.startExpedition(true);
          break;
        case "dismiss-wizard":
          gameStore.dismissWizard();
          break;
        case "close-modal":
          gameStore.closeModal();
          break;
        case "open-modal":
          gameStore.openModal(target.dataset.modal);
          break;
        case "toggle-mute":
          gameStore.toggleMute();
          break;
        case "show-term": {
          const term = GLOSSARY[target.dataset.term || ""];
          if (term) {
            gameStore.openCustomWizard({
              id: `term_${term.key}`,
              eyebrow: "Plain-English Philosophy Glossary",
              title: term.label,
              body: term.plainExplanation,
              example: `Real-World Example: ${term.realWorldExample}`
            });
          }
          break;
        }
        case "toggle-plank":
          gameStore.togglePlank(Number(target.dataset.index));
          break;
        case "next-plank": {
          const idx = gameStore.state.drydock.planksReplaced.findIndex((v) => !v);
          if (idx >= 0) gameStore.togglePlank(idx);
          break;
        }
        case "assemble-one":
          gameStore.assembleShipB(false);
          break;
        case "assemble-all":
          gameStore.assembleShipB(true);
          break;
        case "set-criterion": {
          const ex = target.dataset.exhibit;
          const key = target.dataset.key;
          const val = target.dataset.val;
          gameStore.setCriterion(ex, key, val);
          break;
        }
        case "save-log": {
          const ex = target.dataset.exhibit;
          gameStore.saveExhibitLog(ex);
          break;
        }
        case "set-tp-mode":
          gameStore.setTeleporterMode(target.dataset.mode);
          break;
        case "run-tp":
          gameStore.runTeleporterTest();
          break;
        case "quick-lock":
          gameStore.quickLockLogbookDuringOutage();
          break;
        case "test-outage":
          gameStore.closeModal();
          gameStore.triggerPowerOutage();
          break;
        case "replay-tutorial":
          gameStore.closeModal();
          gameStore.openCustomWizard({
            id: "replay_welcome",
            eyebrow: "Museum Guide",
            title: "How to Explore Paradox Shipyard",
            body: "Visit Exhibits 1, 2, and 3 on the blueprint floor to test thought experiments and log your findings in the Identity Logbook. Then head to Exhibit 4 (Philosopher Courtroom) to debate using your notes!",
            example: this.isCoarsePointer ? "Touch Controls: Tap anywhere on the blueprint floor to walk, or tap an exhibit table directly to inspect it." : "Controls: Use WASD / Arrow keys (or click anywhere on the floor) to move, and press E or click an exhibit to inspect it."
          });
          break;
        case "court-evidence":
          gameStore.selectCourtEvidence(target.dataset.id || "");
          break;
        case "court-stance":
          gameStore.selectCourtStance(target.dataset.id || "");
          break;
        case "court-submit":
          gameStore.submitCourtRound();
          break;
        case "court-next":
          gameStore.nextCourtRound();
          break;
      }
    }
    renderTerm(key, text) {
      const t = GLOSSARY[key];
      return `<button type="button" class="term-link" data-action="show-term" data-term="${key}">${text ?? t?.label ?? key}</button>`;
    }
    renderCriteriaBlock(exhibit, mapping, logged) {
      const keys = ["material", "pattern", "memory"];
      const cards = keys.map((k) => {
        const meta = CRITERION_META[k];
        const v = mapping[k];
        return `
          <div class="criterion-card ${v ?? ""}">
            <div class="criterion-title">
              ${this.renderTerm(meta.glossaryKey, meta.label)}
            </div>
            <div style="font-size:12px;color:var(--ink-muted)">${meta.hint}</div>
            <div class="criterion-toggle-row">
              <button type="button" class="toggle-chip ${v === "holds" ? "selected-holds" : ""}"
                data-action="set-criterion" data-exhibit="${exhibit}" data-key="${k}" data-val="holds">\u2713 Holds</button>
              <button type="button" class="toggle-chip ${v === "breaks" ? "selected-breaks" : ""}"
                data-action="set-criterion" data-exhibit="${exhibit}" data-key="${k}" data-val="breaks">\u2715 Breaks</button>
            </div>
          </div>
        `;
      }).join("");
      return `
      <div>
        <div style="font-weight:700;margin-bottom:8px;font-size:15px;">
          Map Identity Criteria (Tap any underlined term for a plain-English definition):
        </div>
        <div class="criteria-grid">${cards}</div>
        <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
          <span style="font-size:13px;color:var(--ink-muted);">
            ${logged ? "\u2713 Logged in your Identity Logbook! You can update or close anytime." : "Choose Holds or Breaks for all 3 criteria to record evidence."}
          </span>
          <button type="button" class="btn-primary" data-action="save-log" data-exhibit="${exhibit}">
            ${logged ? "Update Logbook Note" : "Record in Identity Logbook"}
          </button>
        </div>
      </div>
    `;
    }
    renderDryDockModal(st) {
      const dd = st.drydock;
      const replacedCount = dd.planksReplaced.filter(Boolean).length;
      const oakLeft = 10 - replacedCount;
      const discardAvailable = replacedCount - dd.shipBPlanks;
      const shipAPlanks = dd.planksReplaced.map(
        (isPine, i) => `
          <button type="button" class="plank-tile ${isPine ? "pine" : "oak"}" data-action="toggle-plank" data-index="${i}">
            <span>#${i + 1}</span>
            <span style="font-size:10px;">${isPine ? "PINE" : "OAK"}</span>
          </button>
        `
      ).join("");
      const shipBPlanks = Array.from({ length: 10 }, (_, i) => {
        const filled = i < dd.shipBPlanks;
        return `<div class="plank-tile ${filled ? "oak" : "empty"}">${filled ? `#${i + 1}<br><span style="font-size:10px;">OAK</span>` : "\u2014"}</div>`;
      }).join("");
      return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Exhibit 1: Dry Dock">
          <div class="modal-header">
            <h2>Exhibit 1: Dry Dock \u2014 ${this.renderTerm("ship_of_theseus", "Ship of Theseus")}</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">\u2715</button>
          </div>
          <div class="modal-body">
            <div class="blueprint-stage">
              <div class="slider-row" style="margin-bottom:10px;">
                <span style="font-family:var(--font-mono);color:var(--blueprint-line);font-size:14px;">YEAR ${dd.year} / 10</span>
                <input type="range" min="0" max="10" value="${dd.year}" data-slider="drydock-year" aria-label="Years of plank replacement" />
                <button type="button" class="btn-amber" data-action="next-plank" ${replacedCount >= 10 ? "disabled" : ""}>
                  Replace Next Plank (+1 Yr)
                </button>
              </div>
              <div class="ships-grid">
                <div class="ship-bay">
                  <h3>Ship A (Continuous Sailing Ship)</h3>
                  <div style="font-size:12px;color:#cfe7f7;">
                    Original Oak: <b>${oakLeft * 10}%</b> \u2022 New Pine: <b style="color:var(--pine);">${replacedCount * 10}%</b>
                  </div>
                  <div class="plank-grid">${shipAPlanks}</div>
                  <div style="font-size:12px;color:#9ad8f8;">Tap any plank to swap Oak \u2194 Pine!</div>
                </div>
                <div class="ship-bay">
                  <h3>Ship B (Reassembled from Discard Pile)</h3>
                  <div style="font-size:12px;color:#cfe7f7;">
                    Discard Pile Waiting: <b>${discardAvailable}</b> Oak planks \u2022 Assembled: <b style="color:var(--teal);">${dd.shipBPlanks}/10</b>
                  </div>
                  <div class="plank-grid">${shipBPlanks}</div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn-secondary" data-action="assemble-one" ${discardAvailable <= 0 ? "disabled" : ""}>
                      + Add Discarded Oak
                    </button>
                    <button type="button" class="btn-amber" data-action="assemble-all" ${discardAvailable <= 0 ? "disabled" : ""}>
                      Assemble All (${discardAvailable})
                    </button>
                  </div>
                </div>
              </div>
              <div style="margin-top:10px;font-size:13px;color:#d6edf9;">
                Continuity Cue: When Year = 10 & Ship B = 10/10, Ship A has <b>0% original wood</b> (new Pine) while Ship B has <b>100% original Oak</b>!
                Does ${this.renderTerm("numerical", "Numerical Identity")} split?
              </div>
            </div>
            ${this.renderCriteriaBlock("drydock", dd.mapping, dd.logged)}
          </div>
        </div>
      </div>
    `;
    }
    renderBioLabModal(st) {
      const bio = st.biolab;
      const organCards = ORGANS.map((o) => {
        const pct = o.id === "brain" ? Math.min(12, Math.round(bio.year * 1.2)) : Math.min(100, Math.round(bio.year / o.yearsToReplace * 100));
        return `
        <div class="organ-card">
          <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;">
            <span>${o.name}</span>
            <span style="font-family:var(--font-mono);color:var(--teal);">${pct}% new</span>
          </div>
          <div style="font-size:11px;color:#b8d8ee;margin-top:2px;">Turnover: ${o.turnoverText}</div>
          <div class="meter-track"><div class="meter-fill" style="width:${pct}%"></div></div>
          <div style="font-size:11px;color:#d6edf9;margin-top:5px;">${o.note}</div>
        </div>
      `;
      }).join("");
      const overallReplaced = Math.min(96, Math.round(bio.year / 10 * 94));
      return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Exhibit 2: Cell Regeneration Lab">
          <div class="modal-header">
            <h2>Exhibit 2: Cell Regeneration Lab</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">\u2715</button>
          </div>
          <div class="modal-body">
            <div class="blueprint-stage">
              <div class="slider-row">
                <span style="font-family:var(--font-mono);color:var(--blueprint-line);font-size:14px;">SAILOR AGE +${bio.year} YRS</span>
                <input type="range" min="0" max="10" value="${bio.year}" data-slider="biolab-year" aria-label="Years of cellular regeneration" />
                <span style="font-family:var(--font-mono);color:var(--teal);font-size:13px;">~${overallReplaced}% Body Cells New</span>
              </div>
              <div style="display:flex;gap:14px;align-items:center;margin-top:10px;flex-wrap:wrap;">
                <svg width="78" height="118" viewBox="0 0 80 120" aria-hidden="true" style="flex-shrink:0;">
                  <circle cx="40" cy="20" r="14" fill="rgba(46,196,182,0.28)" stroke="#2ec4b6" stroke-width="2.5"/>
                  <rect x="24" y="38" width="32" height="44" rx="12" fill="rgba(230,162,60,${0.2 + overallReplaced * 6e-3})" stroke="#4cc9f0" stroke-width="2"/>
                  <line x1="24" y1="46" x2="10" y2="74" stroke="#4cc9f0" stroke-width="5" stroke-linecap="round"/>
                  <line x1="56" y1="46" x2="70" y2="74" stroke="#4cc9f0" stroke-width="5" stroke-linecap="round"/>
                  <line x1="33" y1="82" x2="29" y2="112" stroke="#4cc9f0" stroke-width="6" stroke-linecap="round"/>
                  <line x1="47" y1="82" x2="51" y2="112" stroke="#4cc9f0" stroke-width="6" stroke-linecap="round"/>
                  <circle cx="40" cy="20" r="5" fill="#2ec4b6"/>
                </svg>
                <div style="flex:1;min-width:200px;font-size:13px;line-height:1.45;color:#d6edf9;">
                  <b>Glowing Teal Thread:</b> Even as billions of physical body cells swap out over 7\u201310 years, your
                  ${this.renderTerm("pattern", "Functional Pattern")} and ${this.renderTerm("memory", "Psychological Continuity")} stay unbroken!
                </div>
              </div>
              <div class="organs-grid">${organCards}</div>
            </div>
            ${this.renderCriteriaBlock("biolab", bio.mapping, bio.logged)}
          </div>
        </div>
      </div>
    `;
    }
    renderTeleporterModal(st) {
      const tp = st.teleporter;
      const ran = tp.lastRunMode !== null;
      const isCopy = tp.mode === "copy";
      return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Exhibit 3: Teleporter and Mind Upload Chamber">
          <div class="modal-header">
            <h2>Exhibit 3: Teleporter & Mind Upload Chamber</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">\u2715</button>
          </div>
          <div class="modal-body">
            <div class="blueprint-stage">
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="${!isCopy ? "btn-amber" : "btn-secondary"}" data-action="set-tp-mode" data-mode="destructive">
                    Mode A: Destructive Teleporter
                  </button>
                  <button type="button" class="${isCopy ? "btn-amber" : "btn-secondary"}" data-action="set-tp-mode" data-mode="copy">
                    Mode B: Non-Destructive Copy
                  </button>
                </div>
                <button type="button" class="btn-primary" data-action="run-tp">\u26A1 Run Chamber Test</button>
              </div>

              <div class="teleporter-pods">
                <div class="pod-box ${ran && !isCopy ? "dissolved" : "active-pod"}">
                  <div style="font-family:var(--font-mono);font-size:12px;color:var(--blueprint-line);">POD 1 \u2022 EARTH LAB</div>
                  <div style="font-size:18px;font-weight:700;margin:6px 0;">
                    ${ran && !isCopy ? "Disassembled (0 Atoms)" : "Original Explorer"}
                  </div>
                  <div style="font-size:12px;color:#cfe7f7;">
                    ${ran && !isCopy ? "Physical body scanned & dismantled." : "Original body + memories intact."}
                  </div>
                </div>

                <div style="text-align:center;font-family:var(--font-mono);font-size:12px;color:var(--teal);">
                  ${ran ? isCopy ? "\u2550\u2550 COPY BRANCH \u2550\u2550\u25B6" : "\u2500\u2500 BLUEPRINT BEAM \u2500\u2500\u25B6" : "READY TO SCAN"}
                </div>

                <div class="pod-box ${ran ? "active-pod" : ""}">
                  <div style="font-family:var(--font-mono);font-size:12px;color:var(--blueprint-line);">POD 2 \u2022 MARS / CLOUD</div>
                  <div style="font-size:18px;font-weight:700;margin:6px 0;">
                    ${ran ? isCopy ? "Explorer Copy #2" : "Reconstructed Explorer" : "Empty Receiver Pod"}
                  </div>
                  <div style="font-size:12px;color:#cfe7f7;">
                    ${ran ? "Brand-new atoms / digital silicon, 100% matching memories!" : "Press Run Chamber Test to transmit."}
                  </div>
                </div>
              </div>

              <div style="font-size:13px;line-height:1.45;color:#d6edf9;">
                ${ran && isCopy ? `<b>Branching Paradox!</b> Now TWO explorers walk out of the pods with identical childhood memories. They share ${this.renderTerm("numerical", "Qualitative Identity")}, but ONE person cannot numerically be TWO people!` : `<b>Test Both Modes:</b> Notice how Physical Stuff is never moved\u2014only the information pattern and memory blueprint are transmitted!`}
              </div>
            </div>
            ${this.renderCriteriaBlock("teleporter", tp.mapping, tp.logged)}
          </div>
        </div>
      </div>
    `;
    }
    renderCourtroomModal(st) {
      const cr = st.courtroom;
      if (st.logbook.length === 0) {
        return `
        <div class="modal-backdrop">
          <div class="modal-panel" role="dialog" aria-label="Philosopher Courtroom">
            <div class="modal-header">
              <h2>Exhibit 4: Philosopher Courtroom</h2>
              <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">\u2715</button>
            </div>
            <div class="modal-body" style="text-align:center;padding:28px 20px;">
              <h3 style="font-family:var(--font-display);margin:0 0 8px;">Gather Logbook Evidence First!</h3>
              <p style="max-width:460px;margin:0 auto 18px;line-height:1.5;">
                Before debating the three philosophers, visit at least one exhibit (ideally all 3: Dry Dock, Cell Lab, and Teleporter) and record your findings in your <b>Identity Logbook</b>!
              </p>
              <button type="button" class="btn-primary" data-action="close-modal">Return to Museum Floor</button>
            </div>
          </div>
        </div>
      `;
      }
      if (cr.completed) {
        return `
        <div class="modal-backdrop">
          <div class="modal-panel" role="dialog" aria-label="Master Metaphysician Certificate">
            <div class="modal-header">
              <h2>\u{1F393} Master Metaphysician Certificate</h2>
              <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">\u2715</button>
            </div>
            <div class="modal-body" style="text-align:center;">
              <div style="background:#fffaf0;border:3px double var(--brass);border-radius:14px;padding:20px;">
                <div style="font-family:var(--font-mono);font-size:12px;color:var(--teal-dark);letter-spacing:0.08em;">PARADOX SHIPYARD \u2022 HONOR ROLL</div>
                <h3 style="font-family:var(--font-display);font-size:28px;margin:6px 0 8px;">Case Closed, Metaphysics Explorer!</h3>
                <p style="font-size:15px;line-height:1.5;max-width:540px;margin:0 auto 14px;">
                  You investigated the Ship of Theseus, 10-year Cellular Regeneration, and Mind-Upload Branching, survived museum power outages, and defended your conclusions in the Philosopher Courtroom!
                </p>
                <div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin-bottom:14px;">
                  <div class="hud-pill" style="background:var(--navy-mid);">Insight Score: <span class="hud-mono">${st.score}</span></div>
                  <div class="hud-pill" style="background:var(--navy-mid);">Evidence Logged: <span class="hud-mono">${st.logbook.length}/3</span></div>
                  <div class="hud-pill" style="background:var(--navy-mid);">Breakers Restored: <span class="hud-mono">${st.outage.outagesResolved}</span></div>
                </div>
                <div style="text-align:left;background:rgba(19,44,74,0.06);border-radius:10px;padding:12px;font-size:13px;">
                  <b>Your Courtroom Philosophy Stances:</b>
                  <ul style="margin:6px 0 0;padding-left:20px;">
                    ${cr.chosenStances.map((s) => `<li>${s}</li>`).join("")}
                  </ul>
                </div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn-primary" data-action="close-modal">Keep Exploring Museum</button>
                <button type="button" class="btn-secondary" data-action="new-game">Start New Expedition</button>
              </div>
            </div>
          </div>
        </div>
      `;
      }
      const round = COURT_ROUNDS[cr.roundIndex];
      const evidenceCards = st.logbook.map(
        (entry) => `
          <button type="button" class="evidence-card ${cr.selectedEvidenceId === entry.id ? "selected" : ""}"
            data-action="court-evidence" data-id="${entry.id}" ${cr.roundSubmitted ? "disabled" : ""}>
            <div class="log-meta">${entry.timestamp}</div>
            <div style="font-weight:700;font-size:14px;margin-bottom:4px;">${entry.title}</div>
            <div style="font-size:12px;color:var(--ink-muted);line-height:1.35;">${entry.summary}</div>
          </button>
        `
      ).join("");
      const stanceButtons = round.stances.map(
        (s) => `
          <button type="button" class="evidence-card ${cr.selectedStance === s.id ? "selected" : ""}"
            data-action="court-stance" data-id="${s.id}" ${cr.roundSubmitted ? "disabled" : ""}>
            <div style="font-weight:700;font-size:14px;margin-bottom:3px;">\u2696\uFE0F ${s.label}</div>
            <div style="font-size:12px;color:var(--ink-muted);line-height:1.35;">${s.detail}</div>
          </button>
        `
      ).join("");
      return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Philosopher Courtroom Debate">
          <div class="modal-header">
            <h2>Philosopher Courtroom \u2022 Round ${cr.roundIndex + 1} of ${COURT_ROUNDS.length}</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">\u2715</button>
          </div>
          <div class="modal-body">
            <div class="court-header-card">
              <img class="court-portrait" src="${round.portraitPath}" alt="${round.philosopherName}" />
              <div>
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--amber);text-transform:uppercase;">
                  ${round.philosopherName} \u2022 ${round.philosopherRole}
                </div>
                <div style="font-size:15px;line-height:1.45;margin-top:4px;">${round.claim}</div>
              </div>
            </div>

            <div>
              <div style="font-weight:700;font-size:14px;margin-bottom:6px;">Step 1: Cite a Chronological Logbook Note as Evidence:</div>
              <div class="evidence-list">${evidenceCards}</div>
            </div>

            <div>
              <div style="font-weight:700;font-size:14px;margin-bottom:6px;">Step 2: Choose Your Philosophical Defense:</div>
              <div class="evidence-list">${stanceButtons}</div>
            </div>

            ${cr.roundSubmitted ? `
                  <div class="feedback-box">
                    <b>\u2696\uFE0F Courtroom Ruling:</b> ${cr.roundFeedback}
                  </div>
                  <div class="btn-row">
                    <button type="button" class="btn-primary" data-action="court-next">
                      ${cr.roundIndex + 1 < COURT_ROUNDS.length ? "Next Debate Round \u2192" : "Receive Metaphysician Certificate \u{1F393}"}
                    </button>
                  </div>
                ` : `
                  <div class="btn-row">
                    <button type="button" class="btn-primary" data-action="court-submit">Present Evidence & Defend \u2696\uFE0F</button>
                  </div>
                `}
          </div>
        </div>
      </div>
    `;
    }
    renderLogbookModal(st) {
      const entriesHtml = st.logbook.length === 0 ? `<div style="text-align:center;padding:24px;color:var(--ink-muted);">
            Your Identity Logbook is empty! Visit Exhibit 1 (Dry Dock), Exhibit 2 (Cell Lab), or Exhibit 3 (Teleporter) to record your first observation.
          </div>` : st.logbook.map(
        (e) => `
                <div class="log-entry">
                  <div class="log-meta">${e.timestamp} \u2022 ARCHIVED EVIDENCE</div>
                  <div style="font-weight:700;font-size:16px;margin-bottom:4px;">${e.title}</div>
                  <div style="font-size:14px;line-height:1.45;margin-bottom:6px;">${e.summary}</div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;font-size:12px;margin-bottom:6px;">
                    <span class="title-pill">Physical Stuff: <b>${e.criteria.material?.toUpperCase()}</b></span>
                    <span class="title-pill">Functional Pattern: <b>${e.criteria.pattern?.toUpperCase()}</b></span>
                    <span class="title-pill">Memory: <b>${e.criteria.memory?.toUpperCase()}</b></span>
                  </div>
                  <div style="font-size:12px;color:var(--teal-dark);"><b>Real-World Link:</b> ${e.realWorldLink}</div>
                </div>
              `
      ).join("");
      return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Identity Logbook">
          <div class="modal-header">
            <h2>\u{1F4D3} Chronological Identity Logbook (${st.logbook.length}/3)</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">\u2715</button>
          </div>
          <div class="modal-body">
            <div style="font-size:14px;color:var(--ink-muted);">
              Notes logged here are safely archived for the Philosopher Courtroom Debate.
            </div>
            ${entriesHtml}
          </div>
        </div>
      </div>
    `;
    }
    renderGlossaryModal() {
      const items = Object.values(GLOSSARY).map(
        (g) => `
          <div class="log-entry" style="border-left-color:var(--brass);">
            <div style="font-weight:700;font-size:16px;margin-bottom:4px;">${g.label}</div>
            <div style="font-size:14px;line-height:1.45;margin-bottom:6px;">${g.plainExplanation}</div>
            <div style="font-size:13px;color:var(--ink-muted);"><b>Everyday Example:</b> ${g.realWorldExample}</div>
          </div>
        `
      ).join("");
      return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Philosophy Guide and Glossary">
          <div class="modal-header">
            <h2>\u{1F9ED} Field Guide & Plain-English Glossary</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">\u2715</button>
          </div>
          <div class="modal-body">
            <div class="btn-row" style="justify-content:flex-start;">
              <button type="button" class="btn-secondary" data-action="replay-tutorial">Replay Welcome Guide</button>
              <button type="button" class="btn-amber" data-action="test-outage">\u26A1 Run Practice Power Outage Drill</button>
            </div>
            ${items}
          </div>
        </div>
      </div>
    `;
    }
    getObjectiveText(st) {
      if (st.outage.active) {
        const left = st.outage.switchesFixed.filter((v) => !v).length;
        return `EMERGENCY OUTAGE! Flip ${left} flashing red breaker${left > 1 ? "s" : ""} around the hall!`;
      }
      if (!st.drydock.logged) {
        return this.isCoarsePointer ? "Tap Exhibit 1 (Dry Dock) to test the Ship of Theseus & log your first note." : "Walk (WASD / Click) to Exhibit 1 (Dry Dock) to test the Ship of Theseus.";
      }
      if (!st.biolab.logged) {
        return "Visit Exhibit 2 (Cell Lab) to test 10-year human cell regeneration.";
      }
      if (!st.teleporter.logged) {
        return "Visit Exhibit 3 (Teleporter) to compare destructive upload vs. copy branching.";
      }
      if (!st.courtroom.completed) {
        return "All 3 exhibits logged! Head to Exhibit 4 (Philosopher Courtroom) to debate!";
      }
      return "Master Metaphysician! Revisit any exhibit or test a practice breaker drill.";
    }
    render() {
      const st = gameStore.state;
      if (st.screen === "title") {
        const hasProgress = st.logbook.length > 0 || st.score > 0;
        this.root.innerHTML = `
        <div class="title-overlay">
          <div class="title-card">
            <div class="title-badge">K\u201312 Philosophy & Science Puzzle Lab</div>
            <h1>Paradox Shipyard</h1>
            <p class="title-subtitle">
              Replace every wooden plank of a ship one by one\u2014is it still the same ship?
              Explore identity across wooden ships, regenerating human cells, and digital mind uploads!
            </p>
            <div class="title-pills">
              <span class="title-pill">\u2693 Ship of Theseus Dry Dock</span>
              <span class="title-pill">\u{1F9EC} 10-Year Cell Lab</span>
              <span class="title-pill">\u26A1 Teleporter Copy Paradox</span>
              <span class="title-pill">\u2696\uFE0F Philosopher Courtroom</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn-primary" data-action="start-game">
                ${hasProgress ? "Continue Expedition" : "Start Expedition"}
              </button>
              ${hasProgress ? '<button type="button" class="btn-secondary" data-action="new-game">New Expedition</button>' : ""}
            </div>
          </div>
        </div>
      `;
        return;
      }
      let modalHtml = "";
      if (st.activeModal === "drydock") modalHtml = this.renderDryDockModal(st);
      else if (st.activeModal === "biolab") modalHtml = this.renderBioLabModal(st);
      else if (st.activeModal === "teleporter") modalHtml = this.renderTeleporterModal(st);
      else if (st.activeModal === "courtroom") modalHtml = this.renderCourtroomModal(st);
      else if (st.activeModal === "logbook") modalHtml = this.renderLogbookModal(st);
      else if (st.activeModal === "glossary") modalHtml = this.renderGlossaryModal();
      const wizardHtml = st.activeWizard ? `
        <div class="wizard-backdrop">
          <div class="wizard-card" role="dialog" aria-label="${st.activeWizard.title}">
            <div class="wizard-eyebrow">${st.activeWizard.eyebrow}</div>
            <h3>${st.activeWizard.title}</h3>
            <p>${st.activeWizard.body}</p>
            <div class="wizard-example">${st.activeWizard.example}</div>
            <div class="btn-row" style="justify-content:flex-end;">
              <button type="button" class="btn-primary" data-action="dismiss-wizard">Got It!</button>
            </div>
          </div>
        </div>
      ` : "";
      const outageHtml = st.outage.active ? `
        <div class="outage-banner">
          <span>\u26A0\uFE0F <b>POWER OUTAGE!</b> Breakers left: <b>${st.outage.switchesFixed.filter((v) => !v).length}</b> \u2022 Timer: <b data-outage-timer>${Math.ceil(st.outage.timeRemaining)}s</b></span>
          ${st.outage.notesSecured ? '<span style="font-size:13px;background:rgba(0,0,0,0.28);padding:4px 10px;border-radius:8px;">\u2713 Notes Vault-Locked</span>' : '<button type="button" class="btn-amber" data-action="quick-lock">\u{1F512} Quick-Lock Logbook (+6s)</button>'}
        </div>
      ` : "";
      const toastHtml = st.toast ? `<div class="objective-strip" style="border-color:var(--teal);background:rgba(13,48,54,0.96);">${st.toast}</div>` : "";
      const overlayOpen = Boolean(st.activeModal || st.activeWizard);
      this.root.innerHTML = `
      ${overlayOpen ? "" : `
      <div class="hud-bar">
        <div class="hud-cluster">
          <div class="hud-pill">Insight <span class="hud-mono">${st.score}</span></div>
          <div class="hud-pill">Exhibits <span class="hud-mono">${st.logbook.length}/3</span></div>
        </div>
        <div class="hud-cluster">
          <button type="button" class="hud-btn ${st.logbook.length > 0 ? "active-badge" : ""}" data-action="open-modal" data-modal="logbook">
            \u{1F4D3} Logbook <span class="badge-count">${st.logbook.length}</span>
          </button>
          <button type="button" class="hud-btn" data-action="open-modal" data-modal="glossary">\u{1F9ED} Guide</button>
          <button type="button" class="hud-btn" data-action="toggle-mute" aria-label="Toggle Sound">
            ${st.muted ? "\u{1F507}" : "\u{1F50A}"}
          </button>
        </div>
      </div>

      <div class="bottom-dock">
        ${toastHtml}
        ${outageHtml}
        <div class="objective-strip">
          <span class="objective-tag">${st.tutorial.active && st.tutorial.step === 0 ? "STEP 1/3" : "GOAL"}</span>
          <span>${this.getObjectiveText(st)}</span>
        </div>
      </div>
          `}

      ${modalHtml}
      ${wizardHtml}
    `;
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
    await gameStore.hydrate();
    const uiRoot = document.getElementById("ui-root");
    if (uiRoot) {
      new OverlayUI(uiRoot);
    }
    const museumScene = new MuseumScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0b1c30",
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
      scene: [museumScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
        });
      }
    });
    window.game = {
      get state() {
        const s = gameStore.state;
        return {
          screen: s.screen,
          score: s.score,
          lives: 3,
          player: { x: s.playerPos.x, y: s.playerPos.y },
          exhibitsLogged: s.logbook.length,
          activeModal: s.activeModal,
          outageActive: s.outage.active,
          courtroomCompleted: s.courtroom.completed
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          museumScene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("MuseumScene");
      },
      resume() {
        game.scene.resume("MuseumScene");
      },
      openExhibit(id) {
        if (gameStore.state.screen === "title") gameStore.startExpedition(false);
        gameStore.dismissWizard();
        gameStore.openModal(id);
      },
      triggerOutage() {
        if (gameStore.state.screen === "title") gameStore.startExpedition(false);
        gameStore.dismissWizard();
        gameStore.closeModal();
        gameStore.triggerPowerOutage();
      },
      getFullState() {
        return gameStore.state;
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWkwY1hJWC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL011c2V1bVNjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvZGF0YS9waGlsb3NvcGh5LnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL3NmeC50cyIsICIuLi9zcmMvc3RhdGUvZ2FtZVN0YXRlLnRzIiwgIi4uL3NyYy91aS9PdmVybGF5VUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IE11c2V1bVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTXVzZXVtU2NlbmUnO1xuaW1wb3J0IHsgZ2FtZVN0b3JlIH0gZnJvbSAnLi9zdGF0ZS9nYW1lU3RhdGUnO1xuaW1wb3J0IHsgT3ZlcmxheVVJIH0gZnJvbSAnLi91aS9PdmVybGF5VUknO1xuaW1wb3J0IHR5cGUgeyBFeGhpYml0SWQgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgYW55KT8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKTtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKTtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIGN0eDogYW55LCBnbzogYW55LCBlbDogYW55KSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBmb250IHJlYWRpbmVzcyByZWplY3Rpb24gaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgYXdhaXQgZ2FtZVN0b3JlLmh5ZHJhdGUoKTtcblxuICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpO1xuICBpZiAodWlSb290KSB7XG4gICAgbmV3IE92ZXJsYXlVSSh1aVJvb3QpO1xuICB9XG5cbiAgY29uc3QgbXVzZXVtU2NlbmUgPSBuZXcgTXVzZXVtU2NlbmUoKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwYjFjMzAnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0LFxuICAgIH0sXG4gICAgc2NlbmU6IFttdXNldW1TY2VuZV0sXG4gIH0pO1xuXG4gIC8vIFdlYkdMIGNvbnRleHQgbG9zcyBzYWZlZ3VhcmRcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRGV0ZXJtaW5pc3RpYyBkZWJ1ZyAmIHBsYXl0ZXN0IGhhbmRsZVxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBzID0gZ2FtZVN0b3JlLnN0YXRlO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuOiBzLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IHMuc2NvcmUsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBwbGF5ZXI6IHsgeDogcy5wbGF5ZXJQb3MueCwgeTogcy5wbGF5ZXJQb3MueSB9LFxuICAgICAgICBleGhpYml0c0xvZ2dlZDogcy5sb2dib29rLmxlbmd0aCxcbiAgICAgICAgYWN0aXZlTW9kYWw6IHMuYWN0aXZlTW9kYWwsXG4gICAgICAgIG91dGFnZUFjdGl2ZTogcy5vdXRhZ2UuYWN0aXZlLFxuICAgICAgICBjb3VydHJvb21Db21wbGV0ZWQ6IHMuY291cnRyb29tLmNvbXBsZXRlZCxcbiAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBtdXNldW1TY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucGF1c2UoJ011c2V1bVNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnTXVzZXVtU2NlbmUnKTtcbiAgICB9LFxuICAgIG9wZW5FeGhpYml0KGlkOiBFeGhpYml0SWQpIHtcbiAgICAgIGlmIChnYW1lU3RvcmUuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSBnYW1lU3RvcmUuc3RhcnRFeHBlZGl0aW9uKGZhbHNlKTtcbiAgICAgIGdhbWVTdG9yZS5kaXNtaXNzV2l6YXJkKCk7XG4gICAgICBnYW1lU3RvcmUub3Blbk1vZGFsKGlkKTtcbiAgICB9LFxuICAgIHRyaWdnZXJPdXRhZ2UoKSB7XG4gICAgICBpZiAoZ2FtZVN0b3JlLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykgZ2FtZVN0b3JlLnN0YXJ0RXhwZWRpdGlvbihmYWxzZSk7XG4gICAgICBnYW1lU3RvcmUuZGlzbWlzc1dpemFyZCgpO1xuICAgICAgZ2FtZVN0b3JlLmNsb3NlTW9kYWwoKTtcbiAgICAgIGdhbWVTdG9yZS50cmlnZ2VyUG93ZXJPdXRhZ2UoKTtcbiAgICB9LFxuICAgIGdldEZ1bGxTdGF0ZSgpIHtcbiAgICAgIHJldHVybiBnYW1lU3RvcmUuc3RhdGU7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgZ2FtZVN0b3JlIH0gZnJvbSAnLi4vc3RhdGUvZ2FtZVN0YXRlJztcbmltcG9ydCB0eXBlIHsgRXhoaWJpdElkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRXhoaWJpdENvbmZpZyB7XG4gIGlkOiBFeGhpYml0SWQ7XG4gIHRleHR1cmVLZXk6IHN0cmluZztcbiAgbGFiZWw6IHN0cmluZztcbiAgc3VibGFiZWw6IHN0cmluZztcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHNjYWxlOiBudW1iZXI7XG59XG5cbmNvbnN0IFdPUkxEX1cgPSAxMjgwO1xuY29uc3QgV09STERfSCA9IDc2MDtcblxuY29uc3QgRVhISUJJVFM6IEV4aGliaXRDb25maWdbXSA9IFtcbiAgeyBpZDogJ2RyeWRvY2snLCB0ZXh0dXJlS2V5OiAnZXhoaWJpdF9kcnlkb2NrJywgbGFiZWw6ICcxLiBEUlkgRE9DSycsIHN1YmxhYmVsOiAnU2hpcCBvZiBUaGVzZXVzJywgeDogMzEwLCB5OiAyMjUsIHNjYWxlOiAwLjQ0IH0sXG4gIHsgaWQ6ICdiaW9sYWInLCB0ZXh0dXJlS2V5OiAnZXhoaWJpdF9iaW9sYWInLCBsYWJlbDogJzIuIENFTEwgTEFCJywgc3VibGFiZWw6ICcxMC1ZZWFyIFJlbmV3YWwnLCB4OiA5NjUsIHk6IDIyNSwgc2NhbGU6IDAuNDQgfSxcbiAgeyBpZDogJ3RlbGVwb3J0ZXInLCB0ZXh0dXJlS2V5OiAnZXhoaWJpdF90ZWxlcG9ydGVyJywgbGFiZWw6ICczLiBURUxFUE9SVEVSJywgc3VibGFiZWw6ICdNaW5kIFVwbG9hZCBDb3B5JywgeDogMzEwLCB5OiA1NTAsIHNjYWxlOiAwLjQ0IH0sXG4gIHsgaWQ6ICdjb3VydHJvb20nLCB0ZXh0dXJlS2V5OiAnZXhoaWJpdF9jb3VydHJvb20nLCBsYWJlbDogJzQuIENPVVJUUk9PTScsIHN1YmxhYmVsOiAnUGhpbG9zb3BoZXIgRGViYXRlJywgeDogOTY1LCB5OiA1NTAsIHNjYWxlOiAwLjQ0IH0sXG5dO1xuXG5jb25zdCBTV0lUQ0hfUE9TSVRJT05TOiBbbnVtYmVyLCBudW1iZXJdW10gPSBbXG4gIFs2NDAsIDEzMF0sXG4gIFsxMjUsIDM5MF0sXG4gIFsxMTU1LCAzOTBdLFxuXTtcblxuZXhwb3J0IGNsYXNzIE11c2V1bVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBmbG9vclRpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBjb25uZWN0b3JHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGxheWVyITogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSBwbGF5ZXJTaGFkb3chOiBQaGFzZXIuR2FtZU9iamVjdHMuRWxsaXBzZTtcbiAgcHJpdmF0ZSB0YXJnZXRNYXJrZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBwcml2YXRlIG91dGFnZU92ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIHN3aXRjaFNwcml0ZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGVbXSA9IFtdO1xuICBwcml2YXRlIHN3aXRjaFJpbmdzOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjW10gPSBbXTtcbiAgcHJpdmF0ZSBleGhpYml0QmFkZ2VzOiBNYXA8RXhoaWJpdElkLCBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgcHJvbXB0VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUga2V5cyE6IHtcbiAgICBXOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIEE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgUzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBEOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIEU6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgU1BBQ0U6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgVVA6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgRE9XTjogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBMRUZUOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIFJJR0hUOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICB9O1xuXG4gIHByaXZhdGUgd2Fsa1RhcmdldDogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgYWN0aW9uPzogKCkgPT4gdm9pZCB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbmVhcmVzdEV4aGliaXQ6IEV4aGliaXRJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG5lYXJlc3RTd2l0Y2g6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHdhbGtBbmltUmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSB3YWxrQm9iVGltZSA9IDA7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBzdG9yZUxpc3RlbmVyPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignTXVzZXVtU2NlbmUnKTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdibHVlcHJpbnRfZmxvb3InLCAnYXNzZXRzL2JhY2tncm91bmRzL2JsdWVwcmludF9mbG9vci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2V4cGxvcmVyJywgJ2Fzc2V0cy9zcHJpdGVzL2V4cGxvcmVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZXhoaWJpdF9kcnlkb2NrJywgJ2Fzc2V0cy9zcHJpdGVzL2V4aGliaXRfZHJ5ZG9jay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2V4aGliaXRfYmlvbGFiJywgJ2Fzc2V0cy9zcHJpdGVzL2V4aGliaXRfYmlvbGFiLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZXhoaWJpdF90ZWxlcG9ydGVyJywgJ2Fzc2V0cy9zcHJpdGVzL2V4aGliaXRfdGVsZXBvcnRlci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2V4aGliaXRfY291cnRyb29tJywgJ2Fzc2V0cy9zcHJpdGVzL2V4aGliaXRfY291cnRyb29tLnBuZycpO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgncG93ZXJfc3dpdGNoJywgJ2Fzc2V0cy9zcHJpdGVzL3Bvd2VyX3N3aXRjaF8yeDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogMjU2LFxuICAgICAgZnJhbWVIZWlnaHQ6IDI1NixcbiAgICB9KTtcbiAgICAvLyBBbmltYXRlZCB3YWxrIHNlcXVlbmNlIGdlbmVyYXRlZCBieSBhZGRfYW5pbWF0aW9uXG4gICAgdGhpcy5sb2FkLnBhY2soJ2V4cGxvcmVyX3dhbGtfcGFjaycsICdhc3NldHMvZXhwbG9yZXJfd2Fsay9wYWNrLmpzb24nLCAnZXhwbG9yZXJfd2FsaycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gc3RhdGUgY2xlYW5seVxuICAgIHRoaXMud2Fsa1RhcmdldCA9IG51bGw7XG4gICAgdGhpcy5uZWFyZXN0RXhoaWJpdCA9IG51bGw7XG4gICAgdGhpcy5uZWFyZXN0U3dpdGNoID0gbnVsbDtcbiAgICB0aGlzLnN3aXRjaFNwcml0ZXMgPSBbXTtcbiAgICB0aGlzLnN3aXRjaFJpbmdzID0gW107XG4gICAgdGhpcy5leGhpYml0QmFkZ2VzLmNsZWFyKCk7XG4gICAgdGhpcy53YWxrQW5pbVJlYWR5ID0gdGhpcy5hbmltcy5leGlzdHMoJ2V4cGxvcmVyX3dhbGsnKTtcblxuICAgIC8vIFNlYW1sZXNzIGJsdWVwcmludCBmbG9vciAoMTY4MHgxNjgwIGZpdHMgV2ViR0wgMSBjbGVhbmx5IGFuZCBmaWxscyBwb3J0cmFpdCBzY3JlZW5zKVxuICAgIHRoaXMuZmxvb3JUaWxlID0gdGhpcy5hZGQudGlsZVNwcml0ZShXT1JMRF9XIC8gMiwgV09STERfSCAvIDIsIDE2ODAsIDE2ODAsICdibHVlcHJpbnRfZmxvb3InKTtcbiAgICB0aGlzLmZsb29yVGlsZS5zZXREZXB0aCgwKTtcblxuICAgIC8vIFN1YnRsZSBkcmFmdGluZyBiYXkgZnJhbWVzIGFuZCBjb25uZWN0b3IgbGluZXNcbiAgICB0aGlzLmNvbm5lY3RvckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyBDZW50ZXIgQ29tcGFzcyBNZWRhbGxpb25cbiAgICBjb25zdCBjb21wYXNzTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoV09STERfVyAvIDIsIFdPUkxEX0ggLyAyIC0gNzAsICdQQVJBRE9YIFNISVBZQVJEXFxuSURFTlRJVFkgTEFCJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2UgTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgY29sb3I6ICcjNjdjOGY1JyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldEFscGhhKDAuNTUpXG4gICAgICAuc2V0RGVwdGgoMik7XG4gICAgY29tcGFzc0xhYmVsLnNldExpbmVTcGFjaW5nKDQpO1xuXG4gICAgLy8gRXhoaWJpdHNcbiAgICBmb3IgKGNvbnN0IGV4IG9mIEVYSElCSVRTKSB7XG4gICAgICBjb25zdCBzaGFkb3cgPSB0aGlzLmFkZC5lbGxpcHNlKGV4LngsIGV4LnkgKyA2MiwgMTc1LCA1OCwgMHgwNTEwMWQsIDAuNDUpLnNldERlcHRoKDQpO1xuICAgICAgc2hhZG93LnNldFN0cm9rZVN0eWxlKDEuNSwgMHg0Y2M5ZjAsIDAuNCk7XG5cbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKGV4LngsIGV4LnksIGV4LnRleHR1cmVLZXkpLnNldFNjYWxlKGV4LnNjYWxlKS5zZXREZXB0aCg2KTtcbiAgICAgIHNwcml0ZS5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgICBzcHJpdGUub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICAgIHBvaW50ZXIuZXZlbnQ/LnN0b3BQcm9wYWdhdGlvbj8uKCk7XG4gICAgICAgIGlmIChnYW1lU3RvcmUuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgZ2FtZVN0b3JlLnN0YXRlLmFjdGl2ZU1vZGFsIHx8IGdhbWVTdG9yZS5zdGF0ZS5hY3RpdmVXaXphcmQpIHJldHVybjtcbiAgICAgICAgdGhpcy53YWxrVGFyZ2V0ID0ge1xuICAgICAgICAgIHg6IGV4LngsXG4gICAgICAgICAgeTogZXgueSArIDkyLFxuICAgICAgICAgIGFjdGlvbjogKCkgPT4gZ2FtZVN0b3JlLm9wZW5Nb2RhbChleC5pZCksXG4gICAgICAgIH07XG4gICAgICAgIHRoaXMuc2hvd1RhcmdldE1hcmtlcihleC54LCBleC55ICsgOTIpO1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IGJhZGdlID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoZXgueCwgZXgueSAtIDEwOCwgYCR7ZXgubGFiZWx9XFxuJHtleC5zdWJsYWJlbH1gLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYSBSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmNmVmZTAnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwZDIyM2EnLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogMTAsIHk6IDYgfSxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0RGVwdGgoMTUpO1xuICAgICAgdGhpcy5leGhpYml0QmFkZ2VzLnNldChleC5pZCwgYmFkZ2UpO1xuICAgIH1cblxuICAgIC8vIFBvd2VyIFN3aXRjaGVzXG4gICAgU1dJVENIX1BPU0lUSU9OUy5mb3JFYWNoKChbc3gsIHN5XSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCByaW5nID0gdGhpcy5hZGQuY2lyY2xlKHN4LCBzeSwgNDQsIDB4ZmY1YTVhLCAwLjIpLnNldFN0cm9rZVN0eWxlKDMsIDB4ZmZkMTY2LCAwLjk1KS5zZXREZXB0aCg0KTtcbiAgICAgIHJpbmcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLnN3aXRjaFJpbmdzLnB1c2gocmluZyk7XG5cbiAgICAgIGNvbnN0IHN3ID0gdGhpcy5hZGQuc3ByaXRlKHN4LCBzeSwgJ3Bvd2VyX3N3aXRjaCcsIDApLnNldFNjYWxlKDAuMzIpLnNldERlcHRoKDcpO1xuICAgICAgc3cuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgICAgc3cub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICAgIHBvaW50ZXIuZXZlbnQ/LnN0b3BQcm9wYWdhdGlvbj8uKCk7XG4gICAgICAgIGlmIChnYW1lU3RvcmUuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgZ2FtZVN0b3JlLnN0YXRlLmFjdGl2ZU1vZGFsIHx8IGdhbWVTdG9yZS5zdGF0ZS5hY3RpdmVXaXphcmQpIHJldHVybjtcbiAgICAgICAgaWYgKCFnYW1lU3RvcmUuc3RhdGUub3V0YWdlLmFjdGl2ZSkge1xuICAgICAgICAgIGdhbWVTdG9yZS5zaG93VG9hc3QoYEJhY2t1cCBCcmVha2VyICMke2lkeCArIDF9OiBQb3dlcmVkICYgc3RlYWR5LmApO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLndhbGtUYXJnZXQgPSB7XG4gICAgICAgICAgeDogc3gsXG4gICAgICAgICAgeTogc3kgKyA0NixcbiAgICAgICAgICBhY3Rpb246ICgpID0+IGdhbWVTdG9yZS5maXhQb3dlclN3aXRjaChpZHgpLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnNob3dUYXJnZXRNYXJrZXIoc3gsIHN5ICsgNDYpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnN3aXRjaFNwcml0ZXMucHVzaChzdyk7XG5cbiAgICAgIHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KHN4LCBzeSAtIDQ2LCBgQlJFQUtFUiAke2lkeCArIDF9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZSBNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgY29sb3I6ICcjOWFkOGY4JyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDExLDI4LDQ4LDAuODUpJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDMgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxMik7XG4gICAgfSk7XG5cbiAgICAvLyBUYXJnZXQgZGVzdGluYXRpb24gcmluZ1xuICAgIHRoaXMudGFyZ2V0TWFya2VyID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDE0LCAweDJlYzRiNiwgMC4yNSkuc2V0U3Ryb2tlU3R5bGUoMiwgMHgyZWM0YjYsIDAuOTUpLnNldERlcHRoKDUpLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gUGxheWVyIEV4cGxvcmVyIChmb290LWFuY2hvcmVkIHRvIG1hdGNoIGV4cGxvcmVyX3dhbGsvYW5pbWF0aW9uLmpzb24gb3JpZ2luIFswLjUsIDAuOTg0NF0pXG4gICAgY29uc3Qgc3RhcnRQb3MgPSBnYW1lU3RvcmUuc3RhdGUucGxheWVyUG9zO1xuICAgIHRoaXMucGxheWVyU2hhZG93ID0gdGhpcy5hZGQuZWxsaXBzZShzdGFydFBvcy54LCBzdGFydFBvcy55ICsgNCwgNDgsIDE2LCAweDA1MTAxZCwgMC40OCkuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy5wbGF5ZXIgPSB0aGlzLmFkZC5zcHJpdGUoc3RhcnRQb3MueCwgc3RhcnRQb3MueSwgJ2V4cGxvcmVyJykuc2V0U2NhbGUoMC4zNikuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMucGxheWVyLnNldE9yaWdpbigwLjUsIDAuOTg0NCk7XG5cbiAgICAvLyBGbG9hdGluZyBwcm94aW1pdHkgcHJvbXB0XG4gICAgdGhpcy5wcm9tcHRUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHN0YXJ0UG9zLngsIHN0YXJ0UG9zLnkgLSAxMDIsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGEgUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjMGIxYzMwJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnI2Y0YzE1ZCcsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogOSwgeTogNSB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDE4KVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gT3V0YWdlIGRpbSBvdmVybGF5ICh3b3JsZC1zaXplZClcbiAgICB0aGlzLm91dGFnZU92ZXJsYXkgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZShXT1JMRF9XIC8gMiwgV09STERfSCAvIDIsIFdPUkxEX1cgKyA2MDAsIFdPUkxEX0ggKyA2MDAsIDB4MWEwOTA5LCAwLjQyKVxuICAgICAgLnNldERlcHRoKDE0KVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gS2V5Ym9hcmQgY29udHJvbHNcbiAgICBpZiAodGhpcy5pbnB1dC5rZXlib2FyZCkge1xuICAgICAgdGhpcy5rZXlzID0ge1xuICAgICAgICBXOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVyksXG4gICAgICAgIEE6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5BKSxcbiAgICAgICAgUzogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlMpLFxuICAgICAgICBEOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRCksXG4gICAgICAgIEU6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5FKSxcbiAgICAgICAgU1BBQ0U6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TUEFDRSksXG4gICAgICAgIFVQOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVVApLFxuICAgICAgICBET1dOOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRE9XTiksXG4gICAgICAgIExFRlQ6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5MRUZUKSxcbiAgICAgICAgUklHSFQ6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5SSUdIVCksXG4gICAgICB9O1xuICAgIH1cblxuICAgIC8vIFRhcC9jbGljayBmbG9vciB0byB3YWxrXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmIChnYW1lU3RvcmUuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgZ2FtZVN0b3JlLnN0YXRlLmFjdGl2ZU1vZGFsIHx8IGdhbWVTdG9yZS5zdGF0ZS5hY3RpdmVXaXphcmQpIHJldHVybjtcbiAgICAgIGNvbnN0IHdvcmxkUHQgPSB0aGlzLmNhbWVyYXMubWFpbi5nZXRXb3JsZFBvaW50KHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIGNvbnN0IGNsYW1wZWRYID0gUGhhc2VyLk1hdGguQ2xhbXAod29ybGRQdC54LCA3MCwgV09STERfVyAtIDcwKTtcbiAgICAgIGNvbnN0IGNsYW1wZWRZID0gUGhhc2VyLk1hdGguQ2xhbXAod29ybGRQdC55LCA5MCwgV09STERfSCAtIDY1KTtcbiAgICAgIHRoaXMud2Fsa1RhcmdldCA9IHsgeDogY2xhbXBlZFgsIHk6IGNsYW1wZWRZIH07XG4gICAgICB0aGlzLnNob3dUYXJnZXRNYXJrZXIoY2xhbXBlZFgsIGNsYW1wZWRZKTtcbiAgICB9KTtcblxuICAgIC8vIFJlc3BvbnNpdmUgY2FtZXJhIGZyYW1pbmdcbiAgICB0aGlzLnVwZGF0ZUNhbWVyYUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLnVwZGF0ZUNhbWVyYUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICAvLyBTdG9yZSBzeW5jXG4gICAgdGhpcy5zdG9yZUxpc3RlbmVyID0gKCkgPT4gdGhpcy5zeW5jV29ybGRWaXN1YWxzKCk7XG4gICAgZ2FtZVN0b3JlLm9uKCdjaGFuZ2UnLCB0aGlzLnN0b3JlTGlzdGVuZXIpO1xuICAgIHRoaXMuc3luY1dvcmxkVmlzdWFscygpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIGlmICh0aGlzLnN0b3JlTGlzdGVuZXIpIGdhbWVTdG9yZS5vZmYoJ2NoYW5nZScsIHRoaXMuc3RvcmVMaXN0ZW5lcik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNhbWVyYUxheW91dCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcy5tYWluO1xuICAgIGlmICghY2FtKSByZXR1cm47XG4gICAgY2FtLnNldFZpZXdwb3J0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuICAgIC8vIEZpdCB0aGUgbXVzZXVtIGhhbGwgbmljZWx5IG9uIGRlc2t0b3AsIGVkaXRvciBwYW5lLCBhbmQgcG9ydHJhaXQvbGFuZHNjYXBlIHBob25lc1xuICAgIGNvbnN0IHpvb21YID0gd2lkdGggLyAoV09STERfVyArIDQwKTtcbiAgICBjb25zdCB6b29tWSA9IGhlaWdodCAvIChXT1JMRF9IICsgODApO1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoZWlnaHQgPiB3aWR0aDtcbiAgICBjb25zdCB6b29tID0gaXNQb3J0cmFpdCA/IE1hdGgubWF4KDAuNTgsIHdpZHRoIC8gNzQwKSA6IE1hdGgubWF4KDAuNDUsIE1hdGgubWluKHpvb21YLCB6b29tWSkpO1xuICAgIGNhbS5zZXRab29tKHpvb20pO1xuICAgIGNhbS5yZW1vdmVCb3VuZHMoKTtcbiAgICBpZiAoaXNQb3J0cmFpdCkge1xuICAgICAgY2FtLnN0YXJ0Rm9sbG93KHRoaXMucGxheWVyLCB0cnVlLCAwLjE1LCAwLjE1KTtcbiAgICAgIGNhbS5jZW50ZXJPbih0aGlzLnBsYXllci54LCB0aGlzLnBsYXllci55KTtcbiAgICB9IGVsc2Uge1xuICAgICAgY2FtLnN0b3BGb2xsb3coKTtcbiAgICAgIGNhbS5jZW50ZXJPbihXT1JMRF9XIC8gMiwgV09STERfSCAvIDIpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RhcmdldE1hcmtlcih4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGFyZ2V0TWFya2VyLnNldFBvc2l0aW9uKHgsIHkpLnNldFZpc2libGUodHJ1ZSkuc2V0U2NhbGUoMSk7XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMudGFyZ2V0TWFya2VyKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy50YXJnZXRNYXJrZXIsXG4gICAgICBzY2FsZTogMS40NSxcbiAgICAgIGFscGhhOiAwLjI1LFxuICAgICAgZHVyYXRpb246IDUwMCxcbiAgICAgIHlveW86IHRydWUsXG4gICAgICByZXBlYXQ6IC0xLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jV29ybGRWaXN1YWxzKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0ID0gZ2FtZVN0b3JlLnN0YXRlO1xuXG4gICAgLy8gRHJhdyBibHVlcHJpbnQgY29ubmVjdG9yIHRocmVhZHMgYmV0d2VlbiBsb2dnZWQgZXhoaWJpdHMgYW5kIENvdXJ0cm9vbVxuICAgIHRoaXMuY29ubmVjdG9yR2Z4LmNsZWFyKCk7XG4gICAgY29uc3QgY291cnQgPSBFWEhJQklUUy5maW5kKChlKSA9PiBlLmlkID09PSAnY291cnRyb29tJykhO1xuICAgIGZvciAoY29uc3QgZXggb2YgRVhISUJJVFMpIHtcbiAgICAgIGNvbnN0IGlzTG9nZ2VkID1cbiAgICAgICAgKGV4LmlkID09PSAnZHJ5ZG9jaycgJiYgc3QuZHJ5ZG9jay5sb2dnZWQpIHx8XG4gICAgICAgIChleC5pZCA9PT0gJ2Jpb2xhYicgJiYgc3QuYmlvbGFiLmxvZ2dlZCkgfHxcbiAgICAgICAgKGV4LmlkID09PSAndGVsZXBvcnRlcicgJiYgc3QudGVsZXBvcnRlci5sb2dnZWQpIHx8XG4gICAgICAgIChleC5pZCA9PT0gJ2NvdXJ0cm9vbScgJiYgc3QuY291cnRyb29tLmNvbXBsZXRlZCk7XG5cbiAgICAgIC8vIEJheSByZWN0YW5nbGVcbiAgICAgIHRoaXMuY29ubmVjdG9yR2Z4LmxpbmVTdHlsZSgyLCBpc0xvZ2dlZCA/IDB4MmVjNGI2IDogMHg0Y2M5ZjAsIGlzTG9nZ2VkID8gMC43OCA6IDAuMzUpO1xuICAgICAgdGhpcy5jb25uZWN0b3JHZnguc3Ryb2tlUm91bmRlZFJlY3QoZXgueCAtIDEzNSwgZXgueSAtIDk1LCAyNzAsIDE5MCwgMTgpO1xuXG4gICAgICBpZiAoZXguaWQgIT09ICdjb3VydHJvb20nKSB7XG4gICAgICAgIHRoaXMuY29ubmVjdG9yR2Z4LmxpbmVTdHlsZShpc0xvZ2dlZCA/IDQgOiAyLCBpc0xvZ2dlZCA/IDB4MmVjNGI2IDogMHg0Y2M5ZjAsIGlzTG9nZ2VkID8gMC44NSA6IDAuMik7XG4gICAgICAgIHRoaXMuY29ubmVjdG9yR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLmNvbm5lY3RvckdmeC5tb3ZlVG8oZXgueCwgZXgueSk7XG4gICAgICAgIHRoaXMuY29ubmVjdG9yR2Z4LmxpbmVUbyhXT1JMRF9XIC8gMiwgV09STERfSCAvIDIpO1xuICAgICAgICB0aGlzLmNvbm5lY3RvckdmeC5saW5lVG8oY291cnQueCwgY291cnQueSk7XG4gICAgICAgIHRoaXMuY29ubmVjdG9yR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgYmFkZ2UgPSB0aGlzLmV4aGliaXRCYWRnZXMuZ2V0KGV4LmlkKTtcbiAgICAgIGlmIChiYWRnZSkge1xuICAgICAgICBjb25zdCBtYXJrID0gaXNMb2dnZWQgPyAnIFx1MjcxMycgOiAnJztcbiAgICAgICAgYmFkZ2Uuc2V0VGV4dChgJHtleC5sYWJlbH0ke21hcmt9XFxuJHtleC5zdWJsYWJlbH1gKTtcbiAgICAgICAgYmFkZ2Uuc2V0QmFja2dyb3VuZENvbG9yKGlzTG9nZ2VkID8gJyMxNjViNTQnIDogJyMwZDIyM2EnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBQb3dlciBzd2l0Y2hlcyAmIG91dGFnZSBvdmVybGF5XG4gICAgdGhpcy5vdXRhZ2VPdmVybGF5LnNldFZpc2libGUoc3Qub3V0YWdlLmFjdGl2ZSk7XG4gICAgdGhpcy5zd2l0Y2hTcHJpdGVzLmZvckVhY2goKHN3LCBpKSA9PiB7XG4gICAgICBjb25zdCBmaXhlZCA9IHN0Lm91dGFnZS5zd2l0Y2hlc0ZpeGVkW2ldO1xuICAgICAgc3cuc2V0RnJhbWUoZml4ZWQgPyAwIDogMSk7XG4gICAgICB0aGlzLnN3aXRjaFJpbmdzW2ldLnNldFZpc2libGUoc3Qub3V0YWdlLmFjdGl2ZSAmJiAhZml4ZWQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0U2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3QgPSBnYW1lU3RvcmUuc3RhdGU7XG4gICAgZ2FtZVN0b3JlLnRpY2soZHRTZWNvbmRzKTtcblxuICAgIC8vIFB1bHNlIG91dGFnZSByaW5nc1xuICAgIGlmIChzdC5vdXRhZ2UuYWN0aXZlKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuODUgKyBNYXRoLnNpbih0aGlzLnRpbWUubm93ICogMC4wMSkgKiAwLjI1O1xuICAgICAgdGhpcy5zd2l0Y2hSaW5ncy5mb3JFYWNoKChyaW5nLCBpKSA9PiB7XG4gICAgICAgIGlmICghc3Qub3V0YWdlLnN3aXRjaGVzRml4ZWRbaV0pIHtcbiAgICAgICAgICByaW5nLnNldFNjYWxlKHB1bHNlKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgaWYgKHN0LnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHN0LmFjdGl2ZU1vZGFsIHx8IHN0LmFjdGl2ZVdpemFyZCkge1xuICAgICAgdGhpcy5wcm9tcHRUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFJlYWQga2V5Ym9hcmQgKyBnYW1lcGFkIG1vdmVtZW50XG4gICAgbGV0IHZ4ID0gMDtcbiAgICBsZXQgdnkgPSAwO1xuICAgIGlmICh0aGlzLmtleXMpIHtcbiAgICAgIGlmICh0aGlzLmtleXMuQS5pc0Rvd24gfHwgdGhpcy5rZXlzLkxFRlQuaXNEb3duKSB2eCAtPSAxO1xuICAgICAgaWYgKHRoaXMua2V5cy5ELmlzRG93biB8fCB0aGlzLmtleXMuUklHSFQuaXNEb3duKSB2eCArPSAxO1xuICAgICAgaWYgKHRoaXMua2V5cy5XLmlzRG93biB8fCB0aGlzLmtleXMuVVAuaXNEb3duKSB2eSAtPSAxO1xuICAgICAgaWYgKHRoaXMua2V5cy5TLmlzRG93biB8fCB0aGlzLmtleXMuRE9XTi5pc0Rvd24pIHZ5ICs9IDE7XG4gICAgfVxuXG4gICAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgY29uc3QgcGFkID0gcGFkcyAmJiBwYWRzWzBdO1xuICAgIGlmIChwYWQpIHtcbiAgICAgIGlmIChNYXRoLmFicyhwYWQuYXhlc1swXSkgPiAwLjIpIHZ4ICs9IHBhZC5heGVzWzBdO1xuICAgICAgaWYgKE1hdGguYWJzKHBhZC5heGVzWzFdKSA+IDAuMikgdnkgKz0gcGFkLmF4ZXNbMV07XG4gICAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQpIHRoaXMudHJpZ2dlckNvbnRleHRBY3Rpb24oKTtcbiAgICB9XG5cbiAgICBjb25zdCBzcGVlZCA9IDI4NTtcbiAgICBsZXQgbW92aW5nID0gZmFsc2U7XG5cbiAgICBpZiAoTWF0aC5hYnModngpID4gMC4wNSB8fCBNYXRoLmFicyh2eSkgPiAwLjA1KSB7XG4gICAgICB0aGlzLndhbGtUYXJnZXQgPSBudWxsO1xuICAgICAgdGhpcy50YXJnZXRNYXJrZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICBjb25zdCBsZW4gPSBNYXRoLmh5cG90KHZ4LCB2eSkgfHwgMTtcbiAgICAgIHRoaXMucGxheWVyLnggPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnBsYXllci54ICsgKHZ4IC8gbGVuKSAqIHNwZWVkICogZHRTZWNvbmRzLCA2NSwgV09STERfVyAtIDY1KTtcbiAgICAgIHRoaXMucGxheWVyLnkgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnBsYXllci55ICsgKHZ5IC8gbGVuKSAqIHNwZWVkICogZHRTZWNvbmRzLCA4NSwgV09STERfSCAtIDYwKTtcbiAgICAgIGlmICh2eCA8IC0wLjA1KSB0aGlzLnBsYXllci5zZXRGbGlwWCh0cnVlKTtcbiAgICAgIGVsc2UgaWYgKHZ4ID4gMC4wNSkgdGhpcy5wbGF5ZXIuc2V0RmxpcFgoZmFsc2UpO1xuICAgICAgbW92aW5nID0gdHJ1ZTtcbiAgICB9IGVsc2UgaWYgKHRoaXMud2Fsa1RhcmdldCkge1xuICAgICAgY29uc3QgZHggPSB0aGlzLndhbGtUYXJnZXQueCAtIHRoaXMucGxheWVyLng7XG4gICAgICBjb25zdCBkeSA9IHRoaXMud2Fsa1RhcmdldC55IC0gdGhpcy5wbGF5ZXIueTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgICBpZiAoZGlzdCA8PSAxMCkge1xuICAgICAgICBjb25zdCBhY3Rpb24gPSB0aGlzLndhbGtUYXJnZXQuYWN0aW9uO1xuICAgICAgICB0aGlzLndhbGtUYXJnZXQgPSBudWxsO1xuICAgICAgICB0aGlzLnRhcmdldE1hcmtlci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgICAgaWYgKGFjdGlvbikgYWN0aW9uKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBzdGVwID0gTWF0aC5taW4oZGlzdCwgc3BlZWQgKiBkdFNlY29uZHMpO1xuICAgICAgICB0aGlzLnBsYXllci54ICs9IChkeCAvIGRpc3QpICogc3RlcDtcbiAgICAgICAgdGhpcy5wbGF5ZXIueSArPSAoZHkgLyBkaXN0KSAqIHN0ZXA7XG4gICAgICAgIGlmIChkeCA8IC0xKSB0aGlzLnBsYXllci5zZXRGbGlwWCh0cnVlKTtcbiAgICAgICAgZWxzZSBpZiAoZHggPiAxKSB0aGlzLnBsYXllci5zZXRGbGlwWChmYWxzZSk7XG4gICAgICAgIG1vdmluZyA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQW5pbWF0ZSBleHBsb3JlciB3YWxrIG9yIGNyaXNwIGdhaXRcbiAgICBpZiAobW92aW5nKSB7XG4gICAgICBpZiAodGhpcy53YWxrQW5pbVJlYWR5KSB7XG4gICAgICAgIGlmICh0aGlzLnBsYXllci5hbmltcy5jdXJyZW50QW5pbT8ua2V5ICE9PSAnZXhwbG9yZXJfd2FsaycpIHtcbiAgICAgICAgICB0aGlzLnBsYXllci5wbGF5KCdleHBsb3Jlcl93YWxrJyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMud2Fsa0JvYlRpbWUgKz0gZHRTZWNvbmRzICogMTI7XG4gICAgICAgIHRoaXMucGxheWVyLnNldFJvdGF0aW9uKE1hdGguc2luKHRoaXMud2Fsa0JvYlRpbWUpICogMC4wNik7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmICh0aGlzLndhbGtBbmltUmVhZHkgJiYgdGhpcy5wbGF5ZXIuYW5pbXMuaXNQbGF5aW5nKSB7XG4gICAgICAgIHRoaXMucGxheWVyLnN0b3AoKTtcbiAgICAgICAgdGhpcy5wbGF5ZXIuc2V0VGV4dHVyZSgnZXhwbG9yZXInKTtcbiAgICAgIH1cbiAgICAgIHRoaXMucGxheWVyLnNldFJvdGF0aW9uKDApO1xuICAgIH1cblxuICAgIHRoaXMucGxheWVyU2hhZG93LnNldFBvc2l0aW9uKHRoaXMucGxheWVyLngsIHRoaXMucGxheWVyLnkgKyA0KTtcbiAgICBnYW1lU3RvcmUuc2V0UGxheWVyUG9zKHRoaXMucGxheWVyLngsIHRoaXMucGxheWVyLnkpO1xuXG4gICAgLy8gUHJveGltaXR5IGRldGVjdGlvbiBmb3IgZXhoaWJpdHMgJiBzd2l0Y2hlc1xuICAgIHRoaXMubmVhcmVzdEV4aGliaXQgPSBudWxsO1xuICAgIHRoaXMubmVhcmVzdFN3aXRjaCA9IG51bGw7XG5cbiAgICBpZiAoc3Qub3V0YWdlLmFjdGl2ZSkge1xuICAgICAgbGV0IGJlc3REaXN0ID0gOTI7XG4gICAgICBTV0lUQ0hfUE9TSVRJT05TLmZvckVhY2goKFtzeCwgc3ldLCBpZHgpID0+IHtcbiAgICAgICAgaWYgKHN0Lm91dGFnZS5zd2l0Y2hlc0ZpeGVkW2lkeF0pIHJldHVybjtcbiAgICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QodGhpcy5wbGF5ZXIueCAtIHN4LCB0aGlzLnBsYXllci55IC0gc3kpO1xuICAgICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICAgIHRoaXMubmVhcmVzdFN3aXRjaCA9IGlkeDtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubmVhcmVzdFN3aXRjaCA9PT0gbnVsbCkge1xuICAgICAgbGV0IGJlc3REaXN0ID0gMTQ4O1xuICAgICAgZm9yIChjb25zdCBleCBvZiBFWEhJQklUUykge1xuICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdCh0aGlzLnBsYXllci54IC0gZXgueCwgdGhpcy5wbGF5ZXIueSAtIGV4LnkpO1xuICAgICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICAgIHRoaXMubmVhcmVzdEV4aGliaXQgPSBleC5pZDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLm5lYXJlc3RTd2l0Y2ggIT09IG51bGwpIHtcbiAgICAgIHRoaXMucHJvbXB0VGV4dFxuICAgICAgICAuc2V0VGV4dChgW0UgLyBTcGFjZV0gRmxpcCBCcmVha2VyICMke3RoaXMubmVhcmVzdFN3aXRjaCArIDF9YClcbiAgICAgICAgLnNldFBvc2l0aW9uKHRoaXMucGxheWVyLngsIHRoaXMucGxheWVyLnkgLSAxMDIpXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5uZWFyZXN0RXhoaWJpdCAhPT0gbnVsbCkge1xuICAgICAgY29uc3QgZXggPSBFWEhJQklUUy5maW5kKChlKSA9PiBlLmlkID09PSB0aGlzLm5lYXJlc3RFeGhpYml0KSE7XG4gICAgICB0aGlzLnByb21wdFRleHRcbiAgICAgICAgLnNldFRleHQoYFtFIC8gU3BhY2VdIEluc3BlY3QgJHtleC5sYWJlbH1gKVxuICAgICAgICAuc2V0UG9zaXRpb24odGhpcy5wbGF5ZXIueCwgdGhpcy5wbGF5ZXIueSAtIDEwMilcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucHJvbXB0VGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5rZXlzICYmIChQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlzLkUpIHx8IFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleXMuU1BBQ0UpKSkge1xuICAgICAgdGhpcy50cmlnZ2VyQ29udGV4dEFjdGlvbigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNvbnRleHRBY3Rpb24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubmVhcmVzdFN3aXRjaCAhPT0gbnVsbCkge1xuICAgICAgZ2FtZVN0b3JlLmZpeFBvd2VyU3dpdGNoKHRoaXMubmVhcmVzdFN3aXRjaCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLm5lYXJlc3RFeGhpYml0ICE9PSBudWxsKSB7XG4gICAgICBnYW1lU3RvcmUub3Blbk1vZGFsKHRoaXMubmVhcmVzdEV4aGliaXQpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpKTtcbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQWN0aXZlV2l6YXJkLCBDcml0ZXJpb25LZXkgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2xvc3NhcnlUZXJtIHtcbiAga2V5OiBzdHJpbmc7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIHNob3J0RGVmOiBzdHJpbmc7XG4gIHBsYWluRXhwbGFuYXRpb246IHN0cmluZztcbiAgcmVhbFdvcmxkRXhhbXBsZTogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgR0xPU1NBUlk6IFJlY29yZDxzdHJpbmcsIEdsb3NzYXJ5VGVybT4gPSB7XG4gIG1hdGVyaWFsOiB7XG4gICAga2V5OiAnbWF0ZXJpYWwnLFxuICAgIGxhYmVsOiAnTWF0ZXJpYWwgQ29udGludWl0eSAoUGh5c2ljYWwgU3R1ZmYpJyxcbiAgICBzaG9ydERlZjogJ0JlaW5nIG1hZGUgb2YgdGhlIGV4YWN0IHNhbWUgcGh5c2ljYWwgcGFydHMgb3IgYXRvbXMuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ01hdGVyaWFsIENvbnRpbnVpdHkgc2F5cyBzb21ldGhpbmcgc3RheXMgdGhlIHNhbWUgb2JqZWN0IG9ubHkgaWYgaXQgaXMgc3RpbGwgbWFkZSBvZiB0aGUgc2FtZSBwaHlzaWNhbCBwaWVjZXMgKGxpa2UgdGhlIG9yaWdpbmFsIG9hayBwbGFua3Mgb3IgdGhlIG9yaWdpbmFsIGF0b21zIGluIHlvdXIgYm9keSkuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0lmIHlvdSByZXBhaXIgYSB3b29kZW4gc2thdGVib2FyZCBieSByZXBsYWNpbmcgYSBjcmFja2VkIHdoZWVsLCBtb3N0IG9mIHRoZSBvcmlnaW5hbCBzdHVmZiBpcyBzdGlsbCB0aGVyZS4gSWYgeW91IHJlcGxhY2UgRVZFUlkgc2luZ2xlIHBhcnQsIHplcm8gb3JpZ2luYWwgcGh5c2ljYWwgc3R1ZmYgcmVtYWlucyEnLFxuICB9LFxuICBwYXR0ZXJuOiB7XG4gICAga2V5OiAncGF0dGVybicsXG4gICAgbGFiZWw6ICdGdW5jdGlvbmFsIFBhdHRlcm4gKEZvcm0gJiBEZXNpZ24pJyxcbiAgICBzaG9ydERlZjogJ0tlZXBpbmcgdGhlIHNhbWUgc2hhcGUsIGJsdWVwcmludCwgYW5kIGpvYiBvdmVyIHRpbWUuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0Z1bmN0aW9uYWwgUGF0dGVybiBzYXlzIGlkZW50aXR5IGNvbWVzIGZyb20gaG93IHBhcnRzIGFyZSBhcnJhbmdlZCBhbmQgd29yayB0b2dldGhlciBzbW9vdGhseVx1MjAxNGV2ZW4gd2hlbiBpbmRpdmlkdWFsIHBhcnRzIGFyZSBncmFkdWFsbHkgc3dhcHBlZCBvdXQuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0Egcml2ZXIgaXMgYWx3YXlzIGZpbGxlZCB3aXRoIGJyYW5kLW5ldyB3YXRlciBtb2xlY3VsZXMgZXZlcnkgc2Vjb25kLCB5ZXQgd2Ugc3RpbGwgY2FsbCBpdCB0aGUgc2FtZSByaXZlciBiZWNhdXNlIGl0cyBwYXRoIGFuZCBmbG93aW5nIHBhdHRlcm4gY29udGludWUhJyxcbiAgfSxcbiAgbWVtb3J5OiB7XG4gICAga2V5OiAnbWVtb3J5JyxcbiAgICBsYWJlbDogJ1BzeWNob2xvZ2ljYWwgQ29udGludWl0eSAoQ29udGludW91cyBNZW1vcnkpJyxcbiAgICBzaG9ydERlZjogJ0Nvbm5lY3RlZCBtZW1vcmllcywgcGVyc29uYWxpdHksIGFuZCBwZXJzb25hbCBoaXN0b3J5IG92ZXIgdGltZS4nLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnUHN5Y2hvbG9naWNhbCBDb250aW51aXR5IHNheXMgeW91IGFyZSB0aGUgc2FtZSBwZXJzb24gYXMgeW91ciB5b3VuZ2VyIHNlbGYgYmVjYXVzZSB5b3VyIG1lbW9yaWVzLCB0aG91Z2h0cywgYW5kIHBlcnNvbmFsaXR5IGZvcm0gYW4gdW5icm9rZW4gY2hhaW4gZnJvbSBkYXkgdG8gZGF5LicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdZb3UgcmVtZW1iZXIgeW91ciA2dGggYmlydGhkYXkgZXZlbiB0aG91Z2ggYWxtb3N0IGFsbCB0aGUgY2VsbHMgaW4geW91ciBza2luIGhhdmUgYmVlbiByZXBsYWNlZCBzaW5jZSB0aGVuXHUyMDE0eW91ciBtZW1vcnkgdGhyZWFkIGNvbm5lY3RzIHBhc3QteW91IGFuZCB0b2RheS15b3UuJyxcbiAgfSxcbiAgbnVtZXJpY2FsOiB7XG4gICAga2V5OiAnbnVtZXJpY2FsJyxcbiAgICBsYWJlbDogJ051bWVyaWNhbCB2cy4gUXVhbGl0YXRpdmUgSWRlbnRpdHknLFxuICAgIHNob3J0RGVmOiAnQmVpbmcgdGhlIE9ORSBleGFjdCBzYW1lIHRoaW5nIHZzLiBiZWluZyB0d28gaWRlbnRpY2FsIHR3aW5zLicsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdRdWFsaXRhdGl2ZSBJZGVudGl0eSBtZWFucyB0d28gdGhpbmdzIGxvb2sgYW5kIGFjdCBleGFjdGx5IGFsaWtlIChsaWtlIHR3byBicmFuZC1uZXcgYmFzZWJhbGxzIGZyb20gdGhlIHNhbWUgZmFjdG9yeSkuIE51bWVyaWNhbCBJZGVudGl0eSBtZWFucyB0aGV5IGFyZSBsaXRlcmFsbHkgT05FIHNpbmdsZSBvYmplY3QuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0lmIGEgY29weSBtYWNoaW5lIHByaW50cyBhbiBleGFjdCBkdXBsaWNhdGUgb2YgeW91ciBub3RlYm9vaywgdGhlIHR3byBub3RlYm9va3MgYXJlIHF1YWxpdGF0aXZlbHkgaWRlbnRpY2FsXHUyMDE0YnV0IG51bWVyaWNhbGx5IHRoZXkgYXJlIFRXTyBzZXBhcmF0ZSBub3RlYm9va3MhJyxcbiAgfSxcbiAgc2hpcF9vZl90aGVzZXVzOiB7XG4gICAga2V5OiAnc2hpcF9vZl90aGVzZXVzJyxcbiAgICBsYWJlbDogJ1NoaXAgb2YgVGhlc2V1cyBQYXJhZG94JyxcbiAgICBzaG9ydERlZjogJ0lmIGV2ZXJ5IHBsYW5rIG9mIGEgc2hpcCBpcyByZXBsYWNlZCwgaXMgaXQgc3RpbGwgdGhlIHNhbWUgc2hpcD8nLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnQW4gYW5jaWVudCBHcmVlayB0aG91Z2h0IGV4cGVyaW1lbnQgcmVjb3JkZWQgYnkgUGx1dGFyY2g6IHNhaWxvcnMgcmVwbGFjZSBldmVyeSByb3R0aW5nIHBsYW5rIG9mIGEgaGlzdG9yaWMgc2hpcCBvbmUgYnkgb25lIG92ZXIgbWFueSB5ZWFycy4gTGF0ZXIsIHNvbWVvbmUgYnVpbGRzIGEgc2Vjb25kIHNoaXAgZnJvbSBhbGwgdGhlIGRpc2NhcmRlZCBvbGQgcGxhbmtzLiBXaGljaCBvbmUgaXMgdGhlIHJlYWwgc2hpcD8nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnSGlzdG9yaWMgd29vZGVuIHNoaXBzIGluIHJlYWwgbXVzZXVtcyAobGlrZSB0aGUgVVNTIENvbnN0aXR1dGlvbikgaGF2ZSBoYWQgb3ZlciA4NSUgb2YgdGhlaXIgdGltYmVyIHJlcGxhY2VkIGR1cmluZyByZXBhaXJzXHUyMDE0eWV0IGhpc3RvcmlhbnMgc3RpbGwgdHJlYXQgaXQgYXMgdGhlIHNhbWUgc2hpcCEnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IENSSVRFUklPTl9NRVRBOiBSZWNvcmQ8Q3JpdGVyaW9uS2V5LCB7IGxhYmVsOiBzdHJpbmc7IGhpbnQ6IHN0cmluZzsgZ2xvc3NhcnlLZXk6IHN0cmluZyB9PiA9IHtcbiAgbWF0ZXJpYWw6IHtcbiAgICBsYWJlbDogJ1BoeXNpY2FsIFN0dWZmJyxcbiAgICBoaW50OiAnU2FtZSBvcmlnaW5hbCBtYXR0ZXIgLyBhdG9tcz8nLFxuICAgIGdsb3NzYXJ5S2V5OiAnbWF0ZXJpYWwnLFxuICB9LFxuICBwYXR0ZXJuOiB7XG4gICAgbGFiZWw6ICdGdW5jdGlvbmFsIFBhdHRlcm4nLFxuICAgIGhpbnQ6ICdTYW1lIHdvcmtpbmcgc3RydWN0dXJlIC8gZm9ybT8nLFxuICAgIGdsb3NzYXJ5S2V5OiAncGF0dGVybicsXG4gIH0sXG4gIG1lbW9yeToge1xuICAgIGxhYmVsOiAnQ29udGludW91cyBNZW1vcnknLFxuICAgIGhpbnQ6ICdVbmJyb2tlbiBoaXN0b3J5IC8gbWVtb3JpZXM/JyxcbiAgICBnbG9zc2FyeUtleTogJ21lbW9yeScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9XSVpBUkRTOiBSZWNvcmQ8c3RyaW5nLCBBY3RpdmVXaXphcmQ+ID0ge1xuICB3ZWxjb21lX211c2V1bToge1xuICAgIGlkOiAnd2VsY29tZV9tdXNldW0nLFxuICAgIGV5ZWJyb3c6ICdPbmJvYXJkaW5nIFN0ZXAgMSBvZiAzIFx1MjAyMiBXZWxjb21lIEV4cGxvcmVyIScsXG4gICAgdGl0bGU6ICdXZWxjb21lIHRvIFBhcmFkb3ggU2hpcHlhcmQnLFxuICAgIGJvZHk6ICdZb3UgYXJlIGEgTWV0YXBoeXNpY3MgRXhwbG9yZXIhIFlvdXIgbWlzc2lvbiBpcyB0byB0ZXN0IHRocmVlIGZhbW91cyBpZGVudGl0eSBwdXp6bGVzLCByZWNvcmQgb2JzZXJ2YXRpb25zIGluIHlvdXIgSWRlbnRpdHkgTG9nYm9vaywgYW5kIGRlZmVuZCB5b3VyIGNvbmNsdXNpb25zIGluIHRoZSBQaGlsb3NvcGhlciBDb3VydHJvb20uJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0NvbnRyb2xzOiBXYWxrIHdpdGggV0FTRCAvIEFycm93IGtleXMsIG9yIHNpbXBseSBDbGljayAvIFRhcCBhbnl3aGVyZSBvbiB0aGUgYmx1ZXByaW50IGZsb29yIG9yIGRpcmVjdGx5IG9uIGFuIGV4aGliaXQgdGFibGUgdG8gaW5zcGVjdCBpdCEnLFxuICB9LFxuICBkcnlkb2NrX2ludHJvOiB7XG4gICAgaWQ6ICdkcnlkb2NrX2ludHJvJyxcbiAgICBleWVicm93OiAnRXhoaWJpdCAxIFx1MjAyMiBTaGlwIG9mIFRoZXNldXMnLFxuICAgIHRpdGxlOiAnR3JhZHVhbCBSZXBsYWNlbWVudCAmIFRoZSBUd28gU2hpcHMnLFxuICAgIGJvZHk6ICdPdmVyIDEwIHllYXJzLCByZXBsYWNlIGVhY2ggb3JpZ2luYWwgT2FrIHBsYW5rIHdpdGggYSBmcmVzaCBQaW5lIHBsYW5rLiBXYXRjaCB0aGUgb2xkIE9hayBwbGFua3Mgc3RhY2sgdXAgaW4gdGhlIERpc2NhcmQgUGlsZVx1MjAxNHRoZW4gYXNzZW1ibGUgYSBTRUNPTkQgc2hpcCBmcm9tIHRoZW0hJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0JpZyBRdWVzdGlvbjogV2hlbiBTaGlwIEEgaGFzIDEwMCUgbmV3IFBpbmUgcGxhbmtzIGFuZCBTaGlwIEIgaGFzIDEwMCUgb3JpZ2luYWwgT2FrIHBsYW5rcywgd2hpY2ggc2hpcCBpcyB0aGUgcmVhbCBTaGlwIG9mIFRoZXNldXM/JyxcbiAgfSxcbiAgZGlzY2FyZF9hc3NlbWJseToge1xuICAgIGlkOiAnZGlzY2FyZF9hc3NlbWJseScsXG4gICAgZXllYnJvdzogJ05ldyBQYXJhZG94IFVubG9ja2VkIScsXG4gICAgdGl0bGU6ICdUaGUgU2Vjb25kIFNoaXAgKE51bWVyaWNhbCB2cy4gUXVhbGl0YXRpdmUpJyxcbiAgICBib2R5OiAnV2hvYSEgTm93IHRoZXJlIGFyZSBUV08gc2hpcHMgaW4gdGhlIGhhcmJvci4gU2hpcCBBIGtlcHQgaXRzIHVuYnJva2VuIHNhaWxpbmcgaGlzdG9yeSBhbmQgZm9ybSAoRnVuY3Rpb25hbCBQYXR0ZXJuKSwgd2hpbGUgU2hpcCBCIGhhcyBhbGwgdGhlIG9yaWdpbmFsIHdvb2QgKE1hdGVyaWFsIENvbnRpbnVpdHkpLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IE11c2V1bXMsIHZpbnRhZ2UgZ3VpdGFycywgYW5kIGZhbWlseSBob3VzZXMgZmFjZSB0aGlzIGV4YWN0IHF1ZXN0aW9uIHdoZW5ldmVyIHdvcm4gcGFydHMgYXJlIHJlc3RvcmVkIScsXG4gIH0sXG4gIGJpb2xhYl9pbnRybzoge1xuICAgIGlkOiAnYmlvbGFiX2ludHJvJyxcbiAgICBleWVicm93OiAnRXhoaWJpdCAyIFx1MjAyMiBDZWxsIFJlZ2VuZXJhdGlvbiBMYWInLFxuICAgIHRpdGxlOiAnQXJlIFlvdSBTdGlsbCBNYWRlIG9mIHRoZSBTYW1lIFN0dWZmPycsXG4gICAgYm9keTogJ0h1bWFuIGJvZGllcyBhcmUgbGlrZSBsaXZpbmcgc2hpcHMhIFNsaWRlIHRoZSB0aW1lbGluZSBmcm9tIFllYXIgMCB0byBZZWFyIDEwIHRvIHNlZSBob3cgZmFzdCBza2luLCBibG9vZCwgc3RvbWFjaCwgYW5kIGJvbmUgY2VsbHMgcmVwbGFjZSB0aGVtc2VsdmVzIHdoaWxlIHlvdXIgRnVuY3Rpb25hbCBQYXR0ZXJuIGFuZCBDb250aW51b3VzIE1lbW9yeSBzdGF5IGNvbm5lY3RlZC4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnRnVuIFNjaWVuY2UgRmFjdDogWW91ciBzdG9tYWNoIGxpbmluZyByZW5ld3MgaW4gZGF5cyBhbmQgeW91ciBvdXRlciBza2luIHJlbmV3cyBpbiB3ZWVrc1x1MjAxNHlldCBub2JvZHkgdGhpbmtzIHlvdSBiZWNvbWUgYSBzdHJhbmdlciBldmVyeSBtb250aCEnLFxuICB9LFxuICB0ZWxlcG9ydGVyX2ludHJvOiB7XG4gICAgaWQ6ICd0ZWxlcG9ydGVyX2ludHJvJyxcbiAgICBleWVicm93OiAnRXhoaWJpdCAzIFx1MjAyMiBUZWxlcG9ydGVyICYgTWluZCBVcGxvYWQnLFxuICAgIHRpdGxlOiAnQ29weWluZyB2cy4gTW92aW5nIGEgTWluZCcsXG4gICAgYm9keTogJ1Rlc3QgdHdvIGZ1dHVyaXN0aWMgbWFjaGluZXM6IGZpcnN0IGEgRGVzdHJ1Y3RpdmUgVGVsZXBvcnRlciAoc2NhbnMgYW5kIHJlYnVpbGRzIHlvdSBlbHNld2hlcmUpLCB0aGVuIGEgQ29weSBCcmFuY2ggKGxlYXZlcyB0aGUgb3JpZ2luYWwgYmVoaW5kIEFORCBtYWtlcyBhIGRpZ2l0YWwgY29weSkuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ1JlYWwtV29ybGQgTGluazogVGhpbmsgYWJvdXQgY29weWluZyBhIHZpZGVvIGdhbWUgc2F2ZSBmaWxlIHRvIHRoZSBjbG91ZC4gQm90aCBmaWxlcyBzaGFyZSB0aGUgc2FtZSBtZW1vcmllcyB1cCB0byB0aGUgbW9tZW50IG9mIGNvcHlpbmdcdTIwMTR0aGVuIHRoZXkgYnJhbmNoIGludG8gdHdvIHNlcGFyYXRlIGxpdmVzIScsXG4gIH0sXG4gIG91dGFnZV9pbnRybzoge1xuICAgIGlkOiAnb3V0YWdlX2ludHJvJyxcbiAgICBleWVicm93OiAnRW1lcmdlbmN5IERyaWxsIFx1MjAyMiBQb3dlciBPdXRhZ2UhJyxcbiAgICB0aXRsZTogJ1NlY3VyZSB0aGUgTXVzZXVtIEJyZWFrZXJzIScsXG4gICAgYm9keTogJ0Egc3VkZGVuIG11c2V1bSBwb3dlciBzdXJnZSB0cmlwcGVkIHRoZSBicmFzcyBCYWNrdXAgUG93ZXIgU3dpdGNoZXMhIFdhbGsgb3IgdGFwIHRoZSBmbGFzaGluZyByZWQtYW1iZXIgYnJlYWtlciBib3hlcyBhcm91bmQgdGhlIGhhbGwgKG9yIGhpdCBRdWljay1Mb2NrIExvZ2Jvb2spIGJlZm9yZSB0aGUgdGltZXIgcnVucyBvdXQuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ1JlYWwtV29ybGQgTGFiIFNraWxsOiBTY2llbnRpc3RzIGFuZCBlbmdpbmVlcnMgYWx3YXlzIGJhY2sgdXAgdGhlaXIgbG9nYm9va3MgYW5kIGNoZWNrIHN1cmdlIHByb3RlY3Rpb24gc28gdmFsdWFibGUgZXhwZXJpbWVudCBkYXRhIGlzIG5ldmVyIGxvc3QhJyxcbiAgfSxcbiAgY291cnRyb29tX2ludHJvOiB7XG4gICAgaWQ6ICdjb3VydHJvb21faW50cm8nLFxuICAgIGV5ZWJyb3c6ICdFeGhpYml0IDQgXHUyMDIyIFBoaWxvc29waGVyIENvdXJ0cm9vbScsXG4gICAgdGl0bGU6ICdQcmVzZW50IFlvdXIgTG9nYm9vayBFdmlkZW5jZSEnLFxuICAgIGJvZHk6ICdUaHJlZSB3aGltc2ljYWwgcGhpbG9zb3BoZXJzIGRpc2FncmVlIGFib3V0IHdoYXQgbWFrZXMgc29tZXRoaW5nIFwidGhlIHNhbWVcIiBvdmVyIHRpbWUuIEluIGVhY2ggcm91bmQsIHBpY2sgYSBMb2dib29rIE5vdGUgeW91IHJlY29yZGVkIGFzIGV2aWRlbmNlLCB0aGVuIGNob29zZSB0aGUgcGhpbG9zb3BoaWNhbCBhcmd1bWVudCB0aGF0IGJlc3QgZGVmZW5kcyB5b3VyIGFuc3dlciEnLFxuICAgIGV4YW1wbGU6XG4gICAgICAnVGlwIGZvciBZb3VuZyBQaGlsb3NvcGhlcnM6IEluIHBoaWxvc29waHksIHRoZXJlIGlzIHJhcmVseSBvbmUgbGF6eSBhbnN3ZXJcdTIwMTRzdHJvbmcgYXJndW1lbnRzIGNvbm5lY3QgcmVhbCBvYnNlcnZhdGlvbnMgdG8gY2xlYXIgZGVmaW5pdGlvbnMhJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgT3JnYW5JbmZvIHtcbiAgaWQ6IHN0cmluZztcbiAgbmFtZTogc3RyaW5nO1xuICB0dXJub3ZlclRleHQ6IHN0cmluZztcbiAgLyoqIFllYXJzIHRvIHJlYWNoIH4xMDAlIHJlcGxhY2VtZW50ICovXG4gIHllYXJzVG9SZXBsYWNlOiBudW1iZXI7XG4gIG5vdGU6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IE9SR0FOUzogT3JnYW5JbmZvW10gPSBbXG4gIHsgaWQ6ICdzdG9tYWNoJywgbmFtZTogJ1N0b21hY2ggTGluaW5nJywgdHVybm92ZXJUZXh0OiAnfjUgZGF5cycsIHllYXJzVG9SZXBsYWNlOiAwLjIsIG5vdGU6ICdSZW5ld3Mgc3VwZXIgZmFzdCB0byBoYW5kbGUgZGlnZXN0aW9uLicgfSxcbiAgeyBpZDogJ3NraW4nLCBuYW1lOiAnT3V0ZXIgU2tpbicsIHR1cm5vdmVyVGV4dDogJ34zXHUyMDEzNCB3ZWVrcycsIHllYXJzVG9SZXBsYWNlOiAwLjUsIG5vdGU6ICdGcmVzaCBza2luIGNlbGxzIGNvbnN0YW50bHkgcmlzZSB0byB0aGUgc3VyZmFjZS4nIH0sXG4gIHsgaWQ6ICdibG9vZCcsIG5hbWU6ICdSZWQgQmxvb2QgQ2VsbHMnLCB0dXJub3ZlclRleHQ6ICd+NCBtb250aHMnLCB5ZWFyc1RvUmVwbGFjZTogMS4wLCBub3RlOiAnQm9uZSBtYXJyb3cgYnVpbGRzIG1pbGxpb25zIG9mIG5ldyBjZWxscyBkYWlseS4nIH0sXG4gIHsgaWQ6ICdsaXZlcicsIG5hbWU6ICdMaXZlciBUaXNzdWUnLCB0dXJub3ZlclRleHQ6ICd+MVx1MjAxMzIgeWVhcnMnLCB5ZWFyc1RvUmVwbGFjZTogMi41LCBub3RlOiAnUmVwYWlycyBhbmQgcmVnZW5lcmF0ZXMgc3RlYWRpbHkuJyB9LFxuICB7IGlkOiAnYm9uZScsIG5hbWU6ICdTa2VsZXRvbiAvIEJvbmVzJywgdHVybm92ZXJUZXh0OiAnfjdcdTIwMTMxMCB5ZWFycycsIHllYXJzVG9SZXBsYWNlOiA5LjAsIG5vdGU6ICdTbG93bHkgcmVtb2RlbGVkIG92ZXIgYSBmdWxsIGRlY2FkZSEnIH0sXG4gIHsgaWQ6ICdicmFpbicsIG5hbWU6ICdOZXVyYWwgTWVtb3J5IFdlYicsIHR1cm5vdmVyVGV4dDogJ1BhdHRlcm4gcGVyc2lzdHMnLCB5ZWFyc1RvUmVwbGFjZTogMTAwLCBub3RlOiAnTW9zdCBicmFpbiBuZXVyb25zIGxhc3QgYSBsaWZldGltZSwga2VlcGluZyB5b3VyIG1lbW9yeSB0aHJlYWQgaW50YWN0IScgfSxcbl07XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ291cnRSb3VuZCB7XG4gIGlkOiBzdHJpbmc7XG4gIHBoaWxvc29waGVyTmFtZTogc3RyaW5nO1xuICBwaGlsb3NvcGhlclJvbGU6IHN0cmluZztcbiAgcG9ydHJhaXRQYXRoOiBzdHJpbmc7XG4gIGNsYWltOiBzdHJpbmc7XG4gIGJlc3RFeGhpYml0SWQ6ICdkcnlkb2NrJyB8ICdiaW9sYWInIHwgJ3RlbGVwb3J0ZXInO1xuICBzdGFuY2VzOiB7XG4gICAgaWQ6IHN0cmluZztcbiAgICBsYWJlbDogc3RyaW5nO1xuICAgIGRldGFpbDogc3RyaW5nO1xuICAgIGZlZWRiYWNrU3Ryb25nOiBzdHJpbmc7XG4gICAgZmVlZGJhY2tQYXJ0aWFsOiBzdHJpbmc7XG4gIH1bXTtcbn1cblxuZXhwb3J0IGNvbnN0IENPVVJUX1JPVU5EUzogQ291cnRSb3VuZFtdID0gW1xuICB7XG4gICAgaWQ6ICdyb3VuZF9zaGlwJyxcbiAgICBwaGlsb3NvcGhlck5hbWU6ICdDYXB0YWluIE1hdHRlcicsXG4gICAgcGhpbG9zb3BoZXJSb2xlOiAnQ2hhbXBpb24gb2YgUGh5c2ljYWwgU3R1ZmYnLFxuICAgIHBvcnRyYWl0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3BoaWxfbWF0dGVyLnBuZycsXG4gICAgY2xhaW06XG4gICAgICAnXHUyMDFDQWhveSEgT25seSBTaGlwIEJcdTIwMTRidWlsdCBmcm9tIHRoZSBvcmlnaW5hbCBPYWsgcGxhbmtzXHUyMDE0aXMgdGhlIHJlYWwgU2hpcCBvZiBUaGVzZXVzISBTYW1lIHdvb2QgZXF1YWxzIHNhbWUgc2hpcC4gQ2FzZSBjbG9zZWQhXHUyMDFEJyxcbiAgICBiZXN0RXhoaWJpdElkOiAnZHJ5ZG9jaycsXG4gICAgc3RhbmNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3BhdHRlcm5fY291bnRlcicsXG4gICAgICAgIGxhYmVsOiAnRGVmZW5kIEZ1bmN0aW9uYWwgUGF0dGVybiAoU2hpcCBBKScsXG4gICAgICAgIGRldGFpbDogJ1NoaXAgQSBzYWlsZWQgY29udGludW91c2x5IGZvciAxMCB5ZWFycyB3aXRoIGdyYWR1YWwgcmVwYWlyczsgU2hpcCBCIHdhcyBqdXN0IGEgcGlsZSBvZiBsdW1iZXIhJyxcbiAgICAgICAgZmVlZGJhY2tTdHJvbmc6XG4gICAgICAgICAgJ0JyaWxsaWFudCBvYmplY3Rpb24hIFVzaW5nIHlvdXIgRHJ5IERvY2sgTG9nYm9vaywgeW91IHNob3dlZCB0aGF0IFNoaXAgQSBrZXB0IGNvbnRpbnVvdXMgZm9ybSBhbmQgZnVuY3Rpb24gZXZlcnkgc2luZ2xlIHllYXJcdTIwMTRqdXN0IGxpa2UgcmVhbCBoaXN0b3JpYyBzaGlwcyEnLFxuICAgICAgICBmZWVkYmFja1BhcnRpYWw6XG4gICAgICAgICAgJ0dvb2QgcmVhc29uaW5nISBQYWlyaW5nIHRoaXMgZGVmZW5zZSB3aXRoIHlvdXIgRHJ5IERvY2sgTG9nYm9vayBldmlkZW5jZSBtYWtlcyB5b3VyIGNhc2UgYWdhaW5zdCBDYXB0YWluIE1hdHRlciBldmVuIHN0cm9uZ2VyLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2FncmVlX21hdHRlcicsXG4gICAgICAgIGxhYmVsOiAnQWdyZWUgd2l0aCBNYXRlcmlhbCBDb250aW51aXR5IChTaGlwIEIpJyxcbiAgICAgICAgZGV0YWlsOiAnT3JpZ2luYWwgb2FrIHdvb2QgbWF0dGVycyBtb3N0OyBhIHNoaXAgaXMgZGVmaW5lZCBieSBpdHMgb3JpZ2luYWwgcGh5c2ljYWwgbWF0ZXJpYWxzLicsXG4gICAgICAgIGZlZWRiYWNrU3Ryb25nOlxuICAgICAgICAgICdBIGJvbGQgTWF0ZXJpYWxpc3Qgc3RhbmNlISBZb3VyIERyeSBEb2NrIG5vdGVzIHByb3ZlIFNoaXAgQiBoYXMgMTAwJSBvZiB0aGUgb3JpZ2luYWwgT2FrXHUyMDE0dGhvdWdoIFByb2Zlc3NvciBQYXR0ZXJuIHJlbWluZHMgeW91IHRoYXQgU2hpcCBCIHN0b3BwZWQgYmVpbmcgYSBzaGlwIHdoaWxlIGluIHBpZWNlcyEnLFxuICAgICAgICBmZWVkYmFja1BhcnRpYWw6XG4gICAgICAgICAgJ0NsZWFyIHBoaWxvc29waGljYWwgc3RhbmNlISBOZXh0IHRpbWUsIGNpdGUgeW91ciBEcnkgRG9jayBMb2dib29rIHRvIGJhY2sgdXAgdGhlIGV4YWN0IHBsYW5rIGNvdW50cy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoeWJyaWRfY29udGV4dCcsXG4gICAgICAgIGxhYmVsOiAnQ29udGV4dC1CYXNlZCBJZGVudGl0eSAoQm90aCBDb3VudCBEaWZmZXJlbnRseSknLFxuICAgICAgICBkZXRhaWw6ICdTaGlwIEEgaXMgdGhlIGFjdGl2ZSB2ZXNzZWwgKHBhdHRlcm4pLCB3aGlsZSBTaGlwIEIgaXMgdGhlIG1hdGVyaWFsIGFydGlmYWN0IChvcmlnaW5hbCB3b29kKS4nLFxuICAgICAgICBmZWVkYmFja1N0cm9uZzpcbiAgICAgICAgICAnTWFzdGVyZnVsIHN5bnRoZXNpcyEgTWFueSBtb2Rlcm4gcGhpbG9zb3BoZXJzIGFncmVlOiBvdXIgd29yZCBcdTIwMUNzYW1lXHUyMDFEIG1peGVzIHRvZ2V0aGVyIHBoeXNpY2FsIHN0dWZmIGFuZCBmdW5jdGlvbmFsIHBhdHRlcm4sIHNvIGJvdGggc2hpcHMgdGVsbCBwYXJ0IG9mIHRoZSBzdG9yeSEnLFxuICAgICAgICBmZWVkYmFja1BhcnRpYWw6XG4gICAgICAgICAgJ1Rob3VnaHRmdWwgbnVhbmNlISBCYWNraW5nIHRoaXMgdXAgd2l0aCB5b3VyIERyeSBEb2NrIExvZ2Jvb2sgc2hvd3MgZXhhY3RseSBob3cgdGhlIHR3byBjcml0ZXJpYSBzcGxpdCBhcGFydC4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyb3VuZF9jZWxscycsXG4gICAgcGhpbG9zb3BoZXJOYW1lOiAnUHJvZmVzc29yIFBhdHRlcm4nLFxuICAgIHBoaWxvc29waGVyUm9sZTogJ0FyY2hpdGVjdCBvZiBGb3JtICYgRnVuY3Rpb24nLFxuICAgIHBvcnRyYWl0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3BoaWxfcGF0dGVybi5wbmcnLFxuICAgIGNsYWltOlxuICAgICAgJ1x1MjAxQ0FoYSEgTG9vayBhdCBiaW9sb2d5OiBodW1hbiBjZWxscyByZXBsYWNlIHRoZW1zZWx2ZXMgY29uc3RhbnRseSEgVGhhdCBwcm92ZXMgcGh5c2ljYWwgc3R1ZmYgTkVWRVIgbWF0dGVyc1x1MjAxNG9ubHkgRnVuY3Rpb25hbCBQYXR0ZXJuIGtlZXBzIHlvdSBcdTIwMTh5b3VcdTIwMTkhXHUyMDFEJyxcbiAgICBiZXN0RXhoaWJpdElkOiAnYmlvbGFiJyxcbiAgICBzdGFuY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncGF0dGVybl9hbmRfbWVtb3J5JyxcbiAgICAgICAgbGFiZWw6ICdDb21iaW5lIFBhdHRlcm4gKyBDb250aW51b3VzIE1lbW9yeScsXG4gICAgICAgIGRldGFpbDogJ0JvZHkgY2VsbHMgc3dhcCBvdXQsIHNvIEZ1bmN0aW9uYWwgUGF0dGVybiBBTkQgUHN5Y2hvbG9naWNhbCBDb250aW51aXR5IChtZW1vcmllcykgd29yayB0b2dldGhlci4nLFxuICAgICAgICBmZWVkYmFja1N0cm9uZzpcbiAgICAgICAgICAnT3V0c3RhbmRpbmcgc2NpZW5jZS1tZWV0cy1waGlsb3NvcGh5ISBZb3VyIENlbGwgTGFiIGxvZyBzaG93cyBza2luLCBibG9vZCwgYW5kIGJvbmUgcmVuZXcgb3ZlciA3XHUyMDEzMTAgeWVhcnMgd2hpbGUgeW91ciBsaXZpbmcgcGF0dGVybiBhbmQgbmV1cmFsIG1lbW9yeSB3ZWIgc3RheSB1bmJyb2tlbi4nLFxuICAgICAgICBmZWVkYmFja1BhcnRpYWw6XG4gICAgICAgICAgJ1NtYXJ0IGFyZ3VtZW50ISBDaXRlIHlvdXIgQ2VsbCBSZWdlbmVyYXRpb24gTGFiIG5vdGVzIHRvIHNob3cgdGhlIGV4YWN0IG9yZ2FuIHJlbmV3YWwgdGltZWxpbmVzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3B1cmVfcGF0dGVybicsXG4gICAgICAgIGxhYmVsOiAnQWdyZWU6IFB1cmUgRnVuY3Rpb25hbCBQYXR0ZXJuJyxcbiAgICAgICAgZGV0YWlsOiAnSnVzdCBsaWtlIGEgcml2ZXIgd2l0aCBuZXcgd2F0ZXIsIHlvdXIgb3JnYW5pemVkIHBhdHRlcm4gaXMgd2hhdCBtYWtlcyB5b3UgdGhlIHNhbWUgcGVyc29uLicsXG4gICAgICAgIGZlZWRiYWNrU3Ryb25nOlxuICAgICAgICAgICdTdHJvbmcgZGVmZW5zZSEgWW91ciBDZWxsIExhYiBldmlkZW5jZSBiYWNrcyB1cCBQcm9mZXNzb3IgUGF0dGVybiBjbGVhbmx5XHUyMDE0dGhvdWdoIEp1ZGdlIE1lbW9yeSBhc2tzOiB3aGF0IGlmIHNvbWVvbmUgbG9zdCBhbGwgdGhlaXIgbWVtb3JpZXM/JyxcbiAgICAgICAgZmVlZGJhY2tQYXJ0aWFsOlxuICAgICAgICAgICdHb29kIHBvaW50ISBBZGRpbmcgeW91ciBDZWxsIExhYiBsb2dib29rIGV2aWRlbmNlIHdvdWxkIHByb3ZlIGhvdyBxdWlja2x5IGJvZHkgY2VsbHMgdHVybiBvdmVyLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JvdW5kX3RlbGVwb3J0ZXInLFxuICAgIHBoaWxvc29waGVyTmFtZTogJ0p1ZGdlIE1lbW9yeScsXG4gICAgcGhpbG9zb3BoZXJSb2xlOiAnS2VlcGVyIG9mIFBzeWNob2xvZ2ljYWwgQ29udGludWl0eScsXG4gICAgcG9ydHJhaXRQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvcGhpbF9tZW1vcnkucG5nJyxcbiAgICBjbGFpbTpcbiAgICAgICdcdTIwMUNPcmRlciBpbiB0aGUgaGFyYm9yISBJZiBhIG1pbmQtdXBsb2FkIG1hY2hpbmUgY29waWVzIHlvdXIgbWVtb3JpZXMgaW50byBhIHNlY29uZCBwb2Qgd2hpbGUgeW91IHN0YXkgYWxpdmUsIEJPVEggdmVyc2lvbnMgcmVtZW1iZXIgYmVpbmcgeW91LiBEb2VzIHRoYXQgYnJlYWsgaWRlbnRpdHk/XHUyMDFEJyxcbiAgICBiZXN0RXhoaWJpdElkOiAndGVsZXBvcnRlcicsXG4gICAgc3RhbmNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2JyYW5jaGluZ19icmVha3NfbnVtZXJpY2FsJyxcbiAgICAgICAgbGFiZWw6ICdOdW1lcmljYWwgSWRlbnRpdHkgQnJlYWtzIG9uIEJyYW5jaGluZyEnLFxuICAgICAgICBkZXRhaWw6ICdCb3RoIGNvcGllcyBhcmUgUXVhbGl0YXRpdmVseSBhbGlrZSBhdCBmaXJzdCwgYnV0IE9ORSBwZXJzb24gY2Fubm90IGxpdGVyYWxseSBiZSBUV08gc2VwYXJhdGUgcGVvcGxlLicsXG4gICAgICAgIGZlZWRiYWNrU3Ryb25nOlxuICAgICAgICAgICdHYXZlbC13b3J0aHkgcGhpbG9zb3BoeSEgV2l0aCB5b3VyIFRlbGVwb3J0ZXIgTG9nYm9vaywgeW91IG5haWxlZCBwaGlsb3NvcGhlciBEZXJlayBQYXJmaXRcdTIwMTlzIGZhbW91cyBpbnNpZ2h0OiBicmFuY2hpbmcgc3BsaXRzIE51bWVyaWNhbCBJZGVudGl0eSBpbnRvIHR3byBuZXcgcGF0aHMsIGV2ZW4gd2hlbiBtZW1vcmllcyBtYXRjaCEnLFxuICAgICAgICBmZWVkYmFja1BhcnRpYWw6XG4gICAgICAgICAgJ1NoYXJwIGRpc3RpbmN0aW9uISBDaXRpbmcgeW91ciBUZWxlcG9ydGVyIENoYW1iZXIgbm90ZXMgbWFrZXMgdGhlIGJyYW5jaGluZyBwYXJhZG94IGNyeXN0YWwgY2xlYXIgdG8gdGhlIGNvdXJ0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21lbW9yeV9zdXJ2aXZlcycsXG4gICAgICAgIGxhYmVsOiAnUHN5Y2hvbG9naWNhbCBDb250aW51aXR5IFN0aWxsIE1hdHRlcnMgTW9zdCcsXG4gICAgICAgIGRldGFpbDogJ0V2ZW4gaWYgaWRlbnRpdHkgYnJhbmNoZXMsIGNhcnJ5aW5nIGZvcndhcmQgbWVtb3JpZXMgYW5kIHZhbHVlcyBpcyB3aGF0IHdlIGNhcmUgYWJvdXQgaW4gc3Vydml2YWwuJyxcbiAgICAgICAgZmVlZGJhY2tTdHJvbmc6XG4gICAgICAgICAgJ0RlZXBseSB0aG91Z2h0ZnVsISBKdWRnZSBNZW1vcnkgYXBwbGF1ZHMgeW91ciBUZWxlcG9ydGVyIGV2aWRlbmNlXHUyMDE0eW91IGRpc3Rpbmd1aXNoZWQgc3RyaWN0IG9uZS10by1vbmUgaWRlbnRpdHkgZnJvbSB3aGF0IGFjdHVhbGx5IG1hdHRlcnMgZm9yIHBlcnNvbmFsIHN1cnZpdmFsLicsXG4gICAgICAgIGZlZWRiYWNrUGFydGlhbDpcbiAgICAgICAgICAnQSBjb21wZWxsaW5nIHZpZXchIEJhY2tpbmcgaXQgd2l0aCB5b3VyIFRlbGVwb3J0ZXIgTG9nYm9vayBzaG93cyBob3cgZGVzdHJ1Y3RpdmUgdnMuIGNvcHkgbW9kZXMgZGlmZmVyLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY2xhc3MgU2hpcHlhcmRBdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zMixcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncGFyYWRveF9zaGlweWFyZF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHVubG9ja0FuZFN0YXJ0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9zaGlweWFyZC5tcDMnLFxuICAgICAgICBwbGFuazogJ2Fzc2V0cy9hdWRpby9wbGFua19jbGljay53YXYnLFxuICAgICAgICBsb2c6ICdhc3NldHMvYXVkaW8vbG9nX2pvdC53YXYnLFxuICAgICAgICBzd2l0Y2g6ICdhc3NldHMvYXVkaW8vc3dpdGNoX2ZsaXAud2F2JyxcbiAgICAgICAgb3V0YWdlOiAnYXNzZXRzL2F1ZGlvL291dGFnZV9odW0ud2F2JyxcbiAgICAgICAgZ2F2ZWw6ICdhc3NldHMvYXVkaW8vZ2F2ZWxfY2hpbWUud2F2JyxcbiAgICAgICAgcG9wOiAnYXNzZXRzL2F1ZGlvL3VpX3BvcC53YXYnLFxuICAgICAgICBjZWxlYnJhdGU6ICdhc3NldHMvYXVkaW8vY2VsZWJyYXRlLndhdicsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheShrZXk6ICdwbGFuaycgfCAnbG9nJyB8ICdzd2l0Y2gnIHwgJ291dGFnZScgfCAnZ2F2ZWwnIHwgJ3BvcCcgfCAnY2VsZWJyYXRlJyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7IGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSAhdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5hdWRpby5zZXRNdXRlZChuZXh0KTtcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3Qgc2hpcHlhcmRBdWRpbyA9IG5ldyBTaGlweWFyZEF1ZGlvKCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCBkZWxldGVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQ09OQ0VQVF9XSVpBUkRTLCBDT1VSVF9ST1VORFMgfSBmcm9tICcuLi9kYXRhL3BoaWxvc29waHknO1xuaW1wb3J0IHR5cGUge1xuICBBY3RpdmVXaXphcmQsXG4gIENyaXRlcmlvbktleSxcbiAgQ3JpdGVyaW9uVmVyZGljdCxcbiAgRXhoaWJpdElkLFxuICBMYWJHYW1lU3RhdGUsXG4gIExvZ2Jvb2tFbnRyeSxcbiAgVGVsZXBvcnRlck1vZGUsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IHNoaXB5YXJkQXVkaW8gfSBmcm9tICcuLi9hdWRpby9zZngnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdwYXJhZG94X3NoaXB5YXJkX3NhdmVfdjEnO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlSW5pdGlhbFN0YXRlKCk6IExhYkdhbWVTdGF0ZSB7XG4gIHJldHVybiB7XG4gICAgc2NyZWVuOiAndGl0bGUnLFxuICAgIHNjb3JlOiAwLFxuICAgIGFjdGl2ZU1vZGFsOiBudWxsLFxuICAgIGFjdGl2ZVdpemFyZDogbnVsbCxcbiAgICB0dXRvcmlhbDoge1xuICAgICAgYWN0aXZlOiB0cnVlLFxuICAgICAgc3RlcDogMCxcbiAgICAgIHNlZW5Db25jZXB0czogW10sXG4gICAgfSxcbiAgICBkcnlkb2NrOiB7XG4gICAgICBwbGFua3NSZXBsYWNlZDogQXJyYXkoMTApLmZpbGwoZmFsc2UpLFxuICAgICAgc2hpcEJQbGFua3M6IDAsXG4gICAgICB5ZWFyOiAwLFxuICAgICAgbWFwcGluZzogeyBtYXRlcmlhbDogbnVsbCwgcGF0dGVybjogbnVsbCwgbWVtb3J5OiBudWxsIH0sXG4gICAgICBsb2dnZWQ6IGZhbHNlLFxuICAgIH0sXG4gICAgYmlvbGFiOiB7XG4gICAgICB5ZWFyOiAwLFxuICAgICAgbWFwcGluZzogeyBtYXRlcmlhbDogbnVsbCwgcGF0dGVybjogbnVsbCwgbWVtb3J5OiBudWxsIH0sXG4gICAgICBsb2dnZWQ6IGZhbHNlLFxuICAgIH0sXG4gICAgdGVsZXBvcnRlcjoge1xuICAgICAgbW9kZTogJ2Rlc3RydWN0aXZlJyxcbiAgICAgIGhhc1J1bkRlc3RydWN0aXZlOiBmYWxzZSxcbiAgICAgIGhhc1J1bkNvcHk6IGZhbHNlLFxuICAgICAgbGFzdFJ1bk1vZGU6IG51bGwsXG4gICAgICBtYXBwaW5nOiB7IG1hdGVyaWFsOiBudWxsLCBwYXR0ZXJuOiBudWxsLCBtZW1vcnk6IG51bGwgfSxcbiAgICAgIGxvZ2dlZDogZmFsc2UsXG4gICAgfSxcbiAgICBjb3VydHJvb206IHtcbiAgICAgIHJvdW5kSW5kZXg6IDAsXG4gICAgICBzZWxlY3RlZEV2aWRlbmNlSWQ6IG51bGwsXG4gICAgICBzZWxlY3RlZFN0YW5jZTogbnVsbCxcbiAgICAgIHJvdW5kU3VibWl0dGVkOiBmYWxzZSxcbiAgICAgIHJvdW5kRmVlZGJhY2s6IG51bGwsXG4gICAgICBwb2ludHNFYXJuZWQ6IDAsXG4gICAgICBjb21wbGV0ZWQ6IGZhbHNlLFxuICAgICAgY2hvc2VuU3RhbmNlczogW10sXG4gICAgfSxcbiAgICBvdXRhZ2U6IHtcbiAgICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgICB0aW1lUmVtYWluaW5nOiAwLFxuICAgICAgbWF4VGltZTogMjQsXG4gICAgICBzd2l0Y2hlc0ZpeGVkOiBbdHJ1ZSwgdHJ1ZSwgdHJ1ZV0sXG4gICAgICBvdXRhZ2VzVHJpZ2dlcmVkOiAwLFxuICAgICAgb3V0YWdlc1Jlc29sdmVkOiAwLFxuICAgICAgbm90ZXNTZWN1cmVkOiBmYWxzZSxcbiAgICB9LFxuICAgIGxvZ2Jvb2s6IFtdLFxuICAgIHBsYXllclBvczogeyB4OiA2NDAsIHk6IDQwMCB9LFxuICAgIG11dGVkOiBzaGlweWFyZEF1ZGlvLmlzTXV0ZWQoKSxcbiAgICB0b2FzdDogbnVsbCxcbiAgfTtcbn1cblxuY2xhc3MgR2FtZVN0b3JlIGV4dGVuZHMgRXZlbnRFbWl0dGVyIHtcbiAgcHVibGljIHN0YXRlOiBMYWJHYW1lU3RhdGUgPSBjcmVhdGVJbml0aWFsU3RhdGUoKTtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRUaW1lb3V0PiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHVuc3ViQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG91dGFnZUNvb2xkb3duID0gMzg7XG5cbiAgcHVibGljIGFzeW5jIGh5ZHJhdGUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxMYWJHYW1lU3RhdGU+IHwgbnVsbD4oU0FWRV9LRVksIG51bGwpO1xuICAgIGlmIChzYXZlZCAmJiB0eXBlb2Ygc2F2ZWQgPT09ICdvYmplY3QnICYmIEFycmF5LmlzQXJyYXkoc2F2ZWQubG9nYm9vaykpIHtcbiAgICAgIGNvbnN0IGJhc2UgPSBjcmVhdGVJbml0aWFsU3RhdGUoKTtcbiAgICAgIHRoaXMuc3RhdGUgPSB7XG4gICAgICAgIC4uLmJhc2UsXG4gICAgICAgIC4uLnNhdmVkLFxuICAgICAgICBzY3JlZW46ICd0aXRsZScsIC8vIEFsd2F5cyBzdGFydCBjbGVhbmx5IG9uIHRpdGxlIHNjcmVlblxuICAgICAgICBhY3RpdmVNb2RhbDogbnVsbCxcbiAgICAgICAgYWN0aXZlV2l6YXJkOiBudWxsLFxuICAgICAgICB0b2FzdDogbnVsbCxcbiAgICAgICAgb3V0YWdlOiB7IC4uLmJhc2Uub3V0YWdlLCBvdXRhZ2VzVHJpZ2dlcmVkOiBzYXZlZC5vdXRhZ2U/Lm91dGFnZXNUcmlnZ2VyZWQgPz8gMCwgb3V0YWdlc1Jlc29sdmVkOiBzYXZlZC5vdXRhZ2U/Lm91dGFnZXNSZXNvbHZlZCA/PyAwIH0sXG4gICAgICAgIGRyeWRvY2s6IHtcbiAgICAgICAgICAuLi5iYXNlLmRyeWRvY2ssXG4gICAgICAgICAgLi4uKHNhdmVkLmRyeWRvY2sgPz8ge30pLFxuICAgICAgICAgIHBsYW5rc1JlcGxhY2VkOlxuICAgICAgICAgICAgQXJyYXkuaXNBcnJheShzYXZlZC5kcnlkb2NrPy5wbGFua3NSZXBsYWNlZCkgJiYgc2F2ZWQuZHJ5ZG9jay5wbGFua3NSZXBsYWNlZC5sZW5ndGggPT09IDEwXG4gICAgICAgICAgICAgID8gc2F2ZWQuZHJ5ZG9jay5wbGFua3NSZXBsYWNlZFxuICAgICAgICAgICAgICA6IGJhc2UuZHJ5ZG9jay5wbGFua3NSZXBsYWNlZCxcbiAgICAgICAgfSxcbiAgICAgICAgYmlvbGFiOiB7IC4uLmJhc2UuYmlvbGFiLCAuLi4oc2F2ZWQuYmlvbGFiID8/IHt9KSB9LFxuICAgICAgICB0ZWxlcG9ydGVyOiB7IC4uLmJhc2UudGVsZXBvcnRlciwgLi4uKHNhdmVkLnRlbGVwb3J0ZXIgPz8ge30pIH0sXG4gICAgICAgIGNvdXJ0cm9vbTogeyAuLi5iYXNlLmNvdXJ0cm9vbSwgLi4uKHNhdmVkLmNvdXJ0cm9vbSA/PyB7fSkgfSxcbiAgICAgICAgdHV0b3JpYWw6IHtcbiAgICAgICAgICAuLi5iYXNlLnR1dG9yaWFsLFxuICAgICAgICAgIC4uLihzYXZlZC50dXRvcmlhbCA/PyB7fSksXG4gICAgICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KHNhdmVkLnR1dG9yaWFsPy5zZWVuQ29uY2VwdHMpID8gc2F2ZWQudHV0b3JpYWwuc2VlbkNvbmNlcHRzIDogW10sXG4gICAgICAgIH0sXG4gICAgICAgIG11dGVkOiBzaGlweWFyZEF1ZGlvLmlzTXV0ZWQoKSxcbiAgICAgIH07XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRBdXRvU2F2ZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51bnN1YkF1dG9TYXZlKSByZXR1cm47XG4gICAgdGhpcy51bnN1YkF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIFtTQVZFX0tFWV06IHtcbiAgICAgICAgICBzY29yZTogdGhpcy5zdGF0ZS5zY29yZSxcbiAgICAgICAgICB0dXRvcmlhbDogdGhpcy5zdGF0ZS50dXRvcmlhbCxcbiAgICAgICAgICBkcnlkb2NrOiB0aGlzLnN0YXRlLmRyeWRvY2ssXG4gICAgICAgICAgYmlvbGFiOiB0aGlzLnN0YXRlLmJpb2xhYixcbiAgICAgICAgICB0ZWxlcG9ydGVyOiB0aGlzLnN0YXRlLnRlbGVwb3J0ZXIsXG4gICAgICAgICAgY291cnRyb29tOiB0aGlzLnN0YXRlLmNvdXJ0cm9vbSxcbiAgICAgICAgICBsb2dib29rOiB0aGlzLnN0YXRlLmxvZ2Jvb2ssXG4gICAgICAgICAgcGxheWVyUG9zOiB0aGlzLnN0YXRlLnBsYXllclBvcyxcbiAgICAgICAgICBvdXRhZ2U6IHtcbiAgICAgICAgICAgIG91dGFnZXNUcmlnZ2VyZWQ6IHRoaXMuc3RhdGUub3V0YWdlLm91dGFnZXNUcmlnZ2VyZWQsXG4gICAgICAgICAgICBvdXRhZ2VzUmVzb2x2ZWQ6IHRoaXMuc3RhdGUub3V0YWdlLm91dGFnZXNSZXNvbHZlZCxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH0sXG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyBjaGVja3BvaW50KCk6IHZvaWQge1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB7XG4gICAgICBzY29yZTogdGhpcy5zdGF0ZS5zY29yZSxcbiAgICAgIHR1dG9yaWFsOiB0aGlzLnN0YXRlLnR1dG9yaWFsLFxuICAgICAgZHJ5ZG9jazogdGhpcy5zdGF0ZS5kcnlkb2NrLFxuICAgICAgYmlvbGFiOiB0aGlzLnN0YXRlLmJpb2xhYixcbiAgICAgIHRlbGVwb3J0ZXI6IHRoaXMuc3RhdGUudGVsZXBvcnRlcixcbiAgICAgIGNvdXJ0cm9vbTogdGhpcy5zdGF0ZS5jb3VydHJvb20sXG4gICAgICBsb2dib29rOiB0aGlzLnN0YXRlLmxvZ2Jvb2ssXG4gICAgICBwbGF5ZXJQb3M6IHRoaXMuc3RhdGUucGxheWVyUG9zLFxuICAgICAgb3V0YWdlOiB7XG4gICAgICAgIG91dGFnZXNUcmlnZ2VyZWQ6IHRoaXMuc3RhdGUub3V0YWdlLm91dGFnZXNUcmlnZ2VyZWQsXG4gICAgICAgIG91dGFnZXNSZXNvbHZlZDogdGhpcy5zdGF0ZS5vdXRhZ2Uub3V0YWdlc1Jlc29sdmVkLFxuICAgICAgfSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEV4cGVkaXRpb24ocmVzZXRQcm9ncmVzcyA9IGZhbHNlKTogdm9pZCB7XG4gICAgdm9pZCBzaGlweWFyZEF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgaWYgKHJlc2V0UHJvZ3Jlc3MpIHtcbiAgICAgIHZvaWQgZGVsZXRlU3RhdGUoU0FWRV9LRVkpO1xuICAgICAgdGhpcy5zdGF0ZSA9IGNyZWF0ZUluaXRpYWxTdGF0ZSgpO1xuICAgIH1cbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZU1vZGFsID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZVdpemFyZCA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5tdXRlZCA9IHNoaXB5YXJkQXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuc3RhcnRBdXRvU2F2ZSgpO1xuICAgIHNoaXB5YXJkQXVkaW8ucGxheSgncG9wJyk7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobXNnOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnRvYXN0ID0gbXNnO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIpIGNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5zdGF0ZS50b2FzdCA9IG51bGw7XG4gICAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuc3RhdGUpO1xuICAgIH0sIDM0MDApO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckNvbmNlcHRXaXphcmQoa2V5OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB3aXogPSBDT05DRVBUX1dJWkFSRFNba2V5XTtcbiAgICBpZiAoIXdpeikgcmV0dXJuO1xuICAgIGlmICh0aGlzLnN0YXRlLnR1dG9yaWFsLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhrZXkpKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS50dXRvcmlhbC5zZWVuQ29uY2VwdHMucHVzaChrZXkpO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlV2l6YXJkID0gd2l6O1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgb3BlbkN1c3RvbVdpemFyZCh3aXphcmQ6IEFjdGl2ZVdpemFyZCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlV2l6YXJkID0gd2l6YXJkO1xuICAgIHNoaXB5YXJkQXVkaW8ucGxheSgncG9wJyk7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzV2l6YXJkKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlV2l6YXJkID0gbnVsbDtcbiAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ3BvcCcpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgb3Blbk1vZGFsKG1vZGFsOiBMYWJHYW1lU3RhdGVbJ2FjdGl2ZU1vZGFsJ10pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlTW9kYWwgPSBtb2RhbDtcbiAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ3BvcCcpO1xuXG4gICAgaWYgKG1vZGFsID09PSAnZHJ5ZG9jaycpIHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnR1dG9yaWFsLnN0ZXAgPT09IDApIHRoaXMuc3RhdGUudHV0b3JpYWwuc3RlcCA9IDE7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0V2l6YXJkKCdkcnlkb2NrX2ludHJvJyk7XG4gICAgfSBlbHNlIGlmIChtb2RhbCA9PT0gJ2Jpb2xhYicpIHtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRXaXphcmQoJ2Jpb2xhYl9pbnRybycpO1xuICAgIH0gZWxzZSBpZiAobW9kYWwgPT09ICd0ZWxlcG9ydGVyJykge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdFdpemFyZCgndGVsZXBvcnRlcl9pbnRybycpO1xuICAgIH0gZWxzZSBpZiAobW9kYWwgPT09ICdjb3VydHJvb20nKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0V2l6YXJkKCdjb3VydHJvb21faW50cm8nKTtcbiAgICB9IGVsc2UgaWYgKG1vZGFsID09PSAnbG9nYm9vaycgJiYgdGhpcy5zdGF0ZS50dXRvcmlhbC5zdGVwID09PSAxKSB7XG4gICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsLnN0ZXAgPSAyO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZU1vZGFsID0gbnVsbDtcbiAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ3BvcCcpO1xuICAgIC8vIFRyaWdnZXIgYW4gZW5nYWdpbmcgcG93ZXIgb3V0YWdlIHJpZ2h0IGFmdGVyIHRoZSBwbGF5ZXIgZmluaXNoZXMgdGhlaXIgZmlyc3Qgb3Igc2Vjb25kIGV4aGliaXQhXG4gICAgaWYgKFxuICAgICAgdGhpcy5zdGF0ZS5sb2dib29rLmxlbmd0aCA+PSAxICYmXG4gICAgICB0aGlzLnN0YXRlLm91dGFnZS5vdXRhZ2VzVHJpZ2dlcmVkID09PSAwICYmXG4gICAgICAhdGhpcy5zdGF0ZS5vdXRhZ2UuYWN0aXZlICYmXG4gICAgICAhdGhpcy5zdGF0ZS5jb3VydHJvb20uY29tcGxldGVkXG4gICAgKSB7XG4gICAgICB0aGlzLnRyaWdnZXJQb3dlck91dGFnZSgpO1xuICAgIH1cbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gRVhISUJJVCAxOiBEUlkgRE9DSyA9PT09PT09PT09PT09PT09PT09PVxuICBwdWJsaWMgdG9nZ2xlUGxhbmsoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChpbmRleCA8IDAgfHwgaW5kZXggPj0gMTApIHJldHVybjtcbiAgICBjb25zdCBkZCA9IHRoaXMuc3RhdGUuZHJ5ZG9jaztcbiAgICBkZC5wbGFua3NSZXBsYWNlZFtpbmRleF0gPSAhZGQucGxhbmtzUmVwbGFjZWRbaW5kZXhdO1xuICAgIGNvbnN0IHJlcGxhY2VkQ291bnQgPSBkZC5wbGFua3NSZXBsYWNlZC5maWx0ZXIoQm9vbGVhbikubGVuZ3RoO1xuICAgIGRkLnllYXIgPSByZXBsYWNlZENvdW50O1xuICAgIGlmIChkZC5zaGlwQlBsYW5rcyA+IHJlcGxhY2VkQ291bnQpIHtcbiAgICAgIGRkLnNoaXBCUGxhbmtzID0gcmVwbGFjZWRDb3VudDtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RhdGUudHV0b3JpYWwuc3RlcCA8IDMgJiYgcmVwbGFjZWRDb3VudCA+PSAxKSB7XG4gICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsLnN0ZXAgPSAzO1xuICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbC5hY3RpdmUgPSBmYWxzZTtcbiAgICB9XG4gICAgc2hpcHlhcmRBdWRpby5wbGF5KCdwbGFuaycpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0RHJ5RG9ja1llYXIoeWVhcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwLCBNYXRoLnJvdW5kKHllYXIpKSk7XG4gICAgY29uc3QgZGQgPSB0aGlzLnN0YXRlLmRyeWRvY2s7XG4gICAgZGQueWVhciA9IGNsYW1wZWQ7XG4gICAgZGQucGxhbmtzUmVwbGFjZWQgPSBkZC5wbGFua3NSZXBsYWNlZC5tYXAoKF8sIGlkeCkgPT4gaWR4IDwgY2xhbXBlZCk7XG4gICAgaWYgKGRkLnNoaXBCUGxhbmtzID4gY2xhbXBlZCkgZGQuc2hpcEJQbGFua3MgPSBjbGFtcGVkO1xuICAgIGlmICh0aGlzLnN0YXRlLnR1dG9yaWFsLnN0ZXAgPCAzICYmIGNsYW1wZWQgPj0gMSkge1xuICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbC5zdGVwID0gMztcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWwuYWN0aXZlID0gZmFsc2U7XG4gICAgfVxuICAgIHNoaXB5YXJkQXVkaW8ucGxheSgncGxhbmsnKTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIGFzc2VtYmxlU2hpcEIoYWxsID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBkZCA9IHRoaXMuc3RhdGUuZHJ5ZG9jaztcbiAgICBjb25zdCBkaXNjYXJkQ291bnQgPSBkZC5wbGFua3NSZXBsYWNlZC5maWx0ZXIoQm9vbGVhbikubGVuZ3RoO1xuICAgIGlmIChkaXNjYXJkQ291bnQgPT09IDApIHJldHVybjtcbiAgICBkZC5zaGlwQlBsYW5rcyA9IGFsbCA/IGRpc2NhcmRDb3VudCA6IE1hdGgubWluKGRpc2NhcmRDb3VudCwgZGQuc2hpcEJQbGFua3MgKyAxKTtcbiAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ3BsYW5rJyk7XG4gICAgaWYgKGRkLnNoaXBCUGxhbmtzID49IDUpIHtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRXaXphcmQoJ2Rpc2NhcmRfYXNzZW1ibHknKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IEVYSElCSVQgMjogQ0VMTCBMQUIgPT09PT09PT09PT09PT09PT09PT1cbiAgcHVibGljIHNldEJpb0xhYlllYXIoeWVhcjogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5iaW9sYWIueWVhciA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwLCBNYXRoLnJvdW5kKHllYXIpKSk7XG4gICAgc2hpcHlhcmRBdWRpby5wbGF5KCdwb3AnKTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gRVhISUJJVCAzOiBURUxFUE9SVEVSID09PT09PT09PT09PT09PT09PT09XG4gIHB1YmxpYyBzZXRUZWxlcG9ydGVyTW9kZShtb2RlOiBUZWxlcG9ydGVyTW9kZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUudGVsZXBvcnRlci5tb2RlID0gbW9kZTtcbiAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ3BvcCcpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgcnVuVGVsZXBvcnRlclRlc3QoKTogdm9pZCB7XG4gICAgY29uc3QgdHAgPSB0aGlzLnN0YXRlLnRlbGVwb3J0ZXI7XG4gICAgdHAubGFzdFJ1bk1vZGUgPSB0cC5tb2RlO1xuICAgIGlmICh0cC5tb2RlID09PSAnZGVzdHJ1Y3RpdmUnKSB0cC5oYXNSdW5EZXN0cnVjdGl2ZSA9IHRydWU7XG4gICAgZWxzZSB0cC5oYXNSdW5Db3B5ID0gdHJ1ZTtcbiAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ3N3aXRjaCcpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBDUklURVJJQSBNQVBQSU5HICYgTE9HQk9PSyA9PT09PT09PT09PT09PT09PT09PVxuICBwdWJsaWMgc2V0Q3JpdGVyaW9uKGV4aGliaXQ6ICdkcnlkb2NrJyB8ICdiaW9sYWInIHwgJ3RlbGVwb3J0ZXInLCBrZXk6IENyaXRlcmlvbktleSwgdmVyZGljdDogQ3JpdGVyaW9uVmVyZGljdCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGVbZXhoaWJpdF0ubWFwcGluZ1trZXldID0gdmVyZGljdDtcbiAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ3BvcCcpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgc2F2ZUV4aGliaXRMb2coZXhoaWJpdDogJ2RyeWRvY2snIHwgJ2Jpb2xhYicgfCAndGVsZXBvcnRlcicpOiBib29sZWFuIHtcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLnN0YXRlW2V4aGliaXRdO1xuICAgIGlmICghdGFyZ2V0Lm1hcHBpbmcubWF0ZXJpYWwgfHwgIXRhcmdldC5tYXBwaW5nLnBhdHRlcm4gfHwgIXRhcmdldC5tYXBwaW5nLm1lbW9yeSkge1xuICAgICAgdGhpcy5zaG93VG9hc3QoJ01hcCBhbGwgMyBpZGVudGl0eSBjcml0ZXJpYSAoSG9sZHMgLyBCcmVha3MpIGJlZm9yZSBsb2dnaW5nIScpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IG5vd0xhYmVsID0gYEVudHJ5ICMke3RoaXMuc3RhdGUubG9nYm9vay5sZW5ndGggKyAxfWA7XG4gICAgbGV0IGVudHJ5OiBMb2dib29rRW50cnk7XG5cbiAgICBpZiAoZXhoaWJpdCA9PT0gJ2RyeWRvY2snKSB7XG4gICAgICBjb25zdCByZXBsYWNlZCA9IHRoaXMuc3RhdGUuZHJ5ZG9jay5wbGFua3NSZXBsYWNlZC5maWx0ZXIoQm9vbGVhbikubGVuZ3RoO1xuICAgICAgY29uc3Qgc2hpcEIgPSB0aGlzLnN0YXRlLmRyeWRvY2suc2hpcEJQbGFua3M7XG4gICAgICBlbnRyeSA9IHtcbiAgICAgICAgaWQ6ICdsb2dfZHJ5ZG9jaycsXG4gICAgICAgIGV4aGliaXRJZDogJ2RyeWRvY2snLFxuICAgICAgICB0aW1lc3RhbXA6IG5vd0xhYmVsLFxuICAgICAgICB0aXRsZTogJ0RyeSBEb2NrOiBTaGlwIG9mIFRoZXNldXMnLFxuICAgICAgICBzdW1tYXJ5OiBgUmVwbGFjZWQgJHtyZXBsYWNlZH0vMTAgT2FrIHBsYW5rcyB3aXRoIFBpbmUgb3ZlciAke3JlcGxhY2VkfSB5cnM7IGFzc2VtYmxlZCAke3NoaXBCfS8xMCBwbGFua3MgaW50byBTaGlwIEIuIFBoeXNpY2FsIHN0dWZmIHNwbGl0IGZyb20gRnVuY3Rpb25hbCBQYXR0ZXJuIWAsXG4gICAgICAgIGNyaXRlcmlhOiB7IC4uLnRhcmdldC5tYXBwaW5nIH0sXG4gICAgICAgIHJlYWxXb3JsZExpbms6ICdIaXN0b3JpYyB3b29kZW4gc2hpcHMgJiBtdXNldW0gcmVzdG9yYXRpb25zIHJlcGxhY2Ugd29ybiB0aW1iZXJzIHdoaWxlIHByZXNlcnZpbmcgaWRlbnRpdHkuJyxcbiAgICAgIH07XG4gICAgfSBlbHNlIGlmIChleGhpYml0ID09PSAnYmlvbGFiJykge1xuICAgICAgZW50cnkgPSB7XG4gICAgICAgIGlkOiAnbG9nX2Jpb2xhYicsXG4gICAgICAgIGV4aGliaXRJZDogJ2Jpb2xhYicsXG4gICAgICAgIHRpbWVzdGFtcDogbm93TGFiZWwsXG4gICAgICAgIHRpdGxlOiAnQ2VsbCBMYWI6IDEwLVllYXIgSHVtYW4gUmVuZXdhbCcsXG4gICAgICAgIHN1bW1hcnk6IGBPYnNlcnZlZCBZZWFyICR7dGhpcy5zdGF0ZS5iaW9sYWIueWVhcn0gY2VsbHVsYXIgdHVybm92ZXI6IHNraW4sIGJsb29kLCBhbmQgYm9uZSBjZWxscyByZW5ldyB3aGlsZSBGdW5jdGlvbmFsIFBhdHRlcm4gJiBOZXVyYWwgTWVtb3JpZXMgcGVyc2lzdC5gLFxuICAgICAgICBjcml0ZXJpYTogeyAuLi50YXJnZXQubWFwcGluZyB9LFxuICAgICAgICByZWFsV29ybGRMaW5rOiAnRXZlcnkgaHVtYW4gZ3Jvd3MgdXAgcmVwbGFjaW5nIGJpbGxpb25zIG9mIGNlbGxzIHdoaWxlIHJlbWFpbmluZyB0aGUgc2FtZSBwZXJzb24uJyxcbiAgICAgIH07XG4gICAgfSBlbHNlIHtcbiAgICAgIGVudHJ5ID0ge1xuICAgICAgICBpZDogJ2xvZ190ZWxlcG9ydGVyJyxcbiAgICAgICAgZXhoaWJpdElkOiAndGVsZXBvcnRlcicsXG4gICAgICAgIHRpbWVzdGFtcDogbm93TGFiZWwsXG4gICAgICAgIHRpdGxlOiAnVGVsZXBvcnRlcjogRGVzdHJ1Y3RpdmUgdnMuIENvcHkgQnJhbmNoJyxcbiAgICAgICAgc3VtbWFyeTogYFRlc3RlZCAke3RoaXMuc3RhdGUudGVsZXBvcnRlci5oYXNSdW5Db3B5ID8gJ0NvcHkgQnJhbmNoaW5nJyA6ICdEZXN0cnVjdGl2ZSBTY2FuJ306IHR3byBpZGVudGljYWwgbWluZHMgY2FuIHNoYXJlIFF1YWxpdGF0aXZlIElkZW50aXR5ICYgTWVtb3JpZXMsIHlldCBOdW1lcmljYWwgSWRlbnRpdHkgc3BsaXRzIWAsXG4gICAgICAgIGNyaXRlcmlhOiB7IC4uLnRhcmdldC5tYXBwaW5nIH0sXG4gICAgICAgIHJlYWxXb3JsZExpbms6ICdDbG91ZCBiYWNrdXBzIGFuZCBkaWdpdGFsIGNsb25pbmcgZHVwbGljYXRlIGluZm9ybWF0aW9uIHdpdGhvdXQga2VlcGluZyBvbmUgc2luZ2xlIHBoeXNpY2FsIGluc3RhbmNlLicsXG4gICAgICB9O1xuICAgIH1cblxuICAgIGNvbnN0IGV4aXN0aW5nSWR4ID0gdGhpcy5zdGF0ZS5sb2dib29rLmZpbmRJbmRleCgoZSkgPT4gZS5leGhpYml0SWQgPT09IGV4aGliaXQpO1xuICAgIGNvbnN0IGZpcnN0VGltZSA9ICF0YXJnZXQubG9nZ2VkO1xuICAgIHRhcmdldC5sb2dnZWQgPSB0cnVlO1xuICAgIGlmIChleGlzdGluZ0lkeCA+PSAwKSB7XG4gICAgICB0aGlzLnN0YXRlLmxvZ2Jvb2tbZXhpc3RpbmdJZHhdID0geyAuLi5lbnRyeSwgdGltZXN0YW1wOiB0aGlzLnN0YXRlLmxvZ2Jvb2tbZXhpc3RpbmdJZHhdLnRpbWVzdGFtcCB9O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0YXRlLmxvZ2Jvb2sucHVzaChlbnRyeSk7XG4gICAgfVxuXG4gICAgaWYgKGZpcnN0VGltZSkge1xuICAgICAgdGhpcy5zdGF0ZS5zY29yZSArPSAxNTA7XG4gICAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ2NlbGVicmF0ZScpO1xuICAgICAgdGhpcy5zaG93VG9hc3QoYExvZ2dlZCAke2VudHJ5LnRpdGxlfSEgKCsxNTAgSW5zaWdodCBQb2ludHMpYCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNoaXB5YXJkQXVkaW8ucGxheSgnbG9nJyk7XG4gICAgICB0aGlzLnNob3dUb2FzdChgVXBkYXRlZCAke2VudHJ5LnRpdGxlfSBpbiBMb2dib29rIWApO1xuICAgIH1cblxuICAgIHRoaXMuY2hlY2twb2ludCgpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBQT1dFUiBPVVRBR0VTID09PT09PT09PT09PT09PT09PT09XG4gIHB1YmxpYyB0cmlnZ2VyUG93ZXJPdXRhZ2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUub3V0YWdlLmFjdGl2ZSB8fCB0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5vdXRhZ2UuYWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnN0YXRlLm91dGFnZS50aW1lUmVtYWluaW5nID0gdGhpcy5zdGF0ZS5vdXRhZ2UubWF4VGltZTtcbiAgICB0aGlzLnN0YXRlLm91dGFnZS5zd2l0Y2hlc0ZpeGVkID0gW2ZhbHNlLCBmYWxzZSwgZmFsc2VdO1xuICAgIHRoaXMuc3RhdGUub3V0YWdlLm5vdGVzU2VjdXJlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhdGUub3V0YWdlLm91dGFnZXNUcmlnZ2VyZWQgKz0gMTtcbiAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ291dGFnZScpO1xuICAgIHRoaXMudHJpZ2dlckNvbmNlcHRXaXphcmQoJ291dGFnZV9pbnRybycpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgZml4UG93ZXJTd2l0Y2goaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdGF0ZS5vdXRhZ2UuYWN0aXZlKSByZXR1cm47XG4gICAgaWYgKGluZGV4IDwgMCB8fCBpbmRleCA+IDIgfHwgdGhpcy5zdGF0ZS5vdXRhZ2Uuc3dpdGNoZXNGaXhlZFtpbmRleF0pIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLm91dGFnZS5zd2l0Y2hlc0ZpeGVkW2luZGV4XSA9IHRydWU7XG4gICAgc2hpcHlhcmRBdWRpby5wbGF5KCdzd2l0Y2gnKTtcblxuICAgIGlmICh0aGlzLnN0YXRlLm91dGFnZS5zd2l0Y2hlc0ZpeGVkLmV2ZXJ5KEJvb2xlYW4pKSB7XG4gICAgICB0aGlzLnJlc29sdmVQb3dlck91dGFnZSh0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgcmVtYWluaW5nID0gdGhpcy5zdGF0ZS5vdXRhZ2Uuc3dpdGNoZXNGaXhlZC5maWx0ZXIoKHYpID0+ICF2KS5sZW5ndGg7XG4gICAgICB0aGlzLnNob3dUb2FzdChgQnJlYWtlciAjJHtpbmRleCArIDF9IHJlc3RvcmVkISAke3JlbWFpbmluZ30gc3dpdGNoJHtyZW1haW5pbmcgPiAxID8gJ2VzJyA6ICcnfSBsZWZ0LmApO1xuICAgICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcXVpY2tMb2NrTG9nYm9va0R1cmluZ091dGFnZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc3RhdGUub3V0YWdlLmFjdGl2ZSB8fCB0aGlzLnN0YXRlLm91dGFnZS5ub3Rlc1NlY3VyZWQpIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLm91dGFnZS5ub3Rlc1NlY3VyZWQgPSB0cnVlO1xuICAgIHRoaXMuc3RhdGUub3V0YWdlLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1pbih0aGlzLnN0YXRlLm91dGFnZS5tYXhUaW1lLCB0aGlzLnN0YXRlLm91dGFnZS50aW1lUmVtYWluaW5nICsgNik7XG4gICAgc2hpcHlhcmRBdWRpby5wbGF5KCdsb2cnKTtcbiAgICB0aGlzLnNob3dUb2FzdCgnTG9nYm9vayBub3RlcyBiYWNrZWQgdXAgdG8gYnJhc3MgdmF1bHQhICgrNnMgYnVmZmVyIFx1MjAxNCBmbGlwIHN3aXRjaGVzIHRvIHJlc3RvcmUgcG93ZXIpJyk7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzb2x2ZVBvd2VyT3V0YWdlKGJ5UGxheWVyOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5vdXRhZ2UuYWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5vdXRhZ2Uuc3dpdGNoZXNGaXhlZCA9IFt0cnVlLCB0cnVlLCB0cnVlXTtcbiAgICB0aGlzLm91dGFnZUNvb2xkb3duID0gNjU7XG4gICAgaWYgKGJ5UGxheWVyKSB7XG4gICAgICB0aGlzLnN0YXRlLm91dGFnZS5vdXRhZ2VzUmVzb2x2ZWQgKz0gMTtcbiAgICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gMTAwO1xuICAgICAgc2hpcHlhcmRBdWRpby5wbGF5KCdjZWxlYnJhdGUnKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdNdXNldW0gcG93ZXIgcmVzdG9yZWQhIEFsbCBub3RlcyBzYWZlICgrMTAwIEluc2lnaHQgUG9pbnRzKScpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBVbnNhdmVkIGRyYWZ0IG1hcHBpbmdzIGluIHVubG9nZ2VkIGV4aGliaXRzIGZsaWNrZXIgb3V0IHVubGVzcyBRdWljay1Mb2NrZWRcbiAgICAgIGlmICghdGhpcy5zdGF0ZS5vdXRhZ2Uubm90ZXNTZWN1cmVkKSB7XG4gICAgICAgIGlmICghdGhpcy5zdGF0ZS5kcnlkb2NrLmxvZ2dlZCkgdGhpcy5zdGF0ZS5kcnlkb2NrLm1hcHBpbmcgPSB7IG1hdGVyaWFsOiBudWxsLCBwYXR0ZXJuOiBudWxsLCBtZW1vcnk6IG51bGwgfTtcbiAgICAgICAgaWYgKCF0aGlzLnN0YXRlLmJpb2xhYi5sb2dnZWQpIHRoaXMuc3RhdGUuYmlvbGFiLm1hcHBpbmcgPSB7IG1hdGVyaWFsOiBudWxsLCBwYXR0ZXJuOiBudWxsLCBtZW1vcnk6IG51bGwgfTtcbiAgICAgICAgaWYgKCF0aGlzLnN0YXRlLnRlbGVwb3J0ZXIubG9nZ2VkKSB0aGlzLnN0YXRlLnRlbGVwb3J0ZXIubWFwcGluZyA9IHsgbWF0ZXJpYWw6IG51bGwsIHBhdHRlcm46IG51bGwsIG1lbW9yeTogbnVsbCB9O1xuICAgICAgICB0aGlzLnNob3dUb2FzdCgnQmFja3VwIGdlbmVyYXRvciBraWNrZWQgaW4hIFVuc2F2ZWQgZHJhZnQgbm90ZXMgZmxpY2tlcmVkXHUyMDE0YXJjaGl2ZWQgTG9nYm9vayBlbnRyaWVzIHN0YXllZCBzYWZlLicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoJ0JhY2t1cCBnZW5lcmF0b3Iga2lja2VkIGluISBZb3VyIFF1aWNrLUxvY2tlZCBub3RlcyBzdXJ2aXZlZCBpbnRhY3QuJyk7XG4gICAgICB9XG4gICAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ3N3aXRjaCcpO1xuICAgIH1cbiAgICB0aGlzLmNoZWNrcG9pbnQoKTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHRpY2soZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnN0YXRlLmFjdGl2ZVdpemFyZCkgcmV0dXJuOyAvLyBQYXVzZSB0aW1lcnMgd2hpbGUgcmVhZGluZyBlZHVjYXRpb25hbCB3aXphcmRcblxuICAgIGlmICh0aGlzLnN0YXRlLm91dGFnZS5hY3RpdmUpIHtcbiAgICAgIHRoaXMuc3RhdGUub3V0YWdlLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLm91dGFnZS50aW1lUmVtYWluaW5nIC0gZHRTZWNvbmRzKTtcbiAgICAgIGlmICh0aGlzLnN0YXRlLm91dGFnZS50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgdGhpcy5yZXNvbHZlUG93ZXJPdXRhZ2UoZmFsc2UpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5lbWl0KCd0aWNrJywgdGhpcy5zdGF0ZSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChcbiAgICAgIHRoaXMuc3RhdGUubG9nYm9vay5sZW5ndGggPj0gMiAmJlxuICAgICAgdGhpcy5zdGF0ZS5vdXRhZ2Uub3V0YWdlc1RyaWdnZXJlZCA8IDIgJiZcbiAgICAgICF0aGlzLnN0YXRlLmFjdGl2ZU1vZGFsICYmXG4gICAgICAhdGhpcy5zdGF0ZS5jb3VydHJvb20uY29tcGxldGVkXG4gICAgKSB7XG4gICAgICB0aGlzLm91dGFnZUNvb2xkb3duIC09IGR0U2Vjb25kcztcbiAgICAgIGlmICh0aGlzLm91dGFnZUNvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyUG93ZXJPdXRhZ2UoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBDT1VSVFJPT00gREVCQVRFID09PT09PT09PT09PT09PT09PT09XG4gIHB1YmxpYyBzZWxlY3RDb3VydEV2aWRlbmNlKGVudHJ5SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuY291cnRyb29tLnNlbGVjdGVkRXZpZGVuY2VJZCA9IGVudHJ5SWQ7XG4gICAgc2hpcHlhcmRBdWRpby5wbGF5KCdwb3AnKTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdENvdXJ0U3RhbmNlKHN0YW5jZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmNvdXJ0cm9vbS5zZWxlY3RlZFN0YW5jZSA9IHN0YW5jZUlkO1xuICAgIHNoaXB5YXJkQXVkaW8ucGxheSgncG9wJyk7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBzdWJtaXRDb3VydFJvdW5kKCk6IHZvaWQge1xuICAgIGNvbnN0IGNyID0gdGhpcy5zdGF0ZS5jb3VydHJvb207XG4gICAgY29uc3Qgcm91bmQgPSBDT1VSVF9ST1VORFNbY3Iucm91bmRJbmRleF07XG4gICAgaWYgKCFyb3VuZCB8fCAhY3Iuc2VsZWN0ZWRFdmlkZW5jZUlkIHx8ICFjci5zZWxlY3RlZFN0YW5jZSkge1xuICAgICAgdGhpcy5zaG93VG9hc3QoJ1NlbGVjdCBib3RoIGEgTG9nYm9vayBOb3RlIGFuZCBhIFBoaWxvc29waGljYWwgRGVmZW5zZSBmaXJzdCEnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgZXZpZGVuY2UgPSB0aGlzLnN0YXRlLmxvZ2Jvb2suZmluZCgoZSkgPT4gZS5pZCA9PT0gY3Iuc2VsZWN0ZWRFdmlkZW5jZUlkKTtcbiAgICBjb25zdCBzdGFuY2UgPSByb3VuZC5zdGFuY2VzLmZpbmQoKHMpID0+IHMuaWQgPT09IGNyLnNlbGVjdGVkU3RhbmNlKTtcbiAgICBpZiAoIXN0YW5jZSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc3Ryb25nRXZpZGVuY2UgPSBldmlkZW5jZT8uZXhoaWJpdElkID09PSByb3VuZC5iZXN0RXhoaWJpdElkO1xuICAgIGNvbnN0IHB0cyA9IHN0cm9uZ0V2aWRlbmNlID8gMTUwIDogOTA7XG4gICAgY3IucG9pbnRzRWFybmVkICs9IHB0cztcbiAgICB0aGlzLnN0YXRlLnNjb3JlICs9IHB0cztcbiAgICBjci5yb3VuZFN1Ym1pdHRlZCA9IHRydWU7XG4gICAgY3Iucm91bmRGZWVkYmFjayA9IHN0cm9uZ0V2aWRlbmNlID8gc3RhbmNlLmZlZWRiYWNrU3Ryb25nIDogc3RhbmNlLmZlZWRiYWNrUGFydGlhbDtcbiAgICBjci5jaG9zZW5TdGFuY2VzLnB1c2goc3RhbmNlLmxhYmVsKTtcbiAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ2dhdmVsJyk7XG4gICAgdGhpcy5jaGVja3BvaW50KCk7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBuZXh0Q291cnRSb3VuZCgpOiB2b2lkIHtcbiAgICBjb25zdCBjciA9IHRoaXMuc3RhdGUuY291cnRyb29tO1xuICAgIGlmIChjci5yb3VuZEluZGV4ICsgMSA8IENPVVJUX1JPVU5EUy5sZW5ndGgpIHtcbiAgICAgIGNyLnJvdW5kSW5kZXggKz0gMTtcbiAgICAgIGNyLnNlbGVjdGVkRXZpZGVuY2VJZCA9IG51bGw7XG4gICAgICBjci5zZWxlY3RlZFN0YW5jZSA9IG51bGw7XG4gICAgICBjci5yb3VuZFN1Ym1pdHRlZCA9IGZhbHNlO1xuICAgICAgY3Iucm91bmRGZWVkYmFjayA9IG51bGw7XG4gICAgICBzaGlweWFyZEF1ZGlvLnBsYXkoJ3BvcCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjci5jb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgc2hpcHlhcmRBdWRpby5wbGF5KCdjZWxlYnJhdGUnKTtcbiAgICAgIHRoaXMuY2hlY2twb2ludCgpO1xuICAgIH1cbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5tdXRlZCA9IHNoaXB5YXJkQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGxheWVyUG9zKHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXJQb3MueCA9IE1hdGgucm91bmQoeCk7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXJQb3MueSA9IE1hdGgucm91bmQoeSk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVTdG9yZSA9IG5ldyBHYW1lU3RvcmUoKTtcbiIsICJpbXBvcnQgeyBDT1VSVF9ST1VORFMsIENSSVRFUklPTl9NRVRBLCBHTE9TU0FSWSwgT1JHQU5TIH0gZnJvbSAnLi4vZGF0YS9waGlsb3NvcGh5JztcbmltcG9ydCB7IGdhbWVTdG9yZSB9IGZyb20gJy4uL3N0YXRlL2dhbWVTdGF0ZSc7XG5pbXBvcnQgdHlwZSB7IENyaXRlcmlvbktleSwgQ3JpdGVyaWFNYXBwaW5nLCBMYWJHYW1lU3RhdGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBPdmVybGF5VUkge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlcjogYm9vbGVhbjtcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCkge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPSB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG5cbiAgICBnYW1lU3RvcmUub24oJ2NoYW5nZScsICgpID0+IHRoaXMucmVuZGVyKCkpO1xuICAgIGdhbWVTdG9yZS5vbigndGljaycsICgpID0+IHRoaXMudXBkYXRlVGltZXJPbmx5KCkpO1xuICAgIHRoaXMucm9vdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB0aGlzLmhhbmRsZUNsaWNrKGUpKTtcbiAgICB0aGlzLnJvb3QuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoZSkgPT4gdGhpcy5oYW5kbGVJbnB1dChlKSk7XG5cbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUaW1lck9ubHkoKTogdm9pZCB7XG4gICAgY29uc3QgZWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLW91dGFnZS10aW1lcl0nKTtcbiAgICBpZiAoZWwpIHtcbiAgICAgIGVsLnRleHRDb250ZW50ID0gYCR7TWF0aC5jZWlsKGdhbWVTdG9yZS5zdGF0ZS5vdXRhZ2UudGltZVJlbWFpbmluZyl9c2A7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVJbnB1dChlOiBFdmVudCk6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldCA9IGUudGFyZ2V0IGFzIEhUTUxJbnB1dEVsZW1lbnQgfCBudWxsO1xuICAgIGlmICghdGFyZ2V0KSByZXR1cm47XG4gICAgaWYgKHRhcmdldC5kYXRhc2V0LnNsaWRlciA9PT0gJ2RyeWRvY2steWVhcicpIHtcbiAgICAgIGdhbWVTdG9yZS5zZXREcnlEb2NrWWVhcihOdW1iZXIodGFyZ2V0LnZhbHVlKSk7XG4gICAgfSBlbHNlIGlmICh0YXJnZXQuZGF0YXNldC5zbGlkZXIgPT09ICdiaW9sYWIteWVhcicpIHtcbiAgICAgIGdhbWVTdG9yZS5zZXRCaW9MYWJZZWFyKE51bWJlcih0YXJnZXQudmFsdWUpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNsaWNrKGU6IEV2ZW50KTogdm9pZCB7XG4gICAgY29uc3QgdGFyZ2V0ID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50IHwgbnVsbCk/LmNsb3Nlc3Q8SFRNTEVsZW1lbnQ+KCdbZGF0YS1hY3Rpb25dJyk7XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybjtcbiAgICBjb25zdCBhY3Rpb24gPSB0YXJnZXQuZGF0YXNldC5hY3Rpb24hO1xuXG4gICAgc3dpdGNoIChhY3Rpb24pIHtcbiAgICAgIGNhc2UgJ3N0YXJ0LWdhbWUnOlxuICAgICAgICBnYW1lU3RvcmUuc3RhcnRFeHBlZGl0aW9uKGZhbHNlKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICduZXctZ2FtZSc6XG4gICAgICAgIGdhbWVTdG9yZS5zdGFydEV4cGVkaXRpb24odHJ1ZSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnZGlzbWlzcy13aXphcmQnOlxuICAgICAgICBnYW1lU3RvcmUuZGlzbWlzc1dpemFyZCgpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2Nsb3NlLW1vZGFsJzpcbiAgICAgICAgZ2FtZVN0b3JlLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdvcGVuLW1vZGFsJzpcbiAgICAgICAgZ2FtZVN0b3JlLm9wZW5Nb2RhbCh0YXJnZXQuZGF0YXNldC5tb2RhbCBhcyBMYWJHYW1lU3RhdGVbJ2FjdGl2ZU1vZGFsJ10pO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3RvZ2dsZS1tdXRlJzpcbiAgICAgICAgZ2FtZVN0b3JlLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdzaG93LXRlcm0nOiB7XG4gICAgICAgIGNvbnN0IHRlcm0gPSBHTE9TU0FSWVt0YXJnZXQuZGF0YXNldC50ZXJtIHx8ICcnXTtcbiAgICAgICAgaWYgKHRlcm0pIHtcbiAgICAgICAgICBnYW1lU3RvcmUub3BlbkN1c3RvbVdpemFyZCh7XG4gICAgICAgICAgICBpZDogYHRlcm1fJHt0ZXJtLmtleX1gLFxuICAgICAgICAgICAgZXllYnJvdzogJ1BsYWluLUVuZ2xpc2ggUGhpbG9zb3BoeSBHbG9zc2FyeScsXG4gICAgICAgICAgICB0aXRsZTogdGVybS5sYWJlbCxcbiAgICAgICAgICAgIGJvZHk6IHRlcm0ucGxhaW5FeHBsYW5hdGlvbixcbiAgICAgICAgICAgIGV4YW1wbGU6IGBSZWFsLVdvcmxkIEV4YW1wbGU6ICR7dGVybS5yZWFsV29ybGRFeGFtcGxlfWAsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICd0b2dnbGUtcGxhbmsnOlxuICAgICAgICBnYW1lU3RvcmUudG9nZ2xlUGxhbmsoTnVtYmVyKHRhcmdldC5kYXRhc2V0LmluZGV4KSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnbmV4dC1wbGFuayc6IHtcbiAgICAgICAgY29uc3QgaWR4ID0gZ2FtZVN0b3JlLnN0YXRlLmRyeWRvY2sucGxhbmtzUmVwbGFjZWQuZmluZEluZGV4KCh2KSA9PiAhdik7XG4gICAgICAgIGlmIChpZHggPj0gMCkgZ2FtZVN0b3JlLnRvZ2dsZVBsYW5rKGlkeCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnYXNzZW1ibGUtb25lJzpcbiAgICAgICAgZ2FtZVN0b3JlLmFzc2VtYmxlU2hpcEIoZmFsc2UpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2Fzc2VtYmxlLWFsbCc6XG4gICAgICAgIGdhbWVTdG9yZS5hc3NlbWJsZVNoaXBCKHRydWUpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ3NldC1jcml0ZXJpb24nOiB7XG4gICAgICAgIGNvbnN0IGV4ID0gdGFyZ2V0LmRhdGFzZXQuZXhoaWJpdCBhcyAnZHJ5ZG9jaycgfCAnYmlvbGFiJyB8ICd0ZWxlcG9ydGVyJztcbiAgICAgICAgY29uc3Qga2V5ID0gdGFyZ2V0LmRhdGFzZXQua2V5IGFzIENyaXRlcmlvbktleTtcbiAgICAgICAgY29uc3QgdmFsID0gdGFyZ2V0LmRhdGFzZXQudmFsIGFzICdob2xkcycgfCAnYnJlYWtzJztcbiAgICAgICAgZ2FtZVN0b3JlLnNldENyaXRlcmlvbihleCwga2V5LCB2YWwpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3NhdmUtbG9nJzoge1xuICAgICAgICBjb25zdCBleCA9IHRhcmdldC5kYXRhc2V0LmV4aGliaXQgYXMgJ2RyeWRvY2snIHwgJ2Jpb2xhYicgfCAndGVsZXBvcnRlcic7XG4gICAgICAgIGdhbWVTdG9yZS5zYXZlRXhoaWJpdExvZyhleCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnc2V0LXRwLW1vZGUnOlxuICAgICAgICBnYW1lU3RvcmUuc2V0VGVsZXBvcnRlck1vZGUodGFyZ2V0LmRhdGFzZXQubW9kZSBhcyAnZGVzdHJ1Y3RpdmUnIHwgJ2NvcHknKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdydW4tdHAnOlxuICAgICAgICBnYW1lU3RvcmUucnVuVGVsZXBvcnRlclRlc3QoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdxdWljay1sb2NrJzpcbiAgICAgICAgZ2FtZVN0b3JlLnF1aWNrTG9ja0xvZ2Jvb2tEdXJpbmdPdXRhZ2UoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICd0ZXN0LW91dGFnZSc6XG4gICAgICAgIGdhbWVTdG9yZS5jbG9zZU1vZGFsKCk7XG4gICAgICAgIGdhbWVTdG9yZS50cmlnZ2VyUG93ZXJPdXRhZ2UoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdyZXBsYXktdHV0b3JpYWwnOlxuICAgICAgICBnYW1lU3RvcmUuY2xvc2VNb2RhbCgpO1xuICAgICAgICBnYW1lU3RvcmUub3BlbkN1c3RvbVdpemFyZCh7XG4gICAgICAgICAgaWQ6ICdyZXBsYXlfd2VsY29tZScsXG4gICAgICAgICAgZXllYnJvdzogJ011c2V1bSBHdWlkZScsXG4gICAgICAgICAgdGl0bGU6ICdIb3cgdG8gRXhwbG9yZSBQYXJhZG94IFNoaXB5YXJkJyxcbiAgICAgICAgICBib2R5OiAnVmlzaXQgRXhoaWJpdHMgMSwgMiwgYW5kIDMgb24gdGhlIGJsdWVwcmludCBmbG9vciB0byB0ZXN0IHRob3VnaHQgZXhwZXJpbWVudHMgYW5kIGxvZyB5b3VyIGZpbmRpbmdzIGluIHRoZSBJZGVudGl0eSBMb2dib29rLiBUaGVuIGhlYWQgdG8gRXhoaWJpdCA0IChQaGlsb3NvcGhlciBDb3VydHJvb20pIHRvIGRlYmF0ZSB1c2luZyB5b3VyIG5vdGVzIScsXG4gICAgICAgICAgZXhhbXBsZTogdGhpcy5pc0NvYXJzZVBvaW50ZXJcbiAgICAgICAgICAgID8gJ1RvdWNoIENvbnRyb2xzOiBUYXAgYW55d2hlcmUgb24gdGhlIGJsdWVwcmludCBmbG9vciB0byB3YWxrLCBvciB0YXAgYW4gZXhoaWJpdCB0YWJsZSBkaXJlY3RseSB0byBpbnNwZWN0IGl0LidcbiAgICAgICAgICAgIDogJ0NvbnRyb2xzOiBVc2UgV0FTRCAvIEFycm93IGtleXMgKG9yIGNsaWNrIGFueXdoZXJlIG9uIHRoZSBmbG9vcikgdG8gbW92ZSwgYW5kIHByZXNzIEUgb3IgY2xpY2sgYW4gZXhoaWJpdCB0byBpbnNwZWN0IGl0LicsXG4gICAgICAgIH0pO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2NvdXJ0LWV2aWRlbmNlJzpcbiAgICAgICAgZ2FtZVN0b3JlLnNlbGVjdENvdXJ0RXZpZGVuY2UodGFyZ2V0LmRhdGFzZXQuaWQgfHwgJycpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2NvdXJ0LXN0YW5jZSc6XG4gICAgICAgIGdhbWVTdG9yZS5zZWxlY3RDb3VydFN0YW5jZSh0YXJnZXQuZGF0YXNldC5pZCB8fCAnJyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnY291cnQtc3VibWl0JzpcbiAgICAgICAgZ2FtZVN0b3JlLnN1Ym1pdENvdXJ0Um91bmQoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdjb3VydC1uZXh0JzpcbiAgICAgICAgZ2FtZVN0b3JlLm5leHRDb3VydFJvdW5kKCk7XG4gICAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGVybShrZXk6IHN0cmluZywgdGV4dD86IHN0cmluZyk6IHN0cmluZyB7XG4gICAgY29uc3QgdCA9IEdMT1NTQVJZW2tleV07XG4gICAgcmV0dXJuIGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInRlcm0tbGlua1wiIGRhdGEtYWN0aW9uPVwic2hvdy10ZXJtXCIgZGF0YS10ZXJtPVwiJHtrZXl9XCI+JHt0ZXh0ID8/IHQ/LmxhYmVsID8/IGtleX08L2J1dHRvbj5gO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDcml0ZXJpYUJsb2NrKGV4aGliaXQ6ICdkcnlkb2NrJyB8ICdiaW9sYWInIHwgJ3RlbGVwb3J0ZXInLCBtYXBwaW5nOiBDcml0ZXJpYU1hcHBpbmcsIGxvZ2dlZDogYm9vbGVhbik6IHN0cmluZyB7XG4gICAgY29uc3Qga2V5czogQ3JpdGVyaW9uS2V5W10gPSBbJ21hdGVyaWFsJywgJ3BhdHRlcm4nLCAnbWVtb3J5J107XG4gICAgY29uc3QgY2FyZHMgPSBrZXlzXG4gICAgICAubWFwKChrKSA9PiB7XG4gICAgICAgIGNvbnN0IG1ldGEgPSBDUklURVJJT05fTUVUQVtrXTtcbiAgICAgICAgY29uc3QgdiA9IG1hcHBpbmdba107XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNyaXRlcmlvbi1jYXJkICR7diA/PyAnJ31cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjcml0ZXJpb24tdGl0bGVcIj5cbiAgICAgICAgICAgICAgJHt0aGlzLnJlbmRlclRlcm0obWV0YS5nbG9zc2FyeUtleSwgbWV0YS5sYWJlbCl9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDtjb2xvcjp2YXIoLS1pbmstbXV0ZWQpXCI+JHttZXRhLmhpbnR9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY3JpdGVyaW9uLXRvZ2dsZS1yb3dcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJ0b2dnbGUtY2hpcCAke3YgPT09ICdob2xkcycgPyAnc2VsZWN0ZWQtaG9sZHMnIDogJyd9XCJcbiAgICAgICAgICAgICAgICBkYXRhLWFjdGlvbj1cInNldC1jcml0ZXJpb25cIiBkYXRhLWV4aGliaXQ9XCIke2V4aGliaXR9XCIgZGF0YS1rZXk9XCIke2t9XCIgZGF0YS12YWw9XCJob2xkc1wiPlx1MjcxMyBIb2xkczwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInRvZ2dsZS1jaGlwICR7diA9PT0gJ2JyZWFrcycgPyAnc2VsZWN0ZWQtYnJlYWtzJyA6ICcnfVwiXG4gICAgICAgICAgICAgICAgZGF0YS1hY3Rpb249XCJzZXQtY3JpdGVyaW9uXCIgZGF0YS1leGhpYml0PVwiJHtleGhpYml0fVwiIGRhdGEta2V5PVwiJHtrfVwiIGRhdGEtdmFsPVwiYnJlYWtzXCI+XHUyNzE1IEJyZWFrczwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXdlaWdodDo3MDA7bWFyZ2luLWJvdHRvbTo4cHg7Zm9udC1zaXplOjE1cHg7XCI+XG4gICAgICAgICAgTWFwIElkZW50aXR5IENyaXRlcmlhIChUYXAgYW55IHVuZGVybGluZWQgdGVybSBmb3IgYSBwbGFpbi1FbmdsaXNoIGRlZmluaXRpb24pOlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNyaXRlcmlhLWdyaWRcIj4ke2NhcmRzfTwvZGl2PlxuICAgICAgICA8ZGl2IHN0eWxlPVwibWFyZ2luLXRvcDoxMnB4O2Rpc3BsYXk6ZmxleDtmbGV4LXdyYXA6d3JhcDtnYXA6MTBweDthbGlnbi1pdGVtczpjZW50ZXI7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47XCI+XG4gICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTNweDtjb2xvcjp2YXIoLS1pbmstbXV0ZWQpO1wiPlxuICAgICAgICAgICAgJHtsb2dnZWQgPyAnXHUyNzEzIExvZ2dlZCBpbiB5b3VyIElkZW50aXR5IExvZ2Jvb2shIFlvdSBjYW4gdXBkYXRlIG9yIGNsb3NlIGFueXRpbWUuJyA6ICdDaG9vc2UgSG9sZHMgb3IgQnJlYWtzIGZvciBhbGwgMyBjcml0ZXJpYSB0byByZWNvcmQgZXZpZGVuY2UuJ31cbiAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwic2F2ZS1sb2dcIiBkYXRhLWV4aGliaXQ9XCIke2V4aGliaXR9XCI+XG4gICAgICAgICAgICAke2xvZ2dlZCA/ICdVcGRhdGUgTG9nYm9vayBOb3RlJyA6ICdSZWNvcmQgaW4gSWRlbnRpdHkgTG9nYm9vayd9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRHJ5RG9ja01vZGFsKHN0OiBMYWJHYW1lU3RhdGUpOiBzdHJpbmcge1xuICAgIGNvbnN0IGRkID0gc3QuZHJ5ZG9jaztcbiAgICBjb25zdCByZXBsYWNlZENvdW50ID0gZGQucGxhbmtzUmVwbGFjZWQuZmlsdGVyKEJvb2xlYW4pLmxlbmd0aDtcbiAgICBjb25zdCBvYWtMZWZ0ID0gMTAgLSByZXBsYWNlZENvdW50O1xuICAgIGNvbnN0IGRpc2NhcmRBdmFpbGFibGUgPSByZXBsYWNlZENvdW50IC0gZGQuc2hpcEJQbGFua3M7XG5cbiAgICBjb25zdCBzaGlwQVBsYW5rcyA9IGRkLnBsYW5rc1JlcGxhY2VkXG4gICAgICAubWFwKFxuICAgICAgICAoaXNQaW5lLCBpKSA9PiBgXG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwbGFuay10aWxlICR7aXNQaW5lID8gJ3BpbmUnIDogJ29hayd9XCIgZGF0YS1hY3Rpb249XCJ0b2dnbGUtcGxhbmtcIiBkYXRhLWluZGV4PVwiJHtpfVwiPlxuICAgICAgICAgICAgPHNwYW4+IyR7aSArIDF9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTBweDtcIj4ke2lzUGluZSA/ICdQSU5FJyA6ICdPQUsnfTwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgYCxcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGNvbnN0IHNoaXBCUGxhbmtzID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogMTAgfSwgKF8sIGkpID0+IHtcbiAgICAgIGNvbnN0IGZpbGxlZCA9IGkgPCBkZC5zaGlwQlBsYW5rcztcbiAgICAgIHJldHVybiBgPGRpdiBjbGFzcz1cInBsYW5rLXRpbGUgJHtmaWxsZWQgPyAnb2FrJyA6ICdlbXB0eSd9XCI+JHtmaWxsZWQgPyBgIyR7aSArIDF9PGJyPjxzcGFuIHN0eWxlPVwiZm9udC1zaXplOjEwcHg7XCI+T0FLPC9zcGFuPmAgOiAnXHUyMDE0J308L2Rpdj5gO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtcGFuZWxcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIkV4aGliaXQgMTogRHJ5IERvY2tcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aDI+RXhoaWJpdCAxOiBEcnkgRG9jayBcdTIwMTQgJHt0aGlzLnJlbmRlclRlcm0oJ3NoaXBfb2ZfdGhlc2V1cycsICdTaGlwIG9mIFRoZXNldXMnKX08L2gyPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJtb2RhbC1jbG9zZVwiIGRhdGEtYWN0aW9uPVwiY2xvc2UtbW9kYWxcIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJsdWVwcmludC1zdGFnZVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLXJvd1wiIHN0eWxlPVwibWFyZ2luLWJvdHRvbToxMHB4O1wiPlxuICAgICAgICAgICAgICAgIDxzcGFuIHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTtjb2xvcjp2YXIoLS1ibHVlcHJpbnQtbGluZSk7Zm9udC1zaXplOjE0cHg7XCI+WUVBUiAke2RkLnllYXJ9IC8gMTA8L3NwYW4+XG4gICAgICAgICAgICAgICAgPGlucHV0IHR5cGU9XCJyYW5nZVwiIG1pbj1cIjBcIiBtYXg9XCIxMFwiIHZhbHVlPVwiJHtkZC55ZWFyfVwiIGRhdGEtc2xpZGVyPVwiZHJ5ZG9jay15ZWFyXCIgYXJpYS1sYWJlbD1cIlllYXJzIG9mIHBsYW5rIHJlcGxhY2VtZW50XCIgLz5cbiAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1hbWJlclwiIGRhdGEtYWN0aW9uPVwibmV4dC1wbGFua1wiICR7cmVwbGFjZWRDb3VudCA+PSAxMCA/ICdkaXNhYmxlZCcgOiAnJ30+XG4gICAgICAgICAgICAgICAgICBSZXBsYWNlIE5leHQgUGxhbmsgKCsxIFlyKVxuICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNoaXBzLWdyaWRcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2hpcC1iYXlcIj5cbiAgICAgICAgICAgICAgICAgIDxoMz5TaGlwIEEgKENvbnRpbnVvdXMgU2FpbGluZyBTaGlwKTwvaDM+XG4gICAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7Y29sb3I6I2NmZTdmNztcIj5cbiAgICAgICAgICAgICAgICAgICAgT3JpZ2luYWwgT2FrOiA8Yj4ke29ha0xlZnQgKiAxMH0lPC9iPiBcdTIwMjIgTmV3IFBpbmU6IDxiIHN0eWxlPVwiY29sb3I6dmFyKC0tcGluZSk7XCI+JHtyZXBsYWNlZENvdW50ICogMTB9JTwvYj5cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBsYW5rLWdyaWRcIj4ke3NoaXBBUGxhbmtzfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOiM5YWQ4Zjg7XCI+VGFwIGFueSBwbGFuayB0byBzd2FwIE9hayBcdTIxOTQgUGluZSE8L2Rpdj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2hpcC1iYXlcIj5cbiAgICAgICAgICAgICAgICAgIDxoMz5TaGlwIEIgKFJlYXNzZW1ibGVkIGZyb20gRGlzY2FyZCBQaWxlKTwvaDM+XG4gICAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7Y29sb3I6I2NmZTdmNztcIj5cbiAgICAgICAgICAgICAgICAgICAgRGlzY2FyZCBQaWxlIFdhaXRpbmc6IDxiPiR7ZGlzY2FyZEF2YWlsYWJsZX08L2I+IE9hayBwbGFua3MgXHUyMDIyIEFzc2VtYmxlZDogPGIgc3R5bGU9XCJjb2xvcjp2YXIoLS10ZWFsKTtcIj4ke2RkLnNoaXBCUGxhbmtzfS8xMDwvYj5cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBsYW5rLWdyaWRcIj4ke3NoaXBCUGxhbmtzfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtnYXA6OHB4O2ZsZXgtd3JhcDp3cmFwO1wiPlxuICAgICAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBkYXRhLWFjdGlvbj1cImFzc2VtYmxlLW9uZVwiICR7ZGlzY2FyZEF2YWlsYWJsZSA8PSAwID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAgICAgICAgICAgICArIEFkZCBEaXNjYXJkZWQgT2FrXG4gICAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1hbWJlclwiIGRhdGEtYWN0aW9uPVwiYXNzZW1ibGUtYWxsXCIgJHtkaXNjYXJkQXZhaWxhYmxlIDw9IDAgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgICAgICAgICAgIEFzc2VtYmxlIEFsbCAoJHtkaXNjYXJkQXZhaWxhYmxlfSlcbiAgICAgICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJtYXJnaW4tdG9wOjEwcHg7Zm9udC1zaXplOjEzcHg7Y29sb3I6I2Q2ZWRmOTtcIj5cbiAgICAgICAgICAgICAgICBDb250aW51aXR5IEN1ZTogV2hlbiBZZWFyID0gMTAgJiBTaGlwIEIgPSAxMC8xMCwgU2hpcCBBIGhhcyA8Yj4wJSBvcmlnaW5hbCB3b29kPC9iPiAobmV3IFBpbmUpIHdoaWxlIFNoaXAgQiBoYXMgPGI+MTAwJSBvcmlnaW5hbCBPYWs8L2I+IVxuICAgICAgICAgICAgICAgIERvZXMgJHt0aGlzLnJlbmRlclRlcm0oJ251bWVyaWNhbCcsICdOdW1lcmljYWwgSWRlbnRpdHknKX0gc3BsaXQ/XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAke3RoaXMucmVuZGVyQ3JpdGVyaWFCbG9jaygnZHJ5ZG9jaycsIGRkLm1hcHBpbmcsIGRkLmxvZ2dlZCl9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQmlvTGFiTW9kYWwoc3Q6IExhYkdhbWVTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3QgYmlvID0gc3QuYmlvbGFiO1xuICAgIGNvbnN0IG9yZ2FuQ2FyZHMgPSBPUkdBTlMubWFwKChvKSA9PiB7XG4gICAgICBjb25zdCBwY3QgPSBvLmlkID09PSAnYnJhaW4nID8gTWF0aC5taW4oMTIsIE1hdGgucm91bmQoYmlvLnllYXIgKiAxLjIpKSA6IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgoYmlvLnllYXIgLyBvLnllYXJzVG9SZXBsYWNlKSAqIDEwMCkpO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm9yZ2FuLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2ZvbnQtc2l6ZToxM3B4O2ZvbnQtd2VpZ2h0OjcwMDtcIj5cbiAgICAgICAgICAgIDxzcGFuPiR7by5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTtjb2xvcjp2YXIoLS10ZWFsKTtcIj4ke3BjdH0lIG5ldzwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjExcHg7Y29sb3I6I2I4ZDhlZTttYXJnaW4tdG9wOjJweDtcIj5UdXJub3ZlcjogJHtvLnR1cm5vdmVyVGV4dH08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItdHJhY2tcIj48ZGl2IGNsYXNzPVwibWV0ZXItZmlsbFwiIHN0eWxlPVwid2lkdGg6JHtwY3R9JVwiPjwvZGl2PjwvZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTFweDtjb2xvcjojZDZlZGY5O21hcmdpbi10b3A6NXB4O1wiPiR7by5ub3RlfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICBjb25zdCBvdmVyYWxsUmVwbGFjZWQgPSBNYXRoLm1pbig5NiwgTWF0aC5yb3VuZCgoYmlvLnllYXIgLyAxMCkgKiA5NCkpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtcGFuZWxcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIkV4aGliaXQgMjogQ2VsbCBSZWdlbmVyYXRpb24gTGFiXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgICAgPGgyPkV4aGliaXQgMjogQ2VsbCBSZWdlbmVyYXRpb24gTGFiPC9oMj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibW9kYWwtY2xvc2VcIiBkYXRhLWFjdGlvbj1cImNsb3NlLW1vZGFsXCIgYXJpYS1sYWJlbD1cIkNsb3NlXCI+XHUyNzE1PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJibHVlcHJpbnQtc3RhZ2VcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1yb3dcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7Y29sb3I6dmFyKC0tYmx1ZXByaW50LWxpbmUpO2ZvbnQtc2l6ZToxNHB4O1wiPlNBSUxPUiBBR0UgKyR7YmlvLnllYXJ9IFlSUzwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8aW5wdXQgdHlwZT1cInJhbmdlXCIgbWluPVwiMFwiIG1heD1cIjEwXCIgdmFsdWU9XCIke2Jpby55ZWFyfVwiIGRhdGEtc2xpZGVyPVwiYmlvbGFiLXllYXJcIiBhcmlhLWxhYmVsPVwiWWVhcnMgb2YgY2VsbHVsYXIgcmVnZW5lcmF0aW9uXCIgLz5cbiAgICAgICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7Y29sb3I6dmFyKC0tdGVhbCk7Zm9udC1zaXplOjEzcHg7XCI+fiR7b3ZlcmFsbFJlcGxhY2VkfSUgQm9keSBDZWxscyBOZXc8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2dhcDoxNHB4O2FsaWduLWl0ZW1zOmNlbnRlcjttYXJnaW4tdG9wOjEwcHg7ZmxleC13cmFwOndyYXA7XCI+XG4gICAgICAgICAgICAgICAgPHN2ZyB3aWR0aD1cIjc4XCIgaGVpZ2h0PVwiMTE4XCIgdmlld0JveD1cIjAgMCA4MCAxMjBcIiBhcmlhLWhpZGRlbj1cInRydWVcIiBzdHlsZT1cImZsZXgtc2hyaW5rOjA7XCI+XG4gICAgICAgICAgICAgICAgICA8Y2lyY2xlIGN4PVwiNDBcIiBjeT1cIjIwXCIgcj1cIjE0XCIgZmlsbD1cInJnYmEoNDYsMTk2LDE4MiwwLjI4KVwiIHN0cm9rZT1cIiMyZWM0YjZcIiBzdHJva2Utd2lkdGg9XCIyLjVcIi8+XG4gICAgICAgICAgICAgICAgICA8cmVjdCB4PVwiMjRcIiB5PVwiMzhcIiB3aWR0aD1cIjMyXCIgaGVpZ2h0PVwiNDRcIiByeD1cIjEyXCIgZmlsbD1cInJnYmEoMjMwLDE2Miw2MCwkezAuMiArIG92ZXJhbGxSZXBsYWNlZCAqIDAuMDA2fSlcIiBzdHJva2U9XCIjNGNjOWYwXCIgc3Ryb2tlLXdpZHRoPVwiMlwiLz5cbiAgICAgICAgICAgICAgICAgIDxsaW5lIHgxPVwiMjRcIiB5MT1cIjQ2XCIgeDI9XCIxMFwiIHkyPVwiNzRcIiBzdHJva2U9XCIjNGNjOWYwXCIgc3Ryb2tlLXdpZHRoPVwiNVwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIi8+XG4gICAgICAgICAgICAgICAgICA8bGluZSB4MT1cIjU2XCIgeTE9XCI0NlwiIHgyPVwiNzBcIiB5Mj1cIjc0XCIgc3Ryb2tlPVwiIzRjYzlmMFwiIHN0cm9rZS13aWR0aD1cIjVcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIvPlxuICAgICAgICAgICAgICAgICAgPGxpbmUgeDE9XCIzM1wiIHkxPVwiODJcIiB4Mj1cIjI5XCIgeTI9XCIxMTJcIiBzdHJva2U9XCIjNGNjOWYwXCIgc3Ryb2tlLXdpZHRoPVwiNlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIi8+XG4gICAgICAgICAgICAgICAgICA8bGluZSB4MT1cIjQ3XCIgeTE9XCI4MlwiIHgyPVwiNTFcIiB5Mj1cIjExMlwiIHN0cm9rZT1cIiM0Y2M5ZjBcIiBzdHJva2Utd2lkdGg9XCI2XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiLz5cbiAgICAgICAgICAgICAgICAgIDxjaXJjbGUgY3g9XCI0MFwiIGN5PVwiMjBcIiByPVwiNVwiIGZpbGw9XCIjMmVjNGI2XCIvPlxuICAgICAgICAgICAgICAgIDwvc3ZnPlxuICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmbGV4OjE7bWluLXdpZHRoOjIwMHB4O2ZvbnQtc2l6ZToxM3B4O2xpbmUtaGVpZ2h0OjEuNDU7Y29sb3I6I2Q2ZWRmOTtcIj5cbiAgICAgICAgICAgICAgICAgIDxiPkdsb3dpbmcgVGVhbCBUaHJlYWQ6PC9iPiBFdmVuIGFzIGJpbGxpb25zIG9mIHBoeXNpY2FsIGJvZHkgY2VsbHMgc3dhcCBvdXQgb3ZlciA3XHUyMDEzMTAgeWVhcnMsIHlvdXJcbiAgICAgICAgICAgICAgICAgICR7dGhpcy5yZW5kZXJUZXJtKCdwYXR0ZXJuJywgJ0Z1bmN0aW9uYWwgUGF0dGVybicpfSBhbmQgJHt0aGlzLnJlbmRlclRlcm0oJ21lbW9yeScsICdQc3ljaG9sb2dpY2FsIENvbnRpbnVpdHknKX0gc3RheSB1bmJyb2tlbiFcbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJvcmdhbnMtZ3JpZFwiPiR7b3JnYW5DYXJkc308L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgJHt0aGlzLnJlbmRlckNyaXRlcmlhQmxvY2soJ2Jpb2xhYicsIGJpby5tYXBwaW5nLCBiaW8ubG9nZ2VkKX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUZWxlcG9ydGVyTW9kYWwoc3Q6IExhYkdhbWVTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3QgdHAgPSBzdC50ZWxlcG9ydGVyO1xuICAgIGNvbnN0IHJhbiA9IHRwLmxhc3RSdW5Nb2RlICE9PSBudWxsO1xuICAgIGNvbnN0IGlzQ29weSA9IHRwLm1vZGUgPT09ICdjb3B5JztcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXBhbmVsXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJFeGhpYml0IDM6IFRlbGVwb3J0ZXIgYW5kIE1pbmQgVXBsb2FkIENoYW1iZXJcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aDI+RXhoaWJpdCAzOiBUZWxlcG9ydGVyICYgTWluZCBVcGxvYWQgQ2hhbWJlcjwvaDI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cIm1vZGFsLWNsb3NlXCIgZGF0YS1hY3Rpb249XCJjbG9zZS1tb2RhbFwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmx1ZXByaW50LXN0YWdlXCI+XG4gICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7ZmxleC13cmFwOndyYXA7Z2FwOjhweDthbGlnbi1pdGVtczpjZW50ZXI7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47XCI+XG4gICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtnYXA6OHB4O2ZsZXgtd3JhcDp3cmFwO1wiPlxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCIkeyFpc0NvcHkgPyAnYnRuLWFtYmVyJyA6ICdidG4tc2Vjb25kYXJ5J31cIiBkYXRhLWFjdGlvbj1cInNldC10cC1tb2RlXCIgZGF0YS1tb2RlPVwiZGVzdHJ1Y3RpdmVcIj5cbiAgICAgICAgICAgICAgICAgICAgTW9kZSBBOiBEZXN0cnVjdGl2ZSBUZWxlcG9ydGVyXG4gICAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiJHtpc0NvcHkgPyAnYnRuLWFtYmVyJyA6ICdidG4tc2Vjb25kYXJ5J31cIiBkYXRhLWFjdGlvbj1cInNldC10cC1tb2RlXCIgZGF0YS1tb2RlPVwiY29weVwiPlxuICAgICAgICAgICAgICAgICAgICBNb2RlIEI6IE5vbi1EZXN0cnVjdGl2ZSBDb3B5XG4gICAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgZGF0YS1hY3Rpb249XCJydW4tdHBcIj5cdTI2QTEgUnVuIENoYW1iZXIgVGVzdDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGVsZXBvcnRlci1wb2RzXCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBvZC1ib3ggJHtyYW4gJiYgIWlzQ29weSA/ICdkaXNzb2x2ZWQnIDogJ2FjdGl2ZS1wb2QnfVwiPlxuICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7Zm9udC1zaXplOjEycHg7Y29sb3I6dmFyKC0tYmx1ZXByaW50LWxpbmUpO1wiPlBPRCAxIFx1MjAyMiBFQVJUSCBMQUI8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MThweDtmb250LXdlaWdodDo3MDA7bWFyZ2luOjZweCAwO1wiPlxuICAgICAgICAgICAgICAgICAgICAke3JhbiAmJiAhaXNDb3B5ID8gJ0Rpc2Fzc2VtYmxlZCAoMCBBdG9tcyknIDogJ09yaWdpbmFsIEV4cGxvcmVyJ31cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOiNjZmU3Zjc7XCI+XG4gICAgICAgICAgICAgICAgICAgICR7cmFuICYmICFpc0NvcHkgPyAnUGh5c2ljYWwgYm9keSBzY2FubmVkICYgZGlzbWFudGxlZC4nIDogJ09yaWdpbmFsIGJvZHkgKyBtZW1vcmllcyBpbnRhY3QuJ31cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cInRleHQtYWxpZ246Y2VudGVyO2ZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7Zm9udC1zaXplOjEycHg7Y29sb3I6dmFyKC0tdGVhbCk7XCI+XG4gICAgICAgICAgICAgICAgICAke3JhbiA/IChpc0NvcHkgPyAnXHUyNTUwXHUyNTUwIENPUFkgQlJBTkNIIFx1MjU1MFx1MjU1MFx1MjVCNicgOiAnXHUyNTAwXHUyNTAwIEJMVUVQUklOVCBCRUFNIFx1MjUwMFx1MjUwMFx1MjVCNicpIDogJ1JFQURZIFRPIFNDQU4nfVxuICAgICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBvZC1ib3ggJHtyYW4gPyAnYWN0aXZlLXBvZCcgOiAnJ31cIj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LW1vbm8pO2ZvbnQtc2l6ZToxMnB4O2NvbG9yOnZhcigtLWJsdWVwcmludC1saW5lKTtcIj5QT0QgMiBcdTIwMjIgTUFSUyAvIENMT1VEPC9kaXY+XG4gICAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjE4cHg7Zm9udC13ZWlnaHQ6NzAwO21hcmdpbjo2cHggMDtcIj5cbiAgICAgICAgICAgICAgICAgICAgJHtyYW4gPyAoaXNDb3B5ID8gJ0V4cGxvcmVyIENvcHkgIzInIDogJ1JlY29uc3RydWN0ZWQgRXhwbG9yZXInKSA6ICdFbXB0eSBSZWNlaXZlciBQb2QnfVxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7Y29sb3I6I2NmZTdmNztcIj5cbiAgICAgICAgICAgICAgICAgICAgJHtyYW4gPyAnQnJhbmQtbmV3IGF0b21zIC8gZGlnaXRhbCBzaWxpY29uLCAxMDAlIG1hdGNoaW5nIG1lbW9yaWVzIScgOiAnUHJlc3MgUnVuIENoYW1iZXIgVGVzdCB0byB0cmFuc21pdC4nfVxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTNweDtsaW5lLWhlaWdodDoxLjQ1O2NvbG9yOiNkNmVkZjk7XCI+XG4gICAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICAgIHJhbiAmJiBpc0NvcHlcbiAgICAgICAgICAgICAgICAgICAgPyBgPGI+QnJhbmNoaW5nIFBhcmFkb3ghPC9iPiBOb3cgVFdPIGV4cGxvcmVycyB3YWxrIG91dCBvZiB0aGUgcG9kcyB3aXRoIGlkZW50aWNhbCBjaGlsZGhvb2QgbWVtb3JpZXMuIFRoZXkgc2hhcmUgJHt0aGlzLnJlbmRlclRlcm0oJ251bWVyaWNhbCcsICdRdWFsaXRhdGl2ZSBJZGVudGl0eScpfSwgYnV0IE9ORSBwZXJzb24gY2Fubm90IG51bWVyaWNhbGx5IGJlIFRXTyBwZW9wbGUhYFxuICAgICAgICAgICAgICAgICAgICA6IGA8Yj5UZXN0IEJvdGggTW9kZXM6PC9iPiBOb3RpY2UgaG93IFBoeXNpY2FsIFN0dWZmIGlzIG5ldmVyIG1vdmVkXHUyMDE0b25seSB0aGUgaW5mb3JtYXRpb24gcGF0dGVybiBhbmQgbWVtb3J5IGJsdWVwcmludCBhcmUgdHJhbnNtaXR0ZWQhYFxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICR7dGhpcy5yZW5kZXJDcml0ZXJpYUJsb2NrKCd0ZWxlcG9ydGVyJywgdHAubWFwcGluZywgdHAubG9nZ2VkKX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDb3VydHJvb21Nb2RhbChzdDogTGFiR2FtZVN0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBjciA9IHN0LmNvdXJ0cm9vbTtcblxuICAgIGlmIChzdC5sb2dib29rLmxlbmd0aCA9PT0gMCkge1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXBhbmVsXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJQaGlsb3NvcGhlciBDb3VydHJvb21cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgICAgPGgyPkV4aGliaXQgNDogUGhpbG9zb3BoZXIgQ291cnRyb29tPC9oMj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJtb2RhbC1jbG9zZVwiIGRhdGEtYWN0aW9uPVwiY2xvc2UtbW9kYWxcIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIiBzdHlsZT1cInRleHQtYWxpZ246Y2VudGVyO3BhZGRpbmc6MjhweCAyMHB4O1wiPlxuICAgICAgICAgICAgICA8aDMgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LWRpc3BsYXkpO21hcmdpbjowIDAgOHB4O1wiPkdhdGhlciBMb2dib29rIEV2aWRlbmNlIEZpcnN0ITwvaDM+XG4gICAgICAgICAgICAgIDxwIHN0eWxlPVwibWF4LXdpZHRoOjQ2MHB4O21hcmdpbjowIGF1dG8gMThweDtsaW5lLWhlaWdodDoxLjU7XCI+XG4gICAgICAgICAgICAgICAgQmVmb3JlIGRlYmF0aW5nIHRoZSB0aHJlZSBwaGlsb3NvcGhlcnMsIHZpc2l0IGF0IGxlYXN0IG9uZSBleGhpYml0IChpZGVhbGx5IGFsbCAzOiBEcnkgRG9jaywgQ2VsbCBMYWIsIGFuZCBUZWxlcG9ydGVyKSBhbmQgcmVjb3JkIHlvdXIgZmluZGluZ3MgaW4geW91ciA8Yj5JZGVudGl0eSBMb2dib29rPC9iPiFcbiAgICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgZGF0YS1hY3Rpb249XCJjbG9zZS1tb2RhbFwiPlJldHVybiB0byBNdXNldW0gRmxvb3I8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgaWYgKGNyLmNvbXBsZXRlZCkge1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXBhbmVsXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJNYXN0ZXIgTWV0YXBoeXNpY2lhbiBDZXJ0aWZpY2F0ZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgICAgICA8aDI+XHVEODNDXHVERjkzIE1hc3RlciBNZXRhcGh5c2ljaWFuIENlcnRpZmljYXRlPC9oMj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJtb2RhbC1jbG9zZVwiIGRhdGEtYWN0aW9uPVwiY2xvc2UtbW9kYWxcIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIiBzdHlsZT1cInRleHQtYWxpZ246Y2VudGVyO1wiPlxuICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiYmFja2dyb3VuZDojZmZmYWYwO2JvcmRlcjozcHggZG91YmxlIHZhcigtLWJyYXNzKTtib3JkZXItcmFkaXVzOjE0cHg7cGFkZGluZzoyMHB4O1wiPlxuICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LW1vbm8pO2ZvbnQtc2l6ZToxMnB4O2NvbG9yOnZhcigtLXRlYWwtZGFyayk7bGV0dGVyLXNwYWNpbmc6MC4wOGVtO1wiPlBBUkFET1ggU0hJUFlBUkQgXHUyMDIyIEhPTk9SIFJPTEw8L2Rpdj5cbiAgICAgICAgICAgICAgICA8aDMgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LWRpc3BsYXkpO2ZvbnQtc2l6ZToyOHB4O21hcmdpbjo2cHggMCA4cHg7XCI+Q2FzZSBDbG9zZWQsIE1ldGFwaHlzaWNzIEV4cGxvcmVyITwvaDM+XG4gICAgICAgICAgICAgICAgPHAgc3R5bGU9XCJmb250LXNpemU6MTVweDtsaW5lLWhlaWdodDoxLjU7bWF4LXdpZHRoOjU0MHB4O21hcmdpbjowIGF1dG8gMTRweDtcIj5cbiAgICAgICAgICAgICAgICAgIFlvdSBpbnZlc3RpZ2F0ZWQgdGhlIFNoaXAgb2YgVGhlc2V1cywgMTAteWVhciBDZWxsdWxhciBSZWdlbmVyYXRpb24sIGFuZCBNaW5kLVVwbG9hZCBCcmFuY2hpbmcsIHN1cnZpdmVkIG11c2V1bSBwb3dlciBvdXRhZ2VzLCBhbmQgZGVmZW5kZWQgeW91ciBjb25jbHVzaW9ucyBpbiB0aGUgUGhpbG9zb3BoZXIgQ291cnRyb29tIVxuICAgICAgICAgICAgICAgIDwvcD5cbiAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpjZW50ZXI7Z2FwOjE0cHg7ZmxleC13cmFwOndyYXA7bWFyZ2luLWJvdHRvbToxNHB4O1wiPlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOnZhcigtLW5hdnktbWlkKTtcIj5JbnNpZ2h0IFNjb3JlOiA8c3BhbiBjbGFzcz1cImh1ZC1tb25vXCI+JHtzdC5zY29yZX08L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIiBzdHlsZT1cImJhY2tncm91bmQ6dmFyKC0tbmF2eS1taWQpO1wiPkV2aWRlbmNlIExvZ2dlZDogPHNwYW4gY2xhc3M9XCJodWQtbW9ub1wiPiR7c3QubG9nYm9vay5sZW5ndGh9LzM8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIiBzdHlsZT1cImJhY2tncm91bmQ6dmFyKC0tbmF2eS1taWQpO1wiPkJyZWFrZXJzIFJlc3RvcmVkOiA8c3BhbiBjbGFzcz1cImh1ZC1tb25vXCI+JHtzdC5vdXRhZ2Uub3V0YWdlc1Jlc29sdmVkfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwidGV4dC1hbGlnbjpsZWZ0O2JhY2tncm91bmQ6cmdiYSgxOSw0NCw3NCwwLjA2KTtib3JkZXItcmFkaXVzOjEwcHg7cGFkZGluZzoxMnB4O2ZvbnQtc2l6ZToxM3B4O1wiPlxuICAgICAgICAgICAgICAgICAgPGI+WW91ciBDb3VydHJvb20gUGhpbG9zb3BoeSBTdGFuY2VzOjwvYj5cbiAgICAgICAgICAgICAgICAgIDx1bCBzdHlsZT1cIm1hcmdpbjo2cHggMCAwO3BhZGRpbmctbGVmdDoyMHB4O1wiPlxuICAgICAgICAgICAgICAgICAgICAke2NyLmNob3NlblN0YW5jZXMubWFwKChzKSA9PiBgPGxpPiR7c308L2xpPmApLmpvaW4oJycpfVxuICAgICAgICAgICAgICAgICAgPC91bD5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJidG4tcm93XCI+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwiY2xvc2UtbW9kYWxcIj5LZWVwIEV4cGxvcmluZyBNdXNldW08L2J1dHRvbj5cbiAgICAgICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBkYXRhLWFjdGlvbj1cIm5ldy1nYW1lXCI+U3RhcnQgTmV3IEV4cGVkaXRpb248L2J1dHRvbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGNvbnN0IHJvdW5kID0gQ09VUlRfUk9VTkRTW2NyLnJvdW5kSW5kZXhdO1xuICAgIGNvbnN0IGV2aWRlbmNlQ2FyZHMgPSBzdC5sb2dib29rXG4gICAgICAubWFwKFxuICAgICAgICAoZW50cnkpID0+IGBcbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImV2aWRlbmNlLWNhcmQgJHtjci5zZWxlY3RlZEV2aWRlbmNlSWQgPT09IGVudHJ5LmlkID8gJ3NlbGVjdGVkJyA6ICcnfVwiXG4gICAgICAgICAgICBkYXRhLWFjdGlvbj1cImNvdXJ0LWV2aWRlbmNlXCIgZGF0YS1pZD1cIiR7ZW50cnkuaWR9XCIgJHtjci5yb3VuZFN1Ym1pdHRlZCA/ICdkaXNhYmxlZCcgOiAnJ30+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibG9nLW1ldGFcIj4ke2VudHJ5LnRpbWVzdGFtcH08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXdlaWdodDo3MDA7Zm9udC1zaXplOjE0cHg7bWFyZ2luLWJvdHRvbTo0cHg7XCI+JHtlbnRyeS50aXRsZX08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDtjb2xvcjp2YXIoLS1pbmstbXV0ZWQpO2xpbmUtaGVpZ2h0OjEuMzU7XCI+JHtlbnRyeS5zdW1tYXJ5fTwvZGl2PlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICBgLFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3Qgc3RhbmNlQnV0dG9ucyA9IHJvdW5kLnN0YW5jZXNcbiAgICAgIC5tYXAoXG4gICAgICAgIChzKSA9PiBgXG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJldmlkZW5jZS1jYXJkICR7Y3Iuc2VsZWN0ZWRTdGFuY2UgPT09IHMuaWQgPyAnc2VsZWN0ZWQnIDogJyd9XCJcbiAgICAgICAgICAgIGRhdGEtYWN0aW9uPVwiY291cnQtc3RhbmNlXCIgZGF0YS1pZD1cIiR7cy5pZH1cIiAke2NyLnJvdW5kU3VibWl0dGVkID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXdlaWdodDo3MDA7Zm9udC1zaXplOjE0cHg7bWFyZ2luLWJvdHRvbTozcHg7XCI+XHUyNjk2XHVGRTBGICR7cy5sYWJlbH08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDtjb2xvcjp2YXIoLS1pbmstbXV0ZWQpO2xpbmUtaGVpZ2h0OjEuMzU7XCI+JHtzLmRldGFpbH08L2Rpdj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgYCxcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXBhbmVsXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJQaGlsb3NvcGhlciBDb3VydHJvb20gRGViYXRlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgICAgPGgyPlBoaWxvc29waGVyIENvdXJ0cm9vbSBcdTIwMjIgUm91bmQgJHtjci5yb3VuZEluZGV4ICsgMX0gb2YgJHtDT1VSVF9ST1VORFMubGVuZ3RofTwvaDI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cIm1vZGFsLWNsb3NlXCIgZGF0YS1hY3Rpb249XCJjbG9zZS1tb2RhbFwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY291cnQtaGVhZGVyLWNhcmRcIj5cbiAgICAgICAgICAgICAgPGltZyBjbGFzcz1cImNvdXJ0LXBvcnRyYWl0XCIgc3JjPVwiJHtyb3VuZC5wb3J0cmFpdFBhdGh9XCIgYWx0PVwiJHtyb3VuZC5waGlsb3NvcGhlck5hbWV9XCIgLz5cbiAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTtmb250LXNpemU6MTFweDtjb2xvcjp2YXIoLS1hbWJlcik7dGV4dC10cmFuc2Zvcm06dXBwZXJjYXNlO1wiPlxuICAgICAgICAgICAgICAgICAgJHtyb3VuZC5waGlsb3NvcGhlck5hbWV9IFx1MjAyMiAke3JvdW5kLnBoaWxvc29waGVyUm9sZX1cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjE1cHg7bGluZS1oZWlnaHQ6MS40NTttYXJnaW4tdG9wOjRweDtcIj4ke3JvdW5kLmNsYWltfTwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC13ZWlnaHQ6NzAwO2ZvbnQtc2l6ZToxNHB4O21hcmdpbi1ib3R0b206NnB4O1wiPlN0ZXAgMTogQ2l0ZSBhIENocm9ub2xvZ2ljYWwgTG9nYm9vayBOb3RlIGFzIEV2aWRlbmNlOjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXZpZGVuY2UtbGlzdFwiPiR7ZXZpZGVuY2VDYXJkc308L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC13ZWlnaHQ6NzAwO2ZvbnQtc2l6ZToxNHB4O21hcmdpbi1ib3R0b206NnB4O1wiPlN0ZXAgMjogQ2hvb3NlIFlvdXIgUGhpbG9zb3BoaWNhbCBEZWZlbnNlOjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXZpZGVuY2UtbGlzdFwiPiR7c3RhbmNlQnV0dG9uc308L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBjci5yb3VuZFN1Ym1pdHRlZFxuICAgICAgICAgICAgICAgID8gYFxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJveFwiPlxuICAgICAgICAgICAgICAgICAgICA8Yj5cdTI2OTZcdUZFMEYgQ291cnRyb29tIFJ1bGluZzo8L2I+ICR7Y3Iucm91bmRGZWVkYmFja31cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJ0bi1yb3dcIj5cbiAgICAgICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwiY291cnQtbmV4dFwiPlxuICAgICAgICAgICAgICAgICAgICAgICR7Y3Iucm91bmRJbmRleCArIDEgPCBDT1VSVF9ST1VORFMubGVuZ3RoID8gJ05leHQgRGViYXRlIFJvdW5kIFx1MjE5MicgOiAnUmVjZWl2ZSBNZXRhcGh5c2ljaWFuIENlcnRpZmljYXRlIFx1RDgzQ1x1REY5Myd9XG4gICAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgYFxuICAgICAgICAgICAgICAgIDogYFxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJ0bi1yb3dcIj5cbiAgICAgICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwiY291cnQtc3VibWl0XCI+UHJlc2VudCBFdmlkZW5jZSAmIERlZmVuZCBcdTI2OTZcdUZFMEY8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIGBcbiAgICAgICAgICAgIH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJMb2dib29rTW9kYWwoc3Q6IExhYkdhbWVTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3QgZW50cmllc0h0bWwgPVxuICAgICAgc3QubG9nYm9vay5sZW5ndGggPT09IDBcbiAgICAgICAgPyBgPGRpdiBzdHlsZT1cInRleHQtYWxpZ246Y2VudGVyO3BhZGRpbmc6MjRweDtjb2xvcjp2YXIoLS1pbmstbXV0ZWQpO1wiPlxuICAgICAgICAgICAgWW91ciBJZGVudGl0eSBMb2dib29rIGlzIGVtcHR5ISBWaXNpdCBFeGhpYml0IDEgKERyeSBEb2NrKSwgRXhoaWJpdCAyIChDZWxsIExhYiksIG9yIEV4aGliaXQgMyAoVGVsZXBvcnRlcikgdG8gcmVjb3JkIHlvdXIgZmlyc3Qgb2JzZXJ2YXRpb24uXG4gICAgICAgICAgPC9kaXY+YFxuICAgICAgICA6IHN0LmxvZ2Jvb2tcbiAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgIChlKSA9PiBgXG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1lbnRyeVwiPlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1tZXRhXCI+JHtlLnRpbWVzdGFtcH0gXHUyMDIyIEFSQ0hJVkVEIEVWSURFTkNFPC9kaXY+XG4gICAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC13ZWlnaHQ6NzAwO2ZvbnQtc2l6ZToxNnB4O21hcmdpbi1ib3R0b206NHB4O1wiPiR7ZS50aXRsZX08L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTRweDtsaW5lLWhlaWdodDoxLjQ1O21hcmdpbi1ib3R0b206NnB4O1wiPiR7ZS5zdW1tYXJ5fTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtmbGV4LXdyYXA6d3JhcDtnYXA6NnB4O2ZvbnQtc2l6ZToxMnB4O21hcmdpbi1ib3R0b206NnB4O1wiPlxuICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRpdGxlLXBpbGxcIj5QaHlzaWNhbCBTdHVmZjogPGI+JHtlLmNyaXRlcmlhLm1hdGVyaWFsPy50b1VwcGVyQ2FzZSgpfTwvYj48L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGl0bGUtcGlsbFwiPkZ1bmN0aW9uYWwgUGF0dGVybjogPGI+JHtlLmNyaXRlcmlhLnBhdHRlcm4/LnRvVXBwZXJDYXNlKCl9PC9iPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0aXRsZS1waWxsXCI+TWVtb3J5OiA8Yj4ke2UuY3JpdGVyaWEubWVtb3J5Py50b1VwcGVyQ2FzZSgpfTwvYj48L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDtjb2xvcjp2YXIoLS10ZWFsLWRhcmspO1wiPjxiPlJlYWwtV29ybGQgTGluazo8L2I+ICR7ZS5yZWFsV29ybGRMaW5rfTwvZGl2PlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICBgLFxuICAgICAgICAgICAgKVxuICAgICAgICAgICAgLmpvaW4oJycpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtcGFuZWxcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIklkZW50aXR5IExvZ2Jvb2tcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aDI+XHVEODNEXHVEQ0QzIENocm9ub2xvZ2ljYWwgSWRlbnRpdHkgTG9nYm9vayAoJHtzdC5sb2dib29rLmxlbmd0aH0vMyk8L2gyPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJtb2RhbC1jbG9zZVwiIGRhdGEtYWN0aW9uPVwiY2xvc2UtbW9kYWxcIiBhcmlhLWxhYmVsPVwiQ2xvc2VcIj5cdTI3MTU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxNHB4O2NvbG9yOnZhcigtLWluay1tdXRlZCk7XCI+XG4gICAgICAgICAgICAgIE5vdGVzIGxvZ2dlZCBoZXJlIGFyZSBzYWZlbHkgYXJjaGl2ZWQgZm9yIHRoZSBQaGlsb3NvcGhlciBDb3VydHJvb20gRGViYXRlLlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAke2VudHJpZXNIdG1sfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckdsb3NzYXJ5TW9kYWwoKTogc3RyaW5nIHtcbiAgICBjb25zdCBpdGVtcyA9IE9iamVjdC52YWx1ZXMoR0xPU1NBUlkpXG4gICAgICAubWFwKFxuICAgICAgICAoZykgPT4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb2ctZW50cnlcIiBzdHlsZT1cImJvcmRlci1sZWZ0LWNvbG9yOnZhcigtLWJyYXNzKTtcIj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXdlaWdodDo3MDA7Zm9udC1zaXplOjE2cHg7bWFyZ2luLWJvdHRvbTo0cHg7XCI+JHtnLmxhYmVsfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxNHB4O2xpbmUtaGVpZ2h0OjEuNDU7bWFyZ2luLWJvdHRvbTo2cHg7XCI+JHtnLnBsYWluRXhwbGFuYXRpb259PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEzcHg7Y29sb3I6dmFyKC0taW5rLW11dGVkKTtcIj48Yj5FdmVyeWRheSBFeGFtcGxlOjwvYj4gJHtnLnJlYWxXb3JsZEV4YW1wbGV9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGAsXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG5cbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1wYW5lbFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLWxhYmVsPVwiUGhpbG9zb3BoeSBHdWlkZSBhbmQgR2xvc3NhcnlcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aDI+XHVEODNFXHVEREVEIEZpZWxkIEd1aWRlICYgUGxhaW4tRW5nbGlzaCBHbG9zc2FyeTwvaDI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cIm1vZGFsLWNsb3NlXCIgZGF0YS1hY3Rpb249XCJjbG9zZS1tb2RhbFwiIGFyaWEtbGFiZWw9XCJDbG9zZVwiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYnRuLXJvd1wiIHN0eWxlPVwianVzdGlmeS1jb250ZW50OmZsZXgtc3RhcnQ7XCI+XG4gICAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGRhdGEtYWN0aW9uPVwicmVwbGF5LXR1dG9yaWFsXCI+UmVwbGF5IFdlbGNvbWUgR3VpZGU8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tYW1iZXJcIiBkYXRhLWFjdGlvbj1cInRlc3Qtb3V0YWdlXCI+XHUyNkExIFJ1biBQcmFjdGljZSBQb3dlciBPdXRhZ2UgRHJpbGw8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgJHtpdGVtc31cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRPYmplY3RpdmVUZXh0KHN0OiBMYWJHYW1lU3RhdGUpOiBzdHJpbmcge1xuICAgIGlmIChzdC5vdXRhZ2UuYWN0aXZlKSB7XG4gICAgICBjb25zdCBsZWZ0ID0gc3Qub3V0YWdlLnN3aXRjaGVzRml4ZWQuZmlsdGVyKCh2KSA9PiAhdikubGVuZ3RoO1xuICAgICAgcmV0dXJuIGBFTUVSR0VOQ1kgT1VUQUdFISBGbGlwICR7bGVmdH0gZmxhc2hpbmcgcmVkIGJyZWFrZXIke2xlZnQgPiAxID8gJ3MnIDogJyd9IGFyb3VuZCB0aGUgaGFsbCFgO1xuICAgIH1cbiAgICBpZiAoIXN0LmRyeWRvY2subG9nZ2VkKSB7XG4gICAgICByZXR1cm4gdGhpcy5pc0NvYXJzZVBvaW50ZXJcbiAgICAgICAgPyAnVGFwIEV4aGliaXQgMSAoRHJ5IERvY2spIHRvIHRlc3QgdGhlIFNoaXAgb2YgVGhlc2V1cyAmIGxvZyB5b3VyIGZpcnN0IG5vdGUuJ1xuICAgICAgICA6ICdXYWxrIChXQVNEIC8gQ2xpY2spIHRvIEV4aGliaXQgMSAoRHJ5IERvY2spIHRvIHRlc3QgdGhlIFNoaXAgb2YgVGhlc2V1cy4nO1xuICAgIH1cbiAgICBpZiAoIXN0LmJpb2xhYi5sb2dnZWQpIHtcbiAgICAgIHJldHVybiAnVmlzaXQgRXhoaWJpdCAyIChDZWxsIExhYikgdG8gdGVzdCAxMC15ZWFyIGh1bWFuIGNlbGwgcmVnZW5lcmF0aW9uLic7XG4gICAgfVxuICAgIGlmICghc3QudGVsZXBvcnRlci5sb2dnZWQpIHtcbiAgICAgIHJldHVybiAnVmlzaXQgRXhoaWJpdCAzIChUZWxlcG9ydGVyKSB0byBjb21wYXJlIGRlc3RydWN0aXZlIHVwbG9hZCB2cy4gY29weSBicmFuY2hpbmcuJztcbiAgICB9XG4gICAgaWYgKCFzdC5jb3VydHJvb20uY29tcGxldGVkKSB7XG4gICAgICByZXR1cm4gJ0FsbCAzIGV4aGliaXRzIGxvZ2dlZCEgSGVhZCB0byBFeGhpYml0IDQgKFBoaWxvc29waGVyIENvdXJ0cm9vbSkgdG8gZGViYXRlISc7XG4gICAgfVxuICAgIHJldHVybiAnTWFzdGVyIE1ldGFwaHlzaWNpYW4hIFJldmlzaXQgYW55IGV4aGliaXQgb3IgdGVzdCBhIHByYWN0aWNlIGJyZWFrZXIgZHJpbGwuJztcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3Qgc3QgPSBnYW1lU3RvcmUuc3RhdGU7XG5cbiAgICBpZiAoc3Quc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBjb25zdCBoYXNQcm9ncmVzcyA9IHN0LmxvZ2Jvb2subGVuZ3RoID4gMCB8fCBzdC5zY29yZSA+IDA7XG4gICAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtb3ZlcmxheVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYmFkZ2VcIj5LXHUyMDEzMTIgUGhpbG9zb3BoeSAmIFNjaWVuY2UgUHV6emxlIExhYjwvZGl2PlxuICAgICAgICAgICAgPGgxPlBhcmFkb3ggU2hpcHlhcmQ8L2gxPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJ0aXRsZVwiPlxuICAgICAgICAgICAgICBSZXBsYWNlIGV2ZXJ5IHdvb2RlbiBwbGFuayBvZiBhIHNoaXAgb25lIGJ5IG9uZVx1MjAxNGlzIGl0IHN0aWxsIHRoZSBzYW1lIHNoaXA/XG4gICAgICAgICAgICAgIEV4cGxvcmUgaWRlbnRpdHkgYWNyb3NzIHdvb2RlbiBzaGlwcywgcmVnZW5lcmF0aW5nIGh1bWFuIGNlbGxzLCBhbmQgZGlnaXRhbCBtaW5kIHVwbG9hZHMhXG4gICAgICAgICAgICA8L3A+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGlsbHNcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0aXRsZS1waWxsXCI+XHUyNjkzIFNoaXAgb2YgVGhlc2V1cyBEcnkgRG9jazwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0aXRsZS1waWxsXCI+XHVEODNFXHVEREVDIDEwLVllYXIgQ2VsbCBMYWI8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGl0bGUtcGlsbFwiPlx1MjZBMSBUZWxlcG9ydGVyIENvcHkgUGFyYWRveDwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0aXRsZS1waWxsXCI+XHUyNjk2XHVGRTBGIFBoaWxvc29waGVyIENvdXJ0cm9vbTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJ0bi1yb3dcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwic3RhcnQtZ2FtZVwiPlxuICAgICAgICAgICAgICAgICR7aGFzUHJvZ3Jlc3MgPyAnQ29udGludWUgRXhwZWRpdGlvbicgOiAnU3RhcnQgRXhwZWRpdGlvbid9XG4gICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICAke2hhc1Byb2dyZXNzID8gJzxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGRhdGEtYWN0aW9uPVwibmV3LWdhbWVcIj5OZXcgRXhwZWRpdGlvbjwvYnV0dG9uPicgOiAnJ31cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgbGV0IG1vZGFsSHRtbCA9ICcnO1xuICAgIGlmIChzdC5hY3RpdmVNb2RhbCA9PT0gJ2RyeWRvY2snKSBtb2RhbEh0bWwgPSB0aGlzLnJlbmRlckRyeURvY2tNb2RhbChzdCk7XG4gICAgZWxzZSBpZiAoc3QuYWN0aXZlTW9kYWwgPT09ICdiaW9sYWInKSBtb2RhbEh0bWwgPSB0aGlzLnJlbmRlckJpb0xhYk1vZGFsKHN0KTtcbiAgICBlbHNlIGlmIChzdC5hY3RpdmVNb2RhbCA9PT0gJ3RlbGVwb3J0ZXInKSBtb2RhbEh0bWwgPSB0aGlzLnJlbmRlclRlbGVwb3J0ZXJNb2RhbChzdCk7XG4gICAgZWxzZSBpZiAoc3QuYWN0aXZlTW9kYWwgPT09ICdjb3VydHJvb20nKSBtb2RhbEh0bWwgPSB0aGlzLnJlbmRlckNvdXJ0cm9vbU1vZGFsKHN0KTtcbiAgICBlbHNlIGlmIChzdC5hY3RpdmVNb2RhbCA9PT0gJ2xvZ2Jvb2snKSBtb2RhbEh0bWwgPSB0aGlzLnJlbmRlckxvZ2Jvb2tNb2RhbChzdCk7XG4gICAgZWxzZSBpZiAoc3QuYWN0aXZlTW9kYWwgPT09ICdnbG9zc2FyeScpIG1vZGFsSHRtbCA9IHRoaXMucmVuZGVyR2xvc3NhcnlNb2RhbCgpO1xuXG4gICAgY29uc3Qgd2l6YXJkSHRtbCA9IHN0LmFjdGl2ZVdpemFyZFxuICAgICAgPyBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ3aXphcmQtYmFja2Ryb3BcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwid2l6YXJkLWNhcmRcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1sYWJlbD1cIiR7c3QuYWN0aXZlV2l6YXJkLnRpdGxlfVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIndpemFyZC1leWVicm93XCI+JHtzdC5hY3RpdmVXaXphcmQuZXllYnJvd308L2Rpdj5cbiAgICAgICAgICAgIDxoMz4ke3N0LmFjdGl2ZVdpemFyZC50aXRsZX08L2gzPlxuICAgICAgICAgICAgPHA+JHtzdC5hY3RpdmVXaXphcmQuYm9keX08L3A+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwid2l6YXJkLWV4YW1wbGVcIj4ke3N0LmFjdGl2ZVdpemFyZC5leGFtcGxlfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJ0bi1yb3dcIiBzdHlsZT1cImp1c3RpZnktY29udGVudDpmbGV4LWVuZDtcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtYWN0aW9uPVwiZGlzbWlzcy13aXphcmRcIj5Hb3QgSXQhPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgXG4gICAgICA6ICcnO1xuXG4gICAgY29uc3Qgb3V0YWdlSHRtbCA9IHN0Lm91dGFnZS5hY3RpdmVcbiAgICAgID8gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwib3V0YWdlLWJhbm5lclwiPlxuICAgICAgICAgIDxzcGFuPlx1MjZBMFx1RkUwRiA8Yj5QT1dFUiBPVVRBR0UhPC9iPiBCcmVha2VycyBsZWZ0OiA8Yj4ke3N0Lm91dGFnZS5zd2l0Y2hlc0ZpeGVkLmZpbHRlcigodikgPT4gIXYpLmxlbmd0aH08L2I+IFx1MjAyMiBUaW1lcjogPGIgZGF0YS1vdXRhZ2UtdGltZXI+JHtNYXRoLmNlaWwoc3Qub3V0YWdlLnRpbWVSZW1haW5pbmcpfXM8L2I+PC9zcGFuPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICBzdC5vdXRhZ2Uubm90ZXNTZWN1cmVkXG4gICAgICAgICAgICAgID8gJzxzcGFuIHN0eWxlPVwiZm9udC1zaXplOjEzcHg7YmFja2dyb3VuZDpyZ2JhKDAsMCwwLDAuMjgpO3BhZGRpbmc6NHB4IDEwcHg7Ym9yZGVyLXJhZGl1czo4cHg7XCI+XHUyNzEzIE5vdGVzIFZhdWx0LUxvY2tlZDwvc3Bhbj4nXG4gICAgICAgICAgICAgIDogJzxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLWFtYmVyXCIgZGF0YS1hY3Rpb249XCJxdWljay1sb2NrXCI+XHVEODNEXHVERDEyIFF1aWNrLUxvY2sgTG9nYm9vayAoKzZzKTwvYnV0dG9uPidcbiAgICAgICAgICB9XG4gICAgICAgIDwvZGl2PlxuICAgICAgYFxuICAgICAgOiAnJztcblxuICAgIGNvbnN0IHRvYXN0SHRtbCA9IHN0LnRvYXN0XG4gICAgICA/IGA8ZGl2IGNsYXNzPVwib2JqZWN0aXZlLXN0cmlwXCIgc3R5bGU9XCJib3JkZXItY29sb3I6dmFyKC0tdGVhbCk7YmFja2dyb3VuZDpyZ2JhKDEzLDQ4LDU0LDAuOTYpO1wiPiR7c3QudG9hc3R9PC9kaXY+YFxuICAgICAgOiAnJztcblxuICAgIGNvbnN0IG92ZXJsYXlPcGVuID0gQm9vbGVhbihzdC5hY3RpdmVNb2RhbCB8fCBzdC5hY3RpdmVXaXphcmQpO1xuXG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgICR7XG4gICAgICAgIG92ZXJsYXlPcGVuXG4gICAgICAgICAgPyAnJ1xuICAgICAgICAgIDogYFxuICAgICAgPGRpdiBjbGFzcz1cImh1ZC1iYXJcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1jbHVzdGVyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCI+SW5zaWdodCA8c3BhbiBjbGFzcz1cImh1ZC1tb25vXCI+JHtzdC5zY29yZX08L3NwYW4+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCI+RXhoaWJpdHMgPHNwYW4gY2xhc3M9XCJodWQtbW9ub1wiPiR7c3QubG9nYm9vay5sZW5ndGh9LzM8L3NwYW4+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWNsdXN0ZXJcIj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImh1ZC1idG4gJHtzdC5sb2dib29rLmxlbmd0aCA+IDAgPyAnYWN0aXZlLWJhZGdlJyA6ICcnfVwiIGRhdGEtYWN0aW9uPVwib3Blbi1tb2RhbFwiIGRhdGEtbW9kYWw9XCJsb2dib29rXCI+XG4gICAgICAgICAgICBcdUQ4M0RcdURDRDMgTG9nYm9vayA8c3BhbiBjbGFzcz1cImJhZGdlLWNvdW50XCI+JHtzdC5sb2dib29rLmxlbmd0aH08L3NwYW4+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJodWQtYnRuXCIgZGF0YS1hY3Rpb249XCJvcGVuLW1vZGFsXCIgZGF0YS1tb2RhbD1cImdsb3NzYXJ5XCI+XHVEODNFXHVEREVEIEd1aWRlPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJodWQtYnRuXCIgZGF0YS1hY3Rpb249XCJ0b2dnbGUtbXV0ZVwiIGFyaWEtbGFiZWw9XCJUb2dnbGUgU291bmRcIj5cbiAgICAgICAgICAgICR7c3QubXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiYm90dG9tLWRvY2tcIj5cbiAgICAgICAgJHt0b2FzdEh0bWx9XG4gICAgICAgICR7b3V0YWdlSHRtbH1cbiAgICAgICAgPGRpdiBjbGFzcz1cIm9iamVjdGl2ZS1zdHJpcFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwib2JqZWN0aXZlLXRhZ1wiPiR7c3QudHV0b3JpYWwuYWN0aXZlICYmIHN0LnR1dG9yaWFsLnN0ZXAgPT09IDAgPyAnU1RFUCAxLzMnIDogJ0dPQUwnfTwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj4ke3RoaXMuZ2V0T2JqZWN0aXZlVGV4dChzdCl9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgICAgIGBcbiAgICAgIH1cblxuICAgICAgJHttb2RhbEh0bWx9XG4gICAgICAke3dpemFyZEh0bWx9XG4gICAgYDtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVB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QUNsQztBQUFBLE1BQ0Y7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsc0JBQVksZUFBZSxFQUFFO0FBQUEsUUFDL0I7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxNQUFNLE1BQU0sYUFBYTtBQUFBLE1BQ2hDO0FBQUEsTUFDQSxTQUFTO0FBQ1AsYUFBSyxNQUFNLE9BQU8sYUFBYTtBQUFBLE1BQ2pDO0FBQUEsTUFDQSxZQUFZLElBQWU7QUFDekIsWUFBSSxVQUFVLE1BQU0sV0FBVyxRQUFTLFdBQVUsZ0JBQWdCLEtBQUs7QUFDdkUsa0JBQVUsY0FBYztBQUN4QixrQkFBVSxVQUFVLEVBQUU7QUFBQSxNQUN4QjtBQUFBLE1BQ0EsZ0JBQWdCO0FBQ2QsWUFBSSxVQUFVLE1BQU0sV0FBVyxRQUFTLFdBQVUsZ0JBQWdCLEtBQUs7QUFDdkUsa0JBQVUsY0FBYztBQUN4QixrQkFBVSxXQUFXO0FBQ3JCLGtCQUFVLG1CQUFtQjtBQUFBLE1BQy9CO0FBQUEsTUFDQSxlQUFlO0FBQ2IsZUFBTyxVQUFVO0FBQUEsTUFDbkI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
