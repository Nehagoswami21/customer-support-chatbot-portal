import React, { useState, useEffect, useRef } from 'react';
import { chatAPI } from '../services/api';
import SpatialBackdrop from '../components/SpatialBackdrop';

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
      setMessages(response.data || []);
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
    <SpatialBackdrop>
      <div className="max-w-5xl mx-auto">
        <div className="spatial-glass rounded-2xl overflow-hidden flex flex-col h-[calc(100vh-8.5rem)] min-h-[500px]">
          {/* Sleek Translucent Header Bar */}
          <div className="px-6 py-4 border-b border-white/10 bg-white/[0.03] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/40 bg-gradient-to-br from-sky-500/25 to-indigo-500/25 text-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.35)]">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  AI Customer Support Assistant
                </h1>
                <p className="text-xs text-slate-400">
                  Instant FAQ &amp; Gemini AI answers • Auto-creates tickets when escalation is needed
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.3)]">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              Online
            </span>
          </div>

          {/* Conversation Canvas */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 space-y-5">
                <div className="ai-wave-orb flex h-16 w-16 items-center justify-center rounded-full border border-sky-400/40 bg-sky-500/10 text-sky-300">
                  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-white">
                    Welcome! How can we help today?
                  </p>
                  <p className="text-xs text-slate-400">
                    Ask a question below or pick a quick topic to start chatting
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => submitText(q)}
                      className="rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-400/50 hover:bg-sky-500/15 hover:text-white"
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
                  className={`max-w-xs sm:max-w-lg px-4 py-3 rounded-2xl border ${
                    message.is_bot_response
                      ? 'border-sky-400/30 bg-sky-500/15 text-slate-100 rounded-tl-sm shadow-[0_6px_20px_-6px_rgba(56,189,248,0.22)]'
                      : 'border-indigo-400/35 bg-indigo-500/25 text-slate-100 rounded-tr-sm shadow-[0_6px_20px_-6px_rgba(99,102,241,0.35)]'
                  }`}
                >
                  {message.is_bot_response && (
                    <p className="text-[11px] font-semibold text-sky-300 mb-1">
                      AI Support Bot
                    </p>
                  )}
                  <p className="text-sm leading-relaxed">{message.message}</p>
                  <p
                    className={`text-[11px] mt-1.5 ${
                      message.is_bot_response ? 'text-slate-400' : 'text-indigo-200/75'
                    }`}
                  >
                    {message.user_name} • {new Date(message.created_at).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-tl-sm border border-sky-400/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-300">
                  AI Support Bot is thinking...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div className="border-t border-rose-400/30 bg-rose-500/15 px-5 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          {/* Bottom Anchored Frosted Input Bar */}
          <form
            onSubmit={sendMessage}
            className="p-4 border-t border-white/10 bg-white/[0.03]"
          >
            <div className="flex gap-2.5">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Ask about orders, refunds, billing, or anything else..."
                className="flex-1 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/20"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !newMessage.trim()}
                className="rounded-xl bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white border border-white/25 shadow-[0_4px_18px_-2px_rgba(56,189,248,0.55)] transition hover:brightness-110 disabled:opacity-45"
              >
                {loading ? 'Sending...' : 'Send'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </SpatialBackdrop>
  );
}

export default Chat;
