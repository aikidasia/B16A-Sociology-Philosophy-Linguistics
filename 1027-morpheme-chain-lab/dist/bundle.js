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

  // ../tmp/pf-build-phaser-shim-jvPRE7/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-jvPRE7/phaser-global-shim.cjs"(exports, module) {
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

  // src/data/curriculum.ts
  var ROLE_VISUALS = {
    root: {
      label: "Root",
      shortLabel: "ROOT",
      fillHex: 16096779,
      darkHex: 11817737,
      cssFill: "#f59e0b",
      cssDark: "#b45309",
      description: "Core meaning block (often a free morpheme that can stand alone)."
    },
    tense: {
      label: "Tense / Prefix",
      shortLabel: "TENSE",
      fillHex: 959977,
      darkHex: 223649,
      cssFill: "#0ea5e9",
      cssDark: "#0369a1",
      description: "Shows when an action happens (past/future) or changes meaning via prefix."
    },
    plural: {
      label: "Plural / Number",
      shortLabel: "PLURAL",
      fillHex: 1096065,
      darkHex: 292951,
      cssFill: "#10b981",
      cssDark: "#047857",
      description: "Marks quantity (more than one) or who is doing the action (we / they)."
    },
    polite: {
      label: "Polite / Case",
      shortLabel: "POLITE",
      fillHex: 9133302,
      darkHex: 7153881,
      cssFill: "#8b5cf6",
      cssDark: "#6d28d9",
      description: "Adds respect, social politeness, possession, or location nuance."
    },
    helper: {
      label: "Helper Word",
      shortLabel: "HELPER",
      fillHex: 16007006,
      darkHex: 12456508,
      cssFill: "#f43f5e",
      cssDark: "#be123c",
      description: "Standalone free word used by Isolating languages instead of glued endings."
    }
  };
  var REGIONS = [
    {
      id: "studio",
      name: "Starter Workbench",
      subtitle: "Free vs. Bound Morphemes & Affixes",
      typology: "intro",
      bgKey: "studio_bg",
      unlockRequirementCount: 0
    },
    {
      id: "valley",
      name: "Isolating Valley",
      subtitle: "Separate Helper Words (Mandarin & Vietnamese-style)",
      typology: "isolating",
      bgKey: "valley_bg",
      unlockRequirementCount: 3
    },
    {
      id: "archipelago",
      name: "Agglutinative Archipelago",
      subtitle: "Word-Lego Bead Chains (Turkish, Swahili & Japanese-style)",
      typology: "agglutinative",
      bgKey: "archipelago_bg",
      unlockRequirementCount: 6
    }
  ];
  var WIZARDS = {
    free_vs_bound: {
      id: "free_vs_bound",
      badge: "TUTORIAL \u2022 BASICS",
      typology: "intro",
      title: "Free vs. Bound Morphemes",
      body: 'A morpheme is the smallest puzzle piece of meaning in a language! A FREE morpheme (like "cat") can stand alone as a whole word. A BOUND morpheme (like "-s" for plural) must snap onto a root like a Lego brick.',
      exampleLine: "cat  +  -s  \u2192  cats    [CAT-PL]",
      exampleNote: "Tip: Drag a tile onto a glowing slot\u2014or simply tap a tile to snap it into place!"
    },
    prefix_vs_suffix: {
      id: "prefix_vs_suffix",
      badge: "NEW RULE \u2022 AFFIXES",
      typology: "intro",
      title: "Prefixes vs. Suffixes",
      body: 'Bound morphemes have a favorite side! A PREFIX (with a hyphen after it, like "un-") snaps to the LEFT of a root. A SUFFIX (hyphen before it, like "-ed") snaps to the RIGHT of a root.',
      exampleLine: "un-  +  happy  \u2192  unhappy    [NEG-HAPPY]",
      exampleNote: "Watch the little hyphen on each tile\u2014it shows which side connects!"
    },
    isolating_intro: {
      id: "isolating_intro",
      badge: "NEW TYPOLOGY \u2022 ISOLATING",
      typology: "isolating",
      title: "Welcome to Isolating Valley!",
      body: "Not all languages glue grammar onto roots! ISOLATING languages (like Mandarin Chinese and Vietnamese) keep roots unchanged and place separate FREE helper words beside them. Notice the spaces between brackets!",
      exampleLine: "ch\u012B (eat)  +  le (done)  \u2192  ch\u012B le    [EAT] [PFV]",
      exampleNote: "No hyphens needed here\u2014each tile sits on its own stepping stone!"
    },
    agglutinative_intro: {
      id: "agglutinative_intro",
      badge: "NEW TYPOLOGY \u2022 AGGLUTINATIVE",
      typology: "agglutinative",
      title: "Welcome to Agglutinative Archipelago!",
      body: "AGGLUTINATIVE languages (like Turkish, Swahili, and Japanese) are master Word-Lego builders! They snap clean, one-meaning-per-bead affixes in a neat chain onto a single root\u2014packing a whole English phrase into ONE word!",
      exampleLine: "ev + -ler + -de  \u2192  evlerde    [HOUSE-PL-LOC]",
      exampleNote: "Each bead has exactly one clear job: plural, location, tense, or politeness."
    },
    politeness_intro: {
      id: "politeness_intro",
      badge: "NEW SYSTEM \u2022 HONORIFICS",
      typology: "agglutinative",
      title: "Politeness & Honorific Beads",
      body: "Many world languages build respect right into the verb! In Japanese-style chains, a violet POLITENESS bead snaps cleanly between the verb root and the past tense bead.",
      exampleLine: "tabe + -mashi + -ta  \u2192  tabemashita    [EAT-POL-PAST]",
      exampleNote: "Order matters: Root \u2192 Politeness \u2192 Past Tense!"
    }
  };
  var FIELD_NOTES = [
    {
      id: "note_free_bound",
      title: "Free vs. Bound Morphemes",
      roleOrTag: "STARTER GUIDE (FREE)",
      costLP: 0,
      summary: 'Free morphemes (like "cat", "walk", "ev") work as complete words by themselves. Bound morphemes (like "-s", "-ed", "un-", "-ler") always need a root to attach to.',
      glossExample: "[CAT-PL] = cat + -s (bound suffix)"
    },
    {
      id: "note_leipzig",
      title: "Reading Leipzig Gloss Brackets",
      roleOrTag: "FIELDWORK TOOL",
      costLP: 15,
      summary: "Linguists use CAPITAL tags in brackets to compare languages fairly. A hyphen (-) means pieces are glued into ONE word; a space means separate words!",
      glossExample: "[HOUSE-PL-LOC] = 1 glued word  |  [EAT] [PFV] = 2 separate words"
    },
    {
      id: "note_isolating",
      title: "Isolating Language Rules",
      roleOrTag: "ISOLATING VALLEY",
      costLP: 15,
      summary: "Languages like Mandarin and Vietnamese rarely change word endings. Instead, coral Helper Words express completed action (PFV), plural (PL), future (FUT), or politeness (POL).",
      glossExample: "s\u1EBD (FUT) + \u0111i (TRAVEL) + \u1EA1 (POL) \u2192 [FUT] [TRAVEL] [POL]"
    },
    {
      id: "note_agglutinative",
      title: "Agglutinative Bead Chains",
      roleOrTag: "ARCHIPELAGO",
      costLP: 15,
      summary: "Turkish and Japanese mostly chain SUFFIXES to the right of a root, while Swahili chains PREFIXES to the left of a verb root (Subject \u2192 Tense \u2192 Verb).",
      glossExample: "Swahili: tu- (1PL) + -li- (PAST) + soma (READ) \u2192 tulisoma"
    },
    {
      id: "note_politeness",
      title: "Politeness & Possession Order",
      roleOrTag: "SUMMIT SECRET",
      costLP: 20,
      summary: "In multi-bead chains, inner meanings sit closer to the root: in Turkish, Plural comes before Possession, and Location comes last ([ROOT-PL-POSS-LOC]). In Japanese, Politeness sits before Past ([ROOT-POL-PAST]).",
      glossExample: 'ev-ler-imiz-de = house + s + our + in ("in our houses")'
    }
  ];
  var MISSIONS = [
    // REGION 1: STARTER WORKBENCH
    {
      id: "m1_cats",
      index: 0,
      regionId: "studio",
      title: "First Snap: Plurals",
      languageTag: "English Workbench",
      typology: "intro",
      targetEnglish: '"the cats" (more than one cat)',
      joiner: "-",
      slots: [
        { gloss: "CAT", role: "root", acceptedTileId: "t_cat", slotHint: "Place the amber Root (cat) first!" },
        { gloss: "PL", role: "plural", acceptedTileId: "t_s", slotHint: "Snap the green Plural suffix (-s) to the right!" }
      ],
      trayTiles: [
        { id: "t_cat", surface: "cat", gloss: "CAT", role: "root", meaning: "feline animal", bound: false },
        { id: "t_s", surface: "-s", gloss: "PL", role: "plural", meaning: "plural (more than 1)", bound: true },
        { id: "t_ed", surface: "-ed", gloss: "PAST", role: "tense", meaning: "past tense", bound: true }
      ],
      budget: 6,
      rewardLP: 25,
      realWorldNote: `Nice work! "cat" is a free morpheme and "-s" is a bound inflectional suffix that adds plural meaning without changing the word's part of speech.`,
      tutorialSteps: [
        { tileId: "t_cat", slotIndex: 0, prompt: 'Tutorial Step 1: Drag or tap the FREE root "cat" (amber) into Slot 1!' },
        { tileId: "t_s", slotIndex: 1, prompt: 'Tutorial Step 2: Now snap the BOUND plural suffix "-s" (green) onto Slot 2!' }
      ]
    },
    {
      id: "m2_walked",
      index: 1,
      regionId: "studio",
      title: "Past Tense Suffix",
      languageTag: "English Workbench",
      typology: "intro",
      targetEnglish: '"walked" (action in the past)',
      joiner: "-",
      slots: [
        { gloss: "WALK", role: "root", acceptedTileId: "t_walk", slotHint: 'Start with the amber Root "walk".' },
        { gloss: "PAST", role: "tense", acceptedTileId: "t_ed", slotHint: 'Add the sky-blue Past Tense suffix "-ed".' }
      ],
      trayTiles: [
        { id: "t_walk", surface: "walk", gloss: "WALK", role: "root", meaning: "move on foot", bound: false },
        { id: "t_ed", surface: "-ed", gloss: "PAST", role: "tense", meaning: "happened earlier", bound: true },
        { id: "t_s", surface: "-s", gloss: "PL", role: "plural", meaning: "plural", bound: true },
        { id: "t_un", surface: "un-", gloss: "NEG", role: "tense", meaning: "not / opposite", bound: true }
      ],
      budget: 5,
      rewardLP: 25,
      wizardId: "free_vs_bound",
      realWorldNote: 'Inflectional suffixes like "-ed" adjust grammar (tense) while keeping the core action meaning of "walk" intact!'
    },
    {
      id: "m3_unhappy",
      index: 2,
      regionId: "studio",
      title: "Prefix Power",
      languageTag: "English Workbench",
      typology: "intro",
      targetEnglish: '"unhappy" (not happy)',
      joiner: "-",
      slots: [
        { gloss: "NEG", role: "tense", acceptedTileId: "t_un", slotHint: 'Prefixes snap on the LEFT! Pick "un-".' },
        { gloss: "HAPPY", role: "root", acceptedTileId: "t_happy", slotHint: 'Now place the amber Root "happy" on the right.' }
      ],
      trayTiles: [
        { id: "t_happy", surface: "happy", gloss: "HAPPY", role: "root", meaning: "joyful", bound: false },
        { id: "t_un", surface: "un-", gloss: "NEG", role: "tense", meaning: "not / opposite", bound: true },
        { id: "t_ed", surface: "-ed", gloss: "PAST", role: "tense", meaning: "past tense", bound: true },
        { id: "t_s", surface: "-s", gloss: "PL", role: "plural", meaning: "plural", bound: true }
      ],
      budget: 5,
      rewardLP: 30,
      wizardId: "prefix_vs_suffix",
      realWorldNote: `Derivational prefixes like "un-" flip a root's meaning! You have now unlocked Isolating Valley!`
    },
    // REGION 2: ISOLATING VALLEY
    {
      id: "m4_mandarin_ate",
      index: 3,
      regionId: "valley",
      title: "Completed Action Helper",
      languageTag: "Mandarin-Style Isolating",
      typology: "isolating",
      targetEnglish: '"ate" (eat + completed action)',
      joiner: " ",
      slots: [
        { gloss: "EAT", role: "root", acceptedTileId: "t_chi", slotHint: 'Place the free verb root "ch\u012B" (eat) first.' },
        { gloss: "PFV", role: "helper", acceptedTileId: "t_le", slotHint: 'Place the coral Helper Word "le" (completed) beside it.' }
      ],
      trayTiles: [
        { id: "t_chi", surface: "ch\u012B", gloss: "EAT", role: "root", meaning: "eat", bound: false },
        { id: "t_le", surface: "le", gloss: "PFV", role: "helper", meaning: "action completed", bound: false },
        { id: "t_ed", surface: "-ed", gloss: "PAST", role: "tense", meaning: "glued suffix (not isolating!)", bound: true },
        { id: "t_men", surface: "men", gloss: "PL", role: "plural", meaning: "plural helper", bound: false }
      ],
      budget: 5,
      rewardLP: 30,
      wizardId: "isolating_intro",
      realWorldNote: 'In Mandarin Chinese, "ch\u012B" never changes spelling! Instead, the separate aspect helper "le" shows the action is completed.'
    },
    {
      id: "m5_viet_plural",
      index: 4,
      regionId: "valley",
      title: "Standalone Plural Word",
      languageTag: "Vietnamese-Style Isolating",
      typology: "isolating",
      targetEnglish: '"the friends" (plural + friend)',
      joiner: " ",
      slots: [
        { gloss: "PL", role: "plural", acceptedTileId: "t_cac", slotHint: 'In Vietnamese, plural helper "c\xE1c" stands BEFORE the noun!' },
        { gloss: "FRIEND", role: "root", acceptedTileId: "t_ban", slotHint: 'Place the unchanged root "b\u1EA1n" (friend) second.' }
      ],
      trayTiles: [
        { id: "t_cac", surface: "c\xE1c", gloss: "PL", role: "plural", meaning: "plural marker word", bound: false },
        { id: "t_ban", surface: "b\u1EA1n", gloss: "FRIEND", role: "root", meaning: "friend", bound: false },
        { id: "t_s", surface: "-s", gloss: "PL", role: "plural", meaning: "glued suffix", bound: true },
        { id: "t_se", surface: "s\u1EBD", gloss: "FUT", role: "helper", meaning: "future helper", bound: false }
      ],
      budget: 5,
      rewardLP: 30,
      realWorldNote: 'Vietnamese is a classic isolating language: "c\xE1c b\u1EA1n" uses a standalone plural word before the noun, leaving "b\u1EA1n" completely unchanged!'
    },
    {
      id: "m6_viet_future_polite",
      index: 5,
      regionId: "valley",
      title: "Three-Word Isolating Chain",
      languageTag: "Vietnamese-Style Isolating",
      typology: "isolating",
      targetEnglish: '"will go, politely" (future + go + polite)',
      joiner: " ",
      slots: [
        { gloss: "FUT", role: "helper", acceptedTileId: "t_se", slotHint: 'Start with the coral Future helper "s\u1EBD".' },
        { gloss: "GO", role: "root", acceptedTileId: "t_di", slotHint: 'Place the amber action root "\u0111i" (go) in the middle.' },
        { gloss: "POL", role: "polite", acceptedTileId: "t_a", slotHint: 'Finish with the violet polite particle "\u1EA1"!' }
      ],
      trayTiles: [
        { id: "t_se", surface: "s\u1EBD", gloss: "FUT", role: "helper", meaning: "will (future)", bound: false },
        { id: "t_di", surface: "\u0111i", gloss: "GO", role: "root", meaning: "go / travel", bound: false },
        { id: "t_a", surface: "\u1EA1", gloss: "POL", role: "polite", meaning: "polite particle", bound: false },
        { id: "t_le", surface: "le", gloss: "PFV", role: "helper", meaning: "completed", bound: false },
        { id: "t_cac", surface: "c\xE1c", gloss: "PL", role: "plural", meaning: "plural", bound: false }
      ],
      budget: 6,
      rewardLP: 35,
      realWorldNote: "Three neat free words\u2014s\u1EBD \u0111i \u1EA1\u2014carry future tense, the action, and respect without gluing a single affix! Agglutinative Archipelago is now unlocked!"
    },
    // REGION 3: AGGLUTINATIVE ARCHIPELAGO
    {
      id: "m7_turkish_houses",
      index: 6,
      regionId: "archipelago",
      title: "Turkish Suffix Beads",
      languageTag: "Turkish-Style Agglutinative",
      typology: "agglutinative",
      targetEnglish: '"in the houses" (house + plural + in)',
      joiner: "-",
      slots: [
        { gloss: "HOUSE", role: "root", acceptedTileId: "t_ev", slotHint: 'Start with the amber root "ev" (house).' },
        { gloss: "PL", role: "plural", acceptedTileId: "t_ler", slotHint: 'Snap the green plural bead "-ler" next.' },
        { gloss: "LOC", role: "polite", acceptedTileId: "t_de", slotHint: 'Snap the violet location bead "-de" (in/at) at the end!' }
      ],
      trayTiles: [
        { id: "t_ev", surface: "ev", gloss: "HOUSE", role: "root", meaning: "house", bound: false },
        { id: "t_ler", surface: "-ler", gloss: "PL", role: "plural", meaning: "plural (-s)", bound: true },
        { id: "t_de", surface: "-de", gloss: "LOC", role: "polite", meaning: "in / at (location)", bound: true },
        { id: "t_di", surface: "-di", gloss: "PAST", role: "tense", meaning: "past tense", bound: true },
        { id: "t_le", surface: "le", gloss: "PFV", role: "helper", meaning: "isolating helper", bound: false }
      ],
      budget: 6,
      rewardLP: 35,
      wizardId: "agglutinative_intro",
      realWorldNote: 'Turkish packs "in the houses" into ONE crisp word: ev-ler-de (evlerde). Every single suffix bead has one clear, transparent job!'
    },
    {
      id: "m8_swahili_prefix",
      index: 7,
      regionId: "archipelago",
      title: "Swahili Prefix Chain",
      languageTag: "Swahili-Style Agglutinative",
      typology: "agglutinative",
      targetEnglish: '"we read (past)" (we + past + read)',
      joiner: "-",
      slots: [
        { gloss: "1PL", role: "plural", acceptedTileId: "t_tu", slotHint: 'Swahili puts the Subject prefix "tu-" (we) FIRST!' },
        { gloss: "PAST", role: "tense", acceptedTileId: "t_li", slotHint: 'Snap the sky-blue Past prefix "-li-" in the middle!' },
        { gloss: "READ", role: "root", acceptedTileId: "t_soma", slotHint: 'Finish with the amber verb root "soma" (read)!' }
      ],
      trayTiles: [
        { id: "t_tu", surface: "tu-", gloss: "1PL", role: "plural", meaning: "we (1st plural)", bound: true },
        { id: "t_li", surface: "-li-", gloss: "PAST", role: "tense", meaning: "past tense", bound: true },
        { id: "t_soma", surface: "soma", gloss: "READ", role: "root", meaning: "read / study", bound: false },
        { id: "t_ta", surface: "-ta-", gloss: "FUT", role: "tense", meaning: "future tense", bound: true },
        { id: "t_ler", surface: "-ler", gloss: "PL", role: "plural", meaning: "Turkish plural", bound: true }
      ],
      budget: 6,
      rewardLP: 40,
      realWorldNote: 'Swahili is a prefix-heavy agglutinative language! "tu-li-soma" (tulisoma) snaps Subject + Tense onto the LEFT of the root to mean "we read"!'
    },
    {
      id: "m9_japanese_polite",
      index: 8,
      regionId: "archipelago",
      title: "Polite Verb Chain",
      languageTag: "Japanese-Style Agglutinative",
      typology: "agglutinative",
      targetEnglish: '"ate politely" (eat + polite + past)',
      joiner: "-",
      slots: [
        { gloss: "EAT", role: "root", acceptedTileId: "t_tabe", slotHint: 'Start with the amber verb stem "tabe" (eat).' },
        { gloss: "POL", role: "polite", acceptedTileId: "t_mashi", slotHint: 'Snap the violet politeness bead "-mashi" next!' },
        { gloss: "PAST", role: "tense", acceptedTileId: "t_ta", slotHint: 'Close with the sky-blue past tense bead "-ta"!' }
      ],
      trayTiles: [
        { id: "t_tabe", surface: "tabe", gloss: "EAT", role: "root", meaning: "eat", bound: false },
        { id: "t_mashi", surface: "-mashi", gloss: "POL", role: "polite", meaning: "polite marker", bound: true },
        { id: "t_ta", surface: "-ta", gloss: "PAST", role: "tense", meaning: "past tense", bound: true },
        { id: "t_li", surface: "-li-", gloss: "PAST", role: "tense", meaning: "Swahili past prefix", bound: true },
        { id: "t_a", surface: "\u1EA1", gloss: "POL", role: "polite", meaning: "Vietnamese particle", bound: false }
      ],
      budget: 6,
      rewardLP: 40,
      wizardId: "politeness_intro",
      realWorldNote: 'In Japanese, "tabe-mashi-ta" (tabemashita) layers politeness right inside the verb before the past marker. One word, full respect!'
    },
    {
      id: "m10_turkish_summit",
      index: 9,
      regionId: "archipelago",
      title: "Summit Challenge: 4-Bead Chain",
      languageTag: "Turkish-Style Agglutinative",
      typology: "agglutinative",
      targetEnglish: '"in our houses" (house + plural + our + in)',
      joiner: "-",
      slots: [
        { gloss: "HOUSE", role: "root", acceptedTileId: "t_ev", slotHint: 'Start with the root "ev" (house).' },
        { gloss: "PL", role: "plural", acceptedTileId: "t_ler", slotHint: 'Add plural "-ler" right after the root.' },
        { gloss: "1PL.POSS", role: "tense", acceptedTileId: "t_imiz", slotHint: 'Add "-imiz" (our) in slot 3!' },
        { gloss: "LOC", role: "polite", acceptedTileId: "t_de", slotHint: 'Finish the chain with location "-de" (in)!' }
      ],
      trayTiles: [
        { id: "t_ev", surface: "ev", gloss: "HOUSE", role: "root", meaning: "house", bound: false },
        { id: "t_ler", surface: "-ler", gloss: "PL", role: "plural", meaning: "plural", bound: true },
        { id: "t_imiz", surface: "-imiz", gloss: "1PL.POSS", role: "tense", meaning: "our (1st plural)", bound: true },
        { id: "t_de", surface: "-de", gloss: "LOC", role: "polite", meaning: "in / at", bound: true },
        { id: "t_tu", surface: "tu-", gloss: "1PL", role: "plural", meaning: "Swahili prefix", bound: true },
        { id: "t_le", surface: "le", gloss: "PFV", role: "helper", meaning: "isolating helper", bound: false }
      ],
      budget: 7,
      rewardLP: 60,
      realWorldNote: 'Master Linguist! "ev-ler-imiz-de" (evlerimizde) packs four distinct meanings\u2014house + plural + our + in\u2014into one crystal-clear agglutinative word!'
    }
  ];
  function getRegionById(id) {
    return REGIONS.find((r) => r.id === id) ?? REGIONS[0];
  }
  function isRegionUnlocked(region, completedCount) {
    return completedCount >= region.unlockRequirementCount;
  }
  function buildCombinedSurface(mission, placed) {
    const parts = placed.filter((t) => t !== null).map((t) => t.surface);
    if (parts.length === 0) return "";
    if (mission.joiner === " ") {
      return parts.join(" ");
    }
    return parts.map((p) => p.replace(/^-+|-+$/g, "")).join("");
  }
  function buildGlossString(mission, placed) {
    if (mission.joiner === " ") {
      return mission.slots.map((s, i) => `[${placed[i] ? placed[i].gloss : "___"}]`).join(" ");
    }
    const inner = mission.slots.map((s, i) => placed[i] ? placed[i].gloss : "___").join("-");
    return `[${inner}]`;
  }

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameBus = new eventemitter3_default();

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
    bgm: "assets/audio/bgm_studio.mp3",
    pickup: "assets/audio/sfx_pickup.wav",
    snap: "assets/audio/sfx_snap.wav",
    sparkle: "assets/audio/sfx_sparkle.wav",
    error: "assets/audio/sfx_error.wav",
    complete: "assets/audio/sfx_complete.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var SoundController = class {
    audio;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "morpheme_chain_lab_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async unlockAndStart() {
      this.audio.unlock();
      if (!this.loaded) {
        if (!this.loadingPromise) {
          this.loadingPromise = this.audio.load(TRACKS).then(() => {
            this.loaded = true;
          }).catch(() => {
            this.loaded = true;
          });
        }
        await this.loadingPromise;
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    play(key, rate = 1) {
      if (!this.loaded) return;
      this.audio.playSfx(key, { rate, jitter: 0.04 });
    }
    toggleMute() {
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };
  var sound = new SoundController();

  // src/storage.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    linguisticPoints: 20,
    completedMissionIds: [],
    unlockedNoteIds: ["note_free_bound"],
    seenWizardIds: [],
    currentMissionIndex: 0,
    totalSolved: 0,
    highScore: 0
  };
  var SAVE_KEY = "morpheme_chain_lab_save_v1";
  var HIGH_SCORE_KEY = "morpheme_chain_lab_high_score";
  async function hydrateSave(maxMissionIndex) {
    const raw = await loadState(SAVE_KEY, null);
    const highScore = await loadState(HIGH_SCORE_KEY, 0);
    if (!raw || typeof raw !== "object") {
      return { ...structuredClone(DEFAULT_SAVE), highScore: Number.isFinite(highScore) ? highScore : 0 };
    }
    const idx = Number.isFinite(raw.currentMissionIndex) ? Math.max(0, Math.min(maxMissionIndex, Math.floor(raw.currentMissionIndex))) : 0;
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...raw,
      linguisticPoints: Number.isFinite(raw.linguisticPoints) ? Math.max(0, Math.floor(raw.linguisticPoints)) : DEFAULT_SAVE.linguisticPoints,
      completedMissionIds: Array.isArray(raw.completedMissionIds) ? [...raw.completedMissionIds] : [],
      unlockedNoteIds: Array.isArray(raw.unlockedNoteIds) ? Array.from(/* @__PURE__ */ new Set(["note_free_bound", ...raw.unlockedNoteIds])) : [...DEFAULT_SAVE.unlockedNoteIds],
      seenWizardIds: Array.isArray(raw.seenWizardIds) ? [...raw.seenWizardIds] : [],
      currentMissionIndex: idx,
      totalSolved: Number.isFinite(raw.totalSolved) ? Math.max(0, Math.floor(raw.totalSolved)) : 0,
      highScore: Math.max(
        Number.isFinite(highScore) ? highScore : 0,
        Number.isFinite(raw.highScore) ? raw.highScore : 0
      )
    };
  }
  async function persistSave(data) {
    await Promise.all([
      saveState(SAVE_KEY, data),
      saveState(HIGH_SCORE_KEY, data.highScore)
    ]);
  }
  function setupAutoSave(getSnapshot) {
    return registerAutoSave(
      () => {
        const snap = getSnapshot();
        return {
          [SAVE_KEY]: snap,
          [HIGH_SCORE_KEY]: snap.highScore
        };
      },
      { intervalMs: 12e3 }
    );
  }

  // src/scenes/WorkbenchScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var WorkbenchScene = class extends import_phaser.default.Scene {
    bgSprite;
    mascot;
    railContainer;
    trayContainer;
    previewText;
    previewPlate;
    tutorialRing;
    dustParticles = [];
    currentMission = MISSIONS[0];
    movesLeft = 5;
    placed = [];
    slotVisuals = [];
    tileVisuals = [];
    tutorialStepIndex = 0;
    missionSolved = false;
    inputLocked = false;
    simTime = 0;
    // Callbacks to read/update shared progression managed in main.ts
    onMissionWon;
    constructor() {
      super({ key: "WorkbenchScene" });
    }
    bindProgression(onMissionWon) {
      this.onMissionWon = onMissionWon;
    }
    preload() {
      this.load.image("studio_bg", "assets/backgrounds/studio_bg.png");
      this.load.image("valley_bg", "assets/backgrounds/valley_bg.png");
      this.load.image("archipelago_bg", "assets/backgrounds/archipelago_bg.png");
      this.load.image("linguist_mascot", "assets/sprites/linguist_mascot.png");
    }
    create() {
      this.missionSolved = false;
      this.inputLocked = false;
      this.slotVisuals = [];
      this.tileVisuals = [];
      this.dustParticles = [];
      this.simTime = 0;
      if (!this.textures.exists("sparkle_star")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(16777215, 1);
        g.beginPath();
        const cx = 16;
        const cy = 16;
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 15 : 5;
          const a = i * Math.PI / 4;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.fillPath();
        g.generateTexture("sparkle_star", 32, 32);
        g.destroy();
      }
      this.bgSprite = this.add.image(this.scale.width / 2, this.scale.height / 2, "studio_bg");
      this.bgSprite.setDepth(0);
      for (let i = 0; i < 18; i++) {
        const r = import_phaser.default.Math.FloatBetween(2, 4.5);
        const dot = this.add.circle(
          import_phaser.default.Math.Between(0, Math.max(320, this.scale.width)),
          import_phaser.default.Math.Between(0, Math.max(320, this.scale.height)),
          r,
          16776171,
          import_phaser.default.Math.FloatBetween(0.18, 0.45)
        );
        dot.setDepth(2);
        this.dustParticles.push({
          sprite: dot,
          vx: import_phaser.default.Math.FloatBetween(-8, 12),
          vy: import_phaser.default.Math.FloatBetween(-10, -3),
          baseAlpha: dot.alpha,
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.mascot = this.add.image(0, 0, "linguist_mascot");
      this.mascot.setOrigin(0.5, 1);
      this.mascot.setDepth(5);
      this.railContainer = this.add.container(0, 0).setDepth(10);
      this.previewPlate = this.add.graphics().setDepth(11);
      this.previewText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "18px",
        color: "#fef3c7",
        fontStyle: "bold"
      }).setOrigin(0.5).setDepth(12);
      this.trayContainer = this.add.container(0, 0).setDepth(20);
      this.tutorialRing = this.add.graphics().setDepth(35);
      this.scale.on("resize", this.handleResize, this);
      const onKeyDown = (e) => {
        if (this.inputLocked || this.missionSolved) return;
        if (e.code === "Space" || e.code === "Enter") {
          const unplaced = this.tileVisuals.filter((t) => t.placedSlotIndex === null);
          if (unplaced.length === 0) return;
          const tutSteps = this.currentMission.tutorialSteps;
          if (tutSteps && this.tutorialStepIndex < tutSteps.length) {
            const step = tutSteps[this.tutorialStepIndex];
            const target = unplaced.find((t) => t.def.id === step.tileId);
            if (target) {
              sound.unlockAndStart();
              this.handleTapToSnap(target);
              return;
            }
          }
          sound.unlockAndStart();
          this.handleTapToSnap(unplaced[0]);
        } else if (e.code.startsWith("Digit")) {
          const num = parseInt(e.code.replace("Digit", ""), 10) - 1;
          const tv = this.tileVisuals[num];
          if (tv && tv.placedSlotIndex === null) {
            sound.unlockAndStart();
            this.handleTapToSnap(tv);
          }
        }
      };
      window.addEventListener("keydown", onKeyDown);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
        window.removeEventListener("keydown", onKeyDown);
      });
      this.layoutBackgroundAndMascot();
      gameBus.emit("scene:ready");
    }
    setInputLocked(locked) {
      this.inputLocked = locked;
    }
    getRuntimeSnapshot() {
      return {
        missionIndex: this.currentMission.index,
        missionId: this.currentMission.id,
        regionId: this.currentMission.regionId,
        movesLeft: this.movesLeft,
        placedCount: this.placed.filter(Boolean).length,
        totalSlots: this.currentMission.slots.length,
        mascotX: Math.round(this.mascot?.x ?? 0),
        mascotY: Math.round(this.mascot?.y ?? 0)
      };
    }
    loadMission(missionIndex) {
      const safeIdx = Math.max(0, Math.min(MISSIONS.length - 1, missionIndex));
      this.currentMission = MISSIONS[safeIdx];
      this.movesLeft = this.currentMission.budget;
      this.placed = this.currentMission.slots.map(() => null);
      this.tutorialStepIndex = 0;
      this.missionSolved = false;
      const region = getRegionById(this.currentMission.regionId);
      if (this.bgSprite && this.textures.exists(region.bgKey)) {
        this.bgSprite.setTexture(region.bgKey);
      }
      this.emitBoardUpdate("scene:missionLoaded");
      this.rebuildBoard();
    }
    giveSmartHint() {
      if (this.missionSolved) return false;
      const emptyIdx = this.placed.findIndex((p) => p === null);
      if (emptyIdx === -1) return false;
      const slotDef = this.currentMission.slots[emptyIdx];
      const matchingTile = this.tileVisuals.find(
        (tv) => tv.def.id === slotDef.acceptedTileId && tv.placedSlotIndex === null
      );
      const slotVis = this.slotVisuals[emptyIdx];
      if (!matchingTile || !slotVis) return false;
      sound.play("sparkle", 1.15);
      this.spawnSparkleBurst(matchingTile.container.x, matchingTile.container.y, 16498468, 10);
      this.tweens.add({
        targets: matchingTile.container,
        scaleX: 1.14,
        scaleY: 1.14,
        duration: 180,
        yoyo: true,
        repeat: 2,
        ease: "Sine.easeInOut"
      });
      gameBus.emit("scene:feedback", {
        message: `\u{1F4A1} Hint: ${slotDef.slotHint}`,
        kind: "info"
      });
      return true;
    }
    solveCurrentForTest() {
      if (this.missionSolved) return;
      this.currentMission.slots.forEach((slotDef, idx) => {
        if (this.placed[idx]) return;
        const tv = this.tileVisuals.find(
          (t) => t.def.id === slotDef.acceptedTileId && t.placedSlotIndex === null
        );
        if (tv) {
          this.snapTileToSlot(tv, this.slotVisuals[idx], true);
        }
      });
    }
    handleResize() {
      this.layoutBackgroundAndMascot();
      if (this.slotVisuals.length > 0) {
        this.rebuildBoard(true);
      }
    }
    layoutBackgroundAndMascot() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (this.bgSprite) {
        this.bgSprite.setPosition(w / 2, h / 2);
        const tex = this.bgSprite.texture.getSourceImage();
        const bw = tex?.width || 2048;
        const bh = tex?.height || 1024;
        const scale = Math.max(w / bw, h / bh);
        this.bgSprite.setScale(scale);
      }
      if (this.mascot) {
        const compactPhone = w < 620 || h < 420;
        this.mascot.setVisible(!compactPhone);
        if (!compactPhone) {
          const targetH = Math.min(220, h * 0.34);
          const s = targetH / 320;
          this.mascot.setScale(s);
          this.mascot.setPosition(Math.max(76, w * 0.085), h + 14);
        }
      }
    }
    rebuildBoard(preservePlaced = false) {
      const prevPlacedIds = preservePlaced ? this.placed.map((p) => p ? p.id : null) : this.currentMission.slots.map(() => null);
      this.railContainer?.removeAll(true);
      this.trayContainer?.removeAll(true);
      this.slotVisuals = [];
      this.tileVisuals = [];
      const w = this.scale.width;
      const h = this.scale.height;
      const isPortrait = h > w;
      const isShortLandscape = h < 440;
      const hasTutorial = Boolean(
        this.currentMission.tutorialSteps && this.tutorialStepIndex < this.currentMission.tutorialSteps.length
      );
      const fallbackTop = isShortLandscape ? hasTutorial ? 172 : 148 : isPortrait ? hasTutorial ? 320 : 265 : hasTutorial ? 242 : 204;
      const headerEl = document.getElementById("mission-header-wrap");
      const headerRect = headerEl && !headerEl.classList.contains("hidden") ? headerEl.getBoundingClientRect() : null;
      const measuredTop = headerRect && headerRect.bottom > 60 ? Math.ceil(headerRect.bottom) + 12 : fallbackTop;
      const topSafe = Math.max(measuredTop, isShortLandscape ? 132 : 170);
      const availH = Math.max(200, h - topSafe - 16);
      const slotCount = this.currentMission.slots.length;
      const isIsolating = this.currentMission.joiner === " ";
      const maxRailW = Math.min(w - (w > 700 ? 180 : 28), 760);
      const slotGap = isIsolating ? isPortrait ? 14 : 28 : isPortrait ? 8 : 14;
      const slotW = Math.min(
        isShortLandscape ? 118 : 152,
        Math.floor((maxRailW - slotGap * (slotCount - 1)) / slotCount)
      );
      const slotH = isShortLandscape ? 64 : isPortrait ? 78 : 88;
      const railY = topSafe + slotH / 2 + 22;
      const totalRailW = slotCount * slotW + (slotCount - 1) * slotGap;
      const platePadX = 20;
      const platePadY = 16;
      const plateBg = this.add.graphics();
      plateBg.fillStyle(988970, 0.72);
      plateBg.lineStyle(3, isIsolating ? 16007006 : 9133302, 0.88);
      plateBg.fillRoundedRect(
        w / 2 - totalRailW / 2 - platePadX,
        railY - slotH / 2 - platePadY,
        totalRailW + platePadX * 2,
        slotH + platePadY * 2,
        20
      );
      plateBg.strokeRoundedRect(
        w / 2 - totalRailW / 2 - platePadX,
        railY - slotH / 2 - platePadY,
        totalRailW + platePadX * 2,
        slotH + platePadY * 2,
        20
      );
      this.railContainer?.add(plateBg);
      const startX = w / 2 - totalRailW / 2 + slotW / 2;
      for (let i = 0; i < slotCount; i++) {
        const sx = startX + i * (slotW + slotGap);
        const slotDef = this.currentMission.slots[i];
        const roleVis = ROLE_VISUALS[slotDef.role];
        if (!isIsolating && i < slotCount - 1) {
          const conn = this.add.graphics();
          const midX = sx + slotW / 2 + slotGap / 2;
          conn.fillStyle(16498468, 0.9);
          conn.fillRoundedRect(midX - slotGap / 2 - 4, railY - 6, slotGap + 8, 12, 4);
          this.railContainer?.add(conn);
        }
        const c = this.add.container(sx, railY);
        const bg = this.add.graphics();
        this.drawSlotGraphics(bg, slotW, slotH, roleVis.fillHex, isIsolating, false);
        const glossLabel = this.add.text(0, -10, `[${slotDef.gloss}]`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: slotW < 110 ? "12px" : "14px",
          color: "#e2e8f0",
          fontStyle: "bold"
        }).setOrigin(0.5);
        const label = this.add.text(0, 14, roleVis.shortLabel, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: slotW < 110 ? "11px" : "12px",
          color: "#cbd5e1"
        }).setOrigin(0.5);
        c.add([bg, glossLabel, label]);
        this.railContainer?.add(c);
        this.slotVisuals.push({
          index: i,
          container: c,
          bg,
          label,
          glossLabel,
          x: sx,
          y: railY,
          w: slotW,
          h: slotH,
          filledTile: null
        });
      }
      const previewY = railY + slotH / 2 + (isShortLandscape ? 26 : 38);
      this.previewText?.setFontSize(w < 520 ? "13px" : "17px");
      this.previewText?.setWordWrapWidth(Math.max(240, w - 48), true);
      this.previewText?.setAlign("center");
      this.previewText?.setPosition(w / 2, previewY);
      this.updatePreviewStrip();
      const tiles = this.currentMission.trayTiles;
      const cols = isPortrait ? Math.min(3, tiles.length) : tiles.length;
      const rows = Math.ceil(tiles.length / cols);
      const trayMaxW = Math.min(w - (w > 760 ? 200 : 24), 820);
      const tileGapX = isPortrait ? 10 : 14;
      const tileGapY = isShortLandscape ? 8 : 14;
      const tileW = Math.min(
        isShortLandscape ? 116 : 142,
        Math.floor((trayMaxW - tileGapX * (cols - 1)) / cols)
      );
      const tileH = isShortLandscape ? 60 : isPortrait ? 76 : 84;
      const trayCenterY = Math.min(
        h - tileH / 2 - (isShortLandscape ? 14 : 26),
        previewY + (isShortLandscape ? 54 : 84) + (rows - 1) * (tileH + tileGapY) / 2
      );
      tiles.forEach((def, idx) => {
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const itemsInRow = row === rows - 1 ? tiles.length - row * cols : cols;
        const rowW = itemsInRow * tileW + (itemsInRow - 1) * tileGapX;
        const tx = w / 2 - rowW / 2 + tileW / 2 + col * (tileW + tileGapX);
        const ty = trayCenterY - (rows - 1) * (tileH + tileGapY) / 2 + row * (tileH + tileGapY);
        const tv = this.createTileVisual(def, tx, ty, tileW, tileH, isIsolating);
        this.tileVisuals.push(tv);
        this.trayContainer?.add(tv.container);
      });
      if (preservePlaced) {
        prevPlacedIds.forEach((tid, slotIdx) => {
          if (!tid) return;
          const tv = this.tileVisuals.find((t) => t.def.id === tid);
          const sv = this.slotVisuals[slotIdx];
          if (tv && sv) {
            this.placed[slotIdx] = tv.def;
            sv.filledTile = tv;
            tv.placedSlotIndex = slotIdx;
            tv.container.setPosition(sv.x, sv.y);
            this.drawSlotGraphics(sv.bg, sv.w, sv.h, ROLE_VISUALS[tv.def.role].fillHex, isIsolating, true);
          }
        });
        this.updatePreviewStrip();
      }
      this.drawTutorialSpotlight();
    }
    drawSlotGraphics(g, w, h, accentHex, isIsolating, filled) {
      g.clear();
      g.fillStyle(filled ? 1976635 : 988970, filled ? 0.95 : 0.72);
      g.lineStyle(filled ? 3 : 2.5, accentHex, filled ? 1 : 0.75);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, isIsolating ? 16 : 12);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, isIsolating ? 16 : 12);
      if (!isIsolating) {
        g.fillStyle(accentHex, filled ? 0.9 : 0.45);
        g.fillRoundedRect(-w * 0.26, -h / 2 - 5, w * 0.18, 6, 3);
        g.fillRoundedRect(w * 0.08, -h / 2 - 5, w * 0.18, 6, 3);
      }
    }
    createTileVisual(def, x, y, w, h, isIsolating) {
      const roleVis = ROLE_VISUALS[def.role];
      const container = this.add.container(x, y);
      const glowRing = this.add.graphics();
      const bg = this.add.graphics();
      const radius = isIsolating ? 16 : 12;
      bg.fillStyle(0, 0.28);
      bg.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, radius);
      bg.fillStyle(roleVis.darkHex, 1);
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, radius);
      bg.fillStyle(roleVis.fillHex, 1);
      bg.fillRoundedRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 8, radius - 2);
      bg.fillStyle(16777215, 0.22);
      bg.fillRoundedRect(-w / 2 + 8, -h / 2 + 5, w - 16, 8, 4);
      if (def.bound || !isIsolating) {
        bg.fillStyle(roleVis.fillHex, 1);
        bg.lineStyle(2, roleVis.darkHex, 1);
        bg.fillRoundedRect(-w * 0.28, -h / 2 - 6, w * 0.2, 8, 3);
        bg.strokeRoundedRect(-w * 0.28, -h / 2 - 6, w * 0.2, 8, 3);
        bg.fillRoundedRect(w * 0.08, -h / 2 - 6, w * 0.2, 8, 3);
        bg.strokeRoundedRect(w * 0.08, -h / 2 - 6, w * 0.2, 8, 3);
      }
      const surfaceTxt = this.add.text(0, -14, def.surface, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: w < 110 ? "19px" : "23px",
        color: "#ffffff",
        stroke: "#0f172a",
        strokeThickness: 3
      }).setOrigin(0.5);
      const glossTxt = this.add.text(0, 10, `[${def.gloss}]`, {
        fontFamily: "SpaceMono, monospace",
        fontSize: w < 110 ? "11px" : "12px",
        color: "#0f172a",
        backgroundColor: "rgba(255,255,255,0.88)",
        padding: { x: 5, y: 1 }
      }).setOrigin(0.5);
      const meaningTxt = this.add.text(0, h / 2 - 11, def.meaning, {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "10px",
        color: "#fffbeb"
      }).setOrigin(0.5);
      container.add([glowRing, bg, surfaceTxt, glossTxt, meaningTxt]);
      container.setSize(w, h);
      container.setInteractive({ useHandCursor: true, draggable: true });
      const tv = {
        def,
        container,
        bg,
        glowRing,
        homeX: x,
        homeY: y,
        w,
        h,
        placedSlotIndex: null,
        dragStartX: x,
        dragStartY: y,
        isDragging: false
      };
      container.on("pointerdown", () => {
        if (this.inputLocked || this.missionSolved) return;
        sound.unlockAndStart();
        if (tv.placedSlotIndex !== null) return;
        tv.dragStartX = container.x;
        tv.dragStartY = container.y;
        tv.isDragging = true;
        this.trayContainer?.bringToTop(container);
        sound.play("pickup");
        this.tweens.add({
          targets: container,
          scaleX: 1.08,
          scaleY: 1.08,
          duration: 90,
          ease: "Back.easeOut"
        });
      });
      container.on("drag", (_pointer, dragX, dragY) => {
        if (this.inputLocked || this.missionSolved || tv.placedSlotIndex !== null) return;
        container.x = dragX;
        container.y = dragY;
      });
      container.on("pointerup", () => {
        if (!tv.isDragging) return;
        tv.isDragging = false;
        if (this.inputLocked || this.missionSolved || tv.placedSlotIndex !== null) return;
        this.tweens.add({
          targets: container,
          scaleX: 1,
          scaleY: 1,
          duration: 100
        });
        const distMoved = import_phaser.default.Math.Distance.Between(
          tv.dragStartX,
          tv.dragStartY,
          container.x,
          container.y
        );
        if (distMoved <= 12) {
          this.handleTapToSnap(tv);
        } else {
          this.handleDropSnap(tv);
        }
      });
      return tv;
    }
    handleTapToSnap(tv) {
      const tutSteps = this.currentMission.tutorialSteps;
      if (tutSteps && this.tutorialStepIndex < tutSteps.length) {
        const step = tutSteps[this.tutorialStepIndex];
        if (tv.def.id === step.tileId) {
          this.tryPlaceTileInSlot(tv, this.slotVisuals[step.slotIndex]);
          return;
        }
        this.wobbleTileHome(tv);
        sound.play("error");
        gameBus.emit("scene:feedback", {
          message: step.prompt,
          kind: "warn"
        });
        return;
      }
      const exactSlot = this.slotVisuals.find(
        (sv) => sv.filledTile === null && this.currentMission.slots[sv.index].acceptedTileId === tv.def.id
      );
      if (exactSlot) {
        this.tryPlaceTileInSlot(tv, exactSlot);
        return;
      }
      const firstEmpty = this.slotVisuals.find((sv) => sv.filledTile === null);
      if (firstEmpty) {
        this.tryPlaceTileInSlot(tv, firstEmpty);
      } else {
        this.wobbleTileHome(tv);
      }
    }
    handleDropSnap(tv) {
      let closestSlot = null;
      let bestDist = Infinity;
      for (const sv of this.slotVisuals) {
        if (sv.filledTile !== null) continue;
        const d = import_phaser.default.Math.Distance.Between(tv.container.x, tv.container.y, sv.x, sv.y);
        if (d < Math.max(sv.w, sv.h) * 0.95 && d < bestDist) {
          bestDist = d;
          closestSlot = sv;
        }
      }
      if (closestSlot) {
        this.tryPlaceTileInSlot(tv, closestSlot);
      } else {
        this.returnTileHome(tv);
      }
    }
    tryPlaceTileInSlot(tv, sv) {
      const slotDef = this.currentMission.slots[sv.index];
      if (slotDef.acceptedTileId === tv.def.id) {
        this.snapTileToSlot(tv, sv, false);
      } else {
        this.movesLeft = Math.max(0, this.movesLeft - 1);
        sound.play("error");
        this.wobbleTileHome(tv);
        const belongsElsewhere = this.currentMission.slots.some(
          (s) => s.acceptedTileId === tv.def.id
        );
        const hintMsg = belongsElsewhere ? `Close! "${tv.def.surface}" belongs in a different slot. ${slotDef.slotHint}` : `Not quite! "${tv.def.surface}" [${tv.def.gloss}] isn't needed here. ${slotDef.slotHint}`;
        gameBus.emit("scene:feedback", { message: hintMsg, kind: "warn" });
        this.emitBoardUpdate("scene:chainUpdated");
        if (this.movesLeft <= 0) {
          this.inputLocked = true;
          this.time.delayedCall(350, () => {
            gameBus.emit("scene:outOfMoves", { mission: this.currentMission });
          });
        }
      }
    }
    snapTileToSlot(tv, sv, instant) {
      tv.placedSlotIndex = sv.index;
      sv.filledTile = tv;
      this.placed[sv.index] = tv.def;
      const isIsolating = this.currentMission.joiner === " ";
      const roleVis = ROLE_VISUALS[tv.def.role];
      this.drawSlotGraphics(sv.bg, sv.w, sv.h, roleVis.fillHex, isIsolating, true);
      if (instant) {
        tv.container.setPosition(sv.x, sv.y);
      } else {
        this.tweens.add({
          targets: tv.container,
          x: sv.x,
          y: sv.y,
          duration: 180,
          ease: "Back.easeOut"
        });
      }
      const filledCount = this.placed.filter(Boolean).length;
      if (!instant) {
        sound.play("snap", 0.96 + filledCount * 0.06);
        sound.play("sparkle", 1 + filledCount * 0.08);
        this.triggerSparkleGlow(tv, roleVis.fillHex);
        this.bounceMascot();
      }
      if (this.currentMission.tutorialSteps) {
        while (this.tutorialStepIndex < this.currentMission.tutorialSteps.length && this.placed[this.currentMission.tutorialSteps[this.tutorialStepIndex].slotIndex] !== null) {
          this.tutorialStepIndex++;
        }
      }
      this.updatePreviewStrip();
      this.drawTutorialSpotlight();
      this.emitBoardUpdate("scene:chainUpdated");
      if (this.placed.every((p) => p !== null)) {
        this.handleMissionComplete(instant);
      }
    }
    triggerSparkleGlow(tv, colorHex) {
      tv.glowRing.clear();
      tv.glowRing.lineStyle(6, 16777215, 0.95);
      tv.glowRing.strokeRoundedRect(-tv.w / 2 - 4, -tv.h / 2 - 4, tv.w + 8, tv.h + 8, 16);
      tv.glowRing.setAlpha(1);
      this.tweens.add({
        targets: tv.glowRing,
        alpha: 0,
        duration: 460,
        ease: "Quad.easeOut"
      });
      this.tweens.add({
        targets: tv.container,
        scaleX: 1.12,
        scaleY: 1.12,
        duration: 130,
        yoyo: true,
        ease: "Quad.easeOut"
      });
      this.spawnSparkleBurst(tv.container.x, tv.container.y, colorHex, 14);
    }
    spawnSparkleBurst(x, y, colorHex, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + import_phaser.default.Math.FloatBetween(-0.2, 0.2);
        const dist = import_phaser.default.Math.FloatBetween(36, 92);
        const star = this.add.image(x, y, "sparkle_star");
        star.setDepth(40);
        star.setTint(i % 2 === 0 ? 16707722 : colorHex);
        star.setScale(import_phaser.default.Math.FloatBetween(0.35, 0.75));
        this.tweens.add({
          targets: star,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          alpha: 0,
          scale: 0.1,
          angle: import_phaser.default.Math.Between(-180, 180),
          duration: import_phaser.default.Math.Between(360, 620),
          ease: "Cubic.easeOut",
          onComplete: () => star.destroy()
        });
      }
    }
    bounceMascot() {
      if (!this.mascot || !this.mascot.visible) return;
      this.tweens.add({
        targets: this.mascot,
        y: this.scale.height - 6,
        duration: 160,
        yoyo: true,
        ease: "Sine.easeOut"
      });
    }
    returnTileHome(tv) {
      this.tweens.add({
        targets: tv.container,
        x: tv.homeX,
        y: tv.homeY,
        duration: 200,
        ease: "Back.easeOut"
      });
    }
    wobbleTileHome(tv) {
      this.tweens.add({
        targets: tv.container,
        x: tv.container.x + 12,
        duration: 55,
        yoyo: true,
        repeat: 2,
        onComplete: () => this.returnTileHome(tv)
      });
    }
    updatePreviewStrip() {
      if (!this.previewText || !this.previewPlate) return;
      const combined = buildCombinedSurface(this.currentMission, this.placed);
      const label = combined ? this.currentMission.joiner === " " ? `Phrase:  ${combined}` : `Word Chain:  ${combined}` : this.currentMission.joiner === " " ? "Snap free helper words onto the stones above!" : "Snap morpheme Lego bricks into the chain above!";
      this.previewText.setText(label);
      const bounds = this.previewText.getBounds();
      this.previewPlate.clear();
      this.previewPlate.fillStyle(988970, 0.82);
      this.previewPlate.lineStyle(2, combined ? 16498468 : 4674921, 0.9);
      this.previewPlate.fillRoundedRect(
        bounds.x - 16,
        bounds.y - 6,
        bounds.width + 32,
        bounds.height + 12,
        12
      );
      this.previewPlate.strokeRoundedRect(
        bounds.x - 16,
        bounds.y - 6,
        bounds.width + 32,
        bounds.height + 12,
        12
      );
    }
    drawTutorialSpotlight() {
      if (!this.tutorialRing) return;
      this.tutorialRing.clear();
      const steps = this.currentMission.tutorialSteps;
      if (!steps || this.tutorialStepIndex >= steps.length) return;
      const step = steps[this.tutorialStepIndex];
      const targetTile = this.tileVisuals.find((t) => t.def.id === step.tileId);
      const targetSlot = this.slotVisuals[step.slotIndex];
      if (!targetTile || !targetSlot) return;
      const pulse = 0.55 + 0.45 * Math.sin(this.simTime * 6);
      this.tutorialRing.lineStyle(4, 16707722, pulse);
      this.tutorialRing.strokeRoundedRect(
        targetTile.container.x - targetTile.w / 2 - 6,
        targetTile.container.y - targetTile.h / 2 - 6,
        targetTile.w + 12,
        targetTile.h + 12,
        16
      );
      this.tutorialRing.strokeRoundedRect(
        targetSlot.x - targetSlot.w / 2 - 6,
        targetSlot.y - targetSlot.h / 2 - 6,
        targetSlot.w + 12,
        targetSlot.h + 12,
        16
      );
    }
    handleMissionComplete(instant) {
      this.missionSolved = true;
      this.inputLocked = true;
      this.tutorialRing?.clear();
      const combinedSurface = buildCombinedSurface(this.currentMission, this.placed);
      const glossString = buildGlossString(this.currentMission, this.placed);
      const prog = this.onMissionWon ? this.onMissionWon(this.currentMission, this.movesLeft) : { rewardLP: this.currentMission.rewardLP, bonusLP: 0, isFirstClear: true };
      if (!instant) {
        sound.play("complete");
        this.slotVisuals.forEach((sv, idx) => {
          this.time.delayedCall(idx * 120, () => {
            if (sv.filledTile) {
              this.triggerSparkleGlow(sv.filledTile, ROLE_VISUALS[sv.filledTile.def.role].fillHex);
            }
          });
        });
      }
      const delay = instant ? 50 : 720;
      this.time.delayedCall(delay, () => {
        gameBus.emit("scene:missionComplete", {
          mission: this.currentMission,
          combinedSurface,
          glossString,
          rewardLP: prog.rewardLP,
          bonusLP: prog.bonusLP,
          isFirstClear: prog.isFirstClear,
          hasNext: this.currentMission.index < MISSIONS.length - 1
        });
      });
    }
    emitBoardUpdate(event) {
      const steps = this.currentMission.tutorialSteps;
      const tutorialPrompt = steps && this.tutorialStepIndex < steps.length ? steps[this.tutorialStepIndex].prompt : null;
      gameBus.emit(event, {
        mission: this.currentMission,
        movesLeft: this.movesLeft,
        placed: [...this.placed],
        tutorialPrompt
      });
      gameBus.emit("state:changed");
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.simTime += dt;
      const w = this.scale.width;
      const h = this.scale.height;
      for (const p of this.dustParticles) {
        p.sprite.x += p.vx * dt;
        p.sprite.y += p.vy * dt;
        p.sprite.alpha = p.baseAlpha * (0.65 + 0.35 * Math.sin(this.simTime * 2 + p.phase));
        if (p.sprite.y < -10) p.sprite.y = h + 10;
        if (p.sprite.x < -10) p.sprite.x = w + 10;
        if (p.sprite.x > w + 10) p.sprite.x = -10;
      }
      if (this.currentMission.tutorialSteps && this.tutorialStepIndex < this.currentMission.tutorialSteps.length && !this.missionSolved) {
        this.drawTutorialSpotlight();
      }
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    titleOverlay = document.getElementById("title-overlay");
    hudTop = document.getElementById("hud-top");
    missionHeaderWrap = document.getElementById("mission-header-wrap");
    tutorialBar = document.getElementById("tutorial-bar");
    feedbackToast = document.getElementById("feedback-toast");
    hudRegionLabel = document.getElementById("hud-region-label");
    hudMoves = document.getElementById("hud-moves");
    hudLp = document.getElementById("hud-lp");
    btnMute = document.getElementById("btn-mute");
    badgeTypology = document.getElementById("badge-typology");
    badgeLanguage = document.getElementById("badge-language");
    targetSentence = document.getElementById("target-sentence");
    glossStrip = document.getElementById("gloss-strip");
    wizardOverlay = document.getElementById("wizard-overlay");
    wizardTitle = document.getElementById("wizard-title");
    wizardBadge = document.getElementById("wizard-badge");
    wizardDesc = document.getElementById("wizard-desc");
    wizardExample = document.getElementById("wizard-example");
    notesOverlay = document.getElementById("notes-overlay");
    notesLpCount = document.getElementById("notes-lp-count");
    notesList = document.getElementById("notes-list");
    mapOverlay = document.getElementById("map-overlay");
    mapRegionsList = document.getElementById("map-regions-list");
    resultOverlay = document.getElementById("result-overlay");
    resultTitle = document.getElementById("result-title");
    resultWordDisplay = document.getElementById("result-word-display");
    resultTakeaway = document.getElementById("result-takeaway");
    resultReward = document.getElementById("result-reward");
    btnResultPrimary = document.getElementById("btn-result-primary");
    btnResultSecondary = document.getElementById("btn-result-secondary");
    toastTimer = null;
    saveRef;
    onUnlockNote;
    onModalToggle;
    resultMode = "complete";
    constructor(getSave, onUnlockNote, onModalToggle) {
      this.saveRef = getSave;
      this.onUnlockNote = onUnlockNote;
      this.onModalToggle = onModalToggle;
      this.bindDomEvents();
      this.bindBusEvents();
    }
    bindDomEvents() {
      const startBtn = document.getElementById("btn-start");
      const triggerStart = () => {
        if (this.titleOverlay.classList.contains("hidden")) return;
        sound.unlockAndStart();
        sound.play("click");
        this.titleOverlay.classList.add("hidden");
        this.hudTop.classList.remove("hidden");
        this.missionHeaderWrap.classList.remove("hidden");
        gameBus.emit("ui:startGame");
      };
      startBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        triggerStart();
      });
      this.titleOverlay.addEventListener("click", () => triggerStart());
      document.getElementById("btn-wizard-ok").addEventListener("click", () => {
        sound.play("click");
        this.wizardOverlay.classList.add("hidden");
        this.setModalOpen(false);
        gameBus.emit("ui:wizardClosed");
      });
      document.getElementById("btn-notes").addEventListener("click", () => {
        sound.play("click");
        this.renderNotesModal();
        this.notesOverlay.classList.remove("hidden");
        this.setModalOpen(true);
      });
      document.getElementById("btn-notes-close").addEventListener("click", () => {
        sound.play("click");
        this.notesOverlay.classList.add("hidden");
        this.setModalOpen(false);
      });
      document.getElementById("btn-map").addEventListener("click", () => {
        sound.play("click");
        this.renderMapModal();
        this.mapOverlay.classList.remove("hidden");
        this.setModalOpen(true);
      });
      document.getElementById("btn-map-close").addEventListener("click", () => {
        sound.play("click");
        this.mapOverlay.classList.add("hidden");
        this.setModalOpen(false);
      });
      document.getElementById("btn-hint").addEventListener("click", () => {
        sound.play("click");
        gameBus.emit("ui:requestHint");
      });
      this.btnMute.addEventListener("click", () => {
        const muted = sound.toggleMute();
        this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
        gameBus.emit("ui:toggleMute");
      });
      this.btnResultPrimary.addEventListener("click", () => {
        sound.play("click");
        this.resultOverlay.classList.add("hidden");
        this.setModalOpen(false);
        if (this.resultMode === "outOfMoves") {
          gameBus.emit("ui:retryMission");
        } else {
          gameBus.emit("ui:nextMission");
        }
      });
      this.btnResultSecondary.addEventListener("click", () => {
        sound.play("click");
        this.resultOverlay.classList.add("hidden");
        this.setModalOpen(false);
        if (this.resultMode === "outOfMoves") {
          this.renderNotesModal();
          this.notesOverlay.classList.remove("hidden");
          this.setModalOpen(true);
        } else {
          gameBus.emit("ui:retryMission");
        }
      });
      window.addEventListener("keydown", (e) => {
        if (e.code === "Space" || e.code === "Enter") {
          if (!this.wizardOverlay.classList.contains("hidden")) {
            e.preventDefault();
            document.getElementById("btn-wizard-ok")?.click();
          } else if (!this.resultOverlay.classList.contains("hidden")) {
            e.preventDefault();
            this.btnResultPrimary.click();
          }
        } else if (e.code === "Escape") {
          if (!this.notesOverlay.classList.contains("hidden")) {
            document.getElementById("btn-notes-close")?.click();
          } else if (!this.mapOverlay.classList.contains("hidden")) {
            document.getElementById("btn-map-close")?.click();
          }
        }
      });
    }
    setModalOpen(open) {
      const titleHidden = this.titleOverlay.classList.contains("hidden");
      if (titleHidden) {
        this.hudTop.classList.toggle("hidden", open);
        this.missionHeaderWrap.classList.toggle("hidden", open);
      }
      this.onModalToggle(open);
    }
    bindBusEvents() {
      gameBus.on("scene:missionLoaded", ({ mission, movesLeft, placed, tutorialPrompt }) => {
        this.updateMissionHeader(mission, movesLeft, placed, tutorialPrompt);
        this.refreshCounters();
      });
      gameBus.on("scene:chainUpdated", ({ mission, movesLeft, placed, tutorialPrompt }) => {
        this.updateMissionHeader(mission, movesLeft, placed, tutorialPrompt);
        this.refreshCounters();
      });
      gameBus.on("scene:feedback", ({ message, kind }) => {
        this.showToast(message, kind);
      });
      gameBus.on(
        "scene:missionComplete",
        ({ mission, combinedSurface, glossString, rewardLP, bonusLP, isFirstClear, hasNext }) => {
          this.refreshCounters();
          this.resultMode = "complete";
          this.resultTitle.textContent = hasNext ? "\u2728 Chain Decoded!" : "\u{1F3C6} Fieldwork Complete!";
          this.resultWordDisplay.innerHTML = `
          <div style="font-size:24px;color:#fde68a;font-family:'LilitaOne',sans-serif;">${combinedSurface}</div>
          <div style="font-size:15px;color:#93c5fd;">${glossString}</div>
          <div class="example-note">${mission.targetEnglish}</div>
        `;
          this.resultTakeaway.textContent = mission.realWorldNote;
          this.resultReward.textContent = isFirstClear ? `+${rewardLP} LP Earned  (+${bonusLP} Efficiency Bonus)` : `Replay Complete! (+${bonusLP} Practice LP)`;
          this.btnResultPrimary.textContent = hasNext ? "Next Mission \u2192" : "Open Map \u{1F5FA}\uFE0F";
          this.btnResultSecondary.textContent = "Replay";
          this.resultOverlay.classList.remove("hidden");
          this.setModalOpen(true);
        }
      );
      gameBus.on("scene:outOfMoves", ({ mission }) => {
        this.resultMode = "outOfMoves";
        this.resultTitle.textContent = "Out of Moves!";
        this.resultWordDisplay.innerHTML = `
        <div style="font-size:18px;color:#fca5a5;">${mission.targetEnglish}</div>
        <div class="example-note">Tip: Check the color roles and hyphens, or open Field Notes for a quick refresher!</div>
      `;
        this.resultTakeaway.textContent = "Real field linguists test lots of hypotheses! Reset the board and try a fresh chain\u2014your Linguistic Points stay safe.";
        this.resultReward.textContent = "";
        this.btnResultPrimary.textContent = "Try Again \u21BB";
        this.btnResultSecondary.textContent = "\u{1F4D3} Field Notes";
        this.resultOverlay.classList.remove("hidden");
        this.setModalOpen(true);
      });
    }
    showWizard(wizard) {
      this.wizardTitle.textContent = wizard.title;
      this.wizardBadge.textContent = wizard.badge;
      this.wizardBadge.className = `typology-badge ${wizard.typology}`;
      this.wizardDesc.textContent = wizard.body;
      this.wizardExample.innerHTML = `
      <div style="color:#fde68a;font-size:15px;">${wizard.exampleLine}</div>
      <div class="example-note">${wizard.exampleNote}</div>
    `;
      this.wizardOverlay.classList.remove("hidden");
      this.setModalOpen(true);
    }
    isWizardOpen() {
      return !this.wizardOverlay.classList.contains("hidden");
    }
    refreshCounters() {
      const save = this.saveRef();
      this.hudLp.textContent = String(save.linguisticPoints);
      this.notesLpCount.textContent = `${save.linguisticPoints} LP`;
      this.btnMute.textContent = sound.isMuted() ? "\u{1F507}" : "\u{1F50A}";
    }
    updateMissionHeader(mission, movesLeft, placed, tutorialPrompt) {
      this.hudRegionLabel.textContent = `Mission ${mission.index + 1}/${MISSIONS.length}`;
      this.hudMoves.textContent = String(movesLeft);
      const typologyLabel = mission.typology === "isolating" ? "ISOLATING \u2022 SEPARATE WORDS" : mission.typology === "agglutinative" ? "AGGLUTINATIVE \u2022 WORD CHAIN" : "WORKBENCH \u2022 MORPHEMES";
      this.badgeTypology.textContent = typologyLabel;
      this.badgeTypology.className = `typology-badge ${mission.typology}`;
      this.badgeLanguage.textContent = mission.languageTag;
      this.targetSentence.textContent = mission.targetEnglish;
      this.glossStrip.innerHTML = "";
      if (mission.joiner === "-") {
        const open = document.createElement("span");
        open.textContent = "[";
        this.glossStrip.appendChild(open);
      }
      mission.slots.forEach((slotDef, idx) => {
        const p = placed[idx];
        if (mission.joiner === " ") {
          const tok = document.createElement("span");
          tok.className = `gloss-token role-${slotDef.role} ${p ? "filled" : "empty"}`;
          tok.textContent = `[${p ? p.gloss : slotDef.gloss}]`;
          this.glossStrip.appendChild(tok);
        } else {
          const tok = document.createElement("span");
          tok.className = `gloss-token role-${slotDef.role} ${p ? "filled" : "empty"}`;
          tok.textContent = p ? p.gloss : slotDef.gloss;
          this.glossStrip.appendChild(tok);
          if (idx < mission.slots.length - 1) {
            const dash = document.createElement("span");
            dash.textContent = "-";
            dash.style.color = "#fbbf24";
            this.glossStrip.appendChild(dash);
          }
        }
      });
      if (mission.joiner === "-") {
        const close = document.createElement("span");
        close.textContent = "]";
        this.glossStrip.appendChild(close);
      }
      if (tutorialPrompt) {
        this.tutorialBar.textContent = tutorialPrompt;
        this.tutorialBar.classList.remove("hidden");
      } else {
        this.tutorialBar.classList.add("hidden");
      }
    }
    renderNotesModal() {
      const save = this.saveRef();
      this.notesLpCount.textContent = `${save.linguisticPoints} LP`;
      this.notesList.innerHTML = "";
      for (const note of FIELD_NOTES) {
        const unlocked = note.costLP === 0 || save.unlockedNoteIds.includes(note.id);
        const card = document.createElement("div");
        card.className = `note-card ${unlocked ? "" : "locked"}`;
        if (unlocked) {
          card.innerHTML = `
          <div class="note-top">
            <strong style="font-size:16px;color:#0f4c5c;">${note.title}</strong>
            <span class="typology-badge intro">${note.roleOrTag}</span>
          </div>
          <div style="font-size:14px;color:#334155;line-height:1.45;">${note.summary}</div>
          <div style="font-family:'SpaceMono',monospace;font-size:12px;background:#0f172a;color:#fde68a;padding:6px 10px;border-radius:8px;">${note.glossExample}</div>
        `;
        } else {
          const top = document.createElement("div");
          top.className = "note-top";
          top.innerHTML = `
          <div>
            <strong style="font-size:15px;color:#334155;">\u{1F512} ${note.title}</strong>
            <div style="font-size:12px;color:#64748b;">${note.roleOrTag}</div>
          </div>
        `;
          const btn = document.createElement("button");
          btn.className = "hud-btn amber";
          btn.style.minHeight = "38px";
          btn.style.padding = "6px 12px";
          btn.textContent = `Unlock (${note.costLP} LP)`;
          btn.disabled = save.linguisticPoints < note.costLP;
          btn.style.opacity = btn.disabled ? "0.5" : "1";
          btn.addEventListener("click", () => {
            if (this.onUnlockNote(note.id, note.costLP)) {
              sound.play("sparkle");
              this.renderNotesModal();
              this.refreshCounters();
            }
          });
          top.appendChild(btn);
          card.appendChild(top);
        }
        this.notesList.appendChild(card);
      }
    }
    renderMapModal() {
      const save = this.saveRef();
      const completedCount = save.completedMissionIds.length;
      this.mapRegionsList.innerHTML = "";
      for (const region of REGIONS) {
        const unlocked = isRegionUnlocked(region, completedCount);
        const card = document.createElement("div");
        card.className = "region-card";
        const header = document.createElement("div");
        header.className = "note-top";
        header.innerHTML = `
        <div>
          <strong style="font-size:17px;color:#0f4c5c;">${unlocked ? "" : "\u{1F512} "}${region.name}</strong>
          <div style="font-size:13px;color:#475569;">${region.subtitle}</div>
        </div>
        <span class="typology-badge ${region.typology}">${region.typology.toUpperCase()}</span>
      `;
        card.appendChild(header);
        const grid = document.createElement("div");
        grid.className = "mission-grid";
        const regionMissions = MISSIONS.filter((m) => m.regionId === region.id);
        for (const m of regionMissions) {
          const isDone = save.completedMissionIds.includes(m.id);
          const isCurrent = save.currentMissionIndex === m.index;
          const canPlay = unlocked && (m.index === 0 || isDone || m.index <= completedCount);
          const btn = document.createElement("button");
          btn.className = `mission-chip-btn ${isDone ? "done" : isCurrent ? "current" : ""}`;
          btn.disabled = !canPlay;
          btn.innerHTML = `
          <span>${isDone ? "\u2705" : canPlay ? "\u{1F9E9}" : "\u{1F512}"} ${m.index + 1}. ${m.title}</span>
          <span style="font-size:11px;color:#64748b;font-weight:400;">${m.languageTag}</span>
        `;
          btn.addEventListener("click", () => {
            sound.play("click");
            this.mapOverlay.classList.add("hidden");
            this.setModalOpen(false);
            gameBus.emit("ui:selectMission", m.index);
          });
          grid.appendChild(btn);
        }
        card.appendChild(grid);
        this.mapRegionsList.appendChild(card);
      }
    }
    openMap() {
      this.renderMapModal();
      this.mapOverlay.classList.remove("hidden");
      this.setModalOpen(true);
    }
    showToast(message, kind) {
      this.feedbackToast.textContent = message;
      this.feedbackToast.style.borderColor = kind === "warn" ? "#fb7185" : kind === "good" ? "#34d399" : "#fbbf24";
      this.feedbackToast.classList.remove("hidden");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.feedbackToast.classList.add("hidden");
      }, 3400);
    }
  };

  // src/main.ts
  var saveData = structuredClone(DEFAULT_SAVE);
  var currentScreen = "title";
  var workbenchScene = null;
  var hud = null;
  var phaserGame = null;
  function buildRuntimeState() {
    const snap = workbenchScene?.getRuntimeSnapshot() ?? {
      missionIndex: saveData.currentMissionIndex,
      missionId: MISSIONS[saveData.currentMissionIndex]?.id ?? MISSIONS[0].id,
      regionId: MISSIONS[saveData.currentMissionIndex]?.regionId ?? "studio",
      movesLeft: 5,
      placedCount: 0,
      totalSlots: 2,
      mascotX: 0,
      mascotY: 0
    };
    return {
      screen: currentScreen,
      score: saveData.highScore,
      lives: snap.movesLeft,
      linguisticPoints: saveData.linguisticPoints,
      missionIndex: snap.missionIndex,
      missionId: snap.missionId,
      regionId: snap.regionId,
      movesLeft: snap.movesLeft,
      placedCount: snap.placedCount,
      totalSlots: snap.totalSlots,
      wizardOpen: hud?.isWizardOpen() ?? false,
      player: {
        x: snap.mascotX,
        y: snap.mascotY,
        completedMissions: saveData.completedMissionIds.length
      }
    };
  }
  function syncWindowGame() {
    if (window.game) {
      window.game.state = buildRuntimeState();
    }
  }
  function handleMissionWon(mission, movesLeft) {
    const isFirstClear = !saveData.completedMissionIds.includes(mission.id);
    const bonusLP = Math.max(5, movesLeft * 5);
    const rewardLP = isFirstClear ? mission.rewardLP : 0;
    if (isFirstClear) {
      saveData.completedMissionIds.push(mission.id);
    }
    saveData.linguisticPoints += rewardLP + bonusLP;
    saveData.totalSolved += 1;
    saveData.highScore = Math.max(
      saveData.highScore,
      saveData.completedMissionIds.length * 100 + saveData.linguisticPoints
    );
    saveData.currentMissionIndex = Math.min(MISSIONS.length - 1, mission.index + 1);
    void persistSave(saveData);
    syncWindowGame();
    return { rewardLP, bonusLP, isFirstClear };
  }
  function startMissionWithWizard(index) {
    const safeIdx = Math.max(0, Math.min(MISSIONS.length - 1, index));
    saveData.currentMissionIndex = safeIdx;
    currentScreen = "playing";
    workbenchScene?.loadMission(safeIdx);
    workbenchScene?.setInputLocked(false);
    const mission = MISSIONS[safeIdx];
    if (mission.wizardId && !saveData.seenWizardIds.includes(mission.wizardId)) {
      const wiz = WIZARDS[mission.wizardId];
      if (wiz && hud) {
        saveData.seenWizardIds.push(mission.wizardId);
        void persistSave(saveData);
        hud.showWizard(wiz);
      }
    }
    syncWindowGame();
  }
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200))
      ]);
    }
    saveData = await hydrateSave(MISSIONS.length - 1);
    setupAutoSave(() => saveData);
    workbenchScene = new WorkbenchScene();
    workbenchScene.bindProgression(handleMissionWon);
    hud = new HudController(
      () => saveData,
      (noteId, cost) => {
        if (saveData.linguisticPoints < cost) return false;
        if (!saveData.unlockedNoteIds.includes(noteId)) {
          saveData.linguisticPoints -= cost;
          saveData.unlockedNoteIds.push(noteId);
          void persistSave(saveData);
          syncWindowGame();
        }
        return true;
      },
      (open) => {
        workbenchScene?.setInputLocked(open);
        syncWindowGame();
      }
    );
    gameBus.on("ui:startGame", () => {
      const startIdx = saveData.completedMissionIds.length === 0 ? 0 : saveData.currentMissionIndex;
      startMissionWithWizard(startIdx);
    });
    gameBus.on("ui:selectMission", (idx) => {
      startMissionWithWizard(idx);
    });
    gameBus.on("ui:retryMission", () => {
      currentScreen = "playing";
      const cur = workbenchScene?.getRuntimeSnapshot().missionIndex ?? 0;
      workbenchScene?.loadMission(cur);
      workbenchScene?.setInputLocked(false);
      syncWindowGame();
    });
    gameBus.on("ui:nextMission", () => {
      const cur = workbenchScene?.getRuntimeSnapshot().missionIndex ?? 0;
      if (cur < MISSIONS.length - 1) {
        startMissionWithWizard(cur + 1);
      } else {
        hud?.openMap();
      }
    });
    gameBus.on("ui:requestHint", () => {
      const cost = 10;
      if (saveData.linguisticPoints < cost) {
        sound.play("error");
        gameBus.emit("scene:feedback", {
          message: "Need 10 LP for a smart hint\u2014check your free Starter Guide in Field Notes!",
          kind: "warn"
        });
        return;
      }
      if (workbenchScene?.giveSmartHint()) {
        saveData.linguisticPoints -= cost;
        void persistSave(saveData);
        hud?.refreshCounters();
        syncWindowGame();
      }
    });
    gameBus.on("scene:outOfMoves", () => {
      currentScreen = "gameover";
      syncWindowGame();
    });
    gameBus.on("state:changed", () => {
      syncWindowGame();
    });
    window.game = {
      state: buildRuntimeState(),
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          workbenchScene?.update(performance.now(), 16.6667);
        }
        syncWindowGame();
      },
      pause() {
        if (phaserGame?.scene.isActive("WorkbenchScene")) {
          phaserGame.scene.pause("WorkbenchScene");
        }
      },
      resume() {
        if (phaserGame?.scene.isPaused("WorkbenchScene")) {
          phaserGame.scene.resume("WorkbenchScene");
        }
      },
      startMission(index) {
        document.getElementById("title-overlay")?.classList.add("hidden");
        document.getElementById("hud-top")?.classList.remove("hidden");
        document.getElementById("mission-header-wrap")?.classList.remove("hidden");
        startMissionWithWizard(index);
      },
      solveCurrentForTest() {
        workbenchScene?.solveCurrentForTest();
      }
    };
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#1d3540",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        antialias: true
      },
      scene: [workbenchScene]
    };
    phaserGame = new import_phaser2.default.Game(config);
    phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWp2UFJFNy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvZGF0YS9jdXJyaWN1bHVtLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2V2ZW50cy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIiwgIi4uL3NyYy9zY2VuZXMvV29ya2JlbmNoU2NlbmUudHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IE1JU1NJT05TLCBXSVpBUkRTIH0gZnJvbSAnLi9kYXRhL2N1cnJpY3VsdW0nO1xuaW1wb3J0IHsgZ2FtZUJ1cyB9IGZyb20gJy4vZXZlbnRzJztcbmltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBERUZBVUxUX1NBVkUsIGh5ZHJhdGVTYXZlLCBwZXJzaXN0U2F2ZSwgc2V0dXBBdXRvU2F2ZSB9IGZyb20gJy4vc3RvcmFnZSc7XG5pbXBvcnQgeyBXb3JrYmVuY2hTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1dvcmtiZW5jaFNjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuaW1wb3J0IHsgR2FtZVJ1bnRpbWVTdGF0ZSwgTWlzc2lvbkRlZiwgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxubGV0IHNhdmVEYXRhOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xubGV0IGN1cnJlbnRTY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbmxldCB3b3JrYmVuY2hTY2VuZTogV29ya2JlbmNoU2NlbmUgfCBudWxsID0gbnVsbDtcbmxldCBodWQ6IEh1ZENvbnRyb2xsZXIgfCBudWxsID0gbnVsbDtcbmxldCBwaGFzZXJHYW1lOiBQaGFzZXIuR2FtZSB8IG51bGwgPSBudWxsO1xuXG5mdW5jdGlvbiBidWlsZFJ1bnRpbWVTdGF0ZSgpOiBHYW1lUnVudGltZVN0YXRlIHtcbiAgY29uc3Qgc25hcCA9IHdvcmtiZW5jaFNjZW5lPy5nZXRSdW50aW1lU25hcHNob3QoKSA/PyB7XG4gICAgbWlzc2lvbkluZGV4OiBzYXZlRGF0YS5jdXJyZW50TWlzc2lvbkluZGV4LFxuICAgIG1pc3Npb25JZDogTUlTU0lPTlNbc2F2ZURhdGEuY3VycmVudE1pc3Npb25JbmRleF0/LmlkID8/IE1JU1NJT05TWzBdLmlkLFxuICAgIHJlZ2lvbklkOiBNSVNTSU9OU1tzYXZlRGF0YS5jdXJyZW50TWlzc2lvbkluZGV4XT8ucmVnaW9uSWQgPz8gJ3N0dWRpbycsXG4gICAgbW92ZXNMZWZ0OiA1LFxuICAgIHBsYWNlZENvdW50OiAwLFxuICAgIHRvdGFsU2xvdHM6IDIsXG4gICAgbWFzY290WDogMCxcbiAgICBtYXNjb3RZOiAwLFxuICB9O1xuICByZXR1cm4ge1xuICAgIHNjcmVlbjogY3VycmVudFNjcmVlbixcbiAgICBzY29yZTogc2F2ZURhdGEuaGlnaFNjb3JlLFxuICAgIGxpdmVzOiBzbmFwLm1vdmVzTGVmdCxcbiAgICBsaW5ndWlzdGljUG9pbnRzOiBzYXZlRGF0YS5saW5ndWlzdGljUG9pbnRzLFxuICAgIG1pc3Npb25JbmRleDogc25hcC5taXNzaW9uSW5kZXgsXG4gICAgbWlzc2lvbklkOiBzbmFwLm1pc3Npb25JZCxcbiAgICByZWdpb25JZDogc25hcC5yZWdpb25JZCxcbiAgICBtb3Zlc0xlZnQ6IHNuYXAubW92ZXNMZWZ0LFxuICAgIHBsYWNlZENvdW50OiBzbmFwLnBsYWNlZENvdW50LFxuICAgIHRvdGFsU2xvdHM6IHNuYXAudG90YWxTbG90cyxcbiAgICB3aXphcmRPcGVuOiBodWQ/LmlzV2l6YXJkT3BlbigpID8/IGZhbHNlLFxuICAgIHBsYXllcjoge1xuICAgICAgeDogc25hcC5tYXNjb3RYLFxuICAgICAgeTogc25hcC5tYXNjb3RZLFxuICAgICAgY29tcGxldGVkTWlzc2lvbnM6IHNhdmVEYXRhLmNvbXBsZXRlZE1pc3Npb25JZHMubGVuZ3RoLFxuICAgIH0sXG4gIH07XG59XG5cbmZ1bmN0aW9uIHN5bmNXaW5kb3dHYW1lKCk6IHZvaWQge1xuICBpZiAod2luZG93LmdhbWUpIHtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IGJ1aWxkUnVudGltZVN0YXRlKCk7XG4gIH1cbn1cblxuZnVuY3Rpb24gaGFuZGxlTWlzc2lvbldvbihcbiAgbWlzc2lvbjogTWlzc2lvbkRlZixcbiAgbW92ZXNMZWZ0OiBudW1iZXIsXG4pOiB7IHJld2FyZExQOiBudW1iZXI7IGJvbnVzTFA6IG51bWJlcjsgaXNGaXJzdENsZWFyOiBib29sZWFuIH0ge1xuICBjb25zdCBpc0ZpcnN0Q2xlYXIgPSAhc2F2ZURhdGEuY29tcGxldGVkTWlzc2lvbklkcy5pbmNsdWRlcyhtaXNzaW9uLmlkKTtcbiAgY29uc3QgYm9udXNMUCA9IE1hdGgubWF4KDUsIG1vdmVzTGVmdCAqIDUpO1xuICBjb25zdCByZXdhcmRMUCA9IGlzRmlyc3RDbGVhciA/IG1pc3Npb24ucmV3YXJkTFAgOiAwO1xuXG4gIGlmIChpc0ZpcnN0Q2xlYXIpIHtcbiAgICBzYXZlRGF0YS5jb21wbGV0ZWRNaXNzaW9uSWRzLnB1c2gobWlzc2lvbi5pZCk7XG4gIH1cbiAgc2F2ZURhdGEubGluZ3Vpc3RpY1BvaW50cyArPSByZXdhcmRMUCArIGJvbnVzTFA7XG4gIHNhdmVEYXRhLnRvdGFsU29sdmVkICs9IDE7XG4gIHNhdmVEYXRhLmhpZ2hTY29yZSA9IE1hdGgubWF4KFxuICAgIHNhdmVEYXRhLmhpZ2hTY29yZSxcbiAgICBzYXZlRGF0YS5jb21wbGV0ZWRNaXNzaW9uSWRzLmxlbmd0aCAqIDEwMCArIHNhdmVEYXRhLmxpbmd1aXN0aWNQb2ludHMsXG4gICk7XG4gIHNhdmVEYXRhLmN1cnJlbnRNaXNzaW9uSW5kZXggPSBNYXRoLm1pbihNSVNTSU9OUy5sZW5ndGggLSAxLCBtaXNzaW9uLmluZGV4ICsgMSk7XG5cbiAgdm9pZCBwZXJzaXN0U2F2ZShzYXZlRGF0YSk7XG4gIHN5bmNXaW5kb3dHYW1lKCk7XG4gIHJldHVybiB7IHJld2FyZExQLCBib251c0xQLCBpc0ZpcnN0Q2xlYXIgfTtcbn1cblxuZnVuY3Rpb24gc3RhcnRNaXNzaW9uV2l0aFdpemFyZChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gIGNvbnN0IHNhZmVJZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihNSVNTSU9OUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICBzYXZlRGF0YS5jdXJyZW50TWlzc2lvbkluZGV4ID0gc2FmZUlkeDtcbiAgY3VycmVudFNjcmVlbiA9ICdwbGF5aW5nJztcbiAgd29ya2JlbmNoU2NlbmU/LmxvYWRNaXNzaW9uKHNhZmVJZHgpO1xuICB3b3JrYmVuY2hTY2VuZT8uc2V0SW5wdXRMb2NrZWQoZmFsc2UpO1xuXG4gIGNvbnN0IG1pc3Npb24gPSBNSVNTSU9OU1tzYWZlSWR4XTtcbiAgaWYgKG1pc3Npb24ud2l6YXJkSWQgJiYgIXNhdmVEYXRhLnNlZW5XaXphcmRJZHMuaW5jbHVkZXMobWlzc2lvbi53aXphcmRJZCkpIHtcbiAgICBjb25zdCB3aXogPSBXSVpBUkRTW21pc3Npb24ud2l6YXJkSWRdO1xuICAgIGlmICh3aXogJiYgaHVkKSB7XG4gICAgICBzYXZlRGF0YS5zZWVuV2l6YXJkSWRzLnB1c2gobWlzc2lvbi53aXphcmRJZCk7XG4gICAgICB2b2lkIHBlcnNpc3RTYXZlKHNhdmVEYXRhKTtcbiAgICAgIGh1ZC5zaG93V2l6YXJkKHdpeik7XG4gICAgfVxuICB9XG4gIHN5bmNXaW5kb3dHYW1lKCk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgYnJpZWZseSBmb3Igb2ZmbGluZSBAZm9udC1mYWNlIHR5cG9ncmFwaHkgc28gY2FudmFzIHRleHQgcmVuZGVycyB3aXRoIGN1c3RvbSBmb250c1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gd2luZG93LnNldFRpbWVvdXQocmVzb2x2ZSwgMTIwMCkpLFxuICAgIF0pO1xuICB9XG5cbiAgc2F2ZURhdGEgPSBhd2FpdCBoeWRyYXRlU2F2ZShNSVNTSU9OUy5sZW5ndGggLSAxKTtcbiAgc2V0dXBBdXRvU2F2ZSgoKSA9PiBzYXZlRGF0YSk7XG5cbiAgd29ya2JlbmNoU2NlbmUgPSBuZXcgV29ya2JlbmNoU2NlbmUoKTtcbiAgd29ya2JlbmNoU2NlbmUuYmluZFByb2dyZXNzaW9uKGhhbmRsZU1pc3Npb25Xb24pO1xuXG4gIGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKFxuICAgICgpID0+IHNhdmVEYXRhLFxuICAgIChub3RlSWQsIGNvc3QpID0+IHtcbiAgICAgIGlmIChzYXZlRGF0YS5saW5ndWlzdGljUG9pbnRzIDwgY29zdCkgcmV0dXJuIGZhbHNlO1xuICAgICAgaWYgKCFzYXZlRGF0YS51bmxvY2tlZE5vdGVJZHMuaW5jbHVkZXMobm90ZUlkKSkge1xuICAgICAgICBzYXZlRGF0YS5saW5ndWlzdGljUG9pbnRzIC09IGNvc3Q7XG4gICAgICAgIHNhdmVEYXRhLnVubG9ja2VkTm90ZUlkcy5wdXNoKG5vdGVJZCk7XG4gICAgICAgIHZvaWQgcGVyc2lzdFNhdmUoc2F2ZURhdGEpO1xuICAgICAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfSxcbiAgICAob3BlbikgPT4ge1xuICAgICAgd29ya2JlbmNoU2NlbmU/LnNldElucHV0TG9ja2VkKG9wZW4pO1xuICAgICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICB9LFxuICApO1xuXG4gIC8vIFdpcmUgVUkgLT4gU2NlbmUgZXZlbnRzXG4gIGdhbWVCdXMub24oJ3VpOnN0YXJ0R2FtZScsICgpID0+IHtcbiAgICBjb25zdCBzdGFydElkeCA9XG4gICAgICBzYXZlRGF0YS5jb21wbGV0ZWRNaXNzaW9uSWRzLmxlbmd0aCA9PT0gMCA/IDAgOiBzYXZlRGF0YS5jdXJyZW50TWlzc2lvbkluZGV4O1xuICAgIHN0YXJ0TWlzc2lvbldpdGhXaXphcmQoc3RhcnRJZHgpO1xuICB9KTtcblxuICBnYW1lQnVzLm9uKCd1aTpzZWxlY3RNaXNzaW9uJywgKGlkeCkgPT4ge1xuICAgIHN0YXJ0TWlzc2lvbldpdGhXaXphcmQoaWR4KTtcbiAgfSk7XG5cbiAgZ2FtZUJ1cy5vbigndWk6cmV0cnlNaXNzaW9uJywgKCkgPT4ge1xuICAgIGN1cnJlbnRTY3JlZW4gPSAncGxheWluZyc7XG4gICAgY29uc3QgY3VyID0gd29ya2JlbmNoU2NlbmU/LmdldFJ1bnRpbWVTbmFwc2hvdCgpLm1pc3Npb25JbmRleCA/PyAwO1xuICAgIHdvcmtiZW5jaFNjZW5lPy5sb2FkTWlzc2lvbihjdXIpO1xuICAgIHdvcmtiZW5jaFNjZW5lPy5zZXRJbnB1dExvY2tlZChmYWxzZSk7XG4gICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgfSk7XG5cbiAgZ2FtZUJ1cy5vbigndWk6bmV4dE1pc3Npb24nLCAoKSA9PiB7XG4gICAgY29uc3QgY3VyID0gd29ya2JlbmNoU2NlbmU/LmdldFJ1bnRpbWVTbmFwc2hvdCgpLm1pc3Npb25JbmRleCA/PyAwO1xuICAgIGlmIChjdXIgPCBNSVNTSU9OUy5sZW5ndGggLSAxKSB7XG4gICAgICBzdGFydE1pc3Npb25XaXRoV2l6YXJkKGN1ciArIDEpO1xuICAgIH0gZWxzZSB7XG4gICAgICBodWQ/Lm9wZW5NYXAoKTtcbiAgICB9XG4gIH0pO1xuXG4gIGdhbWVCdXMub24oJ3VpOnJlcXVlc3RIaW50JywgKCkgPT4ge1xuICAgIGNvbnN0IGNvc3QgPSAxMDtcbiAgICBpZiAoc2F2ZURhdGEubGluZ3Vpc3RpY1BvaW50cyA8IGNvc3QpIHtcbiAgICAgIHNvdW5kLnBsYXkoJ2Vycm9yJyk7XG4gICAgICBnYW1lQnVzLmVtaXQoJ3NjZW5lOmZlZWRiYWNrJywge1xuICAgICAgICBtZXNzYWdlOiAnTmVlZCAxMCBMUCBmb3IgYSBzbWFydCBoaW50XHUyMDE0Y2hlY2sgeW91ciBmcmVlIFN0YXJ0ZXIgR3VpZGUgaW4gRmllbGQgTm90ZXMhJyxcbiAgICAgICAga2luZDogJ3dhcm4nLFxuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh3b3JrYmVuY2hTY2VuZT8uZ2l2ZVNtYXJ0SGludCgpKSB7XG4gICAgICBzYXZlRGF0YS5saW5ndWlzdGljUG9pbnRzIC09IGNvc3Q7XG4gICAgICB2b2lkIHBlcnNpc3RTYXZlKHNhdmVEYXRhKTtcbiAgICAgIGh1ZD8ucmVmcmVzaENvdW50ZXJzKCk7XG4gICAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgIH1cbiAgfSk7XG5cbiAgZ2FtZUJ1cy5vbignc2NlbmU6b3V0T2ZNb3ZlcycsICgpID0+IHtcbiAgICBjdXJyZW50U2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICBzeW5jV2luZG93R2FtZSgpO1xuICB9KTtcblxuICBnYW1lQnVzLm9uKCdzdGF0ZTpjaGFuZ2VkJywgKCkgPT4ge1xuICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gIH0pO1xuXG4gIC8vIFJlZ2lzdGVyIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIHN0YXRlOiBidWlsZFJ1bnRpbWVTdGF0ZSgpLFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICB3b3JrYmVuY2hTY2VuZT8udXBkYXRlKHBlcmZvcm1hbmNlLm5vdygpLCAxNi42NjY3KTtcbiAgICAgIH1cbiAgICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGlmIChwaGFzZXJHYW1lPy5zY2VuZS5pc0FjdGl2ZSgnV29ya2JlbmNoU2NlbmUnKSkge1xuICAgICAgICBwaGFzZXJHYW1lLnNjZW5lLnBhdXNlKCdXb3JrYmVuY2hTY2VuZScpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgaWYgKHBoYXNlckdhbWU/LnNjZW5lLmlzUGF1c2VkKCdXb3JrYmVuY2hTY2VuZScpKSB7XG4gICAgICAgIHBoYXNlckdhbWUuc2NlbmUucmVzdW1lKCdXb3JrYmVuY2hTY2VuZScpO1xuICAgICAgfVxuICAgIH0sXG4gICAgc3RhcnRNaXNzaW9uKGluZGV4OiBudW1iZXIpIHtcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5Jyk/LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3AnKT8uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi1oZWFkZXItd3JhcCcpPy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHN0YXJ0TWlzc2lvbldpdGhXaXphcmQoaW5kZXgpO1xuICAgIH0sXG4gICAgc29sdmVDdXJyZW50Rm9yVGVzdCgpIHtcbiAgICAgIHdvcmtiZW5jaFNjZW5lPy5zb2x2ZUN1cnJlbnRGb3JUZXN0KCk7XG4gICAgfSxcbiAgfTtcblxuICAvLyBCb290IFBoYXNlciA0IHdpdGggcmVzcG9uc2l2ZSBmdWxsLXZpZXdwb3J0IFJFU0laRVxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1yb290JyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzFkMzU0MCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgfSxcbiAgICBzY2VuZTogW3dvcmtiZW5jaFNjZW5lXSxcbiAgfTtcblxuICBwaGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKGNvbmZpZyk7XG4gIHBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQge1xuICBGaWVsZE5vdGVFbnRyeSxcbiAgTWlzc2lvbkRlZixcbiAgTW9ycGhlbWVSb2xlLFxuICBSZWdpb25EZWYsXG4gIFJvbGVWaXN1YWwsXG4gIFdpemFyZERlZixcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgUk9MRV9WSVNVQUxTOiBSZWNvcmQ8TW9ycGhlbWVSb2xlLCBSb2xlVmlzdWFsPiA9IHtcbiAgcm9vdDoge1xuICAgIGxhYmVsOiAnUm9vdCcsXG4gICAgc2hvcnRMYWJlbDogJ1JPT1QnLFxuICAgIGZpbGxIZXg6IDB4ZjU5ZTBiLFxuICAgIGRhcmtIZXg6IDB4YjQ1MzA5LFxuICAgIGNzc0ZpbGw6ICcjZjU5ZTBiJyxcbiAgICBjc3NEYXJrOiAnI2I0NTMwOScsXG4gICAgZGVzY3JpcHRpb246ICdDb3JlIG1lYW5pbmcgYmxvY2sgKG9mdGVuIGEgZnJlZSBtb3JwaGVtZSB0aGF0IGNhbiBzdGFuZCBhbG9uZSkuJyxcbiAgfSxcbiAgdGVuc2U6IHtcbiAgICBsYWJlbDogJ1RlbnNlIC8gUHJlZml4JyxcbiAgICBzaG9ydExhYmVsOiAnVEVOU0UnLFxuICAgIGZpbGxIZXg6IDB4MGVhNWU5LFxuICAgIGRhcmtIZXg6IDB4MDM2OWExLFxuICAgIGNzc0ZpbGw6ICcjMGVhNWU5JyxcbiAgICBjc3NEYXJrOiAnIzAzNjlhMScsXG4gICAgZGVzY3JpcHRpb246ICdTaG93cyB3aGVuIGFuIGFjdGlvbiBoYXBwZW5zIChwYXN0L2Z1dHVyZSkgb3IgY2hhbmdlcyBtZWFuaW5nIHZpYSBwcmVmaXguJyxcbiAgfSxcbiAgcGx1cmFsOiB7XG4gICAgbGFiZWw6ICdQbHVyYWwgLyBOdW1iZXInLFxuICAgIHNob3J0TGFiZWw6ICdQTFVSQUwnLFxuICAgIGZpbGxIZXg6IDB4MTBiOTgxLFxuICAgIGRhcmtIZXg6IDB4MDQ3ODU3LFxuICAgIGNzc0ZpbGw6ICcjMTBiOTgxJyxcbiAgICBjc3NEYXJrOiAnIzA0Nzg1NycsXG4gICAgZGVzY3JpcHRpb246ICdNYXJrcyBxdWFudGl0eSAobW9yZSB0aGFuIG9uZSkgb3Igd2hvIGlzIGRvaW5nIHRoZSBhY3Rpb24gKHdlIC8gdGhleSkuJyxcbiAgfSxcbiAgcG9saXRlOiB7XG4gICAgbGFiZWw6ICdQb2xpdGUgLyBDYXNlJyxcbiAgICBzaG9ydExhYmVsOiAnUE9MSVRFJyxcbiAgICBmaWxsSGV4OiAweDhiNWNmNixcbiAgICBkYXJrSGV4OiAweDZkMjhkOSxcbiAgICBjc3NGaWxsOiAnIzhiNWNmNicsXG4gICAgY3NzRGFyazogJyM2ZDI4ZDknLFxuICAgIGRlc2NyaXB0aW9uOiAnQWRkcyByZXNwZWN0LCBzb2NpYWwgcG9saXRlbmVzcywgcG9zc2Vzc2lvbiwgb3IgbG9jYXRpb24gbnVhbmNlLicsXG4gIH0sXG4gIGhlbHBlcjoge1xuICAgIGxhYmVsOiAnSGVscGVyIFdvcmQnLFxuICAgIHNob3J0TGFiZWw6ICdIRUxQRVInLFxuICAgIGZpbGxIZXg6IDB4ZjQzZjVlLFxuICAgIGRhcmtIZXg6IDB4YmUxMjNjLFxuICAgIGNzc0ZpbGw6ICcjZjQzZjVlJyxcbiAgICBjc3NEYXJrOiAnI2JlMTIzYycsXG4gICAgZGVzY3JpcHRpb246ICdTdGFuZGFsb25lIGZyZWUgd29yZCB1c2VkIGJ5IElzb2xhdGluZyBsYW5ndWFnZXMgaW5zdGVhZCBvZiBnbHVlZCBlbmRpbmdzLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgUkVHSU9OUzogUmVnaW9uRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ3N0dWRpbycsXG4gICAgbmFtZTogJ1N0YXJ0ZXIgV29ya2JlbmNoJyxcbiAgICBzdWJ0aXRsZTogJ0ZyZWUgdnMuIEJvdW5kIE1vcnBoZW1lcyAmIEFmZml4ZXMnLFxuICAgIHR5cG9sb2d5OiAnaW50cm8nLFxuICAgIGJnS2V5OiAnc3R1ZGlvX2JnJyxcbiAgICB1bmxvY2tSZXF1aXJlbWVudENvdW50OiAwLFxuICB9LFxuICB7XG4gICAgaWQ6ICd2YWxsZXknLFxuICAgIG5hbWU6ICdJc29sYXRpbmcgVmFsbGV5JyxcbiAgICBzdWJ0aXRsZTogJ1NlcGFyYXRlIEhlbHBlciBXb3JkcyAoTWFuZGFyaW4gJiBWaWV0bmFtZXNlLXN0eWxlKScsXG4gICAgdHlwb2xvZ3k6ICdpc29sYXRpbmcnLFxuICAgIGJnS2V5OiAndmFsbGV5X2JnJyxcbiAgICB1bmxvY2tSZXF1aXJlbWVudENvdW50OiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcmNoaXBlbGFnbycsXG4gICAgbmFtZTogJ0FnZ2x1dGluYXRpdmUgQXJjaGlwZWxhZ28nLFxuICAgIHN1YnRpdGxlOiAnV29yZC1MZWdvIEJlYWQgQ2hhaW5zIChUdXJraXNoLCBTd2FoaWxpICYgSmFwYW5lc2Utc3R5bGUpJyxcbiAgICB0eXBvbG9neTogJ2FnZ2x1dGluYXRpdmUnLFxuICAgIGJnS2V5OiAnYXJjaGlwZWxhZ29fYmcnLFxuICAgIHVubG9ja1JlcXVpcmVtZW50Q291bnQ6IDYsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgV0laQVJEUzogUmVjb3JkPHN0cmluZywgV2l6YXJkRGVmPiA9IHtcbiAgZnJlZV92c19ib3VuZDoge1xuICAgIGlkOiAnZnJlZV92c19ib3VuZCcsXG4gICAgYmFkZ2U6ICdUVVRPUklBTCBcdTIwMjIgQkFTSUNTJyxcbiAgICB0eXBvbG9neTogJ2ludHJvJyxcbiAgICB0aXRsZTogJ0ZyZWUgdnMuIEJvdW5kIE1vcnBoZW1lcycsXG4gICAgYm9keTogJ0EgbW9ycGhlbWUgaXMgdGhlIHNtYWxsZXN0IHB1enpsZSBwaWVjZSBvZiBtZWFuaW5nIGluIGEgbGFuZ3VhZ2UhIEEgRlJFRSBtb3JwaGVtZSAobGlrZSBcImNhdFwiKSBjYW4gc3RhbmQgYWxvbmUgYXMgYSB3aG9sZSB3b3JkLiBBIEJPVU5EIG1vcnBoZW1lIChsaWtlIFwiLXNcIiBmb3IgcGx1cmFsKSBtdXN0IHNuYXAgb250byBhIHJvb3QgbGlrZSBhIExlZ28gYnJpY2suJyxcbiAgICBleGFtcGxlTGluZTogJ2NhdCAgKyAgLXMgIFx1MjE5MiAgY2F0cyAgICBbQ0FULVBMXScsXG4gICAgZXhhbXBsZU5vdGU6ICdUaXA6IERyYWcgYSB0aWxlIG9udG8gYSBnbG93aW5nIHNsb3RcdTIwMTRvciBzaW1wbHkgdGFwIGEgdGlsZSB0byBzbmFwIGl0IGludG8gcGxhY2UhJyxcbiAgfSxcbiAgcHJlZml4X3ZzX3N1ZmZpeDoge1xuICAgIGlkOiAncHJlZml4X3ZzX3N1ZmZpeCcsXG4gICAgYmFkZ2U6ICdORVcgUlVMRSBcdTIwMjIgQUZGSVhFUycsXG4gICAgdHlwb2xvZ3k6ICdpbnRybycsXG4gICAgdGl0bGU6ICdQcmVmaXhlcyB2cy4gU3VmZml4ZXMnLFxuICAgIGJvZHk6ICdCb3VuZCBtb3JwaGVtZXMgaGF2ZSBhIGZhdm9yaXRlIHNpZGUhIEEgUFJFRklYICh3aXRoIGEgaHlwaGVuIGFmdGVyIGl0LCBsaWtlIFwidW4tXCIpIHNuYXBzIHRvIHRoZSBMRUZUIG9mIGEgcm9vdC4gQSBTVUZGSVggKGh5cGhlbiBiZWZvcmUgaXQsIGxpa2UgXCItZWRcIikgc25hcHMgdG8gdGhlIFJJR0hUIG9mIGEgcm9vdC4nLFxuICAgIGV4YW1wbGVMaW5lOiAndW4tICArICBoYXBweSAgXHUyMTkyICB1bmhhcHB5ICAgIFtORUctSEFQUFldJyxcbiAgICBleGFtcGxlTm90ZTogJ1dhdGNoIHRoZSBsaXR0bGUgaHlwaGVuIG9uIGVhY2ggdGlsZVx1MjAxNGl0IHNob3dzIHdoaWNoIHNpZGUgY29ubmVjdHMhJyxcbiAgfSxcbiAgaXNvbGF0aW5nX2ludHJvOiB7XG4gICAgaWQ6ICdpc29sYXRpbmdfaW50cm8nLFxuICAgIGJhZGdlOiAnTkVXIFRZUE9MT0dZIFx1MjAyMiBJU09MQVRJTkcnLFxuICAgIHR5cG9sb2d5OiAnaXNvbGF0aW5nJyxcbiAgICB0aXRsZTogJ1dlbGNvbWUgdG8gSXNvbGF0aW5nIFZhbGxleSEnLFxuICAgIGJvZHk6ICdOb3QgYWxsIGxhbmd1YWdlcyBnbHVlIGdyYW1tYXIgb250byByb290cyEgSVNPTEFUSU5HIGxhbmd1YWdlcyAobGlrZSBNYW5kYXJpbiBDaGluZXNlIGFuZCBWaWV0bmFtZXNlKSBrZWVwIHJvb3RzIHVuY2hhbmdlZCBhbmQgcGxhY2Ugc2VwYXJhdGUgRlJFRSBoZWxwZXIgd29yZHMgYmVzaWRlIHRoZW0uIE5vdGljZSB0aGUgc3BhY2VzIGJldHdlZW4gYnJhY2tldHMhJyxcbiAgICBleGFtcGxlTGluZTogJ2NoXHUwMTJCIChlYXQpICArICBsZSAoZG9uZSkgIFx1MjE5MiAgY2hcdTAxMkIgbGUgICAgW0VBVF0gW1BGVl0nLFxuICAgIGV4YW1wbGVOb3RlOiAnTm8gaHlwaGVucyBuZWVkZWQgaGVyZVx1MjAxNGVhY2ggdGlsZSBzaXRzIG9uIGl0cyBvd24gc3RlcHBpbmcgc3RvbmUhJyxcbiAgfSxcbiAgYWdnbHV0aW5hdGl2ZV9pbnRybzoge1xuICAgIGlkOiAnYWdnbHV0aW5hdGl2ZV9pbnRybycsXG4gICAgYmFkZ2U6ICdORVcgVFlQT0xPR1kgXHUyMDIyIEFHR0xVVElOQVRJVkUnLFxuICAgIHR5cG9sb2d5OiAnYWdnbHV0aW5hdGl2ZScsXG4gICAgdGl0bGU6ICdXZWxjb21lIHRvIEFnZ2x1dGluYXRpdmUgQXJjaGlwZWxhZ28hJyxcbiAgICBib2R5OiAnQUdHTFVUSU5BVElWRSBsYW5ndWFnZXMgKGxpa2UgVHVya2lzaCwgU3dhaGlsaSwgYW5kIEphcGFuZXNlKSBhcmUgbWFzdGVyIFdvcmQtTGVnbyBidWlsZGVycyEgVGhleSBzbmFwIGNsZWFuLCBvbmUtbWVhbmluZy1wZXItYmVhZCBhZmZpeGVzIGluIGEgbmVhdCBjaGFpbiBvbnRvIGEgc2luZ2xlIHJvb3RcdTIwMTRwYWNraW5nIGEgd2hvbGUgRW5nbGlzaCBwaHJhc2UgaW50byBPTkUgd29yZCEnLFxuICAgIGV4YW1wbGVMaW5lOiAnZXYgKyAtbGVyICsgLWRlICBcdTIxOTIgIGV2bGVyZGUgICAgW0hPVVNFLVBMLUxPQ10nLFxuICAgIGV4YW1wbGVOb3RlOiAnRWFjaCBiZWFkIGhhcyBleGFjdGx5IG9uZSBjbGVhciBqb2I6IHBsdXJhbCwgbG9jYXRpb24sIHRlbnNlLCBvciBwb2xpdGVuZXNzLicsXG4gIH0sXG4gIHBvbGl0ZW5lc3NfaW50cm86IHtcbiAgICBpZDogJ3BvbGl0ZW5lc3NfaW50cm8nLFxuICAgIGJhZGdlOiAnTkVXIFNZU1RFTSBcdTIwMjIgSE9OT1JJRklDUycsXG4gICAgdHlwb2xvZ3k6ICdhZ2dsdXRpbmF0aXZlJyxcbiAgICB0aXRsZTogJ1BvbGl0ZW5lc3MgJiBIb25vcmlmaWMgQmVhZHMnLFxuICAgIGJvZHk6ICdNYW55IHdvcmxkIGxhbmd1YWdlcyBidWlsZCByZXNwZWN0IHJpZ2h0IGludG8gdGhlIHZlcmIhIEluIEphcGFuZXNlLXN0eWxlIGNoYWlucywgYSB2aW9sZXQgUE9MSVRFTkVTUyBiZWFkIHNuYXBzIGNsZWFubHkgYmV0d2VlbiB0aGUgdmVyYiByb290IGFuZCB0aGUgcGFzdCB0ZW5zZSBiZWFkLicsXG4gICAgZXhhbXBsZUxpbmU6ICd0YWJlICsgLW1hc2hpICsgLXRhICBcdTIxOTIgIHRhYmVtYXNoaXRhICAgIFtFQVQtUE9MLVBBU1RdJyxcbiAgICBleGFtcGxlTm90ZTogJ09yZGVyIG1hdHRlcnM6IFJvb3QgXHUyMTkyIFBvbGl0ZW5lc3MgXHUyMTkyIFBhc3QgVGVuc2UhJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBGSUVMRF9OT1RFUzogRmllbGROb3RlRW50cnlbXSA9IFtcbiAge1xuICAgIGlkOiAnbm90ZV9mcmVlX2JvdW5kJyxcbiAgICB0aXRsZTogJ0ZyZWUgdnMuIEJvdW5kIE1vcnBoZW1lcycsXG4gICAgcm9sZU9yVGFnOiAnU1RBUlRFUiBHVUlERSAoRlJFRSknLFxuICAgIGNvc3RMUDogMCxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0ZyZWUgbW9ycGhlbWVzIChsaWtlIFwiY2F0XCIsIFwid2Fsa1wiLCBcImV2XCIpIHdvcmsgYXMgY29tcGxldGUgd29yZHMgYnkgdGhlbXNlbHZlcy4gQm91bmQgbW9ycGhlbWVzIChsaWtlIFwiLXNcIiwgXCItZWRcIiwgXCJ1bi1cIiwgXCItbGVyXCIpIGFsd2F5cyBuZWVkIGEgcm9vdCB0byBhdHRhY2ggdG8uJyxcbiAgICBnbG9zc0V4YW1wbGU6ICdbQ0FULVBMXSA9IGNhdCArIC1zIChib3VuZCBzdWZmaXgpJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbm90ZV9sZWlwemlnJyxcbiAgICB0aXRsZTogJ1JlYWRpbmcgTGVpcHppZyBHbG9zcyBCcmFja2V0cycsXG4gICAgcm9sZU9yVGFnOiAnRklFTERXT1JLIFRPT0wnLFxuICAgIGNvc3RMUDogMTUsXG4gICAgc3VtbWFyeTpcbiAgICAgICdMaW5ndWlzdHMgdXNlIENBUElUQUwgdGFncyBpbiBicmFja2V0cyB0byBjb21wYXJlIGxhbmd1YWdlcyBmYWlybHkuIEEgaHlwaGVuICgtKSBtZWFucyBwaWVjZXMgYXJlIGdsdWVkIGludG8gT05FIHdvcmQ7IGEgc3BhY2UgbWVhbnMgc2VwYXJhdGUgd29yZHMhJyxcbiAgICBnbG9zc0V4YW1wbGU6ICdbSE9VU0UtUEwtTE9DXSA9IDEgZ2x1ZWQgd29yZCAgfCAgW0VBVF0gW1BGVl0gPSAyIHNlcGFyYXRlIHdvcmRzJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbm90ZV9pc29sYXRpbmcnLFxuICAgIHRpdGxlOiAnSXNvbGF0aW5nIExhbmd1YWdlIFJ1bGVzJyxcbiAgICByb2xlT3JUYWc6ICdJU09MQVRJTkcgVkFMTEVZJyxcbiAgICBjb3N0TFA6IDE1LFxuICAgIHN1bW1hcnk6XG4gICAgICAnTGFuZ3VhZ2VzIGxpa2UgTWFuZGFyaW4gYW5kIFZpZXRuYW1lc2UgcmFyZWx5IGNoYW5nZSB3b3JkIGVuZGluZ3MuIEluc3RlYWQsIGNvcmFsIEhlbHBlciBXb3JkcyBleHByZXNzIGNvbXBsZXRlZCBhY3Rpb24gKFBGViksIHBsdXJhbCAoUEwpLCBmdXR1cmUgKEZVVCksIG9yIHBvbGl0ZW5lc3MgKFBPTCkuJyxcbiAgICBnbG9zc0V4YW1wbGU6ICdzXHUxRUJEIChGVVQpICsgXHUwMTExaSAoVFJBVkVMKSArIFx1MUVBMSAoUE9MKSBcdTIxOTIgW0ZVVF0gW1RSQVZFTF0gW1BPTF0nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdub3RlX2FnZ2x1dGluYXRpdmUnLFxuICAgIHRpdGxlOiAnQWdnbHV0aW5hdGl2ZSBCZWFkIENoYWlucycsXG4gICAgcm9sZU9yVGFnOiAnQVJDSElQRUxBR08nLFxuICAgIGNvc3RMUDogMTUsXG4gICAgc3VtbWFyeTpcbiAgICAgICdUdXJraXNoIGFuZCBKYXBhbmVzZSBtb3N0bHkgY2hhaW4gU1VGRklYRVMgdG8gdGhlIHJpZ2h0IG9mIGEgcm9vdCwgd2hpbGUgU3dhaGlsaSBjaGFpbnMgUFJFRklYRVMgdG8gdGhlIGxlZnQgb2YgYSB2ZXJiIHJvb3QgKFN1YmplY3QgXHUyMTkyIFRlbnNlIFx1MjE5MiBWZXJiKS4nLFxuICAgIGdsb3NzRXhhbXBsZTogJ1N3YWhpbGk6IHR1LSAoMVBMKSArIC1saS0gKFBBU1QpICsgc29tYSAoUkVBRCkgXHUyMTkyIHR1bGlzb21hJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbm90ZV9wb2xpdGVuZXNzJyxcbiAgICB0aXRsZTogJ1BvbGl0ZW5lc3MgJiBQb3NzZXNzaW9uIE9yZGVyJyxcbiAgICByb2xlT3JUYWc6ICdTVU1NSVQgU0VDUkVUJyxcbiAgICBjb3N0TFA6IDIwLFxuICAgIHN1bW1hcnk6XG4gICAgICAnSW4gbXVsdGktYmVhZCBjaGFpbnMsIGlubmVyIG1lYW5pbmdzIHNpdCBjbG9zZXIgdG8gdGhlIHJvb3Q6IGluIFR1cmtpc2gsIFBsdXJhbCBjb21lcyBiZWZvcmUgUG9zc2Vzc2lvbiwgYW5kIExvY2F0aW9uIGNvbWVzIGxhc3QgKFtST09ULVBMLVBPU1MtTE9DXSkuIEluIEphcGFuZXNlLCBQb2xpdGVuZXNzIHNpdHMgYmVmb3JlIFBhc3QgKFtST09ULVBPTC1QQVNUXSkuJyxcbiAgICBnbG9zc0V4YW1wbGU6ICdldi1sZXItaW1pei1kZSA9IGhvdXNlICsgcyArIG91ciArIGluIChcImluIG91ciBob3VzZXNcIiknLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IE1JU1NJT05TOiBNaXNzaW9uRGVmW10gPSBbXG4gIC8vIFJFR0lPTiAxOiBTVEFSVEVSIFdPUktCRU5DSFxuICB7XG4gICAgaWQ6ICdtMV9jYXRzJyxcbiAgICBpbmRleDogMCxcbiAgICByZWdpb25JZDogJ3N0dWRpbycsXG4gICAgdGl0bGU6ICdGaXJzdCBTbmFwOiBQbHVyYWxzJyxcbiAgICBsYW5ndWFnZVRhZzogJ0VuZ2xpc2ggV29ya2JlbmNoJyxcbiAgICB0eXBvbG9neTogJ2ludHJvJyxcbiAgICB0YXJnZXRFbmdsaXNoOiAnXCJ0aGUgY2F0c1wiIChtb3JlIHRoYW4gb25lIGNhdCknLFxuICAgIGpvaW5lcjogJy0nLFxuICAgIHNsb3RzOiBbXG4gICAgICB7IGdsb3NzOiAnQ0FUJywgcm9sZTogJ3Jvb3QnLCBhY2NlcHRlZFRpbGVJZDogJ3RfY2F0Jywgc2xvdEhpbnQ6ICdQbGFjZSB0aGUgYW1iZXIgUm9vdCAoY2F0KSBmaXJzdCEnIH0sXG4gICAgICB7IGdsb3NzOiAnUEwnLCByb2xlOiAncGx1cmFsJywgYWNjZXB0ZWRUaWxlSWQ6ICd0X3MnLCBzbG90SGludDogJ1NuYXAgdGhlIGdyZWVuIFBsdXJhbCBzdWZmaXggKC1zKSB0byB0aGUgcmlnaHQhJyB9LFxuICAgIF0sXG4gICAgdHJheVRpbGVzOiBbXG4gICAgICB7IGlkOiAndF9jYXQnLCBzdXJmYWNlOiAnY2F0JywgZ2xvc3M6ICdDQVQnLCByb2xlOiAncm9vdCcsIG1lYW5pbmc6ICdmZWxpbmUgYW5pbWFsJywgYm91bmQ6IGZhbHNlIH0sXG4gICAgICB7IGlkOiAndF9zJywgc3VyZmFjZTogJy1zJywgZ2xvc3M6ICdQTCcsIHJvbGU6ICdwbHVyYWwnLCBtZWFuaW5nOiAncGx1cmFsIChtb3JlIHRoYW4gMSknLCBib3VuZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3RfZWQnLCBzdXJmYWNlOiAnLWVkJywgZ2xvc3M6ICdQQVNUJywgcm9sZTogJ3RlbnNlJywgbWVhbmluZzogJ3Bhc3QgdGVuc2UnLCBib3VuZDogdHJ1ZSB9LFxuICAgIF0sXG4gICAgYnVkZ2V0OiA2LFxuICAgIHJld2FyZExQOiAyNSxcbiAgICByZWFsV29ybGROb3RlOiAnTmljZSB3b3JrISBcImNhdFwiIGlzIGEgZnJlZSBtb3JwaGVtZSBhbmQgXCItc1wiIGlzIGEgYm91bmQgaW5mbGVjdGlvbmFsIHN1ZmZpeCB0aGF0IGFkZHMgcGx1cmFsIG1lYW5pbmcgd2l0aG91dCBjaGFuZ2luZyB0aGUgd29yZFxcJ3MgcGFydCBvZiBzcGVlY2guJyxcbiAgICB0dXRvcmlhbFN0ZXBzOiBbXG4gICAgICB7IHRpbGVJZDogJ3RfY2F0Jywgc2xvdEluZGV4OiAwLCBwcm9tcHQ6ICdUdXRvcmlhbCBTdGVwIDE6IERyYWcgb3IgdGFwIHRoZSBGUkVFIHJvb3QgXCJjYXRcIiAoYW1iZXIpIGludG8gU2xvdCAxIScgfSxcbiAgICAgIHsgdGlsZUlkOiAndF9zJywgc2xvdEluZGV4OiAxLCBwcm9tcHQ6ICdUdXRvcmlhbCBTdGVwIDI6IE5vdyBzbmFwIHRoZSBCT1VORCBwbHVyYWwgc3VmZml4IFwiLXNcIiAoZ3JlZW4pIG9udG8gU2xvdCAyIScgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtMl93YWxrZWQnLFxuICAgIGluZGV4OiAxLFxuICAgIHJlZ2lvbklkOiAnc3R1ZGlvJyxcbiAgICB0aXRsZTogJ1Bhc3QgVGVuc2UgU3VmZml4JyxcbiAgICBsYW5ndWFnZVRhZzogJ0VuZ2xpc2ggV29ya2JlbmNoJyxcbiAgICB0eXBvbG9neTogJ2ludHJvJyxcbiAgICB0YXJnZXRFbmdsaXNoOiAnXCJ3YWxrZWRcIiAoYWN0aW9uIGluIHRoZSBwYXN0KScsXG4gICAgam9pbmVyOiAnLScsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgZ2xvc3M6ICdXQUxLJywgcm9sZTogJ3Jvb3QnLCBhY2NlcHRlZFRpbGVJZDogJ3Rfd2FsaycsIHNsb3RIaW50OiAnU3RhcnQgd2l0aCB0aGUgYW1iZXIgUm9vdCBcIndhbGtcIi4nIH0sXG4gICAgICB7IGdsb3NzOiAnUEFTVCcsIHJvbGU6ICd0ZW5zZScsIGFjY2VwdGVkVGlsZUlkOiAndF9lZCcsIHNsb3RIaW50OiAnQWRkIHRoZSBza3ktYmx1ZSBQYXN0IFRlbnNlIHN1ZmZpeCBcIi1lZFwiLicgfSxcbiAgICBdLFxuICAgIHRyYXlUaWxlczogW1xuICAgICAgeyBpZDogJ3Rfd2FsaycsIHN1cmZhY2U6ICd3YWxrJywgZ2xvc3M6ICdXQUxLJywgcm9sZTogJ3Jvb3QnLCBtZWFuaW5nOiAnbW92ZSBvbiBmb290JywgYm91bmQ6IGZhbHNlIH0sXG4gICAgICB7IGlkOiAndF9lZCcsIHN1cmZhY2U6ICctZWQnLCBnbG9zczogJ1BBU1QnLCByb2xlOiAndGVuc2UnLCBtZWFuaW5nOiAnaGFwcGVuZWQgZWFybGllcicsIGJvdW5kOiB0cnVlIH0sXG4gICAgICB7IGlkOiAndF9zJywgc3VyZmFjZTogJy1zJywgZ2xvc3M6ICdQTCcsIHJvbGU6ICdwbHVyYWwnLCBtZWFuaW5nOiAncGx1cmFsJywgYm91bmQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICd0X3VuJywgc3VyZmFjZTogJ3VuLScsIGdsb3NzOiAnTkVHJywgcm9sZTogJ3RlbnNlJywgbWVhbmluZzogJ25vdCAvIG9wcG9zaXRlJywgYm91bmQ6IHRydWUgfSxcbiAgICBdLFxuICAgIGJ1ZGdldDogNSxcbiAgICByZXdhcmRMUDogMjUsXG4gICAgd2l6YXJkSWQ6ICdmcmVlX3ZzX2JvdW5kJyxcbiAgICByZWFsV29ybGROb3RlOiAnSW5mbGVjdGlvbmFsIHN1ZmZpeGVzIGxpa2UgXCItZWRcIiBhZGp1c3QgZ3JhbW1hciAodGVuc2UpIHdoaWxlIGtlZXBpbmcgdGhlIGNvcmUgYWN0aW9uIG1lYW5pbmcgb2YgXCJ3YWxrXCIgaW50YWN0IScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ20zX3VuaGFwcHknLFxuICAgIGluZGV4OiAyLFxuICAgIHJlZ2lvbklkOiAnc3R1ZGlvJyxcbiAgICB0aXRsZTogJ1ByZWZpeCBQb3dlcicsXG4gICAgbGFuZ3VhZ2VUYWc6ICdFbmdsaXNoIFdvcmtiZW5jaCcsXG4gICAgdHlwb2xvZ3k6ICdpbnRybycsXG4gICAgdGFyZ2V0RW5nbGlzaDogJ1widW5oYXBweVwiIChub3QgaGFwcHkpJyxcbiAgICBqb2luZXI6ICctJyxcbiAgICBzbG90czogW1xuICAgICAgeyBnbG9zczogJ05FRycsIHJvbGU6ICd0ZW5zZScsIGFjY2VwdGVkVGlsZUlkOiAndF91bicsIHNsb3RIaW50OiAnUHJlZml4ZXMgc25hcCBvbiB0aGUgTEVGVCEgUGljayBcInVuLVwiLicgfSxcbiAgICAgIHsgZ2xvc3M6ICdIQVBQWScsIHJvbGU6ICdyb290JywgYWNjZXB0ZWRUaWxlSWQ6ICd0X2hhcHB5Jywgc2xvdEhpbnQ6ICdOb3cgcGxhY2UgdGhlIGFtYmVyIFJvb3QgXCJoYXBweVwiIG9uIHRoZSByaWdodC4nIH0sXG4gICAgXSxcbiAgICB0cmF5VGlsZXM6IFtcbiAgICAgIHsgaWQ6ICd0X2hhcHB5Jywgc3VyZmFjZTogJ2hhcHB5JywgZ2xvc3M6ICdIQVBQWScsIHJvbGU6ICdyb290JywgbWVhbmluZzogJ2pveWZ1bCcsIGJvdW5kOiBmYWxzZSB9LFxuICAgICAgeyBpZDogJ3RfdW4nLCBzdXJmYWNlOiAndW4tJywgZ2xvc3M6ICdORUcnLCByb2xlOiAndGVuc2UnLCBtZWFuaW5nOiAnbm90IC8gb3Bwb3NpdGUnLCBib3VuZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3RfZWQnLCBzdXJmYWNlOiAnLWVkJywgZ2xvc3M6ICdQQVNUJywgcm9sZTogJ3RlbnNlJywgbWVhbmluZzogJ3Bhc3QgdGVuc2UnLCBib3VuZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3RfcycsIHN1cmZhY2U6ICctcycsIGdsb3NzOiAnUEwnLCByb2xlOiAncGx1cmFsJywgbWVhbmluZzogJ3BsdXJhbCcsIGJvdW5kOiB0cnVlIH0sXG4gICAgXSxcbiAgICBidWRnZXQ6IDUsXG4gICAgcmV3YXJkTFA6IDMwLFxuICAgIHdpemFyZElkOiAncHJlZml4X3ZzX3N1ZmZpeCcsXG4gICAgcmVhbFdvcmxkTm90ZTogJ0Rlcml2YXRpb25hbCBwcmVmaXhlcyBsaWtlIFwidW4tXCIgZmxpcCBhIHJvb3RcXCdzIG1lYW5pbmchIFlvdSBoYXZlIG5vdyB1bmxvY2tlZCBJc29sYXRpbmcgVmFsbGV5IScsXG4gIH0sXG5cbiAgLy8gUkVHSU9OIDI6IElTT0xBVElORyBWQUxMRVlcbiAge1xuICAgIGlkOiAnbTRfbWFuZGFyaW5fYXRlJyxcbiAgICBpbmRleDogMyxcbiAgICByZWdpb25JZDogJ3ZhbGxleScsXG4gICAgdGl0bGU6ICdDb21wbGV0ZWQgQWN0aW9uIEhlbHBlcicsXG4gICAgbGFuZ3VhZ2VUYWc6ICdNYW5kYXJpbi1TdHlsZSBJc29sYXRpbmcnLFxuICAgIHR5cG9sb2d5OiAnaXNvbGF0aW5nJyxcbiAgICB0YXJnZXRFbmdsaXNoOiAnXCJhdGVcIiAoZWF0ICsgY29tcGxldGVkIGFjdGlvbiknLFxuICAgIGpvaW5lcjogJyAnLFxuICAgIHNsb3RzOiBbXG4gICAgICB7IGdsb3NzOiAnRUFUJywgcm9sZTogJ3Jvb3QnLCBhY2NlcHRlZFRpbGVJZDogJ3RfY2hpJywgc2xvdEhpbnQ6ICdQbGFjZSB0aGUgZnJlZSB2ZXJiIHJvb3QgXCJjaFx1MDEyQlwiIChlYXQpIGZpcnN0LicgfSxcbiAgICAgIHsgZ2xvc3M6ICdQRlYnLCByb2xlOiAnaGVscGVyJywgYWNjZXB0ZWRUaWxlSWQ6ICd0X2xlJywgc2xvdEhpbnQ6ICdQbGFjZSB0aGUgY29yYWwgSGVscGVyIFdvcmQgXCJsZVwiIChjb21wbGV0ZWQpIGJlc2lkZSBpdC4nIH0sXG4gICAgXSxcbiAgICB0cmF5VGlsZXM6IFtcbiAgICAgIHsgaWQ6ICd0X2NoaScsIHN1cmZhY2U6ICdjaFx1MDEyQicsIGdsb3NzOiAnRUFUJywgcm9sZTogJ3Jvb3QnLCBtZWFuaW5nOiAnZWF0JywgYm91bmQ6IGZhbHNlIH0sXG4gICAgICB7IGlkOiAndF9sZScsIHN1cmZhY2U6ICdsZScsIGdsb3NzOiAnUEZWJywgcm9sZTogJ2hlbHBlcicsIG1lYW5pbmc6ICdhY3Rpb24gY29tcGxldGVkJywgYm91bmQ6IGZhbHNlIH0sXG4gICAgICB7IGlkOiAndF9lZCcsIHN1cmZhY2U6ICctZWQnLCBnbG9zczogJ1BBU1QnLCByb2xlOiAndGVuc2UnLCBtZWFuaW5nOiAnZ2x1ZWQgc3VmZml4IChub3QgaXNvbGF0aW5nISknLCBib3VuZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3RfbWVuJywgc3VyZmFjZTogJ21lbicsIGdsb3NzOiAnUEwnLCByb2xlOiAncGx1cmFsJywgbWVhbmluZzogJ3BsdXJhbCBoZWxwZXInLCBib3VuZDogZmFsc2UgfSxcbiAgICBdLFxuICAgIGJ1ZGdldDogNSxcbiAgICByZXdhcmRMUDogMzAsXG4gICAgd2l6YXJkSWQ6ICdpc29sYXRpbmdfaW50cm8nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdJbiBNYW5kYXJpbiBDaGluZXNlLCBcImNoXHUwMTJCXCIgbmV2ZXIgY2hhbmdlcyBzcGVsbGluZyEgSW5zdGVhZCwgdGhlIHNlcGFyYXRlIGFzcGVjdCBoZWxwZXIgXCJsZVwiIHNob3dzIHRoZSBhY3Rpb24gaXMgY29tcGxldGVkLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ201X3ZpZXRfcGx1cmFsJyxcbiAgICBpbmRleDogNCxcbiAgICByZWdpb25JZDogJ3ZhbGxleScsXG4gICAgdGl0bGU6ICdTdGFuZGFsb25lIFBsdXJhbCBXb3JkJyxcbiAgICBsYW5ndWFnZVRhZzogJ1ZpZXRuYW1lc2UtU3R5bGUgSXNvbGF0aW5nJyxcbiAgICB0eXBvbG9neTogJ2lzb2xhdGluZycsXG4gICAgdGFyZ2V0RW5nbGlzaDogJ1widGhlIGZyaWVuZHNcIiAocGx1cmFsICsgZnJpZW5kKScsXG4gICAgam9pbmVyOiAnICcsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgZ2xvc3M6ICdQTCcsIHJvbGU6ICdwbHVyYWwnLCBhY2NlcHRlZFRpbGVJZDogJ3RfY2FjJywgc2xvdEhpbnQ6ICdJbiBWaWV0bmFtZXNlLCBwbHVyYWwgaGVscGVyIFwiY1x1MDBFMWNcIiBzdGFuZHMgQkVGT1JFIHRoZSBub3VuIScgfSxcbiAgICAgIHsgZ2xvc3M6ICdGUklFTkQnLCByb2xlOiAncm9vdCcsIGFjY2VwdGVkVGlsZUlkOiAndF9iYW4nLCBzbG90SGludDogJ1BsYWNlIHRoZSB1bmNoYW5nZWQgcm9vdCBcImJcdTFFQTFuXCIgKGZyaWVuZCkgc2Vjb25kLicgfSxcbiAgICBdLFxuICAgIHRyYXlUaWxlczogW1xuICAgICAgeyBpZDogJ3RfY2FjJywgc3VyZmFjZTogJ2NcdTAwRTFjJywgZ2xvc3M6ICdQTCcsIHJvbGU6ICdwbHVyYWwnLCBtZWFuaW5nOiAncGx1cmFsIG1hcmtlciB3b3JkJywgYm91bmQ6IGZhbHNlIH0sXG4gICAgICB7IGlkOiAndF9iYW4nLCBzdXJmYWNlOiAnYlx1MUVBMW4nLCBnbG9zczogJ0ZSSUVORCcsIHJvbGU6ICdyb290JywgbWVhbmluZzogJ2ZyaWVuZCcsIGJvdW5kOiBmYWxzZSB9LFxuICAgICAgeyBpZDogJ3RfcycsIHN1cmZhY2U6ICctcycsIGdsb3NzOiAnUEwnLCByb2xlOiAncGx1cmFsJywgbWVhbmluZzogJ2dsdWVkIHN1ZmZpeCcsIGJvdW5kOiB0cnVlIH0sXG4gICAgICB7IGlkOiAndF9zZScsIHN1cmZhY2U6ICdzXHUxRUJEJywgZ2xvc3M6ICdGVVQnLCByb2xlOiAnaGVscGVyJywgbWVhbmluZzogJ2Z1dHVyZSBoZWxwZXInLCBib3VuZDogZmFsc2UgfSxcbiAgICBdLFxuICAgIGJ1ZGdldDogNSxcbiAgICByZXdhcmRMUDogMzAsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1ZpZXRuYW1lc2UgaXMgYSBjbGFzc2ljIGlzb2xhdGluZyBsYW5ndWFnZTogXCJjXHUwMEUxYyBiXHUxRUExblwiIHVzZXMgYSBzdGFuZGFsb25lIHBsdXJhbCB3b3JkIGJlZm9yZSB0aGUgbm91biwgbGVhdmluZyBcImJcdTFFQTFuXCIgY29tcGxldGVseSB1bmNoYW5nZWQhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbTZfdmlldF9mdXR1cmVfcG9saXRlJyxcbiAgICBpbmRleDogNSxcbiAgICByZWdpb25JZDogJ3ZhbGxleScsXG4gICAgdGl0bGU6ICdUaHJlZS1Xb3JkIElzb2xhdGluZyBDaGFpbicsXG4gICAgbGFuZ3VhZ2VUYWc6ICdWaWV0bmFtZXNlLVN0eWxlIElzb2xhdGluZycsXG4gICAgdHlwb2xvZ3k6ICdpc29sYXRpbmcnLFxuICAgIHRhcmdldEVuZ2xpc2g6ICdcIndpbGwgZ28sIHBvbGl0ZWx5XCIgKGZ1dHVyZSArIGdvICsgcG9saXRlKScsXG4gICAgam9pbmVyOiAnICcsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgZ2xvc3M6ICdGVVQnLCByb2xlOiAnaGVscGVyJywgYWNjZXB0ZWRUaWxlSWQ6ICd0X3NlJywgc2xvdEhpbnQ6ICdTdGFydCB3aXRoIHRoZSBjb3JhbCBGdXR1cmUgaGVscGVyIFwic1x1MUVCRFwiLicgfSxcbiAgICAgIHsgZ2xvc3M6ICdHTycsIHJvbGU6ICdyb290JywgYWNjZXB0ZWRUaWxlSWQ6ICd0X2RpJywgc2xvdEhpbnQ6ICdQbGFjZSB0aGUgYW1iZXIgYWN0aW9uIHJvb3QgXCJcdTAxMTFpXCIgKGdvKSBpbiB0aGUgbWlkZGxlLicgfSxcbiAgICAgIHsgZ2xvc3M6ICdQT0wnLCByb2xlOiAncG9saXRlJywgYWNjZXB0ZWRUaWxlSWQ6ICd0X2EnLCBzbG90SGludDogJ0ZpbmlzaCB3aXRoIHRoZSB2aW9sZXQgcG9saXRlIHBhcnRpY2xlIFwiXHUxRUExXCIhJyB9LFxuICAgIF0sXG4gICAgdHJheVRpbGVzOiBbXG4gICAgICB7IGlkOiAndF9zZScsIHN1cmZhY2U6ICdzXHUxRUJEJywgZ2xvc3M6ICdGVVQnLCByb2xlOiAnaGVscGVyJywgbWVhbmluZzogJ3dpbGwgKGZ1dHVyZSknLCBib3VuZDogZmFsc2UgfSxcbiAgICAgIHsgaWQ6ICd0X2RpJywgc3VyZmFjZTogJ1x1MDExMWknLCBnbG9zczogJ0dPJywgcm9sZTogJ3Jvb3QnLCBtZWFuaW5nOiAnZ28gLyB0cmF2ZWwnLCBib3VuZDogZmFsc2UgfSxcbiAgICAgIHsgaWQ6ICd0X2EnLCBzdXJmYWNlOiAnXHUxRUExJywgZ2xvc3M6ICdQT0wnLCByb2xlOiAncG9saXRlJywgbWVhbmluZzogJ3BvbGl0ZSBwYXJ0aWNsZScsIGJvdW5kOiBmYWxzZSB9LFxuICAgICAgeyBpZDogJ3RfbGUnLCBzdXJmYWNlOiAnbGUnLCBnbG9zczogJ1BGVicsIHJvbGU6ICdoZWxwZXInLCBtZWFuaW5nOiAnY29tcGxldGVkJywgYm91bmQ6IGZhbHNlIH0sXG4gICAgICB7IGlkOiAndF9jYWMnLCBzdXJmYWNlOiAnY1x1MDBFMWMnLCBnbG9zczogJ1BMJywgcm9sZTogJ3BsdXJhbCcsIG1lYW5pbmc6ICdwbHVyYWwnLCBib3VuZDogZmFsc2UgfSxcbiAgICBdLFxuICAgIGJ1ZGdldDogNixcbiAgICByZXdhcmRMUDogMzUsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1RocmVlIG5lYXQgZnJlZSB3b3Jkc1x1MjAxNHNcdTFFQkQgXHUwMTExaSBcdTFFQTFcdTIwMTRjYXJyeSBmdXR1cmUgdGVuc2UsIHRoZSBhY3Rpb24sIGFuZCByZXNwZWN0IHdpdGhvdXQgZ2x1aW5nIGEgc2luZ2xlIGFmZml4ISBBZ2dsdXRpbmF0aXZlIEFyY2hpcGVsYWdvIGlzIG5vdyB1bmxvY2tlZCEnLFxuICB9LFxuXG4gIC8vIFJFR0lPTiAzOiBBR0dMVVRJTkFUSVZFIEFSQ0hJUEVMQUdPXG4gIHtcbiAgICBpZDogJ203X3R1cmtpc2hfaG91c2VzJyxcbiAgICBpbmRleDogNixcbiAgICByZWdpb25JZDogJ2FyY2hpcGVsYWdvJyxcbiAgICB0aXRsZTogJ1R1cmtpc2ggU3VmZml4IEJlYWRzJyxcbiAgICBsYW5ndWFnZVRhZzogJ1R1cmtpc2gtU3R5bGUgQWdnbHV0aW5hdGl2ZScsXG4gICAgdHlwb2xvZ3k6ICdhZ2dsdXRpbmF0aXZlJyxcbiAgICB0YXJnZXRFbmdsaXNoOiAnXCJpbiB0aGUgaG91c2VzXCIgKGhvdXNlICsgcGx1cmFsICsgaW4pJyxcbiAgICBqb2luZXI6ICctJyxcbiAgICBzbG90czogW1xuICAgICAgeyBnbG9zczogJ0hPVVNFJywgcm9sZTogJ3Jvb3QnLCBhY2NlcHRlZFRpbGVJZDogJ3RfZXYnLCBzbG90SGludDogJ1N0YXJ0IHdpdGggdGhlIGFtYmVyIHJvb3QgXCJldlwiIChob3VzZSkuJyB9LFxuICAgICAgeyBnbG9zczogJ1BMJywgcm9sZTogJ3BsdXJhbCcsIGFjY2VwdGVkVGlsZUlkOiAndF9sZXInLCBzbG90SGludDogJ1NuYXAgdGhlIGdyZWVuIHBsdXJhbCBiZWFkIFwiLWxlclwiIG5leHQuJyB9LFxuICAgICAgeyBnbG9zczogJ0xPQycsIHJvbGU6ICdwb2xpdGUnLCBhY2NlcHRlZFRpbGVJZDogJ3RfZGUnLCBzbG90SGludDogJ1NuYXAgdGhlIHZpb2xldCBsb2NhdGlvbiBiZWFkIFwiLWRlXCIgKGluL2F0KSBhdCB0aGUgZW5kIScgfSxcbiAgICBdLFxuICAgIHRyYXlUaWxlczogW1xuICAgICAgeyBpZDogJ3RfZXYnLCBzdXJmYWNlOiAnZXYnLCBnbG9zczogJ0hPVVNFJywgcm9sZTogJ3Jvb3QnLCBtZWFuaW5nOiAnaG91c2UnLCBib3VuZDogZmFsc2UgfSxcbiAgICAgIHsgaWQ6ICd0X2xlcicsIHN1cmZhY2U6ICctbGVyJywgZ2xvc3M6ICdQTCcsIHJvbGU6ICdwbHVyYWwnLCBtZWFuaW5nOiAncGx1cmFsICgtcyknLCBib3VuZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3RfZGUnLCBzdXJmYWNlOiAnLWRlJywgZ2xvc3M6ICdMT0MnLCByb2xlOiAncG9saXRlJywgbWVhbmluZzogJ2luIC8gYXQgKGxvY2F0aW9uKScsIGJvdW5kOiB0cnVlIH0sXG4gICAgICB7IGlkOiAndF9kaScsIHN1cmZhY2U6ICctZGknLCBnbG9zczogJ1BBU1QnLCByb2xlOiAndGVuc2UnLCBtZWFuaW5nOiAncGFzdCB0ZW5zZScsIGJvdW5kOiB0cnVlIH0sXG4gICAgICB7IGlkOiAndF9sZScsIHN1cmZhY2U6ICdsZScsIGdsb3NzOiAnUEZWJywgcm9sZTogJ2hlbHBlcicsIG1lYW5pbmc6ICdpc29sYXRpbmcgaGVscGVyJywgYm91bmQ6IGZhbHNlIH0sXG4gICAgXSxcbiAgICBidWRnZXQ6IDYsXG4gICAgcmV3YXJkTFA6IDM1LFxuICAgIHdpemFyZElkOiAnYWdnbHV0aW5hdGl2ZV9pbnRybycsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1R1cmtpc2ggcGFja3MgXCJpbiB0aGUgaG91c2VzXCIgaW50byBPTkUgY3Jpc3Agd29yZDogZXYtbGVyLWRlIChldmxlcmRlKS4gRXZlcnkgc2luZ2xlIHN1ZmZpeCBiZWFkIGhhcyBvbmUgY2xlYXIsIHRyYW5zcGFyZW50IGpvYiEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtOF9zd2FoaWxpX3ByZWZpeCcsXG4gICAgaW5kZXg6IDcsXG4gICAgcmVnaW9uSWQ6ICdhcmNoaXBlbGFnbycsXG4gICAgdGl0bGU6ICdTd2FoaWxpIFByZWZpeCBDaGFpbicsXG4gICAgbGFuZ3VhZ2VUYWc6ICdTd2FoaWxpLVN0eWxlIEFnZ2x1dGluYXRpdmUnLFxuICAgIHR5cG9sb2d5OiAnYWdnbHV0aW5hdGl2ZScsXG4gICAgdGFyZ2V0RW5nbGlzaDogJ1wid2UgcmVhZCAocGFzdClcIiAod2UgKyBwYXN0ICsgcmVhZCknLFxuICAgIGpvaW5lcjogJy0nLFxuICAgIHNsb3RzOiBbXG4gICAgICB7IGdsb3NzOiAnMVBMJywgcm9sZTogJ3BsdXJhbCcsIGFjY2VwdGVkVGlsZUlkOiAndF90dScsIHNsb3RIaW50OiAnU3dhaGlsaSBwdXRzIHRoZSBTdWJqZWN0IHByZWZpeCBcInR1LVwiICh3ZSkgRklSU1QhJyB9LFxuICAgICAgeyBnbG9zczogJ1BBU1QnLCByb2xlOiAndGVuc2UnLCBhY2NlcHRlZFRpbGVJZDogJ3RfbGknLCBzbG90SGludDogJ1NuYXAgdGhlIHNreS1ibHVlIFBhc3QgcHJlZml4IFwiLWxpLVwiIGluIHRoZSBtaWRkbGUhJyB9LFxuICAgICAgeyBnbG9zczogJ1JFQUQnLCByb2xlOiAncm9vdCcsIGFjY2VwdGVkVGlsZUlkOiAndF9zb21hJywgc2xvdEhpbnQ6ICdGaW5pc2ggd2l0aCB0aGUgYW1iZXIgdmVyYiByb290IFwic29tYVwiIChyZWFkKSEnIH0sXG4gICAgXSxcbiAgICB0cmF5VGlsZXM6IFtcbiAgICAgIHsgaWQ6ICd0X3R1Jywgc3VyZmFjZTogJ3R1LScsIGdsb3NzOiAnMVBMJywgcm9sZTogJ3BsdXJhbCcsIG1lYW5pbmc6ICd3ZSAoMXN0IHBsdXJhbCknLCBib3VuZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3RfbGknLCBzdXJmYWNlOiAnLWxpLScsIGdsb3NzOiAnUEFTVCcsIHJvbGU6ICd0ZW5zZScsIG1lYW5pbmc6ICdwYXN0IHRlbnNlJywgYm91bmQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICd0X3NvbWEnLCBzdXJmYWNlOiAnc29tYScsIGdsb3NzOiAnUkVBRCcsIHJvbGU6ICdyb290JywgbWVhbmluZzogJ3JlYWQgLyBzdHVkeScsIGJvdW5kOiBmYWxzZSB9LFxuICAgICAgeyBpZDogJ3RfdGEnLCBzdXJmYWNlOiAnLXRhLScsIGdsb3NzOiAnRlVUJywgcm9sZTogJ3RlbnNlJywgbWVhbmluZzogJ2Z1dHVyZSB0ZW5zZScsIGJvdW5kOiB0cnVlIH0sXG4gICAgICB7IGlkOiAndF9sZXInLCBzdXJmYWNlOiAnLWxlcicsIGdsb3NzOiAnUEwnLCByb2xlOiAncGx1cmFsJywgbWVhbmluZzogJ1R1cmtpc2ggcGx1cmFsJywgYm91bmQ6IHRydWUgfSxcbiAgICBdLFxuICAgIGJ1ZGdldDogNixcbiAgICByZXdhcmRMUDogNDAsXG4gICAgcmVhbFdvcmxkTm90ZTogJ1N3YWhpbGkgaXMgYSBwcmVmaXgtaGVhdnkgYWdnbHV0aW5hdGl2ZSBsYW5ndWFnZSEgXCJ0dS1saS1zb21hXCIgKHR1bGlzb21hKSBzbmFwcyBTdWJqZWN0ICsgVGVuc2Ugb250byB0aGUgTEVGVCBvZiB0aGUgcm9vdCB0byBtZWFuIFwid2UgcmVhZFwiIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ205X2phcGFuZXNlX3BvbGl0ZScsXG4gICAgaW5kZXg6IDgsXG4gICAgcmVnaW9uSWQ6ICdhcmNoaXBlbGFnbycsXG4gICAgdGl0bGU6ICdQb2xpdGUgVmVyYiBDaGFpbicsXG4gICAgbGFuZ3VhZ2VUYWc6ICdKYXBhbmVzZS1TdHlsZSBBZ2dsdXRpbmF0aXZlJyxcbiAgICB0eXBvbG9neTogJ2FnZ2x1dGluYXRpdmUnLFxuICAgIHRhcmdldEVuZ2xpc2g6ICdcImF0ZSBwb2xpdGVseVwiIChlYXQgKyBwb2xpdGUgKyBwYXN0KScsXG4gICAgam9pbmVyOiAnLScsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgZ2xvc3M6ICdFQVQnLCByb2xlOiAncm9vdCcsIGFjY2VwdGVkVGlsZUlkOiAndF90YWJlJywgc2xvdEhpbnQ6ICdTdGFydCB3aXRoIHRoZSBhbWJlciB2ZXJiIHN0ZW0gXCJ0YWJlXCIgKGVhdCkuJyB9LFxuICAgICAgeyBnbG9zczogJ1BPTCcsIHJvbGU6ICdwb2xpdGUnLCBhY2NlcHRlZFRpbGVJZDogJ3RfbWFzaGknLCBzbG90SGludDogJ1NuYXAgdGhlIHZpb2xldCBwb2xpdGVuZXNzIGJlYWQgXCItbWFzaGlcIiBuZXh0IScgfSxcbiAgICAgIHsgZ2xvc3M6ICdQQVNUJywgcm9sZTogJ3RlbnNlJywgYWNjZXB0ZWRUaWxlSWQ6ICd0X3RhJywgc2xvdEhpbnQ6ICdDbG9zZSB3aXRoIHRoZSBza3ktYmx1ZSBwYXN0IHRlbnNlIGJlYWQgXCItdGFcIiEnIH0sXG4gICAgXSxcbiAgICB0cmF5VGlsZXM6IFtcbiAgICAgIHsgaWQ6ICd0X3RhYmUnLCBzdXJmYWNlOiAndGFiZScsIGdsb3NzOiAnRUFUJywgcm9sZTogJ3Jvb3QnLCBtZWFuaW5nOiAnZWF0JywgYm91bmQ6IGZhbHNlIH0sXG4gICAgICB7IGlkOiAndF9tYXNoaScsIHN1cmZhY2U6ICctbWFzaGknLCBnbG9zczogJ1BPTCcsIHJvbGU6ICdwb2xpdGUnLCBtZWFuaW5nOiAncG9saXRlIG1hcmtlcicsIGJvdW5kOiB0cnVlIH0sXG4gICAgICB7IGlkOiAndF90YScsIHN1cmZhY2U6ICctdGEnLCBnbG9zczogJ1BBU1QnLCByb2xlOiAndGVuc2UnLCBtZWFuaW5nOiAncGFzdCB0ZW5zZScsIGJvdW5kOiB0cnVlIH0sXG4gICAgICB7IGlkOiAndF9saScsIHN1cmZhY2U6ICctbGktJywgZ2xvc3M6ICdQQVNUJywgcm9sZTogJ3RlbnNlJywgbWVhbmluZzogJ1N3YWhpbGkgcGFzdCBwcmVmaXgnLCBib3VuZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3RfYScsIHN1cmZhY2U6ICdcdTFFQTEnLCBnbG9zczogJ1BPTCcsIHJvbGU6ICdwb2xpdGUnLCBtZWFuaW5nOiAnVmlldG5hbWVzZSBwYXJ0aWNsZScsIGJvdW5kOiBmYWxzZSB9LFxuICAgIF0sXG4gICAgYnVkZ2V0OiA2LFxuICAgIHJld2FyZExQOiA0MCxcbiAgICB3aXphcmRJZDogJ3BvbGl0ZW5lc3NfaW50cm8nLFxuICAgIHJlYWxXb3JsZE5vdGU6ICdJbiBKYXBhbmVzZSwgXCJ0YWJlLW1hc2hpLXRhXCIgKHRhYmVtYXNoaXRhKSBsYXllcnMgcG9saXRlbmVzcyByaWdodCBpbnNpZGUgdGhlIHZlcmIgYmVmb3JlIHRoZSBwYXN0IG1hcmtlci4gT25lIHdvcmQsIGZ1bGwgcmVzcGVjdCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtMTBfdHVya2lzaF9zdW1taXQnLFxuICAgIGluZGV4OiA5LFxuICAgIHJlZ2lvbklkOiAnYXJjaGlwZWxhZ28nLFxuICAgIHRpdGxlOiAnU3VtbWl0IENoYWxsZW5nZTogNC1CZWFkIENoYWluJyxcbiAgICBsYW5ndWFnZVRhZzogJ1R1cmtpc2gtU3R5bGUgQWdnbHV0aW5hdGl2ZScsXG4gICAgdHlwb2xvZ3k6ICdhZ2dsdXRpbmF0aXZlJyxcbiAgICB0YXJnZXRFbmdsaXNoOiAnXCJpbiBvdXIgaG91c2VzXCIgKGhvdXNlICsgcGx1cmFsICsgb3VyICsgaW4pJyxcbiAgICBqb2luZXI6ICctJyxcbiAgICBzbG90czogW1xuICAgICAgeyBnbG9zczogJ0hPVVNFJywgcm9sZTogJ3Jvb3QnLCBhY2NlcHRlZFRpbGVJZDogJ3RfZXYnLCBzbG90SGludDogJ1N0YXJ0IHdpdGggdGhlIHJvb3QgXCJldlwiIChob3VzZSkuJyB9LFxuICAgICAgeyBnbG9zczogJ1BMJywgcm9sZTogJ3BsdXJhbCcsIGFjY2VwdGVkVGlsZUlkOiAndF9sZXInLCBzbG90SGludDogJ0FkZCBwbHVyYWwgXCItbGVyXCIgcmlnaHQgYWZ0ZXIgdGhlIHJvb3QuJyB9LFxuICAgICAgeyBnbG9zczogJzFQTC5QT1NTJywgcm9sZTogJ3RlbnNlJywgYWNjZXB0ZWRUaWxlSWQ6ICd0X2ltaXonLCBzbG90SGludDogJ0FkZCBcIi1pbWl6XCIgKG91cikgaW4gc2xvdCAzIScgfSxcbiAgICAgIHsgZ2xvc3M6ICdMT0MnLCByb2xlOiAncG9saXRlJywgYWNjZXB0ZWRUaWxlSWQ6ICd0X2RlJywgc2xvdEhpbnQ6ICdGaW5pc2ggdGhlIGNoYWluIHdpdGggbG9jYXRpb24gXCItZGVcIiAoaW4pIScgfSxcbiAgICBdLFxuICAgIHRyYXlUaWxlczogW1xuICAgICAgeyBpZDogJ3RfZXYnLCBzdXJmYWNlOiAnZXYnLCBnbG9zczogJ0hPVVNFJywgcm9sZTogJ3Jvb3QnLCBtZWFuaW5nOiAnaG91c2UnLCBib3VuZDogZmFsc2UgfSxcbiAgICAgIHsgaWQ6ICd0X2xlcicsIHN1cmZhY2U6ICctbGVyJywgZ2xvc3M6ICdQTCcsIHJvbGU6ICdwbHVyYWwnLCBtZWFuaW5nOiAncGx1cmFsJywgYm91bmQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICd0X2ltaXonLCBzdXJmYWNlOiAnLWltaXonLCBnbG9zczogJzFQTC5QT1NTJywgcm9sZTogJ3RlbnNlJywgbWVhbmluZzogJ291ciAoMXN0IHBsdXJhbCknLCBib3VuZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3RfZGUnLCBzdXJmYWNlOiAnLWRlJywgZ2xvc3M6ICdMT0MnLCByb2xlOiAncG9saXRlJywgbWVhbmluZzogJ2luIC8gYXQnLCBib3VuZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3RfdHUnLCBzdXJmYWNlOiAndHUtJywgZ2xvc3M6ICcxUEwnLCByb2xlOiAncGx1cmFsJywgbWVhbmluZzogJ1N3YWhpbGkgcHJlZml4JywgYm91bmQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICd0X2xlJywgc3VyZmFjZTogJ2xlJywgZ2xvc3M6ICdQRlYnLCByb2xlOiAnaGVscGVyJywgbWVhbmluZzogJ2lzb2xhdGluZyBoZWxwZXInLCBib3VuZDogZmFsc2UgfSxcbiAgICBdLFxuICAgIGJ1ZGdldDogNyxcbiAgICByZXdhcmRMUDogNjAsXG4gICAgcmVhbFdvcmxkTm90ZTogJ01hc3RlciBMaW5ndWlzdCEgXCJldi1sZXItaW1pei1kZVwiIChldmxlcmltaXpkZSkgcGFja3MgZm91ciBkaXN0aW5jdCBtZWFuaW5nc1x1MjAxNGhvdXNlICsgcGx1cmFsICsgb3VyICsgaW5cdTIwMTRpbnRvIG9uZSBjcnlzdGFsLWNsZWFyIGFnZ2x1dGluYXRpdmUgd29yZCEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFJlZ2lvbkJ5SWQoaWQ6IHN0cmluZyk6IFJlZ2lvbkRlZiB7XG4gIHJldHVybiBSRUdJT05TLmZpbmQoKHIpID0+IHIuaWQgPT09IGlkKSA/PyBSRUdJT05TWzBdO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNSZWdpb25VbmxvY2tlZChyZWdpb246IFJlZ2lvbkRlZiwgY29tcGxldGVkQ291bnQ6IG51bWJlcik6IGJvb2xlYW4ge1xuICByZXR1cm4gY29tcGxldGVkQ291bnQgPj0gcmVnaW9uLnVubG9ja1JlcXVpcmVtZW50Q291bnQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZENvbWJpbmVkU3VyZmFjZShcbiAgbWlzc2lvbjogTWlzc2lvbkRlZixcbiAgcGxhY2VkOiAoIHsgc3VyZmFjZTogc3RyaW5nIH0gfCBudWxsIClbXSxcbik6IHN0cmluZyB7XG4gIGNvbnN0IHBhcnRzID0gcGxhY2VkXG4gICAgLmZpbHRlcigodCk6IHQgaXMgeyBzdXJmYWNlOiBzdHJpbmcgfSA9PiB0ICE9PSBudWxsKVxuICAgIC5tYXAoKHQpID0+IHQuc3VyZmFjZSk7XG4gIGlmIChwYXJ0cy5sZW5ndGggPT09IDApIHJldHVybiAnJztcbiAgaWYgKG1pc3Npb24uam9pbmVyID09PSAnICcpIHtcbiAgICByZXR1cm4gcGFydHMuam9pbignICcpO1xuICB9XG4gIC8vIEFnZ2x1dGluYXRpdmUgam9pbjogc3RyaXAgbGVhZGluZy90cmFpbGluZyBoeXBoZW5zIHdoZW4gZGlzcGxheWluZyB0aGUgZnVzZWQgc3VyZmFjZSB3b3JkXG4gIHJldHVybiBwYXJ0cy5tYXAoKHApID0+IHAucmVwbGFjZSgvXi0rfC0rJC9nLCAnJykpLmpvaW4oJycpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRHbG9zc1N0cmluZyhcbiAgbWlzc2lvbjogTWlzc2lvbkRlZixcbiAgcGxhY2VkOiAoIHsgZ2xvc3M6IHN0cmluZyB9IHwgbnVsbCApW10sXG4pOiBzdHJpbmcge1xuICBpZiAobWlzc2lvbi5qb2luZXIgPT09ICcgJykge1xuICAgIHJldHVybiBtaXNzaW9uLnNsb3RzXG4gICAgICAubWFwKChzLCBpKSA9PiBgWyR7cGxhY2VkW2ldID8gcGxhY2VkW2ldIS5nbG9zcyA6ICdfX18nfV1gKVxuICAgICAgLmpvaW4oJyAnKTtcbiAgfVxuICBjb25zdCBpbm5lciA9IG1pc3Npb24uc2xvdHNcbiAgICAubWFwKChzLCBpKSA9PiAocGxhY2VkW2ldID8gcGxhY2VkW2ldIS5nbG9zcyA6ICdfX18nKSlcbiAgICAuam9pbignLScpO1xuICByZXR1cm4gYFske2lubmVyfV1gO1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBNaXNzaW9uRGVmLCBNb3JwaGVtZVRpbGVEZWYgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBHYW1lRXZlbnRzIHtcbiAgJ3VpOnN0YXJ0R2FtZSc6ICgpID0+IHZvaWQ7XG4gICd1aTpzZWxlY3RNaXNzaW9uJzogKG1pc3Npb25JbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICAndWk6cmV0cnlNaXNzaW9uJzogKCkgPT4gdm9pZDtcbiAgJ3VpOm5leHRNaXNzaW9uJzogKCkgPT4gdm9pZDtcbiAgJ3VpOnJlcXVlc3RIaW50JzogKCkgPT4gdm9pZDtcbiAgJ3VpOnRvZ2dsZU11dGUnOiAoKSA9PiB2b2lkO1xuICAndWk6d2l6YXJkQ2xvc2VkJzogKCkgPT4gdm9pZDtcblxuICAnc2NlbmU6cmVhZHknOiAoKSA9PiB2b2lkO1xuICAnc2NlbmU6bWlzc2lvbkxvYWRlZCc6IChwYXlsb2FkOiB7XG4gICAgbWlzc2lvbjogTWlzc2lvbkRlZjtcbiAgICBtb3Zlc0xlZnQ6IG51bWJlcjtcbiAgICBwbGFjZWQ6IChNb3JwaGVtZVRpbGVEZWYgfCBudWxsKVtdO1xuICAgIHR1dG9yaWFsUHJvbXB0OiBzdHJpbmcgfCBudWxsO1xuICB9KSA9PiB2b2lkO1xuICAnc2NlbmU6Y2hhaW5VcGRhdGVkJzogKHBheWxvYWQ6IHtcbiAgICBtaXNzaW9uOiBNaXNzaW9uRGVmO1xuICAgIG1vdmVzTGVmdDogbnVtYmVyO1xuICAgIHBsYWNlZDogKE1vcnBoZW1lVGlsZURlZiB8IG51bGwpW107XG4gICAgdHV0b3JpYWxQcm9tcHQ6IHN0cmluZyB8IG51bGw7XG4gIH0pID0+IHZvaWQ7XG4gICdzY2VuZTpmZWVkYmFjayc6IChwYXlsb2FkOiB7IG1lc3NhZ2U6IHN0cmluZzsga2luZDogJ2luZm8nIHwgJ2dvb2QnIHwgJ3dhcm4nIH0pID0+IHZvaWQ7XG4gICdzY2VuZTptaXNzaW9uQ29tcGxldGUnOiAocGF5bG9hZDoge1xuICAgIG1pc3Npb246IE1pc3Npb25EZWY7XG4gICAgY29tYmluZWRTdXJmYWNlOiBzdHJpbmc7XG4gICAgZ2xvc3NTdHJpbmc6IHN0cmluZztcbiAgICByZXdhcmRMUDogbnVtYmVyO1xuICAgIGJvbnVzTFA6IG51bWJlcjtcbiAgICBpc0ZpcnN0Q2xlYXI6IGJvb2xlYW47XG4gICAgaGFzTmV4dDogYm9vbGVhbjtcbiAgfSkgPT4gdm9pZDtcbiAgJ3NjZW5lOm91dE9mTW92ZXMnOiAocGF5bG9hZDogeyBtaXNzaW9uOiBNaXNzaW9uRGVmIH0pID0+IHZvaWQ7XG4gICdzdGF0ZTpjaGFuZ2VkJzogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVCdXMgPSBuZXcgRXZlbnRFbWl0dGVyPEdhbWVFdmVudHM+KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fc3R1ZGlvLm1wMycsXG4gIHBpY2t1cDogJ2Fzc2V0cy9hdWRpby9zZnhfcGlja3VwLndhdicsXG4gIHNuYXA6ICdhc3NldHMvYXVkaW8vc2Z4X3NuYXAud2F2JyxcbiAgc3BhcmtsZTogJ2Fzc2V0cy9hdWRpby9zZnhfc3BhcmtsZS53YXYnLFxuICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgY29tcGxldGU6ICdhc3NldHMvYXVkaW8vc2Z4X2NvbXBsZXRlLndhdicsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxufTtcblxuY2xhc3MgU291bmRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxvYWRpbmdQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ21vcnBoZW1lX2NoYWluX2xhYl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgdW5sb2NrQW5kU3RhcnQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICBpZiAoIXRoaXMubG9hZGluZ1Byb21pc2UpIHtcbiAgICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMuYXVkaW9cbiAgICAgICAgICAubG9hZChUUkFDS1MpXG4gICAgICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICAgIH0pXG4gICAgICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIGF3YWl0IHRoaXMubG9hZGluZ1Byb21pc2U7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6ICdwaWNrdXAnIHwgJ3NuYXAnIHwgJ3NwYXJrbGUnIHwgJ2Vycm9yJyB8ICdjb21wbGV0ZScgfCAnY2xpY2snLCByYXRlID0gMSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7IHJhdGUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IHNvdW5kID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgbGluZ3Vpc3RpY1BvaW50czogMjAsXG4gIGNvbXBsZXRlZE1pc3Npb25JZHM6IFtdLFxuICB1bmxvY2tlZE5vdGVJZHM6IFsnbm90ZV9mcmVlX2JvdW5kJ10sXG4gIHNlZW5XaXphcmRJZHM6IFtdLFxuICBjdXJyZW50TWlzc2lvbkluZGV4OiAwLFxuICB0b3RhbFNvbHZlZDogMCxcbiAgaGlnaFNjb3JlOiAwLFxufTtcblxuY29uc3QgU0FWRV9LRVkgPSAnbW9ycGhlbWVfY2hhaW5fbGFiX3NhdmVfdjEnO1xuY29uc3QgSElHSF9TQ09SRV9LRVkgPSAnbW9ycGhlbWVfY2hhaW5fbGFiX2hpZ2hfc2NvcmUnO1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gaHlkcmF0ZVNhdmUobWF4TWlzc2lvbkluZGV4OiBudW1iZXIpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPiB8IG51bGw+KFNBVkVfS0VZLCBudWxsKTtcbiAgY29uc3QgaGlnaFNjb3JlID0gYXdhaXQgbG9hZFN0YXRlPG51bWJlcj4oSElHSF9TQ09SRV9LRVksIDApO1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiB7IC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLCBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShoaWdoU2NvcmUpID8gaGlnaFNjb3JlIDogMCB9O1xuICB9XG4gIGNvbnN0IGlkeCA9IE51bWJlci5pc0Zpbml0ZShyYXcuY3VycmVudE1pc3Npb25JbmRleClcbiAgICA/IE1hdGgubWF4KDAsIE1hdGgubWluKG1heE1pc3Npb25JbmRleCwgTWF0aC5mbG9vcihyYXcuY3VycmVudE1pc3Npb25JbmRleCBhcyBudW1iZXIpKSlcbiAgICA6IDA7XG4gIHJldHVybiB7XG4gICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSksXG4gICAgLi4ucmF3LFxuICAgIGxpbmd1aXN0aWNQb2ludHM6IE51bWJlci5pc0Zpbml0ZShyYXcubGluZ3Vpc3RpY1BvaW50cylcbiAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihyYXcubGluZ3Vpc3RpY1BvaW50cyBhcyBudW1iZXIpKVxuICAgICAgOiBERUZBVUxUX1NBVkUubGluZ3Vpc3RpY1BvaW50cyxcbiAgICBjb21wbGV0ZWRNaXNzaW9uSWRzOiBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRNaXNzaW9uSWRzKSA/IFsuLi5yYXcuY29tcGxldGVkTWlzc2lvbklkc10gOiBbXSxcbiAgICB1bmxvY2tlZE5vdGVJZHM6IEFycmF5LmlzQXJyYXkocmF3LnVubG9ja2VkTm90ZUlkcylcbiAgICAgID8gQXJyYXkuZnJvbShuZXcgU2V0KFsnbm90ZV9mcmVlX2JvdW5kJywgLi4ucmF3LnVubG9ja2VkTm90ZUlkc10pKVxuICAgICAgOiBbLi4uREVGQVVMVF9TQVZFLnVubG9ja2VkTm90ZUlkc10sXG4gICAgc2VlbldpemFyZElkczogQXJyYXkuaXNBcnJheShyYXcuc2VlbldpemFyZElkcykgPyBbLi4ucmF3LnNlZW5XaXphcmRJZHNdIDogW10sXG4gICAgY3VycmVudE1pc3Npb25JbmRleDogaWR4LFxuICAgIHRvdGFsU29sdmVkOiBOdW1iZXIuaXNGaW5pdGUocmF3LnRvdGFsU29sdmVkKSA/IE1hdGgubWF4KDAsIE1hdGguZmxvb3IocmF3LnRvdGFsU29sdmVkIGFzIG51bWJlcikpIDogMCxcbiAgICBoaWdoU2NvcmU6IE1hdGgubWF4KFxuICAgICAgTnVtYmVyLmlzRmluaXRlKGhpZ2hTY29yZSkgPyBoaWdoU2NvcmUgOiAwLFxuICAgICAgTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gKHJhdy5oaWdoU2NvcmUgYXMgbnVtYmVyKSA6IDAsXG4gICAgKSxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RTYXZlKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICBzYXZlU3RhdGUoU0FWRV9LRVksIGRhdGEpLFxuICAgIHNhdmVTdGF0ZShISUdIX1NDT1JFX0tFWSwgZGF0YS5oaWdoU2NvcmUpLFxuICBdKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNldHVwQXV0b1NhdmUoZ2V0U25hcHNob3Q6ICgpID0+IFNhdmVEYXRhKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+IHtcbiAgICAgIGNvbnN0IHNuYXAgPSBnZXRTbmFwc2hvdCgpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgW1NBVkVfS0VZXTogc25hcCxcbiAgICAgICAgW0hJR0hfU0NPUkVfS0VZXTogc25hcC5oaWdoU2NvcmUsXG4gICAgICB9O1xuICAgIH0sXG4gICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9LFxuICApO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7XG4gIE1JU1NJT05TLFxuICBST0xFX1ZJU1VBTFMsXG4gIGJ1aWxkQ29tYmluZWRTdXJmYWNlLFxuICBidWlsZEdsb3NzU3RyaW5nLFxuICBnZXRSZWdpb25CeUlkLFxufSBmcm9tICcuLi9kYXRhL2N1cnJpY3VsdW0nO1xuaW1wb3J0IHsgZ2FtZUJ1cyB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQgeyBzb3VuZCB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IE1pc3Npb25EZWYsIE1vcnBoZW1lVGlsZURlZiB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFNsb3RWaXN1YWwge1xuICBpbmRleDogbnVtYmVyO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIGJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgZ2xvc3NMYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgZmlsbGVkVGlsZTogVGlsZVZpc3VhbCB8IG51bGw7XG59XG5cbmludGVyZmFjZSBUaWxlVmlzdWFsIHtcbiAgZGVmOiBNb3JwaGVtZVRpbGVEZWY7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgYmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgZ2xvd1Jpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgaG9tZVg6IG51bWJlcjtcbiAgaG9tZVk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG4gIHBsYWNlZFNsb3RJbmRleDogbnVtYmVyIHwgbnVsbDtcbiAgZHJhZ1N0YXJ0WDogbnVtYmVyO1xuICBkcmFnU3RhcnRZOiBudW1iZXI7XG4gIGlzRHJhZ2dpbmc6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBXb3JrYmVuY2hTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmdTcHJpdGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbWFzY290PzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJhaWxDb250YWluZXI/OiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHRyYXlDb250YWluZXI/OiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHByZXZpZXdUZXh0PzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcHJldmlld1BsYXRlPzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHR1dG9yaWFsUmluZz86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkdXN0UGFydGljbGVzOiBBcnJheTx7XG4gICAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICAgIHZ4OiBudW1iZXI7XG4gICAgdnk6IG51bWJlcjtcbiAgICBiYXNlQWxwaGE6IG51bWJlcjtcbiAgICBwaGFzZTogbnVtYmVyO1xuICB9PiA9IFtdO1xuXG4gIHByaXZhdGUgY3VycmVudE1pc3Npb246IE1pc3Npb25EZWYgPSBNSVNTSU9OU1swXTtcbiAgcHJpdmF0ZSBtb3Zlc0xlZnQgPSA1O1xuICBwcml2YXRlIHBsYWNlZDogKE1vcnBoZW1lVGlsZURlZiB8IG51bGwpW10gPSBbXTtcbiAgcHJpdmF0ZSBzbG90VmlzdWFsczogU2xvdFZpc3VhbFtdID0gW107XG4gIHByaXZhdGUgdGlsZVZpc3VhbHM6IFRpbGVWaXN1YWxbXSA9IFtdO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBtaXNzaW9uU29sdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgaW5wdXRMb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcblxuICAvLyBDYWxsYmFja3MgdG8gcmVhZC91cGRhdGUgc2hhcmVkIHByb2dyZXNzaW9uIG1hbmFnZWQgaW4gbWFpbi50c1xuICBwcml2YXRlIG9uTWlzc2lvbldvbj86IChcbiAgICBtaXNzaW9uOiBNaXNzaW9uRGVmLFxuICAgIG1vdmVzTGVmdDogbnVtYmVyLFxuICApID0+IHsgcmV3YXJkTFA6IG51bWJlcjsgYm9udXNMUDogbnVtYmVyOyBpc0ZpcnN0Q2xlYXI6IGJvb2xlYW4gfTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1dvcmtiZW5jaFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kUHJvZ3Jlc3Npb24oXG4gICAgb25NaXNzaW9uV29uOiAoXG4gICAgICBtaXNzaW9uOiBNaXNzaW9uRGVmLFxuICAgICAgbW92ZXNMZWZ0OiBudW1iZXIsXG4gICAgKSA9PiB7IHJld2FyZExQOiBudW1iZXI7IGJvbnVzTFA6IG51bWJlcjsgaXNGaXJzdENsZWFyOiBib29sZWFuIH0sXG4gICk6IHZvaWQge1xuICAgIHRoaXMub25NaXNzaW9uV29uID0gb25NaXNzaW9uV29uO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0dWRpb19iZycsICdhc3NldHMvYmFja2dyb3VuZHMvc3R1ZGlvX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmFsbGV5X2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy92YWxsZXlfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdhcmNoaXBlbGFnb19iZycsICdhc3NldHMvYmFja2dyb3VuZHMvYXJjaGlwZWxhZ29fYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdsaW5ndWlzdF9tYXNjb3QnLCAnYXNzZXRzL3Nwcml0ZXMvbGluZ3Vpc3RfbWFzY290LnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gZmxhZ3MgY2xlYW5seVxuICAgIHRoaXMubWlzc2lvblNvbHZlZCA9IGZhbHNlO1xuICAgIHRoaXMuaW5wdXRMb2NrZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNsb3RWaXN1YWxzID0gW107XG4gICAgdGhpcy50aWxlVmlzdWFscyA9IFtdO1xuICAgIHRoaXMuZHVzdFBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuc2ltVGltZSA9IDA7XG5cbiAgICAvLyBHZW5lcmF0ZSBjcmlzcCByZXVzYWJsZSBzcGFya2xlIHRleHR1cmUgaWYgbWlzc2luZ1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3NwYXJrbGVfc3RhcicpKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5tYWtlLmdyYXBoaWNzKHsgeDogMCwgeTogMCB9KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAxKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBjb25zdCBjeCA9IDE2O1xuICAgICAgY29uc3QgY3kgPSAxNjtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHIgPSBpICUgMiA9PT0gMCA/IDE1IDogNTtcbiAgICAgICAgY29uc3QgYSA9IChpICogTWF0aC5QSSkgLyA0O1xuICAgICAgICBjb25zdCBweCA9IGN4ICsgTWF0aC5jb3MoYSkgKiByO1xuICAgICAgICBjb25zdCBweSA9IGN5ICsgTWF0aC5zaW4oYSkgKiByO1xuICAgICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBnLmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgIGcuZmlsbFBhdGgoKTtcbiAgICAgIGcuZ2VuZXJhdGVUZXh0dXJlKCdzcGFya2xlX3N0YXInLCAzMiwgMzIpO1xuICAgICAgZy5kZXN0cm95KCk7XG4gICAgfVxuXG4gICAgLy8gQmFja2dyb3VuZCBpbWFnZVxuICAgIHRoaXMuYmdTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLnNjYWxlLndpZHRoIC8gMiwgdGhpcy5zY2FsZS5oZWlnaHQgLyAyLCAnc3R1ZGlvX2JnJyk7XG4gICAgdGhpcy5iZ1Nwcml0ZS5zZXREZXB0aCgwKTtcblxuICAgIC8vIFN1YnRsZSBmbG9hdGluZyBzdW5saWdodCBkdXN0IG1vdGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxODsgaSsrKSB7XG4gICAgICBjb25zdCByID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDIsIDQuNSk7XG4gICAgICBjb25zdCBkb3QgPSB0aGlzLmFkZC5jaXJjbGUoXG4gICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oMCwgTWF0aC5tYXgoMzIwLCB0aGlzLnNjYWxlLndpZHRoKSksXG4gICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oMCwgTWF0aC5tYXgoMzIwLCB0aGlzLnNjYWxlLmhlaWdodCkpLFxuICAgICAgICByLFxuICAgICAgICAweGZmZmJlYixcbiAgICAgICAgUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMTgsIDAuNDUpLFxuICAgICAgKTtcbiAgICAgIGRvdC5zZXREZXB0aCgyKTtcbiAgICAgIHRoaXMuZHVzdFBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgc3ByaXRlOiBkb3QsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTgsIDEyKSxcbiAgICAgICAgdnk6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMTAsIC0zKSxcbiAgICAgICAgYmFzZUFscGhhOiBkb3QuYWxwaGEsXG4gICAgICAgIHBoYXNlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gTWFzY290IGluIGxvd2VyLWxlZnQgc3R1ZGlvIGNvcm5lciAocmVzcG9uc2l2ZSB2aXNpYmlsaXR5KVxuICAgIHRoaXMubWFzY290ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2xpbmd1aXN0X21hc2NvdCcpO1xuICAgIHRoaXMubWFzY290LnNldE9yaWdpbigwLjUsIDEpO1xuICAgIHRoaXMubWFzY290LnNldERlcHRoKDUpO1xuXG4gICAgLy8gQXNzZW1ibHkgUmFpbCArIFByZXZpZXcgKyBUcmF5IGNvbnRhaW5lcnNcbiAgICB0aGlzLnJhaWxDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMucHJldmlld1BsYXRlID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMSk7XG4gICAgdGhpcy5wcmV2aWV3VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgICBjb2xvcjogJyNmZWYzYzcnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMik7XG5cbiAgICB0aGlzLnRyYXlDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMjApO1xuICAgIHRoaXMudHV0b3JpYWxSaW5nID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzNSk7XG5cbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgY29uc3Qgb25LZXlEb3duID0gKGU6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICAgIGlmICh0aGlzLmlucHV0TG9ja2VkIHx8IHRoaXMubWlzc2lvblNvbHZlZCkgcmV0dXJuO1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgLy8gU25hcCB0aGUgbmV4dCByZWNvbW1lbmRlZC91bnBsYWNlZCB0aWxlIHNvIGtleWJvYXJkIHBsYXkgZmxvd3Mgc21vb3RobHlcbiAgICAgICAgY29uc3QgdW5wbGFjZWQgPSB0aGlzLnRpbGVWaXN1YWxzLmZpbHRlcigodCkgPT4gdC5wbGFjZWRTbG90SW5kZXggPT09IG51bGwpO1xuICAgICAgICBpZiAodW5wbGFjZWQubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHR1dFN0ZXBzID0gdGhpcy5jdXJyZW50TWlzc2lvbi50dXRvcmlhbFN0ZXBzO1xuICAgICAgICBpZiAodHV0U3RlcHMgJiYgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA8IHR1dFN0ZXBzLmxlbmd0aCkge1xuICAgICAgICAgIGNvbnN0IHN0ZXAgPSB0dXRTdGVwc1t0aGlzLnR1dG9yaWFsU3RlcEluZGV4XTtcbiAgICAgICAgICBjb25zdCB0YXJnZXQgPSB1bnBsYWNlZC5maW5kKCh0KSA9PiB0LmRlZi5pZCA9PT0gc3RlcC50aWxlSWQpO1xuICAgICAgICAgIGlmICh0YXJnZXQpIHtcbiAgICAgICAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZVRhcFRvU25hcCh0YXJnZXQpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBzb3VuZC51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICB0aGlzLmhhbmRsZVRhcFRvU25hcCh1bnBsYWNlZFswXSk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZS5zdGFydHNXaXRoKCdEaWdpdCcpKSB7XG4gICAgICAgIGNvbnN0IG51bSA9IHBhcnNlSW50KGUuY29kZS5yZXBsYWNlKCdEaWdpdCcsICcnKSwgMTApIC0gMTtcbiAgICAgICAgY29uc3QgdHYgPSB0aGlzLnRpbGVWaXN1YWxzW251bV07XG4gICAgICAgIGlmICh0diAmJiB0di5wbGFjZWRTbG90SW5kZXggPT09IG51bGwpIHtcbiAgICAgICAgICBzb3VuZC51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICAgIHRoaXMuaGFuZGxlVGFwVG9TbmFwKHR2KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH07XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbktleURvd24pO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbktleURvd24pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sYXlvdXRCYWNrZ3JvdW5kQW5kTWFzY290KCk7XG4gICAgZ2FtZUJ1cy5lbWl0KCdzY2VuZTpyZWFkeScpO1xuICB9XG5cbiAgcHVibGljIHNldElucHV0TG9ja2VkKGxvY2tlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaW5wdXRMb2NrZWQgPSBsb2NrZWQ7XG4gIH1cblxuICBwdWJsaWMgZ2V0UnVudGltZVNuYXBzaG90KCk6IHtcbiAgICBtaXNzaW9uSW5kZXg6IG51bWJlcjtcbiAgICBtaXNzaW9uSWQ6IHN0cmluZztcbiAgICByZWdpb25JZDogTWlzc2lvbkRlZlsncmVnaW9uSWQnXTtcbiAgICBtb3Zlc0xlZnQ6IG51bWJlcjtcbiAgICBwbGFjZWRDb3VudDogbnVtYmVyO1xuICAgIHRvdGFsU2xvdHM6IG51bWJlcjtcbiAgICBtYXNjb3RYOiBudW1iZXI7XG4gICAgbWFzY290WTogbnVtYmVyO1xuICB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgbWlzc2lvbkluZGV4OiB0aGlzLmN1cnJlbnRNaXNzaW9uLmluZGV4LFxuICAgICAgbWlzc2lvbklkOiB0aGlzLmN1cnJlbnRNaXNzaW9uLmlkLFxuICAgICAgcmVnaW9uSWQ6IHRoaXMuY3VycmVudE1pc3Npb24ucmVnaW9uSWQsXG4gICAgICBtb3Zlc0xlZnQ6IHRoaXMubW92ZXNMZWZ0LFxuICAgICAgcGxhY2VkQ291bnQ6IHRoaXMucGxhY2VkLmZpbHRlcihCb29sZWFuKS5sZW5ndGgsXG4gICAgICB0b3RhbFNsb3RzOiB0aGlzLmN1cnJlbnRNaXNzaW9uLnNsb3RzLmxlbmd0aCxcbiAgICAgIG1hc2NvdFg6IE1hdGgucm91bmQodGhpcy5tYXNjb3Q/LnggPz8gMCksXG4gICAgICBtYXNjb3RZOiBNYXRoLnJvdW5kKHRoaXMubWFzY290Py55ID8/IDApLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgbG9hZE1pc3Npb24obWlzc2lvbkluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzYWZlSWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTUlTU0lPTlMubGVuZ3RoIC0gMSwgbWlzc2lvbkluZGV4KSk7XG4gICAgdGhpcy5jdXJyZW50TWlzc2lvbiA9IE1JU1NJT05TW3NhZmVJZHhdO1xuICAgIHRoaXMubW92ZXNMZWZ0ID0gdGhpcy5jdXJyZW50TWlzc2lvbi5idWRnZXQ7XG4gICAgdGhpcy5wbGFjZWQgPSB0aGlzLmN1cnJlbnRNaXNzaW9uLnNsb3RzLm1hcCgoKSA9PiBudWxsKTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID0gMDtcbiAgICB0aGlzLm1pc3Npb25Tb2x2ZWQgPSBmYWxzZTtcblxuICAgIGNvbnN0IHJlZ2lvbiA9IGdldFJlZ2lvbkJ5SWQodGhpcy5jdXJyZW50TWlzc2lvbi5yZWdpb25JZCk7XG4gICAgaWYgKHRoaXMuYmdTcHJpdGUgJiYgdGhpcy50ZXh0dXJlcy5leGlzdHMocmVnaW9uLmJnS2V5KSkge1xuICAgICAgdGhpcy5iZ1Nwcml0ZS5zZXRUZXh0dXJlKHJlZ2lvbi5iZ0tleSk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0Qm9hcmRVcGRhdGUoJ3NjZW5lOm1pc3Npb25Mb2FkZWQnKTtcbiAgICB0aGlzLnJlYnVpbGRCb2FyZCgpO1xuICB9XG5cbiAgcHVibGljIGdpdmVTbWFydEhpbnQoKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMubWlzc2lvblNvbHZlZCkgcmV0dXJuIGZhbHNlO1xuICAgIC8vIEZpbmQgZmlyc3QgdW5maWxsZWQgc2xvdCBhbmQgcHVsc2UgaXRzIG1hdGNoaW5nIHRpbGVcbiAgICBjb25zdCBlbXB0eUlkeCA9IHRoaXMucGxhY2VkLmZpbmRJbmRleCgocCkgPT4gcCA9PT0gbnVsbCk7XG4gICAgaWYgKGVtcHR5SWR4ID09PSAtMSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHNsb3REZWYgPSB0aGlzLmN1cnJlbnRNaXNzaW9uLnNsb3RzW2VtcHR5SWR4XTtcbiAgICBjb25zdCBtYXRjaGluZ1RpbGUgPSB0aGlzLnRpbGVWaXN1YWxzLmZpbmQoXG4gICAgICAodHYpID0+IHR2LmRlZi5pZCA9PT0gc2xvdERlZi5hY2NlcHRlZFRpbGVJZCAmJiB0di5wbGFjZWRTbG90SW5kZXggPT09IG51bGwsXG4gICAgKTtcbiAgICBjb25zdCBzbG90VmlzID0gdGhpcy5zbG90VmlzdWFsc1tlbXB0eUlkeF07XG4gICAgaWYgKCFtYXRjaGluZ1RpbGUgfHwgIXNsb3RWaXMpIHJldHVybiBmYWxzZTtcblxuICAgIHNvdW5kLnBsYXkoJ3NwYXJrbGUnLCAxLjE1KTtcbiAgICB0aGlzLnNwYXduU3BhcmtsZUJ1cnN0KG1hdGNoaW5nVGlsZS5jb250YWluZXIueCwgbWF0Y2hpbmdUaWxlLmNvbnRhaW5lci55LCAweGZiYmYyNCwgMTApO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBtYXRjaGluZ1RpbGUuY29udGFpbmVyLFxuICAgICAgc2NhbGVYOiAxLjE0LFxuICAgICAgc2NhbGVZOiAxLjE0LFxuICAgICAgZHVyYXRpb246IDE4MCxcbiAgICAgIHlveW86IHRydWUsXG4gICAgICByZXBlYXQ6IDIsXG4gICAgICBlYXNlOiAnU2luZS5lYXNlSW5PdXQnLFxuICAgIH0pO1xuICAgIGdhbWVCdXMuZW1pdCgnc2NlbmU6ZmVlZGJhY2snLCB7XG4gICAgICBtZXNzYWdlOiBgXHVEODNEXHVEQ0ExIEhpbnQ6ICR7c2xvdERlZi5zbG90SGludH1gLFxuICAgICAga2luZDogJ2luZm8nLFxuICAgIH0pO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHNvbHZlQ3VycmVudEZvclRlc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWlzc2lvblNvbHZlZCkgcmV0dXJuO1xuICAgIHRoaXMuY3VycmVudE1pc3Npb24uc2xvdHMuZm9yRWFjaCgoc2xvdERlZiwgaWR4KSA9PiB7XG4gICAgICBpZiAodGhpcy5wbGFjZWRbaWR4XSkgcmV0dXJuO1xuICAgICAgY29uc3QgdHYgPSB0aGlzLnRpbGVWaXN1YWxzLmZpbmQoXG4gICAgICAgICh0KSA9PiB0LmRlZi5pZCA9PT0gc2xvdERlZi5hY2NlcHRlZFRpbGVJZCAmJiB0LnBsYWNlZFNsb3RJbmRleCA9PT0gbnVsbCxcbiAgICAgICk7XG4gICAgICBpZiAodHYpIHtcbiAgICAgICAgdGhpcy5zbmFwVGlsZVRvU2xvdCh0diwgdGhpcy5zbG90VmlzdWFsc1tpZHhdLCB0cnVlKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMubGF5b3V0QmFja2dyb3VuZEFuZE1hc2NvdCgpO1xuICAgIGlmICh0aGlzLnNsb3RWaXN1YWxzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMucmVidWlsZEJvYXJkKHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0QmFja2dyb3VuZEFuZE1hc2NvdCgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICBpZiAodGhpcy5iZ1Nwcml0ZSkge1xuICAgICAgdGhpcy5iZ1Nwcml0ZS5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpO1xuICAgICAgY29uc3QgdGV4ID0gdGhpcy5iZ1Nwcml0ZS50ZXh0dXJlLmdldFNvdXJjZUltYWdlKCkgYXMgSFRNTEltYWdlRWxlbWVudCB8IHVuZGVmaW5lZDtcbiAgICAgIGNvbnN0IGJ3ID0gdGV4Py53aWR0aCB8fCAyMDQ4O1xuICAgICAgY29uc3QgYmggPSB0ZXg/LmhlaWdodCB8fCAxMDI0O1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gYncsIGggLyBiaCk7XG4gICAgICB0aGlzLmJnU3ByaXRlLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5tYXNjb3QpIHtcbiAgICAgIGNvbnN0IGNvbXBhY3RQaG9uZSA9IHcgPCA2MjAgfHwgaCA8IDQyMDtcbiAgICAgIHRoaXMubWFzY290LnNldFZpc2libGUoIWNvbXBhY3RQaG9uZSk7XG4gICAgICBpZiAoIWNvbXBhY3RQaG9uZSkge1xuICAgICAgICBjb25zdCB0YXJnZXRIID0gTWF0aC5taW4oMjIwLCBoICogMC4zNCk7XG4gICAgICAgIGNvbnN0IHMgPSB0YXJnZXRIIC8gMzIwO1xuICAgICAgICB0aGlzLm1hc2NvdC5zZXRTY2FsZShzKTtcbiAgICAgICAgdGhpcy5tYXNjb3Quc2V0UG9zaXRpb24oTWF0aC5tYXgoNzYsIHcgKiAwLjA4NSksIGggKyAxNCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkQm9hcmQocHJlc2VydmVQbGFjZWQgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IHByZXZQbGFjZWRJZHMgPSBwcmVzZXJ2ZVBsYWNlZFxuICAgICAgPyB0aGlzLnBsYWNlZC5tYXAoKHApID0+IChwID8gcC5pZCA6IG51bGwpKVxuICAgICAgOiB0aGlzLmN1cnJlbnRNaXNzaW9uLnNsb3RzLm1hcCgoKSA9PiBudWxsKTtcblxuICAgIHRoaXMucmFpbENvbnRhaW5lcj8ucmVtb3ZlQWxsKHRydWUpO1xuICAgIHRoaXMudHJheUNvbnRhaW5lcj8ucmVtb3ZlQWxsKHRydWUpO1xuICAgIHRoaXMuc2xvdFZpc3VhbHMgPSBbXTtcbiAgICB0aGlzLnRpbGVWaXN1YWxzID0gW107XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGggPiB3O1xuICAgIGNvbnN0IGlzU2hvcnRMYW5kc2NhcGUgPSBoIDwgNDQwO1xuXG4gICAgLy8gTWVhc3VyZSBhY3R1YWwgRE9NIGhlYWRlciBib3R0b20gZHluYW1pY2FsbHkgc28gdGhlIHJhaWwgbmV2ZXIgb3ZlcmxhcHMgSFVEL0Jhbm5lci9UdXRvcmlhbFxuICAgIGNvbnN0IGhhc1R1dG9yaWFsID0gQm9vbGVhbihcbiAgICAgIHRoaXMuY3VycmVudE1pc3Npb24udHV0b3JpYWxTdGVwcyAmJlxuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4IDwgdGhpcy5jdXJyZW50TWlzc2lvbi50dXRvcmlhbFN0ZXBzLmxlbmd0aCxcbiAgICApO1xuICAgIGNvbnN0IGZhbGxiYWNrVG9wID0gaXNTaG9ydExhbmRzY2FwZVxuICAgICAgPyBoYXNUdXRvcmlhbCA/IDE3MiA6IDE0OFxuICAgICAgOiBpc1BvcnRyYWl0XG4gICAgICAgID8gaGFzVHV0b3JpYWwgPyAzMjAgOiAyNjVcbiAgICAgICAgOiBoYXNUdXRvcmlhbCA/IDI0MiA6IDIwNDtcbiAgICBjb25zdCBoZWFkZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9uLWhlYWRlci13cmFwJyk7XG4gICAgY29uc3QgaGVhZGVyUmVjdCA9IGhlYWRlckVsICYmICFoZWFkZXJFbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpXG4gICAgICA/IGhlYWRlckVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpXG4gICAgICA6IG51bGw7XG4gICAgY29uc3QgbWVhc3VyZWRUb3AgPSBoZWFkZXJSZWN0ICYmIGhlYWRlclJlY3QuYm90dG9tID4gNjAgPyBNYXRoLmNlaWwoaGVhZGVyUmVjdC5ib3R0b20pICsgMTIgOiBmYWxsYmFja1RvcDtcbiAgICBjb25zdCB0b3BTYWZlID0gTWF0aC5tYXgobWVhc3VyZWRUb3AsIGlzU2hvcnRMYW5kc2NhcGUgPyAxMzIgOiAxNzApO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDIwMCwgaCAtIHRvcFNhZmUgLSAxNik7XG5cbiAgICBjb25zdCBzbG90Q291bnQgPSB0aGlzLmN1cnJlbnRNaXNzaW9uLnNsb3RzLmxlbmd0aDtcbiAgICBjb25zdCBpc0lzb2xhdGluZyA9IHRoaXMuY3VycmVudE1pc3Npb24uam9pbmVyID09PSAnICc7XG5cbiAgICAvLyBSZXNwb25zaXZlIHNsb3Qgc2l6aW5nXG4gICAgY29uc3QgbWF4UmFpbFcgPSBNYXRoLm1pbih3IC0gKHcgPiA3MDAgPyAxODAgOiAyOCksIDc2MCk7XG4gICAgY29uc3Qgc2xvdEdhcCA9IGlzSXNvbGF0aW5nID8gKGlzUG9ydHJhaXQgPyAxNCA6IDI4KSA6IChpc1BvcnRyYWl0ID8gOCA6IDE0KTtcbiAgICBjb25zdCBzbG90VyA9IE1hdGgubWluKFxuICAgICAgaXNTaG9ydExhbmRzY2FwZSA/IDExOCA6IDE1MixcbiAgICAgIE1hdGguZmxvb3IoKG1heFJhaWxXIC0gc2xvdEdhcCAqIChzbG90Q291bnQgLSAxKSkgLyBzbG90Q291bnQpLFxuICAgICk7XG4gICAgY29uc3Qgc2xvdEggPSBpc1Nob3J0TGFuZHNjYXBlID8gNjQgOiBpc1BvcnRyYWl0ID8gNzggOiA4ODtcbiAgICBjb25zdCByYWlsWSA9IHRvcFNhZmUgKyBzbG90SCAvIDIgKyAyMjtcblxuICAgIC8vIERyYXcgd29ya2JlbmNoIHdvb2Rlbi9zbGF0ZSByYWlsIGJhY2tkcm9wIHBsYXRlXG4gICAgY29uc3QgdG90YWxSYWlsVyA9IHNsb3RDb3VudCAqIHNsb3RXICsgKHNsb3RDb3VudCAtIDEpICogc2xvdEdhcDtcbiAgICBjb25zdCBwbGF0ZVBhZFggPSAyMDtcbiAgICBjb25zdCBwbGF0ZVBhZFkgPSAxNjtcbiAgICBjb25zdCBwbGF0ZUJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBwbGF0ZUJnLmZpbGxTdHlsZSgweDBmMTcyYSwgMC43Mik7XG4gICAgcGxhdGVCZy5saW5lU3R5bGUoMywgaXNJc29sYXRpbmcgPyAweGY0M2Y1ZSA6IDB4OGI1Y2Y2LCAwLjg4KTtcbiAgICBwbGF0ZUJnLmZpbGxSb3VuZGVkUmVjdChcbiAgICAgIHcgLyAyIC0gdG90YWxSYWlsVyAvIDIgLSBwbGF0ZVBhZFgsXG4gICAgICByYWlsWSAtIHNsb3RIIC8gMiAtIHBsYXRlUGFkWSxcbiAgICAgIHRvdGFsUmFpbFcgKyBwbGF0ZVBhZFggKiAyLFxuICAgICAgc2xvdEggKyBwbGF0ZVBhZFkgKiAyLFxuICAgICAgMjAsXG4gICAgKTtcbiAgICBwbGF0ZUJnLnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgdyAvIDIgLSB0b3RhbFJhaWxXIC8gMiAtIHBsYXRlUGFkWCxcbiAgICAgIHJhaWxZIC0gc2xvdEggLyAyIC0gcGxhdGVQYWRZLFxuICAgICAgdG90YWxSYWlsVyArIHBsYXRlUGFkWCAqIDIsXG4gICAgICBzbG90SCArIHBsYXRlUGFkWSAqIDIsXG4gICAgICAyMCxcbiAgICApO1xuICAgIHRoaXMucmFpbENvbnRhaW5lcj8uYWRkKHBsYXRlQmcpO1xuXG4gICAgLy8gQ3JlYXRlIFNsb3RzXG4gICAgY29uc3Qgc3RhcnRYID0gdyAvIDIgLSB0b3RhbFJhaWxXIC8gMiArIHNsb3RXIC8gMjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNsb3RDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBzeCA9IHN0YXJ0WCArIGkgKiAoc2xvdFcgKyBzbG90R2FwKTtcbiAgICAgIGNvbnN0IHNsb3REZWYgPSB0aGlzLmN1cnJlbnRNaXNzaW9uLnNsb3RzW2ldO1xuICAgICAgY29uc3Qgcm9sZVZpcyA9IFJPTEVfVklTVUFMU1tzbG90RGVmLnJvbGVdO1xuXG4gICAgICAvLyBEcmF3IGNvbm5lY3RvciBiZXR3ZWVuIHNsb3RzIGZvciBBZ2dsdXRpbmF0aXZlL0FmZml4IGNoYWluc1xuICAgICAgaWYgKCFpc0lzb2xhdGluZyAmJiBpIDwgc2xvdENvdW50IC0gMSkge1xuICAgICAgICBjb25zdCBjb25uID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgICAgY29uc3QgbWlkWCA9IHN4ICsgc2xvdFcgLyAyICsgc2xvdEdhcCAvIDI7XG4gICAgICAgIGNvbm4uZmlsbFN0eWxlKDB4ZmJiZjI0LCAwLjkpO1xuICAgICAgICBjb25uLmZpbGxSb3VuZGVkUmVjdChtaWRYIC0gc2xvdEdhcCAvIDIgLSA0LCByYWlsWSAtIDYsIHNsb3RHYXAgKyA4LCAxMiwgNCk7XG4gICAgICAgIHRoaXMucmFpbENvbnRhaW5lcj8uYWRkKGNvbm4pO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBjID0gdGhpcy5hZGQuY29udGFpbmVyKHN4LCByYWlsWSk7XG4gICAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICB0aGlzLmRyYXdTbG90R3JhcGhpY3MoYmcsIHNsb3RXLCBzbG90SCwgcm9sZVZpcy5maWxsSGV4LCBpc0lzb2xhdGluZywgZmFsc2UpO1xuXG4gICAgICBjb25zdCBnbG9zc0xhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgLTEwLCBgWyR7c2xvdERlZi5nbG9zc31dYCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6IHNsb3RXIDwgMTEwID8gJzEycHgnIDogJzE0cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2UyZThmMCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAxNCwgcm9sZVZpcy5zaG9ydExhYmVsLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogc2xvdFcgPCAxMTAgPyAnMTFweCcgOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjY2JkNWUxJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICBjLmFkZChbYmcsIGdsb3NzTGFiZWwsIGxhYmVsXSk7XG4gICAgICB0aGlzLnJhaWxDb250YWluZXI/LmFkZChjKTtcblxuICAgICAgdGhpcy5zbG90VmlzdWFscy5wdXNoKHtcbiAgICAgICAgaW5kZXg6IGksXG4gICAgICAgIGNvbnRhaW5lcjogYyxcbiAgICAgICAgYmcsXG4gICAgICAgIGxhYmVsLFxuICAgICAgICBnbG9zc0xhYmVsLFxuICAgICAgICB4OiBzeCxcbiAgICAgICAgeTogcmFpbFksXG4gICAgICAgIHc6IHNsb3RXLFxuICAgICAgICBoOiBzbG90SCxcbiAgICAgICAgZmlsbGVkVGlsZTogbnVsbCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIENvbWJpbmVkIFdvcmQgUHJldmlldyBTdHJpcCBiZWxvdyB0aGUgcmFpbFxuICAgIGNvbnN0IHByZXZpZXdZID0gcmFpbFkgKyBzbG90SCAvIDIgKyAoaXNTaG9ydExhbmRzY2FwZSA/IDI2IDogMzgpO1xuICAgIHRoaXMucHJldmlld1RleHQ/LnNldEZvbnRTaXplKHcgPCA1MjAgPyAnMTNweCcgOiAnMTdweCcpO1xuICAgIHRoaXMucHJldmlld1RleHQ/LnNldFdvcmRXcmFwV2lkdGgoTWF0aC5tYXgoMjQwLCB3IC0gNDgpLCB0cnVlKTtcbiAgICB0aGlzLnByZXZpZXdUZXh0Py5zZXRBbGlnbignY2VudGVyJyk7XG4gICAgdGhpcy5wcmV2aWV3VGV4dD8uc2V0UG9zaXRpb24odyAvIDIsIHByZXZpZXdZKTtcbiAgICB0aGlzLnVwZGF0ZVByZXZpZXdTdHJpcCgpO1xuXG4gICAgLy8gQ3JlYXRlIFRyYXkgVGlsZXMgKHJlc3BvbnNpdmUgMSBvciAyIHJvd3MpXG4gICAgY29uc3QgdGlsZXMgPSB0aGlzLmN1cnJlbnRNaXNzaW9uLnRyYXlUaWxlcztcbiAgICBjb25zdCBjb2xzID0gaXNQb3J0cmFpdCA/IE1hdGgubWluKDMsIHRpbGVzLmxlbmd0aCkgOiB0aWxlcy5sZW5ndGg7XG4gICAgY29uc3Qgcm93cyA9IE1hdGguY2VpbCh0aWxlcy5sZW5ndGggLyBjb2xzKTtcbiAgICBjb25zdCB0cmF5TWF4VyA9IE1hdGgubWluKHcgLSAodyA+IDc2MCA/IDIwMCA6IDI0KSwgODIwKTtcbiAgICBjb25zdCB0aWxlR2FwWCA9IGlzUG9ydHJhaXQgPyAxMCA6IDE0O1xuICAgIGNvbnN0IHRpbGVHYXBZID0gaXNTaG9ydExhbmRzY2FwZSA/IDggOiAxNDtcbiAgICBjb25zdCB0aWxlVyA9IE1hdGgubWluKFxuICAgICAgaXNTaG9ydExhbmRzY2FwZSA/IDExNiA6IDE0MixcbiAgICAgIE1hdGguZmxvb3IoKHRyYXlNYXhXIC0gdGlsZUdhcFggKiAoY29scyAtIDEpKSAvIGNvbHMpLFxuICAgICk7XG4gICAgY29uc3QgdGlsZUggPSBpc1Nob3J0TGFuZHNjYXBlID8gNjAgOiBpc1BvcnRyYWl0ID8gNzYgOiA4NDtcblxuICAgIGNvbnN0IHRyYXlDZW50ZXJZID0gTWF0aC5taW4oXG4gICAgICBoIC0gdGlsZUggLyAyIC0gKGlzU2hvcnRMYW5kc2NhcGUgPyAxNCA6IDI2KSxcbiAgICAgIHByZXZpZXdZICsgKGlzU2hvcnRMYW5kc2NhcGUgPyA1NCA6IDg0KSArICgocm93cyAtIDEpICogKHRpbGVIICsgdGlsZUdhcFkpKSAvIDIsXG4gICAgKTtcblxuICAgIHRpbGVzLmZvckVhY2goKGRlZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKGlkeCAvIGNvbHMpO1xuICAgICAgY29uc3QgY29sID0gaWR4ICUgY29scztcbiAgICAgIGNvbnN0IGl0ZW1zSW5Sb3cgPSByb3cgPT09IHJvd3MgLSAxID8gdGlsZXMubGVuZ3RoIC0gcm93ICogY29scyA6IGNvbHM7XG4gICAgICBjb25zdCByb3dXID0gaXRlbXNJblJvdyAqIHRpbGVXICsgKGl0ZW1zSW5Sb3cgLSAxKSAqIHRpbGVHYXBYO1xuICAgICAgY29uc3QgdHggPSB3IC8gMiAtIHJvd1cgLyAyICsgdGlsZVcgLyAyICsgY29sICogKHRpbGVXICsgdGlsZUdhcFgpO1xuICAgICAgY29uc3QgdHkgPSB0cmF5Q2VudGVyWSAtICgocm93cyAtIDEpICogKHRpbGVIICsgdGlsZUdhcFkpKSAvIDIgKyByb3cgKiAodGlsZUggKyB0aWxlR2FwWSk7XG5cbiAgICAgIGNvbnN0IHR2ID0gdGhpcy5jcmVhdGVUaWxlVmlzdWFsKGRlZiwgdHgsIHR5LCB0aWxlVywgdGlsZUgsIGlzSXNvbGF0aW5nKTtcbiAgICAgIHRoaXMudGlsZVZpc3VhbHMucHVzaCh0dik7XG4gICAgICB0aGlzLnRyYXlDb250YWluZXI/LmFkZCh0di5jb250YWluZXIpO1xuICAgIH0pO1xuXG4gICAgLy8gUmUtYXBwbHkgcGxhY2VkIHRpbGVzIGlmIHJlc2l6aW5nIG1pZC1taXNzaW9uXG4gICAgaWYgKHByZXNlcnZlUGxhY2VkKSB7XG4gICAgICBwcmV2UGxhY2VkSWRzLmZvckVhY2goKHRpZCwgc2xvdElkeCkgPT4ge1xuICAgICAgICBpZiAoIXRpZCkgcmV0dXJuO1xuICAgICAgICBjb25zdCB0diA9IHRoaXMudGlsZVZpc3VhbHMuZmluZCgodCkgPT4gdC5kZWYuaWQgPT09IHRpZCk7XG4gICAgICAgIGNvbnN0IHN2ID0gdGhpcy5zbG90VmlzdWFsc1tzbG90SWR4XTtcbiAgICAgICAgaWYgKHR2ICYmIHN2KSB7XG4gICAgICAgICAgdGhpcy5wbGFjZWRbc2xvdElkeF0gPSB0di5kZWY7XG4gICAgICAgICAgc3YuZmlsbGVkVGlsZSA9IHR2O1xuICAgICAgICAgIHR2LnBsYWNlZFNsb3RJbmRleCA9IHNsb3RJZHg7XG4gICAgICAgICAgdHYuY29udGFpbmVyLnNldFBvc2l0aW9uKHN2LngsIHN2LnkpO1xuICAgICAgICAgIHRoaXMuZHJhd1Nsb3RHcmFwaGljcyhzdi5iZywgc3Yudywgc3YuaCwgUk9MRV9WSVNVQUxTW3R2LmRlZi5yb2xlXS5maWxsSGV4LCBpc0lzb2xhdGluZywgdHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgdGhpcy51cGRhdGVQcmV2aWV3U3RyaXAoKTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdUdXRvcmlhbFNwb3RsaWdodCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2xvdEdyYXBoaWNzKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGFjY2VudEhleDogbnVtYmVyLFxuICAgIGlzSXNvbGF0aW5nOiBib29sZWFuLFxuICAgIGZpbGxlZDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgZy5jbGVhcigpO1xuICAgIGcuZmlsbFN0eWxlKGZpbGxlZCA/IDB4MWUyOTNiIDogMHgwZjE3MmEsIGZpbGxlZCA/IDAuOTUgOiAwLjcyKTtcbiAgICBnLmxpbmVTdHlsZShmaWxsZWQgPyAzIDogMi41LCBhY2NlbnRIZXgsIGZpbGxlZCA/IDEgOiAwLjc1KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgaXNJc29sYXRpbmcgPyAxNiA6IDEyKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCBpc0lzb2xhdGluZyA/IDE2IDogMTIpO1xuXG4gICAgLy8gU3VidGxlIExlZ28gc3R1ZCBpbmRpY2F0b3JzIG9uIHRvcCBvZiBhZ2dsdXRpbmF0aXZlL2FmZml4IHNsb3RzXG4gICAgaWYgKCFpc0lzb2xhdGluZykge1xuICAgICAgZy5maWxsU3R5bGUoYWNjZW50SGV4LCBmaWxsZWQgPyAwLjkgOiAwLjQ1KTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KC13ICogMC4yNiwgLWggLyAyIC0gNSwgdyAqIDAuMTgsIDYsIDMpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QodyAqIDAuMDgsIC1oIC8gMiAtIDUsIHcgKiAwLjE4LCA2LCAzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVRpbGVWaXN1YWwoXG4gICAgZGVmOiBNb3JwaGVtZVRpbGVEZWYsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGlzSXNvbGF0aW5nOiBib29sZWFuLFxuICApOiBUaWxlVmlzdWFsIHtcbiAgICBjb25zdCByb2xlVmlzID0gUk9MRV9WSVNVQUxTW2RlZi5yb2xlXTtcbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoeCwgeSk7XG5cbiAgICBjb25zdCBnbG93UmluZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgY29uc3QgYmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgLy8gRHJhdyB2aWJyYW50IExlZ28tc3R5bGUgb3Igc3RlcHBpbmctc3RvbmUgdGlsZVxuICAgIGNvbnN0IHJhZGl1cyA9IGlzSXNvbGF0aW5nID8gMTYgOiAxMjtcbiAgICAvLyBTaGFkb3dcbiAgICBiZy5maWxsU3R5bGUoMHgwMDAwMDAsIDAuMjgpO1xuICAgIGJnLmZpbGxSb3VuZGVkUmVjdCgtdyAvIDIsIC1oIC8gMiArIDUsIHcsIGgsIHJhZGl1cyk7XG4gICAgLy8gTWFpbiBiYXNlIChkYXJrZXIgYmV2ZWwpXG4gICAgYmcuZmlsbFN0eWxlKHJvbGVWaXMuZGFya0hleCwgMSk7XG4gICAgYmcuZmlsbFJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCByYWRpdXMpO1xuICAgIC8vIEJyaWdodCB0b3AgZmFjZVxuICAgIGJnLmZpbGxTdHlsZShyb2xlVmlzLmZpbGxIZXgsIDEpO1xuICAgIGJnLmZpbGxSb3VuZGVkUmVjdCgtdyAvIDIgKyAyLCAtaCAvIDIgKyAyLCB3IC0gNCwgaCAtIDgsIHJhZGl1cyAtIDIpO1xuICAgIC8vIEdsb3NzeSB0b3AgaGlnaGxpZ2h0IHN0cmlwXG4gICAgYmcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjIyKTtcbiAgICBiZy5maWxsUm91bmRlZFJlY3QoLXcgLyAyICsgOCwgLWggLyAyICsgNSwgdyAtIDE2LCA4LCA0KTtcblxuICAgIC8vIExlZ28gc3R1ZHMgZm9yIGJvdW5kL2FnZ2x1dGluYXRpdmUgcGllY2VzXG4gICAgaWYgKGRlZi5ib3VuZCB8fCAhaXNJc29sYXRpbmcpIHtcbiAgICAgIGJnLmZpbGxTdHlsZShyb2xlVmlzLmZpbGxIZXgsIDEpO1xuICAgICAgYmcubGluZVN0eWxlKDIsIHJvbGVWaXMuZGFya0hleCwgMSk7XG4gICAgICBiZy5maWxsUm91bmRlZFJlY3QoLXcgKiAwLjI4LCAtaCAvIDIgLSA2LCB3ICogMC4yLCA4LCAzKTtcbiAgICAgIGJnLnN0cm9rZVJvdW5kZWRSZWN0KC13ICogMC4yOCwgLWggLyAyIC0gNiwgdyAqIDAuMiwgOCwgMyk7XG4gICAgICBiZy5maWxsUm91bmRlZFJlY3QodyAqIDAuMDgsIC1oIC8gMiAtIDYsIHcgKiAwLjIsIDgsIDMpO1xuICAgICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QodyAqIDAuMDgsIC1oIC8gMiAtIDYsIHcgKiAwLjIsIDgsIDMpO1xuICAgIH1cblxuICAgIGNvbnN0IHN1cmZhY2VUeHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTE0LCBkZWYuc3VyZmFjZSwge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IHcgPCAxMTAgPyAnMTlweCcgOiAnMjNweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIHN0cm9rZTogJyMwZjE3MmEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgZ2xvc3NUeHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMTAsIGBbJHtkZWYuZ2xvc3N9XWAsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6IHcgPCAxMTAgPyAnMTFweCcgOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnIzBmMTcyYScsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMjU1LDI1NSwyNTUsMC44OCknLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDUsIHk6IDEgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBtZWFuaW5nVHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIGggLyAyIC0gMTEsIGRlZi5tZWFuaW5nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmJlYicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29udGFpbmVyLmFkZChbZ2xvd1JpbmcsIGJnLCBzdXJmYWNlVHh0LCBnbG9zc1R4dCwgbWVhbmluZ1R4dF0pO1xuICAgIGNvbnRhaW5lci5zZXRTaXplKHcsIGgpO1xuICAgIGNvbnRhaW5lci5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUsIGRyYWdnYWJsZTogdHJ1ZSB9KTtcblxuICAgIGNvbnN0IHR2OiBUaWxlVmlzdWFsID0ge1xuICAgICAgZGVmLFxuICAgICAgY29udGFpbmVyLFxuICAgICAgYmcsXG4gICAgICBnbG93UmluZyxcbiAgICAgIGhvbWVYOiB4LFxuICAgICAgaG9tZVk6IHksXG4gICAgICB3LFxuICAgICAgaCxcbiAgICAgIHBsYWNlZFNsb3RJbmRleDogbnVsbCxcbiAgICAgIGRyYWdTdGFydFg6IHgsXG4gICAgICBkcmFnU3RhcnRZOiB5LFxuICAgICAgaXNEcmFnZ2luZzogZmFsc2UsXG4gICAgfTtcblxuICAgIGNvbnRhaW5lci5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5pbnB1dExvY2tlZCB8fCB0aGlzLm1pc3Npb25Tb2x2ZWQpIHJldHVybjtcbiAgICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0KCk7XG5cbiAgICAgIC8vIElmIGFscmVhZHkgcGxhY2VkIGluIGEgbG9ja2VkIGNvcnJlY3Qgc2xvdCwgYWxsb3cgZ2VudGxlIHB1bHNlXG4gICAgICBpZiAodHYucGxhY2VkU2xvdEluZGV4ICE9PSBudWxsKSByZXR1cm47XG5cbiAgICAgIHR2LmRyYWdTdGFydFggPSBjb250YWluZXIueDtcbiAgICAgIHR2LmRyYWdTdGFydFkgPSBjb250YWluZXIueTtcbiAgICAgIHR2LmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgdGhpcy50cmF5Q29udGFpbmVyPy5icmluZ1RvVG9wKGNvbnRhaW5lcik7XG4gICAgICBzb3VuZC5wbGF5KCdwaWNrdXAnKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGNvbnRhaW5lcixcbiAgICAgICAgc2NhbGVYOiAxLjA4LFxuICAgICAgICBzY2FsZVk6IDEuMDgsXG4gICAgICAgIGR1cmF0aW9uOiA5MCxcbiAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5vbignZHJhZycsIChfcG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIsIGRyYWdYOiBudW1iZXIsIGRyYWdZOiBudW1iZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLmlucHV0TG9ja2VkIHx8IHRoaXMubWlzc2lvblNvbHZlZCB8fCB0di5wbGFjZWRTbG90SW5kZXggIT09IG51bGwpIHJldHVybjtcbiAgICAgIGNvbnRhaW5lci54ID0gZHJhZ1g7XG4gICAgICBjb250YWluZXIueSA9IGRyYWdZO1xuICAgIH0pO1xuXG4gICAgY29udGFpbmVyLm9uKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICBpZiAoIXR2LmlzRHJhZ2dpbmcpIHJldHVybjtcbiAgICAgIHR2LmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIGlmICh0aGlzLmlucHV0TG9ja2VkIHx8IHRoaXMubWlzc2lvblNvbHZlZCB8fCB0di5wbGFjZWRTbG90SW5kZXggIT09IG51bGwpIHJldHVybjtcblxuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogY29udGFpbmVyLFxuICAgICAgICBzY2FsZVg6IDEsXG4gICAgICAgIHNjYWxlWTogMSxcbiAgICAgICAgZHVyYXRpb246IDEwMCxcbiAgICAgIH0pO1xuXG4gICAgICBjb25zdCBkaXN0TW92ZWQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKFxuICAgICAgICB0di5kcmFnU3RhcnRYLFxuICAgICAgICB0di5kcmFnU3RhcnRZLFxuICAgICAgICBjb250YWluZXIueCxcbiAgICAgICAgY29udGFpbmVyLnksXG4gICAgICApO1xuXG4gICAgICBpZiAoZGlzdE1vdmVkIDw9IDEyKSB7XG4gICAgICAgIC8vIFRhcCAvIENsaWNrLXRvLXNuYXAhXG4gICAgICAgIHRoaXMuaGFuZGxlVGFwVG9TbmFwKHR2KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIERyYWcgcmVsZWFzZTogY2hlY2sgbmVhcmVzdCBzbG90XG4gICAgICAgIHRoaXMuaGFuZGxlRHJvcFNuYXAodHYpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgcmV0dXJuIHR2O1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVUYXBUb1NuYXAodHY6IFRpbGVWaXN1YWwpOiB2b2lkIHtcbiAgICAvLyBEdXJpbmcgdHV0b3JpYWwsIGd1aWRlIHRvIHRoZSBhY3RpdmUgdHV0b3JpYWwgc2xvdCBpZiBpdCdzIHRoZSByZXF1ZXN0ZWQgdGlsZVxuICAgIGNvbnN0IHR1dFN0ZXBzID0gdGhpcy5jdXJyZW50TWlzc2lvbi50dXRvcmlhbFN0ZXBzO1xuICAgIGlmICh0dXRTdGVwcyAmJiB0aGlzLnR1dG9yaWFsU3RlcEluZGV4IDwgdHV0U3RlcHMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBzdGVwID0gdHV0U3RlcHNbdGhpcy50dXRvcmlhbFN0ZXBJbmRleF07XG4gICAgICBpZiAodHYuZGVmLmlkID09PSBzdGVwLnRpbGVJZCkge1xuICAgICAgICB0aGlzLnRyeVBsYWNlVGlsZUluU2xvdCh0diwgdGhpcy5zbG90VmlzdWFsc1tzdGVwLnNsb3RJbmRleF0pO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICAvLyBDbGlja2VkIHdyb25nIHRpbGUgZHVyaW5nIHR1dG9yaWFsIC0+IGdlbnRsZSBndWlkYW5jZSB3aXRob3V0IGxvc2luZyBtb3Zlc1xuICAgICAgdGhpcy53b2JibGVUaWxlSG9tZSh0dik7XG4gICAgICBzb3VuZC5wbGF5KCdlcnJvcicpO1xuICAgICAgZ2FtZUJ1cy5lbWl0KCdzY2VuZTpmZWVkYmFjaycsIHtcbiAgICAgICAgbWVzc2FnZTogc3RlcC5wcm9tcHQsXG4gICAgICAgIGtpbmQ6ICd3YXJuJyxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEZpbmQgZmlyc3QgZW1wdHkgc2xvdCB0aGF0IGFjY2VwdHMgdGhpcyBleGFjdCB0aWxlXG4gICAgY29uc3QgZXhhY3RTbG90ID0gdGhpcy5zbG90VmlzdWFscy5maW5kKFxuICAgICAgKHN2KSA9PlxuICAgICAgICBzdi5maWxsZWRUaWxlID09PSBudWxsICYmXG4gICAgICAgIHRoaXMuY3VycmVudE1pc3Npb24uc2xvdHNbc3YuaW5kZXhdLmFjY2VwdGVkVGlsZUlkID09PSB0di5kZWYuaWQsXG4gICAgKTtcbiAgICBpZiAoZXhhY3RTbG90KSB7XG4gICAgICB0aGlzLnRyeVBsYWNlVGlsZUluU2xvdCh0diwgZXhhY3RTbG90KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBPdGhlcndpc2UgdHJ5IHRoZSBmaXJzdCBlbXB0eSBzbG90IHNvIHRoZSBwbGF5ZXIgcmVjZWl2ZXMgY29uc3RydWN0aXZlIGZlZWRiYWNrXG4gICAgY29uc3QgZmlyc3RFbXB0eSA9IHRoaXMuc2xvdFZpc3VhbHMuZmluZCgoc3YpID0+IHN2LmZpbGxlZFRpbGUgPT09IG51bGwpO1xuICAgIGlmIChmaXJzdEVtcHR5KSB7XG4gICAgICB0aGlzLnRyeVBsYWNlVGlsZUluU2xvdCh0diwgZmlyc3RFbXB0eSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMud29iYmxlVGlsZUhvbWUodHYpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlRHJvcFNuYXAodHY6IFRpbGVWaXN1YWwpOiB2b2lkIHtcbiAgICBsZXQgY2xvc2VzdFNsb3Q6IFNsb3RWaXN1YWwgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdERpc3QgPSBJbmZpbml0eTtcblxuICAgIGZvciAoY29uc3Qgc3Ygb2YgdGhpcy5zbG90VmlzdWFscykge1xuICAgICAgaWYgKHN2LmZpbGxlZFRpbGUgIT09IG51bGwpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgZCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4odHYuY29udGFpbmVyLngsIHR2LmNvbnRhaW5lci55LCBzdi54LCBzdi55KTtcbiAgICAgIGlmIChkIDwgTWF0aC5tYXgoc3Yudywgc3YuaCkgKiAwLjk1ICYmIGQgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgIGNsb3Nlc3RTbG90ID0gc3Y7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGNsb3Nlc3RTbG90KSB7XG4gICAgICB0aGlzLnRyeVBsYWNlVGlsZUluU2xvdCh0diwgY2xvc2VzdFNsb3QpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJldHVyblRpbGVIb21lKHR2KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyeVBsYWNlVGlsZUluU2xvdCh0djogVGlsZVZpc3VhbCwgc3Y6IFNsb3RWaXN1YWwpOiB2b2lkIHtcbiAgICBjb25zdCBzbG90RGVmID0gdGhpcy5jdXJyZW50TWlzc2lvbi5zbG90c1tzdi5pbmRleF07XG5cbiAgICBpZiAoc2xvdERlZi5hY2NlcHRlZFRpbGVJZCA9PT0gdHYuZGVmLmlkKSB7XG4gICAgICB0aGlzLnNuYXBUaWxlVG9TbG90KHR2LCBzdiwgZmFsc2UpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBXcm9uZyB0aWxlIG9yIHdyb25nIHNsb3QhXG4gICAgICB0aGlzLm1vdmVzTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMubW92ZXNMZWZ0IC0gMSk7XG4gICAgICBzb3VuZC5wbGF5KCdlcnJvcicpO1xuICAgICAgdGhpcy53b2JibGVUaWxlSG9tZSh0dik7XG5cbiAgICAgIC8vIEdpdmUgY2xlYXIsIGVuY291cmFnaW5nIEstMTIgZGlhZ25vc3RpYyBoaW50XG4gICAgICBjb25zdCBiZWxvbmdzRWxzZXdoZXJlID0gdGhpcy5jdXJyZW50TWlzc2lvbi5zbG90cy5zb21lKFxuICAgICAgICAocykgPT4gcy5hY2NlcHRlZFRpbGVJZCA9PT0gdHYuZGVmLmlkLFxuICAgICAgKTtcbiAgICAgIGNvbnN0IGhpbnRNc2cgPSBiZWxvbmdzRWxzZXdoZXJlXG4gICAgICAgID8gYENsb3NlISBcIiR7dHYuZGVmLnN1cmZhY2V9XCIgYmVsb25ncyBpbiBhIGRpZmZlcmVudCBzbG90LiAke3Nsb3REZWYuc2xvdEhpbnR9YFxuICAgICAgICA6IGBOb3QgcXVpdGUhIFwiJHt0di5kZWYuc3VyZmFjZX1cIiBbJHt0di5kZWYuZ2xvc3N9XSBpc24ndCBuZWVkZWQgaGVyZS4gJHtzbG90RGVmLnNsb3RIaW50fWA7XG5cbiAgICAgIGdhbWVCdXMuZW1pdCgnc2NlbmU6ZmVlZGJhY2snLCB7IG1lc3NhZ2U6IGhpbnRNc2csIGtpbmQ6ICd3YXJuJyB9KTtcbiAgICAgIHRoaXMuZW1pdEJvYXJkVXBkYXRlKCdzY2VuZTpjaGFpblVwZGF0ZWQnKTtcblxuICAgICAgaWYgKHRoaXMubW92ZXNMZWZ0IDw9IDApIHtcbiAgICAgICAgdGhpcy5pbnB1dExvY2tlZCA9IHRydWU7XG4gICAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCgzNTAsICgpID0+IHtcbiAgICAgICAgICBnYW1lQnVzLmVtaXQoJ3NjZW5lOm91dE9mTW92ZXMnLCB7IG1pc3Npb246IHRoaXMuY3VycmVudE1pc3Npb24gfSk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc25hcFRpbGVUb1Nsb3QodHY6IFRpbGVWaXN1YWwsIHN2OiBTbG90VmlzdWFsLCBpbnN0YW50OiBib29sZWFuKTogdm9pZCB7XG4gICAgdHYucGxhY2VkU2xvdEluZGV4ID0gc3YuaW5kZXg7XG4gICAgc3YuZmlsbGVkVGlsZSA9IHR2O1xuICAgIHRoaXMucGxhY2VkW3N2LmluZGV4XSA9IHR2LmRlZjtcbiAgICBjb25zdCBpc0lzb2xhdGluZyA9IHRoaXMuY3VycmVudE1pc3Npb24uam9pbmVyID09PSAnICc7XG4gICAgY29uc3Qgcm9sZVZpcyA9IFJPTEVfVklTVUFMU1t0di5kZWYucm9sZV07XG5cbiAgICB0aGlzLmRyYXdTbG90R3JhcGhpY3Moc3YuYmcsIHN2LncsIHN2LmgsIHJvbGVWaXMuZmlsbEhleCwgaXNJc29sYXRpbmcsIHRydWUpO1xuXG4gICAgaWYgKGluc3RhbnQpIHtcbiAgICAgIHR2LmNvbnRhaW5lci5zZXRQb3NpdGlvbihzdi54LCBzdi55KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogdHYuY29udGFpbmVyLFxuICAgICAgICB4OiBzdi54LFxuICAgICAgICB5OiBzdi55LFxuICAgICAgICBkdXJhdGlvbjogMTgwLFxuICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFNwYXJrbGUgR2xvdyBQdWxzZSArIENoaW1lIVxuICAgIGNvbnN0IGZpbGxlZENvdW50ID0gdGhpcy5wbGFjZWQuZmlsdGVyKEJvb2xlYW4pLmxlbmd0aDtcbiAgICBpZiAoIWluc3RhbnQpIHtcbiAgICAgIHNvdW5kLnBsYXkoJ3NuYXAnLCAwLjk2ICsgZmlsbGVkQ291bnQgKiAwLjA2KTtcbiAgICAgIHNvdW5kLnBsYXkoJ3NwYXJrbGUnLCAxLjAgKyBmaWxsZWRDb3VudCAqIDAuMDgpO1xuICAgICAgdGhpcy50cmlnZ2VyU3BhcmtsZUdsb3codHYsIHJvbGVWaXMuZmlsbEhleCk7XG4gICAgICB0aGlzLmJvdW5jZU1hc2NvdCgpO1xuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgdHV0b3JpYWwgc3RlcCBpZiBhcHBsaWNhYmxlXG4gICAgaWYgKHRoaXMuY3VycmVudE1pc3Npb24udHV0b3JpYWxTdGVwcykge1xuICAgICAgd2hpbGUgKFxuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4IDwgdGhpcy5jdXJyZW50TWlzc2lvbi50dXRvcmlhbFN0ZXBzLmxlbmd0aCAmJlxuICAgICAgICB0aGlzLnBsYWNlZFt0aGlzLmN1cnJlbnRNaXNzaW9uLnR1dG9yaWFsU3RlcHNbdGhpcy50dXRvcmlhbFN0ZXBJbmRleF0uc2xvdEluZGV4XSAhPT0gbnVsbFxuICAgICAgKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXgrKztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVByZXZpZXdTdHJpcCgpO1xuICAgIHRoaXMuZHJhd1R1dG9yaWFsU3BvdGxpZ2h0KCk7XG4gICAgdGhpcy5lbWl0Qm9hcmRVcGRhdGUoJ3NjZW5lOmNoYWluVXBkYXRlZCcpO1xuXG4gICAgLy8gQ2hlY2sgaWYgZnVsbCBjaGFpbiBpcyBjb21wbGV0ZSFcbiAgICBpZiAodGhpcy5wbGFjZWQuZXZlcnkoKHApID0+IHAgIT09IG51bGwpKSB7XG4gICAgICB0aGlzLmhhbmRsZU1pc3Npb25Db21wbGV0ZShpbnN0YW50KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJTcGFya2xlR2xvdyh0djogVGlsZVZpc3VhbCwgY29sb3JIZXg6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIEJyaWdodCBjb2xvciBwdWxzZSByaW5nIGFyb3VuZCB0aWxlXG4gICAgdHYuZ2xvd1JpbmcuY2xlYXIoKTtcbiAgICB0di5nbG93UmluZy5saW5lU3R5bGUoNiwgMHhmZmZmZmYsIDAuOTUpO1xuICAgIHR2Lmdsb3dSaW5nLnN0cm9rZVJvdW5kZWRSZWN0KC10di53IC8gMiAtIDQsIC10di5oIC8gMiAtIDQsIHR2LncgKyA4LCB0di5oICsgOCwgMTYpO1xuICAgIHR2Lmdsb3dSaW5nLnNldEFscGhhKDEpO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHR2Lmdsb3dSaW5nLFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogNDYwLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdHYuY29udGFpbmVyLFxuICAgICAgc2NhbGVYOiAxLjEyLFxuICAgICAgc2NhbGVZOiAxLjEyLFxuICAgICAgZHVyYXRpb246IDEzMCxcbiAgICAgIHlveW86IHRydWUsXG4gICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICB9KTtcblxuICAgIHRoaXMuc3Bhd25TcGFya2xlQnVyc3QodHYuY29udGFpbmVyLngsIHR2LmNvbnRhaW5lci55LCBjb2xvckhleCwgMTQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blNwYXJrbGVCdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3JIZXg6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0wLjIsIDAuMik7XG4gICAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDM2LCA5Mik7XG4gICAgICBjb25zdCBzdGFyID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwgJ3NwYXJrbGVfc3RhcicpO1xuICAgICAgc3Rhci5zZXREZXB0aCg0MCk7XG4gICAgICBzdGFyLnNldFRpbnQoaSAlIDIgPT09IDAgPyAweGZlZjA4YSA6IGNvbG9ySGV4KTtcbiAgICAgIHN0YXIuc2V0U2NhbGUoUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMzUsIDAuNzUpKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHN0YXIsXG4gICAgICAgIHg6IHggKyBNYXRoLmNvcyhhbmdsZSkgKiBkaXN0LFxuICAgICAgICB5OiB5ICsgTWF0aC5zaW4oYW5nbGUpICogZGlzdCxcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIHNjYWxlOiAwLjEsXG4gICAgICAgIGFuZ2xlOiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0xODAsIDE4MCksXG4gICAgICAgIGR1cmF0aW9uOiBQaGFzZXIuTWF0aC5CZXR3ZWVuKDM2MCwgNjIwKSxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBzdGFyLmRlc3Ryb3koKSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYm91bmNlTWFzY290KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5tYXNjb3QgfHwgIXRoaXMubWFzY290LnZpc2libGUpIHJldHVybjtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5tYXNjb3QsXG4gICAgICB5OiB0aGlzLnNjYWxlLmhlaWdodCAtIDYsXG4gICAgICBkdXJhdGlvbjogMTYwLFxuICAgICAgeW95bzogdHJ1ZSxcbiAgICAgIGVhc2U6ICdTaW5lLmVhc2VPdXQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZXR1cm5UaWxlSG9tZSh0djogVGlsZVZpc3VhbCk6IHZvaWQge1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0di5jb250YWluZXIsXG4gICAgICB4OiB0di5ob21lWCxcbiAgICAgIHk6IHR2LmhvbWVZLFxuICAgICAgZHVyYXRpb246IDIwMCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB3b2JibGVUaWxlSG9tZSh0djogVGlsZVZpc3VhbCk6IHZvaWQge1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0di5jb250YWluZXIsXG4gICAgICB4OiB0di5jb250YWluZXIueCArIDEyLFxuICAgICAgZHVyYXRpb246IDU1LFxuICAgICAgeW95bzogdHJ1ZSxcbiAgICAgIHJlcGVhdDogMixcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHRoaXMucmV0dXJuVGlsZUhvbWUodHYpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQcmV2aWV3U3RyaXAoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnByZXZpZXdUZXh0IHx8ICF0aGlzLnByZXZpZXdQbGF0ZSkgcmV0dXJuO1xuICAgIGNvbnN0IGNvbWJpbmVkID0gYnVpbGRDb21iaW5lZFN1cmZhY2UodGhpcy5jdXJyZW50TWlzc2lvbiwgdGhpcy5wbGFjZWQpO1xuICAgIGNvbnN0IGxhYmVsID0gY29tYmluZWRcbiAgICAgID8gdGhpcy5jdXJyZW50TWlzc2lvbi5qb2luZXIgPT09ICcgJ1xuICAgICAgICA/IGBQaHJhc2U6ICAke2NvbWJpbmVkfWBcbiAgICAgICAgOiBgV29yZCBDaGFpbjogICR7Y29tYmluZWR9YFxuICAgICAgOiB0aGlzLmN1cnJlbnRNaXNzaW9uLmpvaW5lciA9PT0gJyAnXG4gICAgICAgID8gJ1NuYXAgZnJlZSBoZWxwZXIgd29yZHMgb250byB0aGUgc3RvbmVzIGFib3ZlISdcbiAgICAgICAgOiAnU25hcCBtb3JwaGVtZSBMZWdvIGJyaWNrcyBpbnRvIHRoZSBjaGFpbiBhYm92ZSEnO1xuXG4gICAgdGhpcy5wcmV2aWV3VGV4dC5zZXRUZXh0KGxhYmVsKTtcbiAgICBjb25zdCBib3VuZHMgPSB0aGlzLnByZXZpZXdUZXh0LmdldEJvdW5kcygpO1xuICAgIHRoaXMucHJldmlld1BsYXRlLmNsZWFyKCk7XG4gICAgdGhpcy5wcmV2aWV3UGxhdGUuZmlsbFN0eWxlKDB4MGYxNzJhLCAwLjgyKTtcbiAgICB0aGlzLnByZXZpZXdQbGF0ZS5saW5lU3R5bGUoMiwgY29tYmluZWQgPyAweGZiYmYyNCA6IDB4NDc1NTY5LCAwLjkpO1xuICAgIHRoaXMucHJldmlld1BsYXRlLmZpbGxSb3VuZGVkUmVjdChcbiAgICAgIGJvdW5kcy54IC0gMTYsXG4gICAgICBib3VuZHMueSAtIDYsXG4gICAgICBib3VuZHMud2lkdGggKyAzMixcbiAgICAgIGJvdW5kcy5oZWlnaHQgKyAxMixcbiAgICAgIDEyLFxuICAgICk7XG4gICAgdGhpcy5wcmV2aWV3UGxhdGUuc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICBib3VuZHMueCAtIDE2LFxuICAgICAgYm91bmRzLnkgLSA2LFxuICAgICAgYm91bmRzLndpZHRoICsgMzIsXG4gICAgICBib3VuZHMuaGVpZ2h0ICsgMTIsXG4gICAgICAxMixcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VHV0b3JpYWxTcG90bGlnaHQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnR1dG9yaWFsUmluZykgcmV0dXJuO1xuICAgIHRoaXMudHV0b3JpYWxSaW5nLmNsZWFyKCk7XG4gICAgY29uc3Qgc3RlcHMgPSB0aGlzLmN1cnJlbnRNaXNzaW9uLnR1dG9yaWFsU3RlcHM7XG4gICAgaWYgKCFzdGVwcyB8fCB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID49IHN0ZXBzLmxlbmd0aCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc3RlcCA9IHN0ZXBzW3RoaXMudHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgIGNvbnN0IHRhcmdldFRpbGUgPSB0aGlzLnRpbGVWaXN1YWxzLmZpbmQoKHQpID0+IHQuZGVmLmlkID09PSBzdGVwLnRpbGVJZCk7XG4gICAgY29uc3QgdGFyZ2V0U2xvdCA9IHRoaXMuc2xvdFZpc3VhbHNbc3RlcC5zbG90SW5kZXhdO1xuICAgIGlmICghdGFyZ2V0VGlsZSB8fCAhdGFyZ2V0U2xvdCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDYpO1xuICAgIHRoaXMudHV0b3JpYWxSaW5nLmxpbmVTdHlsZSg0LCAweGZlZjA4YSwgcHVsc2UpO1xuICAgIHRoaXMudHV0b3JpYWxSaW5nLnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgdGFyZ2V0VGlsZS5jb250YWluZXIueCAtIHRhcmdldFRpbGUudyAvIDIgLSA2LFxuICAgICAgdGFyZ2V0VGlsZS5jb250YWluZXIueSAtIHRhcmdldFRpbGUuaCAvIDIgLSA2LFxuICAgICAgdGFyZ2V0VGlsZS53ICsgMTIsXG4gICAgICB0YXJnZXRUaWxlLmggKyAxMixcbiAgICAgIDE2LFxuICAgICk7XG4gICAgdGhpcy50dXRvcmlhbFJpbmcuc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICB0YXJnZXRTbG90LnggLSB0YXJnZXRTbG90LncgLyAyIC0gNixcbiAgICAgIHRhcmdldFNsb3QueSAtIHRhcmdldFNsb3QuaCAvIDIgLSA2LFxuICAgICAgdGFyZ2V0U2xvdC53ICsgMTIsXG4gICAgICB0YXJnZXRTbG90LmggKyAxMixcbiAgICAgIDE2LFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZU1pc3Npb25Db21wbGV0ZShpbnN0YW50OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5taXNzaW9uU29sdmVkID0gdHJ1ZTtcbiAgICB0aGlzLmlucHV0TG9ja2VkID0gdHJ1ZTtcbiAgICB0aGlzLnR1dG9yaWFsUmluZz8uY2xlYXIoKTtcblxuICAgIGNvbnN0IGNvbWJpbmVkU3VyZmFjZSA9IGJ1aWxkQ29tYmluZWRTdXJmYWNlKHRoaXMuY3VycmVudE1pc3Npb24sIHRoaXMucGxhY2VkKTtcbiAgICBjb25zdCBnbG9zc1N0cmluZyA9IGJ1aWxkR2xvc3NTdHJpbmcodGhpcy5jdXJyZW50TWlzc2lvbiwgdGhpcy5wbGFjZWQpO1xuXG4gICAgY29uc3QgcHJvZyA9IHRoaXMub25NaXNzaW9uV29uXG4gICAgICA/IHRoaXMub25NaXNzaW9uV29uKHRoaXMuY3VycmVudE1pc3Npb24sIHRoaXMubW92ZXNMZWZ0KVxuICAgICAgOiB7IHJld2FyZExQOiB0aGlzLmN1cnJlbnRNaXNzaW9uLnJld2FyZExQLCBib251c0xQOiAwLCBpc0ZpcnN0Q2xlYXI6IHRydWUgfTtcblxuICAgIGlmICghaW5zdGFudCkge1xuICAgICAgc291bmQucGxheSgnY29tcGxldGUnKTtcbiAgICAgIC8vIENhc2NhZGUgc3BhcmtsZSB3YXZlIGFjcm9zcyB0aGUgY29tcGxldGVkIHdvcmQgY2hhaW4hXG4gICAgICB0aGlzLnNsb3RWaXN1YWxzLmZvckVhY2goKHN2LCBpZHgpID0+IHtcbiAgICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKGlkeCAqIDEyMCwgKCkgPT4ge1xuICAgICAgICAgIGlmIChzdi5maWxsZWRUaWxlKSB7XG4gICAgICAgICAgICB0aGlzLnRyaWdnZXJTcGFya2xlR2xvdyhzdi5maWxsZWRUaWxlLCBST0xFX1ZJU1VBTFNbc3YuZmlsbGVkVGlsZS5kZWYucm9sZV0uZmlsbEhleCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IGRlbGF5ID0gaW5zdGFudCA/IDUwIDogNzIwO1xuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbChkZWxheSwgKCkgPT4ge1xuICAgICAgZ2FtZUJ1cy5lbWl0KCdzY2VuZTptaXNzaW9uQ29tcGxldGUnLCB7XG4gICAgICAgIG1pc3Npb246IHRoaXMuY3VycmVudE1pc3Npb24sXG4gICAgICAgIGNvbWJpbmVkU3VyZmFjZSxcbiAgICAgICAgZ2xvc3NTdHJpbmcsXG4gICAgICAgIHJld2FyZExQOiBwcm9nLnJld2FyZExQLFxuICAgICAgICBib251c0xQOiBwcm9nLmJvbnVzTFAsXG4gICAgICAgIGlzRmlyc3RDbGVhcjogcHJvZy5pc0ZpcnN0Q2xlYXIsXG4gICAgICAgIGhhc05leHQ6IHRoaXMuY3VycmVudE1pc3Npb24uaW5kZXggPCBNSVNTSU9OUy5sZW5ndGggLSAxLFxuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGVtaXRCb2FyZFVwZGF0ZShldmVudDogJ3NjZW5lOm1pc3Npb25Mb2FkZWQnIHwgJ3NjZW5lOmNoYWluVXBkYXRlZCcpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwcyA9IHRoaXMuY3VycmVudE1pc3Npb24udHV0b3JpYWxTdGVwcztcbiAgICBjb25zdCB0dXRvcmlhbFByb21wdCA9XG4gICAgICBzdGVwcyAmJiB0aGlzLnR1dG9yaWFsU3RlcEluZGV4IDwgc3RlcHMubGVuZ3RoXG4gICAgICAgID8gc3RlcHNbdGhpcy50dXRvcmlhbFN0ZXBJbmRleF0ucHJvbXB0XG4gICAgICAgIDogbnVsbDtcblxuICAgIGdhbWVCdXMuZW1pdChldmVudCwge1xuICAgICAgbWlzc2lvbjogdGhpcy5jdXJyZW50TWlzc2lvbixcbiAgICAgIG1vdmVzTGVmdDogdGhpcy5tb3Zlc0xlZnQsXG4gICAgICBwbGFjZWQ6IFsuLi50aGlzLnBsYWNlZF0sXG4gICAgICB0dXRvcmlhbFByb21wdCxcbiAgICB9KTtcbiAgICBnYW1lQnVzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnKTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcblxuICAgIC8vIEFuaW1hdGUgd2FybSBmbG9hdGluZyBkdXN0IG1vdGVzXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmR1c3RQYXJ0aWNsZXMpIHtcbiAgICAgIHAuc3ByaXRlLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC5zcHJpdGUueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnNwcml0ZS5hbHBoYSA9IHAuYmFzZUFscGhhICogKDAuNjUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMiArIHAucGhhc2UpKTtcbiAgICAgIGlmIChwLnNwcml0ZS55IDwgLTEwKSBwLnNwcml0ZS55ID0gaCArIDEwO1xuICAgICAgaWYgKHAuc3ByaXRlLnggPCAtMTApIHAuc3ByaXRlLnggPSB3ICsgMTA7XG4gICAgICBpZiAocC5zcHJpdGUueCA+IHcgKyAxMCkgcC5zcHJpdGUueCA9IC0xMDtcbiAgICB9XG5cbiAgICAvLyBQdWxzZSB0dXRvcmlhbCBzcG90bGlnaHQgcmluZyBzbW9vdGhseVxuICAgIGlmIChcbiAgICAgIHRoaXMuY3VycmVudE1pc3Npb24udHV0b3JpYWxTdGVwcyAmJlxuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA8IHRoaXMuY3VycmVudE1pc3Npb24udHV0b3JpYWxTdGVwcy5sZW5ndGggJiZcbiAgICAgICF0aGlzLm1pc3Npb25Tb2x2ZWRcbiAgICApIHtcbiAgICAgIHRoaXMuZHJhd1R1dG9yaWFsU3BvdGxpZ2h0KCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgRklFTERfTk9URVMsXG4gIE1JU1NJT05TLFxuICBSRUdJT05TLFxuICBXSVpBUkRTLFxuICBpc1JlZ2lvblVubG9ja2VkLFxufSBmcm9tICcuLi9kYXRhL2N1cnJpY3VsdW0nO1xuaW1wb3J0IHsgZ2FtZUJ1cyB9IGZyb20gJy4uL2V2ZW50cyc7XG5pbXBvcnQgeyBzb3VuZCB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IE1pc3Npb25EZWYsIE1vcnBoZW1lVGlsZURlZiwgU2F2ZURhdGEsIFdpemFyZERlZiB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIG1pc3Npb25IZWFkZXJXcmFwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pc3Npb24taGVhZGVyLXdyYXAnKSE7XG4gIHByaXZhdGUgdHV0b3JpYWxCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFyJykhO1xuICBwcml2YXRlIGZlZWRiYWNrVG9hc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stdG9hc3QnKSE7XG5cbiAgcHJpdmF0ZSBodWRSZWdpb25MYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmVnaW9uLWxhYmVsJykhO1xuICBwcml2YXRlIGh1ZE1vdmVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1tb3ZlcycpITtcbiAgcHJpdmF0ZSBodWRMcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbHAnKSE7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpITtcblxuICBwcml2YXRlIGJhZGdlVHlwb2xvZ3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFkZ2UtdHlwb2xvZ3knKSE7XG4gIHByaXZhdGUgYmFkZ2VMYW5ndWFnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYWRnZS1sYW5ndWFnZScpITtcbiAgcHJpdmF0ZSB0YXJnZXRTZW50ZW5jZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YXJnZXQtc2VudGVuY2UnKSE7XG4gIHByaXZhdGUgZ2xvc3NTdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zcy1zdHJpcCcpITtcblxuICBwcml2YXRlIHdpemFyZE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgd2l6YXJkVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLXRpdGxlJykhO1xuICBwcml2YXRlIHdpemFyZEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpemFyZC1iYWRnZScpITtcbiAgcHJpdmF0ZSB3aXphcmREZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpemFyZC1kZXNjJykhO1xuICBwcml2YXRlIHdpemFyZEV4YW1wbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLWV4YW1wbGUnKSE7XG5cbiAgcHJpdmF0ZSBub3Rlc092ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbm90ZXMtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBub3Rlc0xwQ291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbm90ZXMtbHAtY291bnQnKSE7XG4gIHByaXZhdGUgbm90ZXNMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25vdGVzLWxpc3QnKSE7XG5cbiAgcHJpdmF0ZSBtYXBPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hcC1vdmVybGF5JykhO1xuICBwcml2YXRlIG1hcFJlZ2lvbnNMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hcC1yZWdpb25zLWxpc3QnKSE7XG5cbiAgcHJpdmF0ZSByZXN1bHRPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1vdmVybGF5JykhO1xuICBwcml2YXRlIHJlc3VsdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC10aXRsZScpITtcbiAgcHJpdmF0ZSByZXN1bHRXb3JkRGlzcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtd29yZC1kaXNwbGF5JykhO1xuICBwcml2YXRlIHJlc3VsdFRha2Vhd2F5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC10YWtlYXdheScpITtcbiAgcHJpdmF0ZSByZXN1bHRSZXdhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXJld2FyZCcpITtcbiAgcHJpdmF0ZSBidG5SZXN1bHRQcmltYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN1bHQtcHJpbWFyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3VsdFNlY29uZGFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdWx0LXNlY29uZGFyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2F2ZVJlZjogKCkgPT4gU2F2ZURhdGE7XG4gIHByaXZhdGUgb25VbmxvY2tOb3RlOiAobm90ZUlkOiBzdHJpbmcsIGNvc3Q6IG51bWJlcikgPT4gYm9vbGVhbjtcbiAgcHJpdmF0ZSBvbk1vZGFsVG9nZ2xlOiAob3BlbjogYm9vbGVhbikgPT4gdm9pZDtcbiAgcHJpdmF0ZSByZXN1bHRNb2RlOiAnY29tcGxldGUnIHwgJ291dE9mTW92ZXMnID0gJ2NvbXBsZXRlJztcblxuICBjb25zdHJ1Y3RvcihcbiAgICBnZXRTYXZlOiAoKSA9PiBTYXZlRGF0YSxcbiAgICBvblVubG9ja05vdGU6IChub3RlSWQ6IHN0cmluZywgY29zdDogbnVtYmVyKSA9PiBib29sZWFuLFxuICAgIG9uTW9kYWxUb2dnbGU6IChvcGVuOiBib29sZWFuKSA9PiB2b2lkLFxuICApIHtcbiAgICB0aGlzLnNhdmVSZWYgPSBnZXRTYXZlO1xuICAgIHRoaXMub25VbmxvY2tOb3RlID0gb25VbmxvY2tOb3RlO1xuICAgIHRoaXMub25Nb2RhbFRvZ2dsZSA9IG9uTW9kYWxUb2dnbGU7XG4gICAgdGhpcy5iaW5kRG9tRXZlbnRzKCk7XG4gICAgdGhpcy5iaW5kQnVzRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmREb21FdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhO1xuICAgIGNvbnN0IHRyaWdnZXJTdGFydCA9ICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSByZXR1cm47XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLm1pc3Npb25IZWFkZXJXcmFwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgZ2FtZUJ1cy5lbWl0KCd1aTpzdGFydEdhbWUnKTtcbiAgICB9O1xuICAgIHN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICB0cmlnZ2VyU3RhcnQoKTtcbiAgICB9KTtcbiAgICAvLyBBbGxvdyB0YXBwaW5nIGFueXdoZXJlIG9uIHRpdGxlIGNhcmQgYmFja2Ryb3AgdG8gc3RhcnQgb24gcGhvbmVzXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0cmlnZ2VyU3RhcnQoKSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXdpemFyZC1vaycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLndpemFyZE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNldE1vZGFsT3BlbihmYWxzZSk7XG4gICAgICBnYW1lQnVzLmVtaXQoJ3VpOndpemFyZENsb3NlZCcpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ub3RlcycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnJlbmRlck5vdGVzTW9kYWwoKTtcbiAgICAgIHRoaXMubm90ZXNPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zZXRNb2RhbE9wZW4odHJ1ZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5vdGVzLWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMubm90ZXNPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zZXRNb2RhbE9wZW4oZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tYXAnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5yZW5kZXJNYXBNb2RhbCgpO1xuICAgICAgdGhpcy5tYXBPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zZXRNb2RhbE9wZW4odHJ1ZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1hcC1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm1hcE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNldE1vZGFsT3BlbihmYWxzZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhpbnQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5KCdjbGljaycpO1xuICAgICAgZ2FtZUJ1cy5lbWl0KCd1aTpyZXF1ZXN0SGludCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBzb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgICBnYW1lQnVzLmVtaXQoJ3VpOnRvZ2dsZU11dGUnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdWx0UHJpbWFyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNldE1vZGFsT3BlbihmYWxzZSk7XG4gICAgICBpZiAodGhpcy5yZXN1bHRNb2RlID09PSAnb3V0T2ZNb3ZlcycpIHtcbiAgICAgICAgZ2FtZUJ1cy5lbWl0KCd1aTpyZXRyeU1pc3Npb24nKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhbWVCdXMuZW1pdCgndWk6bmV4dE1pc3Npb24nKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdWx0U2Vjb25kYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMucmVzdWx0T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2V0TW9kYWxPcGVuKGZhbHNlKTtcbiAgICAgIGlmICh0aGlzLnJlc3VsdE1vZGUgPT09ICdvdXRPZk1vdmVzJykge1xuICAgICAgICB0aGlzLnJlbmRlck5vdGVzTW9kYWwoKTtcbiAgICAgICAgdGhpcy5ub3Rlc092ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuc2V0TW9kYWxPcGVuKHRydWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2FtZUJ1cy5lbWl0KCd1aTpyZXRyeU1pc3Npb24nKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIGFjY2Vzc2liaWxpdHk6IEVudGVyIC8gU3BhY2UgZGlzbWlzc2VzIGFjdGl2ZSB3aXphcmQgb3IgYWR2YW5jZXMgcmVzdWx0XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgaWYgKCF0aGlzLndpemFyZE92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXdpemFyZC1vaycpPy5jbGljaygpO1xuICAgICAgICB9IGVsc2UgaWYgKCF0aGlzLnJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmJ0blJlc3VsdFByaW1hcnkuY2xpY2soKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIGlmICghdGhpcy5ub3Rlc092ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbm90ZXMtY2xvc2UnKT8uY2xpY2soKTtcbiAgICAgICAgfSBlbHNlIGlmICghdGhpcy5tYXBPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1hcC1jbG9zZScpPy5jbGljaygpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNldE1vZGFsT3BlbihvcGVuOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgdGl0bGVIaWRkZW4gPSB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICAgIGlmICh0aXRsZUhpZGRlbikge1xuICAgICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgb3Blbik7XG4gICAgICB0aGlzLm1pc3Npb25IZWFkZXJXcmFwLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIG9wZW4pO1xuICAgIH1cbiAgICB0aGlzLm9uTW9kYWxUb2dnbGUob3Blbik7XG4gIH1cblxuICBwcml2YXRlIGJpbmRCdXNFdmVudHMoKTogdm9pZCB7XG4gICAgZ2FtZUJ1cy5vbignc2NlbmU6bWlzc2lvbkxvYWRlZCcsICh7IG1pc3Npb24sIG1vdmVzTGVmdCwgcGxhY2VkLCB0dXRvcmlhbFByb21wdCB9KSA9PiB7XG4gICAgICB0aGlzLnVwZGF0ZU1pc3Npb25IZWFkZXIobWlzc2lvbiwgbW92ZXNMZWZ0LCBwbGFjZWQsIHR1dG9yaWFsUHJvbXB0KTtcbiAgICAgIHRoaXMucmVmcmVzaENvdW50ZXJzKCk7XG4gICAgfSk7XG5cbiAgICBnYW1lQnVzLm9uKCdzY2VuZTpjaGFpblVwZGF0ZWQnLCAoeyBtaXNzaW9uLCBtb3Zlc0xlZnQsIHBsYWNlZCwgdHV0b3JpYWxQcm9tcHQgfSkgPT4ge1xuICAgICAgdGhpcy51cGRhdGVNaXNzaW9uSGVhZGVyKG1pc3Npb24sIG1vdmVzTGVmdCwgcGxhY2VkLCB0dXRvcmlhbFByb21wdCk7XG4gICAgICB0aGlzLnJlZnJlc2hDb3VudGVycygpO1xuICAgIH0pO1xuXG4gICAgZ2FtZUJ1cy5vbignc2NlbmU6ZmVlZGJhY2snLCAoeyBtZXNzYWdlLCBraW5kIH0pID0+IHtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KG1lc3NhZ2UsIGtpbmQpO1xuICAgIH0pO1xuXG4gICAgZ2FtZUJ1cy5vbihcbiAgICAgICdzY2VuZTptaXNzaW9uQ29tcGxldGUnLFxuICAgICAgKHsgbWlzc2lvbiwgY29tYmluZWRTdXJmYWNlLCBnbG9zc1N0cmluZywgcmV3YXJkTFAsIGJvbnVzTFAsIGlzRmlyc3RDbGVhciwgaGFzTmV4dCB9KSA9PiB7XG4gICAgICAgIHRoaXMucmVmcmVzaENvdW50ZXJzKCk7XG4gICAgICAgIHRoaXMucmVzdWx0TW9kZSA9ICdjb21wbGV0ZSc7XG4gICAgICAgIHRoaXMucmVzdWx0VGl0bGUudGV4dENvbnRlbnQgPSBoYXNOZXh0ID8gJ1x1MjcyOCBDaGFpbiBEZWNvZGVkIScgOiAnXHVEODNDXHVERkM2IEZpZWxkd29yayBDb21wbGV0ZSEnO1xuICAgICAgICB0aGlzLnJlc3VsdFdvcmREaXNwbGF5LmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjI0cHg7Y29sb3I6I2ZkZTY4YTtmb250LWZhbWlseTonTGlsaXRhT25lJyxzYW5zLXNlcmlmO1wiPiR7Y29tYmluZWRTdXJmYWNlfTwvZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTVweDtjb2xvcjojOTNjNWZkO1wiPiR7Z2xvc3NTdHJpbmd9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImV4YW1wbGUtbm90ZVwiPiR7bWlzc2lvbi50YXJnZXRFbmdsaXNofTwvZGl2PlxuICAgICAgICBgO1xuICAgICAgICB0aGlzLnJlc3VsdFRha2Vhd2F5LnRleHRDb250ZW50ID0gbWlzc2lvbi5yZWFsV29ybGROb3RlO1xuICAgICAgICB0aGlzLnJlc3VsdFJld2FyZC50ZXh0Q29udGVudCA9IGlzRmlyc3RDbGVhclxuICAgICAgICAgID8gYCske3Jld2FyZExQfSBMUCBFYXJuZWQgICgrJHtib251c0xQfSBFZmZpY2llbmN5IEJvbnVzKWBcbiAgICAgICAgICA6IGBSZXBsYXkgQ29tcGxldGUhICgrJHtib251c0xQfSBQcmFjdGljZSBMUClgO1xuICAgICAgICB0aGlzLmJ0blJlc3VsdFByaW1hcnkudGV4dENvbnRlbnQgPSBoYXNOZXh0ID8gJ05leHQgTWlzc2lvbiBcdTIxOTInIDogJ09wZW4gTWFwIFx1RDgzRFx1RERGQVx1RkUwRic7XG4gICAgICAgIHRoaXMuYnRuUmVzdWx0U2Vjb25kYXJ5LnRleHRDb250ZW50ID0gJ1JlcGxheSc7XG4gICAgICAgIHRoaXMucmVzdWx0T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5zZXRNb2RhbE9wZW4odHJ1ZSk7XG4gICAgICB9LFxuICAgICk7XG5cbiAgICBnYW1lQnVzLm9uKCdzY2VuZTpvdXRPZk1vdmVzJywgKHsgbWlzc2lvbiB9KSA9PiB7XG4gICAgICB0aGlzLnJlc3VsdE1vZGUgPSAnb3V0T2ZNb3Zlcyc7XG4gICAgICB0aGlzLnJlc3VsdFRpdGxlLnRleHRDb250ZW50ID0gJ091dCBvZiBNb3ZlcyEnO1xuICAgICAgdGhpcy5yZXN1bHRXb3JkRGlzcGxheS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MThweDtjb2xvcjojZmNhNWE1O1wiPiR7bWlzc2lvbi50YXJnZXRFbmdsaXNofTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZXhhbXBsZS1ub3RlXCI+VGlwOiBDaGVjayB0aGUgY29sb3Igcm9sZXMgYW5kIGh5cGhlbnMsIG9yIG9wZW4gRmllbGQgTm90ZXMgZm9yIGEgcXVpY2sgcmVmcmVzaGVyITwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMucmVzdWx0VGFrZWF3YXkudGV4dENvbnRlbnQgPVxuICAgICAgICAnUmVhbCBmaWVsZCBsaW5ndWlzdHMgdGVzdCBsb3RzIG9mIGh5cG90aGVzZXMhIFJlc2V0IHRoZSBib2FyZCBhbmQgdHJ5IGEgZnJlc2ggY2hhaW5cdTIwMTR5b3VyIExpbmd1aXN0aWMgUG9pbnRzIHN0YXkgc2FmZS4nO1xuICAgICAgdGhpcy5yZXN1bHRSZXdhcmQudGV4dENvbnRlbnQgPSAnJztcbiAgICAgIHRoaXMuYnRuUmVzdWx0UHJpbWFyeS50ZXh0Q29udGVudCA9ICdUcnkgQWdhaW4gXHUyMUJCJztcbiAgICAgIHRoaXMuYnRuUmVzdWx0U2Vjb25kYXJ5LnRleHRDb250ZW50ID0gJ1x1RDgzRFx1RENEMyBGaWVsZCBOb3Rlcyc7XG4gICAgICB0aGlzLnJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNldE1vZGFsT3Blbih0cnVlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93V2l6YXJkKHdpemFyZDogV2l6YXJkRGVmKTogdm9pZCB7XG4gICAgdGhpcy53aXphcmRUaXRsZS50ZXh0Q29udGVudCA9IHdpemFyZC50aXRsZTtcbiAgICB0aGlzLndpemFyZEJhZGdlLnRleHRDb250ZW50ID0gd2l6YXJkLmJhZGdlO1xuICAgIHRoaXMud2l6YXJkQmFkZ2UuY2xhc3NOYW1lID0gYHR5cG9sb2d5LWJhZGdlICR7d2l6YXJkLnR5cG9sb2d5fWA7XG4gICAgdGhpcy53aXphcmREZXNjLnRleHRDb250ZW50ID0gd2l6YXJkLmJvZHk7XG4gICAgdGhpcy53aXphcmRFeGFtcGxlLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgc3R5bGU9XCJjb2xvcjojZmRlNjhhO2ZvbnQtc2l6ZToxNXB4O1wiPiR7d2l6YXJkLmV4YW1wbGVMaW5lfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImV4YW1wbGUtbm90ZVwiPiR7d2l6YXJkLmV4YW1wbGVOb3RlfTwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy53aXphcmRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2V0TW9kYWxPcGVuKHRydWUpO1xuICB9XG5cbiAgcHVibGljIGlzV2l6YXJkT3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gIXRoaXMud2l6YXJkT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHJlZnJlc2hDb3VudGVycygpOiB2b2lkIHtcbiAgICBjb25zdCBzYXZlID0gdGhpcy5zYXZlUmVmKCk7XG4gICAgdGhpcy5odWRMcC50ZXh0Q29udGVudCA9IFN0cmluZyhzYXZlLmxpbmd1aXN0aWNQb2ludHMpO1xuICAgIHRoaXMubm90ZXNMcENvdW50LnRleHRDb250ZW50ID0gYCR7c2F2ZS5saW5ndWlzdGljUG9pbnRzfSBMUGA7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gc291bmQuaXNNdXRlZCgpID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTWlzc2lvbkhlYWRlcihcbiAgICBtaXNzaW9uOiBNaXNzaW9uRGVmLFxuICAgIG1vdmVzTGVmdDogbnVtYmVyLFxuICAgIHBsYWNlZDogKE1vcnBoZW1lVGlsZURlZiB8IG51bGwpW10sXG4gICAgdHV0b3JpYWxQcm9tcHQ6IHN0cmluZyB8IG51bGwsXG4gICk6IHZvaWQge1xuICAgIHRoaXMuaHVkUmVnaW9uTGFiZWwudGV4dENvbnRlbnQgPSBgTWlzc2lvbiAke21pc3Npb24uaW5kZXggKyAxfS8ke01JU1NJT05TLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkTW92ZXMudGV4dENvbnRlbnQgPSBTdHJpbmcobW92ZXNMZWZ0KTtcblxuICAgIGNvbnN0IHR5cG9sb2d5TGFiZWwgPVxuICAgICAgbWlzc2lvbi50eXBvbG9neSA9PT0gJ2lzb2xhdGluZydcbiAgICAgICAgPyAnSVNPTEFUSU5HIFx1MjAyMiBTRVBBUkFURSBXT1JEUydcbiAgICAgICAgOiBtaXNzaW9uLnR5cG9sb2d5ID09PSAnYWdnbHV0aW5hdGl2ZSdcbiAgICAgICAgICA/ICdBR0dMVVRJTkFUSVZFIFx1MjAyMiBXT1JEIENIQUlOJ1xuICAgICAgICAgIDogJ1dPUktCRU5DSCBcdTIwMjIgTU9SUEhFTUVTJztcbiAgICB0aGlzLmJhZGdlVHlwb2xvZ3kudGV4dENvbnRlbnQgPSB0eXBvbG9neUxhYmVsO1xuICAgIHRoaXMuYmFkZ2VUeXBvbG9neS5jbGFzc05hbWUgPSBgdHlwb2xvZ3ktYmFkZ2UgJHttaXNzaW9uLnR5cG9sb2d5fWA7XG4gICAgdGhpcy5iYWRnZUxhbmd1YWdlLnRleHRDb250ZW50ID0gbWlzc2lvbi5sYW5ndWFnZVRhZztcbiAgICB0aGlzLnRhcmdldFNlbnRlbmNlLnRleHRDb250ZW50ID0gbWlzc2lvbi50YXJnZXRFbmdsaXNoO1xuXG4gICAgLy8gUmVuZGVyIExpdmUgTGVpcHppZyBHbG9zcyBTdHJpcFxuICAgIHRoaXMuZ2xvc3NTdHJpcC5pbm5lckhUTUwgPSAnJztcbiAgICBpZiAobWlzc2lvbi5qb2luZXIgPT09ICctJykge1xuICAgICAgY29uc3Qgb3BlbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIG9wZW4udGV4dENvbnRlbnQgPSAnWyc7XG4gICAgICB0aGlzLmdsb3NzU3RyaXAuYXBwZW5kQ2hpbGQob3Blbik7XG4gICAgfVxuICAgIG1pc3Npb24uc2xvdHMuZm9yRWFjaCgoc2xvdERlZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBwID0gcGxhY2VkW2lkeF07XG4gICAgICBpZiAobWlzc2lvbi5qb2luZXIgPT09ICcgJykge1xuICAgICAgICBjb25zdCB0b2sgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIHRvay5jbGFzc05hbWUgPSBgZ2xvc3MtdG9rZW4gcm9sZS0ke3Nsb3REZWYucm9sZX0gJHtwID8gJ2ZpbGxlZCcgOiAnZW1wdHknfWA7XG4gICAgICAgIHRvay50ZXh0Q29udGVudCA9IGBbJHtwID8gcC5nbG9zcyA6IHNsb3REZWYuZ2xvc3N9XWA7XG4gICAgICAgIHRoaXMuZ2xvc3NTdHJpcC5hcHBlbmRDaGlsZCh0b2spO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgdG9rID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICB0b2suY2xhc3NOYW1lID0gYGdsb3NzLXRva2VuIHJvbGUtJHtzbG90RGVmLnJvbGV9ICR7cCA/ICdmaWxsZWQnIDogJ2VtcHR5J31gO1xuICAgICAgICB0b2sudGV4dENvbnRlbnQgPSBwID8gcC5nbG9zcyA6IHNsb3REZWYuZ2xvc3M7XG4gICAgICAgIHRoaXMuZ2xvc3NTdHJpcC5hcHBlbmRDaGlsZCh0b2spO1xuICAgICAgICBpZiAoaWR4IDwgbWlzc2lvbi5zbG90cy5sZW5ndGggLSAxKSB7XG4gICAgICAgICAgY29uc3QgZGFzaCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgICBkYXNoLnRleHRDb250ZW50ID0gJy0nO1xuICAgICAgICAgIGRhc2guc3R5bGUuY29sb3IgPSAnI2ZiYmYyNCc7XG4gICAgICAgICAgdGhpcy5nbG9zc1N0cmlwLmFwcGVuZENoaWxkKGRhc2gpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gICAgaWYgKG1pc3Npb24uam9pbmVyID09PSAnLScpIHtcbiAgICAgIGNvbnN0IGNsb3NlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgY2xvc2UudGV4dENvbnRlbnQgPSAnXSc7XG4gICAgICB0aGlzLmdsb3NzU3RyaXAuYXBwZW5kQ2hpbGQoY2xvc2UpO1xuICAgIH1cblxuICAgIGlmICh0dXRvcmlhbFByb21wdCkge1xuICAgICAgdGhpcy50dXRvcmlhbEJhci50ZXh0Q29udGVudCA9IHR1dG9yaWFsUHJvbXB0O1xuICAgICAgdGhpcy50dXRvcmlhbEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck5vdGVzTW9kYWwoKTogdm9pZCB7XG4gICAgY29uc3Qgc2F2ZSA9IHRoaXMuc2F2ZVJlZigpO1xuICAgIHRoaXMubm90ZXNMcENvdW50LnRleHRDb250ZW50ID0gYCR7c2F2ZS5saW5ndWlzdGljUG9pbnRzfSBMUGA7XG4gICAgdGhpcy5ub3Rlc0xpc3QuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBmb3IgKGNvbnN0IG5vdGUgb2YgRklFTERfTk9URVMpIHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gbm90ZS5jb3N0TFAgPT09IDAgfHwgc2F2ZS51bmxvY2tlZE5vdGVJZHMuaW5jbHVkZXMobm90ZS5pZCk7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBub3RlLWNhcmQgJHt1bmxvY2tlZCA/ICcnIDogJ2xvY2tlZCd9YDtcblxuICAgICAgaWYgKHVubG9ja2VkKSB7XG4gICAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJub3RlLXRvcFwiPlxuICAgICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImZvbnQtc2l6ZToxNnB4O2NvbG9yOiMwZjRjNWM7XCI+JHtub3RlLnRpdGxlfTwvc3Ryb25nPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0eXBvbG9neS1iYWRnZSBpbnRyb1wiPiR7bm90ZS5yb2xlT3JUYWd9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTRweDtjb2xvcjojMzM0MTU1O2xpbmUtaGVpZ2h0OjEuNDU7XCI+JHtub3RlLnN1bW1hcnl9PC9kaXY+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtZmFtaWx5OidTcGFjZU1vbm8nLG1vbm9zcGFjZTtmb250LXNpemU6MTJweDtiYWNrZ3JvdW5kOiMwZjE3MmE7Y29sb3I6I2ZkZTY4YTtwYWRkaW5nOjZweCAxMHB4O2JvcmRlci1yYWRpdXM6OHB4O1wiPiR7bm90ZS5nbG9zc0V4YW1wbGV9PC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCB0b3AgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgdG9wLmNsYXNzTmFtZSA9ICdub3RlLXRvcCc7XG4gICAgICAgIHRvcC5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxzdHJvbmcgc3R5bGU9XCJmb250LXNpemU6MTVweDtjb2xvcjojMzM0MTU1O1wiPlx1RDgzRFx1REQxMiAke25vdGUudGl0bGV9PC9zdHJvbmc+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7Y29sb3I6IzY0NzQ4YjtcIj4ke25vdGUucm9sZU9yVGFnfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuLmNsYXNzTmFtZSA9ICdodWQtYnRuIGFtYmVyJztcbiAgICAgICAgYnRuLnN0eWxlLm1pbkhlaWdodCA9ICczOHB4JztcbiAgICAgICAgYnRuLnN0eWxlLnBhZGRpbmcgPSAnNnB4IDEycHgnO1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSBgVW5sb2NrICgke25vdGUuY29zdExQfSBMUClgO1xuICAgICAgICBidG4uZGlzYWJsZWQgPSBzYXZlLmxpbmd1aXN0aWNQb2ludHMgPCBub3RlLmNvc3RMUDtcbiAgICAgICAgYnRuLnN0eWxlLm9wYWNpdHkgPSBidG4uZGlzYWJsZWQgPyAnMC41JyA6ICcxJztcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGlmICh0aGlzLm9uVW5sb2NrTm90ZShub3RlLmlkLCBub3RlLmNvc3RMUCkpIHtcbiAgICAgICAgICAgIHNvdW5kLnBsYXkoJ3NwYXJrbGUnKTtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyTm90ZXNNb2RhbCgpO1xuICAgICAgICAgICAgdGhpcy5yZWZyZXNoQ291bnRlcnMoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICB0b3AuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgICAgY2FyZC5hcHBlbmRDaGlsZCh0b3ApO1xuICAgICAgfVxuXG4gICAgICB0aGlzLm5vdGVzTGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1hcE1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IHNhdmUgPSB0aGlzLnNhdmVSZWYoKTtcbiAgICBjb25zdCBjb21wbGV0ZWRDb3VudCA9IHNhdmUuY29tcGxldGVkTWlzc2lvbklkcy5sZW5ndGg7XG4gICAgdGhpcy5tYXBSZWdpb25zTGlzdC5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAoY29uc3QgcmVnaW9uIG9mIFJFR0lPTlMpIHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gaXNSZWdpb25VbmxvY2tlZChyZWdpb24sIGNvbXBsZXRlZENvdW50KTtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ3JlZ2lvbi1jYXJkJztcblxuICAgICAgY29uc3QgaGVhZGVyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBoZWFkZXIuY2xhc3NOYW1lID0gJ25vdGUtdG9wJztcbiAgICAgIGhlYWRlci5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImZvbnQtc2l6ZToxN3B4O2NvbG9yOiMwZjRjNWM7XCI+JHt1bmxvY2tlZCA/ICcnIDogJ1x1RDgzRFx1REQxMiAnfSR7cmVnaW9uLm5hbWV9PC9zdHJvbmc+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2NvbG9yOiM0NzU1Njk7XCI+JHtyZWdpb24uc3VidGl0bGV9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8c3BhbiBjbGFzcz1cInR5cG9sb2d5LWJhZGdlICR7cmVnaW9uLnR5cG9sb2d5fVwiPiR7cmVnaW9uLnR5cG9sb2d5LnRvVXBwZXJDYXNlKCl9PC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoaGVhZGVyKTtcblxuICAgICAgY29uc3QgZ3JpZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZ3JpZC5jbGFzc05hbWUgPSAnbWlzc2lvbi1ncmlkJztcblxuICAgICAgY29uc3QgcmVnaW9uTWlzc2lvbnMgPSBNSVNTSU9OUy5maWx0ZXIoKG0pID0+IG0ucmVnaW9uSWQgPT09IHJlZ2lvbi5pZCk7XG4gICAgICBmb3IgKGNvbnN0IG0gb2YgcmVnaW9uTWlzc2lvbnMpIHtcbiAgICAgICAgY29uc3QgaXNEb25lID0gc2F2ZS5jb21wbGV0ZWRNaXNzaW9uSWRzLmluY2x1ZGVzKG0uaWQpO1xuICAgICAgICBjb25zdCBpc0N1cnJlbnQgPSBzYXZlLmN1cnJlbnRNaXNzaW9uSW5kZXggPT09IG0uaW5kZXg7XG4gICAgICAgIGNvbnN0IGNhblBsYXkgPSB1bmxvY2tlZCAmJiAobS5pbmRleCA9PT0gMCB8fCBpc0RvbmUgfHwgbS5pbmRleCA8PSBjb21wbGV0ZWRDb3VudCk7XG5cbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSBgbWlzc2lvbi1jaGlwLWJ0biAke2lzRG9uZSA/ICdkb25lJyA6IGlzQ3VycmVudCA/ICdjdXJyZW50JyA6ICcnfWA7XG4gICAgICAgIGJ0bi5kaXNhYmxlZCA9ICFjYW5QbGF5O1xuICAgICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxzcGFuPiR7aXNEb25lID8gJ1x1MjcwNScgOiBjYW5QbGF5ID8gJ1x1RDgzRVx1RERFOScgOiAnXHVEODNEXHVERDEyJ30gJHttLmluZGV4ICsgMX0uICR7bS50aXRsZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTFweDtjb2xvcjojNjQ3NDhiO2ZvbnQtd2VpZ2h0OjQwMDtcIj4ke20ubGFuZ3VhZ2VUYWd9PC9zcGFuPlxuICAgICAgICBgO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgc291bmQucGxheSgnY2xpY2snKTtcbiAgICAgICAgICB0aGlzLm1hcE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgICAgdGhpcy5zZXRNb2RhbE9wZW4oZmFsc2UpO1xuICAgICAgICAgIGdhbWVCdXMuZW1pdCgndWk6c2VsZWN0TWlzc2lvbicsIG0uaW5kZXgpO1xuICAgICAgICB9KTtcbiAgICAgICAgZ3JpZC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfVxuXG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGdyaWQpO1xuICAgICAgdGhpcy5tYXBSZWdpb25zTGlzdC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgb3Blbk1hcCgpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlck1hcE1vZGFsKCk7XG4gICAgdGhpcy5tYXBPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2V0TW9kYWxPcGVuKHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCBraW5kOiAnaW5mbycgfCAnZ29vZCcgfCAnd2FybicpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrVG9hc3QudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC5zdHlsZS5ib3JkZXJDb2xvciA9XG4gICAgICBraW5kID09PSAnd2FybicgPyAnI2ZiNzE4NScgOiBraW5kID09PSAnZ29vZCcgPyAnIzM0ZDM5OScgOiAnI2ZiYmYyNCc7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSwgMzQwMCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEdBQUcsUUFBUTtBQUUzRCxlQUFPO0FBQUEsTUFDVDtBQVNBLGVBQVMsV0FBVyxTQUFTLEtBQUs7QUFDaEMsWUFBSSxFQUFFLFFBQVEsaUJBQWlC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QkFBdUIsS0FBSztBQUFBLE1BQzlCO0FBQUEsTUFDQSxzQkFBc0I7QUFDcEIsd0JBQWdCLG9CQUFvQjtBQUFBLE1BQ3RDO0FBQUEsSUFDRjtBQUdBLFVBQU0sU0FBdUM7QUFBQSxNQUMzQyxNQUFNLGVBQUFDLFFBQU87QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE9BQU8sT0FBTztBQUFBLE1BQ2QsUUFBUSxPQUFPO0FBQUEsTUFDZixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLFlBQVksZUFBQUEsUUFBTyxNQUFNO0FBQUEsTUFDM0I7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLGNBQWM7QUFBQSxRQUNkLFdBQVc7QUFBQSxNQUNiO0FBQUEsTUFDQSxPQUFPLENBQUMsY0FBYztBQUFBLElBQ3hCO0FBRUEsaUJBQWEsSUFBSSxlQUFBQSxRQUFPLEtBQUssTUFBTTtBQUNuQyxlQUFXLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDN0QsUUFBRSxlQUFlO0FBQUEsSUFDbkIsQ0FBQztBQUFBLEVBQ0g7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
