import { useState } from 'react';
import { Sidebar } from './Dashboard';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  GearSix, 
  User,
  Student,
  Crown,
  CheckCircle,
  CurrencyGbp,
  Envelope,
  ShieldCheck
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const SUBSCRIPTION_TIERS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    features: ['Basic expense tracking', 'Up to 3 budgets', '1 savings goal', 'Monthly summary'],
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 4.99,
    features: ['Unlimited tracking', 'Unlimited budgets', 'Unlimited goals', 'AI insights', 'Advanced analytics'],
  },
  {
    id: 'student_premium',
    name: 'Student Premium',
    price: 2.49,
    features: ['All Premium features', 'Student badge', 'Priority support', 'Early access'],
    requiresVerification: true,
  },
];

export default function SettingsPage() {
  const { user, refreshUser, isPremium } = useAuth();
  const [studentEmail, setStudentEmail] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [upgrading, setUpgrading] = useState(false);

  const handleVerifyStudent = async (e) => {
    e.preventDefault();
    if (!studentEmail.endsWith('.ac.uk')) {
      toast.error('Please use a valid UK university email (.ac.uk)');
      return;
    }

    setVerifying(true);
    try {
      await axios.post(`${API}/user/verify-student`, { student_email: studentEmail });
      await refreshUser();
      toast.success('Student email verified! You can now access student pricing.');
      setStudentEmail('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to verify student email');
    } finally {
      setVerifying(false);
    }
  };

  const handleUpgrade = async (tier) => {
    if (tier === 'student_premium' && !user?.is_student_verified) {
      toast.error('Please verify your student email first');
      return;
    }

    setUpgrading(true);
    try {
      await axios.post(`${API}/user/upgrade`, { tier });
      await refreshUser();
      toast.success(`Upgraded to ${tier === 'premium' ? 'Premium' : 'Student Premium'}!`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to upgrade');
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Sidebar />
      
      <main className="ml-64 p-8" data-testid="settings-page">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-[#A0E7E5] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
                <GearSix size={24} weight="duotone" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Settings</h1>
            </div>
            <p className="text-[#4A4A4A]">Manage your account and subscription</p>
          </div>

          {/* Profile Section */}
          <motion.div 
            className="neo-card p-6 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            data-testid="profile-section"
          >
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <User size={24} weight="duotone" /> Profile
            </h2>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-[#FFAEBC] border-2 border-[#0A0A0A] rounded-full flex items-center justify-center text-2xl font-bold">
                {user?.picture ? (
                  <img src={user.picture} alt={user.name} className="w-full h-full rounded-full" />
                ) : (
                  user?.name?.charAt(0) || 'U'
                )}
              </div>
              <div>
                <p className="font-bold text-lg">{user?.name || 'User'}</p>
                <p className="text-[#4A4A4A] flex items-center gap-1">
                  <Envelope size={16} /> {user?.email}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-xs px-2 py-0.5 rounded border border-[#0A0A0A] font-semibold ${
                    user?.subscription_tier === 'premium' || user?.subscription_tier === 'student_premium' 
                      ? 'bg-[#B4A0FF]' 
                      : 'bg-[#E5E5E5]'
                  }`}>
                    {user?.subscription_tier?.toUpperCase() || 'FREE'}
                  </span>
                  {user?.is_student_verified && (
                    <span className="text-xs px-2 py-0.5 rounded border border-[#0A0A0A] bg-[#FBE7C6] font-semibold flex items-center gap-1">
                      <Student size={12} /> VERIFIED STUDENT
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Student Verification Section */}
          {!user?.is_student_verified && (
            <motion.div 
              className="neo-card p-6 mb-6 bg-[#FBE7C6]"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              data-testid="student-verification-section"
            >
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <Student size={24} weight="duotone" /> Student Verification
              </h2>
              <p className="text-[#4A4A4A] mb-4">
                Verify your UK university email to get 50% off Premium!
              </p>
              <form onSubmit={handleVerifyStudent} className="flex gap-4">
                <div className="flex-1">
                  <Input
                    type="email"
                    value={studentEmail}
                    onChange={(e) => setStudentEmail(e.target.value)}
                    className="neo-input"
                    placeholder="your.name@university.ac.uk"
                    required
                    data-testid="student-email-input"
                  />
                </div>
                <Button 
                  type="submit" 
                  className="neo-btn text-[#0A0A0A]"
                  disabled={verifying}
                  data-testid="verify-student-btn"
                >
                  {verifying ? 'Verifying...' : 'Verify'}
                </Button>
              </form>
              <p className="text-xs text-[#4A4A4A] mt-2">
                Must be a valid UK university email ending in .ac.uk
              </p>
            </motion.div>
          )}

          {/* Subscription Section */}
          <motion.div 
            className="neo-card p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            data-testid="subscription-section"
          >
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Crown size={24} weight="duotone" /> Subscription Plans
            </h2>
            
            <div className="grid md:grid-cols-3 gap-4">
              {SUBSCRIPTION_TIERS.map((tier) => {
                const isCurrentPlan = user?.subscription_tier === tier.id;
                const canUpgrade = !isCurrentPlan && (tier.id !== 'student_premium' || user?.is_student_verified);
                
                return (
                  <div 
                    key={tier.id}
                    className={`neo-card p-4 ${isCurrentPlan ? 'border-[#B4A0FF] bg-[#B4A0FF]/10' : ''} ${
                      tier.id === 'student_premium' ? 'bg-[#FBE7C6]' : ''
                    }`}
                    data-testid={`plan-${tier.id}`}
                  >
                    {isCurrentPlan && (
                      <span className="text-xs font-semibold bg-[#B4A0FF] px-2 py-0.5 rounded border border-[#0A0A0A] mb-2 inline-block">
                        CURRENT PLAN
                      </span>
                    )}
                    <h3 className="font-bold text-lg">{tier.name}</h3>
                    <div className="flex items-baseline gap-1 my-2">
                      <span className="text-2xl font-extrabold flex items-center">
                        <CurrencyGbp size={20} weight="bold" />
                        {tier.price.toFixed(2)}
                      </span>
                      <span className="text-[#4A4A4A] text-sm">/month</span>
                    </div>
                    
                    <ul className="space-y-1 mb-4">
                      {tier.features.map((feature, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm">
                          <CheckCircle size={14} weight="fill" className="text-green-600" />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    {!isCurrentPlan && (
                      <Button
                        onClick={() => handleUpgrade(tier.id)}
                        disabled={upgrading || (tier.id === 'student_premium' && !user?.is_student_verified)}
                        className={`w-full text-sm ${
                          tier.id === 'free' 
                            ? 'neo-btn bg-[#E5E5E5]' 
                            : tier.id === 'student_premium'
                              ? 'neo-btn bg-[#0A0A0A] text-white'
                              : 'neo-btn neo-btn-purple'
                        } text-[#0A0A0A]`}
                        data-testid={`upgrade-${tier.id}-btn`}
                      >
                        {upgrading ? 'Processing...' : tier.id === 'free' ? 'Downgrade' : 'Upgrade'}
                      </Button>
                    )}

                    {tier.id === 'student_premium' && !user?.is_student_verified && (
                      <p className="text-xs text-[#4A4A4A] mt-2 text-center">
                        Verify student email first
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Security Note */}
          <motion.div 
            className="mt-6 text-center text-sm text-[#4A4A4A]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <p className="flex items-center justify-center gap-2">
              <ShieldCheck size={18} /> Your data is protected under UK GDPR regulations
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
