import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Plus, Trash2, Eye, EyeOff, CreditCard, Key, Landmark, Smartphone, Lock, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useVault, VaultItem, VaultCategory } from '@/hooks/useVault';
import { useToast } from '@/hooks/use-toast';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { WarrantiesTab } from '@/components/WarrantiesTab';

const CATEGORY_CONFIG: Record<VaultCategory, { label: string; icon: typeof Lock; color: string }> = {
  bank_account: { label: 'Conta Bancária', icon: Landmark, color: 'text-blue-500' },
  card: { label: 'Cartão', icon: CreditCard, color: 'text-purple-500' },
  pix: { label: 'Chave PIX', icon: Smartphone, color: 'text-green-500' },
  password: { label: 'Senha', icon: Key, color: 'text-yellow-500' },
  other: { label: 'Outro', icon: Lock, color: 'text-muted-foreground' },
};

const FIELD_TEMPLATES: Record<VaultCategory, string[]> = {
  bank_account: ['Banco', 'Agência', 'Conta', 'Dígito'],
  card: ['Número', 'Validade', 'CVV', 'Nome no Cartão'],
  pix: ['Tipo de Chave', 'Chave PIX'],
  password: ['Serviço', 'Usuário', 'Senha'],
  other: ['Campo 1', 'Campo 2'],
};

