# 🛠️ Tools — Ferramentas Financeiras

Conjunto de ferramentas e calculadoras para auxiliar decisões financeiras.

---

## 📋 Funcionalidades

### Calculadora Financeira
- **Juros Compostos** — Cálculo de rentabilidade
- **Financiamento** — Simulação de parcelas
- **Investimento** — Projeção de retorno
- **Aposentadoria** — Quanto poupar mensalmente

### Simulador FIRE
- **Financial Independence, Retire Early**
- Calcular quanto precisa para se aposentar
- Projeção baseada em gastos mensais
- Regra dos 4% (25x despesas anuais)

### Split de Despesas
- **Divisão de Contas** — Rachar despesas
- **Múltiplas Pessoas** — Até 10 participantes
- **Pesos Diferentes** — Divisão proporcional
- **Histórico** — Splits anteriores

### Cofre Digital
- **Armazenamento Seguro**:
  - Senhas bancárias
  - Chaves PIX
  - Dados de cartões
  - Documentos (CPF, RG, CNH)
- **Criptografia** — AES-256
- **Busca** — Encontrar itens rapidamente
- **Categorias** — Organização por tipo

### Watchlists
- **Monitoramento de Preços**:
  - Produtos desejados
  - Ações e investimentos
  - Moedas e criptomoedas
- **Alertas** — Notificação de variação
- **Histórico** — Evolução de preços

### Hábitos Financeiros
- **Metas de Comportamento**:
  - Não gastar em categoria X
  - Poupar Y por semana
  - Investir Z por mês
- **Tracking** — Acompanhamento diário
- **Streaks** — Sequência de dias cumprindo
- **Conquistas** — Gamificação

---

## 🗂️ Estrutura

```
tools/
├── README.md
├── index.tsx              ← Página principal (futuro)
└── hooks/
    ├── useVault.ts        ← Cofre
    ├── useWatchlists.ts   ← Watchlists
    └── useHabits.ts       ← Hábitos
```

---

## 🔗 Dependências

- `transactions` — Hábitos monitoram transações
- `accounts` — Cofre pode armazenar dados de contas

---

## 📊 Dados

### Tabelas
- `vault_items` — Itens do cofre
- `watchlists` — Itens monitorados
- `habits` — Hábitos financeiros
- `habit_logs` — Registro diário de hábitos

---

## 🎨 Visual

- **Tabs** — Uma tab por ferramenta
- **Calculadoras** — Formulários com resultado instantâneo
- **Cofre** — Lista com busca e categorias
- **Watchlists** — Cards com gráficos de preço
- **Hábitos** — Calendar heatmap de progresso
