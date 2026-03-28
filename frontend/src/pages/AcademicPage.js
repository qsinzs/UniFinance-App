import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  GraduationCap, 
  Plus,
  CalendarBlank,
  ChartLine,
  Exam,
  Clock,
  Trash,
  List,
  TrendUp,
  Star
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

export default function AcademicPage() {
  const [records, setRecords] = useState([]);
  const [correlation, setCorrelation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('records');

  // Form state
  const [recordType, setRecordType] = useState('exam');
  const [subject, setSubject] = useState('');
  const [recordDate, setRecordDate] = useState('');
  const [value, setValue] = useState('');
  const [notes, setNotes] = useState('');

  const fetchRecords = async () => {
    try {
      const res = await axios.get(`${API}/academic/records`);
      setRecords(res.data);
    } catch (e) {
      console.error('Failed to fetch records');
    }
  };

  const fetchCorrelation = async () => {
    try {
      const res = await axios.get(`${API}/academic/correlation`);
      setCorrelation(res.data);
    } catch (e) {
      if (e.response?.status !== 403) console.error('Failed to fetch correlation');
    }
  };

  useEffect(() => {
    Promise.all([fetchRecords(), fetchCorrelation()]).finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject || !recordDate) return;
    setSubmitting(true);
    try {
      await axios.post(`${API}/academic/records`, {
        record_type: recordType,
        subject,
        date: new Date(recordDate).toISOString(),
        value: value ? parseFloat(value) : null,
        notes: notes || null
      });
      toast.success('Record added');
      setDialogOpen(false);
      setSubject(''); setRecordDate(''); setValue(''); setNotes('');
      fetchRecords();
      fetchCorrelation();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to add record');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/academic/records/${id}`);
      toast.success('Deleted');
      fetchRecords();
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const exams = records.filter(r => r.record_type === 'exam');
  const attendance = records.filter(r => r.record_type === 'attendance');
  const grades = records.filter(r => r.record_type === 'grade');

  const typeColors = { exam: '#FFAEBC', attendance: '#B4F8C8', grade: '#A0E7E5' };
  const typeIcons = { exam: Exam, attendance: Clock, grade: Star };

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

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Academic Tracker</h1>
            <p className="text-[#4A4A4A] text-sm mt-1">Track exams, grades & attendance vs your spending</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="neo-card bg-[#B4F8C8] hover:bg-[#98D8AA] text-[#0A0A0A] gap-2" data-testid="add-academic-record-btn">
                <Plus size={18} weight="bold" /> Add Record
              </Button>
            </DialogTrigger>
            <DialogContent className="neo-card">
              <DialogHeader>
                <DialogTitle className="font-extrabold text-lg">Add Academic Record</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4" data-testid="academic-record-form">
                <div>
                  <Label>Type</Label>
                  <Select value={recordType} onValueChange={setRecordType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="exam">Exam</SelectItem>
                      <SelectItem value="grade">Grade</SelectItem>
                      <SelectItem value="attendance">Attendance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Subject</Label>
                  <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Mathematics" required data-testid="academic-subject-input" />
                </div>
                <div>
                  <Label>Date</Label>
                  <Input type="date" value={recordDate} onChange={e => setRecordDate(e.target.value)} required data-testid="academic-date-input" />
                </div>
                <div>
                  <Label>{recordType === 'exam' ? 'Score (%)' : recordType === 'attendance' ? 'Hours' : 'Grade (%)'}</Label>
                  <Input type="number" step="0.1" value={value} onChange={e => setValue(e.target.value)} placeholder={recordType === 'attendance' ? 'e.g. 3' : 'e.g. 72'} data-testid="academic-value-input" />
                </div>
                <div>
                  <Label>Notes (optional)</Label>
                  <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any notes..." data-testid="academic-notes-input" />
                </div>
                <Button type="submit" disabled={submitting} className="w-full neo-card bg-[#B4F8C8] hover:bg-[#98D8AA] text-[#0A0A0A]" data-testid="submit-academic-record">
                  {submitting ? 'Saving...' : 'Save Record'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {[{id:'records',label:'Records'},{id:'insights',label:'Insights'}].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-semibold text-sm border-2 border-[#0A0A0A] transition-all ${
                activeTab === tab.id ? 'bg-[#B4F8C8] shadow-[2px_2px_0px_0px_rgba(10,10,10,1)]' : 'bg-white hover:bg-[#FAF9F6]'
              }`}
              data-testid={`tab-${tab.id}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="neo-card p-8 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-[#0A0A0A] border-t-transparent rounded-full mx-auto mb-4"></div>
            <p>Loading...</p>
          </div>
        ) : activeTab === 'records' ? (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="neo-card p-4 bg-[#FFAEBC]">
                <div className="flex items-center gap-2 mb-1">
                  <Exam size={20} weight="duotone" />
                  <span className="text-sm font-semibold">Exams</span>
                </div>
                <p className="text-2xl font-extrabold" data-testid="exam-count">{exams.length}</p>
                {exams.length > 0 && exams[0].value && (
                  <p className="text-xs text-[#4A4A4A]">Last: {exams[0].value}% in {exams[0].subject}</p>
                )}
              </motion.div>
              <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.1}} className="neo-card p-4 bg-[#B4F8C8]">
                <div className="flex items-center gap-2 mb-1">
                  <Clock size={20} weight="duotone" />
                  <span className="text-sm font-semibold">Attendance</span>
                </div>
                <p className="text-2xl font-extrabold" data-testid="attendance-count">{attendance.length} logs</p>
                <p className="text-xs text-[#4A4A4A]">{attendance.reduce((s,a) => s + (a.value||0), 0).toFixed(0)}h total</p>
              </motion.div>
              <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.2}} className="neo-card p-4 bg-[#A0E7E5]">
                <div className="flex items-center gap-2 mb-1">
                  <Star size={20} weight="duotone" />
                  <span className="text-sm font-semibold">Avg Grade</span>
                </div>
                <p className="text-2xl font-extrabold" data-testid="avg-grade">
                  {grades.filter(g => g.value).length > 0 
                    ? `${(grades.filter(g=>g.value).reduce((s,g)=>s+g.value,0) / grades.filter(g=>g.value).length).toFixed(1)}%`
                    : exams.filter(g => g.value).length > 0 
                    ? `${(exams.filter(g=>g.value).reduce((s,g)=>s+g.value,0) / exams.filter(g=>g.value).length).toFixed(1)}%`
                    : '--'}
                </p>
              </motion.div>
            </div>

            {/* Records List */}
            {records.length === 0 ? (
              <div className="neo-card p-8 text-center">
                <GraduationCap size={48} className="mx-auto mb-3 text-[#4A4A4A]" />
                <p className="text-[#4A4A4A]">No academic records yet. Add your first exam, grade, or attendance log!</p>
              </div>
            ) : (
              <div className="space-y-3" data-testid="academic-records-list">
                {records.map((record, i) => {
                  const Icon = typeIcons[record.record_type] || CalendarBlank;
                  return (
                    <motion.div
                      key={record.record_id || i}
                      initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:i*0.05}}
                      className="neo-card p-4 flex items-center gap-4"
                      data-testid={`academic-record-${record.record_id}`}
                    >
                      <div className="w-10 h-10 rounded-lg border-2 border-[#0A0A0A] flex items-center justify-center" style={{background: typeColors[record.record_type]}}>
                        <Icon size={20} weight="duotone" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm">{record.subject}</p>
                        <p className="text-xs text-[#4A4A4A] capitalize">{record.record_type} - {new Date(record.date).toLocaleDateString('en-GB')}</p>
                        {record.notes && <p className="text-xs text-[#6A6A6A] mt-0.5">{record.notes}</p>}
                      </div>
                      {record.value != null && (
                        <span className="neo-card px-3 py-1 text-sm font-bold" style={{background: typeColors[record.record_type]}}>
                          {record.record_type === 'attendance' ? `${record.value}h` : `${record.value}%`}
                        </span>
                      )}
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(record.record_id)} data-testid={`delete-record-${record.record_id}`}>
                        <Trash size={18} className="text-red-500" />
                      </Button>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* Insights Tab */
          <div className="space-y-4">
            {correlation ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="neo-card p-4 bg-[#FBE7C6]">
                    <p className="text-sm font-semibold mb-1">Total Exams Tracked</p>
                    <p className="text-2xl font-extrabold" data-testid="correlation-exams">{correlation.total_exams}</p>
                  </div>
                  <div className="neo-card p-4 bg-[#CDB4DB]">
                    <p className="text-sm font-semibold mb-1">Average Grade</p>
                    <p className="text-2xl font-extrabold" data-testid="correlation-avg-grade">{correlation.avg_grade ? `${correlation.avg_grade.toFixed(1)}%` : '--'}</p>
                  </div>
                  <div className="neo-card p-4 bg-[#A0E7E5]">
                    <p className="text-sm font-semibold mb-1">Attendance Hours</p>
                    <p className="text-2xl font-extrabold" data-testid="correlation-attendance">{correlation.total_attendance_hours?.toFixed(0) || 0}h</p>
                  </div>
                </div>

                {/* Insights */}
                <div className="neo-card p-6">
                  <h3 className="font-extrabold text-lg mb-4 flex items-center gap-2"><ChartLine size={22} /> Academic vs Finance Insights</h3>
                  <div className="space-y-3">
                    {correlation.insights?.map((insight, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 bg-[#FAF9F6] rounded-lg border-2 border-[#E5E5E5]">
                        <TrendUp size={20} className="text-[#4A4A4A] mt-0.5 flex-shrink-0" />
                        <p className="text-sm">{insight}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Weekly Data */}
                {correlation.weekly_data?.length > 0 && (
                  <div className="neo-card p-6">
                    <h3 className="font-extrabold mb-4">Weekly Breakdown</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b-2 border-[#0A0A0A]">
                            <th className="text-left py-2 font-semibold">Week</th>
                            <th className="text-right py-2 font-semibold">Spending</th>
                            <th className="text-right py-2 font-semibold">Exams</th>
                            <th className="text-right py-2 font-semibold">Avg Grade</th>
                            <th className="text-right py-2 font-semibold">Attendance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {correlation.weekly_data.map((w, i) => (
                            <tr key={i} className="border-b border-[#E5E5E5]">
                              <td className="py-2 font-mono text-xs">{w.week}</td>
                              <td className="py-2 text-right">{w.spending > 0 ? `£${w.spending.toFixed(2)}` : '-'}</td>
                              <td className="py-2 text-right">{w.exams || '-'}</td>
                              <td className="py-2 text-right">{w.avg_grade ? `${w.avg_grade.toFixed(1)}%` : '-'}</td>
                              <td className="py-2 text-right">{w.attendance ? `${w.attendance}h` : '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="neo-card p-8 text-center bg-[#FBE7C6]">
                <ChartLine size={48} className="mx-auto mb-3 text-[#4A4A4A]" />
                <p className="font-semibold">Academic-Finance Insights</p>
                <p className="text-sm text-[#4A4A4A] mt-1">Upgrade to Premium to see how your academic performance correlates with spending patterns.</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
