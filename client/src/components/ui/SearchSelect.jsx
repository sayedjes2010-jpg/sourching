import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * SearchSelect — inline searchable combobox.
 * Clicking opens a dropdown; typing instantly filters options.
 * No separate search field — the trigger itself is the search input when open.
 *
 * Props:
 *   options: { value, label }[]
 *   value: string  (selected value)
 *   onChange: (e: { target: { value } }) => void  — same API as <select>
 *   placeholder: string
 *   label: string
 *   required?: boolean
 *   error?: string
 *   hint?: string
 *   clearable?: boolean
 *   className?: string
 */
export default function SearchSelect({
  options = [],
  value,
  onChange,
  placeholder = 'Select...',
  label,
  required,
  error,
  hint,
  clearable = true,
  className,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (!containerRef.current?.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selected = options.find(o => String(o.value) === String(value));

  const filtered = query.trim()
    ? options.filter(o => o.label.toLowerCase().includes(query.toLowerCase()))
    : options;

  const handleOpen = () => {
    setOpen(true);
    setQuery('');
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const handleSelect = (opt) => {
    onChange({ target: { value: opt.value } });
    setOpen(false);
    setQuery('');
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange({ target: { value: '' } });
  };

  return (
    <div className="form-group relative" ref={containerRef}>
      {label && (
        <label className="label">
          {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}

      {/* Trigger */}
      <div
        className={cn(
          'input cursor-pointer flex items-center gap-2 pr-10',
          open && 'border-primary-500 ring-2 ring-primary-500/25',
          error && 'border-red-400 focus:border-red-500',
          className
        )}
        onClick={!open ? handleOpen : undefined}
      >
        {open ? (
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') { setOpen(false); setQuery(''); }
              if (e.key === 'Enter' && filtered.length === 1) handleSelect(filtered[0]);
            }}
            placeholder="Type to search..."
            className="flex-1 outline-none bg-transparent text-slate-900 font-medium placeholder:text-slate-400 placeholder:font-normal"
          />
        ) : (
          <span className={cn('flex-1 truncate', selected ? 'text-slate-900 font-medium' : 'text-slate-400 font-normal')}>
            {selected ? selected.label : placeholder}
          </span>
        )}

        <div className="absolute right-3 flex items-center gap-1 pointer-events-none">
          {clearable && value && !open && (
            <button
              type="button"
              className="pointer-events-auto text-slate-400 hover:text-slate-700 p-0.5 rounded"
              onClick={handleClear}
            >
              <X size={13} />
            </button>
          )}
          <ChevronDown
            size={16}
            className={cn('text-slate-500 transition-transform duration-150', open && 'rotate-180')}
          />
        </div>
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border-2 border-slate-300 rounded-xl shadow-xl overflow-hidden animate-fade-in"
          style={{ maxHeight: 260 }}>
          <div className="overflow-y-auto" style={{ maxHeight: 260 }}>
            {filtered.length === 0 ? (
              <p className="px-4 py-3 text-base text-slate-500 text-center">No results</p>
            ) : (
              filtered.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelect(opt)}
                  className={cn(
                    'w-full flex items-center px-4 py-3 text-base text-left transition-colors',
                    String(opt.value) === String(value)
                      ? 'bg-primary-50 text-primary-700 font-bold'
                      : 'text-slate-800 font-medium hover:bg-slate-50'
                  )}
                >
                  {opt.label}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-500 font-medium mt-1">{error}</p>}
      {hint && !error && <p className="text-sm text-slate-500 mt-1">{hint}</p>}
    </div>
  );
}
