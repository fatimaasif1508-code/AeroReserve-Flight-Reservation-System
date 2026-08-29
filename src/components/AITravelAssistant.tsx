import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Loader2, Send, Sparkles, X } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

const SUGGESTIONS = [
  'Find flights from KHI to DXB tomorrow',
  "What's my latest booking status?",
  'What is the baggage allowance?',
  'When does check-in open?',
];

export function AITravelAssistant() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 150);
  }, [open]);

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    const next: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const data = await api.post<{ reply: string }>('/ai/chat', {
        messages: next.map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages((m) => [...m, { role: 'assistant', content: data.reply }]);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Something went wrong. Please try again.';
      setMessages((m) => [...m, { role: 'assistant', content: message, isError: true }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-24 right-4 z-50 flex h-[70vh] max-h-[560px] w-[92vw] max-w-sm flex-col overflow-hidden rounded-2xl border border-border/60 glass shadow-2xl shadow-black/20 sm:right-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border/60 bg-gradient-to-r from-sky-500/10 to-indigo-500/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 shadow-lg shadow-sky-500/25">
                  <Sparkles className="h-4 w-4 text-white" />
                </span>
                <div>
                  <p className="text-sm font-semibold leading-tight">Travel Assistant</p>
                  <p className="text-[11px] text-muted-foreground">Flights · bookings · policies</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(false)} aria-label="Close assistant">
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 py-6 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-500/15 text-sky-400">
                    <Bot className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-sm font-medium">
                      {user ? `Hi ${user.name.split(' ')[0]}, where are we flying?` : 'Hi! Ask me about flights, fares or policies.'}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">I can look up real flights and your bookings — try a question below.</p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => send(s)}
                        className="rounded-full border border-border/60 bg-background/60 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-sky-400/50 hover:text-sky-400"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3 pb-1">
                  {messages.map((m, i) => (
                    <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                          m.role === 'user'
                            ? 'rounded-br-sm bg-sky-500 text-white'
                            : m.isError
                            ? 'rounded-bl-sm border border-rose-500/30 bg-rose-500/10 text-rose-400'
                            : 'rounded-bl-sm border border-border/60 bg-card text-card-foreground'
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div className="flex justify-start">
                      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-border/60 bg-card px-3.5 py-2.5">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                        <span className="text-xs text-muted-foreground">Thinking…</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => { e.preventDefault(); send(); }}
              className="flex items-center gap-2 border-t border-border/60 p-3"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about flights, PNR, baggage…"
                className="flex h-9 flex-1 rounded-full border border-input bg-background px-3.5 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-sky-400"
              />
              <Button
                type="submit"
                size="icon"
                className="h-9 w-9 shrink-0 rounded-full bg-sky-500 text-white hover:bg-sky-600"
                disabled={loading || !input.trim()}
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating action button */}
      <Button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-6 right-4 z-50 h-14 w-14 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 p-0 text-white shadow-lg shadow-sky-500/30 hover:shadow-xl hover:shadow-sky-500/40 sm:right-6"
        aria-label={open ? 'Close AI travel assistant' : 'Open AI travel assistant'}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? 'close' : 'open'}
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {open ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
          </motion.span>
        </AnimatePresence>
      </Button>
    </>
  );
}
