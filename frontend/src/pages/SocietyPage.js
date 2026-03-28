import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  UsersThree, 
  Plus,
  CurrencyGbp,
  Copy,
  SignIn,
  Trash,
  List,
  FlagBanner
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

export default function SocietyPage() {
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupDetail, setGroupDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Create group form
  const [createOpen, setCreateOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupBudget, setGroupBudget] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Join group form
  const [joinOpen, setJoinOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState('');

  // Add expense form
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('other');

  const fetchGroups = async () => {
    try {
      const res = await axios.get(`${API}/groups`);
      setGroups(res.data);
    } catch (e) {
      console.error('Failed to fetch groups');
    } finally {
      setLoading(false);
    }
  };

  const fetchGroupDetail = async (groupId) => {
    try {
      const res = await axios.get(`${API}/groups/${groupId}`);
      setGroupDetail(res.data);
    } catch (e) {
      toast.error('Failed to load group');
    }
  };

  useEffect(() => { fetchGroups(); }, []);

  useEffect(() => {
    if (selectedGroup) fetchGroupDetail(selectedGroup);
  }, [selectedGroup]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!groupName || !groupBudget) return;
    setSubmitting(true);
    try {
      const res = await axios.post(`${API}/groups`, {
        name: groupName,
        description: groupDesc || null,
        total_budget: parseFloat(groupBudget),
        members: []
      });
      toast.success(`Created ${res.data.name}`);
      setCreateOpen(false);
      setGroupName(''); setGroupDesc(''); setGroupBudget('');
      fetchGroups();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to create group');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!inviteCode) return;
    setSubmitting(true);
    try {
      const res = await axios.post(`${API}/groups/join`, { invite_code: inviteCode });
      toast.success(res.data.message);
      setJoinOpen(false);
      setInviteCode('');
      fetchGroups();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to join group');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expDesc || !expAmount || !selectedGroup) return;
    setSubmitting(true);
    try {
      await axios.post(`${API}/groups/${selectedGroup}/expenses`, {
        description: expDesc,
        amount: parseFloat(expAmount),
        category: expCategory
      });
      toast.success('Expense added');
      setExpenseOpen(false);
      setExpDesc(''); setExpAmount(''); setExpCategory('other');
      fetchGroupDetail(selectedGroup);
      fetchGroups();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to add expense');
    } finally {
      setSubmitting(false);
    }
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success('Invite code copied!');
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

        <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Societies & Groups</h1>
            <p className="text-[#4A4A4A] text-sm mt-1">Manage shared budgets for clubs and societies</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="neo-card gap-2" data-testid="join-group-btn">
                  <SignIn size={18} /> Join
                </Button>
              </DialogTrigger>
              <DialogContent className="neo-card">
                <DialogHeader><DialogTitle className="font-extrabold">Join a Group</DialogTitle></DialogHeader>
                <form onSubmit={handleJoin} className="space-y-4" data-testid="join-group-form">
                  <div>
                    <Label>Invite Code</Label>
                    <Input value={inviteCode} onChange={e => setInviteCode(e.target.value)} placeholder="e.g. GRP1A2B3C4D" required data-testid="invite-code-input" />
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full neo-card bg-[#A0E7E5] hover:bg-[#87CEEB] text-[#0A0A0A]" data-testid="submit-join">
                    {submitting ? 'Joining...' : 'Join Group'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button className="neo-card bg-[#CDB4DB] hover:bg-[#B4A0FF] text-[#0A0A0A] gap-2" data-testid="create-group-btn">
                  <Plus size={18} weight="bold" /> Create Group
                </Button>
              </DialogTrigger>
              <DialogContent className="neo-card">
                <DialogHeader><DialogTitle className="font-extrabold">Create Society/Group</DialogTitle></DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4" data-testid="create-group-form">
                  <div>
                    <Label>Name</Label>
                    <Input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="e.g. Football Society" required data-testid="group-name-input" />
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Input value={groupDesc} onChange={e => setGroupDesc(e.target.value)} placeholder="Optional description" data-testid="group-desc-input" />
                  </div>
                  <div>
                    <Label>Total Budget (£)</Label>
                    <Input type="number" step="0.01" value={groupBudget} onChange={e => setGroupBudget(e.target.value)} placeholder="e.g. 500" required data-testid="group-budget-input" />
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full neo-card bg-[#CDB4DB] hover:bg-[#B4A0FF] text-[#0A0A0A]" data-testid="submit-create-group">
                    {submitting ? 'Creating...' : 'Create Group'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {loading ? (
          <div className="neo-card p-8 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-[#0A0A0A] border-t-transparent rounded-full mx-auto mb-4"></div>
          </div>
        ) : groups.length === 0 ? (
          <div className="neo-card p-8 text-center">
            <FlagBanner size={48} className="mx-auto mb-3 text-[#4A4A4A]" />
            <p className="font-semibold">No groups yet</p>
            <p className="text-sm text-[#4A4A4A] mt-1">Create a group for your society, or join one with an invite code.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Groups List */}
            <div className="lg:col-span-1 space-y-3" data-testid="groups-list">
              {groups.map((group, i) => {
                const pct = group.total_budget > 0 ? (group.spent / group.total_budget) * 100 : 0;
                return (
                  <motion.div
                    key={group.group_id}
                    initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}}
                    onClick={() => setSelectedGroup(group.group_id)}
                    className={`neo-card p-4 cursor-pointer transition-all ${
                      selectedGroup === group.group_id ? 'bg-[#CDB4DB]' : 'bg-white hover:bg-[#FAF9F6]'
                    }`}
                    data-testid={`group-card-${group.group_id}`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 bg-[#CDB4DB] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
                        <UsersThree size={20} weight="duotone" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm truncate">{group.name}</p>
                        <p className="text-xs text-[#4A4A4A]">{group.members?.length || 0} members</p>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-[#E5E5E5] rounded-full overflow-hidden border border-[#0A0A0A]">
                      <div className="h-full rounded-full transition-all" style={{
                        width: `${Math.min(pct, 100)}%`,
                        background: pct > 90 ? '#FFAEBC' : pct > 70 ? '#FBE7C6' : '#B4F8C8'
                      }}></div>
                    </div>
                    <p className="text-xs text-[#4A4A4A] mt-1">£{group.spent?.toFixed(2)} / £{group.total_budget?.toFixed(2)}</p>
                  </motion.div>
                );
              })}
            </div>

            {/* Group Detail */}
            <div className="lg:col-span-2">
              {groupDetail ? (
                <div className="space-y-4">
                  <div className="neo-card p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-xl font-extrabold">{groupDetail.name}</h2>
                        {groupDetail.description && <p className="text-sm text-[#4A4A4A]">{groupDetail.description}</p>}
                      </div>
                      <Dialog open={expenseOpen} onOpenChange={setExpenseOpen}>
                        <DialogTrigger asChild>
                          <Button className="neo-card bg-[#FFAEBC] hover:bg-[#FFB6C1] text-[#0A0A0A] gap-2" data-testid="add-group-expense-btn">
                            <Plus size={16} /> Expense
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="neo-card">
                          <DialogHeader><DialogTitle className="font-extrabold">Add Group Expense</DialogTitle></DialogHeader>
                          <form onSubmit={handleAddExpense} className="space-y-4" data-testid="add-group-expense-form">
                            <div>
                              <Label>Description</Label>
                              <Input value={expDesc} onChange={e => setExpDesc(e.target.value)} placeholder="e.g. Kit purchase" required data-testid="expense-desc-input" />
                            </div>
                            <div>
                              <Label>Amount (£)</Label>
                              <Input type="number" step="0.01" value={expAmount} onChange={e => setExpAmount(e.target.value)} placeholder="e.g. 25.00" required data-testid="expense-amount-input" />
                            </div>
                            <Button type="submit" disabled={submitting} className="w-full neo-card bg-[#FFAEBC] hover:bg-[#FFB6C1] text-[#0A0A0A]" data-testid="submit-group-expense">
                              {submitting ? 'Adding...' : 'Add Expense'}
                            </Button>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </div>

                    {/* Budget Progress */}
                    <div className="mb-4">
                      <div className="flex justify-between text-sm mb-1">
                        <span>Budget Used</span>
                        <span className="font-bold">£{groupDetail.spent?.toFixed(2)} / £{groupDetail.total_budget?.toFixed(2)}</span>
                      </div>
                      <div className="w-full h-4 bg-[#E5E5E5] rounded-full overflow-hidden border-2 border-[#0A0A0A]">
                        <div className="h-full rounded-full transition-all" style={{
                          width: `${Math.min((groupDetail.spent / groupDetail.total_budget) * 100, 100)}%`,
                          background: (groupDetail.spent / groupDetail.total_budget) > 0.9 ? '#FFAEBC' : '#B4F8C8'
                        }}></div>
                      </div>
                    </div>

                    {/* Invite Code */}
                    {groupDetail.invite_code && (
                      <div className="flex items-center gap-2 p-3 bg-[#FBE7C6] rounded-lg border-2 border-[#0A0A0A]">
                        <span className="text-sm font-semibold">Invite Code:</span>
                        <code className="font-mono font-bold" data-testid="group-invite-code">{groupDetail.invite_code}</code>
                        <Button variant="ghost" size="icon" onClick={() => copyCode(groupDetail.invite_code)} data-testid="copy-invite-code">
                          <Copy size={16} />
                        </Button>
                      </div>
                    )}

                    {/* Members */}
                    <div className="mt-4">
                      <h3 className="font-bold text-sm mb-2">Members ({groupDetail.members?.length})</h3>
                      <div className="flex flex-wrap gap-2">
                        {groupDetail.members?.map((m, i) => (
                          <span key={i} className="px-3 py-1 bg-[#E5E5E5] rounded-full text-xs font-semibold border border-[#0A0A0A]">
                            {m.name || m.user_id} {m.role === 'admin' && '(Admin)'}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Expenses List */}
                  <div className="neo-card p-6">
                    <h3 className="font-extrabold mb-4">Expenses</h3>
                    {groupDetail.expenses?.length > 0 ? (
                      <div className="space-y-2" data-testid="group-expenses-list">
                        {groupDetail.expenses.map((exp, i) => (
                          <div key={exp.expense_id || i} className="flex items-center justify-between p-3 bg-[#FAF9F6] rounded-lg border border-[#E5E5E5]">
                            <div>
                              <p className="text-sm font-semibold">{exp.description}</p>
                              <p className="text-xs text-[#4A4A4A]">By {exp.added_by_name || 'Member'} - {new Date(exp.created_at).toLocaleDateString('en-GB')}</p>
                            </div>
                            <span className="font-bold text-sm">£{exp.amount?.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[#4A4A4A]">No expenses recorded yet.</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="neo-card p-8 text-center">
                  <UsersThree size={48} className="mx-auto mb-3 text-[#4A4A4A]" />
                  <p className="text-[#4A4A4A]">Select a group to view details</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
