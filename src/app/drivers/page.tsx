'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Mail, Lock, User, Eye, EyeOff, Loader2, AlertCircle, BadgeCheck, CheckCircle2, Car, Home } from 'lucide-react';

type DriverAuthState = 'login' | 'register';

export default function DriversLandingPage() {
  const router = useRouter();
  const [authState, setAuthState] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [driverBadgeId, setDriverBadgeId] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // --- LOGIN ---
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      if (!data.user) throw new Error('Authentication failed. No user found.');

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, badge_number')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        throw new Error('Profile record not found.');
      }

      if (profile.role !== 'driver') {
        await supabase.auth.signOut();
        throw new Error('This account is not authorized as a fleet driver.');
      }

      const cleanBadge = driverBadgeId.trim().toUpperCase();
      const storedBadge = (profile.badge_number || '').trim().toUpperCase();
      if (storedBadge !== cleanBadge) {
        await supabase.auth.signOut();
        throw new Error('Invalid Driver ID code.');
      }

      router.push('/driver');
    } catch (err: unknown) {
      if (err instanceof Error) setErrorMsg(err.message);
      else setErrorMsg('Unexpected error. Please try again.');
      setLoading(false);
    }
  };

  // --- REGISTER ---
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    const cleanBadge = driverBadgeId.trim().toUpperCase();
    if (!cleanBadge) {
      setErrorMsg('Please enter your admin-issued Driver ID.');
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: 'driver',
            badge_number: cleanBadgeId,
          },
        },
      });

      if (error) throw error;
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          email: data.user.email,
          full_name: fullName,
          role: 'driver',
          badge_number: cleanBadgeId,
          wallet_balance: 35.0,
        });
        setSuccessMsg('Driver account registered! Check email to verify.');
        setTimeout(() => {
          router.push('/driver');
        }, 2500);
      }
    } catch (err: unknown) {
      if (err instanceof Error) setErrorMsg(err.message);
      else setErrorMsg('Unexpected error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
        <div className="w-[380px] h-[380px] rounded-full border border-slate-200/50" />
        <div className="absolute w-[620px] h-[620px] rounded-full border border-slate-100" />
      </div>

      <div className="relative z-10 w-full max-w-[420px]">
        <div className="bg-white rounded-[2.5rem] p-8 sm:p-10 shadow-xl shadow-slate-200/60 border border-slate-100 flex flex-col items-center max-w-md">

          {/* Logo */}
          <Link href="/" className="mb-8">
            <Image
              src="/logo.png"
              alt="Wheelnabl"
              width={140}
              height={38}
              className="h-9 w-auto object-contain"
              priority
            />
          </Link>

          {/* Auth Tabs */}
          <div className="w-full mb-8 border-b border-slate-200/50 flex">
            <button
              type="button"
              onClick={() => setAuthState('login')}
              className={`px-4 py-2 rounded-t border border-slate-200/50 text-sm font-semibold ${
                authState === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Driver Login
            </button>
            <button
              type="button"
              onClick={() => setAuthState('register')}
              className={`px-4 py-2 rounded-b border border-slate-200/50 text-sm font-semibold ${
                authState === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Driver Register
            </button>
          </div>

          {/* Heading */}
          <h1 className="text-2xl font-bold text-slate-900 mt-6">
            {authState === 'login' ? 'Driver Login' : 'Driver Registration'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {authState === 'login'
              ? 'Enter your badge ID, email, and password'
              : 'Register with your estate-issued driver badge code'}
          </p>

          {/* Error Msg */}
          {errorMsg && (
            <div className="w-full mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success Msg */}
          {successMsg && (
            <div className="w-full mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form className="w-full space-y-4">
            {/* Name (only in register) */}
            {authState === 'register' && (
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-teal-600 transition"
                />
              </div>
            )}

            {/* Driver Badge ID (shown in both, but required in register) */}
            <div className="flex items-center gap-3 bg-white border border-teal-800/30 rounded-full px-5 py-3 focus-within:border-teal-800 transition shadow-xs">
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

            {/* Email (shown in both) */}
            <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-full px-5 py-3 focus-within:border-teal-800 transition shadow-xs">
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

            {/* Password (shown in both) */}
            <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-full px-5 py-3 focus-within:border-teal-800 transition shadow-xs">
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

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 text-white text-sm font-semibold py-3.5 rounded-full transition shadow-md active:scale-[0.98] disabled:opacity-75 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin text-white" />
              ) : authState === 'login'
                ? 'Verify & Open Cockpit'
                : 'Register as Driver'
              }
            </button>
          </form>

          {/* Divider */}
          <div className="w-full flex items-center justify-center my-6">
            <span className="text-xs text-slate-400 font-medium">or</span>
          </div>

          {/* Social */}
          <div className="w-full space-y-3">
            <button
              type="button"
              onClick={() => alert('Social auth coming soon')}
              className="w-full flex items-center justify-center gap-2.5 py-3 rounded-full border border-slate-200/80 bg-slate-50/70 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition cursor-pointer"
            >
              <span className="font-bold text-slate-900">G</span>
              <span>Continue with Google</span>
            </button>
          </div>

          {/* Bottom Nav */}
          <div className="mt-8 text-center text-xs text-slate-500">
            {authState === 'login' ? (
              "Don't have an account? "
            ) : (
              "Already have an account? "
            )} <Link href={authState === 'login' ? '/driver/signup' : '/driver/login'} className="font-bold text-slate-900 hover:text-teal-900 transition">
              {authState === 'login' ? 'Sign up' : 'Log in'}
            </Link>
          </div>

          {/* Back Link */}
          <div className="mt-6 text-center">
            <Link href="/" className="text-xs font-medium text-slate-500 hover:text-teal-950 transition">
              ← Return to homepage
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}