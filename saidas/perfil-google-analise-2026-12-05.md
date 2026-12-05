# Perfis do Google da BMH (Asa Sul e Taguatinga): o que as pessoas buscam e o que os perfis oferecem (05/12/2026)

Material interno, só leitura e proposta. **Nada foi mudado nos perfis.** Tudo em "Proposta" precisa do "pode" do Jorge.

**Fontes, lidas em 05/12/2026:**
- API do Perfil da Empresa com a autorização da própria BMH (`GOOGLE_ADS_REFRESH_TOKEN` do `.env` da BMH, com `business.manage`),
  conta `accounts/117754317451946679663`: Asa Sul `locations/15026912528968655315`, Taguatinga `locations/6381458115148112648`.
  Dados do perfil, versão que o Google mostra (`getGoogleUpdated`), atributos, postagens, avaliações (só nota e tema, nada de
  nome ou texto guardado), números de set a nov e as buscas que mostraram cada perfil de jun a nov/2026.
- Planejador de palavras-chave da BMH (`scripts/google-ads-palavras.js metricas`), média mensal dos últimos 12 meses, regiões
  "Brasília e DF" e Brasil.
- Já existia: `marketing/seo/auditoria-seo-geo-2026-10-15.md` (item A1 e plano, itens 1 a 3), `integracoes/perfil-google/README.md`,
  FAQ do site (`site/paginas/perguntas-frequentes.html`). Este arquivo não refaz o mapa de temas do site (outra tarefa).

Nas buscas do perfil, o Google mostra "menos de 15" para termo pequeno; aqui esses termos contam como 15.

## 1. Como os perfis estão hoje

| Item | Asa Sul | Taguatinga |
|---|---|---|
| Nome | Brasília Medicina Hiperbárica \| BMH Asa Sul | Brasília Medicina Hiperbárica \| BMH Taguatinga |
| Categoria principal | Médico hiperbarista | Médico hiperbarista |
| Categorias adicionais | Clínica especializada | **nenhuma** |
| Serviços | 4, **sem descrição**: Oxigenoterapia hiperbárica, Medicina hiperbárica, "Hiperbárica Brasília", "Hiperbárica" (os dois últimos são palavra solta) | **nenhum** |
| Descrição | 495 caracteres, a mesma nas duas, **a antiga**: só feridas, sem pós-operatório; nome errado da sociedade ("Sociedade Brasileira de Medicina"); "pioneira", "altamente capacitados", "ótima localização" | igual |
| Horário | todos os dias, 7h às 19h | igual |
| Horário de feriado | só 3 datas de 2025; nada para 24, 25 e 31/12 nem 01/01 | igual |
| Botão Agendar | **WhatsApp 61 98345-2021**, o número que não é o oficial (já trocado no Google Ads em out/2026), sem mensagem pronta | **não tem** |
| Outros atributos | acessibilidade, banheiro, "requer agendamento", Facebook, Instagram | só Instagram |
| Site | página da unidade com UTM | página da unidade com UTM |
| Endereço | SGAS 613, Complexo Médico Hospitalar | perfil "Torre D, Loja 2 3 e 4"; o FAQ do site diz "Lojas 2 a 5" |
| Perguntas e respostas | **não existem mais** (API 404; o Google encerrou o recurso) | igual |
| Postagens | **nenhuma, nunca** | **nenhuma, nunca** |
| Avaliações | 4,8 com 202 (188 de 5★, 4 de 1★) | 5,0 com 74 (71 de 5★, 3 de 4★) |
| Toques em ligar (set, out, nov) | 58, 56, 45 | **107, 58, 26** |
| Rotas (set, out, nov) | 117, 122, 124 | 70, 95, 53 |
| Exibições (set, out, nov) | 2.034, 2.176, 2.141 | **1.890, 1.402, 1.226** |

