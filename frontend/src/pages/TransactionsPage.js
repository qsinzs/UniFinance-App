import { useState, useEffect } from 'react';
import { Sidebar, MobileNav, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from './Dashboard';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Receipt, 
  Trash, 
  CaretUp, 
  CaretDown,
  Plus,
  MagnifyingGlass,
  CurrencyGbp,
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
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../components/ui/alert-dialog';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Add transaction state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [transactionType, setTransactionType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const categories = transactionType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const fetchTransactions = async () => {
    try {
      const response = await axios.get(`${API}/transactions?limit=100`);
      setTransactions(response.data);
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !category) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API}/transactions`, {
        amount: parseFloat(amount),
        description,
        transaction_type: transactionType,
        category,
      });
      toast.success('Transaction added!');
      setDialogOpen(false);
      setAmount('');
      setDescription('');
      setCategory('');
      fetchTransactions();
    } catch (error) {
      toast.error('Failed to add transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (transactionId) => {
    try {
      await axios.delete(`${API}/transactions/${transactionId}`);
      toast.success('Transaction deleted');
      fetchTransactions();
    } catch (error) {
      toast.error('Failed to delete transaction');
    }
  };

  const getCategoryColor = (cat) => {
    const found = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find(c => c.value === cat);
    return found?.color || '#E5E5E5';
  };

  const getCategoryLabel = (cat) => {
    const found = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].find(c => c.value === cat);
    return found?.label || cat;
  };

  const filteredTransactions = transactions.filter(txn => {
    if (filter !== 'all' && txn.transaction_type !== filter) return false;
    if (search && !txn.description?.toLowerCase().includes(search.toLowerCase()) && 
        !getCategoryLabel(txn.category).toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  // Group by date
  const groupedTransactions = filteredTransactions.reduce((groups, txn) => {
    const date = new Date(txn.date).toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    if (!groups[date]) groups[date] = [];
    groups[date].push(txn);
    return groups;
  }, {});

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Sidebar />
      <MobileNav isOpen={mobileNavOpen} setIsOpen={setMobileNavOpen} />
      
      <main className="md:ml-64 p-4 md:p-8" data-testid="transactions-page">
        <div className="flex items-center gap-3 mb-2 md:hidden">
          <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)} data-testid="mobile-nav-toggle">
            <List size={24} />
          </Button>
        </div>
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Transactions</h1>
              <p className="text-[#4A4A4A]">Track all your income and expenses</p>
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="neo-btn text-[#0A0A0A] inline-flex items-center gap-2" data-testid="add-transaction-btn">
                  <Plus size={20} weight="bold" /> Add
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
                      onClick={() => { setTransactionType('expense'); setCategory(''); }}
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
                      onClick={() => { setTransactionType('income'); setCategory(''); }}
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
                      data-testid="amount-input"
                    />
                  </div>

                  <div>
                    <Label className="font-semibold">Category</Label>
                    <Select value={category} onValueChange={setCategory} required>
                      <SelectTrigger className="neo-input mt-1" data-testid="category-select">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent className="neo-card">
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
                      data-testid="description-input"
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="neo-btn w-full text-[#0A0A0A]" 
                    disabled={submitting}
                    data-testid="submit-btn"
                  >
                    {submitting ? 'Adding...' : 'Add Transaction'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Filters */}
          <div className="neo-card p-4 mb-6">
            <div className="flex flex-wrap gap-4 items-center">
              <div className="relative flex-1 min-w-[200px]">
                <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4A4A4A]" />
                <Input
                  placeholder="Search transactions..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="neo-input pl-10"
                  data-testid="search-input"
                />
              </div>
              <div className="flex gap-2">
                {['all', 'expense', 'income'].map((type) => (
                  <Button
                    key={type}
                    onClick={() => setFilter(type)}
                    className={`px-4 py-2 border-2 border-[#0A0A0A] rounded-lg font-semibold capitalize transition-all ${
                      filter === type 
                        ? 'bg-[#0A0A0A] text-white' 
                        : 'bg-white text-[#0A0A0A] hover:bg-[#FAF9F6]'
                    }`}
                    data-testid={`filter-${type}`}
                  >
                    {type}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Transactions List */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="neo-card p-4 animate-pulse">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-[#E5E5E5] rounded-lg"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-[#E5E5E5] rounded w-1/3 mb-2"></div>
                      <div className="h-3 bg-[#E5E5E5] rounded w-1/4"></div>
                    </div>
                    <div className="h-6 bg-[#E5E5E5] rounded w-20"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="neo-card p-12 text-center">
              <Receipt size={64} className="mx-auto mb-4 text-[#4A4A4A] opacity-50" />
              <h3 className="text-xl font-bold mb-2">No transactions found</h3>
              <p className="text-[#4A4A4A] mb-4">
                {search || filter !== 'all' 
                  ? 'Try adjusting your filters' 
                  : 'Start by adding your first transaction'}
              </p>
              {!search && filter === 'all' && (
                <Button 
                  onClick={() => setDialogOpen(true)}
                  className="neo-btn text-[#0A0A0A]"
                >
                  Add Transaction
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedTransactions).map(([date, txns], idx) => (
                <motion.div 
                  key={date}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <h3 className="text-sm font-semibold text-[#4A4A4A] mb-3">{date}</h3>
                  <div className="space-y-2">
                    {txns.map((txn) => (
                      <div 
                        key={txn.transaction_id}
                        className="neo-card p-4 flex items-center gap-4"
                        data-testid={`transaction-${txn.transaction_id}`}
                      >
                        <div 
                          className="w-12 h-12 rounded-lg border-2 border-[#0A0A0A] flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: getCategoryColor(txn.category) }}
                        >
                          {txn.transaction_type === 'income' ? (
                            <CaretUp size={24} weight="bold" />
                          ) : (
                            <CaretDown size={24} weight="bold" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate">
                            {txn.description || getCategoryLabel(txn.category)}
                          </p>
                          <p className="text-sm text-[#4A4A4A] capitalize">
                            {getCategoryLabel(txn.category)}
                          </p>
                        </div>
                        <p className={`font-bold text-lg flex items-center ${
                          txn.transaction_type === 'income' ? 'text-green-600' : 'text-[#0A0A0A]'
                        }`}>
                          {txn.transaction_type === 'income' ? '+' : '-'}
                          <CurrencyGbp size={18} weight="bold" />
                          {txn.amount.toFixed(2)}
                        </p>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="text-[#4A4A4A] hover:text-red-600 hover:bg-red-50"
                              data-testid={`delete-${txn.transaction_id}`}
                            >
                              <Trash size={20} />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="neo-card">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Transaction?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently delete this transaction. This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="neo-btn bg-white">Cancel</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => handleDelete(txn.transaction_id)}
                                className="neo-btn bg-red-500 text-white"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
