/**
 * @jest-environment jsdom
 */
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: jest.fn() }) }));

import { CoachIqAssign, CoachPlanBuilder, type BuilderPlayer, type BuilderSquad } from '@/components/academy/CoachPlanTools';

const ava: BuilderPlayer = { id: 'p1', name: 'Ava Player' };
const ben: BuilderPlayer = { id: 'p2', name: 'Ben Player' };
const firsts: BuilderSquad = { id: 's1', name: 'Firsts', playerIds: ['p1'] };
const seconds: BuilderSquad = { id: 's2', name: 'Seconds', playerIds: ['p2'] };

function Harness({ startPlayers, startSquads }: { startPlayers: BuilderPlayer[]; startSquads: BuilderSquad[] }) {
  const [players, setPlayers] = useState(startPlayers);
  const [squads, setSquads] = useState(startSquads);
  return createElement('div', null,
    createElement('button', { type: 'button', 'data-add-players': true, onClick: () => { setPlayers([ava, ben]); setSquads([firsts]); } }, 'Add players'),
    createElement('button', { type: 'button', 'data-drop-ava': true, onClick: () => setPlayers([ben]) }, 'Drop Ava'),
    createElement('button', { type: 'button', 'data-drop-firsts': true, onClick: () => setSquads([seconds]) }, 'Drop Firsts'),
    createElement(CoachPlanBuilder, { players, squads }),
    createElement(CoachIqAssign, { players }),
  );
}

describe('coach tools keep the selected player in step with the list', () => {
  let root: Root;
  let host: HTMLDivElement;
  const fetchMock = jest.fn();

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ plan: { summary: 'Week', days: [] }, fromAi: false, players: 1 }) });
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  async function render(startPlayers: BuilderPlayer[], startSquads: BuilderSquad[] = []) {
    await act(async () => { root.render(createElement(Harness, { startPlayers, startSquads })); });
  }

  function click(sel: string) {
    const el = host.querySelector(sel) as HTMLButtonElement | null;
    if (!el) throw new Error(`missing ${sel}`);
    act(() => { el.click(); });
  }

  function button(text: string) {
    const el = [...host.querySelectorAll('button')].find((b) => b.textContent === text || b.textContent?.includes(text));
    if (!el) throw new Error(`missing button ${text}`);
    return el as HTMLButtonElement;
  }

  function posted() {
    const body = fetchMock.mock.calls.at(-1)?.[1]?.body;
    return body ? JSON.parse(String(body)) as Record<string, unknown> : null;
  }

  async function fillFocus() {
    const focus = [...host.querySelectorAll('input')].find((i) => i.placeholder === 'For example, playing spin') as HTMLInputElement;
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    await act(async () => {
      setValue?.call(focus, 'Playing spin');
      focus.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  it('enables Set this bite and Build after players appear on a desk that started empty', async () => {
    await render([]);
    click('[data-add-players]');
    act(() => { button('Set a Cricket IQ bite').click(); });
    const setBite = button('Set this bite');
    expect(setBite.disabled).toBe(false);
    await act(async () => { setBite.click(); });
    expect(posted()).toMatchObject({ action: 'assign', playerId: 'p1' });

    act(() => { button('AI Coach Plan Builder').click(); });
    await fillFocus();
    const build = button('Build AI coach plan');
    expect(build.disabled).toBe(false);
    await act(async () => { build.click(); });
    expect(posted()).toMatchObject({ action: 'build_plan', playerId: 'p1' });

    act(() => { button('Squad').click(); });
    expect(button('Build AI coach plan').disabled).toBe(false);
    await act(async () => { button('Build AI coach plan').click(); });
    expect(posted()).toMatchObject({ action: 'build_plan', squadId: 's1' });
  });

  it('picks a remaining player or squad when the stored id disappears', async () => {
    await render([ava, ben], [firsts, seconds]);
    act(() => { button('Set a Cricket IQ bite').click(); });
    const iqSelect = [...host.querySelectorAll('label')].find((l) => l.textContent?.startsWith('Player') && !l.closest('[data-coach-plan-builder]'))?.querySelector('select') as HTMLSelectElement;
    await act(async () => {
      iqSelect.value = 'p1';
      iqSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    click('[data-drop-ava]');
    await act(async () => { button('Set this bite').click(); });
    expect(posted()).toMatchObject({ action: 'assign', playerId: 'p2' });

    act(() => { button('AI Coach Plan Builder').click(); });
    await fillFocus();
    click('[data-drop-ava]');
    await act(async () => { button('Build AI coach plan').click(); });
    expect(posted()).toMatchObject({ action: 'build_plan', playerId: 'p2' });

    act(() => { button('Squad').click(); });
    click('[data-drop-firsts]');
    await act(async () => { button('Build AI coach plan').click(); });
    expect(posted()).toMatchObject({ action: 'build_plan', squadId: 's2' });
  });
});
