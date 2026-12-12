import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AtSign, Camera, Eye, EyeOff, Lock, Mail, User, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Logo } from '../components/common/Logo';
import { Input, TextArea } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { SupabaseConfigBanner } from '../components/common/SupabaseConfigBanner';
import { signUpWithProfile } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateEmail, validatePassword, validateUploadFile, validateUsername } from '../utils/validators';

export default function Signup() {
  const { isAuthenticated, isSupabaseConfigured, applySession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    bio: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateUploadFile(file, 'image');
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    const userErr = validateUsername(form.username);
    if (userErr) {
      setError(userErr);
      return;
    }
    const emailErr = validateEmail(form.email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    const passErr = validatePassword(form.password);
    if (passErr) {
      setError(passErr);
      return;
    }

    setSubmitting(true);
    try {
      const data = await signUpWithProfile({
        email: form.email,
        password: form.password,
        username: form.username,
        fullName: form.fullName,
        bio: form.bio,
        avatarFile,
      });

      if (data.session) {
        await applySession(data.session);
        showToast('Account created! Welcome to ChatSphere.', 'success');
        navigate('/', { replace: true });
      } else {
        setVerificationSent(true);
        showToast('Verification email sent. Check your inbox!', 'success');
      }
    } catch (err) {
      const msg = err?.message || 'Unable to create account.';
      if (msg.toLowerCase().includes('rate limit')) {
        setError(
          'Supabase built-in email rate limit reached (free tier allows only ~2-4 emails/hour). Turn OFF "Confirm email" in Supabase → Authentication → Providers → Email to register immediately, or configure custom SMTP.'
        );
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen cs-ambient-bg flex items-center justify-center p-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl rounded-[32px] cs-glass-strong cs-neon-border p-7 sm:p-9 space-y-6"
      >
        <div className="flex items-center justify-between">
          <Logo />
          <Link to="/login" className="text-xs font-medium text-[#B794FF] hover:text-white">
            Already have an account?
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-display font-bold text-white">Create your ChatSphere ID</h1>
          <p className="text-sm text-[#A79DBB] mt-1">
            Claim your unique username and join real-time messaging &amp; social discovery.
          </p>
        </div>

        <SupabaseConfigBanner />

        {verificationSent ? (
          <div className="rounded-3xl bg-emerald-500/10 border border-emerald-400/30 p-6 text-center space-y-3">
            <h3 className="text-lg font-display font-semibold text-white">Verify your email</h3>
            <p className="text-sm text-[#A79DBB]">
              We sent a verification link to <span className="text-white font-medium">{form.email}</span>.
              Confirm your email to sign in and complete your profile.
            </p>
            <Button onClick={() => navigate('/login')} className="mt-2">
              Go to Sign In
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-4">
              <label className="relative cursor-pointer group">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-[#261B47] border border-white/15 flex items-center justify-center">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-6 h-6 text-[#A79DBB] group-hover:text-white transition-colors" />
                  )}
                </div>
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
              </label>
              <div>
                <p className="text-sm font-medium text-white">Profile Picture</p>
                <p className="text-xs text-[#A79DBB]">Optional JPG, PNG or WebP up to 8 MB</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Full name"
                icon={User}
                placeholder="Alex Rivera"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
              <Input
                label="Unique username"
                icon={AtSign}
                placeholder="alex_rivera"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>

            <Input
              label="Email address"
              type="email"
              icon={Mail}
              placeholder="alex@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              autoComplete="email"
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              icon={Lock}
              placeholder="At least 8 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete="new-password"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-[#A79DBB] hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />

            <TextArea
              label="Bio (optional)"
              rows={2}
              placeholder="Designer, traveler, and music lover..."
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />

            {error && (
              <div className="rounded-2xl bg-rose-500/15 border border-rose-500/30 px-4 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <Button
              type="submit"
              loading={submitting}
              disabled={!isSupabaseConfigured}
              className="w-full"
              size="lg"
            >
              Create Account
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
