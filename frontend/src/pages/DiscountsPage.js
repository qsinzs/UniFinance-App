import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Tag, 
  ShoppingCart,
  FilmStrip,
  Hamburger,
  TShirt,
  FirstAid,
  Globe,
  Percent,
  List,
  MagnifyingGlass
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CATEGORY_ICONS = {
  subscriptions: ShoppingCart,
  entertainment: FilmStrip,
  food: Hamburger,
  clothing: TShirt,
  health: FirstAid,
  groceries: ShoppingCart,
  textbooks: Globe,
};

const CATEGORY_COLORS = {
  subscriptions: '#DDA0DD',
  entertainment: '#CDB4DB',
  food: '#B4F8C8',
  clothing: '#FFB6C1',
  health: '#98FB98',
  groceries: '#98D8AA',
  textbooks: '#FBE7C6',
};

export default function DiscountsPage() {
  const [discounts, setDiscounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchDiscounts = async () => {
    try {
      const res = await axios.get(`${API}/discounts`);
      setDiscounts(res.data);
    } catch (error) {
      console.error('Failed to fetch discounts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiscounts();
  }, []);

  const categories = [...new Set(discounts.map(d => d.category))];

  const filteredDiscounts = discounts.filter(d => {
    if (filter !== 'all' && d.category !== filter) return false;
    if (search && !d.name.toLowerCase().includes(search.toLowerCase()) && !d.description.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Sidebar />
      <MobileNav isOpen={mobileNavOpen} setIsOpen={setMobileNavOpen} />
      
      {/* Mobile Header */}
      <div className="mobile-nav fixed top-0 left-0 right-0 bg-white border-b-2 border-[#0A0A0A] p-4 z-30 flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)}>
          <List size={24} />
        </Button>
        <span className="font-bold">Student Discounts</span>
        <div className="w-10"></div>
      </div>
      
      <main className="main-content ml-64 p-8 pt-20 md:pt-8" data-testid="discounts-page">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Student Discounts</h1>
            <p className="text-[#4A4A4A]">Save money with exclusive student deals</p>
          </div>

          {/* Search & Filters */}
          <div className="neo-card p-4 mb-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4A4A4A]" />
                <Input
                  placeholder="Search discounts..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="neo-input pl-10"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => setFilter('all')}
                  className={`px-3 py-1.5 border-2 border-[#0A0A0A] rounded-lg text-sm font-semibold transition-all ${
                    filter === 'all' ? 'bg-[#0A0A0A] text-white' : 'bg-white hover:bg-[#FAF9F6]'
                  }`}
                >
                  All
                </Button>
                {categories.map((cat) => (
                  <Button
                    key={cat}
                    onClick={() => setFilter(cat)}
                    className={`px-3 py-1.5 border-2 border-[#0A0A0A] rounded-lg text-sm font-semibold capitalize transition-all ${
                      filter === cat ? 'bg-[#0A0A0A] text-white' : 'bg-white hover:bg-[#FAF9F6]'
                    }`}
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Discounts Grid */}
          {loading ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="neo-card p-6 animate-pulse">
                  <div className="h-6 bg-[#E5E5E5] rounded w-1/2 mb-4"></div>
                  <div className="h-4 bg-[#E5E5E5] rounded w-3/4"></div>
                </div>
              ))}
            </div>
          ) : filteredDiscounts.length === 0 ? (
            <div className="neo-card p-12 text-center">
              <Tag size={64} className="mx-auto mb-4 text-[#4A4A4A] opacity-50" />
              <h3 className="text-xl font-bold mb-2">No discounts found</h3>
              <p className="text-[#4A4A4A]">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {filteredDiscounts.map((discount, idx) => {
                const Icon = CATEGORY_ICONS[discount.category] || Tag;
                const color = CATEGORY_COLORS[discount.category] || '#E5E5E5';
                
                return (
                  <motion.div 
                    key={discount.merchant_id}
                    className="neo-card p-6"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <div className="flex items-start gap-4">
                      <div 
                        className="w-14 h-14 rounded-lg border-2 border-[#0A0A0A] flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: color }}
                      >
                        <Icon size={28} weight="duotone" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-lg">{discount.name}</h3>
                          <span className="flex items-center gap-1 bg-[#B4F8C8] border-2 border-[#0A0A0A] px-2 py-0.5 rounded text-sm font-bold flex-shrink-0">
                            <Percent size={14} weight="bold" />
                            {discount.discount_percent}
                          </span>
                        </div>
                        <p className="text-sm text-[#4A4A4A] mt-1">{discount.description}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className={`text-xs px-2 py-0.5 rounded border border-[#0A0A0A] capitalize ${discount.online ? 'bg-[#A0E7E5]' : 'bg-[#FBE7C6]'}`}>
                            {discount.online ? 'Online' : 'In-Store'}
                          </span>
                          {discount.code && (
                            <span className="text-xs px-2 py-0.5 rounded border border-[#0A0A0A] bg-white font-mono">
                              Code: {discount.code}
                            </span>
                          )}
                        </div>
                        {discount.location && (
                          <p className="text-xs text-[#4A4A4A] mt-1">{discount.location}</p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Info Card */}
          <motion.div 
            className="neo-card p-6 mt-8 bg-[#CDB4DB]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h3 className="font-bold mb-2">💡 Pro Tip</h3>
            <p className="text-sm">
              Always carry your student ID! Many shops offer discounts that aren't advertised. 
              Apps like UNiDAYS and StudentBeans can help you find even more deals.
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
