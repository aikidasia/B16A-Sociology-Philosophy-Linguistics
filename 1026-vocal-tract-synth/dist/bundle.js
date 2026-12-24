(() => {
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

  // src/phonemes.ts
  var CONCEPTS = {
    voicing: {
      id: "voicing",
      eyebrow: "Concept 1 \xB7 Larynx & Voicing",
      title: "Voiced vs. Voiceless Sounds",
      body: "Inside your throat sit two elastic bands called vocal cords. When air rushes past them while they stay open, you get a whispery voiceless sound like /s/. When they close and vibrate, you add a buzzing hum\u2014turning /s/ into /z/!",
      tryIt: 'Try it right now: gently place two fingers on your throat and say "ssssss" then "zzzzzz". Feel the buzz switch on and off? That is voicing!'
    },
    formants: {
      id: "formants",
      eyebrow: "Concept 2 \xB7 Acoustic Formants",
      title: "How Vowels Shape Sound Waves",
      body: "Your mouth and throat act like a customizable musical tube. Raising or lowering your tongue changes the lowest resonant wave (F1), while sliding your tongue forward or back shifts the second wave (F2). Together, these formant peaks create every vowel!",
      tryIt: "Watch the F1 and F2 bars on the oscilloscope as you drag the tongue around the open mouth space."
    },
    rounding: {
      id: "rounding",
      eyebrow: "Concept 3 \xB7 Lip Rounding",
      title: "Pursing the Lips Lengthens the Tube",
      body: "Just like a longer flute plays a lower note, rounding your lips forward makes your vocal tract slightly longer. That lowers the upper formant frequencies (F2 & F3)\u2014letting French speakers make /y/ by keeping an /i/ tongue with /u/ lips!",
      tryIt: "Toggle Lips between Spread and Rounded while holding a vowel to hear the resonant tone deepen."
    },
    nasalization: {
      id: "nasalization",
      eyebrow: "Concept 4 \xB7 The Velum Trapdoor",
      title: "Oral vs. Nasal Airflow",
      body: "At the back of the roof of your mouth hangs a soft muscular flap called the velum. Normally it lifts up to seal off your nose. Lower it, and sound waves resonate through your nasal cavity to make /m/, /n/, and /\u014B/!",
      tryIt: 'Pinch your nose and try to hum "mmmm"\u2014the sound stops immediately because nasal sounds need the velum open!'
    },
    place: {
      id: "place",
      eyebrow: "Concept 5 \xB7 Place of Articulation",
      title: "One Instrument, Every Language",
      body: "Human languages use the exact same vocal tract, just tuned to different articulation spots: Bilabial (lips), Dental (teeth), Alveolar (ridge), Palatal (hard roof), and Velar (soft back roof).",
      tryIt: "Explore cross-linguistic phonemes from Burmese, Japanese, French, and English by matching each target wave."
    }
  };
  var PHONEMES = [
    {
      id: "en_s",
      ipa: "/s/",
      language: "English",
      exampleWord: '"sun"',
      name: "Voiceless Alveolar Fricative",
      hint: "Drag tongue tip up to the Alveolar Ridge (top-front). Keep Vocal Cords OFF.",
      target: { tongueX: 0.3, tongueY: 0.92, voiced: false, nasal: false, rounded: false },
      tongueTolerance: 0.16,
      introConcept: "voicing",
      tutorialPrompt: "Step 1: Drag the glowing tongue handle up to the Alveolar Ridge (amber ring) to hiss /s/!"
    },
    {
      id: "en_z",
      ipa: "/z/",
      language: "English",
      exampleWord: '"zoo"',
      name: "Voiced Alveolar Fricative",
      hint: "Keep your tongue at the Alveolar Ridge, and flip Vocal Cords ON to buzz!",
      target: { tongueX: 0.3, tongueY: 0.92, voiced: true, nasal: false, rounded: false },
      tongueTolerance: 0.16,
      tutorialPrompt: "Step 2: Keep the tongue right where it is\u2014tap the Vocal Cords switch to turn /s/ into /z/!"
    },
    {
      id: "en_i",
      ipa: "/i/",
      language: "English",
      exampleWord: '"see"',
      name: "High Front Unrounded Vowel",
      hint: "Slide tongue High & Front (just below the roof), Voiced ON, Lips Spread.",
      target: { tongueX: 0.24, tongueY: 0.72, voiced: true, nasal: false, rounded: false },
      tongueTolerance: 0.17,
      introConcept: "formants",
      tutorialPrompt: "Lower the tongue slightly from the roof into the High Front zone to resonate a clear /i/ vowel."
    },
    {
      id: "ja_a",
      ipa: "/a/",
      language: "Japanese",
      exampleWord: '"aka" (red)',
      name: "Open Central Vowel",
      hint: "Drop tongue Low & Central to open the mouth wide. Voiced ON, Oral, Spread.",
      target: { tongueX: 0.5, tongueY: 0.14, voiced: true, nasal: false, rounded: false },
      tongueTolerance: 0.18
    },
    {
      id: "en_u",
      ipa: "/u/",
      language: "English",
      exampleWord: '"moon"',
      name: "High Back Rounded Vowel",
      hint: "Pull tongue High & Back, Voiced ON, and switch Lips to Rounded.",
      target: { tongueX: 0.8, tongueY: 0.72, voiced: true, nasal: false, rounded: true },
      tongueTolerance: 0.17,
      introConcept: "rounding"
    },
    {
      id: "fr_y",
      ipa: "/y/",
      language: "French",
      exampleWord: '"lune" (moon)',
      name: "High Front Rounded Vowel",
      hint: "Tongue High & Front like /i/, but keep Lips Rounded like /u/! Voiced ON.",
      target: { tongueX: 0.24, tongueY: 0.72, voiced: true, nasal: false, rounded: true },
      tongueTolerance: 0.17
    },
    {
      id: "en_n",
      ipa: "/n/",
      language: "English",
      exampleWord: '"no"',
      name: "Voiced Alveolar Nasal",
      hint: "Press tongue to the Alveolar Ridge, Voiced ON, and lower the Velum to Nasal!",
      target: { tongueX: 0.3, tongueY: 0.92, voiced: true, nasal: true, rounded: false },
      tongueTolerance: 0.17,
      introConcept: "nasalization"
    },
    {
      id: "my_m",
      ipa: "/m/",
      language: "Burmese",
      exampleWord: '"mi" (fire)',
      name: "Voiced Bilabial Nasal",
      hint: "Close at the Lips (far front-top), Voiced ON, Velum set to Nasal.",
      target: { tongueX: 0.08, tongueY: 0.9, voiced: true, nasal: true, rounded: false },
      tongueTolerance: 0.17
    },
    {
      id: "my_theta",
      ipa: "/\u03B8/",
      language: "Burmese",
      exampleWord: '"thwa" (go)',
      name: "Voiceless Dental Fricative",
      hint: "Place tongue tip at the front Teeth, Constricted high, Vocal Cords OFF.",
      target: { tongueX: 0.16, tongueY: 0.92, voiced: false, nasal: false, rounded: false },
      tongueTolerance: 0.15,
      introConcept: "place"
    },
    {
      id: "ja_phi",
      ipa: "/\u0278/",
      language: "Japanese",
      exampleWord: '"fuji" (Mt. Fuji)',
      name: "Voiceless Bilabial Fricative",
      hint: "Constrict right at the Lips (far front), Vocal Cords OFF, and Lips Rounded.",
      target: { tongueX: 0.08, tongueY: 0.9, voiced: false, nasal: false, rounded: true },
      tongueTolerance: 0.16
    },
    {
      id: "en_ng",
      ipa: "/\u014B/",
      language: "English",
      exampleWord: '"sing"',
      name: "Voiced Velar Nasal",
      hint: "Raise the back of the tongue to the Velum (top-back), Voiced ON, Velum Nasal.",
      target: { tongueX: 0.82, tongueY: 0.92, voiced: true, nasal: true, rounded: false },
      tongueTolerance: 0.17
    },
    {
      id: "my_n_voiceless",
      ipa: "/n\u0325/",
      language: "Burmese",
      exampleWord: '"hna" (nose)',
      name: "Voiceless Alveolar Nasal",
      hint: "Rare Burmese phoneme! Alveolar Ridge + Velum Nasal, with Vocal Cords OFF.",
      target: { tongueX: 0.3, tongueY: 0.92, voiced: false, nasal: true, rounded: false },
      tongueTolerance: 0.17
    }
  ];
  function describeArticulationZone(tract) {
    let place = "Central";
    if (tract.tongueX < 0.13) place = "Bilabial";
    else if (tract.tongueX < 0.22) place = "Dental";
    else if (tract.tongueX < 0.42) place = "Alveolar";
    else if (tract.tongueX < 0.68) place = "Palatal";
    else place = "Velar";
    let height = "Mid";
    if (tract.tongueY < 0.3) height = "Open";
    else if (tract.tongueY < 0.58) height = "Mid";
    else if (tract.tongueY < 0.82) height = "Close";
    else height = tract.nasal ? "Nasal Stop" : "Fricative";
    return `${place} \xB7 ${height}`;
  }
  function computeAcoustics(tract) {
    const x = Math.max(0, Math.min(1, tract.tongueX));
    const y = Math.max(0, Math.min(1, tract.tongueY));
    let f1 = 800 - y * 530;
    let f2 = 2400 - x * 1600;
    let f3 = 3050 - x * 700;
    if (tract.rounded) {
      f1 *= 0.92;
      f2 *= 0.76;
      f3 *= 0.84;
    }
    if (tract.nasal) {
      f1 = f1 * 0.35 + 260 * 0.65;
      f2 = f2 * 0.72 + 1050 * 0.28;
    }
    const constricted = Math.max(0, (y - 0.76) / 0.24);
    const fricativeGain = tract.nasal ? tract.voiced ? 0.04 : 0.42 * (0.4 + 0.6 * constricted) : constricted * (tract.voiced ? 0.55 : 0.92);
    let fricativeFreq = 3200;
    if (x < 0.13) fricativeFreq = tract.rounded ? 1500 : 1900;
    else if (x < 0.22) fricativeFreq = 5100;
    else if (x < 0.44) fricativeFreq = 6200;
    else if (x < 0.68) fricativeFreq = 2900;
    else fricativeFreq = 1450;
    if (tract.nasal && !tract.voiced) {
      fricativeFreq = 1850;
    }
    const voicingGain = tract.voiced ? tract.nasal ? 0.85 : 1 - constricted * 0.32 : 0;
    const nasalGain = tract.nasal ? 0.9 : 0;
    const f0 = tract.voiced ? 138 : 0;
    const spectrum = [];
    const binCount = 24;
    for (let i = 0; i < binCount; i++) {
      const t = i / (binCount - 1);
      const freq = 180 * Math.pow(7e3 / 180, t);
      let energy = 0.04;
      if (voicingGain > 0.01) {
        const p1 = Math.exp(-Math.pow((freq - f1) / (f1 * 0.28), 2));
        const p2 = Math.exp(-Math.pow((freq - f2) / (f2 * 0.24), 2)) * (tract.nasal ? 0.55 : 0.88);
        const p3 = Math.exp(-Math.pow((freq - f3) / (f3 * 0.22), 2)) * (tract.nasal ? 0.35 : 0.55);
        energy += voicingGain * (p1 * 0.95 + p2 * 0.82 + p3 * 0.52);
      }
      if (nasalGain > 0.01 && tract.voiced) {
        const pn = Math.exp(-Math.pow((freq - 260) / 110, 2));
        energy += nasalGain * pn * 0.55;
      }
      if (fricativeGain > 0.01) {
        const pf = Math.exp(-Math.pow((freq - fricativeFreq) / (fricativeFreq * 0.34), 2));
        energy += fricativeGain * pf * 0.95;
      }
      spectrum.push(Math.min(1, energy));
    }
    return {
      f0,
      f1: Math.round(f1),
      f2: Math.round(f2),
      f3: Math.round(f3),
      fricativeFreq: Math.round(fricativeFreq),
      fricativeGain,
      voicingGain,
      nasalGain,
      spectrum
    };
  }
  function evaluateMatch(current, target) {
    const dx = current.tongueX - target.target.tongueX;
    const dy = current.tongueY - target.target.tongueY;
    const dist = Math.hypot(dx, dy);
    const wrongSwitches = [];
    if (current.voiced !== target.target.voiced) wrongSwitches.push("voiced");
    if (current.nasal !== target.target.nasal) wrongSwitches.push("nasal");
    if (current.rounded !== target.target.rounded) wrongSwitches.push("rounded");
    const tongueScore = Math.max(0, 1 - dist / (target.tongueTolerance * 3.1));
    const switchScore = (3 - wrongSwitches.length) / 3;
    const percent = Math.round((tongueScore * 0.55 + switchScore * 0.45) * 100);
    const isMatched = dist <= target.tongueTolerance && wrongSwitches.length === 0;
    return {
      percent: isMatched ? Math.max(92, Math.min(100, Math.round(100 - dist / target.tongueTolerance * 8))) : Math.min(89, percent),
      isMatched,
      tongueDist: dist,
      wrongSwitches
    };
  }

  // src/renderer.ts
  var VIRT_W = 800;
  var VIRT_H = 640;
  var ORAL_X_MIN = 215;
  var ORAL_X_MAX = 475;
  var ORAL_Y_TOP = 262;
  var ORAL_Y_BOT = 432;
  var LabRenderer = class {
    tractCanvas;
    tractCtx;
    scopeCanvas;
    scopeCtx;
    particles = [];
    tractView = { scale: 1, offsetX: 0, offsetY: 0, width: 800, height: 640 };
    // Smooth animated visual state
    visVelum = 0;
    // 0 = oral (raised), 1 = nasal (lowered)
    visRounded = 0;
    // 0 = spread, 1 = rounded
    visVoiced = 0;
    // 0..1
    lockFlash = 0;
    constructor(tractCanvas, scopeCanvas) {
      this.tractCanvas = tractCanvas;
      this.scopeCanvas = scopeCanvas;
      const tCtx = tractCanvas.getContext("2d");
      const sCtx = scopeCanvas.getContext("2d");
      if (!tCtx || !sCtx) {
        throw new Error("Could not initialize 2D canvas contexts");
      }
      this.tractCtx = tCtx;
      this.scopeCtx = sCtx;
      for (let i = 0; i < 52; i++) {
        this.particles.push({
          t: Math.random(),
          speed: 0.26 + Math.random() * 0.16,
          offset: (Math.random() - 0.5) * 18,
          branch: i % 3 === 0 ? "nasal" : "oral",
          size: 2.2 + Math.random() * 2.2
        });
      }
    }
    triggerLockFlash() {
      this.lockFlash = 1;
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tRect = this.tractCanvas.getBoundingClientRect();
      const tw = Math.max(100, Math.floor(tRect.width));
      const th = Math.max(100, Math.floor(tRect.height));
      if (this.tractCanvas.width !== Math.floor(tw * dpr) || this.tractCanvas.height !== Math.floor(th * dpr)) {
        this.tractCanvas.width = Math.floor(tw * dpr);
        this.tractCanvas.height = Math.floor(th * dpr);
      }
      this.tractCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const padX = 16;
      const padY = 16;
      const scale = Math.min((tw - padX * 2) / VIRT_W, (th - padY * 2) / VIRT_H);
      this.tractView = {
        scale,
        offsetX: (tw - VIRT_W * scale) * 0.5,
        offsetY: (th - VIRT_H * scale) * 0.5,
        width: tw,
        height: th
      };
      const sRect = this.scopeCanvas.getBoundingClientRect();
      const sw = Math.max(100, Math.floor(sRect.width));
      const sh = Math.max(80, Math.floor(sRect.height));
      if (this.scopeCanvas.width !== Math.floor(sw * dpr) || this.scopeCanvas.height !== Math.floor(sh * dpr)) {
        this.scopeCanvas.width = Math.floor(sw * dpr);
        this.scopeCanvas.height = Math.floor(sh * dpr);
      }
      this.scopeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    normalizedToVirtual(tx, ty) {
      return {
        x: ORAL_X_MIN + tx * (ORAL_X_MAX - ORAL_X_MIN),
        y: ORAL_Y_BOT - ty * (ORAL_Y_BOT - ORAL_Y_TOP)
      };
    }
    canvasPointToNormalized(clientX, clientY) {
      const rect = this.tractCanvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const vx = (px - this.tractView.offsetX) / this.tractView.scale;
      const vy = (py - this.tractView.offsetY) / this.tractView.scale;
      const tongueX = Math.max(0, Math.min(1, (vx - ORAL_X_MIN) / (ORAL_X_MAX - ORAL_X_MIN)));
      const tongueY = Math.max(0, Math.min(1, (ORAL_Y_BOT - vy) / (ORAL_Y_BOT - ORAL_Y_TOP)));
      return { tongueX, tongueY };
    }
    update(dt, tract) {
      const rate = Math.min(1, dt * 11);
      this.visVelum += ((tract.nasal ? 1 : 0) - this.visVelum) * rate;
      this.visRounded += ((tract.rounded ? 1 : 0) - this.visRounded) * rate;
      this.visVoiced += ((tract.voiced ? 1 : 0) - this.visVoiced) * rate;
      if (this.lockFlash > 0) {
        this.lockFlash = Math.max(0, this.lockFlash - dt * 2.2);
      }
      const flowBoost = tract.voiced ? 1.25 : 0.95;
      for (const p of this.particles) {
        p.t += p.speed * flowBoost * dt;
        if (p.t >= 1) {
          p.t -= 1;
          p.branch = tract.nasal ? Math.random() < 0.65 ? "nasal" : "oral" : "oral";
        }
      }
    }
    renderTract(time, tract, target, holdProgress, showGuide, amberCueAlpha, isDragging) {
      const ctx = this.tractCtx;
      const { width, height, scale, offsetX, offsetY } = this.tractView;
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.06)";
      ctx.lineWidth = 1;
      const gridStep = 32;
      for (let gx = offsetX % gridStep; gx < width; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = offsetY % gridStep; gy < height; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);
      ctx.save();
      const headGrad = ctx.createLinearGradient(150, 40, 660, 600);
      headGrad.addColorStop(0, "#172540");
      headGrad.addColorStop(1, "#0d1629");
      ctx.fillStyle = headGrad;
      ctx.strokeStyle = "rgba(148, 197, 255, 0.45)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(470, 50);
      ctx.bezierCurveTo(640, 50, 710, 175, 695, 345);
      ctx.bezierCurveTo(685, 435, 645, 500, 640, 610);
      ctx.lineTo(420, 610);
      ctx.bezierCurveTo(420, 540, 410, 500, 390, 475);
      ctx.bezierCurveTo(320, 485, 225, 480, 195, 440);
      const lipProtrude = this.visRounded * 24;
      ctx.bezierCurveTo(185, 415, 198 - lipProtrude, 385, 184 - lipProtrude, 368);
      ctx.lineTo(205, 355);
      ctx.lineTo(182 - lipProtrude, 332);
      ctx.bezierCurveTo(192 - lipProtrude, 310, 198, 290, 190, 276);
      ctx.lineTo(148, 260);
      ctx.bezierCurveTo(132, 248, 138, 222, 165, 198);
      ctx.bezierCurveTo(190, 174, 200, 135, 212, 108);
      ctx.bezierCurveTo(240, 62, 345, 48, 470, 50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "#070c17";
      ctx.beginPath();
      ctx.moveTo(196, 250);
      ctx.bezierCurveTo(235, 165, 420, 130, 520, 185);
      ctx.bezierCurveTo(568, 215, 580, 290, 578, 360);
      ctx.lineTo(565, 610);
      ctx.lineTo(476, 610);
      ctx.lineTo(482, 455);
      ctx.bezierCurveTo(420, 462, 260, 455, 202, 382);
      ctx.lineTo(202, 322);
      ctx.bezierCurveTo(265, 258, 385, 240, 465, 252);
      ctx.bezierCurveTo(495, 258, 515, 275, 518, 298);
      ctx.bezierCurveTo(480, 228, 310, 222, 196, 250);
      ctx.closePath();
      ctx.fill();
      if (this.visVelum > 0.05) {
        const nasalGlow = ctx.createRadialGradient(370, 200, 15, 370, 200, 175);
        nasalGlow.addColorStop(0, `rgba(52, 211, 153, ${0.26 * this.visVelum})`);
        nasalGlow.addColorStop(1, "rgba(52, 211, 153, 0)");
        ctx.fillStyle = nasalGlow;
        ctx.beginPath();
        ctx.ellipse(375, 200, 165, 60, -0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "#3b2436";
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(212, 256);
      ctx.bezierCurveTo(260, 224, 380, 216, 462, 232);
      ctx.lineTo(458, 252);
      ctx.bezierCurveTo(378, 240, 295, 246, 252, 270);
      ctx.bezierCurveTo(238, 278, 226, 282, 218, 294);
      ctx.lineTo(206, 286);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e2eef8";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(202, 284, 15, 26, 4);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(204, 384, 14, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      const velumTipX = 562 - this.visVelum * 44;
      const velumTipY = 254 + this.visVelum * 72;
      ctx.save();
      ctx.fillStyle = this.visVelum > 0.5 ? "#2dd4bf" : "#be4b78";
      ctx.strokeStyle = this.visVelum > 0.5 ? "#99f6e4" : "#fda4af";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(458, 232);
      ctx.quadraticCurveTo(514, 234 + this.visVelum * 26, velumTipX, velumTipY);
      ctx.quadraticCurveTo(velumTipX - 16, velumTipY + 12, 456, 252);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.save();
      const lipColor = this.visRounded > 0.5 ? "#fb7185" : "#e15b7b";
      ctx.fillStyle = lipColor;
      ctx.strokeStyle = "#fecdd3";
      ctx.lineWidth = 1.8;
      const upperLipY = 310 + this.visRounded * 14;
      const lowerLipY = 382 - this.visRounded * 12;
      const lipX = 186 - this.visRounded * 22;
      ctx.beginPath();
      ctx.ellipse(lipX, upperLipY, 16 + this.visRounded * 6, 11 + this.visRounded * 3, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(lipX + 2, lowerLipY, 16 + this.visRounded * 6, 11 + this.visRounded * 3, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      const larynxY = 530;
      const larynxX = 522;
      ctx.save();
      if (this.visVoiced > 0.05) {
        const pulse = 0.65 + 0.35 * Math.sin(time * 36);
        const glow = ctx.createRadialGradient(larynxX, larynxY, 4, larynxX, larynxY, 54);
        glow.addColorStop(0, `rgba(251, 113, 133, ${0.65 * this.visVoiced * pulse})`);
        glow.addColorStop(1, "rgba(251, 113, 133, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(larynxX, larynxY, 54, 0, Math.PI * 2);
        ctx.fill();
      }
      const vib = this.visVoiced * Math.sin(time * 52) * 6;
      ctx.strokeStyle = this.visVoiced > 0.5 ? "#fda4af" : "#64748b";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(482, larynxY);
      ctx.quadraticCurveTo(502, larynxY - 5 + vib, 514 + this.visVoiced * 4, larynxY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(562, larynxY);
      ctx.quadraticCurveTo(542, larynxY - 5 - vib, 530 - this.visVoiced * 4, larynxY);
      ctx.stroke();
      if (this.visVoiced > 0.2) {
        for (let i = 0; i < 2; i++) {
          const phase = (time * 2.2 + i * 0.5) % 1;
          ctx.strokeStyle = `rgba(251, 113, 133, ${(1 - phase) * 0.55 * this.visVoiced})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(larynxX, larynxY, 12 + phase * 36, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        }
      }
      ctx.restore();
      const tPos = this.normalizedToVirtual(tract.tongueX, tract.tongueY);
      ctx.save();
      const tongueGrad = ctx.createLinearGradient(tPos.x, tPos.y, 460, 480);
      tongueGrad.addColorStop(0, "#fb7185");
      tongueGrad.addColorStop(0.55, "#e11d48");
      tongueGrad.addColorStop(1, "#881337");
      ctx.fillStyle = tongueGrad;
      ctx.strokeStyle = "#fecdd3";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(476, 485);
      ctx.bezierCurveTo(492, 420, Math.max(tPos.x + 48, 390), tPos.y + 8, tPos.x, tPos.y);
      ctx.bezierCurveTo(Math.min(tPos.x - 42, 235), tPos.y + 22, 214, 392, 224, 428);
      ctx.bezierCurveTo(285, 456, 405, 476, 476, 485);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      this.renderAirflowParticles(ctx, time, tract, tPos);
      const targetPos = this.normalizedToVirtual(target.target.tongueX, target.target.tongueY);
      const guideAlpha = showGuide ? 0.9 : amberCueAlpha * 0.72;
      if (guideAlpha > 0.04) {
        const tolRadius = target.tongueTolerance * ((ORAL_X_MAX - ORAL_X_MIN + ORAL_Y_BOT - ORAL_Y_TOP) * 0.5);
        const pulse = 1 + 0.08 * Math.sin(time * 5);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${guideAlpha})`;
        ctx.fillStyle = `rgba(251, 191, 36, ${guideAlpha * 0.14})`;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(targetPos.x, targetPos.y, tolRadius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = `rgba(251, 191, 36, ${guideAlpha})`;
        ctx.beginPath();
        ctx.arc(targetPos.x, targetPos.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      const handleR = isDragging ? 20 : 17;
      ctx.strokeStyle = holdProgress > 0.02 ? "rgba(52, 211, 153, 0.85)" : "rgba(56, 189, 248, 0.75)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(tPos.x, tPos.y, handleR + 5 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
      ctx.stroke();
      if (holdProgress > 0.01) {
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(
          tPos.x,
          tPos.y,
          handleR + 11,
          -Math.PI / 2,
          -Math.PI / 2 + holdProgress * Math.PI * 2
        );
        ctx.stroke();
      }
      ctx.fillStyle = holdProgress > 0.05 ? "#34d399" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(tPos.x, tPos.y, handleR * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      if (this.lockFlash > 0.01) {
        ctx.save();
        ctx.strokeStyle = `rgba(52, 211, 153, ${this.lockFlash})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(tPos.x, tPos.y, 24 + (1 - this.lockFlash) * 110, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const showAllLabels = width > 340 && height > 280;
      this.drawLandmarkLabel(ctx, 180, 315, 92, 310, "LIPS", "right");
      this.drawLandmarkLabel(ctx, 224, 274, 140, 210, "ALVEOLAR", "right");
      this.drawLandmarkLabel(ctx, 495, 250, 628, 198, "VELUM", "left");
      this.drawLandmarkLabel(ctx, 524, 530, 628, 530, "VOCAL CORDS", "left");
      if (showAllLabels) {
        this.drawLandmarkLabel(ctx, 372, 182, 435, 108, "NASAL CAVITY", "center");
        this.drawLandmarkLabel(ctx, 330, 236, 152, 148, "HARD PALATE", "right");
      }
      ctx.restore();
    }
    renderAirflowParticles(ctx, time, tract, tPos) {
      ctx.save();
      const isFricative = tract.tongueY > 0.78 && !tract.nasal;
      for (const p of this.particles) {
        let x = 522;
        let y = 605;
        if (p.t < 0.45) {
          const u = p.t / 0.45;
          x = 522 + p.offset * 0.7;
          y = 605 - u * 270;
        } else if (p.branch === "nasal" && this.visVelum > 0.25) {
          const u = (p.t - 0.45) / 0.55;
          const p0 = { x: 522, y: 335 };
          const p1 = { x: 485, y: 185 };
          const p2 = { x: 265, y: 185 };
          const p3 = { x: 135, y: 258 };
          const inv = 1 - u;
          x = inv * inv * inv * p0.x + 3 * inv * inv * u * p1.x + 3 * inv * u * u * p2.x + u * u * u * p3.x;
          y = inv * inv * inv * p0.y + 3 * inv * inv * u * p1.y + 3 * inv * u * u * p2.y + u * u * u * p3.y + p.offset * 0.5;
        } else {
          const u = (p.t - 0.45) / 0.55;
          const gapY = Math.min(tPos.y - 16, 330);
          const p0 = { x: 522, y: 335 };
          const p1 = { x: Math.max(tPos.x + 40, 390), y: Math.max(258, gapY) };
          const p2 = { x: Math.min(tPos.x - 25, 270), y: Math.max(264, gapY) };
          const p3 = { x: 130 - this.visRounded * 22, y: 346 + p.offset * 0.4 };
          const inv = 1 - u;
          x = inv * inv * inv * p0.x + 3 * inv * inv * u * p1.x + 3 * inv * u * u * p2.x + u * u * u * p3.x;
          y = inv * inv * inv * p0.y + 3 * inv * inv * u * p1.y + 3 * inv * u * u * p2.y + u * u * u * p3.y;
          if (isFricative && u > 0.35) {
            y += Math.sin(time * 40 + p.t * 30) * 6;
          }
        }
        const alpha = Math.sin(p.t * Math.PI) * 0.85;
        if (p.branch === "nasal" && this.visVelum > 0.25) {
          ctx.fillStyle = `rgba(52, 211, 153, ${alpha})`;
        } else if (tract.voiced) {
          ctx.fillStyle = `rgba(251, 113, 133, ${alpha})`;
        } else if (isFricative) {
          ctx.fillStyle = `rgba(186, 230, 253, ${alpha})`;
        } else {
          ctx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
        }
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawLandmarkLabel(ctx, ax, ay, lx, ly, text, align) {
      ctx.save();
      ctx.strokeStyle = "rgba(148, 197, 255, 0.35)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "700 13px ChakraPetch, sans-serif";
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(226, 240, 255, 0.88)";
      const tx = align === "left" ? lx + 6 : align === "right" ? lx - 6 : lx;
      const ty = align === "center" ? ly - 10 : ly;
      ctx.fillText(text, tx, ty);
      ctx.restore();
    }
    renderScope(time, playerTract, targetTract, amberCueAlpha, isMatched) {
      const ctx = this.scopeCtx;
      const rect = this.scopeCanvas.getBoundingClientRect();
      const w = Math.max(100, rect.width);
      const h = Math.max(80, rect.height);
      ctx.clearRect(0, 0, w, h);
      const playerAc = computeAcoustics(playerTract);
      const targetAc = computeAcoustics(targetTract);
      const splitY = Math.floor(h * 0.54);
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.1)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, splitY);
      ctx.lineTo(w, splitY);
      ctx.moveTo(0, splitY * 0.5);
      ctx.lineTo(w, splitY * 0.5);
      ctx.stroke();
      ctx.restore();
      const drawWaveform = (ac, strokeStyle, lineWidth, dashed, glowColor) => {
        ctx.save();
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;
        if (dashed) ctx.setLineDash([6, 4]);
        if (glowColor) {
          ctx.shadowColor = glowColor;
          ctx.shadowBlur = 10;
        }
        const midY = splitY * 0.52;
        const amp = splitY * 0.34;
        const samples = 96;
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const x = 10 + u * (w - 20);
          const env = Math.sin(u * Math.PI);
          let yVal = 0;
          if (ac.voicingGain > 0.01) {
            const w1 = Math.sin(u * Math.PI * (ac.f1 / 95) + time * 8.5) * 0.58;
            const w2 = Math.sin(u * Math.PI * (ac.f2 / 145) + time * 13) * 0.32;
            const w3 = Math.sin(u * Math.PI * (ac.f3 / 210) + time * 18) * 0.14;
            yVal += ac.voicingGain * (w1 + w2 + w3);
          }
          if (ac.nasalGain > 0.01) {
            yVal = yVal * 0.72 + Math.sin(u * Math.PI * 3.5 + time * 6.5) * 0.42 * ac.nasalGain;
          }
          if (ac.fricativeGain > 0.01) {
            const turb = Math.sin(u * 95 + time * 31) * 0.5 + Math.sin(u * 173 - time * 47) * 0.35 + Math.cos(u * 241 + time * 23) * 0.25;
            yVal += ac.fricativeGain * turb * 0.65;
          }
          const y = midY + yVal * amp * env;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      };
      const amberPulse = amberCueAlpha * (0.55 + 0.45 * Math.sin(time * 5.2));
      const targetStroke = amberPulse > 0.08 ? `rgba(251, 191, 36, ${0.55 + amberPulse * 0.45})` : "rgba(148, 172, 199, 0.55)";
      const targetGlow = amberPulse > 0.08 ? "rgba(251, 191, 36, 0.65)" : void 0;
      drawWaveform(targetAc, targetStroke, amberPulse > 0.08 ? 2.6 : 2, true, targetGlow);
      const playerColor = isMatched ? "#34d399" : "#38bdf8";
      drawWaveform(playerAc, playerColor, 2.5, false, playerColor);
      const specTop = splitY + 14;
      const specH = Math.max(24, h - specTop - 16);
      const bins = playerAc.spectrum.length;
      const padX = 12;
      const barSlot = (w - padX * 2) / bins;
      const barW = Math.max(3, barSlot - 3);
      for (let i = 0; i < bins; i++) {
        const bx = padX + i * barSlot;
        const pVal = playerAc.spectrum[i];
        const tVal = targetAc.spectrum[i];
        const pH = Math.max(2, pVal * specH);
        const tH = Math.max(2, tVal * specH);
        ctx.fillStyle = isMatched ? "rgba(52, 211, 153, 0.72)" : "rgba(56, 189, 248, 0.68)";
        ctx.fillRect(bx, specTop + specH - pH, barW, pH);
        ctx.fillStyle = amberPulse > 0.08 ? "#fbbf24" : "rgba(251, 191, 36, 0.75)";
        ctx.fillRect(bx - 0.5, specTop + specH - tH - 2, barW + 1, 3);
      }
      ctx.save();
      ctx.font = "700 11px SpaceMono, monospace";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#94acc7";
      ctx.textAlign = "left";
      ctx.fillText(`F1:${playerAc.f1}Hz  F2:${playerAc.f2}Hz  F3:${playerAc.f3}Hz`, 10, 6);
      ctx.textAlign = "right";
      ctx.fillStyle = amberPulse > 0.08 ? "#fbbf24" : "#94acc7";
      ctx.fillText(amberPulse > 0.08 ? "\u25CF ADJUST TO AMBER WAVE" : "TARGET --  YOU \u2014", w - 10, 6);
      ctx.font = "700 10px ChakraPetch, sans-serif";
      ctx.fillStyle = "rgba(148, 172, 199, 0.72)";
      ctx.textAlign = "left";
      ctx.fillText("FORMANT SPECTRUM (200Hz \u2192 7kHz)", 10, splitY + 3);
      ctx.restore();
    }
  };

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

  // src/synth.ts
  var VocalSynthAudio = class {
    audio;
    initialized = false;
    bgmStarted = false;
    // Live continuous vocal tract voice nodes
    masterGain = null;
    glottalOsc = null;
    glottalSubOsc = null;
    glottalGain = null;
    f1Filter = null;
    f2Filter = null;
    f3Filter = null;
    nasalFilter = null;
    nasalGainNode = null;
    noiseBuffer = null;
    noiseSource = null;
    fricFilter = null;
    fricGainNode = null;
    isLiveSounding = false;
    burstUntil = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.8,
        muteStorageKey: "vocal_tract_synth_muted"
      });
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    async unlockAndStartBgm() {
      await this.audio.unlock();
      const ctx = this.audio.context;
      if (!ctx || !this.audio.sfxGain) return;
      if (!this.initialized) {
        this.setupLiveVoice(ctx, this.audio.sfxGain);
        this.initialized = true;
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        try {
          await this.audio.load({ lab_ambient: "assets/audio/lab_ambient.mp3" });
          this.audio.playBgm("lab_ambient", { loop: true, volume: 0.22, fadeMs: 800 });
        } catch {
        }
      }
    }
    createNoiseBuffer(ctx) {
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }
    setupLiveVoice(ctx, destination) {
      this.noiseBuffer = this.createNoiseBuffer(ctx);
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 1e-4;
      this.masterGain.connect(destination);
      this.glottalOsc = ctx.createOscillator();
      this.glottalOsc.type = "sawtooth";
      this.glottalOsc.frequency.value = 136;
      this.glottalSubOsc = ctx.createOscillator();
      this.glottalSubOsc.type = "triangle";
      this.glottalSubOsc.frequency.value = 136;
      const vibrato = ctx.createOscillator();
      const vibratoGain = ctx.createGain();
      vibrato.frequency.value = 4.6;
      vibratoGain.gain.value = 1.6;
      vibrato.connect(vibratoGain);
      vibratoGain.connect(this.glottalOsc.frequency);
      vibratoGain.connect(this.glottalSubOsc.frequency);
      vibrato.start();
      this.glottalGain = ctx.createGain();
      this.glottalGain.gain.value = 0;
      const glottalTilt = ctx.createBiquadFilter();
      glottalTilt.type = "lowpass";
      glottalTilt.frequency.value = 3400;
      this.glottalOsc.connect(glottalTilt);
      this.glottalSubOsc.connect(glottalTilt);
      glottalTilt.connect(this.glottalGain);
      this.f1Filter = ctx.createBiquadFilter();
      this.f1Filter.type = "bandpass";
      this.f1Filter.frequency.value = 500;
      this.f1Filter.Q.value = 5;
      this.f2Filter = ctx.createBiquadFilter();
      this.f2Filter.type = "bandpass";
      this.f2Filter.frequency.value = 1500;
      this.f2Filter.Q.value = 6.5;
      this.f3Filter = ctx.createBiquadFilter();
      this.f3Filter.type = "bandpass";
      this.f3Filter.frequency.value = 2600;
      this.f3Filter.Q.value = 8;
      const f1Gain = ctx.createGain();
      f1Gain.gain.value = 0.9;
      const f2Gain = ctx.createGain();
      f2Gain.gain.value = 0.65;
      const f3Gain = ctx.createGain();
      f3Gain.gain.value = 0.35;
      this.glottalGain.connect(this.f1Filter);
      this.glottalGain.connect(this.f2Filter);
      this.glottalGain.connect(this.f3Filter);
      this.f1Filter.connect(f1Gain).connect(this.masterGain);
      this.f2Filter.connect(f2Gain).connect(this.masterGain);
      this.f3Filter.connect(f3Gain).connect(this.masterGain);
      this.nasalFilter = ctx.createBiquadFilter();
      this.nasalFilter.type = "bandpass";
      this.nasalFilter.frequency.value = 260;
      this.nasalFilter.Q.value = 3.2;
      this.nasalGainNode = ctx.createGain();
      this.nasalGainNode.gain.value = 0;
      this.glottalGain.connect(this.nasalFilter);
      this.nasalFilter.connect(this.nasalGainNode).connect(this.masterGain);
      this.noiseSource = ctx.createBufferSource();
      this.noiseSource.buffer = this.noiseBuffer;
      this.noiseSource.loop = true;
      this.fricFilter = ctx.createBiquadFilter();
      this.fricFilter.type = "bandpass";
      this.fricFilter.frequency.value = 5500;
      this.fricFilter.Q.value = 3.2;
      this.fricGainNode = ctx.createGain();
      this.fricGainNode.gain.value = 0;
      this.noiseSource.connect(this.fricFilter);
      this.fricFilter.connect(this.fricGainNode).connect(this.masterGain);
      this.glottalOsc.start();
      this.glottalSubOsc.start();
      this.noiseSource.start();
    }
    setLiveActive(active) {
      this.isLiveSounding = active;
    }
    triggerShortBurst(durationSec = 0.42) {
      const ctx = this.audio.context;
      if (!ctx) return;
      this.burstUntil = Math.max(this.burstUntil, ctx.currentTime + durationSec);
    }
    updateLiveTract(tract) {
      const ctx = this.audio.context;
      if (!ctx || !this.initialized || !this.masterGain || !this.f1Filter || !this.f2Filter || !this.f3Filter || !this.glottalGain || !this.nasalGainNode || !this.fricFilter || !this.fricGainNode) {
        return;
      }
      const now = ctx.currentTime;
      const ac = computeAcoustics(tract);
      this.f1Filter.frequency.setTargetAtTime(ac.f1, now, 0.025);
      this.f2Filter.frequency.setTargetAtTime(ac.f2, now, 0.025);
      this.f3Filter.frequency.setTargetAtTime(ac.f3, now, 0.025);
      this.glottalGain.gain.setTargetAtTime(ac.voicingGain * 0.48, now, 0.02);
      this.nasalGainNode.gain.setTargetAtTime(ac.nasalGain * 0.55, now, 0.025);
      this.fricFilter.frequency.setTargetAtTime(ac.fricativeFreq, now, 0.025);
      this.fricGainNode.gain.setTargetAtTime(ac.fricativeGain * 0.34, now, 0.02);
      const shouldPlay = this.isLiveSounding || now < this.burstUntil;
      this.masterGain.gain.setTargetAtTime(shouldPlay ? 0.58 : 1e-4, now, shouldPlay ? 0.025 : 0.06);
    }
    playTargetPreview(tract) {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest) return;
      if (!this.noiseBuffer) this.noiseBuffer = this.createNoiseBuffer(ctx);
      const now = ctx.currentTime;
      const dur = 0.72;
      const ac = computeAcoustics(tract);
      const env = ctx.createGain();
      env.gain.setValueAtTime(1e-4, now);
      env.gain.exponentialRampToValueAtTime(0.55, now + 0.06);
      env.gain.setValueAtTime(0.55, now + dur - 0.14);
      env.gain.exponentialRampToValueAtTime(1e-4, now + dur);
      env.connect(dest);
      if (ac.voicingGain > 0.01) {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(142, now);
        osc.frequency.linearRampToValueAtTime(132, now + dur);
        const tilt = ctx.createBiquadFilter();
        tilt.type = "lowpass";
        tilt.frequency.value = 3400;
        const vGain = ctx.createGain();
        vGain.gain.value = ac.voicingGain * 0.52;
        osc.connect(tilt).connect(vGain);
        const formants = [
          [ac.f1, 5, 0.9],
          [ac.f2, 6.5, 0.65],
          [ac.f3, 8, 0.35]
        ];
        for (const [freq, q, g] of formants) {
          const bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = freq;
          bp.Q.value = q;
          const fg = ctx.createGain();
          fg.gain.value = g;
          vGain.connect(bp).connect(fg).connect(env);
        }
        if (ac.nasalGain > 0.01) {
          const nbp = ctx.createBiquadFilter();
          nbp.type = "bandpass";
          nbp.frequency.value = 260;
          nbp.Q.value = 3.2;
          const ng = ctx.createGain();
          ng.gain.value = ac.nasalGain * 0.55;
          vGain.connect(nbp).connect(ng).connect(env);
        }
        osc.start(now);
        osc.stop(now + dur + 0.04);
      }
      if (ac.fricativeGain > 0.01) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = ac.fricativeFreq;
        bp.Q.value = 3.2;
        const ng = ctx.createGain();
        ng.gain.value = ac.fricativeGain * 0.36;
        noise.connect(bp).connect(ng).connect(env);
        noise.start(now);
        noise.stop(now + dur + 0.04);
      }
    }
    playUiClick(pitch = 640) {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(pitch * 1.35, now + 0.045);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.06);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.07);
    }
    playMatchChime(streak) {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest) return;
      const now = ctx.currentTime;
      const baseNotes = streak >= 3 ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      baseNotes.forEach((freq, idx) => {
        const t = now + idx * 0.065;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-4, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-4, t + 0.36);
        osc.connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestStreak: 1,
    completedIds: [],
    seenConcepts: []
  };
  var HOLD_LOCK_SECONDS = 0.85;
  var ADVANCE_DELAY_SECONDS = 0.95;
  var VocalTractGame = class {
    renderer;
    synth;
    // Game state
    screen = "title";
    paused = false;
    time = 0;
    stageIndex = 0;
    score = 0;
    streak = 0;
    bestStreak = 1;
    precisionSum = 0;
    matchedCount = 0;
    holdProgress = 0;
    advanceTimer = 0;
    stageElapsed = 0;
    showGuide = false;
    tutorialEnabled = true;
    conceptModalOpen = false;
    seenConcepts = /* @__PURE__ */ new Set();
    completedIds = /* @__PURE__ */ new Set();
    highScore = 0;
    tract = {
      tongueX: 0.48,
      tongueY: 0.45,
      voiced: false,
      nasal: false,
      rounded: false
    };
    // Input state
    isDraggingTongue = false;
    activePointerId = null;
    holdSoundPressed = false;
    keysDown = /* @__PURE__ */ new Set();
    prevGamepadButtons = [];
    // DOM Elements
    tractCanvas;
    scopeCanvas;
    elStagePill;
    elScore;
    elStreak;
    elMatch;
    elZoneReadout;
    elTargetIpa;
    elTargetLang;
    elTargetWord;
    elTargetName;
    elTargetHint;
    elAssistantBanner;
    elAssistantText;
    elBtnVoicing;
    elStateVoicing;
    elBtnNasal;
    elStateNasal;
    elBtnRounded;
    elStateRounded;
    elBtnSound;
    elBtnHint;
    elBtnMute;
    elMatchToast;
    elTitleModal;
    elTitleHighScore;
    elConceptModal;
    elConceptEyebrow;
    elConceptTitle;
    elConceptBody;
    elConceptTryIt;
    elCompleteModal;
    elSumScore;
    elSumStreak;
    elSumPrecision;
    toastTimer = 0;
    lastRafTime = 0;
    rafId = 0;
    unsubscribeAutoSave = null;
    constructor() {
      this.tractCanvas = this.mustGet("tract-canvas");
      this.scopeCanvas = this.mustGet("scope-canvas");
      this.elStagePill = this.mustGet("stage-pill");
      this.elScore = this.mustGet("hud-score");
      this.elStreak = this.mustGet("hud-streak");
      this.elMatch = this.mustGet("hud-match");
      this.elZoneReadout = this.mustGet("zone-readout");
      this.elTargetIpa = this.mustGet("target-ipa");
      this.elTargetLang = this.mustGet("target-lang");
      this.elTargetWord = this.mustGet("target-word");
      this.elTargetName = this.mustGet("target-name");
      this.elTargetHint = this.mustGet("target-hint");
      this.elAssistantBanner = this.mustGet("assistant-banner");
      this.elAssistantText = this.mustGet("assistant-text");
      this.elBtnVoicing = this.mustGet("btn-voicing");
      this.elStateVoicing = this.mustGet("state-voicing");
      this.elBtnNasal = this.mustGet("btn-nasal");
      this.elStateNasal = this.mustGet("state-nasal");
      this.elBtnRounded = this.mustGet("btn-rounded");
      this.elStateRounded = this.mustGet("state-rounded");
      this.elBtnSound = this.mustGet("btn-sound");
      this.elBtnHint = this.mustGet("btn-hint");
      this.elBtnMute = this.mustGet("btn-mute");
      this.elMatchToast = this.mustGet("match-toast");
      this.elTitleModal = this.mustGet("title-modal");
      this.elTitleHighScore = this.mustGet("title-highscore-line");
      this.elConceptModal = this.mustGet("concept-modal");
      this.elConceptEyebrow = this.mustGet("concept-eyebrow");
      this.elConceptTitle = this.mustGet("concept-title");
      this.elConceptBody = this.mustGet("concept-body");
      this.elConceptTryIt = this.mustGet("concept-tryit");
      this.elCompleteModal = this.mustGet("complete-modal");
      this.elSumScore = this.mustGet("sum-score");
      this.elSumStreak = this.mustGet("sum-streak");
      this.elSumPrecision = this.mustGet("sum-precision");
      this.renderer = new LabRenderer(this.tractCanvas, this.scopeCanvas);
      this.synth = new VocalSynthAudio();
      this.applyDeviceAwareCopy();
      this.bindEvents();
      this.registerWindowHandle();
      this.hydrateSave();
      this.renderer.resize();
      this.syncUI();
      window.addEventListener("resize", () => this.renderer.resize());
      Promise.race([
        document.fonts?.ready ?? Promise.resolve(),
        new Promise((r) => setTimeout(r, 300))
      ]).finally(() => {
        this.renderer.resize();
        this.lastRafTime = performance.now();
        this.rafId = requestAnimationFrame((now) => this.loop(now));
      });
    }
    mustGet(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required DOM element #${id}`);
      return el;
    }
    applyDeviceAwareCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (isCoarse) {
        this.elBtnSound.textContent = "Hold to Voice Tract";
      }
    }
    async hydrateSave() {
      try {
        const saved = await loadState("vocal_tract_save", DEFAULT_SAVE);
        if (saved && typeof saved === "object") {
          this.highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
          this.bestStreak = Number.isFinite(saved.bestStreak) && saved.bestStreak >= 1 ? saved.bestStreak : 1;
          if (Array.isArray(saved.completedIds)) {
            saved.completedIds.forEach((id) => this.completedIds.add(id));
          }
          if (Array.isArray(saved.seenConcepts)) {
            saved.seenConcepts.forEach((c) => this.seenConcepts.add(c));
          }
        }
        if (this.highScore > 0) {
          this.elTitleHighScore.style.display = "block";
          this.elTitleHighScore.textContent = `Best Lab Score: ${this.highScore} \xB7 Phonemes Mastered: ${this.completedIds.size} / ${PHONEMES.length}`;
        }
      } catch {
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => this.buildSaveSnapshot(),
        { intervalMs: 12e3, key: "vocal_tract_save" }
      );
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        highScore: Math.max(this.highScore, this.score),
        bestStreak: this.bestStreak,
        completedIds: Array.from(this.completedIds),
        seenConcepts: Array.from(this.seenConcepts)
      };
    }
    persistProgress() {
      this.highScore = Math.max(this.highScore, this.score);
      void saveState("vocal_tract_save", this.buildSaveSnapshot());
    }
    bindEvents() {
      this.mustGet("btn-start").addEventListener("click", () => {
        void this.startGame(false);
      });
      this.mustGet("btn-free-mode").addEventListener("click", () => {
        void this.startGame(true);
      });
      this.mustGet("btn-concept-ok").addEventListener("click", () => {
        this.closeConceptModal();
      });
      this.mustGet("btn-replay").addEventListener("click", () => {
        void this.startGame(false);
      });
      this.mustGet("btn-guide").addEventListener("click", () => {
        void this.synth.unlockAndStartBgm();
        this.synth.playUiClick(700);
        const current = PHONEMES[this.stageIndex];
        const conceptId = current.introConcept ?? "place";
        this.openConceptModal(conceptId);
      });
      this.elBtnMute.addEventListener("click", () => {
        void this.synth.unlockAndStartBgm();
        const muted = this.synth.toggleMute();
        this.elBtnMute.textContent = muted ? "Muted" : "SFX On";
      });
      this.mustGet("btn-play-target").addEventListener("click", async () => {
        await this.synth.unlockAndStartBgm();
        this.synth.playTargetPreview(PHONEMES[this.stageIndex].target);
      });
      this.elBtnVoicing.addEventListener("click", async () => {
        await this.synth.unlockAndStartBgm();
        this.tract.voiced = !this.tract.voiced;
        this.synth.playUiClick(this.tract.voiced ? 580 : 420);
        this.synth.triggerShortBurst(0.45);
        this.syncUI();
      });
      this.elBtnNasal.addEventListener("click", async () => {
        await this.synth.unlockAndStartBgm();
        this.tract.nasal = !this.tract.nasal;
        this.synth.playUiClick(this.tract.nasal ? 520 : 460);
        this.synth.triggerShortBurst(0.45);
        this.syncUI();
      });
      this.elBtnRounded.addEventListener("click", async () => {
        await this.synth.unlockAndStartBgm();
        this.tract.rounded = !this.tract.rounded;
        this.synth.playUiClick(this.tract.rounded ? 620 : 480);
        this.synth.triggerShortBurst(0.45);
        this.syncUI();
      });
      const startHoldSound = async () => {
        await this.synth.unlockAndStartBgm();
        this.holdSoundPressed = true;
        this.elBtnSound.classList.add("sounding");
        this.synth.setLiveActive(true);
      };
      const endHoldSound = () => {
        this.holdSoundPressed = false;
        this.elBtnSound.classList.remove("sounding");
        if (!this.isDraggingTongue) {
          this.synth.setLiveActive(false);
        }
      };
      this.elBtnSound.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        void startHoldSound();
      });
      window.addEventListener("pointerup", endHoldSound);
      window.addEventListener("pointercancel", endHoldSound);
      this.elBtnHint.addEventListener("click", () => {
        this.showGuide = !this.showGuide;
        this.synth.playUiClick(740);
        this.elBtnHint.textContent = this.showGuide ? "Hide Guide" : "Show Guide";
      });
      this.tractCanvas.addEventListener("pointerdown", async (e) => {
        if (this.screen !== "playing" || this.conceptModalOpen) return;
        e.preventDefault();
        await this.synth.unlockAndStartBgm();
        this.isDraggingTongue = true;
        this.activePointerId = e.pointerId;
        this.tractCanvas.setPointerCapture?.(e.pointerId);
        const pos = this.renderer.canvasPointToNormalized(e.clientX, e.clientY);
        this.tract.tongueX = pos.tongueX;
        this.tract.tongueY = pos.tongueY;
        this.synth.setLiveActive(true);
        this.syncUI();
      });
      this.tractCanvas.addEventListener("pointermove", (e) => {
        if (!this.isDraggingTongue || e.pointerId !== this.activePointerId) return;
        e.preventDefault();
        const pos = this.renderer.canvasPointToNormalized(e.clientX, e.clientY);
        this.tract.tongueX = pos.tongueX;
        this.tract.tongueY = pos.tongueY;
        this.syncUI();
      });
      const releaseDrag = (e) => {
        if (e.pointerId !== this.activePointerId) return;
        this.isDraggingTongue = false;
        this.activePointerId = null;
        if (!this.holdSoundPressed) {
          this.synth.setLiveActive(false);
        }
      };
      this.tractCanvas.addEventListener("pointerup", releaseDrag);
      this.tractCanvas.addEventListener("pointercancel", releaseDrag);
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        if (this.conceptModalOpen && (e.code === "Enter" || e.code === "Space" || e.code === "Escape")) {
          e.preventDefault();
          this.closeConceptModal();
          return;
        }
        if (this.screen === "title" && (e.code === "Enter" || e.code === "Space")) {
          e.preventDefault();
          void this.startGame(false);
          return;
        }
        if (this.screen !== "playing") return;
        this.keysDown.add(e.code);
        if (e.code === "KeyV") {
          void this.synth.unlockAndStartBgm();
          this.tract.voiced = !this.tract.voiced;
          this.synth.playUiClick(580);
          this.synth.triggerShortBurst(0.45);
          this.syncUI();
        } else if (e.code === "KeyN") {
          void this.synth.unlockAndStartBgm();
          this.tract.nasal = !this.tract.nasal;
          this.synth.playUiClick(520);
          this.synth.triggerShortBurst(0.45);
          this.syncUI();
        } else if (e.code === "KeyR") {
          void this.synth.unlockAndStartBgm();
          this.tract.rounded = !this.tract.rounded;
          this.synth.playUiClick(620);
          this.synth.triggerShortBurst(0.45);
          this.syncUI();
        } else if (e.code === "KeyT") {
          void this.synth.unlockAndStartBgm();
          this.synth.playTargetPreview(PHONEMES[this.stageIndex].target);
        } else if (e.code === "Space") {
          e.preventDefault();
          void this.synth.unlockAndStartBgm();
          this.holdSoundPressed = true;
          this.elBtnSound.classList.add("sounding");
          this.synth.setLiveActive(true);
        }
      });
      window.addEventListener("keyup", (e) => {
        this.keysDown.delete(e.code);
        if (e.code === "Space") {
          this.holdSoundPressed = false;
          this.elBtnSound.classList.remove("sounding");
          if (!this.isDraggingTongue) {
            this.synth.setLiveActive(false);
          }
        }
      });
      window.addEventListener("beforeunload", () => {
        this.unsubscribeAutoSave?.();
      });
    }
    async startGame(skipTutorial = false) {
      await this.synth.unlockAndStartBgm();
      this.synth.playUiClick(720);
      this.tutorialEnabled = !skipTutorial;
      this.screen = "playing";
      this.stageIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.precisionSum = 0;
      this.matchedCount = 0;
      this.holdProgress = 0;
      this.advanceTimer = 0;
      this.stageElapsed = 0;
      this.showGuide = this.tutorialEnabled;
      this.elBtnHint.textContent = this.showGuide ? "Hide Guide" : "Show Guide";
      this.tract = {
        tongueX: 0.52,
        tongueY: 0.44,
        voiced: false,
        nasal: false,
        rounded: false
      };
      document.getElementById("app")?.classList.remove("title-mode");
      this.elTitleModal.classList.add("hidden");
      this.elCompleteModal.classList.add("hidden");
      this.elBtnMute.textContent = this.synth.isMuted() ? "Muted" : "SFX On";
      this.renderer.resize();
      this.onEnterStage();
      this.syncUI();
    }
    onEnterStage() {
      this.holdProgress = 0;
      this.stageElapsed = 0;
      const current = PHONEMES[this.stageIndex];
      this.elTargetIpa.classList.remove("matched");
      if (this.tutorialEnabled && this.stageIndex <= 1) {
        this.showGuide = true;
        this.elBtnHint.textContent = "Hide Guide";
      } else if (this.stageIndex === 2 && this.tutorialEnabled) {
        this.showGuide = false;
        this.elBtnHint.textContent = "Show Guide";
      }
      if (this.tutorialEnabled && current.introConcept && !this.seenConcepts.has(current.introConcept)) {
        this.seenConcepts.add(current.introConcept);
        this.openConceptModal(current.introConcept);
      }
    }
    openConceptModal(id) {
      const info = CONCEPTS[id];
      this.elConceptEyebrow.textContent = info.eyebrow;
      this.elConceptTitle.textContent = info.title;
      this.elConceptBody.textContent = info.body;
      this.elConceptTryIt.textContent = info.tryIt;
      this.conceptModalOpen = true;
      this.elConceptModal.classList.remove("hidden");
    }
    closeConceptModal() {
      this.conceptModalOpen = false;
      this.elConceptModal.classList.add("hidden");
      this.synth.playUiClick(680);
      this.synth.playTargetPreview(PHONEMES[this.stageIndex].target);
    }
    getMultiplier() {
      return 1 + Math.min(Math.max(0, this.streak), 6) * 0.25;
    }
    showToast(msg) {
      this.elMatchToast.textContent = msg;
      this.elMatchToast.classList.add("show");
      this.toastTimer = 1.65;
    }
    pollGamepad(dt) {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const ax = Math.abs(pad.axes[0] ?? 0) > 0.18 ? pad.axes[0] : 0;
      const ay = Math.abs(pad.axes[1] ?? 0) > 0.18 ? pad.axes[1] : 0;
      if (ax !== 0 || ay !== 0) {
        this.tract.tongueX = Math.max(0, Math.min(1, this.tract.tongueX + ax * dt * 0.75));
        this.tract.tongueY = Math.max(0, Math.min(1, this.tract.tongueY - ay * dt * 0.75));
        this.synth.triggerShortBurst(0.2);
        this.syncUI();
      }
      const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
      const justPressed = (idx) => pressed(idx) && !this.prevGamepadButtons[idx];
      if (justPressed(0)) {
        this.tract.voiced = !this.tract.voiced;
        this.synth.triggerShortBurst(0.4);
        this.syncUI();
      }
      if (justPressed(1)) {
        this.tract.nasal = !this.tract.nasal;
        this.synth.triggerShortBurst(0.4);
        this.syncUI();
      }
      if (justPressed(2)) {
        this.tract.rounded = !this.tract.rounded;
        this.synth.triggerShortBurst(0.4);
        this.syncUI();
      }
      if (justPressed(3)) {
        this.synth.playTargetPreview(PHONEMES[this.stageIndex].target);
      }
      this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b.pressed));
    }
    step(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(0.05, Math.max(0, dt));
      this.time += clampedDt;
      if (this.toastTimer > 0) {
        this.toastTimer -= clampedDt;
        if (this.toastTimer <= 0) {
          this.elMatchToast.classList.remove("show");
        }
      }
      if (this.screen === "title") {
        this.tract.tongueX = 0.44 + Math.sin(this.time * 0.9) * 0.16;
        this.tract.tongueY = 0.52 + Math.cos(this.time * 1.1) * 0.18;
        this.tract.voiced = Math.sin(this.time * 0.65) > 0;
        this.renderer.update(clampedDt, this.tract);
        const target2 = PHONEMES[0];
        this.renderer.renderTract(this.time, this.tract, target2, 0, false, 0.35, false);
        this.renderer.renderScope(this.time, this.tract, target2.target, 0.45, false);
        return;
      }
      if (this.screen === "playing" && !this.conceptModalOpen) {
        let moved = false;
        const moveSpeed = 0.65 * clampedDt;
        if (this.keysDown.has("ArrowLeft") || this.keysDown.has("KeyA")) {
          this.tract.tongueX = Math.max(0, this.tract.tongueX - moveSpeed);
          moved = true;
        }
        if (this.keysDown.has("ArrowRight") || this.keysDown.has("KeyD")) {
          this.tract.tongueX = Math.min(1, this.tract.tongueX + moveSpeed);
          moved = true;
        }
        if (this.keysDown.has("ArrowUp") || this.keysDown.has("KeyW")) {
          this.tract.tongueY = Math.min(1, this.tract.tongueY + moveSpeed);
          moved = true;
        }
        if (this.keysDown.has("ArrowDown") || this.keysDown.has("KeyS")) {
          this.tract.tongueY = Math.max(0, this.tract.tongueY - moveSpeed);
          moved = true;
        }
        if (moved) {
          this.synth.triggerShortBurst(0.22);
          this.syncUI();
        }
        this.pollGamepad(clampedDt);
        const currentTarget = PHONEMES[this.stageIndex];
        const evalRes = evaluateMatch(this.tract, currentTarget);
        if (this.advanceTimer > 0) {
          this.advanceTimer -= clampedDt;
          if (this.advanceTimer <= 0) {
            if (this.stageIndex + 1 >= PHONEMES.length) {
              this.finishSession();
            } else {
              this.stageIndex += 1;
              this.onEnterStage();
              this.syncUI();
            }
          }
        } else {
          this.stageElapsed += clampedDt;
          if (evalRes.isMatched) {
            this.holdProgress = Math.min(1, this.holdProgress + clampedDt / HOLD_LOCK_SECONDS);
            if (this.holdProgress >= 1) {
              this.lockMatch(evalRes.percent);
            }
          } else {
            this.holdProgress = Math.max(0, this.holdProgress - clampedDt * 1.4);
          }
        }
        this.elMatch.textContent = `${evalRes.percent}%`;
        const showSwitchCue = this.tutorialEnabled && this.stageIndex <= 1 || evalRes.tongueDist <= currentTarget.tongueTolerance * 1.35 && evalRes.wrongSwitches.length > 0 || this.stageElapsed > 6.5;
        this.elBtnVoicing.classList.toggle("pulse-cue", showSwitchCue && evalRes.wrongSwitches.includes("voiced"));
        this.elBtnNasal.classList.toggle("pulse-cue", showSwitchCue && evalRes.wrongSwitches.includes("nasal"));
        this.elBtnRounded.classList.toggle("pulse-cue", showSwitchCue && evalRes.wrongSwitches.includes("rounded"));
        const amberCueAlpha = evalRes.isMatched ? 0 : evalRes.percent >= 62 || this.stageElapsed > 4.5 ? 1 : 0;
        this.synth.updateLiveTract(this.tract);
        this.renderer.update(clampedDt, this.tract);
        this.renderer.renderTract(
          this.time,
          this.tract,
          currentTarget,
          this.holdProgress,
          this.showGuide,
          amberCueAlpha,
          this.isDraggingTongue
        );
        this.renderer.renderScope(
          this.time,
          this.tract,
          currentTarget.target,
          amberCueAlpha,
          evalRes.isMatched
        );
        return;
      }
      const target = PHONEMES[this.stageIndex] ?? PHONEMES[0];
      this.renderer.update(clampedDt, this.tract);
      this.renderer.renderTract(this.time, this.tract, target, this.holdProgress, this.showGuide, 0.25, false);
      this.renderer.renderScope(this.time, this.tract, target.target, 0.25, false);
    }
    lockMatch(precisionPct) {
      const current = PHONEMES[this.stageIndex];
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const mult = this.getMultiplier();
      const earned = Math.round(precisionPct * mult);
      this.score += earned;
      this.precisionSum += precisionPct;
      this.matchedCount += 1;
      this.completedIds.add(current.id);
      this.elTargetIpa.classList.add("matched");
      this.renderer.triggerLockFlash();
      this.synth.playMatchChime(this.streak);
      this.synth.playTargetPreview(current.target);
      navigator.vibrate?.(18);
      this.showToast(`${current.ipa} MATCHED! ${precisionPct}% Precision \xB7 +${earned} (x${mult.toFixed(2)})`);
      this.advanceTimer = ADVANCE_DELAY_SECONDS;
      this.persistProgress();
      this.syncUI();
    }
    finishSession() {
      this.screen = "gameover";
      this.synth.setLiveActive(false);
      const avgPrecision = this.matchedCount > 0 ? Math.round(this.precisionSum / this.matchedCount) : 100;
      this.elSumScore.textContent = String(this.score);
      this.elSumStreak.textContent = `x${(1 + Math.min(Math.max(0, this.bestStreak), 6) * 0.25).toFixed(2)}`;
      this.elSumPrecision.textContent = `${avgPrecision}%`;
      this.elCompleteModal.classList.remove("hidden");
      this.persistProgress();
    }
    syncUI() {
      const current = PHONEMES[this.stageIndex] ?? PHONEMES[0];
      this.elStagePill.textContent = `${this.stageIndex + 1} / ${PHONEMES.length}`;
      this.elScore.textContent = String(this.score);
      this.elStreak.textContent = `x${this.getMultiplier().toFixed(2)}`;
      this.elZoneReadout.textContent = describeArticulationZone(this.tract);
      this.elTargetIpa.textContent = current.ipa;
      this.elTargetLang.textContent = current.language;
      this.elTargetWord.textContent = current.exampleWord;
      this.elTargetName.textContent = current.name;
      this.elTargetHint.textContent = current.hint;
      this.elStateVoicing.textContent = this.tract.voiced ? "Voiced (ON)" : "Voiceless";
      this.elBtnVoicing.classList.toggle("active-rose", this.tract.voiced);
      this.elStateNasal.textContent = this.tract.nasal ? "Nasal (Open)" : "Oral (Closed)";
      this.elBtnNasal.classList.toggle("active-emerald", this.tract.nasal);
      this.elStateRounded.textContent = this.tract.rounded ? "Rounded" : "Spread";
      this.elBtnRounded.classList.toggle("active", this.tract.rounded);
      if (this.screen === "playing" && this.tutorialEnabled && current.tutorialPrompt) {
        this.elAssistantBanner.classList.remove("hidden");
        this.elAssistantText.innerHTML = `<span class="assistant-tag">Lab Assistant</span>${current.tutorialPrompt}`;
      } else {
        this.elAssistantBanner.classList.add("hidden");
      }
    }
    loop(now) {
      const dt = (now - this.lastRafTime) / 1e3;
      this.lastRafTime = now;
      this.step(dt);
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
    getPublicState() {
      const current = PHONEMES[this.stageIndex] ?? PHONEMES[0];
      const evalRes = evaluateMatch(this.tract, current);
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        stageIndex: this.stageIndex,
        totalStages: PHONEMES.length,
        streak: this.streak,
        multiplier: this.getMultiplier(),
        matchPercent: evalRes.percent,
        holdProgress: this.holdProgress,
        targetIpa: current.ipa,
        player: { ...this.tract }
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getPublicState();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        setTract(partial) {
          Object.assign(self.tract, partial);
          self.syncUI();
        },
        startGame(skipTutorial = true) {
          void self.startGame(skipTutorial);
        }
      };
    }
  };
  new VocalTractGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvcGhvbmVtZXMudHMiLCAiLi4vc3JjL3JlbmRlcmVyLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL3N5bnRoLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEFjb3VzdGljcywgQ29uY2VwdElkLCBDb25jZXB0SW5mbywgUGhvbmVtZVRhcmdldCwgVHJhY3RTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRJbmZvPiA9IHtcbiAgdm9pY2luZzoge1xuICAgIGlkOiAndm9pY2luZycsXG4gICAgZXllYnJvdzogJ0NvbmNlcHQgMSBcdTAwQjcgTGFyeW54ICYgVm9pY2luZycsXG4gICAgdGl0bGU6ICdWb2ljZWQgdnMuIFZvaWNlbGVzcyBTb3VuZHMnLFxuICAgIGJvZHk6ICdJbnNpZGUgeW91ciB0aHJvYXQgc2l0IHR3byBlbGFzdGljIGJhbmRzIGNhbGxlZCB2b2NhbCBjb3Jkcy4gV2hlbiBhaXIgcnVzaGVzIHBhc3QgdGhlbSB3aGlsZSB0aGV5IHN0YXkgb3BlbiwgeW91IGdldCBhIHdoaXNwZXJ5IHZvaWNlbGVzcyBzb3VuZCBsaWtlIC9zLy4gV2hlbiB0aGV5IGNsb3NlIGFuZCB2aWJyYXRlLCB5b3UgYWRkIGEgYnV6emluZyBodW1cdTIwMTR0dXJuaW5nIC9zLyBpbnRvIC96LyEnLFxuICAgIHRyeUl0OiAnVHJ5IGl0IHJpZ2h0IG5vdzogZ2VudGx5IHBsYWNlIHR3byBmaW5nZXJzIG9uIHlvdXIgdGhyb2F0IGFuZCBzYXkgXCJzc3Nzc3NcIiB0aGVuIFwienp6enp6XCIuIEZlZWwgdGhlIGJ1enogc3dpdGNoIG9uIGFuZCBvZmY/IFRoYXQgaXMgdm9pY2luZyEnLFxuICB9LFxuICBmb3JtYW50czoge1xuICAgIGlkOiAnZm9ybWFudHMnLFxuICAgIGV5ZWJyb3c6ICdDb25jZXB0IDIgXHUwMEI3IEFjb3VzdGljIEZvcm1hbnRzJyxcbiAgICB0aXRsZTogJ0hvdyBWb3dlbHMgU2hhcGUgU291bmQgV2F2ZXMnLFxuICAgIGJvZHk6ICdZb3VyIG1vdXRoIGFuZCB0aHJvYXQgYWN0IGxpa2UgYSBjdXN0b21pemFibGUgbXVzaWNhbCB0dWJlLiBSYWlzaW5nIG9yIGxvd2VyaW5nIHlvdXIgdG9uZ3VlIGNoYW5nZXMgdGhlIGxvd2VzdCByZXNvbmFudCB3YXZlIChGMSksIHdoaWxlIHNsaWRpbmcgeW91ciB0b25ndWUgZm9yd2FyZCBvciBiYWNrIHNoaWZ0cyB0aGUgc2Vjb25kIHdhdmUgKEYyKS4gVG9nZXRoZXIsIHRoZXNlIGZvcm1hbnQgcGVha3MgY3JlYXRlIGV2ZXJ5IHZvd2VsIScsXG4gICAgdHJ5SXQ6ICdXYXRjaCB0aGUgRjEgYW5kIEYyIGJhcnMgb24gdGhlIG9zY2lsbG9zY29wZSBhcyB5b3UgZHJhZyB0aGUgdG9uZ3VlIGFyb3VuZCB0aGUgb3BlbiBtb3V0aCBzcGFjZS4nLFxuICB9LFxuICByb3VuZGluZzoge1xuICAgIGlkOiAncm91bmRpbmcnLFxuICAgIGV5ZWJyb3c6ICdDb25jZXB0IDMgXHUwMEI3IExpcCBSb3VuZGluZycsXG4gICAgdGl0bGU6ICdQdXJzaW5nIHRoZSBMaXBzIExlbmd0aGVucyB0aGUgVHViZScsXG4gICAgYm9keTogJ0p1c3QgbGlrZSBhIGxvbmdlciBmbHV0ZSBwbGF5cyBhIGxvd2VyIG5vdGUsIHJvdW5kaW5nIHlvdXIgbGlwcyBmb3J3YXJkIG1ha2VzIHlvdXIgdm9jYWwgdHJhY3Qgc2xpZ2h0bHkgbG9uZ2VyLiBUaGF0IGxvd2VycyB0aGUgdXBwZXIgZm9ybWFudCBmcmVxdWVuY2llcyAoRjIgJiBGMylcdTIwMTRsZXR0aW5nIEZyZW5jaCBzcGVha2VycyBtYWtlIC95LyBieSBrZWVwaW5nIGFuIC9pLyB0b25ndWUgd2l0aCAvdS8gbGlwcyEnLFxuICAgIHRyeUl0OiAnVG9nZ2xlIExpcHMgYmV0d2VlbiBTcHJlYWQgYW5kIFJvdW5kZWQgd2hpbGUgaG9sZGluZyBhIHZvd2VsIHRvIGhlYXIgdGhlIHJlc29uYW50IHRvbmUgZGVlcGVuLicsXG4gIH0sXG4gIG5hc2FsaXphdGlvbjoge1xuICAgIGlkOiAnbmFzYWxpemF0aW9uJyxcbiAgICBleWVicm93OiAnQ29uY2VwdCA0IFx1MDBCNyBUaGUgVmVsdW0gVHJhcGRvb3InLFxuICAgIHRpdGxlOiAnT3JhbCB2cy4gTmFzYWwgQWlyZmxvdycsXG4gICAgYm9keTogJ0F0IHRoZSBiYWNrIG9mIHRoZSByb29mIG9mIHlvdXIgbW91dGggaGFuZ3MgYSBzb2Z0IG11c2N1bGFyIGZsYXAgY2FsbGVkIHRoZSB2ZWx1bS4gTm9ybWFsbHkgaXQgbGlmdHMgdXAgdG8gc2VhbCBvZmYgeW91ciBub3NlLiBMb3dlciBpdCwgYW5kIHNvdW5kIHdhdmVzIHJlc29uYXRlIHRocm91Z2ggeW91ciBuYXNhbCBjYXZpdHkgdG8gbWFrZSAvbS8sIC9uLywgYW5kIC9cdTAxNEIvIScsXG4gICAgdHJ5SXQ6ICdQaW5jaCB5b3VyIG5vc2UgYW5kIHRyeSB0byBodW0gXCJtbW1tXCJcdTIwMTR0aGUgc291bmQgc3RvcHMgaW1tZWRpYXRlbHkgYmVjYXVzZSBuYXNhbCBzb3VuZHMgbmVlZCB0aGUgdmVsdW0gb3BlbiEnLFxuICB9LFxuICBwbGFjZToge1xuICAgIGlkOiAncGxhY2UnLFxuICAgIGV5ZWJyb3c6ICdDb25jZXB0IDUgXHUwMEI3IFBsYWNlIG9mIEFydGljdWxhdGlvbicsXG4gICAgdGl0bGU6ICdPbmUgSW5zdHJ1bWVudCwgRXZlcnkgTGFuZ3VhZ2UnLFxuICAgIGJvZHk6ICdIdW1hbiBsYW5ndWFnZXMgdXNlIHRoZSBleGFjdCBzYW1lIHZvY2FsIHRyYWN0LCBqdXN0IHR1bmVkIHRvIGRpZmZlcmVudCBhcnRpY3VsYXRpb24gc3BvdHM6IEJpbGFiaWFsIChsaXBzKSwgRGVudGFsICh0ZWV0aCksIEFsdmVvbGFyIChyaWRnZSksIFBhbGF0YWwgKGhhcmQgcm9vZiksIGFuZCBWZWxhciAoc29mdCBiYWNrIHJvb2YpLicsXG4gICAgdHJ5SXQ6ICdFeHBsb3JlIGNyb3NzLWxpbmd1aXN0aWMgcGhvbmVtZXMgZnJvbSBCdXJtZXNlLCBKYXBhbmVzZSwgRnJlbmNoLCBhbmQgRW5nbGlzaCBieSBtYXRjaGluZyBlYWNoIHRhcmdldCB3YXZlLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgUEhPTkVNRVM6IFBob25lbWVUYXJnZXRbXSA9IFtcbiAge1xuICAgIGlkOiAnZW5fcycsXG4gICAgaXBhOiAnL3MvJyxcbiAgICBsYW5ndWFnZTogJ0VuZ2xpc2gnLFxuICAgIGV4YW1wbGVXb3JkOiAnXCJzdW5cIicsXG4gICAgbmFtZTogJ1ZvaWNlbGVzcyBBbHZlb2xhciBGcmljYXRpdmUnLFxuICAgIGhpbnQ6ICdEcmFnIHRvbmd1ZSB0aXAgdXAgdG8gdGhlIEFsdmVvbGFyIFJpZGdlICh0b3AtZnJvbnQpLiBLZWVwIFZvY2FsIENvcmRzIE9GRi4nLFxuICAgIHRhcmdldDogeyB0b25ndWVYOiAwLjMwLCB0b25ndWVZOiAwLjkyLCB2b2ljZWQ6IGZhbHNlLCBuYXNhbDogZmFsc2UsIHJvdW5kZWQ6IGZhbHNlIH0sXG4gICAgdG9uZ3VlVG9sZXJhbmNlOiAwLjE2LFxuICAgIGludHJvQ29uY2VwdDogJ3ZvaWNpbmcnLFxuICAgIHR1dG9yaWFsUHJvbXB0OiAnU3RlcCAxOiBEcmFnIHRoZSBnbG93aW5nIHRvbmd1ZSBoYW5kbGUgdXAgdG8gdGhlIEFsdmVvbGFyIFJpZGdlIChhbWJlciByaW5nKSB0byBoaXNzIC9zLyEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlbl96JyxcbiAgICBpcGE6ICcvei8nLFxuICAgIGxhbmd1YWdlOiAnRW5nbGlzaCcsXG4gICAgZXhhbXBsZVdvcmQ6ICdcInpvb1wiJyxcbiAgICBuYW1lOiAnVm9pY2VkIEFsdmVvbGFyIEZyaWNhdGl2ZScsXG4gICAgaGludDogJ0tlZXAgeW91ciB0b25ndWUgYXQgdGhlIEFsdmVvbGFyIFJpZGdlLCBhbmQgZmxpcCBWb2NhbCBDb3JkcyBPTiB0byBidXp6IScsXG4gICAgdGFyZ2V0OiB7IHRvbmd1ZVg6IDAuMzAsIHRvbmd1ZVk6IDAuOTIsIHZvaWNlZDogdHJ1ZSwgbmFzYWw6IGZhbHNlLCByb3VuZGVkOiBmYWxzZSB9LFxuICAgIHRvbmd1ZVRvbGVyYW5jZTogMC4xNixcbiAgICB0dXRvcmlhbFByb21wdDogJ1N0ZXAgMjogS2VlcCB0aGUgdG9uZ3VlIHJpZ2h0IHdoZXJlIGl0IGlzXHUyMDE0dGFwIHRoZSBWb2NhbCBDb3JkcyBzd2l0Y2ggdG8gdHVybiAvcy8gaW50byAvei8hJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZW5faScsXG4gICAgaXBhOiAnL2kvJyxcbiAgICBsYW5ndWFnZTogJ0VuZ2xpc2gnLFxuICAgIGV4YW1wbGVXb3JkOiAnXCJzZWVcIicsXG4gICAgbmFtZTogJ0hpZ2ggRnJvbnQgVW5yb3VuZGVkIFZvd2VsJyxcbiAgICBoaW50OiAnU2xpZGUgdG9uZ3VlIEhpZ2ggJiBGcm9udCAoanVzdCBiZWxvdyB0aGUgcm9vZiksIFZvaWNlZCBPTiwgTGlwcyBTcHJlYWQuJyxcbiAgICB0YXJnZXQ6IHsgdG9uZ3VlWDogMC4yNCwgdG9uZ3VlWTogMC43Miwgdm9pY2VkOiB0cnVlLCBuYXNhbDogZmFsc2UsIHJvdW5kZWQ6IGZhbHNlIH0sXG4gICAgdG9uZ3VlVG9sZXJhbmNlOiAwLjE3LFxuICAgIGludHJvQ29uY2VwdDogJ2Zvcm1hbnRzJyxcbiAgICB0dXRvcmlhbFByb21wdDogJ0xvd2VyIHRoZSB0b25ndWUgc2xpZ2h0bHkgZnJvbSB0aGUgcm9vZiBpbnRvIHRoZSBIaWdoIEZyb250IHpvbmUgdG8gcmVzb25hdGUgYSBjbGVhciAvaS8gdm93ZWwuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnamFfYScsXG4gICAgaXBhOiAnL2EvJyxcbiAgICBsYW5ndWFnZTogJ0phcGFuZXNlJyxcbiAgICBleGFtcGxlV29yZDogJ1wiYWthXCIgKHJlZCknLFxuICAgIG5hbWU6ICdPcGVuIENlbnRyYWwgVm93ZWwnLFxuICAgIGhpbnQ6ICdEcm9wIHRvbmd1ZSBMb3cgJiBDZW50cmFsIHRvIG9wZW4gdGhlIG1vdXRoIHdpZGUuIFZvaWNlZCBPTiwgT3JhbCwgU3ByZWFkLicsXG4gICAgdGFyZ2V0OiB7IHRvbmd1ZVg6IDAuNTAsIHRvbmd1ZVk6IDAuMTQsIHZvaWNlZDogdHJ1ZSwgbmFzYWw6IGZhbHNlLCByb3VuZGVkOiBmYWxzZSB9LFxuICAgIHRvbmd1ZVRvbGVyYW5jZTogMC4xOCxcbiAgfSxcbiAge1xuICAgIGlkOiAnZW5fdScsXG4gICAgaXBhOiAnL3UvJyxcbiAgICBsYW5ndWFnZTogJ0VuZ2xpc2gnLFxuICAgIGV4YW1wbGVXb3JkOiAnXCJtb29uXCInLFxuICAgIG5hbWU6ICdIaWdoIEJhY2sgUm91bmRlZCBWb3dlbCcsXG4gICAgaGludDogJ1B1bGwgdG9uZ3VlIEhpZ2ggJiBCYWNrLCBWb2ljZWQgT04sIGFuZCBzd2l0Y2ggTGlwcyB0byBSb3VuZGVkLicsXG4gICAgdGFyZ2V0OiB7IHRvbmd1ZVg6IDAuODAsIHRvbmd1ZVk6IDAuNzIsIHZvaWNlZDogdHJ1ZSwgbmFzYWw6IGZhbHNlLCByb3VuZGVkOiB0cnVlIH0sXG4gICAgdG9uZ3VlVG9sZXJhbmNlOiAwLjE3LFxuICAgIGludHJvQ29uY2VwdDogJ3JvdW5kaW5nJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZnJfeScsXG4gICAgaXBhOiAnL3kvJyxcbiAgICBsYW5ndWFnZTogJ0ZyZW5jaCcsXG4gICAgZXhhbXBsZVdvcmQ6ICdcImx1bmVcIiAobW9vbiknLFxuICAgIG5hbWU6ICdIaWdoIEZyb250IFJvdW5kZWQgVm93ZWwnLFxuICAgIGhpbnQ6ICdUb25ndWUgSGlnaCAmIEZyb250IGxpa2UgL2kvLCBidXQga2VlcCBMaXBzIFJvdW5kZWQgbGlrZSAvdS8hIFZvaWNlZCBPTi4nLFxuICAgIHRhcmdldDogeyB0b25ndWVYOiAwLjI0LCB0b25ndWVZOiAwLjcyLCB2b2ljZWQ6IHRydWUsIG5hc2FsOiBmYWxzZSwgcm91bmRlZDogdHJ1ZSB9LFxuICAgIHRvbmd1ZVRvbGVyYW5jZTogMC4xNyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZW5fbicsXG4gICAgaXBhOiAnL24vJyxcbiAgICBsYW5ndWFnZTogJ0VuZ2xpc2gnLFxuICAgIGV4YW1wbGVXb3JkOiAnXCJub1wiJyxcbiAgICBuYW1lOiAnVm9pY2VkIEFsdmVvbGFyIE5hc2FsJyxcbiAgICBoaW50OiAnUHJlc3MgdG9uZ3VlIHRvIHRoZSBBbHZlb2xhciBSaWRnZSwgVm9pY2VkIE9OLCBhbmQgbG93ZXIgdGhlIFZlbHVtIHRvIE5hc2FsIScsXG4gICAgdGFyZ2V0OiB7IHRvbmd1ZVg6IDAuMzAsIHRvbmd1ZVk6IDAuOTIsIHZvaWNlZDogdHJ1ZSwgbmFzYWw6IHRydWUsIHJvdW5kZWQ6IGZhbHNlIH0sXG4gICAgdG9uZ3VlVG9sZXJhbmNlOiAwLjE3LFxuICAgIGludHJvQ29uY2VwdDogJ25hc2FsaXphdGlvbicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ215X20nLFxuICAgIGlwYTogJy9tLycsXG4gICAgbGFuZ3VhZ2U6ICdCdXJtZXNlJyxcbiAgICBleGFtcGxlV29yZDogJ1wibWlcIiAoZmlyZSknLFxuICAgIG5hbWU6ICdWb2ljZWQgQmlsYWJpYWwgTmFzYWwnLFxuICAgIGhpbnQ6ICdDbG9zZSBhdCB0aGUgTGlwcyAoZmFyIGZyb250LXRvcCksIFZvaWNlZCBPTiwgVmVsdW0gc2V0IHRvIE5hc2FsLicsXG4gICAgdGFyZ2V0OiB7IHRvbmd1ZVg6IDAuMDgsIHRvbmd1ZVk6IDAuOTAsIHZvaWNlZDogdHJ1ZSwgbmFzYWw6IHRydWUsIHJvdW5kZWQ6IGZhbHNlIH0sXG4gICAgdG9uZ3VlVG9sZXJhbmNlOiAwLjE3LFxuICB9LFxuICB7XG4gICAgaWQ6ICdteV90aGV0YScsXG4gICAgaXBhOiAnL1x1MDNCOC8nLFxuICAgIGxhbmd1YWdlOiAnQnVybWVzZScsXG4gICAgZXhhbXBsZVdvcmQ6ICdcInRod2FcIiAoZ28pJyxcbiAgICBuYW1lOiAnVm9pY2VsZXNzIERlbnRhbCBGcmljYXRpdmUnLFxuICAgIGhpbnQ6ICdQbGFjZSB0b25ndWUgdGlwIGF0IHRoZSBmcm9udCBUZWV0aCwgQ29uc3RyaWN0ZWQgaGlnaCwgVm9jYWwgQ29yZHMgT0ZGLicsXG4gICAgdGFyZ2V0OiB7IHRvbmd1ZVg6IDAuMTYsIHRvbmd1ZVk6IDAuOTIsIHZvaWNlZDogZmFsc2UsIG5hc2FsOiBmYWxzZSwgcm91bmRlZDogZmFsc2UgfSxcbiAgICB0b25ndWVUb2xlcmFuY2U6IDAuMTUsXG4gICAgaW50cm9Db25jZXB0OiAncGxhY2UnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdqYV9waGknLFxuICAgIGlwYTogJy9cdTAyNzgvJyxcbiAgICBsYW5ndWFnZTogJ0phcGFuZXNlJyxcbiAgICBleGFtcGxlV29yZDogJ1wiZnVqaVwiIChNdC4gRnVqaSknLFxuICAgIG5hbWU6ICdWb2ljZWxlc3MgQmlsYWJpYWwgRnJpY2F0aXZlJyxcbiAgICBoaW50OiAnQ29uc3RyaWN0IHJpZ2h0IGF0IHRoZSBMaXBzIChmYXIgZnJvbnQpLCBWb2NhbCBDb3JkcyBPRkYsIGFuZCBMaXBzIFJvdW5kZWQuJyxcbiAgICB0YXJnZXQ6IHsgdG9uZ3VlWDogMC4wOCwgdG9uZ3VlWTogMC45MCwgdm9pY2VkOiBmYWxzZSwgbmFzYWw6IGZhbHNlLCByb3VuZGVkOiB0cnVlIH0sXG4gICAgdG9uZ3VlVG9sZXJhbmNlOiAwLjE2LFxuICB9LFxuICB7XG4gICAgaWQ6ICdlbl9uZycsXG4gICAgaXBhOiAnL1x1MDE0Qi8nLFxuICAgIGxhbmd1YWdlOiAnRW5nbGlzaCcsXG4gICAgZXhhbXBsZVdvcmQ6ICdcInNpbmdcIicsXG4gICAgbmFtZTogJ1ZvaWNlZCBWZWxhciBOYXNhbCcsXG4gICAgaGludDogJ1JhaXNlIHRoZSBiYWNrIG9mIHRoZSB0b25ndWUgdG8gdGhlIFZlbHVtICh0b3AtYmFjayksIFZvaWNlZCBPTiwgVmVsdW0gTmFzYWwuJyxcbiAgICB0YXJnZXQ6IHsgdG9uZ3VlWDogMC44MiwgdG9uZ3VlWTogMC45Miwgdm9pY2VkOiB0cnVlLCBuYXNhbDogdHJ1ZSwgcm91bmRlZDogZmFsc2UgfSxcbiAgICB0b25ndWVUb2xlcmFuY2U6IDAuMTcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ215X25fdm9pY2VsZXNzJyxcbiAgICBpcGE6ICcvblx1MDMyNS8nLFxuICAgIGxhbmd1YWdlOiAnQnVybWVzZScsXG4gICAgZXhhbXBsZVdvcmQ6ICdcImhuYVwiIChub3NlKScsXG4gICAgbmFtZTogJ1ZvaWNlbGVzcyBBbHZlb2xhciBOYXNhbCcsXG4gICAgaGludDogJ1JhcmUgQnVybWVzZSBwaG9uZW1lISBBbHZlb2xhciBSaWRnZSArIFZlbHVtIE5hc2FsLCB3aXRoIFZvY2FsIENvcmRzIE9GRi4nLFxuICAgIHRhcmdldDogeyB0b25ndWVYOiAwLjMwLCB0b25ndWVZOiAwLjkyLCB2b2ljZWQ6IGZhbHNlLCBuYXNhbDogdHJ1ZSwgcm91bmRlZDogZmFsc2UgfSxcbiAgICB0b25ndWVUb2xlcmFuY2U6IDAuMTcsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZGVzY3JpYmVBcnRpY3VsYXRpb25ab25lKHRyYWN0OiBUcmFjdFN0YXRlKTogc3RyaW5nIHtcbiAgbGV0IHBsYWNlID0gJ0NlbnRyYWwnO1xuICBpZiAodHJhY3QudG9uZ3VlWCA8IDAuMTMpIHBsYWNlID0gJ0JpbGFiaWFsJztcbiAgZWxzZSBpZiAodHJhY3QudG9uZ3VlWCA8IDAuMjIpIHBsYWNlID0gJ0RlbnRhbCc7XG4gIGVsc2UgaWYgKHRyYWN0LnRvbmd1ZVggPCAwLjQyKSBwbGFjZSA9ICdBbHZlb2xhcic7XG4gIGVsc2UgaWYgKHRyYWN0LnRvbmd1ZVggPCAwLjY4KSBwbGFjZSA9ICdQYWxhdGFsJztcbiAgZWxzZSBwbGFjZSA9ICdWZWxhcic7XG5cbiAgbGV0IGhlaWdodCA9ICdNaWQnO1xuICBpZiAodHJhY3QudG9uZ3VlWSA8IDAuMzApIGhlaWdodCA9ICdPcGVuJztcbiAgZWxzZSBpZiAodHJhY3QudG9uZ3VlWSA8IDAuNTgpIGhlaWdodCA9ICdNaWQnO1xuICBlbHNlIGlmICh0cmFjdC50b25ndWVZIDwgMC44MikgaGVpZ2h0ID0gJ0Nsb3NlJztcbiAgZWxzZSBoZWlnaHQgPSB0cmFjdC5uYXNhbCA/ICdOYXNhbCBTdG9wJyA6ICdGcmljYXRpdmUnO1xuXG4gIHJldHVybiBgJHtwbGFjZX0gXHUwMEI3ICR7aGVpZ2h0fWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlQWNvdXN0aWNzKHRyYWN0OiBUcmFjdFN0YXRlKTogQWNvdXN0aWNzIHtcbiAgY29uc3QgeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHRyYWN0LnRvbmd1ZVgpKTtcbiAgY29uc3QgeSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHRyYWN0LnRvbmd1ZVkpKTtcblxuICAvLyBGb3JtYW50IEYxOiBsb3cgdG9uZ3VlICh5PTApIC0+IH44MDBIeiwgaGlnaCB0b25ndWUgKHk9MSkgLT4gfjI2MEh6XG4gIGxldCBmMSA9IDgwMCAtIHkgKiA1MzA7XG4gIC8vIEZvcm1hbnQgRjI6IGZyb250IHRvbmd1ZSAoeD0wKSAtPiB+MjQwMEh6LCBiYWNrIHRvbmd1ZSAoeD0xKSAtPiB+ODAwSHpcbiAgbGV0IGYyID0gMjQwMCAtIHggKiAxNjAwO1xuICAvLyBGb3JtYW50IEYzOiBmcm9udCAtPiB+MzA1MEh6LCBiYWNrIC0+IH4yMzUwSHpcbiAgbGV0IGYzID0gMzA1MCAtIHggKiA3MDA7XG5cbiAgLy8gTGlwIHJvdW5kaW5nIGVsb25nYXRlcyB0aGUgdm9jYWwgdHJhY3QsIGxvd2VyaW5nIEYyICYgRjMgKGFuZCBzbGlnaHRseSBGMSlcbiAgaWYgKHRyYWN0LnJvdW5kZWQpIHtcbiAgICBmMSAqPSAwLjkyO1xuICAgIGYyICo9IDAuNzY7XG4gICAgZjMgKj0gMC44NDtcbiAgfVxuXG4gIC8vIE5hc2FsaXphdGlvbiBwdWxscyBGMSB0b3dhcmQgbmFzYWwgbXVybXVyICh+MjYwSHopIGFuZCBkYW1wZW5zIG9yYWwgRjJcbiAgaWYgKHRyYWN0Lm5hc2FsKSB7XG4gICAgZjEgPSBmMSAqIDAuMzUgKyAyNjAgKiAwLjY1O1xuICAgIGYyID0gZjIgKiAwLjcyICsgMTA1MCAqIDAuMjg7XG4gIH1cblxuICBjb25zdCBjb25zdHJpY3RlZCA9IE1hdGgubWF4KDAsICh5IC0gMC43NikgLyAwLjI0KTtcbiAgY29uc3QgZnJpY2F0aXZlR2FpbiA9IHRyYWN0Lm5hc2FsXG4gICAgPyAodHJhY3Qudm9pY2VkID8gMC4wNCA6IDAuNDIgKiAoMC40ICsgMC42ICogY29uc3RyaWN0ZWQpKVxuICAgIDogY29uc3RyaWN0ZWQgKiAodHJhY3Qudm9pY2VkID8gMC41NSA6IDAuOTIpO1xuXG4gIC8vIFBsYWNlLWRlcGVuZGVudCBmcmljYXRpdmUgbm9pc2UgYmFuZCBjZW50ZXIgZnJlcXVlbmN5XG4gIGxldCBmcmljYXRpdmVGcmVxID0gMzIwMDtcbiAgaWYgKHggPCAwLjEzKSBmcmljYXRpdmVGcmVxID0gdHJhY3Qucm91bmRlZCA/IDE1MDAgOiAxOTAwOyAvLyBCaWxhYmlhbCAvXHUwMjc4L1xuICBlbHNlIGlmICh4IDwgMC4yMikgZnJpY2F0aXZlRnJlcSA9IDUxMDA7IC8vIERlbnRhbCAvXHUwM0I4L1xuICBlbHNlIGlmICh4IDwgMC40NCkgZnJpY2F0aXZlRnJlcSA9IDYyMDA7IC8vIEFsdmVvbGFyIC9zLywgL3ovXG4gIGVsc2UgaWYgKHggPCAwLjY4KSBmcmljYXRpdmVGcmVxID0gMjkwMDsgLy8gUGFsYXRhbFxuICBlbHNlIGZyaWNhdGl2ZUZyZXEgPSAxNDUwOyAvLyBWZWxhclxuXG4gIGlmICh0cmFjdC5uYXNhbCAmJiAhdHJhY3Qudm9pY2VkKSB7XG4gICAgZnJpY2F0aXZlRnJlcSA9IDE4NTA7IC8vIEJyZWF0aHkgdm9pY2VsZXNzIG5hc2FsIGFpcmZsb3dcbiAgfVxuXG4gIGNvbnN0IHZvaWNpbmdHYWluID0gdHJhY3Qudm9pY2VkID8gKHRyYWN0Lm5hc2FsID8gMC44NSA6IDEuMCAtIGNvbnN0cmljdGVkICogMC4zMikgOiAwLjA7XG4gIGNvbnN0IG5hc2FsR2FpbiA9IHRyYWN0Lm5hc2FsID8gMC45IDogMC4wO1xuICBjb25zdCBmMCA9IHRyYWN0LnZvaWNlZCA/IDEzOCA6IDA7XG5cbiAgLy8gQ29tcHV0ZSAyNCBub3JtYWxpemVkIHNwZWN0cm9ncmFtIGVuZXJneSBiaW5zIGZyb20gMTUwIEh6IHRvIDcwMDAgSHogKGxvZy1pc2ggc2NhbGUpXG4gIGNvbnN0IHNwZWN0cnVtOiBudW1iZXJbXSA9IFtdO1xuICBjb25zdCBiaW5Db3VudCA9IDI0O1xuICBmb3IgKGxldCBpID0gMDsgaSA8IGJpbkNvdW50OyBpKyspIHtcbiAgICBjb25zdCB0ID0gaSAvIChiaW5Db3VudCAtIDEpO1xuICAgIGNvbnN0IGZyZXEgPSAxODAgKiBNYXRoLnBvdyg3MDAwIC8gMTgwLCB0KTtcbiAgICBsZXQgZW5lcmd5ID0gMC4wNDtcblxuICAgIGlmICh2b2ljaW5nR2FpbiA+IDAuMDEpIHtcbiAgICAgIGNvbnN0IHAxID0gTWF0aC5leHAoLU1hdGgucG93KChmcmVxIC0gZjEpIC8gKGYxICogMC4yOCksIDIpKTtcbiAgICAgIGNvbnN0IHAyID0gTWF0aC5leHAoLU1hdGgucG93KChmcmVxIC0gZjIpIC8gKGYyICogMC4yNCksIDIpKSAqICh0cmFjdC5uYXNhbCA/IDAuNTUgOiAwLjg4KTtcbiAgICAgIGNvbnN0IHAzID0gTWF0aC5leHAoLU1hdGgucG93KChmcmVxIC0gZjMpIC8gKGYzICogMC4yMiksIDIpKSAqICh0cmFjdC5uYXNhbCA/IDAuMzUgOiAwLjU1KTtcbiAgICAgIGVuZXJneSArPSB2b2ljaW5nR2FpbiAqIChwMSAqIDAuOTUgKyBwMiAqIDAuODIgKyBwMyAqIDAuNTIpO1xuICAgIH1cblxuICAgIGlmIChuYXNhbEdhaW4gPiAwLjAxICYmIHRyYWN0LnZvaWNlZCkge1xuICAgICAgY29uc3QgcG4gPSBNYXRoLmV4cCgtTWF0aC5wb3coKGZyZXEgLSAyNjApIC8gMTEwLCAyKSk7XG4gICAgICBlbmVyZ3kgKz0gbmFzYWxHYWluICogcG4gKiAwLjU1O1xuICAgIH1cblxuICAgIGlmIChmcmljYXRpdmVHYWluID4gMC4wMSkge1xuICAgICAgY29uc3QgcGYgPSBNYXRoLmV4cCgtTWF0aC5wb3coKGZyZXEgLSBmcmljYXRpdmVGcmVxKSAvIChmcmljYXRpdmVGcmVxICogMC4zNCksIDIpKTtcbiAgICAgIGVuZXJneSArPSBmcmljYXRpdmVHYWluICogcGYgKiAwLjk1O1xuICAgIH1cblxuICAgIHNwZWN0cnVtLnB1c2goTWF0aC5taW4oMSwgZW5lcmd5KSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGYwLFxuICAgIGYxOiBNYXRoLnJvdW5kKGYxKSxcbiAgICBmMjogTWF0aC5yb3VuZChmMiksXG4gICAgZjM6IE1hdGgucm91bmQoZjMpLFxuICAgIGZyaWNhdGl2ZUZyZXE6IE1hdGgucm91bmQoZnJpY2F0aXZlRnJlcSksXG4gICAgZnJpY2F0aXZlR2FpbixcbiAgICB2b2ljaW5nR2FpbixcbiAgICBuYXNhbEdhaW4sXG4gICAgc3BlY3RydW0sXG4gIH07XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgTWF0Y2hFdmFsdWF0aW9uIHtcbiAgcGVyY2VudDogbnVtYmVyO1xuICBpc01hdGNoZWQ6IGJvb2xlYW47XG4gIHRvbmd1ZURpc3Q6IG51bWJlcjtcbiAgd3JvbmdTd2l0Y2hlczogQXJyYXk8J3ZvaWNlZCcgfCAnbmFzYWwnIHwgJ3JvdW5kZWQnPjtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlTWF0Y2goY3VycmVudDogVHJhY3RTdGF0ZSwgdGFyZ2V0OiBQaG9uZW1lVGFyZ2V0KTogTWF0Y2hFdmFsdWF0aW9uIHtcbiAgY29uc3QgZHggPSBjdXJyZW50LnRvbmd1ZVggLSB0YXJnZXQudGFyZ2V0LnRvbmd1ZVg7XG4gIGNvbnN0IGR5ID0gY3VycmVudC50b25ndWVZIC0gdGFyZ2V0LnRhcmdldC50b25ndWVZO1xuICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuXG4gIGNvbnN0IHdyb25nU3dpdGNoZXM6IEFycmF5PCd2b2ljZWQnIHwgJ25hc2FsJyB8ICdyb3VuZGVkJz4gPSBbXTtcbiAgaWYgKGN1cnJlbnQudm9pY2VkICE9PSB0YXJnZXQudGFyZ2V0LnZvaWNlZCkgd3JvbmdTd2l0Y2hlcy5wdXNoKCd2b2ljZWQnKTtcbiAgaWYgKGN1cnJlbnQubmFzYWwgIT09IHRhcmdldC50YXJnZXQubmFzYWwpIHdyb25nU3dpdGNoZXMucHVzaCgnbmFzYWwnKTtcbiAgaWYgKGN1cnJlbnQucm91bmRlZCAhPT0gdGFyZ2V0LnRhcmdldC5yb3VuZGVkKSB3cm9uZ1N3aXRjaGVzLnB1c2goJ3JvdW5kZWQnKTtcblxuICAvLyBUb25ndWUgY29udHJpYnV0ZXMgNTUlIG9mIHRoZSB2aXN1YWwgbWF0Y2ggbWV0ZXIsIGVhY2ggc3dpdGNoIGNvbnRyaWJ1dGVzIDE1JVxuICBjb25zdCB0b25ndWVTY29yZSA9IE1hdGgubWF4KDAsIDEgLSBkaXN0IC8gKHRhcmdldC50b25ndWVUb2xlcmFuY2UgKiAzLjEpKTtcbiAgY29uc3Qgc3dpdGNoU2NvcmUgPSAoMyAtIHdyb25nU3dpdGNoZXMubGVuZ3RoKSAvIDM7XG4gIGNvbnN0IHBlcmNlbnQgPSBNYXRoLnJvdW5kKCh0b25ndWVTY29yZSAqIDAuNTUgKyBzd2l0Y2hTY29yZSAqIDAuNDUpICogMTAwKTtcblxuICBjb25zdCBpc01hdGNoZWQgPSBkaXN0IDw9IHRhcmdldC50b25ndWVUb2xlcmFuY2UgJiYgd3JvbmdTd2l0Y2hlcy5sZW5ndGggPT09IDA7XG4gIHJldHVybiB7XG4gICAgcGVyY2VudDogaXNNYXRjaGVkID8gTWF0aC5tYXgoOTIsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgxMDAgLSAoZGlzdCAvIHRhcmdldC50b25ndWVUb2xlcmFuY2UpICogOCkpKSA6IE1hdGgubWluKDg5LCBwZXJjZW50KSxcbiAgICBpc01hdGNoZWQsXG4gICAgdG9uZ3VlRGlzdDogZGlzdCxcbiAgICB3cm9uZ1N3aXRjaGVzLFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNvbXB1dGVBY291c3RpY3MgfSBmcm9tICcuL3Bob25lbWVzJztcbmltcG9ydCB0eXBlIHsgQWNvdXN0aWNzLCBQaG9uZW1lVGFyZ2V0LCBUcmFjdFN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBBaXJmbG93UGFydGljbGUge1xuICB0OiBudW1iZXI7IC8vIDAuLjEgcHJvZ3Jlc3MgZnJvbSBsdW5ncyB0byBleGl0XG4gIHNwZWVkOiBudW1iZXI7XG4gIG9mZnNldDogbnVtYmVyO1xuICBicmFuY2g6ICdvcmFsJyB8ICduYXNhbCc7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBUcmFjdFZpZXdwb3J0IHtcbiAgc2NhbGU6IG51bWJlcjtcbiAgb2Zmc2V0WDogbnVtYmVyO1xuICBvZmZzZXRZOiBudW1iZXI7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xufVxuXG4vLyBBbmF0b21pY2FsIGNvb3JkaW5hdGUgYm94OiA4MDAgeCA2NDAgdmlydHVhbCBzcGFjZVxuY29uc3QgVklSVF9XID0gODAwO1xuY29uc3QgVklSVF9IID0gNjQwO1xuXG4vLyBJbnRlcmFjdGl2ZSB0b25ndWUgZHJhZyBib3VuZHMgaW5zaWRlIHRoZSB2aXJ0dWFsIG9yYWwgY2F2aXR5XG5jb25zdCBPUkFMX1hfTUlOID0gMjE1OyAvLyBGcm9udCAoQmlsYWJpYWwvTGlwcylcbmNvbnN0IE9SQUxfWF9NQVggPSA0NzU7IC8vIEJhY2sgKFZlbGFyL1BoYXJ5bngpXG5jb25zdCBPUkFMX1lfVE9QID0gMjYyOyAvLyBDb25zdHJpY3RlZC9IaWdoIChSb29mIG9mIG1vdXRoKVxuY29uc3QgT1JBTF9ZX0JPVCA9IDQzMjsgLy8gT3Blbi9Mb3cgKEJvdHRvbSBvZiBqYXcpXG5cbmV4cG9ydCBjbGFzcyBMYWJSZW5kZXJlciB7XG4gIHByaXZhdGUgdHJhY3RDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHRyYWN0Q3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgc2NvcGVDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHNjb3BlQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG5cbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IEFpcmZsb3dQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgdHJhY3RWaWV3OiBUcmFjdFZpZXdwb3J0ID0geyBzY2FsZTogMSwgb2Zmc2V0WDogMCwgb2Zmc2V0WTogMCwgd2lkdGg6IDgwMCwgaGVpZ2h0OiA2NDAgfTtcblxuICAvLyBTbW9vdGggYW5pbWF0ZWQgdmlzdWFsIHN0YXRlXG4gIHByaXZhdGUgdmlzVmVsdW0gPSAwOyAvLyAwID0gb3JhbCAocmFpc2VkKSwgMSA9IG5hc2FsIChsb3dlcmVkKVxuICBwcml2YXRlIHZpc1JvdW5kZWQgPSAwOyAvLyAwID0gc3ByZWFkLCAxID0gcm91bmRlZFxuICBwcml2YXRlIHZpc1ZvaWNlZCA9IDA7IC8vIDAuLjFcbiAgcHJpdmF0ZSBsb2NrRmxhc2ggPSAwO1xuXG4gIGNvbnN0cnVjdG9yKHRyYWN0Q2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgc2NvcGVDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy50cmFjdENhbnZhcyA9IHRyYWN0Q2FudmFzO1xuICAgIHRoaXMuc2NvcGVDYW52YXMgPSBzY29wZUNhbnZhcztcbiAgICBjb25zdCB0Q3R4ID0gdHJhY3RDYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBjb25zdCBzQ3R4ID0gc2NvcGVDYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIXRDdHggfHwgIXNDdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHRzJyk7XG4gICAgfVxuICAgIHRoaXMudHJhY3RDdHggPSB0Q3R4O1xuICAgIHRoaXMuc2NvcGVDdHggPSBzQ3R4O1xuXG4gICAgLy8gU2VlZCBhaXJmbG93IHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNTI7IGkrKykge1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHQ6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHNwZWVkOiAwLjI2ICsgTWF0aC5yYW5kb20oKSAqIDAuMTYsXG4gICAgICAgIG9mZnNldDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTgsXG4gICAgICAgIGJyYW5jaDogaSAlIDMgPT09IDAgPyAnbmFzYWwnIDogJ29yYWwnLFxuICAgICAgICBzaXplOiAyLjIgKyBNYXRoLnJhbmRvbSgpICogMi4yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJMb2NrRmxhc2goKTogdm9pZCB7XG4gICAgdGhpcy5sb2NrRmxhc2ggPSAxLjA7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuXG4gICAgY29uc3QgdFJlY3QgPSB0aGlzLnRyYWN0Q2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHR3ID0gTWF0aC5tYXgoMTAwLCBNYXRoLmZsb29yKHRSZWN0LndpZHRoKSk7XG4gICAgY29uc3QgdGggPSBNYXRoLm1heCgxMDAsIE1hdGguZmxvb3IodFJlY3QuaGVpZ2h0KSk7XG4gICAgaWYgKHRoaXMudHJhY3RDYW52YXMud2lkdGggIT09IE1hdGguZmxvb3IodHcgKiBkcHIpIHx8IHRoaXMudHJhY3RDYW52YXMuaGVpZ2h0ICE9PSBNYXRoLmZsb29yKHRoICogZHByKSkge1xuICAgICAgdGhpcy50cmFjdENhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodHcgKiBkcHIpO1xuICAgICAgdGhpcy50cmFjdENhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKHRoICogZHByKTtcbiAgICB9XG4gICAgdGhpcy50cmFjdEN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuXG4gICAgY29uc3QgcGFkWCA9IDE2O1xuICAgIGNvbnN0IHBhZFkgPSAxNjtcbiAgICBjb25zdCBzY2FsZSA9IE1hdGgubWluKCh0dyAtIHBhZFggKiAyKSAvIFZJUlRfVywgKHRoIC0gcGFkWSAqIDIpIC8gVklSVF9IKTtcbiAgICB0aGlzLnRyYWN0VmlldyA9IHtcbiAgICAgIHNjYWxlLFxuICAgICAgb2Zmc2V0WDogKHR3IC0gVklSVF9XICogc2NhbGUpICogMC41LFxuICAgICAgb2Zmc2V0WTogKHRoIC0gVklSVF9IICogc2NhbGUpICogMC41LFxuICAgICAgd2lkdGg6IHR3LFxuICAgICAgaGVpZ2h0OiB0aCxcbiAgICB9O1xuXG4gICAgY29uc3Qgc1JlY3QgPSB0aGlzLnNjb3BlQ2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHN3ID0gTWF0aC5tYXgoMTAwLCBNYXRoLmZsb29yKHNSZWN0LndpZHRoKSk7XG4gICAgY29uc3Qgc2ggPSBNYXRoLm1heCg4MCwgTWF0aC5mbG9vcihzUmVjdC5oZWlnaHQpKTtcbiAgICBpZiAodGhpcy5zY29wZUNhbnZhcy53aWR0aCAhPT0gTWF0aC5mbG9vcihzdyAqIGRwcikgfHwgdGhpcy5zY29wZUNhbnZhcy5oZWlnaHQgIT09IE1hdGguZmxvb3Ioc2ggKiBkcHIpKSB7XG4gICAgICB0aGlzLnNjb3BlQ2FudmFzLndpZHRoID0gTWF0aC5mbG9vcihzdyAqIGRwcik7XG4gICAgICB0aGlzLnNjb3BlQ2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3Ioc2ggKiBkcHIpO1xuICAgIH1cbiAgICB0aGlzLnNjb3BlQ3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gIH1cblxuICBwdWJsaWMgbm9ybWFsaXplZFRvVmlydHVhbCh0eDogbnVtYmVyLCB0eTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogT1JBTF9YX01JTiArIHR4ICogKE9SQUxfWF9NQVggLSBPUkFMX1hfTUlOKSxcbiAgICAgIHk6IE9SQUxfWV9CT1QgLSB0eSAqIChPUkFMX1lfQk9UIC0gT1JBTF9ZX1RPUCksXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBjYW52YXNQb2ludFRvTm9ybWFsaXplZChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IHsgdG9uZ3VlWDogbnVtYmVyOyB0b25ndWVZOiBudW1iZXIgfSB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMudHJhY3RDYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgcHggPSBjbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgIGNvbnN0IHB5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGNvbnN0IHZ4ID0gKHB4IC0gdGhpcy50cmFjdFZpZXcub2Zmc2V0WCkgLyB0aGlzLnRyYWN0Vmlldy5zY2FsZTtcbiAgICBjb25zdCB2eSA9IChweSAtIHRoaXMudHJhY3RWaWV3Lm9mZnNldFkpIC8gdGhpcy50cmFjdFZpZXcuc2NhbGU7XG5cbiAgICBjb25zdCB0b25ndWVYID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKHZ4IC0gT1JBTF9YX01JTikgLyAoT1JBTF9YX01BWCAtIE9SQUxfWF9NSU4pKSk7XG4gICAgY29uc3QgdG9uZ3VlWSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIChPUkFMX1lfQk9UIC0gdnkpIC8gKE9SQUxfWV9CT1QgLSBPUkFMX1lfVE9QKSkpO1xuICAgIHJldHVybiB7IHRvbmd1ZVgsIHRvbmd1ZVkgfTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoZHQ6IG51bWJlciwgdHJhY3Q6IFRyYWN0U3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCByYXRlID0gTWF0aC5taW4oMSwgZHQgKiAxMSk7XG4gICAgdGhpcy52aXNWZWx1bSArPSAoKHRyYWN0Lm5hc2FsID8gMSA6IDApIC0gdGhpcy52aXNWZWx1bSkgKiByYXRlO1xuICAgIHRoaXMudmlzUm91bmRlZCArPSAoKHRyYWN0LnJvdW5kZWQgPyAxIDogMCkgLSB0aGlzLnZpc1JvdW5kZWQpICogcmF0ZTtcbiAgICB0aGlzLnZpc1ZvaWNlZCArPSAoKHRyYWN0LnZvaWNlZCA/IDEgOiAwKSAtIHRoaXMudmlzVm9pY2VkKSAqIHJhdGU7XG4gICAgaWYgKHRoaXMubG9ja0ZsYXNoID4gMCkge1xuICAgICAgdGhpcy5sb2NrRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLmxvY2tGbGFzaCAtIGR0ICogMi4yKTtcbiAgICB9XG5cbiAgICBjb25zdCBmbG93Qm9vc3QgPSB0cmFjdC52b2ljZWQgPyAxLjI1IDogMC45NTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIHAudCArPSBwLnNwZWVkICogZmxvd0Jvb3N0ICogZHQ7XG4gICAgICBpZiAocC50ID49IDEpIHtcbiAgICAgICAgcC50IC09IDE7XG4gICAgICAgIHAuYnJhbmNoID0gdHJhY3QubmFzYWwgPyAoTWF0aC5yYW5kb20oKSA8IDAuNjUgPyAnbmFzYWwnIDogJ29yYWwnKSA6ICdvcmFsJztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyVHJhY3QoXG4gICAgdGltZTogbnVtYmVyLFxuICAgIHRyYWN0OiBUcmFjdFN0YXRlLFxuICAgIHRhcmdldDogUGhvbmVtZVRhcmdldCxcbiAgICBob2xkUHJvZ3Jlc3M6IG51bWJlcixcbiAgICBzaG93R3VpZGU6IGJvb2xlYW4sXG4gICAgYW1iZXJDdWVBbHBoYTogbnVtYmVyLFxuICAgIGlzRHJhZ2dpbmc6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy50cmFjdEN0eDtcbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQsIHNjYWxlLCBvZmZzZXRYLCBvZmZzZXRZIH0gPSB0aGlzLnRyYWN0VmlldztcblxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgd2lkdGgsIGhlaWdodCk7XG5cbiAgICAvLyBTdWJ0bGUgc2NpZW50aWZpYyBibHVlcHJpbnQgZ3JpZFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjA2KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgZ3JpZFN0ZXAgPSAzMjtcbiAgICBmb3IgKGxldCBneCA9IChvZmZzZXRYICUgZ3JpZFN0ZXApOyBneCA8IHdpZHRoOyBneCArPSBncmlkU3RlcCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhneCwgMCk7XG4gICAgICBjdHgubGluZVRvKGd4LCBoZWlnaHQpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBmb3IgKGxldCBneSA9IChvZmZzZXRZICUgZ3JpZFN0ZXApOyBneSA8IGhlaWdodDsgZ3kgKz0gZ3JpZFN0ZXApIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgZ3kpO1xuICAgICAgY3R4LmxpbmVUbyh3aWR0aCwgZ3kpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKG9mZnNldFgsIG9mZnNldFkpO1xuICAgIGN0eC5zY2FsZShzY2FsZSwgc2NhbGUpO1xuXG4gICAgLy8gMS4gT3V0ZXIgSGVhZCAmIE5lY2sgU2lsaG91ZXR0ZSAoZmFjaW5nIGxlZnQpXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCBoZWFkR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgxNTAsIDQwLCA2NjAsIDYwMCk7XG4gICAgaGVhZEdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMTcyNTQwJyk7XG4gICAgaGVhZEdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMGQxNjI5Jyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGhlYWRHcmFkO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTk3LCAyNTUsIDAuNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIC8vIENyb3duICYgZm9yZWhlYWRcbiAgICBjdHgubW92ZVRvKDQ3MCwgNTApO1xuICAgIGN0eC5iZXppZXJDdXJ2ZVRvKDY0MCwgNTAsIDcxMCwgMTc1LCA2OTUsIDM0NSk7XG4gICAgLy8gQmFjayBvZiBza3VsbCAmIG5lY2tcbiAgICBjdHguYmV6aWVyQ3VydmVUbyg2ODUsIDQzNSwgNjQ1LCA1MDAsIDY0MCwgNjEwKTtcbiAgICAvLyBOZWNrIGJhc2VcbiAgICBjdHgubGluZVRvKDQyMCwgNjEwKTtcbiAgICAvLyBUaHJvYXQgZnJvbnQgJiBBZGFtJ3MgYXBwbGVcbiAgICBjdHguYmV6aWVyQ3VydmVUbyg0MjAsIDU0MCwgNDEwLCA1MDAsIDM5MCwgNDc1KTtcbiAgICAvLyBDaGluICYgamF3bGluZVxuICAgIGN0eC5iZXppZXJDdXJ2ZVRvKDMyMCwgNDg1LCAyMjUsIDQ4MCwgMTk1LCA0NDApO1xuICAgIC8vIExvd2VyIGxpcCBvdXRlclxuICAgIGNvbnN0IGxpcFByb3RydWRlID0gdGhpcy52aXNSb3VuZGVkICogMjQ7XG4gICAgY3R4LmJlemllckN1cnZlVG8oMTg1LCA0MTUsIDE5OCAtIGxpcFByb3RydWRlLCAzODUsIDE4NCAtIGxpcFByb3RydWRlLCAzNjgpO1xuICAgIC8vIE1vdXRoIG9wZW5pbmcgbm90Y2hcbiAgICBjdHgubGluZVRvKDIwNSwgMzU1KTtcbiAgICAvLyBVcHBlciBsaXAgb3V0ZXJcbiAgICBjdHgubGluZVRvKDE4MiAtIGxpcFByb3RydWRlLCAzMzIpO1xuICAgIGN0eC5iZXppZXJDdXJ2ZVRvKDE5MiAtIGxpcFByb3RydWRlLCAzMTAsIDE5OCwgMjkwLCAxOTAsIDI3Nik7XG4gICAgLy8gTm9zZSBicmlkZ2UgJiB0aXBcbiAgICBjdHgubGluZVRvKDE0OCwgMjYwKTtcbiAgICBjdHguYmV6aWVyQ3VydmVUbygxMzIsIDI0OCwgMTM4LCAyMjIsIDE2NSwgMTk4KTtcbiAgICBjdHguYmV6aWVyQ3VydmVUbygxOTAsIDE3NCwgMjAwLCAxMzUsIDIxMiwgMTA4KTtcbiAgICAvLyBGb3JlaGVhZCB0byBjcm93blxuICAgIGN0eC5iZXppZXJDdXJ2ZVRvKDI0MCwgNjIsIDM0NSwgNDgsIDQ3MCwgNTApO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gMi4gRGFyayBJbnRlcmlvciBBaXJ3YXkgQ2F2aXRpZXMgKE5hc2FsLCBPcmFsLCBQaGFyeW54LCBUcmFjaGVhKVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDcwYzE3JztcbiAgICAvLyBOYXNhbCBjYXZpdHlcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygxOTYsIDI1MCk7XG4gICAgY3R4LmJlemllckN1cnZlVG8oMjM1LCAxNjUsIDQyMCwgMTMwLCA1MjAsIDE4NSk7XG4gICAgY3R4LmJlemllckN1cnZlVG8oNTY4LCAyMTUsIDU4MCwgMjkwLCA1NzgsIDM2MCk7XG4gICAgLy8gUGhhcnlueCBkb3duIHRvIHRyYWNoZWFcbiAgICBjdHgubGluZVRvKDU2NSwgNjEwKTtcbiAgICBjdHgubGluZVRvKDQ3NiwgNjEwKTtcbiAgICBjdHgubGluZVRvKDQ4MiwgNDU1KTtcbiAgICAvLyBPcmFsIGNhdml0eSBmbG9vclxuICAgIGN0eC5iZXppZXJDdXJ2ZVRvKDQyMCwgNDYyLCAyNjAsIDQ1NSwgMjAyLCAzODIpO1xuICAgIGN0eC5saW5lVG8oMjAyLCAzMjIpO1xuICAgIC8vIEhhcmQgcGFsYXRlIHJvb2ZcbiAgICBjdHguYmV6aWVyQ3VydmVUbygyNjUsIDI1OCwgMzg1LCAyNDAsIDQ2NSwgMjUyKTtcbiAgICBjdHguYmV6aWVyQ3VydmVUbyg0OTUsIDI1OCwgNTE1LCAyNzUsIDUxOCwgMjk4KTtcbiAgICAvLyBDb25uZWN0IGFyb3VuZCB2ZWx1bSBiYWNrIGludG8gbmFzYWwgZmxvb3JcbiAgICBjdHguYmV6aWVyQ3VydmVUbyg0ODAsIDIyOCwgMzEwLCAyMjIsIDE5NiwgMjUwKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIE5hc2FsIHJlc29uYW5jZSBnbG93IHdoZW4gdmVsdW0gaXMgb3BlblxuICAgIGlmICh0aGlzLnZpc1ZlbHVtID4gMC4wNSkge1xuICAgICAgY29uc3QgbmFzYWxHbG93ID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDM3MCwgMjAwLCAxNSwgMzcwLCAyMDAsIDE3NSk7XG4gICAgICBuYXNhbEdsb3cuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDUyLCAyMTEsIDE1MywgJHswLjI2ICogdGhpcy52aXNWZWx1bX0pYCk7XG4gICAgICBuYXNhbEdsb3cuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDUyLCAyMTEsIDE1MywgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBuYXNhbEdsb3c7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgzNzUsIDIwMCwgMTY1LCA2MCwgLTAuMDgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAzLiBIYXJkIFBhbGF0ZSAmIEFsdmVvbGFyIFJpZGdlIFRpc3N1ZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjM2IyNDM2JztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2Y0NzJiNic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMjEyLCAyNTYpO1xuICAgIGN0eC5iZXppZXJDdXJ2ZVRvKDI2MCwgMjI0LCAzODAsIDIxNiwgNDYyLCAyMzIpO1xuICAgIGN0eC5saW5lVG8oNDU4LCAyNTIpO1xuICAgIGN0eC5iZXppZXJDdXJ2ZVRvKDM3OCwgMjQwLCAyOTUsIDI0NiwgMjUyLCAyNzApO1xuICAgIC8vIEFsdmVvbGFyIHJpZGdlIGJ1bXBcbiAgICBjdHguYmV6aWVyQ3VydmVUbygyMzgsIDI3OCwgMjI2LCAyODIsIDIxOCwgMjk0KTtcbiAgICBjdHgubGluZVRvKDIwNiwgMjg2KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBVcHBlciAmIExvd2VyIFRlZXRoXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlZWY4JztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAvLyBVcHBlciB0b290aFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KDIwMiwgMjg0LCAxNSwgMjYsIDQpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIC8vIExvd2VyIHRvb3RoXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoMjA0LCAzODQsIDE0LCAyNCwgNCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDQuIEFuaW1hdGVkIFZlbHVtIChTb2Z0IFBhbGF0ZSBUcmFwZG9vcilcbiAgICAvLyBSYWlzZWQgKHZpc1ZlbHVtPTApOiBzZWFscyBhZ2FpbnN0IGJhY2sgcGhhcnluZ2VhbCB3YWxsICg1NjIsIDI1NilcbiAgICAvLyBMb3dlcmVkICh2aXNWZWx1bT0xKTogaGFuZ3MgZG93biAoNTE1LCAzMjYpIG9wZW5pbmcgbmFzYWwgcGFzc2FnZSFcbiAgICBjb25zdCB2ZWx1bVRpcFggPSA1NjIgLSB0aGlzLnZpc1ZlbHVtICogNDQ7XG4gICAgY29uc3QgdmVsdW1UaXBZID0gMjU0ICsgdGhpcy52aXNWZWx1bSAqIDcyO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHRoaXMudmlzVmVsdW0gPiAwLjUgPyAnIzJkZDRiZicgOiAnI2JlNGI3OCc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gdGhpcy52aXNWZWx1bSA+IDAuNSA/ICcjOTlmNmU0JyA6ICcjZmRhNGFmJztcbiAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDQ1OCwgMjMyKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyg1MTQsIDIzNCArIHRoaXMudmlzVmVsdW0gKiAyNiwgdmVsdW1UaXBYLCB2ZWx1bVRpcFkpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHZlbHVtVGlwWCAtIDE2LCB2ZWx1bVRpcFkgKyAxMiwgNDU2LCAyNTIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNS4gQW5pbWF0ZWQgTGlwcyAoUHVyc2luZy9Sb3VuZGluZylcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGxpcENvbG9yID0gdGhpcy52aXNSb3VuZGVkID4gMC41ID8gJyNmYjcxODUnIDogJyNlMTViN2InO1xuICAgIGN0eC5maWxsU3R5bGUgPSBsaXBDb2xvcjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZlY2RkMyc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICBjb25zdCB1cHBlckxpcFkgPSAzMTAgKyB0aGlzLnZpc1JvdW5kZWQgKiAxNDtcbiAgICBjb25zdCBsb3dlckxpcFkgPSAzODIgLSB0aGlzLnZpc1JvdW5kZWQgKiAxMjtcbiAgICBjb25zdCBsaXBYID0gMTg2IC0gdGhpcy52aXNSb3VuZGVkICogMjI7XG5cbiAgICAvLyBVcHBlciBsaXAgY3VzaGlvblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguZWxsaXBzZShsaXBYLCB1cHBlckxpcFksIDE2ICsgdGhpcy52aXNSb3VuZGVkICogNiwgMTEgKyB0aGlzLnZpc1JvdW5kZWQgKiAzLCAtMC4xNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTG93ZXIgbGlwIGN1c2hpb25cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmVsbGlwc2UobGlwWCArIDIsIGxvd2VyTGlwWSwgMTYgKyB0aGlzLnZpc1JvdW5kZWQgKiA2LCAxMSArIHRoaXMudmlzUm91bmRlZCAqIDMsIDAuMTUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNi4gQW5pbWF0ZWQgVm9jYWwgQ29yZHMgKExhcnlueCkgaW4gVGhyb2F0XG4gICAgY29uc3QgbGFyeW54WSA9IDUzMDtcbiAgICBjb25zdCBsYXJ5bnhYID0gNTIyO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgaWYgKHRoaXMudmlzVm9pY2VkID4gMC4wNSkge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRpbWUgKiAzNik7XG4gICAgICBjb25zdCBnbG93ID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGxhcnlueFgsIGxhcnlueFksIDQsIGxhcnlueFgsIGxhcnlueFksIDU0KTtcbiAgICAgIGdsb3cuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI1MSwgMTEzLCAxMzMsICR7MC42NSAqIHRoaXMudmlzVm9pY2VkICogcHVsc2V9KWApO1xuICAgICAgZ2xvdy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjUxLCAxMTMsIDEzMywgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBnbG93O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhsYXJ5bnhYLCBsYXJ5bnhZLCA1NCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IHRoZSB0d28gdm9jYWwgZm9sZHMgdmlicmF0aW5nIHdoZW4gdm9pY2VkXG4gICAgY29uc3QgdmliID0gdGhpcy52aXNWb2ljZWQgKiBNYXRoLnNpbih0aW1lICogNTIpICogNjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aGlzLnZpc1ZvaWNlZCA+IDAuNSA/ICcjZmRhNGFmJyA6ICcjNjQ3NDhiJztcbiAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgLy8gTGVmdCBmb2xkXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oNDgyLCBsYXJ5bnhZKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyg1MDIsIGxhcnlueFkgLSA1ICsgdmliLCA1MTQgKyB0aGlzLnZpc1ZvaWNlZCAqIDQsIGxhcnlueFkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICAvLyBSaWdodCBmb2xkXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oNTYyLCBsYXJ5bnhZKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyg1NDIsIGxhcnlueFkgLSA1IC0gdmliLCA1MzAgLSB0aGlzLnZpc1ZvaWNlZCAqIDQsIGxhcnlueFkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEV4cGFuZGluZyB2b2NhbCB3YXZlIHJpbmdzIHdoZW4gdm9pY2VkXG4gICAgaWYgKHRoaXMudmlzVm9pY2VkID4gMC4yKSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI7IGkrKykge1xuICAgICAgICBjb25zdCBwaGFzZSA9ICh0aW1lICogMi4yICsgaSAqIDAuNSkgJSAxO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNTEsIDExMywgMTMzLCAkeygxIC0gcGhhc2UpICogMC41NSAqIHRoaXMudmlzVm9pY2VkfSlgO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKGxhcnlueFgsIGxhcnlueFksIDEyICsgcGhhc2UgKiAzNiwgTWF0aC5QSSAqIDEuMTUsIE1hdGguUEkgKiAxLjg1KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNy4gSW50ZXJhY3RpdmUgTGl2aW5nIFRvbmd1ZSBCb2R5XG4gICAgY29uc3QgdFBvcyA9IHRoaXMubm9ybWFsaXplZFRvVmlydHVhbCh0cmFjdC50b25ndWVYLCB0cmFjdC50b25ndWVZKTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IHRvbmd1ZUdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQodFBvcy54LCB0UG9zLnksIDQ2MCwgNDgwKTtcbiAgICB0b25ndWVHcmFkLmFkZENvbG9yU3RvcCgwLCAnI2ZiNzE4NScpO1xuICAgIHRvbmd1ZUdyYWQuYWRkQ29sb3JTdG9wKDAuNTUsICcjZTExZDQ4Jyk7XG4gICAgdG9uZ3VlR3JhZC5hZGRDb2xvclN0b3AoMSwgJyM4ODEzMzcnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gdG9uZ3VlR3JhZDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZlY2RkMyc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAvLyBUb25ndWUgcm9vdCBhbmNob3JlZCBuZWFyIGxvd2VyIHBoYXJ5bnhcbiAgICBjdHgubW92ZVRvKDQ3NiwgNDg1KTtcbiAgICAvLyBCYWNrIG9mIHRvbmd1ZSByaXNpbmcgdG93YXJkIGNyZXN0XG4gICAgY3R4LmJlemllckN1cnZlVG8oNDkyLCA0MjAsIE1hdGgubWF4KHRQb3MueCArIDQ4LCAzOTApLCB0UG9zLnkgKyA4LCB0UG9zLngsIHRQb3MueSk7XG4gICAgLy8gRnJvbnQgYmxhZGUgLyB0aXAgb2YgdG9uZ3VlIGN1cnZpbmcgZG93biB0byBmbG9vciBiZWhpbmQgbG93ZXIgdGVldGhcbiAgICBjdHguYmV6aWVyQ3VydmVUbyhNYXRoLm1pbih0UG9zLnggLSA0MiwgMjM1KSwgdFBvcy55ICsgMjIsIDIxNCwgMzkyLCAyMjQsIDQyOCk7XG4gICAgLy8gRmxvb3Igb2YgbW91dGggYmFjayB0byByb290XG4gICAgY3R4LmJlemllckN1cnZlVG8oMjg1LCA0NTYsIDQwNSwgNDc2LCA0NzYsIDQ4NSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyA4LiBBbmltYXRlZCBBaXJmbG93IFBhcnRpY2xlc1xuICAgIHRoaXMucmVuZGVyQWlyZmxvd1BhcnRpY2xlcyhjdHgsIHRpbWUsIHRyYWN0LCB0UG9zKTtcblxuICAgIC8vIDkuIFRhcmdldCBBcnRpY3VsYXRpb24gWm9uZSBHdWlkZSAoc2hvd24gZHVyaW5nIHR1dG9yaWFsLCBoaW50IG1vZGUsIG9yIGFtYmVyIGN1ZSBwdWxzZSlcbiAgICBjb25zdCB0YXJnZXRQb3MgPSB0aGlzLm5vcm1hbGl6ZWRUb1ZpcnR1YWwodGFyZ2V0LnRhcmdldC50b25ndWVYLCB0YXJnZXQudGFyZ2V0LnRvbmd1ZVkpO1xuICAgIGNvbnN0IGd1aWRlQWxwaGEgPSBzaG93R3VpZGUgPyAwLjkgOiBhbWJlckN1ZUFscGhhICogMC43MjtcbiAgICBpZiAoZ3VpZGVBbHBoYSA+IDAuMDQpIHtcbiAgICAgIGNvbnN0IHRvbFJhZGl1cyA9IHRhcmdldC50b25ndWVUb2xlcmFuY2UgKiAoKE9SQUxfWF9NQVggLSBPUkFMX1hfTUlOICsgT1JBTF9ZX0JPVCAtIE9SQUxfWV9UT1ApICogMC41KTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIDAuMDggKiBNYXRoLnNpbih0aW1lICogNSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjUxLCAxOTEsIDM2LCAke2d1aWRlQWxwaGF9KWA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjUxLCAxOTEsIDM2LCAke2d1aWRlQWxwaGEgKiAwLjE0fSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNV0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh0YXJnZXRQb3MueCwgdGFyZ2V0UG9zLnksIHRvbFJhZGl1cyAqIHB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgLy8gU21hbGwgY3Jvc3NoYWlyIGRvdFxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1MSwgMTkxLCAzNiwgJHtndWlkZUFscGhhfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh0YXJnZXRQb3MueCwgdGFyZ2V0UG9zLnksIDQuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gMTAuIERyYWdnYWJsZSBUb25ndWUgQ29udHJvbCBIYW5kbGUgJiBQcmVjaXNpb24gTG9jay1JbiBSaW5nXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCBoYW5kbGVSID0gaXNEcmFnZ2luZyA/IDIwIDogMTc7XG4gICAgLy8gT3V0ZXIgcHVsc2UgcmluZ1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGhvbGRQcm9ncmVzcyA+IDAuMDJcbiAgICAgID8gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjg1KSdcbiAgICAgIDogJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjc1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh0UG9zLngsIHRQb3MueSwgaGFuZGxlUiArIDUgKyBNYXRoLnNpbih0aW1lICogNCkgKiAyLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUHJlY2lzaW9uIGxvY2staW4gcHJvZ3Jlc3MgYXJjXG4gICAgaWYgKGhvbGRQcm9ncmVzcyA+IDAuMDEpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzRkMzk5JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSA1O1xuICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhcbiAgICAgICAgdFBvcy54LFxuICAgICAgICB0UG9zLnksXG4gICAgICAgIGhhbmRsZVIgKyAxMSxcbiAgICAgICAgLU1hdGguUEkgLyAyLFxuICAgICAgICAtTWF0aC5QSSAvIDIgKyBob2xkUHJvZ3Jlc3MgKiBNYXRoLlBJICogMlxuICAgICAgKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBIYW5kbGUgY29yZVxuICAgIGN0eC5maWxsU3R5bGUgPSBob2xkUHJvZ3Jlc3MgPiAwLjA1ID8gJyMzNGQzOTknIDogJyMzOGJkZjgnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHRQb3MueCwgdFBvcy55LCBoYW5kbGVSICogMC41OCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gMTEuIExvY2stSW4gQ2VsZWJyYXRpb24gV2F2ZSBCdXJzdFxuICAgIGlmICh0aGlzLmxvY2tGbGFzaCA+IDAuMDEpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg1MiwgMjExLCAxNTMsICR7dGhpcy5sb2NrRmxhc2h9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmModFBvcy54LCB0UG9zLnksIDI0ICsgKDEgLSB0aGlzLmxvY2tGbGFzaCkgKiAxMTAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gMTIuIENyaXNwIEFuYXRvbWljYWwgTGFuZG1hcmtzIChoaWRlIHNlY29uZGFyeSBsYWJlbHMgb24gdmVyeSBjb21wYWN0IGNhbnZhc2VzKVxuICAgIGNvbnN0IHNob3dBbGxMYWJlbHMgPSB3aWR0aCA+IDM0MCAmJiBoZWlnaHQgPiAyODA7XG4gICAgdGhpcy5kcmF3TGFuZG1hcmtMYWJlbChjdHgsIDE4MCwgMzE1LCA5MiwgMzEwLCAnTElQUycsICdyaWdodCcpO1xuICAgIHRoaXMuZHJhd0xhbmRtYXJrTGFiZWwoY3R4LCAyMjQsIDI3NCwgMTQwLCAyMTAsICdBTFZFT0xBUicsICdyaWdodCcpO1xuICAgIHRoaXMuZHJhd0xhbmRtYXJrTGFiZWwoY3R4LCA0OTUsIDI1MCwgNjI4LCAxOTgsICdWRUxVTScsICdsZWZ0Jyk7XG4gICAgdGhpcy5kcmF3TGFuZG1hcmtMYWJlbChjdHgsIDUyNCwgNTMwLCA2MjgsIDUzMCwgJ1ZPQ0FMIENPUkRTJywgJ2xlZnQnKTtcbiAgICBpZiAoc2hvd0FsbExhYmVscykge1xuICAgICAgdGhpcy5kcmF3TGFuZG1hcmtMYWJlbChjdHgsIDM3MiwgMTgyLCA0MzUsIDEwOCwgJ05BU0FMIENBVklUWScsICdjZW50ZXInKTtcbiAgICAgIHRoaXMuZHJhd0xhbmRtYXJrTGFiZWwoY3R4LCAzMzAsIDIzNiwgMTUyLCAxNDgsICdIQVJEIFBBTEFURScsICdyaWdodCcpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFpcmZsb3dQYXJ0aWNsZXMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdGltZTogbnVtYmVyLFxuICAgIHRyYWN0OiBUcmFjdFN0YXRlLFxuICAgIHRQb3M6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfVxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGlzRnJpY2F0aXZlID0gdHJhY3QudG9uZ3VlWSA+IDAuNzggJiYgIXRyYWN0Lm5hc2FsO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBsZXQgeCA9IDUyMjtcbiAgICAgIGxldCB5ID0gNjA1O1xuXG4gICAgICBpZiAocC50IDwgMC40NSkge1xuICAgICAgICAvLyBSaXNpbmcgdXAgdHJhY2hlYSAmIHBoYXJ5bnhcbiAgICAgICAgY29uc3QgdSA9IHAudCAvIDAuNDU7XG4gICAgICAgIHggPSA1MjIgKyBwLm9mZnNldCAqIDAuNztcbiAgICAgICAgeSA9IDYwNSAtIHUgKiAyNzA7XG4gICAgICB9IGVsc2UgaWYgKHAuYnJhbmNoID09PSAnbmFzYWwnICYmIHRoaXMudmlzVmVsdW0gPiAwLjI1KSB7XG4gICAgICAgIC8vIFJvdXRpbmcgdXAgdGhyb3VnaCB2ZWx1bSBpbnRvIG5hc2FsIGNhdml0eSAmIG91dCBub3NlXG4gICAgICAgIGNvbnN0IHUgPSAocC50IC0gMC40NSkgLyAwLjU1O1xuICAgICAgICBjb25zdCBwMCA9IHsgeDogNTIyLCB5OiAzMzUgfTtcbiAgICAgICAgY29uc3QgcDEgPSB7IHg6IDQ4NSwgeTogMTg1IH07XG4gICAgICAgIGNvbnN0IHAyID0geyB4OiAyNjUsIHk6IDE4NSB9O1xuICAgICAgICBjb25zdCBwMyA9IHsgeDogMTM1LCB5OiAyNTggfTtcbiAgICAgICAgY29uc3QgaW52ID0gMSAtIHU7XG4gICAgICAgIHggPSBpbnYgKiBpbnYgKiBpbnYgKiBwMC54ICsgMyAqIGludiAqIGludiAqIHUgKiBwMS54ICsgMyAqIGludiAqIHUgKiB1ICogcDIueCArIHUgKiB1ICogdSAqIHAzLng7XG4gICAgICAgIHkgPSBpbnYgKiBpbnYgKiBpbnYgKiBwMC55ICsgMyAqIGludiAqIGludiAqIHUgKiBwMS55ICsgMyAqIGludiAqIHUgKiB1ICogcDIueSArIHUgKiB1ICogdSAqIHAzLnkgKyBwLm9mZnNldCAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFJvdXRpbmcgdGhyb3VnaCBvcmFsIGNoYW5uZWwgb3ZlciB0aGUgdG9uZ3VlICYgb3V0IGxpcHNcbiAgICAgICAgY29uc3QgdSA9IChwLnQgLSAwLjQ1KSAvIDAuNTU7XG4gICAgICAgIGNvbnN0IGdhcFkgPSBNYXRoLm1pbih0UG9zLnkgLSAxNiwgMzMwKTtcbiAgICAgICAgY29uc3QgcDAgPSB7IHg6IDUyMiwgeTogMzM1IH07XG4gICAgICAgIGNvbnN0IHAxID0geyB4OiBNYXRoLm1heCh0UG9zLnggKyA0MCwgMzkwKSwgeTogTWF0aC5tYXgoMjU4LCBnYXBZKSB9O1xuICAgICAgICBjb25zdCBwMiA9IHsgeDogTWF0aC5taW4odFBvcy54IC0gMjUsIDI3MCksIHk6IE1hdGgubWF4KDI2NCwgZ2FwWSkgfTtcbiAgICAgICAgY29uc3QgcDMgPSB7IHg6IDEzMCAtIHRoaXMudmlzUm91bmRlZCAqIDIyLCB5OiAzNDYgKyBwLm9mZnNldCAqIDAuNCB9O1xuICAgICAgICBjb25zdCBpbnYgPSAxIC0gdTtcbiAgICAgICAgeCA9IGludiAqIGludiAqIGludiAqIHAwLnggKyAzICogaW52ICogaW52ICogdSAqIHAxLnggKyAzICogaW52ICogdSAqIHUgKiBwMi54ICsgdSAqIHUgKiB1ICogcDMueDtcbiAgICAgICAgeSA9IGludiAqIGludiAqIGludiAqIHAwLnkgKyAzICogaW52ICogaW52ICogdSAqIHAxLnkgKyAzICogaW52ICogdSAqIHUgKiBwMi55ICsgdSAqIHUgKiB1ICogcDMueTtcblxuICAgICAgICBpZiAoaXNGcmljYXRpdmUgJiYgdSA+IDAuMzUpIHtcbiAgICAgICAgICB5ICs9IE1hdGguc2luKHRpbWUgKiA0MCArIHAudCAqIDMwKSAqIDY7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLnNpbihwLnQgKiBNYXRoLlBJKSAqIDAuODU7XG4gICAgICBpZiAocC5icmFuY2ggPT09ICduYXNhbCcgJiYgdGhpcy52aXNWZWx1bSA+IDAuMjUpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDUyLCAyMTEsIDE1MywgJHthbHBoYX0pYDtcbiAgICAgIH0gZWxzZSBpZiAodHJhY3Qudm9pY2VkKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTEsIDExMywgMTMzLCAke2FscGhhfSlgO1xuICAgICAgfSBlbHNlIGlmIChpc0ZyaWNhdGl2ZSkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMTg2LCAyMzAsIDI1MywgJHthbHBoYX0pYDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSg1NiwgMTg5LCAyNDgsICR7YWxwaGF9KWA7XG4gICAgICB9XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgcC5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TGFuZG1hcmtMYWJlbChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBheDogbnVtYmVyLFxuICAgIGF5OiBudW1iZXIsXG4gICAgbHg6IG51bWJlcixcbiAgICBseTogbnVtYmVyLFxuICAgIHRleHQ6IHN0cmluZyxcbiAgICBhbGlnbjogJ2xlZnQnIHwgJ3JpZ2h0JyB8ICdjZW50ZXInXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxOTcsIDI1NSwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oYXgsIGF5KTtcbiAgICBjdHgubGluZVRvKGx4LCBseSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMzhiZGY4JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhheCwgYXksIDMuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHguZm9udCA9ICc3MDAgMTNweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9IGFsaWduO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjI2LCAyNDAsIDI1NSwgMC44OCknO1xuICAgIGNvbnN0IHR4ID0gYWxpZ24gPT09ICdsZWZ0JyA/IGx4ICsgNiA6IGFsaWduID09PSAncmlnaHQnID8gbHggLSA2IDogbHg7XG4gICAgY29uc3QgdHkgPSBhbGlnbiA9PT0gJ2NlbnRlcicgPyBseSAtIDEwIDogbHk7XG4gICAgY3R4LmZpbGxUZXh0KHRleHQsIHR4LCB0eSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJTY29wZShcbiAgICB0aW1lOiBudW1iZXIsXG4gICAgcGxheWVyVHJhY3Q6IFRyYWN0U3RhdGUsXG4gICAgdGFyZ2V0VHJhY3Q6IFRyYWN0U3RhdGUsXG4gICAgYW1iZXJDdWVBbHBoYTogbnVtYmVyLFxuICAgIGlzTWF0Y2hlZDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLnNjb3BlQ3R4O1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLnNjb3BlQ2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgxMDAsIHJlY3Qud2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCg4MCwgcmVjdC5oZWlnaHQpO1xuXG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGNvbnN0IHBsYXllckFjID0gY29tcHV0ZUFjb3VzdGljcyhwbGF5ZXJUcmFjdCk7XG4gICAgY29uc3QgdGFyZ2V0QWMgPSBjb21wdXRlQWNvdXN0aWNzKHRhcmdldFRyYWN0KTtcblxuICAgIC8vIExheW91dDogVG9wIDU0JSA9IFdhdmVmb3JtIE9zY2lsbG9zY29wZSwgQm90dG9tIDQ2JSA9IEZvcm1hbnQgU3BlY3Ryb2dyYW0gQmFyc1xuICAgIGNvbnN0IHNwbGl0WSA9IE1hdGguZmxvb3IoaCAqIDAuNTQpO1xuXG4gICAgLy8gR3JpZCBsaW5lc1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjEpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCBzcGxpdFkpO1xuICAgIGN0eC5saW5lVG8odywgc3BsaXRZKTtcbiAgICBjdHgubW92ZVRvKDAsIHNwbGl0WSAqIDAuNSk7XG4gICAgY3R4LmxpbmVUbyh3LCBzcGxpdFkgKiAwLjUpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gSGVscGVyIHRvIHN5bnRoZXNpemUgdmlzdWFsIHRpbWUtZG9tYWluIHdhdmVmb3JtIGZyb20gYWNvdXN0aWNzXG4gICAgY29uc3QgZHJhd1dhdmVmb3JtID0gKFxuICAgICAgYWM6IEFjb3VzdGljcyxcbiAgICAgIHN0cm9rZVN0eWxlOiBzdHJpbmcsXG4gICAgICBsaW5lV2lkdGg6IG51bWJlcixcbiAgICAgIGRhc2hlZDogYm9vbGVhbixcbiAgICAgIGdsb3dDb2xvcj86IHN0cmluZ1xuICAgICkgPT4ge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0cm9rZVN0eWxlO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGxpbmVXaWR0aDtcbiAgICAgIGlmIChkYXNoZWQpIGN0eC5zZXRMaW5lRGFzaChbNiwgNF0pO1xuICAgICAgaWYgKGdsb3dDb2xvcikge1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSBnbG93Q29sb3I7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IG1pZFkgPSBzcGxpdFkgKiAwLjUyO1xuICAgICAgY29uc3QgYW1wID0gc3BsaXRZICogMC4zNDtcbiAgICAgIGNvbnN0IHNhbXBsZXMgPSA5NjtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc2FtcGxlczsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHUgPSBpIC8gc2FtcGxlcztcbiAgICAgICAgY29uc3QgeCA9IDEwICsgdSAqICh3IC0gMjApO1xuICAgICAgICBjb25zdCBlbnYgPSBNYXRoLnNpbih1ICogTWF0aC5QSSk7IC8vIFdpbmRvd2VkIG9zY2lsbG9zY29wZSBlbnZlbG9wZVxuXG4gICAgICAgIGxldCB5VmFsID0gMDtcbiAgICAgICAgaWYgKGFjLnZvaWNpbmdHYWluID4gMC4wMSkge1xuICAgICAgICAgIGNvbnN0IHcxID0gTWF0aC5zaW4odSAqIE1hdGguUEkgKiAoYWMuZjEgLyA5NSkgKyB0aW1lICogOC41KSAqIDAuNTg7XG4gICAgICAgICAgY29uc3QgdzIgPSBNYXRoLnNpbih1ICogTWF0aC5QSSAqIChhYy5mMiAvIDE0NSkgKyB0aW1lICogMTMuMCkgKiAwLjMyO1xuICAgICAgICAgIGNvbnN0IHczID0gTWF0aC5zaW4odSAqIE1hdGguUEkgKiAoYWMuZjMgLyAyMTApICsgdGltZSAqIDE4LjApICogMC4xNDtcbiAgICAgICAgICB5VmFsICs9IGFjLnZvaWNpbmdHYWluICogKHcxICsgdzIgKyB3Myk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGFjLm5hc2FsR2FpbiA+IDAuMDEpIHtcbiAgICAgICAgICB5VmFsID0geVZhbCAqIDAuNzIgKyBNYXRoLnNpbih1ICogTWF0aC5QSSAqIDMuNSArIHRpbWUgKiA2LjUpICogMC40MiAqIGFjLm5hc2FsR2FpbjtcbiAgICAgICAgfVxuICAgICAgICBpZiAoYWMuZnJpY2F0aXZlR2FpbiA+IDAuMDEpIHtcbiAgICAgICAgICAvLyBEZXRlcm1pbmlzdGljIGhpZ2gtZnJlcXVlbmN5IHR1cmJ1bGVuY2Ugd2F2ZVxuICAgICAgICAgIGNvbnN0IHR1cmIgPVxuICAgICAgICAgICAgTWF0aC5zaW4odSAqIDk1ICsgdGltZSAqIDMxKSAqIDAuNSArXG4gICAgICAgICAgICBNYXRoLnNpbih1ICogMTczIC0gdGltZSAqIDQ3KSAqIDAuMzUgK1xuICAgICAgICAgICAgTWF0aC5jb3ModSAqIDI0MSArIHRpbWUgKiAyMykgKiAwLjI1O1xuICAgICAgICAgIHlWYWwgKz0gYWMuZnJpY2F0aXZlR2FpbiAqIHR1cmIgKiAwLjY1O1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgeSA9IG1pZFkgKyB5VmFsICogYW1wICogZW52O1xuICAgICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9O1xuXG4gICAgLy8gRHJhdyBUYXJnZXQgV2F2ZSBzaWxob3VldHRlIChzb2Z0bHkgZmxhc2hlcyBhbWJlciB3aGVuIGFtYmVyQ3VlQWxwaGEgPiAwKVxuICAgIGNvbnN0IGFtYmVyUHVsc2UgPSBhbWJlckN1ZUFscGhhICogKDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4odGltZSAqIDUuMikpO1xuICAgIGNvbnN0IHRhcmdldFN0cm9rZSA9XG4gICAgICBhbWJlclB1bHNlID4gMC4wOFxuICAgICAgICA/IGByZ2JhKDI1MSwgMTkxLCAzNiwgJHswLjU1ICsgYW1iZXJQdWxzZSAqIDAuNDV9KWBcbiAgICAgICAgOiAncmdiYSgxNDgsIDE3MiwgMTk5LCAwLjU1KSc7XG4gICAgY29uc3QgdGFyZ2V0R2xvdyA9IGFtYmVyUHVsc2UgPiAwLjA4ID8gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjY1KScgOiB1bmRlZmluZWQ7XG4gICAgZHJhd1dhdmVmb3JtKHRhcmdldEFjLCB0YXJnZXRTdHJva2UsIGFtYmVyUHVsc2UgPiAwLjA4ID8gMi42IDogMi4wLCB0cnVlLCB0YXJnZXRHbG93KTtcblxuICAgIC8vIERyYXcgUGxheWVyIExpdmUgV2F2ZVxuICAgIGNvbnN0IHBsYXllckNvbG9yID0gaXNNYXRjaGVkID8gJyMzNGQzOTknIDogJyMzOGJkZjgnO1xuICAgIGRyYXdXYXZlZm9ybShwbGF5ZXJBYywgcGxheWVyQ29sb3IsIDIuNSwgZmFsc2UsIHBsYXllckNvbG9yKTtcblxuICAgIC8vIEJvdHRvbSBIYWxmOiBGb3JtYW50IFNwZWN0cm9ncmFtIEJhcnMgKFBsYXllciBzb2xpZCB2cyBUYXJnZXQgb3V0bGluZSlcbiAgICBjb25zdCBzcGVjVG9wID0gc3BsaXRZICsgMTQ7XG4gICAgY29uc3Qgc3BlY0ggPSBNYXRoLm1heCgyNCwgaCAtIHNwZWNUb3AgLSAxNik7XG4gICAgY29uc3QgYmlucyA9IHBsYXllckFjLnNwZWN0cnVtLmxlbmd0aDtcbiAgICBjb25zdCBwYWRYID0gMTI7XG4gICAgY29uc3QgYmFyU2xvdCA9ICh3IC0gcGFkWCAqIDIpIC8gYmlucztcbiAgICBjb25zdCBiYXJXID0gTWF0aC5tYXgoMywgYmFyU2xvdCAtIDMpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBiaW5zOyBpKyspIHtcbiAgICAgIGNvbnN0IGJ4ID0gcGFkWCArIGkgKiBiYXJTbG90O1xuICAgICAgY29uc3QgcFZhbCA9IHBsYXllckFjLnNwZWN0cnVtW2ldO1xuICAgICAgY29uc3QgdFZhbCA9IHRhcmdldEFjLnNwZWN0cnVtW2ldO1xuXG4gICAgICBjb25zdCBwSCA9IE1hdGgubWF4KDIsIHBWYWwgKiBzcGVjSCk7XG4gICAgICBjb25zdCB0SCA9IE1hdGgubWF4KDIsIHRWYWwgKiBzcGVjSCk7XG5cbiAgICAgIC8vIFBsYXllciBiYXJcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc01hdGNoZWQgPyAncmdiYSg1MiwgMjExLCAxNTMsIDAuNzIpJyA6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC42OCknO1xuICAgICAgY3R4LmZpbGxSZWN0KGJ4LCBzcGVjVG9wICsgc3BlY0ggLSBwSCwgYmFyVywgcEgpO1xuXG4gICAgICAvLyBUYXJnZXQgY2FwIG1hcmtlclxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGFtYmVyUHVsc2UgPiAwLjA4ID8gJyNmYmJmMjQnIDogJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjc1KSc7XG4gICAgICBjdHguZmlsbFJlY3QoYnggLSAwLjUsIHNwZWNUb3AgKyBzcGVjSCAtIHRIIC0gMiwgYmFyVyArIDEsIDMpO1xuICAgIH1cblxuICAgIC8vIENvbXBhY3QgT3NjaWxsb3Njb3BlIEhlYWRlciBUZWxlbWV0cnlcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhY2M3JztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsVGV4dChgRjE6JHtwbGF5ZXJBYy5mMX1IeiAgRjI6JHtwbGF5ZXJBYy5mMn1IeiAgRjM6JHtwbGF5ZXJBYy5mM31IemAsIDEwLCA2KTtcblxuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC5maWxsU3R5bGUgPSBhbWJlclB1bHNlID4gMC4wOCA/ICcjZmJiZjI0JyA6ICcjOTRhY2M3JztcbiAgICBjdHguZmlsbFRleHQoYW1iZXJQdWxzZSA+IDAuMDggPyAnXHUyNUNGIEFESlVTVCBUTyBBTUJFUiBXQVZFJyA6ICdUQVJHRVQgLS0gIFlPVSBcdTIwMTQnLCB3IC0gMTAsIDYpO1xuXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNDgsIDE3MiwgMTk5LCAwLjcyKSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHguZmlsbFRleHQoJ0ZPUk1BTlQgU1BFQ1RSVU0gKDIwMEh6IFx1MjE5MiA3a0h6KScsIDEwLCBzcGxpdFkgKyAzKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHsgY29tcHV0ZUFjb3VzdGljcyB9IGZyb20gJy4vcGhvbmVtZXMnO1xuaW1wb3J0IHR5cGUgeyBUcmFjdFN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBWb2NhbFN5bnRoQXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgaW5pdGlhbGl6ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgLy8gTGl2ZSBjb250aW51b3VzIHZvY2FsIHRyYWN0IHZvaWNlIG5vZGVzXG4gIHByaXZhdGUgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBnbG90dGFsT3NjOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGdsb3R0YWxTdWJPc2M6IE9zY2lsbGF0b3JOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZ2xvdHRhbEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZjFGaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmMkZpbHRlcjogQmlxdWFkRmlsdGVyTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGYzRmlsdGVyOiBCaXF1YWRGaWx0ZXJOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbmFzYWxGaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBuYXNhbEdhaW5Ob2RlOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgbm9pc2VCdWZmZXI6IEF1ZGlvQnVmZmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbm9pc2VTb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGZyaWNGaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmcmljR2Fpbk5vZGU6IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBpc0xpdmVTb3VuZGluZyA9IGZhbHNlO1xuICBwcml2YXRlIGJ1cnN0VW50aWwgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjQsXG4gICAgICBzZnhWb2x1bWU6IDAuOCxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAndm9jYWxfdHJhY3Rfc3ludGhfbXV0ZWQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgdW5sb2NrQW5kU3RhcnRCZ20oKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgaWYgKCFjdHggfHwgIXRoaXMuYXVkaW8uc2Z4R2FpbikgcmV0dXJuO1xuXG4gICAgaWYgKCF0aGlzLmluaXRpYWxpemVkKSB7XG4gICAgICB0aGlzLnNldHVwTGl2ZVZvaWNlKGN0eCwgdGhpcy5hdWRpby5zZnhHYWluKTtcbiAgICAgIHRoaXMuaW5pdGlhbGl6ZWQgPSB0cnVlO1xuICAgIH1cblxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHsgbGFiX2FtYmllbnQ6ICdhc3NldHMvYXVkaW8vbGFiX2FtYmllbnQubXAzJyB9KTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdsYWJfYW1iaWVudCcsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjIyLCBmYWRlTXM6IDgwMCB9KTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmUgQkdNIGxvYWQgZXJyb3IgaW4gb2ZmbGluZS9oZWFkbGVzcyBjb250ZXh0c1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlTm9pc2VCdWZmZXIoY3R4OiBBdWRpb0NvbnRleHQpOiBBdWRpb0J1ZmZlciB7XG4gICAgY29uc3QgbGVuZ3RoID0gY3R4LnNhbXBsZVJhdGUgKiAyO1xuICAgIGNvbnN0IGJ1ZmZlciA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgbGVuZ3RoLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IGJ1ZmZlci5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBkYXRhW2ldID0gTWF0aC5yYW5kb20oKSAqIDIgLSAxO1xuICAgIH1cbiAgICByZXR1cm4gYnVmZmVyO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cExpdmVWb2ljZShjdHg6IEF1ZGlvQ29udGV4dCwgZGVzdGluYXRpb246IEF1ZGlvTm9kZSk6IHZvaWQge1xuICAgIHRoaXMubm9pc2VCdWZmZXIgPSB0aGlzLmNyZWF0ZU5vaXNlQnVmZmVyKGN0eCk7XG5cbiAgICB0aGlzLm1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHRoaXMubWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gMC4wMDAxO1xuICAgIHRoaXMubWFzdGVyR2Fpbi5jb25uZWN0KGRlc3RpbmF0aW9uKTtcblxuICAgIC8vIEdsb3R0YWwgc291cmNlICh2b2ljZWQgdm9jYWwgY29yZHMpXG4gICAgdGhpcy5nbG90dGFsT3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICB0aGlzLmdsb3R0YWxPc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgdGhpcy5nbG90dGFsT3NjLmZyZXF1ZW5jeS52YWx1ZSA9IDEzNjtcblxuICAgIHRoaXMuZ2xvdHRhbFN1Yk9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgdGhpcy5nbG90dGFsU3ViT3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIHRoaXMuZ2xvdHRhbFN1Yk9zYy5mcmVxdWVuY3kudmFsdWUgPSAxMzY7XG5cbiAgICAvLyBTdWJ0bGUgb3JnYW5pYyB2aWJyYXRvXG4gICAgY29uc3QgdmlicmF0byA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgdmlicmF0b0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHZpYnJhdG8uZnJlcXVlbmN5LnZhbHVlID0gNC42O1xuICAgIHZpYnJhdG9HYWluLmdhaW4udmFsdWUgPSAxLjY7XG4gICAgdmlicmF0by5jb25uZWN0KHZpYnJhdG9HYWluKTtcbiAgICB2aWJyYXRvR2Fpbi5jb25uZWN0KHRoaXMuZ2xvdHRhbE9zYy5mcmVxdWVuY3kpO1xuICAgIHZpYnJhdG9HYWluLmNvbm5lY3QodGhpcy5nbG90dGFsU3ViT3NjLmZyZXF1ZW5jeSk7XG4gICAgdmlicmF0by5zdGFydCgpO1xuXG4gICAgdGhpcy5nbG90dGFsR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgdGhpcy5nbG90dGFsR2Fpbi5nYWluLnZhbHVlID0gMC4wO1xuXG4gICAgLy8gR2VudGxlIGxvd3Bhc3MgdG8gc29mdGVuIGhhcnNoIHNhd3Rvb3RoIHVwcGVyIGhhcm1vbmljcyAoc3BlY3RyYWwgdGlsdCBvZiByZWFsIGdsb3R0aXMpXG4gICAgY29uc3QgZ2xvdHRhbFRpbHQgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZ2xvdHRhbFRpbHQudHlwZSA9ICdsb3dwYXNzJztcbiAgICBnbG90dGFsVGlsdC5mcmVxdWVuY3kudmFsdWUgPSAzNDAwO1xuXG4gICAgdGhpcy5nbG90dGFsT3NjLmNvbm5lY3QoZ2xvdHRhbFRpbHQpO1xuICAgIHRoaXMuZ2xvdHRhbFN1Yk9zYy5jb25uZWN0KGdsb3R0YWxUaWx0KTtcbiAgICBnbG90dGFsVGlsdC5jb25uZWN0KHRoaXMuZ2xvdHRhbEdhaW4pO1xuXG4gICAgLy8gUGFyYWxsZWwgZm9ybWFudCBmaWx0ZXJzXG4gICAgdGhpcy5mMUZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICB0aGlzLmYxRmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIHRoaXMuZjFGaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gNTAwO1xuICAgIHRoaXMuZjFGaWx0ZXIuUS52YWx1ZSA9IDUuMDtcblxuICAgIHRoaXMuZjJGaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgdGhpcy5mMkZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICB0aGlzLmYyRmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDE1MDA7XG4gICAgdGhpcy5mMkZpbHRlci5RLnZhbHVlID0gNi41O1xuXG4gICAgdGhpcy5mM0ZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICB0aGlzLmYzRmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIHRoaXMuZjNGaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gMjYwMDtcbiAgICB0aGlzLmYzRmlsdGVyLlEudmFsdWUgPSA4LjA7XG5cbiAgICBjb25zdCBmMUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGYxR2Fpbi5nYWluLnZhbHVlID0gMC45O1xuICAgIGNvbnN0IGYyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZjJHYWluLmdhaW4udmFsdWUgPSAwLjY1O1xuICAgIGNvbnN0IGYzR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZjNHYWluLmdhaW4udmFsdWUgPSAwLjM1O1xuXG4gICAgdGhpcy5nbG90dGFsR2Fpbi5jb25uZWN0KHRoaXMuZjFGaWx0ZXIpO1xuICAgIHRoaXMuZ2xvdHRhbEdhaW4uY29ubmVjdCh0aGlzLmYyRmlsdGVyKTtcbiAgICB0aGlzLmdsb3R0YWxHYWluLmNvbm5lY3QodGhpcy5mM0ZpbHRlcik7XG5cbiAgICB0aGlzLmYxRmlsdGVyLmNvbm5lY3QoZjFHYWluKS5jb25uZWN0KHRoaXMubWFzdGVyR2Fpbik7XG4gICAgdGhpcy5mMkZpbHRlci5jb25uZWN0KGYyR2FpbikuY29ubmVjdCh0aGlzLm1hc3RlckdhaW4pO1xuICAgIHRoaXMuZjNGaWx0ZXIuY29ubmVjdChmM0dhaW4pLmNvbm5lY3QodGhpcy5tYXN0ZXJHYWluKTtcblxuICAgIC8vIE5hc2FsIHJlc29uYW5jZSBjaGFtYmVyXG4gICAgdGhpcy5uYXNhbEZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICB0aGlzLm5hc2FsRmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIHRoaXMubmFzYWxGaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gMjYwO1xuICAgIHRoaXMubmFzYWxGaWx0ZXIuUS52YWx1ZSA9IDMuMjtcblxuICAgIHRoaXMubmFzYWxHYWluTm9kZSA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgdGhpcy5uYXNhbEdhaW5Ob2RlLmdhaW4udmFsdWUgPSAwLjA7XG5cbiAgICB0aGlzLmdsb3R0YWxHYWluLmNvbm5lY3QodGhpcy5uYXNhbEZpbHRlcik7XG4gICAgdGhpcy5uYXNhbEZpbHRlci5jb25uZWN0KHRoaXMubmFzYWxHYWluTm9kZSkuY29ubmVjdCh0aGlzLm1hc3RlckdhaW4pO1xuXG4gICAgLy8gRnJpY2F0aXZlIHR1cmJ1bGVuY2UgYnJhbmNoXG4gICAgdGhpcy5ub2lzZVNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICB0aGlzLm5vaXNlU291cmNlLmJ1ZmZlciA9IHRoaXMubm9pc2VCdWZmZXI7XG4gICAgdGhpcy5ub2lzZVNvdXJjZS5sb29wID0gdHJ1ZTtcblxuICAgIHRoaXMuZnJpY0ZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICB0aGlzLmZyaWNGaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgdGhpcy5mcmljRmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDU1MDA7XG4gICAgdGhpcy5mcmljRmlsdGVyLlEudmFsdWUgPSAzLjI7XG5cbiAgICB0aGlzLmZyaWNHYWluTm9kZSA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgdGhpcy5mcmljR2Fpbk5vZGUuZ2Fpbi52YWx1ZSA9IDAuMDtcblxuICAgIHRoaXMubm9pc2VTb3VyY2UuY29ubmVjdCh0aGlzLmZyaWNGaWx0ZXIpO1xuICAgIHRoaXMuZnJpY0ZpbHRlci5jb25uZWN0KHRoaXMuZnJpY0dhaW5Ob2RlKS5jb25uZWN0KHRoaXMubWFzdGVyR2Fpbik7XG5cbiAgICB0aGlzLmdsb3R0YWxPc2Muc3RhcnQoKTtcbiAgICB0aGlzLmdsb3R0YWxTdWJPc2Muc3RhcnQoKTtcbiAgICB0aGlzLm5vaXNlU291cmNlLnN0YXJ0KCk7XG4gIH1cblxuICBwdWJsaWMgc2V0TGl2ZUFjdGl2ZShhY3RpdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzTGl2ZVNvdW5kaW5nID0gYWN0aXZlO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJTaG9ydEJ1cnN0KGR1cmF0aW9uU2VjID0gMC40Mik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBpZiAoIWN0eCkgcmV0dXJuO1xuICAgIHRoaXMuYnVyc3RVbnRpbCA9IE1hdGgubWF4KHRoaXMuYnVyc3RVbnRpbCwgY3R4LmN1cnJlbnRUaW1lICsgZHVyYXRpb25TZWMpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUxpdmVUcmFjdCh0cmFjdDogVHJhY3RTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBpZiAoIWN0eCB8fCAhdGhpcy5pbml0aWFsaXplZCB8fCAhdGhpcy5tYXN0ZXJHYWluIHx8ICF0aGlzLmYxRmlsdGVyIHx8ICF0aGlzLmYyRmlsdGVyIHx8ICF0aGlzLmYzRmlsdGVyIHx8ICF0aGlzLmdsb3R0YWxHYWluIHx8ICF0aGlzLm5hc2FsR2Fpbk5vZGUgfHwgIXRoaXMuZnJpY0ZpbHRlciB8fCAhdGhpcy5mcmljR2Fpbk5vZGUpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgYWMgPSBjb21wdXRlQWNvdXN0aWNzKHRyYWN0KTtcblxuICAgIHRoaXMuZjFGaWx0ZXIuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZShhYy5mMSwgbm93LCAwLjAyNSk7XG4gICAgdGhpcy5mMkZpbHRlci5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKGFjLmYyLCBub3csIDAuMDI1KTtcbiAgICB0aGlzLmYzRmlsdGVyLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoYWMuZjMsIG5vdywgMC4wMjUpO1xuICAgIHRoaXMuZ2xvdHRhbEdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoYWMudm9pY2luZ0dhaW4gKiAwLjQ4LCBub3csIDAuMDIpO1xuICAgIHRoaXMubmFzYWxHYWluTm9kZS5nYWluLnNldFRhcmdldEF0VGltZShhYy5uYXNhbEdhaW4gKiAwLjU1LCBub3csIDAuMDI1KTtcbiAgICB0aGlzLmZyaWNGaWx0ZXIuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZShhYy5mcmljYXRpdmVGcmVxLCBub3csIDAuMDI1KTtcbiAgICB0aGlzLmZyaWNHYWluTm9kZS5nYWluLnNldFRhcmdldEF0VGltZShhYy5mcmljYXRpdmVHYWluICogMC4zNCwgbm93LCAwLjAyKTtcblxuICAgIGNvbnN0IHNob3VsZFBsYXkgPSB0aGlzLmlzTGl2ZVNvdW5kaW5nIHx8IG5vdyA8IHRoaXMuYnVyc3RVbnRpbDtcbiAgICB0aGlzLm1hc3RlckdhaW4uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoc2hvdWxkUGxheSA/IDAuNTggOiAwLjAwMDEsIG5vdywgc2hvdWxkUGxheSA/IDAuMDI1IDogMC4wNik7XG4gIH1cblxuICBwdWJsaWMgcGxheVRhcmdldFByZXZpZXcodHJhY3Q6IFRyYWN0U3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3QgZGVzdCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhZGVzdCkgcmV0dXJuO1xuICAgIGlmICghdGhpcy5ub2lzZUJ1ZmZlcikgdGhpcy5ub2lzZUJ1ZmZlciA9IHRoaXMuY3JlYXRlTm9pc2VCdWZmZXIoY3R4KTtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBkdXIgPSAwLjcyO1xuICAgIGNvbnN0IGFjID0gY29tcHV0ZUFjb3VzdGljcyh0cmFjdCk7XG5cbiAgICBjb25zdCBlbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGVudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuNTUsIG5vdyArIDAuMDYpO1xuICAgIGVudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuNTUsIG5vdyArIGR1ciAtIDAuMTQpO1xuICAgIGVudi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyBkdXIpO1xuICAgIGVudi5jb25uZWN0KGRlc3QpO1xuXG4gICAgaWYgKGFjLnZvaWNpbmdHYWluID4gMC4wMSkge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTQyLCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgxMzIsIG5vdyArIGR1cik7XG5cbiAgICAgIGNvbnN0IHRpbHQgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICB0aWx0LnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICB0aWx0LmZyZXF1ZW5jeS52YWx1ZSA9IDM0MDA7XG5cbiAgICAgIGNvbnN0IHZHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHZHYWluLmdhaW4udmFsdWUgPSBhYy52b2ljaW5nR2FpbiAqIDAuNTI7XG4gICAgICBvc2MuY29ubmVjdCh0aWx0KS5jb25uZWN0KHZHYWluKTtcblxuICAgICAgY29uc3QgZm9ybWFudHM6IEFycmF5PFtudW1iZXIsIG51bWJlciwgbnVtYmVyXT4gPSBbXG4gICAgICAgIFthYy5mMSwgNS4wLCAwLjldLFxuICAgICAgICBbYWMuZjIsIDYuNSwgMC42NV0sXG4gICAgICAgIFthYy5mMywgOC4wLCAwLjM1XSxcbiAgICAgIF07XG4gICAgICBmb3IgKGNvbnN0IFtmcmVxLCBxLCBnXSBvZiBmb3JtYW50cykge1xuICAgICAgICBjb25zdCBicCA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgICAgYnAudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgICAgIGJwLmZyZXF1ZW5jeS52YWx1ZSA9IGZyZXE7XG4gICAgICAgIGJwLlEudmFsdWUgPSBxO1xuICAgICAgICBjb25zdCBmZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIGZnLmdhaW4udmFsdWUgPSBnO1xuICAgICAgICB2R2Fpbi5jb25uZWN0KGJwKS5jb25uZWN0KGZnKS5jb25uZWN0KGVudik7XG4gICAgICB9XG5cbiAgICAgIGlmIChhYy5uYXNhbEdhaW4gPiAwLjAxKSB7XG4gICAgICAgIGNvbnN0IG5icCA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgICAgbmJwLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgICAgICBuYnAuZnJlcXVlbmN5LnZhbHVlID0gMjYwO1xuICAgICAgICBuYnAuUS52YWx1ZSA9IDMuMjtcbiAgICAgICAgY29uc3QgbmcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBuZy5nYWluLnZhbHVlID0gYWMubmFzYWxHYWluICogMC41NTtcbiAgICAgICAgdkdhaW4uY29ubmVjdChuYnApLmNvbm5lY3QobmcpLmNvbm5lY3QoZW52KTtcbiAgICAgIH1cblxuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyBkdXIgKyAwLjA0KTtcbiAgICB9XG5cbiAgICBpZiAoYWMuZnJpY2F0aXZlR2FpbiA+IDAuMDEpIHtcbiAgICAgIGNvbnN0IG5vaXNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgbm9pc2UuYnVmZmVyID0gdGhpcy5ub2lzZUJ1ZmZlcjtcbiAgICAgIGNvbnN0IGJwID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgYnAudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgICBicC5mcmVxdWVuY3kudmFsdWUgPSBhYy5mcmljYXRpdmVGcmVxO1xuICAgICAgYnAuUS52YWx1ZSA9IDMuMjtcbiAgICAgIGNvbnN0IG5nID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG5nLmdhaW4udmFsdWUgPSBhYy5mcmljYXRpdmVHYWluICogMC4zNjtcbiAgICAgIG5vaXNlLmNvbm5lY3QoYnApLmNvbm5lY3QobmcpLmNvbm5lY3QoZW52KTtcbiAgICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG4gICAgICBub2lzZS5zdG9wKG5vdyArIGR1ciArIDAuMDQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5VWlDbGljayhwaXRjaCA9IDY0MCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBkZXN0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFkZXN0KSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUocGl0Y2gsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKHBpdGNoICogMS4zNSwgbm93ICsgMC4wNDUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE0LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgMC4wNik7XG4gICAgb3NjLmNvbm5lY3QoZ2FpbikuY29ubmVjdChkZXN0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA3KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5TWF0Y2hDaGltZShzdHJlYWs6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBkZXN0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFkZXN0KSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGJhc2VOb3RlcyA9IHN0cmVhayA+PSAzID8gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV0gOiBbNDQwLCA1NTQuMzcsIDY1OS4yNV07XG4gICAgYmFzZU5vdGVzLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDY1O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xOCwgdCArIDAuMDE1KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgdCArIDAuMzYpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2FpbikuY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjM4KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7XG4gIENPTkNFUFRTLFxuICBkZXNjcmliZUFydGljdWxhdGlvblpvbmUsXG4gIGV2YWx1YXRlTWF0Y2gsXG4gIFBIT05FTUVTLFxufSBmcm9tICcuL3Bob25lbWVzJztcbmltcG9ydCB7IExhYlJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQgeyBWb2NhbFN5bnRoQXVkaW8gfSBmcm9tICcuL3N5bnRoJztcbmltcG9ydCB0eXBlIHtcbiAgQ29uY2VwdElkLFxuICBHYW1lUHVibGljU3RhdGUsXG4gIEdhbWVTYXZlRGF0YSxcbiAgU2NyZWVuTW9kZSxcbiAgVHJhY3RTdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogR2FtZVNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RTdHJlYWs6IDEsXG4gIGNvbXBsZXRlZElkczogW10sXG4gIHNlZW5Db25jZXB0czogW10sXG59O1xuXG5jb25zdCBIT0xEX0xPQ0tfU0VDT05EUyA9IDAuODU7XG5jb25zdCBBRFZBTkNFX0RFTEFZX1NFQ09ORFMgPSAwLjk1O1xuXG5jbGFzcyBWb2NhbFRyYWN0R2FtZSB7XG4gIHByaXZhdGUgcmVuZGVyZXI6IExhYlJlbmRlcmVyO1xuICBwcml2YXRlIHN5bnRoOiBWb2NhbFN5bnRoQXVkaW87XG5cbiAgLy8gR2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgc3RhZ2VJbmRleCA9IDA7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDE7XG4gIHByaXZhdGUgcHJlY2lzaW9uU3VtID0gMDtcbiAgcHJpdmF0ZSBtYXRjaGVkQ291bnQgPSAwO1xuICBwcml2YXRlIGhvbGRQcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgYWR2YW5jZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBzdGFnZUVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHNob3dHdWlkZSA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsRW5hYmxlZCA9IHRydWU7XG4gIHByaXZhdGUgY29uY2VwdE1vZGFsT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIHNlZW5Db25jZXB0cyA9IG5ldyBTZXQ8Q29uY2VwdElkPigpO1xuICBwcml2YXRlIGNvbXBsZXRlZElkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGhpZ2hTY29yZSA9IDA7XG5cbiAgcHJpdmF0ZSB0cmFjdDogVHJhY3RTdGF0ZSA9IHtcbiAgICB0b25ndWVYOiAwLjQ4LFxuICAgIHRvbmd1ZVk6IDAuNDUsXG4gICAgdm9pY2VkOiBmYWxzZSxcbiAgICBuYXNhbDogZmFsc2UsXG4gICAgcm91bmRlZDogZmFsc2UsXG4gIH07XG5cbiAgLy8gSW5wdXQgc3RhdGVcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nVG9uZ3VlID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlUG9pbnRlcklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob2xkU291bmRQcmVzc2VkID0gZmFsc2U7XG4gIHByaXZhdGUga2V5c0Rvd24gPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBwcmV2R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIC8vIERPTSBFbGVtZW50c1xuICBwcml2YXRlIHRyYWN0Q2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBzY29wZUNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgZWxTdGFnZVBpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU3RyZWFrOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE1hdGNoOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFpvbmVSZWFkb3V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRhcmdldElwYTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUYXJnZXRMYW5nOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFRhcmdldFdvcmQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVGFyZ2V0TmFtZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUYXJnZXRIaW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEFzc2lzdGFudEJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxBc3Npc3RhbnRUZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0blZvaWNpbmc6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsU3RhdGVWb2ljaW5nOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bk5hc2FsOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFN0YXRlTmFzYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuUm91bmRlZDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTdGF0ZVJvdW5kZWQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuU291bmQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQnRuSGludDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE1hdGNoVG9hc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVGl0bGVNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUaXRsZUhpZ2hTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb25jZXB0TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29uY2VwdEV5ZWJyb3c6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29uY2VwdFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbmNlcHRCb2R5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbmNlcHRUcnlJdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb21wbGV0ZU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFN1bVNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFN1bVN0cmVhazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTdW1QcmVjaXNpb246IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdG9hc3RUaW1lciA9IDA7XG4gIHByaXZhdGUgbGFzdFJhZlRpbWUgPSAwO1xuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSB1bnN1YnNjcmliZUF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnRyYWN0Q2FudmFzID0gdGhpcy5tdXN0R2V0PEhUTUxDYW52YXNFbGVtZW50PigndHJhY3QtY2FudmFzJyk7XG4gICAgdGhpcy5zY29wZUNhbnZhcyA9IHRoaXMubXVzdEdldDxIVE1MQ2FudmFzRWxlbWVudD4oJ3Njb3BlLWNhbnZhcycpO1xuICAgIHRoaXMuZWxTdGFnZVBpbGwgPSB0aGlzLm11c3RHZXQoJ3N0YWdlLXBpbGwnKTtcbiAgICB0aGlzLmVsU2NvcmUgPSB0aGlzLm11c3RHZXQoJ2h1ZC1zY29yZScpO1xuICAgIHRoaXMuZWxTdHJlYWsgPSB0aGlzLm11c3RHZXQoJ2h1ZC1zdHJlYWsnKTtcbiAgICB0aGlzLmVsTWF0Y2ggPSB0aGlzLm11c3RHZXQoJ2h1ZC1tYXRjaCcpO1xuICAgIHRoaXMuZWxab25lUmVhZG91dCA9IHRoaXMubXVzdEdldCgnem9uZS1yZWFkb3V0Jyk7XG4gICAgdGhpcy5lbFRhcmdldElwYSA9IHRoaXMubXVzdEdldCgndGFyZ2V0LWlwYScpO1xuICAgIHRoaXMuZWxUYXJnZXRMYW5nID0gdGhpcy5tdXN0R2V0KCd0YXJnZXQtbGFuZycpO1xuICAgIHRoaXMuZWxUYXJnZXRXb3JkID0gdGhpcy5tdXN0R2V0KCd0YXJnZXQtd29yZCcpO1xuICAgIHRoaXMuZWxUYXJnZXROYW1lID0gdGhpcy5tdXN0R2V0KCd0YXJnZXQtbmFtZScpO1xuICAgIHRoaXMuZWxUYXJnZXRIaW50ID0gdGhpcy5tdXN0R2V0KCd0YXJnZXQtaGludCcpO1xuICAgIHRoaXMuZWxBc3Npc3RhbnRCYW5uZXIgPSB0aGlzLm11c3RHZXQoJ2Fzc2lzdGFudC1iYW5uZXInKTtcbiAgICB0aGlzLmVsQXNzaXN0YW50VGV4dCA9IHRoaXMubXVzdEdldCgnYXNzaXN0YW50LXRleHQnKTtcbiAgICB0aGlzLmVsQnRuVm9pY2luZyA9IHRoaXMubXVzdEdldDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi12b2ljaW5nJyk7XG4gICAgdGhpcy5lbFN0YXRlVm9pY2luZyA9IHRoaXMubXVzdEdldCgnc3RhdGUtdm9pY2luZycpO1xuICAgIHRoaXMuZWxCdG5OYXNhbCA9IHRoaXMubXVzdEdldDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1uYXNhbCcpO1xuICAgIHRoaXMuZWxTdGF0ZU5hc2FsID0gdGhpcy5tdXN0R2V0KCdzdGF0ZS1uYXNhbCcpO1xuICAgIHRoaXMuZWxCdG5Sb3VuZGVkID0gdGhpcy5tdXN0R2V0PEhUTUxCdXR0b25FbGVtZW50PignYnRuLXJvdW5kZWQnKTtcbiAgICB0aGlzLmVsU3RhdGVSb3VuZGVkID0gdGhpcy5tdXN0R2V0KCdzdGF0ZS1yb3VuZGVkJyk7XG4gICAgdGhpcy5lbEJ0blNvdW5kID0gdGhpcy5tdXN0R2V0PEhUTUxCdXR0b25FbGVtZW50PignYnRuLXNvdW5kJyk7XG4gICAgdGhpcy5lbEJ0bkhpbnQgPSB0aGlzLm11c3RHZXQ8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4taGludCcpO1xuICAgIHRoaXMuZWxCdG5NdXRlID0gdGhpcy5tdXN0R2V0PEhUTUxCdXR0b25FbGVtZW50PignYnRuLW11dGUnKTtcbiAgICB0aGlzLmVsTWF0Y2hUb2FzdCA9IHRoaXMubXVzdEdldCgnbWF0Y2gtdG9hc3QnKTtcbiAgICB0aGlzLmVsVGl0bGVNb2RhbCA9IHRoaXMubXVzdEdldCgndGl0bGUtbW9kYWwnKTtcbiAgICB0aGlzLmVsVGl0bGVIaWdoU2NvcmUgPSB0aGlzLm11c3RHZXQoJ3RpdGxlLWhpZ2hzY29yZS1saW5lJyk7XG4gICAgdGhpcy5lbENvbmNlcHRNb2RhbCA9IHRoaXMubXVzdEdldCgnY29uY2VwdC1tb2RhbCcpO1xuICAgIHRoaXMuZWxDb25jZXB0RXllYnJvdyA9IHRoaXMubXVzdEdldCgnY29uY2VwdC1leWVicm93Jyk7XG4gICAgdGhpcy5lbENvbmNlcHRUaXRsZSA9IHRoaXMubXVzdEdldCgnY29uY2VwdC10aXRsZScpO1xuICAgIHRoaXMuZWxDb25jZXB0Qm9keSA9IHRoaXMubXVzdEdldCgnY29uY2VwdC1ib2R5Jyk7XG4gICAgdGhpcy5lbENvbmNlcHRUcnlJdCA9IHRoaXMubXVzdEdldCgnY29uY2VwdC10cnlpdCcpO1xuICAgIHRoaXMuZWxDb21wbGV0ZU1vZGFsID0gdGhpcy5tdXN0R2V0KCdjb21wbGV0ZS1tb2RhbCcpO1xuICAgIHRoaXMuZWxTdW1TY29yZSA9IHRoaXMubXVzdEdldCgnc3VtLXNjb3JlJyk7XG4gICAgdGhpcy5lbFN1bVN0cmVhayA9IHRoaXMubXVzdEdldCgnc3VtLXN0cmVhaycpO1xuICAgIHRoaXMuZWxTdW1QcmVjaXNpb24gPSB0aGlzLm11c3RHZXQoJ3N1bS1wcmVjaXNpb24nKTtcblxuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgTGFiUmVuZGVyZXIodGhpcy50cmFjdENhbnZhcywgdGhpcy5zY29wZUNhbnZhcyk7XG4gICAgdGhpcy5zeW50aCA9IG5ldyBWb2NhbFN5bnRoQXVkaW8oKTtcblxuICAgIHRoaXMuYXBwbHlEZXZpY2VBd2FyZUNvcHkoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuXG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMucmVuZGVyZXIucmVzaXplKCkpO1xuXG4gICAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIGZvbnRzIGJlZm9yZSBmaXJzdCBwYWludCwgdGhlbiBzdGFydCBsb29wXG4gICAgUHJvbWlzZS5yYWNlKFtcbiAgICAgIGRvY3VtZW50LmZvbnRzPy5yZWFkeSA/PyBQcm9taXNlLnJlc29sdmUoKSxcbiAgICAgIG5ldyBQcm9taXNlKChyKSA9PiBzZXRUaW1lb3V0KHIsIDMwMCkpLFxuICAgIF0pLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgICAgIHRoaXMubGFzdFJhZlRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKG5vdykgPT4gdGhpcy5sb29wKG5vdykpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBtdXN0R2V0PFQgZXh0ZW5kcyBIVE1MRWxlbWVudCA9IEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIHJlcXVpcmVkIERPTSBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBlbCBhcyBUO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseURldmljZUF3YXJlQ29weSgpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBpZiAoaXNDb2Fyc2UpIHtcbiAgICAgIHRoaXMuZWxCdG5Tb3VuZC50ZXh0Q29udGVudCA9ICdIb2xkIHRvIFZvaWNlIFRyYWN0JztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxHYW1lU2F2ZURhdGE+KCd2b2NhbF90cmFjdF9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChzYXZlZCAmJiB0eXBlb2Ygc2F2ZWQgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHNhdmVkLmhpZ2hTY29yZSkgPyBzYXZlZC5oaWdoU2NvcmUgOiAwO1xuICAgICAgICB0aGlzLmJlc3RTdHJlYWsgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuYmVzdFN0cmVhaykgJiYgc2F2ZWQuYmVzdFN0cmVhayA+PSAxID8gc2F2ZWQuYmVzdFN0cmVhayA6IDE7XG4gICAgICAgIGlmIChBcnJheS5pc0FycmF5KHNhdmVkLmNvbXBsZXRlZElkcykpIHtcbiAgICAgICAgICBzYXZlZC5jb21wbGV0ZWRJZHMuZm9yRWFjaCgoaWQpID0+IHRoaXMuY29tcGxldGVkSWRzLmFkZChpZCkpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChBcnJheS5pc0FycmF5KHNhdmVkLnNlZW5Db25jZXB0cykpIHtcbiAgICAgICAgICBzYXZlZC5zZWVuQ29uY2VwdHMuZm9yRWFjaCgoYykgPT4gdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGMpKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKHRoaXMuaGlnaFNjb3JlID4gMCkge1xuICAgICAgICB0aGlzLmVsVGl0bGVIaWdoU2NvcmUuc3R5bGUuZGlzcGxheSA9ICdibG9jayc7XG4gICAgICAgIHRoaXMuZWxUaXRsZUhpZ2hTY29yZS50ZXh0Q29udGVudCA9IGBCZXN0IExhYiBTY29yZTogJHt0aGlzLmhpZ2hTY29yZX0gXHUwMEI3IFBob25lbWVzIE1hc3RlcmVkOiAke3RoaXMuY29tcGxldGVkSWRzLnNpemV9IC8gJHtQSE9ORU1FUy5sZW5ndGh9YDtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBzdG9yYWdlIGVycm9ycyBpbiByZXN0cmljdGVkIHByZXZpZXdzXG4gICAgfVxuXG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAsIGtleTogJ3ZvY2FsX3RyYWN0X3NhdmUnIH1cbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVTbmFwc2hvdCgpOiBHYW1lU2F2ZURhdGEge1xuICAgIHJldHVybiB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICBjb21wbGV0ZWRJZHM6IEFycmF5LmZyb20odGhpcy5jb21wbGV0ZWRJZHMpLFxuICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5mcm9tKHRoaXMuc2VlbkNvbmNlcHRzKSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ3ZvY2FsX3RyYWN0X3NhdmUnLCB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIC8vIFRpdGxlIHNjcmVlbiBzdGFydCBidXR0b25zXG4gICAgdGhpcy5tdXN0R2V0KCdidG4tc3RhcnQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zdGFydEdhbWUoZmFsc2UpO1xuICAgIH0pO1xuICAgIHRoaXMubXVzdEdldCgnYnRuLWZyZWUtbW9kZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnN0YXJ0R2FtZSh0cnVlKTtcbiAgICB9KTtcblxuICAgIC8vIENvbmNlcHQgbW9kYWwgZGlzbWlzc1xuICAgIHRoaXMubXVzdEdldCgnYnRuLWNvbmNlcHQtb2snKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2xvc2VDb25jZXB0TW9kYWwoKTtcbiAgICB9KTtcblxuICAgIC8vIFJlcGxheSBidXR0b25cbiAgICB0aGlzLm11c3RHZXQoJ2J0bi1yZXBsYXknKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zdGFydEdhbWUoZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgLy8gTGFiIEd1aWRlIGJ1dHRvblxuICAgIHRoaXMubXVzdEdldCgnYnRuLWd1aWRlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB2b2lkIHRoaXMuc3ludGgudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3ludGgucGxheVVpQ2xpY2soNzAwKTtcbiAgICAgIGNvbnN0IGN1cnJlbnQgPSBQSE9ORU1FU1t0aGlzLnN0YWdlSW5kZXhdO1xuICAgICAgY29uc3QgY29uY2VwdElkOiBDb25jZXB0SWQgPSBjdXJyZW50LmludHJvQ29uY2VwdCA/PyAncGxhY2UnO1xuICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKGNvbmNlcHRJZCk7XG4gICAgfSk7XG5cbiAgICAvLyBNdXRlIHRvZ2dsZVxuICAgIHRoaXMuZWxCdG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdm9pZCB0aGlzLnN5bnRoLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuc3ludGgudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5lbEJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnU0ZYIE9uJztcbiAgICB9KTtcblxuICAgIC8vIFBsYXkgVGFyZ2V0IFBob25lbWUgYnV0dG9uXG4gICAgdGhpcy5tdXN0R2V0KCdidG4tcGxheS10YXJnZXQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHtcbiAgICAgIGF3YWl0IHRoaXMuc3ludGgudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3ludGgucGxheVRhcmdldFByZXZpZXcoUEhPTkVNRVNbdGhpcy5zdGFnZUluZGV4XS50YXJnZXQpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9nZ2xlIFN3aXRjaGVzXG4gICAgdGhpcy5lbEJ0blZvaWNpbmcuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7XG4gICAgICBhd2FpdCB0aGlzLnN5bnRoLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnRyYWN0LnZvaWNlZCA9ICF0aGlzLnRyYWN0LnZvaWNlZDtcbiAgICAgIHRoaXMuc3ludGgucGxheVVpQ2xpY2sodGhpcy50cmFjdC52b2ljZWQgPyA1ODAgOiA0MjApO1xuICAgICAgdGhpcy5zeW50aC50cmlnZ2VyU2hvcnRCdXJzdCgwLjQ1KTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuTmFzYWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7XG4gICAgICBhd2FpdCB0aGlzLnN5bnRoLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnRyYWN0Lm5hc2FsID0gIXRoaXMudHJhY3QubmFzYWw7XG4gICAgICB0aGlzLnN5bnRoLnBsYXlVaUNsaWNrKHRoaXMudHJhY3QubmFzYWwgPyA1MjAgOiA0NjApO1xuICAgICAgdGhpcy5zeW50aC50cmlnZ2VyU2hvcnRCdXJzdCgwLjQ1KTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuUm91bmRlZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgpID0+IHtcbiAgICAgIGF3YWl0IHRoaXMuc3ludGgudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudHJhY3Qucm91bmRlZCA9ICF0aGlzLnRyYWN0LnJvdW5kZWQ7XG4gICAgICB0aGlzLnN5bnRoLnBsYXlVaUNsaWNrKHRoaXMudHJhY3Qucm91bmRlZCA/IDYyMCA6IDQ4MCk7XG4gICAgICB0aGlzLnN5bnRoLnRyaWdnZXJTaG9ydEJ1cnN0KDAuNDUpO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9KTtcblxuICAgIC8vIEhvbGQgdG8gVm9pY2UgYnV0dG9uXG4gICAgY29uc3Qgc3RhcnRIb2xkU291bmQgPSBhc3luYyAoKSA9PiB7XG4gICAgICBhd2FpdCB0aGlzLnN5bnRoLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmhvbGRTb3VuZFByZXNzZWQgPSB0cnVlO1xuICAgICAgdGhpcy5lbEJ0blNvdW5kLmNsYXNzTGlzdC5hZGQoJ3NvdW5kaW5nJyk7XG4gICAgICB0aGlzLnN5bnRoLnNldExpdmVBY3RpdmUodHJ1ZSk7XG4gICAgfTtcbiAgICBjb25zdCBlbmRIb2xkU291bmQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmhvbGRTb3VuZFByZXNzZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuZWxCdG5Tb3VuZC5jbGFzc0xpc3QucmVtb3ZlKCdzb3VuZGluZycpO1xuICAgICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmdUb25ndWUpIHtcbiAgICAgICAgdGhpcy5zeW50aC5zZXRMaXZlQWN0aXZlKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9O1xuICAgIHRoaXMuZWxCdG5Tb3VuZC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB2b2lkIHN0YXJ0SG9sZFNvdW5kKCk7XG4gICAgfSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZEhvbGRTb3VuZCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmRIb2xkU291bmQpO1xuXG4gICAgLy8gU2hvdyBHdWlkZSB0b2dnbGVcbiAgICB0aGlzLmVsQnRuSGludC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2hvd0d1aWRlID0gIXRoaXMuc2hvd0d1aWRlO1xuICAgICAgdGhpcy5zeW50aC5wbGF5VWlDbGljayg3NDApO1xuICAgICAgdGhpcy5lbEJ0bkhpbnQudGV4dENvbnRlbnQgPSB0aGlzLnNob3dHdWlkZSA/ICdIaWRlIEd1aWRlJyA6ICdTaG93IEd1aWRlJztcbiAgICB9KTtcblxuICAgIC8vIERpcmVjdCBQb2ludGVyL1RvdWNoIERyYWdnaW5nIG9uIEN1dGF3YXkgQ2FudmFzXG4gICAgdGhpcy50cmFjdENhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIGFzeW5jIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNvbmNlcHRNb2RhbE9wZW4pIHJldHVybjtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGF3YWl0IHRoaXMuc3ludGgudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ1Rvbmd1ZSA9IHRydWU7XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJJZCA9IGUucG9pbnRlcklkO1xuICAgICAgdGhpcy50cmFjdENhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZT8uKGUucG9pbnRlcklkKTtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMucmVuZGVyZXIuY2FudmFzUG9pbnRUb05vcm1hbGl6ZWQoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgdGhpcy50cmFjdC50b25ndWVYID0gcG9zLnRvbmd1ZVg7XG4gICAgICB0aGlzLnRyYWN0LnRvbmd1ZVkgPSBwb3MudG9uZ3VlWTtcbiAgICAgIHRoaXMuc3ludGguc2V0TGl2ZUFjdGl2ZSh0cnVlKTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnRyYWN0Q2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0RyYWdnaW5nVG9uZ3VlIHx8IGUucG9pbnRlcklkICE9PSB0aGlzLmFjdGl2ZVBvaW50ZXJJZCkgcmV0dXJuO1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5yZW5kZXJlci5jYW52YXNQb2ludFRvTm9ybWFsaXplZChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICB0aGlzLnRyYWN0LnRvbmd1ZVggPSBwb3MudG9uZ3VlWDtcbiAgICAgIHRoaXMudHJhY3QudG9uZ3VlWSA9IHBvcy50b25ndWVZO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHJlbGVhc2VEcmFnID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKGUucG9pbnRlcklkICE9PSB0aGlzLmFjdGl2ZVBvaW50ZXJJZCkgcmV0dXJuO1xuICAgICAgdGhpcy5pc0RyYWdnaW5nVG9uZ3VlID0gZmFsc2U7XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJJZCA9IG51bGw7XG4gICAgICBpZiAoIXRoaXMuaG9sZFNvdW5kUHJlc3NlZCkge1xuICAgICAgICB0aGlzLnN5bnRoLnNldExpdmVBY3RpdmUoZmFsc2UpO1xuICAgICAgfVxuICAgIH07XG4gICAgdGhpcy50cmFjdENhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCByZWxlYXNlRHJhZyk7XG4gICAgdGhpcy50cmFjdENhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgcmVsZWFzZURyYWcpO1xuXG4gICAgLy8gS2V5Ym9hcmQgQ29udHJvbHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLmNvbmNlcHRNb2RhbE9wZW4gJiYgKGUuY29kZSA9PT0gJ0VudGVyJyB8fCBlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRXNjYXBlJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmNsb3NlQ29uY2VwdE1vZGFsKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ1NwYWNlJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB2b2lkIHRoaXMuc3RhcnRHYW1lKGZhbHNlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgdGhpcy5rZXlzRG93bi5hZGQoZS5jb2RlKTtcbiAgICAgIGlmIChlLmNvZGUgPT09ICdLZXlWJykge1xuICAgICAgICB2b2lkIHRoaXMuc3ludGgudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy50cmFjdC52b2ljZWQgPSAhdGhpcy50cmFjdC52b2ljZWQ7XG4gICAgICAgIHRoaXMuc3ludGgucGxheVVpQ2xpY2soNTgwKTtcbiAgICAgICAgdGhpcy5zeW50aC50cmlnZ2VyU2hvcnRCdXJzdCgwLjQ1KTtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5TicpIHtcbiAgICAgICAgdm9pZCB0aGlzLnN5bnRoLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMudHJhY3QubmFzYWwgPSAhdGhpcy50cmFjdC5uYXNhbDtcbiAgICAgICAgdGhpcy5zeW50aC5wbGF5VWlDbGljayg1MjApO1xuICAgICAgICB0aGlzLnN5bnRoLnRyaWdnZXJTaG9ydEJ1cnN0KDAuNDUpO1xuICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlSJykge1xuICAgICAgICB2b2lkIHRoaXMuc3ludGgudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy50cmFjdC5yb3VuZGVkID0gIXRoaXMudHJhY3Qucm91bmRlZDtcbiAgICAgICAgdGhpcy5zeW50aC5wbGF5VWlDbGljayg2MjApO1xuICAgICAgICB0aGlzLnN5bnRoLnRyaWdnZXJTaG9ydEJ1cnN0KDAuNDUpO1xuICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlUJykge1xuICAgICAgICB2b2lkIHRoaXMuc3ludGgudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zeW50aC5wbGF5VGFyZ2V0UHJldmlldyhQSE9ORU1FU1t0aGlzLnN0YWdlSW5kZXhdLnRhcmdldCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHZvaWQgdGhpcy5zeW50aC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmhvbGRTb3VuZFByZXNzZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmVsQnRuU291bmQuY2xhc3NMaXN0LmFkZCgnc291bmRpbmcnKTtcbiAgICAgICAgdGhpcy5zeW50aC5zZXRMaXZlQWN0aXZlKHRydWUpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleXVwJywgKGUpID0+IHtcbiAgICAgIHRoaXMua2V5c0Rvd24uZGVsZXRlKGUuY29kZSk7XG4gICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICAgIHRoaXMuaG9sZFNvdW5kUHJlc3NlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmVsQnRuU291bmQuY2xhc3NMaXN0LnJlbW92ZSgnc291bmRpbmcnKTtcbiAgICAgICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmdUb25ndWUpIHtcbiAgICAgICAgICB0aGlzLnN5bnRoLnNldExpdmVBY3RpdmUoZmFsc2UpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignYmVmb3JldW5sb2FkJywgKCkgPT4ge1xuICAgICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlPy4oKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBzdGFydEdhbWUoc2tpcFR1dG9yaWFsID0gZmFsc2UpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLnN5bnRoLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zeW50aC5wbGF5VWlDbGljayg3MjApO1xuXG4gICAgdGhpcy50dXRvcmlhbEVuYWJsZWQgPSAhc2tpcFR1dG9yaWFsO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhZ2VJbmRleCA9IDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMucHJlY2lzaW9uU3VtID0gMDtcbiAgICB0aGlzLm1hdGNoZWRDb3VudCA9IDA7XG4gICAgdGhpcy5ob2xkUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuYWR2YW5jZVRpbWVyID0gMDtcbiAgICB0aGlzLnN0YWdlRWxhcHNlZCA9IDA7XG4gICAgdGhpcy5zaG93R3VpZGUgPSB0aGlzLnR1dG9yaWFsRW5hYmxlZDtcbiAgICB0aGlzLmVsQnRuSGludC50ZXh0Q29udGVudCA9IHRoaXMuc2hvd0d1aWRlID8gJ0hpZGUgR3VpZGUnIDogJ1Nob3cgR3VpZGUnO1xuXG4gICAgLy8gU3RhcnRpbmcgcmVzdGluZyB2b2NhbCB0cmFjdCBwb3NlIChuZXV0cmFsIG9wZW4tbWlkLCB2b2ljZWxlc3MpXG4gICAgdGhpcy50cmFjdCA9IHtcbiAgICAgIHRvbmd1ZVg6IDAuNTIsXG4gICAgICB0b25ndWVZOiAwLjQ0LFxuICAgICAgdm9pY2VkOiBmYWxzZSxcbiAgICAgIG5hc2FsOiBmYWxzZSxcbiAgICAgIHJvdW5kZWQ6IGZhbHNlLFxuICAgIH07XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwJyk/LmNsYXNzTGlzdC5yZW1vdmUoJ3RpdGxlLW1vZGUnKTtcbiAgICB0aGlzLmVsVGl0bGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsQ29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsQnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuc3ludGguaXNNdXRlZCgpID8gJ011dGVkJyA6ICdTRlggT24nO1xuXG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgICB0aGlzLm9uRW50ZXJTdGFnZSgpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIG9uRW50ZXJTdGFnZSgpOiB2b2lkIHtcbiAgICB0aGlzLmhvbGRQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5zdGFnZUVsYXBzZWQgPSAwO1xuICAgIGNvbnN0IGN1cnJlbnQgPSBQSE9ORU1FU1t0aGlzLnN0YWdlSW5kZXhdO1xuICAgIHRoaXMuZWxUYXJnZXRJcGEuY2xhc3NMaXN0LnJlbW92ZSgnbWF0Y2hlZCcpO1xuXG4gICAgLy8gS2VlcCBndWlkZSB2aXNpYmxlIGR1cmluZyB0aGUgZmlyc3QgMiB0dXRvcmlhbCBzdGFnZXMgaWYgdHV0b3JpYWwgaXMgZW5hYmxlZFxuICAgIGlmICh0aGlzLnR1dG9yaWFsRW5hYmxlZCAmJiB0aGlzLnN0YWdlSW5kZXggPD0gMSkge1xuICAgICAgdGhpcy5zaG93R3VpZGUgPSB0cnVlO1xuICAgICAgdGhpcy5lbEJ0bkhpbnQudGV4dENvbnRlbnQgPSAnSGlkZSBHdWlkZSc7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YWdlSW5kZXggPT09IDIgJiYgdGhpcy50dXRvcmlhbEVuYWJsZWQpIHtcbiAgICAgIHRoaXMuc2hvd0d1aWRlID0gZmFsc2U7XG4gICAgICB0aGlzLmVsQnRuSGludC50ZXh0Q29udGVudCA9ICdTaG93IEd1aWRlJztcbiAgICB9XG5cbiAgICAvLyBUcmlnZ2VyIGNvbmNlcHQgZXhwbGFuYXRpb24gd2l6YXJkIHdoZW4gZW5jb3VudGVyaW5nIGEgbmV3IGNvbmNlcHRcbiAgICBpZiAodGhpcy50dXRvcmlhbEVuYWJsZWQgJiYgY3VycmVudC5pbnRyb0NvbmNlcHQgJiYgIXRoaXMuc2VlbkNvbmNlcHRzLmhhcyhjdXJyZW50LmludHJvQ29uY2VwdCkpIHtcbiAgICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChjdXJyZW50LmludHJvQ29uY2VwdCk7XG4gICAgICB0aGlzLm9wZW5Db25jZXB0TW9kYWwoY3VycmVudC5pbnRyb0NvbmNlcHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb3BlbkNvbmNlcHRNb2RhbChpZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgY29uc3QgaW5mbyA9IENPTkNFUFRTW2lkXTtcbiAgICB0aGlzLmVsQ29uY2VwdEV5ZWJyb3cudGV4dENvbnRlbnQgPSBpbmZvLmV5ZWJyb3c7XG4gICAgdGhpcy5lbENvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGluZm8udGl0bGU7XG4gICAgdGhpcy5lbENvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gaW5mby5ib2R5O1xuICAgIHRoaXMuZWxDb25jZXB0VHJ5SXQudGV4dENvbnRlbnQgPSBpbmZvLnRyeUl0O1xuICAgIHRoaXMuY29uY2VwdE1vZGFsT3BlbiA9IHRydWU7XG4gICAgdGhpcy5lbENvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VDb25jZXB0TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0TW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5lbENvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN5bnRoLnBsYXlVaUNsaWNrKDY4MCk7XG4gICAgLy8gUGxheSB0YXJnZXQgcGhvbmVtZSBhdWRpbyBzbyB0aGUgcGxheWVyIGltbWVkaWF0ZWx5IGhlYXJzIHRoZWlyIGdvYWxcbiAgICB0aGlzLnN5bnRoLnBsYXlUYXJnZXRQcmV2aWV3KFBIT05FTUVTW3RoaXMuc3RhZ2VJbmRleF0udGFyZ2V0KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0TXVsdGlwbGllcigpOiBudW1iZXIge1xuICAgIHJldHVybiAxICsgTWF0aC5taW4oTWF0aC5tYXgoMCwgdGhpcy5zdHJlYWspLCA2KSAqIDAuMjU7XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdChtc2c6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZWxNYXRjaFRvYXN0LnRleHRDb250ZW50ID0gbXNnO1xuICAgIHRoaXMuZWxNYXRjaFRvYXN0LmNsYXNzTGlzdC5hZGQoJ3Nob3cnKTtcbiAgICB0aGlzLnRvYXN0VGltZXIgPSAxLjY1O1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkID0gcGFkc1swXTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgYXggPSBNYXRoLmFicyhwYWQuYXhlc1swXSA/PyAwKSA+IDAuMTggPyBwYWQuYXhlc1swXSA6IDA7XG4gICAgY29uc3QgYXkgPSBNYXRoLmFicyhwYWQuYXhlc1sxXSA/PyAwKSA+IDAuMTggPyBwYWQuYXhlc1sxXSA6IDA7XG4gICAgaWYgKGF4ICE9PSAwIHx8IGF5ICE9PSAwKSB7XG4gICAgICB0aGlzLnRyYWN0LnRvbmd1ZVggPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0aGlzLnRyYWN0LnRvbmd1ZVggKyBheCAqIGR0ICogMC43NSkpO1xuICAgICAgdGhpcy50cmFjdC50b25ndWVZID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdGhpcy50cmFjdC50b25ndWVZIC0gYXkgKiBkdCAqIDAuNzUpKTtcbiAgICAgIHRoaXMuc3ludGgudHJpZ2dlclNob3J0QnVyc3QoMC4yKTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfVxuXG4gICAgY29uc3QgcHJlc3NlZCA9IChpZHg6IG51bWJlcikgPT4gQm9vbGVhbihwYWQuYnV0dG9uc1tpZHhdPy5wcmVzc2VkKTtcbiAgICBjb25zdCBqdXN0UHJlc3NlZCA9IChpZHg6IG51bWJlcikgPT4gcHJlc3NlZChpZHgpICYmICF0aGlzLnByZXZHYW1lcGFkQnV0dG9uc1tpZHhdO1xuXG4gICAgaWYgKGp1c3RQcmVzc2VkKDApKSB7XG4gICAgICB0aGlzLnRyYWN0LnZvaWNlZCA9ICF0aGlzLnRyYWN0LnZvaWNlZDtcbiAgICAgIHRoaXMuc3ludGgudHJpZ2dlclNob3J0QnVyc3QoMC40KTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfVxuICAgIGlmIChqdXN0UHJlc3NlZCgxKSkge1xuICAgICAgdGhpcy50cmFjdC5uYXNhbCA9ICF0aGlzLnRyYWN0Lm5hc2FsO1xuICAgICAgdGhpcy5zeW50aC50cmlnZ2VyU2hvcnRCdXJzdCgwLjQpO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9XG4gICAgaWYgKGp1c3RQcmVzc2VkKDIpKSB7XG4gICAgICB0aGlzLnRyYWN0LnJvdW5kZWQgPSAhdGhpcy50cmFjdC5yb3VuZGVkO1xuICAgICAgdGhpcy5zeW50aC50cmlnZ2VyU2hvcnRCdXJzdCgwLjQpO1xuICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICB9XG4gICAgaWYgKGp1c3RQcmVzc2VkKDMpKSB7XG4gICAgICB0aGlzLnN5bnRoLnBsYXlUYXJnZXRQcmV2aWV3KFBIT05FTUVTW3RoaXMuc3RhZ2VJbmRleF0udGFyZ2V0KTtcbiAgICB9XG5cbiAgICB0aGlzLnByZXZHYW1lcGFkQnV0dG9ucyA9IHBhZC5idXR0b25zLm1hcCgoYikgPT4gQm9vbGVhbihiLnByZXNzZWQpKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCBkdCkpO1xuICAgIHRoaXMudGltZSArPSBjbGFtcGVkRHQ7XG5cbiAgICBpZiAodGhpcy50b2FzdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy50b2FzdFRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLnRvYXN0VGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmVsTWF0Y2hUb2FzdC5jbGFzc0xpc3QucmVtb3ZlKCdzaG93Jyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gR2VudGxlIGJyZWF0aGluZyBhbmltYXRpb24gb24gdGl0bGUgc2NyZWVuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnRyYWN0LnRvbmd1ZVggPSAwLjQ0ICsgTWF0aC5zaW4odGhpcy50aW1lICogMC45KSAqIDAuMTY7XG4gICAgICB0aGlzLnRyYWN0LnRvbmd1ZVkgPSAwLjUyICsgTWF0aC5jb3ModGhpcy50aW1lICogMS4xKSAqIDAuMTg7XG4gICAgICB0aGlzLnRyYWN0LnZvaWNlZCA9IE1hdGguc2luKHRoaXMudGltZSAqIDAuNjUpID4gMDtcbiAgICAgIHRoaXMucmVuZGVyZXIudXBkYXRlKGNsYW1wZWREdCwgdGhpcy50cmFjdCk7XG4gICAgICBjb25zdCB0YXJnZXQgPSBQSE9ORU1FU1swXTtcbiAgICAgIHRoaXMucmVuZGVyZXIucmVuZGVyVHJhY3QodGhpcy50aW1lLCB0aGlzLnRyYWN0LCB0YXJnZXQsIDAsIGZhbHNlLCAwLjM1LCBmYWxzZSk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlclNjb3BlKHRoaXMudGltZSwgdGhpcy50cmFjdCwgdGFyZ2V0LnRhcmdldCwgMC40NSwgZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmNvbmNlcHRNb2RhbE9wZW4pIHtcbiAgICAgIC8vIEtleWJvYXJkIHRvbmd1ZSBudWRnaW5nXG4gICAgICBsZXQgbW92ZWQgPSBmYWxzZTtcbiAgICAgIGNvbnN0IG1vdmVTcGVlZCA9IDAuNjUgKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5rZXlzRG93bi5oYXMoJ0Fycm93TGVmdCcpIHx8IHRoaXMua2V5c0Rvd24uaGFzKCdLZXlBJykpIHtcbiAgICAgICAgdGhpcy50cmFjdC50b25ndWVYID0gTWF0aC5tYXgoMCwgdGhpcy50cmFjdC50b25ndWVYIC0gbW92ZVNwZWVkKTtcbiAgICAgICAgbW92ZWQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMua2V5c0Rvd24uaGFzKCdBcnJvd1JpZ2h0JykgfHwgdGhpcy5rZXlzRG93bi5oYXMoJ0tleUQnKSkge1xuICAgICAgICB0aGlzLnRyYWN0LnRvbmd1ZVggPSBNYXRoLm1pbigxLCB0aGlzLnRyYWN0LnRvbmd1ZVggKyBtb3ZlU3BlZWQpO1xuICAgICAgICBtb3ZlZCA9IHRydWU7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5rZXlzRG93bi5oYXMoJ0Fycm93VXAnKSB8fCB0aGlzLmtleXNEb3duLmhhcygnS2V5VycpKSB7XG4gICAgICAgIHRoaXMudHJhY3QudG9uZ3VlWSA9IE1hdGgubWluKDEsIHRoaXMudHJhY3QudG9uZ3VlWSArIG1vdmVTcGVlZCk7XG4gICAgICAgIG1vdmVkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmtleXNEb3duLmhhcygnQXJyb3dEb3duJykgfHwgdGhpcy5rZXlzRG93bi5oYXMoJ0tleVMnKSkge1xuICAgICAgICB0aGlzLnRyYWN0LnRvbmd1ZVkgPSBNYXRoLm1heCgwLCB0aGlzLnRyYWN0LnRvbmd1ZVkgLSBtb3ZlU3BlZWQpO1xuICAgICAgICBtb3ZlZCA9IHRydWU7XG4gICAgICB9XG4gICAgICBpZiAobW92ZWQpIHtcbiAgICAgICAgdGhpcy5zeW50aC50cmlnZ2VyU2hvcnRCdXJzdCgwLjIyKTtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5wb2xsR2FtZXBhZChjbGFtcGVkRHQpO1xuXG4gICAgICBjb25zdCBjdXJyZW50VGFyZ2V0ID0gUEhPTkVNRVNbdGhpcy5zdGFnZUluZGV4XTtcbiAgICAgIGNvbnN0IGV2YWxSZXMgPSBldmFsdWF0ZU1hdGNoKHRoaXMudHJhY3QsIGN1cnJlbnRUYXJnZXQpO1xuXG4gICAgICBpZiAodGhpcy5hZHZhbmNlVGltZXIgPiAwKSB7XG4gICAgICAgIHRoaXMuYWR2YW5jZVRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgICAgaWYgKHRoaXMuYWR2YW5jZVRpbWVyIDw9IDApIHtcbiAgICAgICAgICBpZiAodGhpcy5zdGFnZUluZGV4ICsgMSA+PSBQSE9ORU1FUy5sZW5ndGgpIHtcbiAgICAgICAgICAgIHRoaXMuZmluaXNoU2Vzc2lvbigpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLnN0YWdlSW5kZXggKz0gMTtcbiAgICAgICAgICAgIHRoaXMub25FbnRlclN0YWdlKCk7XG4gICAgICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdGFnZUVsYXBzZWQgKz0gY2xhbXBlZER0O1xuXG4gICAgICAgIGlmIChldmFsUmVzLmlzTWF0Y2hlZCkge1xuICAgICAgICAgIHRoaXMuaG9sZFByb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5ob2xkUHJvZ3Jlc3MgKyBjbGFtcGVkRHQgLyBIT0xEX0xPQ0tfU0VDT05EUyk7XG4gICAgICAgICAgaWYgKHRoaXMuaG9sZFByb2dyZXNzID49IDEpIHtcbiAgICAgICAgICAgIHRoaXMubG9ja01hdGNoKGV2YWxSZXMucGVyY2VudCk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuaG9sZFByb2dyZXNzID0gTWF0aC5tYXgoMCwgdGhpcy5ob2xkUHJvZ3Jlc3MgLSBjbGFtcGVkRHQgKiAxLjQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZWxNYXRjaC50ZXh0Q29udGVudCA9IGAke2V2YWxSZXMucGVyY2VudH0lYDtcblxuICAgICAgLy8gSGlnaGxpZ2h0IHdyb25nIHN3aXRjaCBnZW50bHkgZHVyaW5nIHR1dG9yaWFsIG9yIGFmdGVyIDQuNXNcbiAgICAgIGNvbnN0IHNob3dTd2l0Y2hDdWUgPVxuICAgICAgICAodGhpcy50dXRvcmlhbEVuYWJsZWQgJiYgdGhpcy5zdGFnZUluZGV4IDw9IDEpIHx8XG4gICAgICAgIChldmFsUmVzLnRvbmd1ZURpc3QgPD0gY3VycmVudFRhcmdldC50b25ndWVUb2xlcmFuY2UgKiAxLjM1ICYmIGV2YWxSZXMud3JvbmdTd2l0Y2hlcy5sZW5ndGggPiAwKSB8fFxuICAgICAgICB0aGlzLnN0YWdlRWxhcHNlZCA+IDYuNTtcblxuICAgICAgdGhpcy5lbEJ0blZvaWNpbmcuY2xhc3NMaXN0LnRvZ2dsZSgncHVsc2UtY3VlJywgc2hvd1N3aXRjaEN1ZSAmJiBldmFsUmVzLndyb25nU3dpdGNoZXMuaW5jbHVkZXMoJ3ZvaWNlZCcpKTtcbiAgICAgIHRoaXMuZWxCdG5OYXNhbC5jbGFzc0xpc3QudG9nZ2xlKCdwdWxzZS1jdWUnLCBzaG93U3dpdGNoQ3VlICYmIGV2YWxSZXMud3JvbmdTd2l0Y2hlcy5pbmNsdWRlcygnbmFzYWwnKSk7XG4gICAgICB0aGlzLmVsQnRuUm91bmRlZC5jbGFzc0xpc3QudG9nZ2xlKCdwdWxzZS1jdWUnLCBzaG93U3dpdGNoQ3VlICYmIGV2YWxSZXMud3JvbmdTd2l0Y2hlcy5pbmNsdWRlcygncm91bmRlZCcpKTtcblxuICAgICAgLy8gU29mdCBhbWJlciB3YXZlIGN1ZSB3aGVuIGNsb3NlIG9yIGFmdGVyIDQuNXNcbiAgICAgIGNvbnN0IGFtYmVyQ3VlQWxwaGEgPVxuICAgICAgICBldmFsUmVzLmlzTWF0Y2hlZFxuICAgICAgICAgID8gMFxuICAgICAgICAgIDogZXZhbFJlcy5wZXJjZW50ID49IDYyIHx8IHRoaXMuc3RhZ2VFbGFwc2VkID4gNC41XG4gICAgICAgICAgICA/IDEuMFxuICAgICAgICAgICAgOiAwLjA7XG5cbiAgICAgIHRoaXMuc3ludGgudXBkYXRlTGl2ZVRyYWN0KHRoaXMudHJhY3QpO1xuICAgICAgdGhpcy5yZW5kZXJlci51cGRhdGUoY2xhbXBlZER0LCB0aGlzLnRyYWN0KTtcbiAgICAgIHRoaXMucmVuZGVyZXIucmVuZGVyVHJhY3QoXG4gICAgICAgIHRoaXMudGltZSxcbiAgICAgICAgdGhpcy50cmFjdCxcbiAgICAgICAgY3VycmVudFRhcmdldCxcbiAgICAgICAgdGhpcy5ob2xkUHJvZ3Jlc3MsXG4gICAgICAgIHRoaXMuc2hvd0d1aWRlLFxuICAgICAgICBhbWJlckN1ZUFscGhhLFxuICAgICAgICB0aGlzLmlzRHJhZ2dpbmdUb25ndWVcbiAgICAgICk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlbmRlclNjb3BlKFxuICAgICAgICB0aGlzLnRpbWUsXG4gICAgICAgIHRoaXMudHJhY3QsXG4gICAgICAgIGN1cnJlbnRUYXJnZXQudGFyZ2V0LFxuICAgICAgICBhbWJlckN1ZUFscGhhLFxuICAgICAgICBldmFsUmVzLmlzTWF0Y2hlZFxuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDb25jZXB0IG1vZGFsIG9wZW4gb3IgZ2FtZW92ZXI6IHN0aWxsIHJlbmRlciBjYWxtIGFuaW1hdGVkIGJhY2tncm91bmRcbiAgICBjb25zdCB0YXJnZXQgPSBQSE9ORU1FU1t0aGlzLnN0YWdlSW5kZXhdID8/IFBIT05FTUVTWzBdO1xuICAgIHRoaXMucmVuZGVyZXIudXBkYXRlKGNsYW1wZWREdCwgdGhpcy50cmFjdCk7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXJUcmFjdCh0aGlzLnRpbWUsIHRoaXMudHJhY3QsIHRhcmdldCwgdGhpcy5ob2xkUHJvZ3Jlc3MsIHRoaXMuc2hvd0d1aWRlLCAwLjI1LCBmYWxzZSk7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXJTY29wZSh0aGlzLnRpbWUsIHRoaXMudHJhY3QsIHRhcmdldC50YXJnZXQsIDAuMjUsIGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9ja01hdGNoKHByZWNpc2lvblBjdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3VycmVudCA9IFBIT05FTUVTW3RoaXMuc3RhZ2VJbmRleF07XG4gICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcbiAgICBjb25zdCBtdWx0ID0gdGhpcy5nZXRNdWx0aXBsaWVyKCk7XG4gICAgY29uc3QgZWFybmVkID0gTWF0aC5yb3VuZChwcmVjaXNpb25QY3QgKiBtdWx0KTtcbiAgICB0aGlzLnNjb3JlICs9IGVhcm5lZDtcbiAgICB0aGlzLnByZWNpc2lvblN1bSArPSBwcmVjaXNpb25QY3Q7XG4gICAgdGhpcy5tYXRjaGVkQ291bnQgKz0gMTtcbiAgICB0aGlzLmNvbXBsZXRlZElkcy5hZGQoY3VycmVudC5pZCk7XG5cbiAgICB0aGlzLmVsVGFyZ2V0SXBhLmNsYXNzTGlzdC5hZGQoJ21hdGNoZWQnKTtcbiAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJMb2NrRmxhc2goKTtcbiAgICB0aGlzLnN5bnRoLnBsYXlNYXRjaENoaW1lKHRoaXMuc3RyZWFrKTtcbiAgICB0aGlzLnN5bnRoLnBsYXlUYXJnZXRQcmV2aWV3KGN1cnJlbnQudGFyZ2V0KTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE4KTtcblxuICAgIHRoaXMuc2hvd1RvYXN0KGAke2N1cnJlbnQuaXBhfSBNQVRDSEVEISAke3ByZWNpc2lvblBjdH0lIFByZWNpc2lvbiBcdTAwQjcgKyR7ZWFybmVkfSAoeCR7bXVsdC50b0ZpeGVkKDIpfSlgKTtcbiAgICB0aGlzLmFkdmFuY2VUaW1lciA9IEFEVkFOQ0VfREVMQVlfU0VDT05EUztcbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFNlc3Npb24oKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuc3ludGguc2V0TGl2ZUFjdGl2ZShmYWxzZSk7XG4gICAgY29uc3QgYXZnUHJlY2lzaW9uID0gdGhpcy5tYXRjaGVkQ291bnQgPiAwID8gTWF0aC5yb3VuZCh0aGlzLnByZWNpc2lvblN1bSAvIHRoaXMubWF0Y2hlZENvdW50KSA6IDEwMDtcbiAgICB0aGlzLmVsU3VtU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgdGhpcy5lbFN1bVN0cmVhay50ZXh0Q29udGVudCA9IGB4JHsoMSArIE1hdGgubWluKE1hdGgubWF4KDAsIHRoaXMuYmVzdFN0cmVhayksIDYpICogMC4yNSkudG9GaXhlZCgyKX1gO1xuICAgIHRoaXMuZWxTdW1QcmVjaXNpb24udGV4dENvbnRlbnQgPSBgJHthdmdQcmVjaXNpb259JWA7XG4gICAgdGhpcy5lbENvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1VJKCk6IHZvaWQge1xuICAgIGNvbnN0IGN1cnJlbnQgPSBQSE9ORU1FU1t0aGlzLnN0YWdlSW5kZXhdID8/IFBIT05FTUVTWzBdO1xuICAgIHRoaXMuZWxTdGFnZVBpbGwudGV4dENvbnRlbnQgPSBgJHt0aGlzLnN0YWdlSW5kZXggKyAxfSAvICR7UEhPTkVNRVMubGVuZ3RofWA7XG4gICAgdGhpcy5lbFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuZWxTdHJlYWsudGV4dENvbnRlbnQgPSBgeCR7dGhpcy5nZXRNdWx0aXBsaWVyKCkudG9GaXhlZCgyKX1gO1xuICAgIHRoaXMuZWxab25lUmVhZG91dC50ZXh0Q29udGVudCA9IGRlc2NyaWJlQXJ0aWN1bGF0aW9uWm9uZSh0aGlzLnRyYWN0KTtcblxuICAgIHRoaXMuZWxUYXJnZXRJcGEudGV4dENvbnRlbnQgPSBjdXJyZW50LmlwYTtcbiAgICB0aGlzLmVsVGFyZ2V0TGFuZy50ZXh0Q29udGVudCA9IGN1cnJlbnQubGFuZ3VhZ2U7XG4gICAgdGhpcy5lbFRhcmdldFdvcmQudGV4dENvbnRlbnQgPSBjdXJyZW50LmV4YW1wbGVXb3JkO1xuICAgIHRoaXMuZWxUYXJnZXROYW1lLnRleHRDb250ZW50ID0gY3VycmVudC5uYW1lO1xuICAgIHRoaXMuZWxUYXJnZXRIaW50LnRleHRDb250ZW50ID0gY3VycmVudC5oaW50O1xuXG4gICAgLy8gU3dpdGNoZXNcbiAgICB0aGlzLmVsU3RhdGVWb2ljaW5nLnRleHRDb250ZW50ID0gdGhpcy50cmFjdC52b2ljZWQgPyAnVm9pY2VkIChPTiknIDogJ1ZvaWNlbGVzcyc7XG4gICAgdGhpcy5lbEJ0blZvaWNpbmcuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLXJvc2UnLCB0aGlzLnRyYWN0LnZvaWNlZCk7XG5cbiAgICB0aGlzLmVsU3RhdGVOYXNhbC50ZXh0Q29udGVudCA9IHRoaXMudHJhY3QubmFzYWwgPyAnTmFzYWwgKE9wZW4pJyA6ICdPcmFsIChDbG9zZWQpJztcbiAgICB0aGlzLmVsQnRuTmFzYWwuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLWVtZXJhbGQnLCB0aGlzLnRyYWN0Lm5hc2FsKTtcblxuICAgIHRoaXMuZWxTdGF0ZVJvdW5kZWQudGV4dENvbnRlbnQgPSB0aGlzLnRyYWN0LnJvdW5kZWQgPyAnUm91bmRlZCcgOiAnU3ByZWFkJztcbiAgICB0aGlzLmVsQnRuUm91bmRlZC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLnRyYWN0LnJvdW5kZWQpO1xuXG4gICAgLy8gR3VpZGVkIFZvY2FsIExhYiBBc3Npc3RhbnQgYmFubmVyXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy50dXRvcmlhbEVuYWJsZWQgJiYgY3VycmVudC50dXRvcmlhbFByb21wdCkge1xuICAgICAgdGhpcy5lbEFzc2lzdGFudEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZWxBc3Npc3RhbnRUZXh0LmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImFzc2lzdGFudC10YWdcIj5MYWIgQXNzaXN0YW50PC9zcGFuPiR7Y3VycmVudC50dXRvcmlhbFByb21wdH1gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsQXNzaXN0YW50QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9vcChub3c6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gKG5vdyAtIHRoaXMubGFzdFJhZlRpbWUpIC8gMTAwMDtcbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gbm93O1xuICAgIHRoaXMuc3RlcChkdCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy5sb29wKHQpKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQdWJsaWNTdGF0ZSgpOiBHYW1lUHVibGljU3RhdGUge1xuICAgIGNvbnN0IGN1cnJlbnQgPSBQSE9ORU1FU1t0aGlzLnN0YWdlSW5kZXhdID8/IFBIT05FTUVTWzBdO1xuICAgIGNvbnN0IGV2YWxSZXMgPSBldmFsdWF0ZU1hdGNoKHRoaXMudHJhY3QsIGN1cnJlbnQpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHN0YWdlSW5kZXg6IHRoaXMuc3RhZ2VJbmRleCxcbiAgICAgIHRvdGFsU3RhZ2VzOiBQSE9ORU1FUy5sZW5ndGgsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgbXVsdGlwbGllcjogdGhpcy5nZXRNdWx0aXBsaWVyKCksXG4gICAgICBtYXRjaFBlcmNlbnQ6IGV2YWxSZXMucGVyY2VudCxcbiAgICAgIGhvbGRQcm9ncmVzczogdGhpcy5ob2xkUHJvZ3Jlc3MsXG4gICAgICB0YXJnZXRJcGE6IGN1cnJlbnQuaXBhLFxuICAgICAgcGxheWVyOiB7IC4uLnRoaXMudHJhY3QgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lUHVibGljU3RhdGUge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRQdWJsaWNTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc2V0VHJhY3QocGFydGlhbDogUGFydGlhbDxUcmFjdFN0YXRlPik6IHZvaWQge1xuICAgICAgICBPYmplY3QuYXNzaWduKHNlbGYudHJhY3QsIHBhcnRpYWwpO1xuICAgICAgICBzZWxmLnN5bmNVSSgpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZShza2lwVHV0b3JpYWwgPSB0cnVlKTogdm9pZCB7XG4gICAgICAgIHZvaWQgc2VsZi5zdGFydEdhbWUoc2tpcFR1dG9yaWFsKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5uZXcgVm9jYWxUcmFjdEdhbWUoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0Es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
