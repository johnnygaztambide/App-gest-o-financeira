import { useAuth } from "@/contexts/AuthContext";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { FinanceProvider } from "@/contexts/FinanceContext";
import { Navigate, Outlet } from "react-router-dom";
import { Loader2 } from "lucide-react";

const PageFallback = () => (
    <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
);

export const ProtectedLayout = () => {
    const { session, loading } = useAuth();

    if (loading) return <PageFallback />;
    if (!session) return <Navigate to="/auth" replace />;

    return (
        <FinanceProvider>
            <ResponsiveLayout>
                <Outlet />
            </ResponsiveLayout>
        </FinanceProvider>
    );
};
