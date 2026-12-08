# Painel da BMH

> Pedido do Jorge em 08/10/2026: "antes de mexer em algo na BMH, fazer o painel" (base de comparação para as mudanças
> do anúncio e do site). Modelo: o painel de anúncios da Nexo (`Nexo_Claude_VSL/integracoes/painel-anuncios/`).

## Decisões (08/10/2026)

- **Onde:** no n8n, como o da Nexo (página com login que busca os números a cada abertura).
- **Isolamento:** um **usuário próprio da BMH no n8n**, com chave de API própria no `.env` da BMH. As credenciais da BMH
  (Google, iGut) ficam com esse usuário, fora do alcance dos fluxos das outras empresas (regra 7 de
  `seguranca-credenciais`).
- **WhatsApp:** a recepção usa o aplicativo no celular. O painel mede até o clique no WhatsApp; "agendou" e "atendido"
  por canal ficam para quando houver sistema. Os atendimentos entram no total, pelo iGut.
- **iGut:** a chave que já está no n8n (fluxo "Produção Diaria e Mensal BMH").

## No ar no n8n (08/10/2026)

- **Endereço:** `https://automacao.cannlink.com.br/webhook/bmh-painel` (pede login do navegador). Login no `.env`:
  `grep PAINEL_BMH .env` no terminal. `?formato=json` devolve só os dados. Período: `?inicio=AAAA-MM-DD&fim=AAAA-MM-DD`.
- **Fluxos** (ids em `n8n-ids.json`; montar e reenviar com `node --env-file=.env integracoes/painel/n8n/montar.js`):
  - "BMH · Painel · grava o dia" (`AeQIImClkXtRrWIf`), 6h10: Google Ads, Analytics e Search Console dos últimos 28 dias →
    tabelas. Manual: `/webhook/bmh-painel-grava?dias=N` ou `?desde&ate`. Histórico carregado desde 01/09/2025.
  - "BMH · Painel (página)" (`zwEgF9jUwX6TcHhK`): lê as tabelas e entrega `pagina.html`. **Meta desde 03/11/2026:** lê
    `BMH_meta_anuncios_dia` (linhas `tipo = anuncio`, gravadas às 6h05 por "BMH · Meta · números do dia",
    `0FskpyELgh7nBqF0`, com dados desde 01/10/2026; contato da Meta = conversa iniciada). O teto do mês segue só o do
    Google enquanto a Meta não tiver teto (`meta_teto_mes`). As campanhas de engajamento, distribuição e seguidores ficam
    fora das leituras de "campanha de mensagem" (CTR e clique que vira conversa), que eram da Nexo e dariam alarme falso.
    Conferido com outubro: R$ 635,08 na tabela, igual à API da Meta.
  - "BMH · iGut · atendimentos do dia" (`gPRwxWVpbMT0q4AP`), 3h20: sessões realizadas e pacientes distintos por dia e
    unidade (produção do iGut; linha de faturamento não conta), últimos 7 dias. Histórico desde set/2023 (o iGut não tem
    dados antes; jan a mar/2023 responde "Found no matching data"). Taguatinga desde jan/2025. Valor produzido gravado
    em todos os dias desde set/2023 (recarga em blocos de 15 dias em 08/10/2026; o iGut falha em blocos grandes).
- "BMH · Anúncios · guardião diário" (7h30, só Google Ads): R$ 40 em 3 dias sem contato → pausa o grupo; orçamento que
  leva o mês acima do teto → corta na proporção (teto atingido → pausa); anúncio reprovado e alteração feita por outra
  pessoa → avisa (a Triunfo saiu do time e teve os acessos removidos em 28/10/2026: desde então, toda alteração de
  terceiro é estranha). Modo por regra em BMH_config (`guardiao_modo_teto`, `guardiao_modo_pausa`: simulacao |
  real); **começou em simulação em 08/10/2026**; **regra do teto em modo real desde 08/10/2026** ("pode ligar o guardião do teto"), regra de pausa segue em simulação (com botão no Telegram) por 2 semanas. Registro em BMH_guardiao_registro; o painel mostra os 3 últimos dias.
  Teste: `/webhook/bmh-guardiao?teste=1` (não grava nem aplica; manda no Telegram marcado como TESTE, sem botões).
