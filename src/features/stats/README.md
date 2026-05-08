# 📈 Stats — Estatísticas e Relatórios

Análises detalhadas e visualizações avançadas das finanças.

---

## 📋 Funcionalidades

- **Visão Geral** — Resumo do período selecionado
- **Gráficos Avançados**:
  - Evolução de receitas e despesas
  - Distribuição por categoria
  - Comparação mensal
  - Tendências e projeções
- **Filtros** — Por período, categoria, conta, tipo
- **Exportação** — PDF e Excel
- **Relatórios Personalizados** — Criar e salvar relatórios
- **Compartilhamento** — Gerar link público de relatório

---

## 🗂️ Estrutura

```
stats/
├── README.md
└── index.tsx              ← Página principal com tabs
```

---

## 🔗 Dependências

- `transactions` — Dados base para análises
- `accounts` — Agrupamento por conta
- `budgets` — Comparação orçado vs realizado
- `goals` — Progresso das metas

---

## 📊 Dados

### RPC Functions
- `get_category_stats` — Estatísticas por categoria
- `get_monthly_comparison` — Comparação entre meses
- `get_trends` — Tendências e projeções

---

## 🎨 Visual

- **Tabs** — Visão Geral, Categorias, Tendências, Relatórios
- **Charts** — Line, Bar, Pie, Area (Recharts)
- **Tabelas** — Dados tabulares com ordenação
- **Cards de Métricas** — KPIs principais
