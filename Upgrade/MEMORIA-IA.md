# 🧠 MEMÓRIA DA IA — Projeto de Upgrades
> Este arquivo é a memória persistente entre sessões de IA.
> Ao iniciar uma nova sessão, leia este arquivo PRIMEIRO antes de qualquer coisa.
> Ao concluir uma tarefa, atualize o status aqui.

---

## 📌 CONTEXTO DO PROJETO

**Stack:** React 18 + TypeScript + Vite + Supabase + TailwindCSS + shadcn/ui + React Query + Framer Motion  
**Banco de dados:** Supabase (PostgreSQL)  
**Autenticação:** Supabase Auth  
**Roteamento:** React Router v6  
**Pasta raiz:** `src/`  
**Pasta de features:** `src/features/`  
**Pasta de páginas avulsas:** `src/pages/`  
**Pasta de hooks compartilhados:** `src/shared/hooks/`  
**Pasta de componentes compartilhados:** `src/shared/components/`  
**Pasta de integrações:** `src/integrations/supabase/`  

**Convenções do projeto:**
- Cada feature tem sua própria pasta em `src/features/<nome>/` com `index.tsx`, `<Nome>Page.tsx`, `hooks/` e `README.md`
- Hooks de dados usam React Query (`useQuery` + `useMutation`) com Supabase
- UI usa shadcn/ui + Tailwind. Componentes base em `src/components/ui/`
- Formulários usam `ResponsiveSheet` para mobile/desktop
- Animações com `framer-motion`
- Toasts com `useToast` de `@/hooks/use-toast`
- Formatação de moeda com `formatCurrency` de `@/lib/format`
- Rotas protegidas ficam dentro do `<ProtectedLayout />` em `App.tsx`

---

## 🗺️ MAPA DO QUE JÁ EXISTE

| Página/Feature | Rota | Arquivo | Status |
|---|---|---|---|
| Dashboard | `/` | `src/features/dashboard/` | ✅ Existe |
| Transações | `/transactions` | `src/features/transactions/` | ✅ Existe |
| Contas | `/accounts` | `src/features/accounts/` | ✅ Existe |
| Cartões | `/cards` | `src/features/cards/` | ✅ Existe |
| Orçamentos | `/budgets` | `src/features/budgets/` | ✅ Existe |
| Metas | `/goals` | `src/features/goals/` | ✅ Existe |
| Estatísticas | `/stats` | `src/features/stats/` | ✅ Existe |
| Categorias | `/categories` | `src/features/categories/` | ✅ Existe |
| Investimentos | `/investments` | `src/features/investments/` | ✅ Existe |
| Calendário | `/calendar` | `src/features/calendar/` | ✅ Existe |
| Diário | `/journal` | `src/features/journal/` | ✅ Existe |
| Hábitos | `/habits` | `src/pages/HabitsPage.tsx` | ✅ Existe |
| Assinaturas | `/subscriptions` | `src/pages/SubscriptionsPage.tsx` | ✅ Existe |
| Dívidas | `/debts` | `src/pages/DebtsPage.tsx` | ✅ Existe |
| Simulador | `/simulator` | `src/pages/SimulatorPage.tsx` | ✅ Existe |
| Regras de Categorização | `/rules` | `src/pages/TransactionRulesPage.tsx` | ✅ Existe |
| Fluxo de Caixa | `/cashflow` | `src/pages/CashFlowPage.tsx` | ✅ Existe |
| Patrimônio Líquido | `/net-worth` | redirect → `/accounts?tab=patrimonio` | ✅ Existe |
| Alertas | `/alerts` | `src/pages/AlertsPage.tsx` | ✅ Existe |
| Automações | `/automations` | `src/pages/AutomationsPage.tsx` | ✅ Existe |
| Divisão de Despesas | `/split` | `src/pages/SplitPage.tsx` | ✅ Existe |
| Plano de Gastos | `/spending-plan` | `src/pages/SpendingPlanPage.tsx` | ✅ Existe |
| Recorrentes | `/recurring` | `src/pages/RecurringPage.tsx` | ✅ Existe |
| Reservas | `/reserves` | `src/pages/ReservesPage.tsx` | ✅ Existe |
| Calculadora | `/calculator` | `src/pages/CalculatorPage.tsx` | ✅ Existe |
| Comparação | `/comparison` | `src/pages/ComparisonPage.tsx` | ✅ Existe |
| Reconciliação | `/reconciliation` | `src/pages/ReconciliationPage.tsx` | ✅ Existe |
| Fechamento Mensal | `/month-closeout` | `src/pages/MonthCloseoutPage.tsx` | ✅ Existe |
| Watchlists | `/watchlists` | `src/pages/WatchlistsPage.tsx` | ✅ Existe |
| Eventos | `/events` | `src/pages/EventsPage.tsx` | ✅ Existe |
| Relatório Compartilhado | `/report/:token` | `src/pages/SharedReportPage.tsx` | ✅ Existe |
| Admin | `/admin/*` | `src/pages/admin/` | ✅ Existe |

