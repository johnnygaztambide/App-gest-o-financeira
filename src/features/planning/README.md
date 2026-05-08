# 📋 Planning — Planejamento Financeiro

Ferramentas de planejamento: reservas, dívidas, assinaturas e planos de gasto.

---

## 📋 Funcionalidades

### Reservas
- **Fundos de Emergência** — Reserva para imprevistos
- **Reservas Específicas** — Viagem, reforma, etc
- **Regras de Alocação** — % automático de receitas
- **Aportes e Resgates** — Movimentação de valores

### Dívidas
- **Cadastro de Dívidas** — Valor, parcelas, juros
- **Simulação de Pagamento** — Diferentes cenários
- **Amortização** — Cálculo de juros e saldo devedor
- **Alertas de Vencimento** — Notificações

### Assinaturas
- **Serviços Recorrentes** — Netflix, Spotify, etc
- **Custo Mensal Total** — Soma de todas as assinaturas
- **Renovações** — Alertas de vencimento
- **Cancelamento** — Registro de cancelamentos

### Plano de Gastos
- **Orçamento Detalhado** — Planejamento mensal
- **Categorias Prioritárias** — Essenciais vs supérfluos
- **Acompanhamento** — Realizado vs planejado

---

## 🗂️ Estrutura

```
planning/
├── README.md
├── index.tsx              ← Página principal (futuro)
└── hooks/
    ├── useReserves.ts     ← Reservas
    ├── useDebts.ts        ← Dívidas
    └── useSubscriptions.ts ← Assinaturas
```

---

## 🔗 Dependências

- `transactions` — Movimentações afetam reservas
- `accounts` — Reservas podem estar em contas específicas
- `budgets` — Plano de gastos usa orçamentos

---

## 📊 Dados

### Tabelas
- `reserves` — Reservas cadastradas
- `debts` — Dívidas e financiamentos
- `subscriptions` — Assinaturas ativas

---

## 🎨 Visual

- **Tabs** — Reservas, Dívidas, Assinaturas, Plano
- **Cards** — Cada item em card individual
- **Progresso** — Barras para reservas e dívidas
- **Alertas** — Destaque para vencimentos próximos
