# Execução de SEO no site da BMH (05/12/2026)

Aprovado pelo Jorge em 05/12/2026 ("a, c ... pode fazer"). Base: `saidas/seo-lacunas-2026-12-05.md` e `.csv`, `saidas/seo-mapa-de-temas-2026-12-05.md`, e o **Search Console dos últimos 90 dias** (05/09 a 03/12/2026, consulta e página).

**Search Console: a propriedade certa é a de prefixo de URL, `https://hiperbaricabrasilia.com.br/`**, com a conta de serviço do `GOOGLE_SA_JSON` do `.env` (a mesma do `integracoes/painel/coleta.js`). A propriedade de domínio (`sc-domain:hiperbaricabrasilia.com.br`) dá 403. Conferido hoje: 200, 1.644 linhas de consulta e página.

Regras aplicadas: título pelo assunto somado, com o termo que a pessoa usa. **Regra nova do Jorge (05/12):** a home não muda título, H1 nem descrição; página em posição 1 a 3 numa busca de valor não troca título nem H1 (só ganha H2 e texto); posição 4 a 20 pode ajustar o título mantendo o termo que já traz clique; sem dado, só H2 e texto.

Cópia de todas as páginas antes de mexer: `dados/copias-site-2026-12-05/paginas-ANTES.json` (fora do git). Nenhum endereço mudou. Os ids das seções, as classes `bmh-*` e os links de WhatsApp, telefone e mapa ficaram iguais: só o texto dos títulos mudou.

## A) Páginas que já existem

Feito em duas rodadas. Na primeira, troquei o título e o H1 das perguntas frequentes e dos convênios e o H1 de feridas; com a regra nova, **voltei os três** (detalhe na tabela). Estado final conferido pela API (`content.raw` igual ao enviado, título e endereço iguais) e no ar com `?v=<hora>` depois de limpar o cache: as 7 páginas respondem 200, com o Tag Manager e os links de WhatsApp e telefone.

| Página | Posição antes (Search Console, 90 dias) | Título, H1 e descrição | H2 (antes → depois) | Por quê |
|---|---|---|---|---|
| Início `/` (1352) | "camara hiperbarica brasilia" 2,6 (15 cliques); "brasília medicina hiperbárica" 1,8; "hiperbarica" 4,2; "câmara hiperbárica" 4,7; "medicina hiperbárica" 4,3 | **Sem mudança** (regra da home). | "Como funciona" → "Como funciona a oxigenoterapia hiperbárica"; "Quando a hiperbárica é indicada" → "Para que serve a câmara hiperbárica e quando é indicada" | Lacunas "oxigenoterapia" (DF 390) e "para que serve" (BR 720) só no texto. Os H2 mantêm as palavras antigas. |
| Perguntas frequentes (1360) | "câmara hiperbárica" 9,5 (9.372 exibições); "hiperbarica" 9,4; "câmara hiperbárica valor sessão" 8,2; "quantas sessões de hiperbárica são necessárias" 1,2 (5 cliques); "câmara hiperbárica quantas sessões" 2,2 | **Sem mudança no fim.** Primeiro troquei o título SEO ("…para que serve, sessões, valor e convênio") por "…o que é, para que serve, sessões e valor" e o H1 ("Perguntas frequentes sobre a câmara hiperbárica") por "Câmara hiperbárica: o que é, para que serve e perguntas frequentes"; **voltei os dois** porque a página está em 1 a 3 nas buscas de "quantas sessões", que trazem clique. | "O tratamento" → "O que é a câmara hiperbárica e para que serve"; "As sessões" → "Sessões de câmara hiperbárica: quantas, quanto tempo e como é"; "Segurança" → "A câmara hiperbárica é segura? Contraindicações"; "Convênio e agendamento" → "Valor da sessão, convênio e agendamento" | É a página com mais exibição do site, em posição 7 a 10 para os termos grandes: os H2 dão o "o que é", "como funciona" e "valor" que faltavam, sem tocar no título. "Valor" não traz preço (a resposta continua "a recepção informa"). |
| Unidade Asa Sul (1369) | "hiperbarica" 2,8; "câmara hiperbárica" 3,5; "oxigenoterapia hiperbárica" 3,0; "camara hiperbarica brasilia" 5,9 | **Sem mudança** (1 a 3). | "Como é o tratamento na Asa Sul" → "Oxigenoterapia hiperbárica na Asa Sul: como é o tratamento"; "As duas câmaras da Asa Sul" → "Câmara hiperbárica monoplace e multiplace na Asa Sul" | Lacuna "oxigenoterapia hiperbárica" (DF 140) e "medicina/terapia hiperbárica" só no texto. |
| Unidade Taguatinga (1365) | "hiperbarica" 2,6; "câmara hiperbárica" 3,2; "hiperbarica brasilia" 2,1; "oxigenoterapia hiperbárica" 2,9 | **Sem mudança** (1 a 3). | "Como é o tratamento em Taguatinga" → "Oxigenoterapia hiperbárica em Taguatinga: como é o tratamento"; "As câmaras de Taguatinga" → "Câmara hiperbárica individual (monoplace) em Taguatinga" | Mesmo motivo da Asa Sul. Taguatinga só tem câmara individual (o texto já dizia). |
| Feridas que não cicatrizam (1394) | Todas entre 6,6 e 10: "hiperbarica para feridas" 9,0; "curativo hiperbárica" 8,2; "hiperbárica em feridas" 8,1; "tratamento hiperbárico para feridas" 7,8; sem clique por consulta | Título SEO sem mudança. **H1:** "Câmara hiperbárica para feridas que não cicatrizam e pé diabético" → "Câmara hiperbárica para feridas que não cicatrizam e pé diabético: como é o tratamento". Na primeira rodada o H1 tinha virado "…no tratamento de feridas…" e perdia o "para feridas"; **corrigi** para manter o H1 antigo inteiro e só acrescentar. | "Quando a ferida não fecha" → "Ferida que não cicatriza: o que pode estar por trás"; "Como o oxigênio sob pressão ajuda" → "Como a oxigenoterapia hiperbárica ajuda a cicatrização de feridas"; "Quais feridas estão na lista de indicações" → "Pé diabético, escaras e outras feridas da lista de indicações"; "Como é o tratamento na BMH" → "Como é o tratamento hiperbárico de feridas na BMH"; "O que a câmara não é" → "A câmara não substitui o curativo" | Posição 4 a 20: pode acrescentar ("tratamento", "ferida que não cicatriza o que pode ser", "curativo hiperbárico"). |
| Pós-operatório (1359) | "camara hiperbarica pos cirurgia plastica" 5,9; "hiperbarica pos cirurgia plastica" 7,4; "câmara hiperbárica após cirurgia plástica" 5,3 | **Sem mudança** (já tem o termo). | "Quando o cirurgião costuma indicar" → "Quando o cirurgião indica a câmara hiperbárica após a cirurgia plástica"; "Como o oxigênio sob pressão ajuda" → "Como a oxigenoterapia hiperbárica ajuda a cicatrização" | Lacuna "câmara hiperbárica após cirurgia plástica" e "cicatrização ferida cirúrgica". |
| Convênios (1400) | "brasília medicina hiperbárica" 3,0; "bmh asa sul" 1,9; "camara hiperbarica brasilia" 8,6 | **Sem mudança no fim.** Primeiro troquei o H1 ("Convênios atendidos pela BMH em Brasília") por "Câmara hiperbárica pelo convênio em Brasília: os planos atendidos pela BMH"; **voltei** porque a página está em 1 a 3 nas buscas da marca. | "O que o plano costuma pedir" → "O que o plano de saúde costuma pedir para liberar a câmara hiperbárica" | Lacuna "câmara hiperbárica plano de saúde / convênio". |
| Equipe, política, `/indicacao/`, `/instagram/`, `/drjorge/` | | Sem mudança | Sem mudança | `/indicacao/` é a página que abre o WhatsApp: o script de lacunas mandou para ela os termos "para que serve", mas eles foram para a home e as perguntas frequentes. |

