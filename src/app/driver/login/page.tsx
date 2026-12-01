'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Mail, Lock, Eye, EyeOff, Loader2, AlertCircle, BadgeCheck } from 'lucide-react';

export default function DriverLoginPage() {
  const router = useRouter();
  const [driverBadgeId, setDriverBadgeId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      // 1. Sign in with Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (!data.user) {
        throw new Error('Authentication failed. No user found.');
      }

      // 2. Fetch user profile to verify role and badge
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, badge_number')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        throw new Error('Profile record not found. Please contact administration.');
      }

      // Driver validation logic
      if (profile.role !== 'driver') {
        await supabase.auth.signOut();
        throw new Error('This account is not authorized as a fleet driver.');
      }

      // Verify Driver Badge ID
      const cleanEnteredId = driverBadgeId.trim().toUpperCase();
      const storedBadge = (profile.badge_number || '').trim().toUpperCase();
      if (storedBadge !== cleanEnteredId) {
        await supabase.auth.signOut();
        throw new Error('Invalid Driver ID code. Please verify your badge number with estate admin.');
      }

      // Successful login: push to driver cockpit
      router.push('/driver');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10 selection:bg-teal-100 selection:text-teal-900">

      {/* Background Decorative Rings */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
        <div className="w-[380px] h-[380px] rounded-full border border-slate-200/50" />
        <div className="absolute w-[620px] h-[620px] rounded-full border border-slate-100" />
      </div>

      <div className="relative z-10 w-full max-w-[400px]">

        {/* Main Card */}
        <div className="bg-white rounded-[2.5rem] px-8 py-10 shadow-xl shadow-slate-200/60 border border-slate-100 flex flex-col items-center">

          {/* Logo */}
          <Link href="/" className="mb-6">
            <Image
              src="/logo.png"
              alt="Wheelnabl"
              width={140}
              height={38}
              className="h-9 w-auto object-contain"
              priority
            />
          </Link>

          {/* Heading */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-slate-900">
              Driver Login
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Fleet Dispatch Portal Access
            </p>
          </div>

          {errorMsg && (
            <div className="w-full mb-5 p-3 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="w-full space-y-4">

            {/* Driver Badge ID Input */}
            <div className="flex items-center gap-3 bg-white border border-teal-800/30 rounded-full px-5 py-3.5 focus-within:border-teal-800 transition shadow-xs">
              <BadgeCheck className="w-4 h-4 text-[#004B4F] shrink-0" />
              <input
                type="text"
                required
                placeholder="Driver ID (e.g. WNB-DRV-084)"
                value={driverBadgeId}
                onChange={(e) => setDriverBadgeId(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 outline-none uppercase font-semibold"
              />
            </div>

            {/* Email Input */}
            <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-full px-5 py-3.5 focus-within:border-teal-800 transition shadow-xs">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 outline-none"
              />
            </div>

            {/* Password Input */}
            <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-full px-5 py-3.5 focus-within:border-teal-800 transition shadow-xs">
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Forgot Password Link */}
            <div className="text-right pt-1">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-slate-500 hover:text-teal-900 transition"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full mt-4 text-white text-sm font-semibold py-3.5 rounded-full transition shadow-md active:scale-[0.98] disabled:opacity-75 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer`}
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin text-white" />
              ) : 'Verify & Open Driver Cockpit'
              }
            </button>
          </form>

          {/* Divider */}
          <div className="w-full flex items-center justify-center my-6">
            <span className="text-xs text-slate-400 font-medium">or</span>
          </div>

          {/* Social / Guest Options */}
          <div className="w-full space-y-3">
            <button
              type="button"
              onClick={() => alert('Social authentication coming soon')}
              className="w-full flex items-center justify-center gap-2.5 py-3 rounded-full border border-slate-200/80 bg-slate-50/70 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition cursor-pointer"
            >
              <span className="font-bold text-slate-900">G</span>
              <span>Continue with Google</span>
            </button>
          </div>

          {/* Bottom Login Navigation */}
          <div className="mt-8 text-center text-xs text-slate-500">
            Don't have an account?{' '}
            <Link
              href="/driver/signup"
              className="font-bold text-slate-900 hover:text-teal-900 transition"
            >
              Sign up
            </Link>
          </div>

          {/* Back to Home Link */}
          <div className="text-center mt-5">
            <Link
              href="/"
              className="text-xs font-medium text-slate-500 hover:text-teal-950 transition"
            >
              ← Return to homepage
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
}