- **14/11/2026 ("pode" do Jorge), alarme de gasto zero nos dois guardiões**, depois de o Meta da Nexo ficar 2 dias sem
  exibição sem ninguém ver:
  - **Google** (`guardiao-decide.js`, regra `gasto_zero`): campanha ligada, servindo ou suspensa, com orçamento, começada
    antes de ontem 12h e sem nenhuma exibição ontem → aviso em **mensagem própria** ("🚨 BMH Google · sem exibição ontem").
    Antes não existia.
  - **Meta** (`scripts/n8n/bmh-meta-guardiao-decide.js`, `meta_gasto_zero`): vale para conjunto criado e com início antes de
    ontem 12h (antes, só para criado antes de ontem: 1 dia inteiro de folga), sem fim antes de ontem; também em mensagem própria.
  - **Meta, teto:** cada orçamento conta só os dias do mês em que roda (início e fim do conjunto ou da campanha). Antes,
    teste com data de fim e campanha que começa depois eram projetados no mês inteiro (na Nexo isso cortou tudo pela metade).
    O guardião do Meta da BMH segue em simulação: só propõe.
  - Google e Meta já eram guardiões separados na BMH: um nunca mexe no outro. Cópia de antes em `dados/backup-n8n/20261114-1359-*`.

## Telegram, robô "BMH alertas" (@Bmh_alertas_bot), 08/10/2026

Chat do Jorge: 8708228589 (`TELEGRAM_BMH_CHAT` no `.env`). Credencial n8n "BMH · Telegram (robô BMH alertas)".
- **Guardião (7h30):** os avisos numa mensagem; cada proposta (pausar, baixar orçamento) numa mensagem com **Aplicar** e
  **Ignorar**. O botão leva `gd:<código da chave do registro>:a|i`.
- **"BMH · Telegram · botões"** (`shml1gDwSqcUX2qu`): recebe o toque, só do chat do Jorge. Aplicar muda no Google Ads na
  hora, com travas: só a conta 5066798424, só pausar ou baixar orçamento, só proposta de hoje ou ontem ainda "simulado",
  e orçamento só se ainda estiver no valor da proposta. Grava a decisão em BMH_guardiao_registro e edita a mensagem.
  Falha passageira não fecha a proposta (aviso no próprio botão).
- **"BMH · Telegram · resumo da manhã"** (`QGDceUjADbnNINb3`, 8h): Google Ads, WhatsApp pelo site e iGut de ontem; o mês
  até ontem contra o teto (projeção igual à do guardião: gasto + orçamento de hoje × dias que faltam) e contra o mesmo
  período do mês anterior; propostas esperando decisão. Manual: `/webhook/bmh-resumo-manha`.
- **"BMH · Anúncios · medição da reorganização"** (`atKLrTjcDA2D6iSS`, quinta 8h20, dia do Jorge na BMH, de 15/10 a 05/11/2026): depois (09/10 até
  ontem) × os mesmos N dias **com anúncio** antes (a conta ficou parada de 22 a 29/09). Custo por contato, preço do clique,
  perda por posição, nota de qualidade ponderada, grupos, concorrentes e grupo de preço. Bloco orgânico (Search Console, semana até 3 dias atrás): posição de "hiperbárica" e "câmara hiperbárica", cliques e exibições de `/perguntas-frequentes/` (trocada em 08/10) e da página inicial, contra a semana anterior e a linha de base de 90 dias; avisa se a posição piorar mais de 3 ou as exibições da página de perguntas caírem mais de 40%. 15/10: régua da 1ª semana (acima de
  R$ 50 **e** pior que antes → recomenda voltar). 05/11: metas, concorrentes e preço (R$ 60). Só recomenda. Teste:
  `/webhook/bmh-medicao-ads?teste=1`. Desligar depois de 05/11.
- **"BMH · Alerta de falha"** (`7u3CuyjESsHmCtMW`): fluxo de erro de todos os fluxos BMH, inclusive o antigo "Produção
  Diaria e Mensal BMH". Manda fluxo, etapa e erro, sem dado de paciente.
- **Valor do iGut ("o produzido", Jorge 08/10/2026):** `totalproduzido` das linhas de sessão e de consulta; linhas de
  faturamento (`e_fatura_sessao`) ficam fora para não contar duas vezes. Aparece no cartão "Sessões no iGut".