Total: **18 H2 e 1 H1 alterados em 7 páginas**, nenhum título SEO nem descrição alterados no estado final. As fontes locais (`site/paginas/fontes/` e `home-v2.html`) foram atualizadas com o mesmo texto e conferidas linha a linha contra o ar (0 diferenças).

**Osteomielite fora das perguntas frequentes:** no site, a osteomielite aparecia só dentro de uma resposta das perguntas frequentes e numa linha da home. Agora ela fica sob o H2 "Para que serve a câmara hiperbárica e quando é indicada" na home e ganha post próprio (C). Não pus "osteomielite" em H2 de página que não fala dela no texto.

## C) Blog (tudo em RASCUNHO, nada publicado)

O WordPress não tinha post, página de blog nem categoria além de "Sem categoria". Montado com o que o tema e o WordPress já têm:

- **Página `/blog/`** (id **1436**, rascunho): molde do site, com um bloco nativo "Loop de consulta" que lista sozinho os posts publicados (lição 40); sem post publicado, mostra "Os primeiros textos estão em preparação". Fonte `site/paginas/fontes/blog.html`. Prévia: https://hiperbaricabrasilia.com.br/?page_id=1436&preview=true
- **Categorias criadas:** Feridas e cicatrização (7), Infecções graves (8), Mergulho (9), Lesões da radioterapia (10). "Sem categoria" ficou como estava.
- **Posts** no mesmo molde das páginas (cabeçalho, rodapé, barra do WhatsApp, cabeçalho e título do Astra desligados), comentários fechados, resumo e título e descrição do SEOPress preenchidos. Fontes em `site/artigos/fontes/`, montados em `site/artigos/`. Conferido pela API: os 7 em `draft`, conteúdo salvo igual ao enviado, e a API pública (sem login) mostra 0 posts e não mostra a página do blog.

