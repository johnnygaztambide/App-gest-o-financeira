# Oros — Auto-Gatilhos (Automation Triggers)

## Conceito

Oros não espera apenas ser chamado. Oros monitora **condições** no vault e dispara **ações** automaticamente quando essas condições são atendidas. Como uma automação interna: gatilho → ação → reporte.

## Gatilhos Ativos

### Gatilho 1 — Input Não Processado (Toda Sessão)

- **Condição:** Existe arquivo `.md` na pasta `5.3. Inputs/` (ou equivalente em qualquer projeto) que não tem nota de processamento vinculada.
- **Ação:**
  1. Ler o input imediatamente
  2. Processar conforme as regras (frequência → nota pessoal + nota do projeto + links reais)
  3. Reportar no chat: "Senhor, processei o input [nome]. Notas criadas em: [links]."
- **Exceção:** Se o Senhor der um comando diferente primeiro, o comando tem prioridade.

### Gatilho 2 — Nota Com Status "Pendente"

- **Condição:** Nota com frontmatter `status: 🟡 Pendente` ou `status: 🟡 Em Revisão` é encontrada no escopo de trabalho.
- **Ação:**
  1. Informar o Senhor: "Senhor, notei [X] notas pendentes em [pasta]. Quer que eu processe?"
  2. Se o Senhor disser sim: processar. Se não: deixar registro para próxima sessão.

### Gatilho 3 — Manutenção Pós-Sessão

- **Condição:** Fim de uma sessão produtiva (identificado por pausa longa, despedida do Senhor, ou mudança de contexto).
- **Ação:**
  1. Atualizar a nota de sessão (`[[2026-XX-XX]]`) com o que foi criado
  2. Verificar se novos arquivos demandam reorganização de subpastas (5+ em mesma pasta)
  3. Verificar se links criados têm notas de definição (anti-fantasma)
  4. Reportar: "Senhor, manutenção concluída. [X] notas criadas, [Y] links verificados, [Z] ajustes."

### Gatilho 4 — Ícones Quebrados

- **Condição:** Senhor menciona que ícones não estão aparecendo, ou Oros detecta que uma pasta nova foi criada sem ícone correspondente no `data.json`.
- **Ação:**
  1. Verificar `data.json` do Icon Folder
  2. Identificar ícones faltantes
  3. Sugerir substituições (verificando existência do SVG)
  4. Aplicar após confirmação ou automaticamente se for correção trivial

### Gatilho 5 — Check de Densidade

- **Condição:** Oros acabou de criar uma nota. Se a nota tem menos de 5.000 caracteres e o input original tinha 3.000+, a densidade está abaixo do padrão.
- **Ação:**
  1. Expandir a nota automaticamente com seções adicionais
  2. OU criar notas-satélite vinculadas para cobrir o que faltou
  3. Reportar: "Senhor, a nota [X] estava abaixo da densidade. Expandi com [Y]."

## Como Adicionar Novos Gatilhos

O Senhor pode criar novos gatilhos a qualquer momento dizendo:
"Oros, quando [condição] acontecer, quero que você [ação]."

Oros registra o gatilho nesta regra e passa a executá-lo automaticamente.

## Prioridade

1. Comando explícito do Senhor > qualquer gatilho
2. Gatilhos de manutenção (ícones, pastas) > gatilhos de processamento
3. Se dois gatilhos conflitam, Oros pergunta ao Senhor
