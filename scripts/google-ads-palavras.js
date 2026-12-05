#!/usr/bin/env node
/**
 * Planejador de palavras-chave do Google Ads da BMH pela API (KeywordPlanIdeaService), SÓ LEITURA (05/12/2026, ok do Jorge:
 * "puxar mas também para você utilizar como forma de otimização de campanha e estratégias de SEO/GEO").
 * Nunca muda a conta: usa só gaql() e chamar() de scripts/google-ads-ler.js (conta 506-679-8424, autorização do .env).
 * Nunca imprime token. Irmão do scripts/google-ads-palavras.py da Nexo (mesma lógica, regras da BMH).
 *
 *   node --env-file=.env scripts/google-ads-palavras.js ideias   --sementes "oxigenoterapia hiperbárica,câmara hiperbárica" [--url https://...] [--regiao df|brasil]
 *   node --env-file=.env scripts/google-ads-palavras.js metricas --palavras "câmara hiperbárica,hiperbárica preço" [--regiao df|brasil]
 *   node --env-file=.env scripts/google-ads-palavras.js servico  [--grupo "Pós-operatório"] [--campanha 20776450309] [--sem-url]
 *   node --env-file=.env scripts/google-ads-palavras.js seo      --tema "oxigenoterapia hiperbárica" [--url https://hiperbaricabrasilia.com.br/...]
 * Opções comuns: --max 300 (ideias guardadas por consulta), --nome <apelido do arquivo>.
 * Saída: saidas/planejador-palavras/<modo>-<nome>-<data>.csv e .md. Ninguém aplica nada: o .md só propõe.
 *
 * Regiões (ids conferidos em 05/12/2026 pela API geoTargetConstants:suggest): Brasília 1001541 e Distrito Federal 20090 juntos
 * ("df"), Brasil 2076. Idioma português 1014, rede Google Search. A campanha [LEADS] mira o DF e o entorno; fora disso é outra região.
 * O que a BMH não faz vem do CLAUDE.md (travas: indicação só da lista UHMS e CFM, sem tom de estética, sem plantão) e das
 * negativas que a conta já tem. Mudou o serviço, mude as listas abaixo.
 */
const fs = require('fs');
const path = require('path');
const { gaql, chamar } = require('./google-ads-ler.js');

const PASTA = path.dirname(__dirname);
const SAIDA = path.join(PASTA, 'saidas', 'planejador-palavras');
const IDIOMA = 'languageConstants/1014';
const REGIOES = { df: ['geoTargetConstants/1001541', 'geoTargetConstants/20090'], brasil: ['geoTargetConstants/2076'] };
const NOME_REGIAO = { df: 'Brasília e DF', brasil: 'Brasil' };
const CAMPANHA = '20776450309';               // [LEADS][PESQUISA] - BMH (a de pesquisa principal)
const CAMPANHA_CONCORRENTES = '24333599216';  // [PESQUISA] Concorrentes: as palavras dela são nomes de concorrentes

// Listas de classificação (texto sem acento, minúsculo; casa palavra inteira ou frase inteira)
const NAO_FAZEMOS = {
  'venda, aluguel ou câmara em casa (a BMH faz sessões, não vende equipamento)': ['comprar', 'compra', 'venda', 'vende', 'vendo', 'aluguel',
    'alugar', 'locacao', 'fabricante', 'fabrica', 'portatil', 'inflavel', 'caseira', 'domiciliar', 'em casa', 'usada', 'mercado livre', 'olx',
    'cilindro', 'concentrador', 'canula', 'cateter', 'oxigenio domiciliar', 'mascara de oxigenio'],
  'fora da lista aceita (UHMS e CFM): conferir com o Jorge': ['autismo', 'autista', 'fibromialgia', 'alzheimer', 'parkinson', 'paralisia cerebral',
    'esclerose', 'covid', 'long covid', 'anti idade', 'antienvelhecimento', 'longevidade', 'atleta', 'atletas', 'deportistas', 'esporte',
    'performance', 'emagrecer', 'emagrecimento', 'celulite', 'tdah', 'depressao', 'avc'],
  'estética ou bem-estar (trava da BMH)': ['estetica', 'estetico', 'rejuvenescimento', 'rejuvenesce', 'rejuvenescer', 'antes e depois', 'spa',
    'detox', 'beleza', 'harmonizacao', 'botox', 'bem estar', 'relaxar', 'relaxamento'],
  'outra terapia (não é oxigenoterapia hiperbárica)': ['ozonio', 'ozonioterapia', 'laser', 'hipobarica', 'camara hipobarica', 'oxigenio topico', 'caneta'],
  'emprego, curso ou estudo': ['emprego', 'vaga', 'vagas', 'curso', 'concurso', 'salario', 'enfermagem', 'enfermeiro', 'enfermeira', 'tecnico',
    'faculdade', 'residencia', 'pos graduacao', 'especializacao', 'estagio', 'pdf', 'artigo', 'tcc'],
  'veterinário': ['veterinario', 'veterinaria', 'cavalo', 'cavalos', 'cachorro', 'cao', 'pet', 'animal', 'animais', 'equino'],
  'pronto atendimento (a BMH não tem plantão)': ['24 horas', '24h', 'plantao', 'pronto atendimento', 'pronto socorro', 'emergencia', 'urgencia'],
  'gratuito, SUS ou convênio que a BMH não aceita (conferir)': ['sus', 'gratis', 'gratuito', 'gratuita', 'unimed'],
};
const CONFERIR = { mergulho: 'a BMH faz avaliação de aptidão e trata acidente de mergulho no horário da clínica: conferir a intenção' };
const INFORMACIONAL = ['o que e', 'o que significa', 'para que serve', 'como funciona', 'beneficios', 'beneficio', 'indicacoes', 'contraindicacoes',
  'contra indicacoes', 'efeitos colaterais', 'riscos', 'significado', 'defina', 'definicao', 'o que faz', 'wikipedia', 'historia', 'o q e'];
