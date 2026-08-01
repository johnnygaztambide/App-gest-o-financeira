import { getErrorMessage } from '@/lib/network-error';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap, CheckCircle2, XCircle, ArrowRight, AlertTriangle,
  RefreshCw, Info, Merge, ChevronDown, ChevronUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useSmartMatch, MatchResult } from '@/features/transactions/hooks/useSmartMatch';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/format';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// ━━━ Match Card ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function MatchCard({
  match,
  onAccept,
  onReject,
  isProcessing,
}: {
  match: MatchResult;
  onAccept: () => void;
  onReject: () => void;
  isProcessing: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const scoreColor =
    match.score >= 85 ? 'text-income' :
    match.score >= 70 ? 'text-amber-500' :
    'text-muted-foreground';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="bg-card border border-border rounded-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge
              variant="outline"
              className={`text-xs font-bold ${scoreColor} border-current`}
            >
              {match.score}% match
            </Badge>
            <span className="text-xs text-muted-foreground">{match.reason}</span>
          </div>
          <Progress value={match.score} className="h-1 mt-2" />
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setExpanded(v => !v)}
            className="h-8 w-8 p-0 rounded-lg"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onReject}
            disabled={isProcessing}
            className="h-8 w-8 p-0 rounded-lg hover:bg-destructive/10 hover:text-destructive"
          >
            <XCircle className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            onClick={onAccept}
            disabled={isProcessing}
            className="h-8 gap-1 rounded-lg"
          >
            <Merge className="w-3.5 h-3.5" /> Conciliar
          </Button>
        </div>
      </div>

      {/* Transactions side by side */}
      <div className="grid grid-cols-2 gap-px bg-border mx-4 mb-4 rounded-xl overflow-hidden">
        {/* Manual (pending) */}
        <div className="bg-card p-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            Lançamento Manual
          </p>
          <p className="text-sm font-medium truncate">{match.manualTx.description}</p>
          <p className="text-lg font-bold text-expense mt-1">
            {formatCurrency(match.manualTx.amount)}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {format(new Date(match.manualTx.date + 'T12:00:00'), 'dd/MM/yyyy', { locale: ptBR })}
          </p>
          <Badge variant="secondary" className="text-xs mt-1">Pendente</Badge>
        </div>

        {/* Auto (imported) */}
        <div className="bg-muted/30 p-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            Transação Importada
          </p>
          <p className="text-sm font-medium truncate">{match.autoTx.description}</p>
          <p className="text-lg font-bold text-income mt-1">
            {formatCurrency(match.autoTx.amount)}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {format(new Date(match.autoTx.date + 'T12:00:00'), 'dd/MM/yyyy', { locale: ptBR })}
          </p>
          <Badge variant="outline" className="text-xs mt-1 text-income border-income/30">
            Pago
          </Badge>
        </div>
      </div>

      {/* Expanded details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-2 text-xs text-muted-foreground border-t border-border pt-3">
              <p>
                <span className="font-medium">Diferença de valor:</span>{' '}
                {formatCurrency(Math.abs(match.manualTx.amount - match.autoTx.amount))}
                {' '}({((Math.abs(match.manualTx.amount - match.autoTx.amount) / match.manualTx.amount) * 100).toFixed(1)}%)
              </p>
              <p>
                <span className="font-medium">Diferença de data:</span>{' '}
                {Math.abs(
                  (new Date(match.manualTx.date).getTime() - new Date(match.autoTx.date).getTime()) /
                  (1000 * 60 * 60 * 24)
                ).toFixed(0)} dia(s)
              </p>
              <p className="text-primary">
                Ao conciliar: o lançamento manual será marcado como pago e vinculado à transação importada.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ━━━ Main Page ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export default function SmartMatchPage() {
  const { allTransactions, updateTransaction } = useTransactions();
  const matches = useSmartMatch(allTransactions);
  const { toast } = useToast();

  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [processing, setProcessing] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(0);

  const visibleMatches = matches.filter(
    m => !dismissed.has(m.manualTx.id)
  );

  const handleAccept = async (match: MatchResult) => {
    setProcessing(match.manualTx.id);
    try {
      // Mark manual transaction as paid and link to auto
      await updateTransaction.mutateAsync({
        id: match.manualTx.id,
        paid: true,
        notes: `Conciliado com: ${match.autoTx.description} (${format(new Date(match.autoTx.date + 'T12:00:00'), 'dd/MM/yyyy')})`,
      });
      setDismissed(prev => new Set([...prev, match.manualTx.id]));
      setAccepted(n => n + 1);
      toast({ title: 'Transação conciliada!' });
    } catch (e: unknown) {
      toast({ title: 'Erro ao conciliar', description: getErrorMessage(e), variant: 'destructive' });
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = (match: MatchResult) => {
    setDismissed(prev => new Set([...prev, match.manualTx.id]));
    toast({ title: 'Sugestão ignorada' });
  };

  const handleAcceptAll = async () => {
    for (const match of visibleMatches) {
      await handleAccept(match);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Zap className="w-6 h-6 text-primary" /> Smart Match
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Conciliação inteligente entre lançamentos manuais e transações importadas
          </p>
        </div>
        {visibleMatches.length > 1 && (
          <Button
            onClick={handleAcceptAll}
            disabled={!!processing}
            className="rounded-xl gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            Aceitar todos ({visibleMatches.length})
          </Button>
        )}
      </div>

      {/* How it works */}
      <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 flex items-start gap-3">
        <Info className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
        <div className="text-xs text-muted-foreground space-y-1">
          <p className="font-medium text-foreground">Como funciona</p>
          <p>
            O Smart Match compara seus lançamentos <strong>pendentes</strong> (não pagos) com
            transações <strong>importadas</strong> (marcadas como pagas), usando valor, data e
            descrição para sugerir correspondências.
          </p>
          <p>
            Para aparecer aqui: importe transações via CSV e mantenha lançamentos futuros como
            "não pago". O sistema detecta automaticamente quando a transação real chega.
          </p>
        </div>
      </div>

      {/* Stats */}
      {(matches.length > 0 || accepted > 0) && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Sugestões', value: matches.length, color: 'text-primary' },
            { label: 'Pendentes', value: visibleMatches.length, color: 'text-amber-500' },
            { label: 'Conciliados', value: accepted, color: 'text-income' },
          ].map(stat => (
            <div key={stat.label} className="bg-card border border-border rounded-2xl p-4 text-center">
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Matches list */}
      {visibleMatches.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-income/10 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-8 h-8 text-income" />
          </div>
          <h3 className="font-semibold text-foreground mb-1">
            {accepted > 0 ? 'Tudo conciliado!' : 'Nenhuma sugestão no momento'}
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            {accepted > 0
              ? `Você conciliou ${accepted} transação(ões) com sucesso.`
              : 'Para usar o Smart Match, importe transações via CSV e mantenha lançamentos futuros como pendentes.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {visibleMatches.map(match => (
              <MatchCard
                key={match.manualTx.id}
                match={match}
                onAccept={() => handleAccept(match)}
                onReject={() => handleReject(match)}
                isProcessing={processing === match.manualTx.id}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
