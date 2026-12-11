// Made-up catalog for tests. No real clips, players or credits.
export const fakeCatalog = {
  private: true,
  mark: 'PRIVATE test mark',
  clips: [
    { id: 'demo-a01', title: 'Demo bowler front', discipline: 'bowling', view: 'front-on', player: 'Example Bowler', credit: 'Example credit', order: 1, models: ['gvhmr', 'anny'], eventLabel: 'Release', frames: 96, fps: 30, modelNotes: {} },
    { id: 'demo-b02', title: 'Demo batter side', discipline: 'batting', view: 'side-on', viewNote: 'three-quarter', player: 'Example Batter', credit: 'Example credit', order: 2, models: ['anny'], eventLabel: 'Contact', frames: 60, fps: 25, modelNotes: { gvhmr: 'tracked the umpire' } },
    { id: 'demo-c03', title: 'Demo video only', discipline: 'batting', view: 'front-on', player: 'Example Batter Two', credit: 'Example credit', order: 3, models: [], frames: 48, fps: 60, modelNotes: {} },
  ],
};
export const catalogDownload = (c: unknown) => ({ data: { text: async () => JSON.stringify(c) }, error: null });
