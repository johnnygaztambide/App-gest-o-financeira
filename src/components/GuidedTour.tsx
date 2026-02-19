import { useEffect, useState, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createPortal } from "react-dom";

interface Props {
  isActive: boolean;
  step: { target: string; title: string; description: string } | null;
  currentStep: number;
  totalSteps: number;
  onNext: () => void;
  onSkip: () => void;
}

export const GuidedTour = ({ isActive, step, currentStep, totalSteps, onNext, onSkip }: Props) => {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isActive || !step) { setRect(null); return; }
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => setRect(el.getBoundingClientRect()), 300);
    } else {
      setRect(null);
    }
  }, [isActive, step]);

  if (!isActive || !step) return null;

  const tooltipStyle: React.CSSProperties = rect
    ? {
        position: "fixed",
        top: rect.bottom + 12,
        left: Math.max(16, Math.min(rect.left, window.innerWidth - 320)),
        zIndex: 10001,
      }
    : { position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", zIndex: 10001 };

  return createPortal(
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-[10000] bg-black/50 transition-opacity duration-300"
        onClick={onSkip}
      />
      {/* Highlight cutout */}
      {rect && (
        <div
          className="fixed z-[10000] rounded-xl ring-4 ring-primary/50 pointer-events-none transition-all duration-300"
          style={{
            top: rect.top - 4,
            left: rect.left - 4,
            width: rect.width + 8,
            height: rect.height + 8,
          }}
        />
      )}
      {/* Tooltip */}
      <div ref={tooltipRef} style={tooltipStyle} className="w-72 bg-card border border-border rounded-xl shadow-lg p-4">
        <div className="flex items-start justify-between mb-2">
          <h4 className="font-semibold text-sm">{step.title}</h4>
          <button onClick={onSkip} aria-label="Fechar tour" className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-muted-foreground mb-4">{step.description}</p>
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground">
            {currentStep + 1} de {totalSteps}
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={onSkip} className="text-xs h-7">
              Pular
            </Button>
            <Button size="sm" onClick={onNext} className="text-xs h-7">
              {currentStep === totalSteps - 1 ? "Concluir" : "Próximo"}
            </Button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};
