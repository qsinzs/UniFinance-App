import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  House, 
  Receipt, 
  ChartPie, 
  PiggyBank, 
  Sparkle, 
  GearSix,
  SignOut,
  CaretUp,
  CaretDown,
  Plus,
  TrendUp,
  TrendDown,
  CurrencyGbp,
  Calendar,
  UsersThree,
  Tag,
  MapPin,
  ChatCircle,
  Bell,
  Warning,
  List,
  X,
  BookOpen,
  GraduationCap,
  FlagBanner,
  Bank,
  Gift,
  Storefront,
  Scroll,
  Heart,
  ShieldCheck
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '../components/ui/select';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const EXPENSE_CATEGORIES = [
  { value: 'food', label: 'Food & Dining', color: '#B4F8C8' },
  { value: 'groceries', label: 'Groceries', color: '#98D8AA' },
  { value: 'rent', label: 'Rent', color: '#FFAEBC' },
  { value: 'textbooks', label: 'Textbooks & Supplies', color: '#FBE7C6' },
  { value: 'transport', label: 'Transport', color: '#A0E7E5' },
  { value: 'entertainment', label: 'Entertainment', color: '#CDB4DB' },
  { value: 'utilities', label: 'Utilities', color: '#87CEEB' },
  { value: 'subscriptions', label: 'Subscriptions', color: '#DDA0DD' },
  { value: 'health', label: 'Health', color: '#98FB98' },
  { value: 'clothing', label: 'Clothing', color: '#FFB6C1' },
  { value: 'other', label: 'Other', color: '#E5E5E5' },
];

const INCOME_CATEGORIES = [
  { value: 'student_loan', label: 'Student Loan', color: '#B4F8C8' },
  { value: 'part_time_job', label: 'Part-time Job', color: '#A0E7E5' },
  { value: 'grants', label: 'Grants/Bursaries', color: '#FBE7C6' },
  { value: 'bursary', label: 'Bursary', color: '#CDB4DB' },
  { value: 'allowance', label: 'Family Allowance', color: '#FFAEBC' },
  { value: 'other', label: 'Other', color: '#E5E5E5' },
];

