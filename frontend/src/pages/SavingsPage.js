import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  PiggyBank, 
  Plus,
  CurrencyGbp,
  Target,
  Trash,
  Gift,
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

const GOAL_ICONS = ['piggy-bank', 'gift', 'car', 'house', 'book', 'plane'];
const GOAL_COLORS = ['#B4F8C8', '#FFAEBC', '#FBE7C6', '#A0E7E5', '#CDB4DB', '#B4A0FF'];

export default function SavingsPage() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  
  // Create goal dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Contribute dialog
  const [contributeOpen, setContributeOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [contribution, setContribution] = useState('');

  const fetchGoals = async () => {
    try {
      const response = await axios.get(`${API}/savings-goals`);
      setGoals(response.data);
    } catch (error) {
      console.error('Failed to fetch goals:', error);
      toast.error('Failed to load savings goals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    if (!goalName || !targetAmount) {
      toast.error('Please fill in all fields');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API}/savings-goals`, {
        name: goalName,
        target_amount: parseFloat(targetAmount),
      });
      toast.success('Savings goal created!');
      setCreateOpen(false);
      setGoalName('');
      setTargetAmount('');
      fetchGoals();
    } catch (error) {
      toast.error('Failed to create goal');
    } finally {
      setSubmitting(false);
    }
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    if (!contribution || !selectedGoal) return;

    setSubmitting(true);
    try {
      await axios.post(`${API}/savings-goals/${selectedGoal.goal_id}/contribute`, {
        amount: parseFloat(contribution),
      });
      toast.success('Contribution added!');
      setContributeOpen(false);
      setContribution('');
      setSelectedGoal(null);
      fetchGoals();
    } catch (error) {
      toast.error('Failed to add contribution');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (goalId) => {
    try {
      await axios.delete(`${API}/savings-goals/${goalId}`);
      toast.success('Goal deleted');
      fetchGoals();
    } catch (error) {
      toast.error('Failed to delete goal');
    }
  };

  const totalSaved = goals.reduce((sum, g) => sum + g.current_amount, 0);
  const totalTarget = goals.reduce((sum, g) => sum + g.target_amount, 0);

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Sidebar />
      <MobileNav isOpen={mobileNavOpen} setIsOpen={setMobileNavOpen} />
      
      <main className="md:ml-64 p-4 md:p-8" data-testid="savings-page">
        <div className="flex items-center gap-3 mb-2 md:hidden">
          <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)} data-testid="mobile-nav-toggle">
            <List size={24} />
          </Button>
        </div>
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Savings Goals</h1>
              <p className="text-[#4A4A4A]">Track your progress towards your targets</p>
            </div>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button className="neo-btn text-[#0A0A0A] inline-flex items-center gap-2" data-testid="add-goal-btn">
                  <Plus size={20} weight="bold" /> New Goal
                </Button>
              </DialogTrigger>
              <DialogContent className="neo-card max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-xl font-extrabold">Create Savings Goal</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateGoal} className="space-y-4 mt-4">
                  <div>
                    <Label className="font-semibold">Goal Name</Label>
                    <Input
                      value={goalName}
                      onChange={(e) => setGoalName(e.target.value)}
                      className="neo-input mt-1"
                      placeholder="e.g., Emergency Fund, Holiday, New Laptop"
                      required
                      data-testid="goal-name-input"
                    />
                  </div>

                  <div>
                    <Label className="font-semibold">Target Amount (£)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={targetAmount}
                      onChange={(e) => setTargetAmount(e.target.value)}
                      className="neo-input mt-1"
                      placeholder="0.00"
                      required
                      data-testid="goal-amount-input"
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="neo-btn w-full text-[#0A0A0A]" 
                    disabled={submitting}
                    data-testid="submit-goal-btn"
                  >
                    {submitting ? 'Creating...' : 'Create Goal'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Overall Progress */}
          {goals.length > 0 && (
            <motion.div 
              className="neo-card p-6 mb-8 bg-[#FBE7C6]"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              data-testid="savings-summary"
            >
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
                  <PiggyBank size={32} weight="duotone" />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold mb-1">Total Savings</h2>
                  <p className="text-3xl font-extrabold flex items-center">
                    <CurrencyGbp size={28} weight="bold" />
                    {totalSaved.toFixed(2)}
                    <span className="text-lg text-[#4A4A4A] font-normal ml-2">
                      of £{totalTarget.toFixed(2)}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-extrabold">
                    {totalTarget > 0 ? ((totalSaved / totalTarget) * 100).toFixed(0) : 0}%
                  </p>
                  <p className="text-sm text-[#4A4A4A]">overall progress</p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Goals Grid */}
          {loading ? (
            <div className="grid md:grid-cols-2 gap-6">
              {[1, 2].map(i => (
                <div key={i} className="neo-card p-6 animate-pulse">
                  <div className="h-6 bg-[#E5E5E5] rounded w-1/2 mb-4"></div>
                  <div className="h-8 bg-[#E5E5E5] rounded mb-4"></div>
                  <div className="h-4 bg-[#E5E5E5] rounded w-3/4"></div>
                </div>
              ))}
            </div>
          ) : goals.length === 0 ? (
            <div className="neo-card p-12 text-center">
              <PiggyBank size={64} className="mx-auto mb-4 text-[#4A4A4A] opacity-50" />
              <h3 className="text-xl font-bold mb-2">No savings goals yet</h3>
              <p className="text-[#4A4A4A] mb-4">
                Start saving for something special!
              </p>
              <Button 
                onClick={() => setCreateOpen(true)}
                className="neo-btn text-[#0A0A0A]"
              >
                Create Your First Goal
              </Button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {goals.map((goal, idx) => {
                const percentage = (goal.current_amount / goal.target_amount) * 100;
                const isComplete = percentage >= 100;
                const color = GOAL_COLORS[idx % GOAL_COLORS.length];
                
                return (
                  <motion.div 
                    key={goal.goal_id}
                    className={`neo-card p-6 ${isComplete ? 'bg-[#B4F8C8]' : ''}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    data-testid={`goal-${goal.goal_id}`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-12 h-12 rounded-lg border-2 border-[#0A0A0A] flex items-center justify-center"
                          style={{ backgroundColor: color }}
                        >
                          {isComplete ? (
                            <Gift size={24} weight="fill" />
                          ) : (
                            <Target size={24} weight="duotone" />
                          )}
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{goal.name}</h3>
                          {isComplete && (
                            <span className="text-sm font-semibold text-green-700">Goal reached!</span>
                          )}
                        </div>
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="text-[#4A4A4A] hover:text-red-600 hover:bg-red-50"
                            data-testid={`delete-goal-${goal.goal_id}`}
                          >
                            <Trash size={20} />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="neo-card">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Goal?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete this savings goal. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="neo-btn bg-white">Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => handleDelete(goal.goal_id)}
                              className="neo-btn bg-red-500 text-white"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>

                    <div className="mb-4">
                      <div className="flex justify-between mb-2">
                        <span className="text-2xl font-extrabold flex items-center">
                          <CurrencyGbp size={20} weight="bold" />
                          {goal.current_amount.toFixed(2)}
                        </span>
                        <span className="text-[#4A4A4A]">
                          of £{goal.target_amount.toFixed(2)}
                        </span>
                      </div>
                      <div className="neo-progress">
                        <div 
                          className="neo-progress-fill"
                          style={{ 
                            width: `${Math.min(percentage, 100)}%`,
                            backgroundColor: isComplete ? '#22C55E' : color
                          }}
                        />
                      </div>
                      <div className="flex justify-between mt-2 text-sm">
                        <span className="font-semibold">{percentage.toFixed(0)}% complete</span>
                        <span className="text-[#4A4A4A]">
                          £{(goal.target_amount - goal.current_amount).toFixed(2)} to go
                        </span>
                      </div>
                    </div>

                    {!isComplete && (
                      <Button 
                        onClick={() => {
                          setSelectedGoal(goal);
                          setContributeOpen(true);
                        }}
                        className="neo-btn w-full text-[#0A0A0A]"
                        data-testid={`contribute-${goal.goal_id}`}
                      >
                        <Plus size={18} className="mr-1" /> Add Money
                      </Button>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Contribute Dialog */}
          <Dialog open={contributeOpen} onOpenChange={setContributeOpen}>
            <DialogContent className="neo-card max-w-md">
              <DialogHeader>
                <DialogTitle className="text-xl font-extrabold">
                  Add to {selectedGoal?.name}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleContribute} className="space-y-4 mt-4">
                <div>
                  <Label className="font-semibold">Amount (£)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={contribution}
                    onChange={(e) => setContribution(e.target.value)}
                    className="neo-input mt-1"
                    placeholder="0.00"
                    required
                    data-testid="contribution-amount-input"
                  />
                </div>

                {selectedGoal && (
                  <div className="text-sm text-[#4A4A4A]">
                    Current: £{selectedGoal.current_amount.toFixed(2)} → 
                    New: £{(selectedGoal.current_amount + parseFloat(contribution || 0)).toFixed(2)}
                  </div>
                )}

                <Button 
                  type="submit" 
                  className="neo-btn w-full text-[#0A0A0A]" 
                  disabled={submitting}
                  data-testid="submit-contribution-btn"
                >
                  {submitting ? 'Adding...' : 'Add Contribution'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </main>
    </div>
  );
}
