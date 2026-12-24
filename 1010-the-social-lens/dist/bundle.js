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

  // ../tmp/pf-build-phaser-shim-8zGN51/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-8zGN51/phaser-global-shim.cjs"(exports, module) {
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

  // src/data/cases.ts
  var CASE_STUDIES = {
    housing: {
      id: "housing",
      domain: "Housing & Economy",
      title: "Maya Lin's Eviction Notice",
      residentName: "Maya Lin",
      residentRole: "Former Mill Technician & Parent",
      residentPortrait: "assets/sprites/resident_maya.png",
      microBackground: "micro_housing",
      interviewIntro: "Maya has lived in Alderbrook\u2019s Brickrow Apartments for seven years. She invites you to her kitchen table to talk about why she is packing boxes.",
      interviewLines: [
        {
          speaker: "Maya Lin",
          text: "\u201CI never missed a single rent check in seven years. I keep a strict weekly budget and even fixed our leaky faucet myself.\u201D"
        },
        {
          speaker: "Maya Lin",
          text: "\u201CWhen the Riverside Mill shut down last autumn, my whole shift was laid off\u2014and then our building\u2019s rent jumped by $420 a month.\u201D"
        },
        {
          speaker: "Maya Lin",
          text: "\u201CNeighbors tell me to \u2018just move somewhere cheaper,\u2019 but every affordable apartment in town has a two-year waitlist.\u201D"
        }
      ],
      clues: [
        {
          id: "h_micro_rent",
          scale: "micro",
          label: "Rent Notice",
          title: "38% Rent Increase Letter",
          summary: "Maya\u2019s monthly rent rose from $1,100 to $1,520 in one lease renewal.",
          detail: "On the kitchen table sits a renewal notice with a 30-day deadline. Even working part-time shifts, Maya cannot cover the sudden jump.",
          quote: "\u201CI cut groceries and canceled our streaming plan, but you can\u2019t budget your way out of a $420 jump.\u201D",
          x: 0.23,
          y: 0.65
        },
        {
          id: "h_micro_folder",
          scale: "micro",
          label: "Job Folder",
          title: "14 Job Applications",
          summary: "Maya applied to 14 local employers in three weeks\u2014all flooded with applicants.",
          detail: "Her notebook lists careful follow-up calls. Several managers told her they received over 300 applications for a single opening.",
          quote: "\u201CIt\u2019s not that I\u2019m avoiding work. Half the people on my street are applying for the exact same open shifts.\u201D",
          x: 0.66,
          y: 0.57
        },
        {
          id: "h_micro_window",
          scale: "micro",
          label: "Moving Boxes",
          title: "Neighborhood Displacement",
          summary: "Three other families in Brickrow Apartments received similar notices this month.",
          detail: "Looking out the apartment window, moving vans have parked along the block every weekend since the mill closed.",
          x: 0.45,
          y: 0.43
        },
        {
          id: "h_macro_factory",
          scale: "macro",
          label: "Mill Closure",
          title: "Riverside Mill Shutdown",
          summary: "25,000 jobs and local supplier roles were disrupted across Alderbrook.",
          detail: "When Alderbrook\u2019s largest employer automated and relocated its plant, unemployment spiked across the entire riverfront district\u2014turning a personal job loss into a town-wide public issue.",
          dataStat: "TOWN DATA: 25,000 of 100,000 residents affected by mill & supplier layoffs.",
          x: 0.3,
          y: 0.42
        },
        {
          id: "h_macro_zoning",
          scale: "macro",
          label: "Zoning Rules",
          title: "Restrictive Housing Zoning",
          summary: "78% of Alderbrook residential land prohibits duplexes or affordable apartments.",
          detail: "City zoning maps restrict new multi-family homes to tiny parcels. With few new apartments built in 15 years, landlords can raise rents sharply even during a downturn.",
          dataStat: "ZONING AUDIT: Apartment vacancy fell to 1.4%; average rent rose 34% in 3 years.",
          x: 0.14,
          y: 0.54
        },
        {
          id: "h_macro_bridge",
          scale: "macro",
          label: "Commute Gap",
          title: "Regional Job Disconnect",
          summary: "Newer jobs exist across the river, but transit and retraining lag behind.",
          detail: "Without affordable transit across the arch bridge or short-term skills retraining, laid-off riverfront workers are cut off from growing green-energy employers.",
          dataStat: "LABOR REPORT: 62% of displaced mill workers lack transit or certification for new east-side jobs.",
          x: 0.48,
          y: 0.56
        }
      ],
      linkPrompt: "Zooming between Maya\u2019s kitchen table and Alderbrook\u2019s city map, how do her Personal Trouble and the town\u2019s Public Issue connect?",
      linkOptions: [
        {
          id: "h_link_wrong1",
          title: "Maya simply needs better personal budgeting habits.",
          description: "Focus only on individual spending choices at the kitchen table.",
          isCorrect: false,
          feedback: "Look closer at both scales! Maya never missed rent for 7 years\u2014the mill shutdown and 1.4% vacancy rate are structural forces far bigger than one household budget."
        },
        {
          id: "h_link_correct",
          title: "The mill closure and restrictive zoning created a town-wide housing & job squeeze.",
          description: "Connect Maya\u2019s rent shock to the 25,000-worker disruption and city rules blocking affordable apartments.",
          isCorrect: true,
          feedback: "Spot on! That is the Sociological Imagination in action: Maya\u2019s eviction threat is part of a larger public issue shaped by economic shifts and housing policy."
        },
        {
          id: "h_link_wrong2",
          title: "Housing prices rise randomly and cannot be changed by city decisions.",
          description: "Treat rent increases as natural weather rather than policy outcomes.",
          isCorrect: false,
          feedback: "Check the Zoning Audit clue! City zoning laws and retraining programs are human-made rules that communities can redesign."
        }
      ],
      policyPrompt: "Choose the most effective solution for Alderbrook\u2019s Housing & Jobs challenge:",
      policies: [
        {
          id: "h_pol_individual",
          title: "Mail Free Budgeting Pamphlets",
          kind: "individual",
          summary: "Send money-saving tips to every household facing late rent.",
          impactScore: 10,
          wellBeingDelta: { housing: 3, education: 0, health: 0, trust: 2 },
          feedback: "Helpful for daily tips, but pamphlets alone cannot replace 25,000 lost jobs or build affordable homes. Systemic issues need systemic tools!",
          unlockedPolicyName: "Household Budget Workshops"
        },
        {
          id: "h_pol_partial",
          title: "Two-Month Emergency Rent Grants",
          kind: "partial",
          summary: "Offer one-time short-term rental assistance for laid-off workers.",
          impactScore: 22,
          wellBeingDelta: { housing: 10, education: 3, health: 3, trust: 8 },
          feedback: "A caring short-term safety net that keeps Maya housed this season! However, without expanding housing supply and job retraining, rent pressure will return.",
          unlockedPolicyName: "Emergency Rental Relief Fund"
        },
        {
          id: "h_pol_systemic",
          title: "Mixed-Income Zoning + Green-Jobs Retraining Trust",
          kind: "systemic",
          summary: "Update zoning near transit to allow affordable apartments, cap sudden rent spikes, and fund paid retraining for displaced mill workers.",
          impactScore: 35,
          wellBeingDelta: { housing: 22, education: 8, health: 6, trust: 16 },
          feedback: "Strong structural solution! By expanding affordable housing supply AND connecting workers to new careers, Alderbrook addresses both the root economic shock and the housing shortage.",
          unlockedPolicyName: "Mixed-Income Zoning & Retraining"
        }
      ],
      policyMapConnection: "Stable housing reduces student school transfers and lowers family stress."
    },
    education: {
      id: "education",
      domain: "Education & Opportunity",
      title: "Leo Ortiz's Homework Gap",
      residentName: "Leo Ortiz",
      residentRole: "8th-Grade Student at Riverbend Middle",
      residentPortrait: "assets/sprites/resident_leo.png",
      microBackground: "micro_education",
      interviewIntro: "Leo loves robotics and science, yet his math grades dropped this semester. He shows you his study desk after dinner.",
      interviewLines: [
        {
          speaker: "Leo Ortiz",
          text: "\u201CI actually like math! I just keep getting marked late because the online homework portal freezes at 7 PM when my sisters are also online.\u201D"
        },
        {
          speaker: "Leo Ortiz",
          text: "\u201CI used to stay after school for robotics club, but when the east-side youth bus was cut, I have to walk 45 minutes home before dark.\u201D"
        },
        {
          speaker: "Leo Ortiz",
          text: "\u201COur science lab only has six working microscopes for thirty kids, so we mostly read from photocopied sheets.\u201D"
        }
      ],
      clues: [
        {
          id: "e_micro_desk",
          scale: "micro",
          label: "Study Desk",
          title: "Timed-Out Online Portal",
          summary: "Leo\u2019s assignments show \u201Cconnection lost\u201D timestamps three nights a week.",
          detail: "His notebook is full of neat practice problems done by hand, showing strong effort even when the digital upload fails.",
          quote: "\u201CI finish the problems on paper, then wait 20 minutes hoping the submit button loads.\u201D",
          x: 0.28,
          y: 0.58
        },
        {
          id: "e_micro_shelf",
          scale: "micro",
          label: "Shared Hotspot",
          title: "Spotty Household Internet",
          summary: "Four family members share one capped mobile hotspot on the top shelf.",
          detail: "High-speed fiber lines stop four blocks away from Leo\u2019s apartment building, leaving families with expensive, slow wireless plans.",
          x: 0.37,
          y: 0.31
        },
        {
          id: "e_micro_window",
          scale: "micro",
          label: "Long Walk",
          title: "Early Morning Commute",
          summary: "Leo wakes at 5:45 AM to walk across two busy intersections to school.",
          detail: "Without the neighborhood school bus, rainy mornings make dozens of students tardy through no fault of their own.",
          x: 0.67,
          y: 0.49
        },
        {
          id: "e_macro_school",
          scale: "macro",
          label: "School Funding",
          title: "Property-Tax Funding Gap",
          summary: "Riverbend schools receive $3,400 less per student than hillside schools.",
          detail: "Because Alderbrook funds schools mainly through local neighborhood property taxes, districts with lower property values have fewer labs, counselors, and updated laptops.",
          dataStat: "BUDGET DATA: $9,100/student at Riverbend vs. $12,500/student in Hillside District.",
          x: 0.69,
          y: 0.52
        },
        {
          id: "e_macro_broadband",
          scale: "macro",
          label: "Digital Divide",
          title: "Broadband Coverage Map",
          summary: "31% of riverside homes lack reliable high-speed home internet.",
          detail: "Private providers skipped wiring older riverfront apartment blocks, creating a \u201Chomework gap\u201D whenever schools assign online-only work.",
          dataStat: "CONNECTIVITY SURVEY: 1 in 3 riverfront students rely on slow cellular hotspots.",
          x: 0.16,
          y: 0.48
        },
        {
          id: "e_macro_bus",
          scale: "macro",
          label: "Bus Cutbacks",
          title: "Canceled Youth Bus Loops",
          summary: "Two morning & after-school bus routes were cut to balance transit costs.",
          detail: "Cutting bus lines saved a small amount on fuel but caused chronic tardiness and forced students to drop out of after-school clubs.",
          dataStat: "ATTENDANCE LOG: Tardy rates jumped 28% on streets where Route 4 was canceled.",
          x: 0.5,
          y: 0.57
        }
      ],
      linkPrompt: "How does Leo\u2019s homework and attendance struggle reflect a larger Public Issue in Alderbrook?",
      linkOptions: [
        {
          id: "e_link_wrong1",
          title: "Leo is unmotivated and needs stricter late-homework penalties.",
          description: "Assume falling grades always come from a lack of personal effort.",
          isCorrect: false,
          feedback: "Check Leo\u2019s study desk! He writes out his math work by hand and loves science\u2014the barriers are funding formulas, broadband access, and cut bus routes."
        },
        {
          id: "e_link_correct",
          title: "Unequal school funding, broadband gaps, and bus cuts create structural barriers to learning.",
          description: "Connect Leo\u2019s daily hurdles to how Alderbrook funds schools, internet, and youth transit.",
          isCorrect: true,
          feedback: "Exactly right! What looks like one student\u2019s grade dip is tied to a neighborhood-wide resource gap that policy can fix."
        },
        {
          id: "e_link_wrong2",
          title: "Online homework should be banned forever so no one needs internet.",
          description: "Avoid technology rather than expanding fair access for all students.",
          isCorrect: false,
          feedback: "Digital skills matter in modern life! The structural issue is unequal access to reliable broadband and school resources."
        }
      ],
      policyPrompt: "Choose the most effective solution for Alderbrook\u2019s Education Opportunity Gap:",
      policies: [
        {
          id: "e_pol_individual",
          title: "Stricter Tardiness & Late-Work Detention",
          kind: "individual",
          summary: "Assign after-school detention whenever students arrive late or miss online uploads.",
          impactScore: 8,
          wellBeingDelta: { housing: 0, education: 2, health: -2, trust: 0 },
          feedback: "Punishing students for missing buses or slow internet does not solve the root cause\u2014it makes school feel less welcoming.",
          unlockedPolicyName: "Strict Attendance Enforcement"
        },
        {
          id: "e_pol_partial",
          title: "Weekend Library Wi-Fi Hours",
          kind: "partial",
          summary: "Keep the public library open two extra hours on Saturdays for homework.",
          impactScore: 21,
          wellBeingDelta: { housing: 0, education: 11, health: 2, trust: 8 },
          feedback: "A nice community boost for weekends, though students still need reliable weekday internet, fair school funding, and safe morning rides.",
          unlockedPolicyName: "Extended Library Study Hours"
        },
        {
          id: "e_pol_systemic",
          title: "Equitable School Funding + Municipal Broadband & Youth Bus Loop",
          kind: "systemic",
          summary: "Pool city-wide school funding fairly across all districts, wire affordable municipal Wi-Fi to every apartment block, and restore Route 4.",
          impactScore: 35,
          wellBeingDelta: { housing: 6, education: 24, health: 6, trust: 16 },
          feedback: "Outstanding structural solution! Restoring fair funding, broadband, and youth transit lifts thousands of students like Leo all at once.",
          unlockedPolicyName: "Equitable Funding & Youth Transit"
        }
      ],
      policyMapConnection: "Strong neighborhood schools and youth transit strengthen family stability and future careers."
    },
    health: {
      id: "health",
      domain: "Health & Environment",
      title: "Samira Okafor's Missed Checkups",
      residentName: "Samira Okafor",
      residentRole: "Retired Baker & Community Gardener",
      residentPortrait: "assets/sprites/resident_samira.png",
      microBackground: "micro_health",
      interviewIntro: "Samira brews mint tea in her kitchen and shows you her wall calendar with two crossed-out clinic appointments.",
      interviewLines: [
        {
          speaker: "Samira Okafor",
          text: "\u201CI want to keep my asthma under control\u2014I love walking to the garden every morning! I just couldn\u2019t make the 9-mile trip to the hospital.\u201D"
        },
        {
          speaker: "Samira Okafor",
          text: "\u201COur corner clinic closed last spring. Now getting to a checkup takes two bus transfers and nearly two hours each way.\u201D"
        },
        {
          speaker: "Samira Okafor",
          text: "\u201CAnd on warm afternoons when diesel freight trucks idle near the river warehouses, half the seniors on my porch reach for their inhalers.\u201D"
        }
      ],
      clues: [
        {
          id: "he_micro_counter",
          scale: "micro",
          label: "Clinic Card",
          title: "Two Rescheduled Appointments",
          summary: "Samira\u2019s reminder card shows missed follow-ups after the local clinic closed.",
          detail: "She carefully tracks her prescriptions on the counter, proving she values preventive care when it is reachable.",
          quote: "\u201CWhen the clinic was three blocks away, I never missed a single checkup.\u201D",
          x: 0.24,
          y: 0.62
        },
        {
          id: "he_micro_window",
          scale: "micro",
          label: "Air Journal",
          title: "Asthma Flare-Up Notes",
          summary: "Breathing symptoms spike on days when wind blows from the river freight corridor.",
          detail: "Samira keeps windows shut on heavy-truck afternoons, along with several young families on the same street.",
          x: 0.34,
          y: 0.42
        },
        {
          id: "he_micro_porch",
          scale: "micro",
          label: "Porch View",
          title: "Distant Stacks & Quiet Bus Stop",
          summary: "From the porch doorway, industrial haze is visible and no direct clinic bus passes.",
          detail: "Neighbors without cars have to ask relatives to take unpaid hours off work just to drive them to routine appointments.",
          x: 0.63,
          y: 0.52
        },
        {
          id: "he_macro_clinic",
          scale: "macro",
          label: "Clinic Closure",
          title: "Healthcare Access Desert",
          summary: "Consolidating clinics moved primary care 9 miles outside Riverbend.",
          detail: "When regional health networks closed smaller neighborhood clinics to centralize offices, preventive visits dropped 41% across Alderbrook\u2019s south and river districts.",
          dataStat: "HEALTH REPORT: Preventive checkups fell 41% after the Riverbend Clinic closed.",
          x: 0.84,
          y: 0.46
        },
        {
          id: "he_macro_air",
          scale: "macro",
          label: "Air Quality",
          title: "Industrial Zoning & Freight Haze",
          summary: "Heavy diesel truck routes pass within 200 feet of homes and playgrounds.",
          detail: "Outdated industrial zoning allows high-emission freight idling next to apartments and schools, doubling childhood and senior asthma rates in the river valley.",
          dataStat: "AIR MONITOR: Riverbend asthma ER visits are 2.3x higher than hillside neighborhoods.",
          x: 0.31,
          y: 0.39
        },
        {
          id: "he_macro_transit",
          scale: "macro",
          label: "Medical Transit",
          title: "Missing Direct Medical Bus",
          summary: "Zero direct bus lines link riverfront homes to the regional hospital.",
          detail: "Transit maps prioritize highway commuters over seniors and caregivers traveling to clinics during midday hours.",
          dataStat: "TRANSIT AUDIT: Average round-trip clinic travel by bus is 105 minutes.",
          x: 0.52,
          y: 0.59
        }
      ],
      linkPrompt: "Connecting Samira\u2019s kitchen to Alderbrook\u2019s health and zoning map, what is the Public Issue behind her missed checkups?",
      linkOptions: [
        {
          id: "he_link_wrong1",
          title: "Samira forgets her appointments and needs more reminder postcards.",
          description: "Treat missed visits as an individual memory problem.",
          isCorrect: false,
          feedback: "Look at her kitchen counter\u2014she never missed a checkup when the clinic was nearby! The barrier is distance, transit, and local air quality."
        },
        {
          id: "he_link_correct",
          title: "Clinic closures, transit deserts, and industrial air zoning create unequal health outcomes.",
          description: "Connect Samira\u2019s asthma and missed visits to healthcare geography and clean-air rules.",
          isCorrect: true,
          feedback: "Well reasoned! Where a community places clinics, bus lines, and clean-air buffers directly shapes residents\u2019 everyday health."
        },
        {
          id: "he_link_wrong2",
          title: "Asthma only depends on genetics and has nothing to do with neighborhood design.",
          description: "Ignore environmental air-quality data across districts.",
          isCorrect: false,
          feedback: "Check the Air Monitor clue! Riverbend asthma ER visits are 2.3x higher right next to the freight corridor\u2014environment and policy matter hugely."
        }
      ],
      policyPrompt: "Choose the most effective solution for Alderbrook\u2019s Community Health challenge:",
      policies: [
        {
          id: "he_pol_individual",
          title: "Send Automated Reminder Texts",
          kind: "individual",
          summary: "Text residents twice before every medical appointment.",
          impactScore: 9,
          wellBeingDelta: { housing: 0, education: 0, health: 3, trust: 2 },
          feedback: "Reminders are polite, but they cannot shorten a 105-minute bus transfer or clean up diesel exhaust outside people\u2019s windows.",
          unlockedPolicyName: "Automated Appointment Reminders"
        },
        {
          id: "he_pol_partial",
          title: "Monthly Pop-Up Checkup Tent",
          kind: "partial",
          summary: "Host a volunteer blood-pressure tent at the park once a month.",
          impactScore: 22,
          wellBeingDelta: { housing: 0, education: 2, health: 12, trust: 8 },
          feedback: "A friendly neighborhood step that helps some residents, though ongoing asthma care and cleaner air need permanent infrastructure.",
          unlockedPolicyName: "Monthly Wellness Pop-Up"
        },
        {
          id: "he_pol_systemic",
          title: "Neighborhood Health Hub + Direct Medical Bus & Clean-Air Buffer",
          kind: "systemic",
          summary: "Reopen a community clinic hub, add a direct 15-minute medical shuttle, and create green tree buffers with electric freight zones.",
          impactScore: 35,
          wellBeingDelta: { housing: 6, education: 6, health: 24, trust: 16 },
          feedback: "Transformative structural solution! Preventive care becomes easy to reach, and cleaner riverfront air protects both seniors and kids at school.",
          unlockedPolicyName: "Neighborhood Clinic & Clean-Air Buffer"
        }
      ],
      policyMapConnection: "Clean air and local clinics reduce missed school days and keep working families healthy."
    }
  };
  var CASE_ORDER = ["housing", "education", "health"];
  var SUMMIT_ROUNDS = [
    {
      id: "summit_1",
      topic: "Motion 1: Economic Recovery & Affordable Homes",
      speaker: "Councilmember Patel",
      dilemma: "\u201CWe have $12 million in recovery funds after the mill closure. Some argue we should only run resume workshops; others want to pair mixed-income apartments with paid green-tech retraining.\u201D",
      choices: [
        {
          id: "s1_ind",
          label: "Resume Workshops Only",
          approach: "individual",
          description: "Spend minimally on job-interview coaching and keep current single-family zoning unchanged.",
          outcome: "Residents polish their resumes, but rents remain unaffordable and 18,000 workers still lack local openings.",
          deltas: { housing: 2, education: 0, health: 0, trust: -4 }
        },
        {
          id: "s1_comp",
          label: "Short-Term Tax Rebates",
          approach: "compromise",
          description: "Give one-time rebate checks to families without updating zoning or retraining programs.",
          outcome: "Families get a brief breathing spell this winter, though housing shortages continue next year.",
          deltas: { housing: 6, education: 2, health: 2, trust: 4 }
        },
        {
          id: "s1_sys",
          label: "Mixed-Income Housing + Retraining Compact",
          approach: "systemic",
          description: "Co-invest in affordable apartments near transit and paid apprenticeships for former mill workers.",
          outcome: "Applause fills the hall! Evictions drop 60% and displaced workers transition into clean-energy careers.",
          deltas: { housing: 14, education: 5, health: 4, trust: 12 }
        }
      ]
    },
    {
      id: "summit_2",
      topic: "Motion 2: Closing the Youth Opportunity Gap",
      speaker: "Principal Brooks (Riverbend Middle)",
      dilemma: "\u201COur students are bright and eager, yet digital homework and cut bus lines leave riverfront kids behind. How should the town invest its education levy?\u201D",
      choices: [
        {
          id: "s2_ind",
          label: "Honor-Roll Gift Cards",
          approach: "individual",
          description: "Reward top individual grades with prizes while keeping district funding unequal.",
          outcome: "Students who already have home Wi-Fi win prizes, while the homework gap widens across town.",
          deltas: { housing: 0, education: 2, health: 0, trust: -3 }
        },
        {
          id: "s2_comp",
          label: "Loaner Tablets Without Home Wi-Fi",
          approach: "compromise",
          description: "Hand out tablets at school, though families still lack reliable home broadband.",
          outcome: "Classrooms improve modestly, yet students still crowd into parking lots for Wi-Fi after dinner.",
          deltas: { housing: 0, education: 7, health: 1, trust: 4 }
        },
        {
          id: "s2_sys",
          label: "Fair Per-Student Funding + Town Wi-Fi & Youth Bus",
          approach: "systemic",
          description: "Equalize per-student funding, wire affordable municipal internet, and restore youth bus routes.",
          outcome: "Homework completion jumps 42% and after-school robotics & arts clubs double in enrollment!",
          deltas: { housing: 4, education: 15, health: 4, trust: 12 }
        }
      ]
    },
    {
      id: "summit_3",
      topic: "Motion 3: Healthy Air & Reachable Care",
      speaker: "Nurse Elena Reyes",
      dilemma: "\u201CRiverbend\u2019s asthma visits are more than double the hillside\u2019s, and seniors spend nearly two hours reaching a clinic. What is our shared public commitment?\u201D",
      choices: [
        {
          id: "s3_ind",
          label: "Healthy-Living Flyers",
          approach: "individual",
          description: "Encourage residents to exercise indoors on hazy days without changing clinic or freight rules.",
          outcome: "Residents feel unheard\u2014indoor tips cannot solve diesel exhaust or a 9-mile clinic gap.",
          deltas: { housing: 0, education: 0, health: 2, trust: -4 }
        },
        {
          id: "s3_comp",
          label: "Weekend Shuttle Only",
          approach: "compromise",
          description: "Run a Saturday hospital van, leaving weekday appointments and air quality unchanged.",
          outcome: "Weekend visits rise slightly, though weekday asthma flare-ups continue near the riverfront.",
          deltas: { housing: 1, education: 2, health: 7, trust: 5 }
        },
        {
          id: "s3_sys",
          label: "Riverbend Clinic Hub + Clean-Air Freight Corridor",
          approach: "systemic",
          description: "Open a neighborhood clinic, run a 15-minute medical loop, and plant a green clean-air buffer.",
          outcome: "Preventive checkups rebound by 55%, asthma ER trips fall sharply, and Alderbrook thrives together!",
          deltas: { housing: 5, education: 5, health: 15, trust: 12 }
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

  // src/audio/SoundController.ts
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    // Resonant low-hum optical zoom synth nodes (created on audio.context after unlock)
    humOsc1 = null;
    humOsc2 = null;
    humFilter = null;
    humGain = null;
    humFadeTimer = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "social_lens_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      await this.audio.load({
        bgm: "assets/audio/bgm_alderbrook.mp3",
        click: "assets/audio/sfx_click.wav",
        clue: "assets/audio/sfx_clue.wav",
        link: "assets/audio/sfx_link.wav",
        popup: "assets/audio/sfx_popup.wav",
        policy: "assets/audio/sfx_policy.wav",
        nudge: "assets/audio/sfx_nudge.wav",
        zoom_hum: "assets/audio/sfx_zoom_hum.wav"
      });
      this.loaded = true;
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 900 });
      }
      this.ensureHumSynth();
    }
    ensureHumSynth() {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.humOsc1) return;
      try {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc1.type = "sine";
        osc2.type = "triangle";
        osc1.frequency.value = 88;
        osc2.frequency.value = 132;
        filter.type = "lowpass";
        filter.frequency.value = 240;
        filter.Q.value = 2.4;
        gain.gain.value = 1e-4;
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc1.start();
        osc2.start();
        this.humOsc1 = osc1;
        this.humOsc2 = osc2;
        this.humFilter = filter;
        this.humGain = gain;
      } catch {
      }
    }
    /** Triggered whenever the player slides the zoom lens (zoom in [0, 1]) */
    pulseZoomHum(zoom) {
      if (this.audio.isMuted()) return;
      this.ensureHumSynth();
      const ctx = this.audio.context;
      if (ctx && this.humOsc1 && this.humOsc2 && this.humFilter && this.humGain) {
        const now = ctx.currentTime;
        const baseFreq = 82 + zoom * 56;
        const bridgeProximity = Math.max(0, 1 - Math.abs(zoom - 0.5) * 3.5);
        const targetGain = 0.095 + bridgeProximity * 0.055;
        const cutoff = 210 + zoom * 190 + bridgeProximity * 140;
        this.humOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
        this.humOsc2.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.04);
        this.humFilter.frequency.setTargetAtTime(cutoff, now, 0.05);
        this.humGain.gain.cancelScheduledValues(now);
        this.humGain.gain.setTargetAtTime(targetGain, now, 0.035);
        if (this.humFadeTimer !== null) {
          window.clearTimeout(this.humFadeTimer);
        }
        this.humFadeTimer = window.setTimeout(() => {
          if (!this.audio.context || !this.humGain) return;
          const t = this.audio.context.currentTime;
          this.humGain.gain.setTargetAtTime(1e-4, t, 0.14);
        }, 150);
      } else {
        this.audio.playSfx("zoom_hum", { volume: 0.35, rate: 0.85 + zoom * 0.3, minGapMs: 240 });
      }
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.48, jitter: 0.04 });
    }
    playClue() {
      this.audio.playSfx("clue", { volume: 0.62 });
    }
    playLink() {
      this.audio.playSfx("link", { volume: 0.72 });
    }
    playPopup() {
      this.audio.playSfx("popup", { volume: 0.5 });
    }
    playPolicy() {
      this.audio.playSfx("policy", { volume: 0.75 });
    }
    playNudge() {
      this.audio.playSfx("nudge", { volume: 0.52 });
    }
    toggleMute() {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      if (this.humFadeTimer !== null) {
        window.clearTimeout(this.humFadeTimer);
        this.humFadeTimer = null;
      }
      try {
        this.humOsc1?.stop();
        this.humOsc2?.stop();
      } catch {
      }
      this.humOsc1 = null;
      this.humOsc2 = null;
      this.humFilter = null;
      this.humGain = null;
      this.audio.dispose();
    }
  };

  // src/scenes/LensScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LensScene = class extends import_phaser.default.Scene {
    bus;
    activeCase = "housing";
    targetZoom = 0.12;
    currentZoom = 0.12;
    discoveredSet = /* @__PURE__ */ new Set();
    isTitleMode = true;
    elapsed = 0;
    pointerOffsetX = 0;
    pointerOffsetY = 0;
    macroImg;
    microImg;
    residentSprite;
    lensGfx;
    waveGfx;
    pinVisuals = [];
    resizeHandler;
    constructor() {
      super({ key: "LensScene" });
    }
    init(data) {
      this.bus = data?.bus ?? this.bus ?? new eventemitter3_default();
      this.activeCase = data?.activeCase ?? "housing";
      this.targetZoom = data?.zoom ?? 0.12;
      this.currentZoom = this.targetZoom;
      this.pinVisuals = [];
      this.elapsed = 0;
    }
    preload() {
      this.load.image("macro_city", "assets/backgrounds/macro_city.png");
      this.load.image("micro_housing", "assets/backgrounds/micro_housing.png");
      this.load.image("micro_education", "assets/backgrounds/micro_education.png");
      this.load.image("micro_health", "assets/backgrounds/micro_health.png");
      this.load.image("resident_maya", "assets/sprites/resident_maya.png");
      this.load.image("resident_leo", "assets/sprites/resident_leo.png");
      this.load.image("resident_samira", "assets/sprites/resident_samira.png");
    }
    create() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.macroImg = this.add.image(w / 2, h / 2, "macro_city").setDepth(1);
      const caseData = CASE_STUDIES[this.activeCase];
      this.microImg = this.add.image(w / 2, h / 2, caseData.microBackground).setDepth(2);
      this.residentSprite = this.add.image(w * 0.84, h * 0.72, this.getPortraitKey(this.activeCase)).setOrigin(0.5, 1).setDepth(3);
      this.lensGfx = this.add.graphics().setDepth(8);
      this.waveGfx = this.add.graphics().setDepth(9);
      this.rebuildPins();
      this.layoutScene(w, h);
      this.input.on("pointermove", (p) => {
        const nx = (p.x / Math.max(1, this.scale.width) - 0.5) * 2;
        const ny = (p.y / Math.max(1, this.scale.height) - 0.5) * 2;
        this.pointerOffsetX = import_phaser.default.Math.Clamp(nx, -1, 1);
        this.pointerOffsetY = import_phaser.default.Math.Clamp(ny, -1, 1);
      });
      this.input.on("wheel", (_p, _go, _dx, dy) => {
        if (this.isTitleMode) return;
        const step = dy > 0 ? 0.065 : -0.065;
        const next = import_phaser.default.Math.Clamp(this.targetZoom + step, 0, 1);
        this.setTargetZoom(next);
        this.bus.emit("scene:zoomChanged", next);
      });
      this.resizeHandler = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
        this.clearPins();
      });
      this.bus.emit("scene:ready");
    }
    getPortraitKey(caseId) {
      if (caseId === "housing") return "resident_maya";
      if (caseId === "education") return "resident_leo";
      return "resident_samira";
    }
    setTitleMode(on) {
      this.isTitleMode = on;
      if (on) {
        this.targetZoom = 0.88;
        this.currentZoom = 0.88;
      }
      this.updatePinVisibility();
    }
    setTargetZoom(zoom) {
      this.targetZoom = import_phaser.default.Math.Clamp(zoom, 0, 1);
    }
    getCurrentZoom() {
      return this.currentZoom;
    }
    setCase(caseId, discoveredIds) {
      this.activeCase = caseId;
      this.discoveredSet = new Set(discoveredIds);
      const data = CASE_STUDIES[caseId];
      if (this.microImg && this.textures.exists(data.microBackground)) {
        this.microImg.setTexture(data.microBackground);
      }
      const pKey = this.getPortraitKey(caseId);
      if (this.residentSprite && this.textures.exists(pKey)) {
        this.residentSprite.setTexture(pKey);
      }
      this.rebuildPins();
      this.layoutScene(this.scale.width, this.scale.height);
    }
    setDiscoveredClues(ids) {
      this.discoveredSet = new Set(ids);
      this.refreshPinStyles();
    }
    clearPins() {
      for (const p of this.pinVisuals) {
        p.container.destroy(true);
      }
      this.pinVisuals = [];
    }
    rebuildPins() {
      this.clearPins();
      const caseData = CASE_STUDIES[this.activeCase];
      for (const clue of caseData.clues) {
        const container = this.add.container(0, 0).setDepth(12);
        const isMicro = clue.scale === "micro";
        const accentColor = isMicro ? 14254635 : 1998716;
        const outerRing = this.add.circle(0, 0, 24, accentColor, 0.22);
        outerRing.setStrokeStyle(2.5, accentColor, 0.9);
        const coreDot = this.add.circle(0, 0, 13, accentColor, 1);
        coreDot.setStrokeStyle(2.5, 16447214, 1);
        const checkText = this.add.text(0, 0, "?", {
          fontFamily: "VarelaBody, sans-serif",
          fontSize: "14px",
          color: "#ffffff",
          fontStyle: "bold"
        }).setOrigin(0.5);
        const labelText = this.add.text(0, 28, clue.label, {
          fontFamily: "VarelaBody, sans-serif",
          fontSize: "13px",
          color: "#22303c"
        }).setOrigin(0.5, 0.5);
        const padX = 10;
        const labelBg = this.add.rectangle(0, 28, labelText.width + padX * 2, 24, 16447214, 0.94).setStrokeStyle(1.5, accentColor, 0.7);
        container.add([outerRing, coreDot, checkText, labelBg, labelText]);
        const hitZone = new import_phaser.default.Geom.Circle(0, 4, 34);
        container.setInteractive(hitZone, import_phaser.default.Geom.Circle.Contains);
        if (container.input) {
          container.input.cursor = "pointer";
        }
        container.on("pointerdown", () => {
          if (this.isTitleMode) return;
          this.bus.emit("scene:clueClicked", clue);
        });
        this.pinVisuals.push({
          clue,
          container,
          outerRing,
          coreDot,
          labelBg,
          labelText,
          checkText
        });
      }
      this.refreshPinStyles();
      this.updatePinVisibility();
    }
    refreshPinStyles() {
      for (const pv of this.pinVisuals) {
        const found = this.discoveredSet.has(pv.clue.id);
        const isMicro = pv.clue.scale === "micro";
        const baseColor = found ? 3050327 : isMicro ? 14254635 : 1998716;
        pv.coreDot.setFillStyle(baseColor, 1);
        pv.outerRing.setFillStyle(baseColor, found ? 0.14 : 0.24);
        pv.outerRing.setStrokeStyle(2.5, baseColor, found ? 0.65 : 0.95);
        pv.labelBg.setStrokeStyle(1.5, baseColor, 0.75);
        pv.checkText.setText(found ? "\u2713" : "!");
      }
    }
    layoutScene(w, h) {
      if (!this.macroImg || !this.microImg) return;
      this.updateBackdropTransforms(w, h);
      this.positionPins(w, h);
    }
    getCoverTransform(imgW, imgH, viewW, viewH, extraScale) {
      const coverScale = Math.max(viewW / imgW, viewH / imgH) * extraScale;
      return {
        scale: coverScale,
        drawW: imgW * coverScale,
        drawH: imgH * coverScale
      };
    }
    updateBackdropTransforms(w, h) {
      const z = this.currentZoom;
      const px = this.pointerOffsetX * 10;
      const py = this.pointerOffsetY * 6;
      const macroExtra = import_phaser.default.Math.Linear(1.26, 1.03, z);
      const macroT = this.getCoverTransform(2048, 1024, w, h, macroExtra);
      this.macroImg.setPosition(w / 2 - px * 0.8, h / 2 - py * 0.8);
      this.macroImg.setScale(macroT.scale);
      const microFade = 1 - import_phaser.default.Math.Clamp((z - 0.3) / 0.36, 0, 1);
      const microExtra = import_phaser.default.Math.Linear(1.04, 0.72, import_phaser.default.Math.Clamp(z / 0.68, 0, 1));
      const microT = this.getCoverTransform(2048, 1024, w, h, microExtra);
      this.microImg.setPosition(w / 2 - px * 1.1, h / 2 - py * 1.1);
      this.microImg.setScale(microT.scale);
      this.microImg.setAlpha(microFade);
      this.microImg.setVisible(microFade > 0.01);
      if (this.residentSprite) {
        const targetHeight = Math.min(h * 0.36, 235);
        const texH = this.residentSprite.height || 512;
        const baseScale = targetHeight / texH;
        const breathe = 1 + Math.sin(this.elapsed * 2.1) * 0.012;
        this.residentSprite.setScale(baseScale * breathe * import_phaser.default.Math.Linear(1, 0.85, z));
        this.residentSprite.setPosition(w * 0.88 - px * 1.1, h - 18 - py * 0.5);
        this.residentSprite.setAlpha(microFade * 0.96);
        this.residentSprite.setVisible(microFade > 0.02 && !this.isTitleMode);
      }
    }
    positionPins(w, h) {
      const z = this.currentZoom;
      const px = this.pointerOffsetX * 10;
      const py = this.pointerOffsetY * 6;
      const macroExtra = import_phaser.default.Math.Linear(1.26, 1.03, z);
      const macroT = this.getCoverTransform(2048, 1024, w, h, macroExtra);
      const microExtra = import_phaser.default.Math.Linear(1.04, 0.72, import_phaser.default.Math.Clamp(z / 0.68, 0, 1));
      const microT = this.getCoverTransform(2048, 1024, w, h, microExtra);
      for (const pv of this.pinVisuals) {
        const isMicro = pv.clue.scale === "micro";
        const t = isMicro ? microT : macroT;
        const offsetX = isMicro ? px * 1.1 : px * 0.8;
        const offsetY = isMicro ? py * 1.1 : py * 0.8;
        const left = w / 2 - t.drawW / 2 - offsetX;
        const top = h / 2 - t.drawH / 2 - offsetY;
        const rawX = left + pv.clue.x * t.drawW;
        const rawY = top + pv.clue.y * t.drawH;
        const clampedX = import_phaser.default.Math.Clamp(rawX, 58, Math.max(60, w - 58));
        const clampedY = import_phaser.default.Math.Clamp(rawY, 118, Math.max(130, h - 135));
        pv.container.setPosition(clampedX, clampedY);
      }
    }
    updatePinVisibility() {
      const z = this.currentZoom;
      for (const pv of this.pinVisuals) {
        if (this.isTitleMode) {
          pv.container.setVisible(false);
          continue;
        }
        const isMicro = pv.clue.scale === "micro";
        const alpha = isMicro ? 1 - import_phaser.default.Math.Clamp((z - 0.36) / 0.22, 0, 1) : import_phaser.default.Math.Clamp((z - 0.42) / 0.22, 0, 1);
        pv.container.setAlpha(alpha);
        pv.container.setVisible(alpha > 0.08);
        if (pv.container.input) {
          pv.container.input.enabled = alpha > 0.35;
        }
      }
    }
    drawOpticalRings(w, h) {
      this.lensGfx.clear();
      this.waveGfx.clear();
      const cx = w / 2;
      const cy = h / 2;
      const minDim = Math.min(w, h);
      const z = this.currentZoom;
      const bridgeFactor = Math.max(0, 1 - Math.abs(z - 0.5) * 3.6);
      const ringColor = z < 0.42 ? 14254635 : z > 0.58 ? 1998716 : 15051068;
      const r1 = minDim * (0.24 + (1 - z) * 0.09);
      const r2 = minDim * (0.34 + z * 0.08);
      const r3 = minDim * 0.44;
      this.lensGfx.lineStyle(2, ringColor, 0.26 + bridgeFactor * 0.28);
      this.lensGfx.strokeCircle(cx, cy, r1);
      this.lensGfx.lineStyle(1.5, 16447214, 0.34 + bridgeFactor * 0.25);
      this.lensGfx.strokeCircle(cx, cy, r2);
      const tickCount = 36;
      const rot = z * Math.PI * 0.9 + this.elapsed * 0.08;
      this.lensGfx.lineStyle(1.5, 16447214, 0.28);
      for (let i = 0; i < tickCount; i++) {
        const a = rot + i / tickCount * Math.PI * 2;
        const len = i % 3 === 0 ? 10 : 5;
        const x1 = cx + Math.cos(a) * (r3 - len);
        const y1 = cy + Math.sin(a) * (r3 - len);
        const x2 = cx + Math.cos(a) * r3;
        const y2 = cy + Math.sin(a) * r3;
        this.lensGfx.lineBetween(x1, y1, x2, y2);
      }
      const waveAlpha = 0.2 + bridgeFactor * 0.55;
      this.waveGfx.lineStyle(2.2, bridgeFactor > 0.25 ? 16111487 : ringColor, waveAlpha);
      const samples = 72;
      const waveAmp = 4 + bridgeFactor * 10;
      const freq = 6 + Math.round(z * 6);
      this.waveGfx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const t = i / samples * Math.PI * 2;
        const wobble = Math.sin(t * freq + this.elapsed * 3.4) * waveAmp;
        const rad = r1 + wobble;
        const vx = cx + Math.cos(t) * rad;
        const vy = cy + Math.sin(t) * rad;
        if (i === 0) this.waveGfx.moveTo(vx, vy);
        else this.waveGfx.lineTo(vx, vy);
      }
      this.waveGfx.closePath();
      this.waveGfx.strokePath();
    }
    stepSimulation(dtSeconds) {
      this.elapsed += dtSeconds;
      if (this.isTitleMode) {
        this.currentZoom = 0.72 + Math.sin(this.elapsed * 0.45) * 0.16;
      } else {
        const lerpFactor = Math.min(1, dtSeconds * 9.5);
        this.currentZoom = import_phaser.default.Math.Linear(this.currentZoom, this.targetZoom, lerpFactor);
        if (Math.abs(this.currentZoom - this.targetZoom) < 1e-3) {
          this.currentZoom = this.targetZoom;
        }
      }
      const w = this.scale.width;
      const h = this.scale.height;
      this.updateBackdropTransforms(w, h);
      this.positionPins(w, h);
      this.updatePinVisibility();
      this.drawOpticalRings(w, h);
      const pulse = 1 + Math.sin(this.elapsed * 4.2) * 0.14;
      for (const pv of this.pinVisuals) {
        if (!pv.container.visible) continue;
        const found = this.discoveredSet.has(pv.clue.id);
        pv.outerRing.setScale(found ? 1 : pulse);
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
  };

  // src/data/concepts.ts
  var CONCEPTS = {
    sociological_imagination: {
      id: "sociological_imagination",
      term: "Sociological Imagination",
      shortTag: "Core Tool",
      plainDefinition: "The ability to zoom out from one person\u2019s daily story and see how bigger community forces\u2014like jobs, laws, schools, and transit\u2014shape what happens to them.",
      everydayExample: "Think of it like using a camera zoom: up close you see one student struggling with homework; zoomed out you see whether the whole neighborhood has reliable internet and quiet study spaces."
    },
    personal_trouble: {
      id: "personal_trouble",
      term: "Personal Trouble",
      shortTag: "Micro Scale",
      plainDefinition: "A challenge felt by one individual or family in their private daily life\u2014like paying rent this month, finishing homework tonight, or making a doctor\u2019s appointment.",
      everydayExample: "If 1 person in a town of 100,000 loses their job, it might be a personal trouble tied to their own skills or choices."
    },
    public_issue: {
      id: "public_issue",
      term: "Public Issue",
      shortTag: "Macro Scale",
      plainDefinition: "A widespread pattern affecting thousands of people at once because of how institutions, the economy, or public rules are organized.",
      everydayExample: "If 25,000 people in a town of 100,000 lose work when the main factory closes, that is a public issue\u2014no single person\u2019s budget alone can fix a town-wide economic shift."
    },
    structural_solution: {
      id: "structural_solution",
      term: "Structural Solution",
      shortTag: "Policy Craft",
      plainDefinition: "A policy or community change that repairs the root system causing a public issue, rather than only asking individuals to try harder on their own.",
      everydayExample: "Adding a direct neighborhood bus route and a local clinic helps thousands of families reach healthcare, instead of just mailing reminder cards to people who have no ride."
    },
    policy_map: {
      id: "policy_map",
      term: "Town Policy Map",
      shortTag: "Systems View",
      plainDefinition: "A visual map showing how housing, schools, jobs, transit, and health are connected\u2014so fixing one system strengthens the others too.",
      everydayExample: "Stable affordable housing helps kids stay at the same school all year, and clean neighborhood air reduces asthma days missed from class and work."
    },
    community_summit: {
      id: "community_summit",
      term: "Community Summit",
      shortTag: "Civic Action",
      plainDefinition: "A public town hall where residents, students, business owners, and leaders debate competing policies and weigh how each choice affects the whole community.",
      everydayExample: "Just like real city council meetings, sociologists share evidence from both interviews and town data to help neighbors choose fair, lasting solutions."
    }
  };
  var CONCEPT_ORDER = [
    "sociological_imagination",
    "personal_trouble",
    "public_issue",
    "structural_solution",
    "policy_map",
    "community_summit"
  ];

  // src/ui/HudController.ts
  var TUTORIAL_STEPS = [
    {
      tag: "Step 1 of 4 \u2022 Meet The Social Lens",
      title: "Connect Personal Stories to Public Systems",
      text: "You are in Alderbrook (pop. 100,000). Right now you are zoomed into Maya Lin\u2019s apartment\u2014her Micro-level personal biography.",
      actionLabel: "Next: Try the Lens"
    },
    {
      tag: "Step 2 of 4 \u2022 Slide Between Scales",
      title: "Zoom Out to See the Whole Town",
      text: "Drag the Dual-Scale Zoom slider at the bottom (or tap MACRO \u2022 Structure) to zoom out from Maya\u2019s kitchen to Alderbrook\u2019s factories and zoning map.",
      actionLabel: "Zoom to Macro"
    },
    {
      tag: "Step 3 of 4 \u2022 Gather Clues",
      title: "Inspect Glowing Pins & Field Tools",
      text: "Tap glowing amber pins (Micro) and teal pins (Macro) in the scene\u2014or open Interview Log and Town Data\u2014to gather clues from both scales.",
      actionLabel: "Inspect First Clue"
    },
    {
      tag: "Step 4 of 4 \u2022 Link & Solve",
      title: "Unlock Systemic Policies & The Summit",
      text: "Once you find at least 2 Micro and 2 Macro clues, click Link & Solve to connect the Personal Trouble to the Public Issue and light up the Town Policy Map!",
      actionLabel: "Start Investigating"
    }
  ];
  var HudController = class {
    bus;
    sound;
    state;
    titleOverlay;
    uiRoot;
    btnStart;
    btnContinue;
    hudScore;
    btnMute;
    btnPolicyMap;
    btnSummit;
    btnGlossary;
    residentAvatar;
    caseTitle;
    caseSub;
    microCount;
    macroCount;
    btnInterview;
    btnClueBoard;
    btnSolveCase;
    inspectorCard;
    inspectorTag;
    inspectorTitle;
    inspectorBody;
    btnCloseInspector;
    zoomSlider;
    zoomReadout;
    btnZoomMicro;
    btnZoomMacro;
    btnZoomMinus;
    btnZoomPlus;
    tutorialBanner;
    tutorialStepTag;
    tutorialTitle;
    tutorialText;
    btnTutorialSkip;
    btnTutorialNext;
    modalBackdrop;
    modalTag;
    modalTitle;
    modalContent;
    btnCloseModal;
    summitRoundIndex = 0;
    summitPendingScore = 0;
    constructor(bus, sound) {
      this.bus = bus;
      this.sound = sound;
      this.titleOverlay = this.el("title-overlay");
      this.uiRoot = this.el("ui-root");
      this.btnStart = this.el("btn-start-game");
      this.btnContinue = this.el("btn-continue-game");
      this.hudScore = this.el("hud-score");
      this.btnMute = this.el("btn-mute");
      this.btnPolicyMap = this.el("btn-policy-map");
      this.btnSummit = this.el("btn-summit");
      this.btnGlossary = this.el("btn-glossary");
      this.residentAvatar = this.el("resident-avatar");
      this.caseTitle = this.el("case-title");
      this.caseSub = this.el("case-sub");
      this.microCount = this.el("micro-count");
      this.macroCount = this.el("macro-count");
      this.btnInterview = this.el("btn-interview");
      this.btnClueBoard = this.el("btn-clue-board");
      this.btnSolveCase = this.el("btn-solve-case");
      this.inspectorCard = this.el("inspector-card");
      this.inspectorTag = this.el("inspector-tag");
      this.inspectorTitle = this.el("inspector-title");
      this.inspectorBody = this.el("inspector-body");
      this.btnCloseInspector = this.el("btn-close-inspector");
      this.zoomSlider = this.el("zoom-slider");
      this.zoomReadout = this.el("zoom-readout");
      this.btnZoomMicro = this.el("btn-zoom-micro");
      this.btnZoomMacro = this.el("btn-zoom-macro");
      this.btnZoomMinus = this.el("btn-zoom-minus");
      this.btnZoomPlus = this.el("btn-zoom-plus");
      this.tutorialBanner = this.el("tutorial-banner");
      this.tutorialStepTag = this.el("tutorial-step-tag");
      this.tutorialTitle = this.el("tutorial-title");
      this.tutorialText = this.el("tutorial-text");
      this.btnTutorialSkip = this.el("btn-tutorial-skip");
      this.btnTutorialNext = this.el("btn-tutorial-next");
      this.modalBackdrop = this.el("modal-backdrop");
      this.modalTag = this.el("modal-tag");
      this.modalTitle = this.el("modal-title");
      this.modalContent = this.el("modal-content");
      this.btnCloseModal = this.el("btn-close-modal");
      this.bindEvents();
    }
    el(id) {
      const node = document.getElementById(id);
      if (!node) throw new Error(`Missing HUD element #${id}`);
      return node;
    }
    enableStart(hasSave) {
      this.btnStart.disabled = false;
      this.btnStart.textContent = hasSave ? "New Investigation" : "Start Investigation";
      this.btnContinue.classList.toggle("hidden", !hasSave);
    }
    showGameplay(state) {
      this.state = state;
      this.titleOverlay.classList.add("hidden");
      this.uiRoot.classList.remove("hidden");
      this.syncAll();
      if (!this.state.tutorialDone) {
        this.renderTutorial();
      } else {
        this.tutorialBanner.classList.remove("visible");
      }
    }
    updateState(state) {
      this.state = state;
      this.syncAll();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.playClick();
        this.bus.emit("ui:startNew");
      });
      this.btnContinue.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.playClick();
        this.bus.emit("ui:continueSaved");
      });
      document.querySelectorAll(".case-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          const id = tab.dataset.case;
          this.sound.playClick();
          this.closeInspector();
          this.bus.emit("ui:selectCase", id);
        });
      });
      this.zoomSlider.addEventListener("input", () => {
        const z = Number(this.zoomSlider.value) / 100;
        this.bus.emit("ui:zoomInput", z);
      });
      this.btnZoomMicro.addEventListener("click", () => {
        this.sound.playClick();
        this.bus.emit("ui:zoomInput", 0.1);
      });
      this.btnZoomMacro.addEventListener("click", () => {
        this.sound.playClick();
        this.bus.emit("ui:zoomInput", 0.9);
      });
      this.btnZoomMinus.addEventListener("click", () => {
        const next = Math.max(0, (Number(this.zoomSlider.value) - 18) / 100);
        this.bus.emit("ui:zoomInput", next);
      });
      this.btnZoomPlus.addEventListener("click", () => {
        const next = Math.min(1, (Number(this.zoomSlider.value) + 18) / 100);
        this.bus.emit("ui:zoomInput", next);
      });
      this.btnInterview.addEventListener("click", () => {
        this.sound.playClick();
        this.openInterviewLog();
      });
      this.btnClueBoard.addEventListener("click", () => {
        this.sound.playClick();
        this.openClueBoard();
      });
      this.btnSolveCase.addEventListener("click", () => {
        this.sound.playClick();
        this.openLinkAndPolicyModal();
      });
      this.btnCloseInspector.addEventListener("click", () => {
        this.sound.playClick();
        this.closeInspector();
      });
      this.btnPolicyMap.addEventListener("click", () => {
        this.sound.playClick();
        this.openPolicyMapModal();
      });
      this.btnSummit.addEventListener("click", () => {
        this.sound.playClick();
        this.openSummitModal();
      });
      this.btnGlossary.addEventListener("click", () => {
        this.sound.playClick();
        this.openGlossaryModal();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.sound.toggleMute();
        this.btnMute.textContent = muted ? "Sound Off" : "Sound On";
      });
      this.btnTutorialSkip.addEventListener("click", () => {
        this.sound.playClick();
        this.state.tutorialDone = true;
        this.tutorialBanner.classList.remove("visible");
        this.bus.emit("ui:tutorialFinished");
      });
      this.btnTutorialNext.addEventListener("click", () => {
        this.sound.playClick();
        this.advanceTutorial();
      });
      this.btnCloseModal.addEventListener("click", () => {
        this.sound.playClick();
        this.closeModal();
      });
      this.modalBackdrop.addEventListener("click", (ev) => {
        if (ev.target === this.modalBackdrop) {
          this.sound.playClick();
          this.closeModal();
        }
      });
    }
    syncAll() {
      if (!this.state) return;
      this.btnMute.textContent = this.sound.isMuted() ? "Sound Off" : "Sound On";
      const m = this.state.metrics;
      const avg = Math.round((m.housing + m.education + m.health + m.trust) / 4);
      this.hudScore.textContent = `${avg}%`;
      document.querySelectorAll(".case-tab").forEach((tab) => {
        const id = tab.dataset.case;
        tab.classList.toggle("active", id === this.state.activeCase);
        tab.classList.toggle("solved", this.state.cases[id].solved);
      });
      const solvedCount = CASE_ORDER.filter((id) => this.state.cases[id].solved).length;
      this.btnSummit.classList.toggle("highlight", solvedCount === 3 && !this.state.summitCompleted);
      this.btnSummit.textContent = this.state.summitCompleted ? "Summit \u2713" : solvedCount === 3 ? "Join Summit!" : `Summit (${solvedCount}/3)`;
      const c = CASE_STUDIES[this.state.activeCase];
      const prog = this.state.cases[this.state.activeCase];
      this.residentAvatar.src = c.residentPortrait;
      this.residentAvatar.alt = c.residentName;
      this.caseTitle.textContent = c.title;
      this.caseSub.textContent = prog.solved ? `${c.domain} \u2022 Solved! Policy added to map` : `${c.domain} \u2022 Inspect Micro & Macro clues`;
      const microFound = c.clues.filter(
        (cl) => cl.scale === "micro" && prog.discoveredClues.includes(cl.id)
      ).length;
      const macroFound = c.clues.filter(
        (cl) => cl.scale === "macro" && prog.discoveredClues.includes(cl.id)
      ).length;
      this.microCount.textContent = `${microFound}/3`;
      this.macroCount.textContent = `${macroFound}/3`;
      const readyToSolve = microFound >= 2 && macroFound >= 2;
      this.btnSolveCase.classList.toggle("hidden", !readyToSolve && !prog.solved);
      this.btnSolveCase.textContent = prog.solved ? "Review Policy" : "Link & Solve";
      this.syncZoomDisplay(this.state.zoom);
    }
    syncZoomDisplay(zoom) {
      const pct = Math.round(zoom * 100);
      if (Number(this.zoomSlider.value) !== pct) {
        this.zoomSlider.value = String(pct);
      }
      this.btnZoomMicro.classList.remove("micro-active");
      this.btnZoomMacro.classList.remove("macro-active");
      if (zoom < 0.4) {
        this.btnZoomMicro.classList.add("micro-active");
        this.zoomReadout.textContent = "1 : 1 Person (Micro)";
      } else if (zoom > 0.6) {
        this.btnZoomMacro.classList.add("macro-active");
        this.zoomReadout.textContent = "1 : 100,000 Town (Macro)";
      } else {
        this.zoomReadout.textContent = "Sociological Bridge";
      }
    }
    showClueInspector(clue) {
      const isMicro = clue.scale === "micro";
      this.inspectorTag.className = `scale-tag ${isMicro ? "micro" : "macro"}`;
      this.inspectorTag.textContent = isMicro ? "Micro \u2022 Personal Biography" : "Macro \u2022 Public Structure";
      this.inspectorTitle.textContent = clue.title;
      let html = `<p><strong>${clue.summary}</strong></p><p>${clue.detail}</p>`;
      if (clue.quote) {
        html += `<div class="inspector-quote">${clue.quote}</div>`;
      }
      if (clue.dataStat) {
        html += `<div class="inspector-stat">${clue.dataStat}</div>`;
      }
      this.inspectorBody.innerHTML = html;
      this.tutorialBanner.classList.remove("visible");
      this.inspectorCard.classList.add("open");
      if (this.state && !this.state.tutorialDone && this.state.tutorialStep === 2) {
        this.state.tutorialStep = 3;
      }
    }
    openInterviewLog() {
      const c = CASE_STUDIES[this.state.activeCase];
      this.inspectorTag.className = "scale-tag micro";
      this.inspectorTag.textContent = `Resident Interview Log \u2022 ${c.residentName}`;
      this.inspectorTitle.textContent = c.residentRole;
      let html = `<p>${c.interviewIntro}</p>`;
      for (const line of c.interviewLines) {
        html += `<div class="inspector-quote"><strong>${line.speaker}:</strong> ${line.text}</div>`;
      }
      html += `<button id="btn-jump-micro" class="btn btn-secondary btn-sm" style="margin-top:6px;">Zoom to ${c.residentName}'s Home</button>`;
      this.inspectorBody.innerHTML = html;
      this.tutorialBanner.classList.remove("visible");
      this.inspectorCard.classList.add("open");
      const jumpBtn = document.getElementById("btn-jump-micro");
      jumpBtn?.addEventListener("click", () => {
        this.sound.playClick();
        this.bus.emit("ui:zoomInput", 0.1);
      });
    }
    openClueBoard() {
      const c = CASE_STUDIES[this.state.activeCase];
      const prog = this.state.cases[this.state.activeCase];
      this.inspectorTag.className = "scale-tag macro";
      this.inspectorTag.textContent = `Town Data & Clue Board \u2022 ${c.domain}`;
      this.inspectorTitle.textContent = "Collected Evidence";
      let html = `<p>Tap any clue below to zoom straight to its scale and inspect the evidence:</p>`;
      for (const cl of c.clues) {
        const found = prog.discoveredClues.includes(cl.id);
        html += `
        <div class="clue-list-item ${found ? "found" : ""}" data-clue-id="${cl.id}">
          <div>
            <strong>${cl.label}</strong>
            <div style="font-size:12px;color:#4c5d6b;">${cl.scale === "micro" ? "Micro (Personal)" : "Macro (Town)"}</div>
          </div>
          <span class="badge">${found ? "Found \u2713" : "Inspect"}</span>
        </div>
      `;
      }
      this.inspectorBody.innerHTML = html;
      this.tutorialBanner.classList.remove("visible");
      this.inspectorCard.classList.add("open");
      this.inspectorBody.querySelectorAll(".clue-list-item").forEach((item) => {
        item.addEventListener("click", () => {
          const clueId = item.dataset.clueId;
          const clue = c.clues.find((x) => x.id === clueId);
          if (!clue) return;
          this.bus.emit("ui:zoomInput", clue.scale === "micro" ? 0.1 : 0.9);
          this.bus.emit("scene:clueClicked", clue);
        });
      });
    }
    closeInspector() {
      this.inspectorCard.classList.remove("open");
      if (this.state && !this.state.tutorialDone) {
        this.renderTutorial();
      }
    }
    renderTutorial() {
      const step = TUTORIAL_STEPS[this.state.tutorialStep];
      if (!step) {
        this.tutorialBanner.classList.remove("visible");
        return;
      }
      this.tutorialStepTag.textContent = step.tag;
      this.tutorialTitle.textContent = step.title;
      this.tutorialText.textContent = step.text;
      this.btnTutorialNext.textContent = step.actionLabel;
      this.tutorialBanner.classList.add("visible");
    }
    notifyZoomMovedInTutorial(zoom) {
      if (!this.state || this.state.tutorialDone) return;
      if (this.state.tutorialStep === 1 && zoom >= 0.65) {
        this.state.tutorialStep = 2;
        this.renderTutorial();
      }
    }
    advanceTutorial() {
      if (this.state.tutorialStep === 0) {
        this.state.tutorialStep = 1;
        this.renderTutorial();
        return;
      }
      if (this.state.tutorialStep === 1) {
        this.bus.emit("ui:zoomInput", 0.88);
        this.state.tutorialStep = 2;
        this.renderTutorial();
        return;
      }
      if (this.state.tutorialStep === 2) {
        const firstMacro = CASE_STUDIES[this.state.activeCase].clues.find((c) => c.scale === "macro");
        if (firstMacro) {
          this.bus.emit("scene:clueClicked", firstMacro);
        }
        this.state.tutorialStep = 3;
        this.renderTutorial();
        return;
      }
      this.state.tutorialDone = true;
      this.tutorialBanner.classList.remove("visible");
      this.bus.emit("ui:tutorialFinished");
    }
    /** Auto-triggered concept popup when a new sociological term is encountered */
    maybeShowConceptPopup(id) {
      if (!this.state || this.state.seenConcepts.includes(id)) return false;
      this.state.seenConcepts.push(id);
      this.sound.playPopup();
      const def = CONCEPTS[id];
      this.modalTag.className = "scale-tag macro";
      this.modalTag.textContent = `New Concept \u2022 ${def.shortTag}`;
      this.modalTitle.textContent = def.term;
      this.modalContent.innerHTML = `
      <p class="modal-lead">${def.plainDefinition}</p>
      <div class="concept-example">
        <strong>In Everyday Life:</strong><br>${def.everydayExample}
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button id="btn-concept-ok" class="btn btn-primary">Got It!</button>
      </div>
    `;
      this.openModal();
      document.getElementById("btn-concept-ok")?.addEventListener("click", () => {
        this.sound.playClick();
        this.closeModal();
      });
      this.bus.emit("ui:conceptSeen", id);
      return true;
    }
    openLinkAndPolicyModal() {
      const c = CASE_STUDIES[this.state.activeCase];
      const prog = this.state.cases[this.state.activeCase];
      if (!prog.linked) {
        this.renderLinkStep(c.id);
      } else {
        this.renderPolicyStep(c.id);
      }
    }
    renderLinkStep(caseId) {
      const c = CASE_STUDIES[caseId];
      this.modalTag.className = "scale-tag micro";
      this.modalTag.textContent = `Step 1 \u2022 Connect Micro & Macro (${c.domain})`;
      this.modalTitle.textContent = "Link Personal Trouble to Public Issue";
      let optionsHtml = "";
      for (const opt of c.linkOptions) {
        optionsHtml += `
        <button class="option-card" data-link-id="${opt.id}">
          <strong>${opt.title}</strong>
          <span>${opt.description}</span>
        </button>
      `;
      }
      this.modalContent.innerHTML = `
      <p class="modal-lead">${c.linkPrompt}</p>
      <div class="option-list">${optionsHtml}</div>
      <div id="link-feedback" class="feedback-box"></div>
    `;
      this.openModal();
      this.modalContent.querySelectorAll(".option-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          const opt = c.linkOptions.find((o) => o.id === btn.dataset.linkId);
          if (!opt) return;
          const fb = document.getElementById("link-feedback");
          if (opt.isCorrect) {
            this.sound.playLink();
            btn.classList.add("correct");
            fb.className = "feedback-box visible success";
            fb.innerHTML = `<strong>Connection Unlocked!</strong> ${opt.feedback}
            <div style="margin-top:10px;"><button id="btn-to-policy" class="btn btn-primary btn-sm">Choose Systemic Policy \u2192</button></div>`;
            this.bus.emit("ui:caseLinked", caseId);
            document.getElementById("btn-to-policy")?.addEventListener("click", () => {
              this.sound.playClick();
              this.renderPolicyStep(caseId);
            });
          } else {
            this.sound.playNudge();
            btn.classList.add("nudge");
            fb.className = "feedback-box visible info";
            fb.textContent = opt.feedback;
          }
        });
      });
    }
    renderPolicyStep(caseId) {
      const c = CASE_STUDIES[caseId];
      const prog = this.state.cases[caseId];
      this.modalTag.className = "scale-tag macro";
      this.modalTag.textContent = `Step 2 \u2022 Structural Solution (${c.domain})`;
      this.modalTitle.textContent = "Select a Public Policy for Alderbrook";
      let optionsHtml = "";
      for (const pol of c.policies) {
        const selected = prog.chosenPolicyId === pol.id ? "selected" : "";
        optionsHtml += `
        <button class="option-card ${selected}" data-policy-id="${pol.id}">
          <strong>${pol.title}</strong>
          <span>${pol.summary}</span>
        </button>
      `;
      }
      this.modalContent.innerHTML = `
      <p class="modal-lead">${c.policyPrompt}</p>
      <div class="option-list">${optionsHtml}</div>
      <div id="policy-feedback" class="feedback-box"></div>
    `;
      this.openModal();
      this.modalContent.querySelectorAll(".option-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pol = c.policies.find((p) => p.id === btn.dataset.policyId);
          if (!pol) return;
          this.modalContent.querySelectorAll(".option-card").forEach((el) => el.classList.remove("selected", "correct", "nudge"));
          btn.classList.add(pol.kind === "systemic" ? "correct" : "nudge");
          if (pol.kind === "systemic") {
            this.sound.playPolicy();
          } else {
            this.sound.playClick();
          }
          this.bus.emit("ui:policyChosen", { caseId, policyId: pol.id });
          const fb = document.getElementById("policy-feedback");
          fb.className = `feedback-box visible ${pol.kind === "systemic" ? "success" : "info"}`;
          const nextUnsolved = CASE_ORDER.find((id) => id !== caseId && !this.state.cases[id].solved);
          const nextBtnHtml = nextUnsolved ? `<button id="btn-next-case" class="btn btn-primary btn-sm">Next Case: ${CASE_STUDIES[nextUnsolved].domain} \u2192</button>` : `<button id="btn-open-map-after" class="btn btn-amber btn-sm">View Town Policy Map \u2192</button>`;
          fb.innerHTML = `
          <strong>${pol.unlockedPolicyName}</strong><br>${pol.feedback}
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
            ${nextBtnHtml}
            <button id="btn-done-policy" class="btn btn-secondary btn-sm">Back to Lens</button>
          </div>
        `;
          document.getElementById("btn-next-case")?.addEventListener("click", () => {
            this.sound.playClick();
            this.closeModal();
            if (nextUnsolved) this.bus.emit("ui:selectCase", nextUnsolved);
          });
          document.getElementById("btn-open-map-after")?.addEventListener("click", () => {
            this.sound.playClick();
            this.openPolicyMapModal();
          });
          document.getElementById("btn-done-policy")?.addEventListener("click", () => {
            this.sound.playClick();
            this.closeModal();
          });
        });
      });
    }
    openPolicyMapModal() {
      const hSolved = this.state.cases.housing.solved;
      const eSolved = this.state.cases.education.solved;
      const heSolved = this.state.cases.health.solved;
      const solvedCount = [hSolved, eSolved, heSolved].filter(Boolean).length;
      const getPolicyName = (id) => {
        const pid = this.state.cases[id].chosenPolicyId;
        const found = CASE_STUDIES[id].policies.find((p) => p.id === pid);
        return found ? found.unlockedPolicyName : "Investigate Case to Unlock";
      };
      this.modalTag.className = "scale-tag macro";
      this.modalTag.textContent = `Town Policy Map \u2022 ${solvedCount}/3 Systems Connected`;
      this.modalTitle.textContent = "How Alderbrook\u2019s Systems Connect";
      const m = this.state.metrics;
      this.modalContent.innerHTML = `
      <p class="modal-lead">
        No public issue stands alone. Solving each case study lights up how housing, schools, transit, jobs, and clean air reinforce one another across Alderbrook.
      </p>
      <div class="policy-map-wrap">
        <svg viewBox="0 0 600 250" role="img" aria-label="Alderbrook Town Policy Map">
          <!-- Connection lines -->
          <line x1="102" y1="88" x2="300" y2="52" stroke="${hSolved && eSolved ? "#1e7f7c" : "#c6bfb0"}" stroke-width="${hSolved && eSolved ? 5 : 2.5}" stroke-dasharray="${hSolved && eSolved ? "" : "6 6"}" />
          <line x1="300" y1="52" x2="498" y2="88" stroke="${eSolved && heSolved ? "#1e7f7c" : "#c6bfb0"}" stroke-width="${eSolved && heSolved ? 5 : 2.5}" stroke-dasharray="${eSolved && heSolved ? "" : "6 6"}" />
          <line x1="102" y1="88" x2="498" y2="88" stroke="${hSolved && heSolved ? "#d9822b" : "#c6bfb0"}" stroke-width="${hSolved && heSolved ? 4 : 2}" stroke-dasharray="${hSolved && heSolved ? "" : "6 6"}" />
          <line x1="102" y1="88" x2="300" y2="192" stroke="${hSolved ? "#2e8b57" : "#c6bfb0"}" stroke-width="${hSolved ? 4 : 2}" />
          <line x1="300" y1="52" x2="300" y2="192" stroke="${eSolved ? "#2e8b57" : "#c6bfb0"}" stroke-width="${eSolved ? 4 : 2}" />
          <line x1="498" y1="88" x2="300" y2="192" stroke="${heSolved ? "#2e8b57" : "#c6bfb0"}" stroke-width="${heSolved ? 4 : 2}" />

          <!-- Housing Node -->
          <rect x="16" y="54" width="172" height="76" rx="14" fill="${hSolved ? "#e1f6e9" : "#fffdf8"}" stroke="${hSolved ? "#2e8b57" : "#d9822b"}" stroke-width="2.5" />
          <text x="102" y="81" text-anchor="middle" font-family="SpectralDisplay, serif" font-size="14.5" font-weight="700" fill="#22303c">Housing &amp; Jobs</text>
          <text x="102" y="103" text-anchor="middle" font-family="VarelaBody, sans-serif" font-size="11" fill="#4c5d6b">${getPolicyName("housing")}</text>

          <!-- Education Node -->
          <rect x="214" y="14" width="172" height="76" rx="14" fill="${eSolved ? "#e1f6e9" : "#fffdf8"}" stroke="${eSolved ? "#2e8b57" : "#1e7f7c"}" stroke-width="2.5" />
          <text x="300" y="41" text-anchor="middle" font-family="SpectralDisplay, serif" font-size="14.5" font-weight="700" fill="#22303c">Education &amp; Wi-Fi</text>
          <text x="300" y="63" text-anchor="middle" font-family="VarelaBody, sans-serif" font-size="11" fill="#4c5d6b">${getPolicyName("education")}</text>

          <!-- Health Node -->
          <rect x="412" y="54" width="172" height="76" rx="14" fill="${heSolved ? "#e1f6e9" : "#fffdf8"}" stroke="${heSolved ? "#2e8b57" : "#c85a3a"}" stroke-width="2.5" />
          <text x="498" y="81" text-anchor="middle" font-family="SpectralDisplay, serif" font-size="14.5" font-weight="700" fill="#22303c">Health &amp; Air</text>
          <text x="498" y="103" text-anchor="middle" font-family="VarelaBody, sans-serif" font-size="11" fill="#4c5d6b">${getPolicyName("health")}</text>

          <!-- Central Alderbrook Hub -->
          <rect x="195" y="158" width="210" height="68" rx="16" fill="#22303c" />
          <text x="300" y="185" text-anchor="middle" font-family="SpectralDisplay, serif" font-size="15" font-weight="700" fill="#faf6ee">Alderbrook Community</text>
          <text x="300" y="207" text-anchor="middle" font-family="SpaceData, monospace" font-size="11.5" fill="#f5d77f">${solvedCount === 3 ? "Ready for Community Summit!" : `${3 - solvedCount} Case(s) Remaining`}</text>
        </svg>
      </div>
      <div class="meter-grid">
        ${this.renderMeter("Housing Stability", m.housing)}
        ${this.renderMeter("Education Equity", m.education)}
        ${this.renderMeter("Community Health", m.health)}
        ${this.renderMeter("Civic Trust", m.trust)}
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:8px;">
        ${solvedCount === 3 ? '<button id="btn-launch-summit" class="btn btn-amber">Launch Community Summit \u2192</button>' : ""}
        <button id="btn-close-map" class="btn btn-secondary">Close Map</button>
      </div>
    `;
      this.openModal();
      document.getElementById("btn-launch-summit")?.addEventListener("click", () => {
        this.sound.playClick();
        this.openSummitModal();
      });
      document.getElementById("btn-close-map")?.addEventListener("click", () => {
        this.sound.playClick();
        this.closeModal();
      });
    }
    openSummitModal() {
      const solvedCount = CASE_ORDER.filter((id) => this.state.cases[id].solved).length;
      if (solvedCount < 3 && !this.state.summitCompleted) {
        this.modalTag.className = "scale-tag micro";
        this.modalTag.textContent = "Community Summit \u2022 Locked";
        this.modalTitle.textContent = "Complete All 3 Case Studies First";
        this.modalContent.innerHTML = `
        <p class="modal-lead">
          Before advising the Alderbrook Community Summit, investigate and solve all three case studies
          (<strong>Housing</strong>, <strong>Education</strong>, and <strong>Health</strong>) so your policy recommendations are backed by real evidence.
        </p>
        <p style="font-size:14px;">Progress so far: <strong>${solvedCount} of 3 cases solved</strong>.</p>
        <div style="display:flex;justify-content:flex-end;margin-top:14px;">
          <button id="btn-summit-back" class="btn btn-primary">Return to Investigation</button>
        </div>
      `;
        this.openModal();
        document.getElementById("btn-summit-back")?.addEventListener("click", () => {
          this.sound.playClick();
          this.closeModal();
        });
        return;
      }
      this.summitRoundIndex = 0;
      this.summitPendingScore = 0;
      this.renderSummitRound();
    }
    renderSummitRound() {
      const round = SUMMIT_ROUNDS[this.summitRoundIndex];
      if (!round) {
        this.renderSummitSummary();
        return;
      }
      this.modalTag.className = "scale-tag macro";
      this.modalTag.textContent = `Community Summit \u2022 Debate ${this.summitRoundIndex + 1} of ${SUMMIT_ROUNDS.length}`;
      this.modalTitle.textContent = round.topic;
      let choicesHtml = "";
      for (const ch of round.choices) {
        choicesHtml += `
        <button class="option-card" data-summit-choice="${ch.id}">
          <strong>${ch.label}</strong>
          <span>${ch.description}</span>
        </button>
      `;
      }
      this.modalContent.innerHTML = `
      <div class="inspector-quote"><strong>${round.speaker}:</strong> ${round.dilemma}</div>
      <div class="option-list">${choicesHtml}</div>
      <div id="summit-feedback" class="feedback-box"></div>
    `;
      this.openModal();
      let voted = false;
      this.modalContent.querySelectorAll(".option-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (voted) return;
          voted = true;
          const ch = round.choices.find((x) => x.id === btn.dataset.summitChoice);
          if (!ch) return;
          btn.classList.add(ch.approach === "systemic" ? "correct" : "nudge");
          if (ch.approach === "systemic") {
            this.sound.playPolicy();
            this.summitPendingScore += 35;
          } else if (ch.approach === "compromise") {
            this.sound.playClick();
            this.summitPendingScore += 18;
          } else {
            this.sound.playNudge();
            this.summitPendingScore += 5;
          }
          this.bus.emit("ui:summitVote", ch.deltas);
          const fb = document.getElementById("summit-feedback");
          fb.className = `feedback-box visible ${ch.approach === "systemic" ? "success" : "info"}`;
          fb.innerHTML = `
          <strong>Town Hall Outcome:</strong> ${ch.outcome}
          <div style="margin-top:10px;">
            <button id="btn-summit-next" class="btn btn-primary btn-sm">
              ${this.summitRoundIndex + 1 < SUMMIT_ROUNDS.length ? "Next Debate Motion \u2192" : "See Alderbrook Future Report \u2192"}
            </button>
          </div>
        `;
          document.getElementById("btn-summit-next")?.addEventListener("click", () => {
            this.sound.playClick();
            this.summitRoundIndex += 1;
            this.renderSummitRound();
          });
        });
      });
    }
    renderSummitSummary() {
      this.sound.playPolicy();
      this.bus.emit("ui:summitCompleted", this.summitPendingScore);
      const m = this.state.metrics;
      const avg = Math.round((m.housing + m.education + m.health + m.trust) / 4);
      const verdict = avg >= 80 ? "Thriving Systemic Renewal! By pairing individual empathy with structural solutions, Alderbrook transformed into a resilient, equitable town." : avg >= 60 ? "Steady Civic Progress! Your policies eased immediate pressures, though deeper structural reforms could help even more neighbors." : "Unfinished Work! Individual tips alone could not fix town-wide structural gaps\u2014try replaying to test stronger systemic policies.";
      this.modalTag.className = "scale-tag macro";
      this.modalTag.textContent = "Alderbrook Future Report";
      this.modalTitle.textContent = `Community Well-Being: ${avg}%`;
      this.modalContent.innerHTML = `
      <p class="modal-lead">${verdict}</p>
      <div class="meter-grid">
        ${this.renderMeter("Housing Stability", m.housing)}
        ${this.renderMeter("Education Equity", m.education)}
        ${this.renderMeter("Community Health", m.health)}
        ${this.renderMeter("Civic Trust", m.trust)}
      </div>
      <div class="concept-example">
        <strong>Sociologist Takeaway:</strong> Whenever thousands of residents face the same struggle at once, zooming out with the Sociological Imagination reveals structural solutions that lift the entire community.
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
        <button id="btn-replay-all" class="btn btn-secondary">Start Fresh Run</button>
        <button id="btn-keep-exploring" class="btn btn-primary">Keep Exploring Alderbrook</button>
      </div>
    `;
      document.getElementById("btn-replay-all")?.addEventListener("click", () => {
        this.sound.playClick();
        this.closeModal();
        this.bus.emit("ui:startNew");
      });
      document.getElementById("btn-keep-exploring")?.addEventListener("click", () => {
        this.sound.playClick();
        this.closeModal();
      });
    }
    openGlossaryModal() {
      this.modalTag.className = "scale-tag macro";
      this.modalTag.textContent = "Plain-Language Guide";
      this.modalTitle.textContent = "Sociology Concepts Glossary";
      let cards = "";
      for (const id of CONCEPT_ORDER) {
        const def = CONCEPTS[id];
        cards += `
        <div class="option-card" style="cursor:default;">
          <strong>${def.term} <span style="font-size:12px;color:#1e7f7c;font-weight:400;">(${def.shortTag})</span></strong>
          <span>${def.plainDefinition}<br><em>Example: ${def.everydayExample}</em></span>
        </div>
      `;
      }
      this.modalContent.innerHTML = `<div class="option-list">${cards}</div>`;
      this.openModal();
    }
    renderMeter(label, value) {
      const v = Math.max(0, Math.min(100, Math.round(value)));
      return `
      <div class="meter-box">
        <div class="meter-box-head"><span>${label}</span><span>${v}%</span></div>
        <div class="meter-track"><div class="meter-fill" style="width:${v}%;"></div></div>
      </div>
    `;
    }
    openModal() {
      this.modalBackdrop.classList.add("open");
    }
    closeModal() {
      this.modalBackdrop.classList.remove("open");
    }
  };

  // src/main.ts
  var SAVE_KEY = "social_lens_save_v1";
  function createDefaultSave() {
    return {
      schemaVersion: 1,
      activeCase: "housing",
      zoom: 0.12,
      tutorialStep: 0,
      tutorialDone: false,
      seenConcepts: [],
      cases: {
        housing: { discoveredClues: [], linked: false, chosenPolicyId: null, solved: false },
        education: { discoveredClues: [], linked: false, chosenPolicyId: null, solved: false },
        health: { discoveredClues: [], linked: false, chosenPolicyId: null, solved: false }
      },
      summitCompleted: false,
      summitScore: 0,
      metrics: {
        housing: 34,
        education: 38,
        health: 36,
        trust: 32
      }
    };
  }
  function hydrateSave(raw) {
    const def = createDefaultSave();
    if (!raw || typeof raw !== "object") return def;
    const r = raw;
    const activeCase = r.activeCase && CASE_ORDER.includes(r.activeCase) ? r.activeCase : def.activeCase;
    const cases = { ...def.cases };
    if (r.cases && typeof r.cases === "object") {
      for (const id of CASE_ORDER) {
        const c = r.cases[id];
        if (c && typeof c === "object") {
          cases[id] = {
            discoveredClues: Array.isArray(c.discoveredClues) ? [...c.discoveredClues] : [],
            linked: Boolean(c.linked),
            chosenPolicyId: typeof c.chosenPolicyId === "string" ? c.chosenPolicyId : null,
            solved: Boolean(c.solved)
          };
        }
      }
    }
    const clampM = (v, fb) => typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : fb;
    return {
      schemaVersion: 1,
      activeCase,
      zoom: typeof r.zoom === "number" && Number.isFinite(r.zoom) ? Math.max(0, Math.min(1, r.zoom)) : def.zoom,
      tutorialStep: typeof r.tutorialStep === "number" && Number.isFinite(r.tutorialStep) ? r.tutorialStep : def.tutorialStep,
      tutorialDone: Boolean(r.tutorialDone),
      seenConcepts: Array.isArray(r.seenConcepts) ? r.seenConcepts : [],
      cases,
      summitCompleted: Boolean(r.summitCompleted),
      summitScore: typeof r.summitScore === "number" && Number.isFinite(r.summitScore) ? r.summitScore : 0,
      metrics: {
        housing: clampM(r.metrics?.housing, def.metrics.housing),
        education: clampM(r.metrics?.education, def.metrics.education),
        health: clampM(r.metrics?.health, def.metrics.health),
        trust: clampM(r.metrics?.trust, def.metrics.trust)
      }
    };
  }
  async function bootstrap() {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const bus = new eventemitter3_default();
    const sound = new SoundController();
    void sound.preload();
    const hud = new HudController(bus, sound);
    const savedRaw = await loadState(SAVE_KEY, null);
    const hasMeaningfulSave = Boolean(
      savedRaw && typeof savedRaw === "object" && (savedRaw.tutorialDone || CASE_ORDER.some((id) => (savedRaw.cases?.[id]?.discoveredClues?.length ?? 0) > 0))
    );
    let state = hasMeaningfulSave ? hydrateSave(savedRaw) : createDefaultSave();
    let screen = "title";
    let paused = false;
    const lensScene = new LensScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#1d3240",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [lensScene]
    });
    lensScene.bus = bus;
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    const computeAverageScore = () => {
      const m = state.metrics;
      return Math.round((m.housing + m.education + m.health + m.trust) / 4);
    };
    const countSolvedCases = () => CASE_ORDER.filter((id) => state.cases[id].solved).length;
    const countTotalClues = () => CASE_ORDER.reduce((acc, id) => acc + state.cases[id].discoveredClues.length, 0);
    const persistCheckpoint = () => {
      void saveState(SAVE_KEY, state);
    };
    const syncWindowHandle = () => {
      const z = state.zoom;
      const scaleMode = z < 0.4 ? "micro" : z > 0.6 ? "macro" : "bridge";
      if (window.game) {
        window.game.state = {
          screen,
          score: computeAverageScore(),
          lives: 3,
          player: {
            activeCase: state.activeCase,
            zoom: Math.round(z * 100) / 100,
            scaleMode,
            solvedCases: countSolvedCases(),
            discoveredClues: countTotalClues(),
            tutorialStep: state.tutorialStep,
            summitCompleted: state.summitCompleted
          }
        };
      }
    };
    const applyZoom = (z, playHum = true) => {
      const clamped = Math.max(0, Math.min(1, z));
      state.zoom = clamped;
      lensScene.setTargetZoom(clamped);
      hud.syncZoomDisplay(clamped);
      hud.notifyZoomMovedInTutorial(clamped);
      if (playHum && screen === "playing") {
        sound.pulseZoomHum(clamped);
      }
      if (screen === "playing" && state.tutorialDone) {
        if (clamped >= 0.72) {
          hud.maybeShowConceptPopup("public_issue");
        } else if (clamped >= 0.42 && clamped <= 0.58) {
          hud.maybeShowConceptPopup("sociological_imagination");
        }
      }
      syncWindowHandle();
    };
    const selectCase = (caseId) => {
      state.activeCase = caseId;
      lensScene.setCase(caseId, state.cases[caseId].discoveredClues);
      hud.updateState(state);
      persistCheckpoint();
      syncWindowHandle();
    };
    const enterGameplay = (reset) => {
      if (reset) {
        state = createDefaultSave();
        void deleteState(SAVE_KEY);
      }
      screen = "playing";
      lensScene.setTitleMode(false);
      lensScene.setCase(state.activeCase, state.cases[state.activeCase].discoveredClues);
      lensScene.setTargetZoom(state.zoom);
      hud.showGameplay(state);
      syncWindowHandle();
    };
    bus.on("scene:ready", () => {
      lensScene.setTitleMode(true);
      hud.updateState(state);
      hud.enableStart(hasMeaningfulSave);
      syncWindowHandle();
    });
    bus.on("ui:startNew", () => enterGameplay(true));
    bus.on("ui:continueSaved", () => enterGameplay(false));
    bus.on("ui:zoomInput", (z) => applyZoom(z, true));
    bus.on("scene:zoomChanged", (z) => applyZoom(z, true));
    bus.on("ui:selectCase", (caseId) => selectCase(caseId));
    bus.on("scene:clueClicked", (clue) => {
      const prog = state.cases[state.activeCase];
      const isNew = !prog.discoveredClues.includes(clue.id);
      if (isNew) {
        prog.discoveredClues.push(clue.id);
        lensScene.setDiscoveredClues(prog.discoveredClues);
        sound.playClue();
        persistCheckpoint();
      } else {
        sound.playClick();
      }
      hud.updateState(state);
      hud.showClueInspector(clue);
      if (state.tutorialDone) {
        if (clue.scale === "micro") {
          hud.maybeShowConceptPopup("personal_trouble");
        } else {
          hud.maybeShowConceptPopup("public_issue");
        }
      }
      syncWindowHandle();
    });
    bus.on("ui:tutorialFinished", () => {
      persistCheckpoint();
      hud.maybeShowConceptPopup("sociological_imagination");
      syncWindowHandle();
    });
    bus.on("ui:conceptSeen", () => {
      persistCheckpoint();
    });
    bus.on("ui:caseLinked", (caseId) => {
      state.cases[caseId].linked = true;
      persistCheckpoint();
      syncWindowHandle();
    });
    bus.on("ui:policyChosen", ({ caseId, policyId }) => {
      const prog = state.cases[caseId];
      const caseData = CASE_STUDIES[caseId];
      const prevPol = caseData.policies.find((p) => p.id === prog.chosenPolicyId);
      const nextPol = caseData.policies.find((p) => p.id === policyId);
      if (!nextPol) return;
      if (prevPol) {
        state.metrics.housing -= prevPol.wellBeingDelta.housing;
        state.metrics.education -= prevPol.wellBeingDelta.education;
        state.metrics.health -= prevPol.wellBeingDelta.health;
        state.metrics.trust -= prevPol.wellBeingDelta.trust;
      }
      state.metrics.housing = Math.max(0, Math.min(100, state.metrics.housing + nextPol.wellBeingDelta.housing));
      state.metrics.education = Math.max(0, Math.min(100, state.metrics.education + nextPol.wellBeingDelta.education));
      state.metrics.health = Math.max(0, Math.min(100, state.metrics.health + nextPol.wellBeingDelta.health));
      state.metrics.trust = Math.max(0, Math.min(100, state.metrics.trust + nextPol.wellBeingDelta.trust));
      prog.chosenPolicyId = policyId;
      prog.solved = true;
      hud.updateState(state);
      persistCheckpoint();
      syncWindowHandle();
    });
    bus.on("ui:summitVote", (deltas) => {
      state.metrics.housing = Math.max(0, Math.min(100, state.metrics.housing + deltas.housing));
      state.metrics.education = Math.max(0, Math.min(100, state.metrics.education + deltas.education));
      state.metrics.health = Math.max(0, Math.min(100, state.metrics.health + deltas.health));
      state.metrics.trust = Math.max(0, Math.min(100, state.metrics.trust + deltas.trust));
      hud.updateState(state);
      syncWindowHandle();
    });
    bus.on("ui:summitCompleted", (summitScore) => {
      state.summitCompleted = true;
      state.summitScore = Math.max(state.summitScore, summitScore);
      hud.updateState(state);
      persistCheckpoint();
      syncWindowHandle();
    });
    window.addEventListener("keydown", (ev) => {
      if (screen !== "playing") return;
      if (ev.key === "ArrowRight" || ev.key === "=" || ev.key === "+") {
        applyZoom(state.zoom + 0.08, true);
      } else if (ev.key === "ArrowLeft" || ev.key === "-") {
        applyZoom(state.zoom - 0.08, true);
      } else if (ev.key === "1") {
        selectCase("housing");
      } else if (ev.key === "2") {
        selectCase("education");
      } else if (ev.key === "3") {
        selectCase("health");
      } else if (ev.key === "Escape") {
        hud.closeModal();
        hud.closeInspector();
      }
    });
    const pollGamepad = () => {
      if (screen === "playing" && !paused && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const pad = pads?.[0];
        if (pad) {
          const axis = pad.axes[0] ?? 0;
          if (Math.abs(axis) > 0.22) {
            applyZoom(state.zoom + axis * 0.015, true);
          }
        }
      }
      window.requestAnimationFrame(pollGamepad);
    };
    window.requestAnimationFrame(pollGamepad);
    registerAutoSave(() => ({ [SAVE_KEY]: state }), { intervalMs: 12e3 });
    window.game = {
      state: {
        screen: "title",
        score: computeAverageScore(),
        lives: 3,
        player: {
          activeCase: state.activeCase,
          zoom: state.zoom,
          scaleMode: "micro",
          solvedCases: 0,
          discoveredClues: 0,
          tutorialStep: 0,
          summitCompleted: false
        }
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          lensScene.stepSimulation(dt);
        }
        syncWindowHandle();
      },
      pause() {
        paused = true;
        game.scene.pause("LensScene");
      },
      resume() {
        paused = false;
        game.scene.resume("LensScene");
      },
      setZoom(value) {
        applyZoom(value, false);
      },
      selectCase(id) {
        selectCase(id);
      },
      openPolicyMap() {
        hud.openPolicyMapModal();
      },
      openSummit() {
        hud.openSummitModal();
      }
    };
    syncWindowHandle();
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTh6R041MS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvY2FzZXMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vU291bmRDb250cm9sbGVyLnRzIiwgIi4uL3NyYy9zY2VuZXMvTGVuc1NjZW5lLnRzIiwgIi4uL3NyYy9kYXRhL2NvbmNlcHRzLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIGRlbGV0ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDQVNFX09SREVSLCBDQVNFX1NUVURJRVMgfSBmcm9tICcuL2RhdGEvY2FzZXMnO1xuaW1wb3J0IHsgQ2FzZUlkLCBDbHVlLCBDb25jZXB0SWQsIFNhdmVTdGF0ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8vU291bmRDb250cm9sbGVyJztcbmltcG9ydCB7IExlbnNTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0xlbnNTY2VuZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcblxuY29uc3QgU0FWRV9LRVkgPSAnc29jaWFsX2xlbnNfc2F2ZV92MSc7XG5cbmZ1bmN0aW9uIGNyZWF0ZURlZmF1bHRTYXZlKCk6IFNhdmVTdGF0ZURhdGEge1xuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgYWN0aXZlQ2FzZTogJ2hvdXNpbmcnLFxuICAgIHpvb206IDAuMTIsXG4gICAgdHV0b3JpYWxTdGVwOiAwLFxuICAgIHR1dG9yaWFsRG9uZTogZmFsc2UsXG4gICAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgICBjYXNlczoge1xuICAgICAgaG91c2luZzogeyBkaXNjb3ZlcmVkQ2x1ZXM6IFtdLCBsaW5rZWQ6IGZhbHNlLCBjaG9zZW5Qb2xpY3lJZDogbnVsbCwgc29sdmVkOiBmYWxzZSB9LFxuICAgICAgZWR1Y2F0aW9uOiB7IGRpc2NvdmVyZWRDbHVlczogW10sIGxpbmtlZDogZmFsc2UsIGNob3NlblBvbGljeUlkOiBudWxsLCBzb2x2ZWQ6IGZhbHNlIH0sXG4gICAgICBoZWFsdGg6IHsgZGlzY292ZXJlZENsdWVzOiBbXSwgbGlua2VkOiBmYWxzZSwgY2hvc2VuUG9saWN5SWQ6IG51bGwsIHNvbHZlZDogZmFsc2UgfSxcbiAgICB9LFxuICAgIHN1bW1pdENvbXBsZXRlZDogZmFsc2UsXG4gICAgc3VtbWl0U2NvcmU6IDAsXG4gICAgbWV0cmljczoge1xuICAgICAgaG91c2luZzogMzQsXG4gICAgICBlZHVjYXRpb246IDM4LFxuICAgICAgaGVhbHRoOiAzNixcbiAgICAgIHRydXN0OiAzMixcbiAgICB9LFxuICB9O1xufVxuXG5mdW5jdGlvbiBoeWRyYXRlU2F2ZShyYXc6IHVua25vd24pOiBTYXZlU3RhdGVEYXRhIHtcbiAgY29uc3QgZGVmID0gY3JlYXRlRGVmYXVsdFNhdmUoKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHJldHVybiBkZWY7XG4gIGNvbnN0IHIgPSByYXcgYXMgUGFydGlhbDxTYXZlU3RhdGVEYXRhPjtcbiAgY29uc3QgYWN0aXZlQ2FzZTogQ2FzZUlkID1cbiAgICByLmFjdGl2ZUNhc2UgJiYgQ0FTRV9PUkRFUi5pbmNsdWRlcyhyLmFjdGl2ZUNhc2UpID8gci5hY3RpdmVDYXNlIDogZGVmLmFjdGl2ZUNhc2U7XG5cbiAgY29uc3QgY2FzZXMgPSB7IC4uLmRlZi5jYXNlcyB9O1xuICBpZiAoci5jYXNlcyAmJiB0eXBlb2Ygci5jYXNlcyA9PT0gJ29iamVjdCcpIHtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIENBU0VfT1JERVIpIHtcbiAgICAgIGNvbnN0IGMgPSByLmNhc2VzW2lkXTtcbiAgICAgIGlmIChjICYmIHR5cGVvZiBjID09PSAnb2JqZWN0Jykge1xuICAgICAgICBjYXNlc1tpZF0gPSB7XG4gICAgICAgICAgZGlzY292ZXJlZENsdWVzOiBBcnJheS5pc0FycmF5KGMuZGlzY292ZXJlZENsdWVzKSA/IFsuLi5jLmRpc2NvdmVyZWRDbHVlc10gOiBbXSxcbiAgICAgICAgICBsaW5rZWQ6IEJvb2xlYW4oYy5saW5rZWQpLFxuICAgICAgICAgIGNob3NlblBvbGljeUlkOiB0eXBlb2YgYy5jaG9zZW5Qb2xpY3lJZCA9PT0gJ3N0cmluZycgPyBjLmNob3NlblBvbGljeUlkIDogbnVsbCxcbiAgICAgICAgICBzb2x2ZWQ6IEJvb2xlYW4oYy5zb2x2ZWQpLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGNsYW1wTSA9ICh2OiB1bmtub3duLCBmYjogbnVtYmVyKSA9PlxuICAgIHR5cGVvZiB2ID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHYpKSA6IGZiO1xuXG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBhY3RpdmVDYXNlLFxuICAgIHpvb206IHR5cGVvZiByLnpvb20gPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShyLnpvb20pID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgci56b29tKSkgOiBkZWYuem9vbSxcbiAgICB0dXRvcmlhbFN0ZXA6XG4gICAgICB0eXBlb2Ygci50dXRvcmlhbFN0ZXAgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShyLnR1dG9yaWFsU3RlcCkgPyByLnR1dG9yaWFsU3RlcCA6IGRlZi50dXRvcmlhbFN0ZXAsXG4gICAgdHV0b3JpYWxEb25lOiBCb29sZWFuKHIudHV0b3JpYWxEb25lKSxcbiAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkoci5zZWVuQ29uY2VwdHMpID8gKHIuc2VlbkNvbmNlcHRzIGFzIENvbmNlcHRJZFtdKSA6IFtdLFxuICAgIGNhc2VzLFxuICAgIHN1bW1pdENvbXBsZXRlZDogQm9vbGVhbihyLnN1bW1pdENvbXBsZXRlZCksXG4gICAgc3VtbWl0U2NvcmU6IHR5cGVvZiByLnN1bW1pdFNjb3JlID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUoci5zdW1taXRTY29yZSkgPyByLnN1bW1pdFNjb3JlIDogMCxcbiAgICBtZXRyaWNzOiB7XG4gICAgICBob3VzaW5nOiBjbGFtcE0oci5tZXRyaWNzPy5ob3VzaW5nLCBkZWYubWV0cmljcy5ob3VzaW5nKSxcbiAgICAgIGVkdWNhdGlvbjogY2xhbXBNKHIubWV0cmljcz8uZWR1Y2F0aW9uLCBkZWYubWV0cmljcy5lZHVjYXRpb24pLFxuICAgICAgaGVhbHRoOiBjbGFtcE0oci5tZXRyaWNzPy5oZWFsdGgsIGRlZi5tZXRyaWNzLmhlYWx0aCksXG4gICAgICB0cnVzdDogY2xhbXBNKHIubWV0cmljcz8udHJ1c3QsIGRlZi5tZXRyaWNzLnRydXN0KSxcbiAgICB9LFxuICB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfVxuXG4gIGNvbnN0IGJ1cyA9IG5ldyBFdmVudEVtaXR0ZXIoKTtcbiAgY29uc3Qgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIHZvaWQgc291bmQucHJlbG9hZCgpO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKGJ1cywgc291bmQpO1xuXG4gIGNvbnN0IHNhdmVkUmF3ID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVTdGF0ZURhdGEgfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gIGNvbnN0IGhhc01lYW5pbmdmdWxTYXZlID0gQm9vbGVhbihcbiAgICBzYXZlZFJhdyAmJlxuICAgICAgdHlwZW9mIHNhdmVkUmF3ID09PSAnb2JqZWN0JyAmJlxuICAgICAgKHNhdmVkUmF3LnR1dG9yaWFsRG9uZSB8fFxuICAgICAgICBDQVNFX09SREVSLnNvbWUoKGlkKSA9PiAoc2F2ZWRSYXcuY2FzZXM/LltpZF0/LmRpc2NvdmVyZWRDbHVlcz8ubGVuZ3RoID8/IDApID4gMCkpLFxuICApO1xuXG4gIGxldCBzdGF0ZTogU2F2ZVN0YXRlRGF0YSA9IGhhc01lYW5pbmdmdWxTYXZlID8gaHlkcmF0ZVNhdmUoc2F2ZWRSYXcpIDogY3JlYXRlRGVmYXVsdFNhdmUoKTtcbiAgbGV0IHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBsZXQgcGF1c2VkID0gZmFsc2U7XG5cbiAgY29uc3QgbGVuc1NjZW5lID0gbmV3IExlbnNTY2VuZSgpO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzFkMzI0MCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2xlbnNTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIFBhc3MgYnVzIGludG8gc2NlbmUgYmVmb3JlIGNyZWF0ZSBmaW5pc2hlc1xuICBsZW5zU2NlbmUuYnVzID0gYnVzO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgY29uc3QgY29tcHV0ZUF2ZXJhZ2VTY29yZSA9ICgpOiBudW1iZXIgPT4ge1xuICAgIGNvbnN0IG0gPSBzdGF0ZS5tZXRyaWNzO1xuICAgIHJldHVybiBNYXRoLnJvdW5kKChtLmhvdXNpbmcgKyBtLmVkdWNhdGlvbiArIG0uaGVhbHRoICsgbS50cnVzdCkgLyA0KTtcbiAgfTtcblxuICBjb25zdCBjb3VudFNvbHZlZENhc2VzID0gKCk6IG51bWJlciA9PiBDQVNFX09SREVSLmZpbHRlcigoaWQpID0+IHN0YXRlLmNhc2VzW2lkXS5zb2x2ZWQpLmxlbmd0aDtcbiAgY29uc3QgY291bnRUb3RhbENsdWVzID0gKCk6IG51bWJlciA9PlxuICAgIENBU0VfT1JERVIucmVkdWNlKChhY2MsIGlkKSA9PiBhY2MgKyBzdGF0ZS5jYXNlc1tpZF0uZGlzY292ZXJlZENsdWVzLmxlbmd0aCwgMCk7XG5cbiAgY29uc3QgcGVyc2lzdENoZWNrcG9pbnQgPSAoKTogdm9pZCA9PiB7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHN0YXRlKTtcbiAgfTtcblxuICBjb25zdCBzeW5jV2luZG93SGFuZGxlID0gKCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IHogPSBzdGF0ZS56b29tO1xuICAgIGNvbnN0IHNjYWxlTW9kZSA9IHogPCAwLjQgPyAnbWljcm8nIDogeiA+IDAuNiA/ICdtYWNybycgOiAnYnJpZGdlJztcbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0ge1xuICAgICAgICBzY3JlZW4sXG4gICAgICAgIHNjb3JlOiBjb21wdXRlQXZlcmFnZVNjb3JlKCksXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICBhY3RpdmVDYXNlOiBzdGF0ZS5hY3RpdmVDYXNlLFxuICAgICAgICAgIHpvb206IE1hdGgucm91bmQoeiAqIDEwMCkgLyAxMDAsXG4gICAgICAgICAgc2NhbGVNb2RlLFxuICAgICAgICAgIHNvbHZlZENhc2VzOiBjb3VudFNvbHZlZENhc2VzKCksXG4gICAgICAgICAgZGlzY292ZXJlZENsdWVzOiBjb3VudFRvdGFsQ2x1ZXMoKSxcbiAgICAgICAgICB0dXRvcmlhbFN0ZXA6IHN0YXRlLnR1dG9yaWFsU3RlcCxcbiAgICAgICAgICBzdW1taXRDb21wbGV0ZWQ6IHN0YXRlLnN1bW1pdENvbXBsZXRlZCxcbiAgICAgICAgfSxcbiAgICAgIH07XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFwcGx5Wm9vbSA9ICh6OiBudW1iZXIsIHBsYXlIdW0gPSB0cnVlKTogdm9pZCA9PiB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHopKTtcbiAgICBzdGF0ZS56b29tID0gY2xhbXBlZDtcbiAgICBsZW5zU2NlbmUuc2V0VGFyZ2V0Wm9vbShjbGFtcGVkKTtcbiAgICBodWQuc3luY1pvb21EaXNwbGF5KGNsYW1wZWQpO1xuICAgIGh1ZC5ub3RpZnlab29tTW92ZWRJblR1dG9yaWFsKGNsYW1wZWQpO1xuICAgIGlmIChwbGF5SHVtICYmIHNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBzb3VuZC5wdWxzZVpvb21IdW0oY2xhbXBlZCk7XG4gICAgfVxuICAgIC8vIFRyaWdnZXIgY29uY2VwdCBwb3AtdXBzIG5hdHVyYWxseSB3aGVuIHBsYXllciBmaXJzdCBlbnRlcnMgTWFjcm8gb3IgQnJpZGdlIHNjYWxlcyBhZnRlciB0dXRvcmlhbFxuICAgIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzdGF0ZS50dXRvcmlhbERvbmUpIHtcbiAgICAgIGlmIChjbGFtcGVkID49IDAuNzIpIHtcbiAgICAgICAgaHVkLm1heWJlU2hvd0NvbmNlcHRQb3B1cCgncHVibGljX2lzc3VlJyk7XG4gICAgICB9IGVsc2UgaWYgKGNsYW1wZWQgPj0gMC40MiAmJiBjbGFtcGVkIDw9IDAuNTgpIHtcbiAgICAgICAgaHVkLm1heWJlU2hvd0NvbmNlcHRQb3B1cCgnc29jaW9sb2dpY2FsX2ltYWdpbmF0aW9uJyk7XG4gICAgICB9XG4gICAgfVxuICAgIHN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgfTtcblxuICBjb25zdCBzZWxlY3RDYXNlID0gKGNhc2VJZDogQ2FzZUlkKTogdm9pZCA9PiB7XG4gICAgc3RhdGUuYWN0aXZlQ2FzZSA9IGNhc2VJZDtcbiAgICBsZW5zU2NlbmUuc2V0Q2FzZShjYXNlSWQsIHN0YXRlLmNhc2VzW2Nhc2VJZF0uZGlzY292ZXJlZENsdWVzKTtcbiAgICBodWQudXBkYXRlU3RhdGUoc3RhdGUpO1xuICAgIHBlcnNpc3RDaGVja3BvaW50KCk7XG4gICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9O1xuXG4gIGNvbnN0IGVudGVyR2FtZXBsYXkgPSAocmVzZXQ6IGJvb2xlYW4pOiB2b2lkID0+IHtcbiAgICBpZiAocmVzZXQpIHtcbiAgICAgIHN0YXRlID0gY3JlYXRlRGVmYXVsdFNhdmUoKTtcbiAgICAgIHZvaWQgZGVsZXRlU3RhdGUoU0FWRV9LRVkpO1xuICAgIH1cbiAgICBzY3JlZW4gPSAncGxheWluZyc7XG4gICAgbGVuc1NjZW5lLnNldFRpdGxlTW9kZShmYWxzZSk7XG4gICAgbGVuc1NjZW5lLnNldENhc2Uoc3RhdGUuYWN0aXZlQ2FzZSwgc3RhdGUuY2FzZXNbc3RhdGUuYWN0aXZlQ2FzZV0uZGlzY292ZXJlZENsdWVzKTtcbiAgICBsZW5zU2NlbmUuc2V0VGFyZ2V0Wm9vbShzdGF0ZS56b29tKTtcbiAgICBodWQuc2hvd0dhbWVwbGF5KHN0YXRlKTtcbiAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gIH07XG5cbiAgLy8gV2lyZSBzY2VuZSAmIEhVRCBldmVudHNcbiAgYnVzLm9uKCdzY2VuZTpyZWFkeScsICgpID0+IHtcbiAgICBsZW5zU2NlbmUuc2V0VGl0bGVNb2RlKHRydWUpO1xuICAgIGh1ZC51cGRhdGVTdGF0ZShzdGF0ZSk7XG4gICAgaHVkLmVuYWJsZVN0YXJ0KGhhc01lYW5pbmdmdWxTYXZlKTtcbiAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gIH0pO1xuXG4gIGJ1cy5vbigndWk6c3RhcnROZXcnLCAoKSA9PiBlbnRlckdhbWVwbGF5KHRydWUpKTtcbiAgYnVzLm9uKCd1aTpjb250aW51ZVNhdmVkJywgKCkgPT4gZW50ZXJHYW1lcGxheShmYWxzZSkpO1xuXG4gIGJ1cy5vbigndWk6em9vbUlucHV0JywgKHo6IG51bWJlcikgPT4gYXBwbHlab29tKHosIHRydWUpKTtcbiAgYnVzLm9uKCdzY2VuZTp6b29tQ2hhbmdlZCcsICh6OiBudW1iZXIpID0+IGFwcGx5Wm9vbSh6LCB0cnVlKSk7XG5cbiAgYnVzLm9uKCd1aTpzZWxlY3RDYXNlJywgKGNhc2VJZDogQ2FzZUlkKSA9PiBzZWxlY3RDYXNlKGNhc2VJZCkpO1xuXG4gIGJ1cy5vbignc2NlbmU6Y2x1ZUNsaWNrZWQnLCAoY2x1ZTogQ2x1ZSkgPT4ge1xuICAgIGNvbnN0IHByb2cgPSBzdGF0ZS5jYXNlc1tzdGF0ZS5hY3RpdmVDYXNlXTtcbiAgICBjb25zdCBpc05ldyA9ICFwcm9nLmRpc2NvdmVyZWRDbHVlcy5pbmNsdWRlcyhjbHVlLmlkKTtcbiAgICBpZiAoaXNOZXcpIHtcbiAgICAgIHByb2cuZGlzY292ZXJlZENsdWVzLnB1c2goY2x1ZS5pZCk7XG4gICAgICBsZW5zU2NlbmUuc2V0RGlzY292ZXJlZENsdWVzKHByb2cuZGlzY292ZXJlZENsdWVzKTtcbiAgICAgIHNvdW5kLnBsYXlDbHVlKCk7XG4gICAgICBwZXJzaXN0Q2hlY2twb2ludCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBzb3VuZC5wbGF5Q2xpY2soKTtcbiAgICB9XG4gICAgaHVkLnVwZGF0ZVN0YXRlKHN0YXRlKTtcbiAgICBodWQuc2hvd0NsdWVJbnNwZWN0b3IoY2x1ZSk7XG5cbiAgICBpZiAoc3RhdGUudHV0b3JpYWxEb25lKSB7XG4gICAgICBpZiAoY2x1ZS5zY2FsZSA9PT0gJ21pY3JvJykge1xuICAgICAgICBodWQubWF5YmVTaG93Q29uY2VwdFBvcHVwKCdwZXJzb25hbF90cm91YmxlJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBodWQubWF5YmVTaG93Q29uY2VwdFBvcHVwKCdwdWJsaWNfaXNzdWUnKTtcbiAgICAgIH1cbiAgICB9XG4gICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9KTtcblxuICBidXMub24oJ3VpOnR1dG9yaWFsRmluaXNoZWQnLCAoKSA9PiB7XG4gICAgcGVyc2lzdENoZWNrcG9pbnQoKTtcbiAgICBodWQubWF5YmVTaG93Q29uY2VwdFBvcHVwKCdzb2Npb2xvZ2ljYWxfaW1hZ2luYXRpb24nKTtcbiAgICBzeW5jV2luZG93SGFuZGxlKCk7XG4gIH0pO1xuXG4gIGJ1cy5vbigndWk6Y29uY2VwdFNlZW4nLCAoKSA9PiB7XG4gICAgcGVyc2lzdENoZWNrcG9pbnQoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTpjYXNlTGlua2VkJywgKGNhc2VJZDogQ2FzZUlkKSA9PiB7XG4gICAgc3RhdGUuY2FzZXNbY2FzZUlkXS5saW5rZWQgPSB0cnVlO1xuICAgIHBlcnNpc3RDaGVja3BvaW50KCk7XG4gICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9KTtcblxuICBidXMub24oJ3VpOnBvbGljeUNob3NlbicsICh7IGNhc2VJZCwgcG9saWN5SWQgfTogeyBjYXNlSWQ6IENhc2VJZDsgcG9saWN5SWQ6IHN0cmluZyB9KSA9PiB7XG4gICAgY29uc3QgcHJvZyA9IHN0YXRlLmNhc2VzW2Nhc2VJZF07XG4gICAgY29uc3QgY2FzZURhdGEgPSBDQVNFX1NUVURJRVNbY2FzZUlkXTtcbiAgICBjb25zdCBwcmV2UG9sID0gY2FzZURhdGEucG9saWNpZXMuZmluZCgocCkgPT4gcC5pZCA9PT0gcHJvZy5jaG9zZW5Qb2xpY3lJZCk7XG4gICAgY29uc3QgbmV4dFBvbCA9IGNhc2VEYXRhLnBvbGljaWVzLmZpbmQoKHApID0+IHAuaWQgPT09IHBvbGljeUlkKTtcbiAgICBpZiAoIW5leHRQb2wpIHJldHVybjtcblxuICAgIC8vIFN1YnRyYWN0IHByZXZpb3VzIGNob2ljZSBkZWx0YSBpZiBwbGF5ZXIgY2hhbmdlcyB0aGVpciBwb2xpY3lcbiAgICBpZiAocHJldlBvbCkge1xuICAgICAgc3RhdGUubWV0cmljcy5ob3VzaW5nIC09IHByZXZQb2wud2VsbEJlaW5nRGVsdGEuaG91c2luZztcbiAgICAgIHN0YXRlLm1ldHJpY3MuZWR1Y2F0aW9uIC09IHByZXZQb2wud2VsbEJlaW5nRGVsdGEuZWR1Y2F0aW9uO1xuICAgICAgc3RhdGUubWV0cmljcy5oZWFsdGggLT0gcHJldlBvbC53ZWxsQmVpbmdEZWx0YS5oZWFsdGg7XG4gICAgICBzdGF0ZS5tZXRyaWNzLnRydXN0IC09IHByZXZQb2wud2VsbEJlaW5nRGVsdGEudHJ1c3Q7XG4gICAgfVxuXG4gICAgc3RhdGUubWV0cmljcy5ob3VzaW5nID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzdGF0ZS5tZXRyaWNzLmhvdXNpbmcgKyBuZXh0UG9sLndlbGxCZWluZ0RlbHRhLmhvdXNpbmcpKTtcbiAgICBzdGF0ZS5tZXRyaWNzLmVkdWNhdGlvbiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgc3RhdGUubWV0cmljcy5lZHVjYXRpb24gKyBuZXh0UG9sLndlbGxCZWluZ0RlbHRhLmVkdWNhdGlvbikpO1xuICAgIHN0YXRlLm1ldHJpY3MuaGVhbHRoID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzdGF0ZS5tZXRyaWNzLmhlYWx0aCArIG5leHRQb2wud2VsbEJlaW5nRGVsdGEuaGVhbHRoKSk7XG4gICAgc3RhdGUubWV0cmljcy50cnVzdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgc3RhdGUubWV0cmljcy50cnVzdCArIG5leHRQb2wud2VsbEJlaW5nRGVsdGEudHJ1c3QpKTtcblxuICAgIHByb2cuY2hvc2VuUG9saWN5SWQgPSBwb2xpY3lJZDtcbiAgICBwcm9nLnNvbHZlZCA9IHRydWU7XG4gICAgaHVkLnVwZGF0ZVN0YXRlKHN0YXRlKTtcbiAgICBwZXJzaXN0Q2hlY2twb2ludCgpO1xuICAgIHN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTpzdW1taXRWb3RlJywgKGRlbHRhczogeyBob3VzaW5nOiBudW1iZXI7IGVkdWNhdGlvbjogbnVtYmVyOyBoZWFsdGg6IG51bWJlcjsgdHJ1c3Q6IG51bWJlciB9KSA9PiB7XG4gICAgc3RhdGUubWV0cmljcy5ob3VzaW5nID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzdGF0ZS5tZXRyaWNzLmhvdXNpbmcgKyBkZWx0YXMuaG91c2luZykpO1xuICAgIHN0YXRlLm1ldHJpY3MuZWR1Y2F0aW9uID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzdGF0ZS5tZXRyaWNzLmVkdWNhdGlvbiArIGRlbHRhcy5lZHVjYXRpb24pKTtcbiAgICBzdGF0ZS5tZXRyaWNzLmhlYWx0aCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgc3RhdGUubWV0cmljcy5oZWFsdGggKyBkZWx0YXMuaGVhbHRoKSk7XG4gICAgc3RhdGUubWV0cmljcy50cnVzdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgc3RhdGUubWV0cmljcy50cnVzdCArIGRlbHRhcy50cnVzdCkpO1xuICAgIGh1ZC51cGRhdGVTdGF0ZShzdGF0ZSk7XG4gICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9KTtcblxuICBidXMub24oJ3VpOnN1bW1pdENvbXBsZXRlZCcsIChzdW1taXRTY29yZTogbnVtYmVyKSA9PiB7XG4gICAgc3RhdGUuc3VtbWl0Q29tcGxldGVkID0gdHJ1ZTtcbiAgICBzdGF0ZS5zdW1taXRTY29yZSA9IE1hdGgubWF4KHN0YXRlLnN1bW1pdFNjb3JlLCBzdW1taXRTY29yZSk7XG4gICAgaHVkLnVwZGF0ZVN0YXRlKHN0YXRlKTtcbiAgICBwZXJzaXN0Q2hlY2twb2ludCgpO1xuICAgIHN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBkZXNrdG9wIGFjY2Vzc2liaWxpdHlcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZXYpID0+IHtcbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAoZXYua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZXYua2V5ID09PSAnPScgfHwgZXYua2V5ID09PSAnKycpIHtcbiAgICAgIGFwcGx5Wm9vbShzdGF0ZS56b29tICsgMC4wOCwgdHJ1ZSk7XG4gICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGV2LmtleSA9PT0gJy0nKSB7XG4gICAgICBhcHBseVpvb20oc3RhdGUuem9vbSAtIDAuMDgsIHRydWUpO1xuICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnMScpIHtcbiAgICAgIHNlbGVjdENhc2UoJ2hvdXNpbmcnKTtcbiAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJzInKSB7XG4gICAgICBzZWxlY3RDYXNlKCdlZHVjYXRpb24nKTtcbiAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJzMnKSB7XG4gICAgICBzZWxlY3RDYXNlKCdoZWFsdGgnKTtcbiAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgIGh1ZC5jbG9zZU1vZGFsKCk7XG4gICAgICBodWQuY2xvc2VJbnNwZWN0b3IoKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIE9wdGlvbmFsIGhhcmR3YXJlIGdhbWVwYWQgcG9sbGluZyBmb3Igc21vb3RoIHpvb20gbGVucyBjb250cm9sXG4gIGNvbnN0IHBvbGxHYW1lcGFkID0gKCk6IHZvaWQgPT4ge1xuICAgIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhcGF1c2VkICYmIG5hdmlnYXRvci5nZXRHYW1lcGFkcykge1xuICAgICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpO1xuICAgICAgY29uc3QgcGFkID0gcGFkcz8uWzBdO1xuICAgICAgaWYgKHBhZCkge1xuICAgICAgICBjb25zdCBheGlzID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICAgICAgaWYgKE1hdGguYWJzKGF4aXMpID4gMC4yMikge1xuICAgICAgICAgIGFwcGx5Wm9vbShzdGF0ZS56b29tICsgYXhpcyAqIDAuMDE1LCB0cnVlKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxHYW1lcGFkKTtcbiAgfTtcbiAgd2luZG93LnJlcXVlc3RBbmltYXRpb25GcmFtZShwb2xsR2FtZXBhZCk7XG5cbiAgLy8gUGVyaW9kaWMgJiB0YWItY2xvc2UgYXV0by1zYXZlXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogc3RhdGUgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwZi1pbnNwZWN0IC8gcGYtcGxheXRlc3RcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgc3RhdGU6IHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIHNjb3JlOiBjb21wdXRlQXZlcmFnZVNjb3JlKCksXG4gICAgICBsaXZlczogMyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBhY3RpdmVDYXNlOiBzdGF0ZS5hY3RpdmVDYXNlLFxuICAgICAgICB6b29tOiBzdGF0ZS56b29tLFxuICAgICAgICBzY2FsZU1vZGU6ICdtaWNybycsXG4gICAgICAgIHNvbHZlZENhc2VzOiAwLFxuICAgICAgICBkaXNjb3ZlcmVkQ2x1ZXM6IDAsXG4gICAgICAgIHR1dG9yaWFsU3RlcDogMCxcbiAgICAgICAgc3VtbWl0Q29tcGxldGVkOiBmYWxzZSxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBsZW5zU2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgICAgc3luY1dpbmRvd0hhbmRsZSgpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBwYXVzZWQgPSB0cnVlO1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnTGVuc1NjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBwYXVzZWQgPSBmYWxzZTtcbiAgICAgIGdhbWUuc2NlbmUucmVzdW1lKCdMZW5zU2NlbmUnKTtcbiAgICB9LFxuICAgIHNldFpvb20odmFsdWU6IG51bWJlcikge1xuICAgICAgYXBwbHlab29tKHZhbHVlLCBmYWxzZSk7XG4gICAgfSxcbiAgICBzZWxlY3RDYXNlKGlkOiBDYXNlSWQpIHtcbiAgICAgIHNlbGVjdENhc2UoaWQpO1xuICAgIH0sXG4gICAgb3BlblBvbGljeU1hcCgpIHtcbiAgICAgIGh1ZC5vcGVuUG9saWN5TWFwTW9kYWwoKTtcbiAgICB9LFxuICAgIG9wZW5TdW1taXQoKSB7XG4gICAgICBodWQub3BlblN1bW1pdE1vZGFsKCk7XG4gICAgfSxcbiAgfTtcblxuICBzeW5jV2luZG93SGFuZGxlKCk7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHsgQ2FzZUlkLCBDYXNlU3R1ZHksIFN1bW1pdFJvdW5kIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ0FTRV9TVFVESUVTOiBSZWNvcmQ8Q2FzZUlkLCBDYXNlU3R1ZHk+ID0ge1xuICBob3VzaW5nOiB7XG4gICAgaWQ6ICdob3VzaW5nJyxcbiAgICBkb21haW46ICdIb3VzaW5nICYgRWNvbm9teScsXG4gICAgdGl0bGU6IFwiTWF5YSBMaW4ncyBFdmljdGlvbiBOb3RpY2VcIixcbiAgICByZXNpZGVudE5hbWU6ICdNYXlhIExpbicsXG4gICAgcmVzaWRlbnRSb2xlOiAnRm9ybWVyIE1pbGwgVGVjaG5pY2lhbiAmIFBhcmVudCcsXG4gICAgcmVzaWRlbnRQb3J0cmFpdDogJ2Fzc2V0cy9zcHJpdGVzL3Jlc2lkZW50X21heWEucG5nJyxcbiAgICBtaWNyb0JhY2tncm91bmQ6ICdtaWNyb19ob3VzaW5nJyxcbiAgICBpbnRlcnZpZXdJbnRybzpcbiAgICAgICdNYXlhIGhhcyBsaXZlZCBpbiBBbGRlcmJyb29rXHUyMDE5cyBCcmlja3JvdyBBcGFydG1lbnRzIGZvciBzZXZlbiB5ZWFycy4gU2hlIGludml0ZXMgeW91IHRvIGhlciBraXRjaGVuIHRhYmxlIHRvIHRhbGsgYWJvdXQgd2h5IHNoZSBpcyBwYWNraW5nIGJveGVzLicsXG4gICAgaW50ZXJ2aWV3TGluZXM6IFtcbiAgICAgIHtcbiAgICAgICAgc3BlYWtlcjogJ01heWEgTGluJyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ0kgbmV2ZXIgbWlzc2VkIGEgc2luZ2xlIHJlbnQgY2hlY2sgaW4gc2V2ZW4geWVhcnMuIEkga2VlcCBhIHN0cmljdCB3ZWVrbHkgYnVkZ2V0IGFuZCBldmVuIGZpeGVkIG91ciBsZWFreSBmYXVjZXQgbXlzZWxmLlx1MjAxRCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzcGVha2VyOiAnTWF5YSBMaW4nLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDV2hlbiB0aGUgUml2ZXJzaWRlIE1pbGwgc2h1dCBkb3duIGxhc3QgYXV0dW1uLCBteSB3aG9sZSBzaGlmdCB3YXMgbGFpZCBvZmZcdTIwMTRhbmQgdGhlbiBvdXIgYnVpbGRpbmdcdTIwMTlzIHJlbnQganVtcGVkIGJ5IFxcJDQyMCBhIG1vbnRoLlx1MjAxRCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzcGVha2VyOiAnTWF5YSBMaW4nLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDTmVpZ2hib3JzIHRlbGwgbWUgdG8gXHUyMDE4anVzdCBtb3ZlIHNvbWV3aGVyZSBjaGVhcGVyLFx1MjAxOSBidXQgZXZlcnkgYWZmb3JkYWJsZSBhcGFydG1lbnQgaW4gdG93biBoYXMgYSB0d28teWVhciB3YWl0bGlzdC5cdTIwMUQnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnaF9taWNyb19yZW50JyxcbiAgICAgICAgc2NhbGU6ICdtaWNybycsXG4gICAgICAgIGxhYmVsOiAnUmVudCBOb3RpY2UnLFxuICAgICAgICB0aXRsZTogJzM4JSBSZW50IEluY3JlYXNlIExldHRlcicsXG4gICAgICAgIHN1bW1hcnk6ICdNYXlhXHUyMDE5cyBtb250aGx5IHJlbnQgcm9zZSBmcm9tIFxcJDEsMTAwIHRvIFxcJDEsNTIwIGluIG9uZSBsZWFzZSByZW5ld2FsLicsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnT24gdGhlIGtpdGNoZW4gdGFibGUgc2l0cyBhIHJlbmV3YWwgbm90aWNlIHdpdGggYSAzMC1kYXkgZGVhZGxpbmUuIEV2ZW4gd29ya2luZyBwYXJ0LXRpbWUgc2hpZnRzLCBNYXlhIGNhbm5vdCBjb3ZlciB0aGUgc3VkZGVuIGp1bXAuJyxcbiAgICAgICAgcXVvdGU6ICdcdTIwMUNJIGN1dCBncm9jZXJpZXMgYW5kIGNhbmNlbGVkIG91ciBzdHJlYW1pbmcgcGxhbiwgYnV0IHlvdSBjYW5cdTIwMTl0IGJ1ZGdldCB5b3VyIHdheSBvdXQgb2YgYSBcXCQ0MjAganVtcC5cdTIwMUQnLFxuICAgICAgICB4OiAwLjIzLFxuICAgICAgICB5OiAwLjY1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoX21pY3JvX2ZvbGRlcicsXG4gICAgICAgIHNjYWxlOiAnbWljcm8nLFxuICAgICAgICBsYWJlbDogJ0pvYiBGb2xkZXInLFxuICAgICAgICB0aXRsZTogJzE0IEpvYiBBcHBsaWNhdGlvbnMnLFxuICAgICAgICBzdW1tYXJ5OiAnTWF5YSBhcHBsaWVkIHRvIDE0IGxvY2FsIGVtcGxveWVycyBpbiB0aHJlZSB3ZWVrc1x1MjAxNGFsbCBmbG9vZGVkIHdpdGggYXBwbGljYW50cy4nLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ0hlciBub3RlYm9vayBsaXN0cyBjYXJlZnVsIGZvbGxvdy11cCBjYWxscy4gU2V2ZXJhbCBtYW5hZ2VycyB0b2xkIGhlciB0aGV5IHJlY2VpdmVkIG92ZXIgMzAwIGFwcGxpY2F0aW9ucyBmb3IgYSBzaW5nbGUgb3BlbmluZy4nLFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ0l0XHUyMDE5cyBub3QgdGhhdCBJXHUyMDE5bSBhdm9pZGluZyB3b3JrLiBIYWxmIHRoZSBwZW9wbGUgb24gbXkgc3RyZWV0IGFyZSBhcHBseWluZyBmb3IgdGhlIGV4YWN0IHNhbWUgb3BlbiBzaGlmdHMuXHUyMDFEJyxcbiAgICAgICAgeDogMC42NixcbiAgICAgICAgeTogMC41NyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaF9taWNyb193aW5kb3cnLFxuICAgICAgICBzY2FsZTogJ21pY3JvJyxcbiAgICAgICAgbGFiZWw6ICdNb3ZpbmcgQm94ZXMnLFxuICAgICAgICB0aXRsZTogJ05laWdoYm9yaG9vZCBEaXNwbGFjZW1lbnQnLFxuICAgICAgICBzdW1tYXJ5OiAnVGhyZWUgb3RoZXIgZmFtaWxpZXMgaW4gQnJpY2tyb3cgQXBhcnRtZW50cyByZWNlaXZlZCBzaW1pbGFyIG5vdGljZXMgdGhpcyBtb250aC4nLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ0xvb2tpbmcgb3V0IHRoZSBhcGFydG1lbnQgd2luZG93LCBtb3ZpbmcgdmFucyBoYXZlIHBhcmtlZCBhbG9uZyB0aGUgYmxvY2sgZXZlcnkgd2Vla2VuZCBzaW5jZSB0aGUgbWlsbCBjbG9zZWQuJyxcbiAgICAgICAgeDogMC40NSxcbiAgICAgICAgeTogMC40MyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaF9tYWNyb19mYWN0b3J5JyxcbiAgICAgICAgc2NhbGU6ICdtYWNybycsXG4gICAgICAgIGxhYmVsOiAnTWlsbCBDbG9zdXJlJyxcbiAgICAgICAgdGl0bGU6ICdSaXZlcnNpZGUgTWlsbCBTaHV0ZG93bicsXG4gICAgICAgIHN1bW1hcnk6ICcyNSwwMDAgam9icyBhbmQgbG9jYWwgc3VwcGxpZXIgcm9sZXMgd2VyZSBkaXNydXB0ZWQgYWNyb3NzIEFsZGVyYnJvb2suJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdXaGVuIEFsZGVyYnJvb2tcdTIwMTlzIGxhcmdlc3QgZW1wbG95ZXIgYXV0b21hdGVkIGFuZCByZWxvY2F0ZWQgaXRzIHBsYW50LCB1bmVtcGxveW1lbnQgc3Bpa2VkIGFjcm9zcyB0aGUgZW50aXJlIHJpdmVyZnJvbnQgZGlzdHJpY3RcdTIwMTR0dXJuaW5nIGEgcGVyc29uYWwgam9iIGxvc3MgaW50byBhIHRvd24td2lkZSBwdWJsaWMgaXNzdWUuJyxcbiAgICAgICAgZGF0YVN0YXQ6ICdUT1dOIERBVEE6IDI1LDAwMCBvZiAxMDAsMDAwIHJlc2lkZW50cyBhZmZlY3RlZCBieSBtaWxsICYgc3VwcGxpZXIgbGF5b2Zmcy4nLFxuICAgICAgICB4OiAwLjMwLFxuICAgICAgICB5OiAwLjQyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoX21hY3JvX3pvbmluZycsXG4gICAgICAgIHNjYWxlOiAnbWFjcm8nLFxuICAgICAgICBsYWJlbDogJ1pvbmluZyBSdWxlcycsXG4gICAgICAgIHRpdGxlOiAnUmVzdHJpY3RpdmUgSG91c2luZyBab25pbmcnLFxuICAgICAgICBzdW1tYXJ5OiAnNzglIG9mIEFsZGVyYnJvb2sgcmVzaWRlbnRpYWwgbGFuZCBwcm9oaWJpdHMgZHVwbGV4ZXMgb3IgYWZmb3JkYWJsZSBhcGFydG1lbnRzLicsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnQ2l0eSB6b25pbmcgbWFwcyByZXN0cmljdCBuZXcgbXVsdGktZmFtaWx5IGhvbWVzIHRvIHRpbnkgcGFyY2Vscy4gV2l0aCBmZXcgbmV3IGFwYXJ0bWVudHMgYnVpbHQgaW4gMTUgeWVhcnMsIGxhbmRsb3JkcyBjYW4gcmFpc2UgcmVudHMgc2hhcnBseSBldmVuIGR1cmluZyBhIGRvd250dXJuLicsXG4gICAgICAgIGRhdGFTdGF0OiAnWk9OSU5HIEFVRElUOiBBcGFydG1lbnQgdmFjYW5jeSBmZWxsIHRvIDEuNCU7IGF2ZXJhZ2UgcmVudCByb3NlIDM0JSBpbiAzIHllYXJzLicsXG4gICAgICAgIHg6IDAuMTQsXG4gICAgICAgIHk6IDAuNTQsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hfbWFjcm9fYnJpZGdlJyxcbiAgICAgICAgc2NhbGU6ICdtYWNybycsXG4gICAgICAgIGxhYmVsOiAnQ29tbXV0ZSBHYXAnLFxuICAgICAgICB0aXRsZTogJ1JlZ2lvbmFsIEpvYiBEaXNjb25uZWN0JyxcbiAgICAgICAgc3VtbWFyeTogJ05ld2VyIGpvYnMgZXhpc3QgYWNyb3NzIHRoZSByaXZlciwgYnV0IHRyYW5zaXQgYW5kIHJldHJhaW5pbmcgbGFnIGJlaGluZC4nLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ1dpdGhvdXQgYWZmb3JkYWJsZSB0cmFuc2l0IGFjcm9zcyB0aGUgYXJjaCBicmlkZ2Ugb3Igc2hvcnQtdGVybSBza2lsbHMgcmV0cmFpbmluZywgbGFpZC1vZmYgcml2ZXJmcm9udCB3b3JrZXJzIGFyZSBjdXQgb2ZmIGZyb20gZ3Jvd2luZyBncmVlbi1lbmVyZ3kgZW1wbG95ZXJzLicsXG4gICAgICAgIGRhdGFTdGF0OiAnTEFCT1IgUkVQT1JUOiA2MiUgb2YgZGlzcGxhY2VkIG1pbGwgd29ya2VycyBsYWNrIHRyYW5zaXQgb3IgY2VydGlmaWNhdGlvbiBmb3IgbmV3IGVhc3Qtc2lkZSBqb2JzLicsXG4gICAgICAgIHg6IDAuNDgsXG4gICAgICAgIHk6IDAuNTYsXG4gICAgICB9LFxuICAgIF0sXG4gICAgbGlua1Byb21wdDpcbiAgICAgICdab29taW5nIGJldHdlZW4gTWF5YVx1MjAxOXMga2l0Y2hlbiB0YWJsZSBhbmQgQWxkZXJicm9va1x1MjAxOXMgY2l0eSBtYXAsIGhvdyBkbyBoZXIgUGVyc29uYWwgVHJvdWJsZSBhbmQgdGhlIHRvd25cdTIwMTlzIFB1YmxpYyBJc3N1ZSBjb25uZWN0PycsXG4gICAgbGlua09wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoX2xpbmtfd3JvbmcxJyxcbiAgICAgICAgdGl0bGU6ICdNYXlhIHNpbXBseSBuZWVkcyBiZXR0ZXIgcGVyc29uYWwgYnVkZ2V0aW5nIGhhYml0cy4nLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0ZvY3VzIG9ubHkgb24gaW5kaXZpZHVhbCBzcGVuZGluZyBjaG9pY2VzIGF0IHRoZSBraXRjaGVuIHRhYmxlLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdMb29rIGNsb3NlciBhdCBib3RoIHNjYWxlcyEgTWF5YSBuZXZlciBtaXNzZWQgcmVudCBmb3IgNyB5ZWFyc1x1MjAxNHRoZSBtaWxsIHNodXRkb3duIGFuZCAxLjQlIHZhY2FuY3kgcmF0ZSBhcmUgc3RydWN0dXJhbCBmb3JjZXMgZmFyIGJpZ2dlciB0aGFuIG9uZSBob3VzZWhvbGQgYnVkZ2V0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hfbGlua19jb3JyZWN0JyxcbiAgICAgICAgdGl0bGU6ICdUaGUgbWlsbCBjbG9zdXJlIGFuZCByZXN0cmljdGl2ZSB6b25pbmcgY3JlYXRlZCBhIHRvd24td2lkZSBob3VzaW5nICYgam9iIHNxdWVlemUuJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0Nvbm5lY3QgTWF5YVx1MjAxOXMgcmVudCBzaG9jayB0byB0aGUgMjUsMDAwLXdvcmtlciBkaXNydXB0aW9uIGFuZCBjaXR5IHJ1bGVzIGJsb2NraW5nIGFmZm9yZGFibGUgYXBhcnRtZW50cy4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdTcG90IG9uISBUaGF0IGlzIHRoZSBTb2Npb2xvZ2ljYWwgSW1hZ2luYXRpb24gaW4gYWN0aW9uOiBNYXlhXHUyMDE5cyBldmljdGlvbiB0aHJlYXQgaXMgcGFydCBvZiBhIGxhcmdlciBwdWJsaWMgaXNzdWUgc2hhcGVkIGJ5IGVjb25vbWljIHNoaWZ0cyBhbmQgaG91c2luZyBwb2xpY3kuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaF9saW5rX3dyb25nMicsXG4gICAgICAgIHRpdGxlOiAnSG91c2luZyBwcmljZXMgcmlzZSByYW5kb21seSBhbmQgY2Fubm90IGJlIGNoYW5nZWQgYnkgY2l0eSBkZWNpc2lvbnMuJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdUcmVhdCByZW50IGluY3JlYXNlcyBhcyBuYXR1cmFsIHdlYXRoZXIgcmF0aGVyIHRoYW4gcG9saWN5IG91dGNvbWVzLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdDaGVjayB0aGUgWm9uaW5nIEF1ZGl0IGNsdWUhIENpdHkgem9uaW5nIGxhd3MgYW5kIHJldHJhaW5pbmcgcHJvZ3JhbXMgYXJlIGh1bWFuLW1hZGUgcnVsZXMgdGhhdCBjb21tdW5pdGllcyBjYW4gcmVkZXNpZ24uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBwb2xpY3lQcm9tcHQ6ICdDaG9vc2UgdGhlIG1vc3QgZWZmZWN0aXZlIHNvbHV0aW9uIGZvciBBbGRlcmJyb29rXHUyMDE5cyBIb3VzaW5nICYgSm9icyBjaGFsbGVuZ2U6JyxcbiAgICBwb2xpY2llczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2hfcG9sX2luZGl2aWR1YWwnLFxuICAgICAgICB0aXRsZTogJ01haWwgRnJlZSBCdWRnZXRpbmcgUGFtcGhsZXRzJyxcbiAgICAgICAga2luZDogJ2luZGl2aWR1YWwnLFxuICAgICAgICBzdW1tYXJ5OiAnU2VuZCBtb25leS1zYXZpbmcgdGlwcyB0byBldmVyeSBob3VzZWhvbGQgZmFjaW5nIGxhdGUgcmVudC4nLFxuICAgICAgICBpbXBhY3RTY29yZTogMTAsXG4gICAgICAgIHdlbGxCZWluZ0RlbHRhOiB7IGhvdXNpbmc6IDMsIGVkdWNhdGlvbjogMCwgaGVhbHRoOiAwLCB0cnVzdDogMiB9LFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnSGVscGZ1bCBmb3IgZGFpbHkgdGlwcywgYnV0IHBhbXBobGV0cyBhbG9uZSBjYW5ub3QgcmVwbGFjZSAyNSwwMDAgbG9zdCBqb2JzIG9yIGJ1aWxkIGFmZm9yZGFibGUgaG9tZXMuIFN5c3RlbWljIGlzc3VlcyBuZWVkIHN5c3RlbWljIHRvb2xzIScsXG4gICAgICAgIHVubG9ja2VkUG9saWN5TmFtZTogJ0hvdXNlaG9sZCBCdWRnZXQgV29ya3Nob3BzJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaF9wb2xfcGFydGlhbCcsXG4gICAgICAgIHRpdGxlOiAnVHdvLU1vbnRoIEVtZXJnZW5jeSBSZW50IEdyYW50cycsXG4gICAgICAgIGtpbmQ6ICdwYXJ0aWFsJyxcbiAgICAgICAgc3VtbWFyeTogJ09mZmVyIG9uZS10aW1lIHNob3J0LXRlcm0gcmVudGFsIGFzc2lzdGFuY2UgZm9yIGxhaWQtb2ZmIHdvcmtlcnMuJyxcbiAgICAgICAgaW1wYWN0U2NvcmU6IDIyLFxuICAgICAgICB3ZWxsQmVpbmdEZWx0YTogeyBob3VzaW5nOiAxMCwgZWR1Y2F0aW9uOiAzLCBoZWFsdGg6IDMsIHRydXN0OiA4IH0sXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdBIGNhcmluZyBzaG9ydC10ZXJtIHNhZmV0eSBuZXQgdGhhdCBrZWVwcyBNYXlhIGhvdXNlZCB0aGlzIHNlYXNvbiEgSG93ZXZlciwgd2l0aG91dCBleHBhbmRpbmcgaG91c2luZyBzdXBwbHkgYW5kIGpvYiByZXRyYWluaW5nLCByZW50IHByZXNzdXJlIHdpbGwgcmV0dXJuLicsXG4gICAgICAgIHVubG9ja2VkUG9saWN5TmFtZTogJ0VtZXJnZW5jeSBSZW50YWwgUmVsaWVmIEZ1bmQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoX3BvbF9zeXN0ZW1pYycsXG4gICAgICAgIHRpdGxlOiAnTWl4ZWQtSW5jb21lIFpvbmluZyArIEdyZWVuLUpvYnMgUmV0cmFpbmluZyBUcnVzdCcsXG4gICAgICAgIGtpbmQ6ICdzeXN0ZW1pYycsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1VwZGF0ZSB6b25pbmcgbmVhciB0cmFuc2l0IHRvIGFsbG93IGFmZm9yZGFibGUgYXBhcnRtZW50cywgY2FwIHN1ZGRlbiByZW50IHNwaWtlcywgYW5kIGZ1bmQgcGFpZCByZXRyYWluaW5nIGZvciBkaXNwbGFjZWQgbWlsbCB3b3JrZXJzLicsXG4gICAgICAgIGltcGFjdFNjb3JlOiAzNSxcbiAgICAgICAgd2VsbEJlaW5nRGVsdGE6IHsgaG91c2luZzogMjIsIGVkdWNhdGlvbjogOCwgaGVhbHRoOiA2LCB0cnVzdDogMTYgfSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1N0cm9uZyBzdHJ1Y3R1cmFsIHNvbHV0aW9uISBCeSBleHBhbmRpbmcgYWZmb3JkYWJsZSBob3VzaW5nIHN1cHBseSBBTkQgY29ubmVjdGluZyB3b3JrZXJzIHRvIG5ldyBjYXJlZXJzLCBBbGRlcmJyb29rIGFkZHJlc3NlcyBib3RoIHRoZSByb290IGVjb25vbWljIHNob2NrIGFuZCB0aGUgaG91c2luZyBzaG9ydGFnZS4nLFxuICAgICAgICB1bmxvY2tlZFBvbGljeU5hbWU6ICdNaXhlZC1JbmNvbWUgWm9uaW5nICYgUmV0cmFpbmluZycsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcG9saWN5TWFwQ29ubmVjdGlvbjogJ1N0YWJsZSBob3VzaW5nIHJlZHVjZXMgc3R1ZGVudCBzY2hvb2wgdHJhbnNmZXJzIGFuZCBsb3dlcnMgZmFtaWx5IHN0cmVzcy4nLFxuICB9LFxuXG4gIGVkdWNhdGlvbjoge1xuICAgIGlkOiAnZWR1Y2F0aW9uJyxcbiAgICBkb21haW46ICdFZHVjYXRpb24gJiBPcHBvcnR1bml0eScsXG4gICAgdGl0bGU6IFwiTGVvIE9ydGl6J3MgSG9tZXdvcmsgR2FwXCIsXG4gICAgcmVzaWRlbnROYW1lOiAnTGVvIE9ydGl6JyxcbiAgICByZXNpZGVudFJvbGU6ICc4dGgtR3JhZGUgU3R1ZGVudCBhdCBSaXZlcmJlbmQgTWlkZGxlJyxcbiAgICByZXNpZGVudFBvcnRyYWl0OiAnYXNzZXRzL3Nwcml0ZXMvcmVzaWRlbnRfbGVvLnBuZycsXG4gICAgbWljcm9CYWNrZ3JvdW5kOiAnbWljcm9fZWR1Y2F0aW9uJyxcbiAgICBpbnRlcnZpZXdJbnRybzpcbiAgICAgICdMZW8gbG92ZXMgcm9ib3RpY3MgYW5kIHNjaWVuY2UsIHlldCBoaXMgbWF0aCBncmFkZXMgZHJvcHBlZCB0aGlzIHNlbWVzdGVyLiBIZSBzaG93cyB5b3UgaGlzIHN0dWR5IGRlc2sgYWZ0ZXIgZGlubmVyLicsXG4gICAgaW50ZXJ2aWV3TGluZXM6IFtcbiAgICAgIHtcbiAgICAgICAgc3BlYWtlcjogJ0xlbyBPcnRpeicsXG4gICAgICAgIHRleHQ6ICdcdTIwMUNJIGFjdHVhbGx5IGxpa2UgbWF0aCEgSSBqdXN0IGtlZXAgZ2V0dGluZyBtYXJrZWQgbGF0ZSBiZWNhdXNlIHRoZSBvbmxpbmUgaG9tZXdvcmsgcG9ydGFsIGZyZWV6ZXMgYXQgNyBQTSB3aGVuIG15IHNpc3RlcnMgYXJlIGFsc28gb25saW5lLlx1MjAxRCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzcGVha2VyOiAnTGVvIE9ydGl6JyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ0kgdXNlZCB0byBzdGF5IGFmdGVyIHNjaG9vbCBmb3Igcm9ib3RpY3MgY2x1YiwgYnV0IHdoZW4gdGhlIGVhc3Qtc2lkZSB5b3V0aCBidXMgd2FzIGN1dCwgSSBoYXZlIHRvIHdhbGsgNDUgbWludXRlcyBob21lIGJlZm9yZSBkYXJrLlx1MjAxRCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzcGVha2VyOiAnTGVvIE9ydGl6JyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ091ciBzY2llbmNlIGxhYiBvbmx5IGhhcyBzaXggd29ya2luZyBtaWNyb3Njb3BlcyBmb3IgdGhpcnR5IGtpZHMsIHNvIHdlIG1vc3RseSByZWFkIGZyb20gcGhvdG9jb3BpZWQgc2hlZXRzLlx1MjAxRCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2x1ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdlX21pY3JvX2Rlc2snLFxuICAgICAgICBzY2FsZTogJ21pY3JvJyxcbiAgICAgICAgbGFiZWw6ICdTdHVkeSBEZXNrJyxcbiAgICAgICAgdGl0bGU6ICdUaW1lZC1PdXQgT25saW5lIFBvcnRhbCcsXG4gICAgICAgIHN1bW1hcnk6ICdMZW9cdTIwMTlzIGFzc2lnbm1lbnRzIHNob3cgXHUyMDFDY29ubmVjdGlvbiBsb3N0XHUyMDFEIHRpbWVzdGFtcHMgdGhyZWUgbmlnaHRzIGEgd2Vlay4nLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ0hpcyBub3RlYm9vayBpcyBmdWxsIG9mIG5lYXQgcHJhY3RpY2UgcHJvYmxlbXMgZG9uZSBieSBoYW5kLCBzaG93aW5nIHN0cm9uZyBlZmZvcnQgZXZlbiB3aGVuIHRoZSBkaWdpdGFsIHVwbG9hZCBmYWlscy4nLFxuICAgICAgICBxdW90ZTogJ1x1MjAxQ0kgZmluaXNoIHRoZSBwcm9ibGVtcyBvbiBwYXBlciwgdGhlbiB3YWl0IDIwIG1pbnV0ZXMgaG9waW5nIHRoZSBzdWJtaXQgYnV0dG9uIGxvYWRzLlx1MjAxRCcsXG4gICAgICAgIHg6IDAuMjgsXG4gICAgICAgIHk6IDAuNTgsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2VfbWljcm9fc2hlbGYnLFxuICAgICAgICBzY2FsZTogJ21pY3JvJyxcbiAgICAgICAgbGFiZWw6ICdTaGFyZWQgSG90c3BvdCcsXG4gICAgICAgIHRpdGxlOiAnU3BvdHR5IEhvdXNlaG9sZCBJbnRlcm5ldCcsXG4gICAgICAgIHN1bW1hcnk6ICdGb3VyIGZhbWlseSBtZW1iZXJzIHNoYXJlIG9uZSBjYXBwZWQgbW9iaWxlIGhvdHNwb3Qgb24gdGhlIHRvcCBzaGVsZi4nLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ0hpZ2gtc3BlZWQgZmliZXIgbGluZXMgc3RvcCBmb3VyIGJsb2NrcyBhd2F5IGZyb20gTGVvXHUyMDE5cyBhcGFydG1lbnQgYnVpbGRpbmcsIGxlYXZpbmcgZmFtaWxpZXMgd2l0aCBleHBlbnNpdmUsIHNsb3cgd2lyZWxlc3MgcGxhbnMuJyxcbiAgICAgICAgeDogMC4zNyxcbiAgICAgICAgeTogMC4zMSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZV9taWNyb193aW5kb3cnLFxuICAgICAgICBzY2FsZTogJ21pY3JvJyxcbiAgICAgICAgbGFiZWw6ICdMb25nIFdhbGsnLFxuICAgICAgICB0aXRsZTogJ0Vhcmx5IE1vcm5pbmcgQ29tbXV0ZScsXG4gICAgICAgIHN1bW1hcnk6ICdMZW8gd2FrZXMgYXQgNTo0NSBBTSB0byB3YWxrIGFjcm9zcyB0d28gYnVzeSBpbnRlcnNlY3Rpb25zIHRvIHNjaG9vbC4nLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ1dpdGhvdXQgdGhlIG5laWdoYm9yaG9vZCBzY2hvb2wgYnVzLCByYWlueSBtb3JuaW5ncyBtYWtlIGRvemVucyBvZiBzdHVkZW50cyB0YXJkeSB0aHJvdWdoIG5vIGZhdWx0IG9mIHRoZWlyIG93bi4nLFxuICAgICAgICB4OiAwLjY3LFxuICAgICAgICB5OiAwLjQ5LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdlX21hY3JvX3NjaG9vbCcsXG4gICAgICAgIHNjYWxlOiAnbWFjcm8nLFxuICAgICAgICBsYWJlbDogJ1NjaG9vbCBGdW5kaW5nJyxcbiAgICAgICAgdGl0bGU6ICdQcm9wZXJ0eS1UYXggRnVuZGluZyBHYXAnLFxuICAgICAgICBzdW1tYXJ5OiAnUml2ZXJiZW5kIHNjaG9vbHMgcmVjZWl2ZSBcXCQzLDQwMCBsZXNzIHBlciBzdHVkZW50IHRoYW4gaGlsbHNpZGUgc2Nob29scy4nLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ0JlY2F1c2UgQWxkZXJicm9vayBmdW5kcyBzY2hvb2xzIG1haW5seSB0aHJvdWdoIGxvY2FsIG5laWdoYm9yaG9vZCBwcm9wZXJ0eSB0YXhlcywgZGlzdHJpY3RzIHdpdGggbG93ZXIgcHJvcGVydHkgdmFsdWVzIGhhdmUgZmV3ZXIgbGFicywgY291bnNlbG9ycywgYW5kIHVwZGF0ZWQgbGFwdG9wcy4nLFxuICAgICAgICBkYXRhU3RhdDogJ0JVREdFVCBEQVRBOiBcXCQ5LDEwMC9zdHVkZW50IGF0IFJpdmVyYmVuZCB2cy4gXFwkMTIsNTAwL3N0dWRlbnQgaW4gSGlsbHNpZGUgRGlzdHJpY3QuJyxcbiAgICAgICAgeDogMC42OSxcbiAgICAgICAgeTogMC41MixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZV9tYWNyb19icm9hZGJhbmQnLFxuICAgICAgICBzY2FsZTogJ21hY3JvJyxcbiAgICAgICAgbGFiZWw6ICdEaWdpdGFsIERpdmlkZScsXG4gICAgICAgIHRpdGxlOiAnQnJvYWRiYW5kIENvdmVyYWdlIE1hcCcsXG4gICAgICAgIHN1bW1hcnk6ICczMSUgb2Ygcml2ZXJzaWRlIGhvbWVzIGxhY2sgcmVsaWFibGUgaGlnaC1zcGVlZCBob21lIGludGVybmV0LicsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnUHJpdmF0ZSBwcm92aWRlcnMgc2tpcHBlZCB3aXJpbmcgb2xkZXIgcml2ZXJmcm9udCBhcGFydG1lbnQgYmxvY2tzLCBjcmVhdGluZyBhIFx1MjAxQ2hvbWV3b3JrIGdhcFx1MjAxRCB3aGVuZXZlciBzY2hvb2xzIGFzc2lnbiBvbmxpbmUtb25seSB3b3JrLicsXG4gICAgICAgIGRhdGFTdGF0OiAnQ09OTkVDVElWSVRZIFNVUlZFWTogMSBpbiAzIHJpdmVyZnJvbnQgc3R1ZGVudHMgcmVseSBvbiBzbG93IGNlbGx1bGFyIGhvdHNwb3RzLicsXG4gICAgICAgIHg6IDAuMTYsXG4gICAgICAgIHk6IDAuNDgsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2VfbWFjcm9fYnVzJyxcbiAgICAgICAgc2NhbGU6ICdtYWNybycsXG4gICAgICAgIGxhYmVsOiAnQnVzIEN1dGJhY2tzJyxcbiAgICAgICAgdGl0bGU6ICdDYW5jZWxlZCBZb3V0aCBCdXMgTG9vcHMnLFxuICAgICAgICBzdW1tYXJ5OiAnVHdvIG1vcm5pbmcgJiBhZnRlci1zY2hvb2wgYnVzIHJvdXRlcyB3ZXJlIGN1dCB0byBiYWxhbmNlIHRyYW5zaXQgY29zdHMuJyxcbiAgICAgICAgZGV0YWlsOlxuICAgICAgICAgICdDdXR0aW5nIGJ1cyBsaW5lcyBzYXZlZCBhIHNtYWxsIGFtb3VudCBvbiBmdWVsIGJ1dCBjYXVzZWQgY2hyb25pYyB0YXJkaW5lc3MgYW5kIGZvcmNlZCBzdHVkZW50cyB0byBkcm9wIG91dCBvZiBhZnRlci1zY2hvb2wgY2x1YnMuJyxcbiAgICAgICAgZGF0YVN0YXQ6ICdBVFRFTkRBTkNFIExPRzogVGFyZHkgcmF0ZXMganVtcGVkIDI4JSBvbiBzdHJlZXRzIHdoZXJlIFJvdXRlIDQgd2FzIGNhbmNlbGVkLicsXG4gICAgICAgIHg6IDAuNTAsXG4gICAgICAgIHk6IDAuNTcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgbGlua1Byb21wdDpcbiAgICAgICdIb3cgZG9lcyBMZW9cdTIwMTlzIGhvbWV3b3JrIGFuZCBhdHRlbmRhbmNlIHN0cnVnZ2xlIHJlZmxlY3QgYSBsYXJnZXIgUHVibGljIElzc3VlIGluIEFsZGVyYnJvb2s/JyxcbiAgICBsaW5rT3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2VfbGlua193cm9uZzEnLFxuICAgICAgICB0aXRsZTogJ0xlbyBpcyB1bm1vdGl2YXRlZCBhbmQgbmVlZHMgc3RyaWN0ZXIgbGF0ZS1ob21ld29yayBwZW5hbHRpZXMuJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdBc3N1bWUgZmFsbGluZyBncmFkZXMgYWx3YXlzIGNvbWUgZnJvbSBhIGxhY2sgb2YgcGVyc29uYWwgZWZmb3J0LicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdDaGVjayBMZW9cdTIwMTlzIHN0dWR5IGRlc2shIEhlIHdyaXRlcyBvdXQgaGlzIG1hdGggd29yayBieSBoYW5kIGFuZCBsb3ZlcyBzY2llbmNlXHUyMDE0dGhlIGJhcnJpZXJzIGFyZSBmdW5kaW5nIGZvcm11bGFzLCBicm9hZGJhbmQgYWNjZXNzLCBhbmQgY3V0IGJ1cyByb3V0ZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZV9saW5rX2NvcnJlY3QnLFxuICAgICAgICB0aXRsZTogJ1VuZXF1YWwgc2Nob29sIGZ1bmRpbmcsIGJyb2FkYmFuZCBnYXBzLCBhbmQgYnVzIGN1dHMgY3JlYXRlIHN0cnVjdHVyYWwgYmFycmllcnMgdG8gbGVhcm5pbmcuJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdDb25uZWN0IExlb1x1MjAxOXMgZGFpbHkgaHVyZGxlcyB0byBob3cgQWxkZXJicm9vayBmdW5kcyBzY2hvb2xzLCBpbnRlcm5ldCwgYW5kIHlvdXRoIHRyYW5zaXQuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnRXhhY3RseSByaWdodCEgV2hhdCBsb29rcyBsaWtlIG9uZSBzdHVkZW50XHUyMDE5cyBncmFkZSBkaXAgaXMgdGllZCB0byBhIG5laWdoYm9yaG9vZC13aWRlIHJlc291cmNlIGdhcCB0aGF0IHBvbGljeSBjYW4gZml4LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2VfbGlua193cm9uZzInLFxuICAgICAgICB0aXRsZTogJ09ubGluZSBob21ld29yayBzaG91bGQgYmUgYmFubmVkIGZvcmV2ZXIgc28gbm8gb25lIG5lZWRzIGludGVybmV0LicsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnQXZvaWQgdGVjaG5vbG9neSByYXRoZXIgdGhhbiBleHBhbmRpbmcgZmFpciBhY2Nlc3MgZm9yIGFsbCBzdHVkZW50cy4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnRGlnaXRhbCBza2lsbHMgbWF0dGVyIGluIG1vZGVybiBsaWZlISBUaGUgc3RydWN0dXJhbCBpc3N1ZSBpcyB1bmVxdWFsIGFjY2VzcyB0byByZWxpYWJsZSBicm9hZGJhbmQgYW5kIHNjaG9vbCByZXNvdXJjZXMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBwb2xpY3lQcm9tcHQ6ICdDaG9vc2UgdGhlIG1vc3QgZWZmZWN0aXZlIHNvbHV0aW9uIGZvciBBbGRlcmJyb29rXHUyMDE5cyBFZHVjYXRpb24gT3Bwb3J0dW5pdHkgR2FwOicsXG4gICAgcG9saWNpZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdlX3BvbF9pbmRpdmlkdWFsJyxcbiAgICAgICAgdGl0bGU6ICdTdHJpY3RlciBUYXJkaW5lc3MgJiBMYXRlLVdvcmsgRGV0ZW50aW9uJyxcbiAgICAgICAga2luZDogJ2luZGl2aWR1YWwnLFxuICAgICAgICBzdW1tYXJ5OiAnQXNzaWduIGFmdGVyLXNjaG9vbCBkZXRlbnRpb24gd2hlbmV2ZXIgc3R1ZGVudHMgYXJyaXZlIGxhdGUgb3IgbWlzcyBvbmxpbmUgdXBsb2Fkcy4nLFxuICAgICAgICBpbXBhY3RTY29yZTogOCxcbiAgICAgICAgd2VsbEJlaW5nRGVsdGE6IHsgaG91c2luZzogMCwgZWR1Y2F0aW9uOiAyLCBoZWFsdGg6IC0yLCB0cnVzdDogMCB9LFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnUHVuaXNoaW5nIHN0dWRlbnRzIGZvciBtaXNzaW5nIGJ1c2VzIG9yIHNsb3cgaW50ZXJuZXQgZG9lcyBub3Qgc29sdmUgdGhlIHJvb3QgY2F1c2VcdTIwMTRpdCBtYWtlcyBzY2hvb2wgZmVlbCBsZXNzIHdlbGNvbWluZy4nLFxuICAgICAgICB1bmxvY2tlZFBvbGljeU5hbWU6ICdTdHJpY3QgQXR0ZW5kYW5jZSBFbmZvcmNlbWVudCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2VfcG9sX3BhcnRpYWwnLFxuICAgICAgICB0aXRsZTogJ1dlZWtlbmQgTGlicmFyeSBXaS1GaSBIb3VycycsXG4gICAgICAgIGtpbmQ6ICdwYXJ0aWFsJyxcbiAgICAgICAgc3VtbWFyeTogJ0tlZXAgdGhlIHB1YmxpYyBsaWJyYXJ5IG9wZW4gdHdvIGV4dHJhIGhvdXJzIG9uIFNhdHVyZGF5cyBmb3IgaG9tZXdvcmsuJyxcbiAgICAgICAgaW1wYWN0U2NvcmU6IDIxLFxuICAgICAgICB3ZWxsQmVpbmdEZWx0YTogeyBob3VzaW5nOiAwLCBlZHVjYXRpb246IDExLCBoZWFsdGg6IDIsIHRydXN0OiA4IH0sXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdBIG5pY2UgY29tbXVuaXR5IGJvb3N0IGZvciB3ZWVrZW5kcywgdGhvdWdoIHN0dWRlbnRzIHN0aWxsIG5lZWQgcmVsaWFibGUgd2Vla2RheSBpbnRlcm5ldCwgZmFpciBzY2hvb2wgZnVuZGluZywgYW5kIHNhZmUgbW9ybmluZyByaWRlcy4nLFxuICAgICAgICB1bmxvY2tlZFBvbGljeU5hbWU6ICdFeHRlbmRlZCBMaWJyYXJ5IFN0dWR5IEhvdXJzJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZV9wb2xfc3lzdGVtaWMnLFxuICAgICAgICB0aXRsZTogJ0VxdWl0YWJsZSBTY2hvb2wgRnVuZGluZyArIE11bmljaXBhbCBCcm9hZGJhbmQgJiBZb3V0aCBCdXMgTG9vcCcsXG4gICAgICAgIGtpbmQ6ICdzeXN0ZW1pYycsXG4gICAgICAgIHN1bW1hcnk6XG4gICAgICAgICAgJ1Bvb2wgY2l0eS13aWRlIHNjaG9vbCBmdW5kaW5nIGZhaXJseSBhY3Jvc3MgYWxsIGRpc3RyaWN0cywgd2lyZSBhZmZvcmRhYmxlIG11bmljaXBhbCBXaS1GaSB0byBldmVyeSBhcGFydG1lbnQgYmxvY2ssIGFuZCByZXN0b3JlIFJvdXRlIDQuJyxcbiAgICAgICAgaW1wYWN0U2NvcmU6IDM1LFxuICAgICAgICB3ZWxsQmVpbmdEZWx0YTogeyBob3VzaW5nOiA2LCBlZHVjYXRpb246IDI0LCBoZWFsdGg6IDYsIHRydXN0OiAxNiB9LFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnT3V0c3RhbmRpbmcgc3RydWN0dXJhbCBzb2x1dGlvbiEgUmVzdG9yaW5nIGZhaXIgZnVuZGluZywgYnJvYWRiYW5kLCBhbmQgeW91dGggdHJhbnNpdCBsaWZ0cyB0aG91c2FuZHMgb2Ygc3R1ZGVudHMgbGlrZSBMZW8gYWxsIGF0IG9uY2UuJyxcbiAgICAgICAgdW5sb2NrZWRQb2xpY3lOYW1lOiAnRXF1aXRhYmxlIEZ1bmRpbmcgJiBZb3V0aCBUcmFuc2l0JyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBwb2xpY3lNYXBDb25uZWN0aW9uOiAnU3Ryb25nIG5laWdoYm9yaG9vZCBzY2hvb2xzIGFuZCB5b3V0aCB0cmFuc2l0IHN0cmVuZ3RoZW4gZmFtaWx5IHN0YWJpbGl0eSBhbmQgZnV0dXJlIGNhcmVlcnMuJyxcbiAgfSxcblxuICBoZWFsdGg6IHtcbiAgICBpZDogJ2hlYWx0aCcsXG4gICAgZG9tYWluOiAnSGVhbHRoICYgRW52aXJvbm1lbnQnLFxuICAgIHRpdGxlOiBcIlNhbWlyYSBPa2Fmb3IncyBNaXNzZWQgQ2hlY2t1cHNcIixcbiAgICByZXNpZGVudE5hbWU6ICdTYW1pcmEgT2thZm9yJyxcbiAgICByZXNpZGVudFJvbGU6ICdSZXRpcmVkIEJha2VyICYgQ29tbXVuaXR5IEdhcmRlbmVyJyxcbiAgICByZXNpZGVudFBvcnRyYWl0OiAnYXNzZXRzL3Nwcml0ZXMvcmVzaWRlbnRfc2FtaXJhLnBuZycsXG4gICAgbWljcm9CYWNrZ3JvdW5kOiAnbWljcm9faGVhbHRoJyxcbiAgICBpbnRlcnZpZXdJbnRybzpcbiAgICAgICdTYW1pcmEgYnJld3MgbWludCB0ZWEgaW4gaGVyIGtpdGNoZW4gYW5kIHNob3dzIHlvdSBoZXIgd2FsbCBjYWxlbmRhciB3aXRoIHR3byBjcm9zc2VkLW91dCBjbGluaWMgYXBwb2ludG1lbnRzLicsXG4gICAgaW50ZXJ2aWV3TGluZXM6IFtcbiAgICAgIHtcbiAgICAgICAgc3BlYWtlcjogJ1NhbWlyYSBPa2Fmb3InLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDSSB3YW50IHRvIGtlZXAgbXkgYXN0aG1hIHVuZGVyIGNvbnRyb2xcdTIwMTRJIGxvdmUgd2Fsa2luZyB0byB0aGUgZ2FyZGVuIGV2ZXJ5IG1vcm5pbmchIEkganVzdCBjb3VsZG5cdTIwMTl0IG1ha2UgdGhlIDktbWlsZSB0cmlwIHRvIHRoZSBob3NwaXRhbC5cdTIwMUQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgc3BlYWtlcjogJ1NhbWlyYSBPa2Fmb3InLFxuICAgICAgICB0ZXh0OiAnXHUyMDFDT3VyIGNvcm5lciBjbGluaWMgY2xvc2VkIGxhc3Qgc3ByaW5nLiBOb3cgZ2V0dGluZyB0byBhIGNoZWNrdXAgdGFrZXMgdHdvIGJ1cyB0cmFuc2ZlcnMgYW5kIG5lYXJseSB0d28gaG91cnMgZWFjaCB3YXkuXHUyMDFEJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHNwZWFrZXI6ICdTYW1pcmEgT2thZm9yJyxcbiAgICAgICAgdGV4dDogJ1x1MjAxQ0FuZCBvbiB3YXJtIGFmdGVybm9vbnMgd2hlbiBkaWVzZWwgZnJlaWdodCB0cnVja3MgaWRsZSBuZWFyIHRoZSByaXZlciB3YXJlaG91c2VzLCBoYWxmIHRoZSBzZW5pb3JzIG9uIG15IHBvcmNoIHJlYWNoIGZvciB0aGVpciBpbmhhbGVycy5cdTIwMUQnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNsdWVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGVfbWljcm9fY291bnRlcicsXG4gICAgICAgIHNjYWxlOiAnbWljcm8nLFxuICAgICAgICBsYWJlbDogJ0NsaW5pYyBDYXJkJyxcbiAgICAgICAgdGl0bGU6ICdUd28gUmVzY2hlZHVsZWQgQXBwb2ludG1lbnRzJyxcbiAgICAgICAgc3VtbWFyeTogJ1NhbWlyYVx1MjAxOXMgcmVtaW5kZXIgY2FyZCBzaG93cyBtaXNzZWQgZm9sbG93LXVwcyBhZnRlciB0aGUgbG9jYWwgY2xpbmljIGNsb3NlZC4nLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ1NoZSBjYXJlZnVsbHkgdHJhY2tzIGhlciBwcmVzY3JpcHRpb25zIG9uIHRoZSBjb3VudGVyLCBwcm92aW5nIHNoZSB2YWx1ZXMgcHJldmVudGl2ZSBjYXJlIHdoZW4gaXQgaXMgcmVhY2hhYmxlLicsXG4gICAgICAgIHF1b3RlOiAnXHUyMDFDV2hlbiB0aGUgY2xpbmljIHdhcyB0aHJlZSBibG9ja3MgYXdheSwgSSBuZXZlciBtaXNzZWQgYSBzaW5nbGUgY2hlY2t1cC5cdTIwMUQnLFxuICAgICAgICB4OiAwLjI0LFxuICAgICAgICB5OiAwLjYyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoZV9taWNyb193aW5kb3cnLFxuICAgICAgICBzY2FsZTogJ21pY3JvJyxcbiAgICAgICAgbGFiZWw6ICdBaXIgSm91cm5hbCcsXG4gICAgICAgIHRpdGxlOiAnQXN0aG1hIEZsYXJlLVVwIE5vdGVzJyxcbiAgICAgICAgc3VtbWFyeTogJ0JyZWF0aGluZyBzeW1wdG9tcyBzcGlrZSBvbiBkYXlzIHdoZW4gd2luZCBibG93cyBmcm9tIHRoZSByaXZlciBmcmVpZ2h0IGNvcnJpZG9yLicsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnU2FtaXJhIGtlZXBzIHdpbmRvd3Mgc2h1dCBvbiBoZWF2eS10cnVjayBhZnRlcm5vb25zLCBhbG9uZyB3aXRoIHNldmVyYWwgeW91bmcgZmFtaWxpZXMgb24gdGhlIHNhbWUgc3RyZWV0LicsXG4gICAgICAgIHg6IDAuMzQsXG4gICAgICAgIHk6IDAuNDIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hlX21pY3JvX3BvcmNoJyxcbiAgICAgICAgc2NhbGU6ICdtaWNybycsXG4gICAgICAgIGxhYmVsOiAnUG9yY2ggVmlldycsXG4gICAgICAgIHRpdGxlOiAnRGlzdGFudCBTdGFja3MgJiBRdWlldCBCdXMgU3RvcCcsXG4gICAgICAgIHN1bW1hcnk6ICdGcm9tIHRoZSBwb3JjaCBkb29yd2F5LCBpbmR1c3RyaWFsIGhhemUgaXMgdmlzaWJsZSBhbmQgbm8gZGlyZWN0IGNsaW5pYyBidXMgcGFzc2VzLicsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnTmVpZ2hib3JzIHdpdGhvdXQgY2FycyBoYXZlIHRvIGFzayByZWxhdGl2ZXMgdG8gdGFrZSB1bnBhaWQgaG91cnMgb2ZmIHdvcmsganVzdCB0byBkcml2ZSB0aGVtIHRvIHJvdXRpbmUgYXBwb2ludG1lbnRzLicsXG4gICAgICAgIHg6IDAuNjMsXG4gICAgICAgIHk6IDAuNTIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hlX21hY3JvX2NsaW5pYycsXG4gICAgICAgIHNjYWxlOiAnbWFjcm8nLFxuICAgICAgICBsYWJlbDogJ0NsaW5pYyBDbG9zdXJlJyxcbiAgICAgICAgdGl0bGU6ICdIZWFsdGhjYXJlIEFjY2VzcyBEZXNlcnQnLFxuICAgICAgICBzdW1tYXJ5OiAnQ29uc29saWRhdGluZyBjbGluaWNzIG1vdmVkIHByaW1hcnkgY2FyZSA5IG1pbGVzIG91dHNpZGUgUml2ZXJiZW5kLicsXG4gICAgICAgIGRldGFpbDpcbiAgICAgICAgICAnV2hlbiByZWdpb25hbCBoZWFsdGggbmV0d29ya3MgY2xvc2VkIHNtYWxsZXIgbmVpZ2hib3Job29kIGNsaW5pY3MgdG8gY2VudHJhbGl6ZSBvZmZpY2VzLCBwcmV2ZW50aXZlIHZpc2l0cyBkcm9wcGVkIDQxJSBhY3Jvc3MgQWxkZXJicm9va1x1MjAxOXMgc291dGggYW5kIHJpdmVyIGRpc3RyaWN0cy4nLFxuICAgICAgICBkYXRhU3RhdDogJ0hFQUxUSCBSRVBPUlQ6IFByZXZlbnRpdmUgY2hlY2t1cHMgZmVsbCA0MSUgYWZ0ZXIgdGhlIFJpdmVyYmVuZCBDbGluaWMgY2xvc2VkLicsXG4gICAgICAgIHg6IDAuODQsXG4gICAgICAgIHk6IDAuNDYsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2hlX21hY3JvX2FpcicsXG4gICAgICAgIHNjYWxlOiAnbWFjcm8nLFxuICAgICAgICBsYWJlbDogJ0FpciBRdWFsaXR5JyxcbiAgICAgICAgdGl0bGU6ICdJbmR1c3RyaWFsIFpvbmluZyAmIEZyZWlnaHQgSGF6ZScsXG4gICAgICAgIHN1bW1hcnk6ICdIZWF2eSBkaWVzZWwgdHJ1Y2sgcm91dGVzIHBhc3Mgd2l0aGluIDIwMCBmZWV0IG9mIGhvbWVzIGFuZCBwbGF5Z3JvdW5kcy4nLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ091dGRhdGVkIGluZHVzdHJpYWwgem9uaW5nIGFsbG93cyBoaWdoLWVtaXNzaW9uIGZyZWlnaHQgaWRsaW5nIG5leHQgdG8gYXBhcnRtZW50cyBhbmQgc2Nob29scywgZG91YmxpbmcgY2hpbGRob29kIGFuZCBzZW5pb3IgYXN0aG1hIHJhdGVzIGluIHRoZSByaXZlciB2YWxsZXkuJyxcbiAgICAgICAgZGF0YVN0YXQ6ICdBSVIgTU9OSVRPUjogUml2ZXJiZW5kIGFzdGhtYSBFUiB2aXNpdHMgYXJlIDIuM3ggaGlnaGVyIHRoYW4gaGlsbHNpZGUgbmVpZ2hib3Job29kcy4nLFxuICAgICAgICB4OiAwLjMxLFxuICAgICAgICB5OiAwLjM5LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoZV9tYWNyb190cmFuc2l0JyxcbiAgICAgICAgc2NhbGU6ICdtYWNybycsXG4gICAgICAgIGxhYmVsOiAnTWVkaWNhbCBUcmFuc2l0JyxcbiAgICAgICAgdGl0bGU6ICdNaXNzaW5nIERpcmVjdCBNZWRpY2FsIEJ1cycsXG4gICAgICAgIHN1bW1hcnk6ICdaZXJvIGRpcmVjdCBidXMgbGluZXMgbGluayByaXZlcmZyb250IGhvbWVzIHRvIHRoZSByZWdpb25hbCBob3NwaXRhbC4nLFxuICAgICAgICBkZXRhaWw6XG4gICAgICAgICAgJ1RyYW5zaXQgbWFwcyBwcmlvcml0aXplIGhpZ2h3YXkgY29tbXV0ZXJzIG92ZXIgc2VuaW9ycyBhbmQgY2FyZWdpdmVycyB0cmF2ZWxpbmcgdG8gY2xpbmljcyBkdXJpbmcgbWlkZGF5IGhvdXJzLicsXG4gICAgICAgIGRhdGFTdGF0OiAnVFJBTlNJVCBBVURJVDogQXZlcmFnZSByb3VuZC10cmlwIGNsaW5pYyB0cmF2ZWwgYnkgYnVzIGlzIDEwNSBtaW51dGVzLicsXG4gICAgICAgIHg6IDAuNTIsXG4gICAgICAgIHk6IDAuNTksXG4gICAgICB9LFxuICAgIF0sXG4gICAgbGlua1Byb21wdDpcbiAgICAgICdDb25uZWN0aW5nIFNhbWlyYVx1MjAxOXMga2l0Y2hlbiB0byBBbGRlcmJyb29rXHUyMDE5cyBoZWFsdGggYW5kIHpvbmluZyBtYXAsIHdoYXQgaXMgdGhlIFB1YmxpYyBJc3N1ZSBiZWhpbmQgaGVyIG1pc3NlZCBjaGVja3Vwcz8nLFxuICAgIGxpbmtPcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGVfbGlua193cm9uZzEnLFxuICAgICAgICB0aXRsZTogJ1NhbWlyYSBmb3JnZXRzIGhlciBhcHBvaW50bWVudHMgYW5kIG5lZWRzIG1vcmUgcmVtaW5kZXIgcG9zdGNhcmRzLicsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnVHJlYXQgbWlzc2VkIHZpc2l0cyBhcyBhbiBpbmRpdmlkdWFsIG1lbW9yeSBwcm9ibGVtLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdMb29rIGF0IGhlciBraXRjaGVuIGNvdW50ZXJcdTIwMTRzaGUgbmV2ZXIgbWlzc2VkIGEgY2hlY2t1cCB3aGVuIHRoZSBjbGluaWMgd2FzIG5lYXJieSEgVGhlIGJhcnJpZXIgaXMgZGlzdGFuY2UsIHRyYW5zaXQsIGFuZCBsb2NhbCBhaXIgcXVhbGl0eS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoZV9saW5rX2NvcnJlY3QnLFxuICAgICAgICB0aXRsZTogJ0NsaW5pYyBjbG9zdXJlcywgdHJhbnNpdCBkZXNlcnRzLCBhbmQgaW5kdXN0cmlhbCBhaXIgem9uaW5nIGNyZWF0ZSB1bmVxdWFsIGhlYWx0aCBvdXRjb21lcy4nLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0Nvbm5lY3QgU2FtaXJhXHUyMDE5cyBhc3RobWEgYW5kIG1pc3NlZCB2aXNpdHMgdG8gaGVhbHRoY2FyZSBnZW9ncmFwaHkgYW5kIGNsZWFuLWFpciBydWxlcy4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdXZWxsIHJlYXNvbmVkISBXaGVyZSBhIGNvbW11bml0eSBwbGFjZXMgY2xpbmljcywgYnVzIGxpbmVzLCBhbmQgY2xlYW4tYWlyIGJ1ZmZlcnMgZGlyZWN0bHkgc2hhcGVzIHJlc2lkZW50c1x1MjAxOSBldmVyeWRheSBoZWFsdGguJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGVfbGlua193cm9uZzInLFxuICAgICAgICB0aXRsZTogJ0FzdGhtYSBvbmx5IGRlcGVuZHMgb24gZ2VuZXRpY3MgYW5kIGhhcyBub3RoaW5nIHRvIGRvIHdpdGggbmVpZ2hib3Job29kIGRlc2lnbi4nLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0lnbm9yZSBlbnZpcm9ubWVudGFsIGFpci1xdWFsaXR5IGRhdGEgYWNyb3NzIGRpc3RyaWN0cy4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnQ2hlY2sgdGhlIEFpciBNb25pdG9yIGNsdWUhIFJpdmVyYmVuZCBhc3RobWEgRVIgdmlzaXRzIGFyZSAyLjN4IGhpZ2hlciByaWdodCBuZXh0IHRvIHRoZSBmcmVpZ2h0IGNvcnJpZG9yXHUyMDE0ZW52aXJvbm1lbnQgYW5kIHBvbGljeSBtYXR0ZXIgaHVnZWx5LicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcG9saWN5UHJvbXB0OiAnQ2hvb3NlIHRoZSBtb3N0IGVmZmVjdGl2ZSBzb2x1dGlvbiBmb3IgQWxkZXJicm9va1x1MjAxOXMgQ29tbXVuaXR5IEhlYWx0aCBjaGFsbGVuZ2U6JyxcbiAgICBwb2xpY2llczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2hlX3BvbF9pbmRpdmlkdWFsJyxcbiAgICAgICAgdGl0bGU6ICdTZW5kIEF1dG9tYXRlZCBSZW1pbmRlciBUZXh0cycsXG4gICAgICAgIGtpbmQ6ICdpbmRpdmlkdWFsJyxcbiAgICAgICAgc3VtbWFyeTogJ1RleHQgcmVzaWRlbnRzIHR3aWNlIGJlZm9yZSBldmVyeSBtZWRpY2FsIGFwcG9pbnRtZW50LicsXG4gICAgICAgIGltcGFjdFNjb3JlOiA5LFxuICAgICAgICB3ZWxsQmVpbmdEZWx0YTogeyBob3VzaW5nOiAwLCBlZHVjYXRpb246IDAsIGhlYWx0aDogMywgdHJ1c3Q6IDIgfSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1JlbWluZGVycyBhcmUgcG9saXRlLCBidXQgdGhleSBjYW5ub3Qgc2hvcnRlbiBhIDEwNS1taW51dGUgYnVzIHRyYW5zZmVyIG9yIGNsZWFuIHVwIGRpZXNlbCBleGhhdXN0IG91dHNpZGUgcGVvcGxlXHUyMDE5cyB3aW5kb3dzLicsXG4gICAgICAgIHVubG9ja2VkUG9saWN5TmFtZTogJ0F1dG9tYXRlZCBBcHBvaW50bWVudCBSZW1pbmRlcnMnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdoZV9wb2xfcGFydGlhbCcsXG4gICAgICAgIHRpdGxlOiAnTW9udGhseSBQb3AtVXAgQ2hlY2t1cCBUZW50JyxcbiAgICAgICAga2luZDogJ3BhcnRpYWwnLFxuICAgICAgICBzdW1tYXJ5OiAnSG9zdCBhIHZvbHVudGVlciBibG9vZC1wcmVzc3VyZSB0ZW50IGF0IHRoZSBwYXJrIG9uY2UgYSBtb250aC4nLFxuICAgICAgICBpbXBhY3RTY29yZTogMjIsXG4gICAgICAgIHdlbGxCZWluZ0RlbHRhOiB7IGhvdXNpbmc6IDAsIGVkdWNhdGlvbjogMiwgaGVhbHRoOiAxMiwgdHJ1c3Q6IDggfSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0EgZnJpZW5kbHkgbmVpZ2hib3Job29kIHN0ZXAgdGhhdCBoZWxwcyBzb21lIHJlc2lkZW50cywgdGhvdWdoIG9uZ29pbmcgYXN0aG1hIGNhcmUgYW5kIGNsZWFuZXIgYWlyIG5lZWQgcGVybWFuZW50IGluZnJhc3RydWN0dXJlLicsXG4gICAgICAgIHVubG9ja2VkUG9saWN5TmFtZTogJ01vbnRobHkgV2VsbG5lc3MgUG9wLVVwJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaGVfcG9sX3N5c3RlbWljJyxcbiAgICAgICAgdGl0bGU6ICdOZWlnaGJvcmhvb2QgSGVhbHRoIEh1YiArIERpcmVjdCBNZWRpY2FsIEJ1cyAmIENsZWFuLUFpciBCdWZmZXInLFxuICAgICAgICBraW5kOiAnc3lzdGVtaWMnLFxuICAgICAgICBzdW1tYXJ5OlxuICAgICAgICAgICdSZW9wZW4gYSBjb21tdW5pdHkgY2xpbmljIGh1YiwgYWRkIGEgZGlyZWN0IDE1LW1pbnV0ZSBtZWRpY2FsIHNodXR0bGUsIGFuZCBjcmVhdGUgZ3JlZW4gdHJlZSBidWZmZXJzIHdpdGggZWxlY3RyaWMgZnJlaWdodCB6b25lcy4nLFxuICAgICAgICBpbXBhY3RTY29yZTogMzUsXG4gICAgICAgIHdlbGxCZWluZ0RlbHRhOiB7IGhvdXNpbmc6IDYsIGVkdWNhdGlvbjogNiwgaGVhbHRoOiAyNCwgdHJ1c3Q6IDE2IH0sXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdUcmFuc2Zvcm1hdGl2ZSBzdHJ1Y3R1cmFsIHNvbHV0aW9uISBQcmV2ZW50aXZlIGNhcmUgYmVjb21lcyBlYXN5IHRvIHJlYWNoLCBhbmQgY2xlYW5lciByaXZlcmZyb250IGFpciBwcm90ZWN0cyBib3RoIHNlbmlvcnMgYW5kIGtpZHMgYXQgc2Nob29sLicsXG4gICAgICAgIHVubG9ja2VkUG9saWN5TmFtZTogJ05laWdoYm9yaG9vZCBDbGluaWMgJiBDbGVhbi1BaXIgQnVmZmVyJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBwb2xpY3lNYXBDb25uZWN0aW9uOiAnQ2xlYW4gYWlyIGFuZCBsb2NhbCBjbGluaWNzIHJlZHVjZSBtaXNzZWQgc2Nob29sIGRheXMgYW5kIGtlZXAgd29ya2luZyBmYW1pbGllcyBoZWFsdGh5LicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ0FTRV9PUkRFUjogQ2FzZUlkW10gPSBbJ2hvdXNpbmcnLCAnZWR1Y2F0aW9uJywgJ2hlYWx0aCddO1xuXG5leHBvcnQgY29uc3QgU1VNTUlUX1JPVU5EUzogU3VtbWl0Um91bmRbXSA9IFtcbiAge1xuICAgIGlkOiAnc3VtbWl0XzEnLFxuICAgIHRvcGljOiAnTW90aW9uIDE6IEVjb25vbWljIFJlY292ZXJ5ICYgQWZmb3JkYWJsZSBIb21lcycsXG4gICAgc3BlYWtlcjogJ0NvdW5jaWxtZW1iZXIgUGF0ZWwnLFxuICAgIGRpbGVtbWE6XG4gICAgICAnXHUyMDFDV2UgaGF2ZSBcXCQxMiBtaWxsaW9uIGluIHJlY292ZXJ5IGZ1bmRzIGFmdGVyIHRoZSBtaWxsIGNsb3N1cmUuIFNvbWUgYXJndWUgd2Ugc2hvdWxkIG9ubHkgcnVuIHJlc3VtZSB3b3Jrc2hvcHM7IG90aGVycyB3YW50IHRvIHBhaXIgbWl4ZWQtaW5jb21lIGFwYXJ0bWVudHMgd2l0aCBwYWlkIGdyZWVuLXRlY2ggcmV0cmFpbmluZy5cdTIwMUQnLFxuICAgIGNob2ljZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV9pbmQnLFxuICAgICAgICBsYWJlbDogJ1Jlc3VtZSBXb3Jrc2hvcHMgT25seScsXG4gICAgICAgIGFwcHJvYWNoOiAnaW5kaXZpZHVhbCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnU3BlbmQgbWluaW1hbGx5IG9uIGpvYi1pbnRlcnZpZXcgY29hY2hpbmcgYW5kIGtlZXAgY3VycmVudCBzaW5nbGUtZmFtaWx5IHpvbmluZyB1bmNoYW5nZWQuJyxcbiAgICAgICAgb3V0Y29tZTpcbiAgICAgICAgICAnUmVzaWRlbnRzIHBvbGlzaCB0aGVpciByZXN1bWVzLCBidXQgcmVudHMgcmVtYWluIHVuYWZmb3JkYWJsZSBhbmQgMTgsMDAwIHdvcmtlcnMgc3RpbGwgbGFjayBsb2NhbCBvcGVuaW5ncy4nLFxuICAgICAgICBkZWx0YXM6IHsgaG91c2luZzogMiwgZWR1Y2F0aW9uOiAwLCBoZWFsdGg6IDAsIHRydXN0OiAtNCB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV9jb21wJyxcbiAgICAgICAgbGFiZWw6ICdTaG9ydC1UZXJtIFRheCBSZWJhdGVzJyxcbiAgICAgICAgYXBwcm9hY2g6ICdjb21wcm9taXNlJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdHaXZlIG9uZS10aW1lIHJlYmF0ZSBjaGVja3MgdG8gZmFtaWxpZXMgd2l0aG91dCB1cGRhdGluZyB6b25pbmcgb3IgcmV0cmFpbmluZyBwcm9ncmFtcy4nLFxuICAgICAgICBvdXRjb21lOlxuICAgICAgICAgICdGYW1pbGllcyBnZXQgYSBicmllZiBicmVhdGhpbmcgc3BlbGwgdGhpcyB3aW50ZXIsIHRob3VnaCBob3VzaW5nIHNob3J0YWdlcyBjb250aW51ZSBuZXh0IHllYXIuJyxcbiAgICAgICAgZGVsdGFzOiB7IGhvdXNpbmc6IDYsIGVkdWNhdGlvbjogMiwgaGVhbHRoOiAyLCB0cnVzdDogNCB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV9zeXMnLFxuICAgICAgICBsYWJlbDogJ01peGVkLUluY29tZSBIb3VzaW5nICsgUmV0cmFpbmluZyBDb21wYWN0JyxcbiAgICAgICAgYXBwcm9hY2g6ICdzeXN0ZW1pYycsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdDby1pbnZlc3QgaW4gYWZmb3JkYWJsZSBhcGFydG1lbnRzIG5lYXIgdHJhbnNpdCBhbmQgcGFpZCBhcHByZW50aWNlc2hpcHMgZm9yIGZvcm1lciBtaWxsIHdvcmtlcnMuJyxcbiAgICAgICAgb3V0Y29tZTpcbiAgICAgICAgICAnQXBwbGF1c2UgZmlsbHMgdGhlIGhhbGwhIEV2aWN0aW9ucyBkcm9wIDYwJSBhbmQgZGlzcGxhY2VkIHdvcmtlcnMgdHJhbnNpdGlvbiBpbnRvIGNsZWFuLWVuZXJneSBjYXJlZXJzLicsXG4gICAgICAgIGRlbHRhczogeyBob3VzaW5nOiAxNCwgZWR1Y2F0aW9uOiA1LCBoZWFsdGg6IDQsIHRydXN0OiAxMiB9LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdW1taXRfMicsXG4gICAgdG9waWM6ICdNb3Rpb24gMjogQ2xvc2luZyB0aGUgWW91dGggT3Bwb3J0dW5pdHkgR2FwJyxcbiAgICBzcGVha2VyOiAnUHJpbmNpcGFsIEJyb29rcyAoUml2ZXJiZW5kIE1pZGRsZSknLFxuICAgIGRpbGVtbWE6XG4gICAgICAnXHUyMDFDT3VyIHN0dWRlbnRzIGFyZSBicmlnaHQgYW5kIGVhZ2VyLCB5ZXQgZGlnaXRhbCBob21ld29yayBhbmQgY3V0IGJ1cyBsaW5lcyBsZWF2ZSByaXZlcmZyb250IGtpZHMgYmVoaW5kLiBIb3cgc2hvdWxkIHRoZSB0b3duIGludmVzdCBpdHMgZWR1Y2F0aW9uIGxldnk/XHUyMDFEJyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfaW5kJyxcbiAgICAgICAgbGFiZWw6ICdIb25vci1Sb2xsIEdpZnQgQ2FyZHMnLFxuICAgICAgICBhcHByb2FjaDogJ2luZGl2aWR1YWwnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1Jld2FyZCB0b3AgaW5kaXZpZHVhbCBncmFkZXMgd2l0aCBwcml6ZXMgd2hpbGUga2VlcGluZyBkaXN0cmljdCBmdW5kaW5nIHVuZXF1YWwuJyxcbiAgICAgICAgb3V0Y29tZTpcbiAgICAgICAgICAnU3R1ZGVudHMgd2hvIGFscmVhZHkgaGF2ZSBob21lIFdpLUZpIHdpbiBwcml6ZXMsIHdoaWxlIHRoZSBob21ld29yayBnYXAgd2lkZW5zIGFjcm9zcyB0b3duLicsXG4gICAgICAgIGRlbHRhczogeyBob3VzaW5nOiAwLCBlZHVjYXRpb246IDIsIGhlYWx0aDogMCwgdHJ1c3Q6IC0zIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyX2NvbXAnLFxuICAgICAgICBsYWJlbDogJ0xvYW5lciBUYWJsZXRzIFdpdGhvdXQgSG9tZSBXaS1GaScsXG4gICAgICAgIGFwcHJvYWNoOiAnY29tcHJvbWlzZScsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnSGFuZCBvdXQgdGFibGV0cyBhdCBzY2hvb2wsIHRob3VnaCBmYW1pbGllcyBzdGlsbCBsYWNrIHJlbGlhYmxlIGhvbWUgYnJvYWRiYW5kLicsXG4gICAgICAgIG91dGNvbWU6XG4gICAgICAgICAgJ0NsYXNzcm9vbXMgaW1wcm92ZSBtb2Rlc3RseSwgeWV0IHN0dWRlbnRzIHN0aWxsIGNyb3dkIGludG8gcGFya2luZyBsb3RzIGZvciBXaS1GaSBhZnRlciBkaW5uZXIuJyxcbiAgICAgICAgZGVsdGFzOiB7IGhvdXNpbmc6IDAsIGVkdWNhdGlvbjogNywgaGVhbHRoOiAxLCB0cnVzdDogNCB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMl9zeXMnLFxuICAgICAgICBsYWJlbDogJ0ZhaXIgUGVyLVN0dWRlbnQgRnVuZGluZyArIFRvd24gV2ktRmkgJiBZb3V0aCBCdXMnLFxuICAgICAgICBhcHByb2FjaDogJ3N5c3RlbWljJyxcbiAgICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICAgJ0VxdWFsaXplIHBlci1zdHVkZW50IGZ1bmRpbmcsIHdpcmUgYWZmb3JkYWJsZSBtdW5pY2lwYWwgaW50ZXJuZXQsIGFuZCByZXN0b3JlIHlvdXRoIGJ1cyByb3V0ZXMuJyxcbiAgICAgICAgb3V0Y29tZTpcbiAgICAgICAgICAnSG9tZXdvcmsgY29tcGxldGlvbiBqdW1wcyA0MiUgYW5kIGFmdGVyLXNjaG9vbCByb2JvdGljcyAmIGFydHMgY2x1YnMgZG91YmxlIGluIGVucm9sbG1lbnQhJyxcbiAgICAgICAgZGVsdGFzOiB7IGhvdXNpbmc6IDQsIGVkdWNhdGlvbjogMTUsIGhlYWx0aDogNCwgdHJ1c3Q6IDEyIH0sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N1bW1pdF8zJyxcbiAgICB0b3BpYzogJ01vdGlvbiAzOiBIZWFsdGh5IEFpciAmIFJlYWNoYWJsZSBDYXJlJyxcbiAgICBzcGVha2VyOiAnTnVyc2UgRWxlbmEgUmV5ZXMnLFxuICAgIGRpbGVtbWE6XG4gICAgICAnXHUyMDFDUml2ZXJiZW5kXHUyMDE5cyBhc3RobWEgdmlzaXRzIGFyZSBtb3JlIHRoYW4gZG91YmxlIHRoZSBoaWxsc2lkZVx1MjAxOXMsIGFuZCBzZW5pb3JzIHNwZW5kIG5lYXJseSB0d28gaG91cnMgcmVhY2hpbmcgYSBjbGluaWMuIFdoYXQgaXMgb3VyIHNoYXJlZCBwdWJsaWMgY29tbWl0bWVudD9cdTIwMUQnLFxuICAgIGNob2ljZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM19pbmQnLFxuICAgICAgICBsYWJlbDogJ0hlYWx0aHktTGl2aW5nIEZseWVycycsXG4gICAgICAgIGFwcHJvYWNoOiAnaW5kaXZpZHVhbCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnRW5jb3VyYWdlIHJlc2lkZW50cyB0byBleGVyY2lzZSBpbmRvb3JzIG9uIGhhenkgZGF5cyB3aXRob3V0IGNoYW5naW5nIGNsaW5pYyBvciBmcmVpZ2h0IHJ1bGVzLicsXG4gICAgICAgIG91dGNvbWU6XG4gICAgICAgICAgJ1Jlc2lkZW50cyBmZWVsIHVuaGVhcmRcdTIwMTRpbmRvb3IgdGlwcyBjYW5ub3Qgc29sdmUgZGllc2VsIGV4aGF1c3Qgb3IgYSA5LW1pbGUgY2xpbmljIGdhcC4nLFxuICAgICAgICBkZWx0YXM6IHsgaG91c2luZzogMCwgZWR1Y2F0aW9uOiAwLCBoZWFsdGg6IDIsIHRydXN0OiAtNCB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM19jb21wJyxcbiAgICAgICAgbGFiZWw6ICdXZWVrZW5kIFNodXR0bGUgT25seScsXG4gICAgICAgIGFwcHJvYWNoOiAnY29tcHJvbWlzZScsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnUnVuIGEgU2F0dXJkYXkgaG9zcGl0YWwgdmFuLCBsZWF2aW5nIHdlZWtkYXkgYXBwb2ludG1lbnRzIGFuZCBhaXIgcXVhbGl0eSB1bmNoYW5nZWQuJyxcbiAgICAgICAgb3V0Y29tZTpcbiAgICAgICAgICAnV2Vla2VuZCB2aXNpdHMgcmlzZSBzbGlnaHRseSwgdGhvdWdoIHdlZWtkYXkgYXN0aG1hIGZsYXJlLXVwcyBjb250aW51ZSBuZWFyIHRoZSByaXZlcmZyb250LicsXG4gICAgICAgIGRlbHRhczogeyBob3VzaW5nOiAxLCBlZHVjYXRpb246IDIsIGhlYWx0aDogNywgdHJ1c3Q6IDUgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczNfc3lzJyxcbiAgICAgICAgbGFiZWw6ICdSaXZlcmJlbmQgQ2xpbmljIEh1YiArIENsZWFuLUFpciBGcmVpZ2h0IENvcnJpZG9yJyxcbiAgICAgICAgYXBwcm9hY2g6ICdzeXN0ZW1pYycsXG4gICAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAgICdPcGVuIGEgbmVpZ2hib3Job29kIGNsaW5pYywgcnVuIGEgMTUtbWludXRlIG1lZGljYWwgbG9vcCwgYW5kIHBsYW50IGEgZ3JlZW4gY2xlYW4tYWlyIGJ1ZmZlci4nLFxuICAgICAgICBvdXRjb21lOlxuICAgICAgICAgICdQcmV2ZW50aXZlIGNoZWNrdXBzIHJlYm91bmQgYnkgNTUlLCBhc3RobWEgRVIgdHJpcHMgZmFsbCBzaGFycGx5LCBhbmQgQWxkZXJicm9vayB0aHJpdmVzIHRvZ2V0aGVyIScsXG4gICAgICAgIGRlbHRhczogeyBob3VzaW5nOiA1LCBlZHVjYXRpb246IDUsIGhlYWx0aDogMTUsIHRydXN0OiAxMiB9LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIC8vIFJlc29uYW50IGxvdy1odW0gb3B0aWNhbCB6b29tIHN5bnRoIG5vZGVzIChjcmVhdGVkIG9uIGF1ZGlvLmNvbnRleHQgYWZ0ZXIgdW5sb2NrKVxuICBwcml2YXRlIGh1bU9zYzE6IE9zY2lsbGF0b3JOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaHVtT3NjMjogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodW1GaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodW1HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1bUZhZGVUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnc29jaWFsX2xlbnNfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fYWxkZXJicm9vay5tcDMnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICBjbHVlOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbHVlLndhdicsXG4gICAgICBsaW5rOiAnYXNzZXRzL2F1ZGlvL3NmeF9saW5rLndhdicsXG4gICAgICBwb3B1cDogJ2Fzc2V0cy9hdWRpby9zZnhfcG9wdXAud2F2JyxcbiAgICAgIHBvbGljeTogJ2Fzc2V0cy9hdWRpby9zZnhfcG9saWN5LndhdicsXG4gICAgICBudWRnZTogJ2Fzc2V0cy9hdWRpby9zZnhfbnVkZ2Uud2F2JyxcbiAgICAgIHpvb21faHVtOiAnYXNzZXRzL2F1ZGlvL3NmeF96b29tX2h1bS53YXYnLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gICAgdGhpcy5lbnN1cmVIdW1TeW50aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVIdW1TeW50aCgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhZGVzdCB8fCB0aGlzLmh1bU9zYzEpIHJldHVybjtcblxuICAgIHRyeSB7XG4gICAgICBjb25zdCBvc2MxID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IG9zYzIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG5cbiAgICAgIG9zYzEudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYzIudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MxLmZyZXF1ZW5jeS52YWx1ZSA9IDg4O1xuICAgICAgb3NjMi5mcmVxdWVuY3kudmFsdWUgPSAxMzI7XG5cbiAgICAgIGZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgICAgZmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDI0MDtcbiAgICAgIGZpbHRlci5RLnZhbHVlID0gMi40O1xuXG4gICAgICBnYWluLmdhaW4udmFsdWUgPSAwLjAwMDE7XG5cbiAgICAgIG9zYzEuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgb3NjMi5jb25uZWN0KGZpbHRlcik7XG4gICAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChkZXN0KTtcblxuICAgICAgb3NjMS5zdGFydCgpO1xuICAgICAgb3NjMi5zdGFydCgpO1xuXG4gICAgICB0aGlzLmh1bU9zYzEgPSBvc2MxO1xuICAgICAgdGhpcy5odW1Pc2MyID0gb3NjMjtcbiAgICAgIHRoaXMuaHVtRmlsdGVyID0gZmlsdGVyO1xuICAgICAgdGhpcy5odW1HYWluID0gZ2FpbjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGxiYWNrIHNhZmVseSB0byBwcmUtcmVuZGVyZWQgd2F2IGN1ZSBpZiBXZWJBdWRpbyBub2RlIGNyZWF0aW9uIGZhaWxzXG4gICAgfVxuICB9XG5cbiAgLyoqIFRyaWdnZXJlZCB3aGVuZXZlciB0aGUgcGxheWVyIHNsaWRlcyB0aGUgem9vbSBsZW5zICh6b29tIGluIFswLCAxXSkgKi9cbiAgcHVsc2Vab29tSHVtKHpvb206IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIHRoaXMuZW5zdXJlSHVtU3ludGgoKTtcblxuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBpZiAoY3R4ICYmIHRoaXMuaHVtT3NjMSAmJiB0aGlzLmh1bU9zYzIgJiYgdGhpcy5odW1GaWx0ZXIgJiYgdGhpcy5odW1HYWluKSB7XG4gICAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAvLyBXYXJtIGxvdyByZXNvbmFudCBmcmVxdWVuY3kgZ2xpZGVzIGZyb20gODIgSHogKE1pY3JvKSB0byAxMzggSHogKE1hY3JvKVxuICAgICAgY29uc3QgYmFzZUZyZXEgPSA4MiArIHpvb20gKiA1NjtcbiAgICAgIC8vIFBlYWsgaGFybW9uaWMgd2FybXRoIGluIHRoZSAwLjQwLi4wLjYwIFNvY2lvbG9naWNhbCBJbWFnaW5hdGlvbiBicmlkZ2Ugem9uZVxuICAgICAgY29uc3QgYnJpZGdlUHJveGltaXR5ID0gTWF0aC5tYXgoMCwgMSAtIE1hdGguYWJzKHpvb20gLSAwLjUpICogMy41KTtcbiAgICAgIGNvbnN0IHRhcmdldEdhaW4gPSAwLjA5NSArIGJyaWRnZVByb3hpbWl0eSAqIDAuMDU1O1xuICAgICAgY29uc3QgY3V0b2ZmID0gMjEwICsgem9vbSAqIDE5MCArIGJyaWRnZVByb3hpbWl0eSAqIDE0MDtcblxuICAgICAgdGhpcy5odW1Pc2MxLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoYmFzZUZyZXEsIG5vdywgMC4wNCk7XG4gICAgICB0aGlzLmh1bU9zYzIuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZShiYXNlRnJlcSAqIDEuNSwgbm93LCAwLjA0KTtcbiAgICAgIHRoaXMuaHVtRmlsdGVyLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoY3V0b2ZmLCBub3csIDAuMDUpO1xuICAgICAgdGhpcy5odW1HYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzKG5vdyk7XG4gICAgICB0aGlzLmh1bUdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUodGFyZ2V0R2Fpbiwgbm93LCAwLjAzNSk7XG5cbiAgICAgIGlmICh0aGlzLmh1bUZhZGVUaW1lciAhPT0gbnVsbCkge1xuICAgICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuaHVtRmFkZVRpbWVyKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuaHVtRmFkZVRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuYXVkaW8uY29udGV4dCB8fCAhdGhpcy5odW1HYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHQgPSB0aGlzLmF1ZGlvLmNvbnRleHQuY3VycmVudFRpbWU7XG4gICAgICAgIHRoaXMuaHVtR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZSgwLjAwMDEsIHQsIDAuMTQpO1xuICAgICAgfSwgMTUwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd6b29tX2h1bScsIHsgdm9sdW1lOiAwLjM1LCByYXRlOiAwLjg1ICsgem9vbSAqIDAuMywgbWluR2FwTXM6IDI0MCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjQ4LCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwbGF5Q2x1ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsdWUnLCB7IHZvbHVtZTogMC42MiB9KTtcbiAgfVxuXG4gIHBsYXlMaW5rKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbGluaycsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICB9XG5cbiAgcGxheVBvcHVwKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncG9wdXAnLCB7IHZvbHVtZTogMC41IH0pO1xuICB9XG5cbiAgcGxheVBvbGljeSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BvbGljeScsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICB9XG5cbiAgcGxheU51ZGdlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbnVkZ2UnLCB7IHZvbHVtZTogMC41MiB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9ICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmF1ZGlvLnNldE11dGVkKG5leHQpO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmh1bUZhZGVUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmh1bUZhZGVUaW1lcik7XG4gICAgICB0aGlzLmh1bUZhZGVUaW1lciA9IG51bGw7XG4gICAgfVxuICAgIHRyeSB7XG4gICAgICB0aGlzLmh1bU9zYzE/LnN0b3AoKTtcbiAgICAgIHRoaXMuaHVtT3NjMj8uc3RvcCgpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gaWdub3JlXG4gICAgfVxuICAgIHRoaXMuaHVtT3NjMSA9IG51bGw7XG4gICAgdGhpcy5odW1Pc2MyID0gbnVsbDtcbiAgICB0aGlzLmh1bUZpbHRlciA9IG51bGw7XG4gICAgdGhpcy5odW1HYWluID0gbnVsbDtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBDQVNFX1NUVURJRVMgfSBmcm9tICcuLi9kYXRhL2Nhc2VzJztcbmltcG9ydCB7IENhc2VJZCwgQ2x1ZSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFBpblZpc3VhbCB7XG4gIGNsdWU6IENsdWU7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgb3V0ZXJSaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBjb3JlRG90OiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBsYWJlbEJnOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBsYWJlbFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBjaGVja1RleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xufVxuXG5leHBvcnQgY2xhc3MgTGVuc1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIGJ1cyE6IEV2ZW50RW1pdHRlcjtcbiAgcHJpdmF0ZSBhY3RpdmVDYXNlOiBDYXNlSWQgPSAnaG91c2luZyc7XG4gIHByaXZhdGUgdGFyZ2V0Wm9vbSA9IDAuMTI7XG4gIHByaXZhdGUgY3VycmVudFpvb20gPSAwLjEyO1xuICBwcml2YXRlIGRpc2NvdmVyZWRTZXQgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBpc1RpdGxlTW9kZSA9IHRydWU7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG5cbiAgcHJpdmF0ZSBwb2ludGVyT2Zmc2V0WCA9IDA7XG4gIHByaXZhdGUgcG9pbnRlck9mZnNldFkgPSAwO1xuXG4gIHByaXZhdGUgbWFjcm9JbWchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbWljcm9JbWchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmVzaWRlbnRTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbGVuc0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3YXZlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHBpblZpc3VhbHM6IFBpblZpc3VhbFtdID0gW107XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0xlbnNTY2VuZScgfSk7XG4gIH1cblxuICBpbml0KGRhdGE/OiB7IGJ1cz86IEV2ZW50RW1pdHRlcjsgYWN0aXZlQ2FzZT86IENhc2VJZDsgem9vbT86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5idXMgPSBkYXRhPy5idXMgPz8gdGhpcy5idXMgPz8gbmV3IEV2ZW50RW1pdHRlcigpO1xuICAgIHRoaXMuYWN0aXZlQ2FzZSA9IGRhdGE/LmFjdGl2ZUNhc2UgPz8gJ2hvdXNpbmcnO1xuICAgIHRoaXMudGFyZ2V0Wm9vbSA9IGRhdGE/Lnpvb20gPz8gMC4xMjtcbiAgICB0aGlzLmN1cnJlbnRab29tID0gdGhpcy50YXJnZXRab29tO1xuICAgIHRoaXMucGluVmlzdWFscyA9IFtdO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWFjcm9fY2l0eScsICdhc3NldHMvYmFja2dyb3VuZHMvbWFjcm9fY2l0eS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21pY3JvX2hvdXNpbmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL21pY3JvX2hvdXNpbmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtaWNyb19lZHVjYXRpb24nLCAnYXNzZXRzL2JhY2tncm91bmRzL21pY3JvX2VkdWNhdGlvbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ21pY3JvX2hlYWx0aCcsICdhc3NldHMvYmFja2dyb3VuZHMvbWljcm9faGVhbHRoLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmVzaWRlbnRfbWF5YScsICdhc3NldHMvc3ByaXRlcy9yZXNpZGVudF9tYXlhLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmVzaWRlbnRfbGVvJywgJ2Fzc2V0cy9zcHJpdGVzL3Jlc2lkZW50X2xlby5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Jlc2lkZW50X3NhbWlyYScsICdhc3NldHMvc3ByaXRlcy9yZXNpZGVudF9zYW1pcmEucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gTGF5ZXIgMDogTWFjcm8gQ2l0eXNjYXBlIChBbGRlcmJyb29rKVxuICAgIHRoaXMubWFjcm9JbWcgPSB0aGlzLmFkZC5pbWFnZSh3IC8gMiwgaCAvIDIsICdtYWNyb19jaXR5Jykuc2V0RGVwdGgoMSk7XG5cbiAgICAvLyBMYXllciAxOiBNaWNybyBSZXNpZGVudCBJbnRlcmlvciAoY3Jvc3Mtem9vbXMgc2VhbWxlc3NseSBvdmVyIE1hY3JvKVxuICAgIGNvbnN0IGNhc2VEYXRhID0gQ0FTRV9TVFVESUVTW3RoaXMuYWN0aXZlQ2FzZV07XG4gICAgdGhpcy5taWNyb0ltZyA9IHRoaXMuYWRkLmltYWdlKHcgLyAyLCBoIC8gMiwgY2FzZURhdGEubWljcm9CYWNrZ3JvdW5kKS5zZXREZXB0aCgyKTtcblxuICAgIC8vIFJlc2lkZW50IFBvcnRyYWl0IHNvZnRseSBpbnRlZ3JhdGVkIGluIGJvdHRvbS1yaWdodCBvZiBNaWNybyBzY2VuZVxuICAgIHRoaXMucmVzaWRlbnRTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHcgKiAwLjg0LCBoICogMC43MiwgdGhpcy5nZXRQb3J0cmFpdEtleSh0aGlzLmFjdGl2ZUNhc2UpKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoMyk7XG5cbiAgICAvLyBPcHRpY2FsIExlbnMgUmluZ3MgJiBPc2NpbGxvc2NvcGUgV2F2ZSBHcmFwaGljc1xuICAgIHRoaXMubGVuc0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy53YXZlR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg5KTtcblxuICAgIHRoaXMucmVidWlsZFBpbnMoKTtcbiAgICB0aGlzLmxheW91dFNjZW5lKHcsIGgpO1xuXG4gICAgLy8gU3VidGxlIHBhcmFsbGF4IG9uIHBvaW50ZXIgbW92ZVxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBjb25zdCBueCA9IChwLnggLyBNYXRoLm1heCgxLCB0aGlzLnNjYWxlLndpZHRoKSAtIDAuNSkgKiAyO1xuICAgICAgY29uc3QgbnkgPSAocC55IC8gTWF0aC5tYXgoMSwgdGhpcy5zY2FsZS5oZWlnaHQpIC0gMC41KSAqIDI7XG4gICAgICB0aGlzLnBvaW50ZXJPZmZzZXRYID0gUGhhc2VyLk1hdGguQ2xhbXAobngsIC0xLCAxKTtcbiAgICAgIHRoaXMucG9pbnRlck9mZnNldFkgPSBQaGFzZXIuTWF0aC5DbGFtcChueSwgLTEsIDEpO1xuICAgIH0pO1xuXG4gICAgLy8gTW91c2Ugd2hlZWwgem9vbXMgc21vb3RobHkgYmV0d2VlbiBNaWNybyBhbmQgTWFjcm9cbiAgICB0aGlzLmlucHV0Lm9uKCd3aGVlbCcsIChfcDogUGhhc2VyLklucHV0LlBvaW50ZXIsIF9nbzogdW5rbm93bltdLCBfZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNUaXRsZU1vZGUpIHJldHVybjtcbiAgICAgIGNvbnN0IHN0ZXAgPSBkeSA+IDAgPyAwLjA2NSA6IC0wLjA2NTtcbiAgICAgIGNvbnN0IG5leHQgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnRhcmdldFpvb20gKyBzdGVwLCAwLCAxKTtcbiAgICAgIHRoaXMuc2V0VGFyZ2V0Wm9vbShuZXh0KTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3NjZW5lOnpvb21DaGFuZ2VkJywgbmV4dCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICB0aGlzLmNsZWFyUGlucygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idXMuZW1pdCgnc2NlbmU6cmVhZHknKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0UG9ydHJhaXRLZXkoY2FzZUlkOiBDYXNlSWQpOiBzdHJpbmcge1xuICAgIGlmIChjYXNlSWQgPT09ICdob3VzaW5nJykgcmV0dXJuICdyZXNpZGVudF9tYXlhJztcbiAgICBpZiAoY2FzZUlkID09PSAnZWR1Y2F0aW9uJykgcmV0dXJuICdyZXNpZGVudF9sZW8nO1xuICAgIHJldHVybiAncmVzaWRlbnRfc2FtaXJhJztcbiAgfVxuXG4gIHB1YmxpYyBzZXRUaXRsZU1vZGUob246IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzVGl0bGVNb2RlID0gb247XG4gICAgaWYgKG9uKSB7XG4gICAgICB0aGlzLnRhcmdldFpvb20gPSAwLjg4O1xuICAgICAgdGhpcy5jdXJyZW50Wm9vbSA9IDAuODg7XG4gICAgfVxuICAgIHRoaXMudXBkYXRlUGluVmlzaWJpbGl0eSgpO1xuICB9XG5cbiAgcHVibGljIHNldFRhcmdldFpvb20oem9vbTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50YXJnZXRab29tID0gUGhhc2VyLk1hdGguQ2xhbXAoem9vbSwgMCwgMSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0Q3VycmVudFpvb20oKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5jdXJyZW50Wm9vbTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRDYXNlKGNhc2VJZDogQ2FzZUlkLCBkaXNjb3ZlcmVkSWRzOiBzdHJpbmdbXSk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlQ2FzZSA9IGNhc2VJZDtcbiAgICB0aGlzLmRpc2NvdmVyZWRTZXQgPSBuZXcgU2V0KGRpc2NvdmVyZWRJZHMpO1xuICAgIGNvbnN0IGRhdGEgPSBDQVNFX1NUVURJRVNbY2FzZUlkXTtcbiAgICBpZiAodGhpcy5taWNyb0ltZyAmJiB0aGlzLnRleHR1cmVzLmV4aXN0cyhkYXRhLm1pY3JvQmFja2dyb3VuZCkpIHtcbiAgICAgIHRoaXMubWljcm9JbWcuc2V0VGV4dHVyZShkYXRhLm1pY3JvQmFja2dyb3VuZCk7XG4gICAgfVxuICAgIGNvbnN0IHBLZXkgPSB0aGlzLmdldFBvcnRyYWl0S2V5KGNhc2VJZCk7XG4gICAgaWYgKHRoaXMucmVzaWRlbnRTcHJpdGUgJiYgdGhpcy50ZXh0dXJlcy5leGlzdHMocEtleSkpIHtcbiAgICAgIHRoaXMucmVzaWRlbnRTcHJpdGUuc2V0VGV4dHVyZShwS2V5KTtcbiAgICB9XG4gICAgdGhpcy5yZWJ1aWxkUGlucygpO1xuICAgIHRoaXMubGF5b3V0U2NlbmUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICB9XG5cbiAgcHVibGljIHNldERpc2NvdmVyZWRDbHVlcyhpZHM6IHN0cmluZ1tdKTogdm9pZCB7XG4gICAgdGhpcy5kaXNjb3ZlcmVkU2V0ID0gbmV3IFNldChpZHMpO1xuICAgIHRoaXMucmVmcmVzaFBpblN0eWxlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhclBpbnMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGluVmlzdWFscykge1xuICAgICAgcC5jb250YWluZXIuZGVzdHJveSh0cnVlKTtcbiAgICB9XG4gICAgdGhpcy5waW5WaXN1YWxzID0gW107XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRQaW5zKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJQaW5zKCk7XG4gICAgY29uc3QgY2FzZURhdGEgPSBDQVNFX1NUVURJRVNbdGhpcy5hY3RpdmVDYXNlXTtcblxuICAgIGZvciAoY29uc3QgY2x1ZSBvZiBjYXNlRGF0YS5jbHVlcykge1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDEyKTtcbiAgICAgIGNvbnN0IGlzTWljcm8gPSBjbHVlLnNjYWxlID09PSAnbWljcm8nO1xuICAgICAgY29uc3QgYWNjZW50Q29sb3IgPSBpc01pY3JvID8gMHhkOTgyMmIgOiAweDFlN2Y3YztcblxuICAgICAgY29uc3Qgb3V0ZXJSaW5nID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDI0LCBhY2NlbnRDb2xvciwgMC4yMik7XG4gICAgICBvdXRlclJpbmcuc2V0U3Ryb2tlU3R5bGUoMi41LCBhY2NlbnRDb2xvciwgMC45KTtcblxuICAgICAgY29uc3QgY29yZURvdCA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCAxMywgYWNjZW50Q29sb3IsIDEpO1xuICAgICAgY29yZURvdC5zZXRTdHJva2VTdHlsZSgyLjUsIDB4ZmFmNmVlLCAxKTtcblxuICAgICAgY29uc3QgY2hlY2tUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgJz8nLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYUJvZHksIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICBjb25zdCBsYWJlbFRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAyOCwgY2x1ZS5sYWJlbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFCb2R5LCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgIGNvbG9yOiAnIzIyMzAzYycsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgICBjb25zdCBwYWRYID0gMTA7XG4gICAgICBjb25zdCBsYWJlbEJnID0gdGhpcy5hZGRcbiAgICAgICAgLnJlY3RhbmdsZSgwLCAyOCwgbGFiZWxUZXh0LndpZHRoICsgcGFkWCAqIDIsIDI0LCAweGZhZjZlZSwgMC45NClcbiAgICAgICAgLnNldFN0cm9rZVN0eWxlKDEuNSwgYWNjZW50Q29sb3IsIDAuNyk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW291dGVyUmluZywgY29yZURvdCwgY2hlY2tUZXh0LCBsYWJlbEJnLCBsYWJlbFRleHRdKTtcblxuICAgICAgLy8gR2VuZXJvdXMgNTZ4NTYgaW50ZXJhY3RpdmUgaGl0IGFyZWEgZm9yIG1vYmlsZSB0aHVtYnMgYW5kIGRlc2t0b3AgY2xpY2tzXG4gICAgICBjb25zdCBoaXRab25lID0gbmV3IFBoYXNlci5HZW9tLkNpcmNsZSgwLCA0LCAzNCk7XG4gICAgICBjb250YWluZXIuc2V0SW50ZXJhY3RpdmUoaGl0Wm9uZSwgUGhhc2VyLkdlb20uQ2lyY2xlLkNvbnRhaW5zKTtcbiAgICAgIGlmIChjb250YWluZXIuaW5wdXQpIHtcbiAgICAgICAgY29udGFpbmVyLmlucHV0LmN1cnNvciA9ICdwb2ludGVyJztcbiAgICAgIH1cblxuICAgICAgY29udGFpbmVyLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuaXNUaXRsZU1vZGUpIHJldHVybjtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgnc2NlbmU6Y2x1ZUNsaWNrZWQnLCBjbHVlKTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnBpblZpc3VhbHMucHVzaCh7XG4gICAgICAgIGNsdWUsXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgb3V0ZXJSaW5nLFxuICAgICAgICBjb3JlRG90LFxuICAgICAgICBsYWJlbEJnLFxuICAgICAgICBsYWJlbFRleHQsXG4gICAgICAgIGNoZWNrVGV4dCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMucmVmcmVzaFBpblN0eWxlcygpO1xuICAgIHRoaXMudXBkYXRlUGluVmlzaWJpbGl0eSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoUGluU3R5bGVzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcHYgb2YgdGhpcy5waW5WaXN1YWxzKSB7XG4gICAgICBjb25zdCBmb3VuZCA9IHRoaXMuZGlzY292ZXJlZFNldC5oYXMocHYuY2x1ZS5pZCk7XG4gICAgICBjb25zdCBpc01pY3JvID0gcHYuY2x1ZS5zY2FsZSA9PT0gJ21pY3JvJztcbiAgICAgIGNvbnN0IGJhc2VDb2xvciA9IGZvdW5kID8gMHgyZThiNTcgOiBpc01pY3JvID8gMHhkOTgyMmIgOiAweDFlN2Y3YztcbiAgICAgIHB2LmNvcmVEb3Quc2V0RmlsbFN0eWxlKGJhc2VDb2xvciwgMSk7XG4gICAgICBwdi5vdXRlclJpbmcuc2V0RmlsbFN0eWxlKGJhc2VDb2xvciwgZm91bmQgPyAwLjE0IDogMC4yNCk7XG4gICAgICBwdi5vdXRlclJpbmcuc2V0U3Ryb2tlU3R5bGUoMi41LCBiYXNlQ29sb3IsIGZvdW5kID8gMC42NSA6IDAuOTUpO1xuICAgICAgcHYubGFiZWxCZy5zZXRTdHJva2VTdHlsZSgxLjUsIGJhc2VDb2xvciwgMC43NSk7XG4gICAgICBwdi5jaGVja1RleHQuc2V0VGV4dChmb3VuZCA/ICdcdTI3MTMnIDogJyEnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLm1hY3JvSW1nIHx8ICF0aGlzLm1pY3JvSW1nKSByZXR1cm47XG4gICAgdGhpcy51cGRhdGVCYWNrZHJvcFRyYW5zZm9ybXModywgaCk7XG4gICAgdGhpcy5wb3NpdGlvblBpbnModywgaCk7XG4gIH1cblxuICBwcml2YXRlIGdldENvdmVyVHJhbnNmb3JtKGltZ1c6IG51bWJlciwgaW1nSDogbnVtYmVyLCB2aWV3VzogbnVtYmVyLCB2aWV3SDogbnVtYmVyLCBleHRyYVNjYWxlOiBudW1iZXIpIHtcbiAgICBjb25zdCBjb3ZlclNjYWxlID0gTWF0aC5tYXgodmlld1cgLyBpbWdXLCB2aWV3SCAvIGltZ0gpICogZXh0cmFTY2FsZTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NhbGU6IGNvdmVyU2NhbGUsXG4gICAgICBkcmF3VzogaW1nVyAqIGNvdmVyU2NhbGUsXG4gICAgICBkcmF3SDogaW1nSCAqIGNvdmVyU2NhbGUsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQmFja2Ryb3BUcmFuc2Zvcm1zKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgeiA9IHRoaXMuY3VycmVudFpvb207XG4gICAgY29uc3QgcHggPSB0aGlzLnBvaW50ZXJPZmZzZXRYICogMTA7XG4gICAgY29uc3QgcHkgPSB0aGlzLnBvaW50ZXJPZmZzZXRZICogNjtcblxuICAgIC8vIE1hY3JvIGNpdHlzY2FwZSBnZW50bHkgem9vbXMgb3V0IGZyb20gMS4yNnggKGNsb3NlKSB0byAxLjAzeCAod2lkZSB0b3duIHZpZXcpXG4gICAgY29uc3QgbWFjcm9FeHRyYSA9IFBoYXNlci5NYXRoLkxpbmVhcigxLjI2LCAxLjAzLCB6KTtcbiAgICBjb25zdCBtYWNyb1QgPSB0aGlzLmdldENvdmVyVHJhbnNmb3JtKDIwNDgsIDEwMjQsIHcsIGgsIG1hY3JvRXh0cmEpO1xuICAgIHRoaXMubWFjcm9JbWcuc2V0UG9zaXRpb24odyAvIDIgLSBweCAqIDAuOCwgaCAvIDIgLSBweSAqIDAuOCk7XG4gICAgdGhpcy5tYWNyb0ltZy5zZXRTY2FsZShtYWNyb1Quc2NhbGUpO1xuXG4gICAgLy8gTWljcm8gaW50ZXJpb3Igc21vb3RobHkgc2hyaW5rcyBpbndhcmQgJiBmYWRlcyBvdXQgYXMgem9vbSBtb3ZlcyBwYXN0IDAuMzUgLT4gMC42NVxuICAgIGNvbnN0IG1pY3JvRmFkZSA9IDEgLSBQaGFzZXIuTWF0aC5DbGFtcCgoeiAtIDAuMykgLyAwLjM2LCAwLCAxKTtcbiAgICBjb25zdCBtaWNyb0V4dHJhID0gUGhhc2VyLk1hdGguTGluZWFyKDEuMDQsIDAuNzIsIFBoYXNlci5NYXRoLkNsYW1wKHogLyAwLjY4LCAwLCAxKSk7XG4gICAgY29uc3QgbWljcm9UID0gdGhpcy5nZXRDb3ZlclRyYW5zZm9ybSgyMDQ4LCAxMDI0LCB3LCBoLCBtaWNyb0V4dHJhKTtcbiAgICB0aGlzLm1pY3JvSW1nLnNldFBvc2l0aW9uKHcgLyAyIC0gcHggKiAxLjEsIGggLyAyIC0gcHkgKiAxLjEpO1xuICAgIHRoaXMubWljcm9JbWcuc2V0U2NhbGUobWljcm9ULnNjYWxlKTtcbiAgICB0aGlzLm1pY3JvSW1nLnNldEFscGhhKG1pY3JvRmFkZSk7XG4gICAgdGhpcy5taWNyb0ltZy5zZXRWaXNpYmxlKG1pY3JvRmFkZSA+IDAuMDEpO1xuXG4gICAgLy8gUmVzaWRlbnQgcG9ydHJhaXQgZ2VudGx5IGJyZWF0aGVzIGluIE1pY3JvIHZpZXcsIGFuY2hvcmVkIGNsZWFubHkgYXQgYm90dG9tLXJpZ2h0XG4gICAgaWYgKHRoaXMucmVzaWRlbnRTcHJpdGUpIHtcbiAgICAgIGNvbnN0IHRhcmdldEhlaWdodCA9IE1hdGgubWluKGggKiAwLjM2LCAyMzUpO1xuICAgICAgY29uc3QgdGV4SCA9IHRoaXMucmVzaWRlbnRTcHJpdGUuaGVpZ2h0IHx8IDUxMjtcbiAgICAgIGNvbnN0IGJhc2VTY2FsZSA9IHRhcmdldEhlaWdodCAvIHRleEg7XG4gICAgICBjb25zdCBicmVhdGhlID0gMSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMSkgKiAwLjAxMjtcbiAgICAgIHRoaXMucmVzaWRlbnRTcHJpdGUuc2V0U2NhbGUoYmFzZVNjYWxlICogYnJlYXRoZSAqIFBoYXNlci5NYXRoLkxpbmVhcigxLCAwLjg1LCB6KSk7XG4gICAgICB0aGlzLnJlc2lkZW50U3ByaXRlLnNldFBvc2l0aW9uKHcgKiAwLjg4IC0gcHggKiAxLjEsIGggLSAxOCAtIHB5ICogMC41KTtcbiAgICAgIHRoaXMucmVzaWRlbnRTcHJpdGUuc2V0QWxwaGEobWljcm9GYWRlICogMC45Nik7XG4gICAgICB0aGlzLnJlc2lkZW50U3ByaXRlLnNldFZpc2libGUobWljcm9GYWRlID4gMC4wMiAmJiAhdGhpcy5pc1RpdGxlTW9kZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb3NpdGlvblBpbnModzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB6ID0gdGhpcy5jdXJyZW50Wm9vbTtcbiAgICBjb25zdCBweCA9IHRoaXMucG9pbnRlck9mZnNldFggKiAxMDtcbiAgICBjb25zdCBweSA9IHRoaXMucG9pbnRlck9mZnNldFkgKiA2O1xuXG4gICAgY29uc3QgbWFjcm9FeHRyYSA9IFBoYXNlci5NYXRoLkxpbmVhcigxLjI2LCAxLjAzLCB6KTtcbiAgICBjb25zdCBtYWNyb1QgPSB0aGlzLmdldENvdmVyVHJhbnNmb3JtKDIwNDgsIDEwMjQsIHcsIGgsIG1hY3JvRXh0cmEpO1xuICAgIGNvbnN0IG1pY3JvRXh0cmEgPSBQaGFzZXIuTWF0aC5MaW5lYXIoMS4wNCwgMC43MiwgUGhhc2VyLk1hdGguQ2xhbXAoeiAvIDAuNjgsIDAsIDEpKTtcbiAgICBjb25zdCBtaWNyb1QgPSB0aGlzLmdldENvdmVyVHJhbnNmb3JtKDIwNDgsIDEwMjQsIHcsIGgsIG1pY3JvRXh0cmEpO1xuXG4gICAgZm9yIChjb25zdCBwdiBvZiB0aGlzLnBpblZpc3VhbHMpIHtcbiAgICAgIGNvbnN0IGlzTWljcm8gPSBwdi5jbHVlLnNjYWxlID09PSAnbWljcm8nO1xuICAgICAgY29uc3QgdCA9IGlzTWljcm8gPyBtaWNyb1QgOiBtYWNyb1Q7XG4gICAgICBjb25zdCBvZmZzZXRYID0gaXNNaWNybyA/IHB4ICogMS4xIDogcHggKiAwLjg7XG4gICAgICBjb25zdCBvZmZzZXRZID0gaXNNaWNybyA/IHB5ICogMS4xIDogcHkgKiAwLjg7XG4gICAgICBjb25zdCBsZWZ0ID0gdyAvIDIgLSB0LmRyYXdXIC8gMiAtIG9mZnNldFg7XG4gICAgICBjb25zdCB0b3AgPSBoIC8gMiAtIHQuZHJhd0ggLyAyIC0gb2Zmc2V0WTtcblxuICAgICAgY29uc3QgcmF3WCA9IGxlZnQgKyBwdi5jbHVlLnggKiB0LmRyYXdXO1xuICAgICAgY29uc3QgcmF3WSA9IHRvcCArIHB2LmNsdWUueSAqIHQuZHJhd0g7XG5cbiAgICAgIC8vIENsYW1wIGluc2lkZSBzYWZlIGludGVyYWN0aXZlIGJhbmQgc28gcGlucyBuZXZlciBoaWRlIGJlaGluZCB0b3AvYm90dG9tIEhVRFxuICAgICAgY29uc3QgY2xhbXBlZFggPSBQaGFzZXIuTWF0aC5DbGFtcChyYXdYLCA1OCwgTWF0aC5tYXgoNjAsIHcgLSA1OCkpO1xuICAgICAgY29uc3QgY2xhbXBlZFkgPSBQaGFzZXIuTWF0aC5DbGFtcChyYXdZLCAxMTgsIE1hdGgubWF4KDEzMCwgaCAtIDEzNSkpO1xuICAgICAgcHYuY29udGFpbmVyLnNldFBvc2l0aW9uKGNsYW1wZWRYLCBjbGFtcGVkWSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQaW5WaXNpYmlsaXR5KCk6IHZvaWQge1xuICAgIGNvbnN0IHogPSB0aGlzLmN1cnJlbnRab29tO1xuICAgIGZvciAoY29uc3QgcHYgb2YgdGhpcy5waW5WaXN1YWxzKSB7XG4gICAgICBpZiAodGhpcy5pc1RpdGxlTW9kZSkge1xuICAgICAgICBwdi5jb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgaXNNaWNybyA9IHB2LmNsdWUuc2NhbGUgPT09ICdtaWNybyc7XG4gICAgICBjb25zdCBhbHBoYSA9IGlzTWljcm9cbiAgICAgICAgPyAxIC0gUGhhc2VyLk1hdGguQ2xhbXAoKHogLSAwLjM2KSAvIDAuMjIsIDAsIDEpXG4gICAgICAgIDogUGhhc2VyLk1hdGguQ2xhbXAoKHogLSAwLjQyKSAvIDAuMjIsIDAsIDEpO1xuXG4gICAgICBwdi5jb250YWluZXIuc2V0QWxwaGEoYWxwaGEpO1xuICAgICAgcHYuY29udGFpbmVyLnNldFZpc2libGUoYWxwaGEgPiAwLjA4KTtcbiAgICAgIGlmIChwdi5jb250YWluZXIuaW5wdXQpIHtcbiAgICAgICAgcHYuY29udGFpbmVyLmlucHV0LmVuYWJsZWQgPSBhbHBoYSA+IDAuMzU7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3T3B0aWNhbFJpbmdzKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5sZW5zR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy53YXZlR2Z4LmNsZWFyKCk7XG5cbiAgICBjb25zdCBjeCA9IHcgLyAyO1xuICAgIGNvbnN0IGN5ID0gaCAvIDI7XG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4odywgaCk7XG4gICAgY29uc3QgeiA9IHRoaXMuY3VycmVudFpvb207XG5cbiAgICAvLyBDb2xvciBzaGlmdHMgc21vb3RobHkgZnJvbSB3YXJtIEFtYmVyIChNaWNybykgLT4gR29sZCAoQnJpZGdlKSAtPiBUZWFsIChNYWNybylcbiAgICBjb25zdCBicmlkZ2VGYWN0b3IgPSBNYXRoLm1heCgwLCAxIC0gTWF0aC5hYnMoeiAtIDAuNSkgKiAzLjYpO1xuICAgIGNvbnN0IHJpbmdDb2xvciA9IHogPCAwLjQyID8gMHhkOTgyMmIgOiB6ID4gMC41OCA/IDB4MWU3ZjdjIDogMHhlNWE5M2M7XG5cbiAgICAvLyBDb25jZW50cmljIG9wdGljYWwgem9vbSByaW5ncyB0aGF0IGV4cGFuZC9jb250cmFjdCBzbW9vdGhseSB3aXRoIHpvb21cbiAgICBjb25zdCByMSA9IG1pbkRpbSAqICgwLjI0ICsgKDEgLSB6KSAqIDAuMDkpO1xuICAgIGNvbnN0IHIyID0gbWluRGltICogKDAuMzQgKyB6ICogMC4wOCk7XG4gICAgY29uc3QgcjMgPSBtaW5EaW0gKiAwLjQ0O1xuXG4gICAgdGhpcy5sZW5zR2Z4LmxpbmVTdHlsZSgyLCByaW5nQ29sb3IsIDAuMjYgKyBicmlkZ2VGYWN0b3IgKiAwLjI4KTtcbiAgICB0aGlzLmxlbnNHZnguc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgcjEpO1xuXG4gICAgdGhpcy5sZW5zR2Z4LmxpbmVTdHlsZSgxLjUsIDB4ZmFmNmVlLCAwLjM0ICsgYnJpZGdlRmFjdG9yICogMC4yNSk7XG4gICAgdGhpcy5sZW5zR2Z4LnN0cm9rZUNpcmNsZShjeCwgY3ksIHIyKTtcblxuICAgIC8vIFN1YnRsZSB0aWNrIG1hcmtzIGFyb3VuZCBvdXRlciBjYWxpYnJhdGlvbiByaW5nXG4gICAgY29uc3QgdGlja0NvdW50ID0gMzY7XG4gICAgY29uc3Qgcm90ID0geiAqIE1hdGguUEkgKiAwLjkgKyB0aGlzLmVsYXBzZWQgKiAwLjA4O1xuICAgIHRoaXMubGVuc0dmeC5saW5lU3R5bGUoMS41LCAweGZhZjZlZSwgMC4yOCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aWNrQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYSA9IHJvdCArIChpIC8gdGlja0NvdW50KSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgbGVuID0gaSAlIDMgPT09IDAgPyAxMCA6IDU7XG4gICAgICBjb25zdCB4MSA9IGN4ICsgTWF0aC5jb3MoYSkgKiAocjMgLSBsZW4pO1xuICAgICAgY29uc3QgeTEgPSBjeSArIE1hdGguc2luKGEpICogKHIzIC0gbGVuKTtcbiAgICAgIGNvbnN0IHgyID0gY3ggKyBNYXRoLmNvcyhhKSAqIHIzO1xuICAgICAgY29uc3QgeTIgPSBjeSArIE1hdGguc2luKGEpICogcjM7XG4gICAgICB0aGlzLmxlbnNHZngubGluZUJldHdlZW4oeDEsIHkxLCB4MiwgeTIpO1xuICAgIH1cblxuICAgIC8vIE9wdGljcyBXYXZlIE9zY2lsbG9zY29wZSByZXNvbmFuY2UgcmliYm9uIGFsb25nIHRoZSByaW5nIHBlcmltZXRlciAocGVha3MgYXQgQnJpZGdlIDAuNC4uMC42KVxuICAgIGNvbnN0IHdhdmVBbHBoYSA9IDAuMiArIGJyaWRnZUZhY3RvciAqIDAuNTU7XG4gICAgdGhpcy53YXZlR2Z4LmxpbmVTdHlsZSgyLjIsIGJyaWRnZUZhY3RvciA+IDAuMjUgPyAweGY1ZDc3ZiA6IHJpbmdDb2xvciwgd2F2ZUFscGhhKTtcbiAgICBjb25zdCBzYW1wbGVzID0gNzI7XG4gICAgY29uc3Qgd2F2ZUFtcCA9IDQgKyBicmlkZ2VGYWN0b3IgKiAxMDtcbiAgICBjb25zdCBmcmVxID0gNiArIE1hdGgucm91bmQoeiAqIDYpO1xuICAgIHRoaXMud2F2ZUdmeC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzYW1wbGVzOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSAoaSAvIHNhbXBsZXMpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCB3b2JibGUgPSBNYXRoLnNpbih0ICogZnJlcSArIHRoaXMuZWxhcHNlZCAqIDMuNCkgKiB3YXZlQW1wO1xuICAgICAgY29uc3QgcmFkID0gcjEgKyB3b2JibGU7XG4gICAgICBjb25zdCB2eCA9IGN4ICsgTWF0aC5jb3ModCkgKiByYWQ7XG4gICAgICBjb25zdCB2eSA9IGN5ICsgTWF0aC5zaW4odCkgKiByYWQ7XG4gICAgICBpZiAoaSA9PT0gMCkgdGhpcy53YXZlR2Z4Lm1vdmVUbyh2eCwgdnkpO1xuICAgICAgZWxzZSB0aGlzLndhdmVHZngubGluZVRvKHZ4LCB2eSk7XG4gICAgfVxuICAgIHRoaXMud2F2ZUdmeC5jbG9zZVBhdGgoKTtcbiAgICB0aGlzLndhdmVHZnguc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0U2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0U2Vjb25kcztcblxuICAgIGlmICh0aGlzLmlzVGl0bGVNb2RlKSB7XG4gICAgICAvLyBHZW50bGUgbGl2aW5nIGJyZWF0aGluZyB6b29tIG1vdGlvbiBiZWhpbmQgdGl0bGUgb3ZlcmxheVxuICAgICAgdGhpcy5jdXJyZW50Wm9vbSA9IDAuNzIgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjQ1KSAqIDAuMTY7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGxlcnBGYWN0b3IgPSBNYXRoLm1pbigxLCBkdFNlY29uZHMgKiA5LjUpO1xuICAgICAgdGhpcy5jdXJyZW50Wm9vbSA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmN1cnJlbnRab29tLCB0aGlzLnRhcmdldFpvb20sIGxlcnBGYWN0b3IpO1xuICAgICAgaWYgKE1hdGguYWJzKHRoaXMuY3VycmVudFpvb20gLSB0aGlzLnRhcmdldFpvb20pIDwgMC4wMDEpIHtcbiAgICAgICAgdGhpcy5jdXJyZW50Wm9vbSA9IHRoaXMudGFyZ2V0Wm9vbTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgdGhpcy51cGRhdGVCYWNrZHJvcFRyYW5zZm9ybXModywgaCk7XG4gICAgdGhpcy5wb3NpdGlvblBpbnModywgaCk7XG4gICAgdGhpcy51cGRhdGVQaW5WaXNpYmlsaXR5KCk7XG4gICAgdGhpcy5kcmF3T3B0aWNhbFJpbmdzKHcsIGgpO1xuXG4gICAgLy8gR2VudGxlIHB1bHNlIGFuaW1hdGlvbiBvbiB1bmRpc2NvdmVyZWQgcGluc1xuICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDQuMikgKiAwLjE0O1xuICAgIGZvciAoY29uc3QgcHYgb2YgdGhpcy5waW5WaXN1YWxzKSB7XG4gICAgICBpZiAoIXB2LmNvbnRhaW5lci52aXNpYmxlKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGZvdW5kID0gdGhpcy5kaXNjb3ZlcmVkU2V0Lmhhcyhwdi5jbHVlLmlkKTtcbiAgICAgIHB2Lm91dGVyUmluZy5zZXRTY2FsZShmb3VuZCA/IDEuMCA6IHB1bHNlKTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENvbmNlcHREZWZpbml0aW9uLCBDb25jZXB0SWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPENvbmNlcHRJZCwgQ29uY2VwdERlZmluaXRpb24+ID0ge1xuICBzb2Npb2xvZ2ljYWxfaW1hZ2luYXRpb246IHtcbiAgICBpZDogJ3NvY2lvbG9naWNhbF9pbWFnaW5hdGlvbicsXG4gICAgdGVybTogJ1NvY2lvbG9naWNhbCBJbWFnaW5hdGlvbicsXG4gICAgc2hvcnRUYWc6ICdDb3JlIFRvb2wnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgYWJpbGl0eSB0byB6b29tIG91dCBmcm9tIG9uZSBwZXJzb25cdTIwMTlzIGRhaWx5IHN0b3J5IGFuZCBzZWUgaG93IGJpZ2dlciBjb21tdW5pdHkgZm9yY2VzXHUyMDE0bGlrZSBqb2JzLCBsYXdzLCBzY2hvb2xzLCBhbmQgdHJhbnNpdFx1MjAxNHNoYXBlIHdoYXQgaGFwcGVucyB0byB0aGVtLicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ1RoaW5rIG9mIGl0IGxpa2UgdXNpbmcgYSBjYW1lcmEgem9vbTogdXAgY2xvc2UgeW91IHNlZSBvbmUgc3R1ZGVudCBzdHJ1Z2dsaW5nIHdpdGggaG9tZXdvcms7IHpvb21lZCBvdXQgeW91IHNlZSB3aGV0aGVyIHRoZSB3aG9sZSBuZWlnaGJvcmhvb2QgaGFzIHJlbGlhYmxlIGludGVybmV0IGFuZCBxdWlldCBzdHVkeSBzcGFjZXMuJyxcbiAgfSxcbiAgcGVyc29uYWxfdHJvdWJsZToge1xuICAgIGlkOiAncGVyc29uYWxfdHJvdWJsZScsXG4gICAgdGVybTogJ1BlcnNvbmFsIFRyb3VibGUnLFxuICAgIHNob3J0VGFnOiAnTWljcm8gU2NhbGUnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIGNoYWxsZW5nZSBmZWx0IGJ5IG9uZSBpbmRpdmlkdWFsIG9yIGZhbWlseSBpbiB0aGVpciBwcml2YXRlIGRhaWx5IGxpZmVcdTIwMTRsaWtlIHBheWluZyByZW50IHRoaXMgbW9udGgsIGZpbmlzaGluZyBob21ld29yayB0b25pZ2h0LCBvciBtYWtpbmcgYSBkb2N0b3JcdTIwMTlzIGFwcG9pbnRtZW50LicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ0lmIDEgcGVyc29uIGluIGEgdG93biBvZiAxMDAsMDAwIGxvc2VzIHRoZWlyIGpvYiwgaXQgbWlnaHQgYmUgYSBwZXJzb25hbCB0cm91YmxlIHRpZWQgdG8gdGhlaXIgb3duIHNraWxscyBvciBjaG9pY2VzLicsXG4gIH0sXG4gIHB1YmxpY19pc3N1ZToge1xuICAgIGlkOiAncHVibGljX2lzc3VlJyxcbiAgICB0ZXJtOiAnUHVibGljIElzc3VlJyxcbiAgICBzaG9ydFRhZzogJ01hY3JvIFNjYWxlJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSB3aWRlc3ByZWFkIHBhdHRlcm4gYWZmZWN0aW5nIHRob3VzYW5kcyBvZiBwZW9wbGUgYXQgb25jZSBiZWNhdXNlIG9mIGhvdyBpbnN0aXR1dGlvbnMsIHRoZSBlY29ub215LCBvciBwdWJsaWMgcnVsZXMgYXJlIG9yZ2FuaXplZC4nLFxuICAgIGV2ZXJ5ZGF5RXhhbXBsZTpcbiAgICAgICdJZiAyNSwwMDAgcGVvcGxlIGluIGEgdG93biBvZiAxMDAsMDAwIGxvc2Ugd29yayB3aGVuIHRoZSBtYWluIGZhY3RvcnkgY2xvc2VzLCB0aGF0IGlzIGEgcHVibGljIGlzc3VlXHUyMDE0bm8gc2luZ2xlIHBlcnNvblx1MjAxOXMgYnVkZ2V0IGFsb25lIGNhbiBmaXggYSB0b3duLXdpZGUgZWNvbm9taWMgc2hpZnQuJyxcbiAgfSxcbiAgc3RydWN0dXJhbF9zb2x1dGlvbjoge1xuICAgIGlkOiAnc3RydWN0dXJhbF9zb2x1dGlvbicsXG4gICAgdGVybTogJ1N0cnVjdHVyYWwgU29sdXRpb24nLFxuICAgIHNob3J0VGFnOiAnUG9saWN5IENyYWZ0JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBwb2xpY3kgb3IgY29tbXVuaXR5IGNoYW5nZSB0aGF0IHJlcGFpcnMgdGhlIHJvb3Qgc3lzdGVtIGNhdXNpbmcgYSBwdWJsaWMgaXNzdWUsIHJhdGhlciB0aGFuIG9ubHkgYXNraW5nIGluZGl2aWR1YWxzIHRvIHRyeSBoYXJkZXIgb24gdGhlaXIgb3duLicsXG4gICAgZXZlcnlkYXlFeGFtcGxlOlxuICAgICAgJ0FkZGluZyBhIGRpcmVjdCBuZWlnaGJvcmhvb2QgYnVzIHJvdXRlIGFuZCBhIGxvY2FsIGNsaW5pYyBoZWxwcyB0aG91c2FuZHMgb2YgZmFtaWxpZXMgcmVhY2ggaGVhbHRoY2FyZSwgaW5zdGVhZCBvZiBqdXN0IG1haWxpbmcgcmVtaW5kZXIgY2FyZHMgdG8gcGVvcGxlIHdobyBoYXZlIG5vIHJpZGUuJyxcbiAgfSxcbiAgcG9saWN5X21hcDoge1xuICAgIGlkOiAncG9saWN5X21hcCcsXG4gICAgdGVybTogJ1Rvd24gUG9saWN5IE1hcCcsXG4gICAgc2hvcnRUYWc6ICdTeXN0ZW1zIFZpZXcnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIHZpc3VhbCBtYXAgc2hvd2luZyBob3cgaG91c2luZywgc2Nob29scywgam9icywgdHJhbnNpdCwgYW5kIGhlYWx0aCBhcmUgY29ubmVjdGVkXHUyMDE0c28gZml4aW5nIG9uZSBzeXN0ZW0gc3RyZW5ndGhlbnMgdGhlIG90aGVycyB0b28uJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnU3RhYmxlIGFmZm9yZGFibGUgaG91c2luZyBoZWxwcyBraWRzIHN0YXkgYXQgdGhlIHNhbWUgc2Nob29sIGFsbCB5ZWFyLCBhbmQgY2xlYW4gbmVpZ2hib3Job29kIGFpciByZWR1Y2VzIGFzdGhtYSBkYXlzIG1pc3NlZCBmcm9tIGNsYXNzIGFuZCB3b3JrLicsXG4gIH0sXG4gIGNvbW11bml0eV9zdW1taXQ6IHtcbiAgICBpZDogJ2NvbW11bml0eV9zdW1taXQnLFxuICAgIHRlcm06ICdDb21tdW5pdHkgU3VtbWl0JyxcbiAgICBzaG9ydFRhZzogJ0NpdmljIEFjdGlvbicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgcHVibGljIHRvd24gaGFsbCB3aGVyZSByZXNpZGVudHMsIHN0dWRlbnRzLCBidXNpbmVzcyBvd25lcnMsIGFuZCBsZWFkZXJzIGRlYmF0ZSBjb21wZXRpbmcgcG9saWNpZXMgYW5kIHdlaWdoIGhvdyBlYWNoIGNob2ljZSBhZmZlY3RzIHRoZSB3aG9sZSBjb21tdW5pdHkuJyxcbiAgICBldmVyeWRheUV4YW1wbGU6XG4gICAgICAnSnVzdCBsaWtlIHJlYWwgY2l0eSBjb3VuY2lsIG1lZXRpbmdzLCBzb2Npb2xvZ2lzdHMgc2hhcmUgZXZpZGVuY2UgZnJvbSBib3RoIGludGVydmlld3MgYW5kIHRvd24gZGF0YSB0byBoZWxwIG5laWdoYm9ycyBjaG9vc2UgZmFpciwgbGFzdGluZyBzb2x1dGlvbnMuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX09SREVSOiBDb25jZXB0SWRbXSA9IFtcbiAgJ3NvY2lvbG9naWNhbF9pbWFnaW5hdGlvbicsXG4gICdwZXJzb25hbF90cm91YmxlJyxcbiAgJ3B1YmxpY19pc3N1ZScsXG4gICdzdHJ1Y3R1cmFsX3NvbHV0aW9uJyxcbiAgJ3BvbGljeV9tYXAnLFxuICAnY29tbXVuaXR5X3N1bW1pdCcsXG5dO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBDQVNFX09SREVSLCBDQVNFX1NUVURJRVMsIFNVTU1JVF9ST1VORFMgfSBmcm9tICcuLi9kYXRhL2Nhc2VzJztcbmltcG9ydCB7IENPTkNFUFRfT1JERVIsIENPTkNFUFRTIH0gZnJvbSAnLi4vZGF0YS9jb25jZXB0cyc7XG5pbXBvcnQgeyBDYXNlSWQsIENsdWUsIENvbmNlcHRJZCwgU2F2ZVN0YXRlRGF0YSB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4uL2F1ZGlvL1NvdW5kQ29udHJvbGxlcic7XG5cbmludGVyZmFjZSBUdXRvcmlhbFN0ZXAge1xuICB0YWc6IHN0cmluZztcbiAgdGl0bGU6IHN0cmluZztcbiAgdGV4dDogc3RyaW5nO1xuICBhY3Rpb25MYWJlbDogc3RyaW5nO1xufVxuXG5jb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICB0YWc6ICdTdGVwIDEgb2YgNCBcdTIwMjIgTWVldCBUaGUgU29jaWFsIExlbnMnLFxuICAgIHRpdGxlOiAnQ29ubmVjdCBQZXJzb25hbCBTdG9yaWVzIHRvIFB1YmxpYyBTeXN0ZW1zJyxcbiAgICB0ZXh0OiAnWW91IGFyZSBpbiBBbGRlcmJyb29rIChwb3AuIDEwMCwwMDApLiBSaWdodCBub3cgeW91IGFyZSB6b29tZWQgaW50byBNYXlhIExpblx1MjAxOXMgYXBhcnRtZW50XHUyMDE0aGVyIE1pY3JvLWxldmVsIHBlcnNvbmFsIGJpb2dyYXBoeS4nLFxuICAgIGFjdGlvbkxhYmVsOiAnTmV4dDogVHJ5IHRoZSBMZW5zJyxcbiAgfSxcbiAge1xuICAgIHRhZzogJ1N0ZXAgMiBvZiA0IFx1MjAyMiBTbGlkZSBCZXR3ZWVuIFNjYWxlcycsXG4gICAgdGl0bGU6ICdab29tIE91dCB0byBTZWUgdGhlIFdob2xlIFRvd24nLFxuICAgIHRleHQ6ICdEcmFnIHRoZSBEdWFsLVNjYWxlIFpvb20gc2xpZGVyIGF0IHRoZSBib3R0b20gKG9yIHRhcCBNQUNSTyBcdTIwMjIgU3RydWN0dXJlKSB0byB6b29tIG91dCBmcm9tIE1heWFcdTIwMTlzIGtpdGNoZW4gdG8gQWxkZXJicm9va1x1MjAxOXMgZmFjdG9yaWVzIGFuZCB6b25pbmcgbWFwLicsXG4gICAgYWN0aW9uTGFiZWw6ICdab29tIHRvIE1hY3JvJyxcbiAgfSxcbiAge1xuICAgIHRhZzogJ1N0ZXAgMyBvZiA0IFx1MjAyMiBHYXRoZXIgQ2x1ZXMnLFxuICAgIHRpdGxlOiAnSW5zcGVjdCBHbG93aW5nIFBpbnMgJiBGaWVsZCBUb29scycsXG4gICAgdGV4dDogJ1RhcCBnbG93aW5nIGFtYmVyIHBpbnMgKE1pY3JvKSBhbmQgdGVhbCBwaW5zIChNYWNybykgaW4gdGhlIHNjZW5lXHUyMDE0b3Igb3BlbiBJbnRlcnZpZXcgTG9nIGFuZCBUb3duIERhdGFcdTIwMTR0byBnYXRoZXIgY2x1ZXMgZnJvbSBib3RoIHNjYWxlcy4nLFxuICAgIGFjdGlvbkxhYmVsOiAnSW5zcGVjdCBGaXJzdCBDbHVlJyxcbiAgfSxcbiAge1xuICAgIHRhZzogJ1N0ZXAgNCBvZiA0IFx1MjAyMiBMaW5rICYgU29sdmUnLFxuICAgIHRpdGxlOiAnVW5sb2NrIFN5c3RlbWljIFBvbGljaWVzICYgVGhlIFN1bW1pdCcsXG4gICAgdGV4dDogJ09uY2UgeW91IGZpbmQgYXQgbGVhc3QgMiBNaWNybyBhbmQgMiBNYWNybyBjbHVlcywgY2xpY2sgTGluayAmIFNvbHZlIHRvIGNvbm5lY3QgdGhlIFBlcnNvbmFsIFRyb3VibGUgdG8gdGhlIFB1YmxpYyBJc3N1ZSBhbmQgbGlnaHQgdXAgdGhlIFRvd24gUG9saWN5IE1hcCEnLFxuICAgIGFjdGlvbkxhYmVsOiAnU3RhcnQgSW52ZXN0aWdhdGluZycsXG4gIH0sXG5dO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYnVzOiBFdmVudEVtaXR0ZXI7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBzdGF0ZSE6IFNhdmVTdGF0ZURhdGE7XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHVpUm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkNvbnRpbnVlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUG9saWN5TWFwOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdW1taXQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5OiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHJlc2lkZW50QXZhdGFyOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGNhc2VUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FzZVN1YjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWljcm9Db3VudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWFjcm9Db3VudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuSW50ZXJ2aWV3OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbHVlQm9hcmQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blNvbHZlQ2FzZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBpbnNwZWN0b3JDYXJkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnNwZWN0b3JUYWc6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGluc3BlY3RvclRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnNwZWN0b3JCb2R5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbG9zZUluc3BlY3RvcjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB6b29tU2xpZGVyOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHpvb21SZWFkb3V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5ab29tTWljcm86IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blpvb21NYWNybzogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuWm9vbU1pbnVzOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5ab29tUGx1czogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbEJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwVGFnOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blR1dG9yaWFsU2tpcDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0b3JpYWxOZXh0OiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG1vZGFsQmFja2Ryb3A6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1vZGFsVGFnOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbENvbnRlbnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkNsb3NlTW9kYWw6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc3VtbWl0Um91bmRJbmRleCA9IDA7XG4gIHByaXZhdGUgc3VtbWl0UGVuZGluZ1Njb3JlID0gMDtcblxuICBjb25zdHJ1Y3RvcihidXM6IEV2ZW50RW1pdHRlciwgc291bmQ6IFNvdW5kQ29udHJvbGxlcikge1xuICAgIHRoaXMuYnVzID0gYnVzO1xuICAgIHRoaXMuc291bmQgPSBzb3VuZDtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5lbCgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMudWlSb290ID0gdGhpcy5lbCgndWktcm9vdCcpO1xuICAgIHRoaXMuYnRuU3RhcnQgPSB0aGlzLmVsKCdidG4tc3RhcnQtZ2FtZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuQ29udGludWUgPSB0aGlzLmVsKCdidG4tY29udGludWUtZ2FtZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuaHVkU2NvcmUgPSB0aGlzLmVsKCdodWQtc2NvcmUnKTtcbiAgICB0aGlzLmJ0bk11dGUgPSB0aGlzLmVsKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuUG9saWN5TWFwID0gdGhpcy5lbCgnYnRuLXBvbGljeS1tYXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blN1bW1pdCA9IHRoaXMuZWwoJ2J0bi1zdW1taXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkdsb3NzYXJ5ID0gdGhpcy5lbCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnJlc2lkZW50QXZhdGFyID0gdGhpcy5lbCgncmVzaWRlbnQtYXZhdGFyJykgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgICB0aGlzLmNhc2VUaXRsZSA9IHRoaXMuZWwoJ2Nhc2UtdGl0bGUnKTtcbiAgICB0aGlzLmNhc2VTdWIgPSB0aGlzLmVsKCdjYXNlLXN1YicpO1xuICAgIHRoaXMubWljcm9Db3VudCA9IHRoaXMuZWwoJ21pY3JvLWNvdW50Jyk7XG4gICAgdGhpcy5tYWNyb0NvdW50ID0gdGhpcy5lbCgnbWFjcm8tY291bnQnKTtcbiAgICB0aGlzLmJ0bkludGVydmlldyA9IHRoaXMuZWwoJ2J0bi1pbnRlcnZpZXcnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkNsdWVCb2FyZCA9IHRoaXMuZWwoJ2J0bi1jbHVlLWJvYXJkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5Tb2x2ZUNhc2UgPSB0aGlzLmVsKCdidG4tc29sdmUtY2FzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5pbnNwZWN0b3JDYXJkID0gdGhpcy5lbCgnaW5zcGVjdG9yLWNhcmQnKTtcbiAgICB0aGlzLmluc3BlY3RvclRhZyA9IHRoaXMuZWwoJ2luc3BlY3Rvci10YWcnKTtcbiAgICB0aGlzLmluc3BlY3RvclRpdGxlID0gdGhpcy5lbCgnaW5zcGVjdG9yLXRpdGxlJyk7XG4gICAgdGhpcy5pbnNwZWN0b3JCb2R5ID0gdGhpcy5lbCgnaW5zcGVjdG9yLWJvZHknKTtcbiAgICB0aGlzLmJ0bkNsb3NlSW5zcGVjdG9yID0gdGhpcy5lbCgnYnRuLWNsb3NlLWluc3BlY3RvcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy56b29tU2xpZGVyID0gdGhpcy5lbCgnem9vbS1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuem9vbVJlYWRvdXQgPSB0aGlzLmVsKCd6b29tLXJlYWRvdXQnKTtcbiAgICB0aGlzLmJ0blpvb21NaWNybyA9IHRoaXMuZWwoJ2J0bi16b29tLW1pY3JvJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5ab29tTWFjcm8gPSB0aGlzLmVsKCdidG4tem9vbS1tYWNybycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuWm9vbU1pbnVzID0gdGhpcy5lbCgnYnRuLXpvb20tbWludXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blpvb21QbHVzID0gdGhpcy5lbCgnYnRuLXpvb20tcGx1cycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy50dXRvcmlhbEJhbm5lciA9IHRoaXMuZWwoJ3R1dG9yaWFsLWJhbm5lcicpO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwVGFnID0gdGhpcy5lbCgndHV0b3JpYWwtc3RlcC10YWcnKTtcbiAgICB0aGlzLnR1dG9yaWFsVGl0bGUgPSB0aGlzLmVsKCd0dXRvcmlhbC10aXRsZScpO1xuICAgIHRoaXMudHV0b3JpYWxUZXh0ID0gdGhpcy5lbCgndHV0b3JpYWwtdGV4dCcpO1xuICAgIHRoaXMuYnRuVHV0b3JpYWxTa2lwID0gdGhpcy5lbCgnYnRuLXR1dG9yaWFsLXNraXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blR1dG9yaWFsTmV4dCA9IHRoaXMuZWwoJ2J0bi10dXRvcmlhbC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AgPSB0aGlzLmVsKCdtb2RhbC1iYWNrZHJvcCcpO1xuICAgIHRoaXMubW9kYWxUYWcgPSB0aGlzLmVsKCdtb2RhbC10YWcnKTtcbiAgICB0aGlzLm1vZGFsVGl0bGUgPSB0aGlzLmVsKCdtb2RhbC10aXRsZScpO1xuICAgIHRoaXMubW9kYWxDb250ZW50ID0gdGhpcy5lbCgnbW9kYWwtY29udGVudCcpO1xuICAgIHRoaXMuYnRuQ2xvc2VNb2RhbCA9IHRoaXMuZWwoJ2J0bi1jbG9zZS1tb2RhbCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGVsKGlkOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3Qgbm9kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIW5vZGUpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBIVUQgZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gbm9kZTtcbiAgfVxuXG4gIHB1YmxpYyBlbmFibGVTdGFydChoYXNTYXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSBoYXNTYXZlID8gJ05ldyBJbnZlc3RpZ2F0aW9uJyA6ICdTdGFydCBJbnZlc3RpZ2F0aW9uJztcbiAgICB0aGlzLmJ0bkNvbnRpbnVlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFoYXNTYXZlKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93R2FtZXBsYXkoc3RhdGU6IFNhdmVTdGF0ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlID0gc3RhdGU7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgaWYgKCF0aGlzLnN0YXRlLnR1dG9yaWFsRG9uZSkge1xuICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlU3RhdGUoc3RhdGU6IFNhdmVTdGF0ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlID0gc3RhdGU7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd1aTpzdGFydE5ldycpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd1aTpjb250aW51ZVNhdmVkJyk7XG4gICAgfSk7XG5cbiAgICAvLyBDYXNlIHN0dWR5IHRhYnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmNhc2UtdGFiJykuZm9yRWFjaCgodGFiKSA9PiB7XG4gICAgICB0YWIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkID0gdGFiLmRhdGFzZXQuY2FzZSBhcyBDYXNlSWQ7XG4gICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuY2xvc2VJbnNwZWN0b3IoKTtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgndWk6c2VsZWN0Q2FzZScsIGlkKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gWm9vbSBjb250cm9sc1xuICAgIHRoaXMuem9vbVNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHogPSBOdW1iZXIodGhpcy56b29tU2xpZGVyLnZhbHVlKSAvIDEwMDtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOnpvb21JbnB1dCcsIHopO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5ab29tTWljcm8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6em9vbUlucHV0JywgMC4xKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuWm9vbU1hY3JvLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOnpvb21JbnB1dCcsIDAuOSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blpvb21NaW51cy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heCgwLCAoTnVtYmVyKHRoaXMuem9vbVNsaWRlci52YWx1ZSkgLSAxOCkgLyAxMDApO1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6em9vbUlucHV0JywgbmV4dCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blpvb21QbHVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWluKDEsIChOdW1iZXIodGhpcy56b29tU2xpZGVyLnZhbHVlKSArIDE4KSAvIDEwMCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd1aTp6b29tSW5wdXQnLCBuZXh0KTtcbiAgICB9KTtcblxuICAgIC8vIEZpZWxkIHRvb2xzXG4gICAgdGhpcy5idG5JbnRlcnZpZXcuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5vcGVuSW50ZXJ2aWV3TG9nKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNsdWVCb2FyZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5DbHVlQm9hcmQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU29sdmVDYXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3BlbkxpbmtBbmRQb2xpY3lNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbG9zZUluc3BlY3Rvci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlSW5zcGVjdG9yKCk7XG4gICAgfSk7XG5cbiAgICAvLyBUb3AtYmFyIG1vZGFsc1xuICAgIHRoaXMuYnRuUG9saWN5TWFwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3BlblBvbGljeU1hcE1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN1bW1pdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5TdW1taXRNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU291bmQgT2ZmJyA6ICdTb3VuZCBPbic7XG4gICAgfSk7XG5cbiAgICAvLyBUdXRvcmlhbCB3aXphcmQgYnV0dG9uc1xuICAgIHRoaXMuYnRuVHV0b3JpYWxTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxEb25lID0gdHJ1ZTtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6dHV0b3JpYWxGaW5pc2hlZCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5UdXRvcmlhbE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5hZHZhbmNlVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIC8vIE1vZGFsIGNsb3NlXG4gICAgdGhpcy5idG5DbG9zZU1vZGFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGV2KSA9PiB7XG4gICAgICBpZiAoZXYudGFyZ2V0ID09PSB0aGlzLm1vZGFsQmFja2Ryb3ApIHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3luY0FsbCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc3RhdGUpIHJldHVybjtcblxuICAgIC8vIFVwZGF0ZSBtdXRlIGxhYmVsXG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gdGhpcy5zb3VuZC5pc011dGVkKCkgPyAnU291bmQgT2ZmJyA6ICdTb3VuZCBPbic7XG5cbiAgICAvLyBPdmVyYWxsIFdlbGwtQmVpbmcgYXZlcmFnZVxuICAgIGNvbnN0IG0gPSB0aGlzLnN0YXRlLm1ldHJpY3M7XG4gICAgY29uc3QgYXZnID0gTWF0aC5yb3VuZCgobS5ob3VzaW5nICsgbS5lZHVjYXRpb24gKyBtLmhlYWx0aCArIG0udHJ1c3QpIC8gNCk7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IGAke2F2Z30lYDtcblxuICAgIC8vIENhc2UgdGFic1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuY2FzZS10YWInKS5mb3JFYWNoKCh0YWIpID0+IHtcbiAgICAgIGNvbnN0IGlkID0gdGFiLmRhdGFzZXQuY2FzZSBhcyBDYXNlSWQ7XG4gICAgICB0YWIuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgaWQgPT09IHRoaXMuc3RhdGUuYWN0aXZlQ2FzZSk7XG4gICAgICB0YWIuY2xhc3NMaXN0LnRvZ2dsZSgnc29sdmVkJywgdGhpcy5zdGF0ZS5jYXNlc1tpZF0uc29sdmVkKTtcbiAgICB9KTtcblxuICAgIC8vIEhpZ2hsaWdodCBTdW1taXQgYnV0dG9uIG9uY2UgYWxsIDMgY2FzZXMgYXJlIHNvbHZlZFxuICAgIGNvbnN0IHNvbHZlZENvdW50ID0gQ0FTRV9PUkRFUi5maWx0ZXIoKGlkKSA9PiB0aGlzLnN0YXRlLmNhc2VzW2lkXS5zb2x2ZWQpLmxlbmd0aDtcbiAgICB0aGlzLmJ0blN1bW1pdC5jbGFzc0xpc3QudG9nZ2xlKCdoaWdobGlnaHQnLCBzb2x2ZWRDb3VudCA9PT0gMyAmJiAhdGhpcy5zdGF0ZS5zdW1taXRDb21wbGV0ZWQpO1xuICAgIHRoaXMuYnRuU3VtbWl0LnRleHRDb250ZW50ID0gdGhpcy5zdGF0ZS5zdW1taXRDb21wbGV0ZWRcbiAgICAgID8gJ1N1bW1pdCBcdTI3MTMnXG4gICAgICA6IHNvbHZlZENvdW50ID09PSAzXG4gICAgICAgID8gJ0pvaW4gU3VtbWl0ISdcbiAgICAgICAgOiBgU3VtbWl0ICgke3NvbHZlZENvdW50fS8zKWA7XG5cbiAgICAvLyBBY3RpdmUgQ2FzZSBCYW5uZXJcbiAgICBjb25zdCBjID0gQ0FTRV9TVFVESUVTW3RoaXMuc3RhdGUuYWN0aXZlQ2FzZV07XG4gICAgY29uc3QgcHJvZyA9IHRoaXMuc3RhdGUuY2FzZXNbdGhpcy5zdGF0ZS5hY3RpdmVDYXNlXTtcbiAgICB0aGlzLnJlc2lkZW50QXZhdGFyLnNyYyA9IGMucmVzaWRlbnRQb3J0cmFpdDtcbiAgICB0aGlzLnJlc2lkZW50QXZhdGFyLmFsdCA9IGMucmVzaWRlbnROYW1lO1xuICAgIHRoaXMuY2FzZVRpdGxlLnRleHRDb250ZW50ID0gYy50aXRsZTtcbiAgICB0aGlzLmNhc2VTdWIudGV4dENvbnRlbnQgPSBwcm9nLnNvbHZlZFxuICAgICAgPyBgJHtjLmRvbWFpbn0gXHUyMDIyIFNvbHZlZCEgUG9saWN5IGFkZGVkIHRvIG1hcGBcbiAgICAgIDogYCR7Yy5kb21haW59IFx1MjAyMiBJbnNwZWN0IE1pY3JvICYgTWFjcm8gY2x1ZXNgO1xuXG4gICAgY29uc3QgbWljcm9Gb3VuZCA9IGMuY2x1ZXMuZmlsdGVyKFxuICAgICAgKGNsKSA9PiBjbC5zY2FsZSA9PT0gJ21pY3JvJyAmJiBwcm9nLmRpc2NvdmVyZWRDbHVlcy5pbmNsdWRlcyhjbC5pZCksXG4gICAgKS5sZW5ndGg7XG4gICAgY29uc3QgbWFjcm9Gb3VuZCA9IGMuY2x1ZXMuZmlsdGVyKFxuICAgICAgKGNsKSA9PiBjbC5zY2FsZSA9PT0gJ21hY3JvJyAmJiBwcm9nLmRpc2NvdmVyZWRDbHVlcy5pbmNsdWRlcyhjbC5pZCksXG4gICAgKS5sZW5ndGg7XG5cbiAgICB0aGlzLm1pY3JvQ291bnQudGV4dENvbnRlbnQgPSBgJHttaWNyb0ZvdW5kfS8zYDtcbiAgICB0aGlzLm1hY3JvQ291bnQudGV4dENvbnRlbnQgPSBgJHttYWNyb0ZvdW5kfS8zYDtcblxuICAgIGNvbnN0IHJlYWR5VG9Tb2x2ZSA9IG1pY3JvRm91bmQgPj0gMiAmJiBtYWNyb0ZvdW5kID49IDI7XG4gICAgdGhpcy5idG5Tb2x2ZUNhc2UuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXJlYWR5VG9Tb2x2ZSAmJiAhcHJvZy5zb2x2ZWQpO1xuICAgIHRoaXMuYnRuU29sdmVDYXNlLnRleHRDb250ZW50ID0gcHJvZy5zb2x2ZWQgPyAnUmV2aWV3IFBvbGljeScgOiAnTGluayAmIFNvbHZlJztcblxuICAgIHRoaXMuc3luY1pvb21EaXNwbGF5KHRoaXMuc3RhdGUuem9vbSk7XG4gIH1cblxuICBwdWJsaWMgc3luY1pvb21EaXNwbGF5KHpvb206IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQoem9vbSAqIDEwMCk7XG4gICAgaWYgKE51bWJlcih0aGlzLnpvb21TbGlkZXIudmFsdWUpICE9PSBwY3QpIHtcbiAgICAgIHRoaXMuem9vbVNsaWRlci52YWx1ZSA9IFN0cmluZyhwY3QpO1xuICAgIH1cblxuICAgIHRoaXMuYnRuWm9vbU1pY3JvLmNsYXNzTGlzdC5yZW1vdmUoJ21pY3JvLWFjdGl2ZScpO1xuICAgIHRoaXMuYnRuWm9vbU1hY3JvLmNsYXNzTGlzdC5yZW1vdmUoJ21hY3JvLWFjdGl2ZScpO1xuXG4gICAgaWYgKHpvb20gPCAwLjQpIHtcbiAgICAgIHRoaXMuYnRuWm9vbU1pY3JvLmNsYXNzTGlzdC5hZGQoJ21pY3JvLWFjdGl2ZScpO1xuICAgICAgdGhpcy56b29tUmVhZG91dC50ZXh0Q29udGVudCA9ICcxIDogMSBQZXJzb24gKE1pY3JvKSc7XG4gICAgfSBlbHNlIGlmICh6b29tID4gMC42KSB7XG4gICAgICB0aGlzLmJ0blpvb21NYWNyby5jbGFzc0xpc3QuYWRkKCdtYWNyby1hY3RpdmUnKTtcbiAgICAgIHRoaXMuem9vbVJlYWRvdXQudGV4dENvbnRlbnQgPSAnMSA6IDEwMCwwMDAgVG93biAoTWFjcm8pJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy56b29tUmVhZG91dC50ZXh0Q29udGVudCA9ICdTb2Npb2xvZ2ljYWwgQnJpZGdlJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0NsdWVJbnNwZWN0b3IoY2x1ZTogQ2x1ZSk6IHZvaWQge1xuICAgIGNvbnN0IGlzTWljcm8gPSBjbHVlLnNjYWxlID09PSAnbWljcm8nO1xuICAgIHRoaXMuaW5zcGVjdG9yVGFnLmNsYXNzTmFtZSA9IGBzY2FsZS10YWcgJHtpc01pY3JvID8gJ21pY3JvJyA6ICdtYWNybyd9YDtcbiAgICB0aGlzLmluc3BlY3RvclRhZy50ZXh0Q29udGVudCA9IGlzTWljcm8gPyAnTWljcm8gXHUyMDIyIFBlcnNvbmFsIEJpb2dyYXBoeScgOiAnTWFjcm8gXHUyMDIyIFB1YmxpYyBTdHJ1Y3R1cmUnO1xuICAgIHRoaXMuaW5zcGVjdG9yVGl0bGUudGV4dENvbnRlbnQgPSBjbHVlLnRpdGxlO1xuXG4gICAgbGV0IGh0bWwgPSBgPHA+PHN0cm9uZz4ke2NsdWUuc3VtbWFyeX08L3N0cm9uZz48L3A+PHA+JHtjbHVlLmRldGFpbH08L3A+YDtcbiAgICBpZiAoY2x1ZS5xdW90ZSkge1xuICAgICAgaHRtbCArPSBgPGRpdiBjbGFzcz1cImluc3BlY3Rvci1xdW90ZVwiPiR7Y2x1ZS5xdW90ZX08L2Rpdj5gO1xuICAgIH1cbiAgICBpZiAoY2x1ZS5kYXRhU3RhdCkge1xuICAgICAgaHRtbCArPSBgPGRpdiBjbGFzcz1cImluc3BlY3Rvci1zdGF0XCI+JHtjbHVlLmRhdGFTdGF0fTwvZGl2PmA7XG4gICAgfVxuICAgIHRoaXMuaW5zcGVjdG9yQm9keS5pbm5lckhUTUwgPSBodG1sO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMuaW5zcGVjdG9yQ2FyZC5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG5cbiAgICAvLyBBdXRvLWFkdmFuY2UgdHV0b3JpYWwgc3RlcCAzIGlmIHVzZXIgY2xpY2tlZCBhIGNsdWVcbiAgICBpZiAodGhpcy5zdGF0ZSAmJiAhdGhpcy5zdGF0ZS50dXRvcmlhbERvbmUgJiYgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPT09IDIpIHtcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID0gMztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgb3BlbkludGVydmlld0xvZygpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gQ0FTRV9TVFVESUVTW3RoaXMuc3RhdGUuYWN0aXZlQ2FzZV07XG4gICAgdGhpcy5pbnNwZWN0b3JUYWcuY2xhc3NOYW1lID0gJ3NjYWxlLXRhZyBtaWNybyc7XG4gICAgdGhpcy5pbnNwZWN0b3JUYWcudGV4dENvbnRlbnQgPSBgUmVzaWRlbnQgSW50ZXJ2aWV3IExvZyBcdTIwMjIgJHtjLnJlc2lkZW50TmFtZX1gO1xuICAgIHRoaXMuaW5zcGVjdG9yVGl0bGUudGV4dENvbnRlbnQgPSBjLnJlc2lkZW50Um9sZTtcblxuICAgIGxldCBodG1sID0gYDxwPiR7Yy5pbnRlcnZpZXdJbnRyb308L3A+YDtcbiAgICBmb3IgKGNvbnN0IGxpbmUgb2YgYy5pbnRlcnZpZXdMaW5lcykge1xuICAgICAgaHRtbCArPSBgPGRpdiBjbGFzcz1cImluc3BlY3Rvci1xdW90ZVwiPjxzdHJvbmc+JHtsaW5lLnNwZWFrZXJ9Ojwvc3Ryb25nPiAke2xpbmUudGV4dH08L2Rpdj5gO1xuICAgIH1cbiAgICBodG1sICs9IGA8YnV0dG9uIGlkPVwiYnRuLWp1bXAtbWljcm9cIiBjbGFzcz1cImJ0biBidG4tc2Vjb25kYXJ5IGJ0bi1zbVwiIHN0eWxlPVwibWFyZ2luLXRvcDo2cHg7XCI+Wm9vbSB0byAke2MucmVzaWRlbnROYW1lfSdzIEhvbWU8L2J1dHRvbj5gO1xuXG4gICAgdGhpcy5pbnNwZWN0b3JCb2R5LmlubmVySFRNTCA9IGh0bWw7XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5pbnNwZWN0b3JDYXJkLmNsYXNzTGlzdC5hZGQoJ29wZW4nKTtcblxuICAgIGNvbnN0IGp1bXBCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWp1bXAtbWljcm8nKTtcbiAgICBqdW1wQnRuPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd1aTp6b29tSW5wdXQnLCAwLjEpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIG9wZW5DbHVlQm9hcmQoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IENBU0VfU1RVRElFU1t0aGlzLnN0YXRlLmFjdGl2ZUNhc2VdO1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLnN0YXRlLmNhc2VzW3RoaXMuc3RhdGUuYWN0aXZlQ2FzZV07XG4gICAgdGhpcy5pbnNwZWN0b3JUYWcuY2xhc3NOYW1lID0gJ3NjYWxlLXRhZyBtYWNybyc7XG4gICAgdGhpcy5pbnNwZWN0b3JUYWcudGV4dENvbnRlbnQgPSBgVG93biBEYXRhICYgQ2x1ZSBCb2FyZCBcdTIwMjIgJHtjLmRvbWFpbn1gO1xuICAgIHRoaXMuaW5zcGVjdG9yVGl0bGUudGV4dENvbnRlbnQgPSAnQ29sbGVjdGVkIEV2aWRlbmNlJztcblxuICAgIGxldCBodG1sID0gYDxwPlRhcCBhbnkgY2x1ZSBiZWxvdyB0byB6b29tIHN0cmFpZ2h0IHRvIGl0cyBzY2FsZSBhbmQgaW5zcGVjdCB0aGUgZXZpZGVuY2U6PC9wPmA7XG4gICAgZm9yIChjb25zdCBjbCBvZiBjLmNsdWVzKSB7XG4gICAgICBjb25zdCBmb3VuZCA9IHByb2cuZGlzY292ZXJlZENsdWVzLmluY2x1ZGVzKGNsLmlkKTtcbiAgICAgIGh0bWwgKz0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2x1ZS1saXN0LWl0ZW0gJHtmb3VuZCA/ICdmb3VuZCcgOiAnJ31cIiBkYXRhLWNsdWUtaWQ9XCIke2NsLmlkfVwiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8c3Ryb25nPiR7Y2wubGFiZWx9PC9zdHJvbmc+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7Y29sb3I6IzRjNWQ2YjtcIj4ke2NsLnNjYWxlID09PSAnbWljcm8nID8gJ01pY3JvIChQZXJzb25hbCknIDogJ01hY3JvIChUb3duKSd9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJiYWRnZVwiPiR7Zm91bmQgPyAnRm91bmQgXHUyNzEzJyA6ICdJbnNwZWN0J308L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG4gICAgdGhpcy5pbnNwZWN0b3JCb2R5LmlubmVySFRNTCA9IGh0bWw7XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5pbnNwZWN0b3JDYXJkLmNsYXNzTGlzdC5hZGQoJ29wZW4nKTtcblxuICAgIHRoaXMuaW5zcGVjdG9yQm9keS5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmNsdWUtbGlzdC1pdGVtJykuZm9yRWFjaCgoaXRlbSkgPT4ge1xuICAgICAgaXRlbS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgY2x1ZUlkID0gaXRlbS5kYXRhc2V0LmNsdWVJZDtcbiAgICAgICAgY29uc3QgY2x1ZSA9IGMuY2x1ZXMuZmluZCgoeCkgPT4geC5pZCA9PT0gY2x1ZUlkKTtcbiAgICAgICAgaWYgKCFjbHVlKSByZXR1cm47XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOnpvb21JbnB1dCcsIGNsdWUuc2NhbGUgPT09ICdtaWNybycgPyAwLjEgOiAwLjkpO1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCdzY2VuZTpjbHVlQ2xpY2tlZCcsIGNsdWUpO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VJbnNwZWN0b3IoKTogdm9pZCB7XG4gICAgdGhpcy5pbnNwZWN0b3JDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICBpZiAodGhpcy5zdGF0ZSAmJiAhdGhpcy5zdGF0ZS50dXRvcmlhbERvbmUpIHtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1t0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcF07XG4gICAgaWYgKCFzdGVwKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBUYWcudGV4dENvbnRlbnQgPSBzdGVwLnRhZztcbiAgICB0aGlzLnR1dG9yaWFsVGl0bGUudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgIHRoaXMudHV0b3JpYWxUZXh0LnRleHRDb250ZW50ID0gc3RlcC50ZXh0O1xuICAgIHRoaXMuYnRuVHV0b3JpYWxOZXh0LnRleHRDb250ZW50ID0gc3RlcC5hY3Rpb25MYWJlbDtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgfVxuXG4gIHB1YmxpYyBub3RpZnlab29tTW92ZWRJblR1dG9yaWFsKHpvb206IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdGF0ZSB8fCB0aGlzLnN0YXRlLnR1dG9yaWFsRG9uZSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9PT0gMSAmJiB6b29tID49IDAuNjUpIHtcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPT09IDApIHtcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID09PSAxKSB7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd1aTp6b29tSW5wdXQnLCAwLjg4KTtcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID09PSAyKSB7XG4gICAgICBjb25zdCBmaXJzdE1hY3JvID0gQ0FTRV9TVFVESUVTW3RoaXMuc3RhdGUuYWN0aXZlQ2FzZV0uY2x1ZXMuZmluZCgoYykgPT4gYy5zY2FsZSA9PT0gJ21hY3JvJyk7XG4gICAgICBpZiAoZmlyc3RNYWNybykge1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCdzY2VuZTpjbHVlQ2xpY2tlZCcsIGZpcnN0TWFjcm8pO1xuICAgICAgfVxuICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPSAzO1xuICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnN0YXRlLnR1dG9yaWFsRG9uZSA9IHRydWU7XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5idXMuZW1pdCgndWk6dHV0b3JpYWxGaW5pc2hlZCcpO1xuICB9XG5cbiAgLyoqIEF1dG8tdHJpZ2dlcmVkIGNvbmNlcHQgcG9wdXAgd2hlbiBhIG5ldyBzb2Npb2xvZ2ljYWwgdGVybSBpcyBlbmNvdW50ZXJlZCAqL1xuICBwdWJsaWMgbWF5YmVTaG93Q29uY2VwdFBvcHVwKGlkOiBDb25jZXB0SWQpOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuc3RhdGUgfHwgdGhpcy5zdGF0ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoaWQpKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5zZWVuQ29uY2VwdHMucHVzaChpZCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5UG9wdXAoKTtcblxuICAgIGNvbnN0IGRlZiA9IENPTkNFUFRTW2lkXTtcbiAgICB0aGlzLm1vZGFsVGFnLmNsYXNzTmFtZSA9ICdzY2FsZS10YWcgbWFjcm8nO1xuICAgIHRoaXMubW9kYWxUYWcudGV4dENvbnRlbnQgPSBgTmV3IENvbmNlcHQgXHUyMDIyICR7ZGVmLnNob3J0VGFnfWA7XG4gICAgdGhpcy5tb2RhbFRpdGxlLnRleHRDb250ZW50ID0gZGVmLnRlcm07XG4gICAgdGhpcy5tb2RhbENvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1sZWFkXCI+JHtkZWYucGxhaW5EZWZpbml0aW9ufTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWV4YW1wbGVcIj5cbiAgICAgICAgPHN0cm9uZz5JbiBFdmVyeWRheSBMaWZlOjwvc3Ryb25nPjxicj4ke2RlZi5ldmVyeWRheUV4YW1wbGV9XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OmZsZXgtZW5kO1wiPlxuICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWNvbmNlcHQtb2tcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiPkdvdCBJdCE8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5vcGVuTW9kYWwoKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1vaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ1cy5lbWl0KCd1aTpjb25jZXB0U2VlbicsIGlkKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuTGlua0FuZFBvbGljeU1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSBDQVNFX1NUVURJRVNbdGhpcy5zdGF0ZS5hY3RpdmVDYXNlXTtcbiAgICBjb25zdCBwcm9nID0gdGhpcy5zdGF0ZS5jYXNlc1t0aGlzLnN0YXRlLmFjdGl2ZUNhc2VdO1xuXG4gICAgaWYgKCFwcm9nLmxpbmtlZCkge1xuICAgICAgdGhpcy5yZW5kZXJMaW5rU3RlcChjLmlkKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJQb2xpY3lTdGVwKGMuaWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTGlua1N0ZXAoY2FzZUlkOiBDYXNlSWQpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gQ0FTRV9TVFVESUVTW2Nhc2VJZF07XG4gICAgdGhpcy5tb2RhbFRhZy5jbGFzc05hbWUgPSAnc2NhbGUtdGFnIG1pY3JvJztcbiAgICB0aGlzLm1vZGFsVGFnLnRleHRDb250ZW50ID0gYFN0ZXAgMSBcdTIwMjIgQ29ubmVjdCBNaWNybyAmIE1hY3JvICgke2MuZG9tYWlufSlgO1xuICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9ICdMaW5rIFBlcnNvbmFsIFRyb3VibGUgdG8gUHVibGljIElzc3VlJztcblxuICAgIGxldCBvcHRpb25zSHRtbCA9ICcnO1xuICAgIGZvciAoY29uc3Qgb3B0IG9mIGMubGlua09wdGlvbnMpIHtcbiAgICAgIG9wdGlvbnNIdG1sICs9IGBcbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm9wdGlvbi1jYXJkXCIgZGF0YS1saW5rLWlkPVwiJHtvcHQuaWR9XCI+XG4gICAgICAgICAgPHN0cm9uZz4ke29wdC50aXRsZX08L3N0cm9uZz5cbiAgICAgICAgICA8c3Bhbj4ke29wdC5kZXNjcmlwdGlvbn08L3NwYW4+XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgYDtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgXG4gICAgICA8cCBjbGFzcz1cIm1vZGFsLWxlYWRcIj4ke2MubGlua1Byb21wdH08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwib3B0aW9uLWxpc3RcIj4ke29wdGlvbnNIdG1sfTwvZGl2PlxuICAgICAgPGRpdiBpZD1cImxpbmstZmVlZGJhY2tcIiBjbGFzcz1cImZlZWRiYWNrLWJveFwiPjwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy5vcGVuTW9kYWwoKTtcblxuICAgIHRoaXMubW9kYWxDb250ZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcub3B0aW9uLWNhcmQnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3Qgb3B0ID0gYy5saW5rT3B0aW9ucy5maW5kKChvKSA9PiBvLmlkID09PSBidG4uZGF0YXNldC5saW5rSWQpO1xuICAgICAgICBpZiAoIW9wdCkgcmV0dXJuO1xuICAgICAgICBjb25zdCBmYiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsaW5rLWZlZWRiYWNrJykhO1xuICAgICAgICBpZiAob3B0LmlzQ29ycmVjdCkge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheUxpbmsoKTtcbiAgICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnY29ycmVjdCcpO1xuICAgICAgICAgIGZiLmNsYXNzTmFtZSA9ICdmZWVkYmFjay1ib3ggdmlzaWJsZSBzdWNjZXNzJztcbiAgICAgICAgICBmYi5pbm5lckhUTUwgPSBgPHN0cm9uZz5Db25uZWN0aW9uIFVubG9ja2VkITwvc3Ryb25nPiAke29wdC5mZWVkYmFja31cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJtYXJnaW4tdG9wOjEwcHg7XCI+PGJ1dHRvbiBpZD1cImJ0bi10by1wb2xpY3lcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeSBidG4tc21cIj5DaG9vc2UgU3lzdGVtaWMgUG9saWN5IFx1MjE5MjwvYnV0dG9uPjwvZGl2PmA7XG4gICAgICAgICAgdGhpcy5idXMuZW1pdCgndWk6Y2FzZUxpbmtlZCcsIGNhc2VJZCk7XG4gICAgICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10by1wb2xpY3knKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICAgICAgdGhpcy5yZW5kZXJQb2xpY3lTdGVwKGNhc2VJZCk7XG4gICAgICAgICAgfSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5TnVkZ2UoKTtcbiAgICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnbnVkZ2UnKTtcbiAgICAgICAgICBmYi5jbGFzc05hbWUgPSAnZmVlZGJhY2stYm94IHZpc2libGUgaW5mbyc7XG4gICAgICAgICAgZmIudGV4dENvbnRlbnQgPSBvcHQuZmVlZGJhY2s7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQb2xpY3lTdGVwKGNhc2VJZDogQ2FzZUlkKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IENBU0VfU1RVRElFU1tjYXNlSWRdO1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLnN0YXRlLmNhc2VzW2Nhc2VJZF07XG4gICAgdGhpcy5tb2RhbFRhZy5jbGFzc05hbWUgPSAnc2NhbGUtdGFnIG1hY3JvJztcbiAgICB0aGlzLm1vZGFsVGFnLnRleHRDb250ZW50ID0gYFN0ZXAgMiBcdTIwMjIgU3RydWN0dXJhbCBTb2x1dGlvbiAoJHtjLmRvbWFpbn0pYDtcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSAnU2VsZWN0IGEgUHVibGljIFBvbGljeSBmb3IgQWxkZXJicm9vayc7XG5cbiAgICBsZXQgb3B0aW9uc0h0bWwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHBvbCBvZiBjLnBvbGljaWVzKSB7XG4gICAgICBjb25zdCBzZWxlY3RlZCA9IHByb2cuY2hvc2VuUG9saWN5SWQgPT09IHBvbC5pZCA/ICdzZWxlY3RlZCcgOiAnJztcbiAgICAgIG9wdGlvbnNIdG1sICs9IGBcbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm9wdGlvbi1jYXJkICR7c2VsZWN0ZWR9XCIgZGF0YS1wb2xpY3ktaWQ9XCIke3BvbC5pZH1cIj5cbiAgICAgICAgICA8c3Ryb25nPiR7cG9sLnRpdGxlfTwvc3Ryb25nPlxuICAgICAgICAgIDxzcGFuPiR7cG9sLnN1bW1hcnl9PC9zcGFuPlxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgdGhpcy5tb2RhbENvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1sZWFkXCI+JHtjLnBvbGljeVByb21wdH08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwib3B0aW9uLWxpc3RcIj4ke29wdGlvbnNIdG1sfTwvZGl2PlxuICAgICAgPGRpdiBpZD1cInBvbGljeS1mZWVkYmFja1wiIGNsYXNzPVwiZmVlZGJhY2stYm94XCI+PC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm9wZW5Nb2RhbCgpO1xuXG4gICAgdGhpcy5tb2RhbENvbnRlbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5vcHRpb24tY2FyZCcpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBwb2wgPSBjLnBvbGljaWVzLmZpbmQoKHApID0+IHAuaWQgPT09IGJ0bi5kYXRhc2V0LnBvbGljeUlkKTtcbiAgICAgICAgaWYgKCFwb2wpIHJldHVybjtcblxuICAgICAgICB0aGlzLm1vZGFsQ29udGVudC5xdWVyeVNlbGVjdG9yQWxsKCcub3B0aW9uLWNhcmQnKS5mb3JFYWNoKChlbCkgPT4gZWwuY2xhc3NMaXN0LnJlbW92ZSgnc2VsZWN0ZWQnLCAnY29ycmVjdCcsICdudWRnZScpKTtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQocG9sLmtpbmQgPT09ICdzeXN0ZW1pYycgPyAnY29ycmVjdCcgOiAnbnVkZ2UnKTtcblxuICAgICAgICBpZiAocG9sLmtpbmQgPT09ICdzeXN0ZW1pYycpIHtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlQb2xpY3koKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5idXMuZW1pdCgndWk6cG9saWN5Q2hvc2VuJywgeyBjYXNlSWQsIHBvbGljeUlkOiBwb2wuaWQgfSk7XG5cbiAgICAgICAgY29uc3QgZmIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9saWN5LWZlZWRiYWNrJykhO1xuICAgICAgICBmYi5jbGFzc05hbWUgPSBgZmVlZGJhY2stYm94IHZpc2libGUgJHtwb2wua2luZCA9PT0gJ3N5c3RlbWljJyA/ICdzdWNjZXNzJyA6ICdpbmZvJ31gO1xuXG4gICAgICAgIGNvbnN0IG5leHRVbnNvbHZlZCA9IENBU0VfT1JERVIuZmluZCgoaWQpID0+IGlkICE9PSBjYXNlSWQgJiYgIXRoaXMuc3RhdGUuY2FzZXNbaWRdLnNvbHZlZCk7XG4gICAgICAgIGNvbnN0IG5leHRCdG5IdG1sID0gbmV4dFVuc29sdmVkXG4gICAgICAgICAgPyBgPGJ1dHRvbiBpZD1cImJ0bi1uZXh0LWNhc2VcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeSBidG4tc21cIj5OZXh0IENhc2U6ICR7Q0FTRV9TVFVESUVTW25leHRVbnNvbHZlZF0uZG9tYWlufSBcdTIxOTI8L2J1dHRvbj5gXG4gICAgICAgICAgOiBgPGJ1dHRvbiBpZD1cImJ0bi1vcGVuLW1hcC1hZnRlclwiIGNsYXNzPVwiYnRuIGJ0bi1hbWJlciBidG4tc21cIj5WaWV3IFRvd24gUG9saWN5IE1hcCBcdTIxOTI8L2J1dHRvbj5gO1xuXG4gICAgICAgIGZiLmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8c3Ryb25nPiR7cG9sLnVubG9ja2VkUG9saWN5TmFtZX08L3N0cm9uZz48YnI+JHtwb2wuZmVlZGJhY2t9XG4gICAgICAgICAgPGRpdiBzdHlsZT1cIm1hcmdpbi10b3A6MTBweDtkaXNwbGF5OmZsZXg7Z2FwOjhweDtmbGV4LXdyYXA6d3JhcDtcIj5cbiAgICAgICAgICAgICR7bmV4dEJ0bkh0bWx9XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWRvbmUtcG9saWN5XCIgY2xhc3M9XCJidG4gYnRuLXNlY29uZGFyeSBidG4tc21cIj5CYWNrIHRvIExlbnM8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcblxuICAgICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtY2FzZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgICAgIGlmIChuZXh0VW5zb2x2ZWQpIHRoaXMuYnVzLmVtaXQoJ3VpOnNlbGVjdENhc2UnLCBuZXh0VW5zb2x2ZWQpO1xuICAgICAgICB9KTtcbiAgICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1vcGVuLW1hcC1hZnRlcicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICAgIHRoaXMub3BlblBvbGljeU1hcE1vZGFsKCk7XG4gICAgICAgIH0pO1xuICAgICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRvbmUtcG9saWN5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgb3BlblBvbGljeU1hcE1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGhTb2x2ZWQgPSB0aGlzLnN0YXRlLmNhc2VzLmhvdXNpbmcuc29sdmVkO1xuICAgIGNvbnN0IGVTb2x2ZWQgPSB0aGlzLnN0YXRlLmNhc2VzLmVkdWNhdGlvbi5zb2x2ZWQ7XG4gICAgY29uc3QgaGVTb2x2ZWQgPSB0aGlzLnN0YXRlLmNhc2VzLmhlYWx0aC5zb2x2ZWQ7XG4gICAgY29uc3Qgc29sdmVkQ291bnQgPSBbaFNvbHZlZCwgZVNvbHZlZCwgaGVTb2x2ZWRdLmZpbHRlcihCb29sZWFuKS5sZW5ndGg7XG5cbiAgICBjb25zdCBnZXRQb2xpY3lOYW1lID0gKGlkOiBDYXNlSWQpOiBzdHJpbmcgPT4ge1xuICAgICAgY29uc3QgcGlkID0gdGhpcy5zdGF0ZS5jYXNlc1tpZF0uY2hvc2VuUG9saWN5SWQ7XG4gICAgICBjb25zdCBmb3VuZCA9IENBU0VfU1RVRElFU1tpZF0ucG9saWNpZXMuZmluZCgocCkgPT4gcC5pZCA9PT0gcGlkKTtcbiAgICAgIHJldHVybiBmb3VuZCA/IGZvdW5kLnVubG9ja2VkUG9saWN5TmFtZSA6ICdJbnZlc3RpZ2F0ZSBDYXNlIHRvIFVubG9jayc7XG4gICAgfTtcblxuICAgIHRoaXMubW9kYWxUYWcuY2xhc3NOYW1lID0gJ3NjYWxlLXRhZyBtYWNybyc7XG4gICAgdGhpcy5tb2RhbFRhZy50ZXh0Q29udGVudCA9IGBUb3duIFBvbGljeSBNYXAgXHUyMDIyICR7c29sdmVkQ291bnR9LzMgU3lzdGVtcyBDb25uZWN0ZWRgO1xuICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9ICdIb3cgQWxkZXJicm9va1x1MjAxOXMgU3lzdGVtcyBDb25uZWN0JztcblxuICAgIGNvbnN0IG0gPSB0aGlzLnN0YXRlLm1ldHJpY3M7XG4gICAgdGhpcy5tb2RhbENvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1sZWFkXCI+XG4gICAgICAgIE5vIHB1YmxpYyBpc3N1ZSBzdGFuZHMgYWxvbmUuIFNvbHZpbmcgZWFjaCBjYXNlIHN0dWR5IGxpZ2h0cyB1cCBob3cgaG91c2luZywgc2Nob29scywgdHJhbnNpdCwgam9icywgYW5kIGNsZWFuIGFpciByZWluZm9yY2Ugb25lIGFub3RoZXIgYWNyb3NzIEFsZGVyYnJvb2suXG4gICAgICA8L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwicG9saWN5LW1hcC13cmFwXCI+XG4gICAgICAgIDxzdmcgdmlld0JveD1cIjAgMCA2MDAgMjUwXCIgcm9sZT1cImltZ1wiIGFyaWEtbGFiZWw9XCJBbGRlcmJyb29rIFRvd24gUG9saWN5IE1hcFwiPlxuICAgICAgICAgIDwhLS0gQ29ubmVjdGlvbiBsaW5lcyAtLT5cbiAgICAgICAgICA8bGluZSB4MT1cIjEwMlwiIHkxPVwiODhcIiB4Mj1cIjMwMFwiIHkyPVwiNTJcIiBzdHJva2U9XCIke2hTb2x2ZWQgJiYgZVNvbHZlZCA/ICcjMWU3ZjdjJyA6ICcjYzZiZmIwJ31cIiBzdHJva2Utd2lkdGg9XCIke2hTb2x2ZWQgJiYgZVNvbHZlZCA/IDUgOiAyLjV9XCIgc3Ryb2tlLWRhc2hhcnJheT1cIiR7aFNvbHZlZCAmJiBlU29sdmVkID8gJycgOiAnNiA2J31cIiAvPlxuICAgICAgICAgIDxsaW5lIHgxPVwiMzAwXCIgeTE9XCI1MlwiIHgyPVwiNDk4XCIgeTI9XCI4OFwiIHN0cm9rZT1cIiR7ZVNvbHZlZCAmJiBoZVNvbHZlZCA/ICcjMWU3ZjdjJyA6ICcjYzZiZmIwJ31cIiBzdHJva2Utd2lkdGg9XCIke2VTb2x2ZWQgJiYgaGVTb2x2ZWQgPyA1IDogMi41fVwiIHN0cm9rZS1kYXNoYXJyYXk9XCIke2VTb2x2ZWQgJiYgaGVTb2x2ZWQgPyAnJyA6ICc2IDYnfVwiIC8+XG4gICAgICAgICAgPGxpbmUgeDE9XCIxMDJcIiB5MT1cIjg4XCIgeDI9XCI0OThcIiB5Mj1cIjg4XCIgc3Ryb2tlPVwiJHtoU29sdmVkICYmIGhlU29sdmVkID8gJyNkOTgyMmInIDogJyNjNmJmYjAnfVwiIHN0cm9rZS13aWR0aD1cIiR7aFNvbHZlZCAmJiBoZVNvbHZlZCA/IDQgOiAyfVwiIHN0cm9rZS1kYXNoYXJyYXk9XCIke2hTb2x2ZWQgJiYgaGVTb2x2ZWQgPyAnJyA6ICc2IDYnfVwiIC8+XG4gICAgICAgICAgPGxpbmUgeDE9XCIxMDJcIiB5MT1cIjg4XCIgeDI9XCIzMDBcIiB5Mj1cIjE5MlwiIHN0cm9rZT1cIiR7aFNvbHZlZCA/ICcjMmU4YjU3JyA6ICcjYzZiZmIwJ31cIiBzdHJva2Utd2lkdGg9XCIke2hTb2x2ZWQgPyA0IDogMn1cIiAvPlxuICAgICAgICAgIDxsaW5lIHgxPVwiMzAwXCIgeTE9XCI1MlwiIHgyPVwiMzAwXCIgeTI9XCIxOTJcIiBzdHJva2U9XCIke2VTb2x2ZWQgPyAnIzJlOGI1NycgOiAnI2M2YmZiMCd9XCIgc3Ryb2tlLXdpZHRoPVwiJHtlU29sdmVkID8gNCA6IDJ9XCIgLz5cbiAgICAgICAgICA8bGluZSB4MT1cIjQ5OFwiIHkxPVwiODhcIiB4Mj1cIjMwMFwiIHkyPVwiMTkyXCIgc3Ryb2tlPVwiJHtoZVNvbHZlZCA/ICcjMmU4YjU3JyA6ICcjYzZiZmIwJ31cIiBzdHJva2Utd2lkdGg9XCIke2hlU29sdmVkID8gNCA6IDJ9XCIgLz5cblxuICAgICAgICAgIDwhLS0gSG91c2luZyBOb2RlIC0tPlxuICAgICAgICAgIDxyZWN0IHg9XCIxNlwiIHk9XCI1NFwiIHdpZHRoPVwiMTcyXCIgaGVpZ2h0PVwiNzZcIiByeD1cIjE0XCIgZmlsbD1cIiR7aFNvbHZlZCA/ICcjZTFmNmU5JyA6ICcjZmZmZGY4J31cIiBzdHJva2U9XCIke2hTb2x2ZWQgPyAnIzJlOGI1NycgOiAnI2Q5ODIyYid9XCIgc3Ryb2tlLXdpZHRoPVwiMi41XCIgLz5cbiAgICAgICAgICA8dGV4dCB4PVwiMTAyXCIgeT1cIjgxXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmb250LWZhbWlseT1cIlNwZWN0cmFsRGlzcGxheSwgc2VyaWZcIiBmb250LXNpemU9XCIxNC41XCIgZm9udC13ZWlnaHQ9XCI3MDBcIiBmaWxsPVwiIzIyMzAzY1wiPkhvdXNpbmcgJmFtcDsgSm9iczwvdGV4dD5cbiAgICAgICAgICA8dGV4dCB4PVwiMTAyXCIgeT1cIjEwM1wiIHRleHQtYW5jaG9yPVwibWlkZGxlXCIgZm9udC1mYW1pbHk9XCJWYXJlbGFCb2R5LCBzYW5zLXNlcmlmXCIgZm9udC1zaXplPVwiMTFcIiBmaWxsPVwiIzRjNWQ2YlwiPiR7Z2V0UG9saWN5TmFtZSgnaG91c2luZycpfTwvdGV4dD5cblxuICAgICAgICAgIDwhLS0gRWR1Y2F0aW9uIE5vZGUgLS0+XG4gICAgICAgICAgPHJlY3QgeD1cIjIxNFwiIHk9XCIxNFwiIHdpZHRoPVwiMTcyXCIgaGVpZ2h0PVwiNzZcIiByeD1cIjE0XCIgZmlsbD1cIiR7ZVNvbHZlZCA/ICcjZTFmNmU5JyA6ICcjZmZmZGY4J31cIiBzdHJva2U9XCIke2VTb2x2ZWQgPyAnIzJlOGI1NycgOiAnIzFlN2Y3Yyd9XCIgc3Ryb2tlLXdpZHRoPVwiMi41XCIgLz5cbiAgICAgICAgICA8dGV4dCB4PVwiMzAwXCIgeT1cIjQxXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmb250LWZhbWlseT1cIlNwZWN0cmFsRGlzcGxheSwgc2VyaWZcIiBmb250LXNpemU9XCIxNC41XCIgZm9udC13ZWlnaHQ9XCI3MDBcIiBmaWxsPVwiIzIyMzAzY1wiPkVkdWNhdGlvbiAmYW1wOyBXaS1GaTwvdGV4dD5cbiAgICAgICAgICA8dGV4dCB4PVwiMzAwXCIgeT1cIjYzXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmb250LWZhbWlseT1cIlZhcmVsYUJvZHksIHNhbnMtc2VyaWZcIiBmb250LXNpemU9XCIxMVwiIGZpbGw9XCIjNGM1ZDZiXCI+JHtnZXRQb2xpY3lOYW1lKCdlZHVjYXRpb24nKX08L3RleHQ+XG5cbiAgICAgICAgICA8IS0tIEhlYWx0aCBOb2RlIC0tPlxuICAgICAgICAgIDxyZWN0IHg9XCI0MTJcIiB5PVwiNTRcIiB3aWR0aD1cIjE3MlwiIGhlaWdodD1cIjc2XCIgcng9XCIxNFwiIGZpbGw9XCIke2hlU29sdmVkID8gJyNlMWY2ZTknIDogJyNmZmZkZjgnfVwiIHN0cm9rZT1cIiR7aGVTb2x2ZWQgPyAnIzJlOGI1NycgOiAnI2M4NWEzYSd9XCIgc3Ryb2tlLXdpZHRoPVwiMi41XCIgLz5cbiAgICAgICAgICA8dGV4dCB4PVwiNDk4XCIgeT1cIjgxXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmb250LWZhbWlseT1cIlNwZWN0cmFsRGlzcGxheSwgc2VyaWZcIiBmb250LXNpemU9XCIxNC41XCIgZm9udC13ZWlnaHQ9XCI3MDBcIiBmaWxsPVwiIzIyMzAzY1wiPkhlYWx0aCAmYW1wOyBBaXI8L3RleHQ+XG4gICAgICAgICAgPHRleHQgeD1cIjQ5OFwiIHk9XCIxMDNcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiIGZvbnQtZmFtaWx5PVwiVmFyZWxhQm9keSwgc2Fucy1zZXJpZlwiIGZvbnQtc2l6ZT1cIjExXCIgZmlsbD1cIiM0YzVkNmJcIj4ke2dldFBvbGljeU5hbWUoJ2hlYWx0aCcpfTwvdGV4dD5cblxuICAgICAgICAgIDwhLS0gQ2VudHJhbCBBbGRlcmJyb29rIEh1YiAtLT5cbiAgICAgICAgICA8cmVjdCB4PVwiMTk1XCIgeT1cIjE1OFwiIHdpZHRoPVwiMjEwXCIgaGVpZ2h0PVwiNjhcIiByeD1cIjE2XCIgZmlsbD1cIiMyMjMwM2NcIiAvPlxuICAgICAgICAgIDx0ZXh0IHg9XCIzMDBcIiB5PVwiMTg1XCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmb250LWZhbWlseT1cIlNwZWN0cmFsRGlzcGxheSwgc2VyaWZcIiBmb250LXNpemU9XCIxNVwiIGZvbnQtd2VpZ2h0PVwiNzAwXCIgZmlsbD1cIiNmYWY2ZWVcIj5BbGRlcmJyb29rIENvbW11bml0eTwvdGV4dD5cbiAgICAgICAgICA8dGV4dCB4PVwiMzAwXCIgeT1cIjIwN1wiIHRleHQtYW5jaG9yPVwibWlkZGxlXCIgZm9udC1mYW1pbHk9XCJTcGFjZURhdGEsIG1vbm9zcGFjZVwiIGZvbnQtc2l6ZT1cIjExLjVcIiBmaWxsPVwiI2Y1ZDc3ZlwiPiR7c29sdmVkQ291bnQgPT09IDMgPyAnUmVhZHkgZm9yIENvbW11bml0eSBTdW1taXQhJyA6IGAkezMgLSBzb2x2ZWRDb3VudH0gQ2FzZShzKSBSZW1haW5pbmdgfTwvdGV4dD5cbiAgICAgICAgPC9zdmc+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci1ncmlkXCI+XG4gICAgICAgICR7dGhpcy5yZW5kZXJNZXRlcignSG91c2luZyBTdGFiaWxpdHknLCBtLmhvdXNpbmcpfVxuICAgICAgICAke3RoaXMucmVuZGVyTWV0ZXIoJ0VkdWNhdGlvbiBFcXVpdHknLCBtLmVkdWNhdGlvbil9XG4gICAgICAgICR7dGhpcy5yZW5kZXJNZXRlcignQ29tbXVuaXR5IEhlYWx0aCcsIG0uaGVhbHRoKX1cbiAgICAgICAgJHt0aGlzLnJlbmRlck1ldGVyKCdDaXZpYyBUcnVzdCcsIG0udHJ1c3QpfVxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpmbGV4LWVuZDtnYXA6MTBweDtmbGV4LXdyYXA6d3JhcDttYXJnaW4tdG9wOjhweDtcIj5cbiAgICAgICAgJHtzb2x2ZWRDb3VudCA9PT0gMyA/ICc8YnV0dG9uIGlkPVwiYnRuLWxhdW5jaC1zdW1taXRcIiBjbGFzcz1cImJ0biBidG4tYW1iZXJcIj5MYXVuY2ggQ29tbXVuaXR5IFN1bW1pdCBcdTIxOTI8L2J1dHRvbj4nIDogJyd9XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4tY2xvc2UtbWFwXCIgY2xhc3M9XCJidG4gYnRuLXNlY29uZGFyeVwiPkNsb3NlIE1hcDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm9wZW5Nb2RhbCgpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sYXVuY2gtc3VtbWl0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3BlblN1bW1pdE1vZGFsKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1tYXAnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgb3BlblN1bW1pdE1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IHNvbHZlZENvdW50ID0gQ0FTRV9PUkRFUi5maWx0ZXIoKGlkKSA9PiB0aGlzLnN0YXRlLmNhc2VzW2lkXS5zb2x2ZWQpLmxlbmd0aDtcbiAgICBpZiAoc29sdmVkQ291bnQgPCAzICYmICF0aGlzLnN0YXRlLnN1bW1pdENvbXBsZXRlZCkge1xuICAgICAgdGhpcy5tb2RhbFRhZy5jbGFzc05hbWUgPSAnc2NhbGUtdGFnIG1pY3JvJztcbiAgICAgIHRoaXMubW9kYWxUYWcudGV4dENvbnRlbnQgPSAnQ29tbXVuaXR5IFN1bW1pdCBcdTIwMjIgTG9ja2VkJztcbiAgICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9ICdDb21wbGV0ZSBBbGwgMyBDYXNlIFN0dWRpZXMgRmlyc3QnO1xuICAgICAgdGhpcy5tb2RhbENvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWxlYWRcIj5cbiAgICAgICAgICBCZWZvcmUgYWR2aXNpbmcgdGhlIEFsZGVyYnJvb2sgQ29tbXVuaXR5IFN1bW1pdCwgaW52ZXN0aWdhdGUgYW5kIHNvbHZlIGFsbCB0aHJlZSBjYXNlIHN0dWRpZXNcbiAgICAgICAgICAoPHN0cm9uZz5Ib3VzaW5nPC9zdHJvbmc+LCA8c3Ryb25nPkVkdWNhdGlvbjwvc3Ryb25nPiwgYW5kIDxzdHJvbmc+SGVhbHRoPC9zdHJvbmc+KSBzbyB5b3VyIHBvbGljeSByZWNvbW1lbmRhdGlvbnMgYXJlIGJhY2tlZCBieSByZWFsIGV2aWRlbmNlLlxuICAgICAgICA8L3A+XG4gICAgICAgIDxwIHN0eWxlPVwiZm9udC1zaXplOjE0cHg7XCI+UHJvZ3Jlc3Mgc28gZmFyOiA8c3Ryb25nPiR7c29sdmVkQ291bnR9IG9mIDMgY2FzZXMgc29sdmVkPC9zdHJvbmc+LjwvcD5cbiAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6ZmxleC1lbmQ7bWFyZ2luLXRvcDoxNHB4O1wiPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tc3VtbWl0LWJhY2tcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiPlJldHVybiB0byBJbnZlc3RpZ2F0aW9uPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMub3Blbk1vZGFsKCk7XG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN1bW1pdC1iYWNrJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuc3VtbWl0Um91bmRJbmRleCA9IDA7XG4gICAgdGhpcy5zdW1taXRQZW5kaW5nU2NvcmUgPSAwO1xuICAgIHRoaXMucmVuZGVyU3VtbWl0Um91bmQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU3VtbWl0Um91bmQoKTogdm9pZCB7XG4gICAgY29uc3Qgcm91bmQgPSBTVU1NSVRfUk9VTkRTW3RoaXMuc3VtbWl0Um91bmRJbmRleF07XG4gICAgaWYgKCFyb3VuZCkge1xuICAgICAgdGhpcy5yZW5kZXJTdW1taXRTdW1tYXJ5KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5tb2RhbFRhZy5jbGFzc05hbWUgPSAnc2NhbGUtdGFnIG1hY3JvJztcbiAgICB0aGlzLm1vZGFsVGFnLnRleHRDb250ZW50ID0gYENvbW11bml0eSBTdW1taXQgXHUyMDIyIERlYmF0ZSAke3RoaXMuc3VtbWl0Um91bmRJbmRleCArIDF9IG9mICR7U1VNTUlUX1JPVU5EUy5sZW5ndGh9YDtcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSByb3VuZC50b3BpYztcblxuICAgIGxldCBjaG9pY2VzSHRtbCA9ICcnO1xuICAgIGZvciAoY29uc3QgY2ggb2Ygcm91bmQuY2hvaWNlcykge1xuICAgICAgY2hvaWNlc0h0bWwgKz0gYFxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwib3B0aW9uLWNhcmRcIiBkYXRhLXN1bW1pdC1jaG9pY2U9XCIke2NoLmlkfVwiPlxuICAgICAgICAgIDxzdHJvbmc+JHtjaC5sYWJlbH08L3N0cm9uZz5cbiAgICAgICAgICA8c3Bhbj4ke2NoLmRlc2NyaXB0aW9ufTwvc3Bhbj5cbiAgICAgICAgPC9idXR0b24+XG4gICAgICBgO1xuICAgIH1cblxuICAgIHRoaXMubW9kYWxDb250ZW50LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJpbnNwZWN0b3ItcXVvdGVcIj48c3Ryb25nPiR7cm91bmQuc3BlYWtlcn06PC9zdHJvbmc+ICR7cm91bmQuZGlsZW1tYX08L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJvcHRpb24tbGlzdFwiPiR7Y2hvaWNlc0h0bWx9PC9kaXY+XG4gICAgICA8ZGl2IGlkPVwic3VtbWl0LWZlZWRiYWNrXCIgY2xhc3M9XCJmZWVkYmFjay1ib3hcIj48L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMub3Blbk1vZGFsKCk7XG5cbiAgICBsZXQgdm90ZWQgPSBmYWxzZTtcbiAgICB0aGlzLm1vZGFsQ29udGVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLm9wdGlvbi1jYXJkJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmICh2b3RlZCkgcmV0dXJuO1xuICAgICAgICB2b3RlZCA9IHRydWU7XG4gICAgICAgIGNvbnN0IGNoID0gcm91bmQuY2hvaWNlcy5maW5kKCh4KSA9PiB4LmlkID09PSBidG4uZGF0YXNldC5zdW1taXRDaG9pY2UpO1xuICAgICAgICBpZiAoIWNoKSByZXR1cm47XG5cbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoY2guYXBwcm9hY2ggPT09ICdzeXN0ZW1pYycgPyAnY29ycmVjdCcgOiAnbnVkZ2UnKTtcbiAgICAgICAgaWYgKGNoLmFwcHJvYWNoID09PSAnc3lzdGVtaWMnKSB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5UG9saWN5KCk7XG4gICAgICAgICAgdGhpcy5zdW1taXRQZW5kaW5nU2NvcmUgKz0gMzU7XG4gICAgICAgIH0gZWxzZSBpZiAoY2guYXBwcm9hY2ggPT09ICdjb21wcm9taXNlJykge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5zdW1taXRQZW5kaW5nU2NvcmUgKz0gMTg7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5TnVkZ2UoKTtcbiAgICAgICAgICB0aGlzLnN1bW1pdFBlbmRpbmdTY29yZSArPSA1O1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5idXMuZW1pdCgndWk6c3VtbWl0Vm90ZScsIGNoLmRlbHRhcyk7XG5cbiAgICAgICAgY29uc3QgZmIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWl0LWZlZWRiYWNrJykhO1xuICAgICAgICBmYi5jbGFzc05hbWUgPSBgZmVlZGJhY2stYm94IHZpc2libGUgJHtjaC5hcHByb2FjaCA9PT0gJ3N5c3RlbWljJyA/ICdzdWNjZXNzJyA6ICdpbmZvJ31gO1xuICAgICAgICBmYi5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPHN0cm9uZz5Ub3duIEhhbGwgT3V0Y29tZTo8L3N0cm9uZz4gJHtjaC5vdXRjb21lfVxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJtYXJnaW4tdG9wOjEwcHg7XCI+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXN1bW1pdC1uZXh0XCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnkgYnRuLXNtXCI+XG4gICAgICAgICAgICAgICR7dGhpcy5zdW1taXRSb3VuZEluZGV4ICsgMSA8IFNVTU1JVF9ST1VORFMubGVuZ3RoID8gJ05leHQgRGViYXRlIE1vdGlvbiBcdTIxOTInIDogJ1NlZSBBbGRlcmJyb29rIEZ1dHVyZSBSZXBvcnQgXHUyMTkyJ31cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuXG4gICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3VtbWl0LW5leHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgICB0aGlzLnN1bW1pdFJvdW5kSW5kZXggKz0gMTtcbiAgICAgICAgICB0aGlzLnJlbmRlclN1bW1pdFJvdW5kKCk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN1bW1pdFN1bW1hcnkoKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC5wbGF5UG9saWN5KCk7XG4gICAgdGhpcy5idXMuZW1pdCgndWk6c3VtbWl0Q29tcGxldGVkJywgdGhpcy5zdW1taXRQZW5kaW5nU2NvcmUpO1xuICAgIGNvbnN0IG0gPSB0aGlzLnN0YXRlLm1ldHJpY3M7XG4gICAgY29uc3QgYXZnID0gTWF0aC5yb3VuZCgobS5ob3VzaW5nICsgbS5lZHVjYXRpb24gKyBtLmhlYWx0aCArIG0udHJ1c3QpIC8gNCk7XG5cbiAgICBjb25zdCB2ZXJkaWN0ID1cbiAgICAgIGF2ZyA+PSA4MFxuICAgICAgICA/ICdUaHJpdmluZyBTeXN0ZW1pYyBSZW5ld2FsISBCeSBwYWlyaW5nIGluZGl2aWR1YWwgZW1wYXRoeSB3aXRoIHN0cnVjdHVyYWwgc29sdXRpb25zLCBBbGRlcmJyb29rIHRyYW5zZm9ybWVkIGludG8gYSByZXNpbGllbnQsIGVxdWl0YWJsZSB0b3duLidcbiAgICAgICAgOiBhdmcgPj0gNjBcbiAgICAgICAgICA/ICdTdGVhZHkgQ2l2aWMgUHJvZ3Jlc3MhIFlvdXIgcG9saWNpZXMgZWFzZWQgaW1tZWRpYXRlIHByZXNzdXJlcywgdGhvdWdoIGRlZXBlciBzdHJ1Y3R1cmFsIHJlZm9ybXMgY291bGQgaGVscCBldmVuIG1vcmUgbmVpZ2hib3JzLidcbiAgICAgICAgICA6ICdVbmZpbmlzaGVkIFdvcmshIEluZGl2aWR1YWwgdGlwcyBhbG9uZSBjb3VsZCBub3QgZml4IHRvd24td2lkZSBzdHJ1Y3R1cmFsIGdhcHNcdTIwMTR0cnkgcmVwbGF5aW5nIHRvIHRlc3Qgc3Ryb25nZXIgc3lzdGVtaWMgcG9saWNpZXMuJztcblxuICAgIHRoaXMubW9kYWxUYWcuY2xhc3NOYW1lID0gJ3NjYWxlLXRhZyBtYWNybyc7XG4gICAgdGhpcy5tb2RhbFRhZy50ZXh0Q29udGVudCA9ICdBbGRlcmJyb29rIEZ1dHVyZSBSZXBvcnQnO1xuICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9IGBDb21tdW5pdHkgV2VsbC1CZWluZzogJHthdmd9JWA7XG4gICAgdGhpcy5tb2RhbENvbnRlbnQuaW5uZXJIVE1MID0gYFxuICAgICAgPHAgY2xhc3M9XCJtb2RhbC1sZWFkXCI+JHt2ZXJkaWN0fTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci1ncmlkXCI+XG4gICAgICAgICR7dGhpcy5yZW5kZXJNZXRlcignSG91c2luZyBTdGFiaWxpdHknLCBtLmhvdXNpbmcpfVxuICAgICAgICAke3RoaXMucmVuZGVyTWV0ZXIoJ0VkdWNhdGlvbiBFcXVpdHknLCBtLmVkdWNhdGlvbil9XG4gICAgICAgICR7dGhpcy5yZW5kZXJNZXRlcignQ29tbXVuaXR5IEhlYWx0aCcsIG0uaGVhbHRoKX1cbiAgICAgICAgJHt0aGlzLnJlbmRlck1ldGVyKCdDaXZpYyBUcnVzdCcsIG0udHJ1c3QpfVxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1leGFtcGxlXCI+XG4gICAgICAgIDxzdHJvbmc+U29jaW9sb2dpc3QgVGFrZWF3YXk6PC9zdHJvbmc+IFdoZW5ldmVyIHRob3VzYW5kcyBvZiByZXNpZGVudHMgZmFjZSB0aGUgc2FtZSBzdHJ1Z2dsZSBhdCBvbmNlLCB6b29taW5nIG91dCB3aXRoIHRoZSBTb2Npb2xvZ2ljYWwgSW1hZ2luYXRpb24gcmV2ZWFscyBzdHJ1Y3R1cmFsIHNvbHV0aW9ucyB0aGF0IGxpZnQgdGhlIGVudGlyZSBjb21tdW5pdHkuXG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OmZsZXgtZW5kO2dhcDoxMHB4O2ZsZXgtd3JhcDp3cmFwO1wiPlxuICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXJlcGxheS1hbGxcIiBjbGFzcz1cImJ0biBidG4tc2Vjb25kYXJ5XCI+U3RhcnQgRnJlc2ggUnVuPC9idXR0b24+XG4gICAgICAgIDxidXR0b24gaWQ9XCJidG4ta2VlcC1leHBsb3JpbmdcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiPktlZXAgRXhwbG9yaW5nIEFsZGVyYnJvb2s8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGxheS1hbGwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd1aTpzdGFydE5ldycpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4ta2VlcC1leHBsb3JpbmcnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgb3Blbkdsb3NzYXJ5TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbFRhZy5jbGFzc05hbWUgPSAnc2NhbGUtdGFnIG1hY3JvJztcbiAgICB0aGlzLm1vZGFsVGFnLnRleHRDb250ZW50ID0gJ1BsYWluLUxhbmd1YWdlIEd1aWRlJztcbiAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSAnU29jaW9sb2d5IENvbmNlcHRzIEdsb3NzYXJ5JztcblxuICAgIGxldCBjYXJkcyA9ICcnO1xuICAgIGZvciAoY29uc3QgaWQgb2YgQ09OQ0VQVF9PUkRFUikge1xuICAgICAgY29uc3QgZGVmID0gQ09OQ0VQVFNbaWRdO1xuICAgICAgY2FyZHMgKz0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwib3B0aW9uLWNhcmRcIiBzdHlsZT1cImN1cnNvcjpkZWZhdWx0O1wiPlxuICAgICAgICAgIDxzdHJvbmc+JHtkZWYudGVybX0gPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTJweDtjb2xvcjojMWU3ZjdjO2ZvbnQtd2VpZ2h0OjQwMDtcIj4oJHtkZWYuc2hvcnRUYWd9KTwvc3Bhbj48L3N0cm9uZz5cbiAgICAgICAgICA8c3Bhbj4ke2RlZi5wbGFpbkRlZmluaXRpb259PGJyPjxlbT5FeGFtcGxlOiAke2RlZi5ldmVyeWRheUV4YW1wbGV9PC9lbT48L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz1cIm9wdGlvbi1saXN0XCI+JHtjYXJkc308L2Rpdj5gO1xuICAgIHRoaXMub3Blbk1vZGFsKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1ldGVyKGxhYmVsOiBzdHJpbmcsIHZhbHVlOiBudW1iZXIpOiBzdHJpbmcge1xuICAgIGNvbnN0IHYgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQodmFsdWUpKSk7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci1ib3hcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLWJveC1oZWFkXCI+PHNwYW4+JHtsYWJlbH08L3NwYW4+PHNwYW4+JHt2fSU8L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci10cmFja1wiPjxkaXYgY2xhc3M9XCJtZXRlci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke3Z9JTtcIj48L2Rpdj48L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Nb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnb3BlbicpO1xuICB9XG5cbiAgcHVibGljIGNsb3NlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFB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Q0osT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLE1BQ1QsU0FDRTtBQUFBLE1BQ0YsU0FBUztBQUFBLFFBQ1A7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLGFBQWE7QUFBQSxVQUNiLFNBQ0U7QUFBQSxVQUNGLFFBQVEsRUFBRSxTQUFTLEdBQUcsV0FBVyxHQUFHLFFBQVEsR0FBRyxPQUFPLEdBQUc7QUFBQSxRQUMzRDtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLGFBQWE7QUFBQSxVQUNiLFNBQ0U7QUFBQSxVQUNGLFFBQVEsRUFBRSxTQUFTLEdBQUcsV0FBVyxHQUFHLFFBQVEsR0FBRyxPQUFPLEVBQUU7QUFBQSxRQUMxRDtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLGFBQ0U7QUFBQSxVQUNGLFNBQ0U7QUFBQSxVQUNGLFFBQVEsRUFBRSxTQUFTLEdBQUcsV0FBVyxJQUFJLFFBQVEsR0FBRyxPQUFPLEdBQUc7QUFBQSxRQUM1RDtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLE1BQ1QsU0FDRTtBQUFBLE1BQ0YsU0FBUztBQUFBLFFBQ1A7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLGFBQWE7QUFBQSxVQUNiLFNBQ0U7QUFBQSxVQUNGLFFBQVEsRUFBRSxTQUFTLEdBQUcsV0FBVyxHQUFHLFFBQVEsR0FBRyxPQUFPLEdBQUc7QUFBQSxRQUMzRDtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLGFBQWE7QUFBQSxVQUNiLFNBQ0U7QUFBQSxVQUNGLFFBQVEsRUFBRSxTQUFTLEdBQUcsV0FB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LGNBQU0sTUFBTSxPQUFPLENBQUM7QUFDcEIsWUFBSSxLQUFLO0FBQ1AsZ0JBQU0sT0FBTyxJQUFJLEtBQUssQ0FBQyxLQUFLO0FBQzVCLGNBQUksS0FBSyxJQUFJLElBQUksSUFBSSxNQUFNO0FBQ3pCLHNCQUFVLE1BQU0sT0FBTyxPQUFPLE9BQU8sSUFBSTtBQUFBLFVBQzNDO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxhQUFPLHNCQUFzQixXQUFXO0FBQUEsSUFDMUM7QUFDQSxXQUFPLHNCQUFzQixXQUFXO0FBR3hDLHFCQUFpQixPQUFPLEVBQUUsQ0FBQyxRQUFRLEdBQUcsTUFBTSxJQUFJLEVBQUUsWUFBWSxLQUFNLENBQUM7QUFHckUsV0FBTyxPQUFPO0FBQUEsTUFDWixPQUFPO0FBQUEsUUFDTCxRQUFRO0FBQUEsUUFDUixPQUFPLG9CQUFvQjtBQUFBLFFBQzNCLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxVQUNOLFlBQVksTUFBTTtBQUFBLFVBQ2xCLE1BQU0sTUFBTTtBQUFBLFVBQ1osV0FBVztBQUFBLFVBQ1gsYUFBYTtBQUFBLFVBQ2IsaUJBQWlCO0FBQUEsVUFDakIsY0FBYztBQUFBLFVBQ2QsaUJBQWlCO0FBQUEsUUFDbkI7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLG9CQUFVLGVBQWUsRUFBRTtBQUFBLFFBQzdCO0FBQ0EseUJBQWlCO0FBQUEsTUFDbkI7QUFBQSxNQUNBLFFBQVE7QUFDTixpQkFBUztBQUNULGFBQUssTUFBTSxNQUFNLFdBQVc7QUFBQSxNQUM5QjtBQUFBLE1BQ0EsU0FBUztBQUNQLGlCQUFTO0FBQ1QsYUFBSyxNQUFNLE9BQU8sV0FBVztBQUFBLE1BQy9CO0FBQUEsTUFDQSxRQUFRLE9BQWU7QUFDckIsa0JBQVUsT0FBTyxLQUFLO0FBQUEsTUFDeEI7QUFBQSxNQUNBLFdBQVcsSUFBWTtBQUNyQixtQkFBVyxFQUFFO0FBQUEsTUFDZjtBQUFBLE1BQ0EsZ0JBQWdCO0FBQ2QsWUFBSSxtQkFBbUI7QUFBQSxNQUN6QjtBQUFBLE1BQ0EsYUFBYTtBQUNYLFlBQUksZ0JBQWdCO0FBQUEsTUFDdEI7QUFBQSxJQUNGO0FBRUEscUJBQWlCO0FBQUEsRUFDbkI7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
