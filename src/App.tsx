import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { FinanceProvider } from "@/contexts/FinanceContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { Loader2 } from "lucide-react";
import React, { Suspense } from "react";

// Lazy loaded pages
const Index = React.lazy(() => import("./pages/Index"));
const CardsPage = React.lazy(() => import("./pages/CardsPage"));
const TransactionsPage = React.lazy(() => import("./pages/TransactionsPage"));
const StatsPage = React.lazy(() => import("./pages/StatsPage"));
const AccountsPage = React.lazy(() => import("./pages/AccountsPage"));
const BudgetsPage = React.lazy(() => import("./pages/BudgetsPage"));
const GoalsPage = React.lazy(() => import("./pages/GoalsPage"));
const SettingsPage = React.lazy(() => import("./pages/SettingsPage"));
const AuthPage = React.lazy(() => import("./pages/AuthPage"));
const NotFound = React.lazy(() => import("./pages/NotFound"));
const SpendingPlanPage = React.lazy(() => import("./pages/SpendingPlanPage"));
const TransactionRulesPage = React.lazy(() => import("./pages/TransactionRulesPage"));
const MonthCloseoutPage = React.lazy(() => import("./pages/MonthCloseoutPage"));
const WatchlistsPage = React.lazy(() => import("./pages/WatchlistsPage"));
const ProfilePage = React.lazy(() => import("./pages/ProfilePage"));
const ResetPasswordPage = React.lazy(() => import("./pages/ResetPasswordPage"));
const CalendarPage = React.lazy(() => import("./pages/CalendarPage"));
const RecurringPage = React.lazy(() => import("./pages/RecurringPage"));
const ReservesPage = React.lazy(() => import("./pages/ReservesPage"));
const CalculatorPage = React.lazy(() => import("./pages/CalculatorPage"));
const ComparisonPage = React.lazy(() => import("./pages/ComparisonPage"));
const JournalPage = React.lazy(() => import("./pages/JournalPage"));
const SimulatorPage = React.lazy(() => import("./pages/SimulatorPage"));
const VaultPage = React.lazy(() => import("./pages/VaultPage"));
const EventsPage = React.lazy(() => import("./pages/EventsPage"));
const HabitsPage = React.lazy(() => import("./pages/HabitsPage"));
const SharedReportPage = React.lazy(() => import("./pages/SharedReportPage"));
const AutomationsPage = React.lazy(() => import("./pages/AutomationsPage"));
const NetWorthPage = React.lazy(() => import("./pages/NetWorthPage"));
const DebtsPage = React.lazy(() => import("./pages/DebtsPage"));
const CashFlowPage = React.lazy(() => import("./pages/CashFlowPage"));
const SplitPage = React.lazy(() => import("./pages/SplitPage"));
const AlertsPage = React.lazy(() => import("./pages/AlertsPage"));
const SubscriptionsPage = React.lazy(() => import("./pages/SubscriptionsPage"));
const MonthlyDigestPage = React.lazy(() => import("./pages/MonthlyDigestPage"));
const AdminDashboardPage = React.lazy(() => import("./pages/admin/AdminDashboardPage"));
const AdminUsersPage = React.lazy(() => import("./pages/admin/AdminUsersPage"));
const AdminMetricsPage = React.lazy(() => import("./pages/admin/AdminMetricsPage"));
const AdminAuditPage = React.lazy(() => import("./pages/admin/AdminAuditPage"));
const AdminSettingsPage = React.lazy(() => import("./pages/admin/AdminSettingsPage"));

const queryClient = new QueryClient();

const PageFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <Loader2 className="w-8 h-8 animate-spin text-primary" />
  </div>
);

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { session, loading } = useAuth();

  if (loading) return <PageFallback />;
  if (!session) return <Navigate to="/auth" replace />;

  return (
    <FinanceProvider>
      <ResponsiveLayout>{children}</ResponsiveLayout>
    </FinanceProvider>
  );
};