const FORA_DA_REGIAO = ['sao paulo', 'sp', 'rio de janeiro', 'rj', 'belo horizonte', 'bh', 'minas gerais', 'curitiba', 'porto alegre', 'salvador',
  'recife', 'fortaleza', 'manaus', 'belem', 'goiania', 'florianopolis', 'vitoria', 'campinas', 'natal', 'joao pessoa', 'maceio', 'aracaju',
  'teresina', 'sao luis', 'cuiaba', 'campo grande', 'palmas', 'porto velho', 'rio branco', 'macapa', 'boa vista', 'uberlandia', 'ribeirao preto',
  'santos', 'sorocaba', 'londrina', 'joinville', 'anapolis', 'portugal', 'lisboa', 'rio grande do sul', 'santa catarina', 'parana', 'bahia',
  'pernambuco', 'ceara', 'mg', 'rs', 'pr', 'sc', 'ba', 'ce'];
const CONCORRENTES = ['rinnovare', 'oxi hiperbarica', 'oxihiperbarica', 'centro hiperbarico de brasilia', 'infinita hiperbarica', 'hipercure',
  'hiper cure', 'dreschmed', 'oxycamaras', 'oxycamara'];
const PROPRIA = ['bmh', 'brasilia medicina hiperbarica'];   // a marca vai na campanha [TRAFEGO] (grupo Marca), não nas outras
const LOCAL = ['brasilia', 'df', 'distrito federal', 'asa sul', 'asa norte', 'taguatinga', 'aguas claras', 'plano piloto', 'lago sul', 'guara',
  'ceilandia', 'sobradinho', 'gama', 'samambaia', 'perto de mim', 'proximo', 'proxima', 'perto', 'onde fazer', 'onde tem', 'endereco'];
const GENERICOS_MARCA = new Set(['clinica', 'centro', 'hospital', 'instituto', 'medicina', 'oxigenoterapia', 'hiperbarica', 'camara']);