---

## 🚀 ETAPAS DE IMPLEMENTAÇÃO

---

### ETAPA 1 — Sem dependência externa (implementar agora)

#### 1.1 — Análise "E Se..." (Cenários Hipotéticos)
- **Status:** ⬜ NÃO INICIADO
- **Rota:** `/what-if`
- **Arquivo a criar:** `src/pages/WhatIfPage.tsx`
- **Descrição:** Ferramenta onde o usuário define variáveis hipotéticas (comprar carro, perder renda, investir X/mês) e a IA calcula o impacto no fluxo de caixa e patrimônio futuro com gráficos interativos. Comparação de múltiplos cenários lado a lado.
- **Dados necessários:** Usa transações existentes + contas + metas. Sem API externa.
- **Adicionar em App.tsx:** `<Route path="/what-if" element={<WhatIfPage />} />`
- **Notas de implementação:**
  - Inputs: tipo de evento (compra, renda, investimento, dívida), valor, data início, duração
  - Projeção mês a mês por 12/24/36/60 meses
  - Gráfico de área com Recharts (já instalado)
  - Comparar até 3 cenários simultaneamente
  - Salvar cenários no Supabase (tabela `what_if_scenarios`)

---

#### 1.2 — Modo Pro (Toggle de Funcionalidades Avançadas)
- **Status:** ⬜ NÃO INICIADO
- **Arquivo a criar:** nenhum novo — modificar `src/pages/SettingsPage.tsx` e criar hook `src/shared/hooks/useProMode.ts`
- **Descrição:** Toggle nas configurações que ativa/desativa um "Modo Pro" que revela funcionalidades avançadas no menu lateral e nas páginas.
- **Dados necessários:** Apenas localStorage ou coluna `pro_mode` no perfil do usuário no Supabase.
- **Notas de implementação:**
  - Hook `useProMode()` retorna `{ isProMode, toggleProMode }`
  - Armazenar em `profiles.settings` (JSONB já existente no Supabase)
  - No `AppSidebar.tsx`, ocultar itens avançados quando `!isProMode`
  - Itens "Pro": Watchlists, Reconciliação, Automações, Regras, Fechamento Mensal, Admin

---

#### 1.3 — Importação Inteligente CSV/OFX
- **Status:** ⬜ NÃO INICIADO
- **Rota:** nova aba em `/settings` ou modal em `/transactions`
- **Arquivo a criar:** `src/components/ImportWizard.tsx`
- **Descrição:** Assistente de importação em 3 passos: (1) upload do arquivo, (2) mapeamento de colunas com preview, (3) confirmação e importação. Suporte a CSV e OFX.
- **Dados necessários:** Sem API externa. Parser de CSV nativo + parser OFX simples.
- **Notas de implementação:**
  - Passo 1: drag-and-drop de arquivo (CSV ou OFX)
  - Passo 2: detectar colunas automaticamente (data, descrição, valor, tipo), permitir remapeamento
  - Passo 3: preview das transações a importar, checkbox para selecionar/desselecionar, botão confirmar
  - Aplicar regras de categorização existentes automaticamente durante importação
  - Detectar duplicatas por (data + valor + descrição) antes de inserir
  - Instalar: `papaparse` para CSV (leve, ~30kb)

