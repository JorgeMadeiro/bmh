# Como a recepção da BMH atende

Leitura semanal das conversas do WhatsApp da recepção (tabela mascarada do n8n, só leitura), de 23/11/2026 a 11/01/2027.
Em janeiro este documento vira o roteiro do SDR (atendente de IA) da BMH, como foi com a Nexa na Nexo.
Sem nome, telefone, CPF, cirurgia, diagnóstico ou qualquer dado que identifique paciente ou funcionária.

**Base acumulada:** 4 semanas (16/11 a 13/12/2026), 1.247 conversas, 530 leads novos. A semana 4 foi lida em 17/12.
A captura começou em 17/11 por volta das 10h30: a segunda 16/11 e a manhã de 17/11 ficaram de fora da semana 1. Conversas
só com mensagens da equipe (o mesmo contato com outro identificador no Kommo) entram em "outro".
A classificação de cada conversa (tipo, desfecho, onde sumiu) é leitura de texto e tem julgamento; áudio, imagem e
documento não são lidos. "Sumiu" vale para a semana vista: alguns leads voltam depois.

---

## 1. Quem escreve

| Tipo de conversa | Sem. 1 | Sem. 2 | Sem. 3 | Sem. 4 | Total |
|---|---|---|---|---|---|
| Lead novo (quer saber ou agendar) | 127 | 134 | 133 | 136 | 530 |
| Lead que vinha da semana anterior | | 13 | 25 | 31 | 69 |
| Paciente em tratamento (remarcar, confirmar, autorização, nota fiscal, relatório) | 102 | 124 | 124 | 140 | 490 |
| Outro (interno, financeiro, fornecedor, transporte, empresa, currículo, engano) | 39 | 47 | 30 | 42 | 158 |

Desfecho dos 530 leads novos:
- **Agendaram avaliação ou sessão: 213** (40%; 50% na semana 1, 40% na 2, 38% na 3 e 33% na 4: a taxa cai há 3 semanas).
  Dos 69 leads que vinham da semana anterior, mais 37 agendaram.
- **Sumiram: 190.**
- Não fecharam (recusaram, foram para outra clínica, esperaram o plano): 53 nas semanas 2 a 4 (26 só na semana 4).
  Em andamento na semana 4: 18.

## 2. Perguntas e objeções dos pacientes, com a resposta que funciona

Frequência = em quantas conversas de lead novo o assunto apareceu (soma das semanas).

### Convênio e reembolso: 353 de 530 (67%), o assunto número um
- Exemplos: "Vocês atendem o plano X?"; foto da carteirinha com "aceitam?"; "A autorização é imediata?"; "Dá para fazer a
  primeira particular e pedir reembolso?"; "Durante a autorização vocês pedem caução?"; "O site diz que aceitam mais de 50
  convênios, mas o meu foi recusado".
- **Convênio não atendido é onde mais se perde:** 114 leads ouviram "não atendemos"; 19 agendaram. Na semana 4, dos 39:
  9 agendaram, 18 sumiram e 11 recusaram. "Infelizmente não atendemos" seguido só de "deseja agendar no particular?" não
  segura (2 de 3 sem resposta na semana 4); mandar pacote e parcelamento depois do "não" também não segura.
- O que funciona: "Atendemos sim" curto, o caminho do plano (avaliação, pedido no mesmo dia, tratamento depois da
  autorização) e logo uma data: "Deseja agendar a avaliação para quando?". Para quem tem pressa: "Temos pacientes que
  iniciam no particular até sair a autorização".
- **Plano aceito só numa unidade:** "Hoje só tenho em Taguatinga no particular; quando o plano autorizar, seguimos na Asa
  Sul" virou agendamento. Na semana 4 a outra unidade foi oferecida a 9 leads e 6 agendaram. Quem mora perto de uma
  unidade e ouve só "esse plano é na outra" some.
