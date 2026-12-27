/**
 * @jest-environment jsdom
 */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ParentFixtureCard } from '@/components/parent/ParentFixtureCard';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('parent fixture card', () => {
  let root: Root;
  let host: HTMLDivElement;
  const fetchMock = jest.fn();

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    host.remove();
  });

  const fixture = { id: 'f1', match_date: '2099-06-01', opponent: 'Town', venue: 'Home', checkedIn: false, transport: false };

  it('checks in and confirms matchday support through the parent fixtures API', async () => {
    await act(async () => { root.render(createElement(ParentFixtureCard, { fixture })); });
    expect(host.textContent).toContain('Check in');
    expect(host.textContent).toContain('Confirm matchday support');
    expect(host.textContent).toContain('v Town');

    const checkIn = [...host.querySelectorAll('button')].find((b) => b.textContent?.includes('Check in'))!;
    await act(async () => { checkIn.click(); });
    expect(fetchMock).toHaveBeenCalledWith('/api/parent/fixtures', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ fixtureId: 'f1', kind: 'checkin' }),
    }));
    expect(host.textContent).toContain('Checked in');

    const support = [...host.querySelectorAll('button')].find((b) => b.textContent?.includes('Confirm matchday support'))!;
    await act(async () => { support.click(); });
    expect(fetchMock).toHaveBeenCalledWith('/api/parent/fixtures', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ fixtureId: 'f1', kind: 'transport' }),
    }));
    expect(host.textContent).toContain('Matchday support confirmed');
  });
});