| Ordem | Post | id | Categoria | WhatsApp | Prévia (logado no painel) |
|---|---|---|---|---|---|
| 1 | Osteomielite: o que é, como se pega, sintomas e tratamento | 1437 | Infecções graves | pedido | https://hiperbaricabrasilia.com.br/?p=1437&preview=true |
| 2 | Síndrome de Fournier, gangrena e fascite necrosante: o que são e como se tratam | 1438 | Infecções graves | pedido | https://hiperbaricabrasilia.com.br/?p=1438&preview=true |
| 3 | Escara (lesão por pressão): o que é, estágios, prevenção e tratamento | 1439 | Feridas e cicatrização | ferida | https://hiperbaricabrasilia.com.br/?p=1439&preview=true |
| 4 | Curativo e cicatrização de feridas: como a ferida fecha e quando se preocupar | 1440 | Feridas e cicatrização | ferida | https://hiperbaricabrasilia.com.br/?p=1440&preview=true |
| 5 | Úlcera venosa e ferida na perna: o que pode ser e como se trata | 1441 | Feridas e cicatrização | ferida | https://hiperbaricabrasilia.com.br/?p=1441&preview=true |
| 6 | Barotrauma e doença descompressiva no mergulho: o que são, sintomas e tratamento | 1442 | Mergulho | mergulho | https://hiperbaricabrasilia.com.br/?p=1442&preview=true |
| 7 | Osteorradionecrose e radiodermite: lesões da radioterapia e quando a câmara hiperbárica entra | 1443 | Lesões da radioterapia | pedido | https://hiperbaricabrasilia.com.br/?p=1443&preview=true |

Ordem: a do volume do planejador. O Search Console ainda não tem exibição para esses temas (o site não falava deles); a busca vizinha que já aparece é "curativo hiperbárica / hiperbarica para feridas" (cerca de 300 exibições somadas, posição 8 a 9, na página de feridas), que o post 4 e os H2 novos de feridas atendem.

Cada post: resposta direta no topo, definição, causa, quando procurar o médico, tratamento habitual, onde a câmara entra (sempre como complemento, com a força real da evidência), como é na BMH, bloco para o médico que encaminha, 4 ou 5 perguntas e referências. Sem preço, sem promessa, sem foto, sem nome de remédio, sem travessão, sem citar cirurgião ou clínica parceira. Fontes de cada frase: `marketing/conteudo/bmh-blog-primeiros-posts-2026-12-05/fontes.md`. Prévia local olhada em 390 px (título e botão na primeira tela, sem rolagem lateral) e em 1366 px.

Mudança nas ferramentas (para o blog ser mantido como as páginas): `scripts/montar-pagina.js artigos:<nome>` monta o post; `scripts/wp-pagina-html.js enviar ... --tipo post --categorias --resumo` envia como rascunho (nunca publica; mesma trava de `--publicada`).

## Perguntas para o Jorge

1. **Revisão médica dos 7 posts.** As frases marcadas "Jorge" no `fontes.md` não têm resumo que as sustente palavra por palavra (sinais de alerta da osteomielite e da ferida, como se pega a síndrome de Fournier, estágios da escara, primeira e segunda intenção, barotrauma de ouvido fora da câmara). Os posts saíram sem a linha "Revisado por": ela entra com a data da sua revisão.
2. **Úlcera venosa:** a evidência da câmara é um estudo de 16 pessoas. O post diz que não é tratamento de rotina e que entra só em casos selecionados. A BMH quer oferecer para úlcera venosa ou prefere tirar a parte da câmara desse post?
3. **Radiodermite:** a Resolução CFM 1.457 lista "radiodermite" sem separar a aguda da tardia; a diretriz MASCC 2023 não inclui a câmara na aguda. O post diz que a câmara não é para a fase aguda. Confirma?
4. **Fournier e fascite:** a BMH recebe paciente internado em outro hospital para as sessões, ou só depois da alta? O post diz só que a indicação vem da equipe do caso e que a BMH avalia.
5. **Escara e úlcera:** escrevi que a escara com osteomielite embaixo pode ter a câmara como complemento. Confirma?
6. **Publicar:** quando aprovar, publicar a página `/blog/` junto com o primeiro post (o link "Blog" da trilha dos posts aponta para ela), pôr "Blog" no menu e no rodapé, e incluir os posts no `llms.txt`. Quer que o blog entre no menu?
7. **"Sem categoria":** renomear para "Blog" e tirar do mapa do site (lição 40)? Hoje não tem nenhum post nela.

## Problemas

- risco: os H2 novos mudam o texto que o Google lê em 7 páginas que já rankeiam; título, H1 e descrição das páginas em 1 a 3 ficaram como antes, mas é bom comparar as posições no Search Console daqui a 2 a 4 semanas.
- desconhecido: não vi a prévia dos posts dentro do WordPress (precisa estar logado no painel); conferi pela API e pela prévia local com o molde. O tema Astra pode acrescentar algo no post (navegação para o post seguinte, caixa de autor) que só aparece na prévia logada.
- desconhecido: o comportamento das categorias vazias no ar (o WordPress pode mostrar `/category/<nome>/` vazia); não testei o endereço para não deixar o 404 preso no cache (lição 53).
- não feito: dados estruturados dos posts (artigo e perguntas) e a linha "Revisado por": entram na publicação, depois da revisão do Jorge.
- não feito: menu, rodapé, `llms.txt` e pedido de indexação no Search Console e no Bing: só depois de publicar.
