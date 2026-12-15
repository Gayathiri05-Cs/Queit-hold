import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CreditCard,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PauseCircle,
  Play,
  RotateCcw,
  Settings,
  ShieldAlert,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { type NavModule, useQuietHold } from '../context/QuietHoldContext';
import type { UserRole } from '../types/quiethold';
import { formatISTDateTime } from '../utils/formatters';
import { QuietHoldLogo } from '../components/QuietHoldLogo';

const NAV_ITEMS: {
  id: NavModule;
  label: string;
  icon: React.ElementType;
  roles: UserRole[];
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, roles: ['PAYER', 'TRUSTED_PERSON', 'BANK_ADMIN'] },
  { id: 'make-payment', label: 'Make a Payment', icon: CreditCard, roles: ['PAYER'] },
  { id: 'risk-detection', label: 'Risk Detection', icon: ShieldAlert, roles: ['PAYER', 'TRUSTED_PERSON', 'BANK_ADMIN'] },
  { id: 'active-holds', label: 'Active Holds', icon: PauseCircle, roles: ['PAYER', 'TRUSTED_PERSON', 'BANK_ADMIN'] },
  { id: 'trusted-contacts', label: 'Trusted Contacts', icon: Users, roles: ['PAYER', 'TRUSTED_PERSON'] },
  { id: 'transaction-history', label: 'Transaction History', icon: History, roles: ['PAYER', 'TRUSTED_PERSON', 'BANK_ADMIN'] },
  { id: 'bank-monitoring', label: 'Bank Monitoring', icon: Building2, roles: ['BANK_ADMIN', 'TRUSTED_PERSON', 'PAYER'] },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, roles: ['PAYER', 'TRUSTED_PERSON', 'BANK_ADMIN'] },
  { id: 'settings', label: 'Settings', icon: Settings, roles: ['PAYER', 'TRUSTED_PERSON', 'BANK_ADMIN'] },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeModule,
    setActiveModule,
    currentRole,
    switchRole,
    snapshot,
    theme,
    toggleTheme,
    signOut,
    resetDemoData,
    startGuidedDemo,
    launchScenario,
    refreshDashboard,
  } = useQuietHold();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const notifications = snapshot?.notifications || [];
  const unreadCount = notifications.filter(
    (n) => !n.readByRoles.includes(currentRole)
  ).length;

  const activeHoldCount = snapshot?.kpis.activeHolds || 0;

  const handleOpenNotifications = async () => {
    setNotifOpen((prev) => !prev);
    if (unreadCount > 0) {
      await apiClient.markNotificationsRead();
      await refreshDashboard();
    }
  };

  const roleLabels: { role: UserRole; label: string }[] = [
    { role: 'PAYER', label: 'Payer: Lakshmi' },
    { role: 'TRUSTED_PERSON', label: 'Trusted: Priya' },
    { role: 'BANK_ADMIN', label: 'Bank Admin' },
  ];

  const renderNavLinks = (onSelect?: () => void) => (
    <nav className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeModule === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveModule(item.id);
              if (onSelect) onSelect();
            }}
            className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-[#16C7B7]/15 text-[#16C7B7]'
                : 'text-[var(--qh-text-muted)] hover:text-[var(--qh-text)] hover:bg-slate-500/10'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </span>
            {item.id === 'active-holds' && activeHoldCount > 0 && (
              <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500">
                {activeHoldCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[var(--qh-bg)] text-[var(--qh-text)]">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-[var(--qh-border)] bg-[var(--qh-bg-secondary)] px-4 py-5 justify-between">
        <div className="space-y-6">
          <div className="px-2">
            <QuietHoldLogo />
            <p className="text-xs text-[var(--qh-text-muted)] mt-1">
              Is the payer free?
            </p>
          </div>

          {renderNavLinks()}

          {/* Quick Hackathon Scenario Launchers */}
          <div className="pt-4 border-t border-[var(--qh-border)] space-y-2">
            <p className="px-2 text-xs font-semibold text-[var(--qh-text-muted)]">
              Hackathon Scenarios
            </p>
            <button
              type="button"
              onClick={() => launchScenario('SCENARIO_A_NORMAL')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-[#22C58B] hover:bg-emerald-500/20 transition-colors"
            >
              Scenario A · Normal Payment
            </button>
            <button
              type="button"
              onClick={() => launchScenario('SCENARIO_B_COACHED')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium bg-red-500/10 text-red-600 dark:text-[#F06464] hover:bg-red-500/20 transition-colors"
            >
              Scenario B · Coached Scam
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--qh-border)] space-y-2">
          <div className="px-2 flex items-center gap-3">
            {snapshot?.currentUser.avatarUrl ? (
              <img
                src={snapshot.currentUser.avatarUrl}
                alt={snapshot.currentUser.name}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-lg object-cover border border-[var(--qh-border)]"
              />
            ) : (
              <div className="w-9 h-9 rounded-lg bg-[#4388F5]/15 text-[#4388F5] flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate text-[var(--qh-text)]">
                {snapshot?.currentUser.name || 'Demo User'}
              </p>
              <p className="text-xs text-[var(--qh-text-muted)] truncate">
                {currentRole.replace('_', ' ')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[var(--qh-text-muted)] hover:text-[var(--qh-text)] hover:bg-slate-500/10 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Switch Account / Welcome</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--qh-border)] bg-[var(--qh-bg)]/95 backdrop-blur-sm px-4 sm:px-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-[var(--qh-border)] text-[var(--qh-text)]"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div>
                <h1 className="font-display text-base sm:text-lg font-bold text-[var(--qh-text)] whitespace-nowrap">
                  {NAV_ITEMS.find((n) => n.id === activeModule)?.label || 'Overview'}
                </h1>
              </div>
            </div>

            {/* Demo Role Switcher & Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex items-center p-1 rounded-lg qh-surface-secondary"
                role="group"
                aria-label="Demo Mode Role Switcher"
              >
                {roleLabels.map((r) => (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => switchRole(r.role)}
                    className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      currentRole === r.role
                        ? 'bg-[#16C7B7] text-slate-950'
                        : 'text-[var(--qh-text-muted)] hover:text-[var(--qh-text)]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={startGuidedDemo}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#4388F5] hover:bg-blue-600 text-white transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start Guided Demo</span>
              </button>

              <button
                type="button"
                onClick={resetDemoData}
                title="Reset Demo Data"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[var(--qh-border)] text-[var(--qh-text)] hover:bg-slate-500/10 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Reset Demo</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={handleOpenNotifications}
                  className="relative p-2 rounded-lg border border-[var(--qh-border)] text-[var(--qh-text)] hover:bg-slate-500/10 transition-colors"
                  aria-label="Toggle notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#F06464] text-white text-[10px] font-mono font-bold flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 qh-surface rounded-xl shadow-2xl p-4 z-50">
                    <div className="flex items-center justify-between pb-3 border-b border-[var(--qh-border)]">
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--qh-text)]">
                          Notifications ({currentRole.replace('_', ' ')})
                        </h3>
                        <p className="text-[11px] text-[var(--qh-text-muted)]">
                          In-app feed · External push delivery not configured
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="p-1 rounded-md text-[var(--qh-text-muted)] hover:bg-slate-500/10"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-3 max-h-80 overflow-y-auto space-y-2.5">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-[var(--qh-text-muted)] py-6 text-center">
                          No notifications for this role yet.
                        </p>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <div
                            key={n.id}
                            className="qh-surface-secondary rounded-lg p-3 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--qh-text)]">
                                {n.title}
                              </span>
                              <span className="font-mono text-[10px] text-[var(--qh-text-muted)]">
                                {formatISTDateTime(n.createdAt).split(',')[1]}
                              </span>
                            </div>
                            <p className="text-[var(--qh-text-muted)] leading-relaxed">
                              {n.message}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-lg border border-[var(--qh-border)] text-[var(--qh-text)] hover:bg-slate-500/10 transition-colors"
                aria-label="Toggle Light/Dark theme"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Simulated Environment Notice Strip */}
        <div className="px-4 sm:px-6 py-2 border-b border-[var(--qh-border)] bg-[var(--qh-bg-secondary)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--qh-text-muted)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#16C7B7]">DEMO MODE</span>
            <span aria-hidden="true">·</span>
            <span>Simulated Bank Payment Switch (No live UPI/NPCI connectivity)</span>
            <span aria-hidden="true">·</span>
            <span>
              Timer Policy:{' '}
              {snapshot?.settings.demoSpeedMode === 'DEMO_60S'
                ? '60s Accelerated Demo Hold'
                : '60m Real-Time Policy'}
            </span>
          </div>
          <span className="font-mono">
            Persistence: {snapshot?.settings.persistenceMode === 'LOCAL_PERSISTENT_FALLBACK' ? 'Local Persistent Store' : 'Cloud Firestore'}
          </span>
        </div>

        {/* Viewport Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6">
          {children}
        </main>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[var(--qh-bg-secondary)] border-r border-[var(--qh-border)] p-5 flex flex-col justify-between z-10 overflow-y-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <QuietHoldLogo />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg text-[var(--qh-text-muted)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderNavLinks(() => setMobileMenuOpen(false))}
            </div>
            <div className="pt-4 border-t border-[var(--qh-border)] space-y-2">
              <button
                type="button"
                onClick={() => {
                  startGuidedDemo();
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 text-xs font-semibold rounded-lg bg-[#16C7B7] text-slate-950"
              >
                Start Guided Demo
              </button>
              <button
                type="button"
                onClick={signOut}
                className="w-full py-2 text-xs font-medium rounded-lg border border-[var(--qh-border)] text-[var(--qh-text-muted)]"
              >
                Switch Account / Welcome
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
