import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { apiClient, setAuthToken } from '../api/client';
import type {
  DashboardSnapshot,
  Transaction,
  UserRole,
} from '../types/quiethold';

export type NavModule =
  | 'overview'
  | 'make-payment'
  | 'risk-detection'
  | 'active-holds'
  | 'trusted-contacts'
  | 'transaction-history'
  | 'bank-monitoring'
  | 'analytics'
  | 'settings';

export type DemoScenarioPreset = 'SCENARIO_A_NORMAL' | 'SCENARIO_B_COACHED' | null;

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  variant: 'success' | 'error' | 'warning' | 'info';
}

interface QuietHoldContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  activeModule: NavModule;
  setActiveModule: (mod: NavModule) => void;
  snapshot: DashboardSnapshot | null;
  currentRole: UserRole;
  switchRole: (role: UserRole, targetModule?: NavModule) => Promise<void>;
  signOut: () => void;
  refreshDashboard: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  selectedTransaction: Transaction | null;
  setSelectedTransaction: (tx: Transaction | null) => void;
  activePreset: DemoScenarioPreset;
  launchScenario: (preset: DemoScenarioPreset) => Promise<void>;
  clearPreset: () => void;
  guidedDemoActive: boolean;
  guidedDemoStep: number;
  startGuidedDemo: () => Promise<void>;
  setGuidedDemoStep: (step: number) => void;
  closeGuidedDemo: () => void;
  tickMs: number;
}

const QuietHoldContext = createContext<QuietHoldContextValue | null>(null);

export const QuietHoldProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeModule, setActiveModule] = useState<NavModule>('overview');
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [currentRole, setCurrentRole] = useState<UserRole>('PAYER');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [activePreset, setActivePreset] = useState<DemoScenarioPreset>(null);
  const [guidedDemoActive, setGuidedDemoActive] = useState(false);
  const [guidedDemoStep, setGuidedDemoStep] = useState(0);
  const [tickMs, setTickMs] = useState(Date.now());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const addToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshDashboard = useCallback(async () => {
    try {
      const data = await apiClient.getDashboard();
      setSnapshot(data);
      setSelectedTransaction((prev) =>
        prev ? data.transactions.find((t) => t.id === prev.id) || prev : null
      );
    } catch (err) {
      console.error('Dashboard refresh error:', err);
    }
  }, []);

  const switchRole = useCallback(
    async (role: UserRole, targetModule?: NavModule) => {
      setIsLoading(true);
      try {
        await apiClient.demoLogin(role);
        setCurrentRole(role);
        setIsAuthenticated(true);
        const data = await apiClient.getDashboard();
        setSnapshot(data);
        if (targetModule) {
          setActiveModule(targetModule);
        } else if (role === 'TRUSTED_PERSON') {
          setActiveModule('active-holds');
        } else if (role === 'BANK_ADMIN') {
          setActiveModule('bank-monitoring');
        } else {
          setActiveModule('overview');
        }
      } catch (err) {
        addToast({
          title: 'Role Switch Failed',
          message: err instanceof Error ? err.message : 'Unable to switch demo role.',
          variant: 'error',
        });
      } finally {
        setIsLoading(false);
      }
    },
    [addToast]
  );

  const signOut = useCallback(() => {
    setAuthToken(null);
    setIsAuthenticated(false);
    setSnapshot(null);
    setGuidedDemoActive(false);
  }, []);

  const resetDemoData = useCallback(async () => {
    try {
      await apiClient.resetDemoData();
      await refreshDashboard();
      setActivePreset(null);
      addToast({
        title: 'Demo Data Reset',
        message: 'Balances, holds, and sample transactions restored cleanly.',
        variant: 'info',
      });
    } catch (err) {
      addToast({
        title: 'Reset Failed',
        message: err instanceof Error ? err.message : 'Could not reset demo data.',
        variant: 'error',
      });
    }
  }, [addToast, refreshDashboard]);

  const launchScenario = useCallback(
    async (preset: DemoScenarioPreset) => {
      if (currentRole !== 'PAYER') {
        await switchRole('PAYER', 'make-payment');
      } else {
        setActiveModule('make-payment');
      }
      setActivePreset(preset);
    },
    [currentRole, switchRole]
  );

  const clearPreset = useCallback(() => {
    setActivePreset(null);
  }, []);

  const startGuidedDemo = useCallback(async () => {
    await switchRole('PAYER', 'make-payment');
    setActivePreset('SCENARIO_B_COACHED');
    setGuidedDemoActive(true);
    setGuidedDemoStep(1);
  }, [switchRole]);

  const closeGuidedDemo = useCallback(() => {
    setGuidedDemoActive(false);
    setGuidedDemoStep(0);
  }, []);

  // Poll dashboard periodically while authenticated for live hold & cross-role sync
  useEffect(() => {
    if (!isAuthenticated) return;
    const pollId = setInterval(() => {
      refreshDashboard();
    }, 2500);
    return () => clearInterval(pollId);
  }, [isAuthenticated, refreshDashboard]);

  // 1-second local clock tick for crisp MM:SS countdown timers
  useEffect(() => {
    const tickId = setInterval(() => {
      setTickMs(Date.now());
    }, 1000);
    return () => clearInterval(tickId);
  }, []);

  return (
    <QuietHoldContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        theme,
        toggleTheme,
        activeModule,
        setActiveModule,
        snapshot,
        currentRole,
        switchRole,
        signOut,
        refreshDashboard,
        resetDemoData,
        toasts,
        addToast,
        dismissToast,
        selectedTransaction,
        setSelectedTransaction,
        activePreset,
        launchScenario,
        clearPreset,
        guidedDemoActive,
        guidedDemoStep,
        startGuidedDemo,
        setGuidedDemoStep,
        closeGuidedDemo,
        tickMs,
      }}
    >
      {children}
    </QuietHoldContext.Provider>
  );
};

export function useQuietHold(): QuietHoldContextValue {
  const ctx = useContext(QuietHoldContext);
  if (!ctx) {
    throw new Error('useQuietHold must be used inside QuietHoldProvider');
  }
  return ctx;
}
