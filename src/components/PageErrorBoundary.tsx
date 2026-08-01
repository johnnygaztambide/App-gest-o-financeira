import React, { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCcw, Home } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Boundary por página/rota.
 * Se uma página quebrar, mostra fallback na área de conteúdo.
 * O layout (sidebar, topbar) continua funcionando — o usuário pode navegar para outra página.
 *
 * DIFERENTE do ErrorBoundary raiz: NÃO limpa localStorage/caches.
 * Apenas reseta o estado local e permite tentar de novo.
 */
export class PageErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, error: null };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[PageErrorBoundary]", error.message, errorInfo.componentStack?.slice(0, 200));
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  private handleGoHome = () => {
    window.location.href = "/";
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex items-center justify-center min-h-[60vh] p-6">
          <div className="max-w-md w-full glass-card p-8 text-center space-y-6 animate-in fade-in zoom-in duration-300">
            <div className="w-14 h-14 bg-destructive/10 rounded-full flex items-center justify-center mx-auto text-destructive">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold tracking-tight">Esta página teve um problema</h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                As outras áreas da plataforma continuam funcionando. Você pode tentar recarregar esta página ou voltar ao início.
              </p>
            </div>

            <div className="flex gap-3 justify-center pt-2">
              <Button
                onClick={this.handleRetry}
                variant="outline"
                className="rounded-xl gap-2"
              >
                <RefreshCcw className="w-4 h-4" />
                Tentar novamente
              </Button>
              <Button
                onClick={this.handleGoHome}
                className="rounded-xl gradient-primary text-primary-foreground font-semibold gap-2"
              >
                <Home className="w-4 h-4" />
                Ir para Início
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}