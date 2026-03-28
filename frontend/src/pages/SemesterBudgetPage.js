import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Calendar, 
  Plus,
  CurrencyGbp,
  TrendUp,
  Warning,
  CheckCircle,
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
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function SemesterBudgetPage() {
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  
  // Create form
  const [dialogOpen, setDialogOpen] = useState(false);
  const [semesterName, setSemesterName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [otherIncome, setOtherIncome] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Loan stretch calculator
  const [loanStretch, setLoanStretch] = useState(null);

  const fetchSemesters = async () => {
    try {
      const res = await axios.get(`${API}/semester-budgets`);
      setSemesters(res.data);
      
      // If there's a current semester, calculate loan stretch
      if (res.data.length > 0) {
        const current = res.data[0];
        const stretchRes = await axios.post(`${API}/loan-stretch`, {
          loan_amount: current.remaining,
          semester_end_date: current.end_date
        });
        setLoanStretch(stretchRes.data);
      }
    } catch (error) {
      console.error('Failed to fetch semesters:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSemesters();
  }, []);

  const handleCreateSemester = async (e) => {
    e.preventDefault();
    if (!semesterName || !startDate || !endDate || !loanAmount) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API}/semester-budgets`, {
        semester_name: semesterName,
        start_date: new Date(startDate).toISOString(),
        end_date: new Date(endDate).toISOString(),
        loan_amount: parseFloat(loanAmount),
        other_income: parseFloat(otherIncome) || 0,
        fixed_costs: [],
        category_limits: {}
      });
      toast.success('Semester budget created!');
      setDialogOpen(false);
      setSemesterName('');
      setStartDate('');
      setEndDate('');
      setLoanAmount('');
      setOtherIncome('');
      fetchSemesters();
    } catch (error) {
      toast.error('Failed to create semester budget');
    } finally {
      setSubmitting(false);
    }
  };

  const getWarningColor = (level) => {
    switch(level) {
      case 'safe': return '#22C55E';
      case 'warning': return '#F97316';
      case 'critical': return '#EF4444';
      default: return '#4A4A4A';
    }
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
        <span className="font-bold">Semester Budget</span>
        <div className="w-10"></div>
      </div>
      
      <main className="main-content ml-64 p-8 pt-20 md:pt-8" data-testid="semester-page">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Semester Budget</h1>
              <p className="text-[#4A4A4A]">Plan your finances around your academic term</p>
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="neo-btn text-[#0A0A0A] inline-flex items-center gap-2" data-testid="create-semester-btn">
                  <Plus size={20} weight="bold" /> New Semester
                </Button>
              </DialogTrigger>
              <DialogContent className="neo-card max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-xl font-extrabold">Create Semester Budget</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateSemester} className="space-y-4 mt-4">
                  <div>
                    <Label className="font-semibold">Semester Name</Label>
                    <Input
                      value={semesterName}
                      onChange={(e) => setSemesterName(e.target.value)}
                      className="neo-input mt-1"
                      placeholder="e.g., Autumn 2025"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="font-semibold">Start Date</Label>
                      <Input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="neo-input mt-1"
                        required
                      />
                    </div>
                    <div>
                      <Label className="font-semibold">End Date</Label>
                      <Input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="neo-input mt-1"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="font-semibold">Student Loan Amount (£)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={loanAmount}
                      onChange={(e) => setLoanAmount(e.target.value)}
                      className="neo-input mt-1"
                      placeholder="0.00"
                      required
                    />
                  </div>
                  <div>
                    <Label className="font-semibold">Other Income (£) - optional</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={otherIncome}
                      onChange={(e) => setOtherIncome(e.target.value)}
                      className="neo-input mt-1"
                      placeholder="Part-time job, grants, etc."
                    />
                  </div>
                  <Button 
                    type="submit" 
                    className="neo-btn w-full text-[#0A0A0A]" 
                    disabled={submitting}
                  >
                    {submitting ? 'Creating...' : 'Create Semester Budget'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Loan Stretch Calculator */}
          {loanStretch && (
            <motion.div 
              className={`neo-card p-6 mb-8`}
              style={{ backgroundColor: loanStretch.warning_level === 'safe' ? '#B4F8C8' : loanStretch.warning_level === 'warning' ? '#FBE7C6' : '#FFAEBC' }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="flex-shrink-0">
                  <div className="relative w-32 h-32">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        fill="none"
                        stroke="#E5E5E5"
                        strokeWidth="12"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        fill="none"
                        stroke={getWarningColor(loanStretch.warning_level)}
                        strokeWidth="12"
                        strokeDasharray={`${(loanStretch.confidence * 100) * 3.52} 352`}
                        className="transition-all duration-500"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-extrabold">{loanStretch.days_remaining}</span>
                      <span className="text-xs text-[#4A4A4A]">days</span>
                    </div>
                  </div>
                </div>
                <div className="flex-1 text-center md:text-left">
                  <h2 className="text-xl font-bold mb-2">Loan Stretch Prediction</h2>
                  <p className="text-[#4A4A4A] mb-2">
                    At your current spending rate of <strong>£{loanStretch.avg_daily_spend?.toFixed(2)}/day</strong>
                  </p>
                  <div className="flex items-center gap-2 justify-center md:justify-start">
                    {loanStretch.warning_level === 'safe' ? (
                      <><CheckCircle size={20} weight="fill" className="text-green-600" /> <span className="font-semibold text-green-600">You're on track!</span></>
                    ) : loanStretch.warning_level === 'warning' ? (
                      <><Warning size={20} weight="fill" className="text-orange-500" /> <span className="font-semibold text-orange-500">Getting tight</span></>
                    ) : (
                      <><Warning size={20} weight="fill" className="text-red-600" /> <span className="font-semibold text-red-600">Money running low!</span></>
                    )}
                  </div>
                  {loanStretch.predicted_run_out_date && (
                    <p className="text-sm text-[#4A4A4A] mt-2">
                      Predicted to run out: {new Date(loanStretch.predicted_run_out_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* Semesters List */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="neo-card p-6 animate-pulse">
                  <div className="h-6 bg-[#E5E5E5] rounded w-1/3 mb-4"></div>
                  <div className="h-4 bg-[#E5E5E5] rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : semesters.length === 0 ? (
            <div className="neo-card p-12 text-center">
              <Calendar size={64} className="mx-auto mb-4 text-[#4A4A4A] opacity-50" />
              <h3 className="text-xl font-bold mb-2">No semester budgets yet</h3>
              <p className="text-[#4A4A4A] mb-4">
                Create a semester budget to track your student loan and expenses
              </p>
              <Button onClick={() => setDialogOpen(true)} className="neo-btn text-[#0A0A0A]">
                Create Your First Semester
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {semesters.map((semester, idx) => {
                const percentage = semester.total_income > 0 ? ((semester.total_income - semester.total_spent) / semester.total_income) * 100 : 100;
                const isActive = new Date(semester.start_date) <= new Date() && new Date(semester.end_date) >= new Date();
                
                return (
                  <motion.div 
                    key={semester.semester_id}
                    className={`neo-card p-6 ${isActive ? 'border-[#B4F8C8]' : ''}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-xl font-bold">{semester.semester_name}</h3>
                          {isActive && (
                            <span className="text-xs bg-[#B4F8C8] px-2 py-0.5 rounded border border-[#0A0A0A] font-semibold">ACTIVE</span>
                          )}
                        </div>
                        <p className="text-sm text-[#4A4A4A]">
                          {new Date(semester.start_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} - {new Date(semester.end_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-extrabold flex items-center justify-end">
                          <CurrencyGbp size={20} weight="bold" />
                          {semester.remaining?.toFixed(2)}
                        </p>
                        <p className="text-sm text-[#4A4A4A]">remaining</p>
                      </div>
                    </div>

                    <div className="neo-progress mb-3">
                      <div 
                        className="neo-progress-fill"
                        style={{ 
                          width: `${Math.max(percentage, 0)}%`,
                          backgroundColor: percentage > 50 ? '#B4F8C8' : percentage > 20 ? '#FBE7C6' : '#FFAEBC'
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-[#4A4A4A]">Total Income</p>
                        <p className="font-bold">£{semester.total_income?.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-[#4A4A4A]">Spent</p>
                        <p className="font-bold">£{semester.total_spent?.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-[#4A4A4A]">Daily Budget</p>
                        <p className="font-bold">£{semester.daily_budget?.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-[#4A4A4A]">Runway</p>
                        <p className="font-bold">{semester.predicted_runway_days} days</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Tips */}
          <motion.div 
            className="neo-card p-6 mt-8 bg-[#A0E7E5]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h3 className="font-bold mb-3 flex items-center gap-2">
              <TrendUp size={20} weight="fill" /> Semester Budgeting Tips
            </h3>
            <ul className="space-y-2 text-sm">
              <li>• Student loans typically cover 3-4 months - plan accordingly</li>
              <li>• Set aside money for essentials (rent, food) before anything else</li>
              <li>• Consider part-time work to supplement your income</li>
              <li>• Use our Exam Mode during revision periods to reduce spending</li>
            </ul>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
