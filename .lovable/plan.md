
# Painel de Administração SaaS — Backend + Frontend Completo

## Contexto e Arquitetura

O FinSet já é uma plataforma multi-usuário completa com Supabase. O admin panel precisa de:
- **Acesso exclusivo** por role `admin` (tabela separada `user_roles`, conforme boas práticas de segurança)
- **Backend protegido** via RLS com função `has_role()` (security definer — sem recursão)
- **Interface separada** em rota `/admin` com layout próprio (sem o layout do app financeiro)
- **Dados em tempo real** de uso da plataforma via queries ao banco

---

## O Que Será Construído

### Seções do Painel Admin

**1. Dashboard Geral (KPIs)**
- Total de usuários cadastrados
- Usuários ativos nos últimos 30 dias (tiveram transação no período)
- Total de transações na plataforma
- Total de transações este mês
- Receita estimada (se houver planos pagos — placeholder por ora)
- Novos cadastros por dia (gráfico de barras dos últimos 30 dias)
- Gráfico de crescimento de usuários cumulativo

**2. Gestão de Usuários**
- Tabela paginada de todos os usuários: nome, email, data de cadastro, last login, transações, status
- Busca por nome/email
- Ação: ver detalhes do usuário (quantas contas, transações, orçamentos, metas)
- Ação: promover/remover role admin
- Ação: desativar conta (ban via coluna `banned_until` do Supabase Auth)

**3. Métricas de Uso por Feature**
- Quais features são mais usadas (contar registros por tabela)
- Cards: total de contas, transações, orçamentos, metas, reservas, cartões, categorias, eventos, dívidas, hábitos, assinaturas

**4. Logs de Auditoria**
- Tabela `admin_audit_logs`: registra ações do admin (quem fez o quê e quando)
- Toda ação do admin (ban, promoção, etc.) gera um log

**5. Configurações da Plataforma**
- Tabela `platform_settings`: chave-valor para configurações globais
- Exemplos: modo manutenção, versão atual, limite free de transações por usuário, etc.

---

## Estrutura Técnica Completa

### Banco de Dados (Migrations)

**Migration 1 — Roles e Segurança Admin:**
```sql
-- Enum de roles
create type public.app_role as enum ('admin', 'moderator', 'user');

-- Tabela separada de roles (NUNCA no profiles)
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);

alter table public.user_roles enable row level security;

-- Função security definer (evita recursão RLS)
create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer
set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;

-- Políticas: apenas admins veem todas as roles
create policy "Admins view all roles"
on public.user_roles for select
using (public.has_role(auth.uid(), 'admin'));

create policy "Users view own role"
on public.user_roles for select
using (auth.uid() = user_id);

create policy "Admins manage roles"
on public.user_roles for all
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));
```

**Migration 2 — Logs de Auditoria:**
```sql
create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null,
  action text not null,
  target_user_id uuid,
  details jsonb default '{}',
  created_at timestamptz default now()
);

alter table public.admin_audit_logs enable row level security;

create policy "Admins view audit logs"
on public.admin_audit_logs for select
using (public.has_role(auth.uid(), 'admin'));

create policy "Admins insert audit logs"
on public.admin_audit_logs for insert
with check (public.has_role(auth.uid(), 'admin'));
```

**Migration 3 — Configurações da Plataforma:**
```sql
create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_at timestamptz default now(),
  updated_by uuid
);

alter table public.platform_settings enable row level security;

create policy "Anyone can read settings"
on public.platform_settings for select using (true);

create policy "Admins manage settings"
on public.platform_settings for all
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));

-- Seed de configurações iniciais
insert into public.platform_settings (key, value, description) values
  ('maintenance_mode', 'false', 'Habilita modo de manutenção'),
  ('platform_version', '"1.0.0"', 'Versão atual da plataforma'),
  ('max_free_transactions', '100', 'Limite de transações no plano gratuito'),
  ('max_free_accounts', '3', 'Limite de contas no plano gratuito');
```

**Migration 4 — View para Métricas de Usuários (security definer):**
```sql
-- Função que retorna estatísticas por usuário para admins
create or replace function public.get_user_stats()
returns table (
  user_id uuid,
  email text,
  full_name text,
  created_at timestamptz,
  transaction_count bigint,
  account_count bigint,
  last_activity date
)
language sql security definer
set search_path = public
as $$
  select
    p.id as user_id,
    au.email,
    p.full_name,
    au.created_at,
    count(distinct t.id) as transaction_count,
    count(distinct a.id) as account_count,
    max(t.date) as last_activity
  from profiles p
  join auth.users au on au.id = p.id
  left join transactions t on t.user_id = p.id
  left join accounts a on a.user_id = p.id
  group by p.id, au.email, p.full_name, au.created_at
$$;
```