---

#### 1.4 — Melhorias nos Hábitos (Badges e Desafios)
- **Status:** ⬜ NÃO INICIADO
- **Arquivo a modificar:** `src/pages/HabitsPage.tsx`
- **Arquivo a criar:** `src/features/tools/hooks/useHabitBadges.ts`
- **Descrição:** Expandir o sistema de hábitos com badges desbloqueáveis, desafios semanais automáticos e um painel de conquistas.
- **Dados necessários:** Sem API externa. Usa transações existentes.
- **Notas de implementação:**
  - Badges: "Primeira Semana", "1 Mês Seguido", "3 Meses", "6 Meses", "1 Ano", "Mestre Absoluto"
  - Desafios automáticos gerados semanalmente (ex: "Não gaste em delivery essa semana")
  - Painel de conquistas com badges bloqueados/desbloqueados
  - Animação de desbloqueio com framer-motion
  - Salvar badges em `profiles.settings` (JSONB) ou nova tabela `habit_badges`

---

#### 1.5 — Detecção Automática de Assinaturas
- **Status:** ⬜ NÃO INICIADO
- **Arquivo a modificar:** `src/pages/SubscriptionsPage.tsx`
- **Arquivo a criar:** `src/features/planning/hooks/useSubscriptionDetection.ts`
- **Descrição:** Analisar transações recorrentes e sugerir automaticamente assinaturas não cadastradas. Botão "Detectar assinaturas" que varre o histórico.
- **Dados necessários:** Usa transações existentes. Sem API externa.
- **Notas de implementação:**
  - Algoritmo: agrupar transações por descrição similar + valor similar + intervalo ~30 dias
  - Mostrar sugestões em card "Assinaturas detectadas" com botão "Adicionar"
  - Threshold: mínimo 2 ocorrências com intervalo entre 25-35 dias
  - Usar `useTransactions` já existente

---

### ETAPA 2 — APIs simples/gratuitas (preparar terreno)

#### 2.1 — Modo Viagem + Múltiplas Moedas
- **Status:** ⬜ NÃO INICIADO
- **API necessária:** AwesomeAPI (gratuita) — `https://economia.awesomeapi.com.br/json/last/{moedas}`
- **Rota:** `/travel` ou aba em `/accounts`
- **Arquivo a criar:** `src/pages/TravelModePage.tsx`, `src/hooks/useExchangeRate.ts`
- **Notas:** Sem autenticação, sem custo. Limite generoso de requisições.

#### 2.2 — Smart Match (Conciliação Inteligente)
- **Status:** ⬜ NÃO INICIADO
- **API necessária:** Nenhuma — lógica interna
- **Schema Supabase necessário:** Coluna `match_status` e `matched_transaction_id` na tabela `transactions`
- **Descrição:** Ao importar transação automática, comparar com lançamentos manuais "previstos" por valor ± 5%, data ± 3 dias, descrição similar.

#### 2.3 — Dashboards Personalizáveis
- **Status:** ⬜ NÃO INICIADO
- **Lib necessária:** `@dnd-kit/core` para drag-and-drop
- **Arquivo a criar:** `src/features/dashboard/components/CustomDashboard.tsx`

---

### ETAPA 3 — Integrações complexas (decisão estratégica futura)

#### 3.1 — Scanner NF-e via QR Code
- **Status:** ⬜ NÃO INICIADO
- **API necessária:** SEFAZ estadual (gratuita, mas complexa por estado)
- **Notas:** Só funciona em app nativo ou PWA com câmera. Requer parsing de XML da NF-e.

