import React, { useState, useEffect } from 'react';
import { ticketsAPI } from '../services/api';

function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTicket, setNewTicket] = useState({ title: '', description: '' });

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
      await ticketsAPI.createTicket(newTicket);
      setNewTicket({ title: '', description: '' });
      setShowCreateForm(false);
      loadTickets();
    } catch (error) {
      console.error('Failed to create ticket:', error);
    }
  };

  const addMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      await ticketsAPI.addMessage(selectedTicket.ticket.id, newMessage);
      setNewMessage('');
      loadTicketDetails(selectedTicket.ticket.id);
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

  return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Support Tickets</h1>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
        >
          Create Ticket
        </button>
      </div>

      {showCreateForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
            <h2 className="text-lg font-semibold mb-4">Create New Ticket</h2>
            <form onSubmit={createTicket}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Title
                </label>
                <input
                  type="text"
                  required
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={newTicket.title}
                  onChange={(e) => setNewTicket({...newTicket, title: e.target.value})}
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  required
                  rows={4}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={newTicket.description}
                  onChange={(e) => setNewTicket({...newTicket, description: e.target.value})}
                />
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow">
          <div className="p-4 border-b">
            <h2 className="text-lg font-semibold">Your Tickets</h2>
          </div>
          <div className="divide-y">
            {tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="p-4 hover:bg-gray-50 cursor-pointer"
                onClick={() => loadTicketDetails(ticket.id)}
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium text-gray-900">{ticket.title}</h3>
                  <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(ticket.status)}`}>
                    {ticket.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-2">{ticket.description}</p>
                <p className="text-xs text-gray-500">
                  Created: {new Date(ticket.created_at).toLocaleDateString()}
                </p>
              </div>
            ))}
            {tickets.length === 0 && (
              <div className="p-8 text-center text-gray-500">
                No tickets found. Create your first ticket!
              </div>
            )}
          </div>
        </div>

        {selectedTicket && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b">
              <h2 className="text-lg font-semibold">{selectedTicket.ticket.title}</h2>
              <span className={`inline-block px-2 py-1 text-xs rounded-full mt-2 ${getStatusColor(selectedTicket.ticket.status)}`}>
                {selectedTicket.ticket.status.replace('_', ' ')}
              </span>
            </div>
            
            <div className="p-4 max-h-96 overflow-y-auto">
              <div className="mb-4 p-3 bg-gray-50 rounded">
                <p className="text-sm">{selectedTicket.ticket.description}</p>
                <p className="text-xs text-gray-500 mt-2">
                  By {selectedTicket.ticket.user_name} • {new Date(selectedTicket.ticket.created_at).toLocaleString()}
                </p>
              </div>
              
              {selectedTicket.messages.map((message) => (
                <div key={message.id} className={`mb-3 p-3 rounded ${message.is_admin_reply ? 'bg-blue-50' : 'bg-gray-50'}`}>
                  <p className="text-sm">{message.message}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {message.user_name} • {new Date(message.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
            
            <form onSubmit={addMessage} className="p-4 border-t">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Add a message..."
                  className="flex-1 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
                >
                  Send
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default Tickets;