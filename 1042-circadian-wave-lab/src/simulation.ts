import {
  DiagnosticMarker,
  HypnogramSample,
  InterventionState,
  NightSimulationResult,
  SleepStage,
} from './types';

export const NIGHT_MINUTES = 480; // 10:00 PM to 6:00 AM (8 hours)
export const SAMPLE_STEP = 2; // 241 samples

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Computes an ideal healthy sleep depth curve across 480 minutes (5 x 90-min cycles).
 * Depth scale: 0 = Awake, 1 = REM, 2 = N1/N2 Light Sleep, 3 = N3 Deep Slow-Wave Delta.
 */
export function computeIdealDepth(minute: number): number {
  // Initial 12-minute wind-down into sleep
  if (minute < 12) {
    return smoothstep(0, 12, minute) * 2.0;
  }
  // Final 10-minute gentle morning wake-up
  if (minute > NIGHT_MINUTES - 10) {
    return (1 - smoothstep(NIGHT_MINUTES - 10, NIGHT_MINUTES, minute)) * 1.4;
  }

  const sleepMin = minute - 12;
  const cycleLen = 90;
  const cycleIdx = Math.floor(sleepMin / cycleLen); // 0..4
  const phase = (sleepMin % cycleLen) / cycleLen; // 0..1 within cycle

  // N3 deep sleep is richest in Cycles 1-2, tapers off in Cycles 3-5
  const n3Strength =
    cycleIdx === 0 ? 1.0 : cycleIdx === 1 ? 0.92 : cycleIdx === 2 ? 0.55 : cycleIdx === 3 ? 0.22 : 0.08;

  // REM duration grows longer in later cycles (Cycles 3-5)
  const remWidth =
    cycleIdx === 0 ? 0.14 : cycleIdx === 1 ? 0.20 : cycleIdx === 2 ? 0.28 : cycleIdx === 3 ? 0.36 : 0.42;

  const remStart = 1.0 - remWidth;

  if (phase < 0.14) {
    // Transition into N1/N2
    return 1.85 + smoothstep(0, 0.14, phase) * 0.25;
  }
  if (phase < remStart - 0.1) {
    // Descend into N3 proportional to n3Strength, then rise back to N2
    const mid = (0.14 + (remStart - 0.1)) * 0.5;
    const span = (remStart - 0.1 - 0.14) * 0.5;
    const bell = Math.cos(clamp((phase - mid) / Math.max(0.05, span), -1, 1) * Math.PI * 0.5);
    return 2.05 + n3Strength * 0.98 * Math.pow(bell, 1.25);
  }
  if (phase < remStart) {
    // Ascend from N2 to REM
    const t = smoothstep(remStart - 0.1, remStart, phase);
    return 2.05 - t * 1.05;
  }
  // REM plateau (depth ~ 0.95 - 1.05)
  const remLocal = (phase - remStart) / Math.max(0.05, remWidth);
  const remDip = Math.sin(remLocal * Math.PI) * 0.1;
  return 1.02 - remDip;
}

export function depthToStage(depth: number): SleepStage {
  if (depth < 0.55) return 'awake';
  if (depth < 1.48) return 'rem';
  if (depth < 2.48) return 'n1n2';
  return 'n3';
}

