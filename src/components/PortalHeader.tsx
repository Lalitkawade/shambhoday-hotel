import { Download, LogOut, RefreshCw, UtensilsCrossed, Wifi, WifiOff } from 'lucide-react';
import { HOTEL_INFO } from '../data/menu';
import type { StaffSession, UserRole } from '../types/pos';

interface PortalHeaderProps {
  session: StaffSession;
  isOnline: boolean;
  isSupabaseConfigured: boolean;
  lastSyncedAt: Date;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onRefresh: () => void;
  onLogout: () => void;
}

const ROLE_META: Record<UserRole, { label: string; shortLabel: string; badgeClass: string }> = {
  waiter: {
    label: 'Waiter Portal',
    shortLabel: 'Waiter',
    badgeClass: 'bg-[#A04E25] text-white border-[#A04E25]',
  },
  kitchen: {
    label: 'Kitchen (KDS)',
    shortLabel: 'Kitchen',
    badgeClass: 'bg-[#B45309] text-white border-[#B45309]',
  },
  counter: {
    label: 'Counter & Billing',
    shortLabel: 'Counter',
    badgeClass: 'bg-[#2E7D5B] text-white border-[#2E7D5B]',
  },
  admin: {
    label: 'Admin & Accounts',
    shortLabel: 'Admin',
    badgeClass: 'bg-[#4F2612] text-white border-[#4F2612]',
  },
};

export function PortalHeader({
  session,
  isOnline,
  isSupabaseConfigured,
  lastSyncedAt,
  canInstallPwa,
  onInstallPwa,
  onRefresh,
  onLogout,
}: PortalHeaderProps) {
  const roleInfo = ROLE_META[session.role];

  return (
    <header className="no-print sticky top-0 z-30 border-b border-white/80 bg-white/70 pt-[env(safe-area-inset-top)] text-[#4F2612] shadow-[0_8px_28px_-12px_rgba(79,38,18,0.16)] backdrop-blur-2xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6">
        {/* Compact Brand + Active Role Pill */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <img
            src="/logo.jpg"
            alt={HOTEL_INFO.nameEn}
            className="h-9 w-9 shrink-0 rounded-full border border-[#A04E25]/35 object-cover shadow-sm sm:h-11 sm:w-11"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h1 className="font-display truncate text-xs font-bold tracking-[0.12em] text-[#4F2612] sm:text-base sm:tracking-[0.16em]">
                {HOTEL_INFO.nameEn}
              </h1>
              <span
                title={isOnline ? 'Online' : 'Offline'}
                className={`inline-block h-2 w-2 shrink-0 rounded-full sm:hidden ${
                  isOnline ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
              <span className="hidden items-center gap-1 rounded-full border border-emerald-600/30 bg-emerald-50/90 px-2 py-0.5 text-[10px] font-bold text-emerald-800 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                PURE VEG
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#7A5945]">
              <span className="font-mr hidden font-semibold text-[#643219] sm:inline">
                {HOTEL_INFO.nameMr} •
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm sm:px-2.5 sm:text-[11px] ${roleInfo.badgeClass}`}
              >
                <span className="sm:hidden">{roleInfo.shortLabel}</span>
                <span className="hidden sm:inline">{roleInfo.label}</span>
              </span>
              <span className="truncate text-[10px] font-medium text-[#7A5945] sm:hidden">
                {session.displayName}
              </span>
            </div>
          </div>
        </div>

        {/* Compact App Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            className="hidden items-center gap-1.5 rounded-full border border-[#E7D8C8] bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#6B4834] md:flex"
            title={`Last synced at ${lastSyncedAt.toLocaleTimeString()}`}
          >
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5 text-emerald-700" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-rose-700" />
            )}
            <span>{isSupabaseConfigured ? 'Supabase Live' : 'Disconnected'}</span>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-[#E7D8C8] bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#4F2612] sm:flex">
            <UtensilsCrossed className="h-3.5 w-3.5 text-[#A04E25]" />
            <span>{session.displayName}</span>
          </div>

          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              title="Install App"
              className="inline-flex h-9 items-center gap-1 rounded-full bg-[#A04E25] px-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#873E1A] sm:px-3"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Install App</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            title="Sync Now"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E7D8C8] bg-white/85 text-[#4F2612] shadow-sm transition active:scale-95 hover:bg-white"
          >
            <RefreshCw className="h-4 w-4 text-[#A04E25]" />
          </button>

          <button
            type="button"
            onClick={onLogout}
            title="Logout"
            className="inline-flex h-9 items-center gap-1 rounded-full border border-rose-200 bg-rose-50/90 px-2.5 text-xs font-bold text-rose-800 shadow-sm transition active:scale-95 hover:bg-rose-100 sm:px-3.5"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
