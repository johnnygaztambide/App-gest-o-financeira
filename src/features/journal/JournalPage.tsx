import { getErrorMessage } from '@/lib/network-error';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Plus, Trash2, Smile, Meh, Frown, Tag, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { useJournal, JournalEntry } from '@/features/journal/hooks/useJournal';
import { useToast } from '@/hooks/use-toast';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const MOOD_CONFIG = {
  good: { icon: Smile, label: 'Bem', color: 'text-income', bg: 'bg-income/10' },
  neutral: { icon: Meh, label: 'Ok', color: 'text-warning', bg: 'bg-warning/10' },
  bad: { icon: Frown, label: 'Mal', color: 'text-expense', bg: 'bg-expense/10' },
};

function EntryCard({ entry, onEdit, onDelete }: { entry: JournalEntry; onEdit: () => void; onDelete: () => void }) {
  const mood = MOOD_CONFIG[entry.mood];
  const Icon = mood.icon;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-xl ${mood.bg} flex items-center justify-center`}>
            <Icon className={`w-4 h-4 ${mood.color}`} />
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-sm">{entry.title}</h3>
            <p className="text-xs text-muted-foreground">{format(new Date(entry.date + 'T12:00:00'), "d 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
          </div>
        </div>
        <div className="flex gap-1">
          <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground text-xs">Editar</button>
          <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {entry.content && <p className="text-sm text-muted-foreground leading-relaxed mb-3 whitespace-pre-wrap">{entry.content}</p>}

      {entry.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {entry.tags.map(tag => (
            <span key={tag} className="px-2 py-0.5 bg-secondary text-xs text-muted-foreground rounded-full flex items-center gap-1">
              <Tag className="w-2.5 h-2.5" /> {tag}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default function JournalPage() {
  const { entries, isLoading, isError, refetch, addEntry, updateEntry, deleteEntry } = useJournal();
  const { toast } = useToast();

  const [showEditor, setShowEditor] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [filterMood, setFilterMood] = useState<string>('all');
  const [filterTag, setFilterTag] = useState<string>('all');
  const [form, setForm] = useState({ title: '', content: '', mood: 'neutral' as JournalEntry['mood'], tags: '', date: new Date().toISOString().split('T')[0] });

  // Extract unique tags
  const allTags = Array.from(new Set(entries.flatMap(e => e.tags || [])));

  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', content: '', mood: 'neutral', tags: '', date: new Date().toISOString().split('T')[0] });
    setShowEditor(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry);
    setForm({ title: entry.title, content: entry.content, mood: entry.mood, tags: entry.tags.join(', '), date: entry.date });
    setShowEditor(true);
  };

  const handleSave = async () => {
    if (!form.title) return;
    const tags = form.tags.split(',').map(t => t.trim()).filter(Boolean);
    try {
      if (editing) {
        await updateEntry.mutateAsync({ id: editing.id, title: form.title, content: form.content, mood: form.mood, tags, date: form.date });
        toast({ title: 'Entrada atualizada!' });
      } else {
        await addEntry.mutateAsync({ title: form.title, content: form.content, mood: form.mood, tags, date: form.date, linked_transaction_id: null, linked_category_id: null });
        toast({ title: 'Entrada criada!' });
      }
      setShowEditor(false);
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const filtered = entries
    .filter(e => filterMood === 'all' || e.mood === filterMood)
    .filter(e => filterTag === 'all' || (e.tags || []).includes(filterTag));

  if (isLoading) return <div className="space-y-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-36 rounded-2xl" />)}</div>;

  if (isError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar seu diário.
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2"><BookOpen className="w-6 h-6 text-primary" /> Diário Financeiro</h1>
          <p className="text-sm text-muted-foreground mt-1">Registre reflexões, decisões e insights financeiros</p>
        </div>
        <Button onClick={openCreate} size="sm" className="rounded-2xl"><Plus className="w-4 h-4 mr-1.5" /> Nova Entrada</Button>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {(['all', 'good', 'neutral', 'bad'] as const).map(m => {
          const active = filterMood === m;
          return (
            <button key={m} onClick={() => setFilterMood(m)} className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${active ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-muted-foreground hover:text-foreground'}`}>
              {m === 'all' ? 'Todos' : MOOD_CONFIG[m].label}
            </button>
          );
        })}
      </div>

      {/* Tag filters */}
      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          <button
            onClick={() => setFilterTag('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              filterTag === 'all'
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
            }`}
          >
            Todas
          </button>
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => setFilterTag(tag)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                filterTag === tag
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 text-3xl">📖</div>
          <h3 className="font-semibold text-foreground mb-1">Nenhuma entrada ainda</h3>
          <p className="text-sm text-muted-foreground mb-4">Documente sua jornada financeira diariamente</p>
          <Button onClick={openCreate} className="rounded-xl"><Plus className="w-4 h-4 mr-1.5" /> Criar entrada</Button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(entry => (
            <EntryCard key={entry.id} entry={entry} onEdit={() => openEdit(entry)} onDelete={async () => { await deleteEntry.mutateAsync(entry.id); toast({ title: 'Entrada excluída' }); }} />
          ))}
        </div>
      )}

      <ResponsiveSheet open={showEditor} onOpenChange={setShowEditor} title={editing ? 'Editar Entrada' : 'Nova Entrada'} maxWidth="max-w-xl">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Título</Label>
            <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Como foi hoje?" className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Humor financeiro</Label>
            <div className="mt-1 flex gap-2">
              {(['good', 'neutral', 'bad'] as const).map(m => {
                const cfg = MOOD_CONFIG[m];
                const Icon = cfg.icon;
                return (
                  <button key={m} onClick={() => setForm(f => ({ ...f, mood: m }))} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-medium transition-all border ${form.mood === m ? `${cfg.bg} ${cfg.color} border-current` : 'border-border text-muted-foreground'}`}>
                    <Icon className="w-4 h-4" /> {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Anotações</Label>
            <Textarea value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} placeholder="O que aconteceu? Que decisão tomou?" className="mt-1 bg-secondary border-0 rounded-xl text-sm" rows={5} />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Tags (separadas por vírgula)</Label>
            <Input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="Ex: economia, compra impulsiva" className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Data</Label>
            <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <Button onClick={handleSave} className="w-full rounded-xl" disabled={!form.title}>{editing ? 'Salvar alterações' : 'Criar entrada'}</Button>
        </div>
      </ResponsiveSheet>
    </div>
  );
}
