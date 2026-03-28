import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Bank, 
  Plus,
  ArrowsClockwise,
  CheckCircle,
  Plugs,
  PlugsConnected,
  Trash,
  List,
  Warning,
  CurrencyGbp
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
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

export default function OpenBankingPage() {
  const [providers, setProviders] = useState([]);
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const [selectedBank, setSelectedBank] = useState('');
  const [accountType, setAccountType] = useState('current');
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(null);

  const fetchData = async () => {
    try {
      const [provRes, connRes] = await Promise.all([
        axios.get(`${API}/banking/providers`),
        axios.get(`${API}/banking/connections`)
      ]);
      setProviders(provRes.data);
      setConnections(connRes.data);
    } catch (e) {
      console.error('Failed to fetch banking data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleConnect = async () => {
    if (!selectedBank) return;
    setConnecting(true);
    try {
      const res = await axios.post(`${API}/banking/connect`, {
        bank_name: selectedBank,
        account_type: accountType
      });
      toast.success(`${res.data.message} ${res.data.transactions_imported} transactions imported.`);
      setConnectOpen(false);
      setSelectedBank('');
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to connect bank');
    } finally {
      setConnecting(false);
    }
  };

  const handleSync = async (connectionId) => {
    setSyncing(connectionId);
    try {
      const res = await axios.post(`${API}/banking/sync/${connectionId}`);
      toast.success(res.data.message);
      fetchData();
    } catch (e) {
      toast.error('Failed to sync');
    } finally {
      setSyncing(null);
    }
  };

  const handleDisconnect = async (connectionId) => {
    try {
      await axios.delete(`${API}/banking/connections/${connectionId}`);
      toast.success('Bank disconnected');
      fetchData();
    } catch (e) {
      toast.error('Failed to disconnect');
    }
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

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Open Banking</h1>
            <p className="text-[#4A4A4A] text-sm mt-1">Connect your bank accounts to auto-import transactions</p>
          </div>
          <Dialog open={connectOpen} onOpenChange={setConnectOpen}>
            <DialogTrigger asChild>
              <Button className="neo-card bg-[#A0E7E5] hover:bg-[#87CEEB] text-[#0A0A0A] gap-2" data-testid="connect-bank-btn">
                <Plus size={18} weight="bold" /> Connect Bank
              </Button>
            </DialogTrigger>
            <DialogContent className="neo-card max-w-md">
              <DialogHeader>
                <DialogTitle className="font-extrabold text-lg">Connect Your Bank</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="neo-card p-3 bg-[#FBE7C6] flex items-start gap-2">
                  <Warning size={20} className="flex-shrink-0 mt-0.5" />
                  <p className="text-xs">This is a <strong>demo integration</strong>. No real bank data is accessed. Mock transactions will be generated for testing.</p>
                </div>
                <div>
                  <Label>Select Bank</Label>
                  <Select value={selectedBank} onValueChange={setSelectedBank}>
                    <SelectTrigger data-testid="bank-select"><SelectValue placeholder="Choose your bank" /></SelectTrigger>
                    <SelectContent>
                      {providers.map(p => (
                        <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Account Type</Label>
                  <Select value={accountType} onValueChange={setAccountType}>
                    <SelectTrigger data-testid="account-type-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="current">Current Account</SelectItem>
                      <SelectItem value="savings">Savings Account</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  onClick={handleConnect} 
                  disabled={!selectedBank || connecting} 
                  className="w-full neo-card bg-[#A0E7E5] hover:bg-[#87CEEB] text-[#0A0A0A]"
                  data-testid="submit-connect-bank"
                >
                  {connecting ? 'Connecting...' : 'Connect Bank'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="neo-card p-8 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-[#0A0A0A] border-t-transparent rounded-full mx-auto mb-4"></div>
          </div>
        ) : (
          <>
            {/* Connected Banks */}
            {connections.length > 0 ? (
              <div className="space-y-4 mb-8" data-testid="bank-connections-list">
                <h2 className="font-extrabold text-lg">Connected Accounts</h2>
                {connections.map((conn, i) => (
                  <motion.div
                    key={conn.connection_id}
                    initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}}
                    className="neo-card p-5 flex items-center gap-4 flex-wrap"
                    data-testid={`bank-connection-${conn.connection_id}`}
                  >
                    <div className="w-12 h-12 bg-[#A0E7E5] border-2 border-[#0A0A0A] rounded-xl flex items-center justify-center">
                      <Bank size={24} weight="duotone" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold">{conn.bank_name}</p>
                      <p className="text-xs text-[#4A4A4A]">{conn.account_type} {conn.account_number}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <PlugsConnected size={14} className="text-green-600" />
                        <span className="text-xs text-green-600 font-semibold">Connected</span>
                        <span className="text-xs text-[#4A4A4A] ml-2">Last sync: {new Date(conn.last_synced).toLocaleString('en-GB')}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-[#4A4A4A]">Balance</p>
                      <p className="font-extrabold text-lg flex items-center gap-1"><CurrencyGbp size={18} />{conn.balance?.toFixed(2)}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSync(conn.connection_id)}
                        disabled={syncing === conn.connection_id}
                        className="neo-card gap-1"
                        data-testid={`sync-bank-${conn.connection_id}`}
                      >
                        <ArrowsClockwise size={16} className={syncing === conn.connection_id ? 'animate-spin' : ''} />
                        Sync
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDisconnect(conn.connection_id)}
                        className="text-red-500 hover:text-red-700"
                        data-testid={`disconnect-bank-${conn.connection_id}`}
                      >
                        <Trash size={16} />
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="neo-card p-8 text-center mb-8">
                <Plugs size={48} className="mx-auto mb-3 text-[#4A4A4A]" />
                <p className="font-semibold">No banks connected</p>
                <p className="text-sm text-[#4A4A4A] mt-1">Connect your bank to auto-import transactions and see your real balances.</p>
              </div>
            )}

            {/* Available Banks */}
            <div>
              <h2 className="font-extrabold text-lg mb-4">Supported Banks</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3" data-testid="bank-providers-grid">
                {providers.map((p, i) => {
                  const isConnected = connections.some(c => c.bank_name === p.name);
                  return (
                    <motion.div
                      key={p.id}
                      initial={{opacity:0,scale:0.95}} animate={{opacity:1,scale:1}} transition={{delay:i*0.03}}
                      className={`neo-card p-4 text-center ${isConnected ? 'bg-[#B4F8C8]' : 'bg-white'}`}
                    >
                      <Bank size={28} className="mx-auto mb-2" weight="duotone" />
                      <p className="text-xs font-semibold">{p.name}</p>
                      {isConnected && (
                        <div className="flex items-center justify-center gap-1 mt-1">
                          <CheckCircle size={12} className="text-green-600" weight="fill" />
                          <span className="text-xs text-green-600">Connected</span>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
