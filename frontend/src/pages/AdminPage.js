import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  ShieldCheck,
  MagnifyingGlass,
  Users,
  CurrencyGbp,
  CaretLeft,
  CaretRight,
  PencilSimple,
  Crown,
  List,
  ChartBar,
  Receipt
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const tierColors = {
  free: '#E5E5E5',
  premium: '#B4A0FF',
  student_premium: '#B4F8C8',
};
const tierLabels = {
  free: 'Free',
  premium: 'Premium',
  student_premium: 'Student Premium',
};

export default function AdminPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Edit dialog
  const [editUser, setEditUser] = useState(null);
  const [editTier, setEditTier] = useState('');
  const [editMonths, setEditMonths] = useState('');
  const [editVerified, setEditVerified] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchStats = async () => {
    try {
      const res = await axios.get(`${API}/admin/stats`);
      setStats(res.data);
    } catch (e) {
      console.error('Failed to fetch stats');
    }
  };

  const fetchUsers = async () => {
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: '15' });
      if (search) params.set('search', search);
      if (tierFilter) params.set('tier', tierFilter);
      const res = await axios.get(`${API}/admin/users?${params}`);
      setUsers(res.data.users);
      setTotal(res.data.total);
      setPages(res.data.pages);
    } catch (e) {
      if (e.response?.status === 403) toast.error('Admin access required');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStats(); }, []);
  useEffect(() => { fetchUsers(); }, [page, search, tierFilter]);

  const openEdit = (u) => {
    setEditUser(u);
    setEditTier(u.subscription_tier || 'free');
    setEditVerified(u.is_student_verified || false);
    setEditMonths('');
  };

  const handleSave = async () => {
    if (!editUser) return;
    setSaving(true);
    try {
      const update = { subscription_tier: editTier, is_student_verified: editVerified };
      if (editMonths && parseInt(editMonths) > 0) update.subscription_months = parseInt(editMonths);
      
      await axios.put(`${API}/admin/users/${editUser.user_id}`, update);
      toast.success(`Updated ${editUser.name}`);
      setEditUser(null);
      fetchUsers();
      fetchStats();
    } catch (e) {
      toast.error('Failed to update user');
    } finally {
      setSaving(false);
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#FAF9F6]">
        <Sidebar />
        <main className="md:ml-64 p-4 md:p-8">
          <div className="neo-card p-8 text-center bg-[#FFAEBC]">
            <ShieldCheck size={48} className="mx-auto mb-3" />
            <h1 className="text-2xl font-extrabold">Admin Access Required</h1>
            <p className="text-[#4A4A4A] mt-2">You don't have permission to view this page.</p>
          </div>
        </main>
      </div>
    );
  }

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

        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
            <ShieldCheck size={32} weight="duotone" /> Admin Panel
          </h1>
          <p className="text-[#4A4A4A] text-sm mt-1">Manage users, subscriptions, and view platform stats</p>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="neo-card p-4 bg-[#A0E7E5]">
              <Users size={20} weight="duotone" className="mb-1" />
              <p className="text-2xl font-extrabold" data-testid="stat-total-users">{stats.total_users}</p>
              <p className="text-xs text-[#4A4A4A]">Total Users</p>
            </motion.div>
            <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.05}} className="neo-card p-4 bg-[#B4A0FF]">
              <Crown size={20} weight="duotone" className="mb-1" />
              <p className="text-2xl font-extrabold" data-testid="stat-premium">{stats.premium_users + stats.student_premium_users}</p>
              <p className="text-xs text-[#4A4A4A]">Premium Users</p>
            </motion.div>
            <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.1}} className="neo-card p-4 bg-[#FBE7C6]">
              <Receipt size={20} weight="duotone" className="mb-1" />
              <p className="text-2xl font-extrabold" data-testid="stat-transactions">{stats.total_transactions}</p>
              <p className="text-xs text-[#4A4A4A]">Transactions</p>
            </motion.div>
            <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.15}} className="neo-card p-4 bg-[#B4F8C8]">
              <CurrencyGbp size={20} weight="duotone" className="mb-1" />
              <p className="text-2xl font-extrabold" data-testid="stat-revenue">£{stats.total_revenue.toFixed(2)}</p>
              <p className="text-xs text-[#4A4A4A]">Donations</p>
            </motion.div>
          </div>
        )}

        {/* Search & Filter */}
        <div className="flex gap-3 mb-4 flex-wrap">
          <div className="flex-1 min-w-[200px] relative">
            <MagnifyingGlass size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4A4A4A]" />
            <Input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by name or email..."
              className="pl-10"
              data-testid="admin-search-input"
            />
          </div>
          <Select value={tierFilter} onValueChange={v => { setTierFilter(v === 'all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-[180px]" data-testid="admin-tier-filter">
              <SelectValue placeholder="All Tiers" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tiers</SelectItem>
              <SelectItem value="free">Free</SelectItem>
              <SelectItem value="premium">Premium</SelectItem>
              <SelectItem value="student_premium">Student Premium</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Users Table */}
        <div className="neo-card overflow-hidden" data-testid="admin-users-table">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-[#0A0A0A] bg-[#FAF9F6]">
                  <th className="text-left p-3 font-semibold">User</th>
                  <th className="text-left p-3 font-semibold">Email</th>
                  <th className="text-left p-3 font-semibold">Tier</th>
                  <th className="text-left p-3 font-semibold">Student</th>
                  <th className="text-left p-3 font-semibold">Joined</th>
                  <th className="text-right p-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u, i) => (
                  <tr key={u.user_id} className="border-b border-[#E5E5E5] hover:bg-[#FAF9F6]" data-testid={`user-row-${u.user_id}`}>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full border-2 border-[#0A0A0A] flex items-center justify-center text-xs font-bold" style={{background: tierColors[u.subscription_tier] || '#E5E5E5'}}>
                          {u.name?.charAt(0)?.toUpperCase()}
                        </div>
                        <span className="font-semibold">{u.name}</span>
                      </div>
                    </td>
                    <td className="p-3 text-[#4A4A4A] font-mono text-xs">{u.email}</td>
                    <td className="p-3">
                      <span className="px-2 py-1 rounded-full text-xs font-bold border border-[#0A0A0A]" style={{background: tierColors[u.subscription_tier]}}>
                        {tierLabels[u.subscription_tier] || u.subscription_tier}
                      </span>
                    </td>
                    <td className="p-3">{u.is_student_verified ? <span className="text-green-600 font-bold text-xs">Verified</span> : <span className="text-[#4A4A4A] text-xs">No</span>}</td>
                    <td className="p-3 text-xs text-[#4A4A4A]">{u.created_at ? new Date(u.created_at).toLocaleDateString('en-GB') : '-'}</td>
                    <td className="p-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(u)} className="gap-1" data-testid={`edit-user-${u.user_id}`}>
                        <PencilSimple size={14} /> Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between p-3 border-t border-[#E5E5E5]">
            <p className="text-xs text-[#4A4A4A]">{total} users total</p>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)} data-testid="admin-prev-page">
                <CaretLeft size={16} />
              </Button>
              <span className="text-sm font-semibold">{page} / {pages || 1}</span>
              <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => setPage(p => p + 1)} data-testid="admin-next-page">
                <CaretRight size={16} />
              </Button>
            </div>
          </div>
        </div>

        {/* Edit Dialog */}
        <Dialog open={!!editUser} onOpenChange={(open) => !open && setEditUser(null)}>
          <DialogContent className="neo-card">
            <DialogHeader>
              <DialogTitle className="font-extrabold text-lg">Edit User: {editUser?.name}</DialogTitle>
            </DialogHeader>
            {editUser && (
              <div className="space-y-4" data-testid="edit-user-form">
                <p className="text-sm text-[#4A4A4A] font-mono">{editUser.email}</p>
                
                <div>
                  <Label>Subscription Tier</Label>
                  <Select value={editTier} onValueChange={setEditTier}>
                    <SelectTrigger data-testid="edit-tier-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="premium">Premium</SelectItem>
                      <SelectItem value="student_premium">Student Premium</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Add Subscription Months</Label>
                  <Input type="number" min="0" value={editMonths} onChange={e => setEditMonths(e.target.value)} placeholder="e.g. 3 (adds 3 months)" data-testid="edit-months-input" />
                  <p className="text-xs text-[#4A4A4A] mt-1">Leave blank to not change subscription end date</p>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="studentVerified"
                    checked={editVerified}
                    onChange={e => setEditVerified(e.target.checked)}
                    className="w-4 h-4"
                    data-testid="edit-student-verified"
                  />
                  <Label htmlFor="studentVerified">Student Verified</Label>
                </div>

                <Button onClick={handleSave} disabled={saving} className="w-full neo-card bg-[#B4F8C8] hover:bg-[#98D8AA] text-[#0A0A0A]" data-testid="save-user-edit">
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
