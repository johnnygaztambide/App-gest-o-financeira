# Shared — Código Compartilhado

Esta pasta contém código usado por múltiplas features da plataforma.

## Estrutura

```
shared/
├── bridges/              # Interligações entre features
├── components/           # Componentes UI reutilizáveis
├── hooks/                # Hooks compartilhados
└── lib/                  # Utilitários e helpers
```

## Conteúdo

### `bridges/`
Gerencia interligações entre features. Exemplo:
- Transação afeta Conta e Orçamento
- Meta usa dados de Transações
- Dashboard agrega dados de múltiplas features

**Regra**: Features não se importam diretamente. Usam bridges para comunicação.

### `components/`
Componentes UI usados em múltiplas features:
- `MonthSelector` — Seletor de mês
- `IconPicker` — Seletor de ícones
- `EmptyState` — Estado vazio
- `ConfirmDeleteDialog` — Diálogo de confirmação
- `TagInput` — Input de tags
- `DateRangeFilter` — Filtro de período

### `hooks/`
Hooks compartilhados:
- `useProfile` — Dados do perfil do usuário
- `useCategories` — Categorias de transações
- `useDebounce` — Debounce de valores
- `useOnlineStatus` — Status de conexão
- `useSmartAlerts` — Sistema de alertas

### `lib/`
Utilitários e helpers (já existente em `src/lib/`):
- `format.ts` — Formatação de valores
- `utils.ts` — Utilitários gerais
- `query-client.ts` — Configuração React Query

## Princípios

1. **Reutilização** — Se usado por 2+ features, vai para `shared/`
2. **Sem lógica de negócio** — Apenas código genérico e reutilizável
3. **Documentação** — Componentes e hooks devem ser bem documentados
4. **Testes** — Código compartilhado deve ter cobertura de testes
