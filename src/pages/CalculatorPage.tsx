import { FinancialCalculator } from '@/components/FinancialCalculator';

export default function CalculatorPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Calculadora Financeira</h1>
        <p className="text-sm text-muted-foreground mt-1">Calcule valores e registre despesas diretamente</p>
      </div>
      <FinancialCalculator />
    </div>
  );
}
