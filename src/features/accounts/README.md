# 🏦 Accounts — Gestão de Contas

Gerenciamento de contas bancárias, saldos e reconciliação.

---

## 📋 Funcionalidades

### Listagem de Contas
- **Tipos de Conta**:
  - Conta Corrente
  - Poupança
  - Investimento
  - Dinheiro (carteira)
- **Informações Exibidas**:
  - Nome da conta
  - Instituição financeira
  - Saldo atual
  - Cor identificadora
  - Ícone personalizado

### Adicionar Conta
- Nome personalizado
- Tipo de conta
- Saldo inicial
- Instituição (opcional)
- Cor e ícone
- Incluir/excluir do saldo total

### Editar Conta
- Alterar nome, cor, ícone
- Ajustar saldo manualmente
- Arquivar conta (sem excluir)

### Transferências entre Contas
- Transferir valor entre contas
- Registro automático de transação
- Atualização de saldos em tempo real

### Reconciliação
- Comparar saldo registrado vs saldo real
- Identificar diferenças
- Ajustar saldo com justificativa
- Histórico de reconciliações

### Cofre (Vault)
- Armazenamento seguro de:
  - Senhas bancárias
  - Chaves PIX
  - Dados de cartões
  - Documentos importantes
- Criptografia end-to-end
- Busca e filtros

### Patrimônio Líquido
- Soma de todas as contas
- Gráfico de evolução mensal
- Comparação com meses anteriores
- Breakdown por tipo de conta

---

## 🗂️ Estrutura de Arquivos

```
accounts/
├── README.md                      ← Este arquivo
├── index.tsx                      ← Página principal (tabs: Contas/Cofre/Patrimônio)
├── components/
│   ├── AccountCard.tsx            ← Card de conta (futuro)
│   ├── TransferDialog.tsx         ← Dialog de transferência (futuro)
│   ├── ReconciliationPanel.tsx    ← Painel de reconciliação (futuro)
│   └── VaultItem.tsx              ← Item do cofre (futuro)
└── hooks/
    ├── useAccounts.ts             ← CRUD de contas
    ├── useReconciliation.ts       ← Reconciliação
    ├── useVault.ts                ← Cofre (re-export)
    └── useNetWorth.ts             ← Patrimônio líquido (re-export)
```

---

## 🔗 Dependências

### Features
- `transactions` — Transações afetam saldo das contas
- `cards` — Cartões vinculados a contas

### Shared
- `IconPicker` — Seletor de ícones
- `ConfirmDeleteDialog` — Confirmação de exclusão
- `MonthSelector` — Seletor de mês (patrimônio)

### Contextos
- `AuthContext` — Usuário logado

---

## 📊 Dados Manipulados

### Tabelas (Supabase)
- `accounts` — Contas bancárias
  - `id`, `user_id`, `name`, `type`, `balance`
  - `institution`, `color`, `icon`
  - `include_in_total`, `archived`
  - `created_at`, `updated_at`

- `vault_items` — Itens do cofre
  - `id`, `user_id`, `category`, `title`
  - `encrypted_data`, `tags`
  - `created_at`, `updated_at`

- `reconciliations` — Histórico de reconciliações
  - `id`, `user_id`, `account_id`, `date`
  - `expected_balance`, `actual_balance`, `difference`
  - `notes`, `created_at`

### RPC Functions
- `get_net_worth_history` — Evolução do patrimônio

---

## 🎨 Componentes Visuais

### Aba Contas
- **Cards de Conta** — Grid responsivo
- **Saldo Total** — Destaque no topo
- **Botões de Ação** — Adicionar, Transferir

### Aba Cofre
- **Lista de Itens** — Agrupados por categoria
- **Busca** — Filtro por título/tags
- **Categorias**: Senhas, PIX, Cartões, Documentos

### Aba Patrimônio
- **Gráfico de Linha** — Evolução mensal
- **Cards de Resumo** — Total, variação, breakdown
- **Seletor de Período** — Últimos 6/12/24 meses

---

## 🔄 Atualizações

### Automáticas
- Saldo atualizado ao adicionar transação
- Invalidação de cache ao transferir
- Recálculo de patrimônio ao mudar mês

### Manuais
- Reconciliação manual
- Ajuste de saldo

---

## 🚀 Performance

- **Cache** — Contas em cache por 5 minutos
- **Optimistic Updates** — Saldo atualiza instantaneamente
- **Lazy Loading** — Tabs carregadas sob demanda

---

## 🔒 Segurança

### Contas
- **RLS** — Usuário só vê suas contas
- **Validação** — Saldo não pode ser negativo (exceto conta corrente)

### Cofre
- **Criptografia** — AES-256 end-to-end
- **Chave do Usuário** — Derivada da senha
- **Zero Knowledge** — Servidor não tem acesso aos dados

---

## 🧪 Testes

- `useAccounts.test.tsx` — Testes do hook de contas
- Cobertura: CRUD, transferências, cálculos

---

## 📝 Notas Técnicas

- Saldo calculado em tempo real baseado em transações
- Suporta múltiplas moedas (futuro)
- Integração com Open Banking (futuro)
- Backup automático do cofre
