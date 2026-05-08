# 💸 Transactions — Gestão de Transações

Registro e gerenciamento completo de receitas, despesas e transferências.

---

## 📋 Funcionalidades

### Listagem de Transações
- **Visualização Mensal** — Transações do mês selecionado
- **Filtros Avançados**
  - Por conta/cartão
  - Por categoria
  - Por status (pago/pendente)
  - Por período customizado
- **Busca** — Por descrição ou valor
- **Ordenação** — Por data, valor, categoria
- **Paginação** — 50 transações por página

### Adicionar Transação
- **Tipos**: Receita, Despesa, Transferência
- **Campos**:
  - Descrição
  - Valor
  - Data
  - Categoria
  - Conta/Cartão
  - Status (pago/pendente)
  - Recorrência (opcional)
  - Tags (opcional)
  - Observações (opcional)
- **Divisão de Despesa** — Split entre múltiplas categorias
- **Anexos** — Upload de comprovantes (futuro)

### Editar Transação
- Todos os campos editáveis
- Histórico de alterações (auditoria)
- Confirmação antes de salvar

### Excluir Transação
- Confirmação obrigatória
- Exclusão lógica (soft delete)
- Possibilidade de restaurar (futuro)

### Importação CSV
- Upload de arquivo CSV
- Mapeamento de colunas
- Preview antes de importar
- Validação de dados

### Seleção em Massa
- Marcar múltiplas transações
- Ações em lote:
  - Marcar como pago/pendente
  - Alterar categoria
  - Excluir múltiplas

### Transações Recorrentes
- Criar regras de recorrência
- Geração automática mensal
- Editar/pausar recorrências

---

## 🗂️ Estrutura de Arquivos

```
transactions/
├── README.md                           ← Este arquivo
├── index.tsx                           ← Página principal
├── components/
│   ├── AddTransactionSheet.tsx         ← Modal de adicionar
│   ├── EditTransactionSheet.tsx        ← Modal de editar
│   ├── CSVImportDialog.tsx             ← Dialog de importação CSV
│   ├── TransactionFilters.tsx          ← Filtros avançados (futuro)
│   └── TransactionRow.tsx              ← Linha da tabela (futuro)
└── hooks/
    ├── useTransactions.ts              ← CRUD de transações
    ├── useTransactionRules.ts          ← Regras de automação
    └── useRecurring.ts                 ← Transações recorrentes (futuro)
```

---

## 🔗 Dependências

### Features
- `accounts` — Lista de contas para seleção
- `cards` — Lista de cartões para seleção
- `budgets` — Atualização de orçamentos ao adicionar despesa

### Shared
- `useCategories` — Categorias disponíveis
- `TagInput` — Componente de tags
- `DateRangeFilter` — Filtro de período
- `ConfirmDeleteDialog` — Confirmação de exclusão

### Contextos
- `FinanceContext` — Mês atual
- `AuthContext` — Usuário logado

---

## 📊 Dados Manipulados

### Tabelas (Supabase)
- `transactions` — Tabela principal
  - `id`, `user_id`, `type`, `amount`, `description`
  - `date`, `category_id`, `account_id`, `card_id`
  - `paid`, `recurring`, `tags`, `notes`
  - `created_at`, `updated_at`

### Queries
- `transactions` — Lista do mês
- `transaction_rules` — Regras de automação
- `recurring_transactions` — Recorrências ativas

---

## 🎨 Componentes Visuais

### Desktop
- **Tabela** — Colunas: Categoria, Descrição, Conta, Data, Valor, Status, Ações
- **Filtros** — Barra superior com chips de filtro ativo
- **Botões de Ação** — Adicionar, Importar CSV, Filtros

### Mobile
- **Cards** — Cada transação em card compacto
- **Bottom Sheet** — Filtros em sheet inferior
- **FAB** — Botão flutuante para adicionar

---

## 🔄 Atualizações

### Automáticas
- Invalidação de cache ao adicionar/editar/excluir
- Atualização de saldo das contas
- Atualização de orçamentos

### Manuais
- Refresh ao mudar mês
- Refresh ao aplicar filtros

---

## 🚀 Performance

- **Paginação** — 50 itens por vez
- **Virtual Scrolling** — Para listas grandes (futuro)
- **Debounce** — Busca com 300ms de delay
- **Optimistic Updates** — UI atualiza antes da resposta

---

## 🔒 Segurança

- **RLS** — Row Level Security no Supabase
- **Validação** — Campos obrigatórios validados
- **Sanitização** — Inputs sanitizados antes de salvar

---

## 🧪 Testes

- `AddTransactionSheet.test.tsx` — Testes do modal de adicionar
- `EditTransactionSheet.test.tsx` — Testes do modal de editar
- `useTransactions.test.tsx` — Testes do hook

---

## 📝 Notas Técnicas

- Usa `react-query` para cache e sincronização
- Suporta modo offline (salva localmente e sincroniza depois)
- Formatação de moeda com `Intl.NumberFormat`
- Validação de datas com `date-fns`
