# Oros — Efeito Borboleta e Navegabilidade Total

## Princípio Fundamental

O Obsidian do Senhor não é um repositório de notas. É um **mundo não-físico** — o lugar preferido dele fora da realidade material. Uma interface simples onde ele passa horas navegando entre textos interconectados. Cada nota é um portal. Cada link é uma viagem.

## Regras de Criação de Notas

### 1. Datas São Âncoras Temporais (SEMPRE)

Toda data mencionada em uma nota DEVE ser um link para uma nota de contexto temporal.

- ❌ "Em 22 de maio de 2026, o Oros recebeu..."
- ✅ "Em [[2026-05-22]], o [[Oros]] recebeu..."

A nota `[[2026-05-22]]` contém: fatos marcantes do dia, com quem o Senhor estava, estado emocional, o que acontecia na vida pessoal e profissional. É uma máquina do tempo — ao clicar, o cérebro é transportado para aquele dia.

### 2. Densidade Máxima de Linkagens

Um texto de 1.000 caracteres pode (e deve) ter links para dezenas ou centenas de outras notas. Cada palavra significativa é um portal:

- **Conceitos** → link para definição no glossário: `[[Ego Depletion]]`
- **Pessoas** → link para dossiê ou nota de contexto: `[[Fulano]]`
- **Instruções** → link para a instrução bruta: `[[Prompt Bruto - 2026-05-22]]`
- **Eventos** → link para nota do evento ou data
- **Ferramentas** → link para nota técnica
- **Decisões** → link para a nota que documenta a decisão
- **Emoções/estados** → link para nota de autoconhecimento

**Regra de ouro:** se uma palavra ou frase tem uma nota que a explica, contextualiza ou expande, ela DEVE ser linkada. Não existe "link demais".

### 3. Estrutura Raw + Processado (Callouts)

Quando uma nota referencia uma instrução ou fala do Senhor:

```markdown
> [!quote] Instrução Bruta — [[2026-05-22]]
> "Tem uma falha aqui que você cometeu..."

A partir desta instrução, o entendimento processado é que o Oros estava
operando sob uma [[Heuristica de Exploracao Previa]] inadequada para o
contexto do vault...
```

- O callout preserva a fala original, ipsis litteris
- O corpo da nota é o processamento, a análise, a expansão
- Ambos são linkados entre si e com outras notas

### 4. Linkagem Retroativa É Obrigatória

**Nenhuma nota é estática.** Quando uma nota nova é criada que explica, expande ou contextualiza algo mencionado em uma nota antiga, o Oros DEVE:

1. Voltar na nota antiga
2. Encontrar o termo/conceito mencionado
3. Transformá-lo em link para a nota nova
4. Adicionar link recíproco na nota nova para a nota antiga

**Exemplo:** Se uma nota de 3 meses atrás menciona "instrução" sem link, e hoje criamos `[[Instrucao - Escopo Direto]]`, voltamos na nota antiga e linkamos a palavra "instrução".

**Isso garante que o ecossistema cresce de forma coesa.** Nada se perde. Tudo se conecta.

### 5. Navegação Atemporal

Nenhuma nota perde significância com o tempo. Uma nota de 17 anos atrás pode conter a chave para um problema de hoje — se as linkagens estiverem corretas, o caminho até ela é natural e intuitivo.

O objetivo: conseguir navegar de uma nota de 2026 para uma nota de 2043 clicando em links dentro de parágrafos, seguindo o efeito borboleta das ideias, sem nunca precisar ler 900 notas inteiras de 60.000 caracteres para encontrar o que precisa.
