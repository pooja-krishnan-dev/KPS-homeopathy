'use client';

import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getClinicStatus, ClinicStatus } from '@/lib/clinicHours';
import { MessageCircle, X, Send, ExternalLink, AlertTriangle } from 'lucide-react';
import clsx from 'clsx';

interface Message {
  id: string;
  sender: 'visitor' | 'doctor';
  message: string;
  created_at: string;
}

export default function ChatWidget() {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMsg, setInputMsg] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'intro' | 'chat'>('intro');
  const [loading, setLoading] = useState(false);
  const [polling, setPolling] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<ClinicStatus>({ isOpen: false, message: '', messageML: '' });

  useEffect(() => {
    setStatus(getClinicStatus());
    const interval = setInterval(() => setStatus(getClinicStatus()), 60_000);
    return () => clearInterval(interval);
  }, []);

  // Listen for custom event from mobile bottom bar
  useEffect(() => {
    const handler = () => setIsOpen(true);
    window.addEventListener('open-chat', handler);
    return () => window.removeEventListener('open-chat', handler);
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Poll for new messages when session is active
  useEffect(() => {
    if (!sessionId || !isOpen) return;
    const interval = setInterval(async () => {
      if (polling) return;
      setPolling(true);
      try {
        const res = await fetch(`/api/chat?session_id=${sessionId}`);
        if (res.ok) {
          const data = await res.json();
          setMessages(data.messages || []);
        }
      } finally {
        setPolling(false);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [sessionId, isOpen, polling]);

  const startChat = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_session', name, phone }),
      });
      const data = await res.json();
      setSessionId(data.session_id);
      setStep('chat');
      const greeting: Message = {
        id: 'greet',
        sender: 'doctor',
        message: status.isOpen
          ? `Hello ${name}! Welcome to Multi Speciality Homeopathic Clinic. How can we help you today?`
          : `Hello ${name}! We're currently outside clinic hours. Please leave your message and our team will respond when the clinic reopens.`,
        created_at: new Date().toISOString(),
      };
      setMessages([greeting]);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!inputMsg.trim() || !sessionId) return;
    const msg = inputMsg.trim();
    setInputMsg('');
    const tempMsg: Message = {
      id: Date.now().toString(),
      sender: 'visitor',
      message: msg,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempMsg]);
    try {
      await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send_message', session_id: sessionId, sender: 'visitor', message: msg }),
      });
    } catch {
      // silent
    }
  };

  return (
    <>
      {/* Floating chat button (desktop: bottom right, above mobile bar) */}
      <div className="fixed bottom-6 right-5 z-50 lg:bottom-8 lg:right-8">
        {!isOpen && (
          <button
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-2.5 bg-primary text-white px-4 py-3 lg:px-5 lg:py-3.5 rounded-full shadow-lg hover:shadow-xl hover:bg-primary-dark transition-all duration-200 cursor-pointer active:scale-95"
            aria-label="Open chat"
          >
            <MessageCircle size={20} />
            <span className="text-sm font-semibold hidden lg:inline">{t('chatTitle')}</span>
          </button>
        )}

        {/* Chat window */}
        {isOpen && (
          <div
            className={clsx(
              'bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-subtle dark:border-slate-800',
              'w-[340px] sm:w-[380px] flex flex-col overflow-hidden',
              'max-h-[85vh] sm:max-h-[580px]'
            )}
            role="dialog"
            aria-label="Chat with clinic"
          >
            {/* Header */}
            <div className="bg-primary px-4 py-3.5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <MessageCircle size={18} />
                <div>
                  <h3 className="font-semibold text-sm leading-tight">{t('chatTitle')}</h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${status.isOpen ? 'bg-emerald-300 animate-pulse' : 'bg-rose-300'}`} />
                    <span className="text-white/80 text-[11px]">
                      {status.isOpen ? t('chatOnlineMsg') : t('chatOfflineMsg').split('.')[0]}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-md text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Close chat"
              >
                <X size={18} />
              </button>
            </div>

            {/* Disclaimer */}
            <div className="bg-amber-50 dark:bg-amber-950/40 px-4 py-2 flex items-center gap-2 border-b border-amber-100 dark:border-amber-900/60">
              <AlertTriangle size={13} className="text-amber-600 dark:text-amber-400 shrink-0" />
              <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-tight">{t('chatDisclaimer')}</p>
            </div>

            {/* Body */}
            {step === 'intro' ? (
              <div className="p-4 space-y-3.5 flex-1">
                {!status.isOpen && (
                  <p className="text-xs text-slate-muted dark:text-slate-300 bg-mint dark:bg-slate-800/80 p-3 rounded-xl border border-teal-100 dark:border-slate-700">
                    {t('chatOfflineMsg')}
                  </p>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-dark dark:text-slate-200 mb-1">
                    {t('chatNameLabel')} *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition"
                    placeholder="Your name"
                    onKeyDown={e => e.key === 'Enter' && startChat()}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-dark dark:text-slate-200 mb-1">
                    {t('chatPhoneLabel')}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition"
                    placeholder="+91 9xxxxxxxx"
                    onKeyDown={e => e.key === 'Enter' && startChat()}
                  />
                </div>
                <button
                  onClick={startChat}
                  disabled={!name.trim() || loading}
                  className="w-full py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {loading ? 'Starting…' : t('chatStartBtn')}
                </button>

                {/* WhatsApp button */}
                <a
                  href="https://wa.me/919447855492"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-2.5 border border-emerald-500 text-emerald-700 dark:text-emerald-400 text-xs font-semibold rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.625.846 5.059 2.284 7.034L.789 23.492a.5.5 0 00.611.611l4.458-1.495A11.952 11.952 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-2.37 0-4.567-.817-6.3-2.183l-.44-.352-3.202 1.073 1.073-3.202-.352-.44A9.95 9.95 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
                  </svg>
                  <span>{t('chatWhatsApp')}</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            ) : (
              <>
                {/* Messages list */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
                  {messages.map(msg => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender === 'visitor' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-xs sm:text-sm ${
                          msg.sender === 'visitor'
                            ? 'bg-primary text-white rounded-br-xs shadow-2xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-dark dark:text-slate-100 rounded-bl-xs'
                        }`}
                      >
                        {msg.message}
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* WhatsApp continue button in chat mode */}
                <div className="px-4 pb-2">
                  <a
                    href="https://wa.me/919447855492"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 w-full py-1.5 border border-emerald-500/80 text-emerald-700 dark:text-emerald-400 text-xs font-semibold rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition"
                  >
                    <span>{t('chatWhatsApp')}</span>
                    <ExternalLink size={11} />
                  </a>
                </div>

                {/* Input area */}
                <div className="p-3 border-t border-subtle dark:border-slate-800 flex gap-2">
                  <input
                    type="text"
                    value={inputMsg}
                    onChange={e => setInputMsg(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendMessage()}
                    className="flex-1 px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary transition"
                    placeholder={t('chatPlaceholder')}
                    aria-label="Chat message"
                  />
                  <button
                    onClick={sendMessage}
                    disabled={!inputMsg.trim()}
                    className="p-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark disabled:opacity-40 transition cursor-pointer"
                    aria-label="Send message"
                  >
                    <Send size={15} />
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
