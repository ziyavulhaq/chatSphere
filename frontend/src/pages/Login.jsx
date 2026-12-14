import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Logo } from '../components/common/Logo';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { SupabaseConfigBanner } from '../components/common/SupabaseConfigBanner';
import { resendVerificationEmail } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateEmail } from '../utils/validators';

export default function Login() {
  const { isAuthenticated, isSupabaseConfigured, signIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNeedsConfirmation(false);

    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    if (!isSupabaseConfigured) {
      setError('Supabase is not configured. Check your environment setup.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn({ email, password });
      showToast('Welcome back to ChatSphere!', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err?.message || 'Unable to sign in. Please verify your credentials.';
      if (msg.toLowerCase().includes('email not confirmed')) {
        setNeedsConfirmation(true);
        setError(
          'Your email is not confirmed yet. Check your inbox for the verification link, or turn off "Confirm email" in Supabase Authentication → Providers → Email for local testing.'
        );
      } else if (msg.toLowerCase().includes('invalid login credentials')) {
        setError(
          'Invalid email or password. If you have not registered yet, click "Create an account" below.'
        );
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) return;
    setResending(true);
    try {
      await resendVerificationEmail(email);
      showToast('Verification email resent. Check your inbox!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not resend email.', 'error');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-6 items-center">
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          className="hidden lg:flex flex-col justify-between rounded-[28px] bg-[#FFFFFF] border border-[#E2E8F0] p-10 min-h-[540px]"
        >
          <Logo size="lg" />
          <div className="space-y-4 my-auto">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-medium text-[#2563EB]">
              Real-time Messaging • Social Feed • Stories &amp; Reels
            </span>
            <h1 className="text-4xl font-display font-bold leading-tight text-[#0F172A]">
              Connect in real time across your{' '}
              <span className="text-[#2563EB]">social universe</span>.
            </h1>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Instant conversations, group channels, 24-hour stories, vertical reels, and creator discovery — unified in one clean, focused workspace.
            </p>
          </div>
          <div className="flex items-center gap-6 text-xs text-[#64748B]">
            <span>Realtime PostgreSQL Sync</span>
            <span>•</span>
            <span>Row-Level Security</span>
            <span>•</span>
            <span>Media Cloud Storage</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[28px] bg-[#FFFFFF] border border-[#E2E8F0] p-7 sm:p-9 space-y-6"
        >
          <div className="lg:hidden">
            <Logo />
          </div>

          <div>
            <h2 className="text-2xl font-display font-bold text-[#0F172A]">Sign in to ChatSphere</h2>
            <p className="text-sm text-[#64748B] mt-1">
              Enter your email and password to continue.
            </p>
          </div>

          <SupabaseConfigBanner />

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email address"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              icon={Lock}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-[#64748B] hover:text-[#0F172A]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            {error && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-700 space-y-2">
                <p>{error}</p>
                {needsConfirmation && (
                  <button
                    type="button"
                    disabled={resending}
                    onClick={handleResend}
                    className="underline font-semibold text-[#0F172A] hover:text-[#2563EB]"
                  >
                    {resending ? 'Sending...' : 'Resend verification email'}
                  </button>
                )}
              </div>
            )}

            <Button
              type="submit"
              loading={submitting}
              className="w-full"
              size="lg"
            >
              Sign In
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          <p className="text-center text-xs text-[#64748B]">
            New to ChatSphere?{' '}
            <Link to="/signup" className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors">
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
