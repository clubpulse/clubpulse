'use client';

// Instant "I pressed it" feedback. The pressed link shows as active at once; it is dropped as soon as the page
// changes, so a link that does not go anywhere never stays lit.

import { useState } from 'react';

export function usePressed(pathname: string) {
  const [pressed, setPressed] = useState<{ href: string; from: string } | null>(null);
  const href = pressed && pressed.from === pathname ? pressed.href : null;
  return { pressedHref: href, press: (target: string) => setPressed({ href: target, from: pathname }) };
}
