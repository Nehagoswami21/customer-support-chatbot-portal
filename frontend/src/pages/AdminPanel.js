import React, { useState, useEffect } from 'react';
import { ticketsAPI } from '../services/api';

const STATUS_STYLES = {
  open: 'bg-rose-500/15 text-rose-300 border border-rose-400/40',
  in_progress: 'bg-amber-500/15 text-amber-300 border border-amber-400/40',
  resolved: 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40',
  closed: 'bg-slate-500/15 text-slate-300 border border-slate-400/30',
};

const SAMPLE_PREVIEW_TICKETS = [
  { id: 2048, title: 'Billing issue on annual subscription', description: 'Billing issue on annual subscription', user_name: 'Marcus Vance', status: 'open', priority: 'High', assigned: 'AI Chatbot', timeLabel: '2 mins ago', isPreview: true },
  { id: 2047, title: 'API connection timeout in staging', description: 'API connection timeout in staging', user_name: 'Aria Chen', status: 'in_progress', priority: 'Medium', assigned: 'Agent Sarah', timeLabel: '14 mins ago', isPreview: true },
  { id: 2045, title: 'Cannot reset password via email link', description: 'Cannot reset password via email link', user_name: 'Elena Rostova', status: 'open', priority: 'High', assigned: 'AI Chatbot', timeLabel: '22 mins ago', isPreview: true },
  { id: 2044, title: 'Invoice request for Q3 tax filing', description: 'Invoice request for Q3 tax filing', user_name: 'Devon Miller', status: 'resolved', priority: 'Low', assigned: 'Resolved by AI', timeLabel: '1 hour ago', isPreview: true },
];

