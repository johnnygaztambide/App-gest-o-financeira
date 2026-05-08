# Features — Organização por Domínio

Esta pasta contém todas as funcionalidades da plataforma organizadas por domínio/área de negócio.

## Estrutura de cada Feature

```
feature-name/
├── index.tsx              # Página principal (re-export ou implementação)
├── components/            # Componentes específicos desta feature
├── hooks/                 # Hooks de dados e lógica desta feature
└── README.md             # Documentação da feature (opcional)
```

## Features Disponíveis

### Core Features
- **dashboard** — Painel principal com visão geral financeira
- **transactions** — Gestão de transações (receitas, despesas, transferências)
- **accounts** — Gestão de contas bancárias e reconciliação
- **cards** — Gestão de cartões de crédito e faturas
- **budgets** — Orçamentos por categoria
- **goals** — Metas financeiras e acompanhamento

### Analytics & Reports
- **stats** — Estatísticas e relatórios detalhados
- **calendar** — Visualização de transações em calendário

### Planning & Management
- **planning** — Reservas, dívidas, assinaturas, plano de gastos
- **investments** — Gestão de investimentos

### Tools & Utilities
- **tools** — Calculadora, simulador, FIRE, split, cofre, watchlists, hábitos
- **journal** — Diário financeiro

### Administration
- **admin** — Painel administrativo, usuários, métricas, auditoria

## Princípios

1. **Isolamento** — Cada feature é independente e auto-contida
2. **Re-exports** — Durante a migração, features fazem re-export dos arquivos originais
3. **Interligações** — Comunicação entre features via `src/shared/bridges/`
4. **Compartilhamento** — Código usado por múltiplas features fica em `src/shared/`

## Migração Progressiva

A estrutura atual usa **re-exports** dos arquivos originais em `src/pages/`, `src/hooks/` e `src/components/`. 

Isso permite:
- ✅ Organização clara por domínio
- ✅ Zero breaking changes
- ✅ Migração incremental
- ✅ Código funcionando 100% do tempo

Futuramente, o código será movido fisicamente para dentro de cada feature.
