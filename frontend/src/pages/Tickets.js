import React, { useState, useEffect, useRef } from 'react';
import { ticketsAPI } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import SpatialBackdrop from '../components/SpatialBackdrop';

const STATUS_BADGES = {
  open: 'bg-rose-500/15 text-rose-300 border border-rose-400/40',
  in_progress: 'bg-amber-500/15 text-amber-300 border border-amber-400/40',
  resolved: 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40',
  closed: 'bg-slate-500/15 text-slate-300 border border-slate-400/30',
};

const FILTER_META = [
  { key: 'all', label: 'All', badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/35' },
  { key: 'open', label: 'Open', badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-400/35' },
  { key: 'in_progress', label: 'In Progress', badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/35' },
  { key: 'resolved', label: 'Resolved', badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35' },
];

const getPriorityMeta = (ticket) => {
  if (ticket?.priority) {
    const p = ticket.priority.toLowerCase();
    if (p === 'high' || p === 'urgent') return { label: 'High', cls: 'text-rose-300 bg-rose-500/10 border-rose-400/30' };
    if (p === 'medium') return { label: 'Medium', cls: 'text-amber-300 bg-amber-500/10 border-amber-400/30' };
    return { label: 'Low', cls: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/30' };
  }
  if (ticket?.status === 'open') return { label: 'High', cls: 'text-rose-300 bg-rose-500/10 border-rose-400/30' };
  if (ticket?.status === 'in_progress') return { label: 'Medium', cls: 'text-amber-300 bg-amber-500/10 border-amber-400/30' };
  return { label: 'Low', cls: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/30' };
};

const getInitials = (name) =>
  (name || 'CS')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

function Tickets() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTicket, setNewTicket] = useState({ title: '', description: '' });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sending, setSending] = useState(false);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef(null);
  const threadEndRef = useRef(null);

  useEffect(() => {
    loadTickets(true);
  }, []);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedTicket?.ticket?.id, selectedTicket?.messages?.length]);

  const loadTickets = async (selectFirst = false) => {
    try {
      const response = await ticketsAPI.getTickets();
      const list = response.data || [];
      setTickets(list);
      if (selectFirst && list.length > 0) {
        loadTicketDetails(list[0].id);
      }
    } catch (error) {
      console.error('Failed to load tickets:', error);
    }
  };

  const loadTicketDetails = async (ticketId) => {
    try {
      const response = await ticketsAPI.getTicket(ticketId);
      setSelectedTicket(response.data);
      setErrorMsg('');
    } catch (error) {
      console.error('Failed to load ticket details:', error);
    }
  };

  const createTicket = async (e) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setErrorMsg('');
    try {
      const res = await ticketsAPI.createTicket(newTicket);
      setNewTicket({ title: '', description: '' });
      setShowCreateForm(false);
      await loadTickets(false);
      if (res?.data?.id) await loadTicketDetails(res.data.id);
    } catch (error) {
      setErrorMsg(error?.response?.data?.detail || 'Failed to create ticket. Please try again.');
    }
    setCreating(false);
  };

  const addMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedTicket || sending) return;
    setSending(true);
    setErrorMsg('');
    try {
      await ticketsAPI.addMessage(selectedTicket.ticket.id, newMessage);
      setNewMessage('');
      await loadTicketDetails(selectedTicket.ticket.id);
    } catch (error) {
      setErrorMsg(error?.response?.data?.detail || 'Failed to send reply.');
    }
    setSending(false);
  };

  const handleAttachmentPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewMessage((prev) => `${prev ? `${prev} ` : ''}[Attachment: ${file.name}]`);
    e.target.value = '';
  };

  const counts = {
    all: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    in_progress: tickets.filter((t) => t.status === 'in_progress').length,
    resolved: tickets.filter((t) => t.status === 'resolved').length,
  };

  const filtered = tickets.filter((t) => {
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      `#tk-${t.id}`.includes(q) ||
      String(t.id).includes(q);
    return matchesStatus && matchesSearch;
  });

  const activeTicketObj = selectedTicket?.ticket;
  const activePriority = activeTicketObj ? getPriorityMeta(activeTicketObj) : null;

  return (
    <SpatialBackdrop>
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Header Row */}
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Support Tickets
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Track open requests, view status updates &amp; message AI or human support agents
            </p>
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white border border-white/25 shadow-[0_6px_24px_-4px_rgba(56,189,248,0.65)] transition hover:brightness-110 active:translate-y-0.5"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Ticket
          </button>
        </div>

        {/* Create Ticket Glass Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md px-4">
            <div className="spatial-glass w-full max-w-md rounded-2xl p-6 text-slate-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-white">Create Support Ticket</h2>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-slate-300 hover:text-white"
                >
                  Close
                </button>
              </div>
              <form onSubmit={createTicket} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Subject</label>
                  <input
                    type="text"
                    required
                    placeholder="Brief summary of the issue"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white placeholder-slate-400 outline-none focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/20"
                    value={newTicket.title}
                    onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Description</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Include order ID, steps, or details..."
                    className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white placeholder-slate-400 outline-none focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/20"
                    value={newTicket.description}
                    onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-2 text-xs font-semibold text-white border border-white/25 shadow-[0_4px_16px_-2px_rgba(56,189,248,0.55)] disabled:opacity-50"
                  >
                    {creating ? 'Submitting...' : 'Submit Ticket'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Split-Pane Master-Detail Layout (~38% Left / ~62% Right) */}
        <div className="flex flex-col lg:flex-row gap-5 items-stretch">
          {/* Left Column: Ticket Queue (~38%) */}
          <div className="w-full lg:w-[38%] spatial-glass rounded-2xl flex flex-col overflow-hidden lg:h-[calc(100vh-13.5rem)] min-h-[480px]">
            <div className="p-4 border-b border-white/10 space-y-3 bg-white/[0.02]">
              <div className="relative">
                <svg
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
                </svg>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tickets, #TK IDs, or keywords..."
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] pl-9 pr-3.5 py-2 text-xs text-white placeholder-slate-400 outline-none transition focus:border-sky-400/60"
                />
              </div>

              {/* Single-line filter pills with counts */}
              <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto pb-0.5">
                {FILTER_META.map((item) => {
                  const active = statusFilter === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setStatusFilter(item.key)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold border transition ${
                        active
                          ? 'border-sky-400/55 bg-sky-500/20 text-white shadow-[0_0_18px_-4px_rgba(56,189,248,0.65)]'
                          : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        className={`rounded-full border px-1.5 py-0.2 text-[10px] font-bold ${item.badgeClass}`}
                      >
                        {counts[item.key]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {filtered.map((ticket) => {
                const isSelected = activeTicketObj?.id === ticket.id;
                const priority = getPriorityMeta(ticket);
                const ownerName = ticket.user_name || user?.full_name || user?.email || 'Customer';
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => loadTicketDetails(ticket.id)}
                    className={`w-full text-left rounded-xl p-3.5 border transition ${
                      isSelected
                        ? 'border-sky-400/65 bg-sky-500/15 shadow-[0_0_24px_-6px_rgba(56,189,248,0.5)]'
                        : 'border-white/10 bg-white/[0.04] hover:border-white/20 hover:bg-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-mono text-[11px] font-semibold text-sky-300">
                        #TK-{ticket.id}
                      </span>
                      <span
                        className={`shrink-0 px-2 py-0.5 text-[10px] font-semibold rounded-full capitalize ${
                          STATUS_BADGES[ticket.status] || STATUS_BADGES.closed
                        }`}
                      >
                        {ticket.status.replace('_', ' ')}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-white line-clamp-1 mb-1">
                      {ticket.title}
                    </h3>
                    <p className="text-xs text-slate-300/85 line-clamp-2 mb-3 leading-relaxed">
                      {ticket.description}
                    </p>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400/80 to-indigo-500/80 text-[9px] font-bold text-white border border-white/20">
                          {getInitials(ownerName)}
                        </span>
                        <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${priority.cls}`}>
                          {priority.label}
                        </span>
                      </div>
                      <span className="shrink-0">
                        {new Date(ticket.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </button>
                );
              })}

              {filtered.length === 0 && (
                <div className="spatial-glass-soft rounded-xl p-8 text-center space-y-3 my-4">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-sky-400/35 bg-sky-500/10 text-sky-300">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-white">No tickets found</p>
                  <p className="text-xs text-slate-400">
                    {tickets.length === 0
                      ? 'Open your first support ticket to connect with our AI or human team.'
                      : 'Try clearing your search or choosing another status filter.'}
                  </p>
                  {tickets.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(true)}
                      className="inline-flex rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm"
                    >
                      + Create First Ticket
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setSearch(''); setStatusFilter('all'); }}
                      className="inline-flex rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Conversation Thread (~62%) */}
          <div className="w-full lg:w-[62%] spatial-glass rounded-2xl flex flex-col overflow-hidden lg:h-[calc(100vh-13.5rem)] min-h-[480px]">
            {!selectedTicket ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-400/35 bg-sky-500/10 text-sky-300 shadow-[0_0_24px_rgba(56,189,248,0.25)]">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <p className="text-base font-semibold text-white">Select a ticket to inspect the thread</p>
                <p className="text-xs text-slate-400 max-w-sm">
                  Choose any ticket from the queue on the left, or click + New Ticket to open a conversation.
                </p>
              </div>
            ) : (
              <>
                {/* Thread Header */}
                <div className="px-5 py-4 border-b border-white/10 bg-white/[0.03] flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold text-sky-300">
                        #TK-{activeTicketObj.id}
                      </span>
                      <span className="text-slate-500">•</span>
                      <span className="text-xs text-slate-400">
                        Created {new Date(activeTicketObj.created_at).toLocaleString()}
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-white truncate">
                      {activeTicketObj.title}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Assigned:{' '}
                      <span className="text-sky-300 font-medium">
                        {activeTicketObj.assigned_admin_id ? 'Support Specialist' : 'AI Support Bot'}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold rounded-full capitalize ${
                        STATUS_BADGES[activeTicketObj.status] || STATUS_BADGES.closed
                      }`}
                    >
                      {activeTicketObj.status.replace('_', ' ')}
                    </span>
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${activePriority.cls}`}
                    >
                      {activePriority.label} Priority
                    </span>
                  </div>
                </div>

                {/* Scrollable Messages */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {/* Original Request Bubble (Customer, Right-Aligned) */}
                  <div className="flex justify-end">
                    <div className="max-w-lg rounded-2xl rounded-tr-sm border border-indigo-400/35 bg-indigo-500/20 px-4 py-3 text-slate-100 shadow-[0_6px_20px_-6px_rgba(99,102,241,0.35)]">
                      <p className="text-[11px] font-semibold text-indigo-300 mb-1">
                        Initial Ticket Request
                      </p>
                      <p className="text-sm leading-relaxed">{activeTicketObj.description}</p>
                      <p className="text-[11px] text-indigo-200/70 mt-1.5">
                        {activeTicketObj.user_name || user?.full_name || 'Customer'} •{' '}
                        {new Date(activeTicketObj.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>

                  {/* Centered System Event Pill */}
                  <div className="flex justify-center">
                    <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] text-slate-400">
                      {activeTicketObj.assigned_admin_id
                        ? 'AI Chatbot synced this thread with your assigned agent'
                        : 'AI Support Bot is monitoring this thread'}
                    </span>
                  </div>

                  {/* Conversation Thread */}
                  {selectedTicket.messages.map((message) => {
                    const isSystem =
                      message.is_system ||
                      (typeof message.message === 'string' && message.message.startsWith('[System]'));
                    if (isSystem) {
                      return (
                        <div key={message.id} className="flex justify-center">
                          <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] text-slate-400">
                            {message.message.replace(/^\[System\]\s*/i, '')}
                          </span>
                        </div>
                      );
                    }

                    const isStaff = Boolean(message.is_admin_reply);
                    const isAiSender =
                      isStaff && /ai|bot/i.test(message.user_name || '');

                    if (isStaff) {
                      return (
                        <div key={message.id} className="flex justify-start">
                          <div
                            className={`max-w-lg rounded-2xl rounded-tl-sm px-4 py-3 text-slate-100 border ${
                              isAiSender
                                ? 'border-sky-400/35 bg-sky-500/15 shadow-[0_6px_20px_-6px_rgba(56,189,248,0.25)]'
                                : 'border-emerald-400/35 bg-emerald-500/15 shadow-[0_6px_20px_-6px_rgba(16,185,129,0.25)]'
                            }`}
                          >
                            <p
                              className={`text-[11px] font-semibold mb-1 ${
                                isAiSender ? 'text-sky-300' : 'text-emerald-300'
                              }`}
                            >
                              {isAiSender ? 'AI Support Bot' : message.user_name || 'Support Agent'}
                            </p>
                            <p className="text-sm leading-relaxed">{message.message}</p>
                            <p className="text-[11px] text-slate-400 mt-1.5">
                              {new Date(message.created_at).toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={message.id} className="flex justify-end">
                        <div className="max-w-lg rounded-2xl rounded-tr-sm border border-indigo-400/35 bg-indigo-500/25 px-4 py-3 text-slate-100 shadow-[0_6px_20px_-6px_rgba(99,102,241,0.35)]">
                          <p className="text-sm leading-relaxed">{message.message}</p>
                          <p className="text-[11px] text-indigo-200/75 mt-1.5">
                            {message.user_name || 'You'} • {new Date(message.created_at).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={threadEndRef} />
                </div>

                {errorMsg && (
                  <div className="border-t border-rose-400/30 bg-rose-500/15 px-4 py-2 text-xs text-rose-200">
                    {errorMsg}
                  </div>
                )}

                {/* Bottom Anchored Glass Composer */}
                <form
                  onSubmit={addMessage}
                  className="p-3.5 border-t border-white/10 bg-white/[0.03] flex items-center gap-2.5"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={handleAttachmentPick}
                  />
                  <button
                    type="button"
                    title="Attach file note"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-slate-300 transition hover:border-sky-400/40 hover:text-white"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                  </button>
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/20"
                    disabled={sending}
                  />
                  <button
                    type="submit"
                    disabled={sending || !newMessage.trim()}
                    className="rounded-xl bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white border border-white/25 shadow-[0_4px_18px_-2px_rgba(56,189,248,0.55)] transition hover:brightness-110 disabled:opacity-45"
                  >
                    {sending ? 'Sending...' : 'Send'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </SpatialBackdrop>
  );
}

export default Tickets;
