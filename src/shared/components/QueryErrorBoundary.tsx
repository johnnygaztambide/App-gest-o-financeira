import React, { Component, ReactNode } from "react";
import { ErrorCard } from "@/shared/components/ErrorCard";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Boundary para seções de dados dentro de uma página.
 * Se uma query ou componente de dados quebrar, mostra ErrorCard.
 * O resto da página continua funcionando.
 *
 * Uso:
 *   <QueryErrorBoundary onReset={refetch}>
 *     <TransactionList />
 *   </QueryErrorBoundary>
 */
export class QueryErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, error: null };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error) {
    console.error("[QueryErrorBoundary]", error.message);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <ErrorCard
          compact
          title="Falha ao carregar dados"
          message={this.state.error?.message || "Esta seção não pôde ser carregada."}
          onRetry={this.handleRetry}
        />
      );
    }

    return this.props.children;
  }
}