Desde a auditoria de 15/10, os itens 2 e 3 do plano (descrição, serviços de Taguatinga, serviços reais na Asa Sul) **não foram
feitos**: o perfil está igual. E **Taguatinga perdeu 35% das exibições e 75% dos toques em ligar entre setembro e novembro**
(novembro pode faltar uns dias, a API atrasa até 3). A causa não está nos dados lidos: a ver se é o Google Ads, a página da
unidade fora do índice (auditoria A2) ou concorrência nova no mapa.

**Tema das avaliações** (208 com texto, contagem por palavra, sem guardar texto): atendimento e recepção 171, médico e
profissional 93, cuidado e evolução do tratamento 88 (tema sensível: não usar em peça, sigilo), ambiente e estrutura 47,
câmara e oxigênio 31, pontualidade 15. Reclamação clara: 3.

## 2. O que as pessoas buscam e o que os perfis alcançam

### 2.1 Buscas que mostraram os perfis (jun a nov/2026)

| | Asa Sul | Taguatinga |
|---|---|---|
| Câmara hiperbárica e variações (câmara, camara, câmera, hiperbárica, oxigenoterapia) | ~6.800 | ~6.200 |
| Nome da BMH e siglas | ~1.040 | ~500 |
| Endereço | ~270 | |

Termos que puxam: "câmara hiperbárica" (1.926 Asa Sul, 1.727 Taguatinga), "hiperbarica" (1.388, 1.245), "hiperbárica" (526, 529),
"hiperbarica brasilia" (424, 343), "oxigenoterapia hiperbárica" (296, 256), "hiperbárica taguatinga" (225 só em Taguatinga),
"medicina hiperbárica" (206, 112). Aparecem com menos de 15: "câmara hiperbárica valor sessão", "hiperbarica que aceita bradesco",
"clínica hiperbárica que aceita convênio amil", "camara hiperbarica geap", "dut oxigenoterapia hiperbárica", "hiperbárica para
cicatrização", "hiperbarica aguas claras", "câmara hiperbárica ceilândia", "sessão de hiperbarica".

**Pós-operatório, feridas e mergulho quase não aparecem nas buscas do perfil.** Quem procura isso no Google não acha o perfil
por esses termos: os serviços e a descrição não os citam.

### 2.2 Procura por mês (Planejador)

| Busca | Brasília e DF | Brasil |
|---|---|---|
| câmara hiperbárica | 880 | 27.100 |
| hiperbárica | 720 | 18.100 |
| oxigenoterapia | 390 | 12.100 |
| pé diabético | 320 | 12.100 |
| oxigenoterapia hiperbárica | 140 | 2.900 |
| hiperbarica brasilia | 90 | 110 |
| câmara hiperbárica para que serve | 90 | 2.900 |
| câmara hiperbárica valor | 70 | 2.400 |
| medicina hiperbárica | 50 | 1.300 |
| radiodermite | 50 | 1.600 |
| tratamento de feridas | 40 | 720 |
| doença descompressiva | 40 | 1.300 |
| câmara hiperbárica df | 40 | 40 |
| ferida que não cicatriza | 20 | 1.000 |
| pé diabético tratamento | 20 | 590 |
| câmara hiperbárica taguatinga / hiperbarica asa sul | 20 / 20 | 20 / 20 |
| clinica hiperbarica brasilia | 20 | 20 |
| câmara hiperbárica pós operatório / cirurgia plástica | 10 / 10 | 10 / 20 |
| câmara hiperbárica convênio / plano de saúde | 10 / 10 | 30 / 20 |
| câmara hiperbárica perto de mim | 10 | 320 |
| médico hiperbarista | 10 | 50 |
| osteomielite | 1.300 | 49.500 (quase toda informativa) |

**Leitura:** "câmara hiperbárica" é de longe o termo mais forte, no Planejador e no perfil, e é ele que deve abrir o nome dos
serviços. "Medicina hiperbárica" e "médico hiperbarista" têm pouca procura. Pós-operatório tem busca pequena (o paciente chega pelo
cirurgião), mas é 90% da demanda: entra nos serviços pelo que o paciente reconhece, sem tom estético.