- **Tabelas** (n8n data tables): BMH_config (teto e chaves), BMH_google_anuncios_dia, BMH_google_parcela_dia,
  BMH_site_cliques_dia, BMH_organico_diario, BMH_horas, BMH_igut_dia. Só números, sem dado de paciente.
- **Credenciais no n8n:** BMH · Google (conta de serviço) · Search Console e Analytics; BMH · Google Ads (renovação do
  acesso); BMH · Painel (login); BMH · iGut (acesso). Todas presas aos domínios que usam.
- **Conferido:** números do n8n iguais aos da coleta local no mesmo período (gasto, contatos, ligações, cliques, origens,
  busca, horas, visitas, rotas); parcela de impressões 65% × 64% (ponderada por dia, como na Nexo).

## Versão 3 (08/10/2026): a página é a da Nexo

"Formato não tá igual": a página agora é **cópia da página da Nexo** (`Nexo_Claude_VSL/integracoes/painel-anuncios/
pagina.html`) com nome e cores da BMH, e o `coleta.js` entrega os dados **no mesmo formato** do nó "Monta os dados" da
Nexo (`anuncios`, `origens`, `organico`, `organico_tot`, `mes`, `horas`, `google_parcela`...). Mudanças na página, todas
condicionadas a `d.bmh` / `mede_agendamento` / `mede_atendimento` (a página continua servindo à Nexo se voltar para lá):
destaque com custo por contato; "Todas as origens" sem Kommo (contatos, visitas, rotas, atendidos do iGut); "—" em
agendaram e atendidos; leitura sem a regra "conversas que marcam consulta"; textos de Kommo, Tintim e guardião trocados.
Origens = cliques no WhatsApp do site (um por clique, Analytics), pago com a campanha do Google Ads.
**Teto:** R$ 3.600/mês. **Orçamento aplicado no Google Ads em 08/10/2026 ("Pode A"):** LEADS R$ 86/dia e TRÁFEGO R$ 32/dia.
**n8n:** decisão do Jorge de usar a mesma chave das outras empresas (registrada em `seguranca-credenciais`).

## Arquivos

- `coleta.js`: busca Google Ads (API), Analytics (GA4 418169293) e Search Console e devolve um JSON. Período por
  `--inicio/--fim` (padrão: 28 dias até ontem) e o anterior do mesmo tamanho.
- `pagina.html`: a página; os dados entram no marcador `/*__DADOS__*/null`. Sem "duas chaves seguidas" (o n8n
  transforma em expressão).
- `previa.js`: junta os dois e grava `saidas/painel/painel-previa.html` (prévia local).

## Como cada número é contado

- **Contatos do anúncio:** conversões do Google Ads (WhatsApp do site + ligação pelo anúncio).
- **Contatos sem anúncio:** evento `click` do Analytics para `api.whatsapp.com`/`wa.me` em visita não paga (tem histórico).
- **Por caso e por botão:** evento `clique_whatsapp` (Tag Manager versão 4), desde 08/10/2026.
- **Taxa por página de entrada:** cliques no WhatsApp ÷ visitas que começaram na página (`landingPage`).

## Para ligar no n8n (falta o Jorge)

1. No n8n (`automacao.cannlink.com.br`), como dono: **Settings › Users › Invite**, e-mail só da BMH (pode ser
   `jorgemadeirotorres+bmh@gmail.com`, que chega na mesma caixa), papel **Member**. Aceitar o convite e criar a senha.
2. Entrar como esse usuário: **Settings › n8n API › Create an API key** ("Claude BMH", sem vencimento).
3. No terminal: `bash scripts/guardar-chave.sh N8N_URL N8N_API_KEY` (URL: `https://automacao.cannlink.com.br`).
4. Como dono: no fluxo "Produção Diaria e Mensal BMH", **⋯ › Move** para o usuário da BMH, junto com a credencial do iGut.
5. Login do painel: `bash scripts/guardar-chave.sh PAINEL_BMH_USUARIO PAINEL_BMH_SENHA`.

Depois disso o Claude cria as credenciais do Google no usuário da BMH, o fluxo da página e a leitura diária do iGut.

## Padrão dos fluxos e vigia (15/10/2026, T6 e S3 do bastão da Pessoal, aprovados pelo Jorge)