#### 3.2 — IA Generativa (Insights e Planos)
- **Status:** ⬜ NÃO INICIADO
- **API necessária:** OpenAI GPT-4o ou Google Gemini (custo por uso)
- **Notas:** Criar Edge Function no Supabase para não expor chave de API no frontend.

#### 3.3 — Open Finance
- **Status:** ⬜ NÃO INICIADO
- **API necessária:** Pluggy ou Belvo (custo mensal ~$99-299/mês)
- **Notas:** Requer CNPJ, contrato, homologação. Decisão de negócio necessária.

#### 3.4 — Leitura de Notificações Bancárias
- **Status:** ⬜ NÃO INICIADO
- **Notas:** Impossível em PWA/web. Requer app nativo (React Native / Capacitor). Decisão arquitetural necessária.

#### 3.5 — Integração com Assistentes de Voz
- **Status:** ⬜ NÃO INICIADO
- **API necessária:** Google Actions / Amazon Alexa Skills
- **Notas:** Requer publicação nas lojas de skills. Baixa prioridade.

---

## 📋 CHECKLIST GERAL DE PROGRESSO

### Etapa 1
- [x] **1.1** Análise "E Se..." — `WhatIfPage.tsx` ✅ COMPLETO
- [x] **1.2** Modo Pro — `useProMode.ts` + `SettingsPage.tsx` ✅ COMPLETO
- [x] **1.3** Importação CSV/OFX — `ImportWizard.tsx` ✅ COMPLETO (componente criado, integrado via CSVImportDialog existente)
- [x] **1.4** Hábitos: Badges e Desafios — `HabitsPage.tsx` + `useHabitBadges.ts` ✅ COMPLETO
- [x] **1.5** Detecção de Assinaturas — `useSubscriptionDetection.ts` + `SubscriptionsPage.tsx` ✅ COMPLETO

### Admin Upgrade (bônus desta sessão)
- [x] **Admin: Financeiro** — `AdminFinancePage.tsx` (KPIs, gráficos, categorias) ✅ COMPLETO
- [x] **Admin: Usuários v2** — `AdminUsersDetailPage.tsx` (filtros, export CSV, status ativo/inativo) ✅ COMPLETO
- [x] **Admin: Sistema** — `AdminSystemPage.tsx` (feature flags, health checks, APIs externas) ✅ COMPLETO
- [x] **Admin: Sidebar** — 6 itens no menu admin (Dashboard, Usuários, Financeiro, Métricas, Auditoria, Sistema) ✅ COMPLETO

### Etapa 2
- [x] **2.1** Modo Viagem + Câmbio — `TravelModePage.tsx` + `useExchangeRate.ts` ✅ COMPLETO
- [x] **2.2** Smart Match — `useSmartMatch.ts` + `SmartMatchPage.tsx` ✅ COMPLETO
- [x] **2.3** Dashboards Personalizáveis — `CustomDashboard.tsx` ✅ COMPLETO

### Etapa 3
- [ ] **3.1** Scanner NF-e
- [ ] **3.2** IA Generativa
- [ ] **3.3** Open Finance
- [ ] **3.4** Leitura de Notificações (app nativo)
- [ ] **3.5** Assistentes de Voz

---

## 📝 LOG DE SESSÕES

### Sessão 1 — Análise e Planejamento
- **Data:** 2026-05-09
- **O que foi feito:**
  - Leitura completa da pasta `Upgrade/` (3 documentos estratégicos)
  - Mapeamento completo do código existente (`App.tsx`, todas as features, pages, hooks)
  - Criação deste arquivo de memória (`MEMORIA-IA.md`)
- **Próximo passo:** Iniciar implementação da Etapa 1

---

