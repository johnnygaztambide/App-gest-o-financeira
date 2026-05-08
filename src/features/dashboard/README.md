# 📊 Dashboard — Painel Principal

Visão geral consolidada das finanças do usuário.

---

## 📋 Funcionalidades

### Visão Geral
- **Saldo Total** — Soma de todas as contas
- **Receitas do Mês** — Total de entradas
- **Despesas do Mês** — Total de saídas
- **Poupança Acumulada** — Soma das metas atingidas

### Comparação Mensal
- Percentual de variação vs mês anterior
- Indicadores visuais (↑ verde / ↓ vermelho)

### Gráficos
- **Fluxo de Caixa** — Barras comparando receitas e despesas dos últimos meses
- **Despesas por Categoria** — Donut chart das 6 maiores categorias

### Transações Recentes
- Lista das últimas 7 transações
- Acesso rápido para ver todas

### Metas em Destaque
- Progresso visual das 4 principais metas
- Percentual de conclusão

### Acesso Rápido
- Botões para Contas, Metas e Cartões
- Botão "Nova Transação" destacado

---

## 🗂️ Estrutura de Arquivos

```
dashboard/
├── README.md                    ← Este arquivo
├── index.tsx                    ← Página principal do dashboard
└── hooks/
    └── useDashboard.ts          ← Hooks de dados (summary, flow, comparison)
```

---

## 🔗 Dependências

### Features
- `transactions` — Lista de transações recentes
- `accounts` — Saldo total e lista de contas
- `goals` — Progresso das metas
- `budgets` — Dados para gráfico de categorias

### Shared
- `useProfile` — Configuração de ocultar valores
- `useCategories` — Categorias para agrupamento

### Contextos
- `FinanceContext` — Mês atual selecionado
- `AuthContext` — Usuário logado

---

## 📊 Dados Exibidos

### RPC Functions (Supabase)
- `get_dashboard_summary` — Resumo financeiro do mês
- `get_money_flow` — Fluxo de caixa dos últimos meses

### Queries
- `transactions` — Transações do mês atual
- `accounts` — Lista de contas ativas
- `goals` — Metas do usuário

---

## 🎨 Componentes Visuais

- **Hero Card** — Saudação + saldo total + botão de ação
- **Quick Access Cards** — 3 cards de acesso rápido
- **Mini Stats** — 4 cards com métricas principais
- **Bar Chart** — Fluxo de caixa (Recharts)
- **Donut Chart** — Despesas por categoria (Recharts)
- **Transaction List** — Lista compacta de transações
- **Goals Progress** — Barras de progresso das metas

---

## 🔄 Atualizações

### Automáticas
- Dados atualizados a cada 30 segundos (staleTime)
- Prefetch de budgets e cartões ao carregar

### Manuais
- Ao adicionar nova transação
- Ao mudar o mês no FinanceContext

---

## 🚀 Performance

- **Lazy Loading** — Página carregada sob demanda
- **Prefetch** — Budgets e cartões pré-carregados
- **Memoization** — Cálculos de gráficos memoizados
- **Skeleton** — Loading state enquanto carrega dados

---

## 📱 Responsividade

- **Desktop** — Layout em grid 3 colunas
- **Tablet** — Layout adaptado 2 colunas
- **Mobile** — Layout empilhado 1 coluna

---

## 🧪 Testes

- `src/pages/Index.test.tsx` — Testes da página
- Cobertura: Renderização, loading states, interações

---

## 📝 Notas Técnicas

- Usa `motion` (Framer Motion) para animações
- Formatação de valores com `formatCurrency` e `formatSplit`
- Suporta modo "ocultar valores" do perfil
- Gráficos responsivos com `ResponsiveContainer`
