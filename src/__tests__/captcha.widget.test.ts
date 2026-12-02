/**
 * @jest-environment jsdom
 */
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';

process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'test-site-key';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type TurnstileFake = {
  render: jest.Mock;
  reset: jest.Mock;
  remove: jest.Mock;
};

type UseCaptcha = typeof import('@/components/auth/Captcha').useCaptcha;

function installTurnstile(): TurnstileFake {
  let n = 0;
  const fake: TurnstileFake = {
    render: jest.fn(() => `widget-${++n}`),
    reset: jest.fn(),
    remove: jest.fn(),
  };
  window.turnstile = fake;
  return fake;
}

describe('useCaptcha widget', () => {
  let root: Root;
  let host: HTMLDivElement;
  let useCaptcha: UseCaptcha;

  beforeAll(async () => {
    ({ useCaptcha } = await import('@/components/auth/Captcha'));
  });

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    document.head.innerHTML = '';
    delete window.turnstile;
  });

  it('mounts when the container appears later, and again after it is detached', async () => {
    const turnstile = installTurnstile();

    function Harness() {
      const [show, setShow] = useState(false);
      const captcha = useCaptcha();
      return createElement(
        'div',
        null,
        createElement('button', { type: 'button', onClick: () => setShow((v) => !v) }, 'toggle'),
        show ? captcha.widget : null,
      );
    }

    await act(async () => { root.render(createElement(Harness)); });
    expect(turnstile.render).not.toHaveBeenCalled();

    const button = host.querySelector('button');
    expect(button).not.toBeNull();
    await act(async () => { button!.click(); });
    expect(turnstile.render).toHaveBeenCalledTimes(1);
    expect(turnstile.render.mock.calls[0][0]).toBeInstanceOf(HTMLDivElement);
    expect(turnstile.render.mock.calls[0][1].sitekey).toBe('test-site-key');

    await act(async () => { button!.click(); });
    expect(turnstile.remove).toHaveBeenCalledTimes(1);
    expect(turnstile.remove).toHaveBeenCalledWith('widget-1');

    await act(async () => { button!.click(); });
    expect(turnstile.render).toHaveBeenCalledTimes(2);
    expect(turnstile.render.mock.calls[1][0]).toBeInstanceOf(HTMLDivElement);
  });

  it('mounts once when the container is already on the page', async () => {
    const turnstile = installTurnstile();

    function Always() {
      const captcha = useCaptcha();
      return createElement('div', null, captcha.widget);
    }

    await act(async () => { root.render(createElement(Always)); });
    expect(turnstile.render).toHaveBeenCalledTimes(1);
    expect(host.querySelector('div.flex')).not.toBeNull();
  });
});
