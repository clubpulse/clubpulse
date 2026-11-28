import { makeBaselineClips, makeClip, type Action } from './helpers/bowler-synth';
import { buildBaseline, type Baseline } from '@/lib/action-change/baseline';
import { compareClip, MAX_FINDINGS, type ActionChangeResult } from '@/lib/action-change/compare';
import { summariseClip } from '@/lib/action-change/metrics';
import { PHASES, type ClipSummary, type MetricId, type PoseClip } from '@/lib/action-change/types';

const SPEED = { kph: 120, low: 116, high: 124, confidence: 'high' as const };

function summarise(clip: PoseClip): ClipSummary {
  const s = summariseClip(clip);
  if (!s.ok) throw new Error(s.reason);
  return s.summary;
}

function baselineFrom(clips: PoseClip[]): Baseline {
  const built = buildBaseline(clips.map((clip, i) => ({ id: `clip-${i}`, summary: summarise(clip) })));
  if (!built.ok) throw new Error(built.reason);
  return built.baseline;
}

function steady(action: Partial<Action> = {}, count = 4, speed = SPEED): Baseline {
  return baselineFrom(makeBaselineClips(action, count, { speed }));
}

function compared(result: ActionChangeResult) {
  if (result.status !== 'compared') throw new Error(`skipped: ${result.reason}`);
  return result;
}

const flagged = (result: ActionChangeResult): MetricId[] => result.findings.map((f) => f.metric);

describe('reading a clip', () => {
  it('finds the three contacts within a couple of frames and measures the action', () => {
    const { clip, truth } = makeClip({}, { variation: 0, noise: 0.004 });
    const s = summarise(clip);
    for (const key of ['backFootContact', 'frontFootContact', 'release'] as const) {
      expect(Math.abs(s.keyFrames[key] - truth.frames[key])).toBeLessThanOrEqual(2);
    }
    expect(Math.abs(s.metrics.frontKneeAtFootContact!.value - truth.action.kneeF)).toBeLessThan(2);
    expect(Math.abs(s.metrics.frontKneeAtRelease!.value - truth.action.kneeR)).toBeLessThan(4);
    expect(Math.abs(s.metrics.trunkSideBendAtRelease!.value - truth.action.sideBend)).toBeLessThan(2.5);
    expect(Math.abs(s.metrics.releaseHeight!.value - truth.releaseHeight)).toBeLessThan(0.03);
    expect(Math.abs(s.metrics.counterRotation!.value - truth.action.counterRot)).toBeLessThan(5);
    expect(Math.abs(s.metrics.hipShoulderSeparation!.value - truth.action.sepBack)).toBeLessThan(6);
  });

  it('reads the run-up speed from the screen track and the body size', () => {
    const { clip, truth } = makeClip({ approach: 6.2 }, { variation: 0, noise: 0.004 });
    expect(Math.abs(summarise(clip).metrics.approachSpeed!.value - truth.action.approach)).toBeLessThan(0.3);
  });

  it('does not work out run-up speed without a steady camera track', () => {
    const { clip } = makeClip({}, { withHipTrack: false });
    const s = summarise(clip);
    expect(s.metrics.approachSpeed).toBeUndefined();
    expect(s.unmeasured.approachSpeed).toMatch(/hip track/);
    const moving = { ...clip, hipTrack: { ...clip.hipTrack!, steadyCamera: false } };
    expect(summarise(moving).unmeasured.approachSpeed).toMatch(/camera moved/);
  });

  it('gives the same answer at 60 fps as at 30', () => {
    const a = summarise(makeClip({}, { variation: 0, noise: 0.004, fps: 30 }).clip);
    const b = summarise(makeClip({}, { variation: 0, noise: 0.004, fps: 60 }).clip);
    expect(Math.abs(a.metrics.frontKneeAtRelease!.value - b.metrics.frontKneeAtRelease!.value)).toBeLessThan(4);
    expect(Math.abs(a.metrics.releaseHeight!.value - b.metrics.releaseHeight!.value)).toBeLessThan(0.04);
    expect(Math.abs(a.metrics.trunkSideBendAtRelease!.value - b.metrics.trunkSideBendAtRelease!.value)).toBeLessThan(3);
  });

  it('keeps every phase, with averages for the features it could measure', () => {
    const s = summarise(makeClip().clip);
    for (const phase of PHASES) expect(s.phases[phase].features).toBeDefined();
    expect(typeof s.phases.runUp.features.armWidth).toBe('number');
    expect(typeof s.phases.release.features.wristHeight).toBe('number');
    expect(typeof s.phases.frontFootContact.features.frontKnee).toBe('number');
  });
});

