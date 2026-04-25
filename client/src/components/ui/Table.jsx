import React, { useState } from 'react';
import { ChevronUp, ChevronDown, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import Spinner from './Spinner';
import { cn } from '../../lib/utils';

export default function Table({
  columns, data = [], loading = false, emptyMessage = 'No records found',
  searchable = false, searchPlaceholder = 'Search...', onSearch,
  pageSize = 20, actions,
}) {
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [query, setQuery] = useState('');

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const handleSearch = (e) => {
    setQuery(e.target.value);
    setPage(1);
    if (onSearch) onSearch(e.target.value);
  };

  let rows = [...data];
  if (!onSearch && query) {
    rows = rows.filter(r => columns.some(c => c.key && String(r[c.key] ?? '').toLowerCase().includes(query.toLowerCase())));
  }
  if (sortKey) {
    rows.sort((a, b) => {
      const av = a[sortKey] ?? '';
      const bv = b[sortKey] ?? '';
      return sortDir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
    });
  }

  const total = rows.length;
  const pages = Math.ceil(total / pageSize);
  const paged = rows.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="flex flex-col gap-3">
      {(searchable || actions) && (
        <div className="flex items-center gap-3">
          {searchable && (
            <div className="relative flex-1 max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text" value={query} onChange={handleSearch}
                placeholder={searchPlaceholder}
                className="input pl-8 py-1.5"
              />
            </div>
          )}
          {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map(col => (
                <th
                  key={col.key || col.label}
                  style={{ width: col.width }}
                  className={cn(col.sortable && 'cursor-pointer select-none hover:bg-slate-50')}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <span className="flex items-center gap-1">
                    {col.label}
                    {col.sortable && sortKey === col.key && (
                      sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={columns.length} className="py-12 text-center"><Spinner /></td></tr>
            ) : paged.length === 0 ? (
              <tr><td colSpan={columns.length} className="py-12 text-center text-slate-400 text-sm">{emptyMessage}</td></tr>
            ) : (
              paged.map((row, i) => (
                <tr key={row.id || i}>
                  {columns.map(col => (
                    <td key={col.key || col.label} className={cn(col.className)}>
                      {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>{total} records · Page {page} of {pages}</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-40 transition-colors"><ChevronLeft size={14} /></button>
            <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages} className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-40 transition-colors"><ChevronRight size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
