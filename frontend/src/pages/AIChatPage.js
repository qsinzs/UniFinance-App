import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Sidebar, MobileNav } from './Dashboard';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  ChatCircle, 
  PaperPlaneRight,
  Sparkle,
  CurrencyGbp,
  Lock,
  Robot,
  User,
  List
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AIChatPage() {
  const { user, isPremium } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!isPremium) return;
      try {
        const res = await axios.get(`${API}/ai/chat-history?limit=20`);
        const history = res.data.map(h => ([
          { role: 'user', content: h.user_message },
          { role: 'ai', content: h.ai_response }
        ])).flat();
        setMessages(history);
      } catch (e) {
        console.error('Failed to fetch chat history');
      }
    };
    fetchHistory();
  }, [isPremium]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      const res = await axios.post(`${API}/ai/chat`, { message: userMessage });
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: res.data.response,
        suggestions: res.data.suggestions,
        context: res.data.financial_context
      }]);
    } catch (error) {
      if (error.response?.status === 403) {
        toast.error('Premium feature - please upgrade to access AI Coach');
      } else {
        toast.error('Failed to get response');
        setMessages(prev => [...prev, { role: 'ai', content: 'Sorry, I encountered an error. Please try again.' }]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestion = (suggestion) => {
    setInput(suggestion);
  };

  const quickPrompts = [
    "How can I save more money this month?",
    "What's my biggest spending category?",
    "Help me create a savings plan",
    "Tips for eating cheaply as a student"
  ];

  if (!isPremium) {
    return (
      <div className="min-h-screen bg-[#FAF9F6]">
        <Sidebar />
        <MobileNav isOpen={mobileNavOpen} setIsOpen={setMobileNavOpen} />
        
        <div className="mobile-nav fixed top-0 left-0 right-0 bg-white border-b-2 border-[#0A0A0A] p-4 z-30 flex items-center justify-between">
          <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)}>
            <List size={24} />
          </Button>
          <span className="font-bold">AI Budget Coach</span>
          <div className="w-10"></div>
        </div>
        
        <main className="main-content ml-64 p-8 pt-20 md:pt-8">
          <div className="max-w-2xl mx-auto">
            <motion.div 
              className="neo-card p-8 text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="w-20 h-20 bg-[#B4A0FF] border-2 border-[#0A0A0A] rounded-full flex items-center justify-center mx-auto mb-6">
                <Lock size={40} weight="duotone" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-4">
                AI Budget Coach is Premium
              </h1>
              <p className="text-[#4A4A4A] mb-6 max-w-md mx-auto">
                Get personalized budgeting advice from our AI coach trained specifically for UK university students.
              </p>
              
              <div className="neo-card p-6 bg-[#FAF9F6] mb-6 text-left">
                <h3 className="font-bold mb-3">With AI Budget Coach:</h3>
                <ul className="space-y-2">
                  {[
                    'Chat about your finances anytime',
                    'Get personalized saving tips',
                    'Understand your spending patterns',
                    'Plan for exam season expenses',
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <ChatCircle size={18} weight="fill" className="text-[#B4A0FF]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link to="/settings">
                <Button className="neo-btn neo-btn-purple text-[#0A0A0A]">
                  Upgrade to Premium
                </Button>
              </Link>
            </motion.div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Sidebar />
      <MobileNav isOpen={mobileNavOpen} setIsOpen={setMobileNavOpen} />
      
      <div className="mobile-nav fixed top-0 left-0 right-0 bg-white border-b-2 border-[#0A0A0A] p-4 z-30 flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)}>
          <List size={24} />
        </Button>
        <span className="font-bold">AI Budget Coach</span>
        <div className="w-10"></div>
      </div>
      
      <main className="main-content ml-64 p-8 pt-20 md:pt-8 h-screen flex flex-col" data-testid="ai-chat-page">
        <div className="max-w-3xl mx-auto flex-1 flex flex-col w-full">
          {/* Header */}
          <div className="mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-[#B4A0FF] border-2 border-[#0A0A0A] rounded-full flex items-center justify-center">
                <Robot size={28} weight="duotone" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">AI Budget Coach</h1>
                <p className="text-sm text-[#4A4A4A]">Your personal financial advisor</p>
              </div>
            </div>
          </div>

          {/* Chat Area */}
          <div className="flex-1 neo-card p-4 overflow-y-auto mb-4" style={{ maxHeight: 'calc(100vh - 320px)' }}>
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6">
                <Sparkle size={48} className="text-[#B4A0FF] mb-4" weight="duotone" />
                <h3 className="font-bold text-lg mb-2">How can I help you today?</h3>
                <p className="text-[#4A4A4A] text-sm mb-4">Ask me anything about budgeting, saving, or managing your student finances.</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {quickPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestion(prompt)}
                      className="text-sm px-3 py-2 bg-[#FAF9F6] border-2 border-[#0A0A0A] rounded-lg hover:bg-[#B4A0FF] transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div className={`chat-bubble ${msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}`}>
                      <div className="flex items-start gap-2">
                        <div className={`w-8 h-8 rounded-full border-2 border-[#0A0A0A] flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-white' : 'bg-white'}`}>
                          {msg.role === 'user' ? <User size={16} /> : <Robot size={16} />}
                        </div>
                        <div className="flex-1">
                          <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                          {msg.context && (
                            <div className="mt-2 p-2 bg-white/50 rounded text-xs">
                              <p>Income: £{msg.context.income?.toFixed(2)} | Expenses: £{msg.context.expenses?.toFixed(2)} | Balance: £{msg.context.balance?.toFixed(2)}</p>
                            </div>
                          )}
                          {msg.suggestions && msg.suggestions.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {msg.suggestions.map((s, i) => (
                                <button
                                  key={i}
                                  onClick={() => handleSuggestion(s)}
                                  className="text-xs px-2 py-1 bg-white border border-[#0A0A0A] rounded hover:bg-[#FAF9F6]"
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="chat-bubble chat-bubble-ai">
                      <div className="flex items-center gap-2">
                        <div className="animate-spin w-4 h-4 border-2 border-[#0A0A0A] border-t-transparent rounded-full"></div>
                        <span className="text-sm">Thinking...</span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input Area */}
          <form onSubmit={handleSend} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your finances..."
              className="neo-input flex-1"
              disabled={loading}
              data-testid="chat-input"
            />
            <Button 
              type="submit" 
              className="neo-btn neo-btn-purple text-[#0A0A0A]"
              disabled={loading || !input.trim()}
              data-testid="send-button"
            >
              <PaperPlaneRight size={20} weight="fill" />
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
