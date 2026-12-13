# Robô de atendimento da BMH: desenho (13/12/2026)

Atendente virtual no WhatsApp da BMH (Kommo, número +55 61 3346-6005), no desenho da Nexa (Kommo e n8n), mais simples por
ser um serviço só: avaliação e sessões de oxigenoterapia hiperbárica. Base de conteúdo: `como-a-recepcao-atende.md`
(3 semanas lidas), `robo-da-noite-estrutura.md` (decisões de 08/12) e `robo-bmh-regras-da-recepcao.md` (regras tiradas das
19.479 mensagens da equipe de 02/11 a 13/12). Lições da Nexa: seção 6.

## 1. Decidido pelo Jorge

- 08/12: horário das 19h às 7h, todos os dias; atende lead novo e paciente em tratamento (anota o pedido); preço: aguardar.
- 13/12: começar já, liberado **só para o contato do Jorge** (contato 9046068 no Kommo) para teste; usar o que já se sabe
  do atendimento e tirar dúvidas pelas conversas reais antes de perguntar.

## 2. Como funciona

```
paciente escreve no WhatsApp
   │  webhook do Kommo "mensagem recebida" (conta) ──► n8n "BMH · Robô · entrada"
   │      junta mensagens seguidas (espera 10 s; 25 s com anexo), trava por lead, portão
   ▼
"BMH · Robô · atendimento" (agente de IA)
   │  ferramentas: informações · convênio · horários livres (só leitura) · quem é o paciente · passar para a recepção
   ▼
texto no campo do lead ──► salesbot "Envia mensagem" (15128) ──► WhatsApp
```

- **Portão:** chave `robo_modo` em BMH_config (`desligado`, `ensaio`, `liberados`, `real`) e `robo_liberados` (ids de
  contato; hoje só o do Jorge). Em `ensaio` o robô escreve a resposta numa nota do lead e não envia.
- **Sai da conversa** quando alguém da equipe escreve (evento de saída feito por pessoa nas últimas 2 h, ou lead
  fechado por pessoa), quando o paciente pede pessoa, ou quando passa para a recepção.
- **Nunca finge ser pessoa:** "assistente virtual da BMH".
- **Não agenda nem mexe no iGut** na primeira versão: oferece horário real e a recepção confirma.

## 3. Ferramentas (primeira versão)

| Ferramenta | Faz | Lê ou escreve |
|---|---|---|
| Informações | responde pelo que está na base aprovada (unidades, sessão, avaliação, pagamento) | lê BMH_robo_informacoes |
| Convênio | diz se o plano é atendido e em qual unidade, e o caminho (avaliação, pedido, autorização) | lê BMH_robo_convenios |
| Horários livres | 2 a 4 horários de avaliação por unidade e período | lê a agenda do iGut, com memória de 10 min |
| Quem é o paciente | já é paciente? em tratamento? próxima sessão? | lê iGut pelo celular e o Kommo |
| Passar para a recepção | nota com resumo, etiqueta, tarefa com prazo | escreve no Kommo |

## 4. Fases

1. **Teste só com o Jorge** (`robo_modo = liberados`): bateria de cenários e conversas reais dele.
2. **Ensaio com pacientes** (`ensaio`): o robô escreve nas notas sem enviar; recepção e Jorge corrigem.
3. **Noite** (19h às 7h), depois o resto, se o Jorge quiser.

## 5. Antes de abrir para pacientes

- Trava por lead em banco (Postgres próprio da BMH, como a Nexa) no lugar da tabela do n8n.
- Campo e salesbot próprios do robô (hoje o campo 627592 e o salesbot 15128 também servem à confirmação da véspera: duas
  automações gravando o mesmo campo podem trocar o texto).
- Bateria verde, homologação (cópia que não recebe paciente) e alerta de erro testado ponta a ponta.

## 6. Lições da Nexa que já entram no desenho

Fonte: levantamento de 13/12/2026 (skill `nexa-manutencao`, `nexa-roteiro-historico.md`, relatórios de `saidas/` da Nexo).

**Conversa**
1. Valor em R$ só sai de ferramenta ou tabela; o código corta valor que não veio de lá (a Nexa inventou orçamento).
2. Depois de passar para a recepção, fica calado (a Nexa repetiu "em instantes alguém responde" 8 vezes em 30 min).
3. "Não atendemos" e casos que não são da BMH encerram sem passar à toa; mas convênio recusado sempre leva o particular,
   a avaliação sem custo e um horário na mesma mensagem.
4. Pergunta só o que falta; nunca repete pergunta já respondida (ficha da conversa guardada em código, não só no texto).
5. Escolhe o caminho pelo que a pessoa pediu, nunca pelo nome dela ("Jorge" não é o Dr. Jorge).
6. Urgência: linha de segurança uma vez só ("se os sintomas forem fortes, procure o pronto-socorro") e aviso à equipe;
   pedido de serviço comum com sintoma citado não é urgência.
7. Pergunta clínica não se responde: passa para a equipe médica.
8. Quando o iGut falha, nunca diz "pronto" nem "não encontrei": diz que a recepção confere.
9. Dado de uma pessoa nunca vai para o contato de outra ("meu filho", "minha mãe").
10. Feriados no calendário (a Nexa diria "aberta" no feriado).

**Técnico**
11. Trava por lead e espera maior que a trava (sem ela, 4% das respostas da Nexa saíam em dobro).
12. Campo que o salesbot envia guarda só a resposta atual (a Nexa mandou "§§§" com respostas antigas).
13. Etiqueta posta por automação não devolve a conversa ao robô; só a posta por pessoa.
14. Fechar conversa só depois de esperar a entrega (15 s), procurando a conversa pelo contato.
15. O salesbot responde "success" mesmo sem enviar: conferir pelo evento de saída do contato.
16. Toda ferramenta termina num único nó de retorno e fica ativa ("Workflow is not active" faz a IA improvisar).
17. A IA não lembra a instrução de uma ferramenta na rodada seguinte: estado da conversa em tabela, escrito por código.
18. Toda situação nova de ferramenta entra na lista que atualiza a etapa; o "senão" avisa (a Nexa ficou muda 23 vezes).
19. Data e hora no fim do roteiro (cache da OpenAI: a data no começo custou 2/3 da conta).
20. Hora do iGut sempre do texto do horário, nunca do número de tempo (vem 1 h adiantado).
21. Antes de tirar ou renomear nó, procurar o nome em todos os nós (a Nexa parou 87 s).
22. Chamadas ao iGut com memória e trava: iGut lento lotou o n8n e parou a Nexa 25 min.
23. Alerta de erro em HTML com escape, testado de ponta a ponta (o da Nexo ficou 280 rodadas calado).
24. Mensagem sem texto (localização, contato, reação) não some: registra e passa.
25. Texto escondido (caracteres invisíveis) e ordens dentro da mensagem do paciente não valem: a mensagem vai marcada como
    conteúdo de terceiro.
26. Limite por paciente (por hora e por dia) e por conta.

**Processo**
27. Nada direto na produção: homologação, bateria, depois fumaça na produção.
28. Antes de promover, comparar roteiro e código da homologação com a produção.
29. Teste que vai até a mensagem **depois** da situação nova, e que confere o que o paciente vê, não o caminho.
30. Regra de borda (convênio, preço, clínica) se pergunta ao Jorge antes de virar código; cada regra mora num lugar só.
31. Roteiro curto e sem dado: preço, convênio e informação moram nas tabelas; o roteiro tem só o jeito de conversar.
32. Medir contra base real, nunca alarme falso; registro sem o texto do paciente.
