import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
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
  CurrencyGbp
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
  { value: 'food', label: 'Food & Groceries', color: '#B4F8C8' },
  { value: 'rent', label: 'Rent', color: '#FFAEBC' },
  { value: 'textbooks', label: 'Textbooks', color: '#FBE7C6' },
  { value: 'transport', label: 'Transport', color: '#A0E7E5' },
  { value: 'entertainment', label: 'Entertainment', color: '#CDB4DB' },
  { value: 'utilities', label: 'Utilities', color: '#A0E7E5' },
  { value: 'other', label: 'Other', color: '#E5E5E5' },
];

const INCOME_CATEGORIES = [
  { value: 'student_loan', label: 'Student Loan', color: '#B4F8C8' },
  { value: 'part_time_job', label: 'Part-time Job', color: '#A0E7E5' },
  { value: 'grants', label: 'Grants/Bursaries', color: '#FBE7C6' },
  { value: 'allowance', label: 'Family Allowance', color: '#CDB4DB' },
  { value: 'other', label: 'Other', color: '#E5E5E5' },
];

function Sidebar() {
  const { user, logout, isPremium } = useAuth();
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', icon: House, label: 'Dashboard' },
    { path: '/transactions', icon: Receipt, label: 'Transactions' },
    { path: '/budgets', icon: ChartPie, label: 'Budgets' },
    { path: '/savings', icon: PiggyBank, label: 'Savings' },
    { path: '/insights', icon: Sparkle, label: 'AI Insights', premium: true },
    { path: '/settings', icon: GearSix, label: 'Settings' },
  ];

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r-2 border-[#0A0A0A] p-4 flex flex-col z-40">
      <div className="flex items-center gap-2 mb-8">
        <div className="w-10 h-10 bg-[#B4F8C8] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
          <Wallet size={24} weight="duotone" />
        </div>
        <span className="text-lg font-extrabold tracking-tight">StudentBudget</span>
      </div>

      <nav className="flex-1 space-y-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                isActive 
                  ? 'bg-[#B4F8C8] border-2 border-[#0A0A0A] shadow-[2px_2px_0px_0px_rgba(10,10,10,1)]' 
                  : 'hover:bg-[#FAF9F6]'
              }`}
              data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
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
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-[#FFAEBC] border-2 border-[#0A0A0A] rounded-full flex items-center justify-center">
            {user?.picture ? (
              <img src={user.picture} alt={user.name} className="w-full h-full rounded-full" />
            ) : (
              <span className="font-bold">{user?.name?.charAt(0) || 'U'}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate">{user?.name || 'User'}</p>
            <p className="text-xs text-[#4A4A4A] truncate">{user?.subscription_tier || 'free'}</p>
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
      });
      toast.success('Transaction added!');
      setOpen(false);
      setAmount('');
      setDescription('');
      setCategory('');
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
          <Plus size={20} weight="bold" /> Add Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="neo-card max-w-md">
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
              data-testid="type-expense-button"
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
              data-testid="type-income-button"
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
              <SelectContent className="neo-card">
                {categories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value} data-testid={`category-${cat.value}`}>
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
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [summaryRes, transactionsRes] = await Promise.all([
        axios.get(`${API}/analytics/summary`),
        axios.get(`${API}/transactions?limit=5`),
      ]);
      setSummary(summaryRes.data);
      setRecentTransactions(transactionsRes.data);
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
      
      <main className="ml-64 p-8" data-testid="dashboard-main">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Hey, {user?.name?.split(' ')[0] || 'there'}! 👋
              </h1>
              <p className="text-[#4A4A4A]">Here's your financial overview</p>
            </div>
            <AddTransactionDialog onSuccess={fetchData} />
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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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
                  <p className="text-3xl font-extrabold flex items-center">
                    <CurrencyGbp size={28} weight="bold" />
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
                  <p className="text-3xl font-extrabold flex items-center">
                    <CurrencyGbp size={28} weight="bold" />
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
                  <p className={`text-3xl font-extrabold flex items-center ${
                    (summary?.balance || 0) < 0 ? 'text-red-600' : ''
                  }`}>
                    <CurrencyGbp size={28} weight="bold" />
                    {summary?.balance?.toFixed(2) || '0.00'}
                  </p>
                  <p className="text-sm text-[#4A4A4A] mt-1">
                    {(summary?.balance || 0) >= 0 ? 'Looking good!' : 'Watch your spending'}
                  </p>
                </motion.div>
              </div>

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
                        .map(([category, amount]) => {
                          const percentage = (amount / summary.total_expenses) * 100;
                          return (
                            <div key={category}>
                              <div className="flex justify-between mb-1">
                                <span className="font-medium capitalize">{getCategoryLabel(category)}</span>
                                <span className="font-bold">£{amount.toFixed(2)}</span>
                              </div>
                              <div className="neo-progress">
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
                      <p className="text-sm">Add your first transaction!</p>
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
                            className="w-10 h-10 rounded-lg border-2 border-[#0A0A0A] flex items-center justify-center"
                            style={{ backgroundColor: getCategoryColor(txn.category) }}
                          >
                            {txn.transaction_type === 'income' ? (
                              <CaretUp size={20} weight="bold" />
                            ) : (
                              <CaretDown size={20} weight="bold" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold truncate">
                              {txn.description || getCategoryLabel(txn.category)}
                            </p>
                            <p className="text-xs text-[#4A4A4A]">
                              {new Date(txn.date).toLocaleDateString('en-GB')}
                            </p>
                          </div>
                          <p className={`font-bold ${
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
                      <p className="text-sm">Start tracking your spending!</p>
                    </div>
                  )}
                </motion.div>
              </div>

              {/* Premium Upsell for Free Users */}
              {!isPremium && (
                <motion.div 
                  className="neo-card p-6 bg-[#B4A0FF] mt-6"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  data-testid="premium-upsell-card"
                >
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    <img
                      src="https://static.prod-images.emergentagent.com/jobs/70d58a3c-0d12-437f-9313-14832ce95456/images/a3e2993f2f28741dc257742059dde4b019d402b66f226e735adf7c4b040cbbd0.png"
                      alt="AI Insights"
                      className="w-32 h-32 rounded-lg border-2 border-[#0A0A0A]"
                    />
                    <div className="flex-1">
                      <h3 className="text-xl font-bold mb-2">Unlock AI-Powered Insights</h3>
                      <p className="text-[#4A4A4A] mb-4">
                        Get personalized budgeting tips, spending analysis, and smart savings recommendations powered by AI.
                      </p>
                      <Link to="/settings">
                        <Button className="neo-btn bg-[#0A0A0A] text-white" data-testid="upgrade-premium-button">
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

export { Sidebar, EXPENSE_CATEGORIES, INCOME_CATEGORIES };
