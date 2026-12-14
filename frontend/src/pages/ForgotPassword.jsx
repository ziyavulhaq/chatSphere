import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Send } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { SupabaseConfigBanner } from '../components/common/SupabaseConfigBanner';
import { sendPasswordResetEmail } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { validateEmail } from '../utils/validators';

export default function ForgotPassword() {
  const { isSupabaseConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const err = validateEmail(email);
    if (err) {
      setError(err);
      return;
    }
    if (!isSupabaseConfigured) {
      setError('Supabase is not configured. Check your environment setup.');
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(email);
      setSent(true);
    } catch (e2) {
      setError(e2.message || 'Unable to send reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[28px] bg-[#FFFFFF] border border-[#E2E8F0] p-8 space-y-6">
        <Logo />
        <div>
          <h1 className="text-2xl font-display font-bold text-[#0F172A]">Reset your password</h1>
          <p className="text-sm text-[#64748B] mt-1">
            We&apos;ll send a secure password recovery link to your email address.
          </p>
        </div>

        <SupabaseConfigBanner />

        {sent ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-900">
            Recovery instructions sent to <span className="font-semibold text-[#0F172A]">{email}</span>.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Account email"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {error && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-700">
                {error}
              </div>
            )}
            <Button
              type="submit"
              loading={loading}
              className="w-full"
              size="lg"
            >
              <Send className="w-4 h-4" />
              Send Recovery Link
            </Button>
          </form>
        )}

        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-xs text-[#64748B] hover:text-[#0F172A] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
