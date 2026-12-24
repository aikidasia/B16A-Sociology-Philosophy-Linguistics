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

  // ../tmp/pf-build-phaser-shim-2978ok/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-2978ok/phaser-global-shim.cjs"(exports, module) {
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

  // src/data/scenarios.ts
  var SCENARIOS = [
    {
      id: "classroom-presentation",
      caseNumber: 1,
      title: "The Late Presentation",
      settingLabel: "High School Science Class",
      bgKey: "bg_classroom",
      bgPath: "assets/backgrounds/bg_classroom.png",
      subjectKey: "char_maya",
      subjectPath: "assets/sprites/char_maya.png",
      subjectName: "Maya",
      harshSpeaker: "Jordan (Group Partner)",
      harshQuote: `"Maya is 12 minutes late to our science presentation! She is so lazy and clearly doesn't care about our grade."`,
      concept: {
        biasName: "Fundamental Attribution Error",
        kicker: "Case 1 \u2022 New Psychology Concept",
        plainDefinition: `Our brains tend to blame a person's personality ("lazy", "rude") for their mistakes, while overlooking hidden outside situations (traffic, emergencies, bad luck).`,
        realLifeExample: `If a classmate arrives late, it's easy to think "they're irresponsible"\u2014even when their bus broke down in the rain.`,
        howToSpot: 'Pause whenever you hear yourself use a permanent label like "always lazy" or "never cares," and ask: "What might have happened before they walked in?"'
      },
      clues: [
        {
          id: "bus-alert",
          spriteKey: "clue_bus_alert",
          spritePath: "assets/sprites/clue_bus_alert.png",
          normX: 0.44,
          normY: 0.67,
          scaleFactor: 0.14,
          harshTrait: "LAZY",
          harshBlurb: 'Snap label: "She probably slept in."',
          contextTitle: "STALLED CITY BUS",
          contextDetail: "Route 14 bus broke down for 20 minutes\u2014Maya ran the last six blocks.",
          chipLabel: "Stalled Bus Delay",
          weight: 0.34
        },
        {
          id: "wet-umbrella",
          spriteKey: "clue_umbrella",
          spritePath: "assets/sprites/clue_umbrella.png",
          normX: 0.25,
          normY: 0.72,
          scaleFactor: 0.15,
          harshTrait: "UNPREPARED",
          harshBlurb: `Snap label: "She didn't plan ahead."`,
          contextTitle: "SUDDEN DOWNPOUR",
          contextDetail: "A heavy rainstorm flooded the crosswalk and slowed morning transit.",
          chipLabel: "Rainstorm Slowdown",
          weight: 0.33
        },
        {
          id: "sibling-note",
          spriteKey: "clue_sibling_note",
          spritePath: "assets/sprites/clue_sibling_note.png",
          normX: 0.74,
          normY: 0.61,
          scaleFactor: 0.13,
          harshTrait: "DOESN'T CARE",
          harshBlurb: `Snap label: "Our project isn't a priority."`,
          contextTitle: "SICK LITTLE BROTHER",
          contextDetail: "Maya stayed 10 extra minutes to help her brother with a fever until her aunt arrived.",
          chipLabel: "Sick Sibling Care",
          weight: 0.33
        }
      ],
      dialogueOptions: [
        {
          id: "c1-best",
          text: `"Hey Maya, I'm glad you made it! I saw the Route 14 bus stalled in the rain and heard your brother is sick. Take a breath\u2014I can start slide one while you catch up."`,
          grade: "A+",
          points: 100,
          headline: "Masterful Empathy & Teamwork!",
          feedback: "You acknowledged the real situational barriers, dropped the harsh label, and offered a calm, practical way to succeed together."
        },
        {
          id: "c1-good",
          text: `"It sounds like you had a rough morning with the bus and your brother. Let's jump into our slides now and talk about a backup plan next time."`,
          grade: "A",
          points: 85,
          headline: "Fair & Constructive!",
          feedback: "Great job shifting from character blame to the actual situation and keeping the team focused on solutions."
        },
        {
          id: "c1-ok",
          text: `"I was stressed waiting for you, though I guess the bus delay wasn't your fault. Just hurry up so we don't lose points."`,
          grade: "B",
          points: 65,
          headline: "Better, But Still Tense",
          feedback: "You recognized the bus delay and shared your own stress, which helps\u2014adding a supportive next step makes teammates feel safe instead of rushed."
        },
        {
          id: "c1-harsh",
          text: `"Even if the bus broke down, you're still disorganized and almost ruined our grade."`,
          grade: "C",
          points: 35,
          headline: "Still Stuck on Character Labels",
          feedback: 'Calling someone "disorganized" slides right back into the Fundamental Attribution Error. Try focusing on the situation and how to solve it together.'
        }
      ],
      toolkit: {
        id: "tool-pause-context",
        title: "Pause & Check Context",
        biasName: "Fundamental Attribution Error",
        setting: "School & Classrooms",
        summary: "Before labeling a classmate's personality, check for 2 invisible situational factors.",
        tryThisScript: `"Hey, I noticed [what happened]. Is everything okay? Let's figure out our next step together."`
      }
    },
    {
      id: "cafe-rush",
      caseNumber: 2,
      title: "The Cafe Rush Spill",
      settingLabel: "After-School Neighborhood Cafe",
      bgKey: "bg_cafe",
      bgPath: "assets/backgrounds/bg_cafe.png",
      subjectKey: "char_leo",
      subjectPath: "assets/sprites/char_leo.png",
      subjectName: "Leo",
      harshSpeaker: "Coworker's Inner Thought",
      harshQuote: `"When I spilled coffee yesterday, it was because the counter was crowded. But Leo dropped a tray and missed mop duty because he's careless and unreliable!"`,
      concept: {
        biasName: "Actor-Observer Bias",
        kicker: "Case 2 \u2022 New Psychology Concept",
        plainDefinition: "When WE make a mistake (the Actor), we see our stressful situation. When SOMEONE ELSE makes the same mistake (the Observer), we blame their character!",
        realLifeExample: 'You tell yourself "I forgot my apron because my shift changed," yet assume a coworker who forgets theirs is "just scatterbrained."',
        howToSpot: 'Flip the camera! Ask yourself: "If I had dropped that tray today, what outside reasons would I want others to know about?"'
      },
      clues: [
        {
          id: "shift-schedule",
          spriteKey: "clue_schedule",
          spritePath: "assets/sprites/clue_schedule.png",
          normX: 0.62,
          normY: 0.48,
          scaleFactor: 0.14,
          harshTrait: "UNRELIABLE",
          harshBlurb: 'Snap label: "He ignores the schedule."',
          contextTitle: "DOUBLE-BOOKED SHIFT",
          contextDetail: "Two overlapping sticky notes assigned Leo to counter and dish duty at the exact same minute.",
          chipLabel: "Overlapping Shift Notes",
          weight: 0.34
        },
        {
          id: "wet-floor",
          spriteKey: "clue_wet_floor",
          spritePath: "assets/sprites/clue_wet_floor.png",
          normX: 0.45,
          normY: 0.74,
          scaleFactor: 0.14,
          harshTrait: "CARELESS",
          harshBlurb: `Snap label: "He's just clumsy."`,
          contextTitle: "HIDDEN ICE PUDDLE",
          contextDetail: "Melted ice from a delivery crate created a slick spot right behind the counter.",
          chipLabel: "Slick Ice Puddle",
          weight: 0.33
        },
        {
          id: "urgent-call",
          spriteKey: "clue_urgent_call",
          spritePath: "assets/sprites/clue_urgent_call.png",
          normX: 0.77,
          normY: 0.63,
          scaleFactor: 0.13,
          harshTrait: "DISTRACTED",
          harshBlurb: `Snap label: "He's not taking work seriously."`,
          contextTitle: "URGENT FAMILY CALL",
          contextDetail: "Leo's phone was buzzing with missed calls about his grandmother's clinic ride.",
          chipLabel: "Urgent Family Call",
          weight: 0.33
        }
      ],
      dialogueOptions: [
        {
          id: "c2-best",
          text: `"Are you okay, Leo? That ice puddle would have tripped anyone, and the schedule double-booked you! I'll grab the mop while you check your family's call."`,
          grade: "A+",
          points: 100,
          headline: "Perspective Flipped Perfectly!",
          feedback: "You overcame Actor-Observer Bias by giving Leo the same situational understanding you give yourself, and stepped up as a teammate."
        },
        {
          id: "c2-good",
          text: `"Whoa, that floor is super slick and the shift board is confusing. Let's clean this up together and ask the manager to fix the overlap."`,
          grade: "A",
          points: 85,
          headline: "Constructive & System-Focused!",
          feedback: "Awesome! You focused on fixing the real workplace hazards instead of blaming Leo's personality."
        },
        {
          id: "c2-ok",
          text: `"I see the wet spot, so I know it wasn't all your fault. Try to pay closer attention during the rush though."`,
          grade: "B",
          points: 65,
          headline: "Halfway Balanced",
          feedback: "Noticing the wet floor is a good start, though hinting he wasn't paying attention still leans on character blame."
        },
        {
          id: "c2-harsh",
          text: '"I never drop trays like that\u2014you need to stop being so clumsy during busy shifts."',
          grade: "C",
          points: 35,
          headline: "Actor-Observer Bias in Action",
          feedback: "Remember: you excused your own spill as a crowded counter yesterday! Give others the same fair lens you give yourself."
        }
      ],
      toolkit: {
        id: "tool-perspective-flip",
        title: "Perspective Flip Script",
        biasName: "Actor-Observer Bias",
        setting: "Workplace & After-School Jobs",
        summary: "Apply the same situational grace to coworkers that you naturally give yourself.",
        tryThisScript: `"That setup would trip anyone up! Let's fix [the obstacle] together so the shift runs smoother."`
      }
    },
    {
      id: "robotics-deadline",
      caseNumber: 3,
      title: "The Missed Upload",
      settingLabel: "Home Study & Group Robotics Project",
      bgKey: "bg_study",
      bgPath: "assets/backgrounds/bg_study.png",
      subjectKey: "char_sam",
      subjectPath: "assets/sprites/char_sam.png",
      subjectName: "Sam",
      harshSpeaker: "Teammate's Text Draft",
      harshQuote: `"When we won the robotics quiz last week, it was because I'm a great leader. Now our upload is late because Sam is selfish and didn't even try!"`,
      concept: {
        biasName: "Self-Serving Bias",
        kicker: "Case 3 \u2022 New Psychology Concept",
        plainDefinition: `Taking personal credit for wins ("I'm talented!"), while blaming other people's flaws or outside forces whenever something goes wrong.`,
        realLifeExample: `Celebrating a high test score as "my genius," then blaming a group setback entirely on a teammate's "laziness."`,
        howToSpot: "Share credit when things go well, and look for shared solutions (and hidden obstacles) when things go sideways."
      },
      clues: [
        {
          id: "wifi-router",
          spriteKey: "clue_wifi_router",
          spritePath: "assets/sprites/clue_wifi_router.png",
          normX: 0.45,
          normY: 0.67,
          scaleFactor: 0.14,
          harshTrait: "SELFISH",
          harshBlurb: 'Snap label: "Sam left us hanging on purpose."',
          contextTitle: "HOME WI-FI OUTAGE",
          contextDetail: "Sam's router lost internet all evening\u2014the upload literally could not send.",
          chipLabel: "Home Wi-Fi Outage",
          weight: 0.34
        },
        {
          id: "soup-tray",
          spriteKey: "clue_soup_tray",
          spritePath: "assets/sprites/clue_soup_tray.png",
          normX: 0.74,
          normY: 0.68,
          scaleFactor: 0.14,
          harshTrait: "UNCOMMITTED",
          harshBlurb: `Snap label: "Sam wasn't prioritizing the team."`,
          contextTitle: "CARING FOR SICK SIBLING",
          contextDetail: "Sam was making soup and checking fevers for a sick younger sibling at home.",
          chipLabel: "Family Care Duty",
          weight: 0.33
        },
        {
          id: "project-notebook",
          spriteKey: "clue_notebook",
          spritePath: "assets/sprites/clue_notebook.png",
          normX: 0.28,
          normY: 0.64,
          scaleFactor: 0.14,
          harshTrait: "DIDN'T TRY",
          harshBlurb: 'Snap label: "Sam did zero work."',
          contextTitle: "COMPLETE OFFLINE DRAFT",
          contextDetail: "Sam finished every robotics diagram by hand offline so the team wouldn't fall behind.",
          chipLabel: "Finished Offline Draft",
          weight: 0.33
        }
      ],
      dialogueOptions: [
        {
          id: "c3-best",
          text: `"Thanks for working offline on those diagrams while taking care of your sibling, Sam! Sorry your Wi-Fi went down\u2014I should have checked in earlier too. Let's upload your pages together now."`,
          grade: "A+",
          points: 100,
          headline: "Balanced Leadership & Humility!",
          feedback: "You dissolved Self-Serving Bias by recognizing Sam's effort, acknowledging the Wi-Fi outage, and sharing responsibility as a team."
        },
        {
          id: "c3-good",
          text: `"I see your Wi-Fi was out and you still wrote out the whole draft by hand! Hope your sibling feels better\u2014send me photos of the pages when you can and we'll submit together."`,
          grade: "A",
          points: 85,
          headline: "Warm & Practical!",
          feedback: "You replaced blame with appreciation for Sam's effort and offered a realistic workaround."
        },
        {
          id: "c3-ok",
          text: `"Okay, I see you actually did the work and your internet died. Next time try to warn us earlier so I don't have to carry the team."`,
          grade: "B",
          points: 65,
          headline: "Fair Facts, Slight Ego",
          feedback: 'You accepted the situational facts, though saying "carry the team" still hints at Self-Serving Bias.'
        },
        {
          id: "c3-harsh",
          text: '"I did my part perfectly, so this late upload is 100% on you for being unreliable."',
          grade: "C",
          points: 35,
          headline: "Self-Serving Bias Alert",
          feedback: "Claiming perfection while blaming a teammate ignores both the Wi-Fi outage and Sam's hard work offline."
        }
      ],
      toolkit: {
        id: "tool-shared-ownership",
        title: "Shared Ownership Reframe",
        biasName: "Self-Serving Bias",
        setting: "Group Projects & Home",
        summary: "Share credit for team wins, and inspect hidden barriers before blaming one person for a setback.",
        tryThisScript: `"We're in this together\u2014thanks for the work you put in. What blocker got in the way, and how can we solve it?"`
      }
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

  // src/audio.ts
  var GameAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "empathy_scale_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_warm.mp3",
        click: "assets/audio/sfx_click.wav",
        clue: "assets/audio/sfx_clue.wav",
        flip: "assets/audio/sfx_flip.wav",
        scale: "assets/audio/sfx_scale.wav",
        grade_a: "assets/audio/sfx_grade_a.wav",
        grade_b: "assets/audio/sfx_grade_b.wav",
        unlock: "assets/audio/sfx_unlock.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    playSfx(name) {
      this.manager.unlock();
      this.manager.playSfx(name);
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 300 });
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var gameAudio = new GameAudio();

  // src/scenes/EmpathyScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var EmpathyScene = class extends import_phaser.default.Scene {
    callbacks;
    scenarioIndex = 0;
    bgImage;
    comicFrame;
    subjectSprite;
    mediatorSprite;
    subjectShadow;
    mediatorShadow;
    clueVisuals = [];
    dustMotes = [];
    // Balance Scale Fulcrum graphics
    scaleContainer;
    scaleGfx;
    scaleStatusText;
    leftPanLabel;
    rightPanLabel;
    // Physics spring for Balance Scale (-1 = heavy left/judgment, 0 = balanced)
    targetBalance = -1;
    currentBalance = -1;
    balanceVelocity = 0;
    cluesFoundCount = 0;
    dialogueRewritten = false;
    simTime = 0;
    activePlay = false;
    // Cached background display bounds for responsive layout
    bgRect = { x: 0, y: 0, w: 1280, h: 720 };
    constructor(callbacks) {
      super({ key: "EmpathyScene" });
      this.callbacks = callbacks;
    }
    preload() {
      for (const s of SCENARIOS) {
        if (!this.textures.exists(s.bgKey)) {
          this.load.image(s.bgKey, s.bgPath);
        }
        if (!this.textures.exists(s.subjectKey)) {
          this.load.image(s.subjectKey, s.subjectPath);
        }
        for (const c of s.clues) {
          if (!this.textures.exists(c.spriteKey)) {
            this.load.image(c.spriteKey, c.spritePath);
          }
        }
      }
      if (!this.textures.exists("char_mediator")) {
        this.load.image("char_mediator", "assets/sprites/char_mediator.png");
      }
    }
    create() {
      this.simTime = 0;
      this.clueVisuals = [];
      this.dustMotes = [];
      this.bgImage = this.add.image(0, 0, SCENARIOS[0].bgKey).setOrigin(0.5, 0.5).setDepth(0);
      this.comicFrame = this.add.graphics().setDepth(20);
      for (let i = 0; i < 18; i++) {
        const mote = this.add.circle(
          import_phaser.default.Math.Between(60, 1220),
          import_phaser.default.Math.Between(60, 620),
          import_phaser.default.Math.Between(2, 4),
          16707722,
          0.35
        );
        mote.setDepth(2);
        this.dustMotes.push({
          gfx: mote,
          vx: import_phaser.default.Math.FloatBetween(6, 16),
          vy: import_phaser.default.Math.FloatBetween(-5, 5),
          baseAlpha: import_phaser.default.Math.FloatBetween(0.2, 0.45),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.subjectShadow = this.add.ellipse(0, 0, 120, 26, 2365716, 0.28).setDepth(3);
      this.mediatorShadow = this.add.ellipse(0, 0, 120, 26, 2365716, 0.28).setDepth(3);
      this.subjectSprite = this.add.image(0, 0, SCENARIOS[0].subjectKey).setOrigin(0.5, 1).setDepth(4);
      this.mediatorSprite = this.add.image(0, 0, "char_mediator").setOrigin(0.5, 1).setDepth(4);
      this.scaleContainer = this.add.container(0, 0).setDepth(15);
      this.scaleGfx = this.add.graphics();
      this.scaleContainer.add(this.scaleGfx);
      this.leftPanLabel = this.add.text(0, 0, "JUDGMENT", {
        fontFamily: "Bangers, sans-serif",
        fontSize: "15px",
        color: "#991b1b",
        stroke: "#fff8eb",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5);
      this.rightPanLabel = this.add.text(0, 0, "CONTEXT", {
        fontFamily: "Bangers, sans-serif",
        fontSize: "15px",
        color: "#0f766e",
        stroke: "#fff8eb",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5);
      this.scaleStatusText = this.add.text(0, 64, "TIPPED BY SNAP JUDGMENT", {
        fontFamily: "Bangers, sans-serif",
        fontSize: "16px",
        color: "#fff8eb",
        stroke: "#241914",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5);
      this.scaleContainer.add([this.leftPanLabel, this.rightPanLabel, this.scaleStatusText]);
      this.loadScenario(0, false);
      this.scale.on("resize", this.handleResize, this);
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.layoutScene();
      this.callbacks.onSceneReady();
    }
    setActivePlay(active) {
      this.activePlay = active;
      for (const cv of this.clueVisuals) {
        cv.badge.setVisible(active && !cv.discovered);
      }
    }
    loadScenario(index, animateTransition = true) {
      this.scenarioIndex = index;
      const scenario = SCENARIOS[index];
      this.cluesFoundCount = 0;
      this.dialogueRewritten = false;
      this.targetBalance = -1;
      this.currentBalance = -1;
      this.balanceVelocity = 0;
      if (this.bgImage) {
        this.bgImage.setTexture(scenario.bgKey);
      }
      if (this.subjectSprite) {
        this.subjectSprite.setTexture(scenario.subjectKey);
      }
      for (const cv of this.clueVisuals) {
        cv.container.destroy(true);
      }
      this.clueVisuals = [];
      scenario.clues.forEach((clue, idx) => {
        const container = this.add.container(0, 0).setDepth(8);
        const ring = this.add.graphics();
        const sprite = this.add.image(0, 0, clue.spriteKey).setOrigin(0.5, 0.5);
        const badge = this.add.text(0, -48, idx === 0 && index === 0 ? "TAP CLUE!" : "CLUE", {
          fontFamily: "Bangers, sans-serif",
          fontSize: "15px",
          color: "#241914",
          backgroundColor: "#fef08a",
          padding: { x: 6, y: 2 }
        }).setOrigin(0.5, 1);
        container.add([ring, sprite, badge]);
        sprite.setInteractive({ useHandCursor: true });
        sprite.on("pointerdown", () => {
          if (!this.activePlay) return;
          this.callbacks.onClueClicked(idx);
        });
        sprite.on("pointerover", () => {
          if (!this.activePlay) return;
          this.tweens.add({
            targets: sprite,
            scale: sprite.scale * 1.08,
            duration: 120,
            ease: "Quad.easeOut"
          });
        });
        sprite.on("pointerout", () => {
          this.layoutClueScale(cv);
        });
        const cv = {
          data: clue,
          index: idx,
          container,
          sprite,
          ring,
          badge,
          discovered: false,
          pulseBoost: 0,
          baseY: 0
        };
        this.clueVisuals.push(cv);
      });
      this.layoutScene();
      if (animateTransition && this.cameras.main) {
        this.cameras.main.fadeIn(280, 36, 25, 20);
      }
    }
    markClueDiscovered(clueIndex) {
      const cv = this.clueVisuals[clueIndex];
      if (!cv || cv.discovered) return;
      cv.discovered = true;
      cv.badge.setVisible(false);
      cv.ring.clear();
      cv.sprite.setAlpha(0.58);
      cv.sprite.disableInteractive();
      this.cluesFoundCount++;
      const clueProgress = Math.min(1, this.cluesFoundCount / SCENARIOS[this.scenarioIndex].clues.length);
      this.targetBalance = -1 + clueProgress * 0.85;
      this.balanceVelocity += 2.2;
      this.spawnClueBurst(cv.container.x, cv.container.y, "+CONTEXT!");
      if (this.subjectSprite) {
        this.tweens.add({
          targets: this.subjectSprite,
          scaleY: this.subjectSprite.scaleY * 1.04,
          duration: 140,
          yoyo: true,
          ease: "Quad.easeOut"
        });
      }
    }
    pulseClueHint(clueIndex) {
      const cv = this.clueVisuals[clueIndex];
      if (!cv || cv.discovered) return;
      cv.pulseBoost = 1;
      this.spawnClueBurst(cv.container.x, cv.container.y, "LOOK HERE!");
    }
    markDialogueBalanced(grade) {
      this.dialogueRewritten = true;
      this.targetBalance = grade === "C" ? -0.25 : 0;
      this.balanceVelocity += 2.8;
      if (this.scaleContainer) {
        this.spawnClueBurst(
          this.scaleContainer.x,
          this.scaleContainer.y - 10,
          grade === "C" ? "ALMOST BALANCED!" : "SCALE BALANCED!"
        );
      }
    }
    getScaleBalance() {
      return Number(this.currentBalance.toFixed(3));
    }
    spawnClueBurst(x, y, label) {
      for (let i = 0; i < 12; i++) {
        const angle = Math.PI * 2 * i / 12;
        const dist = import_phaser.default.Math.Between(34, 72);
        const star = this.add.circle(x, y, import_phaser.default.Math.Between(4, 7), i % 2 === 0 ? 16638023 : 1357990, 1).setDepth(25);
        this.tweens.add({
          targets: star,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          alpha: 0,
          scale: 0.2,
          duration: 520,
          ease: "Cubic.easeOut",
          onComplete: () => star.destroy()
        });
      }
      const pop = this.add.text(x, y - 16, label, {
        fontFamily: "Bangers, sans-serif",
        fontSize: "26px",
        color: "#fde047",
        stroke: "#241914",
        strokeThickness: 5
      }).setOrigin(0.5, 0.5).setDepth(26);
      this.tweens.add({
        targets: pop,
        y: y - 78,
        alpha: 0,
        scale: 1.15,
        duration: 900,
        ease: "Cubic.easeOut",
        onComplete: () => pop.destroy()
      });
    }
    handleResize() {
      this.layoutScene();
    }
    layoutClueScale(cv) {
      const tex = this.textures.get(cv.data.spriteKey).getSourceImage();
      const texH = tex?.height || 256;
      const targetH = Math.max(54, Math.min(110, this.bgRect.h * cv.data.scaleFactor));
      const scale = targetH / texH;
      cv.sprite.setScale(scale);
      cv.badge.setPosition(0, -targetH * 0.55 - 4);
    }
    layoutScene() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (w <= 0 || h <= 0) return;
      const isPortrait = h > w * 1.05;
      const isShort = h < 460;
      if (this.bgImage) {
        const tex = this.bgImage.texture.getSourceImage();
        const texW = tex?.width || 2048;
        const texH = tex?.height || 1024;
        const coverScale = Math.max(w / texW, h / texH);
        const dispW = texW * coverScale;
        const dispH = texH * coverScale;
        this.bgImage.setPosition(w / 2, h / 2);
        this.bgImage.setDisplaySize(dispW, dispH);
        this.bgRect = {
          x: (w - dispW) / 2,
          y: (h - dispH) / 2,
          w: dispW,
          h: dispH
        };
      }
      if (this.comicFrame) {
        this.comicFrame.clear();
        this.comicFrame.lineStyle(8, 2365716, 1);
        this.comicFrame.strokeRect(4, 4, w - 8, h - 8);
      }
      const bottomReserve = isPortrait ? Math.min(270, h * 0.34) : isShort ? 105 : 148;
      const groundY = h - bottomReserve;
      const charTargetH = Math.max(135, Math.min(310, (h - bottomReserve) * (isPortrait ? 0.42 : 0.56)));
      const leftCharX = isPortrait ? w * 0.18 : w * 0.15;
      const rightCharX = isPortrait ? w * 0.82 : w * 0.85;
      if (this.subjectSprite) {
        const scale = charTargetH / 512;
        this.subjectSprite.setScale(scale).setPosition(leftCharX, groundY);
        this.subjectShadow?.setPosition(leftCharX, groundY - 4).setDisplaySize(charTargetH * 0.42, 18);
      }
      if (this.mediatorSprite) {
        const scale = charTargetH / 512;
        this.mediatorSprite.setScale(scale).setPosition(rightCharX, groundY);
        this.mediatorShadow?.setPosition(rightCharX, groundY - 4).setDisplaySize(charTargetH * 0.42, 18);
      }
      if (this.scaleContainer) {
        const topSafe = isShort ? 132 : isPortrait ? 232 : 234;
        const scaleY = Math.min(groundY - 145, Math.max(topSafe, h * 0.34));
        const scaleZoom = isShort ? 0.66 : isPortrait ? 0.78 : Math.min(1, Math.max(0.84, w / 1280));
        this.scaleContainer.setPosition(w / 2, scaleY).setScale(scaleZoom);
      }
      const playLeft = w * (isPortrait ? 0.25 : 0.25);
      const playRight = w * (isPortrait ? 0.75 : 0.75);
      const playTop = isShort ? groundY - 75 : Math.max(isPortrait ? 330 : 345, groundY - charTargetH * 0.65);
      const playBottom = groundY - 26;
      this.clueVisuals.forEach((cv) => {
        const tX = import_phaser.default.Math.Clamp((cv.data.normX - 0.22) / 0.58, 0, 1);
        const tY = import_phaser.default.Math.Clamp((cv.data.normY - 0.45) / 0.32, 0, 1);
        const cx = import_phaser.default.Math.Linear(playLeft, playRight, tX);
        const cy = import_phaser.default.Math.Linear(playTop, playBottom, tY);
        cv.baseY = cy;
        cv.container.setPosition(cx, cy);
        this.layoutClueScale(cv);
        cv.badge.setVisible(this.activePlay && !cv.discovered);
      });
      this.drawBalanceScale();
    }
    update(_time, delta) {
      this.stepSimulation(Math.min(delta / 1e3, 0.05));
    }
    stepSimulation(dt) {
      this.simTime += dt;
      const stiffness = 24;
      const damping = 5.5;
      const force = (this.targetBalance - this.currentBalance) * stiffness;
      this.balanceVelocity += (force - this.balanceVelocity * damping) * dt;
      this.currentBalance += this.balanceVelocity * dt;
      if (Math.abs(this.targetBalance - this.currentBalance) < 1e-3 && Math.abs(this.balanceVelocity) < 1e-3) {
        this.currentBalance = this.targetBalance;
        this.balanceVelocity = 0;
      }
      if (this.subjectSprite) {
        const breathe = 1 + Math.sin(this.simTime * 2.4) * 0.012;
        this.subjectSprite.setScale(this.subjectSprite.scaleX, Math.abs(this.subjectSprite.scaleX) * breathe);
      }
      if (this.mediatorSprite) {
        const breathe = 1 + Math.sin(this.simTime * 2.1 + 1.2) * 0.012;
        this.mediatorSprite.setScale(this.mediatorSprite.scaleX, Math.abs(this.mediatorSprite.scaleX) * breathe);
      }
      const w = this.scale.width || 1280;
      const h = this.scale.height || 720;
      for (const m of this.dustMotes) {
        m.gfx.x += m.vx * dt;
        m.gfx.y += (m.vy + Math.sin(this.simTime * 1.4 + m.phase) * 4) * dt;
        m.gfx.alpha = m.baseAlpha + Math.sin(this.simTime * 2 + m.phase) * 0.12;
        if (m.gfx.x > w + 10) m.gfx.x = -10;
        if (m.gfx.y < 20) m.gfx.y = h - 120;
        if (m.gfx.y > h - 100) m.gfx.y = 30;
      }
      for (const cv of this.clueVisuals) {
        if (!cv.discovered) {
          cv.pulseBoost = Math.max(0, cv.pulseBoost - dt * 1.4);
          const bob = Math.sin(this.simTime * 3.1 + cv.index * 1.7) * 5;
          cv.container.y = cv.baseY + bob;
          const pulse = 0.5 + 0.5 * Math.sin(this.simTime * 4.2 + cv.index);
          const radius = 36 + pulse * 12 + cv.pulseBoost * 20;
          cv.ring.clear();
          cv.ring.fillStyle(16638023, 0.16 + pulse * 0.14 + cv.pulseBoost * 0.25);
          cv.ring.fillCircle(0, 0, radius);
          cv.ring.lineStyle(3, 16096779, 0.75 + pulse * 0.25);
          cv.ring.strokeCircle(0, 0, radius);
        }
      }
      this.drawBalanceScale();
    }
    drawBalanceScale() {
      const g = this.scaleGfx;
      if (!g) return;
      g.clear();
      const balanced = Math.abs(this.currentBalance) < 0.08 && this.dialogueRewritten;
      const tiltRad = this.currentBalance * 0.32;
      g.fillStyle(2365716, 0.42);
      g.fillRoundedRect(-158, -56, 316, 132, 22);
      g.lineStyle(3, balanced ? 16638023 : 2365716, 0.9);
      g.strokeRoundedRect(-158, -56, 316, 132, 22);
      if (balanced) {
        const glowAlpha = 0.18 + 0.1 * Math.sin(this.simTime * 4.5);
        g.fillStyle(16638023, glowAlpha);
        g.fillRoundedRect(-154, -52, 308, 124, 18);
      }
      g.fillStyle(11817737, 1);
      g.lineStyle(3, 2365716, 1);
      g.fillRoundedRect(-44, 28, 88, 14, 6);
      g.strokeRoundedRect(-44, 28, 88, 14, 6);
      g.fillStyle(14251782, 1);
      g.fillRect(-6, -24, 12, 54);
      g.strokeRect(-6, -24, 12, 54);
      g.fillStyle(16096779, 1);
      g.fillTriangle(0, -34, -14, -14, 14, -14);
      g.strokeTriangle(0, -34, -14, -14, 14, -14);
      const halfBeam = 104;
      const cos = Math.cos(tiltRad);
      const sin = Math.sin(tiltRad);
      const leftX = -halfBeam * cos;
      const leftY = -28 - halfBeam * sin;
      const rightX = halfBeam * cos;
      const rightY = -28 + halfBeam * sin;
      g.lineStyle(9, 2365716, 1);
      g.beginPath();
      g.moveTo(leftX, leftY);
      g.lineTo(rightX, rightY);
      g.strokePath();
      g.lineStyle(5, balanced ? 16638023 : 16498468, 1);
      g.beginPath();
      g.moveTo(leftX, leftY);
      g.lineTo(rightX, rightY);
      g.strokePath();
      g.fillStyle(16775403, 1);
      g.lineStyle(3, 2365716, 1);
      g.fillCircle(0, -28, 7);
      g.strokeCircle(0, -28, 7);
      const chainLen = 36;
      const leftPanY = leftY + chainLen;
      const rightPanY = rightY + chainLen;
      g.lineStyle(2, 16775403, 0.9);
      g.beginPath();
      g.moveTo(leftX, leftY);
      g.lineTo(leftX - 24, leftPanY);
      g.moveTo(leftX, leftY);
      g.lineTo(leftX + 24, leftPanY);
      g.strokePath();
      g.fillStyle(16698058, 1);
      g.lineStyle(3, 2365716, 1);
      g.fillRoundedRect(leftX - 30, leftPanY, 60, 11, 5);
      g.strokeRoundedRect(leftX - 30, leftPanY, 60, 11, 5);
      const remainingJudgments = Math.max(0, 3 - this.cluesFoundCount);
      for (let i = 0; i < remainingJudgments; i++) {
        const bx = leftX - 16 + i * 16;
        g.fillStyle(12131356, 1);
        g.lineStyle(2, 2365716, 1);
        g.fillRoundedRect(bx - 6, leftPanY - 12, 12, 12, 2);
        g.strokeRoundedRect(bx - 6, leftPanY - 12, 12, 12, 2);
      }
      g.lineStyle(2, 16775403, 0.9);
      g.beginPath();
      g.moveTo(rightX, rightY);
      g.lineTo(rightX - 24, rightPanY);
      g.moveTo(rightX, rightY);
      g.lineTo(rightX + 24, rightPanY);
      g.strokePath();
      g.fillStyle(16707722, 1);
      g.lineStyle(3, 2365716, 1);
      g.fillRoundedRect(rightX - 30, rightPanY, 60, 11, 5);
      g.strokeRoundedRect(rightX - 30, rightPanY, 60, 11, 5);
      const contextOrbs = this.cluesFoundCount + (this.dialogueRewritten ? 1 : 0);
      for (let i = 0; i < Math.min(4, contextOrbs); i++) {
        const ox = rightX - 18 + i * 12;
        g.fillStyle(1357990, 1);
        g.lineStyle(2, 2365716, 1);
        g.fillCircle(ox, rightPanY - 7, 6);
        g.strokeCircle(ox, rightPanY - 7, 6);
      }
      this.leftPanLabel?.setPosition(leftX, leftPanY + 22);
      this.rightPanLabel?.setPosition(rightX, rightPanY + 22);
      if (this.scaleStatusText) {
        if (balanced) {
          this.scaleStatusText.setText("EMPATHY BALANCED!");
          this.scaleStatusText.setColor("#fde047");
        } else if (this.cluesFoundCount === 0) {
          this.scaleStatusText.setText("HEAVY ON SNAP JUDGMENT");
          this.scaleStatusText.setColor("#fca5a5");
        } else if (this.cluesFoundCount < 3) {
          this.scaleStatusText.setText(`CONTEXT FOUND: ${this.cluesFoundCount}/3`);
          this.scaleStatusText.setColor("#fef08a");
        } else {
          this.scaleStatusText.setText("READY TO REWRITE DIALOGUE!");
          this.scaleStatusText.setColor("#5eead4");
        }
      }
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/ui/OverlayUI.ts
  var OverlayUI = class extends eventemitter3_default {
    uiOverlay = document.getElementById("ui-overlay");
    titleScreen = document.getElementById("title-screen");
    topHud = document.getElementById("top-hud");
    bottomTray = document.getElementById("bottom-tray");
    cardsGrid = document.getElementById("cards-grid");
    snapBanner = document.getElementById("snap-quote-banner");
    quoteBadge = document.getElementById("quote-badge");
    quoteText = document.getElementById("quote-text");
    tutorialHint = document.getElementById("tutorial-hint-pill");
    hudScenarioLabel = document.getElementById("hud-scenario-label");
    hudBiasName = document.getElementById("hud-bias-name");
    hudScore = document.getElementById("hud-score");
    hudToolkitCount = document.getElementById("hud-toolkit-count");
    muteLabel = document.getElementById("mute-label");
    btnStart = document.getElementById("btn-start");
    btnRewrite = document.getElementById("btn-rewrite");
    btnConceptHelp = document.getElementById("btn-concept-help");
    btnToolkit = document.getElementById("btn-toolkit");
    btnMute = document.getElementById("btn-mute");
    // Concept Wizard Modal
    conceptModal = document.getElementById("concept-modal");
    conceptKicker = document.getElementById("concept-kicker");
    conceptTitle = document.getElementById("concept-title");
    conceptDesc = document.getElementById("concept-desc");
    conceptPlainBox = document.getElementById("concept-plain-box");
    tutorialStepsBox = document.getElementById("tutorial-steps-box");
    btnConceptClose = document.getElementById("btn-concept-close");
    // Dialogue Rewriter Modal
    rewriteModal = document.getElementById("rewrite-modal");
    rewriteHarshQuote = document.getElementById("rewrite-harsh-quote");
    rewriteContextChips = document.getElementById("rewrite-context-chips");
    dialogueOptionsEl = document.getElementById("dialogue-options");
    gradeResultBox = document.getElementById("grade-result-box");
    gradeStamp = document.getElementById("grade-stamp");
    gradeHeadline = document.getElementById("grade-headline");
    gradeFeedback = document.getElementById("grade-feedback");
    btnRewriteBack = document.getElementById("btn-rewrite-back");
    btnRewriteNext = document.getElementById("btn-rewrite-next");
    // Toolkit & Log Modal
    toolkitModal = document.getElementById("toolkit-modal");
    toolkitList = document.getElementById("toolkit-list");
    mediationLogList = document.getElementById("mediation-log-list");
    btnToolkitClose = document.getElementById("btn-toolkit-close");
    // Summary Modal
    summaryModal = document.getElementById("summary-modal");
    summaryDesc = document.getElementById("summary-desc");
    summaryGrades = document.getElementById("summary-grades");
    btnSummaryToolkit = document.getElementById("btn-summary-toolkit");
    btnPlayAgain = document.getElementById("btn-play-again");
    currentScenario = SCENARIOS[0];
    cardElements = [];
    constructor() {
      super();
      this.bindEvents();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.emit("start");
      });
      this.btnRewrite.addEventListener("click", () => {
        this.emit("uiClick");
        this.emit("openRewriter");
      });
      this.btnConceptHelp.addEventListener("click", () => {
        this.emit("uiClick");
        this.showConceptWizard(this.currentScenario, false);
      });
      this.btnConceptClose.addEventListener("click", () => {
        this.emit("uiClick");
        this.conceptModal.classList.add("hidden");
        this.syncModalState();
      });
      this.btnRewriteBack.addEventListener("click", () => {
        this.emit("uiClick");
        this.rewriteModal.classList.add("hidden");
        this.syncModalState();
      });
      this.btnRewriteNext.addEventListener("click", () => {
        this.emit("uiClick");
        this.rewriteModal.classList.add("hidden");
        this.syncModalState();
        this.emit("nextScenario");
      });
      this.btnToolkit.addEventListener("click", () => {
        this.emit("uiClick");
        this.toolkitModal.classList.remove("hidden");
        this.syncModalState();
      });
      this.btnToolkitClose.addEventListener("click", () => {
        this.emit("uiClick");
        this.toolkitModal.classList.add("hidden");
        this.syncModalState();
      });
      this.btnMute.addEventListener("click", () => {
        this.emit("toggleMute");
      });
      this.btnSummaryToolkit.addEventListener("click", () => {
        this.emit("uiClick");
        this.toolkitModal.classList.remove("hidden");
        this.syncModalState();
      });
      this.btnPlayAgain.addEventListener("click", () => {
        this.emit("uiClick");
        this.summaryModal.classList.add("hidden");
        this.syncModalState();
        this.emit("playAgain");
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          this.conceptModal.classList.add("hidden");
          this.toolkitModal.classList.add("hidden");
          if (!this.rewriteModal.classList.contains("hidden")) {
            this.rewriteModal.classList.add("hidden");
          }
          this.syncModalState();
        }
      });
    }
    syncModalState() {
      const anyModalOpen = !this.conceptModal.classList.contains("hidden") || !this.rewriteModal.classList.contains("hidden") || !this.toolkitModal.classList.contains("hidden") || !this.summaryModal.classList.contains("hidden");
      this.uiOverlay.classList.toggle("modal-open", anyModalOpen);
    }
    setStartReady(ready) {
      this.btnStart.disabled = !ready;
    }
    showPlayingUI() {
      this.titleScreen.classList.add("hidden");
      this.topHud.classList.remove("hidden");
      this.bottomTray.classList.remove("hidden");
      this.snapBanner.style.display = "block";
    }
    showTitleUI() {
      this.titleScreen.classList.remove("hidden");
      this.topHud.classList.add("hidden");
      this.bottomTray.classList.add("hidden");
      this.snapBanner.style.display = "none";
      this.tutorialHint.classList.add("hidden");
      this.conceptModal.classList.add("hidden");
      this.rewriteModal.classList.add("hidden");
      this.toolkitModal.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.syncModalState();
    }
    updateMuteButton(muted) {
      this.muteLabel.textContent = muted ? "Sound: OFF" : "Sound: ON";
    }
    updateScore(score, unlockedCount) {
      this.hudScore.textContent = String(score);
      this.hudToolkitCount.textContent = `${unlockedCount}/${SCENARIOS.length}`;
    }
    renderScenario(scenario) {
      this.currentScenario = scenario;
      this.hudScenarioLabel.textContent = `Case ${scenario.caseNumber}/${SCENARIOS.length}: ${scenario.title}`;
      this.hudBiasName.textContent = scenario.concept.biasName;
      this.snapBanner.classList.remove("balanced");
      this.quoteBadge.textContent = "Snap Judgment";
      this.quoteText.textContent = `${scenario.harshSpeaker}: ${scenario.harshQuote}`;
      this.btnRewrite.style.display = "none";
      this.cardsGrid.innerHTML = "";
      this.cardElements = [];
      scenario.clues.forEach((clue, idx) => {
        const card = document.createElement("div");
        card.className = "flip-card";
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.innerHTML = `
        <div class="flip-card-inner">
          <div class="flip-face flip-front">
            <div class="card-tag">Character Judgment #${idx + 1}</div>
            <div class="card-title">"${clue.harshTrait}"</div>
            <div class="card-sub">${clue.harshBlurb} (Tap glowing clue)</div>
          </div>
          <div class="flip-face flip-back">
            <div class="card-tag">Situational Context!</div>
            <div class="card-title">${clue.contextTitle}</div>
            <div class="card-sub">${clue.contextDetail}</div>
          </div>
        </div>
      `;
        const onTrigger = () => {
          if (!card.classList.contains("flipped")) {
            this.emit("uiClick");
            this.emit("cardHint", idx);
          }
        };
        card.addEventListener("click", onTrigger);
        card.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            onTrigger();
          }
        });
        this.cardsGrid.appendChild(card);
        this.cardElements.push(card);
      });
    }
    setTutorialHint(message) {
      if (!message) {
        this.tutorialHint.classList.add("hidden");
        this.tutorialHint.textContent = "";
      } else {
        this.tutorialHint.classList.remove("hidden");
        this.tutorialHint.textContent = message;
      }
    }
    flipClueCard(clueIndex, totalFound, totalClues) {
      const card = this.cardElements[clueIndex];
      if (card) {
        card.classList.add("flipped");
      }
      if (totalFound >= totalClues) {
        this.btnRewrite.style.display = "inline-flex";
      }
    }
    showConceptWizard(scenario, includeTutorialSteps) {
      this.conceptKicker.textContent = includeTutorialSteps ? "Interactive Tutorial & Concept Guide" : scenario.concept.kicker;
      this.conceptTitle.textContent = scenario.concept.biasName;
      this.conceptDesc.textContent = scenario.concept.plainDefinition;
      this.conceptPlainBox.innerHTML = `
      <div style="margin-bottom:6px;"><strong>Everyday Example:</strong> ${scenario.concept.realLifeExample}</div>
      <div><strong>Mediator Tip:</strong> ${scenario.concept.howToSpot}</div>
    `;
      this.tutorialStepsBox.style.display = includeTutorialSteps ? "grid" : "none";
      this.btnConceptClose.textContent = includeTutorialSteps ? "Start Investigating!" : "Got It!";
      this.conceptModal.classList.remove("hidden");
      this.syncModalState();
    }
    openDialogueRewriter(scenario) {
      this.rewriteHarshQuote.textContent = scenario.harshQuote;
      this.rewriteContextChips.innerHTML = scenario.clues.map((c) => `<span class="context-chip">&#10024; ${c.chipLabel}</span>`).join("");
      this.gradeResultBox.classList.add("hidden");
      this.btnRewriteNext.style.display = "none";
      this.dialogueOptionsEl.innerHTML = "";
      scenario.dialogueOptions.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.className = "dialogue-option-btn";
        btn.textContent = opt.text;
        btn.addEventListener("click", () => {
          this.dialogueOptionsEl.querySelectorAll(".dialogue-option-btn").forEach((el) => el.classList.remove("selected"));
          btn.classList.add("selected");
          this.emit("selectDialogue", idx);
        });
        this.dialogueOptionsEl.appendChild(btn);
      });
      this.rewriteModal.classList.remove("hidden");
      this.syncModalState();
    }
    showDialogueGrade(option, isLastScenario, toolkitTitle) {
      this.gradeResultBox.classList.remove("hidden");
      this.gradeStamp.textContent = option.grade;
      this.gradeStamp.className = "grade-stamp";
      if (option.grade.startsWith("A")) {
        this.gradeStamp.classList.add("grade-a");
      } else if (option.grade === "B") {
        this.gradeStamp.classList.add("grade-b");
      } else {
        this.gradeStamp.classList.add("grade-c");
      }
      this.gradeHeadline.textContent = `${option.headline} (+${option.points} pts)`;
      this.gradeFeedback.textContent = `${option.feedback} Unlocked Real-World Tool: "${toolkitTitle}".`;
      this.btnRewriteNext.style.display = "inline-flex";
      this.btnRewriteNext.textContent = isLastScenario ? "Finish Mediation \u2192" : "Next Case \u2192";
      this.snapBanner.classList.add("balanced");
      this.quoteBadge.textContent = `Rewritten (${option.grade})`;
      this.quoteText.textContent = option.text;
      this.btnRewriteNext.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    renderToolkitAndLog(unlockedIds, log) {
      this.toolkitList.innerHTML = SCENARIOS.map((s) => {
        const unlocked = unlockedIds.includes(s.toolkit.id);
        if (!unlocked) {
          return `
          <div class="toolkit-card locked">
            <h3>&#128274; ${s.toolkit.title} (${s.toolkit.setting})</h3>
            <div style="font-size:13px;">Complete Case ${s.caseNumber} (${s.concept.biasName}) to unlock this real-world communication script.</div>
          </div>
        `;
        }
        return `
        <div class="toolkit-card">
          <h3>&#10024; ${s.toolkit.title} \u2014 ${s.toolkit.setting}</h3>
          <div style="font-size:13px;"><strong>Counters:</strong> ${s.toolkit.biasName} &bull; ${s.toolkit.summary}</div>
          <div class="toolkit-script"><strong>Try This Today:</strong> ${s.toolkit.tryThisScript}</div>
        </div>
      `;
      }).join("");
      if (log.length === 0) {
        this.mediationLogList.innerHTML = '<div class="log-entry">No rewritten conversations logged yet. Uncover clues and rewrite dialogue to build your Empathy Log!</div>';
      } else {
        this.mediationLogList.innerHTML = log.map(
          (entry) => `
          <div class="log-entry">
            <strong>Case: ${entry.scenarioTitle} (${entry.biasName}) \u2014 Grade ${entry.grade}</strong><br/>
            <span>${entry.chosenQuote}</span>
          </div>
        `
        ).join("");
      }
    }
    showSummary(totalScore, log) {
      const avg = log.length > 0 ? Math.round(totalScore / log.length) : 0;
      const overallGrade = avg >= 92 ? "A+" : avg >= 80 ? "A" : avg >= 65 ? "B" : "C+";
      this.summaryDesc.textContent = `You rebalanced all ${SCENARIOS.length} misunderstandings with an Empathy Score of ${totalScore} (Overall Grade: ${overallGrade}) and unlocked all 3 Real-World Empathy Tools!`;
      this.summaryGrades.innerHTML = log.map(
        (entry) => `<div style="margin-bottom:6px;"><strong>${entry.scenarioTitle}</strong> (${entry.biasName}) \u2014 <strong>Grade ${entry.grade}</strong></div>`
      ).join("");
      this.summaryModal.classList.remove("hidden");
      this.syncModalState();
    }
  };

  // src/main.ts
  var STORAGE_KEY = "empathy_scale_v1";
  var EmpathyGameApp = class {
    game;
    scene;
    ui;
    screen = "title";
    scenarioIndex = 0;
    discoveredClues = /* @__PURE__ */ new Set();
    score = 0;
    tutorialStep = 0;
    currentDialogueChosen = false;
    currentScenarioPoints = 0;
    unlockedToolkits = [];
    mediationLog = [];
    bestScore = 0;
    constructor() {
      this.ui = new OverlayUI();
      this.ui.setStartReady(false);
      this.wireUIEvents();
      this.boot();
    }
    async boot() {
      try {
        const saved = await loadState(STORAGE_KEY, {
          bestScore: 0,
          unlockedToolkits: [],
          mediationLog: []
        });
        this.bestScore = saved.bestScore || 0;
        this.unlockedToolkits = Array.isArray(saved.unlockedToolkits) ? saved.unlockedToolkits : [];
        this.mediationLog = Array.isArray(saved.mediationLog) ? saved.mediationLog : [];
      } catch {
      }
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready.catch(() => void 0);
      }
      void gameAudio.init();
      this.ui.updateMuteButton(gameAudio.isMuted());
      this.scene = new EmpathyScene({
        onClueClicked: (clueIdx) => this.handleClueDiscovery(clueIdx),
        onSceneReady: () => {
          this.ui.setStartReady(true);
          this.ui.renderToolkitAndLog(this.unlockedToolkits, this.mediationLog);
          this.ui.updateScore(this.score, this.unlockedToolkits.length);
          this.registerWindowHandle();
        }
      });
      this.game = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        backgroundColor: "#2b211b",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          width: window.innerWidth,
          height: window.innerHeight
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      this.game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    }
    wireUIEvents() {
      this.ui.on("start", () => {
        this.startNewRun();
      });
      this.ui.on("uiClick", () => {
        gameAudio.playSfx("click");
      });
      this.ui.on("toggleMute", () => {
        const muted = gameAudio.toggleMute();
        this.ui.updateMuteButton(muted);
      });
      this.ui.on("cardHint", (clueIndex) => {
        this.scene.pulseClueHint(clueIndex);
      });
      this.ui.on("openRewriter", () => {
        const scenario = SCENARIOS[this.scenarioIndex];
        this.ui.openDialogueRewriter(scenario);
      });
      this.ui.on("selectDialogue", (optionIndex) => {
        this.handleDialogueSelection(optionIndex);
      });
      this.ui.on("nextScenario", () => {
        this.advanceScenario();
      });
      this.ui.on("playAgain", () => {
        this.startNewRun();
      });
    }
    startNewRun() {
      gameAudio.unlockAndStartBgm();
      gameAudio.playSfx("click");
      this.screen = "playing";
      this.scenarioIndex = 0;
      this.score = 0;
      this.tutorialStep = 1;
      this.mediationLog = [];
      this.ui.showPlayingUI();
      this.loadCurrentScenario(true);
    }
    loadCurrentScenario(isFirstTutorial) {
      const scenario = SCENARIOS[this.scenarioIndex];
      this.discoveredClues.clear();
      this.currentDialogueChosen = false;
      this.currentScenarioPoints = 0;
      this.scene.loadScenario(this.scenarioIndex, true);
      this.scene.setActivePlay(true);
      this.ui.renderScenario(scenario);
      this.ui.updateScore(this.score, this.unlockedToolkits.length);
      this.ui.renderToolkitAndLog(this.unlockedToolkits, this.mediationLog);
      if (isFirstTutorial) {
        this.ui.setTutorialHint(
          "Step 1: Tap the glowing clues in the classroom to flip the harsh judgment cards!"
        );
        this.ui.showConceptWizard(scenario, true);
      } else {
        this.ui.setTutorialHint(
          `Investigate all ${scenario.clues.length} glowing clues in the scene to uncover hidden context.`
        );
        this.ui.showConceptWizard(scenario, false);
      }
    }
    handleClueDiscovery(clueIndex) {
      if (this.screen !== "playing") return;
      const scenario = SCENARIOS[this.scenarioIndex];
      if (clueIndex < 0 || clueIndex >= scenario.clues.length) return;
      if (this.discoveredClues.has(clueIndex)) return;
      this.discoveredClues.add(clueIndex);
      this.score += 25;
      gameAudio.playSfx("clue");
      setTimeout(() => gameAudio.playSfx("flip"), 110);
      setTimeout(() => gameAudio.playSfx("scale"), 240);
      this.scene.markClueDiscovered(clueIndex);
      this.ui.flipClueCard(clueIndex, this.discoveredClues.size, scenario.clues.length);
      this.ui.updateScore(this.score, this.unlockedToolkits.length);
      if (this.discoveredClues.size === 1 && this.scenarioIndex === 0) {
        this.tutorialStep = 2;
        this.ui.setTutorialHint(
          "Awesome flip! Notice the Balance Scale tipping? Find the remaining 2 glowing clues!"
        );
      } else if (this.discoveredClues.size < scenario.clues.length) {
        const rem = scenario.clues.length - this.discoveredClues.size;
        this.ui.setTutorialHint(
          `Great eye! ${rem} more hidden situational ${rem === 1 ? "clue" : "clues"} left in this scene.`
        );
      } else {
        this.tutorialStep = 3;
        this.ui.setTutorialHint(
          'All situational context uncovered! Tap "Rewrite Dialogue \u2192" to rebalance the conversation.'
        );
      }
    }
    handleDialogueSelection(optionIndex) {
      const scenario = SCENARIOS[this.scenarioIndex];
      const option = scenario.dialogueOptions[optionIndex];
      if (!option) return;
      if (this.currentDialogueChosen) {
        this.score -= this.currentScenarioPoints;
      }
      this.currentDialogueChosen = true;
      this.currentScenarioPoints = option.points;
      this.score += option.points;
      if (option.grade.startsWith("A")) {
        gameAudio.playSfx("grade_a");
      } else {
        gameAudio.playSfx("grade_b");
      }
      if (!this.unlockedToolkits.includes(scenario.toolkit.id)) {
        this.unlockedToolkits.push(scenario.toolkit.id);
        setTimeout(() => gameAudio.playSfx("unlock"), 320);
      }
      const entry = {
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
        biasName: scenario.concept.biasName,
        chosenQuote: option.text,
        grade: option.grade,
        points: option.points
      };
      const existingIdx = this.mediationLog.findIndex((e) => e.scenarioId === scenario.id);
      if (existingIdx >= 0) {
        this.mediationLog[existingIdx] = entry;
      } else {
        this.mediationLog.push(entry);
      }
      this.scene.markDialogueBalanced(option.grade);
      this.ui.updateScore(this.score, this.unlockedToolkits.length);
      this.ui.renderToolkitAndLog(this.unlockedToolkits, this.mediationLog);
      this.ui.showDialogueGrade(
        option,
        this.scenarioIndex === SCENARIOS.length - 1,
        scenario.toolkit.title
      );
      this.ui.setTutorialHint(null);
      void this.persistProgress();
    }
    advanceScenario() {
      if (this.scenarioIndex < SCENARIOS.length - 1) {
        this.scenarioIndex++;
        this.loadCurrentScenario(false);
      } else {
        this.screen = "gameover";
        this.scene.setActivePlay(false);
        this.ui.showSummary(this.score, this.mediationLog);
        void this.persistProgress();
      }
    }
    async persistProgress() {
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
      }
      try {
        await saveState(STORAGE_KEY, {
          bestScore: this.bestScore,
          unlockedToolkits: this.unlockedToolkits,
          mediationLog: this.mediationLog
        });
      } catch {
      }
    }
    registerWindowHandle() {
      const app = this;
      window.game = {
        get state() {
          const scenario = SCENARIOS[app.scenarioIndex];
          return {
            screen: app.screen,
            score: app.score,
            lives: 3,
            scenarioIndex: app.scenarioIndex,
            scenarioId: scenario.id,
            cluesFound: app.discoveredClues.size,
            totalClues: scenario.clues.length,
            scaleBalance: app.scene ? app.scene.getScaleBalance() : -1,
            unlockedToolkits: app.unlockedToolkits.length,
            tutorialStep: app.tutorialStep,
            player: {
              name: "Peer Mediator",
              role: "Interpersonal Psychology Mediator"
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            app.scene?.stepSimulation(dt);
          }
        },
        pause() {
          app.game?.loop.sleep();
        },
        resume() {
          app.game?.loop.wake();
        },
        startGame() {
          app.startNewRun();
        },
        discoverClue(index) {
          app.handleClueDiscovery(index);
        },
        openRewriter() {
          const scenario = SCENARIOS[app.scenarioIndex];
          app.ui.openDialogueRewriter(scenario);
        },
        selectDialogue(index) {
          app.handleDialogueSelection(index);
        }
      };
    }
  };
  new EmpathyGameApp();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTI5Nzhvay9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9kYXRhL3NjZW5hcmlvcy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2NlbmVzL0VtcGF0aHlTY2VuZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy91aS9PdmVybGF5VUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTQ0VOQVJJT1MgfSBmcm9tICcuL2RhdGEvc2NlbmFyaW9zJztcbmltcG9ydCB7IGdhbWVBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgRW1wYXRoeVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRW1wYXRoeVNjZW5lJztcbmltcG9ydCB7IE92ZXJsYXlVSSB9IGZyb20gJy4vdWkvT3ZlcmxheVVJJztcbmltcG9ydCB0eXBlIHsgR2FtZVNjcmVlbiwgTWVkaWF0aW9uTG9nRW50cnksIFNhdmVkUHJvZ3Jlc3MgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAnZW1wYXRoeV9zY2FsZV92MSc7XG5cbmNsYXNzIEVtcGF0aHlHYW1lQXBwIHtcbiAgcHJpdmF0ZSBnYW1lITogUGhhc2VyLkdhbWU7XG4gIHByaXZhdGUgc2NlbmUhOiBFbXBhdGh5U2NlbmU7XG4gIHByaXZhdGUgdWk6IE92ZXJsYXlVSTtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NlbmFyaW9JbmRleCA9IDA7XG4gIHByaXZhdGUgZGlzY292ZXJlZENsdWVzID0gbmV3IFNldDxudW1iZXI+KCk7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgY3VycmVudERpYWxvZ3VlQ2hvc2VuID0gZmFsc2U7XG4gIHByaXZhdGUgY3VycmVudFNjZW5hcmlvUG9pbnRzID0gMDtcblxuICBwcml2YXRlIHVubG9ja2VkVG9vbGtpdHM6IHN0cmluZ1tdID0gW107XG4gIHByaXZhdGUgbWVkaWF0aW9uTG9nOiBNZWRpYXRpb25Mb2dFbnRyeVtdID0gW107XG4gIHByaXZhdGUgYmVzdFNjb3JlID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnVpID0gbmV3IE92ZXJsYXlVSSgpO1xuICAgIHRoaXMudWkuc2V0U3RhcnRSZWFkeShmYWxzZSk7XG4gICAgdGhpcy53aXJlVUlFdmVudHMoKTtcbiAgICB0aGlzLmJvb3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICAvLyBMb2FkIHNhdmVkIHByb2dyZXNzIHNhZmVseVxuICAgIHRyeSB7XG4gICAgICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzPihTVE9SQUdFX0tFWSwge1xuICAgICAgICBiZXN0U2NvcmU6IDAsXG4gICAgICAgIHVubG9ja2VkVG9vbGtpdHM6IFtdLFxuICAgICAgICBtZWRpYXRpb25Mb2c6IFtdLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmJlc3RTY29yZSA9IHNhdmVkLmJlc3RTY29yZSB8fCAwO1xuICAgICAgdGhpcy51bmxvY2tlZFRvb2xraXRzID0gQXJyYXkuaXNBcnJheShzYXZlZC51bmxvY2tlZFRvb2xraXRzKSA/IHNhdmVkLnVubG9ja2VkVG9vbGtpdHMgOiBbXTtcbiAgICAgIHRoaXMubWVkaWF0aW9uTG9nID0gQXJyYXkuaXNBcnJheShzYXZlZC5tZWRpYXRpb25Mb2cpID8gc2F2ZWQubWVkaWF0aW9uTG9nIDogW107XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsYmFjayB0byBmcmVzaCBzZXNzaW9uXG4gICAgfVxuXG4gICAgLy8gV2FpdCBmb3IgbG9jYWwgT0ZMIGNvbWljIGZvbnRzIHNvIFBoYXNlciB0ZXh0IHJlbmRlcnMgY3Jpc3BseVxuICAgIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcbiAgICB9XG5cbiAgICAvLyBTdGFydCBwcmVsb2FkaW5nIGF1ZGlvIGluIGJhY2tncm91bmRcbiAgICB2b2lkIGdhbWVBdWRpby5pbml0KCk7XG4gICAgdGhpcy51aS51cGRhdGVNdXRlQnV0dG9uKGdhbWVBdWRpby5pc011dGVkKCkpO1xuXG4gICAgdGhpcy5zY2VuZSA9IG5ldyBFbXBhdGh5U2NlbmUoe1xuICAgICAgb25DbHVlQ2xpY2tlZDogKGNsdWVJZHgpID0+IHRoaXMuaGFuZGxlQ2x1ZURpc2NvdmVyeShjbHVlSWR4KSxcbiAgICAgIG9uU2NlbmVSZWFkeTogKCkgPT4ge1xuICAgICAgICB0aGlzLnVpLnNldFN0YXJ0UmVhZHkodHJ1ZSk7XG4gICAgICAgIHRoaXMudWkucmVuZGVyVG9vbGtpdEFuZExvZyh0aGlzLnVubG9ja2VkVG9vbGtpdHMsIHRoaXMubWVkaWF0aW9uTG9nKTtcbiAgICAgICAgdGhpcy51aS51cGRhdGVTY29yZSh0aGlzLnNjb3JlLCB0aGlzLnVubG9ja2VkVG9vbGtpdHMubGVuZ3RoKTtcbiAgICAgICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMuZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMyYjIxMWInLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIH0sXG4gICAgICByZW5kZXI6IHtcbiAgICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICB9LFxuICAgICAgc2NlbmU6IFt0aGlzLnNjZW5lXSxcbiAgICB9KTtcblxuICAgIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICAgIHRoaXMuZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB3aXJlVUlFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy51aS5vbignc3RhcnQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnVpLm9uKCd1aUNsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnVpLm9uKCd0b2dnbGVNdXRlJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBnYW1lQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51aS51cGRhdGVNdXRlQnV0dG9uKG11dGVkKTtcbiAgICB9KTtcblxuICAgIHRoaXMudWkub24oJ2NhcmRIaW50JywgKGNsdWVJbmRleCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5wdWxzZUNsdWVIaW50KGNsdWVJbmRleCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnVpLm9uKCdvcGVuUmV3cml0ZXInLCAoKSA9PiB7XG4gICAgICBjb25zdCBzY2VuYXJpbyA9IFNDRU5BUklPU1t0aGlzLnNjZW5hcmlvSW5kZXhdO1xuICAgICAgdGhpcy51aS5vcGVuRGlhbG9ndWVSZXdyaXRlcihzY2VuYXJpbyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnVpLm9uKCdzZWxlY3REaWFsb2d1ZScsIChvcHRpb25JbmRleCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVEaWFsb2d1ZVNlbGVjdGlvbihvcHRpb25JbmRleCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnVpLm9uKCduZXh0U2NlbmFyaW8nLCAoKSA9PiB7XG4gICAgICB0aGlzLmFkdmFuY2VTY2VuYXJpbygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy51aS5vbigncGxheUFnYWluJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIGdhbWVBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY2VuYXJpb0luZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgdGhpcy5tZWRpYXRpb25Mb2cgPSBbXTtcblxuICAgIHRoaXMudWkuc2hvd1BsYXlpbmdVSSgpO1xuICAgIHRoaXMubG9hZEN1cnJlbnRTY2VuYXJpbyh0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZEN1cnJlbnRTY2VuYXJpbyhpc0ZpcnN0VHV0b3JpYWw6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBzY2VuYXJpbyA9IFNDRU5BUklPU1t0aGlzLnNjZW5hcmlvSW5kZXhdO1xuICAgIHRoaXMuZGlzY292ZXJlZENsdWVzLmNsZWFyKCk7XG4gICAgdGhpcy5jdXJyZW50RGlhbG9ndWVDaG9zZW4gPSBmYWxzZTtcbiAgICB0aGlzLmN1cnJlbnRTY2VuYXJpb1BvaW50cyA9IDA7XG5cbiAgICB0aGlzLnNjZW5lLmxvYWRTY2VuYXJpbyh0aGlzLnNjZW5hcmlvSW5kZXgsIHRydWUpO1xuICAgIHRoaXMuc2NlbmUuc2V0QWN0aXZlUGxheSh0cnVlKTtcbiAgICB0aGlzLnVpLnJlbmRlclNjZW5hcmlvKHNjZW5hcmlvKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVNjb3JlKHRoaXMuc2NvcmUsIHRoaXMudW5sb2NrZWRUb29sa2l0cy5sZW5ndGgpO1xuICAgIHRoaXMudWkucmVuZGVyVG9vbGtpdEFuZExvZyh0aGlzLnVubG9ja2VkVG9vbGtpdHMsIHRoaXMubWVkaWF0aW9uTG9nKTtcblxuICAgIGlmIChpc0ZpcnN0VHV0b3JpYWwpIHtcbiAgICAgIHRoaXMudWkuc2V0VHV0b3JpYWxIaW50KFxuICAgICAgICAnU3RlcCAxOiBUYXAgdGhlIGdsb3dpbmcgY2x1ZXMgaW4gdGhlIGNsYXNzcm9vbSB0byBmbGlwIHRoZSBoYXJzaCBqdWRnbWVudCBjYXJkcyEnXG4gICAgICApO1xuICAgICAgdGhpcy51aS5zaG93Q29uY2VwdFdpemFyZChzY2VuYXJpbywgdHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudWkuc2V0VHV0b3JpYWxIaW50KFxuICAgICAgICBgSW52ZXN0aWdhdGUgYWxsICR7c2NlbmFyaW8uY2x1ZXMubGVuZ3RofSBnbG93aW5nIGNsdWVzIGluIHRoZSBzY2VuZSB0byB1bmNvdmVyIGhpZGRlbiBjb250ZXh0LmBcbiAgICAgICk7XG4gICAgICB0aGlzLnVpLnNob3dDb25jZXB0V2l6YXJkKHNjZW5hcmlvLCBmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhhbmRsZUNsdWVEaXNjb3ZlcnkoY2x1ZUluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHNjZW5hcmlvID0gU0NFTkFSSU9TW3RoaXMuc2NlbmFyaW9JbmRleF07XG4gICAgaWYgKGNsdWVJbmRleCA8IDAgfHwgY2x1ZUluZGV4ID49IHNjZW5hcmlvLmNsdWVzLmxlbmd0aCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLmRpc2NvdmVyZWRDbHVlcy5oYXMoY2x1ZUluZGV4KSkgcmV0dXJuO1xuXG4gICAgdGhpcy5kaXNjb3ZlcmVkQ2x1ZXMuYWRkKGNsdWVJbmRleCk7XG4gICAgdGhpcy5zY29yZSArPSAyNTtcblxuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdjbHVlJyk7XG4gICAgc2V0VGltZW91dCgoKSA9PiBnYW1lQXVkaW8ucGxheVNmeCgnZmxpcCcpLCAxMTApO1xuICAgIHNldFRpbWVvdXQoKCkgPT4gZ2FtZUF1ZGlvLnBsYXlTZngoJ3NjYWxlJyksIDI0MCk7XG5cbiAgICB0aGlzLnNjZW5lLm1hcmtDbHVlRGlzY292ZXJlZChjbHVlSW5kZXgpO1xuICAgIHRoaXMudWkuZmxpcENsdWVDYXJkKGNsdWVJbmRleCwgdGhpcy5kaXNjb3ZlcmVkQ2x1ZXMuc2l6ZSwgc2NlbmFyaW8uY2x1ZXMubGVuZ3RoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVNjb3JlKHRoaXMuc2NvcmUsIHRoaXMudW5sb2NrZWRUb29sa2l0cy5sZW5ndGgpO1xuXG4gICAgaWYgKHRoaXMuZGlzY292ZXJlZENsdWVzLnNpemUgPT09IDEgJiYgdGhpcy5zY2VuYXJpb0luZGV4ID09PSAwKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICB0aGlzLnVpLnNldFR1dG9yaWFsSGludChcbiAgICAgICAgJ0F3ZXNvbWUgZmxpcCEgTm90aWNlIHRoZSBCYWxhbmNlIFNjYWxlIHRpcHBpbmc/IEZpbmQgdGhlIHJlbWFpbmluZyAyIGdsb3dpbmcgY2x1ZXMhJ1xuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuZGlzY292ZXJlZENsdWVzLnNpemUgPCBzY2VuYXJpby5jbHVlcy5sZW5ndGgpIHtcbiAgICAgIGNvbnN0IHJlbSA9IHNjZW5hcmlvLmNsdWVzLmxlbmd0aCAtIHRoaXMuZGlzY292ZXJlZENsdWVzLnNpemU7XG4gICAgICB0aGlzLnVpLnNldFR1dG9yaWFsSGludChcbiAgICAgICAgYEdyZWF0IGV5ZSEgJHtyZW19IG1vcmUgaGlkZGVuIHNpdHVhdGlvbmFsICR7cmVtID09PSAxID8gJ2NsdWUnIDogJ2NsdWVzJ30gbGVmdCBpbiB0aGlzIHNjZW5lLmBcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMztcbiAgICAgIHRoaXMudWkuc2V0VHV0b3JpYWxIaW50KFxuICAgICAgICAnQWxsIHNpdHVhdGlvbmFsIGNvbnRleHQgdW5jb3ZlcmVkISBUYXAgXCJSZXdyaXRlIERpYWxvZ3VlIFx1MjE5MlwiIHRvIHJlYmFsYW5jZSB0aGUgY29udmVyc2F0aW9uLidcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhhbmRsZURpYWxvZ3VlU2VsZWN0aW9uKG9wdGlvbkluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzY2VuYXJpbyA9IFNDRU5BUklPU1t0aGlzLnNjZW5hcmlvSW5kZXhdO1xuICAgIGNvbnN0IG9wdGlvbiA9IHNjZW5hcmlvLmRpYWxvZ3VlT3B0aW9uc1tvcHRpb25JbmRleF07XG4gICAgaWYgKCFvcHRpb24pIHJldHVybjtcblxuICAgIC8vIEFsbG93IHRyeWluZyBhZ2FpbiBmb3IgYSBoaWdoZXIgZ3JhZGUgb24gdGhlIHNhbWUgc2NlbmFyaW8gd2l0aG91dCBkb3VibGUtY291bnRpbmcgcG9pbnRzXG4gICAgaWYgKHRoaXMuY3VycmVudERpYWxvZ3VlQ2hvc2VuKSB7XG4gICAgICB0aGlzLnNjb3JlIC09IHRoaXMuY3VycmVudFNjZW5hcmlvUG9pbnRzO1xuICAgIH1cbiAgICB0aGlzLmN1cnJlbnREaWFsb2d1ZUNob3NlbiA9IHRydWU7XG4gICAgdGhpcy5jdXJyZW50U2NlbmFyaW9Qb2ludHMgPSBvcHRpb24ucG9pbnRzO1xuICAgIHRoaXMuc2NvcmUgKz0gb3B0aW9uLnBvaW50cztcblxuICAgIGlmIChvcHRpb24uZ3JhZGUuc3RhcnRzV2l0aCgnQScpKSB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnZ3JhZGVfYScpO1xuICAgIH0gZWxzZSB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnZ3JhZGVfYicpO1xuICAgIH1cblxuICAgIC8vIFVubG9jayB0aGlzIHNjZW5hcmlvJ3MgcmVhbC13b3JsZCB0b29sa2l0IGl0ZW1cbiAgICBpZiAoIXRoaXMudW5sb2NrZWRUb29sa2l0cy5pbmNsdWRlcyhzY2VuYXJpby50b29sa2l0LmlkKSkge1xuICAgICAgdGhpcy51bmxvY2tlZFRvb2xraXRzLnB1c2goc2NlbmFyaW8udG9vbGtpdC5pZCk7XG4gICAgICBzZXRUaW1lb3V0KCgpID0+IGdhbWVBdWRpby5wbGF5U2Z4KCd1bmxvY2snKSwgMzIwKTtcbiAgICB9XG5cbiAgICAvLyBVcHNlcnQgbWVkaWF0aW9uIGxvZyBlbnRyeSBmb3IgdGhpcyBzY2VuYXJpb1xuICAgIGNvbnN0IGVudHJ5OiBNZWRpYXRpb25Mb2dFbnRyeSA9IHtcbiAgICAgIHNjZW5hcmlvSWQ6IHNjZW5hcmlvLmlkLFxuICAgICAgc2NlbmFyaW9UaXRsZTogc2NlbmFyaW8udGl0bGUsXG4gICAgICBiaWFzTmFtZTogc2NlbmFyaW8uY29uY2VwdC5iaWFzTmFtZSxcbiAgICAgIGNob3NlblF1b3RlOiBvcHRpb24udGV4dCxcbiAgICAgIGdyYWRlOiBvcHRpb24uZ3JhZGUsXG4gICAgICBwb2ludHM6IG9wdGlvbi5wb2ludHMsXG4gICAgfTtcbiAgICBjb25zdCBleGlzdGluZ0lkeCA9IHRoaXMubWVkaWF0aW9uTG9nLmZpbmRJbmRleCgoZSkgPT4gZS5zY2VuYXJpb0lkID09PSBzY2VuYXJpby5pZCk7XG4gICAgaWYgKGV4aXN0aW5nSWR4ID49IDApIHtcbiAgICAgIHRoaXMubWVkaWF0aW9uTG9nW2V4aXN0aW5nSWR4XSA9IGVudHJ5O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1lZGlhdGlvbkxvZy5wdXNoKGVudHJ5KTtcbiAgICB9XG5cbiAgICB0aGlzLnNjZW5lLm1hcmtEaWFsb2d1ZUJhbGFuY2VkKG9wdGlvbi5ncmFkZSk7XG4gICAgdGhpcy51aS51cGRhdGVTY29yZSh0aGlzLnNjb3JlLCB0aGlzLnVubG9ja2VkVG9vbGtpdHMubGVuZ3RoKTtcbiAgICB0aGlzLnVpLnJlbmRlclRvb2xraXRBbmRMb2codGhpcy51bmxvY2tlZFRvb2xraXRzLCB0aGlzLm1lZGlhdGlvbkxvZyk7XG4gICAgdGhpcy51aS5zaG93RGlhbG9ndWVHcmFkZShcbiAgICAgIG9wdGlvbixcbiAgICAgIHRoaXMuc2NlbmFyaW9JbmRleCA9PT0gU0NFTkFSSU9TLmxlbmd0aCAtIDEsXG4gICAgICBzY2VuYXJpby50b29sa2l0LnRpdGxlXG4gICAgKTtcbiAgICB0aGlzLnVpLnNldFR1dG9yaWFsSGludChudWxsKTtcblxuICAgIHZvaWQgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVNjZW5hcmlvKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjZW5hcmlvSW5kZXggPCBTQ0VOQVJJT1MubGVuZ3RoIC0gMSkge1xuICAgICAgdGhpcy5zY2VuYXJpb0luZGV4Kys7XG4gICAgICB0aGlzLmxvYWRDdXJyZW50U2NlbmFyaW8oZmFsc2UpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLnNjZW5lLnNldEFjdGl2ZVBsYXkoZmFsc2UpO1xuICAgICAgdGhpcy51aS5zaG93U3VtbWFyeSh0aGlzLnNjb3JlLCB0aGlzLm1lZGlhdGlvbkxvZyk7XG4gICAgICB2b2lkIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBwZXJzaXN0UHJvZ3Jlc3MoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgIH1cbiAgICB0cnkge1xuICAgICAgYXdhaXQgc2F2ZVN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNUT1JBR0VfS0VZLCB7XG4gICAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsXG4gICAgICAgIHVubG9ja2VkVG9vbGtpdHM6IHRoaXMudW5sb2NrZWRUb29sa2l0cyxcbiAgICAgICAgbWVkaWF0aW9uTG9nOiB0aGlzLm1lZGlhdGlvbkxvZyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBhcHAgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICBjb25zdCBzY2VuYXJpbyA9IFNDRU5BUklPU1thcHAuc2NlbmFyaW9JbmRleF07XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgc2NyZWVuOiBhcHAuc2NyZWVuLFxuICAgICAgICAgIHNjb3JlOiBhcHAuc2NvcmUsXG4gICAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgICAgc2NlbmFyaW9JbmRleDogYXBwLnNjZW5hcmlvSW5kZXgsXG4gICAgICAgICAgc2NlbmFyaW9JZDogc2NlbmFyaW8uaWQsXG4gICAgICAgICAgY2x1ZXNGb3VuZDogYXBwLmRpc2NvdmVyZWRDbHVlcy5zaXplLFxuICAgICAgICAgIHRvdGFsQ2x1ZXM6IHNjZW5hcmlvLmNsdWVzLmxlbmd0aCxcbiAgICAgICAgICBzY2FsZUJhbGFuY2U6IGFwcC5zY2VuZSA/IGFwcC5zY2VuZS5nZXRTY2FsZUJhbGFuY2UoKSA6IC0xLFxuICAgICAgICAgIHVubG9ja2VkVG9vbGtpdHM6IGFwcC51bmxvY2tlZFRvb2xraXRzLmxlbmd0aCxcbiAgICAgICAgICB0dXRvcmlhbFN0ZXA6IGFwcC50dXRvcmlhbFN0ZXAsXG4gICAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgICBuYW1lOiAnUGVlciBNZWRpYXRvcicsXG4gICAgICAgICAgICByb2xlOiAnSW50ZXJwZXJzb25hbCBQc3ljaG9sb2d5IE1lZGlhdG9yJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9O1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgYXBwLnNjZW5lPy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgYXBwLmdhbWU/Lmxvb3Auc2xlZXAoKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIGFwcC5nYW1lPy5sb29wLndha2UoKTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWUoKSB7XG4gICAgICAgIGFwcC5zdGFydE5ld1J1bigpO1xuICAgICAgfSxcbiAgICAgIGRpc2NvdmVyQ2x1ZShpbmRleDogbnVtYmVyKSB7XG4gICAgICAgIGFwcC5oYW5kbGVDbHVlRGlzY292ZXJ5KGluZGV4KTtcbiAgICAgIH0sXG4gICAgICBvcGVuUmV3cml0ZXIoKSB7XG4gICAgICAgIGNvbnN0IHNjZW5hcmlvID0gU0NFTkFSSU9TW2FwcC5zY2VuYXJpb0luZGV4XTtcbiAgICAgICAgYXBwLnVpLm9wZW5EaWFsb2d1ZVJld3JpdGVyKHNjZW5hcmlvKTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3REaWFsb2d1ZShpbmRleDogbnVtYmVyKSB7XG4gICAgICAgIGFwcC5oYW5kbGVEaWFsb2d1ZVNlbGVjdGlvbihpbmRleCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxubmV3IEVtcGF0aHlHYW1lQXBwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBTY2VuYXJpb0RhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBTQ0VOQVJJT1M6IFNjZW5hcmlvRGF0YVtdID0gW1xuICB7XG4gICAgaWQ6ICdjbGFzc3Jvb20tcHJlc2VudGF0aW9uJyxcbiAgICBjYXNlTnVtYmVyOiAxLFxuICAgIHRpdGxlOiAnVGhlIExhdGUgUHJlc2VudGF0aW9uJyxcbiAgICBzZXR0aW5nTGFiZWw6ICdIaWdoIFNjaG9vbCBTY2llbmNlIENsYXNzJyxcbiAgICBiZ0tleTogJ2JnX2NsYXNzcm9vbScsXG4gICAgYmdQYXRoOiAnYXNzZXRzL2JhY2tncm91bmRzL2JnX2NsYXNzcm9vbS5wbmcnLFxuICAgIHN1YmplY3RLZXk6ICdjaGFyX21heWEnLFxuICAgIHN1YmplY3RQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY2hhcl9tYXlhLnBuZycsXG4gICAgc3ViamVjdE5hbWU6ICdNYXlhJyxcbiAgICBoYXJzaFNwZWFrZXI6ICdKb3JkYW4gKEdyb3VwIFBhcnRuZXIpJyxcbiAgICBoYXJzaFF1b3RlOlxuICAgICAgJ1wiTWF5YSBpcyAxMiBtaW51dGVzIGxhdGUgdG8gb3VyIHNjaWVuY2UgcHJlc2VudGF0aW9uISBTaGUgaXMgc28gbGF6eSBhbmQgY2xlYXJseSBkb2VzblxcJ3QgY2FyZSBhYm91dCBvdXIgZ3JhZGUuXCInLFxuICAgIGNvbmNlcHQ6IHtcbiAgICAgIGJpYXNOYW1lOiAnRnVuZGFtZW50YWwgQXR0cmlidXRpb24gRXJyb3InLFxuICAgICAga2lja2VyOiAnQ2FzZSAxIFx1MjAyMiBOZXcgUHN5Y2hvbG9neSBDb25jZXB0JyxcbiAgICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICAgJ091ciBicmFpbnMgdGVuZCB0byBibGFtZSBhIHBlcnNvblxcJ3MgcGVyc29uYWxpdHkgKFwibGF6eVwiLCBcInJ1ZGVcIikgZm9yIHRoZWlyIG1pc3Rha2VzLCB3aGlsZSBvdmVybG9va2luZyBoaWRkZW4gb3V0c2lkZSBzaXR1YXRpb25zICh0cmFmZmljLCBlbWVyZ2VuY2llcywgYmFkIGx1Y2spLicsXG4gICAgICByZWFsTGlmZUV4YW1wbGU6XG4gICAgICAgICdJZiBhIGNsYXNzbWF0ZSBhcnJpdmVzIGxhdGUsIGl0XFwncyBlYXN5IHRvIHRoaW5rIFwidGhleVxcJ3JlIGlycmVzcG9uc2libGVcIlx1MjAxNGV2ZW4gd2hlbiB0aGVpciBidXMgYnJva2UgZG93biBpbiB0aGUgcmFpbi4nLFxuICAgICAgaG93VG9TcG90OlxuICAgICAgICAnUGF1c2Ugd2hlbmV2ZXIgeW91IGhlYXIgeW91cnNlbGYgdXNlIGEgcGVybWFuZW50IGxhYmVsIGxpa2UgXCJhbHdheXMgbGF6eVwiIG9yIFwibmV2ZXIgY2FyZXMsXCIgYW5kIGFzazogXCJXaGF0IG1pZ2h0IGhhdmUgaGFwcGVuZWQgYmVmb3JlIHRoZXkgd2Fsa2VkIGluP1wiJyxcbiAgICB9LFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYnVzLWFsZXJ0JyxcbiAgICAgICAgc3ByaXRlS2V5OiAnY2x1ZV9idXNfYWxlcnQnLFxuICAgICAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY2x1ZV9idXNfYWxlcnQucG5nJyxcbiAgICAgICAgbm9ybVg6IDAuNDQsXG4gICAgICAgIG5vcm1ZOiAwLjY3LFxuICAgICAgICBzY2FsZUZhY3RvcjogMC4xNCxcbiAgICAgICAgaGFyc2hUcmFpdDogJ0xBWlknLFxuICAgICAgICBoYXJzaEJsdXJiOiAnU25hcCBsYWJlbDogXCJTaGUgcHJvYmFibHkgc2xlcHQgaW4uXCInLFxuICAgICAgICBjb250ZXh0VGl0bGU6ICdTVEFMTEVEIENJVFkgQlVTJyxcbiAgICAgICAgY29udGV4dERldGFpbDogJ1JvdXRlIDE0IGJ1cyBicm9rZSBkb3duIGZvciAyMCBtaW51dGVzXHUyMDE0TWF5YSByYW4gdGhlIGxhc3Qgc2l4IGJsb2Nrcy4nLFxuICAgICAgICBjaGlwTGFiZWw6ICdTdGFsbGVkIEJ1cyBEZWxheScsXG4gICAgICAgIHdlaWdodDogMC4zNCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnd2V0LXVtYnJlbGxhJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnY2x1ZV91bWJyZWxsYScsXG4gICAgICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9jbHVlX3VtYnJlbGxhLnBuZycsXG4gICAgICAgIG5vcm1YOiAwLjI1LFxuICAgICAgICBub3JtWTogMC43MixcbiAgICAgICAgc2NhbGVGYWN0b3I6IDAuMTUsXG4gICAgICAgIGhhcnNoVHJhaXQ6ICdVTlBSRVBBUkVEJyxcbiAgICAgICAgaGFyc2hCbHVyYjogJ1NuYXAgbGFiZWw6IFwiU2hlIGRpZG5cXCd0IHBsYW4gYWhlYWQuXCInLFxuICAgICAgICBjb250ZXh0VGl0bGU6ICdTVURERU4gRE9XTlBPVVInLFxuICAgICAgICBjb250ZXh0RGV0YWlsOiAnQSBoZWF2eSByYWluc3Rvcm0gZmxvb2RlZCB0aGUgY3Jvc3N3YWxrIGFuZCBzbG93ZWQgbW9ybmluZyB0cmFuc2l0LicsXG4gICAgICAgIGNoaXBMYWJlbDogJ1JhaW5zdG9ybSBTbG93ZG93bicsXG4gICAgICAgIHdlaWdodDogMC4zMyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2libGluZy1ub3RlJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnY2x1ZV9zaWJsaW5nX25vdGUnLFxuICAgICAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY2x1ZV9zaWJsaW5nX25vdGUucG5nJyxcbiAgICAgICAgbm9ybVg6IDAuNzQsXG4gICAgICAgIG5vcm1ZOiAwLjYxLFxuICAgICAgICBzY2FsZUZhY3RvcjogMC4xMyxcbiAgICAgICAgaGFyc2hUcmFpdDogJ0RPRVNOXFwnVCBDQVJFJyxcbiAgICAgICAgaGFyc2hCbHVyYjogJ1NuYXAgbGFiZWw6IFwiT3VyIHByb2plY3QgaXNuXFwndCBhIHByaW9yaXR5LlwiJyxcbiAgICAgICAgY29udGV4dFRpdGxlOiAnU0lDSyBMSVRUTEUgQlJPVEhFUicsXG4gICAgICAgIGNvbnRleHREZXRhaWw6ICdNYXlhIHN0YXllZCAxMCBleHRyYSBtaW51dGVzIHRvIGhlbHAgaGVyIGJyb3RoZXIgd2l0aCBhIGZldmVyIHVudGlsIGhlciBhdW50IGFycml2ZWQuJyxcbiAgICAgICAgY2hpcExhYmVsOiAnU2ljayBTaWJsaW5nIENhcmUnLFxuICAgICAgICB3ZWlnaHQ6IDAuMzMsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZGlhbG9ndWVPcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzEtYmVzdCcsXG4gICAgICAgIHRleHQ6ICdcIkhleSBNYXlhLCBJXFwnbSBnbGFkIHlvdSBtYWRlIGl0ISBJIHNhdyB0aGUgUm91dGUgMTQgYnVzIHN0YWxsZWQgaW4gdGhlIHJhaW4gYW5kIGhlYXJkIHlvdXIgYnJvdGhlciBpcyBzaWNrLiBUYWtlIGEgYnJlYXRoXHUyMDE0SSBjYW4gc3RhcnQgc2xpZGUgb25lIHdoaWxlIHlvdSBjYXRjaCB1cC5cIicsXG4gICAgICAgIGdyYWRlOiAnQSsnLFxuICAgICAgICBwb2ludHM6IDEwMCxcbiAgICAgICAgaGVhZGxpbmU6ICdNYXN0ZXJmdWwgRW1wYXRoeSAmIFRlYW13b3JrIScsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdZb3UgYWNrbm93bGVkZ2VkIHRoZSByZWFsIHNpdHVhdGlvbmFsIGJhcnJpZXJzLCBkcm9wcGVkIHRoZSBoYXJzaCBsYWJlbCwgYW5kIG9mZmVyZWQgYSBjYWxtLCBwcmFjdGljYWwgd2F5IHRvIHN1Y2NlZWQgdG9nZXRoZXIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzEtZ29vZCcsXG4gICAgICAgIHRleHQ6ICdcIkl0IHNvdW5kcyBsaWtlIHlvdSBoYWQgYSByb3VnaCBtb3JuaW5nIHdpdGggdGhlIGJ1cyBhbmQgeW91ciBicm90aGVyLiBMZXRcXCdzIGp1bXAgaW50byBvdXIgc2xpZGVzIG5vdyBhbmQgdGFsayBhYm91dCBhIGJhY2t1cCBwbGFuIG5leHQgdGltZS5cIicsXG4gICAgICAgIGdyYWRlOiAnQScsXG4gICAgICAgIHBvaW50czogODUsXG4gICAgICAgIGhlYWRsaW5lOiAnRmFpciAmIENvbnN0cnVjdGl2ZSEnLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnR3JlYXQgam9iIHNoaWZ0aW5nIGZyb20gY2hhcmFjdGVyIGJsYW1lIHRvIHRoZSBhY3R1YWwgc2l0dWF0aW9uIGFuZCBrZWVwaW5nIHRoZSB0ZWFtIGZvY3VzZWQgb24gc29sdXRpb25zLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLW9rJyxcbiAgICAgICAgdGV4dDogJ1wiSSB3YXMgc3RyZXNzZWQgd2FpdGluZyBmb3IgeW91LCB0aG91Z2ggSSBndWVzcyB0aGUgYnVzIGRlbGF5IHdhc25cXCd0IHlvdXIgZmF1bHQuIEp1c3QgaHVycnkgdXAgc28gd2UgZG9uXFwndCBsb3NlIHBvaW50cy5cIicsXG4gICAgICAgIGdyYWRlOiAnQicsXG4gICAgICAgIHBvaW50czogNjUsXG4gICAgICAgIGhlYWRsaW5lOiAnQmV0dGVyLCBCdXQgU3RpbGwgVGVuc2UnLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnWW91IHJlY29nbml6ZWQgdGhlIGJ1cyBkZWxheSBhbmQgc2hhcmVkIHlvdXIgb3duIHN0cmVzcywgd2hpY2ggaGVscHNcdTIwMTRhZGRpbmcgYSBzdXBwb3J0aXZlIG5leHQgc3RlcCBtYWtlcyB0ZWFtbWF0ZXMgZmVlbCBzYWZlIGluc3RlYWQgb2YgcnVzaGVkLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxLWhhcnNoJyxcbiAgICAgICAgdGV4dDogJ1wiRXZlbiBpZiB0aGUgYnVzIGJyb2tlIGRvd24sIHlvdVxcJ3JlIHN0aWxsIGRpc29yZ2FuaXplZCBhbmQgYWxtb3N0IHJ1aW5lZCBvdXIgZ3JhZGUuXCInLFxuICAgICAgICBncmFkZTogJ0MnLFxuICAgICAgICBwb2ludHM6IDM1LFxuICAgICAgICBoZWFkbGluZTogJ1N0aWxsIFN0dWNrIG9uIENoYXJhY3RlciBMYWJlbHMnLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnQ2FsbGluZyBzb21lb25lIFwiZGlzb3JnYW5pemVkXCIgc2xpZGVzIHJpZ2h0IGJhY2sgaW50byB0aGUgRnVuZGFtZW50YWwgQXR0cmlidXRpb24gRXJyb3IuIFRyeSBmb2N1c2luZyBvbiB0aGUgc2l0dWF0aW9uIGFuZCBob3cgdG8gc29sdmUgaXQgdG9nZXRoZXIuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB0b29sa2l0OiB7XG4gICAgICBpZDogJ3Rvb2wtcGF1c2UtY29udGV4dCcsXG4gICAgICB0aXRsZTogJ1BhdXNlICYgQ2hlY2sgQ29udGV4dCcsXG4gICAgICBiaWFzTmFtZTogJ0Z1bmRhbWVudGFsIEF0dHJpYnV0aW9uIEVycm9yJyxcbiAgICAgIHNldHRpbmc6ICdTY2hvb2wgJiBDbGFzc3Jvb21zJyxcbiAgICAgIHN1bW1hcnk6ICdCZWZvcmUgbGFiZWxpbmcgYSBjbGFzc21hdGVcXCdzIHBlcnNvbmFsaXR5LCBjaGVjayBmb3IgMiBpbnZpc2libGUgc2l0dWF0aW9uYWwgZmFjdG9ycy4nLFxuICAgICAgdHJ5VGhpc1NjcmlwdDpcbiAgICAgICAgJ1wiSGV5LCBJIG5vdGljZWQgW3doYXQgaGFwcGVuZWRdLiBJcyBldmVyeXRoaW5nIG9rYXk/IExldFxcJ3MgZmlndXJlIG91dCBvdXIgbmV4dCBzdGVwIHRvZ2V0aGVyLlwiJyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYWZlLXJ1c2gnLFxuICAgIGNhc2VOdW1iZXI6IDIsXG4gICAgdGl0bGU6ICdUaGUgQ2FmZSBSdXNoIFNwaWxsJyxcbiAgICBzZXR0aW5nTGFiZWw6ICdBZnRlci1TY2hvb2wgTmVpZ2hib3Job29kIENhZmUnLFxuICAgIGJnS2V5OiAnYmdfY2FmZScsXG4gICAgYmdQYXRoOiAnYXNzZXRzL2JhY2tncm91bmRzL2JnX2NhZmUucG5nJyxcbiAgICBzdWJqZWN0S2V5OiAnY2hhcl9sZW8nLFxuICAgIHN1YmplY3RQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY2hhcl9sZW8ucG5nJyxcbiAgICBzdWJqZWN0TmFtZTogJ0xlbycsXG4gICAgaGFyc2hTcGVha2VyOiAnQ293b3JrZXJcXCdzIElubmVyIFRob3VnaHQnLFxuICAgIGhhcnNoUXVvdGU6XG4gICAgICAnXCJXaGVuIEkgc3BpbGxlZCBjb2ZmZWUgeWVzdGVyZGF5LCBpdCB3YXMgYmVjYXVzZSB0aGUgY291bnRlciB3YXMgY3Jvd2RlZC4gQnV0IExlbyBkcm9wcGVkIGEgdHJheSBhbmQgbWlzc2VkIG1vcCBkdXR5IGJlY2F1c2UgaGVcXCdzIGNhcmVsZXNzIGFuZCB1bnJlbGlhYmxlIVwiJyxcbiAgICBjb25jZXB0OiB7XG4gICAgICBiaWFzTmFtZTogJ0FjdG9yLU9ic2VydmVyIEJpYXMnLFxuICAgICAga2lja2VyOiAnQ2FzZSAyIFx1MjAyMiBOZXcgUHN5Y2hvbG9neSBDb25jZXB0JyxcbiAgICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICAgJ1doZW4gV0UgbWFrZSBhIG1pc3Rha2UgKHRoZSBBY3RvciksIHdlIHNlZSBvdXIgc3RyZXNzZnVsIHNpdHVhdGlvbi4gV2hlbiBTT01FT05FIEVMU0UgbWFrZXMgdGhlIHNhbWUgbWlzdGFrZSAodGhlIE9ic2VydmVyKSwgd2UgYmxhbWUgdGhlaXIgY2hhcmFjdGVyIScsXG4gICAgICByZWFsTGlmZUV4YW1wbGU6XG4gICAgICAgICdZb3UgdGVsbCB5b3Vyc2VsZiBcIkkgZm9yZ290IG15IGFwcm9uIGJlY2F1c2UgbXkgc2hpZnQgY2hhbmdlZCxcIiB5ZXQgYXNzdW1lIGEgY293b3JrZXIgd2hvIGZvcmdldHMgdGhlaXJzIGlzIFwianVzdCBzY2F0dGVyYnJhaW5lZC5cIicsXG4gICAgICBob3dUb1Nwb3Q6XG4gICAgICAgICdGbGlwIHRoZSBjYW1lcmEhIEFzayB5b3Vyc2VsZjogXCJJZiBJIGhhZCBkcm9wcGVkIHRoYXQgdHJheSB0b2RheSwgd2hhdCBvdXRzaWRlIHJlYXNvbnMgd291bGQgSSB3YW50IG90aGVycyB0byBrbm93IGFib3V0P1wiJyxcbiAgICB9LFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2hpZnQtc2NoZWR1bGUnLFxuICAgICAgICBzcHJpdGVLZXk6ICdjbHVlX3NjaGVkdWxlJyxcbiAgICAgICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NsdWVfc2NoZWR1bGUucG5nJyxcbiAgICAgICAgbm9ybVg6IDAuNjIsXG4gICAgICAgIG5vcm1ZOiAwLjQ4LFxuICAgICAgICBzY2FsZUZhY3RvcjogMC4xNCxcbiAgICAgICAgaGFyc2hUcmFpdDogJ1VOUkVMSUFCTEUnLFxuICAgICAgICBoYXJzaEJsdXJiOiAnU25hcCBsYWJlbDogXCJIZSBpZ25vcmVzIHRoZSBzY2hlZHVsZS5cIicsXG4gICAgICAgIGNvbnRleHRUaXRsZTogJ0RPVUJMRS1CT09LRUQgU0hJRlQnLFxuICAgICAgICBjb250ZXh0RGV0YWlsOiAnVHdvIG92ZXJsYXBwaW5nIHN0aWNreSBub3RlcyBhc3NpZ25lZCBMZW8gdG8gY291bnRlciBhbmQgZGlzaCBkdXR5IGF0IHRoZSBleGFjdCBzYW1lIG1pbnV0ZS4nLFxuICAgICAgICBjaGlwTGFiZWw6ICdPdmVybGFwcGluZyBTaGlmdCBOb3RlcycsXG4gICAgICAgIHdlaWdodDogMC4zNCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnd2V0LWZsb29yJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnY2x1ZV93ZXRfZmxvb3InLFxuICAgICAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY2x1ZV93ZXRfZmxvb3IucG5nJyxcbiAgICAgICAgbm9ybVg6IDAuNDUsXG4gICAgICAgIG5vcm1ZOiAwLjc0LFxuICAgICAgICBzY2FsZUZhY3RvcjogMC4xNCxcbiAgICAgICAgaGFyc2hUcmFpdDogJ0NBUkVMRVNTJyxcbiAgICAgICAgaGFyc2hCbHVyYjogJ1NuYXAgbGFiZWw6IFwiSGVcXCdzIGp1c3QgY2x1bXN5LlwiJyxcbiAgICAgICAgY29udGV4dFRpdGxlOiAnSElEREVOIElDRSBQVURETEUnLFxuICAgICAgICBjb250ZXh0RGV0YWlsOiAnTWVsdGVkIGljZSBmcm9tIGEgZGVsaXZlcnkgY3JhdGUgY3JlYXRlZCBhIHNsaWNrIHNwb3QgcmlnaHQgYmVoaW5kIHRoZSBjb3VudGVyLicsXG4gICAgICAgIGNoaXBMYWJlbDogJ1NsaWNrIEljZSBQdWRkbGUnLFxuICAgICAgICB3ZWlnaHQ6IDAuMzMsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3VyZ2VudC1jYWxsJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnY2x1ZV91cmdlbnRfY2FsbCcsXG4gICAgICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9jbHVlX3VyZ2VudF9jYWxsLnBuZycsXG4gICAgICAgIG5vcm1YOiAwLjc3LFxuICAgICAgICBub3JtWTogMC42MyxcbiAgICAgICAgc2NhbGVGYWN0b3I6IDAuMTMsXG4gICAgICAgIGhhcnNoVHJhaXQ6ICdESVNUUkFDVEVEJyxcbiAgICAgICAgaGFyc2hCbHVyYjogJ1NuYXAgbGFiZWw6IFwiSGVcXCdzIG5vdCB0YWtpbmcgd29yayBzZXJpb3VzbHkuXCInLFxuICAgICAgICBjb250ZXh0VGl0bGU6ICdVUkdFTlQgRkFNSUxZIENBTEwnLFxuICAgICAgICBjb250ZXh0RGV0YWlsOiAnTGVvXFwncyBwaG9uZSB3YXMgYnV6emluZyB3aXRoIG1pc3NlZCBjYWxscyBhYm91dCBoaXMgZ3JhbmRtb3RoZXJcXCdzIGNsaW5pYyByaWRlLicsXG4gICAgICAgIGNoaXBMYWJlbDogJ1VyZ2VudCBGYW1pbHkgQ2FsbCcsXG4gICAgICAgIHdlaWdodDogMC4zMyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBkaWFsb2d1ZU9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMi1iZXN0JyxcbiAgICAgICAgdGV4dDogJ1wiQXJlIHlvdSBva2F5LCBMZW8/IFRoYXQgaWNlIHB1ZGRsZSB3b3VsZCBoYXZlIHRyaXBwZWQgYW55b25lLCBhbmQgdGhlIHNjaGVkdWxlIGRvdWJsZS1ib29rZWQgeW91ISBJXFwnbGwgZ3JhYiB0aGUgbW9wIHdoaWxlIHlvdSBjaGVjayB5b3VyIGZhbWlseVxcJ3MgY2FsbC5cIicsXG4gICAgICAgIGdyYWRlOiAnQSsnLFxuICAgICAgICBwb2ludHM6IDEwMCxcbiAgICAgICAgaGVhZGxpbmU6ICdQZXJzcGVjdGl2ZSBGbGlwcGVkIFBlcmZlY3RseSEnLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnWW91IG92ZXJjYW1lIEFjdG9yLU9ic2VydmVyIEJpYXMgYnkgZ2l2aW5nIExlbyB0aGUgc2FtZSBzaXR1YXRpb25hbCB1bmRlcnN0YW5kaW5nIHlvdSBnaXZlIHlvdXJzZWxmLCBhbmQgc3RlcHBlZCB1cCBhcyBhIHRlYW1tYXRlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyLWdvb2QnLFxuICAgICAgICB0ZXh0OiAnXCJXaG9hLCB0aGF0IGZsb29yIGlzIHN1cGVyIHNsaWNrIGFuZCB0aGUgc2hpZnQgYm9hcmQgaXMgY29uZnVzaW5nLiBMZXRcXCdzIGNsZWFuIHRoaXMgdXAgdG9nZXRoZXIgYW5kIGFzayB0aGUgbWFuYWdlciB0byBmaXggdGhlIG92ZXJsYXAuXCInLFxuICAgICAgICBncmFkZTogJ0EnLFxuICAgICAgICBwb2ludHM6IDg1LFxuICAgICAgICBoZWFkbGluZTogJ0NvbnN0cnVjdGl2ZSAmIFN5c3RlbS1Gb2N1c2VkIScsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdBd2Vzb21lISBZb3UgZm9jdXNlZCBvbiBmaXhpbmcgdGhlIHJlYWwgd29ya3BsYWNlIGhhemFyZHMgaW5zdGVhZCBvZiBibGFtaW5nIExlb1xcJ3MgcGVyc29uYWxpdHkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzItb2snLFxuICAgICAgICB0ZXh0OiAnXCJJIHNlZSB0aGUgd2V0IHNwb3QsIHNvIEkga25vdyBpdCB3YXNuXFwndCBhbGwgeW91ciBmYXVsdC4gVHJ5IHRvIHBheSBjbG9zZXIgYXR0ZW50aW9uIGR1cmluZyB0aGUgcnVzaCB0aG91Z2guXCInLFxuICAgICAgICBncmFkZTogJ0InLFxuICAgICAgICBwb2ludHM6IDY1LFxuICAgICAgICBoZWFkbGluZTogJ0hhbGZ3YXkgQmFsYW5jZWQnLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnTm90aWNpbmcgdGhlIHdldCBmbG9vciBpcyBhIGdvb2Qgc3RhcnQsIHRob3VnaCBoaW50aW5nIGhlIHdhc25cXCd0IHBheWluZyBhdHRlbnRpb24gc3RpbGwgbGVhbnMgb24gY2hhcmFjdGVyIGJsYW1lLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyLWhhcnNoJyxcbiAgICAgICAgdGV4dDogJ1wiSSBuZXZlciBkcm9wIHRyYXlzIGxpa2UgdGhhdFx1MjAxNHlvdSBuZWVkIHRvIHN0b3AgYmVpbmcgc28gY2x1bXN5IGR1cmluZyBidXN5IHNoaWZ0cy5cIicsXG4gICAgICAgIGdyYWRlOiAnQycsXG4gICAgICAgIHBvaW50czogMzUsXG4gICAgICAgIGhlYWRsaW5lOiAnQWN0b3ItT2JzZXJ2ZXIgQmlhcyBpbiBBY3Rpb24nLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnUmVtZW1iZXI6IHlvdSBleGN1c2VkIHlvdXIgb3duIHNwaWxsIGFzIGEgY3Jvd2RlZCBjb3VudGVyIHllc3RlcmRheSEgR2l2ZSBvdGhlcnMgdGhlIHNhbWUgZmFpciBsZW5zIHlvdSBnaXZlIHlvdXJzZWxmLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdG9vbGtpdDoge1xuICAgICAgaWQ6ICd0b29sLXBlcnNwZWN0aXZlLWZsaXAnLFxuICAgICAgdGl0bGU6ICdQZXJzcGVjdGl2ZSBGbGlwIFNjcmlwdCcsXG4gICAgICBiaWFzTmFtZTogJ0FjdG9yLU9ic2VydmVyIEJpYXMnLFxuICAgICAgc2V0dGluZzogJ1dvcmtwbGFjZSAmIEFmdGVyLVNjaG9vbCBKb2JzJyxcbiAgICAgIHN1bW1hcnk6ICdBcHBseSB0aGUgc2FtZSBzaXR1YXRpb25hbCBncmFjZSB0byBjb3dvcmtlcnMgdGhhdCB5b3UgbmF0dXJhbGx5IGdpdmUgeW91cnNlbGYuJyxcbiAgICAgIHRyeVRoaXNTY3JpcHQ6XG4gICAgICAgICdcIlRoYXQgc2V0dXAgd291bGQgdHJpcCBhbnlvbmUgdXAhIExldFxcJ3MgZml4IFt0aGUgb2JzdGFjbGVdIHRvZ2V0aGVyIHNvIHRoZSBzaGlmdCBydW5zIHNtb290aGVyLlwiJyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdyb2JvdGljcy1kZWFkbGluZScsXG4gICAgY2FzZU51bWJlcjogMyxcbiAgICB0aXRsZTogJ1RoZSBNaXNzZWQgVXBsb2FkJyxcbiAgICBzZXR0aW5nTGFiZWw6ICdIb21lIFN0dWR5ICYgR3JvdXAgUm9ib3RpY3MgUHJvamVjdCcsXG4gICAgYmdLZXk6ICdiZ19zdHVkeScsXG4gICAgYmdQYXRoOiAnYXNzZXRzL2JhY2tncm91bmRzL2JnX3N0dWR5LnBuZycsXG4gICAgc3ViamVjdEtleTogJ2NoYXJfc2FtJyxcbiAgICBzdWJqZWN0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfc2FtLnBuZycsXG4gICAgc3ViamVjdE5hbWU6ICdTYW0nLFxuICAgIGhhcnNoU3BlYWtlcjogJ1RlYW1tYXRlXFwncyBUZXh0IERyYWZ0JyxcbiAgICBoYXJzaFF1b3RlOlxuICAgICAgJ1wiV2hlbiB3ZSB3b24gdGhlIHJvYm90aWNzIHF1aXogbGFzdCB3ZWVrLCBpdCB3YXMgYmVjYXVzZSBJXFwnbSBhIGdyZWF0IGxlYWRlci4gTm93IG91ciB1cGxvYWQgaXMgbGF0ZSBiZWNhdXNlIFNhbSBpcyBzZWxmaXNoIGFuZCBkaWRuXFwndCBldmVuIHRyeSFcIicsXG4gICAgY29uY2VwdDoge1xuICAgICAgYmlhc05hbWU6ICdTZWxmLVNlcnZpbmcgQmlhcycsXG4gICAgICBraWNrZXI6ICdDYXNlIDMgXHUyMDIyIE5ldyBQc3ljaG9sb2d5IENvbmNlcHQnLFxuICAgICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgICAnVGFraW5nIHBlcnNvbmFsIGNyZWRpdCBmb3Igd2lucyAoXCJJXFwnbSB0YWxlbnRlZCFcIiksIHdoaWxlIGJsYW1pbmcgb3RoZXIgcGVvcGxlXFwncyBmbGF3cyBvciBvdXRzaWRlIGZvcmNlcyB3aGVuZXZlciBzb21ldGhpbmcgZ29lcyB3cm9uZy4nLFxuICAgICAgcmVhbExpZmVFeGFtcGxlOlxuICAgICAgICAnQ2VsZWJyYXRpbmcgYSBoaWdoIHRlc3Qgc2NvcmUgYXMgXCJteSBnZW5pdXMsXCIgdGhlbiBibGFtaW5nIGEgZ3JvdXAgc2V0YmFjayBlbnRpcmVseSBvbiBhIHRlYW1tYXRlXFwncyBcImxhemluZXNzLlwiJyxcbiAgICAgIGhvd1RvU3BvdDpcbiAgICAgICAgJ1NoYXJlIGNyZWRpdCB3aGVuIHRoaW5ncyBnbyB3ZWxsLCBhbmQgbG9vayBmb3Igc2hhcmVkIHNvbHV0aW9ucyAoYW5kIGhpZGRlbiBvYnN0YWNsZXMpIHdoZW4gdGhpbmdzIGdvIHNpZGV3YXlzLicsXG4gICAgfSxcbiAgICBjbHVlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3dpZmktcm91dGVyJyxcbiAgICAgICAgc3ByaXRlS2V5OiAnY2x1ZV93aWZpX3JvdXRlcicsXG4gICAgICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9jbHVlX3dpZmlfcm91dGVyLnBuZycsXG4gICAgICAgIG5vcm1YOiAwLjQ1LFxuICAgICAgICBub3JtWTogMC42NyxcbiAgICAgICAgc2NhbGVGYWN0b3I6IDAuMTQsXG4gICAgICAgIGhhcnNoVHJhaXQ6ICdTRUxGSVNIJyxcbiAgICAgICAgaGFyc2hCbHVyYjogJ1NuYXAgbGFiZWw6IFwiU2FtIGxlZnQgdXMgaGFuZ2luZyBvbiBwdXJwb3NlLlwiJyxcbiAgICAgICAgY29udGV4dFRpdGxlOiAnSE9NRSBXSS1GSSBPVVRBR0UnLFxuICAgICAgICBjb250ZXh0RGV0YWlsOiAnU2FtXFwncyByb3V0ZXIgbG9zdCBpbnRlcm5ldCBhbGwgZXZlbmluZ1x1MjAxNHRoZSB1cGxvYWQgbGl0ZXJhbGx5IGNvdWxkIG5vdCBzZW5kLicsXG4gICAgICAgIGNoaXBMYWJlbDogJ0hvbWUgV2ktRmkgT3V0YWdlJyxcbiAgICAgICAgd2VpZ2h0OiAwLjM0LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzb3VwLXRyYXknLFxuICAgICAgICBzcHJpdGVLZXk6ICdjbHVlX3NvdXBfdHJheScsXG4gICAgICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9jbHVlX3NvdXBfdHJheS5wbmcnLFxuICAgICAgICBub3JtWDogMC43NCxcbiAgICAgICAgbm9ybVk6IDAuNjgsXG4gICAgICAgIHNjYWxlRmFjdG9yOiAwLjE0LFxuICAgICAgICBoYXJzaFRyYWl0OiAnVU5DT01NSVRURUQnLFxuICAgICAgICBoYXJzaEJsdXJiOiAnU25hcCBsYWJlbDogXCJTYW0gd2FzblxcJ3QgcHJpb3JpdGl6aW5nIHRoZSB0ZWFtLlwiJyxcbiAgICAgICAgY29udGV4dFRpdGxlOiAnQ0FSSU5HIEZPUiBTSUNLIFNJQkxJTkcnLFxuICAgICAgICBjb250ZXh0RGV0YWlsOiAnU2FtIHdhcyBtYWtpbmcgc291cCBhbmQgY2hlY2tpbmcgZmV2ZXJzIGZvciBhIHNpY2sgeW91bmdlciBzaWJsaW5nIGF0IGhvbWUuJyxcbiAgICAgICAgY2hpcExhYmVsOiAnRmFtaWx5IENhcmUgRHV0eScsXG4gICAgICAgIHdlaWdodDogMC4zMyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJvamVjdC1ub3RlYm9vaycsXG4gICAgICAgIHNwcml0ZUtleTogJ2NsdWVfbm90ZWJvb2snLFxuICAgICAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY2x1ZV9ub3RlYm9vay5wbmcnLFxuICAgICAgICBub3JtWDogMC4yOCxcbiAgICAgICAgbm9ybVk6IDAuNjQsXG4gICAgICAgIHNjYWxlRmFjdG9yOiAwLjE0LFxuICAgICAgICBoYXJzaFRyYWl0OiAnRElETlxcJ1QgVFJZJyxcbiAgICAgICAgaGFyc2hCbHVyYjogJ1NuYXAgbGFiZWw6IFwiU2FtIGRpZCB6ZXJvIHdvcmsuXCInLFxuICAgICAgICBjb250ZXh0VGl0bGU6ICdDT01QTEVURSBPRkZMSU5FIERSQUZUJyxcbiAgICAgICAgY29udGV4dERldGFpbDogJ1NhbSBmaW5pc2hlZCBldmVyeSByb2JvdGljcyBkaWFncmFtIGJ5IGhhbmQgb2ZmbGluZSBzbyB0aGUgdGVhbSB3b3VsZG5cXCd0IGZhbGwgYmVoaW5kLicsXG4gICAgICAgIGNoaXBMYWJlbDogJ0ZpbmlzaGVkIE9mZmxpbmUgRHJhZnQnLFxuICAgICAgICB3ZWlnaHQ6IDAuMzMsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZGlhbG9ndWVPcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzMtYmVzdCcsXG4gICAgICAgIHRleHQ6ICdcIlRoYW5rcyBmb3Igd29ya2luZyBvZmZsaW5lIG9uIHRob3NlIGRpYWdyYW1zIHdoaWxlIHRha2luZyBjYXJlIG9mIHlvdXIgc2libGluZywgU2FtISBTb3JyeSB5b3VyIFdpLUZpIHdlbnQgZG93blx1MjAxNEkgc2hvdWxkIGhhdmUgY2hlY2tlZCBpbiBlYXJsaWVyIHRvby4gTGV0XFwncyB1cGxvYWQgeW91ciBwYWdlcyB0b2dldGhlciBub3cuXCInLFxuICAgICAgICBncmFkZTogJ0ErJyxcbiAgICAgICAgcG9pbnRzOiAxMDAsXG4gICAgICAgIGhlYWRsaW5lOiAnQmFsYW5jZWQgTGVhZGVyc2hpcCAmIEh1bWlsaXR5IScsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdZb3UgZGlzc29sdmVkIFNlbGYtU2VydmluZyBCaWFzIGJ5IHJlY29nbml6aW5nIFNhbVxcJ3MgZWZmb3J0LCBhY2tub3dsZWRnaW5nIHRoZSBXaS1GaSBvdXRhZ2UsIGFuZCBzaGFyaW5nIHJlc3BvbnNpYmlsaXR5IGFzIGEgdGVhbS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1nb29kJyxcbiAgICAgICAgdGV4dDogJ1wiSSBzZWUgeW91ciBXaS1GaSB3YXMgb3V0IGFuZCB5b3Ugc3RpbGwgd3JvdGUgb3V0IHRoZSB3aG9sZSBkcmFmdCBieSBoYW5kISBIb3BlIHlvdXIgc2libGluZyBmZWVscyBiZXR0ZXJcdTIwMTRzZW5kIG1lIHBob3RvcyBvZiB0aGUgcGFnZXMgd2hlbiB5b3UgY2FuIGFuZCB3ZVxcJ2xsIHN1Ym1pdCB0b2dldGhlci5cIicsXG4gICAgICAgIGdyYWRlOiAnQScsXG4gICAgICAgIHBvaW50czogODUsXG4gICAgICAgIGhlYWRsaW5lOiAnV2FybSAmIFByYWN0aWNhbCEnLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnWW91IHJlcGxhY2VkIGJsYW1lIHdpdGggYXBwcmVjaWF0aW9uIGZvciBTYW1cXCdzIGVmZm9ydCBhbmQgb2ZmZXJlZCBhIHJlYWxpc3RpYyB3b3JrYXJvdW5kLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzLW9rJyxcbiAgICAgICAgdGV4dDogJ1wiT2theSwgSSBzZWUgeW91IGFjdHVhbGx5IGRpZCB0aGUgd29yayBhbmQgeW91ciBpbnRlcm5ldCBkaWVkLiBOZXh0IHRpbWUgdHJ5IHRvIHdhcm4gdXMgZWFybGllciBzbyBJIGRvblxcJ3QgaGF2ZSB0byBjYXJyeSB0aGUgdGVhbS5cIicsXG4gICAgICAgIGdyYWRlOiAnQicsXG4gICAgICAgIHBvaW50czogNjUsXG4gICAgICAgIGhlYWRsaW5lOiAnRmFpciBGYWN0cywgU2xpZ2h0IEVnbycsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdZb3UgYWNjZXB0ZWQgdGhlIHNpdHVhdGlvbmFsIGZhY3RzLCB0aG91Z2ggc2F5aW5nIFwiY2FycnkgdGhlIHRlYW1cIiBzdGlsbCBoaW50cyBhdCBTZWxmLVNlcnZpbmcgQmlhcy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMy1oYXJzaCcsXG4gICAgICAgIHRleHQ6ICdcIkkgZGlkIG15IHBhcnQgcGVyZmVjdGx5LCBzbyB0aGlzIGxhdGUgdXBsb2FkIGlzIDEwMCUgb24geW91IGZvciBiZWluZyB1bnJlbGlhYmxlLlwiJyxcbiAgICAgICAgZ3JhZGU6ICdDJyxcbiAgICAgICAgcG9pbnRzOiAzNSxcbiAgICAgICAgaGVhZGxpbmU6ICdTZWxmLVNlcnZpbmcgQmlhcyBBbGVydCcsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdDbGFpbWluZyBwZXJmZWN0aW9uIHdoaWxlIGJsYW1pbmcgYSB0ZWFtbWF0ZSBpZ25vcmVzIGJvdGggdGhlIFdpLUZpIG91dGFnZSBhbmQgU2FtXFwncyBoYXJkIHdvcmsgb2ZmbGluZS4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHRvb2xraXQ6IHtcbiAgICAgIGlkOiAndG9vbC1zaGFyZWQtb3duZXJzaGlwJyxcbiAgICAgIHRpdGxlOiAnU2hhcmVkIE93bmVyc2hpcCBSZWZyYW1lJyxcbiAgICAgIGJpYXNOYW1lOiAnU2VsZi1TZXJ2aW5nIEJpYXMnLFxuICAgICAgc2V0dGluZzogJ0dyb3VwIFByb2plY3RzICYgSG9tZScsXG4gICAgICBzdW1tYXJ5OiAnU2hhcmUgY3JlZGl0IGZvciB0ZWFtIHdpbnMsIGFuZCBpbnNwZWN0IGhpZGRlbiBiYXJyaWVycyBiZWZvcmUgYmxhbWluZyBvbmUgcGVyc29uIGZvciBhIHNldGJhY2suJyxcbiAgICAgIHRyeVRoaXNTY3JpcHQ6XG4gICAgICAgICdcIldlXFwncmUgaW4gdGhpcyB0b2dldGhlclx1MjAxNHRoYW5rcyBmb3IgdGhlIHdvcmsgeW91IHB1dCBpbi4gV2hhdCBibG9ja2VyIGdvdCBpbiB0aGUgd2F5LCBhbmQgaG93IGNhbiB3ZSBzb2x2ZSBpdD9cIicsXG4gICAgfSxcbiAgfSxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhOYW1lID1cbiAgfCAnY2xpY2snXG4gIHwgJ2NsdWUnXG4gIHwgJ2ZsaXAnXG4gIHwgJ3NjYWxlJ1xuICB8ICdncmFkZV9hJ1xuICB8ICdncmFkZV9iJ1xuICB8ICd1bmxvY2snO1xuXG5jbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdlbXBhdGh5X3NjYWxlX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV93YXJtLm1wMycsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgIGNsdWU6ICdhc3NldHMvYXVkaW8vc2Z4X2NsdWUud2F2JyxcbiAgICAgIGZsaXA6ICdhc3NldHMvYXVkaW8vc2Z4X2ZsaXAud2F2JyxcbiAgICAgIHNjYWxlOiAnYXNzZXRzL2F1ZGlvL3NmeF9zY2FsZS53YXYnLFxuICAgICAgZ3JhZGVfYTogJ2Fzc2V0cy9hdWRpby9zZnhfZ3JhZGVfYS53YXYnLFxuICAgICAgZ3JhZGVfYjogJ2Fzc2V0cy9hdWRpby9zZnhfZ3JhZGVfYi53YXYnLFxuICAgICAgdW5sb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF91bmxvY2sud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Z4KG5hbWU6IFNmeE5hbWUpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngobmFtZSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiAzMDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBnYW1lQXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgU0NFTkFSSU9TIH0gZnJvbSAnLi4vZGF0YS9zY2VuYXJpb3MnO1xuaW1wb3J0IHR5cGUgeyBDbHVlRGF0YSwgU2NlbmFyaW9EYXRhIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgQ2x1ZVZpc3VhbCB7XG4gIGRhdGE6IENsdWVEYXRhO1xuICBpbmRleDogbnVtYmVyO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICByaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGJhZGdlOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgZGlzY292ZXJlZDogYm9vbGVhbjtcbiAgcHVsc2VCb29zdDogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICBnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGJhc2VBbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNjZW5lQ2FsbGJhY2tzIHtcbiAgb25DbHVlQ2xpY2tlZDogKGNsdWVJbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblNjZW5lUmVhZHk6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBFbXBhdGh5U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNhbGxiYWNrczogU2NlbmVDYWxsYmFja3M7XG4gIHByaXZhdGUgc2NlbmFyaW9JbmRleCA9IDA7XG4gIHByaXZhdGUgYmdJbWFnZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb21pY0ZyYW1lPzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN1YmplY3RTcHJpdGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbWVkaWF0b3JTcHJpdGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc3ViamVjdFNoYWRvdz86IFBoYXNlci5HYW1lT2JqZWN0cy5FbGxpcHNlO1xuICBwcml2YXRlIG1lZGlhdG9yU2hhZG93PzogUGhhc2VyLkdhbWVPYmplY3RzLkVsbGlwc2U7XG4gIHByaXZhdGUgY2x1ZVZpc3VhbHM6IENsdWVWaXN1YWxbXSA9IFtdO1xuICBwcml2YXRlIGR1c3RNb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuXG4gIC8vIEJhbGFuY2UgU2NhbGUgRnVsY3J1bSBncmFwaGljc1xuICBwcml2YXRlIHNjYWxlQ29udGFpbmVyPzogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBzY2FsZUdmeD86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzY2FsZVN0YXR1c1RleHQ/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsZWZ0UGFuTGFiZWw/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSByaWdodFBhbkxhYmVsPzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gUGh5c2ljcyBzcHJpbmcgZm9yIEJhbGFuY2UgU2NhbGUgKC0xID0gaGVhdnkgbGVmdC9qdWRnbWVudCwgMCA9IGJhbGFuY2VkKVxuICBwcml2YXRlIHRhcmdldEJhbGFuY2UgPSAtMS4wO1xuICBwcml2YXRlIGN1cnJlbnRCYWxhbmNlID0gLTEuMDtcbiAgcHJpdmF0ZSBiYWxhbmNlVmVsb2NpdHkgPSAwO1xuICBwcml2YXRlIGNsdWVzRm91bmRDb3VudCA9IDA7XG4gIHByaXZhdGUgZGlhbG9ndWVSZXdyaXR0ZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVQbGF5ID0gZmFsc2U7XG5cbiAgLy8gQ2FjaGVkIGJhY2tncm91bmQgZGlzcGxheSBib3VuZHMgZm9yIHJlc3BvbnNpdmUgbGF5b3V0XG4gIHByaXZhdGUgYmdSZWN0ID0geyB4OiAwLCB5OiAwLCB3OiAxMjgwLCBoOiA3MjAgfTtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFNjZW5lQ2FsbGJhY2tzKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdFbXBhdGh5U2NlbmUnIH0pO1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgLy8gTG9hZCBhbGwgc2NlbmFyaW8gYmFja2dyb3VuZHMsIGNoYXJhY3RlcnMsIGFuZCBjbHVlIHByb3BzXG4gICAgZm9yIChjb25zdCBzIG9mIFNDRU5BUklPUykge1xuICAgICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cyhzLmJnS2V5KSkge1xuICAgICAgICB0aGlzLmxvYWQuaW1hZ2Uocy5iZ0tleSwgcy5iZ1BhdGgpO1xuICAgICAgfVxuICAgICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cyhzLnN1YmplY3RLZXkpKSB7XG4gICAgICAgIHRoaXMubG9hZC5pbWFnZShzLnN1YmplY3RLZXksIHMuc3ViamVjdFBhdGgpO1xuICAgICAgfVxuICAgICAgZm9yIChjb25zdCBjIG9mIHMuY2x1ZXMpIHtcbiAgICAgICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cyhjLnNwcml0ZUtleSkpIHtcbiAgICAgICAgICB0aGlzLmxvYWQuaW1hZ2UoYy5zcHJpdGVLZXksIGMuc3ByaXRlUGF0aCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnY2hhcl9tZWRpYXRvcicpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NoYXJfbWVkaWF0b3InLCAnYXNzZXRzL3Nwcml0ZXMvY2hhcl9tZWRpYXRvci5wbmcnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSA9IDA7XG4gICAgdGhpcy5jbHVlVmlzdWFscyA9IFtdO1xuICAgIHRoaXMuZHVzdE1vdGVzID0gW107XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGltYWdlXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgU0NFTkFSSU9TWzBdLmJnS2V5KS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gV2FybSBjb21pYyB2aWduZXR0ZSAvIGJvcmRlciBmcmFtZVxuICAgIHRoaXMuY29taWNGcmFtZSA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjApO1xuXG4gICAgLy8gQW1iaWVudCB3YXJtIHN1bmxpZ2h0IGR1c3QgbW90ZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE4OyBpKyspIHtcbiAgICAgIGNvbnN0IG1vdGUgPSB0aGlzLmFkZC5jaXJjbGUoXG4gICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oNjAsIDEyMjApLFxuICAgICAgICBQaGFzZXIuTWF0aC5CZXR3ZWVuKDYwLCA2MjApLFxuICAgICAgICBQaGFzZXIuTWF0aC5CZXR3ZWVuKDIsIDQpLFxuICAgICAgICAweGZlZjA4YSxcbiAgICAgICAgMC4zNVxuICAgICAgKTtcbiAgICAgIG1vdGUuc2V0RGVwdGgoMik7XG4gICAgICB0aGlzLmR1c3RNb3Rlcy5wdXNoKHtcbiAgICAgICAgZ2Z4OiBtb3RlLFxuICAgICAgICB2eDogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDYsIDE2KSxcbiAgICAgICAgdnk6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtNSwgNSksXG4gICAgICAgIGJhc2VBbHBoYTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMiwgMC40NSksXG4gICAgICAgIHBoYXNlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQ2hhcmFjdGVyIHNoYWRvd3NcbiAgICB0aGlzLnN1YmplY3RTaGFkb3cgPSB0aGlzLmFkZC5lbGxpcHNlKDAsIDAsIDEyMCwgMjYsIDB4MjQxOTE0LCAwLjI4KS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLm1lZGlhdG9yU2hhZG93ID0gdGhpcy5hZGQuZWxsaXBzZSgwLCAwLCAxMjAsIDI2LCAweDI0MTkxNCwgMC4yOCkuc2V0RGVwdGgoMyk7XG5cbiAgICAvLyBDaGFyYWN0ZXJzXG4gICAgdGhpcy5zdWJqZWN0U3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCBTQ0VOQVJJT1NbMF0uc3ViamVjdEtleSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgLnNldERlcHRoKDQpO1xuXG4gICAgdGhpcy5tZWRpYXRvclNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2NoYXJfbWVkaWF0b3InKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoNCk7XG5cbiAgICAvLyBDZW50cmFsIEJhbGFuY2UgU2NhbGUgRnVsY3J1bSBjb250YWluZXJcbiAgICB0aGlzLnNjYWxlQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDE1KTtcbiAgICB0aGlzLnNjYWxlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnNjYWxlQ29udGFpbmVyLmFkZCh0aGlzLnNjYWxlR2Z4KTtcblxuICAgIHRoaXMubGVmdFBhbkxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdKVURHTUVOVCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0JhbmdlcnMsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcjogJyM5OTFiMWInLFxuICAgICAgICBzdHJva2U6ICcjZmZmOGViJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgdGhpcy5yaWdodFBhbkxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdDT05URVhUJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQmFuZ2Vycywgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnIzBmNzY2ZScsXG4gICAgICAgIHN0cm9rZTogJyNmZmY4ZWInLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICB0aGlzLnNjYWxlU3RhdHVzVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCA2NCwgJ1RJUFBFRCBCWSBTTkFQIEpVREdNRU5UJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQmFuZ2Vycywgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTZweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZjhlYicsXG4gICAgICAgIHN0cm9rZTogJyMyNDE5MTQnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICB0aGlzLnNjYWxlQ29udGFpbmVyLmFkZChbdGhpcy5sZWZ0UGFuTGFiZWwsIHRoaXMucmlnaHRQYW5MYWJlbCwgdGhpcy5zY2FsZVN0YXR1c1RleHRdKTtcblxuICAgIC8vIExvYWQgaW5pdGlhbCBzY2VuYXJpbyB2aXN1YWxzXG4gICAgdGhpcy5sb2FkU2NlbmFyaW8oMCwgZmFsc2UpO1xuXG4gICAgLy8gUmVzcG9uc2l2ZSByZXNpemUgbGlzdGVuZXIgKGNsZWFuIHVwIG9uIHNodXRkb3duKVxuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKFBoYXNlci5TY2VuZXMuRXZlbnRzLlNIVVRET1dOLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sYXlvdXRTY2VuZSgpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU2NlbmVSZWFkeSgpO1xuICB9XG5cbiAgcHVibGljIHNldEFjdGl2ZVBsYXkoYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVQbGF5ID0gYWN0aXZlO1xuICAgIGZvciAoY29uc3QgY3Ygb2YgdGhpcy5jbHVlVmlzdWFscykge1xuICAgICAgY3YuYmFkZ2Uuc2V0VmlzaWJsZShhY3RpdmUgJiYgIWN2LmRpc2NvdmVyZWQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBsb2FkU2NlbmFyaW8oaW5kZXg6IG51bWJlciwgYW5pbWF0ZVRyYW5zaXRpb24gPSB0cnVlKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuYXJpb0luZGV4ID0gaW5kZXg7XG4gICAgY29uc3Qgc2NlbmFyaW86IFNjZW5hcmlvRGF0YSA9IFNDRU5BUklPU1tpbmRleF07XG4gICAgdGhpcy5jbHVlc0ZvdW5kQ291bnQgPSAwO1xuICAgIHRoaXMuZGlhbG9ndWVSZXdyaXR0ZW4gPSBmYWxzZTtcbiAgICB0aGlzLnRhcmdldEJhbGFuY2UgPSAtMS4wO1xuICAgIHRoaXMuY3VycmVudEJhbGFuY2UgPSAtMS4wO1xuICAgIHRoaXMuYmFsYW5jZVZlbG9jaXR5ID0gMDtcblxuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRUZXh0dXJlKHNjZW5hcmlvLmJnS2V5KTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3ViamVjdFNwcml0ZSkge1xuICAgICAgdGhpcy5zdWJqZWN0U3ByaXRlLnNldFRleHR1cmUoc2NlbmFyaW8uc3ViamVjdEtleSk7XG4gICAgfVxuXG4gICAgLy8gQ2xlYXIgb2xkIGNsdWVzXG4gICAgZm9yIChjb25zdCBjdiBvZiB0aGlzLmNsdWVWaXN1YWxzKSB7XG4gICAgICBjdi5jb250YWluZXIuZGVzdHJveSh0cnVlKTtcbiAgICB9XG4gICAgdGhpcy5jbHVlVmlzdWFscyA9IFtdO1xuXG4gICAgLy8gQ3JlYXRlIGludGVyYWN0aXZlIGNsdWVzIGZvciB0aGlzIHNjZW5hcmlvXG4gICAgc2NlbmFyaW8uY2x1ZXMuZm9yRWFjaCgoY2x1ZSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoOCk7XG4gICAgICBjb25zdCByaW5nID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIGNsdWUuc3ByaXRlS2V5KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgY29uc3QgYmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAtNDgsIGlkeCA9PT0gMCAmJiBpbmRleCA9PT0gMCA/ICdUQVAgQ0xVRSEnIDogJ0NMVUUnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0JhbmdlcnMsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgICAgY29sb3I6ICcjMjQxOTE0JyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZmVmMDhhJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDIgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDEpO1xuXG4gICAgICBjb250YWluZXIuYWRkKFtyaW5nLCBzcHJpdGUsIGJhZGdlXSk7XG5cbiAgICAgIC8vIEdlbmVyb3VzIGludGVyYWN0aXZlIGhpdCBhcmVhIGZvciBtb2JpbGUgJiBkZXNrdG9wXG4gICAgICBzcHJpdGUuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgICAgc3ByaXRlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLmFjdGl2ZVBsYXkpIHJldHVybjtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25DbHVlQ2xpY2tlZChpZHgpO1xuICAgICAgfSk7XG4gICAgICBzcHJpdGUub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuYWN0aXZlUGxheSkgcmV0dXJuO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHNwcml0ZSxcbiAgICAgICAgICBzY2FsZTogc3ByaXRlLnNjYWxlICogMS4wOCxcbiAgICAgICAgICBkdXJhdGlvbjogMTIwLFxuICAgICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgICAgc3ByaXRlLm9uKCdwb2ludGVyb3V0JywgKCkgPT4ge1xuICAgICAgICB0aGlzLmxheW91dENsdWVTY2FsZShjdik7XG4gICAgICB9KTtcblxuICAgICAgY29uc3QgY3Y6IENsdWVWaXN1YWwgPSB7XG4gICAgICAgIGRhdGE6IGNsdWUsXG4gICAgICAgIGluZGV4OiBpZHgsXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICByaW5nLFxuICAgICAgICBiYWRnZSxcbiAgICAgICAgZGlzY292ZXJlZDogZmFsc2UsXG4gICAgICAgIHB1bHNlQm9vc3Q6IDAsXG4gICAgICAgIGJhc2VZOiAwLFxuICAgICAgfTtcbiAgICAgIHRoaXMuY2x1ZVZpc3VhbHMucHVzaChjdik7XG4gICAgfSk7XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKCk7XG5cbiAgICBpZiAoYW5pbWF0ZVRyYW5zaXRpb24gJiYgdGhpcy5jYW1lcmFzLm1haW4pIHtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLmZhZGVJbigyODAsIDM2LCAyNSwgMjApO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBtYXJrQ2x1ZURpc2NvdmVyZWQoY2x1ZUluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdiA9IHRoaXMuY2x1ZVZpc3VhbHNbY2x1ZUluZGV4XTtcbiAgICBpZiAoIWN2IHx8IGN2LmRpc2NvdmVyZWQpIHJldHVybjtcbiAgICBjdi5kaXNjb3ZlcmVkID0gdHJ1ZTtcbiAgICBjdi5iYWRnZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICBjdi5yaW5nLmNsZWFyKCk7XG4gICAgY3Yuc3ByaXRlLnNldEFscGhhKDAuNTgpO1xuICAgIGN2LnNwcml0ZS5kaXNhYmxlSW50ZXJhY3RpdmUoKTtcblxuICAgIHRoaXMuY2x1ZXNGb3VuZENvdW50Kys7XG4gICAgLy8gRWFjaCBjbHVlIHNoaWZ0cyB0aGUgYmFsYW5jZSB0b3dhcmQgZXF1aWxpYnJpdW0gKC0xIC0+IC0wLjE1IGFjcm9zcyAzIGNsdWVzOyBkaWFsb2d1ZSByZXdyaXRlIGZpbmlzaGVzIHRvIDApXG4gICAgY29uc3QgY2x1ZVByb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5jbHVlc0ZvdW5kQ291bnQgLyBTQ0VOQVJJT1NbdGhpcy5zY2VuYXJpb0luZGV4XS5jbHVlcy5sZW5ndGgpO1xuICAgIHRoaXMudGFyZ2V0QmFsYW5jZSA9IC0xLjAgKyBjbHVlUHJvZ3Jlc3MgKiAwLjg1O1xuICAgIHRoaXMuYmFsYW5jZVZlbG9jaXR5ICs9IDIuMjtcblxuICAgIC8vIENlbGVicmF0b3J5IHNwYXJrbGUgYnVyc3QgKyBmbG9hdGluZyBjb21pYyBjYWxsb3V0XG4gICAgdGhpcy5zcGF3bkNsdWVCdXJzdChjdi5jb250YWluZXIueCwgY3YuY29udGFpbmVyLnksICcrQ09OVEVYVCEnKTtcblxuICAgIC8vIFN1YnRsZSBoYXBweSBib3VuY2Ugb24gY2hhcmFjdGVyc1xuICAgIGlmICh0aGlzLnN1YmplY3RTcHJpdGUpIHtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHRoaXMuc3ViamVjdFNwcml0ZSxcbiAgICAgICAgc2NhbGVZOiB0aGlzLnN1YmplY3RTcHJpdGUuc2NhbGVZICogMS4wNCxcbiAgICAgICAgZHVyYXRpb246IDE0MCxcbiAgICAgICAgeW95bzogdHJ1ZSxcbiAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcHVsc2VDbHVlSGludChjbHVlSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN2ID0gdGhpcy5jbHVlVmlzdWFsc1tjbHVlSW5kZXhdO1xuICAgIGlmICghY3YgfHwgY3YuZGlzY292ZXJlZCkgcmV0dXJuO1xuICAgIGN2LnB1bHNlQm9vc3QgPSAxLjA7XG4gICAgdGhpcy5zcGF3bkNsdWVCdXJzdChjdi5jb250YWluZXIueCwgY3YuY29udGFpbmVyLnksICdMT09LIEhFUkUhJyk7XG4gIH1cblxuICBwdWJsaWMgbWFya0RpYWxvZ3VlQmFsYW5jZWQoZ3JhZGU6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZGlhbG9ndWVSZXdyaXR0ZW4gPSB0cnVlO1xuICAgIHRoaXMudGFyZ2V0QmFsYW5jZSA9IGdyYWRlID09PSAnQycgPyAtMC4yNSA6IDAuMDtcbiAgICB0aGlzLmJhbGFuY2VWZWxvY2l0eSArPSAyLjg7XG5cbiAgICBpZiAodGhpcy5zY2FsZUNvbnRhaW5lcikge1xuICAgICAgdGhpcy5zcGF3bkNsdWVCdXJzdChcbiAgICAgICAgdGhpcy5zY2FsZUNvbnRhaW5lci54LFxuICAgICAgICB0aGlzLnNjYWxlQ29udGFpbmVyLnkgLSAxMCxcbiAgICAgICAgZ3JhZGUgPT09ICdDJyA/ICdBTE1PU1QgQkFMQU5DRUQhJyA6ICdTQ0FMRSBCQUxBTkNFRCEnXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRTY2FsZUJhbGFuY2UoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTnVtYmVyKHRoaXMuY3VycmVudEJhbGFuY2UudG9GaXhlZCgzKSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ2x1ZUJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBsYWJlbDogc3RyaW5nKTogdm9pZCB7XG4gICAgLy8gR29sZGVuIGNvbWljIHNwYXJrbGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gMTI7XG4gICAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguQmV0d2VlbigzNCwgNzIpO1xuICAgICAgY29uc3Qgc3RhciA9IHRoaXMuYWRkXG4gICAgICAgIC5jaXJjbGUoeCwgeSwgUGhhc2VyLk1hdGguQmV0d2Vlbig0LCA3KSwgaSAlIDIgPT09IDAgPyAweGZkZTA0NyA6IDB4MTRiOGE2LCAxKVxuICAgICAgICAuc2V0RGVwdGgoMjUpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogc3RhcixcbiAgICAgICAgeDogeCArIE1hdGguY29zKGFuZ2xlKSAqIGRpc3QsXG4gICAgICAgIHk6IHkgKyBNYXRoLnNpbihhbmdsZSkgKiBkaXN0LFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgc2NhbGU6IDAuMixcbiAgICAgICAgZHVyYXRpb246IDUyMCxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBzdGFyLmRlc3Ryb3koKSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IHBvcCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5IC0gMTYsIGxhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdCYW5nZXJzLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyNnB4JyxcbiAgICAgICAgY29sb3I6ICcjZmRlMDQ3JyxcbiAgICAgICAgc3Ryb2tlOiAnIzI0MTkxNCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDI2KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBwb3AsXG4gICAgICB5OiB5IC0gNzgsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIHNjYWxlOiAxLjE1LFxuICAgICAgZHVyYXRpb246IDkwMCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHBvcC5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmxheW91dFNjZW5lKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dENsdWVTY2FsZShjdjogQ2x1ZVZpc3VhbCk6IHZvaWQge1xuICAgIGNvbnN0IHRleCA9IHRoaXMudGV4dHVyZXMuZ2V0KGN2LmRhdGEuc3ByaXRlS2V5KS5nZXRTb3VyY2VJbWFnZSgpIGFzIEhUTUxJbWFnZUVsZW1lbnQgfCB1bmRlZmluZWQ7XG4gICAgY29uc3QgdGV4SCA9IHRleD8uaGVpZ2h0IHx8IDI1NjtcbiAgICBjb25zdCB0YXJnZXRIID0gTWF0aC5tYXgoNTQsIE1hdGgubWluKDExMCwgdGhpcy5iZ1JlY3QuaCAqIGN2LmRhdGEuc2NhbGVGYWN0b3IpKTtcbiAgICBjb25zdCBzY2FsZSA9IHRhcmdldEggLyB0ZXhIO1xuICAgIGN2LnNwcml0ZS5zZXRTY2FsZShzY2FsZSk7XG4gICAgY3YuYmFkZ2Uuc2V0UG9zaXRpb24oMCwgLXRhcmdldEggKiAwLjU1IC0gNCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBpZiAodyA8PSAwIHx8IGggPD0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGggPiB3ICogMS4wNTtcbiAgICBjb25zdCBpc1Nob3J0ID0gaCA8IDQ2MDtcblxuICAgIC8vIENvdmVyLWZpdCBiYWNrZ3JvdW5kXG4gICAgaWYgKHRoaXMuYmdJbWFnZSkge1xuICAgICAgY29uc3QgdGV4ID0gdGhpcy5iZ0ltYWdlLnRleHR1cmUuZ2V0U291cmNlSW1hZ2UoKSBhcyBIVE1MSW1hZ2VFbGVtZW50IHwgdW5kZWZpbmVkO1xuICAgICAgY29uc3QgdGV4VyA9IHRleD8ud2lkdGggfHwgMjA0ODtcbiAgICAgIGNvbnN0IHRleEggPSB0ZXg/LmhlaWdodCB8fCAxMDI0O1xuICAgICAgY29uc3QgY292ZXJTY2FsZSA9IE1hdGgubWF4KHcgLyB0ZXhXLCBoIC8gdGV4SCk7XG4gICAgICBjb25zdCBkaXNwVyA9IHRleFcgKiBjb3ZlclNjYWxlO1xuICAgICAgY29uc3QgZGlzcEggPSB0ZXhIICogY292ZXJTY2FsZTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpO1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldERpc3BsYXlTaXplKGRpc3BXLCBkaXNwSCk7XG4gICAgICB0aGlzLmJnUmVjdCA9IHtcbiAgICAgICAgeDogKHcgLSBkaXNwVykgLyAyLFxuICAgICAgICB5OiAoaCAtIGRpc3BIKSAvIDIsXG4gICAgICAgIHc6IGRpc3BXLFxuICAgICAgICBoOiBkaXNwSCxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgLy8gQ29taWMgYm9yZGVyIGZyYW1lIGFyb3VuZCB2aWV3cG9ydFxuICAgIGlmICh0aGlzLmNvbWljRnJhbWUpIHtcbiAgICAgIHRoaXMuY29taWNGcmFtZS5jbGVhcigpO1xuICAgICAgdGhpcy5jb21pY0ZyYW1lLmxpbmVTdHlsZSg4LCAweDI0MTkxNCwgMSk7XG4gICAgICB0aGlzLmNvbWljRnJhbWUuc3Ryb2tlUmVjdCg0LCA0LCB3IC0gOCwgaCAtIDgpO1xuICAgIH1cblxuICAgIC8vIEdyb3VuZCBsaW5lIHNpdHMgYWJvdmUgdGhlIGJvdHRvbSBmbGlwLWNhcmQgdHJheVxuICAgIGNvbnN0IGJvdHRvbVJlc2VydmUgPSBpc1BvcnRyYWl0ID8gTWF0aC5taW4oMjcwLCBoICogMC4zNCkgOiBpc1Nob3J0ID8gMTA1IDogMTQ4O1xuICAgIGNvbnN0IGdyb3VuZFkgPSBoIC0gYm90dG9tUmVzZXJ2ZTtcbiAgICBjb25zdCBjaGFyVGFyZ2V0SCA9IE1hdGgubWF4KDEzNSwgTWF0aC5taW4oMzEwLCAoaCAtIGJvdHRvbVJlc2VydmUpICogKGlzUG9ydHJhaXQgPyAwLjQyIDogMC41NikpKTtcblxuICAgIGNvbnN0IGxlZnRDaGFyWCA9IGlzUG9ydHJhaXQgPyB3ICogMC4xOCA6IHcgKiAwLjE1O1xuICAgIGNvbnN0IHJpZ2h0Q2hhclggPSBpc1BvcnRyYWl0ID8gdyAqIDAuODIgOiB3ICogMC44NTtcblxuICAgIGlmICh0aGlzLnN1YmplY3RTcHJpdGUpIHtcbiAgICAgIGNvbnN0IHNjYWxlID0gY2hhclRhcmdldEggLyA1MTI7XG4gICAgICB0aGlzLnN1YmplY3RTcHJpdGUuc2V0U2NhbGUoc2NhbGUpLnNldFBvc2l0aW9uKGxlZnRDaGFyWCwgZ3JvdW5kWSk7XG4gICAgICB0aGlzLnN1YmplY3RTaGFkb3c/LnNldFBvc2l0aW9uKGxlZnRDaGFyWCwgZ3JvdW5kWSAtIDQpLnNldERpc3BsYXlTaXplKGNoYXJUYXJnZXRIICogMC40MiwgMTgpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLm1lZGlhdG9yU3ByaXRlKSB7XG4gICAgICBjb25zdCBzY2FsZSA9IGNoYXJUYXJnZXRIIC8gNTEyO1xuICAgICAgdGhpcy5tZWRpYXRvclNwcml0ZS5zZXRTY2FsZShzY2FsZSkuc2V0UG9zaXRpb24ocmlnaHRDaGFyWCwgZ3JvdW5kWSk7XG4gICAgICB0aGlzLm1lZGlhdG9yU2hhZG93Py5zZXRQb3NpdGlvbihyaWdodENoYXJYLCBncm91bmRZIC0gNCkuc2V0RGlzcGxheVNpemUoY2hhclRhcmdldEggKiAwLjQyLCAxOCk7XG4gICAgfVxuXG4gICAgLy8gUG9zaXRpb24gY2VudHJhbCBCYWxhbmNlIFNjYWxlIEZ1bGNydW0gY2xlYW5seSBiZWxvdyB0aGUgdG9wIEhVRCArIHF1b3RlIGJhbm5lclxuICAgIGlmICh0aGlzLnNjYWxlQ29udGFpbmVyKSB7XG4gICAgICBjb25zdCB0b3BTYWZlID0gaXNTaG9ydCA/IDEzMiA6IGlzUG9ydHJhaXQgPyAyMzIgOiAyMzQ7XG4gICAgICBjb25zdCBzY2FsZVkgPSBNYXRoLm1pbihncm91bmRZIC0gMTQ1LCBNYXRoLm1heCh0b3BTYWZlLCBoICogMC4zNCkpO1xuICAgICAgY29uc3Qgc2NhbGVab29tID0gaXNTaG9ydCA/IDAuNjYgOiBpc1BvcnRyYWl0ID8gMC43OCA6IE1hdGgubWluKDEuMCwgTWF0aC5tYXgoMC44NCwgdyAvIDEyODApKTtcbiAgICAgIHRoaXMuc2NhbGVDb250YWluZXIuc2V0UG9zaXRpb24odyAvIDIsIHNjYWxlWSkuc2V0U2NhbGUoc2NhbGVab29tKTtcbiAgICB9XG5cbiAgICAvLyBQb3NpdGlvbiBjbHVlcyB3aXRoaW4gdGhlIHZpc2libGUgbG93ZXItbWlkZGxlIHBsYXkgYXJlYSBiZWxvdyB0aGUgZnVsY3J1bVxuICAgIGNvbnN0IHBsYXlMZWZ0ID0gdyAqIChpc1BvcnRyYWl0ID8gMC4yNSA6IDAuMjUpO1xuICAgIGNvbnN0IHBsYXlSaWdodCA9IHcgKiAoaXNQb3J0cmFpdCA/IDAuNzUgOiAwLjc1KTtcbiAgICBjb25zdCBwbGF5VG9wID0gaXNTaG9ydCA/IGdyb3VuZFkgLSA3NSA6IE1hdGgubWF4KGlzUG9ydHJhaXQgPyAzMzAgOiAzNDUsIGdyb3VuZFkgLSBjaGFyVGFyZ2V0SCAqIDAuNjUpO1xuICAgIGNvbnN0IHBsYXlCb3R0b20gPSBncm91bmRZIC0gMjY7XG5cbiAgICB0aGlzLmNsdWVWaXN1YWxzLmZvckVhY2goKGN2KSA9PiB7XG4gICAgICAvLyBSZW1hcCBub3JtYWxpemVkIGNvb3JkaW5hdGVzIGludG8gdGhlIHNhZmUgdmlzaWJsZSBwbGF5IHpvbmVcbiAgICAgIGNvbnN0IHRYID0gUGhhc2VyLk1hdGguQ2xhbXAoKGN2LmRhdGEubm9ybVggLSAwLjIyKSAvIDAuNTgsIDAsIDEpO1xuICAgICAgY29uc3QgdFkgPSBQaGFzZXIuTWF0aC5DbGFtcCgoY3YuZGF0YS5ub3JtWSAtIDAuNDUpIC8gMC4zMiwgMCwgMSk7XG4gICAgICBjb25zdCBjeCA9IFBoYXNlci5NYXRoLkxpbmVhcihwbGF5TGVmdCwgcGxheVJpZ2h0LCB0WCk7XG4gICAgICBjb25zdCBjeSA9IFBoYXNlci5NYXRoLkxpbmVhcihwbGF5VG9wLCBwbGF5Qm90dG9tLCB0WSk7XG4gICAgICBjdi5iYXNlWSA9IGN5O1xuICAgICAgY3YuY29udGFpbmVyLnNldFBvc2l0aW9uKGN4LCBjeSk7XG4gICAgICB0aGlzLmxheW91dENsdWVTY2FsZShjdik7XG4gICAgICBjdi5iYWRnZS5zZXRWaXNpYmxlKHRoaXMuYWN0aXZlUGxheSAmJiAhY3YuZGlzY292ZXJlZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmRyYXdCYWxhbmNlU2NhbGUoKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KSk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcblxuICAgIC8vIFNwcmluZyBwaHlzaWNzIGZvciB0aGUgQmFsYW5jZSBTY2FsZSBGdWxjcnVtXG4gICAgY29uc3Qgc3RpZmZuZXNzID0gMjQ7XG4gICAgY29uc3QgZGFtcGluZyA9IDUuNTtcbiAgICBjb25zdCBmb3JjZSA9ICh0aGlzLnRhcmdldEJhbGFuY2UgLSB0aGlzLmN1cnJlbnRCYWxhbmNlKSAqIHN0aWZmbmVzcztcbiAgICB0aGlzLmJhbGFuY2VWZWxvY2l0eSArPSAoZm9yY2UgLSB0aGlzLmJhbGFuY2VWZWxvY2l0eSAqIGRhbXBpbmcpICogZHQ7XG4gICAgdGhpcy5jdXJyZW50QmFsYW5jZSArPSB0aGlzLmJhbGFuY2VWZWxvY2l0eSAqIGR0O1xuICAgIGlmIChNYXRoLmFicyh0aGlzLnRhcmdldEJhbGFuY2UgLSB0aGlzLmN1cnJlbnRCYWxhbmNlKSA8IDAuMDAxICYmIE1hdGguYWJzKHRoaXMuYmFsYW5jZVZlbG9jaXR5KSA8IDAuMDAxKSB7XG4gICAgICB0aGlzLmN1cnJlbnRCYWxhbmNlID0gdGhpcy50YXJnZXRCYWxhbmNlO1xuICAgICAgdGhpcy5iYWxhbmNlVmVsb2NpdHkgPSAwO1xuICAgIH1cblxuICAgIC8vIEdlbnRsZSBicmVhdGhpbmcgaWRsZSBvbiBjaGFyYWN0ZXJzXG4gICAgaWYgKHRoaXMuc3ViamVjdFNwcml0ZSkge1xuICAgICAgY29uc3QgYnJlYXRoZSA9IDEgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjQpICogMC4wMTI7XG4gICAgICB0aGlzLnN1YmplY3RTcHJpdGUuc2V0U2NhbGUodGhpcy5zdWJqZWN0U3ByaXRlLnNjYWxlWCwgTWF0aC5hYnModGhpcy5zdWJqZWN0U3ByaXRlLnNjYWxlWCkgKiBicmVhdGhlKTtcbiAgICB9XG4gICAgaWYgKHRoaXMubWVkaWF0b3JTcHJpdGUpIHtcbiAgICAgIGNvbnN0IGJyZWF0aGUgPSAxICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMi4xICsgMS4yKSAqIDAuMDEyO1xuICAgICAgdGhpcy5tZWRpYXRvclNwcml0ZS5zZXRTY2FsZSh0aGlzLm1lZGlhdG9yU3ByaXRlLnNjYWxlWCwgTWF0aC5hYnModGhpcy5tZWRpYXRvclNwcml0ZS5zY2FsZVgpICogYnJlYXRoZSk7XG4gICAgfVxuXG4gICAgLy8gRmxvYXRpbmcgZHVzdCBtb3Rlc1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoIHx8IDEyODA7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0IHx8IDcyMDtcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5kdXN0TW90ZXMpIHtcbiAgICAgIG0uZ2Z4LnggKz0gbS52eCAqIGR0O1xuICAgICAgbS5nZngueSArPSAobS52eSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDEuNCArIG0ucGhhc2UpICogNCkgKiBkdDtcbiAgICAgIG0uZ2Z4LmFscGhhID0gbS5iYXNlQWxwaGEgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjAgKyBtLnBoYXNlKSAqIDAuMTI7XG4gICAgICBpZiAobS5nZngueCA+IHcgKyAxMCkgbS5nZngueCA9IC0xMDtcbiAgICAgIGlmIChtLmdmeC55IDwgMjApIG0uZ2Z4LnkgPSBoIC0gMTIwO1xuICAgICAgaWYgKG0uZ2Z4LnkgPiBoIC0gMTAwKSBtLmdmeC55ID0gMzA7XG4gICAgfVxuXG4gICAgLy8gUHVsc2luZyBnbG93IHJpbmdzICYgZ2VudGxlIGJvYiBvbiB1bmRpc2NvdmVyZWQgY2x1ZXNcbiAgICBmb3IgKGNvbnN0IGN2IG9mIHRoaXMuY2x1ZVZpc3VhbHMpIHtcbiAgICAgIGlmICghY3YuZGlzY292ZXJlZCkge1xuICAgICAgICBjdi5wdWxzZUJvb3N0ID0gTWF0aC5tYXgoMCwgY3YucHVsc2VCb29zdCAtIGR0ICogMS40KTtcbiAgICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMy4xICsgY3YuaW5kZXggKiAxLjcpICogNTtcbiAgICAgICAgY3YuY29udGFpbmVyLnkgPSBjdi5iYXNlWSArIGJvYjtcblxuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDQuMiArIGN2LmluZGV4KTtcbiAgICAgICAgY29uc3QgcmFkaXVzID0gMzYgKyBwdWxzZSAqIDEyICsgY3YucHVsc2VCb29zdCAqIDIwO1xuICAgICAgICBjdi5yaW5nLmNsZWFyKCk7XG4gICAgICAgIGN2LnJpbmcuZmlsbFN0eWxlKDB4ZmRlMDQ3LCAwLjE2ICsgcHVsc2UgKiAwLjE0ICsgY3YucHVsc2VCb29zdCAqIDAuMjUpO1xuICAgICAgICBjdi5yaW5nLmZpbGxDaXJjbGUoMCwgMCwgcmFkaXVzKTtcbiAgICAgICAgY3YucmluZy5saW5lU3R5bGUoMywgMHhmNTllMGIsIDAuNzUgKyBwdWxzZSAqIDAuMjUpO1xuICAgICAgICBjdi5yaW5nLnN0cm9rZUNpcmNsZSgwLCAwLCByYWRpdXMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZHJhd0JhbGFuY2VTY2FsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFsYW5jZVNjYWxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnNjYWxlR2Z4O1xuICAgIGlmICghZykgcmV0dXJuO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IGJhbGFuY2VkID0gTWF0aC5hYnModGhpcy5jdXJyZW50QmFsYW5jZSkgPCAwLjA4ICYmIHRoaXMuZGlhbG9ndWVSZXdyaXR0ZW47XG4gICAgY29uc3QgdGlsdFJhZCA9IHRoaXMuY3VycmVudEJhbGFuY2UgKiAwLjMyOyAvLyAtMC4zMiByYWQgPSBsZWZ0IHNpZGUgaGVhdnkvZG93blxuXG4gICAgLy8gQmFja2luZyBjb21pYyBtZWRhbGxpb24gcGxhdGUgZm9yIGhpZ2ggY29udHJhc3Qgb3ZlciBhbnkgYmFja2dyb3VuZFxuICAgIGcuZmlsbFN0eWxlKDB4MjQxOTE0LCAwLjQyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtMTU4LCAtNTYsIDMxNiwgMTMyLCAyMik7XG4gICAgZy5saW5lU3R5bGUoMywgYmFsYW5jZWQgPyAweGZkZTA0NyA6IDB4MjQxOTE0LCAwLjkpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoLTE1OCwgLTU2LCAzMTYsIDEzMiwgMjIpO1xuXG4gICAgLy8gR29sZGVuIGF1cmEgd2hlbiBiYWxhbmNlZFxuICAgIGlmIChiYWxhbmNlZCkge1xuICAgICAgY29uc3QgZ2xvd0FscGhhID0gMC4xOCArIDAuMSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDQuNSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZkZTA0NywgZ2xvd0FscGhhKTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KC0xNTQsIC01MiwgMzA4LCAxMjQsIDE4KTtcbiAgICB9XG5cbiAgICAvLyBQZWRlc3RhbCBiYXNlICYgY2VudGVyIHBpbGxhclxuICAgIGcuZmlsbFN0eWxlKDB4YjQ1MzA5LCAxKTtcbiAgICBnLmxpbmVTdHlsZSgzLCAweDI0MTkxNCwgMSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoLTQ0LCAyOCwgODgsIDE0LCA2KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KC00NCwgMjgsIDg4LCAxNCwgNik7XG5cbiAgICBnLmZpbGxTdHlsZSgweGQ5NzcwNiwgMSk7XG4gICAgZy5maWxsUmVjdCgtNiwgLTI0LCAxMiwgNTQpO1xuICAgIGcuc3Ryb2tlUmVjdCgtNiwgLTI0LCAxMiwgNTQpO1xuXG4gICAgLy8gRnVsY3J1bSB0cmlhbmdsZVxuICAgIGcuZmlsbFN0eWxlKDB4ZjU5ZTBiLCAxKTtcbiAgICBnLmZpbGxUcmlhbmdsZSgwLCAtMzQsIC0xNCwgLTE0LCAxNCwgLTE0KTtcbiAgICBnLnN0cm9rZVRyaWFuZ2xlKDAsIC0zNCwgLTE0LCAtMTQsIDE0LCAtMTQpO1xuXG4gICAgLy8gUm90YXRpbmcgYmVhbSBlbmRwb2ludHNcbiAgICBjb25zdCBoYWxmQmVhbSA9IDEwNDtcbiAgICBjb25zdCBjb3MgPSBNYXRoLmNvcyh0aWx0UmFkKTtcbiAgICBjb25zdCBzaW4gPSBNYXRoLnNpbih0aWx0UmFkKTtcbiAgICBjb25zdCBsZWZ0WCA9IC1oYWxmQmVhbSAqIGNvcztcbiAgICBjb25zdCBsZWZ0WSA9IC0yOCAtIGhhbGZCZWFtICogc2luO1xuICAgIGNvbnN0IHJpZ2h0WCA9IGhhbGZCZWFtICogY29zO1xuICAgIGNvbnN0IHJpZ2h0WSA9IC0yOCArIGhhbGZCZWFtICogc2luO1xuXG4gICAgLy8gQmVhbSBiYXJcbiAgICBnLmxpbmVTdHlsZSg5LCAweDI0MTkxNCwgMSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhsZWZ0WCwgbGVmdFkpO1xuICAgIGcubGluZVRvKHJpZ2h0WCwgcmlnaHRZKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIGcubGluZVN0eWxlKDUsIGJhbGFuY2VkID8gMHhmZGUwNDcgOiAweGZiYmYyNCwgMSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhsZWZ0WCwgbGVmdFkpO1xuICAgIGcubGluZVRvKHJpZ2h0WCwgcmlnaHRZKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIENlbnRlciBwaXZvdCBwaW5cbiAgICBnLmZpbGxTdHlsZSgweGZmZjhlYiwgMSk7XG4gICAgZy5saW5lU3R5bGUoMywgMHgyNDE5MTQsIDEpO1xuICAgIGcuZmlsbENpcmNsZSgwLCAtMjgsIDcpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKDAsIC0yOCwgNyk7XG5cbiAgICAvLyBIYW5naW5nIHBhbnNcbiAgICBjb25zdCBjaGFpbkxlbiA9IDM2O1xuICAgIGNvbnN0IGxlZnRQYW5ZID0gbGVmdFkgKyBjaGFpbkxlbjtcbiAgICBjb25zdCByaWdodFBhblkgPSByaWdodFkgKyBjaGFpbkxlbjtcblxuICAgIC8vIExlZnQgY2hhaW5zICYgcGFuIChDaGFyYWN0ZXIgSnVkZ21lbnRzKVxuICAgIGcubGluZVN0eWxlKDIsIDB4ZmZmOGViLCAwLjkpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8obGVmdFgsIGxlZnRZKTtcbiAgICBnLmxpbmVUbyhsZWZ0WCAtIDI0LCBsZWZ0UGFuWSk7XG4gICAgZy5tb3ZlVG8obGVmdFgsIGxlZnRZKTtcbiAgICBnLmxpbmVUbyhsZWZ0WCArIDI0LCBsZWZ0UGFuWSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICBnLmZpbGxTdHlsZSgweGZlY2FjYSwgMSk7XG4gICAgZy5saW5lU3R5bGUoMywgMHgyNDE5MTQsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGxlZnRYIC0gMzAsIGxlZnRQYW5ZLCA2MCwgMTEsIDUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QobGVmdFggLSAzMCwgbGVmdFBhblksIDYwLCAxMSwgNSk7XG5cbiAgICAvLyBSZW1haW5pbmcgaGFyc2gganVkZ21lbnQgd2VpZ2h0cyBvbiBsZWZ0IHBhblxuICAgIGNvbnN0IHJlbWFpbmluZ0p1ZGdtZW50cyA9IE1hdGgubWF4KDAsIDMgLSB0aGlzLmNsdWVzRm91bmRDb3VudCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCByZW1haW5pbmdKdWRnbWVudHM7IGkrKykge1xuICAgICAgY29uc3QgYnggPSBsZWZ0WCAtIDE2ICsgaSAqIDE2O1xuICAgICAgZy5maWxsU3R5bGUoMHhiOTFjMWMsIDEpO1xuICAgICAgZy5saW5lU3R5bGUoMiwgMHgyNDE5MTQsIDEpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoYnggLSA2LCBsZWZ0UGFuWSAtIDEyLCAxMiwgMTIsIDIpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChieCAtIDYsIGxlZnRQYW5ZIC0gMTIsIDEyLCAxMiwgMik7XG4gICAgfVxuXG4gICAgLy8gUmlnaHQgY2hhaW5zICYgcGFuIChTaXR1YXRpb25hbCBDb250ZXh0KVxuICAgIGcubGluZVN0eWxlKDIsIDB4ZmZmOGViLCAwLjkpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8ocmlnaHRYLCByaWdodFkpO1xuICAgIGcubGluZVRvKHJpZ2h0WCAtIDI0LCByaWdodFBhblkpO1xuICAgIGcubW92ZVRvKHJpZ2h0WCwgcmlnaHRZKTtcbiAgICBnLmxpbmVUbyhyaWdodFggKyAyNCwgcmlnaHRQYW5ZKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIGcuZmlsbFN0eWxlKDB4ZmVmMDhhLCAxKTtcbiAgICBnLmxpbmVTdHlsZSgzLCAweDI0MTkxNCwgMSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QocmlnaHRYIC0gMzAsIHJpZ2h0UGFuWSwgNjAsIDExLCA1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHJpZ2h0WCAtIDMwLCByaWdodFBhblksIDYwLCAxMSwgNSk7XG5cbiAgICAvLyBHbG93aW5nIHNpdHVhdGlvbmFsIGNvbnRleHQgb3JicyBvbiByaWdodCBwYW5cbiAgICBjb25zdCBjb250ZXh0T3JicyA9IHRoaXMuY2x1ZXNGb3VuZENvdW50ICsgKHRoaXMuZGlhbG9ndWVSZXdyaXR0ZW4gPyAxIDogMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNYXRoLm1pbig0LCBjb250ZXh0T3Jicyk7IGkrKykge1xuICAgICAgY29uc3Qgb3ggPSByaWdodFggLSAxOCArIGkgKiAxMjtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MTRiOGE2LCAxKTtcbiAgICAgIGcubGluZVN0eWxlKDIsIDB4MjQxOTE0LCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZShveCwgcmlnaHRQYW5ZIC0gNywgNik7XG4gICAgICBnLnN0cm9rZUNpcmNsZShveCwgcmlnaHRQYW5ZIC0gNywgNik7XG4gICAgfVxuXG4gICAgLy8gUG9zaXRpb24gbGFiZWxzIGFib3ZlL2JlbG93IHBhbnNcbiAgICB0aGlzLmxlZnRQYW5MYWJlbD8uc2V0UG9zaXRpb24obGVmdFgsIGxlZnRQYW5ZICsgMjIpO1xuICAgIHRoaXMucmlnaHRQYW5MYWJlbD8uc2V0UG9zaXRpb24ocmlnaHRYLCByaWdodFBhblkgKyAyMik7XG5cbiAgICBpZiAodGhpcy5zY2FsZVN0YXR1c1RleHQpIHtcbiAgICAgIGlmIChiYWxhbmNlZCkge1xuICAgICAgICB0aGlzLnNjYWxlU3RhdHVzVGV4dC5zZXRUZXh0KCdFTVBBVEhZIEJBTEFOQ0VEIScpO1xuICAgICAgICB0aGlzLnNjYWxlU3RhdHVzVGV4dC5zZXRDb2xvcignI2ZkZTA0NycpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmNsdWVzRm91bmRDb3VudCA9PT0gMCkge1xuICAgICAgICB0aGlzLnNjYWxlU3RhdHVzVGV4dC5zZXRUZXh0KCdIRUFWWSBPTiBTTkFQIEpVREdNRU5UJyk7XG4gICAgICAgIHRoaXMuc2NhbGVTdGF0dXNUZXh0LnNldENvbG9yKCcjZmNhNWE1Jyk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuY2x1ZXNGb3VuZENvdW50IDwgMykge1xuICAgICAgICB0aGlzLnNjYWxlU3RhdHVzVGV4dC5zZXRUZXh0KGBDT05URVhUIEZPVU5EOiAke3RoaXMuY2x1ZXNGb3VuZENvdW50fS8zYCk7XG4gICAgICAgIHRoaXMuc2NhbGVTdGF0dXNUZXh0LnNldENvbG9yKCcjZmVmMDhhJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNjYWxlU3RhdHVzVGV4dC5zZXRUZXh0KCdSRUFEWSBUTyBSRVdSSVRFIERJQUxPR1VFIScpO1xuICAgICAgICB0aGlzLnNjYWxlU3RhdHVzVGV4dC5zZXRDb2xvcignIzVlZWFkNCcpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBTQ0VOQVJJT1MgfSBmcm9tICcuLi9kYXRhL3NjZW5hcmlvcyc7XG5pbXBvcnQgdHlwZSB7IERpYWxvZ3VlT3B0aW9uLCBNZWRpYXRpb25Mb2dFbnRyeSwgU2NlbmFyaW9EYXRhIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJRXZlbnRzIHtcbiAgc3RhcnQ6IFtdO1xuICBjYXJkSGludDogW2NsdWVJbmRleDogbnVtYmVyXTtcbiAgb3BlblJld3JpdGVyOiBbXTtcbiAgc2VsZWN0RGlhbG9ndWU6IFtvcHRpb25JbmRleDogbnVtYmVyXTtcbiAgbmV4dFNjZW5hcmlvOiBbXTtcbiAgdG9nZ2xlTXV0ZTogW107XG4gIHBsYXlBZ2FpbjogW107XG4gIHVpQ2xpY2s6IFtdO1xufVxuXG5leHBvcnQgY2xhc3MgT3ZlcmxheVVJIGV4dGVuZHMgRXZlbnRFbWl0dGVyPFVJRXZlbnRzPiB7XG4gIHByaXZhdGUgdWlPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgdGl0bGVTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc2NyZWVuJykhO1xuICBwcml2YXRlIHRvcEh1ZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3AtaHVkJykhO1xuICBwcml2YXRlIGJvdHRvbVRyYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm90dG9tLXRyYXknKSE7XG4gIHByaXZhdGUgY2FyZHNHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmRzLWdyaWQnKSE7XG4gIHByaXZhdGUgc25hcEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbmFwLXF1b3RlLWJhbm5lcicpITtcbiAgcHJpdmF0ZSBxdW90ZUJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3F1b3RlLWJhZGdlJykhO1xuICBwcml2YXRlIHF1b3RlVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdxdW90ZS10ZXh0JykhO1xuICBwcml2YXRlIHR1dG9yaWFsSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1oaW50LXBpbGwnKSE7XG5cbiAgcHJpdmF0ZSBodWRTY2VuYXJpb0xhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY2VuYXJpby1sYWJlbCcpITtcbiAgcHJpdmF0ZSBodWRCaWFzTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmlhcy1uYW1lJykhO1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSBodWRUb29sa2l0Q291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvb2xraXQtY291bnQnKSE7XG4gIHByaXZhdGUgbXV0ZUxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ211dGUtbGFiZWwnKSE7XG5cbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXdyaXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXdyaXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ29uY2VwdEhlbHAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtaGVscCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blRvb2xraXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRvb2xraXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgLy8gQ29uY2VwdCBXaXphcmQgTW9kYWxcbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBjb25jZXB0S2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQta2lja2VyJykhO1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpdGxlJykhO1xuICBwcml2YXRlIGNvbmNlcHREZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtZGVzYycpITtcbiAgcHJpdmF0ZSBjb25jZXB0UGxhaW5Cb3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1wbGFpbi1ib3gnKSE7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwc0JveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1zdGVwcy1ib3gnKSE7XG4gIHByaXZhdGUgYnRuQ29uY2VwdENsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgLy8gRGlhbG9ndWUgUmV3cml0ZXIgTW9kYWxcbiAgcHJpdmF0ZSByZXdyaXRlTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmV3cml0ZS1tb2RhbCcpITtcbiAgcHJpdmF0ZSByZXdyaXRlSGFyc2hRdW90ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXdyaXRlLWhhcnNoLXF1b3RlJykhO1xuICBwcml2YXRlIHJld3JpdGVDb250ZXh0Q2hpcHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmV3cml0ZS1jb250ZXh0LWNoaXBzJykhO1xuICBwcml2YXRlIGRpYWxvZ3VlT3B0aW9uc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RpYWxvZ3VlLW9wdGlvbnMnKSE7XG4gIHByaXZhdGUgZ3JhZGVSZXN1bHRCb3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3JhZGUtcmVzdWx0LWJveCcpITtcbiAgcHJpdmF0ZSBncmFkZVN0YW1wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dyYWRlLXN0YW1wJykhO1xuICBwcml2YXRlIGdyYWRlSGVhZGxpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3JhZGUtaGVhZGxpbmUnKSE7XG4gIHByaXZhdGUgZ3JhZGVGZWVkYmFjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdncmFkZS1mZWVkYmFjaycpITtcbiAgcHJpdmF0ZSBidG5SZXdyaXRlQmFjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmV3cml0ZS1iYWNrJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmV3cml0ZU5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJld3JpdGUtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIFRvb2xraXQgJiBMb2cgTW9kYWxcbiAgcHJpdmF0ZSB0b29sa2l0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbGtpdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSB0b29sa2l0TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sa2l0LWxpc3QnKSE7XG4gIHByaXZhdGUgbWVkaWF0aW9uTG9nTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZWRpYXRpb24tbG9nLWxpc3QnKSE7XG4gIHByaXZhdGUgYnRuVG9vbGtpdENsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b29sa2l0LWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgLy8gU3VtbWFyeSBNb2RhbFxuICBwcml2YXRlIHN1bW1hcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIHN1bW1hcnlEZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktZGVzYycpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5R3JhZGVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktZ3JhZGVzJykhO1xuICBwcml2YXRlIGJ0blN1bW1hcnlUb29sa2l0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdW1tYXJ5LXRvb2xraXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QbGF5QWdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGN1cnJlbnRTY2VuYXJpbzogU2NlbmFyaW9EYXRhID0gU0NFTkFSSU9TWzBdO1xuICBwcml2YXRlIGNhcmRFbGVtZW50czogSFRNTEVsZW1lbnRbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgnc3RhcnQnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmV3cml0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWlDbGljaycpO1xuICAgICAgdGhpcy5lbWl0KCdvcGVuUmV3cml0ZXInKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29uY2VwdEhlbHAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVtaXQoJ3VpQ2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd0NvbmNlcHRXaXphcmQodGhpcy5jdXJyZW50U2NlbmFyaW8sIGZhbHNlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29uY2VwdENsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3luY01vZGFsU3RhdGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmV3cml0ZUJhY2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVtaXQoJ3VpQ2xpY2snKTtcbiAgICAgIHRoaXMucmV3cml0ZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zeW5jTW9kYWxTdGF0ZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXdyaXRlTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWlDbGljaycpO1xuICAgICAgdGhpcy5yZXdyaXRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN5bmNNb2RhbFN0YXRlKCk7XG4gICAgICB0aGlzLmVtaXQoJ25leHRTY2VuYXJpbycpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Ub29sa2l0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICB0aGlzLnRvb2xraXRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3luY01vZGFsU3RhdGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVG9vbGtpdENsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICB0aGlzLnRvb2xraXRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3luY01vZGFsU3RhdGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndG9nZ2xlTXV0ZScpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdW1tYXJ5VG9vbGtpdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWlDbGljaycpO1xuICAgICAgdGhpcy50b29sa2l0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN5bmNNb2RhbFN0YXRlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blBsYXlBZ2Fpbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW1pdCgndWlDbGljaycpO1xuICAgICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN5bmNNb2RhbFN0YXRlKCk7XG4gICAgICB0aGlzLmVtaXQoJ3BsYXlBZ2FpbicpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy50b29sa2l0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIGlmICghdGhpcy5yZXdyaXRlTW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICAgIHRoaXMucmV3cml0ZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc3luY01vZGFsU3RhdGUoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY01vZGFsU3RhdGUoKTogdm9pZCB7XG4gICAgY29uc3QgYW55TW9kYWxPcGVuID1cbiAgICAgICF0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpIHx8XG4gICAgICAhdGhpcy5yZXdyaXRlTW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMudG9vbGtpdE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHxcbiAgICAgICF0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ21vZGFsLW9wZW4nLCBhbnlNb2RhbE9wZW4pO1xuICB9XG5cbiAgcHVibGljIHNldFN0YXJ0UmVhZHkocmVhZHk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gIXJlYWR5O1xuICB9XG5cbiAgcHVibGljIHNob3dQbGF5aW5nVUkoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZVNjcmVlbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRvcEh1ZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJvdHRvbVRyYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zbmFwQmFubmVyLnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZVVJKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVTY3JlZW4uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5ib3R0b21UcmF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc25hcEJhbm5lci5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgIHRoaXMudHV0b3JpYWxIaW50LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucmV3cml0ZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudG9vbGtpdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3luY01vZGFsU3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVNdXRlQnV0dG9uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tdXRlTGFiZWwudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTb3VuZDogT0ZGJyA6ICdTb3VuZDogT04nO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVNjb3JlKHNjb3JlOiBudW1iZXIsIHVubG9ja2VkQ291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc2NvcmUpO1xuICAgIHRoaXMuaHVkVG9vbGtpdENvdW50LnRleHRDb250ZW50ID0gYCR7dW5sb2NrZWRDb3VudH0vJHtTQ0VOQVJJT1MubGVuZ3RofWA7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyU2NlbmFyaW8oc2NlbmFyaW86IFNjZW5hcmlvRGF0YSk6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudFNjZW5hcmlvID0gc2NlbmFyaW87XG4gICAgdGhpcy5odWRTY2VuYXJpb0xhYmVsLnRleHRDb250ZW50ID0gYENhc2UgJHtzY2VuYXJpby5jYXNlTnVtYmVyfS8ke1NDRU5BUklPUy5sZW5ndGh9OiAke3NjZW5hcmlvLnRpdGxlfWA7XG4gICAgdGhpcy5odWRCaWFzTmFtZS50ZXh0Q29udGVudCA9IHNjZW5hcmlvLmNvbmNlcHQuYmlhc05hbWU7XG5cbiAgICB0aGlzLnNuYXBCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnYmFsYW5jZWQnKTtcbiAgICB0aGlzLnF1b3RlQmFkZ2UudGV4dENvbnRlbnQgPSAnU25hcCBKdWRnbWVudCc7XG4gICAgdGhpcy5xdW90ZVRleHQudGV4dENvbnRlbnQgPSBgJHtzY2VuYXJpby5oYXJzaFNwZWFrZXJ9OiAke3NjZW5hcmlvLmhhcnNoUXVvdGV9YDtcblxuICAgIHRoaXMuYnRuUmV3cml0ZS5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgIHRoaXMuY2FyZHNHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMuY2FyZEVsZW1lbnRzID0gW107XG5cbiAgICBzY2VuYXJpby5jbHVlcy5mb3JFYWNoKChjbHVlLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ2ZsaXAtY2FyZCc7XG4gICAgICBjYXJkLnNldEF0dHJpYnV0ZSgncm9sZScsICdidXR0b24nKTtcbiAgICAgIGNhcmQuc2V0QXR0cmlidXRlKCd0YWJpbmRleCcsICcwJyk7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImZsaXAtY2FyZC1pbm5lclwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmbGlwLWZhY2UgZmxpcC1mcm9udFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtdGFnXCI+Q2hhcmFjdGVyIEp1ZGdtZW50ICMke2lkeCArIDF9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC10aXRsZVwiPlwiJHtjbHVlLmhhcnNoVHJhaXR9XCI8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLXN1YlwiPiR7Y2x1ZS5oYXJzaEJsdXJifSAoVGFwIGdsb3dpbmcgY2x1ZSk8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmxpcC1mYWNlIGZsaXAtYmFja1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtdGFnXCI+U2l0dWF0aW9uYWwgQ29udGV4dCE8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLXRpdGxlXCI+JHtjbHVlLmNvbnRleHRUaXRsZX08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLXN1YlwiPiR7Y2x1ZS5jb250ZXh0RGV0YWlsfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IG9uVHJpZ2dlciA9ICgpID0+IHtcbiAgICAgICAgaWYgKCFjYXJkLmNsYXNzTGlzdC5jb250YWlucygnZmxpcHBlZCcpKSB7XG4gICAgICAgICAgdGhpcy5lbWl0KCd1aUNsaWNrJyk7XG4gICAgICAgICAgdGhpcy5lbWl0KCdjYXJkSGludCcsIGlkeCk7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgb25UcmlnZ2VyKTtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldikgPT4ge1xuICAgICAgICBpZiAoZXYua2V5ID09PSAnRW50ZXInIHx8IGV2LmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBvblRyaWdnZXIoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuY2FyZHNHcmlkLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgICAgdGhpcy5jYXJkRWxlbWVudHMucHVzaChjYXJkKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRUdXRvcmlhbEhpbnQobWVzc2FnZTogc3RyaW5nIHwgbnVsbCk6IHZvaWQge1xuICAgIGlmICghbWVzc2FnZSkge1xuICAgICAgdGhpcy50dXRvcmlhbEhpbnQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnR1dG9yaWFsSGludC50ZXh0Q29udGVudCA9ICcnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsSGludC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudHV0b3JpYWxIaW50LnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZmxpcENsdWVDYXJkKGNsdWVJbmRleDogbnVtYmVyLCB0b3RhbEZvdW5kOiBudW1iZXIsIHRvdGFsQ2x1ZXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNhcmQgPSB0aGlzLmNhcmRFbGVtZW50c1tjbHVlSW5kZXhdO1xuICAgIGlmIChjYXJkKSB7XG4gICAgICBjYXJkLmNsYXNzTGlzdC5hZGQoJ2ZsaXBwZWQnKTtcbiAgICB9XG4gICAgaWYgKHRvdGFsRm91bmQgPj0gdG90YWxDbHVlcykge1xuICAgICAgdGhpcy5idG5SZXdyaXRlLnN0eWxlLmRpc3BsYXkgPSAnaW5saW5lLWZsZXgnO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93Q29uY2VwdFdpemFyZChzY2VuYXJpbzogU2NlbmFyaW9EYXRhLCBpbmNsdWRlVHV0b3JpYWxTdGVwczogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdEtpY2tlci50ZXh0Q29udGVudCA9IGluY2x1ZGVUdXRvcmlhbFN0ZXBzXG4gICAgICA/ICdJbnRlcmFjdGl2ZSBUdXRvcmlhbCAmIENvbmNlcHQgR3VpZGUnXG4gICAgICA6IHNjZW5hcmlvLmNvbmNlcHQua2lja2VyO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gc2NlbmFyaW8uY29uY2VwdC5iaWFzTmFtZTtcbiAgICB0aGlzLmNvbmNlcHREZXNjLnRleHRDb250ZW50ID0gc2NlbmFyaW8uY29uY2VwdC5wbGFpbkRlZmluaXRpb247XG4gICAgdGhpcy5jb25jZXB0UGxhaW5Cb3guaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBzdHlsZT1cIm1hcmdpbi1ib3R0b206NnB4O1wiPjxzdHJvbmc+RXZlcnlkYXkgRXhhbXBsZTo8L3N0cm9uZz4gJHtzY2VuYXJpby5jb25jZXB0LnJlYWxMaWZlRXhhbXBsZX08L2Rpdj5cbiAgICAgIDxkaXY+PHN0cm9uZz5NZWRpYXRvciBUaXA6PC9zdHJvbmc+ICR7c2NlbmFyaW8uY29uY2VwdC5ob3dUb1Nwb3R9PC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcHNCb3guc3R5bGUuZGlzcGxheSA9IGluY2x1ZGVUdXRvcmlhbFN0ZXBzID8gJ2dyaWQnIDogJ25vbmUnO1xuICAgIHRoaXMuYnRuQ29uY2VwdENsb3NlLnRleHRDb250ZW50ID0gaW5jbHVkZVR1dG9yaWFsU3RlcHMgPyAnU3RhcnQgSW52ZXN0aWdhdGluZyEnIDogJ0dvdCBJdCEnO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3luY01vZGFsU3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuRGlhbG9ndWVSZXdyaXRlcihzY2VuYXJpbzogU2NlbmFyaW9EYXRhKTogdm9pZCB7XG4gICAgdGhpcy5yZXdyaXRlSGFyc2hRdW90ZS50ZXh0Q29udGVudCA9IHNjZW5hcmlvLmhhcnNoUXVvdGU7XG4gICAgdGhpcy5yZXdyaXRlQ29udGV4dENoaXBzLmlubmVySFRNTCA9IHNjZW5hcmlvLmNsdWVzXG4gICAgICAubWFwKChjKSA9PiBgPHNwYW4gY2xhc3M9XCJjb250ZXh0LWNoaXBcIj4mIzEwMDI0OyAke2MuY2hpcExhYmVsfTwvc3Bhbj5gKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5ncmFkZVJlc3VsdEJveC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0blJld3JpdGVOZXh0LnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgdGhpcy5kaWFsb2d1ZU9wdGlvbnNFbC5pbm5lckhUTUwgPSAnJztcblxuICAgIHNjZW5hcmlvLmRpYWxvZ3VlT3B0aW9ucy5mb3JFYWNoKChvcHQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2RpYWxvZ3VlLW9wdGlvbi1idG4nO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gb3B0LnRleHQ7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuZGlhbG9ndWVPcHRpb25zRWxcbiAgICAgICAgICAucXVlcnlTZWxlY3RvckFsbCgnLmRpYWxvZ3VlLW9wdGlvbi1idG4nKVxuICAgICAgICAgIC5mb3JFYWNoKChlbCkgPT4gZWwuY2xhc3NMaXN0LnJlbW92ZSgnc2VsZWN0ZWQnKSk7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdzZWxlY3RlZCcpO1xuICAgICAgICB0aGlzLmVtaXQoJ3NlbGVjdERpYWxvZ3VlJywgaWR4KTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5kaWFsb2d1ZU9wdGlvbnNFbC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXdyaXRlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zeW5jTW9kYWxTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNob3dEaWFsb2d1ZUdyYWRlKG9wdGlvbjogRGlhbG9ndWVPcHRpb24sIGlzTGFzdFNjZW5hcmlvOiBib29sZWFuLCB0b29sa2l0VGl0bGU6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZ3JhZGVSZXN1bHRCb3guY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5ncmFkZVN0YW1wLnRleHRDb250ZW50ID0gb3B0aW9uLmdyYWRlO1xuICAgIHRoaXMuZ3JhZGVTdGFtcC5jbGFzc05hbWUgPSAnZ3JhZGUtc3RhbXAnO1xuICAgIGlmIChvcHRpb24uZ3JhZGUuc3RhcnRzV2l0aCgnQScpKSB7XG4gICAgICB0aGlzLmdyYWRlU3RhbXAuY2xhc3NMaXN0LmFkZCgnZ3JhZGUtYScpO1xuICAgIH0gZWxzZSBpZiAob3B0aW9uLmdyYWRlID09PSAnQicpIHtcbiAgICAgIHRoaXMuZ3JhZGVTdGFtcC5jbGFzc0xpc3QuYWRkKCdncmFkZS1iJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZ3JhZGVTdGFtcC5jbGFzc0xpc3QuYWRkKCdncmFkZS1jJyk7XG4gICAgfVxuXG4gICAgdGhpcy5ncmFkZUhlYWRsaW5lLnRleHRDb250ZW50ID0gYCR7b3B0aW9uLmhlYWRsaW5lfSAoKyR7b3B0aW9uLnBvaW50c30gcHRzKWA7XG4gICAgdGhpcy5ncmFkZUZlZWRiYWNrLnRleHRDb250ZW50ID0gYCR7b3B0aW9uLmZlZWRiYWNrfSBVbmxvY2tlZCBSZWFsLVdvcmxkIFRvb2w6IFwiJHt0b29sa2l0VGl0bGV9XCIuYDtcblxuICAgIHRoaXMuYnRuUmV3cml0ZU5leHQuc3R5bGUuZGlzcGxheSA9ICdpbmxpbmUtZmxleCc7XG4gICAgdGhpcy5idG5SZXdyaXRlTmV4dC50ZXh0Q29udGVudCA9IGlzTGFzdFNjZW5hcmlvXG4gICAgICA/ICdGaW5pc2ggTWVkaWF0aW9uIFx1MjE5MidcbiAgICAgIDogJ05leHQgQ2FzZSBcdTIxOTInO1xuXG4gICAgLy8gQWxzbyB1cGRhdGUgdG9wIHF1b3RlIGJhbm5lciB0byByZWZsZWN0IGNvbnN0cnVjdGl2ZSByZXdyaXRlXG4gICAgdGhpcy5zbmFwQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2JhbGFuY2VkJyk7XG4gICAgdGhpcy5xdW90ZUJhZGdlLnRleHRDb250ZW50ID0gYFJld3JpdHRlbiAoJHtvcHRpb24uZ3JhZGV9KWA7XG4gICAgdGhpcy5xdW90ZVRleHQudGV4dENvbnRlbnQgPSBvcHRpb24udGV4dDtcblxuICAgIHRoaXMuYnRuUmV3cml0ZU5leHQuc2Nyb2xsSW50b1ZpZXcoeyBiZWhhdmlvcjogJ3Ntb290aCcsIGJsb2NrOiAnbmVhcmVzdCcgfSk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyVG9vbGtpdEFuZExvZyh1bmxvY2tlZElkczogc3RyaW5nW10sIGxvZzogTWVkaWF0aW9uTG9nRW50cnlbXSk6IHZvaWQge1xuICAgIHRoaXMudG9vbGtpdExpc3QuaW5uZXJIVE1MID0gU0NFTkFSSU9TLm1hcCgocykgPT4ge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB1bmxvY2tlZElkcy5pbmNsdWRlcyhzLnRvb2xraXQuaWQpO1xuICAgICAgaWYgKCF1bmxvY2tlZCkge1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0b29sa2l0LWNhcmQgbG9ja2VkXCI+XG4gICAgICAgICAgICA8aDM+JiMxMjgyNzQ7ICR7cy50b29sa2l0LnRpdGxlfSAoJHtzLnRvb2xraXQuc2V0dGluZ30pPC9oMz5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTNweDtcIj5Db21wbGV0ZSBDYXNlICR7cy5jYXNlTnVtYmVyfSAoJHtzLmNvbmNlcHQuYmlhc05hbWV9KSB0byB1bmxvY2sgdGhpcyByZWFsLXdvcmxkIGNvbW11bmljYXRpb24gc2NyaXB0LjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfVxuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInRvb2xraXQtY2FyZFwiPlxuICAgICAgICAgIDxoMz4mIzEwMDI0OyAke3MudG9vbGtpdC50aXRsZX0gXHUyMDE0ICR7cy50b29sa2l0LnNldHRpbmd9PC9oMz5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEzcHg7XCI+PHN0cm9uZz5Db3VudGVyczo8L3N0cm9uZz4gJHtzLnRvb2xraXQuYmlhc05hbWV9ICZidWxsOyAke3MudG9vbGtpdC5zdW1tYXJ5fTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0b29sa2l0LXNjcmlwdFwiPjxzdHJvbmc+VHJ5IFRoaXMgVG9kYXk6PC9zdHJvbmc+ICR7cy50b29sa2l0LnRyeVRoaXNTY3JpcHR9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIGlmIChsb2cubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLm1lZGlhdGlvbkxvZ0xpc3QuaW5uZXJIVE1MID1cbiAgICAgICAgJzxkaXYgY2xhc3M9XCJsb2ctZW50cnlcIj5ObyByZXdyaXR0ZW4gY29udmVyc2F0aW9ucyBsb2dnZWQgeWV0LiBVbmNvdmVyIGNsdWVzIGFuZCByZXdyaXRlIGRpYWxvZ3VlIHRvIGJ1aWxkIHlvdXIgRW1wYXRoeSBMb2chPC9kaXY+JztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tZWRpYXRpb25Mb2dMaXN0LmlubmVySFRNTCA9IGxvZ1xuICAgICAgICAubWFwKFxuICAgICAgICAgIChlbnRyeSkgPT4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb2ctZW50cnlcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+Q2FzZTogJHtlbnRyeS5zY2VuYXJpb1RpdGxlfSAoJHtlbnRyeS5iaWFzTmFtZX0pIFx1MjAxNCBHcmFkZSAke2VudHJ5LmdyYWRlfTwvc3Ryb25nPjxici8+XG4gICAgICAgICAgICA8c3Bhbj4ke2VudHJ5LmNob3NlblF1b3RlfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYFxuICAgICAgICApXG4gICAgICAgIC5qb2luKCcnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd1N1bW1hcnkodG90YWxTY29yZTogbnVtYmVyLCBsb2c6IE1lZGlhdGlvbkxvZ0VudHJ5W10pOiB2b2lkIHtcbiAgICBjb25zdCBhdmcgPSBsb2cubGVuZ3RoID4gMCA/IE1hdGgucm91bmQodG90YWxTY29yZSAvIGxvZy5sZW5ndGgpIDogMDtcbiAgICBjb25zdCBvdmVyYWxsR3JhZGUgPSBhdmcgPj0gOTIgPyAnQSsnIDogYXZnID49IDgwID8gJ0EnIDogYXZnID49IDY1ID8gJ0InIDogJ0MrJztcblxuICAgIHRoaXMuc3VtbWFyeURlc2MudGV4dENvbnRlbnQgPSBgWW91IHJlYmFsYW5jZWQgYWxsICR7U0NFTkFSSU9TLmxlbmd0aH0gbWlzdW5kZXJzdGFuZGluZ3Mgd2l0aCBhbiBFbXBhdGh5IFNjb3JlIG9mICR7dG90YWxTY29yZX0gKE92ZXJhbGwgR3JhZGU6ICR7b3ZlcmFsbEdyYWRlfSkgYW5kIHVubG9ja2VkIGFsbCAzIFJlYWwtV29ybGQgRW1wYXRoeSBUb29scyFgO1xuXG4gICAgdGhpcy5zdW1tYXJ5R3JhZGVzLmlubmVySFRNTCA9IGxvZ1xuICAgICAgLm1hcChcbiAgICAgICAgKGVudHJ5KSA9PlxuICAgICAgICAgIGA8ZGl2IHN0eWxlPVwibWFyZ2luLWJvdHRvbTo2cHg7XCI+PHN0cm9uZz4ke2VudHJ5LnNjZW5hcmlvVGl0bGV9PC9zdHJvbmc+ICgke2VudHJ5LmJpYXNOYW1lfSkgXHUyMDE0IDxzdHJvbmc+R3JhZGUgJHtlbnRyeS5ncmFkZX08L3N0cm9uZz48L2Rpdj5gXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN5bmNNb2RhbFN0YXRlKCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEdBQUcsUUFBUTtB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
