# 📊 Budgets — Orçamentos por Categoria

Definição e acompanhamento de limites de gastos por categoria.

---

## 📋 Funcionalidades

- **Orçamentos Mensais** — Limite por categoria
- **Progresso Visual** — Barra mostrando % usado
- **Alertas** — Notificação ao atingir 80% e 100%
- **Comparação** — Orçado vs Realizado
- **Templates** — Copiar orçamento do mês anterior
- **Transferência de Saldo** — Mover saldo entre categorias
- **Histórico** — Evolução dos orçamentos

---

## 🗂️ Estrutura

```
budgets/
├── README.md
├── index.tsx              ← Página principal
└── hooks/
    └── useBudgets.ts      ← CRUD de orçamentos
```

---

## 🔗 Dependências

- `transactions` — Despesas que consomem orçamento
- `useCategories` — Categorias disponíveis

---

## 📊 Dados

### Tabelas
- `budgets` — Orçamentos definidos (mês/ano/categoria/valor)

### Cálculos
- Gasto = soma de despesas da categoria no mês
- Disponível = orçamento - gasto
- Percentual = (gasto / orçamento) * 100

---

## 🎨 Visual

- **Cards por Categoria** — Nome, ícone, progresso
- **Gauge Chart** — Orçamento total do mês
- **Cores Dinâmicas** — Verde (ok), Amarelo (80%), Vermelho (100%+)
