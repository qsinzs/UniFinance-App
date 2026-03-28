import { useState, useEffect } from 'react';
import { Sidebar, MobileNav, EXPENSE_CATEGORIES } from './Dashboard';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  ChartPie, 
  Plus,
  CurrencyGbp,
  Warning,
  List
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '../components/ui/dialog';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '../components/ui/select';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [category, setCategory] = useState('');
  const [limit, setLimit] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const fetchBudgets = async () => {
    try {
      const response = await axios.get(`${API}/budgets?month=${currentMonth}&year=${currentYear}`);
      setBudgets(response.data);
    } catch (error) {
      console.error('Failed to fetch budgets:', error);
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!category || !limit) {
      toast.error('Please fill in all fields');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API}/budgets`, {
        category,
        monthly_limit: parseFloat(limit),
        month: currentMonth,
        year: currentYear,
      });
      toast.success('Budget set!');
      setDialogOpen(false);
      setCategory('');
      setLimit('');
      fetchBudgets();
    } catch (error) {
      toast.error('Failed to set budget');
    } finally {
      setSubmitting(false);
    }
  };

  const getCategoryColor = (cat) => {
    const found = EXPENSE_CATEGORIES.find(c => c.value === cat);
    return found?.color || '#E5E5E5';
  };

  const getCategoryLabel = (cat) => {
    const found = EXPENSE_CATEGORIES.find(c => c.value === cat);
    return found?.label || cat;
  };

  const totalBudgeted = budgets.reduce((sum, b) => sum + b.monthly_limit, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const overallPercentage = totalBudgeted > 0 ? (totalSpent / totalBudgeted) * 100 : 0;

  // Get categories that don't have a budget yet
  const usedCategories = budgets.map(b => b.category);
  const availableCategories = EXPENSE_CATEGORIES.filter(c => !usedCategories.includes(c.value));

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Sidebar />
      <MobileNav isOpen={mobileNavOpen} setIsOpen={setMobileNavOpen} />
      
      <main className="md:ml-64 p-4 md:p-8" data-testid="budgets-page">
        <div className="flex items-center gap-3 mb-2 md:hidden">
          <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)} data-testid="mobile-nav-toggle">
            <List size={24} />
          </Button>
        </div>
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Budgets</h1>
              <p className="text-[#4A4A4A]">
                {now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
              </p>
            </div>
            {availableCategories.length > 0 && (
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="neo-btn text-[#0A0A0A] inline-flex items-center gap-2" data-testid="add-budget-btn">
                    <Plus size={20} weight="bold" /> Set Budget
                  </Button>
                </DialogTrigger>
                <DialogContent className="neo-card max-w-md">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-extrabold">Set Budget</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                    <div>
                      <Label className="font-semibold">Category</Label>
                      <Select value={category} onValueChange={setCategory} required>
                        <SelectTrigger className="neo-input mt-1" data-testid="budget-category-select">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent className="neo-card">
                          {availableCategories.map((cat) => (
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
                      <Label className="font-semibold">Monthly Limit (£)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={limit}
                        onChange={(e) => setLimit(e.target.value)}
                        className="neo-input mt-1"
                        placeholder="0.00"
                        required
                        data-testid="budget-limit-input"
                      />
                    </div>

                    <Button 
                      type="submit" 
                      className="neo-btn w-full text-[#0A0A0A]" 
                      disabled={submitting}
                      data-testid="submit-budget-btn"
                    >
                      {submitting ? 'Setting...' : 'Set Budget'}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>

          {/* Overall Summary */}
          <motion.div 
            className="neo-card p-6 mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            data-testid="budget-summary"
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Overall Budget</h2>
              <span className={`font-bold ${overallPercentage > 100 ? 'text-red-600' : overallPercentage > 80 ? 'text-orange-500' : 'text-green-600'}`}>
                {overallPercentage.toFixed(0)}% used
              </span>
            </div>
            <div className="neo-progress h-6 mb-4">
              <div 
                className="neo-progress-fill"
                style={{ 
                  width: `${Math.min(overallPercentage, 100)}%`,
                  backgroundColor: overallPercentage > 100 ? '#EF4444' : overallPercentage > 80 ? '#F97316' : '#B4F8C8'
                }}
              />
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#4A4A4A]">
                <span className="font-bold text-[#0A0A0A]">£{totalSpent.toFixed(2)}</span> spent
              </span>
              <span className="text-[#4A4A4A]">
                <span className="font-bold text-[#0A0A0A]">£{totalBudgeted.toFixed(2)}</span> budgeted
              </span>
            </div>
          </motion.div>

          {/* Budget Categories */}
          {loading ? (
            <div className="grid gap-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="neo-card p-6 animate-pulse">
                  <div className="h-4 bg-[#E5E5E5] rounded w-1/3 mb-4"></div>
                  <div className="h-6 bg-[#E5E5E5] rounded mb-2"></div>
                  <div className="h-3 bg-[#E5E5E5] rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : budgets.length === 0 ? (
            <div className="neo-card p-12 text-center">
              <ChartPie size={64} className="mx-auto mb-4 text-[#4A4A4A] opacity-50" />
              <h3 className="text-xl font-bold mb-2">No budgets set</h3>
              <p className="text-[#4A4A4A] mb-4">
                Set monthly spending limits for different categories
              </p>
              <Button 
                onClick={() => setDialogOpen(true)}
                className="neo-btn text-[#0A0A0A]"
              >
                Set Your First Budget
              </Button>
            </div>
          ) : (
            <div className="grid gap-4">
              {budgets.map((budget, idx) => {
                const percentage = (budget.spent / budget.monthly_limit) * 100;
                const isOverBudget = percentage > 100;
                const isNearLimit = percentage > 80 && !isOverBudget;
                
                return (
                  <motion.div 
                    key={budget.budget_id}
                    className="neo-card p-6"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    data-testid={`budget-${budget.category}`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-10 h-10 rounded-lg border-2 border-[#0A0A0A] flex items-center justify-center"
                          style={{ backgroundColor: getCategoryColor(budget.category) }}
                        >
                          <ChartPie size={20} weight="duotone" />
                        </div>
                        <div>
                          <h3 className="font-bold">{getCategoryLabel(budget.category)}</h3>
                          <p className="text-sm text-[#4A4A4A]">
                            £{budget.spent.toFixed(2)} of £{budget.monthly_limit.toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        {isOverBudget && (
                          <div className="flex items-center gap-1 text-red-600">
                            <Warning size={16} weight="fill" />
                            <span className="text-sm font-semibold">Over budget!</span>
                          </div>
                        )}
                        {isNearLimit && (
                          <div className="flex items-center gap-1 text-orange-500">
                            <Warning size={16} weight="fill" />
                            <span className="text-sm font-semibold">Nearly there</span>
                          </div>
                        )}
                        <span className={`font-bold ${isOverBudget ? 'text-red-600' : isNearLimit ? 'text-orange-500' : 'text-green-600'}`}>
                          {percentage.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                    <div className="neo-progress">
                      <div 
                        className="neo-progress-fill"
                        style={{ 
                          width: `${Math.min(percentage, 100)}%`,
                          backgroundColor: isOverBudget ? '#EF4444' : isNearLimit ? '#F97316' : getCategoryColor(budget.category)
                        }}
                      />
                    </div>
                    <div className="flex justify-between mt-2 text-sm text-[#4A4A4A]">
                      <span>£{(budget.monthly_limit - budget.spent).toFixed(2)} remaining</span>
                      <span>{((budget.monthly_limit - budget.spent) / (new Date(currentYear, currentMonth, 0).getDate() - now.getDate() + 1)).toFixed(2)}/day left</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Quick Stats */}
          {budgets.length > 0 && (
            <motion.div 
              className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="neo-card p-4 text-center bg-[#B4F8C8]">
                <p className="text-2xl font-extrabold flex items-center justify-center">
                  <CurrencyGbp size={20} weight="bold" />
                  {(totalBudgeted - totalSpent).toFixed(2)}
                </p>
                <p className="text-sm text-[#4A4A4A]">Left to spend</p>
              </div>
              <div className="neo-card p-4 text-center">
                <p className="text-2xl font-extrabold">{budgets.length}</p>
                <p className="text-sm text-[#4A4A4A]">Active budgets</p>
              </div>
              <div className="neo-card p-4 text-center">
                <p className="text-2xl font-extrabold">
                  {budgets.filter(b => (b.spent / b.monthly_limit) > 1).length}
                </p>
                <p className="text-sm text-[#4A4A4A]">Over budget</p>
              </div>
              <div className="neo-card p-4 text-center bg-[#A0E7E5]">
                <p className="text-2xl font-extrabold">
                  {budgets.filter(b => (b.spent / b.monthly_limit) <= 0.5).length}
                </p>
                <p className="text-sm text-[#4A4A4A]">On track</p>
              </div>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
