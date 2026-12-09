# Robô da noite da BMH: estrutura (rascunho de 08/12/2026)

Atendente virtual no WhatsApp da recepção para o horário sem equipe, no mesmo desenho da Nexa (Kommo e n8n). Base:
`como-a-recepcao-atende.md` (3 semanas de conversas). Só a estrutura: o conteúdo das respostas entra módulo por módulo,
conforme o Jorge aprova.

## Decidido pelo Jorge (08/12/2026)

- Horário: das 19h às 7h, todos os dias.
- Atende lead novo (triagem) e paciente em tratamento (anota o pedido para a recepção).
- Preço e desconto à vista: aguardar para definir. Até lá o robô não fala de valor.

## 1. Entrada e saída

- Mensagem chega no WhatsApp oficial (Kommo) entre 19h e 7h: o Kommo avisa o n8n e o robô responde.
- **Sai da conversa** quando alguém da equipe escreve nela, quando o paciente pede para falar com uma pessoa ou às 7h.
- Às 7h a recepção recebe a fila da noite: uma tarefa por conversa no Kommo, as de pressa primeiro.
- Apresenta-se como assistente virtual da BMH; nunca finge ser pessoa.

## 2. Quem está escrevendo

| Tipo | Como reconhece | O que o robô faz |
|---|---|---|
| Lead novo | sem lead aberto na unidade e sem paciente no iGut | triagem (seção 3) |
| Paciente em tratamento | lead aberto na unidade ou paciente no iGut | anota o pedido (seção 4) |
| Outro (fornecedor, transporte, empresa, currículo) | assunto | "Recebido, a equipe responde a partir das 7h" |

## 3. Triagem do lead novo

1. **Responde primeiro o que foi perguntado**, pela base de respostas (seção 6). Não começa pedindo carteirinha.
2. **Coleta, uma pergunta por mensagem**, só o que ainda não foi dito:
   - motivo: vai operar, já operou, ferida que não cicatriza, outro;
   - data da cirurgia e previsão da alta (quem vai operar ou acabou de operar);
   - cirurgião que indicou (nome);
   - particular ou convênio; se convênio, qual plano e foto da carteirinha;
   - unidade preferida (Asa Sul ou Taguatinga) e melhor período;
   - como conheceu a BMH (opções fixas).
3. **Fecha** dizendo o próximo passo: "A recepção confirma o seu horário a partir das 7h."
4. **Grava no Kommo:** campos (origem, cirurgião, unidade, pagamento, plano), nota com o resumo, etiqueta "triado pelo
   robô" e tarefa para a recepção; "pressa" quando a alta ou a cirurgia é no dia seguinte.

## 4. Paciente em tratamento

- Remarcar, confirmar, nota fiscal, relatório: anota o pedido, responde "Anotado, a recepção retorna a partir das 7h" e
  cria a tarefa. **Não mexe na agenda.**

## 5. Travas: passa para pessoa e não responde

- Pergunta clínica (curativo, ferida por foto, sinusite, pontos, remédio, sintomas).
- Indicação fora da lista UHMS e CFM.
- Paciente que diz que passou mal: resposta de segurança definida pelo Jorge e aviso no Telegram.
- Reclamação, pedido de falar com pessoa, assunto que o robô não reconhece.
- Nunca pede dado de cartão, senha ou código de plano; nunca promete vaga, preço ou autorização.

## 6. Base de respostas (cada módulo só entra quando aprovado)

| Módulo | Situação |
|---|---|
| Unidades, endereço, estacionamento | dado do site; conferir |
| Avaliação sem custo e sem pedido médico | prática da equipe; aprovar |
| Como é a sessão (duração, roupa, acompanhante, comer antes) | aprovar texto |
| Convênios por unidade e prazos de autorização | Parte B do questionário |
| Autorização antes da cirurgia | texto proposto; aprovar |
| Telemedicina na avaliação | pendente |
| Câmara individual × coletiva | pendente (regra clínica do Jorge) |
| Preço, pacotes e desconto | aguardar definição |

## 7. Tom

Formal e cordial como a equipe ("a senhora", "por gentileza"), mensagens curtas, uma pergunta por vez, sem emoji, sem
repetir saudação. Respostas que funcionam e que travam: seção 3 de `como-a-recepcao-atende.md`.

## 8. Medição

Tabela própria no n8n, sem texto da conversa: dia, tipo, o que foi coletado, se passou para pessoa e por quê, e se agendou
depois (cruzando com o iGut). Linha semanal no resumo da manhã.

## 9. Fases

1. **Ensaio (1 a 2 semanas):** o robô escreve a resposta que daria numa nota interna do Kommo e não envia nada. A recepção
   e o Jorge leem de manhã e corrigem.
2. **Lead novo:** liga a triagem.
3. **Paciente em tratamento:** liga o registro de pedidos.

## Pré-requisitos

- Kommo com o pagamento em dia (desde 08/12 recusa a leitura de mensagens).
- Respostas da Parte B do questionário (convênios por unidade e prazos) e dos módulos pendentes.
- Dados confiáveis de origem e cirurgião (`saidas/dados-comerciais-confiaveis-20261208.md`), que o próprio robô ajuda a
  preencher.
