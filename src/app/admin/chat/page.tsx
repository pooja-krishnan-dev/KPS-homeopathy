'use client';

import { useEffect, useState } from 'react';
import { ChatSession, ChatMessage } from '@/lib/types';
import { RefreshCw, Send, User } from 'lucide-react';

export default function AdminChatPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/chat');
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
        setMessages(data.messages || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const sessionMessages = messages.filter(m => m.session_id === selectedSession);

  const sendReply = async () => {
    if (!reply.trim() || !selectedSession) return;
    const msg = reply.trim();
    setReply('');
    await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'send_message', session_id: selectedSession, sender: 'doctor', message: msg }),
    });
    fetchData();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-dark dark:text-slate-100">
            Live Chat Messages
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted dark:text-slate-400 mt-0.5">
            Visitor live inquiries and doctor replies
          </p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-primary dark:text-teal-400 border border-subtle dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl hover:bg-mint dark:hover:bg-slate-800 transition cursor-pointer shadow-2xs"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Sessions list */}
          <div className="md:col-span-1 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-muted dark:text-slate-400 mb-2">
              Conversations
            </h2>
            {sessions.length === 0 ? (
              <p className="text-xs sm:text-sm text-slate-muted dark:text-slate-400 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-subtle dark:border-slate-800 text-center">
                No active chats yet.
              </p>
            ) : (
              sessions.map(s => (
                <button
                  key={s.id}
                  onClick={() => setSelectedSession(s.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition cursor-pointer ${
                    selectedSession === s.id
                      ? 'border-primary bg-teal-50/70 dark:bg-teal-950/40 dark:border-teal-500 shadow-2xs'
                      : 'border-subtle dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <User size={14} className="text-primary dark:text-teal-400 shrink-0" />
                    <p className="font-semibold text-xs sm:text-sm text-slate-dark dark:text-slate-100 truncate">
                      {s.visitor_name || 'Visitor'}
                    </p>
                  </div>
                  {s.visitor_phone && (
                    <p className="text-xs text-slate-muted dark:text-slate-400 mt-1 pl-5">
                      {s.visitor_phone}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 pl-5">
                    {new Date(s.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </button>
              ))
            )}
          </div>

          {/* Chat view */}
          <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 shadow-2xs flex flex-col min-h-[440px]">
            {!selectedSession ? (
              <div className="flex-1 flex items-center justify-center text-slate-muted dark:text-slate-400 text-sm">
                Select a conversation on the left to review messages & reply
              </div>
            ) : (
              <>
                <div className="flex-1 p-4 overflow-y-auto space-y-3 min-h-0">
                  {sessionMessages.map(m => (
                    <div key={m.id} className={`flex ${m.sender === 'doctor' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm ${
                          m.sender === 'doctor'
                            ? 'bg-primary text-white rounded-br-xs shadow-2xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-dark dark:text-slate-100 rounded-bl-xs'
                        }`}
                      >
                        <p className="text-[10px] font-semibold opacity-75 mb-0.5">
                          {m.sender === 'doctor' ? 'You (Clinic Doctor)' : 'Patient'}
                        </p>
                        <p className="leading-relaxed">{m.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-3 border-t border-subtle dark:border-slate-800 flex gap-2">
                  <input
                    type="text"
                    value={reply}
                    onChange={e => setReply(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendReply()}
                    className="flex-1 px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary transition"
                    placeholder="Type doctor reply…"
                  />
                  <button
                    onClick={sendReply}
                    disabled={!reply.trim()}
                    className="p-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark disabled:opacity-40 transition cursor-pointer"
                  >
                    <Send size={15} />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
