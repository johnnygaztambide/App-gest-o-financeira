# 🛡️ Admin — Painel Administrativo

Área restrita para administradores da plataforma.

---

## 📋 Funcionalidades

### Dashboard Admin
- **Métricas Gerais**:
  - Total de usuários
  - Usuários ativos (últimos 30 dias)
  - Transações registradas
  - Volume financeiro
- **Gráficos**:
  - Crescimento de usuários
  - Atividade diária
  - Features mais usadas

### Gestão de Usuários
- **Lista de Usuários** — Todos os cadastrados
- **Detalhes** — Perfil, atividade, estatísticas
- **Ações**:
  - Promover/remover admin
  - Suspender conta
  - Resetar senha
  - Ver logs de atividade

### Métricas
- **Performance** — Tempo de resposta, erros
- **Uso** — Features mais acessadas
- **Retenção** — Taxa de retorno de usuários
- **Conversão** — Funil de onboarding

### Auditoria
- **Logs de Sistema** — Todas as ações importantes
- **Logs de Usuário** — Atividades por usuário
- **Logs de Erro** — Erros e exceções
- **Filtros** — Por tipo, usuário, período
- **Exportação** — CSV para análise

---

## 🗂️ Estrutura

```
admin/
├── README.md
├── index.tsx              ← Placeholder
└── hooks/
    ├── useAdminStats.ts   ← Estatísticas gerais
    ├── useAdminUsers.ts   ← Gestão de usuários
    └── useAdminAuditLogs.ts ← Logs de auditoria
```

---

## 🔗 Dependências

- `useIsAdmin` — Verificação de permissão
- `AdminGuard` — Proteção de rotas

---

## 📊 Dados

### Tabelas
- `profiles` — Dados dos usuários
- `audit_logs` — Logs de auditoria
- `system_metrics` — Métricas do sistema

### RPC Functions
- `get_admin_stats` — Estatísticas gerais
- `get_user_activity` — Atividade de usuário específico

---

## 🔒 Segurança

- **RLS** — Apenas admins têm acesso
- **Auditoria** — Todas as ações são logadas
- **Permissões** — Granulares por função

---

## 🎨 Visual

- **Layout Próprio** — Diferente do app principal
- **Sidebar Admin** — Menu específico
- **Tabelas** — Dados tabulares com paginação
- **Charts** — Gráficos de métricas
