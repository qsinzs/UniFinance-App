import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Gift, 
  Copy,
  UserPlus,
  Crown,
  CheckCircle,
  List,
  Ticket,
  Users
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ReferralPage() {
  const { user } = useAuth();
  const [referralData, setReferralData] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [applyCode, setApplyCode] = useState('');
  const [applying, setApplying] = useState(false);

  const fetchData = async () => {
    try {
      const [codeRes, statsRes] = await Promise.all([
        axios.get(`${API}/referral/code`),
        axios.get(`${API}/referral/stats`)
      ]);
      setReferralData(codeRes.data);
      setStats(statsRes.data);
    } catch (e) {
      console.error('Failed to fetch referral data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const copyCode = () => {
    if (referralData?.referral_code) {
      navigator.clipboard.writeText(referralData.referral_code);
      toast.success('Referral code copied!');
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (!applyCode) return;
    setApplying(true);
    try {
      const res = await axios.post(`${API}/referral/apply`, { referral_code: applyCode });
      toast.success(res.data.message);
      setApplyCode('');
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to apply code');
    } finally {
      setApplying(false);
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
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Referral Programme</h1>
          <p className="text-[#4A4A4A] text-sm mt-1">Invite friends & earn free months</p>
        </div>

        {loading ? (
          <div className="neo-card p-8 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-[#0A0A0A] border-t-transparent rounded-full mx-auto mb-4"></div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* How it works */}
            <div className="neo-card p-6 bg-[#FBE7C6]">
              <h2 className="font-extrabold text-lg mb-4 flex items-center gap-2"><Gift size={22} weight="duotone" /> How It Works</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-white border-2 border-[#0A0A0A] rounded-full flex items-center justify-center font-extrabold text-sm flex-shrink-0">1</div>
                  <div>
                    <p className="font-semibold text-sm">Share your code</p>
                    <p className="text-xs text-[#4A4A4A]">Give your unique referral code to friends</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-white border-2 border-[#0A0A0A] rounded-full flex items-center justify-center font-extrabold text-sm flex-shrink-0">2</div>
                  <div>
                    <p className="font-semibold text-sm">They sign up & subscribe</p>
                    <p className="text-xs text-[#4A4A4A]">They get <strong>2 months for the price of 1</strong></p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-white border-2 border-[#0A0A0A] rounded-full flex items-center justify-center font-extrabold text-sm flex-shrink-0">3</div>
                  <div>
                    <p className="font-semibold text-sm">You earn a free month</p>
                    <p className="text-xs text-[#4A4A4A]">When they get Student Premium, you get <strong>1 month free</strong></p>
                  </div>
                </div>
              </div>
            </div>

            {/* Your Referral Code */}
            <div className="neo-card p-6">
              <h2 className="font-extrabold text-lg mb-4 flex items-center gap-2"><Ticket size={22} /> Your Referral Code</h2>
              {referralData?.referral_code ? (
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex-1 min-w-0 flex items-center gap-2 p-4 bg-[#B4F8C8] rounded-lg border-2 border-[#0A0A0A]">
                    <code className="text-xl font-mono font-extrabold tracking-widest" data-testid="referral-code">{referralData.referral_code}</code>
                  </div>
                  <Button onClick={copyCode} className="neo-card bg-[#A0E7E5] hover:bg-[#87CEEB] text-[#0A0A0A] gap-2" data-testid="copy-referral-code">
                    <Copy size={18} /> Copy
                  </Button>
                </div>
              ) : (
                <p className="text-[#4A4A4A]">Loading your referral code...</p>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="neo-card p-5 bg-[#CDB4DB]">
                <Users size={24} weight="duotone" className="mb-2" />
                <p className="text-2xl font-extrabold" data-testid="referral-uses">{stats?.uses || 0}</p>
                <p className="text-sm text-[#4A4A4A]">Friends Referred</p>
              </motion.div>
              <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.1}} className="neo-card p-5 bg-[#B4F8C8]">
                <Crown size={24} weight="duotone" className="mb-2" />
                <p className="text-2xl font-extrabold" data-testid="rewards-earned">{stats?.rewards_earned || 0}</p>
                <p className="text-sm text-[#4A4A4A]">Rewards Earned</p>
              </motion.div>
              <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.2}} className="neo-card p-5 bg-[#A0E7E5]">
                <Gift size={24} weight="duotone" className="mb-2" />
                <p className="text-2xl font-extrabold" data-testid="free-months">{stats?.free_months || 0}</p>
                <p className="text-sm text-[#4A4A4A]">Free Months</p>
              </motion.div>
            </div>

            {/* Apply a code */}
            {!user?.referred_by && (
              <div className="neo-card p-6">
                <h2 className="font-extrabold text-lg mb-4 flex items-center gap-2"><UserPlus size={22} /> Have a Referral Code?</h2>
                <form onSubmit={handleApply} className="flex gap-3 flex-wrap" data-testid="apply-referral-form">
                  <Input 
                    value={applyCode} 
                    onChange={e => setApplyCode(e.target.value)} 
                    placeholder="Enter referral code" 
                    className="flex-1 min-w-[200px]"
                    data-testid="apply-referral-input"
                  />
                  <Button type="submit" disabled={applying} className="neo-card bg-[#FFAEBC] hover:bg-[#FFB6C1] text-[#0A0A0A]" data-testid="submit-apply-referral">
                    {applying ? 'Applying...' : 'Apply Code'}
                  </Button>
                </form>
                <p className="text-xs text-[#4A4A4A] mt-2">You'll get 2 months for the price of 1 on your first subscription!</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
