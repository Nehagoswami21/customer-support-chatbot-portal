import React, { useState, useEffect } from 'react';
import { ticketsAPI } from '../services/api';

function AdminPanel() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [filter, setFilter] = useState('all');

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
    if (!newMessage.trim()) return;

    try {
      await ticketsAPI.addMessage(selectedTicket.ticket.id, newMessage);
      setNewMessage('');
      loadTicketDetails(selectedTicket.ticket.id);
      loadTickets(); // Refresh ticket list
    } catch (error) {
      console.error('Failed to add message:', error);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      open: 'bg-red-100 text-red-800',
      in_progress: 'bg-yellow-100 text-yellow-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const filteredTickets = tickets.filter(ticket => {
    if (filter === 'all') return true;
    return ticket.status === filter;
  });

  const ticketStats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'open').length,
    in_progress: tickets.filter(t => t.status === 'in_progress').length,
    resolved: tickets.filter(t => t.status === 'resolved').length,
  };

  return (
    <div className="max-w-7xl mx-auto p-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Admin Panel</h1>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Total Tickets</h3>
          <p className="text-2xl font-bold text-gray-900">{ticketStats.total}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Open</h3>
          <p className="text-2xl font-bold text-red-600">{ticketStats.open}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">In Progress</h3>
          <p className="text-2xl font-bold text-yellow-600">{ticketStats.in_progress}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Resolved</h3>
          <p className="text-2xl font-bold text-green-600">{ticketStats.resolved}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tickets List */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-4 border-b">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">All Tickets</h2>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="border border-gray-300 rounded px-3 py-1 text-sm"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
          
          <div className="divide-y max-h-96 overflow-y-auto">
            {filteredTickets.map((ticket) => (
              <div
                key={ticket.id}
                className="p-4 hover:bg-gray-50 cursor-pointer"
                onClick={() => loadTicketDetails(ticket.id)}
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium text-gray-900">#{ticket.id} {ticket.title}</h3>
                  <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(ticket.status)}`}>
                    {ticket.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-2">{ticket.description}</p>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>By: {ticket.user_name}</span>
                  <span>{new Date(ticket.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
            {filteredTickets.length === 0 && (
              <div className="p-8 text-center text-gray-500">
                No tickets found for the selected filter.
              </div>
            )}
          </div>
        </div>

        {/* Ticket Details */}
        {selectedTicket && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-semibold">#{selectedTicket.ticket.id} {selectedTicket.ticket.title}</h2>
                  <p className="text-sm text-gray-600">Customer: {selectedTicket.ticket.user_name}</p>
                </div>
                <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(selectedTicket.ticket.status)}`}>
                  {selectedTicket.ticket.status.replace('_', ' ')}
                </span>
              </div>
            </div>
            
            <div className="p-4 max-h-96 overflow-y-auto">
              {/* Original ticket */}
              <div className="mb-4 p-3 bg-gray-50 rounded">
                <p className="text-sm font-medium text-gray-700 mb-1">Original Issue:</p>
                <p className="text-sm">{selectedTicket.ticket.description}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {new Date(selectedTicket.ticket.created_at).toLocaleString()}
                </p>
              </div>
              
              {/* Messages */}
              {selectedTicket.messages.map((message) => (
                <div key={message.id} className={`mb-3 p-3 rounded ${message.is_admin_reply ? 'bg-blue-50 border-l-4 border-blue-400' : 'bg-gray-50'}`}>
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-sm font-medium">
                      {message.is_admin_reply ? '👨‍💼 Admin' : '👤 Customer'}: {message.user_name}
                    </p>
                    <span className="text-xs text-gray-500">
                      {new Date(message.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm">{message.message}</p>
                </div>
              ))}
            </div>
            
            {/* Reply form */}
            <form onSubmit={addMessage} className="p-4 border-t bg-gray-50">
              <div className="mb-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Admin Reply:
                </label>
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your response to the customer..."
                  rows={3}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded disabled:opacity-50"
                >
                  Send Reply
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminPanel;