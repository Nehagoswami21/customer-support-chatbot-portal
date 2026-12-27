import React, { useState, useEffect } from 'react';
import { ticketsAPI } from '../services/api';

const STATUS_BADGES = {
  open: 'bg-rose-50 text-rose-700 border border-rose-200',
  in_progress: 'bg-amber-50 text-amber-700 border border-amber-200',
  resolved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  closed: 'bg-slate-100 text-slate-600 border border-slate-200',
};

function AdminPanel() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    try {
      const response = await ticketsAPI.getTickets();
      setTickets(response.data);
    } catch (error) {
      console.error('Failed to load tickets:', error);
    }
  };

  const loadTicketDetails = async (ticketId) => {
    try {
      const response = await ticketsAPI.getTicket(ticketId);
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
      loadTicketDetails(selectedTicket.ticket.id);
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
      await loadTicketDetails(selectedTicket.ticket.id);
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

  const filteredTickets = tickets.filter((ticket) => {
    const matchesStatus = filter === 'all' || ticket.status === filter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      ticket.title.toLowerCase().includes(q) ||
      ticket.description.toLowerCase().includes(q) ||
      (ticket.user_name || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const ticketStats = {
    total: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    in_progress: tickets.filter((t) => t.status === 'in_progress').length,
    resolved: tickets.filter((t) => t.status === 'resolved').length,
  };
  const resolutionRate = ticketStats.total
    ? Math.round((ticketStats.resolved / ticketStats.total) * 100)
    : 0;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Console</h1>
          <p className="text-sm text-slate-500">Monitor support queue, update ticket statuses, and draft AI responses</p>
        </div>
        <button
          onClick={loadTickets}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Refresh Queue
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Tickets</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{ticketStats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Open</p>
          <p className="text-2xl font-extrabold text-rose-600 mt-1">{ticketStats.open}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">In Progress</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{ticketStats.in_progress}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Resolved</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{ticketStats.resolved}</p>
        </div>
        <div className="col-span-2 lg:col-span-1 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Resolution</p>
          <p className="text-2xl font-extrabold text-indigo-600 mt-1">{resolutionRate}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Tickets Queue */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">All Tickets</h2>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by customer, title, or issue..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
            {filteredTickets.map((ticket) => {
              const isSelected = selectedTicket?.ticket?.id === ticket.id;
              return (
                <div
                  key={ticket.id}
                  onClick={() => loadTicketDetails(ticket.id)}
                  className={`p-4 cursor-pointer transition ${
                    isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-1.5">
                    <h3 className="text-sm font-semibold text-slate-900 line-clamp-1">
                      #{ticket.id} {ticket.title}
                    </h3>
                    <span className={`shrink-0 px-2.5 py-0.5 text-[11px] font-semibold rounded-full capitalize ${STATUS_BADGES[ticket.status] || STATUS_BADGES.closed}`}>
                      {ticket.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2 mb-2">{ticket.description}</p>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Customer: {ticket.user_name}</span>
                    <span>{new Date(ticket.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              );
            })}
            {filteredTickets.length === 0 && (
              <div className="p-10 text-center text-sm text-slate-500">
                No tickets found for the selected filter.
              </div>
            )}
          </div>
        </div>

        {/* Ticket Inspector */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden min-h-[420px] flex flex-col">
          {!selectedTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-slate-400">
              <p className="text-sm font-medium text-slate-600">Select a ticket from the queue</p>
              <p className="text-xs mt-1">View customer details, change status, or draft an AI reply</p>
            </div>
          ) : (
            <>
              <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    #{selectedTicket.ticket.id} {selectedTicket.ticket.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Customer: {selectedTicket.ticket.user_name}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-500">Status:</label>
                  <select
                    value={selectedTicket.ticket.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    disabled={updatingStatus}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="flex-1 p-5 max-h-80 overflow-y-auto space-y-3 bg-slate-50/50">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold text-slate-500 mb-1">Original Issue</p>
                  <p className="text-sm text-slate-800">{selectedTicket.ticket.description}</p>
                  <p className="text-[11px] text-slate-400 mt-2">
                    {new Date(selectedTicket.ticket.created_at).toLocaleString()}
                  </p>
                </div>

                {selectedTicket.messages.map((message) => (
                  <div
                    key={message.id}
                    className={`rounded-xl p-3.5 text-sm ${
                      message.is_admin_reply
                        ? 'bg-indigo-50 border border-indigo-200 text-slate-900'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-semibold text-slate-700">
                        {message.is_admin_reply ? 'Admin' : 'Customer'}: {message.user_name}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(message.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p>{message.message}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={addMessage} className="p-4 border-t border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600">Admin Reply</label>
                  <button
                    type="button"
                    onClick={handleSuggestReply}
                    disabled={drafting}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
                  >
                    {drafting ? 'Drafting...' : '✨ AI Draft Reply'}
                  </button>
                </div>
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your response to the customer..."
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm disabled:opacity-50"
                  >
                    Send Reply
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminPanel;