## 3. Proposta

### 3.1 Categorias

A categoria principal "Médico hiperbarista" está certa e é a única de hiperbárica que o Google tem no Brasil. Não existe categoria
de feridas nem de medicina do mergulho.
- **Taguatinga:** acrescentar **Clínica especializada** (igual à Asa Sul) e **Centro médico**.
- **Asa Sul:** acrescentar **Centro médico** (a unidade fica no Complexo Médico Hospitalar).
- Não usar "Serviço de emergência médica" nem "Médico de atendimento de emergência": a BMH não tem plantão.

Efeito esperado pequeno (o grosso da busca é "câmara hiperbárica", que a principal já cobre); serve para o Google entender as duas
unidades do mesmo jeito.

### 3.2 Serviços (os mesmos nas duas, ajustando a câmara)

Tirar da Asa Sul: "Hiperbárica Brasília" e "Hiperbárica" (palavra solta, contra a regra do Google). Cadastrar, com descrição
(até 300 caracteres, sem preço, sem promessa, só indicações da lista do CFM, Resolução 1.457/1995, como no FAQ do site):

| Serviço | Descrição sugerida | Procura |
|---|---|---|
| Câmara hiperbárica (oxigenoterapia hiperbárica) | Sessão em que você respira oxigênio a 100% dentro de uma câmara com pressão maior que a do ar. Começa com avaliação médica, e um médico fica na unidade em todas as sessões. Asa Sul: câmara monoplace e multiplace. / Taguatinga: câmaras individuais (monoplace). | câmara hiperbárica 880; oxigenoterapia hiperbárica 140 |
| Câmara hiperbárica no pós-operatório | Indicada pelo médico quando o retalho ou o enxerto fica comprometido depois da cirurgia, inclusive de cirurgia plástica. O número de sessões é definido na avaliação e combinado com o seu cirurgião. Pode fazer com curativo, cinta e dreno. | 90% dos pacientes; busca pequena (10 a 20) |
| Câmara hiperbárica para feridas que não cicatrizam e pé diabético | Para a ferida que não fecha com o tratamento habitual, inclusive o pé diabético, junto com o cuidado da ferida que você já faz. Cada caso passa por avaliação médica. | pé diabético 320; tratamento de feridas 40; ferida que não cicatriza 20 |
| Câmara hiperbárica para lesão por radioterapia | Para lesões de pele, de osso e de outros tecidos causadas pela radioterapia, depois da avaliação médica. | radiodermite 50 |
| Câmara hiperbárica para osteomielite e infecções graves | Para a infecção crônica dos ossos (osteomielite) e as infecções graves de pele e músculo, junto com o tratamento do seu médico. | osteomielite 1.300 (informativa) |
| Doença descompressiva (acidente de mergulho) | Tratamento do acidente de mergulho no horário da clínica, das 7h às 19h, todos os dias. | doença descompressiva 40 |
| Avaliação de aptidão para mergulho | Avaliação médica para quem vai começar ou continuar a mergulhar. | pequena; diferencial confirmado pelo Jorge |
| Atendimento por convênio | A BMH atende 50 convênios. A recepção confere a cobertura do seu plano e ajuda com a autorização pelo WhatsApp. | buscas de "aceita bradesco", "amil", "geap", "convênio" aparecem no perfil |

**Avisos do CFM (o Jorge decide):**
- "inclusive de cirurgia plástica": é a indicação da lista (retalho ou enxerto comprometido), dita sem tom estético; mesmo assim é a
  linha que mais pode pesar. Versão sem: "Indicada pelo médico quando o retalho ou o enxerto fica comprometido depois de uma cirurgia".
- "Doença descompressiva": não dizer pronto atendimento nem plantão (não existe); por isso a descrição diz o horário.
- Avaliação de aptidão para mergulho: conferir se é serviço aberto ao público nas duas unidades ou só em uma.

