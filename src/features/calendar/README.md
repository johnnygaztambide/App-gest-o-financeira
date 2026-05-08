# 📅 Calendar — Calendário Financeiro

Visualização de transações e eventos em formato de calendário.

---

## 📋 Funcionalidades

- **Calendário Mensal** — Grid com dias do mês
- **Transações por Dia** — Indicadores visuais
- **Eventos Financeiros**:
  - Vencimentos de contas
  - Fechamento de faturas
  - Prazos de metas
  - Recorrências programadas
- **Adicionar Rápido** — Clicar no dia para adicionar transação
- **Filtros** — Por tipo, categoria, conta
- **Navegação** — Mês anterior/próximo

---

## 🗂️ Estrutura

```
calendar/
├── README.md
└── index.tsx              ← Página principal
```

---

## 🔗 Dependências

- `transactions` — Transações do mês
- `cards` — Vencimentos de faturas
- `goals` — Prazos de metas

---

## 🎨 Visual

- **Grid de Calendário** — 7 colunas (dom-sáb)
- **Indicadores** — Pontos coloridos por tipo
- **Tooltip** — Detalhes ao passar mouse
- **Modal** — Detalhes do dia ao clicar
