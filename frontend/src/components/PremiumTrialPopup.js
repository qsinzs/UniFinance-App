import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Crown, X, Sparkle } from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import axios from 'axios';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PremiumTrialPopup() {
  const { user, refreshUser } = useAuth();
  const [show, setShow] = useState(false);
  const [activating, setActivating] = useState(false);

  useEffect(() => {
    // Only show for free tier users, once per session
    if (!user || user.subscription_tier !== 'free') return;
    if (user.trial_used) return;
    
    const shown = sessionStorage.getItem('premium_popup_shown');
    if (shown) return;

    // Show after a 5-second delay
    const timer = setTimeout(() => {
      setShow(true);
      sessionStorage.setItem('premium_popup_shown', 'true');
    }, 5000);

    return () => clearTimeout(timer);
  }, [user]);

  const handleActivate = async () => {
    setActivating(true);
    try {
      await axios.post(`${API}/premium-trial`);
      toast.success('Premium trial activated for 24 hours!');
      await refreshUser();
      setShow(false);
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to activate trial');
    } finally {
      setActivating(false);
    }
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 100, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 100, scale: 0.9 }}
          transition={{ type: 'spring', damping: 20, stiffness: 200 }}
          className="fixed bottom-6 right-6 z-50 w-[340px] max-w-[calc(100vw-2rem)]"
          data-testid="premium-trial-popup"
        >
          <div className="neo-card p-5 bg-gradient-to-br from-[#CDB4DB] to-[#B4A0FF] relative overflow-hidden">
            {/* Close button */}
            <button
              onClick={() => setShow(false)}
              className="absolute top-3 right-3 w-7 h-7 bg-white/80 rounded-full flex items-center justify-center hover:bg-white transition-colors border border-[#0A0A0A]"
              data-testid="close-premium-popup"
            >
              <X size={14} weight="bold" />
            </button>

            {/* Content */}
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 bg-[#FBE7C6] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center flex-shrink-0">
                <Crown size={22} weight="fill" />
              </div>
              <div>
                <p className="font-extrabold text-[#0A0A0A]">Try Premium Free!</p>
                <p className="text-xs text-[#2A2A2A] mt-0.5">Get 24 hours of full access</p>
              </div>
            </div>

            <div className="space-y-1.5 mb-4 text-xs">
              {[
                'AI Budget Coach',
                'Smart Financial Insights',
                'Society Group Budgets',
                'Academic-Finance Correlation',
                'CSV Export & More',
              ].map((feature) => (
                <div key={feature} className="flex items-center gap-2">
                  <Sparkle size={12} weight="fill" className="text-[#0A0A0A]" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            <Button
              onClick={handleActivate}
              disabled={activating}
              className="w-full neo-card bg-[#B4F8C8] hover:bg-[#98D8AA] text-[#0A0A0A] font-bold text-sm"
              data-testid="activate-trial-btn"
            >
              {activating ? 'Activating...' : 'Activate Free Trial'}
            </Button>

            <p className="text-[10px] text-center text-[#3A3A3A] mt-2">No card required. Auto-expires in 24h.</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
