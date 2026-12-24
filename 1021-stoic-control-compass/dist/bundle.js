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

  // ../tmp/pf-build-phaser-shim-CA0yz6/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-CA0yz6/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/CompassScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/stressors.ts
  var TUTORIAL_SAMPLE_ITEM = {
    id: "tut_study",
    text: "Studying 15 minutes for tomorrow\u2019s quiz",
    side: "inside",
    category: "School",
    hint: "Your study habits and effort are choices you make yourself, so this belongs Inside Control.",
    actionTip: "Set a 15-minute focus timer tonight and review your toughest flashcards first.",
    tier: "foundations"
  };
  var STRESSOR_DECK = [
    // ===================== FOUNDATIONS TIER (Inside Control) =====================
    {
      id: "f_in_1",
      text: "Packing your backpack the night before",
      side: "inside",
      category: "School",
      hint: "Preparing your own bag is a concrete habit you choose\u2014that makes it Inside Control.",
      actionTip: "Place your homework folder and water bottle in your bag before bed.",
      tier: "foundations"
    },
    {
      id: "f_in_2",
      text: "Asking a teacher when you feel stuck",
      side: "inside",
      category: "School",
      hint: "Speaking up and asking for help is your own choice, so it sits Inside Control.",
      actionTip: "Write down one specific question before class so asking feels easy.",
      tier: "foundations"
    },
    {
      id: "f_in_3",
      text: "Taking three slow breaths when frustrated",
      side: "inside",
      category: "Daily Life",
      hint: "How you calm your body and respond to big feelings is always Inside Control.",
      actionTip: "Pause and inhale for 4 counts, exhale for 4 counts before reacting.",
      tier: "foundations"
    },
    {
      id: "f_in_4",
      text: "Practicing free throws after school",
      side: "inside",
      category: "Sports",
      hint: "Your practice time and effort are up to you, placing this Inside Control.",
      actionTip: "Pick one small skill to practice for 10 focused minutes today.",
      tier: "foundations"
    },
    {
      id: "f_in_5",
      text: "Speaking kindly during a disagreement",
      side: "inside",
      category: "Friends",
      hint: "You always steer your own words and tone\u2014that belongs Inside Control.",
      actionTip: 'Use calm "I feel..." statements instead of blaming during a tense moment.',
      tier: "foundations"
    },
    {
      id: "f_in_6",
      text: "Putting your phone away during homework",
      side: "inside",
      category: "Online",
      hint: "Managing your screen boundaries is your personal choice, so it is Inside Control.",
      actionTip: "Keep your phone in another room or on Do Not Disturb while studying.",
      tier: "foundations"
    },
    {
      id: "f_in_7",
      text: "Starting a big project one step early",
      side: "inside",
      category: "School",
      hint: "Breaking work into small steps is your own action\u2014it belongs Inside Control.",
      actionTip: "Spend just 10 minutes drafting an outline before the deadline feels close.",
      tier: "foundations"
    },
    {
      id: "f_in_8",
      text: "Going to bed on time before a busy day",
      side: "inside",
      category: "Home",
      hint: "Protecting your rest routine is a choice you can make\u2014Inside Control.",
      actionTip: "Dim screens 20 minutes before bedtime to help your mind unwind.",
      tier: "foundations"
    },
    {
      id: "f_in_9",
      text: "Telling the truth after making a mistake",
      side: "inside",
      category: "Home",
      hint: "Honesty and integrity are always in your hands, making this Inside Control.",
      actionTip: "Own a small mistake right away and suggest how you will make it right.",
      tier: "foundations"
    },
    // ===================== FOUNDATIONS TIER (Outside Control) =====================
    {
      id: "f_out_1",
      text: "Rain canceling outdoor recess or practice",
      side: "outside",
      category: "Daily Life",
      hint: "Nobody can steer the weather! Let it go into Outside Control and plan an indoor option.",
      actionTip: "Keep a backup indoor game or book ready for rainy days.",
      tier: "foundations"
    },
    {
      id: "f_out_2",
      text: "Heavy traffic making the school bus slow",
      side: "outside",
      category: "Daily Life",
      hint: "Road traffic is outside your hands. Release the worry into Outside Control.",
      actionTip: "Use bus delays as quiet time to listen to music or review notes.",
      tier: "foundations"
    },
    {
      id: "f_out_3",
      text: "A classmate being in a grumpy mood",
      side: "outside",
      category: "Friends",
      hint: "Other people\u2019s moods belong to them\u2014not you. Sort this into Outside Control.",
      actionTip: "Offer a friendly smile, then focus on your own calm day.",
      tier: "foundations"
    },
    {
      id: "f_out_4",
      text: "A mistake you made last week",
      side: "outside",
      category: "School",
      hint: "The past cannot be rewritten, so it sits Outside Control. Only what you learn next is up to you.",
      actionTip: "Write down one lesson from last week, then turn the page.",
      tier: "foundations"
    },
    {
      id: "f_out_5",
      text: "How many likes a photo gets online",
      side: "outside",
      category: "Online",
      hint: "Other people\u2019s clicks and algorithms are Outside Control\u2014your self-worth isn\u2019t a score.",
      actionTip: "Share things you genuinely enjoy without refreshing the like count.",
      tier: "foundations"
    },
    {
      id: "f_out_6",
      text: "A referee making a tough call in a game",
      side: "outside",
      category: "Sports",
      hint: "You cannot change the referee\u2019s whistle, so release it to Outside Control and focus on the next play.",
      actionTip: "Take one quick breath after a tough call and hustle back into position.",
      tier: "foundations"
    },
    {
      id: "f_out_7",
      text: "What strangers think of your sneakers",
      side: "outside",
      category: "Friends",
      hint: "Others\u2019 opinions live in their heads, not yours\u2014sort this into Outside Control.",
      actionTip: "Wear what feels comfortable and authentic to you.",
      tier: "foundations"
    },
    {
      id: "f_out_8",
      text: "The Wi-Fi glitching during a video call",
      side: "outside",
      category: "Online",
      hint: "Sudden tech hiccups happen to everyone and are Outside Control; your calm patience is inside.",
      actionTip: "Stay calm, reconnect once, and message your teacher if needed.",
      tier: "foundations"
    },
    {
      id: "f_out_9",
      text: "A sudden pop quiz announced in class",
      side: "outside",
      category: "School",
      hint: "You don\u2019t control when a teacher schedules a quiz\u2014that is Outside Control.",
      actionTip: "Do a quick 5-minute review after each class so surprises feel smaller.",
      tier: "foundations"
    },
    // ===================== ADVANCED PRACTICE TIER (Inside Control) =====================
    {
      id: "a_in_1",
      text: "Rehearsing your speech out loud twice",
      side: "inside",
      category: "School",
      hint: "Your preparation is always Inside Control, even when you feel butterflies before speaking.",
      actionTip: "Practice your opening two sentences in front of a mirror or family member.",
      tier: "advanced"
    },
    {
      id: "a_in_2",
      text: "Pausing before replying to a rude comment",
      side: "inside",
      category: "Online",
      hint: "You can\u2019t stop someone from posting, but choosing a calm pause is 100% Inside Control.",
      actionTip: "Wait 10 minutes before replying to any message that makes your heart race.",
      tier: "advanced"
    },
    {
      id: "a_in_3",
      text: "Giving full effort even when the team is behind",
      side: "inside",
      category: "Sports",
      hint: "The scoreboard isn\u2019t fully up to you, but your hustle and sportsmanship are Inside Control.",
      actionTip: "Focus on encouraging one teammate on the very next play.",
      tier: "advanced"
    },
    {
      id: "a_in_4",
      text: "Checking your checklist before submitting work",
      side: "inside",
      category: "School",
      hint: "Careful self-review is a real-world workflow tool completely Inside Control.",
      actionTip: "Make a 3-item pre-submit checklist: name, directions followed, proofread.",
      tier: "advanced"
    },
    {
      id: "a_in_5",
      text: "Listening closely before giving advice to a friend",
      side: "inside",
      category: "Friends",
      hint: "Choosing to listen with empathy is your own action\u2014Inside Control.",
      actionTip: 'Ask "Do you want advice, or just someone to listen?" next time a friend vents.',
      tier: "advanced"
    },
    {
      id: "a_in_6",
      text: "Scheduling a 20-minute study block on your calendar",
      side: "inside",
      category: "Home",
      hint: "Planning your own time with a simple schedule is a practical skill Inside Control.",
      actionTip: "Pick one steady 20-minute homework window on your family calendar.",
      tier: "advanced"
    },
    {
      id: "a_in_7",
      text: "Apologizing sincerely when you hurt someone",
      side: "inside",
      category: "Friends",
      hint: "Offering a genuine apology is your choice (Inside Control), even if their reaction is up to them.",
      actionTip: "Say what happened clearly and how you will do better next time.",
      tier: "advanced"
    },
    {
      id: "a_in_8",
      text: "Choosing kind self-talk after a hard test",
      side: "inside",
      category: "School",
      hint: "The voice inside your head is something you can practice steering\u2014Inside Control.",
      actionTip: 'Swap "I\u2019m bad at this" for "I\u2019m still learning this step."',
      tier: "advanced"
    },
    // ===================== ADVANCED PRACTICE TIER (Outside Control) =====================
    {
      id: "a_out_1",
      text: "Whether a friend forgives you right away",
      side: "outside",
      category: "Friends",
      hint: "Your apology is Inside Control, but someone else\u2019s timeline to forgive is Outside Control.",
      actionTip: "Give your friend space while showing kindness through your steady actions.",
      tier: "advanced"
    },
    {
      id: "a_out_2",
      text: "Who the coach picks for the starting lineup",
      side: "outside",
      category: "Sports",
      hint: "Your effort at practice is Inside Control; the coach\u2019s final roster decision is Outside Control.",
      actionTip: "Ask the coach for one specific skill to improve this week.",
      tier: "advanced"
    },
    {
      id: "a_out_3",
      text: "Whether a group partner forgets their part",
      side: "outside",
      category: "School",
      hint: "You can communicate clearly, but you cannot force someone else\u2019s choices\u2014Outside Control.",
      actionTip: "Check in with teammates two days early so there is time to adjust calmly.",
      tier: "advanced"
    },
    {
      id: "a_out_4",
      text: "Rumor or gossip spreading in the hallway",
      side: "outside",
      category: "Friends",
      hint: "You cannot control what others whisper (Outside Control)\u2014only that you refuse to pass it on.",
      actionTip: "Change the subject or speak up kindly when rumors start.",
      tier: "advanced"
    },
    {
      id: "a_out_5",
      text: "How hard the bonus question on the exam is",
      side: "outside",
      category: "School",
      hint: "The test writer\u2019s questions are Outside Control; your steady pacing during the test is inside.",
      actionTip: "Answer confident questions first, then return to tricky ones with clear focus.",
      tier: "advanced"
    },
    {
      id: "a_out_6",
      text: "Getting picked for a school club audition",
      side: "outside",
      category: "School",
      hint: "Preparing your best audition is Inside Control; the judges\u2019 final selection is Outside Control.",
      actionTip: "Celebrate showing up and trying, regardless of the result.",
      tier: "advanced"
    },
    {
      id: "a_out_7",
      text: "A sibling having a loud day at home",
      side: "outside",
      category: "Home",
      hint: "Other family members\u2019 energy is Outside Control; asking politely for quiet or using headphones is inside.",
      actionTip: "Set up a cozy quiet corner or gentle background audio for focus time.",
      tier: "advanced"
    },
    {
      id: "a_out_8",
      text: "Whether everyone agrees with your idea",
      side: "outside",
      category: "Daily Life",
      hint: "Sharing your thought respectfully is Inside Control; others\u2019 agreement is Outside Control.",
      actionTip: "Share your reason calmly, then stay curious about other viewpoints.",
      tier: "advanced"
    }
  ];
  var CONCEPT_GUIDES = {
    tutorial_intro: {
      id: "tutorial_intro",
      eyebrow: "Step 1 of 3 \xB7 Welcome",
      title: "The Circle of Control",
      body: "Every day brings small worries and big challenges. Ancient Stoic thinkers practiced a simple habit: focus your energy on what you can steer, and gently release what you cannot.",
      bullets: [
        "Inside Control (Sage Ring): your effort, preparation, attitude, and choices.",
        "Outside Control (Slate Ring): weather, traffic, other people\u2019s moods, and the past."
      ],
      primaryLabel: "Try One Together",
      secondaryLabel: "Skip Tutorial"
    },
    tutorial_flow: {
      id: "tutorial_flow",
      eyebrow: "Step 3 of 3 \xB7 Ready to Navigate",
      title: "Calm Energy & Streaks",
      body: "Nicely sorted! Each right sort turns worry into a Calm Action Token and fills your Calm Energy meter.",
      bullets: [
        "Fill Calm Energy to spark Focus Spark (faster sorting & double tokens).",
        "Build a streak to summon a Calm Breeze that groups matching notes together.",
        "Finish a full session with zero mistakes to unlock the Advanced Practice Tier!"
      ],
      primaryLabel: "Start Session"
    },
    focus_spark: {
      id: "focus_spark",
      eyebrow: "New Ability \xB7 Calm Energy Full",
      title: "Focus Spark Activated!",
      body: "Your Calm Energy meter is completely full! In real life, staying calm helps your brain think clearly and act faster without panic.",
      bullets: [
        "Notes glide smoothly at a brisk pace for the next few seconds.",
        "Every correct sort awards 2x Calm Action Tokens!"
      ],
      primaryLabel: "Ride the Spark"
    },
    calm_breeze: {
      id: "calm_breeze",
      eyebrow: "New Ability \xB7 Sorting Streak",
      title: "Calm Breeze Swirling!",
      body: "Your steady streak summoned a gentle Calm Breeze! When you practice noticing patterns in your worries, it becomes much easier to sort them quickly.",
      bullets: [
        "Matching notes gently drift toward their matching side of the stream.",
        "Keep your streak alive to keep the clarity flowing!"
      ],
      primaryLabel: "Feel the Breeze"
    },
    advanced_tier: {
      id: "advanced_tier",
      eyebrow: "Milestone \xB7 Perfect Session",
      title: "Advanced Practice Tier Unlocked!",
      body: "You completed a full session without a single mistake! A serene echo chime marks your calm focus.",
      bullets: [
        "Advanced Practice introduces trickier real-world school, friend, and online moments.",
        "Every session builds a personalized Real-World Action Plan you can try today."
      ],
      primaryLabel: "Wonderful!"
    }
  };
  function buildSessionDeck(tier) {
    const pool = STRESSOR_DECK.filter((item) => item.tier === tier);
    const inside = shuffle(pool.filter((i) => i.side === "inside"));
    const outside = shuffle(pool.filter((i) => i.side === "outside"));
    const half = tier === "foundations" ? 6 : 7;
    const chosen = [...inside.slice(0, half), ...outside.slice(0, half)];
    return shuffle(chosen);
  }
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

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
  var SoundController = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "stoic_compass_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/bgm_serene.mp3",
          pickup: "assets/audio/sfx_pickup.wav",
          click: "assets/audio/sfx_click.wav",
          correct: "assets/audio/sfx_correct.wav",
          hint: "assets/audio/sfx_hint.wav",
          focus_spark: "assets/audio/sfx_focus_spark.wav",
          calm_breeze: "assets/audio/sfx_calm_breeze.wav",
          perfect_echo: "assets/audio/sfx_perfect_echo.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    playSfx(key, rate = 1) {
      this.manager.unlock();
      this.manager.playSfx(key, {
        rate,
        jitter: key === "correct" ? 0.04 : 0
      });
    }
    toggleMute() {
      this.manager.unlock();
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
  var sound = new SoundController();

  // src/storage.ts
  var SAVE_KEY = "stoic_compass_profile_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    advancedUnlocked: false,
    tutorialCompleted: false,
    seenConcepts: [],
    totalCalmTokens: 0,
    bestStreak: 0,
    perfectSessions: 0,
    sessionsCompleted: 0
  };
  var VALID_CONCEPTS = /* @__PURE__ */ new Set([
    "focus_spark",
    "calm_breeze",
    "advanced_tier",
    "tutorial_intro",
    "tutorial_flow"
  ]);
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE, seenConcepts: [] };
    }
    const obj = raw;
    const seen = Array.isArray(obj.seenConcepts) ? obj.seenConcepts.filter((c) => typeof c === "string" && VALID_CONCEPTS.has(c)) : [];
    return {
      schemaVersion: 1,
      advancedUnlocked: Boolean(obj.advancedUnlocked),
      tutorialCompleted: Boolean(obj.tutorialCompleted),
      seenConcepts: Array.from(new Set(seen)),
      totalCalmTokens: Number.isFinite(obj.totalCalmTokens) ? Math.max(0, Math.floor(obj.totalCalmTokens)) : 0,
      bestStreak: Number.isFinite(obj.bestStreak) ? Math.max(0, Math.floor(obj.bestStreak)) : 0,
      perfectSessions: Number.isFinite(obj.perfectSessions) ? Math.max(0, Math.floor(obj.perfectSessions)) : 0,
      sessionsCompleted: Number.isFinite(obj.sessionsCompleted) ? Math.max(0, Math.floor(obj.sessionsCompleted)) : 0
    };
  }
  async function loadProfile() {
    const raw = await loadState(SAVE_KEY, null);
    return hydrateSave(raw);
  }
  async function saveProfile(data) {
    await saveState(SAVE_KEY, data);
  }
  function attachAutoSave(getSnapshot) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12e3 });
  }

  // src/scenes/CompassScene.ts
  var CompassScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    profile = {
      schemaVersion: 1,
      advancedUnlocked: false,
      tutorialCompleted: false,
      seenConcepts: [],
      totalCalmTokens: 0,
      bestStreak: 0,
      perfectSessions: 0,
      sessionsCompleted: 0
    };
    screen = "title";
    tier = "foundations";
    deck = [];
    deckIndex = 0;
    sessionTotal = 12;
    sortedCount = 0;
    mistakes = 0;
    streak = 0;
    sessionBestStreak = 0;
    calmEnergy = 0;
    calmTokens = 0;
    focusSparkRemaining = 0;
    calmBreezeRemaining = 0;
    nextBreezeStreakThreshold = 4;
    // Tutorial & Concept modal state
    tutorialStep = 0;
    // 0=none, 1=intro modal, 2=live drag card, 3=flow modal
    modalPaused = false;
    activeConceptId = null;
    pendingSummary = null;
    collectedActionTips = [];
    spawnTimer = 0;
    elapsedTime = 0;
    needleTargetAngle = 0;
    needleFlashAlpha = 0;
    gamepadCooldown = 0;
    layout;
    // Display objects
    marbleBg;
    conveyorGfx;
    breezeGfx;
    pulseGfx;
    guideArrowGfx;
    compassRose;
    compassNeedle;
    insideRingImg;
    outsideRingImg;
    insideRingGlow;
    outsideRingGlow;
    insideLabelContainer;
    outsideLabelContainer;
    cards = [];
    pulses = [];
    breezePhase = 0;
    unsubscribeAutoSave;
    onResizeBound;
    keyLeft;
    keyRight;
    keyA;
    keyD;
    constructor() {
      super({ key: "CompassScene" });
    }
    init() {
      this.screen = "title";
      this.modalPaused = false;
      this.tutorialStep = 0;
      this.activeConceptId = null;
      this.pendingSummary = null;
      this.cards = [];
      this.pulses = [];
    }
    preload() {
      this.load.image("marble_table", "assets/backgrounds/marble_table.png");
      this.load.image("compass_rose", "assets/sprites/compass_rose.png");
      this.load.image("compass_needle", "assets/sprites/compass_needle.png");
      this.load.image("ring_inside", "assets/sprites/ring_inside.png");
      this.load.image("ring_outside", "assets/sprites/ring_outside.png");
      this.load.image("stressor_note", "assets/sprites/stressor_note.png");
      this.load.image("calm_token", "assets/sprites/calm_token.png");
    }
    create() {
      const marbleTex = this.textures.get("marble_table");
      if (marbleTex?.source?.[0]?.glTexture) {
        const gl = this.game.renderer?.gl;
        if (gl) {
          const glTex = marbleTex.source[0].glTexture;
          glTex.wrapS = import_phaser.default.Textures.WrapMode.REPEAT;
          glTex.wrapT = import_phaser.default.Textures.WrapMode.REPEAT;
        }
      }
      this.createParticleTexture();
      const w = this.scale.width;
      const h = this.scale.height;
      this.marbleBg = this.add.tileSprite(0, 0, w, h, "marble_table").setOrigin(0, 0).setDepth(0);
      this.marbleBg.setAlpha(0.92);
      this.conveyorGfx = this.add.graphics().setDepth(2);
      this.pulseGfx = this.add.graphics().setDepth(4);
      this.compassRose = this.add.image(w / 2, h / 2, "compass_rose").setDepth(3).setAlpha(0.62);
      this.compassNeedle = this.add.image(w / 2, h / 2, "compass_needle").setDepth(5).setAlpha(0.85);
      this.insideRingGlow = this.add.circle(0, 0, 100, 7775879, 0.08).setDepth(3);
      this.outsideRingGlow = this.add.circle(0, 0, 100, 8098726, 0.08).setDepth(3);
      this.insideRingImg = this.add.image(0, 0, "ring_inside").setDepth(6);
      this.outsideRingImg = this.add.image(0, 0, "ring_outside").setDepth(6);
      this.insideLabelContainer = this.createRingLabel("INSIDE CONTROL", "My choices & effort", "#2f5241", "#eaf3ec");
      this.outsideLabelContainer = this.createRingLabel("OUTSIDE CONTROL", "Weather, others, past", "#334652", "#e8eef2");
      this.breezeGfx = this.add.graphics().setDepth(14);
      this.guideArrowGfx = this.add.graphics().setDepth(15);
      this.applyLayout(w, h);
      this.onResizeBound = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.bindInputHandlers();
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
        this.unsubscribeAutoSave?.();
      });
      void loadProfile().then((loaded) => {
        this.profile = loaded;
        this.unsubscribeAutoSave = attachAutoSave(() => this.profile);
        this.bus.emit("ready", this.profile);
        if (this.screen === "title") {
          this.bus.emit("title", this.profile.advancedUnlocked);
        }
      });
    }
    createParticleTexture() {
      if (this.textures.exists("soft_spark")) return;
      const canvasTex = this.textures.createCanvas("soft_spark", 32, 32);
      if (!canvasTex) return;
      const ctx = canvasTex.getContext();
      const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
      grad.addColorStop(0, "rgba(255,252,240,1)");
      grad.addColorStop(0.5, "rgba(184,214,192,0.75)");
      grad.addColorStop(1, "rgba(184,214,192,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
      canvasTex.refresh();
    }
    createRingLabel(title, sub, color, pillBg) {
      const container = this.add.container(0, 0).setDepth(7);
      const bg = this.add.graphics();
      bg.fillStyle(import_phaser.default.Display.Color.HexStringToColor(pillBg).color, 0.92);
      bg.lineStyle(1.5, 12096846, 0.72);
      bg.fillRoundedRect(-96, -24, 192, 48, 22);
      bg.strokeRoundedRect(-96, -24, 192, 48, 22);
      const t1 = this.add.text(0, -8, title, {
        fontFamily: "Spectral, serif",
        fontSize: "15px",
        fontStyle: "bold",
        color
      }).setOrigin(0.5);
      const t2 = this.add.text(0, 11, sub, {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: "12px",
        color: "#4e5d56"
      }).setOrigin(0.5);
      container.add([bg, t1, t2]);
      return container;
    }
    computeLayout(w, h) {
      const isPortrait = w < h * 0.98;
      const topSafe = isPortrait ? 116 : 92;
      const bottomSafe = isPortrait ? 26 : 30;
      const playH = Math.max(240, h - topSafe - bottomSafe);
      const centerX = w / 2;
      if (!isPortrait) {
        const ringRadius2 = import_phaser.default.Math.Clamp(Math.min(w * 0.145, playH * 0.3), 74, 138);
        const centerY2 = topSafe + playH * 0.5;
        const sideOffset = import_phaser.default.Math.Clamp(w * 0.32, ringRadius2 + 120, Math.max(ringRadius2 + 120, w * 0.35));
        const compassScale2 = import_phaser.default.Math.Clamp(Math.min(w, playH) / 680, 0.42, 0.88);
        const cardScale2 = import_phaser.default.Math.Clamp(Math.min(w / 1180, playH / 640), 0.5, 0.78);
        return {
          w,
          h,
          isPortrait: false,
          centerX,
          centerY: centerY2,
          compassScale: compassScale2,
          insideX: Math.max(ringRadius2 + 24, centerX - sideOffset),
          insideY: centerY2,
          outsideX: Math.min(w - ringRadius2 - 24, centerX + sideOffset),
          outsideY: centerY2,
          ringRadius: ringRadius2,
          conveyorStartY: topSafe + 28,
          conveyorEndY: h - bottomSafe - 24,
          conveyorX: centerX,
          cardScale: cardScale2
        };
      }
      const ringRadius = import_phaser.default.Math.Clamp(Math.min(w * 0.215, playH * 0.165), 62, 102);
      const ringsY = h - bottomSafe - ringRadius - 36;
      const centerY = topSafe + (ringsY - ringRadius - topSafe) * 0.52;
      const compassScale = import_phaser.default.Math.Clamp(w / 640, 0.42, 0.68);
      const cardScale = import_phaser.default.Math.Clamp(w / 560, 0.54, 0.74);
      return {
        w,
        h,
        isPortrait: true,
        centerX,
        centerY,
        compassScale,
        insideX: w * 0.27,
        insideY: ringsY,
        outsideX: w * 0.73,
        outsideY: ringsY,
        ringRadius,
        conveyorStartY: topSafe + 24,
        conveyorEndY: Math.max(topSafe + 150, ringsY - ringRadius - 42),
        conveyorX: centerX,
        cardScale
      };
    }
    applyLayout(w, h) {
      this.layout = this.computeLayout(w, h);
      const L = this.layout;
      this.marbleBg.setSize(w, h);
      this.compassRose.setPosition(L.centerX, L.centerY).setScale(L.compassScale);
      this.compassNeedle.setPosition(L.centerX, L.centerY).setScale(L.compassScale * 1.12);
      const ringScale = L.ringRadius * 2 / 384;
      this.insideRingImg.setPosition(L.insideX, L.insideY).setScale(ringScale);
      this.outsideRingImg.setPosition(L.outsideX, L.outsideY).setScale(ringScale);
      this.insideRingGlow.setPosition(L.insideX, L.insideY).setRadius(L.ringRadius * 0.92);
      this.outsideRingGlow.setPosition(L.outsideX, L.outsideY).setRadius(L.ringRadius * 0.92);
      const labelOffsetY = L.ringRadius + 24;
      const labelScale = L.isPortrait ? 0.84 : 0.96;
      this.insideLabelContainer.setPosition(L.insideX, Math.min(h - 32, L.insideY + labelOffsetY)).setScale(labelScale);
      this.outsideLabelContainer.setPosition(L.outsideX, Math.min(h - 32, L.outsideY + labelOffsetY)).setScale(labelScale);
      this.drawConveyorTrack();
      for (const card of this.cards) {
        card.container.setScale(card.dragging ? L.cardScale * 1.07 : L.cardScale);
        if (!card.dragging) {
          const pos = this.getCardTrackPos(card);
          card.container.setPosition(pos.x, pos.y);
        }
      }
    }
    drawConveyorTrack() {
      const L = this.layout;
      const g = this.conveyorGfx;
      g.clear();
      const trackW = L.isPortrait ? Math.min(L.w * 0.72, 260) : Math.min(L.w * 0.26, 265);
      const x0 = L.conveyorX - trackW / 2;
      const y0 = L.conveyorStartY;
      const trackH = Math.max(120, L.conveyorEndY - L.conveyorStartY);
      g.fillStyle(15459799, 0.45);
      g.fillRoundedRect(x0, y0, trackW, trackH, 24);
      g.lineStyle(1.5, 12096846, 0.35);
      g.strokeRoundedRect(x0, y0, trackW, trackH, 24);
      g.lineStyle(1.5, 7311226, 0.28);
      const steps = 4;
      for (let i = 1; i <= steps; i++) {
        const cy = y0 + trackH / (steps + 1) * i;
        g.beginPath();
        g.moveTo(L.conveyorX - 18, cy - 6);
        g.lineTo(L.conveyorX, cy + 6);
        g.lineTo(L.conveyorX + 18, cy - 6);
        g.strokePath();
      }
    }
    bindInputHandlers() {
      this.input.on("dragstart", (_pointer, go) => {
        const card = this.cards.find((c) => c.container === go);
        if (!card || this.modalPaused) return;
        sound.unlockAndStartBgm();
        sound.playSfx("pickup");
        card.dragging = true;
        card.container.setDepth(40);
        this.tweens.add({
          targets: card.container,
          scale: this.layout.cardScale * 1.07,
          angle: 0,
          duration: 110,
          ease: "Quad.easeOut"
        });
      });
      this.input.on("drag", (_pointer, go, dragX, dragY) => {
        const card = this.cards.find((c) => c.container === go);
        if (!card || !card.dragging) return;
        card.container.setPosition(dragX, dragY);
        this.updateRingHoverHighlight(dragX, dragY);
      });
      this.input.on("dragend", (_pointer, go) => {
        const card = this.cards.find((c) => c.container === go);
        if (!card) return;
        card.dragging = false;
        this.resetRingHoverHighlight();
        const droppedSide = this.detectDropSide(card.container.x, card.container.y);
        if (droppedSide) {
          this.evaluateCardSort(card, droppedSide);
        } else {
          card.container.setDepth(20);
          const pos = this.getCardTrackPos(card);
          this.tweens.add({
            targets: card.container,
            x: pos.x,
            y: pos.y,
            scale: this.layout.cardScale,
            duration: 180,
            ease: "Back.easeOut"
          });
        }
      });
      if (this.input.keyboard) {
        this.keyLeft = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.LEFT);
        this.keyRight = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.RIGHT);
        this.keyA = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A);
        this.keyD = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D);
      }
    }
    detectDropSide(x, y) {
      const L = this.layout;
      const distInside = import_phaser.default.Math.Distance.Between(x, y, L.insideX, L.insideY);
      const distOutside = import_phaser.default.Math.Distance.Between(x, y, L.outsideX, L.outsideY);
      const snapDist = L.ringRadius * 1.32;
      if (distInside <= snapDist && distInside < distOutside) return "inside";
      if (distOutside <= snapDist && distOutside < distInside) return "outside";
      if (!L.isPortrait) {
        if (x < L.insideX + L.ringRadius * 0.6) return "inside";
        if (x > L.outsideX - L.ringRadius * 0.6) return "outside";
      } else if (y > L.insideY - L.ringRadius * 0.9) {
        return x < L.centerX ? "inside" : "outside";
      }
      return null;
    }
    updateRingHoverHighlight(x, y) {
      const side = this.detectDropSide(x, y);
      this.insideRingGlow.setFillStyle(7186051, side === "inside" ? 0.28 : 0.08);
      this.outsideRingGlow.setFillStyle(7245734, side === "outside" ? 0.28 : 0.08);
      const baseScale = this.layout.ringRadius * 2 / 384;
      this.insideRingImg.setScale(side === "inside" ? baseScale * 1.06 : baseScale);
      this.outsideRingImg.setScale(side === "outside" ? baseScale * 1.06 : baseScale);
    }
    resetRingHoverHighlight() {
      this.insideRingGlow.setFillStyle(7775879, 0.08);
      this.outsideRingGlow.setFillStyle(8098726, 0.08);
      const baseScale = this.layout.ringRadius * 2 / 384;
      this.insideRingImg.setScale(baseScale);
      this.outsideRingImg.setScale(baseScale);
    }
    // ===================== PUBLIC SESSION FLOW =====================
    startSession(tier = "foundations", forceSkipTutorial = false) {
      sound.unlockAndStartBgm();
      this.tier = tier === "advanced" && this.profile.advancedUnlocked ? "advanced" : "foundations";
      this.clearAllCards();
      this.deck = buildSessionDeck(this.tier);
      this.deckIndex = 0;
      this.sessionTotal = this.deck.length;
      this.sortedCount = 0;
      this.mistakes = 0;
      this.streak = 0;
      this.sessionBestStreak = 0;
      this.calmEnergy = 0;
      this.calmTokens = 0;
      this.focusSparkRemaining = 0;
      this.calmBreezeRemaining = 0;
      this.nextBreezeStreakThreshold = 4;
      this.collectedActionTips = [];
      this.pendingSummary = null;
      this.spawnTimer = 0.2;
      this.screen = "playing";
      this.emitHud();
      if (!forceSkipTutorial && !this.profile.tutorialCompleted) {
        this.tutorialStep = 1;
        this.openConceptModal("tutorial_intro");
      } else {
        this.tutorialStep = 0;
        this.modalPaused = false;
        this.spawnNextCard();
      }
    }
    showTitleScreen() {
      this.clearAllCards();
      this.screen = "title";
      this.modalPaused = false;
      this.tutorialStep = 0;
      this.activeConceptId = null;
      this.guideArrowGfx.clear();
      this.bus.emit("tutorialLive", null);
      this.bus.emit("title", this.profile.advancedUnlocked);
    }
    openHelpModal() {
      if (this.screen !== "playing") return;
      this.openConceptModal("tutorial_intro");
    }
    openConceptModal(id) {
      this.activeConceptId = id;
      this.modalPaused = true;
      this.bus.emit("concept", CONCEPT_GUIDES[id]);
    }
    handleConceptPrimary() {
      const id = this.activeConceptId;
      this.activeConceptId = null;
      this.bus.emit("conceptClose");
      if (id === "tutorial_intro" && this.tutorialStep === 1) {
        this.tutorialStep = 2;
        this.modalPaused = false;
        this.spawnTutorialCard();
        this.bus.emit(
          "tutorialLive",
          "<strong>Step 2 of 3 \xB7 Try It!</strong> Drag this note into the <strong>Inside Control</strong> ring (or press \u2190)."
        );
        return;
      }
      if (id === "tutorial_flow" && this.tutorialStep === 3) {
        this.tutorialStep = 0;
        this.profile.tutorialCompleted = true;
        void saveProfile(this.profile);
        this.modalPaused = false;
        this.spawnTimer = 0.15;
        this.spawnNextCard();
        return;
      }
      if (id === "advanced_tier" && this.pendingSummary) {
        const summary = this.pendingSummary;
        this.pendingSummary = null;
        this.bus.emit("summary", summary);
        return;
      }
      this.modalPaused = false;
    }
    skipTutorial() {
      this.activeConceptId = null;
      this.tutorialStep = 0;
      this.modalPaused = false;
      this.profile.tutorialCompleted = true;
      void saveProfile(this.profile);
      this.guideArrowGfx.clear();
      this.bus.emit("conceptClose");
      this.bus.emit("tutorialLive", null);
      this.clearAllCards();
      if (this.screen === "playing") {
        this.spawnNextCard();
      }
    }
    sortFrontCard(side) {
      if (this.screen !== "playing" || this.modalPaused) return false;
      const candidate = this.cards.filter((c) => !c.dragging).sort((a, b) => b.progress - a.progress)[0];
      if (!candidate) return false;
      sound.unlockAndStartBgm();
      this.evaluateCardSort(candidate, side);
      return true;
    }
    // ===================== CARD SPAWNING & EVALUATION =====================
    spawnTutorialCard() {
      this.clearAllCards();
      const card = this.createCardObject(TUTORIAL_SAMPLE_ITEM, 0.45, true);
      this.cards.push(card);
    }
    spawnNextCard() {
      if (this.deckIndex >= this.deck.length) return;
      if (this.cards.length >= 3) return;
      if (this.cards.some((c) => !c.dragging && c.progress < 0.36)) return;
      const item = this.deck[this.deckIndex++];
      const card = this.createCardObject(item, 0.02, false);
      this.cards.push(card);
      this.spawnTimer = this.focusSparkRemaining > 0 ? 1.85 : this.tier === "advanced" ? 2.55 : 2.95;
    }
    createCardObject(item, startProgress, isTutorialCard) {
      const L = this.layout;
      const container = this.add.container(L.conveyorX, L.conveyorStartY).setDepth(20);
      const glow = this.add.graphics();
      const bg = this.add.image(0, 0, "stressor_note").setOrigin(0.5);
      const catText = this.add.text(0, -68, item.category.toUpperCase(), {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: "15px",
        color: "#5b7e6b",
        letterSpacing: 2
      }).setOrigin(0.5);
      const bodyText = this.add.text(0, 8, item.text, {
        fontFamily: "Spectral, serif",
        fontSize: "23px",
        fontStyle: "bold",
        color: "#25312c",
        align: "center",
        wordWrap: { width: 326, useAdvancedWrap: true },
        lineSpacing: 4
      }).setOrigin(0.5);
      container.add([glow, bg, catText, bodyText]);
      container.setScale(L.cardScale);
      container.setSize(384, 213);
      container.setInteractive({ useHandCursor: true, draggable: true });
      const laneOffset = isTutorialCard ? 0 : import_phaser.default.Math.FloatBetween(-16, 16);
      const card = {
        item,
        container,
        bg,
        glow,
        catText,
        bodyText,
        progress: startProgress,
        laneOffset,
        dragging: false,
        hadMistake: false,
        isTutorialCard,
        wobbleTime: 0
      };
      const pos = this.getCardTrackPos(card);
      container.setPosition(pos.x, pos.y);
      container.setAlpha(0);
      this.tweens.add({
        targets: container,
        alpha: 1,
        duration: 240,
        ease: "Quad.easeOut"
      });
      return card;
    }
    getCardTrackPos(card) {
      const L = this.layout;
      const y = import_phaser.default.Math.Linear(L.conveyorStartY + 46, L.conveyorEndY - 46, card.progress);
      let breezeShift = 0;
      if (this.calmBreezeRemaining > 0 && !card.isTutorialCard) {
        const maxShift = L.isPortrait ? L.w * 0.14 : Math.min(95, L.w * 0.085);
        breezeShift = card.item.side === "inside" ? -maxShift : maxShift;
      }
      const x = L.conveyorX + card.laneOffset + breezeShift;
      return { x, y };
    }
    evaluateCardSort(card, chosenSide) {
      const isCorrect = card.item.side === chosenSide;
      const ringX = chosenSide === "inside" ? this.layout.insideX : this.layout.outsideX;
      const ringY = chosenSide === "inside" ? this.layout.insideY : this.layout.outsideY;
      if (isCorrect) {
        this.cards = this.cards.filter((c) => c !== card);
        card.container.disableInteractive();
        sound.playSfx("correct", Math.min(1.24, 1 + this.streak * 0.03));
        this.triggerCompassPulse(chosenSide);
        this.spawnCalmTokenArc(ringX, ringY);
        this.tweens.add({
          targets: card.container,
          x: ringX,
          y: ringY,
          scale: this.layout.cardScale * 0.32,
          alpha: 0,
          duration: 260,
          ease: "Quad.easeIn",
          onComplete: () => card.container.destroy()
        });
        if (card.isTutorialCard) {
          this.guideArrowGfx.clear();
          this.bus.emit("tutorialLive", null);
          this.tutorialStep = 3;
          this.time.delayedCall(340, () => {
            this.openConceptModal("tutorial_flow");
          });
          return;
        }
        this.sortedCount += 1;
        this.streak += 1;
        this.sessionBestStreak = Math.max(this.sessionBestStreak, this.streak);
        const tokenGain = this.focusSparkRemaining > 0 ? 2 : 1;
        this.calmTokens += tokenGain;
        this.profile.totalCalmTokens += tokenGain;
        this.profile.bestStreak = Math.max(this.profile.bestStreak, this.sessionBestStreak);
        if (card.item.side === "inside" || this.collectedActionTips.length < 3) {
          if (!this.collectedActionTips.includes(card.item.actionTip)) {
            this.collectedActionTips.push(card.item.actionTip);
          }
        }
        if (this.focusSparkRemaining <= 0) {
          this.calmEnergy = Math.min(100, this.calmEnergy + 20);
          if (this.calmEnergy >= 100) {
            this.activateFocusSpark();
          }
        }
        if (this.streak >= this.nextBreezeStreakThreshold) {
          this.nextBreezeStreakThreshold += 4;
          this.activateCalmBreeze();
        }
        this.emitHud();
        if (this.sortedCount >= this.sessionTotal) {
          this.completeSession();
        } else if (this.cards.length === 0) {
          this.spawnTimer = 0.2;
        }
      } else {
        sound.playSfx("hint");
        if (!card.isTutorialCard) {
          this.mistakes += 1;
          card.hadMistake = true;
          this.streak = 0;
          this.nextBreezeStreakThreshold = 4;
          this.calmEnergy = Math.max(0, this.calmEnergy - 15);
          this.emitHud();
        }
        const targetLabel = card.item.side === "inside" ? "Inside Control" : "Outside Control";
        this.bus.emit("hint", `Try ${targetLabel}`, card.item.hint);
        card.container.setDepth(20);
        const pos = this.getCardTrackPos(card);
        this.tweens.add({
          targets: card.container,
          x: pos.x,
          y: pos.y,
          scale: this.layout.cardScale,
          angle: { from: -5, to: 0 },
          duration: 280,
          ease: "Back.easeOut"
        });
      }
    }
    activateFocusSpark() {
      this.focusSparkRemaining = 9;
      sound.playSfx("focus_spark");
      this.pulses.push({
        x: this.layout.centerX,
        y: this.layout.centerY,
        radius: 26,
        maxRadius: Math.max(this.layout.w, this.layout.h) * 0.45,
        alpha: 0.65,
        color: 14728817
      });
      if (!this.profile.seenConcepts.includes("focus_spark")) {
        this.profile.seenConcepts.push("focus_spark");
        void saveProfile(this.profile);
        this.openConceptModal("focus_spark");
      }
    }
    activateCalmBreeze() {
      this.calmBreezeRemaining = 7;
      sound.playSfx("calm_breeze");
      if (!this.profile.seenConcepts.includes("calm_breeze")) {
        this.profile.seenConcepts.push("calm_breeze");
        void saveProfile(this.profile);
        this.openConceptModal("calm_breeze");
      }
    }
    triggerCompassPulse(side) {
      this.needleTargetAngle = 0;
      this.needleFlashAlpha = 1;
      this.tweens.killTweensOf(this.compassNeedle);
      this.compassNeedle.setAngle(side === "inside" ? -28 : 28);
      this.tweens.add({
        targets: this.compassNeedle,
        angle: 0,
        duration: 520,
        ease: "Elastic.easeOut"
      });
      this.pulses.push({
        x: this.layout.centerX,
        y: this.layout.centerY,
        radius: 28,
        maxRadius: this.layout.ringRadius * 2.4,
        alpha: 0.55,
        color: 6461815
      });
      const ringX = side === "inside" ? this.layout.insideX : this.layout.outsideX;
      const ringY = side === "inside" ? this.layout.insideY : this.layout.outsideY;
      this.pulses.push({
        x: ringX,
        y: ringY,
        radius: this.layout.ringRadius * 0.72,
        maxRadius: this.layout.ringRadius * 1.45,
        alpha: 0.5,
        color: side === "inside" ? 6461815 : 7049128
      });
    }
    spawnCalmTokenArc(fromX, fromY) {
      const token = this.add.image(fromX, fromY, "calm_token").setDepth(45).setScale(0.18);
      const destX = this.layout.w - 110;
      const destY = 34;
      this.tweens.add({
        targets: token,
        x: destX,
        y: destY,
        scale: { from: 0.24, to: 0.11 },
        angle: 180,
        duration: 540,
        ease: "Cubic.easeInOut",
        onComplete: () => token.destroy()
      });
    }
    completeSession() {
      this.screen = "gameover";
      const isPerfect = this.mistakes === 0;
      const newlyUnlockedAdvanced = isPerfect && !this.profile.advancedUnlocked;
      this.profile.sessionsCompleted += 1;
      if (isPerfect) {
        this.profile.perfectSessions += 1;
        this.profile.advancedUnlocked = true;
        sound.playSfx("perfect_echo");
        for (let i = 0; i < 3; i++) {
          this.time.delayedCall(i * 220, () => {
            this.pulses.push({
              x: this.layout.centerX,
              y: this.layout.centerY,
              radius: 24,
              maxRadius: Math.max(this.layout.w, this.layout.h) * 0.52,
              alpha: 0.6,
              color: i === 1 ? 14728817 : 6461815
            });
          });
        }
      } else {
        sound.playSfx("focus_spark");
      }
      const totalAttempts = this.sortedCount + this.mistakes;
      const accuracy = totalAttempts > 0 ? Math.round(this.sortedCount / totalAttempts * 100) : 100;
      const actionTips = this.collectedActionTips.slice(0, 3);
      if (actionTips.length === 0) {
        actionTips.push("Take three slow breaths before starting your next homework or chore.");
      }
      const summary = {
        tier: this.tier,
        tokensEarned: this.calmTokens,
        sortedCount: this.sortedCount,
        mistakes: this.mistakes,
        accuracy,
        bestStreak: this.sessionBestStreak,
        isPerfect,
        newlyUnlockedAdvanced,
        actionTips
      };
      if (newlyUnlockedAdvanced && !this.profile.seenConcepts.includes("advanced_tier")) {
        this.profile.seenConcepts.push("advanced_tier");
        this.pendingSummary = summary;
        void saveProfile(this.profile);
        this.time.delayedCall(450, () => {
          this.openConceptModal("advanced_tier");
        });
      } else {
        void saveProfile(this.profile);
        this.time.delayedCall(450, () => {
          this.bus.emit("summary", summary);
        });
      }
    }
    clearAllCards() {
      for (const c of this.cards) {
        c.container.destroy();
      }
      this.cards = [];
    }
    // ===================== UPDATE & DETERMINISTIC STEP =====================
    stepSimulation(dt) {
      this.elapsedTime += dt;
      this.compassRose.rotation += dt * (this.focusSparkRemaining > 0 ? 0.14 : 0.045);
      if (this.needleFlashAlpha > 0) {
        this.needleFlashAlpha = Math.max(0, this.needleFlashAlpha - dt * 1.9);
        this.compassRose.setTint(
          import_phaser.default.Display.Color.Interpolate.ColorWithColor(
            import_phaser.default.Display.Color.ValueToColor(16777215),
            import_phaser.default.Display.Color.ValueToColor(10215605),
            100,
            Math.round(this.needleFlashAlpha * 100)
          ).color
        );
      } else if (this.focusSparkRemaining > 0) {
        const glowPulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 6);
        this.compassRose.setTint(
          import_phaser.default.Display.Color.Interpolate.ColorWithColor(
            import_phaser.default.Display.Color.ValueToColor(16777215),
            import_phaser.default.Display.Color.ValueToColor(16179104),
            100,
            Math.round(glowPulse * 55)
          ).color
        );
      } else {
        this.compassRose.clearTint();
      }
      this.pulseGfx.clear();
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.radius += dt * 320;
        p.alpha -= dt * 0.72;
        if (p.alpha <= 0 || p.radius >= p.maxRadius) {
          this.pulses.splice(i, 1);
          continue;
        }
        this.pulseGfx.lineStyle(3.5, p.color, p.alpha);
        this.pulseGfx.strokeCircle(p.x, p.y, p.radius);
        this.pulseGfx.fillStyle(p.color, p.alpha * 0.14);
        this.pulseGfx.fillCircle(p.x, p.y, p.radius * 0.96);
      }
      this.guideArrowGfx.clear();
      if (this.tutorialStep === 2 && this.cards.length > 0 && !this.cards[0].dragging) {
        const c = this.cards[0].container;
        const pulse = 0.65 + 0.35 * Math.sin(this.elapsedTime * 5);
        const tx = this.layout.insideX + this.layout.ringRadius * 0.45;
        const ty = this.layout.insideY;
        const sx = c.x - (this.layout.isPortrait ? 20 : 86);
        const sy = c.y + (this.layout.isPortrait ? 38 : 0);
        const ang = Math.atan2(ty - sy, tx - sx);
        this.guideArrowGfx.lineStyle(3.5, 4946526, pulse);
        this.guideArrowGfx.beginPath();
        this.guideArrowGfx.moveTo(sx, sy);
        this.guideArrowGfx.lineTo(tx, ty);
        this.guideArrowGfx.moveTo(tx - Math.cos(ang - 0.5) * 14, ty - Math.sin(ang - 0.5) * 14);
        this.guideArrowGfx.lineTo(tx, ty);
        this.guideArrowGfx.lineTo(tx - Math.cos(ang + 0.5) * 14, ty - Math.sin(ang + 0.5) * 14);
        this.guideArrowGfx.strokePath();
      }
      this.breezeGfx.clear();
      if (this.calmBreezeRemaining > 0 && !this.modalPaused) {
        this.breezePhase += dt * 2.8;
        this.drawCalmBreezeRibbons();
      }
      if (this.screen !== "playing" || this.modalPaused) {
        return;
      }
      this.pollQuickSortInputs(dt);
      let hudDirty = false;
      if (this.focusSparkRemaining > 0) {
        this.focusSparkRemaining = Math.max(0, this.focusSparkRemaining - dt);
        this.calmEnergy = this.focusSparkRemaining / 9 * 100;
        hudDirty = true;
      }
      if (this.calmBreezeRemaining > 0) {
        this.calmBreezeRemaining = Math.max(0, this.calmBreezeRemaining - dt);
        hudDirty = true;
      }
      if (hudDirty) {
        this.emitHud();
      }
      if (this.tutorialStep === 2) {
        for (const card of this.cards) {
          if (!card.dragging) {
            const base = this.getCardTrackPos(card);
            card.container.setPosition(base.x, base.y + Math.sin(this.elapsedTime * 2.5) * 5);
          }
        }
        return;
      }
      const spawnInterval = this.focusSparkRemaining > 0 ? 1.85 : this.tier === "advanced" ? 2.55 : 2.95;
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.deckIndex < this.deck.length && this.cards.length < 3) {
        this.spawnNextCard();
        this.spawnTimer = spawnInterval;
      }
      const speedMult = this.focusSparkRemaining > 0 ? 1.45 : this.tier === "advanced" ? 1.12 : 1;
      const baseProgressSpeed = 0.082 * speedMult;
      for (const card of this.cards) {
        if (card.dragging) continue;
        card.progress += baseProgressSpeed * dt;
        if (card.progress > 1) {
          card.progress = 0;
        }
        const target = this.getCardTrackPos(card);
        card.container.x = import_phaser.default.Math.Linear(card.container.x, target.x, Math.min(1, dt * 6.5));
        card.container.y = import_phaser.default.Math.Linear(card.container.y, target.y, Math.min(1, dt * 8.5));
        card.glow.clear();
        if (this.calmBreezeRemaining > 0) {
          const tint = card.item.side === "inside" ? 6461815 : 7049128;
          card.glow.lineStyle(5, tint, 0.55);
          card.glow.strokeRoundedRect(-194, -108, 388, 216, 16);
        } else if (this.focusSparkRemaining > 0) {
          card.glow.lineStyle(4, 14728817, 0.5);
          card.glow.strokeRoundedRect(-194, -108, 388, 216, 16);
        }
      }
    }
    drawCalmBreezeRibbons() {
      const L = this.layout;
      const g = this.breezeGfx;
      const alpha = Math.min(0.42, this.calmBreezeRemaining * 0.25);
      for (let r = 0; r < 3; r++) {
        const yBase = L.conveyorStartY + (L.conveyorEndY - L.conveyorStartY) * (0.22 + r * 0.28);
        g.lineStyle(2.5, r % 2 === 0 ? 7183488 : 8560819, alpha);
        g.beginPath();
        const steps = 20;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = L.w * 0.14 + t * L.w * 0.72;
          const y = yBase + Math.sin(t * Math.PI * 3 + this.breezePhase + r * 1.4) * 16;
          if (i === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.strokePath();
      }
    }
    pollQuickSortInputs(dt) {
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown -= dt;
      }
      if (this.keyLeft && import_phaser.default.Input.Keyboard.JustDown(this.keyLeft) || this.keyA && import_phaser.default.Input.Keyboard.JustDown(this.keyA)) {
        this.sortFrontCard("inside");
        return;
      }
      if (this.keyRight && import_phaser.default.Input.Keyboard.JustDown(this.keyRight) || this.keyD && import_phaser.default.Input.Keyboard.JustDown(this.keyD)) {
        this.sortFrontCard("outside");
        return;
      }
      if (this.gamepadCooldown <= 0 && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        for (const pad of pads) {
          if (!pad) continue;
          const axisX = pad.axes?.[0] ?? 0;
          const dpadLeft = pad.buttons?.[14]?.pressed;
          const dpadRight = pad.buttons?.[15]?.pressed;
          if (axisX < -0.6 || dpadLeft) {
            this.sortFrontCard("inside");
            this.gamepadCooldown = 0.28;
            break;
          } else if (axisX > 0.6 || dpadRight) {
            this.sortFrontCard("outside");
            this.gamepadCooldown = 0.28;
            break;
          }
        }
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    emitHud() {
      this.bus.emit("hud", {
        tier: this.tier,
        sortedCount: this.sortedCount,
        sessionTotal: this.sessionTotal,
        streak: this.streak,
        calmEnergy: this.calmEnergy,
        calmTokens: this.calmTokens,
        focusSparkActive: this.focusSparkRemaining > 0,
        focusSparkRemaining: this.focusSparkRemaining,
        calmBreezeActive: this.calmBreezeRemaining > 0,
        calmBreezeRemaining: this.calmBreezeRemaining
      });
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        score: this.calmTokens,
        lives: Math.max(1, 3 - this.mistakes),
        calmTokens: this.calmTokens,
        calmEnergy: Math.round(this.calmEnergy),
        streak: this.streak,
        bestStreak: this.sessionBestStreak,
        mistakes: this.mistakes,
        sortedCount: this.sortedCount,
        sessionTotal: this.sessionTotal,
        tier: this.tier,
        advancedUnlocked: this.profile.advancedUnlocked,
        focusSparkActive: this.focusSparkRemaining > 0,
        calmBreezeActive: this.calmBreezeRemaining > 0,
        tutorialStep: this.tutorialStep,
        modalOpen: this.modalPaused,
        activeCards: this.cards.length,
        player: {
          x: Math.round(this.layout?.centerX ?? 0),
          y: Math.round(this.layout?.centerY ?? 0)
        }
      };
    }
  };

  // src/ui/OverlayManager.ts
  var OverlayManager = class {
    callbacks;
    selectedTier = "foundations";
    hintTimer = null;
    hudTopWrap = document.getElementById("hud-top-wrap");
    hudTier = document.getElementById("hud-tier");
    valProgress = document.getElementById("val-progress");
    valStreak = document.getElementById("val-streak");
    hudEnergy = document.getElementById("hud-energy");
    valEnergyFill = document.getElementById("val-energy-fill");
    valTokens = document.getElementById("val-tokens");
    statusBannerSlot = document.getElementById("status-banner-slot");
    btnHelp = document.getElementById("btn-help");
    btnMute = document.getElementById("btn-mute");
    titleModal = document.getElementById("title-modal");
    tierFoundationsBtn = document.getElementById("tier-foundations");
    tierAdvancedBtn = document.getElementById("tier-advanced");
    tierAdvSub = document.getElementById("tier-adv-sub");
    btnStartGame = document.getElementById("btn-start-game");
    titleControlHint = document.getElementById("title-control-hint");
    conceptModal = document.getElementById("concept-modal");
    conceptEyebrow = document.getElementById("concept-eyebrow");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptExtra = document.getElementById("concept-extra");
    btnConceptPrimary = document.getElementById("btn-concept-primary");
    btnConceptSecondary = document.getElementById("btn-concept-secondary");
    tutorialLiveBar = document.getElementById("tutorial-live-bar");
    tutLiveText = document.getElementById("tut-live-text");
    btnSkipTutLive = document.getElementById("btn-skip-tut-live");
    hintToast = document.getElementById("hint-toast");
    hintTitle = document.getElementById("hint-title");
    hintBody = document.getElementById("hint-body");
    summaryModal = document.getElementById("summary-modal");
    summaryPerfectBadge = document.getElementById("summary-perfect-badge");
    summaryTitle = document.getElementById("summary-title");
    summarySubtitle = document.getElementById("summary-subtitle");
    sumTokens = document.getElementById("sum-tokens");
    sumAccuracy = document.getElementById("sum-accuracy");
    sumStreak = document.getElementById("sum-streak");
    summaryActionList = document.getElementById("summary-action-list");
    btnSummaryHome = document.getElementById("btn-summary-home");
    btnSummaryNext = document.getElementById("btn-summary-next");
    lastBannerKey = "";
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.bindEvents();
      this.updatePointerCopy();
    }
    updatePointerCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (isCoarse) {
        this.titleControlHint.textContent = "Drag each note with your finger into the matching ring";
      } else {
        this.titleControlHint.textContent = "Drag notes into the matching ring (or press \u2190 / \u2192 keys)";
      }
    }
    bindEvents() {
      this.tierFoundationsBtn.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.selectTier("foundations");
      });
      this.tierAdvancedBtn.addEventListener("click", () => {
        if (this.tierAdvancedBtn.disabled) return;
        this.callbacks.onClickSfx();
        this.selectTier("advanced");
      });
      this.btnStartGame.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onStartGame(this.selectedTier);
      });
      this.btnHelp.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onOpenHelp();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.setMutedVisual(muted);
      });
      this.btnConceptPrimary.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onConceptPrimary();
      });
      this.btnConceptSecondary.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onConceptSecondary();
      });
      this.btnSkipTutLive.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onSkipLiveTutorial();
      });
      this.btnSummaryNext.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onSummaryNext();
      });
      this.btnSummaryHome.addEventListener("click", () => {
        this.callbacks.onClickSfx();
        this.callbacks.onSummaryHome();
      });
    }
    selectTier(tier) {
      this.selectedTier = tier;
      this.tierFoundationsBtn.classList.toggle("active", tier === "foundations");
      this.tierAdvancedBtn.classList.toggle("active", tier === "advanced");
    }
    setAdvancedUnlocked(unlocked) {
      this.tierAdvancedBtn.disabled = !unlocked;
      this.tierAdvSub.textContent = unlocked ? "Nuanced Life & Action Plan" : "Perfect Session to Unlock";
    }
    setMutedVisual(muted) {
      this.btnMute.textContent = muted ? "\u2715" : "\u266A";
      this.btnMute.setAttribute("aria-label", muted ? "Unmute Sound" : "Mute Sound");
    }
    showTitle(advancedUnlocked) {
      this.setAdvancedUnlocked(advancedUnlocked);
      this.titleModal.classList.remove("hidden");
      this.hudTopWrap.classList.add("hidden");
      this.conceptModal.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.hideTutorialLiveBar();
      this.hideHint();
    }
    showGameplayHud() {
      this.titleModal.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.hudTopWrap.classList.remove("hidden");
    }
    updateHud(snap) {
      this.hudTier.textContent = snap.tier === "advanced" ? "Advanced Practice" : "Foundations";
      this.valProgress.textContent = `${snap.sortedCount} / ${snap.sessionTotal}`;
      this.valStreak.textContent = `${snap.streak}`;
      this.valTokens.textContent = `${snap.calmTokens}`;
      this.valEnergyFill.style.width = `${Math.max(0, Math.min(100, Math.round(snap.calmEnergy)))}%`;
      this.hudEnergy.classList.toggle("spark-active", snap.focusSparkActive);
      let bannerKey = "";
      let bannerHtml = "";
      if (snap.focusSparkActive) {
        bannerKey = "spark";
        bannerHtml = `<div class="status-banner">\u2726 Focus Spark Active \u2014 Rapid Sorting &amp; 2\xD7 Calm Tokens!</div>`;
      } else if (snap.calmBreezeActive) {
        bannerKey = "breeze";
        bannerHtml = `<div class="status-banner breeze">\u2248 Calm Breeze \u2014 Matching Notes Grouping Together</div>`;
      }
      if (bannerKey !== this.lastBannerKey) {
        this.lastBannerKey = bannerKey;
        this.statusBannerSlot.innerHTML = bannerHtml;
      }
    }
    showConceptModal(guide) {
      this.conceptEyebrow.textContent = guide.eyebrow;
      this.conceptTitle.textContent = guide.title;
      this.conceptBody.textContent = guide.body;
      if (guide.bullets && guide.bullets.length > 0) {
        const items = guide.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("");
        this.conceptExtra.innerHTML = `<div class="action-plan-box"><ul>${items}</ul></div>`;
      } else {
        this.conceptExtra.innerHTML = "";
      }
      this.btnConceptPrimary.textContent = guide.primaryLabel;
      if (guide.secondaryLabel) {
        this.btnConceptSecondary.textContent = guide.secondaryLabel;
        this.btnConceptSecondary.classList.remove("hidden");
      } else {
        this.btnConceptSecondary.classList.add("hidden");
      }
      this.conceptModal.classList.remove("hidden");
    }
    hideConceptModal() {
      this.conceptModal.classList.add("hidden");
    }
    showTutorialLiveBar(htmlMessage) {
      this.tutLiveText.innerHTML = htmlMessage;
      this.tutorialLiveBar.classList.remove("hidden");
    }
    hideTutorialLiveBar() {
      this.tutorialLiveBar.classList.add("hidden");
    }
    showHint(title, message, durationMs = 5200) {
      this.hintTitle.textContent = title;
      this.hintBody.textContent = message;
      this.hintToast.classList.remove("hidden");
      if (this.hintTimer !== null) {
        window.clearTimeout(this.hintTimer);
      }
      this.hintTimer = window.setTimeout(() => {
        this.hideHint();
      }, durationMs);
    }
    hideHint() {
      this.hintToast.classList.add("hidden");
      if (this.hintTimer !== null) {
        window.clearTimeout(this.hintTimer);
        this.hintTimer = null;
      }
    }
    showSummary(data) {
      this.hideHint();
      this.hideTutorialLiveBar();
      this.conceptModal.classList.add("hidden");
      this.summaryPerfectBadge.classList.toggle("hidden", !data.isPerfect);
      if (data.isPerfect) {
        this.summaryTitle.textContent = "Serene Mastery!";
        this.summarySubtitle.textContent = data.newlyUnlockedAdvanced ? "Not a single mistake! A serene echo chime unlocked the Advanced Practice Tier." : "Zero mistakes! Your Circle of Control focus was crystal clear.";
      } else {
        this.summaryTitle.textContent = "Session Complete";
        this.summarySubtitle.textContent = "Great mindfulness practice. Every hint strengthens how quickly you spot what is up to you.";
      }
      this.sumTokens.textContent = `${data.tokensEarned}`;
      this.sumAccuracy.textContent = `${data.accuracy}%`;
      this.sumStreak.textContent = `${data.bestStreak}`;
      this.summaryActionList.innerHTML = data.actionTips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join("");
      if (data.newlyUnlockedAdvanced && data.tier === "foundations") {
        this.btnSummaryNext.textContent = "Try Advanced Tier";
      } else {
        this.btnSummaryNext.textContent = "Practice Again";
      }
      this.summaryModal.classList.remove("hidden");
    }
    hideSummary() {
      this.summaryModal.classList.add("hidden");
    }
  };
  function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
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
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f?.u0 === 0 && f?.v0 === 1 && f?.u1 === 1 && f?.v1 === 0;
      if (submitter._renderOptions) {
        submitter._renderOptions.wrapFrame = !hwRepeat;
      }
      if (hwRepeat && this.uvMatrix) {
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
    void sound.init();
    const compassScene = new CompassScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#f6f3eb",
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      callbacks: {
        postBoot: (g) => {
          enableTileSpriteHardwareRepeat(g);
          const canvas = g.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
          }
        }
      },
      scene: [compassScene]
    });
    let lastSummaryNextTier = "foundations";
    const overlay = new OverlayManager({
      onStartGame: (tier) => {
        overlay.showGameplayHud();
        compassScene.startSession(tier);
      },
      onToggleMute: () => sound.toggleMute(),
      onOpenHelp: () => {
        compassScene.openHelpModal();
      },
      onConceptPrimary: () => {
        compassScene.handleConceptPrimary();
      },
      onConceptSecondary: () => {
        compassScene.skipTutorial();
      },
      onSkipLiveTutorial: () => {
        compassScene.skipTutorial();
      },
      onSummaryNext: () => {
        overlay.hideSummary();
        overlay.showGameplayHud();
        compassScene.startSession(lastSummaryNextTier, true);
      },
      onSummaryHome: () => {
        overlay.hideSummary();
        compassScene.showTitleScreen();
      },
      onClickSfx: () => {
        sound.unlockAndStartBgm();
        sound.playSfx("click");
      }
    });
    overlay.setMutedVisual(sound.isMuted());
    compassScene.bus.on("ready", (profile) => {
      overlay.setAdvancedUnlocked(profile.advancedUnlocked);
    });
    compassScene.bus.on("title", (advancedUnlocked) => {
      overlay.showTitle(advancedUnlocked);
    });
    compassScene.bus.on("hud", (snap) => {
      overlay.updateHud(snap);
    });
    compassScene.bus.on("concept", (guide) => {
      overlay.showConceptModal(guide);
    });
    compassScene.bus.on("conceptClose", () => {
      overlay.hideConceptModal();
    });
    compassScene.bus.on("tutorialLive", (msg) => {
      if (msg) {
        overlay.showTutorialLiveBar(msg);
      } else {
        overlay.hideTutorialLiveBar();
      }
    });
    compassScene.bus.on("hint", (title, msg) => {
      overlay.showHint(title, msg);
    });
    compassScene.bus.on("summary", (summary) => {
      lastSummaryNextTier = summary.newlyUnlockedAdvanced ? "advanced" : summary.tier;
      overlay.showSummary(summary);
    });
    window.game = {
      get state() {
        return compassScene.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          compassScene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("CompassScene");
      },
      resume() {
        game.scene.resume("CompassScene");
      },
      startSession(tier) {
        overlay.showGameplayHud();
        compassScene.startSession(tier ?? "foundations", true);
      },
      skipTutorial() {
        compassScene.skipTutorial();
      },
      sortFrontCard(side) {
        return compassScene.sortFrontCard(side);
      },
      triggerConcept(id) {
        compassScene.openConceptModal(id);
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUNBMHl6Ni9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL0NvbXBhc3NTY2VuZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9kYXRhL3N0cmVzc29ycy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIiwgIi4uL3NyYy91aS9PdmVybGF5TWFuYWdlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQ29tcGFzc1NjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQ29tcGFzc1NjZW5lJztcbmltcG9ydCB7IE92ZXJsYXlNYW5hZ2VyIH0gZnJvbSAnLi91aS9PdmVybGF5TWFuYWdlcic7XG5pbXBvcnQgeyBzb3VuZCB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBQcmFjdGljZVRpZXIgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7IHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKGs6IHN0cmluZykgPT4gdW5rbm93biB9IH0pPy5yZW5kZXJOb2RlcztcbiAgY29uc3Qgc3VibWl0dGVyID0gbm9kZXM/LmdldE5vZGU/LignU3VibWl0dGVyVGlsZVNwcml0ZScpIGFzIHsgX3JlbmRlck9wdGlvbnM/OiB7IHdyYXBGcmFtZTogYm9vbGVhbiB9IH0gfCB1bmRlZmluZWQ7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHtcbiAgICAgICAgX2h3UmVwZWF0UGF0Y2hlZD86IGJvb2xlYW47XG4gICAgICAgIHJ1bjogKGN0eDogdW5rbm93biwgZ286IHsgaXNDcm9wcGVkPzogYm9vbGVhbiB9LCBlbDogdW5rbm93bikgPT4gdm9pZDtcbiAgICAgICAgZnJhbWU/OiB7XG4gICAgICAgICAgc291cmNlPzogeyBnbFRleHR1cmU/OiB7IHdyYXBTOiBudW1iZXI7IHdyYXBUOiBudW1iZXIgfSB9O1xuICAgICAgICAgIHUwOiBudW1iZXI7XG4gICAgICAgICAgdjA6IG51bWJlcjtcbiAgICAgICAgICB1MTogbnVtYmVyO1xuICAgICAgICAgIHYxOiBudW1iZXI7XG4gICAgICAgIH07XG4gICAgICAgIHV2TWF0cml4PzogeyBxdWFkOiBudW1iZXJbXSB9O1xuICAgICAgfVxuICAgIHwgdW5kZWZpbmVkO1xuICBpZiAoIXN1Ym1pdHRlciB8fCAhdGV4dHVyZXIgfHwgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCkgcmV0dXJuO1xuICB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkID0gdHJ1ZTtcbiAgY29uc3Qgb3JpZ1J1biA9IHRleHR1cmVyLnJ1bjtcbiAgdGV4dHVyZXIucnVuID0gZnVuY3Rpb24gKGN0eCwgZ28sIGVsKSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmPy51MCA9PT0gMCAmJlxuICAgICAgZj8udjAgPT09IDEgJiZcbiAgICAgIGY/LnUxID09PSAxICYmXG4gICAgICBmPy52MSA9PT0gMDtcbiAgICBpZiAoc3VibWl0dGVyLl9yZW5kZXJPcHRpb25zKSB7XG4gICAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIH1cbiAgICBpZiAoaHdSZXBlYXQgJiYgdGhpcy51dk1hdHJpeCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGlmIGZvbnQgbG9hZGluZyBwcm9taXNlIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICB2b2lkIHNvdW5kLmluaXQoKTtcblxuICBjb25zdCBjb21wYXNzU2NlbmUgPSBuZXcgQ29tcGFzc1NjZW5lKCk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1yb290JyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnI2Y2ZjNlYicsXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICBjYWxsYmFja3M6IHtcbiAgICAgIHBvc3RCb290OiAoZykgPT4ge1xuICAgICAgICBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZyk7XG4gICAgICAgIGNvbnN0IGNhbnZhcyA9IGcuY2FudmFzO1xuICAgICAgICBpZiAoY2FudmFzKSB7XG4gICAgICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0sXG4gICAgc2NlbmU6IFtjb21wYXNzU2NlbmVdLFxuICB9KTtcblxuICBsZXQgbGFzdFN1bW1hcnlOZXh0VGllcjogUHJhY3RpY2VUaWVyID0gJ2ZvdW5kYXRpb25zJztcblxuICBjb25zdCBvdmVybGF5ID0gbmV3IE92ZXJsYXlNYW5hZ2VyKHtcbiAgICBvblN0YXJ0R2FtZTogKHRpZXIpID0+IHtcbiAgICAgIG92ZXJsYXkuc2hvd0dhbWVwbGF5SHVkKCk7XG4gICAgICBjb21wYXNzU2NlbmUuc3RhcnRTZXNzaW9uKHRpZXIpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiBzb3VuZC50b2dnbGVNdXRlKCksXG4gICAgb25PcGVuSGVscDogKCkgPT4ge1xuICAgICAgY29tcGFzc1NjZW5lLm9wZW5IZWxwTW9kYWwoKTtcbiAgICB9LFxuICAgIG9uQ29uY2VwdFByaW1hcnk6ICgpID0+IHtcbiAgICAgIGNvbXBhc3NTY2VuZS5oYW5kbGVDb25jZXB0UHJpbWFyeSgpO1xuICAgIH0sXG4gICAgb25Db25jZXB0U2Vjb25kYXJ5OiAoKSA9PiB7XG4gICAgICBjb21wYXNzU2NlbmUuc2tpcFR1dG9yaWFsKCk7XG4gICAgfSxcbiAgICBvblNraXBMaXZlVHV0b3JpYWw6ICgpID0+IHtcbiAgICAgIGNvbXBhc3NTY2VuZS5za2lwVHV0b3JpYWwoKTtcbiAgICB9LFxuICAgIG9uU3VtbWFyeU5leHQ6ICgpID0+IHtcbiAgICAgIG92ZXJsYXkuaGlkZVN1bW1hcnkoKTtcbiAgICAgIG92ZXJsYXkuc2hvd0dhbWVwbGF5SHVkKCk7XG4gICAgICBjb21wYXNzU2NlbmUuc3RhcnRTZXNzaW9uKGxhc3RTdW1tYXJ5TmV4dFRpZXIsIHRydWUpO1xuICAgIH0sXG4gICAgb25TdW1tYXJ5SG9tZTogKCkgPT4ge1xuICAgICAgb3ZlcmxheS5oaWRlU3VtbWFyeSgpO1xuICAgICAgY29tcGFzc1NjZW5lLnNob3dUaXRsZVNjcmVlbigpO1xuICAgIH0sXG4gICAgb25DbGlja1NmeDogKCkgPT4ge1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNvdW5kLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgfSxcbiAgfSk7XG5cbiAgb3ZlcmxheS5zZXRNdXRlZFZpc3VhbChzb3VuZC5pc011dGVkKCkpO1xuXG4gIGNvbXBhc3NTY2VuZS5idXMub24oJ3JlYWR5JywgKHByb2ZpbGUpID0+IHtcbiAgICBvdmVybGF5LnNldEFkdmFuY2VkVW5sb2NrZWQocHJvZmlsZS5hZHZhbmNlZFVubG9ja2VkKTtcbiAgfSk7XG5cbiAgY29tcGFzc1NjZW5lLmJ1cy5vbigndGl0bGUnLCAoYWR2YW5jZWRVbmxvY2tlZCkgPT4ge1xuICAgIG92ZXJsYXkuc2hvd1RpdGxlKGFkdmFuY2VkVW5sb2NrZWQpO1xuICB9KTtcblxuICBjb21wYXNzU2NlbmUuYnVzLm9uKCdodWQnLCAoc25hcCkgPT4ge1xuICAgIG92ZXJsYXkudXBkYXRlSHVkKHNuYXApO1xuICB9KTtcblxuICBjb21wYXNzU2NlbmUuYnVzLm9uKCdjb25jZXB0JywgKGd1aWRlKSA9PiB7XG4gICAgb3ZlcmxheS5zaG93Q29uY2VwdE1vZGFsKGd1aWRlKTtcbiAgfSk7XG5cbiAgY29tcGFzc1NjZW5lLmJ1cy5vbignY29uY2VwdENsb3NlJywgKCkgPT4ge1xuICAgIG92ZXJsYXkuaGlkZUNvbmNlcHRNb2RhbCgpO1xuICB9KTtcblxuICBjb21wYXNzU2NlbmUuYnVzLm9uKCd0dXRvcmlhbExpdmUnLCAobXNnKSA9PiB7XG4gICAgaWYgKG1zZykge1xuICAgICAgb3ZlcmxheS5zaG93VHV0b3JpYWxMaXZlQmFyKG1zZyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIG92ZXJsYXkuaGlkZVR1dG9yaWFsTGl2ZUJhcigpO1xuICAgIH1cbiAgfSk7XG5cbiAgY29tcGFzc1NjZW5lLmJ1cy5vbignaGludCcsICh0aXRsZSwgbXNnKSA9PiB7XG4gICAgb3ZlcmxheS5zaG93SGludCh0aXRsZSwgbXNnKTtcbiAgfSk7XG5cbiAgY29tcGFzc1NjZW5lLmJ1cy5vbignc3VtbWFyeScsIChzdW1tYXJ5KSA9PiB7XG4gICAgbGFzdFN1bW1hcnlOZXh0VGllciA9IHN1bW1hcnkubmV3bHlVbmxvY2tlZEFkdmFuY2VkID8gJ2FkdmFuY2VkJyA6IHN1bW1hcnkudGllcjtcbiAgICBvdmVybGF5LnNob3dTdW1tYXJ5KHN1bW1hcnkpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nIGFuZCBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBjb21wYXNzU2NlbmUuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29tcGFzc1NjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnQ29tcGFzc1NjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnQ29tcGFzc1NjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydFNlc3Npb24odGllcj86IFByYWN0aWNlVGllcikge1xuICAgICAgb3ZlcmxheS5zaG93R2FtZXBsYXlIdWQoKTtcbiAgICAgIGNvbXBhc3NTY2VuZS5zdGFydFNlc3Npb24odGllciA/PyAnZm91bmRhdGlvbnMnLCB0cnVlKTtcbiAgICB9LFxuICAgIHNraXBUdXRvcmlhbCgpIHtcbiAgICAgIGNvbXBhc3NTY2VuZS5za2lwVHV0b3JpYWwoKTtcbiAgICB9LFxuICAgIHNvcnRGcm9udENhcmQoc2lkZSkge1xuICAgICAgcmV0dXJuIGNvbXBhc3NTY2VuZS5zb3J0RnJvbnRDYXJkKHNpZGUpO1xuICAgIH0sXG4gICAgdHJpZ2dlckNvbmNlcHQoaWQpIHtcbiAgICAgIGNvbXBhc3NTY2VuZS5vcGVuQ29uY2VwdE1vZGFsKGlkKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHtcbiAgYnVpbGRTZXNzaW9uRGVjayxcbiAgQ09OQ0VQVF9HVUlERVMsXG4gIFRVVE9SSUFMX1NBTVBMRV9JVEVNLFxufSBmcm9tICcuLi9kYXRhL3N0cmVzc29ycyc7XG5pbXBvcnQgeyBzb3VuZCB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IGF0dGFjaEF1dG9TYXZlLCBsb2FkUHJvZmlsZSwgc2F2ZVByb2ZpbGUgfSBmcm9tICcuLi9zdG9yYWdlJztcbmltcG9ydCB0eXBlIHtcbiAgQ29uY2VwdEd1aWRlLFxuICBDb25jZXB0SWQsXG4gIENvbnRyb2xTaWRlLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgSHVkU25hcHNob3QsXG4gIFByYWN0aWNlVGllcixcbiAgU2F2ZURhdGEsXG4gIFNlc3Npb25TdW1tYXJ5RGF0YSxcbiAgU3RyZXNzb3JJdGVtLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVFdmVudHMge1xuICByZWFkeTogW1NhdmVEYXRhXTtcbiAgaHVkOiBbSHVkU25hcHNob3RdO1xuICB0aXRsZTogW2Jvb2xlYW5dO1xuICBjb25jZXB0OiBbQ29uY2VwdEd1aWRlXTtcbiAgY29uY2VwdENsb3NlOiBbXTtcbiAgdHV0b3JpYWxMaXZlOiBbc3RyaW5nIHwgbnVsbF07XG4gIGhpbnQ6IFtzdHJpbmcsIHN0cmluZ107XG4gIHN1bW1hcnk6IFtTZXNzaW9uU3VtbWFyeURhdGFdO1xufVxuXG5pbnRlcmZhY2UgQWN0aXZlQ2FyZCB7XG4gIGl0ZW06IFN0cmVzc29ySXRlbTtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBiZzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBnbG93OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGNhdFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBib2R5VGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByb2dyZXNzOiBudW1iZXI7IC8vIDAuLjEgYWxvbmcgY29udmV5b3JcbiAgbGFuZU9mZnNldDogbnVtYmVyO1xuICBkcmFnZ2luZzogYm9vbGVhbjtcbiAgaGFkTWlzdGFrZTogYm9vbGVhbjtcbiAgaXNUdXRvcmlhbENhcmQ/OiBib29sZWFuO1xuICB3b2JibGVUaW1lOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBMYXlvdXRNZXRyaWNzIHtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG4gIGlzUG9ydHJhaXQ6IGJvb2xlYW47XG4gIGNlbnRlclg6IG51bWJlcjtcbiAgY2VudGVyWTogbnVtYmVyO1xuICBjb21wYXNzU2NhbGU6IG51bWJlcjtcbiAgaW5zaWRlWDogbnVtYmVyO1xuICBpbnNpZGVZOiBudW1iZXI7XG4gIG91dHNpZGVYOiBudW1iZXI7XG4gIG91dHNpZGVZOiBudW1iZXI7XG4gIHJpbmdSYWRpdXM6IG51bWJlcjtcbiAgY29udmV5b3JTdGFydFk6IG51bWJlcjtcbiAgY29udmV5b3JFbmRZOiBudW1iZXI7XG4gIGNvbnZleW9yWDogbnVtYmVyO1xuICBjYXJkU2NhbGU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIENvbXBhc3NTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHB1YmxpYyByZWFkb25seSBidXMgPSBuZXcgRXZlbnRFbWl0dGVyPFNjZW5lRXZlbnRzPigpO1xuXG4gIHByaXZhdGUgcHJvZmlsZTogU2F2ZURhdGEgPSB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBhZHZhbmNlZFVubG9ja2VkOiBmYWxzZSxcbiAgICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG4gICAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgICB0b3RhbENhbG1Ub2tlbnM6IDAsXG4gICAgYmVzdFN0cmVhazogMCxcbiAgICBwZXJmZWN0U2Vzc2lvbnM6IDAsXG4gICAgc2Vzc2lvbnNDb21wbGV0ZWQ6IDAsXG4gIH07XG5cbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSB0aWVyOiBQcmFjdGljZVRpZXIgPSAnZm91bmRhdGlvbnMnO1xuICBwcml2YXRlIGRlY2s6IFN0cmVzc29ySXRlbVtdID0gW107XG4gIHByaXZhdGUgZGVja0luZGV4ID0gMDtcbiAgcHJpdmF0ZSBzZXNzaW9uVG90YWwgPSAxMjtcbiAgcHJpdmF0ZSBzb3J0ZWRDb3VudCA9IDA7XG4gIHByaXZhdGUgbWlzdGFrZXMgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgc2Vzc2lvbkJlc3RTdHJlYWsgPSAwO1xuICBwcml2YXRlIGNhbG1FbmVyZ3kgPSAwO1xuICBwcml2YXRlIGNhbG1Ub2tlbnMgPSAwO1xuXG4gIHByaXZhdGUgZm9jdXNTcGFya1JlbWFpbmluZyA9IDA7XG4gIHByaXZhdGUgY2FsbUJyZWV6ZVJlbWFpbmluZyA9IDA7XG4gIHByaXZhdGUgbmV4dEJyZWV6ZVN0cmVha1RocmVzaG9sZCA9IDQ7XG5cbiAgLy8gVHV0b3JpYWwgJiBDb25jZXB0IG1vZGFsIHN0YXRlXG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDsgLy8gMD1ub25lLCAxPWludHJvIG1vZGFsLCAyPWxpdmUgZHJhZyBjYXJkLCAzPWZsb3cgbW9kYWxcbiAgcHJpdmF0ZSBtb2RhbFBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGFjdGl2ZUNvbmNlcHRJZDogQ29uY2VwdElkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGVuZGluZ1N1bW1hcnk6IFNlc3Npb25TdW1tYXJ5RGF0YSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNvbGxlY3RlZEFjdGlvblRpcHM6IHN0cmluZ1tdID0gW107XG5cbiAgcHJpdmF0ZSBzcGF3blRpbWVyID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkVGltZSA9IDA7XG4gIHByaXZhdGUgbmVlZGxlVGFyZ2V0QW5nbGUgPSAwO1xuICBwcml2YXRlIG5lZWRsZUZsYXNoQWxwaGEgPSAwO1xuICBwcml2YXRlIGdhbWVwYWRDb29sZG93biA9IDA7XG5cbiAgcHJpdmF0ZSBsYXlvdXQhOiBMYXlvdXRNZXRyaWNzO1xuXG4gIC8vIERpc3BsYXkgb2JqZWN0c1xuICBwcml2YXRlIG1hcmJsZUJnITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgY29udmV5b3JHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYnJlZXplR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHB1bHNlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGd1aWRlQXJyb3dHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBjb21wYXNzUm9zZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb21wYXNzTmVlZGxlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGluc2lkZVJpbmdJbWchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgb3V0c2lkZVJpbmdJbWchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgaW5zaWRlUmluZ0dsb3chOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBwcml2YXRlIG91dHNpZGVSaW5nR2xvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG5cbiAgcHJpdmF0ZSBpbnNpZGVMYWJlbENvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgb3V0c2lkZUxhYmVsQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcblxuICBwcml2YXRlIGNhcmRzOiBBY3RpdmVDYXJkW10gPSBbXTtcbiAgcHJpdmF0ZSBwdWxzZXM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHJhZGl1czogbnVtYmVyOyBtYXhSYWRpdXM6IG51bWJlcjsgYWxwaGE6IG51bWJlcjsgY29sb3I6IG51bWJlciB9PiA9IFtdO1xuICBwcml2YXRlIGJyZWV6ZVBoYXNlID0gMDtcblxuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU/OiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUmVzaXplQm91bmQ/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUga2V5TGVmdD86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5UmlnaHQ/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUE/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleUQ/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQ29tcGFzc1NjZW5lJyB9KTtcbiAgfVxuXG4gIGluaXQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMubW9kYWxQYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0SWQgPSBudWxsO1xuICAgIHRoaXMucGVuZGluZ1N1bW1hcnkgPSBudWxsO1xuICAgIHRoaXMuY2FyZHMgPSBbXTtcbiAgICB0aGlzLnB1bHNlcyA9IFtdO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21hcmJsZV90YWJsZScsICdhc3NldHMvYmFja2dyb3VuZHMvbWFyYmxlX3RhYmxlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29tcGFzc19yb3NlJywgJ2Fzc2V0cy9zcHJpdGVzL2NvbXBhc3Nfcm9zZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvbXBhc3NfbmVlZGxlJywgJ2Fzc2V0cy9zcHJpdGVzL2NvbXBhc3NfbmVlZGxlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmluZ19pbnNpZGUnLCAnYXNzZXRzL3Nwcml0ZXMvcmluZ19pbnNpZGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyaW5nX291dHNpZGUnLCAnYXNzZXRzL3Nwcml0ZXMvcmluZ19vdXRzaWRlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3RyZXNzb3Jfbm90ZScsICdhc3NldHMvc3ByaXRlcy9zdHJlc3Nvcl9ub3RlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2FsbV90b2tlbicsICdhc3NldHMvc3ByaXRlcy9jYWxtX3Rva2VuLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIEVuYWJsZSBzZWFtbGVzcyBoYXJkd2FyZSByZXBlYXQgb24gbWFyYmxlIGJhY2tkcm9wXG4gICAgY29uc3QgbWFyYmxlVGV4ID0gdGhpcy50ZXh0dXJlcy5nZXQoJ21hcmJsZV90YWJsZScpO1xuICAgIGlmIChtYXJibGVUZXg/LnNvdXJjZT8uWzBdPy5nbFRleHR1cmUpIHtcbiAgICAgIGNvbnN0IGdsID0gKHRoaXMuZ2FtZS5yZW5kZXJlciBhcyBQaGFzZXIuUmVuZGVyZXIuV2ViR0wuV2ViR0xSZW5kZXJlcik/LmdsO1xuICAgICAgaWYgKGdsKSB7XG4gICAgICAgIGNvbnN0IGdsVGV4ID0gbWFyYmxlVGV4LnNvdXJjZVswXS5nbFRleHR1cmU7XG4gICAgICAgIGdsVGV4LndyYXBTID0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVDtcbiAgICAgICAgZ2xUZXgud3JhcFQgPSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuY3JlYXRlUGFydGljbGVUZXh0dXJlKCk7XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICB0aGlzLm1hcmJsZUJnID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCB3LCBoLCAnbWFyYmxlX3RhYmxlJykuc2V0T3JpZ2luKDAsIDApLnNldERlcHRoKDApO1xuICAgIHRoaXMubWFyYmxlQmcuc2V0QWxwaGEoMC45Mik7XG5cbiAgICB0aGlzLmNvbnZleW9yR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLnB1bHNlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcblxuICAgIHRoaXMuY29tcGFzc1Jvc2UgPSB0aGlzLmFkZC5pbWFnZSh3IC8gMiwgaCAvIDIsICdjb21wYXNzX3Jvc2UnKS5zZXREZXB0aCgzKS5zZXRBbHBoYSgwLjYyKTtcbiAgICB0aGlzLmNvbXBhc3NOZWVkbGUgPSB0aGlzLmFkZC5pbWFnZSh3IC8gMiwgaCAvIDIsICdjb21wYXNzX25lZWRsZScpLnNldERlcHRoKDUpLnNldEFscGhhKDAuODUpO1xuXG4gICAgdGhpcy5pbnNpZGVSaW5nR2xvdyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCAxMDAsIDB4NzZhNjg3LCAwLjA4KS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLm91dHNpZGVSaW5nR2xvdyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCAxMDAsIDB4N2I5M2E2LCAwLjA4KS5zZXREZXB0aCgzKTtcblxuICAgIHRoaXMuaW5zaWRlUmluZ0ltZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdyaW5nX2luc2lkZScpLnNldERlcHRoKDYpO1xuICAgIHRoaXMub3V0c2lkZVJpbmdJbWcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAncmluZ19vdXRzaWRlJykuc2V0RGVwdGgoNik7XG5cbiAgICB0aGlzLmluc2lkZUxhYmVsQ29udGFpbmVyID0gdGhpcy5jcmVhdGVSaW5nTGFiZWwoJ0lOU0lERSBDT05UUk9MJywgJ015IGNob2ljZXMgJiBlZmZvcnQnLCAnIzJmNTI0MScsICcjZWFmM2VjJyk7XG4gICAgdGhpcy5vdXRzaWRlTGFiZWxDb250YWluZXIgPSB0aGlzLmNyZWF0ZVJpbmdMYWJlbCgnT1VUU0lERSBDT05UUk9MJywgJ1dlYXRoZXIsIG90aGVycywgcGFzdCcsICcjMzM0NjUyJywgJyNlOGVlZjInKTtcblxuICAgIHRoaXMuYnJlZXplR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNCk7XG4gICAgdGhpcy5ndWlkZUFycm93R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNSk7XG5cbiAgICB0aGlzLmFwcGx5TGF5b3V0KHcsIGgpO1xuXG4gICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmFwcGx5TGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcblxuICAgIHRoaXMuYmluZElucHV0SGFuZGxlcnMoKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMub25SZXNpemVCb3VuZCkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZT8uKCk7XG4gICAgfSk7XG5cbiAgICAvLyBIeWRyYXRlIHNhdmVkIHByb2dyZXNzaW9uIGFzeW5jaHJvbm91c2x5XG4gICAgdm9pZCBsb2FkUHJvZmlsZSgpLnRoZW4oKGxvYWRlZCkgPT4ge1xuICAgICAgdGhpcy5wcm9maWxlID0gbG9hZGVkO1xuICAgICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gYXR0YWNoQXV0b1NhdmUoKCkgPT4gdGhpcy5wcm9maWxlKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3JlYWR5JywgdGhpcy5wcm9maWxlKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCd0aXRsZScsIHRoaXMucHJvZmlsZS5hZHZhbmNlZFVubG9ja2VkKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlUGFydGljbGVUZXh0dXJlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRleHR1cmVzLmV4aXN0cygnc29mdF9zcGFyaycpKSByZXR1cm47XG4gICAgY29uc3QgY2FudmFzVGV4ID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ3NvZnRfc3BhcmsnLCAzMiwgMzIpO1xuICAgIGlmICghY2FudmFzVGV4KSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gY2FudmFzVGV4LmdldENvbnRleHQoKTtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDE2LCAxNiwgMSwgMTYsIDE2LCAxNSk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjU1LDI1MiwyNDAsMSknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDE4NCwyMTQsMTkyLDAuNzUpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTg0LDIxNCwxOTIsMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgMzIsIDMyKTtcbiAgICBjYW52YXNUZXgucmVmcmVzaCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVSaW5nTGFiZWwodGl0bGU6IHN0cmluZywgc3ViOiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcsIHBpbGxCZzogc3RyaW5nKTogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lciB7XG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDcpO1xuICAgIGNvbnN0IGJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBiZy5maWxsU3R5bGUoUGhhc2VyLkRpc3BsYXkuQ29sb3IuSGV4U3RyaW5nVG9Db2xvcihwaWxsQmcpLmNvbG9yLCAwLjkyKTtcbiAgICBiZy5saW5lU3R5bGUoMS41LCAweGI4OTU0ZSwgMC43Mik7XG4gICAgYmcuZmlsbFJvdW5kZWRSZWN0KC05NiwgLTI0LCAxOTIsIDQ4LCAyMik7XG4gICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QoLTk2LCAtMjQsIDE5MiwgNDgsIDIyKTtcblxuICAgIGNvbnN0IHQxID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC04LCB0aXRsZSwge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IHQyID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDExLCBzdWIsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyM0ZTVkNTYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnRhaW5lci5hZGQoW2JnLCB0MSwgdDJdKTtcbiAgICByZXR1cm4gY29udGFpbmVyO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogTGF5b3V0TWV0cmljcyB7XG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IHcgPCBoICogMC45ODtcbiAgICBjb25zdCB0b3BTYWZlID0gaXNQb3J0cmFpdCA/IDExNiA6IDkyO1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBpc1BvcnRyYWl0ID8gMjYgOiAzMDtcbiAgICBjb25zdCBwbGF5SCA9IE1hdGgubWF4KDI0MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcbiAgICBjb25zdCBjZW50ZXJYID0gdyAvIDI7XG5cbiAgICBpZiAoIWlzUG9ydHJhaXQpIHtcbiAgICAgIGNvbnN0IHJpbmdSYWRpdXMgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbih3ICogMC4xNDUsIHBsYXlIICogMC4zMCksIDc0LCAxMzgpO1xuICAgICAgY29uc3QgY2VudGVyWSA9IHRvcFNhZmUgKyBwbGF5SCAqIDAuNTA7XG4gICAgICBjb25zdCBzaWRlT2Zmc2V0ID0gUGhhc2VyLk1hdGguQ2xhbXAodyAqIDAuMzIsIHJpbmdSYWRpdXMgKyAxMjAsIE1hdGgubWF4KHJpbmdSYWRpdXMgKyAxMjAsIHcgKiAwLjM1KSk7XG4gICAgICBjb25zdCBjb21wYXNzU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbih3LCBwbGF5SCkgLyA2ODAsIDAuNDIsIDAuODgpO1xuICAgICAgY29uc3QgY2FyZFNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4odyAvIDExODAsIHBsYXlIIC8gNjQwKSwgMC41MCwgMC43OCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB3LFxuICAgICAgICBoLFxuICAgICAgICBpc1BvcnRyYWl0OiBmYWxzZSxcbiAgICAgICAgY2VudGVyWCxcbiAgICAgICAgY2VudGVyWSxcbiAgICAgICAgY29tcGFzc1NjYWxlLFxuICAgICAgICBpbnNpZGVYOiBNYXRoLm1heChyaW5nUmFkaXVzICsgMjQsIGNlbnRlclggLSBzaWRlT2Zmc2V0KSxcbiAgICAgICAgaW5zaWRlWTogY2VudGVyWSxcbiAgICAgICAgb3V0c2lkZVg6IE1hdGgubWluKHcgLSByaW5nUmFkaXVzIC0gMjQsIGNlbnRlclggKyBzaWRlT2Zmc2V0KSxcbiAgICAgICAgb3V0c2lkZVk6IGNlbnRlclksXG4gICAgICAgIHJpbmdSYWRpdXMsXG4gICAgICAgIGNvbnZleW9yU3RhcnRZOiB0b3BTYWZlICsgMjgsXG4gICAgICAgIGNvbnZleW9yRW5kWTogaCAtIGJvdHRvbVNhZmUgLSAyNCxcbiAgICAgICAgY29udmV5b3JYOiBjZW50ZXJYLFxuICAgICAgICBjYXJkU2NhbGUsXG4gICAgICB9O1xuICAgIH1cblxuICAgIC8vIFBvcnRyYWl0IGxheW91dDogY29udmV5b3IgaW4gdXBwZXItbWlkZGxlLCBJbnNpZGUgJiBPdXRzaWRlIHJpbmdzIHNpZGUgYnkgc2lkZSBpbiBsb3dlciBoYWxmXG4gICAgY29uc3QgcmluZ1JhZGl1cyA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKHcgKiAwLjIxNSwgcGxheUggKiAwLjE2NSksIDYyLCAxMDIpO1xuICAgIGNvbnN0IHJpbmdzWSA9IGggLSBib3R0b21TYWZlIC0gcmluZ1JhZGl1cyAtIDM2O1xuICAgIGNvbnN0IGNlbnRlclkgPSB0b3BTYWZlICsgKHJpbmdzWSAtIHJpbmdSYWRpdXMgLSB0b3BTYWZlKSAqIDAuNTI7XG4gICAgY29uc3QgY29tcGFzc1NjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAodyAvIDY0MCwgMC40MiwgMC42OCk7XG4gICAgY29uc3QgY2FyZFNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAodyAvIDU2MCwgMC41NCwgMC43NCk7XG5cbiAgICByZXR1cm4ge1xuICAgICAgdyxcbiAgICAgIGgsXG4gICAgICBpc1BvcnRyYWl0OiB0cnVlLFxuICAgICAgY2VudGVyWCxcbiAgICAgIGNlbnRlclksXG4gICAgICBjb21wYXNzU2NhbGUsXG4gICAgICBpbnNpZGVYOiB3ICogMC4yNyxcbiAgICAgIGluc2lkZVk6IHJpbmdzWSxcbiAgICAgIG91dHNpZGVYOiB3ICogMC43MyxcbiAgICAgIG91dHNpZGVZOiByaW5nc1ksXG4gICAgICByaW5nUmFkaXVzLFxuICAgICAgY29udmV5b3JTdGFydFk6IHRvcFNhZmUgKyAyNCxcbiAgICAgIGNvbnZleW9yRW5kWTogTWF0aC5tYXgodG9wU2FmZSArIDE1MCwgcmluZ3NZIC0gcmluZ1JhZGl1cyAtIDQyKSxcbiAgICAgIGNvbnZleW9yWDogY2VudGVyWCxcbiAgICAgIGNhcmRTY2FsZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubGF5b3V0ID0gdGhpcy5jb21wdXRlTGF5b3V0KHcsIGgpO1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcblxuICAgIHRoaXMubWFyYmxlQmcuc2V0U2l6ZSh3LCBoKTtcblxuICAgIHRoaXMuY29tcGFzc1Jvc2Uuc2V0UG9zaXRpb24oTC5jZW50ZXJYLCBMLmNlbnRlclkpLnNldFNjYWxlKEwuY29tcGFzc1NjYWxlKTtcbiAgICB0aGlzLmNvbXBhc3NOZWVkbGUuc2V0UG9zaXRpb24oTC5jZW50ZXJYLCBMLmNlbnRlclkpLnNldFNjYWxlKEwuY29tcGFzc1NjYWxlICogMS4xMik7XG5cbiAgICAvLyByaW5nX2luc2lkZSAvIHJpbmdfb3V0c2lkZSBoYXZlIG9wYXF1ZSBib2R5IDM4NHgzODQgaW5zaWRlIDUxMng1MTJcbiAgICBjb25zdCByaW5nU2NhbGUgPSAoTC5yaW5nUmFkaXVzICogMikgLyAzODQ7XG4gICAgdGhpcy5pbnNpZGVSaW5nSW1nLnNldFBvc2l0aW9uKEwuaW5zaWRlWCwgTC5pbnNpZGVZKS5zZXRTY2FsZShyaW5nU2NhbGUpO1xuICAgIHRoaXMub3V0c2lkZVJpbmdJbWcuc2V0UG9zaXRpb24oTC5vdXRzaWRlWCwgTC5vdXRzaWRlWSkuc2V0U2NhbGUocmluZ1NjYWxlKTtcblxuICAgIHRoaXMuaW5zaWRlUmluZ0dsb3cuc2V0UG9zaXRpb24oTC5pbnNpZGVYLCBMLmluc2lkZVkpLnNldFJhZGl1cyhMLnJpbmdSYWRpdXMgKiAwLjkyKTtcbiAgICB0aGlzLm91dHNpZGVSaW5nR2xvdy5zZXRQb3NpdGlvbihMLm91dHNpZGVYLCBMLm91dHNpZGVZKS5zZXRSYWRpdXMoTC5yaW5nUmFkaXVzICogMC45Mik7XG5cbiAgICBjb25zdCBsYWJlbE9mZnNldFkgPSBMLnJpbmdSYWRpdXMgKyAyNDtcbiAgICBjb25zdCBsYWJlbFNjYWxlID0gTC5pc1BvcnRyYWl0ID8gMC44NCA6IDAuOTY7XG4gICAgdGhpcy5pbnNpZGVMYWJlbENvbnRhaW5lci5zZXRQb3NpdGlvbihMLmluc2lkZVgsIE1hdGgubWluKGggLSAzMiwgTC5pbnNpZGVZICsgbGFiZWxPZmZzZXRZKSkuc2V0U2NhbGUobGFiZWxTY2FsZSk7XG4gICAgdGhpcy5vdXRzaWRlTGFiZWxDb250YWluZXIuc2V0UG9zaXRpb24oTC5vdXRzaWRlWCwgTWF0aC5taW4oaCAtIDMyLCBMLm91dHNpZGVZICsgbGFiZWxPZmZzZXRZKSkuc2V0U2NhbGUobGFiZWxTY2FsZSk7XG5cbiAgICB0aGlzLmRyYXdDb252ZXlvclRyYWNrKCk7XG5cbiAgICAvLyBSZXBvc2l0aW9uIGFjdGl2ZSBub24tZHJhZ2dlZCBjYXJkcyBzbW9vdGhseVxuICAgIGZvciAoY29uc3QgY2FyZCBvZiB0aGlzLmNhcmRzKSB7XG4gICAgICBjYXJkLmNvbnRhaW5lci5zZXRTY2FsZShjYXJkLmRyYWdnaW5nID8gTC5jYXJkU2NhbGUgKiAxLjA3IDogTC5jYXJkU2NhbGUpO1xuICAgICAgaWYgKCFjYXJkLmRyYWdnaW5nKSB7XG4gICAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ2V0Q2FyZFRyYWNrUG9zKGNhcmQpO1xuICAgICAgICBjYXJkLmNvbnRhaW5lci5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvbnZleW9yVHJhY2soKTogdm9pZCB7XG4gICAgY29uc3QgTCA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGcgPSB0aGlzLmNvbnZleW9yR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHRyYWNrVyA9IEwuaXNQb3J0cmFpdCA/IE1hdGgubWluKEwudyAqIDAuNzIsIDI2MCkgOiBNYXRoLm1pbihMLncgKiAwLjI2LCAyNjUpO1xuICAgIGNvbnN0IHgwID0gTC5jb252ZXlvclggLSB0cmFja1cgLyAyO1xuICAgIGNvbnN0IHkwID0gTC5jb252ZXlvclN0YXJ0WTtcbiAgICBjb25zdCB0cmFja0ggPSBNYXRoLm1heCgxMjAsIEwuY29udmV5b3JFbmRZIC0gTC5jb252ZXlvclN0YXJ0WSk7XG5cbiAgICAvLyBTb2Z0IG1hcmJsZSByZWNlc3NlZCBjb252ZXlvciByaWJib25cbiAgICBnLmZpbGxTdHlsZSgweGViZTVkNywgMC40NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoeDAsIHkwLCB0cmFja1csIHRyYWNrSCwgMjQpO1xuICAgIGcubGluZVN0eWxlKDEuNSwgMHhiODk1NGUsIDAuMzUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoeDAsIHkwLCB0cmFja1csIHRyYWNrSCwgMjQpO1xuXG4gICAgLy8gU3VidGxlIGNoZXZyb24gZmxvdyBtYXJrZXJzXG4gICAgZy5saW5lU3R5bGUoMS41LCAweDZmOGY3YSwgMC4yOCk7XG4gICAgY29uc3Qgc3RlcHMgPSA0O1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IGN5ID0geTAgKyAodHJhY2tIIC8gKHN0ZXBzICsgMSkpICogaTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhMLmNvbnZleW9yWCAtIDE4LCBjeSAtIDYpO1xuICAgICAgZy5saW5lVG8oTC5jb252ZXlvclgsIGN5ICsgNik7XG4gICAgICBnLmxpbmVUbyhMLmNvbnZleW9yWCArIDE4LCBjeSAtIDYpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXRIYW5kbGVycygpOiB2b2lkIHtcbiAgICB0aGlzLmlucHV0Lm9uKCdkcmFnc3RhcnQnLCAoX3BvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyLCBnbzogUGhhc2VyLkdhbWVPYmplY3RzLkdhbWVPYmplY3QpID0+IHtcbiAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLmNhcmRzLmZpbmQoKGMpID0+IGMuY29udGFpbmVyID09PSBnbyk7XG4gICAgICBpZiAoIWNhcmQgfHwgdGhpcy5tb2RhbFBhdXNlZCkgcmV0dXJuO1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNvdW5kLnBsYXlTZngoJ3BpY2t1cCcpO1xuICAgICAgY2FyZC5kcmFnZ2luZyA9IHRydWU7XG4gICAgICBjYXJkLmNvbnRhaW5lci5zZXREZXB0aCg0MCk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBjYXJkLmNvbnRhaW5lcixcbiAgICAgICAgc2NhbGU6IHRoaXMubGF5b3V0LmNhcmRTY2FsZSAqIDEuMDcsXG4gICAgICAgIGFuZ2xlOiAwLFxuICAgICAgICBkdXJhdGlvbjogMTEwLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbignZHJhZycsIChfcG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIsIGdvOiBQaGFzZXIuR2FtZU9iamVjdHMuR2FtZU9iamVjdCwgZHJhZ1g6IG51bWJlciwgZHJhZ1k6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgY2FyZCA9IHRoaXMuY2FyZHMuZmluZCgoYykgPT4gYy5jb250YWluZXIgPT09IGdvKTtcbiAgICAgIGlmICghY2FyZCB8fCAhY2FyZC5kcmFnZ2luZykgcmV0dXJuO1xuICAgICAgY2FyZC5jb250YWluZXIuc2V0UG9zaXRpb24oZHJhZ1gsIGRyYWdZKTtcbiAgICAgIHRoaXMudXBkYXRlUmluZ0hvdmVySGlnaGxpZ2h0KGRyYWdYLCBkcmFnWSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdkcmFnZW5kJywgKF9wb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgZ286IFBoYXNlci5HYW1lT2JqZWN0cy5HYW1lT2JqZWN0KSA9PiB7XG4gICAgICBjb25zdCBjYXJkID0gdGhpcy5jYXJkcy5maW5kKChjKSA9PiBjLmNvbnRhaW5lciA9PT0gZ28pO1xuICAgICAgaWYgKCFjYXJkKSByZXR1cm47XG4gICAgICBjYXJkLmRyYWdnaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLnJlc2V0UmluZ0hvdmVySGlnaGxpZ2h0KCk7XG5cbiAgICAgIGNvbnN0IGRyb3BwZWRTaWRlID0gdGhpcy5kZXRlY3REcm9wU2lkZShjYXJkLmNvbnRhaW5lci54LCBjYXJkLmNvbnRhaW5lci55KTtcbiAgICAgIGlmIChkcm9wcGVkU2lkZSkge1xuICAgICAgICB0aGlzLmV2YWx1YXRlQ2FyZFNvcnQoY2FyZCwgZHJvcHBlZFNpZGUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY2FyZC5jb250YWluZXIuc2V0RGVwdGgoMjApO1xuICAgICAgICBjb25zdCBwb3MgPSB0aGlzLmdldENhcmRUcmFja1BvcyhjYXJkKTtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBjYXJkLmNvbnRhaW5lcixcbiAgICAgICAgICB4OiBwb3MueCxcbiAgICAgICAgICB5OiBwb3MueSxcbiAgICAgICAgICBzY2FsZTogdGhpcy5sYXlvdXQuY2FyZFNjYWxlLFxuICAgICAgICAgIGR1cmF0aW9uOiAxODAsXG4gICAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgaWYgKHRoaXMuaW5wdXQua2V5Ym9hcmQpIHtcbiAgICAgIHRoaXMua2V5TGVmdCA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5MRUZUKTtcbiAgICAgIHRoaXMua2V5UmlnaHQgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUklHSFQpO1xuICAgICAgdGhpcy5rZXlBID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkEpO1xuICAgICAgdGhpcy5rZXlEID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZGV0ZWN0RHJvcFNpZGUoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBDb250cm9sU2lkZSB8IG51bGwge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBkaXN0SW5zaWRlID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih4LCB5LCBMLmluc2lkZVgsIEwuaW5zaWRlWSk7XG4gICAgY29uc3QgZGlzdE91dHNpZGUgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHgsIHksIEwub3V0c2lkZVgsIEwub3V0c2lkZVkpO1xuICAgIGNvbnN0IHNuYXBEaXN0ID0gTC5yaW5nUmFkaXVzICogMS4zMjtcblxuICAgIGlmIChkaXN0SW5zaWRlIDw9IHNuYXBEaXN0ICYmIGRpc3RJbnNpZGUgPCBkaXN0T3V0c2lkZSkgcmV0dXJuICdpbnNpZGUnO1xuICAgIGlmIChkaXN0T3V0c2lkZSA8PSBzbmFwRGlzdCAmJiBkaXN0T3V0c2lkZSA8IGRpc3RJbnNpZGUpIHJldHVybiAnb3V0c2lkZSc7XG5cbiAgICAvLyBBbHNvIGFsbG93IGdlbmVyb3VzIHNpZGUtem9uZSBkcm9wcyBpbiBsYW5kc2NhcGVcbiAgICBpZiAoIUwuaXNQb3J0cmFpdCkge1xuICAgICAgaWYgKHggPCBMLmluc2lkZVggKyBMLnJpbmdSYWRpdXMgKiAwLjYpIHJldHVybiAnaW5zaWRlJztcbiAgICAgIGlmICh4ID4gTC5vdXRzaWRlWCAtIEwucmluZ1JhZGl1cyAqIDAuNikgcmV0dXJuICdvdXRzaWRlJztcbiAgICB9IGVsc2UgaWYgKHkgPiBMLmluc2lkZVkgLSBMLnJpbmdSYWRpdXMgKiAwLjkpIHtcbiAgICAgIHJldHVybiB4IDwgTC5jZW50ZXJYID8gJ2luc2lkZScgOiAnb3V0c2lkZSc7XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVSaW5nSG92ZXJIaWdobGlnaHQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzaWRlID0gdGhpcy5kZXRlY3REcm9wU2lkZSh4LCB5KTtcbiAgICB0aGlzLmluc2lkZVJpbmdHbG93LnNldEZpbGxTdHlsZSgweDZkYTY4Mywgc2lkZSA9PT0gJ2luc2lkZScgPyAwLjI4IDogMC4wOCk7XG4gICAgdGhpcy5vdXRzaWRlUmluZ0dsb3cuc2V0RmlsbFN0eWxlKDB4NmU4ZmE2LCBzaWRlID09PSAnb3V0c2lkZScgPyAwLjI4IDogMC4wOCk7XG4gICAgY29uc3QgYmFzZVNjYWxlID0gKHRoaXMubGF5b3V0LnJpbmdSYWRpdXMgKiAyKSAvIDM4NDtcbiAgICB0aGlzLmluc2lkZVJpbmdJbWcuc2V0U2NhbGUoc2lkZSA9PT0gJ2luc2lkZScgPyBiYXNlU2NhbGUgKiAxLjA2IDogYmFzZVNjYWxlKTtcbiAgICB0aGlzLm91dHNpZGVSaW5nSW1nLnNldFNjYWxlKHNpZGUgPT09ICdvdXRzaWRlJyA/IGJhc2VTY2FsZSAqIDEuMDYgOiBiYXNlU2NhbGUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldFJpbmdIb3ZlckhpZ2hsaWdodCgpOiB2b2lkIHtcbiAgICB0aGlzLmluc2lkZVJpbmdHbG93LnNldEZpbGxTdHlsZSgweDc2YTY4NywgMC4wOCk7XG4gICAgdGhpcy5vdXRzaWRlUmluZ0dsb3cuc2V0RmlsbFN0eWxlKDB4N2I5M2E2LCAwLjA4KTtcbiAgICBjb25zdCBiYXNlU2NhbGUgPSAodGhpcy5sYXlvdXQucmluZ1JhZGl1cyAqIDIpIC8gMzg0O1xuICAgIHRoaXMuaW5zaWRlUmluZ0ltZy5zZXRTY2FsZShiYXNlU2NhbGUpO1xuICAgIHRoaXMub3V0c2lkZVJpbmdJbWcuc2V0U2NhbGUoYmFzZVNjYWxlKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBQVUJMSUMgU0VTU0lPTiBGTE9XID09PT09PT09PT09PT09PT09PT09PVxuXG4gIHB1YmxpYyBzdGFydFNlc3Npb24odGllcjogUHJhY3RpY2VUaWVyID0gJ2ZvdW5kYXRpb25zJywgZm9yY2VTa2lwVHV0b3JpYWwgPSBmYWxzZSk6IHZvaWQge1xuICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy50aWVyID0gdGllciA9PT0gJ2FkdmFuY2VkJyAmJiB0aGlzLnByb2ZpbGUuYWR2YW5jZWRVbmxvY2tlZCA/ICdhZHZhbmNlZCcgOiAnZm91bmRhdGlvbnMnO1xuICAgIHRoaXMuY2xlYXJBbGxDYXJkcygpO1xuXG4gICAgdGhpcy5kZWNrID0gYnVpbGRTZXNzaW9uRGVjayh0aGlzLnRpZXIpO1xuICAgIHRoaXMuZGVja0luZGV4ID0gMDtcbiAgICB0aGlzLnNlc3Npb25Ub3RhbCA9IHRoaXMuZGVjay5sZW5ndGg7XG4gICAgdGhpcy5zb3J0ZWRDb3VudCA9IDA7XG4gICAgdGhpcy5taXN0YWtlcyA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuc2Vzc2lvbkJlc3RTdHJlYWsgPSAwO1xuICAgIHRoaXMuY2FsbUVuZXJneSA9IDA7XG4gICAgdGhpcy5jYWxtVG9rZW5zID0gMDtcbiAgICB0aGlzLmZvY3VzU3BhcmtSZW1haW5pbmcgPSAwO1xuICAgIHRoaXMuY2FsbUJyZWV6ZVJlbWFpbmluZyA9IDA7XG4gICAgdGhpcy5uZXh0QnJlZXplU3RyZWFrVGhyZXNob2xkID0gNDtcbiAgICB0aGlzLmNvbGxlY3RlZEFjdGlvblRpcHMgPSBbXTtcbiAgICB0aGlzLnBlbmRpbmdTdW1tYXJ5ID0gbnVsbDtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAwLjI7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICB0aGlzLmVtaXRIdWQoKTtcblxuICAgIGlmICghZm9yY2VTa2lwVHV0b3JpYWwgJiYgIXRoaXMucHJvZmlsZS50dXRvcmlhbENvbXBsZXRlZCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAxO1xuICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKCd0dXRvcmlhbF9pbnRybycpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgICB0aGlzLm1vZGFsUGF1c2VkID0gZmFsc2U7XG4gICAgICB0aGlzLnNwYXduTmV4dENhcmQoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd1RpdGxlU2NyZWVuKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJBbGxDYXJkcygpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLm1vZGFsUGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gbnVsbDtcbiAgICB0aGlzLmd1aWRlQXJyb3dHZnguY2xlYXIoKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCd0dXRvcmlhbExpdmUnLCBudWxsKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCd0aXRsZScsIHRoaXMucHJvZmlsZS5hZHZhbmNlZFVubG9ja2VkKTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuSGVscE1vZGFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKCd0dXRvcmlhbF9pbnRybycpO1xuICB9XG5cbiAgcHVibGljIG9wZW5Db25jZXB0TW9kYWwoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gaWQ7XG4gICAgdGhpcy5tb2RhbFBhdXNlZCA9IHRydWU7XG4gICAgdGhpcy5idXMuZW1pdCgnY29uY2VwdCcsIENPTkNFUFRfR1VJREVTW2lkXSk7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlQ29uY2VwdFByaW1hcnkoKTogdm9pZCB7XG4gICAgY29uc3QgaWQgPSB0aGlzLmFjdGl2ZUNvbmNlcHRJZDtcbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHRJZCA9IG51bGw7XG4gICAgdGhpcy5idXMuZW1pdCgnY29uY2VwdENsb3NlJyk7XG5cbiAgICBpZiAoaWQgPT09ICd0dXRvcmlhbF9pbnRybycgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDEpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgIHRoaXMubW9kYWxQYXVzZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuc3Bhd25UdXRvcmlhbENhcmQoKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoXG4gICAgICAgICd0dXRvcmlhbExpdmUnLFxuICAgICAgICAnPHN0cm9uZz5TdGVwIDIgb2YgMyBcdTAwQjcgVHJ5IEl0ITwvc3Ryb25nPiBEcmFnIHRoaXMgbm90ZSBpbnRvIHRoZSA8c3Ryb25nPkluc2lkZSBDb250cm9sPC9zdHJvbmc+IHJpbmcgKG9yIHByZXNzIFx1MjE5MCkuJyxcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGlkID09PSAndHV0b3JpYWxfZmxvdycgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDMpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMucHJvZmlsZS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICB2b2lkIHNhdmVQcm9maWxlKHRoaXMucHJvZmlsZSk7XG4gICAgICB0aGlzLm1vZGFsUGF1c2VkID0gZmFsc2U7XG4gICAgICB0aGlzLnNwYXduVGltZXIgPSAwLjE1O1xuICAgICAgdGhpcy5zcGF3bk5leHRDYXJkKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGlkID09PSAnYWR2YW5jZWRfdGllcicgJiYgdGhpcy5wZW5kaW5nU3VtbWFyeSkge1xuICAgICAgY29uc3Qgc3VtbWFyeSA9IHRoaXMucGVuZGluZ1N1bW1hcnk7XG4gICAgICB0aGlzLnBlbmRpbmdTdW1tYXJ5ID0gbnVsbDtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3N1bW1hcnknLCBzdW1tYXJ5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsUGF1c2VkID0gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdElkID0gbnVsbDtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5tb2RhbFBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMucHJvZmlsZS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgdm9pZCBzYXZlUHJvZmlsZSh0aGlzLnByb2ZpbGUpO1xuICAgIHRoaXMuZ3VpZGVBcnJvd0dmeC5jbGVhcigpO1xuICAgIHRoaXMuYnVzLmVtaXQoJ2NvbmNlcHRDbG9zZScpO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3R1dG9yaWFsTGl2ZScsIG51bGwpO1xuICAgIHRoaXMuY2xlYXJBbGxDYXJkcygpO1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnNwYXduTmV4dENhcmQoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc29ydEZyb250Q2FyZChzaWRlOiBDb250cm9sU2lkZSk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kYWxQYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjYW5kaWRhdGUgPSB0aGlzLmNhcmRzXG4gICAgICAuZmlsdGVyKChjKSA9PiAhYy5kcmFnZ2luZylcbiAgICAgIC5zb3J0KChhLCBiKSA9PiBiLnByb2dyZXNzIC0gYS5wcm9ncmVzcylbMF07XG4gICAgaWYgKCFjYW5kaWRhdGUpIHJldHVybiBmYWxzZTtcbiAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuZXZhbHVhdGVDYXJkU29ydChjYW5kaWRhdGUsIHNpZGUpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09IENBUkQgU1BBV05JTkcgJiBFVkFMVUFUSU9OID09PT09PT09PT09PT09PT09PT09PVxuXG4gIHByaXZhdGUgc3Bhd25UdXRvcmlhbENhcmQoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckFsbENhcmRzKCk7XG4gICAgY29uc3QgY2FyZCA9IHRoaXMuY3JlYXRlQ2FyZE9iamVjdChUVVRPUklBTF9TQU1QTEVfSVRFTSwgMC40NSwgdHJ1ZSk7XG4gICAgdGhpcy5jYXJkcy5wdXNoKGNhcmQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bk5leHRDYXJkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmRlY2tJbmRleCA+PSB0aGlzLmRlY2subGVuZ3RoKSByZXR1cm47XG4gICAgaWYgKHRoaXMuY2FyZHMubGVuZ3RoID49IDMpIHJldHVybjtcbiAgICAvLyBQcmV2ZW50IG92ZXJsYXBwaW5nIGNhcmRzIG5lYXIgdGhlIHRvcCBvZiB0aGUgY29udmV5b3JcbiAgICBpZiAodGhpcy5jYXJkcy5zb21lKChjKSA9PiAhYy5kcmFnZ2luZyAmJiBjLnByb2dyZXNzIDwgMC4zNikpIHJldHVybjtcbiAgICBjb25zdCBpdGVtID0gdGhpcy5kZWNrW3RoaXMuZGVja0luZGV4KytdO1xuICAgIGNvbnN0IGNhcmQgPSB0aGlzLmNyZWF0ZUNhcmRPYmplY3QoaXRlbSwgMC4wMiwgZmFsc2UpO1xuICAgIHRoaXMuY2FyZHMucHVzaChjYXJkKTtcbiAgICB0aGlzLnNwYXduVGltZXIgPSB0aGlzLmZvY3VzU3BhcmtSZW1haW5pbmcgPiAwID8gMS44NSA6IHRoaXMudGllciA9PT0gJ2FkdmFuY2VkJyA/IDIuNTUgOiAyLjk1O1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVDYXJkT2JqZWN0KGl0ZW06IFN0cmVzc29ySXRlbSwgc3RhcnRQcm9ncmVzczogbnVtYmVyLCBpc1R1dG9yaWFsQ2FyZDogYm9vbGVhbik6IEFjdGl2ZUNhcmQge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoTC5jb252ZXlvclgsIEwuY29udmV5b3JTdGFydFkpLnNldERlcHRoKDIwKTtcblxuICAgIGNvbnN0IGdsb3cgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IGJnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3N0cmVzc29yX25vdGUnKS5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IGNhdFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTY4LCBpdGVtLmNhdGVnb3J5LnRvVXBwZXJDYXNlKCksIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcjogJyM1YjdlNmInLFxuICAgICAgICBsZXR0ZXJTcGFjaW5nOiAyLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IGJvZHlUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDgsIGl0ZW0udGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyM3B4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzI1MzEyYycsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IDMyNiwgdXNlQWR2YW5jZWRXcmFwOiB0cnVlIH0sXG4gICAgICAgIGxpbmVTcGFjaW5nOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnRhaW5lci5hZGQoW2dsb3csIGJnLCBjYXRUZXh0LCBib2R5VGV4dF0pO1xuICAgIGNvbnRhaW5lci5zZXRTY2FsZShMLmNhcmRTY2FsZSk7XG5cbiAgICAvLyBIaXRib3ggc2l6ZWQgdG8gcGxhcXVlIGJvZHkgKDM4NHgyMTMgY2VudGVyZWQgaW5zaWRlIDUxMngyNTYpXG4gICAgY29udGFpbmVyLnNldFNpemUoMzg0LCAyMTMpO1xuICAgIGNvbnRhaW5lci5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUsIGRyYWdnYWJsZTogdHJ1ZSB9KTtcblxuICAgIGNvbnN0IGxhbmVPZmZzZXQgPSBpc1R1dG9yaWFsQ2FyZCA/IDAgOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTE2LCAxNik7XG4gICAgY29uc3QgY2FyZDogQWN0aXZlQ2FyZCA9IHtcbiAgICAgIGl0ZW0sXG4gICAgICBjb250YWluZXIsXG4gICAgICBiZyxcbiAgICAgIGdsb3csXG4gICAgICBjYXRUZXh0LFxuICAgICAgYm9keVRleHQsXG4gICAgICBwcm9ncmVzczogc3RhcnRQcm9ncmVzcyxcbiAgICAgIGxhbmVPZmZzZXQsXG4gICAgICBkcmFnZ2luZzogZmFsc2UsXG4gICAgICBoYWRNaXN0YWtlOiBmYWxzZSxcbiAgICAgIGlzVHV0b3JpYWxDYXJkLFxuICAgICAgd29iYmxlVGltZTogMCxcbiAgICB9O1xuXG4gICAgY29uc3QgcG9zID0gdGhpcy5nZXRDYXJkVHJhY2tQb3MoY2FyZCk7XG4gICAgY29udGFpbmVyLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSk7XG5cbiAgICAvLyBHZW50bGUgZW50cmFuY2UgZmFkZS1pblxuICAgIGNvbnRhaW5lci5zZXRBbHBoYSgwKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogY29udGFpbmVyLFxuICAgICAgYWxwaGE6IDEsXG4gICAgICBkdXJhdGlvbjogMjQwLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICByZXR1cm4gY2FyZDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q2FyZFRyYWNrUG9zKGNhcmQ6IEFjdGl2ZUNhcmQpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCB5ID0gUGhhc2VyLk1hdGguTGluZWFyKEwuY29udmV5b3JTdGFydFkgKyA0NiwgTC5jb252ZXlvckVuZFkgLSA0NiwgY2FyZC5wcm9ncmVzcyk7XG5cbiAgICAvLyBEdXJpbmcgQ2FsbSBCcmVlemUsIG1hdGNoaW5nIGNhcmRzIGdlbnRseSBkcmlmdCB0b3dhcmQgdGhlaXIgbWF0Y2hpbmcgcmluZyBzaWRlIVxuICAgIGxldCBicmVlemVTaGlmdCA9IDA7XG4gICAgaWYgKHRoaXMuY2FsbUJyZWV6ZVJlbWFpbmluZyA+IDAgJiYgIWNhcmQuaXNUdXRvcmlhbENhcmQpIHtcbiAgICAgIGNvbnN0IG1heFNoaWZ0ID0gTC5pc1BvcnRyYWl0ID8gTC53ICogMC4xNCA6IE1hdGgubWluKDk1LCBMLncgKiAwLjA4NSk7XG4gICAgICBicmVlemVTaGlmdCA9IGNhcmQuaXRlbS5zaWRlID09PSAnaW5zaWRlJyA/IC1tYXhTaGlmdCA6IG1heFNoaWZ0O1xuICAgIH1cblxuICAgIGNvbnN0IHggPSBMLmNvbnZleW9yWCArIGNhcmQubGFuZU9mZnNldCArIGJyZWV6ZVNoaWZ0O1xuICAgIHJldHVybiB7IHgsIHkgfTtcbiAgfVxuXG4gIHByaXZhdGUgZXZhbHVhdGVDYXJkU29ydChjYXJkOiBBY3RpdmVDYXJkLCBjaG9zZW5TaWRlOiBDb250cm9sU2lkZSk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29ycmVjdCA9IGNhcmQuaXRlbS5zaWRlID09PSBjaG9zZW5TaWRlO1xuICAgIGNvbnN0IHJpbmdYID0gY2hvc2VuU2lkZSA9PT0gJ2luc2lkZScgPyB0aGlzLmxheW91dC5pbnNpZGVYIDogdGhpcy5sYXlvdXQub3V0c2lkZVg7XG4gICAgY29uc3QgcmluZ1kgPSBjaG9zZW5TaWRlID09PSAnaW5zaWRlJyA/IHRoaXMubGF5b3V0Lmluc2lkZVkgOiB0aGlzLmxheW91dC5vdXRzaWRlWTtcblxuICAgIGlmIChpc0NvcnJlY3QpIHtcbiAgICAgIC8vIFJlbW92ZSBmcm9tIGFjdGl2ZSBsaXN0IGltbWVkaWF0ZWx5XG4gICAgICB0aGlzLmNhcmRzID0gdGhpcy5jYXJkcy5maWx0ZXIoKGMpID0+IGMgIT09IGNhcmQpO1xuICAgICAgY2FyZC5jb250YWluZXIuZGlzYWJsZUludGVyYWN0aXZlKCk7XG5cbiAgICAgIC8vIENvbXBhc3MgUHVsc2UgJiBhdWRpb1xuICAgICAgc291bmQucGxheVNmeCgnY29ycmVjdCcsIE1hdGgubWluKDEuMjQsIDEgKyB0aGlzLnN0cmVhayAqIDAuMDMpKTtcbiAgICAgIHRoaXMudHJpZ2dlckNvbXBhc3NQdWxzZShjaG9zZW5TaWRlKTtcbiAgICAgIHRoaXMuc3Bhd25DYWxtVG9rZW5BcmMocmluZ1gsIHJpbmdZKTtcblxuICAgICAgLy8gU25hcCBhbmQgZGlzc29sdmUgY2FyZCBncmFjZWZ1bGx5IGludG8gdGhlIHJpbmdcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGNhcmQuY29udGFpbmVyLFxuICAgICAgICB4OiByaW5nWCxcbiAgICAgICAgeTogcmluZ1ksXG4gICAgICAgIHNjYWxlOiB0aGlzLmxheW91dC5jYXJkU2NhbGUgKiAwLjMyLFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgZHVyYXRpb246IDI2MCxcbiAgICAgICAgZWFzZTogJ1F1YWQuZWFzZUluJyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gY2FyZC5jb250YWluZXIuZGVzdHJveSgpLFxuICAgICAgfSk7XG5cbiAgICAgIGlmIChjYXJkLmlzVHV0b3JpYWxDYXJkKSB7XG4gICAgICAgIHRoaXMuZ3VpZGVBcnJvd0dmeC5jbGVhcigpO1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCd0dXRvcmlhbExpdmUnLCBudWxsKTtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMzQwLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKCd0dXRvcmlhbF9mbG93Jyk7XG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSBzZXNzaW9uIG1ldHJpY3NcbiAgICAgIHRoaXMuc29ydGVkQ291bnQgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLnNlc3Npb25CZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5zZXNzaW9uQmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuXG4gICAgICBjb25zdCB0b2tlbkdhaW4gPSB0aGlzLmZvY3VzU3BhcmtSZW1haW5pbmcgPiAwID8gMiA6IDE7XG4gICAgICB0aGlzLmNhbG1Ub2tlbnMgKz0gdG9rZW5HYWluO1xuICAgICAgdGhpcy5wcm9maWxlLnRvdGFsQ2FsbVRva2VucyArPSB0b2tlbkdhaW47XG4gICAgICB0aGlzLnByb2ZpbGUuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMucHJvZmlsZS5iZXN0U3RyZWFrLCB0aGlzLnNlc3Npb25CZXN0U3RyZWFrKTtcblxuICAgICAgaWYgKGNhcmQuaXRlbS5zaWRlID09PSAnaW5zaWRlJyB8fCB0aGlzLmNvbGxlY3RlZEFjdGlvblRpcHMubGVuZ3RoIDwgMykge1xuICAgICAgICBpZiAoIXRoaXMuY29sbGVjdGVkQWN0aW9uVGlwcy5pbmNsdWRlcyhjYXJkLml0ZW0uYWN0aW9uVGlwKSkge1xuICAgICAgICAgIHRoaXMuY29sbGVjdGVkQWN0aW9uVGlwcy5wdXNoKGNhcmQuaXRlbS5hY3Rpb25UaXApO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIEZpbGwgQ2FsbSBFbmVyZ3kgaWYgRm9jdXMgU3BhcmsgaXNuJ3QgY3VycmVudGx5IGFjdGl2ZVxuICAgICAgaWYgKHRoaXMuZm9jdXNTcGFya1JlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgIHRoaXMuY2FsbUVuZXJneSA9IE1hdGgubWluKDEwMCwgdGhpcy5jYWxtRW5lcmd5ICsgMjApO1xuICAgICAgICBpZiAodGhpcy5jYWxtRW5lcmd5ID49IDEwMCkge1xuICAgICAgICAgIHRoaXMuYWN0aXZhdGVGb2N1c1NwYXJrKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gQ2hlY2sgQ2FsbSBCcmVlemUgYWN0aXZhdGlvbiBvbiBzdHJlYWsgbWlsZXN0b25lc1xuICAgICAgaWYgKHRoaXMuc3RyZWFrID49IHRoaXMubmV4dEJyZWV6ZVN0cmVha1RocmVzaG9sZCkge1xuICAgICAgICB0aGlzLm5leHRCcmVlemVTdHJlYWtUaHJlc2hvbGQgKz0gNDtcbiAgICAgICAgdGhpcy5hY3RpdmF0ZUNhbG1CcmVlemUoKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5lbWl0SHVkKCk7XG5cbiAgICAgIGlmICh0aGlzLnNvcnRlZENvdW50ID49IHRoaXMuc2Vzc2lvblRvdGFsKSB7XG4gICAgICAgIHRoaXMuY29tcGxldGVTZXNzaW9uKCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuY2FyZHMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIHRoaXMuc3Bhd25UaW1lciA9IDAuMjtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gR2VudGxlIHBlbmFsdHk6IHNtYWxsIENhbG0gRW5lcmd5IGRyb3AsIHJlc2V0IHN0cmVhaywgaGVscGZ1bCBoaW50LCByZXR1cm4gY2FyZCBzbW9vdGhseVxuICAgICAgc291bmQucGxheVNmeCgnaGludCcpO1xuICAgICAgaWYgKCFjYXJkLmlzVHV0b3JpYWxDYXJkKSB7XG4gICAgICAgIHRoaXMubWlzdGFrZXMgKz0gMTtcbiAgICAgICAgY2FyZC5oYWRNaXN0YWtlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgICB0aGlzLm5leHRCcmVlemVTdHJlYWtUaHJlc2hvbGQgPSA0O1xuICAgICAgICB0aGlzLmNhbG1FbmVyZ3kgPSBNYXRoLm1heCgwLCB0aGlzLmNhbG1FbmVyZ3kgLSAxNSk7XG4gICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB0YXJnZXRMYWJlbCA9IGNhcmQuaXRlbS5zaWRlID09PSAnaW5zaWRlJyA/ICdJbnNpZGUgQ29udHJvbCcgOiAnT3V0c2lkZSBDb250cm9sJztcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ2hpbnQnLCBgVHJ5ICR7dGFyZ2V0TGFiZWx9YCwgY2FyZC5pdGVtLmhpbnQpO1xuXG4gICAgICAvLyBHZW50bGUgd29iYmxlIGJhY2sgdG8gdHJhY2tcbiAgICAgIGNhcmQuY29udGFpbmVyLnNldERlcHRoKDIwKTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ2V0Q2FyZFRyYWNrUG9zKGNhcmQpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogY2FyZC5jb250YWluZXIsXG4gICAgICAgIHg6IHBvcy54LFxuICAgICAgICB5OiBwb3MueSxcbiAgICAgICAgc2NhbGU6IHRoaXMubGF5b3V0LmNhcmRTY2FsZSxcbiAgICAgICAgYW5nbGU6IHsgZnJvbTogLTUsIHRvOiAwIH0sXG4gICAgICAgIGR1cmF0aW9uOiAyODAsXG4gICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhY3RpdmF0ZUZvY3VzU3BhcmsoKTogdm9pZCB7XG4gICAgdGhpcy5mb2N1c1NwYXJrUmVtYWluaW5nID0gOS4wO1xuICAgIHNvdW5kLnBsYXlTZngoJ2ZvY3VzX3NwYXJrJyk7XG4gICAgdGhpcy5wdWxzZXMucHVzaCh7XG4gICAgICB4OiB0aGlzLmxheW91dC5jZW50ZXJYLFxuICAgICAgeTogdGhpcy5sYXlvdXQuY2VudGVyWSxcbiAgICAgIHJhZGl1czogMjYsXG4gICAgICBtYXhSYWRpdXM6IE1hdGgubWF4KHRoaXMubGF5b3V0LncsIHRoaXMubGF5b3V0LmgpICogMC40NSxcbiAgICAgIGFscGhhOiAwLjY1LFxuICAgICAgY29sb3I6IDB4ZTBiZTcxLFxuICAgIH0pO1xuXG4gICAgaWYgKCF0aGlzLnByb2ZpbGUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKCdmb2N1c19zcGFyaycpKSB7XG4gICAgICB0aGlzLnByb2ZpbGUuc2VlbkNvbmNlcHRzLnB1c2goJ2ZvY3VzX3NwYXJrJyk7XG4gICAgICB2b2lkIHNhdmVQcm9maWxlKHRoaXMucHJvZmlsZSk7XG4gICAgICB0aGlzLm9wZW5Db25jZXB0TW9kYWwoJ2ZvY3VzX3NwYXJrJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhY3RpdmF0ZUNhbG1CcmVlemUoKTogdm9pZCB7XG4gICAgdGhpcy5jYWxtQnJlZXplUmVtYWluaW5nID0gNy4wO1xuICAgIHNvdW5kLnBsYXlTZngoJ2NhbG1fYnJlZXplJyk7XG5cbiAgICBpZiAoIXRoaXMucHJvZmlsZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ2NhbG1fYnJlZXplJykpIHtcbiAgICAgIHRoaXMucHJvZmlsZS5zZWVuQ29uY2VwdHMucHVzaCgnY2FsbV9icmVlemUnKTtcbiAgICAgIHZvaWQgc2F2ZVByb2ZpbGUodGhpcy5wcm9maWxlKTtcbiAgICAgIHRoaXMub3BlbkNvbmNlcHRNb2RhbCgnY2FsbV9icmVlemUnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJDb21wYXNzUHVsc2Uoc2lkZTogQ29udHJvbFNpZGUpOiB2b2lkIHtcbiAgICB0aGlzLm5lZWRsZVRhcmdldEFuZ2xlID0gMDtcbiAgICB0aGlzLm5lZWRsZUZsYXNoQWxwaGEgPSAxLjA7XG5cbiAgICAvLyBTcGluIG5lZWRsZSBncmFjZWZ1bGx5IHRvIHRydWUgbm9ydGhcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy5jb21wYXNzTmVlZGxlKTtcbiAgICB0aGlzLmNvbXBhc3NOZWVkbGUuc2V0QW5nbGUoc2lkZSA9PT0gJ2luc2lkZScgPyAtMjggOiAyOCk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuY29tcGFzc05lZWRsZSxcbiAgICAgIGFuZ2xlOiAwLFxuICAgICAgZHVyYXRpb246IDUyMCxcbiAgICAgIGVhc2U6ICdFbGFzdGljLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgLy8gU29mdCBzYWdlLWdyZWVuIGNvbXBhc3MgcHVsc2Ugd2F2ZVxuICAgIHRoaXMucHVsc2VzLnB1c2goe1xuICAgICAgeDogdGhpcy5sYXlvdXQuY2VudGVyWCxcbiAgICAgIHk6IHRoaXMubGF5b3V0LmNlbnRlclksXG4gICAgICByYWRpdXM6IDI4LFxuICAgICAgbWF4UmFkaXVzOiB0aGlzLmxheW91dC5yaW5nUmFkaXVzICogMi40LFxuICAgICAgYWxwaGE6IDAuNTUsXG4gICAgICBjb2xvcjogMHg2Mjk5NzcsXG4gICAgfSk7XG5cbiAgICAvLyBSaW5nIGZlZWRiYWNrIHJpcHBsZVxuICAgIGNvbnN0IHJpbmdYID0gc2lkZSA9PT0gJ2luc2lkZScgPyB0aGlzLmxheW91dC5pbnNpZGVYIDogdGhpcy5sYXlvdXQub3V0c2lkZVg7XG4gICAgY29uc3QgcmluZ1kgPSBzaWRlID09PSAnaW5zaWRlJyA/IHRoaXMubGF5b3V0Lmluc2lkZVkgOiB0aGlzLmxheW91dC5vdXRzaWRlWTtcbiAgICB0aGlzLnB1bHNlcy5wdXNoKHtcbiAgICAgIHg6IHJpbmdYLFxuICAgICAgeTogcmluZ1ksXG4gICAgICByYWRpdXM6IHRoaXMubGF5b3V0LnJpbmdSYWRpdXMgKiAwLjcyLFxuICAgICAgbWF4UmFkaXVzOiB0aGlzLmxheW91dC5yaW5nUmFkaXVzICogMS40NSxcbiAgICAgIGFscGhhOiAwLjUsXG4gICAgICBjb2xvcjogc2lkZSA9PT0gJ2luc2lkZScgPyAweDYyOTk3NyA6IDB4NmI4ZmE4LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkNhbG1Ub2tlbkFyYyhmcm9tWDogbnVtYmVyLCBmcm9tWTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdG9rZW4gPSB0aGlzLmFkZC5pbWFnZShmcm9tWCwgZnJvbVksICdjYWxtX3Rva2VuJykuc2V0RGVwdGgoNDUpLnNldFNjYWxlKDAuMTgpO1xuICAgIGNvbnN0IGRlc3RYID0gdGhpcy5sYXlvdXQudyAtIDExMDtcbiAgICBjb25zdCBkZXN0WSA9IDM0O1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRva2VuLFxuICAgICAgeDogZGVzdFgsXG4gICAgICB5OiBkZXN0WSxcbiAgICAgIHNjYWxlOiB7IGZyb206IDAuMjQsIHRvOiAwLjExIH0sXG4gICAgICBhbmdsZTogMTgwLFxuICAgICAgZHVyYXRpb246IDU0MCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlSW5PdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdG9rZW4uZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZVNlc3Npb24oKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIGNvbnN0IGlzUGVyZmVjdCA9IHRoaXMubWlzdGFrZXMgPT09IDA7XG4gICAgY29uc3QgbmV3bHlVbmxvY2tlZEFkdmFuY2VkID0gaXNQZXJmZWN0ICYmICF0aGlzLnByb2ZpbGUuYWR2YW5jZWRVbmxvY2tlZDtcblxuICAgIHRoaXMucHJvZmlsZS5zZXNzaW9uc0NvbXBsZXRlZCArPSAxO1xuICAgIGlmIChpc1BlcmZlY3QpIHtcbiAgICAgIHRoaXMucHJvZmlsZS5wZXJmZWN0U2Vzc2lvbnMgKz0gMTtcbiAgICAgIHRoaXMucHJvZmlsZS5hZHZhbmNlZFVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIHNvdW5kLnBsYXlTZngoJ3BlcmZlY3RfZWNobycpO1xuICAgICAgLy8gQ2VsZWJyYXRvcnkgdHJpcGxlIGdvbGRlbi1zYWdlIHB1bHNlXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoaSAqIDIyMCwgKCkgPT4ge1xuICAgICAgICAgIHRoaXMucHVsc2VzLnB1c2goe1xuICAgICAgICAgICAgeDogdGhpcy5sYXlvdXQuY2VudGVyWCxcbiAgICAgICAgICAgIHk6IHRoaXMubGF5b3V0LmNlbnRlclksXG4gICAgICAgICAgICByYWRpdXM6IDI0LFxuICAgICAgICAgICAgbWF4UmFkaXVzOiBNYXRoLm1heCh0aGlzLmxheW91dC53LCB0aGlzLmxheW91dC5oKSAqIDAuNTIsXG4gICAgICAgICAgICBhbHBoYTogMC42LFxuICAgICAgICAgICAgY29sb3I6IGkgPT09IDEgPyAweGUwYmU3MSA6IDB4NjI5OTc3LFxuICAgICAgICAgIH0pO1xuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgc291bmQucGxheVNmeCgnZm9jdXNfc3BhcmsnKTtcbiAgICB9XG5cbiAgICBjb25zdCB0b3RhbEF0dGVtcHRzID0gdGhpcy5zb3J0ZWRDb3VudCArIHRoaXMubWlzdGFrZXM7XG4gICAgY29uc3QgYWNjdXJhY3kgPSB0b3RhbEF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKHRoaXMuc29ydGVkQ291bnQgLyB0b3RhbEF0dGVtcHRzKSAqIDEwMCkgOiAxMDA7XG4gICAgY29uc3QgYWN0aW9uVGlwcyA9IHRoaXMuY29sbGVjdGVkQWN0aW9uVGlwcy5zbGljZSgwLCAzKTtcbiAgICBpZiAoYWN0aW9uVGlwcy5sZW5ndGggPT09IDApIHtcbiAgICAgIGFjdGlvblRpcHMucHVzaCgnVGFrZSB0aHJlZSBzbG93IGJyZWF0aHMgYmVmb3JlIHN0YXJ0aW5nIHlvdXIgbmV4dCBob21ld29yayBvciBjaG9yZS4nKTtcbiAgICB9XG5cbiAgICBjb25zdCBzdW1tYXJ5OiBTZXNzaW9uU3VtbWFyeURhdGEgPSB7XG4gICAgICB0aWVyOiB0aGlzLnRpZXIsXG4gICAgICB0b2tlbnNFYXJuZWQ6IHRoaXMuY2FsbVRva2VucyxcbiAgICAgIHNvcnRlZENvdW50OiB0aGlzLnNvcnRlZENvdW50LFxuICAgICAgbWlzdGFrZXM6IHRoaXMubWlzdGFrZXMsXG4gICAgICBhY2N1cmFjeSxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuc2Vzc2lvbkJlc3RTdHJlYWssXG4gICAgICBpc1BlcmZlY3QsXG4gICAgICBuZXdseVVubG9ja2VkQWR2YW5jZWQsXG4gICAgICBhY3Rpb25UaXBzLFxuICAgIH07XG5cbiAgICBpZiAobmV3bHlVbmxvY2tlZEFkdmFuY2VkICYmICF0aGlzLnByb2ZpbGUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKCdhZHZhbmNlZF90aWVyJykpIHtcbiAgICAgIHRoaXMucHJvZmlsZS5zZWVuQ29uY2VwdHMucHVzaCgnYWR2YW5jZWRfdGllcicpO1xuICAgICAgdGhpcy5wZW5kaW5nU3VtbWFyeSA9IHN1bW1hcnk7XG4gICAgICB2b2lkIHNhdmVQcm9maWxlKHRoaXMucHJvZmlsZSk7XG4gICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoNDUwLCAoKSA9PiB7XG4gICAgICAgIHRoaXMub3BlbkNvbmNlcHRNb2RhbCgnYWR2YW5jZWRfdGllcicpO1xuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHZvaWQgc2F2ZVByb2ZpbGUodGhpcy5wcm9maWxlKTtcbiAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg0NTAsICgpID0+IHtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgnc3VtbWFyeScsIHN1bW1hcnkpO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckFsbENhcmRzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNhcmRzKSB7XG4gICAgICBjLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuY2FyZHMgPSBbXTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBVUERBVEUgJiBERVRFUk1JTklTVElDIFNURVAgPT09PT09PT09PT09PT09PT09PT09XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWRUaW1lICs9IGR0O1xuXG4gICAgLy8gR2VudGxlIGFtYmllbnQgY29tcGFzcyByb3RhdGlvbiBvbiB0aXRsZSAmIGdhbWVwbGF5XG4gICAgdGhpcy5jb21wYXNzUm9zZS5yb3RhdGlvbiArPSBkdCAqICh0aGlzLmZvY3VzU3BhcmtSZW1haW5pbmcgPiAwID8gMC4xNCA6IDAuMDQ1KTtcblxuICAgIGlmICh0aGlzLm5lZWRsZUZsYXNoQWxwaGEgPiAwKSB7XG4gICAgICB0aGlzLm5lZWRsZUZsYXNoQWxwaGEgPSBNYXRoLm1heCgwLCB0aGlzLm5lZWRsZUZsYXNoQWxwaGEgLSBkdCAqIDEuOSk7XG4gICAgICB0aGlzLmNvbXBhc3NSb3NlLnNldFRpbnQoXG4gICAgICAgIFBoYXNlci5EaXNwbGF5LkNvbG9yLkludGVycG9sYXRlLkNvbG9yV2l0aENvbG9yKFxuICAgICAgICAgIFBoYXNlci5EaXNwbGF5LkNvbG9yLlZhbHVlVG9Db2xvcigweGZmZmZmZiksXG4gICAgICAgICAgUGhhc2VyLkRpc3BsYXkuQ29sb3IuVmFsdWVUb0NvbG9yKDB4OWJlMGI1KSxcbiAgICAgICAgICAxMDAsXG4gICAgICAgICAgTWF0aC5yb3VuZCh0aGlzLm5lZWRsZUZsYXNoQWxwaGEgKiAxMDApLFxuICAgICAgICApLmNvbG9yLFxuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuZm9jdXNTcGFya1JlbWFpbmluZyA+IDApIHtcbiAgICAgIGNvbnN0IGdsb3dQdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiA2KTtcbiAgICAgIHRoaXMuY29tcGFzc1Jvc2Uuc2V0VGludChcbiAgICAgICAgUGhhc2VyLkRpc3BsYXkuQ29sb3IuSW50ZXJwb2xhdGUuQ29sb3JXaXRoQ29sb3IoXG4gICAgICAgICAgUGhhc2VyLkRpc3BsYXkuQ29sb3IuVmFsdWVUb0NvbG9yKDB4ZmZmZmZmKSxcbiAgICAgICAgICBQaGFzZXIuRGlzcGxheS5Db2xvci5WYWx1ZVRvQ29sb3IoMHhmNmRmYTApLFxuICAgICAgICAgIDEwMCxcbiAgICAgICAgICBNYXRoLnJvdW5kKGdsb3dQdWxzZSAqIDU1KSxcbiAgICAgICAgKS5jb2xvcixcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29tcGFzc1Jvc2UuY2xlYXJUaW50KCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHJhZGlhbCBwdWxzZSB3YXZlc1xuICAgIHRoaXMucHVsc2VHZnguY2xlYXIoKTtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wdWxzZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnB1bHNlc1tpXTtcbiAgICAgIHAucmFkaXVzICs9IGR0ICogMzIwO1xuICAgICAgcC5hbHBoYSAtPSBkdCAqIDAuNzI7XG4gICAgICBpZiAocC5hbHBoYSA8PSAwIHx8IHAucmFkaXVzID49IHAubWF4UmFkaXVzKSB7XG4gICAgICAgIHRoaXMucHVsc2VzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICB0aGlzLnB1bHNlR2Z4LmxpbmVTdHlsZSgzLjUsIHAuY29sb3IsIHAuYWxwaGEpO1xuICAgICAgdGhpcy5wdWxzZUdmeC5zdHJva2VDaXJjbGUocC54LCBwLnksIHAucmFkaXVzKTtcbiAgICAgIHRoaXMucHVsc2VHZnguZmlsbFN0eWxlKHAuY29sb3IsIHAuYWxwaGEgKiAwLjE0KTtcbiAgICAgIHRoaXMucHVsc2VHZnguZmlsbENpcmNsZShwLngsIHAueSwgcC5yYWRpdXMgKiAwLjk2KTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IGludGVyYWN0aXZlIHR1dG9yaWFsIGFycm93IGluIHN0ZXAgMlxuICAgIHRoaXMuZ3VpZGVBcnJvd0dmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMiAmJiB0aGlzLmNhcmRzLmxlbmd0aCA+IDAgJiYgIXRoaXMuY2FyZHNbMF0uZHJhZ2dpbmcpIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNhcmRzWzBdLmNvbnRhaW5lcjtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWRUaW1lICogNSk7XG4gICAgICBjb25zdCB0eCA9IHRoaXMubGF5b3V0Lmluc2lkZVggKyB0aGlzLmxheW91dC5yaW5nUmFkaXVzICogMC40NTtcbiAgICAgIGNvbnN0IHR5ID0gdGhpcy5sYXlvdXQuaW5zaWRlWTtcbiAgICAgIGNvbnN0IHN4ID0gYy54IC0gKHRoaXMubGF5b3V0LmlzUG9ydHJhaXQgPyAyMCA6IDg2KTtcbiAgICAgIGNvbnN0IHN5ID0gYy55ICsgKHRoaXMubGF5b3V0LmlzUG9ydHJhaXQgPyAzOCA6IDApO1xuICAgICAgY29uc3QgYW5nID0gTWF0aC5hdGFuMih0eSAtIHN5LCB0eCAtIHN4KTtcbiAgICAgIHRoaXMuZ3VpZGVBcnJvd0dmeC5saW5lU3R5bGUoMy41LCAweDRiN2E1ZSwgcHVsc2UpO1xuICAgICAgdGhpcy5ndWlkZUFycm93R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5ndWlkZUFycm93R2Z4Lm1vdmVUbyhzeCwgc3kpO1xuICAgICAgdGhpcy5ndWlkZUFycm93R2Z4LmxpbmVUbyh0eCwgdHkpO1xuICAgICAgdGhpcy5ndWlkZUFycm93R2Z4Lm1vdmVUbyh0eCAtIE1hdGguY29zKGFuZyAtIDAuNSkgKiAxNCwgdHkgLSBNYXRoLnNpbihhbmcgLSAwLjUpICogMTQpO1xuICAgICAgdGhpcy5ndWlkZUFycm93R2Z4LmxpbmVUbyh0eCwgdHkpO1xuICAgICAgdGhpcy5ndWlkZUFycm93R2Z4LmxpbmVUbyh0eCAtIE1hdGguY29zKGFuZyArIDAuNSkgKiAxNCwgdHkgLSBNYXRoLnNpbihhbmcgKyAwLjUpICogMTQpO1xuICAgICAgdGhpcy5ndWlkZUFycm93R2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IENhbG0gQnJlZXplIHN3aXJsaW5nIHJpYmJvbnNcbiAgICB0aGlzLmJyZWV6ZUdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLmNhbG1CcmVlemVSZW1haW5pbmcgPiAwICYmICF0aGlzLm1vZGFsUGF1c2VkKSB7XG4gICAgICB0aGlzLmJyZWV6ZVBoYXNlICs9IGR0ICogMi44O1xuICAgICAgdGhpcy5kcmF3Q2FsbUJyZWV6ZVJpYmJvbnMoKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGFsUGF1c2VkKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUG9sbCBrZXlib2FyZCAmIGhhcmR3YXJlIGdhbWVwYWQgc2hvcnRjdXRzXG4gICAgdGhpcy5wb2xsUXVpY2tTb3J0SW5wdXRzKGR0KTtcblxuICAgIC8vIFVwZGF0ZSBGb2N1cyBTcGFyayAmIENhbG0gQnJlZXplIHRpbWVyc1xuICAgIGxldCBodWREaXJ0eSA9IGZhbHNlO1xuICAgIGlmICh0aGlzLmZvY3VzU3BhcmtSZW1haW5pbmcgPiAwKSB7XG4gICAgICB0aGlzLmZvY3VzU3BhcmtSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLmZvY3VzU3BhcmtSZW1haW5pbmcgLSBkdCk7XG4gICAgICB0aGlzLmNhbG1FbmVyZ3kgPSAodGhpcy5mb2N1c1NwYXJrUmVtYWluaW5nIC8gOS4wKSAqIDEwMDtcbiAgICAgIGh1ZERpcnR5ID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5jYWxtQnJlZXplUmVtYWluaW5nID4gMCkge1xuICAgICAgdGhpcy5jYWxtQnJlZXplUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy5jYWxtQnJlZXplUmVtYWluaW5nIC0gZHQpO1xuICAgICAgaHVkRGlydHkgPSB0cnVlO1xuICAgIH1cblxuICAgIGlmIChodWREaXJ0eSkge1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfVxuXG4gICAgLy8gVHV0b3JpYWwgc3RlcCAyIGhvbGRzIGEgc2luZ2xlIHByYWN0aWNlIGNhcmQgaW4gcGxhY2VcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDIpIHtcbiAgICAgIGZvciAoY29uc3QgY2FyZCBvZiB0aGlzLmNhcmRzKSB7XG4gICAgICAgIGlmICghY2FyZC5kcmFnZ2luZykge1xuICAgICAgICAgIGNvbnN0IGJhc2UgPSB0aGlzLmdldENhcmRUcmFja1BvcyhjYXJkKTtcbiAgICAgICAgICBjYXJkLmNvbnRhaW5lci5zZXRQb3NpdGlvbihiYXNlLngsIGJhc2UueSArIE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiAyLjUpICogNSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDb252ZXlvciBzcGF3bmluZ1xuICAgIGNvbnN0IHNwYXduSW50ZXJ2YWwgPSB0aGlzLmZvY3VzU3BhcmtSZW1haW5pbmcgPiAwID8gMS44NSA6IHRoaXMudGllciA9PT0gJ2FkdmFuY2VkJyA/IDIuNTUgOiAyLjk1O1xuICAgIHRoaXMuc3Bhd25UaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5zcGF3blRpbWVyIDw9IDAgJiYgdGhpcy5kZWNrSW5kZXggPCB0aGlzLmRlY2subGVuZ3RoICYmIHRoaXMuY2FyZHMubGVuZ3RoIDwgMykge1xuICAgICAgdGhpcy5zcGF3bk5leHRDYXJkKCk7XG4gICAgICB0aGlzLnNwYXduVGltZXIgPSBzcGF3bkludGVydmFsO1xuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgY2FyZHMgc21vb3RobHkgYWxvbmcgdGhlIGNvbnZleW9yXG4gICAgY29uc3Qgc3BlZWRNdWx0ID0gdGhpcy5mb2N1c1NwYXJrUmVtYWluaW5nID4gMCA/IDEuNDUgOiB0aGlzLnRpZXIgPT09ICdhZHZhbmNlZCcgPyAxLjEyIDogMS4wO1xuICAgIGNvbnN0IGJhc2VQcm9ncmVzc1NwZWVkID0gMC4wODIgKiBzcGVlZE11bHQ7XG5cbiAgICBmb3IgKGNvbnN0IGNhcmQgb2YgdGhpcy5jYXJkcykge1xuICAgICAgaWYgKGNhcmQuZHJhZ2dpbmcpIGNvbnRpbnVlO1xuICAgICAgY2FyZC5wcm9ncmVzcyArPSBiYXNlUHJvZ3Jlc3NTcGVlZCAqIGR0O1xuICAgICAgaWYgKGNhcmQucHJvZ3Jlc3MgPiAxLjApIHtcbiAgICAgICAgLy8gU2VyZW5lIGxvb3AgYmFjayB0byB0b3Agb2Ygc3RyZWFtIHNvIHBsYXllciBuZXZlciBsb3NlcyB1bmZhaXJseVxuICAgICAgICBjYXJkLnByb2dyZXNzID0gMC4wO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmdldENhcmRUcmFja1BvcyhjYXJkKTtcbiAgICAgIGNhcmQuY29udGFpbmVyLnggPSBQaGFzZXIuTWF0aC5MaW5lYXIoY2FyZC5jb250YWluZXIueCwgdGFyZ2V0LngsIE1hdGgubWluKDEsIGR0ICogNi41KSk7XG4gICAgICBjYXJkLmNvbnRhaW5lci55ID0gUGhhc2VyLk1hdGguTGluZWFyKGNhcmQuY29udGFpbmVyLnksIHRhcmdldC55LCBNYXRoLm1pbigxLCBkdCAqIDguNSkpO1xuXG4gICAgICAvLyBTdWJ0bGUgYnJlZXplIGhpZ2hsaWdodCBib3JkZXIgd2hlbiBDYWxtIEJyZWV6ZSBncm91cHMgbWF0Y2hpbmcgbm90ZXNcbiAgICAgIGNhcmQuZ2xvdy5jbGVhcigpO1xuICAgICAgaWYgKHRoaXMuY2FsbUJyZWV6ZVJlbWFpbmluZyA+IDApIHtcbiAgICAgICAgY29uc3QgdGludCA9IGNhcmQuaXRlbS5zaWRlID09PSAnaW5zaWRlJyA/IDB4NjI5OTc3IDogMHg2YjhmYTg7XG4gICAgICAgIGNhcmQuZ2xvdy5saW5lU3R5bGUoNSwgdGludCwgMC41NSk7XG4gICAgICAgIGNhcmQuZ2xvdy5zdHJva2VSb3VuZGVkUmVjdCgtMTk0LCAtMTA4LCAzODgsIDIxNiwgMTYpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmZvY3VzU3BhcmtSZW1haW5pbmcgPiAwKSB7XG4gICAgICAgIGNhcmQuZ2xvdy5saW5lU3R5bGUoNCwgMHhlMGJlNzEsIDAuNSk7XG4gICAgICAgIGNhcmQuZ2xvdy5zdHJva2VSb3VuZGVkUmVjdCgtMTk0LCAtMTA4LCAzODgsIDIxNiwgMTYpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NhbG1CcmVlemVSaWJib25zKCk6IHZvaWQge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBnID0gdGhpcy5icmVlemVHZng7XG4gICAgY29uc3QgYWxwaGEgPSBNYXRoLm1pbigwLjQyLCB0aGlzLmNhbG1CcmVlemVSZW1haW5pbmcgKiAwLjI1KTtcblxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgMzsgcisrKSB7XG4gICAgICBjb25zdCB5QmFzZSA9IEwuY29udmV5b3JTdGFydFkgKyAoTC5jb252ZXlvckVuZFkgLSBMLmNvbnZleW9yU3RhcnRZKSAqICgwLjIyICsgciAqIDAuMjgpO1xuICAgICAgZy5saW5lU3R5bGUoMi41LCByICUgMiA9PT0gMCA/IDB4NmQ5YzgwIDogMHg4MmEwYjMsIGFscGhhKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBzdGVwcyA9IDIwO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgICBjb25zdCB4ID0gTC53ICogMC4xNCArIHQgKiBMLncgKiAwLjcyO1xuICAgICAgICBjb25zdCB5ID0geUJhc2UgKyBNYXRoLnNpbih0ICogTWF0aC5QSSAqIDMgKyB0aGlzLmJyZWV6ZVBoYXNlICsgciAqIDEuNCkgKiAxNjtcbiAgICAgICAgaWYgKGkgPT09IDApIGcubW92ZVRvKHgsIHkpO1xuICAgICAgICBlbHNlIGcubGluZVRvKHgsIHkpO1xuICAgICAgfVxuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb2xsUXVpY2tTb3J0SW5wdXRzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5nYW1lcGFkQ29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biAtPSBkdDtcbiAgICB9XG5cbiAgICBpZiAoXG4gICAgICAodGhpcy5rZXlMZWZ0ICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleUxlZnQpKSB8fFxuICAgICAgKHRoaXMua2V5QSAmJiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlBKSlcbiAgICApIHtcbiAgICAgIHRoaXMuc29ydEZyb250Q2FyZCgnaW5zaWRlJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChcbiAgICAgICh0aGlzLmtleVJpZ2h0ICYmIFBoYXNlci5JbnB1dC5LZXlib2FyZC5KdXN0RG93bih0aGlzLmtleVJpZ2h0KSkgfHxcbiAgICAgICh0aGlzLmtleUQgJiYgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5RCkpXG4gICAgKSB7XG4gICAgICB0aGlzLnNvcnRGcm9udENhcmQoJ291dHNpZGUnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBIYXJkd2FyZSBnYW1lcGFkIHN1cHBvcnRcbiAgICBpZiAodGhpcy5nYW1lcGFkQ29vbGRvd24gPD0gMCAmJiBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHtcbiAgICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICAgIGZvciAoY29uc3QgcGFkIG9mIHBhZHMpIHtcbiAgICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBheGlzWCA9IHBhZC5heGVzPy5bMF0gPz8gMDtcbiAgICAgICAgY29uc3QgZHBhZExlZnQgPSBwYWQuYnV0dG9ucz8uWzE0XT8ucHJlc3NlZDtcbiAgICAgICAgY29uc3QgZHBhZFJpZ2h0ID0gcGFkLmJ1dHRvbnM/LlsxNV0/LnByZXNzZWQ7XG4gICAgICAgIGlmIChheGlzWCA8IC0wLjYgfHwgZHBhZExlZnQpIHtcbiAgICAgICAgICB0aGlzLnNvcnRGcm9udENhcmQoJ2luc2lkZScpO1xuICAgICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yODtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfSBlbHNlIGlmIChheGlzWCA+IDAuNiB8fCBkcGFkUmlnaHQpIHtcbiAgICAgICAgICB0aGlzLnNvcnRGcm9udENhcmQoJ291dHNpZGUnKTtcbiAgICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMjg7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdEh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmJ1cy5lbWl0KCdodWQnLCB7XG4gICAgICB0aWVyOiB0aGlzLnRpZXIsXG4gICAgICBzb3J0ZWRDb3VudDogdGhpcy5zb3J0ZWRDb3VudCxcbiAgICAgIHNlc3Npb25Ub3RhbDogdGhpcy5zZXNzaW9uVG90YWwsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgY2FsbUVuZXJneTogdGhpcy5jYWxtRW5lcmd5LFxuICAgICAgY2FsbVRva2VuczogdGhpcy5jYWxtVG9rZW5zLFxuICAgICAgZm9jdXNTcGFya0FjdGl2ZTogdGhpcy5mb2N1c1NwYXJrUmVtYWluaW5nID4gMCxcbiAgICAgIGZvY3VzU3BhcmtSZW1haW5pbmc6IHRoaXMuZm9jdXNTcGFya1JlbWFpbmluZyxcbiAgICAgIGNhbG1CcmVlemVBY3RpdmU6IHRoaXMuY2FsbUJyZWV6ZVJlbWFpbmluZyA+IDAsXG4gICAgICBjYWxtQnJlZXplUmVtYWluaW5nOiB0aGlzLmNhbG1CcmVlemVSZW1haW5pbmcsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5jYWxtVG9rZW5zLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDEsIDMgLSB0aGlzLm1pc3Rha2VzKSxcbiAgICAgIGNhbG1Ub2tlbnM6IHRoaXMuY2FsbVRva2VucyxcbiAgICAgIGNhbG1FbmVyZ3k6IE1hdGgucm91bmQodGhpcy5jYWxtRW5lcmd5KSxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLnNlc3Npb25CZXN0U3RyZWFrLFxuICAgICAgbWlzdGFrZXM6IHRoaXMubWlzdGFrZXMsXG4gICAgICBzb3J0ZWRDb3VudDogdGhpcy5zb3J0ZWRDb3VudCxcbiAgICAgIHNlc3Npb25Ub3RhbDogdGhpcy5zZXNzaW9uVG90YWwsXG4gICAgICB0aWVyOiB0aGlzLnRpZXIsXG4gICAgICBhZHZhbmNlZFVubG9ja2VkOiB0aGlzLnByb2ZpbGUuYWR2YW5jZWRVbmxvY2tlZCxcbiAgICAgIGZvY3VzU3BhcmtBY3RpdmU6IHRoaXMuZm9jdXNTcGFya1JlbWFpbmluZyA+IDAsXG4gICAgICBjYWxtQnJlZXplQWN0aXZlOiB0aGlzLmNhbG1CcmVlemVSZW1haW5pbmcgPiAwLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgIG1vZGFsT3BlbjogdGhpcy5tb2RhbFBhdXNlZCxcbiAgICAgIGFjdGl2ZUNhcmRzOiB0aGlzLmNhcmRzLmxlbmd0aCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMubGF5b3V0Py5jZW50ZXJYID8/IDApLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMubGF5b3V0Py5jZW50ZXJZID8/IDApLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0R3VpZGUsIENvbmNlcHRJZCwgU3RyZXNzb3JJdGVtIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU0FNUExFX0lURU06IFN0cmVzc29ySXRlbSA9IHtcbiAgaWQ6ICd0dXRfc3R1ZHknLFxuICB0ZXh0OiAnU3R1ZHlpbmcgMTUgbWludXRlcyBmb3IgdG9tb3Jyb3dcdTIwMTlzIHF1aXonLFxuICBzaWRlOiAnaW5zaWRlJyxcbiAgY2F0ZWdvcnk6ICdTY2hvb2wnLFxuICBoaW50OiAnWW91ciBzdHVkeSBoYWJpdHMgYW5kIGVmZm9ydCBhcmUgY2hvaWNlcyB5b3UgbWFrZSB5b3Vyc2VsZiwgc28gdGhpcyBiZWxvbmdzIEluc2lkZSBDb250cm9sLicsXG4gIGFjdGlvblRpcDogJ1NldCBhIDE1LW1pbnV0ZSBmb2N1cyB0aW1lciB0b25pZ2h0IGFuZCByZXZpZXcgeW91ciB0b3VnaGVzdCBmbGFzaGNhcmRzIGZpcnN0LicsXG4gIHRpZXI6ICdmb3VuZGF0aW9ucycsXG59O1xuXG5leHBvcnQgY29uc3QgU1RSRVNTT1JfREVDSzogU3RyZXNzb3JJdGVtW10gPSBbXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBGT1VOREFUSU9OUyBUSUVSIChJbnNpZGUgQ29udHJvbCkgPT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2ZfaW5fMScsXG4gICAgdGV4dDogJ1BhY2tpbmcgeW91ciBiYWNrcGFjayB0aGUgbmlnaHQgYmVmb3JlJyxcbiAgICBzaWRlOiAnaW5zaWRlJyxcbiAgICBjYXRlZ29yeTogJ1NjaG9vbCcsXG4gICAgaGludDogJ1ByZXBhcmluZyB5b3VyIG93biBiYWcgaXMgYSBjb25jcmV0ZSBoYWJpdCB5b3UgY2hvb3NlXHUyMDE0dGhhdCBtYWtlcyBpdCBJbnNpZGUgQ29udHJvbC4nLFxuICAgIGFjdGlvblRpcDogJ1BsYWNlIHlvdXIgaG9tZXdvcmsgZm9sZGVyIGFuZCB3YXRlciBib3R0bGUgaW4geW91ciBiYWcgYmVmb3JlIGJlZC4nLFxuICAgIHRpZXI6ICdmb3VuZGF0aW9ucycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZfaW5fMicsXG4gICAgdGV4dDogJ0Fza2luZyBhIHRlYWNoZXIgd2hlbiB5b3UgZmVlbCBzdHVjaycsXG4gICAgc2lkZTogJ2luc2lkZScsXG4gICAgY2F0ZWdvcnk6ICdTY2hvb2wnLFxuICAgIGhpbnQ6ICdTcGVha2luZyB1cCBhbmQgYXNraW5nIGZvciBoZWxwIGlzIHlvdXIgb3duIGNob2ljZSwgc28gaXQgc2l0cyBJbnNpZGUgQ29udHJvbC4nLFxuICAgIGFjdGlvblRpcDogJ1dyaXRlIGRvd24gb25lIHNwZWNpZmljIHF1ZXN0aW9uIGJlZm9yZSBjbGFzcyBzbyBhc2tpbmcgZmVlbHMgZWFzeS4nLFxuICAgIHRpZXI6ICdmb3VuZGF0aW9ucycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZfaW5fMycsXG4gICAgdGV4dDogJ1Rha2luZyB0aHJlZSBzbG93IGJyZWF0aHMgd2hlbiBmcnVzdHJhdGVkJyxcbiAgICBzaWRlOiAnaW5zaWRlJyxcbiAgICBjYXRlZ29yeTogJ0RhaWx5IExpZmUnLFxuICAgIGhpbnQ6ICdIb3cgeW91IGNhbG0geW91ciBib2R5IGFuZCByZXNwb25kIHRvIGJpZyBmZWVsaW5ncyBpcyBhbHdheXMgSW5zaWRlIENvbnRyb2wuJyxcbiAgICBhY3Rpb25UaXA6ICdQYXVzZSBhbmQgaW5oYWxlIGZvciA0IGNvdW50cywgZXhoYWxlIGZvciA0IGNvdW50cyBiZWZvcmUgcmVhY3RpbmcuJyxcbiAgICB0aWVyOiAnZm91bmRhdGlvbnMnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmX2luXzQnLFxuICAgIHRleHQ6ICdQcmFjdGljaW5nIGZyZWUgdGhyb3dzIGFmdGVyIHNjaG9vbCcsXG4gICAgc2lkZTogJ2luc2lkZScsXG4gICAgY2F0ZWdvcnk6ICdTcG9ydHMnLFxuICAgIGhpbnQ6ICdZb3VyIHByYWN0aWNlIHRpbWUgYW5kIGVmZm9ydCBhcmUgdXAgdG8geW91LCBwbGFjaW5nIHRoaXMgSW5zaWRlIENvbnRyb2wuJyxcbiAgICBhY3Rpb25UaXA6ICdQaWNrIG9uZSBzbWFsbCBza2lsbCB0byBwcmFjdGljZSBmb3IgMTAgZm9jdXNlZCBtaW51dGVzIHRvZGF5LicsXG4gICAgdGllcjogJ2ZvdW5kYXRpb25zJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZl9pbl81JyxcbiAgICB0ZXh0OiAnU3BlYWtpbmcga2luZGx5IGR1cmluZyBhIGRpc2FncmVlbWVudCcsXG4gICAgc2lkZTogJ2luc2lkZScsXG4gICAgY2F0ZWdvcnk6ICdGcmllbmRzJyxcbiAgICBoaW50OiAnWW91IGFsd2F5cyBzdGVlciB5b3VyIG93biB3b3JkcyBhbmQgdG9uZVx1MjAxNHRoYXQgYmVsb25ncyBJbnNpZGUgQ29udHJvbC4nLFxuICAgIGFjdGlvblRpcDogJ1VzZSBjYWxtIFwiSSBmZWVsLi4uXCIgc3RhdGVtZW50cyBpbnN0ZWFkIG9mIGJsYW1pbmcgZHVyaW5nIGEgdGVuc2UgbW9tZW50LicsXG4gICAgdGllcjogJ2ZvdW5kYXRpb25zJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZl9pbl82JyxcbiAgICB0ZXh0OiAnUHV0dGluZyB5b3VyIHBob25lIGF3YXkgZHVyaW5nIGhvbWV3b3JrJyxcbiAgICBzaWRlOiAnaW5zaWRlJyxcbiAgICBjYXRlZ29yeTogJ09ubGluZScsXG4gICAgaGludDogJ01hbmFnaW5nIHlvdXIgc2NyZWVuIGJvdW5kYXJpZXMgaXMgeW91ciBwZXJzb25hbCBjaG9pY2UsIHNvIGl0IGlzIEluc2lkZSBDb250cm9sLicsXG4gICAgYWN0aW9uVGlwOiAnS2VlcCB5b3VyIHBob25lIGluIGFub3RoZXIgcm9vbSBvciBvbiBEbyBOb3QgRGlzdHVyYiB3aGlsZSBzdHVkeWluZy4nLFxuICAgIHRpZXI6ICdmb3VuZGF0aW9ucycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZfaW5fNycsXG4gICAgdGV4dDogJ1N0YXJ0aW5nIGEgYmlnIHByb2plY3Qgb25lIHN0ZXAgZWFybHknLFxuICAgIHNpZGU6ICdpbnNpZGUnLFxuICAgIGNhdGVnb3J5OiAnU2Nob29sJyxcbiAgICBoaW50OiAnQnJlYWtpbmcgd29yayBpbnRvIHNtYWxsIHN0ZXBzIGlzIHlvdXIgb3duIGFjdGlvblx1MjAxNGl0IGJlbG9uZ3MgSW5zaWRlIENvbnRyb2wuJyxcbiAgICBhY3Rpb25UaXA6ICdTcGVuZCBqdXN0IDEwIG1pbnV0ZXMgZHJhZnRpbmcgYW4gb3V0bGluZSBiZWZvcmUgdGhlIGRlYWRsaW5lIGZlZWxzIGNsb3NlLicsXG4gICAgdGllcjogJ2ZvdW5kYXRpb25zJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZl9pbl84JyxcbiAgICB0ZXh0OiAnR29pbmcgdG8gYmVkIG9uIHRpbWUgYmVmb3JlIGEgYnVzeSBkYXknLFxuICAgIHNpZGU6ICdpbnNpZGUnLFxuICAgIGNhdGVnb3J5OiAnSG9tZScsXG4gICAgaGludDogJ1Byb3RlY3RpbmcgeW91ciByZXN0IHJvdXRpbmUgaXMgYSBjaG9pY2UgeW91IGNhbiBtYWtlXHUyMDE0SW5zaWRlIENvbnRyb2wuJyxcbiAgICBhY3Rpb25UaXA6ICdEaW0gc2NyZWVucyAyMCBtaW51dGVzIGJlZm9yZSBiZWR0aW1lIHRvIGhlbHAgeW91ciBtaW5kIHVud2luZC4nLFxuICAgIHRpZXI6ICdmb3VuZGF0aW9ucycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZfaW5fOScsXG4gICAgdGV4dDogJ1RlbGxpbmcgdGhlIHRydXRoIGFmdGVyIG1ha2luZyBhIG1pc3Rha2UnLFxuICAgIHNpZGU6ICdpbnNpZGUnLFxuICAgIGNhdGVnb3J5OiAnSG9tZScsXG4gICAgaGludDogJ0hvbmVzdHkgYW5kIGludGVncml0eSBhcmUgYWx3YXlzIGluIHlvdXIgaGFuZHMsIG1ha2luZyB0aGlzIEluc2lkZSBDb250cm9sLicsXG4gICAgYWN0aW9uVGlwOiAnT3duIGEgc21hbGwgbWlzdGFrZSByaWdodCBhd2F5IGFuZCBzdWdnZXN0IGhvdyB5b3Ugd2lsbCBtYWtlIGl0IHJpZ2h0LicsXG4gICAgdGllcjogJ2ZvdW5kYXRpb25zJyxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT0gRk9VTkRBVElPTlMgVElFUiAoT3V0c2lkZSBDb250cm9sKSA9PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnZl9vdXRfMScsXG4gICAgdGV4dDogJ1JhaW4gY2FuY2VsaW5nIG91dGRvb3IgcmVjZXNzIG9yIHByYWN0aWNlJyxcbiAgICBzaWRlOiAnb3V0c2lkZScsXG4gICAgY2F0ZWdvcnk6ICdEYWlseSBMaWZlJyxcbiAgICBoaW50OiAnTm9ib2R5IGNhbiBzdGVlciB0aGUgd2VhdGhlciEgTGV0IGl0IGdvIGludG8gT3V0c2lkZSBDb250cm9sIGFuZCBwbGFuIGFuIGluZG9vciBvcHRpb24uJyxcbiAgICBhY3Rpb25UaXA6ICdLZWVwIGEgYmFja3VwIGluZG9vciBnYW1lIG9yIGJvb2sgcmVhZHkgZm9yIHJhaW55IGRheXMuJyxcbiAgICB0aWVyOiAnZm91bmRhdGlvbnMnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmX291dF8yJyxcbiAgICB0ZXh0OiAnSGVhdnkgdHJhZmZpYyBtYWtpbmcgdGhlIHNjaG9vbCBidXMgc2xvdycsXG4gICAgc2lkZTogJ291dHNpZGUnLFxuICAgIGNhdGVnb3J5OiAnRGFpbHkgTGlmZScsXG4gICAgaGludDogJ1JvYWQgdHJhZmZpYyBpcyBvdXRzaWRlIHlvdXIgaGFuZHMuIFJlbGVhc2UgdGhlIHdvcnJ5IGludG8gT3V0c2lkZSBDb250cm9sLicsXG4gICAgYWN0aW9uVGlwOiAnVXNlIGJ1cyBkZWxheXMgYXMgcXVpZXQgdGltZSB0byBsaXN0ZW4gdG8gbXVzaWMgb3IgcmV2aWV3IG5vdGVzLicsXG4gICAgdGllcjogJ2ZvdW5kYXRpb25zJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZl9vdXRfMycsXG4gICAgdGV4dDogJ0EgY2xhc3NtYXRlIGJlaW5nIGluIGEgZ3J1bXB5IG1vb2QnLFxuICAgIHNpZGU6ICdvdXRzaWRlJyxcbiAgICBjYXRlZ29yeTogJ0ZyaWVuZHMnLFxuICAgIGhpbnQ6ICdPdGhlciBwZW9wbGVcdTIwMTlzIG1vb2RzIGJlbG9uZyB0byB0aGVtXHUyMDE0bm90IHlvdS4gU29ydCB0aGlzIGludG8gT3V0c2lkZSBDb250cm9sLicsXG4gICAgYWN0aW9uVGlwOiAnT2ZmZXIgYSBmcmllbmRseSBzbWlsZSwgdGhlbiBmb2N1cyBvbiB5b3VyIG93biBjYWxtIGRheS4nLFxuICAgIHRpZXI6ICdmb3VuZGF0aW9ucycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Zfb3V0XzQnLFxuICAgIHRleHQ6ICdBIG1pc3Rha2UgeW91IG1hZGUgbGFzdCB3ZWVrJyxcbiAgICBzaWRlOiAnb3V0c2lkZScsXG4gICAgY2F0ZWdvcnk6ICdTY2hvb2wnLFxuICAgIGhpbnQ6ICdUaGUgcGFzdCBjYW5ub3QgYmUgcmV3cml0dGVuLCBzbyBpdCBzaXRzIE91dHNpZGUgQ29udHJvbC4gT25seSB3aGF0IHlvdSBsZWFybiBuZXh0IGlzIHVwIHRvIHlvdS4nLFxuICAgIGFjdGlvblRpcDogJ1dyaXRlIGRvd24gb25lIGxlc3NvbiBmcm9tIGxhc3Qgd2VlaywgdGhlbiB0dXJuIHRoZSBwYWdlLicsXG4gICAgdGllcjogJ2ZvdW5kYXRpb25zJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZl9vdXRfNScsXG4gICAgdGV4dDogJ0hvdyBtYW55IGxpa2VzIGEgcGhvdG8gZ2V0cyBvbmxpbmUnLFxuICAgIHNpZGU6ICdvdXRzaWRlJyxcbiAgICBjYXRlZ29yeTogJ09ubGluZScsXG4gICAgaGludDogJ090aGVyIHBlb3BsZVx1MjAxOXMgY2xpY2tzIGFuZCBhbGdvcml0aG1zIGFyZSBPdXRzaWRlIENvbnRyb2xcdTIwMTR5b3VyIHNlbGYtd29ydGggaXNuXHUyMDE5dCBhIHNjb3JlLicsXG4gICAgYWN0aW9uVGlwOiAnU2hhcmUgdGhpbmdzIHlvdSBnZW51aW5lbHkgZW5qb3kgd2l0aG91dCByZWZyZXNoaW5nIHRoZSBsaWtlIGNvdW50LicsXG4gICAgdGllcjogJ2ZvdW5kYXRpb25zJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZl9vdXRfNicsXG4gICAgdGV4dDogJ0EgcmVmZXJlZSBtYWtpbmcgYSB0b3VnaCBjYWxsIGluIGEgZ2FtZScsXG4gICAgc2lkZTogJ291dHNpZGUnLFxuICAgIGNhdGVnb3J5OiAnU3BvcnRzJyxcbiAgICBoaW50OiAnWW91IGNhbm5vdCBjaGFuZ2UgdGhlIHJlZmVyZWVcdTIwMTlzIHdoaXN0bGUsIHNvIHJlbGVhc2UgaXQgdG8gT3V0c2lkZSBDb250cm9sIGFuZCBmb2N1cyBvbiB0aGUgbmV4dCBwbGF5LicsXG4gICAgYWN0aW9uVGlwOiAnVGFrZSBvbmUgcXVpY2sgYnJlYXRoIGFmdGVyIGEgdG91Z2ggY2FsbCBhbmQgaHVzdGxlIGJhY2sgaW50byBwb3NpdGlvbi4nLFxuICAgIHRpZXI6ICdmb3VuZGF0aW9ucycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Zfb3V0XzcnLFxuICAgIHRleHQ6ICdXaGF0IHN0cmFuZ2VycyB0aGluayBvZiB5b3VyIHNuZWFrZXJzJyxcbiAgICBzaWRlOiAnb3V0c2lkZScsXG4gICAgY2F0ZWdvcnk6ICdGcmllbmRzJyxcbiAgICBoaW50OiAnT3RoZXJzXHUyMDE5IG9waW5pb25zIGxpdmUgaW4gdGhlaXIgaGVhZHMsIG5vdCB5b3Vyc1x1MjAxNHNvcnQgdGhpcyBpbnRvIE91dHNpZGUgQ29udHJvbC4nLFxuICAgIGFjdGlvblRpcDogJ1dlYXIgd2hhdCBmZWVscyBjb21mb3J0YWJsZSBhbmQgYXV0aGVudGljIHRvIHlvdS4nLFxuICAgIHRpZXI6ICdmb3VuZGF0aW9ucycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Zfb3V0XzgnLFxuICAgIHRleHQ6ICdUaGUgV2ktRmkgZ2xpdGNoaW5nIGR1cmluZyBhIHZpZGVvIGNhbGwnLFxuICAgIHNpZGU6ICdvdXRzaWRlJyxcbiAgICBjYXRlZ29yeTogJ09ubGluZScsXG4gICAgaGludDogJ1N1ZGRlbiB0ZWNoIGhpY2N1cHMgaGFwcGVuIHRvIGV2ZXJ5b25lIGFuZCBhcmUgT3V0c2lkZSBDb250cm9sOyB5b3VyIGNhbG0gcGF0aWVuY2UgaXMgaW5zaWRlLicsXG4gICAgYWN0aW9uVGlwOiAnU3RheSBjYWxtLCByZWNvbm5lY3Qgb25jZSwgYW5kIG1lc3NhZ2UgeW91ciB0ZWFjaGVyIGlmIG5lZWRlZC4nLFxuICAgIHRpZXI6ICdmb3VuZGF0aW9ucycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Zfb3V0XzknLFxuICAgIHRleHQ6ICdBIHN1ZGRlbiBwb3AgcXVpeiBhbm5vdW5jZWQgaW4gY2xhc3MnLFxuICAgIHNpZGU6ICdvdXRzaWRlJyxcbiAgICBjYXRlZ29yeTogJ1NjaG9vbCcsXG4gICAgaGludDogJ1lvdSBkb25cdTIwMTl0IGNvbnRyb2wgd2hlbiBhIHRlYWNoZXIgc2NoZWR1bGVzIGEgcXVpelx1MjAxNHRoYXQgaXMgT3V0c2lkZSBDb250cm9sLicsXG4gICAgYWN0aW9uVGlwOiAnRG8gYSBxdWljayA1LW1pbnV0ZSByZXZpZXcgYWZ0ZXIgZWFjaCBjbGFzcyBzbyBzdXJwcmlzZXMgZmVlbCBzbWFsbGVyLicsXG4gICAgdGllcjogJ2ZvdW5kYXRpb25zJyxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT0gQURWQU5DRUQgUFJBQ1RJQ0UgVElFUiAoSW5zaWRlIENvbnRyb2wpID09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdhX2luXzEnLFxuICAgIHRleHQ6ICdSZWhlYXJzaW5nIHlvdXIgc3BlZWNoIG91dCBsb3VkIHR3aWNlJyxcbiAgICBzaWRlOiAnaW5zaWRlJyxcbiAgICBjYXRlZ29yeTogJ1NjaG9vbCcsXG4gICAgaGludDogJ1lvdXIgcHJlcGFyYXRpb24gaXMgYWx3YXlzIEluc2lkZSBDb250cm9sLCBldmVuIHdoZW4geW91IGZlZWwgYnV0dGVyZmxpZXMgYmVmb3JlIHNwZWFraW5nLicsXG4gICAgYWN0aW9uVGlwOiAnUHJhY3RpY2UgeW91ciBvcGVuaW5nIHR3byBzZW50ZW5jZXMgaW4gZnJvbnQgb2YgYSBtaXJyb3Igb3IgZmFtaWx5IG1lbWJlci4nLFxuICAgIHRpZXI6ICdhZHZhbmNlZCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FfaW5fMicsXG4gICAgdGV4dDogJ1BhdXNpbmcgYmVmb3JlIHJlcGx5aW5nIHRvIGEgcnVkZSBjb21tZW50JyxcbiAgICBzaWRlOiAnaW5zaWRlJyxcbiAgICBjYXRlZ29yeTogJ09ubGluZScsXG4gICAgaGludDogJ1lvdSBjYW5cdTIwMTl0IHN0b3Agc29tZW9uZSBmcm9tIHBvc3RpbmcsIGJ1dCBjaG9vc2luZyBhIGNhbG0gcGF1c2UgaXMgMTAwJSBJbnNpZGUgQ29udHJvbC4nLFxuICAgIGFjdGlvblRpcDogJ1dhaXQgMTAgbWludXRlcyBiZWZvcmUgcmVwbHlpbmcgdG8gYW55IG1lc3NhZ2UgdGhhdCBtYWtlcyB5b3VyIGhlYXJ0IHJhY2UuJyxcbiAgICB0aWVyOiAnYWR2YW5jZWQnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhX2luXzMnLFxuICAgIHRleHQ6ICdHaXZpbmcgZnVsbCBlZmZvcnQgZXZlbiB3aGVuIHRoZSB0ZWFtIGlzIGJlaGluZCcsXG4gICAgc2lkZTogJ2luc2lkZScsXG4gICAgY2F0ZWdvcnk6ICdTcG9ydHMnLFxuICAgIGhpbnQ6ICdUaGUgc2NvcmVib2FyZCBpc25cdTIwMTl0IGZ1bGx5IHVwIHRvIHlvdSwgYnV0IHlvdXIgaHVzdGxlIGFuZCBzcG9ydHNtYW5zaGlwIGFyZSBJbnNpZGUgQ29udHJvbC4nLFxuICAgIGFjdGlvblRpcDogJ0ZvY3VzIG9uIGVuY291cmFnaW5nIG9uZSB0ZWFtbWF0ZSBvbiB0aGUgdmVyeSBuZXh0IHBsYXkuJyxcbiAgICB0aWVyOiAnYWR2YW5jZWQnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhX2luXzQnLFxuICAgIHRleHQ6ICdDaGVja2luZyB5b3VyIGNoZWNrbGlzdCBiZWZvcmUgc3VibWl0dGluZyB3b3JrJyxcbiAgICBzaWRlOiAnaW5zaWRlJyxcbiAgICBjYXRlZ29yeTogJ1NjaG9vbCcsXG4gICAgaGludDogJ0NhcmVmdWwgc2VsZi1yZXZpZXcgaXMgYSByZWFsLXdvcmxkIHdvcmtmbG93IHRvb2wgY29tcGxldGVseSBJbnNpZGUgQ29udHJvbC4nLFxuICAgIGFjdGlvblRpcDogJ01ha2UgYSAzLWl0ZW0gcHJlLXN1Ym1pdCBjaGVja2xpc3Q6IG5hbWUsIGRpcmVjdGlvbnMgZm9sbG93ZWQsIHByb29mcmVhZC4nLFxuICAgIHRpZXI6ICdhZHZhbmNlZCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FfaW5fNScsXG4gICAgdGV4dDogJ0xpc3RlbmluZyBjbG9zZWx5IGJlZm9yZSBnaXZpbmcgYWR2aWNlIHRvIGEgZnJpZW5kJyxcbiAgICBzaWRlOiAnaW5zaWRlJyxcbiAgICBjYXRlZ29yeTogJ0ZyaWVuZHMnLFxuICAgIGhpbnQ6ICdDaG9vc2luZyB0byBsaXN0ZW4gd2l0aCBlbXBhdGh5IGlzIHlvdXIgb3duIGFjdGlvblx1MjAxNEluc2lkZSBDb250cm9sLicsXG4gICAgYWN0aW9uVGlwOiAnQXNrIFwiRG8geW91IHdhbnQgYWR2aWNlLCBvciBqdXN0IHNvbWVvbmUgdG8gbGlzdGVuP1wiIG5leHQgdGltZSBhIGZyaWVuZCB2ZW50cy4nLFxuICAgIHRpZXI6ICdhZHZhbmNlZCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FfaW5fNicsXG4gICAgdGV4dDogJ1NjaGVkdWxpbmcgYSAyMC1taW51dGUgc3R1ZHkgYmxvY2sgb24geW91ciBjYWxlbmRhcicsXG4gICAgc2lkZTogJ2luc2lkZScsXG4gICAgY2F0ZWdvcnk6ICdIb21lJyxcbiAgICBoaW50OiAnUGxhbm5pbmcgeW91ciBvd24gdGltZSB3aXRoIGEgc2ltcGxlIHNjaGVkdWxlIGlzIGEgcHJhY3RpY2FsIHNraWxsIEluc2lkZSBDb250cm9sLicsXG4gICAgYWN0aW9uVGlwOiAnUGljayBvbmUgc3RlYWR5IDIwLW1pbnV0ZSBob21ld29yayB3aW5kb3cgb24geW91ciBmYW1pbHkgY2FsZW5kYXIuJyxcbiAgICB0aWVyOiAnYWR2YW5jZWQnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhX2luXzcnLFxuICAgIHRleHQ6ICdBcG9sb2dpemluZyBzaW5jZXJlbHkgd2hlbiB5b3UgaHVydCBzb21lb25lJyxcbiAgICBzaWRlOiAnaW5zaWRlJyxcbiAgICBjYXRlZ29yeTogJ0ZyaWVuZHMnLFxuICAgIGhpbnQ6ICdPZmZlcmluZyBhIGdlbnVpbmUgYXBvbG9neSBpcyB5b3VyIGNob2ljZSAoSW5zaWRlIENvbnRyb2wpLCBldmVuIGlmIHRoZWlyIHJlYWN0aW9uIGlzIHVwIHRvIHRoZW0uJyxcbiAgICBhY3Rpb25UaXA6ICdTYXkgd2hhdCBoYXBwZW5lZCBjbGVhcmx5IGFuZCBob3cgeW91IHdpbGwgZG8gYmV0dGVyIG5leHQgdGltZS4nLFxuICAgIHRpZXI6ICdhZHZhbmNlZCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FfaW5fOCcsXG4gICAgdGV4dDogJ0Nob29zaW5nIGtpbmQgc2VsZi10YWxrIGFmdGVyIGEgaGFyZCB0ZXN0JyxcbiAgICBzaWRlOiAnaW5zaWRlJyxcbiAgICBjYXRlZ29yeTogJ1NjaG9vbCcsXG4gICAgaGludDogJ1RoZSB2b2ljZSBpbnNpZGUgeW91ciBoZWFkIGlzIHNvbWV0aGluZyB5b3UgY2FuIHByYWN0aWNlIHN0ZWVyaW5nXHUyMDE0SW5zaWRlIENvbnRyb2wuJyxcbiAgICBhY3Rpb25UaXA6ICdTd2FwIFwiSVx1MjAxOW0gYmFkIGF0IHRoaXNcIiBmb3IgXCJJXHUyMDE5bSBzdGlsbCBsZWFybmluZyB0aGlzIHN0ZXAuXCInLFxuICAgIHRpZXI6ICdhZHZhbmNlZCcsXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09IEFEVkFOQ0VEIFBSQUNUSUNFIFRJRVIgKE91dHNpZGUgQ29udHJvbCkgPT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2Ffb3V0XzEnLFxuICAgIHRleHQ6ICdXaGV0aGVyIGEgZnJpZW5kIGZvcmdpdmVzIHlvdSByaWdodCBhd2F5JyxcbiAgICBzaWRlOiAnb3V0c2lkZScsXG4gICAgY2F0ZWdvcnk6ICdGcmllbmRzJyxcbiAgICBoaW50OiAnWW91ciBhcG9sb2d5IGlzIEluc2lkZSBDb250cm9sLCBidXQgc29tZW9uZSBlbHNlXHUyMDE5cyB0aW1lbGluZSB0byBmb3JnaXZlIGlzIE91dHNpZGUgQ29udHJvbC4nLFxuICAgIGFjdGlvblRpcDogJ0dpdmUgeW91ciBmcmllbmQgc3BhY2Ugd2hpbGUgc2hvd2luZyBraW5kbmVzcyB0aHJvdWdoIHlvdXIgc3RlYWR5IGFjdGlvbnMuJyxcbiAgICB0aWVyOiAnYWR2YW5jZWQnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhX291dF8yJyxcbiAgICB0ZXh0OiAnV2hvIHRoZSBjb2FjaCBwaWNrcyBmb3IgdGhlIHN0YXJ0aW5nIGxpbmV1cCcsXG4gICAgc2lkZTogJ291dHNpZGUnLFxuICAgIGNhdGVnb3J5OiAnU3BvcnRzJyxcbiAgICBoaW50OiAnWW91ciBlZmZvcnQgYXQgcHJhY3RpY2UgaXMgSW5zaWRlIENvbnRyb2w7IHRoZSBjb2FjaFx1MjAxOXMgZmluYWwgcm9zdGVyIGRlY2lzaW9uIGlzIE91dHNpZGUgQ29udHJvbC4nLFxuICAgIGFjdGlvblRpcDogJ0FzayB0aGUgY29hY2ggZm9yIG9uZSBzcGVjaWZpYyBza2lsbCB0byBpbXByb3ZlIHRoaXMgd2Vlay4nLFxuICAgIHRpZXI6ICdhZHZhbmNlZCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Ffb3V0XzMnLFxuICAgIHRleHQ6ICdXaGV0aGVyIGEgZ3JvdXAgcGFydG5lciBmb3JnZXRzIHRoZWlyIHBhcnQnLFxuICAgIHNpZGU6ICdvdXRzaWRlJyxcbiAgICBjYXRlZ29yeTogJ1NjaG9vbCcsXG4gICAgaGludDogJ1lvdSBjYW4gY29tbXVuaWNhdGUgY2xlYXJseSwgYnV0IHlvdSBjYW5ub3QgZm9yY2Ugc29tZW9uZSBlbHNlXHUyMDE5cyBjaG9pY2VzXHUyMDE0T3V0c2lkZSBDb250cm9sLicsXG4gICAgYWN0aW9uVGlwOiAnQ2hlY2sgaW4gd2l0aCB0ZWFtbWF0ZXMgdHdvIGRheXMgZWFybHkgc28gdGhlcmUgaXMgdGltZSB0byBhZGp1c3QgY2FsbWx5LicsXG4gICAgdGllcjogJ2FkdmFuY2VkJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYV9vdXRfNCcsXG4gICAgdGV4dDogJ1J1bW9yIG9yIGdvc3NpcCBzcHJlYWRpbmcgaW4gdGhlIGhhbGx3YXknLFxuICAgIHNpZGU6ICdvdXRzaWRlJyxcbiAgICBjYXRlZ29yeTogJ0ZyaWVuZHMnLFxuICAgIGhpbnQ6ICdZb3UgY2Fubm90IGNvbnRyb2wgd2hhdCBvdGhlcnMgd2hpc3BlciAoT3V0c2lkZSBDb250cm9sKVx1MjAxNG9ubHkgdGhhdCB5b3UgcmVmdXNlIHRvIHBhc3MgaXQgb24uJyxcbiAgICBhY3Rpb25UaXA6ICdDaGFuZ2UgdGhlIHN1YmplY3Qgb3Igc3BlYWsgdXAga2luZGx5IHdoZW4gcnVtb3JzIHN0YXJ0LicsXG4gICAgdGllcjogJ2FkdmFuY2VkJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYV9vdXRfNScsXG4gICAgdGV4dDogJ0hvdyBoYXJkIHRoZSBib251cyBxdWVzdGlvbiBvbiB0aGUgZXhhbSBpcycsXG4gICAgc2lkZTogJ291dHNpZGUnLFxuICAgIGNhdGVnb3J5OiAnU2Nob29sJyxcbiAgICBoaW50OiAnVGhlIHRlc3Qgd3JpdGVyXHUyMDE5cyBxdWVzdGlvbnMgYXJlIE91dHNpZGUgQ29udHJvbDsgeW91ciBzdGVhZHkgcGFjaW5nIGR1cmluZyB0aGUgdGVzdCBpcyBpbnNpZGUuJyxcbiAgICBhY3Rpb25UaXA6ICdBbnN3ZXIgY29uZmlkZW50IHF1ZXN0aW9ucyBmaXJzdCwgdGhlbiByZXR1cm4gdG8gdHJpY2t5IG9uZXMgd2l0aCBjbGVhciBmb2N1cy4nLFxuICAgIHRpZXI6ICdhZHZhbmNlZCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Ffb3V0XzYnLFxuICAgIHRleHQ6ICdHZXR0aW5nIHBpY2tlZCBmb3IgYSBzY2hvb2wgY2x1YiBhdWRpdGlvbicsXG4gICAgc2lkZTogJ291dHNpZGUnLFxuICAgIGNhdGVnb3J5OiAnU2Nob29sJyxcbiAgICBoaW50OiAnUHJlcGFyaW5nIHlvdXIgYmVzdCBhdWRpdGlvbiBpcyBJbnNpZGUgQ29udHJvbDsgdGhlIGp1ZGdlc1x1MjAxOSBmaW5hbCBzZWxlY3Rpb24gaXMgT3V0c2lkZSBDb250cm9sLicsXG4gICAgYWN0aW9uVGlwOiAnQ2VsZWJyYXRlIHNob3dpbmcgdXAgYW5kIHRyeWluZywgcmVnYXJkbGVzcyBvZiB0aGUgcmVzdWx0LicsXG4gICAgdGllcjogJ2FkdmFuY2VkJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYV9vdXRfNycsXG4gICAgdGV4dDogJ0Egc2libGluZyBoYXZpbmcgYSBsb3VkIGRheSBhdCBob21lJyxcbiAgICBzaWRlOiAnb3V0c2lkZScsXG4gICAgY2F0ZWdvcnk6ICdIb21lJyxcbiAgICBoaW50OiAnT3RoZXIgZmFtaWx5IG1lbWJlcnNcdTIwMTkgZW5lcmd5IGlzIE91dHNpZGUgQ29udHJvbDsgYXNraW5nIHBvbGl0ZWx5IGZvciBxdWlldCBvciB1c2luZyBoZWFkcGhvbmVzIGlzIGluc2lkZS4nLFxuICAgIGFjdGlvblRpcDogJ1NldCB1cCBhIGNvenkgcXVpZXQgY29ybmVyIG9yIGdlbnRsZSBiYWNrZ3JvdW5kIGF1ZGlvIGZvciBmb2N1cyB0aW1lLicsXG4gICAgdGllcjogJ2FkdmFuY2VkJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYV9vdXRfOCcsXG4gICAgdGV4dDogJ1doZXRoZXIgZXZlcnlvbmUgYWdyZWVzIHdpdGggeW91ciBpZGVhJyxcbiAgICBzaWRlOiAnb3V0c2lkZScsXG4gICAgY2F0ZWdvcnk6ICdEYWlseSBMaWZlJyxcbiAgICBoaW50OiAnU2hhcmluZyB5b3VyIHRob3VnaHQgcmVzcGVjdGZ1bGx5IGlzIEluc2lkZSBDb250cm9sOyBvdGhlcnNcdTIwMTkgYWdyZWVtZW50IGlzIE91dHNpZGUgQ29udHJvbC4nLFxuICAgIGFjdGlvblRpcDogJ1NoYXJlIHlvdXIgcmVhc29uIGNhbG1seSwgdGhlbiBzdGF5IGN1cmlvdXMgYWJvdXQgb3RoZXIgdmlld3BvaW50cy4nLFxuICAgIHRpZXI6ICdhZHZhbmNlZCcsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9HVUlERVM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRHdWlkZT4gPSB7XG4gIHR1dG9yaWFsX2ludHJvOiB7XG4gICAgaWQ6ICd0dXRvcmlhbF9pbnRybycsXG4gICAgZXllYnJvdzogJ1N0ZXAgMSBvZiAzIFx1MDBCNyBXZWxjb21lJyxcbiAgICB0aXRsZTogJ1RoZSBDaXJjbGUgb2YgQ29udHJvbCcsXG4gICAgYm9keTogJ0V2ZXJ5IGRheSBicmluZ3Mgc21hbGwgd29ycmllcyBhbmQgYmlnIGNoYWxsZW5nZXMuIEFuY2llbnQgU3RvaWMgdGhpbmtlcnMgcHJhY3RpY2VkIGEgc2ltcGxlIGhhYml0OiBmb2N1cyB5b3VyIGVuZXJneSBvbiB3aGF0IHlvdSBjYW4gc3RlZXIsIGFuZCBnZW50bHkgcmVsZWFzZSB3aGF0IHlvdSBjYW5ub3QuJyxcbiAgICBidWxsZXRzOiBbXG4gICAgICAnSW5zaWRlIENvbnRyb2wgKFNhZ2UgUmluZyk6IHlvdXIgZWZmb3J0LCBwcmVwYXJhdGlvbiwgYXR0aXR1ZGUsIGFuZCBjaG9pY2VzLicsXG4gICAgICAnT3V0c2lkZSBDb250cm9sIChTbGF0ZSBSaW5nKTogd2VhdGhlciwgdHJhZmZpYywgb3RoZXIgcGVvcGxlXHUyMDE5cyBtb29kcywgYW5kIHRoZSBwYXN0LicsXG4gICAgXSxcbiAgICBwcmltYXJ5TGFiZWw6ICdUcnkgT25lIFRvZ2V0aGVyJyxcbiAgICBzZWNvbmRhcnlMYWJlbDogJ1NraXAgVHV0b3JpYWwnLFxuICB9LFxuICB0dXRvcmlhbF9mbG93OiB7XG4gICAgaWQ6ICd0dXRvcmlhbF9mbG93JyxcbiAgICBleWVicm93OiAnU3RlcCAzIG9mIDMgXHUwMEI3IFJlYWR5IHRvIE5hdmlnYXRlJyxcbiAgICB0aXRsZTogJ0NhbG0gRW5lcmd5ICYgU3RyZWFrcycsXG4gICAgYm9keTogJ05pY2VseSBzb3J0ZWQhIEVhY2ggcmlnaHQgc29ydCB0dXJucyB3b3JyeSBpbnRvIGEgQ2FsbSBBY3Rpb24gVG9rZW4gYW5kIGZpbGxzIHlvdXIgQ2FsbSBFbmVyZ3kgbWV0ZXIuJyxcbiAgICBidWxsZXRzOiBbXG4gICAgICAnRmlsbCBDYWxtIEVuZXJneSB0byBzcGFyayBGb2N1cyBTcGFyayAoZmFzdGVyIHNvcnRpbmcgJiBkb3VibGUgdG9rZW5zKS4nLFxuICAgICAgJ0J1aWxkIGEgc3RyZWFrIHRvIHN1bW1vbiBhIENhbG0gQnJlZXplIHRoYXQgZ3JvdXBzIG1hdGNoaW5nIG5vdGVzIHRvZ2V0aGVyLicsXG4gICAgICAnRmluaXNoIGEgZnVsbCBzZXNzaW9uIHdpdGggemVybyBtaXN0YWtlcyB0byB1bmxvY2sgdGhlIEFkdmFuY2VkIFByYWN0aWNlIFRpZXIhJyxcbiAgICBdLFxuICAgIHByaW1hcnlMYWJlbDogJ1N0YXJ0IFNlc3Npb24nLFxuICB9LFxuICBmb2N1c19zcGFyazoge1xuICAgIGlkOiAnZm9jdXNfc3BhcmsnLFxuICAgIGV5ZWJyb3c6ICdOZXcgQWJpbGl0eSBcdTAwQjcgQ2FsbSBFbmVyZ3kgRnVsbCcsXG4gICAgdGl0bGU6ICdGb2N1cyBTcGFyayBBY3RpdmF0ZWQhJyxcbiAgICBib2R5OiAnWW91ciBDYWxtIEVuZXJneSBtZXRlciBpcyBjb21wbGV0ZWx5IGZ1bGwhIEluIHJlYWwgbGlmZSwgc3RheWluZyBjYWxtIGhlbHBzIHlvdXIgYnJhaW4gdGhpbmsgY2xlYXJseSBhbmQgYWN0IGZhc3RlciB3aXRob3V0IHBhbmljLicsXG4gICAgYnVsbGV0czogW1xuICAgICAgJ05vdGVzIGdsaWRlIHNtb290aGx5IGF0IGEgYnJpc2sgcGFjZSBmb3IgdGhlIG5leHQgZmV3IHNlY29uZHMuJyxcbiAgICAgICdFdmVyeSBjb3JyZWN0IHNvcnQgYXdhcmRzIDJ4IENhbG0gQWN0aW9uIFRva2VucyEnLFxuICAgIF0sXG4gICAgcHJpbWFyeUxhYmVsOiAnUmlkZSB0aGUgU3BhcmsnLFxuICB9LFxuICBjYWxtX2JyZWV6ZToge1xuICAgIGlkOiAnY2FsbV9icmVlemUnLFxuICAgIGV5ZWJyb3c6ICdOZXcgQWJpbGl0eSBcdTAwQjcgU29ydGluZyBTdHJlYWsnLFxuICAgIHRpdGxlOiAnQ2FsbSBCcmVlemUgU3dpcmxpbmchJyxcbiAgICBib2R5OiAnWW91ciBzdGVhZHkgc3RyZWFrIHN1bW1vbmVkIGEgZ2VudGxlIENhbG0gQnJlZXplISBXaGVuIHlvdSBwcmFjdGljZSBub3RpY2luZyBwYXR0ZXJucyBpbiB5b3VyIHdvcnJpZXMsIGl0IGJlY29tZXMgbXVjaCBlYXNpZXIgdG8gc29ydCB0aGVtIHF1aWNrbHkuJyxcbiAgICBidWxsZXRzOiBbXG4gICAgICAnTWF0Y2hpbmcgbm90ZXMgZ2VudGx5IGRyaWZ0IHRvd2FyZCB0aGVpciBtYXRjaGluZyBzaWRlIG9mIHRoZSBzdHJlYW0uJyxcbiAgICAgICdLZWVwIHlvdXIgc3RyZWFrIGFsaXZlIHRvIGtlZXAgdGhlIGNsYXJpdHkgZmxvd2luZyEnLFxuICAgIF0sXG4gICAgcHJpbWFyeUxhYmVsOiAnRmVlbCB0aGUgQnJlZXplJyxcbiAgfSxcbiAgYWR2YW5jZWRfdGllcjoge1xuICAgIGlkOiAnYWR2YW5jZWRfdGllcicsXG4gICAgZXllYnJvdzogJ01pbGVzdG9uZSBcdTAwQjcgUGVyZmVjdCBTZXNzaW9uJyxcbiAgICB0aXRsZTogJ0FkdmFuY2VkIFByYWN0aWNlIFRpZXIgVW5sb2NrZWQhJyxcbiAgICBib2R5OiAnWW91IGNvbXBsZXRlZCBhIGZ1bGwgc2Vzc2lvbiB3aXRob3V0IGEgc2luZ2xlIG1pc3Rha2UhIEEgc2VyZW5lIGVjaG8gY2hpbWUgbWFya3MgeW91ciBjYWxtIGZvY3VzLicsXG4gICAgYnVsbGV0czogW1xuICAgICAgJ0FkdmFuY2VkIFByYWN0aWNlIGludHJvZHVjZXMgdHJpY2tpZXIgcmVhbC13b3JsZCBzY2hvb2wsIGZyaWVuZCwgYW5kIG9ubGluZSBtb21lbnRzLicsXG4gICAgICAnRXZlcnkgc2Vzc2lvbiBidWlsZHMgYSBwZXJzb25hbGl6ZWQgUmVhbC1Xb3JsZCBBY3Rpb24gUGxhbiB5b3UgY2FuIHRyeSB0b2RheS4nLFxuICAgIF0sXG4gICAgcHJpbWFyeUxhYmVsOiAnV29uZGVyZnVsIScsXG4gIH0sXG59O1xuXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRTZXNzaW9uRGVjayh0aWVyOiAnZm91bmRhdGlvbnMnIHwgJ2FkdmFuY2VkJyk6IFN0cmVzc29ySXRlbVtdIHtcbiAgY29uc3QgcG9vbCA9IFNUUkVTU09SX0RFQ0suZmlsdGVyKChpdGVtKSA9PiBpdGVtLnRpZXIgPT09IHRpZXIpO1xuICBjb25zdCBpbnNpZGUgPSBzaHVmZmxlKHBvb2wuZmlsdGVyKChpKSA9PiBpLnNpZGUgPT09ICdpbnNpZGUnKSk7XG4gIGNvbnN0IG91dHNpZGUgPSBzaHVmZmxlKHBvb2wuZmlsdGVyKChpKSA9PiBpLnNpZGUgPT09ICdvdXRzaWRlJykpO1xuICBjb25zdCBoYWxmID0gdGllciA9PT0gJ2ZvdW5kYXRpb25zJyA/IDYgOiA3O1xuICBjb25zdCBjaG9zZW4gPSBbLi4uaW5zaWRlLnNsaWNlKDAsIGhhbGYpLCAuLi5vdXRzaWRlLnNsaWNlKDAsIGhhbGYpXTtcbiAgcmV0dXJuIHNodWZmbGUoY2hvc2VuKTtcbn1cblxuZnVuY3Rpb24gc2h1ZmZsZTxUPihhcnI6IFRbXSk6IFRbXSB7XG4gIGNvbnN0IGNvcHkgPSBbLi4uYXJyXTtcbiAgZm9yIChsZXQgaSA9IGNvcHkubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgIGNvbnN0IGogPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAoaSArIDEpKTtcbiAgICBbY29weVtpXSwgY29weVtqXV0gPSBbY29weVtqXSwgY29weVtpXV07XG4gIH1cbiAgcmV0dXJuIGNvcHk7XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdwaWNrdXAnXG4gIHwgJ2NsaWNrJ1xuICB8ICdjb3JyZWN0J1xuICB8ICdoaW50J1xuICB8ICdmb2N1c19zcGFyaydcbiAgfCAnY2FsbV9icmVlemUnXG4gIHwgJ3BlcmZlY3RfZWNobyc7XG5cbmNsYXNzIFNvdW5kQ29udHJvbGxlciB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3N0b2ljX2NvbXBhc3NfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fc2VyZW5lLm1wMycsXG4gICAgICAgIHBpY2t1cDogJ2Fzc2V0cy9hdWRpby9zZnhfcGlja3VwLndhdicsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgICBjb3JyZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9jb3JyZWN0LndhdicsXG4gICAgICAgIGhpbnQ6ICdhc3NldHMvYXVkaW8vc2Z4X2hpbnQud2F2JyxcbiAgICAgICAgZm9jdXNfc3Bhcms6ICdhc3NldHMvYXVkaW8vc2Z4X2ZvY3VzX3NwYXJrLndhdicsXG4gICAgICAgIGNhbG1fYnJlZXplOiAnYXNzZXRzL2F1ZGlvL3NmeF9jYWxtX2JyZWV6ZS53YXYnLFxuICAgICAgICBwZXJmZWN0X2VjaG86ICdhc3NldHMvYXVkaW8vc2Z4X3BlcmZlY3RfZWNoby53YXYnLFxuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBBdWRpbyBsb2FkaW5nIGZhaWx1cmVzIHNob3VsZCBuZXZlciBibG9jayBnYW1lcGxheVxuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVNmeChrZXk6IFNmeEtleSwgcmF0ZSA9IDEuMCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHtcbiAgICAgIHJhdGUsXG4gICAgICBqaXR0ZXI6IGtleSA9PT0gJ2NvcnJlY3QnID8gMC4wNCA6IDAsXG4gICAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IHNvdW5kID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IENvbmNlcHRJZCwgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnc3RvaWNfY29tcGFzc19wcm9maWxlX3YxJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYWR2YW5jZWRVbmxvY2tlZDogZmFsc2UsXG4gIHR1dG9yaWFsQ29tcGxldGVkOiBmYWxzZSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdG90YWxDYWxtVG9rZW5zOiAwLFxuICBiZXN0U3RyZWFrOiAwLFxuICBwZXJmZWN0U2Vzc2lvbnM6IDAsXG4gIHNlc3Npb25zQ29tcGxldGVkOiAwLFxufTtcblxuY29uc3QgVkFMSURfQ09OQ0VQVFMgPSBuZXcgU2V0PENvbmNlcHRJZD4oW1xuICAnZm9jdXNfc3BhcmsnLFxuICAnY2FsbV9icmVlemUnLFxuICAnYWR2YW5jZWRfdGllcicsXG4gICd0dXRvcmlhbF9pbnRybycsXG4gICd0dXRvcmlhbF9mbG93Jyxcbl0pO1xuXG5leHBvcnQgZnVuY3Rpb24gaHlkcmF0ZVNhdmUocmF3OiB1bmtub3duKTogU2F2ZURhdGEge1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiB7IC4uLkRFRkFVTFRfU0FWRSwgc2VlbkNvbmNlcHRzOiBbXSB9O1xuICB9XG4gIGNvbnN0IG9iaiA9IHJhdyBhcyBQYXJ0aWFsPFNhdmVEYXRhPjtcbiAgY29uc3Qgc2VlbiA9IEFycmF5LmlzQXJyYXkob2JqLnNlZW5Db25jZXB0cylcbiAgICA/IG9iai5zZWVuQ29uY2VwdHMuZmlsdGVyKChjKTogYyBpcyBDb25jZXB0SWQgPT4gdHlwZW9mIGMgPT09ICdzdHJpbmcnICYmIFZBTElEX0NPTkNFUFRTLmhhcyhjIGFzIENvbmNlcHRJZCkpXG4gICAgOiBbXTtcbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGFkdmFuY2VkVW5sb2NrZWQ6IEJvb2xlYW4ob2JqLmFkdmFuY2VkVW5sb2NrZWQpLFxuICAgIHR1dG9yaWFsQ29tcGxldGVkOiBCb29sZWFuKG9iai50dXRvcmlhbENvbXBsZXRlZCksXG4gICAgc2VlbkNvbmNlcHRzOiBBcnJheS5mcm9tKG5ldyBTZXQoc2VlbikpLFxuICAgIHRvdGFsQ2FsbVRva2VuczogTnVtYmVyLmlzRmluaXRlKG9iai50b3RhbENhbG1Ub2tlbnMpID8gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihvYmoudG90YWxDYWxtVG9rZW5zISkpIDogMCxcbiAgICBiZXN0U3RyZWFrOiBOdW1iZXIuaXNGaW5pdGUob2JqLmJlc3RTdHJlYWspID8gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihvYmouYmVzdFN0cmVhayEpKSA6IDAsXG4gICAgcGVyZmVjdFNlc3Npb25zOiBOdW1iZXIuaXNGaW5pdGUob2JqLnBlcmZlY3RTZXNzaW9ucykgPyBNYXRoLm1heCgwLCBNYXRoLmZsb29yKG9iai5wZXJmZWN0U2Vzc2lvbnMhKSkgOiAwLFxuICAgIHNlc3Npb25zQ29tcGxldGVkOiBOdW1iZXIuaXNGaW5pdGUob2JqLnNlc3Npb25zQ29tcGxldGVkKSA/IE1hdGgubWF4KDAsIE1hdGguZmxvb3Iob2JqLnNlc3Npb25zQ29tcGxldGVkISkpIDogMCxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRQcm9maWxlKCk6IFByb21pc2U8U2F2ZURhdGE+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhIHwgbnVsbD4oU0FWRV9LRVksIG51bGwpO1xuICByZXR1cm4gaHlkcmF0ZVNhdmUocmF3KTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVQcm9maWxlKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgZGF0YSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhdHRhY2hBdXRvU2F2ZShnZXRTbmFwc2hvdDogKCkgPT4gU2F2ZURhdGEpOiAoKSA9PiB2b2lkIHtcbiAgcmV0dXJuIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogZ2V0U25hcHNob3QoKSB9KSwgeyBpbnRlcnZhbE1zOiAxMjAwMCB9KTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IENvbmNlcHRHdWlkZSwgSHVkU25hcHNob3QsIFByYWN0aWNlVGllciwgU2Vzc2lvblN1bW1hcnlEYXRhIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIE92ZXJsYXlDYWxsYmFja3Mge1xuICBvblN0YXJ0R2FtZTogKHRpZXI6IFByYWN0aWNlVGllcikgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xuICBvbk9wZW5IZWxwOiAoKSA9PiB2b2lkO1xuICBvbkNvbmNlcHRQcmltYXJ5OiAoKSA9PiB2b2lkO1xuICBvbkNvbmNlcHRTZWNvbmRhcnk6ICgpID0+IHZvaWQ7XG4gIG9uU2tpcExpdmVUdXRvcmlhbDogKCkgPT4gdm9pZDtcbiAgb25TdW1tYXJ5TmV4dDogKCkgPT4gdm9pZDtcbiAgb25TdW1tYXJ5SG9tZTogKCkgPT4gdm9pZDtcbiAgb25DbGlja1NmeDogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIE92ZXJsYXlNYW5hZ2VyIHtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IE92ZXJsYXlDYWxsYmFja3M7XG4gIHByaXZhdGUgc2VsZWN0ZWRUaWVyOiBQcmFjdGljZVRpZXIgPSAnZm91bmRhdGlvbnMnO1xuICBwcml2YXRlIGhpbnRUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBodWRUb3BXcmFwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3Atd3JhcCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGh1ZFRpZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpZXInKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxQcm9ncmVzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtcHJvZ3Jlc3MnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXN0cmVhaycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEVuZXJneSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZW5lcmd5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsRW5lcmd5RmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZW5lcmd5LWZpbGwnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxUb2tlbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXRva2VucycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXR1c0Jhbm5lclNsb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLWJhbm5lci1zbG90JykgYXMgSFRNTERpdkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBidG5IZWxwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oZWxwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdGl0bGVNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1tb2RhbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHRpZXJGb3VuZGF0aW9uc0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aWVyLWZvdW5kYXRpb25zJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGllckFkdmFuY2VkQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpZXItYWR2YW5jZWQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aWVyQWR2U3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpZXItYWR2LXN1YicpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydEdhbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWdhbWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUNvbnRyb2xIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2wtaGludCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4gIHByaXZhdGUgY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0RXllYnJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWV5ZWJyb3cnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpIGFzIEhUTUxIZWFkaW5nRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSBhcyBIVE1MUGFyYWdyYXBoRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0RXh0cmEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1leHRyYScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGJ0bkNvbmNlcHRQcmltYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LXByaW1hcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db25jZXB0U2Vjb25kYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LXNlY29uZGFyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdHV0b3JpYWxMaXZlQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWxpdmUtYmFyJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0TGl2ZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0LWxpdmUtdGV4dCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGJ0blNraXBUdXRMaXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1za2lwLXR1dC1saXZlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBoaW50VG9hc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGludC10b2FzdCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGhpbnRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoaW50LXRpdGxlJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgaGludEJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGludC1ib2R5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1tb2RhbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlQZXJmZWN0QmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1wZXJmZWN0LWJhZGdlJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktdGl0bGUnKSBhcyBIVE1MSGVhZGluZ0VsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVN1YnRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc3VidGl0bGUnKSBhcyBIVE1MUGFyYWdyYXBoRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1Ub2tlbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXRva2VucycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHN1bUFjY3VyYWN5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1hY2N1cmFjeScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHN1bVN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc3RyZWFrJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeUFjdGlvbkxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1hY3Rpb24tbGlzdCcpIGFzIEhUTUxVTGlzdEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3VtbWFyeUhvbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN1bW1hcnktaG9tZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blN1bW1hcnlOZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdW1tYXJ5LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGxhc3RCYW5uZXJLZXkgPSAnJztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IE92ZXJsYXlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZVBvaW50ZXJDb3B5KCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBvaW50ZXJDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGlmIChpc0NvYXJzZSkge1xuICAgICAgdGhpcy50aXRsZUNvbnRyb2xIaW50LnRleHRDb250ZW50ID0gJ0RyYWcgZWFjaCBub3RlIHdpdGggeW91ciBmaW5nZXIgaW50byB0aGUgbWF0Y2hpbmcgcmluZyc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVDb250cm9sSGludC50ZXh0Q29udGVudCA9ICdEcmFnIG5vdGVzIGludG8gdGhlIG1hdGNoaW5nIHJpbmcgKG9yIHByZXNzIFx1MjE5MCAvIFx1MjE5MiBrZXlzKSc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMudGllckZvdW5kYXRpb25zQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5zZWxlY3RUaWVyKCdmb3VuZGF0aW9ucycpO1xuICAgIH0pO1xuXG4gICAgdGhpcy50aWVyQWR2YW5jZWRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy50aWVyQWR2YW5jZWRCdG4uZGlzYWJsZWQpIHJldHVybjtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuc2VsZWN0VGllcignYWR2YW5jZWQnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3RhcnRHYW1lLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGFydEdhbWUodGhpcy5zZWxlY3RlZFRpZXIpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5IZWxwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbGlja1NmeCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25PcGVuSGVscCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2V0TXV0ZWRWaXN1YWwobXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Db25jZXB0UHJpbWFyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY2VwdFByaW1hcnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29uY2VwdFNlY29uZGFyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29uY2VwdFNlY29uZGFyeSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Ta2lwVHV0TGl2ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2tpcExpdmVUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdW1tYXJ5TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2xpY2tTZngoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3VtbWFyeU5leHQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3VtbWFyeUhvbWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNsaWNrU2Z4KCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN1bW1hcnlIb21lKCk7XG4gICAgfSk7XG4gIH1cblxuICBzZWxlY3RUaWVyKHRpZXI6IFByYWN0aWNlVGllcik6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRUaWVyID0gdGllcjtcbiAgICB0aGlzLnRpZXJGb3VuZGF0aW9uc0J0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aWVyID09PSAnZm91bmRhdGlvbnMnKTtcbiAgICB0aGlzLnRpZXJBZHZhbmNlZEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aWVyID09PSAnYWR2YW5jZWQnKTtcbiAgfVxuXG4gIHNldEFkdmFuY2VkVW5sb2NrZWQodW5sb2NrZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRpZXJBZHZhbmNlZEJ0bi5kaXNhYmxlZCA9ICF1bmxvY2tlZDtcbiAgICB0aGlzLnRpZXJBZHZTdWIudGV4dENvbnRlbnQgPSB1bmxvY2tlZFxuICAgICAgPyAnTnVhbmNlZCBMaWZlICYgQWN0aW9uIFBsYW4nXG4gICAgICA6ICdQZXJmZWN0IFNlc3Npb24gdG8gVW5sb2NrJztcbiAgfVxuXG4gIHNldE11dGVkVmlzdWFsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHUyNzE1JyA6ICdcdTI2NkEnO1xuICAgIHRoaXMuYnRuTXV0ZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBtdXRlZCA/ICdVbm11dGUgU291bmQnIDogJ011dGUgU291bmQnKTtcbiAgfVxuXG4gIHNob3dUaXRsZShhZHZhbmNlZFVubG9ja2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zZXRBZHZhbmNlZFVubG9ja2VkKGFkdmFuY2VkVW5sb2NrZWQpO1xuICAgIHRoaXMudGl0bGVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcFdyYXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5oaWRlVHV0b3JpYWxMaXZlQmFyKCk7XG4gICAgdGhpcy5oaWRlSGludCgpO1xuICB9XG5cbiAgc2hvd0dhbWVwbGF5SHVkKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcFdyYXAuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICB1cGRhdGVIdWQoc25hcDogSHVkU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFRpZXIudGV4dENvbnRlbnQgPSBzbmFwLnRpZXIgPT09ICdhZHZhbmNlZCcgPyAnQWR2YW5jZWQgUHJhY3RpY2UnIDogJ0ZvdW5kYXRpb25zJztcbiAgICB0aGlzLnZhbFByb2dyZXNzLnRleHRDb250ZW50ID0gYCR7c25hcC5zb3J0ZWRDb3VudH0gLyAke3NuYXAuc2Vzc2lvblRvdGFsfWA7XG4gICAgdGhpcy52YWxTdHJlYWsudGV4dENvbnRlbnQgPSBgJHtzbmFwLnN0cmVha31gO1xuICAgIHRoaXMudmFsVG9rZW5zLnRleHRDb250ZW50ID0gYCR7c25hcC5jYWxtVG9rZW5zfWA7XG4gICAgdGhpcy52YWxFbmVyZ3lGaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHNuYXAuY2FsbUVuZXJneSkpKX0lYDtcbiAgICB0aGlzLmh1ZEVuZXJneS5jbGFzc0xpc3QudG9nZ2xlKCdzcGFyay1hY3RpdmUnLCBzbmFwLmZvY3VzU3BhcmtBY3RpdmUpO1xuXG4gICAgbGV0IGJhbm5lcktleSA9ICcnO1xuICAgIGxldCBiYW5uZXJIdG1sID0gJyc7XG4gICAgaWYgKHNuYXAuZm9jdXNTcGFya0FjdGl2ZSkge1xuICAgICAgYmFubmVyS2V5ID0gJ3NwYXJrJztcbiAgICAgIGJhbm5lckh0bWwgPSBgPGRpdiBjbGFzcz1cInN0YXR1cy1iYW5uZXJcIj5cdTI3MjYgRm9jdXMgU3BhcmsgQWN0aXZlIFx1MjAxNCBSYXBpZCBTb3J0aW5nICZhbXA7IDJcdTAwRDcgQ2FsbSBUb2tlbnMhPC9kaXY+YDtcbiAgICB9IGVsc2UgaWYgKHNuYXAuY2FsbUJyZWV6ZUFjdGl2ZSkge1xuICAgICAgYmFubmVyS2V5ID0gJ2JyZWV6ZSc7XG4gICAgICBiYW5uZXJIdG1sID0gYDxkaXYgY2xhc3M9XCJzdGF0dXMtYmFubmVyIGJyZWV6ZVwiPlx1MjI0OCBDYWxtIEJyZWV6ZSBcdTIwMTQgTWF0Y2hpbmcgTm90ZXMgR3JvdXBpbmcgVG9nZXRoZXI8L2Rpdj5gO1xuICAgIH1cblxuICAgIGlmIChiYW5uZXJLZXkgIT09IHRoaXMubGFzdEJhbm5lcktleSkge1xuICAgICAgdGhpcy5sYXN0QmFubmVyS2V5ID0gYmFubmVyS2V5O1xuICAgICAgdGhpcy5zdGF0dXNCYW5uZXJTbG90LmlubmVySFRNTCA9IGJhbm5lckh0bWw7XG4gICAgfVxuICB9XG5cbiAgc2hvd0NvbmNlcHRNb2RhbChndWlkZTogQ29uY2VwdEd1aWRlKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0RXllYnJvdy50ZXh0Q29udGVudCA9IGd1aWRlLmV5ZWJyb3c7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUudGV4dENvbnRlbnQgPSBndWlkZS50aXRsZTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gZ3VpZGUuYm9keTtcblxuICAgIGlmIChndWlkZS5idWxsZXRzICYmIGd1aWRlLmJ1bGxldHMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgaXRlbXMgPSBndWlkZS5idWxsZXRzLm1hcCgoYikgPT4gYDxsaT4ke2VzY2FwZUh0bWwoYil9PC9saT5gKS5qb2luKCcnKTtcbiAgICAgIHRoaXMuY29uY2VwdEV4dHJhLmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPVwiYWN0aW9uLXBsYW4tYm94XCI+PHVsPiR7aXRlbXN9PC91bD48L2Rpdj5gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNvbmNlcHRFeHRyYS5pbm5lckhUTUwgPSAnJztcbiAgICB9XG5cbiAgICB0aGlzLmJ0bkNvbmNlcHRQcmltYXJ5LnRleHRDb250ZW50ID0gZ3VpZGUucHJpbWFyeUxhYmVsO1xuICAgIGlmIChndWlkZS5zZWNvbmRhcnlMYWJlbCkge1xuICAgICAgdGhpcy5idG5Db25jZXB0U2Vjb25kYXJ5LnRleHRDb250ZW50ID0gZ3VpZGUuc2Vjb25kYXJ5TGFiZWw7XG4gICAgICB0aGlzLmJ0bkNvbmNlcHRTZWNvbmRhcnkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuQ29uY2VwdFNlY29uZGFyeS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGhpZGVDb25jZXB0TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93VHV0b3JpYWxMaXZlQmFyKGh0bWxNZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnR1dExpdmVUZXh0LmlubmVySFRNTCA9IGh0bWxNZXNzYWdlO1xuICAgIHRoaXMudHV0b3JpYWxMaXZlQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgaGlkZVR1dG9yaWFsTGl2ZUJhcigpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsTGl2ZUJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dIaW50KHRpdGxlOiBzdHJpbmcsIG1lc3NhZ2U6IHN0cmluZywgZHVyYXRpb25NcyA9IDUyMDApOiB2b2lkIHtcbiAgICB0aGlzLmhpbnRUaXRsZS50ZXh0Q29udGVudCA9IHRpdGxlO1xuICAgIHRoaXMuaGludEJvZHkudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMuaGludFRvYXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgaWYgKHRoaXMuaGludFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuaGludFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy5oaW50VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmhpZGVIaW50KCk7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBoaWRlSGludCgpOiB2b2lkIHtcbiAgICB0aGlzLmhpbnRUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBpZiAodGhpcy5oaW50VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5oaW50VGltZXIpO1xuICAgICAgdGhpcy5oaW50VGltZXIgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIHNob3dTdW1tYXJ5KGRhdGE6IFNlc3Npb25TdW1tYXJ5RGF0YSk6IHZvaWQge1xuICAgIHRoaXMuaGlkZUhpbnQoKTtcbiAgICB0aGlzLmhpZGVUdXRvcmlhbExpdmVCYXIoKTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIHRoaXMuc3VtbWFyeVBlcmZlY3RCYWRnZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhZGF0YS5pc1BlcmZlY3QpO1xuICAgIGlmIChkYXRhLmlzUGVyZmVjdCkge1xuICAgICAgdGhpcy5zdW1tYXJ5VGl0bGUudGV4dENvbnRlbnQgPSAnU2VyZW5lIE1hc3RlcnkhJztcbiAgICAgIHRoaXMuc3VtbWFyeVN1YnRpdGxlLnRleHRDb250ZW50ID0gZGF0YS5uZXdseVVubG9ja2VkQWR2YW5jZWRcbiAgICAgICAgPyAnTm90IGEgc2luZ2xlIG1pc3Rha2UhIEEgc2VyZW5lIGVjaG8gY2hpbWUgdW5sb2NrZWQgdGhlIEFkdmFuY2VkIFByYWN0aWNlIFRpZXIuJ1xuICAgICAgICA6ICdaZXJvIG1pc3Rha2VzISBZb3VyIENpcmNsZSBvZiBDb250cm9sIGZvY3VzIHdhcyBjcnlzdGFsIGNsZWFyLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3VtbWFyeVRpdGxlLnRleHRDb250ZW50ID0gJ1Nlc3Npb24gQ29tcGxldGUnO1xuICAgICAgdGhpcy5zdW1tYXJ5U3VidGl0bGUudGV4dENvbnRlbnQgPVxuICAgICAgICAnR3JlYXQgbWluZGZ1bG5lc3MgcHJhY3RpY2UuIEV2ZXJ5IGhpbnQgc3RyZW5ndGhlbnMgaG93IHF1aWNrbHkgeW91IHNwb3Qgd2hhdCBpcyB1cCB0byB5b3UuJztcbiAgICB9XG5cbiAgICB0aGlzLnN1bVRva2Vucy50ZXh0Q29udGVudCA9IGAke2RhdGEudG9rZW5zRWFybmVkfWA7XG4gICAgdGhpcy5zdW1BY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke2RhdGEuYWNjdXJhY3l9JWA7XG4gICAgdGhpcy5zdW1TdHJlYWsudGV4dENvbnRlbnQgPSBgJHtkYXRhLmJlc3RTdHJlYWt9YDtcblxuICAgIHRoaXMuc3VtbWFyeUFjdGlvbkxpc3QuaW5uZXJIVE1MID0gZGF0YS5hY3Rpb25UaXBzXG4gICAgICAubWFwKCh0aXApID0+IGA8bGk+JHtlc2NhcGVIdG1sKHRpcCl9PC9saT5gKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgaWYgKGRhdGEubmV3bHlVbmxvY2tlZEFkdmFuY2VkICYmIGRhdGEudGllciA9PT0gJ2ZvdW5kYXRpb25zJykge1xuICAgICAgdGhpcy5idG5TdW1tYXJ5TmV4dC50ZXh0Q29udGVudCA9ICdUcnkgQWR2YW5jZWQgVGllcic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuU3VtbWFyeU5leHQudGV4dENvbnRlbnQgPSAnUHJhY3RpY2UgQWdhaW4nO1xuICAgIH1cblxuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgaGlkZVN1bW1hcnkoKTogdm9pZCB7XG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cbn1cblxuZnVuY3Rpb24gZXNjYXBlSHRtbCh0ZXh0OiBzdHJpbmcpOiBzdHJpbmcge1xuICByZXR1cm4gdGV4dFxuICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFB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QUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxJQUNSO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLElBQ1I7QUFBQTtBQUFBLElBR0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLElBQ1I7QUFBQTtBQUFBLElBR0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsTUFBTTtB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QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsdUJBQWEsZUFBZSxFQUFFO0FBQUEsUUFDaEM7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxNQUFNLE1BQU0sY0FBYztBQUFBLE1BQ2pDO0FBQUEsTUFDQSxTQUFTO0FBQ1AsYUFBSyxNQUFNLE9BQU8sY0FBYztBQUFBLE1BQ2xDO0FBQUEsTUFDQSxhQUFhLE1BQXFCO0FBQ2hDLGdCQUFRLGdCQUFnQjtBQUN4QixxQkFBYSxhQUFhLFFBQVEsZUFBZSxJQUFJO0FBQUEsTUFDdkQ7QUFBQSxNQUNBLGVBQWU7QUFDYixxQkFBYSxhQUFhO0FBQUEsTUFDNUI7QUFBQSxNQUNBLGNBQWMsTUFBTTtBQUNsQixlQUFPLGFBQWEsY0FBYyxJQUFJO0FBQUEsTUFDeEM7QUFBQSxNQUNBLGVBQWUsSUFBSTtBQUNqQixxQkFBYSxpQkFBaUIsRUFBRTtBQUFBLE1BQ2xDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAicmluZ1JhZGl1cyIsICJjZW50ZXJZIiwgImNvbXBhc3NTY2FsZSIsICJjYXJkU2NhbGUiLCAiUGhhc2VyIl0KfQo=
