import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useFinance } from '@/contexts/FinanceContext';

const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export const MonthSelector = () => {
  const { currentMonth, setCurrentMonth } = useFinance();

  const prev = () => {
    const d = new Date(currentMonth);
    d.setMonth(d.getMonth() - 1);
    setCurrentMonth(d);
  };

  const next = () => {
    const d = new Date(currentMonth);
    d.setMonth(d.getMonth() + 1);
    setCurrentMonth(d);
  };

  return (
    <div className="flex items-center gap-1 bg-card border border-border rounded-xl px-1">
      <button onClick={prev} className="p-1.5 rounded-lg hover:bg-muted transition-colors" aria-label="Mês anterior">
        <ChevronLeft className="w-4 h-4 text-muted-foreground" />
      </button>
      <span className="font-display font-semibold text-xs px-2 whitespace-nowrap">
        {months[currentMonth.getMonth()]} {currentMonth.getFullYear()}
      </span>
      <button onClick={next} className="p-1.5 rounded-lg hover:bg-muted transition-colors" aria-label="Próximo mês">
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
      </button>
    </div>
  );
};
