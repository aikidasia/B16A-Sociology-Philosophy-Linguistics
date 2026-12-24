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

  // src/data.ts
  var SIGNATURE_GOAL = 1e3;
  var TOTAL_QUARTERS = 20;
  var CAMPAIGNS = {
    clean_air: {
      id: "clean_air",
      title: "Clean-Air Transit Reform",
      billName: "Zero-Emission Bus & Safe Corridors Act",
      badge: "Environment & Health",
      summary: "Turn neighborhood complaints about diesel bus fumes into a binding 5-year Clean-Air City Ordinance.",
      realWorldContext: "Real city transit reforms start when parents, commuters, and youth document air quality, gather ballot signatures, and testify at City Council hearings.",
      groups: [
        { id: "parents", name: "Neighborhood Parents", shortName: "Parents", role: "School-zone air safety" },
        { id: "riders", name: "Transit Riders Union", shortName: "Riders", role: "Reliable electric buses" },
        { id: "teachers", name: "Local Teachers Guild", shortName: "Teachers", role: "Student asthma reduction" },
        { id: "youth", name: "Youth Climate Advocates", shortName: "Youth", role: "Community outreach & posters" }
      ],
      councilMembers: [
        { name: "Councilor Alvarez", district: "Northside", focus: "Family Health" },
        { name: "Councilor Chen", district: "Central Hub", focus: "Transit Budgets" },
        { name: "Councilor Okafor", district: "East River", focus: "Neighborhood Equity" },
        { name: "Councilor Bennett", district: "West Hills", focus: "Fiscal Caution" },
        { name: "Councilor Patel", district: "South Park", focus: "Youth & Schools" }
      ]
    },
    library: {
      id: "library",
      title: "Public Library Funding Reform",
      billName: "Open Branches & Evening Access Charter",
      badge: "Education & Access",
      summary: "Reverse branch closures and win dedicated city funding for neighborhood libraries and student study rooms.",
      realWorldContext: "Public library charters are often won through neighborhood petitions, cross-generational coalitions, and packed budget hearings at City Hall.",
      groups: [
        { id: "students", name: "Student Readers Council", shortName: "Students", role: "After-school study access" },
        { id: "teachers", name: "Local Teachers Guild", shortName: "Teachers", role: "Literacy & research tools" },
        { id: "seniors", name: "Senior Patrons Circle", shortName: "Seniors", role: "Civic hub & internet access" },
        { id: "parents", name: "Neighborhood Parents", shortName: "Parents", role: "Weekend story hours" }
      ],
      councilMembers: [
        { name: "Councilor Brooks", district: "Old Town", focus: "Civic Heritage" },
        { name: "Councilor Kim", district: "Midtown", focus: "School Partnerships" },
        { name: "Councilor Rivera", district: "Harbor Ward", focus: "Senior Services" },
        { name: "Councilor Grant", district: "Hillcrest", focus: "Tax Oversight" },
        { name: "Councilor Morales", district: "Oakwood", focus: "Community Centers" }
      ]
    }
  };
  var STRATEGY_DECK = [
    {
      id: "volunteer_drive",
      title: "Grassroots Volunteer Drive",
      category: "grassroots",
      cost: 1,
      signatures: 110,
      momentum: 8,
      icon: "assets/sprites/icon_grassroots.png",
      summary: "Recruit neighborhood block captains to knock on doors and share why the reform matters.",
      realWorldTool: "Door-to-door canvassing & sign-up clipboards",
      realWorldDetail: "Grassroots organizers map neighborhoods by block so volunteers talk face-to-face with neighbors."
    },
    {
      id: "legal_petition",
      title: "Verified Ballot Petition",
      category: "petition",
      cost: 2,
      signatures: 210,
      momentum: 4,
      icon: "assets/sprites/icon_petition.png",
      summary: "Set up weekend signature tables outside markets and transit stops to collect verified voter names.",
      realWorldTool: "Official municipal petition sheets",
      realWorldDetail: "City clerks verify registered addresses on petition sheets before placing an item on the Council agenda."
    },
    {
      id: "coalition_bridge",
      title: "Build Coalition Bridge",
      category: "coalition",
      cost: 2,
      signatures: 70,
      momentum: 10,
      buildsBridge: true,
      icon: "assets/sprites/icon_coalition.png",
      summary: "Unite a new community group into your movement. Multiplies all future signatures (+25%) and earns Council backing!",
      realWorldTool: "Shared Coalition Agreement & joint flyer",
      realWorldDetail: "Coalitions connect groups with different daily concerns around one clear, shared policy demand."
    },
    {
      id: "public_workshop",
      title: "Public-Education Workshop",
      category: "education",
      cost: 1,
      signatures: 75,
      momentum: 14,
      icon: "assets/sprites/icon_grassroots.png",
      summary: "Host a family-friendly community teach-in explaining the facts, budget, and benefits of reform.",
      realWorldTool: "Plain-language fact sheet & Q&A night",
      realWorldDetail: "Clear public education helps everyday residents understand policy and resist misinformation."
    },
    {
      id: "town_hall",
      title: "Town Hall Listening Session",
      category: "education",
      cost: 2,
      signatures: 145,
      momentum: 16,
      icon: "assets/sprites/icon_petition.png",
      summary: "Invite neighbors to share personal stories and co-write the final policy proposal.",
      realWorldTool: "Public comment sign-in & community agenda",
      realWorldDetail: "Listening sessions turn scattered complaints into concrete, practical solutions lawmakers can vote on."
    },
    {
      id: "youth_posters",
      title: "Neighborhood Poster Blitz",
      category: "grassroots",
      cost: 1,
      signatures: 95,
      momentum: 10,
      icon: "assets/sprites/icon_grassroots.png",
      summary: "Students and local artists design bold window posters for shops, libraries, and bus shelters.",
      realWorldTool: "Community bulletin boards & visual flyers",
      realWorldDetail: "Memorable visual posters make a local civic issue recognizable across the whole city."
    },
    {
      id: "policy_brief",
      title: "Independent Policy Brief",
      category: "petition",
      cost: 2,
      signatures: 175,
      momentum: 9,
      icon: "assets/sprites/icon_petition.png",
      summary: "Publish a short, transparent cost-and-benefit report answering City Council budget questions.",
      realWorldTool: "One-page municipal budget analysis",
      realWorldDetail: "Lawmakers rely on clear fiscal summaries to see how a reform can be funded responsibly."
    },
    {
      id: "bridge_summit",
      title: "Cross-Neighborhood Summit",
      category: "coalition",
      cost: 2,
      signatures: 90,
      momentum: 12,
      buildsBridge: true,
      icon: "assets/sprites/icon_coalition.png",
      summary: "Bring two neighborhoods together to coordinate outreach and forge a new Coalition Bridge.",
      realWorldTool: "Joint neighborhood steering committee",
      realWorldDetail: "When multiple districts speak together, city officials see broad, citywide support."
    }
  ];
  var ROADBLOCK_EVENTS = [
    {
      id: "hostile_ordinance",
      title: "Hostile City Ordinance",
      type: "City Ordinance Roadblock",
      description: "A sudden municipal ordinance restricts petition tables within 100 feet of public transit stops and plazas.",
      realWorldExplanation: "A city ordinance is a local law passed by a city council. Civic groups often respond through legal appeals or moving outreach to permitted public venues.",
      choices: [
        {
          id: "legal_appeal",
          title: "File Legal Appeal & Relocate Tables",
          cost: 2,
          momentumDelta: 6,
          signaturesDelta: 45,
          description: "Spend 2 TP to challenge the unfair rule and partner with local shops for petition tables.",
          outcomeText: "Your calm legal pivot kept signatures flowing and impressed local reporters!"
        },
        {
          id: "absorb_ordinance",
          title: "Pause Tabling Until Clarified",
          cost: 0,
          momentumDelta: -18,
          signaturesDelta: 0,
          description: "Spend 0 TP. Avoid conflict for now, but lose 18% Momentum as outreach slows.",
          outcomeText: "Outreach stalled for the quarter while volunteers waited for new rules."
        }
      ]
    },
    {
      id: "permit_delay",
      title: "City Hall Permit Delay",
      type: "Administrative Hurdle",
      description: "Officials unexpectedly delay your park rally permit by six weeks, threatening to deflate volunteer energy.",
      realWorldExplanation: "Movements often face slow paperwork or scheduling delays. Disciplined nonviolent strategists pivot to decentralized neighborhood actions so momentum never stops.",
      choices: [
        {
          id: "counter_rally",
          title: "Nonviolent Porch & Sidewalk Vigils",
          cost: 1,
          momentumDelta: 10,
          signaturesDelta: 35,
          description: "Spend 1 TP to pivot to small, permit-free neighborhood listening circles.",
          outcomeText: "Neighbors gathered peacefully on porches across the city, boosting Momentum!"
        },
        {
          id: "wait_permit",
          title: "Wait for the Paperwork",
          cost: 0,
          momentumDelta: -15,
          signaturesDelta: 0,
          description: "Spend 0 TP. Wait quietly, losing 15% Momentum.",
          outcomeText: "Several volunteers drifted away during the long delay."
        }
      ]
    },
    {
      id: "media_misinfo",
      title: "Misleading Op-Ed Campaign",
      type: "Public Information Hurdle",
      description: "An anonymous flyer claims your reform will double local fees and shut down neighborhood services.",
      realWorldExplanation: "When public debates heat up, misleading claims can confuse voters. Fact-based community sheets with transparent numbers rebuild public trust.",
      choices: [
        {
          id: "fact_sheet",
          title: "Launch Plain-Language Fact-Sheet Blitz",
          cost: 2,
          momentumDelta: 8,
          signaturesDelta: 65,
          description: "Spend 2 TP to distribute clear, verified budget facts to every neighborhood.",
          outcomeText: "Clear facts won back undecided families and brought in new signatures!"
        },
        {
          id: "ignore_misinfo",
          title: "Ignore the Rumors",
          cost: 0,
          momentumDelta: -20,
          signaturesDelta: -30,
          description: "Spend 0 TP. Save points, but confusion costs 20% Momentum and 30 Signatures.",
          outcomeText: "Unanswered rumors made several residents hesitate to sign."
        }
      ]
    },
    {
      id: "signature_audit",
      title: "Strict Ballot Signature Audit",
      type: "Legal Verification Roadblock",
      description: "The City Clerk announces a strict line-by-line review of all petition addresses and dates.",
      realWorldExplanation: "In real ballot initiatives, clerks reject incomplete lines. Organizers train volunteers to double-check every signature sheet before submission.",
      choices: [
        {
          id: "verify_team",
          title: "Organize Volunteer Verification Night",
          cost: 1,
          momentumDelta: 6,
          signaturesDelta: 50,
          description: "Spend 1 TP to review sheets cleanly and collect fresh backup signatures.",
          outcomeText: "Your verification team passed the audit with flying colors!"
        },
        {
          id: "submit_unchecked",
          title: "Submit Sheets Without Review",
          cost: 0,
          momentumDelta: -12,
          signaturesDelta: -70,
          description: "Spend 0 TP. Several incomplete pages are disqualified (-70 Signatures, -12% Momentum).",
          outcomeText: "Dozens of messy lines were rejected during the clerk review."
        }
      ]
    },
    {
      id: "budget_freeze",
      title: "Committee Agenda Bottleneck",
      type: "Legislative Roadblock",
      description: "A council committee votes to postpone public discussion of new reforms until next fiscal year.",
      realWorldExplanation: "Bills often stall in committee. Attending open public-comment hours and bringing coalition partners keeps the proposal on the official calendar.",
      choices: [
        {
          id: "public_comment",
          title: "Pack the Open Public-Comment Hour",
          cost: 2,
          momentumDelta: 12,
          signaturesDelta: 60,
          description: "Spend 2 TP to coordinate 2-minute respectful testimonies from every district.",
          outcomeText: "Dozens of calm, prepared citizens persuaded the committee to restore the hearing!"
        },
        {
          id: "wait_committee",
          title: "Accept the Postponement",
          cost: 0,
          momentumDelta: -18,
          signaturesDelta: 0,
          description: "Spend 0 TP. Momentum drops by 18% while the bill sits on a shelf.",
          outcomeText: "Supporters grew frustrated waiting for the committee to act."
        }
      ]
    }
  ];
  var CONCEPT_EXPLAINERS = {
    coalition_bridge: {
      id: "coalition_bridge",
      kicker: "New Concept \xB7 Coalition Building",
      title: "You Built Your First Coalition Bridge!",
      body: "A coalition connects different community groups\u2014like parents, teachers, riders, and students\u2014around one shared goal. Every bridge you build multiplies your future Ballot Signatures by +25% and earns you stronger backing at City Council!",
      realWorldConnection: "Historic civic movements rarely succeed alone. When neighborhoods link arms, lawmakers see that reform helps the entire city.",
      icon: "assets/sprites/icon_coalition.png"
    },
    roadblock_intro: {
      id: "roadblock_intro",
      kicker: "New Concept \xB7 Tactical Pivot",
      title: "A Legal Roadblock Has Struck!",
      body: "Real civic movements face unexpected hurdles like permit delays, restrictive city ordinances, or rumors. Spend Tactical Points (TP) to pivot peacefully and protect your Momentum!",
      realWorldConnection: 'Sociologists call this "strategic adaptation"\u2014using disciplined, nonviolent planning to turn setbacks into renewed public support.',
      icon: "assets/sprites/icon_roadblock.png"
    },
    vote_ready: {
      id: "vote_ready",
      kicker: "Milestone Reached \xB7 Ballot Threshold",
      title: "1,000 Verified Signatures Collected!",
      body: 'You have enough public support to trigger the official City Council Legislative Vote! Click "Call Legislative Vote" whenever you feel ready\u2014or spend a quarter building one more Coalition Bridge to lock in extra Council votes.',
      realWorldConnection: "Once a civic petition passes its verified signature threshold, the City Council must place the reform on the public hearing docket.",
      icon: "assets/sprites/civic_emblem.png"
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Coalition",
      category: "Organizing",
      definition: "A partnership between different community groups who team up to support one shared public goal.",
      example: "Example: Parents, teachers, and bus riders uniting for cleaner school-zone air."
    },
    {
      term: "City Ordinance",
      category: "Local Law",
      definition: "An official local law passed by a city council that sets rules for neighborhoods, transit, parks, or funding.",
      example: "Example: A city ordinance setting clean-air standards for municipal buses."
    },
    {
      term: "Legal Petition",
      category: "Civic Tool",
      definition: "A formal written request signed by residents asking lawmakers to vote on a specific reform or policy.",
      example: "Example: Collecting 1,000 verified resident signatures to trigger a City Council hearing."
    },
    {
      term: "Nonviolent Strategy",
      category: "Strategy",
      definition: "Disciplined, peaceful methods\u2014like workshops, petitions, vigils, and public testimony\u2014used to persuade communities and win lasting reform.",
      example: "Example: Hosting peaceful sidewalk listening circles when a park permit is delayed."
    },
    {
      term: "Resource Mobilization",
      category: "Sociology",
      definition: "How a civic movement gathers and organizes time, volunteers, information, and alliances to turn everyday concerns into action.",
      example: "Example: Managing Tactical Points and volunteers across a 5-year timeline."
    },
    {
      term: "Grassroots Organizing",
      category: "Organizing",
      definition: "Building a movement from the ground up through everyday neighbors rather than big institutions.",
      example: "Example: Block captains knocking on doors to invite neighbors to a town hall."
    },
    {
      term: "Public Comment",
      category: "Local Law",
      definition: "Scheduled time at a City Council or school board meeting where any resident can speak directly to elected officials.",
      example: "Example: A student sharing a 2-minute speech on why evening library hours help with homework."
    },
    {
      term: "Tactical Pivot",
      category: "Strategy",
      definition: "Quickly adjusting your campaign plan when a legal hurdle or setback appears so your movement keeps its energy.",
      example: "Example: Moving petition tables to friendly local storefronts after a plaza rule changes."
    }
  ];
  var TUTORIAL_STEPS = [
    {
      step: 1,
      label: "Step 1 of 4 \xB7 Your 5-Year Mission",
      text: "Welcome, Civic Strategist! Guide your movement across 5 years (20 quarters). Gather 1,000 Ballot Signatures and pass the City Council Vote before Year 5 ends."
    },
    {
      step: 2,
      label: "Step 2 of 4 \xB7 Track Your Resources",
      text: "Watch the top bar: Tactical Points (TP) pay for cards, Momentum keeps the movement alive (never let it hit 0%), and Coalition Bridges multiply your signatures by +25% each!"
    },
    {
      step: 3,
      label: "Step 3 of 4 \xB7 Play Your First Strategy Card",
      text: "Try it now! Click any highlighted Strategy Card below to mobilize neighbors and stamp Year 1 \xB7 Q1 on your timeline."
    },
    {
      step: 4,
      label: "Step 4 of 4 \xB7 Advance & Pivot",
      text: 'Great work! Play another card if you have TP left, or click "Advance Quarter" to refresh TP and draw new cards. Keep 1\u20132 TP ready when Legal Roadblocks strike!'
    }
  ];
  var TESTIMONY_OPTIONS = [
    {
      id: "personal_stories",
      title: "Share Community Stories",
      description: "Invite families and students to speak from the heart about how this reform improves daily life.",
      bonusAyes: 1,
      realWorld: "Personal stories help lawmakers understand the human impact behind policy statistics."
    },
    {
      id: "budget_data",
      title: "Present Transparent Cost-Benefit Data",
      description: "Walk the Council through your verified budget brief showing long-term savings for the city.",
      bonusAyes: 1,
      realWorld: "Clear fiscal data reassures cautious council members that a reform is practical."
    },
    {
      id: "coalition_statement",
      title: "Deliver Joint Coalition Statement",
      description: "Leaders from every connected community group stand together at the podium to read one unified demand.",
      bonusAyes: 2,
      requiresBridges: 2,
      realWorld: "A broad coalition speaking with one voice is one of the strongest signals in local democracy."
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
  var CivicAudioController = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "bridges_to_reform_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async unlockAndStartBgm() {
      await this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load({
          bgm: "assets/audio/bgm_civic_march.mp3"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 900 });
      }
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    playTone(freq, duration, type = "triangle", volume = 0.22, delay = 0, slideTo) {
      const ctx = this.manager.context;
      const out = this.manager.sfxGain;
      if (!ctx || !out || this.manager.isMuted()) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    playClick() {
      this.playTone(520, 0.06, "triangle", 0.14, 0, 640);
    }
    playCard() {
      this.playTone(330, 0.12, "triangle", 0.2, 0);
      this.playTone(440, 0.14, "triangle", 0.18, 0.05);
      this.playTone(554.37, 0.18, "sine", 0.16, 0.1);
    }
    playBridgeBuilt() {
      const notes = [293.66, 440, 587.33, 739.99];
      notes.forEach((f, i) => {
        this.playTone(f, 0.26, "triangle", 0.22, i * 0.07);
      });
    }
    playAdvanceQuarter() {
      this.playTone(261.63, 0.11, "sine", 0.18, 0);
      this.playTone(392, 0.16, "triangle", 0.2, 0.07);
    }
    playRoadblockAlert() {
      this.playTone(130, 0.18, "sawtooth", 0.2, 0, 72);
      this.playTone(233.08, 0.22, "triangle", 0.2, 0.12);
      this.playTone(207.65, 0.3, "triangle", 0.22, 0.26);
    }
    playPivotSuccess() {
      this.playTone(349.23, 0.14, "triangle", 0.2, 0);
      this.playTone(440, 0.16, "triangle", 0.2, 0.06);
      this.playTone(523.25, 0.24, "sine", 0.22, 0.12);
    }
    playVictoryFanfare() {
      const chord = [261.63, 329.63, 392, 523.25, 659.25];
      chord.forEach((f, i) => {
        this.playTone(f, 0.45, "triangle", 0.2, i * 0.08);
      });
    }
    playDefeatCadence() {
      this.playTone(329.63, 0.25, "sine", 0.18, 0);
      this.playTone(293.66, 0.25, "sine", 0.18, 0.18);
      this.playTone(246.94, 0.4, "triangle", 0.2, 0.36);
    }
  };
  var civicAudio = new CivicAudioController();

  // src/engine.ts
  var DEFAULT_PROFILE = {
    bestScore: 0,
    victories: 0,
    completedCampaigns: [],
    tutorialCompleted: false
  };
  var STORAGE_KEY = "bridges_to_reform_profile_v1";
  var ROADBLOCK_QUARTERS = [2, 5, 8, 11, 14];
  var CivicGameEngine = class extends eventemitter3_default {
    state;
    profile = { ...DEFAULT_PROFILE };
    callouts = [];
    nextInstanceId = 1;
    nextCalloutId = 1;
    deckCursor = 0;
    roadblockCursor = 0;
    paused = false;
    constructor() {
      super();
      this.state = this.createInitialState("clean_air", "title");
      void this.hydrateProfile();
    }
    async hydrateProfile() {
      try {
        const loaded = await loadState(STORAGE_KEY, DEFAULT_PROFILE);
        if (loaded && typeof loaded === "object") {
          this.profile = {
            ...DEFAULT_PROFILE,
            ...loaded,
            bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
            victories: Number.isFinite(loaded.victories) ? loaded.victories : 0,
            completedCampaigns: Array.isArray(loaded.completedCampaigns) ? loaded.completedCampaigns : [],
            tutorialCompleted: Boolean(loaded.tutorialCompleted)
          };
          this.emit("stateChanged", this.state);
        }
      } catch {
      }
    }
    async persistProfile() {
      try {
        await saveState(STORAGE_KEY, this.profile);
      } catch {
      }
    }
    createInitialState(campaignId, screen) {
      const campaign = CAMPAIGNS[campaignId];
      const history = Array.from({ length: TOTAL_QUARTERS }, (_, idx) => ({
        index: idx,
        year: Math.floor(idx / 4) + 1,
        quarter: idx % 4 + 1,
        cardsPlayed: [],
        bannerColor: "#1b3049"
      }));
      return {
        screen,
        campaignId,
        quarterIndex: 0,
        year: 1,
        quarter: 1,
        tp: 3,
        maxTp: 5,
        momentum: 55,
        signatures: 0,
        signatureGoal: SIGNATURE_GOAL,
        groups: campaign.groups.map((g) => ({ ...g, connected: false })),
        bridgesCount: 0,
        hand: [],
        history,
        activeRoadblock: null,
        pendingExplainer: null,
        seenExplainers: [],
        tutorialStep: 0,
        hearing: {
          active: false,
          phase: "testimony",
          seats: [],
          ayes: 0
        },
        lastLog: `Year 1 \xB7 Q1: Begin organizing for the ${campaign.billName}.`,
        score: 0,
        victory: false,
        endReason: "",
        roadblocksOvercome: 0,
        cardsPlayedTotal: 0,
        selectedQuarterInspect: null
      };
    }
    selectCampaign(campaignId) {
      this.state.campaignId = campaignId;
      const campaign = CAMPAIGNS[campaignId];
      this.state.groups = campaign.groups.map((g) => ({ ...g, connected: false }));
      civicAudio.playClick();
      this.emit("stateChanged", this.state);
    }
    startNewCampaign(campaignId, forceTutorial = false) {
      const chosen = campaignId ?? this.state.campaignId;
      this.deckCursor = 0;
      this.roadblockCursor = 0;
      this.callouts = [];
      this.state = this.createInitialState(chosen, "playing");
      this.state.hand = [
        this.makeCardInstance(STRATEGY_DECK[0]),
        // Volunteer Drive (1 TP)
        this.makeCardInstance(STRATEGY_DECK[2]),
        // Build Coalition Bridge (2 TP)
        this.makeCardInstance(STRATEGY_DECK[1])
        // Verified Ballot Petition (2 TP)
      ];
      this.deckCursor = 3;
      if (forceTutorial || !this.profile.tutorialCompleted) {
        this.state.tutorialStep = 1;
      }
      void civicAudio.unlockAndStartBgm();
      civicAudio.playAdvanceQuarter();
      this.emit("stateChanged", this.state);
    }
    returnToTitle() {
      this.state = this.createInitialState(this.state.campaignId, "title");
      civicAudio.playClick();
      this.emit("stateChanged", this.state);
    }
    restartTutorial() {
      this.state.tutorialStep = 1;
      civicAudio.playClick();
      this.emit("stateChanged", this.state);
    }
    advanceTutorial() {
      if (this.state.tutorialStep <= 0) return;
      civicAudio.playClick();
      if (this.state.tutorialStep >= 4) {
        this.completeTutorial();
      } else {
        this.state.tutorialStep += 1;
        this.emit("stateChanged", this.state);
      }
    }
    skipTutorial() {
      civicAudio.playClick();
      this.completeTutorial();
    }
    completeTutorial() {
      this.state.tutorialStep = 0;
      if (!this.profile.tutorialCompleted) {
        this.profile.tutorialCompleted = true;
        void this.persistProfile();
      }
      this.emit("stateChanged", this.state);
    }
    makeCardInstance(def) {
      return {
        ...def,
        instanceId: `card_${this.nextInstanceId++}`,
        playedThisTurn: false
      };
    }
    drawHand() {
      const hand = [];
      const available = STRATEGY_DECK.filter(
        (c) => !c.buildsBridge || this.state.bridgesCount < this.state.groups.length
      );
      for (let i = 0; i < 3; i++) {
        const def = available[(this.deckCursor + i) % available.length];
        hand.push(this.makeCardInstance(def));
      }
      this.deckCursor = (this.deckCursor + 3) % available.length;
      return hand;
    }
    getSignatureMultiplier() {
      const bridgeMult = 1 + this.state.bridgesCount * 0.25;
      const momentumBonus = this.state.momentum >= 70 ? 0.15 : 0;
      return bridgeMult + momentumBonus;
    }
    playCard(instanceId) {
      if (this.state.screen !== "playing" || this.state.activeRoadblock || this.state.hearing.active) {
        return false;
      }
      const card = this.state.hand.find((c) => c.instanceId === instanceId);
      if (!card || card.playedThisTurn || this.state.tp < card.cost) {
        return false;
      }
      void civicAudio.unlockAndStartBgm();
      this.state.tp -= card.cost;
      card.playedThisTurn = true;
      this.state.cardsPlayedTotal += 1;
      const sigGain = Math.round(card.signatures * this.getSignatureMultiplier());
      this.state.signatures += sigGain;
      this.state.momentum = Math.max(0, Math.min(100, this.state.momentum + card.momentum));
      let bridgeBuilt = false;
      let connectedGroupName = "";
      if (card.buildsBridge) {
        const nextGroup = this.state.groups.find((g) => !g.connected);
        if (nextGroup) {
          nextGroup.connected = true;
          this.state.bridgesCount = this.state.groups.filter((g) => g.connected).length;
          bridgeBuilt = true;
          connectedGroupName = nextGroup.name;
        }
      }
      const qRec = this.state.history[this.state.quarterIndex];
      qRec.cardsPlayed.push(card.title);
      const colorMap = {
        grassroots: "#c44933",
        petition: "#1b3049",
        coalition: "#2d6a4f",
        education: "#d9a234"
      };
      const bannerColor = colorMap[card.category] ?? "#1b3049";
      qRec.bannerColor = bannerColor;
      this.addCallout(`+${sigGain} Signatures`, "#2d6a4f", this.state.quarterIndex);
      if (card.momentum > 0) {
        this.addCallout(`+${card.momentum}% Momentum`, "#b87d14", this.state.quarterIndex);
      }
      if (bridgeBuilt) {
        this.addCallout(`Bridge: ${connectedGroupName}!`, "#1b3049", this.state.quarterIndex);
        civicAudio.playBridgeBuilt();
      } else {
        civicAudio.playCard();
      }
      this.state.lastLog = bridgeBuilt ? `Played ${card.title}: +${sigGain} signatures & forged a Coalition Bridge with ${connectedGroupName}!` : `Played ${card.title}: +${sigGain} signatures, +${card.momentum}% Momentum.`;
      if (this.state.tutorialStep === 3) {
        this.state.tutorialStep = 4;
      }
      if (bridgeBuilt && !this.state.seenExplainers.includes("coalition_bridge")) {
        this.triggerExplainer("coalition_bridge");
      } else if (this.state.signatures >= this.state.signatureGoal && !this.state.seenExplainers.includes("vote_ready")) {
        this.triggerExplainer("vote_ready");
      }
      this.updateScore();
      this.emit("cardPlayedFX", {
        quarterIndex: this.state.quarterIndex,
        color: bannerColor,
        bridgeBuilt
      });
      this.emit("stateChanged", this.state);
      return true;
    }
    advanceQuarter() {
      if (this.state.screen !== "playing" || this.state.activeRoadblock || this.state.hearing.active) {
        return;
      }
      void civicAudio.unlockAndStartBgm();
      if (this.state.tutorialStep === 4) {
        this.completeTutorial();
      }
      if (this.state.quarterIndex >= TOTAL_QUARTERS - 1) {
        if (this.state.signatures >= this.state.signatureGoal) {
          this.openLegislativeHearing();
        } else {
          this.finishGame(
            false,
            "Year 5 ended before the movement reached 1,000 verified Ballot Signatures."
          );
        }
        return;
      }
      this.state.quarterIndex += 1;
      this.state.year = Math.floor(this.state.quarterIndex / 4) + 1;
      this.state.quarter = this.state.quarterIndex % 4 + 1;
      const decay = this.state.bridgesCount >= 3 ? 2 : 4;
      this.state.momentum = Math.max(0, this.state.momentum - decay);
      if (this.state.momentum <= 0) {
        this.finishGame(false, "Movement Momentum dropped to 0% and grassroots outreach stalled.");
        return;
      }
      const tpGain = 3 + (this.state.bridgesCount >= 3 ? 1 : 0);
      this.state.tp = Math.min(this.state.maxTp, Math.min(this.state.tp, 1) + tpGain);
      this.state.hand = this.drawHand();
      if (ROADBLOCK_QUARTERS.includes(this.state.quarterIndex)) {
        const event = ROADBLOCK_EVENTS[this.roadblockCursor % ROADBLOCK_EVENTS.length];
        this.roadblockCursor += 1;
        this.state.activeRoadblock = event;
        this.state.history[this.state.quarterIndex].roadblockTitle = event.title;
        this.state.lastLog = `Year ${this.state.year} \xB7 Q${this.state.quarter}: Alert \u2014 ${event.title}!`;
        civicAudio.playRoadblockAlert();
        if (!this.state.seenExplainers.includes("roadblock_intro")) {
          this.triggerExplainer("roadblock_intro");
        }
        this.emit("roadblockFX", { quarterIndex: this.state.quarterIndex });
      } else {
        this.state.lastLog = `Year ${this.state.year} \xB7 Q${this.state.quarter}: Refreshed to ${this.state.tp} Tactical Points.`;
        civicAudio.playAdvanceQuarter();
      }
      this.updateScore();
      this.emit("stateChanged", this.state);
    }
    resolveRoadblock(choiceId) {
      const rb = this.state.activeRoadblock;
      if (!rb) return false;
      const choice = rb.choices.find((c) => c.id === choiceId);
      if (!choice || this.state.tp < choice.cost) return false;
      this.state.tp -= choice.cost;
      this.state.momentum = Math.max(0, Math.min(100, this.state.momentum + choice.momentumDelta));
      this.state.signatures = Math.max(0, this.state.signatures + choice.signaturesDelta);
      const qRec = this.state.history[this.state.quarterIndex];
      qRec.roadblockResolved = choice.cost > 0;
      if (choice.cost > 0) {
        this.state.roadblocksOvercome += 1;
        qRec.bannerColor = "#2d6a4f";
        civicAudio.playPivotSuccess();
        this.addCallout("Pivot Succeeded!", "#2d6a4f", this.state.quarterIndex);
      } else {
        qRec.bannerColor = "#c44933";
        civicAudio.playDefeatCadence();
        this.addCallout(`${choice.momentumDelta}% Momentum`, "#c44933", this.state.quarterIndex);
      }
      this.state.lastLog = choice.outcomeText;
      this.state.activeRoadblock = null;
      if (this.state.momentum <= 0) {
        this.finishGame(false, "The setback drained your remaining Momentum to 0%.");
        return true;
      }
      if (this.state.signatures >= this.state.signatureGoal && !this.state.seenExplainers.includes("vote_ready")) {
        this.triggerExplainer("vote_ready");
      }
      this.updateScore();
      this.emit("stateChanged", this.state);
      return true;
    }
    openLegislativeHearing() {
      if (this.state.screen !== "playing" || this.state.signatures < this.state.signatureGoal) {
        return;
      }
      const campaign = CAMPAIGNS[this.state.campaignId];
      this.state.hearing = {
        active: true,
        phase: "testimony",
        seats: campaign.councilMembers.map((m) => ({
          name: m.name,
          district: m.district,
          vote: "pending",
          reason: `Focus: ${m.focus}`
        })),
        ayes: 0
      };
      civicAudio.playAdvanceQuarter();
      this.emit("stateChanged", this.state);
    }
    submitTestimony(testimonyId) {
      if (!this.state.hearing.active || this.state.hearing.phase !== "testimony") return;
      const option = TESTIMONY_OPTIONS.find((t) => t.id === testimonyId);
      if (!option) return;
      if (option.requiresBridges && this.state.bridgesCount < option.requiresBridges) return;
      let totalAyes = 1;
      if (this.state.bridgesCount >= 1) totalAyes += 1;
      if (this.state.bridgesCount >= 3) totalAyes += 1;
      if (this.state.momentum >= 65) totalAyes += 1;
      totalAyes += option.bonusAyes - 1;
      if (option.id === "coalition_statement") totalAyes += 1;
      totalAyes = Math.max(1, Math.min(5, totalAyes));
      const seats = this.state.hearing.seats.map((seat, idx) => {
        const aye = idx < totalAyes;
        return {
          ...seat,
          vote: aye ? "aye" : "nay",
          reason: aye ? idx < this.state.bridgesCount ? "Persuaded by your Coalition Bridge!" : "Moved by public testimony & ballot support." : "Wanted broader coalition or higher momentum."
        };
      });
      const passed = totalAyes >= 3;
      this.state.hearing = {
        active: true,
        phase: "result",
        seats,
        chosenTestimony: option.title,
        passed,
        ayes: totalAyes
      };
      if (passed) {
        civicAudio.playVictoryFanfare();
        this.emit("victoryFX");
      } else {
        civicAudio.playDefeatCadence();
      }
      this.emit("stateChanged", this.state);
    }
    finalizeHearing() {
      if (!this.state.hearing.active || this.state.hearing.phase !== "result") return;
      const passed = Boolean(this.state.hearing.passed);
      const ayes = this.state.hearing.ayes;
      this.state.hearing.active = false;
      if (passed) {
        const campaign = CAMPAIGNS[this.state.campaignId];
        this.finishGame(
          true,
          `The City Council passed the ${campaign.billName} by a ${ayes}\u2013${5 - ayes} vote in Year ${this.state.year}, Quarter ${this.state.quarter}!`
        );
      } else {
        if (this.state.quarterIndex < TOTAL_QUARTERS - 1) {
          this.state.momentum = Math.max(15, this.state.momentum - 12);
          this.state.lastLog = `The vote fell short (${ayes}\u2013${5 - ayes}). Build more Coalition Bridges and try again before Year 5 ends!`;
          this.emit("stateChanged", this.state);
        } else {
          this.finishGame(
            false,
            `The final Year 5 vote fell short (${ayes}\u2013${5 - ayes}). Building more Coalition Bridges strengthens Council support.`
          );
        }
      }
    }
    finishGame(victory, reason) {
      this.state.screen = "gameover";
      this.state.victory = victory;
      this.state.endReason = reason;
      this.updateScore();
      if (victory) {
        this.profile.victories += 1;
        if (!this.profile.completedCampaigns.includes(this.state.campaignId)) {
          this.profile.completedCampaigns.push(this.state.campaignId);
        }
        civicAudio.playVictoryFanfare();
      } else {
        civicAudio.playDefeatCadence();
      }
      if (this.state.score > this.profile.bestScore) {
        this.profile.bestScore = this.state.score;
      }
      void this.persistProfile();
      this.emit("stateChanged", this.state);
    }
    updateScore() {
      const quartersSaved = Math.max(0, TOTAL_QUARTERS - 1 - this.state.quarterIndex);
      const victoryBonus = this.state.victory ? 1e3 + quartersSaved * 60 : 0;
      this.state.score = this.state.signatures + this.state.bridgesCount * 250 + this.state.roadblocksOvercome * 150 + this.state.momentum * 5 + victoryBonus;
    }
    triggerExplainer(id) {
      const exp = CONCEPT_EXPLAINERS[id];
      if (!exp) return;
      this.state.seenExplainers.push(id);
      this.state.pendingExplainer = exp;
    }
    dismissExplainer() {
      this.state.pendingExplainer = null;
      civicAudio.playClick();
      this.emit("stateChanged", this.state);
    }
    inspectQuarter(index) {
      this.state.selectedQuarterInspect = index;
      if (index !== null) {
        const rec = this.state.history[index];
        if (rec) {
          const actions = rec.cardsPlayed.length > 0 ? rec.cardsPlayed.join(", ") : "No cards logged yet";
          const rb = rec.roadblockTitle ? ` \xB7 Roadblock: ${rec.roadblockTitle}` : "";
          this.state.lastLog = `Year ${rec.year} \xB7 Q${rec.quarter} \u2014 ${actions}${rb}`;
        }
      }
      this.emit("stateChanged", this.state);
    }
    addCallout(text, color, quarterIndex) {
      this.callouts.push({
        id: this.nextCalloutId++,
        text,
        color,
        quarterIndex,
        age: 0,
        maxAge: 2.2
      });
    }
    setPaused(p) {
      this.paused = p;
    }
    step(dt) {
      if (this.paused) return;
      const clamped = Math.min(dt, 0.1);
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        this.callouts[i].age += clamped;
        if (this.callouts[i].age >= this.callouts[i].maxAge) {
          this.callouts.splice(i, 1);
        }
      }
    }
  };

  // src/canvasRenderer.ts
  var TimelineCanvasRenderer = class {
    canvas;
    ctx;
    engine;
    bgImage;
    emblemImage;
    bridgeImage;
    roadblockImage;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    nodePositions = [];
    particles = [];
    hazardFlash = 0;
    constructor(canvas, engine) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not acquire 2D canvas context");
      this.ctx = context;
      this.engine = engine;
      this.bgImage = this.loadImage("assets/backgrounds/parchment_poster.png");
      this.emblemImage = this.loadImage("assets/sprites/civic_emblem.png");
      this.bridgeImage = this.loadImage("assets/sprites/icon_coalition.png");
      this.roadblockImage = this.loadImage("assets/sprites/icon_roadblock.png");
      this.engine.on("cardPlayedFX", ({ quarterIndex, color, bridgeBuilt }) => {
        const pos = this.nodePositions[quarterIndex];
        if (pos) {
          this.spawnBurst(pos.x, pos.y, color, bridgeBuilt ? 28 : 16);
        }
      });
      this.engine.on("roadblockFX", () => {
        this.hazardFlash = 1;
      });
      this.engine.on("victoryFX", () => {
        this.spawnBurst(this.width * 0.5, this.height * 0.45, "#d9a234", 44);
        this.spawnBurst(this.width * 0.35, this.height * 0.45, "#2d6a4f", 28);
        this.spawnBurst(this.width * 0.65, this.height * 0.45, "#c44933", 28);
      });
      this.canvas.addEventListener("pointerdown", this.handlePointerDown);
      this.resize();
    }
    loadImage(src) {
      const img = new Image();
      img.src = src;
      return img;
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(320, rect.width || window.innerWidth);
      this.height = Math.max(320, rect.height || window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    handlePointerDown = (e) => {
      if (this.engine.state.screen !== "playing") return;
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      for (const node of this.nodePositions) {
        const dx = x - node.x;
        const dy = y - node.y;
        if (dx * dx + dy * dy <= (node.r + 14) * (node.r + 14)) {
          this.engine.inspectQuarter(node.index);
          return;
        }
      }
    };
    spawnBurst(x, y, primaryColor, count) {
      const palette = [primaryColor, "#d9a234", "#2d6a4f", "#1b3049", "#c44933"];
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const spd = 70 + Math.random() * 160;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          size: 6 + Math.random() * 7,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 8,
          color: palette[i % palette.length],
          life: 0,
          maxLife: 0.9 + Math.random() * 0.7
        });
      }
    }
    update(dt) {
      const clamped = Math.min(dt, 0.1);
      this.time += clamped;
      if (this.hazardFlash > 0) {
        this.hazardFlash = Math.max(0, this.hazardFlash - clamped * 1.4);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clamped;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clamped;
        p.y += p.vy * clamped;
        p.vy += 180 * clamped;
        p.angle += p.vAngle * clamped;
      }
    }
    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      this.drawBackground();
      if (this.engine.state.screen === "title") {
        this.drawTitleAmbientPoster();
      } else {
        this.drawGameplayTimelineMap();
      }
      this.drawParticles();
      this.drawCallouts();
      if (this.hazardFlash > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(196, 73, 51, ${this.hazardFlash * 0.65})`;
        ctx.lineWidth = 18;
        ctx.strokeRect(0, 0, this.width, this.height);
        ctx.restore();
      }
    }
    drawBackground() {
      const ctx = this.ctx;
      ctx.fillStyle = "#f5efe1";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgImage.complete && this.bgImage.naturalWidth > 0) {
        const imgAspect = this.bgImage.naturalWidth / this.bgImage.naturalHeight;
        const viewAspect = this.width / this.height;
        let drawW = this.width;
        let drawH = this.height;
        let ox = 0;
        let oy = 0;
        if (viewAspect > imgAspect) {
          drawH = this.width / imgAspect;
          oy = (this.height - drawH) * 0.5;
        } else {
          drawW = this.height * imgAspect;
          ox = (this.width - drawW) * 0.5;
        }
        ctx.drawImage(this.bgImage, ox, oy, drawW, drawH);
      }
    }
    drawTitleAmbientPoster() {
      const ctx = this.ctx;
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const maxR = Math.min(this.width, this.height) * 0.44;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.time * 0.04);
      for (let i = 0; i < 16; i++) {
        ctx.rotate(Math.PI * 2 / 16);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(maxR * 1.4, -18);
        ctx.lineTo(maxR * 1.4, 18);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? "rgba(217, 162, 52, 0.09)" : "rgba(27, 48, 73, 0.05)";
        ctx.fill();
      }
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = "rgba(45, 106, 79, 0.22)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, this.height * 0.92, this.width * 0.36, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.strokeStyle = "rgba(196, 73, 51, 0.18)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(cx, this.height * 0.96, this.width * 0.42, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.restore();
    }
    drawGameplayTimelineMap() {
      const ctx = this.ctx;
      const state = this.engine.state;
      const campaign = CAMPAIGNS[state.campaignId];
      const isPortrait = this.height > this.width && this.width < 650;
      const isShortLandscape = this.height < 460;
      const topMargin = isShortLandscape ? 64 : isPortrait ? 186 : 92;
      const bottomMargin = isShortLandscape ? 126 : isPortrait ? 310 : 220;
      const usableH = Math.max(120, this.height - topMargin - bottomMargin);
      const centerY = topMargin + usableH * 0.56;
      if (!isShortLandscape && !isPortrait) {
        ctx.save();
        const bannerY = topMargin + 14;
        ctx.fillStyle = "rgba(27, 48, 73, 0.08)";
        const bw = Math.min(this.width - 36, 580);
        this.roundRect(ctx, (this.width - bw) * 0.5, bannerY - 14, bw, 28, 14);
        ctx.fill();
        ctx.fillStyle = "#1b3049";
        ctx.font = `700 ${isPortrait ? 13 : 15}px Spectral, Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          `${campaign.title.toUpperCase()}  \xB7  5-YEAR CRISIS TIMELINE MAP`,
          this.width * 0.5,
          bannerY
        );
        ctx.restore();
      }
      const coalitionY = isShortLandscape ? topMargin + 26 : isPortrait ? topMargin + 22 : topMargin + 66;
      const groupSpanW = Math.min(this.width - 48, 760);
      const groupStartX = (this.width - groupSpanW) * 0.5;
      const groupStep = groupSpanW / Math.max(1, state.groups.length - 1);
      const groupPoints = state.groups.map((g, idx) => ({
        x: groupStartX + idx * groupStep,
        y: coalitionY,
        group: g
      }));
      for (let i = 0; i < groupPoints.length - 1; i++) {
        const a = groupPoints[i];
        const b = groupPoints[i + 1];
        const bothConnected = a.group.connected && b.group.connected;
        const oneConnected = a.group.connected || b.group.connected;
        ctx.save();
        const midX = (a.x + b.x) * 0.5;
        const archLift = isShortLandscape ? 16 : 26;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(midX, a.y - archLift, b.x, b.y);
        if (bothConnected) {
          ctx.strokeStyle = "#2d6a4f";
          ctx.lineWidth = 5;
          ctx.stroke();
          const t = (this.time * 0.45 + i * 0.33) % 1;
          const px = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * midX + t * t * b.x;
          const py = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * (a.y - archLift) + t * t * b.y;
          ctx.fillStyle = "#d9a234";
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = oneConnected ? "rgba(45, 106, 79, 0.4)" : "rgba(27, 48, 73, 0.2)";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.stroke();
        }
        ctx.restore();
      }
      for (const pt of groupPoints) {
        const r = isShortLandscape ? 14 : isPortrait ? 16 : 20;
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = pt.group.connected ? "#2d6a4f" : "#fbf7ed";
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = pt.group.connected ? "#d9a234" : "#1b3049";
        ctx.stroke();
        if (pt.group.connected && this.bridgeImage.complete && this.bridgeImage.naturalWidth > 0) {
          const iconS = r * 1.35;
          ctx.drawImage(this.bridgeImage, pt.x - iconS * 0.5, pt.y - iconS * 0.5, iconS, iconS);
        } else {
          ctx.fillStyle = pt.group.connected ? "#fbf7ed" : "#1b3049";
          ctx.font = `700 ${isShortLandscape ? 10 : 12}px system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(pt.group.connected ? "\u2713" : "+", pt.x, pt.y + 0.5);
        }
        ctx.fillStyle = pt.group.connected ? "#1f4d39" : "#4b5768";
        ctx.font = `700 ${isShortLandscape ? 10 : isPortrait ? 11 : 12.5}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(pt.group.shortName, pt.x, pt.y + r + 4);
        ctx.restore();
      }
      this.nodePositions = [];
      const trackMarginX = isPortrait ? 26 : 56;
      const trackW = Math.max(240, this.width - trackMarginX * 2);
      const timelineY = isShortLandscape ? topMargin + usableH * 0.72 : Math.max(coalitionY + (isPortrait ? 66 : 82), centerY + 26);
      if (isPortrait) {
        this.drawPortraitSerpentineTimeline(trackMarginX, trackW, timelineY);
      } else {
        this.drawHorizontalTimeline(trackMarginX, trackW, timelineY, isShortLandscape);
      }
    }
    drawHorizontalTimeline(startX, trackW, baseY, compact) {
      const ctx = this.ctx;
      const state = this.engine.state;
      const stepX = trackW / (TOTAL_QUARTERS - 1);
      for (let y = 0; y < 5; y++) {
        const x0 = startX + y * 4 * stepX - 10;
        const x1 = startX + (y * 4 + 3) * stepX + 10;
        const bw = x1 - x0;
        const bh = compact ? 52 : 76;
        const by = baseY - bh * 0.5;
        const isCurrentYear = state.year === y + 1;
        ctx.save();
        ctx.fillStyle = isCurrentYear ? "rgba(217, 162, 52, 0.16)" : y % 2 === 0 ? "rgba(27, 48, 73, 0.06)" : "rgba(45, 106, 79, 0.06)";
        ctx.strokeStyle = isCurrentYear ? "#d9a234" : "rgba(27, 48, 73, 0.2)";
        ctx.lineWidth = isCurrentYear ? 2 : 1;
        this.roundRect(ctx, x0, by, bw, bh, 8);
        ctx.fill();
        ctx.stroke();
        const flagW = compact ? 56 : 74;
        const flagH = compact ? 18 : 22;
        ctx.fillStyle = isCurrentYear ? "#1b3049" : "#4b5768";
        this.roundRect(ctx, x0 + (bw - flagW) * 0.5, by - flagH * 0.65, flagW, flagH, 4);
        ctx.fill();
        ctx.fillStyle = "#fbf7ed";
        ctx.font = `700 ${compact ? 10 : 12}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`YEAR ${y + 1}`, x0 + bw * 0.5, by - flagH * 0.15);
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = "rgba(27, 48, 73, 0.25)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(startX, baseY);
      ctx.lineTo(startX + trackW, baseY);
      ctx.stroke();
      const progX = startX + state.quarterIndex * stepX;
      ctx.strokeStyle = "#2d6a4f";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(startX, baseY);
      ctx.lineTo(progX, baseY);
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < TOTAL_QUARTERS; i++) {
        const nx = startX + i * stepX;
        const ny = baseY;
        const r = i === state.quarterIndex ? compact ? 10 : 13 : compact ? 7 : 9;
        this.nodePositions.push({ x: nx, y: ny, r, index: i });
        this.drawQuarterNode(nx, ny, r, i, compact);
      }
      if (!compact && this.emblemImage.complete && this.emblemImage.naturalWidth > 0) {
        const endX = startX + trackW;
        const sealSize = 36;
        ctx.save();
        ctx.globalAlpha = state.signatures >= state.signatureGoal ? 1 : 0.45;
        ctx.drawImage(
          this.emblemImage,
          endX - sealSize * 0.5,
          baseY + 24,
          sealSize,
          sealSize
        );
        ctx.restore();
      }
    }
    drawPortraitSerpentineTimeline(startX, trackW, baseY) {
      const ctx = this.ctx;
      const state = this.engine.state;
      const rowGap = 78;
      const row1Y = baseY - rowGap * 0.35;
      const row2Y = baseY + rowGap * 0.65;
      const stepX = trackW / 9;
      ctx.save();
      ctx.strokeStyle = "rgba(27, 48, 73, 0.25)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(startX, row1Y);
      ctx.lineTo(startX + trackW, row1Y);
      ctx.lineTo(startX + trackW, row2Y);
      ctx.lineTo(startX, row2Y);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "#1b3049";
      ctx.font = "700 11px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("YEARS 1 \u2013 3 (Q1\u2013Q10)", startX, row1Y - 24);
      ctx.fillText("YEARS 3 \u2013 5 (Q11\u2013Q20 \xB7 VOTE DEADLINE)", startX, row2Y - 24);
      ctx.restore();
      for (let i = 0; i < TOTAL_QUARTERS; i++) {
        const isRow1 = i < 10;
        const col = isRow1 ? i : 19 - i;
        const nx = startX + col * stepX;
        const ny = isRow1 ? row1Y : row2Y;
        const r = i === state.quarterIndex ? 11 : 8;
        this.nodePositions.push({ x: nx, y: ny, r, index: i });
        this.drawQuarterNode(nx, ny, r, i, true);
      }
    }
    drawQuarterNode(nx, ny, r, index, compact) {
      const ctx = this.ctx;
      const state = this.engine.state;
      const rec = state.history[index];
      const isPast = index < state.quarterIndex;
      const isCurrent = index === state.quarterIndex;
      ctx.save();
      if (isCurrent) {
        const pulse = 1 + Math.sin(this.time * 4.5) * 0.22;
        ctx.beginPath();
        ctx.arc(nx, ny, r * 1.55 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(217, 162, 52, 0.32)";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(nx, ny, r, 0, Math.PI * 2);
      if (isCurrent) {
        ctx.fillStyle = "#d9a234";
        ctx.strokeStyle = "#1b3049";
        ctx.lineWidth = 3;
      } else if (isPast) {
        ctx.fillStyle = rec.cardsPlayed.length > 0 ? rec.bannerColor : "#8e99a8";
        ctx.strokeStyle = "#1b3049";
        ctx.lineWidth = 2;
      } else {
        ctx.fillStyle = "#fbf7ed";
        ctx.strokeStyle = "rgba(27, 48, 73, 0.45)";
        ctx.lineWidth = 2;
      }
      ctx.fill();
      ctx.stroke();
      if (rec.roadblockTitle && this.roadblockImage.complete && this.roadblockImage.naturalWidth > 0) {
        const sz = compact ? 16 : 20;
        ctx.drawImage(this.roadblockImage, nx - sz * 0.5, ny - r - sz - 2, sz, sz);
      }
      if (!compact || isCurrent || index % 4 === 0) {
        ctx.fillStyle = isCurrent ? "#1b3049" : "#4b5768";
        ctx.font = `${isCurrent ? "800" : "600"} ${compact ? 9.5 : 11}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(`Q${rec.quarter}`, nx, ny + r + 5);
      }
      ctx.restore();
    }
    drawParticles() {
      const ctx = this.ctx;
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
        ctx.restore();
      }
    }
    drawCallouts() {
      const ctx = this.ctx;
      for (const c of this.engine.callouts) {
        const pos = this.nodePositions[c.quarterIndex];
        if (!pos) continue;
        const progress = c.age / c.maxAge;
        const alpha = progress < 0.7 ? 1 : Math.max(0, 1 - (progress - 0.7) / 0.3);
        const y = pos.y - 26 - progress * 44;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = "700 14px system-ui, sans-serif";
        const w = ctx.measureText(c.text).width + 16;
        const cx = Math.max(w * 0.5 + 12, Math.min(this.width - w * 0.5 - 12, pos.x));
        ctx.fillStyle = "#fbf7ed";
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 2;
        this.roundRect(ctx, cx - w * 0.5, y - 12, w, 24, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c.color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(c.text, cx, y);
        ctx.restore();
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
    destroy() {
      this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    }
  };

  // src/ui.ts
  var CivicUIController = class {
    root;
    engine;
    glossaryOpen = false;
    constructor(root, engine) {
      this.root = root;
      this.engine = engine;
      this.engine.on("stateChanged", (state) => this.render(state));
      this.render(this.engine.state);
    }
    toggleGlossary() {
      this.glossaryOpen = !this.glossaryOpen;
      civicAudio.playClick();
      this.render(this.engine.state);
    }
    render(state) {
      if (state.screen === "title") {
        this.root.innerHTML = this.buildTitleHTML(state) + (this.glossaryOpen ? this.buildGlossaryModalHTML() : "");
        this.bindTitleEvents();
        this.bindGlossaryEvents();
        return;
      }
      const hasModal = Boolean(
        this.glossaryOpen || state.pendingExplainer || state.activeRoadblock || state.hearing.active || state.screen === "gameover"
      );
      const parts = [];
      if (!hasModal) {
        parts.push(this.buildTopHudHTML(state));
        parts.push(this.buildBottomDockHTML(state));
      }
      if (this.glossaryOpen) {
        parts.push(this.buildGlossaryModalHTML());
      } else if (state.pendingExplainer) {
        parts.push(this.buildExplainerModalHTML(state));
      } else if (state.activeRoadblock) {
        parts.push(this.buildRoadblockModalHTML(state));
      } else if (state.hearing.active) {
        parts.push(this.buildHearingModalHTML(state));
      } else if (state.screen === "gameover") {
        parts.push(this.buildGameOverModalHTML(state));
      }
      this.root.innerHTML = parts.join("");
      this.bindGameplayEvents(state);
      this.bindGlossaryEvents();
    }
    buildTitleHTML(state) {
      const cleanAir = CAMPAIGNS.clean_air;
      const library = CAMPAIGNS.library;
      const prof = this.engine.profile;
      return `
      <div class="title-overlay" role="dialog" aria-label="Bridges to Reform Title Screen">
        <div class="title-poster">
          <span class="title-kicker">5-Year Civic-History Strategy \xB7 Crisis Timeline Map</span>
          <div class="title-header-row">
            <img class="title-emblem" src="assets/sprites/civic_emblem.png" alt="Bridges to Reform Crest">
            <div class="title-heading-group">
              <h1 class="title-main">Bridges to Reform</h1>
              <p class="title-sub">
                Turn neighborhood grievances into lasting city law through grassroots organizing,
                coalition bridges, and disciplined nonviolent strategy.
              </p>
            </div>
          </div>

          <div class="campaign-grid">
            <button type="button" class="campaign-option ${state.campaignId === "clean_air" ? "selected" : ""}" data-campaign="clean_air">
              <span class="campaign-badge">${cleanAir.badge}</span>
              <h2 class="campaign-title">${cleanAir.title}</h2>
              <p class="campaign-desc">${cleanAir.summary}</p>
            </button>
            <button type="button" class="campaign-option ${state.campaignId === "library" ? "selected" : ""}" data-campaign="library">
              <span class="campaign-badge">${library.badge}</span>
              <h2 class="campaign-title">${library.title}</h2>
              <p class="campaign-desc">${library.summary}</p>
            </button>
          </div>

          <div class="title-actions">
            <button type="button" id="btn-start-game" class="btn btn-primary title-start-btn">
              Start Campaign
            </button>
            <button type="button" id="btn-title-glossary" class="btn">
              Civic Glossary
            </button>
            <button type="button" id="btn-title-mute" class="btn">
              ${civicAudio.isMuted() ? "Audio: Off" : "Audio: On"}
            </button>
          </div>

          <div class="title-record">
            <span>Reforms Passed: <strong>${prof.victories}</strong></span>
            <span>Best Score: <strong>${prof.bestScore}</strong></span>
            <span>Interactive K\u201312 Tutorial Included</span>
          </div>
        </div>
      </div>
    `;
    }
    buildTopHudHTML(state) {
      const sigPct = Math.min(100, Math.round(state.signatures / state.signatureGoal * 100));
      const tpPips = Array.from(
        { length: state.maxTp },
        (_, i) => `<span class="tp-pip ${i < state.tp ? "filled" : ""}" aria-hidden="true"></span>`
      ).join("");
      const bridgeDots = state.groups.map((g) => `<span class="bridge-dot ${g.connected ? "active" : ""}" title="${g.name}"></span>`).join("");
      return `
      <header class="hud-top">
        <div class="hud-masthead interactive">
          <div class="hud-date-pill">YEAR ${state.year} \xB7 Q${state.quarter}</div>

          <div class="hud-stats-group">
            <div class="hud-stat">
              <div class="hud-stat-label"><span>Tactical Pts</span><span class="hud-stat-value">${state.tp}/${state.maxTp}</span></div>
              <div class="hud-tp-pips">${tpPips}</div>
            </div>

            <div class="hud-stat">
              <div class="hud-stat-label"><span>Momentum</span><span class="hud-stat-value">${state.momentum}%</span></div>
              <div class="hud-bar-track"><div class="hud-bar-fill hud-bar-momentum" style="width:${state.momentum}%"></div></div>
            </div>

            <div class="hud-stat">
              <div class="hud-stat-label"><span>Signatures</span><span class="hud-stat-value">${state.signatures}/${state.signatureGoal}</span></div>
              <div class="hud-bar-track"><div class="hud-bar-fill hud-bar-signatures" style="width:${sigPct}%"></div></div>
            </div>

            <div class="hud-stat">
              <div class="hud-stat-label"><span>Bridges</span><span class="hud-stat-value">${state.bridgesCount}/${state.groups.length}</span></div>
              <div class="hud-bridges-dots">${bridgeDots}</div>
            </div>
          </div>
        </div>

        <div class="hud-controls interactive">
          <button type="button" id="btn-glossary" class="btn btn-sm" title="Open Civic Glossary (G)">Glossary</button>
          <button type="button" id="btn-tutorial" class="btn btn-sm" title="Replay Interactive Guide">Guide</button>
          <button type="button" id="btn-mute" class="btn btn-sm" title="Toggle Audio (M)">${civicAudio.isMuted() ? "Unmute" : "Audio"}</button>
        </div>
      </header>
    `;
    }
    buildTutorialDockHTML(state) {
      const info = TUTORIAL_STEPS.find((t) => t.step === state.tutorialStep);
      if (!info) return "";
      const isInteractiveStep = state.tutorialStep === 3;
      return `
      <aside class="tutorial-dock interactive" aria-live="polite">
        <div class="tutorial-copy">
          <span class="tutorial-step-tag">${info.label}</span>
          <p class="tutorial-text">${info.text}</p>
        </div>
        <div class="tutorial-actions">
          ${!isInteractiveStep ? `<button type="button" id="btn-tut-next" class="btn btn-gold btn-sm">${state.tutorialStep === 4 ? "Got It!" : "Next"}</button>` : ""}
          <button type="button" id="btn-tut-skip" class="btn btn-sm">Skip</button>
        </div>
      </aside>
    `;
    }
    buildBottomDockHTML(state) {
      const mult = this.engine.getSignatureMultiplier();
      const canVote = state.signatures >= state.signatureGoal;
      const isFinalQuarter = state.quarterIndex >= 19;
      const cardsHTML = state.hand.map((card) => {
        const disabled = card.playedThisTurn || state.tp < card.cost || Boolean(state.activeRoadblock) || state.hearing.active;
        const projSig = Math.round(card.signatures * mult);
        const highlight = state.tutorialStep === 3 && !disabled ? "tutorial-highlight" : "";
        return `
          <button type="button" class="strategy-card ${highlight}" data-category="${card.category}" data-card-id="${card.instanceId}" ${disabled ? "disabled" : ""}>
            <div class="card-top-bar">
              <img class="card-icon" src="${card.icon}" alt="">
              <div class="card-title-wrap">
                <div class="card-category">${card.category}</div>
                <h3 class="card-title">${card.title}</h3>
              </div>
              <span class="card-cost">${card.playedThisTurn ? "DONE" : `${card.cost} TP`}</span>
            </div>
            <div class="card-effects">
              <span class="effect-pill sig">+${projSig} Signatures</span>
              <span class="effect-pill mom">+${card.momentum}% Momentum</span>
              ${card.buildsBridge ? `<span class="effect-pill bridge">+1 Bridge</span>` : ""}
            </div>
            <div class="card-realworld"><strong>Real-World Tool:</strong> ${card.realWorldTool}</div>
          </button>
        `;
      }).join("");
      return `
      <section class="hud-bottom">
        <div class="quarter-log-strip interactive">${state.lastLog}</div>
        <div class="dock-row">
          <div class="cards-hand interactive">
            ${cardsHTML}
          </div>
          <div class="turn-actions-col interactive">
            <button type="button" id="btn-call-vote" class="btn ${canVote ? "btn-forest btn-pulse" : ""}" ${!canVote || state.activeRoadblock ? "disabled" : ""}>
              ${canVote ? "Call Council Vote" : `Vote (${state.signatures}/${state.signatureGoal})`}
            </button>
            <button type="button" id="btn-advance-quarter" class="btn btn-primary" ${state.activeRoadblock || state.hearing.active ? "disabled" : ""}>
              ${isFinalQuarter ? "Final Deadline \u2192" : "Advance Quarter \u2192"}
            </button>
          </div>
        </div>
      </section>
    `;
    }
    buildExplainerModalHTML(state) {
      const exp = state.pendingExplainer;
      if (!exp) return "";
      return `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-panel">
          <div class="modal-header">
            <img class="modal-icon" src="${exp.icon}" alt="">
            <div>
              <div class="modal-kicker forest">${exp.kicker}</div>
              <h2 class="modal-title">${exp.title}</h2>
            </div>
          </div>
          <p class="modal-body">${exp.body}</p>
          <div class="realworld-box">
            <strong>Real-World Civic Connection</strong>
            ${exp.realWorldConnection}
          </div>
          <div class="modal-footer">
            <button type="button" id="btn-dismiss-explainer" class="btn btn-primary">Continue Strategy</button>
          </div>
        </div>
      </div>
    `;
    }
    buildRoadblockModalHTML(state) {
      const rb = state.activeRoadblock;
      if (!rb) return "";
      const choicesHTML = rb.choices.map((ch) => {
        const cantAfford = state.tp < ch.cost;
        return `
          <button type="button" class="choice-btn" data-roadblock-choice="${ch.id}" ${cantAfford ? "disabled" : ""}>
            <div class="choice-header">
              <span class="choice-title">${ch.title}</span>
              <span class="card-cost">${ch.cost === 0 ? "0 TP" : `${ch.cost} TP`}</span>
            </div>
            <div class="choice-desc">${ch.description}</div>
          </button>
        `;
      }).join("");
      return `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-panel roadblock">
          <div class="modal-header">
            <img class="modal-icon" src="assets/sprites/icon_roadblock.png" alt="">
            <div>
              <div class="modal-kicker">${rb.type} \xB7 Year ${state.year} Q${state.quarter}</div>
              <h2 class="modal-title">${rb.title}</h2>
            </div>
          </div>
          <p class="modal-body">${rb.description}</p>
          <div class="realworld-box">
            <strong>How This Works in Real Cities</strong>
            ${rb.realWorldExplanation}
          </div>
          <div class="choices-list">
            ${choicesHTML}
          </div>
        </div>
      </div>
    `;
    }
    buildHearingModalHTML(state) {
      const h = state.hearing;
      const campaign = CAMPAIGNS[state.campaignId];
      const seatsHTML = h.seats.map(
        (s) => `
          <div class="council-seat ${s.vote}">
            <div class="council-name">${s.name}</div>
            <div class="council-vote">${s.vote === "pending" ? "WAIT" : s.vote.toUpperCase()}</div>
          </div>
        `
      ).join("");
      const bodyContent = h.phase === "testimony" ? `
          <p class="modal-body">
            Your verified petition put the <strong>${campaign.billName}</strong> on the City Council docket!
            You need at least <strong>3 of 5 Aye votes</strong> to pass. Choose your final public testimony:
          </p>
          <div class="choices-list">
            ${TESTIMONY_OPTIONS.map((t) => {
        const locked = Boolean(t.requiresBridges && state.bridgesCount < t.requiresBridges);
        return `
                <button type="button" class="choice-btn" data-testimony="${t.id}" ${locked ? "disabled" : ""}>
                  <div class="choice-header">
                    <span class="choice-title">${t.title}</span>
                    <span class="card-cost">${locked ? `Needs ${t.requiresBridges} Bridges` : "Deliver Testimony"}</span>
                  </div>
                  <div class="choice-desc">${t.description}</div>
                </button>
              `;
      }).join("")}
          </div>
        ` : `
          <p class="modal-body">
            <strong>Final Tally: ${h.ayes} Aye \u2013 ${5 - h.ayes} Nay.</strong>
            ${h.passed ? "A majority of the City Council voted YES! Your 5-year civic movement is now lasting local law." : "The vote fell short of a majority. Broadening your Coalition Bridges and Momentum will sway undecided Council members."}
          </p>
          <div class="modal-footer">
            <button type="button" id="btn-finish-hearing" class="btn ${h.passed ? "btn-forest" : "btn-primary"}">
              ${h.passed ? "View Historic Victory Edition" : "Return to Campaign"}
            </button>
          </div>
        `;
      return `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-panel">
          <div class="modal-header">
            <img class="modal-icon" src="assets/sprites/civic_emblem.png" alt="">
            <div>
              <div class="modal-kicker navy">City Hall \xB7 Legislative Hearing</div>
              <h2 class="modal-title">${campaign.billName}</h2>
            </div>
          </div>
          <div class="council-grid">${seatsHTML}</div>
          ${bodyContent}
        </div>
      </div>
    `;
    }
    buildGameOverModalHTML(state) {
      const campaign = CAMPAIGNS[state.campaignId];
      return `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-panel">
          <div class="modal-header">
            <img class="modal-icon" src="${state.victory ? "assets/sprites/civic_emblem.png" : "assets/sprites/icon_roadblock.png"}" alt="">
            <div>
              <div class="modal-kicker ${state.victory ? "forest" : ""}">
                ${state.victory ? "SPECIAL EDITION \xB7 REFORM ENACTED" : "CAMPAIGN ARCHIVE \xB7 MOVEMENT PAUSED"}
              </div>
              <h2 class="modal-title">${state.victory ? "Reform Passed Into Law!" : "Movement Fell Short"}</h2>
            </div>
          </div>
          <p class="modal-body">${state.endReason}</p>
          <div class="summary-stats">
            <div class="summary-box">
              <div class="summary-val">${state.signatures}</div>
              <div class="summary-lbl">Signatures</div>
            </div>
            <div class="summary-box">
              <div class="summary-val">${state.bridgesCount}/${state.groups.length}</div>
              <div class="summary-lbl">Coalition Bridges</div>
            </div>
            <div class="summary-box">
              <div class="summary-val">${state.score}</div>
              <div class="summary-lbl">Civic Score</div>
            </div>
          </div>
          <div class="realworld-box">
            <strong>Real-World Civic Takeaway</strong>
            ${campaign.realWorldContext}
          </div>
          <div class="modal-footer">
            <button type="button" id="btn-end-title" class="btn">Switch Campaign</button>
            <button type="button" id="btn-end-replay" class="btn btn-primary">Play Again</button>
          </div>
        </div>
      </div>
    `;
    }
    buildGlossaryModalHTML() {
      const items = GLOSSARY_ENTRIES.map(
        (entry) => `
        <div class="glossary-item">
          <h3 class="glossary-term">${entry.term} <span class="effect-pill">${entry.category}</span></h3>
          <p class="glossary-def">${entry.definition}</p>
          <p class="glossary-example">${entry.example}</p>
        </div>
      `
      ).join("");
      return `
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Civic Glossary">
        <div class="modal-panel">
          <div class="modal-header">
            <img class="modal-icon" src="assets/sprites/icon_petition.png" alt="">
            <div>
              <div class="modal-kicker navy">K\u201312 Plain-Language Reference</div>
              <h2 class="modal-title">Civic Strategy Glossary</h2>
            </div>
          </div>
          <div class="glossary-list">${items}</div>
          <div class="modal-footer">
            <button type="button" id="btn-close-glossary" class="btn btn-primary">Close Glossary</button>
          </div>
        </div>
      </div>
    `;
    }
    bindTitleEvents() {
      this.root.querySelectorAll(".campaign-option").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.campaign;
          if (id) this.engine.selectCampaign(id);
        });
      });
      this.root.querySelector("#btn-start-game")?.addEventListener("click", () => {
        this.engine.startNewCampaign();
      });
      this.root.querySelector("#btn-title-glossary")?.addEventListener("click", () => {
        this.toggleGlossary();
      });
      this.root.querySelector("#btn-title-mute")?.addEventListener("click", () => {
        civicAudio.toggleMute();
        this.render(this.engine.state);
      });
    }
    bindGameplayEvents(state) {
      this.root.querySelector("#btn-glossary")?.addEventListener("click", () => {
        this.toggleGlossary();
      });
      this.root.querySelector("#btn-tutorial")?.addEventListener("click", () => {
        this.engine.restartTutorial();
      });
      this.root.querySelector("#btn-mute")?.addEventListener("click", () => {
        civicAudio.toggleMute();
        this.render(this.engine.state);
      });
      this.root.querySelector("#btn-tut-next")?.addEventListener("click", () => {
        this.engine.advanceTutorial();
      });
      this.root.querySelector("#btn-tut-skip")?.addEventListener("click", () => {
        this.engine.skipTutorial();
      });
      this.root.querySelectorAll(".strategy-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.cardId;
          if (id) this.engine.playCard(id);
        });
      });
      this.root.querySelector("#btn-advance-quarter")?.addEventListener("click", () => {
        this.engine.advanceQuarter();
      });
      this.root.querySelector("#btn-call-vote")?.addEventListener("click", () => {
        this.engine.openLegislativeHearing();
      });
      this.root.querySelector("#btn-dismiss-explainer")?.addEventListener("click", () => {
        this.engine.dismissExplainer();
      });
      this.root.querySelectorAll("[data-roadblock-choice]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.roadblockChoice;
          if (id) this.engine.resolveRoadblock(id);
        });
      });
      this.root.querySelectorAll("[data-testimony]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.testimony;
          if (id) this.engine.submitTestimony(id);
        });
      });
      this.root.querySelector("#btn-finish-hearing")?.addEventListener("click", () => {
        this.engine.finalizeHearing();
      });
      this.root.querySelector("#btn-end-replay")?.addEventListener("click", () => {
        this.engine.startNewCampaign(state.campaignId, false);
      });
      this.root.querySelector("#btn-end-title")?.addEventListener("click", () => {
        this.engine.returnToTitle();
      });
    }
    bindGlossaryEvents() {
      this.root.querySelector("#btn-close-glossary")?.addEventListener("click", () => {
        this.glossaryOpen = false;
        civicAudio.playClick();
        this.render(this.engine.state);
      });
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
    const canvas = document.getElementById("timeline-canvas");
    const uiRoot = document.getElementById("ui-root");
    if (!canvas || !uiRoot) {
      throw new Error("Missing #timeline-canvas or #ui-root in index.html");
    }
    const engine = new CivicGameEngine();
    const renderer = new TimelineCanvasRenderer(canvas, engine);
    const ui = new CivicUIController(uiRoot, engine);
    const onResize = () => {
      renderer.resize();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      const st = engine.state;
      if (key === "m") {
        civicAudio.toggleMute();
        engine.emit("stateChanged", engine.state);
        return;
      }
      if (key === "g") {
        ui.toggleGlossary();
        return;
      }
      if (st.screen === "title" && (key === "enter" || key === " ")) {
        e.preventDefault();
        engine.startNewCampaign();
        return;
      }
      if (st.screen === "playing") {
        if (st.pendingExplainer && (key === "enter" || key === " " || key === "escape")) {
          e.preventDefault();
          engine.dismissExplainer();
          return;
        }
        if (st.activeRoadblock) {
          if (key === "1" || key === "enter" || key === " ") {
            e.preventDefault();
            const firstAffordable = st.activeRoadblock.choices.find((c) => st.tp >= c.cost) ?? st.activeRoadblock.choices[st.activeRoadblock.choices.length - 1];
            if (firstAffordable) engine.resolveRoadblock(firstAffordable.id);
          } else if (key === "2" && st.activeRoadblock.choices[1]) {
            engine.resolveRoadblock(st.activeRoadblock.choices[1].id);
          }
          return;
        }
        if (!st.hearing.active) {
          if (key === "1" || key === "2" || key === "3") {
            const card = st.hand[Number(key) - 1];
            if (card) engine.playCard(card.instanceId);
          } else if (key === "arrowright" || key === "d") {
            const cur = st.selectedQuarterInspect ?? st.quarterIndex;
            engine.inspectQuarter(Math.min(19, cur + 1));
          } else if (key === "arrowleft" || key === "a") {
            const cur = st.selectedQuarterInspect ?? st.quarterIndex;
            engine.inspectQuarter(Math.max(0, cur - 1));
          } else if (key === "enter" || key === " ") {
            e.preventDefault();
            const affordable = st.hand.find((c) => !c.playedThisTurn && st.tp >= c.cost);
            if (affordable) {
              engine.playCard(affordable.instanceId);
            } else {
              engine.advanceQuarter();
            }
          }
        }
      }
    });
    const syncWindowState = () => {
      const s = engine.state;
      if (!window.game) return;
      window.game.state.screen = s.screen;
      window.game.state.score = s.score;
      window.game.state.lives = s.momentum;
      window.game.state.player = {
        year: s.year,
        quarter: s.quarter,
        tp: s.tp,
        momentum: s.momentum,
        signatures: s.signatures,
        bridges: s.bridgesCount
      };
    };
    let paused = false;
    window.game = {
      state: {
        screen: engine.state.screen,
        score: engine.state.score,
        lives: engine.state.momentum,
        player: {
          year: engine.state.year,
          quarter: engine.state.quarter,
          tp: engine.state.tp,
          momentum: engine.state.momentum,
          signatures: engine.state.signatures,
          bridges: engine.state.bridgesCount
        }
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          engine.step(dt);
          renderer.update(dt);
        }
        renderer.render();
        syncWindowState();
      },
      pause() {
        paused = true;
        engine.setPaused(true);
      },
      resume() {
        paused = false;
        engine.setPaused(false);
      },
      engine
    };
    engine.on("stateChanged", syncWindowState);
    syncWindowState();
    let lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      if (!paused) {
        engine.step(dt);
        renderer.update(dt);
      }
      renderer.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4LmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZW5naW5lLnRzIiwgIi4uL3NyYy9jYW52YXNSZW5kZXJlci50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIENhbXBhaWduQ29uZmlnLFxuICBDYW1wYWlnbklkLFxuICBDb25jZXB0RXhwbGFpbmVyLFxuICBHbG9zc2FyeUVudHJ5LFxuICBSb2FkYmxvY2tFdmVudCxcbiAgU3RyYXRlZ3lDYXJkRGVmLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNJR05BVFVSRV9HT0FMID0gMTAwMDtcbmV4cG9ydCBjb25zdCBUT1RBTF9RVUFSVEVSUyA9IDIwOyAvLyA1IHllYXJzIHggNCBxdWFydGVyc1xuXG5leHBvcnQgY29uc3QgQ0FNUEFJR05TOiBSZWNvcmQ8Q2FtcGFpZ25JZCwgQ2FtcGFpZ25Db25maWc+ID0ge1xuICBjbGVhbl9haXI6IHtcbiAgICBpZDogJ2NsZWFuX2FpcicsXG4gICAgdGl0bGU6ICdDbGVhbi1BaXIgVHJhbnNpdCBSZWZvcm0nLFxuICAgIGJpbGxOYW1lOiAnWmVyby1FbWlzc2lvbiBCdXMgJiBTYWZlIENvcnJpZG9ycyBBY3QnLFxuICAgIGJhZGdlOiAnRW52aXJvbm1lbnQgJiBIZWFsdGgnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnVHVybiBuZWlnaGJvcmhvb2QgY29tcGxhaW50cyBhYm91dCBkaWVzZWwgYnVzIGZ1bWVzIGludG8gYSBiaW5kaW5nIDUteWVhciBDbGVhbi1BaXIgQ2l0eSBPcmRpbmFuY2UuJyxcbiAgICByZWFsV29ybGRDb250ZXh0OlxuICAgICAgJ1JlYWwgY2l0eSB0cmFuc2l0IHJlZm9ybXMgc3RhcnQgd2hlbiBwYXJlbnRzLCBjb21tdXRlcnMsIGFuZCB5b3V0aCBkb2N1bWVudCBhaXIgcXVhbGl0eSwgZ2F0aGVyIGJhbGxvdCBzaWduYXR1cmVzLCBhbmQgdGVzdGlmeSBhdCBDaXR5IENvdW5jaWwgaGVhcmluZ3MuJyxcbiAgICBncm91cHM6IFtcbiAgICAgIHsgaWQ6ICdwYXJlbnRzJywgbmFtZTogJ05laWdoYm9yaG9vZCBQYXJlbnRzJywgc2hvcnROYW1lOiAnUGFyZW50cycsIHJvbGU6ICdTY2hvb2wtem9uZSBhaXIgc2FmZXR5JyB9LFxuICAgICAgeyBpZDogJ3JpZGVycycsIG5hbWU6ICdUcmFuc2l0IFJpZGVycyBVbmlvbicsIHNob3J0TmFtZTogJ1JpZGVycycsIHJvbGU6ICdSZWxpYWJsZSBlbGVjdHJpYyBidXNlcycgfSxcbiAgICAgIHsgaWQ6ICd0ZWFjaGVycycsIG5hbWU6ICdMb2NhbCBUZWFjaGVycyBHdWlsZCcsIHNob3J0TmFtZTogJ1RlYWNoZXJzJywgcm9sZTogJ1N0dWRlbnQgYXN0aG1hIHJlZHVjdGlvbicgfSxcbiAgICAgIHsgaWQ6ICd5b3V0aCcsIG5hbWU6ICdZb3V0aCBDbGltYXRlIEFkdm9jYXRlcycsIHNob3J0TmFtZTogJ1lvdXRoJywgcm9sZTogJ0NvbW11bml0eSBvdXRyZWFjaCAmIHBvc3RlcnMnIH0sXG4gICAgXSxcbiAgICBjb3VuY2lsTWVtYmVyczogW1xuICAgICAgeyBuYW1lOiAnQ291bmNpbG9yIEFsdmFyZXonLCBkaXN0cmljdDogJ05vcnRoc2lkZScsIGZvY3VzOiAnRmFtaWx5IEhlYWx0aCcgfSxcbiAgICAgIHsgbmFtZTogJ0NvdW5jaWxvciBDaGVuJywgZGlzdHJpY3Q6ICdDZW50cmFsIEh1YicsIGZvY3VzOiAnVHJhbnNpdCBCdWRnZXRzJyB9LFxuICAgICAgeyBuYW1lOiAnQ291bmNpbG9yIE9rYWZvcicsIGRpc3RyaWN0OiAnRWFzdCBSaXZlcicsIGZvY3VzOiAnTmVpZ2hib3Job29kIEVxdWl0eScgfSxcbiAgICAgIHsgbmFtZTogJ0NvdW5jaWxvciBCZW5uZXR0JywgZGlzdHJpY3Q6ICdXZXN0IEhpbGxzJywgZm9jdXM6ICdGaXNjYWwgQ2F1dGlvbicgfSxcbiAgICAgIHsgbmFtZTogJ0NvdW5jaWxvciBQYXRlbCcsIGRpc3RyaWN0OiAnU291dGggUGFyaycsIGZvY3VzOiAnWW91dGggJiBTY2hvb2xzJyB9LFxuICAgIF0sXG4gIH0sXG4gIGxpYnJhcnk6IHtcbiAgICBpZDogJ2xpYnJhcnknLFxuICAgIHRpdGxlOiAnUHVibGljIExpYnJhcnkgRnVuZGluZyBSZWZvcm0nLFxuICAgIGJpbGxOYW1lOiAnT3BlbiBCcmFuY2hlcyAmIEV2ZW5pbmcgQWNjZXNzIENoYXJ0ZXInLFxuICAgIGJhZGdlOiAnRWR1Y2F0aW9uICYgQWNjZXNzJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1JldmVyc2UgYnJhbmNoIGNsb3N1cmVzIGFuZCB3aW4gZGVkaWNhdGVkIGNpdHkgZnVuZGluZyBmb3IgbmVpZ2hib3Job29kIGxpYnJhcmllcyBhbmQgc3R1ZGVudCBzdHVkeSByb29tcy4nLFxuICAgIHJlYWxXb3JsZENvbnRleHQ6XG4gICAgICAnUHVibGljIGxpYnJhcnkgY2hhcnRlcnMgYXJlIG9mdGVuIHdvbiB0aHJvdWdoIG5laWdoYm9yaG9vZCBwZXRpdGlvbnMsIGNyb3NzLWdlbmVyYXRpb25hbCBjb2FsaXRpb25zLCBhbmQgcGFja2VkIGJ1ZGdldCBoZWFyaW5ncyBhdCBDaXR5IEhhbGwuJyxcbiAgICBncm91cHM6IFtcbiAgICAgIHsgaWQ6ICdzdHVkZW50cycsIG5hbWU6ICdTdHVkZW50IFJlYWRlcnMgQ291bmNpbCcsIHNob3J0TmFtZTogJ1N0dWRlbnRzJywgcm9sZTogJ0FmdGVyLXNjaG9vbCBzdHVkeSBhY2Nlc3MnIH0sXG4gICAgICB7IGlkOiAndGVhY2hlcnMnLCBuYW1lOiAnTG9jYWwgVGVhY2hlcnMgR3VpbGQnLCBzaG9ydE5hbWU6ICdUZWFjaGVycycsIHJvbGU6ICdMaXRlcmFjeSAmIHJlc2VhcmNoIHRvb2xzJyB9LFxuICAgICAgeyBpZDogJ3NlbmlvcnMnLCBuYW1lOiAnU2VuaW9yIFBhdHJvbnMgQ2lyY2xlJywgc2hvcnROYW1lOiAnU2VuaW9ycycsIHJvbGU6ICdDaXZpYyBodWIgJiBpbnRlcm5ldCBhY2Nlc3MnIH0sXG4gICAgICB7IGlkOiAncGFyZW50cycsIG5hbWU6ICdOZWlnaGJvcmhvb2QgUGFyZW50cycsIHNob3J0TmFtZTogJ1BhcmVudHMnLCByb2xlOiAnV2Vla2VuZCBzdG9yeSBob3VycycgfSxcbiAgICBdLFxuICAgIGNvdW5jaWxNZW1iZXJzOiBbXG4gICAgICB7IG5hbWU6ICdDb3VuY2lsb3IgQnJvb2tzJywgZGlzdHJpY3Q6ICdPbGQgVG93bicsIGZvY3VzOiAnQ2l2aWMgSGVyaXRhZ2UnIH0sXG4gICAgICB7IG5hbWU6ICdDb3VuY2lsb3IgS2ltJywgZGlzdHJpY3Q6ICdNaWR0b3duJywgZm9jdXM6ICdTY2hvb2wgUGFydG5lcnNoaXBzJyB9LFxuICAgICAgeyBuYW1lOiAnQ291bmNpbG9yIFJpdmVyYScsIGRpc3RyaWN0OiAnSGFyYm9yIFdhcmQnLCBmb2N1czogJ1NlbmlvciBTZXJ2aWNlcycgfSxcbiAgICAgIHsgbmFtZTogJ0NvdW5jaWxvciBHcmFudCcsIGRpc3RyaWN0OiAnSGlsbGNyZXN0JywgZm9jdXM6ICdUYXggT3ZlcnNpZ2h0JyB9LFxuICAgICAgeyBuYW1lOiAnQ291bmNpbG9yIE1vcmFsZXMnLCBkaXN0cmljdDogJ09ha3dvb2QnLCBmb2N1czogJ0NvbW11bml0eSBDZW50ZXJzJyB9LFxuICAgIF0sXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgU1RSQVRFR1lfREVDSzogU3RyYXRlZ3lDYXJkRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ3ZvbHVudGVlcl9kcml2ZScsXG4gICAgdGl0bGU6ICdHcmFzc3Jvb3RzIFZvbHVudGVlciBEcml2ZScsXG4gICAgY2F0ZWdvcnk6ICdncmFzc3Jvb3RzJyxcbiAgICBjb3N0OiAxLFxuICAgIHNpZ25hdHVyZXM6IDExMCxcbiAgICBtb21lbnR1bTogOCxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9ncmFzc3Jvb3RzLnBuZycsXG4gICAgc3VtbWFyeTogJ1JlY3J1aXQgbmVpZ2hib3Job29kIGJsb2NrIGNhcHRhaW5zIHRvIGtub2NrIG9uIGRvb3JzIGFuZCBzaGFyZSB3aHkgdGhlIHJlZm9ybSBtYXR0ZXJzLicsXG4gICAgcmVhbFdvcmxkVG9vbDogJ0Rvb3ItdG8tZG9vciBjYW52YXNzaW5nICYgc2lnbi11cCBjbGlwYm9hcmRzJyxcbiAgICByZWFsV29ybGREZXRhaWw6XG4gICAgICAnR3Jhc3Nyb290cyBvcmdhbml6ZXJzIG1hcCBuZWlnaGJvcmhvb2RzIGJ5IGJsb2NrIHNvIHZvbHVudGVlcnMgdGFsayBmYWNlLXRvLWZhY2Ugd2l0aCBuZWlnaGJvcnMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGVnYWxfcGV0aXRpb24nLFxuICAgIHRpdGxlOiAnVmVyaWZpZWQgQmFsbG90IFBldGl0aW9uJyxcbiAgICBjYXRlZ29yeTogJ3BldGl0aW9uJyxcbiAgICBjb3N0OiAyLFxuICAgIHNpZ25hdHVyZXM6IDIxMCxcbiAgICBtb21lbnR1bTogNCxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9wZXRpdGlvbi5wbmcnLFxuICAgIHN1bW1hcnk6ICdTZXQgdXAgd2Vla2VuZCBzaWduYXR1cmUgdGFibGVzIG91dHNpZGUgbWFya2V0cyBhbmQgdHJhbnNpdCBzdG9wcyB0byBjb2xsZWN0IHZlcmlmaWVkIHZvdGVyIG5hbWVzLicsXG4gICAgcmVhbFdvcmxkVG9vbDogJ09mZmljaWFsIG11bmljaXBhbCBwZXRpdGlvbiBzaGVldHMnLFxuICAgIHJlYWxXb3JsZERldGFpbDpcbiAgICAgICdDaXR5IGNsZXJrcyB2ZXJpZnkgcmVnaXN0ZXJlZCBhZGRyZXNzZXMgb24gcGV0aXRpb24gc2hlZXRzIGJlZm9yZSBwbGFjaW5nIGFuIGl0ZW0gb24gdGhlIENvdW5jaWwgYWdlbmRhLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvYWxpdGlvbl9icmlkZ2UnLFxuICAgIHRpdGxlOiAnQnVpbGQgQ29hbGl0aW9uIEJyaWRnZScsXG4gICAgY2F0ZWdvcnk6ICdjb2FsaXRpb24nLFxuICAgIGNvc3Q6IDIsXG4gICAgc2lnbmF0dXJlczogNzAsXG4gICAgbW9tZW50dW06IDEwLFxuICAgIGJ1aWxkc0JyaWRnZTogdHJ1ZSxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9jb2FsaXRpb24ucG5nJyxcbiAgICBzdW1tYXJ5OiAnVW5pdGUgYSBuZXcgY29tbXVuaXR5IGdyb3VwIGludG8geW91ciBtb3ZlbWVudC4gTXVsdGlwbGllcyBhbGwgZnV0dXJlIHNpZ25hdHVyZXMgKCsyNSUpIGFuZCBlYXJucyBDb3VuY2lsIGJhY2tpbmchJyxcbiAgICByZWFsV29ybGRUb29sOiAnU2hhcmVkIENvYWxpdGlvbiBBZ3JlZW1lbnQgJiBqb2ludCBmbHllcicsXG4gICAgcmVhbFdvcmxkRGV0YWlsOlxuICAgICAgJ0NvYWxpdGlvbnMgY29ubmVjdCBncm91cHMgd2l0aCBkaWZmZXJlbnQgZGFpbHkgY29uY2VybnMgYXJvdW5kIG9uZSBjbGVhciwgc2hhcmVkIHBvbGljeSBkZW1hbmQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncHVibGljX3dvcmtzaG9wJyxcbiAgICB0aXRsZTogJ1B1YmxpYy1FZHVjYXRpb24gV29ya3Nob3AnLFxuICAgIGNhdGVnb3J5OiAnZWR1Y2F0aW9uJyxcbiAgICBjb3N0OiAxLFxuICAgIHNpZ25hdHVyZXM6IDc1LFxuICAgIG1vbWVudHVtOiAxNCxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9ncmFzc3Jvb3RzLnBuZycsXG4gICAgc3VtbWFyeTogJ0hvc3QgYSBmYW1pbHktZnJpZW5kbHkgY29tbXVuaXR5IHRlYWNoLWluIGV4cGxhaW5pbmcgdGhlIGZhY3RzLCBidWRnZXQsIGFuZCBiZW5lZml0cyBvZiByZWZvcm0uJyxcbiAgICByZWFsV29ybGRUb29sOiAnUGxhaW4tbGFuZ3VhZ2UgZmFjdCBzaGVldCAmIFEmQSBuaWdodCcsXG4gICAgcmVhbFdvcmxkRGV0YWlsOlxuICAgICAgJ0NsZWFyIHB1YmxpYyBlZHVjYXRpb24gaGVscHMgZXZlcnlkYXkgcmVzaWRlbnRzIHVuZGVyc3RhbmQgcG9saWN5IGFuZCByZXNpc3QgbWlzaW5mb3JtYXRpb24uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndG93bl9oYWxsJyxcbiAgICB0aXRsZTogJ1Rvd24gSGFsbCBMaXN0ZW5pbmcgU2Vzc2lvbicsXG4gICAgY2F0ZWdvcnk6ICdlZHVjYXRpb24nLFxuICAgIGNvc3Q6IDIsXG4gICAgc2lnbmF0dXJlczogMTQ1LFxuICAgIG1vbWVudHVtOiAxNixcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9wZXRpdGlvbi5wbmcnLFxuICAgIHN1bW1hcnk6ICdJbnZpdGUgbmVpZ2hib3JzIHRvIHNoYXJlIHBlcnNvbmFsIHN0b3JpZXMgYW5kIGNvLXdyaXRlIHRoZSBmaW5hbCBwb2xpY3kgcHJvcG9zYWwuJyxcbiAgICByZWFsV29ybGRUb29sOiAnUHVibGljIGNvbW1lbnQgc2lnbi1pbiAmIGNvbW11bml0eSBhZ2VuZGEnLFxuICAgIHJlYWxXb3JsZERldGFpbDpcbiAgICAgICdMaXN0ZW5pbmcgc2Vzc2lvbnMgdHVybiBzY2F0dGVyZWQgY29tcGxhaW50cyBpbnRvIGNvbmNyZXRlLCBwcmFjdGljYWwgc29sdXRpb25zIGxhd21ha2VycyBjYW4gdm90ZSBvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd5b3V0aF9wb3N0ZXJzJyxcbiAgICB0aXRsZTogJ05laWdoYm9yaG9vZCBQb3N0ZXIgQmxpdHonLFxuICAgIGNhdGVnb3J5OiAnZ3Jhc3Nyb290cycsXG4gICAgY29zdDogMSxcbiAgICBzaWduYXR1cmVzOiA5NSxcbiAgICBtb21lbnR1bTogMTAsXG4gICAgaWNvbjogJ2Fzc2V0cy9zcHJpdGVzL2ljb25fZ3Jhc3Nyb290cy5wbmcnLFxuICAgIHN1bW1hcnk6ICdTdHVkZW50cyBhbmQgbG9jYWwgYXJ0aXN0cyBkZXNpZ24gYm9sZCB3aW5kb3cgcG9zdGVycyBmb3Igc2hvcHMsIGxpYnJhcmllcywgYW5kIGJ1cyBzaGVsdGVycy4nLFxuICAgIHJlYWxXb3JsZFRvb2w6ICdDb21tdW5pdHkgYnVsbGV0aW4gYm9hcmRzICYgdmlzdWFsIGZseWVycycsXG4gICAgcmVhbFdvcmxkRGV0YWlsOlxuICAgICAgJ01lbW9yYWJsZSB2aXN1YWwgcG9zdGVycyBtYWtlIGEgbG9jYWwgY2l2aWMgaXNzdWUgcmVjb2duaXphYmxlIGFjcm9zcyB0aGUgd2hvbGUgY2l0eS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwb2xpY3lfYnJpZWYnLFxuICAgIHRpdGxlOiAnSW5kZXBlbmRlbnQgUG9saWN5IEJyaWVmJyxcbiAgICBjYXRlZ29yeTogJ3BldGl0aW9uJyxcbiAgICBjb3N0OiAyLFxuICAgIHNpZ25hdHVyZXM6IDE3NSxcbiAgICBtb21lbnR1bTogOSxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9wZXRpdGlvbi5wbmcnLFxuICAgIHN1bW1hcnk6ICdQdWJsaXNoIGEgc2hvcnQsIHRyYW5zcGFyZW50IGNvc3QtYW5kLWJlbmVmaXQgcmVwb3J0IGFuc3dlcmluZyBDaXR5IENvdW5jaWwgYnVkZ2V0IHF1ZXN0aW9ucy4nLFxuICAgIHJlYWxXb3JsZFRvb2w6ICdPbmUtcGFnZSBtdW5pY2lwYWwgYnVkZ2V0IGFuYWx5c2lzJyxcbiAgICByZWFsV29ybGREZXRhaWw6XG4gICAgICAnTGF3bWFrZXJzIHJlbHkgb24gY2xlYXIgZmlzY2FsIHN1bW1hcmllcyB0byBzZWUgaG93IGEgcmVmb3JtIGNhbiBiZSBmdW5kZWQgcmVzcG9uc2libHkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnJpZGdlX3N1bW1pdCcsXG4gICAgdGl0bGU6ICdDcm9zcy1OZWlnaGJvcmhvb2QgU3VtbWl0JyxcbiAgICBjYXRlZ29yeTogJ2NvYWxpdGlvbicsXG4gICAgY29zdDogMixcbiAgICBzaWduYXR1cmVzOiA5MCxcbiAgICBtb21lbnR1bTogMTIsXG4gICAgYnVpbGRzQnJpZGdlOiB0cnVlLFxuICAgIGljb246ICdhc3NldHMvc3ByaXRlcy9pY29uX2NvYWxpdGlvbi5wbmcnLFxuICAgIHN1bW1hcnk6ICdCcmluZyB0d28gbmVpZ2hib3Job29kcyB0b2dldGhlciB0byBjb29yZGluYXRlIG91dHJlYWNoIGFuZCBmb3JnZSBhIG5ldyBDb2FsaXRpb24gQnJpZGdlLicsXG4gICAgcmVhbFdvcmxkVG9vbDogJ0pvaW50IG5laWdoYm9yaG9vZCBzdGVlcmluZyBjb21taXR0ZWUnLFxuICAgIHJlYWxXb3JsZERldGFpbDpcbiAgICAgICdXaGVuIG11bHRpcGxlIGRpc3RyaWN0cyBzcGVhayB0b2dldGhlciwgY2l0eSBvZmZpY2lhbHMgc2VlIGJyb2FkLCBjaXR5d2lkZSBzdXBwb3J0LicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgUk9BREJMT0NLX0VWRU5UUzogUm9hZGJsb2NrRXZlbnRbXSA9IFtcbiAge1xuICAgIGlkOiAnaG9zdGlsZV9vcmRpbmFuY2UnLFxuICAgIHRpdGxlOiAnSG9zdGlsZSBDaXR5IE9yZGluYW5jZScsXG4gICAgdHlwZTogJ0NpdHkgT3JkaW5hbmNlIFJvYWRibG9jaycsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnQSBzdWRkZW4gbXVuaWNpcGFsIG9yZGluYW5jZSByZXN0cmljdHMgcGV0aXRpb24gdGFibGVzIHdpdGhpbiAxMDAgZmVldCBvZiBwdWJsaWMgdHJhbnNpdCBzdG9wcyBhbmQgcGxhemFzLicsXG4gICAgcmVhbFdvcmxkRXhwbGFuYXRpb246XG4gICAgICAnQSBjaXR5IG9yZGluYW5jZSBpcyBhIGxvY2FsIGxhdyBwYXNzZWQgYnkgYSBjaXR5IGNvdW5jaWwuIENpdmljIGdyb3VwcyBvZnRlbiByZXNwb25kIHRocm91Z2ggbGVnYWwgYXBwZWFscyBvciBtb3Zpbmcgb3V0cmVhY2ggdG8gcGVybWl0dGVkIHB1YmxpYyB2ZW51ZXMuJyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbGVnYWxfYXBwZWFsJyxcbiAgICAgICAgdGl0bGU6ICdGaWxlIExlZ2FsIEFwcGVhbCAmIFJlbG9jYXRlIFRhYmxlcycsXG4gICAgICAgIGNvc3Q6IDIsXG4gICAgICAgIG1vbWVudHVtRGVsdGE6IDYsXG4gICAgICAgIHNpZ25hdHVyZXNEZWx0YTogNDUsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnU3BlbmQgMiBUUCB0byBjaGFsbGVuZ2UgdGhlIHVuZmFpciBydWxlIGFuZCBwYXJ0bmVyIHdpdGggbG9jYWwgc2hvcHMgZm9yIHBldGl0aW9uIHRhYmxlcy4nLFxuICAgICAgICBvdXRjb21lVGV4dDogJ1lvdXIgY2FsbSBsZWdhbCBwaXZvdCBrZXB0IHNpZ25hdHVyZXMgZmxvd2luZyBhbmQgaW1wcmVzc2VkIGxvY2FsIHJlcG9ydGVycyEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhYnNvcmJfb3JkaW5hbmNlJyxcbiAgICAgICAgdGl0bGU6ICdQYXVzZSBUYWJsaW5nIFVudGlsIENsYXJpZmllZCcsXG4gICAgICAgIGNvc3Q6IDAsXG4gICAgICAgIG1vbWVudHVtRGVsdGE6IC0xOCxcbiAgICAgICAgc2lnbmF0dXJlc0RlbHRhOiAwLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1NwZW5kIDAgVFAuIEF2b2lkIGNvbmZsaWN0IGZvciBub3csIGJ1dCBsb3NlIDE4JSBNb21lbnR1bSBhcyBvdXRyZWFjaCBzbG93cy4nLFxuICAgICAgICBvdXRjb21lVGV4dDogJ091dHJlYWNoIHN0YWxsZWQgZm9yIHRoZSBxdWFydGVyIHdoaWxlIHZvbHVudGVlcnMgd2FpdGVkIGZvciBuZXcgcnVsZXMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAncGVybWl0X2RlbGF5JyxcbiAgICB0aXRsZTogJ0NpdHkgSGFsbCBQZXJtaXQgRGVsYXknLFxuICAgIHR5cGU6ICdBZG1pbmlzdHJhdGl2ZSBIdXJkbGUnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ09mZmljaWFscyB1bmV4cGVjdGVkbHkgZGVsYXkgeW91ciBwYXJrIHJhbGx5IHBlcm1pdCBieSBzaXggd2Vla3MsIHRocmVhdGVuaW5nIHRvIGRlZmxhdGUgdm9sdW50ZWVyIGVuZXJneS4nLFxuICAgIHJlYWxXb3JsZEV4cGxhbmF0aW9uOlxuICAgICAgJ01vdmVtZW50cyBvZnRlbiBmYWNlIHNsb3cgcGFwZXJ3b3JrIG9yIHNjaGVkdWxpbmcgZGVsYXlzLiBEaXNjaXBsaW5lZCBub252aW9sZW50IHN0cmF0ZWdpc3RzIHBpdm90IHRvIGRlY2VudHJhbGl6ZWQgbmVpZ2hib3Job29kIGFjdGlvbnMgc28gbW9tZW50dW0gbmV2ZXIgc3RvcHMuJyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY291bnRlcl9yYWxseScsXG4gICAgICAgIHRpdGxlOiAnTm9udmlvbGVudCBQb3JjaCAmIFNpZGV3YWxrIFZpZ2lscycsXG4gICAgICAgIGNvc3Q6IDEsXG4gICAgICAgIG1vbWVudHVtRGVsdGE6IDEwLFxuICAgICAgICBzaWduYXR1cmVzRGVsdGE6IDM1LFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1NwZW5kIDEgVFAgdG8gcGl2b3QgdG8gc21hbGwsIHBlcm1pdC1mcmVlIG5laWdoYm9yaG9vZCBsaXN0ZW5pbmcgY2lyY2xlcy4nLFxuICAgICAgICBvdXRjb21lVGV4dDogJ05laWdoYm9ycyBnYXRoZXJlZCBwZWFjZWZ1bGx5IG9uIHBvcmNoZXMgYWNyb3NzIHRoZSBjaXR5LCBib29zdGluZyBNb21lbnR1bSEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3YWl0X3Blcm1pdCcsXG4gICAgICAgIHRpdGxlOiAnV2FpdCBmb3IgdGhlIFBhcGVyd29yaycsXG4gICAgICAgIGNvc3Q6IDAsXG4gICAgICAgIG1vbWVudHVtRGVsdGE6IC0xNSxcbiAgICAgICAgc2lnbmF0dXJlc0RlbHRhOiAwLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1NwZW5kIDAgVFAuIFdhaXQgcXVpZXRseSwgbG9zaW5nIDE1JSBNb21lbnR1bS4nLFxuICAgICAgICBvdXRjb21lVGV4dDogJ1NldmVyYWwgdm9sdW50ZWVycyBkcmlmdGVkIGF3YXkgZHVyaW5nIHRoZSBsb25nIGRlbGF5LicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ21lZGlhX21pc2luZm8nLFxuICAgIHRpdGxlOiAnTWlzbGVhZGluZyBPcC1FZCBDYW1wYWlnbicsXG4gICAgdHlwZTogJ1B1YmxpYyBJbmZvcm1hdGlvbiBIdXJkbGUnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ0FuIGFub255bW91cyBmbHllciBjbGFpbXMgeW91ciByZWZvcm0gd2lsbCBkb3VibGUgbG9jYWwgZmVlcyBhbmQgc2h1dCBkb3duIG5laWdoYm9yaG9vZCBzZXJ2aWNlcy4nLFxuICAgIHJlYWxXb3JsZEV4cGxhbmF0aW9uOlxuICAgICAgJ1doZW4gcHVibGljIGRlYmF0ZXMgaGVhdCB1cCwgbWlzbGVhZGluZyBjbGFpbXMgY2FuIGNvbmZ1c2Ugdm90ZXJzLiBGYWN0LWJhc2VkIGNvbW11bml0eSBzaGVldHMgd2l0aCB0cmFuc3BhcmVudCBudW1iZXJzIHJlYnVpbGQgcHVibGljIHRydXN0LicsXG4gICAgY2hvaWNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2ZhY3Rfc2hlZXQnLFxuICAgICAgICB0aXRsZTogJ0xhdW5jaCBQbGFpbi1MYW5ndWFnZSBGYWN0LVNoZWV0IEJsaXR6JyxcbiAgICAgICAgY29zdDogMixcbiAgICAgICAgbW9tZW50dW1EZWx0YTogOCxcbiAgICAgICAgc2lnbmF0dXJlc0RlbHRhOiA2NSxcbiAgICAgICAgZGVzY3JpcHRpb246ICdTcGVuZCAyIFRQIHRvIGRpc3RyaWJ1dGUgY2xlYXIsIHZlcmlmaWVkIGJ1ZGdldCBmYWN0cyB0byBldmVyeSBuZWlnaGJvcmhvb2QuJyxcbiAgICAgICAgb3V0Y29tZVRleHQ6ICdDbGVhciBmYWN0cyB3b24gYmFjayB1bmRlY2lkZWQgZmFtaWxpZXMgYW5kIGJyb3VnaHQgaW4gbmV3IHNpZ25hdHVyZXMhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaWdub3JlX21pc2luZm8nLFxuICAgICAgICB0aXRsZTogJ0lnbm9yZSB0aGUgUnVtb3JzJyxcbiAgICAgICAgY29zdDogMCxcbiAgICAgICAgbW9tZW50dW1EZWx0YTogLTIwLFxuICAgICAgICBzaWduYXR1cmVzRGVsdGE6IC0zMCxcbiAgICAgICAgZGVzY3JpcHRpb246ICdTcGVuZCAwIFRQLiBTYXZlIHBvaW50cywgYnV0IGNvbmZ1c2lvbiBjb3N0cyAyMCUgTW9tZW50dW0gYW5kIDMwIFNpZ25hdHVyZXMuJyxcbiAgICAgICAgb3V0Y29tZVRleHQ6ICdVbmFuc3dlcmVkIHJ1bW9ycyBtYWRlIHNldmVyYWwgcmVzaWRlbnRzIGhlc2l0YXRlIHRvIHNpZ24uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2lnbmF0dXJlX2F1ZGl0JyxcbiAgICB0aXRsZTogJ1N0cmljdCBCYWxsb3QgU2lnbmF0dXJlIEF1ZGl0JyxcbiAgICB0eXBlOiAnTGVnYWwgVmVyaWZpY2F0aW9uIFJvYWRibG9jaycsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnVGhlIENpdHkgQ2xlcmsgYW5ub3VuY2VzIGEgc3RyaWN0IGxpbmUtYnktbGluZSByZXZpZXcgb2YgYWxsIHBldGl0aW9uIGFkZHJlc3NlcyBhbmQgZGF0ZXMuJyxcbiAgICByZWFsV29ybGRFeHBsYW5hdGlvbjpcbiAgICAgICdJbiByZWFsIGJhbGxvdCBpbml0aWF0aXZlcywgY2xlcmtzIHJlamVjdCBpbmNvbXBsZXRlIGxpbmVzLiBPcmdhbml6ZXJzIHRyYWluIHZvbHVudGVlcnMgdG8gZG91YmxlLWNoZWNrIGV2ZXJ5IHNpZ25hdHVyZSBzaGVldCBiZWZvcmUgc3VibWlzc2lvbi4nLFxuICAgIGNob2ljZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd2ZXJpZnlfdGVhbScsXG4gICAgICAgIHRpdGxlOiAnT3JnYW5pemUgVm9sdW50ZWVyIFZlcmlmaWNhdGlvbiBOaWdodCcsXG4gICAgICAgIGNvc3Q6IDEsXG4gICAgICAgIG1vbWVudHVtRGVsdGE6IDYsXG4gICAgICAgIHNpZ25hdHVyZXNEZWx0YTogNTAsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnU3BlbmQgMSBUUCB0byByZXZpZXcgc2hlZXRzIGNsZWFubHkgYW5kIGNvbGxlY3QgZnJlc2ggYmFja3VwIHNpZ25hdHVyZXMuJyxcbiAgICAgICAgb3V0Y29tZVRleHQ6ICdZb3VyIHZlcmlmaWNhdGlvbiB0ZWFtIHBhc3NlZCB0aGUgYXVkaXQgd2l0aCBmbHlpbmcgY29sb3JzIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3N1Ym1pdF91bmNoZWNrZWQnLFxuICAgICAgICB0aXRsZTogJ1N1Ym1pdCBTaGVldHMgV2l0aG91dCBSZXZpZXcnLFxuICAgICAgICBjb3N0OiAwLFxuICAgICAgICBtb21lbnR1bURlbHRhOiAtMTIsXG4gICAgICAgIHNpZ25hdHVyZXNEZWx0YTogLTcwLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1NwZW5kIDAgVFAuIFNldmVyYWwgaW5jb21wbGV0ZSBwYWdlcyBhcmUgZGlzcXVhbGlmaWVkICgtNzAgU2lnbmF0dXJlcywgLTEyJSBNb21lbnR1bSkuJyxcbiAgICAgICAgb3V0Y29tZVRleHQ6ICdEb3plbnMgb2YgbWVzc3kgbGluZXMgd2VyZSByZWplY3RlZCBkdXJpbmcgdGhlIGNsZXJrIHJldmlldy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdidWRnZXRfZnJlZXplJyxcbiAgICB0aXRsZTogJ0NvbW1pdHRlZSBBZ2VuZGEgQm90dGxlbmVjaycsXG4gICAgdHlwZTogJ0xlZ2lzbGF0aXZlIFJvYWRibG9jaycsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnQSBjb3VuY2lsIGNvbW1pdHRlZSB2b3RlcyB0byBwb3N0cG9uZSBwdWJsaWMgZGlzY3Vzc2lvbiBvZiBuZXcgcmVmb3JtcyB1bnRpbCBuZXh0IGZpc2NhbCB5ZWFyLicsXG4gICAgcmVhbFdvcmxkRXhwbGFuYXRpb246XG4gICAgICAnQmlsbHMgb2Z0ZW4gc3RhbGwgaW4gY29tbWl0dGVlLiBBdHRlbmRpbmcgb3BlbiBwdWJsaWMtY29tbWVudCBob3VycyBhbmQgYnJpbmdpbmcgY29hbGl0aW9uIHBhcnRuZXJzIGtlZXBzIHRoZSBwcm9wb3NhbCBvbiB0aGUgb2ZmaWNpYWwgY2FsZW5kYXIuJyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncHVibGljX2NvbW1lbnQnLFxuICAgICAgICB0aXRsZTogJ1BhY2sgdGhlIE9wZW4gUHVibGljLUNvbW1lbnQgSG91cicsXG4gICAgICAgIGNvc3Q6IDIsXG4gICAgICAgIG1vbWVudHVtRGVsdGE6IDEyLFxuICAgICAgICBzaWduYXR1cmVzRGVsdGE6IDYwLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1NwZW5kIDIgVFAgdG8gY29vcmRpbmF0ZSAyLW1pbnV0ZSByZXNwZWN0ZnVsIHRlc3RpbW9uaWVzIGZyb20gZXZlcnkgZGlzdHJpY3QuJyxcbiAgICAgICAgb3V0Y29tZVRleHQ6ICdEb3plbnMgb2YgY2FsbSwgcHJlcGFyZWQgY2l0aXplbnMgcGVyc3VhZGVkIHRoZSBjb21taXR0ZWUgdG8gcmVzdG9yZSB0aGUgaGVhcmluZyEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3YWl0X2NvbW1pdHRlZScsXG4gICAgICAgIHRpdGxlOiAnQWNjZXB0IHRoZSBQb3N0cG9uZW1lbnQnLFxuICAgICAgICBjb3N0OiAwLFxuICAgICAgICBtb21lbnR1bURlbHRhOiAtMTgsXG4gICAgICAgIHNpZ25hdHVyZXNEZWx0YTogMCxcbiAgICAgICAgZGVzY3JpcHRpb246ICdTcGVuZCAwIFRQLiBNb21lbnR1bSBkcm9wcyBieSAxOCUgd2hpbGUgdGhlIGJpbGwgc2l0cyBvbiBhIHNoZWxmLicsXG4gICAgICAgIG91dGNvbWVUZXh0OiAnU3VwcG9ydGVycyBncmV3IGZydXN0cmF0ZWQgd2FpdGluZyBmb3IgdGhlIGNvbW1pdHRlZSB0byBhY3QuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX0VYUExBSU5FUlM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRFeHBsYWluZXI+ID0ge1xuICBjb2FsaXRpb25fYnJpZGdlOiB7XG4gICAgaWQ6ICdjb2FsaXRpb25fYnJpZGdlJyxcbiAgICBraWNrZXI6ICdOZXcgQ29uY2VwdCBcdTAwQjcgQ29hbGl0aW9uIEJ1aWxkaW5nJyxcbiAgICB0aXRsZTogJ1lvdSBCdWlsdCBZb3VyIEZpcnN0IENvYWxpdGlvbiBCcmlkZ2UhJyxcbiAgICBib2R5OiAnQSBjb2FsaXRpb24gY29ubmVjdHMgZGlmZmVyZW50IGNvbW11bml0eSBncm91cHNcdTIwMTRsaWtlIHBhcmVudHMsIHRlYWNoZXJzLCByaWRlcnMsIGFuZCBzdHVkZW50c1x1MjAxNGFyb3VuZCBvbmUgc2hhcmVkIGdvYWwuIEV2ZXJ5IGJyaWRnZSB5b3UgYnVpbGQgbXVsdGlwbGllcyB5b3VyIGZ1dHVyZSBCYWxsb3QgU2lnbmF0dXJlcyBieSArMjUlIGFuZCBlYXJucyB5b3Ugc3Ryb25nZXIgYmFja2luZyBhdCBDaXR5IENvdW5jaWwhJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ0hpc3RvcmljIGNpdmljIG1vdmVtZW50cyByYXJlbHkgc3VjY2VlZCBhbG9uZS4gV2hlbiBuZWlnaGJvcmhvb2RzIGxpbmsgYXJtcywgbGF3bWFrZXJzIHNlZSB0aGF0IHJlZm9ybSBoZWxwcyB0aGUgZW50aXJlIGNpdHkuJyxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9jb2FsaXRpb24ucG5nJyxcbiAgfSxcbiAgcm9hZGJsb2NrX2ludHJvOiB7XG4gICAgaWQ6ICdyb2FkYmxvY2tfaW50cm8nLFxuICAgIGtpY2tlcjogJ05ldyBDb25jZXB0IFx1MDBCNyBUYWN0aWNhbCBQaXZvdCcsXG4gICAgdGl0bGU6ICdBIExlZ2FsIFJvYWRibG9jayBIYXMgU3RydWNrIScsXG4gICAgYm9keTogJ1JlYWwgY2l2aWMgbW92ZW1lbnRzIGZhY2UgdW5leHBlY3RlZCBodXJkbGVzIGxpa2UgcGVybWl0IGRlbGF5cywgcmVzdHJpY3RpdmUgY2l0eSBvcmRpbmFuY2VzLCBvciBydW1vcnMuIFNwZW5kIFRhY3RpY2FsIFBvaW50cyAoVFApIHRvIHBpdm90IHBlYWNlZnVsbHkgYW5kIHByb3RlY3QgeW91ciBNb21lbnR1bSEnLFxuICAgIHJlYWxXb3JsZENvbm5lY3Rpb246XG4gICAgICAnU29jaW9sb2dpc3RzIGNhbGwgdGhpcyBcInN0cmF0ZWdpYyBhZGFwdGF0aW9uXCJcdTIwMTR1c2luZyBkaXNjaXBsaW5lZCwgbm9udmlvbGVudCBwbGFubmluZyB0byB0dXJuIHNldGJhY2tzIGludG8gcmVuZXdlZCBwdWJsaWMgc3VwcG9ydC4nLFxuICAgIGljb246ICdhc3NldHMvc3ByaXRlcy9pY29uX3JvYWRibG9jay5wbmcnLFxuICB9LFxuICB2b3RlX3JlYWR5OiB7XG4gICAgaWQ6ICd2b3RlX3JlYWR5JyxcbiAgICBraWNrZXI6ICdNaWxlc3RvbmUgUmVhY2hlZCBcdTAwQjcgQmFsbG90IFRocmVzaG9sZCcsXG4gICAgdGl0bGU6ICcxLDAwMCBWZXJpZmllZCBTaWduYXR1cmVzIENvbGxlY3RlZCEnLFxuICAgIGJvZHk6ICdZb3UgaGF2ZSBlbm91Z2ggcHVibGljIHN1cHBvcnQgdG8gdHJpZ2dlciB0aGUgb2ZmaWNpYWwgQ2l0eSBDb3VuY2lsIExlZ2lzbGF0aXZlIFZvdGUhIENsaWNrIFwiQ2FsbCBMZWdpc2xhdGl2ZSBWb3RlXCIgd2hlbmV2ZXIgeW91IGZlZWwgcmVhZHlcdTIwMTRvciBzcGVuZCBhIHF1YXJ0ZXIgYnVpbGRpbmcgb25lIG1vcmUgQ29hbGl0aW9uIEJyaWRnZSB0byBsb2NrIGluIGV4dHJhIENvdW5jaWwgdm90ZXMuJyxcbiAgICByZWFsV29ybGRDb25uZWN0aW9uOlxuICAgICAgJ09uY2UgYSBjaXZpYyBwZXRpdGlvbiBwYXNzZXMgaXRzIHZlcmlmaWVkIHNpZ25hdHVyZSB0aHJlc2hvbGQsIHRoZSBDaXR5IENvdW5jaWwgbXVzdCBwbGFjZSB0aGUgcmVmb3JtIG9uIHRoZSBwdWJsaWMgaGVhcmluZyBkb2NrZXQuJyxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvY2l2aWNfZW1ibGVtLnBuZycsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfRU5UUklFUzogR2xvc3NhcnlFbnRyeVtdID0gW1xuICB7XG4gICAgdGVybTogJ0NvYWxpdGlvbicsXG4gICAgY2F0ZWdvcnk6ICdPcmdhbml6aW5nJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgcGFydG5lcnNoaXAgYmV0d2VlbiBkaWZmZXJlbnQgY29tbXVuaXR5IGdyb3VwcyB3aG8gdGVhbSB1cCB0byBzdXBwb3J0IG9uZSBzaGFyZWQgcHVibGljIGdvYWwuJyxcbiAgICBleGFtcGxlOiAnRXhhbXBsZTogUGFyZW50cywgdGVhY2hlcnMsIGFuZCBidXMgcmlkZXJzIHVuaXRpbmcgZm9yIGNsZWFuZXIgc2Nob29sLXpvbmUgYWlyLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQ2l0eSBPcmRpbmFuY2UnLFxuICAgIGNhdGVnb3J5OiAnTG9jYWwgTGF3JyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0FuIG9mZmljaWFsIGxvY2FsIGxhdyBwYXNzZWQgYnkgYSBjaXR5IGNvdW5jaWwgdGhhdCBzZXRzIHJ1bGVzIGZvciBuZWlnaGJvcmhvb2RzLCB0cmFuc2l0LCBwYXJrcywgb3IgZnVuZGluZy4nLFxuICAgIGV4YW1wbGU6ICdFeGFtcGxlOiBBIGNpdHkgb3JkaW5hbmNlIHNldHRpbmcgY2xlYW4tYWlyIHN0YW5kYXJkcyBmb3IgbXVuaWNpcGFsIGJ1c2VzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnTGVnYWwgUGV0aXRpb24nLFxuICAgIGNhdGVnb3J5OiAnQ2l2aWMgVG9vbCcsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIGZvcm1hbCB3cml0dGVuIHJlcXVlc3Qgc2lnbmVkIGJ5IHJlc2lkZW50cyBhc2tpbmcgbGF3bWFrZXJzIHRvIHZvdGUgb24gYSBzcGVjaWZpYyByZWZvcm0gb3IgcG9saWN5LicsXG4gICAgZXhhbXBsZTogJ0V4YW1wbGU6IENvbGxlY3RpbmcgMSwwMDAgdmVyaWZpZWQgcmVzaWRlbnQgc2lnbmF0dXJlcyB0byB0cmlnZ2VyIGEgQ2l0eSBDb3VuY2lsIGhlYXJpbmcuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdOb252aW9sZW50IFN0cmF0ZWd5JyxcbiAgICBjYXRlZ29yeTogJ1N0cmF0ZWd5JyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0Rpc2NpcGxpbmVkLCBwZWFjZWZ1bCBtZXRob2RzXHUyMDE0bGlrZSB3b3Jrc2hvcHMsIHBldGl0aW9ucywgdmlnaWxzLCBhbmQgcHVibGljIHRlc3RpbW9ueVx1MjAxNHVzZWQgdG8gcGVyc3VhZGUgY29tbXVuaXRpZXMgYW5kIHdpbiBsYXN0aW5nIHJlZm9ybS4nLFxuICAgIGV4YW1wbGU6ICdFeGFtcGxlOiBIb3N0aW5nIHBlYWNlZnVsIHNpZGV3YWxrIGxpc3RlbmluZyBjaXJjbGVzIHdoZW4gYSBwYXJrIHBlcm1pdCBpcyBkZWxheWVkLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnUmVzb3VyY2UgTW9iaWxpemF0aW9uJyxcbiAgICBjYXRlZ29yeTogJ1NvY2lvbG9neScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdIb3cgYSBjaXZpYyBtb3ZlbWVudCBnYXRoZXJzIGFuZCBvcmdhbml6ZXMgdGltZSwgdm9sdW50ZWVycywgaW5mb3JtYXRpb24sIGFuZCBhbGxpYW5jZXMgdG8gdHVybiBldmVyeWRheSBjb25jZXJucyBpbnRvIGFjdGlvbi4nLFxuICAgIGV4YW1wbGU6ICdFeGFtcGxlOiBNYW5hZ2luZyBUYWN0aWNhbCBQb2ludHMgYW5kIHZvbHVudGVlcnMgYWNyb3NzIGEgNS15ZWFyIHRpbWVsaW5lLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnR3Jhc3Nyb290cyBPcmdhbml6aW5nJyxcbiAgICBjYXRlZ29yeTogJ09yZ2FuaXppbmcnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQnVpbGRpbmcgYSBtb3ZlbWVudCBmcm9tIHRoZSBncm91bmQgdXAgdGhyb3VnaCBldmVyeWRheSBuZWlnaGJvcnMgcmF0aGVyIHRoYW4gYmlnIGluc3RpdHV0aW9ucy4nLFxuICAgIGV4YW1wbGU6ICdFeGFtcGxlOiBCbG9jayBjYXB0YWlucyBrbm9ja2luZyBvbiBkb29ycyB0byBpbnZpdGUgbmVpZ2hib3JzIHRvIGEgdG93biBoYWxsLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnUHVibGljIENvbW1lbnQnLFxuICAgIGNhdGVnb3J5OiAnTG9jYWwgTGF3JyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1NjaGVkdWxlZCB0aW1lIGF0IGEgQ2l0eSBDb3VuY2lsIG9yIHNjaG9vbCBib2FyZCBtZWV0aW5nIHdoZXJlIGFueSByZXNpZGVudCBjYW4gc3BlYWsgZGlyZWN0bHkgdG8gZWxlY3RlZCBvZmZpY2lhbHMuJyxcbiAgICBleGFtcGxlOiAnRXhhbXBsZTogQSBzdHVkZW50IHNoYXJpbmcgYSAyLW1pbnV0ZSBzcGVlY2ggb24gd2h5IGV2ZW5pbmcgbGlicmFyeSBob3VycyBoZWxwIHdpdGggaG9tZXdvcmsuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdUYWN0aWNhbCBQaXZvdCcsXG4gICAgY2F0ZWdvcnk6ICdTdHJhdGVneScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdRdWlja2x5IGFkanVzdGluZyB5b3VyIGNhbXBhaWduIHBsYW4gd2hlbiBhIGxlZ2FsIGh1cmRsZSBvciBzZXRiYWNrIGFwcGVhcnMgc28geW91ciBtb3ZlbWVudCBrZWVwcyBpdHMgZW5lcmd5LicsXG4gICAgZXhhbXBsZTogJ0V4YW1wbGU6IE1vdmluZyBwZXRpdGlvbiB0YWJsZXMgdG8gZnJpZW5kbHkgbG9jYWwgc3RvcmVmcm9udHMgYWZ0ZXIgYSBwbGF6YSBydWxlIGNoYW5nZXMuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogeyBzdGVwOiBudW1iZXI7IGxhYmVsOiBzdHJpbmc7IHRleHQ6IHN0cmluZyB9W10gPSBbXG4gIHtcbiAgICBzdGVwOiAxLFxuICAgIGxhYmVsOiAnU3RlcCAxIG9mIDQgXHUwMEI3IFlvdXIgNS1ZZWFyIE1pc3Npb24nLFxuICAgIHRleHQ6ICdXZWxjb21lLCBDaXZpYyBTdHJhdGVnaXN0ISBHdWlkZSB5b3VyIG1vdmVtZW50IGFjcm9zcyA1IHllYXJzICgyMCBxdWFydGVycykuIEdhdGhlciAxLDAwMCBCYWxsb3QgU2lnbmF0dXJlcyBhbmQgcGFzcyB0aGUgQ2l0eSBDb3VuY2lsIFZvdGUgYmVmb3JlIFllYXIgNSBlbmRzLicsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAyLFxuICAgIGxhYmVsOiAnU3RlcCAyIG9mIDQgXHUwMEI3IFRyYWNrIFlvdXIgUmVzb3VyY2VzJyxcbiAgICB0ZXh0OiAnV2F0Y2ggdGhlIHRvcCBiYXI6IFRhY3RpY2FsIFBvaW50cyAoVFApIHBheSBmb3IgY2FyZHMsIE1vbWVudHVtIGtlZXBzIHRoZSBtb3ZlbWVudCBhbGl2ZSAobmV2ZXIgbGV0IGl0IGhpdCAwJSksIGFuZCBDb2FsaXRpb24gQnJpZGdlcyBtdWx0aXBseSB5b3VyIHNpZ25hdHVyZXMgYnkgKzI1JSBlYWNoIScsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAzLFxuICAgIGxhYmVsOiAnU3RlcCAzIG9mIDQgXHUwMEI3IFBsYXkgWW91ciBGaXJzdCBTdHJhdGVneSBDYXJkJyxcbiAgICB0ZXh0OiAnVHJ5IGl0IG5vdyEgQ2xpY2sgYW55IGhpZ2hsaWdodGVkIFN0cmF0ZWd5IENhcmQgYmVsb3cgdG8gbW9iaWxpemUgbmVpZ2hib3JzIGFuZCBzdGFtcCBZZWFyIDEgXHUwMEI3IFExIG9uIHlvdXIgdGltZWxpbmUuJyxcbiAgfSxcbiAge1xuICAgIHN0ZXA6IDQsXG4gICAgbGFiZWw6ICdTdGVwIDQgb2YgNCBcdTAwQjcgQWR2YW5jZSAmIFBpdm90JyxcbiAgICB0ZXh0OiAnR3JlYXQgd29yayEgUGxheSBhbm90aGVyIGNhcmQgaWYgeW91IGhhdmUgVFAgbGVmdCwgb3IgY2xpY2sgXCJBZHZhbmNlIFF1YXJ0ZXJcIiB0byByZWZyZXNoIFRQIGFuZCBkcmF3IG5ldyBjYXJkcy4gS2VlcCAxXHUyMDEzMiBUUCByZWFkeSB3aGVuIExlZ2FsIFJvYWRibG9ja3Mgc3RyaWtlIScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVEVTVElNT05ZX09QVElPTlMgPSBbXG4gIHtcbiAgICBpZDogJ3BlcnNvbmFsX3N0b3JpZXMnLFxuICAgIHRpdGxlOiAnU2hhcmUgQ29tbXVuaXR5IFN0b3JpZXMnLFxuICAgIGRlc2NyaXB0aW9uOiAnSW52aXRlIGZhbWlsaWVzIGFuZCBzdHVkZW50cyB0byBzcGVhayBmcm9tIHRoZSBoZWFydCBhYm91dCBob3cgdGhpcyByZWZvcm0gaW1wcm92ZXMgZGFpbHkgbGlmZS4nLFxuICAgIGJvbnVzQXllczogMSxcbiAgICByZWFsV29ybGQ6ICdQZXJzb25hbCBzdG9yaWVzIGhlbHAgbGF3bWFrZXJzIHVuZGVyc3RhbmQgdGhlIGh1bWFuIGltcGFjdCBiZWhpbmQgcG9saWN5IHN0YXRpc3RpY3MuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnVkZ2V0X2RhdGEnLFxuICAgIHRpdGxlOiAnUHJlc2VudCBUcmFuc3BhcmVudCBDb3N0LUJlbmVmaXQgRGF0YScsXG4gICAgZGVzY3JpcHRpb246ICdXYWxrIHRoZSBDb3VuY2lsIHRocm91Z2ggeW91ciB2ZXJpZmllZCBidWRnZXQgYnJpZWYgc2hvd2luZyBsb25nLXRlcm0gc2F2aW5ncyBmb3IgdGhlIGNpdHkuJyxcbiAgICBib251c0F5ZXM6IDEsXG4gICAgcmVhbFdvcmxkOiAnQ2xlYXIgZmlzY2FsIGRhdGEgcmVhc3N1cmVzIGNhdXRpb3VzIGNvdW5jaWwgbWVtYmVycyB0aGF0IGEgcmVmb3JtIGlzIHByYWN0aWNhbC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb2FsaXRpb25fc3RhdGVtZW50JyxcbiAgICB0aXRsZTogJ0RlbGl2ZXIgSm9pbnQgQ29hbGl0aW9uIFN0YXRlbWVudCcsXG4gICAgZGVzY3JpcHRpb246ICdMZWFkZXJzIGZyb20gZXZlcnkgY29ubmVjdGVkIGNvbW11bml0eSBncm91cCBzdGFuZCB0b2dldGhlciBhdCB0aGUgcG9kaXVtIHRvIHJlYWQgb25lIHVuaWZpZWQgZGVtYW5kLicsXG4gICAgYm9udXNBeWVzOiAyLFxuICAgIHJlcXVpcmVzQnJpZGdlczogMixcbiAgICByZWFsV29ybGQ6ICdBIGJyb2FkIGNvYWxpdGlvbiBzcGVha2luZyB3aXRoIG9uZSB2b2ljZSBpcyBvbmUgb2YgdGhlIHN0cm9uZ2VzdCBzaWduYWxzIGluIGxvY2FsIGRlbW9jcmFjeS4nLFxuICB9LFxuXTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNsYXNzIENpdmljQXVkaW9Db250cm9sbGVyIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnYnJpZGdlc190b19yZWZvcm1fbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyB1bmxvY2tBbmRTdGFydEJnbSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2NpdmljX21hcmNoLm1wMycsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogOTAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBwcml2YXRlIHBsYXlUb25lKFxuICAgIGZyZXE6IG51bWJlcixcbiAgICBkdXJhdGlvbjogbnVtYmVyLFxuICAgIHR5cGU6IE9zY2lsbGF0b3JUeXBlID0gJ3RyaWFuZ2xlJyxcbiAgICB2b2x1bWUgPSAwLjIyLFxuICAgIGRlbGF5ID0gMCxcbiAgICBzbGlkZVRvPzogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lICsgZGVsYXk7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgIGlmIChzbGlkZVRvKSB7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoc2xpZGVUbywgbm93ICsgZHVyYXRpb24pO1xuICAgIH1cblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHZvbHVtZSwgbm93ICsgMC4wMTUpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgZHVyYXRpb24pO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgZHVyYXRpb24gKyAwLjAyKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSg1MjAsIDAuMDYsICd0cmlhbmdsZScsIDAuMTQsIDAsIDY0MCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNhcmQoKTogdm9pZCB7XG4gICAgLy8gQ3Jpc3AgZWRpdG9yaWFsIHN0YW1wICsgd2FybSBtYXJpbWJhIHRyaWFkXG4gICAgdGhpcy5wbGF5VG9uZSgzMzAsIDAuMTIsICd0cmlhbmdsZScsIDAuMiwgMCk7XG4gICAgdGhpcy5wbGF5VG9uZSg0NDAsIDAuMTQsICd0cmlhbmdsZScsIDAuMTgsIDAuMDUpO1xuICAgIHRoaXMucGxheVRvbmUoNTU0LjM3LCAwLjE4LCAnc2luZScsIDAuMTYsIDAuMSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUJyaWRnZUJ1aWx0KCk6IHZvaWQge1xuICAgIC8vIEFzY2VuZGluZyBkaWduaWZpZWQgZmlmdGhzIGFycGVnZ2lvXG4gICAgY29uc3Qgbm90ZXMgPSBbMjkzLjY2LCA0NDAsIDU4Ny4zMywgNzM5Ljk5XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmLCBpKSA9PiB7XG4gICAgICB0aGlzLnBsYXlUb25lKGYsIDAuMjYsICd0cmlhbmdsZScsIDAuMjIsIGkgKiAwLjA3KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QWR2YW5jZVF1YXJ0ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSgyNjEuNjMsIDAuMTEsICdzaW5lJywgMC4xOCwgMCk7XG4gICAgdGhpcy5wbGF5VG9uZSgzOTIuMCwgMC4xNiwgJ3RyaWFuZ2xlJywgMC4yLCAwLjA3KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Um9hZGJsb2NrQWxlcnQoKTogdm9pZCB7XG4gICAgLy8gUmVzb25hbnQgd29vZGVuIGdhdmVsIHRodWQgKyB0ZW5zZSB0d28tdG9uZSBicmFzcyB3YXJuaW5nXG4gICAgdGhpcy5wbGF5VG9uZSgxMzAsIDAuMTgsICdzYXd0b290aCcsIDAuMiwgMCwgNzIpO1xuICAgIHRoaXMucGxheVRvbmUoMjMzLjA4LCAwLjIyLCAndHJpYW5nbGUnLCAwLjIsIDAuMTIpO1xuICAgIHRoaXMucGxheVRvbmUoMjA3LjY1LCAwLjMsICd0cmlhbmdsZScsIDAuMjIsIDAuMjYpO1xuICB9XG5cbiAgcHVibGljIHBsYXlQaXZvdFN1Y2Nlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSgzNDkuMjMsIDAuMTQsICd0cmlhbmdsZScsIDAuMiwgMCk7XG4gICAgdGhpcy5wbGF5VG9uZSg0NDAuMCwgMC4xNiwgJ3RyaWFuZ2xlJywgMC4yLCAwLjA2KTtcbiAgICB0aGlzLnBsYXlUb25lKDUyMy4yNSwgMC4yNCwgJ3NpbmUnLCAwLjIyLCAwLjEyKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VmljdG9yeUZhbmZhcmUoKTogdm9pZCB7XG4gICAgY29uc3QgY2hvcmQgPSBbMjYxLjYzLCAzMjkuNjMsIDM5Mi4wLCA1MjMuMjUsIDY1OS4yNV07XG4gICAgY2hvcmQuZm9yRWFjaCgoZiwgaSkgPT4ge1xuICAgICAgdGhpcy5wbGF5VG9uZShmLCAwLjQ1LCAndHJpYW5nbGUnLCAwLjIsIGkgKiAwLjA4KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RGVmZWF0Q2FkZW5jZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlUb25lKDMyOS42MywgMC4yNSwgJ3NpbmUnLCAwLjE4LCAwKTtcbiAgICB0aGlzLnBsYXlUb25lKDI5My42NiwgMC4yNSwgJ3NpbmUnLCAwLjE4LCAwLjE4KTtcbiAgICB0aGlzLnBsYXlUb25lKDI0Ni45NCwgMC40LCAndHJpYW5nbGUnLCAwLjIsIDAuMzYpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBjaXZpY0F1ZGlvID0gbmV3IENpdmljQXVkaW9Db250cm9sbGVyKCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQge1xuICBDQU1QQUlHTlMsXG4gIENPTkNFUFRfRVhQTEFJTkVSUyxcbiAgUk9BREJMT0NLX0VWRU5UUyxcbiAgU0lHTkFUVVJFX0dPQUwsXG4gIFNUUkFURUdZX0RFQ0ssXG4gIFRFU1RJTU9OWV9PUFRJT05TLFxuICBUT1RBTF9RVUFSVEVSUyxcbn0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7IGNpdmljQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB0eXBlIHtcbiAgQ2FtcGFpZ25JZCxcbiAgQ2l2aWNHYW1lU3RhdGUsXG4gIEZsb2F0aW5nQ2FsbG91dCxcbiAgUXVhcnRlclJlY29yZCxcbiAgU2F2ZWRQcm9maWxlLFxuICBTdHJhdGVneUNhcmRJbnN0YW5jZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfUFJPRklMRTogU2F2ZWRQcm9maWxlID0ge1xuICBiZXN0U2NvcmU6IDAsXG4gIHZpY3RvcmllczogMCxcbiAgY29tcGxldGVkQ2FtcGFpZ25zOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxufTtcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAnYnJpZGdlc190b19yZWZvcm1fcHJvZmlsZV92MSc7XG5cbi8vIERldGVybWluaXN0aWMgcXVhcnRlcnMgd2hlbiByb2FkYmxvY2tzIHN0cmlrZSAoWTEgUTMsIFkyIFEyLCBZMyBRMSwgWTMgUTQsIFk0IFEzKVxuY29uc3QgUk9BREJMT0NLX1FVQVJURVJTID0gWzIsIDUsIDgsIDExLCAxNF07XG5cbmV4cG9ydCBpbnRlcmZhY2UgRW5naW5lRXZlbnRzIHtcbiAgc3RhdGVDaGFuZ2VkOiAoc3RhdGU6IENpdmljR2FtZVN0YXRlKSA9PiB2b2lkO1xuICBjYXJkUGxheWVkRlg6IChwYXlsb2FkOiB7IHF1YXJ0ZXJJbmRleDogbnVtYmVyOyBjb2xvcjogc3RyaW5nOyBicmlkZ2VCdWlsdDogYm9vbGVhbiB9KSA9PiB2b2lkO1xuICByb2FkYmxvY2tGWDogKHBheWxvYWQ6IHsgcXVhcnRlckluZGV4OiBudW1iZXIgfSkgPT4gdm9pZDtcbiAgdmljdG9yeUZYOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgQ2l2aWNHYW1lRW5naW5lIGV4dGVuZHMgRXZlbnRFbWl0dGVyPEVuZ2luZUV2ZW50cz4ge1xuICBwdWJsaWMgc3RhdGU6IENpdmljR2FtZVN0YXRlO1xuICBwdWJsaWMgcHJvZmlsZTogU2F2ZWRQcm9maWxlID0geyAuLi5ERUZBVUxUX1BST0ZJTEUgfTtcbiAgcHVibGljIGNhbGxvdXRzOiBGbG9hdGluZ0NhbGxvdXRbXSA9IFtdO1xuICBwcml2YXRlIG5leHRJbnN0YW5jZUlkID0gMTtcbiAgcHJpdmF0ZSBuZXh0Q2FsbG91dElkID0gMTtcbiAgcHJpdmF0ZSBkZWNrQ3Vyc29yID0gMDtcbiAgcHJpdmF0ZSByb2FkYmxvY2tDdXJzb3IgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5zdGF0ZSA9IHRoaXMuY3JlYXRlSW5pdGlhbFN0YXRlKCdjbGVhbl9haXInLCAndGl0bGUnKTtcbiAgICB2b2lkIHRoaXMuaHlkcmF0ZVByb2ZpbGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVByb2ZpbGUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGxvYWRlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFByb2ZpbGU+KFNUT1JBR0VfS0VZLCBERUZBVUxUX1BST0ZJTEUpO1xuICAgICAgaWYgKGxvYWRlZCAmJiB0eXBlb2YgbG9hZGVkID09PSAnb2JqZWN0Jykge1xuICAgICAgICB0aGlzLnByb2ZpbGUgPSB7XG4gICAgICAgICAgLi4uREVGQVVMVF9QUk9GSUxFLFxuICAgICAgICAgIC4uLmxvYWRlZCxcbiAgICAgICAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuYmVzdFNjb3JlKSA/IGxvYWRlZC5iZXN0U2NvcmUgOiAwLFxuICAgICAgICAgIHZpY3RvcmllczogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC52aWN0b3JpZXMpID8gbG9hZGVkLnZpY3RvcmllcyA6IDAsXG4gICAgICAgICAgY29tcGxldGVkQ2FtcGFpZ25zOiBBcnJheS5pc0FycmF5KGxvYWRlZC5jb21wbGV0ZWRDYW1wYWlnbnMpXG4gICAgICAgICAgICA/IGxvYWRlZC5jb21wbGV0ZWRDYW1wYWlnbnNcbiAgICAgICAgICAgIDogW10sXG4gICAgICAgICAgdHV0b3JpYWxDb21wbGV0ZWQ6IEJvb2xlYW4obG9hZGVkLnR1dG9yaWFsQ29tcGxldGVkKSxcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLnN0YXRlKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGxiYWNrIHRvIGRlZmF1bHQgcHJvZmlsZVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgcGVyc2lzdFByb2ZpbGUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHNhdmVTdGF0ZShTVE9SQUdFX0tFWSwgdGhpcy5wcm9maWxlKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSB0cmFuc2llbnQgc3RvcmFnZSBmYWlsdXJlc1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSW5pdGlhbFN0YXRlKGNhbXBhaWduSWQ6IENhbXBhaWduSWQsIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyk6IENpdmljR2FtZVN0YXRlIHtcbiAgICBjb25zdCBjYW1wYWlnbiA9IENBTVBBSUdOU1tjYW1wYWlnbklkXTtcbiAgICBjb25zdCBoaXN0b3J5OiBRdWFydGVyUmVjb3JkW10gPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiBUT1RBTF9RVUFSVEVSUyB9LCAoXywgaWR4KSA9PiAoe1xuICAgICAgaW5kZXg6IGlkeCxcbiAgICAgIHllYXI6IE1hdGguZmxvb3IoaWR4IC8gNCkgKyAxLFxuICAgICAgcXVhcnRlcjogKGlkeCAlIDQpICsgMSxcbiAgICAgIGNhcmRzUGxheWVkOiBbXSxcbiAgICAgIGJhbm5lckNvbG9yOiAnIzFiMzA0OScsXG4gICAgfSkpO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbixcbiAgICAgIGNhbXBhaWduSWQsXG4gICAgICBxdWFydGVySW5kZXg6IDAsXG4gICAgICB5ZWFyOiAxLFxuICAgICAgcXVhcnRlcjogMSxcbiAgICAgIHRwOiAzLFxuICAgICAgbWF4VHA6IDUsXG4gICAgICBtb21lbnR1bTogNTUsXG4gICAgICBzaWduYXR1cmVzOiAwLFxuICAgICAgc2lnbmF0dXJlR29hbDogU0lHTkFUVVJFX0dPQUwsXG4gICAgICBncm91cHM6IGNhbXBhaWduLmdyb3Vwcy5tYXAoKGcpID0+ICh7IC4uLmcsIGNvbm5lY3RlZDogZmFsc2UgfSkpLFxuICAgICAgYnJpZGdlc0NvdW50OiAwLFxuICAgICAgaGFuZDogW10sXG4gICAgICBoaXN0b3J5LFxuICAgICAgYWN0aXZlUm9hZGJsb2NrOiBudWxsLFxuICAgICAgcGVuZGluZ0V4cGxhaW5lcjogbnVsbCxcbiAgICAgIHNlZW5FeHBsYWluZXJzOiBbXSxcbiAgICAgIHR1dG9yaWFsU3RlcDogMCxcbiAgICAgIGhlYXJpbmc6IHtcbiAgICAgICAgYWN0aXZlOiBmYWxzZSxcbiAgICAgICAgcGhhc2U6ICd0ZXN0aW1vbnknLFxuICAgICAgICBzZWF0czogW10sXG4gICAgICAgIGF5ZXM6IDAsXG4gICAgICB9LFxuICAgICAgbGFzdExvZzogYFllYXIgMSBcdTAwQjcgUTE6IEJlZ2luIG9yZ2FuaXppbmcgZm9yIHRoZSAke2NhbXBhaWduLmJpbGxOYW1lfS5gLFxuICAgICAgc2NvcmU6IDAsXG4gICAgICB2aWN0b3J5OiBmYWxzZSxcbiAgICAgIGVuZFJlYXNvbjogJycsXG4gICAgICByb2FkYmxvY2tzT3ZlcmNvbWU6IDAsXG4gICAgICBjYXJkc1BsYXllZFRvdGFsOiAwLFxuICAgICAgc2VsZWN0ZWRRdWFydGVySW5zcGVjdDogbnVsbCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHNlbGVjdENhbXBhaWduKGNhbXBhaWduSWQ6IENhbXBhaWduSWQpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmNhbXBhaWduSWQgPSBjYW1wYWlnbklkO1xuICAgIGNvbnN0IGNhbXBhaWduID0gQ0FNUEFJR05TW2NhbXBhaWduSWRdO1xuICAgIHRoaXMuc3RhdGUuZ3JvdXBzID0gY2FtcGFpZ24uZ3JvdXBzLm1hcCgoZykgPT4gKHsgLi4uZywgY29ubmVjdGVkOiBmYWxzZSB9KSk7XG4gICAgY2l2aWNBdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3Q2FtcGFpZ24oY2FtcGFpZ25JZD86IENhbXBhaWduSWQsIGZvcmNlVHV0b3JpYWwgPSBmYWxzZSk6IHZvaWQge1xuICAgIGNvbnN0IGNob3NlbiA9IGNhbXBhaWduSWQgPz8gdGhpcy5zdGF0ZS5jYW1wYWlnbklkO1xuICAgIHRoaXMuZGVja0N1cnNvciA9IDA7XG4gICAgdGhpcy5yb2FkYmxvY2tDdXJzb3IgPSAwO1xuICAgIHRoaXMuY2FsbG91dHMgPSBbXTtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5jcmVhdGVJbml0aWFsU3RhdGUoY2hvc2VuLCAncGxheWluZycpO1xuXG4gICAgLy8gRmlyc3QgdHVybiBoYW5kIGFsd2F5cyBnaXZlcyBhIGdyZWF0IG1peDogMS1jb3N0IEdyYXNzcm9vdHMsIDItY29zdCBDb2FsaXRpb24gQnJpZGdlLCAyLWNvc3QgTGVnYWwgUGV0aXRpb25cbiAgICB0aGlzLnN0YXRlLmhhbmQgPSBbXG4gICAgICB0aGlzLm1ha2VDYXJkSW5zdGFuY2UoU1RSQVRFR1lfREVDS1swXSksIC8vIFZvbHVudGVlciBEcml2ZSAoMSBUUClcbiAgICAgIHRoaXMubWFrZUNhcmRJbnN0YW5jZShTVFJBVEVHWV9ERUNLWzJdKSwgLy8gQnVpbGQgQ29hbGl0aW9uIEJyaWRnZSAoMiBUUClcbiAgICAgIHRoaXMubWFrZUNhcmRJbnN0YW5jZShTVFJBVEVHWV9ERUNLWzFdKSwgLy8gVmVyaWZpZWQgQmFsbG90IFBldGl0aW9uICgyIFRQKVxuICAgIF07XG4gICAgdGhpcy5kZWNrQ3Vyc29yID0gMztcblxuICAgIGlmIChmb3JjZVR1dG9yaWFsIHx8ICF0aGlzLnByb2ZpbGUudHV0b3JpYWxDb21wbGV0ZWQpIHtcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID0gMTtcbiAgICB9XG5cbiAgICB2b2lkIGNpdmljQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjaXZpY0F1ZGlvLnBsYXlBZHZhbmNlUXVhcnRlcigpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgcmV0dXJuVG9UaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlID0gdGhpcy5jcmVhdGVJbml0aWFsU3RhdGUodGhpcy5zdGF0ZS5jYW1wYWlnbklkLCAndGl0bGUnKTtcbiAgICBjaXZpY0F1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgcmVzdGFydFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID0gMTtcbiAgICBjaXZpY0F1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA8PSAwKSByZXR1cm47XG4gICAgY2l2aWNBdWRpby5wbGF5Q2xpY2soKTtcbiAgICBpZiAodGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPj0gNCkge1xuICAgICAgdGhpcy5jb21wbGV0ZVR1dG9yaWFsKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwICs9IDE7XG4gICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBza2lwVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgY2l2aWNBdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLmNvbXBsZXRlVHV0b3JpYWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgaWYgKCF0aGlzLnByb2ZpbGUudHV0b3JpYWxDb21wbGV0ZWQpIHtcbiAgICAgIHRoaXMucHJvZmlsZS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICB2b2lkIHRoaXMucGVyc2lzdFByb2ZpbGUoKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgbWFrZUNhcmRJbnN0YW5jZShkZWY6ICh0eXBlb2YgU1RSQVRFR1lfREVDSylbbnVtYmVyXSk6IFN0cmF0ZWd5Q2FyZEluc3RhbmNlIHtcbiAgICByZXR1cm4ge1xuICAgICAgLi4uZGVmLFxuICAgICAgaW5zdGFuY2VJZDogYGNhcmRfJHt0aGlzLm5leHRJbnN0YW5jZUlkKyt9YCxcbiAgICAgIHBsYXllZFRoaXNUdXJuOiBmYWxzZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SGFuZCgpOiBTdHJhdGVneUNhcmRJbnN0YW5jZVtdIHtcbiAgICBjb25zdCBoYW5kOiBTdHJhdGVneUNhcmRJbnN0YW5jZVtdID0gW107XG4gICAgY29uc3QgYXZhaWxhYmxlID0gU1RSQVRFR1lfREVDSy5maWx0ZXIoXG4gICAgICAoYykgPT4gIWMuYnVpbGRzQnJpZGdlIHx8IHRoaXMuc3RhdGUuYnJpZGdlc0NvdW50IDwgdGhpcy5zdGF0ZS5ncm91cHMubGVuZ3RoXG4gICAgKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgZGVmID0gYXZhaWxhYmxlWyh0aGlzLmRlY2tDdXJzb3IgKyBpKSAlIGF2YWlsYWJsZS5sZW5ndGhdO1xuICAgICAgaGFuZC5wdXNoKHRoaXMubWFrZUNhcmRJbnN0YW5jZShkZWYpKTtcbiAgICB9XG4gICAgdGhpcy5kZWNrQ3Vyc29yID0gKHRoaXMuZGVja0N1cnNvciArIDMpICUgYXZhaWxhYmxlLmxlbmd0aDtcbiAgICByZXR1cm4gaGFuZDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTaWduYXR1cmVNdWx0aXBsaWVyKCk6IG51bWJlciB7XG4gICAgLy8gKzI1JSBwZXIgQ29hbGl0aW9uIEJyaWRnZSwgKzE1JSBib251cyBpZiBNb21lbnR1bSA+PSA3MCVcbiAgICBjb25zdCBicmlkZ2VNdWx0ID0gMSArIHRoaXMuc3RhdGUuYnJpZGdlc0NvdW50ICogMC4yNTtcbiAgICBjb25zdCBtb21lbnR1bUJvbnVzID0gdGhpcy5zdGF0ZS5tb21lbnR1bSA+PSA3MCA/IDAuMTUgOiAwO1xuICAgIHJldHVybiBicmlkZ2VNdWx0ICsgbW9tZW50dW1Cb251cztcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2FyZChpbnN0YW5jZUlkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLmFjdGl2ZVJvYWRibG9jayB8fCB0aGlzLnN0YXRlLmhlYXJpbmcuYWN0aXZlKSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIGNvbnN0IGNhcmQgPSB0aGlzLnN0YXRlLmhhbmQuZmluZCgoYykgPT4gYy5pbnN0YW5jZUlkID09PSBpbnN0YW5jZUlkKTtcbiAgICBpZiAoIWNhcmQgfHwgY2FyZC5wbGF5ZWRUaGlzVHVybiB8fCB0aGlzLnN0YXRlLnRwIDwgY2FyZC5jb3N0KSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdm9pZCBjaXZpY0F1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICB0aGlzLnN0YXRlLnRwIC09IGNhcmQuY29zdDtcbiAgICBjYXJkLnBsYXllZFRoaXNUdXJuID0gdHJ1ZTtcbiAgICB0aGlzLnN0YXRlLmNhcmRzUGxheWVkVG90YWwgKz0gMTtcblxuICAgIGNvbnN0IHNpZ0dhaW4gPSBNYXRoLnJvdW5kKGNhcmQuc2lnbmF0dXJlcyAqIHRoaXMuZ2V0U2lnbmF0dXJlTXVsdGlwbGllcigpKTtcbiAgICB0aGlzLnN0YXRlLnNpZ25hdHVyZXMgKz0gc2lnR2FpbjtcbiAgICB0aGlzLnN0YXRlLm1vbWVudHVtID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLnN0YXRlLm1vbWVudHVtICsgY2FyZC5tb21lbnR1bSkpO1xuXG4gICAgbGV0IGJyaWRnZUJ1aWx0ID0gZmFsc2U7XG4gICAgbGV0IGNvbm5lY3RlZEdyb3VwTmFtZSA9ICcnO1xuICAgIGlmIChjYXJkLmJ1aWxkc0JyaWRnZSkge1xuICAgICAgY29uc3QgbmV4dEdyb3VwID0gdGhpcy5zdGF0ZS5ncm91cHMuZmluZCgoZykgPT4gIWcuY29ubmVjdGVkKTtcbiAgICAgIGlmIChuZXh0R3JvdXApIHtcbiAgICAgICAgbmV4dEdyb3VwLmNvbm5lY3RlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuc3RhdGUuYnJpZGdlc0NvdW50ID0gdGhpcy5zdGF0ZS5ncm91cHMuZmlsdGVyKChnKSA9PiBnLmNvbm5lY3RlZCkubGVuZ3RoO1xuICAgICAgICBicmlkZ2VCdWlsdCA9IHRydWU7XG4gICAgICAgIGNvbm5lY3RlZEdyb3VwTmFtZSA9IG5leHRHcm91cC5uYW1lO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHFSZWMgPSB0aGlzLnN0YXRlLmhpc3RvcnlbdGhpcy5zdGF0ZS5xdWFydGVySW5kZXhdO1xuICAgIHFSZWMuY2FyZHNQbGF5ZWQucHVzaChjYXJkLnRpdGxlKTtcbiAgICBjb25zdCBjb2xvck1hcDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgICAgIGdyYXNzcm9vdHM6ICcjYzQ0OTMzJyxcbiAgICAgIHBldGl0aW9uOiAnIzFiMzA0OScsXG4gICAgICBjb2FsaXRpb246ICcjMmQ2YTRmJyxcbiAgICAgIGVkdWNhdGlvbjogJyNkOWEyMzQnLFxuICAgIH07XG4gICAgY29uc3QgYmFubmVyQ29sb3IgPSBjb2xvck1hcFtjYXJkLmNhdGVnb3J5XSA/PyAnIzFiMzA0OSc7XG4gICAgcVJlYy5iYW5uZXJDb2xvciA9IGJhbm5lckNvbG9yO1xuXG4gICAgdGhpcy5hZGRDYWxsb3V0KGArJHtzaWdHYWlufSBTaWduYXR1cmVzYCwgJyMyZDZhNGYnLCB0aGlzLnN0YXRlLnF1YXJ0ZXJJbmRleCk7XG4gICAgaWYgKGNhcmQubW9tZW50dW0gPiAwKSB7XG4gICAgICB0aGlzLmFkZENhbGxvdXQoYCske2NhcmQubW9tZW50dW19JSBNb21lbnR1bWAsICcjYjg3ZDE0JywgdGhpcy5zdGF0ZS5xdWFydGVySW5kZXgpO1xuICAgIH1cbiAgICBpZiAoYnJpZGdlQnVpbHQpIHtcbiAgICAgIHRoaXMuYWRkQ2FsbG91dChgQnJpZGdlOiAke2Nvbm5lY3RlZEdyb3VwTmFtZX0hYCwgJyMxYjMwNDknLCB0aGlzLnN0YXRlLnF1YXJ0ZXJJbmRleCk7XG4gICAgICBjaXZpY0F1ZGlvLnBsYXlCcmlkZ2VCdWlsdCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjaXZpY0F1ZGlvLnBsYXlDYXJkKCk7XG4gICAgfVxuXG4gICAgdGhpcy5zdGF0ZS5sYXN0TG9nID0gYnJpZGdlQnVpbHRcbiAgICAgID8gYFBsYXllZCAke2NhcmQudGl0bGV9OiArJHtzaWdHYWlufSBzaWduYXR1cmVzICYgZm9yZ2VkIGEgQ29hbGl0aW9uIEJyaWRnZSB3aXRoICR7Y29ubmVjdGVkR3JvdXBOYW1lfSFgXG4gICAgICA6IGBQbGF5ZWQgJHtjYXJkLnRpdGxlfTogKyR7c2lnR2Fpbn0gc2lnbmF0dXJlcywgKyR7Y2FyZC5tb21lbnR1bX0lIE1vbWVudHVtLmA7XG5cbiAgICAvLyBBZHZhbmNlIHR1dG9yaWFsIGF1dG9tYXRpY2FsbHkgaWYgcGxheWVyIHdhcyBvbiBTdGVwIDMgKFBsYXkgeW91ciBmaXJzdCBjYXJkKVxuICAgIGlmICh0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9PT0gMykge1xuICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPSA0O1xuICAgIH1cblxuICAgIC8vIENvbnRleHR1YWwgZXhwbGFpbmVyc1xuICAgIGlmIChicmlkZ2VCdWlsdCAmJiAhdGhpcy5zdGF0ZS5zZWVuRXhwbGFpbmVycy5pbmNsdWRlcygnY29hbGl0aW9uX2JyaWRnZScpKSB7XG4gICAgICB0aGlzLnRyaWdnZXJFeHBsYWluZXIoJ2NvYWxpdGlvbl9icmlkZ2UnKTtcbiAgICB9IGVsc2UgaWYgKFxuICAgICAgdGhpcy5zdGF0ZS5zaWduYXR1cmVzID49IHRoaXMuc3RhdGUuc2lnbmF0dXJlR29hbCAmJlxuICAgICAgIXRoaXMuc3RhdGUuc2VlbkV4cGxhaW5lcnMuaW5jbHVkZXMoJ3ZvdGVfcmVhZHknKVxuICAgICkge1xuICAgICAgdGhpcy50cmlnZ2VyRXhwbGFpbmVyKCd2b3RlX3JlYWR5Jyk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVTY29yZSgpO1xuICAgIHRoaXMuZW1pdCgnY2FyZFBsYXllZEZYJywge1xuICAgICAgcXVhcnRlckluZGV4OiB0aGlzLnN0YXRlLnF1YXJ0ZXJJbmRleCxcbiAgICAgIGNvbG9yOiBiYW5uZXJDb2xvcixcbiAgICAgIGJyaWRnZUJ1aWx0LFxuICAgIH0pO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZVF1YXJ0ZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5hY3RpdmVSb2FkYmxvY2sgfHwgdGhpcy5zdGF0ZS5oZWFyaW5nLmFjdGl2ZSkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHZvaWQgY2l2aWNBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID09PSA0KSB7XG4gICAgICB0aGlzLmNvbXBsZXRlVHV0b3JpYWwoKTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiBZZWFyIDUgUTQganVzdCBlbmRlZFxuICAgIGlmICh0aGlzLnN0YXRlLnF1YXJ0ZXJJbmRleCA+PSBUT1RBTF9RVUFSVEVSUyAtIDEpIHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNpZ25hdHVyZXMgPj0gdGhpcy5zdGF0ZS5zaWduYXR1cmVHb2FsKSB7XG4gICAgICAgIC8vIEF1dG9tYXRpY2FsbHkgZW50ZXIgZmluYWwgTGVnaXNsYXRpdmUgSGVhcmluZyBvbiB0aGUgZmluYWwgcXVhcnRlciBkZWFkbGluZSFcbiAgICAgICAgdGhpcy5vcGVuTGVnaXNsYXRpdmVIZWFyaW5nKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmZpbmlzaEdhbWUoXG4gICAgICAgICAgZmFsc2UsXG4gICAgICAgICAgJ1llYXIgNSBlbmRlZCBiZWZvcmUgdGhlIG1vdmVtZW50IHJlYWNoZWQgMSwwMDAgdmVyaWZpZWQgQmFsbG90IFNpZ25hdHVyZXMuJ1xuICAgICAgICApO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuc3RhdGUucXVhcnRlckluZGV4ICs9IDE7XG4gICAgdGhpcy5zdGF0ZS55ZWFyID0gTWF0aC5mbG9vcih0aGlzLnN0YXRlLnF1YXJ0ZXJJbmRleCAvIDQpICsgMTtcbiAgICB0aGlzLnN0YXRlLnF1YXJ0ZXIgPSAodGhpcy5zdGF0ZS5xdWFydGVySW5kZXggJSA0KSArIDE7XG5cbiAgICAvLyBHZW50bGUgbmF0dXJhbCBtb21lbnR1bSBkZWNheSBlYWNoIHF1YXJ0ZXIgKC00JSwgcmVkdWNlZCB0byAtMiUgd2l0aCAzKyBicmlkZ2VzKVxuICAgIGNvbnN0IGRlY2F5ID0gdGhpcy5zdGF0ZS5icmlkZ2VzQ291bnQgPj0gMyA/IDIgOiA0O1xuICAgIHRoaXMuc3RhdGUubW9tZW50dW0gPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLm1vbWVudHVtIC0gZGVjYXkpO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUubW9tZW50dW0gPD0gMCkge1xuICAgICAgdGhpcy5maW5pc2hHYW1lKGZhbHNlLCAnTW92ZW1lbnQgTW9tZW50dW0gZHJvcHBlZCB0byAwJSBhbmQgZ3Jhc3Nyb290cyBvdXRyZWFjaCBzdGFsbGVkLicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFJlZnJlc2ggVGFjdGljYWwgUG9pbnRzIChjYXJyeSB1cCB0byAxIHVuc3BlbnQgVFAsICszIGJhc2UsICsxIGJvbnVzIGF0IDMrIGJyaWRnZXMpXG4gICAgY29uc3QgdHBHYWluID0gMyArICh0aGlzLnN0YXRlLmJyaWRnZXNDb3VudCA+PSAzID8gMSA6IDApO1xuICAgIHRoaXMuc3RhdGUudHAgPSBNYXRoLm1pbih0aGlzLnN0YXRlLm1heFRwLCBNYXRoLm1pbih0aGlzLnN0YXRlLnRwLCAxKSArIHRwR2Fpbik7XG4gICAgdGhpcy5zdGF0ZS5oYW5kID0gdGhpcy5kcmF3SGFuZCgpO1xuXG4gICAgLy8gQ2hlY2sgaWYgYSBMZWdhbCBSb2FkYmxvY2sgLyBDaXR5IE9yZGluYW5jZSBzdHJpa2VzIHRoaXMgcXVhcnRlclxuICAgIGlmIChST0FEQkxPQ0tfUVVBUlRFUlMuaW5jbHVkZXModGhpcy5zdGF0ZS5xdWFydGVySW5kZXgpKSB7XG4gICAgICBjb25zdCBldmVudCA9IFJPQURCTE9DS19FVkVOVFNbdGhpcy5yb2FkYmxvY2tDdXJzb3IgJSBST0FEQkxPQ0tfRVZFTlRTLmxlbmd0aF07XG4gICAgICB0aGlzLnJvYWRibG9ja0N1cnNvciArPSAxO1xuICAgICAgdGhpcy5zdGF0ZS5hY3RpdmVSb2FkYmxvY2sgPSBldmVudDtcbiAgICAgIHRoaXMuc3RhdGUuaGlzdG9yeVt0aGlzLnN0YXRlLnF1YXJ0ZXJJbmRleF0ucm9hZGJsb2NrVGl0bGUgPSBldmVudC50aXRsZTtcbiAgICAgIHRoaXMuc3RhdGUubGFzdExvZyA9IGBZZWFyICR7dGhpcy5zdGF0ZS55ZWFyfSBcdTAwQjcgUSR7dGhpcy5zdGF0ZS5xdWFydGVyfTogQWxlcnQgXHUyMDE0ICR7ZXZlbnQudGl0bGV9IWA7XG4gICAgICBjaXZpY0F1ZGlvLnBsYXlSb2FkYmxvY2tBbGVydCgpO1xuXG4gICAgICBpZiAoIXRoaXMuc3RhdGUuc2VlbkV4cGxhaW5lcnMuaW5jbHVkZXMoJ3JvYWRibG9ja19pbnRybycpKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckV4cGxhaW5lcigncm9hZGJsb2NrX2ludHJvJyk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZW1pdCgncm9hZGJsb2NrRlgnLCB7IHF1YXJ0ZXJJbmRleDogdGhpcy5zdGF0ZS5xdWFydGVySW5kZXggfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdGUubGFzdExvZyA9IGBZZWFyICR7dGhpcy5zdGF0ZS55ZWFyfSBcdTAwQjcgUSR7dGhpcy5zdGF0ZS5xdWFydGVyfTogUmVmcmVzaGVkIHRvICR7dGhpcy5zdGF0ZS50cH0gVGFjdGljYWwgUG9pbnRzLmA7XG4gICAgICBjaXZpY0F1ZGlvLnBsYXlBZHZhbmNlUXVhcnRlcigpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlU2NvcmUoKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHJlc29sdmVSb2FkYmxvY2soY2hvaWNlSWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHJiID0gdGhpcy5zdGF0ZS5hY3RpdmVSb2FkYmxvY2s7XG4gICAgaWYgKCFyYikgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGNob2ljZSA9IHJiLmNob2ljZXMuZmluZCgoYykgPT4gYy5pZCA9PT0gY2hvaWNlSWQpO1xuICAgIGlmICghY2hvaWNlIHx8IHRoaXMuc3RhdGUudHAgPCBjaG9pY2UuY29zdCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgdGhpcy5zdGF0ZS50cCAtPSBjaG9pY2UuY29zdDtcbiAgICB0aGlzLnN0YXRlLm1vbWVudHVtID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLnN0YXRlLm1vbWVudHVtICsgY2hvaWNlLm1vbWVudHVtRGVsdGEpKTtcbiAgICB0aGlzLnN0YXRlLnNpZ25hdHVyZXMgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLnNpZ25hdHVyZXMgKyBjaG9pY2Uuc2lnbmF0dXJlc0RlbHRhKTtcblxuICAgIGNvbnN0IHFSZWMgPSB0aGlzLnN0YXRlLmhpc3RvcnlbdGhpcy5zdGF0ZS5xdWFydGVySW5kZXhdO1xuICAgIHFSZWMucm9hZGJsb2NrUmVzb2x2ZWQgPSBjaG9pY2UuY29zdCA+IDA7XG4gICAgaWYgKGNob2ljZS5jb3N0ID4gMCkge1xuICAgICAgdGhpcy5zdGF0ZS5yb2FkYmxvY2tzT3ZlcmNvbWUgKz0gMTtcbiAgICAgIHFSZWMuYmFubmVyQ29sb3IgPSAnIzJkNmE0Zic7XG4gICAgICBjaXZpY0F1ZGlvLnBsYXlQaXZvdFN1Y2Nlc3MoKTtcbiAgICAgIHRoaXMuYWRkQ2FsbG91dCgnUGl2b3QgU3VjY2VlZGVkIScsICcjMmQ2YTRmJywgdGhpcy5zdGF0ZS5xdWFydGVySW5kZXgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBxUmVjLmJhbm5lckNvbG9yID0gJyNjNDQ5MzMnO1xuICAgICAgY2l2aWNBdWRpby5wbGF5RGVmZWF0Q2FkZW5jZSgpO1xuICAgICAgdGhpcy5hZGRDYWxsb3V0KGAke2Nob2ljZS5tb21lbnR1bURlbHRhfSUgTW9tZW50dW1gLCAnI2M0NDkzMycsIHRoaXMuc3RhdGUucXVhcnRlckluZGV4KTtcbiAgICB9XG5cbiAgICB0aGlzLnN0YXRlLmxhc3RMb2cgPSBjaG9pY2Uub3V0Y29tZVRleHQ7XG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVSb2FkYmxvY2sgPSBudWxsO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUubW9tZW50dW0gPD0gMCkge1xuICAgICAgdGhpcy5maW5pc2hHYW1lKGZhbHNlLCAnVGhlIHNldGJhY2sgZHJhaW5lZCB5b3VyIHJlbWFpbmluZyBNb21lbnR1bSB0byAwJS4nKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGlmIChcbiAgICAgIHRoaXMuc3RhdGUuc2lnbmF0dXJlcyA+PSB0aGlzLnN0YXRlLnNpZ25hdHVyZUdvYWwgJiZcbiAgICAgICF0aGlzLnN0YXRlLnNlZW5FeHBsYWluZXJzLmluY2x1ZGVzKCd2b3RlX3JlYWR5JylcbiAgICApIHtcbiAgICAgIHRoaXMudHJpZ2dlckV4cGxhaW5lcigndm90ZV9yZWFkeScpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlU2NvcmUoKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIG9wZW5MZWdpc2xhdGl2ZUhlYXJpbmcoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5zaWduYXR1cmVzIDwgdGhpcy5zdGF0ZS5zaWduYXR1cmVHb2FsKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGNhbXBhaWduID0gQ0FNUEFJR05TW3RoaXMuc3RhdGUuY2FtcGFpZ25JZF07XG4gICAgdGhpcy5zdGF0ZS5oZWFyaW5nID0ge1xuICAgICAgYWN0aXZlOiB0cnVlLFxuICAgICAgcGhhc2U6ICd0ZXN0aW1vbnknLFxuICAgICAgc2VhdHM6IGNhbXBhaWduLmNvdW5jaWxNZW1iZXJzLm1hcCgobSkgPT4gKHtcbiAgICAgICAgbmFtZTogbS5uYW1lLFxuICAgICAgICBkaXN0cmljdDogbS5kaXN0cmljdCxcbiAgICAgICAgdm90ZTogJ3BlbmRpbmcnLFxuICAgICAgICByZWFzb246IGBGb2N1czogJHttLmZvY3VzfWAsXG4gICAgICB9KSksXG4gICAgICBheWVzOiAwLFxuICAgIH07XG4gICAgY2l2aWNBdWRpby5wbGF5QWR2YW5jZVF1YXJ0ZXIoKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHN1Ym1pdFRlc3RpbW9ueSh0ZXN0aW1vbnlJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YXRlLmhlYXJpbmcuYWN0aXZlIHx8IHRoaXMuc3RhdGUuaGVhcmluZy5waGFzZSAhPT0gJ3Rlc3RpbW9ueScpIHJldHVybjtcbiAgICBjb25zdCBvcHRpb24gPSBURVNUSU1PTllfT1BUSU9OUy5maW5kKCh0KSA9PiB0LmlkID09PSB0ZXN0aW1vbnlJZCk7XG4gICAgaWYgKCFvcHRpb24pIHJldHVybjtcbiAgICBpZiAob3B0aW9uLnJlcXVpcmVzQnJpZGdlcyAmJiB0aGlzLnN0YXRlLmJyaWRnZXNDb3VudCA8IG9wdGlvbi5yZXF1aXJlc0JyaWRnZXMpIHJldHVybjtcblxuICAgIC8vIENhbGN1bGF0ZSBDb3VuY2lsIHZvdGVzICg1IHNlYXRzOyBuZWVkIDMrIEF5ZXMgdG8gcGFzcyEpXG4gICAgLy8gQmFzZSBheWVzOiAxIGZyb20gcmVhY2hpbmcgMTAwMCBzaWduYXR1cmVzICsgMSBwZXIgMiBicmlkZ2VzICh1cCB0byAyKSArIDEgaWYgbW9tZW50dW0gPj0gNjUlICsgdGVzdGltb255IGJvbnVzXG4gICAgbGV0IHRvdGFsQXllcyA9IDE7IC8vIEJhbGxvdCB0aHJlc2hvbGQgZWFybmVkIDEgaW5pdGlhbCBzcG9uc29yXG4gICAgaWYgKHRoaXMuc3RhdGUuYnJpZGdlc0NvdW50ID49IDEpIHRvdGFsQXllcyArPSAxO1xuICAgIGlmICh0aGlzLnN0YXRlLmJyaWRnZXNDb3VudCA+PSAzKSB0b3RhbEF5ZXMgKz0gMTtcbiAgICBpZiAodGhpcy5zdGF0ZS5tb21lbnR1bSA+PSA2NSkgdG90YWxBeWVzICs9IDE7XG4gICAgdG90YWxBeWVzICs9IG9wdGlvbi5ib251c0F5ZXMgLSAxOyAvLyB0ZXN0aW1vbnkgYWRkcyArMC8rMSBleHRyYSBvdmVyIGJhc2VcbiAgICBpZiAob3B0aW9uLmlkID09PSAnY29hbGl0aW9uX3N0YXRlbWVudCcpIHRvdGFsQXllcyArPSAxO1xuICAgIHRvdGFsQXllcyA9IE1hdGgubWF4KDEsIE1hdGgubWluKDUsIHRvdGFsQXllcykpO1xuXG4gICAgY29uc3Qgc2VhdHMgPSB0aGlzLnN0YXRlLmhlYXJpbmcuc2VhdHMubWFwKChzZWF0LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGF5ZSA9IGlkeCA8IHRvdGFsQXllcztcbiAgICAgIHJldHVybiB7XG4gICAgICAgIC4uLnNlYXQsXG4gICAgICAgIHZvdGU6IChheWUgPyAnYXllJyA6ICduYXknKSBhcyAnYXllJyB8ICduYXknLFxuICAgICAgICByZWFzb246IGF5ZVxuICAgICAgICAgID8gaWR4IDwgdGhpcy5zdGF0ZS5icmlkZ2VzQ291bnRcbiAgICAgICAgICAgID8gJ1BlcnN1YWRlZCBieSB5b3VyIENvYWxpdGlvbiBCcmlkZ2UhJ1xuICAgICAgICAgICAgOiAnTW92ZWQgYnkgcHVibGljIHRlc3RpbW9ueSAmIGJhbGxvdCBzdXBwb3J0LidcbiAgICAgICAgICA6ICdXYW50ZWQgYnJvYWRlciBjb2FsaXRpb24gb3IgaGlnaGVyIG1vbWVudHVtLicsXG4gICAgICB9O1xuICAgIH0pO1xuXG4gICAgY29uc3QgcGFzc2VkID0gdG90YWxBeWVzID49IDM7XG4gICAgdGhpcy5zdGF0ZS5oZWFyaW5nID0ge1xuICAgICAgYWN0aXZlOiB0cnVlLFxuICAgICAgcGhhc2U6ICdyZXN1bHQnLFxuICAgICAgc2VhdHMsXG4gICAgICBjaG9zZW5UZXN0aW1vbnk6IG9wdGlvbi50aXRsZSxcbiAgICAgIHBhc3NlZCxcbiAgICAgIGF5ZXM6IHRvdGFsQXllcyxcbiAgICB9O1xuXG4gICAgaWYgKHBhc3NlZCkge1xuICAgICAgY2l2aWNBdWRpby5wbGF5VmljdG9yeUZhbmZhcmUoKTtcbiAgICAgIHRoaXMuZW1pdCgndmljdG9yeUZYJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNpdmljQXVkaW8ucGxheURlZmVhdENhZGVuY2UoKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBmaW5hbGl6ZUhlYXJpbmcoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YXRlLmhlYXJpbmcuYWN0aXZlIHx8IHRoaXMuc3RhdGUuaGVhcmluZy5waGFzZSAhPT0gJ3Jlc3VsdCcpIHJldHVybjtcbiAgICBjb25zdCBwYXNzZWQgPSBCb29sZWFuKHRoaXMuc3RhdGUuaGVhcmluZy5wYXNzZWQpO1xuICAgIGNvbnN0IGF5ZXMgPSB0aGlzLnN0YXRlLmhlYXJpbmcuYXllcztcbiAgICB0aGlzLnN0YXRlLmhlYXJpbmcuYWN0aXZlID0gZmFsc2U7XG5cbiAgICBpZiAocGFzc2VkKSB7XG4gICAgICBjb25zdCBjYW1wYWlnbiA9IENBTVBBSUdOU1t0aGlzLnN0YXRlLmNhbXBhaWduSWRdO1xuICAgICAgdGhpcy5maW5pc2hHYW1lKFxuICAgICAgICB0cnVlLFxuICAgICAgICBgVGhlIENpdHkgQ291bmNpbCBwYXNzZWQgdGhlICR7Y2FtcGFpZ24uYmlsbE5hbWV9IGJ5IGEgJHtheWVzfVx1MjAxMyR7NSAtIGF5ZXN9IHZvdGUgaW4gWWVhciAke3RoaXMuc3RhdGUueWVhcn0sIFF1YXJ0ZXIgJHt0aGlzLnN0YXRlLnF1YXJ0ZXJ9IWBcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIElmIHRpbWUgcmVtYWlucyBiZWZvcmUgWWVhciA1IFE0LCBsZXQgdGhlIHBsYXllciBrZWVwIG9yZ2FuaXppbmchIE90aGVyd2lzZSBlbmQuXG4gICAgICBpZiAodGhpcy5zdGF0ZS5xdWFydGVySW5kZXggPCBUT1RBTF9RVUFSVEVSUyAtIDEpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5tb21lbnR1bSA9IE1hdGgubWF4KDE1LCB0aGlzLnN0YXRlLm1vbWVudHVtIC0gMTIpO1xuICAgICAgICB0aGlzLnN0YXRlLmxhc3RMb2cgPSBgVGhlIHZvdGUgZmVsbCBzaG9ydCAoJHtheWVzfVx1MjAxMyR7NSAtIGF5ZXN9KS4gQnVpbGQgbW9yZSBDb2FsaXRpb24gQnJpZGdlcyBhbmQgdHJ5IGFnYWluIGJlZm9yZSBZZWFyIDUgZW5kcyFgO1xuICAgICAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5maW5pc2hHYW1lKFxuICAgICAgICAgIGZhbHNlLFxuICAgICAgICAgIGBUaGUgZmluYWwgWWVhciA1IHZvdGUgZmVsbCBzaG9ydCAoJHtheWVzfVx1MjAxMyR7NSAtIGF5ZXN9KS4gQnVpbGRpbmcgbW9yZSBDb2FsaXRpb24gQnJpZGdlcyBzdHJlbmd0aGVucyBDb3VuY2lsIHN1cHBvcnQuYFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoR2FtZSh2aWN0b3J5OiBib29sZWFuLCByZWFzb246IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnN0YXRlLnZpY3RvcnkgPSB2aWN0b3J5O1xuICAgIHRoaXMuc3RhdGUuZW5kUmVhc29uID0gcmVhc29uO1xuICAgIHRoaXMudXBkYXRlU2NvcmUoKTtcblxuICAgIGlmICh2aWN0b3J5KSB7XG4gICAgICB0aGlzLnByb2ZpbGUudmljdG9yaWVzICs9IDE7XG4gICAgICBpZiAoIXRoaXMucHJvZmlsZS5jb21wbGV0ZWRDYW1wYWlnbnMuaW5jbHVkZXModGhpcy5zdGF0ZS5jYW1wYWlnbklkKSkge1xuICAgICAgICB0aGlzLnByb2ZpbGUuY29tcGxldGVkQ2FtcGFpZ25zLnB1c2godGhpcy5zdGF0ZS5jYW1wYWlnbklkKTtcbiAgICAgIH1cbiAgICAgIGNpdmljQXVkaW8ucGxheVZpY3RvcnlGYW5mYXJlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNpdmljQXVkaW8ucGxheURlZmVhdENhZGVuY2UoKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5zY29yZSA+IHRoaXMucHJvZmlsZS5iZXN0U2NvcmUpIHtcbiAgICAgIHRoaXMucHJvZmlsZS5iZXN0U2NvcmUgPSB0aGlzLnN0YXRlLnNjb3JlO1xuICAgIH1cbiAgICB2b2lkIHRoaXMucGVyc2lzdFByb2ZpbGUoKTtcbiAgICB0aGlzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTY29yZSgpOiB2b2lkIHtcbiAgICBjb25zdCBxdWFydGVyc1NhdmVkID0gTWF0aC5tYXgoMCwgVE9UQUxfUVVBUlRFUlMgLSAxIC0gdGhpcy5zdGF0ZS5xdWFydGVySW5kZXgpO1xuICAgIGNvbnN0IHZpY3RvcnlCb251cyA9IHRoaXMuc3RhdGUudmljdG9yeSA/IDEwMDAgKyBxdWFydGVyc1NhdmVkICogNjAgOiAwO1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgPVxuICAgICAgdGhpcy5zdGF0ZS5zaWduYXR1cmVzICtcbiAgICAgIHRoaXMuc3RhdGUuYnJpZGdlc0NvdW50ICogMjUwICtcbiAgICAgIHRoaXMuc3RhdGUucm9hZGJsb2Nrc092ZXJjb21lICogMTUwICtcbiAgICAgIHRoaXMuc3RhdGUubW9tZW50dW0gKiA1ICtcbiAgICAgIHZpY3RvcnlCb251cztcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckV4cGxhaW5lcihpZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgZXhwID0gQ09OQ0VQVF9FWFBMQUlORVJTW2lkXTtcbiAgICBpZiAoIWV4cCkgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUuc2VlbkV4cGxhaW5lcnMucHVzaChpZCk7XG4gICAgdGhpcy5zdGF0ZS5wZW5kaW5nRXhwbGFpbmVyID0gZXhwO1xuICB9XG5cbiAgcHVibGljIGRpc21pc3NFeHBsYWluZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5wZW5kaW5nRXhwbGFpbmVyID0gbnVsbDtcbiAgICBjaXZpY0F1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgaW5zcGVjdFF1YXJ0ZXIoaW5kZXg6IG51bWJlciB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNlbGVjdGVkUXVhcnRlckluc3BlY3QgPSBpbmRleDtcbiAgICBpZiAoaW5kZXggIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IHJlYyA9IHRoaXMuc3RhdGUuaGlzdG9yeVtpbmRleF07XG4gICAgICBpZiAocmVjKSB7XG4gICAgICAgIGNvbnN0IGFjdGlvbnMgPVxuICAgICAgICAgIHJlYy5jYXJkc1BsYXllZC5sZW5ndGggPiAwID8gcmVjLmNhcmRzUGxheWVkLmpvaW4oJywgJykgOiAnTm8gY2FyZHMgbG9nZ2VkIHlldCc7XG4gICAgICAgIGNvbnN0IHJiID0gcmVjLnJvYWRibG9ja1RpdGxlID8gYCBcdTAwQjcgUm9hZGJsb2NrOiAke3JlYy5yb2FkYmxvY2tUaXRsZX1gIDogJyc7XG4gICAgICAgIHRoaXMuc3RhdGUubGFzdExvZyA9IGBZZWFyICR7cmVjLnllYXJ9IFx1MDBCNyBRJHtyZWMucXVhcnRlcn0gXHUyMDE0ICR7YWN0aW9uc30ke3JifWA7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2VkJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIGFkZENhbGxvdXQodGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nLCBxdWFydGVySW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY2FsbG91dHMucHVzaCh7XG4gICAgICBpZDogdGhpcy5uZXh0Q2FsbG91dElkKyssXG4gICAgICB0ZXh0LFxuICAgICAgY29sb3IsXG4gICAgICBxdWFydGVySW5kZXgsXG4gICAgICBhZ2U6IDAsXG4gICAgICBtYXhBZ2U6IDIuMixcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcDtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5taW4oZHQsIDAuMSk7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY2FsbG91dHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMuY2FsbG91dHNbaV0uYWdlICs9IGNsYW1wZWQ7XG4gICAgICBpZiAodGhpcy5jYWxsb3V0c1tpXS5hZ2UgPj0gdGhpcy5jYWxsb3V0c1tpXS5tYXhBZ2UpIHtcbiAgICAgICAgdGhpcy5jYWxsb3V0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgQ0FNUEFJR05TLCBUT1RBTF9RVUFSVEVSUyB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgdHlwZSB7IENpdmljR2FtZUVuZ2luZSB9IGZyb20gJy4vZW5naW5lJztcblxuaW50ZXJmYWNlIFJpYmJvblBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgYW5nbGU6IG51bWJlcjtcbiAgdkFuZ2xlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgTm9kZVBvc2l0aW9uIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgaW5kZXg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFRpbWVsaW5lQ2FudmFzUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgZW5naW5lOiBDaXZpY0dhbWVFbmdpbmU7XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGVtYmxlbUltYWdlOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGJyaWRnZUltYWdlOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIHJvYWRibG9ja0ltYWdlOiBIVE1MSW1hZ2VFbGVtZW50O1xuXG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuXG4gIHByaXZhdGUgbm9kZVBvc2l0aW9uczogTm9kZVBvc2l0aW9uW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFJpYmJvblBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBoYXphcmRGbGFzaCA9IDA7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgZW5naW5lOiBDaXZpY0dhbWVFbmdpbmUpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjb250ZXh0ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjb250ZXh0KSB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgdGhpcy5jdHggPSBjb250ZXh0O1xuICAgIHRoaXMuZW5naW5lID0gZW5naW5lO1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5sb2FkSW1hZ2UoJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9wYXJjaG1lbnRfcG9zdGVyLnBuZycpO1xuICAgIHRoaXMuZW1ibGVtSW1hZ2UgPSB0aGlzLmxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvY2l2aWNfZW1ibGVtLnBuZycpO1xuICAgIHRoaXMuYnJpZGdlSW1hZ2UgPSB0aGlzLmxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvaWNvbl9jb2FsaXRpb24ucG5nJyk7XG4gICAgdGhpcy5yb2FkYmxvY2tJbWFnZSA9IHRoaXMubG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9pY29uX3JvYWRibG9jay5wbmcnKTtcblxuICAgIHRoaXMuZW5naW5lLm9uKCdjYXJkUGxheWVkRlgnLCAoeyBxdWFydGVySW5kZXgsIGNvbG9yLCBicmlkZ2VCdWlsdCB9KSA9PiB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLm5vZGVQb3NpdGlvbnNbcXVhcnRlckluZGV4XTtcbiAgICAgIGlmIChwb3MpIHtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHBvcy54LCBwb3MueSwgY29sb3IsIGJyaWRnZUJ1aWx0ID8gMjggOiAxNik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmVuZ2luZS5vbigncm9hZGJsb2NrRlgnLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhemFyZEZsYXNoID0gMS4wO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbmdpbmUub24oJ3ZpY3RvcnlGWCcsICgpID0+IHtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdCh0aGlzLndpZHRoICogMC41LCB0aGlzLmhlaWdodCAqIDAuNDUsICcjZDlhMjM0JywgNDQpO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMud2lkdGggKiAwLjM1LCB0aGlzLmhlaWdodCAqIDAuNDUsICcjMmQ2YTRmJywgMjgpO1xuICAgICAgdGhpcy5zcGF3bkJ1cnN0KHRoaXMud2lkdGggKiAwLjY1LCB0aGlzLmhlaWdodCAqIDAuNDUsICcjYzQ0OTMzJywgMjgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0aGlzLmhhbmRsZVBvaW50ZXJEb3duKTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkSW1hZ2Uoc3JjOiBzdHJpbmcpOiBIVE1MSW1hZ2VFbGVtZW50IHtcbiAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICBpbWcuc3JjID0gc3JjO1xuICAgIHJldHVybiBpbWc7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCByZWN0LndpZHRoIHx8IHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDMyMCwgcmVjdC5oZWlnaHQgfHwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuXG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlckRvd24gPSAoZTogUG9pbnRlckV2ZW50KTogdm9pZCA9PiB7XG4gICAgaWYgKHRoaXMuZW5naW5lLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgeSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMubm9kZVBvc2l0aW9ucykge1xuICAgICAgY29uc3QgZHggPSB4IC0gbm9kZS54O1xuICAgICAgY29uc3QgZHkgPSB5IC0gbm9kZS55O1xuICAgICAgaWYgKGR4ICogZHggKyBkeSAqIGR5IDw9IChub2RlLnIgKyAxNCkgKiAobm9kZS5yICsgMTQpKSB7XG4gICAgICAgIHRoaXMuZW5naW5lLmluc3BlY3RRdWFydGVyKG5vZGUuaW5kZXgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgc3Bhd25CdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgcHJpbWFyeUNvbG9yOiBzdHJpbmcsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwYWxldHRlID0gW3ByaW1hcnlDb2xvciwgJyNkOWEyMzQnLCAnIzJkNmE0ZicsICcjMWIzMDQ5JywgJyNjNDQ5MzMnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxNjA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkIC0gNDUsXG4gICAgICAgIHNpemU6IDYgKyBNYXRoLnJhbmRvbSgpICogNyxcbiAgICAgICAgYW5nbGU6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgdkFuZ2xlOiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA4LFxuICAgICAgICBjb2xvcjogcGFsZXR0ZVtpICUgcGFsZXR0ZS5sZW5ndGhdLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjkgKyBNYXRoLnJhbmRvbSgpICogMC43LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWluKGR0LCAwLjEpO1xuICAgIHRoaXMudGltZSArPSBjbGFtcGVkO1xuICAgIGlmICh0aGlzLmhhemFyZEZsYXNoID4gMCkge1xuICAgICAgdGhpcy5oYXphcmRGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMuaGF6YXJkRmxhc2ggLSBjbGFtcGVkICogMS40KTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBjbGFtcGVkO1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogY2xhbXBlZDtcbiAgICAgIHAueSArPSBwLnZ5ICogY2xhbXBlZDtcbiAgICAgIHAudnkgKz0gMTgwICogY2xhbXBlZDtcbiAgICAgIHAuYW5nbGUgKz0gcC52QW5nbGUgKiBjbGFtcGVkO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kIGVkaXRvcmlhbCBwYXJjaG1lbnQgcG9zdGVyXG4gICAgdGhpcy5kcmF3QmFja2dyb3VuZCgpO1xuXG4gICAgLy8gMi4gVGl0bGUgc2NyZWVuIGFtYmllbnQgYW5pbWF0ZWQgcG9zdGVyIG9yIGFjdGl2ZSA1LVllYXIgVGltZWxpbmUgTWFwXG4gICAgaWYgKHRoaXMuZW5naW5lLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5kcmF3VGl0bGVBbWJpZW50UG9zdGVyKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZHJhd0dhbWVwbGF5VGltZWxpbmVNYXAoKTtcbiAgICB9XG5cbiAgICAvLyAzLiBQYXJ0aWNsZXMgJiBGbG9hdGluZyBDYWxsb3V0c1xuICAgIHRoaXMuZHJhd1BhcnRpY2xlcygpO1xuICAgIHRoaXMuZHJhd0NhbGxvdXRzKCk7XG5cbiAgICAvLyA0LiBIYXphcmQgdmlnbmV0dGUgZmxhc2ggb24gcm9hZGJsb2NrXG4gICAgaWYgKHRoaXMuaGF6YXJkRmxhc2ggPiAwKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTk2LCA3MywgNTEsICR7dGhpcy5oYXphcmRGbGFzaCAqIDAuNjV9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTg7XG4gICAgICBjdHguc3Ryb2tlUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JhY2tncm91bmQoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZjVlZmUxJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgaWYgKHRoaXMuYmdJbWFnZS5jb21wbGV0ZSAmJiB0aGlzLmJnSW1hZ2UubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3QgaW1nQXNwZWN0ID0gdGhpcy5iZ0ltYWdlLm5hdHVyYWxXaWR0aCAvIHRoaXMuYmdJbWFnZS5uYXR1cmFsSGVpZ2h0O1xuICAgICAgY29uc3Qgdmlld0FzcGVjdCA9IHRoaXMud2lkdGggLyB0aGlzLmhlaWdodDtcbiAgICAgIGxldCBkcmF3VyA9IHRoaXMud2lkdGg7XG4gICAgICBsZXQgZHJhd0ggPSB0aGlzLmhlaWdodDtcbiAgICAgIGxldCBveCA9IDA7XG4gICAgICBsZXQgb3kgPSAwO1xuICAgICAgaWYgKHZpZXdBc3BlY3QgPiBpbWdBc3BlY3QpIHtcbiAgICAgICAgZHJhd0ggPSB0aGlzLndpZHRoIC8gaW1nQXNwZWN0O1xuICAgICAgICBveSA9ICh0aGlzLmhlaWdodCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gdGhpcy5oZWlnaHQgKiBpbWdBc3BlY3Q7XG4gICAgICAgIG94ID0gKHRoaXMud2lkdGggLSBkcmF3VykgKiAwLjU7XG4gICAgICB9XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWFnZSwgb3gsIG95LCBkcmF3VywgZHJhd0gpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RpdGxlQW1iaWVudFBvc3RlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBjeCA9IHRoaXMud2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIDAuNTtcbiAgICBjb25zdCBtYXhSID0gTWF0aC5taW4odGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC40NDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuICAgIC8vIFNsb3dseSByb3RhdGluZyBkaWduaWZpZWQgZ2VvbWV0cmljIHN1bmJlYW1zXG4gICAgY3R4LnJvdGF0ZSh0aGlzLnRpbWUgKiAwLjA0KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE2OyBpKyspIHtcbiAgICAgIGN0eC5yb3RhdGUoKE1hdGguUEkgKiAyKSAvIDE2KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgICBjdHgubGluZVRvKG1heFIgKiAxLjQsIC0xOCk7XG4gICAgICBjdHgubGluZVRvKG1heFIgKiAxLjQsIDE4KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpICUgMiA9PT0gMCA/ICdyZ2JhKDIxNywgMTYyLCA1MiwgMC4wOSknIDogJ3JnYmEoMjcsIDQ4LCA3MywgMC4wNSknO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFN3ZWVwaW5nIGJyaWRnZSBhcmNoIHNpbGhvdWV0dGUgYmVoaW5kIHRpdGxlIHBvc3RlclxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNDUsIDEwNiwgNzksIDAuMjIpJztcbiAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgdGhpcy5oZWlnaHQgKiAwLjkyLCB0aGlzLndpZHRoICogMC4zNiwgTWF0aC5QSSAqIDEuMTIsIE1hdGguUEkgKiAxLjg4KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxOTYsIDczLCA1MSwgMC4xOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgOF0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCB0aGlzLmhlaWdodCAqIDAuOTYsIHRoaXMud2lkdGggKiAwLjQyLCBNYXRoLlBJICogMS4xMiwgTWF0aC5QSSAqIDEuODgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R2FtZXBsYXlUaW1lbGluZU1hcCgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZW5naW5lLnN0YXRlO1xuICAgIGNvbnN0IGNhbXBhaWduID0gQ0FNUEFJR05TW3N0YXRlLmNhbXBhaWduSWRdO1xuXG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IHRoaXMuaGVpZ2h0ID4gdGhpcy53aWR0aCAmJiB0aGlzLndpZHRoIDwgNjUwO1xuICAgIGNvbnN0IGlzU2hvcnRMYW5kc2NhcGUgPSB0aGlzLmhlaWdodCA8IDQ2MDtcblxuICAgIC8vIFNhZmUgdmVydGljYWwgYmFuZCBiZXR3ZWVuIHRvcCBIVUQgbWFzdGhlYWQgYW5kIGJvdHRvbSBTdHJhdGVneSBDYXJkIGRvY2tcbiAgICBjb25zdCB0b3BNYXJnaW4gPSBpc1Nob3J0TGFuZHNjYXBlID8gNjQgOiBpc1BvcnRyYWl0ID8gMTg2IDogOTI7XG4gICAgY29uc3QgYm90dG9tTWFyZ2luID0gaXNTaG9ydExhbmRzY2FwZSA/IDEyNiA6IGlzUG9ydHJhaXQgPyAzMTAgOiAyMjA7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDEyMCwgdGhpcy5oZWlnaHQgLSB0b3BNYXJnaW4gLSBib3R0b21NYXJnaW4pO1xuICAgIGNvbnN0IGNlbnRlclkgPSB0b3BNYXJnaW4gKyB1c2FibGVIICogMC41NjtcblxuICAgIC8vIDEuIENhbXBhaWduIEJhbm5lciBIZWFkZXIgKHN1YnRsZSBlZGl0b3JpYWwgcmliYm9uIGFib3ZlIGNvYWxpdGlvbiByb3cpXG4gICAgaWYgKCFpc1Nob3J0TGFuZHNjYXBlICYmICFpc1BvcnRyYWl0KSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY29uc3QgYmFubmVyWSA9IHRvcE1hcmdpbiArIDE0O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI3LCA0OCwgNzMsIDAuMDgpJztcbiAgICAgIGNvbnN0IGJ3ID0gTWF0aC5taW4odGhpcy53aWR0aCAtIDM2LCA1ODApO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCAodGhpcy53aWR0aCAtIGJ3KSAqIDAuNSwgYmFubmVyWSAtIDE0LCBidywgMjgsIDE0KTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzFiMzA0OSc7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtpc1BvcnRyYWl0ID8gMTMgOiAxNX1weCBTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWZgO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KFxuICAgICAgICBgJHtjYW1wYWlnbi50aXRsZS50b1VwcGVyQ2FzZSgpfSAgXHUwMEI3ICA1LVlFQVIgQ1JJU0lTIFRJTUVMSU5FIE1BUGAsXG4gICAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICAgIGJhbm5lcllcbiAgICAgICk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDIuIENvYWxpdGlvbiBOZXR3b3JrIFJvdyAoNCBDb21tdW5pdHkgR3JvdXBzICsgQW5pbWF0ZWQgQXJjaGVkIEJyaWRnZXMpXG4gICAgY29uc3QgY29hbGl0aW9uWSA9IGlzU2hvcnRMYW5kc2NhcGUgPyB0b3BNYXJnaW4gKyAyNiA6IGlzUG9ydHJhaXQgPyB0b3BNYXJnaW4gKyAyMiA6IHRvcE1hcmdpbiArIDY2O1xuICAgIGNvbnN0IGdyb3VwU3BhblcgPSBNYXRoLm1pbih0aGlzLndpZHRoIC0gNDgsIDc2MCk7XG4gICAgY29uc3QgZ3JvdXBTdGFydFggPSAodGhpcy53aWR0aCAtIGdyb3VwU3BhblcpICogMC41O1xuICAgIGNvbnN0IGdyb3VwU3RlcCA9IGdyb3VwU3BhblcgLyBNYXRoLm1heCgxLCBzdGF0ZS5ncm91cHMubGVuZ3RoIC0gMSk7XG5cbiAgICBjb25zdCBncm91cFBvaW50cyA9IHN0YXRlLmdyb3Vwcy5tYXAoKGcsIGlkeCkgPT4gKHtcbiAgICAgIHg6IGdyb3VwU3RhcnRYICsgaWR4ICogZ3JvdXBTdGVwLFxuICAgICAgeTogY29hbGl0aW9uWSxcbiAgICAgIGdyb3VwOiBnLFxuICAgIH0pKTtcblxuICAgIC8vIERyYXcgYXJjaGVkIENvYWxpdGlvbiBCcmlkZ2VzIGJldHdlZW4gYWRqYWNlbnQgZ3JvdXBzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBncm91cFBvaW50cy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBncm91cFBvaW50c1tpXTtcbiAgICAgIGNvbnN0IGIgPSBncm91cFBvaW50c1tpICsgMV07XG4gICAgICBjb25zdCBib3RoQ29ubmVjdGVkID0gYS5ncm91cC5jb25uZWN0ZWQgJiYgYi5ncm91cC5jb25uZWN0ZWQ7XG4gICAgICBjb25zdCBvbmVDb25uZWN0ZWQgPSBhLmdyb3VwLmNvbm5lY3RlZCB8fCBiLmdyb3VwLmNvbm5lY3RlZDtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGNvbnN0IG1pZFggPSAoYS54ICsgYi54KSAqIDAuNTtcbiAgICAgIGNvbnN0IGFyY2hMaWZ0ID0gaXNTaG9ydExhbmRzY2FwZSA/IDE2IDogMjY7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8obWlkWCwgYS55IC0gYXJjaExpZnQsIGIueCwgYi55KTtcblxuICAgICAgaWYgKGJvdGhDb25uZWN0ZWQpIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMyZDZhNGYnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gNTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIC8vIEFuaW1hdGVkIGdvbGQgcHVsc2UgdHJhdmVsaW5nIGFsb25nIGFjdGl2ZSBicmlkZ2VcbiAgICAgICAgY29uc3QgdCA9ICh0aGlzLnRpbWUgKiAwLjQ1ICsgaSAqIDAuMzMpICUgMTtcbiAgICAgICAgY29uc3QgcHggPSAoMSAtIHQpICogKDEgLSB0KSAqIGEueCArIDIgKiAoMSAtIHQpICogdCAqIG1pZFggKyB0ICogdCAqIGIueDtcbiAgICAgICAgY29uc3QgcHkgPSAoMSAtIHQpICogKDEgLSB0KSAqIGEueSArIDIgKiAoMSAtIHQpICogdCAqIChhLnkgLSBhcmNoTGlmdCkgKyB0ICogdCAqIGIueTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZDlhMjM0JztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHB4LCBweSwgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gb25lQ29ubmVjdGVkID8gJ3JnYmEoNDUsIDEwNiwgNzksIDAuNCknIDogJ3JnYmEoMjcsIDQ4LCA3MywgMC4yKSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzUsIDVdKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IGVhY2ggQ29tbXVuaXR5IEdyb3VwIG1lZGFsbGlvblxuICAgIGZvciAoY29uc3QgcHQgb2YgZ3JvdXBQb2ludHMpIHtcbiAgICAgIGNvbnN0IHIgPSBpc1Nob3J0TGFuZHNjYXBlID8gMTQgOiBpc1BvcnRyYWl0ID8gMTYgOiAyMDtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHB0LngsIHB0LnksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwdC5ncm91cC5jb25uZWN0ZWQgPyAnIzJkNmE0ZicgOiAnI2ZiZjdlZCc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHB0Lmdyb3VwLmNvbm5lY3RlZCA/ICcjZDlhMjM0JyA6ICcjMWIzMDQ5JztcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgaWYgKHB0Lmdyb3VwLmNvbm5lY3RlZCAmJiB0aGlzLmJyaWRnZUltYWdlLmNvbXBsZXRlICYmIHRoaXMuYnJpZGdlSW1hZ2UubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgICBjb25zdCBpY29uUyA9IHIgKiAxLjM1O1xuICAgICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYnJpZGdlSW1hZ2UsIHB0LnggLSBpY29uUyAqIDAuNSwgcHQueSAtIGljb25TICogMC41LCBpY29uUywgaWNvblMpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IHB0Lmdyb3VwLmNvbm5lY3RlZCA/ICcjZmJmN2VkJyA6ICcjMWIzMDQ5JztcbiAgICAgICAgY3R4LmZvbnQgPSBgNzAwICR7aXNTaG9ydExhbmRzY2FwZSA/IDEwIDogMTJ9cHggc3lzdGVtLXVpLCBzYW5zLXNlcmlmYDtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChwdC5ncm91cC5jb25uZWN0ZWQgPyAnXHUyNzEzJyA6ICcrJywgcHQueCwgcHQueSArIDAuNSk7XG4gICAgICB9XG5cbiAgICAgIC8vIExhYmVsIHVuZGVyIG1lZGFsbGlvblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHB0Lmdyb3VwLmNvbm5lY3RlZCA/ICcjMWY0ZDM5JyA6ICcjNGI1NzY4JztcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke2lzU2hvcnRMYW5kc2NhcGUgPyAxMCA6IGlzUG9ydHJhaXQgPyAxMSA6IDEyLjV9cHggc3lzdGVtLXVpLCBzYW5zLXNlcmlmYDtcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICAgIGN0eC5maWxsVGV4dChwdC5ncm91cC5zaG9ydE5hbWUsIHB0LngsIHB0LnkgKyByICsgNCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDMuIDUtWWVhciBDcmlzaXMgVGltZWxpbmUgVHJhY2sgKDIwIFF1YXJ0ZXJzIGdyb3VwZWQgaW50byBZZWFycyAxXHUyMDEzNSlcbiAgICB0aGlzLm5vZGVQb3NpdGlvbnMgPSBbXTtcbiAgICBjb25zdCB0cmFja01hcmdpblggPSBpc1BvcnRyYWl0ID8gMjYgOiA1NjtcbiAgICBjb25zdCB0cmFja1cgPSBNYXRoLm1heCgyNDAsIHRoaXMud2lkdGggLSB0cmFja01hcmdpblggKiAyKTtcbiAgICBjb25zdCB0aW1lbGluZVkgPSBpc1Nob3J0TGFuZHNjYXBlXG4gICAgICA/IHRvcE1hcmdpbiArIHVzYWJsZUggKiAwLjcyXG4gICAgICA6IE1hdGgubWF4KGNvYWxpdGlvblkgKyAoaXNQb3J0cmFpdCA/IDY2IDogODIpLCBjZW50ZXJZICsgMjYpO1xuXG4gICAgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIC8vIFNlcnBlbnRpbmUgMi1yb3cgdGltZWxpbmUgb24gdGFsbCBwb3J0cmFpdCBwaG9uZXMgKFllYXJzIDEtMyB0b3Agcm93LCBZZWFycyA0LTUgYm90dG9tIHJvdylcbiAgICAgIHRoaXMuZHJhd1BvcnRyYWl0U2VycGVudGluZVRpbWVsaW5lKHRyYWNrTWFyZ2luWCwgdHJhY2tXLCB0aW1lbGluZVkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRyYXdIb3Jpem9udGFsVGltZWxpbmUodHJhY2tNYXJnaW5YLCB0cmFja1csIHRpbWVsaW5lWSwgaXNTaG9ydExhbmRzY2FwZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SG9yaXpvbnRhbFRpbWVsaW5lKFxuICAgIHN0YXJ0WDogbnVtYmVyLFxuICAgIHRyYWNrVzogbnVtYmVyLFxuICAgIGJhc2VZOiBudW1iZXIsXG4gICAgY29tcGFjdDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZW5naW5lLnN0YXRlO1xuICAgIGNvbnN0IHN0ZXBYID0gdHJhY2tXIC8gKFRPVEFMX1FVQVJURVJTIC0gMSk7XG5cbiAgICAvLyBEcmF3IDUgWWVhciBnZW9tZXRyaWMgYmFubmVyIGJsb2NrcyBiZWhpbmQgdGhlIG5vZGVzXG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCA1OyB5KyspIHtcbiAgICAgIGNvbnN0IHgwID0gc3RhcnRYICsgeSAqIDQgKiBzdGVwWCAtIDEwO1xuICAgICAgY29uc3QgeDEgPSBzdGFydFggKyAoeSAqIDQgKyAzKSAqIHN0ZXBYICsgMTA7XG4gICAgICBjb25zdCBidyA9IHgxIC0geDA7XG4gICAgICBjb25zdCBiaCA9IGNvbXBhY3QgPyA1MiA6IDc2O1xuICAgICAgY29uc3QgYnkgPSBiYXNlWSAtIGJoICogMC41O1xuICAgICAgY29uc3QgaXNDdXJyZW50WWVhciA9IHN0YXRlLnllYXIgPT09IHkgKyAxO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzQ3VycmVudFllYXJcbiAgICAgICAgPyAncmdiYSgyMTcsIDE2MiwgNTIsIDAuMTYpJ1xuICAgICAgICA6IHkgJSAyID09PSAwXG4gICAgICAgICAgPyAncmdiYSgyNywgNDgsIDczLCAwLjA2KSdcbiAgICAgICAgICA6ICdyZ2JhKDQ1LCAxMDYsIDc5LCAwLjA2KSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0N1cnJlbnRZZWFyID8gJyNkOWEyMzQnIDogJ3JnYmEoMjcsIDQ4LCA3MywgMC4yKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNDdXJyZW50WWVhciA/IDIgOiAxO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4MCwgYnksIGJ3LCBiaCwgOCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBZZWFyIGdlb21ldHJpYyBoZWFkZXIgZmxhZ1xuICAgICAgY29uc3QgZmxhZ1cgPSBjb21wYWN0ID8gNTYgOiA3NDtcbiAgICAgIGNvbnN0IGZsYWdIID0gY29tcGFjdCA/IDE4IDogMjI7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNDdXJyZW50WWVhciA/ICcjMWIzMDQ5JyA6ICcjNGI1NzY4JztcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeDAgKyAoYncgLSBmbGFnVykgKiAwLjUsIGJ5IC0gZmxhZ0ggKiAwLjY1LCBmbGFnVywgZmxhZ0gsIDQpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJmN2VkJztcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDEyfXB4IHN5c3RlbS11aSwgc2Fucy1zZXJpZmA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoYFlFQVIgJHt5ICsgMX1gLCB4MCArIGJ3ICogMC41LCBieSAtIGZsYWdIICogMC4xNSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIENvbm5lY3RpbmcgdGltZWxpbmUgc3BpbmVcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI3LCA0OCwgNzMsIDAuMjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhzdGFydFgsIGJhc2VZKTtcbiAgICBjdHgubGluZVRvKHN0YXJ0WCArIHRyYWNrVywgYmFzZVkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFByb2dyZXNzIHNwaW5lIGluIGJvbGQgbmF2eS9mb3Jlc3RcbiAgICBjb25zdCBwcm9nWCA9IHN0YXJ0WCArIHN0YXRlLnF1YXJ0ZXJJbmRleCAqIHN0ZXBYO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMmQ2YTRmJztcbiAgICBjdHgubGluZVdpZHRoID0gNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhzdGFydFgsIGJhc2VZKTtcbiAgICBjdHgubGluZVRvKHByb2dYLCBiYXNlWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBEcmF3IDIwIFF1YXJ0ZXIgbm9kZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IFRPVEFMX1FVQVJURVJTOyBpKyspIHtcbiAgICAgIGNvbnN0IG54ID0gc3RhcnRYICsgaSAqIHN0ZXBYO1xuICAgICAgY29uc3QgbnkgPSBiYXNlWTtcbiAgICAgIGNvbnN0IHIgPSBpID09PSBzdGF0ZS5xdWFydGVySW5kZXggPyAoY29tcGFjdCA/IDEwIDogMTMpIDogY29tcGFjdCA/IDcgOiA5O1xuICAgICAgdGhpcy5ub2RlUG9zaXRpb25zLnB1c2goeyB4OiBueCwgeTogbnksIHIsIGluZGV4OiBpIH0pO1xuICAgICAgdGhpcy5kcmF3UXVhcnRlck5vZGUobngsIG55LCByLCBpLCBjb21wYWN0KTtcbiAgICB9XG5cbiAgICAvLyBGaW5hbCBHb2FsIFNlYWwgYXQgWWVhciA1IFE0XG4gICAgaWYgKCFjb21wYWN0ICYmIHRoaXMuZW1ibGVtSW1hZ2UuY29tcGxldGUgJiYgdGhpcy5lbWJsZW1JbWFnZS5uYXR1cmFsV2lkdGggPiAwKSB7XG4gICAgICBjb25zdCBlbmRYID0gc3RhcnRYICsgdHJhY2tXO1xuICAgICAgY29uc3Qgc2VhbFNpemUgPSAzNjtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBzdGF0ZS5zaWduYXR1cmVzID49IHN0YXRlLnNpZ25hdHVyZUdvYWwgPyAxIDogMC40NTtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoXG4gICAgICAgIHRoaXMuZW1ibGVtSW1hZ2UsXG4gICAgICAgIGVuZFggLSBzZWFsU2l6ZSAqIDAuNSxcbiAgICAgICAgYmFzZVkgKyAyNCxcbiAgICAgICAgc2VhbFNpemUsXG4gICAgICAgIHNlYWxTaXplXG4gICAgICApO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQb3J0cmFpdFNlcnBlbnRpbmVUaW1lbGluZShzdGFydFg6IG51bWJlciwgdHJhY2tXOiBudW1iZXIsIGJhc2VZOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBzdGF0ZSA9IHRoaXMuZW5naW5lLnN0YXRlO1xuICAgIC8vIDIgcm93cyBvZiAxMCBxdWFydGVycyBlYWNoIChSb3cgMTogUTAuLlE5LCBSb3cgMjogUTEwLi5RMTkpXG4gICAgY29uc3Qgcm93R2FwID0gNzg7XG4gICAgY29uc3Qgcm93MVkgPSBiYXNlWSAtIHJvd0dhcCAqIDAuMzU7XG4gICAgY29uc3Qgcm93MlkgPSBiYXNlWSArIHJvd0dhcCAqIDAuNjU7XG4gICAgY29uc3Qgc3RlcFggPSB0cmFja1cgLyA5O1xuXG4gICAgLy8gU3BpbmUgbGluZXNcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI3LCA0OCwgNzMsIDAuMjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHN0YXJ0WCwgcm93MVkpO1xuICAgIGN0eC5saW5lVG8oc3RhcnRYICsgdHJhY2tXLCByb3cxWSk7XG4gICAgY3R4LmxpbmVUbyhzdGFydFggKyB0cmFja1csIHJvdzJZKTtcbiAgICBjdHgubGluZVRvKHN0YXJ0WCwgcm93MlkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gUm93IHllYXIgY2FwdGlvbnNcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFiMzA0OSc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggc3lzdGVtLXVpLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsVGV4dCgnWUVBUlMgMSBcdTIwMTMgMyAoUTFcdTIwMTNRMTApJywgc3RhcnRYLCByb3cxWSAtIDI0KTtcbiAgICBjdHguZmlsbFRleHQoJ1lFQVJTIDMgXHUyMDEzIDUgKFExMVx1MjAxM1EyMCBcdTAwQjcgVk9URSBERUFETElORSknLCBzdGFydFgsIHJvdzJZIC0gMjQpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IFRPVEFMX1FVQVJURVJTOyBpKyspIHtcbiAgICAgIGNvbnN0IGlzUm93MSA9IGkgPCAxMDtcbiAgICAgIGNvbnN0IGNvbCA9IGlzUm93MSA/IGkgOiAxOSAtIGk7IC8vIHNlcnBlbnRpbmUgcmlnaHQtdG8tbGVmdCBvbiByb3cgMlxuICAgICAgY29uc3QgbnggPSBzdGFydFggKyBjb2wgKiBzdGVwWDtcbiAgICAgIGNvbnN0IG55ID0gaXNSb3cxID8gcm93MVkgOiByb3cyWTtcbiAgICAgIGNvbnN0IHIgPSBpID09PSBzdGF0ZS5xdWFydGVySW5kZXggPyAxMSA6IDg7XG4gICAgICB0aGlzLm5vZGVQb3NpdGlvbnMucHVzaCh7IHg6IG54LCB5OiBueSwgciwgaW5kZXg6IGkgfSk7XG4gICAgICB0aGlzLmRyYXdRdWFydGVyTm9kZShueCwgbnksIHIsIGksIHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1F1YXJ0ZXJOb2RlKFxuICAgIG54OiBudW1iZXIsXG4gICAgbnk6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICAgaW5kZXg6IG51bWJlcixcbiAgICBjb21wYWN0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHN0YXRlID0gdGhpcy5lbmdpbmUuc3RhdGU7XG4gICAgY29uc3QgcmVjID0gc3RhdGUuaGlzdG9yeVtpbmRleF07XG4gICAgY29uc3QgaXNQYXN0ID0gaW5kZXggPCBzdGF0ZS5xdWFydGVySW5kZXg7XG4gICAgY29uc3QgaXNDdXJyZW50ID0gaW5kZXggPT09IHN0YXRlLnF1YXJ0ZXJJbmRleDtcblxuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBBY3RpdmUgcHVsc2luZyBnb2xkIGNvbXBhc3MgaGFsb1xuICAgIGlmIChpc0N1cnJlbnQpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHRoaXMudGltZSAqIDQuNSkgKiAwLjIyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhueCwgbnksIHIgKiAxLjU1ICogcHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMTcsIDE2MiwgNTIsIDAuMzIpJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMobngsIG55LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgaWYgKGlzQ3VycmVudCkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZDlhMjM0JztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMWIzMDQ5JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIH0gZWxzZSBpZiAoaXNQYXN0KSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcmVjLmNhcmRzUGxheWVkLmxlbmd0aCA+IDAgPyByZWMuYmFubmVyQ29sb3IgOiAnIzhlOTlhOCc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFiMzA0OSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJmN2VkJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI3LCA0OCwgNzMsIDAuNDUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIH1cbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFNtYWxsIHJvYWRibG9jayBiYWRnZSBhYm92ZSBub2RlIGlmIHJvYWRibG9jayBvY2N1cnJlZCB0aGVyZVxuICAgIGlmIChyZWMucm9hZGJsb2NrVGl0bGUgJiYgdGhpcy5yb2FkYmxvY2tJbWFnZS5jb21wbGV0ZSAmJiB0aGlzLnJvYWRibG9ja0ltYWdlLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IHN6ID0gY29tcGFjdCA/IDE2IDogMjA7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMucm9hZGJsb2NrSW1hZ2UsIG54IC0gc3ogKiAwLjUsIG55IC0gciAtIHN6IC0gMiwgc3osIHN6KTtcbiAgICB9XG5cbiAgICAvLyBRdWFydGVyIG51bWJlciBsYWJlbCAoUTEuLlE0KVxuICAgIGlmICghY29tcGFjdCB8fCBpc0N1cnJlbnQgfHwgaW5kZXggJSA0ID09PSAwKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNDdXJyZW50ID8gJyMxYjMwNDknIDogJyM0YjU3NjgnO1xuICAgICAgY3R4LmZvbnQgPSBgJHtpc0N1cnJlbnQgPyAnODAwJyA6ICc2MDAnfSAke2NvbXBhY3QgPyA5LjUgOiAxMX1weCBzeXN0ZW0tdWksIHNhbnMtc2VyaWZgO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgICAgY3R4LmZpbGxUZXh0KGBRJHtyZWMucXVhcnRlcn1gLCBueCwgbnkgKyByICsgNSk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhcnRpY2xlcygpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHgudHJhbnNsYXRlKHAueCwgcC55KTtcbiAgICAgIGN0eC5yb3RhdGUocC5hbmdsZSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5maWxsUmVjdCgtcC5zaXplICogMC41LCAtcC5zaXplICogMC4zLCBwLnNpemUsIHAuc2l6ZSAqIDAuNik7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NhbGxvdXRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmVuZ2luZS5jYWxsb3V0cykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ub2RlUG9zaXRpb25zW2MucXVhcnRlckluZGV4XTtcbiAgICAgIGlmICghcG9zKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHByb2dyZXNzID0gYy5hZ2UgLyBjLm1heEFnZTtcbiAgICAgIGNvbnN0IGFscGhhID0gcHJvZ3Jlc3MgPCAwLjcgPyAxIDogTWF0aC5tYXgoMCwgMSAtIChwcm9ncmVzcyAtIDAuNykgLyAwLjMpO1xuICAgICAgY29uc3QgeSA9IHBvcy55IC0gMjYgLSBwcm9ncmVzcyAqIDQ0O1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTRweCBzeXN0ZW0tdWksIHNhbnMtc2VyaWYnO1xuICAgICAgY29uc3QgdyA9IGN0eC5tZWFzdXJlVGV4dChjLnRleHQpLndpZHRoICsgMTY7XG4gICAgICBjb25zdCBjeCA9IE1hdGgubWF4KHcgKiAwLjUgKyAxMiwgTWF0aC5taW4odGhpcy53aWR0aCAtIHcgKiAwLjUgLSAxMiwgcG9zLngpKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZiZjdlZCc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjLmNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGN4IC0gdyAqIDAuNSwgeSAtIDEyLCB3LCAyNCwgMTIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGMuY29sb3I7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoYy50ZXh0LCBjeCwgeSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5saW5lVG8oeCArIHcgLSByLCB5KTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSwgeCArIHcsIHkgKyByKTtcbiAgICBjdHgubGluZVRvKHggKyB3LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5ICsgaCwgeCArIHcgLSByLCB5ICsgaCk7XG4gICAgY3R4LmxpbmVUbyh4ICsgciwgeSArIGgpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHkgKyBoLCB4LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5saW5lVG8oeCwgeSArIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHksIHggKyByLCB5KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cblxuICBwdWJsaWMgZGVzdHJveSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbnZhcy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHRoaXMuaGFuZGxlUG9pbnRlckRvd24pO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ0FNUEFJR05TLCBHTE9TU0FSWV9FTlRSSUVTLCBURVNUSU1PTllfT1BUSU9OUywgVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgY2l2aWNBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBDaXZpY0dhbWVFbmdpbmUgfSBmcm9tICcuL2VuZ2luZSc7XG5pbXBvcnQgdHlwZSB7IENhbXBhaWduSWQsIENpdmljR2FtZVN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBDaXZpY1VJQ29udHJvbGxlciB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5naW5lOiBDaXZpY0dhbWVFbmdpbmU7XG4gIHByaXZhdGUgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGVuZ2luZTogQ2l2aWNHYW1lRW5naW5lKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLmVuZ2luZSA9IGVuZ2luZTtcbiAgICB0aGlzLmVuZ2luZS5vbignc3RhdGVDaGFuZ2VkJywgKHN0YXRlKSA9PiB0aGlzLnJlbmRlcihzdGF0ZSkpO1xuICAgIHRoaXMucmVuZGVyKHRoaXMuZW5naW5lLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5T3BlbiA9ICF0aGlzLmdsb3NzYXJ5T3BlbjtcbiAgICBjaXZpY0F1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMucmVuZGVyKHRoaXMuZW5naW5lLnN0YXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKHN0YXRlOiBDaXZpY0dhbWVTdGF0ZSk6IHZvaWQge1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSB0aGlzLmJ1aWxkVGl0bGVIVE1MKHN0YXRlKSArICh0aGlzLmdsb3NzYXJ5T3BlbiA/IHRoaXMuYnVpbGRHbG9zc2FyeU1vZGFsSFRNTCgpIDogJycpO1xuICAgICAgdGhpcy5iaW5kVGl0bGVFdmVudHMoKTtcbiAgICAgIHRoaXMuYmluZEdsb3NzYXJ5RXZlbnRzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgaGFzTW9kYWwgPSBCb29sZWFuKFxuICAgICAgdGhpcy5nbG9zc2FyeU9wZW4gfHxcbiAgICAgIHN0YXRlLnBlbmRpbmdFeHBsYWluZXIgfHxcbiAgICAgIHN0YXRlLmFjdGl2ZVJvYWRibG9jayB8fFxuICAgICAgc3RhdGUuaGVhcmluZy5hY3RpdmUgfHxcbiAgICAgIHN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJ1xuICAgICk7XG5cbiAgICBjb25zdCBwYXJ0czogc3RyaW5nW10gPSBbXTtcbiAgICBpZiAoIWhhc01vZGFsKSB7XG4gICAgICBwYXJ0cy5wdXNoKHRoaXMuYnVpbGRUb3BIdWRIVE1MKHN0YXRlKSk7XG4gICAgICBwYXJ0cy5wdXNoKHRoaXMuYnVpbGRCb3R0b21Eb2NrSFRNTChzdGF0ZSkpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmdsb3NzYXJ5T3Blbikge1xuICAgICAgcGFydHMucHVzaCh0aGlzLmJ1aWxkR2xvc3NhcnlNb2RhbEhUTUwoKSk7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5wZW5kaW5nRXhwbGFpbmVyKSB7XG4gICAgICBwYXJ0cy5wdXNoKHRoaXMuYnVpbGRFeHBsYWluZXJNb2RhbEhUTUwoc3RhdGUpKTtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLmFjdGl2ZVJvYWRibG9jaykge1xuICAgICAgcGFydHMucHVzaCh0aGlzLmJ1aWxkUm9hZGJsb2NrTW9kYWxIVE1MKHN0YXRlKSk7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5oZWFyaW5nLmFjdGl2ZSkge1xuICAgICAgcGFydHMucHVzaCh0aGlzLmJ1aWxkSGVhcmluZ01vZGFsSFRNTChzdGF0ZSkpO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICBwYXJ0cy5wdXNoKHRoaXMuYnVpbGRHYW1lT3Zlck1vZGFsSFRNTChzdGF0ZSkpO1xuICAgIH1cblxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBwYXJ0cy5qb2luKCcnKTtcbiAgICB0aGlzLmJpbmRHYW1lcGxheUV2ZW50cyhzdGF0ZSk7XG4gICAgdGhpcy5iaW5kR2xvc3NhcnlFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRUaXRsZUhUTUwoc3RhdGU6IENpdmljR2FtZVN0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBjbGVhbkFpciA9IENBTVBBSUdOUy5jbGVhbl9haXI7XG4gICAgY29uc3QgbGlicmFyeSA9IENBTVBBSUdOUy5saWJyYXJ5O1xuICAgIGNvbnN0IHByb2YgPSB0aGlzLmVuZ2luZS5wcm9maWxlO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1vdmVybGF5XCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbGFiZWw9XCJCcmlkZ2VzIHRvIFJlZm9ybSBUaXRsZSBTY3JlZW5cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXBvc3RlclwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGl0bGUta2lja2VyXCI+NS1ZZWFyIENpdmljLUhpc3RvcnkgU3RyYXRlZ3kgXHUwMEI3IENyaXNpcyBUaW1lbGluZSBNYXA8L3NwYW4+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWhlYWRlci1yb3dcIj5cbiAgICAgICAgICAgIDxpbWcgY2xhc3M9XCJ0aXRsZS1lbWJsZW1cIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9jaXZpY19lbWJsZW0ucG5nXCIgYWx0PVwiQnJpZGdlcyB0byBSZWZvcm0gQ3Jlc3RcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nLWdyb3VwXCI+XG4gICAgICAgICAgICAgIDxoMSBjbGFzcz1cInRpdGxlLW1haW5cIj5CcmlkZ2VzIHRvIFJlZm9ybTwvaDE+XG4gICAgICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+XG4gICAgICAgICAgICAgICAgVHVybiBuZWlnaGJvcmhvb2QgZ3JpZXZhbmNlcyBpbnRvIGxhc3RpbmcgY2l0eSBsYXcgdGhyb3VnaCBncmFzc3Jvb3RzIG9yZ2FuaXppbmcsXG4gICAgICAgICAgICAgICAgY29hbGl0aW9uIGJyaWRnZXMsIGFuZCBkaXNjaXBsaW5lZCBub252aW9sZW50IHN0cmF0ZWd5LlxuICAgICAgICAgICAgICA8L3A+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYW1wYWlnbi1ncmlkXCI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImNhbXBhaWduLW9wdGlvbiAke3N0YXRlLmNhbXBhaWduSWQgPT09ICdjbGVhbl9haXInID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtY2FtcGFpZ249XCJjbGVhbl9haXJcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYW1wYWlnbi1iYWRnZVwiPiR7Y2xlYW5BaXIuYmFkZ2V9PC9zcGFuPlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJjYW1wYWlnbi10aXRsZVwiPiR7Y2xlYW5BaXIudGl0bGV9PC9oMj5cbiAgICAgICAgICAgICAgPHAgY2xhc3M9XCJjYW1wYWlnbi1kZXNjXCI+JHtjbGVhbkFpci5zdW1tYXJ5fTwvcD5cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJjYW1wYWlnbi1vcHRpb24gJHtzdGF0ZS5jYW1wYWlnbklkID09PSAnbGlicmFyeScgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1jYW1wYWlnbj1cImxpYnJhcnlcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYW1wYWlnbi1iYWRnZVwiPiR7bGlicmFyeS5iYWRnZX08L3NwYW4+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cImNhbXBhaWduLXRpdGxlXCI+JHtsaWJyYXJ5LnRpdGxlfTwvaDI+XG4gICAgICAgICAgICAgIDxwIGNsYXNzPVwiY2FtcGFpZ24tZGVzY1wiPiR7bGlicmFyeS5zdW1tYXJ5fTwvcD5cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLXN0YXJ0LWdhbWVcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeSB0aXRsZS1zdGFydC1idG5cIj5cbiAgICAgICAgICAgICAgU3RhcnQgQ2FtcGFpZ25cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJidG4tdGl0bGUtZ2xvc3NhcnlcIiBjbGFzcz1cImJ0blwiPlxuICAgICAgICAgICAgICBDaXZpYyBHbG9zc2FyeVxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBpZD1cImJ0bi10aXRsZS1tdXRlXCIgY2xhc3M9XCJidG5cIj5cbiAgICAgICAgICAgICAgJHtjaXZpY0F1ZGlvLmlzTXV0ZWQoKSA/ICdBdWRpbzogT2ZmJyA6ICdBdWRpbzogT24nfVxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcmVjb3JkXCI+XG4gICAgICAgICAgICA8c3Bhbj5SZWZvcm1zIFBhc3NlZDogPHN0cm9uZz4ke3Byb2YudmljdG9yaWVzfTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPkJlc3QgU2NvcmU6IDxzdHJvbmc+JHtwcm9mLmJlc3RTY29yZX08L3N0cm9uZz48L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj5JbnRlcmFjdGl2ZSBLXHUyMDEzMTIgVHV0b3JpYWwgSW5jbHVkZWQ8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRUb3BIdWRIVE1MKHN0YXRlOiBDaXZpY0dhbWVTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3Qgc2lnUGN0ID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChzdGF0ZS5zaWduYXR1cmVzIC8gc3RhdGUuc2lnbmF0dXJlR29hbCkgKiAxMDApKTtcbiAgICBjb25zdCB0cFBpcHMgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiBzdGF0ZS5tYXhUcCB9LCAoXywgaSkgPT5cbiAgICAgIGA8c3BhbiBjbGFzcz1cInRwLXBpcCAke2kgPCBzdGF0ZS50cCA/ICdmaWxsZWQnIDogJyd9XCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+PC9zcGFuPmBcbiAgICApLmpvaW4oJycpO1xuICAgIGNvbnN0IGJyaWRnZURvdHMgPSBzdGF0ZS5ncm91cHNcbiAgICAgIC5tYXAoKGcpID0+IGA8c3BhbiBjbGFzcz1cImJyaWRnZS1kb3QgJHtnLmNvbm5lY3RlZCA/ICdhY3RpdmUnIDogJyd9XCIgdGl0bGU9XCIke2cubmFtZX1cIj48L3NwYW4+YClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8aGVhZGVyIGNsYXNzPVwiaHVkLXRvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLW1hc3RoZWFkIGludGVyYWN0aXZlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1kYXRlLXBpbGxcIj5ZRUFSICR7c3RhdGUueWVhcn0gXHUwMEI3IFEke3N0YXRlLnF1YXJ0ZXJ9PC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXN0YXRzLWdyb3VwXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXN0YXRcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0LWxhYmVsXCI+PHNwYW4+VGFjdGljYWwgUHRzPC9zcGFuPjxzcGFuIGNsYXNzPVwiaHVkLXN0YXQtdmFsdWVcIj4ke3N0YXRlLnRwfS8ke3N0YXRlLm1heFRwfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC10cC1waXBzXCI+JHt0cFBpcHN9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtc3RhdC1sYWJlbFwiPjxzcGFuPk1vbWVudHVtPC9zcGFuPjxzcGFuIGNsYXNzPVwiaHVkLXN0YXQtdmFsdWVcIj4ke3N0YXRlLm1vbWVudHVtfSU8L3NwYW4+PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtYmFyLXRyYWNrXCI+PGRpdiBjbGFzcz1cImh1ZC1iYXItZmlsbCBodWQtYmFyLW1vbWVudHVtXCIgc3R5bGU9XCJ3aWR0aDoke3N0YXRlLm1vbWVudHVtfSVcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXN0YXRcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0LWxhYmVsXCI+PHNwYW4+U2lnbmF0dXJlczwvc3Bhbj48c3BhbiBjbGFzcz1cImh1ZC1zdGF0LXZhbHVlXCI+JHtzdGF0ZS5zaWduYXR1cmVzfS8ke3N0YXRlLnNpZ25hdHVyZUdvYWx9PC9zcGFuPjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWJhci10cmFja1wiPjxkaXYgY2xhc3M9XCJodWQtYmFyLWZpbGwgaHVkLWJhci1zaWduYXR1cmVzXCIgc3R5bGU9XCJ3aWR0aDoke3NpZ1BjdH0lXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtc3RhdC1sYWJlbFwiPjxzcGFuPkJyaWRnZXM8L3NwYW4+PHNwYW4gY2xhc3M9XCJodWQtc3RhdC12YWx1ZVwiPiR7c3RhdGUuYnJpZGdlc0NvdW50fS8ke3N0YXRlLmdyb3Vwcy5sZW5ndGh9PC9zcGFuPjwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWJyaWRnZXMtZG90c1wiPiR7YnJpZGdlRG90c308L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWNvbnRyb2xzIGludGVyYWN0aXZlXCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJidG4tZ2xvc3NhcnlcIiBjbGFzcz1cImJ0biBidG4tc21cIiB0aXRsZT1cIk9wZW4gQ2l2aWMgR2xvc3NhcnkgKEcpXCI+R2xvc3Nhcnk8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBpZD1cImJ0bi10dXRvcmlhbFwiIGNsYXNzPVwiYnRuIGJ0bi1zbVwiIHRpdGxlPVwiUmVwbGF5IEludGVyYWN0aXZlIEd1aWRlXCI+R3VpZGU8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBpZD1cImJ0bi1tdXRlXCIgY2xhc3M9XCJidG4gYnRuLXNtXCIgdGl0bGU9XCJUb2dnbGUgQXVkaW8gKE0pXCI+JHtjaXZpY0F1ZGlvLmlzTXV0ZWQoKSA/ICdVbm11dGUnIDogJ0F1ZGlvJ308L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2hlYWRlcj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFR1dG9yaWFsRG9ja0hUTUwoc3RhdGU6IENpdmljR2FtZVN0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBpbmZvID0gVFVUT1JJQUxfU1RFUFMuZmluZCgodCkgPT4gdC5zdGVwID09PSBzdGF0ZS50dXRvcmlhbFN0ZXApO1xuICAgIGlmICghaW5mbykgcmV0dXJuICcnO1xuICAgIGNvbnN0IGlzSW50ZXJhY3RpdmVTdGVwID0gc3RhdGUudHV0b3JpYWxTdGVwID09PSAzO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxhc2lkZSBjbGFzcz1cInR1dG9yaWFsLWRvY2sgaW50ZXJhY3RpdmVcIiBhcmlhLWxpdmU9XCJwb2xpdGVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInR1dG9yaWFsLWNvcHlcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInR1dG9yaWFsLXN0ZXAtdGFnXCI+JHtpbmZvLmxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICA8cCBjbGFzcz1cInR1dG9yaWFsLXRleHRcIj4ke2luZm8udGV4dH08L3A+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidHV0b3JpYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICAhaXNJbnRlcmFjdGl2ZVN0ZXBcbiAgICAgICAgICAgICAgPyBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJidG4tdHV0LW5leHRcIiBjbGFzcz1cImJ0biBidG4tZ29sZCBidG4tc21cIj4ke3N0YXRlLnR1dG9yaWFsU3RlcCA9PT0gNCA/ICdHb3QgSXQhJyA6ICdOZXh0J308L2J1dHRvbj5gXG4gICAgICAgICAgICAgIDogJydcbiAgICAgICAgICB9XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJidG4tdHV0LXNraXBcIiBjbGFzcz1cImJ0biBidG4tc21cIj5Ta2lwPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9hc2lkZT5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEJvdHRvbURvY2tIVE1MKHN0YXRlOiBDaXZpY0dhbWVTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3QgbXVsdCA9IHRoaXMuZW5naW5lLmdldFNpZ25hdHVyZU11bHRpcGxpZXIoKTtcbiAgICBjb25zdCBjYW5Wb3RlID0gc3RhdGUuc2lnbmF0dXJlcyA+PSBzdGF0ZS5zaWduYXR1cmVHb2FsO1xuICAgIGNvbnN0IGlzRmluYWxRdWFydGVyID0gc3RhdGUucXVhcnRlckluZGV4ID49IDE5O1xuXG4gICAgY29uc3QgY2FyZHNIVE1MID0gc3RhdGUuaGFuZFxuICAgICAgLm1hcCgoY2FyZCkgPT4ge1xuICAgICAgICBjb25zdCBkaXNhYmxlZCA9XG4gICAgICAgICAgY2FyZC5wbGF5ZWRUaGlzVHVybiB8fFxuICAgICAgICAgIHN0YXRlLnRwIDwgY2FyZC5jb3N0IHx8XG4gICAgICAgICAgQm9vbGVhbihzdGF0ZS5hY3RpdmVSb2FkYmxvY2spIHx8XG4gICAgICAgICAgc3RhdGUuaGVhcmluZy5hY3RpdmU7XG4gICAgICAgIGNvbnN0IHByb2pTaWcgPSBNYXRoLnJvdW5kKGNhcmQuc2lnbmF0dXJlcyAqIG11bHQpO1xuICAgICAgICBjb25zdCBoaWdobGlnaHQgPSBzdGF0ZS50dXRvcmlhbFN0ZXAgPT09IDMgJiYgIWRpc2FibGVkID8gJ3R1dG9yaWFsLWhpZ2hsaWdodCcgOiAnJztcblxuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwic3RyYXRlZ3ktY2FyZCAke2hpZ2hsaWdodH1cIiBkYXRhLWNhdGVnb3J5PVwiJHtjYXJkLmNhdGVnb3J5fVwiIGRhdGEtY2FyZC1pZD1cIiR7Y2FyZC5pbnN0YW5jZUlkfVwiICR7ZGlzYWJsZWQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtdG9wLWJhclwiPlxuICAgICAgICAgICAgICA8aW1nIGNsYXNzPVwiY2FyZC1pY29uXCIgc3JjPVwiJHtjYXJkLmljb259XCIgYWx0PVwiXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLXRpdGxlLXdyYXBcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1jYXRlZ29yeVwiPiR7Y2FyZC5jYXRlZ29yeX08L2Rpdj5cbiAgICAgICAgICAgICAgICA8aDMgY2xhc3M9XCJjYXJkLXRpdGxlXCI+JHtjYXJkLnRpdGxlfTwvaDM+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhcmQtY29zdFwiPiR7Y2FyZC5wbGF5ZWRUaGlzVHVybiA/ICdET05FJyA6IGAke2NhcmQuY29zdH0gVFBgfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtZWZmZWN0c1wiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImVmZmVjdC1waWxsIHNpZ1wiPiske3Byb2pTaWd9IFNpZ25hdHVyZXM8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZWZmZWN0LXBpbGwgbW9tXCI+KyR7Y2FyZC5tb21lbnR1bX0lIE1vbWVudHVtPC9zcGFuPlxuICAgICAgICAgICAgICAke2NhcmQuYnVpbGRzQnJpZGdlID8gYDxzcGFuIGNsYXNzPVwiZWZmZWN0LXBpbGwgYnJpZGdlXCI+KzEgQnJpZGdlPC9zcGFuPmAgOiAnJ31cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtcmVhbHdvcmxkXCI+PHN0cm9uZz5SZWFsLVdvcmxkIFRvb2w6PC9zdHJvbmc+ICR7Y2FyZC5yZWFsV29ybGRUb29sfTwvZGl2PlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICBgO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8c2VjdGlvbiBjbGFzcz1cImh1ZC1ib3R0b21cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInF1YXJ0ZXItbG9nLXN0cmlwIGludGVyYWN0aXZlXCI+JHtzdGF0ZS5sYXN0TG9nfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZG9jay1yb3dcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZHMtaGFuZCBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICAgJHtjYXJkc0hUTUx9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInR1cm4tYWN0aW9ucy1jb2wgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLWNhbGwtdm90ZVwiIGNsYXNzPVwiYnRuICR7Y2FuVm90ZSA/ICdidG4tZm9yZXN0IGJ0bi1wdWxzZScgOiAnJ31cIiAkeyFjYW5Wb3RlIHx8IHN0YXRlLmFjdGl2ZVJvYWRibG9jayA/ICdkaXNhYmxlZCcgOiAnJ30+XG4gICAgICAgICAgICAgICR7Y2FuVm90ZSA/ICdDYWxsIENvdW5jaWwgVm90ZScgOiBgVm90ZSAoJHtzdGF0ZS5zaWduYXR1cmVzfS8ke3N0YXRlLnNpZ25hdHVyZUdvYWx9KWB9XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLWFkdmFuY2UtcXVhcnRlclwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgJHtzdGF0ZS5hY3RpdmVSb2FkYmxvY2sgfHwgc3RhdGUuaGVhcmluZy5hY3RpdmUgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgICAke2lzRmluYWxRdWFydGVyID8gJ0ZpbmFsIERlYWRsaW5lIFx1MjE5MicgOiAnQWR2YW5jZSBRdWFydGVyIFx1MjE5Mid9XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L3NlY3Rpb24+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRFeHBsYWluZXJNb2RhbEhUTUwoc3RhdGU6IENpdmljR2FtZVN0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBleHAgPSBzdGF0ZS5wZW5kaW5nRXhwbGFpbmVyO1xuICAgIGlmICghZXhwKSByZXR1cm4gJyc7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtcGFuZWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aW1nIGNsYXNzPVwibW9kYWwtaWNvblwiIHNyYz1cIiR7ZXhwLmljb259XCIgYWx0PVwiXCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyIGZvcmVzdFwiPiR7ZXhwLmtpY2tlcn08L2Rpdj5cbiAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2V4cC50aXRsZX08L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtleHAuYm9keX08L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlYWx3b3JsZC1ib3hcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+UmVhbC1Xb3JsZCBDaXZpYyBDb25uZWN0aW9uPC9zdHJvbmc+XG4gICAgICAgICAgICAke2V4cC5yZWFsV29ybGRDb25uZWN0aW9ufVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLWRpc21pc3MtZXhwbGFpbmVyXCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIj5Db250aW51ZSBTdHJhdGVneTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUm9hZGJsb2NrTW9kYWxIVE1MKHN0YXRlOiBDaXZpY0dhbWVTdGF0ZSk6IHN0cmluZyB7XG4gICAgY29uc3QgcmIgPSBzdGF0ZS5hY3RpdmVSb2FkYmxvY2s7XG4gICAgaWYgKCFyYikgcmV0dXJuICcnO1xuICAgIGNvbnN0IGNob2ljZXNIVE1MID0gcmIuY2hvaWNlc1xuICAgICAgLm1hcCgoY2gpID0+IHtcbiAgICAgICAgY29uc3QgY2FudEFmZm9yZCA9IHN0YXRlLnRwIDwgY2guY29zdDtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImNob2ljZS1idG5cIiBkYXRhLXJvYWRibG9jay1jaG9pY2U9XCIke2NoLmlkfVwiICR7Y2FudEFmZm9yZCA/ICdkaXNhYmxlZCcgOiAnJ30+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWhlYWRlclwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNob2ljZS10aXRsZVwiPiR7Y2gudGl0bGV9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhcmQtY29zdFwiPiR7Y2guY29zdCA9PT0gMCA/ICcwIFRQJyA6IGAke2NoLmNvc3R9IFRQYH08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtZGVzY1wiPiR7Y2guZGVzY3JpcHRpb259PC9kaXY+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtcGFuZWwgcm9hZGJsb2NrXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgICAgPGltZyBjbGFzcz1cIm1vZGFsLWljb25cIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9pY29uX3JvYWRibG9jay5wbmdcIiBhbHQ9XCJcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj4ke3JiLnR5cGV9IFx1MDBCNyBZZWFyICR7c3RhdGUueWVhcn0gUSR7c3RhdGUucXVhcnRlcn08L2Rpdj5cbiAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3JiLnRpdGxlfTwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke3JiLmRlc2NyaXB0aW9ufTwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhbHdvcmxkLWJveFwiPlxuICAgICAgICAgICAgPHN0cm9uZz5Ib3cgVGhpcyBXb3JrcyBpbiBSZWFsIENpdGllczwvc3Ryb25nPlxuICAgICAgICAgICAgJHtyYi5yZWFsV29ybGRFeHBsYW5hdGlvbn1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlcy1saXN0XCI+XG4gICAgICAgICAgICAke2Nob2ljZXNIVE1MfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkSGVhcmluZ01vZGFsSFRNTChzdGF0ZTogQ2l2aWNHYW1lU3RhdGUpOiBzdHJpbmcge1xuICAgIGNvbnN0IGggPSBzdGF0ZS5oZWFyaW5nO1xuICAgIGNvbnN0IGNhbXBhaWduID0gQ0FNUEFJR05TW3N0YXRlLmNhbXBhaWduSWRdO1xuICAgIGNvbnN0IHNlYXRzSFRNTCA9IGguc2VhdHNcbiAgICAgIC5tYXAoXG4gICAgICAgIChzKSA9PiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvdW5jaWwtc2VhdCAke3Mudm90ZX1cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb3VuY2lsLW5hbWVcIj4ke3MubmFtZX08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb3VuY2lsLXZvdGVcIj4ke3Mudm90ZSA9PT0gJ3BlbmRpbmcnID8gJ1dBSVQnIDogcy52b3RlLnRvVXBwZXJDYXNlKCl9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGNvbnN0IGJvZHlDb250ZW50ID1cbiAgICAgIGgucGhhc2UgPT09ICd0ZXN0aW1vbnknXG4gICAgICAgID8gYFxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgICAgWW91ciB2ZXJpZmllZCBwZXRpdGlvbiBwdXQgdGhlIDxzdHJvbmc+JHtjYW1wYWlnbi5iaWxsTmFtZX08L3N0cm9uZz4gb24gdGhlIENpdHkgQ291bmNpbCBkb2NrZXQhXG4gICAgICAgICAgICBZb3UgbmVlZCBhdCBsZWFzdCA8c3Ryb25nPjMgb2YgNSBBeWUgdm90ZXM8L3N0cm9uZz4gdG8gcGFzcy4gQ2hvb3NlIHlvdXIgZmluYWwgcHVibGljIHRlc3RpbW9ueTpcbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZXMtbGlzdFwiPlxuICAgICAgICAgICAgJHtURVNUSU1PTllfT1BUSU9OUy5tYXAoKHQpID0+IHtcbiAgICAgICAgICAgICAgY29uc3QgbG9ja2VkID0gQm9vbGVhbih0LnJlcXVpcmVzQnJpZGdlcyAmJiBzdGF0ZS5icmlkZ2VzQ291bnQgPCB0LnJlcXVpcmVzQnJpZGdlcyk7XG4gICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJjaG9pY2UtYnRuXCIgZGF0YS10ZXN0aW1vbnk9XCIke3QuaWR9XCIgJHtsb2NrZWQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS1oZWFkZXJcIj5cbiAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtdGl0bGVcIj4ke3QudGl0bGV9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhcmQtY29zdFwiPiR7bG9ja2VkID8gYE5lZWRzICR7dC5yZXF1aXJlc0JyaWRnZXN9IEJyaWRnZXNgIDogJ0RlbGl2ZXIgVGVzdGltb255J308L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtZGVzY1wiPiR7dC5kZXNjcmlwdGlvbn08L2Rpdj5cbiAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgYDtcbiAgICAgICAgICAgIH0pLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgXG4gICAgICAgIDogYFxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgICAgPHN0cm9uZz5GaW5hbCBUYWxseTogJHtoLmF5ZXN9IEF5ZSBcdTIwMTMgJHs1IC0gaC5heWVzfSBOYXkuPC9zdHJvbmc+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBoLnBhc3NlZFxuICAgICAgICAgICAgICAgID8gJ0EgbWFqb3JpdHkgb2YgdGhlIENpdHkgQ291bmNpbCB2b3RlZCBZRVMhIFlvdXIgNS15ZWFyIGNpdmljIG1vdmVtZW50IGlzIG5vdyBsYXN0aW5nIGxvY2FsIGxhdy4nXG4gICAgICAgICAgICAgICAgOiAnVGhlIHZvdGUgZmVsbCBzaG9ydCBvZiBhIG1ham9yaXR5LiBCcm9hZGVuaW5nIHlvdXIgQ29hbGl0aW9uIEJyaWRnZXMgYW5kIE1vbWVudHVtIHdpbGwgc3dheSB1bmRlY2lkZWQgQ291bmNpbCBtZW1iZXJzLidcbiAgICAgICAgICAgIH1cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJidG4tZmluaXNoLWhlYXJpbmdcIiBjbGFzcz1cImJ0biAke2gucGFzc2VkID8gJ2J0bi1mb3Jlc3QnIDogJ2J0bi1wcmltYXJ5J31cIj5cbiAgICAgICAgICAgICAgJHtoLnBhc3NlZCA/ICdWaWV3IEhpc3RvcmljIFZpY3RvcnkgRWRpdGlvbicgOiAnUmV0dXJuIHRvIENhbXBhaWduJ31cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtcGFuZWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aW1nIGNsYXNzPVwibW9kYWwtaWNvblwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL2NpdmljX2VtYmxlbS5wbmdcIiBhbHQ9XCJcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXIgbmF2eVwiPkNpdHkgSGFsbCBcdTAwQjcgTGVnaXNsYXRpdmUgSGVhcmluZzwvZGl2PlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7Y2FtcGFpZ24uYmlsbE5hbWV9PC9oMj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb3VuY2lsLWdyaWRcIj4ke3NlYXRzSFRNTH08L2Rpdj5cbiAgICAgICAgICAke2JvZHlDb250ZW50fVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkR2FtZU92ZXJNb2RhbEhUTUwoc3RhdGU6IENpdmljR2FtZVN0YXRlKTogc3RyaW5nIHtcbiAgICBjb25zdCBjYW1wYWlnbiA9IENBTVBBSUdOU1tzdGF0ZS5jYW1wYWlnbklkXTtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbW9kYWw9XCJ0cnVlXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1wYW5lbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxpbWcgY2xhc3M9XCJtb2RhbC1pY29uXCIgc3JjPVwiJHtzdGF0ZS52aWN0b3J5ID8gJ2Fzc2V0cy9zcHJpdGVzL2NpdmljX2VtYmxlbS5wbmcnIDogJ2Fzc2V0cy9zcHJpdGVzL2ljb25fcm9hZGJsb2NrLnBuZyd9XCIgYWx0PVwiXCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyICR7c3RhdGUudmljdG9yeSA/ICdmb3Jlc3QnIDogJyd9XCI+XG4gICAgICAgICAgICAgICAgJHtzdGF0ZS52aWN0b3J5ID8gJ1NQRUNJQUwgRURJVElPTiBcdTAwQjcgUkVGT1JNIEVOQUNURUQnIDogJ0NBTVBBSUdOIEFSQ0hJVkUgXHUwMEI3IE1PVkVNRU5UIFBBVVNFRCd9XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7c3RhdGUudmljdG9yeSA/ICdSZWZvcm0gUGFzc2VkIEludG8gTGF3IScgOiAnTW92ZW1lbnQgRmVsbCBTaG9ydCd9PC9oMj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPiR7c3RhdGUuZW5kUmVhc29ufTwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1zdGF0c1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktYm94XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXZhbFwiPiR7c3RhdGUuc2lnbmF0dXJlc308L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktbGJsXCI+U2lnbmF0dXJlczwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1ib3hcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktdmFsXCI+JHtzdGF0ZS5icmlkZ2VzQ291bnR9LyR7c3RhdGUuZ3JvdXBzLmxlbmd0aH08L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktbGJsXCI+Q29hbGl0aW9uIEJyaWRnZXM8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktYm94XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXZhbFwiPiR7c3RhdGUuc2NvcmV9PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWxibFwiPkNpdmljIFNjb3JlPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVhbHdvcmxkLWJveFwiPlxuICAgICAgICAgICAgPHN0cm9uZz5SZWFsLVdvcmxkIENpdmljIFRha2Vhd2F5PC9zdHJvbmc+XG4gICAgICAgICAgICAke2NhbXBhaWduLnJlYWxXb3JsZENvbnRleHR9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJidG4tZW5kLXRpdGxlXCIgY2xhc3M9XCJidG5cIj5Td2l0Y2ggQ2FtcGFpZ248L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLWVuZC1yZXBsYXlcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiPlBsYXkgQWdhaW48L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEdsb3NzYXJ5TW9kYWxIVE1MKCk6IHN0cmluZyB7XG4gICAgY29uc3QgaXRlbXMgPSBHTE9TU0FSWV9FTlRSSUVTLm1hcChcbiAgICAgIChlbnRyeSkgPT4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICAgIDxoMyBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2VudHJ5LnRlcm19IDxzcGFuIGNsYXNzPVwiZWZmZWN0LXBpbGxcIj4ke2VudHJ5LmNhdGVnb3J5fTwvc3Bhbj48L2gzPlxuICAgICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHtlbnRyeS5kZWZpbml0aW9ufTwvcD5cbiAgICAgICAgICA8cCBjbGFzcz1cImdsb3NzYXJ5LWV4YW1wbGVcIj4ke2VudHJ5LmV4YW1wbGV9PC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGBcbiAgICApLmpvaW4oJycpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiIGFyaWEtbGFiZWw9XCJDaXZpYyBHbG9zc2FyeVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtcGFuZWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aW1nIGNsYXNzPVwibW9kYWwtaWNvblwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL2ljb25fcGV0aXRpb24ucG5nXCIgYWx0PVwiXCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyIG5hdnlcIj5LXHUyMDEzMTIgUGxhaW4tTGFuZ3VhZ2UgUmVmZXJlbmNlPC9kaXY+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+Q2l2aWMgU3RyYXRlZ3kgR2xvc3Nhcnk8L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWxpc3RcIj4ke2l0ZW1zfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYnRuLWNsb3NlLWdsb3NzYXJ5XCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIj5DbG9zZSBHbG9zc2FyeTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGJpbmRUaXRsZUV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5jYW1wYWlnbi1vcHRpb24nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgaWQgPSBidG4uZGF0YXNldC5jYW1wYWlnbiBhcyBDYW1wYWlnbklkO1xuICAgICAgICBpZiAoaWQpIHRoaXMuZW5naW5lLnNlbGVjdENhbXBhaWduKGlkKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc3RhcnQtZ2FtZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW5naW5lLnN0YXJ0TmV3Q2FtcGFpZ24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXRpdGxlLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy50b2dnbGVHbG9zc2FyeSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tdGl0bGUtbXV0ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNpdmljQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5yZW5kZXIodGhpcy5lbmdpbmUuc3RhdGUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kR2FtZXBsYXlFdmVudHMoc3RhdGU6IENpdmljR2FtZVN0YXRlKTogdm9pZCB7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnRvZ2dsZUdsb3NzYXJ5KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi10dXRvcmlhbCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW5naW5lLnJlc3RhcnRUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tbXV0ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNpdmljQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5yZW5kZXIodGhpcy5lbmdpbmUuc3RhdGUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tdHV0LW5leHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVuZ2luZS5hZHZhbmNlVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXR1dC1za2lwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbmdpbmUuc2tpcFR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5zdHJhdGVneS1jYXJkJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkID0gYnRuLmRhdGFzZXQuY2FyZElkO1xuICAgICAgICBpZiAoaWQpIHRoaXMuZW5naW5lLnBsYXlDYXJkKGlkKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tYWR2YW5jZS1xdWFydGVyJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbmdpbmUuYWR2YW5jZVF1YXJ0ZXIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWNhbGwtdm90ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW5naW5lLm9wZW5MZWdpc2xhdGl2ZUhlYXJpbmcoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWRpc21pc3MtZXhwbGFpbmVyJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbmdpbmUuZGlzbWlzc0V4cGxhaW5lcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1yb2FkYmxvY2stY2hvaWNlXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBpZCA9IGJ0bi5kYXRhc2V0LnJvYWRibG9ja0Nob2ljZTtcbiAgICAgICAgaWYgKGlkKSB0aGlzLmVuZ2luZS5yZXNvbHZlUm9hZGJsb2NrKGlkKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS10ZXN0aW1vbnldJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkID0gYnRuLmRhdGFzZXQudGVzdGltb255O1xuICAgICAgICBpZiAoaWQpIHRoaXMuZW5naW5lLnN1Ym1pdFRlc3RpbW9ueShpZCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWZpbmlzaC1oZWFyaW5nJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbmdpbmUuZmluYWxpemVIZWFyaW5nKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1lbmQtcmVwbGF5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbmdpbmUuc3RhcnROZXdDYW1wYWlnbihzdGF0ZS5jYW1wYWlnbklkLCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1lbmQtdGl0bGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVuZ2luZS5yZXR1cm5Ub1RpdGxlKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRHbG9zc2FyeUV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1jbG9zZS1nbG9zc2FyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gICAgICBjaXZpY0F1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5yZW5kZXIodGhpcy5lbmdpbmUuc3RhdGUpO1xuICAgIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ2l2aWNHYW1lRW5naW5lIH0gZnJvbSAnLi9lbmdpbmUnO1xuaW1wb3J0IHsgVGltZWxpbmVDYW52YXNSZW5kZXJlciB9IGZyb20gJy4vY2FudmFzUmVuZGVyZXInO1xuaW1wb3J0IHsgQ2l2aWNVSUNvbnRyb2xsZXIgfSBmcm9tICcuL3VpJztcbmltcG9ydCB7IGNpdmljQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgbG9jYWwgT0ZMIGZvbnRzIHNvIENhbnZhcyBlZGl0b3JpYWwgdHlwb2dyYXBoeSByZW5kZXJzIGNyaXNwbHlcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCB3aXRoIGZhbGxiYWNrIHNlcmlmXG4gICAgfVxuICB9XG5cbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpbWVsaW5lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgaWYgKCFjYW52YXMgfHwgIXVpUm9vdCkge1xuICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjdGltZWxpbmUtY2FudmFzIG9yICN1aS1yb290IGluIGluZGV4Lmh0bWwnKTtcbiAgfVxuXG4gIGNvbnN0IGVuZ2luZSA9IG5ldyBDaXZpY0dhbWVFbmdpbmUoKTtcbiAgY29uc3QgcmVuZGVyZXIgPSBuZXcgVGltZWxpbmVDYW52YXNSZW5kZXJlcihjYW52YXMsIGVuZ2luZSk7XG4gIGNvbnN0IHVpID0gbmV3IENpdmljVUlDb250cm9sbGVyKHVpUm9vdCwgZW5naW5lKTtcblxuICAvLyBSZXNpemUgaGFuZGxpbmdcbiAgY29uc3Qgb25SZXNpemUgPSAoKTogdm9pZCA9PiB7XG4gICAgcmVuZGVyZXIucmVzaXplKCk7XG4gIH07XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzICgxLzIvMyBwbGF5IGNhcmRzLCBBcnJvd3MgaW5zcGVjdCB0aW1lbGluZSwgU3BhY2UvRW50ZXIgYWN0LCBHIGdsb3NzYXJ5LCBNIG11dGUpXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICBjb25zdCBrZXkgPSBlLmtleS50b0xvd2VyQ2FzZSgpO1xuICAgIGNvbnN0IHN0ID0gZW5naW5lLnN0YXRlO1xuXG4gICAgaWYgKGtleSA9PT0gJ20nKSB7XG4gICAgICBjaXZpY0F1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIGVuZ2luZS5lbWl0KCdzdGF0ZUNoYW5nZWQnLCBlbmdpbmUuc3RhdGUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoa2V5ID09PSAnZycpIHtcbiAgICAgIHVpLnRvZ2dsZUdsb3NzYXJ5KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHN0LnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgZW5naW5lLnN0YXJ0TmV3Q2FtcGFpZ24oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc3Quc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmIChzdC5wZW5kaW5nRXhwbGFpbmVyICYmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcgfHwga2V5ID09PSAnZXNjYXBlJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBlbmdpbmUuZGlzbWlzc0V4cGxhaW5lcigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChzdC5hY3RpdmVSb2FkYmxvY2spIHtcbiAgICAgICAgaWYgKGtleSA9PT0gJzEnIHx8IGtleSA9PT0gJ2VudGVyJyB8fCBrZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBjb25zdCBmaXJzdEFmZm9yZGFibGUgPVxuICAgICAgICAgICAgc3QuYWN0aXZlUm9hZGJsb2NrLmNob2ljZXMuZmluZCgoYykgPT4gc3QudHAgPj0gYy5jb3N0KSA/P1xuICAgICAgICAgICAgc3QuYWN0aXZlUm9hZGJsb2NrLmNob2ljZXNbc3QuYWN0aXZlUm9hZGJsb2NrLmNob2ljZXMubGVuZ3RoIC0gMV07XG4gICAgICAgICAgaWYgKGZpcnN0QWZmb3JkYWJsZSkgZW5naW5lLnJlc29sdmVSb2FkYmxvY2soZmlyc3RBZmZvcmRhYmxlLmlkKTtcbiAgICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICcyJyAmJiBzdC5hY3RpdmVSb2FkYmxvY2suY2hvaWNlc1sxXSkge1xuICAgICAgICAgIGVuZ2luZS5yZXNvbHZlUm9hZGJsb2NrKHN0LmFjdGl2ZVJvYWRibG9jay5jaG9pY2VzWzFdLmlkKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICghc3QuaGVhcmluZy5hY3RpdmUpIHtcbiAgICAgICAgaWYgKGtleSA9PT0gJzEnIHx8IGtleSA9PT0gJzInIHx8IGtleSA9PT0gJzMnKSB7XG4gICAgICAgICAgY29uc3QgY2FyZCA9IHN0LmhhbmRbTnVtYmVyKGtleSkgLSAxXTtcbiAgICAgICAgICBpZiAoY2FyZCkgZW5naW5lLnBsYXlDYXJkKGNhcmQuaW5zdGFuY2VJZCk7XG4gICAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnYXJyb3dyaWdodCcgfHwga2V5ID09PSAnZCcpIHtcbiAgICAgICAgICBjb25zdCBjdXIgPSBzdC5zZWxlY3RlZFF1YXJ0ZXJJbnNwZWN0ID8/IHN0LnF1YXJ0ZXJJbmRleDtcbiAgICAgICAgICBlbmdpbmUuaW5zcGVjdFF1YXJ0ZXIoTWF0aC5taW4oMTksIGN1ciArIDEpKTtcbiAgICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdhcnJvd2xlZnQnIHx8IGtleSA9PT0gJ2EnKSB7XG4gICAgICAgICAgY29uc3QgY3VyID0gc3Quc2VsZWN0ZWRRdWFydGVySW5zcGVjdCA/PyBzdC5xdWFydGVySW5kZXg7XG4gICAgICAgICAgZW5naW5lLmluc3BlY3RRdWFydGVyKE1hdGgubWF4KDAsIGN1ciAtIDEpKTtcbiAgICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgY29uc3QgYWZmb3JkYWJsZSA9IHN0LmhhbmQuZmluZCgoYykgPT4gIWMucGxheWVkVGhpc1R1cm4gJiYgc3QudHAgPj0gYy5jb3N0KTtcbiAgICAgICAgICBpZiAoYWZmb3JkYWJsZSkge1xuICAgICAgICAgICAgZW5naW5lLnBsYXlDYXJkKGFmZm9yZGFibGUuaW5zdGFuY2VJZCk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGVuZ2luZS5hZHZhbmNlUXVhcnRlcigpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyBwbGF5dGVzdCAmIGluc3BlY3Rpb25cbiAgY29uc3Qgc3luY1dpbmRvd1N0YXRlID0gKCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IHMgPSBlbmdpbmUuc3RhdGU7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjcmVlbiA9IHMuc2NyZWVuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjb3JlID0gcy5zY29yZTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5saXZlcyA9IHMubW9tZW50dW07XG4gICAgd2luZG93LmdhbWUuc3RhdGUucGxheWVyID0ge1xuICAgICAgeWVhcjogcy55ZWFyLFxuICAgICAgcXVhcnRlcjogcy5xdWFydGVyLFxuICAgICAgdHA6IHMudHAsXG4gICAgICBtb21lbnR1bTogcy5tb21lbnR1bSxcbiAgICAgIHNpZ25hdHVyZXM6IHMuc2lnbmF0dXJlcyxcbiAgICAgIGJyaWRnZXM6IHMuYnJpZGdlc0NvdW50LFxuICAgIH07XG4gIH07XG5cbiAgbGV0IHBhdXNlZCA9IGZhbHNlO1xuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBzdGF0ZToge1xuICAgICAgc2NyZWVuOiBlbmdpbmUuc3RhdGUuc2NyZWVuLFxuICAgICAgc2NvcmU6IGVuZ2luZS5zdGF0ZS5zY29yZSxcbiAgICAgIGxpdmVzOiBlbmdpbmUuc3RhdGUubW9tZW50dW0sXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeWVhcjogZW5naW5lLnN0YXRlLnllYXIsXG4gICAgICAgIHF1YXJ0ZXI6IGVuZ2luZS5zdGF0ZS5xdWFydGVyLFxuICAgICAgICB0cDogZW5naW5lLnN0YXRlLnRwLFxuICAgICAgICBtb21lbnR1bTogZW5naW5lLnN0YXRlLm1vbWVudHVtLFxuICAgICAgICBzaWduYXR1cmVzOiBlbmdpbmUuc3RhdGUuc2lnbmF0dXJlcyxcbiAgICAgICAgYnJpZGdlczogZW5naW5lLnN0YXRlLmJyaWRnZXNDb3VudCxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBlbmdpbmUuc3RlcChkdCk7XG4gICAgICAgIHJlbmRlcmVyLnVwZGF0ZShkdCk7XG4gICAgICB9XG4gICAgICByZW5kZXJlci5yZW5kZXIoKTtcbiAgICAgIHN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIH0sXG4gICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICBwYXVzZWQgPSB0cnVlO1xuICAgICAgZW5naW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgIHBhdXNlZCA9IGZhbHNlO1xuICAgICAgZW5naW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBlbmdpbmUsXG4gIH07XG5cbiAgZW5naW5lLm9uKCdzdGF0ZUNoYW5nZWQnLCBzeW5jV2luZG93U3RhdGUpO1xuICBzeW5jV2luZG93U3RhdGUoKTtcblxuICAvLyBNYWluIDYwIEZQUyBsb29wXG4gIGxldCBsYXN0VGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICBjb25zdCBsb29wID0gKG5vdzogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIChub3cgLSBsYXN0VGltZSkgLyAxMDAwKSk7XG4gICAgbGFzdFRpbWUgPSBub3c7XG4gICAgaWYgKCFwYXVzZWQpIHtcbiAgICAgIGVuZ2luZS5zdGVwKGR0KTtcbiAgICAgIHJlbmRlcmVyLnVwZGF0ZShkdCk7XG4gICAgfVxuICAgIHJlbmRlcmVyLnJlbmRlcigpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xufVxuXG52b2lkIGJvb3QoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFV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QUFFLE1BQU0scUJBQXFCLFVBQVUsV0FBVyxPQUFPLG9CQUFvQjtBQUFBLE1BQy9FO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGdCQUFtQztBQUFBLElBQzlDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxlQUFlO0FBQUEsTUFDZixpQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxlQUFlO0FBQUEsTUFDZixpQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsTUFDZCxNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxlQUFlO0FBQUEsTUFDZixpQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxlQUFlO0FBQUEsTUFDZixpQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxlQUFlO0FBQUEsTUFDZixpQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxlQUFlO0FBQUEsTUFDZixpQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxlQUFlO0FBQUEsTUFDZixpQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsTUFDZCxNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxlQUFlO0FBQUEsTUFDZixpQkFDRTtBQUFBLElBQ0o7QUFBQSxFQUNGO0FBRU8sTUFBTSxtQkFBcUM7QUFBQSxJQUNoRDtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sYUFDRTtBQUFBLE1BQ0Ysc0JBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxRQUNQO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixPQUFPO0FBQUEsVUFDUCxNQUFNO0FBQUEsVUFDTixlQUFlO0FBQUEsVUFDZixpQkFBaUI7QUFBQSxVQUNqQixhQUFhO0FBQUEsVUFDYixhQUFhO0FBQUEsUUFDZjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLE1BQU07QUFBQSxVQUNOLGVBQWU7QUFBQSxVQUNmLGlCQUFpQjtBQUFBLFVBQ2pCLGFBQWE7QUFBQSxVQUNiLGFBQWE7QUFBQSxRQUNmO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixhQUNFO0FBQUEsTUFDRixzQkFDRTtBQUFBLE1BQ0YsU0FBUztBQUFBLFFBQ1A7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLE1BQU07QUFBQSxVQUNOLGVBQWU7QUFBQSxVQUNmLGlCQUFpQjtBQUFBLFVBQ2pCLGFBQWE7QUFBQSxVQUNiLGFBQWE7QUFBQSxRQUNmO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFVBQ04sZUFBZTtBQUFBLFVBQ2YsaUJBQWlCO0FBQUEsVUFDakIsYUFBYTtBQUFBLFVBQ2IsYUFBYTtBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLGFBQ0U7QUFBQSxNQUNGLHNCQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsUUFDUDtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFVBQ04sZUFBZTtBQUFBLFVBQ2YsaUJBQWlCO0FBQUEsVUFDakIsYUFBYTtBQUFBLFVBQ2IsYUFBYTtBQUFBLFFBQ2Y7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixPQUFPO0FBQUEsVUFDUCxNQUFNO0FBQUEsVUFDTixlQUFlO0FBQUEsVUFDZixpQkFBaUI7QUFBQSxVQUNqQixhQUFhO0FBQUEsVUFDYixhQUFhO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sYUFDRTtBQUFBLE1BQ0Ysc0JBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxRQUNQO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixPQUFPO0FBQUEsVUFDUCxNQUFNO0FBQUEsVUFDTixlQUFlO0FBQUEsVUFDZixpQkFBaUI7QUFBQSxVQUNqQixhQUFhO0FBQUEsVUFDYixhQUFhO0FBQUEsUUFDZjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLE1BQU07QUFBQSxVQUNOLGVBQWU7QUFBQSxVQUNmLGlCQUFpQjtBQUFBLFVBQ2pCLGFBQWE7QUFBQSxVQUNiLGFBQWE7QUFBQSxRQUNmO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixhQUNFO0FBQUEsTUFDRixzQkFDRTtBQUFBLE1BQ0YsU0FBUztBQUFBLFFBQ1A7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLE1BQU07QUFBQSxVQUNOLGVBQWU7QUFBQSxVQUNmLGlCQUFpQjtBQUFBLFVBQ2pCLGFBQWE7QUFBQSxVQUNiLGFBQWE7QUFBQSxRQUNmO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osT0FBTztBQUFBLFVBQ1AsTUFBTTtBQUFBLFVBQ04sZUFBZTtBQUFBLFVBQ2YsaUJBQWlCO0FBQUEsVUFDakIsYUFBYTtBQUFBLFVBQ2IsYUFBYTtBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLHFCQUF1RDtBQUFBLElBQ2xFLGtCQUFrQjtBQUFBLE1BQ2hCLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLHFCQUNFO0FBQUEsTUFDRixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0EsaUJBQWlCO0FBQUEsTUFDZixJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixxQkFDRTtBQUFBLE1BQ0YsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBLFlBQVk7QUFBQSxNQUNWLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLHFCQUNFO0FBQUEsTUFDRixNQUFNO0FBQUEsSUFDUjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLG1CQUFvQztBQUFBLElBQy9DO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixZQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFlBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxJQUNYO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsWUFDRTtBQUFBLE1BQ0YsU0FBUztBQUFBLElBQ1g7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixZQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFlBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxJQUNYO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsWUFDRTtBQUFBLE1BQ0YsU0FBUztBQUFBLElBQ1g7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixZQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFlBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxJQUNYO0FBQUEsRUFDRjtBQUVPLE1BQU0saUJBQWtFO0FBQUEsSUFDN0U7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxJQUNSO0FBQUEsRUFDRjtBQUVPLE1BQU0sb0JBQW9CO0FBQUEsSUFDL0I7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLGFBQWE7QUFBQSxNQUNiLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsYUFBYTtBQUFBLE1BQ2IsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsTUFDWCxpQkFBaUI7QUFBQSxNQUNqQixXQUFXO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7OztBQ3JYQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMxYkEsTUFBTSx1QkFBTixNQUEyQjtBQUFBLElBQ2pCO0FBQUEsSUFDQSxTQUFTO0FBQUEsSUFDVCxhQUFhO0FBQUEsSUFFckIsY0FBYztBQUNaLFdBQUssVUFBVSxZQUFZO0FBQUEsUUFDekIsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLFFBQ1gsZ0JBQWdCO0FBQUEsUUFDaEIsb0JBQW9CO0FBQUEsTUFDdEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLE1BQWEsb0JBQW1DO0FBQzlDLFlBQU0sS0FBSyxRQUFRLE9BQU87QUFDMUIsVUFBSSxDQUFDLEtBQUssUUFBUTtBQUNoQixhQUFLLFNBQVM7QUFDZCxjQUFNLEtBQUssUUFBUSxLQUFLO0FBQUEsVUFDdEIsS0FBSztBQUFBLFFBQ1AsQ0FBQztBQUFBLE1BQ0g7QUFDQSxVQUFJLENBQUMsS0FBSyxZQUFZO0FBQ3BCLGFBQUssYUFBYTtBQUNsQixhQUFLLFFBQVEsUUFBUSxPQUFPLEVBQUUsTUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksQ0FBQztBQUFBLE1BQ3ZFO0FBQUEsSUFDRjtBQUFBLElBRU8sYUFBc0I7QUFDM0IsYUFBTyxLQUFLLFFBQVEsV0FBVztBQUFBLElBQ2pDO0FBQUEsSUFFTyxVQUFtQjtBQUN4QixhQUFPLEtBQUssUUFBUSxRQUFRO0FBQUEsSUFDOUI7QUFBQSxJQUVRLFNBQ04sTUFDQSxVQUNBLE9BQXVCLFlBQ3ZCLFNBQVMsTUFDVCxRQUFRLEdBQ1IsU0FDTTtBQUNOLFlBQU0sTUFBTSxLQUFLLFFBQVE7QUFDekIsWUFBTSxNQUFNLEtBQUssUUFBUTtBQUN6QixVQUFJLENBQUMsT0FBTyxDQUFDLE9BQU8sS0FBSyxRQUFRLFFBQVEsRUFBRztBQUU1QyxZQUFNLE1BQU0sSUFBSSxjQUFjO0FBQzlCLFlBQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxZQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLFVBQUksT0FBTztBQUNYLFVBQUksVUFBVSxlQUFlLE1BQU0sR0FBRztBQUN0QyxVQUFJLFNBQVM7QUFDWCxZQUFJLFVBQVUsNkJBQTZCLFNBQVMsTUFBTSxRQUFRO0FBQUEsTUFDcEU7QUFFQSxXQUFLLEtBQUssZUFBZSxNQUFRLEdBQUc7QUFDcEMsV0FBSyxLQUFLLHdCQUF3QixRQUFRLE1BQU0sS0FBSztBQUNyRCxXQUFLLEtBQUssNkJBQTZCLE1BQVEsTUFBTSxRQUFRO0FBRTdELFVBQUksUUFBUSxJQUFJO0FBQ2hCLFdBQUssUUFBUSxHQUFHO0FBQ2hCLFVBQUksTUFBTSxHQUFHO0FBQ2IsVUFBSSxLQUFLLE1BQU0sV0FBVyxJQUFJO0FBQUEsSUFDaEM7QUFBQSxJQUVPLFlBQWtCO0FBQ3ZCLFdBQUssU0FBUyxLQUFLLE1BQU0sWUFBWSxNQUFNLEdBQUcsR0FBRztBQUFBLElBQ25EO0FBQUEsSUFFTyxXQUFpQjtBQUV0QixXQUFLLFNBQVMsS0FBSyxNQUFNLFlBQVksS0FBSyxDQUFDO0FBQzNDLFdBQUssU0FBUyxLQUFLLE1BQU0sWUFBWSxNQUFNLElBQUk7QUFDL0MsV0FBSyxTQUFTLFFBQVEsTUFBTSxRQUFRLE1BQU0sR0FBRztBQUFBLElBQy9DO0FBQUEsSUFFTyxrQkFBd0I7QUFFN0IsWUFBTSxRQUFRLENBQUMsUUFBUSxLQUFLLFFBQVEsTUFBTTtBQUMxQyxZQUFNLFFBQVEsQ0FBQyxHQUFHLE1BQU07QUFDdEIsYUFBSyxTQUFTLEdBQUcsTUFBTSxZQUFZLE1BQU0sSUFBSSxJQUFJO0FBQUEsTUFDbkQsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLHFCQUEyQjtBQUNoQyxXQUFLLFNBQVMsUUFBUSxNQUFNLFFBQVEsTUFBTSxDQUFDO0FBQzNDLFdBQUssU0FBUyxLQUFPLE1BQU0sWUFBWSxLQUFLLElBQUk7QUFBQSxJQUNsRDtBQUFBLElBRU8scUJBQTJCO0FBRWhDLFdBQUssU0FBUyxLQUFLLE1BQU0sWUFBWSxLQUFLLEdBQUcsRUFBRTtBQUMvQyxXQUFLLFNBQVMsUUFBUSxNQUFNLFlBQVksS0FBSyxJQUFJO0FBQ2pELFdBQUssU0FBUyxRQUFRLEtBQUssWUFBWSxNQUFNLElBQUk7QUFBQSxJQUNuRDtBQUFBLElBRU8sbUJBQXlCO0FBQzlCLFdBQUssU0FBUyxRQUFRLE1BQU0sWUFBWSxLQUFLLENBQUM7QUFDOUMsV0FBSyxTQUFTLEtBQU8sTUFBTSxZQUFZLEtBQUssSUFBSTtBQUNoRCxXQUFLLFNBQVMsUUFBUSxNQUFNLFFBQVEsTUFBTSxJQUFJO0FBQUEsSUFDaEQ7QUFBQSxJQUVPLHFCQUEyQjtBQUNoQyxZQUFNLFFBQVEsQ0FBQyxRQUFRLFFBQVEsS0FBTyxRQUFRLE1BQU07QUFDcEQsWUFBTSxRQUFRLENBQUMsR0FBRyxNQUFNO0FBQ3RCLGFBQUssU0FBUyxHQUFHLE1BQU0sWUFBWSxLQUFLLElBQUksSUFBSTtBQUFBLE1BQ2xELENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxvQkFBMEI7QUFDL0IsV0FBSyxTQUFTLFFBQVEsTUFBTSxRQUFRLE1BQU0sQ0FBQztBQUMzQyxXQUFLLFNBQVMsUUFBUSxNQUFNLFFBQVEsTUFBTSxJQUFJO0FBQzlDLFdBQUssU0FBUyxRQUFRLEtBQUssWUFBWSxLQUFLLElBQUk7QUFBQSxJQUNsRDtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGFBQWEsSUFBSSxxQkFBcUI7OztBQ25HbkQsTUFBTSxrQkFBZ0M7QUFBQSxJQUNwQyxXQUFXO0FBQUEsSUFDWCxXQUFXO0FBQUEsSUFDWCxvQkFBb0IsQ0FBQztBQUFBLElBQ3JCLG1CQUFtQjtBQUFBLEVBQ3JCO0FBRUEsTUFBTSxjQUFjO0FBR3BCLE1BQU0scUJBQXFCLENBQUMsR0FBRyxHQUFHLEdBQUcsSUFBSSxFQUFFO0FBU3BDLE1BQU0sa0JBQU4sY0FBOEIsc0JBQTJCO0FBQUEsSUFDdkQ7QUFBQSxJQUNBLFVBQXdCLEVBQUUsR0FBRyxnQkFBZ0I7QUFBQSxJQUM3QyxXQUE4QixDQUFDO0FBQUEsSUFDOUIsaUJBQWlCO0FBQUEsSUFDakIsZ0JBQWdCO0FBQUEsSUFDaEIsYUFBYTtBQUFBLElBQ2Isa0JBQWtCO0FBQUEsSUFDbEIsU0FBUztBQUFBLElBRWpCLGNBQWM7QUFDWixZQUFNO0FBQ04sV0FBSyxRQUFRLEtBQUssbUJBQW1CLGFBQWEsT0FBTztBQUN6RCxXQUFLLEtBQUssZUFBZTtBQUFBLElBQzNCO0FBQUEsSUFFQSxNQUFjLGlCQUFnQztBQUM1QyxVQUFJO0FBQ0YsY0FBTSxTQUFTLE1BQU0sVUFBd0IsYUFBYSxlQUFlO0FBQ3pFLFlBQUksVUFBVSxPQUFPLFdBQVcsVUFBVTtBQUN4QyxlQUFLLFVBQVU7QUFBQSxZQUNiLEdBQUc7QUFBQSxZQUNILEdBQUc7QUFBQSxZQUNILFdBQVcsT0FBTyxTQUFTLE9BQU8sU0FBUyxJQUFJLE9BQU8sWUFBWTtBQUFBLFlBQ2xFLFdBQVcsT0FBTyxTQUFTLE9BQU8sU0FBUyxJQUFJLE9BQU8sWUFBWTtBQUFBLFlBQ2xFLG9CQUFvQixNQUFNLFFBQVEsT0FBTyxrQkFBa0IsSUFDdkQsT0FBTyxxQkFDUCxDQUFDO0FBQUEsWUFDTCxtQkFBbUIsUUFBUSxPQUFPLGlCQUFpQjtBQUFBLFVBQ3JEO0FBQ0EsZUFBSyxLQUFLLGdCQUFnQixLQUFLLEtBQUs7QUFBQSxRQUN0QztBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQUEsSUFFQSxNQUFjLGlCQUFnQztBQUM1QyxVQUFJO0FBQ0YsY0FBTSxVQUFVLGFBQWEsS0FBSyxPQUFPO0FBQUEsTUFDM0MsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQUEsSUFFUSxtQkFBbUIsWUFBd0IsUUFBNkM7QUFDOUYsWUFBTSxXQUFXLFVBQVUsVUFBVTtBQUNyQyxZQUFNLFVBQTJCLE1BQU0sS0FBSyxFQUFFLFFBQVEsZUFBZSxHQUFHLENBQUMsR0FBRyxTQUFTO0FBQUEsUUFDbkYsT0FBTztBQUFBLFFBQ1AsTUFBTSxLQUFLLE1BQU0sTUFBTSxDQUFDLElBQUk7QUFBQSxRQUM1QixTQUFVLE1BQU0sSUFBSztBQUFBLFFBQ3JCLGFBQWEsQ0FBQztBQUFBLFFBQ2QsYUFBYTtBQUFBLE1BQ2YsRUFBRTtBQUVGLGFBQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLFFBQ0EsY0FBYztBQUFBLFFBQ2QsTUFBTTtBQUFBLFFBQ04sU0FBUztBQUFBLFFBQ1QsSUFBSTtBQUFBLFFBQ0osT0FBTztBQUFBLFFBQ1AsVUFBVTtBQUFBLFFBQ1YsWUFBWTtBQUFBLFFBQ1osZUFBZTtBQUFBLFFBQ2YsUUFBUSxTQUFTLE9BQU8sSUFBSSxDQUFDLE9BQU8sRUFBRSxHQUFHLEdBQUcsV0FBVyxNQUFNLEVBQUU7QUFBQSxRQUMvRCxjQUFjO0FBQUEsUUFDZCxNQUFNLENBQUM7QUFBQSxRQUNQO0FBQUEsUUFDQSxpQkFBaUI7QUFBQSxRQUNqQixrQkFBa0I7QUFBQSxRQUNsQixnQkFBZ0IsQ0FBQztBQUFBLFFBQ2pCLGNBQWM7QUFBQSxRQUNkLFNBQVM7QUFBQSxVQUNQLFFBQVE7QUFBQSxVQUNSLE9BQU87QUFBQSxVQUNQLE9BQU8sQ0FBQztBQUFBLFVBQ1IsTUFBTTtBQUFBLFFBQ1I7QUFBQSxRQUNBLFNBQVMsNENBQXlDLFNBQVMsUUFBUTtBQUFBLFFBQ25FLE9BQU87QUFBQSxRQUNQLFNBQVM7QUFBQSxRQUNULFdBQVc7QUFBQSxRQUNYLG9CQUFvQjtBQUFBLFFBQ3BCLGtCQUFrQjtBQUFBLFFBQ2xCLHdCQUF3QjtBQUFBLE1BQzFCO0FBQUEsSUFDRjtBQUFBLElBRU8sZUFBZSxZQUE4QjtBQUNsRCxXQUFLLE1BQU0sYUFBYTtBQUN4QixZQUFNLFdBQVcsVUFBVSxVQUFVO0FBQ3JDLFdBQUssTUFBTSxTQUFTLFNBQVMsT0FBTyxJQUFJLENBQUMsT0FBTyxFQUFFLEdBQUcsR0FBRyxXQUFXLE1BQU0sRUFBRTtBQUMzRSxpQkFBVyxVQUFVO0FBQ3JCLFdBQUssS0FBSyxnQkFBZ0IsS0FBSyxLQUFLO0FBQUEsSUFDdEM7QUFBQSxJQUVPLGlCQUFpQixZQUF5QixnQkFBZ0IsT0FBYTtBQUM1RSxZQUFNLFNBQVMsY0FBYyxLQUFLLE1BQU07QUFDeEMsV0FBSyxhQUFhO0FBQ2xCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssV0FBVyxDQUFDO0FBQ2pCLFdBQUssUUFBUSxLQUFLLG1CQUFtQixRQUFRLFNBQVM7QUFHdEQsV0FBSyxNQUFNLE9BQU87QUFBQSxRQUNoQixLQUFLLGlCQUFpQixjQUFjLENBQUMsQ0FBQztBQUFBO0FBQUEsUUFDdEMsS0FBSyxpQkFBaUIsY0FBYyxDQUFDLENBQUM7QUFBQTtBQUFBLFFBQ3RDLEtBQUssaUJBQWlCLGNBQWMsQ0FBQyxDQUFDO0FBQUE7QUFBQSxNQUN4QztBQUNBLFdBQUssYUFBYTtBQUVsQixVQUFJLGlCQUFpQixDQUFDLEtBQUssUUFBUSxtQkFBbUI7QUFDcEQsYUFBSyxNQUFNLGVBQWU7QUFBQSxNQUM1QjtBQUVBLFdBQUssV0FBVyxrQkFBa0I7QUFDbEMsaUJBQVcsbUJBQW1CO0FBQzlCLFdBQUssS0FBSyxnQkFBZ0IsS0FBSyxLQUFLO0FBQUEsSUFDdEM7QUFBQSxJQUVPLGdCQUFzQjtBQUMzQixXQUFLLFFBQVEsS0FBSyxtQkFBbUIsS0FBSyxNQUFNLFlBQVksT0FBTztBQUNuRSxpQkFBVyxVQUFVO0FBQ3JCLFdBQUssS0FBSyxnQkFBZ0IsS0FBSyxLQUFLO0FBQUEsSUFDdEM7QUFBQSxJQUVPLGtCQUF3QjtBQUM3QixXQUFLLE1BQU0sZUFBZTtBQUMxQixpQkFBVyxVQUFVO0FBQ3JCLFdBQUssS0FBSyxnQkFBZ0IsS0FBSyxLQUFLO0FBQUEsSUFDdEM7QUFBQSxJQUVPLGtCQUF3QjtBQUM3QixVQUFJLEtBQUssTUFBTSxnQkFBZ0IsRUFBRztBQUNsQyxpQkFBVyxVQUFVO0FBQ3JCLFVBQUksS0FBSyxNQUFNLGdCQUFnQixHQUFHO0FBQ2hDLGFBQUssaUJBQWlCO0FBQUEsTUFDeEIsT0FBTztBQUNMLGFBQUssTUFBTSxnQkFBZ0I7QUFDM0IsYUFBSyxLQUFLLGdCQUFnQixLQUFLLEtBQUs7QUFBQSxNQUN0QztBQUFBLElBQ0Y7QUFBQSxJQUVPLGVBQXFCO0FBQzFCLGlCQUFXLFVBQVU7QUFDckIsV0FBSyxpQkFBaUI7QUFBQSxJQUN4QjtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFdBQUssTUFBTSxlQUFlO0FBQzFCLFVBQUksQ0FBQyxLQUFLLFFBQVEsbUJBQW1CO0FBQ25DLGFBQUssUUFBUSxvQkFBb0I7QUFDakMsYUFBSyxLQUFLLGVBQWU7QUFBQSxNQUMzQjtBQUNBLFdBQUssS0FBSyxnQkFBZ0IsS0FBSyxLQUFLO0FBQUEsSUFDdEM7QUFBQSxJQUVRLGlCQUFpQixLQUEyRDtBQUNsRixhQUFPO0FBQUEsUUFDTCxHQUFHO0FBQUEsUUFDSCxZQUFZLFFBQVEsS0FBSyxnQkFBZ0I7QUFBQSxRQUN6QyxnQkFBZ0I7QUFBQSxNQUNsQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQW1DO0FBQ3pDLFlBQU0sT0FBK0IsQ0FBQztBQUN0QyxZQUFNLFlBQVksY0FBYztBQUFBLFFBQzlCLENBQUMsTUFBTSxDQUFDLEVBQUUsZ0JBQWdCLEtBQUssTUFBTSxlQUFlLEtBQUssTUFBTSxPQUFPO0FBQUEsTUFDeEU7QUFDQSxlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixjQUFNLE1BQU0sV0FBVyxLQUFLLGFBQWEsS0FBSyxVQUFVLE1BQU07QUFDOUQsYUFBSyxLQUFLLEtBQUssaUJBQWlCLEdBQUcsQ0FBQztBQUFBLE1BQ3RDO0FBQ0EsV0FBSyxjQUFjLEtBQUssYUFBYSxLQUFLLFVBQVU7QUFDcEQsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLHlCQUFpQztBQUV0QyxZQUFNLGFBQWEsSUFBSSxLQUFLLE1BQU0sZUFBZTtBQUNqRCxZQUFNLGdCQUFnQixLQUFLLE1BQU0sWUFBWSxLQUFLLE9BQU87QUFDekQsYUFBTyxhQUFhO0FBQUEsSUFDdEI7QUFBQSxJQUVPLFNBQVMsWUFBNkI7QUFDM0MsVUFBSSxLQUFLLE1BQU0sV0FBVyxhQUFhLEtBQUssTUFBTSxtQkFBbUIsS0FBSyxNQUFNLFFBQVEsUUFBUTtBQUM5RixlQUFPO0FBQUEsTUFDVDtBQUNBLFlBQU0sT0FBTyxLQUFLLE1BQU0sS0FBSyxLQUFLLENBQUMsTUFBTSxFQUFFLGVBQWUsVUFBVTtBQUNwRSxVQUFJLENBQUMsUUFBUSxLQUFLLGtCQUFrQixLQUFLLE1BQU0sS0FBSyxLQUFLLE1BQU07QUFDN0QsZUFBTztBQUFBLE1BQ1Q7QUFFQSxXQUFLLFdBQVcsa0JBQWtCO0FBRWxDLFdBQUssTUFBTSxNQUFNLEtBQUs7QUFDdEIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxNQUFNLG9CQUFvQjtBQUUvQixZQUFNLFVBQVUsS0FBSyxNQUFNLEtBQUssYUFBYSxLQUFLLHVCQUF1QixDQUFDO0FBQzFFLFdBQUssTUFBTSxjQUFjO0FBQ3pCLFdBQUssTUFBTSxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxLQUFLLEtBQUssTUFBTSxXQUFXLEtBQUssUUFBUSxDQUFDO0FBRXBGLFVBQUksY0FBYztBQUNsQixVQUFJLHFCQUFxQjtBQUN6QixVQUFJLEtBQUssY0FBYztBQUNyQixjQUFNLFlBQVksS0FBSyxNQUFNLE9BQU8sS0FBSyxDQUFDLE1BQU0sQ0FBQyxFQUFFLFNBQVM7QUFDNUQsWUFBSSxXQUFXO0FBQ2Isb0JBQVUsWUFBWTtBQUN0QixlQUFLLE1BQU0sZUFBZSxLQUFLLE1BQU0sT0FBTyxPQUFPLENBQUMsTUFBTSxFQUFFLFNBQVMsRUFBRTtBQUN2RSx3QkFBYztBQUNkLCtCQUFxQixVQUFVO0FBQUEsUUFDakM7QUFBQSxNQUNGO0FBRUEsWUFBTSxPQUFPLEtBQUssTUFBTSxRQUFRLEtBQUssTUFBTSxZQUFZO0FBQ3ZELFdBQUssWUFBWSxLQUFLLEtBQUssS0FBSztBQUNoQyxZQUFNLFdBQW1DO0FBQUEsUUFDdkMsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLE1BQ2I7QUFDQSxZQUFNLGNBQWMsU0FBUyxLQUFLLFFBQVEsS0FBSztBQUMvQyxXQUFLLGNBQWM7QUFFbkIsV0FBSyxXQUFXLElBQUksT0FBTyxlQUFlLFdBQVcsS0FBSyxNQUFNLFlBQVk7QUFDNUUsVUFBSSxLQUFLLFdBQVcsR0FBRztBQUNyQixhQUFLLFdBQVcsSUFBSSxLQUFLLFFBQVEsY0FBYyxXQUFXLEtBQUssTUFBTSxZQUFZO0FBQUEsTUFDbkY7QUFDQSxVQUFJLGFBQWE7QUFDZixhQUFLLFdBQVcsV0FBVyxrQkFBa0IsS0FBSyxXQUFXLEtBQUssTUFBTSxZQUFZO0FBQ3BGLG1CQUFXLGdCQUFnQjtBQUFBLE1BQzdCLE9BQU87QUFDTCxtQkFBVyxTQUFTO0FBQUEsTUFDdEI7QUFFQSxXQUFLLE1BQU0sVUFBVSxjQUNqQixVQUFVLEtBQUssS0FBSyxNQUFNLE9BQU8sZ0RBQWdELGtCQUFrQixNQUNuRyxVQUFVLEtBQUssS0FBSyxNQUFNLE9BQU8saUJBQWlCLEtBQUssUUFBUTtBQUduRSxVQUFJLEtBQUssTUFBTSxpQkFBaUIsR0FBRztBQUNqQyxhQUFLLE1BQU0sZUFBZTtBQUFBLE1BQzVCO0FBR0EsVUFBSSxlQUFlLENBQUMsS0FBSyxNQUFNLGVBQWUsU0FBUyxrQkFBa0IsR0FBRztBQUMxRSxhQUFLLGlCQUFpQixrQkFBa0I7QUFBQSxNQUMxQyxXQUNFLEtBQUssTUFBTSxjQUFjLEtBQUssTUFBTSxpQkFDcEMsQ0FBQyxLQUFLLE1BQU0sZUFBZSxTQUFTLFlBQVksR0FDaEQ7QUFDQSxhQUFLLGlCQUFpQixZQUFZO0FBQUEsTUFDcEM7QUFFQSxXQUFLLFlBQVk7QUFDakIsV0FBSyxLQUFLLGdCQUFnQjtBQUFBLFFBQ3hCLGNBQWMsS0FBSyxNQUFNO0FBQUEsUUFDekIsT0FBTztBQUFBLFFBQ1A7QUFBQSxNQUNGLENBQUM7QUFDRCxXQUFLLEtBQUssZ0JBQWdCLEtBQUssS0FBSztBQUNwQyxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8saUJBQXVCO0FBQzVCLFVBQUksS0FBSyxNQUFNLFdBQVcsYUFBYSxLQUFLLE1BQU0sbUJBQW1CLEtBQUssTUFBTSxRQUFRLFFBQVE7QUFDOUY7QUFBQSxNQUNGO0FBRUEsV0FBSyxXQUFXLGtCQUFrQjtBQUVsQyxVQUFJLEtBQUssTUFBTSxpQkFBaUIsR0FBRztBQUNqQyxhQUFLLGlCQUFpQjtBQUFBLE1BQ3hCO0FBR0EsVUFBSSxLQUFLLE1BQU0sZ0JBQWdCLGlCQUFpQixHQUFHO0FBQ2pELFlBQUksS0FBSyxNQUFNLGNBQWMsS0FBSyxNQUFNLGVBQWU7QUFFckQsZUFBSyx1QkFBdUI7QUFBQSxRQUM5QixPQUFPO0FBQ0wsZUFBSztBQUFBLFlBQ0g7QUFBQSxZQUNBO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFDQTtBQUFBLE1BQ0Y7QUFFQSxXQUFLLE1BQU0sZ0JBQWdCO0FBQzNCLFdBQUssTUFBTSxPQUFPLEtBQUssTUFBTSxLQUFLLE1BQU0sZUFBZSxDQUFDLElBQUk7QUFDNUQsV0FBSyxNQUFNLFVBQVcsS0FBSyxNQUFNLGVBQWUsSUFBSztBQUdyRCxZQUFNLFFBQVEsS0FBSyxNQUFNLGdCQUFnQixJQUFJLElBQUk7QUFDakQsV0FBSyxNQUFNLFdBQVcsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFdBQVcsS0FBSztBQUU3RCxVQUFJLEtBQUssTUFBTSxZQUFZLEdBQUc7QUFDNUIsYUFBSyxXQUFXLE9BQU8sa0VBQWtFO0FBQ3pGO0FBQUEsTUFDRjtBQUdBLFlBQU0sU0FBUyxLQUFLLEtBQUssTUFBTSxnQkFBZ0IsSUFBSSxJQUFJO0FBQ3ZELFdBQUssTUFBTSxLQUFLLEtBQUssSUFBSSxLQUFLLE1BQU0sT0FBTyxLQUFLLElBQUksS0FBSyxNQUFNLElBQUksQ0FBQyxJQUFJLE1BQU07QUFDOUUsV0FBSyxNQUFNLE9BQU8sS0FBSyxTQUFTO0FBR2hDLFVBQUksbUJBQW1CLFNBQVMsS0FBSyxNQUFNLFlBQVksR0FBRztBQUN4RCxjQUFNLFFBQVEsaUJBQWlCLEtBQUssa0JBQWtCLGlCQUFpQixNQUFNO0FBQzdFLGFBQUssbUJBQW1CO0FBQ3hCLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxNQUFNLFFBQVEsS0FBSyxNQUFNLFlBQVksRUFBRSxpQkFBaUIsTUFBTTtBQUNuRSxhQUFLLE1BQU0sVUFBVSxRQUFRLEtBQUssTUFBTSxJQUFJLFVBQU8sS0FBSyxNQUFNLE9BQU8sa0JBQWEsTUFBTSxLQUFLO0FBQzdGLG1CQUFXLG1CQUFtQjtBQUU5QixZQUFJLENBQUMsS0FBSyxNQUFNLGVBQWUsU0FBUyxpQkFBaUIsR0FBRztBQUMxRCxlQUFLLGlCQUFpQixpQkFBaUI7QUFBQSxRQUN6QztBQUVBLGFBQUssS0FBSyxlQUFlLEVBQUUsY0FBYyxLQUFLLE1BQU0sYUFBYSxDQUFDO0FBQUEsTUFDcEUsT0FBTztBQUNMLGFBQUssTUFBTSxVQUFVLFFBQVEsS0FBSyxNQUFNLElBQUksVUFBTyxLQUFLLE1BQU0sT0FBTyxrQkFBa0IsS0FBSyxNQUFNLEVBQUU7QUFDcEcsbUJBQVcsbUJBQW1CO0FBQUEsTUFDaEM7QUFFQSxXQUFLLFlBQVk7QUFDakIsV0FBSyxLQUFLLGdCQUFnQixLQUFLLEtBQUs7QUFBQSxJQUN0QztBQUFBLElBRU8saUJBQWlCLFVBQTJCO0FBQ2pELFlBQU0sS0FBSyxLQUFLLE1BQU07QUFDdEIsVUFBSSxDQUFDLEdBQUksUUFBTztBQUNoQixZQUFNLFNBQVMsR0FBRyxRQUFRLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxRQUFRO0FBQ3ZELFVBQUksQ0FBQyxVQUFVLEtBQUssTUFBTSxLQUFLLE9BQU8sS0FBTSxRQUFPO0FBRW5ELFdBQUssTUFBTSxNQUFNLE9BQU87QUFDeEIsV0FBSyxNQUFNLFdBQVcsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQUssS0FBSyxNQUFNLFdBQVcsT0FBTyxhQUFhLENBQUM7QUFDM0YsV0FBSyxNQUFNLGFBQWEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLGFBQWEsT0FBTyxlQUFlO0FBRWxGLFlBQU0sT0FBTyxLQUFLLE1BQU0sUUFBUSxLQUFLLE1BQU0sWUFBWTtBQUN2RCxXQUFLLG9CQUFvQixPQUFPLE9BQU87QUFDdkMsVUFBSSxPQUFPLE9BQU8sR0FBRztBQUNuQixhQUFLLE1BQU0sc0JBQXNCO0FBQ2pDLGFBQUssY0FBYztBQUNuQixtQkFBVyxpQkFBaUI7QUFDNUIsYUFBSyxXQUFXLG9CQUFvQixXQUFXLEtBQUssTUFBTSxZQUFZO0FBQUEsTUFDeEUsT0FBTztBQUNMLGFBQUssY0FBYztBQUNuQixtQkFBVyxrQkFBa0I7QUFDN0IsYUFBSyxXQUFXLEdBQUcsT0FBTyxhQUFhLGNBQWMsV0FBVyxLQUFLLE1BQU0sWUFBWTtBQUFBLE1BQ3pGO0FBRUEsV0FBSyxNQUFNLFVBQVUsT0FBTztBQUM1QixXQUFLLE1BQU0sa0JBQWtCO0FBRTdCLFVBQUksS0FBSyxNQUFNLFlBQVksR0FBRztBQUM1QixhQUFLLFdBQVcsT0FBTyxvREFBb0Q7QUFDM0UsZUFBTztBQUFBLE1BQ1Q7QUFFQSxVQUNFLEtBQUssTUFBTSxjQUFjLEtBQUssTUFBTSxpQkFDcEMsQ0FBQyxLQUFLLE1BQU0sZUFBZSxTQUFTLFlBQVksR0FDaEQ7QUFDQSxhQUFLLGlCQUFpQixZQUFZO0FBQUEsTUFDcEM7QUFFQSxXQUFLLFlBQVk7QUFDakIsV0FBSyxLQUFLLGdCQUFnQixLQUFLLEtBQUs7QUFDcEMsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLHlCQUErQjtBQUNwQyxVQUFJLEtBQUssTUFBTSxXQUFXLGFBQWEsS0FBSyxNQUFNLGFBQWEsS0FBSyxNQUFNLGVBQWU7QUFDdkY7QUFBQSxNQUNGO0FBQ0EsWUFBTSxXQUFXLFVBQVUsS0FBSyxNQUFNLFVBQVU7QUFDaEQsV0FBSyxNQUFNLFVBQVU7QUFBQSxRQUNuQixRQUFRO0FBQUEsUUFDUixPQUFPO0FBQUEsUUFDUCxPQUFPLFNBQVMsZUFBZSxJQUFJLENBQUMsT0FBTztBQUFBLFVBQ3pDLE1BQU0sRUFBRTtBQUFBLFVBQ1IsVUFBVSxFQUFFO0FBQUEsVUFDWixNQUFNO0FBQUEsVUFDTixRQUFRLFVBQVUsRUFBRSxLQUFLO0FBQUEsUUFDM0IsRUFBRTtBQUFBLFFBQ0YsTUFBTTtBQUFBLE1BQ1I7QUFDQSxpQkFBVyxtQkFBbUI7QUFDOUIsV0FBSyxLQUFLLGdCQUFnQixLQUFLLEtBQUs7QUFBQSxJQUN0QztBQUFBLElBRU8sZ0JBQWdCLGFBQTJCO0FBQ2hELFVBQUksQ0FBQyxLQUFLLE1BQU0sUUFBUSxVQUFVLEtBQUssTUFBTSxRQUFRLFVBQVUsWUFBYTtBQUM1RSxZQUFNLFNBQVMsa0JBQWtCLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxXQUFXO0FBQ2pFLFVBQUksQ0FBQyxPQUFRO0FBQ2IsVUFBSSxPQUFPLG1CQUFtQixLQUFLLE1BQU0sZUFBZSxPQUFPLGdCQUFpQjtBQUloRixVQUFJLFlBQVk7QUFDaEIsVUFBSSxLQUFLLE1BQU0sZ0JBQWdCLEVBQUcsY0FBYTtBQUMvQyxVQUFJLEtBQUssTUFBTSxnQkFBZ0IsRUFBRyxjQUFhO0FBQy9DLFVBQUksS0FBSyxNQUFNLFlBQVksR0FBSSxjQUFhO0FBQzVDLG1CQUFhLE9BQU8sWUFBWTtBQUNoQyxVQUFJLE9BQU8sT0FBTyxzQkFBdUIsY0FBYTtBQUN0RCxrQkFBWSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxTQUFTLENBQUM7QUFFOUMsWUFBTSxRQUFRLEtBQUssTUFBTSxRQUFRLE1BQU0sSUFBSSxDQUFDLE1BQU0sUUFBUTtBQUN4RCxjQUFNLE1BQU0sTUFBTTtBQUNsQixlQUFPO0FBQUEsVUFDTCxHQUFHO0FBQUEsVUFDSCxNQUFPLE1BQU0sUUFBUTtBQUFBLFVBQ3JCLFFBQVEsTUFDSixNQUFNLEtBQUssTUFBTSxlQUNmLHdDQUNBLGdEQUNGO0FBQUEsUUFDTjtBQUFBLE1BQ0YsQ0FBQztBQUVELFlBQU0sU0FBUyxhQUFhO0FBQzVCLFdBQUssTUFBTSxVQUFVO0FBQUEsUUFDbkIsUUFBUTtBQUFBLFFBQ1IsT0FBTztBQUFBLFFBQ1A7QUFBQSxRQUNBLGlCQUFpQixPQUFPO0FBQUEsUUFDeEI7QUFBQSxRQUNBLE1BQU07QUFBQSxNQUNSO0FBRUEsVUFBSSxRQUFRO0FBQ1YsbUJBQVcsbUJBQW1CO0FBQzlCLGFBQUssS0FBSyxXQUFXO0FBQUEsTUFDdkIsT0FBTztBQUNMLG1CQUFXLGtCQUFrQjtBQUFBLE1BQy9CO0FBQ0EsV0FBSyxLQUFLLGdCQUFnQixLQUFLLEtBQUs7QUFBQSxJQUN0QztBQUFBLElBRU8sa0JBQXdCO0FBQzdCLFVBQUksQ0FBQyxLQUFLLE1BQU0sUUFBUSxVQUFVLEtBQUssTUFBTSxRQUFRLFVBQVUsU0FBVTtBQUN6RSxZQUFNLFNBQVMsUUFBUSxLQUFLLE1BQU0sUUFBUSxNQUFNO0FBQ2hELFlBQU0sT0FBTyxLQUFLLE1BQU0sUUFBUTtBQUNoQyxXQUFLLE1BQU0sUUFBUSxTQUFTO0FBRTVCLFVBQUksUUFBUTtBQUNWLGNBQU0sV0FBVyxVQUFVLEtBQUssTUFBTSxVQUFVO0FBQ2hELGFBQUs7QUFBQSxVQUNIO0FBQUEsVUFDQSwrQkFBK0IsU0FBUyxRQUFRLFNBQVMsSUFBSSxTQUFJLElBQUksSUFBSSxpQkFBaUIsS0FBSyxNQUFNLElBQUksYUFBYSxLQUFLLE1BQU0sT0FBTztBQUFBLFFBQzFJO0FBQUEsTUFDRixPQUFPO0FBRUwsWUFBSSxLQUFLLE1BQU0sZUFBZSxpQkFBaUIsR0FBRztBQUNoRCxlQUFLLE1BQU0sV0FBVyxLQUFLLElBQUksSUFBSSxLQUFLLE1BQU0sV0FBVyxFQUFFO0FBQzNELGVBQUssTUFBTSxVQUFVLHdCQUF3QixJQUFJLFNBQUksSUFBSSxJQUFJO0FBQzdELGVBQUssS0FBSyxnQkFBZ0IsS0FBSyxLQUFLO0FBQUEsUUFDdEMsT0FBTztBQUNMLGVBQUs7QUFBQSxZQUNIO0FBQUEsWUFDQSxxQ0FBcUMsSUFBSSxTQUFJLElBQUksSUFBSTtBQUFBLFVBQ3ZEO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxXQUFXLFNBQWtCLFFBQXNCO0FBQ3pELFdBQUssTUFBTSxTQUFTO0FBQ3BCLFdBQUssTUFBTSxVQUFVO0FBQ3JCLFdBQUssTUFBTSxZQUFZO0FBQ3ZCLFdBQUssWUFBWTtBQUVqQixVQUFJLFNBQVM7QUFDWCxhQUFLLFFBQVEsYUFBYTtBQUMxQixZQUFJLENBQUMsS0FBSyxRQUFRLG1CQUFtQixTQUFTLEtBQUssTUFBTSxVQUFVLEdBQUc7QUFDcEUsZUFBSyxRQUFRLG1CQUFtQixLQUFLLEtBQUssTUFBTSxVQUFVO0FBQUEsUUFDNUQ7QUFDQSxtQkFBVyxtQkFBbUI7QUFBQSxNQUNoQyxPQUFPO0FBQ0wsbUJBQVcsa0JBQWtCO0FBQUEsTUFDL0I7QUFFQSxVQUFJLEtBQUssTUFBTSxRQUFRLEtBQUssUUFBUSxXQUFXO0FBQzdDLGFBQUssUUFBUSxZQUFZLEtBQUssTUFBTTtBQUFBLE1BQ3RDO0FBQ0EsV0FBSyxLQUFLLGVBQWU7QUFDekIsV0FBSyxLQUFLLGdCQUFnQixLQUFLLEtBQUs7QUFBQSxJQUN0QztBQUFBLElBRVEsY0FBb0I7QUFDMUIsWUFBTSxnQkFBZ0IsS0FBSyxJQUFJLEdBQUcsaUJBQWlCLElBQUksS0FBSyxNQUFNLFlBQVk7QUFDOUUsWUFBTSxlQUFlLEtBQUssTUFBTSxVQUFVLE1BQU8sZ0JBQWdCLEtBQUs7QUFDdEUsV0FBSyxNQUFNLFFBQ1QsS0FBSyxNQUFNLGFBQ1gsS0FBSyxNQUFNLGVBQWUsTUFDMUIsS0FBSyxNQUFNLHFCQUFxQixNQUNoQyxLQUFLLE1BQU0sV0FBVyxJQUN0QjtBQUFBLElBQ0o7QUFBQSxJQUVRLGlCQUFpQixJQUFrQjtBQUN6QyxZQUFNLE1BQU0sbUJBQW1CLEVBQUU7QUFDakMsVUFBSSxDQUFDLElBQUs7QUFDVixXQUFLLE1BQU0sZUFBZSxLQUFLLEVBQUU7QUFDakMsV0FBSyxNQUFNLG1CQUFtQjtBQUFBLElBQ2hDO0FBQUEsSUFFTyxtQkFBeUI7QUFDOUIsV0FBSyxNQUFNLG1CQUFtQjtBQUM5QixpQkFBVyxVQUFVO0FBQ3JCLFdBQUssS0FBSyxnQkFBZ0IsS0FBSyxLQUFLO0FBQUEsSUFDdEM7QUFBQSxJQUVPLGVBQWUsT0FBNEI7QUFDaEQsV0FBSyxNQUFNLHlCQUF5QjtBQUNwQyxVQUFJLFVBQVUsTUFBTTtBQUNsQixjQUFNLE1BQU0sS0FBSyxNQUFNLFFBQVEsS0FBSztBQUNwQyxZQUFJLEtBQUs7QUFDUCxnQkFBTSxVQUNKLElBQUksWUFBWSxTQUFTLElBQUksSUFBSSxZQUFZLEtBQUssSUFBSSxJQUFJO0FBQzVELGdCQUFNLEtBQUssSUFBSSxpQkFBaUIsb0JBQWlCLElBQUksY0FBYyxLQUFLO0FBQ3hFLGVBQUssTUFBTSxVQUFVLFFBQVEsSUFBSSxJQUFJLFVBQU8sSUFBSSxPQUFPLFdBQU0sT0FBTyxHQUFHLEVBQUU7QUFBQSxRQUMzRTtBQUFBLE1BQ0Y7QUFDQSxXQUFLLEtBQUssZ0JBQWdCLEtBQUssS0FBSztBQUFBLElBQ3RDO0FBQUEsSUFFUSxXQUFXLE1BQWMsT0FBZSxjQUE0QjtBQUMxRSxXQUFLLFNBQVMsS0FBSztBQUFBLFFBQ2pCLElBQUksS0FBSztBQUFBLFFBQ1Q7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsS0FBSztBQUFBLFFBQ0wsUUFBUTtBQUFBLE1BQ1YsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLFVBQVUsR0FBa0I7QUFDakMsV0FBSyxTQUFTO0FBQUEsSUFDaEI7QUFBQSxJQUVPLEtBQUssSUFBa0I7QUFDNUIsVUFBSSxLQUFLLE9BQVE7QUFDakIsWUFBTSxVQUFVLEtBQUssSUFBSSxJQUFJLEdBQUc7QUFDaEMsZUFBUyxJQUFJLEtBQUssU0FBUyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDbEQsYUFBSyxTQUFTLENBQUMsRUFBRSxPQUFPO0FBQ3hCLFlBQUksS0FBSyxTQUFTLENBQUMsRUFBRSxPQUFPLEtBQUssU0FBUyxDQUFDLEVBQUUsUUFBUTtBQUNuRCxlQUFLLFNBQVMsT0FBTyxHQUFHLENBQUM7QUFBQSxRQUMzQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDaGtCTyxNQUFNLHlCQUFOLE1BQTZCO0FBQUEsSUFDMUI7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBLFFBQVE7QUFBQSxJQUNSLFNBQVM7QUFBQSxJQUNULE1BQU07QUFBQSxJQUNOLE9BQU87QUFBQSxJQUVQLGdCQUFnQyxDQUFDO0FBQUEsSUFDakMsWUFBOEIsQ0FBQztBQUFBLElBQy9CLGNBQWM7QUFBQSxJQUV0QixZQUFZLFFBQTJCLFFBQXlCO0FBQzlELFdBQUssU0FBUztBQUNkLFlBQU0sVUFBVSxPQUFPLFdBQVcsSUFBSTtBQUN0QyxVQUFJLENBQUMsUUFBUyxPQUFNLElBQUksTUFBTSxxQ0FBcUM7QUFDbkUsV0FBSyxNQUFNO0FBQ1gsV0FBSyxTQUFTO0FBRWQsV0FBSyxVQUFVLEtBQUssVUFBVSx5Q0FBeUM7QUFDdkUsV0FBSyxjQUFjLEtBQUssVUFBVSxpQ0FBaUM7QUFDbkUsV0FBSyxjQUFjLEtBQUssVUFBVSxtQ0FBbUM7QUFDckUsV0FBSyxpQkFBaUIsS0FBSyxVQUFVLG1DQUFtQztBQUV4RSxXQUFLLE9BQU8sR0FBRyxnQkFBZ0IsQ0FBQyxFQUFFLGNBQWMsT0FBTyxZQUFZLE1BQU07QUFDdkUsY0FBTSxNQUFNLEtBQUssY0FBYyxZQUFZO0FBQzNDLFlBQUksS0FBSztBQUNQLGVBQUssV0FBVyxJQUFJLEdBQUcsSUFBSSxHQUFHLE9BQU8sY0FBYyxLQUFLLEVBQUU7QUFBQSxRQUM1RDtBQUFBLE1BQ0YsQ0FBQztBQUVELFdBQUssT0FBTyxHQUFHLGVBQWUsTUFBTTtBQUNsQyxhQUFLLGNBQWM7QUFBQSxNQUNyQixDQUFDO0FBRUQsV0FBSyxPQUFPLEdBQUcsYUFBYSxNQUFNO0FBQ2hDLGFBQUssV0FBVyxLQUFLLFFBQVEsS0FBSyxLQUFLLFNBQVMsTUFBTSxXQUFXLEVBQUU7QUFDbkUsYUFBSyxXQUFXLEtBQUssUUFBUSxNQUFNLEtBQUssU0FBUyxNQUFNLFdBQVcsRUFBRTtBQUNwRSxhQUFLLFdBQVcsS0FBSyxRQUFRLE1BQU0sS0FBSyxTQUFTLE1BQU0sV0FBVyxFQUFFO0FBQUEsTUFDdEUsQ0FBQztBQUVELFdBQUssT0FBTyxpQkFBaUIsZUFBZSxLQUFLLGlCQUFpQjtBQUNsRSxXQUFLLE9BQU87QUFBQSxJQUNkO0FBQUEsSUFFUSxVQUFVLEtBQStCO0FBQy9DLFlBQU0sTUFBTSxJQUFJLE1BQU07QUFDdEIsVUFBSSxNQUFNO0FBQ1YsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLFNBQWU7QUFDcEIsWUFBTSxPQUFPLEtBQUssT0FBTyxzQkFBc0I7QUFDL0MsV0FBSyxRQUFRLEtBQUssSUFBSSxLQUFLLEtBQUssU0FBUyxPQUFPLFVBQVU7QUFDMUQsV0FBSyxTQUFTLEtBQUssSUFBSSxLQUFLLEtBQUssVUFBVSxPQUFPLFdBQVc7QUFDN0QsV0FBSyxNQUFNLEtBQUssSUFBSSxPQUFPLG9CQUFvQixHQUFHLENBQUM7QUFFbkQsV0FBSyxPQUFPLFFBQVEsS0FBSyxNQUFNLEtBQUssUUFBUSxLQUFLLEdBQUc7QUFDcEQsV0FBSyxPQUFPLFNBQVMsS0FBSyxNQUFNLEtBQUssU0FBUyxLQUFLLEdBQUc7QUFDdEQsV0FBSyxJQUFJLGFBQWEsS0FBSyxLQUFLLEdBQUcsR0FBRyxLQUFLLEtBQUssR0FBRyxDQUFDO0FBQUEsSUFDdEQ7QUFBQSxJQUVRLG9CQUFvQixDQUFDLE1BQTBCO0FBQ3JELFVBQUksS0FBSyxPQUFPLE1BQU0sV0FBVyxVQUFXO0FBQzVDLFlBQU0sT0FBTyxLQUFLLE9BQU8sc0JBQXNCO0FBQy9DLFlBQU0sSUFBSSxFQUFFLFVBQVUsS0FBSztBQUMzQixZQUFNLElBQUksRUFBRSxVQUFVLEtBQUs7QUFFM0IsaUJBQVcsUUFBUSxLQUFLLGVBQWU7QUFDckMsY0FBTSxLQUFLLElBQUksS0FBSztBQUNwQixjQUFNLEtBQUssSUFBSSxLQUFLO0FBQ3BCLFlBQUksS0FBSyxLQUFLLEtBQUssT0FBTyxLQUFLLElBQUksT0FBTyxLQUFLLElBQUksS0FBSztBQUN0RCxlQUFLLE9BQU8sZUFBZSxLQUFLLEtBQUs7QUFDckM7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQVcsR0FBVyxHQUFXLGNBQXNCLE9BQXFCO0FBQ2xGLFlBQU0sVUFBVSxDQUFDLGNBQWMsV0FBVyxXQUFXLFdBQVcsU0FBUztBQUN6RSxlQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixjQUFNLE1BQU8sS0FBSyxLQUFLLElBQUksSUFBSyxTQUFTLEtBQUssT0FBTyxJQUFJLE9BQU87QUFDaEUsY0FBTSxNQUFNLEtBQUssS0FBSyxPQUFPLElBQUk7QUFDakMsYUFBSyxVQUFVLEtBQUs7QUFBQSxVQUNsQjtBQUFBLFVBQ0E7QUFBQSxVQUNBLElBQUksS0FBSyxJQUFJLEdBQUcsSUFBSTtBQUFBLFVBQ3BCLElBQUksS0FBSyxJQUFJLEdBQUcsSUFBSSxNQUFNO0FBQUEsVUFDMUIsTUFBTSxJQUFJLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDMUIsT0FBTyxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFBQSxVQUNqQyxTQUFTLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxVQUNoQyxPQUFPLFFBQVEsSUFBSSxRQUFRLE1BQU07QUFBQSxVQUNqQyxNQUFNO0FBQUEsVUFDTixTQUFTLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxRQUNqQyxDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxJQUVPLE9BQU8sSUFBa0I7QUFDOUIsWUFBTSxVQUFVLEtBQUssSUFBSSxJQUFJLEdBQUc7QUFDaEMsV0FBSyxRQUFRO0FBQ2IsVUFBSSxLQUFLLGNBQWMsR0FBRztBQUN4QixhQUFLLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxjQUFjLFVBQVUsR0FBRztBQUFBLE1BQ2pFO0FBRUEsZUFBUyxJQUFJLEtBQUssVUFBVSxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDbkQsY0FBTSxJQUFJLEtBQUssVUFBVSxDQUFDO0FBQzFCLFVBQUUsUUFBUTtBQUNWLFlBQUksRUFBRSxRQUFRLEVBQUUsU0FBUztBQUN2QixlQUFLLFVBQVUsT0FBTyxHQUFHLENBQUM7QUFDMUI7QUFBQSxRQUNGO0FBQ0EsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxVQUFFLE1BQU0sTUFBTTtBQUNkLFVBQUUsU0FBUyxFQUFFLFNBQVM7QUFBQSxNQUN4QjtBQUFBLElBQ0Y7QUFBQSxJQUVPLFNBQWU7QUFDcEIsWUFBTSxNQUFNLEtBQUs7QUFDakIsVUFBSSxVQUFVLEdBQUcsR0FBRyxLQUFLLE9BQU8sS0FBSyxNQUFNO0FBRzNDLFdBQUssZUFBZTtBQUdwQixVQUFJLEtBQUssT0FBTyxNQUFNLFdBQVcsU0FBUztBQUN4QyxhQUFLLHVCQUF1QjtBQUFBLE1BQzlCLE9BQU87QUFDTCxhQUFLLHdCQUF3QjtBQUFBLE1BQy9CO0FBR0EsV0FBSyxjQUFjO0FBQ25CLFdBQUssYUFBYTtBQUdsQixVQUFJLEtBQUssY0FBYyxHQUFHO0FBQ3hCLFlBQUksS0FBSztBQUNULFlBQUksY0FBYyxxQkFBcUIsS0FBSyxjQUFjLElBQUk7QUFDOUQsWUFBSSxZQUFZO0FBQ2hCLFlBQUksV0FBVyxHQUFHLEdBQUcsS0FBSyxPQUFPLEtBQUssTUFBTTtBQUM1QyxZQUFJLFFBQVE7QUFBQSxNQUNkO0FBQUEsSUFDRjtBQUFBLElBRVEsaUJBQXVCO0FBQzdCLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFVBQUksWUFBWTtBQUNoQixVQUFJLFNBQVMsR0FBRyxHQUFHLEtBQUssT0FBTyxLQUFLLE1BQU07QUFFMUMsVUFBSSxLQUFLLFFBQVEsWUFBWSxLQUFLLFFBQVEsZUFBZSxHQUFHO0FBQzFELGNBQU0sWUFBWSxLQUFLLFFBQVEsZUFBZSxLQUFLLFFBQVE7QUFDM0QsY0FBTSxhQUFhLEtBQUssUUFBUSxLQUFLO0FBQ3JDLFlBQUksUUFBUSxLQUFLO0FBQ2pCLFlBQUksUUFBUSxLQUFLO0FBQ2pCLFlBQUksS0FBSztBQUNULFlBQUksS0FBSztBQUNULFlBQUksYUFBYSxXQUFXO0FBQzFCLGtCQUFRLEtBQUssUUFBUTtBQUNyQixnQkFBTSxLQUFLLFNBQVMsU0FBUztBQUFBLFFBQy9CLE9BQU87QUFDTCxrQkFBUSxLQUFLLFNBQVM7QUFDdEIsZ0JBQU0sS0FBSyxRQUFRLFNBQVM7QUFBQSxRQUM5QjtBQUNBLFlBQUksVUFBVSxLQUFLLFNBQVMsSUFBSSxJQUFJLE9BQU8sS0FBSztBQUFBLE1BQ2xEO0FBQUEsSUFDRjtBQUFBLElBRVEseUJBQStCO0FBQ3JDLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sS0FBSyxLQUFLLFFBQVE7QUFDeEIsWUFBTSxLQUFLLEtBQUssU0FBUztBQUN6QixZQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssT0FBTyxLQUFLLE1BQU0sSUFBSTtBQUVqRCxVQUFJLEtBQUs7QUFDVCxVQUFJLFVBQVUsSUFBSSxFQUFFO0FBRXBCLFVBQUksT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUMzQixlQUFTLElBQUksR0FBRyxJQUFJLElBQUksS0FBSztBQUMzQixZQUFJLE9BQVEsS0FBSyxLQUFLLElBQUssRUFBRTtBQUM3QixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sR0FBRyxDQUFDO0FBQ2YsWUFBSSxPQUFPLE9BQU8sS0FBSyxHQUFHO0FBQzFCLFlBQUksT0FBTyxPQUFPLEtBQUssRUFBRTtBQUN6QixZQUFJLFVBQVU7QUFDZCxZQUFJLFlBQVksSUFBSSxNQUFNLElBQUksNkJBQTZCO0FBQzNELFlBQUksS0FBSztBQUFBLE1BQ1g7QUFDQSxVQUFJLFFBQVE7QUFHWixVQUFJLEtBQUs7QUFDVCxVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxJQUFJLEtBQUssU0FBUyxNQUFNLEtBQUssUUFBUSxNQUFNLEtBQUssS0FBSyxNQUFNLEtBQUssS0FBSyxJQUFJO0FBQ2pGLFVBQUksT0FBTztBQUVYLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLElBQUksS0FBSyxTQUFTLE1BQU0sS0FBSyxRQUFRLE1BQU0sS0FBSyxLQUFLLE1BQU0sS0FBSyxLQUFLLElBQUk7QUFDakYsVUFBSSxPQUFPO0FBQ1gsVUFBSSxRQUFRO0FBQUEsSUFDZDtBQUFBLElBRVEsMEJBQWdDO0FBQ3RDLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sUUFBUSxLQUFLLE9BQU87QUFDMUIsWUFBTSxXQUFXLFVBQVUsTUFBTSxVQUFVO0FBRTNDLFlBQU0sYUFBYSxLQUFLLFNBQVMsS0FBSyxTQUFTLEtBQUssUUFBUTtBQUM1RCxZQUFNLG1CQUFtQixLQUFLLFNBQVM7QUFHdkMsWUFBTSxZQUFZLG1CQUFtQixLQUFLLGFBQWEsTUFBTTtBQUM3RCxZQUFNLGVBQWUsbUJBQW1CLE1BQU0sYUFBYSxNQUFNO0FBQ2pFLFlBQU0sVUFBVSxLQUFLLElBQUksS0FBSyxLQUFLLFNBQVMsWUFBWSxZQUFZO0FBQ3BFLFlBQU0sVUFBVSxZQUFZLFVBQVU7QUFHdEMsVUFBSSxDQUFDLG9CQUFvQixDQUFDLFlBQVk7QUFDcEMsWUFBSSxLQUFLO0FBQ1QsY0FBTSxVQUFVLFlBQVk7QUFDNUIsWUFBSSxZQUFZO0FBQ2hCLGNBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxRQUFRLElBQUksR0FBRztBQUN4QyxhQUFLLFVBQVUsTUFBTSxLQUFLLFFBQVEsTUFBTSxLQUFLLFVBQVUsSUFBSSxJQUFJLElBQUksRUFBRTtBQUNyRSxZQUFJLEtBQUs7QUFFVCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxPQUFPLE9BQU8sYUFBYSxLQUFLLEVBQUU7QUFDdEMsWUFBSSxZQUFZO0FBQ2hCLFlBQUksZUFBZTtBQUNuQixZQUFJO0FBQUEsVUFDRixHQUFHLFNBQVMsTUFBTSxZQUFZLENBQUM7QUFBQSxVQUMvQixLQUFLLFFBQVE7QUFBQSxVQUNiO0FBQUEsUUFDRjtBQUNBLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFHQSxZQUFNLGFBQWEsbUJBQW1CLFlBQVksS0FBSyxhQUFhLFlBQVksS0FBSyxZQUFZO0FBQ2pHLFlBQU0sYUFBYSxLQUFLLElBQUksS0FBSyxRQUFRLElBQUksR0FBRztBQUNoRCxZQUFNLGVBQWUsS0FBSyxRQUFRLGNBQWM7QUFDaEQsWUFBTSxZQUFZLGFBQWEsS0FBSyxJQUFJLEdBQUcsTUFBTSxPQUFPLFNBQVMsQ0FBQztBQUVsRSxZQUFNLGNBQWMsTUFBTSxPQUFPLElBQUksQ0FBQyxHQUFHLFNBQVM7QUFBQSxRQUNoRCxHQUFHLGNBQWMsTUFBTTtBQUFBLFFBQ3ZCLEdBQUc7QUFBQSxRQUNILE9BQU87QUFBQSxNQUNULEVBQUU7QUFHRixlQUFTLElBQUksR0FBRyxJQUFJLFlBQVksU0FBUyxHQUFHLEtBQUs7QUFDL0MsY0FBTSxJQUFJLFlBQVksQ0FBQztBQUN2QixjQUFNLElBQUksWUFBWSxJQUFJLENBQUM7QUFDM0IsY0FBTSxnQkFBZ0IsRUFBRSxNQUFNLGFBQWEsRUFBRSxNQUFNO0FBQ25ELGNBQU0sZUFBZSxFQUFFLE1BQU0sYUFBYSxFQUFFLE1BQU07QUFFbEQsWUFBSSxLQUFLO0FBQ1QsY0FBTSxRQUFRLEVBQUUsSUFBSSxFQUFFLEtBQUs7QUFDM0IsY0FBTSxXQUFXLG1CQUFtQixLQUFLO0FBRXpDLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQ25CLFlBQUksaUJBQWlCLE1BQU0sRUFBRSxJQUFJLFVBQVUsRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUVuRCxZQUFJLGVBQWU7QUFDakIsY0FBSSxjQUFjO0FBQ2xCLGNBQUksWUFBWTtBQUNoQixjQUFJLE9BQU87QUFHWCxnQkFBTSxLQUFLLEtBQUssT0FBTyxPQUFPLElBQUksUUFBUTtBQUMxQyxnQkFBTSxNQUFNLElBQUksTUFBTSxJQUFJLEtBQUssRUFBRSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksT0FBTyxJQUFJLElBQUksRUFBRTtBQUN4RSxnQkFBTSxNQUFNLElBQUksTUFBTSxJQUFJLEtBQUssRUFBRSxJQUFJLEtBQUssSUFBSSxLQUFLLEtBQUssRUFBRSxJQUFJLFlBQVksSUFBSSxJQUFJLEVBQUU7QUFDcEYsY0FBSSxZQUFZO0FBQ2hCLGNBQUksVUFBVTtBQUNkLGNBQUksSUFBSSxJQUFJLElBQUksR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2pDLGNBQUksS0FBSztBQUFBLFFBQ1gsT0FBTztBQUNMLGNBQUksY0FBYyxlQUFlLDJCQUEyQjtBQUM1RCxjQUFJLFlBQVk7QUFDaEIsY0FBSSxZQUFZLENBQUMsR0FBRyxDQUFDLENBQUM7QUFDdEIsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUNBLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFHQSxpQkFBVyxNQUFNLGFBQWE7QUFDNUIsY0FBTSxJQUFJLG1CQUFtQixLQUFLLGFBQWEsS0FBSztBQUNwRCxZQUFJLEtBQUs7QUFDVCxZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDckMsWUFBSSxZQUFZLEdBQUcsTUFBTSxZQUFZLFlBQVk7QUFDakQsWUFBSSxLQUFLO0FBQ1QsWUFBSSxZQUFZO0FBQ2hCLFlBQUksY0FBYyxHQUFHLE1BQU0sWUFBWSxZQUFZO0FBQ25ELFlBQUksT0FBTztBQUVYLFlBQUksR0FBRyxNQUFNLGFBQWEsS0FBSyxZQUFZLFlBQVksS0FBSyxZQUFZLGVBQWUsR0FBRztBQUN4RixnQkFBTSxRQUFRLElBQUk7QUFDbEIsY0FBSSxVQUFVLEtBQUssYUFBYSxHQUFHLElBQUksUUFBUSxLQUFLLEdBQUcsSUFBSSxRQUFRLEtBQUssT0FBTyxLQUFLO0FBQUEsUUFDdEYsT0FBTztBQUNMLGNBQUksWUFBWSxHQUFHLE1BQU0sWUFBWSxZQUFZO0FBQ2pELGNBQUksT0FBTyxPQUFPLG1CQUFtQixLQUFLLEVBQUU7QUFDNUMsY0FBSSxZQUFZO0FBQ2hCLGNBQUksZUFBZTtBQUNuQixjQUFJLFNBQVMsR0FBRyxNQUFNLFlBQVksV0FBTSxLQUFLLEdBQUcsR0FBRyxHQUFHLElBQUksR0FBRztBQUFBLFFBQy9EO0FBR0EsWUFBSSxZQUFZLEdBQUcsTUFBTSxZQUFZLFlBQVk7QUFDakQsWUFBSSxPQUFPLE9BQU8sbUJBQW1CLEtBQUssYUFBYSxLQUFLLElBQUk7QUFDaEUsWUFBSSxZQUFZO0FBQ2hCLFlBQUksZUFBZTtBQUNuQixZQUFJLFNBQVMsR0FBRyxNQUFNLFdBQVcsR0FBRyxHQUFHLEdBQUcsSUFBSSxJQUFJLENBQUM7QUFDbkQsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUdBLFdBQUssZ0JBQWdCLENBQUM7QUFDdEIsWUFBTSxlQUFlLGFBQWEsS0FBSztBQUN2QyxZQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssS0FBSyxRQUFRLGVBQWUsQ0FBQztBQUMxRCxZQUFNLFlBQVksbUJBQ2QsWUFBWSxVQUFVLE9BQ3RCLEtBQUssSUFBSSxjQUFjLGFBQWEsS0FBSyxLQUFLLFVBQVUsRUFBRTtBQUU5RCxVQUFJLFlBQVk7QUFFZCxhQUFLLCtCQUErQixjQUFjLFFBQVEsU0FBUztBQUFBLE1BQ3JFLE9BQU87QUFDTCxhQUFLLHVCQUF1QixjQUFjLFFBQVEsV0FBVyxnQkFBZ0I7QUFBQSxNQUMvRTtBQUFBLElBQ0Y7QUFBQSxJQUVRLHVCQUNOLFFBQ0EsUUFDQSxPQUNBLFNBQ007QUFDTixZQUFNLE1BQU0sS0FBSztBQUNqQixZQUFNLFFBQVEsS0FBSyxPQUFPO0FBQzFCLFlBQU0sUUFBUSxVQUFVLGlCQUFpQjtBQUd6QyxlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixjQUFNLEtBQUssU0FBUyxJQUFJLElBQUksUUFBUTtBQUNwQyxjQUFNLEtBQUssVUFBVSxJQUFJLElBQUksS0FBSyxRQUFRO0FBQzFDLGNBQU0sS0FBSyxLQUFLO0FBQ2hCLGNBQU0sS0FBSyxVQUFVLEtBQUs7QUFDMUIsY0FBTSxLQUFLLFFBQVEsS0FBSztBQUN4QixjQUFNLGdCQUFnQixNQUFNLFNBQVMsSUFBSTtBQUV6QyxZQUFJLEtBQUs7QUFDVCxZQUFJLFlBQVksZ0JBQ1osNkJBQ0EsSUFBSSxNQUFNLElBQ1IsMkJBQ0E7QUFDTixZQUFJLGNBQWMsZ0JBQWdCLFlBQVk7QUFDOUMsWUFBSSxZQUFZLGdCQUFnQixJQUFJO0FBQ3BDLGFBQUssVUFBVSxLQUFLLElBQUksSUFBSSxJQUFJLElBQUksQ0FBQztBQUNyQyxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFHWCxjQUFNLFFBQVEsVUFBVSxLQUFLO0FBQzdCLGNBQU0sUUFBUSxVQUFVLEtBQUs7QUFDN0IsWUFBSSxZQUFZLGdCQUFnQixZQUFZO0FBQzVDLGFBQUssVUFBVSxLQUFLLE1BQU0sS0FBSyxTQUFTLEtBQUssS0FBSyxRQUFRLE1BQU0sT0FBTyxPQUFPLENBQUM7QUFDL0UsWUFBSSxLQUFLO0FBRVQsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTyxPQUFPLFVBQVUsS0FBSyxFQUFFO0FBQ25DLFlBQUksWUFBWTtBQUNoQixZQUFJLGVBQWU7QUFDbkIsWUFBSSxTQUFTLFFBQVEsSUFBSSxDQUFDLElBQUksS0FBSyxLQUFLLEtBQUssS0FBSyxRQUFRLElBQUk7QUFDOUQsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUdBLFVBQUksS0FBSztBQUNULFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLFFBQVEsS0FBSztBQUN4QixVQUFJLE9BQU8sU0FBUyxRQUFRLEtBQUs7QUFDakMsVUFBSSxPQUFPO0FBR1gsWUFBTSxRQUFRLFNBQVMsTUFBTSxlQUFlO0FBQzVDLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLFFBQVEsS0FBSztBQUN4QixVQUFJLE9BQU8sT0FBTyxLQUFLO0FBQ3ZCLFVBQUksT0FBTztBQUNYLFVBQUksUUFBUTtBQUdaLGVBQVMsSUFBSSxHQUFHLElBQUksZ0JBQWdCLEtBQUs7QUFDdkMsY0FBTSxLQUFLLFNBQVMsSUFBSTtBQUN4QixjQUFNLEtBQUs7QUFDWCxjQUFNLElBQUksTUFBTSxNQUFNLGVBQWdCLFVBQVUsS0FBSyxLQUFNLFVBQVUsSUFBSTtBQUN6RSxhQUFLLGNBQWMsS0FBSyxFQUFFLEdBQUcsSUFBSSxHQUFHLElBQUksR0FBRyxPQUFPLEVBQUUsQ0FBQztBQUNyRCxhQUFLLGdCQUFnQixJQUFJLElBQUksR0FBRyxHQUFHLE9BQU87QUFBQSxNQUM1QztBQUdBLFVBQUksQ0FBQyxXQUFXLEtBQUssWUFBWSxZQUFZLEtBQUssWUFBWSxlQUFlLEdBQUc7QUFDOUUsY0FBTSxPQUFPLFNBQVM7QUFDdEIsY0FBTSxXQUFXO0FBQ2pCLFlBQUksS0FBSztBQUNULFlBQUksY0FBYyxNQUFNLGNBQWMsTUFBTSxnQkFBZ0IsSUFBSTtBQUNoRSxZQUFJO0FBQUEsVUFDRixLQUFLO0FBQUEsVUFDTCxPQUFPLFdBQVc7QUFBQSxVQUNsQixRQUFRO0FBQUEsVUFDUjtBQUFBLFVBQ0E7QUFBQSxRQUNGO0FBQ0EsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxJQUVRLCtCQUErQixRQUFnQixRQUFnQixPQUFxQjtBQUMxRixZQUFNLE1BQU0sS0FBSztBQUNqQixZQUFNLFFBQVEsS0FBSyxPQUFPO0FBRTFCLFlBQU0sU0FBUztBQUNmLFlBQU0sUUFBUSxRQUFRLFNBQVM7QUFDL0IsWUFBTSxRQUFRLFFBQVEsU0FBUztBQUMvQixZQUFNLFFBQVEsU0FBUztBQUd2QixVQUFJLEtBQUs7QUFDVCxVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxRQUFRLEtBQUs7QUFDeEIsVUFBSSxPQUFPLFNBQVMsUUFBUSxLQUFLO0FBQ2pDLFVBQUksT0FBTyxTQUFTLFFBQVEsS0FBSztBQUNqQyxVQUFJLE9BQU8sUUFBUSxLQUFLO0FBQ3hCLFVBQUksT0FBTztBQUNYLFVBQUksUUFBUTtBQUdaLFVBQUksS0FBSztBQUNULFVBQUksWUFBWTtBQUNoQixVQUFJLE9BQU87QUFDWCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLGtDQUF3QixRQUFRLFFBQVEsRUFBRTtBQUN2RCxVQUFJLFNBQVMsc0RBQXlDLFFBQVEsUUFBUSxFQUFFO0FBQ3hFLFVBQUksUUFBUTtBQUVaLGVBQVMsSUFBSSxHQUFHLElBQUksZ0JBQWdCLEtBQUs7QUFDdkMsY0FBTSxTQUFTLElBQUk7QUFDbkIsY0FBTSxNQUFNLFNBQVMsSUFBSSxLQUFLO0FBQzlCLGNBQU0sS0FBSyxTQUFTLE1BQU07QUFDMUIsY0FBTSxLQUFLLFNBQVMsUUFBUTtBQUM1QixjQUFNLElBQUksTUFBTSxNQUFNLGVBQWUsS0FBSztBQUMxQyxhQUFLLGNBQWMsS0FBSyxFQUFFLEdBQUcsSUFBSSxHQUFHLElBQUksR0FBRyxPQUFPLEVBQUUsQ0FBQztBQUNyRCxhQUFLLGdCQUFnQixJQUFJLElBQUksR0FBRyxHQUFHLElBQUk7QUFBQSxNQUN6QztBQUFBLElBQ0Y7QUFBQSxJQUVRLGdCQUNOLElBQ0EsSUFDQSxHQUNBLE9BQ0EsU0FDTTtBQUNOLFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sUUFBUSxLQUFLLE9BQU87QUFDMUIsWUFBTSxNQUFNLE1BQU0sUUFBUSxLQUFLO0FBQy9CLFlBQU0sU0FBUyxRQUFRLE1BQU07QUFDN0IsWUFBTSxZQUFZLFVBQVUsTUFBTTtBQUVsQyxVQUFJLEtBQUs7QUFHVCxVQUFJLFdBQVc7QUFDYixjQUFNLFFBQVEsSUFBSSxLQUFLLElBQUksS0FBSyxPQUFPLEdBQUcsSUFBSTtBQUM5QyxZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksSUFBSSxJQUFJLElBQUksT0FBTyxPQUFPLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDaEQsWUFBSSxZQUFZO0FBQ2hCLFlBQUksS0FBSztBQUFBLE1BQ1g7QUFFQSxVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksSUFBSSxJQUFJLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNqQyxVQUFJLFdBQVc7QUFDYixZQUFJLFlBQVk7QUFDaEIsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUFBLE1BQ2xCLFdBQVcsUUFBUTtBQUNqQixZQUFJLFlBQVksSUFBSSxZQUFZLFNBQVMsSUFBSSxJQUFJLGNBQWM7QUFDL0QsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUFBLE1BQ2xCLE9BQU87QUFDTCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUFBLE1BQ2xCO0FBQ0EsVUFBSSxLQUFLO0FBQ1QsVUFBSSxPQUFPO0FBR1gsVUFBSSxJQUFJLGtCQUFrQixLQUFLLGVBQWUsWUFBWSxLQUFLLGVBQWUsZUFBZSxHQUFHO0FBQzlGLGNBQU0sS0FBSyxVQUFVLEtBQUs7QUFDMUIsWUFBSSxVQUFVLEtBQUssZ0JBQWdCLEtBQUssS0FBSyxLQUFLLEtBQUssSUFBSSxLQUFLLEdBQUcsSUFBSSxFQUFFO0FBQUEsTUFDM0U7QUFHQSxVQUFJLENBQUMsV0FBVyxhQUFhLFFBQVEsTUFBTSxHQUFHO0FBQzVDLFlBQUksWUFBWSxZQUFZLFlBQVk7QUFDeEMsWUFBSSxPQUFPLEdBQUcsWUFBWSxRQUFRLEtBQUssSUFBSSxVQUFVLE1BQU0sRUFBRTtBQUM3RCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxlQUFlO0FBQ25CLFlBQUksU0FBUyxJQUFJLElBQUksT0FBTyxJQUFJLElBQUksS0FBSyxJQUFJLENBQUM7QUFBQSxNQUNoRDtBQUVBLFVBQUksUUFBUTtBQUFBLElBQ2Q7QUFBQSxJQUVRLGdCQUFzQjtBQUM1QixZQUFNLE1BQU0sS0FBSztBQUNqQixpQkFBVyxLQUFLLEtBQUssV0FBVztBQUM5QixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsSUFBSSxFQUFFLE9BQU8sRUFBRSxPQUFPO0FBQ2hELFlBQUksS0FBSztBQUNULFlBQUksY0FBYztBQUNsQixZQUFJLFVBQVUsRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUN0QixZQUFJLE9BQU8sRUFBRSxLQUFLO0FBQ2xCLFlBQUksWUFBWSxFQUFFO0FBQ2xCLFlBQUksU0FBUyxDQUFDLEVBQUUsT0FBTyxLQUFLLENBQUMsRUFBRSxPQUFPLEtBQUssRUFBRSxNQUFNLEVBQUUsT0FBTyxHQUFHO0FBQy9ELFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUFxQjtBQUMzQixZQUFNLE1BQU0sS0FBSztBQUNqQixpQkFBVyxLQUFLLEtBQUssT0FBTyxVQUFVO0FBQ3BDLGNBQU0sTUFBTSxLQUFLLGNBQWMsRUFBRSxZQUFZO0FBQzdDLFlBQUksQ0FBQyxJQUFLO0FBQ1YsY0FBTSxXQUFXLEVBQUUsTUFBTSxFQUFFO0FBQzNCLGNBQU0sUUFBUSxXQUFXLE1BQU0sSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLFdBQVcsT0FBTyxHQUFHO0FBQ3pFLGNBQU0sSUFBSSxJQUFJLElBQUksS0FBSyxXQUFXO0FBRWxDLFlBQUksS0FBSztBQUNULFlBQUksY0FBYztBQUNsQixZQUFJLE9BQU87QUFDWCxjQUFNLElBQUksSUFBSSxZQUFZLEVBQUUsSUFBSSxFQUFFLFFBQVE7QUFDMUMsY0FBTSxLQUFLLEtBQUssSUFBSSxJQUFJLE1BQU0sSUFBSSxLQUFLLElBQUksS0FBSyxRQUFRLElBQUksTUFBTSxJQUFJLElBQUksQ0FBQyxDQUFDO0FBQzVFLFlBQUksWUFBWTtBQUNoQixZQUFJLGNBQWMsRUFBRTtBQUNwQixZQUFJLFlBQVk7QUFDaEIsYUFBSyxVQUFVLEtBQUssS0FBSyxJQUFJLEtBQUssSUFBSSxJQUFJLEdBQUcsSUFBSSxFQUFFO0FBQ25ELFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUVYLFlBQUksWUFBWSxFQUFFO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLGVBQWU7QUFDbkIsWUFBSSxTQUFTLEVBQUUsTUFBTSxJQUFJLENBQUM7QUFDMUIsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxJQUVRLFVBQ04sS0FDQSxHQUNBLEdBQ0EsR0FDQSxHQUNBLEdBQ007QUFDTixVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sSUFBSSxHQUFHLENBQUM7QUFDbkIsVUFBSSxPQUFPLElBQUksSUFBSSxHQUFHLENBQUM7QUFDdkIsVUFBSSxpQkFBaUIsSUFBSSxHQUFHLEdBQUcsSUFBSSxHQUFHLElBQUksQ0FBQztBQUMzQyxVQUFJLE9BQU8sSUFBSSxHQUFHLElBQUksSUFBSSxDQUFDO0FBQzNCLFVBQUksaUJBQWlCLElBQUksR0FBRyxJQUFJLEdBQUcsSUFBSSxJQUFJLEdBQUcsSUFBSSxDQUFDO0FBQ25ELFVBQUksT0FBTyxJQUFJLEdBQUcsSUFBSSxDQUFDO0FBQ3ZCLFVBQUksaUJBQWlCLEdBQUcsSUFBSSxHQUFHLEdBQUcsSUFBSSxJQUFJLENBQUM7QUFDM0MsVUFBSSxPQUFPLEdBQUcsSUFBSSxDQUFDO0FBQ25CLFVBQUksaUJBQWlCLEdBQUcsR0FBRyxJQUFJLEdBQUcsQ0FBQztBQUNuQyxVQUFJLFVBQVU7QUFBQSxJQUNoQjtBQUFBLElBRU8sVUFBZ0I7QUFDckIsV0FBSyxPQUFPLG9CQUFvQixlQUFlLEtBQUssaUJBQWlCO0FBQUEsSUFDdkU7QUFBQSxFQUNGOzs7QUNqbkJPLE1BQU0sb0JBQU4sTUFBd0I7QUFBQSxJQUNyQjtBQUFBLElBQ0E7QUFBQSxJQUNBLGVBQWU7QUFBQSxJQUV2QixZQUFZLE1BQW1CLFFBQXlCO0FBQ3RELFdBQUssT0FBTztBQUNaLFdBQUssU0FBUztBQUNkLFdBQUssT0FBTyxHQUFHLGdCQUFnQixDQUFDLFVBQVUsS0FBSyxPQUFPLEtBQUssQ0FBQztBQUM1RCxXQUFLLE9BQU8sS0FBSyxPQUFPLEtBQUs7QUFBQSxJQUMvQjtBQUFBLElBRU8saUJBQXVCO0FBQzVCLFdBQUssZUFBZSxDQUFDLEtBQUs7QUFDMUIsaUJBQVcsVUFBVTtBQUNyQixXQUFLLE9BQU8sS0FBSyxPQUFPLEtBQUs7QUFBQSxJQUMvQjtBQUFBLElBRVEsT0FBTyxPQUE2QjtBQUMxQyxVQUFJLE1BQU0sV0FBVyxTQUFTO0FBQzVCLGFBQUssS0FBSyxZQUFZLEtBQUssZUFBZSxLQUFLLEtBQUssS0FBSyxlQUFlLEtBQUssdUJBQXVCLElBQUk7QUFDeEcsYUFBSyxnQkFBZ0I7QUFDckIsYUFBSyxtQkFBbUI7QUFDeEI7QUFBQSxNQUNGO0FBRUEsWUFBTSxXQUFXO0FBQUEsUUFDZixLQUFLLGdCQUNMLE1BQU0sb0JBQ04sTUFBTSxtQkFDTixNQUFNLFFBQVEsVUFDZCxNQUFNLFdBQVc7QUFBQSxNQUNuQjtBQUVBLFlBQU0sUUFBa0IsQ0FBQztBQUN6QixVQUFJLENBQUMsVUFBVTtBQUNiLGNBQU0sS0FBSyxLQUFLLGdCQUFnQixLQUFLLENBQUM7QUFDdEMsY0FBTSxLQUFLLEtBQUssb0JBQW9CLEtBQUssQ0FBQztBQUFBLE1BQzVDO0FBRUEsVUFBSSxLQUFLLGNBQWM7QUFDckIsY0FBTSxLQUFLLEtBQUssdUJBQXVCLENBQUM7QUFBQSxNQUMxQyxXQUFXLE1BQU0sa0JBQWtCO0FBQ2pDLGNBQU0sS0FBSyxLQUFLLHdCQUF3QixLQUFLLENBQUM7QUFBQSxNQUNoRCxXQUFXLE1BQU0saUJBQWlCO0FBQ2hDLGNBQU0sS0FBSyxLQUFLLHdCQUF3QixLQUFLLENBQUM7QUFBQSxNQUNoRCxXQUFXLE1BQU0sUUFBUSxRQUFRO0FBQy9CLGNBQU0sS0FBSyxLQUFLLHNCQUFzQixLQUFLLENBQUM7QUFBQSxNQUM5QyxXQUFXLE1BQU0sV0FBVyxZQUFZO0FBQ3RDLGNBQU0sS0FBSyxLQUFLLHVCQUF1QixLQUFLLENBQUM7QUFBQSxNQUMvQztBQUVBLFdBQUssS0FBSyxZQUFZLE1BQU0sS0FBSyxFQUFFO0FBQ25DLFdBQUssbUJBQW1CLEtBQUs7QUFDN0IsV0FBSyxtQkFBbUI7QUFBQSxJQUMxQjtBQUFBLElBRVEsZUFBZSxPQUErQjtBQUNwRCxZQUFNLFdBQVcsVUFBVTtBQUMzQixZQUFNLFVBQVUsVUFBVTtBQUMxQixZQUFNLE9BQU8sS0FBSyxPQUFPO0FBRXpCLGFBQU87QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSwyREFnQmdELE1BQU0sZUFBZSxjQUFjLGFBQWEsRUFBRTtBQUFBLDZDQUNoRSxTQUFTLEtBQUs7QUFBQSwyQ0FDaEIsU0FBUyxLQUFLO0FBQUEseUNBQ2hCLFNBQVMsT0FBTztBQUFBO0FBQUEsMkRBRUUsTUFBTSxlQUFlLFlBQVksYUFBYSxFQUFFO0FBQUEsNkNBQzlELFFBQVEsS0FBSztBQUFBLDJDQUNmLFFBQVEsS0FBSztBQUFBLHlDQUNmLFFBQVEsT0FBTztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxnQkFZeEMsV0FBVyxRQUFRLElBQUksZUFBZSxXQUFXO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSw0Q0FLckIsS0FBSyxTQUFTO0FBQUEsd0NBQ2xCLEtBQUssU0FBUztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQU1wRDtBQUFBLElBRVEsZ0JBQWdCLE9BQStCO0FBQ3JELFlBQU0sU0FBUyxLQUFLLElBQUksS0FBSyxLQUFLLE1BQU8sTUFBTSxhQUFhLE1BQU0sZ0JBQWlCLEdBQUcsQ0FBQztBQUN2RixZQUFNLFNBQVMsTUFBTTtBQUFBLFFBQUssRUFBRSxRQUFRLE1BQU0sTUFBTTtBQUFBLFFBQUcsQ0FBQyxHQUFHLE1BQ3JELHVCQUF1QixJQUFJLE1BQU0sS0FBSyxXQUFXLEVBQUU7QUFBQSxNQUNyRCxFQUFFLEtBQUssRUFBRTtBQUNULFlBQU0sYUFBYSxNQUFNLE9BQ3RCLElBQUksQ0FBQyxNQUFNLDJCQUEyQixFQUFFLFlBQVksV0FBVyxFQUFFLFlBQVksRUFBRSxJQUFJLFdBQVcsRUFDOUYsS0FBSyxFQUFFO0FBRVYsYUFBTztBQUFBO0FBQUE7QUFBQSw0Q0FHaUMsTUFBTSxJQUFJLFVBQU8sTUFBTSxPQUFPO0FBQUE7QUFBQTtBQUFBO0FBQUEsa0dBSXdCLE1BQU0sRUFBRSxJQUFJLE1BQU0sS0FBSztBQUFBLHlDQUNoRixNQUFNO0FBQUE7QUFBQTtBQUFBO0FBQUEsOEZBSStDLE1BQU0sUUFBUTtBQUFBLG1HQUNULE1BQU0sUUFBUTtBQUFBO0FBQUE7QUFBQTtBQUFBLGdHQUlqQixNQUFNLFVBQVUsSUFBSSxNQUFNLGFBQWE7QUFBQSxxR0FDbEMsTUFBTTtBQUFBO0FBQUE7QUFBQTtBQUFBLDZGQUlkLE1BQU0sWUFBWSxJQUFJLE1BQU0sT0FBTyxNQUFNO0FBQUEsOENBQ3hGLFVBQVU7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLDRGQVFvQyxXQUFXLFFBQVEsSUFBSSxXQUFXLE9BQU87QUFBQTtBQUFBO0FBQUE7QUFBQSxJQUluSTtBQUFBLElBRVEsc0JBQXNCLE9BQStCO0FBQzNELFlBQU0sT0FBTyxlQUFlLEtBQUssQ0FBQyxNQUFNLEVBQUUsU0FBUyxNQUFNLFlBQVk7QUFDckUsVUFBSSxDQUFDLEtBQU0sUUFBTztBQUNsQixZQUFNLG9CQUFvQixNQUFNLGlCQUFpQjtBQUVqRCxhQUFPO0FBQUE7QUFBQTtBQUFBLDRDQUdpQyxLQUFLLEtBQUs7QUFBQSxxQ0FDakIsS0FBSyxJQUFJO0FBQUE7QUFBQTtBQUFBLFlBSWxDLENBQUMsb0JBQ0csdUVBQXVFLE1BQU0saUJBQWlCLElBQUksWUFBWSxNQUFNLGNBQ3BILEVBQ047QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBS1I7QUFBQSxJQUVRLG9CQUFvQixPQUErQjtBQUN6RCxZQUFNLE9BQU8sS0FBSyxPQUFPLHVCQUF1QjtBQUNoRCxZQUFNLFVBQVUsTUFBTSxjQUFjLE1BQU07QUFDMUMsWUFBTSxpQkFBaUIsTUFBTSxnQkFBZ0I7QUFFN0MsWUFBTSxZQUFZLE1BQU0sS0FDckIsSUFBSSxDQUFDLFNBQVM7QUFDYixjQUFNLFdBQ0osS0FBSyxrQkFDTCxNQUFNLEtBQUssS0FBSyxRQUNoQixRQUFRLE1BQU0sZUFBZSxLQUM3QixNQUFNLFFBQVE7QUFDaEIsY0FBTSxVQUFVLEtBQUssTUFBTSxLQUFLLGFBQWEsSUFBSTtBQUNqRCxjQUFNLFlBQVksTUFBTSxpQkFBaUIsS0FBSyxDQUFDLFdBQVcsdUJBQXVCO0FBRWpGLGVBQU87QUFBQSx1REFDd0MsU0FBUyxvQkFBb0IsS0FBSyxRQUFRLG1CQUFtQixLQUFLLFVBQVUsS0FBSyxXQUFXLGFBQWEsRUFBRTtBQUFBO0FBQUEsNENBRXRILEtBQUssSUFBSTtBQUFBO0FBQUEsNkNBRVIsS0FBSyxRQUFRO0FBQUEseUNBQ2pCLEtBQUssS0FBSztBQUFBO0FBQUEsd0NBRVgsS0FBSyxpQkFBaUIsU0FBUyxHQUFHLEtBQUssSUFBSSxLQUFLO0FBQUE7QUFBQTtBQUFBLCtDQUd6QyxPQUFPO0FBQUEsK0NBQ1AsS0FBSyxRQUFRO0FBQUEsZ0JBQzVDLEtBQUssZUFBZSxzREFBc0QsRUFBRTtBQUFBO0FBQUEsNEVBRWhCLEtBQUssYUFBYTtBQUFBO0FBQUE7QUFBQSxNQUd4RixDQUFDLEVBQ0EsS0FBSyxFQUFFO0FBRVYsYUFBTztBQUFBO0FBQUEscURBRTBDLE1BQU0sT0FBTztBQUFBO0FBQUE7QUFBQSxjQUdwRCxTQUFTO0FBQUE7QUFBQTtBQUFBLGtFQUcyQyxVQUFVLHlCQUF5QixFQUFFLEtBQUssQ0FBQyxXQUFXLE1BQU0sa0JBQWtCLGFBQWEsRUFBRTtBQUFBLGdCQUMvSSxVQUFVLHNCQUFzQixTQUFTLE1BQU0sVUFBVSxJQUFJLE1BQU0sYUFBYSxHQUFHO0FBQUE7QUFBQSxxRkFFZCxNQUFNLG1CQUFtQixNQUFNLFFBQVEsU0FBUyxhQUFhLEVBQUU7QUFBQSxnQkFDcEksaUJBQWlCLDBCQUFxQix3QkFBbUI7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFNdkU7QUFBQSxJQUVRLHdCQUF3QixPQUErQjtBQUM3RCxZQUFNLE1BQU0sTUFBTTtBQUNsQixVQUFJLENBQUMsSUFBSyxRQUFPO0FBQ2pCLGFBQU87QUFBQTtBQUFBO0FBQUE7QUFBQSwyQ0FJZ0MsSUFBSSxJQUFJO0FBQUE7QUFBQSxpREFFRixJQUFJLE1BQU07QUFBQSx3Q0FDbkIsSUFBSSxLQUFLO0FBQUE7QUFBQTtBQUFBLGtDQUdmLElBQUksSUFBSTtBQUFBO0FBQUE7QUFBQSxjQUc1QixJQUFJLG1CQUFtQjtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFRbkM7QUFBQSxJQUVRLHdCQUF3QixPQUErQjtBQUM3RCxZQUFNLEtBQUssTUFBTTtBQUNqQixVQUFJLENBQUMsR0FBSSxRQUFPO0FBQ2hCLFlBQU0sY0FBYyxHQUFHLFFBQ3BCLElBQUksQ0FBQyxPQUFPO0FBQ1gsY0FBTSxhQUFhLE1BQU0sS0FBSyxHQUFHO0FBQ2pDLGVBQU87QUFBQSw0RUFDNkQsR0FBRyxFQUFFLEtBQUssYUFBYSxhQUFhLEVBQUU7QUFBQTtBQUFBLDJDQUV2RSxHQUFHLEtBQUs7QUFBQSx3Q0FDWCxHQUFHLFNBQVMsSUFBSSxTQUFTLEdBQUcsR0FBRyxJQUFJLEtBQUs7QUFBQTtBQUFBLHVDQUV6QyxHQUFHLFdBQVc7QUFBQTtBQUFBO0FBQUEsTUFHL0MsQ0FBQyxFQUNBLEtBQUssRUFBRTtBQUVWLGFBQU87QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsMENBTStCLEdBQUcsSUFBSSxjQUFXLE1BQU0sSUFBSSxLQUFLLE1BQU0sT0FBTztBQUFBLHdDQUNoRCxHQUFHLEtBQUs7QUFBQTtBQUFBO0FBQUEsa0NBR2QsR0FBRyxXQUFXO0FBQUE7QUFBQTtBQUFBLGNBR2xDLEdBQUcsb0JBQW9CO0FBQUE7QUFBQTtBQUFBLGNBR3ZCLFdBQVc7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBS3ZCO0FBQUEsSUFFUSxzQkFBc0IsT0FBK0I7QUFDM0QsWUFBTSxJQUFJLE1BQU07QUFDaEIsWUFBTSxXQUFXLFVBQVUsTUFBTSxVQUFVO0FBQzNDLFlBQU0sWUFBWSxFQUFFLE1BQ2pCO0FBQUEsUUFDQyxDQUFDLE1BQU07QUFBQSxxQ0FDc0IsRUFBRSxJQUFJO0FBQUEsd0NBQ0gsRUFBRSxJQUFJO0FBQUEsd0NBQ04sRUFBRSxTQUFTLFlBQVksU0FBUyxFQUFFLEtBQUssWUFBWSxDQUFDO0FBQUE7QUFBQTtBQUFBLE1BR3RGLEVBQ0MsS0FBSyxFQUFFO0FBRVYsWUFBTSxjQUNKLEVBQUUsVUFBVSxjQUNSO0FBQUE7QUFBQSxxREFFMkMsU0FBUyxRQUFRO0FBQUE7QUFBQTtBQUFBO0FBQUEsY0FJeEQsa0JBQWtCLElBQUksQ0FBQyxNQUFNO0FBQzdCLGNBQU0sU0FBUyxRQUFRLEVBQUUsbUJBQW1CLE1BQU0sZUFBZSxFQUFFLGVBQWU7QUFDbEYsZUFBTztBQUFBLDJFQUNzRCxFQUFFLEVBQUUsS0FBSyxTQUFTLGFBQWEsRUFBRTtBQUFBO0FBQUEsaURBRTNELEVBQUUsS0FBSztBQUFBLDhDQUNWLFNBQVMsU0FBUyxFQUFFLGVBQWUsYUFBYSxtQkFBbUI7QUFBQTtBQUFBLDZDQUVwRSxFQUFFLFdBQVc7QUFBQTtBQUFBO0FBQUEsTUFHOUMsQ0FBQyxFQUFFLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQSxZQUdiO0FBQUE7QUFBQSxtQ0FFeUIsRUFBRSxJQUFJLGVBQVUsSUFBSSxFQUFFLElBQUk7QUFBQSxjQUUvQyxFQUFFLFNBQ0UsbUdBQ0Esd0hBQ047QUFBQTtBQUFBO0FBQUEsdUVBRzJELEVBQUUsU0FBUyxlQUFlLGFBQWE7QUFBQSxnQkFDOUYsRUFBRSxTQUFTLGtDQUFrQyxvQkFBb0I7QUFBQTtBQUFBO0FBQUE7QUFLN0UsYUFBTztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLHdDQU82QixTQUFTLFFBQVE7QUFBQTtBQUFBO0FBQUEsc0NBR25CLFNBQVM7QUFBQSxZQUNuQyxXQUFXO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFJckI7QUFBQSxJQUVRLHVCQUF1QixPQUErQjtBQUM1RCxZQUFNLFdBQVcsVUFBVSxNQUFNLFVBQVU7QUFDM0MsYUFBTztBQUFBO0FBQUE7QUFBQTtBQUFBLDJDQUlnQyxNQUFNLFVBQVUsb0NBQW9DLG1DQUFtQztBQUFBO0FBQUEseUNBRXpGLE1BQU0sVUFBVSxXQUFXLEVBQUU7QUFBQSxrQkFDcEQsTUFBTSxVQUFVLHdDQUFxQyx1Q0FBb0M7QUFBQTtBQUFBLHdDQUVuRSxNQUFNLFVBQVUsNEJBQTRCLHFCQUFxQjtBQUFBO0FBQUE7QUFBQSxrQ0FHdkUsTUFBTSxTQUFTO0FBQUE7QUFBQTtBQUFBLHlDQUdSLE1BQU0sVUFBVTtBQUFBO0FBQUE7QUFBQTtBQUFBLHlDQUloQixNQUFNLFlBQVksSUFBSSxNQUFNLE9BQU8sTUFBTTtBQUFBO0FBQUE7QUFBQTtBQUFBLHlDQUl6QyxNQUFNLEtBQUs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsY0FNdEMsU0FBUyxnQkFBZ0I7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFTckM7QUFBQSxJQUVRLHlCQUFpQztBQUN2QyxZQUFNLFFBQVEsaUJBQWlCO0FBQUEsUUFDN0IsQ0FBQyxVQUFVO0FBQUE7QUFBQSxzQ0FFcUIsTUFBTSxJQUFJLDhCQUE4QixNQUFNLFFBQVE7QUFBQSxvQ0FDeEQsTUFBTSxVQUFVO0FBQUEsd0NBQ1osTUFBTSxPQUFPO0FBQUE7QUFBQTtBQUFBLE1BR2pELEVBQUUsS0FBSyxFQUFFO0FBRVQsYUFBTztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLHVDQVU0QixLQUFLO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFPMUM7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixXQUFLLEtBQUssaUJBQW9DLGtCQUFrQixFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQ2pGLFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxnQkFBTSxLQUFLLElBQUksUUFBUTtBQUN2QixjQUFJLEdBQUksTUFBSyxPQUFPLGVBQWUsRUFBRTtBQUFBLFFBQ3ZDLENBQUM7QUFBQSxNQUNILENBQUM7QUFFRCxXQUFLLEtBQUssY0FBYyxpQkFBaUIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzFFLGFBQUssT0FBTyxpQkFBaUI7QUFBQSxNQUMvQixDQUFDO0FBRUQsV0FBSyxLQUFLLGNBQWMscUJBQXFCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUM5RSxhQUFLLGVBQWU7QUFBQSxNQUN0QixDQUFDO0FBRUQsV0FBSyxLQUFLLGNBQWMsaUJBQWlCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUMxRSxtQkFBVyxXQUFXO0FBQ3RCLGFBQUssT0FBTyxLQUFLLE9BQU8sS0FBSztBQUFBLE1BQy9CLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxtQkFBbUIsT0FBNkI7QUFDdEQsV0FBSyxLQUFLLGNBQWMsZUFBZSxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDeEUsYUFBSyxlQUFlO0FBQUEsTUFDdEIsQ0FBQztBQUVELFdBQUssS0FBSyxjQUFjLGVBQWUsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ3hFLGFBQUssT0FBTyxnQkFBZ0I7QUFBQSxNQUM5QixDQUFDO0FBRUQsV0FBSyxLQUFLLGNBQWMsV0FBVyxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDcEUsbUJBQVcsV0FBVztBQUN0QixhQUFLLE9BQU8sS0FBSyxPQUFPLEtBQUs7QUFBQSxNQUMvQixDQUFDO0FBRUQsV0FBSyxLQUFLLGNBQWMsZUFBZSxHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDeEUsYUFBSyxPQUFPLGdCQUFnQjtBQUFBLE1BQzlCLENBQUM7QUFFRCxXQUFLLEtBQUssY0FBYyxlQUFlLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUN4RSxhQUFLLE9BQU8sYUFBYTtBQUFBLE1BQzNCLENBQUM7QUFFRCxXQUFLLEtBQUssaUJBQW9DLGdCQUFnQixFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQy9FLFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxnQkFBTSxLQUFLLElBQUksUUFBUTtBQUN2QixjQUFJLEdBQUksTUFBSyxPQUFPLFNBQVMsRUFBRTtBQUFBLFFBQ2pDLENBQUM7QUFBQSxNQUNILENBQUM7QUFFRCxXQUFLLEtBQUssY0FBYyxzQkFBc0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQy9FLGFBQUssT0FBTyxlQUFlO0FBQUEsTUFDN0IsQ0FBQztBQUVELFdBQUssS0FBSyxjQUFjLGdCQUFnQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDekUsYUFBSyxPQUFPLHVCQUF1QjtBQUFBLE1BQ3JDLENBQUM7QUFFRCxXQUFLLEtBQUssY0FBYyx3QkFBd0IsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2pGLGFBQUssT0FBTyxpQkFBaUI7QUFBQSxNQUMvQixDQUFDO0FBRUQsV0FBSyxLQUFLLGlCQUFvQyx5QkFBeUIsRUFBRSxRQUFRLENBQUMsUUFBUTtBQUN4RixZQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZ0JBQU0sS0FBSyxJQUFJLFFBQVE7QUFDdkIsY0FBSSxHQUFJLE1BQUssT0FBTyxpQkFBaUIsRUFBRTtBQUFBLFFBQ3pDLENBQUM7QUFBQSxNQUNILENBQUM7QUFFRCxXQUFLLEtBQUssaUJBQW9DLGtCQUFrQixFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQ2pGLFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxnQkFBTSxLQUFLLElBQUksUUFBUTtBQUN2QixjQUFJLEdBQUksTUFBSyxPQUFPLGdCQUFnQixFQUFFO0FBQUEsUUFDeEMsQ0FBQztBQUFBLE1BQ0gsQ0FBQztBQUVELFdBQUssS0FBSyxjQUFjLHFCQUFxQixHQUFHLGlCQUFpQixTQUFTLE1BQU07QUFDOUUsYUFBSyxPQUFPLGdCQUFnQjtBQUFBLE1BQzlCLENBQUM7QUFFRCxXQUFLLEtBQUssY0FBYyxpQkFBaUIsR0FBRyxpQkFBaUIsU0FBUyxNQUFNO0FBQzFFLGFBQUssT0FBTyxpQkFBaUIsTUFBTSxZQUFZLEtBQUs7QUFBQSxNQUN0RCxDQUFDO0FBRUQsV0FBSyxLQUFLLGNBQWMsZ0JBQWdCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUN6RSxhQUFLLE9BQU8sY0FBYztBQUFBLE1BQzVCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxxQkFBMkI7QUFDakMsV0FBSyxLQUFLLGNBQWMscUJBQXFCLEdBQUcsaUJBQWlCLFNBQVMsTUFBTTtBQUM5RSxhQUFLLGVBQWU7QUFDcEIsbUJBQVcsVUFBVTtBQUNyQixhQUFLLE9BQU8sS0FBSyxPQUFPLEtBQUs7QUFBQSxNQUMvQixDQUFDO0FBQUEsSUFDSDtBQUFBLEVBQ0Y7OztBQzloQkEsaUJBQWUsT0FBc0I7QUFFbkMsUUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE9BQU87QUFDMUMsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsVUFBTSxTQUFTLFNBQVMsZUFBZSxpQkFBaUI7QUFDeEQsVUFBTSxTQUFTLFNBQVMsZUFBZSxTQUFTO0FBQ2hELFFBQUksQ0FBQyxVQUFVLENBQUMsUUFBUTtBQUN0QixZQUFNLElBQUksTUFBTSxvREFBb0Q7QUFBQSxJQUN0RTtBQUVBLFVBQU0sU0FBUyxJQUFJLGdCQUFnQjtBQUNuQyxVQUFNLFdBQVcsSUFBSSx1QkFBdUIsUUFBUSxNQUFNO0FBQzFELFVBQU0sS0FBSyxJQUFJLGtCQUFrQixRQUFRLE1BQU07QUFHL0MsVUFBTSxXQUFXLE1BQVk7QUFDM0IsZUFBUyxPQUFPO0FBQUEsSUFDbEI7QUFDQSxXQUFPLGlCQUFpQixVQUFVLFFBQVE7QUFHMUMsV0FBTyxpQkFBaUIsV0FBVyxDQUFDLE1BQU07QUFDeEMsVUFBSSxFQUFFLE9BQVE7QUFDZCxZQUFNLE1BQU0sRUFBRSxJQUFJLFlBQVk7QUFDOUIsWUFBTSxLQUFLLE9BQU87QUFFbEIsVUFBSSxRQUFRLEtBQUs7QUFDZixtQkFBVyxXQUFXO0FBQ3RCLGVBQU8sS0FBSyxnQkFBZ0IsT0FBTyxLQUFLO0FBQ3hDO0FBQUEsTUFDRjtBQUNBLFVBQUksUUFBUSxLQUFLO0FBQ2YsV0FBRyxlQUFlO0FBQ2xCO0FBQUEsTUFDRjtBQUVBLFVBQUksR0FBRyxXQUFXLFlBQVksUUFBUSxXQUFXLFFBQVEsTUFBTTtBQUM3RCxVQUFFLGVBQWU7QUFDakIsZUFBTyxpQkFBaUI7QUFDeEI7QUFBQSxNQUNGO0FBRUEsVUFBSSxHQUFHLFdBQVcsV0FBVztBQUMzQixZQUFJLEdBQUcscUJBQXFCLFFBQVEsV0FBVyxRQUFRLE9BQU8sUUFBUSxXQUFXO0FBQy9FLFlBQUUsZUFBZTtBQUNqQixpQkFBTyxpQkFBaUI7QUFDeEI7QUFBQSxRQUNGO0FBRUEsWUFBSSxHQUFHLGlCQUFpQjtBQUN0QixjQUFJLFFBQVEsT0FBTyxRQUFRLFdBQVcsUUFBUSxLQUFLO0FBQ2pELGNBQUUsZUFBZTtBQUNqQixrQkFBTSxrQkFDSixHQUFHLGdCQUFnQixRQUFRLEtBQUssQ0FBQyxNQUFNLEdBQUcsTUFBTSxFQUFFLElBQUksS0FDdEQsR0FBRyxnQkFBZ0IsUUFBUSxHQUFHLGdCQUFnQixRQUFRLFNBQVMsQ0FBQztBQUNsRSxnQkFBSSxnQkFBaUIsUUFBTyxpQkFBaUIsZ0JBQWdCLEVBQUU7QUFBQSxVQUNqRSxXQUFXLFFBQVEsT0FBTyxHQUFHLGdCQUFnQixRQUFRLENBQUMsR0FBRztBQUN2RCxtQkFBTyxpQkFBaUIsR0FBRyxnQkFBZ0IsUUFBUSxDQUFDLEVBQUUsRUFBRTtBQUFBLFVBQzFEO0FBQ0E7QUFBQSxRQUNGO0FBRUEsWUFBSSxDQUFDLEdBQUcsUUFBUSxRQUFRO0FBQ3RCLGNBQUksUUFBUSxPQUFPLFFBQVEsT0FBTyxRQUFRLEtBQUs7QUFDN0Msa0JBQU0sT0FBTyxHQUFHLEtBQUssT0FBTyxHQUFHLElBQUksQ0FBQztBQUNwQyxnQkFBSSxLQUFNLFFBQU8sU0FBUyxLQUFLLFVBQVU7QUFBQSxVQUMzQyxXQUFXLFFBQVEsZ0JBQWdCLFFBQVEsS0FBSztBQUM5QyxrQkFBTSxNQUFNLEdBQUcsMEJBQTBCLEdBQUc7QUFDNUMsbUJBQU8sZUFBZSxLQUFLLElBQUksSUFBSSxNQUFNLENBQUMsQ0FBQztBQUFBLFVBQzdDLFdBQVcsUUFBUSxlQUFlLFFBQVEsS0FBSztBQUM3QyxrQkFBTSxNQUFNLEdBQUcsMEJBQTBCLEdBQUc7QUFDNUMsbUJBQU8sZUFBZSxLQUFLLElBQUksR0FBRyxNQUFNLENBQUMsQ0FBQztBQUFBLFVBQzVDLFdBQVcsUUFBUSxXQUFXLFFBQVEsS0FBSztBQUN6QyxjQUFFLGVBQWU7QUFDakIsa0JBQU0sYUFBYSxHQUFHLEtBQUssS0FBSyxDQUFDLE1BQU0sQ0FBQyxFQUFFLGtCQUFrQixHQUFHLE1BQU0sRUFBRSxJQUFJO0FBQzNFLGdCQUFJLFlBQVk7QUFDZCxxQkFBTyxTQUFTLFdBQVcsVUFBVTtBQUFBLFlBQ3ZDLE9BQU87QUFDTCxxQkFBTyxlQUFlO0FBQUEsWUFDeEI7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGLENBQUM7QUFHRCxVQUFNLGtCQUFrQixNQUFZO0FBQ2xDLFlBQU0sSUFBSSxPQUFPO0FBQ2pCLFVBQUksQ0FBQyxPQUFPLEtBQU07QUFDbEIsYUFBTyxLQUFLLE1BQU0sU0FBUyxFQUFFO0FBQzdCLGFBQU8sS0FBSyxNQUFNLFFBQVEsRUFBRTtBQUM1QixhQUFPLEtBQUssTUFBTSxRQUFRLEVBQUU7QUFDNUIsYUFBTyxLQUFLLE1BQU0sU0FBUztBQUFBLFFBQ3pCLE1BQU0sRUFBRTtBQUFBLFFBQ1IsU0FBUyxFQUFFO0FBQUEsUUFDWCxJQUFJLEVBQUU7QUFBQSxRQUNOLFVBQVUsRUFBRTtBQUFBLFFBQ1osWUFBWSxFQUFFO0FBQUEsUUFDZCxTQUFTLEVBQUU7QUFBQSxNQUNiO0FBQUEsSUFDRjtBQUVBLFFBQUksU0FBUztBQUNiLFdBQU8sT0FBTztBQUFBLE1BQ1osT0FBTztBQUFBLFFBQ0wsUUFBUSxPQUFPLE1BQU07QUFBQSxRQUNyQixPQUFPLE9BQU8sTUFBTTtBQUFBLFFBQ3BCLE9BQU8sT0FBTyxNQUFNO0FBQUEsUUFDcEIsUUFBUTtBQUFBLFVBQ04sTUFBTSxPQUFPLE1BQU07QUFBQSxVQUNuQixTQUFTLE9BQU8sTUFBTTtBQUFBLFVBQ3RCLElBQUksT0FBTyxNQUFNO0FBQUEsVUFDakIsVUFBVSxPQUFPLE1BQU07QUFBQSxVQUN2QixZQUFZLE9BQU8sTUFBTTtBQUFBLFVBQ3pCLFNBQVMsT0FBTyxNQUFNO0FBQUEsUUFDeEI7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQXVCO0FBQ3pCLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGlCQUFPLEtBQUssRUFBRTtBQUNkLG1CQUFTLE9BQU8sRUFBRTtBQUFBLFFBQ3BCO0FBQ0EsaUJBQVMsT0FBTztBQUNoQix3QkFBZ0I7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsUUFBYztBQUNaLGlCQUFTO0FBQ1QsZUFBTyxVQUFVLElBQUk7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsU0FBZTtBQUNiLGlCQUFTO0FBQ1QsZUFBTyxVQUFVLEtBQUs7QUFBQSxNQUN4QjtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBRUEsV0FBTyxHQUFHLGdCQUFnQixlQUFlO0FBQ3pDLG9CQUFnQjtBQUdoQixRQUFJLFdBQVcsWUFBWSxJQUFJO0FBQy9CLFVBQU0sT0FBTyxDQUFDLFFBQXNCO0FBQ2xDLFlBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksSUFBSSxNQUFNLFlBQVksR0FBSSxDQUFDO0FBQzdELGlCQUFXO0FBQ1gsVUFBSSxDQUFDLFFBQVE7QUFDWCxlQUFPLEtBQUssRUFBRTtBQUNkLGlCQUFTLE9BQU8sRUFBRTtBQUFBLE1BQ3BCO0FBQ0EsZUFBUyxPQUFPO0FBQ2hCLDRCQUFzQixJQUFJO0FBQUEsSUFDNUI7QUFDQSwwQkFBc0IsSUFBSTtBQUFBLEVBQzVCO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiRXZlbnRFbWl0dGVyIl0KfQo=