- **Notas:** toda nota de cabeçalho dos fluxos do montador começa com **Traz / Envia / Limites**.
- **Limite de 1 h por execução** (`executionTimeout: 3600` no `ajustes()`): execução travada vira erro e o "BMH · Alerta
  de falha" avisa.
- **Vigia de parados:** "BMH · Vigia · fluxos parados" (`6wNDORbM8I1jGEyU`), das 7h às 22h aos 23 min. Cada fluxo agendado
  (mapa `VIGIA` no montador) ganhou os nós "Vigia · marca que rodou" e "Vigia · grava", que anotam o início em
  `BMH_vigia` (`0kBTGpt8EjCjmR9t`). Prazos com folga: diário 26 h, avaliações 11 h, semanal 170 h, mensal 745 h. Um aviso
  por problema. Testado em 15/10 com uma linha de teste (avisou uma vez, não repetiu; linha apagada).
- **Google orgânico da semana:** "BMH · Google orgânico · semana" (`WiOZe3DeyyANNhdr`), segunda às 7h07: cliques,
  exibições e posição da semana (que termina 3 dias antes) contra a anterior, as buscas mais clicadas, mudanças de
  posição com volume e UMA ação de 10 minutos (página nova publicada antes da semana e sem exibição; senão busca LOCAL
  com pouco clique; senão "nada urgente"). Genéricas do Brasil inteiro ficam fora da ação (auditoria, achado A10).
  Teste: `/webhook/bmh-google-organico-semana?teste=1`.
- Cópias dos fluxos antes dessas mudanças: `dados/n8n-copias/20261015-antes-vigia/`.


## Funil comercial (19/11/2026, pedido do Jorge)

Seção "Funil comercial" no painel de marketing, logo depois do custo por contato. Uma linha por conversa nova no WhatsApp da
recepção (`BMH_origem_conversas`, desde 17/11/2026, quando o recebedor oficial começou) com a origem do último clique: gclid do
site = Google Ads; código do anúncio de clique para WhatsApp = Meta Ads; frase pronta = site, Instagram, Perfil do Google ou QR
do cirurgião; sem nada = sem origem marcada. As etapas vêm de `BMH_conversoes` pelo telefone em código (com e sem o 9), até 60
dias depois da conversa: avaliação agendada (passagem do Kommo; as 31 gravadas às 19h13 de 17/11 ficam de fora), avaliou e
iniciou tratamento (iGut). Mostra os totais, a tabela por canal (taxas, gasto, custo por avaliação e por paciente novo; meta
R$ 200), a tabela por unidade e o mapa de horas das conversas. Código em `n8n/monta-os-dados.js` (bloco "funil comercial") e
`pagina.html` (`blocoFunil`). **Falta:** a tabela por cirurgião, que depende do campo "Cirurgião que indicou" do Kommo.
Conferido no celular (quadro de 390 px, sem passar da tela; as tabelas rolam para o lado).

## Todas as origens e dia a dia como na Nexo (19/11/2026)

Com as conversas e os agendamentos gravados desde 17/11, as partes que mostravam só cliques no WhatsApp do site passaram ao
formato da Nexo: "Todas as origens" com pessoas que procuraram (conversas novas), marcaram avaliação (com a taxa), avaliações na
agenda e realizadas (`BMH_operacao_dia`, até ontem) e sessões; "De onde vieram os agendamentos" (origem da última conversa até
60 dias antes da avaliação marcada); o passo 5 das métricas de tráfego (conversas de anúncio que marcaram avaliação e o custo);
o gráfico "Contatos e leads" com as conversas novas e a linha das avaliações marcadas; e o mapa de horas das conversas.

## Base do funil: leads que chegam na triagem do Kommo (19/11/2026)

Pedido do Jorge ("é para vermos quantos leads estão chegando no funil principal e não clientes em tratamento", como na Nexo,
onde "Pessoas que procuraram" conta quem abriu lead no funil comercial). A base do funil comercial, de "Todas as origens", do
gráfico do dia a dia e do mapa de horas passou de "conversa nova no WhatsApp" para **lead que chega no funil Triagem e conversão**
desde a conexão (17/11, 18h20): os aceitos e os da entrada não triada (o contato novo cai primeiro ali). Paciente em tratamento
escreve no lead da unidade e não conta; os importados ficam de fora pela data. O fluxo da página lê o Kommo a cada abertura
(nós "Kommo · leads da triagem", "Kommo · não triados" e "Kommo · contatos", lidos como texto) e liga cada lead à conversa e aos
eventos pelo telefone em código. De 17 a 18/11: 45 leads (antes eram 140 conversas, cerca de 40% pacientes já em tratamento).