export function simulateNight(interventions: InterventionState): NightSimulationResult {
  // Normalize deficits: 0 = optimal habit, 1 = worst disruptor
  const dCaf = clamp((3 - interventions.caffeine) / 3, 0, 1);
  const dScr = clamp((3 - interventions.screens) / 3, 0, 1);
  const dBed = clamp((3 - interventions.bedtime) / 3, 0, 1);
  const dStr = clamp((3 - interventions.winddown) / 3, 0, 1);
  const dCli = clamp((3 - interventions.climate) / 3, 0, 1);

  // Sleep onset delay from blue-light melatonin suppression + caffeine + bedtime shift
  const onsetDelay = dScr * 48 + dCaf * 20 + dBed * 26;

  // Late-night REM clipping because alarm is fixed while circadian onset is pushed back
  const remClipStart = NIGHT_MINUTES - (dScr * 62 + dBed * 44);

  const samples: HypnogramSample[] = [];
  const stageMinutes: Record<SleepStage, number> = {
    awake: 0,
    rem: 0,
    n1n2: 0,
    n3: 0,
  };

  let idealN3Mins = 0;
  let idealRemMins = 0;
  let idealN2Mins = 0;

  for (let m = 0; m <= NIGHT_MINUTES; m += SAMPLE_STEP) {
    const idealDepth = computeIdealDepth(m);
    const idealStage = depthToStage(idealDepth);
    if (idealStage === 'n3') idealN3Mins += SAMPLE_STEP;
    else if (idealStage === 'rem') idealRemMins += SAMPLE_STEP;
    else if (idealStage === 'n1n2') idealN2Mins += SAMPLE_STEP;

    let depth: number;

    if (m < onsetDelay) {
      // Still awake trying to fall asleep (restless near onset)
      const approaching = smoothstep(Math.max(0, onsetDelay - 14), onsetDelay, m);
      depth = 0.08 + approaching * 0.42;
    } else {
      // Shifted cycle time
      const shiftedMin = m - onsetDelay * 0.72;
      depth = computeIdealDepth(clamp(shiftedMin, 0, NIGHT_MINUTES));

      // 1. Caffeine adenosine blockade flattens early-night N3 Deep Delta
      if (depth > 2.15 && m < 270) {
        const cafDecay = 1 - smoothstep(140, 300, m) * 0.35;
        const n3Excess = depth - 2.08;
        depth -= n3Excess * dCaf * 0.86 * cafDecay;
      }

      // 2. Warm room climate reduces deep N3 delta across the night
      if (depth > 2.2) {
        depth -= (depth - 2.15) * dCli * 0.45;
      }

      // 3. Stress / cortisol triggers 2:00-3:30 AM wake spikes & shallow sleep
      if (dStr > 0.05) {
        const spike1 = Math.exp(-Math.pow((m - 220) / 14, 2)) * dStr * 1.95;
        const spike2 = Math.exp(-Math.pow((m - 325) / 12, 2)) * dStr * 1.45;
        depth = Math.max(0.12, depth - spike1 - spike2);
      }

      // 4. Social Jetlag fragments middle cycles and pushes REM into light sleep
      if (dBed > 0.05) {
        const jitter = Math.sin(m * 0.095) * 0.24 * dBed;
        depth = clamp(depth - Math.abs(jitter), 0.15, 3.05);
        if (depth < 1.45 && depth > 0.55 && m > 220) {
          // Push unstable REM down into N1/N2
          depth += dBed * 0.65;
        }
      }

      // 5. Blue-light & late bedtime clip late-night REM cycles before morning alarm
      if (m > remClipStart && depth < 1.55 && depth > 0.5) {
        const clipFactor = smoothstep(remClipStart, Math.min(NIGHT_MINUTES, remClipStart + 35), m);
        // Either fragmented wake or shallow N1/N2 instead of deep REM
        depth = depth + (1.85 - depth) * clipFactor * clamp(dScr + dBed * 0.6, 0, 1);
      }
    }

    depth = clamp(depth, 0.05, 3.05);
    const stage = depthToStage(depth);
    stageMinutes[stage] += SAMPLE_STEP;

    samples.push({
      minute: m,
      stage,
      depth,
      idealDepth,
    });
  }

  // Compute meaningful restorative scores (0..100)
  const n3Ratio = clamp(stageMinutes.n3 / Math.max(1, idealN3Mins), 0, 1.05);
  const remRatio = clamp(stageMinutes.rem / Math.max(1, idealRemMins), 0, 1.05);
  const n2Ratio = clamp(stageMinutes.n1n2 / Math.max(1, idealN2Mins), 0, 1.15);
  const awakePenalty = clamp((stageMinutes.awake - 22) / 140, 0, 1);

  // Memory consolidation relies heavily on N3 deep delta + N2 sleep spindles + REM replay
  const memory = Math.round(
    clamp(
      (n3Ratio * 0.50 + remRatio * 0.28 + Math.min(1, n2Ratio) * 0.22 - awakePenalty * 0.22) * 100,
      18,
      100
    )
  );

  // Emotional reset relies heavily on intact late-night REM + low cortisol awakenings
  const emotion = Math.round(
    clamp(
      (remRatio * 0.68 + n3Ratio * 0.18 + (1 - dStr) * 0.14 - awakePenalty * 0.20) * 100,
      15,
      100
    )
  );

  // Overall Restorativity combines sleep architecture balance and continuity
  const restorativity = Math.round(
    clamp(
      (n3Ratio * 0.38 + remRatio * 0.36 + (1 - awakePenalty) * 0.26) * 100,
      20,
      100
    )
  );

  // Generate up to 3 clear diagnostic callout pins on the hypnogram
  const diagnostics: DiagnosticMarker[] = [];
  if (dCaf >= 0.34) {
    diagnostics.push({
      minute: 112,
      depth: 2.35,
      label: 'N3 Flattened (Caffeine)',
      tone: 'violet',
    });
  }
  if (dScr >= 0.34) {
    diagnostics.push({
      minute: 418,
      depth: 1.25,
      label: 'Late REM Clipped (Screens)',
      tone: 'amber',
    });
  }
  if (dBed >= 0.34 && diagnostics.length < 3) {
    diagnostics.push({
      minute: 300,
      depth: 1.7,
      label: 'Cycle Drift (Jetlag)',
      tone: 'amber',
    });
  }
  if (dStr >= 0.34 && diagnostics.length < 3) {
    diagnostics.push({
      minute: 220,
      depth: 0.45,
      label: '2 AM Cortisol Spike',
      tone: 'rose',
    });
  }
  if (dCli >= 0.34 && diagnostics.length < 3) {
    diagnostics.push({
      minute: 195,
      depth: 2.45,
      label: 'Warm Room Shallow N3',
      tone: 'violet',
    });
  }

  let primaryIssue = 'Healthy 90-min architecture restored!';
  if (diagnostics.length > 0) {
    primaryIssue = `${diagnostics.length} disruptor${diagnostics.length > 1 ? 's' : ''}: ${diagnostics[0].label}`;
  }

  return {
    samples,
    restorativity,
    memory,
    emotion,
    stageMinutes,
    diagnostics,
    primaryIssue,
  };
}

