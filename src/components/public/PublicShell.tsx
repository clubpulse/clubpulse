import type { ReactNode } from 'react';
import { PublicNav } from './PublicNav';
import { PublicFooter } from './PublicFooter';
import './public.css';

/**
 * Wraps every public page: skip link, header, <main id="main">, footer.
 * Pages supply bands as children. `flush` removes the top padding for pages whose first band sits under the fixed header (heroes).
 * The signed-in app does not use this.
 */
export function PublicShell({ children, flush }: { children: ReactNode; flush?: boolean }) {
  return (
    <div className="pub">
      <a href="#main" className="pub-skip">Skip to main content</a>
      <PublicNav />
      <main id="main" className="pub-main" data-flush={flush ? '' : undefined}>{children}</main>
      <PublicFooter />
    </div>
  );
}
