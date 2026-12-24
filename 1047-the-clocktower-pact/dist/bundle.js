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

  // ../tmp/pf-build-phaser-shim-XHPDYP/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-XHPDYP/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/CityMapScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/scenarios.ts
  var LANDMARK_CATALOG = {
    clocktower: {
      id: "clocktower",
      name: "Central Clocktower",
      textureKey: "landmark_clocktower",
      spritePath: "assets/sprites/landmark_clocktower.png",
      nx: 0.348,
      ny: 0.495,
      baseScale: 0.68,
      shortTag: "City Center"
    },
    station: {
      id: "station",
      name: "Grand Train Station",
      textureKey: "landmark_station",
      spritePath: "assets/sprites/landmark_station.png",
      nx: 0.725,
      ny: 0.145,
      baseScale: 0.62,
      shortTag: "North Hub"
    },
    library: {
      id: "library",
      name: "Civic Library",
      textureKey: "landmark_library",
      spritePath: "assets/sprites/landmark_library.png",
      nx: 0.518,
      ny: 0.215,
      baseScale: 0.6,
      shortTag: "Public Hall"
    },
    fountain: {
      id: "fountain",
      name: "Emerald Park Fountain",
      textureKey: "landmark_fountain",
      spritePath: "assets/sprites/landmark_fountain.png",
      nx: 0.858,
      ny: 0.495,
      baseScale: 0.56,
      shortTag: "East Park"
    },
    pier: {
      id: "pier",
      name: "Riverfront Ferry Pier",
      textureKey: "landmark_pier",
      spritePath: "assets/sprites/landmark_pier.png",
      nx: 0.625,
      ny: 0.735,
      baseScale: 0.6,
      shortTag: "South River"
    },
    market: {
      id: "market",
      name: "Old Plaza Market",
      textureKey: "landmark_market",
      spritePath: "assets/sprites/landmark_market.png",
      nx: 0.172,
      ny: 0.215,
      baseScale: 0.56,
      shortTag: "West Square"
    },
    observatory: {
      id: "observatory",
      name: "Signal Observatory",
      textureKey: "landmark_observatory",
      spritePath: "assets/sprites/landmark_observatory.png",
      nx: 0.108,
      ny: 0.505,
      baseScale: 0.62,
      shortTag: "West Ridge"
    }
  };
  var SCENARIOS = [
    // LEVEL 1 — Guided Tutorial: Schelling Focal Point
    {
      id: 1,
      title: "The Central Clocktower",
      subtitle: "Guided Tutorial \u2022 Finding the Obvious Meeting Spot",
      conceptId: "schelling_focal_point",
      objectiveText: "Meet the Stranger at noon without phones! Tap the landmark that stands out most to BOTH of you, then confirm.",
      hintText: "Look at where all the city avenues meet. One iconic landmark sits right at the compass center with a soft golden glow.",
      weather: "clear",
      playerCanSignal: false,
      startingEnergy: 0,
      costlySignalCost: 2,
      tutorialSteps: [
        {
          badge: "Step 1 of 3",
          text: "Welcome! You and a Stranger must pick the exact same spot on this city map\u2014with zero texting or calling."
        },
        {
          badge: "Step 2 of 3",
          text: "Notice how every major street leads to the Central Clocktower. Tap the Clocktower (or any landmark) to inspect it.",
          highlightLandmark: "clocktower"
        },
        {
          badge: "Step 3 of 3",
          text: 'Great! Now press "Meet Here!" at the bottom to lock in your meeting spot and see if the Stranger chose it too.',
          highlightLandmark: "clocktower"
        }
      ],
      conceptPopup: {
        conceptId: "schelling_focal_point",
        eyebrow: "New Concept Unlocked",
        title: "Schelling Focal Point",
        plainExplanation: 'When two people need to coordinate without talking, they naturally gravitate toward the most obvious, unique, or central choice. Economist Thomas Schelling called this a "Focal Point."',
        realWorldExample: "If your phone dies at a big mall or park, you and your family probably both walk to the main clock, entrance arch, or information desk."
      },
      landmarks: [
        {
          id: "clocktower",
          description: "Tall brass clocktower at the exact center of the city where every main boulevard converges. Visible from almost anywhere!",
          tags: [
            { label: "Iconic Center", kind: "shared" },
            { label: "Unique Landmark", kind: "shared" }
          ],
          subtleHint: true
        },
        {
          id: "market",
          description: "A cozy neighborhood market on a side roundabout. Pleasant, but tucked away off the main avenues.",
          tags: [{ label: "Side District", kind: "shared" }]
        },
        {
          id: "pier",
          description: "A quiet wooden ferry dock along the southern riverbend. One of several river crossings.",
          tags: [{ label: "South Edge", kind: "shared" }]
        },
        {
          id: "fountain",
          description: "A pretty fountain inside the eastern park, surrounded by trees and footpaths.",
          tags: [{ label: "East Park", kind: "shared" }]
        }
      ],
      resolvePartnerChoice: () => ({
        partnerLandmark: "clocktower",
        partnerThought: "Every avenue points straight to the Central Clocktower\u2014it is the one unmistakable spot in town!"
      }),
      debriefSuccess: {
        headline: "Perfect Silent Synchronization!",
        whyItWorked: "Even without a single word, you both picked the Central Clocktower because it is unique, central, and visible to everyone.",
        realWorldTakeaway: 'Schelling Focal Points help millions of strangers coordinate effortlessly every day\u2014from meeting at famous landmarks to picking round numbers like "noon."'
      },
      debriefMiss: {
        headline: "So Close\u2014You Missed Each Other!",
        whyItMissed: "The Stranger headed to the Central Clocktower because all roads lead there. Off-center spots are harder for two strangers to guess at the same time.",
        tip: 'Ask yourself: "Which single landmark would a total stranger guess I am thinking of?"'
      }
    },
    // LEVEL 2 — Information Asymmetry
    {
      id: 2,
      title: "The Asymmetry Detour",
      subtitle: "Shared Knowledge vs. Private Clues",
      conceptId: "information_asymmetry",
      objectiveText: "The Clocktower is closed for repairs! Watch out for labels only YOU can see\u2014pick the major public hub open on BOTH maps.",
      hintText: 'Ignore landmarks marked "Only on Your Map." Which major public transport hub is open and obvious to everyone?',
      weather: "clear",
      playerCanSignal: false,
      startingEnergy: 0,
      costlySignalCost: 2,
      conceptPopup: {
        conceptId: "information_asymmetry",
        eyebrow: "New Concept Unlocked",
        title: "Information Asymmetry",
        plainExplanation: 'In real life, two people rarely see the exact same information. Your map might have personal notes ("My Favorite Bench") that the Stranger does not know about! To meet up, rely on Common Knowledge\u2014landmarks you BOTH know.',
        realWorldExample: 'If you tell a new friend "meet at my usual spot," they will be lost. Picking the main city train station works because everyone shares that map.'
      },
      landmarks: [
        {
          id: "clocktower",
          description: "Scaffolding surrounds the plaza for clock repairs today\u2014entry is cordoned off.",
          tags: [{ label: "Closed Today", kind: "private" }],
          closed: true,
          closedReason: "Under Repair"
        },
        {
          id: "station",
          description: "The city\u2019s Grand Train Station\u2014the biggest transit hub on every visitor and local map.",
          tags: [
            { label: "Major Public Hub", kind: "shared" },
            { label: "On Both Maps", kind: "shared" }
          ],
          subtleHint: true
        },
        {
          id: "pier",
          description: 'Your handwritten note says "Best sunset bench!"\u2014but the Stranger has never seen your personal note.',
          tags: [{ label: "Only on Your Map", kind: "private" }]
        },
        {
          id: "market",
          description: "A side-street produce market with a local shortcut only residents know.",
          tags: [{ label: "Local Note Only", kind: "private" }]
        },
        {
          id: "observatory",
          description: "A quiet hill tower on the western edge. Scenic, but tucked away from main transit.",
          tags: [{ label: "Quiet Overlook", kind: "shared" }]
        }
      ],
      resolvePartnerChoice: () => ({
        partnerLandmark: "station",
        partnerThought: "Since the Clocktower is closed, the Grand Train Station is the biggest public hub everyone has on their map."
      }),
      debriefSuccess: {
        headline: "You Saw Through the Asymmetry!",
        whyItWorked: "You skipped your private local notes and chose the Grand Train Station\u2014the strongest focal point visible on BOTH maps.",
        realWorldTakeaway: 'Great communicators always pause and ask: "Does the other person know what I know?"'
      },
      debriefMiss: {
        headline: "Different Maps, Different Choices!",
        whyItMissed: "The Stranger could not see your private map notes, so they went to the Grand Train Station\u2014the biggest shared hub still open.",
        tip: 'Look for tags that say "On Both Maps" or "Major Public Hub" instead of private notes.'
      }
    },
    // LEVEL 3 — Cultural Conventions
    {
      id: 3,
      title: "Sudden Downpour",
      subtitle: "Cultural Focal Points & Shared Common Sense",
      conceptId: "cultural_convention",
      objectiveText: "A heavy afternoon rainstorm just rolled in! Where will a sensible stranger expect to meet out of the rain?",
      hintText: "Check each landmark\u2019s description\u2014most are open-air and soaked. Which welcoming public building is dry and indoors?",
      weather: "rain",
      playerCanSignal: false,
      startingEnergy: 0,
      costlySignalCost: 2,
      conceptPopup: {
        conceptId: "cultural_convention",
        eyebrow: "New Concept Unlocked",
        title: "Cultural Conventions",
        plainExplanation: "Shared habits and everyday common sense create invisible rules we all follow\u2014like stepping inside a warm public building during a rainstorm instead of standing by an outdoor fountain.",
        realWorldExample: "Walking on the right side of a crowded hallway or holding the elevator door are cultural conventions that keep groups moving smoothly."
      },
      landmarks: [
        {
          id: "fountain",
          description: "Open-air park plaza with zero roof cover. Puddles are already forming everywhere.",
          tags: [{ label: "Open-Air \u2022 Wet", kind: "cheap" }]
        },
        {
          id: "pier",
          description: "Windy river dock with splashing rain and only a tiny ticket awning.",
          tags: [{ label: "Windy \u2022 Exposed", kind: "cheap" }]
        },
        {
          id: "market",
          description: "Outdoor canvas stalls are packing up early because of the storm.",
          tags: [{ label: "Closing for Rain", kind: "cheap" }]
        },
        {
          id: "library",
          description: "Grand Civic Library with a dry marble lobby, warm lights, and free public entry\u2014the city\u2019s classic rainy-day shelter.",
          tags: [
            { label: "Dry Indoor Shelter", kind: "shared" },
            { label: "Free Public Entry", kind: "shared" }
          ],
          subtleHint: true
        },
        {
          id: "observatory",
          description: "Steep outdoor hill climb in the rain; the telescope dome is closed during storms.",
          tags: [{ label: "Dome Closed", kind: "cheap" }]
        }
      ],
      resolvePartnerChoice: () => ({
        partnerLandmark: "library",
        partnerThought: "No one wants to wait in pouring rain! The Civic Library is warm, dry, and open to everyone."
      }),
      debriefSuccess: {
        headline: "Dry, Warm, and Synchronized!",
        whyItWorked: "You used shared context\u2014the rainstorm\u2014to realize both of you would naturally seek dry indoor shelter at the Civic Library.",
        realWorldTakeaway: "Focal points shift with context! Paying attention to weather, time of day, and shared social norms makes silent teamwork effortless."
      },
      debriefMiss: {
        headline: "Caught in the Rain!",
        whyItMissed: "The Stranger ducked inside the dry Civic Library lobby instead of waiting outdoors in the downpour.",
        tip: "Read each landmark\u2019s traits carefully\u2014think about what makes sense in pouring rain."
      }
    },
    // LEVEL 4 — Costly Signals vs. Cheap Talk (Reading Signals)
    {
      id: 4,
      title: "Whisper vs. Beacon",
      subtitle: "Distinguishing Honest Costly Signals from Cheap Talk",
      conceptId: "costly_signal",
      objectiveText: 'Two signals appeared on your map! One is free "Cheap Talk" and one is a real "Costly Beacon." Trust the honest signal.',
      hintText: "Cheap Talk costs 0 Energy so anyone can spam it. A Costly Beacon costs 2 Energy tokens\u2014proving your partner truly committed to that spot!",
      weather: "clear",
      playerCanSignal: false,
      startingEnergy: 0,
      costlySignalCost: 2,
      conceptPopup: {
        conceptId: "costly_signal",
        eyebrow: "New Concept Unlocked",
        title: "Costly Signal vs. Cheap Talk",
        plainExplanation: "Cheap Talk is a free message anyone can send without backing it up. A Costly Signal uses real effort or limited resources (like spending 2 Energy tokens to light a city beacon), proving the sender truly means it!",
        realWorldExample: 'A stranger saying "trust me!" is Cheap Talk. A teammate who shows up early with snacks and slides already made is sending a Costly Signal.'
      },
      landmarks: [
        {
          id: "market",
          description: 'A flickering anonymous message reads: "Meet at Market?? Maybe lol" \u2014 sent for 0 Energy.',
          tags: [{ label: "\u{1F4AC} Cheap Talk (0 \u26A1)", kind: "cheap" }],
          incomingSignal: "cheap_talk",
          incomingSignalText: 'Cheap Talk (0 \u26A1): "Market? Maybe?"'
        },
        {
          id: "pier",
          description: "A brilliant golden Signal Beacon burns steadily above the Ferry Pier! Lighting it cost your partner 2 precious Energy tokens.",
          tags: [
            { label: "\u{1F525} Costly Beacon (2 \u26A1)", kind: "costly" },
            { label: "Verified Commitment", kind: "shared" }
          ],
          incomingSignal: "costly_signal",
          incomingSignalText: "Costly Beacon (2 \u26A1): Partner committed!",
          subtleHint: true
        },
        {
          id: "library",
          description: "Quiet afternoon at the Civic Library. No signals here.",
          tags: [{ label: "No Signal", kind: "shared" }]
        },
        {
          id: "fountain",
          description: "Sunny afternoon at the Park Fountain. No signals here.",
          tags: [{ label: "No Signal", kind: "shared" }]
        }
      ],
      resolvePartnerChoice: () => ({
        partnerLandmark: "pier",
        partnerThought: "I spent 2 Energy tokens lighting the Riverfront Ferry Pier beacon so you would know for sure I am heading there!"
      }),
      debriefSuccess: {
        headline: "Signal Decoded\u2014Trust Earned!",
        whyItWorked: "You ignored the free, flaky Cheap Talk ping at the Market and followed the Costly Beacon at the Ferry Pier.",
        realWorldTakeaway: "In everyday life\u2014from online reviews to friendships\u2014actions that require genuine effort are much more trustworthy than empty words."
      },
      debriefMiss: {
        headline: "Fooled by Cheap Talk!",
        whyItMissed: "The anonymous Cheap Talk ping cost 0 Energy and was just noise. Your real partner spent 2 Energy to light the beacon at the Ferry Pier.",
        tip: "Look for the bright golden Costly Beacon\u2014it proves real commitment!"
      }
    },
    // LEVEL 5 — Active Costly Signaling (Sending Your Own Signal)
    {
      id: 5,
      title: "Lighting the Pact",
      subtitle: "Sending a Credible Commitment",
      conceptId: "credible_commitment",
      objectiveText: "Two twin landmarks look equally good! Pick one and light a Costly Beacon (2 \u26A1) before meeting so your partner trusts your plan.",
      hintText: 'Tap either the Grand Train Station or the Signal Observatory, click "Light Costly Beacon (2 \u26A1)", then click "Meet Here!" on that same spot.',
      weather: "clear",
      playerCanSignal: true,
      startingEnergy: 3,
      costlySignalCost: 2,
      conceptPopup: {
        conceptId: "credible_commitment",
        eyebrow: "New Mechanic Unlocked",
        title: "Credible Commitment (Your Turn to Signal!)",
        plainExplanation: "Now YOU have 3 Signal Energy (\u26A1)! When two landmarks are tied, sending free Cheap Talk leaves your partner unsure. Spending 2 \u26A1 to light a Costly Beacon proves you are serious\u2014so your partner will gladly meet you there!",
        realWorldExample: "Reserving a table or buying event tickets in advance shows your group you are 100% committed, making it easy for everyone else to join."
      },
      landmarks: [
        {
          id: "station",
          description: "Major northern transit hub. Equally prominent to the Observatory today\u2014a 50/50 toss-up without a strong signal.",
          tags: [{ label: "Tied Focal Point", kind: "shared" }],
          subtleHint: true
        },
        {
          id: "observatory",
          description: "Gleaming hilltop tower visible across the skyline. Equally prominent to the Train Station\u2014a 50/50 toss-up without a strong signal.",
          tags: [{ label: "Tied Focal Point", kind: "shared" }],
          subtleHint: true
        },
        {
          id: "market",
          description: "Ordinary side square.",
          tags: [{ label: "Side Spot", kind: "shared" }]
        },
        {
          id: "fountain",
          description: "Quiet park fountain.",
          tags: [{ label: "Side Spot", kind: "shared" }]
        }
      ],
      resolvePartnerChoice: ({ landmarkId, type }) => {
        if (type === "costly_signal" && landmarkId) {
          return {
            partnerLandmark: landmarkId,
            partnerThought: `I saw your bright Costly Beacon at the ${LANDMARK_CATALOG[landmarkId].name}! Spending 2 Energy proved you were serious, so I hurried straight there.`
          };
        }
        const fallback = landmarkId === "station" ? "observatory" : "station";
        return {
          partnerLandmark: fallback,
          partnerThought: type === "cheap_talk" ? `Your free Cheap Talk ping could have been a rumor or mistake, so I guessed the ${LANDMARK_CATALOG[fallback].name} instead.` : `Without a clear beacon to break the tie, I guessed the ${LANDMARK_CATALOG[fallback].name}.`
        };
      },
      debriefSuccess: {
        headline: "Credible Commitment Unlocked!",
        whyItWorked: "By investing 2 Energy tokens into a Costly Beacon, you broke the 50/50 tie and gave the Stranger total confidence to meet you.",
        realWorldTakeaway: "When a situation is uncertain, taking the first visible step of real effort builds instant trust and rallies others around your plan."
      },
      debriefMiss: {
        headline: "The Tie Wasn\u2019t Broken!",
        whyItMissed: "Without a Costly Beacon, two equally famous landmarks create a guessing game\u2014and free Cheap Talk wasn\u2019t convincing enough.",
        tip: 'Before pressing "Meet Here!", spend 2 \u26A1 to light a Costly Beacon at your chosen landmark, then meet there!'
      }
    },
    // LEVEL 6 — Real-World Integration #1: Festival Crowd (No Cell Service)
    {
      id: 6,
      title: "Festival Crowd \u2014 No Cell Service",
      subtitle: "Real-World Integration \u2022 Filtering Rumors & Finding the Hub",
      conceptId: "schelling_focal_point",
      objectiveText: "Cell service crashed at the Summer Street Festival! Ignore the noisy crowd rumor and find the unmistakable Festival Info Hub.",
      hintText: "There is a Cheap Talk rumor at the Market, and a private note at the Fountain. Look for the central landmark serving as the official Festival Info Hub!",
      weather: "festival",
      playerCanSignal: false,
      startingEnergy: 0,
      costlySignalCost: 2,
      conceptPopup: {
        conceptId: "cheap_talk",
        eyebrow: "Real-World Scenario",
        title: "Crowded Festival, Zero Bars",
        plainExplanation: "At concerts, fairs, and parades, overloaded cell towers often stop texts from going through. Combine everything you learned: ignore shaky Cheap Talk rumors, skip private spots, and pick the clearest public Focal Point!",
        realWorldExample: "Smart families and school trips always agree on a backup focal point\u2014like the main Info Booth or Central Clocktower\u2014before entering a huge crowd."
      },
      landmarks: [
        {
          id: "clocktower",
          displayName: "Clocktower Info Booth",
          description: 'Right at the heart of the festival with a giant "LOST & FOUND / MEETING POINT" banner visible over the crowd.',
          tags: [
            { label: "Official Meeting Hub", kind: "shared" },
            { label: "Visible Above Crowd", kind: "shared" }
          ],
          subtleHint: true
        },
        {
          id: "market",
          displayName: "Crowded Food Stalls",
          description: 'Someone in the crowd shouted a rumor: "I think your group went by the tacos?" (Unverified Cheap Talk).',
          tags: [{ label: "\u{1F4AC} Crowd Rumor (0 \u26A1)", kind: "cheap" }],
          incomingSignal: "cheap_talk",
          incomingSignalText: 'Unverified Rumor: "Maybe the food stalls?"'
        },
        {
          id: "fountain",
          description: "Your personal favorite shaded bench, hidden behind tall festival tents.",
          tags: [{ label: "Hidden \u2022 Private Note", kind: "private" }]
        },
        {
          id: "pier",
          description: "Fireworks barge setup zone\u2014fenced off until tonight.",
          tags: [{ label: "Fenced Off", kind: "private" }],
          closed: true,
          closedReason: "Fireworks Prep"
        },
        {
          id: "library",
          description: "Calm side street outside the festival perimeter.",
          tags: [{ label: "Outside Festival", kind: "shared" }]
        },
        {
          id: "station",
          description: "Busy commuter platform north of the festival gates.",
          tags: [{ label: "North Exit", kind: "shared" }]
        }
      ],
      resolvePartnerChoice: () => ({
        partnerLandmark: "clocktower",
        partnerThought: "With cell service down, I walked straight to the Clocktower Info Booth where everyone can spot each other above the crowd!"
      }),
      debriefSuccess: {
        headline: "Reunited in the Crowd!",
        whyItWorked: "You filtered out the noisy Cheap Talk rumor and private spots, heading straight to the clearest shared focal point: the Clocktower Info Booth.",
        realWorldTakeaway: "Next time you visit a busy fair, stadium, or airport, spot the #1 Schelling Focal Point right away\u2014it is your built-in safety net!"
      },
      debriefMiss: {
        headline: "Lost in the Festival Buzz!",
        whyItMissed: "Your partner skipped the unverified food-stall rumor and waited at the central Clocktower Info Booth.",
        tip: "Look for the landmark with the shared official meeting-point tag at the center of the map."
      }
    },
    // LEVEL 7 — Real-World Integration #2: Capstone (Group Project Pact)
    {
      id: 7,
      title: "The Science Showcase Pact",
      subtitle: "Capstone \u2022 Asymmetry + Costly Signaling in Action",
      conceptId: "credible_commitment",
      objectiveText: "Coordinate a student project meetup! One hall is booked, and two venues are open. Reserve a room with a Costly Signal (2 \u26A1) at an open shared venue, then meet there!",
      hintText: 'The Library is booked today. Pick an open shared venue (Train Station or Observatory), click "Light Costly Beacon (2 \u26A1)" to reserve it, then click "Meet Here!"',
      weather: "clear",
      playerCanSignal: true,
      startingEnergy: 3,
      costlySignalCost: 2,
      conceptPopup: {
        conceptId: "credible_commitment",
        eyebrow: "Final Challenge",
        title: "The Group Project Pact",
        plainExplanation: "Put all your skills together! You are teaming up with a student from another school for the City Science Showcase. Check which venues are actually open, invest Energy in a Costly Signal (room reservation) to prove commitment, and lock in your meeting spot!",
        realWorldExample: "In school projects and real careers, clear preparation\u2014like booking a study room and sharing an agenda\u2014turns strangers into reliable teammates."
      },
      landmarks: [
        {
          id: "library",
          displayName: "Civic Library Study Hall",
          description: "Booked for a regional chess tournament all afternoon\u2014no tables available.",
          tags: [{ label: "Fully Booked", kind: "private" }],
          closed: true,
          closedReason: "Booked Out"
        },
        {
          id: "station",
          displayName: "Station Innovation Lounge",
          description: "Bright public study lounge with power outlets and project tables. Open to both schools!",
          tags: [
            { label: "Open Shared Venue", kind: "shared" },
            { label: "Reservable", kind: "costly" }
          ],
          subtleHint: true
        },
        {
          id: "observatory",
          displayName: "Observatory Science Lab",
          description: "Public maker-space terrace with whiteboards and demo benches. Open to both schools!",
          tags: [
            { label: "Open Shared Venue", kind: "shared" },
            { label: "Reservable", kind: "costly" }
          ],
          subtleHint: true
        },
        {
          id: "fountain",
          description: "Outdoor park benches\u2014no outlets or tables for a science display.",
          tags: [{ label: "No Tables", kind: "cheap" }]
        },
        {
          id: "market",
          description: "Noisy outdoor food market\u2014hard to set up a presentation board.",
          tags: [{ label: "Too Noisy", kind: "cheap" }]
        }
      ],
      resolvePartnerChoice: ({ landmarkId, type }) => {
        if (type === "costly_signal" && (landmarkId === "station" || landmarkId === "observatory")) {
          return {
            partnerLandmark: landmarkId,
            partnerThought: `Seeing your confirmed Costly Reservation at the ${LANDMARK_CATALOG[landmarkId].name} proved you were ready to collaborate\u2014I brought our prototype right over!`
          };
        }
        const fallback = landmarkId === "station" ? "observatory" : "station";
        return {
          partnerLandmark: fallback,
          partnerThought: type === "costly_signal" ? `That spot did not have project tables, so I headed to the ${LANDMARK_CATALOG[fallback].name} instead.` : `Without a confirmed reservation beacon between the two great labs, I guessed the ${LANDMARK_CATALOG[fallback].name}.`
        };
      },
      debriefSuccess: {
        headline: "Master of Silent Coordination!",
        whyItWorked: "You avoided the booked hall and noisy spots, then used a Costly Signal reservation to unite your partner at an ideal shared venue.",
        realWorldTakeaway: "Focal points, shared awareness, and credible commitments are the invisible glue of human cooperation\u2014from classrooms to whole cities!"
      },
      debriefMiss: {
        headline: "Almost a Pact!",
        whyItMissed: "To guarantee a meetup between two equally good venues, reserve an open shared venue (Station Lounge or Observatory Lab) with a Costly Beacon (2 \u26A1) before confirming.",
        tip: "Select Station Innovation Lounge or Observatory Science Lab \u2192 Light Costly Beacon (2 \u26A1) \u2192 Meet Here!"
      }
    }
  ];

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameEvents = new eventemitter3_default();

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
    bgm: "assets/audio/bgm_city_ambient.mp3",
    select: "assets/audio/sfx_select.wav",
    cheap_talk: "assets/audio/sfx_cheap_talk.wav",
    costly_signal: "assets/audio/sfx_costly_signal.wav",
    sync_success: "assets/audio/sfx_sync_success.wav",
    sync_miss: "assets/audio/sfx_sync_miss.wav",
    popup: "assets/audio/sfx_popup.wav"
  };
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "clocktower_pact_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStart() {
      try {
        await this.audio.unlock();
        if (!this.loaded) {
          this.loaded = true;
          await this.audio.load(TRACKS);
        }
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
        }
      } catch {
      }
    }
    playSfx(key, rate = 1) {
      if (!this.loaded) return;
      try {
        this.audio.playSfx(key, { rate, jitter: 0.03 });
      } catch {
      }
    }
    toggleMute() {
      const next = this.audio.toggleMute();
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };
  var sound = new SoundController();

  // src/scenes/CityMapScene.ts
  var MAP_W = 2048;
  var MAP_H = 1024;
  var CityMapScene = class extends import_phaser.default.Scene {
    mapImage = null;
    landmarksLayer = null;
    fxGraphics = null;
    weatherGraphics = null;
    landmarkVisuals = /* @__PURE__ */ new Map();
    currentScenario = SCENARIOS[0];
    phase = "intro";
    selectedLandmark = null;
    hoveredLandmark = null;
    tutorialHighlight = null;
    hintActive = false;
    playerSignal = {
      landmarkId: null,
      type: "none"
    };
    energy = 0;
    totalScore = 0;
    // Resolution animation state
    resolveTimer = 0;
    resolveDuration = 1.35;
    resolveData = null;
    // Ambient animation clock
    elapsed = 0;
    rainDrops = [];
    festivalMotes = [];
    // Camera drag pan state (for narrow/portrait viewports)
    isDragging = false;
    dragMoved = false;
    dragStartX = 0;
    dragStartY = 0;
    camStartScrollX = 0;
    camStartScrollY = 0;
    isSceneReady = false;
    pendingScenario = null;
    resizeHandler;
    constructor() {
      super({ key: "CityMapScene" });
    }
    preload() {
      if (!this.textures.exists("city_map")) {
        this.load.image("city_map", "assets/backgrounds/city_map.png");
      }
      for (const meta of Object.values(LANDMARK_CATALOG)) {
        if (!this.textures.exists(meta.textureKey)) {
          this.load.image(meta.textureKey, meta.spritePath);
        }
      }
    }
    create() {
      this.isSceneReady = true;
      this.elapsed = 0;
      this.selectedLandmark = null;
      this.hoveredLandmark = null;
      this.tutorialHighlight = null;
      this.hintActive = false;
      this.resolveData = null;
      this.landmarkVisuals.clear();
      this.mapImage = this.add.image(MAP_W / 2, MAP_H / 2, "city_map").setOrigin(0.5, 0.5);
      this.mapImage.setDepth(0);
      this.fxGraphics = this.add.graphics().setDepth(5);
      this.landmarksLayer = this.add.container(0, 0).setDepth(10);
      this.weatherGraphics = this.add.graphics().setDepth(25);
      this.rainDrops = [];
      for (let i = 0; i < 85; i++) {
        this.rainDrops.push({
          x: Math.random() * MAP_W,
          y: Math.random() * MAP_H,
          len: 18 + Math.random() * 18,
          speed: 480 + Math.random() * 240
        });
      }
      this.festivalMotes = [];
      const festColors = [15906891, 16768896, 3126200, 15891813];
      for (let i = 0; i < 48; i++) {
        this.festivalMotes.push({
          x: Math.random() * MAP_W,
          y: Math.random() * MAP_H,
          r: 3 + Math.random() * 4.5,
          phase: Math.random() * Math.PI * 2,
          color: festColors[i % festColors.length]
        });
      }
      this.cameras.main.setBounds(0, 0, MAP_W, MAP_H);
      this.updateCameraLayout();
      this.resizeHandler = () => {
        if (this.scene && this.cameras?.main) {
          this.updateCameraLayout();
        }
      };
      this.scale.on("resize", this.resizeHandler);
      this.input.on("pointerdown", (pointer) => {
        this.isDragging = true;
        this.dragMoved = false;
        this.dragStartX = pointer.x;
        this.dragStartY = pointer.y;
        this.camStartScrollX = this.cameras.main.scrollX;
        this.camStartScrollY = this.cameras.main.scrollY;
      });
      this.input.on("pointermove", (pointer) => {
        if (!this.isDragging || !pointer.isDown) return;
        const dx = pointer.x - this.dragStartX;
        const dy = pointer.y - this.dragStartY;
        if (Math.hypot(dx, dy) > 8) {
          this.dragMoved = true;
          const zoom = this.cameras.main.zoom || 1;
          this.cameras.main.scrollX = this.camStartScrollX - dx / zoom;
          this.cameras.main.scrollY = this.camStartScrollY - dy / zoom;
        }
      });
      this.input.on("pointerup", () => {
        this.isDragging = false;
      });
      this.events.once("shutdown", () => {
        this.isSceneReady = false;
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      if (this.pendingScenario) {
        const queued = this.pendingScenario;
        this.pendingScenario = null;
        this.loadScenario(queued.scenario, queued.isTitlePreview);
      } else {
        this.loadScenario(SCENARIOS[0], true);
      }
      gameEvents.emit("scene:ready");
    }
    updateCameraLayout() {
      const cam = this.cameras.main;
      const vw = Math.max(320, this.scale.width);
      const vh = Math.max(280, this.scale.height);
      const scaleX = vw / MAP_W;
      const scaleY = vh / MAP_H;
      const isPortrait = vh > vw * 1.15;
      const zoom = isPortrait ? Math.max(scaleY, scaleX * 1.55) : Math.max(scaleX, scaleY);
      cam.setZoom(import_phaser.default.Math.Clamp(zoom, 0.35, 1.35));
      cam.centerOn(MAP_W * (isPortrait ? 0.42 : 0.5), MAP_H * 0.48);
    }
    loadScenario(scenario, isTitlePreview = false) {
      this.currentScenario = scenario;
      if (!this.isSceneReady) {
        this.pendingScenario = { scenario, isTitlePreview };
        return;
      }
      this.selectedLandmark = null;
      this.hoveredLandmark = null;
      this.tutorialHighlight = scenario.tutorialSteps?.[1]?.highlightLandmark ?? null;
      this.hintActive = false;
      this.playerSignal = { landmarkId: null, type: "none" };
      this.energy = scenario.startingEnergy;
      this.resolveData = null;
      this.resolveTimer = 0;
      this.setPhase(isTitlePreview ? "intro" : scenario.playerCanSignal ? "signal" : "choose");
      if (this.landmarksLayer) {
        this.landmarksLayer.removeAll(true);
      }
      this.landmarkVisuals.clear();
      for (const lmState of scenario.landmarks) {
        this.createLandmarkVisual(lmState);
      }
      this.updateCameraLayout();
    }
    setPhase(phase) {
      this.phase = phase;
      gameEvents.emit("phase:changed", phase);
    }
    setTutorialHighlight(landmarkId) {
      this.tutorialHighlight = landmarkId;
    }
    revealHint() {
      this.hintActive = true;
      sound.playSfx("popup");
    }
    getEnergy() {
      return this.energy;
    }
    getSelectedLandmark() {
      return this.selectedLandmark;
    }
    getPlayerSignal() {
      return { ...this.playerSignal };
    }
    getPhase() {
      return this.phase;
    }
    getCurrentScenario() {
      return this.currentScenario;
    }
    getTotalScore() {
      return this.totalScore;
    }
    setTotalScore(score) {
      this.totalScore = score;
    }
    selectLandmarkById(id) {
      const vis = this.landmarkVisuals.get(id);
      if (!vis) return;
      if (this.phase === "resolving" || this.phase === "debrief") return;
      this.selectedLandmark = id;
      sound.playSfx("select");
      gameEvents.emit("landmark:selected", id);
      this.tweens.add({
        targets: vis.sprite,
        scaleX: vis.baseScale * 1.12,
        scaleY: vis.baseScale * 1.12,
        duration: 130,
        yoyo: true,
        ease: "Back.easeOut"
      });
    }
    sendPlayerSignal(type) {
      if (!this.selectedLandmark) return false;
      if (this.phase !== "signal" && this.phase !== "choose") return false;
      const vis = this.landmarkVisuals.get(this.selectedLandmark);
      if (!vis || vis.state.closed) return false;
      if (type === "costly_signal") {
        if (this.energy < this.currentScenario.costlySignalCost) return false;
        this.energy -= this.currentScenario.costlySignalCost;
        sound.playSfx("costly_signal");
      } else if (type === "cheap_talk") {
        sound.playSfx("cheap_talk");
      }
      this.playerSignal = { landmarkId: this.selectedLandmark, type };
      this.setPhase("choose");
      gameEvents.emit("signal:sent", {
        landmarkId: this.selectedLandmark,
        type,
        energyLeft: this.energy
      });
      this.refreshLandmarkBadges();
      return true;
    }
    confirmMeetingChoice() {
      if (!this.selectedLandmark) return false;
      if (this.phase !== "choose" && this.phase !== "signal") return false;
      const vis = this.landmarkVisuals.get(this.selectedLandmark);
      if (!vis || vis.state.closed) return false;
      const partnerResult = this.currentScenario.resolvePartnerChoice(this.playerSignal);
      const matched = partnerResult.partnerLandmark === this.selectedLandmark;
      const pointsEarned = matched ? this.playerSignal.type === "costly_signal" ? 150 : 100 : 0;
      if (matched) {
        this.totalScore += pointsEarned;
        sound.playSfx("sync_success");
      } else {
        sound.playSfx("sync_miss");
      }
      this.resolveData = {
        matched,
        playerLandmark: this.selectedLandmark,
        partnerLandmark: partnerResult.partnerLandmark,
        partnerThought: partnerResult.partnerThought,
        pointsEarned,
        emitted: false
      };
      this.resolveTimer = 0;
      this.setPhase("resolving");
      const targetVis = this.landmarkVisuals.get(this.selectedLandmark);
      if (targetVis) {
        const floatText = this.add.text(
          targetVis.x,
          targetVis.y - 74,
          matched ? `+${pointsEarned} SYNC!` : "MISSED!",
          {
            fontFamily: "Spectral, Georgia, serif",
            fontSize: "34px",
            fontStyle: "bold",
            color: matched ? "#fff8d6" : "#ffd2cc",
            stroke: matched ? "#1b6f73" : "#7d2820",
            strokeThickness: 6
          }
        ).setOrigin(0.5).setDepth(35);
        this.tweens.add({
          targets: floatText,
          y: targetVis.y - 138,
          alpha: 0,
          duration: 1300,
          ease: "Cubic.easeOut",
          onComplete: () => floatText.destroy()
        });
      }
      return true;
    }
    createLandmarkVisual(lmState) {
      const meta = LANDMARK_CATALOG[lmState.id];
      const x = Math.round(meta.nx * MAP_W);
      const y = Math.round(meta.ny * MAP_H);
      const displayName = lmState.displayName ?? meta.name;
      const container = this.add.container(x, y);
      const glowRing = this.add.circle(0, 12, 66, 15906891, 0);
      glowRing.setStrokeStyle(3, 15906891, 0.3);
      const selectRing = this.add.circle(0, 12, 74, 3126200, 0);
      selectRing.setStrokeStyle(5, 15906891, 0);
      const beaconBeam = this.add.graphics();
      const sprite = this.add.image(0, 0, meta.textureKey).setOrigin(0.5, 0.56);
      sprite.setScale(meta.baseScale);
      if (lmState.closed) {
        sprite.setTint(10129282);
        sprite.setAlpha(0.75);
      }
      const labelText = this.add.text(0, 74, displayName, {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "20px",
        color: "#fbf6eb",
        align: "center"
      }).setOrigin(0.5, 0.5);
      const padX = 14;
      const padY = 6;
      const lw = labelText.width + padX * 2;
      const lh = labelText.height + padY * 2;
      const labelBg = this.add.graphics();
      labelBg.fillStyle(lmState.closed ? 4863283 : 1712690, 0.9);
      labelBg.lineStyle(2, lmState.closed ? 13193799 : 15906891, 0.78);
      labelBg.fillRoundedRect(-lw / 2, 74 - lh / 2, lw, lh, 10);
      labelBg.strokeRoundedRect(-lw / 2, 74 - lh / 2, lw, lh, 10);
      let badgeText = null;
      const initialBadge = this.getBadgeLabel(lmState);
      if (initialBadge) {
        badgeText = this.add.text(0, -82, initialBadge.text, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "17px",
          color: "#ffffff",
          backgroundColor: initialBadge.bg,
          padding: { x: 10, y: 4 }
        }).setOrigin(0.5, 0.5);
      }
      container.add([glowRing, selectRing, beaconBeam, sprite, labelBg, labelText]);
      if (badgeText) container.add(badgeText);
      const hitZone = this.add.circle(0, 8, 86, 16777215, 1e-3).setInteractive({ useHandCursor: true });
      container.add(hitZone);
      hitZone.on("pointerover", () => {
        this.hoveredLandmark = lmState.id;
        gameEvents.emit("landmark:hovered", lmState.id);
      });
      hitZone.on("pointerout", () => {
        if (this.hoveredLandmark === lmState.id) {
          this.hoveredLandmark = null;
          gameEvents.emit("landmark:hovered", null);
        }
      });
      hitZone.on("pointerup", () => {
        if (this.dragMoved) return;
        this.selectLandmarkById(lmState.id);
      });
      this.landmarksLayer?.add(container);
      this.landmarkVisuals.set(lmState.id, {
        id: lmState.id,
        state: lmState,
        x,
        y,
        container,
        sprite,
        glowRing,
        selectRing,
        beaconBeam,
        labelBg,
        labelText,
        badgeText,
        baseScale: meta.baseScale
      });
    }
    getBadgeLabel(lmState) {
      if (lmState.closed) {
        return { text: `\u{1F6A7} ${lmState.closedReason ?? "Closed"}`, bg: "#9e382f" };
      }
      if (this.playerSignal.landmarkId === lmState.id && this.playerSignal.type === "costly_signal") {
        return { text: "\u{1F525} Your Costly Beacon", bg: "#b87114" };
      }
      if (this.playerSignal.landmarkId === lmState.id && this.playerSignal.type === "cheap_talk") {
        return { text: "\u{1F4AC} Your Cheap Talk", bg: "#556075" };
      }
      if (lmState.incomingSignal === "costly_signal") {
        return { text: "\u{1F525} Costly Beacon (2 \u26A1)", bg: "#b87114" };
      }
      if (lmState.incomingSignal === "cheap_talk") {
        return { text: "\u{1F4AC} Cheap Talk (0 \u26A1)", bg: "#556075" };
      }
      return null;
    }
    refreshLandmarkBadges() {
      for (const vis of this.landmarkVisuals.values()) {
        const info = this.getBadgeLabel(vis.state);
        if (vis.badgeText) {
          vis.badgeText.destroy();
          vis.badgeText = null;
        }
        if (info) {
          vis.badgeText = this.add.text(0, -82, info.text, {
            fontFamily: "VarelaRound, sans-serif",
            fontSize: "17px",
            color: "#ffffff",
            backgroundColor: info.bg,
            padding: { x: 10, y: 4 }
          }).setOrigin(0.5, 0.5);
          vis.container.add(vis.badgeText);
        }
      }
    }
    stepSimulation(dt) {
      this.elapsed += dt;
      for (const vis of this.landmarkVisuals.values()) {
        const isSelected = this.selectedLandmark === vis.id;
        const isHovered = this.hoveredLandmark === vis.id;
        const hasCostly = vis.state.incomingSignal === "costly_signal" || this.playerSignal.landmarkId === vis.id && this.playerSignal.type === "costly_signal";
        const hasCheap = vis.state.incomingSignal === "cheap_talk" || this.playerSignal.landmarkId === vis.id && this.playerSignal.type === "cheap_talk";
        const isHinted = !vis.state.closed && (this.hintActive && vis.state.subtleHint || this.tutorialHighlight === vis.id || this.currentScenario.id === 1 && vis.state.subtleHint);
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.1 + vis.x * 0.01);
        if (isHinted) {
          vis.glowRing.setScale(0.95 + pulse * 0.22);
          vis.glowRing.setFillStyle(15906891, 0.1 + pulse * 0.14);
          vis.glowRing.setStrokeStyle(3.5, 15906891, 0.45 + pulse * 0.4);
        } else if (isHovered && !vis.state.closed) {
          vis.glowRing.setScale(1.06);
          vis.glowRing.setFillStyle(3126200, 0.14);
          vis.glowRing.setStrokeStyle(3, 3126200, 0.65);
        } else {
          vis.glowRing.setScale(1);
          vis.glowRing.setFillStyle(15906891, 0);
          vis.glowRing.setStrokeStyle(2, 15906891, 0.12);
        }
        if (isSelected) {
          vis.selectRing.setScale(1 + Math.sin(this.elapsed * 5) * 0.04);
          vis.selectRing.setStrokeStyle(5, 3126200, 0.95);
          vis.selectRing.setFillStyle(3126200, 0.14);
        } else {
          vis.selectRing.setStrokeStyle(0, 3126200, 0);
          vis.selectRing.setFillStyle(3126200, 0);
        }
        vis.beaconBeam.clear();
        if (hasCostly) {
          const wave = this.elapsed * 0.7 % 1;
          vis.beaconBeam.fillStyle(15906891, 0.22 + 0.08 * pulse);
          vis.beaconBeam.fillTriangle(-24, -10, 24, -10, 0, -210);
          vis.beaconBeam.fillStyle(16773560, 0.34);
          vis.beaconBeam.fillTriangle(-10, -10, 10, -10, 0, -185);
          vis.beaconBeam.lineStyle(4, 15906891, (1 - wave) * 0.85);
          vis.beaconBeam.strokeCircle(0, 10, 48 + wave * 76);
        } else if (hasCheap) {
          const flicker = Math.sin(this.elapsed * 19) > -0.2 ? 0.55 : 0.15;
          const r = 56 + this.elapsed * 40 % 34;
          vis.beaconBeam.lineStyle(2.5, 10135229, flicker);
          vis.beaconBeam.strokeCircle(0, 10, r);
        }
      }
      if (this.fxGraphics) {
        this.fxGraphics.clear();
        if (this.resolveData) {
          this.resolveTimer += dt;
          const progress = import_phaser.default.Math.Clamp(this.resolveTimer / this.resolveDuration, 0, 1);
          const pVis = this.landmarkVisuals.get(this.resolveData.playerLandmark);
          const sVis = this.landmarkVisuals.get(this.resolveData.partnerLandmark);
          if (pVis && sVis) {
            if (this.resolveData.matched) {
              const r1 = 40 + progress * 220;
              const r2 = 20 + Math.max(0, progress - 0.18) * 190;
              this.fxGraphics.lineStyle(8, 15906891, (1 - progress) * 0.95);
              this.fxGraphics.strokeCircle(pVis.x, pVis.y, r1);
              this.fxGraphics.lineStyle(6, 3126200, (1 - progress) * 0.9);
              this.fxGraphics.strokeCircle(pVis.x, pVis.y, r2);
              this.fxGraphics.fillStyle(16774338, (1 - progress * 0.65) * 0.42);
              this.fxGraphics.fillRect(pVis.x - 28, 0, 56, pVis.y);
            } else {
              this.fxGraphics.lineStyle(5, 13193799, 0.85);
              this.fxGraphics.strokeCircle(pVis.x, pVis.y, 76 + Math.sin(this.elapsed * 6) * 5);
              this.fxGraphics.lineStyle(5, 3126200, 0.95);
              this.fxGraphics.strokeCircle(sVis.x, sVis.y, 82 + Math.sin(this.elapsed * 6) * 5);
              const steps = 16;
              const drawnSteps = Math.floor(steps * Math.min(1, progress * 1.4));
              this.fxGraphics.lineStyle(4, 3126200, 0.85);
              for (let i = 0; i < drawnSteps; i += 2) {
                const t0 = i / steps;
                const t1 = Math.min(1, (i + 1) / steps);
                const x0 = import_phaser.default.Math.Linear(pVis.x, sVis.x, t0);
                const y0 = import_phaser.default.Math.Linear(pVis.y, sVis.y, t0) - Math.sin(t0 * Math.PI) * 70;
                const x1 = import_phaser.default.Math.Linear(pVis.x, sVis.x, t1);
                const y1 = import_phaser.default.Math.Linear(pVis.y, sVis.y, t1) - Math.sin(t1 * Math.PI) * 70;
                this.fxGraphics.lineBetween(x0, y0, x1, y1);
              }
            }
          }
          if (progress >= 1 && !this.resolveData.emitted) {
            this.resolveData.emitted = true;
            this.setPhase("debrief");
            gameEvents.emit("round:resolved", {
              matched: this.resolveData.matched,
              playerLandmark: this.resolveData.playerLandmark,
              partnerLandmark: this.resolveData.partnerLandmark,
              partnerThought: this.resolveData.partnerThought,
              pointsEarned: this.resolveData.pointsEarned,
              totalScore: this.totalScore,
              scenario: this.currentScenario
            });
          }
        }
      }
      if (this.weatherGraphics) {
        this.weatherGraphics.clear();
        if (this.currentScenario.weather === "rain") {
          this.weatherGraphics.fillStyle(1781061, 0.22);
          this.weatherGraphics.fillRect(0, 0, MAP_W, MAP_H);
          this.weatherGraphics.lineStyle(2, 12376309, 0.5);
          for (const drop of this.rainDrops) {
            drop.x -= drop.speed * 0.28 * dt;
            drop.y += drop.speed * dt;
            if (drop.y > MAP_H + 20) {
              drop.y = -20;
              drop.x = Math.random() * (MAP_W + 200);
            }
            this.weatherGraphics.lineBetween(drop.x, drop.y, drop.x - drop.len * 0.28, drop.y + drop.len);
          }
        } else if (this.currentScenario.weather === "festival") {
          for (const mote of this.festivalMotes) {
            const glow = 0.35 + 0.45 * Math.sin(this.elapsed * 2.2 + mote.phase);
            const dy = Math.sin(this.elapsed * 1.1 + mote.phase) * 14;
            this.weatherGraphics.fillStyle(mote.color, glow);
            this.weatherGraphics.fillCircle(mote.x, mote.y + dy, mote.r);
          }
        }
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
  };

  // src/data/glossary.ts
  var GLOSSARY_ENTRIES = [
    {
      id: "schelling_focal_point",
      term: "Schelling Focal Point",
      plainDefinition: "An obvious, standout choice that people naturally pick when they cannot talk to each other\u2014like meeting at the tallest clocktower in the middle of town.",
      realWorldExample: "If two friends get separated at a theme park without cell service, both instinctively walk to the main entrance gate or the giant central statue."
    },
    {
      id: "information_asymmetry",
      term: "Information Asymmetry",
      plainDefinition: "When two people see different clues or know different facts. To coordinate, you have to focus on what BOTH of you can see, not just your private clues.",
      realWorldExample: "Picking your favorite secret coffee shop will not work if your friend has never heard of it\u2014choose the big train station everyone knows."
    },
    {
      id: "cultural_convention",
      term: "Cultural Convention",
      plainDefinition: "An unwritten habit or common-sense rule shared by a community that helps strangers act smoothly together without needing instructions.",
      realWorldExample: "Standing on the right side of an escalator so others can walk on the left, or seeking shelter indoors when a sudden rainstorm hits."
    },
    {
      id: "cheap_talk",
      term: "Cheap Talk",
      plainDefinition: "A free message or promise that costs nothing to send. Because anyone can send it\u2014even a joker or someone who might change their mind\u2014it is hard to fully trust.",
      realWorldExample: 'Someone casually texting "yeah maybe I will show up later" takes zero effort, so you cannot be sure they will actually be there.'
    },
    {
      id: "costly_signal",
      term: "Costly Signal",
      plainDefinition: "An action that takes real time, effort, or limited resources. Because it is expensive to fake, it proves you are genuinely committed.",
      realWorldExample: "Buying a train ticket ahead of time, bringing all the supplies for a group project, or lighting a city beacon that uses up your Energy tokens."
    },
    {
      id: "credible_commitment",
      term: "Credible Commitment",
      plainDefinition: "Making a visible, hard-to-undo investment that removes doubt and makes it safe for a partner to trust and coordinate with you.",
      realWorldExample: "Reserving a study room at the library and sharing the confirmation shows teammates you are serious about working together."
    }
  ];

  // src/ui/UIManager.ts
  var UIManager = class {
    scene;
    saveData;
    onSaveChange;
    onScreenChange;
    currentLevelIdx = 0;
    tutorialStepIdx = 0;
    shownPopups = /* @__PURE__ */ new Set();
    // DOM elements
    uiLayer = document.getElementById("ui-layer");
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    btnContinue = document.getElementById("btn-continue");
    hudTop = document.getElementById("hud-top");
    hudLevelPill = document.getElementById("hud-level-pill");
    hudLevelNum = document.getElementById("hud-level-num");
    hudLevelName = document.getElementById("hud-level-name");
    hudScore = document.getElementById("hud-score");
    hudEnergyPill = document.getElementById("hud-energy-pill");
    hudEnergy = document.getElementById("hud-energy");
    btnHint = document.getElementById("btn-hint");
    btnGlossary = document.getElementById("btn-glossary");
    btnMute = document.getElementById("btn-mute");
    objectiveBar = document.getElementById("objective-bar");
    objectiveBadge = document.getElementById("objective-badge");
    objectiveText = document.getElementById("objective-text");
    landmarkPanel = document.getElementById("landmark-panel");
    panelLandmarkName = document.getElementById("panel-landmark-name");
    panelLandmarkTags = document.getElementById("panel-landmark-tags");
    panelLandmarkDesc = document.getElementById("panel-landmark-desc");
    panelActions = document.getElementById("panel-actions");
    modalBackdrop = document.getElementById("modal-backdrop");
    modalContent = document.getElementById("modal-content");
    constructor(scene, saveData, onSaveChange, onScreenChange) {
      this.scene = scene;
      this.saveData = saveData;
      this.onSaveChange = onSaveChange;
      this.onScreenChange = onScreenChange;
      this.bindDOM();
      this.bindEvents();
      this.updateMuteLabel();
    }
    onSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Start Experiment";
      if (this.saveData.completedLevels.length > 0 && this.saveData.highestLevel > 1) {
        this.btnContinue.classList.remove("hidden");
        this.btnContinue.textContent = `Continue (Level ${Math.min(this.saveData.highestLevel, SCENARIOS.length)})`;
      }
    }
    startLevel(levelId) {
      const idx = Math.max(0, Math.min(SCENARIOS.length - 1, levelId - 1));
      this.currentLevelIdx = idx;
      const scenario = SCENARIOS[idx];
      this.titleOverlay.classList.add("hidden");
      this.uiLayer.classList.remove("hidden");
      this.hudTop.classList.remove("hidden");
      this.objectiveBar.classList.remove("hidden");
      this.landmarkPanel.classList.remove("hidden");
      this.closeModal();
      this.onScreenChange("playing");
      this.tutorialStepIdx = scenario.id === 1 ? 1 : 0;
      this.scene.loadScenario(scenario, false);
      if (!this.saveData.unlockedConcepts.includes(scenario.conceptPopup.conceptId)) {
        this.saveData.unlockedConcepts.push(scenario.conceptPopup.conceptId);
        this.onSaveChange(this.saveData);
      }
      this.refreshHUD();
      this.refreshObjectiveBar();
      this.renderEmptyLandmarkPanel();
      if (scenario.id > 1 && !this.shownPopups.has(scenario.id)) {
        this.shownPopups.add(scenario.id);
        this.showConceptPopup(scenario);
      }
    }
    bindDOM() {
      this.btnStart.addEventListener("click", () => {
        void sound.unlockAndStart();
        sound.playSfx("select");
        this.startLevel(1);
      });
      this.btnContinue.addEventListener("click", () => {
        void sound.unlockAndStart();
        sound.playSfx("select");
        this.startLevel(Math.min(this.saveData.highestLevel, SCENARIOS.length));
      });
      this.hudLevelPill.addEventListener("click", () => {
        sound.playSfx("popup");
        this.showLevelSelectModal();
      });
      this.btnHint.addEventListener("click", () => {
        this.scene.revealHint();
        const scenario = SCENARIOS[this.currentLevelIdx];
        this.showHintModal(scenario);
      });
      this.btnGlossary.addEventListener("click", () => {
        sound.playSfx("popup");
        this.showGlossaryModal();
      });
      this.btnMute.addEventListener("click", () => {
        void sound.unlockAndStart();
        sound.toggleMute();
        this.updateMuteLabel();
      });
      this.modalBackdrop.addEventListener("click", (e) => {
        if (e.target === this.modalBackdrop) {
          const dismissible = this.modalBackdrop.dataset.dismissible === "true";
          if (dismissible) this.closeModal();
        }
      });
      window.addEventListener("keydown", (e) => {
        if (!this.titleOverlay.classList.contains("hidden")) {
          if (e.key === "Enter" || e.key === " ") {
            if (!this.btnStart.disabled) {
              e.preventDefault();
              this.btnStart.click();
            }
          }
          return;
        }
        if (!this.modalBackdrop.classList.contains("hidden")) {
          if (e.key === "Escape" && this.modalBackdrop.dataset.dismissible === "true") {
            this.closeModal();
          }
          return;
        }
        const scenario = SCENARIOS[this.currentLevelIdx];
        const openLandmarks = scenario.landmarks.filter((l) => !l.closed);
        if (openLandmarks.length === 0) return;
        if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "d" || e.key === "D") {
          e.preventDefault();
          const cur = this.scene.getSelectedLandmark();
          const curIdx = openLandmarks.findIndex((l) => l.id === cur);
          const next = openLandmarks[(curIdx + 1) % openLandmarks.length];
          this.scene.selectLandmarkById(next.id);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "a" || e.key === "A") {
          e.preventDefault();
          const cur = this.scene.getSelectedLandmark();
          const curIdx = openLandmarks.findIndex((l) => l.id === cur);
          const prev = openLandmarks[(curIdx - 1 + openLandmarks.length) % openLandmarks.length];
          this.scene.selectLandmarkById(prev.id);
        } else if (e.key === "Enter" || e.key === " ") {
          const cur = this.scene.getSelectedLandmark();
          if (cur) {
            e.preventDefault();
            this.scene.confirmMeetingChoice();
          } else {
            e.preventDefault();
            this.scene.selectLandmarkById(openLandmarks[0].id);
          }
        }
      });
    }
    bindEvents() {
      gameEvents.on("landmark:selected", (landmarkId) => {
        const scenario = SCENARIOS[this.currentLevelIdx];
        if (scenario.tutorialSteps && this.tutorialStepIdx < 2) {
          this.tutorialStepIdx = 2;
          this.refreshObjectiveBar();
          if (scenario.id === 1 && !this.shownPopups.has(1)) {
            this.shownPopups.add(1);
            this.showConceptPopup(scenario);
          }
        }
        this.renderSelectedLandmarkPanel(landmarkId);
      });
      gameEvents.on("signal:sent", () => {
        this.refreshHUD();
        const sel = this.scene.getSelectedLandmark();
        if (sel) {
          this.renderSelectedLandmarkPanel(sel);
        }
      });
      gameEvents.on("round:resolved", (payload) => {
        this.refreshHUD();
        if (payload.matched) {
          if (!this.saveData.completedLevels.includes(payload.scenario.id)) {
            this.saveData.completedLevels.push(payload.scenario.id);
          }
          this.saveData.highestLevel = Math.max(
            this.saveData.highestLevel,
            Math.min(SCENARIOS.length, payload.scenario.id + 1)
          );
          this.saveData.bestScore = Math.max(this.saveData.bestScore, payload.totalScore);
          this.onSaveChange(this.saveData);
        }
        this.showDebriefModal(payload);
      });
    }
    updateMuteLabel() {
      const muted = sound.isMuted();
      this.btnMute.textContent = muted ? "\u{1F507} Muted" : "\u{1F50A} Sound";
    }
    refreshHUD() {
      const scenario = SCENARIOS[this.currentLevelIdx];
      this.hudLevelNum.textContent = `LVL ${scenario.id}/${SCENARIOS.length}`;
      this.hudLevelName.textContent = scenario.title;
      this.hudScore.textContent = String(this.scene.getTotalScore());
      if (scenario.playerCanSignal) {
        this.hudEnergyPill.classList.remove("hidden");
        this.hudEnergy.textContent = `\u26A1 ${this.scene.getEnergy()}`;
      } else {
        this.hudEnergyPill.classList.add("hidden");
      }
    }
    refreshObjectiveBar() {
      const scenario = SCENARIOS[this.currentLevelIdx];
      if (scenario.tutorialSteps && scenario.tutorialSteps[this.tutorialStepIdx]) {
        const step = scenario.tutorialSteps[this.tutorialStepIdx];
        this.objectiveBadge.textContent = step.badge;
        this.objectiveBadge.className = "objective-badge tutorial";
        this.objectiveText.textContent = step.text;
        this.scene.setTutorialHighlight(step.highlightLandmark ?? null);
      } else {
        this.objectiveBadge.textContent = scenario.playerCanSignal ? "Signal & Meet" : "Silent Meet";
        this.objectiveBadge.className = "objective-badge";
        this.objectiveText.textContent = scenario.objectiveText;
      }
    }
    renderEmptyLandmarkPanel() {
      const scenario = SCENARIOS[this.currentLevelIdx];
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      this.panelLandmarkName.textContent = isTouch ? "Tap a Landmark on the Map" : "Click a Landmark on the Map";
      this.panelLandmarkTags.innerHTML = "";
      this.panelLandmarkDesc.textContent = scenario.playerCanSignal ? "Inspect landmarks, optionally send a Costly Beacon (2 \u26A1), then confirm where to meet." : "Inspect each landmark\u2019s clues and decide where a stranger would naturally meet you.";
      this.panelActions.innerHTML = "";
    }
    renderSelectedLandmarkPanel(landmarkId) {
      const scenario = SCENARIOS[this.currentLevelIdx];
      const lmState = scenario.landmarks.find((l) => l.id === landmarkId);
      if (!lmState) return;
      const meta = LANDMARK_CATALOG[landmarkId];
      this.panelLandmarkName.textContent = lmState.displayName ?? meta.name;
      this.panelLandmarkTags.innerHTML = lmState.tags.map((t) => `<span class="tag tag-${t.kind}">${t.label}</span>`).join(" ");
      this.panelLandmarkDesc.textContent = lmState.description;
      this.panelActions.innerHTML = "";
      if (lmState.closed) {
        const closedBtn = document.createElement("button");
        closedBtn.className = "btn btn-secondary";
        closedBtn.disabled = true;
        closedBtn.textContent = `\u{1F6A7} ${lmState.closedReason ?? "Closed"}`;
        this.panelActions.appendChild(closedBtn);
        return;
      }
      const activeSignal = this.scene.getPlayerSignal();
      const canSignalNow = scenario.playerCanSignal && activeSignal.type === "none";
      if (canSignalNow) {
        const cheapBtn = document.createElement("button");
        cheapBtn.className = "btn btn-secondary";
        cheapBtn.type = "button";
        cheapBtn.textContent = "\u{1F4AC} Cheap Talk (0 \u26A1)";
        cheapBtn.addEventListener("click", () => {
          this.scene.sendPlayerSignal("cheap_talk");
        });
        this.panelActions.appendChild(cheapBtn);
        const costlyBtn = document.createElement("button");
        costlyBtn.className = "btn btn-teal";
        costlyBtn.type = "button";
        const cost = scenario.costlySignalCost;
        costlyBtn.disabled = this.scene.getEnergy() < cost;
        costlyBtn.textContent = `\u{1F525} Light Costly Beacon (${cost} \u26A1)`;
        costlyBtn.addEventListener("click", () => {
          this.scene.sendPlayerSignal("costly_signal");
        });
        this.panelActions.appendChild(costlyBtn);
      }
      const meetBtn = document.createElement("button");
      meetBtn.className = "btn btn-primary";
      meetBtn.type = "button";
      meetBtn.textContent = "Meet Here!";
      meetBtn.addEventListener("click", () => {
        this.scene.confirmMeetingChoice();
      });
      this.panelActions.appendChild(meetBtn);
    }
    openModal(html, dismissible = true) {
      this.uiLayer.classList.add("hidden");
      this.modalContent.innerHTML = html;
      this.modalBackdrop.dataset.dismissible = dismissible ? "true" : "false";
      this.modalBackdrop.classList.remove("hidden");
    }
    closeModal() {
      this.modalBackdrop.classList.add("hidden");
      this.modalContent.innerHTML = "";
      if (this.titleOverlay.classList.contains("hidden")) {
        this.uiLayer.classList.remove("hidden");
      }
    }
    showConceptPopup(scenario) {
      sound.playSfx("popup");
      const pop = scenario.conceptPopup;
      const isTutorial = scenario.id === 1;
      this.openModal(
        `
      <div class="modal-header">
        <div>
          <div class="modal-eyebrow">${pop.eyebrow} \u2022 Level ${scenario.id}</div>
          <h2 class="modal-title">${pop.title}</h2>
        </div>
      </div>
      <p class="modal-body">${pop.plainExplanation}</p>
      <div class="callout-box">
        <span class="callout-label">Real-World Connection</span>
        ${pop.realWorldExample}
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary" id="modal-got-it" type="button">
          ${isTutorial ? "Start Guided Walkthrough \u2192" : "Got It \u2014 Let\u2019s Coordinate!"}
        </button>
      </div>
    `,
        true
      );
      document.getElementById("modal-got-it")?.addEventListener("click", () => {
        sound.playSfx("select");
        this.closeModal();
        if (isTutorial && this.tutorialStepIdx === 0) {
          this.tutorialStepIdx = 1;
          this.refreshObjectiveBar();
        }
      });
    }
    showHintModal(scenario) {
      this.openModal(
        `
      <div class="modal-header">
        <div>
          <div class="modal-eyebrow">Strategist Hint</div>
          <h2 class="modal-title">${scenario.title}</h2>
        </div>
      </div>
      <p class="modal-body">${scenario.hintText}</p>
      <div class="callout-box gold">
        <span class="callout-label">Map Clue Active</span>
        Subtle golden rings are now pulsing softly around key focal landmarks on the city map.
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary" id="modal-close-hint" type="button">Back to Map</button>
      </div>
    `,
        true
      );
      document.getElementById("modal-close-hint")?.addEventListener("click", () => {
        sound.playSfx("select");
        this.closeModal();
      });
    }
    showDebriefModal(payload) {
      const { matched, playerLandmark, partnerLandmark, partnerThought, pointsEarned, scenario } = payload;
      const playerName = scenario.landmarks.find((l) => l.id === playerLandmark)?.displayName ?? LANDMARK_CATALOG[playerLandmark].name;
      const partnerName = scenario.landmarks.find((l) => l.id === partnerLandmark)?.displayName ?? LANDMARK_CATALOG[partnerLandmark].name;
      const isLastLevel = scenario.id === SCENARIOS.length;
      if (matched) {
        this.openModal(
          `
        <div class="result-banner success">
          <span class="result-icon">\u2728</span>
          <div>
            <div class="modal-eyebrow" style="margin-bottom:2px;">Synchronized \u2022 +${pointsEarned} Sync</div>
            <h2 class="modal-title" style="font-size:22px;">${scenario.debriefSuccess.headline}</h2>
          </div>
        </div>
        <p class="modal-body">
          <strong>You &amp; Stranger both chose:</strong> ${playerName}.<br/>
          <em>\u201C${partnerThought}\u201D</em>
        </p>
        <p class="modal-body">${scenario.debriefSuccess.whyItWorked}</p>
        <div class="callout-box">
          <span class="callout-label">Real-World Principle</span>
          ${scenario.debriefSuccess.realWorldTakeaway}
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="btn-replay-level" type="button">Replay</button>
          <button class="btn btn-primary" id="btn-next-level" type="button">
            ${isLastLevel ? "View Final Summary \u{1F3C6}" : `Next: Level ${scenario.id + 1} \u2192`}
          </button>
        </div>
      `,
          false
        );
        document.getElementById("btn-replay-level")?.addEventListener("click", () => {
          sound.playSfx("select");
          this.startLevel(scenario.id);
        });
        document.getElementById("btn-next-level")?.addEventListener("click", () => {
          sound.playSfx("select");
          if (isLastLevel) {
            this.showCampaignCompleteModal();
          } else {
            this.startLevel(scenario.id + 1);
          }
        });
      } else {
        this.openModal(
          `
        <div class="result-banner miss">
          <span class="result-icon">\u{1F9ED}</span>
          <div>
            <div class="modal-eyebrow" style="color:#962f26;margin-bottom:2px;">Missed Connection</div>
            <h2 class="modal-title" style="font-size:22px;">${scenario.debriefMiss.headline}</h2>
          </div>
        </div>
        <p class="modal-body">
          <strong>You went to:</strong> ${playerName}<br/>
          <strong>Stranger went to:</strong> ${partnerName}<br/>
          <em>\u201C${partnerThought}\u201D</em>
        </p>
        <p class="modal-body">${scenario.debriefMiss.whyItMissed}</p>
        <div class="callout-box gold">
          <span class="callout-label">Strategist Tip</span>
          ${scenario.debriefMiss.tip}
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" id="btn-try-again" type="button">Try Again \u21BB</button>
        </div>
      `,
          false
        );
        document.getElementById("btn-try-again")?.addEventListener("click", () => {
          sound.playSfx("select");
          this.startLevel(scenario.id);
        });
      }
    }
    showGlossaryModal() {
      const itemsHtml = GLOSSARY_ENTRIES.map((entry) => {
        const unlocked = this.saveData.unlockedConcepts.includes(entry.id);
        return `
        <div class="glossary-item ${unlocked ? "unlocked" : ""}">
          <div class="glossary-term">
            <span>${entry.term}</span>
            <span class="tag ${unlocked ? "tag-shared" : "tag-cheap"}">${unlocked ? "\u2713 Discovered" : "Preview"}</span>
          </div>
          <p class="modal-body" style="margin:0 0 6px;font-size:14px;">${entry.plainDefinition}</p>
          <div style="font-size:13px;color:#145e61;"><strong>Example:</strong> ${entry.realWorldExample}</div>
        </div>
      `;
      }).join("");
      this.openModal(
        `
      <div class="modal-header">
        <div>
          <div class="modal-eyebrow">K\u201312 &amp; Family Field Guide</div>
          <h2 class="modal-title">Concept Glossary</h2>
        </div>
        <button class="btn btn-secondary" id="modal-close-glossary" type="button" style="padding:6px 12px;min-height:38px;">\u2715</button>
      </div>
      <div class="glossary-list">${itemsHtml}</div>
      <div class="modal-footer">
        <button class="btn btn-primary" id="modal-done-glossary" type="button">Back to City Map</button>
      </div>
    `,
        true
      );
      const close = () => {
        sound.playSfx("select");
        this.closeModal();
      };
      document.getElementById("modal-close-glossary")?.addEventListener("click", close);
      document.getElementById("modal-done-glossary")?.addEventListener("click", close);
    }
    showLevelSelectModal() {
      const listHtml = SCENARIOS.map((sc) => {
        const done = this.saveData.completedLevels.includes(sc.id);
        const isCurrent = sc.id === SCENARIOS[this.currentLevelIdx].id;
        return `
        <button class="btn level-btn ${isCurrent ? "current" : ""}" data-level="${sc.id}" type="button">
          <div>
            <strong>Level ${sc.id}: ${sc.title}</strong>
            <div style="font-size:12px;color:#525d73;margin-top:2px;">${sc.subtitle}</div>
          </div>
          <span class="tag ${done ? "tag-shared" : "tag-cheap"}">${done ? "\u2713 Synced" : "Play"}</span>
        </button>
      `;
      }).join("");
      this.openModal(
        `
      <div class="modal-header">
        <div>
          <div class="modal-eyebrow">Scenario Lab</div>
          <h2 class="modal-title">Choose a Scenario</h2>
        </div>
        <button class="btn btn-secondary" id="modal-close-levels" type="button" style="padding:6px 12px;min-height:38px;">\u2715</button>
      </div>
      <div class="level-list">${listHtml}</div>
    `,
        true
      );
      document.getElementById("modal-close-levels")?.addEventListener("click", () => {
        sound.playSfx("select");
        this.closeModal();
      });
      this.modalContent.querySelectorAll("[data-level]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.dataset.level);
          sound.playSfx("select");
          this.startLevel(id);
        });
      });
    }
    showCampaignCompleteModal() {
      this.onScreenChange("gameover");
      const score = this.scene.getTotalScore();
      this.openModal(
        `
      <div class="result-banner success">
        <span class="result-icon">\u{1F3C6}</span>
        <div>
          <div class="modal-eyebrow" style="margin-bottom:2px;">Lab Complete</div>
          <h2 class="modal-title">Master of the Clocktower Pact!</h2>
        </div>
      </div>
      <p class="modal-body">
        You completed all ${SCENARIOS.length} coordination scenarios with a Sync Score of <strong>${score}</strong>!
        You discovered how unspoken <strong>Schelling Focal Points</strong>, shared <strong>Cultural Conventions</strong>,
        and honest <strong>Costly Signals</strong> help strangers trust each other every day.
      </p>
      <div class="callout-box">
        <span class="callout-label">Family Discussion Starter</span>
        Next time you visit a busy park, mall, or stadium together, pick your family\u2019s \u201CClocktower\u201D backup meeting spot before splitting up!
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="btn-final-glossary" type="button">\u{1F4D6} Open Glossary</button>
        <button class="btn btn-primary" id="btn-play-again" type="button">Play Again from Level 1</button>
      </div>
    `,
        false
      );
      document.getElementById("btn-final-glossary")?.addEventListener("click", () => {
        sound.playSfx("popup");
        this.showGlossaryModal();
      });
      document.getElementById("btn-play-again")?.addEventListener("click", () => {
        sound.playSfx("select");
        this.scene.setTotalScore(0);
        this.shownPopups.clear();
        this.startLevel(1);
      });
    }
  };

  // src/main.ts
  var SAVE_KEY = "clocktower_pact_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestLevel: 1,
    completedLevels: [],
    bestScore: 0,
    unlockedConcepts: ["schelling_focal_point"]
  };
  async function hydrateSave() {
    try {
      const raw = await loadState(SAVE_KEY, null);
      if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
      return {
        schemaVersion: 1,
        highestLevel: Number.isFinite(raw.highestLevel) ? Math.max(1, Number(raw.highestLevel)) : 1,
        completedLevels: Array.isArray(raw.completedLevels) ? raw.completedLevels.filter((n) => Number.isFinite(n)) : [],
        bestScore: Number.isFinite(raw.bestScore) ? Math.max(0, Number(raw.bestScore)) : 0,
        unlockedConcepts: Array.isArray(raw.unlockedConcepts) ? raw.unlockedConcepts.filter((s) => typeof s === "string") : ["schelling_focal_point"]
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }
  function bootstrap() {
    let saveData = structuredClone(DEFAULT_SAVE);
    let currentScreen = "title";
    const cityScene = new CityMapScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#1a212e",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        roundPixels: false
      },
      scene: [cityScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    const ui = new UIManager(
      cityScene,
      saveData,
      (updated) => {
        saveData = updated;
        void saveState(SAVE_KEY, saveData);
      },
      (screen) => {
        currentScreen = screen;
      }
    );
    gameEvents.on("scene:ready", () => {
      ui.onSceneReady();
    });
    void hydrateSave().then((loaded) => {
      Object.assign(saveData, loaded);
      ui.onSceneReady();
    });
    registerAutoSave(() => ({ [SAVE_KEY]: saveData }), { intervalMs: 15e3 });
    window.game = {
      get state() {
        return {
          screen: currentScreen,
          score: cityScene.getTotalScore(),
          lives: 3,
          level: cityScene.getCurrentScenario().id,
          phase: cityScene.getPhase(),
          energy: cityScene.getEnergy(),
          selectedLandmark: cityScene.getSelectedLandmark(),
          player: { x: 0, y: 0 }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          cityScene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("CityMapScene");
      },
      resume() {
        game.scene.resume("CityMapScene");
      },
      startLevel(levelId) {
        ui.startLevel(levelId);
      }
    };
  }
  bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVhIUERZUC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ2l0eU1hcFNjZW5lLnRzIiwgIi4uL3NyYy9kYXRhL3NjZW5hcmlvcy50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9ldmVudHMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvZ2xvc3NhcnkudHMiLCAiLi4vc3JjL3VpL1VJTWFuYWdlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENpdHlNYXBTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0NpdHlNYXBTY2VuZSc7XG5pbXBvcnQgeyBVSU1hbmFnZXIgfSBmcm9tICcuL3VpL1VJTWFuYWdlcic7XG5pbXBvcnQgeyBnYW1lRXZlbnRzIH0gZnJvbSAnLi9ldmVudHMnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU2F2ZURhdGEsIEdhbWVTY3JlZW4gfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnY2xvY2t0b3dlcl9wYWN0X3NhdmVfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IEdhbWVTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaGVzdExldmVsOiAxLFxuICBjb21wbGV0ZWRMZXZlbHM6IFtdLFxuICBiZXN0U2NvcmU6IDAsXG4gIHVubG9ja2VkQ29uY2VwdHM6IFsnc2NoZWxsaW5nX2ZvY2FsX3BvaW50J10sXG59O1xuXG5hc3luYyBmdW5jdGlvbiBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPEdhbWVTYXZlRGF0YT4ge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPEdhbWVTYXZlRGF0YT4gfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gICAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hlc3RMZXZlbDogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoZXN0TGV2ZWwpID8gTWF0aC5tYXgoMSwgTnVtYmVyKHJhdy5oaWdoZXN0TGV2ZWwpKSA6IDEsXG4gICAgICBjb21wbGV0ZWRMZXZlbHM6IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZExldmVscylcbiAgICAgICAgPyByYXcuY29tcGxldGVkTGV2ZWxzLmZpbHRlcigobik6IG4gaXMgbnVtYmVyID0+IE51bWJlci5pc0Zpbml0ZShuKSlcbiAgICAgICAgOiBbXSxcbiAgICAgIGJlc3RTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5iZXN0U2NvcmUpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5iZXN0U2NvcmUpKSA6IDAsXG4gICAgICB1bmxvY2tlZENvbmNlcHRzOiBBcnJheS5pc0FycmF5KHJhdy51bmxvY2tlZENvbmNlcHRzKVxuICAgICAgICA/IHJhdy51bmxvY2tlZENvbmNlcHRzLmZpbHRlcigocyk6IHMgaXMgc3RyaW5nID0+IHR5cGVvZiBzID09PSAnc3RyaW5nJylcbiAgICAgICAgOiBbJ3NjaGVsbGluZ19mb2NhbF9wb2ludCddLFxuICAgIH07XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgfVxufVxuXG5mdW5jdGlvbiBib290c3RyYXAoKTogdm9pZCB7XG4gIGxldCBzYXZlRGF0YTogR2FtZVNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIGxldCBjdXJyZW50U2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcblxuICBjb25zdCBjaXR5U2NlbmUgPSBuZXcgQ2l0eU1hcFNjZW5lKCk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMxYTIxMmUnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIHJvdW5kUGl4ZWxzOiBmYWxzZSxcbiAgICB9LFxuICAgIHNjZW5lOiBbY2l0eVNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIGNvbnN0IHVpID0gbmV3IFVJTWFuYWdlcihcbiAgICBjaXR5U2NlbmUsXG4gICAgc2F2ZURhdGEsXG4gICAgKHVwZGF0ZWQpID0+IHtcbiAgICAgIHNhdmVEYXRhID0gdXBkYXRlZDtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBzYXZlRGF0YSk7XG4gICAgfSxcbiAgICAoc2NyZWVuKSA9PiB7XG4gICAgICBjdXJyZW50U2NyZWVuID0gc2NyZWVuO1xuICAgIH0sXG4gICk7XG5cbiAgZ2FtZUV2ZW50cy5vbignc2NlbmU6cmVhZHknLCAoKSA9PiB7XG4gICAgdWkub25TY2VuZVJlYWR5KCk7XG4gIH0pO1xuXG4gIC8vIEh5ZHJhdGUgcGVyc2lzdGVudCBzYXZlIGFzeW5jaHJvbm91c2x5IHNvIFBoYXNlciBib290cyBpbW1lZGlhdGVseSBvbiBmcmFtZSAxXG4gIHZvaWQgaHlkcmF0ZVNhdmUoKS50aGVuKChsb2FkZWQpID0+IHtcbiAgICBPYmplY3QuYXNzaWduKHNhdmVEYXRhLCBsb2FkZWQpO1xuICAgIHVpLm9uU2NlbmVSZWFkeSgpO1xuICB9KTtcblxuICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHNhdmVEYXRhIH0pLCB7IGludGVydmFsTXM6IDE1MDAwIH0pO1xuXG4gIC8vIEV4cG9zZSB0eXBlZCB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGRldGVybWluaXN0aWMgdGVzdGluZyBhbmQgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IGN1cnJlbnRTY3JlZW4sXG4gICAgICAgIHNjb3JlOiBjaXR5U2NlbmUuZ2V0VG90YWxTY29yZSgpLFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgbGV2ZWw6IGNpdHlTY2VuZS5nZXRDdXJyZW50U2NlbmFyaW8oKS5pZCxcbiAgICAgICAgcGhhc2U6IGNpdHlTY2VuZS5nZXRQaGFzZSgpLFxuICAgICAgICBlbmVyZ3k6IGNpdHlTY2VuZS5nZXRFbmVyZ3koKSxcbiAgICAgICAgc2VsZWN0ZWRMYW5kbWFyazogY2l0eVNjZW5lLmdldFNlbGVjdGVkTGFuZG1hcmsoKSxcbiAgICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGNpdHlTY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucGF1c2UoJ0NpdHlNYXBTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ0NpdHlNYXBTY2VuZScpO1xuICAgIH0sXG4gICAgc3RhcnRMZXZlbChsZXZlbElkOiBudW1iZXIpIHtcbiAgICAgIHVpLnN0YXJ0TGV2ZWwobGV2ZWxJZCk7XG4gICAgfSxcbiAgfTtcbn1cblxuYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgTEFORE1BUktfQ0FUQUxPRywgU0NFTkFSSU9TIH0gZnJvbSAnLi4vZGF0YS9zY2VuYXJpb3MnO1xuaW1wb3J0IHsgZ2FtZUV2ZW50cyB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQgeyBzb3VuZCB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgTGFuZG1hcmtJZCwgUm91bmRQaGFzZSwgU2NlbmFyaW9Db25maWcsIFNjZW5hcmlvTGFuZG1hcmtTdGF0ZSwgU2lnbmFsVHlwZSB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgTUFQX1cgPSAyMDQ4O1xuY29uc3QgTUFQX0ggPSAxMDI0O1xuXG5pbnRlcmZhY2UgTGFuZG1hcmtWaXN1YWwge1xuICBpZDogTGFuZG1hcmtJZDtcbiAgc3RhdGU6IFNjZW5hcmlvTGFuZG1hcmtTdGF0ZTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGdsb3dSaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBzZWxlY3RSaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBiZWFjb25CZWFtOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGxhYmVsQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgbGFiZWxUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgYmFkZ2VUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dCB8IG51bGw7XG4gIGJhc2VTY2FsZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQ2l0eU1hcFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBtYXBJbWFnZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFuZG1hcmtzTGF5ZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmeEdyYXBoaWNzOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB3ZWF0aGVyR3JhcGhpY3M6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhbmRtYXJrVmlzdWFscyA9IG5ldyBNYXA8TGFuZG1hcmtJZCwgTGFuZG1hcmtWaXN1YWw+KCk7XG5cbiAgcHJpdmF0ZSBjdXJyZW50U2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnID0gU0NFTkFSSU9TWzBdO1xuICBwcml2YXRlIHBoYXNlOiBSb3VuZFBoYXNlID0gJ2ludHJvJztcbiAgcHJpdmF0ZSBzZWxlY3RlZExhbmRtYXJrOiBMYW5kbWFya0lkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG92ZXJlZExhbmRtYXJrOiBMYW5kbWFya0lkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdHV0b3JpYWxIaWdobGlnaHQ6IExhbmRtYXJrSWQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBoaW50QWN0aXZlID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBwbGF5ZXJTaWduYWw6IHsgbGFuZG1hcmtJZDogTGFuZG1hcmtJZCB8IG51bGw7IHR5cGU6IFNpZ25hbFR5cGUgfSA9IHtcbiAgICBsYW5kbWFya0lkOiBudWxsLFxuICAgIHR5cGU6ICdub25lJyxcbiAgfTtcbiAgcHJpdmF0ZSBlbmVyZ3kgPSAwO1xuICBwcml2YXRlIHRvdGFsU2NvcmUgPSAwO1xuXG4gIC8vIFJlc29sdXRpb24gYW5pbWF0aW9uIHN0YXRlXG4gIHByaXZhdGUgcmVzb2x2ZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSByZXNvbHZlRHVyYXRpb24gPSAxLjM1O1xuICBwcml2YXRlIHJlc29sdmVEYXRhOiB7XG4gICAgbWF0Y2hlZDogYm9vbGVhbjtcbiAgICBwbGF5ZXJMYW5kbWFyazogTGFuZG1hcmtJZDtcbiAgICBwYXJ0bmVyTGFuZG1hcms6IExhbmRtYXJrSWQ7XG4gICAgcGFydG5lclRob3VnaHQ6IHN0cmluZztcbiAgICBwb2ludHNFYXJuZWQ6IG51bWJlcjtcbiAgICBlbWl0dGVkOiBib29sZWFuO1xuICB9IHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gQW1iaWVudCBhbmltYXRpb24gY2xvY2tcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSByYWluRHJvcHM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IGxlbjogbnVtYmVyOyBzcGVlZDogbnVtYmVyIH0+ID0gW107XG4gIHByaXZhdGUgZmVzdGl2YWxNb3RlczogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlcjsgcjogbnVtYmVyOyBwaGFzZTogbnVtYmVyOyBjb2xvcjogbnVtYmVyIH0+ID0gW107XG5cbiAgLy8gQ2FtZXJhIGRyYWcgcGFuIHN0YXRlIChmb3IgbmFycm93L3BvcnRyYWl0IHZpZXdwb3J0cylcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ01vdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WCA9IDA7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WSA9IDA7XG4gIHByaXZhdGUgY2FtU3RhcnRTY3JvbGxYID0gMDtcbiAgcHJpdmF0ZSBjYW1TdGFydFNjcm9sbFkgPSAwO1xuXG4gIHByaXZhdGUgaXNTY2VuZVJlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgcGVuZGluZ1NjZW5hcmlvOiB7IHNjZW5hcmlvOiBTY2VuYXJpb0NvbmZpZzsgaXNUaXRsZVByZXZpZXc6IGJvb2xlYW4gfSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQ2l0eU1hcFNjZW5lJyB9KTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnY2l0eV9tYXAnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdjaXR5X21hcCcsICdhc3NldHMvYmFja2dyb3VuZHMvY2l0eV9tYXAucG5nJyk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgbWV0YSBvZiBPYmplY3QudmFsdWVzKExBTkRNQVJLX0NBVEFMT0cpKSB7XG4gICAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKG1ldGEudGV4dHVyZUtleSkpIHtcbiAgICAgICAgdGhpcy5sb2FkLmltYWdlKG1ldGEudGV4dHVyZUtleSwgbWV0YS5zcHJpdGVQYXRoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBzdGF0ZSBzYWZlbHkgZm9yIHNpbmdsZXRvbiBzY2VuZSByZXN0YXJ0c1xuICAgIHRoaXMuaXNTY2VuZVJlYWR5ID0gdHJ1ZTtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMuc2VsZWN0ZWRMYW5kbWFyayA9IG51bGw7XG4gICAgdGhpcy5ob3ZlcmVkTGFuZG1hcmsgPSBudWxsO1xuICAgIHRoaXMudHV0b3JpYWxIaWdobGlnaHQgPSBudWxsO1xuICAgIHRoaXMuaGludEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMucmVzb2x2ZURhdGEgPSBudWxsO1xuICAgIHRoaXMubGFuZG1hcmtWaXN1YWxzLmNsZWFyKCk7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGNpdHkgbWFwXG4gICAgdGhpcy5tYXBJbWFnZSA9IHRoaXMuYWRkLmltYWdlKE1BUF9XIC8gMiwgTUFQX0ggLyAyLCAnY2l0eV9tYXAnKS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMubWFwSW1hZ2Uuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBTdWJ0bGUgd2FybSB2aWduZXR0ZSAvIGF0bW9zcGhlcmljIHRpbnQgZ3JhcGhpY3MgYmVoaW5kIGxhbmRtYXJrc1xuICAgIHRoaXMuZnhHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5sYW5kbWFya3NMYXllciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxMCk7XG4gICAgdGhpcy53ZWF0aGVyR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDI1KTtcblxuICAgIC8vIEluaXRpYWxpemUgd2VhdGhlciBwYXJ0aWNsZSBwb29sc1xuICAgIHRoaXMucmFpbkRyb3BzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4NTsgaSsrKSB7XG4gICAgICB0aGlzLnJhaW5Ecm9wcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSAqIE1BUF9XLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogTUFQX0gsXG4gICAgICAgIGxlbjogMTggKyBNYXRoLnJhbmRvbSgpICogMTgsXG4gICAgICAgIHNwZWVkOiA0ODAgKyBNYXRoLnJhbmRvbSgpICogMjQwLFxuICAgICAgfSk7XG4gICAgfVxuICAgIHRoaXMuZmVzdGl2YWxNb3RlcyA9IFtdO1xuICAgIGNvbnN0IGZlc3RDb2xvcnMgPSBbMHhmMmI4NGIsIDB4ZmZkZjgwLCAweDJmYjNiOCwgMHhmMjdkNjVdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDg7IGkrKykge1xuICAgICAgdGhpcy5mZXN0aXZhbE1vdGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogTUFQX1csXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCkgKiBNQVBfSCxcbiAgICAgICAgcjogMyArIE1hdGgucmFuZG9tKCkgKiA0LjUsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIGNvbG9yOiBmZXN0Q29sb3JzW2kgJSBmZXN0Q29sb3JzLmxlbmd0aF0sXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBDYW1lcmEgYm91bmRzICYgcmVzcG9uc2l2ZSBsYXlvdXRcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRCb3VuZHMoMCwgMCwgTUFQX1csIE1BUF9IKTtcbiAgICB0aGlzLnVwZGF0ZUNhbWVyYUxheW91dCgpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NlbmUgJiYgdGhpcy5jYW1lcmFzPy5tYWluKSB7XG4gICAgICAgIHRoaXMudXBkYXRlQ2FtZXJhTGF5b3V0KCk7XG4gICAgICB9XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgLy8gUG9pbnRlciBkcmFnLXRvLXBhbiBmb3IgcG9ydHJhaXQvem9vbWVkIHBob25lc1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuZHJhZ1N0YXJ0WCA9IHBvaW50ZXIueDtcbiAgICAgIHRoaXMuZHJhZ1N0YXJ0WSA9IHBvaW50ZXIueTtcbiAgICAgIHRoaXMuY2FtU3RhcnRTY3JvbGxYID0gdGhpcy5jYW1lcmFzLm1haW4uc2Nyb2xsWDtcbiAgICAgIHRoaXMuY2FtU3RhcnRTY3JvbGxZID0gdGhpcy5jYW1lcmFzLm1haW4uc2Nyb2xsWTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaXNEcmFnZ2luZyB8fCAhcG9pbnRlci5pc0Rvd24pIHJldHVybjtcbiAgICAgIGNvbnN0IGR4ID0gcG9pbnRlci54IC0gdGhpcy5kcmFnU3RhcnRYO1xuICAgICAgY29uc3QgZHkgPSBwb2ludGVyLnkgLSB0aGlzLmRyYWdTdGFydFk7XG4gICAgICBpZiAoTWF0aC5oeXBvdChkeCwgZHkpID4gOCkge1xuICAgICAgICB0aGlzLmRyYWdNb3ZlZCA9IHRydWU7XG4gICAgICAgIGNvbnN0IHpvb20gPSB0aGlzLmNhbWVyYXMubWFpbi56b29tIHx8IDE7XG4gICAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNjcm9sbFggPSB0aGlzLmNhbVN0YXJ0U2Nyb2xsWCAtIGR4IC8gem9vbTtcbiAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2Nyb2xsWSA9IHRoaXMuY2FtU3RhcnRTY3JvbGxZIC0gZHkgLyB6b29tO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuaXNTY2VuZVJlYWR5ID0gZmFsc2U7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gQXBwbHkgcXVldWVkIHNjZW5hcmlvIGlmIHN0YXJ0TGV2ZWwgd2FzIGludm9rZWQgZWFybHksIG90aGVyd2lzZSBzaG93IExldmVsIDEgdGl0bGUgcHJldmlld1xuICAgIGlmICh0aGlzLnBlbmRpbmdTY2VuYXJpbykge1xuICAgICAgY29uc3QgcXVldWVkID0gdGhpcy5wZW5kaW5nU2NlbmFyaW87XG4gICAgICB0aGlzLnBlbmRpbmdTY2VuYXJpbyA9IG51bGw7XG4gICAgICB0aGlzLmxvYWRTY2VuYXJpbyhxdWV1ZWQuc2NlbmFyaW8sIHF1ZXVlZC5pc1RpdGxlUHJldmlldyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubG9hZFNjZW5hcmlvKFNDRU5BUklPU1swXSwgdHJ1ZSk7XG4gICAgfVxuICAgIGdhbWVFdmVudHMuZW1pdCgnc2NlbmU6cmVhZHknKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVDYW1lcmFMYXlvdXQoKTogdm9pZCB7XG4gICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzLm1haW47XG4gICAgY29uc3QgdncgPSBNYXRoLm1heCgzMjAsIHRoaXMuc2NhbGUud2lkdGgpO1xuICAgIGNvbnN0IHZoID0gTWF0aC5tYXgoMjgwLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICBjb25zdCBzY2FsZVggPSB2dyAvIE1BUF9XO1xuICAgIGNvbnN0IHNjYWxlWSA9IHZoIC8gTUFQX0g7XG5cbiAgICAvLyBGaWxsIHZpZXdwb3J0IGNsZWFubHkgYWNyb3NzIGRlc2t0b3AsIGxhbmRzY2FwZSBwaG9uZSwgYW5kIHBvcnRyYWl0IHBob25lIChkcmFnLXBhbiBlbmFibGVkIG9uIHBvcnRyYWl0KVxuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSB2aCA+IHZ3ICogMS4xNTtcbiAgICBjb25zdCB6b29tID0gaXNQb3J0cmFpdCA/IE1hdGgubWF4KHNjYWxlWSwgc2NhbGVYICogMS41NSkgOiBNYXRoLm1heChzY2FsZVgsIHNjYWxlWSk7XG5cbiAgICBjYW0uc2V0Wm9vbShQaGFzZXIuTWF0aC5DbGFtcCh6b29tLCAwLjM1LCAxLjM1KSk7XG4gICAgY2FtLmNlbnRlck9uKE1BUF9XICogKGlzUG9ydHJhaXQgPyAwLjQyIDogMC41KSwgTUFQX0ggKiAwLjQ4KTtcbiAgfVxuXG4gIHB1YmxpYyBsb2FkU2NlbmFyaW8oc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnLCBpc1RpdGxlUHJldmlldyA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50U2NlbmFyaW8gPSBzY2VuYXJpbztcbiAgICBpZiAoIXRoaXMuaXNTY2VuZVJlYWR5KSB7XG4gICAgICB0aGlzLnBlbmRpbmdTY2VuYXJpbyA9IHsgc2NlbmFyaW8sIGlzVGl0bGVQcmV2aWV3IH07XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuc2VsZWN0ZWRMYW5kbWFyayA9IG51bGw7XG4gICAgdGhpcy5ob3ZlcmVkTGFuZG1hcmsgPSBudWxsO1xuICAgIHRoaXMudHV0b3JpYWxIaWdobGlnaHQgPSBzY2VuYXJpby50dXRvcmlhbFN0ZXBzPy5bMV0/LmhpZ2hsaWdodExhbmRtYXJrID8/IG51bGw7XG4gICAgdGhpcy5oaW50QWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5wbGF5ZXJTaWduYWwgPSB7IGxhbmRtYXJrSWQ6IG51bGwsIHR5cGU6ICdub25lJyB9O1xuICAgIHRoaXMuZW5lcmd5ID0gc2NlbmFyaW8uc3RhcnRpbmdFbmVyZ3k7XG4gICAgdGhpcy5yZXNvbHZlRGF0YSA9IG51bGw7XG4gICAgdGhpcy5yZXNvbHZlVGltZXIgPSAwO1xuXG4gICAgdGhpcy5zZXRQaGFzZShpc1RpdGxlUHJldmlldyA/ICdpbnRybycgOiBzY2VuYXJpby5wbGF5ZXJDYW5TaWduYWwgPyAnc2lnbmFsJyA6ICdjaG9vc2UnKTtcblxuICAgIC8vIENsZWFyIHByZXZpb3VzIGxhbmRtYXJrc1xuICAgIGlmICh0aGlzLmxhbmRtYXJrc0xheWVyKSB7XG4gICAgICB0aGlzLmxhbmRtYXJrc0xheWVyLnJlbW92ZUFsbCh0cnVlKTtcbiAgICB9XG4gICAgdGhpcy5sYW5kbWFya1Zpc3VhbHMuY2xlYXIoKTtcblxuICAgIC8vIEJ1aWxkIGxhbmRtYXJrcyBmb3IgdGhpcyBzY2VuYXJpb1xuICAgIGZvciAoY29uc3QgbG1TdGF0ZSBvZiBzY2VuYXJpby5sYW5kbWFya3MpIHtcbiAgICAgIHRoaXMuY3JlYXRlTGFuZG1hcmtWaXN1YWwobG1TdGF0ZSk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVDYW1lcmFMYXlvdXQoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQaGFzZShwaGFzZTogUm91bmRQaGFzZSk6IHZvaWQge1xuICAgIHRoaXMucGhhc2UgPSBwaGFzZTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3BoYXNlOmNoYW5nZWQnLCBwaGFzZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0VHV0b3JpYWxIaWdobGlnaHQobGFuZG1hcmtJZDogTGFuZG1hcmtJZCB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsSGlnaGxpZ2h0ID0gbGFuZG1hcmtJZDtcbiAgfVxuXG4gIHB1YmxpYyByZXZlYWxIaW50KCk6IHZvaWQge1xuICAgIHRoaXMuaGludEFjdGl2ZSA9IHRydWU7XG4gICAgc291bmQucGxheVNmeCgncG9wdXAnKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRFbmVyZ3koKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5lbmVyZ3k7XG4gIH1cblxuICBwdWJsaWMgZ2V0U2VsZWN0ZWRMYW5kbWFyaygpOiBMYW5kbWFya0lkIHwgbnVsbCB7XG4gICAgcmV0dXJuIHRoaXMuc2VsZWN0ZWRMYW5kbWFyaztcbiAgfVxuXG4gIHB1YmxpYyBnZXRQbGF5ZXJTaWduYWwoKTogeyBsYW5kbWFya0lkOiBMYW5kbWFya0lkIHwgbnVsbDsgdHlwZTogU2lnbmFsVHlwZSB9IHtcbiAgICByZXR1cm4geyAuLi50aGlzLnBsYXllclNpZ25hbCB9O1xuICB9XG5cbiAgcHVibGljIGdldFBoYXNlKCk6IFJvdW5kUGhhc2Uge1xuICAgIHJldHVybiB0aGlzLnBoYXNlO1xuICB9XG5cbiAgcHVibGljIGdldEN1cnJlbnRTY2VuYXJpbygpOiBTY2VuYXJpb0NvbmZpZyB7XG4gICAgcmV0dXJuIHRoaXMuY3VycmVudFNjZW5hcmlvO1xuICB9XG5cbiAgcHVibGljIGdldFRvdGFsU2NvcmUoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy50b3RhbFNjb3JlO1xuICB9XG5cbiAgcHVibGljIHNldFRvdGFsU2NvcmUoc2NvcmU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudG90YWxTY29yZSA9IHNjb3JlO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdExhbmRtYXJrQnlJZChpZDogTGFuZG1hcmtJZCk6IHZvaWQge1xuICAgIGNvbnN0IHZpcyA9IHRoaXMubGFuZG1hcmtWaXN1YWxzLmdldChpZCk7XG4gICAgaWYgKCF2aXMpIHJldHVybjtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3Jlc29sdmluZycgfHwgdGhpcy5waGFzZSA9PT0gJ2RlYnJpZWYnKSByZXR1cm47XG5cbiAgICB0aGlzLnNlbGVjdGVkTGFuZG1hcmsgPSBpZDtcbiAgICBzb3VuZC5wbGF5U2Z4KCdzZWxlY3QnKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ2xhbmRtYXJrOnNlbGVjdGVkJywgaWQpO1xuXG4gICAgLy8gU3VidGxlIGJvdW5jZSBmZWVkYmFjayBvbiBzZWxlY3Rpb25cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdmlzLnNwcml0ZSxcbiAgICAgIHNjYWxlWDogdmlzLmJhc2VTY2FsZSAqIDEuMTIsXG4gICAgICBzY2FsZVk6IHZpcy5iYXNlU2NhbGUgKiAxLjEyLFxuICAgICAgZHVyYXRpb246IDEzMCxcbiAgICAgIHlveW86IHRydWUsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZW5kUGxheWVyU2lnbmFsKHR5cGU6IFNpZ25hbFR5cGUpOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuc2VsZWN0ZWRMYW5kbWFyaykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnc2lnbmFsJyAmJiB0aGlzLnBoYXNlICE9PSAnY2hvb3NlJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHZpcyA9IHRoaXMubGFuZG1hcmtWaXN1YWxzLmdldCh0aGlzLnNlbGVjdGVkTGFuZG1hcmspO1xuICAgIGlmICghdmlzIHx8IHZpcy5zdGF0ZS5jbG9zZWQpIHJldHVybiBmYWxzZTtcblxuICAgIGlmICh0eXBlID09PSAnY29zdGx5X3NpZ25hbCcpIHtcbiAgICAgIGlmICh0aGlzLmVuZXJneSA8IHRoaXMuY3VycmVudFNjZW5hcmlvLmNvc3RseVNpZ25hbENvc3QpIHJldHVybiBmYWxzZTtcbiAgICAgIHRoaXMuZW5lcmd5IC09IHRoaXMuY3VycmVudFNjZW5hcmlvLmNvc3RseVNpZ25hbENvc3Q7XG4gICAgICBzb3VuZC5wbGF5U2Z4KCdjb3N0bHlfc2lnbmFsJyk7XG4gICAgfSBlbHNlIGlmICh0eXBlID09PSAnY2hlYXBfdGFsaycpIHtcbiAgICAgIHNvdW5kLnBsYXlTZngoJ2NoZWFwX3RhbGsnKTtcbiAgICB9XG5cbiAgICB0aGlzLnBsYXllclNpZ25hbCA9IHsgbGFuZG1hcmtJZDogdGhpcy5zZWxlY3RlZExhbmRtYXJrLCB0eXBlIH07XG4gICAgdGhpcy5zZXRQaGFzZSgnY2hvb3NlJyk7XG5cbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3NpZ25hbDpzZW50Jywge1xuICAgICAgbGFuZG1hcmtJZDogdGhpcy5zZWxlY3RlZExhbmRtYXJrLFxuICAgICAgdHlwZSxcbiAgICAgIGVuZXJneUxlZnQ6IHRoaXMuZW5lcmd5LFxuICAgIH0pO1xuXG4gICAgLy8gVXBkYXRlIGJhZGdlIHRleHQgb24gdGhlIGxhbmRtYXJrXG4gICAgdGhpcy5yZWZyZXNoTGFuZG1hcmtCYWRnZXMoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBjb25maXJtTWVldGluZ0Nob2ljZSgpOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuc2VsZWN0ZWRMYW5kbWFyaykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnY2hvb3NlJyAmJiB0aGlzLnBoYXNlICE9PSAnc2lnbmFsJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHZpcyA9IHRoaXMubGFuZG1hcmtWaXN1YWxzLmdldCh0aGlzLnNlbGVjdGVkTGFuZG1hcmspO1xuICAgIGlmICghdmlzIHx8IHZpcy5zdGF0ZS5jbG9zZWQpIHJldHVybiBmYWxzZTtcblxuICAgIGNvbnN0IHBhcnRuZXJSZXN1bHQgPSB0aGlzLmN1cnJlbnRTY2VuYXJpby5yZXNvbHZlUGFydG5lckNob2ljZSh0aGlzLnBsYXllclNpZ25hbCk7XG4gICAgY29uc3QgbWF0Y2hlZCA9IHBhcnRuZXJSZXN1bHQucGFydG5lckxhbmRtYXJrID09PSB0aGlzLnNlbGVjdGVkTGFuZG1hcms7XG4gICAgY29uc3QgcG9pbnRzRWFybmVkID0gbWF0Y2hlZCA/ICh0aGlzLnBsYXllclNpZ25hbC50eXBlID09PSAnY29zdGx5X3NpZ25hbCcgPyAxNTAgOiAxMDApIDogMDtcblxuICAgIGlmIChtYXRjaGVkKSB7XG4gICAgICB0aGlzLnRvdGFsU2NvcmUgKz0gcG9pbnRzRWFybmVkO1xuICAgICAgc291bmQucGxheVNmeCgnc3luY19zdWNjZXNzJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNvdW5kLnBsYXlTZngoJ3N5bmNfbWlzcycpO1xuICAgIH1cblxuICAgIHRoaXMucmVzb2x2ZURhdGEgPSB7XG4gICAgICBtYXRjaGVkLFxuICAgICAgcGxheWVyTGFuZG1hcms6IHRoaXMuc2VsZWN0ZWRMYW5kbWFyayxcbiAgICAgIHBhcnRuZXJMYW5kbWFyazogcGFydG5lclJlc3VsdC5wYXJ0bmVyTGFuZG1hcmssXG4gICAgICBwYXJ0bmVyVGhvdWdodDogcGFydG5lclJlc3VsdC5wYXJ0bmVyVGhvdWdodCxcbiAgICAgIHBvaW50c0Vhcm5lZCxcbiAgICAgIGVtaXR0ZWQ6IGZhbHNlLFxuICAgIH07XG4gICAgdGhpcy5yZXNvbHZlVGltZXIgPSAwO1xuICAgIHRoaXMuc2V0UGhhc2UoJ3Jlc29sdmluZycpO1xuXG4gICAgLy8gRmxvYXRpbmcgZmVlZGJhY2sgdGV4dCByaWdodCBvdmVyIHRoZSBjaG9zZW4gbGFuZG1hcmtcbiAgICBjb25zdCB0YXJnZXRWaXMgPSB0aGlzLmxhbmRtYXJrVmlzdWFscy5nZXQodGhpcy5zZWxlY3RlZExhbmRtYXJrKTtcbiAgICBpZiAodGFyZ2V0VmlzKSB7XG4gICAgICBjb25zdCBmbG9hdFRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChcbiAgICAgICAgICB0YXJnZXRWaXMueCxcbiAgICAgICAgICB0YXJnZXRWaXMueSAtIDc0LFxuICAgICAgICAgIG1hdGNoZWQgPyBgKyR7cG9pbnRzRWFybmVkfSBTWU5DIWAgOiAnTUlTU0VEIScsXG4gICAgICAgICAge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgICAgICBmb250U2l6ZTogJzM0cHgnLFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogbWF0Y2hlZCA/ICcjZmZmOGQ2JyA6ICcjZmZkMmNjJyxcbiAgICAgICAgICAgIHN0cm9rZTogbWF0Y2hlZCA/ICcjMWI2ZjczJyA6ICcjN2QyODIwJyxcbiAgICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogNixcbiAgICAgICAgICB9LFxuICAgICAgICApXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0RGVwdGgoMzUpO1xuXG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBmbG9hdFRleHQsXG4gICAgICAgIHk6IHRhcmdldFZpcy55IC0gMTM4LFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgZHVyYXRpb246IDEzMDAsXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gZmxvYXRUZXh0LmRlc3Ryb3koKSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVMYW5kbWFya1Zpc3VhbChsbVN0YXRlOiBTY2VuYXJpb0xhbmRtYXJrU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBtZXRhID0gTEFORE1BUktfQ0FUQUxPR1tsbVN0YXRlLmlkXTtcbiAgICBjb25zdCB4ID0gTWF0aC5yb3VuZChtZXRhLm54ICogTUFQX1cpO1xuICAgIGNvbnN0IHkgPSBNYXRoLnJvdW5kKG1ldGEubnkgKiBNQVBfSCk7XG4gICAgY29uc3QgZGlzcGxheU5hbWUgPSBsbVN0YXRlLmRpc3BsYXlOYW1lID8/IG1ldGEubmFtZTtcblxuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcih4LCB5KTtcblxuICAgIC8vIFN1YnRsZSBncm91bmQgZ2xvdyByaW5nXG4gICAgY29uc3QgZ2xvd1JpbmcgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMTIsIDY2LCAweGYyYjg0YiwgMC4wKTtcbiAgICBnbG93UmluZy5zZXRTdHJva2VTdHlsZSgzLCAweGYyYjg0YiwgMC4zKTtcblxuICAgIC8vIEFjdGl2ZSBzZWxlY3Rpb24gcmluZ1xuICAgIGNvbnN0IHNlbGVjdFJpbmcgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMTIsIDc0LCAweDJmYjNiOCwgMC4wKTtcbiAgICBzZWxlY3RSaW5nLnNldFN0cm9rZVN0eWxlKDUsIDB4ZjJiODRiLCAwLjApO1xuXG4gICAgLy8gQmVhY29uIGJlYW0gZ3JhcGhpY3MgKGRyYXduIGR5bmFtaWNhbGx5IHBlciBmcmFtZSlcbiAgICBjb25zdCBiZWFjb25CZWFtID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIC8vIExhbmRtYXJrIHNwcml0ZVxuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIG1ldGEudGV4dHVyZUtleSkuc2V0T3JpZ2luKDAuNSwgMC41Nik7XG4gICAgc3ByaXRlLnNldFNjYWxlKG1ldGEuYmFzZVNjYWxlKTtcbiAgICBpZiAobG1TdGF0ZS5jbG9zZWQpIHtcbiAgICAgIHNwcml0ZS5zZXRUaW50KDB4OWE4ZjgyKTtcbiAgICAgIHNwcml0ZS5zZXRBbHBoYSgwLjc1KTtcbiAgICB9XG5cbiAgICAvLyBDcmlzcCBsYWJlbCBwaWxsIGJlbG93IGxhbmRtYXJrXG4gICAgY29uc3QgbGFiZWxUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDc0LCBkaXNwbGF5TmFtZSwge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICBjb2xvcjogJyNmYmY2ZWInLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICBjb25zdCBwYWRYID0gMTQ7XG4gICAgY29uc3QgcGFkWSA9IDY7XG4gICAgY29uc3QgbHcgPSBsYWJlbFRleHQud2lkdGggKyBwYWRYICogMjtcbiAgICBjb25zdCBsaCA9IGxhYmVsVGV4dC5oZWlnaHQgKyBwYWRZICogMjtcblxuICAgIGNvbnN0IGxhYmVsQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGxhYmVsQmcuZmlsbFN0eWxlKGxtU3RhdGUuY2xvc2VkID8gMHg0YTM1MzMgOiAweDFhMjIzMiwgMC45KTtcbiAgICBsYWJlbEJnLmxpbmVTdHlsZSgyLCBsbVN0YXRlLmNsb3NlZCA/IDB4Yzk1MjQ3IDogMHhmMmI4NGIsIDAuNzgpO1xuICAgIGxhYmVsQmcuZmlsbFJvdW5kZWRSZWN0KC1sdyAvIDIsIDc0IC0gbGggLyAyLCBsdywgbGgsIDEwKTtcbiAgICBsYWJlbEJnLnN0cm9rZVJvdW5kZWRSZWN0KC1sdyAvIDIsIDc0IC0gbGggLyAyLCBsdywgbGgsIDEwKTtcblxuICAgIC8vIE9wdGlvbmFsIHRvcCBzdGF0dXMgYmFkZ2UgKENsb3NlZCAvIEluY29taW5nIFNpZ25hbClcbiAgICBsZXQgYmFkZ2VUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dCB8IG51bGwgPSBudWxsO1xuICAgIGNvbnN0IGluaXRpYWxCYWRnZSA9IHRoaXMuZ2V0QmFkZ2VMYWJlbChsbVN0YXRlKTtcbiAgICBpZiAoaW5pdGlhbEJhZGdlKSB7XG4gICAgICBiYWRnZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAtODIsIGluaXRpYWxCYWRnZS50ZXh0LCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE3cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiBpbml0aWFsQmFkZ2UuYmcsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiAxMCwgeTogNCB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB9XG5cbiAgICBjb250YWluZXIuYWRkKFtnbG93UmluZywgc2VsZWN0UmluZywgYmVhY29uQmVhbSwgc3ByaXRlLCBsYWJlbEJnLCBsYWJlbFRleHRdKTtcbiAgICBpZiAoYmFkZ2VUZXh0KSBjb250YWluZXIuYWRkKGJhZGdlVGV4dCk7XG5cbiAgICAvLyBHZW5lcm91cyBpbnRlcmFjdGl2ZSBoaXQgYXJlYSBmb3IgbW91c2UgJiB0b3VjaFxuICAgIGNvbnN0IGhpdFpvbmUgPSB0aGlzLmFkZC5jaXJjbGUoMCwgOCwgODYsIDB4ZmZmZmZmLCAwLjAwMSkuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIGNvbnRhaW5lci5hZGQoaGl0Wm9uZSk7XG5cbiAgICBoaXRab25lLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgIHRoaXMuaG92ZXJlZExhbmRtYXJrID0gbG1TdGF0ZS5pZDtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgnbGFuZG1hcms6aG92ZXJlZCcsIGxtU3RhdGUuaWQpO1xuICAgIH0pO1xuICAgIGhpdFpvbmUub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5ob3ZlcmVkTGFuZG1hcmsgPT09IGxtU3RhdGUuaWQpIHtcbiAgICAgICAgdGhpcy5ob3ZlcmVkTGFuZG1hcmsgPSBudWxsO1xuICAgICAgICBnYW1lRXZlbnRzLmVtaXQoJ2xhbmRtYXJrOmhvdmVyZWQnLCBudWxsKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICBoaXRab25lLm9uKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5kcmFnTW92ZWQpIHJldHVybjtcbiAgICAgIHRoaXMuc2VsZWN0TGFuZG1hcmtCeUlkKGxtU3RhdGUuaWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sYW5kbWFya3NMYXllcj8uYWRkKGNvbnRhaW5lcik7XG5cbiAgICB0aGlzLmxhbmRtYXJrVmlzdWFscy5zZXQobG1TdGF0ZS5pZCwge1xuICAgICAgaWQ6IGxtU3RhdGUuaWQsXG4gICAgICBzdGF0ZTogbG1TdGF0ZSxcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgY29udGFpbmVyLFxuICAgICAgc3ByaXRlLFxuICAgICAgZ2xvd1JpbmcsXG4gICAgICBzZWxlY3RSaW5nLFxuICAgICAgYmVhY29uQmVhbSxcbiAgICAgIGxhYmVsQmcsXG4gICAgICBsYWJlbFRleHQsXG4gICAgICBiYWRnZVRleHQsXG4gICAgICBiYXNlU2NhbGU6IG1ldGEuYmFzZVNjYWxlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRCYWRnZUxhYmVsKGxtU3RhdGU6IFNjZW5hcmlvTGFuZG1hcmtTdGF0ZSk6IHsgdGV4dDogc3RyaW5nOyBiZzogc3RyaW5nIH0gfCBudWxsIHtcbiAgICBpZiAobG1TdGF0ZS5jbG9zZWQpIHtcbiAgICAgIHJldHVybiB7IHRleHQ6IGBcdUQ4M0RcdURFQTcgJHtsbVN0YXRlLmNsb3NlZFJlYXNvbiA/PyAnQ2xvc2VkJ31gLCBiZzogJyM5ZTM4MmYnIH07XG4gICAgfVxuICAgIGlmICh0aGlzLnBsYXllclNpZ25hbC5sYW5kbWFya0lkID09PSBsbVN0YXRlLmlkICYmIHRoaXMucGxheWVyU2lnbmFsLnR5cGUgPT09ICdjb3N0bHlfc2lnbmFsJykge1xuICAgICAgcmV0dXJuIHsgdGV4dDogJ1x1RDgzRFx1REQyNSBZb3VyIENvc3RseSBCZWFjb24nLCBiZzogJyNiODcxMTQnIH07XG4gICAgfVxuICAgIGlmICh0aGlzLnBsYXllclNpZ25hbC5sYW5kbWFya0lkID09PSBsbVN0YXRlLmlkICYmIHRoaXMucGxheWVyU2lnbmFsLnR5cGUgPT09ICdjaGVhcF90YWxrJykge1xuICAgICAgcmV0dXJuIHsgdGV4dDogJ1x1RDgzRFx1RENBQyBZb3VyIENoZWFwIFRhbGsnLCBiZzogJyM1NTYwNzUnIH07XG4gICAgfVxuICAgIGlmIChsbVN0YXRlLmluY29taW5nU2lnbmFsID09PSAnY29zdGx5X3NpZ25hbCcpIHtcbiAgICAgIHJldHVybiB7IHRleHQ6ICdcdUQ4M0RcdUREMjUgQ29zdGx5IEJlYWNvbiAoMiBcdTI2QTEpJywgYmc6ICcjYjg3MTE0JyB9O1xuICAgIH1cbiAgICBpZiAobG1TdGF0ZS5pbmNvbWluZ1NpZ25hbCA9PT0gJ2NoZWFwX3RhbGsnKSB7XG4gICAgICByZXR1cm4geyB0ZXh0OiAnXHVEODNEXHVEQ0FDIENoZWFwIFRhbGsgKDAgXHUyNkExKScsIGJnOiAnIzU1NjA3NScgfTtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hMYW5kbWFya0JhZGdlcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHZpcyBvZiB0aGlzLmxhbmRtYXJrVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgY29uc3QgaW5mbyA9IHRoaXMuZ2V0QmFkZ2VMYWJlbCh2aXMuc3RhdGUpO1xuICAgICAgaWYgKHZpcy5iYWRnZVRleHQpIHtcbiAgICAgICAgdmlzLmJhZGdlVGV4dC5kZXN0cm95KCk7XG4gICAgICAgIHZpcy5iYWRnZVRleHQgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGluZm8pIHtcbiAgICAgICAgdmlzLmJhZGdlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQoMCwgLTgyLCBpbmZvLnRleHQsIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICBmb250U2l6ZTogJzE3cHgnLFxuICAgICAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogaW5mby5iZyxcbiAgICAgICAgICAgIHBhZGRpbmc6IHsgeDogMTAsIHk6IDQgfSxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgICB2aXMuY29udGFpbmVyLmFkZCh2aXMuYmFkZ2VUZXh0KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIEFuaW1hdGUgZWFjaCBsYW5kbWFya1xuICAgIGZvciAoY29uc3QgdmlzIG9mIHRoaXMubGFuZG1hcmtWaXN1YWxzLnZhbHVlcygpKSB7XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gdGhpcy5zZWxlY3RlZExhbmRtYXJrID09PSB2aXMuaWQ7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSB0aGlzLmhvdmVyZWRMYW5kbWFyayA9PT0gdmlzLmlkO1xuICAgICAgY29uc3QgaGFzQ29zdGx5ID1cbiAgICAgICAgdmlzLnN0YXRlLmluY29taW5nU2lnbmFsID09PSAnY29zdGx5X3NpZ25hbCcgfHxcbiAgICAgICAgKHRoaXMucGxheWVyU2lnbmFsLmxhbmRtYXJrSWQgPT09IHZpcy5pZCAmJiB0aGlzLnBsYXllclNpZ25hbC50eXBlID09PSAnY29zdGx5X3NpZ25hbCcpO1xuICAgICAgY29uc3QgaGFzQ2hlYXAgPVxuICAgICAgICB2aXMuc3RhdGUuaW5jb21pbmdTaWduYWwgPT09ICdjaGVhcF90YWxrJyB8fFxuICAgICAgICAodGhpcy5wbGF5ZXJTaWduYWwubGFuZG1hcmtJZCA9PT0gdmlzLmlkICYmIHRoaXMucGxheWVyU2lnbmFsLnR5cGUgPT09ICdjaGVhcF90YWxrJyk7XG4gICAgICBjb25zdCBpc0hpbnRlZCA9XG4gICAgICAgICF2aXMuc3RhdGUuY2xvc2VkICYmXG4gICAgICAgICgodGhpcy5oaW50QWN0aXZlICYmIHZpcy5zdGF0ZS5zdWJ0bGVIaW50KSB8fFxuICAgICAgICAgIHRoaXMudHV0b3JpYWxIaWdobGlnaHQgPT09IHZpcy5pZCB8fFxuICAgICAgICAgICh0aGlzLmN1cnJlbnRTY2VuYXJpby5pZCA9PT0gMSAmJiB2aXMuc3RhdGUuc3VidGxlSGludCkpO1xuXG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuMSArIHZpcy54ICogMC4wMSk7XG5cbiAgICAgIC8vIEFtYmllbnQgc3VidGxlIGhpbnQgcmluZ1xuICAgICAgaWYgKGlzSGludGVkKSB7XG4gICAgICAgIHZpcy5nbG93UmluZy5zZXRTY2FsZSgwLjk1ICsgcHVsc2UgKiAwLjIyKTtcbiAgICAgICAgdmlzLmdsb3dSaW5nLnNldEZpbGxTdHlsZSgweGYyYjg0YiwgMC4xICsgcHVsc2UgKiAwLjE0KTtcbiAgICAgICAgdmlzLmdsb3dSaW5nLnNldFN0cm9rZVN0eWxlKDMuNSwgMHhmMmI4NGIsIDAuNDUgKyBwdWxzZSAqIDAuNCk7XG4gICAgICB9IGVsc2UgaWYgKGlzSG92ZXJlZCAmJiAhdmlzLnN0YXRlLmNsb3NlZCkge1xuICAgICAgICB2aXMuZ2xvd1Jpbmcuc2V0U2NhbGUoMS4wNik7XG4gICAgICAgIHZpcy5nbG93UmluZy5zZXRGaWxsU3R5bGUoMHgyZmIzYjgsIDAuMTQpO1xuICAgICAgICB2aXMuZ2xvd1Jpbmcuc2V0U3Ryb2tlU3R5bGUoMywgMHgyZmIzYjgsIDAuNjUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdmlzLmdsb3dSaW5nLnNldFNjYWxlKDEpO1xuICAgICAgICB2aXMuZ2xvd1Jpbmcuc2V0RmlsbFN0eWxlKDB4ZjJiODRiLCAwKTtcbiAgICAgICAgdmlzLmdsb3dSaW5nLnNldFN0cm9rZVN0eWxlKDIsIDB4ZjJiODRiLCAwLjEyKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2VsZWN0aW9uIHJpbmdcbiAgICAgIGlmIChpc1NlbGVjdGVkKSB7XG4gICAgICAgIHZpcy5zZWxlY3RSaW5nLnNldFNjYWxlKDEuMCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDUpICogMC4wNCk7XG4gICAgICAgIHZpcy5zZWxlY3RSaW5nLnNldFN0cm9rZVN0eWxlKDUsIDB4MmZiM2I4LCAwLjk1KTtcbiAgICAgICAgdmlzLnNlbGVjdFJpbmcuc2V0RmlsbFN0eWxlKDB4MmZiM2I4LCAwLjE0KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHZpcy5zZWxlY3RSaW5nLnNldFN0cm9rZVN0eWxlKDAsIDB4MmZiM2I4LCAwKTtcbiAgICAgICAgdmlzLnNlbGVjdFJpbmcuc2V0RmlsbFN0eWxlKDB4MmZiM2I4LCAwKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2lnbmFsIGJlYWNvbiBncmFwaGljc1xuICAgICAgdmlzLmJlYWNvbkJlYW0uY2xlYXIoKTtcbiAgICAgIGlmIChoYXNDb3N0bHkpIHtcbiAgICAgICAgLy8gVGFsbCByYWRpYW50IGdvbGRlbi1hbWJlciBiZWFjb24gcGlsbGFyICsgc3RlYWR5IGNvbmNlbnRyaWMgd2F2ZXNcbiAgICAgICAgY29uc3Qgd2F2ZSA9ICh0aGlzLmVsYXBzZWQgKiAwLjcpICUgMTtcbiAgICAgICAgdmlzLmJlYWNvbkJlYW0uZmlsbFN0eWxlKDB4ZjJiODRiLCAwLjIyICsgMC4wOCAqIHB1bHNlKTtcbiAgICAgICAgdmlzLmJlYWNvbkJlYW0uZmlsbFRyaWFuZ2xlKC0yNCwgLTEwLCAyNCwgLTEwLCAwLCAtMjEwKTtcbiAgICAgICAgdmlzLmJlYWNvbkJlYW0uZmlsbFN0eWxlKDB4ZmZmMWI4LCAwLjM0KTtcbiAgICAgICAgdmlzLmJlYWNvbkJlYW0uZmlsbFRyaWFuZ2xlKC0xMCwgLTEwLCAxMCwgLTEwLCAwLCAtMTg1KTtcbiAgICAgICAgdmlzLmJlYWNvbkJlYW0ubGluZVN0eWxlKDQsIDB4ZjJiODRiLCAoMSAtIHdhdmUpICogMC44NSk7XG4gICAgICAgIHZpcy5iZWFjb25CZWFtLnN0cm9rZUNpcmNsZSgwLCAxMCwgNDggKyB3YXZlICogNzYpO1xuICAgICAgfSBlbHNlIGlmIChoYXNDaGVhcCkge1xuICAgICAgICAvLyBGbGlja2VyaW5nLCBub2lzeSBjaGVhcCB0YWxrIHJpbmdcbiAgICAgICAgY29uc3QgZmxpY2tlciA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDE5KSA+IC0wLjIgPyAwLjU1IDogMC4xNTtcbiAgICAgICAgY29uc3QgciA9IDU2ICsgKCh0aGlzLmVsYXBzZWQgKiA0MCkgJSAzNCk7XG4gICAgICAgIHZpcy5iZWFjb25CZWFtLmxpbmVTdHlsZSgyLjUsIDB4OWFhNmJkLCBmbGlja2VyKTtcbiAgICAgICAgdmlzLmJlYWNvbkJlYW0uc3Ryb2tlQ2lyY2xlKDAsIDEwLCByKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEcmF3IHdvcmxkIEZYIChyZXNvbHV0aW9uIGJlYW1zICYgcmluZ3MpXG4gICAgaWYgKHRoaXMuZnhHcmFwaGljcykge1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmNsZWFyKCk7XG4gICAgICBpZiAodGhpcy5yZXNvbHZlRGF0YSkge1xuICAgICAgICB0aGlzLnJlc29sdmVUaW1lciArPSBkdDtcbiAgICAgICAgY29uc3QgcHJvZ3Jlc3MgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnJlc29sdmVUaW1lciAvIHRoaXMucmVzb2x2ZUR1cmF0aW9uLCAwLCAxKTtcbiAgICAgICAgY29uc3QgcFZpcyA9IHRoaXMubGFuZG1hcmtWaXN1YWxzLmdldCh0aGlzLnJlc29sdmVEYXRhLnBsYXllckxhbmRtYXJrKTtcbiAgICAgICAgY29uc3Qgc1ZpcyA9IHRoaXMubGFuZG1hcmtWaXN1YWxzLmdldCh0aGlzLnJlc29sdmVEYXRhLnBhcnRuZXJMYW5kbWFyayk7XG5cbiAgICAgICAgaWYgKHBWaXMgJiYgc1Zpcykge1xuICAgICAgICAgIGlmICh0aGlzLnJlc29sdmVEYXRhLm1hdGNoZWQpIHtcbiAgICAgICAgICAgIC8vIFJhZGlhbnQgc3luY2hyb25pemF0aW9uIGJ1cnN0cyFcbiAgICAgICAgICAgIGNvbnN0IHIxID0gNDAgKyBwcm9ncmVzcyAqIDIyMDtcbiAgICAgICAgICAgIGNvbnN0IHIyID0gMjAgKyBNYXRoLm1heCgwLCBwcm9ncmVzcyAtIDAuMTgpICogMTkwO1xuICAgICAgICAgICAgdGhpcy5meEdyYXBoaWNzLmxpbmVTdHlsZSg4LCAweGYyYjg0YiwgKDEgLSBwcm9ncmVzcykgKiAwLjk1KTtcbiAgICAgICAgICAgIHRoaXMuZnhHcmFwaGljcy5zdHJva2VDaXJjbGUocFZpcy54LCBwVmlzLnksIHIxKTtcbiAgICAgICAgICAgIHRoaXMuZnhHcmFwaGljcy5saW5lU3R5bGUoNiwgMHgyZmIzYjgsICgxIC0gcHJvZ3Jlc3MpICogMC45KTtcbiAgICAgICAgICAgIHRoaXMuZnhHcmFwaGljcy5zdHJva2VDaXJjbGUocFZpcy54LCBwVmlzLnksIHIyKTtcbiAgICAgICAgICAgIC8vIFZlcnRpY2FsIGxpZ2h0IHNwaXJlXG4gICAgICAgICAgICB0aGlzLmZ4R3JhcGhpY3MuZmlsbFN0eWxlKDB4ZmZmNGMyLCAoMSAtIHByb2dyZXNzICogMC42NSkgKiAwLjQyKTtcbiAgICAgICAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsUmVjdChwVmlzLnggLSAyOCwgMCwgNTYsIHBWaXMueSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIC8vIE1pc21hdGNoIGFyYyBjb25uZWN0aW5nIHBsYXllciBwaWNrIHRvIHN0cmFuZ2VyJ3MgcGlja1xuICAgICAgICAgICAgdGhpcy5meEdyYXBoaWNzLmxpbmVTdHlsZSg1LCAweGM5NTI0NywgMC44NSk7XG4gICAgICAgICAgICB0aGlzLmZ4R3JhcGhpY3Muc3Ryb2tlQ2lyY2xlKHBWaXMueCwgcFZpcy55LCA3NiArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDYpICogNSk7XG4gICAgICAgICAgICB0aGlzLmZ4R3JhcGhpY3MubGluZVN0eWxlKDUsIDB4MmZiM2I4LCAwLjk1KTtcbiAgICAgICAgICAgIHRoaXMuZnhHcmFwaGljcy5zdHJva2VDaXJjbGUoc1Zpcy54LCBzVmlzLnksIDgyICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNikgKiA1KTtcblxuICAgICAgICAgICAgLy8gQW5pbWF0ZWQgZGFzaGVkIGxpbmUgZnJvbSBwbGF5ZXIgdG8gc3RyYW5nZXJcbiAgICAgICAgICAgIGNvbnN0IHN0ZXBzID0gMTY7XG4gICAgICAgICAgICBjb25zdCBkcmF3blN0ZXBzID0gTWF0aC5mbG9vcihzdGVwcyAqIE1hdGgubWluKDEsIHByb2dyZXNzICogMS40KSk7XG4gICAgICAgICAgICB0aGlzLmZ4R3JhcGhpY3MubGluZVN0eWxlKDQsIDB4MmZiM2I4LCAwLjg1KTtcbiAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZHJhd25TdGVwczsgaSArPSAyKSB7XG4gICAgICAgICAgICAgIGNvbnN0IHQwID0gaSAvIHN0ZXBzO1xuICAgICAgICAgICAgICBjb25zdCB0MSA9IE1hdGgubWluKDEsIChpICsgMSkgLyBzdGVwcyk7XG4gICAgICAgICAgICAgIGNvbnN0IHgwID0gUGhhc2VyLk1hdGguTGluZWFyKHBWaXMueCwgc1Zpcy54LCB0MCk7XG4gICAgICAgICAgICAgIGNvbnN0IHkwID0gUGhhc2VyLk1hdGguTGluZWFyKHBWaXMueSwgc1Zpcy55LCB0MCkgLSBNYXRoLnNpbih0MCAqIE1hdGguUEkpICogNzA7XG4gICAgICAgICAgICAgIGNvbnN0IHgxID0gUGhhc2VyLk1hdGguTGluZWFyKHBWaXMueCwgc1Zpcy54LCB0MSk7XG4gICAgICAgICAgICAgIGNvbnN0IHkxID0gUGhhc2VyLk1hdGguTGluZWFyKHBWaXMueSwgc1Zpcy55LCB0MSkgLSBNYXRoLnNpbih0MSAqIE1hdGguUEkpICogNzA7XG4gICAgICAgICAgICAgIHRoaXMuZnhHcmFwaGljcy5saW5lQmV0d2Vlbih4MCwgeTAsIHgxLCB5MSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHByb2dyZXNzID49IDEgJiYgIXRoaXMucmVzb2x2ZURhdGEuZW1pdHRlZCkge1xuICAgICAgICAgIHRoaXMucmVzb2x2ZURhdGEuZW1pdHRlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5zZXRQaGFzZSgnZGVicmllZicpO1xuICAgICAgICAgIGdhbWVFdmVudHMuZW1pdCgncm91bmQ6cmVzb2x2ZWQnLCB7XG4gICAgICAgICAgICBtYXRjaGVkOiB0aGlzLnJlc29sdmVEYXRhLm1hdGNoZWQsXG4gICAgICAgICAgICBwbGF5ZXJMYW5kbWFyazogdGhpcy5yZXNvbHZlRGF0YS5wbGF5ZXJMYW5kbWFyayxcbiAgICAgICAgICAgIHBhcnRuZXJMYW5kbWFyazogdGhpcy5yZXNvbHZlRGF0YS5wYXJ0bmVyTGFuZG1hcmssXG4gICAgICAgICAgICBwYXJ0bmVyVGhvdWdodDogdGhpcy5yZXNvbHZlRGF0YS5wYXJ0bmVyVGhvdWdodCxcbiAgICAgICAgICAgIHBvaW50c0Vhcm5lZDogdGhpcy5yZXNvbHZlRGF0YS5wb2ludHNFYXJuZWQsXG4gICAgICAgICAgICB0b3RhbFNjb3JlOiB0aGlzLnRvdGFsU2NvcmUsXG4gICAgICAgICAgICBzY2VuYXJpbzogdGhpcy5jdXJyZW50U2NlbmFyaW8sXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBXZWF0aGVyIC8gYXRtb3NwaGVyZSBsYXllclxuICAgIGlmICh0aGlzLndlYXRoZXJHcmFwaGljcykge1xuICAgICAgdGhpcy53ZWF0aGVyR3JhcGhpY3MuY2xlYXIoKTtcbiAgICAgIGlmICh0aGlzLmN1cnJlbnRTY2VuYXJpby53ZWF0aGVyID09PSAncmFpbicpIHtcbiAgICAgICAgLy8gU3VidGxlIGNvb2wgc3Rvcm0gd2FzaFxuICAgICAgICB0aGlzLndlYXRoZXJHcmFwaGljcy5maWxsU3R5bGUoMHgxYjJkNDUsIDAuMjIpO1xuICAgICAgICB0aGlzLndlYXRoZXJHcmFwaGljcy5maWxsUmVjdCgwLCAwLCBNQVBfVywgTUFQX0gpO1xuICAgICAgICB0aGlzLndlYXRoZXJHcmFwaGljcy5saW5lU3R5bGUoMiwgMHhiY2Q4ZjUsIDAuNSk7XG4gICAgICAgIGZvciAoY29uc3QgZHJvcCBvZiB0aGlzLnJhaW5Ecm9wcykge1xuICAgICAgICAgIGRyb3AueCAtPSBkcm9wLnNwZWVkICogMC4yOCAqIGR0O1xuICAgICAgICAgIGRyb3AueSArPSBkcm9wLnNwZWVkICogZHQ7XG4gICAgICAgICAgaWYgKGRyb3AueSA+IE1BUF9IICsgMjApIHtcbiAgICAgICAgICAgIGRyb3AueSA9IC0yMDtcbiAgICAgICAgICAgIGRyb3AueCA9IE1hdGgucmFuZG9tKCkgKiAoTUFQX1cgKyAyMDApO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLndlYXRoZXJHcmFwaGljcy5saW5lQmV0d2Vlbihkcm9wLngsIGRyb3AueSwgZHJvcC54IC0gZHJvcC5sZW4gKiAwLjI4LCBkcm9wLnkgKyBkcm9wLmxlbik7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy5jdXJyZW50U2NlbmFyaW8ud2VhdGhlciA9PT0gJ2Zlc3RpdmFsJykge1xuICAgICAgICBmb3IgKGNvbnN0IG1vdGUgb2YgdGhpcy5mZXN0aXZhbE1vdGVzKSB7XG4gICAgICAgICAgY29uc3QgZ2xvdyA9IDAuMzUgKyAwLjQ1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi4yICsgbW90ZS5waGFzZSk7XG4gICAgICAgICAgY29uc3QgZHkgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjEgKyBtb3RlLnBoYXNlKSAqIDE0O1xuICAgICAgICAgIHRoaXMud2VhdGhlckdyYXBoaWNzLmZpbGxTdHlsZShtb3RlLmNvbG9yLCBnbG93KTtcbiAgICAgICAgICB0aGlzLndlYXRoZXJHcmFwaGljcy5maWxsQ2lyY2xlKG1vdGUueCwgbW90ZS55ICsgZHksIG1vdGUucik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgTGFuZG1hcmtJZCwgTGFuZG1hcmtNZXRhLCBTY2VuYXJpb0NvbmZpZyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExBTkRNQVJLX0NBVEFMT0c6IFJlY29yZDxMYW5kbWFya0lkLCBMYW5kbWFya01ldGE+ID0ge1xuICBjbG9ja3Rvd2VyOiB7XG4gICAgaWQ6ICdjbG9ja3Rvd2VyJyxcbiAgICBuYW1lOiAnQ2VudHJhbCBDbG9ja3Rvd2VyJyxcbiAgICB0ZXh0dXJlS2V5OiAnbGFuZG1hcmtfY2xvY2t0b3dlcicsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2xhbmRtYXJrX2Nsb2NrdG93ZXIucG5nJyxcbiAgICBueDogMC4zNDgsXG4gICAgbnk6IDAuNDk1LFxuICAgIGJhc2VTY2FsZTogMC42OCxcbiAgICBzaG9ydFRhZzogJ0NpdHkgQ2VudGVyJyxcbiAgfSxcbiAgc3RhdGlvbjoge1xuICAgIGlkOiAnc3RhdGlvbicsXG4gICAgbmFtZTogJ0dyYW5kIFRyYWluIFN0YXRpb24nLFxuICAgIHRleHR1cmVLZXk6ICdsYW5kbWFya19zdGF0aW9uJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvbGFuZG1hcmtfc3RhdGlvbi5wbmcnLFxuICAgIG54OiAwLjcyNSxcbiAgICBueTogMC4xNDUsXG4gICAgYmFzZVNjYWxlOiAwLjYyLFxuICAgIHNob3J0VGFnOiAnTm9ydGggSHViJyxcbiAgfSxcbiAgbGlicmFyeToge1xuICAgIGlkOiAnbGlicmFyeScsXG4gICAgbmFtZTogJ0NpdmljIExpYnJhcnknLFxuICAgIHRleHR1cmVLZXk6ICdsYW5kbWFya19saWJyYXJ5JyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvbGFuZG1hcmtfbGlicmFyeS5wbmcnLFxuICAgIG54OiAwLjUxOCxcbiAgICBueTogMC4yMTUsXG4gICAgYmFzZVNjYWxlOiAwLjYsXG4gICAgc2hvcnRUYWc6ICdQdWJsaWMgSGFsbCcsXG4gIH0sXG4gIGZvdW50YWluOiB7XG4gICAgaWQ6ICdmb3VudGFpbicsXG4gICAgbmFtZTogJ0VtZXJhbGQgUGFyayBGb3VudGFpbicsXG4gICAgdGV4dHVyZUtleTogJ2xhbmRtYXJrX2ZvdW50YWluJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvbGFuZG1hcmtfZm91bnRhaW4ucG5nJyxcbiAgICBueDogMC44NTgsXG4gICAgbnk6IDAuNDk1LFxuICAgIGJhc2VTY2FsZTogMC41NixcbiAgICBzaG9ydFRhZzogJ0Vhc3QgUGFyaycsXG4gIH0sXG4gIHBpZXI6IHtcbiAgICBpZDogJ3BpZXInLFxuICAgIG5hbWU6ICdSaXZlcmZyb250IEZlcnJ5IFBpZXInLFxuICAgIHRleHR1cmVLZXk6ICdsYW5kbWFya19waWVyJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvbGFuZG1hcmtfcGllci5wbmcnLFxuICAgIG54OiAwLjYyNSxcbiAgICBueTogMC43MzUsXG4gICAgYmFzZVNjYWxlOiAwLjYsXG4gICAgc2hvcnRUYWc6ICdTb3V0aCBSaXZlcicsXG4gIH0sXG4gIG1hcmtldDoge1xuICAgIGlkOiAnbWFya2V0JyxcbiAgICBuYW1lOiAnT2xkIFBsYXphIE1hcmtldCcsXG4gICAgdGV4dHVyZUtleTogJ2xhbmRtYXJrX21hcmtldCcsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2xhbmRtYXJrX21hcmtldC5wbmcnLFxuICAgIG54OiAwLjE3MixcbiAgICBueTogMC4yMTUsXG4gICAgYmFzZVNjYWxlOiAwLjU2LFxuICAgIHNob3J0VGFnOiAnV2VzdCBTcXVhcmUnLFxuICB9LFxuICBvYnNlcnZhdG9yeToge1xuICAgIGlkOiAnb2JzZXJ2YXRvcnknLFxuICAgIG5hbWU6ICdTaWduYWwgT2JzZXJ2YXRvcnknLFxuICAgIHRleHR1cmVLZXk6ICdsYW5kbWFya19vYnNlcnZhdG9yeScsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2xhbmRtYXJrX29ic2VydmF0b3J5LnBuZycsXG4gICAgbng6IDAuMTA4LFxuICAgIG55OiAwLjUwNSxcbiAgICBiYXNlU2NhbGU6IDAuNjIsXG4gICAgc2hvcnRUYWc6ICdXZXN0IFJpZGdlJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBTQ0VOQVJJT1M6IFNjZW5hcmlvQ29uZmlnW10gPSBbXG4gIC8vIExFVkVMIDEgXHUyMDE0IEd1aWRlZCBUdXRvcmlhbDogU2NoZWxsaW5nIEZvY2FsIFBvaW50XG4gIHtcbiAgICBpZDogMSxcbiAgICB0aXRsZTogJ1RoZSBDZW50cmFsIENsb2NrdG93ZXInLFxuICAgIHN1YnRpdGxlOiAnR3VpZGVkIFR1dG9yaWFsIFx1MjAyMiBGaW5kaW5nIHRoZSBPYnZpb3VzIE1lZXRpbmcgU3BvdCcsXG4gICAgY29uY2VwdElkOiAnc2NoZWxsaW5nX2ZvY2FsX3BvaW50JyxcbiAgICBvYmplY3RpdmVUZXh0OlxuICAgICAgJ01lZXQgdGhlIFN0cmFuZ2VyIGF0IG5vb24gd2l0aG91dCBwaG9uZXMhIFRhcCB0aGUgbGFuZG1hcmsgdGhhdCBzdGFuZHMgb3V0IG1vc3QgdG8gQk9USCBvZiB5b3UsIHRoZW4gY29uZmlybS4nLFxuICAgIGhpbnRUZXh0OlxuICAgICAgJ0xvb2sgYXQgd2hlcmUgYWxsIHRoZSBjaXR5IGF2ZW51ZXMgbWVldC4gT25lIGljb25pYyBsYW5kbWFyayBzaXRzIHJpZ2h0IGF0IHRoZSBjb21wYXNzIGNlbnRlciB3aXRoIGEgc29mdCBnb2xkZW4gZ2xvdy4nLFxuICAgIHdlYXRoZXI6ICdjbGVhcicsXG4gICAgcGxheWVyQ2FuU2lnbmFsOiBmYWxzZSxcbiAgICBzdGFydGluZ0VuZXJneTogMCxcbiAgICBjb3N0bHlTaWduYWxDb3N0OiAyLFxuICAgIHR1dG9yaWFsU3RlcHM6IFtcbiAgICAgIHtcbiAgICAgICAgYmFkZ2U6ICdTdGVwIDEgb2YgMycsXG4gICAgICAgIHRleHQ6ICdXZWxjb21lISBZb3UgYW5kIGEgU3RyYW5nZXIgbXVzdCBwaWNrIHRoZSBleGFjdCBzYW1lIHNwb3Qgb24gdGhpcyBjaXR5IG1hcFx1MjAxNHdpdGggemVybyB0ZXh0aW5nIG9yIGNhbGxpbmcuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGJhZGdlOiAnU3RlcCAyIG9mIDMnLFxuICAgICAgICB0ZXh0OiAnTm90aWNlIGhvdyBldmVyeSBtYWpvciBzdHJlZXQgbGVhZHMgdG8gdGhlIENlbnRyYWwgQ2xvY2t0b3dlci4gVGFwIHRoZSBDbG9ja3Rvd2VyIChvciBhbnkgbGFuZG1hcmspIHRvIGluc3BlY3QgaXQuJyxcbiAgICAgICAgaGlnaGxpZ2h0TGFuZG1hcms6ICdjbG9ja3Rvd2VyJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGJhZGdlOiAnU3RlcCAzIG9mIDMnLFxuICAgICAgICB0ZXh0OiAnR3JlYXQhIE5vdyBwcmVzcyBcIk1lZXQgSGVyZSFcIiBhdCB0aGUgYm90dG9tIHRvIGxvY2sgaW4geW91ciBtZWV0aW5nIHNwb3QgYW5kIHNlZSBpZiB0aGUgU3RyYW5nZXIgY2hvc2UgaXQgdG9vLicsXG4gICAgICAgIGhpZ2hsaWdodExhbmRtYXJrOiAnY2xvY2t0b3dlcicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29uY2VwdFBvcHVwOiB7XG4gICAgICBjb25jZXB0SWQ6ICdzY2hlbGxpbmdfZm9jYWxfcG9pbnQnLFxuICAgICAgZXllYnJvdzogJ05ldyBDb25jZXB0IFVubG9ja2VkJyxcbiAgICAgIHRpdGxlOiAnU2NoZWxsaW5nIEZvY2FsIFBvaW50JyxcbiAgICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAgICdXaGVuIHR3byBwZW9wbGUgbmVlZCB0byBjb29yZGluYXRlIHdpdGhvdXQgdGFsa2luZywgdGhleSBuYXR1cmFsbHkgZ3Jhdml0YXRlIHRvd2FyZCB0aGUgbW9zdCBvYnZpb3VzLCB1bmlxdWUsIG9yIGNlbnRyYWwgY2hvaWNlLiBFY29ub21pc3QgVGhvbWFzIFNjaGVsbGluZyBjYWxsZWQgdGhpcyBhIFwiRm9jYWwgUG9pbnQuXCInLFxuICAgICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICAgJ0lmIHlvdXIgcGhvbmUgZGllcyBhdCBhIGJpZyBtYWxsIG9yIHBhcmssIHlvdSBhbmQgeW91ciBmYW1pbHkgcHJvYmFibHkgYm90aCB3YWxrIHRvIHRoZSBtYWluIGNsb2NrLCBlbnRyYW5jZSBhcmNoLCBvciBpbmZvcm1hdGlvbiBkZXNrLicsXG4gICAgfSxcbiAgICBsYW5kbWFya3M6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbG9ja3Rvd2VyJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1RhbGwgYnJhc3MgY2xvY2t0b3dlciBhdCB0aGUgZXhhY3QgY2VudGVyIG9mIHRoZSBjaXR5IHdoZXJlIGV2ZXJ5IG1haW4gYm91bGV2YXJkIGNvbnZlcmdlcy4gVmlzaWJsZSBmcm9tIGFsbW9zdCBhbnl3aGVyZSEnLFxuICAgICAgICB0YWdzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJ0ljb25pYyBDZW50ZXInLCBraW5kOiAnc2hhcmVkJyB9LFxuICAgICAgICAgIHsgbGFiZWw6ICdVbmlxdWUgTGFuZG1hcmsnLCBraW5kOiAnc2hhcmVkJyB9LFxuICAgICAgICBdLFxuICAgICAgICBzdWJ0bGVIaW50OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtYXJrZXQnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnQSBjb3p5IG5laWdoYm9yaG9vZCBtYXJrZXQgb24gYSBzaWRlIHJvdW5kYWJvdXQuIFBsZWFzYW50LCBidXQgdHVja2VkIGF3YXkgb2ZmIHRoZSBtYWluIGF2ZW51ZXMuJyxcbiAgICAgICAgdGFnczogW3sgbGFiZWw6ICdTaWRlIERpc3RyaWN0Jywga2luZDogJ3NoYXJlZCcgfV0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3BpZXInLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnQSBxdWlldCB3b29kZW4gZmVycnkgZG9jayBhbG9uZyB0aGUgc291dGhlcm4gcml2ZXJiZW5kLiBPbmUgb2Ygc2V2ZXJhbCByaXZlciBjcm9zc2luZ3MuJyxcbiAgICAgICAgdGFnczogW3sgbGFiZWw6ICdTb3V0aCBFZGdlJywga2luZDogJ3NoYXJlZCcgfV0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ZvdW50YWluJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0EgcHJldHR5IGZvdW50YWluIGluc2lkZSB0aGUgZWFzdGVybiBwYXJrLCBzdXJyb3VuZGVkIGJ5IHRyZWVzIGFuZCBmb290cGF0aHMuJyxcbiAgICAgICAgdGFnczogW3sgbGFiZWw6ICdFYXN0IFBhcmsnLCBraW5kOiAnc2hhcmVkJyB9XSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZXNvbHZlUGFydG5lckNob2ljZTogKCkgPT4gKHtcbiAgICAgIHBhcnRuZXJMYW5kbWFyazogJ2Nsb2NrdG93ZXInLFxuICAgICAgcGFydG5lclRob3VnaHQ6XG4gICAgICAgICdFdmVyeSBhdmVudWUgcG9pbnRzIHN0cmFpZ2h0IHRvIHRoZSBDZW50cmFsIENsb2NrdG93ZXJcdTIwMTRpdCBpcyB0aGUgb25lIHVubWlzdGFrYWJsZSBzcG90IGluIHRvd24hJyxcbiAgICB9KSxcbiAgICBkZWJyaWVmU3VjY2Vzczoge1xuICAgICAgaGVhZGxpbmU6ICdQZXJmZWN0IFNpbGVudCBTeW5jaHJvbml6YXRpb24hJyxcbiAgICAgIHdoeUl0V29ya2VkOlxuICAgICAgICAnRXZlbiB3aXRob3V0IGEgc2luZ2xlIHdvcmQsIHlvdSBib3RoIHBpY2tlZCB0aGUgQ2VudHJhbCBDbG9ja3Rvd2VyIGJlY2F1c2UgaXQgaXMgdW5pcXVlLCBjZW50cmFsLCBhbmQgdmlzaWJsZSB0byBldmVyeW9uZS4nLFxuICAgICAgcmVhbFdvcmxkVGFrZWF3YXk6XG4gICAgICAgICdTY2hlbGxpbmcgRm9jYWwgUG9pbnRzIGhlbHAgbWlsbGlvbnMgb2Ygc3RyYW5nZXJzIGNvb3JkaW5hdGUgZWZmb3J0bGVzc2x5IGV2ZXJ5IGRheVx1MjAxNGZyb20gbWVldGluZyBhdCBmYW1vdXMgbGFuZG1hcmtzIHRvIHBpY2tpbmcgcm91bmQgbnVtYmVycyBsaWtlIFwibm9vbi5cIicsXG4gICAgfSxcbiAgICBkZWJyaWVmTWlzczoge1xuICAgICAgaGVhZGxpbmU6ICdTbyBDbG9zZVx1MjAxNFlvdSBNaXNzZWQgRWFjaCBPdGhlciEnLFxuICAgICAgd2h5SXRNaXNzZWQ6XG4gICAgICAgICdUaGUgU3RyYW5nZXIgaGVhZGVkIHRvIHRoZSBDZW50cmFsIENsb2NrdG93ZXIgYmVjYXVzZSBhbGwgcm9hZHMgbGVhZCB0aGVyZS4gT2ZmLWNlbnRlciBzcG90cyBhcmUgaGFyZGVyIGZvciB0d28gc3RyYW5nZXJzIHRvIGd1ZXNzIGF0IHRoZSBzYW1lIHRpbWUuJyxcbiAgICAgIHRpcDogJ0FzayB5b3Vyc2VsZjogXCJXaGljaCBzaW5nbGUgbGFuZG1hcmsgd291bGQgYSB0b3RhbCBzdHJhbmdlciBndWVzcyBJIGFtIHRoaW5raW5nIG9mP1wiJyxcbiAgICB9LFxuICB9LFxuXG4gIC8vIExFVkVMIDIgXHUyMDE0IEluZm9ybWF0aW9uIEFzeW1tZXRyeVxuICB7XG4gICAgaWQ6IDIsXG4gICAgdGl0bGU6ICdUaGUgQXN5bW1ldHJ5IERldG91cicsXG4gICAgc3VidGl0bGU6ICdTaGFyZWQgS25vd2xlZGdlIHZzLiBQcml2YXRlIENsdWVzJyxcbiAgICBjb25jZXB0SWQ6ICdpbmZvcm1hdGlvbl9hc3ltbWV0cnknLFxuICAgIG9iamVjdGl2ZVRleHQ6XG4gICAgICAnVGhlIENsb2NrdG93ZXIgaXMgY2xvc2VkIGZvciByZXBhaXJzISBXYXRjaCBvdXQgZm9yIGxhYmVscyBvbmx5IFlPVSBjYW4gc2VlXHUyMDE0cGljayB0aGUgbWFqb3IgcHVibGljIGh1YiBvcGVuIG9uIEJPVEggbWFwcy4nLFxuICAgIGhpbnRUZXh0OlxuICAgICAgJ0lnbm9yZSBsYW5kbWFya3MgbWFya2VkIFwiT25seSBvbiBZb3VyIE1hcC5cIiBXaGljaCBtYWpvciBwdWJsaWMgdHJhbnNwb3J0IGh1YiBpcyBvcGVuIGFuZCBvYnZpb3VzIHRvIGV2ZXJ5b25lPycsXG4gICAgd2VhdGhlcjogJ2NsZWFyJyxcbiAgICBwbGF5ZXJDYW5TaWduYWw6IGZhbHNlLFxuICAgIHN0YXJ0aW5nRW5lcmd5OiAwLFxuICAgIGNvc3RseVNpZ25hbENvc3Q6IDIsXG4gICAgY29uY2VwdFBvcHVwOiB7XG4gICAgICBjb25jZXB0SWQ6ICdpbmZvcm1hdGlvbl9hc3ltbWV0cnknLFxuICAgICAgZXllYnJvdzogJ05ldyBDb25jZXB0IFVubG9ja2VkJyxcbiAgICAgIHRpdGxlOiAnSW5mb3JtYXRpb24gQXN5bW1ldHJ5JyxcbiAgICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAgICdJbiByZWFsIGxpZmUsIHR3byBwZW9wbGUgcmFyZWx5IHNlZSB0aGUgZXhhY3Qgc2FtZSBpbmZvcm1hdGlvbi4gWW91ciBtYXAgbWlnaHQgaGF2ZSBwZXJzb25hbCBub3RlcyAoXCJNeSBGYXZvcml0ZSBCZW5jaFwiKSB0aGF0IHRoZSBTdHJhbmdlciBkb2VzIG5vdCBrbm93IGFib3V0ISBUbyBtZWV0IHVwLCByZWx5IG9uIENvbW1vbiBLbm93bGVkZ2VcdTIwMTRsYW5kbWFya3MgeW91IEJPVEgga25vdy4nLFxuICAgICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICAgJ0lmIHlvdSB0ZWxsIGEgbmV3IGZyaWVuZCBcIm1lZXQgYXQgbXkgdXN1YWwgc3BvdCxcIiB0aGV5IHdpbGwgYmUgbG9zdC4gUGlja2luZyB0aGUgbWFpbiBjaXR5IHRyYWluIHN0YXRpb24gd29ya3MgYmVjYXVzZSBldmVyeW9uZSBzaGFyZXMgdGhhdCBtYXAuJyxcbiAgICB9LFxuICAgIGxhbmRtYXJrczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2Nsb2NrdG93ZXInLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnU2NhZmZvbGRpbmcgc3Vycm91bmRzIHRoZSBwbGF6YSBmb3IgY2xvY2sgcmVwYWlycyB0b2RheVx1MjAxNGVudHJ5IGlzIGNvcmRvbmVkIG9mZi4nLFxuICAgICAgICB0YWdzOiBbeyBsYWJlbDogJ0Nsb3NlZCBUb2RheScsIGtpbmQ6ICdwcml2YXRlJyB9XSxcbiAgICAgICAgY2xvc2VkOiB0cnVlLFxuICAgICAgICBjbG9zZWRSZWFzb246ICdVbmRlciBSZXBhaXInLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzdGF0aW9uJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1RoZSBjaXR5XHUyMDE5cyBHcmFuZCBUcmFpbiBTdGF0aW9uXHUyMDE0dGhlIGJpZ2dlc3QgdHJhbnNpdCBodWIgb24gZXZlcnkgdmlzaXRvciBhbmQgbG9jYWwgbWFwLicsXG4gICAgICAgIHRhZ3M6IFtcbiAgICAgICAgICB7IGxhYmVsOiAnTWFqb3IgUHVibGljIEh1YicsIGtpbmQ6ICdzaGFyZWQnIH0sXG4gICAgICAgICAgeyBsYWJlbDogJ09uIEJvdGggTWFwcycsIGtpbmQ6ICdzaGFyZWQnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN1YnRsZUhpbnQ6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3BpZXInLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnWW91ciBoYW5kd3JpdHRlbiBub3RlIHNheXMgXCJCZXN0IHN1bnNldCBiZW5jaCFcIlx1MjAxNGJ1dCB0aGUgU3RyYW5nZXIgaGFzIG5ldmVyIHNlZW4geW91ciBwZXJzb25hbCBub3RlLicsXG4gICAgICAgIHRhZ3M6IFt7IGxhYmVsOiAnT25seSBvbiBZb3VyIE1hcCcsIGtpbmQ6ICdwcml2YXRlJyB9XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWFya2V0JyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0Egc2lkZS1zdHJlZXQgcHJvZHVjZSBtYXJrZXQgd2l0aCBhIGxvY2FsIHNob3J0Y3V0IG9ubHkgcmVzaWRlbnRzIGtub3cuJyxcbiAgICAgICAgdGFnczogW3sgbGFiZWw6ICdMb2NhbCBOb3RlIE9ubHknLCBraW5kOiAncHJpdmF0ZScgfV0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ29ic2VydmF0b3J5JyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0EgcXVpZXQgaGlsbCB0b3dlciBvbiB0aGUgd2VzdGVybiBlZGdlLiBTY2VuaWMsIGJ1dCB0dWNrZWQgYXdheSBmcm9tIG1haW4gdHJhbnNpdC4nLFxuICAgICAgICB0YWdzOiBbeyBsYWJlbDogJ1F1aWV0IE92ZXJsb29rJywga2luZDogJ3NoYXJlZCcgfV0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVzb2x2ZVBhcnRuZXJDaG9pY2U6ICgpID0+ICh7XG4gICAgICBwYXJ0bmVyTGFuZG1hcms6ICdzdGF0aW9uJyxcbiAgICAgIHBhcnRuZXJUaG91Z2h0OlxuICAgICAgICAnU2luY2UgdGhlIENsb2NrdG93ZXIgaXMgY2xvc2VkLCB0aGUgR3JhbmQgVHJhaW4gU3RhdGlvbiBpcyB0aGUgYmlnZ2VzdCBwdWJsaWMgaHViIGV2ZXJ5b25lIGhhcyBvbiB0aGVpciBtYXAuJyxcbiAgICB9KSxcbiAgICBkZWJyaWVmU3VjY2Vzczoge1xuICAgICAgaGVhZGxpbmU6ICdZb3UgU2F3IFRocm91Z2ggdGhlIEFzeW1tZXRyeSEnLFxuICAgICAgd2h5SXRXb3JrZWQ6XG4gICAgICAgICdZb3Ugc2tpcHBlZCB5b3VyIHByaXZhdGUgbG9jYWwgbm90ZXMgYW5kIGNob3NlIHRoZSBHcmFuZCBUcmFpbiBTdGF0aW9uXHUyMDE0dGhlIHN0cm9uZ2VzdCBmb2NhbCBwb2ludCB2aXNpYmxlIG9uIEJPVEggbWFwcy4nLFxuICAgICAgcmVhbFdvcmxkVGFrZWF3YXk6XG4gICAgICAgICdHcmVhdCBjb21tdW5pY2F0b3JzIGFsd2F5cyBwYXVzZSBhbmQgYXNrOiBcIkRvZXMgdGhlIG90aGVyIHBlcnNvbiBrbm93IHdoYXQgSSBrbm93P1wiJyxcbiAgICB9LFxuICAgIGRlYnJpZWZNaXNzOiB7XG4gICAgICBoZWFkbGluZTogJ0RpZmZlcmVudCBNYXBzLCBEaWZmZXJlbnQgQ2hvaWNlcyEnLFxuICAgICAgd2h5SXRNaXNzZWQ6XG4gICAgICAgICdUaGUgU3RyYW5nZXIgY291bGQgbm90IHNlZSB5b3VyIHByaXZhdGUgbWFwIG5vdGVzLCBzbyB0aGV5IHdlbnQgdG8gdGhlIEdyYW5kIFRyYWluIFN0YXRpb25cdTIwMTR0aGUgYmlnZ2VzdCBzaGFyZWQgaHViIHN0aWxsIG9wZW4uJyxcbiAgICAgIHRpcDogJ0xvb2sgZm9yIHRhZ3MgdGhhdCBzYXkgXCJPbiBCb3RoIE1hcHNcIiBvciBcIk1ham9yIFB1YmxpYyBIdWJcIiBpbnN0ZWFkIG9mIHByaXZhdGUgbm90ZXMuJyxcbiAgICB9LFxuICB9LFxuXG4gIC8vIExFVkVMIDMgXHUyMDE0IEN1bHR1cmFsIENvbnZlbnRpb25zXG4gIHtcbiAgICBpZDogMyxcbiAgICB0aXRsZTogJ1N1ZGRlbiBEb3ducG91cicsXG4gICAgc3VidGl0bGU6ICdDdWx0dXJhbCBGb2NhbCBQb2ludHMgJiBTaGFyZWQgQ29tbW9uIFNlbnNlJyxcbiAgICBjb25jZXB0SWQ6ICdjdWx0dXJhbF9jb252ZW50aW9uJyxcbiAgICBvYmplY3RpdmVUZXh0OlxuICAgICAgJ0EgaGVhdnkgYWZ0ZXJub29uIHJhaW5zdG9ybSBqdXN0IHJvbGxlZCBpbiEgV2hlcmUgd2lsbCBhIHNlbnNpYmxlIHN0cmFuZ2VyIGV4cGVjdCB0byBtZWV0IG91dCBvZiB0aGUgcmFpbj8nLFxuICAgIGhpbnRUZXh0OlxuICAgICAgJ0NoZWNrIGVhY2ggbGFuZG1hcmtcdTIwMTlzIGRlc2NyaXB0aW9uXHUyMDE0bW9zdCBhcmUgb3Blbi1haXIgYW5kIHNvYWtlZC4gV2hpY2ggd2VsY29taW5nIHB1YmxpYyBidWlsZGluZyBpcyBkcnkgYW5kIGluZG9vcnM/JyxcbiAgICB3ZWF0aGVyOiAncmFpbicsXG4gICAgcGxheWVyQ2FuU2lnbmFsOiBmYWxzZSxcbiAgICBzdGFydGluZ0VuZXJneTogMCxcbiAgICBjb3N0bHlTaWduYWxDb3N0OiAyLFxuICAgIGNvbmNlcHRQb3B1cDoge1xuICAgICAgY29uY2VwdElkOiAnY3VsdHVyYWxfY29udmVudGlvbicsXG4gICAgICBleWVicm93OiAnTmV3IENvbmNlcHQgVW5sb2NrZWQnLFxuICAgICAgdGl0bGU6ICdDdWx0dXJhbCBDb252ZW50aW9ucycsXG4gICAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgICAnU2hhcmVkIGhhYml0cyBhbmQgZXZlcnlkYXkgY29tbW9uIHNlbnNlIGNyZWF0ZSBpbnZpc2libGUgcnVsZXMgd2UgYWxsIGZvbGxvd1x1MjAxNGxpa2Ugc3RlcHBpbmcgaW5zaWRlIGEgd2FybSBwdWJsaWMgYnVpbGRpbmcgZHVyaW5nIGEgcmFpbnN0b3JtIGluc3RlYWQgb2Ygc3RhbmRpbmcgYnkgYW4gb3V0ZG9vciBmb3VudGFpbi4nLFxuICAgICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICAgJ1dhbGtpbmcgb24gdGhlIHJpZ2h0IHNpZGUgb2YgYSBjcm93ZGVkIGhhbGx3YXkgb3IgaG9sZGluZyB0aGUgZWxldmF0b3IgZG9vciBhcmUgY3VsdHVyYWwgY29udmVudGlvbnMgdGhhdCBrZWVwIGdyb3VwcyBtb3Zpbmcgc21vb3RobHkuJyxcbiAgICB9LFxuICAgIGxhbmRtYXJrczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2ZvdW50YWluJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ09wZW4tYWlyIHBhcmsgcGxhemEgd2l0aCB6ZXJvIHJvb2YgY292ZXIuIFB1ZGRsZXMgYXJlIGFscmVhZHkgZm9ybWluZyBldmVyeXdoZXJlLicsXG4gICAgICAgIHRhZ3M6IFt7IGxhYmVsOiAnT3Blbi1BaXIgXHUyMDIyIFdldCcsIGtpbmQ6ICdjaGVhcCcgfV0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3BpZXInLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnV2luZHkgcml2ZXIgZG9jayB3aXRoIHNwbGFzaGluZyByYWluIGFuZCBvbmx5IGEgdGlueSB0aWNrZXQgYXduaW5nLicsXG4gICAgICAgIHRhZ3M6IFt7IGxhYmVsOiAnV2luZHkgXHUyMDIyIEV4cG9zZWQnLCBraW5kOiAnY2hlYXAnIH1dLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtYXJrZXQnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnT3V0ZG9vciBjYW52YXMgc3RhbGxzIGFyZSBwYWNraW5nIHVwIGVhcmx5IGJlY2F1c2Ugb2YgdGhlIHN0b3JtLicsXG4gICAgICAgIHRhZ3M6IFt7IGxhYmVsOiAnQ2xvc2luZyBmb3IgUmFpbicsIGtpbmQ6ICdjaGVhcCcgfV0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2xpYnJhcnknLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnR3JhbmQgQ2l2aWMgTGlicmFyeSB3aXRoIGEgZHJ5IG1hcmJsZSBsb2JieSwgd2FybSBsaWdodHMsIGFuZCBmcmVlIHB1YmxpYyBlbnRyeVx1MjAxNHRoZSBjaXR5XHUyMDE5cyBjbGFzc2ljIHJhaW55LWRheSBzaGVsdGVyLicsXG4gICAgICAgIHRhZ3M6IFtcbiAgICAgICAgICB7IGxhYmVsOiAnRHJ5IEluZG9vciBTaGVsdGVyJywga2luZDogJ3NoYXJlZCcgfSxcbiAgICAgICAgICB7IGxhYmVsOiAnRnJlZSBQdWJsaWMgRW50cnknLCBraW5kOiAnc2hhcmVkJyB9LFxuICAgICAgICBdLFxuICAgICAgICBzdWJ0bGVIaW50OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdvYnNlcnZhdG9yeScsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdTdGVlcCBvdXRkb29yIGhpbGwgY2xpbWIgaW4gdGhlIHJhaW47IHRoZSB0ZWxlc2NvcGUgZG9tZSBpcyBjbG9zZWQgZHVyaW5nIHN0b3Jtcy4nLFxuICAgICAgICB0YWdzOiBbeyBsYWJlbDogJ0RvbWUgQ2xvc2VkJywga2luZDogJ2NoZWFwJyB9XSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZXNvbHZlUGFydG5lckNob2ljZTogKCkgPT4gKHtcbiAgICAgIHBhcnRuZXJMYW5kbWFyazogJ2xpYnJhcnknLFxuICAgICAgcGFydG5lclRob3VnaHQ6XG4gICAgICAgICdObyBvbmUgd2FudHMgdG8gd2FpdCBpbiBwb3VyaW5nIHJhaW4hIFRoZSBDaXZpYyBMaWJyYXJ5IGlzIHdhcm0sIGRyeSwgYW5kIG9wZW4gdG8gZXZlcnlvbmUuJyxcbiAgICB9KSxcbiAgICBkZWJyaWVmU3VjY2Vzczoge1xuICAgICAgaGVhZGxpbmU6ICdEcnksIFdhcm0sIGFuZCBTeW5jaHJvbml6ZWQhJyxcbiAgICAgIHdoeUl0V29ya2VkOlxuICAgICAgICAnWW91IHVzZWQgc2hhcmVkIGNvbnRleHRcdTIwMTR0aGUgcmFpbnN0b3JtXHUyMDE0dG8gcmVhbGl6ZSBib3RoIG9mIHlvdSB3b3VsZCBuYXR1cmFsbHkgc2VlayBkcnkgaW5kb29yIHNoZWx0ZXIgYXQgdGhlIENpdmljIExpYnJhcnkuJyxcbiAgICAgIHJlYWxXb3JsZFRha2Vhd2F5OlxuICAgICAgICAnRm9jYWwgcG9pbnRzIHNoaWZ0IHdpdGggY29udGV4dCEgUGF5aW5nIGF0dGVudGlvbiB0byB3ZWF0aGVyLCB0aW1lIG9mIGRheSwgYW5kIHNoYXJlZCBzb2NpYWwgbm9ybXMgbWFrZXMgc2lsZW50IHRlYW13b3JrIGVmZm9ydGxlc3MuJyxcbiAgICB9LFxuICAgIGRlYnJpZWZNaXNzOiB7XG4gICAgICBoZWFkbGluZTogJ0NhdWdodCBpbiB0aGUgUmFpbiEnLFxuICAgICAgd2h5SXRNaXNzZWQ6XG4gICAgICAgICdUaGUgU3RyYW5nZXIgZHVja2VkIGluc2lkZSB0aGUgZHJ5IENpdmljIExpYnJhcnkgbG9iYnkgaW5zdGVhZCBvZiB3YWl0aW5nIG91dGRvb3JzIGluIHRoZSBkb3ducG91ci4nLFxuICAgICAgdGlwOiAnUmVhZCBlYWNoIGxhbmRtYXJrXHUyMDE5cyB0cmFpdHMgY2FyZWZ1bGx5XHUyMDE0dGhpbmsgYWJvdXQgd2hhdCBtYWtlcyBzZW5zZSBpbiBwb3VyaW5nIHJhaW4uJyxcbiAgICB9LFxuICB9LFxuXG4gIC8vIExFVkVMIDQgXHUyMDE0IENvc3RseSBTaWduYWxzIHZzLiBDaGVhcCBUYWxrIChSZWFkaW5nIFNpZ25hbHMpXG4gIHtcbiAgICBpZDogNCxcbiAgICB0aXRsZTogJ1doaXNwZXIgdnMuIEJlYWNvbicsXG4gICAgc3VidGl0bGU6ICdEaXN0aW5ndWlzaGluZyBIb25lc3QgQ29zdGx5IFNpZ25hbHMgZnJvbSBDaGVhcCBUYWxrJyxcbiAgICBjb25jZXB0SWQ6ICdjb3N0bHlfc2lnbmFsJyxcbiAgICBvYmplY3RpdmVUZXh0OlxuICAgICAgJ1R3byBzaWduYWxzIGFwcGVhcmVkIG9uIHlvdXIgbWFwISBPbmUgaXMgZnJlZSBcIkNoZWFwIFRhbGtcIiBhbmQgb25lIGlzIGEgcmVhbCBcIkNvc3RseSBCZWFjb24uXCIgVHJ1c3QgdGhlIGhvbmVzdCBzaWduYWwuJyxcbiAgICBoaW50VGV4dDpcbiAgICAgICdDaGVhcCBUYWxrIGNvc3RzIDAgRW5lcmd5IHNvIGFueW9uZSBjYW4gc3BhbSBpdC4gQSBDb3N0bHkgQmVhY29uIGNvc3RzIDIgRW5lcmd5IHRva2Vuc1x1MjAxNHByb3ZpbmcgeW91ciBwYXJ0bmVyIHRydWx5IGNvbW1pdHRlZCB0byB0aGF0IHNwb3QhJyxcbiAgICB3ZWF0aGVyOiAnY2xlYXInLFxuICAgIHBsYXllckNhblNpZ25hbDogZmFsc2UsXG4gICAgc3RhcnRpbmdFbmVyZ3k6IDAsXG4gICAgY29zdGx5U2lnbmFsQ29zdDogMixcbiAgICBjb25jZXB0UG9wdXA6IHtcbiAgICAgIGNvbmNlcHRJZDogJ2Nvc3RseV9zaWduYWwnLFxuICAgICAgZXllYnJvdzogJ05ldyBDb25jZXB0IFVubG9ja2VkJyxcbiAgICAgIHRpdGxlOiAnQ29zdGx5IFNpZ25hbCB2cy4gQ2hlYXAgVGFsaycsXG4gICAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgICAnQ2hlYXAgVGFsayBpcyBhIGZyZWUgbWVzc2FnZSBhbnlvbmUgY2FuIHNlbmQgd2l0aG91dCBiYWNraW5nIGl0IHVwLiBBIENvc3RseSBTaWduYWwgdXNlcyByZWFsIGVmZm9ydCBvciBsaW1pdGVkIHJlc291cmNlcyAobGlrZSBzcGVuZGluZyAyIEVuZXJneSB0b2tlbnMgdG8gbGlnaHQgYSBjaXR5IGJlYWNvbiksIHByb3ZpbmcgdGhlIHNlbmRlciB0cnVseSBtZWFucyBpdCEnLFxuICAgICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICAgJ0Egc3RyYW5nZXIgc2F5aW5nIFwidHJ1c3QgbWUhXCIgaXMgQ2hlYXAgVGFsay4gQSB0ZWFtbWF0ZSB3aG8gc2hvd3MgdXAgZWFybHkgd2l0aCBzbmFja3MgYW5kIHNsaWRlcyBhbHJlYWR5IG1hZGUgaXMgc2VuZGluZyBhIENvc3RseSBTaWduYWwuJyxcbiAgICB9LFxuICAgIGxhbmRtYXJrczogW1xuICAgICAge1xuICAgICAgICBpZDogJ21hcmtldCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdBIGZsaWNrZXJpbmcgYW5vbnltb3VzIG1lc3NhZ2UgcmVhZHM6IFwiTWVldCBhdCBNYXJrZXQ/PyBNYXliZSBsb2xcIiBcdTIwMTQgc2VudCBmb3IgMCBFbmVyZ3kuJyxcbiAgICAgICAgdGFnczogW3sgbGFiZWw6ICdcdUQ4M0RcdURDQUMgQ2hlYXAgVGFsayAoMCBcdTI2QTEpJywga2luZDogJ2NoZWFwJyB9XSxcbiAgICAgICAgaW5jb21pbmdTaWduYWw6ICdjaGVhcF90YWxrJyxcbiAgICAgICAgaW5jb21pbmdTaWduYWxUZXh0OiAnQ2hlYXAgVGFsayAoMCBcdTI2QTEpOiBcIk1hcmtldD8gTWF5YmU/XCInLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwaWVyJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0EgYnJpbGxpYW50IGdvbGRlbiBTaWduYWwgQmVhY29uIGJ1cm5zIHN0ZWFkaWx5IGFib3ZlIHRoZSBGZXJyeSBQaWVyISBMaWdodGluZyBpdCBjb3N0IHlvdXIgcGFydG5lciAyIHByZWNpb3VzIEVuZXJneSB0b2tlbnMuJyxcbiAgICAgICAgdGFnczogW1xuICAgICAgICAgIHsgbGFiZWw6ICdcdUQ4M0RcdUREMjUgQ29zdGx5IEJlYWNvbiAoMiBcdTI2QTEpJywga2luZDogJ2Nvc3RseScgfSxcbiAgICAgICAgICB7IGxhYmVsOiAnVmVyaWZpZWQgQ29tbWl0bWVudCcsIGtpbmQ6ICdzaGFyZWQnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGluY29taW5nU2lnbmFsOiAnY29zdGx5X3NpZ25hbCcsXG4gICAgICAgIGluY29taW5nU2lnbmFsVGV4dDogJ0Nvc3RseSBCZWFjb24gKDIgXHUyNkExKTogUGFydG5lciBjb21taXR0ZWQhJyxcbiAgICAgICAgc3VidGxlSGludDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbGlicmFyeScsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdRdWlldCBhZnRlcm5vb24gYXQgdGhlIENpdmljIExpYnJhcnkuIE5vIHNpZ25hbHMgaGVyZS4nLFxuICAgICAgICB0YWdzOiBbeyBsYWJlbDogJ05vIFNpZ25hbCcsIGtpbmQ6ICdzaGFyZWQnIH1dLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdmb3VudGFpbicsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdTdW5ueSBhZnRlcm5vb24gYXQgdGhlIFBhcmsgRm91bnRhaW4uIE5vIHNpZ25hbHMgaGVyZS4nLFxuICAgICAgICB0YWdzOiBbeyBsYWJlbDogJ05vIFNpZ25hbCcsIGtpbmQ6ICdzaGFyZWQnIH1dLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlc29sdmVQYXJ0bmVyQ2hvaWNlOiAoKSA9PiAoe1xuICAgICAgcGFydG5lckxhbmRtYXJrOiAncGllcicsXG4gICAgICBwYXJ0bmVyVGhvdWdodDpcbiAgICAgICAgJ0kgc3BlbnQgMiBFbmVyZ3kgdG9rZW5zIGxpZ2h0aW5nIHRoZSBSaXZlcmZyb250IEZlcnJ5IFBpZXIgYmVhY29uIHNvIHlvdSB3b3VsZCBrbm93IGZvciBzdXJlIEkgYW0gaGVhZGluZyB0aGVyZSEnLFxuICAgIH0pLFxuICAgIGRlYnJpZWZTdWNjZXNzOiB7XG4gICAgICBoZWFkbGluZTogJ1NpZ25hbCBEZWNvZGVkXHUyMDE0VHJ1c3QgRWFybmVkIScsXG4gICAgICB3aHlJdFdvcmtlZDpcbiAgICAgICAgJ1lvdSBpZ25vcmVkIHRoZSBmcmVlLCBmbGFreSBDaGVhcCBUYWxrIHBpbmcgYXQgdGhlIE1hcmtldCBhbmQgZm9sbG93ZWQgdGhlIENvc3RseSBCZWFjb24gYXQgdGhlIEZlcnJ5IFBpZXIuJyxcbiAgICAgIHJlYWxXb3JsZFRha2Vhd2F5OlxuICAgICAgICAnSW4gZXZlcnlkYXkgbGlmZVx1MjAxNGZyb20gb25saW5lIHJldmlld3MgdG8gZnJpZW5kc2hpcHNcdTIwMTRhY3Rpb25zIHRoYXQgcmVxdWlyZSBnZW51aW5lIGVmZm9ydCBhcmUgbXVjaCBtb3JlIHRydXN0d29ydGh5IHRoYW4gZW1wdHkgd29yZHMuJyxcbiAgICB9LFxuICAgIGRlYnJpZWZNaXNzOiB7XG4gICAgICBoZWFkbGluZTogJ0Zvb2xlZCBieSBDaGVhcCBUYWxrIScsXG4gICAgICB3aHlJdE1pc3NlZDpcbiAgICAgICAgJ1RoZSBhbm9ueW1vdXMgQ2hlYXAgVGFsayBwaW5nIGNvc3QgMCBFbmVyZ3kgYW5kIHdhcyBqdXN0IG5vaXNlLiBZb3VyIHJlYWwgcGFydG5lciBzcGVudCAyIEVuZXJneSB0byBsaWdodCB0aGUgYmVhY29uIGF0IHRoZSBGZXJyeSBQaWVyLicsXG4gICAgICB0aXA6ICdMb29rIGZvciB0aGUgYnJpZ2h0IGdvbGRlbiBDb3N0bHkgQmVhY29uXHUyMDE0aXQgcHJvdmVzIHJlYWwgY29tbWl0bWVudCEnLFxuICAgIH0sXG4gIH0sXG5cbiAgLy8gTEVWRUwgNSBcdTIwMTQgQWN0aXZlIENvc3RseSBTaWduYWxpbmcgKFNlbmRpbmcgWW91ciBPd24gU2lnbmFsKVxuICB7XG4gICAgaWQ6IDUsXG4gICAgdGl0bGU6ICdMaWdodGluZyB0aGUgUGFjdCcsXG4gICAgc3VidGl0bGU6ICdTZW5kaW5nIGEgQ3JlZGlibGUgQ29tbWl0bWVudCcsXG4gICAgY29uY2VwdElkOiAnY3JlZGlibGVfY29tbWl0bWVudCcsXG4gICAgb2JqZWN0aXZlVGV4dDpcbiAgICAgICdUd28gdHdpbiBsYW5kbWFya3MgbG9vayBlcXVhbGx5IGdvb2QhIFBpY2sgb25lIGFuZCBsaWdodCBhIENvc3RseSBCZWFjb24gKDIgXHUyNkExKSBiZWZvcmUgbWVldGluZyBzbyB5b3VyIHBhcnRuZXIgdHJ1c3RzIHlvdXIgcGxhbi4nLFxuICAgIGhpbnRUZXh0OlxuICAgICAgJ1RhcCBlaXRoZXIgdGhlIEdyYW5kIFRyYWluIFN0YXRpb24gb3IgdGhlIFNpZ25hbCBPYnNlcnZhdG9yeSwgY2xpY2sgXCJMaWdodCBDb3N0bHkgQmVhY29uICgyIFx1MjZBMSlcIiwgdGhlbiBjbGljayBcIk1lZXQgSGVyZSFcIiBvbiB0aGF0IHNhbWUgc3BvdC4nLFxuICAgIHdlYXRoZXI6ICdjbGVhcicsXG4gICAgcGxheWVyQ2FuU2lnbmFsOiB0cnVlLFxuICAgIHN0YXJ0aW5nRW5lcmd5OiAzLFxuICAgIGNvc3RseVNpZ25hbENvc3Q6IDIsXG4gICAgY29uY2VwdFBvcHVwOiB7XG4gICAgICBjb25jZXB0SWQ6ICdjcmVkaWJsZV9jb21taXRtZW50JyxcbiAgICAgIGV5ZWJyb3c6ICdOZXcgTWVjaGFuaWMgVW5sb2NrZWQnLFxuICAgICAgdGl0bGU6ICdDcmVkaWJsZSBDb21taXRtZW50IChZb3VyIFR1cm4gdG8gU2lnbmFsISknLFxuICAgICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICAgJ05vdyBZT1UgaGF2ZSAzIFNpZ25hbCBFbmVyZ3kgKFx1MjZBMSkhIFdoZW4gdHdvIGxhbmRtYXJrcyBhcmUgdGllZCwgc2VuZGluZyBmcmVlIENoZWFwIFRhbGsgbGVhdmVzIHlvdXIgcGFydG5lciB1bnN1cmUuIFNwZW5kaW5nIDIgXHUyNkExIHRvIGxpZ2h0IGEgQ29zdGx5IEJlYWNvbiBwcm92ZXMgeW91IGFyZSBzZXJpb3VzXHUyMDE0c28geW91ciBwYXJ0bmVyIHdpbGwgZ2xhZGx5IG1lZXQgeW91IHRoZXJlIScsXG4gICAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgICAnUmVzZXJ2aW5nIGEgdGFibGUgb3IgYnV5aW5nIGV2ZW50IHRpY2tldHMgaW4gYWR2YW5jZSBzaG93cyB5b3VyIGdyb3VwIHlvdSBhcmUgMTAwJSBjb21taXR0ZWQsIG1ha2luZyBpdCBlYXN5IGZvciBldmVyeW9uZSBlbHNlIHRvIGpvaW4uJyxcbiAgICB9LFxuICAgIGxhbmRtYXJrczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3N0YXRpb24nLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnTWFqb3Igbm9ydGhlcm4gdHJhbnNpdCBodWIuIEVxdWFsbHkgcHJvbWluZW50IHRvIHRoZSBPYnNlcnZhdG9yeSB0b2RheVx1MjAxNGEgNTAvNTAgdG9zcy11cCB3aXRob3V0IGEgc3Ryb25nIHNpZ25hbC4nLFxuICAgICAgICB0YWdzOiBbeyBsYWJlbDogJ1RpZWQgRm9jYWwgUG9pbnQnLCBraW5kOiAnc2hhcmVkJyB9XSxcbiAgICAgICAgc3VidGxlSGludDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnb2JzZXJ2YXRvcnknLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnR2xlYW1pbmcgaGlsbHRvcCB0b3dlciB2aXNpYmxlIGFjcm9zcyB0aGUgc2t5bGluZS4gRXF1YWxseSBwcm9taW5lbnQgdG8gdGhlIFRyYWluIFN0YXRpb25cdTIwMTRhIDUwLzUwIHRvc3MtdXAgd2l0aG91dCBhIHN0cm9uZyBzaWduYWwuJyxcbiAgICAgICAgdGFnczogW3sgbGFiZWw6ICdUaWVkIEZvY2FsIFBvaW50Jywga2luZDogJ3NoYXJlZCcgfV0sXG4gICAgICAgIHN1YnRsZUhpbnQ6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21hcmtldCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnT3JkaW5hcnkgc2lkZSBzcXVhcmUuJyxcbiAgICAgICAgdGFnczogW3sgbGFiZWw6ICdTaWRlIFNwb3QnLCBraW5kOiAnc2hhcmVkJyB9XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZm91bnRhaW4nLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1F1aWV0IHBhcmsgZm91bnRhaW4uJyxcbiAgICAgICAgdGFnczogW3sgbGFiZWw6ICdTaWRlIFNwb3QnLCBraW5kOiAnc2hhcmVkJyB9XSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZXNvbHZlUGFydG5lckNob2ljZTogKHsgbGFuZG1hcmtJZCwgdHlwZSB9KSA9PiB7XG4gICAgICBpZiAodHlwZSA9PT0gJ2Nvc3RseV9zaWduYWwnICYmIGxhbmRtYXJrSWQpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBwYXJ0bmVyTGFuZG1hcms6IGxhbmRtYXJrSWQsXG4gICAgICAgICAgcGFydG5lclRob3VnaHQ6IGBJIHNhdyB5b3VyIGJyaWdodCBDb3N0bHkgQmVhY29uIGF0IHRoZSAke0xBTkRNQVJLX0NBVEFMT0dbbGFuZG1hcmtJZF0ubmFtZX0hIFNwZW5kaW5nIDIgRW5lcmd5IHByb3ZlZCB5b3Ugd2VyZSBzZXJpb3VzLCBzbyBJIGh1cnJpZWQgc3RyYWlnaHQgdGhlcmUuYCxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIC8vIFdpdGhvdXQgYSBjb3N0bHkgc2lnbmFsLCBwYXJ0bmVyIGhlc2l0YXRlcyBhbmQgcGlja3MgdGhlIG9wcG9zaXRlIHRpZWQgbGFuZG1hcmtcbiAgICAgIGNvbnN0IGZhbGxiYWNrOiBMYW5kbWFya0lkID0gbGFuZG1hcmtJZCA9PT0gJ3N0YXRpb24nID8gJ29ic2VydmF0b3J5JyA6ICdzdGF0aW9uJztcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHBhcnRuZXJMYW5kbWFyazogZmFsbGJhY2ssXG4gICAgICAgIHBhcnRuZXJUaG91Z2h0OlxuICAgICAgICAgIHR5cGUgPT09ICdjaGVhcF90YWxrJ1xuICAgICAgICAgICAgPyBgWW91ciBmcmVlIENoZWFwIFRhbGsgcGluZyBjb3VsZCBoYXZlIGJlZW4gYSBydW1vciBvciBtaXN0YWtlLCBzbyBJIGd1ZXNzZWQgdGhlICR7TEFORE1BUktfQ0FUQUxPR1tmYWxsYmFja10ubmFtZX0gaW5zdGVhZC5gXG4gICAgICAgICAgICA6IGBXaXRob3V0IGEgY2xlYXIgYmVhY29uIHRvIGJyZWFrIHRoZSB0aWUsIEkgZ3Vlc3NlZCB0aGUgJHtMQU5ETUFSS19DQVRBTE9HW2ZhbGxiYWNrXS5uYW1lfS5gLFxuICAgICAgfTtcbiAgICB9LFxuICAgIGRlYnJpZWZTdWNjZXNzOiB7XG4gICAgICBoZWFkbGluZTogJ0NyZWRpYmxlIENvbW1pdG1lbnQgVW5sb2NrZWQhJyxcbiAgICAgIHdoeUl0V29ya2VkOlxuICAgICAgICAnQnkgaW52ZXN0aW5nIDIgRW5lcmd5IHRva2VucyBpbnRvIGEgQ29zdGx5IEJlYWNvbiwgeW91IGJyb2tlIHRoZSA1MC81MCB0aWUgYW5kIGdhdmUgdGhlIFN0cmFuZ2VyIHRvdGFsIGNvbmZpZGVuY2UgdG8gbWVldCB5b3UuJyxcbiAgICAgIHJlYWxXb3JsZFRha2Vhd2F5OlxuICAgICAgICAnV2hlbiBhIHNpdHVhdGlvbiBpcyB1bmNlcnRhaW4sIHRha2luZyB0aGUgZmlyc3QgdmlzaWJsZSBzdGVwIG9mIHJlYWwgZWZmb3J0IGJ1aWxkcyBpbnN0YW50IHRydXN0IGFuZCByYWxsaWVzIG90aGVycyBhcm91bmQgeW91ciBwbGFuLicsXG4gICAgfSxcbiAgICBkZWJyaWVmTWlzczoge1xuICAgICAgaGVhZGxpbmU6ICdUaGUgVGllIFdhc25cdTIwMTl0IEJyb2tlbiEnLFxuICAgICAgd2h5SXRNaXNzZWQ6XG4gICAgICAgICdXaXRob3V0IGEgQ29zdGx5IEJlYWNvbiwgdHdvIGVxdWFsbHkgZmFtb3VzIGxhbmRtYXJrcyBjcmVhdGUgYSBndWVzc2luZyBnYW1lXHUyMDE0YW5kIGZyZWUgQ2hlYXAgVGFsayB3YXNuXHUyMDE5dCBjb252aW5jaW5nIGVub3VnaC4nLFxuICAgICAgdGlwOiAnQmVmb3JlIHByZXNzaW5nIFwiTWVldCBIZXJlIVwiLCBzcGVuZCAyIFx1MjZBMSB0byBsaWdodCBhIENvc3RseSBCZWFjb24gYXQgeW91ciBjaG9zZW4gbGFuZG1hcmssIHRoZW4gbWVldCB0aGVyZSEnLFxuICAgIH0sXG4gIH0sXG5cbiAgLy8gTEVWRUwgNiBcdTIwMTQgUmVhbC1Xb3JsZCBJbnRlZ3JhdGlvbiAjMTogRmVzdGl2YWwgQ3Jvd2QgKE5vIENlbGwgU2VydmljZSlcbiAge1xuICAgIGlkOiA2LFxuICAgIHRpdGxlOiAnRmVzdGl2YWwgQ3Jvd2QgXHUyMDE0IE5vIENlbGwgU2VydmljZScsXG4gICAgc3VidGl0bGU6ICdSZWFsLVdvcmxkIEludGVncmF0aW9uIFx1MjAyMiBGaWx0ZXJpbmcgUnVtb3JzICYgRmluZGluZyB0aGUgSHViJyxcbiAgICBjb25jZXB0SWQ6ICdzY2hlbGxpbmdfZm9jYWxfcG9pbnQnLFxuICAgIG9iamVjdGl2ZVRleHQ6XG4gICAgICAnQ2VsbCBzZXJ2aWNlIGNyYXNoZWQgYXQgdGhlIFN1bW1lciBTdHJlZXQgRmVzdGl2YWwhIElnbm9yZSB0aGUgbm9pc3kgY3Jvd2QgcnVtb3IgYW5kIGZpbmQgdGhlIHVubWlzdGFrYWJsZSBGZXN0aXZhbCBJbmZvIEh1Yi4nLFxuICAgIGhpbnRUZXh0OlxuICAgICAgJ1RoZXJlIGlzIGEgQ2hlYXAgVGFsayBydW1vciBhdCB0aGUgTWFya2V0LCBhbmQgYSBwcml2YXRlIG5vdGUgYXQgdGhlIEZvdW50YWluLiBMb29rIGZvciB0aGUgY2VudHJhbCBsYW5kbWFyayBzZXJ2aW5nIGFzIHRoZSBvZmZpY2lhbCBGZXN0aXZhbCBJbmZvIEh1YiEnLFxuICAgIHdlYXRoZXI6ICdmZXN0aXZhbCcsXG4gICAgcGxheWVyQ2FuU2lnbmFsOiBmYWxzZSxcbiAgICBzdGFydGluZ0VuZXJneTogMCxcbiAgICBjb3N0bHlTaWduYWxDb3N0OiAyLFxuICAgIGNvbmNlcHRQb3B1cDoge1xuICAgICAgY29uY2VwdElkOiAnY2hlYXBfdGFsaycsXG4gICAgICBleWVicm93OiAnUmVhbC1Xb3JsZCBTY2VuYXJpbycsXG4gICAgICB0aXRsZTogJ0Nyb3dkZWQgRmVzdGl2YWwsIFplcm8gQmFycycsXG4gICAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgICAnQXQgY29uY2VydHMsIGZhaXJzLCBhbmQgcGFyYWRlcywgb3ZlcmxvYWRlZCBjZWxsIHRvd2VycyBvZnRlbiBzdG9wIHRleHRzIGZyb20gZ29pbmcgdGhyb3VnaC4gQ29tYmluZSBldmVyeXRoaW5nIHlvdSBsZWFybmVkOiBpZ25vcmUgc2hha3kgQ2hlYXAgVGFsayBydW1vcnMsIHNraXAgcHJpdmF0ZSBzcG90cywgYW5kIHBpY2sgdGhlIGNsZWFyZXN0IHB1YmxpYyBGb2NhbCBQb2ludCEnLFxuICAgICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICAgJ1NtYXJ0IGZhbWlsaWVzIGFuZCBzY2hvb2wgdHJpcHMgYWx3YXlzIGFncmVlIG9uIGEgYmFja3VwIGZvY2FsIHBvaW50XHUyMDE0bGlrZSB0aGUgbWFpbiBJbmZvIEJvb3RoIG9yIENlbnRyYWwgQ2xvY2t0b3dlclx1MjAxNGJlZm9yZSBlbnRlcmluZyBhIGh1Z2UgY3Jvd2QuJyxcbiAgICB9LFxuICAgIGxhbmRtYXJrczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2Nsb2NrdG93ZXInLFxuICAgICAgICBkaXNwbGF5TmFtZTogJ0Nsb2NrdG93ZXIgSW5mbyBCb290aCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdSaWdodCBhdCB0aGUgaGVhcnQgb2YgdGhlIGZlc3RpdmFsIHdpdGggYSBnaWFudCBcIkxPU1QgJiBGT1VORCAvIE1FRVRJTkcgUE9JTlRcIiBiYW5uZXIgdmlzaWJsZSBvdmVyIHRoZSBjcm93ZC4nLFxuICAgICAgICB0YWdzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJ09mZmljaWFsIE1lZXRpbmcgSHViJywga2luZDogJ3NoYXJlZCcgfSxcbiAgICAgICAgICB7IGxhYmVsOiAnVmlzaWJsZSBBYm92ZSBDcm93ZCcsIGtpbmQ6ICdzaGFyZWQnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN1YnRsZUhpbnQ6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21hcmtldCcsXG4gICAgICAgIGRpc3BsYXlOYW1lOiAnQ3Jvd2RlZCBGb29kIFN0YWxscycsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdTb21lb25lIGluIHRoZSBjcm93ZCBzaG91dGVkIGEgcnVtb3I6IFwiSSB0aGluayB5b3VyIGdyb3VwIHdlbnQgYnkgdGhlIHRhY29zP1wiIChVbnZlcmlmaWVkIENoZWFwIFRhbGspLicsXG4gICAgICAgIHRhZ3M6IFt7IGxhYmVsOiAnXHVEODNEXHVEQ0FDIENyb3dkIFJ1bW9yICgwIFx1MjZBMSknLCBraW5kOiAnY2hlYXAnIH1dLFxuICAgICAgICBpbmNvbWluZ1NpZ25hbDogJ2NoZWFwX3RhbGsnLFxuICAgICAgICBpbmNvbWluZ1NpZ25hbFRleHQ6ICdVbnZlcmlmaWVkIFJ1bW9yOiBcIk1heWJlIHRoZSBmb29kIHN0YWxscz9cIicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ZvdW50YWluJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ1lvdXIgcGVyc29uYWwgZmF2b3JpdGUgc2hhZGVkIGJlbmNoLCBoaWRkZW4gYmVoaW5kIHRhbGwgZmVzdGl2YWwgdGVudHMuJyxcbiAgICAgICAgdGFnczogW3sgbGFiZWw6ICdIaWRkZW4gXHUyMDIyIFByaXZhdGUgTm90ZScsIGtpbmQ6ICdwcml2YXRlJyB9XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncGllcicsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdGaXJld29ya3MgYmFyZ2Ugc2V0dXAgem9uZVx1MjAxNGZlbmNlZCBvZmYgdW50aWwgdG9uaWdodC4nLFxuICAgICAgICB0YWdzOiBbeyBsYWJlbDogJ0ZlbmNlZCBPZmYnLCBraW5kOiAncHJpdmF0ZScgfV0sXG4gICAgICAgIGNsb3NlZDogdHJ1ZSxcbiAgICAgICAgY2xvc2VkUmVhc29uOiAnRmlyZXdvcmtzIFByZXAnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsaWJyYXJ5JyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0NhbG0gc2lkZSBzdHJlZXQgb3V0c2lkZSB0aGUgZmVzdGl2YWwgcGVyaW1ldGVyLicsXG4gICAgICAgIHRhZ3M6IFt7IGxhYmVsOiAnT3V0c2lkZSBGZXN0aXZhbCcsIGtpbmQ6ICdzaGFyZWQnIH1dLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzdGF0aW9uJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0J1c3kgY29tbXV0ZXIgcGxhdGZvcm0gbm9ydGggb2YgdGhlIGZlc3RpdmFsIGdhdGVzLicsXG4gICAgICAgIHRhZ3M6IFt7IGxhYmVsOiAnTm9ydGggRXhpdCcsIGtpbmQ6ICdzaGFyZWQnIH1dLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlc29sdmVQYXJ0bmVyQ2hvaWNlOiAoKSA9PiAoe1xuICAgICAgcGFydG5lckxhbmRtYXJrOiAnY2xvY2t0b3dlcicsXG4gICAgICBwYXJ0bmVyVGhvdWdodDpcbiAgICAgICAgJ1dpdGggY2VsbCBzZXJ2aWNlIGRvd24sIEkgd2Fsa2VkIHN0cmFpZ2h0IHRvIHRoZSBDbG9ja3Rvd2VyIEluZm8gQm9vdGggd2hlcmUgZXZlcnlvbmUgY2FuIHNwb3QgZWFjaCBvdGhlciBhYm92ZSB0aGUgY3Jvd2QhJyxcbiAgICB9KSxcbiAgICBkZWJyaWVmU3VjY2Vzczoge1xuICAgICAgaGVhZGxpbmU6ICdSZXVuaXRlZCBpbiB0aGUgQ3Jvd2QhJyxcbiAgICAgIHdoeUl0V29ya2VkOlxuICAgICAgICAnWW91IGZpbHRlcmVkIG91dCB0aGUgbm9pc3kgQ2hlYXAgVGFsayBydW1vciBhbmQgcHJpdmF0ZSBzcG90cywgaGVhZGluZyBzdHJhaWdodCB0byB0aGUgY2xlYXJlc3Qgc2hhcmVkIGZvY2FsIHBvaW50OiB0aGUgQ2xvY2t0b3dlciBJbmZvIEJvb3RoLicsXG4gICAgICByZWFsV29ybGRUYWtlYXdheTpcbiAgICAgICAgJ05leHQgdGltZSB5b3UgdmlzaXQgYSBidXN5IGZhaXIsIHN0YWRpdW0sIG9yIGFpcnBvcnQsIHNwb3QgdGhlICMxIFNjaGVsbGluZyBGb2NhbCBQb2ludCByaWdodCBhd2F5XHUyMDE0aXQgaXMgeW91ciBidWlsdC1pbiBzYWZldHkgbmV0IScsXG4gICAgfSxcbiAgICBkZWJyaWVmTWlzczoge1xuICAgICAgaGVhZGxpbmU6ICdMb3N0IGluIHRoZSBGZXN0aXZhbCBCdXp6IScsXG4gICAgICB3aHlJdE1pc3NlZDpcbiAgICAgICAgJ1lvdXIgcGFydG5lciBza2lwcGVkIHRoZSB1bnZlcmlmaWVkIGZvb2Qtc3RhbGwgcnVtb3IgYW5kIHdhaXRlZCBhdCB0aGUgY2VudHJhbCBDbG9ja3Rvd2VyIEluZm8gQm9vdGguJyxcbiAgICAgIHRpcDogJ0xvb2sgZm9yIHRoZSBsYW5kbWFyayB3aXRoIHRoZSBzaGFyZWQgb2ZmaWNpYWwgbWVldGluZy1wb2ludCB0YWcgYXQgdGhlIGNlbnRlciBvZiB0aGUgbWFwLicsXG4gICAgfSxcbiAgfSxcblxuICAvLyBMRVZFTCA3IFx1MjAxNCBSZWFsLVdvcmxkIEludGVncmF0aW9uICMyOiBDYXBzdG9uZSAoR3JvdXAgUHJvamVjdCBQYWN0KVxuICB7XG4gICAgaWQ6IDcsXG4gICAgdGl0bGU6ICdUaGUgU2NpZW5jZSBTaG93Y2FzZSBQYWN0JyxcbiAgICBzdWJ0aXRsZTogJ0NhcHN0b25lIFx1MjAyMiBBc3ltbWV0cnkgKyBDb3N0bHkgU2lnbmFsaW5nIGluIEFjdGlvbicsXG4gICAgY29uY2VwdElkOiAnY3JlZGlibGVfY29tbWl0bWVudCcsXG4gICAgb2JqZWN0aXZlVGV4dDpcbiAgICAgICdDb29yZGluYXRlIGEgc3R1ZGVudCBwcm9qZWN0IG1lZXR1cCEgT25lIGhhbGwgaXMgYm9va2VkLCBhbmQgdHdvIHZlbnVlcyBhcmUgb3Blbi4gUmVzZXJ2ZSBhIHJvb20gd2l0aCBhIENvc3RseSBTaWduYWwgKDIgXHUyNkExKSBhdCBhbiBvcGVuIHNoYXJlZCB2ZW51ZSwgdGhlbiBtZWV0IHRoZXJlIScsXG4gICAgaGludFRleHQ6XG4gICAgICAnVGhlIExpYnJhcnkgaXMgYm9va2VkIHRvZGF5LiBQaWNrIGFuIG9wZW4gc2hhcmVkIHZlbnVlIChUcmFpbiBTdGF0aW9uIG9yIE9ic2VydmF0b3J5KSwgY2xpY2sgXCJMaWdodCBDb3N0bHkgQmVhY29uICgyIFx1MjZBMSlcIiB0byByZXNlcnZlIGl0LCB0aGVuIGNsaWNrIFwiTWVldCBIZXJlIVwiJyxcbiAgICB3ZWF0aGVyOiAnY2xlYXInLFxuICAgIHBsYXllckNhblNpZ25hbDogdHJ1ZSxcbiAgICBzdGFydGluZ0VuZXJneTogMyxcbiAgICBjb3N0bHlTaWduYWxDb3N0OiAyLFxuICAgIGNvbmNlcHRQb3B1cDoge1xuICAgICAgY29uY2VwdElkOiAnY3JlZGlibGVfY29tbWl0bWVudCcsXG4gICAgICBleWVicm93OiAnRmluYWwgQ2hhbGxlbmdlJyxcbiAgICAgIHRpdGxlOiAnVGhlIEdyb3VwIFByb2plY3QgUGFjdCcsXG4gICAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgICAnUHV0IGFsbCB5b3VyIHNraWxscyB0b2dldGhlciEgWW91IGFyZSB0ZWFtaW5nIHVwIHdpdGggYSBzdHVkZW50IGZyb20gYW5vdGhlciBzY2hvb2wgZm9yIHRoZSBDaXR5IFNjaWVuY2UgU2hvd2Nhc2UuIENoZWNrIHdoaWNoIHZlbnVlcyBhcmUgYWN0dWFsbHkgb3BlbiwgaW52ZXN0IEVuZXJneSBpbiBhIENvc3RseSBTaWduYWwgKHJvb20gcmVzZXJ2YXRpb24pIHRvIHByb3ZlIGNvbW1pdG1lbnQsIGFuZCBsb2NrIGluIHlvdXIgbWVldGluZyBzcG90IScsXG4gICAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgICAnSW4gc2Nob29sIHByb2plY3RzIGFuZCByZWFsIGNhcmVlcnMsIGNsZWFyIHByZXBhcmF0aW9uXHUyMDE0bGlrZSBib29raW5nIGEgc3R1ZHkgcm9vbSBhbmQgc2hhcmluZyBhbiBhZ2VuZGFcdTIwMTR0dXJucyBzdHJhbmdlcnMgaW50byByZWxpYWJsZSB0ZWFtbWF0ZXMuJyxcbiAgICB9LFxuICAgIGxhbmRtYXJrczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2xpYnJhcnknLFxuICAgICAgICBkaXNwbGF5TmFtZTogJ0NpdmljIExpYnJhcnkgU3R1ZHkgSGFsbCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdCb29rZWQgZm9yIGEgcmVnaW9uYWwgY2hlc3MgdG91cm5hbWVudCBhbGwgYWZ0ZXJub29uXHUyMDE0bm8gdGFibGVzIGF2YWlsYWJsZS4nLFxuICAgICAgICB0YWdzOiBbeyBsYWJlbDogJ0Z1bGx5IEJvb2tlZCcsIGtpbmQ6ICdwcml2YXRlJyB9XSxcbiAgICAgICAgY2xvc2VkOiB0cnVlLFxuICAgICAgICBjbG9zZWRSZWFzb246ICdCb29rZWQgT3V0JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3RhdGlvbicsXG4gICAgICAgIGRpc3BsYXlOYW1lOiAnU3RhdGlvbiBJbm5vdmF0aW9uIExvdW5nZScsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdCcmlnaHQgcHVibGljIHN0dWR5IGxvdW5nZSB3aXRoIHBvd2VyIG91dGxldHMgYW5kIHByb2plY3QgdGFibGVzLiBPcGVuIHRvIGJvdGggc2Nob29scyEnLFxuICAgICAgICB0YWdzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJ09wZW4gU2hhcmVkIFZlbnVlJywga2luZDogJ3NoYXJlZCcgfSxcbiAgICAgICAgICB7IGxhYmVsOiAnUmVzZXJ2YWJsZScsIGtpbmQ6ICdjb3N0bHknIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHN1YnRsZUhpbnQ6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ29ic2VydmF0b3J5JyxcbiAgICAgICAgZGlzcGxheU5hbWU6ICdPYnNlcnZhdG9yeSBTY2llbmNlIExhYicsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdQdWJsaWMgbWFrZXItc3BhY2UgdGVycmFjZSB3aXRoIHdoaXRlYm9hcmRzIGFuZCBkZW1vIGJlbmNoZXMuIE9wZW4gdG8gYm90aCBzY2hvb2xzIScsXG4gICAgICAgIHRhZ3M6IFtcbiAgICAgICAgICB7IGxhYmVsOiAnT3BlbiBTaGFyZWQgVmVudWUnLCBraW5kOiAnc2hhcmVkJyB9LFxuICAgICAgICAgIHsgbGFiZWw6ICdSZXNlcnZhYmxlJywga2luZDogJ2Nvc3RseScgfSxcbiAgICAgICAgXSxcbiAgICAgICAgc3VidGxlSGludDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZm91bnRhaW4nLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnT3V0ZG9vciBwYXJrIGJlbmNoZXNcdTIwMTRubyBvdXRsZXRzIG9yIHRhYmxlcyBmb3IgYSBzY2llbmNlIGRpc3BsYXkuJyxcbiAgICAgICAgdGFnczogW3sgbGFiZWw6ICdObyBUYWJsZXMnLCBraW5kOiAnY2hlYXAnIH1dLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtYXJrZXQnLFxuICAgICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgICAnTm9pc3kgb3V0ZG9vciBmb29kIG1hcmtldFx1MjAxNGhhcmQgdG8gc2V0IHVwIGEgcHJlc2VudGF0aW9uIGJvYXJkLicsXG4gICAgICAgIHRhZ3M6IFt7IGxhYmVsOiAnVG9vIE5vaXN5Jywga2luZDogJ2NoZWFwJyB9XSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZXNvbHZlUGFydG5lckNob2ljZTogKHsgbGFuZG1hcmtJZCwgdHlwZSB9KSA9PiB7XG4gICAgICBpZiAoXG4gICAgICAgIHR5cGUgPT09ICdjb3N0bHlfc2lnbmFsJyAmJlxuICAgICAgICAobGFuZG1hcmtJZCA9PT0gJ3N0YXRpb24nIHx8IGxhbmRtYXJrSWQgPT09ICdvYnNlcnZhdG9yeScpXG4gICAgICApIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBwYXJ0bmVyTGFuZG1hcms6IGxhbmRtYXJrSWQsXG4gICAgICAgICAgcGFydG5lclRob3VnaHQ6IGBTZWVpbmcgeW91ciBjb25maXJtZWQgQ29zdGx5IFJlc2VydmF0aW9uIGF0IHRoZSAke0xBTkRNQVJLX0NBVEFMT0dbbGFuZG1hcmtJZF0ubmFtZX0gcHJvdmVkIHlvdSB3ZXJlIHJlYWR5IHRvIGNvbGxhYm9yYXRlXHUyMDE0SSBicm91Z2h0IG91ciBwcm90b3R5cGUgcmlnaHQgb3ZlciFgLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgY29uc3QgZmFsbGJhY2s6IExhbmRtYXJrSWQgPSBsYW5kbWFya0lkID09PSAnc3RhdGlvbicgPyAnb2JzZXJ2YXRvcnknIDogJ3N0YXRpb24nO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgcGFydG5lckxhbmRtYXJrOiBmYWxsYmFjayxcbiAgICAgICAgcGFydG5lclRob3VnaHQ6XG4gICAgICAgICAgdHlwZSA9PT0gJ2Nvc3RseV9zaWduYWwnXG4gICAgICAgICAgICA/IGBUaGF0IHNwb3QgZGlkIG5vdCBoYXZlIHByb2plY3QgdGFibGVzLCBzbyBJIGhlYWRlZCB0byB0aGUgJHtMQU5ETUFSS19DQVRBTE9HW2ZhbGxiYWNrXS5uYW1lfSBpbnN0ZWFkLmBcbiAgICAgICAgICAgIDogYFdpdGhvdXQgYSBjb25maXJtZWQgcmVzZXJ2YXRpb24gYmVhY29uIGJldHdlZW4gdGhlIHR3byBncmVhdCBsYWJzLCBJIGd1ZXNzZWQgdGhlICR7TEFORE1BUktfQ0FUQUxPR1tmYWxsYmFja10ubmFtZX0uYCxcbiAgICAgIH07XG4gICAgfSxcbiAgICBkZWJyaWVmU3VjY2Vzczoge1xuICAgICAgaGVhZGxpbmU6ICdNYXN0ZXIgb2YgU2lsZW50IENvb3JkaW5hdGlvbiEnLFxuICAgICAgd2h5SXRXb3JrZWQ6XG4gICAgICAgICdZb3UgYXZvaWRlZCB0aGUgYm9va2VkIGhhbGwgYW5kIG5vaXN5IHNwb3RzLCB0aGVuIHVzZWQgYSBDb3N0bHkgU2lnbmFsIHJlc2VydmF0aW9uIHRvIHVuaXRlIHlvdXIgcGFydG5lciBhdCBhbiBpZGVhbCBzaGFyZWQgdmVudWUuJyxcbiAgICAgIHJlYWxXb3JsZFRha2Vhd2F5OlxuICAgICAgICAnRm9jYWwgcG9pbnRzLCBzaGFyZWQgYXdhcmVuZXNzLCBhbmQgY3JlZGlibGUgY29tbWl0bWVudHMgYXJlIHRoZSBpbnZpc2libGUgZ2x1ZSBvZiBodW1hbiBjb29wZXJhdGlvblx1MjAxNGZyb20gY2xhc3Nyb29tcyB0byB3aG9sZSBjaXRpZXMhJyxcbiAgICB9LFxuICAgIGRlYnJpZWZNaXNzOiB7XG4gICAgICBoZWFkbGluZTogJ0FsbW9zdCBhIFBhY3QhJyxcbiAgICAgIHdoeUl0TWlzc2VkOlxuICAgICAgICAnVG8gZ3VhcmFudGVlIGEgbWVldHVwIGJldHdlZW4gdHdvIGVxdWFsbHkgZ29vZCB2ZW51ZXMsIHJlc2VydmUgYW4gb3BlbiBzaGFyZWQgdmVudWUgKFN0YXRpb24gTG91bmdlIG9yIE9ic2VydmF0b3J5IExhYikgd2l0aCBhIENvc3RseSBCZWFjb24gKDIgXHUyNkExKSBiZWZvcmUgY29uZmlybWluZy4nLFxuICAgICAgdGlwOiAnU2VsZWN0IFN0YXRpb24gSW5ub3ZhdGlvbiBMb3VuZ2Ugb3IgT2JzZXJ2YXRvcnkgU2NpZW5jZSBMYWIgXHUyMTkyIExpZ2h0IENvc3RseSBCZWFjb24gKDIgXHUyNkExKSBcdTIxOTIgTWVldCBIZXJlIScsXG4gICAgfSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB0eXBlIHsgTGFuZG1hcmtJZCwgUm91bmRQaGFzZSwgU2NlbmFyaW9Db25maWcsIFNpZ25hbFR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBHYW1lRXZlbnRzIHtcbiAgJ3NjZW5lOnJlYWR5JzogKCkgPT4gdm9pZDtcbiAgJ2xhbmRtYXJrOnNlbGVjdGVkJzogKGxhbmRtYXJrSWQ6IExhbmRtYXJrSWQpID0+IHZvaWQ7XG4gICdsYW5kbWFyazpob3ZlcmVkJzogKGxhbmRtYXJrSWQ6IExhbmRtYXJrSWQgfCBudWxsKSA9PiB2b2lkO1xuICAnc2lnbmFsOnNlbnQnOiAocGF5bG9hZDogeyBsYW5kbWFya0lkOiBMYW5kbWFya0lkOyB0eXBlOiBTaWduYWxUeXBlOyBlbmVyZ3lMZWZ0OiBudW1iZXIgfSkgPT4gdm9pZDtcbiAgJ3JvdW5kOnJlc29sdmVkJzogKHBheWxvYWQ6IHtcbiAgICBtYXRjaGVkOiBib29sZWFuO1xuICAgIHBsYXllckxhbmRtYXJrOiBMYW5kbWFya0lkO1xuICAgIHBhcnRuZXJMYW5kbWFyazogTGFuZG1hcmtJZDtcbiAgICBwYXJ0bmVyVGhvdWdodDogc3RyaW5nO1xuICAgIHBvaW50c0Vhcm5lZDogbnVtYmVyO1xuICAgIHRvdGFsU2NvcmU6IG51bWJlcjtcbiAgICBzY2VuYXJpbzogU2NlbmFyaW9Db25maWc7XG4gIH0pID0+IHZvaWQ7XG4gICdwaGFzZTpjaGFuZ2VkJzogKHBoYXNlOiBSb3VuZFBoYXNlKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY29uc3QgZ2FtZUV2ZW50cyA9IG5ldyBFdmVudEVtaXR0ZXI8R2FtZUV2ZW50cz4oKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUyA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9jaXR5X2FtYmllbnQubXAzJyxcbiAgc2VsZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9zZWxlY3Qud2F2JyxcbiAgY2hlYXBfdGFsazogJ2Fzc2V0cy9hdWRpby9zZnhfY2hlYXBfdGFsay53YXYnLFxuICBjb3N0bHlfc2lnbmFsOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb3N0bHlfc2lnbmFsLndhdicsXG4gIHN5bmNfc3VjY2VzczogJ2Fzc2V0cy9hdWRpby9zZnhfc3luY19zdWNjZXNzLndhdicsXG4gIHN5bmNfbWlzczogJ2Fzc2V0cy9hdWRpby9zZnhfc3luY19taXNzLndhdicsXG4gIHBvcHVwOiAnYXNzZXRzL2F1ZGlvL3NmeF9wb3B1cC53YXYnLFxufSBhcyBjb25zdDtcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID0gRXhjbHVkZTxrZXlvZiB0eXBlb2YgVFJBQ0tTLCAnYmdtJz47XG5cbmNsYXNzIFNvdW5kQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY2xvY2t0b3dlcl9wYWN0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyB1bmxvY2tBbmRTdGFydCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoVFJBQ0tTKTtcbiAgICAgIH1cbiAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogOTAwIH0pO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1dG9wbGF5IGVycm9ycyBiZWZvcmUgZ2VzdHVyZVxuICAgIH1cbiAgfVxuXG4gIHBsYXlTZngoa2V5OiBTZnhLZXksIHJhdGUgPSAxKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7IHJhdGUsIGppdHRlcjogMC4wMyB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBpZiBjb250ZXh0IG5vdCByZWFkeVxuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IHNvdW5kID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuIiwgImltcG9ydCB0eXBlIHsgR2xvc3NhcnlFbnRyeSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0VOVFJJRVM6IEdsb3NzYXJ5RW50cnlbXSA9IFtcbiAge1xuICAgIGlkOiAnc2NoZWxsaW5nX2ZvY2FsX3BvaW50JyxcbiAgICB0ZXJtOiAnU2NoZWxsaW5nIEZvY2FsIFBvaW50JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQW4gb2J2aW91cywgc3RhbmRvdXQgY2hvaWNlIHRoYXQgcGVvcGxlIG5hdHVyYWxseSBwaWNrIHdoZW4gdGhleSBjYW5ub3QgdGFsayB0byBlYWNoIG90aGVyXHUyMDE0bGlrZSBtZWV0aW5nIGF0IHRoZSB0YWxsZXN0IGNsb2NrdG93ZXIgaW4gdGhlIG1pZGRsZSBvZiB0b3duLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdJZiB0d28gZnJpZW5kcyBnZXQgc2VwYXJhdGVkIGF0IGEgdGhlbWUgcGFyayB3aXRob3V0IGNlbGwgc2VydmljZSwgYm90aCBpbnN0aW5jdGl2ZWx5IHdhbGsgdG8gdGhlIG1haW4gZW50cmFuY2UgZ2F0ZSBvciB0aGUgZ2lhbnQgY2VudHJhbCBzdGF0dWUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaW5mb3JtYXRpb25fYXN5bW1ldHJ5JyxcbiAgICB0ZXJtOiAnSW5mb3JtYXRpb24gQXN5bW1ldHJ5JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnV2hlbiB0d28gcGVvcGxlIHNlZSBkaWZmZXJlbnQgY2x1ZXMgb3Iga25vdyBkaWZmZXJlbnQgZmFjdHMuIFRvIGNvb3JkaW5hdGUsIHlvdSBoYXZlIHRvIGZvY3VzIG9uIHdoYXQgQk9USCBvZiB5b3UgY2FuIHNlZSwgbm90IGp1c3QgeW91ciBwcml2YXRlIGNsdWVzLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdQaWNraW5nIHlvdXIgZmF2b3JpdGUgc2VjcmV0IGNvZmZlZSBzaG9wIHdpbGwgbm90IHdvcmsgaWYgeW91ciBmcmllbmQgaGFzIG5ldmVyIGhlYXJkIG9mIGl0XHUyMDE0Y2hvb3NlIHRoZSBiaWcgdHJhaW4gc3RhdGlvbiBldmVyeW9uZSBrbm93cy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjdWx0dXJhbF9jb252ZW50aW9uJyxcbiAgICB0ZXJtOiAnQ3VsdHVyYWwgQ29udmVudGlvbicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0FuIHVud3JpdHRlbiBoYWJpdCBvciBjb21tb24tc2Vuc2UgcnVsZSBzaGFyZWQgYnkgYSBjb21tdW5pdHkgdGhhdCBoZWxwcyBzdHJhbmdlcnMgYWN0IHNtb290aGx5IHRvZ2V0aGVyIHdpdGhvdXQgbmVlZGluZyBpbnN0cnVjdGlvbnMuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ1N0YW5kaW5nIG9uIHRoZSByaWdodCBzaWRlIG9mIGFuIGVzY2FsYXRvciBzbyBvdGhlcnMgY2FuIHdhbGsgb24gdGhlIGxlZnQsIG9yIHNlZWtpbmcgc2hlbHRlciBpbmRvb3JzIHdoZW4gYSBzdWRkZW4gcmFpbnN0b3JtIGhpdHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2hlYXBfdGFsaycsXG4gICAgdGVybTogJ0NoZWFwIFRhbGsnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIGZyZWUgbWVzc2FnZSBvciBwcm9taXNlIHRoYXQgY29zdHMgbm90aGluZyB0byBzZW5kLiBCZWNhdXNlIGFueW9uZSBjYW4gc2VuZCBpdFx1MjAxNGV2ZW4gYSBqb2tlciBvciBzb21lb25lIHdobyBtaWdodCBjaGFuZ2UgdGhlaXIgbWluZFx1MjAxNGl0IGlzIGhhcmQgdG8gZnVsbHkgdHJ1c3QuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ1NvbWVvbmUgY2FzdWFsbHkgdGV4dGluZyBcInllYWggbWF5YmUgSSB3aWxsIHNob3cgdXAgbGF0ZXJcIiB0YWtlcyB6ZXJvIGVmZm9ydCwgc28geW91IGNhbm5vdCBiZSBzdXJlIHRoZXkgd2lsbCBhY3R1YWxseSBiZSB0aGVyZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb3N0bHlfc2lnbmFsJyxcbiAgICB0ZXJtOiAnQ29zdGx5IFNpZ25hbCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0FuIGFjdGlvbiB0aGF0IHRha2VzIHJlYWwgdGltZSwgZWZmb3J0LCBvciBsaW1pdGVkIHJlc291cmNlcy4gQmVjYXVzZSBpdCBpcyBleHBlbnNpdmUgdG8gZmFrZSwgaXQgcHJvdmVzIHlvdSBhcmUgZ2VudWluZWx5IGNvbW1pdHRlZC4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnQnV5aW5nIGEgdHJhaW4gdGlja2V0IGFoZWFkIG9mIHRpbWUsIGJyaW5naW5nIGFsbCB0aGUgc3VwcGxpZXMgZm9yIGEgZ3JvdXAgcHJvamVjdCwgb3IgbGlnaHRpbmcgYSBjaXR5IGJlYWNvbiB0aGF0IHVzZXMgdXAgeW91ciBFbmVyZ3kgdG9rZW5zLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NyZWRpYmxlX2NvbW1pdG1lbnQnLFxuICAgIHRlcm06ICdDcmVkaWJsZSBDb21taXRtZW50JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnTWFraW5nIGEgdmlzaWJsZSwgaGFyZC10by11bmRvIGludmVzdG1lbnQgdGhhdCByZW1vdmVzIGRvdWJ0IGFuZCBtYWtlcyBpdCBzYWZlIGZvciBhIHBhcnRuZXIgdG8gdHJ1c3QgYW5kIGNvb3JkaW5hdGUgd2l0aCB5b3UuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ1Jlc2VydmluZyBhIHN0dWR5IHJvb20gYXQgdGhlIGxpYnJhcnkgYW5kIHNoYXJpbmcgdGhlIGNvbmZpcm1hdGlvbiBzaG93cyB0ZWFtbWF0ZXMgeW91IGFyZSBzZXJpb3VzIGFib3V0IHdvcmtpbmcgdG9nZXRoZXIuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgR0xPU1NBUllfRU5UUklFUyB9IGZyb20gJy4uL2RhdGEvZ2xvc3NhcnknO1xuaW1wb3J0IHsgTEFORE1BUktfQ0FUQUxPRywgU0NFTkFSSU9TIH0gZnJvbSAnLi4vZGF0YS9zY2VuYXJpb3MnO1xuaW1wb3J0IHsgZ2FtZUV2ZW50cyB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQgeyBzb3VuZCB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgQ2l0eU1hcFNjZW5lIH0gZnJvbSAnLi4vc2NlbmVzL0NpdHlNYXBTY2VuZSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTYXZlRGF0YSwgTGFuZG1hcmtJZCwgU2NlbmFyaW9Db25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBVSU1hbmFnZXIge1xuICBwcml2YXRlIHNjZW5lOiBDaXR5TWFwU2NlbmU7XG4gIHByaXZhdGUgc2F2ZURhdGE6IEdhbWVTYXZlRGF0YTtcbiAgcHJpdmF0ZSBvblNhdmVDaGFuZ2U6IChkYXRhOiBHYW1lU2F2ZURhdGEpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25TY3JlZW5DaGFuZ2U6IChzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgY3VycmVudExldmVsSWR4ID0gMDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXBJZHggPSAwO1xuICBwcml2YXRlIHNob3duUG9wdXBzID0gbmV3IFNldDxudW1iZXI+KCk7XG5cbiAgLy8gRE9NIGVsZW1lbnRzXG4gIHByaXZhdGUgdWlMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1sYXllcicpITtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db250aW51ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29udGludWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIGh1ZExldmVsUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtcGlsbCcpITtcbiAgcHJpdmF0ZSBodWRMZXZlbE51bSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtbnVtJykhO1xuICBwcml2YXRlIGh1ZExldmVsTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtbmFtZScpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaHVkRW5lcmd5UGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZW5lcmd5LXBpbGwnKSE7XG4gIHByaXZhdGUgaHVkRW5lcmd5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1lbmVyZ3knKSE7XG5cbiAgcHJpdmF0ZSBidG5IaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oaW50JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3NhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgb2JqZWN0aXZlQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29iamVjdGl2ZS1iYXInKSE7XG4gIHByaXZhdGUgb2JqZWN0aXZlQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb2JqZWN0aXZlLWJhZGdlJykhO1xuICBwcml2YXRlIG9iamVjdGl2ZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb2JqZWN0aXZlLXRleHQnKSE7XG5cbiAgcHJpdmF0ZSBsYW5kbWFya1BhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhbmRtYXJrLXBhbmVsJykhO1xuICBwcml2YXRlIHBhbmVsTGFuZG1hcmtOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhbmVsLWxhbmRtYXJrLW5hbWUnKSE7XG4gIHByaXZhdGUgcGFuZWxMYW5kbWFya1RhZ3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGFuZWwtbGFuZG1hcmstdGFncycpITtcbiAgcHJpdmF0ZSBwYW5lbExhbmRtYXJrRGVzYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYW5lbC1sYW5kbWFyay1kZXNjJykhO1xuICBwcml2YXRlIHBhbmVsQWN0aW9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYW5lbC1hY3Rpb25zJykhO1xuXG4gIHByaXZhdGUgbW9kYWxCYWNrZHJvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1iYWNrZHJvcCcpITtcbiAgcHJpdmF0ZSBtb2RhbENvbnRlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtY29udGVudCcpITtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBzY2VuZTogQ2l0eU1hcFNjZW5lLFxuICAgIHNhdmVEYXRhOiBHYW1lU2F2ZURhdGEsXG4gICAgb25TYXZlQ2hhbmdlOiAoZGF0YTogR2FtZVNhdmVEYXRhKSA9PiB2b2lkLFxuICAgIG9uU2NyZWVuQ2hhbmdlOiAoc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJykgPT4gdm9pZCxcbiAgKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuc2F2ZURhdGEgPSBzYXZlRGF0YTtcbiAgICB0aGlzLm9uU2F2ZUNoYW5nZSA9IG9uU2F2ZUNoYW5nZTtcbiAgICB0aGlzLm9uU2NyZWVuQ2hhbmdlID0gb25TY3JlZW5DaGFuZ2U7XG5cbiAgICB0aGlzLmJpbmRET00oKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICB9XG5cbiAgcHVibGljIG9uU2NlbmVSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdTdGFydCBFeHBlcmltZW50JztcbiAgICBpZiAodGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRMZXZlbHMubGVuZ3RoID4gMCAmJiB0aGlzLnNhdmVEYXRhLmhpZ2hlc3RMZXZlbCA+IDEpIHtcbiAgICAgIHRoaXMuYnRuQ29udGludWUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0bkNvbnRpbnVlLnRleHRDb250ZW50ID0gYENvbnRpbnVlIChMZXZlbCAke01hdGgubWluKHRoaXMuc2F2ZURhdGEuaGlnaGVzdExldmVsLCBTQ0VOQVJJT1MubGVuZ3RoKX0pYDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RhcnRMZXZlbChsZXZlbElkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihTQ0VOQVJJT1MubGVuZ3RoIC0gMSwgbGV2ZWxJZCAtIDEpKTtcbiAgICB0aGlzLmN1cnJlbnRMZXZlbElkeCA9IGlkeDtcbiAgICBjb25zdCBzY2VuYXJpbyA9IFNDRU5BUklPU1tpZHhdO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy51aUxheWVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMub2JqZWN0aXZlQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMubGFuZG1hcmtQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNsb3NlTW9kYWwoKTtcblxuICAgIHRoaXMub25TY3JlZW5DaGFuZ2UoJ3BsYXlpbmcnKTtcblxuICAgIHRoaXMudHV0b3JpYWxTdGVwSWR4ID0gc2NlbmFyaW8uaWQgPT09IDEgPyAxIDogMDtcbiAgICB0aGlzLnNjZW5lLmxvYWRTY2VuYXJpbyhzY2VuYXJpbywgZmFsc2UpO1xuXG4gICAgLy8gVW5sb2NrIGNvbmNlcHQgaW4gZ2xvc3NhcnlcbiAgICBpZiAoIXRoaXMuc2F2ZURhdGEudW5sb2NrZWRDb25jZXB0cy5pbmNsdWRlcyhzY2VuYXJpby5jb25jZXB0UG9wdXAuY29uY2VwdElkKSkge1xuICAgICAgdGhpcy5zYXZlRGF0YS51bmxvY2tlZENvbmNlcHRzLnB1c2goc2NlbmFyaW8uY29uY2VwdFBvcHVwLmNvbmNlcHRJZCk7XG4gICAgICB0aGlzLm9uU2F2ZUNoYW5nZSh0aGlzLnNhdmVEYXRhKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlZnJlc2hIVUQoKTtcbiAgICB0aGlzLnJlZnJlc2hPYmplY3RpdmVCYXIoKTtcbiAgICB0aGlzLnJlbmRlckVtcHR5TGFuZG1hcmtQYW5lbCgpO1xuXG4gICAgLy8gQXV0by1zaG93IGNvbmNlcHQgZXhwbGFuYXRpb24gZGlhbG9ndWUgd2hlbiBlbnRlcmluZyBMZXZlbHMgMisgKG5ldyBjb25jZXB0cylcbiAgICAvLyBMZXZlbCAxIHN0YXJ0cyBkaXJlY3RseSBvbiB0aGUgbGl2ZSBndWlkZWQgY2l0eSBtYXAgYW5kIG9wZW5zIGl0cyBGb2NhbCBQb2ludCBwb3B1cCBvbiBmaXJzdCBsYW5kbWFyayBpbnNwZWN0XG4gICAgaWYgKHNjZW5hcmlvLmlkID4gMSAmJiAhdGhpcy5zaG93blBvcHVwcy5oYXMoc2NlbmFyaW8uaWQpKSB7XG4gICAgICB0aGlzLnNob3duUG9wdXBzLmFkZChzY2VuYXJpby5pZCk7XG4gICAgICB0aGlzLnNob3dDb25jZXB0UG9wdXAoc2NlbmFyaW8pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZERPTSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCBzb3VuZC51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgc291bmQucGxheVNmeCgnc2VsZWN0Jyk7XG4gICAgICB0aGlzLnN0YXJ0TGV2ZWwoMSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNvbnRpbnVlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCBzb3VuZC51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgc291bmQucGxheVNmeCgnc2VsZWN0Jyk7XG4gICAgICB0aGlzLnN0YXJ0TGV2ZWwoTWF0aC5taW4odGhpcy5zYXZlRGF0YS5oaWdoZXN0TGV2ZWwsIFNDRU5BUklPUy5sZW5ndGgpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaHVkTGV2ZWxQaWxsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheVNmeCgncG9wdXAnKTtcbiAgICAgIHRoaXMuc2hvd0xldmVsU2VsZWN0TW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuSGludC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUucmV2ZWFsSGludCgpO1xuICAgICAgY29uc3Qgc2NlbmFyaW8gPSBTQ0VOQVJJT1NbdGhpcy5jdXJyZW50TGV2ZWxJZHhdO1xuICAgICAgdGhpcy5zaG93SGludE1vZGFsKHNjZW5hcmlvKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5U2Z4KCdwb3B1cCcpO1xuICAgICAgdGhpcy5zaG93R2xvc3NhcnlNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCBzb3VuZC51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMubW9kYWxCYWNrZHJvcCkge1xuICAgICAgICAvLyBBbGxvdyBjbG9zaW5nIG5vbi1ibG9ja2luZyBtb2RhbHMgb24gYmFja2Ryb3AgY2xpY2tcbiAgICAgICAgY29uc3QgZGlzbWlzc2libGUgPSB0aGlzLm1vZGFsQmFja2Ryb3AuZGF0YXNldC5kaXNtaXNzaWJsZSA9PT0gJ3RydWUnO1xuICAgICAgICBpZiAoZGlzbWlzc2libGUpIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgbmF2aWdhdGlvbiBmb3IgYWNjZXNzaWJpbGl0eSAmIGRlc2t0b3AgcGxheVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGlmICghdGhpcy5idG5TdGFydC5kaXNhYmxlZCkge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy5idG5TdGFydC5jbGljaygpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyAmJiB0aGlzLm1vZGFsQmFja2Ryb3AuZGF0YXNldC5kaXNtaXNzaWJsZSA9PT0gJ3RydWUnKSB7XG4gICAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzY2VuYXJpbyA9IFNDRU5BUklPU1t0aGlzLmN1cnJlbnRMZXZlbElkeF07XG4gICAgICBjb25zdCBvcGVuTGFuZG1hcmtzID0gc2NlbmFyaW8ubGFuZG1hcmtzLmZpbHRlcigobCkgPT4gIWwuY2xvc2VkKTtcbiAgICAgIGlmIChvcGVuTGFuZG1hcmtzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgY29uc3QgY3VyID0gdGhpcy5zY2VuZS5nZXRTZWxlY3RlZExhbmRtYXJrKCk7XG4gICAgICAgIGNvbnN0IGN1cklkeCA9IG9wZW5MYW5kbWFya3MuZmluZEluZGV4KChsKSA9PiBsLmlkID09PSBjdXIpO1xuICAgICAgICBjb25zdCBuZXh0ID0gb3BlbkxhbmRtYXJrc1soY3VySWR4ICsgMSkgJSBvcGVuTGFuZG1hcmtzLmxlbmd0aF07XG4gICAgICAgIHRoaXMuc2NlbmUuc2VsZWN0TGFuZG1hcmtCeUlkKG5leHQuaWQpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5rZXkgPT09ICdBcnJvd1VwJyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjb25zdCBjdXIgPSB0aGlzLnNjZW5lLmdldFNlbGVjdGVkTGFuZG1hcmsoKTtcbiAgICAgICAgY29uc3QgY3VySWR4ID0gb3BlbkxhbmRtYXJrcy5maW5kSW5kZXgoKGwpID0+IGwuaWQgPT09IGN1cik7XG4gICAgICAgIGNvbnN0IHByZXYgPSBvcGVuTGFuZG1hcmtzWyhjdXJJZHggLSAxICsgb3BlbkxhbmRtYXJrcy5sZW5ndGgpICUgb3BlbkxhbmRtYXJrcy5sZW5ndGhdO1xuICAgICAgICB0aGlzLnNjZW5lLnNlbGVjdExhbmRtYXJrQnlJZChwcmV2LmlkKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBjb25zdCBjdXIgPSB0aGlzLnNjZW5lLmdldFNlbGVjdGVkTGFuZG1hcmsoKTtcbiAgICAgICAgaWYgKGN1cikge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNjZW5lLmNvbmZpcm1NZWV0aW5nQ2hvaWNlKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2NlbmUuc2VsZWN0TGFuZG1hcmtCeUlkKG9wZW5MYW5kbWFya3NbMF0uaWQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgZ2FtZUV2ZW50cy5vbignbGFuZG1hcms6c2VsZWN0ZWQnLCAobGFuZG1hcmtJZCkgPT4ge1xuICAgICAgY29uc3Qgc2NlbmFyaW8gPSBTQ0VOQVJJT1NbdGhpcy5jdXJyZW50TGV2ZWxJZHhdO1xuICAgICAgLy8gQWR2YW5jZSBMZXZlbCAxIHR1dG9yaWFsIGZyb20gU3RlcCAyIC0+IFN0ZXAgMyB1cG9uIHNlbGVjdGluZyBhIGxhbmRtYXJrXG4gICAgICBpZiAoc2NlbmFyaW8udHV0b3JpYWxTdGVwcyAmJiB0aGlzLnR1dG9yaWFsU3RlcElkeCA8IDIpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJZHggPSAyO1xuICAgICAgICB0aGlzLnJlZnJlc2hPYmplY3RpdmVCYXIoKTtcbiAgICAgICAgaWYgKHNjZW5hcmlvLmlkID09PSAxICYmICF0aGlzLnNob3duUG9wdXBzLmhhcygxKSkge1xuICAgICAgICAgIHRoaXMuc2hvd25Qb3B1cHMuYWRkKDEpO1xuICAgICAgICAgIHRoaXMuc2hvd0NvbmNlcHRQb3B1cChzY2VuYXJpbyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyU2VsZWN0ZWRMYW5kbWFya1BhbmVsKGxhbmRtYXJrSWQpO1xuICAgIH0pO1xuXG4gICAgZ2FtZUV2ZW50cy5vbignc2lnbmFsOnNlbnQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnJlZnJlc2hIVUQoKTtcbiAgICAgIGNvbnN0IHNlbCA9IHRoaXMuc2NlbmUuZ2V0U2VsZWN0ZWRMYW5kbWFyaygpO1xuICAgICAgaWYgKHNlbCkge1xuICAgICAgICB0aGlzLnJlbmRlclNlbGVjdGVkTGFuZG1hcmtQYW5lbChzZWwpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgZ2FtZUV2ZW50cy5vbigncm91bmQ6cmVzb2x2ZWQnLCAocGF5bG9hZCkgPT4ge1xuICAgICAgdGhpcy5yZWZyZXNoSFVEKCk7XG4gICAgICBpZiAocGF5bG9hZC5tYXRjaGVkKSB7XG4gICAgICAgIGlmICghdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRMZXZlbHMuaW5jbHVkZXMocGF5bG9hZC5zY2VuYXJpby5pZCkpIHtcbiAgICAgICAgICB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZExldmVscy5wdXNoKHBheWxvYWQuc2NlbmFyaW8uaWQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc2F2ZURhdGEuaGlnaGVzdExldmVsID0gTWF0aC5tYXgoXG4gICAgICAgICAgdGhpcy5zYXZlRGF0YS5oaWdoZXN0TGV2ZWwsXG4gICAgICAgICAgTWF0aC5taW4oU0NFTkFSSU9TLmxlbmd0aCwgcGF5bG9hZC5zY2VuYXJpby5pZCArIDEpLFxuICAgICAgICApO1xuICAgICAgICB0aGlzLnNhdmVEYXRhLmJlc3RTY29yZSA9IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlLCBwYXlsb2FkLnRvdGFsU2NvcmUpO1xuICAgICAgICB0aGlzLm9uU2F2ZUNoYW5nZSh0aGlzLnNhdmVEYXRhKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc2hvd0RlYnJpZWZNb2RhbChwYXlsb2FkKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUxhYmVsKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gc291bmQuaXNNdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNyBNdXRlZCcgOiAnXHVEODNEXHVERDBBIFNvdW5kJztcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaEhVRCgpOiB2b2lkIHtcbiAgICBjb25zdCBzY2VuYXJpbyA9IFNDRU5BUklPU1t0aGlzLmN1cnJlbnRMZXZlbElkeF07XG4gICAgdGhpcy5odWRMZXZlbE51bS50ZXh0Q29udGVudCA9IGBMVkwgJHtzY2VuYXJpby5pZH0vJHtTQ0VOQVJJT1MubGVuZ3RofWA7XG4gICAgdGhpcy5odWRMZXZlbE5hbWUudGV4dENvbnRlbnQgPSBzY2VuYXJpby50aXRsZTtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NlbmUuZ2V0VG90YWxTY29yZSgpKTtcblxuICAgIGlmIChzY2VuYXJpby5wbGF5ZXJDYW5TaWduYWwpIHtcbiAgICAgIHRoaXMuaHVkRW5lcmd5UGlsbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaHVkRW5lcmd5LnRleHRDb250ZW50ID0gYFx1MjZBMSAke3RoaXMuc2NlbmUuZ2V0RW5lcmd5KCl9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5odWRFbmVyZ3lQaWxsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaE9iamVjdGl2ZUJhcigpOiB2b2lkIHtcbiAgICBjb25zdCBzY2VuYXJpbyA9IFNDRU5BUklPU1t0aGlzLmN1cnJlbnRMZXZlbElkeF07XG4gICAgaWYgKHNjZW5hcmlvLnR1dG9yaWFsU3RlcHMgJiYgc2NlbmFyaW8udHV0b3JpYWxTdGVwc1t0aGlzLnR1dG9yaWFsU3RlcElkeF0pIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSBzY2VuYXJpby50dXRvcmlhbFN0ZXBzW3RoaXMudHV0b3JpYWxTdGVwSWR4XTtcbiAgICAgIHRoaXMub2JqZWN0aXZlQmFkZ2UudGV4dENvbnRlbnQgPSBzdGVwLmJhZGdlO1xuICAgICAgdGhpcy5vYmplY3RpdmVCYWRnZS5jbGFzc05hbWUgPSAnb2JqZWN0aXZlLWJhZGdlIHR1dG9yaWFsJztcbiAgICAgIHRoaXMub2JqZWN0aXZlVGV4dC50ZXh0Q29udGVudCA9IHN0ZXAudGV4dDtcbiAgICAgIHRoaXMuc2NlbmUuc2V0VHV0b3JpYWxIaWdobGlnaHQoc3RlcC5oaWdobGlnaHRMYW5kbWFyayA/PyBudWxsKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5vYmplY3RpdmVCYWRnZS50ZXh0Q29udGVudCA9IHNjZW5hcmlvLnBsYXllckNhblNpZ25hbCA/ICdTaWduYWwgJiBNZWV0JyA6ICdTaWxlbnQgTWVldCc7XG4gICAgICB0aGlzLm9iamVjdGl2ZUJhZGdlLmNsYXNzTmFtZSA9ICdvYmplY3RpdmUtYmFkZ2UnO1xuICAgICAgdGhpcy5vYmplY3RpdmVUZXh0LnRleHRDb250ZW50ID0gc2NlbmFyaW8ub2JqZWN0aXZlVGV4dDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckVtcHR5TGFuZG1hcmtQYW5lbCgpOiB2b2lkIHtcbiAgICBjb25zdCBzY2VuYXJpbyA9IFNDRU5BUklPU1t0aGlzLmN1cnJlbnRMZXZlbElkeF07XG4gICAgY29uc3QgaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy5wYW5lbExhbmRtYXJrTmFtZS50ZXh0Q29udGVudCA9IGlzVG91Y2ggPyAnVGFwIGEgTGFuZG1hcmsgb24gdGhlIE1hcCcgOiAnQ2xpY2sgYSBMYW5kbWFyayBvbiB0aGUgTWFwJztcbiAgICB0aGlzLnBhbmVsTGFuZG1hcmtUYWdzLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMucGFuZWxMYW5kbWFya0Rlc2MudGV4dENvbnRlbnQgPSBzY2VuYXJpby5wbGF5ZXJDYW5TaWduYWxcbiAgICAgID8gJ0luc3BlY3QgbGFuZG1hcmtzLCBvcHRpb25hbGx5IHNlbmQgYSBDb3N0bHkgQmVhY29uICgyIFx1MjZBMSksIHRoZW4gY29uZmlybSB3aGVyZSB0byBtZWV0LidcbiAgICAgIDogJ0luc3BlY3QgZWFjaCBsYW5kbWFya1x1MjAxOXMgY2x1ZXMgYW5kIGRlY2lkZSB3aGVyZSBhIHN0cmFuZ2VyIHdvdWxkIG5hdHVyYWxseSBtZWV0IHlvdS4nO1xuICAgIHRoaXMucGFuZWxBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTZWxlY3RlZExhbmRtYXJrUGFuZWwobGFuZG1hcmtJZDogTGFuZG1hcmtJZCk6IHZvaWQge1xuICAgIGNvbnN0IHNjZW5hcmlvID0gU0NFTkFSSU9TW3RoaXMuY3VycmVudExldmVsSWR4XTtcbiAgICBjb25zdCBsbVN0YXRlID0gc2NlbmFyaW8ubGFuZG1hcmtzLmZpbmQoKGwpID0+IGwuaWQgPT09IGxhbmRtYXJrSWQpO1xuICAgIGlmICghbG1TdGF0ZSkgcmV0dXJuO1xuXG4gICAgY29uc3QgbWV0YSA9IExBTkRNQVJLX0NBVEFMT0dbbGFuZG1hcmtJZF07XG4gICAgdGhpcy5wYW5lbExhbmRtYXJrTmFtZS50ZXh0Q29udGVudCA9IGxtU3RhdGUuZGlzcGxheU5hbWUgPz8gbWV0YS5uYW1lO1xuXG4gICAgdGhpcy5wYW5lbExhbmRtYXJrVGFncy5pbm5lckhUTUwgPSBsbVN0YXRlLnRhZ3NcbiAgICAgIC5tYXAoKHQpID0+IGA8c3BhbiBjbGFzcz1cInRhZyB0YWctJHt0LmtpbmR9XCI+JHt0LmxhYmVsfTwvc3Bhbj5gKVxuICAgICAgLmpvaW4oJyAnKTtcblxuICAgIHRoaXMucGFuZWxMYW5kbWFya0Rlc2MudGV4dENvbnRlbnQgPSBsbVN0YXRlLmRlc2NyaXB0aW9uO1xuICAgIHRoaXMucGFuZWxBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuXG4gICAgaWYgKGxtU3RhdGUuY2xvc2VkKSB7XG4gICAgICBjb25zdCBjbG9zZWRCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNsb3NlZEJ0bi5jbGFzc05hbWUgPSAnYnRuIGJ0bi1zZWNvbmRhcnknO1xuICAgICAgY2xvc2VkQnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIGNsb3NlZEJ0bi50ZXh0Q29udGVudCA9IGBcdUQ4M0RcdURFQTcgJHtsbVN0YXRlLmNsb3NlZFJlYXNvbiA/PyAnQ2xvc2VkJ31gO1xuICAgICAgdGhpcy5wYW5lbEFjdGlvbnMuYXBwZW5kQ2hpbGQoY2xvc2VkQnRuKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBhY3RpdmVTaWduYWwgPSB0aGlzLnNjZW5lLmdldFBsYXllclNpZ25hbCgpO1xuICAgIGNvbnN0IGNhblNpZ25hbE5vdyA9IHNjZW5hcmlvLnBsYXllckNhblNpZ25hbCAmJiBhY3RpdmVTaWduYWwudHlwZSA9PT0gJ25vbmUnO1xuXG4gICAgaWYgKGNhblNpZ25hbE5vdykge1xuICAgICAgLy8gQ2hlYXAgVGFsayBidXR0b24gKDAgRW5lcmd5KVxuICAgICAgY29uc3QgY2hlYXBCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNoZWFwQnRuLmNsYXNzTmFtZSA9ICdidG4gYnRuLXNlY29uZGFyeSc7XG4gICAgICBjaGVhcEJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBjaGVhcEJ0bi50ZXh0Q29udGVudCA9ICdcdUQ4M0RcdURDQUMgQ2hlYXAgVGFsayAoMCBcdTI2QTEpJztcbiAgICAgIGNoZWFwQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNjZW5lLnNlbmRQbGF5ZXJTaWduYWwoJ2NoZWFwX3RhbGsnKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5wYW5lbEFjdGlvbnMuYXBwZW5kQ2hpbGQoY2hlYXBCdG4pO1xuXG4gICAgICAvLyBDb3N0bHkgU2lnbmFsIGJ1dHRvbiAoMiBFbmVyZ3kpXG4gICAgICBjb25zdCBjb3N0bHlCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNvc3RseUJ0bi5jbGFzc05hbWUgPSAnYnRuIGJ0bi10ZWFsJztcbiAgICAgIGNvc3RseUJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBjb25zdCBjb3N0ID0gc2NlbmFyaW8uY29zdGx5U2lnbmFsQ29zdDtcbiAgICAgIGNvc3RseUJ0bi5kaXNhYmxlZCA9IHRoaXMuc2NlbmUuZ2V0RW5lcmd5KCkgPCBjb3N0O1xuICAgICAgY29zdGx5QnRuLnRleHRDb250ZW50ID0gYFx1RDgzRFx1REQyNSBMaWdodCBDb3N0bHkgQmVhY29uICgke2Nvc3R9IFx1MjZBMSlgO1xuICAgICAgY29zdGx5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNjZW5lLnNlbmRQbGF5ZXJTaWduYWwoJ2Nvc3RseV9zaWduYWwnKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5wYW5lbEFjdGlvbnMuYXBwZW5kQ2hpbGQoY29zdGx5QnRuKTtcbiAgICB9XG5cbiAgICAvLyBQcmltYXJ5IENvbmZpcm0gTWVldGluZyBDVEFcbiAgICBjb25zdCBtZWV0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgbWVldEJ0bi5jbGFzc05hbWUgPSAnYnRuIGJ0bi1wcmltYXJ5JztcbiAgICBtZWV0QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICBtZWV0QnRuLnRleHRDb250ZW50ID0gJ01lZXQgSGVyZSEnO1xuICAgIG1lZXRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLmNvbmZpcm1NZWV0aW5nQ2hvaWNlKCk7XG4gICAgfSk7XG4gICAgdGhpcy5wYW5lbEFjdGlvbnMuYXBwZW5kQ2hpbGQobWVldEJ0bik7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Nb2RhbChodG1sOiBzdHJpbmcsIGRpc21pc3NpYmxlID0gdHJ1ZSk6IHZvaWQge1xuICAgIHRoaXMudWlMYXllci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBodG1sO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5kYXRhc2V0LmRpc21pc3NpYmxlID0gZGlzbWlzc2libGUgPyAndHJ1ZScgOiAnZmFsc2UnO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSAnJztcbiAgICBpZiAodGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgdGhpcy51aUxheWVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0NvbmNlcHRQb3B1cChzY2VuYXJpbzogU2NlbmFyaW9Db25maWcpOiB2b2lkIHtcbiAgICBzb3VuZC5wbGF5U2Z4KCdwb3B1cCcpO1xuICAgIGNvbnN0IHBvcCA9IHNjZW5hcmlvLmNvbmNlcHRQb3B1cDtcbiAgICBjb25zdCBpc1R1dG9yaWFsID0gc2NlbmFyaW8uaWQgPT09IDE7XG5cbiAgICB0aGlzLm9wZW5Nb2RhbChcbiAgICAgIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPiR7cG9wLmV5ZWJyb3d9IFx1MjAyMiBMZXZlbCAke3NjZW5hcmlvLmlkfTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtwb3AudGl0bGV9PC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPiR7cG9wLnBsYWluRXhwbGFuYXRpb259PC9wPlxuICAgICAgPGRpdiBjbGFzcz1cImNhbGxvdXQtYm94XCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiY2FsbG91dC1sYWJlbFwiPlJlYWwtV29ybGQgQ29ubmVjdGlvbjwvc3Bhbj5cbiAgICAgICAgJHtwb3AucmVhbFdvcmxkRXhhbXBsZX1cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgaWQ9XCJtb2RhbC1nb3QtaXRcIiB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgJHtpc1R1dG9yaWFsID8gJ1N0YXJ0IEd1aWRlZCBXYWxrdGhyb3VnaCBcdTIxOTInIDogJ0dvdCBJdCBcdTIwMTQgTGV0XHUyMDE5cyBDb29yZGluYXRlISd9XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYCxcbiAgICAgIHRydWUsXG4gICAgKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1nb3QtaXQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5U2Z4KCdzZWxlY3QnKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgaWYgKGlzVHV0b3JpYWwgJiYgdGhpcy50dXRvcmlhbFN0ZXBJZHggPT09IDApIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJZHggPSAxO1xuICAgICAgICB0aGlzLnJlZnJlc2hPYmplY3RpdmVCYXIoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0hpbnRNb2RhbChzY2VuYXJpbzogU2NlbmFyaW9Db25maWcpOiB2b2lkIHtcbiAgICB0aGlzLm9wZW5Nb2RhbChcbiAgICAgIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPlN0cmF0ZWdpc3QgSGludDwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtzY2VuYXJpby50aXRsZX08L2gyPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtzY2VuYXJpby5oaW50VGV4dH08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2FsbG91dC1ib3ggZ29sZFwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImNhbGxvdXQtbGFiZWxcIj5NYXAgQ2x1ZSBBY3RpdmU8L3NwYW4+XG4gICAgICAgIFN1YnRsZSBnb2xkZW4gcmluZ3MgYXJlIG5vdyBwdWxzaW5nIHNvZnRseSBhcm91bmQga2V5IGZvY2FsIGxhbmRtYXJrcyBvbiB0aGUgY2l0eSBtYXAuXG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwibW9kYWwtY2xvc2UtaGludFwiIHR5cGU9XCJidXR0b25cIj5CYWNrIHRvIE1hcDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYCxcbiAgICAgIHRydWUsXG4gICAgKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1jbG9zZS1oaW50Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheVNmeCgnc2VsZWN0Jyk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0RlYnJpZWZNb2RhbChwYXlsb2FkOiB7XG4gICAgbWF0Y2hlZDogYm9vbGVhbjtcbiAgICBwbGF5ZXJMYW5kbWFyazogTGFuZG1hcmtJZDtcbiAgICBwYXJ0bmVyTGFuZG1hcms6IExhbmRtYXJrSWQ7XG4gICAgcGFydG5lclRob3VnaHQ6IHN0cmluZztcbiAgICBwb2ludHNFYXJuZWQ6IG51bWJlcjtcbiAgICB0b3RhbFNjb3JlOiBudW1iZXI7XG4gICAgc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnO1xuICB9KTogdm9pZCB7XG4gICAgY29uc3QgeyBtYXRjaGVkLCBwbGF5ZXJMYW5kbWFyaywgcGFydG5lckxhbmRtYXJrLCBwYXJ0bmVyVGhvdWdodCwgcG9pbnRzRWFybmVkLCBzY2VuYXJpbyB9ID0gcGF5bG9hZDtcbiAgICBjb25zdCBwbGF5ZXJOYW1lID1cbiAgICAgIHNjZW5hcmlvLmxhbmRtYXJrcy5maW5kKChsKSA9PiBsLmlkID09PSBwbGF5ZXJMYW5kbWFyayk/LmRpc3BsYXlOYW1lID8/XG4gICAgICBMQU5ETUFSS19DQVRBTE9HW3BsYXllckxhbmRtYXJrXS5uYW1lO1xuICAgIGNvbnN0IHBhcnRuZXJOYW1lID1cbiAgICAgIHNjZW5hcmlvLmxhbmRtYXJrcy5maW5kKChsKSA9PiBsLmlkID09PSBwYXJ0bmVyTGFuZG1hcmspPy5kaXNwbGF5TmFtZSA/P1xuICAgICAgTEFORE1BUktfQ0FUQUxPR1twYXJ0bmVyTGFuZG1hcmtdLm5hbWU7XG5cbiAgICBjb25zdCBpc0xhc3RMZXZlbCA9IHNjZW5hcmlvLmlkID09PSBTQ0VOQVJJT1MubGVuZ3RoO1xuXG4gICAgaWYgKG1hdGNoZWQpIHtcbiAgICAgIHRoaXMub3Blbk1vZGFsKFxuICAgICAgICBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZXN1bHQtYmFubmVyIHN1Y2Nlc3NcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInJlc3VsdC1pY29uXCI+XHUyNzI4PC9zcGFuPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiIHN0eWxlPVwibWFyZ2luLWJvdHRvbToycHg7XCI+U3luY2hyb25pemVkIFx1MjAyMiArJHtwb2ludHNFYXJuZWR9IFN5bmM8L2Rpdj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCIgc3R5bGU9XCJmb250LXNpemU6MjJweDtcIj4ke3NjZW5hcmlvLmRlYnJpZWZTdWNjZXNzLmhlYWRsaW5lfTwvaDI+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgICA8c3Ryb25nPllvdSAmYW1wOyBTdHJhbmdlciBib3RoIGNob3NlOjwvc3Ryb25nPiAke3BsYXllck5hbWV9Ljxici8+XG4gICAgICAgICAgPGVtPlx1MjAxQyR7cGFydG5lclRob3VnaHR9XHUyMDFEPC9lbT5cbiAgICAgICAgPC9wPlxuICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke3NjZW5hcmlvLmRlYnJpZWZTdWNjZXNzLndoeUl0V29ya2VkfTwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhbGxvdXQtYm94XCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYWxsb3V0LWxhYmVsXCI+UmVhbC1Xb3JsZCBQcmluY2lwbGU8L3NwYW4+XG4gICAgICAgICAgJHtzY2VuYXJpby5kZWJyaWVmU3VjY2Vzcy5yZWFsV29ybGRUYWtlYXdheX1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnlcIiBpZD1cImJ0bi1yZXBsYXktbGV2ZWxcIiB0eXBlPVwiYnV0dG9uXCI+UmVwbGF5PC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwiYnRuLW5leHQtbGV2ZWxcIiB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgICAke2lzTGFzdExldmVsID8gJ1ZpZXcgRmluYWwgU3VtbWFyeSBcdUQ4M0NcdURGQzYnIDogYE5leHQ6IExldmVsICR7c2NlbmFyaW8uaWQgKyAxfSBcdTIxOTJgfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGAsXG4gICAgICAgIGZhbHNlLFxuICAgICAgKTtcblxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXBsYXktbGV2ZWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHNvdW5kLnBsYXlTZngoJ3NlbGVjdCcpO1xuICAgICAgICB0aGlzLnN0YXJ0TGV2ZWwoc2NlbmFyaW8uaWQpO1xuICAgICAgfSk7XG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtbGV2ZWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHNvdW5kLnBsYXlTZngoJ3NlbGVjdCcpO1xuICAgICAgICBpZiAoaXNMYXN0TGV2ZWwpIHtcbiAgICAgICAgICB0aGlzLnNob3dDYW1wYWlnbkNvbXBsZXRlTW9kYWwoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0TGV2ZWwoc2NlbmFyaW8uaWQgKyAxKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMub3Blbk1vZGFsKFxuICAgICAgICBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZXN1bHQtYmFubmVyIG1pc3NcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInJlc3VsdC1pY29uXCI+XHVEODNFXHVEREVEPC9zcGFuPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiIHN0eWxlPVwiY29sb3I6Izk2MmYyNjttYXJnaW4tYm90dG9tOjJweDtcIj5NaXNzZWQgQ29ubmVjdGlvbjwvZGl2PlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIiBzdHlsZT1cImZvbnQtc2l6ZToyMnB4O1wiPiR7c2NlbmFyaW8uZGVicmllZk1pc3MuaGVhZGxpbmV9PC9oMj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgIDxzdHJvbmc+WW91IHdlbnQgdG86PC9zdHJvbmc+ICR7cGxheWVyTmFtZX08YnIvPlxuICAgICAgICAgIDxzdHJvbmc+U3RyYW5nZXIgd2VudCB0bzo8L3N0cm9uZz4gJHtwYXJ0bmVyTmFtZX08YnIvPlxuICAgICAgICAgIDxlbT5cdTIwMUMke3BhcnRuZXJUaG91Z2h0fVx1MjAxRDwvZW0+XG4gICAgICAgIDwvcD5cbiAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtzY2VuYXJpby5kZWJyaWVmTWlzcy53aHlJdE1pc3NlZH08L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYWxsb3V0LWJveCBnb2xkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYWxsb3V0LWxhYmVsXCI+U3RyYXRlZ2lzdCBUaXA8L3NwYW4+XG4gICAgICAgICAgJHtzY2VuYXJpby5kZWJyaWVmTWlzcy50aXB9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwiYnRuLXRyeS1hZ2FpblwiIHR5cGU9XCJidXR0b25cIj5UcnkgQWdhaW4gXHUyMUJCPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYCxcbiAgICAgICAgZmFsc2UsXG4gICAgICApO1xuXG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRyeS1hZ2FpbicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgc291bmQucGxheVNmeCgnc2VsZWN0Jyk7XG4gICAgICAgIHRoaXMuc3RhcnRMZXZlbChzY2VuYXJpby5pZCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dHbG9zc2FyeU1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGl0ZW1zSHRtbCA9IEdMT1NTQVJZX0VOVFJJRVMubWFwKChlbnRyeSkgPT4ge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnNhdmVEYXRhLnVubG9ja2VkQ29uY2VwdHMuaW5jbHVkZXMoZW50cnkuaWQpO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0gJHt1bmxvY2tlZCA/ICd1bmxvY2tlZCcgOiAnJ31cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPlxuICAgICAgICAgICAgPHNwYW4+JHtlbnRyeS50ZXJtfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGFnICR7dW5sb2NrZWQgPyAndGFnLXNoYXJlZCcgOiAndGFnLWNoZWFwJ31cIj4ke3VubG9ja2VkID8gJ1x1MjcxMyBEaXNjb3ZlcmVkJyA6ICdQcmV2aWV3J308L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCIgc3R5bGU9XCJtYXJnaW46MCAwIDZweDtmb250LXNpemU6MTRweDtcIj4ke2VudHJ5LnBsYWluRGVmaW5pdGlvbn08L3A+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2NvbG9yOiMxNDVlNjE7XCI+PHN0cm9uZz5FeGFtcGxlOjwvc3Ryb25nPiAke2VudHJ5LnJlYWxXb3JsZEV4YW1wbGV9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIHRoaXMub3Blbk1vZGFsKFxuICAgICAgYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1leWVicm93XCI+S1x1MjAxMzEyICZhbXA7IEZhbWlseSBGaWVsZCBHdWlkZTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+Q29uY2VwdCBHbG9zc2FyeTwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnlcIiBpZD1cIm1vZGFsLWNsb3NlLWdsb3NzYXJ5XCIgdHlwZT1cImJ1dHRvblwiIHN0eWxlPVwicGFkZGluZzo2cHggMTJweDttaW4taGVpZ2h0OjM4cHg7XCI+XHUyNzE1PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1saXN0XCI+JHtpdGVtc0h0bWx9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBpZD1cIm1vZGFsLWRvbmUtZ2xvc3NhcnlcIiB0eXBlPVwiYnV0dG9uXCI+QmFjayB0byBDaXR5IE1hcDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYCxcbiAgICAgIHRydWUsXG4gICAgKTtcblxuICAgIGNvbnN0IGNsb3NlID0gKCkgPT4ge1xuICAgICAgc291bmQucGxheVNmeCgnc2VsZWN0Jyk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9O1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1jbG9zZS1nbG9zc2FyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGNsb3NlKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtZG9uZS1nbG9zc2FyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGNsb3NlKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0xldmVsU2VsZWN0TW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3QgbGlzdEh0bWwgPSBTQ0VOQVJJT1MubWFwKChzYykgPT4ge1xuICAgICAgY29uc3QgZG9uZSA9IHRoaXMuc2F2ZURhdGEuY29tcGxldGVkTGV2ZWxzLmluY2x1ZGVzKHNjLmlkKTtcbiAgICAgIGNvbnN0IGlzQ3VycmVudCA9IHNjLmlkID09PSBTQ0VOQVJJT1NbdGhpcy5jdXJyZW50TGV2ZWxJZHhdLmlkO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBsZXZlbC1idG4gJHtpc0N1cnJlbnQgPyAnY3VycmVudCcgOiAnJ31cIiBkYXRhLWxldmVsPVwiJHtzYy5pZH1cIiB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxzdHJvbmc+TGV2ZWwgJHtzYy5pZH06ICR7c2MudGl0bGV9PC9zdHJvbmc+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7Y29sb3I6IzUyNWQ3MzttYXJnaW4tdG9wOjJweDtcIj4ke3NjLnN1YnRpdGxlfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGFnICR7ZG9uZSA/ICd0YWctc2hhcmVkJyA6ICd0YWctY2hlYXAnfVwiPiR7ZG9uZSA/ICdcdTI3MTMgU3luY2VkJyA6ICdQbGF5J308L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIHRoaXMub3Blbk1vZGFsKFxuICAgICAgYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1leWVicm93XCI+U2NlbmFyaW8gTGFiPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5DaG9vc2UgYSBTY2VuYXJpbzwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnlcIiBpZD1cIm1vZGFsLWNsb3NlLWxldmVsc1wiIHR5cGU9XCJidXR0b25cIiBzdHlsZT1cInBhZGRpbmc6NnB4IDEycHg7bWluLWhlaWdodDozOHB4O1wiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibGV2ZWwtbGlzdFwiPiR7bGlzdEh0bWx9PC9kaXY+XG4gICAgYCxcbiAgICAgIHRydWUsXG4gICAgKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1jbG9zZS1sZXZlbHMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5U2Z4KCdzZWxlY3QnKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RhbENvbnRlbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWxldmVsXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBpZCA9IE51bWJlcihidG4uZGF0YXNldC5sZXZlbCk7XG4gICAgICAgIHNvdW5kLnBsYXlTZngoJ3NlbGVjdCcpO1xuICAgICAgICB0aGlzLnN0YXJ0TGV2ZWwoaWQpO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dDYW1wYWlnbkNvbXBsZXRlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5vblNjcmVlbkNoYW5nZSgnZ2FtZW92ZXInKTtcbiAgICBjb25zdCBzY29yZSA9IHRoaXMuc2NlbmUuZ2V0VG90YWxTY29yZSgpO1xuICAgIHRoaXMub3Blbk1vZGFsKFxuICAgICAgYFxuICAgICAgPGRpdiBjbGFzcz1cInJlc3VsdC1iYW5uZXIgc3VjY2Vzc1wiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInJlc3VsdC1pY29uXCI+XHVEODNDXHVERkM2PC9zcGFuPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1leWVicm93XCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjJweDtcIj5MYWIgQ29tcGxldGU8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPk1hc3RlciBvZiB0aGUgQ2xvY2t0b3dlciBQYWN0ITwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgWW91IGNvbXBsZXRlZCBhbGwgJHtTQ0VOQVJJT1MubGVuZ3RofSBjb29yZGluYXRpb24gc2NlbmFyaW9zIHdpdGggYSBTeW5jIFNjb3JlIG9mIDxzdHJvbmc+JHtzY29yZX08L3N0cm9uZz4hXG4gICAgICAgIFlvdSBkaXNjb3ZlcmVkIGhvdyB1bnNwb2tlbiA8c3Ryb25nPlNjaGVsbGluZyBGb2NhbCBQb2ludHM8L3N0cm9uZz4sIHNoYXJlZCA8c3Ryb25nPkN1bHR1cmFsIENvbnZlbnRpb25zPC9zdHJvbmc+LFxuICAgICAgICBhbmQgaG9uZXN0IDxzdHJvbmc+Q29zdGx5IFNpZ25hbHM8L3N0cm9uZz4gaGVscCBzdHJhbmdlcnMgdHJ1c3QgZWFjaCBvdGhlciBldmVyeSBkYXkuXG4gICAgICA8L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2FsbG91dC1ib3hcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJjYWxsb3V0LWxhYmVsXCI+RmFtaWx5IERpc2N1c3Npb24gU3RhcnRlcjwvc3Bhbj5cbiAgICAgICAgTmV4dCB0aW1lIHlvdSB2aXNpdCBhIGJ1c3kgcGFyaywgbWFsbCwgb3Igc3RhZGl1bSB0b2dldGhlciwgcGljayB5b3VyIGZhbWlseVx1MjAxOXMgXHUyMDFDQ2xvY2t0b3dlclx1MjAxRCBiYWNrdXAgbWVldGluZyBzcG90IGJlZm9yZSBzcGxpdHRpbmcgdXAhXG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc2Vjb25kYXJ5XCIgaWQ9XCJidG4tZmluYWwtZ2xvc3NhcnlcIiB0eXBlPVwiYnV0dG9uXCI+XHVEODNEXHVEQ0Q2IE9wZW4gR2xvc3Nhcnk8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwiYnRuLXBsYXktYWdhaW5cIiB0eXBlPVwiYnV0dG9uXCI+UGxheSBBZ2FpbiBmcm9tIExldmVsIDE8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGAsXG4gICAgICBmYWxzZSxcbiAgICApO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1maW5hbC1nbG9zc2FyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXlTZngoJ3BvcHVwJyk7XG4gICAgICB0aGlzLnNob3dHbG9zc2FyeU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5U2Z4KCdzZWxlY3QnKTtcbiAgICAgIHRoaXMuc2NlbmUuc2V0VG90YWxTY29yZSgwKTtcbiAgICAgIHRoaXMuc2hvd25Qb3B1cHMuY2xlYXIoKTtcbiAgICAgIHRoaXMuc3RhcnRMZXZlbCgxKTtcbiAgICB9KTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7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Q0FBQyxNQUFNO0FBQ3ZELFFBQUUsZUFBZTtBQUFBLElBQ25CLENBQUM7QUFFRCxVQUFNLEtBQUssSUFBSTtBQUFBLE1BQ2I7QUFBQSxNQUNBO0FBQUEsTUFDQSxDQUFDLFlBQVk7QUFDWCxtQkFBVztBQUNYLGFBQUssVUFBVSxVQUFVLFFBQVE7QUFBQSxNQUNuQztBQUFBLE1BQ0EsQ0FBQyxXQUFXO0FBQ1Ysd0JBQWdCO0FBQUEsTUFDbEI7QUFBQSxJQUNGO0FBRUEsZUFBVyxHQUFHLGVBQWUsTUFBTTtBQUNqQyxTQUFHLGFBQWE7QUFBQSxJQUNsQixDQUFDO0FBR0QsU0FBSyxZQUFZLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDbEMsYUFBTyxPQUFPLFVBQVUsTUFBTTtBQUM5QixTQUFHLGFBQWE7QUFBQSxJQUNsQixDQUFDO0FBRUQscUJBQWlCLE9BQU8sRUFBRSxDQUFDLFFBQVEsR0FBRyxTQUFTLElBQUksRUFBRSxZQUFZLEtBQU0sQ0FBQztBQUd4RSxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU87QUFBQSxVQUNMLFFBQVE7QUFBQSxVQUNSLE9BQU8sVUFBVSxjQUFjO0FBQUEsVUFDL0IsT0FBTztBQUFBLFVBQ1AsT0FBTyxVQUFVLG1CQUFtQixFQUFFO0FBQUEsVUFDdEMsT0FBTyxVQUFVLFNBQVM7QUFBQSxVQUMxQixRQUFRLFVBQVUsVUFBVTtBQUFBLFVBQzVCLGtCQUFrQixVQUFVLG9CQUFvQjtBQUFBLFVBQ2hELFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsUUFDdkI7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssV0FBVyxJQUFJLEdBQUcsQ0FBQztBQUN2RCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsb0JBQVUsZUFBZSxFQUFFO0FBQUEsUUFDN0I7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxNQUFNLE1BQU0sY0FBYztBQUFBLE1BQ2pDO0FBQUEsTUFDQSxTQUFTO0FBQ1AsYUFBSyxNQUFNLE9BQU8sY0FBYztBQUFBLE1BQ2xDO0FBQUEsTUFDQSxXQUFXLFNBQWlCO0FBQzFCLFdBQUcsV0FBVyxPQUFPO0FBQUEsTUFDdkI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLFlBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
