import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ChefHat,
  ClipboardList,
  Download,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ReceiptIndianRupee,
  ShieldCheck,
  User,
} from 'lucide-react';
import { HOTEL_INFO } from '../data/menu';
import { isSupabaseConfigured } from '../lib/supabase';
import { loginStaff } from '../services/posStore';
import type { StaffSession, UserRole } from '../types/pos';
import { DeveloperFooter } from './DeveloperFooter';
import { SunlitBackdrop } from './SunlitBackdrop';

interface LoginScreenProps {
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onSuccess: (session: StaffSession) => void;
}

const ROLES: Array<{
  id: UserRole;
  label: string;
  labelMr: string;
  icon: typeof ClipboardList;
}> = [
  { id: 'waiter', label: 'Waiter', labelMr: 'वेटर', icon: ClipboardList },
  { id: 'kitchen', label: 'Kitchen', labelMr: 'स्वयंपाकघर', icon: ChefHat },
  { id: 'counter', label: 'Counter', labelMr: 'काउंटर', icon: ReceiptIndianRupee },
  { id: 'admin', label: 'Admin', labelMr: 'ॲडमिन', icon: ShieldCheck },
];

export function LoginScreen({ canInstallPwa, onInstallPwa, onSuccess }: LoginScreenProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>('waiter');
  const [email, setEmail] = useState('');
  const [pinOrPassword, setPinOrPassword] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showNameField, setShowNameField] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectRole = (role: UserRole) => {
    setSelectedRole(role);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await loginStaff({
        role: selectedRole,
        email,
        pinOrPassword,
        staffName,
        rememberMe,
      });
      if (res.error || !res.session) {
        setError(res.error ?? 'Invalid email or PIN/password');
      } else {
        onSuccess(res.session);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-[#EFE6D8] text-[#4F2612]">
      <SunlitBackdrop />

      {/* Top Editorial Header Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 pt-4 sm:px-10 sm:pt-7">
        <div className="flex items-center gap-3">
          <img
            src="/logo.jpg"
            alt={HOTEL_INFO.nameEn}
            className="h-10 w-10 rounded-full border border-[#9E4B23]/40 object-cover shadow-sm"
          />
          <div>
            <div className="font-display text-sm font-bold tracking-[0.22em] text-[#4F2612] sm:text-base">
              {HOTEL_INFO.nameEn}
            </div>
            <div className="text-[10px] font-semibold tracking-[0.18em] text-[#7A5945] uppercase">
              Pure Veg • Narayanpur
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 sm:flex">
            <span className="font-mr text-xs font-medium text-[#6B4834]">
              {HOTEL_INFO.taglineMr}
            </span>
            <span className="h-[1px] w-7 bg-[#8C644C]/50" />
          </div>

          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-1.5 text-xs font-semibold text-[#4F2612] shadow-sm backdrop-blur-md transition hover:bg-white"
            >
              <Download className="h-3.5 w-3.5 text-[#A04E25]" />
              Install App
            </button>
          )}
        </div>
      </header>

      {/* Centered Frosted-Glass Login Card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-3.5 py-4 sm:px-4 sm:py-10">
        <div className="w-full max-w-[430px] rounded-[26px] border border-white/80 bg-white/65 px-5 py-6 shadow-[0_24px_60px_-15px_rgba(79,38,18,0.22)] backdrop-blur-2xl sm:rounded-[28px] sm:px-9 sm:py-9">
          {/* Card Emblem & Heading */}
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-[#A04E25]/30 bg-white/80 p-0.5 shadow-sm">
              <img
                src="/logo.jpg"
                alt={HOTEL_INFO.nameEn}
                className="h-full w-full rounded-full object-cover"
              />
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-[#4F2612] sm:text-[34px]">
              Welcome
            </h1>
            <p className="mt-1 text-xs font-medium text-[#7A5945] sm:text-sm">
              Log in to continue your{' '}
              <span className="font-mr font-semibold text-[#643219]">{HOTEL_INFO.nameMr}</span>{' '}
              service
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50/90 px-3.5 py-2.5 text-center text-xs font-semibold text-amber-900">
              Supabase is not configured. Set <code>VITE_SUPABASE_URL</code> and{' '}
              <code>VITE_SUPABASE_ANON_KEY</code> to enable login.
            </div>
          )}

          {/* 4-Portal Segmented Pill Selector */}
          <div className="mt-5 grid grid-cols-4 gap-1 rounded-full border border-[#E6D6C4] bg-white/70 p-1">
            {ROLES.map((role) => {
              const Icon = role.icon;
              const active = selectedRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleSelectRole(role.id)}
                  className={`flex items-center justify-center gap-1 rounded-full py-2 text-[11px] font-bold transition sm:text-xs ${
                    active
                      ? 'bg-[#A04E25] text-white shadow-sm'
                      : 'text-[#6E4A35] hover:bg-white/80'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{role.label}</span>
                </button>
              );
            })}
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            {/* Email Address */}
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E7360]" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                aria-label="Email Address"
                className="w-full rounded-xl border border-[#E7D8C8] bg-white/85 py-3 pl-11 pr-4 text-sm font-medium text-[#3E1F10] placeholder:text-[#9D8574] focus:border-[#A04E25] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A04E25]/15"
              />
            </div>

            {/* Password / PIN */}
            <div className="relative">
              <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E7360]" />
              <input
                type={showSecret ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={pinOrPassword}
                onChange={(e) => setPinOrPassword(e.target.value)}
                placeholder={selectedRole === 'admin' ? 'Password / PIN' : 'Staff PIN / Password'}
                aria-label="Password or PIN"
                className="w-full rounded-xl border border-[#E7D8C8] bg-white/85 py-3 pl-11 pr-11 text-sm font-medium text-[#3E1F10] placeholder:text-[#9D8574] focus:border-[#A04E25] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A04E25]/15"
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                aria-label={showSecret ? 'Hide password' : 'Show password'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8E7360] hover:text-[#4F2612]"
              >
                {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {/* Optional Staff Name Input */}
            {showNameField && (
              <div className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E7360]" />
                <input
                  type="text"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="Display Name (Optional)"
                  aria-label="Staff Name"
                  className="w-full rounded-xl border border-[#E7D8C8] bg-white/85 py-3 pl-11 pr-4 text-sm font-medium text-[#3E1F10] placeholder:text-[#9D8574] focus:border-[#A04E25] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A04E25]/15"
                />
              </div>
            )}

            {/* Remember Me Row */}
            <div className="flex items-center justify-between px-0.5 pt-0.5 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#6B4834]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#CBB59F] accent-[#A04E25]"
                />
                <span>Remember Me</span>
              </label>

              <span className="text-[11px] font-medium text-[#8E7360]">
                {selectedRole === 'admin' ? 'Admin Portal' : 'Staff Portal'}
              </span>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-300 bg-rose-50/90 px-3.5 py-2 text-xs font-semibold text-rose-800">
                {error}
              </div>
            )}

            {/* Primary Pill Log In Button */}
            <button
              type="submit"
              disabled={submitting || !isSupabaseConfigured}
              className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#A04E25] py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_-6px_rgba(160,78,37,0.55)] transition hover:bg-[#873E1A] disabled:opacity-60"
            >
              <span>{submitting ? 'Signing In...' : 'Log In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Subtle Bottom Link */}
          <div className="mt-5 text-center text-xs text-[#7A5945]">
            {showNameField ? (
              <button
                type="button"
                onClick={() => {
                  setShowNameField(false);
                  setStaffName('');
                }}
                className="font-semibold text-[#A04E25] hover:underline"
              >
                Hide custom staff name
              </button>
            ) : (
              <>
                Want your name on KOT tickets?{' '}
                <button
                  type="button"
                  onClick={() => setShowNameField(true)}
                  className="font-bold text-[#A04E25] hover:underline"
                >
                  Add Name
                </button>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Subtle Bottom Status & Developer Credit */}
      <DeveloperFooter
        subtitle={
          isSupabaseConfigured
            ? 'Connected to Supabase Realtime'
            : 'Awaiting Supabase Configuration'
        }
      />
    </div>
  );
}