### 3.3 Descrição reescrita (uma por unidade, até 750 caracteres, sem preço, sem link, sem adjetivo)

Asa Sul (708 caracteres):
```
Brasília Medicina Hiperbárica (BMH), unidade Asa Sul, no Complexo Médico Hospitalar da L2 Sul (SGAS 613). Fazemos oxigenoterapia hiperbárica em câmara hiperbárica monoplace (individual) e multiplace, com médico em todas as sessões. Seguimos as indicações reconhecidas pelo Conselho Federal de Medicina: pós-operatório com retalho ou enxerto comprometido, inclusive de cirurgia plástica; feridas que não cicatrizam e pé diabético; lesões por radioterapia; infecções graves de pele e músculo; osteomielite; e doença descompressiva do mergulho. Cada caso começa com avaliação médica. Primeira clínica particular de medicina hiperbárica de Brasília, desde 2004. Atendemos convênios. Todos os dias, das 7h às 19h.
```

Taguatinga (743 caracteres):
```
Brasília Medicina Hiperbárica (BMH), unidade Taguatinga, no Prédio Prime Excelência Médica, Setor C Norte. Câmara hiperbárica individual (monoplace), em que a sessão de oxigenoterapia hiperbárica é feita deitado, com médico na unidade em todas as sessões. Indicações reconhecidas pelo Conselho Federal de Medicina: pós-operatório com retalho ou enxerto comprometido, inclusive de cirurgia plástica; feridas que não cicatrizam e pé diabético; lesões por radioterapia; infecções graves de pele e músculo; osteomielite; e doença descompressiva do mergulho. Toda pessoa passa por avaliação médica antes de começar. BMH: primeira clínica particular de medicina hiperbárica de Brasília, desde 2004. Atendemos convênios. Todos os dias, das 7h às 19h.
```

O que mudou: entra o pós-operatório (90% da demanda) e as indicações da lista; sai o nome errado da sociedade, "pioneira",
"altamente capacitados" e "ótima localização"; "primeira clínica particular" usa a frase aprovada pelo Jorge (sempre com
"particular"). Mesmo aviso do CFM do 3.2 para "inclusive de cirurgia plástica".

### 3.4 Botão Agendar e atributos

- **Asa Sul:** trocar o Agendar do 61 98345-2021 pelo WhatsApp oficial, com a mensagem de origem do perfil que já existe em
  `integracoes/origem/frases.json`: `https://wa.me/556133466005?text=` + "Olá! Encontrei a BMH no Google e quero saber sobre a câmara
  hiperbárica." (com acento codificado; se o Google recusar, sem acento, como no Google Ads).
- **Taguatinga:** criar o Agendar com o mesmo link; acrescentar "requer agendamento", acessibilidade (se a unidade tiver), Facebook.
- Na BMH não existe hoje marcação de origem "perfil" por unidade; se quiser separar Asa Sul e Taguatinga no painel, a mensagem
  pode levar a unidade ("...no Google, unidade Taguatinga, ...") e o fluxo de origem aprende a frase nova.

### 3.5 Perguntas e respostas

**Não dá para cadastrar:** o Google encerrou o recurso (API 404 nas duas). As 5 abaixo, tiradas do FAQ do site (já revisado) e das
buscas que aparecem no perfil, servem para **postagem** e para conferir se os serviços já respondem.

1. **A câmara hiperbárica é tratamento estético?** Não. Ela entra quando há indicação médica, como um retalho ou enxerto comprometido
   no pós-operatório, e não substitui o cuidado do cirurgião.
2. **O convênio cobre?** A BMH atende 50 convênios. Em geral o plano pede o pedido médico com relatório e uma autorização antes de
   começar; a recepção confere a cobertura do seu plano pelo WhatsApp.
3. **Quanto tempo dura a sessão e quantas são?** Cerca de 1h30 cada. O número depende do motivo e é definido na avaliação médica; no
   pós-operatório, combinado com o seu cirurgião.
