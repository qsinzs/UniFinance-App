import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sidebar, MobileNav } from './Dashboard';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Sparkle, 
  Lightning,
  ChatCircleDots,
  CurrencyGbp,
  Lock,
  List
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function InsightsPage() {
  const { user, isPremium } = useAuth();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState(null);
  const [context, setContext] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleAskAI = async (e) => {
    e.preventDefault();
    if (!question.trim()) {
      toast.error('Please enter a question');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/ai/insights`, { question });
      setInsight(response.data.insight);
      setContext(response.data.context);
    } catch (error) {
      if (error.response?.status === 403) {
        toast.error('This is a premium feature. Please upgrade to access AI insights.');
      } else {
        toast.error('Failed to get AI insights');
      }
    } finally {
      setLoading(false);
    }
  };

  const quickQuestions = [
    "How can I reduce my food spending?",
    "What's my biggest expense category?",
    "Give me tips to save more money this month",
    "Am I spending too much on entertainment?",
  ];

  if (!isPremium) {
    return (
      <div className="min-h-screen bg-[#FAF9F6]">
        <Sidebar />
        <MobileNav isOpen={mobileNavOpen} setIsOpen={setMobileNavOpen} />
        
        <main className="md:ml-64 p-4 md:p-8" data-testid="insights-page-locked">
          <div className="flex items-center gap-3 mb-2 md:hidden">
            <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)} data-testid="mobile-nav-toggle">
              <List size={24} />
            </Button>
          </div>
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
                AI Insights is a Premium Feature
              </h1>
              <p className="text-[#4A4A4A] mb-6 max-w-md mx-auto">
                Get personalized budgeting advice, spending analysis, and smart savings recommendations powered by AI.
              </p>
              
              <div className="neo-card p-6 bg-[#FAF9F6] mb-6 text-left">
                <h3 className="font-bold mb-3">With AI Insights, you can:</h3>
                <ul className="space-y-2">
                  {[
                    'Get personalized spending advice',
                    'Understand your financial habits',
                    'Receive smart savings tips',
                    'Ask any budgeting question',
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Sparkle size={18} weight="fill" className="text-[#B4A0FF]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/settings">
                  <Button className="neo-btn neo-btn-purple text-[#0A0A0A]" data-testid="upgrade-btn">
                    Upgrade to Premium - £4.99/mo
                  </Button>
                </Link>
                {!user?.is_student_verified && (
                  <Link to="/settings">
                    <Button className="neo-btn bg-[#FBE7C6] text-[#0A0A0A]" data-testid="student-upgrade-btn">
                      Student? Get 50% Off
                    </Button>
                  </Link>
                )}
              </div>

              <img
                src="https://static.prod-images.emergentagent.com/jobs/70d58a3c-0d12-437f-9313-14832ce95456/images/a3e2993f2f28741dc257742059dde4b019d402b66f226e735adf7c4b040cbbd0.png"
                alt="AI Insights"
                className="w-48 h-48 mx-auto mt-8 rounded-lg border-2 border-[#0A0A0A]"
              />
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
      
      <main className="md:ml-64 p-4 md:p-8" data-testid="insights-page">
        <div className="flex items-center gap-3 mb-2 md:hidden">
          <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)} data-testid="mobile-nav-toggle">
            <List size={24} />
          </Button>
        </div>
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-[#B4A0FF] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
                <Sparkle size={24} weight="fill" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">AI Insights</h1>
            </div>
            <p className="text-[#4A4A4A]">Get personalized budgeting advice powered by AI</p>
          </div>

          {/* Context Summary */}
          {context && (
            <motion.div 
              className="grid grid-cols-3 gap-4 mb-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="neo-card p-4 bg-[#B4F8C8]">
                <p className="text-sm text-[#4A4A4A]">Monthly Income</p>
                <p className="text-xl font-extrabold flex items-center">
                  <CurrencyGbp size={18} weight="bold" />
                  {context.income?.toFixed(2) || '0.00'}
                </p>
              </div>
              <div className="neo-card p-4 bg-[#FFAEBC]">
                <p className="text-sm text-[#4A4A4A]">Monthly Expenses</p>
                <p className="text-xl font-extrabold flex items-center">
                  <CurrencyGbp size={18} weight="bold" />
                  {context.expenses?.toFixed(2) || '0.00'}
                </p>
              </div>
              <div className="neo-card p-4 bg-[#A0E7E5]">
                <p className="text-sm text-[#4A4A4A]">Categories</p>
                <p className="text-xl font-extrabold">
                  {Object.keys(context.categories || {}).length}
                </p>
              </div>
            </motion.div>
          )}

          {/* Ask Form */}
          <motion.div 
            className="neo-card p-6 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <form onSubmit={handleAskAI} className="flex gap-4">
              <div className="flex-1 relative">
                <ChatCircleDots size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4A4A4A]" />
                <Input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="neo-input pl-10"
                  placeholder="Ask anything about your finances..."
                  disabled={loading}
                  data-testid="ai-question-input"
                />
              </div>
              <Button 
                type="submit" 
                className="neo-btn neo-btn-purple text-[#0A0A0A]"
                disabled={loading}
                data-testid="ask-ai-btn"
              >
                {loading ? (
                  <div className="animate-spin w-5 h-5 border-2 border-[#0A0A0A] border-t-transparent rounded-full" />
                ) : (
                  <>
                    <Lightning size={20} weight="fill" className="mr-1" /> Ask AI
                  </>
                )}
              </Button>
            </form>

            {/* Quick Questions */}
            <div className="mt-4">
              <p className="text-sm text-[#4A4A4A] mb-2">Quick questions:</p>
              <div className="flex flex-wrap gap-2">
                {quickQuestions.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => setQuestion(q)}
                    className="text-sm px-3 py-1.5 bg-[#FAF9F6] border-2 border-[#0A0A0A] rounded-full hover:bg-[#B4A0FF] transition-colors"
                    data-testid={`quick-q-${i}`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* AI Response */}
          {insight && (
            <motion.div 
              className="neo-card p-6 bg-[#B4A0FF]"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              data-testid="ai-response"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-white border-2 border-[#0A0A0A] rounded-full flex items-center justify-center flex-shrink-0">
                  <Sparkle size={20} weight="fill" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold mb-2">AI Advisor</p>
                  <div className="prose prose-sm">
                    <p className="whitespace-pre-wrap text-[#0A0A0A]">{insight}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Empty State */}
          {!insight && !loading && (
            <motion.div 
              className="neo-card p-12 text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Sparkle size={64} className="mx-auto mb-4 text-[#B4A0FF]" />
              <h3 className="text-xl font-bold mb-2">Ask me anything!</h3>
              <p className="text-[#4A4A4A]">
                I'll analyze your spending patterns and give you personalized advice.
              </p>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
