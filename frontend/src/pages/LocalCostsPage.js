import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  MapPin, 
  CurrencyGbp,
  House,
  ShoppingCart,
  Train,
  Lightning,
  Student,
  ArrowsDownUp,
  List
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '../components/ui/select';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function LocalCostsPage() {
  const { user } = useAuth();
  const [costs, setCosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedUni, setSelectedUni] = useState(user?.university || '');
  const [sortBy, setSortBy] = useState('cost_of_living_index');

  const fetchCosts = async () => {
    try {
      const res = await axios.get(`${API}/local-costs`);
      setCosts(res.data);
    } catch (error) {
      console.error('Failed to fetch costs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCosts();
  }, []);

  const sortedCosts = [...costs].sort((a, b) => {
    if (sortBy === 'cost_of_living_index') return a.cost_of_living_index - b.cost_of_living_index;
    if (sortBy === 'avg_rent') return a.avg_rent - b.avg_rent;
    if (sortBy === 'student_population') return b.student_population - a.student_population;
    return 0;
  });

  const selectedCost = costs.find(c => c.university.toLowerCase().includes(selectedUni.toLowerCase()));

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Sidebar />
      <MobileNav isOpen={mobileNavOpen} setIsOpen={setMobileNavOpen} />
      
      {/* Mobile Header */}
      <div className="mobile-nav fixed top-0 left-0 right-0 bg-white border-b-2 border-[#0A0A0A] p-4 z-30 flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)}>
          <List size={24} />
        </Button>
        <span className="font-bold">Local Costs</span>
        <div className="w-10"></div>
      </div>
      
      <main className="main-content ml-64 p-8 pt-20 md:pt-8" data-testid="local-costs-page">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Local Cost Comparison</h1>
            <p className="text-[#4A4A4A]">Compare living costs across UK universities</p>
          </div>

          {/* University Selector */}
          <div className="neo-card p-4 mb-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Select value={selectedUni} onValueChange={setSelectedUni}>
                  <SelectTrigger className="neo-input">
                    <SelectValue placeholder="Select your university" />
                  </SelectTrigger>
                  <SelectContent className="neo-card">
                    {costs.map((cost) => (
                      <SelectItem key={cost.university} value={cost.university}>
                        {cost.university}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <ArrowsDownUp size={20} />
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="neo-input w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="neo-card">
                    <SelectItem value="cost_of_living_index">Cost Index</SelectItem>
                    <SelectItem value="avg_rent">Rent</SelectItem>
                    <SelectItem value="student_population">Students</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Selected University Details */}
          {selectedCost && (
            <motion.div 
              className="neo-card p-6 mb-6 bg-[#B4F8C8]"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-white border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
                  <Student size={28} weight="duotone" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">{selectedCost.university}</h2>
                  <p className="text-[#4A4A4A]">{selectedCost.city}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white border-2 border-[#0A0A0A] rounded-lg p-4 text-center">
                  <House size={24} className="mx-auto mb-2" weight="duotone" />
                  <p className="text-xs text-[#4A4A4A]">Avg Rent</p>
                  <p className="text-xl font-extrabold flex items-center justify-center">
                    <CurrencyGbp size={18} weight="bold" />
                    {selectedCost.avg_rent}
                  </p>
                  <p className="text-xs text-[#4A4A4A]">/month</p>
                </div>
                <div className="bg-white border-2 border-[#0A0A0A] rounded-lg p-4 text-center">
                  <ShoppingCart size={24} className="mx-auto mb-2" weight="duotone" />
                  <p className="text-xs text-[#4A4A4A]">Groceries</p>
                  <p className="text-xl font-extrabold flex items-center justify-center">
                    <CurrencyGbp size={18} weight="bold" />
                    {selectedCost.avg_groceries_weekly}
                  </p>
                  <p className="text-xs text-[#4A4A4A]">/week</p>
                </div>
                <div className="bg-white border-2 border-[#0A0A0A] rounded-lg p-4 text-center">
                  <Train size={24} className="mx-auto mb-2" weight="duotone" />
                  <p className="text-xs text-[#4A4A4A]">Transport</p>
                  <p className="text-xl font-extrabold flex items-center justify-center">
                    <CurrencyGbp size={18} weight="bold" />
                    {selectedCost.avg_transport_monthly}
                  </p>
                  <p className="text-xs text-[#4A4A4A]">/month</p>
                </div>
                <div className="bg-white border-2 border-[#0A0A0A] rounded-lg p-4 text-center">
                  <Lightning size={24} className="mx-auto mb-2" weight="duotone" />
                  <p className="text-xs text-[#4A4A4A]">Utilities</p>
                  <p className="text-xl font-extrabold flex items-center justify-center">
                    <CurrencyGbp size={18} weight="bold" />
                    {selectedCost.avg_utilities_monthly}
                  </p>
                  <p className="text-xs text-[#4A4A4A]">/month</p>
                </div>
              </div>
            </motion.div>
          )}

          {/* All Universities Comparison */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="neo-card p-4 animate-pulse">
                  <div className="h-6 bg-[#E5E5E5] rounded w-1/3 mb-2"></div>
                  <div className="h-4 bg-[#E5E5E5] rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <h3 className="font-bold text-lg">All Universities</h3>
              {sortedCosts.map((cost, idx) => {
                const isSelected = cost.university === selectedUni;
                const costLevel = cost.cost_of_living_index < 0.75 ? 'low' : cost.cost_of_living_index < 0.9 ? 'medium' : 'high';
                
                return (
                  <motion.div 
                    key={cost.university}
                    className={`neo-card p-4 cursor-pointer transition-colors ${isSelected ? 'bg-[#B4F8C8]' : 'hover:bg-[#FAF9F6]'}`}
                    onClick={() => setSelectedUni(cost.university)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                  >
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white border-2 border-[#0A0A0A] text-sm font-bold">
                          {idx + 1}
                        </div>
                        <div>
                          <h4 className="font-semibold">{cost.university}</h4>
                          <p className="text-sm text-[#4A4A4A] flex items-center gap-1">
                            <MapPin size={14} /> {cost.city}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <div className="text-center">
                          <p className="font-bold">£{cost.avg_rent}</p>
                          <p className="text-xs text-[#4A4A4A]">rent/mo</p>
                        </div>
                        <div className={`px-2 py-1 rounded border border-[#0A0A0A] text-xs font-semibold ${
                          costLevel === 'low' ? 'bg-[#B4F8C8]' : costLevel === 'medium' ? 'bg-[#FBE7C6]' : 'bg-[#FFAEBC]'
                        }`}>
                          {(cost.cost_of_living_index * 100).toFixed(0)}% index
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Info */}
          <motion.div 
            className="neo-card p-6 mt-8 bg-[#A0E7E5]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h3 className="font-bold mb-2">📊 About the Cost Index</h3>
            <p className="text-sm">
              The cost of living index is relative to the UK average (1.0). 
              A score below 1.0 means cheaper than average, above 1.0 means more expensive.
              London typically has the highest costs at around 1.2x the national average.
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