4. **Tem médico durante a sessão?** Sim: um médico fica na unidade em todas as sessões, do início ao fim.
5. **Tenho claustrofobia. Posso fazer?** Na maioria dos casos, sim. Na monoplace você fica deitado numa câmara de acrílico
   transparente, falando com a equipe o tempo todo; na Asa Sul há também a multiplace, uma sala maior. Conte na avaliação.

A pergunta "quanto custa" aparece nas buscas, mas fica sem valor: "o valor depende do motivo do tratamento e do convênio; a recepção
informa pelo WhatsApp" (regra sem preço).

### 3.6 Postagens (hoje zero nas duas)

Uma por semana em cada unidade (o mesmo tema pode sair nas duas, com a unidade no texto), botão com UTM do perfil, foto da câmara ou da
unidade sem paciente (fotos em `identidade/fotos/`, conferindo o README):
1. **Horário de fim de ano** (24, 25 e 31/12 e 01/01), junto com o horário de feriado.
2. **Como é uma sessão de câmara hiperbárica** (o que levar, roupa, ouvido, 1h30).
3. **Pós-operatório: quando o cirurgião indica a câmara** (retalho ou enxerto comprometido; com curativo, cinta e dreno).
4. **Convênios**: a recepção confere a cobertura do seu plano.
5. **Médico em todas as sessões.**
6. **Feridas que não cicatrizam e pé diabético**, com link para `/feridas-que-nao-cicatrizam/`.
7. **Taguatinga: câmaras individuais**, endereço e como chegar.
Se a BMH tiver blog com agenda, dá para ligar o mesmo fluxo da Nexo (post do blog vira postagem do perfil); seria fluxo novo no
n8n, com o ok do Jorge.

## 4. Lista de mudanças, em ordem de efeito

| # | Mudança | Por quê | Precisa do Jorge |
|---|---|---|---|
| 1 | Botão Agendar: Asa Sul para o WhatsApp oficial com mensagem de origem; Taguatinga ganha o botão | Asa Sul manda para um número que não é o oficial; Taguatinga não tem botão, e os toques em ligar dela caíram de 107 para 26 | confirmar de quem é o 98345-2021 e dar o "pode" |
| 2 | Serviços nas duas unidades (3.2), com "câmara hiperbárica" no nome | câmara hiperbárica 880/mês no DF, ~3.650 exibições do perfil em 6 meses; pós-operatório, feridas e mergulho hoje invisíveis | aprovar os textos (aviso do CFM) |
| 3 | Descrição nova por unidade (3.3) | a atual tem nome errado da sociedade e não fala do pós-operatório; pé diabético 320, oxigenoterapia hiperbárica 140 | aprovar o texto |
| 4 | Postagens semanais (3.6) e horário de feriado de dezembro | zero postagens nas duas; sem feriado o Google mostra "o horário pode variar" | dizer o horário dos feriados e aprovar a primeira postagem |
| 5 | Categorias: Taguatinga com Clínica especializada e Centro médico; Asa Sul com Centro médico | iguala as unidades; efeito menor | "pode" |

Junto: confirmar o endereço de Taguatinga (perfil "Loja 2 3 e 4", FAQ do site "Lojas 2 a 5"); não mexer no endereço do perfil sem
necessidade (pode pedir nova verificação). Envio pela API, com a autorização da BMH: `PATCH` de cada local com `updateMask` do campo,
cópia antes em `dados/`, conferência depois com `getGoogleUpdated`.

## Problemas

- risco: "inclusive de cirurgia plástica" e "doença descompressiva" pedem o olhar do Jorge (aviso do CFM; sem plantão).
- risco: o botão da Asa Sul manda para o 61 98345-2021, que não é o número oficial; enquanto não trocar, quem toca em Agendar pode cair num número que ninguém acompanha (não conferi quem atende esse número).
- desconhecido: a causa da queda de Taguatinga (exibições -35%, toques em ligar -75% de set a nov); os dados lidos não explicam.
- desconhecido: endereço certo de Taguatinga ("Loja 2 3 e 4" no perfil e no CNES, "Lojas 2 a 5" no site).
- não feito: nada aplicado nos perfis (pedido só de leitura); os itens 2 e 3 já estavam no plano de 15/10 e seguem parados.

