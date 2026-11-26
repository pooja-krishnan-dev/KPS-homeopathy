'use client';

import { useEffect, useState } from 'react';
import { ChatSession, ChatMessage } from '@/lib/types';
import { RefreshCw, Send } from 'lucide-react';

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
        <h1 className="font-heading text-2xl font-semibold text-charcoal dark:text-cream">Chat Messages</h1>
        <button onClick={fetchData} className="flex items-center gap-2 px-4 py-2 text-sm text-sage border border-sage/30 rounded-xl hover:bg-sage/5 transition cursor-pointer">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin w-8 h-8 border-2 border-sage border-t-transparent rounded-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Sessions list */}
          <div className="md:col-span-1 space-y-2">
            <h2 className="text-sm font-medium text-charcoal/50 dark:text-cream/50 mb-3">Conversations</h2>
            {sessions.length === 0 ? (
              <p className="text-sm text-charcoal/40 dark:text-cream/40 text-center py-8">No chats yet.</p>
            ) : (
              sessions.map(s => (
                <button
                  key={s.id}
                  onClick={() => setSelectedSession(s.id)}
                  className={`w-full text-left px-4 py-3 rounded-xl border transition cursor-pointer ${
                    selectedSession === s.id
                      ? 'border-sage bg-sage/10 dark:bg-sage/20'
                      : 'border-sage/15 bg-white/50 dark:bg-charcoal/50 hover:border-sage/30'
                  }`}
                >
                  <p className="font-medium text-sm text-charcoal dark:text-cream">{s.visitor_name || 'Anonymous'}</p>
                  <p className="text-xs text-charcoal/50 dark:text-cream/50 mt-0.5">{s.visitor_phone}</p>
                  <p className="text-xs text-charcoal/40 dark:text-cream/40 mt-0.5">{new Date(s.created_at).toLocaleString('en-IN')}</p>
                </button>
              ))
            )}
          </div>

          {/* Chat view */}
          <div className="md:col-span-2 bg-white/60 dark:bg-charcoal/60 backdrop-blur-sm rounded-2xl border border-sage/15 flex flex-col min-h-[400px]">
            {!selectedSession ? (
              <div className="flex-1 flex items-center justify-center text-charcoal/40 dark:text-cream/40 text-sm">
                Select a conversation to view messages
              </div>
            ) : (
              <>
                <div className="flex-1 p-4 overflow-y-auto space-y-3">
                  {sessionMessages.map(m => (
                    <div key={m.id} className={`flex ${m.sender === 'doctor' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm ${
                        m.sender === 'doctor'
                          ? 'bg-sage text-white rounded-br-sm'
                          : 'bg-sage/10 dark:bg-sage/20 text-charcoal dark:text-cream rounded-bl-sm'
                      }`}>
                        <p className="text-xs opacity-70 mb-0.5">{m.sender === 'doctor' ? 'You (Doctor)' : 'Patient'}</p>
                        {m.message}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-4 border-t border-sage/10 flex gap-2">
                  <input
                    type="text"
                    value={reply}
                    onChange={e => setReply(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendReply()}
                    className="flex-1 px-3 py-2 rounded-xl border border-sage/20 bg-sage/5 dark:bg-sage/10 text-sm focus:outline-none focus:border-sage/40 transition"
                    placeholder="Type a reply…"
                  />
                  <button
                    onClick={sendReply}
                    disabled={!reply.trim()}
                    className="p-2.5 bg-sage text-white rounded-xl hover:bg-sage/90 disabled:opacity-40 transition cursor-pointer"
                  >
                    <Send size={16} />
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
