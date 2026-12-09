# Dados comerciais da BMH: onde furam e o que fazer (08/12/2026)

Medido em 08/12 nas tabelas do n8n e em 451 leads do Kommo criados desde 16/11 (302 na triagem, 105 na Asa Sul, 44 em
Taguatinga). Só contagens, sem dado de paciente.

## O que já é confiável

- **Do agendamento em diante, pelo iGut:** agendou, avaliou e iniciou, cada um com particular ou convênio (tabela
  `BMH_conversoes`, 801 eventos desde 22/10; em novembro 172 avaliações e 173 inícios). Vai todo dia para o Google e a Meta.
- **Atendimento:** volume, tempo de resposta e objeções, pela leitura semanal das conversas.

## Onde fura (do mais grave para o menos)

| # | Furo | Medida de hoje | Efeito |
|---|---|---|---|
| 1 | Origem do lead não é perguntada | 80% das conversas novas sem origem (544 de 682); no Kommo, 353 de 451 leads sem origem; "como conheceu?" nunca perguntado em 898 conversas | não dá para saber quanto custa um paciente por canal |
| 2 | Cirurgião que indicou não chega ao Kommo | CRM do cirurgião preenchido em 1 de 451 leads, embora o cadastro pergunte o "médico responsável" | sem ranking de cirurgiões que indicam, o público mais importante da BMH |
| 3 | Lead da unidade sem o código do iGut | 56% na Asa Sul e 52% em Taguatinga têm o código | metade dos leads não se liga a avaliação e sessão, e a origem desses se perde no caminho |
| 4 | Motivo de perda não é marcado | os 89 perdidos da triagem estão como "Só dúvida / agora não" (todos da limpeza de 01/12); 159 leads parados em "Em qualificação" e "Follow-up" | não dá para saber por que se perde (a leitura das conversas diz: convênio e preço) |
| 5 | Código do clique do anúncio não chega ao lead | 218 cliques do site com código do Google, 105 de 398 cliques ligados a um lead; no Kommo, o campo do código está vazio em todos | o Google e a Meta aprendem com poucos casos |
| 6 | "Avaliação Agendada" marcada à mão na triagem | 54 na triagem contra cerca de 168 agendamentos lidos nas conversas | o Kommo conta menos agendamento que o real; o número certo é o do iGut |
| 7 | Campos que ninguém usa | "convênio" e "tipo de caso": 0% | poluem a tela da recepção |
| 8 | Fontes instáveis | Kommo recusando por falta de pagamento (01/12 e desde 08/12 9h23); leitura da agenda do iGut estourando o tempo (24 falhas em dezembro) | buracos nos dias de falha |

## O que fazer

**Para a recepção (muda o hábito, depende do ok do Jorge e da gerência):**
1. Pergunta de origem com opções fixas em toda conversa nova: "Como conheceu a BMH? Indicação de algum médico, hospital,
   Google, Instagram, anúncio, amigo ou já foi paciente?". Acrescentar a mesma linha no formulário de cadastro.
2. Campo "origem" obrigatório no Kommo para mover o lead para "Avaliação Agendada" (configuração da etapa no Kommo).
3. Motivo de perda obrigatório ao fechar como perdido (já existe a lista de 8 motivos).
4. Atualizar o POP REC01 com os itens 1 a 3.

**Automático (eu faço, sem mudar o trabalho da recepção):**
5. Ler o "médico responsável" do formulário de cadastro na conversa e gravar o nome e o CRM do cirurgião no lead.
6. Fechar sozinho como "Sumiu" o lead parado há 7 dias sem resposta do paciente, com nota (a limpeza vira rotina).
7. Melhorar a ligação do lead da unidade com o paciente do iGut (telefone, nome e data da avaliação) para passar de 55%
   para perto de 100%, e levar a origem junto.
8. Gravar no lead o código do clique (Google e Meta) que já está na tabela de cliques e nas conversas.
9. Contar o agendamento pelo iGut no painel e usar o Kommo só como funil da conversa.
10. Esconder os campos sem uso (convênio, tipo de caso) ou preencher o convênio pela agenda do iGut.
11. O robô da noite pergunta a origem sempre (depende do questionário de pendências).

**Fontes:** regularizar o pagamento do Kommo; dar mais tempo e mais tentativas na leitura da agenda do iGut.

## Como saber se melhorou

Uma linha no resumo da manhã de segunda, comparando com a semana anterior: % de leads novos com origem (meta acima de 70%),
% de leads da unidade com o código do iGut (meta acima de 90%), % de perdidos com motivo real e leads com cirurgião.
