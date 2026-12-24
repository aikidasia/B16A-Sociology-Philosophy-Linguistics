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

  // ../tmp/pf-build-phaser-shim-oHBjYu/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-oHBjYu/phaser-global-shim.cjs"(exports, module) {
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

  // src/data/curriculum.ts
  var PHASES = [
    {
      id: 1,
      shortAge: "6\u201312m",
      title: "Babbling & Phoneme Tuning",
      subtitle: "From universal listeners to native sound specialists",
      zoneName: "Sunlit Quilt Corner",
      spriteKey: "child_phase1",
      worldX: 430,
      accentColor: 15311419,
      accentHex: "#e9a23b",
      wizardIntro: 'At 6 months, babies are "citizens of the world" who can hear sound differences in every human language! Over the next 6 months, Maya\u2019s brain tunes into the exact speech sounds of English and Espa\xF1ol spoken around her.',
      glossary: [
        {
          term: "Phoneme",
          definition: 'The smallest unit of speech sound that changes word meaning (like the /b/ in "bat" vs. /p/ in "pat").'
        },
        {
          term: "Phoneme Pruning",
          definition: "Around 10\u201312 months, the brain focuses sharply on sounds heard regularly at home while letting unused sounds fade."
        }
      ],
      milestones: [
        {
          id: "p1_m1",
          phaseId: 1,
          ageLabel: "7 months",
          utterance: '"ba-ba-da-da!"',
          shortLabel: "ba-ba-da!",
          context: "Maya shakes her wooden rattle on the quilt and repeats rhythmic consonant-vowel syllables.",
          languageTag: "EN+ES",
          ruleName: "Canonical Babbling",
          choices: [
            { id: "a", label: "Canonical Babbling (practicing syllable rhythms)", isCorrect: true },
            { id: "b", label: "Past-Tense Overgeneralization (-ed rule)", isCorrect: false },
            { id: "c", label: "Formal Written Grammar", isCorrect: false }
          ],
          hint: 'Listen to the repeating consonant + vowel pattern ("ba-ba-da-da"). Maya is exercising her speech muscles and rhythm!',
          takeaway: "Canonical babbling is a universal milestone around 6\u20138 months. Babies experiment with timing, pitch, and consonant-vowel syllables long before attaching word meanings.",
          homeTip: 'Respond to babbles like a real conversation ("Serve and Return")! Smiling and babbling back teaches turn-taking.',
          driftDelta: -10,
          offsetX: -145,
          offsetY: -225
        },
        {
          id: "p1_m2",
          phaseId: 1,
          ageLabel: "9 months",
          utterance: '"ma-ma / pa-pa"',
          shortLabel: "ma-ma!",
          context: "Maya perks up whenever she hears the crisp English and Spanish consonants her parents use daily.",
          languageTag: "EN",
          ruleName: "Native Phoneme Tuning",
          choices: [
            { id: "a", label: "Random Imitation Without Pattern", isCorrect: false },
            { id: "b", label: "Native Phoneme Tuning (focusing on home sounds)", isCorrect: true },
            { id: "c", label: "Plural Rule Extraction (-s)", isCorrect: false }
          ],
          hint: "Notice how Maya is zeroing in on the exact sounds spoken most often in her home.",
          takeaway: "Through statistical learning, infants track which sounds occur frequently around them and tune their auditory cortex to native phonemes.",
          homeTip: 'Use warm, melodic "parentese" (clear vowels and slower rhythm). Research shows it helps babies map speech sounds faster!',
          driftDelta: -12,
          offsetX: 15,
          offsetY: -275
        },
        {
          id: "p1_m3",
          phaseId: 1,
          ageLabel: "11 months",
          utterance: '"rr-r / th-th"',
          shortLabel: "rr / th!",
          context: "Because both English and Spanish are spoken warmly at home, Maya keeps distinguishing sounds from both languages!",
          languageTag: "ES",
          ruleName: "Dual-Phoneme Preservation",
          choices: [
            { id: "a", label: "Language Confusion", isCorrect: false },
            { id: "b", label: "Dual-Phoneme Preservation (bilingual sound map)", isCorrect: true },
            { id: "c", label: "Delayed Speech Development", isCorrect: false }
          ],
          hint: "Bilingual babies don\u2019t get confused\u2014they simply keep two sound maps open during the critical period!",
          takeaway: "Regular exposure to two languages keeps the critical-period window open for both sound systems, letting bilingual babies natively distinguish phonemes in both languages.",
          homeTip: "Live human interaction (singing, talking, reading) beats passive background audio for phoneme tuning.",
          driftDelta: 13,
          offsetX: 165,
          offsetY: -215
        }
      ]
    },
    {
      id: 2,
      shortAge: "12\u201324m",
      title: "First Words & Holophrases",
      subtitle: "Single words packed with whole-sentence meaning",
      zoneName: "Storybook Rug",
      spriteKey: "child_phase2",
      worldX: 1220,
      accentColor: 5999722,
      accentHex: "#5b8c6a",
      wizardIntro: "Between age 1 and 2, Maya connects sounds to real-world meanings! One single word can express an entire request or idea\u2014psycholinguists call this a holophrase.",
      glossary: [
        {
          term: "Holophrase",
          definition: 'A single word (like "Up!" or "\xA1Agua!") used by a toddler to communicate a complete sentence of meaning.'
        },
        {
          term: "Conceptual Vocabulary",
          definition: "All the concepts a bilingual child knows across BOTH languages combined\u2014typically equal to or larger than monolingual peers."
        }
      ],
      milestones: [
        {
          id: "p2_m1",
          phaseId: 2,
          ageLabel: "14 months",
          utterance: '"\xA1Agua!"',
          shortLabel: "\xA1Agua!",
          context: 'Maya points eagerly at her sippy cup on the low table, using one word to mean "Please give me some water!"',
          languageTag: "ES",
          ruleName: "Holophrase (One-Word Sentence)",
          choices: [
            { id: "a", label: "Holophrase (one word meaning a full sentence)", isCorrect: true },
            { id: "b", label: "Irregular Verb Error", isCorrect: false },
            { id: "c", label: "Phoneme Pruning", isCorrect: false }
          ],
          hint: 'Maya is using one word plus a point to express an entire sentence ("I want water!").',
          takeaway: "Holophrases show that toddlers understand far more about communication and intent than their short vocabulary alone suggests.",
          homeTip: 'Expand holophrases warmly: when she says "\xA1Agua!", reply "\xA1S\xED, quieres agua fresca!" to model full sentence structure.',
          driftDelta: 12,
          offsetX: -145,
          offsetY: -235
        },
        {
          id: "p2_m2",
          phaseId: 2,
          ageLabel: "18 months",
          utterance: '"More!"',
          shortLabel: "More!",
          context: "Maya holds out her picture book after finishing a favorite page, asking you to read it again.",
          languageTag: "EN",
          ruleName: "Pragmatic Holophrase",
          choices: [
            { id: "a", label: "Plural Overgeneralization", isCorrect: false },
            { id: "b", label: "Pragmatic Holophrase (action/request word)", isCorrect: true },
            { id: "c", label: "Code-Switching Inhibition", isCorrect: false }
          ],
          hint: 'Here, one single word ("More!") carries the entire request: "Please read that page again!"',
          takeaway: 'Relational words like "more", "all gone", and "up" are powerful early milestones because toddlers can apply them across dozens of daily routines.',
          homeTip: "Pair everyday words with gestures and point to pictures while reading together to accelerate word-object mapping.",
          driftDelta: -13,
          offsetX: 10,
          offsetY: -285
        },
        {
          id: "p2_m3",
          phaseId: 2,
          ageLabel: "22 months",
          utterance: '"Perro! Dog!"',
          shortLabel: "Perro / Dog!",
          context: "Seeing a puppy in her storybook, Maya proudly names it in both Spanish and English!",
          languageTag: "EN+ES",
          ruleName: "Translation Equivalents",
          choices: [
            { id: "a", label: "Vocabulary Delay", isCorrect: false },
            { id: "b", label: "Translation Equivalents (two labels, one concept)", isCorrect: true },
            { id: "c", label: "Canonical Babbling", isCorrect: false }
          ],
          hint: 'Maya knows that the same furry animal has a name in Spanish ("perro") and a name in English ("dog").',
          takeaway: "Bilingual toddlers learn translation equivalents early\u2014a big cognitive leap showing they grasp that words are arbitrary symbols, not fixed traits of objects.",
          homeTip: "Count BOTH languages when celebrating vocabulary growth! A bilingual toddler\u2019s total conceptual vocabulary is right on track.",
          driftDelta: 10,
          offsetX: 165,
          offsetY: -225
        }
      ]
    },
    {
      id: 3,
      shortAge: "2\u20134y",
      title: "Overgeneralization & Rule Extraction",
      subtitle: 'Smart "mistakes" that prove the brain builds grammar rules!',
      zoneName: "Play Corner & Park Window",
      spriteKey: "child_phase3",
      worldX: 2020,
      accentColor: 14248771,
      accentHex: "#d96b43",
      wizardIntro: 'Welcome to one of linguistics\u2019 coolest discoveries! When a 3-year-old says "I goed to the park" or "two mouses", they didn\u2019t copy that from an adult\u2014their brain automatically extracted the -ed and -s grammar rules!',
      glossary: [
        {
          term: "Overgeneralization",
          definition: 'Applying a regular grammar rule (like adding -ed for past tense or -s for plurals) even to irregular words ("goed", "mouses").'
        },
        {
          term: "U-Shaped Learning",
          definition: 'Kids first memorize "went", then extract the -ed rule and say "goed", and finally master both the rule AND its exceptions!'
        }
      ],
      milestones: [
        {
          id: "p3_m1",
          phaseId: 3,
          ageLabel: "2.5 years",
          utterance: '"I goed to the park!"',
          shortLabel: "I goed!",
          context: 'Maya beams while telling you about her afternoon on the swings\u2014even though no adult ever said "goed"!',
          languageTag: "EN",
          ruleName: "Overgeneralization (-ed Past Tense)",
          choices: [
            { id: "a", label: "Overgeneralization (-ed past-tense rule)", isCorrect: true },
            { id: "b", label: "Random Careless Mistake", isCorrect: false },
            { id: "c", label: "Overgeneralization (-s plural rule)", isCorrect: false }
          ],
          hint: 'Look at the ending "-ed" attached to "go". Maya figured out that English usually adds "-ed" for the past!',
          takeaway: 'Saying "goed" instead of "went" proves children aren\u2019t just parrots\u2014their brains actively discover productive morphological rules like [verb + -ed].',
          homeTip: 'Use gentle "Recasting": smile and reply, "Oh, you went to the park! Was it fun?" Modeling works far better than drilling corrections.',
          driftDelta: -14,
          offsetX: -150,
          offsetY: -245
        },
        {
          id: "p3_m2",
          phaseId: 3,
          ageLabel: "3 years",
          utterance: '"Look at the two mouses!"',
          shortLabel: "Two mouses!",
          context: "Maya points to two tiny storybook mice and adds the regular English plural ending.",
          languageTag: "EN",
          ruleName: "Overgeneralization (-s Plural)",
          choices: [
            { id: "a", label: "Holophrase Request", isCorrect: false },
            { id: "b", label: "Overgeneralization (-s plural rule)", isCorrect: true },
            { id: "c", label: "Overgeneralization (-ed past-tense rule)", isCorrect: false }
          ],
          hint: 'Notice how Maya added "-s" to "mouse" to show there are two of them!',
          takeaway: 'Just like the famous "Wug Test" in linguistics, kids automatically apply the regular "-s" plural rule to irregular nouns ("mouses", "foots") as their grammar system matures.',
          homeTip: "Celebrate the logic! Read playful rhyming books that naturally feature irregular plurals like mice, feet, and geese.",
          driftDelta: -12,
          offsetX: 10,
          offsetY: -295
        },
        {
          id: "p3_m3",
          phaseId: 3,
          ageLabel: "3.5 years",
          utterance: '"Yo sabo / She breaked it!"',
          shortLabel: "Yo sabo!",
          context: 'Maya regularizes Spanish "saber" ("yo sabo" instead of "yo s\xE9") and English "break" ("breaked") in the same week!',
          languageTag: "EN+ES",
          ruleName: "Cross-Language Rule Extraction",
          choices: [
            { id: "a", label: "Cross-Language Rule Extraction", isCorrect: true },
            { id: "b", label: "Phoneme Pruning", isCorrect: false },
            { id: "c", label: "Canonical Babbling", isCorrect: false }
          ],
          hint: "Maya is discovering regular verb patterns in BOTH Spanish (-o ending) and English (-ed ending) at the same time!",
          takeaway: 'Overgeneralization happens in every language\u2014Spanish speakers say "yo sabo" and "ponido" for the exact same reason English speakers say "goed" and "breaked"!',
          homeTip: "Play silly story games in both languages\u2014children naturally master irregular exceptions through rich, joyful conversation.",
          driftDelta: 12,
          offsetX: 165,
          offsetY: -235
        }
      ]
    },
    {
      id: 4,
      shortAge: "4\u20136y",
      title: "Bilingual Executive Control",
      subtitle: "Juggling two languages exercises the brain\u2019s control center!",
      zoneName: "Craft Table & Story Nook",
      spriteKey: "child_phase4",
      worldX: 2820,
      accentColor: 4886712,
      accentHex: "#4a90b8",
      wizardIntro: "At ages 4\u20136, both of Maya\u2019s languages stay active in her brain at once! Choosing the right language for each listener gives her prefrontal cortex a daily workout in focus, inhibition, and flexible task-switching.",
      glossary: [
        {
          term: "Executive Control",
          definition: "Brain skills for focusing attention, filtering distractions, and switching smoothly between different rules or tasks."
        },
        {
          term: "Code-Switching",
          definition: "Smoothly blending two languages in one conversation while still obeying the grammar rules of both languages."
        }
      ],
      milestones: [
        {
          id: "p4_m1",
          phaseId: 4,
          ageLabel: "4.5 years",
          utterance: '"\xA1Mira, a blue mariposa!"',
          shortLabel: "Blue mariposa!",
          context: "Maya sketches a butterfly and smoothly combines English and Spanish while keeping every grammar rule intact.",
          languageTag: "EN+ES",
          ruleName: "Rule-Governed Code-Switching",
          choices: [
            { id: "a", label: "Rule-Governed Code-Switching", isCorrect: true },
            { id: "b", label: "Forgetting How Grammar Works", isCorrect: false },
            { id: "c", label: "Holophrase Stage", isCorrect: false }
          ],
          hint: "Notice how natural and grammatical the sentence is\u2014bilingual speakers switch only at valid grammar boundaries!",
          takeaway: "Code-switching is a sign of linguistic agility, not confusion. Bilingual children obey subtle syntactic constraints from both languages simultaneously.",
          homeTip: "Value code-switching as creative communication while also enjoying dedicated storytimes in each language to build deep vocabulary.",
          driftDelta: 12,
          offsetX: -145,
          offsetY: -245
        },
        {
          id: "p4_m2",
          phaseId: 4,
          ageLabel: "5 years",
          utterance: '"Abuela, \xBFquieres t\xE9?"',
          shortLabel: "\xBFQuieres t\xE9?",
          context: "Maya turns from her English-speaking friend to her Spanish-speaking grandmother and switches languages effortlessly.",
          languageTag: "ES",
          ruleName: "Language Inhibition & Audience Control",
          choices: [
            { id: "a", label: "Overgeneralization (-ed rule)", isCorrect: false },
            { id: "b", label: "Language Inhibition & Audience Control", isCorrect: true },
            { id: "c", label: "Canonical Babbling", isCorrect: false }
          ],
          hint: "Maya actively holds back English while activating Spanish just for Abuela\u2014pure prefrontal focus!",
          takeaway: "Constantly selecting the right language for each listener trains inhibitory control\u2014the brain\u2019s ability to stay focused and filter out competing information.",
          homeTip: "Family routines (like speaking Spanish with grandparents or during dinner) give kids meaningful, joyful reasons to practice switching.",
          driftDelta: 13,
          offsetX: 10,
          offsetY: -295
        },
        {
          id: "p4_m3",
          phaseId: 4,
          ageLabel: "6 years",
          utterance: '"First we draw, luego pintamos!"',
          shortLabel: "Draw & Pintamos!",
          context: "Maya plans a craft project with friends, switching smoothly between two rule systems and explaining steps clearly.",
          languageTag: "EN+ES",
          ruleName: "Cognitive Task-Switching",
          choices: [
            { id: "a", label: "Cognitive Task-Switching (Executive Control)", isCorrect: true },
            { id: "b", label: "Phoneme Pruning", isCorrect: false },
            { id: "c", label: "Single-Word Holophrase", isCorrect: false }
          ],
          hint: "Managing two full language systems strengthens mental flexibility and shifting between rules!",
          takeaway: "By age 6, Maya has mastered native phonemes, regular & irregular grammar, and bilingual executive control\u2014equipping her with lasting cognitive flexibility.",
          homeTip: "Encourage bilingual storytelling, board games, and reading aloud as she enters elementary school to keep both languages thriving!",
          driftDelta: -10,
          offsetX: 165,
          offsetY: -240
        }
      ]
    }
  ];
  var ALL_MILESTONES = PHASES.flatMap((p) => p.milestones);
  var MILESTONE_BY_ID = Object.fromEntries(
    ALL_MILESTONES.map((m) => [m.id, m])
  );
  var EXPOSURE_ACTIVITIES = {
    story_en: {
      id: "story_en",
      label: "Storytime (EN)",
      effectText: "+English Exposure",
      balanceShift: -12,
      centerPull: 0,
      focusBonus: 10,
      toastMessage: "\u{1F4D6} Cozy English Storytime! English exposure grew."
    },
    story_es: {
      id: "story_es",
      label: "Cuento (ES)",
      effectText: "+Espa\xF1ol Exposure",
      balanceShift: 12,
      centerPull: 0,
      focusBonus: 10,
      toastMessage: "\u{1F4DA} \xA1Hora del Cuento! Espa\xF1ol exposure grew."
    },
    song_bi: {
      id: "song_bi",
      label: "Bilingual Song",
      effectText: "Gently Balances EN & ES",
      balanceShift: 0,
      centerPull: 10,
      focusBonus: 15,
      toastMessage: "\u{1F3B5} Joyful Bilingual Song! Both languages harmonized."
    },
    dinner_bi: {
      id: "dinner_bi",
      label: "Family Dinner",
      effectText: "Strong Balance + Focus",
      balanceShift: 0,
      centerPull: 16,
      focusBonus: 20,
      toastMessage: "\u{1F37D}\uFE0F Warm Bilingual Family Dinner! Executive focus boosted."
    }
  };
  var WORLD_WIDTH = 3300;
  var SWEET_SPOT_MIN = 40;
  var SWEET_SPOT_MAX = 60;
  function isBalanceInSweetSpot(balance) {
    return balance >= SWEET_SPOT_MIN && balance <= SWEET_SPOT_MAX;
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
  var GameAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "babble_to_bilingual_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_nursery.mp3",
        pop: "assets/audio/sfx_pop.wav",
        chime: "assets/audio/sfx_chime.wav",
        flip: "assets/audio/sfx_flip.wav",
        alert: "assets/audio/sfx_alert.wav",
        boost: "assets/audio/sfx_boost.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playPop() {
      this.manager.playSfx("pop", { volume: 0.78, jitter: 0.08 });
    }
    playChime() {
      this.manager.playSfx("chime", { volume: 0.75 });
    }
    playFlip() {
      this.manager.playSfx("flip", { volume: 0.65, jitter: 0.05 });
    }
    playAlert() {
      this.manager.playSfx("alert", { volume: 0.65 });
    }
    playBoost() {
      this.manager.playSfx("boost", { volume: 0.72 });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/scenes/TimelineScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var TimelineScene = class extends import_phaser.default.Scene {
    bus;
    bgTile;
    timelineGfx;
    childVisuals = /* @__PURE__ */ new Map();
    bubbles = /* @__PURE__ */ new Map();
    milestoneNodes = /* @__PURE__ */ new Map();
    dustMotes = [];
    completedSet = /* @__PURE__ */ new Set();
    unlockedPhase = 1;
    currentPhase = 1;
    isPlaying = false;
    modalOpen = false;
    inSweetSpot = true;
    isDragging = false;
    dragStartX = 0;
    camStartX = 0;
    dragMoved = false;
    cursors;
    keyA;
    keyD;
    elapsed = 0;
    floorY = 560;
    worldHeight = 720;
    camTween;
    constructor() {
      super("TimelineScene");
    }
    init(data) {
      if (data?.bus) {
        this.bus = data.bus;
      }
      this.isDragging = false;
      this.dragMoved = false;
      this.elapsed = 0;
      this.childVisuals.clear();
      this.bubbles.clear();
      this.milestoneNodes.clear();
      this.dustMotes = [];
    }
    preload() {
      this.load.image("nursery_bg", "assets/backgrounds/nursery_panorama.png");
      this.load.image("child_phase1", "assets/sprites/child_phase1.png");
      this.load.image("child_phase2", "assets/sprites/child_phase2.png");
      this.load.image("child_phase3", "assets/sprites/child_phase3.png");
      this.load.image("child_phase4", "assets/sprites/child_phase4.png");
    }
    create() {
      this.worldHeight = 720;
      this.floorY = 545;
      this.bgTile = this.add.tileSprite(0, 0, WORLD_WIDTH + 600, this.worldHeight, "nursery_bg");
      this.bgTile.setOrigin(0, 0);
      this.bgTile.setDepth(0);
      this.timelineGfx = this.add.graphics();
      this.timelineGfx.setDepth(5);
      this.createDustMotes();
      this.createZonesAndChildren();
      this.createSpeechBubbles();
      this.drawTimelinePath();
      this.cameras.main.setBounds(0, 0, WORLD_WIDTH, this.worldHeight);
      this.cameras.main.setBackgroundColor("#f5e6cf");
      if (this.input.keyboard) {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyA = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A);
        this.keyD = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D);
      }
      this.input.on("pointerdown", (pointer) => {
        if (this.modalOpen) return;
        this.isDragging = true;
        this.dragMoved = false;
        this.dragStartX = pointer.x;
        this.camStartX = this.cameras.main.scrollX;
        if (this.camTween) {
          this.camTween.stop();
          this.camTween = void 0;
        }
      });
      this.input.on("pointermove", (pointer) => {
        if (!this.isDragging || !pointer.isDown || this.modalOpen) return;
        const dx = pointer.x - this.dragStartX;
        if (Math.abs(dx) > 6) {
          this.dragMoved = true;
        }
        const zoom = this.cameras.main.zoom || 1;
        const maxScroll = Math.max(0, WORLD_WIDTH - this.scale.width / zoom);
        this.cameras.main.scrollX = import_phaser.default.Math.Clamp(this.camStartX - dx / zoom, 0, maxScroll);
        this.syncActivePhaseFromCamera();
      });
      this.input.on("pointerup", () => {
        this.isDragging = false;
      });
      this.input.on("wheel", (_pointer, _go, _dx, dy) => {
        if (this.modalOpen || !this.isPlaying) return;
        this.panBy(dy * 0.65);
      });
      this.layoutScene(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.focusPhase(1, false);
      this.bus?.emit("scene:ready", this);
    }
    createDustMotes() {
      for (let i = 0; i < 28; i++) {
        const x = import_phaser.default.Math.Between(60, WORLD_WIDTH - 60);
        const y = import_phaser.default.Math.Between(70, this.floorY - 80);
        const r = import_phaser.default.Math.FloatBetween(2.2, 4.8);
        const dot = this.add.circle(x, y, r, 16774084, 0.45).setDepth(3);
        this.dustMotes.push({
          dot,
          speedX: import_phaser.default.Math.FloatBetween(4, 11),
          speedY: import_phaser.default.Math.FloatBetween(-5, 5),
          alphaPhase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
    }
    createZonesAndChildren() {
      const targetHeights = {
        1: 215,
        2: 230,
        3: 245,
        4: 260
      };
      for (const phase of PHASES) {
        const shadow = this.add.ellipse(phase.worldX, this.floorY + 2, 130, 26, 5914155, 0.22);
        shadow.setDepth(8);
        const sprite = this.add.image(phase.worldX, this.floorY + 6, phase.spriteKey);
        sprite.setOrigin(0.5, 0.94);
        const texHeight = sprite.height || 512;
        const baseScale = targetHeights[phase.id] / texHeight;
        sprite.setScale(baseScale);
        sprite.setDepth(12);
        sprite.setInteractive({ useHandCursor: true });
        sprite.on("pointerup", () => {
          if (this.dragMoved || this.modalOpen || !this.isPlaying) return;
          this.bounceChild(phase.id);
          this.bus?.emit("child:tapped", phase.id);
        });
        const plaque = this.add.container(phase.worldX, this.floorY + 58).setDepth(14);
        const pBg = this.add.graphics();
        pBg.fillStyle(16775406, 0.96);
        pBg.lineStyle(3, 5914155, 1);
        pBg.fillRoundedRect(-118, -28, 236, 56, 16);
        pBg.strokeRoundedRect(-118, -28, 236, 56, 16);
        pBg.fillStyle(phase.accentColor, 1);
        pBg.fillCircle(-96, 0, 10);
        const ageTxt = this.add.text(-76, -15, `Phase ${phase.id} \u2022 ${phase.shortAge}`, {
          fontFamily: "LilitaOne, VarelaRound, sans-serif",
          fontSize: "16px",
          color: "#3c2a1e"
        });
        const nameTxt = this.add.text(-76, 4, phase.zoneName, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "12px",
          color: "#6a5040"
        });
        plaque.add([pBg, ageTxt, nameTxt]);
        this.childVisuals.set(phase.id, {
          phase,
          sprite,
          shadow,
          plaque,
          baseScale,
          baseY: this.floorY + 6
        });
      }
    }
    createSpeechBubbles() {
      let idx = 0;
      for (const phase of PHASES) {
        for (const m of phase.milestones) {
          const bx = phase.worldX + m.offsetX;
          const by = this.floorY + m.offsetY;
          const container = this.add.container(bx, by).setDepth(20);
          const borderColor = m.languageTag === "EN" ? 14248771 : m.languageTag === "ES" ? 4886712 : 5999722;
          const wave1 = this.add.circle(0, 0, 44, borderColor, 0).setStrokeStyle(3, borderColor, 0.55);
          const wave2 = this.add.circle(0, 0, 56, borderColor, 0).setStrokeStyle(2.5, borderColor, 0.35);
          const bg = this.add.graphics();
          this.drawBubbleShape(bg, borderColor, false);
          const tagText = this.add.text(0, -16, `${m.ageLabel} \u2022 ${m.languageTag}`, {
            fontFamily: "VarelaRound, sans-serif",
            fontSize: "11px",
            fontStyle: "bold",
            color: "#6a5040"
          }).setOrigin(0.5);
          const label = this.add.text(0, 4, m.shortLabel, {
            fontFamily: "LilitaOne, VarelaRound, sans-serif",
            fontSize: "19px",
            color: "#3c2a1e"
          }).setOrigin(0.5);
          container.add([wave2, wave1, bg, tagText, label]);
          container.setSize(166, 72);
          container.setInteractive({ useHandCursor: true });
          container.on("pointerover", () => {
            if (this.modalOpen || !this.isPlaying) return;
            this.tweens.add({
              targets: container,
              scaleX: 1.08,
              scaleY: 1.08,
              duration: 140,
              ease: "Back.easeOut"
            });
          });
          container.on("pointerout", () => {
            this.tweens.add({
              targets: container,
              scaleX: 1,
              scaleY: 1,
              duration: 140,
              ease: "Sine.easeOut"
            });
          });
          container.on("pointerup", () => {
            if (this.dragMoved || this.modalOpen || !this.isPlaying) return;
            const b = this.bubbles.get(m.id);
            if (!b || !b.unlocked) {
              this.bus?.emit("bubble:locked", m);
              return;
            }
            this.playBubblePopFx(container.x, container.y, borderColor);
            this.bounceChild(phase.id);
            this.bus?.emit("bubble:selected", m);
          });
          this.bubbles.set(m.id, {
            milestone: m,
            container,
            bg,
            wave1,
            wave2,
            label,
            tagText,
            baseX: bx,
            baseY: by,
            phaseOffset: idx * 1.15,
            completed: false,
            unlocked: phase.id === 1
          });
          const nodeX = phase.worldX + m.offsetX * 0.55;
          const nodeY = this.floorY + 18;
          const nodeContainer = this.add.container(nodeX, nodeY).setDepth(11);
          const nodeCircle = this.add.circle(0, 0, 11, 16775406, 1).setStrokeStyle(3, borderColor, 1);
          const nodeStar = this.add.text(0, 0, "\u2022", {
            fontFamily: "LilitaOne, sans-serif",
            fontSize: "14px",
            color: "#5a3e2b"
          }).setOrigin(0.5);
          nodeContainer.add([nodeCircle, nodeStar]);
          this.milestoneNodes.set(m.id, nodeContainer);
          idx++;
        }
      }
    }
    drawBubbleShape(g, borderColor, completed) {
      g.clear();
      const fill = completed ? 15136490 : 16776696;
      const stroke = completed ? 4287823 : borderColor;
      g.fillStyle(3942942, 0.14);
      g.fillRoundedRect(-80, -30, 160, 64, 24);
      g.fillStyle(fill, 0.98);
      g.lineStyle(3.5, stroke, 1);
      g.fillRoundedRect(-82, -34, 164, 64, 24);
      g.strokeRoundedRect(-82, -34, 164, 64, 24);
      g.fillStyle(fill, 0.98);
      g.fillTriangle(-10, 29, 10, 29, 0, 41);
      g.lineStyle(3, stroke, 1);
      g.lineBetween(-10, 30, 0, 41);
      g.lineBetween(10, 30, 0, 41);
    }
    drawTimelinePath() {
      this.timelineGfx.clear();
      this.timelineGfx.fillStyle(16774628, 0.72);
      this.timelineGfx.fillRect(0, this.floorY + 2, WORLD_WIDTH, 110);
      this.timelineGfx.lineStyle(10, 15257520, 1);
      this.timelineGfx.lineBetween(140, this.floorY + 18, WORLD_WIDTH - 140, this.floorY + 18);
      const unlockedZone = PHASES.find((p) => p.id === this.unlockedPhase) ?? PHASES[0];
      const progressEndX = Math.min(WORLD_WIDTH - 140, unlockedZone.worldX + 200);
      this.timelineGfx.lineStyle(10, 5999722, 0.85);
      this.timelineGfx.lineBetween(140, this.floorY + 18, progressEndX, this.floorY + 18);
      this.timelineGfx.lineStyle(2, 16775406, 0.85);
      for (let x = 160; x < WORLD_WIDTH - 160; x += 26) {
        this.timelineGfx.lineBetween(x, this.floorY + 18, x + 12, this.floorY + 18);
      }
    }
    syncProgress(completedIds, unlockedPhase, inSweetSpot) {
      this.completedSet = new Set(completedIds);
      this.unlockedPhase = unlockedPhase;
      this.inSweetSpot = inSweetSpot;
      for (const b of this.bubbles.values()) {
        const done = this.completedSet.has(b.milestone.id);
        const unlocked = b.milestone.phaseId <= this.unlockedPhase;
        b.completed = done;
        b.unlocked = unlocked;
        const borderColor = b.milestone.languageTag === "EN" ? 14248771 : b.milestone.languageTag === "ES" ? 4886712 : 5999722;
        this.drawBubbleShape(b.bg, borderColor, done);
        b.label.setText(done ? `\u2713 ${b.milestone.shortLabel}` : b.milestone.shortLabel);
        b.label.setColor(done ? "#416d4f" : "#3c2a1e");
        b.container.setAlpha(unlocked ? 1 : 0.42);
        b.wave1.setVisible(unlocked && !done);
        b.wave2.setVisible(unlocked && !done);
        const node = this.milestoneNodes.get(b.milestone.id);
        if (node) {
          const circle = node.getAt(0);
          const star = node.getAt(1);
          if (done) {
            circle.setFillStyle(16103746, 1);
            circle.setStrokeStyle(3, 5914155, 1);
            star.setText("\u2605");
            star.setColor("#3c2a1e");
          } else if (unlocked) {
            circle.setFillStyle(16775406, 1);
            circle.setStrokeStyle(3, borderColor, 1);
            star.setText("\u2022");
          } else {
            circle.setFillStyle(15260101, 1);
            circle.setStrokeStyle(2, 10257003, 1);
            star.setText("");
          }
        }
      }
      for (const [phaseId, cv] of this.childVisuals.entries()) {
        const unlocked = phaseId <= this.unlockedPhase;
        cv.sprite.setAlpha(unlocked ? 1 : 0.62);
        cv.plaque.setAlpha(unlocked ? 1 : 0.68);
      }
      this.drawTimelinePath();
    }
    setPlaying(playing) {
      this.isPlaying = playing;
    }
    setModalOpen(open) {
      this.modalOpen = open;
      if (open) {
        this.isDragging = false;
      }
    }
    focusPhase(phaseId, animate = true) {
      const phase = PHASES.find((p) => p.id === phaseId);
      if (!phase) return;
      this.currentPhase = phaseId;
      const cam = this.cameras.main;
      const zoom = cam.zoom || 1;
      const visibleW = this.scale.width / zoom;
      const maxScroll = Math.max(0, WORLD_WIDTH - visibleW);
      const targetX = import_phaser.default.Math.Clamp(phase.worldX - visibleW * 0.5, 0, maxScroll);
      if (this.camTween) {
        this.camTween.stop();
        this.camTween = void 0;
      }
      if (animate) {
        this.camTween = this.tweens.add({
          targets: cam,
          scrollX: targetX,
          duration: 620,
          ease: "Cubic.easeInOut"
        });
      } else {
        cam.scrollX = targetX;
      }
    }
    panBy(deltaX) {
      const cam = this.cameras.main;
      const zoom = cam.zoom || 1;
      const maxScroll = Math.max(0, WORLD_WIDTH - this.scale.width / zoom);
      cam.scrollX = import_phaser.default.Math.Clamp(cam.scrollX + deltaX, 0, maxScroll);
      this.syncActivePhaseFromCamera();
    }
    getCameraX() {
      return Math.round(this.cameras.main?.scrollX ?? 0);
    }
    celebrateActivity(colorHex = 5999722) {
      const cv = this.childVisuals.get(this.currentPhase);
      if (!cv) return;
      this.bounceChild(this.currentPhase);
      this.playBubblePopFx(cv.sprite.x, cv.sprite.y - 120, colorHex);
    }
    bounceChild(phaseId) {
      const cv = this.childVisuals.get(phaseId);
      if (!cv) return;
      this.tweens.killTweensOf(cv.sprite);
      cv.sprite.setScale(cv.baseScale);
      this.tweens.add({
        targets: cv.sprite,
        scaleX: cv.baseScale * 1.07,
        scaleY: cv.baseScale * 0.93,
        duration: 90,
        yoyo: true,
        ease: "Quad.easeOut",
        onComplete: () => {
          this.tweens.add({
            targets: cv.sprite,
            y: cv.baseY - 16,
            duration: 140,
            yoyo: true,
            ease: "Sine.easeOut"
          });
        }
      });
    }
    playBubblePopFx(x, y, color) {
      const ring = this.add.circle(x, y, 24, color, 0).setStrokeStyle(4, color, 0.9).setDepth(30);
      this.tweens.add({
        targets: ring,
        scale: 2.6,
        alpha: 0,
        duration: 420,
        ease: "Cubic.easeOut",
        onComplete: () => ring.destroy()
      });
      const palette = [color, 16103746, 16775406, 14248771, 5999722];
      for (let i = 0; i < 10; i++) {
        const angle = Math.PI * 2 * i / 10 + import_phaser.default.Math.FloatBetween(-0.2, 0.2);
        const dist = import_phaser.default.Math.Between(36, 86);
        const dot = this.add.circle(x, y, import_phaser.default.Math.FloatBetween(4, 7.5), palette[i % palette.length], 0.95).setDepth(31);
        this.tweens.add({
          targets: dot,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist - 14,
          scale: 0.2,
          alpha: 0,
          duration: import_phaser.default.Math.Between(340, 540),
          ease: "Quad.easeOut",
          onComplete: () => dot.destroy()
        });
      }
    }
    syncActivePhaseFromCamera() {
      const cam = this.cameras.main;
      const zoom = cam.zoom || 1;
      const centerX = cam.scrollX + this.scale.width / zoom * 0.5;
      let closest = 1;
      let bestDist = Infinity;
      for (const p of PHASES) {
        const d = Math.abs(p.worldX - centerX);
        if (d < bestDist) {
          bestDist = d;
          closest = p.id;
        }
      }
      if (closest !== this.currentPhase) {
        this.currentPhase = closest;
        this.bus?.emit("phase:viewed", closest);
      }
    }
    layoutScene(width, height) {
      if (!this.cameras?.main || !this.bgTile) return;
      const cam = this.cameras.main;
      const isPortrait = height > width;
      const baseZoom = isPortrait ? import_phaser.default.Math.Clamp(height / this.worldHeight, 0.85, 1.35) : import_phaser.default.Math.Clamp(height / this.worldHeight, 0.55, 1.35);
      cam.setZoom(baseZoom);
      cam.setBounds(0, 0, WORLD_WIDTH, this.worldHeight);
      const visibleH = height / baseZoom;
      cam.scrollY = Math.max(0, (this.worldHeight - visibleH) * 0.5);
      const bgTex = this.textures.get("nursery_bg").getSourceImage();
      const bgScale = this.worldHeight / (bgTex?.height || 1024);
      this.bgTile.setTileScale(bgScale, bgScale);
      this.bgTile.setSize(WORLD_WIDTH + 600, this.worldHeight);
    }
    stepSimulation(dtSeconds) {
      this.elapsed += dtSeconds;
      for (const cv of this.childVisuals.values()) {
        const wave = Math.sin(this.elapsed * 2.1 + cv.phase.id * 1.3);
        cv.sprite.scaleY = cv.baseScale * (1 + wave * 0.014);
        cv.sprite.scaleX = cv.baseScale * (1 - wave * 8e-3);
      }
      for (const b of this.bubbles.values()) {
        const bob = Math.sin(this.elapsed * 2.2 + b.phaseOffset) * 7;
        b.container.y = b.baseY + bob;
        if (b.unlocked && !b.completed) {
          const pulse1 = (this.elapsed * 0.85 + b.phaseOffset * 0.3) % 1;
          const pulse2 = (pulse1 + 0.5) % 1;
          b.wave1.setScale(0.75 + pulse1 * 0.85);
          b.wave1.setAlpha((1 - pulse1) * (this.inSweetSpot ? 0.65 : 0.42));
          b.wave2.setScale(0.75 + pulse2 * 0.85);
          b.wave2.setAlpha((1 - pulse2) * (this.inSweetSpot ? 0.5 : 0.3));
        }
      }
      for (const m of this.dustMotes) {
        m.dot.x += m.speedX * dtSeconds;
        m.dot.y += m.speedY * dtSeconds;
        m.dot.alpha = 0.25 + 0.28 * (0.5 + 0.5 * Math.sin(this.elapsed * 1.8 + m.alphaPhase));
        if (m.dot.x > WORLD_WIDTH - 20) m.dot.x = 20;
        if (m.dot.y < 50) m.dot.y = this.floorY - 90;
        if (m.dot.y > this.floorY - 70) m.dot.y = 60;
      }
      if (this.isPlaying && !this.modalOpen) {
        const panSpeed = 520 * dtSeconds;
        if (this.cursors?.left.isDown || this.keyA?.isDown) {
          this.panBy(-panSpeed);
        } else if (this.cursors?.right.isDown || this.keyD?.isDown) {
          this.panBy(panSpeed);
        }
      } else if (!this.isPlaying) {
        const cam = this.cameras.main;
        const zoom = cam.zoom || 1;
        const maxScroll = Math.max(0, WORLD_WIDTH - this.scale.width / zoom);
        cam.scrollX = (0.5 + 0.5 * Math.sin(this.elapsed * 0.12 - Math.PI / 2)) * Math.min(maxScroll, 950);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
  };

  // src/ui/HudController.ts
  var TUTORIAL_STEPS = [
    {
      tag: "Welcome, Psycholinguist! (1/3)",
      title: "Follow Maya from 6 Months to 6 Years",
      body: "Scroll or drag across this cozy bilingual home to watch Maya grow through 4 real-world language stages\u2014from infant babbling to fluent bilingual executive control!",
      tip: "Use the timeline buttons, drag the room, or press Left/Right arrow keys to pan."
    },
    {
      tag: "Pop & Analyze Speech Bubbles (2/3)",
      title: "Spot Emergent Grammar Rules",
      body: 'Tap any floating sound-wave speech bubble to inspect what Maya said\u2014like "I goed to the park!" Match each utterance to its linguistic rule to earn Insight Points and unlock Home Tips.',
      tip: "Don\u2019t worry about mistakes: you\u2019ll get a friendly hint so you can learn every concept!"
    },
    {
      tag: "Balance Two Languages (3/3)",
      title: "Unlock Bilingual Executive Control",
      body: "Watch the Dual-Language Exposure bar at the top. Use Storytime (EN), Cuento (ES), Bilingual Song, and Family Dinner at the bottom to keep EN & ES in the green Sweet Spot (40%\u201360%) for a +50% Insight Bonus!",
      tip: "Ready? Let\u2019s meet 9-month-old Maya in Phase 1!"
    }
  ];
  var HudController = class {
    bus;
    audio;
    titleOverlay;
    btnStart;
    btnContinue;
    titleBestScore;
    uiRoot;
    phasePillsEl;
    enPctEl;
    esPctEl;
    exposureStatusEl;
    exposureMarkerEl;
    hudScoreEl;
    hudMilestonesEl;
    logBadgeEl;
    btnFieldLog;
    btnHelp;
    btnMute;
    toastEl;
    modalBackdrop;
    modalCard;
    toastTimer;
    activeModalType = "none";
    tutorialIndex = 0;
    gameplayVisible = false;
    constructor(bus, audio) {
      this.bus = bus;
      this.audio = audio;
      this.titleOverlay = document.getElementById("title-overlay");
      this.btnStart = document.getElementById("btn-start");
      this.btnContinue = document.getElementById("btn-continue");
      this.titleBestScore = document.getElementById("title-best-score");
      this.uiRoot = document.getElementById("ui-root");
      this.phasePillsEl = document.getElementById("phase-pills");
      this.enPctEl = document.getElementById("en-pct");
      this.esPctEl = document.getElementById("es-pct");
      this.exposureStatusEl = document.getElementById("exposure-status");
      this.exposureMarkerEl = document.getElementById("exposure-marker");
      this.hudScoreEl = document.getElementById("hud-score");
      this.hudMilestonesEl = document.getElementById("hud-milestones");
      this.logBadgeEl = document.getElementById("log-badge");
      this.btnFieldLog = document.getElementById("btn-field-log");
      this.btnHelp = document.getElementById("btn-help");
      this.btnMute = document.getElementById("btn-mute");
      this.toastEl = document.getElementById("toast-banner");
      this.modalBackdrop = document.getElementById("modal-backdrop");
      this.modalCard = document.getElementById("modal-card");
      this.bindEvents();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playFlip();
        this.bus.emit("ui:start-new");
      });
      this.btnContinue.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playFlip();
        this.bus.emit("ui:continue");
      });
      this.btnFieldLog.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playFlip();
        this.bus.emit("ui:open-log");
      });
      this.btnHelp.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playFlip();
        this.showTutorial(0);
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      });
      document.querySelectorAll("[data-activity]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          const id = btn.dataset.activity;
          this.bus.emit("ui:activity", id);
        });
      });
      document.getElementById("btn-pan-left")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.bus.emit("ui:pan", -340);
      });
      document.getElementById("btn-pan-right")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.bus.emit("ui:pan", 340);
      });
      window.addEventListener("keydown", (e) => {
        if (this.activeModalType !== "none") {
          if (e.key === "Escape" && (this.activeModalType === "log" || this.activeModalType === "milestone")) {
            this.closeModal();
          } else if ((e.key === "Enter" || e.key === " ") && this.activeModalType === "tutorial") {
            e.preventDefault();
            const nextBtn = this.modalCard.querySelector("[data-primary-action]");
            nextBtn?.click();
          } else if ((e.key === "Enter" || e.key === " ") && this.activeModalType === "wizard") {
            e.preventDefault();
            this.closeModal();
          }
        }
      });
    }
    updateTitleScreen(hasSave, highScore) {
      this.btnContinue.classList.toggle("hidden", !hasSave);
      if (highScore > 0) {
        this.titleBestScore.textContent = `Best Psycholinguist Insight: ${highScore}`;
        this.titleBestScore.classList.remove("hidden");
      } else {
        this.titleBestScore.classList.add("hidden");
      }
    }
    showTitle() {
      this.gameplayVisible = false;
      this.closeModal(true);
      this.titleOverlay.classList.remove("hidden");
      this.uiRoot.classList.add("hidden");
    }
    showGameplay() {
      this.gameplayVisible = true;
      this.titleOverlay.classList.add("hidden");
      if (this.activeModalType === "none") {
        this.uiRoot.classList.remove("hidden");
      }
      this.btnMute.textContent = this.audio.isMuted() ? "\u{1F507}" : "\u{1F50A}";
    }
    openModalBackdrop() {
      this.uiRoot.classList.add("hidden");
      this.modalBackdrop.classList.remove("hidden");
      this.bus.emit("ui:modal-opened");
    }
    renderHud(save, viewedPhase) {
      this.phasePillsEl.innerHTML = "";
      for (const p of PHASES) {
        const btn = document.createElement("button");
        const phaseDone = p.milestones.every((m) => save.completedMilestones.includes(m.id));
        const locked = p.id > save.unlockedPhase;
        btn.className = "phase-pill";
        if (phaseDone) btn.classList.add("done");
        else if (p.id === viewedPhase) btn.classList.add("active");
        if (locked) btn.classList.add("locked");
        btn.textContent = phaseDone ? `\u2713 ${p.shortAge}` : p.shortAge;
        btn.title = `${p.title} (${p.shortAge})`;
        btn.disabled = locked;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playFlip();
          this.bus.emit("ui:focus-phase", p.id);
        });
        this.phasePillsEl.appendChild(btn);
      }
      const esPct = Math.round(save.exposureBalance);
      const enPct = 100 - esPct;
      const balanced = isBalanceInSweetSpot(save.exposureBalance);
      this.enPctEl.textContent = `${enPct}%`;
      this.esPctEl.textContent = `${esPct}%`;
      this.exposureMarkerEl.style.left = `${esPct}%`;
      if (balanced) {
        this.exposureStatusEl.textContent = "Sweet Spot +50%";
        this.exposureStatusEl.className = "exposure-status balanced";
      } else if (enPct > 60) {
        this.exposureStatusEl.textContent = "Add Espa\xF1ol!";
        this.exposureStatusEl.className = "exposure-status drifting";
      } else {
        this.exposureStatusEl.textContent = "Add English!";
        this.exposureStatusEl.className = "exposure-status drifting";
      }
      this.hudScoreEl.textContent = String(save.score);
      this.hudMilestonesEl.textContent = `${save.completedMilestones.length}/${ALL_MILESTONES.length}`;
      this.logBadgeEl.textContent = String(save.completedMilestones.length);
    }
    showToast(message, durationMs = 2800) {
      this.toastEl.textContent = message;
      this.toastEl.classList.remove("hidden");
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.classList.add("hidden");
      }, durationMs);
    }
    isModalOpen() {
      return this.activeModalType !== "none";
    }
    closeModal(silent = false) {
      this.activeModalType = "none";
      this.modalBackdrop.classList.add("hidden");
      this.modalCard.innerHTML = "";
      if (this.gameplayVisible) {
        this.uiRoot.classList.remove("hidden");
      }
      if (!silent) {
        this.bus.emit("ui:modal-closed");
      }
    }
    showTutorial(stepIndex = 0) {
      this.activeModalType = "tutorial";
      this.tutorialIndex = stepIndex;
      const step = TUTORIAL_STEPS[stepIndex];
      const isLast = stepIndex === TUTORIAL_STEPS.length - 1;
      this.modalCard.innerHTML = `
      <div class="modal-tag">${step.tag}</div>
      <h2>${step.title}</h2>
      <p class="modal-body">${step.body}</p>
      <div class="home-tip-box"><strong>Quick Tip:</strong> ${step.tip}</div>
      <div class="modal-footer">
        ${stepIndex > 0 ? '<button id="tut-prev" class="btn btn-cream btn-sm">Back</button>' : '<button id="tut-skip" class="btn btn-cream btn-sm">Skip</button>'}
        <button id="tut-next" class="btn" data-primary-action="true">${isLast ? "Let's Explore!" : "Next \u2192"}</button>
      </div>
    `;
      this.openModalBackdrop();
      document.getElementById("tut-skip")?.addEventListener("click", () => {
        this.audio.playFlip();
        this.closeModal();
        this.bus.emit("ui:tutorial-finished");
      });
      document.getElementById("tut-prev")?.addEventListener("click", () => {
        this.audio.playFlip();
        this.showTutorial(stepIndex - 1);
      });
      document.getElementById("tut-next")?.addEventListener("click", () => {
        this.audio.playFlip();
        if (isLast) {
          this.closeModal();
          this.bus.emit("ui:tutorial-finished");
        } else {
          this.showTutorial(stepIndex + 1);
        }
      });
    }
    showPhaseWizard(phase) {
      this.activeModalType = "wizard";
      const glossaryHtml = phase.glossary.map(
        (g) => `
        <div class="glossary-item">
          <strong>${g.term}:</strong> ${g.definition}
        </div>
      `
      ).join("");
      this.modalCard.innerHTML = `
      <div class="modal-tag">New Stage Unlocked \u2022 Phase ${phase.id} (${phase.shortAge})</div>
      <h2>${phase.title}</h2>
      <p class="modal-body">${phase.wizardIntro}</p>
      <div class="glossary-grid">${glossaryHtml}</div>
      <div class="modal-footer">
        <button id="wizard-go" class="btn btn-sage" data-primary-action="true">Explore ${phase.shortAge} Milestones</button>
      </div>
    `;
      this.openModalBackdrop();
      document.getElementById("wizard-go")?.addEventListener("click", () => {
        this.audio.playFlip();
        this.closeModal();
      });
    }
    showMilestoneAnalyzer(milestone, alreadyCompleted, inSweetSpot) {
      this.activeModalType = "milestone";
      const choicesHtml = milestone.choices.map(
        (c) => `
        <button class="choice-btn ${alreadyCompleted && c.isCorrect ? "correct" : ""}" data-choice-id="${c.id}" ${alreadyCompleted ? "disabled" : ""}>
          ${c.label}
        </button>
      `
      ).join("");
      const bonusPill = inSweetSpot ? ' \u2022 <span style="color:#416d4f">Executive Control Bonus (+50%) Ready!</span>' : ' \u2022 <span style="color:#b4512d">Balance EN/ES for +50% Bonus</span>';
      this.modalCard.innerHTML = `
      <div class="modal-tag">Speech Sample \u2022 ${milestone.ageLabel} (${milestone.languageTag})</div>
      <h2>What is Maya\u2019s brain doing here?</h2>
      <div class="utterance-box">
        <div class="utterance-quote">${milestone.utterance}</div>
        <p class="utterance-context">${milestone.context}</p>
      </div>
      <div style="font-size:12.5px; color:#6a5040; margin-bottom:8px;">
        Choose the matching linguistic rule${bonusPill}
      </div>
      <div id="choice-list" class="choice-list">${choicesHtml}</div>
      <div id="analyzer-feedback"></div>
      <div class="modal-footer">
        <button id="analyzer-close" class="btn btn-cream btn-sm">${alreadyCompleted ? "Back to Timeline" : "Close"}</button>
      </div>
    `;
      const feedbackEl = document.getElementById("analyzer-feedback");
      const closeBtn = document.getElementById("analyzer-close");
      const renderSuccess = (pointsEarned, gotBonus) => {
        feedbackEl.innerHTML = `
        <div class="feedback-box success">
          <strong>\u2713 Spot on! ${milestone.ruleName}</strong>
          ${pointsEarned ? `<span style="float:right; font-weight:700; color:#416d4f;">+${pointsEarned} Insight${gotBonus ? " (Bilingual Bonus!)" : ""}</span>` : ""}
          <p style="margin:6px 0 0 0;">${milestone.takeaway}</p>
        </div>
        <div class="home-tip-box">
          <strong>\u{1F3E1} Real-World Home Tip:</strong> ${milestone.homeTip}
        </div>
      `;
        closeBtn.textContent = "Continue Journey";
        closeBtn.className = "btn btn-sage";
      };
      if (alreadyCompleted) {
        renderSuccess();
      }
      this.modalCard.querySelectorAll(".choice-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const choiceId = btn.dataset.choiceId;
          const choice = milestone.choices.find((c) => c.id === choiceId);
          if (!choice) return;
          if (choice.isCorrect) {
            btn.classList.add("correct");
            this.modalCard.querySelectorAll(".choice-btn").forEach((b) => {
              b.disabled = true;
            });
            this.audio.playChime();
            const basePts = 100;
            const earned = inSweetSpot ? 150 : basePts;
            renderSuccess(earned, inSweetSpot);
            this.bus.emit("milestone:solved", { milestone, earned, gotBonus: inSweetSpot });
          } else {
            btn.classList.add("wrong");
            btn.disabled = true;
            this.audio.playAlert();
            feedbackEl.innerHTML = `
            <div class="feedback-box hint">
              <strong>Almost! Let\u2019s look closer:</strong> ${milestone.hint}
            </div>
          `;
          }
        });
      });
      closeBtn.addEventListener("click", () => {
        this.audio.playFlip();
        this.closeModal();
      });
      this.openModalBackdrop();
    }
    showFieldLog(completedIds) {
      this.activeModalType = "log";
      const entries = completedIds.map((id) => MILESTONE_BY_ID[id]).filter((m) => Boolean(m)).map((m) => ({
        milestoneId: m.id,
        phaseId: m.phaseId,
        ageLabel: m.ageLabel,
        utterance: m.utterance,
        ruleName: m.ruleName,
        takeaway: m.takeaway,
        homeTip: m.homeTip
      }));
      const listHtml = entries.length === 0 ? `<p class="modal-body" style="color:#6a5040;">Your Field Log is ready! Tap any floating speech bubble on the timeline to analyze Maya\u2019s speech and unlock real-world Home Tips.</p>` : entries.map(
        (e) => `
            <div class="log-entry">
              <div class="log-entry-head">
                <span class="log-quote">${e.utterance} <small style="font-family:VarelaRound; color:#6a5040;">(${e.ageLabel})</small></span>
                <span class="log-rule">${e.ruleName}</span>
              </div>
              <p class="log-text">${e.takeaway}</p>
              <p class="log-tip">\u{1F3E1} Home Tip: ${e.homeTip}</p>
            </div>
          `
      ).join("");
      this.modalCard.innerHTML = `
      <div class="modal-tag">Psycholinguist Field Log \u2022 ${entries.length}/${ALL_MILESTONES.length} Logged</div>
      <h2>Maya\u2019s Language Journal &amp; Home Tips</h2>
      <div>${listHtml}</div>
      <div class="modal-footer">
        <button id="log-close" class="btn btn-sage">Back to Timeline</button>
      </div>
    `;
      document.getElementById("log-close")?.addEventListener("click", () => {
        this.audio.playFlip();
        this.closeModal();
      });
      this.openModalBackdrop();
    }
    showCompletionSummary(save, highScore) {
      this.activeModalType = "summary";
      const rating = save.focusBonusCount >= 9 ? "Harmonic Bilingual Maestro" : save.focusBonusCount >= 5 ? "Balanced Dual-Language Guide" : "Curious Psycholinguist";
      this.modalCard.innerHTML = `
      <div class="modal-tag">Age 6 Milestone Complete! \u{1F389}</div>
      <h2>Maya\u2019s Bilingual Linguistic Profile</h2>
      <p class="modal-body">
        From 7-month babbling to 6-year cognitive task-switching, you tracked how Maya\u2019s brain tuned native phonemes, extracted systematic grammar rules (<em>-ed</em> and <em>-s</em>), and built lifelong Bilingual Executive Control!
      </p>
      <div class="summary-stats">
        <div class="summary-stat">
          <div class="summary-stat-val">${save.score}</div>
          <div class="summary-stat-lbl">Insight Score (Best: ${Math.max(highScore, save.score)})</div>
        </div>
        <div class="summary-stat">
          <div class="summary-stat-val">${save.focusBonusCount}/12</div>
          <div class="summary-stat-lbl">Executive Control Bonuses</div>
        </div>
      </div>
      <div class="home-tip-box" style="text-align:center;">
        <strong>Profile Rating:</strong> ${rating}<br/>
        <span style="font-size:12.5px; color:#5a3e2b;">Rules Mastered: Phoneme Tuning \u2022 Holophrases \u2022 Overgeneralization \u2022 Code-Switching</span>
      </div>
      <div class="modal-footer">
        <button id="sum-log" class="btn btn-sky btn-sm">Review Field Log</button>
        <button id="sum-replay" class="btn">Play Again</button>
      </div>
    `;
      document.getElementById("sum-log")?.addEventListener("click", () => {
        this.audio.playFlip();
        this.showFieldLog(save.completedMilestones);
      });
      document.getElementById("sum-replay")?.addEventListener("click", () => {
        this.audio.playFlip();
        this.bus.emit("ui:start-new");
      });
      this.openModalBackdrop();
    }
    getActivityInfo(id) {
      return EXPOSURE_ACTIVITIES[id];
    }
  };

  // src/main.ts
  var SAVE_KEY = "babble_save_v1";
  var HIGH_SCORE_KEY = "babble_high_score";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    currentPhase: 1,
    unlockedPhase: 1,
    score: 0,
    focusBonusCount: 0,
    exposureBalance: 50,
    completedMilestones: [],
    seenPhaseWizards: [],
    tutorialSeen: false
  };
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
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
      if (hwRepeat && this.uvMatrix?.quad) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
    const r = raw;
    const clampPhase = (n) => {
      const v = Number(n);
      if (v === 1 || v === 2 || v === 3 || v === 4) return v;
      return 1;
    };
    const validMilestoneSet = new Set(ALL_MILESTONES.map((m) => m.id));
    const completed = Array.isArray(r.completedMilestones) ? r.completedMilestones.filter((id) => typeof id === "string" && validMilestoneSet.has(id)) : [];
    const seenWizards = Array.isArray(r.seenPhaseWizards) ? r.seenPhaseWizards.map(clampPhase) : [];
    return {
      schemaVersion: 1,
      currentPhase: clampPhase(r.currentPhase),
      unlockedPhase: clampPhase(r.unlockedPhase),
      score: Number.isFinite(r.score) ? Math.max(0, Number(r.score)) : 0,
      focusBonusCount: Number.isFinite(r.focusBonusCount) ? Math.max(0, Number(r.focusBonusCount)) : 0,
      exposureBalance: Number.isFinite(r.exposureBalance) ? import_phaser2.default.Math.Clamp(Number(r.exposureBalance), 5, 95) : 50,
      completedMilestones: completed,
      seenPhaseWizards: Array.from(new Set(seenWizards)),
      tutorialSeen: Boolean(r.tutorialSeen)
    };
  }
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const bus = new eventemitter3_default();
    const audio = new GameAudio();
    void audio.preload();
    const hud = new HudController(bus, audio);
    const loadedRaw = await loadState(SAVE_KEY, null);
    const loadedHigh = await loadState(HIGH_SCORE_KEY, 0);
    let highScore = Number.isFinite(loadedHigh) ? loadedHigh : 0;
    let save = loadedRaw ? hydrateSave(loadedRaw) : structuredClone(DEFAULT_SAVE);
    let hasExistingRun = Boolean(loadedRaw && save.completedMilestones.length > 0 && save.completedMilestones.length < ALL_MILESTONES.length);
    let screen = "title";
    let viewedPhase = save.currentPhase;
    let timelineScene = null;
    let pendingPhaseWizard = null;
    let pendingSummary = false;
    hud.updateTitleScreen(hasExistingRun, highScore);
    const buildStateSnapshot = () => ({
      screen,
      score: save.score,
      highScore: Math.max(highScore, save.score),
      currentPhase: viewedPhase,
      unlockedPhase: save.unlockedPhase,
      exposureBalance: Math.round(save.exposureBalance),
      inSweetSpot: isBalanceInSweetSpot(save.exposureBalance),
      milestonesCompleted: save.completedMilestones.length,
      totalMilestones: ALL_MILESTONES.length,
      focusBonusCount: save.focusBonusCount,
      modalOpen: hud.isModalOpen(),
      player: {
        cameraX: timelineScene?.getCameraX() ?? 0,
        phase: viewedPhase
      }
    });
    const syncAll = () => {
      const balanced = isBalanceInSweetSpot(save.exposureBalance);
      timelineScene?.syncProgress(save.completedMilestones, save.unlockedPhase, balanced);
      hud.renderHud(save, viewedPhase);
      if (window.game) {
        window.game.state = buildStateSnapshot();
      }
    };
    const persistCheckpoint = () => {
      highScore = Math.max(highScore, save.score);
      void saveState(HIGH_SCORE_KEY, highScore);
      void saveState(SAVE_KEY, save);
    };
    const maybeOpenPhaseWizard = (phaseId) => {
      if (save.seenPhaseWizards.includes(phaseId)) return;
      const phaseDef = PHASES.find((p) => p.id === phaseId);
      if (!phaseDef) return;
      save.seenPhaseWizards.push(phaseId);
      persistCheckpoint();
      hud.showPhaseWizard(phaseDef);
    };
    const beginGameplay = (isNew) => {
      if (isNew) {
        save = structuredClone(DEFAULT_SAVE);
        void deleteState(SAVE_KEY);
        viewedPhase = 1;
        pendingPhaseWizard = null;
        pendingSummary = false;
      } else {
        viewedPhase = save.unlockedPhase;
      }
      screen = "playing";
      hud.showGameplay();
      timelineScene?.setPlaying(true);
      timelineScene?.focusPhase(viewedPhase, false);
      syncAll();
      if (isNew && !save.tutorialSeen) {
        pendingPhaseWizard = 1;
        hud.showTutorial(0);
      } else {
        maybeOpenPhaseWizard(viewedPhase);
      }
    };
    const triggerActivity = (activityId) => {
      if (screen !== "playing") return;
      const act = EXPOSURE_ACTIVITIES[activityId];
      if (!act) return;
      const wasBalanced = isBalanceInSweetSpot(save.exposureBalance);
      let nextBal = save.exposureBalance + act.balanceShift;
      if (act.centerPull > 0) {
        const diff = 50 - nextBal;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), act.centerPull);
        nextBal += step;
      }
      save.exposureBalance = import_phaser2.default.Math.Clamp(Math.round(nextBal), 5, 95);
      const nowBalanced = isBalanceInSweetSpot(save.exposureBalance);
      if (nowBalanced) {
        audio.playBoost();
        save.score += act.focusBonus;
        timelineScene?.celebrateActivity(5999722);
        hud.showToast(
          wasBalanced ? `${act.toastMessage} (+${act.focusBonus} Focus)` : `${act.toastMessage} Sweet Spot Active (+50% Insight)!`
        );
      } else {
        audio.playPop();
        timelineScene?.celebrateActivity(act.id === "story_en" ? 14248771 : 4886712);
        hud.showToast(act.toastMessage);
      }
      syncAll();
      persistCheckpoint();
    };
    bus.on("scene:ready", (scene) => {
      timelineScene = scene;
      syncAll();
    });
    bus.on("ui:start-new", () => {
      beginGameplay(true);
    });
    bus.on("ui:continue", () => {
      beginGameplay(false);
    });
    bus.on("ui:tutorial-finished", () => {
      save.tutorialSeen = true;
      persistCheckpoint();
      if (pendingPhaseWizard) {
        const p = pendingPhaseWizard;
        pendingPhaseWizard = null;
        maybeOpenPhaseWizard(p);
      }
    });
    bus.on("ui:modal-opened", () => {
      timelineScene?.setModalOpen(true);
      if (window.game) window.game.state = buildStateSnapshot();
    });
    bus.on("ui:modal-closed", () => {
      timelineScene?.setModalOpen(false);
      if (pendingSummary) {
        pendingSummary = false;
        screen = "gameover";
        timelineScene?.setPlaying(false);
        hud.showCompletionSummary(save, highScore);
        if (window.game) window.game.state = buildStateSnapshot();
        return;
      }
      if (pendingPhaseWizard) {
        const p = pendingPhaseWizard;
        pendingPhaseWizard = null;
        timelineScene?.focusPhase(p, true);
        viewedPhase = p;
        syncAll();
        maybeOpenPhaseWizard(p);
        return;
      }
      if (window.game) window.game.state = buildStateSnapshot();
    });
    bus.on("ui:open-log", () => {
      hud.showFieldLog(save.completedMilestones);
    });
    bus.on("ui:focus-phase", (phaseId) => {
      if (phaseId > save.unlockedPhase) return;
      viewedPhase = phaseId;
      save.currentPhase = phaseId;
      timelineScene?.focusPhase(phaseId, true);
      syncAll();
      maybeOpenPhaseWizard(phaseId);
    });
    bus.on("phase:viewed", (phaseId) => {
      viewedPhase = phaseId;
      hud.renderHud(save, viewedPhase);
      if (window.game) window.game.state = buildStateSnapshot();
    });
    bus.on("ui:pan", (dx) => {
      timelineScene?.panBy(dx);
    });
    bus.on("ui:activity", (activityId) => {
      triggerActivity(activityId);
    });
    bus.on("child:tapped", (phaseId) => {
      audio.playPop();
      const phase = PHASES.find((p) => p.id === phaseId);
      if (phase) {
        hud.showToast(`Maya (${phase.shortAge}) in the ${phase.zoneName}! Tap a speech bubble above.`);
      }
    });
    bus.on("bubble:locked", (milestone) => {
      audio.playAlert();
      hud.showToast(`Complete Phase ${milestone.phaseId - 1} milestones first to unlock ${milestone.ageLabel}!`);
    });
    bus.on("bubble:selected", (milestone) => {
      audio.playPop();
      const alreadyDone = save.completedMilestones.includes(milestone.id);
      const inSweetSpot = isBalanceInSweetSpot(save.exposureBalance);
      hud.showMilestoneAnalyzer(milestone, alreadyDone, inSweetSpot);
    });
    bus.on(
      "milestone:solved",
      ({ milestone, earned, gotBonus }) => {
        if (!save.completedMilestones.includes(milestone.id)) {
          save.completedMilestones.push(milestone.id);
          save.score += earned;
          if (gotBonus) {
            save.focusBonusCount += 1;
          }
          save.exposureBalance = import_phaser2.default.Math.Clamp(
            save.exposureBalance + milestone.driftDelta,
            10,
            90
          );
          const nowBalanced = isBalanceInSweetSpot(save.exposureBalance);
          if (!nowBalanced) {
            hud.showToast(
              save.exposureBalance < 40 ? "Exposure drifted toward English \u2014 try Cuento (ES) or Bilingual Song!" : "Exposure drifted toward Espa\xF1ol \u2014 try Storytime (EN) or Bilingual Song!",
              3600
            );
          }
          const phaseDef = PHASES.find((p) => p.id === milestone.phaseId);
          const phaseComplete = phaseDef?.milestones.every(
            (m) => save.completedMilestones.includes(m.id)
          );
          if (phaseComplete) {
            if (milestone.phaseId < 4) {
              const nextPhase = milestone.phaseId + 1;
              if (nextPhase > save.unlockedPhase) {
                save.unlockedPhase = nextPhase;
                save.currentPhase = nextPhase;
                pendingPhaseWizard = nextPhase;
              }
            } else if (save.completedMilestones.length >= ALL_MILESTONES.length) {
              pendingSummary = true;
            }
          }
          highScore = Math.max(highScore, save.score);
          syncAll();
          persistCheckpoint();
        }
      }
    );
    registerAutoSave(
      () => ({
        [HIGH_SCORE_KEY]: Math.max(highScore, save.score),
        [SAVE_KEY]: save
      }),
      { intervalMs: 1e4 }
    );
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#f5e6cf",
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: []
    });
    game.scene.add("TimelineScene", TimelineScene, true, { bus });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      state: buildStateSnapshot(),
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          timelineScene?.stepSimulation(dt);
        }
        if (window.game) {
          window.game.state = buildStateSnapshot();
        }
      },
      pause() {
        game.scene.pause("TimelineScene");
      },
      resume() {
        game.scene.resume("TimelineScene");
      },
      startNewGame() {
        beginGameplay(true);
      },
      openMilestone(milestoneId) {
        const m = MILESTONE_BY_ID[milestoneId];
        if (!m) return;
        hud.showMilestoneAnalyzer(
          m,
          save.completedMilestones.includes(m.id),
          isBalanceInSweetSpot(save.exposureBalance)
        );
      },
      triggerActivity(activityId) {
        triggerActivity(activityId);
      },
      focusPhase(phaseId) {
        viewedPhase = phaseId;
        timelineScene?.focusPhase(phaseId, false);
        syncAll();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLW9IQmpZdS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvY3VycmljdWx1bS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2NlbmVzL1RpbWVsaW5lU2NlbmUudHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQge1xuICBkZWxldGVTdGF0ZSxcbiAgbG9hZFN0YXRlLFxuICByZWdpc3RlckF1dG9TYXZlLFxuICBzYXZlU3RhdGUsXG59IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHtcbiAgQUxMX01JTEVTVE9ORVMsXG4gIEVYUE9TVVJFX0FDVElWSVRJRVMsXG4gIGlzQmFsYW5jZUluU3dlZXRTcG90LFxuICBNSUxFU1RPTkVfQllfSUQsXG4gIFBIQVNFUyxcbn0gZnJvbSAnLi9kYXRhL2N1cnJpY3VsdW0nO1xuaW1wb3J0IHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBUaW1lbGluZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvVGltZWxpbmVTY2VuZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcbmltcG9ydCB7XG4gIEV4cG9zdXJlQWN0aXZpdHksXG4gIEdhbWVTYXZlRGF0YSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFBoYXNlSWQsXG4gIFNwZWVjaE1pbGVzdG9uZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2JhYmJsZV9zYXZlX3YxJztcbmNvbnN0IEhJR0hfU0NPUkVfS0VZID0gJ2JhYmJsZV9oaWdoX3Njb3JlJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBHYW1lU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGN1cnJlbnRQaGFzZTogMSxcbiAgdW5sb2NrZWRQaGFzZTogMSxcbiAgc2NvcmU6IDAsXG4gIGZvY3VzQm9udXNDb3VudDogMCxcbiAgZXhwb3N1cmVCYWxhbmNlOiA1MCxcbiAgY29tcGxldGVkTWlsZXN0b25lczogW10sXG4gIHNlZW5QaGFzZVdpemFyZHM6IFtdLFxuICB0dXRvcmlhbFNlZW46IGZhbHNlLFxufTtcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7IHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKGs6IHN0cmluZykgPT4gUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfSB9KVxuICAgID8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwgeyBfcmVuZGVyT3B0aW9ucz86IHsgd3JhcEZyYW1lPzogYm9vbGVhbiB9IH1cbiAgICB8IHVuZGVmaW5lZDtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwge1xuICAgICAgICBfaHdSZXBlYXRQYXRjaGVkPzogYm9vbGVhbjtcbiAgICAgICAgcnVuPzogKGN0eDogdW5rbm93biwgZ286IHsgaXNDcm9wcGVkPzogYm9vbGVhbiB9LCBlbDogdW5rbm93bikgPT4gdm9pZDtcbiAgICAgICAgZnJhbWU/OiB7XG4gICAgICAgICAgc291cmNlPzogeyBnbFRleHR1cmU/OiB7IHdyYXBTPzogbnVtYmVyOyB3cmFwVD86IG51bWJlciB9IH07XG4gICAgICAgICAgdTA/OiBudW1iZXI7XG4gICAgICAgICAgdjA/OiBudW1iZXI7XG4gICAgICAgICAgdTE/OiBudW1iZXI7XG4gICAgICAgICAgdjE/OiBudW1iZXI7XG4gICAgICAgIH07XG4gICAgICAgIHV2TWF0cml4PzogeyBxdWFkOiBudW1iZXJbXSB9O1xuICAgICAgfVxuICAgIHwgdW5kZWZpbmVkO1xuICBpZiAoIXN1Ym1pdHRlciB8fCAhdGV4dHVyZXIgfHwgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCB8fCAhdGV4dHVyZXIucnVuKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAoY3R4OiB1bmtub3duLCBnbzogeyBpc0Nyb3BwZWQ/OiBib29sZWFuIH0sIGVsOiB1bmtub3duKSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmPy51MCA9PT0gMCAmJlxuICAgICAgZj8udjAgPT09IDEgJiZcbiAgICAgIGY/LnUxID09PSAxICYmXG4gICAgICBmPy52MSA9PT0gMDtcbiAgICBpZiAoc3VibWl0dGVyLl9yZW5kZXJPcHRpb25zKSB7XG4gICAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIH1cbiAgICBpZiAoaHdSZXBlYXQgJiYgdGhpcy51dk1hdHJpeD8ucXVhZCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmZ1bmN0aW9uIGh5ZHJhdGVTYXZlKHJhdzogdW5rbm93bik6IEdhbWVTYXZlRGF0YSB7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IHIgPSByYXcgYXMgUGFydGlhbDxHYW1lU2F2ZURhdGE+O1xuICBjb25zdCBjbGFtcFBoYXNlID0gKG46IHVua25vd24pOiBQaGFzZUlkID0+IHtcbiAgICBjb25zdCB2ID0gTnVtYmVyKG4pO1xuICAgIGlmICh2ID09PSAxIHx8IHYgPT09IDIgfHwgdiA9PT0gMyB8fCB2ID09PSA0KSByZXR1cm4gdjtcbiAgICByZXR1cm4gMTtcbiAgfTtcbiAgY29uc3QgdmFsaWRNaWxlc3RvbmVTZXQgPSBuZXcgU2V0KEFMTF9NSUxFU1RPTkVTLm1hcCgobSkgPT4gbS5pZCkpO1xuICBjb25zdCBjb21wbGV0ZWQgPSBBcnJheS5pc0FycmF5KHIuY29tcGxldGVkTWlsZXN0b25lcylcbiAgICA/IHIuY29tcGxldGVkTWlsZXN0b25lcy5maWx0ZXIoKGlkKTogaWQgaXMgc3RyaW5nID0+IHR5cGVvZiBpZCA9PT0gJ3N0cmluZycgJiYgdmFsaWRNaWxlc3RvbmVTZXQuaGFzKGlkKSlcbiAgICA6IFtdO1xuICBjb25zdCBzZWVuV2l6YXJkcyA9IEFycmF5LmlzQXJyYXkoci5zZWVuUGhhc2VXaXphcmRzKVxuICAgID8gci5zZWVuUGhhc2VXaXphcmRzLm1hcChjbGFtcFBoYXNlKVxuICAgIDogW107XG5cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGN1cnJlbnRQaGFzZTogY2xhbXBQaGFzZShyLmN1cnJlbnRQaGFzZSksXG4gICAgdW5sb2NrZWRQaGFzZTogY2xhbXBQaGFzZShyLnVubG9ja2VkUGhhc2UpLFxuICAgIHNjb3JlOiBOdW1iZXIuaXNGaW5pdGUoci5zY29yZSkgPyBNYXRoLm1heCgwLCBOdW1iZXIoci5zY29yZSkpIDogMCxcbiAgICBmb2N1c0JvbnVzQ291bnQ6IE51bWJlci5pc0Zpbml0ZShyLmZvY3VzQm9udXNDb3VudCkgPyBNYXRoLm1heCgwLCBOdW1iZXIoci5mb2N1c0JvbnVzQ291bnQpKSA6IDAsXG4gICAgZXhwb3N1cmVCYWxhbmNlOiBOdW1iZXIuaXNGaW5pdGUoci5leHBvc3VyZUJhbGFuY2UpXG4gICAgICA/IFBoYXNlci5NYXRoLkNsYW1wKE51bWJlcihyLmV4cG9zdXJlQmFsYW5jZSksIDUsIDk1KVxuICAgICAgOiA1MCxcbiAgICBjb21wbGV0ZWRNaWxlc3RvbmVzOiBjb21wbGV0ZWQsXG4gICAgc2VlblBoYXNlV2l6YXJkczogQXJyYXkuZnJvbShuZXcgU2V0KHNlZW5XaXphcmRzKSksXG4gICAgdHV0b3JpYWxTZWVuOiBCb29sZWFuKHIudHV0b3JpYWxTZWVuKSxcbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gQ29udGludWUgZXZlbiBpZiBmb250cy5yZWFkeSByZWplY3RzIGluIHJlc3RyaWN0ZWQgZW52aXJvbm1lbnRzXG4gIH1cblxuICBjb25zdCBidXMgPSBuZXcgRXZlbnRFbWl0dGVyKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcihidXMsIGF1ZGlvKTtcblxuICBjb25zdCBsb2FkZWRSYXcgPSBhd2FpdCBsb2FkU3RhdGU8R2FtZVNhdmVEYXRhIHwgbnVsbD4oU0FWRV9LRVksIG51bGwpO1xuICBjb25zdCBsb2FkZWRIaWdoID0gYXdhaXQgbG9hZFN0YXRlPG51bWJlcj4oSElHSF9TQ09SRV9LRVksIDApO1xuICBsZXQgaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKGxvYWRlZEhpZ2gpID8gbG9hZGVkSGlnaCA6IDA7XG4gIGxldCBzYXZlOiBHYW1lU2F2ZURhdGEgPSBsb2FkZWRSYXcgPyBoeWRyYXRlU2F2ZShsb2FkZWRSYXcpIDogc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIGxldCBoYXNFeGlzdGluZ1J1biA9IEJvb2xlYW4obG9hZGVkUmF3ICYmIHNhdmUuY29tcGxldGVkTWlsZXN0b25lcy5sZW5ndGggPiAwICYmIHNhdmUuY29tcGxldGVkTWlsZXN0b25lcy5sZW5ndGggPCBBTExfTUlMRVNUT05FUy5sZW5ndGgpO1xuXG4gIGxldCBzY3JlZW46IEdhbWVTdGF0ZVNuYXBzaG90WydzY3JlZW4nXSA9ICd0aXRsZSc7XG4gIGxldCB2aWV3ZWRQaGFzZTogUGhhc2VJZCA9IHNhdmUuY3VycmVudFBoYXNlO1xuICBsZXQgdGltZWxpbmVTY2VuZTogVGltZWxpbmVTY2VuZSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ1BoYXNlV2l6YXJkOiBQaGFzZUlkIHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nU3VtbWFyeSA9IGZhbHNlO1xuXG4gIGh1ZC51cGRhdGVUaXRsZVNjcmVlbihoYXNFeGlzdGluZ1J1biwgaGlnaFNjb3JlKTtcblxuICBjb25zdCBidWlsZFN0YXRlU25hcHNob3QgPSAoKTogR2FtZVN0YXRlU25hcHNob3QgPT4gKHtcbiAgICBzY3JlZW4sXG4gICAgc2NvcmU6IHNhdmUuc2NvcmUsXG4gICAgaGlnaFNjb3JlOiBNYXRoLm1heChoaWdoU2NvcmUsIHNhdmUuc2NvcmUpLFxuICAgIGN1cnJlbnRQaGFzZTogdmlld2VkUGhhc2UsXG4gICAgdW5sb2NrZWRQaGFzZTogc2F2ZS51bmxvY2tlZFBoYXNlLFxuICAgIGV4cG9zdXJlQmFsYW5jZTogTWF0aC5yb3VuZChzYXZlLmV4cG9zdXJlQmFsYW5jZSksXG4gICAgaW5Td2VldFNwb3Q6IGlzQmFsYW5jZUluU3dlZXRTcG90KHNhdmUuZXhwb3N1cmVCYWxhbmNlKSxcbiAgICBtaWxlc3RvbmVzQ29tcGxldGVkOiBzYXZlLmNvbXBsZXRlZE1pbGVzdG9uZXMubGVuZ3RoLFxuICAgIHRvdGFsTWlsZXN0b25lczogQUxMX01JTEVTVE9ORVMubGVuZ3RoLFxuICAgIGZvY3VzQm9udXNDb3VudDogc2F2ZS5mb2N1c0JvbnVzQ291bnQsXG4gICAgbW9kYWxPcGVuOiBodWQuaXNNb2RhbE9wZW4oKSxcbiAgICBwbGF5ZXI6IHtcbiAgICAgIGNhbWVyYVg6IHRpbWVsaW5lU2NlbmU/LmdldENhbWVyYVgoKSA/PyAwLFxuICAgICAgcGhhc2U6IHZpZXdlZFBoYXNlLFxuICAgIH0sXG4gIH0pO1xuXG4gIGNvbnN0IHN5bmNBbGwgPSAoKSA9PiB7XG4gICAgY29uc3QgYmFsYW5jZWQgPSBpc0JhbGFuY2VJblN3ZWV0U3BvdChzYXZlLmV4cG9zdXJlQmFsYW5jZSk7XG4gICAgdGltZWxpbmVTY2VuZT8uc3luY1Byb2dyZXNzKHNhdmUuY29tcGxldGVkTWlsZXN0b25lcywgc2F2ZS51bmxvY2tlZFBoYXNlLCBiYWxhbmNlZCk7XG4gICAgaHVkLnJlbmRlckh1ZChzYXZlLCB2aWV3ZWRQaGFzZSk7XG4gICAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IGJ1aWxkU3RhdGVTbmFwc2hvdCgpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBwZXJzaXN0Q2hlY2twb2ludCA9ICgpID0+IHtcbiAgICBoaWdoU2NvcmUgPSBNYXRoLm1heChoaWdoU2NvcmUsIHNhdmUuc2NvcmUpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKEhJR0hfU0NPUkVfS0VZLCBoaWdoU2NvcmUpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBzYXZlKTtcbiAgfTtcblxuICBjb25zdCBtYXliZU9wZW5QaGFzZVdpemFyZCA9IChwaGFzZUlkOiBQaGFzZUlkKSA9PiB7XG4gICAgaWYgKHNhdmUuc2VlblBoYXNlV2l6YXJkcy5pbmNsdWRlcyhwaGFzZUlkKSkgcmV0dXJuO1xuICAgIGNvbnN0IHBoYXNlRGVmID0gUEhBU0VTLmZpbmQoKHApID0+IHAuaWQgPT09IHBoYXNlSWQpO1xuICAgIGlmICghcGhhc2VEZWYpIHJldHVybjtcbiAgICBzYXZlLnNlZW5QaGFzZVdpemFyZHMucHVzaChwaGFzZUlkKTtcbiAgICBwZXJzaXN0Q2hlY2twb2ludCgpO1xuICAgIGh1ZC5zaG93UGhhc2VXaXphcmQocGhhc2VEZWYpO1xuICB9O1xuXG4gIGNvbnN0IGJlZ2luR2FtZXBsYXkgPSAoaXNOZXc6IGJvb2xlYW4pID0+IHtcbiAgICBpZiAoaXNOZXcpIHtcbiAgICAgIHNhdmUgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgICAgIHZvaWQgZGVsZXRlU3RhdGUoU0FWRV9LRVkpO1xuICAgICAgdmlld2VkUGhhc2UgPSAxO1xuICAgICAgcGVuZGluZ1BoYXNlV2l6YXJkID0gbnVsbDtcbiAgICAgIHBlbmRpbmdTdW1tYXJ5ID0gZmFsc2U7XG4gICAgfSBlbHNlIHtcbiAgICAgIHZpZXdlZFBoYXNlID0gc2F2ZS51bmxvY2tlZFBoYXNlO1xuICAgIH1cblxuICAgIHNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICBodWQuc2hvd0dhbWVwbGF5KCk7XG4gICAgdGltZWxpbmVTY2VuZT8uc2V0UGxheWluZyh0cnVlKTtcbiAgICB0aW1lbGluZVNjZW5lPy5mb2N1c1BoYXNlKHZpZXdlZFBoYXNlLCBmYWxzZSk7XG4gICAgc3luY0FsbCgpO1xuXG4gICAgaWYgKGlzTmV3ICYmICFzYXZlLnR1dG9yaWFsU2Vlbikge1xuICAgICAgcGVuZGluZ1BoYXNlV2l6YXJkID0gMTtcbiAgICAgIGh1ZC5zaG93VHV0b3JpYWwoMCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIG1heWJlT3BlblBoYXNlV2l6YXJkKHZpZXdlZFBoYXNlKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgdHJpZ2dlckFjdGl2aXR5ID0gKGFjdGl2aXR5SWQ6IEV4cG9zdXJlQWN0aXZpdHlbJ2lkJ10pID0+IHtcbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBhY3QgPSBFWFBPU1VSRV9BQ1RJVklUSUVTW2FjdGl2aXR5SWRdO1xuICAgIGlmICghYWN0KSByZXR1cm47XG5cbiAgICBjb25zdCB3YXNCYWxhbmNlZCA9IGlzQmFsYW5jZUluU3dlZXRTcG90KHNhdmUuZXhwb3N1cmVCYWxhbmNlKTtcbiAgICBsZXQgbmV4dEJhbCA9IHNhdmUuZXhwb3N1cmVCYWxhbmNlICsgYWN0LmJhbGFuY2VTaGlmdDtcbiAgICBpZiAoYWN0LmNlbnRlclB1bGwgPiAwKSB7XG4gICAgICBjb25zdCBkaWZmID0gNTAgLSBuZXh0QmFsO1xuICAgICAgY29uc3Qgc3RlcCA9IE1hdGguc2lnbihkaWZmKSAqIE1hdGgubWluKE1hdGguYWJzKGRpZmYpLCBhY3QuY2VudGVyUHVsbCk7XG4gICAgICBuZXh0QmFsICs9IHN0ZXA7XG4gICAgfVxuICAgIHNhdmUuZXhwb3N1cmVCYWxhbmNlID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5yb3VuZChuZXh0QmFsKSwgNSwgOTUpO1xuXG4gICAgY29uc3Qgbm93QmFsYW5jZWQgPSBpc0JhbGFuY2VJblN3ZWV0U3BvdChzYXZlLmV4cG9zdXJlQmFsYW5jZSk7XG4gICAgaWYgKG5vd0JhbGFuY2VkKSB7XG4gICAgICBhdWRpby5wbGF5Qm9vc3QoKTtcbiAgICAgIHNhdmUuc2NvcmUgKz0gYWN0LmZvY3VzQm9udXM7XG4gICAgICB0aW1lbGluZVNjZW5lPy5jZWxlYnJhdGVBY3Rpdml0eSgweDViOGM2YSk7XG4gICAgICBodWQuc2hvd1RvYXN0KFxuICAgICAgICB3YXNCYWxhbmNlZFxuICAgICAgICAgID8gYCR7YWN0LnRvYXN0TWVzc2FnZX0gKCske2FjdC5mb2N1c0JvbnVzfSBGb2N1cylgXG4gICAgICAgICAgOiBgJHthY3QudG9hc3RNZXNzYWdlfSBTd2VldCBTcG90IEFjdGl2ZSAoKzUwJSBJbnNpZ2h0KSFgLFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgYXVkaW8ucGxheVBvcCgpO1xuICAgICAgdGltZWxpbmVTY2VuZT8uY2VsZWJyYXRlQWN0aXZpdHkoYWN0LmlkID09PSAnc3RvcnlfZW4nID8gMHhkOTZiNDMgOiAweDRhOTBiOCk7XG4gICAgICBodWQuc2hvd1RvYXN0KGFjdC50b2FzdE1lc3NhZ2UpO1xuICAgIH1cblxuICAgIHN5bmNBbGwoKTtcbiAgICBwZXJzaXN0Q2hlY2twb2ludCgpO1xuICB9O1xuXG4gIC8vIEJ1cyBldmVudCBoYW5kbGVyc1xuICBidXMub24oJ3NjZW5lOnJlYWR5JywgKHNjZW5lOiBUaW1lbGluZVNjZW5lKSA9PiB7XG4gICAgdGltZWxpbmVTY2VuZSA9IHNjZW5lO1xuICAgIHN5bmNBbGwoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTpzdGFydC1uZXcnLCAoKSA9PiB7XG4gICAgYmVnaW5HYW1lcGxheSh0cnVlKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTpjb250aW51ZScsICgpID0+IHtcbiAgICBiZWdpbkdhbWVwbGF5KGZhbHNlKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTp0dXRvcmlhbC1maW5pc2hlZCcsICgpID0+IHtcbiAgICBzYXZlLnR1dG9yaWFsU2VlbiA9IHRydWU7XG4gICAgcGVyc2lzdENoZWNrcG9pbnQoKTtcbiAgICBpZiAocGVuZGluZ1BoYXNlV2l6YXJkKSB7XG4gICAgICBjb25zdCBwID0gcGVuZGluZ1BoYXNlV2l6YXJkO1xuICAgICAgcGVuZGluZ1BoYXNlV2l6YXJkID0gbnVsbDtcbiAgICAgIG1heWJlT3BlblBoYXNlV2l6YXJkKHApO1xuICAgIH1cbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTptb2RhbC1vcGVuZWQnLCAoKSA9PiB7XG4gICAgdGltZWxpbmVTY2VuZT8uc2V0TW9kYWxPcGVuKHRydWUpO1xuICAgIGlmICh3aW5kb3cuZ2FtZSkgd2luZG93LmdhbWUuc3RhdGUgPSBidWlsZFN0YXRlU25hcHNob3QoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTptb2RhbC1jbG9zZWQnLCAoKSA9PiB7XG4gICAgdGltZWxpbmVTY2VuZT8uc2V0TW9kYWxPcGVuKGZhbHNlKTtcbiAgICBpZiAocGVuZGluZ1N1bW1hcnkpIHtcbiAgICAgIHBlbmRpbmdTdW1tYXJ5ID0gZmFsc2U7XG4gICAgICBzY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGltZWxpbmVTY2VuZT8uc2V0UGxheWluZyhmYWxzZSk7XG4gICAgICBodWQuc2hvd0NvbXBsZXRpb25TdW1tYXJ5KHNhdmUsIGhpZ2hTY29yZSk7XG4gICAgICBpZiAod2luZG93LmdhbWUpIHdpbmRvdy5nYW1lLnN0YXRlID0gYnVpbGRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChwZW5kaW5nUGhhc2VXaXphcmQpIHtcbiAgICAgIGNvbnN0IHAgPSBwZW5kaW5nUGhhc2VXaXphcmQ7XG4gICAgICBwZW5kaW5nUGhhc2VXaXphcmQgPSBudWxsO1xuICAgICAgdGltZWxpbmVTY2VuZT8uZm9jdXNQaGFzZShwLCB0cnVlKTtcbiAgICAgIHZpZXdlZFBoYXNlID0gcDtcbiAgICAgIHN5bmNBbGwoKTtcbiAgICAgIG1heWJlT3BlblBoYXNlV2l6YXJkKHApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAod2luZG93LmdhbWUpIHdpbmRvdy5nYW1lLnN0YXRlID0gYnVpbGRTdGF0ZVNuYXBzaG90KCk7XG4gIH0pO1xuXG4gIGJ1cy5vbigndWk6b3Blbi1sb2cnLCAoKSA9PiB7XG4gICAgaHVkLnNob3dGaWVsZExvZyhzYXZlLmNvbXBsZXRlZE1pbGVzdG9uZXMpO1xuICB9KTtcblxuICBidXMub24oJ3VpOmZvY3VzLXBoYXNlJywgKHBoYXNlSWQ6IFBoYXNlSWQpID0+IHtcbiAgICBpZiAocGhhc2VJZCA+IHNhdmUudW5sb2NrZWRQaGFzZSkgcmV0dXJuO1xuICAgIHZpZXdlZFBoYXNlID0gcGhhc2VJZDtcbiAgICBzYXZlLmN1cnJlbnRQaGFzZSA9IHBoYXNlSWQ7XG4gICAgdGltZWxpbmVTY2VuZT8uZm9jdXNQaGFzZShwaGFzZUlkLCB0cnVlKTtcbiAgICBzeW5jQWxsKCk7XG4gICAgbWF5YmVPcGVuUGhhc2VXaXphcmQocGhhc2VJZCk7XG4gIH0pO1xuXG4gIGJ1cy5vbigncGhhc2U6dmlld2VkJywgKHBoYXNlSWQ6IFBoYXNlSWQpID0+IHtcbiAgICB2aWV3ZWRQaGFzZSA9IHBoYXNlSWQ7XG4gICAgaHVkLnJlbmRlckh1ZChzYXZlLCB2aWV3ZWRQaGFzZSk7XG4gICAgaWYgKHdpbmRvdy5nYW1lKSB3aW5kb3cuZ2FtZS5zdGF0ZSA9IGJ1aWxkU3RhdGVTbmFwc2hvdCgpO1xuICB9KTtcblxuICBidXMub24oJ3VpOnBhbicsIChkeDogbnVtYmVyKSA9PiB7XG4gICAgdGltZWxpbmVTY2VuZT8ucGFuQnkoZHgpO1xuICB9KTtcblxuICBidXMub24oJ3VpOmFjdGl2aXR5JywgKGFjdGl2aXR5SWQ6IEV4cG9zdXJlQWN0aXZpdHlbJ2lkJ10pID0+IHtcbiAgICB0cmlnZ2VyQWN0aXZpdHkoYWN0aXZpdHlJZCk7XG4gIH0pO1xuXG4gIGJ1cy5vbignY2hpbGQ6dGFwcGVkJywgKHBoYXNlSWQ6IFBoYXNlSWQpID0+IHtcbiAgICBhdWRpby5wbGF5UG9wKCk7XG4gICAgY29uc3QgcGhhc2UgPSBQSEFTRVMuZmluZCgocCkgPT4gcC5pZCA9PT0gcGhhc2VJZCk7XG4gICAgaWYgKHBoYXNlKSB7XG4gICAgICBodWQuc2hvd1RvYXN0KGBNYXlhICgke3BoYXNlLnNob3J0QWdlfSkgaW4gdGhlICR7cGhhc2Uuem9uZU5hbWV9ISBUYXAgYSBzcGVlY2ggYnViYmxlIGFib3ZlLmApO1xuICAgIH1cbiAgfSk7XG5cbiAgYnVzLm9uKCdidWJibGU6bG9ja2VkJywgKG1pbGVzdG9uZTogU3BlZWNoTWlsZXN0b25lKSA9PiB7XG4gICAgYXVkaW8ucGxheUFsZXJ0KCk7XG4gICAgaHVkLnNob3dUb2FzdChgQ29tcGxldGUgUGhhc2UgJHttaWxlc3RvbmUucGhhc2VJZCAtIDF9IG1pbGVzdG9uZXMgZmlyc3QgdG8gdW5sb2NrICR7bWlsZXN0b25lLmFnZUxhYmVsfSFgKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCdidWJibGU6c2VsZWN0ZWQnLCAobWlsZXN0b25lOiBTcGVlY2hNaWxlc3RvbmUpID0+IHtcbiAgICBhdWRpby5wbGF5UG9wKCk7XG4gICAgY29uc3QgYWxyZWFkeURvbmUgPSBzYXZlLmNvbXBsZXRlZE1pbGVzdG9uZXMuaW5jbHVkZXMobWlsZXN0b25lLmlkKTtcbiAgICBjb25zdCBpblN3ZWV0U3BvdCA9IGlzQmFsYW5jZUluU3dlZXRTcG90KHNhdmUuZXhwb3N1cmVCYWxhbmNlKTtcbiAgICBodWQuc2hvd01pbGVzdG9uZUFuYWx5emVyKG1pbGVzdG9uZSwgYWxyZWFkeURvbmUsIGluU3dlZXRTcG90KTtcbiAgfSk7XG5cbiAgYnVzLm9uKFxuICAgICdtaWxlc3RvbmU6c29sdmVkJyxcbiAgICAoeyBtaWxlc3RvbmUsIGVhcm5lZCwgZ290Qm9udXMgfTogeyBtaWxlc3RvbmU6IFNwZWVjaE1pbGVzdG9uZTsgZWFybmVkOiBudW1iZXI7IGdvdEJvbnVzOiBib29sZWFuIH0pID0+IHtcbiAgICAgIGlmICghc2F2ZS5jb21wbGV0ZWRNaWxlc3RvbmVzLmluY2x1ZGVzKG1pbGVzdG9uZS5pZCkpIHtcbiAgICAgICAgc2F2ZS5jb21wbGV0ZWRNaWxlc3RvbmVzLnB1c2gobWlsZXN0b25lLmlkKTtcbiAgICAgICAgc2F2ZS5zY29yZSArPSBlYXJuZWQ7XG4gICAgICAgIGlmIChnb3RCb251cykge1xuICAgICAgICAgIHNhdmUuZm9jdXNCb251c0NvdW50ICs9IDE7XG4gICAgICAgIH1cbiAgICAgICAgLy8gQXBwbHkgcmVhbGlzdGljIGhvdXNlaG9sZCBsYW5ndWFnZSBkcmlmdCBhZnRlciBhbmFseXppbmcgYSBzcGVlY2ggc2FtcGxlXG4gICAgICAgIHNhdmUuZXhwb3N1cmVCYWxhbmNlID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAgICAgc2F2ZS5leHBvc3VyZUJhbGFuY2UgKyBtaWxlc3RvbmUuZHJpZnREZWx0YSxcbiAgICAgICAgICAxMCxcbiAgICAgICAgICA5MCxcbiAgICAgICAgKTtcblxuICAgICAgICBjb25zdCBub3dCYWxhbmNlZCA9IGlzQmFsYW5jZUluU3dlZXRTcG90KHNhdmUuZXhwb3N1cmVCYWxhbmNlKTtcbiAgICAgICAgaWYgKCFub3dCYWxhbmNlZCkge1xuICAgICAgICAgIGh1ZC5zaG93VG9hc3QoXG4gICAgICAgICAgICBzYXZlLmV4cG9zdXJlQmFsYW5jZSA8IDQwXG4gICAgICAgICAgICAgID8gJ0V4cG9zdXJlIGRyaWZ0ZWQgdG93YXJkIEVuZ2xpc2ggXHUyMDE0IHRyeSBDdWVudG8gKEVTKSBvciBCaWxpbmd1YWwgU29uZyEnXG4gICAgICAgICAgICAgIDogJ0V4cG9zdXJlIGRyaWZ0ZWQgdG93YXJkIEVzcGFcdTAwRjFvbCBcdTIwMTQgdHJ5IFN0b3J5dGltZSAoRU4pIG9yIEJpbGluZ3VhbCBTb25nIScsXG4gICAgICAgICAgICAzNjAwLFxuICAgICAgICAgICk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDaGVjayBpZiBjdXJyZW50IHBoYXNlIGlzIG5vdyBjb21wbGV0ZSAtPiB1bmxvY2sgbmV4dCBwaGFzZSBvciB0cmlnZ2VyIEFnZSA2IHN1bW1hcnkhXG4gICAgICAgIGNvbnN0IHBoYXNlRGVmID0gUEhBU0VTLmZpbmQoKHApID0+IHAuaWQgPT09IG1pbGVzdG9uZS5waGFzZUlkKTtcbiAgICAgICAgY29uc3QgcGhhc2VDb21wbGV0ZSA9IHBoYXNlRGVmPy5taWxlc3RvbmVzLmV2ZXJ5KChtKSA9PlxuICAgICAgICAgIHNhdmUuY29tcGxldGVkTWlsZXN0b25lcy5pbmNsdWRlcyhtLmlkKSxcbiAgICAgICAgKTtcblxuICAgICAgICBpZiAocGhhc2VDb21wbGV0ZSkge1xuICAgICAgICAgIGlmIChtaWxlc3RvbmUucGhhc2VJZCA8IDQpIHtcbiAgICAgICAgICAgIGNvbnN0IG5leHRQaGFzZSA9IChtaWxlc3RvbmUucGhhc2VJZCArIDEpIGFzIFBoYXNlSWQ7XG4gICAgICAgICAgICBpZiAobmV4dFBoYXNlID4gc2F2ZS51bmxvY2tlZFBoYXNlKSB7XG4gICAgICAgICAgICAgIHNhdmUudW5sb2NrZWRQaGFzZSA9IG5leHRQaGFzZTtcbiAgICAgICAgICAgICAgc2F2ZS5jdXJyZW50UGhhc2UgPSBuZXh0UGhhc2U7XG4gICAgICAgICAgICAgIHBlbmRpbmdQaGFzZVdpemFyZCA9IG5leHRQaGFzZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2UgaWYgKHNhdmUuY29tcGxldGVkTWlsZXN0b25lcy5sZW5ndGggPj0gQUxMX01JTEVTVE9ORVMubGVuZ3RoKSB7XG4gICAgICAgICAgICBwZW5kaW5nU3VtbWFyeSA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgaGlnaFNjb3JlID0gTWF0aC5tYXgoaGlnaFNjb3JlLCBzYXZlLnNjb3JlKTtcbiAgICAgICAgc3luY0FsbCgpO1xuICAgICAgICBwZXJzaXN0Q2hlY2twb2ludCgpO1xuICAgICAgfVxuICAgIH0sXG4gICk7XG5cbiAgLy8gQXV0by1zYXZlIHJlZ2lzdHJhdGlvblxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+ICh7XG4gICAgICBbSElHSF9TQ09SRV9LRVldOiBNYXRoLm1heChoaWdoU2NvcmUsIHNhdmUuc2NvcmUpLFxuICAgICAgW1NBVkVfS0VZXTogc2F2ZSxcbiAgICB9KSxcbiAgICB7IGludGVydmFsTXM6IDEwMDAwIH0sXG4gICk7XG5cbiAgLy8gQ3JlYXRlIFBoYXNlciA0IEdhbWVcbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZjVlNmNmJyxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdCxcbiAgICB9LFxuICAgIHNjZW5lOiBbXSxcbiAgfSk7XG5cbiAgZ2FtZS5zY2VuZS5hZGQoJ1RpbWVsaW5lU2NlbmUnLCBUaW1lbGluZVNjZW5lLCB0cnVlLCB7IGJ1cyB9KTtcblxuICAvLyBXZWJHTCBjb250ZXh0IGxvc3Mgc2FmZXR5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZVxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBzdGF0ZTogYnVpbGRTdGF0ZVNuYXBzaG90KCksXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgdGltZWxpbmVTY2VuZT8uc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgICAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0gYnVpbGRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucGF1c2UoJ1RpbWVsaW5lU2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucmVzdW1lKCdUaW1lbGluZVNjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydE5ld0dhbWUoKSB7XG4gICAgICBiZWdpbkdhbWVwbGF5KHRydWUpO1xuICAgIH0sXG4gICAgb3Blbk1pbGVzdG9uZShtaWxlc3RvbmVJZDogc3RyaW5nKSB7XG4gICAgICBjb25zdCBtID0gTUlMRVNUT05FX0JZX0lEW21pbGVzdG9uZUlkXTtcbiAgICAgIGlmICghbSkgcmV0dXJuO1xuICAgICAgaHVkLnNob3dNaWxlc3RvbmVBbmFseXplcihcbiAgICAgICAgbSxcbiAgICAgICAgc2F2ZS5jb21wbGV0ZWRNaWxlc3RvbmVzLmluY2x1ZGVzKG0uaWQpLFxuICAgICAgICBpc0JhbGFuY2VJblN3ZWV0U3BvdChzYXZlLmV4cG9zdXJlQmFsYW5jZSksXG4gICAgICApO1xuICAgIH0sXG4gICAgdHJpZ2dlckFjdGl2aXR5KGFjdGl2aXR5SWQ6IEV4cG9zdXJlQWN0aXZpdHlbJ2lkJ10pIHtcbiAgICAgIHRyaWdnZXJBY3Rpdml0eShhY3Rpdml0eUlkKTtcbiAgICB9LFxuICAgIGZvY3VzUGhhc2UocGhhc2VJZDogUGhhc2VJZCkge1xuICAgICAgdmlld2VkUGhhc2UgPSBwaGFzZUlkO1xuICAgICAgdGltZWxpbmVTY2VuZT8uZm9jdXNQaGFzZShwaGFzZUlkLCBmYWxzZSk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHsgRXhwb3N1cmVBY3Rpdml0eSwgUGhhc2VEZWZpbml0aW9uLCBTcGVlY2hNaWxlc3RvbmUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBQSEFTRVM6IFBoYXNlRGVmaW5pdGlvbltdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgc2hvcnRBZ2U6ICc2XHUyMDEzMTJtJyxcbiAgICB0aXRsZTogJ0JhYmJsaW5nICYgUGhvbmVtZSBUdW5pbmcnLFxuICAgIHN1YnRpdGxlOiAnRnJvbSB1bml2ZXJzYWwgbGlzdGVuZXJzIHRvIG5hdGl2ZSBzb3VuZCBzcGVjaWFsaXN0cycsXG4gICAgem9uZU5hbWU6ICdTdW5saXQgUXVpbHQgQ29ybmVyJyxcbiAgICBzcHJpdGVLZXk6ICdjaGlsZF9waGFzZTEnLFxuICAgIHdvcmxkWDogNDMwLFxuICAgIGFjY2VudENvbG9yOiAweGU5YTIzYixcbiAgICBhY2NlbnRIZXg6ICcjZTlhMjNiJyxcbiAgICB3aXphcmRJbnRybzpcbiAgICAgICdBdCA2IG1vbnRocywgYmFiaWVzIGFyZSBcImNpdGl6ZW5zIG9mIHRoZSB3b3JsZFwiIHdobyBjYW4gaGVhciBzb3VuZCBkaWZmZXJlbmNlcyBpbiBldmVyeSBodW1hbiBsYW5ndWFnZSEgT3ZlciB0aGUgbmV4dCA2IG1vbnRocywgTWF5YVx1MjAxOXMgYnJhaW4gdHVuZXMgaW50byB0aGUgZXhhY3Qgc3BlZWNoIHNvdW5kcyBvZiBFbmdsaXNoIGFuZCBFc3BhXHUwMEYxb2wgc3Bva2VuIGFyb3VuZCBoZXIuJyxcbiAgICBnbG9zc2FyeTogW1xuICAgICAge1xuICAgICAgICB0ZXJtOiAnUGhvbmVtZScsXG4gICAgICAgIGRlZmluaXRpb246ICdUaGUgc21hbGxlc3QgdW5pdCBvZiBzcGVlY2ggc291bmQgdGhhdCBjaGFuZ2VzIHdvcmQgbWVhbmluZyAobGlrZSB0aGUgL2IvIGluIFwiYmF0XCIgdnMuIC9wLyBpbiBcInBhdFwiKS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgdGVybTogJ1Bob25lbWUgUHJ1bmluZycsXG4gICAgICAgIGRlZmluaXRpb246ICdBcm91bmQgMTBcdTIwMTMxMiBtb250aHMsIHRoZSBicmFpbiBmb2N1c2VzIHNoYXJwbHkgb24gc291bmRzIGhlYXJkIHJlZ3VsYXJseSBhdCBob21lIHdoaWxlIGxldHRpbmcgdW51c2VkIHNvdW5kcyBmYWRlLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgbWlsZXN0b25lczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3AxX20xJyxcbiAgICAgICAgcGhhc2VJZDogMSxcbiAgICAgICAgYWdlTGFiZWw6ICc3IG1vbnRocycsXG4gICAgICAgIHV0dGVyYW5jZTogJ1wiYmEtYmEtZGEtZGEhXCInLFxuICAgICAgICBzaG9ydExhYmVsOiAnYmEtYmEtZGEhJyxcbiAgICAgICAgY29udGV4dDogJ01heWEgc2hha2VzIGhlciB3b29kZW4gcmF0dGxlIG9uIHRoZSBxdWlsdCBhbmQgcmVwZWF0cyByaHl0aG1pYyBjb25zb25hbnQtdm93ZWwgc3lsbGFibGVzLicsXG4gICAgICAgIGxhbmd1YWdlVGFnOiAnRU4rRVMnLFxuICAgICAgICBydWxlTmFtZTogJ0Nhbm9uaWNhbCBCYWJibGluZycsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7IGlkOiAnYScsIGxhYmVsOiAnQ2Fub25pY2FsIEJhYmJsaW5nIChwcmFjdGljaW5nIHN5bGxhYmxlIHJoeXRobXMpJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgeyBpZDogJ2InLCBsYWJlbDogJ1Bhc3QtVGVuc2UgT3ZlcmdlbmVyYWxpemF0aW9uICgtZWQgcnVsZSknLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgeyBpZDogJ2MnLCBsYWJlbDogJ0Zvcm1hbCBXcml0dGVuIEdyYW1tYXInLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGhpbnQ6ICdMaXN0ZW4gdG8gdGhlIHJlcGVhdGluZyBjb25zb25hbnQgKyB2b3dlbCBwYXR0ZXJuIChcImJhLWJhLWRhLWRhXCIpLiBNYXlhIGlzIGV4ZXJjaXNpbmcgaGVyIHNwZWVjaCBtdXNjbGVzIGFuZCByaHl0aG0hJyxcbiAgICAgICAgdGFrZWF3YXk6XG4gICAgICAgICAgJ0Nhbm9uaWNhbCBiYWJibGluZyBpcyBhIHVuaXZlcnNhbCBtaWxlc3RvbmUgYXJvdW5kIDZcdTIwMTM4IG1vbnRocy4gQmFiaWVzIGV4cGVyaW1lbnQgd2l0aCB0aW1pbmcsIHBpdGNoLCBhbmQgY29uc29uYW50LXZvd2VsIHN5bGxhYmxlcyBsb25nIGJlZm9yZSBhdHRhY2hpbmcgd29yZCBtZWFuaW5ncy4nLFxuICAgICAgICBob21lVGlwOlxuICAgICAgICAgICdSZXNwb25kIHRvIGJhYmJsZXMgbGlrZSBhIHJlYWwgY29udmVyc2F0aW9uIChcIlNlcnZlIGFuZCBSZXR1cm5cIikhIFNtaWxpbmcgYW5kIGJhYmJsaW5nIGJhY2sgdGVhY2hlcyB0dXJuLXRha2luZy4nLFxuICAgICAgICBkcmlmdERlbHRhOiAtMTAsXG4gICAgICAgIG9mZnNldFg6IC0xNDUsXG4gICAgICAgIG9mZnNldFk6IC0yMjUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3AxX20yJyxcbiAgICAgICAgcGhhc2VJZDogMSxcbiAgICAgICAgYWdlTGFiZWw6ICc5IG1vbnRocycsXG4gICAgICAgIHV0dGVyYW5jZTogJ1wibWEtbWEgLyBwYS1wYVwiJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ21hLW1hIScsXG4gICAgICAgIGNvbnRleHQ6ICdNYXlhIHBlcmtzIHVwIHdoZW5ldmVyIHNoZSBoZWFycyB0aGUgY3Jpc3AgRW5nbGlzaCBhbmQgU3BhbmlzaCBjb25zb25hbnRzIGhlciBwYXJlbnRzIHVzZSBkYWlseS4nLFxuICAgICAgICBsYW5ndWFnZVRhZzogJ0VOJyxcbiAgICAgICAgcnVsZU5hbWU6ICdOYXRpdmUgUGhvbmVtZSBUdW5pbmcnLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAgeyBpZDogJ2EnLCBsYWJlbDogJ1JhbmRvbSBJbWl0YXRpb24gV2l0aG91dCBQYXR0ZXJuJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgIHsgaWQ6ICdiJywgbGFiZWw6ICdOYXRpdmUgUGhvbmVtZSBUdW5pbmcgKGZvY3VzaW5nIG9uIGhvbWUgc291bmRzKScsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgIHsgaWQ6ICdjJywgbGFiZWw6ICdQbHVyYWwgUnVsZSBFeHRyYWN0aW9uICgtcyknLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGhpbnQ6ICdOb3RpY2UgaG93IE1heWEgaXMgemVyb2luZyBpbiBvbiB0aGUgZXhhY3Qgc291bmRzIHNwb2tlbiBtb3N0IG9mdGVuIGluIGhlciBob21lLicsXG4gICAgICAgIHRha2Vhd2F5OlxuICAgICAgICAgICdUaHJvdWdoIHN0YXRpc3RpY2FsIGxlYXJuaW5nLCBpbmZhbnRzIHRyYWNrIHdoaWNoIHNvdW5kcyBvY2N1ciBmcmVxdWVudGx5IGFyb3VuZCB0aGVtIGFuZCB0dW5lIHRoZWlyIGF1ZGl0b3J5IGNvcnRleCB0byBuYXRpdmUgcGhvbmVtZXMuJyxcbiAgICAgICAgaG9tZVRpcDpcbiAgICAgICAgICAnVXNlIHdhcm0sIG1lbG9kaWMgXCJwYXJlbnRlc2VcIiAoY2xlYXIgdm93ZWxzIGFuZCBzbG93ZXIgcmh5dGhtKS4gUmVzZWFyY2ggc2hvd3MgaXQgaGVscHMgYmFiaWVzIG1hcCBzcGVlY2ggc291bmRzIGZhc3RlciEnLFxuICAgICAgICBkcmlmdERlbHRhOiAtMTIsXG4gICAgICAgIG9mZnNldFg6IDE1LFxuICAgICAgICBvZmZzZXRZOiAtMjc1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwMV9tMycsXG4gICAgICAgIHBoYXNlSWQ6IDEsXG4gICAgICAgIGFnZUxhYmVsOiAnMTEgbW9udGhzJyxcbiAgICAgICAgdXR0ZXJhbmNlOiAnXCJyci1yIC8gdGgtdGhcIicsXG4gICAgICAgIHNob3J0TGFiZWw6ICdyciAvIHRoIScsXG4gICAgICAgIGNvbnRleHQ6ICdCZWNhdXNlIGJvdGggRW5nbGlzaCBhbmQgU3BhbmlzaCBhcmUgc3Bva2VuIHdhcm1seSBhdCBob21lLCBNYXlhIGtlZXBzIGRpc3Rpbmd1aXNoaW5nIHNvdW5kcyBmcm9tIGJvdGggbGFuZ3VhZ2VzIScsXG4gICAgICAgIGxhbmd1YWdlVGFnOiAnRVMnLFxuICAgICAgICBydWxlTmFtZTogJ0R1YWwtUGhvbmVtZSBQcmVzZXJ2YXRpb24nLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAgeyBpZDogJ2EnLCBsYWJlbDogJ0xhbmd1YWdlIENvbmZ1c2lvbicsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICB7IGlkOiAnYicsIGxhYmVsOiAnRHVhbC1QaG9uZW1lIFByZXNlcnZhdGlvbiAoYmlsaW5ndWFsIHNvdW5kIG1hcCknLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICB7IGlkOiAnYycsIGxhYmVsOiAnRGVsYXllZCBTcGVlY2ggRGV2ZWxvcG1lbnQnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGhpbnQ6ICdCaWxpbmd1YWwgYmFiaWVzIGRvblx1MjAxOXQgZ2V0IGNvbmZ1c2VkXHUyMDE0dGhleSBzaW1wbHkga2VlcCB0d28gc291bmQgbWFwcyBvcGVuIGR1cmluZyB0aGUgY3JpdGljYWwgcGVyaW9kIScsXG4gICAgICAgIHRha2Vhd2F5OlxuICAgICAgICAgICdSZWd1bGFyIGV4cG9zdXJlIHRvIHR3byBsYW5ndWFnZXMga2VlcHMgdGhlIGNyaXRpY2FsLXBlcmlvZCB3aW5kb3cgb3BlbiBmb3IgYm90aCBzb3VuZCBzeXN0ZW1zLCBsZXR0aW5nIGJpbGluZ3VhbCBiYWJpZXMgbmF0aXZlbHkgZGlzdGluZ3Vpc2ggcGhvbmVtZXMgaW4gYm90aCBsYW5ndWFnZXMuJyxcbiAgICAgICAgaG9tZVRpcDpcbiAgICAgICAgICAnTGl2ZSBodW1hbiBpbnRlcmFjdGlvbiAoc2luZ2luZywgdGFsa2luZywgcmVhZGluZykgYmVhdHMgcGFzc2l2ZSBiYWNrZ3JvdW5kIGF1ZGlvIGZvciBwaG9uZW1lIHR1bmluZy4nLFxuICAgICAgICBkcmlmdERlbHRhOiAxMyxcbiAgICAgICAgb2Zmc2V0WDogMTY1LFxuICAgICAgICBvZmZzZXRZOiAtMjE1LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgc2hvcnRBZ2U6ICcxMlx1MjAxMzI0bScsXG4gICAgdGl0bGU6ICdGaXJzdCBXb3JkcyAmIEhvbG9waHJhc2VzJyxcbiAgICBzdWJ0aXRsZTogJ1NpbmdsZSB3b3JkcyBwYWNrZWQgd2l0aCB3aG9sZS1zZW50ZW5jZSBtZWFuaW5nJyxcbiAgICB6b25lTmFtZTogJ1N0b3J5Ym9vayBSdWcnLFxuICAgIHNwcml0ZUtleTogJ2NoaWxkX3BoYXNlMicsXG4gICAgd29ybGRYOiAxMjIwLFxuICAgIGFjY2VudENvbG9yOiAweDViOGM2YSxcbiAgICBhY2NlbnRIZXg6ICcjNWI4YzZhJyxcbiAgICB3aXphcmRJbnRybzpcbiAgICAgICdCZXR3ZWVuIGFnZSAxIGFuZCAyLCBNYXlhIGNvbm5lY3RzIHNvdW5kcyB0byByZWFsLXdvcmxkIG1lYW5pbmdzISBPbmUgc2luZ2xlIHdvcmQgY2FuIGV4cHJlc3MgYW4gZW50aXJlIHJlcXVlc3Qgb3IgaWRlYVx1MjAxNHBzeWNob2xpbmd1aXN0cyBjYWxsIHRoaXMgYSBob2xvcGhyYXNlLicsXG4gICAgZ2xvc3Nhcnk6IFtcbiAgICAgIHtcbiAgICAgICAgdGVybTogJ0hvbG9waHJhc2UnLFxuICAgICAgICBkZWZpbml0aW9uOiAnQSBzaW5nbGUgd29yZCAobGlrZSBcIlVwIVwiIG9yIFwiXHUwMEExQWd1YSFcIikgdXNlZCBieSBhIHRvZGRsZXIgdG8gY29tbXVuaWNhdGUgYSBjb21wbGV0ZSBzZW50ZW5jZSBvZiBtZWFuaW5nLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXJtOiAnQ29uY2VwdHVhbCBWb2NhYnVsYXJ5JyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ0FsbCB0aGUgY29uY2VwdHMgYSBiaWxpbmd1YWwgY2hpbGQga25vd3MgYWNyb3NzIEJPVEggbGFuZ3VhZ2VzIGNvbWJpbmVkXHUyMDE0dHlwaWNhbGx5IGVxdWFsIHRvIG9yIGxhcmdlciB0aGFuIG1vbm9saW5ndWFsIHBlZXJzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgbWlsZXN0b25lczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3AyX20xJyxcbiAgICAgICAgcGhhc2VJZDogMixcbiAgICAgICAgYWdlTGFiZWw6ICcxNCBtb250aHMnLFxuICAgICAgICB1dHRlcmFuY2U6ICdcIlx1MDBBMUFndWEhXCInLFxuICAgICAgICBzaG9ydExhYmVsOiAnXHUwMEExQWd1YSEnLFxuICAgICAgICBjb250ZXh0OiAnTWF5YSBwb2ludHMgZWFnZXJseSBhdCBoZXIgc2lwcHkgY3VwIG9uIHRoZSBsb3cgdGFibGUsIHVzaW5nIG9uZSB3b3JkIHRvIG1lYW4gXCJQbGVhc2UgZ2l2ZSBtZSBzb21lIHdhdGVyIVwiJyxcbiAgICAgICAgbGFuZ3VhZ2VUYWc6ICdFUycsXG4gICAgICAgIHJ1bGVOYW1lOiAnSG9sb3BocmFzZSAoT25lLVdvcmQgU2VudGVuY2UpJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHsgaWQ6ICdhJywgbGFiZWw6ICdIb2xvcGhyYXNlIChvbmUgd29yZCBtZWFuaW5nIGEgZnVsbCBzZW50ZW5jZSknLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICB7IGlkOiAnYicsIGxhYmVsOiAnSXJyZWd1bGFyIFZlcmIgRXJyb3InLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgeyBpZDogJ2MnLCBsYWJlbDogJ1Bob25lbWUgUHJ1bmluZycsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgXSxcbiAgICAgICAgaGludDogJ01heWEgaXMgdXNpbmcgb25lIHdvcmQgcGx1cyBhIHBvaW50IHRvIGV4cHJlc3MgYW4gZW50aXJlIHNlbnRlbmNlIChcIkkgd2FudCB3YXRlciFcIikuJyxcbiAgICAgICAgdGFrZWF3YXk6XG4gICAgICAgICAgJ0hvbG9waHJhc2VzIHNob3cgdGhhdCB0b2RkbGVycyB1bmRlcnN0YW5kIGZhciBtb3JlIGFib3V0IGNvbW11bmljYXRpb24gYW5kIGludGVudCB0aGFuIHRoZWlyIHNob3J0IHZvY2FidWxhcnkgYWxvbmUgc3VnZ2VzdHMuJyxcbiAgICAgICAgaG9tZVRpcDpcbiAgICAgICAgICAnRXhwYW5kIGhvbG9waHJhc2VzIHdhcm1seTogd2hlbiBzaGUgc2F5cyBcIlx1MDBBMUFndWEhXCIsIHJlcGx5IFwiXHUwMEExU1x1MDBFRCwgcXVpZXJlcyBhZ3VhIGZyZXNjYSFcIiB0byBtb2RlbCBmdWxsIHNlbnRlbmNlIHN0cnVjdHVyZS4nLFxuICAgICAgICBkcmlmdERlbHRhOiAxMixcbiAgICAgICAgb2Zmc2V0WDogLTE0NSxcbiAgICAgICAgb2Zmc2V0WTogLTIzNSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDJfbTInLFxuICAgICAgICBwaGFzZUlkOiAyLFxuICAgICAgICBhZ2VMYWJlbDogJzE4IG1vbnRocycsXG4gICAgICAgIHV0dGVyYW5jZTogJ1wiTW9yZSFcIicsXG4gICAgICAgIHNob3J0TGFiZWw6ICdNb3JlIScsXG4gICAgICAgIGNvbnRleHQ6ICdNYXlhIGhvbGRzIG91dCBoZXIgcGljdHVyZSBib29rIGFmdGVyIGZpbmlzaGluZyBhIGZhdm9yaXRlIHBhZ2UsIGFza2luZyB5b3UgdG8gcmVhZCBpdCBhZ2Fpbi4nLFxuICAgICAgICBsYW5ndWFnZVRhZzogJ0VOJyxcbiAgICAgICAgcnVsZU5hbWU6ICdQcmFnbWF0aWMgSG9sb3BocmFzZScsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7IGlkOiAnYScsIGxhYmVsOiAnUGx1cmFsIE92ZXJnZW5lcmFsaXphdGlvbicsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICB7IGlkOiAnYicsIGxhYmVsOiAnUHJhZ21hdGljIEhvbG9waHJhc2UgKGFjdGlvbi9yZXF1ZXN0IHdvcmQpJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgeyBpZDogJ2MnLCBsYWJlbDogJ0NvZGUtU3dpdGNoaW5nIEluaGliaXRpb24nLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGhpbnQ6ICdIZXJlLCBvbmUgc2luZ2xlIHdvcmQgKFwiTW9yZSFcIikgY2FycmllcyB0aGUgZW50aXJlIHJlcXVlc3Q6IFwiUGxlYXNlIHJlYWQgdGhhdCBwYWdlIGFnYWluIVwiJyxcbiAgICAgICAgdGFrZWF3YXk6XG4gICAgICAgICAgJ1JlbGF0aW9uYWwgd29yZHMgbGlrZSBcIm1vcmVcIiwgXCJhbGwgZ29uZVwiLCBhbmQgXCJ1cFwiIGFyZSBwb3dlcmZ1bCBlYXJseSBtaWxlc3RvbmVzIGJlY2F1c2UgdG9kZGxlcnMgY2FuIGFwcGx5IHRoZW0gYWNyb3NzIGRvemVucyBvZiBkYWlseSByb3V0aW5lcy4nLFxuICAgICAgICBob21lVGlwOlxuICAgICAgICAgICdQYWlyIGV2ZXJ5ZGF5IHdvcmRzIHdpdGggZ2VzdHVyZXMgYW5kIHBvaW50IHRvIHBpY3R1cmVzIHdoaWxlIHJlYWRpbmcgdG9nZXRoZXIgdG8gYWNjZWxlcmF0ZSB3b3JkLW9iamVjdCBtYXBwaW5nLicsXG4gICAgICAgIGRyaWZ0RGVsdGE6IC0xMyxcbiAgICAgICAgb2Zmc2V0WDogMTAsXG4gICAgICAgIG9mZnNldFk6IC0yODUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3AyX20zJyxcbiAgICAgICAgcGhhc2VJZDogMixcbiAgICAgICAgYWdlTGFiZWw6ICcyMiBtb250aHMnLFxuICAgICAgICB1dHRlcmFuY2U6ICdcIlBlcnJvISBEb2chXCInLFxuICAgICAgICBzaG9ydExhYmVsOiAnUGVycm8gLyBEb2chJyxcbiAgICAgICAgY29udGV4dDogJ1NlZWluZyBhIHB1cHB5IGluIGhlciBzdG9yeWJvb2ssIE1heWEgcHJvdWRseSBuYW1lcyBpdCBpbiBib3RoIFNwYW5pc2ggYW5kIEVuZ2xpc2ghJyxcbiAgICAgICAgbGFuZ3VhZ2VUYWc6ICdFTitFUycsXG4gICAgICAgIHJ1bGVOYW1lOiAnVHJhbnNsYXRpb24gRXF1aXZhbGVudHMnLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAgeyBpZDogJ2EnLCBsYWJlbDogJ1ZvY2FidWxhcnkgRGVsYXknLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgeyBpZDogJ2InLCBsYWJlbDogJ1RyYW5zbGF0aW9uIEVxdWl2YWxlbnRzICh0d28gbGFiZWxzLCBvbmUgY29uY2VwdCknLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICB7IGlkOiAnYycsIGxhYmVsOiAnQ2Fub25pY2FsIEJhYmJsaW5nJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICBdLFxuICAgICAgICBoaW50OiAnTWF5YSBrbm93cyB0aGF0IHRoZSBzYW1lIGZ1cnJ5IGFuaW1hbCBoYXMgYSBuYW1lIGluIFNwYW5pc2ggKFwicGVycm9cIikgYW5kIGEgbmFtZSBpbiBFbmdsaXNoIChcImRvZ1wiKS4nLFxuICAgICAgICB0YWtlYXdheTpcbiAgICAgICAgICAnQmlsaW5ndWFsIHRvZGRsZXJzIGxlYXJuIHRyYW5zbGF0aW9uIGVxdWl2YWxlbnRzIGVhcmx5XHUyMDE0YSBiaWcgY29nbml0aXZlIGxlYXAgc2hvd2luZyB0aGV5IGdyYXNwIHRoYXQgd29yZHMgYXJlIGFyYml0cmFyeSBzeW1ib2xzLCBub3QgZml4ZWQgdHJhaXRzIG9mIG9iamVjdHMuJyxcbiAgICAgICAgaG9tZVRpcDpcbiAgICAgICAgICAnQ291bnQgQk9USCBsYW5ndWFnZXMgd2hlbiBjZWxlYnJhdGluZyB2b2NhYnVsYXJ5IGdyb3d0aCEgQSBiaWxpbmd1YWwgdG9kZGxlclx1MjAxOXMgdG90YWwgY29uY2VwdHVhbCB2b2NhYnVsYXJ5IGlzIHJpZ2h0IG9uIHRyYWNrLicsXG4gICAgICAgIGRyaWZ0RGVsdGE6IDEwLFxuICAgICAgICBvZmZzZXRYOiAxNjUsXG4gICAgICAgIG9mZnNldFk6IC0yMjUsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBzaG9ydEFnZTogJzJcdTIwMTM0eScsXG4gICAgdGl0bGU6ICdPdmVyZ2VuZXJhbGl6YXRpb24gJiBSdWxlIEV4dHJhY3Rpb24nLFxuICAgIHN1YnRpdGxlOiAnU21hcnQgXCJtaXN0YWtlc1wiIHRoYXQgcHJvdmUgdGhlIGJyYWluIGJ1aWxkcyBncmFtbWFyIHJ1bGVzIScsXG4gICAgem9uZU5hbWU6ICdQbGF5IENvcm5lciAmIFBhcmsgV2luZG93JyxcbiAgICBzcHJpdGVLZXk6ICdjaGlsZF9waGFzZTMnLFxuICAgIHdvcmxkWDogMjAyMCxcbiAgICBhY2NlbnRDb2xvcjogMHhkOTZiNDMsXG4gICAgYWNjZW50SGV4OiAnI2Q5NmI0MycsXG4gICAgd2l6YXJkSW50cm86XG4gICAgICAnV2VsY29tZSB0byBvbmUgb2YgbGluZ3Vpc3RpY3NcdTIwMTkgY29vbGVzdCBkaXNjb3ZlcmllcyEgV2hlbiBhIDMteWVhci1vbGQgc2F5cyBcIkkgZ29lZCB0byB0aGUgcGFya1wiIG9yIFwidHdvIG1vdXNlc1wiLCB0aGV5IGRpZG5cdTIwMTl0IGNvcHkgdGhhdCBmcm9tIGFuIGFkdWx0XHUyMDE0dGhlaXIgYnJhaW4gYXV0b21hdGljYWxseSBleHRyYWN0ZWQgdGhlIC1lZCBhbmQgLXMgZ3JhbW1hciBydWxlcyEnLFxuICAgIGdsb3NzYXJ5OiBbXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdPdmVyZ2VuZXJhbGl6YXRpb24nLFxuICAgICAgICBkZWZpbml0aW9uOiAnQXBwbHlpbmcgYSByZWd1bGFyIGdyYW1tYXIgcnVsZSAobGlrZSBhZGRpbmcgLWVkIGZvciBwYXN0IHRlbnNlIG9yIC1zIGZvciBwbHVyYWxzKSBldmVuIHRvIGlycmVndWxhciB3b3JkcyAoXCJnb2VkXCIsIFwibW91c2VzXCIpLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB0ZXJtOiAnVS1TaGFwZWQgTGVhcm5pbmcnLFxuICAgICAgICBkZWZpbml0aW9uOiAnS2lkcyBmaXJzdCBtZW1vcml6ZSBcIndlbnRcIiwgdGhlbiBleHRyYWN0IHRoZSAtZWQgcnVsZSBhbmQgc2F5IFwiZ29lZFwiLCBhbmQgZmluYWxseSBtYXN0ZXIgYm90aCB0aGUgcnVsZSBBTkQgaXRzIGV4Y2VwdGlvbnMhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBtaWxlc3RvbmVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncDNfbTEnLFxuICAgICAgICBwaGFzZUlkOiAzLFxuICAgICAgICBhZ2VMYWJlbDogJzIuNSB5ZWFycycsXG4gICAgICAgIHV0dGVyYW5jZTogJ1wiSSBnb2VkIHRvIHRoZSBwYXJrIVwiJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0kgZ29lZCEnLFxuICAgICAgICBjb250ZXh0OiAnTWF5YSBiZWFtcyB3aGlsZSB0ZWxsaW5nIHlvdSBhYm91dCBoZXIgYWZ0ZXJub29uIG9uIHRoZSBzd2luZ3NcdTIwMTRldmVuIHRob3VnaCBubyBhZHVsdCBldmVyIHNhaWQgXCJnb2VkXCIhJyxcbiAgICAgICAgbGFuZ3VhZ2VUYWc6ICdFTicsXG4gICAgICAgIHJ1bGVOYW1lOiAnT3ZlcmdlbmVyYWxpemF0aW9uICgtZWQgUGFzdCBUZW5zZSknLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAgeyBpZDogJ2EnLCBsYWJlbDogJ092ZXJnZW5lcmFsaXphdGlvbiAoLWVkIHBhc3QtdGVuc2UgcnVsZSknLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICB7IGlkOiAnYicsIGxhYmVsOiAnUmFuZG9tIENhcmVsZXNzIE1pc3Rha2UnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgeyBpZDogJ2MnLCBsYWJlbDogJ092ZXJnZW5lcmFsaXphdGlvbiAoLXMgcGx1cmFsIHJ1bGUpJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICBdLFxuICAgICAgICBoaW50OiAnTG9vayBhdCB0aGUgZW5kaW5nIFwiLWVkXCIgYXR0YWNoZWQgdG8gXCJnb1wiLiBNYXlhIGZpZ3VyZWQgb3V0IHRoYXQgRW5nbGlzaCB1c3VhbGx5IGFkZHMgXCItZWRcIiBmb3IgdGhlIHBhc3QhJyxcbiAgICAgICAgdGFrZWF3YXk6XG4gICAgICAgICAgJ1NheWluZyBcImdvZWRcIiBpbnN0ZWFkIG9mIFwid2VudFwiIHByb3ZlcyBjaGlsZHJlbiBhcmVuXHUyMDE5dCBqdXN0IHBhcnJvdHNcdTIwMTR0aGVpciBicmFpbnMgYWN0aXZlbHkgZGlzY292ZXIgcHJvZHVjdGl2ZSBtb3JwaG9sb2dpY2FsIHJ1bGVzIGxpa2UgW3ZlcmIgKyAtZWRdLicsXG4gICAgICAgIGhvbWVUaXA6XG4gICAgICAgICAgJ1VzZSBnZW50bGUgXCJSZWNhc3RpbmdcIjogc21pbGUgYW5kIHJlcGx5LCBcIk9oLCB5b3Ugd2VudCB0byB0aGUgcGFyayEgV2FzIGl0IGZ1bj9cIiBNb2RlbGluZyB3b3JrcyBmYXIgYmV0dGVyIHRoYW4gZHJpbGxpbmcgY29ycmVjdGlvbnMuJyxcbiAgICAgICAgZHJpZnREZWx0YTogLTE0LFxuICAgICAgICBvZmZzZXRYOiAtMTUwLFxuICAgICAgICBvZmZzZXRZOiAtMjQ1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwM19tMicsXG4gICAgICAgIHBoYXNlSWQ6IDMsXG4gICAgICAgIGFnZUxhYmVsOiAnMyB5ZWFycycsXG4gICAgICAgIHV0dGVyYW5jZTogJ1wiTG9vayBhdCB0aGUgdHdvIG1vdXNlcyFcIicsXG4gICAgICAgIHNob3J0TGFiZWw6ICdUd28gbW91c2VzIScsXG4gICAgICAgIGNvbnRleHQ6ICdNYXlhIHBvaW50cyB0byB0d28gdGlueSBzdG9yeWJvb2sgbWljZSBhbmQgYWRkcyB0aGUgcmVndWxhciBFbmdsaXNoIHBsdXJhbCBlbmRpbmcuJyxcbiAgICAgICAgbGFuZ3VhZ2VUYWc6ICdFTicsXG4gICAgICAgIHJ1bGVOYW1lOiAnT3ZlcmdlbmVyYWxpemF0aW9uICgtcyBQbHVyYWwpJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHsgaWQ6ICdhJywgbGFiZWw6ICdIb2xvcGhyYXNlIFJlcXVlc3QnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgeyBpZDogJ2InLCBsYWJlbDogJ092ZXJnZW5lcmFsaXphdGlvbiAoLXMgcGx1cmFsIHJ1bGUpJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgeyBpZDogJ2MnLCBsYWJlbDogJ092ZXJnZW5lcmFsaXphdGlvbiAoLWVkIHBhc3QtdGVuc2UgcnVsZSknLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGhpbnQ6ICdOb3RpY2UgaG93IE1heWEgYWRkZWQgXCItc1wiIHRvIFwibW91c2VcIiB0byBzaG93IHRoZXJlIGFyZSB0d28gb2YgdGhlbSEnLFxuICAgICAgICB0YWtlYXdheTpcbiAgICAgICAgICAnSnVzdCBsaWtlIHRoZSBmYW1vdXMgXCJXdWcgVGVzdFwiIGluIGxpbmd1aXN0aWNzLCBraWRzIGF1dG9tYXRpY2FsbHkgYXBwbHkgdGhlIHJlZ3VsYXIgXCItc1wiIHBsdXJhbCBydWxlIHRvIGlycmVndWxhciBub3VucyAoXCJtb3VzZXNcIiwgXCJmb290c1wiKSBhcyB0aGVpciBncmFtbWFyIHN5c3RlbSBtYXR1cmVzLicsXG4gICAgICAgIGhvbWVUaXA6XG4gICAgICAgICAgJ0NlbGVicmF0ZSB0aGUgbG9naWMhIFJlYWQgcGxheWZ1bCByaHltaW5nIGJvb2tzIHRoYXQgbmF0dXJhbGx5IGZlYXR1cmUgaXJyZWd1bGFyIHBsdXJhbHMgbGlrZSBtaWNlLCBmZWV0LCBhbmQgZ2Vlc2UuJyxcbiAgICAgICAgZHJpZnREZWx0YTogLTEyLFxuICAgICAgICBvZmZzZXRYOiAxMCxcbiAgICAgICAgb2Zmc2V0WTogLTI5NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDNfbTMnLFxuICAgICAgICBwaGFzZUlkOiAzLFxuICAgICAgICBhZ2VMYWJlbDogJzMuNSB5ZWFycycsXG4gICAgICAgIHV0dGVyYW5jZTogJ1wiWW8gc2FibyAvIFNoZSBicmVha2VkIGl0IVwiJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ1lvIHNhYm8hJyxcbiAgICAgICAgY29udGV4dDogJ01heWEgcmVndWxhcml6ZXMgU3BhbmlzaCBcInNhYmVyXCIgKFwieW8gc2Fib1wiIGluc3RlYWQgb2YgXCJ5byBzXHUwMEU5XCIpIGFuZCBFbmdsaXNoIFwiYnJlYWtcIiAoXCJicmVha2VkXCIpIGluIHRoZSBzYW1lIHdlZWshJyxcbiAgICAgICAgbGFuZ3VhZ2VUYWc6ICdFTitFUycsXG4gICAgICAgIHJ1bGVOYW1lOiAnQ3Jvc3MtTGFuZ3VhZ2UgUnVsZSBFeHRyYWN0aW9uJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHsgaWQ6ICdhJywgbGFiZWw6ICdDcm9zcy1MYW5ndWFnZSBSdWxlIEV4dHJhY3Rpb24nLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICB7IGlkOiAnYicsIGxhYmVsOiAnUGhvbmVtZSBQcnVuaW5nJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgIHsgaWQ6ICdjJywgbGFiZWw6ICdDYW5vbmljYWwgQmFiYmxpbmcnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGhpbnQ6ICdNYXlhIGlzIGRpc2NvdmVyaW5nIHJlZ3VsYXIgdmVyYiBwYXR0ZXJucyBpbiBCT1RIIFNwYW5pc2ggKC1vIGVuZGluZykgYW5kIEVuZ2xpc2ggKC1lZCBlbmRpbmcpIGF0IHRoZSBzYW1lIHRpbWUhJyxcbiAgICAgICAgdGFrZWF3YXk6XG4gICAgICAgICAgJ092ZXJnZW5lcmFsaXphdGlvbiBoYXBwZW5zIGluIGV2ZXJ5IGxhbmd1YWdlXHUyMDE0U3BhbmlzaCBzcGVha2VycyBzYXkgXCJ5byBzYWJvXCIgYW5kIFwicG9uaWRvXCIgZm9yIHRoZSBleGFjdCBzYW1lIHJlYXNvbiBFbmdsaXNoIHNwZWFrZXJzIHNheSBcImdvZWRcIiBhbmQgXCJicmVha2VkXCIhJyxcbiAgICAgICAgaG9tZVRpcDpcbiAgICAgICAgICAnUGxheSBzaWxseSBzdG9yeSBnYW1lcyBpbiBib3RoIGxhbmd1YWdlc1x1MjAxNGNoaWxkcmVuIG5hdHVyYWxseSBtYXN0ZXIgaXJyZWd1bGFyIGV4Y2VwdGlvbnMgdGhyb3VnaCByaWNoLCBqb3lmdWwgY29udmVyc2F0aW9uLicsXG4gICAgICAgIGRyaWZ0RGVsdGE6IDEyLFxuICAgICAgICBvZmZzZXRYOiAxNjUsXG4gICAgICAgIG9mZnNldFk6IC0yMzUsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBzaG9ydEFnZTogJzRcdTIwMTM2eScsXG4gICAgdGl0bGU6ICdCaWxpbmd1YWwgRXhlY3V0aXZlIENvbnRyb2wnLFxuICAgIHN1YnRpdGxlOiAnSnVnZ2xpbmcgdHdvIGxhbmd1YWdlcyBleGVyY2lzZXMgdGhlIGJyYWluXHUyMDE5cyBjb250cm9sIGNlbnRlciEnLFxuICAgIHpvbmVOYW1lOiAnQ3JhZnQgVGFibGUgJiBTdG9yeSBOb29rJyxcbiAgICBzcHJpdGVLZXk6ICdjaGlsZF9waGFzZTQnLFxuICAgIHdvcmxkWDogMjgyMCxcbiAgICBhY2NlbnRDb2xvcjogMHg0YTkwYjgsXG4gICAgYWNjZW50SGV4OiAnIzRhOTBiOCcsXG4gICAgd2l6YXJkSW50cm86XG4gICAgICAnQXQgYWdlcyA0XHUyMDEzNiwgYm90aCBvZiBNYXlhXHUyMDE5cyBsYW5ndWFnZXMgc3RheSBhY3RpdmUgaW4gaGVyIGJyYWluIGF0IG9uY2UhIENob29zaW5nIHRoZSByaWdodCBsYW5ndWFnZSBmb3IgZWFjaCBsaXN0ZW5lciBnaXZlcyBoZXIgcHJlZnJvbnRhbCBjb3J0ZXggYSBkYWlseSB3b3Jrb3V0IGluIGZvY3VzLCBpbmhpYml0aW9uLCBhbmQgZmxleGlibGUgdGFzay1zd2l0Y2hpbmcuJyxcbiAgICBnbG9zc2FyeTogW1xuICAgICAge1xuICAgICAgICB0ZXJtOiAnRXhlY3V0aXZlIENvbnRyb2wnLFxuICAgICAgICBkZWZpbml0aW9uOiAnQnJhaW4gc2tpbGxzIGZvciBmb2N1c2luZyBhdHRlbnRpb24sIGZpbHRlcmluZyBkaXN0cmFjdGlvbnMsIGFuZCBzd2l0Y2hpbmcgc21vb3RobHkgYmV0d2VlbiBkaWZmZXJlbnQgcnVsZXMgb3IgdGFza3MuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRlcm06ICdDb2RlLVN3aXRjaGluZycsXG4gICAgICAgIGRlZmluaXRpb246ICdTbW9vdGhseSBibGVuZGluZyB0d28gbGFuZ3VhZ2VzIGluIG9uZSBjb252ZXJzYXRpb24gd2hpbGUgc3RpbGwgb2JleWluZyB0aGUgZ3JhbW1hciBydWxlcyBvZiBib3RoIGxhbmd1YWdlcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIG1pbGVzdG9uZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwNF9tMScsXG4gICAgICAgIHBoYXNlSWQ6IDQsXG4gICAgICAgIGFnZUxhYmVsOiAnNC41IHllYXJzJyxcbiAgICAgICAgdXR0ZXJhbmNlOiAnXCJcdTAwQTFNaXJhLCBhIGJsdWUgbWFyaXBvc2EhXCInLFxuICAgICAgICBzaG9ydExhYmVsOiAnQmx1ZSBtYXJpcG9zYSEnLFxuICAgICAgICBjb250ZXh0OiAnTWF5YSBza2V0Y2hlcyBhIGJ1dHRlcmZseSBhbmQgc21vb3RobHkgY29tYmluZXMgRW5nbGlzaCBhbmQgU3BhbmlzaCB3aGlsZSBrZWVwaW5nIGV2ZXJ5IGdyYW1tYXIgcnVsZSBpbnRhY3QuJyxcbiAgICAgICAgbGFuZ3VhZ2VUYWc6ICdFTitFUycsXG4gICAgICAgIHJ1bGVOYW1lOiAnUnVsZS1Hb3Zlcm5lZCBDb2RlLVN3aXRjaGluZycsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7IGlkOiAnYScsIGxhYmVsOiAnUnVsZS1Hb3Zlcm5lZCBDb2RlLVN3aXRjaGluZycsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgIHsgaWQ6ICdiJywgbGFiZWw6ICdGb3JnZXR0aW5nIEhvdyBHcmFtbWFyIFdvcmtzJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgIHsgaWQ6ICdjJywgbGFiZWw6ICdIb2xvcGhyYXNlIFN0YWdlJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICBdLFxuICAgICAgICBoaW50OiAnTm90aWNlIGhvdyBuYXR1cmFsIGFuZCBncmFtbWF0aWNhbCB0aGUgc2VudGVuY2UgaXNcdTIwMTRiaWxpbmd1YWwgc3BlYWtlcnMgc3dpdGNoIG9ubHkgYXQgdmFsaWQgZ3JhbW1hciBib3VuZGFyaWVzIScsXG4gICAgICAgIHRha2Vhd2F5OlxuICAgICAgICAgICdDb2RlLXN3aXRjaGluZyBpcyBhIHNpZ24gb2YgbGluZ3Vpc3RpYyBhZ2lsaXR5LCBub3QgY29uZnVzaW9uLiBCaWxpbmd1YWwgY2hpbGRyZW4gb2JleSBzdWJ0bGUgc3ludGFjdGljIGNvbnN0cmFpbnRzIGZyb20gYm90aCBsYW5ndWFnZXMgc2ltdWx0YW5lb3VzbHkuJyxcbiAgICAgICAgaG9tZVRpcDpcbiAgICAgICAgICAnVmFsdWUgY29kZS1zd2l0Y2hpbmcgYXMgY3JlYXRpdmUgY29tbXVuaWNhdGlvbiB3aGlsZSBhbHNvIGVuam95aW5nIGRlZGljYXRlZCBzdG9yeXRpbWVzIGluIGVhY2ggbGFuZ3VhZ2UgdG8gYnVpbGQgZGVlcCB2b2NhYnVsYXJ5LicsXG4gICAgICAgIGRyaWZ0RGVsdGE6IDEyLFxuICAgICAgICBvZmZzZXRYOiAtMTQ1LFxuICAgICAgICBvZmZzZXRZOiAtMjQ1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwNF9tMicsXG4gICAgICAgIHBoYXNlSWQ6IDQsXG4gICAgICAgIGFnZUxhYmVsOiAnNSB5ZWFycycsXG4gICAgICAgIHV0dGVyYW5jZTogJ1wiQWJ1ZWxhLCBcdTAwQkZxdWllcmVzIHRcdTAwRTk/XCInLFxuICAgICAgICBzaG9ydExhYmVsOiAnXHUwMEJGUXVpZXJlcyB0XHUwMEU5PycsXG4gICAgICAgIGNvbnRleHQ6ICdNYXlhIHR1cm5zIGZyb20gaGVyIEVuZ2xpc2gtc3BlYWtpbmcgZnJpZW5kIHRvIGhlciBTcGFuaXNoLXNwZWFraW5nIGdyYW5kbW90aGVyIGFuZCBzd2l0Y2hlcyBsYW5ndWFnZXMgZWZmb3J0bGVzc2x5LicsXG4gICAgICAgIGxhbmd1YWdlVGFnOiAnRVMnLFxuICAgICAgICBydWxlTmFtZTogJ0xhbmd1YWdlIEluaGliaXRpb24gJiBBdWRpZW5jZSBDb250cm9sJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHsgaWQ6ICdhJywgbGFiZWw6ICdPdmVyZ2VuZXJhbGl6YXRpb24gKC1lZCBydWxlKScsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICB7IGlkOiAnYicsIGxhYmVsOiAnTGFuZ3VhZ2UgSW5oaWJpdGlvbiAmIEF1ZGllbmNlIENvbnRyb2wnLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICB7IGlkOiAnYycsIGxhYmVsOiAnQ2Fub25pY2FsIEJhYmJsaW5nJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICBdLFxuICAgICAgICBoaW50OiAnTWF5YSBhY3RpdmVseSBob2xkcyBiYWNrIEVuZ2xpc2ggd2hpbGUgYWN0aXZhdGluZyBTcGFuaXNoIGp1c3QgZm9yIEFidWVsYVx1MjAxNHB1cmUgcHJlZnJvbnRhbCBmb2N1cyEnLFxuICAgICAgICB0YWtlYXdheTpcbiAgICAgICAgICAnQ29uc3RhbnRseSBzZWxlY3RpbmcgdGhlIHJpZ2h0IGxhbmd1YWdlIGZvciBlYWNoIGxpc3RlbmVyIHRyYWlucyBpbmhpYml0b3J5IGNvbnRyb2xcdTIwMTR0aGUgYnJhaW5cdTIwMTlzIGFiaWxpdHkgdG8gc3RheSBmb2N1c2VkIGFuZCBmaWx0ZXIgb3V0IGNvbXBldGluZyBpbmZvcm1hdGlvbi4nLFxuICAgICAgICBob21lVGlwOlxuICAgICAgICAgICdGYW1pbHkgcm91dGluZXMgKGxpa2Ugc3BlYWtpbmcgU3BhbmlzaCB3aXRoIGdyYW5kcGFyZW50cyBvciBkdXJpbmcgZGlubmVyKSBnaXZlIGtpZHMgbWVhbmluZ2Z1bCwgam95ZnVsIHJlYXNvbnMgdG8gcHJhY3RpY2Ugc3dpdGNoaW5nLicsXG4gICAgICAgIGRyaWZ0RGVsdGE6IDEzLFxuICAgICAgICBvZmZzZXRYOiAxMCxcbiAgICAgICAgb2Zmc2V0WTogLTI5NSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDRfbTMnLFxuICAgICAgICBwaGFzZUlkOiA0LFxuICAgICAgICBhZ2VMYWJlbDogJzYgeWVhcnMnLFxuICAgICAgICB1dHRlcmFuY2U6ICdcIkZpcnN0IHdlIGRyYXcsIGx1ZWdvIHBpbnRhbW9zIVwiJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0RyYXcgJiBQaW50YW1vcyEnLFxuICAgICAgICBjb250ZXh0OiAnTWF5YSBwbGFucyBhIGNyYWZ0IHByb2plY3Qgd2l0aCBmcmllbmRzLCBzd2l0Y2hpbmcgc21vb3RobHkgYmV0d2VlbiB0d28gcnVsZSBzeXN0ZW1zIGFuZCBleHBsYWluaW5nIHN0ZXBzIGNsZWFybHkuJyxcbiAgICAgICAgbGFuZ3VhZ2VUYWc6ICdFTitFUycsXG4gICAgICAgIHJ1bGVOYW1lOiAnQ29nbml0aXZlIFRhc2stU3dpdGNoaW5nJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHsgaWQ6ICdhJywgbGFiZWw6ICdDb2duaXRpdmUgVGFzay1Td2l0Y2hpbmcgKEV4ZWN1dGl2ZSBDb250cm9sKScsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgIHsgaWQ6ICdiJywgbGFiZWw6ICdQaG9uZW1lIFBydW5pbmcnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgeyBpZDogJ2MnLCBsYWJlbDogJ1NpbmdsZS1Xb3JkIEhvbG9waHJhc2UnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGhpbnQ6ICdNYW5hZ2luZyB0d28gZnVsbCBsYW5ndWFnZSBzeXN0ZW1zIHN0cmVuZ3RoZW5zIG1lbnRhbCBmbGV4aWJpbGl0eSBhbmQgc2hpZnRpbmcgYmV0d2VlbiBydWxlcyEnLFxuICAgICAgICB0YWtlYXdheTpcbiAgICAgICAgICAnQnkgYWdlIDYsIE1heWEgaGFzIG1hc3RlcmVkIG5hdGl2ZSBwaG9uZW1lcywgcmVndWxhciAmIGlycmVndWxhciBncmFtbWFyLCBhbmQgYmlsaW5ndWFsIGV4ZWN1dGl2ZSBjb250cm9sXHUyMDE0ZXF1aXBwaW5nIGhlciB3aXRoIGxhc3RpbmcgY29nbml0aXZlIGZsZXhpYmlsaXR5LicsXG4gICAgICAgIGhvbWVUaXA6XG4gICAgICAgICAgJ0VuY291cmFnZSBiaWxpbmd1YWwgc3Rvcnl0ZWxsaW5nLCBib2FyZCBnYW1lcywgYW5kIHJlYWRpbmcgYWxvdWQgYXMgc2hlIGVudGVycyBlbGVtZW50YXJ5IHNjaG9vbCB0byBrZWVwIGJvdGggbGFuZ3VhZ2VzIHRocml2aW5nIScsXG4gICAgICAgIGRyaWZ0RGVsdGE6IC0xMCxcbiAgICAgICAgb2Zmc2V0WDogMTY1LFxuICAgICAgICBvZmZzZXRZOiAtMjQwLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEFMTF9NSUxFU1RPTkVTOiBTcGVlY2hNaWxlc3RvbmVbXSA9IFBIQVNFUy5mbGF0TWFwKChwKSA9PiBwLm1pbGVzdG9uZXMpO1xuXG5leHBvcnQgY29uc3QgTUlMRVNUT05FX0JZX0lEOiBSZWNvcmQ8c3RyaW5nLCBTcGVlY2hNaWxlc3RvbmU+ID0gT2JqZWN0LmZyb21FbnRyaWVzKFxuICBBTExfTUlMRVNUT05FUy5tYXAoKG0pID0+IFttLmlkLCBtXSksXG4pO1xuXG5leHBvcnQgY29uc3QgRVhQT1NVUkVfQUNUSVZJVElFUzogUmVjb3JkPEV4cG9zdXJlQWN0aXZpdHlbJ2lkJ10sIEV4cG9zdXJlQWN0aXZpdHk+ID0ge1xuICBzdG9yeV9lbjoge1xuICAgIGlkOiAnc3RvcnlfZW4nLFxuICAgIGxhYmVsOiAnU3Rvcnl0aW1lIChFTiknLFxuICAgIGVmZmVjdFRleHQ6ICcrRW5nbGlzaCBFeHBvc3VyZScsXG4gICAgYmFsYW5jZVNoaWZ0OiAtMTIsXG4gICAgY2VudGVyUHVsbDogMCxcbiAgICBmb2N1c0JvbnVzOiAxMCxcbiAgICB0b2FzdE1lc3NhZ2U6ICdcdUQ4M0RcdURDRDYgQ296eSBFbmdsaXNoIFN0b3J5dGltZSEgRW5nbGlzaCBleHBvc3VyZSBncmV3LicsXG4gIH0sXG4gIHN0b3J5X2VzOiB7XG4gICAgaWQ6ICdzdG9yeV9lcycsXG4gICAgbGFiZWw6ICdDdWVudG8gKEVTKScsXG4gICAgZWZmZWN0VGV4dDogJytFc3BhXHUwMEYxb2wgRXhwb3N1cmUnLFxuICAgIGJhbGFuY2VTaGlmdDogMTIsXG4gICAgY2VudGVyUHVsbDogMCxcbiAgICBmb2N1c0JvbnVzOiAxMCxcbiAgICB0b2FzdE1lc3NhZ2U6ICdcdUQ4M0RcdURDREEgXHUwMEExSG9yYSBkZWwgQ3VlbnRvISBFc3BhXHUwMEYxb2wgZXhwb3N1cmUgZ3Jldy4nLFxuICB9LFxuICBzb25nX2JpOiB7XG4gICAgaWQ6ICdzb25nX2JpJyxcbiAgICBsYWJlbDogJ0JpbGluZ3VhbCBTb25nJyxcbiAgICBlZmZlY3RUZXh0OiAnR2VudGx5IEJhbGFuY2VzIEVOICYgRVMnLFxuICAgIGJhbGFuY2VTaGlmdDogMCxcbiAgICBjZW50ZXJQdWxsOiAxMCxcbiAgICBmb2N1c0JvbnVzOiAxNSxcbiAgICB0b2FzdE1lc3NhZ2U6ICdcdUQ4M0NcdURGQjUgSm95ZnVsIEJpbGluZ3VhbCBTb25nISBCb3RoIGxhbmd1YWdlcyBoYXJtb25pemVkLicsXG4gIH0sXG4gIGRpbm5lcl9iaToge1xuICAgIGlkOiAnZGlubmVyX2JpJyxcbiAgICBsYWJlbDogJ0ZhbWlseSBEaW5uZXInLFxuICAgIGVmZmVjdFRleHQ6ICdTdHJvbmcgQmFsYW5jZSArIEZvY3VzJyxcbiAgICBiYWxhbmNlU2hpZnQ6IDAsXG4gICAgY2VudGVyUHVsbDogMTYsXG4gICAgZm9jdXNCb251czogMjAsXG4gICAgdG9hc3RNZXNzYWdlOiAnXHVEODNDXHVERjdEXHVGRTBGIFdhcm0gQmlsaW5ndWFsIEZhbWlseSBEaW5uZXIhIEV4ZWN1dGl2ZSBmb2N1cyBib29zdGVkLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgV09STERfV0lEVEggPSAzMzAwO1xuZXhwb3J0IGNvbnN0IFNXRUVUX1NQT1RfTUlOID0gNDA7XG5leHBvcnQgY29uc3QgU1dFRVRfU1BPVF9NQVggPSA2MDtcblxuZXhwb3J0IGZ1bmN0aW9uIGlzQmFsYW5jZUluU3dlZXRTcG90KGJhbGFuY2U6IG51bWJlcik6IGJvb2xlYW4ge1xuICByZXR1cm4gYmFsYW5jZSA+PSBTV0VFVF9TUE9UX01JTiAmJiBiYWxhbmNlIDw9IFNXRUVUX1NQT1RfTUFYO1xufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIEdhbWVBdWRpbyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2JhYmJsZV90b19iaWxpbmd1YWxfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbnVyc2VyeS5tcDMnLFxuICAgICAgcG9wOiAnYXNzZXRzL2F1ZGlvL3NmeF9wb3Aud2F2JyxcbiAgICAgIGNoaW1lOiAnYXNzZXRzL2F1ZGlvL3NmeF9jaGltZS53YXYnLFxuICAgICAgZmxpcDogJ2Fzc2V0cy9hdWRpby9zZnhfZmxpcC53YXYnLFxuICAgICAgYWxlcnQ6ICdhc3NldHMvYXVkaW8vc2Z4X2FsZXJ0LndhdicsXG4gICAgICBib29zdDogJ2Fzc2V0cy9hdWRpby9zZnhfYm9vc3Qud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVBvcCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgncG9wJywgeyB2b2x1bWU6IDAuNzgsIGppdHRlcjogMC4wOCB9KTtcbiAgfVxuXG4gIHBsYXlDaGltZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnY2hpbWUnLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgfVxuXG4gIHBsYXlGbGlwKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdmbGlwJywgeyB2b2x1bWU6IDAuNjUsIGppdHRlcjogMC4wNSB9KTtcbiAgfVxuXG4gIHBsYXlBbGVydCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnYWxlcnQnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgfVxuXG4gIHBsYXlCb29zdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnYm9vc3QnLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IFBIQVNFUywgV09STERfV0lEVEggfSBmcm9tICcuLi9kYXRhL2N1cnJpY3VsdW0nO1xuaW1wb3J0IHsgUGhhc2VEZWZpbml0aW9uLCBQaGFzZUlkLCBTcGVlY2hNaWxlc3RvbmUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBCdWJibGVWaXN1YWwge1xuICBtaWxlc3RvbmU6IFNwZWVjaE1pbGVzdG9uZTtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBiZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICB3YXZlMTogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgd2F2ZTI6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgdGFnVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGJhc2VYOiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIHBoYXNlT2Zmc2V0OiBudW1iZXI7XG4gIGNvbXBsZXRlZDogYm9vbGVhbjtcbiAgdW5sb2NrZWQ6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBDaGlsZFZpc3VhbCB7XG4gIHBoYXNlOiBQaGFzZURlZmluaXRpb247XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBzaGFkb3c6IFBoYXNlci5HYW1lT2JqZWN0cy5FbGxpcHNlO1xuICBwbGFxdWU6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIGJhc2VTY2FsZTogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICBkb3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHNwZWVkWDogbnVtYmVyO1xuICBzcGVlZFk6IG51bWJlcjtcbiAgYWxwaGFQaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgVGltZWxpbmVTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYnVzITogRXZlbnRFbWl0dGVyO1xuICBwcml2YXRlIGJnVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIHRpbWVsaW5lR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNoaWxkVmlzdWFsczogTWFwPFBoYXNlSWQsIENoaWxkVmlzdWFsPiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBidWJibGVzOiBNYXA8c3RyaW5nLCBCdWJibGVWaXN1YWw+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIG1pbGVzdG9uZU5vZGVzOiBNYXA8c3RyaW5nLCBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyPiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBkdXN0TW90ZXM6IER1c3RNb3RlW10gPSBbXTtcblxuICBwcml2YXRlIGNvbXBsZXRlZFNldDogU2V0PHN0cmluZz4gPSBuZXcgU2V0KCk7XG4gIHByaXZhdGUgdW5sb2NrZWRQaGFzZTogUGhhc2VJZCA9IDE7XG4gIHByaXZhdGUgY3VycmVudFBoYXNlOiBQaGFzZUlkID0gMTtcbiAgcHJpdmF0ZSBpc1BsYXlpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtb2RhbE9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBpblN3ZWV0U3BvdCA9IHRydWU7XG5cbiAgcHJpdmF0ZSBpc0RyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WCA9IDA7XG4gIHByaXZhdGUgY2FtU3RhcnRYID0gMDtcbiAgcHJpdmF0ZSBkcmFnTW92ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjdXJzb3JzPzogUGhhc2VyLlR5cGVzLklucHV0LktleWJvYXJkLkN1cnNvcktleXM7XG4gIHByaXZhdGUga2V5QT86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5RD86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgZmxvb3JZID0gNTYwO1xuICBwcml2YXRlIHdvcmxkSGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGNhbVR3ZWVuPzogUGhhc2VyLlR3ZWVucy5Ud2VlbjtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignVGltZWxpbmVTY2VuZScpO1xuICB9XG5cbiAgaW5pdChkYXRhPzogeyBidXM/OiBFdmVudEVtaXR0ZXIgfSk6IHZvaWQge1xuICAgIGlmIChkYXRhPy5idXMpIHtcbiAgICAgIHRoaXMuYnVzID0gZGF0YS5idXM7XG4gICAgfVxuICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLmNoaWxkVmlzdWFscy5jbGVhcigpO1xuICAgIHRoaXMuYnViYmxlcy5jbGVhcigpO1xuICAgIHRoaXMubWlsZXN0b25lTm9kZXMuY2xlYXIoKTtcbiAgICB0aGlzLmR1c3RNb3RlcyA9IFtdO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ251cnNlcnlfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL251cnNlcnlfcGFub3JhbWEucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjaGlsZF9waGFzZTEnLCAnYXNzZXRzL3Nwcml0ZXMvY2hpbGRfcGhhc2UxLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2hpbGRfcGhhc2UyJywgJ2Fzc2V0cy9zcHJpdGVzL2NoaWxkX3BoYXNlMi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NoaWxkX3BoYXNlMycsICdhc3NldHMvc3ByaXRlcy9jaGlsZF9waGFzZTMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjaGlsZF9waGFzZTQnLCAnYXNzZXRzL3Nwcml0ZXMvY2hpbGRfcGhhc2U0LnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMud29ybGRIZWlnaHQgPSA3MjA7XG4gICAgdGhpcy5mbG9vclkgPSA1NDU7XG5cbiAgICAvLyBTZWFtbGVzcyBob3Jpem9udGFsbHktdGlsaW5nIG51cnNlcnkgYmFja2dyb3VuZFxuICAgIHRoaXMuYmdUaWxlID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCBXT1JMRF9XSURUSCArIDYwMCwgdGhpcy53b3JsZEhlaWdodCwgJ251cnNlcnlfYmcnKTtcbiAgICB0aGlzLmJnVGlsZS5zZXRPcmlnaW4oMCwgMCk7XG4gICAgdGhpcy5iZ1RpbGUuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBTdWJ0bGUgd2FybSBzdW5saXQgb3ZlcmxheSBzdHJpcCBuZWFyIGJvdHRvbSBmbG9vciBmb3IgdGltZWxpbmUgbGVnaWJpbGl0eVxuICAgIHRoaXMudGltZWxpbmVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMudGltZWxpbmVHZnguc2V0RGVwdGgoNSk7XG5cbiAgICB0aGlzLmNyZWF0ZUR1c3RNb3RlcygpO1xuICAgIHRoaXMuY3JlYXRlWm9uZXNBbmRDaGlsZHJlbigpO1xuICAgIHRoaXMuY3JlYXRlU3BlZWNoQnViYmxlcygpO1xuICAgIHRoaXMuZHJhd1RpbWVsaW5lUGF0aCgpO1xuXG4gICAgLy8gQ2FtZXJhIHNldHVwXG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2V0Qm91bmRzKDAsIDAsIFdPUkxEX1dJRFRILCB0aGlzLndvcmxkSGVpZ2h0KTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRCYWNrZ3JvdW5kQ29sb3IoJyNmNWU2Y2YnKTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzXG4gICAgaWYgKHRoaXMuaW5wdXQua2V5Ym9hcmQpIHtcbiAgICAgIHRoaXMuY3Vyc29ycyA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuY3JlYXRlQ3Vyc29yS2V5cygpO1xuICAgICAgdGhpcy5rZXlBID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkEpO1xuICAgICAgdGhpcy5rZXlEID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkQpO1xuICAgIH1cblxuICAgIC8vIFBvaW50ZXIgZHJhZy10by1wYW5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMubW9kYWxPcGVuKSByZXR1cm47XG4gICAgICB0aGlzLmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuZHJhZ1N0YXJ0WCA9IHBvaW50ZXIueDtcbiAgICAgIHRoaXMuY2FtU3RhcnRYID0gdGhpcy5jYW1lcmFzLm1haW4uc2Nyb2xsWDtcbiAgICAgIGlmICh0aGlzLmNhbVR3ZWVuKSB7XG4gICAgICAgIHRoaXMuY2FtVHdlZW4uc3RvcCgpO1xuICAgICAgICB0aGlzLmNhbVR3ZWVuID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0RyYWdnaW5nIHx8ICFwb2ludGVyLmlzRG93biB8fCB0aGlzLm1vZGFsT3BlbikgcmV0dXJuO1xuICAgICAgY29uc3QgZHggPSBwb2ludGVyLnggLSB0aGlzLmRyYWdTdGFydFg7XG4gICAgICBpZiAoTWF0aC5hYnMoZHgpID4gNikge1xuICAgICAgICB0aGlzLmRyYWdNb3ZlZCA9IHRydWU7XG4gICAgICB9XG4gICAgICBjb25zdCB6b29tID0gdGhpcy5jYW1lcmFzLm1haW4uem9vbSB8fCAxO1xuICAgICAgY29uc3QgbWF4U2Nyb2xsID0gTWF0aC5tYXgoMCwgV09STERfV0lEVEggLSB0aGlzLnNjYWxlLndpZHRoIC8gem9vbSk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zY3JvbGxYID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5jYW1TdGFydFggLSBkeCAvIHpvb20sIDAsIG1heFNjcm9sbCk7XG4gICAgICB0aGlzLnN5bmNBY3RpdmVQaGFzZUZyb21DYW1lcmEoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgLy8gTW91c2Ugd2hlZWwgaG9yaXpvbnRhbCBwYW5cbiAgICB0aGlzLmlucHV0Lm9uKCd3aGVlbCcsIChfcG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIsIF9nbzogUGhhc2VyLkdhbWVPYmplY3RzLkdhbWVPYmplY3RbXSwgX2R4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLm1vZGFsT3BlbiB8fCAhdGhpcy5pc1BsYXlpbmcpIHJldHVybjtcbiAgICAgIHRoaXMucGFuQnkoZHkgKiAwLjY1KTtcbiAgICB9KTtcblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgY29uc3Qgb25SZXNpemUgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgfSk7XG5cbiAgICAvLyBDZW50ZXIgZ2VudGx5IG9uIFBoYXNlIDEgaW5pdGlhbGx5XG4gICAgdGhpcy5mb2N1c1BoYXNlKDEsIGZhbHNlKTtcbiAgICB0aGlzLmJ1cz8uZW1pdCgnc2NlbmU6cmVhZHknLCB0aGlzKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlRHVzdE1vdGVzKCk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjg7IGkrKykge1xuICAgICAgY29uc3QgeCA9IFBoYXNlci5NYXRoLkJldHdlZW4oNjAsIFdPUkxEX1dJRFRIIC0gNjApO1xuICAgICAgY29uc3QgeSA9IFBoYXNlci5NYXRoLkJldHdlZW4oNzAsIHRoaXMuZmxvb3JZIC0gODApO1xuICAgICAgY29uc3QgciA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigyLjIsIDQuOCk7XG4gICAgICBjb25zdCBkb3QgPSB0aGlzLmFkZC5jaXJjbGUoeCwgeSwgciwgMHhmZmYzYzQsIDAuNDUpLnNldERlcHRoKDMpO1xuICAgICAgdGhpcy5kdXN0TW90ZXMucHVzaCh7XG4gICAgICAgIGRvdCxcbiAgICAgICAgc3BlZWRYOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oNCwgMTEpLFxuICAgICAgICBzcGVlZFk6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtNSwgNSksXG4gICAgICAgIGFscGhhUGhhc2U6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLCBNYXRoLlBJICogMiksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVpvbmVzQW5kQ2hpbGRyZW4oKTogdm9pZCB7XG4gICAgY29uc3QgdGFyZ2V0SGVpZ2h0czogUmVjb3JkPFBoYXNlSWQsIG51bWJlcj4gPSB7XG4gICAgICAxOiAyMTUsXG4gICAgICAyOiAyMzAsXG4gICAgICAzOiAyNDUsXG4gICAgICA0OiAyNjAsXG4gICAgfTtcblxuICAgIGZvciAoY29uc3QgcGhhc2Ugb2YgUEhBU0VTKSB7XG4gICAgICBjb25zdCBzaGFkb3cgPSB0aGlzLmFkZC5lbGxpcHNlKHBoYXNlLndvcmxkWCwgdGhpcy5mbG9vclkgKyAyLCAxMzAsIDI2LCAweDVhM2UyYiwgMC4yMik7XG4gICAgICBzaGFkb3cuc2V0RGVwdGgoOCk7XG5cbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHBoYXNlLndvcmxkWCwgdGhpcy5mbG9vclkgKyA2LCBwaGFzZS5zcHJpdGVLZXkpO1xuICAgICAgc3ByaXRlLnNldE9yaWdpbigwLjUsIDAuOTQpO1xuICAgICAgY29uc3QgdGV4SGVpZ2h0ID0gc3ByaXRlLmhlaWdodCB8fCA1MTI7XG4gICAgICBjb25zdCBiYXNlU2NhbGUgPSB0YXJnZXRIZWlnaHRzW3BoYXNlLmlkXSAvIHRleEhlaWdodDtcbiAgICAgIHNwcml0ZS5zZXRTY2FsZShiYXNlU2NhbGUpO1xuICAgICAgc3ByaXRlLnNldERlcHRoKDEyKTtcblxuICAgICAgLy8gSW50ZXJhY3RpdmUgdGFwIG9uIE1heWEgZ2l2ZXMgYSBoYXBweSBib3VuY2UhXG4gICAgICBzcHJpdGUuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgICAgc3ByaXRlLm9uKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmRyYWdNb3ZlZCB8fCB0aGlzLm1vZGFsT3BlbiB8fCAhdGhpcy5pc1BsYXlpbmcpIHJldHVybjtcbiAgICAgICAgdGhpcy5ib3VuY2VDaGlsZChwaGFzZS5pZCk7XG4gICAgICAgIHRoaXMuYnVzPy5lbWl0KCdjaGlsZDp0YXBwZWQnLCBwaGFzZS5pZCk7XG4gICAgICB9KTtcblxuICAgICAgLy8gV2FybSBhZ2UgcGxhcXVlIGJlbG93IE1heWEgYWxvbmcgdGhlIHRpbWVsaW5lIHJpYmJvblxuICAgICAgY29uc3QgcGxhcXVlID0gdGhpcy5hZGQuY29udGFpbmVyKHBoYXNlLndvcmxkWCwgdGhpcy5mbG9vclkgKyA1OCkuc2V0RGVwdGgoMTQpO1xuICAgICAgY29uc3QgcEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIHBCZy5maWxsU3R5bGUoMHhmZmY4ZWUsIDAuOTYpO1xuICAgICAgcEJnLmxpbmVTdHlsZSgzLCAweDVhM2UyYiwgMSk7XG4gICAgICBwQmcuZmlsbFJvdW5kZWRSZWN0KC0xMTgsIC0yOCwgMjM2LCA1NiwgMTYpO1xuICAgICAgcEJnLnN0cm9rZVJvdW5kZWRSZWN0KC0xMTgsIC0yOCwgMjM2LCA1NiwgMTYpO1xuXG4gICAgICAvLyBDb2xvcmVkIGxlZnQgYWNjZW50IGRvdFxuICAgICAgcEJnLmZpbGxTdHlsZShwaGFzZS5hY2NlbnRDb2xvciwgMSk7XG4gICAgICBwQmcuZmlsbENpcmNsZSgtOTYsIDAsIDEwKTtcblxuICAgICAgY29uc3QgYWdlVHh0ID0gdGhpcy5hZGQudGV4dCgtNzYsIC0xNSwgYFBoYXNlICR7cGhhc2UuaWR9IFx1MjAyMiAke3BoYXNlLnNob3J0QWdlfWAsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE2cHgnLFxuICAgICAgICBjb2xvcjogJyMzYzJhMWUnLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBuYW1lVHh0ID0gdGhpcy5hZGQudGV4dCgtNzYsIDQsIHBoYXNlLnpvbmVOYW1lLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnIzZhNTA0MCcsXG4gICAgICB9KTtcblxuICAgICAgcGxhcXVlLmFkZChbcEJnLCBhZ2VUeHQsIG5hbWVUeHRdKTtcblxuICAgICAgdGhpcy5jaGlsZFZpc3VhbHMuc2V0KHBoYXNlLmlkLCB7XG4gICAgICAgIHBoYXNlLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHNoYWRvdyxcbiAgICAgICAgcGxhcXVlLFxuICAgICAgICBiYXNlU2NhbGUsXG4gICAgICAgIGJhc2VZOiB0aGlzLmZsb29yWSArIDYsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVNwZWVjaEJ1YmJsZXMoKTogdm9pZCB7XG4gICAgbGV0IGlkeCA9IDA7XG4gICAgZm9yIChjb25zdCBwaGFzZSBvZiBQSEFTRVMpIHtcbiAgICAgIGZvciAoY29uc3QgbSBvZiBwaGFzZS5taWxlc3RvbmVzKSB7XG4gICAgICAgIGNvbnN0IGJ4ID0gcGhhc2Uud29ybGRYICsgbS5vZmZzZXRYO1xuICAgICAgICBjb25zdCBieSA9IHRoaXMuZmxvb3JZICsgbS5vZmZzZXRZO1xuXG4gICAgICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcihieCwgYnkpLnNldERlcHRoKDIwKTtcblxuICAgICAgICBjb25zdCBib3JkZXJDb2xvciA9XG4gICAgICAgICAgbS5sYW5ndWFnZVRhZyA9PT0gJ0VOJyA/IDB4ZDk2YjQzIDogbS5sYW5ndWFnZVRhZyA9PT0gJ0VTJyA/IDB4NGE5MGI4IDogMHg1YjhjNmE7XG5cbiAgICAgICAgLy8gQW5pbWF0ZWQgc291bmQtd2F2ZSByaW5ncyBiZWhpbmQgdGhlIGJ1YmJsZVxuICAgICAgICBjb25zdCB3YXZlMSA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCA0NCwgYm9yZGVyQ29sb3IsIDApLnNldFN0cm9rZVN0eWxlKDMsIGJvcmRlckNvbG9yLCAwLjU1KTtcbiAgICAgICAgY29uc3Qgd2F2ZTIgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgNTYsIGJvcmRlckNvbG9yLCAwKS5zZXRTdHJva2VTdHlsZSgyLjUsIGJvcmRlckNvbG9yLCAwLjM1KTtcblxuICAgICAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICAgIHRoaXMuZHJhd0J1YmJsZVNoYXBlKGJnLCBib3JkZXJDb2xvciwgZmFsc2UpO1xuXG4gICAgICAgIGNvbnN0IHRhZ1RleHQgPSB0aGlzLmFkZFxuICAgICAgICAgIC50ZXh0KDAsIC0xNiwgYCR7bS5hZ2VMYWJlbH0gXHUyMDIyICR7bS5sYW5ndWFnZVRhZ31gLCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgY29sb3I6ICcjNmE1MDQwJyxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQoMCwgNCwgbS5zaG9ydExhYmVsLCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICBmb250U2l6ZTogJzE5cHgnLFxuICAgICAgICAgICAgY29sb3I6ICcjM2MyYTFlJyxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgICBjb250YWluZXIuYWRkKFt3YXZlMiwgd2F2ZTEsIGJnLCB0YWdUZXh0LCBsYWJlbF0pO1xuICAgICAgICBjb250YWluZXIuc2V0U2l6ZSgxNjYsIDcyKTtcbiAgICAgICAgY29udGFpbmVyLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgICAgICBjb250YWluZXIub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgICAgIGlmICh0aGlzLm1vZGFsT3BlbiB8fCAhdGhpcy5pc1BsYXlpbmcpIHJldHVybjtcbiAgICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgICAgdGFyZ2V0czogY29udGFpbmVyLFxuICAgICAgICAgICAgc2NhbGVYOiAxLjA4LFxuICAgICAgICAgICAgc2NhbGVZOiAxLjA4LFxuICAgICAgICAgICAgZHVyYXRpb246IDE0MCxcbiAgICAgICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9KTtcblxuICAgICAgICBjb250YWluZXIub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICAgIHRhcmdldHM6IGNvbnRhaW5lcixcbiAgICAgICAgICAgIHNjYWxlWDogMSxcbiAgICAgICAgICAgIHNjYWxlWTogMSxcbiAgICAgICAgICAgIGR1cmF0aW9uOiAxNDAsXG4gICAgICAgICAgICBlYXNlOiAnU2luZS5lYXNlT3V0JyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgY29udGFpbmVyLm9uKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICAgICAgaWYgKHRoaXMuZHJhZ01vdmVkIHx8IHRoaXMubW9kYWxPcGVuIHx8ICF0aGlzLmlzUGxheWluZykgcmV0dXJuO1xuICAgICAgICAgIGNvbnN0IGIgPSB0aGlzLmJ1YmJsZXMuZ2V0KG0uaWQpO1xuICAgICAgICAgIGlmICghYiB8fCAhYi51bmxvY2tlZCkge1xuICAgICAgICAgICAgdGhpcy5idXM/LmVtaXQoJ2J1YmJsZTpsb2NrZWQnLCBtKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5wbGF5QnViYmxlUG9wRngoY29udGFpbmVyLngsIGNvbnRhaW5lci55LCBib3JkZXJDb2xvcik7XG4gICAgICAgICAgdGhpcy5ib3VuY2VDaGlsZChwaGFzZS5pZCk7XG4gICAgICAgICAgdGhpcy5idXM/LmVtaXQoJ2J1YmJsZTpzZWxlY3RlZCcsIG0pO1xuICAgICAgICB9KTtcblxuICAgICAgICB0aGlzLmJ1YmJsZXMuc2V0KG0uaWQsIHtcbiAgICAgICAgICBtaWxlc3RvbmU6IG0sXG4gICAgICAgICAgY29udGFpbmVyLFxuICAgICAgICAgIGJnLFxuICAgICAgICAgIHdhdmUxLFxuICAgICAgICAgIHdhdmUyLFxuICAgICAgICAgIGxhYmVsLFxuICAgICAgICAgIHRhZ1RleHQsXG4gICAgICAgICAgYmFzZVg6IGJ4LFxuICAgICAgICAgIGJhc2VZOiBieSxcbiAgICAgICAgICBwaGFzZU9mZnNldDogaWR4ICogMS4xNSxcbiAgICAgICAgICBjb21wbGV0ZWQ6IGZhbHNlLFxuICAgICAgICAgIHVubG9ja2VkOiBwaGFzZS5pZCA9PT0gMSxcbiAgICAgICAgfSk7XG5cbiAgICAgICAgLy8gTWlsZXN0b25lIG5vZGUgb24gdGhlIHRpbWVsaW5lIHJpYmJvbiBiZWxvd1xuICAgICAgICBjb25zdCBub2RlWCA9IHBoYXNlLndvcmxkWCArIChtLm9mZnNldFggKiAwLjU1KTtcbiAgICAgICAgY29uc3Qgbm9kZVkgPSB0aGlzLmZsb29yWSArIDE4O1xuICAgICAgICBjb25zdCBub2RlQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKG5vZGVYLCBub2RlWSkuc2V0RGVwdGgoMTEpO1xuICAgICAgICBjb25zdCBub2RlQ2lyY2xlID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDExLCAweGZmZjhlZSwgMSkuc2V0U3Ryb2tlU3R5bGUoMywgYm9yZGVyQ29sb3IsIDEpO1xuICAgICAgICBjb25zdCBub2RlU3RhciA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQoMCwgMCwgJ1x1MjAyMicsIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgICAgIGNvbG9yOiAnIzVhM2UyYicsXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgICAgIG5vZGVDb250YWluZXIuYWRkKFtub2RlQ2lyY2xlLCBub2RlU3Rhcl0pO1xuICAgICAgICB0aGlzLm1pbGVzdG9uZU5vZGVzLnNldChtLmlkLCBub2RlQ29udGFpbmVyKTtcblxuICAgICAgICBpZHgrKztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCdWJibGVTaGFwZShnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsIGJvcmRlckNvbG9yOiBudW1iZXIsIGNvbXBsZXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCBmaWxsID0gY29tcGxldGVkID8gMHhlNmY2ZWEgOiAweGZmZmRmODtcbiAgICBjb25zdCBzdHJva2UgPSBjb21wbGV0ZWQgPyAweDQxNmQ0ZiA6IGJvcmRlckNvbG9yO1xuXG4gICAgLy8gU29mdCBkcm9wIHNoYWRvd1xuICAgIGcuZmlsbFN0eWxlKDB4M2MyYTFlLCAwLjE0KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtODAsIC0zMCwgMTYwLCA2NCwgMjQpO1xuXG4gICAgLy8gQnViYmxlIGJvZHlcbiAgICBnLmZpbGxTdHlsZShmaWxsLCAwLjk4KTtcbiAgICBnLmxpbmVTdHlsZSgzLjUsIHN0cm9rZSwgMSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoLTgyLCAtMzQsIDE2NCwgNjQsIDI0KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KC04MiwgLTM0LCAxNjQsIDY0LCAyNCk7XG5cbiAgICAvLyBTcGVlY2ggcG9pbnRlciB0YWlsXG4gICAgZy5maWxsU3R5bGUoZmlsbCwgMC45OCk7XG4gICAgZy5maWxsVHJpYW5nbGUoLTEwLCAyOSwgMTAsIDI5LCAwLCA0MSk7XG4gICAgZy5saW5lU3R5bGUoMywgc3Ryb2tlLCAxKTtcbiAgICBnLmxpbmVCZXR3ZWVuKC0xMCwgMzAsIDAsIDQxKTtcbiAgICBnLmxpbmVCZXR3ZWVuKDEwLCAzMCwgMCwgNDEpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VGltZWxpbmVQYXRoKCk6IHZvaWQge1xuICAgIHRoaXMudGltZWxpbmVHZnguY2xlYXIoKTtcblxuICAgIC8vIFNvZnQgd2FybSB0cmFuc2x1Y2VudCBmbG9vciBydW5uZXIgc3RyaXBcbiAgICB0aGlzLnRpbWVsaW5lR2Z4LmZpbGxTdHlsZSgweGZmZjVlNCwgMC43Mik7XG4gICAgdGhpcy50aW1lbGluZUdmeC5maWxsUmVjdCgwLCB0aGlzLmZsb29yWSArIDIsIFdPUkxEX1dJRFRILCAxMTApO1xuXG4gICAgLy8gV2luZGluZyB0aW1lbGluZSByaWJib24gY29ubmVjdGluZyB0aGUgNCBkZXZlbG9wbWVudGFsIHpvbmVzXG4gICAgdGhpcy50aW1lbGluZUdmeC5saW5lU3R5bGUoMTAsIDB4ZThjZmIwLCAxKTtcbiAgICB0aGlzLnRpbWVsaW5lR2Z4LmxpbmVCZXR3ZWVuKDE0MCwgdGhpcy5mbG9vclkgKyAxOCwgV09STERfV0lEVEggLSAxNDAsIHRoaXMuZmxvb3JZICsgMTgpO1xuXG4gICAgLy8gUHJvZ3Jlc3MgcmliYm9uIGZpbGwgdXAgdG8gdW5sb2NrZWQgcGhhc2VcbiAgICBjb25zdCB1bmxvY2tlZFpvbmUgPSBQSEFTRVMuZmluZCgocCkgPT4gcC5pZCA9PT0gdGhpcy51bmxvY2tlZFBoYXNlKSA/PyBQSEFTRVNbMF07XG4gICAgY29uc3QgcHJvZ3Jlc3NFbmRYID0gTWF0aC5taW4oV09STERfV0lEVEggLSAxNDAsIHVubG9ja2VkWm9uZS53b3JsZFggKyAyMDApO1xuICAgIHRoaXMudGltZWxpbmVHZngubGluZVN0eWxlKDEwLCAweDViOGM2YSwgMC44NSk7XG4gICAgdGhpcy50aW1lbGluZUdmeC5saW5lQmV0d2VlbigxNDAsIHRoaXMuZmxvb3JZICsgMTgsIHByb2dyZXNzRW5kWCwgdGhpcy5mbG9vclkgKyAxOCk7XG5cbiAgICAvLyBEYXNoZWQgc3Rvcnlib29rIHN0aXRjaCBsaW5lXG4gICAgdGhpcy50aW1lbGluZUdmeC5saW5lU3R5bGUoMiwgMHhmZmY4ZWUsIDAuODUpO1xuICAgIGZvciAobGV0IHggPSAxNjA7IHggPCBXT1JMRF9XSURUSCAtIDE2MDsgeCArPSAyNikge1xuICAgICAgdGhpcy50aW1lbGluZUdmeC5saW5lQmV0d2Vlbih4LCB0aGlzLmZsb29yWSArIDE4LCB4ICsgMTIsIHRoaXMuZmxvb3JZICsgMTgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzeW5jUHJvZ3Jlc3MoXG4gICAgY29tcGxldGVkSWRzOiBzdHJpbmdbXSxcbiAgICB1bmxvY2tlZFBoYXNlOiBQaGFzZUlkLFxuICAgIGluU3dlZXRTcG90OiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmNvbXBsZXRlZFNldCA9IG5ldyBTZXQoY29tcGxldGVkSWRzKTtcbiAgICB0aGlzLnVubG9ja2VkUGhhc2UgPSB1bmxvY2tlZFBoYXNlO1xuICAgIHRoaXMuaW5Td2VldFNwb3QgPSBpblN3ZWV0U3BvdDtcblxuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJ1YmJsZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGRvbmUgPSB0aGlzLmNvbXBsZXRlZFNldC5oYXMoYi5taWxlc3RvbmUuaWQpO1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSBiLm1pbGVzdG9uZS5waGFzZUlkIDw9IHRoaXMudW5sb2NrZWRQaGFzZTtcbiAgICAgIGIuY29tcGxldGVkID0gZG9uZTtcbiAgICAgIGIudW5sb2NrZWQgPSB1bmxvY2tlZDtcblxuICAgICAgY29uc3QgYm9yZGVyQ29sb3IgPVxuICAgICAgICBiLm1pbGVzdG9uZS5sYW5ndWFnZVRhZyA9PT0gJ0VOJ1xuICAgICAgICAgID8gMHhkOTZiNDNcbiAgICAgICAgICA6IGIubWlsZXN0b25lLmxhbmd1YWdlVGFnID09PSAnRVMnXG4gICAgICAgICAgICA/IDB4NGE5MGI4XG4gICAgICAgICAgICA6IDB4NWI4YzZhO1xuXG4gICAgICB0aGlzLmRyYXdCdWJibGVTaGFwZShiLmJnLCBib3JkZXJDb2xvciwgZG9uZSk7XG4gICAgICBiLmxhYmVsLnNldFRleHQoZG9uZSA/IGBcdTI3MTMgJHtiLm1pbGVzdG9uZS5zaG9ydExhYmVsfWAgOiBiLm1pbGVzdG9uZS5zaG9ydExhYmVsKTtcbiAgICAgIGIubGFiZWwuc2V0Q29sb3IoZG9uZSA/ICcjNDE2ZDRmJyA6ICcjM2MyYTFlJyk7XG4gICAgICBiLmNvbnRhaW5lci5zZXRBbHBoYSh1bmxvY2tlZCA/IDEgOiAwLjQyKTtcbiAgICAgIGIud2F2ZTEuc2V0VmlzaWJsZSh1bmxvY2tlZCAmJiAhZG9uZSk7XG4gICAgICBiLndhdmUyLnNldFZpc2libGUodW5sb2NrZWQgJiYgIWRvbmUpO1xuXG4gICAgICBjb25zdCBub2RlID0gdGhpcy5taWxlc3RvbmVOb2Rlcy5nZXQoYi5taWxlc3RvbmUuaWQpO1xuICAgICAgaWYgKG5vZGUpIHtcbiAgICAgICAgY29uc3QgY2lyY2xlID0gbm9kZS5nZXRBdCgwKSBhcyBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICAgICAgICBjb25zdCBzdGFyID0gbm9kZS5nZXRBdCgxKSBhcyBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgICAgICAgaWYgKGRvbmUpIHtcbiAgICAgICAgICBjaXJjbGUuc2V0RmlsbFN0eWxlKDB4ZjViOTQyLCAxKTtcbiAgICAgICAgICBjaXJjbGUuc2V0U3Ryb2tlU3R5bGUoMywgMHg1YTNlMmIsIDEpO1xuICAgICAgICAgIHN0YXIuc2V0VGV4dCgnXHUyNjA1Jyk7XG4gICAgICAgICAgc3Rhci5zZXRDb2xvcignIzNjMmExZScpO1xuICAgICAgICB9IGVsc2UgaWYgKHVubG9ja2VkKSB7XG4gICAgICAgICAgY2lyY2xlLnNldEZpbGxTdHlsZSgweGZmZjhlZSwgMSk7XG4gICAgICAgICAgY2lyY2xlLnNldFN0cm9rZVN0eWxlKDMsIGJvcmRlckNvbG9yLCAxKTtcbiAgICAgICAgICBzdGFyLnNldFRleHQoJ1x1MjAyMicpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNpcmNsZS5zZXRGaWxsU3R5bGUoMHhlOGQ5YzUsIDEpO1xuICAgICAgICAgIGNpcmNsZS5zZXRTdHJva2VTdHlsZSgyLCAweDljODI2YiwgMSk7XG4gICAgICAgICAgc3Rhci5zZXRUZXh0KCcnKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERpbSBsb2NrZWQgY2hpbGRyZW4gZ2VudGx5IHNvIHRoZSBhY3RpdmUgcGhhc2UgcG9wcyBjbGVhcmx5XG4gICAgZm9yIChjb25zdCBbcGhhc2VJZCwgY3ZdIG9mIHRoaXMuY2hpbGRWaXN1YWxzLmVudHJpZXMoKSkge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSBwaGFzZUlkIDw9IHRoaXMudW5sb2NrZWRQaGFzZTtcbiAgICAgIGN2LnNwcml0ZS5zZXRBbHBoYSh1bmxvY2tlZCA/IDEgOiAwLjYyKTtcbiAgICAgIGN2LnBsYXF1ZS5zZXRBbHBoYSh1bmxvY2tlZCA/IDEgOiAwLjY4KTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdUaW1lbGluZVBhdGgoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQbGF5aW5nKHBsYXlpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzUGxheWluZyA9IHBsYXlpbmc7XG4gIH1cblxuICBwdWJsaWMgc2V0TW9kYWxPcGVuKG9wZW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsT3BlbiA9IG9wZW47XG4gICAgaWYgKG9wZW4pIHtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBmb2N1c1BoYXNlKHBoYXNlSWQ6IFBoYXNlSWQsIGFuaW1hdGUgPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3QgcGhhc2UgPSBQSEFTRVMuZmluZCgocCkgPT4gcC5pZCA9PT0gcGhhc2VJZCk7XG4gICAgaWYgKCFwaGFzZSkgcmV0dXJuO1xuICAgIHRoaXMuY3VycmVudFBoYXNlID0gcGhhc2VJZDtcblxuICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcy5tYWluO1xuICAgIGNvbnN0IHpvb20gPSBjYW0uem9vbSB8fCAxO1xuICAgIGNvbnN0IHZpc2libGVXID0gdGhpcy5zY2FsZS53aWR0aCAvIHpvb207XG4gICAgY29uc3QgbWF4U2Nyb2xsID0gTWF0aC5tYXgoMCwgV09STERfV0lEVEggLSB2aXNpYmxlVyk7XG4gICAgY29uc3QgdGFyZ2V0WCA9IFBoYXNlci5NYXRoLkNsYW1wKHBoYXNlLndvcmxkWCAtIHZpc2libGVXICogMC41LCAwLCBtYXhTY3JvbGwpO1xuXG4gICAgaWYgKHRoaXMuY2FtVHdlZW4pIHtcbiAgICAgIHRoaXMuY2FtVHdlZW4uc3RvcCgpO1xuICAgICAgdGhpcy5jYW1Ud2VlbiA9IHVuZGVmaW5lZDtcbiAgICB9XG5cbiAgICBpZiAoYW5pbWF0ZSkge1xuICAgICAgdGhpcy5jYW1Ud2VlbiA9IHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGNhbSxcbiAgICAgICAgc2Nyb2xsWDogdGFyZ2V0WCxcbiAgICAgICAgZHVyYXRpb246IDYyMCxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VJbk91dCcsXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgY2FtLnNjcm9sbFggPSB0YXJnZXRYO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwYW5CeShkZWx0YVg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcy5tYWluO1xuICAgIGNvbnN0IHpvb20gPSBjYW0uem9vbSB8fCAxO1xuICAgIGNvbnN0IG1heFNjcm9sbCA9IE1hdGgubWF4KDAsIFdPUkxEX1dJRFRIIC0gdGhpcy5zY2FsZS53aWR0aCAvIHpvb20pO1xuICAgIGNhbS5zY3JvbGxYID0gUGhhc2VyLk1hdGguQ2xhbXAoY2FtLnNjcm9sbFggKyBkZWx0YVgsIDAsIG1heFNjcm9sbCk7XG4gICAgdGhpcy5zeW5jQWN0aXZlUGhhc2VGcm9tQ2FtZXJhKCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0Q2FtZXJhWCgpOiBudW1iZXIge1xuICAgIHJldHVybiBNYXRoLnJvdW5kKHRoaXMuY2FtZXJhcy5tYWluPy5zY3JvbGxYID8/IDApO1xuICB9XG5cbiAgcHVibGljIGNlbGVicmF0ZUFjdGl2aXR5KGNvbG9ySGV4ID0gMHg1YjhjNmEpOiB2b2lkIHtcbiAgICBjb25zdCBjdiA9IHRoaXMuY2hpbGRWaXN1YWxzLmdldCh0aGlzLmN1cnJlbnRQaGFzZSk7XG4gICAgaWYgKCFjdikgcmV0dXJuO1xuICAgIHRoaXMuYm91bmNlQ2hpbGQodGhpcy5jdXJyZW50UGhhc2UpO1xuICAgIHRoaXMucGxheUJ1YmJsZVBvcEZ4KGN2LnNwcml0ZS54LCBjdi5zcHJpdGUueSAtIDEyMCwgY29sb3JIZXgpO1xuICB9XG5cbiAgcHVibGljIGJvdW5jZUNoaWxkKHBoYXNlSWQ6IFBoYXNlSWQpOiB2b2lkIHtcbiAgICBjb25zdCBjdiA9IHRoaXMuY2hpbGRWaXN1YWxzLmdldChwaGFzZUlkKTtcbiAgICBpZiAoIWN2KSByZXR1cm47XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKGN2LnNwcml0ZSk7XG4gICAgY3Yuc3ByaXRlLnNldFNjYWxlKGN2LmJhc2VTY2FsZSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGN2LnNwcml0ZSxcbiAgICAgIHNjYWxlWDogY3YuYmFzZVNjYWxlICogMS4wNyxcbiAgICAgIHNjYWxlWTogY3YuYmFzZVNjYWxlICogMC45MyxcbiAgICAgIGR1cmF0aW9uOiA5MCxcbiAgICAgIHlveW86IHRydWUsXG4gICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBjdi5zcHJpdGUsXG4gICAgICAgICAgeTogY3YuYmFzZVkgLSAxNixcbiAgICAgICAgICBkdXJhdGlvbjogMTQwLFxuICAgICAgICAgIHlveW86IHRydWUsXG4gICAgICAgICAgZWFzZTogJ1NpbmUuZWFzZU91dCcsXG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QnViYmxlUG9wRngoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBFeHBhbmRpbmcgc291bmQtd2F2ZSByaW5nXG4gICAgY29uc3QgcmluZyA9IHRoaXMuYWRkLmNpcmNsZSh4LCB5LCAyNCwgY29sb3IsIDApLnNldFN0cm9rZVN0eWxlKDQsIGNvbG9yLCAwLjkpLnNldERlcHRoKDMwKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogcmluZyxcbiAgICAgIHNjYWxlOiAyLjYsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA0MjAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiByaW5nLmRlc3Ryb3koKSxcbiAgICB9KTtcblxuICAgIC8vIENoZWVyZnVsIHBvcHBpbmcgZHJvcGxldHNcbiAgICBjb25zdCBwYWxldHRlID0gW2NvbG9yLCAweGY1Yjk0MiwgMHhmZmY4ZWUsIDB4ZDk2YjQzLCAweDViOGM2YV07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gMTAgKyBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTAuMiwgMC4yKTtcbiAgICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5CZXR3ZWVuKDM2LCA4Nik7XG4gICAgICBjb25zdCBkb3QgPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKHgsIHksIFBoYXNlci5NYXRoLkZsb2F0QmV0d2Vlbig0LCA3LjUpLCBwYWxldHRlW2kgJSBwYWxldHRlLmxlbmd0aF0sIDAuOTUpXG4gICAgICAgIC5zZXREZXB0aCgzMSk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBkb3QsXG4gICAgICAgIHg6IHggKyBNYXRoLmNvcyhhbmdsZSkgKiBkaXN0LFxuICAgICAgICB5OiB5ICsgTWF0aC5zaW4oYW5nbGUpICogZGlzdCAtIDE0LFxuICAgICAgICBzY2FsZTogMC4yLFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgZHVyYXRpb246IFBoYXNlci5NYXRoLkJldHdlZW4oMzQwLCA1NDApLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gZG90LmRlc3Ryb3koKSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3luY0FjdGl2ZVBoYXNlRnJvbUNhbWVyYSgpOiB2b2lkIHtcbiAgICBjb25zdCBjYW0gPSB0aGlzLmNhbWVyYXMubWFpbjtcbiAgICBjb25zdCB6b29tID0gY2FtLnpvb20gfHwgMTtcbiAgICBjb25zdCBjZW50ZXJYID0gY2FtLnNjcm9sbFggKyAodGhpcy5zY2FsZS53aWR0aCAvIHpvb20pICogMC41O1xuICAgIGxldCBjbG9zZXN0OiBQaGFzZUlkID0gMTtcbiAgICBsZXQgYmVzdERpc3QgPSBJbmZpbml0eTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgUEhBU0VTKSB7XG4gICAgICBjb25zdCBkID0gTWF0aC5hYnMocC53b3JsZFggLSBjZW50ZXJYKTtcbiAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBjbG9zZXN0ID0gcC5pZDtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGNsb3Nlc3QgIT09IHRoaXMuY3VycmVudFBoYXNlKSB7XG4gICAgICB0aGlzLmN1cnJlbnRQaGFzZSA9IGNsb3Nlc3Q7XG4gICAgICB0aGlzLmJ1cz8uZW1pdCgncGhhc2U6dmlld2VkJywgY2xvc2VzdCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGxheW91dFNjZW5lKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmNhbWVyYXM/Lm1haW4gfHwgIXRoaXMuYmdUaWxlKSByZXR1cm47XG4gICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzLm1haW47XG5cbiAgICAvLyBGaXQgdGhlIHZlcnRpY2FsIDcyMCB3b3JsZCBjbGVhbmx5IGVkZ2UtdG8tZWRnZSBvbiBkZXNrdG9wLCBsYW5kc2NhcGUgcGhvbmVzLCBhbmQgcG9ydHJhaXQgcGhvbmVzXG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGhlaWdodCA+IHdpZHRoO1xuICAgIGNvbnN0IGJhc2Vab29tID0gaXNQb3J0cmFpdFxuICAgICAgPyBQaGFzZXIuTWF0aC5DbGFtcChoZWlnaHQgLyB0aGlzLndvcmxkSGVpZ2h0LCAwLjg1LCAxLjM1KVxuICAgICAgOiBQaGFzZXIuTWF0aC5DbGFtcChoZWlnaHQgLyB0aGlzLndvcmxkSGVpZ2h0LCAwLjU1LCAxLjM1KTtcblxuICAgIGNhbS5zZXRab29tKGJhc2Vab29tKTtcbiAgICBjYW0uc2V0Qm91bmRzKDAsIDAsIFdPUkxEX1dJRFRILCB0aGlzLndvcmxkSGVpZ2h0KTtcblxuICAgIGNvbnN0IHZpc2libGVIID0gaGVpZ2h0IC8gYmFzZVpvb207XG4gICAgY2FtLnNjcm9sbFkgPSBNYXRoLm1heCgwLCAodGhpcy53b3JsZEhlaWdodCAtIHZpc2libGVIKSAqIDAuNSk7XG5cbiAgICAvLyBTY2FsZSBiYWNrZ3JvdW5kIHRpbGUgdG8gY292ZXIgdmVydGljYWwgd29ybGQgaGVpZ2h0IGNsZWFubHlcbiAgICBjb25zdCBiZ1RleCA9IHRoaXMudGV4dHVyZXMuZ2V0KCdudXJzZXJ5X2JnJykuZ2V0U291cmNlSW1hZ2UoKTtcbiAgICBjb25zdCBiZ1NjYWxlID0gdGhpcy53b3JsZEhlaWdodCAvIChiZ1RleD8uaGVpZ2h0IHx8IDEwMjQpO1xuICAgIHRoaXMuYmdUaWxlLnNldFRpbGVTY2FsZShiZ1NjYWxlLCBiZ1NjYWxlKTtcbiAgICB0aGlzLmJnVGlsZS5zZXRTaXplKFdPUkxEX1dJRFRIICsgNjAwLCB0aGlzLndvcmxkSGVpZ2h0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdFNlY29uZHM7XG5cbiAgICAvLyBHZW50bGUgaWRsZSBicmVhdGhpbmcgZm9yIGNoaWxkcmVuXG4gICAgZm9yIChjb25zdCBjdiBvZiB0aGlzLmNoaWxkVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgY29uc3Qgd2F2ZSA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMSArIGN2LnBoYXNlLmlkICogMS4zKTtcbiAgICAgIGN2LnNwcml0ZS5zY2FsZVkgPSBjdi5iYXNlU2NhbGUgKiAoMSArIHdhdmUgKiAwLjAxNCk7XG4gICAgICBjdi5zcHJpdGUuc2NhbGVYID0gY3YuYmFzZVNjYWxlICogKDEgLSB3YXZlICogMC4wMDgpO1xuICAgIH1cblxuICAgIC8vIEZsb2F0aW5nIHNwZWVjaCBidWJibGVzICYgcHVsc2luZyBzb3VuZCB3YXZlc1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJ1YmJsZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGJvYiA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMiArIGIucGhhc2VPZmZzZXQpICogNztcbiAgICAgIGIuY29udGFpbmVyLnkgPSBiLmJhc2VZICsgYm9iO1xuXG4gICAgICBpZiAoYi51bmxvY2tlZCAmJiAhYi5jb21wbGV0ZWQpIHtcbiAgICAgICAgY29uc3QgcHVsc2UxID0gKHRoaXMuZWxhcHNlZCAqIDAuODUgKyBiLnBoYXNlT2Zmc2V0ICogMC4zKSAlIDE7XG4gICAgICAgIGNvbnN0IHB1bHNlMiA9IChwdWxzZTEgKyAwLjUpICUgMTtcbiAgICAgICAgYi53YXZlMS5zZXRTY2FsZSgwLjc1ICsgcHVsc2UxICogMC44NSk7XG4gICAgICAgIGIud2F2ZTEuc2V0QWxwaGEoKDEgLSBwdWxzZTEpICogKHRoaXMuaW5Td2VldFNwb3QgPyAwLjY1IDogMC40MikpO1xuICAgICAgICBiLndhdmUyLnNldFNjYWxlKDAuNzUgKyBwdWxzZTIgKiAwLjg1KTtcbiAgICAgICAgYi53YXZlMi5zZXRBbHBoYSgoMSAtIHB1bHNlMikgKiAodGhpcy5pblN3ZWV0U3BvdCA/IDAuNSA6IDAuMykpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERyaWZ0aW5nIHN1bmxpdCBtb3Rlc1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmR1c3RNb3Rlcykge1xuICAgICAgbS5kb3QueCArPSBtLnNwZWVkWCAqIGR0U2Vjb25kcztcbiAgICAgIG0uZG90LnkgKz0gbS5zcGVlZFkgKiBkdFNlY29uZHM7XG4gICAgICBtLmRvdC5hbHBoYSA9IDAuMjUgKyAwLjI4ICogKDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuOCArIG0uYWxwaGFQaGFzZSkpO1xuICAgICAgaWYgKG0uZG90LnggPiBXT1JMRF9XSURUSCAtIDIwKSBtLmRvdC54ID0gMjA7XG4gICAgICBpZiAobS5kb3QueSA8IDUwKSBtLmRvdC55ID0gdGhpcy5mbG9vclkgLSA5MDtcbiAgICAgIGlmIChtLmRvdC55ID4gdGhpcy5mbG9vclkgLSA3MCkgbS5kb3QueSA9IDYwO1xuICAgIH1cblxuICAgIC8vIFNtb290aCBrZXlib2FyZCBwYW5uaW5nIGR1cmluZyBnYW1lcGxheVxuICAgIGlmICh0aGlzLmlzUGxheWluZyAmJiAhdGhpcy5tb2RhbE9wZW4pIHtcbiAgICAgIGNvbnN0IHBhblNwZWVkID0gNTIwICogZHRTZWNvbmRzO1xuICAgICAgaWYgKHRoaXMuY3Vyc29ycz8ubGVmdC5pc0Rvd24gfHwgdGhpcy5rZXlBPy5pc0Rvd24pIHtcbiAgICAgICAgdGhpcy5wYW5CeSgtcGFuU3BlZWQpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmN1cnNvcnM/LnJpZ2h0LmlzRG93biB8fCB0aGlzLmtleUQ/LmlzRG93bikge1xuICAgICAgICB0aGlzLnBhbkJ5KHBhblNwZWVkKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKCF0aGlzLmlzUGxheWluZykge1xuICAgICAgLy8gR2VudGxlIGF0bW9zcGhlcmljIHNob3djYXNlIHBhbiBvbiBUaXRsZSBzY3JlZW5cbiAgICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcy5tYWluO1xuICAgICAgY29uc3Qgem9vbSA9IGNhbS56b29tIHx8IDE7XG4gICAgICBjb25zdCBtYXhTY3JvbGwgPSBNYXRoLm1heCgwLCBXT1JMRF9XSURUSCAtIHRoaXMuc2NhbGUud2lkdGggLyB6b29tKTtcbiAgICAgIGNhbS5zY3JvbGxYID0gKDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDAuMTIgLSBNYXRoLlBJIC8gMikpICogTWF0aC5taW4obWF4U2Nyb2xsLCA5NTApO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7XG4gIEFMTF9NSUxFU1RPTkVTLFxuICBFWFBPU1VSRV9BQ1RJVklUSUVTLFxuICBpc0JhbGFuY2VJblN3ZWV0U3BvdCxcbiAgTUlMRVNUT05FX0JZX0lELFxuICBQSEFTRVMsXG59IGZyb20gJy4uL2RhdGEvY3VycmljdWx1bSc7XG5pbXBvcnQge1xuICBFeHBvc3VyZUFjdGl2aXR5LFxuICBGaWVsZExvZ0VudHJ5LFxuICBHYW1lU2F2ZURhdGEsXG4gIFBoYXNlRGVmaW5pdGlvbixcbiAgUGhhc2VJZCxcbiAgU3BlZWNoTWlsZXN0b25lLFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5cbmNvbnN0IFRVVE9SSUFMX1NURVBTID0gW1xuICB7XG4gICAgdGFnOiAnV2VsY29tZSwgUHN5Y2hvbGluZ3Vpc3QhICgxLzMpJyxcbiAgICB0aXRsZTogJ0ZvbGxvdyBNYXlhIGZyb20gNiBNb250aHMgdG8gNiBZZWFycycsXG4gICAgYm9keTogJ1Njcm9sbCBvciBkcmFnIGFjcm9zcyB0aGlzIGNvenkgYmlsaW5ndWFsIGhvbWUgdG8gd2F0Y2ggTWF5YSBncm93IHRocm91Z2ggNCByZWFsLXdvcmxkIGxhbmd1YWdlIHN0YWdlc1x1MjAxNGZyb20gaW5mYW50IGJhYmJsaW5nIHRvIGZsdWVudCBiaWxpbmd1YWwgZXhlY3V0aXZlIGNvbnRyb2whJyxcbiAgICB0aXA6ICdVc2UgdGhlIHRpbWVsaW5lIGJ1dHRvbnMsIGRyYWcgdGhlIHJvb20sIG9yIHByZXNzIExlZnQvUmlnaHQgYXJyb3cga2V5cyB0byBwYW4uJyxcbiAgfSxcbiAge1xuICAgIHRhZzogJ1BvcCAmIEFuYWx5emUgU3BlZWNoIEJ1YmJsZXMgKDIvMyknLFxuICAgIHRpdGxlOiAnU3BvdCBFbWVyZ2VudCBHcmFtbWFyIFJ1bGVzJyxcbiAgICBib2R5OiAnVGFwIGFueSBmbG9hdGluZyBzb3VuZC13YXZlIHNwZWVjaCBidWJibGUgdG8gaW5zcGVjdCB3aGF0IE1heWEgc2FpZFx1MjAxNGxpa2UgXCJJIGdvZWQgdG8gdGhlIHBhcmshXCIgTWF0Y2ggZWFjaCB1dHRlcmFuY2UgdG8gaXRzIGxpbmd1aXN0aWMgcnVsZSB0byBlYXJuIEluc2lnaHQgUG9pbnRzIGFuZCB1bmxvY2sgSG9tZSBUaXBzLicsXG4gICAgdGlwOiAnRG9uXHUyMDE5dCB3b3JyeSBhYm91dCBtaXN0YWtlczogeW91XHUyMDE5bGwgZ2V0IGEgZnJpZW5kbHkgaGludCBzbyB5b3UgY2FuIGxlYXJuIGV2ZXJ5IGNvbmNlcHQhJyxcbiAgfSxcbiAge1xuICAgIHRhZzogJ0JhbGFuY2UgVHdvIExhbmd1YWdlcyAoMy8zKScsXG4gICAgdGl0bGU6ICdVbmxvY2sgQmlsaW5ndWFsIEV4ZWN1dGl2ZSBDb250cm9sJyxcbiAgICBib2R5OiAnV2F0Y2ggdGhlIER1YWwtTGFuZ3VhZ2UgRXhwb3N1cmUgYmFyIGF0IHRoZSB0b3AuIFVzZSBTdG9yeXRpbWUgKEVOKSwgQ3VlbnRvIChFUyksIEJpbGluZ3VhbCBTb25nLCBhbmQgRmFtaWx5IERpbm5lciBhdCB0aGUgYm90dG9tIHRvIGtlZXAgRU4gJiBFUyBpbiB0aGUgZ3JlZW4gU3dlZXQgU3BvdCAoNDAlXHUyMDEzNjAlKSBmb3IgYSArNTAlIEluc2lnaHQgQm9udXMhJyxcbiAgICB0aXA6ICdSZWFkeT8gTGV0XHUyMDE5cyBtZWV0IDktbW9udGgtb2xkIE1heWEgaW4gUGhhc2UgMSEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHJlYWRvbmx5IGJ1czogRXZlbnRFbWl0dGVyO1xuICBwcml2YXRlIHJlYWRvbmx5IGF1ZGlvOiBHYW1lQXVkaW87XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db250aW51ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVCZXN0U2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHVpUm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGhhc2VQaWxsc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlblBjdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlc1BjdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBleHBvc3VyZVN0YXR1c0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBleHBvc3VyZU1hcmtlckVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRNaWxlc3RvbmVzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxvZ0JhZGdlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkZpZWxkTG9nOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5IZWxwOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0b2FzdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEJhY2tkcm9wOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbENhcmQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdG9hc3RUaW1lcj86IG51bWJlcjtcbiAgcHJpdmF0ZSBhY3RpdmVNb2RhbFR5cGU6ICdub25lJyB8ICd0dXRvcmlhbCcgfCAnd2l6YXJkJyB8ICdtaWxlc3RvbmUnIHwgJ2xvZycgfCAnc3VtbWFyeScgPSAnbm9uZSc7XG4gIHByaXZhdGUgdHV0b3JpYWxJbmRleCA9IDA7XG4gIHByaXZhdGUgZ2FtZXBsYXlWaXNpYmxlID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoYnVzOiBFdmVudEVtaXR0ZXIsIGF1ZGlvOiBHYW1lQXVkaW8pIHtcbiAgICB0aGlzLmJ1cyA9IGJ1cztcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMuYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5Db250aW51ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29udGludWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRpdGxlQmVzdFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3Qtc2NvcmUnKSE7XG4gICAgdGhpcy51aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpITtcbiAgICB0aGlzLnBoYXNlUGlsbHNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaGFzZS1waWxscycpITtcbiAgICB0aGlzLmVuUGN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW4tcGN0JykhO1xuICAgIHRoaXMuZXNQY3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlcy1wY3QnKSE7XG4gICAgdGhpcy5leHBvc3VyZVN0YXR1c0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2V4cG9zdXJlLXN0YXR1cycpITtcbiAgICB0aGlzLmV4cG9zdXJlTWFya2VyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXhwb3N1cmUtbWFya2VyJykhO1xuICAgIHRoaXMuaHVkU2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gICAgdGhpcy5odWRNaWxlc3RvbmVzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW1pbGVzdG9uZXMnKSE7XG4gICAgdGhpcy5sb2dCYWRnZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvZy1iYWRnZScpITtcbiAgICB0aGlzLmJ0bkZpZWxkTG9nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1maWVsZC1sb2cnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkhlbHAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlbHAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRvYXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QtYmFubmVyJykhO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1iYWNrZHJvcCcpITtcbiAgICB0aGlzLm1vZGFsQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1jYXJkJykhO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsaXAoKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOnN0YXJ0LW5ldycpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsaXAoKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOmNvbnRpbnVlJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkZpZWxkTG9nLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5RmxpcCgpO1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6b3Blbi1sb2cnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuSGVscC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsaXAoKTtcbiAgICAgIHRoaXMuc2hvd1R1dG9yaWFsKDApO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1hY3Rpdml0eV0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBjb25zdCBpZCA9IGJ0bi5kYXRhc2V0LmFjdGl2aXR5IGFzIEV4cG9zdXJlQWN0aXZpdHlbJ2lkJ107XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOmFjdGl2aXR5JywgaWQpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhbi1sZWZ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6cGFuJywgLTM0MCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhbi1yaWdodCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOnBhbicsIDM0MCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzdXBwb3J0IGZvciBtb2RhbHMgJiBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5hY3RpdmVNb2RhbFR5cGUgIT09ICdub25lJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnICYmICh0aGlzLmFjdGl2ZU1vZGFsVHlwZSA9PT0gJ2xvZycgfHwgdGhpcy5hY3RpdmVNb2RhbFR5cGUgPT09ICdtaWxlc3RvbmUnKSkge1xuICAgICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICB9IGVsc2UgaWYgKChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSAmJiB0aGlzLmFjdGl2ZU1vZGFsVHlwZSA9PT0gJ3R1dG9yaWFsJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBjb25zdCBuZXh0QnRuID0gdGhpcy5tb2RhbENhcmQucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXByaW1hcnktYWN0aW9uXScpO1xuICAgICAgICAgIG5leHRCdG4/LmNsaWNrKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpICYmIHRoaXMuYWN0aXZlTW9kYWxUeXBlID09PSAnd2l6YXJkJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVRpdGxlU2NyZWVuKGhhc1NhdmU6IGJvb2xlYW4sIGhpZ2hTY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5idG5Db250aW51ZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaGFzU2F2ZSk7XG4gICAgaWYgKGhpZ2hTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0U2NvcmUudGV4dENvbnRlbnQgPSBgQmVzdCBQc3ljaG9saW5ndWlzdCBJbnNpZ2h0OiAke2hpZ2hTY29yZX1gO1xuICAgICAgdGhpcy50aXRsZUJlc3RTY29yZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aXRsZUJlc3RTY29yZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMuZ2FtZXBsYXlWaXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5jbG9zZU1vZGFsKHRydWUpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dHYW1lcGxheSgpOiB2b2lkIHtcbiAgICB0aGlzLmdhbWVwbGF5VmlzaWJsZSA9IHRydWU7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWxUeXBlID09PSAnbm9uZScpIHtcbiAgICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Nb2RhbEJhY2tkcm9wKCk6IHZvaWQge1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCd1aTptb2RhbC1vcGVuZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJIdWQoc2F2ZTogR2FtZVNhdmVEYXRhLCB2aWV3ZWRQaGFzZTogUGhhc2VJZCk6IHZvaWQge1xuICAgIC8vIFBoYXNlIHBpbGxzXG4gICAgdGhpcy5waGFzZVBpbGxzRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBwIG9mIFBIQVNFUykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjb25zdCBwaGFzZURvbmUgPSBwLm1pbGVzdG9uZXMuZXZlcnkoKG0pID0+IHNhdmUuY29tcGxldGVkTWlsZXN0b25lcy5pbmNsdWRlcyhtLmlkKSk7XG4gICAgICBjb25zdCBsb2NrZWQgPSBwLmlkID4gc2F2ZS51bmxvY2tlZFBoYXNlO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdwaGFzZS1waWxsJztcbiAgICAgIGlmIChwaGFzZURvbmUpIGJ0bi5jbGFzc0xpc3QuYWRkKCdkb25lJyk7XG4gICAgICBlbHNlIGlmIChwLmlkID09PSB2aWV3ZWRQaGFzZSkgYnRuLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgaWYgKGxvY2tlZCkgYnRuLmNsYXNzTGlzdC5hZGQoJ2xvY2tlZCcpO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gcGhhc2VEb25lID8gYFx1MjcxMyAke3Auc2hvcnRBZ2V9YCA6IHAuc2hvcnRBZ2U7XG4gICAgICBidG4udGl0bGUgPSBgJHtwLnRpdGxlfSAoJHtwLnNob3J0QWdlfSlgO1xuICAgICAgYnRuLmRpc2FibGVkID0gbG9ja2VkO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUZsaXAoKTtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgndWk6Zm9jdXMtcGhhc2UnLCBwLmlkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5waGFzZVBpbGxzRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG5cbiAgICAvLyBEdWFsLUxhbmd1YWdlIEV4cG9zdXJlIG1ldGVyXG4gICAgY29uc3QgZXNQY3QgPSBNYXRoLnJvdW5kKHNhdmUuZXhwb3N1cmVCYWxhbmNlKTtcbiAgICBjb25zdCBlblBjdCA9IDEwMCAtIGVzUGN0O1xuICAgIGNvbnN0IGJhbGFuY2VkID0gaXNCYWxhbmNlSW5Td2VldFNwb3Qoc2F2ZS5leHBvc3VyZUJhbGFuY2UpO1xuXG4gICAgdGhpcy5lblBjdEVsLnRleHRDb250ZW50ID0gYCR7ZW5QY3R9JWA7XG4gICAgdGhpcy5lc1BjdEVsLnRleHRDb250ZW50ID0gYCR7ZXNQY3R9JWA7XG4gICAgdGhpcy5leHBvc3VyZU1hcmtlckVsLnN0eWxlLmxlZnQgPSBgJHtlc1BjdH0lYDtcblxuICAgIGlmIChiYWxhbmNlZCkge1xuICAgICAgdGhpcy5leHBvc3VyZVN0YXR1c0VsLnRleHRDb250ZW50ID0gJ1N3ZWV0IFNwb3QgKzUwJSc7XG4gICAgICB0aGlzLmV4cG9zdXJlU3RhdHVzRWwuY2xhc3NOYW1lID0gJ2V4cG9zdXJlLXN0YXR1cyBiYWxhbmNlZCc7XG4gICAgfSBlbHNlIGlmIChlblBjdCA+IDYwKSB7XG4gICAgICB0aGlzLmV4cG9zdXJlU3RhdHVzRWwudGV4dENvbnRlbnQgPSAnQWRkIEVzcGFcdTAwRjFvbCEnO1xuICAgICAgdGhpcy5leHBvc3VyZVN0YXR1c0VsLmNsYXNzTmFtZSA9ICdleHBvc3VyZS1zdGF0dXMgZHJpZnRpbmcnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmV4cG9zdXJlU3RhdHVzRWwudGV4dENvbnRlbnQgPSAnQWRkIEVuZ2xpc2ghJztcbiAgICAgIHRoaXMuZXhwb3N1cmVTdGF0dXNFbC5jbGFzc05hbWUgPSAnZXhwb3N1cmUtc3RhdHVzIGRyaWZ0aW5nJztcbiAgICB9XG5cbiAgICB0aGlzLmh1ZFNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcoc2F2ZS5zY29yZSk7XG4gICAgdGhpcy5odWRNaWxlc3RvbmVzRWwudGV4dENvbnRlbnQgPSBgJHtzYXZlLmNvbXBsZXRlZE1pbGVzdG9uZXMubGVuZ3RofS8ke0FMTF9NSUxFU1RPTkVTLmxlbmd0aH1gO1xuICAgIHRoaXMubG9nQmFkZ2VFbC50ZXh0Q29udGVudCA9IFN0cmluZyhzYXZlLmNvbXBsZXRlZE1pbGVzdG9uZXMubGVuZ3RoKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCBkdXJhdGlvbk1zID0gMjgwMCk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RFbC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIpIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwdWJsaWMgaXNNb2RhbE9wZW4oKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYWN0aXZlTW9kYWxUeXBlICE9PSAnbm9uZSc7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VNb2RhbChzaWxlbnQgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlTW9kYWxUeXBlID0gJ25vbmUnO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSAnJztcbiAgICBpZiAodGhpcy5nYW1lcGxheVZpc2libGUpIHtcbiAgICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cbiAgICBpZiAoIXNpbGVudCkge1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6bW9kYWwtY2xvc2VkJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNob3dUdXRvcmlhbChzdGVwSW5kZXggPSAwKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVNb2RhbFR5cGUgPSAndHV0b3JpYWwnO1xuICAgIHRoaXMudHV0b3JpYWxJbmRleCA9IHN0ZXBJbmRleDtcbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbc3RlcEluZGV4XTtcbiAgICBjb25zdCBpc0xhc3QgPSBzdGVwSW5kZXggPT09IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDE7XG5cbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtdGFnXCI+JHtzdGVwLnRhZ308L2Rpdj5cbiAgICAgIDxoMj4ke3N0ZXAudGl0bGV9PC9oMj5cbiAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPiR7c3RlcC5ib2R5fTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJob21lLXRpcC1ib3hcIj48c3Ryb25nPlF1aWNrIFRpcDo8L3N0cm9uZz4gJHtzdGVwLnRpcH08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgJHtzdGVwSW5kZXggPiAwID8gJzxidXR0b24gaWQ9XCJ0dXQtcHJldlwiIGNsYXNzPVwiYnRuIGJ0bi1jcmVhbSBidG4tc21cIj5CYWNrPC9idXR0b24+JyA6ICc8YnV0dG9uIGlkPVwidHV0LXNraXBcIiBjbGFzcz1cImJ0biBidG4tY3JlYW0gYnRuLXNtXCI+U2tpcDwvYnV0dG9uPid9XG4gICAgICAgIDxidXR0b24gaWQ9XCJ0dXQtbmV4dFwiIGNsYXNzPVwiYnRuXCIgZGF0YS1wcmltYXJ5LWFjdGlvbj1cInRydWVcIj4ke2lzTGFzdCA/IFwiTGV0J3MgRXhwbG9yZSFcIiA6ICdOZXh0IFx1MjE5Mid9PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMub3Blbk1vZGFsQmFja2Ryb3AoKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtc2tpcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsaXAoKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6dHV0b3JpYWwtZmluaXNoZWQnKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtcHJldicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsaXAoKTtcbiAgICAgIHRoaXMuc2hvd1R1dG9yaWFsKHN0ZXBJbmRleCAtIDEpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1uZXh0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5RmxpcCgpO1xuICAgICAgaWYgKGlzTGFzdCkge1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgndWk6dHV0b3JpYWwtZmluaXNoZWQnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2hvd1R1dG9yaWFsKHN0ZXBJbmRleCArIDEpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dQaGFzZVdpemFyZChwaGFzZTogUGhhc2VEZWZpbml0aW9uKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVNb2RhbFR5cGUgPSAnd2l6YXJkJztcbiAgICBjb25zdCBnbG9zc2FyeUh0bWwgPSBwaGFzZS5nbG9zc2FyeVxuICAgICAgLm1hcChcbiAgICAgICAgKGcpID0+IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW1cIj5cbiAgICAgICAgICA8c3Ryb25nPiR7Zy50ZXJtfTo8L3N0cm9uZz4gJHtnLmRlZmluaXRpb259XG4gICAgICAgIDwvZGl2PlxuICAgICAgYCxcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMubW9kYWxDYXJkLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10YWdcIj5OZXcgU3RhZ2UgVW5sb2NrZWQgXHUyMDIyIFBoYXNlICR7cGhhc2UuaWR9ICgke3BoYXNlLnNob3J0QWdlfSk8L2Rpdj5cbiAgICAgIDxoMj4ke3BoYXNlLnRpdGxlfTwvaDI+XG4gICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke3BoYXNlLndpemFyZEludHJvfTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1ncmlkXCI+JHtnbG9zc2FyeUh0bWx9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJ3aXphcmQtZ29cIiBjbGFzcz1cImJ0biBidG4tc2FnZVwiIGRhdGEtcHJpbWFyeS1hY3Rpb249XCJ0cnVlXCI+RXhwbG9yZSAke3BoYXNlLnNob3J0QWdlfSBNaWxlc3RvbmVzPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMub3Blbk1vZGFsQmFja2Ryb3AoKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXphcmQtZ28nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlGbGlwKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93TWlsZXN0b25lQW5hbHl6ZXIoXG4gICAgbWlsZXN0b25lOiBTcGVlY2hNaWxlc3RvbmUsXG4gICAgYWxyZWFkeUNvbXBsZXRlZDogYm9vbGVhbixcbiAgICBpblN3ZWV0U3BvdDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVNb2RhbFR5cGUgPSAnbWlsZXN0b25lJztcbiAgICBjb25zdCBjaG9pY2VzSHRtbCA9IG1pbGVzdG9uZS5jaG9pY2VzXG4gICAgICAubWFwKFxuICAgICAgICAoYykgPT4gYFxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2hvaWNlLWJ0biAke2FscmVhZHlDb21wbGV0ZWQgJiYgYy5pc0NvcnJlY3QgPyAnY29ycmVjdCcgOiAnJ31cIiBkYXRhLWNob2ljZS1pZD1cIiR7Yy5pZH1cIiAke2FscmVhZHlDb21wbGV0ZWQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICR7Yy5sYWJlbH1cbiAgICAgICAgPC9idXR0b24+XG4gICAgICBgLFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3QgYm9udXNQaWxsID0gaW5Td2VldFNwb3RcbiAgICAgID8gJyBcdTIwMjIgPHNwYW4gc3R5bGU9XCJjb2xvcjojNDE2ZDRmXCI+RXhlY3V0aXZlIENvbnRyb2wgQm9udXMgKCs1MCUpIFJlYWR5ITwvc3Bhbj4nXG4gICAgICA6ICcgXHUyMDIyIDxzcGFuIHN0eWxlPVwiY29sb3I6I2I0NTEyZFwiPkJhbGFuY2UgRU4vRVMgZm9yICs1MCUgQm9udXM8L3NwYW4+JztcblxuICAgIHRoaXMubW9kYWxDYXJkLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC10YWdcIj5TcGVlY2ggU2FtcGxlIFx1MjAyMiAke21pbGVzdG9uZS5hZ2VMYWJlbH0gKCR7bWlsZXN0b25lLmxhbmd1YWdlVGFnfSk8L2Rpdj5cbiAgICAgIDxoMj5XaGF0IGlzIE1heWFcdTIwMTlzIGJyYWluIGRvaW5nIGhlcmU/PC9oMj5cbiAgICAgIDxkaXYgY2xhc3M9XCJ1dHRlcmFuY2UtYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ1dHRlcmFuY2UtcXVvdGVcIj4ke21pbGVzdG9uZS51dHRlcmFuY2V9PC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwidXR0ZXJhbmNlLWNvbnRleHRcIj4ke21pbGVzdG9uZS5jb250ZXh0fTwvcD5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMi41cHg7IGNvbG9yOiM2YTUwNDA7IG1hcmdpbi1ib3R0b206OHB4O1wiPlxuICAgICAgICBDaG9vc2UgdGhlIG1hdGNoaW5nIGxpbmd1aXN0aWMgcnVsZSR7Ym9udXNQaWxsfVxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGlkPVwiY2hvaWNlLWxpc3RcIiBjbGFzcz1cImNob2ljZS1saXN0XCI+JHtjaG9pY2VzSHRtbH08L2Rpdj5cbiAgICAgIDxkaXYgaWQ9XCJhbmFseXplci1mZWVkYmFja1wiPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICA8YnV0dG9uIGlkPVwiYW5hbHl6ZXItY2xvc2VcIiBjbGFzcz1cImJ0biBidG4tY3JlYW0gYnRuLXNtXCI+JHthbHJlYWR5Q29tcGxldGVkID8gJ0JhY2sgdG8gVGltZWxpbmUnIDogJ0Nsb3NlJ308L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBjb25zdCBmZWVkYmFja0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FuYWx5emVyLWZlZWRiYWNrJykhO1xuICAgIGNvbnN0IGNsb3NlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FuYWx5emVyLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICBjb25zdCByZW5kZXJTdWNjZXNzID0gKHBvaW50c0Vhcm5lZD86IG51bWJlciwgZ290Qm9udXM/OiBib29sZWFuKSA9PiB7XG4gICAgICBmZWVkYmFja0VsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImZlZWRiYWNrLWJveCBzdWNjZXNzXCI+XG4gICAgICAgICAgPHN0cm9uZz5cdTI3MTMgU3BvdCBvbiEgJHttaWxlc3RvbmUucnVsZU5hbWV9PC9zdHJvbmc+XG4gICAgICAgICAgJHtwb2ludHNFYXJuZWQgPyBgPHNwYW4gc3R5bGU9XCJmbG9hdDpyaWdodDsgZm9udC13ZWlnaHQ6NzAwOyBjb2xvcjojNDE2ZDRmO1wiPiske3BvaW50c0Vhcm5lZH0gSW5zaWdodCR7Z290Qm9udXMgPyAnIChCaWxpbmd1YWwgQm9udXMhKScgOiAnJ308L3NwYW4+YCA6ICcnfVxuICAgICAgICAgIDxwIHN0eWxlPVwibWFyZ2luOjZweCAwIDAgMDtcIj4ke21pbGVzdG9uZS50YWtlYXdheX08L3A+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaG9tZS10aXAtYm94XCI+XG4gICAgICAgICAgPHN0cm9uZz5cdUQ4M0NcdURGRTEgUmVhbC1Xb3JsZCBIb21lIFRpcDo8L3N0cm9uZz4gJHttaWxlc3RvbmUuaG9tZVRpcH1cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgY2xvc2VCdG4udGV4dENvbnRlbnQgPSAnQ29udGludWUgSm91cm5leSc7XG4gICAgICBjbG9zZUJ0bi5jbGFzc05hbWUgPSAnYnRuIGJ0bi1zYWdlJztcbiAgICB9O1xuXG4gICAgaWYgKGFscmVhZHlDb21wbGV0ZWQpIHtcbiAgICAgIHJlbmRlclN1Y2Nlc3MoKTtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsQ2FyZC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmNob2ljZS1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgY2hvaWNlSWQgPSBidG4uZGF0YXNldC5jaG9pY2VJZDtcbiAgICAgICAgY29uc3QgY2hvaWNlID0gbWlsZXN0b25lLmNob2ljZXMuZmluZCgoYykgPT4gYy5pZCA9PT0gY2hvaWNlSWQpO1xuICAgICAgICBpZiAoIWNob2ljZSkgcmV0dXJuO1xuXG4gICAgICAgIGlmIChjaG9pY2UuaXNDb3JyZWN0KSB7XG4gICAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ2NvcnJlY3QnKTtcbiAgICAgICAgICB0aGlzLm1vZGFsQ2FyZC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmNob2ljZS1idG4nKS5mb3JFYWNoKChiKSA9PiB7XG4gICAgICAgICAgICBiLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDaGltZSgpO1xuICAgICAgICAgIGNvbnN0IGJhc2VQdHMgPSAxMDA7XG4gICAgICAgICAgY29uc3QgZWFybmVkID0gaW5Td2VldFNwb3QgPyAxNTAgOiBiYXNlUHRzO1xuICAgICAgICAgIHJlbmRlclN1Y2Nlc3MoZWFybmVkLCBpblN3ZWV0U3BvdCk7XG4gICAgICAgICAgdGhpcy5idXMuZW1pdCgnbWlsZXN0b25lOnNvbHZlZCcsIHsgbWlsZXN0b25lLCBlYXJuZWQsIGdvdEJvbnVzOiBpblN3ZWV0U3BvdCB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnd3JvbmcnKTtcbiAgICAgICAgICBidG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUFsZXJ0KCk7XG4gICAgICAgICAgZmVlZGJhY2tFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmVlZGJhY2stYm94IGhpbnRcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz5BbG1vc3QhIExldFx1MjAxOXMgbG9vayBjbG9zZXI6PC9zdHJvbmc+ICR7bWlsZXN0b25lLmhpbnR9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICBgO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGNsb3NlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5RmxpcCgpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm9wZW5Nb2RhbEJhY2tkcm9wKCk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0ZpZWxkTG9nKGNvbXBsZXRlZElkczogc3RyaW5nW10pOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsVHlwZSA9ICdsb2cnO1xuICAgIGNvbnN0IGVudHJpZXM6IEZpZWxkTG9nRW50cnlbXSA9IGNvbXBsZXRlZElkc1xuICAgICAgLm1hcCgoaWQpID0+IE1JTEVTVE9ORV9CWV9JRFtpZF0pXG4gICAgICAuZmlsdGVyKChtKTogbSBpcyBTcGVlY2hNaWxlc3RvbmUgPT4gQm9vbGVhbihtKSlcbiAgICAgIC5tYXAoKG0pID0+ICh7XG4gICAgICAgIG1pbGVzdG9uZUlkOiBtLmlkLFxuICAgICAgICBwaGFzZUlkOiBtLnBoYXNlSWQsXG4gICAgICAgIGFnZUxhYmVsOiBtLmFnZUxhYmVsLFxuICAgICAgICB1dHRlcmFuY2U6IG0udXR0ZXJhbmNlLFxuICAgICAgICBydWxlTmFtZTogbS5ydWxlTmFtZSxcbiAgICAgICAgdGFrZWF3YXk6IG0udGFrZWF3YXksXG4gICAgICAgIGhvbWVUaXA6IG0uaG9tZVRpcCxcbiAgICAgIH0pKTtcblxuICAgIGNvbnN0IGxpc3RIdG1sID1cbiAgICAgIGVudHJpZXMubGVuZ3RoID09PSAwXG4gICAgICAgID8gYDxwIGNsYXNzPVwibW9kYWwtYm9keVwiIHN0eWxlPVwiY29sb3I6IzZhNTA0MDtcIj5Zb3VyIEZpZWxkIExvZyBpcyByZWFkeSEgVGFwIGFueSBmbG9hdGluZyBzcGVlY2ggYnViYmxlIG9uIHRoZSB0aW1lbGluZSB0byBhbmFseXplIE1heWFcdTIwMTlzIHNwZWVjaCBhbmQgdW5sb2NrIHJlYWwtd29ybGQgSG9tZSBUaXBzLjwvcD5gXG4gICAgICAgIDogZW50cmllc1xuICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgKGUpID0+IGBcbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb2ctZW50cnlcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1lbnRyeS1oZWFkXCI+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsb2ctcXVvdGVcIj4ke2UudXR0ZXJhbmNlfSA8c21hbGwgc3R5bGU9XCJmb250LWZhbWlseTpWYXJlbGFSb3VuZDsgY29sb3I6IzZhNTA0MDtcIj4oJHtlLmFnZUxhYmVsfSk8L3NtYWxsPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImxvZy1ydWxlXCI+JHtlLnJ1bGVOYW1lfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxwIGNsYXNzPVwibG9nLXRleHRcIj4ke2UudGFrZWF3YXl9PC9wPlxuICAgICAgICAgICAgICA8cCBjbGFzcz1cImxvZy10aXBcIj5cdUQ4M0NcdURGRTEgSG9tZSBUaXA6ICR7ZS5ob21lVGlwfTwvcD5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIGAsXG4gICAgICAgICAgICApXG4gICAgICAgICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtdGFnXCI+UHN5Y2hvbGluZ3Vpc3QgRmllbGQgTG9nIFx1MjAyMiAke2VudHJpZXMubGVuZ3RofS8ke0FMTF9NSUxFU1RPTkVTLmxlbmd0aH0gTG9nZ2VkPC9kaXY+XG4gICAgICA8aDI+TWF5YVx1MjAxOXMgTGFuZ3VhZ2UgSm91cm5hbCAmYW1wOyBIb21lIFRpcHM8L2gyPlxuICAgICAgPGRpdj4ke2xpc3RIdG1sfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICA8YnV0dG9uIGlkPVwibG9nLWNsb3NlXCIgY2xhc3M9XCJidG4gYnRuLXNhZ2VcIj5CYWNrIHRvIFRpbWVsaW5lPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvZy1jbG9zZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZsaXAoKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5vcGVuTW9kYWxCYWNrZHJvcCgpO1xuICB9XG5cbiAgcHVibGljIHNob3dDb21wbGV0aW9uU3VtbWFyeShzYXZlOiBHYW1lU2F2ZURhdGEsIGhpZ2hTY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVNb2RhbFR5cGUgPSAnc3VtbWFyeSc7XG4gICAgY29uc3QgcmF0aW5nID1cbiAgICAgIHNhdmUuZm9jdXNCb251c0NvdW50ID49IDlcbiAgICAgICAgPyAnSGFybW9uaWMgQmlsaW5ndWFsIE1hZXN0cm8nXG4gICAgICAgIDogc2F2ZS5mb2N1c0JvbnVzQ291bnQgPj0gNVxuICAgICAgICAgID8gJ0JhbGFuY2VkIER1YWwtTGFuZ3VhZ2UgR3VpZGUnXG4gICAgICAgICAgOiAnQ3VyaW91cyBQc3ljaG9saW5ndWlzdCc7XG5cbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtdGFnXCI+QWdlIDYgTWlsZXN0b25lIENvbXBsZXRlISBcdUQ4M0NcdURGODk8L2Rpdj5cbiAgICAgIDxoMj5NYXlhXHUyMDE5cyBCaWxpbmd1YWwgTGluZ3Vpc3RpYyBQcm9maWxlPC9oMj5cbiAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICBGcm9tIDctbW9udGggYmFiYmxpbmcgdG8gNi15ZWFyIGNvZ25pdGl2ZSB0YXNrLXN3aXRjaGluZywgeW91IHRyYWNrZWQgaG93IE1heWFcdTIwMTlzIGJyYWluIHR1bmVkIG5hdGl2ZSBwaG9uZW1lcywgZXh0cmFjdGVkIHN5c3RlbWF0aWMgZ3JhbW1hciBydWxlcyAoPGVtPi1lZDwvZW0+IGFuZCA8ZW0+LXM8L2VtPiksIGFuZCBidWlsdCBsaWZlbG9uZyBCaWxpbmd1YWwgRXhlY3V0aXZlIENvbnRyb2whXG4gICAgICA8L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0c1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdC12YWxcIj4ke3NhdmUuc2NvcmV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdC1sYmxcIj5JbnNpZ2h0IFNjb3JlIChCZXN0OiAke01hdGgubWF4KGhpZ2hTY29yZSwgc2F2ZS5zY29yZSl9KTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXQtdmFsXCI+JHtzYXZlLmZvY3VzQm9udXNDb3VudH0vMTI8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0LWxibFwiPkV4ZWN1dGl2ZSBDb250cm9sIEJvbnVzZXM8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJob21lLXRpcC1ib3hcIiBzdHlsZT1cInRleHQtYWxpZ246Y2VudGVyO1wiPlxuICAgICAgICA8c3Ryb25nPlByb2ZpbGUgUmF0aW5nOjwvc3Ryb25nPiAke3JhdGluZ308YnIvPlxuICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMi41cHg7IGNvbG9yOiM1YTNlMmI7XCI+UnVsZXMgTWFzdGVyZWQ6IFBob25lbWUgVHVuaW5nIFx1MjAyMiBIb2xvcGhyYXNlcyBcdTIwMjIgT3ZlcmdlbmVyYWxpemF0aW9uIFx1MjAyMiBDb2RlLVN3aXRjaGluZzwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICA8YnV0dG9uIGlkPVwic3VtLWxvZ1wiIGNsYXNzPVwiYnRuIGJ0bi1za3kgYnRuLXNtXCI+UmV2aWV3IEZpZWxkIExvZzwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIGlkPVwic3VtLXJlcGxheVwiIGNsYXNzPVwiYnRuXCI+UGxheSBBZ2FpbjwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tbG9nJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5RmxpcCgpO1xuICAgICAgdGhpcy5zaG93RmllbGRMb2coc2F2ZS5jb21wbGV0ZWRNaWxlc3RvbmVzKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tcmVwbGF5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5RmxpcCgpO1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6c3RhcnQtbmV3Jyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm9wZW5Nb2RhbEJhY2tkcm9wKCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0QWN0aXZpdHlJbmZvKGlkOiBFeHBvc3VyZUFjdGl2aXR5WydpZCddKTogRXhwb3N1cmVBY3Rpdml0eSB7XG4gICAgcmV0dXJuIEVYUE9TVVJFX0FDVElWSVRJRVNbaWRdO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFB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LFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLHlCQUFlLGVBQWUsRUFBRTtBQUFBLFFBQ2xDO0FBQ0EsWUFBSSxPQUFPLE1BQU07QUFDZixpQkFBTyxLQUFLLFFBQVEsbUJBQW1CO0FBQUEsUUFDekM7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxNQUFNLE1BQU0sZUFBZTtBQUFBLE1BQ2xDO0FBQUEsTUFDQSxTQUFTO0FBQ1AsYUFBSyxNQUFNLE9BQU8sZUFBZTtBQUFBLE1BQ25DO0FBQUEsTUFDQSxlQUFlO0FBQ2Isc0JBQWMsSUFBSTtBQUFBLE1BQ3BCO0FBQUEsTUFDQSxjQUFjLGFBQXFCO0FBQ2pDLGNBQU0sSUFBSSxnQkFBZ0IsV0FBVztBQUNyQyxZQUFJLENBQUMsRUFBRztBQUNSLFlBQUk7QUFBQSxVQUNGO0FBQUEsVUFDQSxLQUFLLG9CQUFvQixTQUFTLEVBQUUsRUFBRTtBQUFBLFVBQ3RDLHFCQUFxQixLQUFLLGVBQWU7QUFBQSxRQUMzQztBQUFBLE1BQ0Y7QUFBQSxNQUNBLGdCQUFnQixZQUFvQztBQUNsRCx3QkFBZ0IsVUFBVTtBQUFBLE1BQzVCO0FBQUEsTUFDQSxXQUFXLFNBQWtCO0FBQzNCLHNCQUFjO0FBQ2QsdUJBQWUsV0FBVyxTQUFTLEtBQUs7QUFDeEMsZ0JBQVE7QUFBQSxNQUNWO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
