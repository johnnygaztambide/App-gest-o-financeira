import React, { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCcw } from "lucide-react";

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null,
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    private handleReset = async () => {
        // Clear potential corrupted state
        try {
            // 1. Clear caches
            if ('caches' in window) {
                const keys = await caches.keys();
                await Promise.all(keys.map(key => caches.delete(key)));
            }

            // 2. Clear storage
            localStorage.clear();
            sessionStorage.clear();

            // 3. Unregister service workers
            if ('serviceWorker' in navigator) {
                const registrations = await navigator.serviceWorker.getRegistrations();
                for (const registration of registrations) {
                    await registration.unregister();
                }
            }
        } catch (e) {
            console.error("Failed to clear storage:", e);
        }

        // Force reload and go to home without cache
        window.location.href = window.location.origin + "/?reload=" + Date.now();
    };

    public render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div className="min-h-screen flex items-center justify-center bg-background p-6">
                    <div className="max-w-md w-full glass-card p-8 text-center space-y-6 animate-in fade-in zoom-in duration-300">
                        <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto text-destructive">
                            <AlertTriangle className="w-8 h-8" />
                        </div>

                        <div className="space-y-2">
                            <h2 className="text-2xl font-bold tracking-tight">Opa! Algo deu errado.</h2>
                            <p className="text-muted-foreground text-sm leading-relaxed">
                                Parece que a plataforma encontrou um problema inesperado ao carregar esta área.
                            </p>
                        </div>

                        {this.state.error && (
                            <div className="bg-muted/50 p-3 rounded-lg text-[10px] text-left font-mono overflow-auto max-h-32 text-muted-foreground border border-border/40">
                                {this.state.error.toString()}
                            </div>
                        )}

                        <div className="pt-2">
                            <Button
                                onClick={this.handleReset}
                                className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold gap-2 shadow-lg shadow-primary/20"
                            >
                                <RefreshCcw className="w-4 h-4" />
                                Recuperar Plataforma
                            </Button>
                        </div>

                        <p className="text-[10px] text-muted-foreground">
                            Se o problema persistir, tente limpar o cache do seu navegador.
                        </p>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