function MaskedField({ label, value }: { label: string; value: string }) {
  const [revealed, setRevealed] = useState(false);

  const reveal = () => {
    setRevealed(true);
    setTimeout(() => setRevealed(false), 5000);
  };

  const copy = () => {
    navigator.clipboard.writeText(value);
  };

  return (
    <div className="flex items-center gap-2 py-2 border-b border-border/50 last:border-0">
      <div className="flex-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-mono font-medium mt-0.5">{revealed ? value : '•'.repeat(Math.min(value.length, 12))}</p>
      </div>
      <button onClick={copy} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" title="Copiar">
        <Copy className="w-3.5 h-3.5" />
      </button>
      <button onClick={reveal} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" title={revealed ? 'Ocultar (auto)' : 'Revelar por 5s'}>
        {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

function VaultCard({ item, onEdit, onDelete }: { item: VaultItem; onEdit: () => void; onDelete: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const cfg = CATEGORY_CONFIG[item.category];
  const Icon = cfg.icon;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
            <Icon className={`w-5 h-5 ${cfg.color}`} />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{item.title}</h3>
            <p className="text-xs text-muted-foreground">{cfg.label}</p>
          </div>
        </div>
        <div className="flex gap-1">
          <button onClick={() => setExpanded(e => !e)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground transition-colors">
            {expanded ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground text-xs transition-colors px-2">Editar</button>
          <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {expanded && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-3">
          {Object.entries(item.fields).map(([label, value]) => (
            <MaskedField key={label} label={label} value={value} />
          ))}
          {item.notes && <p className="text-xs text-muted-foreground mt-2 pt-2 border-t border-border italic">{item.notes}</p>}
        </motion.div>
      )}
    </motion.div>
  );
}

export default function VaultPage() {
  const { items, isLoading, addItem, updateItem, deleteItem } = useVault();
  const { toast } = useToast();

  const [showEditor, setShowEditor] = useState(false);
  const [editing, setEditing] = useState<VaultItem | null>(null);
  const [filterCat, setFilterCat] = useState<string>('all');
  const [form, setForm] = useState({ title: '', category: 'bank_account' as VaultCategory, notes: '', fields: {} as Record<string, string> });

  const openCreate = () => {
    setEditing(null);
    const cat: VaultCategory = 'bank_account';
    const fields: Record<string, string> = {};
    FIELD_TEMPLATES[cat].forEach(f => { fields[f] = ''; });
    setForm({ title: '', category: cat, notes: '', fields });
    setShowEditor(true);
  };

  const openEdit = (item: VaultItem) => {
    setEditing(item);
    setForm({ title: item.title, category: item.category, notes: item.notes || '', fields: { ...item.fields } });
    setShowEditor(true);
  };

  const handleCategoryChange = (cat: VaultCategory) => {
    const fields: Record<string, string> = {};
    FIELD_TEMPLATES[cat].forEach(f => { fields[f] = form.fields[f] || ''; });
    setForm(f => ({ ...f, category: cat, fields }));
  };

  const handleSave = async () => {
    if (!form.title) return;
    try {
      if (editing) {
        await updateItem.mutateAsync({ id: editing.id, title: form.title, category: form.category, fields: form.fields, notes: form.notes || null });
        toast({ title: 'Item atualizado!' });
      } else {
        await addItem.mutateAsync({ title: form.title, category: form.category, fields: form.fields, notes: form.notes || null });
        toast({ title: 'Item salvo no cofre!' });
      }
      setShowEditor(false);
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
  };

  const filtered = filterCat === 'all' ? items : items.filter(i => i.category === filterCat);

  if (isLoading) return <div className="space-y-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2"><Shield className="w-6 h-6 text-primary" /> Cofre Financeiro</h1>
        <p className="text-sm text-muted-foreground mt-1">Dados bancários, senhas e garantias protegidos por autenticação</p>
      </div>

      <Tabs defaultValue="vault">
        <TabsList>
          <TabsTrigger value="vault">🔐 Cofre</TabsTrigger>
          <TabsTrigger value="warranties">🛡️ Garantias e Seguros</TabsTrigger>
        </TabsList>

        <TabsContent value="vault" className="space-y-5 mt-4">
          <div className="bg-secondary/50 border border-border rounded-2xl px-4 py-3 flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="w-4 h-4 text-primary flex-shrink-0" />
            Seus dados são protegidos pela autenticação do Supabase. Campos revelados ocultam automaticamente após 5 segundos.
          </div>

          <div className="flex items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {(['all', ...Object.keys(CATEGORY_CONFIG)] as const).map(cat => (
                <button key={cat} onClick={() => setFilterCat(cat)} className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${filterCat === cat ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-muted-foreground'}`}>
                  {cat === 'all' ? 'Todos' : CATEGORY_CONFIG[cat as VaultCategory].label}
                </button>
              ))}
            </div>
            <Button onClick={openCreate} size="sm" className="rounded-xl"><Plus className="w-4 h-4 mr-1.5" /> Novo Item</Button>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 text-3xl">🔒</div>
              <h3 className="font-semibold text-foreground mb-1">Cofre vazio</h3>
              <p className="text-sm text-muted-foreground mb-4">Guarde senhas, PIX, dados bancários com segurança</p>
              <Button onClick={openCreate} className="rounded-xl"><Plus className="w-4 h-4 mr-1.5" /> Adicionar item</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(item => (
                <VaultCard key={item.id} item={item} onEdit={() => openEdit(item)} onDelete={async () => { await deleteItem.mutateAsync(item.id); toast({ title: 'Item excluído' }); }} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="warranties" className="mt-4">
          <WarrantiesTab />
        </TabsContent>
      </Tabs>

      <ResponsiveSheet open={showEditor} onOpenChange={setShowEditor} title={editing ? 'Editar Item' : 'Novo Item'} maxWidth="max-w-lg">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Título</Label>
            <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Ex: Nubank Conta" className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Categoria</Label>
            <Select value={form.category} onValueChange={(v: any) => handleCategoryChange(v)}>
              <SelectTrigger className="mt-1 bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {Object.keys(form.fields).map(fieldName => (
            <div key={fieldName}>
              <Label className="text-xs text-muted-foreground">{fieldName}</Label>
              <Input
                value={form.fields[fieldName]}
                onChange={e => setForm(f => ({ ...f, fields: { ...f.fields, [fieldName]: e.target.value } }))}
                placeholder={fieldName}
                className="mt-1 bg-secondary border-0 rounded-xl font-mono"
              />
            </div>
          ))}
          <div>
            <Label className="text-xs text-muted-foreground">Notas adicionais</Label>
            <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Informações extras..." className="mt-1 bg-secondary border-0 rounded-xl text-sm" rows={2} />
          </div>
          <Button onClick={handleSave} className="w-full rounded-xl" disabled={!form.title}>{editing ? 'Salvar alterações' : 'Salvar no cofre'}</Button>
        </div>
      </ResponsiveSheet>
    </div>
  );
}
