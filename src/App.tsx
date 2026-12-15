import { AnimatePresence, motion } from 'motion/react';
import { AuthOnboarding } from './components/AuthOnboarding';
import { GuidedDemoPanel } from './components/GuidedDemoPanel';
import { ToastContainer } from './components/ToastContainer';
import { TransactionDetailModal } from './components/TransactionDetailModal';
import { QuietHoldProvider, useQuietHold } from './context/QuietHoldContext';
import { AppShell } from './layouts/AppShell';
import { ActiveHoldsPage } from './pages/ActiveHoldsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { BankMonitoringPage } from './pages/BankMonitoringPage';
import { MakePaymentPage } from './pages/MakePaymentPage';
import { OverviewPage } from './pages/OverviewPage';
import { RiskDetectionPage } from './pages/RiskDetectionPage';
import { SettingsPage } from './pages/SettingsPage';
import { TransactionHistoryPage } from './pages/TransactionHistoryPage';
import { TrustedContactsPage } from './pages/TrustedContactsPage';

function QuietHoldRouter() {
  const { isAuthenticated, activeModule } = useQuietHold();

  if (!isAuthenticated) {
    return (
      <>
        <AuthOnboarding />
        <ToastContainer />
      </>
    );
  }

  const renderPage = () => {
    switch (activeModule) {
      case 'overview':
        return <OverviewPage />;
      case 'make-payment':
        return <MakePaymentPage />;
      case 'risk-detection':
        return <RiskDetectionPage />;
      case 'active-holds':
        return <ActiveHoldsPage />;
      case 'trusted-contacts':
        return <TrustedContactsPage />;
      case 'transaction-history':
        return <TransactionHistoryPage />;
      case 'bank-monitoring':
        return <BankMonitoringPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeModule}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>
      <TransactionDetailModal />
      <GuidedDemoPanel />
      <ToastContainer />
    </AppShell>
  );
}

export default function App() {
  return (
    <QuietHoldProvider>
      <QuietHoldRouter />
    </QuietHoldProvider>
  );
}
