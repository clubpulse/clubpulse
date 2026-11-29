import { memdb, client } from './helpers/memdb';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createPitchProfile, loadPitchProfile, loadPriorTable, observationToRow, predictInSession, priorEntryToRow, priorRowToEntry, rowToObservation } from '@/lib/lbw/store';
import { LBW_CALIBRATION } from '@/lib/lbw/calibration.generated';
import { makeDelivery, makePitch } from './helpers/lbw-synth';

const db = () => client() as unknown as SupabaseClient;
const obs = { bowlerClass: 'pace' as const, e: { m: 0.6, v: 0.001 }, rz: { m: 0.8, v: 0.0004 }, k: { m: 0.01, v: 0.0001 }, postFrames: 8, toPad: 3 };

beforeEach(() => memdb.reset({ pitch_profiles: [], pitch_delivery_observations: [], pitch_type_priors: [] }));

describe('lbw store', () => {
  it('round-trips an observation through its row', () => {
    expect(rowToObservation(observationToRow(obs))).toEqual(obs);
  });

  it('round-trips a prior through its row', () => {
    const e = LBW_CALIBRATION.priors[0];
    expect(priorRowToEntry(priorEntryToRow(e))).toEqual(e);
  });

  it('returns null for a profile that is not there', async () => {
    expect(await loadPitchProfile(db(), 'nope')).toBeNull();
  });

  it('loads a profile with its deliveries', async () => {
    memdb.tables.pitch_profiles = [{ id: 'p1', surface: 'turf', grass_cover: 'light', moisture: 'dry', wear: 'used', ground_id: null }];
    memdb.tables.pitch_delivery_observations = [{ profile_id: 'p1', ...observationToRow(obs) }, { profile_id: 'other', ...observationToRow(obs) }];
    const l = await loadPitchProfile(db(), 'p1');
    expect(l?.meta.surface).toBe('turf');
    expect(l?.state.observations).toHaveLength(1);
  });

  it('returns null priors for an empty table and the entries otherwise', async () => {
    expect(await loadPriorTable(db())).toBeNull();
    memdb.tables.pitch_type_priors = [priorEntryToRow(LBW_CALIBRATION.priors[0])];
    expect(await loadPriorTable(db())).toHaveLength(1);
  });

  it('creates a profile', async () => {
    const r = await createPitchProfile(db(), 'u1', { surface: 'matting' });
    expect(r.ok).toBe(true);
    expect(memdb.writes.some((w) => w.table === 'pitch_profiles' && w.op === 'insert')).toBe(true);
  });

  it('predicts in a session and records a well-measured delivery', async () => {
    memdb.tables.pitch_profiles = [{ id: 'p1', surface: 'turf', grass_cover: 'light', moisture: 'normal', wear: 'used', ground_id: null }];
    const d = makeDelivery(makePitch(5300), 5301, { dropouts: false, bucket: 'long' });
    const r = await predictInSession(db(), 'u1', 'p1', { track: d.clip.track, impactZ: d.clip.impactZ });
    expect(r.ok && r.result.advisory).toBe('Advisory only');
    expect(r.ok && r.recorded).toBe(true);
    expect(memdb.writes.some((w) => w.table === 'pitch_delivery_observations' && w.op === 'insert')).toBe(true);
  });

  it('records nothing for a refused delivery', async () => {
    memdb.tables.pitch_profiles = [{ id: 'p1', surface: 'turf' }];
    const r = await predictInSession(db(), 'u1', 'p1', { track: { t: [], points: [] }, impactZ: 18 });
    expect(r.ok && r.result.ok).toBe(false);
    expect(r.ok && r.recorded).toBe(false);
    expect(memdb.writes).toHaveLength(0);
  });

  it('404s for an unknown profile', async () => {
    const r = await predictInSession(db(), 'u1', 'missing', { track: { t: [], points: [] }, impactZ: 18 });
    expect(r).toMatchObject({ ok: false, status: 404 });
  });
});
