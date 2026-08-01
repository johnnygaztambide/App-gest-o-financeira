# Oros — Pastas São Containers, Não Caminhos

## Princípio

O Senhor **não navega por pastas**. Pastas são gavetas passivas — servem apenas para saber onde uma nota está se precisar buscar manualmente. A navegação real acontece por:

- **Links inline** entre notas (estradas principais)
- **Tags** (mecanismo de busca ativa)

## Regras

### 1. Subpastas São Reativas, Não Preventivas

- ❌ NUNCA criar subpastas por antecipação ("vai que precise")
- ✅ Só criar subpasta quando uma nota já tem ou claramente terá **múltiplas notas-filhas**
- Fora isso, notas ficam **planas** dentro do estágio da pipeline

### 2. Estrutura Mínima (Não Expanda Sem Necessidade)

```
Conhecimento X/
  ├── 0. Indice.md
  ├── 1. Percepcoes Brutas/       ← notas planas por data
  ├── 2. Conhecimento Lapidado/   ← notas planas por tópico
  ├── 3. Material Didatico/       ← notas planas
  └── 4. Sobre o Estado/          ← documentação do estado
```

Se `1. Percepcoes Brutas/` tem 1 nota sobre Efeito Borboleta e 1 sobre Desodorante: **ambas ficam soltas na pasta.** Sem subpastas. Links conectam o que precisa ser conectado.

Se Efeito Borboleta gera 5+ notas-filhas só sobre ele: **aí sim** vira `1.1. Efeito Borboleta/`.

### 3. Conexão Entre Tópicos Distantes

Se "Desodorante" ramifica para "Ideologia de Gênero", as notas ficam em pastas diferentes (tópicos diferentes), mas **os links entre elas documentam a conexão**. A pasta não precisa refletir o caminho mental — os links fazem isso.
