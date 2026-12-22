'use client';

import { useEffect, useState } from 'react';
import { ChatSession, ChatMessage } from '@/lib/types';
import { adminFetch, formatISTTime } from '@/lib/admin-client';
import { RefreshCw, Send, User, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';

const QUICK_REPLY_TEMPLATES = [
  'Please call 0467 2201129 for a token or book online via our website.',
  'Our clinic hours are Mon–Sat: 9:30 AM – 1:30 PM & 3:30 PM – 7:30 PM (Sunday Holiday).',
  'Dr. Vivek Sudhakaran will review your query and respond shortly.',
  'For follow-up medicines, please share your previous token number or registered mobile.',
];

export default function AdminChatPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = async (markReadId?: string) => {
    try {
      const qs = markReadId ? `?mark_read=${encodeURIComponent(markReadId)}` : '';
      const res = await adminFetch(`/api/admin/chat${qs}`);
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
        setMessages(data.messages || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const timer = setInterval(() => fetchData(), 4000);
    return () => clearInterval(timer);
  }, []);

  const selectConversation = (id: string) => {
    setSelectedSessionId(id);
    fetchData(id);
  };

  const selectedSession = sessions.find(s => s.id === selectedSessionId) || null;
  const sessionMessages = messages.filter(m => m.session_id === selectedSessionId);

  const sendReply = async () => {
    if (!reply.trim() || !selectedSessionId) return;
    const text = reply.trim();
    setReply('');
    await adminFetch('/api/admin/chat', {
      method: 'POST',
      body: JSON.stringify({ action: 'reply', session_id: selectedSessionId, message: text }),
    });
    fetchData(selectedSessionId);
  };

  const setSessionStatus = async (status: 'active' | 'resolved') => {
    if (!selectedSessionId) return;
    await adminFetch('/api/admin/chat', {
      method: 'POST',
      body: JSON.stringify({ action: 'set_status', session_id: selectedSessionId, status }),
    });
    fetchData(selectedSessionId);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold">Chat Inbox</h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Live visitor inquiries with unread tracking and clinic-hour indicators
          </p>
        </div>
        <button
          onClick={() => fetchData(selectedSessionId || undefined)}
          className="flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-primary border border-subtle dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl hover:bg-mint cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* General Guidance / Not Emergency Notice */}
      <div className="flex items-center gap-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-2.5 rounded-xl text-xs text-amber-900 dark:text-amber-200">
        <AlertTriangle size={16} className="shrink-0 text-amber-600" />
        <span>
          <strong>Clinical Notice:</strong> Patient chat is strictly for general guidance and token scheduling — <strong>not for medical emergencies</strong>. Direct urgent cases to immediate emergency care or call 0467 2201129.
        </span>
      </div>

      {loading && sessions.length === 0 ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Conversations List */}
          <div className="md:col-span-1 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-muted mb-2">
              Conversations ({sessions.length})
            </h2>
            {sessions.length === 0 ? (
              <p className="text-xs sm:text-sm text-slate-muted bg-white dark:bg-slate-900 p-8 rounded-2xl border border-subtle dark:border-slate-800 text-center">
                No patient conversations yet.
              </p>
            ) : (
              sessions.map(s => (
                <button
                  key={s.id}
                  onClick={() => selectConversation(s.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                    selectedSessionId === s.id
                      ? 'border-primary bg-teal-50/70 dark:bg-teal-950/40 shadow-2xs'
                      : 'border-subtle dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <User size={14} className="text-primary shrink-0" />
                      <p className="font-bold text-xs sm:text-sm truncate">
                        {s.visitor_name || 'Visitor'}
                      </p>
                    </div>
                    {s.unread_count > 0 && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-accent text-slate-950">
                        {s.unread_count} new
                      </span>
                    )}
                  </div>

                  {s.visitor_phone && (
                    <p className="text-xs text-slate-muted mt-1 pl-5">{s.visitor_phone}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 mt-2 pl-5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        s.arrived_in_hours
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Clock size={10} />
                      {s.arrived_in_hours ? 'Clinic Hours' : 'After Hours'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                        s.status === 'resolved'
                          ? 'bg-teal-100 text-teal-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Chat Thread */}
          <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 shadow-2xs flex flex-col min-h-[480px]">
            {!selectedSession ? (
              <div className="flex-1 flex items-center justify-center text-slate-muted text-sm p-6 text-center">
                Select a conversation on the left to read messages, send a quick reply, or mark resolved.
              </div>
            ) : (
              <>
                <div className="px-4 py-3 border-b border-subtle dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">
                      {selectedSession.visitor_name}
                      {selectedSession.visitor_phone && (
                        <span className="text-xs font-normal text-slate-muted ml-2">
                          📞 {selectedSession.visitor_phone}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-muted">
                      Arrived {selectedSession.arrived_in_hours ? 'inside clinic hours' : 'outside clinic hours'} · Started {formatISTTime(selectedSession.created_at)}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      setSessionStatus(selectedSession.status === 'resolved' ? 'active' : 'resolved')
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      selectedSession.status === 'resolved'
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    <CheckCircle2 size={14} />
                    {selectedSession.status === 'resolved' ? 'Re-open Chat' : 'Mark Resolved'}
                  </button>
                </div>

                <div className="flex-1 p-4 overflow-y-auto space-y-3 min-h-[240px] max-h-[340px]">
                  {sessionMessages.length === 0 ? (
                    <p className="text-xs text-slate-muted text-center py-8">No messages in this thread yet.</p>
                  ) : (
                    sessionMessages.map(m => (
                      <div key={m.id} className={`flex ${m.sender === 'doctor' ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm ${
                            m.sender === 'doctor'
                              ? 'bg-primary text-white rounded-br-xs'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-dark dark:text-slate-100 rounded-bl-xs'
                          }`}
                        >
                          <p className="text-[10px] font-semibold opacity-75 mb-0.5">
                            {m.sender === 'doctor' ? m.sender_name || 'Clinic Staff' : 'Patient'} ·{' '}
                            {formatISTTime(m.created_at)}
                          </p>
                          <p className="leading-relaxed whitespace-pre-wrap">{m.message}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Quick Reply Templates */}
                <div className="px-3 py-2 border-t border-subtle dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-muted mb-1.5">
                    Quick-Reply Templates
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_REPLY_TEMPLATES.map((tpl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setReply(tpl)}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-subtle dark:border-slate-700 hover:border-primary text-left truncate max-w-xs cursor-pointer"
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 border-t border-subtle dark:border-slate-800 flex gap-2">
                  <input
                    type="text"
                    value={reply}
                    onChange={e => setReply(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendReply()}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    placeholder="Type reply (general guidance only)…"
                  />
                  <button
                    onClick={sendReply}
                    disabled={!reply.trim()}
                    className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-dark disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
                  >
                    <Send size={14} /> Send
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
