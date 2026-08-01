import { getErrorMessage } from '@/lib/network-error';
import { useTransactionRules } from '@/features/transactions/hooks/useTransactionRules';
import { useCategories } from '@/shared/hooks/useCategories';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Plus, Wand2, AlertTriangle, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { motion } from 'framer-motion';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDeleteDialog } from '@/shared/components/ConfirmDeleteDialog';

const TransactionRulesPage = () => {
  const { rules, isLoading, isError, refetch, addRule, deleteRule, applyRulesRetroactively } = useTransactionRules();
  const { categories } = useCategories();
  const { toast } = useToast();

  const [matchDesc, setMatchDesc] = useState('');
  const [assignCategoryId, setAssignCategoryId] = useState('');
  const [assignTags, setAssignTags] = useState('');
  const [applyRetro, setApplyRetro] = useState(false);
  const [deleteRuleId, setDeleteRuleId] = useState<string | null>(null);

  const handleAdd = async () => {
    if (!matchDesc.trim()) return;
    try {
      await addRule.mutateAsync({
        match_description: matchDesc.trim(),
        assign_category_id: assignCategoryId || null,
        assign_tags: assignTags ? assignTags.split(',').map(t => t.trim()).filter(Boolean) : [],
      });
      // Apply retroactively if checkbox was checked
      if (applyRetro) {
        try { await applyRulesRetroactively.mutateAsync(); } catch {}
      }
      setMatchDesc('');
      setAssignCategoryId('');
      setAssignTags('');
      setApplyRetro(false);
      toast({ title: applyRetro ? 'Regra criada e aplicada ao histórico!' : 'Regra criada!' });
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    if (!deleteRuleId) return;
    try {
      await deleteRule.mutateAsync(deleteRuleId);
      toast({ title: 'Regra removida' });
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
    setDeleteRuleId(null);
  };

  const handleApplyRetro = async () => {
    try {
      const count = await applyRulesRetroactively.mutateAsync();
      toast({ title: `${count} transação(ões) atualizada(s)` });
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-60" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar suas regras de transação.
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Não foi possível buscar seus dados. Verifique sua conexão e tente novamente.
          </p>
          <Button onClick={() => refetch()} variant="outline" className="rounded-xl gap-2">
            <RefreshCw className="w-4 h-4" /> Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Regras de Categorização</h1>
          <p className="text-sm text-muted-foreground mt-1">Automatize a categorização dos seus lançamentos</p>
        </div>
        <Button
          onClick={handleApplyRetro}
          disabled={applyRulesRetroactively.isPending || rules.length === 0}
          variant="outline"
          className="rounded-xl gap-2"
        >
          <Wand2 className="w-4 h-4" />
          {applyRulesRetroactively.isPending ? 'Aplicando...' : 'Aplicar ao histórico'}
        </Button>
      </div>

      {/* Add rule form */}
      <div className="bg-card rounded-xl border p-5 mb-6 space-y-4  ">
        <h3 className="font-semibold text-sm">Nova Regra</h3>
        <p className="text-xs text-muted-foreground">
          Se a descrição contém o texto abaixo, a categoria e tags serão atribuídas automaticamente.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label className="text-xs text-muted-foreground">Se descrição contém...</Label>
            <Input
              value={matchDesc}
              onChange={e => setMatchDesc(e.target.value)}
              placeholder="Ex: supermercado"
              className="mt-1 bg-secondary border-0 h-10 rounded-xl"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Atribuir categoria</Label>
            <Select value={assignCategoryId} onValueChange={setAssignCategoryId}>
              <SelectTrigger className="mt-1 bg-secondary border-0 h-10 rounded-xl">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {categories.map(c => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Tags (vírgula)</Label>
            <Input
              value={assignTags}
              onChange={e => setAssignTags(e.target.value)}
              placeholder="fixo, essencial"
              className="mt-1 bg-secondary border-0 h-10 rounded-xl"
            />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <Checkbox checked={applyRetro} onCheckedChange={(v) => setApplyRetro(!!v)} />
            <span className="text-muted-foreground text-xs">Aplicar a lançamentos passados</span>
          </label>
          <Button onClick={handleAdd} disabled={addRule.isPending} className="rounded-xl gap-2">
            <Plus className="w-4 h-4" />
            {addRule.isPending ? 'Criando...' : 'Adicionar Regra'}
          </Button>
        </div>
      </div>

      {/* Rules list */}
      <div className="space-y-3">
        {rules.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-sm">Nenhuma regra criada ainda</p>
          </div>
        )}
        {rules.map((rule: any, i: number) => (
          <motion.div
            key={rule.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-card rounded-xl border p-4 flex items-center gap-4"
          >
            <div className="flex-1">
              <p className="text-sm font-medium">
                Se contém: <span className="text-primary font-semibold">"{rule.match_description}"</span>
              </p>
              <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                {rule.category && (
                  <span className="bg-secondary px-2 py-0.5 rounded-md">
                    {rule.category.icon} {rule.category.name}
                  </span>
                )}
                {rule.assign_tags && rule.assign_tags.length > 0 && (
                  <span className="bg-secondary px-2 py-0.5 rounded-md">
                    🐷️ {rule.assign_tags.join(', ')}
                  </span>
                )}
              </div>
            </div>
            <button onClick={() => setDeleteRuleId(rule.id)} className="p-2 rounded-lg hover:bg-destructive/10">
              <Trash2 className="w-4 h-4 text-destructive" />
            </button>
          </motion.div>
        ))}
      </div>
      {/* Confirm Delete */}
      <ConfirmDeleteDialog
        open={!!deleteRuleId}
        onOpenChange={() => setDeleteRuleId(null)}
        onConfirm={handleDelete}
        title="Excluir regra"
        description="Deseja excluir esta regra de categorização?"
        isPending={deleteRule.isPending}
      />
    </motion.div>
  );
};

export default TransactionRulesPage;


