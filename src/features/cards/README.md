# 💳 Cards — Gestão de Cartões de Crédito

Gerenciamento de cartões, faturas e limites.

---

## 📋 Funcionalidades

- **Cadastro de Cartões** — Nome, bandeira, limite, vencimento, fechamento
- **Faturas Mensais** — Visualização por mês com status (aberta/fechada/paga)
- **Lançamentos** — Transações vinculadas ao cartão
- **Limite Disponível** — Cálculo automático (limite - fatura atual)
- **Pagamento de Fatura** — Registro de pagamento e baixa
- **Parcelamento** — Suporte a compras parceladas
- **Múltiplos Cartões** — Gestão de vários cartões

---

## 🗂️ Estrutura

```
cards/
├── README.md
├── index.tsx              ← Página principal
└── hooks/
    └── useCards.ts        ← CRUD de cartões e faturas
```

---

## 🔗 Dependências

- `transactions` — Lançamentos do cartão
- `accounts` — Conta vinculada para pagamento

---

## 📊 Dados

### Tabelas
- `credit_cards` — Cartões cadastrados
- `card_invoices` — Faturas mensais (geradas automaticamente)

### Cálculos
- Fatura atual = soma de transações do período
- Limite disponível = limite total - fatura atual
- Status da fatura = aberta/fechada/paga

---

## 🎨 Visual

- **Cards de Cartão** — Design similar a cartão físico
- **Barra de Limite** — Progresso visual do uso
- **Lista de Lançamentos** — Transações do mês
- **Botão de Pagamento** — Destaque quando fatura vencida
