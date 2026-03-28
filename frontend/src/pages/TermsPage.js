import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import axios from 'axios';
import { 
  Scroll, 
  List,
  CheckCircle,
  Warning,
  ShieldCheck
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function TermsPage() {
  const [terms, setTerms] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    const fetchTerms = async () => {
      try {
        const res = await axios.get(`${API}/legal/terms`);
        setTerms(res.data);
      } catch (e) {
        console.error('Failed to fetch terms');
      } finally {
        setLoading(false);
      }
    };
    fetchTerms();
  }, []);

  const handleAccept = async () => {
    setAccepting(true);
    try {
      await axios.post(`${API}/legal/accept-terms`);
      toast.success('Terms accepted');
      setAccepted(true);
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to accept terms');
    } finally {
      setAccepting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Sidebar />
      <MobileNav isOpen={mobileNavOpen} setIsOpen={setMobileNavOpen} />

      <main className="md:ml-64 p-4 md:p-8">
        <div className="flex items-center gap-3 mb-2 md:hidden">
          <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)} data-testid="mobile-nav-toggle">
            <List size={24} />
          </Button>
        </div>

        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
            <Scroll size={32} weight="duotone" /> Terms of Service
          </h1>
          {terms && <p className="text-[#4A4A4A] text-sm mt-1">Version {terms.version} - Last updated: {terms.last_updated}</p>}
        </div>

        {loading ? (
          <div className="neo-card p-8 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-[#0A0A0A] border-t-transparent rounded-full mx-auto mb-4"></div>
          </div>
        ) : terms ? (
          <div className="space-y-6">
            {/* Key Points Banner */}
            <div className="neo-card p-5 bg-[#FFAEBC]">
              <h2 className="font-extrabold flex items-center gap-2 mb-3"><Warning size={20} weight="fill" /> Key Points</h2>
              <div className="space-y-2" data-testid="terms-key-points">
                {terms.key_points?.map((point, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <ShieldCheck size={16} className="flex-shrink-0 mt-0.5" weight="bold" />
                    <p className="text-sm font-semibold">{point}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Full Terms */}
            <div className="neo-card p-6" data-testid="terms-content">
              <div className="prose prose-sm max-w-none">
                {terms.terms?.split('\n').map((line, i) => {
                  if (line.startsWith('# ')) return <h1 key={i} className="text-xl font-extrabold mt-6 mb-3">{line.replace('# ', '')}</h1>;
                  if (line.startsWith('## ')) return <h2 key={i} className="text-lg font-bold mt-5 mb-2">{line.replace('## ', '')}</h2>;
                  if (line.startsWith('### ')) return <h3 key={i} className="text-base font-semibold mt-4 mb-1">{line.replace('### ', '')}</h3>;
                  if (line.startsWith('- ')) return <li key={i} className="ml-4 text-sm mb-1">{line.replace('- ', '').replace(/\*\*(.*?)\*\*/g, '$1')}</li>;
                  if (line.startsWith('---')) return <hr key={i} className="my-4 border-[#0A0A0A]" />;
                  if (line.trim() === '') return <br key={i} />;
                  // Handle bold text
                  const parts = line.split(/\*\*(.*?)\*\*/g);
                  return (
                    <p key={i} className="text-sm mb-1">
                      {parts.map((part, j) => j % 2 === 1 ? <strong key={j}>{part}</strong> : part)}
                    </p>
                  );
                })}
              </div>
            </div>

            {/* Accept Button */}
            {!accepted ? (
              <div className="neo-card p-5 flex items-center justify-between flex-wrap gap-4 bg-[#FBE7C6]">
                <div>
                  <p className="font-semibold">Accept Terms of Service</p>
                  <p className="text-xs text-[#4A4A4A]">By clicking accept, you agree to all terms above including the no refund policy.</p>
                </div>
                <Button 
                  onClick={handleAccept} 
                  disabled={accepting} 
                  className="neo-card bg-[#B4F8C8] hover:bg-[#98D8AA] text-[#0A0A0A] gap-2"
                  data-testid="accept-terms-btn"
                >
                  {accepting ? 'Accepting...' : <><CheckCircle size={18} weight="bold" /> Accept Terms</>}
                </Button>
              </div>
            ) : (
              <div className="neo-card p-5 flex items-center gap-3 bg-[#B4F8C8]" data-testid="terms-accepted-banner">
                <CheckCircle size={24} weight="fill" className="text-green-700" />
                <p className="font-semibold">Terms accepted. Thank you!</p>
              </div>
            )}
          </div>
        ) : (
          <div className="neo-card p-8 text-center">
            <p className="text-[#4A4A4A]">Failed to load terms of service.</p>
          </div>
        )}
      </main>
    </div>
  );
}