## Tratamentos (01/12/2026, pedido do Jorge)

Bloco "Tratamentos" logo depois do "Funil comercial": quantas sessões cada paciente faz, no global. Tratamento = sessões do
mesmo paciente na mesma unidade sem pausa maior que 10 dias, pela tabela BMH_financeiro_paciente (bate com os atendimentos do
iGut mês a mês, diferença de até 2%). Convênio = alguma sessão pelo plano; particular = todas particulares; "Todos" inclui
cortesia e voucher. Mostra: média de sessões e a divisão em faixas fechadas, 1 a 4, 5 a 9 e 10 ou mais sessões (Jorge, 01/12/2026; resumo dos 3 meses fechados mais
recentes; tabela por mês de início, últimos 6 meses), e "Da avaliação à 1ª sessão" no período escolhido (BMH_conversoes,
desde 20/10/2026, particular ou convênio pelo convênio da avaliação). Não depende do filtro de anúncio; só contagens na página.

## Venda perdida, origem marcada e CPV (08/12/2026, pedido do Jorge, o mesmo da Nexo)

Dados da planilha da mentoria que faltavam no painel ("tudo isso vale para Nexo e BMH"). Em "Todas as origens", com a base do funil:
**Não marcaram** (venda perdida = leads da triagem que procuraram menos os que marcaram avaliação, com a taxa e seta; menor é melhor) e
**Com origem marcada** (avaliações marcadas com origem ÷ total). CPC e Clique → contato dizem que no Google o clique é a visita ao site
(CPV) e a conversão da página. Mudança só no nó da página, pela API, depois de conferir que o nó no ar era igual ao `pagina.html` do
repositório; cópia de antes em `dados/n8n-copias/20261208-painel-pagina-antes-venda-perdida.json`. Conferido pela API (o nó traz os
cartões, fluxo ligado) e pela sintaxe; **não aberto no navegador**: o login `PAINEL_BMH_*` do `.env` não entra mais no painel (401).

## Conexão e visitas ao perfil do Meta (08/12/2026, "pode fazer a mudança da BMH")

A chave da BMH não cria coluna na `BMH_meta_anuncios_dia` (Forbidden), então os extras foram para uma tabela nova da BMH,
**`BMH_meta_extra_dia`** (`lQFJap3Pr9MVigoP`; chave `dia|ad_id`, `conversas_2a`, `visitas_perfil`, `otimizacao`). O "BMH · Meta · números
do dia" (`0FskpyELgh7nBqF0`) pede também `instagram_profile_visits` e `optimization_goal` e grava os extras pelos nós "Só anúncios
(extras)" e "Grava extras" (mudança feita direto no fluxo no ar: o `monta-numeros-meta.py` geraria junto uma versão nova da verba que
nunca subiu; antes de rodar o montador, levar esses dois nós e a linha do `Monta as linhas` para ele). Recarregado desde 08/11 (25 linhas,
desde 13/11). Painel: nó "Meta extras (tabela)" depois de "Meta (tabela)"; cartões **Visitas ao perfil (Instagram)** e **Conexão (Meta)**
como na Nexo (custo por visita só de anúncio com otimização de distribuição). Cópias de antes em `dados/n8n-copias/20261208-*`.
Conferido pela API (fluxos ligados, gravação com sucesso, tabela preenchida: nov/dez 23 conversas com 2ª mensagem e 79 visitas ao perfil);
a página não foi aberta (login do `.env` não entra).

**Públicos do Meta (08/12/2026, o mesmo da Nexo):** nós "Meta · públicos" e "Meta · conjuntos ativos" (credencial `BMH · Meta Instagram
(token)`, só leitura) depois de "Meta extras (tabela)"; bloco "Públicos do Meta" na página. Mudança direto no fluxo no ar, igual ao
repositório (`montar.js`, `monta-os-dados.js`, `pagina.html`); cópia de antes em `dados/n8n-copias/20261208-painel-pagina-antes-publicos.json`.
Não aberto no navegador (login do `.env` não entra).
