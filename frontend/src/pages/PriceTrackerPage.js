import { useState, useEffect } from 'react';
import { Sidebar, MobileNav } from './Dashboard';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Storefront, 
  Plus,
  MagnifyingGlass,
  Trash,
  CurrencyGbp,
  TrendDown,
  CalendarBlank,
  MapPin,
  List,
  CaretDown,
  CaretUp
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

const DAYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];

export default function PriceTrackerPage() {
  const [products, setProducts] = useState([]);
  const [entries, setEntries] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expandedProduct, setExpandedProduct] = useState(null);

  // Form state
  const [productName, setProductName] = useState('');
  const [venue, setVenue] = useState('');
  const [price, setPrice] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState('');
  const [notes, setNotes] = useState('');

  const fetchProducts = async () => {
    try {
      const res = await axios.get(`${API}/prices/products`);
      setProducts(res.data);
    } catch (e) {
      console.error('Failed to fetch products');
    }
  };

  const fetchEntries = async () => {
    try {
      const res = await axios.get(`${API}/prices`);
      setEntries(res.data);
    } catch (e) {
      console.error('Failed to fetch entries');
    }
  };

  useEffect(() => {
    Promise.all([fetchProducts(), fetchEntries()]).finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!productName || !price) return;
    setSubmitting(true);
    try {
      await axios.post(`${API}/prices`, {
        product_name: productName,
        venue: venue || null,
        price: parseFloat(price),
        day_of_week: dayOfWeek || null,
        notes: notes || null
      });
      toast.success('Price logged!');
      setDialogOpen(false);
      setProductName(''); setVenue(''); setPrice(''); setDayOfWeek(''); setNotes('');
      fetchProducts();
      fetchEntries();
    } catch (e) {
      toast.error('Failed to log price');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (entryId) => {
    try {
      await axios.delete(`${API}/prices/${entryId}`);
      toast.success('Deleted');
      fetchProducts();
      fetchEntries();
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const toggleExpand = async (productName) => {
    if (expandedProduct === productName) {
      setExpandedProduct(null);
      setComparison(null);
      return;
    }
    setExpandedProduct(productName);
    try {
      const res = await axios.get(`${API}/prices/compare/${encodeURIComponent(productName)}`);
      setComparison(res.data);
    } catch (e) {
      console.error('Failed to compare');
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

        <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Price Tracker</h1>
            <p className="text-[#4A4A4A] text-sm mt-1">Track prices at different venues & days to find the best deals</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="neo-card bg-[#FBE7C6] hover:bg-[#F0D5A0] text-[#0A0A0A] gap-2" data-testid="add-price-btn">
                <Plus size={18} weight="bold" /> Log Price
              </Button>
            </DialogTrigger>
            <DialogContent className="neo-card">
              <DialogHeader>
                <DialogTitle className="font-extrabold text-lg">Log a Price</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4" data-testid="price-entry-form">
                <div>
                  <Label>Product / Item</Label>
                  <Input 
                    value={productName} 
                    onChange={e => setProductName(e.target.value)} 
                    placeholder="e.g. Double Vodka" 
                    required 
                    list="product-suggestions"
                    data-testid="price-product-input"
                  />
                  <datalist id="product-suggestions">
                    {products.map(p => <option key={p.product_name} value={p.product_name} />)}
                  </datalist>
                </div>
                <div>
                  <Label>Venue / Store</Label>
                  <Input value={venue} onChange={e => setVenue(e.target.value)} placeholder="e.g. Tiger Tiger, Tesco" data-testid="price-venue-input" />
                </div>
                <div>
                  <Label>Price (£)</Label>
                  <Input type="number" step="0.01" value={price} onChange={e => setPrice(e.target.value)} placeholder="e.g. 4.50" required data-testid="price-amount-input" />
                </div>
                <div>
                  <Label>Day of Week (optional)</Label>
                  <Select value={dayOfWeek} onValueChange={setDayOfWeek}>
                    <SelectTrigger data-testid="price-day-select"><SelectValue placeholder="Any day" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">Any day</SelectItem>
                      {DAYS.map(d => <SelectItem key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Notes (optional)</Label>
                  <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g. Happy hour deal" data-testid="price-notes-input" />
                </div>
                <Button type="submit" disabled={submitting} className="w-full neo-card bg-[#FBE7C6] hover:bg-[#F0D5A0] text-[#0A0A0A]" data-testid="submit-price-entry">
                  {submitting ? 'Saving...' : 'Log Price'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="neo-card p-8 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-[#0A0A0A] border-t-transparent rounded-full mx-auto mb-4"></div>
          </div>
        ) : products.length === 0 ? (
          <div className="neo-card p-8 text-center">
            <Storefront size={48} className="mx-auto mb-3 text-[#4A4A4A]" />
            <p className="font-semibold">No prices tracked yet</p>
            <p className="text-sm text-[#4A4A4A] mt-1">Start logging prices for drinks, food, or anything else to find the cheapest places and days!</p>
          </div>
        ) : (
          <div className="space-y-4" data-testid="products-list">
            {products.map((product, i) => (
              <motion.div
                key={product.product_name}
                initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}}
              >
                {/* Product Summary Card */}
                <div 
                  className="neo-card p-5 cursor-pointer transition-all hover:bg-[#FAF9F6]"
                  onClick={() => toggleExpand(product.product_name)}
                  data-testid={`product-card-${product.product_name.replace(/\s+/g, '-').toLowerCase()}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-[#FBE7C6] border-2 border-[#0A0A0A] rounded-xl flex items-center justify-center">
                      <Storefront size={24} weight="duotone" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold">{product.product_name}</p>
                      <p className="text-xs text-[#4A4A4A]">
                        {product.entry_count} entries across {product.venues.length} venue{product.venues.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-[#4A4A4A]">£{product.min_price.toFixed(2)}</span>
                        <span className="text-xs text-[#4A4A4A]">-</span>
                        <span className="text-sm text-[#4A4A4A]">£{product.max_price.toFixed(2)}</span>
                      </div>
                      {product.savings_potential > 0 && (
                        <p className="text-xs font-semibold text-green-600 flex items-center gap-1 justify-end">
                          <TrendDown size={14} /> Save £{product.savings_potential.toFixed(2)}
                        </p>
                      )}
                    </div>
                    {expandedProduct === product.product_name ? <CaretUp size={20} /> : <CaretDown size={20} />}
                  </div>
                </div>

                {/* Expanded Comparison */}
                {expandedProduct === product.product_name && comparison && (
                  <motion.div 
                    initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} 
                    className="neo-card p-5 mt-2 bg-[#FAF9F6]"
                    data-testid={`product-comparison-${product.product_name.replace(/\s+/g, '-').toLowerCase()}`}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* By Venue */}
                      <div>
                        <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><MapPin size={16} /> By Venue</h3>
                        <div className="space-y-2">
                          {Object.entries(comparison.by_venue || {}).map(([venueName, data]) => (
                            <div key={venueName} className="flex items-center justify-between p-3 bg-white rounded-lg border border-[#E5E5E5]">
                              <div>
                                <p className="text-sm font-semibold">{venueName}</p>
                                <p className="text-xs text-[#4A4A4A]">{data.entries} entries</p>
                              </div>
                              <span className={`font-bold text-sm ${venueName === comparison.cheapest_venue ? 'text-green-600' : ''}`}>
                                £{data.avg_price.toFixed(2)}
                                {venueName === comparison.cheapest_venue && <span className="text-xs ml-1">Best!</span>}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* By Day */}
                      <div>
                        <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><CalendarBlank size={16} /> By Day</h3>
                        <div className="space-y-2">
                          {Object.entries(comparison.by_day || {}).map(([day, avgPrice]) => (
                            <div key={day} className="flex items-center justify-between p-3 bg-white rounded-lg border border-[#E5E5E5]">
                              <p className="text-sm font-semibold capitalize">{day}</p>
                              <span className={`font-bold text-sm ${day === comparison.cheapest_day ? 'text-green-600' : ''}`}>
                                £{avgPrice.toFixed(2)}
                                {day === comparison.cheapest_day && <span className="text-xs ml-1">Cheapest!</span>}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Recent Entries */}
                    <div className="mt-4">
                      <h3 className="font-bold text-sm mb-2">Recent Entries</h3>
                      <div className="space-y-1">
                        {comparison.all_entries?.slice(0, 10).map((entry) => (
                          <div key={entry.entry_id} className="flex items-center justify-between p-2 text-xs bg-white rounded border border-[#E5E5E5]">
                            <div className="flex items-center gap-3">
                              <span className="font-semibold">{entry.venue || 'N/A'}</span>
                              <span className="text-[#4A4A4A] capitalize">{entry.day_of_week || '-'}</span>
                              {entry.notes && <span className="text-[#6A6A6A] italic">{entry.notes}</span>}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold">£{entry.price.toFixed(2)}</span>
                              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); handleDelete(entry.entry_id); }}>
                                <Trash size={12} className="text-red-400" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
