import React, { forwardRef } from 'react';
import { cn } from '../../lib/utils';

const Input = forwardRef(({ label, error, hint, className, required, prefix, suffix, ...props }, ref) => (
  <div className="form-group">
    {label && (
      <label className="label">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
    )}
    <div className="relative flex items-center">
      {prefix && (
        <span className="absolute left-3.5 text-slate-600 text-base font-semibold select-none">{prefix}</span>
      )}
      <input
        ref={ref}
        className={cn(
          'input',
          prefix && 'pl-9',
          suffix && 'pr-10',
          error && 'border-red-400 focus:border-red-500 focus:ring-red-500/20',
          className
        )}
        {...props}
      />
      {suffix && (
        <span className="absolute right-3.5 text-slate-600 text-base font-semibold select-none">{suffix}</span>
      )}
    </div>
    {error && <p className="text-sm text-red-500 font-medium mt-1">{error}</p>}
    {hint && !error && <p className="text-sm text-slate-500 mt-1">{hint}</p>}
  </div>
));
Input.displayName = 'Input';
export default Input;

export const Textarea = forwardRef(({ label, error, hint, className, required, rows = 3, ...props }, ref) => (
  <div className="form-group">
    {label && (
      <label className="label">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
    )}
    <textarea
      ref={ref}
      rows={rows}
      className={cn('input resize-none', error && 'border-red-400', className)}
      {...props}
    />
    {error && <p className="text-sm text-red-500 font-medium mt-1">{error}</p>}
    {hint && !error && <p className="text-sm text-slate-500 mt-1">{hint}</p>}
  </div>
));
Textarea.displayName = 'Textarea';

// Native select — kept for inline table cells where SearchSelect is too heavy.
// For all main forms, use SearchSelect instead.
export const Select = forwardRef(({ label, error, hint, className, required, children, ...props }, ref) => (
  <div className="form-group">
    {label && (
      <label className="label">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
    )}
    <select
      ref={ref}
      className={cn('input bg-white appearance-none cursor-pointer', error && 'border-red-400', className)}
      {...props}
    >
      {children}
    </select>
    {error && <p className="text-sm text-red-500 font-medium mt-1">{error}</p>}
    {hint && !error && <p className="text-sm text-slate-500 mt-1">{hint}</p>}
  </div>
));
Select.displayName = 'Select';
