# Google Ads da BMH · integração

> Criado em 05/12/2026 para guardar as ferramentas da API num lugar só. O histórico da conta (diagnóstico, reorganização,
> custo-alvo, degraus) está em `marketing/campanhas/google-ads-*` e em `saidas/site-novo/andamento.md`.

## Conta e acesso

- Conta **506-679-8424** ("Brasília Medicina Hiperbárica"), sem conta gerente. Autorização no `.env` (`GOOGLE_ADS_OAUTH_CLIENTE`,
  `GOOGLE_ADS_CUSTOMER_ID`, `GOOGLE_ADS_REFRESH_TOKEN`), gravada por `python3 scripts/google-ads-autorizar.py`. Nunca imprimir o token.
- API v25, nível **Básico** (15.000 operações por dia).

## Ferramentas

| O quê | Comando |
|---|---|
| Ler (GAQL) | `node --env-file=.env scripts/google-ads-ler.js "<consulta>"` |
| Orçamento (só com o "pode") | `node --env-file=.env scripts/google-ads-orcamento.js <id do orçamento> <reais por dia>` |
| Custo-alvo (só com o "pode") | `node --env-file=.env scripts/google-ads-lance.js <campanha> <reais>` |
| Planejador de palavras-chave (só leitura) | `node --env-file=.env scripts/google-ads-palavras.js <modo> ...` (abaixo) |

## Planejador de palavras-chave pela API (05/12/2026, ok do Jorge)

`scripts/google-ads-palavras.js` usa o KeywordPlanIdeaService pelo `chamar()` do `google-ads-ler.js`, que recusa mutate: **nunca muda a
conta**. Serve para otimizar a campanha (palavra nova, negativa, lance) e pautar SEO e GEO. **Só propõe:** aplicar, só com o "pode" do Jorge.

| Modo | Comando | O que sai |
|---|---|---|
| Ideias | `node --env-file=.env scripts/google-ads-palavras.js ideias --sementes "a,b" [--url <página>] [--regiao df\|brasil]` | ideias com volume, concorrência, faixa de lance e tendência |
| Métricas | `node --env-file=.env scripts/google-ads-palavras.js metricas --palavras "a,b" [--regiao ...]` | volume médio por mês, concorrência, lance baixo e alto, 12 meses |
| Por serviço | `node --env-file=.env scripts/google-ads-palavras.js servico [--grupo "Pós-operatório"] [--campanha 20776450309]` (sem `--grupo`: todos os grupos ativos da [LEADS]) | por grupo: palavras atuais com volume, faixa de lance e 30 dias (cliques, CPC, conversões); palavras novas; negativas (fora da região, o que a BMH não faz, fora da lista aceita, estética, concorrente, informacional), primeiro as que o grupo já aciona; "conferir" |
| SEO e GEO | `node --env-file=.env scripts/google-ads-palavras.js seo --tema "oxigenoterapia hiperbárica" [--url <página>]` | buscas com volume em Brasília e DF e no Brasil, por intenção (local, comercial, informacional), e as perguntas reais para a `geo-citacao` |

- Saída: `saidas/planejador-palavras/<modo>-<nome>-<data>.csv` e `.md`. Regiões: Brasília `1001541` e DF `20090` juntos, Brasil `2076`
  (conferidas pela API `geoTargetConstants:suggest`); português `1014`; rede Google Search.
- O que a BMH não faz (venda de câmara, equipamento, estética, outra terapia, plantão, veterinário) e o que está fora da lista aceita
  (UHMS e CFM) ficam nas listas do script, tiradas do `CLAUDE.md` e das negativas da conta. "Fora da lista aceita" e Unimed vêm marcados
  para conferir com o Jorge. Concorrentes: lista do script mais as palavras da campanha "Concorrentes".
- **Limites:** nível Básico, 15.000 operações por dia (uma rodada da [LEADS] inteira gasta umas 25 chamadas; o script espera 1 s entre as
  do Planejador e tenta de novo se o Google pedir calma). Busca de nicho no DF tem volume ralo: muita busca real vem como 10 (piso) ou
  "sem dado", por isso a coluna do Brasil vai ao lado. Volume é média de 12 meses, arredondada; concorrência e lance são do leilão pago.
- Intenção e tipo de pergunta saem de regra de palavras do texto: conferir antes de pautar. Primeira prova (05/12/2026): a [LEADS]
  inteira e o tema "oxigenoterapia hiperbárica", em `saidas/planejador-palavras/`.