- Ainda há "atendemos" e "não atendemos" para o mesmo plano (na semana 4, SulAmérica ouviu "só na Asa Sul", "não
  atendemos" e "atendemos algumas redes"), um plano dado como suspenso e um texto do processo de um plano mandado a
  paciente de outro plano.

### Autorização antes da cirurgia: 62 leads (25 na semana 4)
- Exemplos: "Opero amanhã, o plano autoriza antes?"; "Posso deixar o pedido feito antes da avaliação para ganhar
  tempo?"; "Meu cirurgião só dá o pedido na consulta pré-operatória"; "A operadora disse que não impede".
- Virou caminho de agendamento quando a equipe diz o que acontece em vez de só "não": semana 3, 15 de 28 agendaram;
  semana 4, 14 de 29 (só 2 sumiram).
- O que funciona: "A autorização só sai depois da avaliação, que é feita depois da cirurgia. Qual a data da sua cirurgia?
  Já deixo a avaliação marcada para o dia seguinte."
- **Conduta ainda dividida (semana 4):** a recepção abriu pedido antes da cirurgia num plano e ele foi negado; a direção
  disse depois que só se pede após a cirurgia, com foto do local. Numa conversa, o grupo médico disse "só depois da
  cirurgia" e a recepção "no particular pode antes", e a paciente faltou.

### Horário e disponibilidade: 164 leads pedem "hoje", "amanhã" ou "saindo do hospital"
- Exemplos: "Tem vaga pra hoje?"; "Vou ter alta ao meio-dia, tem às 14h?"; "Quero começar no dia da alta, na individual".
- É o assunto que mais converte quando há vaga: 37 de 53 leads com pressa agendaram na semana 3 e 34 de 55 na semana 4.
- O que funciona: um horário concreto com pergunta de sim ou não ("Tenho hoje às 17h, deseja agendar?"), ou duas a
  quatro opções ("hoje às 10h, 12h, 14h e 16h, em qual?"). "Surgiu vaga amanhã 15h50, deseja?" traz resposta em minutos.
- A outra unidade, quando falta vaga, foi oferecida em 16 conversas de lead em 4 semanas.
- Uma resposta disse que é preciso marcar "uma semana antes", o que contradiz os encaixes para o dia seguinte.

### Sessão no mesmo dia da cirurgia ou da alta (expectativa criada fora da BMH): 40 leads
- O cirurgião ou o hospital diz que a primeira sessão é no mesmo dia. Pelo convênio não é possível.
- O que funciona: explicar a regra logo e oferecer a avaliação por vídeo ou a primeira sessão particular. Semana 3: nenhum
  dos 11 sumiu; semana 4: 10 de 16 agendaram e 1 sumiu.

### Preço e pagamento: 232 leads perguntaram o preço; 17 de parcelar, pix ou desconto na semana 4
- Exemplos: "Qual o valor da sessão particular?"; "Tem desconto?"; "Quanto ficam 3 sessões?"; "Me passaram um valor
  menor, aumentou?"; "Posso pagar parte hoje e o resto amanhã?"; "Se eu não aguentar as 10, pago só as que fizer?".
- Valores que a equipe usa, iguais em todas as atendentes e sem mudança em 4 semanas: sessão R$ 400; R$ 360 à vista, pix
  ou débito (10%, só para quem pede); 5 sessões R$ 1.700 (R$ 340 cada, 15%) e 10 sessões R$ 3.200 (R$ 320 cada, 20%), em
  até 10x sem juros; 3 sessões R$ 1.200 (sem desconto). Avaliação sem custo. Pacote só para 5 ou 10 e pago inteiro no dia;
  sessão cobrada inteira mesmo se a paciente sair antes. Câmara individual pelo mesmo preço. Boleto não.
- **Preço sozinho perde; preço com pacote e horário segura.** Somando as semanas 2 a 4: preço sozinho 19 de 83
  agendaram, com pacote 27 de 65. Semana 4: preço sozinho 3 de 29 agendaram e 20 sumiram; com pacote 7 de 16. Na semana
  3 a pressa compensou o preço seco; na semana 4 não.
- Quem pede 3, 4 ou 6 sessões ouve só o pacote de 5 ou só o avulso, e some ou recusa.
- **Objeção nova (semana 4): concorrente mais barato.** Leads citaram sessão a R$ 300 e pacote de 5 a R$ 1.500 em
  Brasília; 2 foram embora. A equipe não teve argumento além de "não cobrimos".
- "O pagamento é feito na clínica, no dia, depois da avaliação com o médico" tira a objeção de pagar antes.

### Pedido médico: 199 leads nas semanas 2 a 4
- Exemplos: "Ainda não tenho o pedido, o cirurgião vai fazer"; "Preciso de pedido ou a avaliação de vocês basta?".
- O que funciona: "A avaliação médica é sem custo e pode ser feita sem o pedido". Com o assunto, 46 de 76 agendaram na
  semana 3 e 37 de 73 na semana 4.
- Trava: "Possui algum encaminhamento médico? Se sim, poderia me encaminhar uma foto?" como primeira resposta a quem só
  perguntou "aceitam?" ou a quem já disse que tem indicação.

### Indicação do cirurgião ou do hospital: 56 leads contam sozinhos
- Exemplos: "O doutor indicou vocês"; voucher de cortesia de cirurgião parceiro; "a médica pediu uma sessão de cortesia".
  Equipes e clínicas de cirurgia parceiras agendam direto pelo WhatsApp e acompanham o paciente pela conversa (pedem
  relatório, avisam chegada). Consultórios de cirurgião às vezes respondem com a mensagem automática deles.

### Quantas sessões e frequência: 85
- O número vem do pedido médico (3, 5 ou 10). Dúvidas: "São seguidas?"; "Inclui fim de semana?"; "Posso fazer só aos
  fins de semana?". Resposta da equipe: diárias, todos os dias. Pedido fora do padrão foi levado ao médico, que ligou para
  a paciente (o caminho certo).

### Como é a sessão: 70
- Duração (1h30; a avaliação leva até 20 min), roupa, se pode comer antes, acompanhante, TV, protetor de ouvido, sem
  creme no corpo, sem acessórios nem eletrônicos.
- **Câmara individual × coletiva: 27 leads.** Depois de cirurgia no rosto a máscara da coletiva não fixa e a paciente
  precisa da individual; quem não consegue ficar deitado plano pergunta pela poltrona. A Asa Sul tem as duas; Taguatinga
  só a individual, pelo mesmo preço. A vaga na individual é escassa e no sábado vai só até 12h.
- O texto padrão do tratamento fala de cicatrização de feridas: um lead que perguntou por outra queixa leu e desistiu.

### Unidade, endereço e estacionamento: 166
- "Asa Sul ou Taguatinga?" tem resposta imediata. Localização e estacionamento vão no texto de confirmação. Houve quem
  perguntasse por "Asa Norte" e quem fosse marcado na unidade que não queria.

### Claustrofobia, medo e segurança: 10
- "Quero fazer uma ou duas para ver se aguento"; "Dá para conhecer a câmara antes?"; "Tem câmara maior?"; "Quem tem
  sinusite sente dor?". Uma dúvida de claustrofobia ficou sem resposta na semana 4.
- Esses casos vão para o médico.

### Outras
- Telemedicina na avaliação (28): quando oferecida, 9 de 10 agendaram na semana 3 e 7 de 8 na semana 4. O link é do iGut;
  na semana 4 um paciente não conseguiu entrar e esperou cerca de 45 min sem resposta.
- Nota fiscal, recibo e relatório para reembolso; relatório pedido por clínica parceira e por empresa intermediária, que
  cobrou datas erradas nos relatórios.
- Cirurgia marcada para semanas ou meses depois: quando agendar; avaliação marcada para janeiro.
- Filhos e cônjuges perguntando pelo paciente; empresas de transporte e de cuidado combinando horário; a recepção levou
  uma guia para assinar na casa da família.

## 3. Como a equipe responde

### Roteiro que a equipe já segue
1. Boas-vindas automática (versão do horário e versão "fora do horário").
2. Apresentação da atendente: "Olá, bom dia! Prazer, [nome], assistente da Brasília Medicina Hiperbárica... como posso te auxiliar hoje?".
3. "Possui algum encaminhamento médico? Se sim, poderia me encaminhar uma foto?"
4. "Seria particular ou convênio? Se for convênio, pode nos encaminhar a carteirinha?"
5. Texto pronto do processo do convênio.
6. "Deseja atendimento para qual de nossas unidades: Asa Sul ou Taguatinga?"
7. "Qual seria o melhor dia e período?"
8. "Tenho disponibilidade para avaliação no dia X às Y, posso agendar?"
9. Formulário de cadastro (nome completo, nascimento, CPF, e-mail, telefone, endereço, CEP, médico responsável e contato).
10. Confirmação: avaliação médica inicial, questionário de triagem, localização e estacionamento.

### Frases que levam a conversa adiante (e por quê)
- **Horário concreto com sim ou não:** "Tenho hoje às 13h30, deseja agendar?". Uma decisão só, fácil de aceitar. Na
  semana 4 foi o que mais agendou, inclusive logo depois da carteirinha ou do preço.
- **Pergunta fechada de escolha:** "Asa Sul ou Taguatinga?"; "13h20 ou 15h10?". Resposta em minutos.
- **Avaliação sem custo:** "Nossa avaliação médica é sem custo." Tira o medo de pagar e o lead marca, até quem achou caro.
- **Começar enquanto o plano não sai:** "Temos pacientes que iniciam no particular até sair a autorização"; "Pode fazer a
  primeira em Taguatinga hoje e seguir pelo plano na Asa Sul".
- **Avaliação por vídeo:** "Tenho disponibilidade hoje por telemedicina às 15h30, posso agendar?". Resolve quem acabou de
  operar, está acamado ou mora longe.
- **Preço com alternativa:** "Cada sessão R$ 400; 5 sessões por R$ 1.700 e 10 por R$ 3.200, em até 10x; à vista sai R$ 360."
- **Barreira removida:** "O pagamento é feito no dia, depois da avaliação"; "Se tiver dificuldade para andar, buscamos de
  cadeira de rodas"; "Consigo encaixar hoje às 13h: passa pela avaliação e, sem contraindicação, já inicia"; "Emitimos
  nota fiscal e relatório para o reembolso".
- **"Qual a data da cirurgia e a previsão da alta?"** para quem vai operar: leva a marcar a avaliação no dia seguinte.
- **Aviso proativo:** "A guia foi autorizada, deseja agendar para quando?"; "Surgiu vaga às 8h, deseja?". Resposta em minutos.
- **Formulário de cadastro numa mensagem só:** o paciente devolve tudo de uma vez em 3 a 20 minutos.

### Respostas que travam (a conversa morre depois)
- **"Infelizmente não atendemos."** sem particular, pacote, horário ou explicação; "Deseja agendar no particular?"
  sozinho também não segura.
- **"Cada sessão está no valor de R$ 400,00." sozinha** (cerca de 115 conversas em 4 semanas; 29 leads na semana 4, dos
  quais 20 sumiram), sem convite para agendar; pior logo depois de "não atendemos" ou quando o lead pediu um número de
  sessões. "Realizou cirurgia?" logo depois do preço, para lead de anúncio, também não trouxe resposta.
- **Texto padrão do processo do plano mandado sozinho**, sem pergunta no fim: o paciente não tem o que responder. Com
  "até 5 dias" para quem tem pressa, o lead some.
- **Saudação ou apresentação genérica enviada horas depois** para quem já fez a pergunta, ou como resposta ao "Preciso
  remarcar" (21 leads sumiram depois dela em 4 semanas).
- **Carteirinha ou pedido médico como primeira resposta**, antes de responder o que foi perguntado; pedir carteirinha a
  quem disse que não tem.
- **"Infelizmente não, só depois da cirurgia"** sem o porquê nem a data combinada.
- **"Para hoje não tenho mais"** sem oferecer amanhã nem a outra unidade; oferecer só a unidade longe de quem mora perto
  da outra.
- **"Irei verificar"**, "Assim que o Dr fizer enviarei" sem prazo nem retorno; pergunta de prazo, de câmara ou de
  reembolso deixada sem resposta.
- **"Não conseguimos desconto com menos de 5 sessões"** e "não cobrimos" o concorrente, sem outra saída.
- **Quase nenhuma retomada de lead que sumiu:** 1 na semana 3 e 2 na semana 4 (as 2 agendaram). A equipe retoma paciente
  em tratamento, não lead.

## 4. Tom da equipe
- Formal no tratamento ("a sra", "o sr", "por gentileza"), cordial e rápido na rotina; seco no preço e no convênio.
- Fechos curtos e informais: "Tá bom", "por nada"; figurinha para encerrar em dezenas de conversas.
- Quase sem emoji nas mensagens manuais (os emojis estão só na boas-vindas automática).
- Cada atendente assina em negrito na primeira linha. Até 4 atendentes na mesma conversa; a apresentação se repete a cada
  troca, até no meio da conversa e para paciente antigo; a saudação fixa diz "bom dia" também às 18h. A boas-vindas
  automática às vezes chega depois da resposta humana, repete a saudação e dispara de novo para paciente em tratamento.
  Na semana 4, o mesmo paciente recebeu orientações diferentes de duas atendentes sobre o horário do mesmo dia.
- Pacientes avaliam bem: NPS só com "ótima" e "boa", e elogio espontâneo ao atendimento pelo WhatsApp. Reclamação
  recorrente: não conseguir falar pelo telefone.

## 5. Tempo até a primeira resposta
Mensagem da equipe pelo Kommo conta; a boas-vindas automática e os recados do robô não contam. Resposta que só veio na
segunda seguinte também conta.

| Turno (horário de Brasília) | Lead novo: mediana sem. 1 | Sem. 2 | Sem. 3 | Sem. 4 | Respondidos em até 15 min (4 semanas) |
|---|---|---|---|---|---|
| Manhã (7h a 12h, dia útil) | 2 min | 5 min | 2 min | 3 min | 168 de 191 |
| Tarde (12h a 19h, dia útil) | 4 min | 2 min | 4 min | 2 min | 196 de 223 |
| Noite (19h a 7h, dia útil) | 10h39 | 11h00 | 9h41 | 8h55 | 0 de 52 |
| Fim de semana | 1 min | 2 min | 2 min | 5 min | 52 de 59 |
| **Semana** | **4 min** (média 77 min) | **3 min** (média 62 min) | **4 min** (média 88 min) | **4 min** (média 85 min) | **416 de 525** |

- Todas as conversas (lead, tratamento e outro): mediana de 5 min nas semanas 1 e 2, 7 min na semana 3 e 6 min na 4.
- Leads sem nenhuma resposta da equipe: 2 em 4 semanas (um mandou só um documento, outro apagou a mensagem). Leads com a
  última pergunta sem resposta: 6 na semana 3 e 14 na semana 4 (parte deles no fim do domingo). Conversas de tratamento
  sem resposta: o clique "Preciso remarcar" à noite ou no domingo fica para a manhã seguinte ou sem resposta.
- A média é puxada pela noite (lead da noite só recebe resposta perto das 7h) e por casos de 9 a 17 horas de espera; na
  semana 4 também por alguns leads do fim de semana (mediana 5 min, média 5 horas).

## 6. Origem
| Origem da conversa nova | Leads (4 semanas) | Agendaram |
|---|---|---|
| Frase pronta do site | 104 | cerca de 33 |
| Anúncio (clique no WhatsApp) | 23 | 0 |
| Frase pronta do Instagram | 19 | 5 |
| Sem origem ("bom dia", foto da carteirinha) | cerca de 384 | cerca de 175 |

- **A equipe não perguntou "como conheceu a BMH?" nenhuma vez** em 1.247 conversas. O formulário registra o médico
  responsável, mas não o canal. Sem origem ficam cerca de 3 em cada 4 leads; quando o lead conta sozinho, é indicação de
  cirurgião ou clínica, Instagram ou site.
- Leads do site: 12 de 25 sumiram na semana 3 (6 agendaram); na semana 4, 12 de 31 agendaram e 12 sumiram. Leads de
  anúncio: nenhum agendou em 4 semanas (5 na semana 4: 2 sumiram, 1 recusou, 2 em andamento); chegam com pergunta aberta e
  recebem a apresentação, o preço ou "não atendemos", e uma resposta a anúncio só veio no dia seguinte.

## 7. Onde o paciente some
Depois de qual mensagem da equipe os leads pararam de responder (leads novos e da semana anterior):

| Última resposta da equipe | Sem. 1 | Sem. 2 | Sem. 3 | Sem. 4 | Total |
|---|---|---|---|---|---|
| Preço ou formas de pagamento | 14 | 17 | 10 | 19 | 60 |
| Convênio: "não atendemos", carteirinha, explicação do plano, prazo longo ou "só depois da cirurgia" | 18 | 11 | 10 | 13 | 52 |
| Saudação ou apresentação genérica | 2 | 8 | 9 | 2 | 21 |
| Horário (sem vaga, unidade longe, "melhor dia e período?") | 6 | 3 | 7 | 4 | 20 |
| Explicação do tratamento (texto genérico) | 3 | 6 | 5 | 5 | 19 |
| Pedido médico | 1 | 3 | 5 | 3 | 12 |
| Cadastro ou outro | 0 | 3 | 4 | 4 | 11 |

## 8. Pendências para o Jorge decidir antes do roteiro do SDR
A equipe deu respostas diferentes para a mesma pergunta; o SDR precisa de uma resposta oficial:
- Prazo de autorização por plano. Ouviu-se "até 1 dia", "até 2 dias", "1 a 3 dias", "3 a 7", "3 a 10", "até 5 dias", "10
  dias úteis", "depende dos critérios da ANS" e, dito pelo plano, "até 21 dias úteis", às vezes para o mesmo plano. Na
  prática, a maioria saiu em 1 a 3 dias. Amil autoriza uma sessão por dia (guias de reserva).
- Quais planos são atendidos e em qual unidade. Bradesco e SulAmérica só na Asa Sul; Taguatinga também não atende Amil.
  Houve "atendemos" e "não atendemos" para o mesmo plano e um plano dado como suspenso. **O site fala em mais de 50
  convênios e um lead cobrou isso**: conferir a frase. Caução durante a autorização: a equipe disse que não faz.
- Desconto à vista de 10% (R$ 360): oferecer sempre ou só para quem pede? Vale no pacote pago no pix? Pacote para 3, 4 ou
  6 sessões? Pagar o pacote em dois dias?
- **Resposta ao concorrente mais barato** (R$ 300 a sessão, R$ 1.500 o pacote de 5): o que a BMH diz, sem falar mal de
  ninguém.
- Avaliação e pedido ao plano antes da cirurgia: qual é a explicação oficial. Na semana 4 a recepção abriu pedido antes da
  cirurgia e o plano negou, e recepção e grupo médico deram orientações diferentes à mesma paciente.
- Telemedicina na avaliação: sempre possível ou só presencial em alguns casos? O que fazer quando o link não abre.
- Prazos de estorno (5 ou 7 dias), validade da guia (30 dias), reavaliação depois de 30 dias sem sessão, cancelamento (já
  se ouviu 5 h e 12 h de antecedência, com cobrança e desconto do atraso), antecedência para marcar ("uma semana antes" ×
  encaixe no dia seguinte), autorização pedida uma sessão por vez em alguns planos: confirmar.
- O texto de confirmação diz que o tratamento "poderá ser iniciado no mesmo dia", o que não vale para convênio.
- Texto curto e aprovado sobre o que é a sessão no pós-operatório, câmara individual × coletiva e a regra da cirurgia no
  rosto (regra clínica: só com o respaldo do Jorge). O texto padrão atual fala só de cicatrização de feridas.
- **Orientação clínica dada pela recepção** (o SDR não pode fazer): remédio para ansiedade citado (semana 2); na semana 3,
  "pode sim" para curativo visto por foto, "não tem problema" para sinusite e para quem desmarcou por abertura de pontos,
  "venha bem alimentada", "normalmente iniciam um dia após a cirurgia", parâmetros de pressão escritos de forma estranha, e
  uma paciente que saiu da sessão passando mal recebeu só "volta na segunda?". Na semana 4: lavagem nasal para ouvido
  tampado, manobras de compensação, vacina "liberada pelo médico" passada pela recepção, "um dia sem sessão não
  prejudica", "pode ser feito com pontos" e "não há indicação para dor muscular". Qual é a resposta padrão e quando chamar
  o médico.
- **Indicação fora da lista aceita (UHMS e CFM)**, para conferir: na semana 3 foram agendados sem triagem, entre outros,
  implante capilar, fratura de pé, cirurgia de mão, cirurgia ortognática, "melhorar a respiração", lesão de couro cabeludo
  (o médico recusou por foto), dermatite e sessão "preventiva" antes de cirurgia; houve encaminhamento assinado por
  dentista. Na semana 4 voltaram o transplante capilar (2 leads) e a ortognática, e apareceram dor muscular, doença
  reumática nas articulações (a equipe respondeu só com preço e avaliação) e pós-operatório de cirurgia bariátrica. O que
  o SDR responde nesses casos.
- Pedidos clínicos específicos (duas sessões por dia, só fim de semana, aparelho implantado, alteração pulmonar,
  pós-operatório recente): passar para o médico?
- "Achei que era R$ 180" e "me passaram um valor menor": conferir se algum material ou anúncio mostra outro valor.
- **Robô de confirmação**, erros que se repetem há 3 semanas: confirmação duplicada (na semana 4, uma rajada em 08/12 por
  volta das 14h20 em 4 conversas e mais uns 5 casos); duas confirmações com horários diferentes no mesmo dia (ex.: 17h30
  e 14h10); horário diferente do combinado (ex.: 13h10 × 13h20); confirmação para quem já tinha cancelado ou pedido para
  remarcar; recado de chegada em dobro quando a paciente toca "Está ótima" e "Confirmo"; NPS disparado duas vezes. Vale
  revisar o fluxo. Na semana 4 houve uma conversa de teste do robô novo no Kommo; nenhum lead real foi atendido por robô.
- **Segurança, continua na semana 4:** senha do portal de um plano digitada duas vezes numa conversa interna (já houve
  senha em texto aberto na semana 3); a equipe pede e recebe pelo WhatsApp o código do cartão virtual ou o token do plano
  (vários casos, um deles digitado por médico); pacientes colaram CPF com senha de laboratório, CNH e link de documento
  com chave de acesso; agendas internas com nome e plano circulam no grupo. Trocar as senhas e definir por onde esses
  dados podem passar.

## 9. Melhorias já visíveis (para o roteiro)
1. Preço nunca sozinho: valor + pacote + avaliação sem custo + um horário para agendar; para quem pede 3, 4 ou 6 sessões,
   a conta exata. É a maior perda da semana 4 (20 de 29 sumiram depois do preço seco).
2. Convênio não atendido: na mesma mensagem, o particular com pacote, o pix, a avaliação sem custo e um horário; e, se o
   plano é aceito só na outra unidade, a primeira sessão particular na unidade perto e o resto pelo plano.
3. Quem vai operar: perguntar a data da cirurgia, deixar a avaliação marcada para o dia seguinte e oferecer a avaliação
   por vídeo.
4. Responder primeiro o que foi perguntado; apresentação, carteirinha e pedido médico vêm depois.
5. Perguntar a origem ("Como conheceu a BMH? Indicação de algum médico?") em toda conversa nova sem origem.
6. Retomar lead que sumiu em 24 h (as 2 retomadas da semana 4 agendaram) e registrar a data da cirurgia de quem vai
   operar para avisar perto dela.
7. Quando falta vaga, oferecer sempre a outra unidade e o dia seguinte.
8. Lead que chega à noite recebe resposta só perto das 7h: é o primeiro turno para o SDR cobrir.
9. Indicação fora da lista e pergunta clínica vão para o médico, nunca respondidas pela recepção.
10. Ter uma resposta pronta para "achei mais barato em outro lugar".

---

## Registro das semanas
- **Semana de 16/11 a 22/11:** 268 conversas (127 leads novos, 102 em tratamento, 39 outros; segunda e manhã de terça fora
  da captura). 64 leads agendaram, 44 sumiram. Primeira resposta a lead: mediana 4 min, média 77 min; à noite só às 7h30.
  Objeção mais comum: convênio (67% dos leads); convênio não atendido perdeu 14 de 15. Anúncio e Instagram: 12 leads,
  nenhum agendou. "Como conheceu?" nunca perguntado.
- **Semana de 23/11 a 29/11:** 318 conversas (134 leads novos, 13 leads da semana anterior, 124 em tratamento, 47 outros).
  53 leads novos agendaram (40%), 51 sumiram, 18 em andamento. Primeira resposta a lead: mediana 3 min, média 62 min; à
  noite mediana de 11 h. Objeção mais comum: convênio (65% dos leads); plano não atendido: 5 de 29 agendaram. Preço
  sozinho: 3 de 24 agendaram; com pacote: 13 de 26. Autorização antes da cirurgia virou objeção frequente. Anúncio e
  Instagram: 9 leads, 1 agendou. "Como conheceu?" nunca perguntado; nenhuma retomada de lead.
- **Semana de 30/11 a 06/12:** 312 conversas (133 leads novos, 25 leads da semana anterior, 124 em tratamento, 30 outros).
  51 leads novos agendaram (38%), 48 sumiram, 15 não fecharam, 19 em andamento; dos 25 que vinham de antes, 18 agendaram.
  Primeira resposta a lead: mediana 4 min, média 88 min; à noite mediana de 9h41. Objeção mais comum: convênio (71% dos
  leads); plano não atendido: 4 de 31 agendaram. Autorização antes da cirurgia: 15 de 28 agendaram (a equipe passou a
  explicar o caminho). Preço sozinho 13 de 30 e com pacote 7 de 23: o preço pesa menos que a pressa. Site: 12 de 25
  sumiram; anúncio: 5 leads, nenhum agendou. "Como conheceu?" nunca perguntado; 1 retomada de lead. Senha em texto aberto
  numa conversa interna.
- **Semana de 07/12 a 13/12 (lida em 17/12):** 349 conversas (136 leads novos, 31 leads da semana anterior, 140 em
  tratamento, 42 outros). 45 leads novos agendaram (33%, a menor taxa até aqui), 47 sumiram, 26 não fecharam, 18 em
  andamento; dos 31 que vinham de antes, 14 agendaram. Primeira resposta a lead: mediana 4 min, média 85 min; à noite
  mediana de 8h55. Objeção mais comum: convênio (64% dos leads); plano não atendido: 9 de 39 agendaram (a outra unidade
  ajudou: 6 de 9). Preço sozinho: 3 de 29 agendaram e 20 sumiram; com pacote: 7 de 16. Objeção nova: concorrente a R$ 300
  a sessão. Autorização antes da cirurgia: 14 de 29 agendaram. Site: 12 de 31 agendaram; anúncio: 5 leads, nenhum agendou.
  "Como conheceu?" nunca perguntado; 2 retomadas de lead, as 2 agendaram. Senha de portal de plano de novo numa conversa
  interna; robô de confirmação ainda duplica e erra horário.
