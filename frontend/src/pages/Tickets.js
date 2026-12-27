import React, { useState, useEffect } from 'react';
import { ticketsAPI } from '../services/api';

const STATUS_BADGES = {
  open: 'bg-rose-50 text-rose-700 border border-rose-200',
  in_progress: 'bg-amber-50 text-amber-700 border border-amber-200',
  resolved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  closed: 'bg-slate-100 text-slate-600 border border-slate-200',
};

function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTicket, setNewTicket] = useState({ title: '', description: '' });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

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

  const createTicket = async (e) => {
    e.preventDefault();
    try {
      const res = await ticketsAPI.createTicket(newTicket);
      setNewTicket({ title: '', description: '' });
      setShowCreateForm(false);
      await loadTickets();
      if (res?.data?.id) loadTicketDetails(res.data.id);
    } catch (error) {
      console.error('Failed to create ticket:', error);
    }
  };

  const addMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedTicket) return;
    try {
      await ticketsAPI.addMessage(selectedTicket.ticket.id, newMessage);
      setNewMessage('');
      loadTicketDetails(selectedTicket.ticket.id);
    } catch (error) {
      console.error('Failed to add message:', error);
    }
  };

  const filtered = tickets.filter((t) => {
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Support Tickets</h1>
          <p className="text-sm text-slate-500">Track open issues and chat directly with support agents</p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
        >
          + New Ticket
        </button>
      </div>

      {showCreateForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Create Support Ticket</h2>
            <form onSubmit={createTicket} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="Brief summary of the issue"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                  value={newTicket.title}
                  onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Description</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Include order ID, steps, or details..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                  value={newTicket.description}
                  onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 space-y-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tickets..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
            <div className="flex flex-wrap gap-1.5">
              {['all', 'open', 'in_progress', 'resolved'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    statusFilter === st
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st === 'all' ? 'All' : st.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
            {filtered.map((ticket) => {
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
                  <p className="text-[11px] text-slate-400">
                    Created {new Date(ticket.created_at).toLocaleDateString()}
                  </p>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="p-10 text-center text-sm text-slate-500">
                No tickets found. Create your first ticket!
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden min-h-[380px] flex flex-col">
          {!selectedTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-slate-400">
              <p className="text-sm font-medium text-slate-600">Select a ticket to view the conversation</p>
              <p className="text-xs mt-1">Or click + New Ticket to open a new support request</p>
            </div>
          ) : (
            <>
              <div className="p-5 border-b border-slate-200 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    #{selectedTicket.ticket.id} {selectedTicket.ticket.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Opened {new Date(selectedTicket.ticket.created_at).toLocaleString()}
                  </p>
                </div>
                <span className={`px-2.5 py-1 text-xs font-semibold rounded-full capitalize ${STATUS_BADGES[selectedTicket.ticket.status] || STATUS_BADGES.closed}`}>
                  {selectedTicket.ticket.status.replace('_', ' ')}
                </span>
              </div>

              <div className="flex-1 p-5 max-h-96 overflow-y-auto space-y-3 bg-slate-50/50">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold text-slate-500 mb-1">Original Request</p>
                  <p className="text-sm text-slate-800">{selectedTicket.ticket.description}</p>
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
                    <p>{message.message}</p>
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      {message.user_name} • {new Date(message.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>

              <form onSubmit={addMessage} className="p-4 border-t border-slate-200 bg-white flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Tickets;