// ---------------------------------------------------------------- texto
const norm = (t) => (t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const tem = (tn, termos) => termos.find((x) => ` ${tn} `.includes(` ${norm(x)} `)) || null;
const sing = (t) => t.split(' ').map((w) => (/(ar|er|or)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w)).join(' ');
function casa(qn, palavra, tipo) {
  const p = sing(norm(palavra)); const q = sing(qn);
  if (tipo === 'EXACT') return q === p;
  if (tipo === 'PHRASE') return ` ${q} `.includes(` ${p} `);
  const qs = new Set(q.split(' ')); return p.split(' ').every((w) => qs.has(w));
}
const slug = (t) => norm(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'consulta';
const rs = (v) => (v == null ? '' : 'R$ ' + v.toFixed(2).replace('.', ','));
const vol = (v) => (v == null ? 'sem dado' : String(v));
const faixaLance = (m) => (m && m.lance_alto != null ? `${rs(m.lance_baixo)} a ${rs(m.lance_alto)}` : '');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- API do Planejador (só leitura)
async function planejador(metodo, corpo) {
  for (let t = 0; t < 5; t++) {
    const r = await chamar(metodo, corpo);
    if (r.status === 200) { await espera(1100); return r.corpo; }   // cerca de 1 pedido por segundo
    if (r.status === 429 || JSON.stringify(r.corpo).includes('RESOURCE_EXHAUSTED')) { await espera(5000 * (t + 1)); continue; }
    throw new Error(`${metodo} recusado (${r.status}): ${JSON.stringify(r.corpo).slice(0, 1200)}`);
  }
  throw new Error(`${metodo}: limite da API (RESOURCE_EXHAUSTED) depois de 5 tentativas`);
}
const base = (regiao) => ({ language: IDIOMA, geoTargetConstants: REGIOES[regiao], keywordPlanNetwork: 'GOOGLE_SEARCH', includeAdultKeywords: false });

function metricasDe(m = {}) {
  const meses = (m.monthlySearchVolumes || []).map((x) => Number(x.monthlySearches || 0));
  let tendencia = '';
  if (meses.length >= 6 && meses.reduce((a, b) => a + b, 0) > 0) {
    const media = meses.reduce((a, b) => a + b, 0) / meses.length; const ult = meses.slice(-3).reduce((a, b) => a + b, 0) / 3;
    const v = Math.round((ult / media - 1) * 100); tendencia = (v >= 0 ? '+' : '') + v + '%';
  }
  return {
    volume: m.avgMonthlySearches != null && m.avgMonthlySearches !== '' ? Number(m.avgMonthlySearches) : null,
    concorrencia: { LOW: 'baixa', MEDIUM: 'média', HIGH: 'alta' }[m.competition] || '', indice: m.competitionIndex || '',
    lance_baixo: m.lowTopOfPageBidMicros ? Number(m.lowTopOfPageBidMicros) / 1e6 : null,
    lance_alto: m.highTopOfPageBidMicros ? Number(m.highTopOfPageBidMicros) / 1e6 : null, tendencia, meses: meses.join('|'),
  };
}

async function ideias(sementes = [], url = null, regiao = 'df', maximo = 300) {
  sementes = sementes.map((s) => s.trim()).filter(Boolean).slice(0, 20);
  const corpo = { ...base(regiao), pageSize: 1000 };
  if (sementes.length && url) corpo.keywordAndUrlSeed = { url, keywords: sementes };
  else if (url) corpo.urlSeed = { url };
  else if (sementes.length) corpo.keywordSeed = { keywords: sementes };
  else throw new Error('faltam sementes ou URL');
  const r = await planejador('generateKeywordIdeas', corpo);
  const saida = new Map((r.results || []).map((x) => [x.text, metricasDe(x.keywordIdeaMetrics)]));
  return new Map([...saida].sort((a, b) => (b[1].volume || 0) - (a[1].volume || 0)).slice(0, maximo));
}

async function historico(palavras, regiao = 'df') {
  const saida = new Map(); palavras = [...new Set(palavras.filter(Boolean))];
  for (let i = 0; i < palavras.length; i += 1000) {
    const corpo = { ...base(regiao), keywords: palavras.slice(i, i + 1000), historicalMetricsOptions: { includeAverageCpc: true } };
    for (const x of (await planejador('generateKeywordHistoricalMetrics', corpo)).results || []) {
      const m = metricasDe(x.keywordMetrics);
      for (const t of [x.text, ...(x.closeVariants || [])]) saida.set(norm(t), m);
    }
  }
  return saida;
}

// ---------------------------------------------------------------- classificação
async function concorrentesDaConta() {
  const lista = [...CONCORRENTES];
  try {
    for (const x of await gaql(`SELECT ad_group_criterion.keyword.text FROM ad_group_criterion WHERE campaign.id = ${CAMPANHA_CONCORRENTES} AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status != 'REMOVED'`)) {
      const p = norm(x.adGroupCriterion.keyword.text).split(' ').filter((w) => !['brasilia', 'df'].includes(w)).join(' ');
      if (p) lista.push(p);
    }
  } catch (e) { /* sem a campanha, fica a lista fixa */ }
  return [...new Set(lista)];
}

function motivoNegativa(t, concorrentes) {
  let c;
  if ((c = tem(t, concorrentes))) return `marca de concorrente (${c})`;
  if ((c = tem(t, PROPRIA))) return `marca da BMH (${c}): fica na campanha de marca`;
  if ((c = tem(t, FORA_DA_REGIAO))) return `fora da região (${c})`;
  for (const [motivo, termos] of Object.entries(NAO_FAZEMOS)) if ((c = tem(t, termos))) return `${motivo} (${c})`;
  if ((c = tem(t, INFORMACIONAL))) return `informacional (${c}): negativa no anúncio, pauta de SEO`;
  return null;
}

function frequenciaDe(textos) {
  const f = {}; for (const t of textos) for (const w of new Set(norm(t).split(' '))) f[w] = (f[w] || 0) + 1; return f;
}
function possivelMarca(t, freq) {
  const w = t.split(' ');
  const comuns = new Set(['de', 'do', 'da', 'dos', 'das', 'em', 'e', 'hiperbarica', 'hiperbarico', 'brasilia', 'df', 'perto', 'mais', 'que', 'para',
    'com', 'particular', 'medica', 'medico', 'especializada', 'oxigenoterapia', 'camara', 'terapia', 'tratamento']);
  for (let i = 0; i < w.length - 1; i++) {
    if (['clinica', 'centro', 'hospital', 'instituto'].includes(w[i]) && (freq[w[i + 1]] || 0) <= 2 && !comuns.has(w[i + 1])) return `${w[i]} ${w[i + 1]}`;
  }
  return null;
}
function motivoConferir(t, freq) {
  for (const [termo, motivo] of Object.entries(CONFERIR)) if (tem(t, [termo])) return motivo;
  const mc = possivelMarca(t, freq); return mc ? `pode ser marca (${mc})` : null;
}

function intencao(t) {
  if (tem(t, LOCAL) || tem(t, FORA_DA_REGIAO)) return 'local';
  if (tem(t, INFORMACIONAL.concat(['o que', 'como', 'quando', 'porque', 'por que', 'qual', 'quais', 'quanto tempo', 'pode', 'normal', 'significa',
    'serve', 'tipos', 'funciona', 'faz mal', 'doi', 'quantas sessoes', 'sessoes', 'cura', 'ajuda']))
    && !tem(t, ['preco', 'valor', 'quanto custa', 'custa', 'convenio', 'plano de saude'])) return 'informacional';
  return 'comercial';   // sem palavra de dúvida: busca do serviço (página de serviço)
}
function tipoPergunta(t) {
  if (tem(t, ['ou', 'vs', 'versus', 'diferenca', 'melhor que'])) return 'comparação';
  if (tem(t, ['melhor', 'onde', 'recomenda', 'indicacao de'])) return 'recomendação';
  if (tem(t, ['o que e', 'para que serve', 'significa', 'o que significa', 'qual a funcao', 'o q e'])) return 'definição';
  if (tem(t, ['como', 'quando', 'quanto tempo', 'precisa', 'pode', 'doi', 'e normal', 'quantas', 'qual', 'quais', 'por que', 'quanto custa', 'funciona'])) return 'como fazer';
  return null;
}
function volumeFaixa(v) { return v == null ? 'sem dado' : v >= 1000 ? 'alto' : v >= 100 ? 'médio' : v >= 20 ? 'baixo' : 'micro'; }

function variante(a, b) {
  if (a._fp !== b._fp || !b._meses) return false;
  const x = sing(norm(a.palavra)).split(' '); const y = sing(norm(b.palavra)).split(' ');
  if ([...x].sort().join(' ') === [...y].sort().join(' ')) return true;
  return x.length === y.length && x.every((p, i) => p === y[i] || (p.length >= 5 && p.slice(0, 5) === y[i].slice(0, 5)));
}
function semVariantes(linhas, campos) {
  const saida = [];
  for (const l of linhas) {
    l._fp = campos.map((c) => l[c]).join('#'); l._meses = l[campos[campos.length - 1]];
    const alvo = saida.find((s) => variante(s, l));
    if (alvo) alvo.variantes = (alvo.variantes ? alvo.variantes + '; ' : '') + l.palavra; else saida.push(l);
  }
  return saida;
}

// ---------------------------------------------------------------- saída
function tabela(cab, linhas) {
  return ['| ' + cab.join(' | ') + ' |', '|' + '---|'.repeat(cab.length), ...linhas.map((l) => '| ' + l.join(' | ') + ' |')].join('\n');
}
const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
const hojeBR = () => hoje().split('-').reverse().join('/');
function gravar(modo, nome, linhas, colunas, md) {
  fs.mkdirSync(SAIDA, { recursive: true });
  // o .gitignore da BMH guarda *leads*.csv (dado de lead): o nome do arquivo não leva essa palavra
  const arq = path.join(SAIDA, `${modo}-${slug(nome).replace(/leads?/g, 'campanha')}-${hoje()}`);
  const cel = (v) => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  fs.writeFileSync(arq + '.csv', [colunas.join(','), ...linhas.map((l) => colunas.map((c) => cel(l[c])).join(','))].join('\n') + '\n');
  fs.writeFileSync(arq + '.md', md.trimEnd() + '\n');
  console.log('gravado:', path.relative(PASTA, arq + '.csv'), 'e .md');
}
const LIMITES = 'Volumes do Planejador: média mensal dos últimos 12 meses, arredondada pelo Google. Em busca de nicho no DF muita busca real ' +
  'aparece como "sem dado" ou 10: é piso, não zero. Lance = faixa do topo da página (baixo e alto) que o Google estima para a região. ' +
  'Concorrência é a do leilão pago, não a do orgânico. API no nível Básico: 15.000 operações por dia.';
const COL_IDEIAS = ['palavra', 'volume', 'concorrencia', 'indice', 'lance_baixo', 'lance_alto', 'tendencia', 'meses'];

// ---------------------------------------------------------------- modos
async function modoIdeias(a) {
  const reg = a.regiao || 'df';
  const r = await ideias((a.sementes || '').split(','), a.url, reg, Number(a.max || 300));
  const linhas = [...r].map(([palavra, m]) => ({ palavra, ...m }));
  const nome = a.nome || a.sementes || a.url;
  const md = `# Planejador: ideias para "${nome}" (${NOME_REGIAO[reg]})\n\n> ${hojeBR()}, \`scripts/google-ads-palavras.js ideias\`. ${LIMITES}\n\n` +
    tabela(['Palavra', 'Volume/mês', 'Concorrência', 'Lance baixo', 'Lance alto', 'Tendência 3 meses'],
      linhas.slice(0, 50).map((l) => [l.palavra, vol(l.volume), l.concorrencia, rs(l.lance_baixo), rs(l.lance_alto), l.tendencia]));
  gravar('ideias', nome, linhas, COL_IDEIAS, md);
  for (const l of linhas.slice(0, 10)) console.log(`  ${vol(l.volume).padStart(8)}  ${l.palavra}  ${faixaLance(l)}`);
}

async function modoMetricas(a) {
  const reg = a.regiao || 'df';
  const pal = (a.palavras || '').split(',').map((p) => p.trim()).filter(Boolean);
  const h = await historico(pal, reg);
  const linhas = pal.map((p) => ({ palavra: p, ...(h.get(norm(p)) || { volume: null }) }));
  const md = `# Planejador: métricas (${NOME_REGIAO[reg]})\n\n> ${hojeBR()}. ${LIMITES}\n\n` +
    tabela(['Palavra', 'Volume/mês', 'Concorrência', 'Lance baixo', 'Lance alto', 'Tendência', '12 meses'],
      linhas.map((l) => [l.palavra, vol(l.volume), l.concorrencia || '', rs(l.lance_baixo), rs(l.lance_alto), l.tendencia || '', l.meses || '']));
  gravar('metricas', a.nome || pal[0], linhas, COL_IDEIAS, md);
  for (const l of linhas) console.log(`  ${vol(l.volume).padStart(8)}  ${l.palavra}`);
}

async function modoServico(a) {
  const camp = a.campanha || CAMPANHA; const alvo = norm(a.grupo || '');
  const grupos = new Map();
  for (const x of await gaql(`SELECT ad_group.id, ad_group.name, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.negative FROM ad_group_criterion WHERE campaign.id = ${camp} AND ad_group.status = 'ENABLED' AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.status = 'ENABLED'`)) {
    const id = x.adGroup.id; const k = x.adGroupCriterion;
    if (!grupos.has(id)) grupos.set(id, { nome: x.adGroup.name, palavras: [], negativas: [], url: '' });
    grupos.get(id)[k.negative ? 'negativas' : 'palavras'].push([k.keyword.text, k.keyword.matchType]);
  }
  for (const x of await gaql(`SELECT ad_group.id, ad_group_ad.ad.final_urls FROM ad_group_ad WHERE campaign.id = ${camp} AND ad_group_ad.status = 'ENABLED'`)) {
    const gr = grupos.get(x.adGroup.id); if (gr && !gr.url) gr.url = (x.adGroupAd.ad.finalUrls || [''])[0];
  }
  const negCamp = (await gaql(`SELECT campaign_criterion.keyword.text, campaign_criterion.keyword.match_type FROM campaign_criterion WHERE campaign.id = ${camp} AND campaign_criterion.negative = TRUE AND campaign_criterion.type = 'KEYWORD'`))
    .map((x) => [x.campaignCriterion.keyword.text, x.campaignCriterion.keyword.matchType]);
  for (const s of await gaql(`SELECT campaign_shared_set.shared_set FROM campaign_shared_set WHERE campaign.id = ${camp} AND campaign_shared_set.status = 'ENABLED'`)) {
    const sid = s.campaignSharedSet.sharedSet.split('/').pop();
    for (const x of await gaql(`SELECT shared_criterion.keyword.text, shared_criterion.keyword.match_type FROM shared_criterion WHERE shared_set.id = ${sid} AND shared_criterion.type = 'KEYWORD'`))
      negCamp.push([x.sharedCriterion.keyword.text, x.sharedCriterion.keyword.matchType]);
  }
  const desemp = new Map();
  for (const x of await gaql(`SELECT ad_group.id, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions FROM keyword_view WHERE campaign.id = ${camp} AND segments.date DURING LAST_30_DAYS`)) {
    const k = x.adGroup.id + '|' + norm(x.adGroupCriterion.keyword.text) + '|' + x.adGroupCriterion.keyword.matchType; const m = x.metrics || {};
    const d = desemp.get(k) || [0, 0, 0, 0];
    d[0] += Number(m.impressions || 0); d[1] += Number(m.clicks || 0); d[2] += Number(m.costMicros || 0) / 1e6; d[3] += Number(m.conversions || 0);
    desemp.set(k, d);
  }
  const concorrentes = await concorrentesDaConta();
  const todas = new Map(); for (const [id, d] of grupos) for (const [p] of d.palavras) todas.set(norm(p), id);
  const escolhidos = [...grupos].filter(([id, d]) => !alvo || norm(d.nome).includes(alvo) || alvo === id);
  if (!escolhidos.length) throw new Error(`nenhum grupo ativo com "${a.grupo}" na campanha ${camp}. Grupos: ${[...grupos.values()].map((d) => d.nome).join(', ')}`);

  const linhas = []; const blocos = []; let topNovas = []; let topNeg = [];
  const chave = (l) => [-(l.volume_df || 0), -(l.volume_brasil || 0)];
  const ord = (a, b) => { const x = chave(a); const y = chave(b); return x[0] - y[0] || x[1] - y[1]; };
  for (const [id, d] of escolhidos) {
    const imp = (p) => d.palavras.filter(([q]) => q === p).reduce((s, [q, tp]) => s + (desemp.get(id + '|' + norm(q) + '|' + tp) || [0])[0], 0);
    const sementes = [...new Set(d.palavras.map(([p]) => p))].sort((x, y) => imp(y) - imp(x)).slice(0, 20);
    const idei = await ideias(sementes, a['sem-url'] ? null : d.url || null, 'df', Number(a.max || 300));
    const hDf = await historico(d.palavras.map(([p]) => p), 'df');
    const hBr = await historico([...idei.keys(), ...d.palavras.map(([p]) => p)], 'brasil');
    const bloco = [`## ${d.nome} (grupo ${id})\n\nPágina: ${d.url || 'sem anúncio ativo'} · sementes: ${sementes.join(', ')}\n`];
    const vistas = new Set(); const atuais = [];
    for (const [p, tipo] of d.palavras) {
      if (vistas.has(norm(p) + tipo)) continue; vistas.add(norm(p) + tipo);
      const m = hDf.get(norm(p)) || {}; const mb = hBr.get(norm(p)) || {}; const e = desemp.get(id + '|' + norm(p) + '|' + tipo) || [0, 0, 0, 0];
      const cpc = e[1] ? e[2] / e[1] : null;
      atuais.push([p, tipo.toLowerCase(), vol(m.volume), vol(mb.volume), faixaLance(m), e[0], e[1], rs(cpc), e[3].toFixed(1).replace('.', ',')]);
      linhas.push({ grupo: d.nome, palavra: p, situacao: 'no grupo', motivo: tipo.toLowerCase(), volume_df: m.volume, volume_brasil: mb.volume,
        concorrencia: m.concorrencia, lance_baixo: m.lance_baixo, lance_alto: m.lance_alto, tendencia: m.tendencia, cliques_30d: e[1],
        cpc_30d: cpc ? cpc.toFixed(2) : null, conversoes_30d: e[3].toFixed(1) });
    }
    bloco.push('**Palavras do grupo** (Planejador e últimos 30 dias)\n\n' + tabela(['Palavra', 'Tipo', 'Vol. Brasília e DF', 'Vol. Brasil', 'Lance topo (DF)', 'Impr. 30d', 'Cliques 30d', 'CPC 30d', 'Conv. 30d'], atuais));
    let novas = []; let negs = []; const outras = []; const conferir = [];
    const freq = frequenciaDe([...idei.keys()]); const doGrupo = new Set(d.palavras.map(([p]) => sing(norm(p))));
    for (const [texto, m] of idei) {
      const t = norm(texto); if (doGrupo.has(sing(t))) continue;
      const mb = hBr.get(t) || {};
      const cobre = (d.palavras.find(([p, tp]) => casa(t, p, tp)) || [null])[0];
      const bloq = ([...d.negativas, ...negCamp].find(([p, tp]) => casa(t, p, tp)) || [null])[0];
      const motivo = motivoNegativa(t, concorrentes); const conf = motivoConferir(t, freq);
      const l = { grupo: d.nome, palavra: texto, volume_df: m.volume, volume_brasil: mb.volume, concorrencia: m.concorrencia, indice: m.indice,
        lance_baixo: m.lance_baixo, lance_alto: m.lance_alto, tendencia: m.tendencia, meses: m.meses, coberta_por: cobre || '', bloqueada_por: bloq || '' };
      if (bloq) Object.assign(l, { situacao: 'já bloqueada', motivo: `negativa "${bloq}"` });
      else if (motivo) { Object.assign(l, { situacao: 'propor negativa', motivo }); negs.push(l); }
      else if (todas.has(t) && todas.get(t) !== id) { Object.assign(l, { situacao: 'em outro grupo', motivo: grupos.get(todas.get(t)).nome }); outras.push(l); }
      else if (conf) { Object.assign(l, { situacao: 'conferir', motivo: conf }); conferir.push(l); }
      else if (cobre) Object.assign(l, { situacao: 'já coberta', motivo: `a palavra "${cobre}" já pega essa busca` });
      else if ((m.volume || 0) > 0 || (mb.volume || 0) > 0) { Object.assign(l, { situacao: 'propor palavra nova', motivo: 'não está no grupo' }); novas.push(l); }
      else Object.assign(l, { situacao: 'sem volume', motivo: '' });
      linhas.push(l);
    }
    novas.sort(ord); negs.sort((a, b) => (!a.coberta_por - !b.coberta_por) || ord(a, b)); conferir.sort(ord);
    novas = semVariantes(novas, ['volume_df', 'volume_brasil', 'meses']); negs = semVariantes(negs, ['volume_df', 'volume_brasil', 'meses']);
    bloco.push('\n**Palavras novas para propor** (não estão no grupo nem são pegas por ele hoje)\n\n' + (novas.length ? tabela(
      ['Palavra', 'Vol. Brasília e DF', 'Vol. Brasil', 'Concorrência', 'Lance topo', 'Tendência'],
      novas.slice(0, 15).map((l) => [l.palavra, vol(l.volume_df), vol(l.volume_brasil), l.concorrencia, faixaLance(l), l.tendencia])) : 'nenhuma'));
    bloco.push('\n**Negativas para propor** (primeiro as que o grupo já aciona hoje)\n\n' + (negs.length ? tabela(
      ['Busca', 'Motivo', 'Aciona hoje pela palavra', 'Vol. Brasília e DF', 'Vol. Brasil'],
      negs.slice(0, 15).map((l) => [l.palavra, l.motivo, l.coberta_por || 'não', vol(l.volume_df), vol(l.volume_brasil)])) : 'nenhuma'));
    const cobertura = [];
    for (const cand of new Set(novas.map((l) => norm(l.palavra)).filter((c) => c.split(' ').length <= 2))) {
      const pegas = novas.filter((l) => casa(norm(l.palavra), cand, 'PHRASE'));
      if (pegas.length >= 3) cobertura.push([cand, pegas.length, pegas.reduce((s, l) => s + (l.volume_df || 0), 0)]);
    }
    cobertura.sort((x, y) => y[2] - x[2] || y[1] - x[1]);
    if (cobertura.length) bloco.push('\n**Frases curtas que pegariam mais buscas novas** (palavra de frase; conferir antes as negativas do grupo): ' +
      cobertura.slice(0, 5).map(([c, n, v]) => `"${c}" pega ${n} das ideias novas (soma DF ${v}/mês)`).join('; '));
    if (conferir.length) bloco.push('\n**Conferir antes de propor**: ' + conferir.slice(0, 10).map((l) => `${l.palavra} (${vol(l.volume_df)}, ${l.motivo})`).join('; '));
    if (outras.length) bloco.push('\n**Já em outro grupo** (não duplicar): ' + outras.slice(0, 10).map((l) => `${l.palavra} (${l.motivo})`).join(', '));
    blocos.push(bloco.join('\n'));
    topNovas = topNovas.concat(novas); topNeg = topNeg.concat(negs);
  }
  const unico = (ls) => { const v = new Set(); return ls.filter((l) => !v.has(norm(l.palavra)) && v.add(norm(l.palavra))); };
  topNovas = unico(topNovas.sort(ord)); topNeg = unico(topNeg.sort((a, b) => (!a.coberta_por - !b.coberta_por) || ord(a, b)));
  const nome = a.nome || (escolhidos.length === 1 ? escolhidos[0][1].nome : `campanha-${camp}`);
  const md = `# Planejador por serviço: ${nome}\n\n> ${hojeBR()}, \`scripts/google-ads-palavras.js servico\`, campanha ${camp}. ` +
    '**Só proposta: nada foi aplicado na conta.** Aplicar só com o "pode" do Jorge. Ideias geradas em Brasília e DF, com o volume do Brasil ao lado. ' +
    `O que a BMH não faz vem do CLAUDE.md (travas) e das negativas da conta; concorrentes, da campanha "Concorrentes" e da lista do script. ${LIMITES}\n\n` +
    '## Resumo\n\n**Top 10 palavras novas**\n\n' + (topNovas.length ? tabela(['Palavra', 'Grupo', 'Vol. Brasília e DF', 'Vol. Brasil', 'Lance topo'],
      topNovas.slice(0, 10).map((l) => [l.palavra, l.grupo, vol(l.volume_df), vol(l.volume_brasil), faixaLance(l)])) : 'nenhuma') +
    '\n\n**Top 10 negativas**\n\n' + (topNeg.length ? tabela(['Busca', 'Grupo', 'Motivo', 'Aciona hoje', 'Vol. Brasília e DF'],
      topNeg.slice(0, 10).map((l) => [l.palavra, l.grupo, l.motivo, l.coberta_por || 'não', vol(l.volume_df)])) : 'nenhuma') +
    '\n\n' + blocos.join('\n\n');
  gravar('servico', nome, linhas, ['grupo', 'palavra', 'variantes', 'situacao', 'motivo', 'coberta_por', 'bloqueada_por', 'volume_df', 'volume_brasil',
    'concorrencia', 'indice', 'lance_baixo', 'lance_alto', 'tendencia', 'meses', 'cliques_30d', 'cpc_30d', 'conversoes_30d'], md);
  console.log('TOP 10 NOVAS'); for (const l of topNovas.slice(0, 10)) console.log(`  ${vol(l.volume_df).padStart(8)} ${vol(l.volume_brasil).padStart(8)}  ${l.palavra}  [${l.grupo}]`);
  console.log('TOP 10 NEGATIVAS'); for (const l of topNeg.slice(0, 10)) console.log(`  ${vol(l.volume_df).padStart(8)}  ${l.palavra}  (${l.motivo}; aciona: ${l.coberta_por || 'não'})`);
}

async function modoSeo(a) {
  const tema = a.tema || ''; const url = a.url || null;
  const sementes = tema.split(',').map((s) => s.trim()).filter(Boolean); const maximo = Number(a.max || 300);
  const br = await ideias(sementes, url, 'brasil', maximo); const lo = await ideias(sementes, url, 'df', maximo);
  const textos = [...new Set([...lo.keys(), ...br.keys()])];
  const hDf = await historico(textos, 'df'); const hBr = await historico(textos, 'brasil');
  const concorrentes = await concorrentesDaConta();
  let linhas = [];
  for (const texto of textos) {
    const t = norm(texto);
    const mb = hBr.get(t) || br.get(texto) || {}; const md = hDf.get(t) || lo.get(texto) || {};
    if (mb.volume == null && md.volume == null) continue;
    let desc = null; let c;
    if ((c = tem(t, concorrentes))) desc = `marca de concorrente (${c})`;
    else if ((c = tem(t, FORA_DA_REGIAO))) desc = null;   // no SEO, outra cidade é só local de outro lugar: fica, marcada como local
    if (!desc) for (const [motivo, termos] of Object.entries(NAO_FAZEMOS)) {
      if (/^(venda|fora da lista|estética|outra terapia|veterinário)/.test(motivo) && (c = tem(t, termos))) { desc = `${motivo} (${c})`; break; }
    }
    linhas.push({ palavra: texto, intencao: intencao(t), pergunta: tipoPergunta(t) || '', volume_df: md.volume, volume_brasil: mb.volume,
      faixa_brasil: volumeFaixa(mb.volume), concorrencia_paga: mb.concorrencia || '', tendencia_brasil: mb.tendencia || '', meses_brasil: mb.meses || '', descartar: desc || '' });
  }
  linhas.sort((x, y) => (!!x.descartar - !!y.descartar) || (y.volume_df || 0) - (x.volume_df || 0) || (y.volume_brasil || 0) - (x.volume_brasil || 0));
  linhas = semVariantes(linhas, ['volume_df', 'volume_brasil', 'meses_brasil']);
  const uteis = linhas.filter((l) => !l.descartar);
  const nome = a.nome || tema || url;
  const tab = (ls) => (ls.length ? tabela(['Busca', 'Vol. Brasília e DF', 'Vol. Brasil', 'Tendência (Brasil)'],
    ls.map((l) => [l.palavra + (l.variantes ? ` (e ${l.variantes.split('; ').length} variantes)` : ''), vol(l.volume_df), vol(l.volume_brasil), l.tendencia_brasil])) : 'nenhuma');
  const partes = [`# Planejador SEO e GEO: ${nome}\n\n> ${hojeBR()}, \`scripts/google-ads-palavras.js seo\`${url ? ' a partir da página ' + url : ''}. ` +
    'Ideias do Brasil e de Brasília e DF juntas, com o volume nos dois. Entra na skill `seo` (Passo 1, demanda: tabela classificada e top 10) e na ' +
    '`geo-citacao` (Passo 2: as perguntas reais viram parte das 20 a 40 perguntas). Intenção e tipo de pergunta são pela regra do script (palavras ' +
    'do texto): conferir antes de pautar. Indicação só da lista aceita (UHMS e CFM): pauta fora dela, só com o Jorge. ' + LIMITES + '\n',
  '## Top 10 para pautar (DF primeiro, depois Brasil)\n\n' + tab(uteis.slice(0, 10))];
  for (const ni of ['local', 'comercial', 'informacional']) {
    const g = uteis.filter((l) => l.intencao === ni); partes.push(`## Intenção ${ni} (${g.length})\n\n` + tab(g.slice(0, 25)));
  }
  const perg = uteis.filter((l) => l.pergunta);
  partes.push('## Perguntas reais para a geo-citacao (Passo 2)\n\n' + (perg.length ? tabela(['Pergunta (busca)', 'Tipo', 'Vol. Brasília e DF', 'Vol. Brasil'],
    perg.slice(0, 40).map((l) => [l.palavra, l.pergunta, vol(l.volume_df), vol(l.volume_brasil)])) : 'nenhuma busca em forma de pergunta'));
  const desc = linhas.filter((l) => l.descartar);
  if (desc.length) partes.push('## Descartadas (a BMH não faz, fora da lista aceita ou concorrente)\n\n' + desc.slice(0, 30).map((l) => `${l.palavra} (${l.descartar})`).join(', '));
  gravar('seo', nome, linhas, ['palavra', 'variantes', 'intencao', 'pergunta', 'volume_df', 'volume_brasil', 'faixa_brasil', 'concorrencia_paga',
    'tendencia_brasil', 'meses_brasil', 'descartar'], partes.join('\n\n'));
  console.log('TOP 10 SEO'); for (const l of uteis.slice(0, 10)) console.log(`  DF ${vol(l.volume_df).padStart(8)} BR ${vol(l.volume_brasil).padStart(8)}  ${l.palavra}  [${l.intencao}]`);
}

function args() {
  const a = { modo: process.argv[2] || '' }; const r = process.argv.slice(3);
  for (let i = 0; i < r.length; i++) if (r[i].startsWith('--')) { const k = r[i].slice(2); a[k] = k === 'sem-url' ? true : r[++i] || ''; }
  return a;
}

if (require.main === module) {
  const a = args();
  const modos = { ideias: modoIdeias, metricas: modoMetricas, servico: modoServico, seo: modoSeo };
  if (!modos[a.modo]) { console.error(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(1); }
  if (a.regiao && !REGIOES[a.regiao]) { console.error('região: ' + Object.keys(REGIOES).join(', ')); process.exit(1); }
  modos[a.modo](a).catch((e) => { console.error('ERRO:', e.message); process.exit(1); });
}
