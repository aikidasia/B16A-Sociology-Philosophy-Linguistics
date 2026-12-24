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

  // ../tmp/pf-build-phaser-shim-ABkqCv/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-ABkqCv/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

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
  var LabAudio = class {
    manager;
    loaded = false;
    currentBgm = null;
    desiredBgm = "bgm_lab";
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "flip_the_crowd_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm_lab: "assets/audio/bgm_lab.mp3",
          bgm_rhythm: "assets/audio/bgm_rhythm.mp3",
          sfx_click: "assets/audio/sfx_click.wav",
          sfx_popup: "assets/audio/sfx_popup.wav",
          sfx_place: "assets/audio/sfx_place.wav",
          sfx_panic: "assets/audio/sfx_panic.wav",
          sfx_flip: "assets/audio/sfx_flip.wav",
          sfx_assign: "assets/audio/sfx_assign.wav",
          sfx_beat_hit: "assets/audio/sfx_beat_hit.wav",
          sfx_beat_miss: "assets/audio/sfx_beat_miss.wav",
          sfx_win: "assets/audio/sfx_win.wav"
        });
      } catch {
      }
    }
    unlockAndStart() {
      try {
        this.manager.unlock();
        this.playBgm(this.desiredBgm);
      } catch {
      }
    }
    playBgm(key) {
      this.desiredBgm = key;
      if (!this.manager.context) return;
      if (this.currentBgm === key) return;
      this.currentBgm = key;
      try {
        this.manager.playBgm(key, { loop: true, fadeMs: 350 });
      } catch {
      }
    }
    playSfx(key, rate = 1) {
      if (!this.manager.context) return;
      try {
        this.manager.playSfx(key, { rate, jitter: 0.03 });
      } catch {
      }
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/data/concepts.ts
  var CONCEPTS = {
    conformity: {
      id: "conformity",
      badge: "Psych Concept 1 \u2022 Asch Effect",
      title: "Conformity Pressure",
      plainDefinition: "In Solomon Asch\u2019s classic line test, people often agreed with an obviously wrong answer just to fit in with the crowd. Social pressure nudges us to doubt our own eyes when everyone else agrees.",
      realWorldSkill: "Notice when you are agreeing just to avoid feeling awkward. Trust the evidence in front of you\u2014and remember that just ONE honest ally cuts conformity dramatically!"
    },
    dissenter: {
      id: "dissenter",
      badge: "Lab Action \u2022 Ally Power",
      title: "The Independent Dissenter",
      plainDefinition: "Research shows that when even one person speaks up calmly and honestly, the spell of unanimity shatters. Suddenly the majority pauses, double-checks the facts, and hesitant voices feel safe to speak.",
      realWorldSkill: "You don\u2019t need a whole crowd to change a room. Being the first polite, fact-based voice gives everyone else permission to be honest too."
    },
    groupthink: {
      id: "groupthink",
      badge: "Psych Concept 2 \u2022 Boardrooms",
      title: "Groupthink",
      plainDefinition: "Groupthink happens when a team cares more about quick agreement and harmony than checking facts. Warning signs get brushed aside until someone challenges the room with clear evidence.",
      realWorldSkill: "In school projects, clubs, or meetings, appoint a friendly \u201Cfact-checker\u201D whose job is to ask \u201CWhat could go wrong?\u201D before the group votes."
    },
    bystander_effect: {
      id: "bystander_effect",
      badge: "Psych Concept 3 \u2022 Emergencies",
      title: "Bystander Effect & Diffusion of Responsibility",
      plainDefinition: "When an emergency happens in a big crowd, everyone assumes someone else will step up\u2014so responsibility spreads out (diffuses) and nobody acts at all.",
      realWorldSkill: "Never yell \u201CSomeone call 911!\u201D Instead, point to ONE specific person, make eye contact, and give them one clear job: \u201CYou in the teal jacket\u2014call 911 now!\u201D"
    },
    rhythm_sync: {
      id: "rhythm_sync",
      badge: "Lab Action \u2022 Teamwork",
      title: "Synchronized Emergency Response",
      plainDefinition: "Once specific roles are assigned, coordinated timing keeps everyone moving together instead of freezing up. Hit each beat cue to keep the rescue team in sync!",
      realWorldSkill: "Stay steady and keep communicating. If someone hesitates or loses focus, a clear cue brings the whole team right back into action."
    }
  };

  // src/ui/HudOverlay.ts
  var HudOverlay = class {
    root;
    cb;
    hudTopEl;
    kickerEl;
    stageNameEl;
    scoreValEl;
    muteBtnEl;
    glossaryBtnEl;
    objectiveEl;
    hudBottomEl;
    // Boardroom meter
    boardroomMeterEl;
    tokensLabelEl;
    pressurePctEl;
    pressureFillEl;
    // Plaza role bar
    roleBarEl;
    // Rhythm panel
    rhythmPanelEl;
    rhythmStatusEl;
    rhythmComboEl;
    rhythmNotesEl;
    rhythmProgressTextEl;
    rhythmProgressFillEl;
    rhythmTapBtnEl;
    // Modals
    titleModalEl;
    conceptModalEl;
    glossaryModalEl;
    resultModalEl;
    isCoarsePointer = false;
    constructor(root, callbacks) {
      this.root = root;
      this.cb = callbacks;
      this.isCoarsePointer = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches === true;
      this.buildDom();
    }
    buildDom() {
      this.root.innerHTML = `
      <div class="hud-top-stack">
        <div class="hud-top hidden" id="hud-top">
          <div class="hud-pill">
            <div class="hud-title-group">
              <span class="hud-kicker" id="hud-kicker">LAB 1 OF 4</span>
              <span class="hud-stage-name" id="hud-stage-name">The Line-Length Vote</span>
            </div>
          </div>
          <div class="hud-stats">
            <div class="stat-badge">
              <span class="stat-label">Score</span>
              <span class="stat-val" id="hud-score">0</span>
            </div>
            <button class="icon-btn" id="btn-glossary" type="button" aria-label="Lab Glossary">Glossary</button>
            <button class="icon-btn" id="btn-mute" type="button" aria-label="Toggle Audio">SFX: ON</button>
          </div>
        </div>

        <div class="objective-banner hidden" id="objective-banner"></div>
      </div>

      <div class="hud-bottom" id="hud-bottom">
        <div class="meter-card hidden" id="boardroom-meter">
          <div class="meter-header">
            <span id="tokens-label">Dissenters Ready: 1</span>
            <span id="pressure-pct">Peer Pressure: 0%</span>
          </div>
          <div class="meter-track">
            <div class="meter-fill" id="pressure-fill" style="width: 0%; background: #e5534b;"></div>
          </div>
        </div>

        <div class="role-bar hidden" id="role-bar"></div>

        <div class="rhythm-panel hidden" id="rhythm-panel">
          <div class="rhythm-top">
            <span class="rhythm-status-pill synced" id="rhythm-status">CROWD SYNCED</span>
            <span id="rhythm-combo">Combo: 0</span>
          </div>
          <div class="rhythm-lane">
            <div class="rhythm-zone"></div>
            <div class="rhythm-notes-layer" id="rhythm-notes"></div>
          </div>
          <div class="rhythm-actions">
            <button class="rhythm-tap-btn" id="btn-rhythm-tap" type="button">
              ${this.isCoarsePointer ? "TAP BEAT!" : "SYNC BEAT (SPACE)"}
            </button>
            <div class="rhythm-progress-wrap">
              <div class="meter-header" style="color: #fcf8ef; margin-bottom: 2px;">
                <span>Rescue Sync</span>
                <span id="rhythm-progress-text">0 / 8</span>
              </div>
              <div class="meter-track" style="background: rgba(255,255,255,0.18); border-color: #fff;">
                <div class="meter-fill" id="rhythm-progress-fill" style="width: 0%; background: #1c9c8c;"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Title Overlay over live world -->
      <div class="modal-backdrop" id="modal-title">
        <div class="modal-card title-card">
          <span class="tag-pill">Social Psychology Lab</span>
          <h1 class="modal-title">FLIP THE CROWD</h1>
          <p class="modal-subtitle">
            Step in as a social-psychology facilitator! Break boardroom <strong>Groupthink</strong> with one brave dissenter, and defeat the <strong>Bystander Effect</strong> in a crowded civic plaza.
          </p>
          <div class="concept-box" style="text-align: left;">
            <strong>How to Play:</strong><br/>
            \u2022 <strong>Boardrooms:</strong> Click open seats to place an Independent Dissenter and flip peer pressure.<br/>
            \u2022 <strong>Civic Plazas:</strong> Assign specific emergency roles, then hit the rhythm beat to coordinate the rescue!
          </div>
          <div class="btn-row">
            <button class="primary-btn" id="btn-start-game" type="button">Start Interactive Lab</button>
          </div>
        </div>
      </div>

      <!-- Concept Pop-up Modal -->
      <div class="modal-backdrop hidden" id="modal-concept">
        <div class="modal-card" id="concept-card-inner"></div>
      </div>

      <!-- Glossary Modal -->
      <div class="modal-backdrop hidden" id="modal-glossary">
        <div class="modal-card">
          <span class="tag-pill">Field Notebook</span>
          <h2 class="modal-title" style="font-size: 26px;">Social Psychology Glossary</h2>
          <div class="glossary-list" id="glossary-list"></div>
          <div class="btn-row">
            <button class="primary-btn" id="btn-close-glossary" type="button">Back to Lab</button>
          </div>
        </div>
      </div>

      <!-- Scenario Complete / Retry / Victory Modal -->
      <div class="modal-backdrop hidden" id="modal-result">
        <div class="modal-card" id="result-card-inner"></div>
      </div>
    `;
      this.hudTopEl = this.q("#hud-top");
      this.kickerEl = this.q("#hud-kicker");
      this.stageNameEl = this.q("#hud-stage-name");
      this.scoreValEl = this.q("#hud-score");
      this.muteBtnEl = this.q("#btn-mute");
      this.glossaryBtnEl = this.q("#btn-glossary");
      this.objectiveEl = this.q("#objective-banner");
      this.hudBottomEl = this.q("#hud-bottom");
      this.boardroomMeterEl = this.q("#boardroom-meter");
      this.tokensLabelEl = this.q("#tokens-label");
      this.pressurePctEl = this.q("#pressure-pct");
      this.pressureFillEl = this.q("#pressure-fill");
      this.roleBarEl = this.q("#role-bar");
      this.rhythmPanelEl = this.q("#rhythm-panel");
      this.rhythmStatusEl = this.q("#rhythm-status");
      this.rhythmComboEl = this.q("#rhythm-combo");
      this.rhythmNotesEl = this.q("#rhythm-notes");
      this.rhythmProgressTextEl = this.q("#rhythm-progress-text");
      this.rhythmProgressFillEl = this.q("#rhythm-progress-fill");
      this.rhythmTapBtnEl = this.q("#btn-rhythm-tap");
      this.titleModalEl = this.q("#modal-title");
      this.conceptModalEl = this.q("#modal-concept");
      this.glossaryModalEl = this.q("#modal-glossary");
      this.resultModalEl = this.q("#modal-result");
      this.q("#btn-start-game").addEventListener("click", () => {
        this.cb.onStartGame();
      });
      this.muteBtnEl.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.muteBtnEl.textContent = muted ? "SFX: OFF" : "SFX: ON";
      });
      this.glossaryBtnEl.addEventListener("click", () => {
        this.glossaryModalEl.classList.remove("hidden");
      });
      this.q("#btn-close-glossary").addEventListener("click", () => {
        this.glossaryModalEl.classList.add("hidden");
      });
      this.rhythmTapBtnEl.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        this.cb.onRhythmTap();
      });
    }
    q(sel) {
      const el = this.root.querySelector(sel);
      if (!el) throw new Error(`Missing HUD element: ${sel}`);
      return el;
    }
    setMutedLabel(muted) {
      this.muteBtnEl.textContent = muted ? "SFX: OFF" : "SFX: ON";
    }
    showTitle() {
      this.titleModalEl.classList.remove("hidden");
      this.hudTopEl.classList.add("hidden");
      this.objectiveEl.classList.add("hidden");
      this.boardroomMeterEl.classList.add("hidden");
      this.roleBarEl.classList.add("hidden");
      this.rhythmPanelEl.classList.add("hidden");
      this.conceptModalEl.classList.add("hidden");
      this.resultModalEl.classList.add("hidden");
    }
    hideTitle() {
      this.titleModalEl.classList.add("hidden");
      this.hudTopEl.classList.remove("hidden");
      this.objectiveEl.classList.remove("hidden");
    }
    showConceptModal(card) {
      const inner = this.q("#concept-card-inner");
      inner.innerHTML = `
      <span class="tag-pill">${card.badge}</span>
      <h2 class="modal-title" style="font-size: 28px;">${card.title}</h2>
      <div class="concept-box">${card.plainDefinition}</div>
      <div class="skill-box">
        <strong>Real-World Life Skill</strong>
        ${card.realWorldSkill}
      </div>
      <div class="btn-row">
        <button class="primary-btn" id="btn-concept-ok" type="button">Got It \u2014 Let\u2019s Try!</button>
      </div>
    `;
      this.conceptModalEl.classList.remove("hidden");
      inner.querySelector("#btn-concept-ok")?.addEventListener("click", () => {
        this.cb.onDismissConcept();
      });
    }
    hideConceptModal() {
      this.conceptModalEl.classList.add("hidden");
    }
    updateGlossary(unlocked) {
      const list = this.q("#glossary-list");
      if (unlocked.length === 0) {
        list.innerHTML = `<p class="modal-subtitle">Play through scenarios to unlock psychology terms!</p>`;
        return;
      }
      list.innerHTML = unlocked.map((id) => {
        const c = CONCEPTS[id];
        return `
          <div class="glossary-item">
            <h4>${c.title}</h4>
            <p>${c.plainDefinition}</p>
          </div>
        `;
      }).join("");
    }
    updateHud(scenario, state, objectiveOverride) {
      this.kickerEl.textContent = scenario.kicker;
      this.stageNameEl.textContent = scenario.title;
      this.scoreValEl.textContent = String(state.score);
      this.objectiveEl.innerHTML = objectiveOverride ?? scenario.objectiveText;
      const showBoardroomMeter = scenario.kind === "boardroom" && (state.phase === "boardroom_place" || state.phase === "boardroom_panic" || state.phase === "boardroom_flipped");
      if (showBoardroomMeter) {
        this.boardroomMeterEl.classList.remove("hidden");
        this.tokensLabelEl.textContent = `Dissenters Ready: ${state.dissenterTokensLeft}`;
        const pct = Math.round(state.pressurePercent);
        this.pressurePctEl.textContent = scenario.pressureRatePerSec === 0 ? "Tutorial Mode (No Timer)" : `Peer Pressure: ${pct}%`;
        this.pressureFillEl.style.width = `${Math.min(100, pct)}%`;
        this.pressureFillEl.style.background = state.phase === "boardroom_flipped" ? "#1c9c8c" : pct > 70 ? "#c23932" : "#e5534b";
      } else {
        this.boardroomMeterEl.classList.add("hidden");
      }
      if (scenario.kind === "plaza" && state.phase === "plaza_assign") {
        this.roleBarEl.classList.remove("hidden");
      } else {
        this.roleBarEl.classList.add("hidden");
      }
      if (scenario.kind === "plaza" && state.phase === "plaza_rhythm") {
        this.rhythmPanelEl.classList.remove("hidden");
      } else {
        this.rhythmPanelEl.classList.add("hidden");
      }
    }
    renderRoleBar(roles, assignedRoleIds, activeRoleId) {
      this.roleBarEl.innerHTML = roles.map((r) => {
        const isAssigned = assignedRoleIds.has(r.id);
        const isActive = r.id === activeRoleId && !isAssigned;
        const cls = isAssigned ? "role-chip assigned" : isActive ? "role-chip active" : "role-chip";
        const suffix = isAssigned ? " \u2713" : "";
        return `
          <button class="${cls}" data-role="${r.id}" type="button" ${isAssigned ? "disabled" : ""}>
            <span class="role-dot" style="background:${r.colorHex};"></span>
            <span>${r.label}${suffix}</span>
          </button>
        `;
      }).join("");
      this.roleBarEl.querySelectorAll("button[data-role]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const roleId = btn.dataset.role;
          if (roleId) this.cb.onSelectRole(roleId);
        });
      });
    }
    updateRhythmPanel(rhythm) {
      if (!rhythm.active) return;
      this.rhythmStatusEl.textContent = rhythm.crowdSynced ? "CROWD MOVING IN SYNC" : "STALLED \u2014 PASSIVE WAITING";
      this.rhythmStatusEl.className = rhythm.crowdSynced ? "rhythm-status-pill synced" : "rhythm-status-pill stalled";
      this.rhythmComboEl.textContent = `Combo: ${rhythm.combo}\xD7`;
      this.rhythmProgressTextEl.textContent = `${rhythm.hits} / ${rhythm.targetHits}`;
      const pct = Math.min(100, Math.round(rhythm.hits / Math.max(1, rhythm.targetHits) * 100));
      this.rhythmProgressFillEl.style.width = `${pct}%`;
      this.rhythmNotesEl.innerHTML = rhythm.beatOffsets.map((offset) => {
        const leftPct = 50 + offset * 48;
        if (leftPct < 4 || leftPct > 96) return "";
        const near = Math.abs(offset) < 0.16;
        const bg = near ? "#4be0cc" : "#e9a825";
        const scale = near ? 1.2 : 1;
        return `<div class="rhythm-note" style="left:${leftPct.toFixed(1)}%; background:${bg}; transform:translate(-50%,-50%) scale(${scale});"></div>`;
      }).join("");
    }
    showScenarioResult(opts) {
      const inner = this.q("#result-card-inner");
      const badge = opts.won ? opts.isFinalLevel ? "All Labs Complete!" : "Scenario Complete!" : "Peer Pressure Won";
      const actionHtml = opts.won ? opts.isFinalLevel ? `<button class="primary-btn" id="btn-replay-all" type="button">Play Lab Again</button>` : `<button class="primary-btn" id="btn-next-level" type="button">Next Scenario \u2192</button>` : `<button class="primary-btn" id="btn-retry-level" type="button">Try Again</button>`;
      inner.innerHTML = `
      <span class="tag-pill" style="background:${opts.won ? "#1c9c8c" : "#e5534b"};">${badge}</span>
      <h2 class="modal-title" style="font-size: 28px;">${opts.title}</h2>
      <div class="concept-box">${opts.takeaway}</div>
      <div class="skill-box" style="display:flex; justify-content:space-between; align-items:center;">
        <span><strong>Lab Facilitator Score</strong>Keep breaking groupthink & bystander freezes!</span>
        <span style="font-family:var(--font-display); font-size:26px; color:#13786b;">${opts.score}</span>
      </div>
      <div class="btn-row">
        ${actionHtml}
      </div>
    `;
      this.resultModalEl.classList.remove("hidden");
      inner.querySelector("#btn-next-level")?.addEventListener("click", () => {
        this.resultModalEl.classList.add("hidden");
        this.cb.onNextLevel();
      });
      inner.querySelector("#btn-retry-level")?.addEventListener("click", () => {
        this.resultModalEl.classList.add("hidden");
        this.cb.onRetryLevel();
      });
      inner.querySelector("#btn-replay-all")?.addEventListener("click", () => {
        this.resultModalEl.classList.add("hidden");
        this.cb.onReplayAll();
      });
    }
    hideResultModal() {
      this.resultModalEl.classList.add("hidden");
    }
  };

  // src/scenes/BootScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var BootScene = class extends import_phaser.default.Scene {
    constructor() {
      super({ key: "BootScene" });
    }
    preload() {
      this.load.image("bg_boardroom", "assets/backgrounds/bg_boardroom.png");
      this.load.image("bg_plaza", "assets/backgrounds/bg_plaza.png");
      this.load.image("table_boardroom", "assets/sprites/table_boardroom.png");
      this.load.image("char_conformist", "assets/sprites/char_conformist.png");
      this.load.image("char_dissenter", "assets/sprites/char_dissenter.png");
      this.load.image("char_bystander", "assets/sprites/char_bystander.png");
      this.load.image("char_helper", "assets/sprites/char_helper.png");
      this.load.image("char_patient", "assets/sprites/char_patient.png");
    }
    create() {
      const startLab = () => {
        this.scene.start("LabScene");
      };
      if (typeof document !== "undefined" && document.fonts?.ready) {
        document.fonts.ready.then(startLab, startLab);
      } else {
        startLab();
      }
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/data/scenarios.ts
  var SCENARIOS = [
    // SCENARIO 1: Interactive Tutorial — Classroom Club Vote (Asch Line Conformity)
    {
      id: "lab_1_asch_tutorial",
      levelNumber: 1,
      title: "The Line-Length Vote",
      kicker: "Interactive Tutorial \u2022 Lab 1 of 4",
      kind: "boardroom",
      isTutorial: true,
      introConcept: "conformity",
      objectiveText: 'Look at the table: Target Line X matches Line B\u2014yet the crowd votes "A"! Click the glowing gold seat to place an Independent Dissenter.',
      successTitle: "Conformity Broken!",
      successTakeaway: "As soon as ONE honest ally spoke up, the majority panicked and rechecked their notes\u2014freeing Maya to vote honestly for Line B!",
      exhibit: {
        title: "WHICH LINE MATCHES X?",
        kind: "asch_lines",
        wrongConsensus: "Line A",
        honestTruth: "Line B \u2713"
      },
      dissenterTokens: 1,
      pressureRatePerSec: 0,
      // Tutorial: zero stress timer
      seats: [
        {
          id: "s_top_1",
          label: "Alex",
          nx: -0.62,
          ny: -0.82,
          initialRole: "conformist",
          cluster: 0,
          wrongVoteLabel: "Vote: A",
          honestVoteLabel: "Wait... B!"
        },
        {
          id: "s_top_2",
          label: "Jordan",
          nx: 0,
          ny: -0.88,
          initialRole: "conformist",
          cluster: 0,
          wrongVoteLabel: "Vote: A",
          honestVoteLabel: "Line B \u2713"
        },
        {
          id: "s_top_3",
          label: "Taylor",
          nx: 0.62,
          ny: -0.82,
          initialRole: "conformist",
          cluster: 0,
          wrongVoteLabel: "Vote: A",
          honestVoteLabel: "Line B \u2713"
        },
        {
          id: "s_bot_left",
          label: "Open Seat",
          nx: -0.52,
          ny: 0.85,
          initialRole: "empty",
          cluster: 0,
          wrongVoteLabel: "",
          honestVoteLabel: "Line B \u2713"
        },
        {
          id: "s_bot_mid",
          label: "Maya (Hesitant)",
          nx: 0.06,
          ny: 0.88,
          initialRole: "hesitant",
          cluster: 0,
          wrongVoteLabel: "Uh... A?",
          honestVoteLabel: "Line B \u2713"
        },
        {
          id: "s_bot_right",
          label: "Sam",
          nx: 0.65,
          ny: 0.82,
          initialRole: "conformist",
          cluster: 0,
          wrongVoteLabel: "Vote: A",
          honestVoteLabel: "Line B \u2713"
        }
      ]
    },
    // SCENARIO 2: City Boardroom Budget (Groupthink & Dual Pressure Clusters)
    {
      id: "lab_2_boardroom_groupthink",
      levelNumber: 2,
      title: "Bridge Safety Boardroom",
      kicker: "Groupthink Lab \u2022 Lab 2 of 4",
      kind: "boardroom",
      introConcept: "groupthink",
      objectiveText: "Two hesitant voters (Liam & Sofia) are under heavy groupthink pressure! Place your 2 Dissenters in the open seats near BOTH clusters before pressure hits 100%.",
      successTitle: "Groupthink Shattered!",
      successTakeaway: "Placing an honest fact-checker in each pressure cluster broke the illusion of unanimous agreement\u2014the board voted to inspect the bridge!",
      exhibit: {
        title: "CITY AGENDA: OLD RIVER BRIDGE",
        kind: "bridge_fact",
        wrongConsensus: "Skip Check",
        honestTruth: "Inspect Now \u2713"
      },
      dissenterTokens: 2,
      pressureRatePerSec: 3,
      seats: [
        {
          id: "b_tl",
          label: "VP Chen",
          nx: -0.72,
          ny: -0.82,
          initialRole: "conformist",
          cluster: 0,
          wrongVoteLabel: "Skip Check",
          honestVoteLabel: "Inspect \u2713"
        },
        {
          id: "b_tm1",
          label: "Liam (Hesitant)",
          nx: -0.24,
          ny: -0.89,
          initialRole: "hesitant",
          cluster: 0,
          wrongVoteLabel: "Skip...?",
          honestVoteLabel: "Inspect \u2713"
        },
        {
          id: "b_tm2",
          label: "Dir. Patel",
          nx: 0.24,
          ny: -0.89,
          initialRole: "conformist",
          cluster: 1,
          wrongVoteLabel: "Skip Check",
          honestVoteLabel: "Inspect \u2713"
        },
        {
          id: "b_tr",
          label: "Open Seat (East)",
          nx: 0.72,
          ny: -0.82,
          initialRole: "empty",
          cluster: 1,
          wrongVoteLabel: "",
          honestVoteLabel: "Inspect \u2713"
        },
        {
          id: "b_bl",
          label: "Open Seat (West)",
          nx: -0.72,
          ny: 0.82,
          initialRole: "empty",
          cluster: 0,
          wrongVoteLabel: "",
          honestVoteLabel: "Inspect \u2713"
        },
        {
          id: "b_bm1",
          label: "Mgr. Brooks",
          nx: -0.24,
          ny: 0.89,
          initialRole: "conformist",
          cluster: 0,
          wrongVoteLabel: "Skip Check",
          honestVoteLabel: "Inspect \u2713"
        },
        {
          id: "b_bm2",
          label: "Sofia (Hesitant)",
          nx: 0.24,
          ny: 0.89,
          initialRole: "hesitant",
          cluster: 1,
          wrongVoteLabel: "Skip...?",
          honestVoteLabel: "Inspect \u2713"
        },
        {
          id: "b_br",
          label: "Mgr. Diaz",
          nx: 0.72,
          ny: 0.82,
          initialRole: "conformist",
          cluster: 1,
          wrongVoteLabel: "Skip Check",
          honestVoteLabel: "Inspect \u2713"
        }
      ]
    },
    // SCENARIO 3: Sunny Civic Plaza (Bystander Effect & Rhythm Rescue)
    {
      id: "lab_3_plaza_bystander",
      levelNumber: 3,
      title: "Sunny Plaza Rescue",
      kicker: "Bystander Lab \u2022 Lab 3 of 4",
      kind: "plaza",
      introConcept: "bystander_effect",
      secondaryConcept: "rhythm_sync",
      objectiveText: 'A cyclist fell in the plaza and bystanders are frozen! Click 3 different bystanders to assign "Call 911", "Clear Space", and "Check Pulse".',
      successTitle: "Bystander Effect Defeated!",
      successTakeaway: "Naming specific helpers broke diffusion of responsibility immediately\u2014and keeping the beat coordinated the entire rescue!",
      emergencyLabel: "Injured Cyclist",
      rhythmTargetHits: 8,
      rhythmBpm: 96,
      requiredRoles: [
        { id: "call_911", label: "Call 911", shortAction: "Dialing 911!", colorHex: "#e5534b", colorInt: 15029067 },
        { id: "clear_space", label: "Clear Space", shortAction: "Clearing Path!", colorHex: "#1c9c8c", colorInt: 1875084 },
        { id: "check_pulse", label: "Check Pulse", shortAction: "Checking Vitals!", colorHex: "#e9a825", colorInt: 15312933 }
      ],
      bystanders: [
        { id: "p1", name: "Elena", angleDeg: -145, radiusRatio: 0.78 },
        { id: "p2", name: "Marcus", angleDeg: -85, radiusRatio: 0.76 },
        { id: "p3", name: "Priya", angleDeg: -25, radiusRatio: 0.8 },
        { id: "p4", name: "Devon", angleDeg: 35, radiusRatio: 0.78 },
        { id: "p5", name: "Hana", angleDeg: 105, radiusRatio: 0.75 },
        { id: "p6", name: "Omar", angleDeg: 160, radiusRatio: 0.8 }
      ]
    },
    // SCENARIO 4: Community Crisis Finale (Full 4-Role Plaza Sync)
    {
      id: "lab_4_crisis_plaza",
      levelNumber: 4,
      title: "Civic Crisis Coordination",
      kicker: "Master Lab \u2022 Lab 4 of 4",
      kind: "plaza",
      introConcept: "rhythm_sync",
      objectiveText: "Busy afternoon rush in the plaza! Assign all 4 specific emergency roles to break the crowd freeze, then hit 10 synchronized beats to complete the rescue.",
      successTitle: "Social Psychology Master!",
      successTakeaway: "You mastered breaking both Groupthink in boardrooms and the Bystander Effect in crowds\u2014real-world leadership skills you can use every day!",
      emergencyLabel: "Cyclist Emergency",
      rhythmTargetHits: 10,
      rhythmBpm: 104,
      requiredRoles: [
        { id: "call_911", label: "Call 911", shortAction: "Calling EMS!", colorHex: "#e5534b", colorInt: 15029067 },
        { id: "clear_space", label: "Clear Space", shortAction: "Making Room!", colorHex: "#1c9c8c", colorInt: 1875084 },
        { id: "check_pulse", label: "Check Pulse", shortAction: "Stabilizing!", colorHex: "#e9a825", colorInt: 15312933 },
        { id: "guide_ems", label: "Guide EMS", shortAction: "Waving Ambulance!", colorHex: "#3b82f6", colorInt: 3900150 }
      ],
      bystanders: [
        { id: "c1", name: "Nora", angleDeg: -155, radiusRatio: 0.82 },
        { id: "c2", name: "Leo", angleDeg: -105, radiusRatio: 0.76 },
        { id: "c3", name: "Zoe", angleDeg: -50, radiusRatio: 0.82 },
        { id: "c4", name: "Kai", angleDeg: 5, radiusRatio: 0.78 },
        { id: "c5", name: "Amara", angleDeg: 55, radiusRatio: 0.82 },
        { id: "c6", name: "Mateo", angleDeg: 115, radiusRatio: 0.76 },
        { id: "c7", name: "Chloe", angleDeg: 165, radiusRatio: 0.8 }
      ]
    }
  ];

  // src/scenes/LabScene.ts
  var LabScene = class extends import_phaser2.default.Scene {
    audio;
    hud;
    scenarioIndex = 0;
    scenario = SCENARIOS[0];
    screen = "title";
    phase = "title";
    score = 0;
    lives = 3;
    unlockedConcepts = /* @__PURE__ */ new Set();
    seenConcepts = /* @__PURE__ */ new Set();
    pendingConceptAfterModal = null;
    paused = false;
    // World layers
    bgImage;
    tableImage;
    patientImage;
    arrowGfx;
    fxGfx;
    exhibitContainer;
    worldObjects = [];
    // Boardroom runtime
    seats = [];
    dissenterTokensLeft = 1;
    pressurePercent = 0;
    panicTimer = 0;
    activePanicClusters = /* @__PURE__ */ new Set();
    flipDelayTimer = 0;
    // Plaza runtime
    bystanders = [];
    assignedRoleIds = /* @__PURE__ */ new Set();
    activeRoleId = null;
    rhythm = {
      active: false,
      bpm: 96,
      beatIntervalSec: 0.625,
      elapsedSec: 0,
      hits: 0,
      targetHits: 8,
      combo: 0,
      bestCombo: 0,
      crowdSynced: true,
      lastFeedback: "",
      beatOffsets: []
    };
    nextBeatIndexToJudge = 1;
    beatJudgedSet = /* @__PURE__ */ new Set();
    syncRippleRadius = 0;
    syncRippleColor = 1875084;
    syncRippleAlpha = 0;
    // Animation clock
    simTime = 0;
    centerX = 640;
    centerY = 360;
    boardScale = 1;
    plazaRadius = 200;
    resizeHandler;
    spaceKey;
    enterKey;
    constructor() {
      super({ key: "LabScene" });
    }
    init() {
      this.audio = this.registry.get("labAudio");
      this.hud = this.registry.get("hudOverlay");
    }
    create() {
      this.arrowGfx = this.add.graphics().setDepth(15);
      this.fxGfx = this.add.graphics().setDepth(25);
      this.resizeHandler = () => {
        this.layoutWorld();
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        this.clearWorld();
      });
      if (this.input.keyboard) {
        this.spaceKey = this.input.keyboard.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.SPACE);
        this.enterKey = this.input.keyboard.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.ENTER);
        this.spaceKey.on("down", () => this.handlePrimaryKey());
        this.enterKey.on("down", () => this.handlePrimaryKey());
      }
      this.input.on("pointerdown", () => {
        if (this.phase === "plaza_rhythm") {
          this.triggerRhythmInput();
        }
      });
      this.scenarioIndex = 0;
      this.scenario = SCENARIOS[0];
      this.screen = "title";
      this.phase = "title";
      this.buildScenarioWorld(false);
      this.hud.showTitle();
    }
    handlePrimaryKey() {
      if (this.screen === "title") {
        this.startGame();
      } else if (this.phase === "concept_modal") {
        this.dismissConcept();
      } else if (this.phase === "plaza_rhythm") {
        this.triggerRhythmInput();
      }
    }
    startGame() {
      if (this.screen !== "title") return;
      this.audio.unlockAndStart();
      this.audio.playSfx("sfx_click");
      this.score = 0;
      this.lives = 3;
      this.screen = "playing";
      this.hud.hideTitle();
      this.loadLevel(0);
    }
    loadLevel(index) {
      const clamped = Math.max(0, Math.min(SCENARIOS.length - 1, index));
      this.scenarioIndex = clamped;
      this.scenario = SCENARIOS[clamped];
      this.screen = "playing";
      this.hud.hideTitle();
      this.hud.hideResultModal();
      this.hud.hideConceptModal();
      this.audio.playBgm("bgm_lab");
      this.buildScenarioWorld(true);
      const conceptId = this.scenario.introConcept;
      this.unlockConcept(conceptId);
      if (!this.seenConcepts.has(conceptId) || this.scenario.isTutorial) {
        this.seenConcepts.add(conceptId);
        this.openConceptModal(conceptId, () => {
          this.beginActivePhase();
        });
      } else {
        this.beginActivePhase();
      }
    }
    retryLevel() {
      this.audio.playSfx("sfx_click");
      this.loadLevel(this.scenarioIndex);
    }
    nextLevel() {
      this.audio.playSfx("sfx_click");
      if (this.scenarioIndex + 1 < SCENARIOS.length) {
        this.loadLevel(this.scenarioIndex + 1);
      } else {
        this.replayAll();
      }
    }
    replayAll() {
      this.audio.playSfx("sfx_click");
      this.score = 0;
      this.lives = 3;
      this.seenConcepts.clear();
      this.loadLevel(0);
    }
    selectRole(roleId) {
      if (this.phase !== "plaza_assign") return;
      if (this.assignedRoleIds.has(roleId)) return;
      this.activeRoleId = roleId;
      this.audio.playSfx("sfx_click");
      if (this.scenario.requiredRoles) {
        this.hud.renderRoleBar(
          this.scenario.requiredRoles,
          this.assignedRoleIds,
          this.activeRoleId
        );
      }
    }
    unlockConcept(id) {
      this.unlockedConcepts.add(id);
      this.hud.updateGlossary(Array.from(this.unlockedConcepts));
    }
    openConceptModal(id, onDone) {
      this.phase = "concept_modal";
      this.pendingConceptAfterModal = onDone;
      this.audio.playSfx("sfx_popup");
      this.hud.showConceptModal(CONCEPTS[id]);
      this.syncHud();
    }
    dismissConcept() {
      if (this.phase !== "concept_modal") return;
      this.audio.playSfx("sfx_click");
      this.hud.hideConceptModal();
      const next = this.pendingConceptAfterModal;
      this.pendingConceptAfterModal = null;
      if (next) next();
    }
    beginActivePhase() {
      if (this.scenario.kind === "boardroom") {
        this.phase = "boardroom_place";
        this.syncHud();
      } else {
        this.phase = "plaza_assign";
        const roles = this.scenario.requiredRoles ?? [];
        this.activeRoleId = roles[0]?.id ?? null;
        this.hud.renderRoleBar(roles, this.assignedRoleIds, this.activeRoleId);
        this.syncHud();
      }
    }
    clearWorld() {
      for (const obj of this.worldObjects) {
        obj.destroy();
      }
      this.worldObjects = [];
      this.seats = [];
      this.bystanders = [];
      this.bgImage = void 0;
      this.tableImage = void 0;
      this.patientImage = void 0;
      this.exhibitContainer = void 0;
      this.arrowGfx?.clear();
      this.fxGfx?.clear();
    }
    track(obj) {
      this.worldObjects.push(obj);
      return obj;
    }
    buildScenarioWorld(interactive) {
      this.clearWorld();
      this.pressurePercent = 0;
      this.panicTimer = 0;
      this.flipDelayTimer = 0;
      this.activePanicClusters.clear();
      this.assignedRoleIds.clear();
      this.activeRoleId = null;
      this.rhythm.active = false;
      this.syncRippleAlpha = 0;
      if (this.scenario.kind === "boardroom") {
        this.dissenterTokensLeft = this.scenario.dissenterTokens ?? 1;
        this.bgImage = this.track(
          this.add.image(0, 0, "bg_boardroom").setDepth(0)
        );
        this.tableImage = this.track(
          this.add.image(0, 0, "table_boardroom").setDepth(5)
        );
        this.buildBoardroomExhibit();
        this.buildBoardroomSeats(interactive);
      } else {
        this.bgImage = this.track(
          this.add.image(0, 0, "bg_plaza").setDepth(0)
        );
        this.patientImage = this.track(
          this.add.image(0, 0, "char_patient").setDepth(8)
        );
        this.buildPlazaBystanders(interactive);
      }
      this.layoutWorld();
      this.syncHud();
    }
    buildBoardroomExhibit() {
      const ex = this.scenario.exhibit;
      if (!ex) return;
      const container = this.track(this.add.container(0, 0).setDepth(10));
      const cardW = 264;
      const cardH = 92;
      const bg = this.add.graphics();
      bg.fillStyle(16578799, 0.96);
      bg.lineStyle(3, 1516856, 1);
      bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
      bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
      container.add(bg);
      const title = this.add.text(0, -cardH / 2 + 13, ex.title, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "11px",
        color: "#172538",
        align: "center"
      }).setOrigin(0.5);
      container.add(title);
      if (ex.kind === "asch_lines") {
        const linesGfx = this.add.graphics();
        linesGfx.lineStyle(5, 1516856, 1);
        linesGfx.lineBetween(-86, 26, -86, -14);
        linesGfx.lineStyle(1.5, 10135736, 0.8);
        linesGfx.lineBetween(-44, -18, -44, 30);
        linesGfx.lineStyle(5, 15029067, 1);
        linesGfx.lineBetween(-8, 26, -8, 4);
        linesGfx.lineStyle(5, 1875084, 1);
        linesGfx.lineBetween(42, 26, 42, -14);
        linesGfx.lineStyle(5, 6583435, 1);
        linesGfx.lineBetween(92, 26, 92, -22);
        container.add(linesGfx);
        const labels = [
          { x: -86, t: "X", c: "#172538" },
          { x: -8, t: "A", c: "#c23932" },
          { x: 42, t: "B \u2713", c: "#13786b" },
          { x: 92, t: "C", c: "#475569" }
        ];
        for (const l of labels) {
          container.add(
            this.add.text(l.x, 35, l.t, {
              fontFamily: "ChakraPetch, sans-serif",
              fontSize: "12px",
              color: l.c
            }).setOrigin(0.5)
          );
        }
      } else {
        const factTxt = this.add.text(
          0,
          4,
          `EVIDENCE: ${ex.honestTruth}
GROUPTHINK: "${ex.wrongConsensus}"`,
          {
            fontFamily: "VarelaRound, sans-serif",
            fontSize: "13px",
            color: "#172538",
            align: "center",
            lineSpacing: 5
          }
        ).setOrigin(0.5);
        container.add(factTxt);
      }
      this.exhibitContainer = container;
    }
    buildBoardroomSeats(interactive) {
      const configs = this.scenario.seats ?? [];
      for (const cfg of configs) {
        const seat = {
          cfg,
          role: cfg.initialRole,
          flipped: false,
          panicking: false,
          x: 0,
          y: 0,
          angleRad: cfg.ny < 0 ? Math.PI : 0
        };
        if (cfg.initialRole === "empty") {
          seat.ring = this.track(
            this.add.circle(0, 0, 36, 15312933, 0.24).setDepth(12)
          );
          seat.ring.setStrokeStyle(4, 15312933, 1);
          seat.nameText = this.track(
            this.add.text(0, 0, "+ PLACE\nDISSENTER", {
              fontFamily: "ChakraPetch, sans-serif",
              fontSize: "12px",
              color: "#172538",
              backgroundColor: "#ffd166",
              padding: { x: 6, y: 4 },
              align: "center"
            }).setOrigin(0.5).setDepth(20)
          );
          if (interactive) {
            seat.hitZone = this.track(
              this.add.zone(0, 0, 96, 96).setInteractive({ useHandCursor: true }).setDepth(22)
            );
            seat.hitZone.on("pointerdown", () => {
              this.handleSeatClick(seat);
            });
          }
        } else {
          seat.sprite = this.track(
            this.add.image(0, 0, "char_conformist").setDepth(12)
          );
          if (cfg.initialRole === "hesitant") {
            seat.sprite.setTint(16773577);
          }
          seat.nameText = this.track(
            this.add.text(0, 0, cfg.label, {
              fontFamily: "ChakraPetch, sans-serif",
              fontSize: "12px",
              color: "#fcf8ef",
              backgroundColor: "#172538",
              padding: { x: 6, y: 2 }
            }).setOrigin(0.5).setDepth(20)
          );
          seat.voteText = this.track(
            this.add.text(0, 0, cfg.wrongVoteLabel, {
              fontFamily: "ChakraPetch, sans-serif",
              fontSize: "12px",
              color: "#ffffff",
              backgroundColor: cfg.initialRole === "hesitant" ? "#c5840e" : "#c23932",
              padding: { x: 7, y: 3 }
            }).setOrigin(0.5).setDepth(21)
          );
          seat.panicBadge = this.track(
            this.add.text(0, 0, "! CHECKING NOTES", {
              fontFamily: "ChakraPetch, sans-serif",
              fontSize: "11px",
              color: "#172538",
              backgroundColor: "#ffd166",
              padding: { x: 6, y: 3 }
            }).setOrigin(0.5).setDepth(24).setVisible(false)
          );
        }
        this.seats.push(seat);
      }
    }
    handleSeatClick(seat) {
      if (this.phase !== "boardroom_place") return;
      if (seat.role !== "empty") return;
      if (this.dissenterTokensLeft <= 0) return;
      this.dissenterTokensLeft -= 1;
      seat.role = "dissenter";
      seat.flipped = true;
      seat.ring?.setVisible(false);
      seat.hitZone?.disableInteractive();
      seat.sprite = this.track(
        this.add.image(seat.x, seat.y, "char_dissenter").setDepth(14).setRotation(seat.angleRad).setScale(0.05)
      );
      this.tweens.add({
        targets: seat.sprite,
        scale: 0.36 * this.boardScale,
        duration: 240,
        ease: "Back.easeOut"
      });
      seat.nameText?.setText("Independent Ally");
      seat.nameText?.setStyle({
        color: "#172538",
        backgroundColor: "#ffd166"
      });
      seat.voteText = this.track(
        this.add.text(seat.x, seat.y, seat.cfg.honestVoteLabel, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "12px",
          color: "#ffffff",
          backgroundColor: "#13786b",
          padding: { x: 7, y: 3 }
        }).setOrigin(0.5).setDepth(21)
      );
      this.layoutBoardroomSeats();
      this.audio.playSfx("sfx_place");
      this.unlockConcept("dissenter");
      this.score += 150;
      this.activePanicClusters.add(seat.cfg.cluster);
      for (const other of this.seats) {
        if (other.cfg.cluster === seat.cfg.cluster && (other.role === "conformist" || other.role === "hesitant") && !other.flipped) {
          other.panicking = true;
          other.panicBadge?.setVisible(true);
        }
      }
      this.phase = "boardroom_panic";
      this.panicTimer = 1.25;
      this.audio.playSfx("sfx_panic");
      this.syncHud(
        "<strong>Groupthink Rattled!</strong> The majority froze and is frantically rechecking their notes..."
      );
    }
    buildPlazaBystanders(interactive) {
      const configs = this.scenario.bystanders ?? [];
      for (let i = 0; i < configs.length; i++) {
        const cfg = configs[i];
        const sprite = this.track(
          this.add.image(0, 0, "char_bystander").setDepth(12)
        );
        const nameText = this.track(
          this.add.text(0, 0, cfg.name, {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: "12px",
            color: "#fcf8ef",
            backgroundColor: "#172538",
            padding: { x: 6, y: 2 }
          }).setOrigin(0.5).setDepth(20)
        );
        const statusText = this.track(
          this.add.text(0, 0, "? Waiting...", {
            fontFamily: "VarelaRound, sans-serif",
            fontSize: "11px",
            color: "#fcf8ef",
            backgroundColor: "#475569",
            padding: { x: 6, y: 2 }
          }).setOrigin(0.5).setDepth(21)
        );
        const hitZone = this.track(
          this.add.zone(0, 0, 92, 92).setDepth(22)
        );
        const rt = {
          cfg,
          assignedRole: null,
          baseX: 0,
          baseY: 0,
          x: 0,
          y: 0,
          angleRad: 0,
          sprite,
          hitZone,
          nameText,
          statusText,
          pulseOffset: i * 0.85
        };
        if (interactive) {
          hitZone.setInteractive({ useHandCursor: true });
          hitZone.on("pointerdown", () => {
            this.handleBystanderClick(rt);
          });
        }
        this.bystanders.push(rt);
      }
    }
    handleBystanderClick(b) {
      if (this.phase !== "plaza_assign") return;
      if (b.assignedRole) return;
      const roles = this.scenario.requiredRoles ?? [];
      const role = roles.find((r) => r.id === this.activeRoleId && !this.assignedRoleIds.has(r.id)) ?? roles.find((r) => !this.assignedRoleIds.has(r.id));
      if (!role) return;
      b.assignedRole = role;
      this.assignedRoleIds.add(role.id);
      b.sprite.setTexture("char_helper");
      b.sprite.clearTint();
      this.tweens.add({
        targets: b.sprite,
        scaleX: b.sprite.scaleX * 1.18,
        scaleY: b.sprite.scaleY * 1.18,
        duration: 140,
        yoyo: true,
        ease: "Quad.easeOut"
      });
      b.statusText.setText(role.label.toUpperCase());
      b.statusText.setStyle({
        fontFamily: "ChakraPetch, sans-serif",
        backgroundColor: role.colorHex,
        color: "#ffffff"
      });
      this.audio.playSfx("sfx_assign");
      this.score += 100;
      const nextRole = roles.find((r) => !this.assignedRoleIds.has(r.id));
      this.activeRoleId = nextRole?.id ?? null;
      this.hud.renderRoleBar(roles, this.assignedRoleIds, this.activeRoleId);
      if (this.assignedRoleIds.size >= roles.length) {
        const startRhythm = () => {
          this.beginRhythmChallenge();
        };
        if (this.scenario.secondaryConcept && !this.seenConcepts.has(this.scenario.secondaryConcept)) {
          this.seenConcepts.add(this.scenario.secondaryConcept);
          this.unlockConcept(this.scenario.secondaryConcept);
          this.openConceptModal(this.scenario.secondaryConcept, startRhythm);
        } else {
          this.unlockConcept("rhythm_sync");
          startRhythm();
        }
      } else {
        const remaining = roles.length - this.assignedRoleIds.size;
        this.syncHud(
          `<strong>${b.cfg.name}</strong> took <strong>${role.label}</strong>! Assign ${remaining} more ${remaining === 1 ? "role" : "roles"} to break the crowd freeze.`
        );
      }
    }
    beginRhythmChallenge() {
      const bpm = this.scenario.rhythmBpm ?? 96;
      const targetHits = this.scenario.rhythmTargetHits ?? 8;
      this.phase = "plaza_rhythm";
      this.rhythm = {
        active: true,
        bpm,
        beatIntervalSec: 60 / bpm,
        elapsedSec: 0,
        hits: 0,
        targetHits,
        combo: 0,
        bestCombo: 0,
        crowdSynced: true,
        lastFeedback: "Hit the beat!",
        beatOffsets: []
      };
      this.nextBeatIndexToJudge = 1;
      this.beatJudgedSet.clear();
      this.audio.playBgm("bgm_rhythm");
      this.syncHud(
        "<strong>Rhythm Rescue Active!</strong> Press <strong>SPACE</strong> or tap <strong>SYNC BEAT</strong> as each gold pulse hits the teal zone!"
      );
      this.hud.updateRhythmPanel(this.rhythm);
    }
    triggerRhythmInput() {
      if (this.phase !== "plaza_rhythm" || !this.rhythm.active) return;
      const interval = this.rhythm.beatIntervalSec;
      const nearestBeat = Math.max(1, Math.round(this.rhythm.elapsedSec / interval));
      const beatTime = nearestBeat * interval;
      const delta = Math.abs(this.rhythm.elapsedSec - beatTime);
      if (delta <= 0.19 && !this.beatJudgedSet.has(nearestBeat)) {
        this.beatJudgedSet.add(nearestBeat);
        this.nextBeatIndexToJudge = Math.max(this.nextBeatIndexToJudge, nearestBeat + 1);
        this.rhythm.hits += 1;
        this.rhythm.combo += 1;
        this.rhythm.bestCombo = Math.max(this.rhythm.bestCombo, this.rhythm.combo);
        this.rhythm.crowdSynced = true;
        this.rhythm.lastFeedback = "IN SYNC!";
        this.score += 50 + this.rhythm.combo * 10;
        this.audio.playSfx("sfx_beat_hit", 1 + Math.min(0.2, this.rhythm.combo * 0.025));
        this.syncRippleRadius = 18;
        this.syncRippleColor = 1875084;
        this.syncRippleAlpha = 0.9;
        for (const b of this.bystanders) {
          if (b.assignedRole) {
            b.sprite.setTexture("char_helper");
            b.sprite.clearTint();
            b.statusText.setText(b.assignedRole.shortAction);
            b.statusText.setStyle({ backgroundColor: b.assignedRole.colorHex, color: "#ffffff" });
          }
        }
        if (this.rhythm.hits >= this.rhythm.targetHits) {
          this.completeScenario();
          return;
        }
        this.syncHud(
          `<strong>Synced! (${this.rhythm.combo}\xD7)</strong> Everyone is moving together\u2014keep hitting the beat!`
        );
      } else {
        this.triggerRhythmMiss("Missed cue! Crowd froze back into passive waiting\u2014hit the next beat to rally!");
      }
      this.hud.updateRhythmPanel(this.rhythm);
    }
    triggerRhythmMiss(reason) {
      this.rhythm.combo = 0;
      this.rhythm.crowdSynced = false;
      this.rhythm.lastFeedback = "STALLED!";
      this.audio.playSfx("sfx_beat_miss");
      this.syncRippleRadius = 14;
      this.syncRippleColor = 15029067;
      this.syncRippleAlpha = 0.75;
      for (const b of this.bystanders) {
        if (b.assignedRole) {
          b.sprite.setTexture("char_bystander");
          b.sprite.setTint(13358561);
          b.statusText.setText("? Waiting...");
          b.statusText.setStyle({ backgroundColor: "#64748b", color: "#ffffff" });
        }
      }
      this.syncHud(`<strong>Crowd Reverted!</strong> ${reason}`);
      this.hud.updateRhythmPanel(this.rhythm);
    }
    completeScenario() {
      this.rhythm.active = false;
      this.audio.playBgm("bgm_lab");
      this.audio.playSfx("sfx_win");
      this.score += 250;
      const isFinal = this.scenarioIndex >= SCENARIOS.length - 1;
      this.phase = isFinal ? "victory" : "scenario_complete";
      if (isFinal) {
        this.screen = "victory";
      }
      this.hud.showScenarioResult({
        won: true,
        isFinalLevel: isFinal,
        title: this.scenario.successTitle,
        takeaway: this.scenario.successTakeaway,
        score: this.score
      });
      this.syncHud();
    }
    failScenario() {
      this.phase = "scenario_failed";
      this.screen = "gameover";
      this.audio.playSfx("sfx_beat_miss");
      this.hud.showScenarioResult({
        won: false,
        isFinalLevel: false,
        title: "Groupthink Locked In!",
        takeaway: "Peer pressure reached 100% before dissenters broke both clusters. Try placing Independent Dissenters right next to the hesitant voters quickly!",
        score: this.score
      });
      this.syncHud();
    }
    layoutWorld() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.centerX = w / 2;
      this.centerY = h / 2 + (h > 500 ? 28 : 12);
      if (this.bgImage) {
        this.bgImage.setPosition(w / 2, h / 2);
        const scaleX = w / this.bgImage.width;
        const scaleY = h / this.bgImage.height;
        this.bgImage.setScale(Math.max(scaleX, scaleY));
      }
      if (this.scenario.kind === "boardroom") {
        const availW = w * 0.84;
        const availH = h * 0.5;
        this.boardScale = Math.min(availW / 560, availH / 340, 1.18);
        if (this.tableImage) {
          this.tableImage.setPosition(this.centerX, this.centerY).setScale(this.boardScale * 1.02);
        }
        if (this.exhibitContainer) {
          this.exhibitContainer.setPosition(this.centerX, this.centerY).setScale(Math.max(0.72, Math.min(1.05, this.boardScale)));
        }
        this.layoutBoardroomSeats();
      } else {
        this.plazaRadius = Math.min(w * 0.42, h * 0.34, 255);
        const spriteScale = Math.max(0.24, Math.min(0.36, this.plazaRadius / 660));
        if (this.patientImage) {
          this.patientImage.setPosition(this.centerX, this.centerY).setScale(spriteScale * 1.15);
        }
        for (const b of this.bystanders) {
          const rad = import_phaser2.default.Math.DegToRad(b.cfg.angleDeg);
          const dist = this.plazaRadius * b.cfg.radiusRatio;
          b.baseX = this.centerX + Math.cos(rad) * dist;
          b.baseY = this.centerY + Math.sin(rad) * dist;
          b.x = b.baseX;
          b.y = b.baseY;
          b.angleRad = Math.atan2(this.centerY - b.y, this.centerX - b.x) + Math.PI / 2;
          b.sprite.setPosition(b.x, b.y).setRotation(b.angleRad).setScale(spriteScale);
          b.hitZone.setPosition(b.x, b.y);
          b.nameText.setPosition(b.x, b.y + 34 * (spriteScale / 0.3));
          b.statusText.setPosition(b.x, b.y - 34 * (spriteScale / 0.3));
        }
      }
    }
    layoutBoardroomSeats() {
      const rx = 250 * this.boardScale;
      const ry = 148 * this.boardScale;
      const spriteScale = 0.36 * this.boardScale;
      for (const seat of this.seats) {
        seat.x = this.centerX + seat.cfg.nx * rx;
        seat.y = this.centerY + seat.cfg.ny * ry;
        seat.angleRad = seat.cfg.ny < 0 ? Math.PI : 0;
        seat.sprite?.setPosition(seat.x, seat.y).setRotation(seat.angleRad).setScale(spriteScale);
        seat.ring?.setPosition(seat.x, seat.y).setScale(Math.max(0.75, this.boardScale));
        seat.hitZone?.setPosition(seat.x, seat.y);
        const labelDir = seat.cfg.ny < 0 ? -1 : 1;
        seat.nameText?.setPosition(seat.x, seat.y + labelDir * 44 * this.boardScale);
        seat.voteText?.setPosition(seat.x, seat.y - labelDir * 36 * this.boardScale);
        seat.panicBadge?.setPosition(seat.x, seat.y - labelDir * 58 * this.boardScale);
      }
    }
    update(_time, deltaMs) {
      if (this.paused) return;
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.simTime += dt;
      if (this.scenario.kind === "boardroom") {
        this.updateBoardroom(dt);
      } else {
        this.updatePlaza(dt);
      }
      this.drawDynamicVectors();
    }
    updateBoardroom(dt) {
      for (const seat of this.seats) {
        if (seat.role === "empty" && seat.ring) {
          const pulse = 1 + Math.sin(this.simTime * 5.2) * 0.1;
          seat.ring.setScale(Math.max(0.75, this.boardScale) * pulse);
        }
        if (seat.panicking && seat.sprite) {
          seat.sprite.x = seat.x + Math.sin(this.simTime * 55) * 4.5;
          seat.sprite.y = seat.y + Math.cos(this.simTime * 48) * 2.5;
        } else if (seat.sprite) {
          seat.sprite.x = seat.x;
          seat.sprite.y = seat.y;
        }
      }
      if (this.phase === "boardroom_place" && (this.scenario.pressureRatePerSec ?? 0) > 0) {
        this.pressurePercent = Math.min(
          100,
          this.pressurePercent + (this.scenario.pressureRatePerSec ?? 0) * dt
        );
        this.syncHud();
        if (this.pressurePercent >= 100) {
          this.failScenario();
          return;
        }
      }
      if (this.phase === "boardroom_panic") {
        this.panicTimer -= dt;
        if (this.panicTimer <= 0) {
          this.audio.playSfx("sfx_flip");
          for (const seat of this.seats) {
            if (this.activePanicClusters.has(seat.cfg.cluster)) {
              seat.panicking = false;
              seat.flipped = true;
              seat.panicBadge?.setVisible(false);
              seat.sprite?.clearTint();
              seat.voteText?.setText(seat.cfg.honestVoteLabel);
              seat.voteText?.setStyle({ backgroundColor: "#13786b", color: "#ffffff" });
            }
          }
          this.activePanicClusters.clear();
          const allFlipped = this.seats.filter((s) => s.role !== "empty").every((s) => s.flipped);
          if (allFlipped) {
            this.phase = "boardroom_flipped";
            this.flipDelayTimer = 1.1;
            this.syncHud(
              "<strong>Influence Flipped!</strong> Honest evidence broke conformity across the whole table!"
            );
          } else {
            this.phase = "boardroom_place";
            this.syncHud(
              "<strong>Cluster Flipped!</strong> Now place your next Dissenter to break the remaining groupthink cluster!"
            );
          }
        }
      } else if (this.phase === "boardroom_flipped") {
        this.flipDelayTimer -= dt;
        if (this.flipDelayTimer <= 0) {
          this.completeScenario();
        }
      }
    }
    updatePlaza(dt) {
      for (const b of this.bystanders) {
        if (this.phase === "plaza_rhythm" && b.assignedRole && this.rhythm.crowdSynced) {
          const beatPhase = this.rhythm.elapsedSec / this.rhythm.beatIntervalSec * Math.PI * 2;
          const stepIn = Math.max(0, Math.sin(beatPhase)) * 18;
          const dirX = Math.cos(import_phaser2.default.Math.DegToRad(b.cfg.angleDeg));
          const dirY = Math.sin(import_phaser2.default.Math.DegToRad(b.cfg.angleDeg));
          b.x = b.baseX - dirX * stepIn;
          b.y = b.baseY - dirY * stepIn;
        } else {
          const sway = Math.sin(this.simTime * 2.2 + b.pulseOffset) * 2.5;
          b.x = b.baseX + sway;
          b.y = b.baseY;
        }
        b.sprite.setPosition(b.x, b.y);
        b.hitZone.setPosition(b.x, b.y);
        b.nameText.setPosition(b.x, b.y + 34);
        b.statusText.setPosition(b.x, b.y - 34);
      }
      if (this.syncRippleAlpha > 0) {
        this.syncRippleRadius += 260 * dt;
        this.syncRippleAlpha = Math.max(0, this.syncRippleAlpha - 1.5 * dt);
      }
      if (this.phase === "plaza_rhythm" && this.rhythm.active) {
        this.rhythm.elapsedSec += dt;
        const interval = this.rhythm.beatIntervalSec;
        const missedTime = this.nextBeatIndexToJudge * interval + 0.21;
        if (this.rhythm.elapsedSec > missedTime) {
          if (!this.beatJudgedSet.has(this.nextBeatIndexToJudge)) {
            this.beatJudgedSet.add(this.nextBeatIndexToJudge);
            this.triggerRhythmMiss("A beat passed unhit\u2014helpers paused! Hit the next beat to get back in sync.");
          }
          this.nextBeatIndexToJudge += 1;
        }
        const currentBeatFloat = this.rhythm.elapsedSec / interval;
        const startBeat = Math.max(1, Math.floor(currentBeatFloat) - 1);
        const offsets = [];
        for (let i = startBeat; i <= startBeat + 4; i++) {
          if (this.beatJudgedSet.has(i)) continue;
          const diffBeats = i - currentBeatFloat;
          const normalized = diffBeats / 1.8;
          if (normalized >= -0.6 && normalized <= 1.1) {
            offsets.push(normalized);
          }
        }
        this.rhythm.beatOffsets = offsets;
        this.hud.updateRhythmPanel(this.rhythm);
      }
    }
    drawDynamicVectors() {
      this.arrowGfx.clear();
      this.fxGfx.clear();
      if (this.scenario.kind === "boardroom") {
        const hesitants = this.seats.filter((s) => s.cfg.initialRole === "hesitant");
        const dissenters = this.seats.filter((s) => s.role === "dissenter");
        for (const h of hesitants) {
          const peers = this.seats.filter(
            (s) => s.cfg.cluster === h.cfg.cluster && s.cfg.initialRole === "conformist"
          );
          for (const p of peers) {
            if (p.flipped) {
              this.drawInfluenceArrow(p.x, p.y, h.x, h.y, 1875084, 0.85, true);
            } else if (p.panicking) {
              this.drawInfluenceArrow(p.x, p.y, h.x, h.y, 15312933, 0.9, false);
            } else {
              this.drawInfluenceArrow(p.x, p.y, h.x, h.y, 15029067, 0.85, false);
            }
          }
        }
        for (const d of dissenters) {
          const ringR = 32 + this.simTime * 55 % 42;
          const alpha = Math.max(0, 1 - (ringR - 32) / 42) * 0.65;
          this.fxGfx.lineStyle(3, 1875084, alpha);
          this.fxGfx.strokeCircle(d.x, d.y, ringR);
          for (const target of this.seats) {
            if (target !== d && target.cfg.cluster === d.cfg.cluster && target.role !== "empty") {
              this.drawInfluenceArrow(d.x, d.y, target.x, target.y, 1875084, 0.95, true);
            }
          }
        }
      } else {
        const alertR = 36 + Math.sin(this.simTime * 5) * 6;
        this.arrowGfx.lineStyle(
          3,
          this.phase === "plaza_rhythm" && this.rhythm.crowdSynced ? 1875084 : 15029067,
          0.75
        );
        this.arrowGfx.strokeCircle(this.centerX, this.centerY, alertR);
        if (this.syncRippleAlpha > 0) {
          this.fxGfx.lineStyle(5, this.syncRippleColor, this.syncRippleAlpha);
          this.fxGfx.strokeCircle(this.centerX, this.centerY, this.syncRippleRadius);
        }
        for (const b of this.bystanders) {
          if (b.assignedRole) {
            const activeSync = this.phase !== "plaza_rhythm" || this.rhythm.crowdSynced;
            const color = activeSync ? b.assignedRole.colorInt : 6583435;
            this.drawInfluenceArrow(b.x, b.y, this.centerX, this.centerY, color, activeSync ? 0.92 : 0.45, activeSync);
          } else {
            const dr = 34 + Math.sin(this.simTime * 2.5 + b.pulseOffset) * 4;
            this.arrowGfx.lineStyle(2, 9741240, 0.55);
            this.arrowGfx.strokeCircle(b.x, b.y, dr);
          }
        }
      }
    }
    drawInfluenceArrow(x1, y1, x2, y2, color, alpha, positive) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      if (dist < 40) return;
      const ux = dx / dist;
      const uy = dy / dist;
      const startX = x1 + ux * 36;
      const startY = y1 + uy * 36;
      const endX = x2 - ux * 38;
      const endY = y2 - uy * 38;
      this.arrowGfx.lineStyle(4, color, alpha);
      this.arrowGfx.lineBetween(startX, startY, endX, endY);
      const t = this.simTime * (positive ? 1.4 : 0.9) % 1;
      const midX = import_phaser2.default.Math.Linear(startX, endX, t);
      const midY = import_phaser2.default.Math.Linear(startY, endY, t);
      this.drawChevron(midX, midY, Math.atan2(dy, dx), 8, color, alpha);
      this.drawChevron(endX, endY, Math.atan2(dy, dx), 10, color, alpha);
    }
    drawChevron(x, y, angle, size, color, alpha) {
      const a1 = angle + Math.PI * 0.78;
      const a2 = angle - Math.PI * 0.78;
      this.arrowGfx.lineStyle(3.5, color, alpha);
      this.arrowGfx.lineBetween(x, y, x + Math.cos(a1) * size, y + Math.sin(a1) * size);
      this.arrowGfx.lineBetween(x, y, x + Math.cos(a2) * size, y + Math.sin(a2) * size);
    }
    syncHud(objectiveOverride) {
      this.hud.updateHud(this.scenario, this.getSnapshot(), objectiveOverride);
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        level: this.scenarioIndex + 1,
        totalLevels: SCENARIOS.length,
        scenarioId: this.scenario.id,
        scenarioKind: this.scenario.kind,
        phase: this.phase,
        conceptModalOpen: this.phase === "concept_modal",
        dissenterTokensLeft: this.dissenterTokensLeft,
        pressurePercent: Math.round(this.pressurePercent),
        assignedRoles: this.assignedRoleIds.size,
        requiredRoles: this.scenario.requiredRoles?.length ?? 0,
        rhythmProgress: this.rhythm.active ? Math.round(this.rhythm.hits / Math.max(1, this.rhythm.targetHits) * 100) : 0,
        rhythmCombo: this.rhythm.combo,
        crowdSynced: this.rhythm.crowdSynced,
        unlockedConcepts: Array.from(this.unlockedConcepts),
        player: { x: Math.round(this.centerX), y: Math.round(this.centerY) }
      };
    }
    setPaused(p) {
      this.paused = p;
    }
  };

  // src/main.ts
  function bootstrap() {
    const uiRoot = document.getElementById("ui-root");
    if (!uiRoot) throw new Error("Missing #ui-root");
    const audio = new LabAudio();
    void audio.preload();
    let phaserGame = null;
    const getLabScene = () => {
      if (!phaserGame) return null;
      const s = phaserGame.scene.getScene("LabScene");
      return s && s.scene.isActive() ? s : null;
    };
    const hud = new HudOverlay(uiRoot, {
      onStartGame: () => getLabScene()?.startGame(),
      onDismissConcept: () => getLabScene()?.dismissConcept(),
      onSelectRole: (roleId) => getLabScene()?.selectRole(roleId),
      onRhythmTap: () => getLabScene()?.triggerRhythmInput(),
      onNextLevel: () => getLabScene()?.nextLevel(),
      onRetryLevel: () => getLabScene()?.retryLevel(),
      onReplayAll: () => getLabScene()?.replayAll(),
      onToggleMute: () => audio.toggleMute()
    });
    hud.setMutedLabel(audio.isMuted());
    const config = {
      type: import_phaser3.default.AUTO,
      parent: "game-container",
      backgroundColor: "#1c2c40",
      scale: {
        mode: import_phaser3.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [BootScene, LabScene],
      callbacks: {
        preBoot: (game) => {
          game.registry.set("labAudio", audio);
          game.registry.set("hudOverlay", hud);
        }
      }
    };
    phaserGame = new import_phaser3.default.Game(config);
    const fallbackState = {
      screen: "title",
      score: 0,
      lives: 3,
      level: 1,
      totalLevels: 4,
      scenarioId: "lab_1_asch_tutorial",
      scenarioKind: "boardroom",
      phase: "title",
      conceptModalOpen: false,
      dissenterTokensLeft: 1,
      pressurePercent: 0,
      assignedRoles: 0,
      requiredRoles: 0,
      rhythmProgress: 0,
      rhythmCombo: 0,
      crowdSynced: true,
      unlockedConcepts: [],
      player: { x: 640, y: 360 }
    };
    window.game = {
      get state() {
        return getLabScene()?.getSnapshot() ?? fallbackState;
      },
      sim(seconds) {
        const scene = getLabScene();
        if (!scene) return;
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      startGame() {
        getLabScene()?.startGame();
      },
      dismissConcept() {
        getLabScene()?.dismissConcept();
      },
      loadLevel(index) {
        getLabScene()?.loadLevel(index);
      },
      triggerRhythmInput() {
        getLabScene()?.triggerRhythmInput();
      },
      pause() {
        getLabScene()?.setPaused(true);
      },
      resume() {
        getLabScene()?.setPaused(false);
      }
    };
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUFCa3FDdi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvY29uY2VwdHMudHMiLCAiLi4vc3JjL3VpL0h1ZE92ZXJsYXkudHMiLCAiLi4vc3JjL3NjZW5lcy9Cb290U2NlbmUudHMiLCAiLi4vc3JjL3NjZW5lcy9MYWJTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9zY2VuYXJpb3MudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEh1ZE92ZXJsYXkgfSBmcm9tICcuL3VpL0h1ZE92ZXJsYXknO1xuaW1wb3J0IHsgQm9vdFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQm9vdFNjZW5lJztcbmltcG9ydCB7IExhYlNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTGFiU2NlbmUnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGVTbmFwc2hvdCB9IGZyb20gJy4vdHlwZXMnO1xuXG5mdW5jdGlvbiBib290c3RyYXAoKTogdm9pZCB7XG4gIGNvbnN0IHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290Jyk7XG4gIGlmICghdWlSb290KSB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI3VpLXJvb3QnKTtcblxuICBjb25zdCBhdWRpbyA9IG5ldyBMYWJBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBsZXQgcGhhc2VyR2FtZTogUGhhc2VyLkdhbWUgfCBudWxsID0gbnVsbDtcbiAgY29uc3QgZ2V0TGFiU2NlbmUgPSAoKTogTGFiU2NlbmUgfCBudWxsID0+IHtcbiAgICBpZiAoIXBoYXNlckdhbWUpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHMgPSBwaGFzZXJHYW1lLnNjZW5lLmdldFNjZW5lKCdMYWJTY2VuZScpO1xuICAgIHJldHVybiBzICYmIHMuc2NlbmUuaXNBY3RpdmUoKSA/IChzIGFzIExhYlNjZW5lKSA6IG51bGw7XG4gIH07XG5cbiAgY29uc3QgaHVkID0gbmV3IEh1ZE92ZXJsYXkodWlSb290LCB7XG4gICAgb25TdGFydEdhbWU6ICgpID0+IGdldExhYlNjZW5lKCk/LnN0YXJ0R2FtZSgpLFxuICAgIG9uRGlzbWlzc0NvbmNlcHQ6ICgpID0+IGdldExhYlNjZW5lKCk/LmRpc21pc3NDb25jZXB0KCksXG4gICAgb25TZWxlY3RSb2xlOiAocm9sZUlkKSA9PiBnZXRMYWJTY2VuZSgpPy5zZWxlY3RSb2xlKHJvbGVJZCksXG4gICAgb25SaHl0aG1UYXA6ICgpID0+IGdldExhYlNjZW5lKCk/LnRyaWdnZXJSaHl0aG1JbnB1dCgpLFxuICAgIG9uTmV4dExldmVsOiAoKSA9PiBnZXRMYWJTY2VuZSgpPy5uZXh0TGV2ZWwoKSxcbiAgICBvblJldHJ5TGV2ZWw6ICgpID0+IGdldExhYlNjZW5lKCk/LnJldHJ5TGV2ZWwoKSxcbiAgICBvblJlcGxheUFsbDogKCkgPT4gZ2V0TGFiU2NlbmUoKT8ucmVwbGF5QWxsKCksXG4gICAgb25Ub2dnbGVNdXRlOiAoKSA9PiBhdWRpby50b2dnbGVNdXRlKCksXG4gIH0pO1xuICBodWQuc2V0TXV0ZWRMYWJlbChhdWRpby5pc011dGVkKCkpO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzFjMmM0MCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtCb290U2NlbmUsIExhYlNjZW5lXSxcbiAgICBjYWxsYmFja3M6IHtcbiAgICAgIHByZUJvb3Q6IChnYW1lKSA9PiB7XG4gICAgICAgIGdhbWUucmVnaXN0cnkuc2V0KCdsYWJBdWRpbycsIGF1ZGlvKTtcbiAgICAgICAgZ2FtZS5yZWdpc3RyeS5zZXQoJ2h1ZE92ZXJsYXknLCBodWQpO1xuICAgICAgfSxcbiAgICB9LFxuICB9O1xuXG4gIHBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICBjb25zdCBmYWxsYmFja1N0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCA9IHtcbiAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgc2NvcmU6IDAsXG4gICAgbGl2ZXM6IDMsXG4gICAgbGV2ZWw6IDEsXG4gICAgdG90YWxMZXZlbHM6IDQsXG4gICAgc2NlbmFyaW9JZDogJ2xhYl8xX2FzY2hfdHV0b3JpYWwnLFxuICAgIHNjZW5hcmlvS2luZDogJ2JvYXJkcm9vbScsXG4gICAgcGhhc2U6ICd0aXRsZScsXG4gICAgY29uY2VwdE1vZGFsT3BlbjogZmFsc2UsXG4gICAgZGlzc2VudGVyVG9rZW5zTGVmdDogMSxcbiAgICBwcmVzc3VyZVBlcmNlbnQ6IDAsXG4gICAgYXNzaWduZWRSb2xlczogMCxcbiAgICByZXF1aXJlZFJvbGVzOiAwLFxuICAgIHJoeXRobVByb2dyZXNzOiAwLFxuICAgIHJoeXRobUNvbWJvOiAwLFxuICAgIGNyb3dkU3luY2VkOiB0cnVlLFxuICAgIHVubG9ja2VkQ29uY2VwdHM6IFtdLFxuICAgIHBsYXllcjogeyB4OiA2NDAsIHk6IDM2MCB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICByZXR1cm4gZ2V0TGFiU2NlbmUoKT8uZ2V0U25hcHNob3QoKSA/PyBmYWxsYmFja1N0YXRlO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgY29uc3Qgc2NlbmUgPSBnZXRMYWJTY2VuZSgpO1xuICAgICAgaWYgKCFzY2VuZSkgcmV0dXJuO1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgICAgZ2V0TGFiU2NlbmUoKT8uc3RhcnRHYW1lKCk7XG4gICAgfSxcbiAgICBkaXNtaXNzQ29uY2VwdCgpOiB2b2lkIHtcbiAgICAgIGdldExhYlNjZW5lKCk/LmRpc21pc3NDb25jZXB0KCk7XG4gICAgfSxcbiAgICBsb2FkTGV2ZWwoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgICAgZ2V0TGFiU2NlbmUoKT8ubG9hZExldmVsKGluZGV4KTtcbiAgICB9LFxuICAgIHRyaWdnZXJSaHl0aG1JbnB1dCgpOiB2b2lkIHtcbiAgICAgIGdldExhYlNjZW5lKCk/LnRyaWdnZXJSaHl0aG1JbnB1dCgpO1xuICAgIH0sXG4gICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICBnZXRMYWJTY2VuZSgpPy5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICBnZXRMYWJTY2VuZSgpPy5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gIH07XG59XG5cbmlmIChkb2N1bWVudC5yZWFkeVN0YXRlID09PSAnbG9hZGluZycpIHtcbiAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsIGJvb3RzdHJhcCk7XG59IGVsc2Uge1xuICBib290c3RyYXAoKTtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3NmeF9jbGljaydcbiAgfCAnc2Z4X3BvcHVwJ1xuICB8ICdzZnhfcGxhY2UnXG4gIHwgJ3NmeF9wYW5pYydcbiAgfCAnc2Z4X2ZsaXAnXG4gIHwgJ3NmeF9hc3NpZ24nXG4gIHwgJ3NmeF9iZWF0X2hpdCdcbiAgfCAnc2Z4X2JlYXRfbWlzcydcbiAgfCAnc2Z4X3dpbic7XG5cbmV4cG9ydCB0eXBlIEJnbUtleSA9ICdiZ21fbGFiJyB8ICdiZ21fcmh5dGhtJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgY3VycmVudEJnbTogQmdtS2V5IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZGVzaXJlZEJnbTogQmdtS2V5ID0gJ2JnbV9sYWInO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zMixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZmxpcF90aGVfY3Jvd2RfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgICBiZ21fbGFiOiAnYXNzZXRzL2F1ZGlvL2JnbV9sYWIubXAzJyxcbiAgICAgICAgYmdtX3JoeXRobTogJ2Fzc2V0cy9hdWRpby9iZ21fcmh5dGhtLm1wMycsXG4gICAgICAgIHNmeF9jbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgICAgc2Z4X3BvcHVwOiAnYXNzZXRzL2F1ZGlvL3NmeF9wb3B1cC53YXYnLFxuICAgICAgICBzZnhfcGxhY2U6ICdhc3NldHMvYXVkaW8vc2Z4X3BsYWNlLndhdicsXG4gICAgICAgIHNmeF9wYW5pYzogJ2Fzc2V0cy9hdWRpby9zZnhfcGFuaWMud2F2JyxcbiAgICAgICAgc2Z4X2ZsaXA6ICdhc3NldHMvYXVkaW8vc2Z4X2ZsaXAud2F2JyxcbiAgICAgICAgc2Z4X2Fzc2lnbjogJ2Fzc2V0cy9hdWRpby9zZnhfYXNzaWduLndhdicsXG4gICAgICAgIHNmeF9iZWF0X2hpdDogJ2Fzc2V0cy9hdWRpby9zZnhfYmVhdF9oaXQud2F2JyxcbiAgICAgICAgc2Z4X2JlYXRfbWlzczogJ2Fzc2V0cy9hdWRpby9zZnhfYmVhdF9taXNzLndhdicsXG4gICAgICAgIHNmeF93aW46ICdhc3NldHMvYXVkaW8vc2Z4X3dpbi53YXYnLFxuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaW4gaGVhZGxlc3Mgb3IgcmVzdHJpY3RlZCBhdWRpbyBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnQoKTogdm9pZCB7XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICAgIHRoaXMucGxheUJnbSh0aGlzLmRlc2lyZWRCZ20pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1dG9wbGF5IGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5QmdtKGtleTogQmdtS2V5KTogdm9pZCB7XG4gICAgdGhpcy5kZXNpcmVkQmdtID0ga2V5O1xuICAgIGlmICghdGhpcy5tYW5hZ2VyLmNvbnRleHQpIHJldHVybjtcbiAgICBpZiAodGhpcy5jdXJyZW50QmdtID09PSBrZXkpIHJldHVybjtcbiAgICB0aGlzLmN1cnJlbnRCZ20gPSBrZXk7XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKGtleSwgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDM1MCB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Z4KGtleTogU2Z4S2V5LCByYXRlID0gMS4wKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLm1hbmFnZXIuY29udGV4dCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgcmF0ZSwgaml0dGVyOiAwLjAzIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0Q2FyZCwgQ29uY2VwdElkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRDYXJkPiA9IHtcbiAgY29uZm9ybWl0eToge1xuICAgIGlkOiAnY29uZm9ybWl0eScsXG4gICAgYmFkZ2U6ICdQc3ljaCBDb25jZXB0IDEgXHUyMDIyIEFzY2ggRWZmZWN0JyxcbiAgICB0aXRsZTogJ0NvbmZvcm1pdHkgUHJlc3N1cmUnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdJbiBTb2xvbW9uIEFzY2hcdTIwMTlzIGNsYXNzaWMgbGluZSB0ZXN0LCBwZW9wbGUgb2Z0ZW4gYWdyZWVkIHdpdGggYW4gb2J2aW91c2x5IHdyb25nIGFuc3dlciBqdXN0IHRvIGZpdCBpbiB3aXRoIHRoZSBjcm93ZC4gU29jaWFsIHByZXNzdXJlIG51ZGdlcyB1cyB0byBkb3VidCBvdXIgb3duIGV5ZXMgd2hlbiBldmVyeW9uZSBlbHNlIGFncmVlcy4nLFxuICAgIHJlYWxXb3JsZFNraWxsOlxuICAgICAgJ05vdGljZSB3aGVuIHlvdSBhcmUgYWdyZWVpbmcganVzdCB0byBhdm9pZCBmZWVsaW5nIGF3a3dhcmQuIFRydXN0IHRoZSBldmlkZW5jZSBpbiBmcm9udCBvZiB5b3VcdTIwMTRhbmQgcmVtZW1iZXIgdGhhdCBqdXN0IE9ORSBob25lc3QgYWxseSBjdXRzIGNvbmZvcm1pdHkgZHJhbWF0aWNhbGx5IScsXG4gIH0sXG4gIGRpc3NlbnRlcjoge1xuICAgIGlkOiAnZGlzc2VudGVyJyxcbiAgICBiYWRnZTogJ0xhYiBBY3Rpb24gXHUyMDIyIEFsbHkgUG93ZXInLFxuICAgIHRpdGxlOiAnVGhlIEluZGVwZW5kZW50IERpc3NlbnRlcicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1Jlc2VhcmNoIHNob3dzIHRoYXQgd2hlbiBldmVuIG9uZSBwZXJzb24gc3BlYWtzIHVwIGNhbG1seSBhbmQgaG9uZXN0bHksIHRoZSBzcGVsbCBvZiB1bmFuaW1pdHkgc2hhdHRlcnMuIFN1ZGRlbmx5IHRoZSBtYWpvcml0eSBwYXVzZXMsIGRvdWJsZS1jaGVja3MgdGhlIGZhY3RzLCBhbmQgaGVzaXRhbnQgdm9pY2VzIGZlZWwgc2FmZSB0byBzcGVhay4nLFxuICAgIHJlYWxXb3JsZFNraWxsOlxuICAgICAgJ1lvdSBkb25cdTIwMTl0IG5lZWQgYSB3aG9sZSBjcm93ZCB0byBjaGFuZ2UgYSByb29tLiBCZWluZyB0aGUgZmlyc3QgcG9saXRlLCBmYWN0LWJhc2VkIHZvaWNlIGdpdmVzIGV2ZXJ5b25lIGVsc2UgcGVybWlzc2lvbiB0byBiZSBob25lc3QgdG9vLicsXG4gIH0sXG4gIGdyb3VwdGhpbms6IHtcbiAgICBpZDogJ2dyb3VwdGhpbmsnLFxuICAgIGJhZGdlOiAnUHN5Y2ggQ29uY2VwdCAyIFx1MjAyMiBCb2FyZHJvb21zJyxcbiAgICB0aXRsZTogJ0dyb3VwdGhpbmsnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdHcm91cHRoaW5rIGhhcHBlbnMgd2hlbiBhIHRlYW0gY2FyZXMgbW9yZSBhYm91dCBxdWljayBhZ3JlZW1lbnQgYW5kIGhhcm1vbnkgdGhhbiBjaGVja2luZyBmYWN0cy4gV2FybmluZyBzaWducyBnZXQgYnJ1c2hlZCBhc2lkZSB1bnRpbCBzb21lb25lIGNoYWxsZW5nZXMgdGhlIHJvb20gd2l0aCBjbGVhciBldmlkZW5jZS4nLFxuICAgIHJlYWxXb3JsZFNraWxsOlxuICAgICAgJ0luIHNjaG9vbCBwcm9qZWN0cywgY2x1YnMsIG9yIG1lZXRpbmdzLCBhcHBvaW50IGEgZnJpZW5kbHkgXHUyMDFDZmFjdC1jaGVja2VyXHUyMDFEIHdob3NlIGpvYiBpcyB0byBhc2sgXHUyMDFDV2hhdCBjb3VsZCBnbyB3cm9uZz9cdTIwMUQgYmVmb3JlIHRoZSBncm91cCB2b3Rlcy4nLFxuICB9LFxuICBieXN0YW5kZXJfZWZmZWN0OiB7XG4gICAgaWQ6ICdieXN0YW5kZXJfZWZmZWN0JyxcbiAgICBiYWRnZTogJ1BzeWNoIENvbmNlcHQgMyBcdTIwMjIgRW1lcmdlbmNpZXMnLFxuICAgIHRpdGxlOiAnQnlzdGFuZGVyIEVmZmVjdCAmIERpZmZ1c2lvbiBvZiBSZXNwb25zaWJpbGl0eScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1doZW4gYW4gZW1lcmdlbmN5IGhhcHBlbnMgaW4gYSBiaWcgY3Jvd2QsIGV2ZXJ5b25lIGFzc3VtZXMgc29tZW9uZSBlbHNlIHdpbGwgc3RlcCB1cFx1MjAxNHNvIHJlc3BvbnNpYmlsaXR5IHNwcmVhZHMgb3V0IChkaWZmdXNlcykgYW5kIG5vYm9keSBhY3RzIGF0IGFsbC4nLFxuICAgIHJlYWxXb3JsZFNraWxsOlxuICAgICAgJ05ldmVyIHllbGwgXHUyMDFDU29tZW9uZSBjYWxsIDkxMSFcdTIwMUQgSW5zdGVhZCwgcG9pbnQgdG8gT05FIHNwZWNpZmljIHBlcnNvbiwgbWFrZSBleWUgY29udGFjdCwgYW5kIGdpdmUgdGhlbSBvbmUgY2xlYXIgam9iOiBcdTIwMUNZb3UgaW4gdGhlIHRlYWwgamFja2V0XHUyMDE0Y2FsbCA5MTEgbm93IVx1MjAxRCcsXG4gIH0sXG4gIHJoeXRobV9zeW5jOiB7XG4gICAgaWQ6ICdyaHl0aG1fc3luYycsXG4gICAgYmFkZ2U6ICdMYWIgQWN0aW9uIFx1MjAyMiBUZWFtd29yaycsXG4gICAgdGl0bGU6ICdTeW5jaHJvbml6ZWQgRW1lcmdlbmN5IFJlc3BvbnNlJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnT25jZSBzcGVjaWZpYyByb2xlcyBhcmUgYXNzaWduZWQsIGNvb3JkaW5hdGVkIHRpbWluZyBrZWVwcyBldmVyeW9uZSBtb3ZpbmcgdG9nZXRoZXIgaW5zdGVhZCBvZiBmcmVlemluZyB1cC4gSGl0IGVhY2ggYmVhdCBjdWUgdG8ga2VlcCB0aGUgcmVzY3VlIHRlYW0gaW4gc3luYyEnLFxuICAgIHJlYWxXb3JsZFNraWxsOlxuICAgICAgJ1N0YXkgc3RlYWR5IGFuZCBrZWVwIGNvbW11bmljYXRpbmcuIElmIHNvbWVvbmUgaGVzaXRhdGVzIG9yIGxvc2VzIGZvY3VzLCBhIGNsZWFyIGN1ZSBicmluZ3MgdGhlIHdob2xlIHRlYW0gcmlnaHQgYmFjayBpbnRvIGFjdGlvbi4nLFxuICB9LFxufTtcbiIsICJpbXBvcnQgeyBDT05DRVBUUyB9IGZyb20gJy4uL2RhdGEvY29uY2VwdHMnO1xuaW1wb3J0IHR5cGUge1xuICBDb25jZXB0Q2FyZCxcbiAgQ29uY2VwdElkLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgUGxhemFSb2xlRGVmLFxuICBSaHl0aG1TdGF0ZSxcbiAgU2NlbmFyaW9Db25maWcsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0R2FtZTogKCkgPT4gdm9pZDtcbiAgb25EaXNtaXNzQ29uY2VwdDogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RSb2xlOiAocm9sZUlkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uUmh5dGhtVGFwOiAoKSA9PiB2b2lkO1xuICBvbk5leHRMZXZlbDogKCkgPT4gdm9pZDtcbiAgb25SZXRyeUxldmVsOiAoKSA9PiB2b2lkO1xuICBvblJlcGxheUFsbDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkT3ZlcmxheSB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2I6IEh1ZENhbGxiYWNrcztcblxuICBwcml2YXRlIGh1ZFRvcEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUga2lja2VyRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFnZU5hbWVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjb3JlVmFsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuRWwhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBnbG9zc2FyeUJ0bkVsITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBvYmplY3RpdmVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJvdHRvbUVsITogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gQm9hcmRyb29tIG1ldGVyXG4gIHByaXZhdGUgYm9hcmRyb29tTWV0ZXJFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRva2Vuc0xhYmVsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwcmVzc3VyZVBjdEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcHJlc3N1cmVGaWxsRWwhOiBIVE1MRWxlbWVudDtcblxuICAvLyBQbGF6YSByb2xlIGJhclxuICBwcml2YXRlIHJvbGVCYXJFbCE6IEhUTUxFbGVtZW50O1xuXG4gIC8vIFJoeXRobSBwYW5lbFxuICBwcml2YXRlIHJoeXRobVBhbmVsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByaHl0aG1TdGF0dXNFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJoeXRobUNvbWJvRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByaHl0aG1Ob3Rlc0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmh5dGhtUHJvZ3Jlc3NUZXh0RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByaHl0aG1Qcm9ncmVzc0ZpbGxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJoeXRobVRhcEJ0bkVsITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgLy8gTW9kYWxzXG4gIHByaXZhdGUgdGl0bGVNb2RhbEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdE1vZGFsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZXN1bHRNb2RhbEVsITogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCwgY2FsbGJhY2tzOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPVxuICAgICAgdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiZcbiAgICAgIHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA9PT0gdHJ1ZTtcblxuICAgIHRoaXMuYnVpbGREb20oKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGREb20oKTogdm9pZCB7XG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtdG9wLXN0YWNrXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtdG9wIGhpZGRlblwiIGlkPVwiaHVkLXRvcFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC10aXRsZS1ncm91cFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1raWNrZXJcIiBpZD1cImh1ZC1raWNrZXJcIj5MQUIgMSBPRiA0PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1zdGFnZS1uYW1lXCIgaWQ9XCJodWQtc3RhZ2UtbmFtZVwiPlRoZSBMaW5lLUxlbmd0aCBWb3RlPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0c1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYmFkZ2VcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0LWxhYmVsXCI+U2NvcmU8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC12YWxcIiBpZD1cImh1ZC1zY29yZVwiPjA8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0blwiIGlkPVwiYnRuLWdsb3NzYXJ5XCIgdHlwZT1cImJ1dHRvblwiIGFyaWEtbGFiZWw9XCJMYWIgR2xvc3NhcnlcIj5HbG9zc2FyeTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImljb24tYnRuXCIgaWQ9XCJidG4tbXV0ZVwiIHR5cGU9XCJidXR0b25cIiBhcmlhLWxhYmVsPVwiVG9nZ2xlIEF1ZGlvXCI+U0ZYOiBPTjwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwib2JqZWN0aXZlLWJhbm5lciBoaWRkZW5cIiBpZD1cIm9iamVjdGl2ZS1iYW5uZXJcIj48L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLWJvdHRvbVwiIGlkPVwiaHVkLWJvdHRvbVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItY2FyZCBoaWRkZW5cIiBpZD1cImJvYXJkcm9vbS1tZXRlclwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxzcGFuIGlkPVwidG9rZW5zLWxhYmVsXCI+RGlzc2VudGVycyBSZWFkeTogMTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGlkPVwicHJlc3N1cmUtcGN0XCI+UGVlciBQcmVzc3VyZTogMCU8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLXRyYWNrXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItZmlsbFwiIGlkPVwicHJlc3N1cmUtZmlsbFwiIHN0eWxlPVwid2lkdGg6IDAlOyBiYWNrZ3JvdW5kOiAjZTU1MzRiO1wiPjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwicm9sZS1iYXIgaGlkZGVuXCIgaWQ9XCJyb2xlLWJhclwiPjwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJyaHl0aG0tcGFuZWwgaGlkZGVuXCIgaWQ9XCJyaHl0aG0tcGFuZWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmh5dGhtLXRvcFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyaHl0aG0tc3RhdHVzLXBpbGwgc3luY2VkXCIgaWQ9XCJyaHl0aG0tc3RhdHVzXCI+Q1JPV0QgU1lOQ0VEPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gaWQ9XCJyaHl0aG0tY29tYm9cIj5Db21ibzogMDwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmh5dGhtLWxhbmVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyaHl0aG0tem9uZVwiPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJoeXRobS1ub3Rlcy1sYXllclwiIGlkPVwicmh5dGhtLW5vdGVzXCI+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJoeXRobS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicmh5dGhtLXRhcC1idG5cIiBpZD1cImJ0bi1yaHl0aG0tdGFwXCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgICAgICAke3RoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1RBUCBCRUFUIScgOiAnU1lOQyBCRUFUIChTUEFDRSknfVxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmh5dGhtLXByb2dyZXNzLXdyYXBcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLWhlYWRlclwiIHN0eWxlPVwiY29sb3I6ICNmY2Y4ZWY7IG1hcmdpbi1ib3R0b206IDJweDtcIj5cbiAgICAgICAgICAgICAgICA8c3Bhbj5SZXNjdWUgU3luYzwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3BhbiBpZD1cInJoeXRobS1wcm9ncmVzcy10ZXh0XCI+MCAvIDg8L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItdHJhY2tcIiBzdHlsZT1cImJhY2tncm91bmQ6IHJnYmEoMjU1LDI1NSwyNTUsMC4xOCk7IGJvcmRlci1jb2xvcjogI2ZmZjtcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItZmlsbFwiIGlkPVwicmh5dGhtLXByb2dyZXNzLWZpbGxcIiBzdHlsZT1cIndpZHRoOiAwJTsgYmFja2dyb3VuZDogIzFjOWM4YztcIj48L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBUaXRsZSBPdmVybGF5IG92ZXIgbGl2ZSB3b3JsZCAtLT5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiIGlkPVwibW9kYWwtdGl0bGVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgdGl0bGUtY2FyZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGFnLXBpbGxcIj5Tb2NpYWwgUHN5Y2hvbG9neSBMYWI8L3NwYW4+XG4gICAgICAgICAgPGgxIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5GTElQIFRIRSBDUk9XRDwvaDE+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1zdWJ0aXRsZVwiPlxuICAgICAgICAgICAgU3RlcCBpbiBhcyBhIHNvY2lhbC1wc3ljaG9sb2d5IGZhY2lsaXRhdG9yISBCcmVhayBib2FyZHJvb20gPHN0cm9uZz5Hcm91cHRoaW5rPC9zdHJvbmc+IHdpdGggb25lIGJyYXZlIGRpc3NlbnRlciwgYW5kIGRlZmVhdCB0aGUgPHN0cm9uZz5CeXN0YW5kZXIgRWZmZWN0PC9zdHJvbmc+IGluIGEgY3Jvd2RlZCBjaXZpYyBwbGF6YS5cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtYm94XCIgc3R5bGU9XCJ0ZXh0LWFsaWduOiBsZWZ0O1wiPlxuICAgICAgICAgICAgPHN0cm9uZz5Ib3cgdG8gUGxheTo8L3N0cm9uZz48YnIvPlxuICAgICAgICAgICAgXHUyMDIyIDxzdHJvbmc+Qm9hcmRyb29tczo8L3N0cm9uZz4gQ2xpY2sgb3BlbiBzZWF0cyB0byBwbGFjZSBhbiBJbmRlcGVuZGVudCBEaXNzZW50ZXIgYW5kIGZsaXAgcGVlciBwcmVzc3VyZS48YnIvPlxuICAgICAgICAgICAgXHUyMDIyIDxzdHJvbmc+Q2l2aWMgUGxhemFzOjwvc3Ryb25nPiBBc3NpZ24gc3BlY2lmaWMgZW1lcmdlbmN5IHJvbGVzLCB0aGVuIGhpdCB0aGUgcmh5dGhtIGJlYXQgdG8gY29vcmRpbmF0ZSB0aGUgcmVzY3VlIVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJidG4tcm93XCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicHJpbWFyeS1idG5cIiBpZD1cImJ0bi1zdGFydC1nYW1lXCIgdHlwZT1cImJ1dHRvblwiPlN0YXJ0IEludGVyYWN0aXZlIExhYjwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICA8IS0tIENvbmNlcHQgUG9wLXVwIE1vZGFsIC0tPlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wIGhpZGRlblwiIGlkPVwibW9kYWwtY29uY2VwdFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiIGlkPVwiY29uY2VwdC1jYXJkLWlubmVyXCI+PC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPCEtLSBHbG9zc2FyeSBNb2RhbCAtLT5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcCBoaWRkZW5cIiBpZD1cIm1vZGFsLWdsb3NzYXJ5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0YWctcGlsbFwiPkZpZWxkIE5vdGVib29rPC9zcGFuPlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCIgc3R5bGU9XCJmb250LXNpemU6IDI2cHg7XCI+U29jaWFsIFBzeWNob2xvZ3kgR2xvc3Nhcnk8L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1saXN0XCIgaWQ9XCJnbG9zc2FyeS1saXN0XCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJ0bi1yb3dcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLWNsb3NlLWdsb3NzYXJ5XCIgdHlwZT1cImJ1dHRvblwiPkJhY2sgdG8gTGFiPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDwhLS0gU2NlbmFyaW8gQ29tcGxldGUgLyBSZXRyeSAvIFZpY3RvcnkgTW9kYWwgLS0+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3AgaGlkZGVuXCIgaWQ9XCJtb2RhbC1yZXN1bHRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiBpZD1cInJlc3VsdC1jYXJkLWlubmVyXCI+PC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5odWRUb3BFbCA9IHRoaXMucSgnI2h1ZC10b3AnKTtcbiAgICB0aGlzLmtpY2tlckVsID0gdGhpcy5xKCcjaHVkLWtpY2tlcicpO1xuICAgIHRoaXMuc3RhZ2VOYW1lRWwgPSB0aGlzLnEoJyNodWQtc3RhZ2UtbmFtZScpO1xuICAgIHRoaXMuc2NvcmVWYWxFbCA9IHRoaXMucSgnI2h1ZC1zY29yZScpO1xuICAgIHRoaXMubXV0ZUJ0bkVsID0gdGhpcy5xKCcjYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmdsb3NzYXJ5QnRuRWwgPSB0aGlzLnEoJyNidG4tZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMub2JqZWN0aXZlRWwgPSB0aGlzLnEoJyNvYmplY3RpdmUtYmFubmVyJyk7XG4gICAgdGhpcy5odWRCb3R0b21FbCA9IHRoaXMucSgnI2h1ZC1ib3R0b20nKTtcblxuICAgIHRoaXMuYm9hcmRyb29tTWV0ZXJFbCA9IHRoaXMucSgnI2JvYXJkcm9vbS1tZXRlcicpO1xuICAgIHRoaXMudG9rZW5zTGFiZWxFbCA9IHRoaXMucSgnI3Rva2Vucy1sYWJlbCcpO1xuICAgIHRoaXMucHJlc3N1cmVQY3RFbCA9IHRoaXMucSgnI3ByZXNzdXJlLXBjdCcpO1xuICAgIHRoaXMucHJlc3N1cmVGaWxsRWwgPSB0aGlzLnEoJyNwcmVzc3VyZS1maWxsJyk7XG5cbiAgICB0aGlzLnJvbGVCYXJFbCA9IHRoaXMucSgnI3JvbGUtYmFyJyk7XG5cbiAgICB0aGlzLnJoeXRobVBhbmVsRWwgPSB0aGlzLnEoJyNyaHl0aG0tcGFuZWwnKTtcbiAgICB0aGlzLnJoeXRobVN0YXR1c0VsID0gdGhpcy5xKCcjcmh5dGhtLXN0YXR1cycpO1xuICAgIHRoaXMucmh5dGhtQ29tYm9FbCA9IHRoaXMucSgnI3JoeXRobS1jb21ibycpO1xuICAgIHRoaXMucmh5dGhtTm90ZXNFbCA9IHRoaXMucSgnI3JoeXRobS1ub3RlcycpO1xuICAgIHRoaXMucmh5dGhtUHJvZ3Jlc3NUZXh0RWwgPSB0aGlzLnEoJyNyaHl0aG0tcHJvZ3Jlc3MtdGV4dCcpO1xuICAgIHRoaXMucmh5dGhtUHJvZ3Jlc3NGaWxsRWwgPSB0aGlzLnEoJyNyaHl0aG0tcHJvZ3Jlc3MtZmlsbCcpO1xuICAgIHRoaXMucmh5dGhtVGFwQnRuRWwgPSB0aGlzLnEoJyNidG4tcmh5dGhtLXRhcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy50aXRsZU1vZGFsRWwgPSB0aGlzLnEoJyNtb2RhbC10aXRsZScpO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsRWwgPSB0aGlzLnEoJyNtb2RhbC1jb25jZXB0Jyk7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsRWwgPSB0aGlzLnEoJyNtb2RhbC1nbG9zc2FyeScpO1xuICAgIHRoaXMucmVzdWx0TW9kYWxFbCA9IHRoaXMucSgnI21vZGFsLXJlc3VsdCcpO1xuXG4gICAgLy8gQmluZGluZ3NcbiAgICB0aGlzLnEoJyNidG4tc3RhcnQtZ2FtZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVCdG5FbC50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NGWDogT0ZGJyA6ICdTRlg6IE9OJztcbiAgICB9KTtcblxuICAgIHRoaXMuZ2xvc3NhcnlCdG5FbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5xKCcjYnRuLWNsb3NlLWdsb3NzYXJ5JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWxFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmh5dGhtVGFwQnRuRWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZXYpID0+IHtcbiAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBldi5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHRoaXMuY2Iub25SaHl0aG1UYXAoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcShzZWw6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBlbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKHNlbCk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIEhVRCBlbGVtZW50OiAke3NlbH1gKTtcbiAgICByZXR1cm4gZWwgYXMgSFRNTEVsZW1lbnQ7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWRMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bkVsLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU0ZYOiBPRkYnIDogJ1NGWDogT04nO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlTW9kYWxFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMub2JqZWN0aXZlRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5ib2FyZHJvb21NZXRlckVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucm9sZUJhckVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucmh5dGhtUGFuZWxFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVzdWx0TW9kYWxFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlVGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU1vZGFsRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRUb3BFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm9iamVjdGl2ZUVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dDb25jZXB0TW9kYWwoY2FyZDogQ29uY2VwdENhcmQpOiB2b2lkIHtcbiAgICBjb25zdCBpbm5lciA9IHRoaXMucSgnI2NvbmNlcHQtY2FyZC1pbm5lcicpO1xuICAgIGlubmVyLmlubmVySFRNTCA9IGBcbiAgICAgIDxzcGFuIGNsYXNzPVwidGFnLXBpbGxcIj4ke2NhcmQuYmFkZ2V9PC9zcGFuPlxuICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIiBzdHlsZT1cImZvbnQtc2l6ZTogMjhweDtcIj4ke2NhcmQudGl0bGV9PC9oMj5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJveFwiPiR7Y2FyZC5wbGFpbkRlZmluaXRpb259PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic2tpbGwtYm94XCI+XG4gICAgICAgIDxzdHJvbmc+UmVhbC1Xb3JsZCBMaWZlIFNraWxsPC9zdHJvbmc+XG4gICAgICAgICR7Y2FyZC5yZWFsV29ybGRTa2lsbH1cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImJ0bi1yb3dcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByaW1hcnktYnRuXCIgaWQ9XCJidG4tY29uY2VwdC1va1wiIHR5cGU9XCJidXR0b25cIj5Hb3QgSXQgXHUyMDE0IExldFx1MjAxOXMgVHJ5ITwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGlubmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tY29uY2VwdC1vaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25EaXNtaXNzQ29uY2VwdCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGhpZGVDb25jZXB0TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0TW9kYWxFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVHbG9zc2FyeSh1bmxvY2tlZDogQ29uY2VwdElkW10pOiB2b2lkIHtcbiAgICBjb25zdCBsaXN0ID0gdGhpcy5xKCcjZ2xvc3NhcnktbGlzdCcpO1xuICAgIGlmICh1bmxvY2tlZC5sZW5ndGggPT09IDApIHtcbiAgICAgIGxpc3QuaW5uZXJIVE1MID0gYDxwIGNsYXNzPVwibW9kYWwtc3VidGl0bGVcIj5QbGF5IHRocm91Z2ggc2NlbmFyaW9zIHRvIHVubG9jayBwc3ljaG9sb2d5IHRlcm1zITwvcD5gO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBsaXN0LmlubmVySFRNTCA9IHVubG9ja2VkXG4gICAgICAubWFwKChpZCkgPT4ge1xuICAgICAgICBjb25zdCBjID0gQ09OQ0VQVFNbaWRdO1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgICAgICA8aDQ+JHtjLnRpdGxlfTwvaDQ+XG4gICAgICAgICAgICA8cD4ke2MucGxhaW5EZWZpbml0aW9ufTwvcD5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlSHVkKFxuICAgIHNjZW5hcmlvOiBTY2VuYXJpb0NvbmZpZyxcbiAgICBzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QsXG4gICAgb2JqZWN0aXZlT3ZlcnJpZGU/OiBzdHJpbmdcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5raWNrZXJFbC50ZXh0Q29udGVudCA9IHNjZW5hcmlvLmtpY2tlcjtcbiAgICB0aGlzLnN0YWdlTmFtZUVsLnRleHRDb250ZW50ID0gc2NlbmFyaW8udGl0bGU7XG4gICAgdGhpcy5zY29yZVZhbEVsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLnNjb3JlKTtcbiAgICB0aGlzLm9iamVjdGl2ZUVsLmlubmVySFRNTCA9IG9iamVjdGl2ZU92ZXJyaWRlID8/IHNjZW5hcmlvLm9iamVjdGl2ZVRleHQ7XG5cbiAgICAvLyBCb2FyZHJvb20gbWV0ZXIgdmlzaWJpbGl0eVxuICAgIGNvbnN0IHNob3dCb2FyZHJvb21NZXRlciA9XG4gICAgICBzY2VuYXJpby5raW5kID09PSAnYm9hcmRyb29tJyAmJlxuICAgICAgKHN0YXRlLnBoYXNlID09PSAnYm9hcmRyb29tX3BsYWNlJyB8fFxuICAgICAgICBzdGF0ZS5waGFzZSA9PT0gJ2JvYXJkcm9vbV9wYW5pYycgfHxcbiAgICAgICAgc3RhdGUucGhhc2UgPT09ICdib2FyZHJvb21fZmxpcHBlZCcpO1xuXG4gICAgaWYgKHNob3dCb2FyZHJvb21NZXRlcikge1xuICAgICAgdGhpcy5ib2FyZHJvb21NZXRlckVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50b2tlbnNMYWJlbEVsLnRleHRDb250ZW50ID0gYERpc3NlbnRlcnMgUmVhZHk6ICR7c3RhdGUuZGlzc2VudGVyVG9rZW5zTGVmdH1gO1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChzdGF0ZS5wcmVzc3VyZVBlcmNlbnQpO1xuICAgICAgdGhpcy5wcmVzc3VyZVBjdEVsLnRleHRDb250ZW50ID1cbiAgICAgICAgc2NlbmFyaW8ucHJlc3N1cmVSYXRlUGVyU2VjID09PSAwXG4gICAgICAgICAgPyAnVHV0b3JpYWwgTW9kZSAoTm8gVGltZXIpJ1xuICAgICAgICAgIDogYFBlZXIgUHJlc3N1cmU6ICR7cGN0fSVgO1xuICAgICAgdGhpcy5wcmVzc3VyZUZpbGxFbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWluKDEwMCwgcGN0KX0lYDtcbiAgICAgIHRoaXMucHJlc3N1cmVGaWxsRWwuc3R5bGUuYmFja2dyb3VuZCA9XG4gICAgICAgIHN0YXRlLnBoYXNlID09PSAnYm9hcmRyb29tX2ZsaXBwZWQnXG4gICAgICAgICAgPyAnIzFjOWM4YydcbiAgICAgICAgICA6IHBjdCA+IDcwXG4gICAgICAgICAgICA/ICcjYzIzOTMyJ1xuICAgICAgICAgICAgOiAnI2U1NTM0Yic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYm9hcmRyb29tTWV0ZXJFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBQbGF6YSByb2xlIGJhciB2aXNpYmlsaXR5XG4gICAgaWYgKHNjZW5hcmlvLmtpbmQgPT09ICdwbGF6YScgJiYgc3RhdGUucGhhc2UgPT09ICdwbGF6YV9hc3NpZ24nKSB7XG4gICAgICB0aGlzLnJvbGVCYXJFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yb2xlQmFyRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gUGxhemEgcmh5dGhtIHBhbmVsIHZpc2liaWxpdHlcbiAgICBpZiAoc2NlbmFyaW8ua2luZCA9PT0gJ3BsYXphJyAmJiBzdGF0ZS5waGFzZSA9PT0gJ3BsYXphX3JoeXRobScpIHtcbiAgICAgIHRoaXMucmh5dGhtUGFuZWxFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yaHl0aG1QYW5lbEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJSb2xlQmFyKFxuICAgIHJvbGVzOiBQbGF6YVJvbGVEZWZbXSxcbiAgICBhc3NpZ25lZFJvbGVJZHM6IFNldDxzdHJpbmc+LFxuICAgIGFjdGl2ZVJvbGVJZDogc3RyaW5nIHwgbnVsbFxuICApOiB2b2lkIHtcbiAgICB0aGlzLnJvbGVCYXJFbC5pbm5lckhUTUwgPSByb2xlc1xuICAgICAgLm1hcCgocikgPT4ge1xuICAgICAgICBjb25zdCBpc0Fzc2lnbmVkID0gYXNzaWduZWRSb2xlSWRzLmhhcyhyLmlkKTtcbiAgICAgICAgY29uc3QgaXNBY3RpdmUgPSByLmlkID09PSBhY3RpdmVSb2xlSWQgJiYgIWlzQXNzaWduZWQ7XG4gICAgICAgIGNvbnN0IGNscyA9IGlzQXNzaWduZWQgPyAncm9sZS1jaGlwIGFzc2lnbmVkJyA6IGlzQWN0aXZlID8gJ3JvbGUtY2hpcCBhY3RpdmUnIDogJ3JvbGUtY2hpcCc7XG4gICAgICAgIGNvbnN0IHN1ZmZpeCA9IGlzQXNzaWduZWQgPyAnIFx1MjcxMycgOiAnJztcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiJHtjbHN9XCIgZGF0YS1yb2xlPVwiJHtyLmlkfVwiIHR5cGU9XCJidXR0b25cIiAke2lzQXNzaWduZWQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyb2xlLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke3IuY29sb3JIZXh9O1wiPjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPiR7ci5sYWJlbH0ke3N1ZmZpeH08L3NwYW4+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5yb2xlQmFyRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J1dHRvbltkYXRhLXJvbGVdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHJvbGVJZCA9IGJ0bi5kYXRhc2V0LnJvbGU7XG4gICAgICAgIGlmIChyb2xlSWQpIHRoaXMuY2Iub25TZWxlY3RSb2xlKHJvbGVJZCk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVSaHl0aG1QYW5lbChyaHl0aG06IFJoeXRobVN0YXRlKTogdm9pZCB7XG4gICAgaWYgKCFyaHl0aG0uYWN0aXZlKSByZXR1cm47XG5cbiAgICB0aGlzLnJoeXRobVN0YXR1c0VsLnRleHRDb250ZW50ID0gcmh5dGhtLmNyb3dkU3luY2VkXG4gICAgICA/ICdDUk9XRCBNT1ZJTkcgSU4gU1lOQydcbiAgICAgIDogJ1NUQUxMRUQgXHUyMDE0IFBBU1NJVkUgV0FJVElORyc7XG4gICAgdGhpcy5yaHl0aG1TdGF0dXNFbC5jbGFzc05hbWUgPSByaHl0aG0uY3Jvd2RTeW5jZWRcbiAgICAgID8gJ3JoeXRobS1zdGF0dXMtcGlsbCBzeW5jZWQnXG4gICAgICA6ICdyaHl0aG0tc3RhdHVzLXBpbGwgc3RhbGxlZCc7XG5cbiAgICB0aGlzLnJoeXRobUNvbWJvRWwudGV4dENvbnRlbnQgPSBgQ29tYm86ICR7cmh5dGhtLmNvbWJvfVx1MDBEN2A7XG4gICAgdGhpcy5yaHl0aG1Qcm9ncmVzc1RleHRFbC50ZXh0Q29udGVudCA9IGAke3JoeXRobS5oaXRzfSAvICR7cmh5dGhtLnRhcmdldEhpdHN9YDtcbiAgICBjb25zdCBwY3QgPSBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKHJoeXRobS5oaXRzIC8gTWF0aC5tYXgoMSwgcmh5dGhtLnRhcmdldEhpdHMpKSAqIDEwMCkpO1xuICAgIHRoaXMucmh5dGhtUHJvZ3Jlc3NGaWxsRWwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG5cbiAgICAvLyBSZW5kZXIgYmVhdCBub3RlcyBtb3ZpbmcgZnJvbSByaWdodCAoKzEpIHRvd2FyZCBjZW50ZXIgKDApIGFuZCBleGl0aW5nIGxlZnQgKC0xKVxuICAgIHRoaXMucmh5dGhtTm90ZXNFbC5pbm5lckhUTUwgPSByaHl0aG0uYmVhdE9mZnNldHNcbiAgICAgIC5tYXAoKG9mZnNldCkgPT4ge1xuICAgICAgICAvLyBNYXAgb2Zmc2V0IFstMC42NSAuLiAxLjBdIGludG8gcGVyY2VudGFnZSBbMTAlIC4uIDk1JV0gd2l0aCAwIGF0IDUwJVxuICAgICAgICBjb25zdCBsZWZ0UGN0ID0gNTAgKyBvZmZzZXQgKiA0ODtcbiAgICAgICAgaWYgKGxlZnRQY3QgPCA0IHx8IGxlZnRQY3QgPiA5NikgcmV0dXJuICcnO1xuICAgICAgICBjb25zdCBuZWFyID0gTWF0aC5hYnMob2Zmc2V0KSA8IDAuMTY7XG4gICAgICAgIGNvbnN0IGJnID0gbmVhciA/ICcjNGJlMGNjJyA6ICcjZTlhODI1JztcbiAgICAgICAgY29uc3Qgc2NhbGUgPSBuZWFyID8gMS4yIDogMS4wO1xuICAgICAgICByZXR1cm4gYDxkaXYgY2xhc3M9XCJyaHl0aG0tbm90ZVwiIHN0eWxlPVwibGVmdDoke2xlZnRQY3QudG9GaXhlZCgxKX0lOyBiYWNrZ3JvdW5kOiR7Ymd9OyB0cmFuc2Zvcm06dHJhbnNsYXRlKC01MCUsLTUwJSkgc2NhbGUoJHtzY2FsZX0pO1wiPjwvZGl2PmA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuICB9XG5cbiAgcHVibGljIHNob3dTY2VuYXJpb1Jlc3VsdChvcHRzOiB7XG4gICAgd29uOiBib29sZWFuO1xuICAgIGlzRmluYWxMZXZlbDogYm9vbGVhbjtcbiAgICB0aXRsZTogc3RyaW5nO1xuICAgIHRha2Vhd2F5OiBzdHJpbmc7XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgfSk6IHZvaWQge1xuICAgIGNvbnN0IGlubmVyID0gdGhpcy5xKCcjcmVzdWx0LWNhcmQtaW5uZXInKTtcbiAgICBjb25zdCBiYWRnZSA9IG9wdHMud29uXG4gICAgICA/IG9wdHMuaXNGaW5hbExldmVsXG4gICAgICAgID8gJ0FsbCBMYWJzIENvbXBsZXRlISdcbiAgICAgICAgOiAnU2NlbmFyaW8gQ29tcGxldGUhJ1xuICAgICAgOiAnUGVlciBQcmVzc3VyZSBXb24nO1xuXG4gICAgY29uc3QgYWN0aW9uSHRtbCA9IG9wdHMud29uXG4gICAgICA/IG9wdHMuaXNGaW5hbExldmVsXG4gICAgICAgID8gYDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLXJlcGxheS1hbGxcIiB0eXBlPVwiYnV0dG9uXCI+UGxheSBMYWIgQWdhaW48L2J1dHRvbj5gXG4gICAgICAgIDogYDxidXR0b24gY2xhc3M9XCJwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLW5leHQtbGV2ZWxcIiB0eXBlPVwiYnV0dG9uXCI+TmV4dCBTY2VuYXJpbyBcdTIxOTI8L2J1dHRvbj5gXG4gICAgICA6IGA8YnV0dG9uIGNsYXNzPVwicHJpbWFyeS1idG5cIiBpZD1cImJ0bi1yZXRyeS1sZXZlbFwiIHR5cGU9XCJidXR0b25cIj5UcnkgQWdhaW48L2J1dHRvbj5gO1xuXG4gICAgaW5uZXIuaW5uZXJIVE1MID0gYFxuICAgICAgPHNwYW4gY2xhc3M9XCJ0YWctcGlsbFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke29wdHMud29uID8gJyMxYzljOGMnIDogJyNlNTUzNGInfTtcIj4ke2JhZGdlfTwvc3Bhbj5cbiAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCIgc3R5bGU9XCJmb250LXNpemU6IDI4cHg7XCI+JHtvcHRzLnRpdGxlfTwvaDI+XG4gICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ib3hcIj4ke29wdHMudGFrZWF3YXl9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic2tpbGwtYm94XCIgc3R5bGU9XCJkaXNwbGF5OmZsZXg7IGp1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuOyBhbGlnbi1pdGVtczpjZW50ZXI7XCI+XG4gICAgICAgIDxzcGFuPjxzdHJvbmc+TGFiIEZhY2lsaXRhdG9yIFNjb3JlPC9zdHJvbmc+S2VlcCBicmVha2luZyBncm91cHRoaW5rICYgYnlzdGFuZGVyIGZyZWV6ZXMhPC9zcGFuPlxuICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtZGlzcGxheSk7IGZvbnQtc2l6ZToyNnB4OyBjb2xvcjojMTM3ODZiO1wiPiR7b3B0cy5zY29yZX08L3NwYW4+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJidG4tcm93XCI+XG4gICAgICAgICR7YWN0aW9uSHRtbH1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnJlc3VsdE1vZGFsRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaW5uZXIucXVlcnlTZWxlY3RvcignI2J0bi1uZXh0LWxldmVsJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5yZXN1bHRNb2RhbEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYi5vbk5leHRMZXZlbCgpO1xuICAgIH0pO1xuICAgIGlubmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tcmV0cnktbGV2ZWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnJlc3VsdE1vZGFsRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNiLm9uUmV0cnlMZXZlbCgpO1xuICAgIH0pO1xuICAgIGlubmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tcmVwbGF5LWFsbCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMucmVzdWx0TW9kYWxFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY2Iub25SZXBsYXlBbGwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlUmVzdWx0TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5yZXN1bHRNb2RhbEVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuXG5leHBvcnQgY2xhc3MgQm9vdFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdCb290U2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19ib2FyZHJvb20nLCAnYXNzZXRzL2JhY2tncm91bmRzL2JnX2JvYXJkcm9vbS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JnX3BsYXphJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9iZ19wbGF6YS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3RhYmxlX2JvYXJkcm9vbScsICdhc3NldHMvc3ByaXRlcy90YWJsZV9ib2FyZHJvb20ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjaGFyX2NvbmZvcm1pc3QnLCAnYXNzZXRzL3Nwcml0ZXMvY2hhcl9jb25mb3JtaXN0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2hhcl9kaXNzZW50ZXInLCAnYXNzZXRzL3Nwcml0ZXMvY2hhcl9kaXNzZW50ZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjaGFyX2J5c3RhbmRlcicsICdhc3NldHMvc3ByaXRlcy9jaGFyX2J5c3RhbmRlci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NoYXJfaGVscGVyJywgJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfaGVscGVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2hhcl9wYXRpZW50JywgJ2Fzc2V0cy9zcHJpdGVzL2NoYXJfcGF0aWVudC5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRMYWIgPSAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0KCdMYWJTY2VuZScpO1xuICAgIH07XG5cbiAgICBpZiAodHlwZW9mIGRvY3VtZW50ICE9PSAndW5kZWZpbmVkJyAmJiBkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICAgIGRvY3VtZW50LmZvbnRzLnJlYWR5LnRoZW4oc3RhcnRMYWIsIHN0YXJ0TGFiKTtcbiAgICB9IGVsc2Uge1xuICAgICAgc3RhcnRMYWIoKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBDT05DRVBUUyB9IGZyb20gJy4uL2RhdGEvY29uY2VwdHMnO1xuaW1wb3J0IHsgU0NFTkFSSU9TIH0gZnJvbSAnLi4vZGF0YS9zY2VuYXJpb3MnO1xuaW1wb3J0IHR5cGUgeyBMYWJBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgSHVkT3ZlcmxheSB9IGZyb20gJy4uL3VpL0h1ZE92ZXJsYXknO1xuaW1wb3J0IHR5cGUge1xuICBCb2FyZHJvb21TZWF0Q29uZmlnLFxuICBDb25jZXB0SWQsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBQbGF6YUJ5c3RhbmRlckNvbmZpZyxcbiAgUGxhemFSb2xlRGVmLFxuICBSaHl0aG1TdGF0ZSxcbiAgU2NlbmFyaW9Db25maWcsXG4gIFNlYXRSb2xlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBTZWF0UnVudGltZSB7XG4gIGNmZzogQm9hcmRyb29tU2VhdENvbmZpZztcbiAgcm9sZTogU2VhdFJvbGU7XG4gIGZsaXBwZWQ6IGJvb2xlYW47XG4gIHBhbmlja2luZzogYm9vbGVhbjtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIGFuZ2xlUmFkOiBudW1iZXI7XG4gIHNwcml0ZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcmluZz86IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGhpdFpvbmU/OiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbiAgbmFtZVRleHQ/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgdm90ZUJ1YmJsZUJnPzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICB2b3RlVGV4dD86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwYW5pY0JhZGdlPzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG59XG5cbmludGVyZmFjZSBCeXN0YW5kZXJSdW50aW1lIHtcbiAgY2ZnOiBQbGF6YUJ5c3RhbmRlckNvbmZpZztcbiAgYXNzaWduZWRSb2xlOiBQbGF6YVJvbGVEZWYgfCBudWxsO1xuICBiYXNlWDogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgYW5nbGVSYWQ6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGhpdFpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuICBuYW1lVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHN0YXR1c1RleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwdWxzZU9mZnNldDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogTGFiQXVkaW87XG4gIHByaXZhdGUgaHVkITogSHVkT3ZlcmxheTtcblxuICBwcml2YXRlIHNjZW5hcmlvSW5kZXggPSAwO1xuICBwcml2YXRlIHNjZW5hcmlvOiBTY2VuYXJpb0NvbmZpZyA9IFNDRU5BUklPU1swXTtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVN0YXRlU25hcHNob3RbJ3NjcmVlbiddID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwaGFzZTogR2FtZVN0YXRlU25hcHNob3RbJ3BoYXNlJ10gPSAndGl0bGUnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgdW5sb2NrZWRDb25jZXB0cyA9IG5ldyBTZXQ8Q29uY2VwdElkPigpO1xuICBwcml2YXRlIHNlZW5Db25jZXB0cyA9IG5ldyBTZXQ8Q29uY2VwdElkPigpO1xuICBwcml2YXRlIHBlbmRpbmdDb25jZXB0QWZ0ZXJNb2RhbDogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgLy8gV29ybGQgbGF5ZXJzXG4gIHByaXZhdGUgYmdJbWFnZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB0YWJsZUltYWdlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHBhdGllbnRJbWFnZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBhcnJvd0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBleGhpYml0Q29udGFpbmVyPzogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSB3b3JsZE9iamVjdHM6IFBoYXNlci5HYW1lT2JqZWN0cy5HYW1lT2JqZWN0W10gPSBbXTtcblxuICAvLyBCb2FyZHJvb20gcnVudGltZVxuICBwcml2YXRlIHNlYXRzOiBTZWF0UnVudGltZVtdID0gW107XG4gIHByaXZhdGUgZGlzc2VudGVyVG9rZW5zTGVmdCA9IDE7XG4gIHByaXZhdGUgcHJlc3N1cmVQZXJjZW50ID0gMDtcbiAgcHJpdmF0ZSBwYW5pY1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVQYW5pY0NsdXN0ZXJzID0gbmV3IFNldDxudW1iZXI+KCk7XG4gIHByaXZhdGUgZmxpcERlbGF5VGltZXIgPSAwO1xuXG4gIC8vIFBsYXphIHJ1bnRpbWVcbiAgcHJpdmF0ZSBieXN0YW5kZXJzOiBCeXN0YW5kZXJSdW50aW1lW10gPSBbXTtcbiAgcHJpdmF0ZSBhc3NpZ25lZFJvbGVJZHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBhY3RpdmVSb2xlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJoeXRobTogUmh5dGhtU3RhdGUgPSB7XG4gICAgYWN0aXZlOiBmYWxzZSxcbiAgICBicG06IDk2LFxuICAgIGJlYXRJbnRlcnZhbFNlYzogMC42MjUsXG4gICAgZWxhcHNlZFNlYzogMCxcbiAgICBoaXRzOiAwLFxuICAgIHRhcmdldEhpdHM6IDgsXG4gICAgY29tYm86IDAsXG4gICAgYmVzdENvbWJvOiAwLFxuICAgIGNyb3dkU3luY2VkOiB0cnVlLFxuICAgIGxhc3RGZWVkYmFjazogJycsXG4gICAgYmVhdE9mZnNldHM6IFtdLFxuICB9O1xuICBwcml2YXRlIG5leHRCZWF0SW5kZXhUb0p1ZGdlID0gMTtcbiAgcHJpdmF0ZSBiZWF0SnVkZ2VkU2V0ID0gbmV3IFNldDxudW1iZXI+KCk7XG4gIHByaXZhdGUgc3luY1JpcHBsZVJhZGl1cyA9IDA7XG4gIHByaXZhdGUgc3luY1JpcHBsZUNvbG9yID0gMHgxYzljOGM7XG4gIHByaXZhdGUgc3luY1JpcHBsZUFscGhhID0gMDtcblxuICAvLyBBbmltYXRpb24gY2xvY2tcbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBjZW50ZXJYID0gNjQwO1xuICBwcml2YXRlIGNlbnRlclkgPSAzNjA7XG4gIHByaXZhdGUgYm9hcmRTY2FsZSA9IDE7XG4gIHByaXZhdGUgcGxhemFSYWRpdXMgPSAyMDA7XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuICBwcml2YXRlIHNwYWNlS2V5PzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBlbnRlcktleT86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMYWJTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgaW5pdCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvID0gdGhpcy5yZWdpc3RyeS5nZXQoJ2xhYkF1ZGlvJykgYXMgTGFiQXVkaW87XG4gICAgdGhpcy5odWQgPSB0aGlzLnJlZ2lzdHJ5LmdldCgnaHVkT3ZlcmxheScpIGFzIEh1ZE92ZXJsYXk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXJyb3dHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE1KTtcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyNSk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB7XG4gICAgICB0aGlzLmxheW91dFdvcmxkKCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgICAgdGhpcy5jbGVhcldvcmxkKCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzdXBwb3J0IChTcGFjZSAvIEVudGVyKVxuICAgIGlmICh0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICB0aGlzLnNwYWNlS2V5ID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlNQQUNFKTtcbiAgICAgIHRoaXMuZW50ZXJLZXkgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRU5URVIpO1xuICAgICAgdGhpcy5zcGFjZUtleS5vbignZG93bicsICgpID0+IHRoaXMuaGFuZGxlUHJpbWFyeUtleSgpKTtcbiAgICAgIHRoaXMuZW50ZXJLZXkub24oJ2Rvd24nLCAoKSA9PiB0aGlzLmhhbmRsZVByaW1hcnlLZXkoKSk7XG4gICAgfVxuXG4gICAgLy8gQ2FudmFzIGNsaWNrIGZvciByaHl0aG0gY3VlcyBkdXJpbmcgcGxhemFfcmh5dGhtXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3BsYXphX3JoeXRobScpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyUmh5dGhtSW5wdXQoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIExvYWQgU2NlbmFyaW8gMCBhcyBsaXZlIGFuaW1hdGVkIGJhY2tkcm9wIHVuZGVyIFRpdGxlIHNjcmVlblxuICAgIHRoaXMuc2NlbmFyaW9JbmRleCA9IDA7XG4gICAgdGhpcy5zY2VuYXJpbyA9IFNDRU5BUklPU1swXTtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5waGFzZSA9ICd0aXRsZSc7XG4gICAgdGhpcy5idWlsZFNjZW5hcmlvV29ybGQoZmFsc2UpO1xuICAgIHRoaXMuaHVkLnNob3dUaXRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQcmltYXJ5S2V5KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdjb25jZXB0X21vZGFsJykge1xuICAgICAgdGhpcy5kaXNtaXNzQ29uY2VwdCgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3BsYXphX3JoeXRobScpIHtcbiAgICAgIHRoaXMudHJpZ2dlclJoeXRobUlucHV0KCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICd0aXRsZScpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfY2xpY2snKTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gMztcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmh1ZC5oaWRlVGl0bGUoKTtcbiAgICB0aGlzLmxvYWRMZXZlbCgwKTtcbiAgfVxuXG4gIHB1YmxpYyBsb2FkTGV2ZWwoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihTQ0VOQVJJT1MubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLnNjZW5hcmlvSW5kZXggPSBjbGFtcGVkO1xuICAgIHRoaXMuc2NlbmFyaW8gPSBTQ0VOQVJJT1NbY2xhbXBlZF07XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5odWQuaGlkZVRpdGxlKCk7XG4gICAgdGhpcy5odWQuaGlkZVJlc3VsdE1vZGFsKCk7XG4gICAgdGhpcy5odWQuaGlkZUNvbmNlcHRNb2RhbCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtX2xhYicpO1xuXG4gICAgdGhpcy5idWlsZFNjZW5hcmlvV29ybGQodHJ1ZSk7XG5cbiAgICAvLyBUcmlnZ2VyIGF1dG9tYXRpYyBLLTEyIGNvbmNlcHQgZXhwbGFuYXRpb24gcG9wLXVwIHdoZW4gYSBuZXcgY29uY2VwdCBhcHBlYXJzXG4gICAgY29uc3QgY29uY2VwdElkID0gdGhpcy5zY2VuYXJpby5pbnRyb0NvbmNlcHQ7XG4gICAgdGhpcy51bmxvY2tDb25jZXB0KGNvbmNlcHRJZCk7XG4gICAgaWYgKCF0aGlzLnNlZW5Db25jZXB0cy5oYXMoY29uY2VwdElkKSB8fCB0aGlzLnNjZW5hcmlvLmlzVHV0b3JpYWwpIHtcbiAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChjb25jZXB0SWQpO1xuICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKGNvbmNlcHRJZCwgKCkgPT4ge1xuICAgICAgICB0aGlzLmJlZ2luQWN0aXZlUGhhc2UoKTtcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJlZ2luQWN0aXZlUGhhc2UoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmV0cnlMZXZlbCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NmeF9jbGljaycpO1xuICAgIHRoaXMubG9hZExldmVsKHRoaXMuc2NlbmFyaW9JbmRleCk7XG4gIH1cblxuICBwdWJsaWMgbmV4dExldmVsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X2NsaWNrJyk7XG4gICAgaWYgKHRoaXMuc2NlbmFyaW9JbmRleCArIDEgPCBTQ0VOQVJJT1MubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLnNjZW5hcmlvSW5kZXggKyAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZXBsYXlBbGwoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVwbGF5QWxsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X2NsaWNrJyk7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuY2xlYXIoKTtcbiAgICB0aGlzLmxvYWRMZXZlbCgwKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RSb2xlKHJvbGVJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdwbGF6YV9hc3NpZ24nKSByZXR1cm47XG4gICAgaWYgKHRoaXMuYXNzaWduZWRSb2xlSWRzLmhhcyhyb2xlSWQpKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVSb2xlSWQgPSByb2xlSWQ7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfY2xpY2snKTtcbiAgICBpZiAodGhpcy5zY2VuYXJpby5yZXF1aXJlZFJvbGVzKSB7XG4gICAgICB0aGlzLmh1ZC5yZW5kZXJSb2xlQmFyKFxuICAgICAgICB0aGlzLnNjZW5hcmlvLnJlcXVpcmVkUm9sZXMsXG4gICAgICAgIHRoaXMuYXNzaWduZWRSb2xlSWRzLFxuICAgICAgICB0aGlzLmFjdGl2ZVJvbGVJZFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVubG9ja0NvbmNlcHQoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrZWRDb25jZXB0cy5hZGQoaWQpO1xuICAgIHRoaXMuaHVkLnVwZGF0ZUdsb3NzYXJ5KEFycmF5LmZyb20odGhpcy51bmxvY2tlZENvbmNlcHRzKSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Db25jZXB0TW9kYWwoaWQ6IENvbmNlcHRJZCwgb25Eb25lOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICdjb25jZXB0X21vZGFsJztcbiAgICB0aGlzLnBlbmRpbmdDb25jZXB0QWZ0ZXJNb2RhbCA9IG9uRG9uZTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NmeF9wb3B1cCcpO1xuICAgIHRoaXMuaHVkLnNob3dDb25jZXB0TW9kYWwoQ09OQ0VQVFNbaWRdKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzQ29uY2VwdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ2NvbmNlcHRfbW9kYWwnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfY2xpY2snKTtcbiAgICB0aGlzLmh1ZC5oaWRlQ29uY2VwdE1vZGFsKCk7XG4gICAgY29uc3QgbmV4dCA9IHRoaXMucGVuZGluZ0NvbmNlcHRBZnRlck1vZGFsO1xuICAgIHRoaXMucGVuZGluZ0NvbmNlcHRBZnRlck1vZGFsID0gbnVsbDtcbiAgICBpZiAobmV4dCkgbmV4dCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiZWdpbkFjdGl2ZVBoYXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjZW5hcmlvLmtpbmQgPT09ICdib2FyZHJvb20nKSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ2JvYXJkcm9vbV9wbGFjZSc7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5waGFzZSA9ICdwbGF6YV9hc3NpZ24nO1xuICAgICAgY29uc3Qgcm9sZXMgPSB0aGlzLnNjZW5hcmlvLnJlcXVpcmVkUm9sZXMgPz8gW107XG4gICAgICB0aGlzLmFjdGl2ZVJvbGVJZCA9IHJvbGVzWzBdPy5pZCA/PyBudWxsO1xuICAgICAgdGhpcy5odWQucmVuZGVyUm9sZUJhcihyb2xlcywgdGhpcy5hc3NpZ25lZFJvbGVJZHMsIHRoaXMuYWN0aXZlUm9sZUlkKTtcbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJXb3JsZCgpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IG9iaiBvZiB0aGlzLndvcmxkT2JqZWN0cykge1xuICAgICAgb2JqLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy53b3JsZE9iamVjdHMgPSBbXTtcbiAgICB0aGlzLnNlYXRzID0gW107XG4gICAgdGhpcy5ieXN0YW5kZXJzID0gW107XG4gICAgdGhpcy5iZ0ltYWdlID0gdW5kZWZpbmVkO1xuICAgIHRoaXMudGFibGVJbWFnZSA9IHVuZGVmaW5lZDtcbiAgICB0aGlzLnBhdGllbnRJbWFnZSA9IHVuZGVmaW5lZDtcbiAgICB0aGlzLmV4aGliaXRDb250YWluZXIgPSB1bmRlZmluZWQ7XG4gICAgdGhpcy5hcnJvd0dmeD8uY2xlYXIoKTtcbiAgICB0aGlzLmZ4R2Z4Py5jbGVhcigpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmFjazxUIGV4dGVuZHMgUGhhc2VyLkdhbWVPYmplY3RzLkdhbWVPYmplY3Q+KG9iajogVCk6IFQge1xuICAgIHRoaXMud29ybGRPYmplY3RzLnB1c2gob2JqKTtcbiAgICByZXR1cm4gb2JqO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNjZW5hcmlvV29ybGQoaW50ZXJhY3RpdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyV29ybGQoKTtcbiAgICB0aGlzLnByZXNzdXJlUGVyY2VudCA9IDA7XG4gICAgdGhpcy5wYW5pY1RpbWVyID0gMDtcbiAgICB0aGlzLmZsaXBEZWxheVRpbWVyID0gMDtcbiAgICB0aGlzLmFjdGl2ZVBhbmljQ2x1c3RlcnMuY2xlYXIoKTtcbiAgICB0aGlzLmFzc2lnbmVkUm9sZUlkcy5jbGVhcigpO1xuICAgIHRoaXMuYWN0aXZlUm9sZUlkID0gbnVsbDtcbiAgICB0aGlzLnJoeXRobS5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnN5bmNSaXBwbGVBbHBoYSA9IDA7XG5cbiAgICBpZiAodGhpcy5zY2VuYXJpby5raW5kID09PSAnYm9hcmRyb29tJykge1xuICAgICAgdGhpcy5kaXNzZW50ZXJUb2tlbnNMZWZ0ID0gdGhpcy5zY2VuYXJpby5kaXNzZW50ZXJUb2tlbnMgPz8gMTtcbiAgICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMudHJhY2soXG4gICAgICAgIHRoaXMuYWRkLmltYWdlKDAsIDAsICdiZ19ib2FyZHJvb20nKS5zZXREZXB0aCgwKVxuICAgICAgKTtcbiAgICAgIHRoaXMudGFibGVJbWFnZSA9IHRoaXMudHJhY2soXG4gICAgICAgIHRoaXMuYWRkLmltYWdlKDAsIDAsICd0YWJsZV9ib2FyZHJvb20nKS5zZXREZXB0aCg1KVxuICAgICAgKTtcbiAgICAgIHRoaXMuYnVpbGRCb2FyZHJvb21FeGhpYml0KCk7XG4gICAgICB0aGlzLmJ1aWxkQm9hcmRyb29tU2VhdHMoaW50ZXJhY3RpdmUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLnRyYWNrKFxuICAgICAgICB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYmdfcGxhemEnKS5zZXREZXB0aCgwKVxuICAgICAgKTtcbiAgICAgIHRoaXMucGF0aWVudEltYWdlID0gdGhpcy50cmFjayhcbiAgICAgICAgdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NoYXJfcGF0aWVudCcpLnNldERlcHRoKDgpXG4gICAgICApO1xuICAgICAgdGhpcy5idWlsZFBsYXphQnlzdGFuZGVycyhpbnRlcmFjdGl2ZSk7XG4gICAgfVxuXG4gICAgdGhpcy5sYXlvdXRXb3JsZCgpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEJvYXJkcm9vbUV4aGliaXQoKTogdm9pZCB7XG4gICAgY29uc3QgZXggPSB0aGlzLnNjZW5hcmlvLmV4aGliaXQ7XG4gICAgaWYgKCFleCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY29udGFpbmVyID0gdGhpcy50cmFjayh0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTApKTtcbiAgICBjb25zdCBjYXJkVyA9IDI2NDtcbiAgICBjb25zdCBjYXJkSCA9IDkyO1xuXG4gICAgY29uc3QgYmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGJnLmZpbGxTdHlsZSgweGZjZjhlZiwgMC45Nik7XG4gICAgYmcubGluZVN0eWxlKDMsIDB4MTcyNTM4LCAxKTtcbiAgICBiZy5maWxsUm91bmRlZFJlY3QoLWNhcmRXIC8gMiwgLWNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAxMCk7XG4gICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QoLWNhcmRXIC8gMiwgLWNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAxMCk7XG4gICAgY29udGFpbmVyLmFkZChiZyk7XG5cbiAgICBjb25zdCB0aXRsZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtY2FyZEggLyAyICsgMTMsIGV4LnRpdGxlLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnIzE3MjUzOCcsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgY29udGFpbmVyLmFkZCh0aXRsZSk7XG5cbiAgICBpZiAoZXgua2luZCA9PT0gJ2FzY2hfbGluZXMnKSB7XG4gICAgICBjb25zdCBsaW5lc0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICAvLyBUYXJnZXQgTGluZSBYIChsZWZ0KVxuICAgICAgbGluZXNHZngubGluZVN0eWxlKDUsIDB4MTcyNTM4LCAxKTtcbiAgICAgIGxpbmVzR2Z4LmxpbmVCZXR3ZWVuKC04NiwgMjYsIC04NiwgLTE0KTsgLy8gaGVpZ2h0IDQwXG4gICAgICAvLyBEaXZpZGVyXG4gICAgICBsaW5lc0dmeC5saW5lU3R5bGUoMS41LCAweDlhYThiOCwgMC44KTtcbiAgICAgIGxpbmVzR2Z4LmxpbmVCZXR3ZWVuKC00NCwgLTE4LCAtNDQsIDMwKTtcbiAgICAgIC8vIExpbmUgQSAodG9vIHNob3J0OiAyMnB4KVxuICAgICAgbGluZXNHZngubGluZVN0eWxlKDUsIDB4ZTU1MzRiLCAxKTtcbiAgICAgIGxpbmVzR2Z4LmxpbmVCZXR3ZWVuKC04LCAyNiwgLTgsIDQpO1xuICAgICAgLy8gTGluZSBCIChleGFjdCBtYXRjaDogNDBweClcbiAgICAgIGxpbmVzR2Z4LmxpbmVTdHlsZSg1LCAweDFjOWM4YywgMSk7XG4gICAgICBsaW5lc0dmeC5saW5lQmV0d2Vlbig0MiwgMjYsIDQyLCAtMTQpO1xuICAgICAgLy8gTGluZSBDICh0b28gbG9uZzogNTBweClcbiAgICAgIGxpbmVzR2Z4LmxpbmVTdHlsZSg1LCAweDY0NzQ4YiwgMSk7XG4gICAgICBsaW5lc0dmeC5saW5lQmV0d2Vlbig5MiwgMjYsIDkyLCAtMjIpO1xuICAgICAgY29udGFpbmVyLmFkZChsaW5lc0dmeCk7XG5cbiAgICAgIGNvbnN0IGxhYmVscyA9IFtcbiAgICAgICAgeyB4OiAtODYsIHQ6ICdYJywgYzogJyMxNzI1MzgnIH0sXG4gICAgICAgIHsgeDogLTgsIHQ6ICdBJywgYzogJyNjMjM5MzInIH0sXG4gICAgICAgIHsgeDogNDIsIHQ6ICdCIFx1MjcxMycsIGM6ICcjMTM3ODZiJyB9LFxuICAgICAgICB7IHg6IDkyLCB0OiAnQycsIGM6ICcjNDc1NTY5JyB9LFxuICAgICAgXTtcbiAgICAgIGZvciAoY29uc3QgbCBvZiBsYWJlbHMpIHtcbiAgICAgICAgY29udGFpbmVyLmFkZChcbiAgICAgICAgICB0aGlzLmFkZFxuICAgICAgICAgICAgLnRleHQobC54LCAzNSwgbC50LCB7XG4gICAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgICAgIGNvbG9yOiBsLmMsXG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGZhY3RUeHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChcbiAgICAgICAgICAwLFxuICAgICAgICAgIDQsXG4gICAgICAgICAgYEVWSURFTkNFOiAke2V4LmhvbmVzdFRydXRofVxcbkdST1VQVEhJTks6IFwiJHtleC53cm9uZ0NvbnNlbnN1c31cImAsXG4gICAgICAgICAge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgICBjb2xvcjogJyMxNzI1MzgnLFxuICAgICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICAgICAgbGluZVNwYWNpbmc6IDUsXG4gICAgICAgICAgfVxuICAgICAgICApXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICAgIGNvbnRhaW5lci5hZGQoZmFjdFR4dCk7XG4gICAgfVxuXG4gICAgdGhpcy5leGhpYml0Q29udGFpbmVyID0gY29udGFpbmVyO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEJvYXJkcm9vbVNlYXRzKGludGVyYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgY29uZmlncyA9IHRoaXMuc2NlbmFyaW8uc2VhdHMgPz8gW107XG4gICAgZm9yIChjb25zdCBjZmcgb2YgY29uZmlncykge1xuICAgICAgY29uc3Qgc2VhdDogU2VhdFJ1bnRpbWUgPSB7XG4gICAgICAgIGNmZyxcbiAgICAgICAgcm9sZTogY2ZnLmluaXRpYWxSb2xlLFxuICAgICAgICBmbGlwcGVkOiBmYWxzZSxcbiAgICAgICAgcGFuaWNraW5nOiBmYWxzZSxcbiAgICAgICAgeDogMCxcbiAgICAgICAgeTogMCxcbiAgICAgICAgYW5nbGVSYWQ6IGNmZy5ueSA8IDAgPyBNYXRoLlBJIDogMCxcbiAgICAgIH07XG5cbiAgICAgIGlmIChjZmcuaW5pdGlhbFJvbGUgPT09ICdlbXB0eScpIHtcbiAgICAgICAgc2VhdC5yaW5nID0gdGhpcy50cmFjayhcbiAgICAgICAgICB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgMzYsIDB4ZTlhODI1LCAwLjI0KS5zZXREZXB0aCgxMilcbiAgICAgICAgKTtcbiAgICAgICAgc2VhdC5yaW5nLnNldFN0cm9rZVN0eWxlKDQsIDB4ZTlhODI1LCAxKTtcblxuICAgICAgICBzZWF0Lm5hbWVUZXh0ID0gdGhpcy50cmFjayhcbiAgICAgICAgICB0aGlzLmFkZFxuICAgICAgICAgICAgLnRleHQoMCwgMCwgJysgUExBQ0VcXG5ESVNTRU5URVInLCB7XG4gICAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgICAgIGNvbG9yOiAnIzE3MjUzOCcsXG4gICAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNmZmQxNjYnLFxuICAgICAgICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDQgfSxcbiAgICAgICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAgICAgLnNldERlcHRoKDIwKVxuICAgICAgICApO1xuXG4gICAgICAgIGlmIChpbnRlcmFjdGl2ZSkge1xuICAgICAgICAgIHNlYXQuaGl0Wm9uZSA9IHRoaXMudHJhY2soXG4gICAgICAgICAgICB0aGlzLmFkZFxuICAgICAgICAgICAgICAuem9uZSgwLCAwLCA5NiwgOTYpXG4gICAgICAgICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSlcbiAgICAgICAgICAgICAgLnNldERlcHRoKDIyKVxuICAgICAgICAgICk7XG4gICAgICAgICAgc2VhdC5oaXRab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlU2VhdENsaWNrKHNlYXQpO1xuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWF0LnNwcml0ZSA9IHRoaXMudHJhY2soXG4gICAgICAgICAgdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NoYXJfY29uZm9ybWlzdCcpLnNldERlcHRoKDEyKVxuICAgICAgICApO1xuICAgICAgICBpZiAoY2ZnLmluaXRpYWxSb2xlID09PSAnaGVzaXRhbnQnKSB7XG4gICAgICAgICAgc2VhdC5zcHJpdGUuc2V0VGludCgweGZmZjFjOSk7XG4gICAgICAgIH1cbiAgICAgICAgc2VhdC5uYW1lVGV4dCA9IHRoaXMudHJhY2soXG4gICAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAgIC50ZXh0KDAsIDAsIGNmZy5sYWJlbCwge1xuICAgICAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgICAgICBjb2xvcjogJyNmY2Y4ZWYnLFxuICAgICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTcyNTM4JyxcbiAgICAgICAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAyIH0sXG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgICAgICAuc2V0RGVwdGgoMjApXG4gICAgICAgICk7XG4gICAgICAgIHNlYXQudm90ZVRleHQgPSB0aGlzLnRyYWNrKFxuICAgICAgICAgIHRoaXMuYWRkXG4gICAgICAgICAgICAudGV4dCgwLCAwLCBjZmcud3JvbmdWb3RlTGFiZWwsIHtcbiAgICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgICAgICAgYmFja2dyb3VuZENvbG9yOlxuICAgICAgICAgICAgICAgIGNmZy5pbml0aWFsUm9sZSA9PT0gJ2hlc2l0YW50JyA/ICcjYzU4NDBlJyA6ICcjYzIzOTMyJyxcbiAgICAgICAgICAgICAgcGFkZGluZzogeyB4OiA3LCB5OiAzIH0sXG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgICAgICAuc2V0RGVwdGgoMjEpXG4gICAgICAgICk7XG4gICAgICAgIHNlYXQucGFuaWNCYWRnZSA9IHRoaXMudHJhY2soXG4gICAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAgIC50ZXh0KDAsIDAsICchIENIRUNLSU5HIE5PVEVTJywge1xuICAgICAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgICAgICBjb2xvcjogJyMxNzI1MzgnLFxuICAgICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZmZkMTY2JyxcbiAgICAgICAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAzIH0sXG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgICAgICAuc2V0RGVwdGgoMjQpXG4gICAgICAgICAgICAuc2V0VmlzaWJsZShmYWxzZSlcbiAgICAgICAgKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5zZWF0cy5wdXNoKHNlYXQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlU2VhdENsaWNrKHNlYXQ6IFNlYXRSdW50aW1lKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdib2FyZHJvb21fcGxhY2UnKSByZXR1cm47XG4gICAgaWYgKHNlYXQucm9sZSAhPT0gJ2VtcHR5JykgcmV0dXJuO1xuICAgIGlmICh0aGlzLmRpc3NlbnRlclRva2Vuc0xlZnQgPD0gMCkgcmV0dXJuO1xuXG4gICAgdGhpcy5kaXNzZW50ZXJUb2tlbnNMZWZ0IC09IDE7XG4gICAgc2VhdC5yb2xlID0gJ2Rpc3NlbnRlcic7XG4gICAgc2VhdC5mbGlwcGVkID0gdHJ1ZTtcblxuICAgIC8vIFJlcGxhY2Ugb3BlbiBzZWF0IHJpbmcgd2l0aCBEaXNzZW50ZXIgc3ByaXRlXG4gICAgc2VhdC5yaW5nPy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICBzZWF0LmhpdFpvbmU/LmRpc2FibGVJbnRlcmFjdGl2ZSgpO1xuICAgIHNlYXQuc3ByaXRlID0gdGhpcy50cmFjayhcbiAgICAgIHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShzZWF0LngsIHNlYXQueSwgJ2NoYXJfZGlzc2VudGVyJylcbiAgICAgICAgLnNldERlcHRoKDE0KVxuICAgICAgICAuc2V0Um90YXRpb24oc2VhdC5hbmdsZVJhZClcbiAgICAgICAgLnNldFNjYWxlKDAuMDUpXG4gICAgKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogc2VhdC5zcHJpdGUsXG4gICAgICBzY2FsZTogMC4zNiAqIHRoaXMuYm9hcmRTY2FsZSxcbiAgICAgIGR1cmF0aW9uOiAyNDAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICB9KTtcblxuICAgIHNlYXQubmFtZVRleHQ/LnNldFRleHQoJ0luZGVwZW5kZW50IEFsbHknKTtcbiAgICBzZWF0Lm5hbWVUZXh0Py5zZXRTdHlsZSh7XG4gICAgICBjb2xvcjogJyMxNzI1MzgnLFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnI2ZmZDE2NicsXG4gICAgfSk7XG5cbiAgICBzZWF0LnZvdGVUZXh0ID0gdGhpcy50cmFjayhcbiAgICAgIHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KHNlYXQueCwgc2VhdC55LCBzZWF0LmNmZy5ob25lc3RWb3RlTGFiZWwsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTM3ODZiJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDcsIHk6IDMgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXREZXB0aCgyMSlcbiAgICApO1xuXG4gICAgdGhpcy5sYXlvdXRCb2FyZHJvb21TZWF0cygpO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfcGxhY2UnKTtcbiAgICB0aGlzLnVubG9ja0NvbmNlcHQoJ2Rpc3NlbnRlcicpO1xuICAgIHRoaXMuc2NvcmUgKz0gMTUwO1xuXG4gICAgLy8gVHJpZ2dlciBkcmFtYXRpYyBQYW5pYyBSZWNoZWNrIG9uIG1ham9yaXR5IG1lbWJlcnMgaW4gdGhpcyBjbHVzdGVyIVxuICAgIHRoaXMuYWN0aXZlUGFuaWNDbHVzdGVycy5hZGQoc2VhdC5jZmcuY2x1c3Rlcik7XG4gICAgZm9yIChjb25zdCBvdGhlciBvZiB0aGlzLnNlYXRzKSB7XG4gICAgICBpZiAoXG4gICAgICAgIG90aGVyLmNmZy5jbHVzdGVyID09PSBzZWF0LmNmZy5jbHVzdGVyICYmXG4gICAgICAgIChvdGhlci5yb2xlID09PSAnY29uZm9ybWlzdCcgfHwgb3RoZXIucm9sZSA9PT0gJ2hlc2l0YW50JykgJiZcbiAgICAgICAgIW90aGVyLmZsaXBwZWRcbiAgICAgICkge1xuICAgICAgICBvdGhlci5wYW5pY2tpbmcgPSB0cnVlO1xuICAgICAgICBvdGhlci5wYW5pY0JhZGdlPy5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucGhhc2UgPSAnYm9hcmRyb29tX3BhbmljJztcbiAgICB0aGlzLnBhbmljVGltZXIgPSAxLjI1O1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X3BhbmljJyk7XG4gICAgdGhpcy5zeW5jSHVkKFxuICAgICAgJzxzdHJvbmc+R3JvdXB0aGluayBSYXR0bGVkITwvc3Ryb25nPiBUaGUgbWFqb3JpdHkgZnJvemUgYW5kIGlzIGZyYW50aWNhbGx5IHJlY2hlY2tpbmcgdGhlaXIgbm90ZXMuLi4nXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRQbGF6YUJ5c3RhbmRlcnMoaW50ZXJhY3RpdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjb25maWdzID0gdGhpcy5zY2VuYXJpby5ieXN0YW5kZXJzID8/IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY29uZmlncy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgY2ZnID0gY29uZmlnc1tpXTtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMudHJhY2soXG4gICAgICAgIHRoaXMuYWRkLmltYWdlKDAsIDAsICdjaGFyX2J5c3RhbmRlcicpLnNldERlcHRoKDEyKVxuICAgICAgKTtcbiAgICAgIGNvbnN0IG5hbWVUZXh0ID0gdGhpcy50cmFjayhcbiAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAudGV4dCgwLCAwLCBjZmcubmFtZSwge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgICBjb2xvcjogJyNmY2Y4ZWYnLFxuICAgICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzE3MjUzOCcsXG4gICAgICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDIgfSxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAgIC5zZXREZXB0aCgyMClcbiAgICAgICk7XG4gICAgICBjb25zdCBzdGF0dXNUZXh0ID0gdGhpcy50cmFjayhcbiAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAudGV4dCgwLCAwLCAnPyBXYWl0aW5nLi4uJywge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgICBjb2xvcjogJyNmY2Y4ZWYnLFxuICAgICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzQ3NTU2OScsXG4gICAgICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDIgfSxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAgIC5zZXREZXB0aCgyMSlcbiAgICAgICk7XG4gICAgICBjb25zdCBoaXRab25lID0gdGhpcy50cmFjayhcbiAgICAgICAgdGhpcy5hZGQuem9uZSgwLCAwLCA5MiwgOTIpLnNldERlcHRoKDIyKVxuICAgICAgKTtcblxuICAgICAgY29uc3QgcnQ6IEJ5c3RhbmRlclJ1bnRpbWUgPSB7XG4gICAgICAgIGNmZyxcbiAgICAgICAgYXNzaWduZWRSb2xlOiBudWxsLFxuICAgICAgICBiYXNlWDogMCxcbiAgICAgICAgYmFzZVk6IDAsXG4gICAgICAgIHg6IDAsXG4gICAgICAgIHk6IDAsXG4gICAgICAgIGFuZ2xlUmFkOiAwLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIGhpdFpvbmUsXG4gICAgICAgIG5hbWVUZXh0LFxuICAgICAgICBzdGF0dXNUZXh0LFxuICAgICAgICBwdWxzZU9mZnNldDogaSAqIDAuODUsXG4gICAgICB9O1xuXG4gICAgICBpZiAoaW50ZXJhY3RpdmUpIHtcbiAgICAgICAgaGl0Wm9uZS5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuaGFuZGxlQnlzdGFuZGVyQ2xpY2socnQpO1xuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5ieXN0YW5kZXJzLnB1c2gocnQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQnlzdGFuZGVyQ2xpY2soYjogQnlzdGFuZGVyUnVudGltZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAncGxhemFfYXNzaWduJykgcmV0dXJuO1xuICAgIGlmIChiLmFzc2lnbmVkUm9sZSkgcmV0dXJuO1xuICAgIGNvbnN0IHJvbGVzID0gdGhpcy5zY2VuYXJpby5yZXF1aXJlZFJvbGVzID8/IFtdO1xuICAgIGNvbnN0IHJvbGUgPSByb2xlcy5maW5kKChyKSA9PiByLmlkID09PSB0aGlzLmFjdGl2ZVJvbGVJZCAmJiAhdGhpcy5hc3NpZ25lZFJvbGVJZHMuaGFzKHIuaWQpKVxuICAgICAgPz8gcm9sZXMuZmluZCgocikgPT4gIXRoaXMuYXNzaWduZWRSb2xlSWRzLmhhcyhyLmlkKSk7XG4gICAgaWYgKCFyb2xlKSByZXR1cm47XG5cbiAgICBiLmFzc2lnbmVkUm9sZSA9IHJvbGU7XG4gICAgdGhpcy5hc3NpZ25lZFJvbGVJZHMuYWRkKHJvbGUuaWQpO1xuXG4gICAgLy8gVHJhbnNmb3JtIGJ5c3RhbmRlciBpbnRvIGFjdGl2ZSBjb3JhbC12ZXN0IGhlbHBlclxuICAgIGIuc3ByaXRlLnNldFRleHR1cmUoJ2NoYXJfaGVscGVyJyk7XG4gICAgYi5zcHJpdGUuY2xlYXJUaW50KCk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGIuc3ByaXRlLFxuICAgICAgc2NhbGVYOiBiLnNwcml0ZS5zY2FsZVggKiAxLjE4LFxuICAgICAgc2NhbGVZOiBiLnNwcml0ZS5zY2FsZVkgKiAxLjE4LFxuICAgICAgZHVyYXRpb246IDE0MCxcbiAgICAgIHlveW86IHRydWUsXG4gICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICB9KTtcblxuICAgIGIuc3RhdHVzVGV4dC5zZXRUZXh0KHJvbGUubGFiZWwudG9VcHBlckNhc2UoKSk7XG4gICAgYi5zdGF0dXNUZXh0LnNldFN0eWxlKHtcbiAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6IHJvbGUuY29sb3JIZXgsXG4gICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgIH0pO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfYXNzaWduJyk7XG4gICAgdGhpcy5zY29yZSArPSAxMDA7XG5cbiAgICAvLyBBdXRvLXNlbGVjdCBuZXh0IHVuYXNzaWduZWQgcm9sZVxuICAgIGNvbnN0IG5leHRSb2xlID0gcm9sZXMuZmluZCgocikgPT4gIXRoaXMuYXNzaWduZWRSb2xlSWRzLmhhcyhyLmlkKSk7XG4gICAgdGhpcy5hY3RpdmVSb2xlSWQgPSBuZXh0Um9sZT8uaWQgPz8gbnVsbDtcbiAgICB0aGlzLmh1ZC5yZW5kZXJSb2xlQmFyKHJvbGVzLCB0aGlzLmFzc2lnbmVkUm9sZUlkcywgdGhpcy5hY3RpdmVSb2xlSWQpO1xuXG4gICAgLy8gQ2hlY2sgaWYgYWxsIHJlcXVpcmVkIHJvbGVzIGFyZSBub3cgYXNzaWduZWQhXG4gICAgaWYgKHRoaXMuYXNzaWduZWRSb2xlSWRzLnNpemUgPj0gcm9sZXMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBzdGFydFJoeXRobSA9ICgpID0+IHtcbiAgICAgICAgdGhpcy5iZWdpblJoeXRobUNoYWxsZW5nZSgpO1xuICAgICAgfTtcbiAgICAgIGlmICh0aGlzLnNjZW5hcmlvLnNlY29uZGFyeUNvbmNlcHQgJiYgIXRoaXMuc2VlbkNvbmNlcHRzLmhhcyh0aGlzLnNjZW5hcmlvLnNlY29uZGFyeUNvbmNlcHQpKSB7XG4gICAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZCh0aGlzLnNjZW5hcmlvLnNlY29uZGFyeUNvbmNlcHQpO1xuICAgICAgICB0aGlzLnVubG9ja0NvbmNlcHQodGhpcy5zY2VuYXJpby5zZWNvbmRhcnlDb25jZXB0KTtcbiAgICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKHRoaXMuc2NlbmFyaW8uc2Vjb25kYXJ5Q29uY2VwdCwgc3RhcnRSaHl0aG0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy51bmxvY2tDb25jZXB0KCdyaHl0aG1fc3luYycpO1xuICAgICAgICBzdGFydFJoeXRobSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCByZW1haW5pbmcgPSByb2xlcy5sZW5ndGggLSB0aGlzLmFzc2lnbmVkUm9sZUlkcy5zaXplO1xuICAgICAgdGhpcy5zeW5jSHVkKFxuICAgICAgICBgPHN0cm9uZz4ke2IuY2ZnLm5hbWV9PC9zdHJvbmc+IHRvb2sgPHN0cm9uZz4ke3JvbGUubGFiZWx9PC9zdHJvbmc+ISBBc3NpZ24gJHtyZW1haW5pbmd9IG1vcmUgJHtyZW1haW5pbmcgPT09IDEgPyAncm9sZScgOiAncm9sZXMnfSB0byBicmVhayB0aGUgY3Jvd2QgZnJlZXplLmBcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiZWdpblJoeXRobUNoYWxsZW5nZSgpOiB2b2lkIHtcbiAgICBjb25zdCBicG0gPSB0aGlzLnNjZW5hcmlvLnJoeXRobUJwbSA/PyA5NjtcbiAgICBjb25zdCB0YXJnZXRIaXRzID0gdGhpcy5zY2VuYXJpby5yaHl0aG1UYXJnZXRIaXRzID8/IDg7XG4gICAgdGhpcy5waGFzZSA9ICdwbGF6YV9yaHl0aG0nO1xuICAgIHRoaXMucmh5dGhtID0ge1xuICAgICAgYWN0aXZlOiB0cnVlLFxuICAgICAgYnBtLFxuICAgICAgYmVhdEludGVydmFsU2VjOiA2MCAvIGJwbSxcbiAgICAgIGVsYXBzZWRTZWM6IDAsXG4gICAgICBoaXRzOiAwLFxuICAgICAgdGFyZ2V0SGl0cyxcbiAgICAgIGNvbWJvOiAwLFxuICAgICAgYmVzdENvbWJvOiAwLFxuICAgICAgY3Jvd2RTeW5jZWQ6IHRydWUsXG4gICAgICBsYXN0RmVlZGJhY2s6ICdIaXQgdGhlIGJlYXQhJyxcbiAgICAgIGJlYXRPZmZzZXRzOiBbXSxcbiAgICB9O1xuICAgIHRoaXMubmV4dEJlYXRJbmRleFRvSnVkZ2UgPSAxO1xuICAgIHRoaXMuYmVhdEp1ZGdlZFNldC5jbGVhcigpO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ21fcmh5dGhtJyk7XG4gICAgdGhpcy5zeW5jSHVkKFxuICAgICAgJzxzdHJvbmc+Umh5dGhtIFJlc2N1ZSBBY3RpdmUhPC9zdHJvbmc+IFByZXNzIDxzdHJvbmc+U1BBQ0U8L3N0cm9uZz4gb3IgdGFwIDxzdHJvbmc+U1lOQyBCRUFUPC9zdHJvbmc+IGFzIGVhY2ggZ29sZCBwdWxzZSBoaXRzIHRoZSB0ZWFsIHpvbmUhJ1xuICAgICk7XG4gICAgdGhpcy5odWQudXBkYXRlUmh5dGhtUGFuZWwodGhpcy5yaHl0aG0pO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJSaHl0aG1JbnB1dCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3BsYXphX3JoeXRobScgfHwgIXRoaXMucmh5dGhtLmFjdGl2ZSkgcmV0dXJuO1xuXG4gICAgY29uc3QgaW50ZXJ2YWwgPSB0aGlzLnJoeXRobS5iZWF0SW50ZXJ2YWxTZWM7XG4gICAgY29uc3QgbmVhcmVzdEJlYXQgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHRoaXMucmh5dGhtLmVsYXBzZWRTZWMgLyBpbnRlcnZhbCkpO1xuICAgIGNvbnN0IGJlYXRUaW1lID0gbmVhcmVzdEJlYXQgKiBpbnRlcnZhbDtcbiAgICBjb25zdCBkZWx0YSA9IE1hdGguYWJzKHRoaXMucmh5dGhtLmVsYXBzZWRTZWMgLSBiZWF0VGltZSk7XG5cbiAgICAvLyBGb3JnaXZpbmcgSy0xMiBoaXQgd2luZG93OiArLy0gMC4xOXNcbiAgICBpZiAoZGVsdGEgPD0gMC4xOSAmJiAhdGhpcy5iZWF0SnVkZ2VkU2V0LmhhcyhuZWFyZXN0QmVhdCkpIHtcbiAgICAgIHRoaXMuYmVhdEp1ZGdlZFNldC5hZGQobmVhcmVzdEJlYXQpO1xuICAgICAgdGhpcy5uZXh0QmVhdEluZGV4VG9KdWRnZSA9IE1hdGgubWF4KHRoaXMubmV4dEJlYXRJbmRleFRvSnVkZ2UsIG5lYXJlc3RCZWF0ICsgMSk7XG4gICAgICB0aGlzLnJoeXRobS5oaXRzICs9IDE7XG4gICAgICB0aGlzLnJoeXRobS5jb21ibyArPSAxO1xuICAgICAgdGhpcy5yaHl0aG0uYmVzdENvbWJvID0gTWF0aC5tYXgodGhpcy5yaHl0aG0uYmVzdENvbWJvLCB0aGlzLnJoeXRobS5jb21ibyk7XG4gICAgICB0aGlzLnJoeXRobS5jcm93ZFN5bmNlZCA9IHRydWU7XG4gICAgICB0aGlzLnJoeXRobS5sYXN0RmVlZGJhY2sgPSAnSU4gU1lOQyEnO1xuICAgICAgdGhpcy5zY29yZSArPSA1MCArIHRoaXMucmh5dGhtLmNvbWJvICogMTA7XG5cbiAgICAgIC8vIFZpc3VhbCAmIGF1ZGlvIGNlbGVicmF0aW9uXG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NmeF9iZWF0X2hpdCcsIDEgKyBNYXRoLm1pbigwLjIsIHRoaXMucmh5dGhtLmNvbWJvICogMC4wMjUpKTtcbiAgICAgIHRoaXMuc3luY1JpcHBsZVJhZGl1cyA9IDE4O1xuICAgICAgdGhpcy5zeW5jUmlwcGxlQ29sb3IgPSAweDFjOWM4YztcbiAgICAgIHRoaXMuc3luY1JpcHBsZUFscGhhID0gMC45O1xuXG4gICAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5ieXN0YW5kZXJzKSB7XG4gICAgICAgIGlmIChiLmFzc2lnbmVkUm9sZSkge1xuICAgICAgICAgIGIuc3ByaXRlLnNldFRleHR1cmUoJ2NoYXJfaGVscGVyJyk7XG4gICAgICAgICAgYi5zcHJpdGUuY2xlYXJUaW50KCk7XG4gICAgICAgICAgYi5zdGF0dXNUZXh0LnNldFRleHQoYi5hc3NpZ25lZFJvbGUuc2hvcnRBY3Rpb24pO1xuICAgICAgICAgIGIuc3RhdHVzVGV4dC5zZXRTdHlsZSh7IGJhY2tncm91bmRDb2xvcjogYi5hc3NpZ25lZFJvbGUuY29sb3JIZXgsIGNvbG9yOiAnI2ZmZmZmZicgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMucmh5dGhtLmhpdHMgPj0gdGhpcy5yaHl0aG0udGFyZ2V0SGl0cykge1xuICAgICAgICB0aGlzLmNvbXBsZXRlU2NlbmFyaW8oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnN5bmNIdWQoXG4gICAgICAgIGA8c3Ryb25nPlN5bmNlZCEgKCR7dGhpcy5yaHl0aG0uY29tYm99XHUwMEQ3KTwvc3Ryb25nPiBFdmVyeW9uZSBpcyBtb3ZpbmcgdG9nZXRoZXJcdTIwMTRrZWVwIGhpdHRpbmcgdGhlIGJlYXQhYFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50cmlnZ2VyUmh5dGhtTWlzcygnTWlzc2VkIGN1ZSEgQ3Jvd2QgZnJvemUgYmFjayBpbnRvIHBhc3NpdmUgd2FpdGluZ1x1MjAxNGhpdCB0aGUgbmV4dCBiZWF0IHRvIHJhbGx5IScpO1xuICAgIH1cblxuICAgIHRoaXMuaHVkLnVwZGF0ZVJoeXRobVBhbmVsKHRoaXMucmh5dGhtKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlclJoeXRobU1pc3MocmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnJoeXRobS5jb21ibyA9IDA7XG4gICAgdGhpcy5yaHl0aG0uY3Jvd2RTeW5jZWQgPSBmYWxzZTtcbiAgICB0aGlzLnJoeXRobS5sYXN0RmVlZGJhY2sgPSAnU1RBTExFRCEnO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X2JlYXRfbWlzcycpO1xuICAgIHRoaXMuc3luY1JpcHBsZVJhZGl1cyA9IDE0O1xuICAgIHRoaXMuc3luY1JpcHBsZUNvbG9yID0gMHhlNTUzNGI7XG4gICAgdGhpcy5zeW5jUmlwcGxlQWxwaGEgPSAwLjc1O1xuXG4gICAgLy8gUmV2ZXJ0IGFzc2lnbmVkIGhlbHBlcnMgdmlzdWFsbHkgaW50byBwYXNzaXZlIHdhaXRpbmcgdW50aWwgbmV4dCBjdWUgaXMgaGl0XG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnlzdGFuZGVycykge1xuICAgICAgaWYgKGIuYXNzaWduZWRSb2xlKSB7XG4gICAgICAgIGIuc3ByaXRlLnNldFRleHR1cmUoJ2NoYXJfYnlzdGFuZGVyJyk7XG4gICAgICAgIGIuc3ByaXRlLnNldFRpbnQoMHhjYmQ1ZTEpO1xuICAgICAgICBiLnN0YXR1c1RleHQuc2V0VGV4dCgnPyBXYWl0aW5nLi4uJyk7XG4gICAgICAgIGIuc3RhdHVzVGV4dC5zZXRTdHlsZSh7IGJhY2tncm91bmRDb2xvcjogJyM2NDc0OGInLCBjb2xvcjogJyNmZmZmZmYnIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3luY0h1ZChgPHN0cm9uZz5Dcm93ZCBSZXZlcnRlZCE8L3N0cm9uZz4gJHtyZWFzb259YCk7XG4gICAgdGhpcy5odWQudXBkYXRlUmh5dGhtUGFuZWwodGhpcy5yaHl0aG0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZVNjZW5hcmlvKCk6IHZvaWQge1xuICAgIHRoaXMucmh5dGhtLmFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtX2xhYicpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2Z4X3dpbicpO1xuICAgIHRoaXMuc2NvcmUgKz0gMjUwO1xuXG4gICAgY29uc3QgaXNGaW5hbCA9IHRoaXMuc2NlbmFyaW9JbmRleCA+PSBTQ0VOQVJJT1MubGVuZ3RoIC0gMTtcbiAgICB0aGlzLnBoYXNlID0gaXNGaW5hbCA/ICd2aWN0b3J5JyA6ICdzY2VuYXJpb19jb21wbGV0ZSc7XG4gICAgaWYgKGlzRmluYWwpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgIH1cblxuICAgIHRoaXMuaHVkLnNob3dTY2VuYXJpb1Jlc3VsdCh7XG4gICAgICB3b246IHRydWUsXG4gICAgICBpc0ZpbmFsTGV2ZWw6IGlzRmluYWwsXG4gICAgICB0aXRsZTogdGhpcy5zY2VuYXJpby5zdWNjZXNzVGl0bGUsXG4gICAgICB0YWtlYXdheTogdGhpcy5zY2VuYXJpby5zdWNjZXNzVGFrZWF3YXksXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICB9KTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmFpbFNjZW5hcmlvKCk6IHZvaWQge1xuICAgIHRoaXMucGhhc2UgPSAnc2NlbmFyaW9fZmFpbGVkJztcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZnhfYmVhdF9taXNzJyk7XG4gICAgdGhpcy5odWQuc2hvd1NjZW5hcmlvUmVzdWx0KHtcbiAgICAgIHdvbjogZmFsc2UsXG4gICAgICBpc0ZpbmFsTGV2ZWw6IGZhbHNlLFxuICAgICAgdGl0bGU6ICdHcm91cHRoaW5rIExvY2tlZCBJbiEnLFxuICAgICAgdGFrZWF3YXk6XG4gICAgICAgICdQZWVyIHByZXNzdXJlIHJlYWNoZWQgMTAwJSBiZWZvcmUgZGlzc2VudGVycyBicm9rZSBib3RoIGNsdXN0ZXJzLiBUcnkgcGxhY2luZyBJbmRlcGVuZGVudCBEaXNzZW50ZXJzIHJpZ2h0IG5leHQgdG8gdGhlIGhlc2l0YW50IHZvdGVycyBxdWlja2x5IScsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICB9KTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0V29ybGQoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIHRoaXMuY2VudGVyWCA9IHcgLyAyO1xuICAgIHRoaXMuY2VudGVyWSA9IGggLyAyICsgKGggPiA1MDAgPyAyOCA6IDEyKTtcblxuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpO1xuICAgICAgY29uc3Qgc2NhbGVYID0gdyAvIHRoaXMuYmdJbWFnZS53aWR0aDtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IGggLyB0aGlzLmJnSW1hZ2UuaGVpZ2h0O1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFNjYWxlKE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NlbmFyaW8ua2luZCA9PT0gJ2JvYXJkcm9vbScpIHtcbiAgICAgIC8vIEZpdCBvdmFsIHRhYmxlIGNvbWZvcnRhYmx5IGluc2lkZSB2aWV3cG9ydCB3aXRoIHJvb20gZm9yIHNlYXRzIGFuZCB0b3AvYm90dG9tIEhVRFxuICAgICAgY29uc3QgYXZhaWxXID0gdyAqIDAuODQ7XG4gICAgICBjb25zdCBhdmFpbEggPSBoICogMC41MDtcbiAgICAgIHRoaXMuYm9hcmRTY2FsZSA9IE1hdGgubWluKGF2YWlsVyAvIDU2MCwgYXZhaWxIIC8gMzQwLCAxLjE4KTtcblxuICAgICAgaWYgKHRoaXMudGFibGVJbWFnZSkge1xuICAgICAgICB0aGlzLnRhYmxlSW1hZ2VcbiAgICAgICAgICAuc2V0UG9zaXRpb24odGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclkpXG4gICAgICAgICAgLnNldFNjYWxlKHRoaXMuYm9hcmRTY2FsZSAqIDEuMDIpO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5leGhpYml0Q29udGFpbmVyKSB7XG4gICAgICAgIHRoaXMuZXhoaWJpdENvbnRhaW5lclxuICAgICAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSlcbiAgICAgICAgICAuc2V0U2NhbGUoTWF0aC5tYXgoMC43MiwgTWF0aC5taW4oMS4wNSwgdGhpcy5ib2FyZFNjYWxlKSkpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmxheW91dEJvYXJkcm9vbVNlYXRzKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxhemFSYWRpdXMgPSBNYXRoLm1pbih3ICogMC40MiwgaCAqIDAuMzQsIDI1NSk7XG4gICAgICBjb25zdCBzcHJpdGVTY2FsZSA9IE1hdGgubWF4KDAuMjQsIE1hdGgubWluKDAuMzYsIHRoaXMucGxhemFSYWRpdXMgLyA2NjApKTtcblxuICAgICAgaWYgKHRoaXMucGF0aWVudEltYWdlKSB7XG4gICAgICAgIHRoaXMucGF0aWVudEltYWdlXG4gICAgICAgICAgLnNldFBvc2l0aW9uKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZKVxuICAgICAgICAgIC5zZXRTY2FsZShzcHJpdGVTY2FsZSAqIDEuMTUpO1xuICAgICAgfVxuXG4gICAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5ieXN0YW5kZXJzKSB7XG4gICAgICAgIGNvbnN0IHJhZCA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKGIuY2ZnLmFuZ2xlRGVnKTtcbiAgICAgICAgY29uc3QgZGlzdCA9IHRoaXMucGxhemFSYWRpdXMgKiBiLmNmZy5yYWRpdXNSYXRpbztcbiAgICAgICAgYi5iYXNlWCA9IHRoaXMuY2VudGVyWCArIE1hdGguY29zKHJhZCkgKiBkaXN0O1xuICAgICAgICBiLmJhc2VZID0gdGhpcy5jZW50ZXJZICsgTWF0aC5zaW4ocmFkKSAqIGRpc3Q7XG4gICAgICAgIGIueCA9IGIuYmFzZVg7XG4gICAgICAgIGIueSA9IGIuYmFzZVk7XG4gICAgICAgIC8vIEZhY2UgaW53YXJkIHRvd2FyZCB0aGUgZmFsbGVuIGN5Y2xpc3QgKHRvcC1kb3duIHNwcml0ZXMgZmFjZSBVUCBhdCByb3RhdGlvbiAwKVxuICAgICAgICBiLmFuZ2xlUmFkID0gTWF0aC5hdGFuMih0aGlzLmNlbnRlclkgLSBiLnksIHRoaXMuY2VudGVyWCAtIGIueCkgKyBNYXRoLlBJIC8gMjtcblxuICAgICAgICBiLnNwcml0ZS5zZXRQb3NpdGlvbihiLngsIGIueSkuc2V0Um90YXRpb24oYi5hbmdsZVJhZCkuc2V0U2NhbGUoc3ByaXRlU2NhbGUpO1xuICAgICAgICBiLmhpdFpvbmUuc2V0UG9zaXRpb24oYi54LCBiLnkpO1xuICAgICAgICBiLm5hbWVUZXh0LnNldFBvc2l0aW9uKGIueCwgYi55ICsgMzQgKiAoc3ByaXRlU2NhbGUgLyAwLjMpKTtcbiAgICAgICAgYi5zdGF0dXNUZXh0LnNldFBvc2l0aW9uKGIueCwgYi55IC0gMzQgKiAoc3ByaXRlU2NhbGUgLyAwLjMpKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxheW91dEJvYXJkcm9vbVNlYXRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHJ4ID0gMjUwICogdGhpcy5ib2FyZFNjYWxlO1xuICAgIGNvbnN0IHJ5ID0gMTQ4ICogdGhpcy5ib2FyZFNjYWxlO1xuICAgIGNvbnN0IHNwcml0ZVNjYWxlID0gMC4zNiAqIHRoaXMuYm9hcmRTY2FsZTtcblxuICAgIGZvciAoY29uc3Qgc2VhdCBvZiB0aGlzLnNlYXRzKSB7XG4gICAgICBzZWF0LnggPSB0aGlzLmNlbnRlclggKyBzZWF0LmNmZy5ueCAqIHJ4O1xuICAgICAgc2VhdC55ID0gdGhpcy5jZW50ZXJZICsgc2VhdC5jZmcubnkgKiByeTtcbiAgICAgIC8vIFRvcCByb3cgZmFjZXMgRE9XTiB0b3dhcmQgdGFibGUgKFBJKSwgYm90dG9tIHJvdyBmYWNlcyBVUCB0b3dhcmQgdGFibGUgKDApXG4gICAgICBzZWF0LmFuZ2xlUmFkID0gc2VhdC5jZmcubnkgPCAwID8gTWF0aC5QSSA6IDA7XG5cbiAgICAgIHNlYXQuc3ByaXRlPy5zZXRQb3NpdGlvbihzZWF0LngsIHNlYXQueSkuc2V0Um90YXRpb24oc2VhdC5hbmdsZVJhZCkuc2V0U2NhbGUoc3ByaXRlU2NhbGUpO1xuICAgICAgc2VhdC5yaW5nPy5zZXRQb3NpdGlvbihzZWF0LngsIHNlYXQueSkuc2V0U2NhbGUoTWF0aC5tYXgoMC43NSwgdGhpcy5ib2FyZFNjYWxlKSk7XG4gICAgICBzZWF0LmhpdFpvbmU/LnNldFBvc2l0aW9uKHNlYXQueCwgc2VhdC55KTtcblxuICAgICAgY29uc3QgbGFiZWxEaXIgPSBzZWF0LmNmZy5ueSA8IDAgPyAtMSA6IDE7XG4gICAgICBzZWF0Lm5hbWVUZXh0Py5zZXRQb3NpdGlvbihzZWF0LngsIHNlYXQueSArIGxhYmVsRGlyICogNDQgKiB0aGlzLmJvYXJkU2NhbGUpO1xuICAgICAgc2VhdC52b3RlVGV4dD8uc2V0UG9zaXRpb24oc2VhdC54LCBzZWF0LnkgLSBsYWJlbERpciAqIDM2ICogdGhpcy5ib2FyZFNjYWxlKTtcbiAgICAgIHNlYXQucGFuaWNCYWRnZT8uc2V0UG9zaXRpb24oc2VhdC54LCBzZWF0LnkgLSBsYWJlbERpciAqIDU4ICogdGhpcy5ib2FyZFNjYWxlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhTXM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGFNcyAvIDEwMDApO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5zY2VuYXJpby5raW5kID09PSAnYm9hcmRyb29tJykge1xuICAgICAgdGhpcy51cGRhdGVCb2FyZHJvb20oZHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnVwZGF0ZVBsYXphKGR0KTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdEeW5hbWljVmVjdG9ycygpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCb2FyZHJvb20oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIFB1bHNlIG9wZW4gc2VhdCByaW5ncyBzbyB0aGV5IGFyZSB1bm1pc3Rha2FibHkgY2xpY2thYmxlXG4gICAgZm9yIChjb25zdCBzZWF0IG9mIHRoaXMuc2VhdHMpIHtcbiAgICAgIGlmIChzZWF0LnJvbGUgPT09ICdlbXB0eScgJiYgc2VhdC5yaW5nKSB7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDUuMikgKiAwLjE7XG4gICAgICAgIHNlYXQucmluZy5zZXRTY2FsZShNYXRoLm1heCgwLjc1LCB0aGlzLmJvYXJkU2NhbGUpICogcHVsc2UpO1xuICAgICAgfVxuICAgICAgaWYgKHNlYXQucGFuaWNraW5nICYmIHNlYXQuc3ByaXRlKSB7XG4gICAgICAgIHNlYXQuc3ByaXRlLnggPSBzZWF0LnggKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA1NSkgKiA0LjU7XG4gICAgICAgIHNlYXQuc3ByaXRlLnkgPSBzZWF0LnkgKyBNYXRoLmNvcyh0aGlzLnNpbVRpbWUgKiA0OCkgKiAyLjU7XG4gICAgICB9IGVsc2UgaWYgKHNlYXQuc3ByaXRlKSB7XG4gICAgICAgIHNlYXQuc3ByaXRlLnggPSBzZWF0Lng7XG4gICAgICAgIHNlYXQuc3ByaXRlLnkgPSBzZWF0Lnk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUGVlciBwcmVzc3VyZSB0aW1lciBkdXJpbmcgYWN0aXZlIGJvYXJkcm9vbV9wbGFjZVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnYm9hcmRyb29tX3BsYWNlJyAmJiAodGhpcy5zY2VuYXJpby5wcmVzc3VyZVJhdGVQZXJTZWMgPz8gMCkgPiAwKSB7XG4gICAgICB0aGlzLnByZXNzdXJlUGVyY2VudCA9IE1hdGgubWluKFxuICAgICAgICAxMDAsXG4gICAgICAgIHRoaXMucHJlc3N1cmVQZXJjZW50ICsgKHRoaXMuc2NlbmFyaW8ucHJlc3N1cmVSYXRlUGVyU2VjID8/IDApICogZHRcbiAgICAgICk7XG4gICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgIGlmICh0aGlzLnByZXNzdXJlUGVyY2VudCA+PSAxMDApIHtcbiAgICAgICAgdGhpcy5mYWlsU2NlbmFyaW8oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFBhbmljIFJlY2hlY2sgdGltZXIgLT4gZmxpcCBhcnJvd3MgJiB2b3RlcyFcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2JvYXJkcm9vbV9wYW5pYycpIHtcbiAgICAgIHRoaXMucGFuaWNUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnBhbmljVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NmeF9mbGlwJyk7XG4gICAgICAgIGZvciAoY29uc3Qgc2VhdCBvZiB0aGlzLnNlYXRzKSB7XG4gICAgICAgICAgaWYgKHRoaXMuYWN0aXZlUGFuaWNDbHVzdGVycy5oYXMoc2VhdC5jZmcuY2x1c3RlcikpIHtcbiAgICAgICAgICAgIHNlYXQucGFuaWNraW5nID0gZmFsc2U7XG4gICAgICAgICAgICBzZWF0LmZsaXBwZWQgPSB0cnVlO1xuICAgICAgICAgICAgc2VhdC5wYW5pY0JhZGdlPy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgICAgICAgIHNlYXQuc3ByaXRlPy5jbGVhclRpbnQoKTtcbiAgICAgICAgICAgIHNlYXQudm90ZVRleHQ/LnNldFRleHQoc2VhdC5jZmcuaG9uZXN0Vm90ZUxhYmVsKTtcbiAgICAgICAgICAgIHNlYXQudm90ZVRleHQ/LnNldFN0eWxlKHsgYmFja2dyb3VuZENvbG9yOiAnIzEzNzg2YicsIGNvbG9yOiAnI2ZmZmZmZicgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHRoaXMuYWN0aXZlUGFuaWNDbHVzdGVycy5jbGVhcigpO1xuXG4gICAgICAgIC8vIENoZWNrIGlmIEFMTCBub24tZW1wdHkgc2VhdHMgYXJlIG5vdyBmbGlwcGVkIVxuICAgICAgICBjb25zdCBhbGxGbGlwcGVkID0gdGhpcy5zZWF0c1xuICAgICAgICAgIC5maWx0ZXIoKHMpID0+IHMucm9sZSAhPT0gJ2VtcHR5JylcbiAgICAgICAgICAuZXZlcnkoKHMpID0+IHMuZmxpcHBlZCk7XG5cbiAgICAgICAgaWYgKGFsbEZsaXBwZWQpIHtcbiAgICAgICAgICB0aGlzLnBoYXNlID0gJ2JvYXJkcm9vbV9mbGlwcGVkJztcbiAgICAgICAgICB0aGlzLmZsaXBEZWxheVRpbWVyID0gMS4xO1xuICAgICAgICAgIHRoaXMuc3luY0h1ZChcbiAgICAgICAgICAgICc8c3Ryb25nPkluZmx1ZW5jZSBGbGlwcGVkITwvc3Ryb25nPiBIb25lc3QgZXZpZGVuY2UgYnJva2UgY29uZm9ybWl0eSBhY3Jvc3MgdGhlIHdob2xlIHRhYmxlISdcbiAgICAgICAgICApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMucGhhc2UgPSAnYm9hcmRyb29tX3BsYWNlJztcbiAgICAgICAgICB0aGlzLnN5bmNIdWQoXG4gICAgICAgICAgICAnPHN0cm9uZz5DbHVzdGVyIEZsaXBwZWQhPC9zdHJvbmc+IE5vdyBwbGFjZSB5b3VyIG5leHQgRGlzc2VudGVyIHRvIGJyZWFrIHRoZSByZW1haW5pbmcgZ3JvdXB0aGluayBjbHVzdGVyISdcbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnYm9hcmRyb29tX2ZsaXBwZWQnKSB7XG4gICAgICB0aGlzLmZsaXBEZWxheVRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuZmxpcERlbGF5VGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmNvbXBsZXRlU2NlbmFyaW8oKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBsYXphKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBBbmltYXRlIGJ5c3RhbmRlcnMvaGVscGVyc1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJ5c3RhbmRlcnMpIHtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAncGxhemFfcmh5dGhtJyAmJiBiLmFzc2lnbmVkUm9sZSAmJiB0aGlzLnJoeXRobS5jcm93ZFN5bmNlZCkge1xuICAgICAgICAvLyBNb3ZlIGluIGNyaXNwIGNob3Jlb2dyYXBoZWQgc3luYyB0byB0aGUgQlBNIVxuICAgICAgICBjb25zdCBiZWF0UGhhc2UgPSAodGhpcy5yaHl0aG0uZWxhcHNlZFNlYyAvIHRoaXMucmh5dGhtLmJlYXRJbnRlcnZhbFNlYykgKiBNYXRoLlBJICogMjtcbiAgICAgICAgY29uc3Qgc3RlcEluID0gTWF0aC5tYXgoMCwgTWF0aC5zaW4oYmVhdFBoYXNlKSkgKiAxODtcbiAgICAgICAgY29uc3QgZGlyWCA9IE1hdGguY29zKFBoYXNlci5NYXRoLkRlZ1RvUmFkKGIuY2ZnLmFuZ2xlRGVnKSk7XG4gICAgICAgIGNvbnN0IGRpclkgPSBNYXRoLnNpbihQaGFzZXIuTWF0aC5EZWdUb1JhZChiLmNmZy5hbmdsZURlZykpO1xuICAgICAgICBiLnggPSBiLmJhc2VYIC0gZGlyWCAqIHN0ZXBJbjtcbiAgICAgICAgYi55ID0gYi5iYXNlWSAtIGRpclkgKiBzdGVwSW47XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBHZW50bGUgaWRsZSBzd2F5IChvciBwYXNzaXZlIHJlY29pbClcbiAgICAgICAgY29uc3Qgc3dheSA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDIuMiArIGIucHVsc2VPZmZzZXQpICogMi41O1xuICAgICAgICBiLnggPSBiLmJhc2VYICsgc3dheTtcbiAgICAgICAgYi55ID0gYi5iYXNlWTtcbiAgICAgIH1cbiAgICAgIGIuc3ByaXRlLnNldFBvc2l0aW9uKGIueCwgYi55KTtcbiAgICAgIGIuaGl0Wm9uZS5zZXRQb3NpdGlvbihiLngsIGIueSk7XG4gICAgICBiLm5hbWVUZXh0LnNldFBvc2l0aW9uKGIueCwgYi55ICsgMzQpO1xuICAgICAgYi5zdGF0dXNUZXh0LnNldFBvc2l0aW9uKGIueCwgYi55IC0gMzQpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN5bmNSaXBwbGVBbHBoYSA+IDApIHtcbiAgICAgIHRoaXMuc3luY1JpcHBsZVJhZGl1cyArPSAyNjAgKiBkdDtcbiAgICAgIHRoaXMuc3luY1JpcHBsZUFscGhhID0gTWF0aC5tYXgoMCwgdGhpcy5zeW5jUmlwcGxlQWxwaGEgLSAxLjUgKiBkdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdwbGF6YV9yaHl0aG0nICYmIHRoaXMucmh5dGhtLmFjdGl2ZSkge1xuICAgICAgdGhpcy5yaHl0aG0uZWxhcHNlZFNlYyArPSBkdDtcbiAgICAgIGNvbnN0IGludGVydmFsID0gdGhpcy5yaHl0aG0uYmVhdEludGVydmFsU2VjO1xuXG4gICAgICAvLyBEZXRlY3QgbWlzc2VkIGJlYXQgdGhhdCBzY3JvbGxlZCBwYXN0IHRoZSB0YXJnZXQgem9uZVxuICAgICAgY29uc3QgbWlzc2VkVGltZSA9IHRoaXMubmV4dEJlYXRJbmRleFRvSnVkZ2UgKiBpbnRlcnZhbCArIDAuMjE7XG4gICAgICBpZiAodGhpcy5yaHl0aG0uZWxhcHNlZFNlYyA+IG1pc3NlZFRpbWUpIHtcbiAgICAgICAgaWYgKCF0aGlzLmJlYXRKdWRnZWRTZXQuaGFzKHRoaXMubmV4dEJlYXRJbmRleFRvSnVkZ2UpKSB7XG4gICAgICAgICAgdGhpcy5iZWF0SnVkZ2VkU2V0LmFkZCh0aGlzLm5leHRCZWF0SW5kZXhUb0p1ZGdlKTtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJSaHl0aG1NaXNzKCdBIGJlYXQgcGFzc2VkIHVuaGl0XHUyMDE0aGVscGVycyBwYXVzZWQhIEhpdCB0aGUgbmV4dCBiZWF0IHRvIGdldCBiYWNrIGluIHN5bmMuJyk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5uZXh0QmVhdEluZGV4VG9KdWRnZSArPSAxO1xuICAgICAgfVxuXG4gICAgICAvLyBDb21wdXRlIHZpc2libGUgYmVhdCBvZmZzZXRzIGZvciB0aGUgUmh5dGhtIFN5bmMgQmFyXG4gICAgICBjb25zdCBjdXJyZW50QmVhdEZsb2F0ID0gdGhpcy5yaHl0aG0uZWxhcHNlZFNlYyAvIGludGVydmFsO1xuICAgICAgY29uc3Qgc3RhcnRCZWF0ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihjdXJyZW50QmVhdEZsb2F0KSAtIDEpO1xuICAgICAgY29uc3Qgb2Zmc2V0czogbnVtYmVyW10gPSBbXTtcbiAgICAgIGZvciAobGV0IGkgPSBzdGFydEJlYXQ7IGkgPD0gc3RhcnRCZWF0ICsgNDsgaSsrKSB7XG4gICAgICAgIGlmICh0aGlzLmJlYXRKdWRnZWRTZXQuaGFzKGkpKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgZGlmZkJlYXRzID0gaSAtIGN1cnJlbnRCZWF0RmxvYXQ7IC8vIDAgPSByaWdodCBvbiB0YXJnZXQgem9uZVxuICAgICAgICBjb25zdCBub3JtYWxpemVkID0gZGlmZkJlYXRzIC8gMS44O1xuICAgICAgICBpZiAobm9ybWFsaXplZCA+PSAtMC42ICYmIG5vcm1hbGl6ZWQgPD0gMS4xKSB7XG4gICAgICAgICAgb2Zmc2V0cy5wdXNoKG5vcm1hbGl6ZWQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLnJoeXRobS5iZWF0T2Zmc2V0cyA9IG9mZnNldHM7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVSaHl0aG1QYW5lbCh0aGlzLnJoeXRobSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RHluYW1pY1ZlY3RvcnMoKTogdm9pZCB7XG4gICAgdGhpcy5hcnJvd0dmeC5jbGVhcigpO1xuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcblxuICAgIGlmICh0aGlzLnNjZW5hcmlvLmtpbmQgPT09ICdib2FyZHJvb20nKSB7XG4gICAgICAvLyBEcmF3IHNoaWZ0aW5nIGluZmx1ZW5jZSBhcnJvd3MgYmV0d2VlbiBzZWF0cyFcbiAgICAgIGNvbnN0IGhlc2l0YW50cyA9IHRoaXMuc2VhdHMuZmlsdGVyKChzKSA9PiBzLmNmZy5pbml0aWFsUm9sZSA9PT0gJ2hlc2l0YW50Jyk7XG4gICAgICBjb25zdCBkaXNzZW50ZXJzID0gdGhpcy5zZWF0cy5maWx0ZXIoKHMpID0+IHMucm9sZSA9PT0gJ2Rpc3NlbnRlcicpO1xuXG4gICAgICBmb3IgKGNvbnN0IGggb2YgaGVzaXRhbnRzKSB7XG4gICAgICAgIC8vIENvbmZvcm1pc3QgcHJlc3N1cmUgYXJyb3dzIC0+IGhlc2l0YW50XG4gICAgICAgIGNvbnN0IHBlZXJzID0gdGhpcy5zZWF0cy5maWx0ZXIoXG4gICAgICAgICAgKHMpID0+IHMuY2ZnLmNsdXN0ZXIgPT09IGguY2ZnLmNsdXN0ZXIgJiYgcy5jZmcuaW5pdGlhbFJvbGUgPT09ICdjb25mb3JtaXN0J1xuICAgICAgICApO1xuICAgICAgICBmb3IgKGNvbnN0IHAgb2YgcGVlcnMpIHtcbiAgICAgICAgICBpZiAocC5mbGlwcGVkKSB7XG4gICAgICAgICAgICB0aGlzLmRyYXdJbmZsdWVuY2VBcnJvdyhwLngsIHAueSwgaC54LCBoLnksIDB4MWM5YzhjLCAwLjg1LCB0cnVlKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHAucGFuaWNraW5nKSB7XG4gICAgICAgICAgICAvLyBEYXNoZWQgaml0dGVyeSBhbWJlciBhcnJvd3MgZHVyaW5nIHBhbmljIHJlY2hlY2tcbiAgICAgICAgICAgIHRoaXMuZHJhd0luZmx1ZW5jZUFycm93KHAueCwgcC55LCBoLngsIGgueSwgMHhlOWE4MjUsIDAuOSwgZmFsc2UpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAvLyBQdWxzaW5nIGNvcmFsLXJlZCBjb25mb3JtaXR5IHByZXNzdXJlIGFycm93c1xuICAgICAgICAgICAgdGhpcy5kcmF3SW5mbHVlbmNlQXJyb3cocC54LCBwLnksIGgueCwgaC55LCAweGU1NTM0YiwgMC44NSwgZmFsc2UpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBEaXNzZW50ZXIgaG9uZXN0IGluZmx1ZW5jZSB3YXZlcyAtPiBhbGwgc2VhdHMgaW4gc2FtZSBjbHVzdGVyXG4gICAgICBmb3IgKGNvbnN0IGQgb2YgZGlzc2VudGVycykge1xuICAgICAgICBjb25zdCByaW5nUiA9IDMyICsgKCh0aGlzLnNpbVRpbWUgKiA1NSkgJSA0Mik7XG4gICAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIChyaW5nUiAtIDMyKSAvIDQyKSAqIDAuNjU7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDMsIDB4MWM5YzhjLCBhbHBoYSk7XG4gICAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKGQueCwgZC55LCByaW5nUik7XG5cbiAgICAgICAgZm9yIChjb25zdCB0YXJnZXQgb2YgdGhpcy5zZWF0cykge1xuICAgICAgICAgIGlmICh0YXJnZXQgIT09IGQgJiYgdGFyZ2V0LmNmZy5jbHVzdGVyID09PSBkLmNmZy5jbHVzdGVyICYmIHRhcmdldC5yb2xlICE9PSAnZW1wdHknKSB7XG4gICAgICAgICAgICB0aGlzLmRyYXdJbmZsdWVuY2VBcnJvdyhkLngsIGQueSwgdGFyZ2V0LngsIHRhcmdldC55LCAweDFjOWM4YywgMC45NSwgdHJ1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIENpdmljIFBsYXphIGR5bmFtaWMgdmVjdG9yczogZW1lcmdlbmN5IHJpbmcgKyBieXN0YW5kZXIgZGlmZnVzaW9uIHZzIGhlbHBlciBzeW5jIGJlYW1zXG4gICAgICBjb25zdCBhbGVydFIgPSAzNiArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDUpICogNjtcbiAgICAgIHRoaXMuYXJyb3dHZngubGluZVN0eWxlKFxuICAgICAgICAzLFxuICAgICAgICB0aGlzLnBoYXNlID09PSAncGxhemFfcmh5dGhtJyAmJiB0aGlzLnJoeXRobS5jcm93ZFN5bmNlZCA/IDB4MWM5YzhjIDogMHhlNTUzNGIsXG4gICAgICAgIDAuNzVcbiAgICAgICk7XG4gICAgICB0aGlzLmFycm93R2Z4LnN0cm9rZUNpcmNsZSh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgYWxlcnRSKTtcblxuICAgICAgaWYgKHRoaXMuc3luY1JpcHBsZUFscGhhID4gMCkge1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSg1LCB0aGlzLnN5bmNSaXBwbGVDb2xvciwgdGhpcy5zeW5jUmlwcGxlQWxwaGEpO1xuICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZSh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgdGhpcy5zeW5jUmlwcGxlUmFkaXVzKTtcbiAgICAgIH1cblxuICAgICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnlzdGFuZGVycykge1xuICAgICAgICBpZiAoYi5hc3NpZ25lZFJvbGUpIHtcbiAgICAgICAgICBjb25zdCBhY3RpdmVTeW5jID1cbiAgICAgICAgICAgIHRoaXMucGhhc2UgIT09ICdwbGF6YV9yaHl0aG0nIHx8IHRoaXMucmh5dGhtLmNyb3dkU3luY2VkO1xuICAgICAgICAgIGNvbnN0IGNvbG9yID0gYWN0aXZlU3luYyA/IGIuYXNzaWduZWRSb2xlLmNvbG9ySW50IDogMHg2NDc0OGI7XG4gICAgICAgICAgdGhpcy5kcmF3SW5mbHVlbmNlQXJyb3coYi54LCBiLnksIHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCBjb2xvciwgYWN0aXZlU3luYyA/IDAuOTIgOiAwLjQ1LCBhY3RpdmVTeW5jKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBEaWZmdXNpb24gb2YgcmVzcG9uc2liaWxpdHkgaGF6eSByaW5nIGFyb3VuZCBwYXNzaXZlIGJ5c3RhbmRlcnNcbiAgICAgICAgICBjb25zdCBkciA9IDM0ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMi41ICsgYi5wdWxzZU9mZnNldCkgKiA0O1xuICAgICAgICAgIHRoaXMuYXJyb3dHZngubGluZVN0eWxlKDIsIDB4OTRhM2I4LCAwLjU1KTtcbiAgICAgICAgICB0aGlzLmFycm93R2Z4LnN0cm9rZUNpcmNsZShiLngsIGIueSwgZHIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SW5mbHVlbmNlQXJyb3coXG4gICAgeDE6IG51bWJlcixcbiAgICB5MTogbnVtYmVyLFxuICAgIHgyOiBudW1iZXIsXG4gICAgeTI6IG51bWJlcixcbiAgICBjb2xvcjogbnVtYmVyLFxuICAgIGFscGhhOiBudW1iZXIsXG4gICAgcG9zaXRpdmU6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZHggPSB4MiAtIHgxO1xuICAgIGNvbnN0IGR5ID0geTIgLSB5MTtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgIGlmIChkaXN0IDwgNDApIHJldHVybjtcblxuICAgIGNvbnN0IHV4ID0gZHggLyBkaXN0O1xuICAgIGNvbnN0IHV5ID0gZHkgLyBkaXN0O1xuICAgIGNvbnN0IHN0YXJ0WCA9IHgxICsgdXggKiAzNjtcbiAgICBjb25zdCBzdGFydFkgPSB5MSArIHV5ICogMzY7XG4gICAgY29uc3QgZW5kWCA9IHgyIC0gdXggKiAzODtcbiAgICBjb25zdCBlbmRZID0geTIgLSB1eSAqIDM4O1xuXG4gICAgdGhpcy5hcnJvd0dmeC5saW5lU3R5bGUoNCwgY29sb3IsIGFscGhhKTtcbiAgICB0aGlzLmFycm93R2Z4LmxpbmVCZXR3ZWVuKHN0YXJ0WCwgc3RhcnRZLCBlbmRYLCBlbmRZKTtcblxuICAgIC8vIEFuaW1hdGVkIHRyYXZlbGluZyBjaGV2cm9uIGFsb25nIHRoZSBhcnJvdyB0byBlbXBoYXNpemUgZGlyZWN0aW9uYWwgc29jaWFsIGluZmx1ZW5jZVxuICAgIGNvbnN0IHQgPSAodGhpcy5zaW1UaW1lICogKHBvc2l0aXZlID8gMS40IDogMC45KSkgJSAxO1xuICAgIGNvbnN0IG1pZFggPSBQaGFzZXIuTWF0aC5MaW5lYXIoc3RhcnRYLCBlbmRYLCB0KTtcbiAgICBjb25zdCBtaWRZID0gUGhhc2VyLk1hdGguTGluZWFyKHN0YXJ0WSwgZW5kWSwgdCk7XG4gICAgdGhpcy5kcmF3Q2hldnJvbihtaWRYLCBtaWRZLCBNYXRoLmF0YW4yKGR5LCBkeCksIDgsIGNvbG9yLCBhbHBoYSk7XG5cbiAgICAvLyBBcnJvd2hlYWQgYXQgZW5kXG4gICAgdGhpcy5kcmF3Q2hldnJvbihlbmRYLCBlbmRZLCBNYXRoLmF0YW4yKGR5LCBkeCksIDEwLCBjb2xvciwgYWxwaGEpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2hldnJvbihcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIGFuZ2xlOiBudW1iZXIsXG4gICAgc2l6ZTogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgYWxwaGE6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBhMSA9IGFuZ2xlICsgTWF0aC5QSSAqIDAuNzg7XG4gICAgY29uc3QgYTIgPSBhbmdsZSAtIE1hdGguUEkgKiAwLjc4O1xuICAgIHRoaXMuYXJyb3dHZngubGluZVN0eWxlKDMuNSwgY29sb3IsIGFscGhhKTtcbiAgICB0aGlzLmFycm93R2Z4LmxpbmVCZXR3ZWVuKHgsIHksIHggKyBNYXRoLmNvcyhhMSkgKiBzaXplLCB5ICsgTWF0aC5zaW4oYTEpICogc2l6ZSk7XG4gICAgdGhpcy5hcnJvd0dmeC5saW5lQmV0d2Vlbih4LCB5LCB4ICsgTWF0aC5jb3MoYTIpICogc2l6ZSwgeSArIE1hdGguc2luKGEyKSAqIHNpemUpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSHVkKG9iamVjdGl2ZU92ZXJyaWRlPzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5odWQudXBkYXRlSHVkKHRoaXMuc2NlbmFyaW8sIHRoaXMuZ2V0U25hcHNob3QoKSwgb2JqZWN0aXZlT3ZlcnJpZGUpO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBsZXZlbDogdGhpcy5zY2VuYXJpb0luZGV4ICsgMSxcbiAgICAgIHRvdGFsTGV2ZWxzOiBTQ0VOQVJJT1MubGVuZ3RoLFxuICAgICAgc2NlbmFyaW9JZDogdGhpcy5zY2VuYXJpby5pZCxcbiAgICAgIHNjZW5hcmlvS2luZDogdGhpcy5zY2VuYXJpby5raW5kLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBjb25jZXB0TW9kYWxPcGVuOiB0aGlzLnBoYXNlID09PSAnY29uY2VwdF9tb2RhbCcsXG4gICAgICBkaXNzZW50ZXJUb2tlbnNMZWZ0OiB0aGlzLmRpc3NlbnRlclRva2Vuc0xlZnQsXG4gICAgICBwcmVzc3VyZVBlcmNlbnQ6IE1hdGgucm91bmQodGhpcy5wcmVzc3VyZVBlcmNlbnQpLFxuICAgICAgYXNzaWduZWRSb2xlczogdGhpcy5hc3NpZ25lZFJvbGVJZHMuc2l6ZSxcbiAgICAgIHJlcXVpcmVkUm9sZXM6IHRoaXMuc2NlbmFyaW8ucmVxdWlyZWRSb2xlcz8ubGVuZ3RoID8/IDAsXG4gICAgICByaHl0aG1Qcm9ncmVzczogdGhpcy5yaHl0aG0uYWN0aXZlXG4gICAgICAgID8gTWF0aC5yb3VuZCgodGhpcy5yaHl0aG0uaGl0cyAvIE1hdGgubWF4KDEsIHRoaXMucmh5dGhtLnRhcmdldEhpdHMpKSAqIDEwMClcbiAgICAgICAgOiAwLFxuICAgICAgcmh5dGhtQ29tYm86IHRoaXMucmh5dGhtLmNvbWJvLFxuICAgICAgY3Jvd2RTeW5jZWQ6IHRoaXMucmh5dGhtLmNyb3dkU3luY2VkLFxuICAgICAgdW5sb2NrZWRDb25jZXB0czogQXJyYXkuZnJvbSh0aGlzLnVubG9ja2VkQ29uY2VwdHMpLFxuICAgICAgcGxheWVyOiB7IHg6IE1hdGgucm91bmQodGhpcy5jZW50ZXJYKSwgeTogTWF0aC5yb3VuZCh0aGlzLmNlbnRlclkpIH0sXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcDtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgU2NlbmFyaW9Db25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBTQ0VOQVJJT1M6IFNjZW5hcmlvQ29uZmlnW10gPSBbXG4gIC8vIFNDRU5BUklPIDE6IEludGVyYWN0aXZlIFR1dG9yaWFsIFx1MjAxNCBDbGFzc3Jvb20gQ2x1YiBWb3RlIChBc2NoIExpbmUgQ29uZm9ybWl0eSlcbiAge1xuICAgIGlkOiAnbGFiXzFfYXNjaF90dXRvcmlhbCcsXG4gICAgbGV2ZWxOdW1iZXI6IDEsXG4gICAgdGl0bGU6ICdUaGUgTGluZS1MZW5ndGggVm90ZScsXG4gICAga2lja2VyOiAnSW50ZXJhY3RpdmUgVHV0b3JpYWwgXHUyMDIyIExhYiAxIG9mIDQnLFxuICAgIGtpbmQ6ICdib2FyZHJvb20nLFxuICAgIGlzVHV0b3JpYWw6IHRydWUsXG4gICAgaW50cm9Db25jZXB0OiAnY29uZm9ybWl0eScsXG4gICAgb2JqZWN0aXZlVGV4dDpcbiAgICAgICdMb29rIGF0IHRoZSB0YWJsZTogVGFyZ2V0IExpbmUgWCBtYXRjaGVzIExpbmUgQlx1MjAxNHlldCB0aGUgY3Jvd2Qgdm90ZXMgXCJBXCIhIENsaWNrIHRoZSBnbG93aW5nIGdvbGQgc2VhdCB0byBwbGFjZSBhbiBJbmRlcGVuZGVudCBEaXNzZW50ZXIuJyxcbiAgICBzdWNjZXNzVGl0bGU6ICdDb25mb3JtaXR5IEJyb2tlbiEnLFxuICAgIHN1Y2Nlc3NUYWtlYXdheTpcbiAgICAgICdBcyBzb29uIGFzIE9ORSBob25lc3QgYWxseSBzcG9rZSB1cCwgdGhlIG1ham9yaXR5IHBhbmlja2VkIGFuZCByZWNoZWNrZWQgdGhlaXIgbm90ZXNcdTIwMTRmcmVlaW5nIE1heWEgdG8gdm90ZSBob25lc3RseSBmb3IgTGluZSBCIScsXG4gICAgZXhoaWJpdDoge1xuICAgICAgdGl0bGU6ICdXSElDSCBMSU5FIE1BVENIRVMgWD8nLFxuICAgICAga2luZDogJ2FzY2hfbGluZXMnLFxuICAgICAgd3JvbmdDb25zZW5zdXM6ICdMaW5lIEEnLFxuICAgICAgaG9uZXN0VHJ1dGg6ICdMaW5lIEIgXHUyNzEzJyxcbiAgICB9LFxuICAgIGRpc3NlbnRlclRva2VuczogMSxcbiAgICBwcmVzc3VyZVJhdGVQZXJTZWM6IDAsIC8vIFR1dG9yaWFsOiB6ZXJvIHN0cmVzcyB0aW1lclxuICAgIHNlYXRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc190b3BfMScsXG4gICAgICAgIGxhYmVsOiAnQWxleCcsXG4gICAgICAgIG54OiAtMC42MixcbiAgICAgICAgbnk6IC0wLjgyLFxuICAgICAgICBpbml0aWFsUm9sZTogJ2NvbmZvcm1pc3QnLFxuICAgICAgICBjbHVzdGVyOiAwLFxuICAgICAgICB3cm9uZ1ZvdGVMYWJlbDogJ1ZvdGU6IEEnLFxuICAgICAgICBob25lc3RWb3RlTGFiZWw6ICdXYWl0Li4uIEIhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc190b3BfMicsXG4gICAgICAgIGxhYmVsOiAnSm9yZGFuJyxcbiAgICAgICAgbng6IDAuMCxcbiAgICAgICAgbnk6IC0wLjg4LFxuICAgICAgICBpbml0aWFsUm9sZTogJ2NvbmZvcm1pc3QnLFxuICAgICAgICBjbHVzdGVyOiAwLFxuICAgICAgICB3cm9uZ1ZvdGVMYWJlbDogJ1ZvdGU6IEEnLFxuICAgICAgICBob25lc3RWb3RlTGFiZWw6ICdMaW5lIEIgXHUyNzEzJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc190b3BfMycsXG4gICAgICAgIGxhYmVsOiAnVGF5bG9yJyxcbiAgICAgICAgbng6IDAuNjIsXG4gICAgICAgIG55OiAtMC44MixcbiAgICAgICAgaW5pdGlhbFJvbGU6ICdjb25mb3JtaXN0JyxcbiAgICAgICAgY2x1c3RlcjogMCxcbiAgICAgICAgd3JvbmdWb3RlTGFiZWw6ICdWb3RlOiBBJyxcbiAgICAgICAgaG9uZXN0Vm90ZUxhYmVsOiAnTGluZSBCIFx1MjcxMycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NfYm90X2xlZnQnLFxuICAgICAgICBsYWJlbDogJ09wZW4gU2VhdCcsXG4gICAgICAgIG54OiAtMC41MixcbiAgICAgICAgbnk6IDAuODUsXG4gICAgICAgIGluaXRpYWxSb2xlOiAnZW1wdHknLFxuICAgICAgICBjbHVzdGVyOiAwLFxuICAgICAgICB3cm9uZ1ZvdGVMYWJlbDogJycsXG4gICAgICAgIGhvbmVzdFZvdGVMYWJlbDogJ0xpbmUgQiBcdTI3MTMnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzX2JvdF9taWQnLFxuICAgICAgICBsYWJlbDogJ01heWEgKEhlc2l0YW50KScsXG4gICAgICAgIG54OiAwLjA2LFxuICAgICAgICBueTogMC44OCxcbiAgICAgICAgaW5pdGlhbFJvbGU6ICdoZXNpdGFudCcsXG4gICAgICAgIGNsdXN0ZXI6IDAsXG4gICAgICAgIHdyb25nVm90ZUxhYmVsOiAnVWguLi4gQT8nLFxuICAgICAgICBob25lc3RWb3RlTGFiZWw6ICdMaW5lIEIgXHUyNzEzJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc19ib3RfcmlnaHQnLFxuICAgICAgICBsYWJlbDogJ1NhbScsXG4gICAgICAgIG54OiAwLjY1LFxuICAgICAgICBueTogMC44MixcbiAgICAgICAgaW5pdGlhbFJvbGU6ICdjb25mb3JtaXN0JyxcbiAgICAgICAgY2x1c3RlcjogMCxcbiAgICAgICAgd3JvbmdWb3RlTGFiZWw6ICdWb3RlOiBBJyxcbiAgICAgICAgaG9uZXN0Vm90ZUxhYmVsOiAnTGluZSBCIFx1MjcxMycsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gU0NFTkFSSU8gMjogQ2l0eSBCb2FyZHJvb20gQnVkZ2V0IChHcm91cHRoaW5rICYgRHVhbCBQcmVzc3VyZSBDbHVzdGVycylcbiAge1xuICAgIGlkOiAnbGFiXzJfYm9hcmRyb29tX2dyb3VwdGhpbmsnLFxuICAgIGxldmVsTnVtYmVyOiAyLFxuICAgIHRpdGxlOiAnQnJpZGdlIFNhZmV0eSBCb2FyZHJvb20nLFxuICAgIGtpY2tlcjogJ0dyb3VwdGhpbmsgTGFiIFx1MjAyMiBMYWIgMiBvZiA0JyxcbiAgICBraW5kOiAnYm9hcmRyb29tJyxcbiAgICBpbnRyb0NvbmNlcHQ6ICdncm91cHRoaW5rJyxcbiAgICBvYmplY3RpdmVUZXh0OlxuICAgICAgJ1R3byBoZXNpdGFudCB2b3RlcnMgKExpYW0gJiBTb2ZpYSkgYXJlIHVuZGVyIGhlYXZ5IGdyb3VwdGhpbmsgcHJlc3N1cmUhIFBsYWNlIHlvdXIgMiBEaXNzZW50ZXJzIGluIHRoZSBvcGVuIHNlYXRzIG5lYXIgQk9USCBjbHVzdGVycyBiZWZvcmUgcHJlc3N1cmUgaGl0cyAxMDAlLicsXG4gICAgc3VjY2Vzc1RpdGxlOiAnR3JvdXB0aGluayBTaGF0dGVyZWQhJyxcbiAgICBzdWNjZXNzVGFrZWF3YXk6XG4gICAgICAnUGxhY2luZyBhbiBob25lc3QgZmFjdC1jaGVja2VyIGluIGVhY2ggcHJlc3N1cmUgY2x1c3RlciBicm9rZSB0aGUgaWxsdXNpb24gb2YgdW5hbmltb3VzIGFncmVlbWVudFx1MjAxNHRoZSBib2FyZCB2b3RlZCB0byBpbnNwZWN0IHRoZSBicmlkZ2UhJyxcbiAgICBleGhpYml0OiB7XG4gICAgICB0aXRsZTogJ0NJVFkgQUdFTkRBOiBPTEQgUklWRVIgQlJJREdFJyxcbiAgICAgIGtpbmQ6ICdicmlkZ2VfZmFjdCcsXG4gICAgICB3cm9uZ0NvbnNlbnN1czogJ1NraXAgQ2hlY2snLFxuICAgICAgaG9uZXN0VHJ1dGg6ICdJbnNwZWN0IE5vdyBcdTI3MTMnLFxuICAgIH0sXG4gICAgZGlzc2VudGVyVG9rZW5zOiAyLFxuICAgIHByZXNzdXJlUmF0ZVBlclNlYzogMy4wLFxuICAgIHNlYXRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYl90bCcsXG4gICAgICAgIGxhYmVsOiAnVlAgQ2hlbicsXG4gICAgICAgIG54OiAtMC43MixcbiAgICAgICAgbnk6IC0wLjgyLFxuICAgICAgICBpbml0aWFsUm9sZTogJ2NvbmZvcm1pc3QnLFxuICAgICAgICBjbHVzdGVyOiAwLFxuICAgICAgICB3cm9uZ1ZvdGVMYWJlbDogJ1NraXAgQ2hlY2snLFxuICAgICAgICBob25lc3RWb3RlTGFiZWw6ICdJbnNwZWN0IFx1MjcxMycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2JfdG0xJyxcbiAgICAgICAgbGFiZWw6ICdMaWFtIChIZXNpdGFudCknLFxuICAgICAgICBueDogLTAuMjQsXG4gICAgICAgIG55OiAtMC44OSxcbiAgICAgICAgaW5pdGlhbFJvbGU6ICdoZXNpdGFudCcsXG4gICAgICAgIGNsdXN0ZXI6IDAsXG4gICAgICAgIHdyb25nVm90ZUxhYmVsOiAnU2tpcC4uLj8nLFxuICAgICAgICBob25lc3RWb3RlTGFiZWw6ICdJbnNwZWN0IFx1MjcxMycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2JfdG0yJyxcbiAgICAgICAgbGFiZWw6ICdEaXIuIFBhdGVsJyxcbiAgICAgICAgbng6IDAuMjQsXG4gICAgICAgIG55OiAtMC44OSxcbiAgICAgICAgaW5pdGlhbFJvbGU6ICdjb25mb3JtaXN0JyxcbiAgICAgICAgY2x1c3RlcjogMSxcbiAgICAgICAgd3JvbmdWb3RlTGFiZWw6ICdTa2lwIENoZWNrJyxcbiAgICAgICAgaG9uZXN0Vm90ZUxhYmVsOiAnSW5zcGVjdCBcdTI3MTMnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiX3RyJyxcbiAgICAgICAgbGFiZWw6ICdPcGVuIFNlYXQgKEVhc3QpJyxcbiAgICAgICAgbng6IDAuNzIsXG4gICAgICAgIG55OiAtMC44MixcbiAgICAgICAgaW5pdGlhbFJvbGU6ICdlbXB0eScsXG4gICAgICAgIGNsdXN0ZXI6IDEsXG4gICAgICAgIHdyb25nVm90ZUxhYmVsOiAnJyxcbiAgICAgICAgaG9uZXN0Vm90ZUxhYmVsOiAnSW5zcGVjdCBcdTI3MTMnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiX2JsJyxcbiAgICAgICAgbGFiZWw6ICdPcGVuIFNlYXQgKFdlc3QpJyxcbiAgICAgICAgbng6IC0wLjcyLFxuICAgICAgICBueTogMC44MixcbiAgICAgICAgaW5pdGlhbFJvbGU6ICdlbXB0eScsXG4gICAgICAgIGNsdXN0ZXI6IDAsXG4gICAgICAgIHdyb25nVm90ZUxhYmVsOiAnJyxcbiAgICAgICAgaG9uZXN0Vm90ZUxhYmVsOiAnSW5zcGVjdCBcdTI3MTMnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiX2JtMScsXG4gICAgICAgIGxhYmVsOiAnTWdyLiBCcm9va3MnLFxuICAgICAgICBueDogLTAuMjQsXG4gICAgICAgIG55OiAwLjg5LFxuICAgICAgICBpbml0aWFsUm9sZTogJ2NvbmZvcm1pc3QnLFxuICAgICAgICBjbHVzdGVyOiAwLFxuICAgICAgICB3cm9uZ1ZvdGVMYWJlbDogJ1NraXAgQ2hlY2snLFxuICAgICAgICBob25lc3RWb3RlTGFiZWw6ICdJbnNwZWN0IFx1MjcxMycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2JfYm0yJyxcbiAgICAgICAgbGFiZWw6ICdTb2ZpYSAoSGVzaXRhbnQpJyxcbiAgICAgICAgbng6IDAuMjQsXG4gICAgICAgIG55OiAwLjg5LFxuICAgICAgICBpbml0aWFsUm9sZTogJ2hlc2l0YW50JyxcbiAgICAgICAgY2x1c3RlcjogMSxcbiAgICAgICAgd3JvbmdWb3RlTGFiZWw6ICdTa2lwLi4uPycsXG4gICAgICAgIGhvbmVzdFZvdGVMYWJlbDogJ0luc3BlY3QgXHUyNzEzJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYl9icicsXG4gICAgICAgIGxhYmVsOiAnTWdyLiBEaWF6JyxcbiAgICAgICAgbng6IDAuNzIsXG4gICAgICAgIG55OiAwLjgyLFxuICAgICAgICBpbml0aWFsUm9sZTogJ2NvbmZvcm1pc3QnLFxuICAgICAgICBjbHVzdGVyOiAxLFxuICAgICAgICB3cm9uZ1ZvdGVMYWJlbDogJ1NraXAgQ2hlY2snLFxuICAgICAgICBob25lc3RWb3RlTGFiZWw6ICdJbnNwZWN0IFx1MjcxMycsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gU0NFTkFSSU8gMzogU3VubnkgQ2l2aWMgUGxhemEgKEJ5c3RhbmRlciBFZmZlY3QgJiBSaHl0aG0gUmVzY3VlKVxuICB7XG4gICAgaWQ6ICdsYWJfM19wbGF6YV9ieXN0YW5kZXInLFxuICAgIGxldmVsTnVtYmVyOiAzLFxuICAgIHRpdGxlOiAnU3VubnkgUGxhemEgUmVzY3VlJyxcbiAgICBraWNrZXI6ICdCeXN0YW5kZXIgTGFiIFx1MjAyMiBMYWIgMyBvZiA0JyxcbiAgICBraW5kOiAncGxhemEnLFxuICAgIGludHJvQ29uY2VwdDogJ2J5c3RhbmRlcl9lZmZlY3QnLFxuICAgIHNlY29uZGFyeUNvbmNlcHQ6ICdyaHl0aG1fc3luYycsXG4gICAgb2JqZWN0aXZlVGV4dDpcbiAgICAgICdBIGN5Y2xpc3QgZmVsbCBpbiB0aGUgcGxhemEgYW5kIGJ5c3RhbmRlcnMgYXJlIGZyb3plbiEgQ2xpY2sgMyBkaWZmZXJlbnQgYnlzdGFuZGVycyB0byBhc3NpZ24gXCJDYWxsIDkxMVwiLCBcIkNsZWFyIFNwYWNlXCIsIGFuZCBcIkNoZWNrIFB1bHNlXCIuJyxcbiAgICBzdWNjZXNzVGl0bGU6ICdCeXN0YW5kZXIgRWZmZWN0IERlZmVhdGVkIScsXG4gICAgc3VjY2Vzc1Rha2Vhd2F5OlxuICAgICAgJ05hbWluZyBzcGVjaWZpYyBoZWxwZXJzIGJyb2tlIGRpZmZ1c2lvbiBvZiByZXNwb25zaWJpbGl0eSBpbW1lZGlhdGVseVx1MjAxNGFuZCBrZWVwaW5nIHRoZSBiZWF0IGNvb3JkaW5hdGVkIHRoZSBlbnRpcmUgcmVzY3VlIScsXG4gICAgZW1lcmdlbmN5TGFiZWw6ICdJbmp1cmVkIEN5Y2xpc3QnLFxuICAgIHJoeXRobVRhcmdldEhpdHM6IDgsXG4gICAgcmh5dGhtQnBtOiA5NixcbiAgICByZXF1aXJlZFJvbGVzOiBbXG4gICAgICB7IGlkOiAnY2FsbF85MTEnLCBsYWJlbDogJ0NhbGwgOTExJywgc2hvcnRBY3Rpb246ICdEaWFsaW5nIDkxMSEnLCBjb2xvckhleDogJyNlNTUzNGInLCBjb2xvckludDogMHhlNTUzNGIgfSxcbiAgICAgIHsgaWQ6ICdjbGVhcl9zcGFjZScsIGxhYmVsOiAnQ2xlYXIgU3BhY2UnLCBzaG9ydEFjdGlvbjogJ0NsZWFyaW5nIFBhdGghJywgY29sb3JIZXg6ICcjMWM5YzhjJywgY29sb3JJbnQ6IDB4MWM5YzhjIH0sXG4gICAgICB7IGlkOiAnY2hlY2tfcHVsc2UnLCBsYWJlbDogJ0NoZWNrIFB1bHNlJywgc2hvcnRBY3Rpb246ICdDaGVja2luZyBWaXRhbHMhJywgY29sb3JIZXg6ICcjZTlhODI1JywgY29sb3JJbnQ6IDB4ZTlhODI1IH0sXG4gICAgXSxcbiAgICBieXN0YW5kZXJzOiBbXG4gICAgICB7IGlkOiAncDEnLCBuYW1lOiAnRWxlbmEnLCBhbmdsZURlZzogLTE0NSwgcmFkaXVzUmF0aW86IDAuNzggfSxcbiAgICAgIHsgaWQ6ICdwMicsIG5hbWU6ICdNYXJjdXMnLCBhbmdsZURlZzogLTg1LCByYWRpdXNSYXRpbzogMC43NiB9LFxuICAgICAgeyBpZDogJ3AzJywgbmFtZTogJ1ByaXlhJywgYW5nbGVEZWc6IC0yNSwgcmFkaXVzUmF0aW86IDAuODAgfSxcbiAgICAgIHsgaWQ6ICdwNCcsIG5hbWU6ICdEZXZvbicsIGFuZ2xlRGVnOiAzNSwgcmFkaXVzUmF0aW86IDAuNzggfSxcbiAgICAgIHsgaWQ6ICdwNScsIG5hbWU6ICdIYW5hJywgYW5nbGVEZWc6IDEwNSwgcmFkaXVzUmF0aW86IDAuNzUgfSxcbiAgICAgIHsgaWQ6ICdwNicsIG5hbWU6ICdPbWFyJywgYW5nbGVEZWc6IDE2MCwgcmFkaXVzUmF0aW86IDAuODAgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vIFNDRU5BUklPIDQ6IENvbW11bml0eSBDcmlzaXMgRmluYWxlIChGdWxsIDQtUm9sZSBQbGF6YSBTeW5jKVxuICB7XG4gICAgaWQ6ICdsYWJfNF9jcmlzaXNfcGxhemEnLFxuICAgIGxldmVsTnVtYmVyOiA0LFxuICAgIHRpdGxlOiAnQ2l2aWMgQ3Jpc2lzIENvb3JkaW5hdGlvbicsXG4gICAga2lja2VyOiAnTWFzdGVyIExhYiBcdTIwMjIgTGFiIDQgb2YgNCcsXG4gICAga2luZDogJ3BsYXphJyxcbiAgICBpbnRyb0NvbmNlcHQ6ICdyaHl0aG1fc3luYycsXG4gICAgb2JqZWN0aXZlVGV4dDpcbiAgICAgICdCdXN5IGFmdGVybm9vbiBydXNoIGluIHRoZSBwbGF6YSEgQXNzaWduIGFsbCA0IHNwZWNpZmljIGVtZXJnZW5jeSByb2xlcyB0byBicmVhayB0aGUgY3Jvd2QgZnJlZXplLCB0aGVuIGhpdCAxMCBzeW5jaHJvbml6ZWQgYmVhdHMgdG8gY29tcGxldGUgdGhlIHJlc2N1ZS4nLFxuICAgIHN1Y2Nlc3NUaXRsZTogJ1NvY2lhbCBQc3ljaG9sb2d5IE1hc3RlciEnLFxuICAgIHN1Y2Nlc3NUYWtlYXdheTpcbiAgICAgICdZb3UgbWFzdGVyZWQgYnJlYWtpbmcgYm90aCBHcm91cHRoaW5rIGluIGJvYXJkcm9vbXMgYW5kIHRoZSBCeXN0YW5kZXIgRWZmZWN0IGluIGNyb3dkc1x1MjAxNHJlYWwtd29ybGQgbGVhZGVyc2hpcCBza2lsbHMgeW91IGNhbiB1c2UgZXZlcnkgZGF5IScsXG4gICAgZW1lcmdlbmN5TGFiZWw6ICdDeWNsaXN0IEVtZXJnZW5jeScsXG4gICAgcmh5dGhtVGFyZ2V0SGl0czogMTAsXG4gICAgcmh5dGhtQnBtOiAxMDQsXG4gICAgcmVxdWlyZWRSb2xlczogW1xuICAgICAgeyBpZDogJ2NhbGxfOTExJywgbGFiZWw6ICdDYWxsIDkxMScsIHNob3J0QWN0aW9uOiAnQ2FsbGluZyBFTVMhJywgY29sb3JIZXg6ICcjZTU1MzRiJywgY29sb3JJbnQ6IDB4ZTU1MzRiIH0sXG4gICAgICB7IGlkOiAnY2xlYXJfc3BhY2UnLCBsYWJlbDogJ0NsZWFyIFNwYWNlJywgc2hvcnRBY3Rpb246ICdNYWtpbmcgUm9vbSEnLCBjb2xvckhleDogJyMxYzljOGMnLCBjb2xvckludDogMHgxYzljOGMgfSxcbiAgICAgIHsgaWQ6ICdjaGVja19wdWxzZScsIGxhYmVsOiAnQ2hlY2sgUHVsc2UnLCBzaG9ydEFjdGlvbjogJ1N0YWJpbGl6aW5nIScsIGNvbG9ySGV4OiAnI2U5YTgyNScsIGNvbG9ySW50OiAweGU5YTgyNSB9LFxuICAgICAgeyBpZDogJ2d1aWRlX2VtcycsIGxhYmVsOiAnR3VpZGUgRU1TJywgc2hvcnRBY3Rpb246ICdXYXZpbmcgQW1idWxhbmNlIScsIGNvbG9ySGV4OiAnIzNiODJmNicsIGNvbG9ySW50OiAweDNiODJmNiB9LFxuICAgIF0sXG4gICAgYnlzdGFuZGVyczogW1xuICAgICAgeyBpZDogJ2MxJywgbmFtZTogJ05vcmEnLCBhbmdsZURlZzogLTE1NSwgcmFkaXVzUmF0aW86IDAuODIgfSxcbiAgICAgIHsgaWQ6ICdjMicsIG5hbWU6ICdMZW8nLCBhbmdsZURlZzogLTEwNSwgcmFkaXVzUmF0aW86IDAuNzYgfSxcbiAgICAgIHsgaWQ6ICdjMycsIG5hbWU6ICdab2UnLCBhbmdsZURlZzogLTUwLCByYWRpdXNSYXRpbzogMC44MiB9LFxuICAgICAgeyBpZDogJ2M0JywgbmFtZTogJ0thaScsIGFuZ2xlRGVnOiA1LCByYWRpdXNSYXRpbzogMC43OCB9LFxuICAgICAgeyBpZDogJ2M1JywgbmFtZTogJ0FtYXJhJywgYW5nbGVEZWc6IDU1LCByYWRpdXNSYXRpbzogMC44MiB9LFxuICAgICAgeyBpZDogJ2M2JywgbmFtZTogJ01hdGVvJywgYW5nbGVEZWc6IDExNSwgcmFkaXVzUmF0aW86IDAuNzYgfSxcbiAgICAgIHsgaWQ6ICdjNycsIG5hbWU6ICdDaGxvZScsIGFuZ2xlRGVnOiAxNjUsIHJhZGl1c1JhdGlvOiAwLjgwIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFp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O0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxhQUFhO0FBQUEsTUFDYixZQUFZO0FBQUEsTUFDWixjQUFjO0FBQUEsTUFDZCxPQUFPO0FBQUEsTUFDUCxrQkFBa0I7QUFBQSxNQUNsQixxQkFBcUI7QUFBQSxNQUNyQixpQkFBaUI7QUFBQSxNQUNqQixlQUFlO0FBQUEsTUFDZixlQUFlO0FBQUEsTUFDZixnQkFBZ0I7QUFBQSxNQUNoQixhQUFhO0FBQUEsTUFDYixhQUFhO0FBQUEsTUFDYixrQkFBa0IsQ0FBQztBQUFBLE1BQ25CLFFBQVEsRUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJO0FBQUEsSUFDM0I7QUFFQSxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBMkI7QUFDN0IsZUFBTyxZQUFZLEdBQUcsWUFBWSxLQUFLO0FBQUEsTUFDekM7QUFBQSxNQUNBLElBQUksU0FBdUI7QUFDekIsY0FBTSxRQUFRLFlBQVk7QUFDMUIsWUFBSSxDQUFDLE1BQU87QUFDWixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixnQkFBTSxlQUFlLEVBQUU7QUFBQSxRQUN6QjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFlBQWtCO0FBQ2hCLG9CQUFZLEdBQUcsVUFBVTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxpQkFBdUI7QUFDckIsb0JBQVksR0FBRyxlQUFlO0FBQUEsTUFDaEM7QUFBQSxNQUNBLFVBQVUsT0FBcUI7QUFDN0Isb0JBQVksR0FBRyxVQUFVLEtBQUs7QUFBQSxNQUNoQztBQUFBLE1BQ0EscUJBQTJCO0FBQ3pCLG9CQUFZLEdBQUcsbUJBQW1CO0FBQUEsTUFDcEM7QUFBQSxNQUNBLFFBQWM7QUFDWixvQkFBWSxHQUFHLFVBQVUsSUFBSTtBQUFBLE1BQy9CO0FBQUEsTUFDQSxTQUFlO0FBQ2Isb0JBQVksR0FBRyxVQUFVLEtBQUs7QUFBQSxNQUNoQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsTUFBSSxTQUFTLGVBQWUsV0FBVztBQUNyQyxhQUFTLGlCQUFpQixvQkFBb0IsU0FBUztBQUFBLEVBQ3pELE9BQU87QUFDTCxjQUFVO0FBQUEsRUFDWjsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
