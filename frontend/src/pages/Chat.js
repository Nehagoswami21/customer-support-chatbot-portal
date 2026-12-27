import React, { useState, useEffect, useRef } from 'react';
import { chatAPI } from '../services/api';

const QUICK_PROMPTS = [
  'How do I reset my password?',
  'What is your refund policy?',
  'How long does shipping take?',
  'I have a billing question',
];

function Chat() {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    loadChatHistory();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadChatHistory = async () => {
    try {
      const response = await chatAPI.getHistory();
      setMessages(response.data);
    } catch (err) {
      console.error('Failed to load chat history:', err);
    }
  };

  const submitText = async (text) => {
    if (!text.trim() || loading) return;
    setLoading(true);
    setError('');
    try {
      const response = await chatAPI.sendMessage(text);
      setMessages((prev) => [...prev, ...response.data]);
      setNewMessage('');
    } catch (err) {
      setError('Could not reach the support server. If Render just woke up, wait 15s and try again.');
    }
    setLoading(false);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    await submitText(newMessage);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50 overflow-hidden flex flex-col h-[calc(100vh-11rem)] min-h-[440px]">
        <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">AI Customer Support Assistant</h2>
            <p className="text-xs text-indigo-100">Instant FAQ &amp; Gemini AI answers • Auto-creates tickets when escalation is needed</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-300" /> Online
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50">
          {messages.length === 0 && (
            <div className="text-center py-10 space-y-4">
              <p className="text-sm font-medium text-slate-600">
                Welcome! Ask a question or pick a quick topic below:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => submitText(q)}
                    className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-600"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.is_bot_response ? 'justify-start' : 'justify-end'}`}
            >
              <div
                className={`max-w-xs sm:max-w-md px-4 py-2.5 rounded-2xl shadow-sm ${
                  message.is_bot_response
                    ? 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'
                    : 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-tr-sm'
                }`}
              >
                <p className="text-sm leading-relaxed">{message.message}</p>
                <p className={`text-[11px] mt-1 ${message.is_bot_response ? 'text-slate-400' : 'text-indigo-100'}`}>
                  {message.user_name} • {new Date(message.created_at).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {error && (
          <div className="bg-rose-50 border-t border-rose-200 px-4 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={sendMessage} className="p-4 border-t border-slate-200 bg-white">
          <div className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Ask about orders, refunds, billing, or anything else..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !newMessage.trim()}
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Chat;