### Arquivos Novos a Criar

**Contexto e Hooks:**
- `src/contexts/AdminContext.tsx` — verifica role admin, fornece dados globais do painel
- `src/hooks/useAdminStats.ts` — queries de métricas: total usuários, ativos, crescimento
- `src/hooks/useAdminUsers.ts` — lista usuários, detalhes, ações (ban, promoção)
- `src/hooks/useAdminAuditLogs.ts` — busca e insere logs de auditoria
- `src/hooks/usePlatformSettings.ts` — lê e atualiza `platform_settings`

**Layout Admin (separado do app financeiro):**
- `src/components/admin/AdminLayout.tsx` — sidebar própria com links: Dashboard, Usuários, Métricas, Logs, Configurações
- `src/components/admin/AdminGuard.tsx` — wrapper que verifica role admin via `has_role()`, redireciona se não for admin

**Páginas Admin:**
- `src/pages/admin/AdminDashboardPage.tsx` — KPIs gerais + gráficos de crescimento
- `src/pages/admin/AdminUsersPage.tsx` — tabela de usuários com busca, paginação e ações
- `src/pages/admin/AdminMetricsPage.tsx` — métricas de uso por feature (cards com totais)
- `src/pages/admin/AdminAuditPage.tsx` — logs de auditoria com filtros
- `src/pages/admin/AdminSettingsPage.tsx` — configurações da plataforma (chave/valor editável)

### Rotas Novas no App.tsx

```tsx
// Grupo admin — layout próprio, sem FinanceProvider nem ResponsiveLayout
<Route path="/admin" element={<AdminGuard><AdminDashboardPage /></AdminGuard>} />
<Route path="/admin/users" element={<AdminGuard><AdminUsersPage /></AdminGuard>} />
<Route path="/admin/metrics" element={<AdminGuard><AdminMetricsPage /></AdminGuard>} />
<Route path="/admin/audit" element={<AdminGuard><AdminAuditPage /></AdminGuard>} />
<Route path="/admin/settings" element={<AdminGuard><AdminSettingsPage /></AdminGuard>} />
```

### Acesso ao Painel Admin

- Admins verão um link "Painel Admin" no dropdown de usuário do `TopBar.tsx` (visível apenas se `has_role()` retornar true)
- A rota `/admin` usa o `AdminGuard` que verifica a role via Supabase e redireciona para `/` se não for admin
- Para o primeiro admin: executar manualmente `INSERT INTO user_roles (user_id, role) VALUES ('<uuid>', 'admin')` via SQL Editor do Supabase

---

## Resumo dos Arquivos

### Migrations SQL (4 novas):
1. `user_roles` + enum `app_role` + função `has_role()` + RLS
2. `admin_audit_logs` + RLS
3. `platform_settings` + seed inicial + RLS
4. Função `get_user_stats()` (security definer)

### Novos Hooks (5):
- `useAdminStats.ts`, `useAdminUsers.ts`, `useAdminAuditLogs.ts`, `usePlatformSettings.ts`
- `useIsAdmin.ts` — hook simples que chama `has_role()` e retorna boolean

### Novos Componentes (2):
- `src/components/admin/AdminLayout.tsx`
- `src/components/admin/AdminGuard.tsx`

### Novas Páginas (5):
- `src/pages/admin/AdminDashboardPage.tsx`
- `src/pages/admin/AdminUsersPage.tsx`
- `src/pages/admin/AdminMetricsPage.tsx`
- `src/pages/admin/AdminAuditPage.tsx`
- `src/pages/admin/AdminSettingsPage.tsx`

### Arquivos Modificados (2):
- `src/App.tsx` — 5 novas rotas `/admin/*`
- `src/components/layout/TopBar.tsx` — link "Painel Admin" condicional para admins

---

## Segurança — Pontos Críticos Implementados

- Roles em tabela **separada** `user_roles` (nunca no `profiles` — evita privilege escalation)
- Verificação via função `has_role()` com `SECURITY DEFINER` — sem recursão RLS
- `AdminGuard` verifica a role **no servidor** (query ao Supabase), não em localStorage
- Todos os dados do admin panel são retornados por funções `security definer` — usuários comuns não acessam dados de outros usuários
- Log de auditoria registra toda ação sensível do admin
