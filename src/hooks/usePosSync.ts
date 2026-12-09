import { useCallback, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';
import { fetchPosSnapshot, type PosSnapshot, subscribePosUpdates } from '../services/posStore';
import type { UserRole } from '../types/pos';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function playChime(type: 'new-order' | 'ready' = 'new-order'): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    const now = ctx.currentTime;
    if (type === 'new-order') {
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.12);
    } else {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(783.99, now + 0.12);
    }
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.start(now);
    osc.stop(now + 0.36);
  } catch {
    // Ignore audio context blocks before user gesture
  }
}

export function usePosSync(role?: UserRole, enabled = true) {
  const [snapshot, setSnapshot] = useState<PosSnapshot>({
    tables: [],
    orders: [],
    bills: [],
    stockItems: [],
    expenses: [],
    staffAccounts: [],
    lastKotNumber: 100,
    lastBillSeq: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date>(new Date());
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const isMounted = useRef(true);

  const refresh = useCallback(async () => {
    if (!enabled) {
      if (isMounted.current) setLoading(false);
      return;
    }
    try {
      const next = await fetchPosSnapshot(role);
      if (!isMounted.current) return;
      setSnapshot(next);
      setError(null);
      setLastSyncedAt(new Date());
    } catch (err) {
      if (!isMounted.current) return;
      setError(err instanceof Error ? err.message : 'Failed to sync POS data');
    } finally {
      if (isMounted.current) setLoading(false);
    }
  }, [role, enabled]);

  useEffect(() => {
    isMounted.current = true;
    if (!enabled) {
      setLoading(false);
      return () => {
        isMounted.current = false;
      };
    }

    void refresh();
    const unsubscribe = subscribePosUpdates(() => {
      void refresh();
    });

    // Light safety polling in Supabase mode in case a websocket drops silently
    const intervalId = window.setInterval(() => {
      void refresh();
    }, isSupabaseConfigured ? 15000 : 8000);

    return () => {
      isMounted.current = false;
      unsubscribe();
      window.clearInterval(intervalId);
    };
  }, [refresh, enabled]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  return {
    snapshot,
    loading,
    error,
    lastSyncedAt,
    isOnline,
    isSupabaseConfigured,
    canInstallPwa: Boolean(installPrompt),
    triggerInstall,
    refresh,
  };
}
