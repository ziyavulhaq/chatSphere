import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, CheckCircle2 } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { SupabaseConfigBanner } from '../components/common/SupabaseConfigBanner';
import { updateUserPassword } from '../services/authService';
import { useToast } from '../context/ToastContext';
import { validatePassword } from '../utils/validators';

export default function ResetPassword() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const passErr = validatePassword(password);
    if (passErr) {
      setError(passErr);
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await updateUserPassword(password);
      showToast('Password updated successfully!', 'success');
      navigate('/');
    } catch (err) {
      setError(err.message || 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[28px] bg-[#FFFFFF] border border-[#E2E8F0] p-8 space-y-6">
        <Logo />
        <div>
          <h1 className="text-2xl font-display font-bold text-[#0F172A]">Choose a new password</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Use at least 8 characters to keep your ChatSphere account secure.
          </p>
        </div>

        <SupabaseConfigBanner />

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="New password"
            type="password"
            icon={Lock}
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Input
            label="Confirm password"
            type="password"
            icon={Lock}
            placeholder="Re-enter password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}
          <Button type="submit" loading={loading} className="w-full" size="lg">
            <CheckCircle2 className="w-4 h-4" />
            Update Password
          </Button>
        </form>
      </div>
    </div>
  );
}
