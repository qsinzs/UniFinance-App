import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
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
  ShieldCheck,
  Bell,
  BookOpen,
  Users,
  Download,
  Copy,
  Trash,
  List
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '../components/ui/select';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '../components/ui/dialog';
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
    features: ['Unlimited tracking', 'Unlimited budgets', 'Unlimited goals', 'AI insights', 'Advanced analytics', 'CSV Export'],
  },
  {
    id: 'student_premium',
    name: 'Student Premium',
    price: 2.49,
    features: ['All Premium features', 'Student badge', 'Priority support', 'Early access'],
    requiresVerification: true,
  },
];

const UNIVERSITIES = [
  'University of Brighton',
  'University of Manchester',
  'UCL',
  'University of Edinburgh',
  'University of Leeds',
  'University of Birmingham',
  'University of Bristol',
  'University of Nottingham',
];

export default function SettingsPage() {
  const { user, refreshUser, isPremium } = useAuth();
  const [studentEmail, setStudentEmail] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  
  // Guardian links
  const [guardianLinks, setGuardianLinks] = useState([]);
  const [guardianEmail, setGuardianEmail] = useState('');
  const [accessLevel, setAccessLevel] = useState('limited');
  const [creatingLink, setCreatingLink] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  
  // Notifications
  const [notifications, setNotifications] = useState({
    budget_alerts: true,
    bill_reminders: true,
    goal_updates: true,
    weekly_summary: true,
    loan_warnings: true
  });
  
  // Exam mode
  const [examMode, setExamMode] = useState(user?.exam_mode_enabled || false);
  
  // Alerts
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    setNotifications(user?.notification_preferences || {
      budget_alerts: true,
      bill_reminders: true,
      goal_updates: true,
      weekly_summary: true,
      loan_warnings: true
    });
    setExamMode(user?.exam_mode_enabled || false);
    
    // Fetch guardian links
    const fetchLinks = async () => {
      try {
        const res = await axios.get(`${API}/guardian-links`);
        setGuardianLinks(res.data);
      } catch (e) {
        console.error('Failed to fetch guardian links');
      }
    };
    
    // Fetch alerts
    const fetchAlerts = async () => {
      try {
        const res = await axios.get(`${API}/alerts?unread_only=false`);
        setAlerts(res.data.slice(0, 10));
      } catch (e) {
        console.error('Failed to fetch alerts');
      }
    };
    
    fetchLinks();
    fetchAlerts();
  }, [user]);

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
      toast.success('Student email verified!');
      setStudentEmail('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to verify');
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

  const handleExamModeToggle = async () => {
    try {
      await axios.post(`${API}/user/exam-mode`);
      setExamMode(!examMode);
      await refreshUser();
      toast.success(examMode ? 'Exam mode disabled' : 'Exam mode enabled');
    } catch (error) {
      toast.error('Failed to toggle exam mode');
    }
  };

  const handleNotificationUpdate = async (key, value) => {
    const newPrefs = { ...notifications, [key]: value };
    setNotifications(newPrefs);
    try {
      await axios.put(`${API}/user/notifications`, newPrefs);
    } catch (error) {
      toast.error('Failed to update preferences');
    }
  };

  const handleCreateGuardianLink = async (e) => {
    e.preventDefault();
    if (!guardianEmail) {
      toast.error('Please enter guardian email');
      return;
    }

    setCreatingLink(true);
    try {
      await axios.post(`${API}/guardian-links`, {
        guardian_email: guardianEmail,
        access_level: accessLevel
      });
      toast.success('Guardian link created and email sent!');
      setLinkDialogOpen(false);
      setGuardianEmail('');
      // Refresh links
      const res = await axios.get(`${API}/guardian-links`);
      setGuardianLinks(res.data);
    } catch (error) {
      toast.error('Failed to create guardian link');
    } finally {
      setCreatingLink(false);
    }
  };

  const handleDeleteGuardianLink = async (linkId) => {
    try {
      await axios.delete(`${API}/guardian-links/${linkId}`);
      setGuardianLinks(guardianLinks.filter(l => l.link_id !== linkId));
      toast.success('Link deleted');
    } catch (error) {
      toast.error('Failed to delete link');
    }
  };

  const handleExportCSV = async (type) => {
    try {
      const res = await axios.get(`${API}/export/${type}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `unifinance_${type}_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download started!');
    } catch (error) {
      toast.error('Failed to export');
    }
  };

  const handleUniversityUpdate = async (university) => {
    try {
      await axios.put(`${API}/user/university`, { university });
      await refreshUser();
      toast.success('University updated');
    } catch (error) {
      toast.error('Failed to update university');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Sidebar />
      <MobileNav isOpen={mobileNavOpen} setIsOpen={setMobileNavOpen} />
      
      <div className="mobile-nav fixed top-0 left-0 right-0 bg-white border-b-2 border-[#0A0A0A] p-4 z-30 flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)}>
          <List size={24} />
        </Button>
        <span className="font-bold">Settings</span>
        <div className="w-10"></div>
      </div>
      
      <main className="main-content ml-64 p-8 pt-20 md:pt-8" data-testid="settings-page">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-[#A0E7E5] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
                <GearSix size={24} weight="duotone" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Settings</h1>
            </div>
            <p className="text-[#4A4A4A]">Manage your account and preferences</p>
          </div>

          {/* Profile Section */}
          <motion.div 
            className="neo-card p-6 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <User size={24} weight="duotone" /> Profile
            </h2>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 bg-[#FFAEBC] border-2 border-[#0A0A0A] rounded-full flex items-center justify-center text-2xl font-bold overflow-hidden">
                {user?.picture ? (
                  <img src={user.picture} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  user?.name?.charAt(0) || 'U'
                )}
              </div>
              <div>
                <p className="font-bold text-lg">{user?.name || 'User'}</p>
                <p className="text-[#4A4A4A] flex items-center gap-1 text-sm">
                  <Envelope size={14} /> {user?.email}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-xs px-2 py-0.5 rounded border border-[#0A0A0A] font-semibold ${
                    isPremium ? 'bg-[#B4A0FF]' : 'bg-[#E5E5E5]'
                  }`}>
                    {user?.subscription_tier?.toUpperCase() || 'FREE'}
                  </span>
                  {user?.is_student_verified && (
                    <span className="text-xs px-2 py-0.5 rounded border border-[#0A0A0A] bg-[#FBE7C6] font-semibold flex items-center gap-1">
                      <Student size={12} /> VERIFIED
                    </span>
                  )}
                </div>
              </div>
            </div>
            
            {/* University Selector */}
            <div className="mt-4">
              <Label className="font-semibold">University</Label>
              <Select value={user?.university || ''} onValueChange={handleUniversityUpdate}>
                <SelectTrigger className="neo-input mt-1">
                  <SelectValue placeholder="Select your university" />
                </SelectTrigger>
                <SelectContent className="neo-card">
                  {UNIVERSITIES.map((uni) => (
                    <SelectItem key={uni} value={uni}>{uni}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </motion.div>

          {/* Student Verification */}
          {!user?.is_student_verified && (
            <motion.div 
              className="neo-card p-6 mb-6 bg-[#FBE7C6]"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <Student size={24} weight="duotone" /> Student Verification
              </h2>
              <p className="text-[#4A4A4A] mb-4 text-sm">
                Verify your .ac.uk email to get 50% off Premium!
              </p>
              <form onSubmit={handleVerifyStudent} className="flex flex-col sm:flex-row gap-4">
                <Input
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  className="neo-input flex-1"
                  placeholder="your.name@university.ac.uk"
                  required
                />
                <Button type="submit" className="neo-btn text-[#0A0A0A]" disabled={verifying}>
                  {verifying ? 'Verifying...' : 'Verify'}
                </Button>
              </form>
            </motion.div>
          )}

          {/* Exam Mode */}
          <motion.div 
            className={`neo-card p-6 mb-6 ${examMode ? 'bg-[#FBE7C6]' : ''}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <BookOpen size={24} weight="duotone" /> Exam Mode
                </h2>
                <p className="text-[#4A4A4A] text-sm">
                  Restrict non-essential spending reminders during revision
                </p>
              </div>
              <Switch checked={examMode} onCheckedChange={handleExamModeToggle} />
            </div>
          </motion.div>

          {/* Notifications */}
          <motion.div 
            className="neo-card p-6 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Bell size={24} weight="duotone" /> Notifications
            </h2>
            <div className="space-y-4">
              {[
                { key: 'budget_alerts', label: 'Budget Alerts', desc: 'When you exceed budget limits' },
                { key: 'bill_reminders', label: 'Bill Reminders', desc: 'Upcoming bill due dates' },
                { key: 'goal_updates', label: 'Goal Updates', desc: 'Savings goal progress' },
                { key: 'weekly_summary', label: 'Weekly Summary', desc: 'Weekly spending digest' },
                { key: 'loan_warnings', label: 'Loan Warnings', desc: 'When loan money is running low' },
              ].map((item) => (
                <div key={item.key} className="flex justify-between items-center">
                  <div>
                    <p className="font-semibold">{item.label}</p>
                    <p className="text-xs text-[#4A4A4A]">{item.desc}</p>
                  </div>
                  <Switch 
                    checked={notifications[item.key]} 
                    onCheckedChange={(v) => handleNotificationUpdate(item.key, v)} 
                  />
                </div>
              ))}
            </div>
          </motion.div>

          {/* Guardian Access */}
          <motion.div 
            className="neo-card p-6 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Users size={24} weight="duotone" /> Guardian Access
              </h2>
              <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="neo-btn text-[#0A0A0A] text-sm">Share</Button>
                </DialogTrigger>
                <DialogContent className="neo-card max-w-md">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-extrabold">Share with Guardian</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleCreateGuardianLink} className="space-y-4 mt-4">
                    <div>
                      <Label className="font-semibold">Guardian Email</Label>
                      <Input
                        type="email"
                        value={guardianEmail}
                        onChange={(e) => setGuardianEmail(e.target.value)}
                        className="neo-input mt-1"
                        placeholder="parent@example.com"
                        required
                      />
                    </div>
                    <div>
                      <Label className="font-semibold">Access Level</Label>
                      <Select value={accessLevel} onValueChange={setAccessLevel}>
                        <SelectTrigger className="neo-input mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="neo-card">
                          <SelectItem value="limited">Limited (overview only)</SelectItem>
                          <SelectItem value="full">Full (includes savings goals)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="submit" className="neo-btn w-full text-[#0A0A0A]" disabled={creatingLink}>
                      {creatingLink ? 'Creating...' : 'Create & Send Link'}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            
            {guardianLinks.length > 0 ? (
              <div className="space-y-2">
                {guardianLinks.map((link) => (
                  <div key={link.link_id} className="flex justify-between items-center p-3 bg-[#FAF9F6] border-2 border-[#0A0A0A] rounded-lg">
                    <div>
                      <p className="font-semibold text-sm">{link.guardian_email}</p>
                      <p className="text-xs text-[#4A4A4A] capitalize">{link.access_level} access</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          navigator.clipboard.writeText(`${window.location.origin}/guardian/${link.share_token}`);
                          toast.success('Link copied!');
                        }}
                      >
                        <Copy size={18} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteGuardianLink(link.link_id)}
                        className="text-red-600 hover:bg-red-50"
                      >
                        <Trash size={18} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#4A4A4A]">No guardian links created yet</p>
            )}
          </motion.div>

          {/* Export Data */}
          {isPremium && (
            <motion.div 
              className="neo-card p-6 mb-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Download size={24} weight="duotone" /> Export Data
              </h2>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => handleExportCSV('transactions')} className="neo-btn neo-btn-blue text-[#0A0A0A]">
                  <Download size={18} className="mr-1" /> Transactions CSV
                </Button>
                <Button onClick={() => handleExportCSV('summary')} className="neo-btn neo-btn-yellow text-[#0A0A0A]">
                  <Download size={18} className="mr-1" /> Monthly Summary
                </Button>
              </div>
            </motion.div>
          )}

          {/* Subscription */}
          <motion.div 
            className="neo-card p-6 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Crown size={24} weight="duotone" /> Subscription Plans
            </h2>
            
            <div className="grid md:grid-cols-3 gap-4">
              {SUBSCRIPTION_TIERS.map((tier) => {
                const isCurrentPlan = user?.subscription_tier === tier.id;
                
                return (
                  <div 
                    key={tier.id}
                    className={`neo-card p-4 ${isCurrentPlan ? 'border-[#B4A0FF] bg-[#B4A0FF]/10' : ''} ${
                      tier.id === 'student_premium' ? 'bg-[#FBE7C6]' : ''
                    }`}
                  >
                    {isCurrentPlan && (
                      <span className="text-xs font-semibold bg-[#B4A0FF] px-2 py-0.5 rounded border border-[#0A0A0A] mb-2 inline-block">
                        CURRENT
                      </span>
                    )}
                    <h3 className="font-bold">{tier.name}</h3>
                    <div className="flex items-baseline gap-1 my-2">
                      <span className="text-xl font-extrabold flex items-center">
                        <CurrencyGbp size={16} weight="bold" />
                        {tier.price.toFixed(2)}
                      </span>
                      <span className="text-[#4A4A4A] text-xs">/mo</span>
                    </div>
                    
                    <ul className="space-y-1 mb-4 text-xs">
                      {tier.features.slice(0, 4).map((feature, i) => (
                        <li key={i} className="flex items-center gap-1">
                          <CheckCircle size={12} weight="fill" className="text-green-600" />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    {!isCurrentPlan && (
                      <Button
                        onClick={() => handleUpgrade(tier.id)}
                        disabled={upgrading || (tier.id === 'student_premium' && !user?.is_student_verified)}
                        className={`w-full text-xs ${
                          tier.id === 'free' ? 'neo-btn bg-[#E5E5E5]' : 'neo-btn neo-btn-purple'
                        } text-[#0A0A0A]`}
                      >
                        {upgrading ? '...' : tier.id === 'free' ? 'Downgrade' : 'Upgrade'}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Recent Alerts */}
          {alerts.length > 0 && (
            <motion.div 
              className="neo-card p-6 mb-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <h2 className="text-xl font-bold mb-4">Recent Alerts</h2>
              <div className="space-y-2">
                {alerts.map((alert) => (
                  <div key={alert.alert_id} className={`p-3 rounded-lg border-2 border-[#0A0A0A] ${alert.read ? 'bg-[#FAF9F6]' : 'bg-[#FFAEBC]'}`}>
                    <p className="font-semibold text-sm">{alert.message}</p>
                    <p className="text-xs text-[#4A4A4A]">
                      {new Date(alert.created_at).toLocaleDateString('en-GB')}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Security Note */}
          <div className="text-center text-sm text-[#4A4A4A] mt-6">
            <p className="flex items-center justify-center gap-2">
              <ShieldCheck size={18} /> Your data is protected under UK GDPR regulations
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