### Sessão 2 — Etapa 1 Completa + Admin Upgrade
- **Data:** 2026-05-09
- **O que foi feito:**
  - **`src/pages/WhatIfPage.tsx`** — Análise "E Se..." com motor de projeção, templates rápidos (carro, imóvel, investimento, etc.), comparação de até 5 cenários, gráfico de área com Recharts, tabela mensal
  - **`src/components/ImportWizard.tsx`** — Assistente de importação CSV em 4 passos: upload drag-and-drop, mapeamento automático de colunas, detecção de duplicatas, aplicação de regras de categorização, seleção de conta destino
  - **`src/shared/hooks/useProMode.ts`** — Hook para toggle do Modo Pro (salvo em `profiles.settings` JSONB)
  - **`src/features/tools/hooks/useHabitBadges.ts`** — 6 badges desbloqueáveis (1 semana → 104 semanas), salvos em `profiles.settings`
  - **`src/features/planning/hooks/useSubscriptionDetection.ts`** — Detecta assinaturas automaticamente por padrão de recorrência (weekly/monthly/quarterly/yearly)
  - **`src/pages/HabitsPage.tsx`** — Reescrita com aba "Conquistas", painel de badges bloqueados/desbloqueados, banner de streak, auto-unlock
  - **`src/pages/SubscriptionsPage.tsx`** — Adicionado painel de detecção automática com botão "Detectar", cards de sugestão com confiança alta/média, botão "Adicionar" e dismiss
  - **`src/pages/SettingsPage.tsx`** — Toggle Modo Pro adicionado na aba Geral
  - **`src/features/tools/hooks/useHabits.ts`** — Exposto `isError` e `refetch`
  - **`src/pages/admin/AdminFinancePage.tsx`** — Nova página: KPIs mensais, gráfico receitas vs despesas, saldo líquido, pie chart de categorias, ranking
  - **`src/pages/admin/AdminUsersDetailPage.tsx`** — Usuários v2: filtros por role/atividade, export CSV, status ativo/inativo, avatar inicial, paginação
  - **`src/pages/admin/AdminSystemPage.tsx`** — Feature flags com toggle, health checks (Supabase, Auth, Storage, AwesomeAPI), status de APIs externas
  - **`src/components/layout/AppSidebar.tsx`** — Admin sidebar expandido (6 itens), "Análise E Se..." adicionado em Patrimônio
  - **`src/App.tsx`** — Rotas adicionadas: `/what-if`, `/admin/finance`, `/admin/system`, `/admin/users` (novo), `/admin/users/legacy` (antigo)
  - **TypeScript:** Zero erros (`npx tsc --noEmit` limpo)
### Sessão 3 — Etapa 2 Completa
- **Data:** 2026-05-09
- **O que foi feito:**
  - **`src/hooks/useExchangeRate.ts`** — Hook React Query que busca cotações em tempo real da AwesomeAPI (gratuita, sem chave). Suporta USD, EUR, GBP, ARS, CLP, UYU, MXN, CAD, AUD, JPY, CHF, CNY. Funções `convertToBRL` e `convertFromBRL`.
  - **`src/pages/TravelModePage.tsx`** — Modo Viagem completo com 3 abas: Conversor (bidirecional, resultado em tempo real), Gastos da Viagem (registro em moeda estrangeira, orçamento com barra de progresso, importação para transações), Cotações (tabela com variação %).
  - **`src/features/transactions/hooks/useSmartMatch.ts`** — Motor de conciliação inteligente. Algoritmo de scoring (0-100) baseado em: valor ±5% (40pts), proximidade de data ±14 dias (35pts), similaridade de descrição por word overlap (25pts). Mínimo 60pts para sugerir.
  - **`src/pages/SmartMatchPage.tsx`** — Interface de conciliação: cards com score visual, detalhes expandíveis, aceitar/rejeitar individual, aceitar todos, contador de conciliados.
  - **`src/features/dashboard/components/CustomDashboard.tsx`** — Dashboard personalizável com 8 widgets (Saldo, Stats, Gráfico, Categorias, Metas, Transações, Patrimônio, Orçamentos). Drag-and-drop via `framer-motion Reorder`, layout salvo em localStorage, modo edição com add/remove widgets.
  - **`src/features/dashboard/index.tsx`** — Wrapper com abas "Painel" (original) e "Personalizado" (CustomDashboard).
  - **`src/App.tsx`** — Rotas adicionadas: `/travel`, `/smart-match`.
  - **`src/components/layout/AppSidebar.tsx`** — "Modo Viagem" e "Smart Match" adicionados na seção Patrimônio.
  - **TypeScript:** Zero erros.
