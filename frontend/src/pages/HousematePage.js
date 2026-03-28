import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  UsersThree, 
  Plus,
  CurrencyGbp,
  House,
  Lightning,
  CheckCircle,
  Clock,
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

export default function HousematePage() {
  const [houses, setHouses] = useState([]);
  const [bills, setBills] = useState({});
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  
  // Create house form
  const [houseDialogOpen, setHouseDialogOpen] = useState(false);
  const [houseName, setHouseName] = useState('');
  const [monthlyRent, setMonthlyRent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Create bill form
  const [billDialogOpen, setBillDialogOpen] = useState(false);
  const [selectedHouse, setSelectedHouse] = useState(null);
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDate, setBillDueDate] = useState('');

  const fetchData = async () => {
    try {
      const housesRes = await axios.get(`${API}/houses`);
      setHouses(housesRes.data);
      
      // Fetch bills for each house
      const billsData = {};
      for (const house of housesRes.data) {
        const billsRes = await axios.get(`${API}/houses/${house.house_id}/bills`);
        billsData[house.house_id] = billsRes.data;
      }
      setBills(billsData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateHouse = async (e) => {
    e.preventDefault();
    if (!houseName || !monthlyRent) {
      toast.error('Please fill in all fields');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API}/houses`, {
        name: houseName,
        monthly_rent: parseFloat(monthlyRent),
        housemates: []
      });
      toast.success('House created!');
      setHouseDialogOpen(false);
      setHouseName('');
      setMonthlyRent('');
      fetchData();
    } catch (error) {
      toast.error('Failed to create house');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateBill = async (e) => {
    e.preventDefault();
    if (!billName || !billAmount || !billDueDate || !selectedHouse) {
      toast.error('Please fill in all fields');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API}/houses/${selectedHouse}/bills`, {
        house_id: selectedHouse,
        name: billName,
        amount: parseFloat(billAmount),
        due_date: new Date(billDueDate).toISOString(),
        split_equally: true
      });
      toast.success('Bill added!');
      setBillDialogOpen(false);
      setBillName('');
      setBillAmount('');
      setBillDueDate('');
      setSelectedHouse(null);
      fetchData();
    } catch (error) {
      toast.error('Failed to add bill');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPaid = async (billId) => {
    try {
      await axios.post(`${API}/bills/${billId}/pay`);
      toast.success('Marked as paid!');
      fetchData();
    } catch (error) {
      toast.error('Failed to mark as paid');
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
        <span className="font-bold">Housemates</span>
        <div className="w-10"></div>
      </div>
      
      <main className="main-content ml-64 p-8 pt-20 md:pt-8" data-testid="housemates-page">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Housemates & Bills</h1>
              <p className="text-[#4A4A4A]">Split rent and utilities with your housemates</p>
            </div>
            <Dialog open={houseDialogOpen} onOpenChange={setHouseDialogOpen}>
              <DialogTrigger asChild>
                <Button className="neo-btn text-[#0A0A0A] inline-flex items-center gap-2" data-testid="add-house-btn">
                  <Plus size={20} weight="bold" /> Add House
                </Button>
              </DialogTrigger>
              <DialogContent className="neo-card max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-xl font-extrabold">Add House</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateHouse} className="space-y-4 mt-4">
                  <div>
                    <Label className="font-semibold">House Name</Label>
                    <Input
                      value={houseName}
                      onChange={(e) => setHouseName(e.target.value)}
                      className="neo-input mt-1"
                      placeholder="e.g., 42 Student Lane"
                      required
                    />
                  </div>
                  <div>
                    <Label className="font-semibold">Monthly Rent (£)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={monthlyRent}
                      onChange={(e) => setMonthlyRent(e.target.value)}
                      className="neo-input mt-1"
                      placeholder="Total rent for the house"
                      required
                    />
                  </div>
                  <Button 
                    type="submit" 
                    className="neo-btn w-full text-[#0A0A0A]" 
                    disabled={submitting}
                  >
                    {submitting ? 'Creating...' : 'Create House'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Houses */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="neo-card p-6 animate-pulse">
                  <div className="h-6 bg-[#E5E5E5] rounded w-1/3 mb-4"></div>
                  <div className="h-4 bg-[#E5E5E5] rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : houses.length === 0 ? (
            <div className="neo-card p-12 text-center">
              <House size={64} className="mx-auto mb-4 text-[#4A4A4A] opacity-50" />
              <h3 className="text-xl font-bold mb-2">No houses yet</h3>
              <p className="text-[#4A4A4A] mb-4">
                Add your house to start splitting bills with housemates
              </p>
              <Button onClick={() => setHouseDialogOpen(true)} className="neo-btn text-[#0A0A0A]">
                Add Your House
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {houses.map((house, idx) => {
                const houseBills = bills[house.house_id] || [];
                const unpaidBills = houseBills.filter(b => !b.paid_by?.includes(house.owner_id));
                
                return (
                  <motion.div 
                    key={house.house_id}
                    className="neo-card p-6"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold flex items-center gap-2">
                          <House size={24} weight="duotone" />
                          {house.name}
                        </h3>
                        <p className="text-[#4A4A4A]">
                          Monthly rent: £{house.monthly_rent?.toFixed(2)}
                        </p>
                      </div>
                      <Button
                        onClick={() => {
                          setSelectedHouse(house.house_id);
                          setBillDialogOpen(true);
                        }}
                        className="neo-btn neo-btn-blue text-[#0A0A0A] text-sm"
                      >
                        <Lightning size={16} className="mr-1" /> Add Bill
                      </Button>
                    </div>

                    {/* Housemates */}
                    <div className="flex items-center gap-2 mb-4">
                      <UsersThree size={20} weight="duotone" />
                      <span className="text-sm text-[#4A4A4A]">
                        {house.housemates?.length || 1} housemate(s)
                      </span>
                    </div>

                    {/* Bills */}
                    {houseBills.length > 0 ? (
                      <div className="space-y-2">
                        <h4 className="font-semibold text-sm text-[#4A4A4A] mb-2">Bills</h4>
                        {houseBills.map((bill) => {
                          const isPaid = bill.paid_by?.length > 0;
                          const myShare = bill.splits?.[house.owner_id] || bill.amount;
                          const isOverdue = new Date(bill.due_date) < new Date() && !isPaid;
                          
                          return (
                            <div 
                              key={bill.bill_id}
                              className={`p-4 rounded-lg border-2 border-[#0A0A0A] ${isPaid ? 'bg-[#B4F8C8]' : isOverdue ? 'bg-[#FFAEBC]' : 'bg-[#FAF9F6]'}`}
                            >
                              <div className="flex justify-between items-center">
                                <div>
                                  <p className="font-semibold">{bill.name}</p>
                                  <p className="text-sm text-[#4A4A4A] flex items-center gap-1">
                                    <Clock size={14} />
                                    Due: {new Date(bill.due_date).toLocaleDateString('en-GB')}
                                    {isOverdue && <span className="text-red-600 font-semibold ml-2">OVERDUE</span>}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="font-bold flex items-center justify-end">
                                    <CurrencyGbp size={16} weight="bold" />
                                    {myShare.toFixed(2)}
                                  </p>
                                  <p className="text-xs text-[#4A4A4A]">your share</p>
                                </div>
                              </div>
                              {!isPaid && (
                                <Button
                                  onClick={() => handleMarkPaid(bill.bill_id)}
                                  className="mt-2 w-full neo-btn text-[#0A0A0A] text-sm py-2"
                                >
                                  <CheckCircle size={16} className="mr-1" /> Mark as Paid
                                </Button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-[#4A4A4A]">No bills yet</p>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Add Bill Dialog */}
          <Dialog open={billDialogOpen} onOpenChange={setBillDialogOpen}>
            <DialogContent className="neo-card max-w-md">
              <DialogHeader>
                <DialogTitle className="text-xl font-extrabold">Add Bill</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateBill} className="space-y-4 mt-4">
                <div>
                  <Label className="font-semibold">Bill Name</Label>
                  <Input
                    value={billName}
                    onChange={(e) => setBillName(e.target.value)}
                    className="neo-input mt-1"
                    placeholder="e.g., Electricity, Water, Internet"
                    required
                  />
                </div>
                <div>
                  <Label className="font-semibold">Total Amount (£)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={billAmount}
                    onChange={(e) => setBillAmount(e.target.value)}
                    className="neo-input mt-1"
                    placeholder="0.00"
                    required
                  />
                </div>
                <div>
                  <Label className="font-semibold">Due Date</Label>
                  <Input
                    type="date"
                    value={billDueDate}
                    onChange={(e) => setBillDueDate(e.target.value)}
                    className="neo-input mt-1"
                    required
                  />
                </div>
                <Button 
                  type="submit" 
                  className="neo-btn w-full text-[#0A0A0A]" 
                  disabled={submitting}
                >
                  {submitting ? 'Adding...' : 'Add Bill'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </main>
    </div>
  );
}
