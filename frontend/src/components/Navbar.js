import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;
  const displayName =
    user?.full_name ||
    (user?.role === 'admin' ? 'System Administrator' : user?.email || 'Support User');
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'SP';

  const pillClass = (active) =>
    `px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
      active
        ? 'bg-gradient-to-r from-sky-400/25 to-indigo-500/25 text-white border border-sky-300/40 shadow-[0_4px_18px_-2px_rgba(56,189,248,0.55)]'
        : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/10'
    }`;

  return (
    <div className="bg-[#090d16] pt-4 px-4 sm:px-6 relative z-30">
      <nav className="max-w-7xl mx-auto spatial-glass rounded-2xl px-4 sm:px-5 h-16 flex items-center justify-between gap-3">
        <Link to="/chat" className="flex items-center gap-2.5 shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 text-xs font-extrabold text-white shadow-[0_0_18px_rgba(56,189,248,0.65)] border border-white/30">
            AI
          </span>
          <span className="text-base font-bold tracking-tight text-white">Support Portal</span>
          <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]" />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1 sm:gap-1.5 mr-1 sm:mr-2">
            <Link to="/chat" className={pillClass(isActive('/chat'))}>
              Chat
            </Link>
            <Link to="/tickets" className={pillClass(isActive('/tickets'))}>
              Tickets
            </Link>
            {user?.role === 'admin' && (
              <Link to="/admin" className={pillClass(isActive('/admin'))}>
                Admin
              </Link>
            )}
          </div>

          <div className="hidden md:flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 text-[10px] font-bold text-white">
              {initials}
            </span>
            <span className="max-w-[160px] truncate">{displayName}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
          </div>

          <button
            type="button"
            title="Notifications"
            className="relative hidden sm:flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 hover:text-white transition"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
            <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-rose-500" />
          </button>

          <button
            onClick={logout}
            className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-rose-500/20 hover:border-rose-400/40 hover:text-white"
          >
            Logout
          </button>
        </div>
      </nav>
    </div>
  );
}

export default Navbar;
