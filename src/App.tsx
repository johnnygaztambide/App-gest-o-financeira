import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { queryClient, persister } from "@/lib/query-client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { Loader2 } from "lucide-react";
import React, { Suspense, lazy, Component } from "react";
import { ProtectedLayout } from "@/components/layout/ProtectedLayout";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useServiceWorkerUpdate } from "@/hooks/useServiceWorkerUpdate";

// Lazy loaded pages
const Index = lazy(() => import("./features/dashboard"));
const TransactionsPage = lazy(() => import("./features/transactions"));
const StatsPage = lazy(() => import("./features/stats"));
const BudgetsPage = lazy(() => import("./features/budgets"));
const GoalsPage = lazy(() => import("./features/goals"));
const AccountsPage = lazy(() => import("./features/accounts"));
const CardsPage = lazy(() => import("./features/cards"));
const CategoriesPage = lazy(() => import("./features/categories"));
const SettingsPage = lazy(() => import("./features/settings/SettingsPage"));
const AuthPage = lazy(() => import("./features/auth/AuthPage"));
const NotFound = lazy(() => import("./features/not-found/NotFound"));
const SpendingPlanPage = lazy(() => import("./features/spending-plan/SpendingPlanPage"));
const TransactionRulesPage = lazy(() => import("./features/transactions/TransactionRulesPage"));
const MonthCloseoutPage = lazy(() => import("./features/month-closeout/MonthCloseoutPage"));
const WatchlistsPage = lazy(() => import("./features/tools/WatchlistsPage"));
const ProfilePage = lazy(() => import("./features/profile/ProfilePage"));
const ResetPasswordPage = lazy(() => import("./features/auth/ResetPasswordPage"));
const CalendarPage = lazy(() => import("./features/calendar"));
const RecurringPage = lazy(() => import("./features/recurring/RecurringPage"));
const ReservesPage = lazy(() => import("./features/planning/ReservesPage"));
const CalculatorPage = lazy(() => import("./features/tools/CalculatorPage"));
const ComparisonPage = lazy(() => import("./features/comparison/ComparisonPage"));
const JournalPage = lazy(() => import("./features/journal"));
const SimulatorPage = lazy(() => import("./features/tools/SimulatorPage"));
const EventsPage = lazy(() => import("./features/events/EventsPage"));
const SharedReportPage = lazy(() => import("./features/shared-report/SharedReportPage"));
const AutomationsPage = lazy(() => import("./features/automations/AutomationsPage"));
const NetWorthPage = lazy(() => import("./features/net-worth/NetWorthPage"));
const DebtsPage = lazy(() => import("./features/planning/DebtsPage"));
const CashFlowPage = lazy(() => import("./features/cashflow/CashFlowPage"));
const SplitPage = lazy(() => import("./features/tools/SplitPage"));
const AlertsPage = lazy(() => import("./features/alerts/AlertsPage"));
const SubscriptionsPage = lazy(() => import("./features/planning/SubscriptionsPage"));
const MonthlyDigestPage = lazy(() => import("./features/stats/MonthlyDigestPage"));
const InvestmentsPage = lazy(() => import("./features/investments"));
const ReconciliationPage = lazy(() => import("./features/reconciliation/ReconciliationPage"));
const AdminDashboardPage = lazy(() => import("./features/admin/AdminDashboardPage"));
const AdminUsersPage = lazy(() => import("./features/admin/AdminUsersPage"));
const AdminMetricsPage = lazy(() => import("./features/admin/AdminMetricsPage"));
const AdminAuditPage = lazy(() => import("./features/admin/AdminAuditPage"));
const IconsShowcase = lazy(() => import("./features/icons-showcase/IconsShowcase"));
const McpPage = lazy(() => import("./features/mcp/McpPage"));

// Alert notification checker component
import { useAlertNotifications } from '@/shared/hooks/useAlertNotifications';
import { useAutoLogout } from '@/shared/hooks/useAutoLogout';

function AlertNotificationChecker() {
  useAlertNotifications();
  return null;
}

function SecurityHooksWrapper() {
  useAutoLogout();
  return null;
}

const PageFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <Loader2 className="w-8 h-8 animate-spin text-primary" />
  </div>
);



const AppRoutes = () => {
  const { session, loading } = useAuth();
  useServiceWorkerUpdate();

  if (loading) return <PageFallback />;

  return (
    <ErrorBoundary>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/auth" element={session ? <Navigate to="/" replace /> : <AuthPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Protected Routes with persistent layout */}
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<Index />} />
            <Route path="/accounts" element={<AccountsPage />} />
            <Route path="/cards" element={<CardsPage />} />
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/budgets" element={<BudgetsPage />} />
            <Route path="/goals" element={<GoalsPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/spending-plan" element={<SpendingPlanPage />} />
            <Route path="/rules" element={<TransactionRulesPage />} />
            <Route path="/month-closeout" element={<MonthCloseoutPage />} />
            <Route path="/watchlists" element={<WatchlistsPage />} />
            <Route path="/settings/:tab?" element={<SettingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/recurring" element={<RecurringPage />} />
            <Route path="/reserves" element={<ReservesPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="/comparison" element={<ComparisonPage />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/simulator" element={<SimulatorPage />} />
            <Route path="/vault" element={<Navigate to="/accounts?tab=vault" replace />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/automations" element={<AutomationsPage />} />
            <Route path="/net-worth" element={<Navigate to="/accounts?tab=patrimonio" replace />} />
            <Route path="/debts" element={<DebtsPage />} />
            <Route path="/cashflow" element={<CashFlowPage />} />
            <Route path="/split" element={<SplitPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/subscriptions" element={<SubscriptionsPage />} />
            <Route path="/investments" element={<InvestmentsPage />} />
            <Route path="/reconciliation" element={<ReconciliationPage />} />
            <Route path="/monthly-digest" element={<Navigate to="/stats?tab=digest" replace />} />
            <Route path="/icons-showcase" element={<IconsShowcase />} />
            <Route path="/mcp" element={<McpPage />} />
          </Route>

          <Route path="/report/:token" element={<SharedReportPage />} />
          {/* Admin routes — own layout, no FinanceProvider */}
          <Route path="/admin" element={<AdminGuard><AdminDashboardPage /></AdminGuard>} />
          <Route path="/admin/users" element={<AdminGuard><AdminUsersPage /></AdminGuard>} />
          <Route path="/admin/metrics" element={<AdminGuard><AdminMetricsPage /></AdminGuard>} />
          <Route path="/admin/audit" element={<AdminGuard><AdminAuditPage /></AdminGuard>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
};

const App = () => (
  <PersistQueryClientProvider
    client={queryClient}
    persistOptions={{ persister }}
    onSuccess={() => {
      queryClient.invalidateQueries({
        queryKey: ['transactions'],
        refetchType: 'active',
      });
    }}
  >
    <TooltipProvider>
      <AuthProvider>
        <BrowserRouter>
          <AlertNotificationChecker />
          <SecurityHooksWrapper />
          <AppRoutes />
          <Toaster />
          <Sonner />
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </PersistQueryClientProvider>
);

export default App;