function MobileNav({ isOpen, setIsOpen }) {
  const { user, logout, isPremium } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', icon: House, label: 'Dashboard' },
    { path: '/transactions', icon: Receipt, label: 'Transactions' },
    { path: '/budgets', icon: ChartPie, label: 'Budgets' },
    { path: '/semester', icon: Calendar, label: 'Semester' },
    { path: '/savings', icon: PiggyBank, label: 'Savings' },
    { path: '/housemates', icon: UsersThree, label: 'Housemates' },
    { path: '/prices', icon: Storefront, label: 'Price Tracker' },
    { path: '/discounts', icon: Tag, label: 'Discounts' },
    { path: '/local-costs', icon: MapPin, label: 'Local Costs' },
    { path: '/academic', icon: GraduationCap, label: 'Academic' },
    { path: '/societies', icon: FlagBanner, label: 'Societies', premium: true },
    { path: '/banking', icon: Bank, label: 'Banking' },
    { path: '/ai-chat', icon: ChatCircle, label: 'AI Coach', premium: true },
    { path: '/insights', icon: Sparkle, label: 'Insights', premium: true },
    { path: '/referral', icon: Gift, label: 'Referrals' },
    { path: '/donate', icon: Heart, label: 'Donate' },
    { path: '/settings', icon: GearSix, label: 'Settings' },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 md:hidden" onClick={() => setIsOpen(false)}>
      <div className="fixed left-0 top-0 h-full w-72 bg-white border-r-2 border-[#0A0A0A] p-4 overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-[#B4F8C8] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
              <Wallet size={24} weight="duotone" />
            </div>
            <span className="text-lg font-extrabold">UniFinance</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
            <X size={24} />
          </Button>
        </div>

        <nav className="space-y-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                  isActive 
                    ? 'bg-[#B4F8C8] border-2 border-[#0A0A0A] shadow-[2px_2px_0px_0px_rgba(10,10,10,1)]' 
                    : 'hover:bg-[#FAF9F6]'
                }`}
              >
                <Icon size={22} weight={isActive ? "fill" : "duotone"} />
                <span className="font-semibold">{item.label}</span>
                {item.premium && !isPremium && (
                  <span className="ml-auto text-xs bg-[#B4A0FF] px-2 py-0.5 rounded border border-[#0A0A0A]">PRO</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t-2 border-[#0A0A0A] pt-4 mt-4">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 bg-[#FFAEBC] border-2 border-[#0A0A0A] rounded-full flex items-center justify-center">
              {user?.picture ? (
                <img src={user.picture} alt={user.name} className="w-full h-full rounded-full" />
              ) : (
                <span className="font-bold">{user?.name?.charAt(0) || 'U'}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{user?.name}</p>
              <p className="text-xs text-[#4A4A4A]">{user?.subscription_tier}</p>
            </div>
          </div>
          <Button
            onClick={() => { logout(); navigate('/'); setIsOpen(false); }}
            variant="ghost"
            className="w-full justify-start gap-2"
          >
            <SignOut size={20} /> Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}

function Sidebar() {
  const { user, logout, isPremium } = useAuth();
  const location = useLocation();
  const [alerts, setAlerts] = useState([]);

  const navItems = [
    { path: '/dashboard', icon: House, label: 'Dashboard' },
    { path: '/transactions', icon: Receipt, label: 'Transactions' },
    { path: '/budgets', icon: ChartPie, label: 'Budgets' },
    { path: '/semester', icon: Calendar, label: 'Semester' },
    { path: '/savings', icon: PiggyBank, label: 'Savings' },
    { path: '/housemates', icon: UsersThree, label: 'Housemates' },
    { path: '/prices', icon: Storefront, label: 'Price Tracker' },
    { path: '/discounts', icon: Tag, label: 'Discounts' },
    { path: '/local-costs', icon: MapPin, label: 'Local Costs' },
    { path: '/academic', icon: GraduationCap, label: 'Academic' },
    { path: '/societies', icon: FlagBanner, label: 'Societies', premium: true },
    { path: '/banking', icon: Bank, label: 'Banking' },
    { path: '/ai-chat', icon: ChatCircle, label: 'AI Coach', premium: true },
    { path: '/insights', icon: Sparkle, label: 'Insights', premium: true },
    { path: '/referral', icon: Gift, label: 'Referrals' },
    { path: '/donate', icon: Heart, label: 'Donate' },
    { path: '/settings', icon: GearSix, label: 'Settings' },
  ];

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const res = await axios.get(`${API}/alerts?unread_only=true`);
        setAlerts(res.data);
      } catch (e) {
        console.error('Failed to fetch alerts');
      }
    };
    fetchAlerts();
  }, []);

  return (
    <aside className="sidebar-desktop hidden md:flex fixed left-0 top-0 h-full w-64 bg-white border-r-2 border-[#0A0A0A] p-4 flex-col z-40 overflow-y-auto">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-10 h-10 bg-[#B4F8C8] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
          <Wallet size={24} weight="duotone" />
        </div>
        <span className="text-lg font-extrabold tracking-tight">UniFinance</span>
      </div>

      {/* Exam Mode Indicator */}
      {user?.exam_mode_enabled && (
        <div className="exam-mode-active rounded-lg p-3 mb-4 flex items-center gap-2">
          <BookOpen size={20} weight="fill" />
          <span className="text-sm font-semibold">Exam Mode Active</span>
        </div>
      )}

      {/* Alerts */}
      {alerts.length > 0 && (
        <Link to="/settings" className="neo-card p-3 mb-4 bg-[#FFAEBC] flex items-center gap-2 pulse-alert">
          <Bell size={20} weight="fill" />
          <span className="text-sm font-semibold">{alerts.length} new alerts</span>
        </Link>
      )}

      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all ${
                isActive 
                  ? 'bg-[#B4F8C8] border-2 border-[#0A0A0A] shadow-[2px_2px_0px_0px_rgba(10,10,10,1)]' 
                  : 'hover:bg-[#FAF9F6]'
              }`}
              data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
            >
              <Icon size={20} weight={isActive ? "fill" : "duotone"} />
              <span className="font-medium text-sm">{item.label}</span>
              {item.premium && !isPremium && (
                <span className="ml-auto text-xs bg-[#B4A0FF] px-1.5 py-0.5 rounded border border-[#0A0A0A]">PRO</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t-2 border-[#0A0A0A] pt-4 mt-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-[#FFAEBC] border-2 border-[#0A0A0A] rounded-full flex items-center justify-center overflow-hidden">
            {user?.picture ? (
              <img src={user.picture} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <span className="font-bold">{user?.name?.charAt(0) || 'U'}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate text-sm">{user?.name || 'User'}</p>
            <p className="text-xs text-[#4A4A4A] truncate capitalize">{user?.subscription_tier || 'free'}</p>
          </div>
        </div>
        <Button
          onClick={logout}
          variant="ghost"
          className="w-full justify-start gap-2 text-[#4A4A4A] hover:text-[#0A0A0A] hover:bg-[#FAF9F6]"
          data-testid="logout-button"
        >
          <SignOut size={20} />
          Sign Out
        </Button>
        {user?.role === 'admin' && (
          <Link
            to="/admin"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold bg-[#FFAEBC] border-2 border-[#0A0A0A] hover:shadow-[2px_2px_0px_0px_rgba(10,10,10,1)] transition-all mt-1"
            data-testid="admin-panel-link"
          >
            <ShieldCheck size={18} weight="duotone" />
            Admin Panel
          </Link>
        )}
      </div>
    </aside>
  );
}

function AddTransactionDialog({ onSuccess }) {
  const [open, setOpen] = useState(false);
  const [transactionType, setTransactionType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState('');
  const [loading, setLoading] = useState(false);

  const categories = transactionType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !category) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/transactions`, {
        amount: parseFloat(amount),
        description,
        transaction_type: transactionType,
        category,
        is_recurring: isRecurring,
        recurrence_frequency: isRecurring ? frequency : null,
      });
      toast.success('Transaction added!');
      setOpen(false);
      setAmount('');
      setDescription('');
      setCategory('');
      setIsRecurring(false);
      setFrequency('');
      onSuccess?.();
    } catch (error) {
      toast.error('Failed to add transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="neo-btn text-[#0A0A0A] inline-flex items-center gap-2" data-testid="add-transaction-button">
          <Plus size={20} weight="bold" /> Add
        </Button>
      </DialogTrigger>
      <DialogContent className="neo-card max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold">Add Transaction</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              onClick={() => setTransactionType('expense')}
              className={`py-3 border-2 border-[#0A0A0A] rounded-lg font-semibold transition-all ${
                transactionType === 'expense' 
                  ? 'bg-[#FFAEBC] shadow-[2px_2px_0px_0px_rgba(10,10,10,1)]' 
                  : 'bg-white'
              }`}
            >
              <CaretDown size={18} className="mr-1" /> Expense
            </Button>
            <Button
              type="button"
              onClick={() => setTransactionType('income')}
              className={`py-3 border-2 border-[#0A0A0A] rounded-lg font-semibold transition-all ${
                transactionType === 'income' 
                  ? 'bg-[#B4F8C8] shadow-[2px_2px_0px_0px_rgba(10,10,10,1)]' 
                  : 'bg-white'
              }`}
            >
              <CaretUp size={18} className="mr-1" /> Income
            </Button>
          </div>

          <div>
            <Label className="font-semibold">Amount (£)</Label>
            <Input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="neo-input mt-1"
              placeholder="0.00"
              required
              data-testid="transaction-amount-input"
            />
          </div>

          <div>
            <Label className="font-semibold">Category</Label>
            <Select value={category} onValueChange={setCategory} required>
              <SelectTrigger className="neo-input mt-1" data-testid="transaction-category-select">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="neo-card max-h-60">
                {categories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded border border-[#0A0A0A]"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="font-semibold">Description (optional)</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="neo-input mt-1"
              placeholder="What was this for?"
              data-testid="transaction-description-input"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="recurring"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="w-5 h-5 border-2 border-[#0A0A0A] rounded"
            />
            <Label htmlFor="recurring" className="font-semibold cursor-pointer">Recurring transaction</Label>
          </div>

          {isRecurring && (
            <Select value={frequency} onValueChange={setFrequency}>
              <SelectTrigger className="neo-input">
                <SelectValue placeholder="Select frequency" />
              </SelectTrigger>
              <SelectContent className="neo-card">
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="biweekly">Bi-weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="termly">Termly</SelectItem>
              </SelectContent>
            </Select>
          )}

          <Button 
            type="submit" 
            className="neo-btn w-full text-[#0A0A0A]" 
            disabled={loading}
            data-testid="submit-transaction-button"
          >
            {loading ? 'Adding...' : 'Add Transaction'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Dashboard() {
  const { user, isPremium } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [currentSemester, setCurrentSemester] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const fetchData = async () => {
    try {
      const [summaryRes, transactionsRes, semesterRes] = await Promise.all([
        axios.get(`${API}/analytics/summary`),
        axios.get(`${API}/transactions?limit=5`),
        axios.get(`${API}/semester-budgets/current`).catch(() => ({ data: null })),
      ]);
      setSummary(summaryRes.data);
      setRecentTransactions(transactionsRes.data);
      setCurrentSemester(semesterRes.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getCategoryColor = (category) => {
    const cat = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find(c => c.value === category);
    return cat?.color || '#E5E5E5';
  };

  const getCategoryLabel = (category) => {
    const cat = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find(c => c.value === category);
    return cat?.label || category;
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Sidebar />
      <MobileNav isOpen={mobileNavOpen} setIsOpen={setMobileNavOpen} />
      
      {/* Mobile Header */}
      <div className="mobile-nav fixed top-0 left-0 right-0 bg-white border-b-2 border-[#0A0A0A] p-4 z-30 flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)}>
          <List size={24} />
        </Button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#B4F8C8] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
            <Wallet size={18} weight="duotone" />
          </div>
          <span className="font-bold">UniFinance</span>
        </div>
        <AddTransactionDialog onSuccess={fetchData} />
      </div>
      
      <main className="main-content ml-64 p-8 pt-20 md:pt-8" data-testid="dashboard-main">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Hey, {user?.name?.split(' ')[0] || 'there'}! 👋
              </h1>
              <p className="text-[#4A4A4A]">Here's your financial overview</p>
            </div>
            <div className="hidden md:block">
              <AddTransactionDialog onSuccess={fetchData} />
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="neo-card p-6 animate-pulse">
                  <div className="h-4 bg-[#E5E5E5] rounded w-1/2 mb-4"></div>
                  <div className="h-8 bg-[#E5E5E5] rounded w-3/4"></div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-8">
                <motion.div 
                  className="neo-card p-6 bg-[#B4F8C8]"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  data-testid="income-card"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[#4A4A4A] font-medium">Total Income</span>
                    <TrendUp size={24} weight="duotone" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-extrabold flex items-center">
                    <CurrencyGbp size={24} weight="bold" />
                    {summary?.total_income?.toFixed(2) || '0.00'}
                  </p>
                  <p className="text-sm text-[#4A4A4A] mt-1">This month</p>
                </motion.div>

                <motion.div 
                  className="neo-card p-6 bg-[#FFAEBC]"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  data-testid="expenses-card"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[#4A4A4A] font-medium">Total Expenses</span>
                    <TrendDown size={24} weight="duotone" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-extrabold flex items-center">
                    <CurrencyGbp size={24} weight="bold" />
                    {summary?.total_expenses?.toFixed(2) || '0.00'}
                  </p>
                  <p className="text-sm text-[#4A4A4A] mt-1">This month</p>
                </motion.div>

                <motion.div 
                  className="neo-card p-6 bg-[#A0E7E5]"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  data-testid="balance-card"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[#4A4A4A] font-medium">Balance</span>
                    <Wallet size={24} weight="duotone" />
                  </div>
                  <p className={`text-2xl sm:text-3xl font-extrabold flex items-center ${
                    (summary?.balance || 0) < 0 ? 'text-red-600' : ''
                  }`}>
                    <CurrencyGbp size={24} weight="bold" />
                    {summary?.balance?.toFixed(2) || '0.00'}
                  </p>
                  <p className="text-sm text-[#4A4A4A] mt-1">
                    {(summary?.balance || 0) >= 0 ? 'Looking good!' : 'Watch your spending'}
                  </p>
                </motion.div>
              </div>

              {/* Semester Budget Card (if exists) */}
              {currentSemester && (
                <motion.div 
                  className="neo-card p-6 mb-8 bg-[#FBE7C6]"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  data-testid="semester-card"
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                    <div>
                      <h2 className="text-xl font-bold">{currentSemester.semester_name}</h2>
                      <p className="text-[#4A4A4A] text-sm">
                        £{currentSemester.remaining?.toFixed(2)} remaining of £{currentSemester.total_income?.toFixed(2)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-extrabold">{currentSemester.predicted_runway_days}</p>
                      <p className="text-sm text-[#4A4A4A]">days until money runs out</p>
                    </div>
                  </div>
                  <div className="neo-progress">
                    <div 
                      className="neo-progress-fill bg-[#B4F8C8]"
                      style={{ width: `${Math.min((currentSemester.remaining / currentSemester.total_income) * 100, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between mt-2 text-sm">
                    <span>Daily budget: £{currentSemester.daily_budget?.toFixed(2)}</span>
                    <Link to="/semester" className="font-semibold text-[#0A0A0A] hover:underline">View details →</Link>
                  </div>
                </motion.div>
              )}

              {/* Spending by Category & Recent Transactions */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Spending Breakdown */}
                <motion.div 
                  className="neo-card p-6"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  data-testid="spending-breakdown-card"
                >
                  <h2 className="text-xl font-bold mb-4">Spending Breakdown</h2>
                  {summary?.category_breakdown && Object.keys(summary.category_breakdown).length > 0 ? (
                    <div className="space-y-3">
                      {Object.entries(summary.category_breakdown)
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 5)
                        .map(([category, amount]) => {
                          const percentage = (amount / summary.total_expenses) * 100;
                          return (
                            <div key={category}>
                              <div className="flex justify-between mb-1">
                                <span className="font-medium text-sm">{getCategoryLabel(category)}</span>
                                <span className="font-bold text-sm">£{amount.toFixed(2)}</span>
                              </div>
                              <div className="neo-progress h-4">
                                <div 
                                  className="neo-progress-fill"
                                  style={{ 
                                    width: `${percentage}%`,
                                    backgroundColor: getCategoryColor(category)
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-[#4A4A4A]">
                      <Receipt size={48} className="mx-auto mb-2 opacity-50" />
                      <p>No expenses this month yet</p>
                    </div>
                  )}
                </motion.div>

                {/* Recent Transactions */}
                <motion.div 
                  className="neo-card p-6"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  data-testid="recent-transactions-card"
                >
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">Recent Transactions</h2>
                    <Link to="/transactions" className="text-sm font-semibold text-[#4A4A4A] hover:text-[#0A0A0A]">
                      View All
                    </Link>
                  </div>
                  {recentTransactions.length > 0 ? (
                    <div className="space-y-3">
                      {recentTransactions.map((txn) => (
                        <div 
                          key={txn.transaction_id}
                          className="flex items-center gap-3 p-3 bg-[#FAF9F6] rounded-lg border-2 border-[#0A0A0A]"
                        >
                          <div 
                            className="w-10 h-10 rounded-lg border-2 border-[#0A0A0A] flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: getCategoryColor(txn.category) }}
                          >
                            {txn.transaction_type === 'income' ? (
                              <CaretUp size={20} weight="bold" />
                            ) : (
                              <CaretDown size={20} weight="bold" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold truncate text-sm">
                              {txn.description || getCategoryLabel(txn.category)}
                            </p>
                            <p className="text-xs text-[#4A4A4A]">
                              {new Date(txn.date).toLocaleDateString('en-GB')}
                            </p>
                          </div>
                          <p className={`font-bold text-sm ${
                            txn.transaction_type === 'income' ? 'text-green-600' : 'text-[#0A0A0A]'
                          }`}>
                            {txn.transaction_type === 'income' ? '+' : '-'}£{txn.amount.toFixed(2)}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-[#4A4A4A]">
                      <Receipt size={48} className="mx-auto mb-2 opacity-50" />
                      <p>No transactions yet</p>
                    </div>
                  )}
                </motion.div>
              </div>

              {/* Quick Actions */}
              <motion.div 
                className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Link to="/discounts" className="neo-card p-4 text-center hover:bg-[#FBE7C6] transition-colors">
                  <Tag size={32} className="mx-auto mb-2" weight="duotone" />
                  <p className="font-semibold text-sm">Find Discounts</p>
                </Link>
                <Link to="/local-costs" className="neo-card p-4 text-center hover:bg-[#A0E7E5] transition-colors">
                  <MapPin size={32} className="mx-auto mb-2" weight="duotone" />
                  <p className="font-semibold text-sm">Local Costs</p>
                </Link>
                <Link to="/housemates" className="neo-card p-4 text-center hover:bg-[#FFAEBC] transition-colors">
                  <UsersThree size={32} className="mx-auto mb-2" weight="duotone" />
                  <p className="font-semibold text-sm">Split Bills</p>
                </Link>
                <Link to="/ai-chat" className="neo-card p-4 text-center hover:bg-[#B4A0FF] transition-colors">
                  <ChatCircle size={32} className="mx-auto mb-2" weight="duotone" />
                  <p className="font-semibold text-sm">AI Coach</p>
                  {!isPremium && <span className="text-xs bg-[#B4A0FF] px-1 rounded">PRO</span>}
                </Link>
              </motion.div>

              {/* Premium Upsell for Free Users */}
              {!isPremium && (
                <motion.div 
                  className="neo-card p-6 bg-[#B4A0FF] mt-8"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                >
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold mb-2">Unlock AI-Powered Features</h3>
                      <p className="text-[#4A4A4A] mb-4">
                        Get personalized budgeting tips, loan stretch predictions, and smart savings recommendations.
                      </p>
                      <Link to="/settings">
                        <Button className="neo-btn bg-[#0A0A0A] text-white">
                          Upgrade to Premium
                        </Button>
                      </Link>
                    </div>
                  </div>
                </motion.div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export { Sidebar, MobileNav, EXPENSE_CATEGORIES, INCOME_CATEGORIES };
