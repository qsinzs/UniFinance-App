import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  CurrencyGbp,
  TrendUp,
  TrendDown,
  PiggyBank,
  ShieldCheck,
  Warning
} from '@phosphor-icons/react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function GuardianViewPage() {
  const { shareToken } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API}/guardian/view/${shareToken}`);
        setData(res.data);
      } catch (err) {
        if (err.response?.status === 404) {
          setError('This link is invalid or has expired.');
        } else if (err.response?.status === 410) {
          setError('This link has expired. Please ask for a new one.');
        } else {
          setError('Failed to load data.');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [shareToken]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">
        <div className="neo-card p-8 text-center">
          <div className="animate-spin w-8 h-8 border-4 border-[#0A0A0A] border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-[#4A4A4A]">Loading financial summary...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
        <div className="neo-card p-8 text-center max-w-md">
          <Warning size={64} className="mx-auto mb-4 text-[#FFAEBC]" />
          <h1 className="text-2xl font-extrabold mb-2">Link Not Valid</h1>
          <p className="text-[#4A4A4A] mb-6">{error}</p>
          <Link to="/" className="neo-btn inline-block text-[#0A0A0A]">
            Go to UniFinance
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] p-4 sm:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div 
          className="neo-card p-6 mb-6 bg-[#B4F8C8]"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white border-2 border-[#0A0A0A] rounded-full flex items-center justify-center">
              <Wallet size={28} weight="duotone" />
            </div>
            <div>
              <p className="text-sm text-[#4A4A4A]">Financial Summary for</p>
              <h1 className="text-2xl font-extrabold">{data.student_name}</h1>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-[#4A4A4A]">
            <ShieldCheck size={18} />
            <span>
              {data.access_level === 'limited' ? 'Limited view - some details hidden' : 'Full access view'}
            </span>
          </div>
        </motion.div>

        {/* Monthly Overview */}
        <motion.div 
          className="neo-card p-6 mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h2 className="text-xl font-bold mb-4">
            {new Date(data.year, data.month - 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
          </h2>
          
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-[#B4F8C8] border-2 border-[#0A0A0A] rounded-lg">
              <TrendUp size={24} className="mx-auto mb-2" weight="duotone" />
              <p className="text-xs text-[#4A4A4A]">Income</p>
              <p className="text-xl font-extrabold flex items-center justify-center">
                <CurrencyGbp size={18} weight="bold" />
                {data.total_income?.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="text-center p-4 bg-[#FFAEBC] border-2 border-[#0A0A0A] rounded-lg">
              <TrendDown size={24} className="mx-auto mb-2" weight="duotone" />
              <p className="text-xs text-[#4A4A4A]">Expenses</p>
              <p className="text-xl font-extrabold flex items-center justify-center">
                <CurrencyGbp size={18} weight="bold" />
                {data.total_expenses?.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="text-center p-4 bg-[#A0E7E5] border-2 border-[#0A0A0A] rounded-lg">
              <Wallet size={24} className="mx-auto mb-2" weight="duotone" />
              <p className="text-xs text-[#4A4A4A]">Balance</p>
              <p className={`text-xl font-extrabold flex items-center justify-center ${data.balance < 0 ? 'text-red-600' : ''}`}>
                <CurrencyGbp size={18} weight="bold" />
                {data.balance?.toFixed(2) || '0.00'}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Savings Goals (if full access) */}
        {data.access_level === 'full' && data.savings_goals && data.savings_goals.length > 0 && (
          <motion.div 
            className="neo-card p-6 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <PiggyBank size={24} weight="duotone" /> Savings Goals
            </h2>
            <div className="space-y-3">
              {data.savings_goals.map((goal, idx) => {
                const percentage = (goal.current_amount / goal.target_amount) * 100;
                return (
                  <div key={idx} className="p-4 bg-[#FAF9F6] border-2 border-[#0A0A0A] rounded-lg">
                    <div className="flex justify-between mb-2">
                      <span className="font-semibold">{goal.name}</span>
                      <span className="text-sm">
                        £{goal.current_amount?.toFixed(2)} / £{goal.target_amount?.toFixed(2)}
                      </span>
                    </div>
                    <div className="neo-progress h-4">
                      <div 
                        className="neo-progress-fill bg-[#B4F8C8]"
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#4A4A4A] mt-1">{percentage.toFixed(0)}% complete</p>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Limited Access Notice */}
        {data.message && (
          <motion.div 
            className="neo-card p-4 bg-[#FBE7C6] text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <p className="text-sm">{data.message}</p>
          </motion.div>
        )}

        {/* Footer */}
        <div className="text-center mt-8 text-sm text-[#4A4A4A]">
          <p>Powered by <Link to="/" className="font-semibold hover:underline">UniFinance</Link></p>
          <p>Helping UK students manage their finances</p>
        </div>
      </div>
    </div>
  );
}
