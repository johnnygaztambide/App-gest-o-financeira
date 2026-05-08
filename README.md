# 💰 Tyrion — Plataforma de Gestão Financeira Pessoal

Sistema completo de controle financeiro pessoal com dashboard, transações, orçamentos, metas, investimentos e muito mais.

---

## 📁 Estrutura do Projeto

```
tyrion/
├── src/
│   ├── features/              ← Funcionalidades por domínio
│   │   ├── dashboard/         📊 Painel principal
│   │   ├── transactions/      💸 Gestão de transações
│   │   ├── accounts/          🏦 Contas bancárias
│   │   ├── cards/             💳 Cartões de crédito
│   │   ├── budgets/           📊 Orçamentos
│   │   ├── goals/             🎯 Metas financeiras
│   │   ├── stats/             📈 Estatísticas
│   │   ├── calendar/          📅 Calendário
│   │   ├── investments/       📈 Investimentos
│   │   ├── planning/          📋 Planejamento
│   │   ├── tools/             🛠️ Ferramentas
│   │   ├── journal/           📖 Diário financeiro
│   │   └── admin/             🛡️ Administração
│   │
│   ├── shared/                ← Código compartilhado
│   │   ├── bridges/           🔗 Interligações entre features
│   │   ├── components/        🧩 Componentes reutilizáveis
│   │   ├── hooks/             🪝 Hooks compartilhados
│   │   └── lib/               📚 Utilitários
│   │
│   ├── components/
│   │   ├── layout/            🎨 Layout global (Sidebar, TopBar)
│   │   └── ui/                🎨 shadcn/ui components
│   │
│   ├── contexts/              🌐 Contextos globais
│   │   ├── AuthContext.tsx    🔐 Autenticação
│   │   └── FinanceContext.tsx 💰 Estado financeiro global
│   │
│   ├── integrations/          🔌 Integrações externas
│   │   └── supabase/          🗄️ Supabase (backend)
│   │
│   ├── App.tsx                🚀 Aplicação principal
│   └── main.tsx               🎯 Entry point
│
├── public/                    📦 Assets estáticos
├── scripts/                   🔧 Scripts utilitários
├── package.json               📦 Dependências
└── README.md                  📖 Este arquivo
```

---

## 🚀 Tecnologias

### Frontend
- **React 18** — UI library
- **TypeScript** — Type safety
- **Vite** — Build tool
- **TailwindCSS** — Styling
- **shadcn/ui** — Component library
- **Framer Motion** — Animations
- **Recharts** — Charts

### Backend
- **Supabase** — Backend as a Service
  - PostgreSQL database
  - Authentication
  - Real-time subscriptions
  - Row Level Security (RLS)
  - Storage

### State Management
- **React Query** — Server state
- **Context API** — Global state

### Routing
- **React Router v6** — Client-side routing

---

## 📋 Features

### Core
- ✅ **Dashboard** — Visão geral consolidada
- ✅ **Transações** — Receitas, despesas, transferências
- ✅ **Contas** — Gestão de contas bancárias
- ✅ **Cartões** — Cartões de crédito e faturas
- ✅ **Orçamentos** — Limites por categoria
- ✅ **Metas** — Objetivos financeiros

### Analytics
- ✅ **Estatísticas** — Relatórios detalhados
- ✅ **Calendário** — Visualização temporal
- ✅ **Comparações** — Análise de períodos

### Planning
- ✅ **Reservas** — Fundos de emergência
- ✅ **Dívidas** — Controle de financiamentos
- ✅ **Assinaturas** — Serviços recorrentes
- ✅ **Investimentos** — Carteira de investimentos

### Tools
- ✅ **Calculadora** — Simulações financeiras
- ✅ **Simulador FIRE** — Independência financeira
- ✅ **Split** — Divisão de despesas
- ✅ **Cofre** — Armazenamento seguro
- ✅ **Watchlists** — Monitoramento de preços
- ✅ **Hábitos** — Tracking de comportamento

### Other
- ✅ **Diário** — Reflexões financeiras
- ✅ **Admin** — Painel administrativo
- ✅ **Reconciliação** — Ajuste de saldos
- ✅ **Automações** — Regras automáticas
- ✅ **Alertas** — Notificações inteligentes

---

## 🎯 Princípios de Organização

### 1. Separação por Domínio
Cada feature tem sua própria pasta com:
- Página principal (`index.tsx`)
- Componentes específicos (`components/`)
- Hooks de dados (`hooks/`)
- Documentação (`README.md`)

### 2. Código Compartilhado
Componentes e hooks usados por múltiplas features ficam em `shared/`:
- `components/` — UI reutilizável
- `hooks/` — Lógica compartilhada
- `bridges/` — Interligações entre features
- `lib/` — Utilitários

### 3. Isolamento
Features não se importam diretamente. Comunicação via:
- Contextos globais (`AuthContext`, `FinanceContext`)
- Bridges em `shared/bridges/`
- Hooks compartilhados em `shared/hooks/`

### 4. Documentação
Cada feature tem README detalhado com:
- Funcionalidades
- Estrutura de arquivos
- Dependências
- Dados manipulados
- Componentes visuais

---

## 🛠️ Desenvolvimento

### Instalação
```bash
npm install
```

### Desenvolvimento
```bash
npm run dev
```

### Build
```bash
npm run build
```

### Preview
```bash
npm run preview
```

### Testes
```bash
npm run test
```

---

## 📚 Documentação

Cada feature tem documentação detalhada:
- `src/features/dashboard/README.md`
- `src/features/transactions/README.md`
- `src/features/accounts/README.md`
- ... e assim por diante

Documentação geral:
- `src/features/README.md` — Estrutura de features
- `src/shared/README.md` — Código compartilhado
- `REORGANIZACAO.md` — Histórico da reorganização

---

## 🔒 Segurança

- **RLS** — Row Level Security no Supabase
- **Autenticação** — JWT via Supabase Auth
- **Criptografia** — Dados sensíveis criptografados (cofre)
- **Validação** — Inputs validados no frontend e backend
- **Auditoria** — Logs de todas as ações importantes

---

## 🎨 Design System

- **Cores** — Verde sálvia (primary), tons de cinza
- **Tipografia** — Inter (UI), Geist (display)
- **Espaçamento** — Sistema de 4px
- **Border Radius** — 12px base (variável `--radius`)
- **Sombras** — Suaves e consistentes
- **Animações** — Framer Motion com easing suave

---

## 📱 Responsividade

- **Desktop** — Layout completo com sidebar
- **Tablet** — Layout adaptado
- **Mobile** — Bottom navigation, sheets, FABs

---

## 🚀 Performance

- **Lazy Loading** — Páginas carregadas sob demanda
- **Code Splitting** — Por feature
- **React Query** — Cache inteligente
- **Optimistic Updates** — UI instantânea
- **Prefetch** — Dados pré-carregados
- **Virtual Scrolling** — Listas grandes (futuro)

---

## 🧪 Testes

- **Unit Tests** — Hooks e utilitários
- **Component Tests** — Componentes isolados
- **Integration Tests** — Fluxos completos
- **E2E Tests** — Cenários de usuário (futuro)

---

## 📦 Deploy

- **Vercel** — Frontend (recomendado)
- **Supabase** — Backend (já configurado)
- **CI/CD** — GitHub Actions (futuro)

---

## 🤝 Contribuindo

1. Clone o repositório
2. Crie uma branch (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -m 'Add nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

---

## 📄 Licença

Proprietário — Todos os direitos reservados

---

## 👤 Autor

**J.Gaztambide**

---

## 🎉 Status

✅ **Produção** — Plataforma funcional e em uso
