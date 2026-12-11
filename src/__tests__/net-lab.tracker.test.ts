import { manualTracker, parseTrackerBody, trackerFromEnv, MANUAL_NOTE } from '@/lib/net-lab/tracker';

describe('Net Lab tracker contract', () => {
  it('stays manual when no tracker address is set', async () => {
    const reading = await trackerFromEnv({}).read({
      storagePath: 'user/session/ball.mp4',
      playbackUrl: null,
      handedness: 'RHB',
      cameraEnd: 'bowler',
    });
    expect(reading.state).toBe('manual');
    expect(reading.note).toBe(MANUAL_NOTE);
    expect(reading.ballSpeedKph).toBeNull();
  });

  it('keeps a ready reading and drops values outside the contract', () => {
    expect(parseTrackerBody({
      state: 'ready',
      ballSpeedKph: 132.26,
      shotSpeedKph: 300,
      line: 'off',
      length: 'full',
      projectedRuns: 4,
      wagonDeg: 35,
      note: 'Simulated',
      extra: true,
    })).toMatchObject({
      state: 'ready',
      ballSpeedKph: 132.3,
      shotSpeedKph: null,
      line: 'off',
      length: 'full',
      projectedRuns: 4,
      wagonDeg: 35,
      note: 'Simulated',
    });
    expect(parseTrackerBody({ state: 'ready', projectedRuns: 5 })).toMatchObject({ projectedRuns: null });
    expect(parseTrackerBody({ state: 'guess' })).toBeNull();
    expect(parseTrackerBody(null)).toBeNull();
  });

  it('posts the job to the tracker and maps processing, ready and failure', async () => {
    const fetchImpl = jest.fn()
      .mockResolvedValueOnce({ status: 202, ok: false, json: async () => ({}) })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ state: 'ready', ballSpeedKph: 120, shotSpeedKph: 80, line: 'leg', length: 'good', projectedRuns: 1, wagonDeg: -15, note: null }),
      })
      .mockResolvedValueOnce({ status: 500, ok: false, json: async () => ({}) });
    const tracker = trackerFromEnv({ NET_LAB_TRACKER_URL: 'https://tracker.test/read', NET_LAB_TRACKER_KEY: 'secret' }, fetchImpl as unknown as typeof fetch);
    const job = { storagePath: 'u/s/b.mp4', playbackUrl: 'https://signed.test/b', handedness: 'LHB' as const, cameraEnd: 'batter' as const };
    expect((await tracker.read(job)).state).toBe('processing');
    expect(await tracker.read(job)).toMatchObject({ state: 'ready', ballSpeedKph: 120, line: 'leg', projectedRuns: 1, wagonDeg: -15 });
    expect((await tracker.read(job)).state).toBe('pending');
    const [url, init] = fetchImpl.mock.calls[1];
    expect(url).toBe('https://tracker.test/read');
    expect(init.headers.Authorization).toBe('Bearer secret');
    expect(JSON.parse(init.body)).toEqual({ version: 1, ...job });
    expect(JSON.stringify(init.body)).not.toContain('secret');
    expect((await manualTracker().read(job)).state).toBe('manual');
  });
});