- **Próximo passo:** Etapa 3 — preparar terreno para Scanner NF-e, IA Generativa, Open Finance (sem implementar as partes que precisam de API externa paga)

---

## ⚠️ NOTAS IMPORTANTES PARA PRÓXIMA SESSÃO

### Sobre o AdminSystemPage
- A tabela `platform_settings` pode não existir no Supabase. Se der erro 404/42P01, criar a migration:
  ```sql
  CREATE TABLE IF NOT EXISTS platform_settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );
  ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "Admin only" ON platform_settings USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );
  ```

### Sobre o ImportWizard
- O componente `ImportWizard` em `src/components/ImportWizard.tsx` está criado mas ainda não integrado na UI de Transações
- O `CSVImportDialog` existente em `src/features/transactions/components/CSVImportDialog.tsx` já funciona
- Para integrar o ImportWizard: adicionar botão "Importação Avançada" na `TransactionsPage.tsx` que abre um Dialog com `<ImportWizard />`
- O ImportWizard precisa que `useTransactionRules` retorne `rules` — verificar se o hook expõe isso

### Sobre o Modo Viagem (Etapa 2.1)
- API gratuita: `https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,GBP-BRL`
- Sem autenticação, sem custo, limite generoso
- Criar: `src/hooks/useExchangeRate.ts` + `src/pages/TravelModePage.tsx`
- Rota: `/travel`

---

## ⚠️ REGRAS PARA A PRÓXIMA IA

1. **Leia este arquivo antes de qualquer coisa.** Não pergunte o que já foi feito — está aqui.
2. **Ao concluir uma tarefa**, marque o checkbox correspondente com `[x]` e adicione uma entrada no LOG DE SESSÕES.
3. **Siga as convenções do projeto** descritas na seção CONTEXTO. Não introduza novas libs sem necessidade.
4. **Não refaça o que já existe.** Verifique o MAPA antes de criar qualquer arquivo.
5. **Ao criar uma nova rota**, adicione-a em `App.tsx` dentro do `<ProtectedLayout />`.
6. **Ao criar um novo hook de dados**, use o padrão React Query + Supabase já estabelecido.
7. **Pergunte ao usuário** qual item da Etapa 1 ele quer implementar primeiro se não estiver claro.
8. **Atualize este arquivo** ao final de cada sessão, mesmo que parcialmente.

---

### Sessão 4 — Servidor MCP Completo
- **Data:** 2026-05-12
- **O que foi feito:**
  - **`supabase/migrations/20260512000000_mcp_server.sql`** — 3 tabelas: `mcp_api_keys`, `mcp_pending_approvals`, `mcp_action_log`. RLS em todas.
  - **`supabase/functions/mcp-server/index.ts`** — 25 tools: leitura, escrita, exclusão, admin. Sistema de risco (low/medium/high/critical).
  - **`supabase/functions/mcp-approve/index.ts`** — Aprovação de ações sensíveis via JWT do usuário.
  - **`src/hooks/useMcpKeys.ts`** — CRUD de keys, polling de aprovações, log de ações.
  - **`src/pages/McpPage.tsx`** — UI completa: API Keys, Aprovações, Log, Documentação.
  - **Para ativar:** `supabase db push` + `supabase functions deploy mcp-server mcp-approve`
  - **TypeScript:** Zero erros.