/**
 * Formats night minute (0..480) into readable clock time starting at 10:00 PM.
 */
export function formatNightClock(minute: number): string {
  const totalMins = (22 * 60 + Math.round(minute)) % (24 * 60);
  const h24 = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${suffix}`;
}

export function getCycleNumber(minute: number): number {
  return clamp(Math.floor(minute / 90) + 1, 1, 5);
}

/**
 * Evaluates a live EEG oscilloscope waveform sample in [-1, 1] for a given stage & time.
 */
export function sampleEegWave(stage: SleepStage, tSec: number): number {
  if (stage === 'awake') {
    // Fast low-amplitude Beta + Alpha
    return (
      0.32 * Math.sin(tSec * 28.0) +
      0.22 * Math.sin(tSec * 41.5 + 1.1) +
      0.16 * Math.sin(tSec * 18.0 + 0.4)
    );
  }
  if (stage === 'n1n2') {
    // Calm Theta base + periodic 12-14 Hz Sleep Spindle bursts
    const theta = 0.42 * Math.sin(tSec * 9.5) + 0.16 * Math.sin(tSec * 14.2);
    const spindleEnv = Math.pow(Math.max(0, Math.sin(tSec * 1.45)), 8);
    const spindle = spindleEnv * 0.58 * Math.sin(tSec * 46.0);
    return clamp(theta + spindle, -1, 1);
  }
  if (stage === 'n3') {
    // Slow, towering high-amplitude Delta waves (0.5 - 4 Hz)
    return clamp(
      0.86 * Math.sin(tSec * 3.8) + 0.20 * Math.sin(tSec * 7.2 + 0.7),
      -1,
      1
    );
  }
  // REM: vivid fast sawtooth / mixed dream waves
  const saw = 2 * ((tSec * 3.4) % 1) - 1;
  return clamp(
    0.45 * saw + 0.32 * Math.sin(tSec * 26.0) + 0.22 * Math.sin(tSec * 16.5 + 2.1),
    -1,
    1
  );
}
