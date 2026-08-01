import React, { Suspense, ComponentType } from "react";
import { Loader2 } from "lucide-react";
import { PageErrorBoundary } from "@/components/PageErrorBoundary";

const PageFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center bg-background">
    <Loader2 className="w-8 h-8 animate-spin text-primary" />
  </div>
);

/**
 * Wraps a lazy-loaded page component with Suspense + PageErrorBoundary.
 * If the page crashes, only its content area shows the error — the layout survives.
 */
export const PageShell = ({ children }: { children: React.ReactNode }) => (
  <PageErrorBoundary>
    <Suspense fallback={<PageFallback />}>
      {children}
    </Suspense>
  </PageErrorBoundary>
);