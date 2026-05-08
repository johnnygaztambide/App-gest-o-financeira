import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

type SuggestionType = 'recurring' | 'goal';

interface UseSmartSuggestionsReturn {
  suggestRecurring: () => void;
  suggestGoal: (goalId: string, goalName?: string) => void;
  dismiss: (type: SuggestionType) => void;
}

const SESSION_KEYS = {
  recurring: 'charlie_suggested_recurring',
  goal: 'charlie_suggested_goal',
};

/**
 * Hook para sugestões inteligentes baseadas no contexto do usuário.
 * Mostra toast 1x por sessão (sessionStorage) para cada tipo de sugestão.
 */
export function useSmartSuggestions(): UseSmartSuggestionsReturn {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [dismissedRecurring, setDismissedRecurring] = useState(
    () => sessionStorage.getItem(SESSION_KEYS.recurring) === 'dismissed'
  );
  const [dismissedGoals, setDismissedGoals] = useState(
    () => sessionStorage.getItem(SESSION_KEYS.goal) === 'dismissed'
  );

  const suggestRecurring = useCallback(() => {
    if (dismissedRecurring) return;

    toast({
      title: '💡 Sugestão inteligente',
      description: 'Essa transação é recorrente. Quer automatizar?',
      duration: 10000,
      action: (
        <div className="flex flex-col gap-1.5 min-w-[140px]">
          <Button
            size="sm"
            onClick={() => {
              navigate('/automations');
              toast.dismiss();
            }}
            className="text-xs h-8"
          >
            Automatizar
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => toast.dismiss()}
            className="text-xs h-8"
          >
            Agora não
          </Button>
          <button
            onClick={() => {
              setDismissedRecurring(true);
              sessionStorage.setItem(SESSION_KEYS.recurring, 'dismissed');
              toast.dismiss();
            }}
            className="text-[10px] text-muted-foreground hover:text-foreground transition-colors text-left"
          >
            Não perguntar novamente
          </button>
        </div>
      ),
    });
  }, [dismissedRecurring, toast, navigate]);

  const suggestGoal = useCallback((_goalId: string, goalName?: string) => {
    if (dismissedGoals) return;

    toast({
      title: '💡 Sugestão inteligente',
      description: goalName
        ? `Quer aporte automático para "${goalName}"?`
        : 'Quer aporte automático para esta meta?',
      duration: 10000,
      action: (
        <div className="flex flex-col gap-1.5 min-w-[140px]">
          <Button
            size="sm"
            onClick={() => {
              navigate('/goals');
              toast.dismiss();
            }}
            className="text-xs h-8"
          >
            Configurar aporte
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => toast.dismiss()}
            className="text-xs h-8"
          >
            Agora não
          </Button>
          <button
            onClick={() => {
              setDismissedGoals(true);
              sessionStorage.setItem(SESSION_KEYS.goal, 'dismissed');
              toast.dismiss();
            }}
            className="text-[10px] text-muted-foreground hover:text-foreground transition-colors text-left"
          >
            Não perguntar novamente
          </button>
        </div>
      ),
    });
  }, [dismissedGoals, toast, navigate]);

  const dismiss = useCallback((type: SuggestionType) => {
    if (type === 'recurring') {
      setDismissedRecurring(true);
      sessionStorage.setItem(SESSION_KEYS.recurring, 'dismissed');
    } else {
      setDismissedGoals(true);
      sessionStorage.setItem(SESSION_KEYS.goal, 'dismissed');
    }
  }, []);

  return { suggestRecurring, suggestGoal, dismiss };
}
