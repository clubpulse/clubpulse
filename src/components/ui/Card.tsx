import type { HTMLAttributes, ReactNode } from 'react';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
};

export function Card({ title, description, action, className = '', children, ...props }: CardProps) {
  return (
    <div className={`rounded-[16px] border border-white/[0.12] bg-[#121A36] p-5 ${className}`} {...props}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-white/75">{title}</h2>}
            {description && <p className="mt-1 text-xs text-white/70">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}