describe('the baseline', () => {
  it('needs three to five clips from the same arm', () => {
    const clips = makeBaselineClips({}, 6).map((clip, i) => ({ id: `c${i}`, summary: summarise(clip) }));
    expect(buildBaseline(clips.slice(0, 2)).ok).toBe(false);
    expect(buildBaseline(clips.slice(0, 3)).ok).toBe(true);
    expect(buildBaseline(clips.slice(0, 5)).ok).toBe(true);
    expect(buildBaseline(clips).ok).toBe(false);
    const left = summarise(makeClip({ hand: 'left' }).clip);
    expect(buildBaseline([...clips.slice(0, 2), { id: 'left', summary: left }]).ok).toBe(false);
  });

  it('stores an average and a spread for every phase and metric it can', () => {
    const b = steady();
    expect(b.clipCount).toBe(4);
    for (const phase of PHASES) expect(Object.keys(b.phases[phase]).length).toBeGreaterThan(0);
    expect(b.metrics.releaseSpeed!.mean).toBeCloseTo(120, 5);
    expect(b.metrics.frontKneeAtRelease!.sd).toBeGreaterThan(0);
    expect(b.reference.counterRotation!.clipId).toMatch(/^clip-/);
  });

  it('leaves out a metric that too few baseline clips could measure', () => {
    const clips = makeBaselineClips({}, 3, { speed: SPEED });
    clips[2] = { ...clips[2], speed: null };
    const b = baselineFrom(clips);
    expect(b.metrics.releaseSpeed).toBeUndefined();
    expect(b.skipped.releaseSpeed).toMatch(/2 of your baseline clips/);
  });
});

describe('changes it should find', () => {
  const baseline = steady();
  const cases: { name: string; change: Partial<Action>; speed?: number; metric: MetricId; direction: 'up' | 'down'; title: RegExp }[] = [
    { name: 'arms wider in the run-up', change: { armWidth: 0.95 }, metric: 'runUpArmWidth', direction: 'up', title: /Arms wider in your run-up than your baseline/ },
    { name: 'more twist between hips and shoulders', change: { sepBack: 55 }, metric: 'hipShoulderSeparation', direction: 'up', title: /More twist between hips and shoulders/ },
    { name: 'front knee collapsing', change: { kneeR: 120, kneeF: 150 }, metric: 'frontKneeAtRelease', direction: 'down', title: /Front knee more bent at release/ },
    { name: 'a lower release', change: { armReach: 0.46 }, metric: 'releaseHeight', direction: 'down', title: /Releasing the ball lower/ },
    { name: 'a slower run-up', change: { approach: 3.8 }, metric: 'approachSpeed', direction: 'down', title: /Slower run-up/ },
    { name: 'more side-bend', change: { sideBend: 30 }, metric: 'trunkSideBendAtRelease', direction: 'up', title: /More side-bend at release/ },
    { name: 'more counter-rotation', change: { counterRot: 45 }, metric: 'counterRotation', direction: 'up', title: /Shoulders wind back further/ },
    { name: 'release speed down 8 kph', change: {}, speed: 112, metric: 'releaseSpeed', direction: 'down', title: /Release speed down ~8 kph/ },
  ];

  it.each(cases)('finds $name', ({ change, speed, metric, direction, title }) => {
    const { clip } = makeClip(change, { seed: 900, speed: speed ? { kph: speed, low: speed - 4, high: speed + 4, confidence: 'high' } : SPEED });
    const result = compared(compareClip(clip, baseline));
    const finding = result.findings.find((f) => f.metric === metric);
    expect(finding).toBeDefined();
    expect(finding!.direction).toBe(direction);
    expect(finding!.title).toMatch(title);
    expect(finding!.effect).toBeGreaterThan(1);
  });

  it('links each finding to the frame in the new clip and the matching baseline moment', () => {
    const { clip } = makeClip({ kneeR: 120 }, { seed: 901, speed: SPEED });
    const finding = compared(compareClip(clip, baseline)).findings.find((f) => f.metric === 'frontKneeAtRelease')!;
    const mine = finding.frames.find((f) => f.source === 'clip')!;
    const base = finding.frames.find((f) => f.source === 'baseline')!;
    expect(mine.frame).toBeGreaterThanOrEqual(0);
    expect(mine.frame).toBeLessThan(clip.frames.length);
    expect(mine.time).toBeCloseTo(clip.times[mine.frame], 6);
    expect(base.clipId).toMatch(/^clip-/);
    expect(base.time).toBeGreaterThan(0);
  });

  it('writes the arm-width finding in plain English', () => {
    const { clip } = makeClip({ armWidth: 0.95 }, { seed: 902, speed: SPEED });
    const finding = compared(compareClip(clip, baseline)).findings.find((f) => f.metric === 'runUpArmWidth')!;
    expect(finding.detail).toMatch(/wrists sit about \d+% further from your body line/);
  });

  it('works for a left-arm bowler', () => {
    const left = steady({ hand: 'left' });
    const same = compared(compareClip(makeClip({ hand: 'left' }, { seed: 903, speed: SPEED }).clip, left));
    expect(same.findings).toHaveLength(0);
    const changed = compared(compareClip(makeClip({ hand: 'left', kneeR: 120, sideBend: 30 }, { seed: 904, speed: SPEED }).clip, left));
    expect(flagged(changed)).toEqual(expect.arrayContaining(['frontKneeAtRelease', 'trunkSideBendAtRelease']));
  });

  it('shows at most three findings, strongest first, and always the one behind the load note', () => {
    const { clip } = makeClip(
      { armWidth: 0.95, sepBack: 55, kneeR: 120, armReach: 0.46, approach: 3.8, sideBend: 32 },
      { seed: 905, speed: { kph: 100, low: 96, high: 104, confidence: 'high' } },
    );
    const result = compared(compareClip(clip, baseline));
    expect(result.findings.length).toBe(MAX_FINDINGS);
    expect(flagged(result)).toContain('trunkSideBendAtRelease');
    expect(result.loadNote?.reasons).toContain('trunkSideBendAtRelease');
  });
});

