import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';

export function AuthShell({ title, subtitle, children, footer }: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div style={{
      minHeight: '100vh',
      background: '#0A1024',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px',
      fontFamily: "'Inter', sans-serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Inter:wght@300;400;500;600&display=swap');
        .auth-card { width: 100%; max-width: 400px; }
        .auth-title {
          font-family: 'Bricolage Grotesque', sans-serif; font-weight: 700;
          font-size: 22px; color: #fff; margin: 0;
        }
        .auth-subtitle { font-size: 14px; color: rgba(255,255,255,0.45); margin: 6px 0 0; }
        .auth-box {
          background: var(--surface-1, #111936);
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 16px; padding: 28px;
        }
        .auth-footer { font-size: 13px; color: rgba(255,255,255,0.35); text-align: center; margin-top: 20px; }
        .auth-footer a { color: #C6FF1A; text-decoration: none; }
        .auth-footer a:hover { text-decoration: underline; }
      `}</style>
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', textDecoration: 'none', marginBottom: '20px' }}>
            <BrandLogo variant="horizontal" height={40} />
          </Link>
          <h1 className="auth-title">{title}</h1>
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
        </div>
        <div className="auth-box">{children}</div>
        {footer && <div className="auth-footer">{footer}</div>}
      </div>
    </div>
  );
}
