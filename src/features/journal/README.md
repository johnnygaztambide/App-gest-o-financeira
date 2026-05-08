# 📖 Journal — Diário Financeiro

Registro de reflexões, decisões e aprendizados financeiros.

---

## 📋 Funcionalidades

- **Entradas Diárias** — Texto livre sobre finanças
- **Humor Financeiro** — Como se sente sobre suas finanças
- **Tags** — Categorizar entradas (decisão, aprendizado, erro, conquista)
- **Busca** — Encontrar entradas antigas
- **Filtros** — Por humor, tag, período
- **Estatísticas** — Evolução do humor ao longo do tempo
- **Privacidade** — Apenas o usuário tem acesso

---

## 🗂️ Estrutura

```
journal/
├── README.md
├── index.tsx              ← Página principal
└── hooks/
    └── useJournal.ts      ← CRUD de entradas
```

---

## 🔗 Dependências

- Nenhuma (feature independente)

---

## 📊 Dados

### Tabelas
- `journal_entries` — Entradas do diário

### Campos
- `date` — Data da entrada
- `content` — Texto da reflexão
- `mood` — Humor (ótimo, bom, neutro, ruim, péssimo)
- `tags` — Array de tags

---

## 🎨 Visual

- **Timeline** — Entradas em ordem cronológica
- **Editor** — Markdown para formatação
- **Mood Tracker** — Gráfico de humor ao longo do tempo
- **Tag Cloud** — Nuvem de tags mais usadas
