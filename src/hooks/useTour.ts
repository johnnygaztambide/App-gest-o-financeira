import { useState, useCallback } from "react";

interface TourStep {
  target: string; // data-tour attribute value
  title: string;
  description: string;
}

export function useTour(tourId: string, steps: TourStep[]) {
  const storageKey = `tour_${tourId}_completed`;
  const [currentStep, setCurrentStep] = useState(0);
  const [isActive, setIsActive] = useState(false);

  const hasCompleted = localStorage.getItem(storageKey) === "true";

  const start = useCallback(() => {
    setCurrentStep(0);
    setIsActive(true);
  }, []);

  const next = useCallback(() => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((s) => s + 1);
    } else {
      localStorage.setItem(storageKey, "true");
      setIsActive(false);
    }
  }, [currentStep, steps.length, storageKey]);

  const skip = useCallback(() => {
    localStorage.setItem(storageKey, "true");
    setIsActive(false);
  }, [storageKey]);

  const reset = useCallback(() => {
    localStorage.removeItem(storageKey);
  }, [storageKey]);

  return {
    isActive,
    hasCompleted,
    currentStep,
    step: isActive ? steps[currentStep] : null,
    totalSteps: steps.length,
    start,
    next,
    skip,
    reset,
  };
}