const AppRoutes = () => {
  const { session, loading } = useAuth();

  if (loading) return <PageFallback />;

  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/auth" element={session ? <Navigate to="/" replace /> : <AuthPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
        <Route path="/accounts" element={<ProtectedRoute><AccountsPage /></ProtectedRoute>} />
        <Route path="/cards" element={<ProtectedRoute><CardsPage /></ProtectedRoute>} />
        <Route path="/transactions" element={<ProtectedRoute><TransactionsPage /></ProtectedRoute>} />
        <Route path="/budgets" element={<ProtectedRoute><BudgetsPage /></ProtectedRoute>} />
        <Route path="/goals" element={<ProtectedRoute><GoalsPage /></ProtectedRoute>} />
        <Route path="/stats" element={<ProtectedRoute><StatsPage /></ProtectedRoute>} />
        <Route path="/spending-plan" element={<ProtectedRoute><SpendingPlanPage /></ProtectedRoute>} />
        <Route path="/rules" element={<ProtectedRoute><TransactionRulesPage /></ProtectedRoute>} />
        <Route path="/month-closeout" element={<ProtectedRoute><MonthCloseoutPage /></ProtectedRoute>} />
        <Route path="/watchlists" element={<ProtectedRoute><WatchlistsPage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/calendar" element={<ProtectedRoute><CalendarPage /></ProtectedRoute>} />
        <Route path="/recurring" element={<ProtectedRoute><RecurringPage /></ProtectedRoute>} />
        <Route path="/reserves" element={<ProtectedRoute><ReservesPage /></ProtectedRoute>} />
        <Route path="/calculator" element={<ProtectedRoute><CalculatorPage /></ProtectedRoute>} />
        <Route path="/comparison" element={<ProtectedRoute><ComparisonPage /></ProtectedRoute>} />
        <Route path="/journal" element={<ProtectedRoute><JournalPage /></ProtectedRoute>} />
        <Route path="/simulator" element={<ProtectedRoute><SimulatorPage /></ProtectedRoute>} />
        <Route path="/vault" element={<ProtectedRoute><VaultPage /></ProtectedRoute>} />
        <Route path="/events" element={<ProtectedRoute><EventsPage /></ProtectedRoute>} />
        <Route path="/habits" element={<ProtectedRoute><HabitsPage /></ProtectedRoute>} />
        <Route path="/automations" element={<ProtectedRoute><AutomationsPage /></ProtectedRoute>} />
        <Route path="/net-worth" element={<ProtectedRoute><NetWorthPage /></ProtectedRoute>} />
        <Route path="/debts" element={<ProtectedRoute><DebtsPage /></ProtectedRoute>} />
        <Route path="/cashflow" element={<ProtectedRoute><CashFlowPage /></ProtectedRoute>} />
        <Route path="/split" element={<ProtectedRoute><SplitPage /></ProtectedRoute>} />
        <Route path="/alerts" element={<ProtectedRoute><AlertsPage /></ProtectedRoute>} />
        <Route path="/subscriptions" element={<ProtectedRoute><SubscriptionsPage /></ProtectedRoute>} />
        <Route path="/monthly-digest" element={<ProtectedRoute><MonthlyDigestPage /></ProtectedRoute>} />
        <Route path="/report/:token" element={<SharedReportPage />} />
        {/* Admin routes — own layout, no FinanceProvider */}
        <Route path="/admin" element={<AdminGuard><AdminDashboardPage /></AdminGuard>} />
        <Route path="/admin/users" element={<AdminGuard><AdminUsersPage /></AdminGuard>} />
        <Route path="/admin/metrics" element={<AdminGuard><AdminMetricsPage /></AdminGuard>} />
        <Route path="/admin/audit" element={<AdminGuard><AdminAuditPage /></AdminGuard>} />
        <Route path="/admin/settings" element={<AdminGuard><AdminSettingsPage /></AdminGuard>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
