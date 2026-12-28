/**
 * @jest-environment jsdom
 */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('@/components/analyse/AnalyseClient', () => ({ AnalyseClient: () => null }));
jest.mock('@/components/replay/ReplayViewer', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createElement: h } = require('react') as typeof import('react');
  return {
    ViewerSkeleton: () => h('div', { role: 'status', 'aria-label': 'Loading the 3D replay' }, 'Loading the 3D replay'),
    ReplayViewer: ({ data }: { data: { at: string } }) => h('div', null, `replay:${data.at}`),
    preloadGround: () => undefined,
  };
});

import { ClipWorkspace } from '@/components/replay/ClipWorkspace';

function installMatchMedia() {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: () => ({ matches: false, media: '', addEventListener: () => undefined, removeEventListener: () => undefined }),
  });
}

async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
  });
}

describe('3D replay does not load forever', () => {
  let root: Root;
  let host: HTMLDivElement;

  beforeEach(() => {
    installMatchMedia();
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    global.fetch = jest.fn();
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  async function open3d() {
    const tab = [...host.querySelectorAll('[role="tab"]')].find((el) => el.textContent === '3D view');
    expect(tab).toBeTruthy();
    await act(async () => { (tab as HTMLButtonElement).click(); });
    await flush();
  }

  it('switching from 2D before a clip is analysed shows the empty state when the replay request fails', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });
    await act(async () => { root.render(createElement(ClipWorkspace, { initialView: '2d', poseOnly: false, initialTab: 'pose' })); });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(host.textContent).not.toContain('Loading the 3D replay');

    await open3d();
    expect(global.fetch).toHaveBeenCalledWith('/api/home/replay', { cache: 'no-store' });
    expect(host.textContent).not.toContain('Loading the 3D replay');
    expect(host.textContent).toContain('Film closer to see your 3D view');
  });

  it('shows the saved replay when the request succeeds, including a direct ?view=3d open', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: true, json: async () => ({ replay: { at: 'noon' } }) });
    await act(async () => { root.render(createElement(ClipWorkspace, { initialView: '3d', poseOnly: false, initialTab: 'pose' })); });
    await flush();
    expect(host.textContent).toContain('replay:noon');
    expect(host.textContent).not.toContain('Loading the 3D replay');
  });

  it('shows the empty state when the request throws', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new Error('offline'));
    await act(async () => { root.render(createElement(ClipWorkspace, { initialView: '2d', poseOnly: false, initialTab: 'pose' })); });
    await open3d();
    expect(host.textContent).toContain('Film closer to see your 3D view');
    expect(host.textContent).not.toContain('Loading the 3D replay');
  });
});
