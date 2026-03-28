import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Heart,
  Coffee,
  ForkKnife,
  BookOpen,
  CalendarBlank,
  CheckCircle,
  List,
  CurrencyGbp
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const packageIcons = {
  coffee: Coffee,
  lunch: ForkKnife,
  textbook: BookOpen,
  month: CalendarBlank,
};

const packageColors = {
  coffee: '#FBE7C6',
  lunch: '#FFAEBC',
  textbook: '#A0E7E5',
  month: '#CDB4DB',
};

export default function DonatePage() {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [polling, setPolling] = useState(false);

  useEffect(() => {
    const fetchPackages = async () => {
      try {
        const res = await axios.get(`${API}/donations/packages`);
        setPackages(res.data);
      } catch (e) {
        console.error('Failed to fetch packages');
      } finally {
        setLoading(false);
      }
    };
    fetchPackages();
  }, []);

  // Check for payment return
  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (sessionId && !polling) {
      setPolling(true);
      pollPaymentStatus(sessionId, 0);
    }
  }, [searchParams]);

  const pollPaymentStatus = async (sessionId, attempts) => {
    if (attempts >= 5) {
      setPaymentStatus({ type: 'timeout', message: 'Payment status check timed out. Please check your email for confirmation.' });
      setPolling(false);
      return;
    }

    try {
      const res = await axios.get(`${API}/donations/status/${sessionId}`);
      if (res.data.payment_status === 'paid') {
        setPaymentStatus({ type: 'success', message: 'Thank you for your donation! Your support keeps UniFinance free for students.' });
        setPolling(false);
        return;
      } else if (res.data.status === 'expired') {
        setPaymentStatus({ type: 'error', message: 'Payment session expired. Please try again.' });
        setPolling(false);
        return;
      }
      
      setPaymentStatus({ type: 'pending', message: 'Processing your payment...' });
      setTimeout(() => pollPaymentStatus(sessionId, attempts + 1), 2000);
    } catch (e) {
      setPaymentStatus({ type: 'error', message: 'Error checking payment status.' });
      setPolling(false);
    }
  };

  const handleDonate = async (packageId) => {
    setProcessing(packageId);
    try {
      const res = await axios.post(`${API}/donations/checkout`, {
        package_id: packageId,
        origin_url: window.location.origin
      });
      if (res.data.url) {
        window.location.href = res.data.url;
      }
    } catch (e) {
      toast.error('Failed to start checkout');
    } finally {
      setProcessing(null);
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

        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-[#FFAEBC] border-2 border-[#0A0A0A] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-[4px_4px_0px_0px_rgba(10,10,10,1)]">
              <Heart size={32} weight="duotone" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Support UniFinance</h1>
            <p className="text-[#4A4A4A] mt-2 max-w-md mx-auto">
              UniFinance is built by students, for students. Your donations help us keep the platform free and add new features.
            </p>
          </div>

          {/* Payment Status Banner */}
          {paymentStatus && (
            <motion.div 
              initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}}
              className={`neo-card p-5 mb-6 text-center ${
                paymentStatus.type === 'success' ? 'bg-[#B4F8C8]' : 
                paymentStatus.type === 'error' ? 'bg-[#FFAEBC]' : 'bg-[#FBE7C6]'
              }`}
              data-testid="payment-status-banner"
            >
              {paymentStatus.type === 'success' && <CheckCircle size={32} weight="fill" className="mx-auto mb-2 text-green-700" />}
              <p className="font-semibold">{paymentStatus.message}</p>
            </motion.div>
          )}

          {/* Why Donate */}
          <div className="neo-card p-6 bg-[#FBE7C6] mb-6">
            <h2 className="font-extrabold text-lg mb-3">Where Your Money Goes</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { text: 'Server costs to keep the app running', icon: '1' },
                { text: 'AI features for budget coaching', icon: '2' },
                { text: 'New features requested by students', icon: '3' },
                { text: 'Keeping UniFinance 100% ad-free', icon: '4' },
              ].map((item) => (
                <div key={item.icon} className="flex items-start gap-3">
                  <div className="w-7 h-7 bg-white border-2 border-[#0A0A0A] rounded-full flex items-center justify-center font-extrabold text-xs flex-shrink-0">{item.icon}</div>
                  <p className="text-sm">{item.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Donation Packages */}
          {loading ? (
            <div className="neo-card p-8 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-[#0A0A0A] border-t-transparent rounded-full mx-auto"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" data-testid="donation-packages">
              {packages.map((pkg, i) => {
                const Icon = packageIcons[pkg.id] || Heart;
                const color = packageColors[pkg.id] || '#FBE7C6';
                return (
                  <motion.div
                    key={pkg.id}
                    initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*0.08}}
                    className="neo-card p-6 text-center hover:shadow-[6px_6px_0px_0px_rgba(10,10,10,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all"
                    style={{background: color}}
                    data-testid={`donation-card-${pkg.id}`}
                  >
                    <Icon size={36} weight="duotone" className="mx-auto mb-3" />
                    <p className="font-extrabold text-lg">{pkg.name}</p>
                    <p className="text-3xl font-extrabold my-3 flex items-center justify-center gap-1">
                      <CurrencyGbp size={24} />{pkg.amount.toFixed(2)}
                    </p>
                    <Button
                      onClick={() => handleDonate(pkg.id)}
                      disabled={processing === pkg.id}
                      className="w-full neo-card bg-white hover:bg-[#FAF9F6] text-[#0A0A0A] font-bold"
                      data-testid={`donate-btn-${pkg.id}`}
                    >
                      {processing === pkg.id ? 'Processing...' : 'Donate'}
                    </Button>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Thank You Note */}
          <div className="text-center mt-8 mb-4">
            <p className="text-sm text-[#4A4A4A]">
              Every penny helps. Thank you for supporting student financial wellbeing.
            </p>
            <p className="text-xs text-[#6A6A6A] mt-2">Payments processed securely via Stripe</p>
          </div>
        </div>
      </main>
    </div>
  );
}
