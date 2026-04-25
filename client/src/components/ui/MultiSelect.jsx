import React, { useState, useRef, useEffect } from 'react';
import { X, ChevronDown, Plus, Search } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * MultiSelect — searchable, chip-based multi-select with create-on-the-fly support.
 * Props:
 *   options: { value, label, color? }[]
 *   value: string[] (selected values)
 *   onChange: (values: string[]) => void
 *   placeholder: string
 *   label: string
 *   onCreate?: (inputValue: string) => Promise<{ value, label }>  — if provided, shows "Create" option
 *   required?: boolean
 *   error?: string
 */
export default function MultiSelect({
  options = [], value = [], onChange, placeholder = 'Select...', label, onCreate, required, error,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => { if (!containerRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const selected = options.filter(o => value.includes(o.value));
  const filtered = options.filter(o => !value.includes(o.value) && o.label.toLowerCase().includes(query.toLowerCase()));
  const showCreate = onCreate && query.trim() && !filtered.find(o => o.label.toLowerCase() === query.toLowerCase());

  const toggle = (val) => onChange(value.includes(val) ? value.filter(v => v !== val) : [...value, val]);
  const remove = (val, e) => { e.stopPropagation(); onChange(value.filter(v => v !== val)); };

  const handleCreate = async () => {
    if (!onCreate || !query.trim()) return;
    setCreating(true);
    try {
      const newOption = await onCreate(query.trim());
      if (newOption) { onChange([...value, newOption.value]); setQuery(''); }
    } finally { setCreating(false); }
  };

  return (
    <div className="form-group relative" ref={containerRef}>
      {label && <label className="label">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>}
      <div
        className={cn(
          'min-h-[38px] w-full px-2.5 py-1.5 bg-white border rounded-lg cursor-text flex flex-wrap gap-1.5 items-center transition-colors',
          open ? 'border-primary-400 ring-2 ring-primary-500/20' : 'border-slate-200 hover:border-slate-300',
          error && 'border-red-300'
        )}
        onClick={() => { setOpen(true); inputRef.current?.focus(); }}
      >
        {selected.map(opt => (
          <span
            key={opt.value}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-primary-50 text-primary-700 border border-primary-200"
            style={opt.color ? { backgroundColor: opt.color + '20', color: opt.color, borderColor: opt.color + '50' } : undefined}
          >
            {opt.label}
            <button type="button" onClick={(e) => remove(opt.value, e)} className="hover:opacity-70">
              <X size={10} />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder={selected.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[80px] outline-none text-sm text-slate-700 placeholder:text-slate-400 bg-transparent"
        />
        <ChevronDown size={14} className={cn('text-slate-400 ml-auto flex-shrink-0 transition-transform', open && 'rotate-180')} />
      </div>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden max-h-52 overflow-y-auto animate-fade-in" style={{ minWidth: 200 }}>
          {filtered.length === 0 && !showCreate && (
            <p className="px-3 py-2.5 text-sm text-slate-400">No options found</p>
          )}
          {filtered.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { toggle(opt.value); setQuery(''); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left"
            >
              {opt.color && <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: opt.color }} />}
              {opt.label}
            </button>
          ))}
          {showCreate && (
            <button
              type="button"
              disabled={creating}
              onClick={handleCreate}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-primary-600 hover:bg-primary-50 transition-colors font-medium border-t border-slate-100"
            >
              <Plus size={14} /> Create "{query}"
            </button>
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}
