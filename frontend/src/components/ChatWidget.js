import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Sparkles } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => `chat_${Date.now()}_${Math.random().toString(36).slice(2)}`);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: text }]);
    setLoading(true);

    try {
      const res = await fetch(`${API}/chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, session_id: sessionId }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: "assistant", content: data.response }]);
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: "Connection lost. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Toggle button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-20 right-6 z-50 w-14 h-14 bg-[#0a0a0a] border border-[#D4AF37]/40 flex items-center justify-center gold-pulse hover:border-[#D4AF37] transition-colors"
          data-testid="chat-widget-toggle"
        >
          <Sparkles className="w-5 h-5 text-[#D4AF37]" />
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-3rem)] h-[520px] flex flex-col bg-[#050505] border border-[#D4AF37]/30 gold-glow" data-testid="chat-widget-panel">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#D4AF37]/20">
            <div className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <div>
                <h3 className="text-sm font-medium text-white tracking-wide">Style AI</h3>
                <p className="text-xs text-white/40">Powered by Claude</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="text-white/40 hover:text-white transition-colors" data-testid="chat-close-button">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 px-5 py-4">
            {messages.length === 0 && (
              <div className="text-center py-12">
                <Sparkles className="w-8 h-8 text-[#D4AF37]/40 mx-auto mb-4" />
                <p className="text-sm text-white/40">Ask me about styling, sizing, or our collections.</p>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`mb-4 ${msg.role === "user" ? "text-right" : "text-left"}`}>
                <div
                  className={`inline-block max-w-[85%] px-4 py-2.5 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#D4AF37]/10 text-white border border-[#D4AF37]/20"
                      : "bg-white/5 text-white/90 border border-white/10"
                  }`}
                  data-testid={`chat-message-${msg.role}-${i}`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="mb-4 text-left">
                <div className="inline-block px-4 py-2.5 bg-white/5 border border-white/10">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-[#D4AF37]/60 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 bg-[#D4AF37]/60 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 bg-[#D4AF37]/60 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </ScrollArea>

          {/* Input */}
          <div className="px-4 py-3 border-t border-[#D4AF37]/20">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendMessage()}
                placeholder="Ask about style..."
                className="flex-1 bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#D4AF37]/50 focus:outline-none transition-colors"
                data-testid="chat-input"
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                className="p-2.5 bg-[#D4AF37] text-black hover:bg-[#F3E5AB] disabled:opacity-30 transition-colors"
                data-testid="chat-send-button"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
