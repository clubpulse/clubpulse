import Link from 'next/link';
import type { ReactNode } from 'react';

export const Arrow = () => <b aria-hidden="true">{'\u2197'}</b>;

export function Cta({ title, text, href = '/auth/sign-up', label = 'Start free' }: { title: string; text: string; href?: string; label?: string }) {
  return (
    <div className="fx-cta" data-a-o="">
      <div><h2 className="fx-h2" data-a-h="">{title}</h2><p className="fx-lede" style={{ marginTop: 24 }}>{text}</p></div>
      <div><Link className="fx-btn" href={href}>{label}<Arrow /></Link></div>
    </div>
  );
}

export function Roles({ items }: { items: Array<[string, string, string]> }) {
  return (
    <nav className="fx-roles" aria-label="Who it is for">
      {items.map(([name, href, text]) => (
        <Link key={name} href={href}><b>{name}</b><span className="fx-body" style={{ display: 'block' }}>{text}</span></Link>
      ))}
    </nav>
  );
}

export const Eyebrow = ({ children }: { children: ReactNode }) => <p className="fx-eyebrow"><i />{children}</p>;