describe('changes it must not make up', () => {
  const baseline = steady();

  it('stays quiet for the same action filmed again, with ordinary noise and variation', () => {
    let noisy = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const { clip } = makeClip({}, { seed: 2000 + seed, noise: 0.012, speed: { kph: 120 + ((seed % 5) - 2), low: 115, high: 125, confidence: 'high' } });
      if (compared(compareClip(clip, baseline)).findings.length > 0) noisy++;
    }
    // Under one clip in twenty may raise a false flag.
    expect(noisy).toBeLessThanOrEqual(3);
  });

  it('does not flag a change smaller than the usual spread and the measurement error', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { clip } = makeClip({ kneeR: 151, sideBend: 13, armReach: 0.595 }, { seed: 3000 + seed, speed: SPEED });
      expect(compared(compareClip(clip, baseline)).findings).toHaveLength(0);
    }
  });

  it('does not flag a change that is inside the baseline spread, even when it is real', () => {
    // A baseline that already varies a lot in knee angle: a 14 degree swing is normal for this bowler.
    const wide = baselineFrom([
      makeClip({ kneeR: 140 }, { seed: 41, speed: SPEED }).clip,
      makeClip({ kneeR: 170 }, { seed: 42, speed: SPEED }).clip,
      makeClip({ kneeR: 155 }, { seed: 43, speed: SPEED }).clip,
      makeClip({ kneeR: 165 }, { seed: 44, speed: SPEED }).clip,
    ]);
    const { clip } = makeClip({ kneeR: 138 }, { seed: 45, speed: SPEED });
    expect(flagged(compared(compareClip(clip, wide)))).not.toContain('frontKneeAtRelease');
  });
});

