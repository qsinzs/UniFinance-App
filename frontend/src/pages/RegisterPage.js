import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { Wallet, ArrowLeft, EnvelopeSimple } from '@phosphor-icons/react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function formatApiErrorDetail(detail) {
  if (detail == null) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).filter(Boolean).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginWithGoogle, setUser } = useAuth();
  const navigate = useNavigate();

  // Verification state
  const [showVerification, setShowVerification] = useState(false);
  const [verificationCode, setVerificationCode] = useState(['', '', '', '', '', '']);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post(`${API}/auth/register`, { email, name, password });
      if (res.data.requires_verification) {
        setShowVerification(true);
        toast.success('Verification code sent to your email!');
      } else {
        setUser(res.data);
        toast.success('Account created successfully!');
        navigate('/dashboard');
      }
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail) || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCodeChange = (index, value) => {
    if (value.length > 1) value = value.slice(-1);
    if (!/^\d*$/.test(value)) return;
    
    const newCode = [...verificationCode];
    newCode[index] = value;
    setVerificationCode(newCode);
    
    // Auto-focus next input
    if (value && index < 5) {
      const next = document.getElementById(`code-${index + 1}`);
      if (next) next.focus();
    }
  };

  const handleCodeKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !verificationCode[index] && index > 0) {
      const prev = document.getElementById(`code-${index - 1}`);
      if (prev) prev.focus();
    }
  };

  const handleCodePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setVerificationCode(pasted.split(''));
      const last = document.getElementById('code-5');
      if (last) last.focus();
    }
  };

  const handleVerify = async () => {
    const code = verificationCode.join('');
    if (code.length !== 6) {
      toast.error('Please enter the full 6-digit code');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/verify-email`, { email, code });
      setUser(res.data);
      toast.success('Email verified! Welcome to UniFinance!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail) || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await axios.post(`${API}/auth/resend-code`, { email });
      toast.success('New code sent!');
    } catch (error) {
      toast.error('Failed to resend code');
    } finally {
      setResending(false);
    }
  };

  // Verification screen
  if (showVerification) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <button onClick={() => setShowVerification(false)} className="inline-flex items-center gap-2 text-[#4A4A4A] hover:text-[#0A0A0A] mb-8 transition-colors">
            <ArrowLeft size={20} weight="bold" />
            Back
          </button>

          <div className="neo-card p-8" data-testid="verification-card">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-[#A0E7E5] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
                <EnvelopeSimple size={24} weight="duotone" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">Verify Email</h1>
                <p className="text-[#4A4A4A] text-sm">Enter the 6-digit code sent to</p>
              </div>
            </div>

            <div className="neo-card p-3 bg-[#FBE7C6] mb-6 text-center">
              <p className="font-mono font-semibold text-sm" data-testid="verification-email">{email}</p>
            </div>

            <div className="flex gap-2 justify-center mb-6" onPaste={handleCodePaste}>
              {verificationCode.map((digit, i) => (
                <input
                  key={i}
                  id={`code-${i}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={e => handleCodeChange(i, e.target.value)}
                  onKeyDown={e => handleCodeKeyDown(i, e)}
                  className="w-12 h-14 text-center text-2xl font-extrabold border-2 border-[#0A0A0A] rounded-lg shadow-[2px_2px_0px_0px_rgba(10,10,10,1)] focus:outline-none focus:shadow-[3px_3px_0px_0px_rgba(10,10,10,1)] focus:bg-[#B4F8C8] transition-all"
                  data-testid={`code-input-${i}`}
                />
              ))}
            </div>

            <Button
              onClick={handleVerify}
              className="neo-btn neo-btn-secondary w-full text-[#0A0A0A] mb-4"
              disabled={loading || verificationCode.join('').length !== 6}
              data-testid="verify-code-button"
            >
              {loading ? 'Verifying...' : 'Verify & Continue'}
            </Button>

            <div className="text-center">
              <p className="text-sm text-[#4A4A4A] mb-2">Didn't receive the code?</p>
              <Button
                variant="ghost"
                onClick={handleResend}
                disabled={resending}
                className="text-[#0A0A0A] font-semibold underline"
                data-testid="resend-code-button"
              >
                {resending ? 'Sending...' : 'Resend Code'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 text-[#4A4A4A] hover:text-[#0A0A0A] mb-8 transition-colors">
          <ArrowLeft size={20} weight="bold" />
          Back to home
        </Link>

        <div className="neo-card p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-[#FFAEBC] border-2 border-[#0A0A0A] rounded-lg flex items-center justify-center">
              <Wallet size={24} weight="duotone" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Create Account</h1>
              <p className="text-[#4A4A4A] text-sm">Start your budgeting journey</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name" className="text-[#0A0A0A] font-semibold">Full Name</Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="neo-input mt-1"
                placeholder="Your name"
                required
                data-testid="register-name-input"
              />
            </div>

            <div>
              <Label htmlFor="email" className="text-[#0A0A0A] font-semibold">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="neo-input mt-1"
                placeholder="you@example.com"
                required
                data-testid="register-email-input"
              />
            </div>

            <div>
              <Label htmlFor="password" className="text-[#0A0A0A] font-semibold">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="neo-input mt-1"
                placeholder="Min 6 characters"
                required
                data-testid="register-password-input"
              />
            </div>

            <div>
              <Label htmlFor="confirmPassword" className="text-[#0A0A0A] font-semibold">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="neo-input mt-1"
                placeholder="Re-enter password"
                required
                data-testid="register-confirm-password-input"
              />
            </div>

            <Button
              type="submit"
              className="neo-btn neo-btn-secondary w-full text-[#0A0A0A]"
              disabled={loading}
              data-testid="register-submit-button"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t-2 border-[#0A0A0A]"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-[#4A4A4A] font-medium">or continue with</span>
            </div>
          </div>

          <Button
            type="button"
            onClick={loginWithGoogle}
            className="w-full bg-white border-2 border-[#0A0A0A] rounded-lg shadow-[4px_4px_0px_0px_rgba(10,10,10,1)] hover:shadow-[6px_6px_0px_0px_rgba(10,10,10,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all text-[#0A0A0A] font-semibold py-3"
            data-testid="google-register-button"
          >
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </Button>

          <p className="text-center text-[#4A4A4A] mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-[#0A0A0A] font-semibold hover:underline" data-testid="login-link">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
