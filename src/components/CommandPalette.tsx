import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from 'cmdk';
import { useTransactions } from '@/hooks/useTransactions';
import { useCategories } from '@/hooks/useCategories';
import { useAccounts } from '@/hooks/useAccounts';
import { useCards } from '@/hooks/useCards';
import { useGoals } from '@/hooks/useGoals';
import { Search, ArrowRight } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export const CommandPalette = ({ open, onOpenChange }: Props) => {
  const navigate = useNavigate();
  const { allTransactions } = useTransactions();
  const { categories } = useCategories();
  const { accounts } = useAccounts();
  const { cards } = useCards();
  const { goals } = useGoals();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) setSearch('');
  }, [open]);

  const filteredTxs = search.length >= 2
    ? allTransactions
        .filter((t: any) => t.description.toLowerCase().includes(search.toLowerCase()))
        .slice(0, 5)
    : [];

  const filteredCats = search.length >= 1
    ? categories.filter(c => c.name.toLowerCase().includes(search.toLowerCase())).slice(0, 5)
    : [];

  const filteredAccs = search.length >= 1
    ? accounts.filter(a => a.name.toLowerCase().includes(search.toLowerCase())).slice(0, 5)
    : [];

  const filteredCards = search.length >= 1
    ? cards.filter(c => c.name.toLowerCase().includes(search.toLowerCase())).slice(0, 5)
    : [];

  const filteredGoals = search.length >= 1
    ? goals.filter(g => g.name.toLowerCase().includes(search.toLowerCase())).slice(0, 5)
    : [];

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Buscar transações, categorias, contas, cartões, metas..."
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>

        {filteredTxs.length > 0 && (
          <CommandGroup heading="Transações">
            {filteredTxs.map((tx: any) => (
              <CommandItem
                key={tx.id}
                value={`tx-${tx.id}`}
                onSelect={() => {
                  navigate('/transactions');
                  onOpenChange(false);
                }}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <span>{tx.category?.icon || '📦'}</span>
                  <span>{tx.description}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(tx.date).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <span className={`text-sm font-medium ${tx.type === 'income' ? 'text-income' : 'text-expense'}`}>
                  {tx.type === 'income' ? '+' : '-'}{formatCurrency(Number(tx.amount))}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {filteredCats.length > 0 && (
          <CommandGroup heading="Categorias">
            {filteredCats.map(c => (
              <CommandItem
                key={c.id}
                value={`cat-${c.id}`}
                onSelect={() => {
                  navigate(`/transactions?category=${c.id}`);
                  onOpenChange(false);
                }}
              >
                <span className="mr-2">{c.icon}</span>
                <span>{c.name}</span>
                <span className="text-xs text-muted-foreground ml-2">
                  {c.type === 'income' ? 'Receita' : 'Despesa'}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {filteredAccs.length > 0 && (
          <CommandGroup heading="Contas">
            {filteredAccs.map(a => (
              <CommandItem
                key={a.id}
                value={`acc-${a.id}`}
                onSelect={() => {
                  navigate('/accounts');
                  onOpenChange(false);
                }}
              >
                <span className="mr-2">{a.icon}</span>
                <span>{a.name}</span>
                <span className="text-xs text-muted-foreground ml-2">
                  {formatCurrency(Number(a.balance))}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {filteredCards.length > 0 && (
          <CommandGroup heading="Cartões">
            {filteredCards.map(c => (
              <CommandItem
                key={c.id}
                value={`card-${c.id}`}
                onSelect={() => {
                  navigate('/cards');
                  onOpenChange(false);
                }}
              >
                <span className="mr-2">💳</span>
                <span>{c.name}</span>
                <span className="text-xs text-muted-foreground ml-2">
                  •••• {c.last_digits || '0000'}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {filteredGoals.length > 0 && (
          <CommandGroup heading="Metas">
            {filteredGoals.map(g => (
              <CommandItem
                key={g.id}
                value={`goal-${g.id}`}
                onSelect={() => {
                  navigate('/goals');
                  onOpenChange(false);
                }}
              >
                <span className="mr-2">🎯</span>
                <span>{g.name}</span>
                <span className="text-xs text-muted-foreground ml-2">
                  {Math.round((g.current_amount / g.target_amount) * 100)}%
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        <CommandGroup heading="Navegação">
          {[
            { label: 'Dashboard', path: '/', icon: '🏠' },
            { label: 'Transações', path: '/transactions', icon: '💳' },
            { label: 'Orçamentos', path: '/budgets', icon: '📊' },
            { label: 'Estatísticas', path: '/stats', icon: '📈' },
            { label: 'Contas', path: '/accounts', icon: '🏦' },
            { label: 'Cartões', path: '/cards', icon: '💳' },
            { label: 'Metas', path: '/goals', icon: '🎯' },
            { label: 'Configurações', path: '/settings', icon: '⚙️' },
          ].map(item => (
            <CommandItem
              key={item.path}
              value={`nav-${item.label}`}
              onSelect={() => {
                navigate(item.path);
                onOpenChange(false);
              }}
            >
              <span className="mr-2">{item.icon}</span>
              <span>{item.label}</span>
              <ArrowRight className="w-3 h-3 ml-auto text-muted-foreground" />
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
};