describe('clips it will not judge', () => {
  const baseline = steady();

  it('skips a clip whose coverage score is low, even when the action changed a lot', () => {
    const { clip } = makeClip({ kneeR: 110, sideBend: 35, counterRot: 50 }, { seed: 5, coverage: 0.55, speed: SPEED });
    const result = compareClip(clip, baseline);
    expect(result.status).toBe('skipped');
    expect(result.findings).toHaveLength(0);
    expect(result.loadNote).toBeNull();
    expect(result.status === 'skipped' && result.reason).toMatch(/too little of the action/);
  });

  it('skips a clip with no coverage score when most frames were filled in', () => {
    const base = makeClip({ kneeR: 110 }, { seed: 6 }).clip;
    const quality = [...base.quality!].map((_, i) => (i % 3 === 0 ? 'm' : 'f')).join('');
    const result = compareClip({ ...base, coverage: null, quality }, baseline);
    expect(result.status).toBe('skipped');
  });

  it('skips a clip with no quality information at all', () => {
    const base = makeClip({}, { seed: 7 }).clip;
    expect(compareClip({ ...base, coverage: null, quality: null }, baseline).status).toBe('skipped');
  });

  it('does not accept a low-coverage clip into a baseline', () => {
    const clip = makeClip({}, { seed: 8, coverage: 0.5 }).clip;
    expect(summariseClip(clip).ok).toBe(false);
  });

  it('skips a clip too slow to find the release and the foot contacts', () => {
    const { clip } = makeClip({}, { seed: 9 });
    const slow = { ...clip, times: clip.times.map((t) => t * 2) };
    expect(compareClip(slow, baseline).status).toBe('skipped');
  });

  it('skips a clip bowled with the other arm', () => {
    const { clip } = makeClip({ hand: 'left' }, { seed: 10 });
    const result = compareClip(clip, baseline);
    expect(result.status).toBe('skipped');
  });

  it('leaves out a measure the camera could not see, and says so, instead of flagging it', () => {
    const base = makeClip({ kneeR: 110, sideBend: 35 }, { seed: 11, speed: SPEED }).clip;
    const s = summarise(makeClip({}, { seed: 12, speed: SPEED }).clip);
    // Fill in the frames around release: the release measures become unreadable.
    const around = [...base.quality!].map((c, i) => (Math.abs(i - s.keyFrames.release) <= 4 ? 'f' : c)).join('');
    const result = compared(compareClip({ ...base, quality: around }, baseline));
    expect(flagged(result)).not.toContain('frontKneeAtRelease');
    expect(flagged(result)).not.toContain('trunkSideBendAtRelease');
    expect(result.notChecked.map((n) => n.metric)).toEqual(expect.arrayContaining(['frontKneeAtRelease', 'trunkSideBendAtRelease']));
    expect(result.notChecked[0].reason).toMatch(/could not see/);
  });

  it('notes the measures it could not compare, such as speed with no estimate', () => {
    const { clip } = makeClip({}, { seed: 13, speed: undefined });
    const result = compared(compareClip(clip, baseline));
    expect(result.notChecked.find((n) => n.metric === 'releaseSpeed')?.reason).toMatch(/no release speed/i);
  });
});

describe('the lower-back load note', () => {
  const baseline = steady();

  it('appears when the shoulders wind back over 30 degrees more than before', () => {
    const { clip } = makeClip({ counterRot: 48 }, { seed: 20, speed: SPEED });
    const result = compared(compareClip(clip, baseline));
    expect(result.loadNote?.reasons).toContain('counterRotation');
    expect(result.loadNote!.text).toMatch(/worth checking with a coach/);
    expect(result.loadNote!.text).toMatch(/not a diagnosis/);
    expect(result.loadNote!.text).not.toMatch(/injur|stress fracture|you have|you will/i);
  });

  it('appears when there is more side-bend at release', () => {
    const { clip } = makeClip({ sideBend: 30 }, { seed: 21, speed: SPEED });
    const result = compared(compareClip(clip, baseline));
    expect(result.loadNote?.reasons).toEqual(['trunkSideBendAtRelease']);
    expect(result.loadNote!.text).toMatch(/bending about \d+° to the side/);
  });

  it('does not appear for more counter-rotation that stays under 30 degrees', () => {
    const { clip } = makeClip({ counterRot: 24 }, { seed: 22, speed: SPEED });
    const result = compared(compareClip(clip, baseline));
    expect(result.loadNote).toBeNull();
  });

  it('does not appear for less side-bend or an unchanged action', () => {
    const less = compared(compareClip(makeClip({ sideBend: 2 }, { seed: 23, speed: SPEED }).clip, baseline));
    expect(less.loadNote).toBeNull();
    const same = compared(compareClip(makeClip({}, { seed: 24, speed: SPEED }).clip, baseline));
    expect(same.loadNote).toBeNull();
  });

  it('does not appear when the bowler already counter-rotates over 30 degrees in the baseline and has not changed', () => {
    const mixed = steady({ counterRot: 38 });
    const result = compared(compareClip(makeClip({ counterRot: 38 }, { seed: 25, speed: SPEED }).clip, mixed));
    expect(result.loadNote).toBeNull();
  });
});