function AdminPanel() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [drafting, setDrafting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const pageSize = 5;

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    try {
      const response = await ticketsAPI.getTickets();
      setTickets(response.data || []);
    } catch (error) {
      console.error('Failed to load tickets:', error);
    }
  };

  const loadTicketDetails = async (ticket) => {
    if (ticket.isPreview) return;
    try {
      const response = await ticketsAPI.getTicket(ticket.id);
      setSelectedTicket(response.data);
    } catch (error) {
      console.error('Failed to load ticket details:', error);
    }
  };

  const addMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedTicket) return;
    try {
      await ticketsAPI.addMessage(selectedTicket.ticket.id, newMessage);
      setNewMessage('');
      const res = await ticketsAPI.getTicket(selectedTicket.ticket.id);
      setSelectedTicket(res.data);
      loadTickets();
    } catch (error) {
      console.error('Failed to add message:', error);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!selectedTicket || updatingStatus) return;
    setUpdatingStatus(true);
    try {
      await ticketsAPI.updateStatus(selectedTicket.ticket.id, newStatus);
      const res = await ticketsAPI.getTicket(selectedTicket.ticket.id);
      setSelectedTicket(res.data);
      await loadTickets();
    } catch (error) {
      console.error('Failed to update status:', error);
    }
    setUpdatingStatus(false);
  };

  const handleSuggestReply = async () => {
    if (!selectedTicket || drafting) return;
    setDrafting(true);
    try {
      const res = await ticketsAPI.suggestReply(selectedTicket.ticket.id);
      if (res?.data?.draft) setNewMessage(res.data.draft);
    } catch (error) {
      console.error('Failed to draft AI reply:', error);
    }
    setDrafting(false);
  };

  const hasLiveTickets = tickets.length > 0;
  const displaySource = hasLiveTickets
    ? tickets.map((t) => ({
        ...t,
        priority: t.status === 'open' ? 'High' : t.status === 'in_progress' ? 'Medium' : 'Low',
        assigned: t.assigned_admin_id ? 'Agent Admin' : 'AI Chatbot',
        timeLabel: new Date(t.created_at).toLocaleDateString(),
      }))
    : SAMPLE_PREVIEW_TICKETS;

  const filteredTickets = displaySource.filter((ticket) => {
    const matchesStatus =
      filter === 'all' ||
      (filter === 'urgent' ? ticket.status === 'open' && ticket.priority === 'High' : ticket.status === filter);
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (ticket.title || '').toLowerCase().includes(q) ||
      (ticket.description || '').toLowerCase().includes(q) ||
      (ticket.user_name || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTickets = filteredTickets.slice((safePage - 1) * pageSize, safePage * pageSize);

  const stats = hasLiveTickets
    ? {
        total: tickets.length.toLocaleString(),
        open: tickets.filter((t) => t.status === 'open').length.toLocaleString(),
        in_progress: tickets.filter((t) => t.status === 'in_progress').length.toLocaleString(),
        resolved: tickets.filter((t) => t.status === 'resolved').length.toLocaleString(),
      }
    : {
        total: '1,248',
        open: '24',
        in_progress: '48',
        resolved: '1,176',
      };

  const exportCSV = () => {
    const headers = ['Ticket #', 'Description', 'User', 'Status', 'Priority', 'Assigned', 'Time'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredTickets.map((t) => [
      `#TK-${t.id}`,
      t.title || t.description,
      t.user_name,
      t.status,
      t.priority,
      t.assigned,
      t.timeLabel,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'support_tickets_export.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="spatial-admin-bg min-h-[calc(100vh-5rem)] text-slate-100 relative overflow-hidden px-4 sm:px-6 pb-10 pt-5">
      {/* Volumetric light streaks & twinkling stars */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="light-streak absolute -top-24 right-1/4 h-[520px] w-[160px] rounded-full bg-gradient-to-b from-sky-400/20 via-indigo-500/10 to-transparent blur-3xl" />
        <div className="light-streak absolute top-1/3 left-1/4 h-[440px] w-[140px] rounded-full bg-gradient-to-b from-cyan-400/15 via-blue-500/10 to-transparent blur-3xl" />
        {[
          { top: '12%', left: '15%', delay: '0s' },
          { top: '26%', left: '82%', delay: '1.2s' },
          { top: '65%', left: '22%', delay: '2.1s' },
          { top: '78%', left: '74%', delay: '0.8s' },
          { top: '44%', left: '91%', delay: '1.7s' },
        ].map((s, i) => (
          <span
            key={i}
            className="star-dot absolute h-1 w-1 rounded-full bg-sky-200 shadow-[0_0_8px_rgba(186,230,253,0.9)]"
            style={{ top: s.top, left: s.left, animationDelay: s.delay }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Admin Panel</h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Real-time ticket monitoring, AI chatbot analytics &amp; agent dispatch
            </p>
          </div>
          {!hasLiveTickets && (
            <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-[11px] font-medium text-sky-300">
              Live Analytics Preview • Create a ticket in Chat/Tickets to inspect live records
            </span>
          )}
        </div>

        {/* 4 Dimensional Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Tickets */}
          <div className="spatial-glass rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-300">Total Tickets</p>
                <p className="text-3xl font-extrabold text-white mt-1.5 tracking-tight">{stats.total}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300 shadow-[0_0_16px_rgba(56,189,248,0.3)]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                </svg>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                +12% from yesterday
              </span>
              <svg className="h-7 w-16" viewBox="0 0 64 28">
                <path d="M2 24 C14 22, 20 14, 30 16 C40 18, 48 8, 62 4" fill="none" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="62" cy="4" r="2.5" fill="#7dd3fc" />
              </svg>
            </div>
          </div>

          {/* Open Tickets */}
          <div className="spatial-glass rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-300">Open Tickets</p>
                <p className="text-3xl font-extrabold text-rose-400 mt-1.5 tracking-tight">{stats.open}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-400/35 bg-rose-500/15 text-rose-300 shadow-[0_0_16px_rgba(244,63,94,0.3)]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                </svg>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
                4 Urgent
              </span>
              <svg className="h-7 w-16" viewBox="0 0 64 28">
                <path d="M2 22 C16 20, 24 10, 34 15 C44 20, 50 10, 62 7" fill="none" stroke="#fb7185" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="34" cy="15" r="2.5" fill="#fda4af" />
              </svg>
            </div>
          </div>

          {/* In Progress */}
          <div className="spatial-glass rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-300">In Progress</p>
                <p className="text-3xl font-extrabold text-amber-300 mt-1.5 tracking-tight">{stats.in_progress}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.28)]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3a9 9 0 109 9" />
                </svg>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                12 assigned to AI Bot
              </span>
              <svg className="h-7 w-16" viewBox="0 0 64 28">
                <path d="M2 23 C14 21, 22 14, 34 17 C44 19, 52 9, 62 6" fill="none" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Resolved */}
          <div className="spatial-glass rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-300">Resolved</p>
                <p className="text-3xl font-extrabold text-emerald-400 mt-1.5 tracking-tight">{stats.resolved}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 shadow-[0_0_16px_rgba(52,211,153,0.3)]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                94.2% CSAT score
              </span>
              <svg className="h-7 w-16" viewBox="0 0 64 28">
                <path d="M2 24 C16 20, 26 12, 36 14 C46 16, 54 6, 62 4" fill="none" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>

        {/* Balanced Two-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 65% Area: All Tickets Table */}
          <div className="lg:col-span-8 spatial-glass rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-white">All Tickets</h2>
              <button
                type="button"
                onClick={exportCSV}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Export Data
              </button>
            </div>

            {/* Search & Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search tickets, users, issues..."
                className="flex-1 min-w-[200px] rounded-xl border border-white/15 bg-slate-900/60 px-3.5 py-2 text-xs text-white placeholder-slate-400 outline-none focus:border-sky-400/60"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'All Status' },
                  { id: 'urgent', label: 'Urgent' },
                  { id: 'in_progress', label: 'In Progress' },
                  { id: 'resolved', label: 'Resolved' },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => { setFilter(pill.id); setPage(1); }}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                      filter === pill.id
                        ? 'bg-sky-500/25 text-white border border-sky-400/40'
                        : 'text-slate-300 border border-white/10 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tickets Table */}
            {pagedTickets.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-slate-900/40 py-14 text-center">
                <p className="text-sm font-medium text-slate-300">No tickets match your filter</p>
                <p className="text-xs text-slate-500 mt-1">Try clearing your search or switching status filters.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-slate-400">
                    <tr>
                      <th className="py-2.5 pr-3 font-medium">Ticket #</th>
                      <th className="py-2.5 px-3 font-medium">Description</th>
                      <th className="py-2.5 px-3 font-medium">User</th>
                      <th className="py-2.5 px-3 font-medium">Status</th>
                      <th className="py-2.5 px-3 font-medium">Priority</th>
                      <th className="py-2.5 px-3 font-medium">Assigned</th>
                      <th className="py-2.5 pl-3 text-right font-medium">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {pagedTickets.map((ticket) => (
                      <tr
                        key={ticket.id}
                        onClick={() => loadTicketDetails(ticket)}
                        className={`transition ${ticket.isPreview ? 'cursor-default' : 'cursor-pointer hover:bg-white/5'}`}
                      >
                        <td className="py-3 pr-3 font-mono font-semibold text-slate-300 whitespace-nowrap">
                          #TK-{ticket.id}
                        </td>
                        <td className="py-3 px-3 text-white font-medium max-w-[200px] truncate">
                          {ticket.title || ticket.description}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 text-[10px] font-bold text-white">
                              {(ticket.user_name || 'U').slice(0, 2).toUpperCase()}
                            </span>
                            <span className="text-slate-200">{ticket.user_name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${STATUS_STYLES[ticket.status] || STATUS_STYLES.closed}`}>
                            {ticket.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-300 whitespace-nowrap">{ticket.priority}</td>
                        <td className="py-3 px-3 text-slate-300 whitespace-nowrap">{ticket.assigned}</td>
                        <td className="py-3 pl-3 text-right text-slate-400 whitespace-nowrap">{ticket.timeLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Footer */}
            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs text-slate-400">
              <span>
                Showing {pagedTickets.length} of {filteredTickets.length} tickets
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="h-7 w-7 rounded-lg border border-white/15 bg-white/5 text-slate-300 disabled:opacity-40"
                >
                  &lt;
                </button>
                <span className="h-7 min-w-[28px] px-2 flex items-center justify-center rounded-lg border border-sky-400/40 bg-sky-500/20 text-white font-semibold">
                  {safePage}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="h-7 w-7 rounded-lg border border-white/15 bg-white/5 text-slate-300 disabled:opacity-40"
                >
                  &gt;
                </button>
              </div>
            </div>
          </div>

          {/* Right 35% Area: AI Assistant & System Health */}
          <div className="lg:col-span-4 spatial-glass rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-white">AI Assistant &amp; System Health</h2>

            {/* Chatbot Activity Card */}
            <div className="spatial-glass-soft rounded-2xl p-4 flex items-center gap-4">
              <div className="ai-wave-orb relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-sky-300/45 bg-gradient-to-br from-sky-400/25 via-indigo-500/25 to-slate-900/60 overflow-hidden">
                <svg className="ai-wave-line w-20 h-10" viewBox="0 0 80 40">
                  <path d="M0 20 Q 15 6, 30 20 T 60 20 T 80 20" fill="none" stroke="#7dd3fc" strokeWidth="2.2" />
                  <path d="M0 20 Q 15 34, 30 20 T 60 20 T 80 20" fill="none" stroke="#818cf8" strokeWidth="1.8" opacity="0.85" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-300 font-medium">AI Bot:</p>
                <p className="text-sm font-bold text-white truncate">Active &amp; Resolving 78%</p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-sky-400 to-indigo-500" />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Live chat volume</span>
                  <svg className="h-4 w-14" viewBox="0 0 56 16">
                    <path d="M2 13 L14 9 L24 11 L36 5 L46 7 L54 2" fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Real-time Resolution Rate */}
            <div className="spatial-glass-soft rounded-2xl p-4 space-y-3">
              <p className="text-xs font-semibold text-slate-200">Real-time Resolution Rate</p>
              <div className="flex items-center gap-4">
                <div className="relative h-20 w-20 shrink-0">
                  <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                    <defs>
                      <linearGradient id="resRing" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#6366f1" />
                      </linearGradient>
                    </defs>
                    <circle cx="40" cy="40" r="30" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
                    <circle
                      cx="40"
                      cy="40"
                      r="30"
                      fill="none"
                      stroke="url(#resRing)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray="188.5"
                      strokeDashoffset="30.2"
                    />
                  </svg>
                </div>
                <div className="space-y-1">
                  <p className="text-2xl font-extrabold text-sky-300 leading-none">84%</p>
                  <p className="text-xs text-slate-300">AI resolution</p>
                  <p className="text-xs font-semibold text-amber-300 pt-1">
                    16% <span className="font-normal text-slate-400">Handover to Human</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Ticket Inspector Modal (when clicking a real DB ticket) */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
          <div className="spatial-glass w-full max-w-2xl rounded-2xl p-6 space-y-4 text-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  #{selectedTicket.ticket.id} {selectedTicket.ticket.title}
                </h3>
                <p className="text-xs text-slate-400">Customer: {selectedTicket.ticket.user_name}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={selectedTicket.ticket.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  disabled={updatingStatus}
                  className="rounded-xl border border-white/15 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white outline-none"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
                <button
                  onClick={() => setSelectedTicket(null)}
                  className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto space-y-3">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-sm">
                <p className="text-xs text-slate-400 mb-1">Original Issue</p>
                <p className="text-slate-100">{selectedTicket.ticket.description}</p>
              </div>
              {selectedTicket.messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-3 text-sm border ${
                    m.is_admin_reply ? 'bg-sky-500/15 border-sky-400/30' : 'bg-white/5 border-white/10'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-300 mb-1">
                    {m.is_admin_reply ? 'Admin' : 'Customer'}: {m.user_name}
                  </p>
                  <p className="text-white">{m.message}</p>
                </div>
              ))}
            </div>

            <form onSubmit={addMessage} className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">Admin Reply</span>
                <button
                  type="button"
                  onClick={handleSuggestReply}
                  disabled={drafting}
                  className="rounded-xl border border-sky-400/40 bg-sky-500/20 px-3 py-1 text-xs font-semibold text-sky-200 hover:bg-sky-500/30 disabled:opacity-50"
                >
                  {drafting ? 'Drafting...' : '✨ AI Draft Reply'}
                </button>
              </div>
              <textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                rows={3}
                placeholder="Type your response to the customer..."
                className="w-full rounded-xl border border-white/15 bg-slate-900/70 p-3 text-sm text-white placeholder-slate-400 outline-none focus:border-sky-400/60"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-5 py-2 text-xs font-semibold text-white disabled:opacity-40"
                >
                  Send Reply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPanel;
