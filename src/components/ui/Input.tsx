'use client';

import { useId, type InputHTMLAttributes } from 'react';

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export function Input({ label, error, className = '', id, ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-white/85">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={`w-full min-h-[44px] rounded-[4px] border bg-[#101211] px-3.5 py-2 text-white placeholder-white/50 outline-none focus:ring-2 ${
          error
            ? 'border-red-700 focus:border-red-600 focus:ring-red-600'
            : 'border-white/45 focus:border-[#C6FF1A] focus:ring-[#C6FF1A]/40'
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
