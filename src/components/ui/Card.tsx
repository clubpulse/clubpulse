import type { HTMLAttributes, ReactNode } from 'react';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
};

export function Card({ title, description, action, className = '', children, ...props }: CardProps) {
  return (
    <div className={`v8-surface border-t-2 border-t-white/25 bg-[#101211] p-5 ${className}`} {...props}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-[13px] font-bold uppercase tracking-[0.12em] text-white/75">{title}</h2>}
            {description && <p className="mt-1 text-xs text-white/70">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}
