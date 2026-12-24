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
  var POLL_CASES = [
    {
      id: "case_1_mayor_tie",
      caseNumber: 1,
      category: "ELECTION POLL",
      title: "Metro City Mayoral Race",
      outlet: "CivicPulse Metro Desk",
      hypedHeadline: "LIN SURGES AHEAD IN MAYORAL RACE!",
      sampleSize: 800,
      moe: 3.5,
      populationLabel: "Likely Voters",
      options: [
        { id: "lin", label: "Maya Lin", partyOrTag: "Civic Coalition", percent: 49, color: "#38bdf8" },
        { id: "brooks", label: "Devon Brooks", partyOrTag: "Metro Forward", percent: 47, color: "#f59e0b" }
      ],
      isStatisticalTie: true,
      requiresSmallSampleFlag: false,
      requiresBiasHighlight: false,
      requiredBiasCount: 0,
      introConcepts: ["margin_of_error", "overlap_tie"],
      tutorialMode: true,
      analystBrief: "Maya Lin shows 49% and Devon Brooks shows 47% in a poll of 800 likely voters (\xB13.5% MOE). Turn on the Truth Bars (\xB1MOE) to check if their ranges overlap!",
      successNote: 'Great catch! Because 45.5%\u201352.5% and 43.5%\u201350.5% overlap heavily, calling a 2-point gap a "SURGE" misleads viewers.',
      breakdownSummary: "Maya Lin\u2019s true range is 45.5%\u201352.5%, while Devon Brooks\u2019s is 43.5%\u201350.5%. Since those bars overlap from 45.5% to 50.5%, this race is a statistical dead heat!",
      headlines: [
        {
          id: "c1_h1",
          text: "Lin Surges Past Brooks by 2 Points in Latest Metro Poll",
          isCorrect: false,
          flawTag: "hype",
          feedbackTitle: "Watch Out for Horserace Hype!",
          feedbackBody: "A 2-point difference (49% vs. 47%) is smaller than the \xB13.5% margin of error. That means either candidate could actually be ahead!"
        },
        {
          id: "c1_h2",
          text: "Metro Mayoral Race in Statistical Dead Heat (Lin 45.5%\u201352.5%, Brooks 43.5%\u201350.5%)",
          isCorrect: true,
          flawTag: "accurate",
          feedbackTitle: "Broadcast Approved!",
          feedbackBody: "You replaced hype with clear probability ranges and accurately called it a statistical dead heat."
        },
        {
          id: "c1_h3",
          text: "Brooks Collapses Behind Lin as Voters Decide Metro Race",
          isCorrect: false,
          flawTag: "hype",
          feedbackTitle: "Exaggerated Framing!",
          feedbackBody: "With overlapping confidence intervals (45.5%\u201352.5% vs. 43.5%\u201350.5%), there is no evidence of a collapse or decisive lead."
        }
      ]
    },
    {
      id: "case_2_school_start",
      caseNumber: 2,
      category: "CIVIC REFERENDUM",
      title: "Oakridge Later School Start-Time Vote",
      outlet: "Oakridge Community Pulse",
      hypedHeadline: "VOTERS DIVIDED IN NAIL-BITER SCHOOL START VOTE?",
      sampleSize: 1e3,
      moe: 3.1,
      populationLabel: "Likely District Voters",
      options: [
        { id: "later", label: "Start at 8:30 AM", partyOrTag: "Yes Vote", percent: 58, color: "#22c55e" },
        { id: "keep", label: "Keep 7:30 AM", partyOrTag: "No Vote", percent: 40, color: "#a78bfa" }
      ],
      isStatisticalTie: false,
      requiresSmallSampleFlag: false,
      requiresBiasHighlight: false,
      requiredBiasCount: 0,
      introConcepts: ["clear_lead"],
      analystBrief: "Parents and residents weighed in on moving high school start times from 7:30 AM to 8:30 AM (n = 1,000, \xB13.1% MOE). Check if the Truth Bars overlap or clearly separate!",
      successNote: "Spot on! Even at the lowest end of Yes (54.9%) and highest end of No (43.1%), there is an 11.8-point clear gap. That is a real lead!",
      breakdownSummary: "Start at 8:30 AM ranges from 54.9%\u201361.1%, while Keep 7:30 AM ranges from 36.9%\u201343.1%. The bars do NOT overlap, showing a clear lead for the later start time.",
      headlines: [
        {
          id: "c2_h1",
          text: "Oakridge School Start Vote Is Too Close to Call Due to Margin of Error",
          isCorrect: false,
          flawTag: "wrong_math",
          feedbackTitle: "Check the Gap Between Bars!",
          feedbackBody: "Here 54.9%\u201361.1% and 36.9%\u201343.1% do NOT overlap at all. Not every poll is a tie \u2014 this one shows a clear statistical lead!"
        },
        {
          id: "c2_h2",
          text: "Later School Start Holds Clear Lead in Oakridge (54.9%\u201361.1% vs. 36.9%\u201343.1%)",
          isCorrect: true,
          flawTag: "accurate",
          feedbackTitle: "Accurate Data Journalism!",
          feedbackBody: "Clean separation between the confidence intervals confirms a real lead, and reporting the exact ranges keeps viewers informed."
        },
        {
          id: "c2_h3",
          text: "100% of Oakridge Families Agree on 8:30 AM School Start",
          isCorrect: false,
          flawTag: "hype",
          feedbackTitle: "Overstated Conclusion!",
          feedbackBody: "58% \xB1 3.1% is a clear majority lead, not unanimous agreement \u2014 roughly 37% to 43% still prefer keeping 7:30 AM."
        }
      ]
    },
    {
      id: "case_3_snack_small_n",
      caseNumber: 3,
      category: "CONSUMER POLL",
      title: "National Teen Snack Showdown",
      outlet: "TrendWatch Wire",
      hypedHeadline: "CRUNCH-O'S DOMINATE TEEN SNACK MARKET!",
      sampleSize: 120,
      moe: 8.9,
      populationLabel: "Teen Shoppers",
      options: [
        { id: "crunchos", label: "Crunch-O's", partyOrTag: "Brand A", percent: 53, color: "#f59e0b" },
        { id: "solar", label: "Solar Chips", partyOrTag: "Brand B", percent: 45, color: "#38bdf8" }
      ],
      isStatisticalTie: true,
      requiresSmallSampleFlag: true,
      requiresBiasHighlight: false,
      requiredBiasCount: 0,
      introConcepts: ["small_sample"],
      analystBrief: "A snack company's PR wire claims Crunch-O's crushed Solar Chips (53% to 45%). Look closely at the flashing Sample Size Warning (n = 120) and inspect the massive \xB18.9% Truth Bars!",
      successNote: "Sharp eye! With only 120 respondents, the \xB18.9% error bars stretch from 44.1%\u201361.9% vs. 36.1%\u201353.9% \u2014 a huge overlap that proves nothing.",
      breakdownSummary: "Sample size n = 120 is far below the 400 minimum for reliable regional/national polling, creating a \xB18.9% margin of error and wide overlap (44.1%\u201361.9% vs. 36.1%\u201353.9%).",
      headlines: [
        {
          id: "c3_h1",
          text: "Crunch-O's Crush Solar Chips by 8 Points Among Teens",
          isCorrect: false,
          flawTag: "missed_sample",
          feedbackTitle: "Tiny Sample Size Alert!",
          feedbackBody: "An 8-point lead sounds big until you see n = 120 and \xB18.9% MOE! The error bars overlap from 44.1% to 53.9%."
        },
        {
          id: "c3_h2",
          text: "Tiny Sample (n=120) Leaves Snack Poll Inconclusive (Crunch-O's 44.1%\u201361.9%, Solar 36.1%\u201353.9%)",
          isCorrect: true,
          flawTag: "accurate",
          feedbackTitle: "Methodology Mastered!",
          feedbackBody: "You flagged the dangerously small sample size and showed the wide uncertainty ranges instead of repeating PR hype."
        },
        {
          id: "c3_h3",
          text: "Solar Chips Officially Ahead of Crunch-O's Nationwide",
          isCorrect: false,
          flawTag: "wrong_math",
          feedbackTitle: "Neither Brand Has a Proven Lead!",
          feedbackBody: "Because the sample is tiny (n = 120, \xB18.9%), the poll is inconclusive \u2014 we cannot declare either brand the winner."
        }
      ]
    },
    {
      id: "case_4_park_bias",
      caseNumber: 4,
      category: "CIVIC REFERENDUM",
      title: "Greenway Park Renovation Survey",
      outlet: "Harborview Poll Group",
      hypedHeadline: "OVERWHELMING LANDSLIDE FOR GREENWAY PARK PLAN!",
      sampleSize: 900,
      moe: 3.3,
      populationLabel: "City Residents",
      options: [
        { id: "approve", label: "Approve Plan", partyOrTag: "Support", percent: 62, color: "#22c55e" },
        { id: "oppose", label: "Oppose Plan", partyOrTag: "Oppose", percent: 34, color: "#f43f5e" }
      ],
      isStatisticalTie: false,
      requiresSmallSampleFlag: false,
      requiresBiasHighlight: true,
      requiredBiasCount: 3,
      introConcepts: ["leading_bias"],
      surveyQuestions: [
        {
          label: "SURVEY QUESTION",
          spans: [
            { id: "q4_1", text: "Do you support the ", isBias: false },
            {
              id: "q4_b1",
              text: "visionary new",
              isBias: true,
              biasReason: "Flattering buzzwords nudge respondents toward saying Yes."
            },
            { id: "q4_2", text: " Greenway Park that will ", isBias: false },
            {
              id: "q4_b2",
              text: "keep neighborhood families safe",
              isBias: true,
              biasReason: "Emotional trigger linking the proposal to family safety without mentioning cost."
            },
            { id: "q4_3", text: ", or do you prefer leaving a ", isBias: false },
            {
              id: "q4_b3",
              text: "rundown eyesore lot",
              isBias: true,
              biasReason: "Loaded negative label makes the opposing choice sound unreasonable."
            },
            { id: "q4_4", text: " sitting empty?", isBias: false }
          ]
        }
      ],
      analystBrief: "The numbers look like a huge lead (62% vs. 34%, n = 900). Before you publish, inspect the Survey Questionnaire below and click all 3 leading or emotional phrases!",
      successNote: "Brilliant reporting! Even with n = 900 and separated error bars, heavily loaded wording inflates support and makes the poll unreliable.",
      breakdownSummary: 'The survey used 3 loaded phrases ("visionary new", "keep neighborhood families safe", "rundown eyesore lot") that pushed people to say Approve.',
      headlines: [
        {
          id: "c4_h1",
          text: "Greenway Park Wins Massive Landslide Approval (58.7%\u201365.3%)",
          isCorrect: false,
          flawTag: "missed_bias",
          feedbackTitle: "Biased Wording Caught!",
          feedbackBody: 'Even though the error bars do not overlap, the survey question used loaded emotional language that unfairly inflated the "Approve" number.'
        },
        {
          id: "c4_h2",
          text: "Park Poll Shows 58.7%\u201365.3% Support, But Heavily Loaded Wording Skews Results",
          isCorrect: true,
          flawTag: "accurate",
          feedbackTitle: "Bias Exposed!",
          feedbackBody: "Reporting both the range AND the biased survey wording gives readers the full truth instead of falling for a push poll."
        },
        {
          id: "c4_h3",
          text: "Park Poll Cancelled Because Sample Size Was Too Small",
          isCorrect: false,
          flawTag: "wrong_math",
          feedbackTitle: "Check the Real Flaw!",
          feedbackBody: "The sample size here (n = 900, \xB13.3%) is actually solid. The real flaw is the leading, emotionally loaded wording in the questionnaire!"
        }
      ]
    },
    {
      id: "case_5_transit_order",
      caseNumber: 5,
      category: "CIVIC REFERENDUM",
      title: "Bayview 1% Transit Tax Poll",
      outlet: "Metro Commuter Survey",
      hypedHeadline: "RESIDENTS DEMAND NEW 1% TRANSIT TAX!",
      sampleSize: 850,
      moe: 3.4,
      populationLabel: "Likely Voters",
      options: [
        { id: "support", label: "Support Tax", partyOrTag: "Yes", percent: 55, color: "#38bdf8" },
        { id: "oppose", label: "Oppose Tax", partyOrTag: "No", percent: 41, color: "#f59e0b" }
      ],
      isStatisticalTie: false,
      requiresSmallSampleFlag: false,
      requiresBiasHighlight: true,
      requiredBiasCount: 2,
      introConcepts: ["order_bias"],
      surveyQuestions: [
        {
          label: "Q1 (ASKED IMMEDIATELY BEFORE TAX QUESTION)",
          spans: [
            { id: "q5_1", text: "How angry are you about ", isBias: false },
            {
              id: "q5_b1",
              text: "dangerous, car-wrecking potholes",
              isBias: true,
              biasReason: "Emotional priming in Q1 stirs frustration right before asking about taxes."
            },
            { id: "q5_2", text: " and ", isBias: false },
            {
              id: "q5_b2",
              text: "endless gridlock traffic delays",
              isBias: true,
              biasReason: "Priming respondents to think about worst-case traffic skews Q2."
            },
            { id: "q5_3", text: " on your commute?", isBias: false }
          ]
        },
        {
          label: "Q2 (MAIN POLL QUESTION)",
          spans: [
            {
              id: "q5_4",
              text: "Would you support or oppose a 1% local sales tax to fund road and transit repairs?",
              isBias: false
            }
          ]
        }
      ],
      analystBrief: "Q2 looks completely neutral, and Support leads 55% to 41% (\xB13.4%). Check Q1 in the Questionnaire Inspector \u2014 highlight the 2 priming phrases that triggered Question-Order Bias!",
      successNote: 'Great journalism! Asking an angry priming question right before a tax question artificially boosts "Support" answers.',
      breakdownSummary: 'Q1 primed voters with "dangerous, car-wrecking potholes" and "endless gridlock traffic delays" immediately before Q2, creating Question-Order Bias.',
      headlines: [
        {
          id: "c5_h1",
          text: "Voters Overwhelmingly Back 1% Transit Tax in Unbiased Survey",
          isCorrect: false,
          flawTag: "missed_bias",
          feedbackTitle: "Missed Question-Order Bias!",
          feedbackBody: "Q2 sounded neutral, but Q1 primed respondents with anger about potholes and traffic right before they answered Q2."
        },
        {
          id: "c5_h2",
          text: "Transit Tax Leads (51.6%\u201358.4%), Though Priming Question May Inflate Support",
          isCorrect: true,
          flawTag: "accurate",
          feedbackTitle: "Nuanced & Transparent!",
          feedbackBody: "You reported the exact confidence range while warning viewers about the question-order priming effect."
        },
        {
          id: "c5_h3",
          text: "Transit Tax Poll Ends in Exact 50\u201350 Statistical Tie",
          isCorrect: false,
          flawTag: "wrong_math",
          feedbackTitle: "Check the Truth Bars!",
          feedbackBody: "51.6%\u201358.4% and 37.6%\u201344.4% do not overlap. The issue here is Question-Order Bias from Q1, not overlapping error bars."
        }
      ]
    },
    {
      id: "case_6_senate_screen",
      caseNumber: 6,
      category: "ELECTION POLL",
      title: "Pinecrest State Senate Race",
      outlet: "Northern Star Analytics",
      hypedHeadline: "ORTIZ BREAKS AWAY WITH 5-POINT LEAD!",
      sampleSize: 600,
      moe: 4,
      populationLabel: "All Adults (Unscreened)",
      populationWarning: "Includes non-voters! Not screened for Likely Voters.",
      options: [
        { id: "ortiz", label: "Elena Ortiz", partyOrTag: "Unity Party", percent: 51, color: "#38bdf8" },
        { id: "cole", label: "Marcus Cole", partyOrTag: "Heritage Party", percent: 46, color: "#f43f5e" }
      ],
      isStatisticalTie: true,
      requiresSmallSampleFlag: false,
      requiresBiasHighlight: false,
      requiredBiasCount: 0,
      introConcepts: ["likely_voters"],
      analystBrief: 'Elena Ortiz leads 51% to 46% (n = 600, \xB14.0% MOE) among "All Adults (Unscreened)". Check both the Truth Bars AND the Voter Screen badge!',
      successNote: "Pro-level check! A 5-point gap looks convincing at a glance, but \xB14.0% bars overlap (47%\u201355% vs. 42%\u201350%) AND the poll did not screen for likely voters.",
      breakdownSummary: "Ortiz (47.0%\u201355.0%) and Cole (42.0%\u201350.0%) overlap between 47% and 50%, AND the poll surveyed unscreened All Adults instead of Likely Voters.",
      headlines: [
        {
          id: "c6_h1",
          text: "Ortiz Breaks Away From Cole With Decisive 5-Point Cushion",
          isCorrect: false,
          flawTag: "hype",
          feedbackTitle: "Look at Both the Overlap & Voter Screen!",
          feedbackBody: "With \xB14.0% MOE, Ortiz (47%\u201355%) and Cole (42%\u201350%) still overlap \u2014 plus this poll surveyed All Adults, not Likely Voters."
        },
        {
          id: "c6_h2",
          text: "Pinecrest Senate Race Statistically Tied in All-Adults Poll (Ortiz 47%\u201355%, Cole 42%\u201350%)",
          isCorrect: true,
          flawTag: "accurate",
          feedbackTitle: "Senior Analyst Precision!",
          feedbackBody: "You caught both the overlapping error bars AND noted that the poll surveyed All Adults rather than Likely Voters."
        },
        {
          id: "c6_h3",
          text: "Pinecrest Poll Thrown Out Because Leading Words Biased Voters",
          isCorrect: false,
          flawTag: "wrong_math",
          feedbackTitle: "Check the Actual Methodology!",
          feedbackBody: "There is no biased wording in this survey \u2014 the real issues are overlapping \xB14.0% error bars and an unscreened All-Adults sample."
        }
      ]
    },
    {
      id: "case_7_app_double",
      caseNumber: 7,
      category: "CONSUMER POLL",
      title: "Youth Streaming App Battle",
      outlet: "ViralBuzz Tech Report",
      hypedHeadline: "STREAMZAP OBLITERATES VIBECAST AMONG GEN-Z!",
      sampleSize: 180,
      moe: 7.3,
      populationLabel: "Online App Users",
      options: [
        { id: "streamzap", label: "StreamZap", partyOrTag: "App A", percent: 56, color: "#a78bfa" },
        { id: "vibecast", label: "VibeCast", partyOrTag: "App B", percent: 42, color: "#38bdf8" }
      ],
      isStatisticalTie: true,
      requiresSmallSampleFlag: true,
      requiresBiasHighlight: true,
      requiredBiasCount: 2,
      introConcepts: [],
      surveyQuestions: [
        {
          label: "SURVEY QUESTION",
          spans: [
            { id: "q7_1", text: "Which app do you prefer: ", isBias: false },
            {
              id: "q7_b1",
              text: "the exciting next-gen",
              isBias: true,
              biasReason: "Hype phrasing flatters StreamZap before the user even answers."
            },
            { id: "q7_2", text: " StreamZap, or ", isBias: false },
            {
              id: "q7_b2",
              text: "outdated and clunky",
              isBias: true,
              biasReason: "Insulting label biases respondents against VibeCast."
            },
            { id: "q7_3", text: " VibeCast?", isBias: false }
          ]
        }
      ],
      analystBrief: "DOUBLE TROUBLE! Check the flashing Sample Size Warning (n = 180) AND highlight the 2 biased phrases in the survey question before rewriting the headline.",
      successNote: "Double catch! Tiny sample (n = 180, \xB17.3% overlap: 48.7%\u201363.3% vs. 34.7%\u201349.3%) PLUS blatantly biased wording make the headline total clickbait.",
      breakdownSummary: 'This poll fails two checks at once: tiny sample size (n = 180, \xB17.3% MOE with overlapping ranges) AND loaded words ("exciting next-gen" vs. "outdated and clunky").',
      headlines: [
        {
          id: "c7_h1",
          text: "StreamZap Leads VibeCast by 14 Points in Reliable Youth Survey",
          isCorrect: false,
          flawTag: "hype",
          feedbackTitle: "Double Methodology Failure!",
          feedbackBody: "A 14-point gap shrinks to an overlap when n = 180 (\xB17.3% MOE) \u2014 and the survey used biased wording favoring StreamZap."
        },
        {
          id: "c7_h2",
          text: "Streaming Poll Unreliable: Tiny Sample (n=180, \xB17.3%) and Biased Wording Overlap Results",
          isCorrect: true,
          flawTag: "accurate",
          feedbackTitle: "Clickbait Busted!",
          feedbackBody: "You flagged both the tiny sample size and the loaded wording, saving viewers from a deeply flawed tech poll."
        },
        {
          id: "c7_h3",
          text: "VibeCast Wins Youth Streaming War With 49.3% Maximum Range",
          isCorrect: false,
          flawTag: "wrong_math",
          feedbackTitle: "Do Not Cherry-Pick One Endpoint!",
          feedbackBody: "Overlapping bars with biased wording mean the poll is unreliable \u2014 we cannot declare VibeCast the winner either."
        }
      ]
    },
    {
      id: "case_8_governor_finale",
      caseNumber: 8,
      category: "ELECTION POLL",
      title: "Election Night Finale: 3-Way Governor's Race",
      outlet: "CivicPulse National Desk",
      hypedHeadline: "NAIR PULLS AWAY IN 3-WAY GOVERNOR BATTLE!",
      sampleSize: 1100,
      moe: 3,
      populationLabel: "Likely Voters",
      options: [
        { id: "nair", label: "Priya Nair", partyOrTag: "Civic Party", percent: 39, color: "#38bdf8" },
        { id: "patel", label: "Samir Patel", partyOrTag: "Progress Union", percent: 37, color: "#f59e0b" },
        { id: "lee", label: "Jordan Lee", partyOrTag: "Independent", percent: 21, color: "#22c55e" }
      ],
      isStatisticalTie: true,
      requiresSmallSampleFlag: false,
      requiresBiasHighlight: false,
      requiredBiasCount: 0,
      introConcepts: [],
      analystBrief: "Final Broadcast Test! Three candidates, solid sample (n = 1,100, \xB13.0% MOE). Inspect all three Truth Bars carefully: who is tied, and who is clearly trailing?",
      successNote: "Chief Data Editor level! Nair (36%\u201342%) and Patel (34%\u201340%) are locked in a statistical tie for first, while Lee (18%\u201324%) clearly trails in third.",
      breakdownSummary: "Priya Nair (36.0%\u201342.0%) and Samir Patel (34.0%\u201340.0%) overlap for first place, while Jordan Lee (18.0%\u201324.0%) has no overlap with the top two and clearly trails.",
      headlines: [
        {
          id: "c8_h1",
          text: "All Three Candidates Locked in a 3-Way Statistical Tie for Governor",
          isCorrect: false,
          flawTag: "wrong_math",
          feedbackTitle: "Check the Third Bar!",
          feedbackBody: "Nair (36%\u201342%) and Patel (34%\u201340%) overlap, but Lee (18%\u201324%) is far below both of them \u2014 it is a 2-way tie for first, not a 3-way tie."
        },
        {
          id: "c8_h2",
          text: "Nair & Patel Statistically Tied for First (36%\u201342% vs. 34%\u201340%); Lee Trails Clearly in Third",
          isCorrect: true,
          flawTag: "accurate",
          feedbackTitle: "Master Broadcast Complete!",
          feedbackBody: "You nailed the exact multi-candidate nuance: statistical dead heat at the top, clear separation for third place!"
        },
        {
          id: "c8_h3",
          text: "Nair Pulls Away With Commanding Lead Over Patel and Lee",
          isCorrect: false,
          flawTag: "hype",
          feedbackTitle: "Horserace Hype Alert!",
          feedbackBody: "Nair (39% \xB1 3.0%) and Patel (37% \xB1 3.0%) overlap heavily from 36% to 40%. Nair has not pulled away from Patel!"
        }
      ]
    }
  ];

  // src/data/concepts.ts
  var CONCEPT_WIZARDS = {
    margin_of_error: {
      id: "margin_of_error",
      badge: "CONCEPT 1 \u2022 ERROR BARS",
      title: "What Is Margin of Error (\xB1MOE)?",
      plainSummary: "A poll only asks a slice of people, not every single person in a city or country. The Margin of Error (\xB1MOE) shows the wiggle room around each poll number.",
      realWorldAnalogy: "Think of tasting one spoonful of soup instead of drinking the whole pot. One spoon gives a good estimate, with a little wiggle room!",
      exampleFormula: "49% with \xB13.5% MOE  \u2192  Real support is likely between 45.5% and 52.5%.",
      takeaway: "Always look at the full range (low to high), never just the single headline number."
    },
    overlap_tie: {
      id: "overlap_tie",
      badge: "CONCEPT 2 \u2022 STATISTICAL TIE",
      title: "Overlapping Truth Bars = Dead Heat!",
      plainSummary: 'When two candidates\u2019 error bars overlap, either candidate could actually be ahead in real life. Calling a 49%\u201347% poll a "SURGE" is pure media hype!',
      realWorldAnalogy: "If Maya could be anywhere from 45.5%\u201352.5% and Devon from 43.5%\u201350.5%, their ranges cross between 45.5% and 50.5%. That is a statistical tie!",
      exampleFormula: "45.5%\u201352.5%  overlaps  43.5%\u201350.5%  \u2192  STATISTICAL DEAD HEAT",
      takeaway: "Toggle the Truth Bars (\xB1MOE) on every poll. If the top bars overlap, report a statistical tie!"
    },
    clear_lead: {
      id: "clear_lead",
      badge: "CONCEPT 3 \u2022 REAL SEPARATION",
      title: "When Is a Lead Actually Real?",
      plainSummary: "Not every poll lead is hype! When there is a clean gap between the bottom of the leader\u2019s error bar and the top of the runner-up\u2019s error bar, the lead is statistically meaningful.",
      realWorldAnalogy: "If Team A\u2019s lowest possible score is still higher than Team B\u2019s highest possible score, Team A truly leads.",
      exampleFormula: "58% \xB1 3.1% (54.9%\u201361.1%)  vs.  40% \xB1 3.1% (36.9%\u201343.1%)  \u2192  CLEAR LEAD",
      takeaway: "Report a real lead when bars do not overlap \u2014 and still include the probability ranges for transparency."
    },
    small_sample: {
      id: "small_sample",
      badge: "CONCEPT 4 \u2022 SAMPLE SIZE ALERT",
      title: "Dangerously Small Sample Size (n < 400)",
      plainSummary: 'Sample size ("n") is how many people answered the poll. When fewer than 400 people are surveyed, the margin of error balloons and results become shaky.',
      realWorldAnalogy: "Asking just 120 people to speak for an entire region is like judging a 1,000-student school\u2019s favorite lunch by asking a single lunch table!",
      exampleFormula: "n = 120 \u2192 \xB18.9% MOE (Huge!)   vs.   n = 1,000 \u2192 \xB13.1% MOE (Solid)",
      takeaway: "Watch for the flashing Sample Size Warning! Click it to inspect the breakdown and flag tiny samples before going to air."
    },
    leading_bias: {
      id: "leading_bias",
      badge: "CONCEPT 5 \u2022 BIAS DETECTOR",
      title: "Leading Words & Emotional Triggers",
      plainSummary: "Even a large sample can be misleading if the survey question pushes people toward one answer using dramatic, flattering, or scary words.",
      realWorldAnalogy: 'Asking "Do you want our amazing, safe new park or a gloomy empty lot?" nudges everyone to say Yes before they even think about the cost.',
      exampleFormula: 'Loaded praise ("visionary", "safe") + scary contrast ("rundown") = BIASED POLL',
      takeaway: "Inspect the Questionnaire tab and tap/click every leading or emotional phrase to expose hidden bias!"
    },
    order_bias: {
      id: "order_bias",
      badge: "CONCEPT 6 \u2022 QUESTION-ORDER BIAS",
      title: "Priming & Question-Order Bias",
      plainSummary: "Sometimes the poll question itself looks neutral \u2014 but an earlier question puts a strong emotion in the person\u2019s head right before they answer!",
      realWorldAnalogy: 'If someone asks "How annoyed are you by flat tires?" right before asking "Should we spend more on roads?", more people say Yes than they normally would.',
      exampleFormula: 'Emotional Q1 ("dangerous potholes")  \u2192  Primes answers to neutral Q2',
      takeaway: "Always check the questions that came BEFORE the main poll question to catch priming bias."
    },
    likely_voters: {
      id: "likely_voters",
      badge: "CONCEPT 7 \u2022 VOTER SCREENS",
      title: "Likely Voters vs. All Adults",
      plainSummary: 'Not every adult votes in every election. Polls of "All Adults" include people who may not be registered or plan to stay home, while "Likely Voter" polls screen for people who actually vote.',
      realWorldAnalogy: "Asking everyone in a mall who will win a school election gives a fuzzier picture than asking students who actually have a ballot.",
      exampleFormula: 'Unscreened "All Adults" + overlapping MOE = Extra caution needed!',
      takeaway: "Check the Methodology badge on election polls to see who was actually surveyed."
    }
  };

  // src/charts/TruthBarCanvas.ts
  var BroadcastBackdropCanvas = class {
    canvas;
    ctx;
    width = 1;
    height = 1;
    time = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D context for backdrop canvas");
      }
      this.ctx = ctx;
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    tick(dt) {
      this.time += dt;
      this.render();
    }
    render() {
      const { ctx, width, height, time } = this;
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.055)";
      ctx.lineWidth = 1;
      const spacing = 48;
      const offsetX = time * 8 % spacing;
      for (let x = -spacing + offsetX; x < width + spacing; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      const drawWave = (amp, freq, speed, yBase, color) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        for (let x = 0; x <= width; x += 18) {
          const y = yBase + Math.sin(x * freq + time * speed) * amp + Math.cos(x * freq * 0.5 - time * speed * 0.7) * (amp * 0.45);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      drawWave(14, 6e-3, 0.9, height * 0.82, "rgba(56, 189, 248, 0.14)");
      drawWave(10, 85e-4, -0.65, height * 0.87, "rgba(245, 158, 11, 0.11)");
      ctx.restore();
    }
  };
  var TruthBarCanvas = class {
    canvas;
    ctx;
    width = 600;
    height = 220;
    currentCase = null;
    showMoe = false;
    animProgress = 0;
    // 0..1 for bar entrance
    moeProgress = 0;
    // 0..1 for MOE whisker reveal
    pulseTime = 0;
    hoveredIndex = -1;
    selectedIndex = -1;
    rowRects = [];
    onInspectCallback;
    constructor(canvas, onInspect) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D context for TruthBarCanvas");
      }
      this.ctx = ctx;
      this.onInspectCallback = onInspect;
      this.bindPointerEvents();
      this.resize();
    }
    bindPointerEvents() {
      const getRowAt = (clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        const y = clientY - rect.top;
        for (let i = 0; i < this.rowRects.length; i++) {
          const r = this.rowRects[i];
          if (y >= r.y && y <= r.y + r.h) return i;
        }
        return -1;
      };
      this.canvas.addEventListener("pointermove", (e) => {
        const idx = getRowAt(e.clientY);
        if (idx !== this.hoveredIndex) {
          this.hoveredIndex = idx;
          this.canvas.style.cursor = idx >= 0 ? "pointer" : "default";
          this.emitInspect();
        }
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.hoveredIndex = -1;
        this.emitInspect();
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        const idx = getRowAt(e.clientY);
        if (idx >= 0) {
          this.selectedIndex = this.selectedIndex === idx ? -1 : idx;
          this.emitInspect();
        }
      });
    }
    emitInspect() {
      if (!this.onInspectCallback || !this.currentCase) return;
      const idx = this.hoveredIndex >= 0 ? this.hoveredIndex : this.selectedIndex;
      if (idx < 0 || idx >= this.currentCase.options.length) {
        this.onInspectCallback(null);
        return;
      }
      const opt = this.currentCase.options[idx];
      const moe = this.currentCase.moe;
      this.onInspectCallback({
        option: opt,
        low: Math.max(0, +(opt.percent - moe).toFixed(1)),
        high: Math.min(100, +(opt.percent + moe).toFixed(1))
      });
    }
    setCase(pollCase, showMoe) {
      this.currentCase = pollCase;
      this.showMoe = showMoe;
      this.animProgress = 0;
      this.moeProgress = showMoe ? 1 : 0;
      this.hoveredIndex = -1;
      this.selectedIndex = -1;
      this.resize();
      this.render();
    }
    setShowMoe(show) {
      this.showMoe = show;
    }
    resize() {
      const parent = this.canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : this.canvas.getBoundingClientRect();
      const w = Math.max(280, Math.floor(rect.width));
      const count = this.currentCase?.options.length ?? 2;
      const shortLandscape = window.innerHeight < 500;
      const targetH = shortLandscape ? count >= 3 ? 156 : 132 : count >= 3 ? w < 460 ? 225 : 240 : w < 460 ? 185 : 196;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = w;
      this.height = targetH;
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${targetH}px`;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(targetH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    tick(dt) {
      this.pulseTime += dt;
      if (this.animProgress < 1) {
        this.animProgress = Math.min(1, this.animProgress + dt * 2.8);
      }
      const targetMoe = this.showMoe ? 1 : 0;
      if (this.moeProgress < targetMoe) {
        this.moeProgress = Math.min(1, this.moeProgress + dt * 3.6);
      } else if (this.moeProgress > targetMoe) {
        this.moeProgress = Math.max(0, this.moeProgress - dt * 4.2);
      }
      this.render();
    }
    easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }
    render() {
      const { ctx, width, height, currentCase } = this;
      ctx.clearRect(0, 0, width, height);
      if (!currentCase) return;
      const compact = width < 480;
      const padLeft = compact ? 102 : 146;
      const padRight = compact ? 22 : 32;
      const padTop = 34;
      const padBottom = 30;
      const plotW = Math.max(120, width - padLeft - padRight);
      const plotH = Math.max(80, height - padTop - padBottom);
      const lows = currentCase.options.map((o) => o.percent - currentCase.moe);
      const highs = currentCase.options.map((o) => o.percent + currentCase.moe);
      const minVal = Math.max(0, Math.floor((Math.min(...lows) - 6) / 10) * 10);
      const maxVal = Math.min(100, Math.ceil((Math.max(...highs) + 6) / 10) * 10);
      const span = Math.max(20, maxVal - minVal);
      const xOf = (pct) => padLeft + (pct - minVal) / span * plotW;
      ctx.fillStyle = "rgba(8, 16, 30, 0.72)";
      ctx.fillRect(padLeft, padTop, plotW, plotH);
      const step = span <= 40 ? 5 : 10;
      ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let v = minVal; v <= maxVal; v += step) {
        const gx = xOf(v);
        ctx.strokeStyle = v === 50 ? "rgba(56, 189, 248, 0.28)" : "rgba(148, 163, 184, 0.14)";
        ctx.lineWidth = v === 50 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(gx, padTop);
        ctx.lineTo(gx, padTop + plotH);
        ctx.stroke();
        ctx.fillStyle = v === 50 ? "#7dd3fc" : "#94a3b8";
        ctx.fillText(`${v}%`, gx, padTop + plotH + 7);
      }
      const moeEase = this.easeOutCubic(this.moeProgress);
      const barEase = this.easeOutCubic(this.animProgress);
      const sorted = [...currentCase.options].sort((a, b) => b.percent - a.percent);
      if (moeEase > 0.02 && sorted.length >= 2) {
        const top1 = sorted[0];
        const top2 = sorted[1];
        const low1 = top1.percent - currentCase.moe;
        const high2 = top2.percent + currentCase.moe;
        const pulse = 0.78 + 0.22 * Math.sin(this.pulseTime * 4.5);
        if (high2 >= low1) {
          const ox1 = xOf(low1);
          const ox2 = xOf(high2);
          ctx.save();
          ctx.globalAlpha = moeEase;
          ctx.fillStyle = `rgba(244, 63, 94, ${0.18 * pulse})`;
          ctx.fillRect(ox1, padTop, Math.max(2, ox2 - ox1), plotH);
          ctx.beginPath();
          ctx.rect(ox1, padTop, Math.max(2, ox2 - ox1), plotH);
          ctx.clip();
          ctx.strokeStyle = "rgba(251, 113, 133, 0.25)";
          ctx.lineWidth = 2;
          for (let sx = ox1 - plotH; sx < ox2 + plotH; sx += 12) {
            ctx.beginPath();
            ctx.moveTo(sx, padTop + plotH);
            ctx.lineTo(sx + plotH, padTop);
            ctx.stroke();
          }
          ctx.restore();
          ctx.save();
          ctx.globalAlpha = moeEase;
          const midX = Math.max(padLeft + 74, Math.min(padLeft + plotW - 74, (ox1 + ox2) / 2));
          const badgeText = `OVERLAP: ${low1.toFixed(1)}%\u2013${high2.toFixed(1)}% (TIE)`;
          ctx.font = `700 ${compact ? 10 : 11}px "Chakra Petch", sans-serif`;
          const tw = ctx.measureText(badgeText).width + 16;
          ctx.fillStyle = "#be123c";
          this.roundRect(ctx, midX - tw / 2, 6, tw, 21, 5);
          ctx.fill();
          ctx.fillStyle = "#fff1f2";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(badgeText, midX, 16.5);
          ctx.restore();
        } else {
          const gx1 = xOf(high2);
          const gx2 = xOf(low1);
          ctx.save();
          ctx.globalAlpha = moeEase;
          ctx.fillStyle = `rgba(34, 197, 94, ${0.15 * pulse})`;
          ctx.fillRect(gx1, padTop, Math.max(2, gx2 - gx1), plotH);
          ctx.strokeStyle = "rgba(74, 222, 128, 0.55)";
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(gx1, padTop);
          ctx.lineTo(gx1, padTop + plotH);
          ctx.moveTo(gx2, padTop);
          ctx.lineTo(gx2, padTop + plotH);
          ctx.stroke();
          ctx.setLineDash([]);
          const midX = Math.max(padLeft + 74, Math.min(padLeft + plotW - 74, (gx1 + gx2) / 2));
          const gapPts = (low1 - high2).toFixed(1);
          const badgeText = `CLEAR GAP: +${gapPts}% (NO OVERLAP)`;
          ctx.font = `700 ${compact ? 10 : 11}px "Chakra Petch", sans-serif`;
          const tw = ctx.measureText(badgeText).width + 16;
          ctx.fillStyle = "#15803d";
          this.roundRect(ctx, midX - tw / 2, 6, tw, 21, 5);
          ctx.fill();
          ctx.fillStyle = "#f0fdf4";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(badgeText, midX, 16.5);
          ctx.restore();
        }
      } else if (moeEase <= 0.02) {
        ctx.font = `700 ${compact ? 10 : 11}px "Chakra Petch", sans-serif`;
        ctx.fillStyle = "#94a3b8";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText("RAW HEADLINE NUMBERS ONLY \u2014 TOGGLE TRUTH BARS (\xB1MOE) TO INSPECT", padLeft, 16);
      }
      const count = currentCase.options.length;
      const rowH = plotH / count;
      this.rowRects = [];
      currentCase.options.forEach((opt, i) => {
        const ry = padTop + i * rowH;
        const cy = ry + rowH / 2;
        this.rowRects.push({ y: ry, h: rowH });
        const isActive = i === this.hoveredIndex || i === this.selectedIndex;
        if (isActive) {
          ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
          ctx.fillRect(0, ry + 2, width, rowH - 4);
        }
        if (i > 0) {
          ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padLeft, ry);
          ctx.lineTo(padLeft + plotW, ry);
          ctx.stroke();
        }
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${compact ? 12 : 14}px "Chakra Petch", sans-serif`;
        ctx.fillStyle = "#f8fafc";
        ctx.fillText(opt.label, padLeft - 12, cy - 7);
        ctx.font = `400 ${compact ? 10 : 11}px "Chakra Petch", sans-serif`;
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(opt.partyOrTag, padLeft - 12, cy + 9);
        const barH = count >= 3 ? 22 : 28;
        const targetX = xOf(opt.percent);
        const animatedX = padLeft + (targetX - padLeft) * barEase;
        ctx.save();
        ctx.fillStyle = opt.color;
        ctx.globalAlpha = this.showMoe ? 0.34 : 0.85;
        this.roundRect(ctx, padLeft, cy - barH / 2, Math.max(4, animatedX - padLeft), barH, 4);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = opt.color;
        ctx.beginPath();
        ctx.arc(animatedX, cy, isActive ? 6 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#08101e";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = `700 ${compact ? 12 : 13}px "Space Mono", monospace`;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        if (moeEase < 0.3) {
          ctx.fillStyle = "#f8fafc";
          ctx.fillText(`${opt.percent}%`, animatedX + 10, cy);
        }
        if (moeEase > 0.02) {
          const lowPct = Math.max(0, opt.percent - currentCase.moe);
          const highPct = Math.min(100, opt.percent + currentCase.moe);
          const lx = xOf(opt.percent - currentCase.moe * moeEase);
          const hx = xOf(opt.percent + currentCase.moe * moeEase);
          ctx.save();
          ctx.globalAlpha = moeEase;
          ctx.fillStyle = opt.color;
          ctx.globalAlpha = 0.25 * moeEase;
          this.roundRect(ctx, lx, cy - barH / 2 + 2, Math.max(4, hx - lx), barH - 4, 4);
          ctx.fill();
          ctx.globalAlpha = moeEase;
          ctx.strokeStyle = opt.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(lx, cy);
          ctx.lineTo(hx, cy);
          ctx.moveTo(lx, cy - 9);
          ctx.lineTo(lx, cy + 9);
          ctx.moveTo(hx, cy - 9);
          ctx.lineTo(hx, cy + 9);
          ctx.stroke();
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.arc(targetX, cy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = opt.color;
          ctx.lineWidth = 2;
          ctx.stroke();
          const rangeText = `${lowPct.toFixed(1)}%\u2013${highPct.toFixed(1)}%`;
          ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
          ctx.fillStyle = "#f8fafc";
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText(rangeText, (lx + hx) / 2, cy - 11);
          ctx.restore();
        }
      });
      ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
      ctx.lineWidth = 1;
      ctx.strokeRect(padLeft, padTop, plotW, plotH);
    }
    roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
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

  // src/audio.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_newsroom.mp3",
    click: "assets/audio/sfx_click.wav",
    toggle: "assets/audio/sfx_toggle.wav",
    highlight: "assets/audio/sfx_highlight.wav",
    warning: "assets/audio/sfx_warning.wav",
    wizard: "assets/audio/sfx_wizard.wav",
    success: "assets/audio/sfx_success.wav",
    error: "assets/audio/sfx_error.wav",
    broadcast: "assets/audio/sfx_broadcast.wav"
  };
  var audio = createAudio({
    bgmVolume: 0.24,
    sfxVolume: 0.65,
    muteStorageKey: "margin_of_truth_muted",
    defaultSfxMinGapMs: 40
  });
  var loadPromise = null;
  var bgmStarted = false;
  function preloadAudio() {
    if (!loadPromise) {
      loadPromise = audio.load(TRACKS).then(() => void 0).catch(() => void 0);
    }
    return loadPromise;
  }
  async function unlockAndStartBgm() {
    try {
      await audio.unlock();
      await preloadAudio();
      if (!bgmStarted) {
        bgmStarted = true;
        audio.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 600 });
      }
    } catch {
    }
  }
  function playSfx(key, volume = 0.7) {
    try {
      audio.playSfx(key, { volume });
    } catch {
    }
  }
  function toggleMute() {
    return audio.toggleMute();
  }
  function isMuted() {
    return audio.isMuted();
  }

  // src/main.ts
  var SAVE_KEY = "margin_of_truth_run_v1";
  var RECORD_KEY = "margin_of_truth_record_v1";
  var DEFAULT_RECORD = {
    highScore: 0,
    bestCredibility: 0,
    casesMastered: 0
  };
  function getRank(score) {
    if (score >= 1400) return "Chief Data Editor";
    if (score >= 1e3) return "Senior Poll Analyst";
    if (score >= 600) return "Data Desk Reporter";
    if (score >= 250) return "Junior Fact-Checker";
    return "Newsroom Intern";
  }
  function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  var MarginOfTruthGame = class {
    screen = "title";
    caseIndex = 0;
    score = 0;
    credibility = 100;
    seenConcepts = /* @__PURE__ */ new Set();
    completedCases = /* @__PURE__ */ new Set();
    record = { ...DEFAULT_RECORD };
    hasSavedRun = false;
    // Per-case working state
    moeVisible = false;
    hasInspectedMoe = false;
    smallSampleFlagged = false;
    foundBiasIds = /* @__PURE__ */ new Set();
    selectedHeadlineId = null;
    tutorialStep = 0;
    // 0 = inactive, 1 = toggle MOE, 2 = pick headline & publish
    wizardQueue = [];
    modalOpen = false;
    paused = false;
    // Canvases & rAF
    backdropCanvas;
    truthBarCanvas;
    lastTime = 0;
    rafId = 0;
    // DOM elements
    elTitleScreen = document.getElementById("title-screen");
    elDeskScreen = document.getElementById("desk-screen");
    elEndScreen = document.getElementById("end-screen");
    elBtnStart = document.getElementById("btn-start");
    elBtnContinue = document.getElementById("btn-continue");
    elBtnTitleMute = document.getElementById("btn-title-mute");
    elTitleRecord = document.getElementById("title-record");
    elHudCase = document.getElementById("hud-case");
    elHudRank = document.getElementById("hud-rank");
    elHudCredFill = document.getElementById("hud-cred-fill");
    elHudCredVal = document.getElementById("hud-cred-val");
    elHudScore = document.getElementById("hud-score");
    elBtnGlossary = document.getElementById("btn-glossary");
    elBtnMute = document.getElementById("btn-mute");
    elWireCategory = document.getElementById("wire-category");
    elWireOutlet = document.getElementById("wire-outlet");
    elWireHeadline = document.getElementById("wire-headline");
    elPollTitle = document.getElementById("poll-title");
    elBtnToggleMoe = document.getElementById("btn-toggle-moe");
    elMoeToggleText = document.getElementById("moe-toggle-text");
    elSamplePillWrap = document.getElementById("sample-pill-wrap");
    elMoePill = document.getElementById("moe-pill");
    elPopPill = document.getElementById("pop-pill");
    elInspectReadout = document.getElementById("inspect-readout");
    elSurveyPanel = document.getElementById("survey-panel");
    elBiasCounter = document.getElementById("bias-counter");
    elSurveyContainer = document.getElementById("survey-questions-container");
    elBiasFeedback = document.getElementById("bias-feedback");
    elBriefSpeaker = document.getElementById("brief-speaker");
    elBriefText = document.getElementById("brief-text");
    elChecklistRow = document.getElementById("checklist-row");
    elHeadlineList = document.getElementById("headline-list");
    elPublishBtn = document.getElementById("publish-btn");
    elModalBackdrop = document.getElementById("modal-backdrop");
    elModalCard = document.getElementById("modal-card");
    elModalContent = document.getElementById("modal-content");
    elEndBadge = document.getElementById("end-badge");
    elEndTitle = document.getElementById("end-title");
    elEndSubtitle = document.getElementById("end-subtitle");
    elEndScore = document.getElementById("end-score");
    elEndCred = document.getElementById("end-cred");
    elEndRank = document.getElementById("end-rank");
    elBtnPlayAgain = document.getElementById("btn-play-again");
    elBtnEndTitle = document.getElementById("btn-end-title");
    constructor() {
      this.backdropCanvas = new BroadcastBackdropCanvas(
        document.getElementById("backdrop-canvas")
      );
      this.truthBarCanvas = new TruthBarCanvas(
        document.getElementById("truth-bar-canvas"),
        (info) => {
          if (!info) {
            this.elInspectReadout.textContent = "Tap or hover a bar to inspect range";
            return;
          }
          const c = this.currentCase();
          if (this.moeVisible) {
            this.elInspectReadout.textContent = `${info.option.label}: ${info.low.toFixed(1)}%\u2013${info.high.toFixed(1)}% (point ${info.option.percent}% \xB1${c.moe}%)`;
          } else {
            this.elInspectReadout.textContent = `${info.option.label}: ${info.option.percent}% (Turn on Truth Bars for \xB1${c.moe}% range)`;
          }
        }
      );
      this.bindUIEvents();
      this.registerWindowHandle();
      this.hydrateStorage();
      preloadAudio();
      window.addEventListener("resize", () => {
        this.backdropCanvas.resize();
        if (this.screen === "playing") {
          this.truthBarCanvas.resize();
        }
      });
      this.lastTime = performance.now();
      this.loop(this.lastTime);
    }
    async hydrateStorage() {
      try {
        const [rawSave, rawRecord] = await Promise.all([
          loadState(SAVE_KEY, null),
          loadState(RECORD_KEY, DEFAULT_RECORD)
        ]);
        this.record = {
          highScore: Number.isFinite(rawRecord?.highScore) ? rawRecord.highScore : 0,
          bestCredibility: Number.isFinite(rawRecord?.bestCredibility) ? rawRecord.bestCredibility : 0,
          casesMastered: Number.isFinite(rawRecord?.casesMastered) ? rawRecord.casesMastered : 0
        };
        if (rawSave && typeof rawSave === "object" && Number.isFinite(rawSave.caseIndex) && rawSave.caseIndex > 0 && rawSave.caseIndex < POLL_CASES.length && Number.isFinite(rawSave.credibility) && rawSave.credibility > 0) {
          this.hasSavedRun = true;
          this.caseIndex = Math.max(0, Math.min(POLL_CASES.length - 1, rawSave.caseIndex));
          this.score = Number.isFinite(rawSave.score) ? rawSave.score : 0;
          this.credibility = Math.max(10, Math.min(100, rawSave.credibility));
          this.seenConcepts = new Set(Array.isArray(rawSave.seenConcepts) ? rawSave.seenConcepts : []);
          this.completedCases = new Set(Array.isArray(rawSave.completedCases) ? rawSave.completedCases : []);
          this.elBtnContinue.classList.remove("hidden");
        }
        this.renderTitleMeta();
        registerAutoSave(
          () => {
            if (this.screen !== "playing") return void 0;
            return {
              [SAVE_KEY]: this.buildSaveSnapshot(),
              [RECORD_KEY]: this.record
            };
          },
          { intervalMs: 12e3 }
        );
      } catch {
      }
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        caseIndex: this.caseIndex,
        score: this.score,
        credibility: this.credibility,
        seenConcepts: Array.from(this.seenConcepts),
        completedCases: Array.from(this.completedCases)
      };
    }
    async persistProgress() {
      this.record.highScore = Math.max(this.record.highScore, this.score);
      this.record.bestCredibility = Math.max(this.record.bestCredibility, this.credibility);
      this.record.casesMastered = Math.max(this.record.casesMastered, this.completedCases.size);
      try {
        await saveState(RECORD_KEY, this.record);
        if (this.screen === "playing") {
          await saveState(SAVE_KEY, this.buildSaveSnapshot());
        }
      } catch {
      }
    }
    renderTitleMeta() {
      if (this.record.highScore > 0) {
        this.elTitleRecord.textContent = `BEST SCORE: ${this.record.highScore} \u2022 CASES: ${this.record.casesMastered}/${POLL_CASES.length}`;
      } else {
        this.elTitleRecord.textContent = `${POLL_CASES.length} LIVE POLL CASES \u2022 K\u201312 & FAMILY FRIENDLY`;
      }
      this.syncMuteLabels();
    }
    syncMuteLabels() {
      const muted = isMuted();
      this.elBtnTitleMute.textContent = muted ? "\u{1F507} MUTED" : "\u{1F50A} AUDIO";
      this.elBtnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    bindUIEvents() {
      this.elBtnStart.addEventListener("click", () => {
        unlockAndStartBgm();
        playSfx("broadcast");
        this.startNewRun();
      });
      this.elBtnContinue.addEventListener("click", () => {
        unlockAndStartBgm();
        playSfx("broadcast");
        this.resumeSavedRun();
      });
      this.elBtnTitleMute.addEventListener("click", () => {
        unlockAndStartBgm();
        toggleMute();
        this.syncMuteLabels();
      });
      this.elBtnMute.addEventListener("click", () => {
        unlockAndStartBgm();
        toggleMute();
        this.syncMuteLabels();
      });
      this.elBtnGlossary.addEventListener("click", () => {
        playSfx("click");
        this.openGlossaryModal();
      });
      this.elBtnToggleMoe.addEventListener("click", () => {
        this.toggleMoeTruthBars();
      });
      this.elPublishBtn.addEventListener("click", () => {
        this.handlePublish();
      });
      this.elBtnPlayAgain.addEventListener("click", () => {
        playSfx("broadcast");
        this.startNewRun();
      });
      this.elBtnEndTitle.addEventListener("click", () => {
        playSfx("click");
        this.showScreen("title");
        this.renderTitleMeta();
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "playing" && !this.modalOpen) {
          if (e.key === "m" || e.key === "M" || e.key === " ") {
            e.preventDefault();
            this.toggleMoeTruthBars();
          } else if (e.key === "ArrowDown" || e.key === "ArrowRight") {
            e.preventDefault();
            this.cycleHeadlineSelection(1);
          } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
            e.preventDefault();
            this.cycleHeadlineSelection(-1);
          } else if (e.key === "Enter" && this.selectedHeadlineId) {
            e.preventDefault();
            this.handlePublish();
          }
        } else if (this.modalOpen && (e.key === "Escape" || e.key === "Enter" || e.key === " ")) {
          const actionBtn = this.elModalContent.querySelector("button");
          if (actionBtn) {
            e.preventDefault();
            actionBtn.click();
          }
        }
      });
    }
    cycleHeadlineSelection(dir) {
      const c = this.currentCase();
      if (!c.headlines.length) return;
      const curIdx = c.headlines.findIndex((h) => h.id === this.selectedHeadlineId);
      const nextIdx = curIdx < 0 ? 0 : (curIdx + dir + c.headlines.length) % c.headlines.length;
      const target = c.headlines[nextIdx];
      playSfx("click");
      this.selectedHeadlineId = target.id;
      this.elHeadlineList.querySelectorAll(".headline-opt").forEach((node) => {
        const isSel = node.dataset.headlineId === target.id;
        node.classList.toggle("selected", isSel);
        node.setAttribute("aria-checked", isSel ? "true" : "false");
      });
      this.updateChecklistAndPublish();
      this.syncWindowHandle();
    }
    currentCase() {
      return POLL_CASES[Math.max(0, Math.min(POLL_CASES.length - 1, this.caseIndex))];
    }
    showScreen(next) {
      this.screen = next;
      this.elTitleScreen.classList.toggle("hidden", next !== "title");
      this.elDeskScreen.classList.toggle("hidden", next !== "playing");
      this.elEndScreen.classList.toggle("hidden", next !== "gameover" && next !== "victory");
      this.syncWindowHandle();
    }
    startNewRun() {
      deleteState(SAVE_KEY).catch(() => void 0);
      this.hasSavedRun = false;
      this.elBtnContinue.classList.add("hidden");
      this.caseIndex = 0;
      this.score = 0;
      this.credibility = 100;
      this.seenConcepts.clear();
      this.completedCases.clear();
      this.showScreen("playing");
      this.loadCase(0, true);
    }
    resumeSavedRun() {
      this.showScreen("playing");
      this.loadCase(this.caseIndex, false);
    }
    loadCase(index, showTutorialIntro) {
      this.caseIndex = index;
      const c = this.currentCase();
      this.moeVisible = false;
      this.hasInspectedMoe = false;
      this.smallSampleFlagged = false;
      this.foundBiasIds.clear();
      this.selectedHeadlineId = null;
      this.tutorialStep = c.tutorialMode ? 1 : 0;
      this.updateHud();
      this.elWireCategory.textContent = `INCOMING HYPED WIRE \u2022 ${c.category}`;
      this.elWireOutlet.textContent = c.outlet;
      this.elWireHeadline.textContent = `"${c.hypedHeadline}"`;
      this.elPollTitle.textContent = c.title;
      this.updateMoeButton();
      this.truthBarCanvas.setCase(c, false);
      this.elMoePill.innerHTML = `MOE: <span class="mono">\xB1${c.moe.toFixed(1)}%</span>`;
      this.elPopPill.className = c.populationWarning ? "meta-chip pop-warn-chip" : "meta-chip";
      this.elPopPill.innerHTML = c.populationWarning ? `\u26A0 GROUP: <span class="mono">${escapeHtml(c.populationLabel)}</span>` : `GROUP: <span class="mono">${escapeHtml(c.populationLabel)}</span>`;
      this.elInspectReadout.textContent = "Tap or hover a bar to inspect range";
      this.renderSamplePill(c);
      this.renderSurveyPanel(c);
      this.renderBrief(c);
      this.renderHeadlines(c);
      this.updateChecklistAndPublish();
      this.syncWindowHandle();
      this.wizardQueue = c.introConcepts.filter((cid) => !this.seenConcepts.has(cid));
      if (c.tutorialMode && showTutorialIntro) {
        playSfx("wizard", 0.55);
      } else if (this.wizardQueue.length > 0) {
        this.openNextConceptWizard();
      } else if (c.requiresSmallSampleFlag) {
        playSfx("warning", 0.65);
      }
    }
    updateHud() {
      const rank = getRank(this.score);
      this.elHudCase.textContent = `${this.caseIndex + 1}/${POLL_CASES.length}`;
      this.elHudRank.textContent = rank;
      this.elHudScore.textContent = `${this.score}`;
      this.elHudCredVal.textContent = `${this.credibility}%`;
      this.elHudCredFill.style.width = `${this.credibility}%`;
      if (this.credibility >= 70) {
        this.elHudCredFill.style.backgroundColor = "var(--emerald)";
      } else if (this.credibility >= 40) {
        this.elHudCredFill.style.backgroundColor = "var(--amber)";
      } else {
        this.elHudCredFill.style.backgroundColor = "var(--coral)";
      }
    }
    updateMoeButton() {
      this.elBtnToggleMoe.classList.toggle("active", this.moeVisible);
      this.elBtnToggleMoe.classList.toggle("tutorial-pulse", this.tutorialStep === 1 && !this.moeVisible);
      this.elMoeToggleText.textContent = this.moeVisible ? "TRUTH BARS (\xB1MOE): ON" : "SHOW TRUTH BARS (\xB1MOE)";
    }
    toggleMoeTruthBars() {
      const c = this.currentCase();
      this.moeVisible = !this.moeVisible;
      if (this.moeVisible) {
        this.hasInspectedMoe = true;
      }
      playSfx("toggle");
      this.truthBarCanvas.setShowMoe(this.moeVisible);
      this.updateMoeButton();
      this.updateChecklistAndPublish();
      if (this.tutorialStep === 1 && this.moeVisible) {
        this.tutorialStep = 2;
        this.renderBrief(c);
        this.updateChecklistAndPublish();
        if (this.wizardQueue.length > 0) {
          this.openNextConceptWizard();
        }
      }
      this.syncWindowHandle();
    }
    renderSamplePill(c) {
      this.elSamplePillWrap.innerHTML = "";
      if (c.sampleSize < 400) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = this.smallSampleFlagged ? "sample-warn-btn flagged" : "sample-warn-btn";
        btn.innerHTML = this.smallSampleFlagged ? `\u2713 SMALL SAMPLE FLAGGED (n = ${c.sampleSize})` : `\u26A0 SMALL SAMPLE: n = ${c.sampleSize} \u2014 INSPECT`;
        btn.addEventListener("click", () => {
          playSfx("warning");
          this.openSampleBreakdownModal(c);
        });
        this.elSamplePillWrap.appendChild(btn);
      } else {
        const chip = document.createElement("div");
        chip.className = "meta-chip";
        chip.innerHTML = `SAMPLE: <span class="mono">n = ${c.sampleSize.toLocaleString()}</span>`;
        this.elSamplePillWrap.appendChild(chip);
      }
    }
    renderSurveyPanel(c) {
      if (!c.surveyQuestions || c.surveyQuestions.length === 0) {
        this.elSurveyPanel.classList.add("hidden");
        return;
      }
      this.elSurveyPanel.classList.remove("hidden");
      this.elSurveyContainer.innerHTML = "";
      c.surveyQuestions.forEach((q) => {
        const block = document.createElement("div");
        block.className = "survey-q-block";
        const lbl = document.createElement("div");
        lbl.className = "survey-q-label";
        lbl.textContent = q.label;
        block.appendChild(lbl);
        const textWrap = document.createElement("div");
        textWrap.className = "survey-text";
        q.spans.forEach((span) => {
          const el = document.createElement("span");
          el.className = "survey-span";
          if (this.foundBiasIds.has(span.id)) {
            el.classList.add("found");
          }
          el.textContent = span.text;
          el.addEventListener("click", () => {
            if (span.isBias) {
              if (!this.foundBiasIds.has(span.id)) {
                this.foundBiasIds.add(span.id);
                el.classList.add("found");
                playSfx("highlight");
                this.updateBiasCounter(c);
                this.updateChecklistAndPublish();
              }
              this.elBiasFeedback.textContent = `BIAS FOUND ("${span.text}"): ${span.biasReason ?? "Leading or emotional wording!"}`;
            } else {
              playSfx("click", 0.45);
              el.classList.add("neutral-miss");
              setTimeout(() => el.classList.remove("neutral-miss"), 450);
              this.elBiasFeedback.textContent = "That phrase looks neutral \u2014 look for flattering buzzwords, scary labels, or emotional triggers!";
            }
          });
          textWrap.appendChild(el);
        });
        block.appendChild(textWrap);
        this.elSurveyContainer.appendChild(block);
      });
      this.updateBiasCounter(c);
      this.elBiasFeedback.textContent = "Click or tap the leading wording or emotional trigger phrases in the survey text above.";
    }
    updateBiasCounter(c) {
      const found = this.foundBiasIds.size;
      const req = c.requiredBiasCount;
      const done = found >= req;
      this.elBiasCounter.textContent = done ? `\u2713 Bias Exposed (${found}/${req})` : `Biased Phrases: ${found} / ${req}`;
      this.elBiasCounter.className = done ? "check-chip done" : "check-chip todo";
    }
    renderBrief(c) {
      if (this.tutorialStep === 1) {
        this.elBriefSpeaker.textContent = "TUTORIAL STEP 1 OF 2 \u2022 INSPECT TRUTH BARS";
        this.elBriefText.textContent = 'Click "SHOW TRUTH BARS (\xB1MOE)" above the chart to reveal each candidate\u2019s real confidence interval and see if they overlap!';
      } else if (this.tutorialStep === 2) {
        this.elBriefSpeaker.textContent = "TUTORIAL STEP 2 OF 2 \u2022 REWRITE THE HEADLINE";
        this.elBriefText.textContent = "Look at the glowing red OVERLAP zone! Both bars cross from 45.5% to 50.5%. Select the accurate probability-range headline below and click PUBLISH TO AIR.";
      } else {
        this.elBriefSpeaker.textContent = "CHIEF EDITOR NORA VANCE \u2022 DESK BRIEF";
        this.elBriefText.textContent = c.analystBrief;
      }
    }
    renderHeadlines(c) {
      this.elHeadlineList.innerHTML = "";
      c.headlines.forEach((h) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "headline-opt";
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", "false");
        btn.dataset.headlineId = h.id;
        btn.innerHTML = `<span class="opt-radio"></span><span>${escapeHtml(h.text)}</span>`;
        btn.addEventListener("click", () => {
          playSfx("click");
          this.selectedHeadlineId = h.id;
          this.elHeadlineList.querySelectorAll(".headline-opt").forEach((node) => {
            const isSel = node.dataset.headlineId === h.id;
            node.classList.toggle("selected", isSel);
            node.setAttribute("aria-checked", isSel ? "true" : "false");
          });
          this.updateChecklistAndPublish();
        });
        this.elHeadlineList.appendChild(btn);
      });
    }
    updateChecklistAndPublish() {
      const c = this.currentCase();
      const chips = [];
      chips.push(
        this.hasInspectedMoe ? '<span class="check-chip done">\u2713 Truth Bars Checked</span>' : '<span class="check-chip todo">\u25CB Inspect Truth Bars (\xB1MOE)</span>'
      );
      if (c.requiresSmallSampleFlag) {
        chips.push(
          this.smallSampleFlagged ? '<span class="check-chip done">\u2713 Small Sample Flagged</span>' : '<span class="check-chip todo">\u26A0 Click Small Sample Warning</span>'
        );
      }
      if (c.requiresBiasHighlight) {
        const done = this.foundBiasIds.size >= c.requiredBiasCount;
        chips.push(
          done ? `<span class="check-chip done">\u2713 Bias Highlighted (${this.foundBiasIds.size}/${c.requiredBiasCount})</span>` : `<span class="check-chip todo">\u26A0 Highlight Bias (${this.foundBiasIds.size}/${c.requiredBiasCount})</span>`
        );
      }
      this.elChecklistRow.innerHTML = chips.join("");
      this.elPublishBtn.disabled = !this.selectedHeadlineId;
    }
    handlePublish() {
      const c = this.currentCase();
      if (!this.selectedHeadlineId) return;
      const chosen = c.headlines.find((h) => h.id === this.selectedHeadlineId);
      if (!chosen) return;
      if (chosen.isCorrect && c.requiresSmallSampleFlag && !this.smallSampleFlagged) {
        this.applyCredibilityPenalty(
          "Flag the Small Sample First!",
          `Your headline is on the right track, but you didn\u2019t open and flag the flashing Small Sample Warning (n = ${c.sampleSize})! Click the flashing warning pill to log the methodology issue before publishing.`,
          c
        );
        return;
      }
      if (chosen.isCorrect && c.requiresBiasHighlight && this.foundBiasIds.size < c.requiredBiasCount) {
        this.applyCredibilityPenalty(
          "Expose All Biased Phrases First!",
          `You found ${this.foundBiasIds.size} of ${c.requiredBiasCount} biased phrases in the survey questionnaire. Highlight all ${c.requiredBiasCount} leading/emotional phrases so viewers see the proof!`,
          c
        );
        return;
      }
      if (!chosen.isCorrect) {
        this.applyCredibilityPenalty(chosen.feedbackTitle, chosen.feedbackBody, c);
        return;
      }
      playSfx("success");
      this.tutorialStep = 0;
      const basePoints = 200;
      const inspectBonus = this.hasInspectedMoe ? 50 : 0;
      const earned = basePoints + inspectBonus;
      this.score += earned;
      this.completedCases.add(c.id);
      this.updateHud();
      this.persistProgress();
      this.openSuccessModal(c, chosen.text, earned);
    }
    applyCredibilityPenalty(title, body, c) {
      playSfx("error");
      this.credibility = Math.max(0, this.credibility - 20);
      if (!this.moeVisible) {
        this.moeVisible = true;
        this.hasInspectedMoe = true;
        this.truthBarCanvas.setShowMoe(true);
        this.updateMoeButton();
        this.updateChecklistAndPublish();
      }
      this.updateHud();
      this.persistProgress();
      this.syncWindowHandle();
      if (this.credibility <= 0) {
        this.openPenaltyModal(title, body, c, true);
      } else {
        this.openPenaltyModal(title, body, c, false);
      }
    }
    /* ================= MODALS ================= */
    showModal(html, accent = "default") {
      this.modalOpen = true;
      this.elDeskScreen.classList.add("modal-underlay-hidden");
      this.elModalCard.className = accent === "warn" ? "modal-card warn-accent" : accent === "success" ? "modal-card success-accent" : "modal-card";
      this.elModalContent.innerHTML = html;
      this.elModalBackdrop.classList.remove("hidden");
    }
    closeModal() {
      this.modalOpen = false;
      this.elModalBackdrop.classList.add("hidden");
      this.elModalContent.innerHTML = "";
      this.elDeskScreen.classList.remove("modal-underlay-hidden");
    }
    openTutorialWelcomeModal() {
      playSfx("wizard");
      this.showModal(`
      <div class="modal-header">
        <img class="modal-avatar" src="assets/editor_avatar.png" alt="Chief Editor Nora Vance">
        <div>
          <span class="modal-badge">INTERACTIVE TUTORIAL \u2022 WELCOME</span>
          <h3 class="modal-title">Welcome to the CivicPulse Data Desk!</h3>
        </div>
      </div>
      <div class="modal-body">
        <p>Hi! I\u2019m <strong>Nora Vance</strong>, Chief Data Editor. Breaking poll wires are arriving with hyped "horserace" headlines \u2014 your job is to check the real math before they go on air!</p>
        <div class="callout-box">
          <strong>Your 2-Step First Mission:</strong><br>
          1. Click <strong>SHOW TRUTH BARS (\xB1MOE)</strong> to see each candidate\u2019s real probability range.<br>
          2. Pick the accurate headline and hit <strong>PUBLISH TO AIR</strong>!
        </div>
      </div>
      <div class="modal-footer">
        <button id="modal-start-tut" class="btn btn-primary" type="button">LET'S INSPECT CASE 1 \u2192</button>
      </div>
    `);
      document.getElementById("modal-start-tut")?.addEventListener("click", () => {
        playSfx("click");
        this.closeModal();
      });
    }
    openNextConceptWizard() {
      const nextId = this.wizardQueue.shift();
      if (!nextId) return;
      this.seenConcepts.add(nextId);
      const wiz = CONCEPT_WIZARDS[nextId];
      playSfx("wizard");
      const moreCount = this.wizardQueue.length;
      this.showModal(`
      <div class="modal-header">
        <img class="modal-avatar" src="assets/editor_avatar.png" alt="Chief Editor Nora Vance">
        <div>
          <span class="modal-badge">${escapeHtml(wiz.badge)}</span>
          <h3 class="modal-title">${escapeHtml(wiz.title)}</h3>
        </div>
      </div>
      <div class="modal-body">
        <p>${escapeHtml(wiz.plainSummary)}</p>
        <div class="callout-box">
          <strong>Everyday Analogy:</strong> ${escapeHtml(wiz.realWorldAnalogy)}
        </div>
        <div class="callout-box formula">${escapeHtml(wiz.exampleFormula)}</div>
        <p><strong>Pro Tip:</strong> ${escapeHtml(wiz.takeaway)}</p>
      </div>
      <div class="modal-footer">
        <button id="modal-wiz-next" class="btn btn-primary" type="button">
          ${moreCount > 0 ? "NEXT CONCEPT \u2192" : "GOT IT!"}
        </button>
      </div>
    `);
      document.getElementById("modal-wiz-next")?.addEventListener("click", () => {
        playSfx("click");
        this.closeModal();
        if (this.wizardQueue.length > 0) {
          this.openNextConceptWizard();
        }
      });
    }
    openSampleBreakdownModal(c) {
      const ratioPct = Math.min(100, Math.round(c.sampleSize / 1e3 * 100));
      this.showModal(
        `
      <div class="modal-header">
        <img class="modal-avatar" src="assets/editor_avatar.png" alt="Chief Editor Nora Vance">
        <div>
          <span class="modal-badge danger">\u26A0 SAMPLE SIZE BREAKDOWN</span>
          <h3 class="modal-title">Dangerously Small Sample: n = ${c.sampleSize}</h3>
        </div>
      </div>
      <div class="modal-body">
        <p>Reliable regional or national polls typically survey at least <strong>400\u20131,000+ people</strong>. With only <strong>${c.sampleSize}</strong> respondents, the Margin of Error balloons to <strong>\xB1${c.moe.toFixed(1)}%</strong>!</p>
        <div class="sample-compare">
          <div class="compare-row">
            <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;">
              <span style="color:#fda4af;">This Poll (n = ${c.sampleSize})</span>
              <span style="font-family:var(--font-mono);color:#fda4af;">\xB1${c.moe.toFixed(1)}% MOE (Shaky!)</span>
            </div>
            <div class="compare-bar-track">
              <div class="compare-bar-fill" style="width:${Math.max(12, ratioPct)}%;background:var(--coral);"></div>
            </div>
          </div>
          <div class="compare-row">
            <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;">
              <span style="color:#86efac;">Standard Reliable Poll (n = 1,000)</span>
              <span style="font-family:var(--font-mono);color:#86efac;">\xB13.1% MOE (Solid)</span>
            </div>
            <div class="compare-bar-track">
              <div class="compare-bar-fill" style="width:100%;background:var(--emerald);"></div>
            </div>
          </div>
        </div>
        <div class="callout-box">
          <strong>Why it matters:</strong> Huge \xB1${c.moe.toFixed(1)}% error bars mean a big-looking lead can actually be a total toss-up.
        </div>
      </div>
      <div class="modal-footer">
        <button id="modal-flag-sample" class="btn btn-amber" type="button">
          ${this.smallSampleFlagged ? "\u2713 ALREADY FLAGGED \u2014 CLOSE" : "\u26A0 FLAG SMALL SAMPLE & CONTINUE"}
        </button>
      </div>
    `,
        "warn"
      );
      document.getElementById("modal-flag-sample")?.addEventListener("click", () => {
        playSfx("highlight");
        this.smallSampleFlagged = true;
        this.renderSamplePill(c);
        this.updateChecklistAndPublish();
        this.closeModal();
      });
    }
    openPenaltyModal(title, body, c, isGameOver) {
      const rangesHtml = c.options.map((o) => {
        const lo = Math.max(0, o.percent - c.moe).toFixed(1);
        const hi = Math.min(100, o.percent + c.moe).toFixed(1);
        return `<div><strong style="color:${o.color};">${escapeHtml(o.label)}</strong>: ${o.percent}% \xB1 ${c.moe.toFixed(1)}% \u2192 <span style="font-family:var(--font-mono);">${lo}%\u2013${hi}%</span></div>`;
      }).join("");
      this.showModal(
        `
      <div class="modal-header">
        <img class="modal-avatar" src="assets/editor_avatar.png" alt="Chief Editor Nora Vance">
        <div>
          <span class="modal-badge danger">CREDIBILITY PENALTY \u2022 -20%</span>
          <h3 class="modal-title">${escapeHtml(title)}</h3>
        </div>
      </div>
      <div class="modal-body">
        <p>${escapeHtml(body)}</p>
        <div class="callout-box">
          <strong>Truth Bar &amp; Methodology Breakdown:</strong><br>
          ${rangesHtml}
          <div style="margin-top:6px;color:#fde68a;">${escapeHtml(c.breakdownSummary)}</div>
        </div>
      </div>
      <div class="modal-footer">
        <button id="modal-penalty-ok" class="btn btn-primary" type="button">
          ${isGameOver ? "VIEW BROADCAST REPORT" : "REVISE HEADLINE"}
        </button>
      </div>
    `,
        "warn"
      );
      document.getElementById("modal-penalty-ok")?.addEventListener("click", () => {
        playSfx("click");
        this.closeModal();
        if (isGameOver) {
          this.finishRun(false);
        }
      });
    }
    openSuccessModal(c, publishedHeadline, earned) {
      const isLast = this.caseIndex >= POLL_CASES.length - 1;
      this.showModal(
        `
      <div class="modal-header">
        <img class="modal-avatar" src="assets/editor_avatar.png" alt="Chief Editor Nora Vance">
        <div>
          <span class="modal-badge success">ON AIR \u2022 +${earned} PTS</span>
          <h3 class="modal-title">Accurate Broadcast Published!</h3>
        </div>
      </div>
      <div class="modal-body">
        <div class="on-air-preview">
          <div class="on-air-tag">\u25CF CIVICPULSE VERIFIED HEADLINE</div>
          <div class="on-air-headline">${escapeHtml(publishedHeadline)}</div>
        </div>
        <p>${escapeHtml(c.successNote)}</p>
      </div>
      <div class="modal-footer">
        <button id="modal-next-case" class="btn btn-primary" type="button">
          ${isLast ? "VIEW FINAL BROADCAST REPORT \u2192" : `NEXT POLL CASE (${this.caseIndex + 2}/${POLL_CASES.length}) \u2192`}
        </button>
      </div>
    `,
        "success"
      );
      document.getElementById("modal-next-case")?.addEventListener("click", () => {
        playSfx("broadcast");
        this.closeModal();
        if (isLast) {
          this.finishRun(true);
        } else {
          this.loadCase(this.caseIndex + 1, false);
          this.persistProgress();
        }
      });
    }
    openGlossaryModal() {
      const items = Object.values(CONCEPT_WIZARDS).map(
        (w) => `
        <div class="callout-box" style="margin-bottom:10px;">
          <strong style="color:var(--cyan);">${escapeHtml(w.title)}</strong><br>
          <span>${escapeHtml(w.plainSummary)}</span><br>
          <span style="font-family:var(--font-mono);font-size:12px;color:#fde68a;">${escapeHtml(w.exampleFormula)}</span>
        </div>`
      ).join("");
      this.showModal(`
      <div class="modal-header">
        <div>
          <span class="modal-badge">PLAIN-LANGUAGE FIELD GUIDE</span>
          <h3 class="modal-title">Poll &amp; Chart Literacy Glossary</h3>
        </div>
      </div>
      <div class="modal-body">${items}</div>
      <div class="modal-footer">
        <button id="modal-guide-close" data-esc-close="true" class="btn btn-primary" type="button">BACK TO DESK</button>
      </div>
    `);
      document.getElementById("modal-guide-close")?.addEventListener("click", () => {
        playSfx("click");
        this.closeModal();
      });
    }
    finishRun(won) {
      deleteState(SAVE_KEY).catch(() => void 0);
      this.hasSavedRun = false;
      this.elBtnContinue.classList.add("hidden");
      this.persistProgress();
      const rank = getRank(this.score);
      this.elEndBadge.textContent = won ? "BROADCAST COMPLETE \u2022 ALL 8 CASES VERIFIED" : "BROADCAST SUSPENDED \u2022 CREDIBILITY DEPLETED";
      this.elEndTitle.innerHTML = won ? "NEWSROOM <span>MASTERED!</span>" : "CREDIBILITY <span>LOST</span>";
      this.elEndSubtitle.textContent = won ? "Outstanding data journalism! You busted horserace hype, read margin-of-error truth bars, caught tiny samples, and exposed survey bias like a pro." : "Your newsroom credibility hit 0% after publishing misleading headlines. Review the Truth Bars (\xB1MOE) and methodology clues, then jump back on the desk!";
      this.elEndScore.textContent = `${this.score}`;
      this.elEndCred.textContent = `${this.credibility}%`;
      this.elEndRank.textContent = rank;
      this.showScreen(won ? "victory" : "gameover");
    }
    /* ================= LOOP & WINDOW.GAME HANDLE ================= */
    loop = (now) => {
      const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastTime) / 1e3));
      this.lastTime = now;
      if (!this.paused) {
        this.step(dt);
      }
      this.rafId = requestAnimationFrame(this.loop);
    };
    step(dt) {
      this.backdropCanvas.tick(dt);
      if (this.screen === "playing") {
        this.truthBarCanvas.tick(dt);
      }
    }
    registerWindowHandle() {
      const handle = {
        state: this.buildHandleState(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds / 0.016));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.step(dt);
          }
          this.syncWindowHandle();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastTime = performance.now();
        }
      };
      window.game = handle;
    }
    buildHandleState() {
      const rank = getRank(this.score);
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.ceil(this.credibility / 20),
        credibility: this.credibility,
        caseIndex: this.caseIndex,
        totalCases: POLL_CASES.length,
        rank,
        tutorialStep: this.tutorialStep,
        moeVisible: this.moeVisible,
        player: {
          rank,
          credibility: this.credibility,
          score: this.score
        }
      };
    }
    syncWindowHandle() {
      if (window.game) {
        window.game.state = this.buildHandleState();
      }
    }
  };
  async function bootstrap() {
    try {
      await document.fonts.ready;
    } catch {
    }
    new MarginOfTruthGame();
  }
  bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvZGF0YS9jYXNlcy50cyIsICIuLi9zcmMvZGF0YS9jb25jZXB0cy50cyIsICIuLi9zcmMvY2hhcnRzL1RydXRoQmFyQ2FudmFzLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IFBvbGxDYXNlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgUE9MTF9DQVNFUzogUG9sbENhc2VbXSA9IFtcbiAge1xuICAgIGlkOiAnY2FzZV8xX21heW9yX3RpZScsXG4gICAgY2FzZU51bWJlcjogMSxcbiAgICBjYXRlZ29yeTogJ0VMRUNUSU9OIFBPTEwnLFxuICAgIHRpdGxlOiAnTWV0cm8gQ2l0eSBNYXlvcmFsIFJhY2UnLFxuICAgIG91dGxldDogJ0NpdmljUHVsc2UgTWV0cm8gRGVzaycsXG4gICAgaHlwZWRIZWFkbGluZTogJ0xJTiBTVVJHRVMgQUhFQUQgSU4gTUFZT1JBTCBSQUNFIScsXG4gICAgc2FtcGxlU2l6ZTogODAwLFxuICAgIG1vZTogMy41LFxuICAgIHBvcHVsYXRpb25MYWJlbDogJ0xpa2VseSBWb3RlcnMnLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICdsaW4nLCBsYWJlbDogJ01heWEgTGluJywgcGFydHlPclRhZzogJ0NpdmljIENvYWxpdGlvbicsIHBlcmNlbnQ6IDQ5LCBjb2xvcjogJyMzOGJkZjgnIH0sXG4gICAgICB7IGlkOiAnYnJvb2tzJywgbGFiZWw6ICdEZXZvbiBCcm9va3MnLCBwYXJ0eU9yVGFnOiAnTWV0cm8gRm9yd2FyZCcsIHBlcmNlbnQ6IDQ3LCBjb2xvcjogJyNmNTllMGInIH0sXG4gICAgXSxcbiAgICBpc1N0YXRpc3RpY2FsVGllOiB0cnVlLFxuICAgIHJlcXVpcmVzU21hbGxTYW1wbGVGbGFnOiBmYWxzZSxcbiAgICByZXF1aXJlc0JpYXNIaWdobGlnaHQ6IGZhbHNlLFxuICAgIHJlcXVpcmVkQmlhc0NvdW50OiAwLFxuICAgIGludHJvQ29uY2VwdHM6IFsnbWFyZ2luX29mX2Vycm9yJywgJ292ZXJsYXBfdGllJ10sXG4gICAgdHV0b3JpYWxNb2RlOiB0cnVlLFxuICAgIGFuYWx5c3RCcmllZjpcbiAgICAgICdNYXlhIExpbiBzaG93cyA0OSUgYW5kIERldm9uIEJyb29rcyBzaG93cyA0NyUgaW4gYSBwb2xsIG9mIDgwMCBsaWtlbHkgdm90ZXJzIChcdTAwQjEzLjUlIE1PRSkuIFR1cm4gb24gdGhlIFRydXRoIEJhcnMgKFx1MDBCMU1PRSkgdG8gY2hlY2sgaWYgdGhlaXIgcmFuZ2VzIG92ZXJsYXAhJyxcbiAgICBzdWNjZXNzTm90ZTpcbiAgICAgICdHcmVhdCBjYXRjaCEgQmVjYXVzZSA0NS41JVx1MjAxMzUyLjUlIGFuZCA0My41JVx1MjAxMzUwLjUlIG92ZXJsYXAgaGVhdmlseSwgY2FsbGluZyBhIDItcG9pbnQgZ2FwIGEgXCJTVVJHRVwiIG1pc2xlYWRzIHZpZXdlcnMuJyxcbiAgICBicmVha2Rvd25TdW1tYXJ5OlxuICAgICAgJ01heWEgTGluXHUyMDE5cyB0cnVlIHJhbmdlIGlzIDQ1LjUlXHUyMDEzNTIuNSUsIHdoaWxlIERldm9uIEJyb29rc1x1MjAxOXMgaXMgNDMuNSVcdTIwMTM1MC41JS4gU2luY2UgdGhvc2UgYmFycyBvdmVybGFwIGZyb20gNDUuNSUgdG8gNTAuNSUsIHRoaXMgcmFjZSBpcyBhIHN0YXRpc3RpY2FsIGRlYWQgaGVhdCEnLFxuICAgIGhlYWRsaW5lczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MxX2gxJyxcbiAgICAgICAgdGV4dDogJ0xpbiBTdXJnZXMgUGFzdCBCcm9va3MgYnkgMiBQb2ludHMgaW4gTGF0ZXN0IE1ldHJvIFBvbGwnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmbGF3VGFnOiAnaHlwZScsXG4gICAgICAgIGZlZWRiYWNrVGl0bGU6ICdXYXRjaCBPdXQgZm9yIEhvcnNlcmFjZSBIeXBlIScsXG4gICAgICAgIGZlZWRiYWNrQm9keTpcbiAgICAgICAgICAnQSAyLXBvaW50IGRpZmZlcmVuY2UgKDQ5JSB2cy4gNDclKSBpcyBzbWFsbGVyIHRoYW4gdGhlIFx1MDBCMTMuNSUgbWFyZ2luIG9mIGVycm9yLiBUaGF0IG1lYW5zIGVpdGhlciBjYW5kaWRhdGUgY291bGQgYWN0dWFsbHkgYmUgYWhlYWQhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfaDInLFxuICAgICAgICB0ZXh0OiAnTWV0cm8gTWF5b3JhbCBSYWNlIGluIFN0YXRpc3RpY2FsIERlYWQgSGVhdCAoTGluIDQ1LjUlXHUyMDEzNTIuNSUsIEJyb29rcyA0My41JVx1MjAxMzUwLjUlKScsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmxhd1RhZzogJ2FjY3VyYXRlJyxcbiAgICAgICAgZmVlZGJhY2tUaXRsZTogJ0Jyb2FkY2FzdCBBcHByb3ZlZCEnLFxuICAgICAgICBmZWVkYmFja0JvZHk6XG4gICAgICAgICAgJ1lvdSByZXBsYWNlZCBoeXBlIHdpdGggY2xlYXIgcHJvYmFiaWxpdHkgcmFuZ2VzIGFuZCBhY2N1cmF0ZWx5IGNhbGxlZCBpdCBhIHN0YXRpc3RpY2FsIGRlYWQgaGVhdC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9oMycsXG4gICAgICAgIHRleHQ6ICdCcm9va3MgQ29sbGFwc2VzIEJlaGluZCBMaW4gYXMgVm90ZXJzIERlY2lkZSBNZXRybyBSYWNlJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmxhd1RhZzogJ2h5cGUnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnRXhhZ2dlcmF0ZWQgRnJhbWluZyEnLFxuICAgICAgICBmZWVkYmFja0JvZHk6XG4gICAgICAgICAgJ1dpdGggb3ZlcmxhcHBpbmcgY29uZmlkZW5jZSBpbnRlcnZhbHMgKDQ1LjUlXHUyMDEzNTIuNSUgdnMuIDQzLjUlXHUyMDEzNTAuNSUpLCB0aGVyZSBpcyBubyBldmlkZW5jZSBvZiBhIGNvbGxhcHNlIG9yIGRlY2lzaXZlIGxlYWQuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV8yX3NjaG9vbF9zdGFydCcsXG4gICAgY2FzZU51bWJlcjogMixcbiAgICBjYXRlZ29yeTogJ0NJVklDIFJFRkVSRU5EVU0nLFxuICAgIHRpdGxlOiAnT2FrcmlkZ2UgTGF0ZXIgU2Nob29sIFN0YXJ0LVRpbWUgVm90ZScsXG4gICAgb3V0bGV0OiAnT2FrcmlkZ2UgQ29tbXVuaXR5IFB1bHNlJyxcbiAgICBoeXBlZEhlYWRsaW5lOiAnVk9URVJTIERJVklERUQgSU4gTkFJTC1CSVRFUiBTQ0hPT0wgU1RBUlQgVk9URT8nLFxuICAgIHNhbXBsZVNpemU6IDEwMDAsXG4gICAgbW9lOiAzLjEsXG4gICAgcG9wdWxhdGlvbkxhYmVsOiAnTGlrZWx5IERpc3RyaWN0IFZvdGVycycsXG4gICAgb3B0aW9uczogW1xuICAgICAgeyBpZDogJ2xhdGVyJywgbGFiZWw6ICdTdGFydCBhdCA4OjMwIEFNJywgcGFydHlPclRhZzogJ1llcyBWb3RlJywgcGVyY2VudDogNTgsIGNvbG9yOiAnIzIyYzU1ZScgfSxcbiAgICAgIHsgaWQ6ICdrZWVwJywgbGFiZWw6ICdLZWVwIDc6MzAgQU0nLCBwYXJ0eU9yVGFnOiAnTm8gVm90ZScsIHBlcmNlbnQ6IDQwLCBjb2xvcjogJyNhNzhiZmEnIH0sXG4gICAgXSxcbiAgICBpc1N0YXRpc3RpY2FsVGllOiBmYWxzZSxcbiAgICByZXF1aXJlc1NtYWxsU2FtcGxlRmxhZzogZmFsc2UsXG4gICAgcmVxdWlyZXNCaWFzSGlnaGxpZ2h0OiBmYWxzZSxcbiAgICByZXF1aXJlZEJpYXNDb3VudDogMCxcbiAgICBpbnRyb0NvbmNlcHRzOiBbJ2NsZWFyX2xlYWQnXSxcbiAgICBhbmFseXN0QnJpZWY6XG4gICAgICAnUGFyZW50cyBhbmQgcmVzaWRlbnRzIHdlaWdoZWQgaW4gb24gbW92aW5nIGhpZ2ggc2Nob29sIHN0YXJ0IHRpbWVzIGZyb20gNzozMCBBTSB0byA4OjMwIEFNIChuID0gMSwwMDAsIFx1MDBCMTMuMSUgTU9FKS4gQ2hlY2sgaWYgdGhlIFRydXRoIEJhcnMgb3ZlcmxhcCBvciBjbGVhcmx5IHNlcGFyYXRlIScsXG4gICAgc3VjY2Vzc05vdGU6XG4gICAgICAnU3BvdCBvbiEgRXZlbiBhdCB0aGUgbG93ZXN0IGVuZCBvZiBZZXMgKDU0LjklKSBhbmQgaGlnaGVzdCBlbmQgb2YgTm8gKDQzLjElKSwgdGhlcmUgaXMgYW4gMTEuOC1wb2ludCBjbGVhciBnYXAuIFRoYXQgaXMgYSByZWFsIGxlYWQhJyxcbiAgICBicmVha2Rvd25TdW1tYXJ5OlxuICAgICAgJ1N0YXJ0IGF0IDg6MzAgQU0gcmFuZ2VzIGZyb20gNTQuOSVcdTIwMTM2MS4xJSwgd2hpbGUgS2VlcCA3OjMwIEFNIHJhbmdlcyBmcm9tIDM2LjklXHUyMDEzNDMuMSUuIFRoZSBiYXJzIGRvIE5PVCBvdmVybGFwLCBzaG93aW5nIGEgY2xlYXIgbGVhZCBmb3IgdGhlIGxhdGVyIHN0YXJ0IHRpbWUuJyxcbiAgICBoZWFkbGluZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl9oMScsXG4gICAgICAgIHRleHQ6ICdPYWtyaWRnZSBTY2hvb2wgU3RhcnQgVm90ZSBJcyBUb28gQ2xvc2UgdG8gQ2FsbCBEdWUgdG8gTWFyZ2luIG9mIEVycm9yJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmxhd1RhZzogJ3dyb25nX21hdGgnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnQ2hlY2sgdGhlIEdhcCBCZXR3ZWVuIEJhcnMhJyxcbiAgICAgICAgZmVlZGJhY2tCb2R5OlxuICAgICAgICAgICdIZXJlIDU0LjklXHUyMDEzNjEuMSUgYW5kIDM2LjklXHUyMDEzNDMuMSUgZG8gTk9UIG92ZXJsYXAgYXQgYWxsLiBOb3QgZXZlcnkgcG9sbCBpcyBhIHRpZSBcdTIwMTQgdGhpcyBvbmUgc2hvd3MgYSBjbGVhciBzdGF0aXN0aWNhbCBsZWFkIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyX2gyJyxcbiAgICAgICAgdGV4dDogJ0xhdGVyIFNjaG9vbCBTdGFydCBIb2xkcyBDbGVhciBMZWFkIGluIE9ha3JpZGdlICg1NC45JVx1MjAxMzYxLjElIHZzLiAzNi45JVx1MjAxMzQzLjElKScsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmxhd1RhZzogJ2FjY3VyYXRlJyxcbiAgICAgICAgZmVlZGJhY2tUaXRsZTogJ0FjY3VyYXRlIERhdGEgSm91cm5hbGlzbSEnLFxuICAgICAgICBmZWVkYmFja0JvZHk6XG4gICAgICAgICAgJ0NsZWFuIHNlcGFyYXRpb24gYmV0d2VlbiB0aGUgY29uZmlkZW5jZSBpbnRlcnZhbHMgY29uZmlybXMgYSByZWFsIGxlYWQsIGFuZCByZXBvcnRpbmcgdGhlIGV4YWN0IHJhbmdlcyBrZWVwcyB2aWV3ZXJzIGluZm9ybWVkLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyX2gzJyxcbiAgICAgICAgdGV4dDogJzEwMCUgb2YgT2FrcmlkZ2UgRmFtaWxpZXMgQWdyZWUgb24gODozMCBBTSBTY2hvb2wgU3RhcnQnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmbGF3VGFnOiAnaHlwZScsXG4gICAgICAgIGZlZWRiYWNrVGl0bGU6ICdPdmVyc3RhdGVkIENvbmNsdXNpb24hJyxcbiAgICAgICAgZmVlZGJhY2tCb2R5OlxuICAgICAgICAgICc1OCUgXHUwMEIxIDMuMSUgaXMgYSBjbGVhciBtYWpvcml0eSBsZWFkLCBub3QgdW5hbmltb3VzIGFncmVlbWVudCBcdTIwMTQgcm91Z2hseSAzNyUgdG8gNDMlIHN0aWxsIHByZWZlciBrZWVwaW5nIDc6MzAgQU0uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV8zX3NuYWNrX3NtYWxsX24nLFxuICAgIGNhc2VOdW1iZXI6IDMsXG4gICAgY2F0ZWdvcnk6ICdDT05TVU1FUiBQT0xMJyxcbiAgICB0aXRsZTogJ05hdGlvbmFsIFRlZW4gU25hY2sgU2hvd2Rvd24nLFxuICAgIG91dGxldDogJ1RyZW5kV2F0Y2ggV2lyZScsXG4gICAgaHlwZWRIZWFkbGluZTogXCJDUlVOQ0gtTydTIERPTUlOQVRFIFRFRU4gU05BQ0sgTUFSS0VUIVwiLFxuICAgIHNhbXBsZVNpemU6IDEyMCxcbiAgICBtb2U6IDguOSxcbiAgICBwb3B1bGF0aW9uTGFiZWw6ICdUZWVuIFNob3BwZXJzJyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7IGlkOiAnY3J1bmNob3MnLCBsYWJlbDogXCJDcnVuY2gtTydzXCIsIHBhcnR5T3JUYWc6ICdCcmFuZCBBJywgcGVyY2VudDogNTMsIGNvbG9yOiAnI2Y1OWUwYicgfSxcbiAgICAgIHsgaWQ6ICdzb2xhcicsIGxhYmVsOiAnU29sYXIgQ2hpcHMnLCBwYXJ0eU9yVGFnOiAnQnJhbmQgQicsIHBlcmNlbnQ6IDQ1LCBjb2xvcjogJyMzOGJkZjgnIH0sXG4gICAgXSxcbiAgICBpc1N0YXRpc3RpY2FsVGllOiB0cnVlLFxuICAgIHJlcXVpcmVzU21hbGxTYW1wbGVGbGFnOiB0cnVlLFxuICAgIHJlcXVpcmVzQmlhc0hpZ2hsaWdodDogZmFsc2UsXG4gICAgcmVxdWlyZWRCaWFzQ291bnQ6IDAsXG4gICAgaW50cm9Db25jZXB0czogWydzbWFsbF9zYW1wbGUnXSxcbiAgICBhbmFseXN0QnJpZWY6XG4gICAgICBcIkEgc25hY2sgY29tcGFueSdzIFBSIHdpcmUgY2xhaW1zIENydW5jaC1PJ3MgY3J1c2hlZCBTb2xhciBDaGlwcyAoNTMlIHRvIDQ1JSkuIExvb2sgY2xvc2VseSBhdCB0aGUgZmxhc2hpbmcgU2FtcGxlIFNpemUgV2FybmluZyAobiA9IDEyMCkgYW5kIGluc3BlY3QgdGhlIG1hc3NpdmUgXHUwMEIxOC45JSBUcnV0aCBCYXJzIVwiLFxuICAgIHN1Y2Nlc3NOb3RlOlxuICAgICAgJ1NoYXJwIGV5ZSEgV2l0aCBvbmx5IDEyMCByZXNwb25kZW50cywgdGhlIFx1MDBCMTguOSUgZXJyb3IgYmFycyBzdHJldGNoIGZyb20gNDQuMSVcdTIwMTM2MS45JSB2cy4gMzYuMSVcdTIwMTM1My45JSBcdTIwMTQgYSBodWdlIG92ZXJsYXAgdGhhdCBwcm92ZXMgbm90aGluZy4nLFxuICAgIGJyZWFrZG93blN1bW1hcnk6XG4gICAgICAnU2FtcGxlIHNpemUgbiA9IDEyMCBpcyBmYXIgYmVsb3cgdGhlIDQwMCBtaW5pbXVtIGZvciByZWxpYWJsZSByZWdpb25hbC9uYXRpb25hbCBwb2xsaW5nLCBjcmVhdGluZyBhIFx1MDBCMTguOSUgbWFyZ2luIG9mIGVycm9yIGFuZCB3aWRlIG92ZXJsYXAgKDQ0LjElXHUyMDEzNjEuOSUgdnMuIDM2LjElXHUyMDEzNTMuOSUpLicsXG4gICAgaGVhZGxpbmVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzNfaDEnLFxuICAgICAgICB0ZXh0OiBcIkNydW5jaC1PJ3MgQ3J1c2ggU29sYXIgQ2hpcHMgYnkgOCBQb2ludHMgQW1vbmcgVGVlbnNcIixcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmxhd1RhZzogJ21pc3NlZF9zYW1wbGUnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnVGlueSBTYW1wbGUgU2l6ZSBBbGVydCEnLFxuICAgICAgICBmZWVkYmFja0JvZHk6XG4gICAgICAgICAgJ0FuIDgtcG9pbnQgbGVhZCBzb3VuZHMgYmlnIHVudGlsIHlvdSBzZWUgbiA9IDEyMCBhbmQgXHUwMEIxOC45JSBNT0UhIFRoZSBlcnJvciBiYXJzIG92ZXJsYXAgZnJvbSA0NC4xJSB0byA1My45JS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19oMicsXG4gICAgICAgIHRleHQ6IFwiVGlueSBTYW1wbGUgKG49MTIwKSBMZWF2ZXMgU25hY2sgUG9sbCBJbmNvbmNsdXNpdmUgKENydW5jaC1PJ3MgNDQuMSVcdTIwMTM2MS45JSwgU29sYXIgMzYuMSVcdTIwMTM1My45JSlcIixcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmbGF3VGFnOiAnYWNjdXJhdGUnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnTWV0aG9kb2xvZ3kgTWFzdGVyZWQhJyxcbiAgICAgICAgZmVlZGJhY2tCb2R5OlxuICAgICAgICAgICdZb3UgZmxhZ2dlZCB0aGUgZGFuZ2Vyb3VzbHkgc21hbGwgc2FtcGxlIHNpemUgYW5kIHNob3dlZCB0aGUgd2lkZSB1bmNlcnRhaW50eSByYW5nZXMgaW5zdGVhZCBvZiByZXBlYXRpbmcgUFIgaHlwZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19oMycsXG4gICAgICAgIHRleHQ6IFwiU29sYXIgQ2hpcHMgT2ZmaWNpYWxseSBBaGVhZCBvZiBDcnVuY2gtTydzIE5hdGlvbndpZGVcIixcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmxhd1RhZzogJ3dyb25nX21hdGgnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnTmVpdGhlciBCcmFuZCBIYXMgYSBQcm92ZW4gTGVhZCEnLFxuICAgICAgICBmZWVkYmFja0JvZHk6XG4gICAgICAgICAgJ0JlY2F1c2UgdGhlIHNhbXBsZSBpcyB0aW55IChuID0gMTIwLCBcdTAwQjE4LjklKSwgdGhlIHBvbGwgaXMgaW5jb25jbHVzaXZlIFx1MjAxNCB3ZSBjYW5ub3QgZGVjbGFyZSBlaXRoZXIgYnJhbmQgdGhlIHdpbm5lci4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzRfcGFya19iaWFzJyxcbiAgICBjYXNlTnVtYmVyOiA0LFxuICAgIGNhdGVnb3J5OiAnQ0lWSUMgUkVGRVJFTkRVTScsXG4gICAgdGl0bGU6ICdHcmVlbndheSBQYXJrIFJlbm92YXRpb24gU3VydmV5JyxcbiAgICBvdXRsZXQ6ICdIYXJib3J2aWV3IFBvbGwgR3JvdXAnLFxuICAgIGh5cGVkSGVhZGxpbmU6ICdPVkVSV0hFTE1JTkcgTEFORFNMSURFIEZPUiBHUkVFTldBWSBQQVJLIFBMQU4hJyxcbiAgICBzYW1wbGVTaXplOiA5MDAsXG4gICAgbW9lOiAzLjMsXG4gICAgcG9wdWxhdGlvbkxhYmVsOiAnQ2l0eSBSZXNpZGVudHMnLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICdhcHByb3ZlJywgbGFiZWw6ICdBcHByb3ZlIFBsYW4nLCBwYXJ0eU9yVGFnOiAnU3VwcG9ydCcsIHBlcmNlbnQ6IDYyLCBjb2xvcjogJyMyMmM1NWUnIH0sXG4gICAgICB7IGlkOiAnb3Bwb3NlJywgbGFiZWw6ICdPcHBvc2UgUGxhbicsIHBhcnR5T3JUYWc6ICdPcHBvc2UnLCBwZXJjZW50OiAzNCwgY29sb3I6ICcjZjQzZjVlJyB9LFxuICAgIF0sXG4gICAgaXNTdGF0aXN0aWNhbFRpZTogZmFsc2UsXG4gICAgcmVxdWlyZXNTbWFsbFNhbXBsZUZsYWc6IGZhbHNlLFxuICAgIHJlcXVpcmVzQmlhc0hpZ2hsaWdodDogdHJ1ZSxcbiAgICByZXF1aXJlZEJpYXNDb3VudDogMyxcbiAgICBpbnRyb0NvbmNlcHRzOiBbJ2xlYWRpbmdfYmlhcyddLFxuICAgIHN1cnZleVF1ZXN0aW9uczogW1xuICAgICAge1xuICAgICAgICBsYWJlbDogJ1NVUlZFWSBRVUVTVElPTicsXG4gICAgICAgIHNwYW5zOiBbXG4gICAgICAgICAgeyBpZDogJ3E0XzEnLCB0ZXh0OiAnRG8geW91IHN1cHBvcnQgdGhlICcsIGlzQmlhczogZmFsc2UgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3E0X2IxJyxcbiAgICAgICAgICAgIHRleHQ6ICd2aXNpb25hcnkgbmV3JyxcbiAgICAgICAgICAgIGlzQmlhczogdHJ1ZSxcbiAgICAgICAgICAgIGJpYXNSZWFzb246ICdGbGF0dGVyaW5nIGJ1enp3b3JkcyBudWRnZSByZXNwb25kZW50cyB0b3dhcmQgc2F5aW5nIFllcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgeyBpZDogJ3E0XzInLCB0ZXh0OiAnIEdyZWVud2F5IFBhcmsgdGhhdCB3aWxsICcsIGlzQmlhczogZmFsc2UgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3E0X2IyJyxcbiAgICAgICAgICAgIHRleHQ6ICdrZWVwIG5laWdoYm9yaG9vZCBmYW1pbGllcyBzYWZlJyxcbiAgICAgICAgICAgIGlzQmlhczogdHJ1ZSxcbiAgICAgICAgICAgIGJpYXNSZWFzb246ICdFbW90aW9uYWwgdHJpZ2dlciBsaW5raW5nIHRoZSBwcm9wb3NhbCB0byBmYW1pbHkgc2FmZXR5IHdpdGhvdXQgbWVudGlvbmluZyBjb3N0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7IGlkOiAncTRfMycsIHRleHQ6ICcsIG9yIGRvIHlvdSBwcmVmZXIgbGVhdmluZyBhICcsIGlzQmlhczogZmFsc2UgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3E0X2IzJyxcbiAgICAgICAgICAgIHRleHQ6ICdydW5kb3duIGV5ZXNvcmUgbG90JyxcbiAgICAgICAgICAgIGlzQmlhczogdHJ1ZSxcbiAgICAgICAgICAgIGJpYXNSZWFzb246ICdMb2FkZWQgbmVnYXRpdmUgbGFiZWwgbWFrZXMgdGhlIG9wcG9zaW5nIGNob2ljZSBzb3VuZCB1bnJlYXNvbmFibGUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHsgaWQ6ICdxNF80JywgdGV4dDogJyBzaXR0aW5nIGVtcHR5PycsIGlzQmlhczogZmFsc2UgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBhbmFseXN0QnJpZWY6XG4gICAgICAnVGhlIG51bWJlcnMgbG9vayBsaWtlIGEgaHVnZSBsZWFkICg2MiUgdnMuIDM0JSwgbiA9IDkwMCkuIEJlZm9yZSB5b3UgcHVibGlzaCwgaW5zcGVjdCB0aGUgU3VydmV5IFF1ZXN0aW9ubmFpcmUgYmVsb3cgYW5kIGNsaWNrIGFsbCAzIGxlYWRpbmcgb3IgZW1vdGlvbmFsIHBocmFzZXMhJyxcbiAgICBzdWNjZXNzTm90ZTpcbiAgICAgICdCcmlsbGlhbnQgcmVwb3J0aW5nISBFdmVuIHdpdGggbiA9IDkwMCBhbmQgc2VwYXJhdGVkIGVycm9yIGJhcnMsIGhlYXZpbHkgbG9hZGVkIHdvcmRpbmcgaW5mbGF0ZXMgc3VwcG9ydCBhbmQgbWFrZXMgdGhlIHBvbGwgdW5yZWxpYWJsZS4nLFxuICAgIGJyZWFrZG93blN1bW1hcnk6XG4gICAgICAnVGhlIHN1cnZleSB1c2VkIDMgbG9hZGVkIHBocmFzZXMgKFwidmlzaW9uYXJ5IG5ld1wiLCBcImtlZXAgbmVpZ2hib3Job29kIGZhbWlsaWVzIHNhZmVcIiwgXCJydW5kb3duIGV5ZXNvcmUgbG90XCIpIHRoYXQgcHVzaGVkIHBlb3BsZSB0byBzYXkgQXBwcm92ZS4nLFxuICAgIGhlYWRsaW5lczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M0X2gxJyxcbiAgICAgICAgdGV4dDogJ0dyZWVud2F5IFBhcmsgV2lucyBNYXNzaXZlIExhbmRzbGlkZSBBcHByb3ZhbCAoNTguNyVcdTIwMTM2NS4zJSknLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmbGF3VGFnOiAnbWlzc2VkX2JpYXMnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnQmlhc2VkIFdvcmRpbmcgQ2F1Z2h0IScsXG4gICAgICAgIGZlZWRiYWNrQm9keTpcbiAgICAgICAgICAnRXZlbiB0aG91Z2ggdGhlIGVycm9yIGJhcnMgZG8gbm90IG92ZXJsYXAsIHRoZSBzdXJ2ZXkgcXVlc3Rpb24gdXNlZCBsb2FkZWQgZW1vdGlvbmFsIGxhbmd1YWdlIHRoYXQgdW5mYWlybHkgaW5mbGF0ZWQgdGhlIFwiQXBwcm92ZVwiIG51bWJlci4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNF9oMicsXG4gICAgICAgIHRleHQ6ICdQYXJrIFBvbGwgU2hvd3MgNTguNyVcdTIwMTM2NS4zJSBTdXBwb3J0LCBCdXQgSGVhdmlseSBMb2FkZWQgV29yZGluZyBTa2V3cyBSZXN1bHRzJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmbGF3VGFnOiAnYWNjdXJhdGUnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnQmlhcyBFeHBvc2VkIScsXG4gICAgICAgIGZlZWRiYWNrQm9keTpcbiAgICAgICAgICAnUmVwb3J0aW5nIGJvdGggdGhlIHJhbmdlIEFORCB0aGUgYmlhc2VkIHN1cnZleSB3b3JkaW5nIGdpdmVzIHJlYWRlcnMgdGhlIGZ1bGwgdHJ1dGggaW5zdGVhZCBvZiBmYWxsaW5nIGZvciBhIHB1c2ggcG9sbC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNF9oMycsXG4gICAgICAgIHRleHQ6ICdQYXJrIFBvbGwgQ2FuY2VsbGVkIEJlY2F1c2UgU2FtcGxlIFNpemUgV2FzIFRvbyBTbWFsbCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZsYXdUYWc6ICd3cm9uZ19tYXRoJyxcbiAgICAgICAgZmVlZGJhY2tUaXRsZTogJ0NoZWNrIHRoZSBSZWFsIEZsYXchJyxcbiAgICAgICAgZmVlZGJhY2tCb2R5OlxuICAgICAgICAgICdUaGUgc2FtcGxlIHNpemUgaGVyZSAobiA9IDkwMCwgXHUwMEIxMy4zJSkgaXMgYWN0dWFsbHkgc29saWQuIFRoZSByZWFsIGZsYXcgaXMgdGhlIGxlYWRpbmcsIGVtb3Rpb25hbGx5IGxvYWRlZCB3b3JkaW5nIGluIHRoZSBxdWVzdGlvbm5haXJlIScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfNV90cmFuc2l0X29yZGVyJyxcbiAgICBjYXNlTnVtYmVyOiA1LFxuICAgIGNhdGVnb3J5OiAnQ0lWSUMgUkVGRVJFTkRVTScsXG4gICAgdGl0bGU6ICdCYXl2aWV3IDElIFRyYW5zaXQgVGF4IFBvbGwnLFxuICAgIG91dGxldDogJ01ldHJvIENvbW11dGVyIFN1cnZleScsXG4gICAgaHlwZWRIZWFkbGluZTogJ1JFU0lERU5UUyBERU1BTkQgTkVXIDElIFRSQU5TSVQgVEFYIScsXG4gICAgc2FtcGxlU2l6ZTogODUwLFxuICAgIG1vZTogMy40LFxuICAgIHBvcHVsYXRpb25MYWJlbDogJ0xpa2VseSBWb3RlcnMnLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICdzdXBwb3J0JywgbGFiZWw6ICdTdXBwb3J0IFRheCcsIHBhcnR5T3JUYWc6ICdZZXMnLCBwZXJjZW50OiA1NSwgY29sb3I6ICcjMzhiZGY4JyB9LFxuICAgICAgeyBpZDogJ29wcG9zZScsIGxhYmVsOiAnT3Bwb3NlIFRheCcsIHBhcnR5T3JUYWc6ICdObycsIHBlcmNlbnQ6IDQxLCBjb2xvcjogJyNmNTllMGInIH0sXG4gICAgXSxcbiAgICBpc1N0YXRpc3RpY2FsVGllOiBmYWxzZSxcbiAgICByZXF1aXJlc1NtYWxsU2FtcGxlRmxhZzogZmFsc2UsXG4gICAgcmVxdWlyZXNCaWFzSGlnaGxpZ2h0OiB0cnVlLFxuICAgIHJlcXVpcmVkQmlhc0NvdW50OiAyLFxuICAgIGludHJvQ29uY2VwdHM6IFsnb3JkZXJfYmlhcyddLFxuICAgIHN1cnZleVF1ZXN0aW9uczogW1xuICAgICAge1xuICAgICAgICBsYWJlbDogJ1ExIChBU0tFRCBJTU1FRElBVEVMWSBCRUZPUkUgVEFYIFFVRVNUSU9OKScsXG4gICAgICAgIHNwYW5zOiBbXG4gICAgICAgICAgeyBpZDogJ3E1XzEnLCB0ZXh0OiAnSG93IGFuZ3J5IGFyZSB5b3UgYWJvdXQgJywgaXNCaWFzOiBmYWxzZSB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAncTVfYjEnLFxuICAgICAgICAgICAgdGV4dDogJ2Rhbmdlcm91cywgY2FyLXdyZWNraW5nIHBvdGhvbGVzJyxcbiAgICAgICAgICAgIGlzQmlhczogdHJ1ZSxcbiAgICAgICAgICAgIGJpYXNSZWFzb246ICdFbW90aW9uYWwgcHJpbWluZyBpbiBRMSBzdGlycyBmcnVzdHJhdGlvbiByaWdodCBiZWZvcmUgYXNraW5nIGFib3V0IHRheGVzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7IGlkOiAncTVfMicsIHRleHQ6ICcgYW5kICcsIGlzQmlhczogZmFsc2UgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3E1X2IyJyxcbiAgICAgICAgICAgIHRleHQ6ICdlbmRsZXNzIGdyaWRsb2NrIHRyYWZmaWMgZGVsYXlzJyxcbiAgICAgICAgICAgIGlzQmlhczogdHJ1ZSxcbiAgICAgICAgICAgIGJpYXNSZWFzb246ICdQcmltaW5nIHJlc3BvbmRlbnRzIHRvIHRoaW5rIGFib3V0IHdvcnN0LWNhc2UgdHJhZmZpYyBza2V3cyBRMi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgeyBpZDogJ3E1XzMnLCB0ZXh0OiAnIG9uIHlvdXIgY29tbXV0ZT8nLCBpc0JpYXM6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsYWJlbDogJ1EyIChNQUlOIFBPTEwgUVVFU1RJT04pJyxcbiAgICAgICAgc3BhbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3E1XzQnLFxuICAgICAgICAgICAgdGV4dDogJ1dvdWxkIHlvdSBzdXBwb3J0IG9yIG9wcG9zZSBhIDElIGxvY2FsIHNhbGVzIHRheCB0byBmdW5kIHJvYWQgYW5kIHRyYW5zaXQgcmVwYWlycz8nLFxuICAgICAgICAgICAgaXNCaWFzOiBmYWxzZSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGFuYWx5c3RCcmllZjpcbiAgICAgICdRMiBsb29rcyBjb21wbGV0ZWx5IG5ldXRyYWwsIGFuZCBTdXBwb3J0IGxlYWRzIDU1JSB0byA0MSUgKFx1MDBCMTMuNCUpLiBDaGVjayBRMSBpbiB0aGUgUXVlc3Rpb25uYWlyZSBJbnNwZWN0b3IgXHUyMDE0IGhpZ2hsaWdodCB0aGUgMiBwcmltaW5nIHBocmFzZXMgdGhhdCB0cmlnZ2VyZWQgUXVlc3Rpb24tT3JkZXIgQmlhcyEnLFxuICAgIHN1Y2Nlc3NOb3RlOlxuICAgICAgJ0dyZWF0IGpvdXJuYWxpc20hIEFza2luZyBhbiBhbmdyeSBwcmltaW5nIHF1ZXN0aW9uIHJpZ2h0IGJlZm9yZSBhIHRheCBxdWVzdGlvbiBhcnRpZmljaWFsbHkgYm9vc3RzIFwiU3VwcG9ydFwiIGFuc3dlcnMuJyxcbiAgICBicmVha2Rvd25TdW1tYXJ5OlxuICAgICAgJ1ExIHByaW1lZCB2b3RlcnMgd2l0aCBcImRhbmdlcm91cywgY2FyLXdyZWNraW5nIHBvdGhvbGVzXCIgYW5kIFwiZW5kbGVzcyBncmlkbG9jayB0cmFmZmljIGRlbGF5c1wiIGltbWVkaWF0ZWx5IGJlZm9yZSBRMiwgY3JlYXRpbmcgUXVlc3Rpb24tT3JkZXIgQmlhcy4nLFxuICAgIGhlYWRsaW5lczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M1X2gxJyxcbiAgICAgICAgdGV4dDogJ1ZvdGVycyBPdmVyd2hlbG1pbmdseSBCYWNrIDElIFRyYW5zaXQgVGF4IGluIFVuYmlhc2VkIFN1cnZleScsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZsYXdUYWc6ICdtaXNzZWRfYmlhcycsXG4gICAgICAgIGZlZWRiYWNrVGl0bGU6ICdNaXNzZWQgUXVlc3Rpb24tT3JkZXIgQmlhcyEnLFxuICAgICAgICBmZWVkYmFja0JvZHk6XG4gICAgICAgICAgJ1EyIHNvdW5kZWQgbmV1dHJhbCwgYnV0IFExIHByaW1lZCByZXNwb25kZW50cyB3aXRoIGFuZ2VyIGFib3V0IHBvdGhvbGVzIGFuZCB0cmFmZmljIHJpZ2h0IGJlZm9yZSB0aGV5IGFuc3dlcmVkIFEyLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1X2gyJyxcbiAgICAgICAgdGV4dDogJ1RyYW5zaXQgVGF4IExlYWRzICg1MS42JVx1MjAxMzU4LjQlKSwgVGhvdWdoIFByaW1pbmcgUXVlc3Rpb24gTWF5IEluZmxhdGUgU3VwcG9ydCcsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmxhd1RhZzogJ2FjY3VyYXRlJyxcbiAgICAgICAgZmVlZGJhY2tUaXRsZTogJ051YW5jZWQgJiBUcmFuc3BhcmVudCEnLFxuICAgICAgICBmZWVkYmFja0JvZHk6XG4gICAgICAgICAgJ1lvdSByZXBvcnRlZCB0aGUgZXhhY3QgY29uZmlkZW5jZSByYW5nZSB3aGlsZSB3YXJuaW5nIHZpZXdlcnMgYWJvdXQgdGhlIHF1ZXN0aW9uLW9yZGVyIHByaW1pbmcgZWZmZWN0LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1X2gzJyxcbiAgICAgICAgdGV4dDogJ1RyYW5zaXQgVGF4IFBvbGwgRW5kcyBpbiBFeGFjdCA1MFx1MjAxMzUwIFN0YXRpc3RpY2FsIFRpZScsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZsYXdUYWc6ICd3cm9uZ19tYXRoJyxcbiAgICAgICAgZmVlZGJhY2tUaXRsZTogJ0NoZWNrIHRoZSBUcnV0aCBCYXJzIScsXG4gICAgICAgIGZlZWRiYWNrQm9keTpcbiAgICAgICAgICAnNTEuNiVcdTIwMTM1OC40JSBhbmQgMzcuNiVcdTIwMTM0NC40JSBkbyBub3Qgb3ZlcmxhcC4gVGhlIGlzc3VlIGhlcmUgaXMgUXVlc3Rpb24tT3JkZXIgQmlhcyBmcm9tIFExLCBub3Qgb3ZlcmxhcHBpbmcgZXJyb3IgYmFycy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzZfc2VuYXRlX3NjcmVlbicsXG4gICAgY2FzZU51bWJlcjogNixcbiAgICBjYXRlZ29yeTogJ0VMRUNUSU9OIFBPTEwnLFxuICAgIHRpdGxlOiAnUGluZWNyZXN0IFN0YXRlIFNlbmF0ZSBSYWNlJyxcbiAgICBvdXRsZXQ6ICdOb3J0aGVybiBTdGFyIEFuYWx5dGljcycsXG4gICAgaHlwZWRIZWFkbGluZTogJ09SVElaIEJSRUFLUyBBV0FZIFdJVEggNS1QT0lOVCBMRUFEIScsXG4gICAgc2FtcGxlU2l6ZTogNjAwLFxuICAgIG1vZTogNC4wLFxuICAgIHBvcHVsYXRpb25MYWJlbDogJ0FsbCBBZHVsdHMgKFVuc2NyZWVuZWQpJyxcbiAgICBwb3B1bGF0aW9uV2FybmluZzogJ0luY2x1ZGVzIG5vbi12b3RlcnMhIE5vdCBzY3JlZW5lZCBmb3IgTGlrZWx5IFZvdGVycy4nLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICdvcnRpeicsIGxhYmVsOiAnRWxlbmEgT3J0aXonLCBwYXJ0eU9yVGFnOiAnVW5pdHkgUGFydHknLCBwZXJjZW50OiA1MSwgY29sb3I6ICcjMzhiZGY4JyB9LFxuICAgICAgeyBpZDogJ2NvbGUnLCBsYWJlbDogJ01hcmN1cyBDb2xlJywgcGFydHlPclRhZzogJ0hlcml0YWdlIFBhcnR5JywgcGVyY2VudDogNDYsIGNvbG9yOiAnI2Y0M2Y1ZScgfSxcbiAgICBdLFxuICAgIGlzU3RhdGlzdGljYWxUaWU6IHRydWUsXG4gICAgcmVxdWlyZXNTbWFsbFNhbXBsZUZsYWc6IGZhbHNlLFxuICAgIHJlcXVpcmVzQmlhc0hpZ2hsaWdodDogZmFsc2UsXG4gICAgcmVxdWlyZWRCaWFzQ291bnQ6IDAsXG4gICAgaW50cm9Db25jZXB0czogWydsaWtlbHlfdm90ZXJzJ10sXG4gICAgYW5hbHlzdEJyaWVmOlxuICAgICAgJ0VsZW5hIE9ydGl6IGxlYWRzIDUxJSB0byA0NiUgKG4gPSA2MDAsIFx1MDBCMTQuMCUgTU9FKSBhbW9uZyBcIkFsbCBBZHVsdHMgKFVuc2NyZWVuZWQpXCIuIENoZWNrIGJvdGggdGhlIFRydXRoIEJhcnMgQU5EIHRoZSBWb3RlciBTY3JlZW4gYmFkZ2UhJyxcbiAgICBzdWNjZXNzTm90ZTpcbiAgICAgICdQcm8tbGV2ZWwgY2hlY2shIEEgNS1wb2ludCBnYXAgbG9va3MgY29udmluY2luZyBhdCBhIGdsYW5jZSwgYnV0IFx1MDBCMTQuMCUgYmFycyBvdmVybGFwICg0NyVcdTIwMTM1NSUgdnMuIDQyJVx1MjAxMzUwJSkgQU5EIHRoZSBwb2xsIGRpZCBub3Qgc2NyZWVuIGZvciBsaWtlbHkgdm90ZXJzLicsXG4gICAgYnJlYWtkb3duU3VtbWFyeTpcbiAgICAgICdPcnRpeiAoNDcuMCVcdTIwMTM1NS4wJSkgYW5kIENvbGUgKDQyLjAlXHUyMDEzNTAuMCUpIG92ZXJsYXAgYmV0d2VlbiA0NyUgYW5kIDUwJSwgQU5EIHRoZSBwb2xsIHN1cnZleWVkIHVuc2NyZWVuZWQgQWxsIEFkdWx0cyBpbnN0ZWFkIG9mIExpa2VseSBWb3RlcnMuJyxcbiAgICBoZWFkbGluZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNl9oMScsXG4gICAgICAgIHRleHQ6ICdPcnRpeiBCcmVha3MgQXdheSBGcm9tIENvbGUgV2l0aCBEZWNpc2l2ZSA1LVBvaW50IEN1c2hpb24nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmbGF3VGFnOiAnaHlwZScsXG4gICAgICAgIGZlZWRiYWNrVGl0bGU6ICdMb29rIGF0IEJvdGggdGhlIE92ZXJsYXAgJiBWb3RlciBTY3JlZW4hJyxcbiAgICAgICAgZmVlZGJhY2tCb2R5OlxuICAgICAgICAgICdXaXRoIFx1MDBCMTQuMCUgTU9FLCBPcnRpeiAoNDclXHUyMDEzNTUlKSBhbmQgQ29sZSAoNDIlXHUyMDEzNTAlKSBzdGlsbCBvdmVybGFwIFx1MjAxNCBwbHVzIHRoaXMgcG9sbCBzdXJ2ZXllZCBBbGwgQWR1bHRzLCBub3QgTGlrZWx5IFZvdGVycy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNl9oMicsXG4gICAgICAgIHRleHQ6ICdQaW5lY3Jlc3QgU2VuYXRlIFJhY2UgU3RhdGlzdGljYWxseSBUaWVkIGluIEFsbC1BZHVsdHMgUG9sbCAoT3J0aXogNDclXHUyMDEzNTUlLCBDb2xlIDQyJVx1MjAxMzUwJSknLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZsYXdUYWc6ICdhY2N1cmF0ZScsXG4gICAgICAgIGZlZWRiYWNrVGl0bGU6ICdTZW5pb3IgQW5hbHlzdCBQcmVjaXNpb24hJyxcbiAgICAgICAgZmVlZGJhY2tCb2R5OlxuICAgICAgICAgICdZb3UgY2F1Z2h0IGJvdGggdGhlIG92ZXJsYXBwaW5nIGVycm9yIGJhcnMgQU5EIG5vdGVkIHRoYXQgdGhlIHBvbGwgc3VydmV5ZWQgQWxsIEFkdWx0cyByYXRoZXIgdGhhbiBMaWtlbHkgVm90ZXJzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M2X2gzJyxcbiAgICAgICAgdGV4dDogJ1BpbmVjcmVzdCBQb2xsIFRocm93biBPdXQgQmVjYXVzZSBMZWFkaW5nIFdvcmRzIEJpYXNlZCBWb3RlcnMnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmbGF3VGFnOiAnd3JvbmdfbWF0aCcsXG4gICAgICAgIGZlZWRiYWNrVGl0bGU6ICdDaGVjayB0aGUgQWN0dWFsIE1ldGhvZG9sb2d5IScsXG4gICAgICAgIGZlZWRiYWNrQm9keTpcbiAgICAgICAgICAnVGhlcmUgaXMgbm8gYmlhc2VkIHdvcmRpbmcgaW4gdGhpcyBzdXJ2ZXkgXHUyMDE0IHRoZSByZWFsIGlzc3VlcyBhcmUgb3ZlcmxhcHBpbmcgXHUwMEIxNC4wJSBlcnJvciBiYXJzIGFuZCBhbiB1bnNjcmVlbmVkIEFsbC1BZHVsdHMgc2FtcGxlLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfN19hcHBfZG91YmxlJyxcbiAgICBjYXNlTnVtYmVyOiA3LFxuICAgIGNhdGVnb3J5OiAnQ09OU1VNRVIgUE9MTCcsXG4gICAgdGl0bGU6ICdZb3V0aCBTdHJlYW1pbmcgQXBwIEJhdHRsZScsXG4gICAgb3V0bGV0OiAnVmlyYWxCdXp6IFRlY2ggUmVwb3J0JyxcbiAgICBoeXBlZEhlYWRsaW5lOiAnU1RSRUFNWkFQIE9CTElURVJBVEVTIFZJQkVDQVNUIEFNT05HIEdFTi1aIScsXG4gICAgc2FtcGxlU2l6ZTogMTgwLFxuICAgIG1vZTogNy4zLFxuICAgIHBvcHVsYXRpb25MYWJlbDogJ09ubGluZSBBcHAgVXNlcnMnLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICdzdHJlYW16YXAnLCBsYWJlbDogJ1N0cmVhbVphcCcsIHBhcnR5T3JUYWc6ICdBcHAgQScsIHBlcmNlbnQ6IDU2LCBjb2xvcjogJyNhNzhiZmEnIH0sXG4gICAgICB7IGlkOiAndmliZWNhc3QnLCBsYWJlbDogJ1ZpYmVDYXN0JywgcGFydHlPclRhZzogJ0FwcCBCJywgcGVyY2VudDogNDIsIGNvbG9yOiAnIzM4YmRmOCcgfSxcbiAgICBdLFxuICAgIGlzU3RhdGlzdGljYWxUaWU6IHRydWUsXG4gICAgcmVxdWlyZXNTbWFsbFNhbXBsZUZsYWc6IHRydWUsXG4gICAgcmVxdWlyZXNCaWFzSGlnaGxpZ2h0OiB0cnVlLFxuICAgIHJlcXVpcmVkQmlhc0NvdW50OiAyLFxuICAgIGludHJvQ29uY2VwdHM6IFtdLFxuICAgIHN1cnZleVF1ZXN0aW9uczogW1xuICAgICAge1xuICAgICAgICBsYWJlbDogJ1NVUlZFWSBRVUVTVElPTicsXG4gICAgICAgIHNwYW5zOiBbXG4gICAgICAgICAgeyBpZDogJ3E3XzEnLCB0ZXh0OiAnV2hpY2ggYXBwIGRvIHlvdSBwcmVmZXI6ICcsIGlzQmlhczogZmFsc2UgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3E3X2IxJyxcbiAgICAgICAgICAgIHRleHQ6ICd0aGUgZXhjaXRpbmcgbmV4dC1nZW4nLFxuICAgICAgICAgICAgaXNCaWFzOiB0cnVlLFxuICAgICAgICAgICAgYmlhc1JlYXNvbjogJ0h5cGUgcGhyYXNpbmcgZmxhdHRlcnMgU3RyZWFtWmFwIGJlZm9yZSB0aGUgdXNlciBldmVuIGFuc3dlcnMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHsgaWQ6ICdxN18yJywgdGV4dDogJyBTdHJlYW1aYXAsIG9yICcsIGlzQmlhczogZmFsc2UgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3E3X2IyJyxcbiAgICAgICAgICAgIHRleHQ6ICdvdXRkYXRlZCBhbmQgY2x1bmt5JyxcbiAgICAgICAgICAgIGlzQmlhczogdHJ1ZSxcbiAgICAgICAgICAgIGJpYXNSZWFzb246ICdJbnN1bHRpbmcgbGFiZWwgYmlhc2VzIHJlc3BvbmRlbnRzIGFnYWluc3QgVmliZUNhc3QuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHsgaWQ6ICdxN18zJywgdGV4dDogJyBWaWJlQ2FzdD8nLCBpc0JpYXM6IGZhbHNlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgYW5hbHlzdEJyaWVmOlxuICAgICAgJ0RPVUJMRSBUUk9VQkxFISBDaGVjayB0aGUgZmxhc2hpbmcgU2FtcGxlIFNpemUgV2FybmluZyAobiA9IDE4MCkgQU5EIGhpZ2hsaWdodCB0aGUgMiBiaWFzZWQgcGhyYXNlcyBpbiB0aGUgc3VydmV5IHF1ZXN0aW9uIGJlZm9yZSByZXdyaXRpbmcgdGhlIGhlYWRsaW5lLicsXG4gICAgc3VjY2Vzc05vdGU6XG4gICAgICAnRG91YmxlIGNhdGNoISBUaW55IHNhbXBsZSAobiA9IDE4MCwgXHUwMEIxNy4zJSBvdmVybGFwOiA0OC43JVx1MjAxMzYzLjMlIHZzLiAzNC43JVx1MjAxMzQ5LjMlKSBQTFVTIGJsYXRhbnRseSBiaWFzZWQgd29yZGluZyBtYWtlIHRoZSBoZWFkbGluZSB0b3RhbCBjbGlja2JhaXQuJyxcbiAgICBicmVha2Rvd25TdW1tYXJ5OlxuICAgICAgJ1RoaXMgcG9sbCBmYWlscyB0d28gY2hlY2tzIGF0IG9uY2U6IHRpbnkgc2FtcGxlIHNpemUgKG4gPSAxODAsIFx1MDBCMTcuMyUgTU9FIHdpdGggb3ZlcmxhcHBpbmcgcmFuZ2VzKSBBTkQgbG9hZGVkIHdvcmRzIChcImV4Y2l0aW5nIG5leHQtZ2VuXCIgdnMuIFwib3V0ZGF0ZWQgYW5kIGNsdW5reVwiKS4nLFxuICAgIGhlYWRsaW5lczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2M3X2gxJyxcbiAgICAgICAgdGV4dDogJ1N0cmVhbVphcCBMZWFkcyBWaWJlQ2FzdCBieSAxNCBQb2ludHMgaW4gUmVsaWFibGUgWW91dGggU3VydmV5JyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmxhd1RhZzogJ2h5cGUnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnRG91YmxlIE1ldGhvZG9sb2d5IEZhaWx1cmUhJyxcbiAgICAgICAgZmVlZGJhY2tCb2R5OlxuICAgICAgICAgICdBIDE0LXBvaW50IGdhcCBzaHJpbmtzIHRvIGFuIG92ZXJsYXAgd2hlbiBuID0gMTgwIChcdTAwQjE3LjMlIE1PRSkgXHUyMDE0IGFuZCB0aGUgc3VydmV5IHVzZWQgYmlhc2VkIHdvcmRpbmcgZmF2b3JpbmcgU3RyZWFtWmFwLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M3X2gyJyxcbiAgICAgICAgdGV4dDogJ1N0cmVhbWluZyBQb2xsIFVucmVsaWFibGU6IFRpbnkgU2FtcGxlIChuPTE4MCwgXHUwMEIxNy4zJSkgYW5kIEJpYXNlZCBXb3JkaW5nIE92ZXJsYXAgUmVzdWx0cycsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmxhd1RhZzogJ2FjY3VyYXRlJyxcbiAgICAgICAgZmVlZGJhY2tUaXRsZTogJ0NsaWNrYmFpdCBCdXN0ZWQhJyxcbiAgICAgICAgZmVlZGJhY2tCb2R5OlxuICAgICAgICAgICdZb3UgZmxhZ2dlZCBib3RoIHRoZSB0aW55IHNhbXBsZSBzaXplIGFuZCB0aGUgbG9hZGVkIHdvcmRpbmcsIHNhdmluZyB2aWV3ZXJzIGZyb20gYSBkZWVwbHkgZmxhd2VkIHRlY2ggcG9sbC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjN19oMycsXG4gICAgICAgIHRleHQ6ICdWaWJlQ2FzdCBXaW5zIFlvdXRoIFN0cmVhbWluZyBXYXIgV2l0aCA0OS4zJSBNYXhpbXVtIFJhbmdlJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmxhd1RhZzogJ3dyb25nX21hdGgnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnRG8gTm90IENoZXJyeS1QaWNrIE9uZSBFbmRwb2ludCEnLFxuICAgICAgICBmZWVkYmFja0JvZHk6XG4gICAgICAgICAgJ092ZXJsYXBwaW5nIGJhcnMgd2l0aCBiaWFzZWQgd29yZGluZyBtZWFuIHRoZSBwb2xsIGlzIHVucmVsaWFibGUgXHUyMDE0IHdlIGNhbm5vdCBkZWNsYXJlIFZpYmVDYXN0IHRoZSB3aW5uZXIgZWl0aGVyLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfOF9nb3Zlcm5vcl9maW5hbGUnLFxuICAgIGNhc2VOdW1iZXI6IDgsXG4gICAgY2F0ZWdvcnk6ICdFTEVDVElPTiBQT0xMJyxcbiAgICB0aXRsZTogXCJFbGVjdGlvbiBOaWdodCBGaW5hbGU6IDMtV2F5IEdvdmVybm9yJ3MgUmFjZVwiLFxuICAgIG91dGxldDogJ0NpdmljUHVsc2UgTmF0aW9uYWwgRGVzaycsXG4gICAgaHlwZWRIZWFkbGluZTogJ05BSVIgUFVMTFMgQVdBWSBJTiAzLVdBWSBHT1ZFUk5PUiBCQVRUTEUhJyxcbiAgICBzYW1wbGVTaXplOiAxMTAwLFxuICAgIG1vZTogMy4wLFxuICAgIHBvcHVsYXRpb25MYWJlbDogJ0xpa2VseSBWb3RlcnMnLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICduYWlyJywgbGFiZWw6ICdQcml5YSBOYWlyJywgcGFydHlPclRhZzogJ0NpdmljIFBhcnR5JywgcGVyY2VudDogMzksIGNvbG9yOiAnIzM4YmRmOCcgfSxcbiAgICAgIHsgaWQ6ICdwYXRlbCcsIGxhYmVsOiAnU2FtaXIgUGF0ZWwnLCBwYXJ0eU9yVGFnOiAnUHJvZ3Jlc3MgVW5pb24nLCBwZXJjZW50OiAzNywgY29sb3I6ICcjZjU5ZTBiJyB9LFxuICAgICAgeyBpZDogJ2xlZScsIGxhYmVsOiAnSm9yZGFuIExlZScsIHBhcnR5T3JUYWc6ICdJbmRlcGVuZGVudCcsIHBlcmNlbnQ6IDIxLCBjb2xvcjogJyMyMmM1NWUnIH0sXG4gICAgXSxcbiAgICBpc1N0YXRpc3RpY2FsVGllOiB0cnVlLFxuICAgIHJlcXVpcmVzU21hbGxTYW1wbGVGbGFnOiBmYWxzZSxcbiAgICByZXF1aXJlc0JpYXNIaWdobGlnaHQ6IGZhbHNlLFxuICAgIHJlcXVpcmVkQmlhc0NvdW50OiAwLFxuICAgIGludHJvQ29uY2VwdHM6IFtdLFxuICAgIGFuYWx5c3RCcmllZjpcbiAgICAgICdGaW5hbCBCcm9hZGNhc3QgVGVzdCEgVGhyZWUgY2FuZGlkYXRlcywgc29saWQgc2FtcGxlIChuID0gMSwxMDAsIFx1MDBCMTMuMCUgTU9FKS4gSW5zcGVjdCBhbGwgdGhyZWUgVHJ1dGggQmFycyBjYXJlZnVsbHk6IHdobyBpcyB0aWVkLCBhbmQgd2hvIGlzIGNsZWFybHkgdHJhaWxpbmc/JyxcbiAgICBzdWNjZXNzTm90ZTpcbiAgICAgICdDaGllZiBEYXRhIEVkaXRvciBsZXZlbCEgTmFpciAoMzYlXHUyMDEzNDIlKSBhbmQgUGF0ZWwgKDM0JVx1MjAxMzQwJSkgYXJlIGxvY2tlZCBpbiBhIHN0YXRpc3RpY2FsIHRpZSBmb3IgZmlyc3QsIHdoaWxlIExlZSAoMTglXHUyMDEzMjQlKSBjbGVhcmx5IHRyYWlscyBpbiB0aGlyZC4nLFxuICAgIGJyZWFrZG93blN1bW1hcnk6XG4gICAgICAnUHJpeWEgTmFpciAoMzYuMCVcdTIwMTM0Mi4wJSkgYW5kIFNhbWlyIFBhdGVsICgzNC4wJVx1MjAxMzQwLjAlKSBvdmVybGFwIGZvciBmaXJzdCBwbGFjZSwgd2hpbGUgSm9yZGFuIExlZSAoMTguMCVcdTIwMTMyNC4wJSkgaGFzIG5vIG92ZXJsYXAgd2l0aCB0aGUgdG9wIHR3byBhbmQgY2xlYXJseSB0cmFpbHMuJyxcbiAgICBoZWFkbGluZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjOF9oMScsXG4gICAgICAgIHRleHQ6ICdBbGwgVGhyZWUgQ2FuZGlkYXRlcyBMb2NrZWQgaW4gYSAzLVdheSBTdGF0aXN0aWNhbCBUaWUgZm9yIEdvdmVybm9yJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmxhd1RhZzogJ3dyb25nX21hdGgnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnQ2hlY2sgdGhlIFRoaXJkIEJhciEnLFxuICAgICAgICBmZWVkYmFja0JvZHk6XG4gICAgICAgICAgJ05haXIgKDM2JVx1MjAxMzQyJSkgYW5kIFBhdGVsICgzNCVcdTIwMTM0MCUpIG92ZXJsYXAsIGJ1dCBMZWUgKDE4JVx1MjAxMzI0JSkgaXMgZmFyIGJlbG93IGJvdGggb2YgdGhlbSBcdTIwMTQgaXQgaXMgYSAyLXdheSB0aWUgZm9yIGZpcnN0LCBub3QgYSAzLXdheSB0aWUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzhfaDInLFxuICAgICAgICB0ZXh0OiAnTmFpciAmIFBhdGVsIFN0YXRpc3RpY2FsbHkgVGllZCBmb3IgRmlyc3QgKDM2JVx1MjAxMzQyJSB2cy4gMzQlXHUyMDEzNDAlKTsgTGVlIFRyYWlscyBDbGVhcmx5IGluIFRoaXJkJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmbGF3VGFnOiAnYWNjdXJhdGUnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnTWFzdGVyIEJyb2FkY2FzdCBDb21wbGV0ZSEnLFxuICAgICAgICBmZWVkYmFja0JvZHk6XG4gICAgICAgICAgJ1lvdSBuYWlsZWQgdGhlIGV4YWN0IG11bHRpLWNhbmRpZGF0ZSBudWFuY2U6IHN0YXRpc3RpY2FsIGRlYWQgaGVhdCBhdCB0aGUgdG9wLCBjbGVhciBzZXBhcmF0aW9uIGZvciB0aGlyZCBwbGFjZSEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjOF9oMycsXG4gICAgICAgIHRleHQ6ICdOYWlyIFB1bGxzIEF3YXkgV2l0aCBDb21tYW5kaW5nIExlYWQgT3ZlciBQYXRlbCBhbmQgTGVlJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmxhd1RhZzogJ2h5cGUnLFxuICAgICAgICBmZWVkYmFja1RpdGxlOiAnSG9yc2VyYWNlIEh5cGUgQWxlcnQhJyxcbiAgICAgICAgZmVlZGJhY2tCb2R5OlxuICAgICAgICAgICdOYWlyICgzOSUgXHUwMEIxIDMuMCUpIGFuZCBQYXRlbCAoMzclIFx1MDBCMSAzLjAlKSBvdmVybGFwIGhlYXZpbHkgZnJvbSAzNiUgdG8gNDAlLiBOYWlyIGhhcyBub3QgcHVsbGVkIGF3YXkgZnJvbSBQYXRlbCEnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgdHlwZSB7IENvbmNlcHRJZCwgQ29uY2VwdFdpemFyZERhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX1dJWkFSRFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRXaXphcmREYXRhPiA9IHtcbiAgbWFyZ2luX29mX2Vycm9yOiB7XG4gICAgaWQ6ICdtYXJnaW5fb2ZfZXJyb3InLFxuICAgIGJhZGdlOiAnQ09OQ0VQVCAxIFx1MjAyMiBFUlJPUiBCQVJTJyxcbiAgICB0aXRsZTogJ1doYXQgSXMgTWFyZ2luIG9mIEVycm9yIChcdTAwQjFNT0UpPycsXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ0EgcG9sbCBvbmx5IGFza3MgYSBzbGljZSBvZiBwZW9wbGUsIG5vdCBldmVyeSBzaW5nbGUgcGVyc29uIGluIGEgY2l0eSBvciBjb3VudHJ5LiBUaGUgTWFyZ2luIG9mIEVycm9yIChcdTAwQjFNT0UpIHNob3dzIHRoZSB3aWdnbGUgcm9vbSBhcm91bmQgZWFjaCBwb2xsIG51bWJlci4nLFxuICAgIHJlYWxXb3JsZEFuYWxvZ3k6XG4gICAgICAnVGhpbmsgb2YgdGFzdGluZyBvbmUgc3Bvb25mdWwgb2Ygc291cCBpbnN0ZWFkIG9mIGRyaW5raW5nIHRoZSB3aG9sZSBwb3QuIE9uZSBzcG9vbiBnaXZlcyBhIGdvb2QgZXN0aW1hdGUsIHdpdGggYSBsaXR0bGUgd2lnZ2xlIHJvb20hJyxcbiAgICBleGFtcGxlRm9ybXVsYTogJzQ5JSB3aXRoIFx1MDBCMTMuNSUgTU9FICBcdTIxOTIgIFJlYWwgc3VwcG9ydCBpcyBsaWtlbHkgYmV0d2VlbiA0NS41JSBhbmQgNTIuNSUuJyxcbiAgICB0YWtlYXdheTogJ0Fsd2F5cyBsb29rIGF0IHRoZSBmdWxsIHJhbmdlIChsb3cgdG8gaGlnaCksIG5ldmVyIGp1c3QgdGhlIHNpbmdsZSBoZWFkbGluZSBudW1iZXIuJyxcbiAgfSxcbiAgb3ZlcmxhcF90aWU6IHtcbiAgICBpZDogJ292ZXJsYXBfdGllJyxcbiAgICBiYWRnZTogJ0NPTkNFUFQgMiBcdTIwMjIgU1RBVElTVElDQUwgVElFJyxcbiAgICB0aXRsZTogJ092ZXJsYXBwaW5nIFRydXRoIEJhcnMgPSBEZWFkIEhlYXQhJyxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnV2hlbiB0d28gY2FuZGlkYXRlc1x1MjAxOSBlcnJvciBiYXJzIG92ZXJsYXAsIGVpdGhlciBjYW5kaWRhdGUgY291bGQgYWN0dWFsbHkgYmUgYWhlYWQgaW4gcmVhbCBsaWZlLiBDYWxsaW5nIGEgNDklXHUyMDEzNDclIHBvbGwgYSBcIlNVUkdFXCIgaXMgcHVyZSBtZWRpYSBoeXBlIScsXG4gICAgcmVhbFdvcmxkQW5hbG9neTpcbiAgICAgICdJZiBNYXlhIGNvdWxkIGJlIGFueXdoZXJlIGZyb20gNDUuNSVcdTIwMTM1Mi41JSBhbmQgRGV2b24gZnJvbSA0My41JVx1MjAxMzUwLjUlLCB0aGVpciByYW5nZXMgY3Jvc3MgYmV0d2VlbiA0NS41JSBhbmQgNTAuNSUuIFRoYXQgaXMgYSBzdGF0aXN0aWNhbCB0aWUhJyxcbiAgICBleGFtcGxlRm9ybXVsYTogJzQ1LjUlXHUyMDEzNTIuNSUgIG92ZXJsYXBzICA0My41JVx1MjAxMzUwLjUlICBcdTIxOTIgIFNUQVRJU1RJQ0FMIERFQUQgSEVBVCcsXG4gICAgdGFrZWF3YXk6ICdUb2dnbGUgdGhlIFRydXRoIEJhcnMgKFx1MDBCMU1PRSkgb24gZXZlcnkgcG9sbC4gSWYgdGhlIHRvcCBiYXJzIG92ZXJsYXAsIHJlcG9ydCBhIHN0YXRpc3RpY2FsIHRpZSEnLFxuICB9LFxuICBjbGVhcl9sZWFkOiB7XG4gICAgaWQ6ICdjbGVhcl9sZWFkJyxcbiAgICBiYWRnZTogJ0NPTkNFUFQgMyBcdTIwMjIgUkVBTCBTRVBBUkFUSU9OJyxcbiAgICB0aXRsZTogJ1doZW4gSXMgYSBMZWFkIEFjdHVhbGx5IFJlYWw/JyxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnTm90IGV2ZXJ5IHBvbGwgbGVhZCBpcyBoeXBlISBXaGVuIHRoZXJlIGlzIGEgY2xlYW4gZ2FwIGJldHdlZW4gdGhlIGJvdHRvbSBvZiB0aGUgbGVhZGVyXHUyMDE5cyBlcnJvciBiYXIgYW5kIHRoZSB0b3Agb2YgdGhlIHJ1bm5lci11cFx1MjAxOXMgZXJyb3IgYmFyLCB0aGUgbGVhZCBpcyBzdGF0aXN0aWNhbGx5IG1lYW5pbmdmdWwuJyxcbiAgICByZWFsV29ybGRBbmFsb2d5OlxuICAgICAgJ0lmIFRlYW0gQVx1MjAxOXMgbG93ZXN0IHBvc3NpYmxlIHNjb3JlIGlzIHN0aWxsIGhpZ2hlciB0aGFuIFRlYW0gQlx1MjAxOXMgaGlnaGVzdCBwb3NzaWJsZSBzY29yZSwgVGVhbSBBIHRydWx5IGxlYWRzLicsXG4gICAgZXhhbXBsZUZvcm11bGE6ICc1OCUgXHUwMEIxIDMuMSUgKDU0LjklXHUyMDEzNjEuMSUpICB2cy4gIDQwJSBcdTAwQjEgMy4xJSAoMzYuOSVcdTIwMTM0My4xJSkgIFx1MjE5MiAgQ0xFQVIgTEVBRCcsXG4gICAgdGFrZWF3YXk6ICdSZXBvcnQgYSByZWFsIGxlYWQgd2hlbiBiYXJzIGRvIG5vdCBvdmVybGFwIFx1MjAxNCBhbmQgc3RpbGwgaW5jbHVkZSB0aGUgcHJvYmFiaWxpdHkgcmFuZ2VzIGZvciB0cmFuc3BhcmVuY3kuJyxcbiAgfSxcbiAgc21hbGxfc2FtcGxlOiB7XG4gICAgaWQ6ICdzbWFsbF9zYW1wbGUnLFxuICAgIGJhZGdlOiAnQ09OQ0VQVCA0IFx1MjAyMiBTQU1QTEUgU0laRSBBTEVSVCcsXG4gICAgdGl0bGU6ICdEYW5nZXJvdXNseSBTbWFsbCBTYW1wbGUgU2l6ZSAobiA8IDQwMCknLFxuICAgIHBsYWluU3VtbWFyeTpcbiAgICAgICdTYW1wbGUgc2l6ZSAoXCJuXCIpIGlzIGhvdyBtYW55IHBlb3BsZSBhbnN3ZXJlZCB0aGUgcG9sbC4gV2hlbiBmZXdlciB0aGFuIDQwMCBwZW9wbGUgYXJlIHN1cnZleWVkLCB0aGUgbWFyZ2luIG9mIGVycm9yIGJhbGxvb25zIGFuZCByZXN1bHRzIGJlY29tZSBzaGFreS4nLFxuICAgIHJlYWxXb3JsZEFuYWxvZ3k6XG4gICAgICAnQXNraW5nIGp1c3QgMTIwIHBlb3BsZSB0byBzcGVhayBmb3IgYW4gZW50aXJlIHJlZ2lvbiBpcyBsaWtlIGp1ZGdpbmcgYSAxLDAwMC1zdHVkZW50IHNjaG9vbFx1MjAxOXMgZmF2b3JpdGUgbHVuY2ggYnkgYXNraW5nIGEgc2luZ2xlIGx1bmNoIHRhYmxlIScsXG4gICAgZXhhbXBsZUZvcm11bGE6ICduID0gMTIwIFx1MjE5MiBcdTAwQjE4LjklIE1PRSAoSHVnZSEpICAgdnMuICAgbiA9IDEsMDAwIFx1MjE5MiBcdTAwQjEzLjElIE1PRSAoU29saWQpJyxcbiAgICB0YWtlYXdheTogJ1dhdGNoIGZvciB0aGUgZmxhc2hpbmcgU2FtcGxlIFNpemUgV2FybmluZyEgQ2xpY2sgaXQgdG8gaW5zcGVjdCB0aGUgYnJlYWtkb3duIGFuZCBmbGFnIHRpbnkgc2FtcGxlcyBiZWZvcmUgZ29pbmcgdG8gYWlyLicsXG4gIH0sXG4gIGxlYWRpbmdfYmlhczoge1xuICAgIGlkOiAnbGVhZGluZ19iaWFzJyxcbiAgICBiYWRnZTogJ0NPTkNFUFQgNSBcdTIwMjIgQklBUyBERVRFQ1RPUicsXG4gICAgdGl0bGU6ICdMZWFkaW5nIFdvcmRzICYgRW1vdGlvbmFsIFRyaWdnZXJzJyxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnRXZlbiBhIGxhcmdlIHNhbXBsZSBjYW4gYmUgbWlzbGVhZGluZyBpZiB0aGUgc3VydmV5IHF1ZXN0aW9uIHB1c2hlcyBwZW9wbGUgdG93YXJkIG9uZSBhbnN3ZXIgdXNpbmcgZHJhbWF0aWMsIGZsYXR0ZXJpbmcsIG9yIHNjYXJ5IHdvcmRzLicsXG4gICAgcmVhbFdvcmxkQW5hbG9neTpcbiAgICAgICdBc2tpbmcgXCJEbyB5b3Ugd2FudCBvdXIgYW1hemluZywgc2FmZSBuZXcgcGFyayBvciBhIGdsb29teSBlbXB0eSBsb3Q/XCIgbnVkZ2VzIGV2ZXJ5b25lIHRvIHNheSBZZXMgYmVmb3JlIHRoZXkgZXZlbiB0aGluayBhYm91dCB0aGUgY29zdC4nLFxuICAgIGV4YW1wbGVGb3JtdWxhOiAnTG9hZGVkIHByYWlzZSAoXCJ2aXNpb25hcnlcIiwgXCJzYWZlXCIpICsgc2NhcnkgY29udHJhc3QgKFwicnVuZG93blwiKSA9IEJJQVNFRCBQT0xMJyxcbiAgICB0YWtlYXdheTogJ0luc3BlY3QgdGhlIFF1ZXN0aW9ubmFpcmUgdGFiIGFuZCB0YXAvY2xpY2sgZXZlcnkgbGVhZGluZyBvciBlbW90aW9uYWwgcGhyYXNlIHRvIGV4cG9zZSBoaWRkZW4gYmlhcyEnLFxuICB9LFxuICBvcmRlcl9iaWFzOiB7XG4gICAgaWQ6ICdvcmRlcl9iaWFzJyxcbiAgICBiYWRnZTogJ0NPTkNFUFQgNiBcdTIwMjIgUVVFU1RJT04tT1JERVIgQklBUycsXG4gICAgdGl0bGU6ICdQcmltaW5nICYgUXVlc3Rpb24tT3JkZXIgQmlhcycsXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ1NvbWV0aW1lcyB0aGUgcG9sbCBxdWVzdGlvbiBpdHNlbGYgbG9va3MgbmV1dHJhbCBcdTIwMTQgYnV0IGFuIGVhcmxpZXIgcXVlc3Rpb24gcHV0cyBhIHN0cm9uZyBlbW90aW9uIGluIHRoZSBwZXJzb25cdTIwMTlzIGhlYWQgcmlnaHQgYmVmb3JlIHRoZXkgYW5zd2VyIScsXG4gICAgcmVhbFdvcmxkQW5hbG9neTpcbiAgICAgICdJZiBzb21lb25lIGFza3MgXCJIb3cgYW5ub3llZCBhcmUgeW91IGJ5IGZsYXQgdGlyZXM/XCIgcmlnaHQgYmVmb3JlIGFza2luZyBcIlNob3VsZCB3ZSBzcGVuZCBtb3JlIG9uIHJvYWRzP1wiLCBtb3JlIHBlb3BsZSBzYXkgWWVzIHRoYW4gdGhleSBub3JtYWxseSB3b3VsZC4nLFxuICAgIGV4YW1wbGVGb3JtdWxhOiAnRW1vdGlvbmFsIFExIChcImRhbmdlcm91cyBwb3Rob2xlc1wiKSAgXHUyMTkyICBQcmltZXMgYW5zd2VycyB0byBuZXV0cmFsIFEyJyxcbiAgICB0YWtlYXdheTogJ0Fsd2F5cyBjaGVjayB0aGUgcXVlc3Rpb25zIHRoYXQgY2FtZSBCRUZPUkUgdGhlIG1haW4gcG9sbCBxdWVzdGlvbiB0byBjYXRjaCBwcmltaW5nIGJpYXMuJyxcbiAgfSxcbiAgbGlrZWx5X3ZvdGVyczoge1xuICAgIGlkOiAnbGlrZWx5X3ZvdGVycycsXG4gICAgYmFkZ2U6ICdDT05DRVBUIDcgXHUyMDIyIFZPVEVSIFNDUkVFTlMnLFxuICAgIHRpdGxlOiAnTGlrZWx5IFZvdGVycyB2cy4gQWxsIEFkdWx0cycsXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ05vdCBldmVyeSBhZHVsdCB2b3RlcyBpbiBldmVyeSBlbGVjdGlvbi4gUG9sbHMgb2YgXCJBbGwgQWR1bHRzXCIgaW5jbHVkZSBwZW9wbGUgd2hvIG1heSBub3QgYmUgcmVnaXN0ZXJlZCBvciBwbGFuIHRvIHN0YXkgaG9tZSwgd2hpbGUgXCJMaWtlbHkgVm90ZXJcIiBwb2xscyBzY3JlZW4gZm9yIHBlb3BsZSB3aG8gYWN0dWFsbHkgdm90ZS4nLFxuICAgIHJlYWxXb3JsZEFuYWxvZ3k6XG4gICAgICAnQXNraW5nIGV2ZXJ5b25lIGluIGEgbWFsbCB3aG8gd2lsbCB3aW4gYSBzY2hvb2wgZWxlY3Rpb24gZ2l2ZXMgYSBmdXp6aWVyIHBpY3R1cmUgdGhhbiBhc2tpbmcgc3R1ZGVudHMgd2hvIGFjdHVhbGx5IGhhdmUgYSBiYWxsb3QuJyxcbiAgICBleGFtcGxlRm9ybXVsYTogJ1Vuc2NyZWVuZWQgXCJBbGwgQWR1bHRzXCIgKyBvdmVybGFwcGluZyBNT0UgPSBFeHRyYSBjYXV0aW9uIG5lZWRlZCEnLFxuICAgIHRha2Vhd2F5OiAnQ2hlY2sgdGhlIE1ldGhvZG9sb2d5IGJhZGdlIG9uIGVsZWN0aW9uIHBvbGxzIHRvIHNlZSB3aG8gd2FzIGFjdHVhbGx5IHN1cnZleWVkLicsXG4gIH0sXG59O1xuIiwgImltcG9ydCB0eXBlIHsgUG9sbENhc2UsIFBvbGxPcHRpb24gfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHJ1dGhCYXJJbnNwZWN0SW5mbyB7XG4gIG9wdGlvbjogUG9sbE9wdGlvbjtcbiAgbG93OiBudW1iZXI7XG4gIGhpZ2g6IG51bWJlcjtcbn1cblxuLyoqXG4gKiBBbWJpZW50IDJEIGJyb2FkY2FzdC1hbmFseXRpY3MgYmFja2dyb3VuZCBjYW52YXM6XG4gKiBzdWJ0bGUgc2Nyb2xsaW5nIHN0dWRpbyBncmlkLCBzb2Z0IGRhdGEgdGVsZW1ldHJ5IHdhdmVzLCBhbmQgbGlnaHQgc2NhbiBwdWxzZXMuXG4gKi9cbmV4cG9ydCBjbGFzcyBCcm9hZGNhc3RCYWNrZHJvcENhbnZhcyB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDE7XG4gIHByaXZhdGUgaGVpZ2h0ID0gMTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGFjcXVpcmUgMkQgY29udGV4dCBmb3IgYmFja2Ryb3AgY2FudmFzJyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDEsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy53aWR0aCA9IHc7XG4gICAgdGhpcy5oZWlnaHQgPSBoO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh3ICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKGggKiBkcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gIH1cblxuICBwdWJsaWMgdGljayhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCwgd2lkdGgsIGhlaWdodCwgdGltZSB9ID0gdGhpcztcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgLy8gU3VidGxlIGFuaW1hdGVkIGJyb2FkY2FzdCBwZXJzcGVjdGl2ZSBncmlkXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3Qgc3BhY2luZyA9IDQ4O1xuICAgIGNvbnN0IG9mZnNldFggPSAodGltZSAqIDgpICUgc3BhY2luZztcbiAgICBmb3IgKGxldCB4ID0gLXNwYWNpbmcgKyBvZmZzZXRYOyB4IDwgd2lkdGggKyBzcGFjaW5nOyB4ICs9IHNwYWNpbmcpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIGhlaWdodCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgaGVpZ2h0OyB5ICs9IHNwYWNpbmcpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgICBjdHgubGluZVRvKHdpZHRoLCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgbGl2ZSB0ZWxlbWV0cnkgc2luZSBjdXJ2ZXMgbmVhciBsb3dlciBiYWNrZHJvcFxuICAgIGNvbnN0IGRyYXdXYXZlID0gKGFtcDogbnVtYmVyLCBmcmVxOiBudW1iZXIsIHNwZWVkOiBudW1iZXIsIHlCYXNlOiBudW1iZXIsIGNvbG9yOiBzdHJpbmcpID0+IHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDw9IHdpZHRoOyB4ICs9IDE4KSB7XG4gICAgICAgIGNvbnN0IHkgPVxuICAgICAgICAgIHlCYXNlICtcbiAgICAgICAgICBNYXRoLnNpbih4ICogZnJlcSArIHRpbWUgKiBzcGVlZCkgKiBhbXAgK1xuICAgICAgICAgIE1hdGguY29zKHggKiBmcmVxICogMC41IC0gdGltZSAqIHNwZWVkICogMC43KSAqIChhbXAgKiAwLjQ1KTtcbiAgICAgICAgaWYgKHggPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9O1xuXG4gICAgZHJhd1dhdmUoMTQsIDAuMDA2LCAwLjksIGhlaWdodCAqIDAuODIsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4xNCknKTtcbiAgICBkcmF3V2F2ZSgxMCwgMC4wMDg1LCAtMC42NSwgaGVpZ2h0ICogMC44NywgJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjExKScpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cbn1cblxuLyoqXG4gKiBJbnRlcmFjdGl2ZSBNYXJnaW4tb2YtRXJyb3IgVHJ1dGggQmFyIENoYXJ0IHJlbmRlcmVkIGluIGNyaXNwIDJEIENhbnZhcy5cbiAqIERpc3BsYXlzIGNhbmRpZGF0ZS9vcHRpb24gcG9pbnQgZXN0aW1hdGVzLCBcdTAwQjFNT0UgY29uZmlkZW5jZS1pbnRlcnZhbCB3aGlza2VycyxcbiAqIGFuZCBnbG93aW5nIE9WRVJMQVAgKFN0YXRpc3RpY2FsIFRpZSkgb3IgQ0xFQVIgR0FQIChSZWFsIExlYWQpIGFubm90YXRpb25zLlxuICovXG5leHBvcnQgY2xhc3MgVHJ1dGhCYXJDYW52YXMge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSA2MDA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gMjIwO1xuICBwcml2YXRlIGN1cnJlbnRDYXNlOiBQb2xsQ2FzZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNob3dNb2UgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhbmltUHJvZ3Jlc3MgPSAwOyAvLyAwLi4xIGZvciBiYXIgZW50cmFuY2VcbiAgcHJpdmF0ZSBtb2VQcm9ncmVzcyA9IDA7IC8vIDAuLjEgZm9yIE1PRSB3aGlza2VyIHJldmVhbFxuICBwcml2YXRlIHB1bHNlVGltZSA9IDA7XG4gIHByaXZhdGUgaG92ZXJlZEluZGV4ID0gLTE7XG4gIHByaXZhdGUgc2VsZWN0ZWRJbmRleCA9IC0xO1xuICBwcml2YXRlIHJvd1JlY3RzOiBBcnJheTx7IHk6IG51bWJlcjsgaDogbnVtYmVyIH0+ID0gW107XG4gIHByaXZhdGUgb25JbnNwZWN0Q2FsbGJhY2s/OiAoaW5mbzogVHJ1dGhCYXJJbnNwZWN0SW5mbyB8IG51bGwpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCxcbiAgICBvbkluc3BlY3Q/OiAoaW5mbzogVHJ1dGhCYXJJbnNwZWN0SW5mbyB8IG51bGwpID0+IHZvaWRcbiAgKSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGFjcXVpcmUgMkQgY29udGV4dCBmb3IgVHJ1dGhCYXJDYW52YXMnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5vbkluc3BlY3RDYWxsYmFjayA9IG9uSW5zcGVjdDtcbiAgICB0aGlzLmJpbmRQb2ludGVyRXZlbnRzKCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFBvaW50ZXJFdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3QgZ2V0Um93QXQgPSAoY2xpZW50WTogbnVtYmVyKTogbnVtYmVyID0+IHtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHkgPSBjbGllbnRZIC0gcmVjdC50b3A7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucm93UmVjdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgciA9IHRoaXMucm93UmVjdHNbaV07XG4gICAgICAgIGlmICh5ID49IHIueSAmJiB5IDw9IHIueSArIHIuaCkgcmV0dXJuIGk7XG4gICAgICB9XG4gICAgICByZXR1cm4gLTE7XG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGNvbnN0IGlkeCA9IGdldFJvd0F0KGUuY2xpZW50WSk7XG4gICAgICBpZiAoaWR4ICE9PSB0aGlzLmhvdmVyZWRJbmRleCkge1xuICAgICAgICB0aGlzLmhvdmVyZWRJbmRleCA9IGlkeDtcbiAgICAgICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gaWR4ID49IDAgPyAncG9pbnRlcicgOiAnZGVmYXVsdCc7XG4gICAgICAgIHRoaXMuZW1pdEluc3BlY3QoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHtcbiAgICAgIHRoaXMuaG92ZXJlZEluZGV4ID0gLTE7XG4gICAgICB0aGlzLmVtaXRJbnNwZWN0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBjb25zdCBpZHggPSBnZXRSb3dBdChlLmNsaWVudFkpO1xuICAgICAgaWYgKGlkeCA+PSAwKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRJbmRleCA9IHRoaXMuc2VsZWN0ZWRJbmRleCA9PT0gaWR4ID8gLTEgOiBpZHg7XG4gICAgICAgIHRoaXMuZW1pdEluc3BlY3QoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdEluc3BlY3QoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLm9uSW5zcGVjdENhbGxiYWNrIHx8ICF0aGlzLmN1cnJlbnRDYXNlKSByZXR1cm47XG4gICAgY29uc3QgaWR4ID0gdGhpcy5ob3ZlcmVkSW5kZXggPj0gMCA/IHRoaXMuaG92ZXJlZEluZGV4IDogdGhpcy5zZWxlY3RlZEluZGV4O1xuICAgIGlmIChpZHggPCAwIHx8IGlkeCA+PSB0aGlzLmN1cnJlbnRDYXNlLm9wdGlvbnMubGVuZ3RoKSB7XG4gICAgICB0aGlzLm9uSW5zcGVjdENhbGxiYWNrKG51bGwpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBvcHQgPSB0aGlzLmN1cnJlbnRDYXNlLm9wdGlvbnNbaWR4XTtcbiAgICBjb25zdCBtb2UgPSB0aGlzLmN1cnJlbnRDYXNlLm1vZTtcbiAgICB0aGlzLm9uSW5zcGVjdENhbGxiYWNrKHtcbiAgICAgIG9wdGlvbjogb3B0LFxuICAgICAgbG93OiBNYXRoLm1heCgwLCArKG9wdC5wZXJjZW50IC0gbW9lKS50b0ZpeGVkKDEpKSxcbiAgICAgIGhpZ2g6IE1hdGgubWluKDEwMCwgKyhvcHQucGVyY2VudCArIG1vZSkudG9GaXhlZCgxKSksXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0Q2FzZShwb2xsQ2FzZTogUG9sbENhc2UsIHNob3dNb2U6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRDYXNlID0gcG9sbENhc2U7XG4gICAgdGhpcy5zaG93TW9lID0gc2hvd01vZTtcbiAgICB0aGlzLmFuaW1Qcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5tb2VQcm9ncmVzcyA9IHNob3dNb2UgPyAxIDogMDtcbiAgICB0aGlzLmhvdmVyZWRJbmRleCA9IC0xO1xuICAgIHRoaXMuc2VsZWN0ZWRJbmRleCA9IC0xO1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRTaG93TW9lKHNob3c6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNob3dNb2UgPSBzaG93O1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBwYXJlbnQgPSB0aGlzLmNhbnZhcy5wYXJlbnRFbGVtZW50O1xuICAgIGNvbnN0IHJlY3QgPSBwYXJlbnQgPyBwYXJlbnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkgOiB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMjgwLCBNYXRoLmZsb29yKHJlY3Qud2lkdGgpKTtcbiAgICBjb25zdCBjb3VudCA9IHRoaXMuY3VycmVudENhc2U/Lm9wdGlvbnMubGVuZ3RoID8/IDI7XG4gICAgY29uc3Qgc2hvcnRMYW5kc2NhcGUgPSB3aW5kb3cuaW5uZXJIZWlnaHQgPCA1MDA7XG4gICAgY29uc3QgdGFyZ2V0SCA9IHNob3J0TGFuZHNjYXBlXG4gICAgICA/IGNvdW50ID49IDNcbiAgICAgICAgPyAxNTZcbiAgICAgICAgOiAxMzJcbiAgICAgIDogY291bnQgPj0gM1xuICAgICAgICA/IHcgPCA0NjBcbiAgICAgICAgICA/IDIyNVxuICAgICAgICAgIDogMjQwXG4gICAgICAgIDogdyA8IDQ2MFxuICAgICAgICAgID8gMTg1XG4gICAgICAgICAgOiAxOTY7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG5cbiAgICB0aGlzLndpZHRoID0gdztcbiAgICB0aGlzLmhlaWdodCA9IHRhcmdldEg7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt3fXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0YXJnZXRIfXB4YDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodyAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0YXJnZXRIICogZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICB9XG5cbiAgcHVibGljIHRpY2soZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucHVsc2VUaW1lICs9IGR0O1xuICAgIGlmICh0aGlzLmFuaW1Qcm9ncmVzcyA8IDEpIHtcbiAgICAgIHRoaXMuYW5pbVByb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5hbmltUHJvZ3Jlc3MgKyBkdCAqIDIuOCk7XG4gICAgfVxuICAgIGNvbnN0IHRhcmdldE1vZSA9IHRoaXMuc2hvd01vZSA/IDEgOiAwO1xuICAgIGlmICh0aGlzLm1vZVByb2dyZXNzIDwgdGFyZ2V0TW9lKSB7XG4gICAgICB0aGlzLm1vZVByb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5tb2VQcm9ncmVzcyArIGR0ICogMy42KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMubW9lUHJvZ3Jlc3MgPiB0YXJnZXRNb2UpIHtcbiAgICAgIHRoaXMubW9lUHJvZ3Jlc3MgPSBNYXRoLm1heCgwLCB0aGlzLm1vZVByb2dyZXNzIC0gZHQgKiA0LjIpO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBlYXNlT3V0Q3ViaWModDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gMSAtIE1hdGgucG93KDEgLSB0LCAzKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIHdpZHRoLCBoZWlnaHQsIGN1cnJlbnRDYXNlIH0gPSB0aGlzO1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgd2lkdGgsIGhlaWdodCk7XG5cbiAgICBpZiAoIWN1cnJlbnRDYXNlKSByZXR1cm47XG5cbiAgICBjb25zdCBjb21wYWN0ID0gd2lkdGggPCA0ODA7XG4gICAgY29uc3QgcGFkTGVmdCA9IGNvbXBhY3QgPyAxMDIgOiAxNDY7XG4gICAgY29uc3QgcGFkUmlnaHQgPSBjb21wYWN0ID8gMjIgOiAzMjtcbiAgICBjb25zdCBwYWRUb3AgPSAzNDtcbiAgICBjb25zdCBwYWRCb3R0b20gPSAzMDtcbiAgICBjb25zdCBwbG90VyA9IE1hdGgubWF4KDEyMCwgd2lkdGggLSBwYWRMZWZ0IC0gcGFkUmlnaHQpO1xuICAgIGNvbnN0IHBsb3RIID0gTWF0aC5tYXgoODAsIGhlaWdodCAtIHBhZFRvcCAtIHBhZEJvdHRvbSk7XG5cbiAgICAvLyBDb21wdXRlIGNsZWFuIHNtYXJ0IGF4aXMgYm91bmRzIHNvIFx1MDBCMU1PRSBlcnJvciBiYXJzIGFyZSBzdXBlciByZWFkYWJsZVxuICAgIGNvbnN0IGxvd3MgPSBjdXJyZW50Q2FzZS5vcHRpb25zLm1hcCgobykgPT4gby5wZXJjZW50IC0gY3VycmVudENhc2UubW9lKTtcbiAgICBjb25zdCBoaWdocyA9IGN1cnJlbnRDYXNlLm9wdGlvbnMubWFwKChvKSA9PiBvLnBlcmNlbnQgKyBjdXJyZW50Q2FzZS5tb2UpO1xuICAgIGNvbnN0IG1pblZhbCA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3IoKE1hdGgubWluKC4uLmxvd3MpIC0gNikgLyAxMCkgKiAxMCk7XG4gICAgY29uc3QgbWF4VmFsID0gTWF0aC5taW4oMTAwLCBNYXRoLmNlaWwoKE1hdGgubWF4KC4uLmhpZ2hzKSArIDYpIC8gMTApICogMTApO1xuICAgIGNvbnN0IHNwYW4gPSBNYXRoLm1heCgyMCwgbWF4VmFsIC0gbWluVmFsKTtcbiAgICBjb25zdCB4T2YgPSAocGN0OiBudW1iZXIpID0+IHBhZExlZnQgKyAoKHBjdCAtIG1pblZhbCkgLyBzcGFuKSAqIHBsb3RXO1xuXG4gICAgLy8gQmFja2dyb3VuZCBjaGFydCBwbGF0ZVxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg4LCAxNiwgMzAsIDAuNzIpJztcbiAgICBjdHguZmlsbFJlY3QocGFkTGVmdCwgcGFkVG9wLCBwbG90VywgcGxvdEgpO1xuXG4gICAgLy8gVmVydGljYWwgcGVyY2VudGFnZSBncmlkbGluZXNcbiAgICBjb25zdCBzdGVwID0gc3BhbiA8PSA0MCA/IDUgOiAxMDtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTAgOiAxMX1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGZvciAobGV0IHYgPSBtaW5WYWw7IHYgPD0gbWF4VmFsOyB2ICs9IHN0ZXApIHtcbiAgICAgIGNvbnN0IGd4ID0geE9mKHYpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gdiA9PT0gNTAgPyAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMjgpJyA6ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMTQpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSB2ID09PSA1MCA/IDEuNSA6IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGd4LCBwYWRUb3ApO1xuICAgICAgY3R4LmxpbmVUbyhneCwgcGFkVG9wICsgcGxvdEgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gdiA9PT0gNTAgPyAnIzdkZDNmYycgOiAnIzk0YTNiOCc7XG4gICAgICBjdHguZmlsbFRleHQoYCR7dn0lYCwgZ3gsIHBhZFRvcCArIHBsb3RIICsgNyk7XG4gICAgfVxuXG4gICAgLy8gT3ZlcmxhcCBvciBDbGVhci1HYXAgem9uZSBiZXR3ZWVuIHRvcCAyIG9wdGlvbnMgKHdoZW4gTU9FIGxlbnMgaXMgYWN0aXZlKVxuICAgIGNvbnN0IG1vZUVhc2UgPSB0aGlzLmVhc2VPdXRDdWJpYyh0aGlzLm1vZVByb2dyZXNzKTtcbiAgICBjb25zdCBiYXJFYXNlID0gdGhpcy5lYXNlT3V0Q3ViaWModGhpcy5hbmltUHJvZ3Jlc3MpO1xuICAgIGNvbnN0IHNvcnRlZCA9IFsuLi5jdXJyZW50Q2FzZS5vcHRpb25zXS5zb3J0KChhLCBiKSA9PiBiLnBlcmNlbnQgLSBhLnBlcmNlbnQpO1xuICAgIGlmIChtb2VFYXNlID4gMC4wMiAmJiBzb3J0ZWQubGVuZ3RoID49IDIpIHtcbiAgICAgIGNvbnN0IHRvcDEgPSBzb3J0ZWRbMF07XG4gICAgICBjb25zdCB0b3AyID0gc29ydGVkWzFdO1xuICAgICAgY29uc3QgbG93MSA9IHRvcDEucGVyY2VudCAtIGN1cnJlbnRDYXNlLm1vZTtcbiAgICAgIGNvbnN0IGhpZ2gyID0gdG9wMi5wZXJjZW50ICsgY3VycmVudENhc2UubW9lO1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjc4ICsgMC4yMiAqIE1hdGguc2luKHRoaXMucHVsc2VUaW1lICogNC41KTtcblxuICAgICAgaWYgKGhpZ2gyID49IGxvdzEpIHtcbiAgICAgICAgLy8gT1ZFUkxBUCBaT05FIChTdGF0aXN0aWNhbCBUaWUhKVxuICAgICAgICBjb25zdCBveDEgPSB4T2YobG93MSk7XG4gICAgICAgIGNvbnN0IG94MiA9IHhPZihoaWdoMik7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IG1vZUVhc2U7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNDQsIDYzLCA5NCwgJHswLjE4ICogcHVsc2V9KWA7XG4gICAgICAgIGN0eC5maWxsUmVjdChveDEsIHBhZFRvcCwgTWF0aC5tYXgoMiwgb3gyIC0gb3gxKSwgcGxvdEgpO1xuXG4gICAgICAgIC8vIERpYWdvbmFsIGhhemFyZCBzdHJpcGVzIGluc2lkZSBvdmVybGFwIGJhbmRcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgucmVjdChveDEsIHBhZFRvcCwgTWF0aC5tYXgoMiwgb3gyIC0gb3gxKSwgcGxvdEgpO1xuICAgICAgICBjdHguY2xpcCgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDExMywgMTMzLCAwLjI1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBmb3IgKGxldCBzeCA9IG94MSAtIHBsb3RIOyBzeCA8IG94MiArIHBsb3RIOyBzeCArPSAxMikge1xuICAgICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBjdHgubW92ZVRvKHN4LCBwYWRUb3AgKyBwbG90SCk7XG4gICAgICAgICAgY3R4LmxpbmVUbyhzeCArIHBsb3RILCBwYWRUb3ApO1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfVxuICAgICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAgIC8vIFRvcCBiYWRnZSBjYWxsb3V0IGZvciBPdmVybGFwXG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IG1vZUVhc2U7XG4gICAgICAgIGNvbnN0IG1pZFggPSBNYXRoLm1heChwYWRMZWZ0ICsgNzQsIE1hdGgubWluKHBhZExlZnQgKyBwbG90VyAtIDc0LCAob3gxICsgb3gyKSAvIDIpKTtcbiAgICAgICAgY29uc3QgYmFkZ2VUZXh0ID0gYE9WRVJMQVA6ICR7bG93MS50b0ZpeGVkKDEpfSVcdTIwMTMke2hpZ2gyLnRvRml4ZWQoMSl9JSAoVElFKWA7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDExfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChiYWRnZVRleHQpLndpZHRoICsgMTY7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2JlMTIzYyc7XG4gICAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgbWlkWCAtIHR3IC8gMiwgNiwgdHcsIDIxLCA1KTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmMWYyJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChiYWRnZVRleHQsIG1pZFgsIDE2LjUpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQ0xFQVIgR0FQIChSZWFsIFN0YXRpc3RpY2FsIExlYWQhKVxuICAgICAgICBjb25zdCBneDEgPSB4T2YoaGlnaDIpO1xuICAgICAgICBjb25zdCBneDIgPSB4T2YobG93MSk7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IG1vZUVhc2U7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgzNCwgMTk3LCA5NCwgJHswLjE1ICogcHVsc2V9KWA7XG4gICAgICAgIGN0eC5maWxsUmVjdChneDEsIHBhZFRvcCwgTWF0aC5tYXgoMiwgZ3gyIC0gZ3gxKSwgcGxvdEgpO1xuXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDc0LCAyMjIsIDEyOCwgMC41NSknO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGd4MSwgcGFkVG9wKTtcbiAgICAgICAgY3R4LmxpbmVUbyhneDEsIHBhZFRvcCArIHBsb3RIKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhneDIsIHBhZFRvcCk7XG4gICAgICAgIGN0eC5saW5lVG8oZ3gyLCBwYWRUb3AgKyBwbG90SCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgICBjb25zdCBtaWRYID0gTWF0aC5tYXgocGFkTGVmdCArIDc0LCBNYXRoLm1pbihwYWRMZWZ0ICsgcGxvdFcgLSA3NCwgKGd4MSArIGd4MikgLyAyKSk7XG4gICAgICAgIGNvbnN0IGdhcFB0cyA9IChsb3cxIC0gaGlnaDIpLnRvRml4ZWQoMSk7XG4gICAgICAgIGNvbnN0IGJhZGdlVGV4dCA9IGBDTEVBUiBHQVA6ICske2dhcFB0c30lIChOTyBPVkVSTEFQKWA7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDExfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChiYWRnZVRleHQpLndpZHRoICsgMTY7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzE1ODAzZCc7XG4gICAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgbWlkWCAtIHR3IC8gMiwgNiwgdHcsIDIxLCA1KTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjBmZGY0JztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChiYWRnZVRleHQsIG1pZFgsIDE2LjUpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAobW9lRWFzZSA8PSAwLjAyKSB7XG4gICAgICAvLyBIaW50IGJhbm5lciB3aGVuIFRydXRoIEJhcnMgYXJlIE9GRlxuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDEwIDogMTF9cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dCgnUkFXIEhFQURMSU5FIE5VTUJFUlMgT05MWSBcdTIwMTQgVE9HR0xFIFRSVVRIIEJBUlMgKFx1MDBCMU1PRSkgVE8gSU5TUEVDVCcsIHBhZExlZnQsIDE2KTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IGVhY2ggY2FuZGlkYXRlL29wdGlvbiByb3dcbiAgICBjb25zdCBjb3VudCA9IGN1cnJlbnRDYXNlLm9wdGlvbnMubGVuZ3RoO1xuICAgIGNvbnN0IHJvd0ggPSBwbG90SCAvIGNvdW50O1xuICAgIHRoaXMucm93UmVjdHMgPSBbXTtcblxuICAgIGN1cnJlbnRDYXNlLm9wdGlvbnMuZm9yRWFjaCgob3B0LCBpKSA9PiB7XG4gICAgICBjb25zdCByeSA9IHBhZFRvcCArIGkgKiByb3dIO1xuICAgICAgY29uc3QgY3kgPSByeSArIHJvd0ggLyAyO1xuICAgICAgdGhpcy5yb3dSZWN0cy5wdXNoKHsgeTogcnksIGg6IHJvd0ggfSk7XG5cbiAgICAgIGNvbnN0IGlzQWN0aXZlID0gaSA9PT0gdGhpcy5ob3ZlcmVkSW5kZXggfHwgaSA9PT0gdGhpcy5zZWxlY3RlZEluZGV4O1xuICAgICAgaWYgKGlzQWN0aXZlKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDgpJztcbiAgICAgICAgY3R4LmZpbGxSZWN0KDAsIHJ5ICsgMiwgd2lkdGgsIHJvd0ggLSA0KTtcbiAgICAgIH1cblxuICAgICAgLy8gUm93IGRpdmlkZXJcbiAgICAgIGlmIChpID4gMCkge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjE0KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocGFkTGVmdCwgcnkpO1xuICAgICAgICBjdHgubGluZVRvKHBhZExlZnQgKyBwbG90VywgcnkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIExlZnQgbGFiZWwgKENhbmRpZGF0ZSBOYW1lICsgVGFnKVxuICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTIgOiAxNH1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgICBjdHguZmlsbFRleHQob3B0LmxhYmVsLCBwYWRMZWZ0IC0gMTIsIGN5IC0gNyk7XG5cbiAgICAgIGN0eC5mb250ID0gYDQwMCAke2NvbXBhY3QgPyAxMCA6IDExfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICAgIGN0eC5maWxsVGV4dChvcHQucGFydHlPclRhZywgcGFkTGVmdCAtIDEyLCBjeSArIDkpO1xuXG4gICAgICAvLyBCYXIgZmlsbCBmcm9tIGF4aXMgbGVmdCB1cCB0byBwb2ludCBlc3RpbWF0ZVxuICAgICAgY29uc3QgYmFySCA9IGNvdW50ID49IDMgPyAyMiA6IDI4O1xuICAgICAgY29uc3QgdGFyZ2V0WCA9IHhPZihvcHQucGVyY2VudCk7XG4gICAgICBjb25zdCBhbmltYXRlZFggPSBwYWRMZWZ0ICsgKHRhcmdldFggLSBwYWRMZWZ0KSAqIGJhckVhc2U7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gb3B0LmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gdGhpcy5zaG93TW9lID8gMC4zNCA6IDAuODU7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHBhZExlZnQsIGN5IC0gYmFySCAvIDIsIE1hdGgubWF4KDQsIGFuaW1hdGVkWCAtIHBhZExlZnQpLCBiYXJILCA0KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAvLyBQb2ludCBlc3RpbWF0ZSB2ZXJ0aWNhbCBtYXJrZXIgLyBkb3RcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBvcHQuY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGFuaW1hdGVkWCwgY3ksIGlzQWN0aXZlID8gNiA6IDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzA4MTAxZSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gUG9pbnQgZXN0aW1hdGUgbnVtZXJpYyBsYWJlbFxuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDEyIDogMTN9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgaWYgKG1vZUVhc2UgPCAwLjMpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjhmYWZjJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGAke29wdC5wZXJjZW50fSVgLCBhbmltYXRlZFggKyAxMCwgY3kpO1xuICAgICAgfVxuXG4gICAgICAvLyBNYXJnaW4tb2YtRXJyb3IgVHJ1dGggQmFyIFdoaXNrZXJzIChcdTAwQjFNT0UpXG4gICAgICBpZiAobW9lRWFzZSA+IDAuMDIpIHtcbiAgICAgICAgY29uc3QgbG93UGN0ID0gTWF0aC5tYXgoMCwgb3B0LnBlcmNlbnQgLSBjdXJyZW50Q2FzZS5tb2UpO1xuICAgICAgICBjb25zdCBoaWdoUGN0ID0gTWF0aC5taW4oMTAwLCBvcHQucGVyY2VudCArIGN1cnJlbnRDYXNlLm1vZSk7XG4gICAgICAgIGNvbnN0IGx4ID0geE9mKG9wdC5wZXJjZW50IC0gY3VycmVudENhc2UubW9lICogbW9lRWFzZSk7XG4gICAgICAgIGNvbnN0IGh4ID0geE9mKG9wdC5wZXJjZW50ICsgY3VycmVudENhc2UubW9lICogbW9lRWFzZSk7XG5cbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gbW9lRWFzZTtcblxuICAgICAgICAvLyBDb25maWRlbmNlIGludGVydmFsIGdsb3dpbmcgY2Fwc3VsZVxuICAgICAgICBjdHguZmlsbFN0eWxlID0gb3B0LmNvbG9yO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI1ICogbW9lRWFzZTtcbiAgICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBseCwgY3kgLSBiYXJIIC8gMiArIDIsIE1hdGgubWF4KDQsIGh4IC0gbHgpLCBiYXJIIC0gNCwgNCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgICAgLy8gQ3Jpc3Agd2hpc2tlciBsaW5lICsgZW5kIGNhcHNcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gbW9lRWFzZTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gb3B0LmNvbG9yO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGx4LCBjeSk7XG4gICAgICAgIGN0eC5saW5lVG8oaHgsIGN5KTtcbiAgICAgICAgLy8gTGVmdCBjYXBcbiAgICAgICAgY3R4Lm1vdmVUbyhseCwgY3kgLSA5KTtcbiAgICAgICAgY3R4LmxpbmVUbyhseCwgY3kgKyA5KTtcbiAgICAgICAgLy8gUmlnaHQgY2FwXG4gICAgICAgIGN0eC5tb3ZlVG8oaHgsIGN5IC0gOSk7XG4gICAgICAgIGN0eC5saW5lVG8oaHgsIGN5ICsgOSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBDZW50ZXIgcG9pbnQgZG90IG9uIHRvcCBvZiB3aGlza2VyXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyh0YXJnZXRYLCBjeSwgNC41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IG9wdC5jb2xvcjtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBFeGFjdCByYW5nZSB0ZXh0IHBpbGwgYWJvdmUvYmVzaWRlIHdoaXNrZXJcbiAgICAgICAgY29uc3QgcmFuZ2VUZXh0ID0gYCR7bG93UGN0LnRvRml4ZWQoMSl9JVx1MjAxMyR7aGlnaFBjdC50b0ZpeGVkKDEpfSVgO1xuICAgICAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTAgOiAxMX1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjhmYWZjJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChyYW5nZVRleHQsIChseCArIGh4KSAvIDIsIGN5IC0gMTEpO1xuXG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBPdXRlciBjcmlzcCBib3JkZXIgZm9yIGNoYXJ0IGFyZWFcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMjgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc3Ryb2tlUmVjdChwYWRMZWZ0LCBwYWRUb3AsIHBsb3RXLCBwbG90SCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHJhZGl1cyA9IE1hdGgubWluKHIsIHcgLyAyLCBoIC8gMik7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHJhZGl1cywgeSk7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5LCB4ICsgdywgeSArIGgsIHJhZGl1cyk7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHJhZGl1cyk7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCByYWRpdXMpO1xuICAgIGN0eC5hcmNUbyh4LCB5LCB4ICsgdywgeSwgcmFkaXVzKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnY2xpY2snXG4gIHwgJ3RvZ2dsZSdcbiAgfCAnaGlnaGxpZ2h0J1xuICB8ICd3YXJuaW5nJ1xuICB8ICd3aXphcmQnXG4gIHwgJ3N1Y2Nlc3MnXG4gIHwgJ2Vycm9yJ1xuICB8ICdicm9hZGNhc3QnO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbmV3c3Jvb20ubXAzJyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gIHRvZ2dsZTogJ2Fzc2V0cy9hdWRpby9zZnhfdG9nZ2xlLndhdicsXG4gIGhpZ2hsaWdodDogJ2Fzc2V0cy9hdWRpby9zZnhfaGlnaGxpZ2h0LndhdicsXG4gIHdhcm5pbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dhcm5pbmcud2F2JyxcbiAgd2l6YXJkOiAnYXNzZXRzL2F1ZGlvL3NmeF93aXphcmQud2F2JyxcbiAgc3VjY2VzczogJ2Fzc2V0cy9hdWRpby9zZnhfc3VjY2Vzcy53YXYnLFxuICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgYnJvYWRjYXN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9icm9hZGNhc3Qud2F2Jyxcbn07XG5cbmNvbnN0IGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICBiZ21Wb2x1bWU6IDAuMjQsXG4gIHNmeFZvbHVtZTogMC42NSxcbiAgbXV0ZVN0b3JhZ2VLZXk6ICdtYXJnaW5fb2ZfdHJ1dGhfbXV0ZWQnLFxuICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxufSk7XG5cbmxldCBsb2FkUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xubGV0IGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuZXhwb3J0IGZ1bmN0aW9uIHByZWxvYWRBdWRpbygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKCFsb2FkUHJvbWlzZSkge1xuICAgIGxvYWRQcm9taXNlID0gYXVkaW9cbiAgICAgIC5sb2FkKFRSQUNLUylcbiAgICAgIC50aGVuKCgpID0+IHVuZGVmaW5lZClcbiAgICAgIC5jYXRjaCgoKSA9PiB1bmRlZmluZWQpO1xuICB9XG4gIHJldHVybiBsb2FkUHJvbWlzZTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHVubG9ja0FuZFN0YXJ0QmdtKCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IGF1ZGlvLnVubG9jaygpO1xuICAgIGF3YWl0IHByZWxvYWRBdWRpbygpO1xuICAgIGlmICghYmdtU3RhcnRlZCkge1xuICAgICAgYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICBhdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBHcmFjZWZ1bCBmYWxsYmFjayBpZiBhdWRpbyBjb250ZXh0IGlzIHVuYXZhaWxhYmxlXG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBsYXlTZngoa2V5OiBTZnhLZXksIHZvbHVtZSA9IDAuNyk6IHZvaWQge1xuICB0cnkge1xuICAgIGF1ZGlvLnBsYXlTZngoa2V5LCB7IHZvbHVtZSB9KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGF1ZGlvIGVycm9yc1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICByZXR1cm4gYXVkaW8udG9nZ2xlTXV0ZSgpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgcmV0dXJuIGF1ZGlvLmlzTXV0ZWQoKTtcbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgZGVsZXRlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFBPTExfQ0FTRVMgfSBmcm9tICcuL2RhdGEvY2FzZXMnO1xuaW1wb3J0IHsgQ09OQ0VQVF9XSVpBUkRTIH0gZnJvbSAnLi9kYXRhL2NvbmNlcHRzJztcbmltcG9ydCB7IEJyb2FkY2FzdEJhY2tkcm9wQ2FudmFzLCBUcnV0aEJhckNhbnZhcyB9IGZyb20gJy4vY2hhcnRzL1RydXRoQmFyQ2FudmFzJztcbmltcG9ydCB7IHByZWxvYWRBdWRpbywgdW5sb2NrQW5kU3RhcnRCZ20sIHBsYXlTZngsIHRvZ2dsZU11dGUsIGlzTXV0ZWQgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB0eXBlIHtcbiAgQ29uY2VwdElkLFxuICBHYW1lSGFuZGxlLFxuICBMaWZldGltZVJlY29yZCxcbiAgUG9sbENhc2UsXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5TdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ21hcmdpbl9vZl90cnV0aF9ydW5fdjEnO1xuY29uc3QgUkVDT1JEX0tFWSA9ICdtYXJnaW5fb2ZfdHJ1dGhfcmVjb3JkX3YxJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgY2FzZUluZGV4OiAwLFxuICBzY29yZTogMCxcbiAgY3JlZGliaWxpdHk6IDEwMCxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgY29tcGxldGVkQ2FzZXM6IFtdLFxufTtcblxuY29uc3QgREVGQVVMVF9SRUNPUkQ6IExpZmV0aW1lUmVjb3JkID0ge1xuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RDcmVkaWJpbGl0eTogMCxcbiAgY2FzZXNNYXN0ZXJlZDogMCxcbn07XG5cbmZ1bmN0aW9uIGdldFJhbmsoc2NvcmU6IG51bWJlcik6IHN0cmluZyB7XG4gIGlmIChzY29yZSA+PSAxNDAwKSByZXR1cm4gJ0NoaWVmIERhdGEgRWRpdG9yJztcbiAgaWYgKHNjb3JlID49IDEwMDApIHJldHVybiAnU2VuaW9yIFBvbGwgQW5hbHlzdCc7XG4gIGlmIChzY29yZSA+PSA2MDApIHJldHVybiAnRGF0YSBEZXNrIFJlcG9ydGVyJztcbiAgaWYgKHNjb3JlID49IDI1MCkgcmV0dXJuICdKdW5pb3IgRmFjdC1DaGVja2VyJztcbiAgcmV0dXJuICdOZXdzcm9vbSBJbnRlcm4nO1xufVxuXG5mdW5jdGlvbiBlc2NhcGVIdG1sKHRleHQ6IHN0cmluZyk6IHN0cmluZyB7XG4gIHJldHVybiB0ZXh0XG4gICAgLnJlcGxhY2UoLyYvZywgJyZhbXA7JylcbiAgICAucmVwbGFjZSgvPC9nLCAnJmx0OycpXG4gICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgIC5yZXBsYWNlKC9cIi9nLCAnJnF1b3Q7Jyk7XG59XG5cbmNsYXNzIE1hcmdpbk9mVHJ1dGhHYW1lIHtcbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBjYXNlSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBjcmVkaWJpbGl0eSA9IDEwMDtcbiAgcHJpdmF0ZSBzZWVuQ29uY2VwdHMgPSBuZXcgU2V0PENvbmNlcHRJZD4oKTtcbiAgcHJpdmF0ZSBjb21wbGV0ZWRDYXNlcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHJlY29yZDogTGlmZXRpbWVSZWNvcmQgPSB7IC4uLkRFRkFVTFRfUkVDT1JEIH07XG4gIHByaXZhdGUgaGFzU2F2ZWRSdW4gPSBmYWxzZTtcblxuICAvLyBQZXItY2FzZSB3b3JraW5nIHN0YXRlXG4gIHByaXZhdGUgbW9lVmlzaWJsZSA9IGZhbHNlO1xuICBwcml2YXRlIGhhc0luc3BlY3RlZE1vZSA9IGZhbHNlO1xuICBwcml2YXRlIHNtYWxsU2FtcGxlRmxhZ2dlZCA9IGZhbHNlO1xuICBwcml2YXRlIGZvdW5kQmlhc0lkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHNlbGVjdGVkSGVhZGxpbmVJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDsgLy8gMCA9IGluYWN0aXZlLCAxID0gdG9nZ2xlIE1PRSwgMiA9IHBpY2sgaGVhZGxpbmUgJiBwdWJsaXNoXG4gIHByaXZhdGUgd2l6YXJkUXVldWU6IENvbmNlcHRJZFtdID0gW107XG4gIHByaXZhdGUgbW9kYWxPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgLy8gQ2FudmFzZXMgJiByQUZcbiAgcHJpdmF0ZSBiYWNrZHJvcENhbnZhczogQnJvYWRjYXN0QmFja2Ryb3BDYW52YXM7XG4gIHByaXZhdGUgdHJ1dGhCYXJDYW52YXM6IFRydXRoQmFyQ2FudmFzO1xuICBwcml2YXRlIGxhc3RUaW1lID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG5cbiAgLy8gRE9NIGVsZW1lbnRzXG4gIHByaXZhdGUgZWxUaXRsZVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zY3JlZW4nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbERlc2tTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVzay1zY3JlZW4nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEVuZFNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc2NyZWVuJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkNvbnRpbnVlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb250aW51ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQnRuVGl0bGVNdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10aXRsZS1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUaXRsZVJlY29yZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1yZWNvcmQnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGVsSHVkQ2FzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2FzZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkUmFuayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmFuaycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkQ3JlZEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNyZWQtZmlsbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkQ3JlZFZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY3JlZC12YWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuR2xvc3NhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFdpcmVDYXRlZ29yeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXJlLWNhdGVnb3J5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxXaXJlT3V0bGV0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpcmUtb3V0bGV0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxXaXJlSGVhZGxpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2lyZS1oZWFkbGluZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsUG9sbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BvbGwtdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0blRvZ2dsZU1vZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG9nZ2xlLW1vZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsTW9lVG9nZ2xlVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2UtdG9nZ2xlLXRleHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNhbXBsZVBpbGxXcmFwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NhbXBsZS1waWxsLXdyYXAnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbE1vZVBpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9lLXBpbGwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFBvcFBpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9wLXBpbGwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEluc3BlY3RSZWFkb3V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3BlY3QtcmVhZG91dCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZWxTdXJ2ZXlQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdXJ2ZXktcGFuZWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJpYXNDb3VudGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JpYXMtY291bnRlcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU3VydmV5Q29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1cnZleS1xdWVzdGlvbnMtY29udGFpbmVyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCaWFzRmVlZGJhY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmlhcy1mZWVkYmFjaycpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZWxCcmllZlNwZWFrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWYtc3BlYWtlcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnJpZWZUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JyaWVmLXRleHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENoZWNrbGlzdFJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGVja2xpc3Qtcm93JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIZWFkbGluZUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGVhZGxpbmUtbGlzdCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsUHVibGlzaEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwdWJsaXNoLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZWxNb2RhbEJhY2tkcm9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhY2tkcm9wJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxNb2RhbENhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtY2FyZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTW9kYWxDb250ZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNvbnRlbnQnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGVsRW5kQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWJhZGdlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxFbmRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEVuZFN1YnRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zdWJ0aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsRW5kU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxFbmRDcmVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1jcmVkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxFbmRSYW5rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1yYW5rJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5QbGF5QWdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkVuZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lbmQtdGl0bGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmJhY2tkcm9wQ2FudmFzID0gbmV3IEJyb2FkY2FzdEJhY2tkcm9wQ2FudmFzKFxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JhY2tkcm9wLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50XG4gICAgKTtcbiAgICB0aGlzLnRydXRoQmFyQ2FudmFzID0gbmV3IFRydXRoQmFyQ2FudmFzKFxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RydXRoLWJhci1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCxcbiAgICAgIChpbmZvKSA9PiB7XG4gICAgICAgIGlmICghaW5mbykge1xuICAgICAgICAgIHRoaXMuZWxJbnNwZWN0UmVhZG91dC50ZXh0Q29udGVudCA9ICdUYXAgb3IgaG92ZXIgYSBiYXIgdG8gaW5zcGVjdCByYW5nZSc7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlKCk7XG4gICAgICAgIGlmICh0aGlzLm1vZVZpc2libGUpIHtcbiAgICAgICAgICB0aGlzLmVsSW5zcGVjdFJlYWRvdXQudGV4dENvbnRlbnQgPSBgJHtpbmZvLm9wdGlvbi5sYWJlbH06ICR7aW5mby5sb3cudG9GaXhlZCgxKX0lXHUyMDEzJHtpbmZvLmhpZ2gudG9GaXhlZCgxKX0lIChwb2ludCAke2luZm8ub3B0aW9uLnBlcmNlbnR9JSBcdTAwQjEke2MubW9lfSUpYDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmVsSW5zcGVjdFJlYWRvdXQudGV4dENvbnRlbnQgPSBgJHtpbmZvLm9wdGlvbi5sYWJlbH06ICR7aW5mby5vcHRpb24ucGVyY2VudH0lIChUdXJuIG9uIFRydXRoIEJhcnMgZm9yIFx1MDBCMSR7Yy5tb2V9JSByYW5nZSlgO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgKTtcblxuICAgIHRoaXMuYmluZFVJRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuaHlkcmF0ZVN0b3JhZ2UoKTtcbiAgICBwcmVsb2FkQXVkaW8oKTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICB0aGlzLmJhY2tkcm9wQ2FudmFzLnJlc2l6ZSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy50cnV0aEJhckNhbnZhcy5yZXNpemUoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMubGFzdFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLmxvb3AodGhpcy5sYXN0VGltZSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTdG9yYWdlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBbcmF3U2F2ZSwgcmF3UmVjb3JkXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgICAgbG9hZFN0YXRlPFNhdmVEYXRhIHwgbnVsbD4oU0FWRV9LRVksIG51bGwpLFxuICAgICAgICBsb2FkU3RhdGU8TGlmZXRpbWVSZWNvcmQ+KFJFQ09SRF9LRVksIERFRkFVTFRfUkVDT1JEKSxcbiAgICAgIF0pO1xuXG4gICAgICB0aGlzLnJlY29yZCA9IHtcbiAgICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3UmVjb3JkPy5oaWdoU2NvcmUpID8gcmF3UmVjb3JkLmhpZ2hTY29yZSA6IDAsXG4gICAgICAgIGJlc3RDcmVkaWJpbGl0eTogTnVtYmVyLmlzRmluaXRlKHJhd1JlY29yZD8uYmVzdENyZWRpYmlsaXR5KSA/IHJhd1JlY29yZC5iZXN0Q3JlZGliaWxpdHkgOiAwLFxuICAgICAgICBjYXNlc01hc3RlcmVkOiBOdW1iZXIuaXNGaW5pdGUocmF3UmVjb3JkPy5jYXNlc01hc3RlcmVkKSA/IHJhd1JlY29yZC5jYXNlc01hc3RlcmVkIDogMCxcbiAgICAgIH07XG5cbiAgICAgIGlmIChcbiAgICAgICAgcmF3U2F2ZSAmJlxuICAgICAgICB0eXBlb2YgcmF3U2F2ZSA9PT0gJ29iamVjdCcgJiZcbiAgICAgICAgTnVtYmVyLmlzRmluaXRlKHJhd1NhdmUuY2FzZUluZGV4KSAmJlxuICAgICAgICByYXdTYXZlLmNhc2VJbmRleCA+IDAgJiZcbiAgICAgICAgcmF3U2F2ZS5jYXNlSW5kZXggPCBQT0xMX0NBU0VTLmxlbmd0aCAmJlxuICAgICAgICBOdW1iZXIuaXNGaW5pdGUocmF3U2F2ZS5jcmVkaWJpbGl0eSkgJiZcbiAgICAgICAgcmF3U2F2ZS5jcmVkaWJpbGl0eSA+IDBcbiAgICAgICkge1xuICAgICAgICB0aGlzLmhhc1NhdmVkUnVuID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5jYXNlSW5kZXggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihQT0xMX0NBU0VTLmxlbmd0aCAtIDEsIHJhd1NhdmUuY2FzZUluZGV4KSk7XG4gICAgICAgIHRoaXMuc2NvcmUgPSBOdW1iZXIuaXNGaW5pdGUocmF3U2F2ZS5zY29yZSkgPyByYXdTYXZlLnNjb3JlIDogMDtcbiAgICAgICAgdGhpcy5jcmVkaWJpbGl0eSA9IE1hdGgubWF4KDEwLCBNYXRoLm1pbigxMDAsIHJhd1NhdmUuY3JlZGliaWxpdHkpKTtcbiAgICAgICAgdGhpcy5zZWVuQ29uY2VwdHMgPSBuZXcgU2V0KEFycmF5LmlzQXJyYXkocmF3U2F2ZS5zZWVuQ29uY2VwdHMpID8gcmF3U2F2ZS5zZWVuQ29uY2VwdHMgOiBbXSk7XG4gICAgICAgIHRoaXMuY29tcGxldGVkQ2FzZXMgPSBuZXcgU2V0KEFycmF5LmlzQXJyYXkocmF3U2F2ZS5jb21wbGV0ZWRDYXNlcykgPyByYXdTYXZlLmNvbXBsZXRlZENhc2VzIDogW10pO1xuICAgICAgICB0aGlzLmVsQnRuQ29udGludWUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMucmVuZGVyVGl0bGVNZXRhKCk7XG5cbiAgICAgIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAgICgpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgW1NBVkVfS0VZXTogdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpLFxuICAgICAgICAgICAgW1JFQ09SRF9LRVldOiB0aGlzLnJlY29yZCxcbiAgICAgICAgICB9O1xuICAgICAgICB9LFxuICAgICAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgICAgICk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgc3RvcmFnZSBmYWxsYmFja1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTYXZlU25hcHNob3QoKTogU2F2ZURhdGEge1xuICAgIHJldHVybiB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgY2FzZUluZGV4OiB0aGlzLmNhc2VJbmRleCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgY3JlZGliaWxpdHk6IHRoaXMuY3JlZGliaWxpdHksXG4gICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmZyb20odGhpcy5zZWVuQ29uY2VwdHMpLFxuICAgICAgY29tcGxldGVkQ2FzZXM6IEFycmF5LmZyb20odGhpcy5jb21wbGV0ZWRDYXNlcyksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgcGVyc2lzdFByb2dyZXNzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMucmVjb3JkLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMucmVjb3JkLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy5yZWNvcmQuYmVzdENyZWRpYmlsaXR5ID0gTWF0aC5tYXgodGhpcy5yZWNvcmQuYmVzdENyZWRpYmlsaXR5LCB0aGlzLmNyZWRpYmlsaXR5KTtcbiAgICB0aGlzLnJlY29yZC5jYXNlc01hc3RlcmVkID0gTWF0aC5tYXgodGhpcy5yZWNvcmQuY2FzZXNNYXN0ZXJlZCwgdGhpcy5jb21wbGV0ZWRDYXNlcy5zaXplKTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgc2F2ZVN0YXRlKFJFQ09SRF9LRVksIHRoaXMucmVjb3JkKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbFxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGl0bGVNZXRhKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnJlY29yZC5oaWdoU2NvcmUgPiAwKSB7XG4gICAgICB0aGlzLmVsVGl0bGVSZWNvcmQudGV4dENvbnRlbnQgPSBgQkVTVCBTQ09SRTogJHt0aGlzLnJlY29yZC5oaWdoU2NvcmV9IFx1MjAyMiBDQVNFUzogJHt0aGlzLnJlY29yZC5jYXNlc01hc3RlcmVkfS8ke1BPTExfQ0FTRVMubGVuZ3RofWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxUaXRsZVJlY29yZC50ZXh0Q29udGVudCA9IGAke1BPTExfQ0FTRVMubGVuZ3RofSBMSVZFIFBPTEwgQ0FTRVMgXHUyMDIyIEtcdTIwMTMxMiAmIEZBTUlMWSBGUklFTkRMWWA7XG4gICAgfVxuICAgIHRoaXMuc3luY011dGVMYWJlbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY011dGVMYWJlbHMoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSBpc011dGVkKCk7XG4gICAgdGhpcy5lbEJ0blRpdGxlTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNyBNVVRFRCcgOiAnXHVEODNEXHVERDBBIEFVRElPJztcbiAgICB0aGlzLmVsQnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgfVxuXG4gIHByaXZhdGUgYmluZFVJRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuZWxCdG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBwbGF5U2Z4KCdicm9hZGNhc3QnKTtcbiAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBwbGF5U2Z4KCdicm9hZGNhc3QnKTtcbiAgICAgIHRoaXMucmVzdW1lU2F2ZWRSdW4oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5UaXRsZU11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUxhYmVscygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUxhYmVscygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bkdsb3NzYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgcGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5TW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5Ub2dnbGVNb2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnRvZ2dsZU1vZVRydXRoQmFycygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbFB1Ymxpc2hCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZVB1Ymxpc2goKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5QbGF5QWdhaW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBwbGF5U2Z4KCdicm9hZGNhc3QnKTtcbiAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5FbmRUaXRsZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnNob3dTY3JlZW4oJ3RpdGxlJyk7XG4gICAgICB0aGlzLnJlbmRlclRpdGxlTWV0YSgpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzOiBNIG9yIFNwYWNlIHRvZ2dsZXMgVHJ1dGggQmFycywgQXJyb3dVcC9BcnJvd0Rvd24gY3ljbGVzIGhlYWRsaW5lcywgRW50ZXIgcHVibGlzaGVzIG9yIGNsb3NlcyBtb2RhbFxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLm1vZGFsT3Blbikge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy50b2dnbGVNb2VUcnV0aEJhcnMoKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdBcnJvd1JpZ2h0Jykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmN5Y2xlSGVhZGxpbmVTZWxlY3Rpb24oMSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1VwJyB8fCBlLmtleSA9PT0gJ0Fycm93TGVmdCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jeWNsZUhlYWRsaW5lU2VsZWN0aW9uKC0xKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJyAmJiB0aGlzLnNlbGVjdGVkSGVhZGxpbmVJZCkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmhhbmRsZVB1Ymxpc2goKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLm1vZGFsT3BlbiAmJiAoZS5rZXkgPT09ICdFc2NhcGUnIHx8IGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGNvbnN0IGFjdGlvbkJ0biA9IHRoaXMuZWxNb2RhbENvbnRlbnQucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oJ2J1dHRvbicpO1xuICAgICAgICBpZiAoYWN0aW9uQnRuKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIGFjdGlvbkJ0bi5jbGljaygpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGN5Y2xlSGVhZGxpbmVTZWxlY3Rpb24oZGlyOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZSgpO1xuICAgIGlmICghYy5oZWFkbGluZXMubGVuZ3RoKSByZXR1cm47XG4gICAgY29uc3QgY3VySWR4ID0gYy5oZWFkbGluZXMuZmluZEluZGV4KChoKSA9PiBoLmlkID09PSB0aGlzLnNlbGVjdGVkSGVhZGxpbmVJZCk7XG4gICAgY29uc3QgbmV4dElkeCA9XG4gICAgICBjdXJJZHggPCAwXG4gICAgICAgID8gMFxuICAgICAgICA6IChjdXJJZHggKyBkaXIgKyBjLmhlYWRsaW5lcy5sZW5ndGgpICUgYy5oZWFkbGluZXMubGVuZ3RoO1xuICAgIGNvbnN0IHRhcmdldCA9IGMuaGVhZGxpbmVzW25leHRJZHhdO1xuICAgIHBsYXlTZngoJ2NsaWNrJyk7XG4gICAgdGhpcy5zZWxlY3RlZEhlYWRsaW5lSWQgPSB0YXJnZXQuaWQ7XG4gICAgdGhpcy5lbEhlYWRsaW5lTGlzdC5xdWVyeVNlbGVjdG9yQWxsKCcuaGVhZGxpbmUtb3B0JykuZm9yRWFjaCgobm9kZSkgPT4ge1xuICAgICAgY29uc3QgaXNTZWwgPSAobm9kZSBhcyBIVE1MRWxlbWVudCkuZGF0YXNldC5oZWFkbGluZUlkID09PSB0YXJnZXQuaWQ7XG4gICAgICBub2RlLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgaXNTZWwpO1xuICAgICAgbm9kZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtY2hlY2tlZCcsIGlzU2VsID8gJ3RydWUnIDogJ2ZhbHNlJyk7XG4gICAgfSk7XG4gICAgdGhpcy51cGRhdGVDaGVja2xpc3RBbmRQdWJsaXNoKCk7XG4gICAgdGhpcy5zeW5jV2luZG93SGFuZGxlKCk7XG4gIH1cblxuICBwcml2YXRlIGN1cnJlbnRDYXNlKCk6IFBvbGxDYXNlIHtcbiAgICByZXR1cm4gUE9MTF9DQVNFU1tNYXRoLm1heCgwLCBNYXRoLm1pbihQT0xMX0NBU0VTLmxlbmd0aCAtIDEsIHRoaXMuY2FzZUluZGV4KSldO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93U2NyZWVuKG5leHQ6IFNjcmVlblN0YXRlKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSBuZXh0O1xuICAgIHRoaXMuZWxUaXRsZVNjcmVlbi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBuZXh0ICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLmVsRGVza1NjcmVlbi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBuZXh0ICE9PSAncGxheWluZycpO1xuICAgIHRoaXMuZWxFbmRTY3JlZW4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgbmV4dCAhPT0gJ2dhbWVvdmVyJyAmJiBuZXh0ICE9PSAndmljdG9yeScpO1xuICAgIHRoaXMuc3luY1dpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICBkZWxldGVTdGF0ZShTQVZFX0tFWSkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcbiAgICB0aGlzLmhhc1NhdmVkUnVuID0gZmFsc2U7XG4gICAgdGhpcy5lbEJ0bkNvbnRpbnVlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY2FzZUluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmNyZWRpYmlsaXR5ID0gMTAwO1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmNsZWFyKCk7XG4gICAgdGhpcy5jb21wbGV0ZWRDYXNlcy5jbGVhcigpO1xuICAgIHRoaXMuc2hvd1NjcmVlbigncGxheWluZycpO1xuICAgIHRoaXMubG9hZENhc2UoMCwgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIHJlc3VtZVNhdmVkUnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2hvd1NjcmVlbigncGxheWluZycpO1xuICAgIHRoaXMubG9hZENhc2UodGhpcy5jYXNlSW5kZXgsIGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZENhc2UoaW5kZXg6IG51bWJlciwgc2hvd1R1dG9yaWFsSW50cm86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmNhc2VJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlKCk7XG5cbiAgICB0aGlzLm1vZVZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLmhhc0luc3BlY3RlZE1vZSA9IGZhbHNlO1xuICAgIHRoaXMuc21hbGxTYW1wbGVGbGFnZ2VkID0gZmFsc2U7XG4gICAgdGhpcy5mb3VuZEJpYXNJZHMuY2xlYXIoKTtcbiAgICB0aGlzLnNlbGVjdGVkSGVhZGxpbmVJZCA9IG51bGw7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSBjLnR1dG9yaWFsTW9kZSA/IDEgOiAwO1xuXG4gICAgLy8gVXBkYXRlIEhVRFxuICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICAvLyBVcGRhdGUgV2lyZSBBbGVydFxuICAgIHRoaXMuZWxXaXJlQ2F0ZWdvcnkudGV4dENvbnRlbnQgPSBgSU5DT01JTkcgSFlQRUQgV0lSRSBcdTIwMjIgJHtjLmNhdGVnb3J5fWA7XG4gICAgdGhpcy5lbFdpcmVPdXRsZXQudGV4dENvbnRlbnQgPSBjLm91dGxldDtcbiAgICB0aGlzLmVsV2lyZUhlYWRsaW5lLnRleHRDb250ZW50ID0gYFwiJHtjLmh5cGVkSGVhZGxpbmV9XCJgO1xuICAgIHRoaXMuZWxQb2xsVGl0bGUudGV4dENvbnRlbnQgPSBjLnRpdGxlO1xuXG4gICAgLy8gVXBkYXRlIE1PRSB0b2dnbGUgJiBjaGFydFxuICAgIHRoaXMudXBkYXRlTW9lQnV0dG9uKCk7XG4gICAgdGhpcy50cnV0aEJhckNhbnZhcy5zZXRDYXNlKGMsIGZhbHNlKTtcblxuICAgIC8vIE1ldGhvZG9sb2d5IHBpbGxzXG4gICAgdGhpcy5lbE1vZVBpbGwuaW5uZXJIVE1MID0gYE1PRTogPHNwYW4gY2xhc3M9XCJtb25vXCI+XHUwMEIxJHtjLm1vZS50b0ZpeGVkKDEpfSU8L3NwYW4+YDtcbiAgICB0aGlzLmVsUG9wUGlsbC5jbGFzc05hbWUgPSBjLnBvcHVsYXRpb25XYXJuaW5nID8gJ21ldGEtY2hpcCBwb3Atd2Fybi1jaGlwJyA6ICdtZXRhLWNoaXAnO1xuICAgIHRoaXMuZWxQb3BQaWxsLmlubmVySFRNTCA9IGMucG9wdWxhdGlvbldhcm5pbmdcbiAgICAgID8gYFx1MjZBMCBHUk9VUDogPHNwYW4gY2xhc3M9XCJtb25vXCI+JHtlc2NhcGVIdG1sKGMucG9wdWxhdGlvbkxhYmVsKX08L3NwYW4+YFxuICAgICAgOiBgR1JPVVA6IDxzcGFuIGNsYXNzPVwibW9ub1wiPiR7ZXNjYXBlSHRtbChjLnBvcHVsYXRpb25MYWJlbCl9PC9zcGFuPmA7XG4gICAgdGhpcy5lbEluc3BlY3RSZWFkb3V0LnRleHRDb250ZW50ID0gJ1RhcCBvciBob3ZlciBhIGJhciB0byBpbnNwZWN0IHJhbmdlJztcblxuICAgIHRoaXMucmVuZGVyU2FtcGxlUGlsbChjKTtcbiAgICB0aGlzLnJlbmRlclN1cnZleVBhbmVsKGMpO1xuICAgIHRoaXMucmVuZGVyQnJpZWYoYyk7XG4gICAgdGhpcy5yZW5kZXJIZWFkbGluZXMoYyk7XG4gICAgdGhpcy51cGRhdGVDaGVja2xpc3RBbmRQdWJsaXNoKCk7XG4gICAgdGhpcy5zeW5jV2luZG93SGFuZGxlKCk7XG5cbiAgICAvLyBRdWV1ZSBjb25jZXB0IHdpemFyZHMgZm9yIG5ld2x5IGludHJvZHVjZWQgY29uY2VwdHNcbiAgICB0aGlzLndpemFyZFF1ZXVlID0gYy5pbnRyb0NvbmNlcHRzLmZpbHRlcigoY2lkKSA9PiAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKGNpZCkpO1xuXG4gICAgaWYgKGMudHV0b3JpYWxNb2RlICYmIHNob3dUdXRvcmlhbEludHJvKSB7XG4gICAgICAvLyBCZWdpbiBpbnRlcmFjdGl2ZSB0dXRvcmlhbCBkaXJlY3RseSBvbiB0aGUgbGl2ZSBkZXNrIChTdGVwIDE6IHRvZ2dsZSBUcnV0aCBCYXJzKVxuICAgICAgcGxheVNmeCgnd2l6YXJkJywgMC41NSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLndpemFyZFF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMub3Blbk5leHRDb25jZXB0V2l6YXJkKCk7XG4gICAgfSBlbHNlIGlmIChjLnJlcXVpcmVzU21hbGxTYW1wbGVGbGFnKSB7XG4gICAgICBwbGF5U2Z4KCd3YXJuaW5nJywgMC42NSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWQoKTogdm9pZCB7XG4gICAgY29uc3QgcmFuayA9IGdldFJhbmsodGhpcy5zY29yZSk7XG4gICAgdGhpcy5lbEh1ZENhc2UudGV4dENvbnRlbnQgPSBgJHt0aGlzLmNhc2VJbmRleCArIDF9LyR7UE9MTF9DQVNFUy5sZW5ndGh9YDtcbiAgICB0aGlzLmVsSHVkUmFuay50ZXh0Q29udGVudCA9IHJhbms7XG4gICAgdGhpcy5lbEh1ZFNjb3JlLnRleHRDb250ZW50ID0gYCR7dGhpcy5zY29yZX1gO1xuICAgIHRoaXMuZWxIdWRDcmVkVmFsLnRleHRDb250ZW50ID0gYCR7dGhpcy5jcmVkaWJpbGl0eX0lYDtcbiAgICB0aGlzLmVsSHVkQ3JlZEZpbGwuc3R5bGUud2lkdGggPSBgJHt0aGlzLmNyZWRpYmlsaXR5fSVgO1xuICAgIGlmICh0aGlzLmNyZWRpYmlsaXR5ID49IDcwKSB7XG4gICAgICB0aGlzLmVsSHVkQ3JlZEZpbGwuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gJ3ZhcigtLWVtZXJhbGQpJztcbiAgICB9IGVsc2UgaWYgKHRoaXMuY3JlZGliaWxpdHkgPj0gNDApIHtcbiAgICAgIHRoaXMuZWxIdWRDcmVkRmlsbC5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPSAndmFyKC0tYW1iZXIpJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbEh1ZENyZWRGaWxsLnN0eWxlLmJhY2tncm91bmRDb2xvciA9ICd2YXIoLS1jb3JhbCknO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTW9lQnV0dG9uKCk6IHZvaWQge1xuICAgIHRoaXMuZWxCdG5Ub2dnbGVNb2UuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5tb2VWaXNpYmxlKTtcbiAgICB0aGlzLmVsQnRuVG9nZ2xlTW9lLmNsYXNzTGlzdC50b2dnbGUoJ3R1dG9yaWFsLXB1bHNlJywgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDEgJiYgIXRoaXMubW9lVmlzaWJsZSk7XG4gICAgdGhpcy5lbE1vZVRvZ2dsZVRleHQudGV4dENvbnRlbnQgPSB0aGlzLm1vZVZpc2libGVcbiAgICAgID8gJ1RSVVRIIEJBUlMgKFx1MDBCMU1PRSk6IE9OJ1xuICAgICAgOiAnU0hPVyBUUlVUSCBCQVJTIChcdTAwQjFNT0UpJztcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlTW9lVHJ1dGhCYXJzKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlKCk7XG4gICAgdGhpcy5tb2VWaXNpYmxlID0gIXRoaXMubW9lVmlzaWJsZTtcbiAgICBpZiAodGhpcy5tb2VWaXNpYmxlKSB7XG4gICAgICB0aGlzLmhhc0luc3BlY3RlZE1vZSA9IHRydWU7XG4gICAgfVxuICAgIHBsYXlTZngoJ3RvZ2dsZScpO1xuICAgIHRoaXMudHJ1dGhCYXJDYW52YXMuc2V0U2hvd01vZSh0aGlzLm1vZVZpc2libGUpO1xuICAgIHRoaXMudXBkYXRlTW9lQnV0dG9uKCk7XG4gICAgdGhpcy51cGRhdGVDaGVja2xpc3RBbmRQdWJsaXNoKCk7XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDEgJiYgdGhpcy5tb2VWaXNpYmxlKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICB0aGlzLnJlbmRlckJyaWVmKGMpO1xuICAgICAgdGhpcy51cGRhdGVDaGVja2xpc3RBbmRQdWJsaXNoKCk7XG4gICAgICAvLyBBdXRvLXRyaWdnZXIgTWFyZ2luIG9mIEVycm9yICYgT3ZlcmxhcCB3aXphcmQgb24gZmlyc3QgaW5zcGVjdGlvblxuICAgICAgaWYgKHRoaXMud2l6YXJkUXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgICB0aGlzLm9wZW5OZXh0Q29uY2VwdFdpemFyZCgpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2FtcGxlUGlsbChjOiBQb2xsQ2FzZSk6IHZvaWQge1xuICAgIHRoaXMuZWxTYW1wbGVQaWxsV3JhcC5pbm5lckhUTUwgPSAnJztcbiAgICBpZiAoYy5zYW1wbGVTaXplIDwgNDAwKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gdGhpcy5zbWFsbFNhbXBsZUZsYWdnZWQgPyAnc2FtcGxlLXdhcm4tYnRuIGZsYWdnZWQnIDogJ3NhbXBsZS13YXJuLWJ0bic7XG4gICAgICBidG4uaW5uZXJIVE1MID0gdGhpcy5zbWFsbFNhbXBsZUZsYWdnZWRcbiAgICAgICAgPyBgXHUyNzEzIFNNQUxMIFNBTVBMRSBGTEFHR0VEIChuID0gJHtjLnNhbXBsZVNpemV9KWBcbiAgICAgICAgOiBgXHUyNkEwIFNNQUxMIFNBTVBMRTogbiA9ICR7Yy5zYW1wbGVTaXplfSBcdTIwMTQgSU5TUEVDVGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHBsYXlTZngoJ3dhcm5pbmcnKTtcbiAgICAgICAgdGhpcy5vcGVuU2FtcGxlQnJlYWtkb3duTW9kYWwoYyk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZWxTYW1wbGVQaWxsV3JhcC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBjaGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjaGlwLmNsYXNzTmFtZSA9ICdtZXRhLWNoaXAnO1xuICAgICAgY2hpcC5pbm5lckhUTUwgPSBgU0FNUExFOiA8c3BhbiBjbGFzcz1cIm1vbm9cIj5uID0gJHtjLnNhbXBsZVNpemUudG9Mb2NhbGVTdHJpbmcoKX08L3NwYW4+YDtcbiAgICAgIHRoaXMuZWxTYW1wbGVQaWxsV3JhcC5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN1cnZleVBhbmVsKGM6IFBvbGxDYXNlKTogdm9pZCB7XG4gICAgaWYgKCFjLnN1cnZleVF1ZXN0aW9ucyB8fCBjLnN1cnZleVF1ZXN0aW9ucy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuZWxTdXJ2ZXlQYW5lbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5lbFN1cnZleVBhbmVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxTdXJ2ZXlDb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBjLnN1cnZleVF1ZXN0aW9ucy5mb3JFYWNoKChxKSA9PiB7XG4gICAgICBjb25zdCBibG9jayA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgYmxvY2suY2xhc3NOYW1lID0gJ3N1cnZleS1xLWJsb2NrJztcblxuICAgICAgY29uc3QgbGJsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBsYmwuY2xhc3NOYW1lID0gJ3N1cnZleS1xLWxhYmVsJztcbiAgICAgIGxibC50ZXh0Q29udGVudCA9IHEubGFiZWw7XG4gICAgICBibG9jay5hcHBlbmRDaGlsZChsYmwpO1xuXG4gICAgICBjb25zdCB0ZXh0V3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdGV4dFdyYXAuY2xhc3NOYW1lID0gJ3N1cnZleS10ZXh0JztcblxuICAgICAgcS5zcGFucy5mb3JFYWNoKChzcGFuKSA9PiB7XG4gICAgICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICBlbC5jbGFzc05hbWUgPSAnc3VydmV5LXNwYW4nO1xuICAgICAgICBpZiAodGhpcy5mb3VuZEJpYXNJZHMuaGFzKHNwYW4uaWQpKSB7XG4gICAgICAgICAgZWwuY2xhc3NMaXN0LmFkZCgnZm91bmQnKTtcbiAgICAgICAgfVxuICAgICAgICBlbC50ZXh0Q29udGVudCA9IHNwYW4udGV4dDtcbiAgICAgICAgZWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgaWYgKHNwYW4uaXNCaWFzKSB7XG4gICAgICAgICAgICBpZiAoIXRoaXMuZm91bmRCaWFzSWRzLmhhcyhzcGFuLmlkKSkge1xuICAgICAgICAgICAgICB0aGlzLmZvdW5kQmlhc0lkcy5hZGQoc3Bhbi5pZCk7XG4gICAgICAgICAgICAgIGVsLmNsYXNzTGlzdC5hZGQoJ2ZvdW5kJyk7XG4gICAgICAgICAgICAgIHBsYXlTZngoJ2hpZ2hsaWdodCcpO1xuICAgICAgICAgICAgICB0aGlzLnVwZGF0ZUJpYXNDb3VudGVyKGMpO1xuICAgICAgICAgICAgICB0aGlzLnVwZGF0ZUNoZWNrbGlzdEFuZFB1Ymxpc2goKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHRoaXMuZWxCaWFzRmVlZGJhY2sudGV4dENvbnRlbnQgPSBgQklBUyBGT1VORCAoXCIke3NwYW4udGV4dH1cIik6ICR7c3Bhbi5iaWFzUmVhc29uID8/ICdMZWFkaW5nIG9yIGVtb3Rpb25hbCB3b3JkaW5nISd9YDtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcGxheVNmeCgnY2xpY2snLCAwLjQ1KTtcbiAgICAgICAgICAgIGVsLmNsYXNzTGlzdC5hZGQoJ25ldXRyYWwtbWlzcycpO1xuICAgICAgICAgICAgc2V0VGltZW91dCgoKSA9PiBlbC5jbGFzc0xpc3QucmVtb3ZlKCduZXV0cmFsLW1pc3MnKSwgNDUwKTtcbiAgICAgICAgICAgIHRoaXMuZWxCaWFzRmVlZGJhY2sudGV4dENvbnRlbnQgPVxuICAgICAgICAgICAgICAnVGhhdCBwaHJhc2UgbG9va3MgbmV1dHJhbCBcdTIwMTQgbG9vayBmb3IgZmxhdHRlcmluZyBidXp6d29yZHMsIHNjYXJ5IGxhYmVscywgb3IgZW1vdGlvbmFsIHRyaWdnZXJzISc7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgdGV4dFdyYXAuYXBwZW5kQ2hpbGQoZWwpO1xuICAgICAgfSk7XG5cbiAgICAgIGJsb2NrLmFwcGVuZENoaWxkKHRleHRXcmFwKTtcbiAgICAgIHRoaXMuZWxTdXJ2ZXlDb250YWluZXIuYXBwZW5kQ2hpbGQoYmxvY2spO1xuICAgIH0pO1xuXG4gICAgdGhpcy51cGRhdGVCaWFzQ291bnRlcihjKTtcbiAgICB0aGlzLmVsQmlhc0ZlZWRiYWNrLnRleHRDb250ZW50ID1cbiAgICAgICdDbGljayBvciB0YXAgdGhlIGxlYWRpbmcgd29yZGluZyBvciBlbW90aW9uYWwgdHJpZ2dlciBwaHJhc2VzIGluIHRoZSBzdXJ2ZXkgdGV4dCBhYm92ZS4nO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCaWFzQ291bnRlcihjOiBQb2xsQ2FzZSk6IHZvaWQge1xuICAgIGNvbnN0IGZvdW5kID0gdGhpcy5mb3VuZEJpYXNJZHMuc2l6ZTtcbiAgICBjb25zdCByZXEgPSBjLnJlcXVpcmVkQmlhc0NvdW50O1xuICAgIGNvbnN0IGRvbmUgPSBmb3VuZCA+PSByZXE7XG4gICAgdGhpcy5lbEJpYXNDb3VudGVyLnRleHRDb250ZW50ID0gZG9uZVxuICAgICAgPyBgXHUyNzEzIEJpYXMgRXhwb3NlZCAoJHtmb3VuZH0vJHtyZXF9KWBcbiAgICAgIDogYEJpYXNlZCBQaHJhc2VzOiAke2ZvdW5kfSAvICR7cmVxfWA7XG4gICAgdGhpcy5lbEJpYXNDb3VudGVyLmNsYXNzTmFtZSA9IGRvbmUgPyAnY2hlY2stY2hpcCBkb25lJyA6ICdjaGVjay1jaGlwIHRvZG8nO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCcmllZihjOiBQb2xsQ2FzZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgdGhpcy5lbEJyaWVmU3BlYWtlci50ZXh0Q29udGVudCA9ICdUVVRPUklBTCBTVEVQIDEgT0YgMiBcdTIwMjIgSU5TUEVDVCBUUlVUSCBCQVJTJztcbiAgICAgIHRoaXMuZWxCcmllZlRleHQudGV4dENvbnRlbnQgPVxuICAgICAgICAnQ2xpY2sgXCJTSE9XIFRSVVRIIEJBUlMgKFx1MDBCMU1PRSlcIiBhYm92ZSB0aGUgY2hhcnQgdG8gcmV2ZWFsIGVhY2ggY2FuZGlkYXRlXHUyMDE5cyByZWFsIGNvbmZpZGVuY2UgaW50ZXJ2YWwgYW5kIHNlZSBpZiB0aGV5IG92ZXJsYXAhJztcbiAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAyKSB7XG4gICAgICB0aGlzLmVsQnJpZWZTcGVha2VyLnRleHRDb250ZW50ID0gJ1RVVE9SSUFMIFNURVAgMiBPRiAyIFx1MjAyMiBSRVdSSVRFIFRIRSBIRUFETElORSc7XG4gICAgICB0aGlzLmVsQnJpZWZUZXh0LnRleHRDb250ZW50ID1cbiAgICAgICAgJ0xvb2sgYXQgdGhlIGdsb3dpbmcgcmVkIE9WRVJMQVAgem9uZSEgQm90aCBiYXJzIGNyb3NzIGZyb20gNDUuNSUgdG8gNTAuNSUuIFNlbGVjdCB0aGUgYWNjdXJhdGUgcHJvYmFiaWxpdHktcmFuZ2UgaGVhZGxpbmUgYmVsb3cgYW5kIGNsaWNrIFBVQkxJU0ggVE8gQUlSLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxCcmllZlNwZWFrZXIudGV4dENvbnRlbnQgPSAnQ0hJRUYgRURJVE9SIE5PUkEgVkFOQ0UgXHUyMDIyIERFU0sgQlJJRUYnO1xuICAgICAgdGhpcy5lbEJyaWVmVGV4dC50ZXh0Q29udGVudCA9IGMuYW5hbHlzdEJyaWVmO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySGVhZGxpbmVzKGM6IFBvbGxDYXNlKTogdm9pZCB7XG4gICAgdGhpcy5lbEhlYWRsaW5lTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBjLmhlYWRsaW5lcy5mb3JFYWNoKChoKSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2hlYWRsaW5lLW9wdCc7XG4gICAgICBidG4uc2V0QXR0cmlidXRlKCdyb2xlJywgJ3JhZGlvJyk7XG4gICAgICBidG4uc2V0QXR0cmlidXRlKCdhcmlhLWNoZWNrZWQnLCAnZmFsc2UnKTtcbiAgICAgIGJ0bi5kYXRhc2V0LmhlYWRsaW5lSWQgPSBoLmlkO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cIm9wdC1yYWRpb1wiPjwvc3Bhbj48c3Bhbj4ke2VzY2FwZUh0bWwoaC50ZXh0KX08L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgcGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5zZWxlY3RlZEhlYWRsaW5lSWQgPSBoLmlkO1xuICAgICAgICB0aGlzLmVsSGVhZGxpbmVMaXN0LnF1ZXJ5U2VsZWN0b3JBbGwoJy5oZWFkbGluZS1vcHQnKS5mb3JFYWNoKChub2RlKSA9PiB7XG4gICAgICAgICAgY29uc3QgaXNTZWwgPSAobm9kZSBhcyBIVE1MRWxlbWVudCkuZGF0YXNldC5oZWFkbGluZUlkID09PSBoLmlkO1xuICAgICAgICAgIG5vZGUuY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBpc1NlbCk7XG4gICAgICAgICAgbm9kZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtY2hlY2tlZCcsIGlzU2VsID8gJ3RydWUnIDogJ2ZhbHNlJyk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnVwZGF0ZUNoZWNrbGlzdEFuZFB1Ymxpc2goKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5lbEhlYWRsaW5lTGlzdC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDaGVja2xpc3RBbmRQdWJsaXNoKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3QgY2hpcHM6IHN0cmluZ1tdID0gW107XG5cbiAgICBjaGlwcy5wdXNoKFxuICAgICAgdGhpcy5oYXNJbnNwZWN0ZWRNb2VcbiAgICAgICAgPyAnPHNwYW4gY2xhc3M9XCJjaGVjay1jaGlwIGRvbmVcIj5cdTI3MTMgVHJ1dGggQmFycyBDaGVja2VkPC9zcGFuPidcbiAgICAgICAgOiAnPHNwYW4gY2xhc3M9XCJjaGVjay1jaGlwIHRvZG9cIj5cdTI1Q0IgSW5zcGVjdCBUcnV0aCBCYXJzIChcdTAwQjFNT0UpPC9zcGFuPidcbiAgICApO1xuXG4gICAgaWYgKGMucmVxdWlyZXNTbWFsbFNhbXBsZUZsYWcpIHtcbiAgICAgIGNoaXBzLnB1c2goXG4gICAgICAgIHRoaXMuc21hbGxTYW1wbGVGbGFnZ2VkXG4gICAgICAgICAgPyAnPHNwYW4gY2xhc3M9XCJjaGVjay1jaGlwIGRvbmVcIj5cdTI3MTMgU21hbGwgU2FtcGxlIEZsYWdnZWQ8L3NwYW4+J1xuICAgICAgICAgIDogJzxzcGFuIGNsYXNzPVwiY2hlY2stY2hpcCB0b2RvXCI+XHUyNkEwIENsaWNrIFNtYWxsIFNhbXBsZSBXYXJuaW5nPC9zcGFuPidcbiAgICAgICk7XG4gICAgfVxuXG4gICAgaWYgKGMucmVxdWlyZXNCaWFzSGlnaGxpZ2h0KSB7XG4gICAgICBjb25zdCBkb25lID0gdGhpcy5mb3VuZEJpYXNJZHMuc2l6ZSA+PSBjLnJlcXVpcmVkQmlhc0NvdW50O1xuICAgICAgY2hpcHMucHVzaChcbiAgICAgICAgZG9uZVxuICAgICAgICAgID8gYDxzcGFuIGNsYXNzPVwiY2hlY2stY2hpcCBkb25lXCI+XHUyNzEzIEJpYXMgSGlnaGxpZ2h0ZWQgKCR7dGhpcy5mb3VuZEJpYXNJZHMuc2l6ZX0vJHtjLnJlcXVpcmVkQmlhc0NvdW50fSk8L3NwYW4+YFxuICAgICAgICAgIDogYDxzcGFuIGNsYXNzPVwiY2hlY2stY2hpcCB0b2RvXCI+XHUyNkEwIEhpZ2hsaWdodCBCaWFzICgke3RoaXMuZm91bmRCaWFzSWRzLnNpemV9LyR7Yy5yZXF1aXJlZEJpYXNDb3VudH0pPC9zcGFuPmBcbiAgICAgICk7XG4gICAgfVxuXG4gICAgdGhpcy5lbENoZWNrbGlzdFJvdy5pbm5lckhUTUwgPSBjaGlwcy5qb2luKCcnKTtcbiAgICB0aGlzLmVsUHVibGlzaEJ0bi5kaXNhYmxlZCA9ICF0aGlzLnNlbGVjdGVkSGVhZGxpbmVJZDtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUHVibGlzaCgpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZSgpO1xuICAgIGlmICghdGhpcy5zZWxlY3RlZEhlYWRsaW5lSWQpIHJldHVybjtcblxuICAgIGNvbnN0IGNob3NlbiA9IGMuaGVhZGxpbmVzLmZpbmQoKGgpID0+IGguaWQgPT09IHRoaXMuc2VsZWN0ZWRIZWFkbGluZUlkKTtcbiAgICBpZiAoIWNob3NlbikgcmV0dXJuO1xuXG4gICAgLy8gQ2hlY2sgaWYgcGxheWVyIHNraXBwZWQgcmVxdWlyZWQgc2FtcGxlIGZsYWcgb3IgYmlhcyBoaWdobGlnaHRcbiAgICBpZiAoY2hvc2VuLmlzQ29ycmVjdCAmJiBjLnJlcXVpcmVzU21hbGxTYW1wbGVGbGFnICYmICF0aGlzLnNtYWxsU2FtcGxlRmxhZ2dlZCkge1xuICAgICAgdGhpcy5hcHBseUNyZWRpYmlsaXR5UGVuYWx0eShcbiAgICAgICAgJ0ZsYWcgdGhlIFNtYWxsIFNhbXBsZSBGaXJzdCEnLFxuICAgICAgICBgWW91ciBoZWFkbGluZSBpcyBvbiB0aGUgcmlnaHQgdHJhY2ssIGJ1dCB5b3UgZGlkblx1MjAxOXQgb3BlbiBhbmQgZmxhZyB0aGUgZmxhc2hpbmcgU21hbGwgU2FtcGxlIFdhcm5pbmcgKG4gPSAke2Muc2FtcGxlU2l6ZX0pISBDbGljayB0aGUgZmxhc2hpbmcgd2FybmluZyBwaWxsIHRvIGxvZyB0aGUgbWV0aG9kb2xvZ3kgaXNzdWUgYmVmb3JlIHB1Ymxpc2hpbmcuYCxcbiAgICAgICAgY1xuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoY2hvc2VuLmlzQ29ycmVjdCAmJiBjLnJlcXVpcmVzQmlhc0hpZ2hsaWdodCAmJiB0aGlzLmZvdW5kQmlhc0lkcy5zaXplIDwgYy5yZXF1aXJlZEJpYXNDb3VudCkge1xuICAgICAgdGhpcy5hcHBseUNyZWRpYmlsaXR5UGVuYWx0eShcbiAgICAgICAgJ0V4cG9zZSBBbGwgQmlhc2VkIFBocmFzZXMgRmlyc3QhJyxcbiAgICAgICAgYFlvdSBmb3VuZCAke3RoaXMuZm91bmRCaWFzSWRzLnNpemV9IG9mICR7Yy5yZXF1aXJlZEJpYXNDb3VudH0gYmlhc2VkIHBocmFzZXMgaW4gdGhlIHN1cnZleSBxdWVzdGlvbm5haXJlLiBIaWdobGlnaHQgYWxsICR7Yy5yZXF1aXJlZEJpYXNDb3VudH0gbGVhZGluZy9lbW90aW9uYWwgcGhyYXNlcyBzbyB2aWV3ZXJzIHNlZSB0aGUgcHJvb2YhYCxcbiAgICAgICAgY1xuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoIWNob3Nlbi5pc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuYXBwbHlDcmVkaWJpbGl0eVBlbmFsdHkoY2hvc2VuLmZlZWRiYWNrVGl0bGUsIGNob3Nlbi5mZWVkYmFja0JvZHksIGMpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFNVQ0NFU1MhXG4gICAgcGxheVNmeCgnc3VjY2VzcycpO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICBjb25zdCBiYXNlUG9pbnRzID0gMjAwO1xuICAgIGNvbnN0IGluc3BlY3RCb251cyA9IHRoaXMuaGFzSW5zcGVjdGVkTW9lID8gNTAgOiAwO1xuICAgIGNvbnN0IGVhcm5lZCA9IGJhc2VQb2ludHMgKyBpbnNwZWN0Qm9udXM7XG4gICAgdGhpcy5zY29yZSArPSBlYXJuZWQ7XG4gICAgdGhpcy5jb21wbGV0ZWRDYXNlcy5hZGQoYy5pZCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIHRoaXMub3BlblN1Y2Nlc3NNb2RhbChjLCBjaG9zZW4udGV4dCwgZWFybmVkKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlDcmVkaWJpbGl0eVBlbmFsdHkodGl0bGU6IHN0cmluZywgYm9keTogc3RyaW5nLCBjOiBQb2xsQ2FzZSk6IHZvaWQge1xuICAgIHBsYXlTZngoJ2Vycm9yJyk7XG4gICAgdGhpcy5jcmVkaWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuY3JlZGliaWxpdHkgLSAyMCk7XG4gICAgLy8gQXV0b21hdGljYWxseSByZXZlYWwgVHJ1dGggQmFycyBvbiBtaXN0YWtlIHNvIHBsYXllciBzZWVzIHRoZSBvdmVybGFwIGNsZWFybHlcbiAgICBpZiAoIXRoaXMubW9lVmlzaWJsZSkge1xuICAgICAgdGhpcy5tb2VWaXNpYmxlID0gdHJ1ZTtcbiAgICAgIHRoaXMuaGFzSW5zcGVjdGVkTW9lID0gdHJ1ZTtcbiAgICAgIHRoaXMudHJ1dGhCYXJDYW52YXMuc2V0U2hvd01vZSh0cnVlKTtcbiAgICAgIHRoaXMudXBkYXRlTW9lQnV0dG9uKCk7XG4gICAgICB0aGlzLnVwZGF0ZUNoZWNrbGlzdEFuZFB1Ymxpc2goKTtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIHRoaXMuc3luY1dpbmRvd0hhbmRsZSgpO1xuXG4gICAgaWYgKHRoaXMuY3JlZGliaWxpdHkgPD0gMCkge1xuICAgICAgdGhpcy5vcGVuUGVuYWx0eU1vZGFsKHRpdGxlLCBib2R5LCBjLCB0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5vcGVuUGVuYWx0eU1vZGFsKHRpdGxlLCBib2R5LCBjLCBmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgLyogPT09PT09PT09PT09PT09PT0gTU9EQUxTID09PT09PT09PT09PT09PT09ICovXG4gIHByaXZhdGUgc2hvd01vZGFsKGh0bWw6IHN0cmluZywgYWNjZW50OiAnZGVmYXVsdCcgfCAnd2FybicgfCAnc3VjY2VzcycgPSAnZGVmYXVsdCcpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsT3BlbiA9IHRydWU7XG4gICAgdGhpcy5lbERlc2tTY3JlZW4uY2xhc3NMaXN0LmFkZCgnbW9kYWwtdW5kZXJsYXktaGlkZGVuJyk7XG4gICAgdGhpcy5lbE1vZGFsQ2FyZC5jbGFzc05hbWUgPVxuICAgICAgYWNjZW50ID09PSAnd2FybidcbiAgICAgICAgPyAnbW9kYWwtY2FyZCB3YXJuLWFjY2VudCdcbiAgICAgICAgOiBhY2NlbnQgPT09ICdzdWNjZXNzJ1xuICAgICAgICAgID8gJ21vZGFsLWNhcmQgc3VjY2Vzcy1hY2NlbnQnXG4gICAgICAgICAgOiAnbW9kYWwtY2FyZCc7XG4gICAgdGhpcy5lbE1vZGFsQ29udGVudC5pbm5lckhUTUwgPSBodG1sO1xuICAgIHRoaXMuZWxNb2RhbEJhY2tkcm9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbG9zZU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5lbE1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbE1vZGFsQ29udGVudC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmVsRGVza1NjcmVlbi5jbGFzc0xpc3QucmVtb3ZlKCdtb2RhbC11bmRlcmxheS1oaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlblR1dG9yaWFsV2VsY29tZU1vZGFsKCk6IHZvaWQge1xuICAgIHBsYXlTZngoJ3dpemFyZCcpO1xuICAgIHRoaXMuc2hvd01vZGFsKGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGltZyBjbGFzcz1cIm1vZGFsLWF2YXRhclwiIHNyYz1cImFzc2V0cy9lZGl0b3JfYXZhdGFyLnBuZ1wiIGFsdD1cIkNoaWVmIEVkaXRvciBOb3JhIFZhbmNlXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2RhbC1iYWRnZVwiPklOVEVSQUNUSVZFIFRVVE9SSUFMIFx1MjAyMiBXRUxDT01FPC9zcGFuPlxuICAgICAgICAgIDxoMyBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+V2VsY29tZSB0byB0aGUgQ2l2aWNQdWxzZSBEYXRhIERlc2shPC9oMz5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgIDxwPkhpISBJXHUyMDE5bSA8c3Ryb25nPk5vcmEgVmFuY2U8L3N0cm9uZz4sIENoaWVmIERhdGEgRWRpdG9yLiBCcmVha2luZyBwb2xsIHdpcmVzIGFyZSBhcnJpdmluZyB3aXRoIGh5cGVkIFwiaG9yc2VyYWNlXCIgaGVhZGxpbmVzIFx1MjAxNCB5b3VyIGpvYiBpcyB0byBjaGVjayB0aGUgcmVhbCBtYXRoIGJlZm9yZSB0aGV5IGdvIG9uIGFpciE8L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYWxsb3V0LWJveFwiPlxuICAgICAgICAgIDxzdHJvbmc+WW91ciAyLVN0ZXAgRmlyc3QgTWlzc2lvbjo8L3N0cm9uZz48YnI+XG4gICAgICAgICAgMS4gQ2xpY2sgPHN0cm9uZz5TSE9XIFRSVVRIIEJBUlMgKFx1MDBCMU1PRSk8L3N0cm9uZz4gdG8gc2VlIGVhY2ggY2FuZGlkYXRlXHUyMDE5cyByZWFsIHByb2JhYmlsaXR5IHJhbmdlLjxicj5cbiAgICAgICAgICAyLiBQaWNrIHRoZSBhY2N1cmF0ZSBoZWFkbGluZSBhbmQgaGl0IDxzdHJvbmc+UFVCTElTSCBUTyBBSVI8L3N0cm9uZz4hXG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1zdGFydC10dXRcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIHR5cGU9XCJidXR0b25cIj5MRVQnUyBJTlNQRUNUIENBU0UgMSBcdTIxOTI8L2J1dHRvbj5cbiAgICAgIDwvZGl2PlxuICAgIGApO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1zdGFydC10dXQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBwbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5OZXh0Q29uY2VwdFdpemFyZCgpOiB2b2lkIHtcbiAgICBjb25zdCBuZXh0SWQgPSB0aGlzLndpemFyZFF1ZXVlLnNoaWZ0KCk7XG4gICAgaWYgKCFuZXh0SWQpIHJldHVybjtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQobmV4dElkKTtcbiAgICBjb25zdCB3aXogPSBDT05DRVBUX1dJWkFSRFNbbmV4dElkXTtcbiAgICBwbGF5U2Z4KCd3aXphcmQnKTtcblxuICAgIGNvbnN0IG1vcmVDb3VudCA9IHRoaXMud2l6YXJkUXVldWUubGVuZ3RoO1xuICAgIHRoaXMuc2hvd01vZGFsKGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGltZyBjbGFzcz1cIm1vZGFsLWF2YXRhclwiIHNyYz1cImFzc2V0cy9lZGl0b3JfYXZhdGFyLnBuZ1wiIGFsdD1cIkNoaWVmIEVkaXRvciBOb3JhIFZhbmNlXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2RhbC1iYWRnZVwiPiR7ZXNjYXBlSHRtbCh3aXouYmFkZ2UpfTwvc3Bhbj5cbiAgICAgICAgICA8aDMgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7ZXNjYXBlSHRtbCh3aXoudGl0bGUpfTwvaDM+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICA8cD4ke2VzY2FwZUh0bWwod2l6LnBsYWluU3VtbWFyeSl9PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsbG91dC1ib3hcIj5cbiAgICAgICAgICA8c3Ryb25nPkV2ZXJ5ZGF5IEFuYWxvZ3k6PC9zdHJvbmc+ICR7ZXNjYXBlSHRtbCh3aXoucmVhbFdvcmxkQW5hbG9neSl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsbG91dC1ib3ggZm9ybXVsYVwiPiR7ZXNjYXBlSHRtbCh3aXouZXhhbXBsZUZvcm11bGEpfTwvZGl2PlxuICAgICAgICA8cD48c3Ryb25nPlBybyBUaXA6PC9zdHJvbmc+ICR7ZXNjYXBlSHRtbCh3aXoudGFrZWF3YXkpfTwvcD5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICA8YnV0dG9uIGlkPVwibW9kYWwtd2l6LW5leHRcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICAke21vcmVDb3VudCA+IDAgPyAnTkVYVCBDT05DRVBUIFx1MjE5MicgOiAnR09UIElUISd9XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYCk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtd2l6LW5leHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBwbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgICBpZiAodGhpcy53aXphcmRRdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICAgIHRoaXMub3Blbk5leHRDb25jZXB0V2l6YXJkKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5TYW1wbGVCcmVha2Rvd25Nb2RhbChjOiBQb2xsQ2FzZSk6IHZvaWQge1xuICAgIGNvbnN0IHJhdGlvUGN0ID0gTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKChjLnNhbXBsZVNpemUgLyAxMDAwKSAqIDEwMCkpO1xuICAgIHRoaXMuc2hvd01vZGFsKFxuICAgICAgYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICA8aW1nIGNsYXNzPVwibW9kYWwtYXZhdGFyXCIgc3JjPVwiYXNzZXRzL2VkaXRvcl9hdmF0YXIucG5nXCIgYWx0PVwiQ2hpZWYgRWRpdG9yIE5vcmEgVmFuY2VcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1vZGFsLWJhZGdlIGRhbmdlclwiPlx1MjZBMCBTQU1QTEUgU0laRSBCUkVBS0RPV048L3NwYW4+XG4gICAgICAgICAgPGgzIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5EYW5nZXJvdXNseSBTbWFsbCBTYW1wbGU6IG4gPSAke2Muc2FtcGxlU2l6ZX08L2gzPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgPHA+UmVsaWFibGUgcmVnaW9uYWwgb3IgbmF0aW9uYWwgcG9sbHMgdHlwaWNhbGx5IHN1cnZleSBhdCBsZWFzdCA8c3Ryb25nPjQwMFx1MjAxMzEsMDAwKyBwZW9wbGU8L3N0cm9uZz4uIFdpdGggb25seSA8c3Ryb25nPiR7Yy5zYW1wbGVTaXplfTwvc3Ryb25nPiByZXNwb25kZW50cywgdGhlIE1hcmdpbiBvZiBFcnJvciBiYWxsb29ucyB0byA8c3Ryb25nPlx1MDBCMSR7Yy5tb2UudG9GaXhlZCgxKX0lPC9zdHJvbmc+ITwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNhbXBsZS1jb21wYXJlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbXBhcmUtcm93XCI+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2ZvbnQtc2l6ZToxM3B4O2ZvbnQtd2VpZ2h0OjcwMDtcIj5cbiAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJjb2xvcjojZmRhNGFmO1wiPlRoaXMgUG9sbCAobiA9ICR7Yy5zYW1wbGVTaXplfSk8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTtjb2xvcjojZmRhNGFmO1wiPlx1MDBCMSR7Yy5tb2UudG9GaXhlZCgxKX0lIE1PRSAoU2hha3khKTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbXBhcmUtYmFyLXRyYWNrXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21wYXJlLWJhci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke01hdGgubWF4KDEyLCByYXRpb1BjdCl9JTtiYWNrZ3JvdW5kOnZhcigtLWNvcmFsKTtcIj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb21wYXJlLXJvd1wiPlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2Vlbjtmb250LXNpemU6MTNweDtmb250LXdlaWdodDo3MDA7XCI+XG4gICAgICAgICAgICAgIDxzcGFuIHN0eWxlPVwiY29sb3I6Izg2ZWZhYztcIj5TdGFuZGFyZCBSZWxpYWJsZSBQb2xsIChuID0gMSwwMDApPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7Y29sb3I6Izg2ZWZhYztcIj5cdTAwQjEzLjElIE1PRSAoU29saWQpPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29tcGFyZS1iYXItdHJhY2tcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvbXBhcmUtYmFyLWZpbGxcIiBzdHlsZT1cIndpZHRoOjEwMCU7YmFja2dyb3VuZDp2YXIoLS1lbWVyYWxkKTtcIj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhbGxvdXQtYm94XCI+XG4gICAgICAgICAgPHN0cm9uZz5XaHkgaXQgbWF0dGVyczo8L3N0cm9uZz4gSHVnZSBcdTAwQjEke2MubW9lLnRvRml4ZWQoMSl9JSBlcnJvciBiYXJzIG1lYW4gYSBiaWctbG9va2luZyBsZWFkIGNhbiBhY3R1YWxseSBiZSBhIHRvdGFsIHRvc3MtdXAuXG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1mbGFnLXNhbXBsZVwiIGNsYXNzPVwiYnRuIGJ0bi1hbWJlclwiIHR5cGU9XCJidXR0b25cIj5cbiAgICAgICAgICAke3RoaXMuc21hbGxTYW1wbGVGbGFnZ2VkID8gJ1x1MjcxMyBBTFJFQURZIEZMQUdHRUQgXHUyMDE0IENMT1NFJyA6ICdcdTI2QTAgRkxBRyBTTUFMTCBTQU1QTEUgJiBDT05USU5VRSd9XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYCxcbiAgICAgICd3YXJuJ1xuICAgICk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtZmxhZy1zYW1wbGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBwbGF5U2Z4KCdoaWdobGlnaHQnKTtcbiAgICAgIHRoaXMuc21hbGxTYW1wbGVGbGFnZ2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMucmVuZGVyU2FtcGxlUGlsbChjKTtcbiAgICAgIHRoaXMudXBkYXRlQ2hlY2tsaXN0QW5kUHVibGlzaCgpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5QZW5hbHR5TW9kYWwodGl0bGU6IHN0cmluZywgYm9keTogc3RyaW5nLCBjOiBQb2xsQ2FzZSwgaXNHYW1lT3ZlcjogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHJhbmdlc0h0bWwgPSBjLm9wdGlvbnNcbiAgICAgIC5tYXAoKG8pID0+IHtcbiAgICAgICAgY29uc3QgbG8gPSBNYXRoLm1heCgwLCBvLnBlcmNlbnQgLSBjLm1vZSkudG9GaXhlZCgxKTtcbiAgICAgICAgY29uc3QgaGkgPSBNYXRoLm1pbigxMDAsIG8ucGVyY2VudCArIGMubW9lKS50b0ZpeGVkKDEpO1xuICAgICAgICByZXR1cm4gYDxkaXY+PHN0cm9uZyBzdHlsZT1cImNvbG9yOiR7by5jb2xvcn07XCI+JHtlc2NhcGVIdG1sKG8ubGFiZWwpfTwvc3Ryb25nPjogJHtvLnBlcmNlbnR9JSBcdTAwQjEgJHtjLm1vZS50b0ZpeGVkKDEpfSUgXHUyMTkyIDxzcGFuIHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTtcIj4ke2xvfSVcdTIwMTMke2hpfSU8L3NwYW4+PC9kaXY+YDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLnNob3dNb2RhbChcbiAgICAgIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGltZyBjbGFzcz1cIm1vZGFsLWF2YXRhclwiIHNyYz1cImFzc2V0cy9lZGl0b3JfYXZhdGFyLnBuZ1wiIGFsdD1cIkNoaWVmIEVkaXRvciBOb3JhIFZhbmNlXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2RhbC1iYWRnZSBkYW5nZXJcIj5DUkVESUJJTElUWSBQRU5BTFRZIFx1MjAyMiAtMjAlPC9zcGFuPlxuICAgICAgICAgIDxoMyBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtlc2NhcGVIdG1sKHRpdGxlKX08L2gzPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgPHA+JHtlc2NhcGVIdG1sKGJvZHkpfTwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhbGxvdXQtYm94XCI+XG4gICAgICAgICAgPHN0cm9uZz5UcnV0aCBCYXIgJmFtcDsgTWV0aG9kb2xvZ3kgQnJlYWtkb3duOjwvc3Ryb25nPjxicj5cbiAgICAgICAgICAke3Jhbmdlc0h0bWx9XG4gICAgICAgICAgPGRpdiBzdHlsZT1cIm1hcmdpbi10b3A6NnB4O2NvbG9yOiNmZGU2OGE7XCI+JHtlc2NhcGVIdG1sKGMuYnJlYWtkb3duU3VtbWFyeSl9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1wZW5hbHR5LW9rXCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiB0eXBlPVwiYnV0dG9uXCI+XG4gICAgICAgICAgJHtpc0dhbWVPdmVyID8gJ1ZJRVcgQlJPQURDQVNUIFJFUE9SVCcgOiAnUkVWSVNFIEhFQURMSU5FJ31cbiAgICAgICAgPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgLFxuICAgICAgJ3dhcm4nXG4gICAgKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1wZW5hbHR5LW9rJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgcGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgaWYgKGlzR2FtZU92ZXIpIHtcbiAgICAgICAgdGhpcy5maW5pc2hSdW4oZmFsc2UpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuU3VjY2Vzc01vZGFsKGM6IFBvbGxDYXNlLCBwdWJsaXNoZWRIZWFkbGluZTogc3RyaW5nLCBlYXJuZWQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGlzTGFzdCA9IHRoaXMuY2FzZUluZGV4ID49IFBPTExfQ0FTRVMubGVuZ3RoIC0gMTtcbiAgICB0aGlzLnNob3dNb2RhbChcbiAgICAgIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGltZyBjbGFzcz1cIm1vZGFsLWF2YXRhclwiIHNyYz1cImFzc2V0cy9lZGl0b3JfYXZhdGFyLnBuZ1wiIGFsdD1cIkNoaWVmIEVkaXRvciBOb3JhIFZhbmNlXCI+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2RhbC1iYWRnZSBzdWNjZXNzXCI+T04gQUlSIFx1MjAyMiArJHtlYXJuZWR9IFBUUzwvc3Bhbj5cbiAgICAgICAgICA8aDMgY2xhc3M9XCJtb2RhbC10aXRsZVwiPkFjY3VyYXRlIEJyb2FkY2FzdCBQdWJsaXNoZWQhPC9oMz5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJvbi1haXItcHJldmlld1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJvbi1haXItdGFnXCI+XHUyNUNGIENJVklDUFVMU0UgVkVSSUZJRUQgSEVBRExJTkU8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwib24tYWlyLWhlYWRsaW5lXCI+JHtlc2NhcGVIdG1sKHB1Ymxpc2hlZEhlYWRsaW5lKX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwPiR7ZXNjYXBlSHRtbChjLnN1Y2Nlc3NOb3RlKX08L3A+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cIm1vZGFsLW5leHQtY2FzZVwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgICR7aXNMYXN0ID8gJ1ZJRVcgRklOQUwgQlJPQURDQVNUIFJFUE9SVCBcdTIxOTInIDogYE5FWFQgUE9MTCBDQVNFICgke3RoaXMuY2FzZUluZGV4ICsgMn0vJHtQT0xMX0NBU0VTLmxlbmd0aH0pIFx1MjE5MmB9XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYCxcbiAgICAgICdzdWNjZXNzJ1xuICAgICk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtbmV4dC1jYXNlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgcGxheVNmeCgnYnJvYWRjYXN0Jyk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIGlmIChpc0xhc3QpIHtcbiAgICAgICAgdGhpcy5maW5pc2hSdW4odHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmxvYWRDYXNlKHRoaXMuY2FzZUluZGV4ICsgMSwgZmFsc2UpO1xuICAgICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR2xvc3NhcnlNb2RhbCgpOiB2b2lkIHtcbiAgICBjb25zdCBpdGVtcyA9IE9iamVjdC52YWx1ZXMoQ09OQ0VQVF9XSVpBUkRTKVxuICAgICAgLm1hcChcbiAgICAgICAgKHcpID0+IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImNhbGxvdXQtYm94XCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjEwcHg7XCI+XG4gICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImNvbG9yOnZhcigtLWN5YW4pO1wiPiR7ZXNjYXBlSHRtbCh3LnRpdGxlKX08L3N0cm9uZz48YnI+XG4gICAgICAgICAgPHNwYW4+JHtlc2NhcGVIdG1sKHcucGxhaW5TdW1tYXJ5KX08L3NwYW4+PGJyPlxuICAgICAgICAgIDxzcGFuIHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTtmb250LXNpemU6MTJweDtjb2xvcjojZmRlNjhhO1wiPiR7ZXNjYXBlSHRtbCh3LmV4YW1wbGVGb3JtdWxhKX08L3NwYW4+XG4gICAgICAgIDwvZGl2PmBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMuc2hvd01vZGFsKGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1vZGFsLWJhZGdlXCI+UExBSU4tTEFOR1VBR0UgRklFTEQgR1VJREU8L3NwYW4+XG4gICAgICAgICAgPGgzIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5Qb2xsICZhbXA7IENoYXJ0IExpdGVyYWN5IEdsb3NzYXJ5PC9oMz5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+JHtpdGVtc308L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cIm1vZGFsLWd1aWRlLWNsb3NlXCIgZGF0YS1lc2MtY2xvc2U9XCJ0cnVlXCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiB0eXBlPVwiYnV0dG9uXCI+QkFDSyBUTyBERVNLPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1ndWlkZS1jbG9zZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoUnVuKHdvbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGRlbGV0ZVN0YXRlKFNBVkVfS0VZKS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpO1xuICAgIHRoaXMuaGFzU2F2ZWRSdW4gPSBmYWxzZTtcbiAgICB0aGlzLmVsQnRuQ29udGludWUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcblxuICAgIGNvbnN0IHJhbmsgPSBnZXRSYW5rKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuZWxFbmRCYWRnZS50ZXh0Q29udGVudCA9IHdvblxuICAgICAgPyAnQlJPQURDQVNUIENPTVBMRVRFIFx1MjAyMiBBTEwgOCBDQVNFUyBWRVJJRklFRCdcbiAgICAgIDogJ0JST0FEQ0FTVCBTVVNQRU5ERUQgXHUyMDIyIENSRURJQklMSVRZIERFUExFVEVEJztcbiAgICB0aGlzLmVsRW5kVGl0bGUuaW5uZXJIVE1MID0gd29uXG4gICAgICA/ICdORVdTUk9PTSA8c3Bhbj5NQVNURVJFRCE8L3NwYW4+J1xuICAgICAgOiAnQ1JFRElCSUxJVFkgPHNwYW4+TE9TVDwvc3Bhbj4nO1xuICAgIHRoaXMuZWxFbmRTdWJ0aXRsZS50ZXh0Q29udGVudCA9IHdvblxuICAgICAgPyAnT3V0c3RhbmRpbmcgZGF0YSBqb3VybmFsaXNtISBZb3UgYnVzdGVkIGhvcnNlcmFjZSBoeXBlLCByZWFkIG1hcmdpbi1vZi1lcnJvciB0cnV0aCBiYXJzLCBjYXVnaHQgdGlueSBzYW1wbGVzLCBhbmQgZXhwb3NlZCBzdXJ2ZXkgYmlhcyBsaWtlIGEgcHJvLidcbiAgICAgIDogJ1lvdXIgbmV3c3Jvb20gY3JlZGliaWxpdHkgaGl0IDAlIGFmdGVyIHB1Ymxpc2hpbmcgbWlzbGVhZGluZyBoZWFkbGluZXMuIFJldmlldyB0aGUgVHJ1dGggQmFycyAoXHUwMEIxTU9FKSBhbmQgbWV0aG9kb2xvZ3kgY2x1ZXMsIHRoZW4ganVtcCBiYWNrIG9uIHRoZSBkZXNrISc7XG4gICAgdGhpcy5lbEVuZFNjb3JlLnRleHRDb250ZW50ID0gYCR7dGhpcy5zY29yZX1gO1xuICAgIHRoaXMuZWxFbmRDcmVkLnRleHRDb250ZW50ID0gYCR7dGhpcy5jcmVkaWJpbGl0eX0lYDtcbiAgICB0aGlzLmVsRW5kUmFuay50ZXh0Q29udGVudCA9IHJhbms7XG5cbiAgICB0aGlzLnNob3dTY3JlZW4od29uID8gJ3ZpY3RvcnknIDogJ2dhbWVvdmVyJyk7XG4gIH1cblxuICAvKiA9PT09PT09PT09PT09PT09PSBMT09QICYgV0lORE9XLkdBTUUgSEFORExFID09PT09PT09PT09PT09PT09ICovXG4gIHByaXZhdGUgbG9vcCA9IChub3c6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3cgLSB0aGlzLmxhc3RUaW1lKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RUaW1lID0gbm93O1xuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgfVxuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfTtcblxuICBwcml2YXRlIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYmFja2Ryb3BDYW52YXMudGljayhkdCk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudHJ1dGhCYXJDYW52YXMudGljayhkdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5idWlsZEhhbmRsZVN0YXRlKCksXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyAwLjAxNikpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHRoaXMubGFzdFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRIYW5kbGVTdGF0ZSgpIHtcbiAgICBjb25zdCByYW5rID0gZ2V0UmFuayh0aGlzLnNjb3JlKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGguY2VpbCh0aGlzLmNyZWRpYmlsaXR5IC8gMjApLFxuICAgICAgY3JlZGliaWxpdHk6IHRoaXMuY3JlZGliaWxpdHksXG4gICAgICBjYXNlSW5kZXg6IHRoaXMuY2FzZUluZGV4LFxuICAgICAgdG90YWxDYXNlczogUE9MTF9DQVNFUy5sZW5ndGgsXG4gICAgICByYW5rLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgIG1vZVZpc2libGU6IHRoaXMubW9lVmlzaWJsZSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICByYW5rLFxuICAgICAgICBjcmVkaWJpbGl0eTogdGhpcy5jcmVkaWJpbGl0eSxcbiAgICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHN5bmNXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHRoaXMuYnVpbGRIYW5kbGVTdGF0ZSgpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250cyBBUEkgdW5hdmFpbGFibGVcbiAgfVxuICBuZXcgTWFyZ2luT2ZUcnV0aEdhbWUoKTtcbn1cblxuYm9vdHN0cmFwKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJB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O0FBQzdCLFdBQUssZUFBZSxLQUFLLEVBQUU7QUFDM0IsVUFBSSxLQUFLLFdBQVcsV0FBVztBQUM3QixhQUFLLGVBQWUsS0FBSyxFQUFFO0FBQUEsTUFDN0I7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsWUFBTSxTQUFxQjtBQUFBLFFBQ3pCLE9BQU8sS0FBSyxpQkFBaUI7QUFBQSxRQUM3QixLQUFLLENBQUMsWUFBb0I7QUFDeEIsZ0JBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxLQUFLLENBQUM7QUFDckQsZ0JBQU0sS0FBSyxVQUFVO0FBQ3JCLG1CQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixpQkFBSyxLQUFLLEVBQUU7QUFBQSxVQUNkO0FBQ0EsZUFBSyxpQkFBaUI7QUFBQSxRQUN4QjtBQUFBLFFBQ0EsT0FBTyxNQUFNO0FBQ1gsZUFBSyxTQUFTO0FBQUEsUUFDaEI7QUFBQSxRQUNBLFFBQVEsTUFBTTtBQUNaLGVBQUssU0FBUztBQUNkLGVBQUssV0FBVyxZQUFZLElBQUk7QUFBQSxRQUNsQztBQUFBLE1BQ0Y7QUFDQSxhQUFPLE9BQU87QUFBQSxJQUNoQjtBQUFBLElBRVEsbUJBQW1CO0FBQ3pCLFlBQU0sT0FBTyxRQUFRLEtBQUssS0FBSztBQUMvQixhQUFPO0FBQUEsUUFDTCxRQUFRLEtBQUs7QUFBQSxRQUNiLE9BQU8sS0FBSztBQUFBLFFBQ1osT0FBTyxLQUFLLEtBQUssS0FBSyxjQUFjLEVBQUU7QUFBQSxRQUN0QyxhQUFhLEtBQUs7QUFBQSxRQUNsQixXQUFXLEtBQUs7QUFBQSxRQUNoQixZQUFZLFdBQVc7QUFBQSxRQUN2QjtBQUFBLFFBQ0EsY0FBYyxLQUFLO0FBQUEsUUFDbkIsWUFBWSxLQUFLO0FBQUEsUUFDakIsUUFBUTtBQUFBLFVBQ047QUFBQSxVQUNBLGFBQWEsS0FBSztBQUFBLFVBQ2xCLE9BQU8sS0FBSztBQUFBLFFBQ2Q7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFVBQUksT0FBTyxNQUFNO0FBQ2YsZUFBTyxLQUFLLFFBQVEsS0FBSyxpQkFBaUI7QUFBQSxNQUM1QztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsaUJBQWUsWUFBMkI7QUFDeEMsUUFBSTtBQUNGLFlBQU0sU0FBUyxNQUFNO0FBQUEsSUFDdkIsUUFBUTtBQUFBLElBRVI7QUFDQSxRQUFJLGtCQUFrQjtBQUFBLEVBQ3hCO0FBRUEsWUFBVTsiLAogICJuYW1lcyI6IFtdCn0K
