import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Package, Truck, Users2, Tag, Key, Globe,
  ChevronDown, Building2, Award, Store, ShoppingCart, PanelLeftClose, PanelLeftOpen, Shield,
  UserSearch, Container, Layers, BookUser
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../lib/utils';

const NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/' },
  { label: 'Products', icon: Package, to: '/products' },
  { label: 'Suppliers', icon: Truck, to: '/suppliers' },
  { label: 'Sourcing Agents', icon: UserSearch, to: '/sourcing-agents' },
  { label: 'Competitors', icon: ShoppingCart, to: '/competitors' },
  { label: 'Logistics', icon: Container, to: '/logistics' },
  { label: 'Directory', icon: BookUser, to: '/directory' },
  { label: 'Attributes', icon: Layers, to: '/attributes' },
  {
    label: 'Reference Data', icon: Tag, children: [
      { label: 'Categories', icon: Building2, to: '/categories' },
      { label: 'Brands', icon: Award, to: '/brands' },
      { label: 'Tags', icon: Tag, to: '/tags' },
      { label: 'Keywords', icon: Key, to: '/keywords' },
      { label: 'Platforms', icon: Store, to: '/platforms' },
    ]
  },
];

export default function Sidebar({ collapsed, onToggle }) {
  const { isAdmin } = useAuth();
  const location = useLocation();
  const [refOpen, setRefOpen] = useState(() => {
    const refPaths = ['/categories', '/brands', '/tags', '/keywords', '/platforms'];
    return refPaths.some(p => location.pathname.startsWith(p));
  });

  const navItems = isAdmin ? [...NAV, { label: 'Users', icon: Shield, to: '/users' }] : NAV;

  return (
    <aside
      className={cn(
        'flex flex-col h-full bg-slate-900 transition-all duration-200 flex-shrink-0',
        collapsed ? 'w-14' : 'w-56'
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center gap-2.5 px-4 h-14 border-b border-slate-800 flex-shrink-0', collapsed && 'justify-center px-2')}>
        <div className="w-7 h-7 rounded-lg bg-primary-600 flex items-center justify-center flex-shrink-0">
          <Package size={14} className="text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-xs font-bold text-white tracking-wide leading-none">PSM</p>
            <p className="text-[10px] text-slate-400 leading-none mt-0.5">Sourcing Manager</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {navItems.map((item) => {
          if (item.children) {
            const anyActive = item.children.some(c => location.pathname.startsWith(c.to));
            return (
              <div key={item.label}>
                <button
                  onClick={() => !collapsed && setRefOpen(v => !v)}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors',
                    anyActive ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <item.icon size={16} className="flex-shrink-0" />
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left">{item.label}</span>
                      <ChevronDown size={12} className={cn('transition-transform', refOpen && 'rotate-180')} />
                    </>
                  )}
                </button>
                {!collapsed && refOpen && (
                  <div className="ml-5 mt-0.5 space-y-0.5 border-l border-slate-700 pl-2.5">
                    {item.children.map(child => (
                      <NavLink
                        key={child.to} to={child.to}
                        className={({ isActive }) => cn(
                          'flex items-center gap-2 px-2 py-1.5 rounded-md text-xs transition-colors',
                          isActive ? 'text-white font-medium' : 'text-slate-400 hover:text-slate-200'
                        )}
                      >
                        <child.icon size={13} className="flex-shrink-0" />
                        {child.label}
                      </NavLink>
                    ))}
                  </div>
                )}
                {collapsed && refOpen && (
                  <div className="mt-0.5 space-y-0.5">
                    {item.children.map(child => (
                      <NavLink
                        key={child.to} to={child.to}
                        title={child.label}
                        className={({ isActive }) => cn(
                          'flex items-center justify-center w-10 h-8 mx-auto rounded-lg text-xs transition-colors',
                          isActive ? 'text-white bg-slate-700' : 'text-slate-500 hover:text-white hover:bg-slate-800'
                        )}
                      >
                        <child.icon size={13} />
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <NavLink
              key={item.to} to={item.to}
              end={item.to === '/'}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) => cn(
                'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors',
                collapsed && 'justify-center px-2',
                isActive ? 'text-white bg-slate-700' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              )}
            >
              <item.icon size={16} className="flex-shrink-0" />
              {!collapsed && item.label}
            </NavLink>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <div className="px-2 py-3 border-t border-slate-800">
        <button
          onClick={onToggle}
          className={cn('flex items-center gap-2.5 px-2.5 py-2 w-full rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors text-xs', collapsed && 'justify-center px-2')}
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <><PanelLeftClose size={16} /><span>Collapse</span></>}
        </button>
      </div>
    </aside>
  );
}
