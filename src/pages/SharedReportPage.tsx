import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useEffect } from 'react';
import { fetchSharedReport } from '@/hooks/useSharedReports';
import { formatCurrency } from '@/lib/format';
import { Skeleton } from '@/components/ui/skeleton';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['#00FF7F', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#06B6D4', '#84CC16'];
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export default function SharedReportPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<{ report: any; transactions: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetchSharedReport(token).then(result => {
      if (!result) setNotFound(true);
      else setData(result);
      setLoading(false);
    });
  }, [token]);

  if (loading) return (
    <div className="min-h-screen bg-background p-6 max-w-2xl mx-auto space-y-4">
      {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}
    </div>
  );

  if (notFound || !data) return (
    <div className="min-h-screen bg-background flex items-center justify-center text-center p-6">
      <div>
        <div className="text-6xl mb-4">🔒</div>
        <h1 className="text-2xl font-bold text-foreground mb-2">Relatório não encontrado</h1>
        <p className="text-muted-foreground">Este link pode ter expirado ou não existir.</p>
      </div>
    </div>
  );

  const { report, transactions } = data;
  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);

  const byCategory: Record<string, { name: string; icon: string; amount: number }> = {};
  transactions.filter(t => t.type === 'expense').forEach(t => {
    const cat = t.category;
    const key = cat?.id ?? 'other';
    if (!byCategory[key]) byCategory[key] = { name: cat?.name ?? 'Sem categoria', icon: cat?.icon ?? '📦', amount: 0 };
    byCategory[key].amount += Number(t.amount);
  });
  const cats = Object.values(byCategory).sort((a, b) => b.amount - a.amount);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="text-center py-6 border-b border-border">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl font-bold text-primary">F</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground">Relatório Financeiro</h1>
          <p className="text-muted-foreground mt-1">{MONTHS[report.month - 1]} de {report.year}</p>
          <p className="text-xs text-muted-foreground mt-2">Gerado via FinSet · Compartilhado de forma segura</p>
        </div>

        {/* Summary */}
        {report.show_amounts && (
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Receitas', value: income, color: 'text-income' },
              { label: 'Despesas', value: expense, color: 'text-expense' },
              { label: 'Saldo', value: income - expense, color: income - expense >= 0 ? 'text-income' : 'text-expense' },
            ].map(item => (
              <div key={item.label} className="bg-card border border-border rounded-2xl p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                <p className={`text-lg font-bold ${item.color}`}>{formatCurrency(item.value)}</p>
              </div>
            ))}
          </div>
        )}

        {/* Categories */}
        {report.show_categories && cats.length > 0 && (
          <div className="bg-card border border-border rounded-2xl p-5">
            <h2 className="font-semibold text-foreground mb-4">Gastos por Categoria</h2>
            {report.show_amounts && (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={cats} dataKey="amount" nameKey="name" cx="50%" cy="50%" outerRadius={80}>
                    {cats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="space-y-2 mt-4">
              {cats.map((cat, i) => (
                <div key={cat.name} className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="text-sm text-foreground flex-1">{cat.icon} {cat.name}</span>
                  {report.show_amounts && <span className="text-sm font-medium text-foreground">{formatCurrency(cat.amount)}</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-center text-xs text-muted-foreground pb-4">
          Este relatório é somente leitura e expira em 7 dias após a criação.
        </p>
      </div>
    </div>
  );
}
