import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  ChartLine, 
  PiggyBank, 
  Target, 
  Sparkle, 
  CheckCircle, 
  Student,
  ArrowRight,
  ShieldCheck,
  Lightning
} from '@phosphor-icons/react';

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
};

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/register');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 bg-[#FAF9F6]/90 backdrop-blur-sm border-b-2 border-[#0A0A0A] z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-[#B4F8C8] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
                <Wallet size={24} weight="duotone" />
              </div>
              <span className="text-xl font-extrabold tracking-tight">StudentBudget</span>
            </div>
            <div className="flex items-center gap-4">
              {isAuthenticated ? (
                <Button
                  onClick={() => navigate('/dashboard')}
                  className="neo-btn text-[#0A0A0A]"
                  data-testid="nav-dashboard-button"
                >
                  Dashboard
                </Button>
              ) : (
                <>
                  <Link to="/login" className="text-[#4A4A4A] hover:text-[#0A0A0A] font-semibold transition-colors" data-testid="nav-login-link">
                    Sign In
                  </Link>
                  <Button
                    onClick={() => navigate('/register')}
                    className="neo-btn text-[#0A0A0A]"
                    data-testid="nav-get-started-button"
                  >
                    Get Started
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            className="grid lg:grid-cols-2 gap-12 items-center"
            initial="initial"
            animate="animate"
            variants={staggerContainer}
          >
            <motion.div variants={fadeInUp}>
              <div className="inline-flex items-center gap-2 bg-[#A0E7E5] border-2 border-[#0A0A0A] rounded-full px-4 py-2 mb-6">
                <Student size={20} weight="duotone" />
                <span className="text-sm font-semibold">Built for UK Students</span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0A0A0A] mb-6">
                Take Control of Your{' '}
                <span className="relative">
                  <span className="relative z-10">Student Budget</span>
                  <span className="absolute bottom-2 left-0 right-0 h-4 bg-[#B4F8C8] -z-0"></span>
                </span>
              </h1>
              <p className="text-lg text-[#4A4A4A] mb-8 max-w-lg">
                Simple, powerful budgeting designed specifically for university students. Track spending, set goals, and make every pound count.
              </p>
              <div className="flex flex-wrap gap-4">
                <Button
                  onClick={handleGetStarted}
                  className="neo-btn text-[#0A0A0A] inline-flex items-center gap-2"
                  data-testid="hero-get-started-button"
                >
                  Start Free <ArrowRight size={20} weight="bold" />
                </Button>
                <a
                  href="#features"
                  className="neo-btn bg-white text-[#0A0A0A] inline-flex items-center gap-2"
                  data-testid="hero-learn-more-button"
                >
                  Learn More
                </a>
              </div>
            </motion.div>
            <motion.div variants={fadeInUp} className="relative">
              <div className="neo-card p-6 lg:p-8">
                <img
                  src="https://static.prod-images.emergentagent.com/jobs/70d58a3c-0d12-437f-9313-14832ce95456/images/3b2507006f2587eb78f4e7d975beced967efcef4e19c35ca77ed9e53dc0175bf.png"
                  alt="Student budgeting illustration"
                  className="w-full rounded-lg"
                />
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-white border-y-2 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight mb-4">
              Everything You Need to Budget Like a Pro
            </h2>
            <p className="text-[#4A4A4A] max-w-2xl mx-auto">
              From tracking daily expenses to setting long-term savings goals, we've got you covered.
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: ChartLine, title: 'Expense Tracking', desc: 'Log every purchase and see where your money goes', color: '#B4F8C8' },
              { icon: Target, title: 'Budget Goals', desc: 'Set monthly limits for each spending category', color: '#FFAEBC' },
              { icon: PiggyBank, title: 'Savings Goals', desc: 'Save for holidays, textbooks, or emergency funds', color: '#FBE7C6' },
              { icon: Sparkle, title: 'AI Insights', desc: 'Get personalized tips to optimize your spending', color: '#B4A0FF', premium: true },
            ].map((feature, i) => (
              <motion.div
                key={feature.title}
                className="neo-card p-6 relative"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                {feature.premium && (
                  <span className="premium-badge absolute -top-3 -right-3">PREMIUM</span>
                )}
                <div 
                  className="w-14 h-14 border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center mb-4"
                  style={{ backgroundColor: feature.color }}
                >
                  <feature.icon size={28} weight="duotone" />
                </div>
                <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                <p className="text-[#4A4A4A] text-sm">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight mb-6">
                Track What Matters to Students
              </h2>
              <p className="text-[#4A4A4A] mb-8">
                Unlike generic budgeting apps, we focus on categories that actually matter for university life.
              </p>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { name: 'Food & Groceries', color: '#B4F8C8' },
                  { name: 'Rent & Bills', color: '#FFAEBC' },
                  { name: 'Textbooks', color: '#FBE7C6' },
                  { name: 'Transport', color: '#A0E7E5' },
                  { name: 'Entertainment', color: '#CDB4DB' },
                  { name: 'Utilities', color: '#A0E7E5' },
                ].map((cat) => (
                  <div key={cat.name} className="flex items-center gap-3">
                    <div 
                      className="w-4 h-4 border-2 border-[#0A0A0A] rounded"
                      style={{ backgroundColor: cat.color }}
                    ></div>
                    <span className="font-medium">{cat.name}</span>
                  </div>
                ))}
              </div>
            </motion.div>
            <motion.div
              className="neo-card p-6"
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <img
                src="https://images.pexels.com/photos/8199566/pexels-photo-8199566.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
                alt="Student studying"
                className="w-full rounded-lg"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-4 sm:px-6 lg:px-8 bg-white border-y-2 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight mb-4">
              Simple, Student-Friendly Pricing
            </h2>
            <p className="text-[#4A4A4A] max-w-2xl mx-auto">
              Start free, upgrade when you need more. Verified students get an exclusive discount!
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {/* Free Tier */}
            <motion.div
              className="neo-card p-6"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h3 className="text-xl font-bold mb-2">Free</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-extrabold">£0</span>
                <span className="text-[#4A4A4A]">/month</span>
              </div>
              <ul className="space-y-3 mb-6">
                {['Basic expense tracking', 'Up to 3 budgets', '1 savings goal', 'Monthly summary'].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle size={20} weight="fill" className="text-[#B4F8C8]" />
                    <span className="text-sm">{item}</span>
                  </li>
                ))}
              </ul>
              <Button 
                onClick={handleGetStarted}
                className="w-full bg-[#E5E5E5] border-2 border-[#0A0A0A] rounded-lg shadow-[4px_4px_0px_0px_rgba(10,10,10,1)] text-[#0A0A0A] font-semibold py-3 hover:shadow-[6px_6px_0px_0px_rgba(10,10,10,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all"
                data-testid="pricing-free-button"
              >
                Get Started
              </Button>
            </motion.div>

            {/* Premium Tier */}
            <motion.div
              className="neo-card p-6 border-[#B4A0FF] relative"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <span className="premium-badge absolute -top-3 right-4">MOST POPULAR</span>
              <h3 className="text-xl font-bold mb-2">Premium</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-extrabold">£4.99</span>
                <span className="text-[#4A4A4A]">/month</span>
              </div>
              <ul className="space-y-3 mb-6">
                {['Unlimited expense tracking', 'Unlimited budgets', 'Unlimited savings goals', 'AI-powered insights', 'Advanced analytics', '6-month trends'].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle size={20} weight="fill" className="text-[#B4A0FF]" />
                    <span className="text-sm">{item}</span>
                  </li>
                ))}
              </ul>
              <Button 
                onClick={handleGetStarted}
                className="neo-btn neo-btn-purple w-full text-[#0A0A0A]"
                data-testid="pricing-premium-button"
              >
                Upgrade to Premium
              </Button>
            </motion.div>

            {/* Student Premium */}
            <motion.div
              className="neo-card p-6 bg-[#FBE7C6]"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center gap-2 mb-2">
                <Student size={24} weight="duotone" />
                <h3 className="text-xl font-bold">Student Premium</h3>
              </div>
              <div className="flex items-baseline gap-1 mb-2">
                <span className="text-4xl font-extrabold">£2.49</span>
                <span className="text-[#4A4A4A]">/month</span>
              </div>
              <p className="text-sm text-[#4A4A4A] mb-4">50% off with .ac.uk email</p>
              <ul className="space-y-3 mb-6">
                {['All Premium features', 'Student verification badge', 'Priority support', 'Early access to features'].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle size={20} weight="fill" className="text-[#0A0A0A]" />
                    <span className="text-sm">{item}</span>
                  </li>
                ))}
              </ul>
              <Button 
                onClick={handleGetStarted}
                className="w-full bg-[#0A0A0A] text-white border-2 border-[#0A0A0A] rounded-lg shadow-[4px_4px_0px_0px_rgba(10,10,10,0.3)] font-semibold py-3 hover:shadow-[6px_6px_0px_0px_rgba(10,10,10,0.3)] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all"
                data-testid="pricing-student-button"
              >
                Verify & Save 50%
              </Button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: ShieldCheck, title: 'UK Data Protection', desc: 'GDPR compliant and your data stays in the UK' },
              { icon: Lightning, title: 'Quick Setup', desc: 'Start tracking in under 2 minutes' },
              { icon: Student, title: 'Student Focused', desc: 'Built by students, for students' },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                className="text-center"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="w-16 h-16 bg-[#A0E7E5] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center mx-auto mb-4">
                  <item.icon size={32} weight="duotone" />
                </div>
                <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                <p className="text-[#4A4A4A] text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            className="neo-card p-8 sm:p-12 text-center bg-[#B4F8C8]"
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight mb-4">
              Ready to Take Control?
            </h2>
            <p className="text-[#4A4A4A] mb-8 max-w-lg mx-auto">
              Join thousands of UK students who are already budgeting smarter. Start your free account today.
            </p>
            <Button
              onClick={handleGetStarted}
              className="neo-btn bg-[#0A0A0A] text-white inline-flex items-center gap-2"
              data-testid="cta-get-started-button"
            >
              Get Started Free <ArrowRight size={20} weight="bold" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t-2 border-[#0A0A0A]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#B4F8C8] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
              <Wallet size={16} weight="duotone" />
            </div>
            <span className="font-bold">StudentBudget</span>
          </div>
          <p className="text-sm text-[#4A4A4A]">
            © {new Date().getFullYear()} StudentBudget. Made for UK students.
          </p>
        </div>
      </footer>
    </div>
  );
}
