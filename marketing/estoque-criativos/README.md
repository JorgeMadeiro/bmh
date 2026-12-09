# Estoque de criativos da BMH (rotina do dia 25)

> **Substituído em 09/12/2026** pela reserva de criativos automática, a mesma da Nexo (decisões do Jorge de 08 e 09/12, livro da Central;
> skill `reserva-de-criativos`; o Jorge: "pode colocar na BMH também"). Resumo do que vale agora está na seção "Reserva automática" no fim.
> O que mudou: a reserva é criada sozinha todo dia, 2 por conjunto, a partir do banco de posts da BMH **e dos posts de hiperbárica do
> Dr. Jorge** (ele só atende na Nexo e na BMH; a regra 2 abaixo, "nem o contrário", caiu); o cansaço é julgado pela régua de dezembro
> (CTR e frequência, em 1.000 exibições), não mais pelo custo por conversa de 7 dias; a troca é do guardião do Meta, pela verba. A rotina
> do dia 25 saiu da lista da VPS; no lugar dela, o gerente marca o tema dos posts novos toda segunda. O texto abaixo fica como histórico.

Regra do Jorge de 12/11/2026, ajustada no mesmo dia pensando no custo (livro de decisões da Central, commit 514d0b3; frentes/trafego.md,
item 4). Vale para Nexo e BMH; aqui está o jeito da BMH.

## A regra

1. **Estoque é um mínimo:** 2 a 4 reservas por serviço anunciado. Criativo que roda bem continua rodando. Com o estoque cheio,
   não se grava nem se testa nada. No dia 25 só se repõe o que faltar.
2. **A reserva sai primeiro de post ou reel já publicado** da própria BMH sobre o tema, com nota acima do normal do perfil e dentro
   das travas, usado como a publicação existente (mantém curtidas e comentários). Gravar novo só quando não houver post do tema
   ainda não usado em anúncio. Post da BMH nunca vira anúncio de outra marca, nem o contrário.
3. **Teste só na hora de usar.** Padrão sem verba a mais: quando o criativo cansa, a reserva entra como 2º anúncio no mesmo
   conjunto, com o orçamento que ele já tem, e compara em 7 dias; o pior sai. Teste separado (3 conjuntos, R$ 20 por dia, 2 dias,
   R$ 120) só para serviço novo ou 3 candidatos ou mais, com o "pode" do Jorge.
4. **Criativo se troca pelo agendamento, não pela frequência** (ajuste do Jorge de 12/11/2026, commit 506870c, confirmando 25/10).
   Cansado = na média de 7 dias, o agendamento cai ou o custo por agendamento sobe, contra as semanas anteriores e a régua da marca.
   **Na BMH, enquanto o CRM não medir agendamento por anúncio, vale o custo por conversa.** A frequência só acende a atenção, a partir
   de 2,5 em 7 dias (o guardião avisa em 4); frequência alta com custo bom não troca.
   A revisão de segunda marca "Criativo cansado" quando o custo por conversa da semana fica 30% ou mais acima das 3 semanas
   anteriores do mesmo anúncio, com 3 conversas ou mais em cada lado, e aponta a reserva anotada na `BMH_config` (`meta_reserva`);
   sem reserva, pede reposição na hora (primeiro post publicado, depois gravação).
5. Janela de decisão de 7 dias; verba sobe no máximo 20% por dia, com o "pode".

## Serviço anunciado hoje

| Onde | Serviço | Criativo no ar | Reservas |
|---|---|---|---|
| Meta, campanha de mensagem (`scripts/meta-campanha-mensagens.py`, ainda não criada) | BMH, câmara hiperbárica (geral) | "Presença médica" (p/DRhc0iyjVk3), quando ligar | ver o `saidas/estoque-criativos-AAAA-MM-DD.md` mais recente |

O Google Ads é de pesquisa, com anúncio de texto: não entra no estoque de criativos.

## Dia 25

1. `python3 scripts/estoque-criativos.py` (VPS pelo cofre, ou Mac com `META_ADS_TOKEN`). Sai `saidas/estoque-criativos-AAAA-MM-DD.md` (um por rodada; a conferência da rotina vai no fim desse arquivo):
   cada post dos últimos 12 meses com nota contra a mediana do mesmo formato, tema, travas da legenda e se já foi anúncio.
2. Contar as reservas aptas por serviço anunciado (nota 1,5 ou mais, sem trava que bloqueia). Duas ou mais: estoque cheio, nada a fazer.
   O criativo no ar só sai se estiver cansado pelo critério do item 4 (custo por conversa), nunca só pela frequência.
