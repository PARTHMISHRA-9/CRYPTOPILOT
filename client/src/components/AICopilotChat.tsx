import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import api from '../services/api';
import { Bot, Send, Sparkles, Minimize2, Trash2, MessageSquare, Plus, Loader2, Copy, Check } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  isStreaming?: boolean;
}

interface Conversation {
  _id: string;
  title: string;
  updatedAt: string;
}

export const AICopilotChat: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'ai',
      text: '👋 Hi! I\'m your **CryptoPilot AI Copilot** — powered by GPT-4o with real-time market data.\n\nI can help you with:\n- 📊 **Portfolio Analysis** — Risk assessment & health scoring\n- 📈 **Trade Signals** — 25+ technical indicators analyzed\n- ⚖️ **Rebalancing** — AI-optimized allocation\n- 🤖 **Strategy Help** — DCA, Grid, Momentum & more\n- 📰 **Market Insights** — Sentiment & news analysis\n\nTry asking: *"Analyze my portfolio risk"* or *"What are the BTC trade signals?"*',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  // Load conversations list
  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/ai/conversations');
      setConversations(data);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { if (isOpen) loadConversations(); }, [isOpen, loadConversations]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // Add streaming placeholder
    const aiMsgId = `ai-${Date.now()}`;
    setMessages(prev => [...prev, {
      id: aiMsgId,
      sender: 'ai',
      text: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isStreaming: true,
    }]);

    try {
      const { data } = await api.post('/ai/chat', {
        message: trimmed,
        conversationId,
      });

      if (data.conversationId) setConversationId(data.conversationId);

      // Simulate streaming effect by revealing text progressively
      const fullText = data.reply || 'I couldn\'t generate a response. Please try again.';
      const words = fullText.split(' ');
      let displayed = '';

      for (let i = 0; i < words.length; i += 3) {
        displayed = words.slice(0, i + 3).join(' ');
        const currentDisplayed = displayed;
        setMessages(prev =>
          prev.map(m => m.id === aiMsgId ? { ...m, text: currentDisplayed, isStreaming: i + 3 < words.length } : m)
        );
        await new Promise(r => setTimeout(r, 20));
      }

      // Final update — complete message
      setMessages(prev =>
        prev.map(m => m.id === aiMsgId ? { ...m, text: fullText, isStreaming: false } : m)
      );
    } catch (error: any) {
      setMessages(prev =>
        prev.map(m => m.id === aiMsgId ? {
          ...m,
          text: '❌ Failed to get response. Please check your connection and try again.',
          isStreaming: false,
        } : m)
      );
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const startNewConversation = () => {
    setConversationId(null);
    setMessages([messages[0]]); // Keep welcome message
    setShowHistory(false);
  };

  const deleteConversation = async (id: string) => {
    try {
      await api.delete(`/ai/conversations/${id}`);
      setConversations(prev => prev.filter(c => c._id !== id));
      if (conversationId === id) startNewConversation();
    } catch { /* ignore */ }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Quick suggestion chips
  const suggestions = [
    'Analyze my portfolio risk',
    'BTC trade signals',
    'Best strategy for DCA?',
    'Rebalance my portfolio',
  ];

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 p-4 bg-gradient-to-r from-gold-500 to-gold-700 rounded-full shadow-2xl shadow-gold-500/30 hover:shadow-gold-500/50 hover:scale-110 transition-all duration-300 group"
      >
        <Sparkles className="w-6 h-6 text-background-dark group-hover:rotate-12 transition-transform" />
        <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full animate-pulse" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-[420px] h-[600px] bg-emerald-900/95 backdrop-blur-2xl border border-gold-500/15 rounded-2xl shadow-2xl shadow-black/50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gold-500/15 bg-gradient-to-r from-gold-500/10 to-emerald-700/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-500 to-gold-700 flex items-center justify-center">
            <Bot className="w-5 h-5 text-background-dark" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary">CryptoPilot AI</h3>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              <span className="text-xs text-gold-400">GPT-4o Powered</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowHistory(!showHistory)} className="p-1.5 hover:bg-gold-500/10 rounded-lg transition-colors" title="History">
            <MessageSquare className="w-4 h-4 text-text-muted" />
          </button>
          <button onClick={startNewConversation} className="p-1.5 hover:bg-gold-500/10 rounded-lg transition-colors" title="New Chat">
            <Plus className="w-4 h-4 text-text-muted" />
          </button>
          <button onClick={() => setIsOpen(false)} className="p-1.5 hover:bg-gold-500/10 rounded-lg transition-colors">
            <Minimize2 className="w-4 h-4 text-text-muted" />
          </button>
        </div>
      </div>

      {/* Conversation History Sidebar */}
      {showHistory && (
        <div className="absolute top-16 left-0 right-0 bottom-0 bg-zinc-900/98 backdrop-blur-xl z-10 overflow-y-auto p-3">
          <h4 className="text-xs font-semibold text-zinc-400 uppercase mb-3">Recent Conversations</h4>
          {conversations.length === 0 && <p className="text-xs text-zinc-500">No conversations yet</p>}
          {conversations.map(conv => (
            <div key={conv._id} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-white/5 group cursor-pointer mb-1">
              <div className="flex-1 min-w-0" onClick={() => { setConversationId(conv._id); setShowHistory(false); }}>
                <p className="text-sm text-white truncate">{conv.title}</p>
                <p className="text-xs text-zinc-500">{new Date(conv.updatedAt).toLocaleDateString()}</p>
              </div>
              <button onClick={() => deleteConversation(conv._id)} className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded transition-all">
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
              </button>
            </div>
          ))}
          <button onClick={() => setShowHistory(false)} className="w-full mt-3 py-2 text-xs text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors">
            Close History
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-zinc-700">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
              msg.sender === 'user'
                ? 'bg-gold-600 text-background-dark rounded-br-md'
                : 'bg-emerald-800/60 border border-gold-500/10 text-text-primary rounded-bl-md'
            }`}>
              {msg.sender === 'ai' ? (
                <div className="prose prose-sm prose-invert max-w-none [&_table]:text-xs [&_th]:px-2 [&_td]:px-2 [&_p]:my-1 [&_ul]:my-1 [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-sm [&_code]:text-xs [&_code]:bg-emerald-800/50 [&_code]:px-1 [&_code]:rounded">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text || '...'}</ReactMarkdown>
                  {msg.isStreaming && <span className="inline-block w-1.5 h-4 bg-gold-400 animate-pulse ml-0.5" />}
                </div>
              ) : (
                <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
              )}
              <div className={`flex items-center gap-2 mt-1.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-between'}`}>
                <span className="text-[10px] opacity-50">{msg.timestamp}</span>
                {msg.sender === 'ai' && msg.text && !msg.isStreaming && (
                  <button onClick={() => copyToClipboard(msg.text, msg.id)} className="opacity-0 hover:opacity-100 transition-opacity p-0.5">
                    {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-text-muted" />}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      {messages.length <= 2 && (
        <div className="px-4 pb-2 flex flex-wrap gap-1.5">
          {suggestions.map((s, i) => (
            <button key={i} onClick={() => { setInput(s); }} className="text-xs px-3 py-1.5 bg-gold-500/10 text-gold-400 border border-gold-500/20 rounded-full hover:bg-gold-500/20 transition-colors">
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="p-3 border-t border-gold-500/15">
        <div className="flex items-center gap-2 bg-emerald-800/50 rounded-xl px-3 py-2 border border-gold-500/10 focus-within:border-gold-500/40 transition-colors">
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask CryptoPilot AI anything..."
            className="flex-1 bg-transparent text-sm text-text-primary placeholder-text-muted outline-none"
            disabled={loading}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="p-2 bg-gold-600 rounded-lg hover:bg-gold-500 disabled:opacity-30 disabled:hover:bg-gold-600 transition-all"
          >
            {loading ? <Loader2 className="w-4 h-4 text-background-dark animate-spin" /> : <Send className="w-4 h-4 text-background-dark" />}
          </button>
        </div>
      </div>
    </div>
  );
};
