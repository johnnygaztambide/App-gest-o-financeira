# 📈 Investments — Gestão de Investimentos

Acompanhamento de investimentos e rentabilidade.

---

## 📋 Funcionalidades

- **Cadastro de Investimentos**:
  - Renda Fixa (CDB, Tesouro, LCI/LCA)
  - Renda Variável (Ações, FIIs, ETFs)
  - Fundos de Investimento
  - Criptomoedas
- **Informações**:
  - Valor investido
  - Valor atual
  - Rentabilidade (% e R$)
  - Taxa mensal/anual
  - Data de compra e vencimento
- **Carteira** — Visão consolidada
- **Diversificação** — Gráfico de alocação
- **Histórico** — Evolução do patrimônio investido

---

## 🗂️ Estrutura

```
investments/
├── README.md
├── index.tsx              ← Página principal
└── hooks/
    └── useInvestments.ts  ← CRUD de investimentos
```

---

## 🔗 Dependências

- `accounts` — Investimentos podem estar em contas específicas

---

## 📊 Dados

### Tabelas
- `investments` — Investimentos cadastrados

### Cálculos
- Rentabilidade = ((valor atual - valor investido) / valor investido) * 100
- Total investido = soma de todos os investimentos
- Diversificação = % por tipo de ativo

---

## 🎨 Visual

- **Cards de Investimento** — Grid com detalhes
- **Gráfico de Pizza** — Diversificação da carteira
- **Gráfico de Linha** — Evolução do patrimônio
- **Cores** — Verde (lucro), Vermelho (prejuízo)
