import { getErrorMessage } from '@/lib/network-error';
import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, Plus, Trash2, CheckSquare, Square, ChevronRight, Target, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination, PaginationContent, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { useEvents, Event, EventItem } from '@/hooks/useEvents';
import { useToast } from '@/hooks/use-toast';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { formatCurrency } from '@/lib/format';

const STATUS_CONFIG = {
  planning: { label: 'Planejando', color: 'text-muted-foreground', bg: 'bg-muted' },
  active: { label: 'Em andamento', color: 'text-income', bg: 'bg-income/10' },
  completed: { label: 'Concluído', color: 'text-primary', bg: 'bg-primary/10' },
};

const ICONS = ['✈️', '🎉', '💡', '🐷', '🎓', '🎉', '🏋️', '🎯', '🌍', '🚗'];
const COLORS = ['#3B82F6', '#00FF7F', '#10B981', '#F59E0B', '#EF4444', '#EC4899'];

function EventCard({ event, items, onOpen, onDelete }: { event: Event; items: EventItem[]; onOpen: () => void; onDelete: () => void }) {
  const totalEstimated = items.reduce((s, i) => s + i.estimated, 0);
  const totalActual = items.reduce((s, i) => s + i.actual, 0);
  const progress = event.budget > 0 ? Math.min(100, (totalActual / event.budget) * 100) : 0;
  const status = STATUS_CONFIG[event.status];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-5 cursor-pointer hover:border-primary/30 transition-all" onClick={onOpen}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style={{ backgroundColor: event.color + '20' }}>{event.icon}</div>
          <div>
            <h3 className="font-semibold text-foreground">{event.name}</h3>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${status.bg} ${status.color}`}>{status.label}</span>
          </div>
        </div>
        <div className="flex gap-1">
          <button onClick={e => { e.stopPropagation(); onDelete(); }} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <ChevronRight className="w-5 h-5 text-muted-foreground self-center" />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{items.length} itens · {items.filter(i => i.paid).length} pagos</span>
          {event.budget > 0 && <span>Orçamento: {formatCurrency(event.budget)}</span>}
        </div>
        {event.budget > 0 && (
          <>
            <Progress value={progress} className="h-2" />
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Gasto: {formatCurrency(totalActual)}</span>
              <span className={totalActual > event.budget ? 'text-expense font-medium' : 'text-muted-foreground'}>{progress.toFixed(0)}%</span>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}

export default function EventsPage() {
  const { events, eventItems, isLoading, isError, refetch, addEvent, updateEvent, deleteEvent, addEventItem, updateEventItem, deleteEventItem } = useEvents();
  const { toast } = useToast();

  const [showCreate, setShowCreate] = useState(false);
  const [activeEvent, setActiveEvent] = useState<Event | null>(null);
  const [showItemEditor, setShowItemEditor] = useState(false);
  const [editingItem, setEditingItem] = useState<EventItem | null>(null);

  // Filter states
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'start_date' | 'budget' | 'status'>('start_date');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const [form, setForm] = useState({ name: '', description: '', icon: '✈️', color: '#3B82F6', budget: '', status: 'planning' as Event['status'], start_date: '', end_date: '' });
  const [itemForm, setItemForm] = useState({ name: '', estimated: '', actual: '', paid: false });

  const handleCreate = async () => {
    if (!form.name) return;
    try {
      await addEvent.mutateAsync({ name: form.name, description: form.description || null, icon: form.icon, color: form.color, budget: parseFloat(form.budget) || 0, status: form.status, start_date: form.start_date || null, end_date: form.end_date || null });
      toast({ title: 'Evento criado!' });
      setShowCreate(false);
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const handleSaveItem = async () => {
    if (!itemForm.name || !activeEvent) return;
    try {
      if (editingItem) {
        await updateEventItem.mutateAsync({ id: editingItem.id, name: itemForm.name, estimated: parseFloat(itemForm.estimated) || 0, actual: parseFloat(itemForm.actual) || 0, paid: itemForm.paid });
        toast({ title: 'Item atualizado!' });
      } else {
        await addEventItem.mutateAsync({ event_id: activeEvent.id, user_id: activeEvent.user_id, name: itemForm.name, estimated: parseFloat(itemForm.estimated) || 0, actual: parseFloat(itemForm.actual) || 0, paid: itemForm.paid, transaction_id: null });
        toast({ title: 'Item adicionado!' });
      }
      setShowItemEditor(false);
      setItemForm({ name: '', estimated: '', actual: '', paid: false });
      setEditingItem(null);
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const activeItems = activeEvent ? eventItems.filter(i => i.event_id === activeEvent.id) : [];

  const filteredEvents = useMemo(() => {
    let result = events
      .filter(e => statusFilter === 'all' || e.status === statusFilter)
      .filter(e => e.name.toLowerCase().includes(searchTerm.toLowerCase()));

    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'name': return a.name.localeCompare(b.name);
        case 'start_date': return (a.start_date || '9999').localeCompare(b.start_date || '9999');
        case 'budget': return Number(b.budget) - Number(a.budget);
        case 'status': {
          const order: Record<string, number> = { planning: 0, active: 1, completed: 2 };
          return (order[a.status] ?? 3) - (order[b.status] ?? 3);
        }
        default: return 0;
      }
    });

    return result;
  }, [events, statusFilter, searchTerm, sortBy]);

  const totalPages = Math.ceil(filteredEvents.length / ITEMS_PER_PAGE);
  const paginatedEvents = useMemo(
    () => filteredEvents.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [filteredEvents, currentPage]
  );

  if (isLoading) return <div className="space-y-4">{[1, 2].map(i => <Skeleton key={i} className="h-36 rounded-2xl" />)}</div>;

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center text-3xl">⚠️</div>
        <h3 className="font-semibold text-foreground">Erro ao carregar eventos</h3>
        <p className="text-sm text-muted-foreground max-w-sm">Não foi possível buscar seus dados. Verifique sua conexão e tente novamente.</p>
        <Button onClick={() => refetch()} variant="outline" className="rounded-xl">Tentar novamente</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2"><CalendarDays className="w-6 h-6 text-primary" /> Eventos & Viagens</h1>
          <p className="text-sm text-muted-foreground mt-1">Planeje eventos com orçamento e acompanhe gastos reais</p>
        </div>
        <Button onClick={() => setShowCreate(true)} size="sm" className="rounded-xl"><Plus className="w-4 h-4 mr-1.5" /> Novo Evento</Button>
      </div>

      {events.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 text-3xl">✈️</div>
          <h3 className="font-semibold text-foreground mb-1">Nenhum evento planejado</h3>
          <p className="text-sm text-muted-foreground mb-4">Crie eventos para planejar viagens, casamentos, reformas e mais</p>
          <Button onClick={() => setShowCreate(true)} className="rounded-xl"><Plus className="w-4 h-4 mr-1.5" /> Criar Evento</Button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Filtros */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}>
              <SelectTrigger className="bg-secondary border-0 rounded-xl sm:w-[200px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="planning">Planejando</SelectItem>
                <SelectItem value="active">Em andamento</SelectItem>
                <SelectItem value="completed">Concluído</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v: any) => { setSortBy(v); setCurrentPage(1); }}>
              <SelectTrigger className="bg-secondary border-0 rounded-xl sm:w-[180px]">
                <SelectValue placeholder="Ordenar" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="start_date">Data de início</SelectItem>
                <SelectItem value="name">Nome</SelectItem>
                <SelectItem value="budget">Orçamento</SelectItem>
                <SelectItem value="status">Status</SelectItem>
              </SelectContent>
            </Select>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                placeholder="Buscar por nome..."
                className="pl-9 bg-secondary border-0 rounded-xl"
              />
            </div>
          </div>

          {/* Grid de eventos filtrados */}
          {filteredEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-muted-foreground text-sm">Nenhum evento encontrado com os filtros selecionados.</p>
              <Button variant="outline" onClick={() => { setStatusFilter('all'); setSearchTerm(''); setSortBy('start_date'); setCurrentPage(1); }} className="rounded-xl mt-3">Limpar filtros</Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paginatedEvents.map(event => (
                  <EventCard key={event.id} event={event} items={eventItems.filter(i => i.event_id === event.id)} onOpen={() => setActiveEvent(event)} onDelete={async () => { await deleteEvent.mutateAsync(event.id); toast({ title: 'Evento excluído' }); }} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center mt-6">
                  <Pagination>
                    <PaginationContent>
                      <PaginationPrevious href="#" onClick={e => { e.preventDefault(); setCurrentPage(p => Math.max(1, p - 1)); }} />
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                        <PaginationLink key={page} href="#" onClick={e => { e.preventDefault(); setCurrentPage(page); }} isActive={page === currentPage}>
                          {page}
                        </PaginationLink>
                      ))}
                      <PaginationNext href="#" onClick={e => { e.preventDefault(); setCurrentPage(p => Math.min(totalPages, p + 1)); }} />
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Create Event Sheet */}
      <ResponsiveSheet open={showCreate} onOpenChange={setShowCreate} title="Novo Evento" maxWidth="max-w-xl">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Nome</Label>
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Viagem para Portugal" className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Ícone</Label>
            <div className="mt-1 flex flex-wrap gap-2">{ICONS.map(icon => <button key={icon} onClick={() => setForm(f => ({ ...f, icon }))} className={`w-10 h-10 rounded-xl text-lg ${form.icon === icon ? 'bg-primary/20 ring-2 ring-primary' : 'bg-secondary'}`}>{icon}</button>)}</div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Cor</Label>
            <div className="mt-1 flex gap-2">{COLORS.map(c => <button key={c} onClick={() => setForm(f => ({ ...f, color: c }))} className="w-8 h-8 rounded-full" style={{ backgroundColor: c, outline: form.color === c ? `3px solid ${c}` : 'none', outlineOffset: '2px' }} />)}</div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Início</Label>
              <Input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} className="mt-1 bg-secondary border-0 rounded-xl" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Fim</Label>
              <Input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} className="mt-1 bg-secondary border-0 rounded-xl" />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Orçamento Total (R$)</Label>
            <Input type="number" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} placeholder="0,00" className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <Select value={form.status} onValueChange={(v: any) => setForm(f => ({ ...f, status: v }))}>
            <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="planning">Planejando</SelectItem>
              <SelectItem value="active">Em andamento</SelectItem>
              <SelectItem value="completed">Concluído</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleCreate} className="w-full rounded-xl" disabled={!form.name}>Criar Evento</Button>
        </div>
      </ResponsiveSheet>

      {/* Event Detail Sheet */}
      <ResponsiveSheet open={!!activeEvent} onOpenChange={(v) => !v && setActiveEvent(null)} title={activeEvent?.name || ''} subtitle={activeEvent ? `${activeItems.length} itens` : ''} maxWidth="max-w-xl">
        <div className="space-y-4">
          {activeItems.length === 0 && <p className="text-sm text-muted-foreground">Nenhum item. Adicione custos estimados.</p>}
          {activeItems.map(item => (
            <div key={item.id} className="flex items-center gap-3 bg-secondary rounded-xl px-4 py-3">
              <button onClick={() => updateEventItem.mutateAsync({ id: item.id, paid: !item.paid })}>
                {item.paid ? <CheckSquare className="w-4 h-4 text-income" /> : <Square className="w-4 h-4 text-muted-foreground" />}
              </button>
              <div className="flex-1">
                <p className={`text-sm font-medium ${item.paid ? 'line-through text-muted-foreground' : 'text-foreground'}`}>{item.name}</p>
                <p className="text-xs text-muted-foreground">Est: {formatCurrency(item.estimated)} · Real: {formatCurrency(item.actual)}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => { setEditingItem(item); setItemForm({ name: item.name, estimated: String(item.estimated), actual: String(item.actual), paid: item.paid }); setShowItemEditor(true); }} className="text-xs text-muted-foreground hover:text-foreground px-2">Editar</button>
                <button onClick={() => deleteEventItem.mutateAsync(item.id)} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
          <Button onClick={() => { setEditingItem(null); setItemForm({ name: '', estimated: '', actual: '', paid: false }); setShowItemEditor(true); }} variant="outline" className="w-full rounded-xl">
            <Plus className="w-4 h-4 mr-1.5" /> Adicionar Item
          </Button>
        </div>
      </ResponsiveSheet>

      {/* Item Editor Sheet */}
      <ResponsiveSheet open={showItemEditor} onOpenChange={setShowItemEditor} title={editingItem ? 'Editar Item' : 'Novo Item'}>
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Nome do item</Label>
            <Input value={itemForm.name} onChange={e => setItemForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Passagem aérea" className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Estimado (R$)</Label>
              <Input type="number" value={itemForm.estimated} onChange={e => setItemForm(f => ({ ...f, estimated: e.target.value }))} className="mt-1 bg-secondary border-0 rounded-xl" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Real (R$)</Label>
              <Input type="number" value={itemForm.actual} onChange={e => setItemForm(f => ({ ...f, actual: e.target.value }))} className="mt-1 bg-secondary border-0 rounded-xl" />
            </div>
          </div>
          <Button onClick={handleSaveItem} className="w-full rounded-xl">{editingItem ? 'Salvar' : 'Adicionar'}</Button>
        </div>
      </ResponsiveSheet>
    </div>
  );
}
