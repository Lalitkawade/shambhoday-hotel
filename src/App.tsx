import { useState } from 'react';
import { AdminPortal } from './components/AdminPortal';
import { CounterPortal } from './components/CounterPortal';
import { DeveloperFooter } from './components/DeveloperFooter';
import { KitchenPortal } from './components/KitchenPortal';
import { LoginScreen } from './components/LoginScreen';
import { PortalHeader } from './components/PortalHeader';
import { SunlitBackdrop } from './components/SunlitBackdrop';
import { WaiterPortal } from './components/WaiterPortal';
import { usePosSync } from './hooks/usePosSync';
import { getSavedSession, logoutStaff } from './services/posStore';
import type { StaffSession } from './types/pos';

export function App() {
  const [session, setSession] = useState<StaffSession | null>(() => getSavedSession());
  const {
    snapshot,
    loading,
    error,
    lastSyncedAt,
    isOnline,
    isSupabaseConfigured,
    canInstallPwa,
    triggerInstall,
    refresh,
  } = usePosSync(session?.role, Boolean(session));

  const handleLogout = async () => {
    await logoutStaff();
    setSession(null);
  };

  if (!session) {
    return (
      <LoginScreen
        canInstallPwa={canInstallPwa}
        onInstallPwa={triggerInstall}
        onSuccess={(nextSession) => setSession(nextSession)}
      />
    );
  }

  return (
    <div className="relative min-h-[100dvh] bg-[#EFE6D8] text-[#4F2612]">
      <SunlitBackdrop />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        <PortalHeader
          session={session}
          isOnline={isOnline}
          isSupabaseConfigured={isSupabaseConfigured}
          lastSyncedAt={lastSyncedAt}
          canInstallPwa={canInstallPwa}
          onInstallPwa={triggerInstall}
          onRefresh={() => void refresh()}
          onLogout={() => void handleLogout()}
        />

        {error && (
          <div className="mx-auto mt-3 w-full max-w-7xl px-3 sm:px-5">
            <div className="rounded-2xl border border-rose-300 bg-rose-50/90 px-4 py-2.5 text-xs font-semibold text-rose-900 backdrop-blur-md">
              Sync Warning: {error}
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#E7D8C8] border-t-[#A04E25]" />
            <p className="text-sm font-semibold text-[#7A5945]">Loading Hotel Shambhoday POS...</p>
          </div>
        ) : (
          <main className="flex-1 pb-10">
            {session.role === 'waiter' && (
              <WaiterPortal
                session={session}
                tables={snapshot.tables}
                orders={snapshot.orders}
                onSynced={refresh}
              />
            )}
            {session.role === 'kitchen' && (
              <KitchenPortal orders={snapshot.orders} onSynced={refresh} />
            )}
            {session.role === 'counter' && (
              <CounterPortal
                session={session}
                tables={snapshot.tables}
                orders={snapshot.orders}
                bills={snapshot.bills}
                onSynced={refresh}
              />
            )}
            {session.role === 'admin' && (
              <AdminPortal
                session={session}
                orders={snapshot.orders}
                bills={snapshot.bills}
                stockItems={snapshot.stockItems}
                expenses={snapshot.expenses}
                staffAccounts={snapshot.staffAccounts}
                onSynced={refresh}
              />
            )}
          </main>
        )}

        <DeveloperFooter />
      </div>
    </div>
  );
}

export default App;