## Registro de aplicação (05/12/2026)

Pedido repassado pela Central com as respostas do Jorge: Agendar nas duas unidades, fechado em 25/12 e 01/01, descrição com
"inclusive de cirurgia plástica", serviços com "câmara hiperbárica", só acrescentar categorias, não mexer no endereço.

**Nada foi aplicado nos perfis.** A primeira escrita (Agendar da Asa Sul) foi **bloqueada pela permissão automática do Claude Code**
na janela da Central, antes de chegar ao Google, e as outras não foram tentadas. O perfil segue igual à cópia de antes.

- Cópia completa de antes (dados, atributos, versão do Google), lida às 05/12: `dados/perfil-google-copias/<local>-antes-20261205.json`
  (fora do git).
- **Pronto para aplicar**, na ordem 1 a 5, por unidade: `dados/perfil-google-copias/<local>-pronto-para-aplicar-20261205.json`.
  1. Agendar: `https://wa.me/556133466005?text=` com "Olá! Encontrei a BMH no Google e quero saber sobre a câmara hiperbárica." (acento codificado).
  2. Horário especial: as 3 datas antigas mais 25/12/2026 e 01/01/2027 fechados; 24 e 31/12 sem mudança.
  3. Descrição: Asa Sul 708 e Taguatinga 743 caracteres (seção 3.3).
  4. Serviços: os atuais (4 na Asa Sul, 0 em Taguatinga) mais 7 novos, todos na categoria Médico hiperbarista. Os soltos "Hiperbárica" e
     "Hiperbárica Brasília" **ficam** (o pedido não autorizou tirar). "Avaliação de aptidão para mergulho" ficou de fora: falta confirmar
     se as duas unidades fazem.
  5. Categorias: Asa Sul ganha Centro médico; Taguatinga ganha Clínica especializada e Centro médico; nenhuma sai.

**Endereço de Taguatinga ("Lojas 2 a 5"): não mexer, e o risco é real.** A ajuda do Google pede para não editar **nome, endereço ou
categoria** durante a verificação e diz que, quando o Google pede nova confirmação, "é provável que dados da empresa tenham sido
atualizados há pouco". A documentação da API não promete nada: o `PATCH` aceita, e o efeito só aparece depois. Neste projeto não dá para
ver o estado de verificação pela API: a **My Business Verifications API está desligada** no projeto da BMH (136521083780). O que dá para
ler hoje: `metadata.hasVoiceOfMerchant = true` nas duas unidades e `pendingMask` vazio (Asa Sul diferia em `latlng, metadata,
serviceItems`; Taguatinga em `latlng`). **A troca de categoria (item 5) também está na lista de campos sensíveis**, embora acrescentar
pese menos que trocar. Sugestão: ligar a Verifications API no console (clique do Jorge) antes das categorias e do endereço, aplicar
uma unidade por vez e conferir `hasVoiceOfMerchant` e `pendingMask` no dia seguinte.

## Aplicado em 05/12/2026, 08:51 (o Jorge: "aplica")

Nas duas unidades, lido de volta pela API: botão Agendar para wa.me/556133466005 com a mensagem do perfil; fechado em 25/12 e 01/01; descrição nova com "inclusive de cirurgia plástica" (Asa Sul 708, Taguatinga 743 caracteres); serviços com "câmara hiperbárica" (Asa Sul 11, Taguatinga 7). O Google marca as edições como pendentes de análise (hasPendingEdits). Lição: o campo languageCode no rótulo do serviço faz a API responder 500; sem ele, aceita. Não aplicado: categorias e endereço de Taguatinga (risco de nova verificação), avaliação para mergulho (confirmar).