3. Faltou: primeiro post publicado do tema ainda não usado; não havendo, roteiro novo pelo método do Stanley, junto com a pauta do mês.
4. Mostrar ao Jorge o que entra (link, nota, avisos) antes de usar. **Paciente no vídeo ou na foto o script não vê**: o Jorge confere
   pelo link (só com autorização por escrito). Hashtag na legenda sai editando o post, com o ok dele.

Travas que bloqueiam: preço, estética, depoimento, caso de paciente, celebridade, evento ou data. Só avisam: hashtag, promessa
(aviso do CFM) e pós-operatório genérico (indicação fora da lista UHMS e CFM; o Jorge decide).

## Reserva automática (09/12/2026)

| Peça | Onde | Quando |
|---|---|---|
| Banco de posts | fluxo **BMH · Meta · banco de criativos** (`m0dM5oCPIR8SDYzm`, montador `scripts/n8n/banco-criativos-bmh-0912.py`), tabela **`BMH_criativos_banco`** (`uCcHSZ5f7kZERdTU`): posts da BMH e do Dr. Jorge dos últimos 12 meses, nota de cada um contra a mediana do próprio perfil | segunda 5h50 |
| Tema e papel | webhook "Marca tema" do banco (cabeçalho `X-Chave-Tema`, chave `BANCO_CRIATIVOS_CHAVE_TEMA` no `.env`; na VPS pela rota do cofre `bmh-banco-tema`); com `{"itens": []}` devolve os posts sem tema. Rotina do gerente: `Central_Claude/gerentes/rotinas/bmh-banco-tema.md` | segunda 6h |
| Criação da reserva | fluxo **BMH · Meta · reserva de criativos** (`0smFyjF8xgtollJY`, montador `scripts/n8n/reserva-criativos-bmh-0912.py`; manual `/webhook/bmh-reserva-criativos-27f354c1?modo=ver|validar|criar`) | todo dia 7h10 |
| Troca | guardião **BMH · Meta · guardião diário** (`K4UckCbHkrqr8sc6`; regras em `scripts/n8n/bmh-meta-guardiao-decide.js`, função `reguaMeta`; cópia antes em `dados/n8n-copias/K4UckCbHkrqr8sc6-antes-regua-20261209.json`) | todo dia 7h35 |

- **Temas da BMH:** `hiperbarica e feridas`, `como funciona e seguranca`, `institucional e estrutura`, `outro` (travas: preço, estética,
  depoimento ou caso de paciente, celebridade, evento ou data). Captação usa os dois primeiros; remarketing, os três; posts do Dr. Jorge
  só entram com `hiperbarica e feridas`.
- **Rastreio:** a reserva copia página, Instagram e botão de WhatsApp do anúncio do conjunto, e a mensagem pronta se houver. Na BMH a
  origem do anúncio vem do referral do WhatsApp (id do anúncio e `ctwa_clid`, gravados pelo recebedor oficial), não da mensagem pronta
  (o anúncio de hoje não tem): por isso o que se exige é o mesmo botão de WhatsApp na mesma página. Leva a UTM padrão em `url_tags` e o
  pixel da BMH (`1526867428059043`) em `tracking_specs`.
- **Post do Dr. Jorge sem collab** vira "anúncio sem post" só quando o anúncio do conjunto tem texto para copiar; o de hoje não tem, então
  esses posts ficam de fora (aviso no registro).
- **Régua no guardião (modo real; `meta_regua_modo = simulacao` na `BMH_config` desliga):** captação sai em 1.000 exibições com conversa
  acima da média dos conjuntos de mensagem da BMH (30 dias) e CTR "todos" abaixo de 1%; remarketing sai com conversa acima da média;
  toda semana CTR -30% ou frequência acima de 2,5 = cansou. Ruim: liga a reserva e pausa (sem reserva, pausa mesmo sendo o único).
  Cansou: até R$ 20/dia troca direta, acima troca suave. Só pausa e liga anúncio; o resto do guardião segue proposta.
- **Primeira rodada (09/12):** 164 posts no banco (31 da BMH, 133 do Dr. Jorge), todos com tema; 2 reservas criadas no conjunto
  "BMH · Mensagens WhatsApp · nov/2026 · Presença médica" (reels "E se eu precisar sair da câmara?" e "Começar no momento certo"),
  conferidas no Meta: pausadas, em análise, com UTM, pixel e botão de WhatsApp. Teste do guardião sem aplicar: nenhuma troca hoje.
