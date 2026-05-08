# 🎯 Goals — Metas Financeiras

Definição e acompanhamento de objetivos financeiros.

---

## 📋 Funcionalidades

- **Criar Metas** — Nome, valor alvo, prazo, ícone, cor
- **Tipos de Meta**:
  - Poupança (acumular valor)
  - Investimento (rentabilidade)
  - Quitação (zerar dívida)
- **Aportes** — Adicionar valor à meta
- **Retiradas** — Resgatar valor da meta
- **Progresso Visual** — Barra e percentual
- **Projeção** — Estimativa de conclusão baseada em aportes mensais
- **Histórico** — Evolução da meta ao longo do tempo
- **Conquistas** — Celebração ao atingir meta

---

## 🗂️ Estrutura

```
goals/
├── README.md
├── index.tsx                  ← Página principal
├── components/
│   ├── GoalCard.tsx           ← Card de meta
│   ├── GoalsChart.tsx         ← Gráfico de evolução
│   └── GoalsSummary.tsx       ← Resumo geral
└── hooks/
    └── useGoals.ts            ← CRUD de metas
```

---

## 🔗 Dependências

- `transactions` — Aportes podem vir de transações
- `accounts` — Metas podem estar vinculadas a contas

---

## 📊 Dados

### Tabelas
- `goals` — Metas cadastradas
- `goal_transactions` — Histórico de aportes/retiradas

### Cálculos
- Progresso = (valor atual / valor alvo) * 100
- Faltam = valor alvo - valor atual
- Meses restantes = prazo - meses decorridos
- Aporte mensal necessário = faltam / meses restantes

---

## 🎨 Visual

- **Cards de Meta** — Grid responsivo com progresso
- **Gráfico de Linha** — Evolução ao longo do tempo
- **Filtros** — Por status (ativas/concluídas/atrasadas)
- **Ordenação** — Por progresso, prazo, valor
