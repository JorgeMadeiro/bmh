#!/usr/bin/env node
/**
 * Cria ou atualiza no n8n os fluxos da BMH, a partir dos arquivos desta pasta:
 *   "BMH · Alerta de falha"                  (fluxo de erro de todos os outros: avisa no Telegram)
 *   "BMH · Painel · grava o dia"             (6h10: Google Ads, Analytics e Search Console → tabelas BMH_*)
 *   "BMH · Painel (página)"                  (/webhook/bmh-painel com login: lê as tabelas e entrega integracoes/painel/pagina.html)
 *   "BMH · iGut · atendimentos do dia"       (3h20: sessões e produzido por dia e unidade)
 *   "BMH · Anúncios · guardião diário"       (7h30: regras do Google Ads; propostas no Telegram com Aplicar/Ignorar)
 *   "BMH · Telegram · botões"                (recebe o Aplicar/Ignorar do robô BMH alertas)
 *   "BMH · Telegram · resumo da manhã"       (8h: ontem e o mês até ontem)
 * Ids de credenciais e tabelas em integracoes/painel/n8n-ids.json; os ids dos fluxos são gravados lá depois de criados.
 * Só mexe em fluxos com nome "BMH · ...". Uso: node --env-file=.env integracoes/painel/n8n/montar.js
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const AQUI = __dirname, RAIZ = path.join(AQUI, '..');
const IDS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'n8n-ids.json'), 'utf8'));
const H = { 'X-N8N-API-KEY': process.env.N8N_API_KEY, 'Content-Type': 'application/json' };
const api = async (rota, metodo, corpo) => { const r = await fetch(process.env.N8N_URL + '/api/v1/' + rota, { method: metodo, headers: H, body: corpo ? JSON.stringify(corpo) : undefined }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(rota + ' ' + r.status + ' ' + JSON.stringify(j).slice(0, 300)); return j; };
const ler = (n) => fs.readFileSync(path.join(AQUI, n), 'utf8');
const C = IDS.credenciais, T = IDS.tabelas;
const cred = (tipo, nome) => ({ [tipo]: { id: C[nome], name: nome } });
const GOOGLE = cred('googleApi', 'BMH · Google (conta de serviço) · Search Console e Analytics');
const ADS = cred('httpCustomAuth', 'BMH · Google Ads (renovação do acesso)');
const LOGIN = cred('httpBasicAuth', 'BMH · Painel (login)');
const TG = cred('telegramApi', 'BMH · Telegram (robô BMH alertas)'), CHAT = '8708228589';
const telegram = (name, texto, extra = {}) => no(name, 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: texto, additionalFields: { appendAttribution: false } }, { credentials: TG, ...extra });
const se = (name, expr) => no(name, 'n8n-nodes-base.if', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
  conditions: [{ id: crypto.randomUUID(), leftValue: expr, rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} });
// todo fluxo da BMH avisa no Telegram quando falha (o próprio alerta não aponta para si)
const ajustes = (extra = {}) => ({ executionOrder: 'v1', timezone: 'America/Sao_Paulo', saveDataErrorExecution: 'all', executionTimeout: 3600, ...(IDS.fluxos?.alerta ? { errorWorkflow: IDS.fluxos.alerta } : {}), ...extra });
let x = 0; const pos = (col, lin) => [col * 260, lin * 180];
// rede: toda chamada HTTP com 3 tentativas a cada 5 s (12/10/2026). Quem não pode repetir (envio a grupo, inserção de
// linha, disparo de outro fluxo) passa retryOnFail: false, porque repetir depois de um tempo esgotado pode duplicar.
const REDE = { retryOnFail: true, maxTries: 3, waitBetweenTries: 5000 };
const no = (name, type, typeVersion, parameters, extra = {}) => ({ id: crypto.randomUUID(), name, type, typeVersion, position: pos(x++, 0), parameters, ...(type === 'n8n-nodes-base.httpRequest' ? REDE : {}), ...extra });
// particular: recebido só com a marca de pago do iGut a partir deste mês (antes a recepção não marcava), 17/11/2026
const PART_DESDE = '2025-01';   // medido em 17/11/2026: nov/24 90% sem a marca, dez/24 25%, de jan/25 em diante 0 a 4%
const codigo = (name, arq, extra = {}) => no(name, 'n8n-nodes-base.code', 2, { jsCode: ler(arq).split('__CREDITO__').join(ler('../../grupos/particular-credito.js')).split('__PART_DESDE__').join(PART_DESDE) }, extra);
const tabela = (nome) => ({ __rl: true, value: T[nome], mode: 'id', cachedResultName: nome });
const COLUNAS = {
  BMH_google_anuncios_dia: { chave: 's', dia: 's', ad_id: 's', campanha: 's', grupo: 's', gasto: 'n', impressoes: 'n', cliques: 'n', contatos: 'n', ligacoes: 'n', atualizado_em: 's' },
  BMH_google_parcela_dia: { chave: 's', dia: 's', campanha: 's', impressoes: 'n', parcela: 'n', perdida_orcamento: 'n', perdida_posicao: 'n' },
  BMH_site_cliques_dia: { chave: 's', dia: 's', canal: 's', fonte: 's', meio: 's', campanha_ads: 's', pagina: 's', tipo: 's', cliques: 'n' },
  BMH_organico_diario: { chave: 's', dia: 's', fonte: 's', metrica: 's', valor: 'n' },
  BMH_horas: { chave: 's', dia: 's', dia_semana: 'n', hora: 'n', cliques: 'n' },
  BMH_igut_dia: { chave: 's', dia: 's', unidade: 's', atendimentos: 'n', pacientes: 'n', valor: 'n' },
  BMH_financeiro_mes: { chave: 's', mes: 's', unidade: 's', convenio: 's', sessoes: 'n', produzido: 'n', faturado: 'n', a_faturar: 'n', recebido: 'n', a_receber: 'n', glosado: 'n', atualizado_em: 's' },
  BMH_financeiro_detalhe: { chave: 's', mes: 's', unidade: 's', convenio: 's', situacao: 's', lote: 's', sessoes: 'n', valor: 'n', glosa: 'n', dias: 's', atualizado_em: 's' },
  BMH_particular_forma: { chave: 's', mes: 's', unidade: 's', forma: 's', valor: 'n', pagamentos: 'n', atualizado_em: 's' },
  BMH_dre_mensal: { chave: 's', mes: 's', grupo: 's', linha: 's', ordem: 'n', valor: 'n', fonte: 's', atualizado_em: 's' },
  BMH_dre_conferidos: { chave: 's', marcado_em: 's' },
  BMH_financeiro_paciente: { chave: 's', mes: 's', unidade: 's', convenio: 's', situacao: 's', lote: 's', paciente_id: 's', paciente: 's', sessoes: 'n', valor: 'n', dias: 's', medicos: 's', atualizado_em: 's' },
  BMH_origem_conversas: Object.fromEntries(['chave', 'telefone_hash', 'primeira_msg_em', 'origem', 'como', 'clique_chave', 'pagina', 'gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ctwa_clid'].map((k) => [k, 's'])),   // origem de cada conversa nova, sem depender do Kommo (22/10/2026)
  BMH_cliques_site: Object.fromEntries(['chave', 'registrado_em', 'pagina', 'botao', 'mensagem_inicio', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'entrada', 'referencia', 'lead_id', 'ligado_em'].map((k) => [k, 's'])),   // clique no WhatsApp do site com gclid e UTM (22/10/2026)
  BMH_conversoes: Object.fromEntries(['chave', 'evento', 'dia', 'paciente_id', 'unidade', 'telefone_hash', 'telefone_hash_sem9', 'telefone_hash_google', 'email_hash', 'enviado_meta', 'enviado_google', 'modo', 'criado_em', 'pagamento'].map((k) => [k, 's'])),   // avaliou e iniciou pelo iGut, em código (22/10/2026)
  BMH_whatsapp_meta: Object.fromEntries(['chave', 'momento', 'dia', 'telefone_hash', 'direcao', 'aparelho', 'tipo', 'texto', 'respondendo', 'apagar_em', 'origem', 'anuncio_id', 'ctwa_clid', 'referral_tipo'].map((k) => [k, 's'])),   // recebedor oficial da Meta (22/10/2026): telefone só em código, texto mascarado, 1 mês
  BMH_nps: Object.fromEntries(['chave', 'paciente_id', 'unidade', 'sessao', 'dia_sessao', 'telefone_hash', 'wamid', 'resposta', 'respondido_em', 'link_enviado_em', 'modo', 'status', 'criado_em'].map((k) => [k, 's'])),   // NPS da 5ª sessão (19/11/2026), sem nome nem celular
  BMH_passagens: Object.fromEntries(['chave', 'paciente_id', 'unidade', 'avaliacao_dia', 'avaliacao_hora', 'telefone_hash', 'contato_id', 'lead_triagem', 'lead_unidade', 'acao', 'modo', 'status', 'detalhe', 'atualizado_em'].map((k) => [k, 's'])),   // passagem da triagem para a unidade (17/11/2026), sem nome nem celular
  BMH_origem_leads: Object.fromEntries(['chave', 'lead_id', 'contato_id', 'frase', 'origem', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'cirurgiao_indicou', 'acao', 'modo', 'recebida_em'].map((k) => [k, 's'])),   // origem do lead pelo Kommo (22/10/2026)
  BMH_confirmacoes: Object.fromEntries(['chave', 'dia', 'paciente_id', 'unidade', 'hora', 'tipo', 'agendamentos', 'telefone_hash', 'wamid', 'resposta', 'respondido_em', 'modo', 'status', 'criado_em'].map((k) => [k, 's'])),   // confirmação da véspera (22/10/2026)
  BMH_diretoria_chave: { chave: 's', token: 's', anterior: 's', dia: 's' },   // chave do dia da lista de pacientes (22/10/2026)
  BMH_diretoria_pedido: { chave: 's', pedido: 's' },   // hora (ms) do último toque em "Atualizar agora" (trava para todos, 20/10/2026)
  BMH_prazo_recebimento: { chave: 's', mes: 's', unidade: 's', convenio: 's', valor_pago: 'n', dias_x_valor: 'n', sessoes_pagas: 'n', atualizado_em: 's' },
  BMH_operacao_camconv: { chave: 's', dia: 's', unidade: 's', camara: 's', convenio: 's', agendadas: 'n', atendidas: 'n', faltas: 'n', cobradas: 'n', atualizado_em: 's' },   // 22/10/2026: câmara × convênio
  BMH_operacao_camara: { chave: 's', dia: 's', unidade: 's', camara: 's', agendadas: 'n', atendidas: 'n', faltas: 'n', cobradas: 'n', lugares: 'n', atualizado_em: 's' },   // 22/10/2026: mono × multi na Operação
  BMH_operacao_conv: { chave: 's', dia: 's', unidade: 's', convenio: 's', agendadas: 'n', atendidas: 'n', faltas: 'n', cobradas: 'n', avaliacoes_agendadas: 'n', avaliacoes_feitas: 'n', atualizado_em: 's' },   // 20/10/2026: filtro de convênio na Operação
  BMH_operacao_dia: { chave: 's', dia: 's', unidade: 's', agendadas: 'n', atendidas: 'n', faltas: 'n', cobradas: 'n', lugares: 'n', avaliacoes_agendadas: 'n', avaliacoes_feitas: 'n', atualizado_em: 's' },
  BMH_radar_paginas: { chave: 's', nome: 's', hash: 's', texto: 's', visto_em: 's' },
  BMH_radar_itens: { chave: 's', fonte: 's', titulo: 's', visto_em: 's' },
  BMH_vigia: { chave: 's', nome: 's', ultima_vez: 's', max_horas: 'n', avisado_em: 's' },
  BMH_avaliacoes_google: { chave: 's', codigo: 's', review_name: 's', unidade: 's', estrelas: 'n', avaliada_em: 's', sugestao: 's', status: 's', message_id: 's', decidido_por: 's', publicada: 's', atualizado_em: 's' },
  BMH_guardiao_registro: Object.fromEntries(['chave', 'data', 'regra', 'plataforma', 'tipo', 'alvo_id', 'alvo', 'acao', 'valor_antes', 'valor_novo', 'modo', 'resultado', 'detalhe'].map((k) => [k, 's'])),
};
const grava = (name, nome) => no(name, 'n8n-nodes-base.dataTable', 1.1, {
  operation: 'upsert', dataTableId: tabela(nome), filters: { conditions: [{ keyName: 'chave', keyValue: '={{ $json.chave }}' }] },
  columns: { mappingMode: 'defineBelow', value: Object.fromEntries(Object.keys(COLUNAS[nome]).map((k) => [k, `={{ $json.${k} }}`])), matchingColumns: [],
    schema: Object.entries(COLUNAS[nome]).map(([k, t]) => ({ id: k, displayName: k, required: false, defaultMatch: false, display: true, type: t === 'n' ? 'number' : 'string', readOnly: false, removed: false })) },
  options: {} });
const le = (name, nome, extra = {}) => no(name, 'n8n-nodes-base.dataTable', 1.1, { operation: 'get', dataTableId: tabela(nome), returnAll: true }, { alwaysOutputData: true, executeOnce: true, ...extra });
// BMH_whatsapp_meta recebe linha nova a todo momento: a leitura em páginas às vezes falha com "result count changed during
// pagination" (25/11/2026, 4 avisos falsos no Telegram). Nova tentativa antes de virar alerta.
const leMensagens = () => le('Mensagens (tabela)', 'BMH_whatsapp_meta', REDE);
const http = (name, url, corpoExpr, extra = {}) => no(name, 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url, authentication: 'predefinedCredentialType', nodeCredentialType: 'googleApi', sendBody: true, specifyBody: 'json', jsonBody: corpoExpr, options: { timeout: 120000 } },
  { credentials: GOOGLE, executeOnce: true, alwaysOutputData: true, onError: 'continueRegularOutput', ...extra });
const liga = (cx, de, para) => { (cx[de] ||= { main: [[]] }).main[0].push({ node: para, type: 'main', index: 0 }); };
const GA4 = 'https://analyticsdata.googleapis.com/v1beta/properties/418169293:runReport';
const datas = "dateRanges: [{ startDate: $('Quais dias').first().json.ini, endDate: $('Quais dias').first().json.fim }]";

// ---------------- fluxo 1: grava o dia ----------------
function fluxoGrava() {
  x = 0;
  const n = {
    agenda: no('Todo dia às 6h10', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '10 6 * * *' }] } }),
    manual: no('Manual', 'n8n-nodes-base.webhook', 2, { path: 'bmh-painel-grava', options: {} }, { webhookId: crypto.randomUUID() }),
    dias: codigo('Quais dias', 'quais-dias.js'),
    token: no('Google Ads · renova o acesso', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://oauth2.googleapis.com/token', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', sendBody: true, contentType: 'json', specifyBody: 'json', jsonBody: '{}', options: {} }, { credentials: ADS, executeOnce: true }),
    ads: codigo('Google Ads · anúncios', 'ads-anuncios.js'),
    gravaAds: grava('Grava anúncios', 'BMH_google_anuncios_dia'),
    parc: codigo('Google Ads · parcela', 'ads-parcela.js'),
    gravaParc: grava('Grava parcela', 'BMH_google_parcela_dia'),
    gaCli: http('Analytics · cliques', GA4, "={{ JSON.stringify({ " + datas + ", dimensions: [{ name: 'date' }, { name: 'sessionDefaultChannelGroup' }, { name: 'sessionSource' }, { name: 'sessionMedium' }, { name: 'sessionGoogleAdsCampaignName' }, { name: 'landingPage' }, { name: 'linkDomain' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: 'click' } } }, limit: 100000 }) }}"),
    gaVis: http('Analytics · visitas por canal', GA4, "={{ JSON.stringify({ " + datas + ", dimensions: [{ name: 'date' }, { name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'sessions' }], limit: 100000 }) }}"),
    gaHor: http('Analytics · horas', GA4, "={{ JSON.stringify({ " + datas + ", dimensions: [{ name: 'date' }, { name: 'dayOfWeek' }, { name: 'hour' }, { name: 'linkDomain' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: 'click' } } }, limit: 100000 }) }}"),
    gsc: http('Search Console · por dia', 'https://www.googleapis.com/webmasters/v3/sites/https%3A%2F%2Fhiperbaricabrasilia.com.br%2F/searchAnalytics/query', "={{ JSON.stringify({ startDate: $('Quais dias').first().json.ini, endDate: $('Quais dias').first().json.fim, dimensions: ['date'], rowLimit: 1000 }) }}"),
    site: codigo('Monta site', 'monta-site.js'), gravaSite: grava('Grava site', 'BMH_site_cliques_dia'),
    org: codigo('Monta orgânico', 'monta-organico.js'), gravaOrg: grava('Grava orgânico', 'BMH_organico_diario'),
    hor: codigo('Monta horas', 'monta-horas.js'), gravaHor: grava('Grava horas', 'BMH_horas'),
    // Perfil da Empresa no Google (aprovado em 14/10/2026): mesma autorização do Google Ads (tem business.manage)
    perfis: no('Perfis do Google', 'n8n-nodes-base.code', 2, { jsCode: "return [{ unidade: 'Asa Sul', fonte: 'perfil_google_asa_sul', id: '15026912528968655315' }, { unidade: 'Taguatinga', fonte: 'perfil_google_taguatinga', id: '6381458115148112648' }].map((json) => ({ json }));" }),
    perfil: no('Perfil do Google · números', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET',
      url: "={{ (() => { const q = $('Quais dias').first().json, a = q.ini.split('-').map(Number), b = q.fim.split('-').map(Number); return 'https://businessprofileperformance.googleapis.com/v1/locations/' + $json.id + ':fetchMultiDailyMetricsTimeSeries?' + ['CALL_CLICKS', 'BUSINESS_DIRECTION_REQUESTS', 'WEBSITE_CLICKS', 'BUSINESS_CONVERSATIONS', 'BUSINESS_IMPRESSIONS_MOBILE_SEARCH', 'BUSINESS_IMPRESSIONS_DESKTOP_SEARCH', 'BUSINESS_IMPRESSIONS_MOBILE_MAPS', 'BUSINESS_IMPRESSIONS_DESKTOP_MAPS'].map((m) => 'dailyMetrics=' + m).join('&') + '&dailyRange.startDate.year=' + a[0] + '&dailyRange.startDate.month=' + a[1] + '&dailyRange.startDate.day=' + a[2] + '&dailyRange.endDate.year=' + b[0] + '&dailyRange.endDate.month=' + b[1] + '&dailyRange.endDate.day=' + b[2]; })() }}",
      sendHeaders: true, headerParameters: { parameters: [{ name: 'Authorization', value: "={{ 'Bearer ' + $('Google Ads · renova o acesso').first().json.access_token }}" }] }, options: { timeout: 60000 } }, { onError: 'continueRegularOutput', alwaysOutputData: true }),
    montaPerfil: codigo('Monta perfil do Google', 'perfil-google.js', { executeOnce: true }), gravaPerfil: grava('Grava perfil do Google', 'BMH_organico_diario'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Painel · grava o dia\n**Traz:** Google Ads, Analytics, Search Console e Perfil do Google (últimos 28 dias)\n**Envia:** tabelas BMH_* do painel de anúncios\n**Limites:** só números; regrava a janela (não duplica); nada de paciente\n\nTodo dia às 6h10 regrava os últimos 28 dias (o Google ainda ajusta conversões). Manual: /webhook/bmh-painel-grava?dias=N ou ?desde=AAAA-MM-DD&ate=AAAA-MM-DD (blocos de até 90 dias).\nTabelas BMH_*; a página (BMH · Painel) só lê. Perfil do Google (ligações, rotas, cliques no site, exibições) por unidade e somado em BMH_organico_diario, fonte perfil_google*. Código em integracoes/painel/n8n/ no workspace da BMH. Só números, sem dado de paciente.', width: 520, height: 240 }),
  };
  const cx = {};
  liga(cx, n.agenda.name, n.dias.name); liga(cx, n.manual.name, n.dias.name);
  liga(cx, n.dias.name, n.token.name); liga(cx, n.token.name, n.ads.name); liga(cx, n.ads.name, n.gravaAds.name); liga(cx, n.token.name, n.parc.name); liga(cx, n.parc.name, n.gravaParc.name);
  liga(cx, n.dias.name, n.gaCli.name); liga(cx, n.gaCli.name, n.gaVis.name); liga(cx, n.gaVis.name, n.gaHor.name); liga(cx, n.gaHor.name, n.gsc.name);
  for (const [a, b] of [[n.site, n.gravaSite], [n.org, n.gravaOrg], [n.hor, n.gravaHor]]) { liga(cx, n.gsc.name, a.name); liga(cx, a.name, b.name); }
  for (const [a, b] of [[n.token, n.perfis], [n.perfis, n.perfil], [n.perfil, n.montaPerfil], [n.montaPerfil, n.gravaPerfil]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Painel · grava o dia', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'all' }) };
}

// ---------------- fluxo 3: iGut ----------------
function fluxoIgut() {
  x = 0;
  const IGUT = cred('httpCustomAuth', 'BMH · iGut (acesso)');
  const n = {
    agenda: no('Todo dia às 3h20', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '20 3 * * *' }] } }),
    manual: no('Manual', 'n8n-nodes-base.webhook', 2, { path: 'bmh-igut-dia', options: {} }, { webhookId: crypto.randomUUID() }),
    dias: codigo('Quais dias', 'igut-quais-dias.js'),
    igut: no('iGut · produção', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.igut.med.br/v2/businessintelligences/producao', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ 'Agendamento.data': $('Quais dias').first().json.ini, 'Agendamento.data_fim': $('Quais dias').first().json.fim }) }}", options: { timeout: 180000 } }, { credentials: IGUT, executeOnce: true }),
    monta: codigo('Monta atendimentos', 'igut-monta.js'),
    grava: grava('Grava atendimentos', 'BMH_igut_dia'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · iGut · atendimentos do dia\n**Traz:** atendimentos do dia no iGut\n**Envia:** BMH_igut_dia\n**Limites:** só totais, sem nome de paciente\n\nTodo dia às 3h20 regrava os últimos 7 dias: sessões realizadas e pacientes distintos por dia e unidade (produção do iGut; linhas de faturamento não contam). Só contagens, sem nome nem id de paciente. Manual: /webhook/bmh-igut-dia?dias=N ou ?desde&ate. Alimenta "Atendidos no iGut" do painel.', width: 520, height: 200 }),
  };
  const cx = {};
  liga(cx, n.agenda.name, n.dias.name); liga(cx, n.manual.name, n.dias.name); liga(cx, n.dias.name, n.igut.name); liga(cx, n.igut.name, n.monta.name); liga(cx, n.monta.name, n.grava.name);
  return { name: 'BMH · iGut · atendimentos do dia', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- fluxo 4: guardião ----------------
function fluxoGuardiao() {
  x = 0;
  const n = {
    agenda: no('Todo dia às 7h30', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '30 7 * * *' }] } }),
    manual: no('Manual', 'n8n-nodes-base.webhook', 2, { path: 'bmh-guardiao', options: {} }, { webhookId: crypto.randomUUID() }),
    quando: codigo('Quando', 'guardiao-quando.js'),
    config: le('Config', 'BMH_config'),
    token: no('Google · renova o acesso', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://oauth2.googleapis.com/token', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', sendBody: true, contentType: 'json', specifyBody: 'json', jsonBody: '{}', options: {} }, { credentials: ADS, executeOnce: true }),
    decide: codigo('Decide', 'guardiao-decide.js'),
    aplica: codigo('Aplica (só no modo real)', 'guardiao-aplica.js'),
    registro: codigo('Prepara o registro', 'guardiao-registro.js'),
    grava: grava('Registra', 'BMH_guardiao_registro'),
    tg: codigo('Monta as mensagens', 'guardiao-telegram.js'),
    temBotao: se('Tem botão?', '={{ $json.botoes }}'),
    comBotao: no('Telegram · proposta', 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: '={{ $json.texto }}', additionalFields: { appendAttribution: false }, replyMarkup: 'inlineKeyboard',
      inlineKeyboard: { rows: [{ row: { buttons: [{ text: '✅ Aplicar', additionalFields: { callback_data: '=gd:{{ $json.id }}:a' } }, { text: '⏭️ Ignorar', additionalFields: { callback_data: '=gd:{{ $json.id }}:i' } }] } }] } }, { credentials: TG }),
    semBotao: telegram('Telegram · aviso', '={{ $json.texto }}'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Anúncios · guardião diário\n**Traz:** Google Ads (3 dias e o mês)\n**Envia:** propostas no Telegram com Aplicar/Ignorar; aplica só pausa ou orçamento menor\n**Limites:** nunca sobe verba; respeita o teto do mês; concorrentes fora até 05/11\n\nTodo dia às 7h30, só Google Ads (adaptado do guardião da Nexo). Regras: R$ 40 em 3 dias sem contato → pausa o grupo; orçamento que leva o mês acima do teto (BMH_config teto_mes) → corta na proporção; teto atingido → pausa; anúncio reprovado e alteração de outra pessoa → avisa. Modo por regra em BMH_config: guardiao_modo_teto e guardiao_modo_pausa (simulacao | real). Manual: /webhook/bmh-guardiao?teste=1 (não grava nem aplica). O painel mostra os 3 últimos dias. No Telegram (robô BMH alertas): avisos numa mensagem e cada proposta com Aplicar/Ignorar (fluxo BMH · Telegram · botões).', width: 560, height: 260 }),
  };
  const cx = {};
  liga(cx, n.agenda.name, n.quando.name); liga(cx, n.manual.name, n.quando.name);
  for (const [a, b] of [[n.quando, n.config], [n.config, n.token], [n.token, n.decide], [n.decide, n.aplica], [n.aplica, n.registro], [n.registro, n.grava], [n.aplica, n.tg], [n.tg, n.temBotao]]) liga(cx, a.name, b.name);
  cx[n.temBotao.name] = { main: [[{ node: n.comBotao.name, type: 'main', index: 0 }], [{ node: n.semBotao.name, type: 'main', index: 0 }]] };
  return { name: 'BMH · Anúncios · guardião diário', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'all' }) };
}

// ---------------- fluxo 2: página ----------------
function fluxoPagina() {
  x = 0;
  const html = fs.readFileSync(path.join(RAIZ, 'pagina.html'), 'utf8');
  if (!html.includes('/*__DADOS__*/null')) throw new Error('pagina.html sem o marcador de dados');
  if (html.includes('{' + '{')) throw new Error('pagina.html tem duas chaves seguidas: o n8n ia tratar como expressão');
  const corpo = '=' + html.replace('/*__DADOS__*/null', () => "{{ JSON.stringify($json).replace(/</g, '\\\\u003c') }}");
  const n = {
    painel: no('Painel', 'n8n-nodes-base.webhook', 2, { path: 'bmh-painel', authentication: 'basicAuth', responseMode: 'responseNode', options: {} }, { webhookId: crypto.randomUUID(), credentials: LOGIN }),
    config: le('Config', 'BMH_config' in T ? 'BMH_config' : 'BMH_config'),
    periodo: codigo('Qual período', 'qual-periodo.js'),
    ads: le('Anúncios (tabela)', 'BMH_google_anuncios_dia'), parc: le('Parcela (tabela)', 'BMH_google_parcela_dia'), site: le('Site · cliques (tabela)', 'BMH_site_cliques_dia'),
    org: le('Orgânico (tabela)', 'BMH_organico_diario'), hor: le('Horas (tabela)', 'BMH_horas'), igut: le('iGut (tabela)', 'BMH_igut_dia'), guard: le('Guardião (tabela)', 'BMH_guardiao_registro'),
    meta: le('Meta (tabela)', 'BMH_meta_anuncios_dia'),
    metaX: le('Meta extras (tabela)', 'BMH_meta_extra_dia'),   // conexão, visitas ao perfil e otimização (08/12/2026)
    conv: le('Conversas (tabela)', 'BMH_origem_conversas'), evt: le('Conversões (tabela)', 'BMH_conversoes'),   // funil comercial (19/11/2026)
    pacs: le('Pacientes (tabela)', 'BMH_financeiro_paciente'),   // tratamentos e sessões por paciente (01/12/2026)
    oper: le('Operação (tabela)', 'BMH_operacao_dia'),   // avaliações agendadas e realizadas (19/11/2026)   // gravada às 6h05 por "BMH · Meta · números do dia" (0FskpyELgh7nBqF0), desde 01/10/2026
    // leads que chegam no funil Triagem e conversão do Kommo (19/11/2026): aceitos e não triados, e os contatos deles (texto, 5 por segundo)
    kL: no('Kommo · leads da triagem', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: 'https://bmh.kommo.com/api/v4/leads', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendQuery: true, specifyQuery: 'keypair',
      queryParameters: { parameters: [{ name: 'with', value: 'contacts' }, { name: 'limit', value: '250' }, { name: 'filter[pipeline_id][0]', value: '14783287' }, { name: 'filter[created_at][from]', value: String(Date.parse('2026-11-17T18:20:00-03:00') / 1000) }] },
      options: { pagination: { pagination: { parameters: { parameters: [{ type: 'qs', name: 'page', value: '={{ $pageCount + 1 }}' }] }, paginationCompleteWhen: 'receiveSpecificStatusCodes', statusCodesWhenComplete: '204', limitPagesFetched: true, maxRequests: 40, requestInterval: 300 } } } },
      { credentials: cred('httpHeaderAuth', 'BMH · Kommo (token)'), executeOnce: true, alwaysOutputData: true }),
    kU: no('Kommo · não triados', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: 'https://bmh.kommo.com/api/v4/leads/unsorted', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendQuery: true, specifyQuery: 'keypair',
      queryParameters: { parameters: [{ name: 'limit', value: '250' }, { name: 'filter[pipeline_id]', value: '14783287' }] },
      options: { pagination: { pagination: { parameters: { parameters: [{ type: 'qs', name: 'page', value: '={{ $pageCount + 1 }}' }] }, paginationCompleteWhen: 'receiveSpecificStatusCodes', statusCodesWhenComplete: '204', limitPagesFetched: true, maxRequests: 20, requestInterval: 300 } } } },
      { credentials: cred('httpHeaderAuth', 'BMH · Kommo (token)'), executeOnce: true, alwaysOutputData: true }),
    kQ: no('Contatos a buscar (Kommo)', 'n8n-nodes-base.code', 2, { jsCode: "const corpo = (j) => { if (j && j._embedded) return j; try { return j && typeof j.data === 'string' && j.data ? JSON.parse(j.data) : {}; } catch (e) { return {}; } };\nconst ids = new Set();\nfor (const p of $('Kommo · leads da triagem').all()) for (const l of (corpo(p.json)._embedded?.leads || [])) for (const c of (l._embedded?.contacts || [])) ids.add(c.id);\nfor (const p of $('Kommo · não triados').all()) for (const u of (corpo(p.json)._embedded?.unsorted || [])) for (const c of (u._embedded?.contacts || [])) ids.add(c.id);\nconst t = [...ids], out = []; for (let i = 0; i < t.length; i += 200) out.push({ json: { qs: t.slice(i, i + 200).map((id) => 'filter[id][]=' + id).join('&') } });\nreturn out.length ? out : [{ json: { qs: 'filter[id][]=0' } }];" }, { executeOnce: true }),
    kC: no('Kommo · contatos', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: "={{ 'https://bmh.kommo.com/api/v4/contacts?limit=250&' + $json.qs }}", authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
      options: { batching: { batch: { batchSize: 5, batchInterval: 1000 } } } }, { credentials: cred('httpHeaderAuth', 'BMH · Kommo (token)'), alwaysOutputData: true }),
    monta: no('Monta os dados', 'n8n-nodes-base.code', 2, { jsCode: ler('monta-os-dados.js').replace('/*__SHA256__*/', ler('../../comum/sha256.js')) }),
    json: no('Pede JSON?', 'n8n-nodes-base.if', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: "={{ $('Painel').first().json.query.formato }}", rightValue: 'json', operator: { type: 'string', operation: 'equals' } }] }, options: {} }),
    entregaJson: no('Entrega os dados (JSON)', 'n8n-nodes-base.respondToWebhook', 1.1, { respondWith: 'firstIncomingItem', options: { responseHeaders: { entries: [{ name: 'Cache-Control', value: 'no-store' }] } } }),
    entrega: no('Entrega a página', 'n8n-nodes-base.respondToWebhook', 1.1, { respondWith: 'text', responseBody: corpo, options: { responseHeaders: { entries: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }, { name: 'Cache-Control', value: 'no-store' }] } } }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Painel (página)\n**Traz:** tabelas do painel\n**Envia:** a página do painel, com login\n**Limites:** só lê\n\nPágina do painel da BMH, igual à da Nexo (fluxo bKst8atLrI4rB2DM). Login: credencial "BMH · Painel (login)". ?formato=json devolve só os dados.\nLê as tabelas BMH_* gravadas às 6h10 (BMH · Painel · grava o dia). Página e código em integracoes/painel/ no workspace da BMH (montar.js reenvia).', width: 520, height: 200 }),
  };
  const cx = {};
  const ordem = [n.painel, n.config, n.periodo, n.ads, n.parc, n.site, n.org, n.hor, n.igut, n.guard, n.meta, n.metaX, n.conv, n.evt, n.pacs, n.oper, n.kL, n.kU, n.kQ, n.kC, n.monta, n.json];
  for (let i = 0; i < ordem.length - 1; i++) liga(cx, ordem[i].name, ordem[i + 1].name);
  cx[n.json.name] = { main: [[{ node: n.entregaJson.name, type: 'main', index: 0 }], [{ node: n.entrega.name, type: 'main', index: 0 }]] };
  return { name: 'BMH · Painel (página)', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- fluxo 5: alerta de falha ----------------
// Precisa estar ATIVO (esteve desligado de 08 a 12/10/2026 e nenhum alerta saiu). Grava em BMH_falhas (só fluxo, etapa e
// mensagem mascarada) e avisa no Telegram em HTML. Não guarda execução com sucesso: ela traria o erro cru, sem máscara.
function fluxoAlerta() {
  x = 0;
  const COL = ['quando', 'fluxo', 'fluxo_id', 'etapa', 'erro', 'execucao'];
  const n = {
    gatilho: no('Quando um fluxo da BMH falhar', 'n8n-nodes-base.errorTrigger', 1, {}),
    monta: codigo('Monta o alerta', 'alerta-falha.js'),
    registra: no('Registra a falha', 'n8n-nodes-base.dataTable', 1.1, { operation: 'insert', dataTableId: tabela('BMH_falhas'),
      columns: { mappingMode: 'defineBelow', value: Object.fromEntries(COL.map((k) => [k, `={{ $json.${k} }}`])), matchingColumns: [],
        schema: COL.map((k) => ({ id: k, displayName: k, required: false, defaultMatch: false, display: true, type: 'string', readOnly: false, removed: false })) }, options: {} },
      { alwaysOutputData: true, onError: 'continueRegularOutput' }),
    falhas: no('Falhas da BMH (tabela)', 'n8n-nodes-base.dataTable', 1.1, { operation: 'get', dataTableId: tabela('BMH_falhas'), returnAll: true }, { alwaysOutputData: true }),
    agrupa: codigo('Agrupa as repetidas', 'alerta-agrupa.js'),
    avisa_se: se('Avisa agora?', "={{ $('Agrupa as repetidas').first().json.enviar }}"),
    envia: no('Avisa no Telegram', 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: "={{ $('Agrupa as repetidas').first().json.texto }}", additionalFields: { appendAttribution: false, parse_mode: 'HTML' } }, { credentials: TG, ...REDE }),
    // 09/12/2026: mesma falha em 6 h vira um aviso só; a cada 30 min confere quem voltou (conta pela BMH_falhas)
    agenda: no('A cada 30 min (voltou?)', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '13,43 * * * *' }] } }),
    falhas_dias: no('Falhas dos últimos dias', 'n8n-nodes-base.dataTable', 1.1, { operation: 'get', dataTableId: tabela('BMH_falhas'), returnAll: true }, { alwaysOutputData: true }),
    voltou: codigo('Quem voltou?', 'alerta-voltou.js'),
    envia_voltou: no('Avisa que voltou', 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: '={{ $json.texto }}', additionalFields: { appendAttribution: false, parse_mode: 'HTML' } }, { credentials: TG, ...REDE }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Alerta de falha\n**Traz:** a falha de qualquer fluxo BMH\n**Envia:** aviso no Telegram e linha em BMH_falhas\n**Limites:** mascara telefone, CPF e e-mail; não refaz nada; mesma falha (fluxo, etapa e erro) dentro de 6 h vira um aviso só, com resumo a cada 6 h e aviso de \"voltou\" (desde 09/12/2026; conta pela própria BMH_falhas)\n\nÉ o fluxo de erro (Configurações → Error workflow) de todos os fluxos da BMH. Quando um falha: grava em **BMH_falhas** (fluxo, etapa, mensagem do erro, número da execução) e avisa no Telegram (robô BMH alertas, chat privado do Jorge).\n\n**Sem dado de paciente:** e-mail, CPF, telefone e números longos viram marcadores e a mensagem é cortada em 300 caracteres. É o registro de erro dos fluxos que não guardam execução (WhatsApp, painel da diretoria).\n\nTelegram em HTML escapado, com nova tentativa (3x, 5 s). Testado em 12/10/2026 com um fluxo temporário que falhava de propósito. **Precisa estar ATIVO** (esteve desligado de 08 a 12/10/2026 e nenhum alerta saiu). Não guarda execução com sucesso: a execução traria o erro cru, sem máscara; o registro é a tabela BMH_falhas.', width: 720, height: 256 }),
  };
  n.nota.position = [0, -272];
  const cx = {}; liga(cx, n.gatilho.name, n.monta.name); liga(cx, n.monta.name, n.falhas.name); liga(cx, n.falhas.name, n.agrupa.name); liga(cx, n.agrupa.name, n.registra.name); liga(cx, n.registra.name, n.avisa_se.name); liga(cx, n.avisa_se.name, n.envia.name);
  liga(cx, n.agenda.name, n.falhas_dias.name); liga(cx, n.falhas_dias.name, n.voltou.name); liga(cx, n.voltou.name, n.envia_voltou.name);
  return { name: 'BMH · Alerta de falha', nodes: Object.values(n), connections: cx, settings: { executionOrder: 'v1', timezone: 'America/Sao_Paulo', saveDataSuccessExecution: 'none', saveDataErrorExecution: 'all' } };
}

// ---------------- fluxo 6: botões do Telegram ----------------
function fluxoBotoes() {
  x = 0;
  const D = "$('Decide e aplica').first().json";
  const n = {
    gatilho: no('Botão no Telegram', 'n8n-nodes-base.telegramTrigger', 1.1, { updates: ['callback_query', 'message'], additionalFields: {} }, { webhookId: crypto.randomUUID(), credentials: TG }),
    le: codigo('Lê o botão', 'botao-le.js'),
    registro: le('Registro', 'BMH_guardiao_registro'),
    token: no('Google · renova o acesso', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://oauth2.googleapis.com/token', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', sendBody: true, contentType: 'json', specifyBody: 'json', jsonBody: '{}', options: {} }, { credentials: ADS, executeOnce: true }),
    decide: codigo('Decide e aplica', 'botao-decide.js'),
    responde: no('Responde o botão', 'n8n-nodes-base.telegram', 1.2, { resource: 'callback', operation: 'answerQuery', queryId: '={{ ' + D + '.query_id }}', additionalFields: { text: '={{ ' + D + '.resposta }}', show_alert: '={{ ' + D + '.alerta }}' } }, { credentials: TG, onError: 'continueRegularOutput' }),
    editar: se('Edita a mensagem?', '={{ ' + D + '.editar }}'),
    edita: no('Edita a mensagem', 'n8n-nodes-base.telegram', 1.2, { resource: 'message', operation: 'editMessageText', messageType: 'message', chatId: '={{ ' + D + '.chat_id }}', messageId: '={{ ' + D + '.message_id }}', text: '={{ ' + D + '.texto_final }}', replyMarkup: 'none', additionalFields: {} }, { credentials: TG, onError: 'continueRegularOutput' }),
    gravar: se('Grava a decisão?', '={{ $json.gravar }}'),
    grava: grava('Atualiza o registro', 'BMH_guardiao_registro'),
    // plantões: botão "Pronto, gerar os e-mails" (pl:AAAA-MM:ok) → chama o fluxo "BMH · Plantões · e-mails do mês"
    lePl: codigo('Lê o botão de plantões', '../../plantoes/n8n/botao-plantoes.js'),
    respPl: no('Responde · gerando', 'n8n-nodes-base.telegram', 1.2, { resource: 'callback', operation: 'answerQuery', queryId: '={{ $json.query_id }}', additionalFields: { text: 'Gerando os rascunhos…' } }, { credentials: TG, onError: 'continueRegularOutput' }),
    editaPl: no('Edita · gerando', 'n8n-nodes-base.telegram', 1.2, { resource: 'message', operation: 'editMessageText', messageType: 'message', chatId: "={{ $('Lê o botão de plantões').first().json.chat_id }}", messageId: "={{ $('Lê o botão de plantões').first().json.message_id }}", text: "={{ $('Lê o botão de plantões').first().json.texto }}", replyMarkup: 'none', additionalFields: {} }, { credentials: TG, onError: 'continueRegularOutput' }),
    chamaPl: no('Chama os e-mails do mês', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: "={{ '" + process.env.N8N_URL + "/webhook/bmh-plantoes-emails?mes=' + $('Lê o botão de plantões').first().json.mes + '&chave=" + process.env.PLANTOES_CHAVE + "' }}", options: { timeout: 30000 } }, { onError: 'continueRegularOutput', retryOnFail: false }),   // sem repetir: o tempo esgotado pode ter disparado os e-mails
    // avaliações do Google: av:<código>:p|i, ou resposta escrita à mensagem da sugestão (publica o texto respondido)
    leAv: codigo('Lê o botão de avaliação', '../../perfil-google/n8n/botao-avaliacao.js'),
    tabAv: le('Avaliações (tabela)', 'BMH_avaliacoes_google'),
    decAv: codigo('Decide a avaliação', '../../perfil-google/n8n/avaliacao-decide.js'),
    seAv: se('Publica no Google?', '={{ $json.publicar }}'),
    tokAv: no('Google · acesso (avaliação)', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://oauth2.googleapis.com/token', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', sendBody: true, contentType: 'json', specifyBody: 'json', jsonBody: '{}', options: {} }, { credentials: ADS, executeOnce: true }),
    pubAv: no('Publica a resposta', 'n8n-nodes-base.httpRequest', 4.2, { method: 'PUT', url: "={{ 'https://mybusiness.googleapis.com/v4/' + $('Decide a avaliação').first().json.review_name + '/reply' }}", sendHeaders: true,
      headerParameters: { parameters: [{ name: 'Authorization', value: "={{ 'Bearer ' + $('Google · acesso (avaliação)').first().json.access_token }}" }] }, sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ comment: $('Decide a avaliação').first().json.comment }) }}",
      options: { timeout: 60000, response: { response: { neverError: true, responseFormat: 'json' } } } }, { onError: 'continueRegularOutput', alwaysOutputData: true }),
    resAv: codigo('Resultado da avaliação', '../../perfil-google/n8n/avaliacao-resultado.js'),
    respAv: no('Responde · avaliação', 'n8n-nodes-base.telegram', 1.2, { resource: 'callback', operation: 'answerQuery', queryId: "={{ $('Lê o botão de avaliação').first().json.query_id }}", additionalFields: { text: "={{ $('Resultado da avaliação').first().json.resposta }}", show_alert: "={{ $('Resultado da avaliação').first().json.alerta }}" } }, { credentials: TG, onError: 'continueRegularOutput' }),
    seEdAv: se('Edita a mensagem da avaliação?', "={{ !!$('Resultado da avaliação').first().json.texto_final }}"),
    edAv: no('Edita · avaliação', 'n8n-nodes-base.telegram', 1.2, { resource: 'message', operation: 'editMessageText', messageType: 'message', chatId: "={{ $('Lê o botão de avaliação').first().json.chat_id }}", messageId: "={{ $('Lê o botão de avaliação').first().json.message_id }}", text: "={{ $('Resultado da avaliação').first().json.texto_final }}", replyMarkup: 'none', additionalFields: {} }, { credentials: TG, onError: 'continueRegularOutput' }),
    seGrAv: se('Grava a avaliação?', '={{ $json.gravar }}'),
    grAv: grava('Atualiza a avaliação', 'BMH_avaliacoes_google'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Telegram · botões\n**Traz:** toques e respostas do Jorge no Telegram\n**Envia:** mudança no Google Ads (guardião), e-mails de plantões, resposta de avaliação no Google\n**Limites:** só o chat do Jorge; só proposta ainda aberta; só os perfis da BMH\n\nRecebe o toque em Aplicar/Ignorar das propostas do guardião (gd:<código>:a|i), só do chat do Jorge. Aplicar muda no Google Ads na hora, com travas: só a conta da BMH, só pausar ou baixar orçamento, só proposta de hoje ou ontem ainda não decidida, e orçamento só se ainda estiver no valor da proposta. Grava a decisão em BMH_guardiao_registro e edita a mensagem. Também: plantões (pl:AAAA-MM:ok) e avaliações do Google (av:<código>:p|i, ou resposta escrita à mensagem da sugestão, que é publicada no lugar; só os dois perfis da BMH, só proposta aberta).', width: 560, height: 260 }),
  };
  const cx = {};
  for (const [a, b] of [[n.gatilho, n.lePl], [n.lePl, n.respPl], [n.respPl, n.editaPl], [n.editaPl, n.chamaPl], [n.gatilho, n.le], [n.le, n.registro], [n.registro, n.token], [n.token, n.decide], [n.decide, n.gravar], [n.decide, n.responde], [n.responde, n.editar]]) liga(cx, a.name, b.name);
  for (const [a, b] of [[n.gatilho, n.leAv], [n.leAv, n.tabAv], [n.tabAv, n.decAv], [n.decAv, n.seAv], [n.tokAv, n.pubAv], [n.pubAv, n.resAv], [n.resAv, n.respAv], [n.respAv, n.seEdAv], [n.resAv, n.seGrAv]]) liga(cx, a.name, b.name);
  cx[n.seAv.name] = { main: [[{ node: n.tokAv.name, type: 'main', index: 0 }], [{ node: n.resAv.name, type: 'main', index: 0 }]] };
  cx[n.seEdAv.name] = { main: [[{ node: n.edAv.name, type: 'main', index: 0 }], []] };
  cx[n.seGrAv.name] = { main: [[{ node: n.grAv.name, type: 'main', index: 0 }], []] };
  cx[n.gravar.name] = { main: [[{ node: n.grava.name, type: 'main', index: 0 }], []] };
  cx[n.editar.name] = { main: [[{ node: n.edita.name, type: 'main', index: 0 }], []] };
  return { name: 'BMH · Telegram · botões', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'all' }) };
}

// ---------------- fluxo 7: resumo da manhã ----------------
function fluxoResumo() {
  x = 0;
  const codigoResumo = no('Monta o resumo', 'n8n-nodes-base.code', 2, { jsCode: ler('resumo-manha.js').replace('__PAINEL__', process.env.N8N_URL + '/webhook/bmh-painel') });
  const n = {
    agenda: no('Todo dia às 8h', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '0 8 * * *' }] } }),
    manual: no('Manual', 'n8n-nodes-base.webhook', 2, { path: 'bmh-resumo-manha', options: {} }, { webhookId: crypto.randomUUID() }),
    config: le('Config', 'BMH_config'), ads: le('Anúncios (tabela)', 'BMH_google_anuncios_dia'), site: le('Site · cliques (tabela)', 'BMH_site_cliques_dia'),
    igut: le('iGut (tabela)', 'BMH_igut_dia'), guard: le('Guardião (tabela)', 'BMH_guardiao_registro'),
    token: no('Google · renova o acesso', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://oauth2.googleapis.com/token', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', sendBody: true, contentType: 'json', specifyBody: 'json', jsonBody: '{}', options: {} }, { credentials: ADS, executeOnce: true, onError: 'continueRegularOutput', alwaysOutputData: true }),
    meta: no('Meta · saldo da conta', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: 'https://graph.facebook.com/v23.0/act_327952129944258', authentication: 'genericCredentialType', genericAuthType: 'httpQueryAuth',
      sendQuery: true, queryParameters: { parameters: [{ name: 'fields', value: 'is_prepay_account,spend_cap,amount_spent,funding_source_details{display_string},insights.date_preset(last_7d){spend}' }] }, options: { timeout: 30000 } },
      { credentials: { httpQueryAuth: { id: 'HXdesRATFOJkYxhK', name: 'BMH · Meta Instagram (token)' } }, executeOnce: true, onError: 'continueRegularOutput', alwaysOutputData: true }),
    monta: codigoResumo,
    envia: telegram('Envia no Telegram', '={{ $json.texto }}'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Telegram · resumo da manhã\n**Traz:** tabelas do painel e do iGut\n**Envia:** resumo das 8h no Telegram\n**Limites:** uma mensagem por dia; só números\n\nTodo dia às 8h, no robô BMH alertas: Google Ads, WhatsApp pelo site e iGut de ontem; o mês até ontem contra o teto e contra o mesmo período do mês anterior; saldo pré-pago do Google Ads e da Meta, com ⚠️ quando faltar 7 dias ou menos; propostas do guardião esperando decisão. Lê as mesmas tabelas do painel. Manual: /webhook/bmh-resumo-manha.', width: 560, height: 220 }),
  };
  const cx = {}; liga(cx, n.manual.name, n.config.name);
  const ordem = [n.agenda, n.config, n.ads, n.site, n.igut, n.guard, n.token, n.meta, n.monta, n.envia];
  for (let i = 0; i < ordem.length - 1; i++) liga(cx, ordem[i].name, ordem[i + 1].name);
  return { name: 'BMH · Telegram · resumo da manhã', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'all' }) };
}

// ---------------- fluxo 8: medição da reorganização do Google Ads ----------------
function fluxoMedicao() {
  x = 0;
  const n = {
    agenda: no('Toda quinta às 8h20', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '20 8 * * 4' }] } }),
    manual: no('Manual', 'n8n-nodes-base.webhook', 2, { path: 'bmh-medicao-ads', options: {} }, { webhookId: crypto.randomUUID() }),
    token: no('Google · renova o acesso', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://oauth2.googleapis.com/token', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', sendBody: true, contentType: 'json', specifyBody: 'json', jsonBody: '{}', options: {} }, { credentials: ADS, executeOnce: true }),
    // orgânico (pedido do Jorge, 08/10/2026): 14 dias até 3 dias atrás (o Search Console atrasa), por data
    gscQ: http('Search Console · buscas', 'https://www.googleapis.com/webmasters/v3/sites/https%3A%2F%2Fhiperbaricabrasilia.com.br%2F/searchAnalytics/query',
      "={{ JSON.stringify({ startDate: $now.setZone('America/Sao_Paulo').minus({ days: 16 }).toISODate(), endDate: $now.setZone('America/Sao_Paulo').minus({ days: 3 }).toISODate(), dimensions: ['date', 'query'], dimensionFilterGroups: [{ filters: [{ dimension: 'query', operator: 'includingRegex', expression: '^(c[aâ]mara )?hiperb[aá]rica$' }] }], rowLimit: 1000 }) }}"),
    gscP: http('Search Console · páginas', 'https://www.googleapis.com/webmasters/v3/sites/https%3A%2F%2Fhiperbaricabrasilia.com.br%2F/searchAnalytics/query',
      "={{ JSON.stringify({ startDate: $now.setZone('America/Sao_Paulo').minus({ days: 16 }).toISODate(), endDate: $now.setZone('America/Sao_Paulo').minus({ days: 3 }).toISODate(), dimensions: ['date', 'page'], rowLimit: 5000 }) }}"),
    mede: codigo('Mede', 'medicao-reorganizacao.js'),
    envia: telegram('Envia no Telegram', '={{ $json.texto }}'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Anúncios · medição da reorganização\n**Traz:** Google Ads e Search Console\n**Envia:** mensagem no Telegram toda quinta, até 05/11\n**Limites:** só recomenda; alarma só queda confirmada\n\nToda quinta às 8h20 (dia do Jorge na BMH), de 15/10 a 05/11/2026: depois (09/10 até ontem) × mesmo número de dias antes, direto do Google Ads. 15/10: régua da 1ª semana (R$ 50 por contato e pior que antes). 05/11: metas das 4 semanas, concorrentes e grupo de preço (R$ 60). Só recomenda; mudar a conta é com o pode do Jorge. Fora das datas não manda nada (pode desligar depois de 05/11). Manual: /webhook/bmh-medicao-ads?teste=1.', width: 560, height: 220 }),
  };
  const cx = {}; liga(cx, n.agenda.name, n.token.name); liga(cx, n.manual.name, n.token.name); liga(cx, n.token.name, n.gscQ.name); liga(cx, n.gscQ.name, n.gscP.name); liga(cx, n.gscP.name, n.mede.name); liga(cx, n.mede.name, n.envia.name);
  return { name: 'BMH · Anúncios · medição da reorganização', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'all' }) };
}

// ---------------- fluxo 9: produção do mês para a diretoria ----------------
function fluxoMensal() {
  x = 0;
  const IGUT = cred('httpCustomAuth', 'BMH · iGut (acesso)');
  const igut = (name, url, body, extra = {}) => no(name, 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url, authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
    sendBody: true, specifyBody: 'json', jsonBody: body, options: { timeout: 180000 } }, { credentials: IGUT, alwaysOutputData: true, onError: 'continueRegularOutput', ...extra });
  const BI = 'https://api.igut.med.br/v2/businessintelligences/producao';
  const corpo = (ini, fim) => `={{ JSON.stringify({ 'Agendamento.data': $('Qual mês').first().json.${ini}, 'Agendamento.data_fim': $('Qual mês').first().json.${fim} }) }}`;
  const n = {
    agenda_: no('Dia 1 às 8h', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '0 8 1 * *' }] } }),
    manual: no('Manual', 'n8n-nodes-base.webhook', 2, { path: 'bmh-producao-mes', responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),   // a chamada manual devolve o que foi enviado
    mes: codigo('Qual mês', '../../grupos/qual-mes.js'),
    dia: igut('Agenda do dia', 'https://api.igut.med.br/v2/consultas/buscar', "={{ JSON.stringify({ 'Agendamento.data': $json.dia, 'Agendamento.data_fim': $json.dia }) }}"),
    p0: igut('Produção do mês', BI, corpo('ini', 'fim'), { executeOnce: true }),
    // recebido da produção dos 6 meses anteriores (um pedido por mês)
    meses: no('Meses anteriores', 'n8n-nodes-base.code', 2, { jsCode: "return $('Qual mês').first().json.anteriores.map(m => ({ json: m }));" }, { executeOnce: true }),
    pAnt: igut('Produção dos meses anteriores', BI, "={{ JSON.stringify({ 'Agendamento.data': $json.ini, 'Agendamento.data_fim': $json.fim }) }}"),
    tab: le('iGut (tabela)', 'BMH_igut_dia'),
    monta: no('Monta', 'n8n-nodes-base.code', 2, { jsCode: ler('../../grupos/diretoria-mensal.js').replace('__PAINEL_URL__', process.env.N8N_URL + '/webhook/bmh-diretoria')
      .replace('__PAINEL_USUARIO__', process.env.PAINEL_DIRETORIA_USUARIO || '?').replace('__PAINEL_SENHA__', process.env.PAINEL_DIRETORIA_SENHA || '?') }, { executeOnce: true }),   // login vai na mensagem (pedido do Jorge)
    // até o Jorge aprovar o formato, tudo vai só para o Telegram dele; depois, o ramo "grupo" passa a ser o WhatsApp da diretoria
    ehPrevia: se('É prévia?', '={{ $json.previa }}'),
    envia: telegram('Telegram (prévia)', "={{ '🧪 PRÉVIA (chamada manual; não foi ao grupo)' + '\\n\\n' + $json.mensagem }}"),
    // grupo da diretoria pelo WhatsApp (mesmo envio do fluxo antigo); liberado pelo Jorge em 09/10/2026
    grupo: no('WhatsApp · grupo da diretoria', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://apiwp.cannlink.com.br/message/sendText/Madeiro', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
      sendBody: true, bodyParameters: { parameters: [{ name: 'number', value: '120363205793119192@g.us' }, { name: 'text', value: '={{ $json.mensagem }}' }] }, options: {} }, { credentials: cred('httpHeaderAuth', 'BMH · WhatsApp Evolution (envio aos grupos)'), retryOnFail: false }),   // mensagem no grupo: sem repetir
    // aba Geral da planilha de plantões: mono e multi da Asa Sul (pedido do Jorge, 09/10/2026)
    soGeral: se('Só a Geral?', "={{ $('Qual mês').first().json.so === 'geral' }}"),
    geralLe: planilha('Geral · lê', 'GET', PLANILHA + '/values/Geral!A1:G300?valueRenderOption=FORMULA'),
    geralMonta: codigo('Geral · mono e multi', '../../grupos/geral-camaras.js'),
    geralOk: se('Geral · dá para gravar?', '={{ !$json.falhou }}'),
    geralGrava: planilha('Geral · grava', 'POST', PLANILHA + ':batchUpdate', "={{ JSON.stringify($('Geral · mono e multi').first().json.corpo) }}", { retryOnFail: false }),   // pode inserir linha: sem repetir
    geralAviso: telegram('Telegram · Geral não atualizada', "={{ '⚠️ Aba Geral (mono e multi da Asa Sul) de ' + $json.mes + ' não foi atualizada: ' + $json.falhou }}"),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Diretoria · produção do mês\n**Traz:** agenda e BI do iGut do mês\n**Envia:** mensagem no grupo da diretoria (WhatsApp) no dia 1 e mono/multi na aba Geral\n**Limites:** uma por mês; a manual vai só ao Telegram; execução não guardada\n\nDia 1 às 8h, sobre o mês anterior, no formato do e-mail mensal do Jorge: sessões por unidade (agenda finalizada, lida dia a dia), faltas (cobradas), avaliações, produzido / convênio faturado / a faturar / particular / recebido da produção (BI do iGut, lógica de DRE) e comparação. Manual: /webhook/bmh-producao-mes?mes=AAAA-MM (prévia no Telegram); &grupo=1 manda ao grupo da diretoria. Código em integracoes/grupos/ no workspace da BMH. Também preenche mono e multi da Asa Sul na aba Geral da planilha de plantões; &so=geral faz só isso, sem mensagem.', width: 560, height: 240 }),
  };
  n.dia.parameters.options.batching = { batch: { batchSize: 3, batchInterval: 500 } };
  Object.assign(n.dia, { retryOnFail: true, maxTries: 3, waitBetweenTries: 3000 });   // um dia que falha some da conta
  n.pAnt.parameters.options.batching = { batch: { batchSize: 1, batchInterval: 500 } };
  const cx = {}; liga(cx, n.agenda_.name, n.mes.name); liga(cx, n.manual.name, n.mes.name);
  const ordem = [n.mes, n.dia, n.soGeral, n.p0, n.meses, n.pAnt, n.tab, n.monta, n.ehPrevia];
  for (let i = 0; i < ordem.length - 1; i++) if (ordem[i] !== n.soGeral) liga(cx, ordem[i].name, ordem[i + 1].name);
  cx[n.soGeral.name] = { main: [[{ node: n.geralLe.name, type: 'main', index: 0 }], [{ node: n.p0.name, type: 'main', index: 0 }]] };
  liga(cx, n.monta.name, n.geralLe.name);   // depois da mensagem montada, a Geral (ramo próprio)
  for (const [a, b] of [[n.geralLe, n.geralMonta], [n.geralMonta, n.geralOk]]) liga(cx, a.name, b.name);
  cx[n.geralOk.name] = { main: [[{ node: n.geralGrava.name, type: 'main', index: 0 }], [{ node: n.geralAviso.name, type: 'main', index: 0 }]] };
  cx[n.ehPrevia.name] = { main: [[{ node: n.envia.name, type: 'main', index: 0 }], [{ node: n.grupo.name, type: 'main', index: 0 }]] };
  return { name: 'BMH · Diretoria · produção do mês', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };   // a resposta do iGut tem dado de paciente: não guardar execução com sucesso
}

// ---------------- fluxo 10: números da diretoria (grava toda noite) ----------------
function fluxoNumeros() {
  x = 0;
  const IGUT = cred('httpCustomAuth', 'BMH · iGut (acesso)');
  const igut = (name, url, body, lote) => no(name, 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url, authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
    sendBody: true, specifyBody: 'json', jsonBody: body, options: { timeout: 180000, batching: { batch: { batchSize: lote, batchInterval: 500 } } } }, { credentials: IGUT, alwaysOutputData: true, onError: 'continueRegularOutput' });
  const consulta = "let q = {}; try { q = $('Manual').first().json.query || {}; } catch (e) {}\n";
  const n = {
    agenda_: no('Toda noite às 23h40', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '40 23 * * *' }] } }),
    manual: no('Manual', 'n8n-nodes-base.webhook', 2, { path: 'bmh-diretoria-grava', responseMode: 'lastNode', responseData: 'noData', options: {} }, { webhookId: crypto.randomUUID() }),   // responde quando termina (carga em pedaços)
    // botão "Atualizar agora" do painel (20/10/2026): o painel (com login) chama este endereço; responde na hora e roda a carga
    // completa da noite (sem parâmetro: 13 meses + ontem e hoje, uns 6 min). Endereço sorteado: não aparece na página
    botao: no('Botão do painel', 'n8n-nodes-base.webhook', 2, { path: botaoDiretoria(), responseMode: 'onReceived', options: {} }, { webhookId: crypto.randomUUID() }),
    meses: no('Meses', 'n8n-nodes-base.code', 2, { jsCode: consulta + "// financeiro: o mês corrente, os 12 anteriores e os mais antigos com pendência, refeitos toda noite (o recebido continua mudando)\n// manual: ?so=operacao pula esta parte; ?mes=AAAA-MM refaz só esse mês (histórico em pedaços: tudo de uma vez estoura a memória do n8n)\nif (q.so === 'operacao') return [];\nif (/^\\d{4}-\\d{2}$/.test(q.mes || '')) { const d = DateTime.fromISO(q.mes + '-01'); return [{ json: { mes: q.mes, ini: d.toISODate(), fim: d.endOf('month').toISODate() } }]; }\nconst N = Math.min(48, Math.max(1, Number(q.meses) || 13)), z = $now.setZone('America/Sao_Paulo').startOf('month');\nconst base = Array.from({ length: N }, (_, i) => { const d = z.minus({ months: i }); return { json: { mes: d.toFormat('yyyy-MM'), ini: d.toISODate(), fim: d.endOf('month').toISODate() } }; });\n// meses mais antigos (desde nov/2024) que ainda têm a receber ou a faturar também são refeitos (auditoria de 20/10/2026:\n// R$ 58 mil a receber de 2025 ficavam sem reconferência e o pagamento deles não apareceria no painel)\nconst ja = new Set(base.map((i) => i.json.mes)), pend = new Set();\ntry { for (const i of $('Pendentes antigos (tabela)').all()) { const r = i.json || {}; if (r.mes >= '2024-11' && !ja.has(r.mes) && (r.situacao === 'a_receber' || r.situacao === 'a_faturar') && !/voucher|cortesia/i.test(r.convenio || '') && ((Number(r.valor) || 0) > 0.5 || (Number(r.sessoes) || 0) > 0)) { pend.add(r.mes); const a = DateTime.fromISO(r.mes + '-01').minus({ months: 1 }).toFormat('yyyy-MM'); if (a >= '2024-11' && !ja.has(a)) pend.add(a); } } } catch (e) {}\n// pendência = linha do detalhe a receber ou a faturar com valor OU sessão (10/12/2026: sessão de R$ 0 corrigida e paga depois\n// nunca era relida e ficava presa no painel)\n// + o mês anterior de cada pendente (08/12/2026): o pacote pago no mês anterior entra no crédito do particular\nreturn [...base, ...[...pend].sort().reverse().map((m) => { const d = DateTime.fromISO(m + '-01'); return { json: { mes: m, ini: d.toISODate(), fim: d.endOf('month').toISODate() } }; })];" }),
    pend: le('Pendentes antigos (tabela)', 'BMH_financeiro_detalhe'),   // lido antes dos meses: quais meses antigos ainda têm pendência (pelo detalhe desde 10/12/2026: pega também a sessão pendente de R$ 0)
    bi: igut('BI do mês', 'https://api.igut.med.br/v2/businessintelligences/producao', "={{ JSON.stringify({ 'Agendamento.data': $json.ini, 'Agendamento.data_fim': $json.fim }) }}", 1),
    conv: no('Convênios', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: 'https://api.igut.med.br/v2/convenios/listar', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', options: { timeout: 60000 } },
      { credentials: IGUT, executeOnce: true, alwaysOutputData: true, onError: 'continueRegularOutput' }),   // nome do convênio quando o BI vem sem
    leFin: le('Financeiro (tabela)', 'BMH_financeiro_mes'), leDet: le('Detalhes (tabela)', 'BMH_financeiro_detalhe'),
    mFin: codigo('Monta financeiro', '../../grupos/financeiro-monta.js', { executeOnce: true }),
    gFin: grava('Grava financeiro', 'BMH_financeiro_mes'),
    mDet: codigo('Monta detalhes por lote', '../../grupos/financeiro-detalhe.js', { executeOnce: true }),
    gDet: grava('Grava detalhes', 'BMH_financeiro_detalhe'),
    lePrazo: le('Prazo (tabela)', 'BMH_prazo_recebimento'),
    lePac: le('Pacientes (tabela)', 'BMH_financeiro_paciente'),
    mPac: codigo('Monta pacientes por lote', '../../grupos/financeiro-paciente.js', { executeOnce: true }),
    gPac: grava('Grava pacientes', 'BMH_financeiro_paciente'),
    mPrazo: codigo('Monta prazo de recebimento', '../../grupos/prazo-monta.js', { executeOnce: true }),
    gPrazo: grava('Grava prazo', 'BMH_prazo_recebimento'),
    dias: no('Dias', 'n8n-nodes-base.code', 2, { jsCode: consulta + "// operação: ontem e hoje (manual: ?desde=AAAA-MM-DD&ate=AAAA-MM-DD, até 40 dias por vez; ?so=financeiro pula esta parte)\nif (q.so === 'financeiro') return [];\nconst z = $now.setZone('America/Sao_Paulo').startOf('day'), ok = (s) => /^\\d{4}-\\d{2}-\\d{2}$/.test(s || '');\nconst fim = ok(q.ate) ? DateTime.fromISO(q.ate) : z, ini = ok(q.desde) ? DateTime.fromISO(q.desde) : z.minus({ days: 1 });\nconst out = []; for (let d = ini; d <= fim && out.length < 40; d = d.plus({ days: 1 })) out.push({ json: { dia: d.toISODate() } });\nreturn out;" }),
    ag: igut('Agenda do dia', 'https://api.igut.med.br/v2/consultas/buscar', "={{ JSON.stringify({ 'Agendamento.data': $json.dia, 'Agendamento.data_fim': $json.dia }) }}", 3),
    mOp: codigo('Monta operação', '../../grupos/operacao-monta.js', { executeOnce: true }),
    gOp: grava('Grava operação', 'BMH_operacao_dia'),
    // operação por convênio (20/10/2026): lê só os dias que estão sendo refeitos (para zerar o que sumiu) e grava por dia|unidade|convênio
    leOpC: no('Operação por convênio (dias refeitos)', 'n8n-nodes-base.dataTable', 1.1, { operation: 'get', dataTableId: tabela('BMH_operacao_conv'), returnAll: true, matchType: 'allConditions',
      filters: { conditions: [{ keyName: 'dia', condition: 'gte', keyValue: "={{ $('Dias').all().map((i) => i.json.dia).sort()[0] || '9999' }}" }] } }, { alwaysOutputData: true, executeOnce: true }),
    mOpC: codigo('Monta operação por convênio', '../../grupos/operacao-conv-monta.js', { executeOnce: true }),
    gOpC: grava('Grava operação por convênio', 'BMH_operacao_conv'),
    mOpK: codigo('Monta operação por câmara', '../../grupos/operacao-camara-monta.js', { executeOnce: true }),
    gOpK: grava('Grava operação por câmara', 'BMH_operacao_camara'),
    leOpKC: no('Operação por câmara e convênio (dias refeitos)', 'n8n-nodes-base.dataTable', 1.1, { operation: 'get', dataTableId: tabela('BMH_operacao_camconv'), returnAll: true, matchType: 'allConditions',
      filters: { conditions: [{ keyName: 'dia', condition: 'gte', keyValue: "={{ $('Dias').all().map((i) => i.json.dia).sort()[0] || '9999' }}" }] } }, { alwaysOutputData: true, executeOnce: true }),
    mOpKC: codigo('Monta operação por câmara e convênio', '../../grupos/operacao-camconv-monta.js', { executeOnce: true }),
    gOpKC: grava('Grava operação por câmara e convênio', 'BMH_operacao_camconv'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Diretoria · grava os números\n**Traz:** iGut (financeiro, lotes, prazos, pacientes, agenda)\n**Envia:** tabelas BMH_financeiro_* e BMH_operacao_dia\n**Limites:** nome de paciente só em BMH_financeiro_paciente; execução não guardada\n\nToda noite às 23h40: financeiro da produção (13 meses, BI do iGut) → BMH_financeiro_mes; operação de ontem e hoje (agenda do iGut, dia a dia) → BMH_operacao_dia. Só totais. Manual: /webhook/bmh-diretoria-grava?desde=AAAA-MM-DD&ate=AAAA-MM-DD. Lido pela página BMH · Diretoria (painel). Código em integracoes/grupos/.', width: 560, height: 200 }),
  };
  const cx = {};
  for (const t of [n.agenda_, n.manual, n.botao]) cx[t.name] = { main: [[{ node: n.pend.name, type: 'main', index: 0 }, { node: n.dias.name, type: 'main', index: 0 }]] };
  liga(cx, n.pend.name, n.meses.name);
  for (const [a, b] of [[n.meses, n.bi], [n.bi, n.conv], [n.conv, n.leFin], [n.leFin, n.leDet], [n.leDet, n.mFin], [n.mFin, n.gFin], [n.leDet, n.mDet], [n.mDet, n.gDet], [n.leDet, n.lePrazo], [n.lePrazo, n.mPrazo], [n.mPrazo, n.gPrazo], [n.leDet, n.lePac], [n.lePac, n.mPac], [n.mPac, n.gPac], [n.dias, n.ag], [n.ag, n.leOpC], [n.leOpC, n.mOpC], [n.mOpC, n.gOpC], [n.ag, n.mOpK], [n.mOpK, n.gOpK], [n.ag, n.leOpKC], [n.leOpKC, n.mOpKC], [n.mOpKC, n.gOpKC], [n.ag, n.mOp], [n.mOp, n.gOp]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Diretoria · grava os números', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };   // resposta do iGut tem dado de paciente
}

// ---------------- fluxo 11: painel da diretoria (página + pacientes do lote, tudo num endereço só) ----------------
// Um painel só (Jorge, 09/10/2026): a mesma URL entrega a página e, quando o painel pede (?formato=json&situacao=...),
// a lista de pacientes de um lote, consultada na hora no iGut. Mesmo endereço = o navegador reaproveita o login.
function listaDiretoria() { IDS.diretoria ||= {}; return IDS.diretoria.lista ||= 'bmh-diretoria-lista-' + crypto.randomBytes(8).toString('hex'); }
function botaoDiretoria() { IDS.diretoria ||= {}; return IDS.diretoria.atualiza ||= 'bmh-diretoria-atualiza-' + crypto.randomBytes(8).toString('hex'); }
function listaFaturamento() { IDS.diretoria ||= {}; return IDS.diretoria.lista_faturamento ||= 'bmh-faturamento-lista-' + crypto.randomBytes(8).toString('hex'); }
// modo "faturamento" (Jorge, 10/11/2026): login próprio da equipe de faturamento, a mesma página em sessões, sem R$ e sem a
// Operação; a lista de pacientes tem endereço e chave próprios (lista_fat) e sai sem valor. O botão Atualizar é o mesmo
function fluxoPainelDiretoria(modo = 'diretoria') {
  const FAT = modo === 'faturamento', CHAVE = FAT ? 'lista_fat' : 'lista';
  x = 0;
  const n = {
    pag: no(FAT ? 'Painel do faturamento' : 'Painel da diretoria', 'n8n-nodes-base.webhook', 2, { path: FAT ? 'bmh-faturamento' : 'bmh-diretoria', authentication: 'basicAuth', responseMode: 'responseNode', options: {} }, { webhookId: crypto.randomUUID(), credentials: cred('httpBasicAuth', FAT ? 'BMH · Painel do faturamento (login)' : 'BMH · Painel da diretoria (login)') }),
    ehAtualiza: se('É o botão Atualizar?', "={{ !!($json.query || {}).atualizar }}"),   // ?atualizar=1: pede a carga completa (20/10/2026)
    // trava para todos (20/10/2026): com uma carga pedida há menos de 15 min e ainda sem a última etapa gravada, não pede outra
    ultPed: le('Último pedido', 'BMH_diretoria_pedido'), opPed: le('Operação (pedido)', 'BMH_operacao_dia'),
    decide: no('Decide o pedido', 'n8n-nodes-base.code', 2, { jsCode: [
      "const agora = $now.toMillis();",
      "let ult = 0; try { ult = Number(($('Último pedido').all().map((i) => i.json).find((r) => r && r.chave === 'ultimo') || {}).pedido) || 0; } catch (e) {}",
      "let atOp = 0; try { for (const i of $('Operação (pedido)').all()) atOp = Math.max(atOp, Date.parse((i.json || {}).atualizado_em || '') || 0); } catch (e) {}",
      "const andando = ult > 0 && agora - ult < 15 * 60000 && atOp < ult;",
      "return [{ json: { chave: 'ultimo', pedido: String(andando ? ult : agora), disparar: !andando } }];"].join('\n') }, { executeOnce: true }),
    dispara: se('Dispara?', '={{ $json.disparar }}'),
    gravaPed: grava('Grava o pedido', 'BMH_diretoria_pedido'),
    pede: no('Pede a atualização', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: process.env.N8N_URL.replace(/\/$/, '') + '/webhook/' + botaoDiretoria(), options: { timeout: 30000 } }, { retryOnFail: true, maxTries: 3, waitBetweenTries: 5000 }),
    // volta para o painel com a hora do pedido (do servidor): a página se recarrega até o financeiro gravado ser mais novo
    respondePedido: no('Volta para o painel', 'n8n-nodes-base.respondToWebhook', 1.1, { respondWith: 'text', responseBody: "={{ '<!doctype html><meta charset=\"utf-8\"><meta name=\"robots\" content=\"noindex\"><script>location.replace(\"" + (FAT ? 'bmh-faturamento' : 'bmh-diretoria') + "?pedido=' + $('Decide o pedido').first().json.pedido + '\")</script>' }}",
      options: { responseHeaders: { entries: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }, { name: 'Cache-Control', value: 'no-store' }] } } }),
    ehLista: se('É lista de pacientes?', "={{ !!($json.query || {}).situacao }}"),   // JSON (?formato=json) ou página dentro da janela (?embutido=1)
    // página
    fin: le('Financeiro (tabela)', 'BMH_financeiro_mes'), op: le('Operação (tabela)', 'BMH_operacao_dia'), det: le('Detalhes (tabela)', 'BMH_financeiro_detalhe'), prazo: le('Prazo (tabela)', 'BMH_prazo_recebimento'),
    pedTab: le('Pedido (tabela)', 'BMH_diretoria_pedido'), opcTab: le('Operação por convênio (tabela)', 'BMH_operacao_conv'), opkTab: le('Operação por câmara (tabela)', 'BMH_operacao_camara'), opkcTab: le('Operação por câmara e convênio (tabela)', 'BMH_operacao_camconv'),
    chaveTab: le('Chave da lista (tabela)', 'BMH_diretoria_chave'),
    monta: no('Monta a página', 'n8n-nodes-base.code', 2, { jsCode: ler('../../grupos/painel-diretoria.js').replace('__MODO__', modo).replace('__CAMINHO_LISTA__', process.env.N8N_URL.replace(/\/$/, '') + '/webhook/' + (FAT ? listaFaturamento() : listaDiretoria())) }, { executeOnce: true }),   // endereço completo: a página também abre pela Central (central.cannlink.com.br/paineis/...)
    gravaChave: grava('Grava a chave da lista', 'BMH_diretoria_chave'),
    // lista de pacientes pelo endereço próprio (22/10/2026): sem senha do navegador (o Safari não a manda de dentro da página
    // isolada pelo n8n); só responde com a chave do dia que o painel entrega a quem entrou com login
    wLista: no('Lista de pacientes (webhook)', 'n8n-nodes-base.webhook', 2, { path: FAT ? listaFaturamento() : listaDiretoria(), responseMode: 'responseNode', options: {} }, { webhookId: crypto.randomUUID() }),
    chavePed: le('Chave da lista (pedido)', 'BMH_diretoria_chave'),
    confere: se('Chave certa?', "={{ (() => { const q = $('Lista de pacientes (webhook)').first().json.query || {}; const r = $('Chave da lista (pedido)').all().map((i) => i.json).find((x) => x && x.chave === '" + CHAVE + "') || {}; return !!q.t && (q.t === r.token || q.t === r.anterior); })() }}"),
    nega: no('Recusa (chave errada)', 'n8n-nodes-base.respondToWebhook', 1.1, { respondWith: 'json', responseBody: '={{ JSON.stringify({ erro: "chave" }) }}', options: { responseCode: 403, responseHeaders: { entries: [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Cache-Control', value: 'no-store' }] } } }),
    entrega: no('Entrega a página', 'n8n-nodes-base.respondToWebhook', 1.1, { respondWith: 'text', responseBody: '={{ $json.html }}', options: { responseHeaders: { entries: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }, { name: 'Cache-Control', value: 'no-store' }, { name: 'X-Robots-Tag', value: 'noindex' }] } } }),
    // pacientes do lote (3º nível): lê a tabela gravada às 23h40 (abre na hora; funciona com o iGut fora do ar)
    pacTab: le('Pacientes do lote (tabela)', 'BMH_financeiro_paciente'), fimLista: le('Fim da última atualização', 'BMH_operacao_dia'),
    lista: no('Lista os pacientes', 'n8n-nodes-base.code', 2, { jsCode: ler('../../grupos/lote-pacientes.js').replace('__MODO__', modo) }),
    entregaLista: no('Entrega a lista', 'n8n-nodes-base.respondToWebhook', 1.1, { respondWith: 'text', responseBody: '={{ $json.corpo }}', options: { responseHeaders: { entries: [{ name: 'Content-Type', value: '={{ $json.tipo }}' }, { name: 'Cache-Control', value: 'no-store' }, { name: 'X-Robots-Tag', value: 'noindex' }, { name: 'Access-Control-Allow-Origin', value: '*' }] } } }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: FAT ? '## BMH · Faturamento (painel)\n**Traz:** as tabelas da diretoria\n**Envia:** o painel do faturamento, com login próprio\n**Limites:** só lê; sem R$ e sem a Operação; execução não guardada\n\nMesma página da diretoria (painel-diretoria.js no modo faturamento): número de sessões no lugar de valores, com as mesmas subdivisões (unidade, convênio, período, lotes e pacientes). Login: credencial "BMH · Painel do faturamento (login)"; cópia no .env em PAINEL_FATURAMENTO_*. A lista de pacientes tem endereço e chave próprios (lista_fat) e sai sem valor.' : '## BMH · Diretoria (painel)\n**Traz:** tabelas da diretoria\n**Envia:** o painel da diretoria, com login\n**Limites:** só lê; execução não guardada\n\nUm painel só, login da diretoria (credencial \"BMH · Painel da diretoria (login)\"; cópia no .env em PAINEL_DIRETORIA_*). Página: lê BMH_financeiro_mes, BMH_operacao_dia e BMH_financeiro_detalhe (gravadas às 23h40). ?formato=json&situacao=...: pacientes de um lote, lidos de BMH_financeiro_paciente (gravada às 23h40; nomes guardados por decisão do Jorge); o n8n não guarda a execução.', width: 560, height: 200 }),
  };
  const cx = {}; liga(cx, n.pag.name, n.ehAtualiza.name);
  cx[n.ehAtualiza.name] = { main: [[{ node: n.ultPed.name, type: 'main', index: 0 }], [{ node: n.ehLista.name, type: 'main', index: 0 }]] };
  liga(cx, n.ultPed.name, n.opPed.name); liga(cx, n.opPed.name, n.decide.name); liga(cx, n.decide.name, n.dispara.name);
  cx[n.dispara.name] = { main: [[{ node: n.gravaPed.name, type: 'main', index: 0 }], [{ node: n.respondePedido.name, type: 'main', index: 0 }]] };
  liga(cx, n.gravaPed.name, n.pede.name); liga(cx, n.pede.name, n.respondePedido.name);
  cx[n.ehLista.name] = { main: [[{ node: n.pacTab.name, type: 'main', index: 0 }], [{ node: n.fin.name, type: 'main', index: 0 }]] };
  liga(cx, n.wLista.name, n.chavePed.name); liga(cx, n.chavePed.name, n.confere.name);
  cx[n.confere.name] = { main: [[{ node: n.pacTab.name, type: 'main', index: 0 }], [{ node: n.nega.name, type: 'main', index: 0 }]] };
  for (const [a, b] of [[n.fin, n.op], [n.op, n.det], [n.det, n.prazo], [n.prazo, n.pedTab], [n.pedTab, n.opcTab], [n.opcTab, n.opkTab], [n.opkTab, n.opkcTab], [n.opkcTab, n.chaveTab], [n.chaveTab, n.monta], [n.monta, n.gravaChave], [n.monta, n.entrega], [n.pacTab, n.fimLista], [n.fimLista, n.lista], [n.lista, n.entregaLista]]) liga(cx, a.name, b.name);
  return { name: FAT ? 'BMH · Faturamento (painel)' : 'BMH · Diretoria (painel)', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none' }) };   // tem nome de paciente: não guarda execução
}

// ---------------- DRE da BMH (12/11/2026): atualiza do iGut + página, no molde da DRE da Nexo ----------------
// Regras em integracoes/dre/regras.js, coladas no começo dos dois fluxos. Login = o da diretoria (decisão do Jorge, 12/11/2026).
function dreAtualiza() { IDS.dre ||= {}; return IDS.dre.atualiza ||= 'bmh-dre-atualiza-' + crypto.randomBytes(8).toString('hex'); }
function dreConferido() { IDS.dre ||= {}; return IDS.dre.conferido ||= 'bmh-dre-conferido-' + crypto.randomBytes(8).toString('hex'); }
function dreChave() { IDS.dre ||= {}; return IDS.dre.chave ||= crypto.randomBytes(16).toString('hex'); }
const comRegras = (arq) => ler('../../dre/regras.js') + '\n' + ler(arq);
function fluxoDreAtualiza() {
  x = 0;
  const IGUT = cred('httpCustomAuth', 'BMH · iGut (acesso)');
  const igut = (name, url, corpo) => no(name, 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url, authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
    sendBody: true, specifyBody: 'json', jsonBody: corpo, options: { timeout: 240000 } }, { credentials: IGUT, alwaysOutputData: true, onError: 'continueRegularOutput' });
  const n = {
    agenda_: no('Todo dia às 4h05', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '5 4 * * *' }] } }),
    manual: no('Chamada manual', 'n8n-nodes-base.webhook', 2, { httpMethod: 'GET', path: dreAtualiza(), responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    meses: codigo('Meses', '../../dre/meses.js'),
    caixa: igut('Caixa do mês', 'https://api.igut.med.br/v2/receitasedespesas/financeiro', '={{ JSON.stringify({ "Lancamento.mes": $json.mes }) }}'),
    prod: igut('Produção', 'https://api.igut.med.br/v2/businessintelligences/producao', "={{ JSON.stringify({ 'Agendamento.data': $('Meses').item.json.ini, 'Agendamento.data_fim': $('Meses').item.json.fim }) }}"),
    jaClass: le('A classificar já gravado', 'BMH_dre_mensal'),
    monta: no('Monta a DRE', 'n8n-nodes-base.code', 2, { jsCode: comRegras('../../dre/monta-dre.js') }, { executeOnce: true }),
    grava: grava('Grava na BMH_dre_mensal', 'BMH_dre_mensal'),
    resumo: no('Resumo', 'n8n-nodes-base.code', 2, { jsCode: ler('../../dre/resumo.js') }, { executeOnce: true }),
    // particular por forma de pagamento (17/11/2026): a seta do mês no Financeiro do painel da diretoria, filtro PARTICULAR
    forma: no('Particular por forma de pagamento', 'n8n-nodes-base.code', 2, { jsCode: ler('../../dre/particular-forma.js') }, { executeOnce: true }),
    gravaForma: grava('Grava na BMH_particular_forma', 'BMH_particular_forma'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · DRE · atualiza do iGut\n**Traz:** caixa (receitasedespesas/financeiro) e produção (BI) do iGut\n**Envia:** linhas da DRE e do fluxo de caixa na BMH_dre_mensal\n**Limites:** não guarda execução (a produção traz nomes); só totais gravados\n\nTodo dia às 4h05 refaz o mês atual e os 3 anteriores. Manual: /webhook/<caminho em n8n-ids.json, dre.atualiza>?mes=AAAA-MM (um mês) ou ?rapido=1 (atual e anterior, usado pelo "Atualizar agora" da página). Regras em integracoes/dre/regras.js. Se o iGut falhar num mês, o mês não é gravado (não zera).', width: 560, height: 240 }),
  };
  const cx = {}; liga(cx, n.manual.name, n.meses.name);
  for (const [a, b] of [[n.agenda_, n.meses], [n.meses, n.caixa], [n.caixa, n.prod], [n.prod, n.jaClass], [n.jaClass, n.monta], [n.monta, n.grava], [n.grava, n.resumo], [n.jaClass, n.forma], [n.forma, n.gravaForma]]) liga(cx, a.name, b.name);
  return { name: 'BMH · DRE · atualiza do iGut', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}
function fluxoDrePagina() {
  x = 0;
  const IGUT = cred('httpCustomAuth', 'BMH · iGut (acesso)');
  const BASE = process.env.N8N_URL.replace(/\/$/, '');
  const resp = (name, params) => no(name, 'n8n-nodes-base.respondToWebhook', 1.1, params);
  const n = {
    dre: no('DRE', 'n8n-nodes-base.webhook', 2, { path: 'bmh-dre', authentication: 'basicAuth', responseMode: 'responseNode', options: {} }, { webhookId: crypto.randomUUID(), credentials: cred('httpBasicAuth', 'BMH · Painel da diretoria (login)') }),
    pediu: se('Pediu atualizar?', "={{ String(($json.query || {}).atualizar || '') === '1' }}"),
    atualiza: no('Atualiza agora (iGut)', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: BASE + '/webhook/' + dreAtualiza() + '?rapido=1', options: { timeout: 180000 } }, { alwaysOutputData: true, onError: 'continueRegularOutput', retryOnFail: false }),
    tab: le('Lê a tabela', 'BMH_dre_mensal'),
    conf: le('Lê conferidos', 'BMH_dre_conferidos'),
    calc: no('Calcula a DRE', 'n8n-nodes-base.code', 2, { jsCode: ler('../../dre/calcula.js') }, { executeOnce: true }),
    excel: no('Pede Excel?', 'n8n-nodes-base.if', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: '={{ $json.formato }}', rightValue: 'xlsx', operator: { type: 'string', operation: 'equals' } }] }, options: {} }),
    planilha: codigo('Linhas da planilha', '../../dre/planilha.js'),
    gera: no('Gera o Excel', 'n8n-nodes-base.convertToFile', 1.1, { operation: 'xlsx', options: { fileName: "={{ 'DRE-BMH-' + $('Calcula a DRE').first().json.ANO + '.xlsx' }}", sheetName: 'DRE' } }),
    entExcel: resp('Entrega o Excel', { respondWith: 'binary', options: { responseHeaders: { entries: [{ name: 'Content-Disposition', value: "={{ 'attachment; filename=\"DRE-BMH-' + $('Calcula a DRE').first().json.ANO + '.xlsx\"' }}" }, { name: 'Cache-Control', value: 'no-store' }] } } }),
    lanc: no('Aba lançamentos?', 'n8n-nodes-base.if', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: '={{ $json.aba }}', rightValue: 'lancamentos', operator: { type: 'string', operation: 'equals' } }] }, options: {} }),
    mesesL: no('Meses dos lançamentos', 'n8n-nodes-base.code', 2, { jsCode: "// Um item por mês pedido na aba Lançamentos (um mês ou o ano inteiro).\nreturn $('Calcula a DRE').first().json.mesesLanc.map((mes) => ({ json: { mes } }));" }),
    caixaL: no('Caixa do mês (iGut)', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.igut.med.br/v2/receitasedespesas/financeiro', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
      sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify({ "Lancamento.mes": $json.mes }) }}', options: { timeout: 120000 } }, { credentials: IGUT, onError: 'continueRegularOutput' }),
    monta: no('Monta a página', 'n8n-nodes-base.code', 2, { jsCode: comRegras('../../dre/pagina.js').replace('__URL_CONFERIDO__', BASE + '/webhook/' + dreConferido()).replace('__CHAVE_CONFERIDO__', dreChave()) }, { executeOnce: true }),
    entrega: resp('Entrega a página', { respondWith: 'text', responseBody: '={{ $json.html }}', options: { responseHeaders: { entries: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }, { name: 'Cache-Control', value: 'no-store' }, { name: 'X-Robots-Tag', value: 'noindex' }] } } }),
    clique: no('Conferido (clique)', 'n8n-nodes-base.webhook', 2, { path: dreConferido(), httpMethod: 'POST', responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    marca: no('Marca ou desmarca', 'n8n-nodes-base.code', 2, { jsCode: ler('../../dre/marca.js').replace('__CHAVE_CONFERIDO__', dreChave()) }),
    marcar: se('Marcar?', '={{ $json.marcar === true && !!$json.k }}'),
    gConf: grava('Grava conferido', 'BMH_dre_conferidos'),
    aConf: no('Apaga conferido', 'n8n-nodes-base.dataTable', 1.1, { operation: 'deleteRows', dataTableId: tabela('BMH_dre_conferidos'), matchType: 'allConditions', filters: { conditions: [{ keyName: 'chave', keyValue: "={{ $('Marca ou desmarca').first().json.k }}" }] } }, { alwaysOutputData: true }),
    resposta: no('Resposta', 'n8n-nodes-base.code', 2, { jsCode: 'return [{ json: { ok: true } }];' }, { executeOnce: true }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · DRE · página\n**Traz:** BMH_dre_mensal, BMH_dre_conferidos e, na aba Lançamentos, o caixa do iGut na hora\n**Envia:** a página da DRE (abas DRE, Fluxo de caixa, Lançamentos) e o Excel\n**Limites:** só lê, menos o "conferido"; não guarda execução\n\nPágina: /webhook/bmh-dre, login da diretoria (decisão do Jorge, 12/11/2026). ?ano=AAAA, ?aba=dfc|lancamentos, ?formato=xlsx, ?atualizar=1 (chama o fluxo de atualização com ?rapido=1). Conferido: POST com a chave interna da página. Regras em integracoes/dre/regras.js.', width: 560, height: 240 }),
  };
  const cx = {};
  for (const [a, b] of [[n.dre, n.pediu], [n.atualiza, n.tab], [n.tab, n.conf], [n.conf, n.calc], [n.calc, n.excel], [n.planilha, n.gera], [n.gera, n.entExcel], [n.mesesL, n.caixaL], [n.caixaL, n.monta], [n.monta, n.entrega],
    [n.clique, n.marca], [n.marca, n.marcar], [n.gConf, n.resposta], [n.aConf, n.resposta]]) liga(cx, a.name, b.name);
  const dois = (a, sim, nao) => { cx[a.name] = { main: [[{ node: sim.name, type: 'main', index: 0 }], [{ node: nao.name, type: 'main', index: 0 }]] }; };
  dois(n.pediu, n.atualiza, n.tab); dois(n.excel, n.planilha, n.lanc); dois(n.lanc, n.mesesL, n.monta); dois(n.marcar, n.gConf, n.aConf);
  return { name: 'BMH · DRE · página', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none' }) };
}

// ---------------- fluxo 13: plantões médicos · fechamento do mês ----------------
const PLANILHA = 'https://sheets.googleapis.com/v4/spreadsheets/1E2DJykq0SAARKh9ci5MEtuCfDsXOzbPAlazjOFO5XKM';
const SHEETS = () => cred('googleApi', 'BMH · Google (conta de serviço) · Planilha de plantões');
const planilha = (name, metodo, url, corpo, extra = {}) => no(name, 'n8n-nodes-base.httpRequest', 4.2, { method: metodo, url, authentication: 'predefinedCredentialType', nodeCredentialType: 'googleApi',
  ...(corpo ? { sendBody: true, specifyBody: 'json', jsonBody: corpo } : {}), options: { timeout: 120000 } }, { credentials: SHEETS(), executeOnce: true, ...extra });
const comMonta = (arq) => ler('../../plantoes/monta-mes.js') + '\n' + ler(arq);
function fluxoPlantoes() {
  x = 0;
  const n = {
    // 8h17, fora da hora cheia (06/12/2026): em 01/12 seis fluxos do n8n disparavam às 8h00 e este foi pulado sem registro
    agenda_: no('Dia 1 às 8h17', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '17 8 1 * *' }] } }),
    manual: no('Manual', 'n8n-nodes-base.webhook', 2, { path: 'bmh-plantoes-mes', options: {} }, { webhookId: crypto.randomUUID() }),
    mes: codigo('Qual mês', '../../plantoes/n8n/qual-mes.js'),
    // a aba sai só das respostas do formulário (Jorge, 06/12/2026: "é o pagamento dos médicos, pela resposta do formulário").
    // A leitura da agenda do iGut dia a dia (03/11/2026, só para o horário das lacunas) saiu: em 06/12 travou a aba de novembro
    // por mais de 20 min. Sem ela, a lacuna nasce com o horário padrão do turno (monta.js já fazia isso quando o iGut falhava).
    resp: planilha('Respostas', 'GET', PLANILHA + '/values/Respostas!A1:O2000?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER'),
    abas: planilha('Abas da planilha', 'GET', PLANILHA + '?fields=sheets.properties(title,sheetId)'),
    monta: no('Monta o mês', 'n8n-nodes-base.code', 2, { jsCode: comMonta('../../plantoes/n8n/monta.js') }),
    existe: se('A aba já existe?', '={{ $json.existe }}'),
    avisoExiste: codigo('Avisa que já existe', '../../plantoes/n8n/aba-existe.js'),
    tgExiste: telegram('Telegram · já existe', '={{ $json.texto }}'),
    cria: planilha('Cria as abas', 'POST', PLANILHA + ':batchUpdate', '={{ JSON.stringify($json.corpoAbas) }}'),
    pedidos: no('Pedidos à planilha', 'n8n-nodes-base.code', 2, { jsCode: comMonta('../../plantoes/n8n/pedidos.js') }),
    valores: planilha('Grava os valores', 'POST', PLANILHA + '/values:batchUpdate', '={{ JSON.stringify($json.valores) }}'),
    formata: planilha('Formata', 'POST', PLANILHA + ':batchUpdate', "={{ JSON.stringify($('Pedidos à planilha').first().json.formatos) }}"),
    msg: codigo('Mensagem de divergências', '../../plantoes/n8n/mensagem.js'),
    tg: no('Telegram · divergências', 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: '={{ $json.texto }}', additionalFields: { appendAttribution: false, parse_mode: 'HTML' }, replyMarkup: 'inlineKeyboard',
      inlineKeyboard: { rows: [{ row: { buttons: [{ text: '✅ Pronto, gerar os e-mails', additionalFields: { callback_data: '={{ $json.botao }}' } }] } }] } }, { credentials: TG }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Plantões · fechamento do mês\n**Traz:** respostas do formulário dos médicos e os horários da agenda do iGut\n**Envia:** aba do mês na planilha e divergências no Telegram\n**Limites:** não recria aba que existe; não inventa plantão\n\nDia 1 às 8h17: lê a aba Respostas do formulário dos médicos (Planilha Prestação Serviço Médico), aplica as regras do fechamento (mês do plantão, turnos da BMH, Específico vira manhã + tarde, duplicados, nome e CRM) e cria a aba "MM/AA" com fórmulas; os turnos sem formulário entram no fim da aba, em vermelho, até o Jorge preencher nome e CRM (só onde o iGut tem sessão; a tarde termina na última sessão + 1h30, regra de 03/11/2026). Manda as divergências no Telegram com o botão "Pronto". Não inventa plantão. Manual: /webhook/bmh-plantoes-mes?mes=AAAA-MM (&refazer=1 recria; &prefixo=teste para testar). Código em integracoes/plantoes/.', width: 600, height: 240 }),
  };
  const cx = {}; liga(cx, n.agenda_.name, n.mes.name); liga(cx, n.manual.name, n.mes.name);
  for (const [a, b] of [[n.mes, n.resp], [n.resp, n.abas], [n.abas, n.monta], [n.monta, n.existe], [n.avisoExiste, n.tgExiste], [n.cria, n.pedidos], [n.pedidos, n.valores], [n.valores, n.formata], [n.formata, n.msg], [n.msg, n.tg]]) liga(cx, a.name, b.name);
  cx[n.existe.name] = { main: [[{ node: n.avisoExiste.name, type: 'main', index: 0 }], [{ node: n.cria.name, type: 'main', index: 0 }]] };
  return { name: 'BMH · Plantões · fechamento do mês', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- fluxo 14: plantões médicos · e-mails do mês (rascunhos no Gmail) ----------------
function fluxoPlantoesEmails() {
  x = 0;
  const GMAIL = C['BMH · Gmail (renovação do acesso)'] ? cred('httpCustomAuth', 'BMH · Gmail (renovação do acesso)') : null;
  const n = {
    gatilho: no('Gerar e-mails', 'n8n-nodes-base.webhook', 2, { path: 'bmh-plantoes-emails', options: {} }, { webhookId: crypto.randomUUID() }),
    mes: no('Qual mês', 'n8n-nodes-base.code', 2, { jsCode: ler('../../plantoes/n8n/emails-qual-mes.js').replace('__CHAVE__', process.env.PLANTOES_CHAVE) }),
    le: planilha('Lê a planilha', 'GET', "={{ '" + PLANILHA + "/values:batchGet?ranges=' + encodeURIComponent(\"'\" + $json.aba + \"'!A1:K2000\") + '&ranges=' + encodeURIComponent('Pagamento!A1:F200') + '&ranges=' + encodeURIComponent('Geral!A1:B200') + '&valueRenderOption=UNFORMATTED_VALUE' }}"),
    op: le('Operação (tabela)', 'BMH_operacao_dia'), cfg: le('Config', 'BMH_config'),
    monta: no('Monta os e-mails', 'n8n-nodes-base.code', 2, { jsCode: ler('../../plantoes/emails.js') + '\n' + ler('../../plantoes/n8n/emails.js') }),
    geral: no('Linha da Geral', 'n8n-nodes-base.code', 2, { jsCode: ler('../../plantoes/emails.js') + '\n' + ler('../../plantoes/n8n/geral.js') }),
    geralSe: se('Atualiza a Geral?', '={{ !$json.pular }}'),
    geralAbre: planilha('Abre a linha na Geral', 'POST', PLANILHA + ':batchUpdate', "={{ JSON.stringify($('Linha da Geral').first().json.abre) }}", { retryOnFail: false }),   // insere linha: sem repetir
    geralGrava: planilha('Grava a Geral', 'POST', PLANILHA + '/values:batchUpdate', "={{ JSON.stringify($('Linha da Geral').first().json.grava) }}", { onError: 'continueRegularOutput' }),
    ...(GMAIL ? {
      token: no('Gmail · renova o acesso', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://oauth2.googleapis.com/token', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', sendBody: true, contentType: 'json', specifyBody: 'json', jsonBody: '{}', options: {} }, { credentials: GMAIL, executeOnce: true }),
      separa: no('Um por rascunho', 'n8n-nodes-base.code', 2, { jsCode: "return $('Monta os e-mails').first().json.rascunhos.map((r) => ({ json: r }));" }),
      cria: no('Cria os rascunhos', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://gmail.googleapis.com/gmail/v1/users/me/drafts', sendHeaders: true, headerParameters: { parameters: [{ name: 'Authorization', value: "={{ 'Bearer ' + $('Gmail · renova o acesso').first().json.access_token }}" }] }, sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json) }}', options: { timeout: 60000 } }, { onError: 'continueRegularOutput', retryOnFail: false }),   // rascunho repetido: sem repetir
    } : {}),
    aviso: codigo('Mensagem para o Jorge', '../../plantoes/n8n/emails-telegram.js'),
    tg: no('Telegram · e-mails', 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: '={{ $json.texto }}', additionalFields: { appendAttribution: false, parse_mode: 'HTML' } }, { credentials: TG }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Plantões · e-mails do mês\n**Traz:** aba do mês, aba Pagamento e sessões do mês\n**Envia:** rascunhos no Gmail (ou textos no Telegram) e a linha do mês na aba Geral\n**Limites:** só rascunho, nunca envia; só com a chave do botão\n\nChamado pelo botão "Pronto" do Telegram (fluxo de botões), com chave. Lê a aba do mês já completa e a aba Pagamento, soma as sessões do mês (BMH_operacao_dia) e cria no Gmail do Jorge os rascunhos de honorários e de produção (só rascunho: o Jorge revisa e envia). Sem Gmail autorizado, manda os textos no Telegram. Destinatários: BMH_config email_honorarios_para / email_producao_para. Também preenche a linha do mês na aba Geral (honorário por unidade puxado da aba do mês, sessões do iGut); com &prefixo=teste não mexe na Geral.', width: 600, height: 240 }),
  };
  const cx = {};
  const ordem = GMAIL ? [n.gatilho, n.mes, n.le, n.op, n.cfg, n.monta, n.geral, n.geralSe] : [n.gatilho, n.mes, n.le, n.op, n.cfg, n.monta, n.geral, n.geralSe];
  for (let i = 0; i < ordem.length - 1; i++) liga(cx, ordem[i].name, ordem[i + 1].name);
  // Geral: teste pula; abre a linha se faltar e copia o formato, grava; depois segue para os e-mails
  const depois = GMAIL ? [n.token, n.separa, n.cria, n.aviso, n.tg] : [n.aviso, n.tg];
  const ir = (no_) => [{ node: no_.name, type: 'main', index: 0 }];
  cx[n.geralSe.name] = { main: [ir(n.geralAbre), ir(depois[0])] };
  liga(cx, n.geralAbre.name, n.geralGrava.name); liga(cx, n.geralGrava.name, depois[0].name);
  for (let i = 0; i < depois.length - 1; i++) liga(cx, depois[i].name, depois[i + 1].name);
  n.aviso.executeOnce = true;
  return { name: 'BMH · Plantões · e-mails do mês', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };   // tem dado de pagamento dos médicos
}

// ---------------- Google orgânico da semana (15/10/2026) ----------------
// ---------------- confirmação da véspera (22/10/2026): pronta para o Kommo; até lá em ensaio, sem mandar nada ----------------
// O Jorge: "quando for ligar já tem que estar pronto a questão de confirmação de agenda". Lê a agenda de amanhã no iGut,
// monta uma confirmação por paciente e grava em BMH_confirmacoes. O envio pelo Kommo (modelo de utilidade aprovado pela Meta,
// botões "Confirmo" e "Preciso remarcar") entra quando a conta existir; até a nova rodar uma semana sem falha, o aparelho que
// confirma hoje continua ligado.
function fluxoConfirmacao() {
  x = 0;
  const IGUT = cred('httpCustomAuth', 'BMH · iGut (acesso)');
  IDS.agenda ||= {}; IDS.agenda.confirmacao ||= 'bmh-agenda-confirmacao-' + crypto.randomBytes(6).toString('hex');
  const n = {
    agenda: no('A cada 15 min (7h às 21h)', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '4,19,34,49 7-21 * * *' }] } }),
    manual: no('Rodar agora', 'n8n-nodes-base.webhook', 2, { path: IDS.agenda.confirmacao, responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    amanha: no('Amanhã', 'n8n-nodes-base.code', 2, { jsCode: "// à mão (teste): ?agora=AAAA-MM-DDTHH:MM simula outro momento (hoje e amanhã saem dele)\nlet q = {}; try { q = $('Rodar agora').first().json.query || {}; } catch (e) {}\nconst Z = 'America/Sao_Paulo', t = /^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$/.test(q.agora || '') ? DateTime.fromISO(q.agora, { zone: Z }) : $now.setZone(Z);\nreturn [{ json: { hoje: t.toISODate(), dia: t.plus({ days: 1 }).toISODate(), agora: t.toISO() } }];" }),
    tab: le('Confirmações (tabela)', 'BMH_confirmacoes'),
    conv: le('Conversões (tabela)', 'BMH_conversoes'),
    config: le('Config', 'BMH_config'),
    ag: no('Agenda de hoje e amanhã', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.igut.med.br/v2/consultas/buscar', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ 'Agendamento.data': $('Amanhã').first().json.hoje, 'Agendamento.data_fim': $('Amanhã').first().json.dia }) }}", options: { timeout: 120000 } },
      { credentials: IGUT, executeOnce: true }),
    monta: no('Monta as confirmações', 'n8n-nodes-base.code', 2, { jsCode: ler('../../agenda/confirmacao-monta.js').replace('/*__SHA256__*/', ler('../../comum/sha256.js')) }, { executeOnce: true }),
    // (antes do Grava: o ramo roda primeiro e o "Rodar agora" continua devolvendo o Resumo)
    // agendamento refeito no mesmo horário de quem já tocou "Confirmo" (21/11/2026): confirma o novo no iGut, só no modo real
    reconf: no('Refeito de quem confirmou?', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: '={{ ($json.confirmar_igut_ids || []).length > 0 }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} }),
    reconfSepara: no('Um por agendamento refeito', 'n8n-nodes-base.code', 2, { jsCode: "return $input.all().flatMap((i) => (i.json.confirmar_igut_ids || []).map((id) => ({ json: { id } })));" }),
    reconfIgut: no('iGut · confirma o refeito', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.igut.med.br/v2/consultas/statusatendimento', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ 'Agendamento.id': $json.id, 'Agendamento.status': 1 }) }}", options: { timeout: 60000 } }, { credentials: IGUT }),
    grava: grava('Grava as confirmações', 'BMH_confirmacoes'),
    // envio pela API oficial (22/10/2026): só no modo real, com o modelo confirmacao_sessao_v1 aprovado pela Meta
    real: no('Só no modo real', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: '={{ $json.status }}', rightValue: 'a enviar', operator: { type: 'string', operation: 'equals' } }] }, options: {} }),
    envia: no('Manda a confirmação', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://graph.facebook.com/v23.0/181090498424438/messages', authentication: 'genericCredentialType', genericAuthType: 'httpQueryAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ messaging_product: 'whatsapp', to: $json.envio.telefone, type: 'template', template: { name: $json.envio.modelo, language: { code: 'pt_BR' }, components: [{ type: 'body', parameters: $json.envio.params.map((text) => ({ type: 'text', text: String(text) })) }] } }) }}",
      options: { timeout: 30000, batching: { batch: { batchSize: 10, batchInterval: 1000 } } } }, { credentials: { httpQueryAuth: { id: 'HXdesRATFOJkYxhK', name: 'BMH · Meta Instagram (token)' } }, onError: 'continueRegularOutput', alwaysOutputData: true }),
    resultado: codigo('Resultado do envio', '../../agenda/confirmacao-envio.js', { executeOnce: true }),
    gravaEnvio: grava('Grava o envio', 'BMH_confirmacoes'),
    resumo: no('Resumo', 'n8n-nodes-base.code', 2, { jsCode: "// só contagens (é o que o \"Rodar agora\" devolve)\nconst it = $('Monta as confirmações').all().map((i) => i.json), c = (f) => it.filter(f).length;\nconst st = {}; for (const r of it) { const k = r.status.replace(/ \\d{2}:\\d{2}$/, ''); st[k] = (st[k] || 0) + 1; }\nreturn [{ json: { dia: $('Amanhã').first().json.dia, agora: $('Amanhã').first().json.agora, modo: it[0]?.modo || '-', total: it.length, status: st, sessoes: c((r) => r.tipo === 'sessão'), avaliacoes: c((r) => r.tipo === 'avaliação'), fora: JSON.parse(it[0]?.fora_hoje || '{}') } }];" }, { executeOnce: true }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Agenda · confirmação da véspera\n**Traz:** a agenda de hoje e de amanhã no iGut, as confirmações já feitas e o dia em que cada avaliação foi vista (agendou, BMH_conversoes)\n**Envia:** no modo real, a mensagem de confirmação (modelos confirmacao_sessao_v2, com câmara e unidade, e confirmacao_avaliacao_v1) pela API oficial do WhatsApp da recepção, só para quem a recepção não confirmou no iGut: 2 h depois da sessão de hoje; sem sessão hoje, 24 h antes; avaliação marcada antes de hoje, 24 h antes (marcada hoje para amanhã não recebe). Regras do Jorge, 17/11/2026\n**Limites:** a cada 15 min, envio entre 7h e 21h; uma por paciente por dia (o primeiro horário); fora: falta já marcada, horário bloqueado, celular inválido e consulta que não é avaliação\n\nModo na chave `confirmacao_modo` de BMH_config (ensaio | real). Na tabela fica só o código do paciente, a unidade e o horário; nome e celular só passam no modo real, para o envio. Execução com sucesso não é guardada.', width: 620, height: 240 }),
  };
  const cx = {}; liga(cx, n.agenda.name, n.amanha.name); liga(cx, n.manual.name, n.amanha.name);
  for (const [a, b] of [[n.amanha, n.config], [n.config, n.tab], [n.tab, n.conv], [n.conv, n.ag], [n.ag, n.monta], [n.monta, n.grava], [n.grava, n.resumo], [n.monta, n.real], [n.real, n.envia], [n.envia, n.resultado], [n.resultado, n.gravaEnvio], [n.monta, n.reconf], [n.reconf, n.reconfSepara], [n.reconfSepara, n.reconfIgut]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Agenda · confirmação da véspera', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };   // no modo real passa nome e celular
}

// ---------------- origem do lead pelo Kommo (22/10/2026): pronta antes da assinatura, em ensaio ----------------
// Recebe o webhook de conta do Kommo (mensagem recebida), identifica a frase pronta pela lista ÚNICA
// integracoes/origem/frases.json (injetada no código) e registra em BMH_origem_leads, sem texto da mensagem. No modo real
// (chave origem_modo) também grava os campos no lead: o nó de PATCH no Kommo entra na virada, com a credencial
// "BMH · Kommo (token)", lote de 5 por segundo (lição da Nexo: estourar o limite bloqueou a API por mais de 30 min).
function fluxoOrigem() {
  x = 0;
  IDS.origem ||= {}; IDS.origem.kommo ||= 'bmh-kommo-mensagem-' + crypto.randomBytes(8).toString('hex');
  const frases = JSON.stringify(JSON.parse(ler('../../origem/frases.json')).frases);
  const n = {
    recebe: no('Recebe do Kommo', 'n8n-nodes-base.webhook', 2, { httpMethod: 'POST', path: IDS.origem.kommo, responseMode: 'onReceived', options: {} }, { webhookId: crypto.randomUUID() }),
    config: le('Config', 'BMH_config'),
    le_: no('Lê a origem', 'n8n-nodes-base.code', 2, { jsCode: ler('../../origem/origem-kommo.js').replace('__FRASES__', frases) }, { executeOnce: true }),
    registro: no('Monta o registro', 'n8n-nodes-base.code', 2, { jsCode: "// uma linha por mensagem com frase ou com lead, sem o texto (só a origem); a chave não repete a mesma mensagem\nreturn $input.all().filter((i) => i.json.lead_id || i.json.frase).map((i) => ({ json: { ...i.json, chave: [i.json.conversa_id || '-', i.json.lead_id || i.json.contato_id || '-', i.json.recebida_em || '-'].join('|'), lead_id: String(i.json.lead_id || ''), contato_id: String(i.json.contato_id || ''), recebida_em: i.json.recebida_em ? new Date(i.json.recebida_em * 1000).toISOString() : '' } }));" }),
    grava: grava('Grava a origem', 'BMH_origem_leads'),
    // 17/11/2026: o PATCH no lead, só no modo real e só com frase achada (campos de origem + etiqueta), 5 por segundo
    real: no('Só no modo real', 'n8n-nodes-base.code', 2, { jsCode: "return $('Lê a origem').all().filter((i) => i.json.modo === 'real' && i.json.patch).map((i) => ({ json: { lead_id: i.json.lead_id, patch: i.json.patch } }));" }),
    patch: no('Grava no lead (Kommo)', 'n8n-nodes-base.httpRequest', 4.2, { method: 'PATCH', url: 'https://bmh.kommo.com/api/v4/leads', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
      sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.patch) }}', options: { batching: { batch: { batchSize: 5, batchInterval: 1000 } } } },
      { credentials: cred('httpHeaderAuth', 'BMH · Kommo (token)') }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Kommo · origem do lead\n**Traz:** o webhook de conta do Kommo (mensagem recebida, cadastrado na tela do Kommo em 17/11/2026)\n**Envia:** no modo real, os campos de origem e a etiqueta no lead (PATCH, credencial BMH · Kommo (token), 5 por segundo); grava a origem em BMH_origem_leads\n**Limites:** sem o texto da mensagem; só lead (mensagem de contato é ignorada); só grava quando acha a frase pronta (lista única integracoes/origem/frases.json)\n\nModo na chave `origem_modo` (ensaio | real).', width: 620, height: 220 }),
  };
  const cx = {}; for (const [a, b] of [[n.recebe, n.config], [n.config, n.le_], [n.le_, n.registro], [n.registro, n.grava], [n.le_, n.real], [n.real, n.patch]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Kommo · origem do lead', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- passagem da triagem para a unidade (17/11/2026): avaliação marcada no iGut → lead no funil da unidade ----------------
// A cada 30 min, das 7h às 19h: avaliações dos próximos 14 dias no iGut → casa com o contato do Kommo pelo celular → no modo
// real cria o lead na unidade (etapa "Avaliação agendada", copiando origem e cirurgião) e marca o da triagem como ganho.
// Lê os leads dos três funis e os contatos deles (5 por segundo, lição da Nexo). Registra em BMH_passagens, sem nome nem celular.
// ---------------- agendou pelo Kommo (01/12/2026): "Avaliação Agendada" na triagem → lead na unidade na mesma hora ----------------
// Webhook de conta do Kommo (mudança de etapa). Só o ganho da triagem interessa: lê o lead, o contato e os leads do contato e,
// sem lead aberto em unidade, cria o lead em "Avaliação agendada" na unidade escolhida (campo Unidade, obrigatório no ganho).
// O ganho da triagem fica (métrica de quem agendou). A passagem pelo iGut completa o lead depois. Registra em BMH_passagens.
function fluxoAgendouKommo() {
  x = 0;
  const KOMMO = cred('httpHeaderAuth', 'BMH · Kommo (token)');
  const K = { authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth' };
  const JSON_ = { response: { response: { responseFormat: 'json' } } }, LOTE = { batching: { batch: { batchSize: 5, batchInterval: 1000 } } };
  IDS.kommo ||= {}; IDS.kommo.agendou ||= 'bmh-kommo-etapa-' + crypto.randomBytes(8).toString('hex');
  const n = {
    recebe: no('Recebe do Kommo', 'n8n-nodes-base.webhook', 2, { httpMethod: 'POST', path: IDS.kommo.agendou, responseMode: 'onReceived', options: {} }, { webhookId: crypto.randomUUID() }),
    quais: no('Ganhos na triagem', 'n8n-nodes-base.code', 2, { jsCode: "// o webhook chega como formulário: aceita o corpo aninhado ou com as chaves planas \"leads[status][0][id]\"\nconst corpo = $('Recebe do Kommo').first().json.body || {};\nconst bruto = corpo?.leads?.status;\nconst lista = bruto ? Object.values(bruto) : (() => { const o = {}; for (const [k, v] of Object.entries(corpo)) { const m = /^leads\\[status\\]\\[(\\d+)\\]\\[([^\\]]+)\\]$/.exec(k); if (m) (o[m[1]] ||= {})[m[2]] = v; } return Object.values(o); })();\n// só quem acabou de entrar no ganho da triagem (14783287 / 142); o resto da conta é ignorado\nreturn lista.filter((l) => Number(l.pipeline_id) === 14783287 && Number(l.status_id) === 142 && !(Number(l.old_status_id) === 142 && Number(l.old_pipeline_id) === 14783287)).map((l) => ({ json: { lead_id: String(l.id) } }));" }, { executeOnce: true }),
    config: le('Config', 'BMH_config'),
    itens: no('Um por lead', 'n8n-nodes-base.code', 2, { jsCode: "return $('Ganhos na triagem').all().map((i) => ({ json: i.json }));" }, { executeOnce: true }),
    lead: no('Lead', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: "={{ 'https://bmh.kommo.com/api/v4/leads/' + $json.lead_id + '?with=contacts' }}", ...K, options: { ...LOTE, ...JSON_ } }, { credentials: KOMMO }),
    prepara: no('Prepara', 'n8n-nodes-base.code', 2, { jsCode: "// segue só o lead que continua ganho na triagem e tem contato (o principal, se houver mais de um)\nreturn $('Lead').all().map((i) => i.json).filter((l) => l && l.pipeline_id === 14783287 && l.status_id === 142).map((l) => { const cs = l._embedded?.contacts || []; const c = cs.find((x) => x.is_main) || cs[0]; return c ? { json: { lead: l, cid: c.id } } : null; }).filter(Boolean);" }, { executeOnce: true }),
    contato: no('Contato', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: "={{ 'https://bmh.kommo.com/api/v4/contacts/' + $json.cid + '?with=leads' }}", ...K, options: { ...LOTE, ...JSON_ } }, { credentials: KOMMO }),
    leadsCt: no('Leads do contato', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: "={{ 'https://bmh.kommo.com/api/v4/leads?limit=250&' + ($json._embedded?.leads || []).slice(0, 200).map((l) => 'filter[id][]=' + l.id).join('&') }}", ...K, options: { ...LOTE, ...JSON_ } }, { credentials: KOMMO }),
    decide: no('Decide', 'n8n-nodes-base.code', 2, { jsCode: ler('../../kommo/agendou-kommo.js') }, { executeOnce: true }),
    semReal: no('Decisões sem envio', 'n8n-nodes-base.code', 2, { jsCode: "return $('Decide').all().filter((i) => i.json.status !== 'a fazer');" }, { executeOnce: true }),
    grava: grava('Grava a decisão', 'BMH_passagens'),
    real: no('Só no modo real', 'n8n-nodes-base.code', 2, { jsCode: "return $('Decide').all().filter((i) => i.json.status === 'a fazer' && i.json.novo).map((i) => ({ json: i.json }));" }, { executeOnce: true }),
    cria: no('Cria o lead na unidade', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://bmh.kommo.com/api/v4/leads', ...K, sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify([$json.novo]) }}', options: { ...LOTE, ...JSON_ } }, { credentials: KOMMO, retryOnFail: false }),
    feito: no('Marca como feito', 'n8n-nodes-base.code', 2, { jsCode: "// o id do lead novo vem da criação (mesma ordem dos itens)\nconst cria = $('Cria o lead na unidade').all();\nreturn $('Só no modo real').all().map((i, k) => { const { novo, ...r } = i.json; return { json: { ...r, lead_unidade: String(cria[k]?.json?._embedded?.leads?.[0]?.id || ''), status: 'feito', atualizado_em: $now.toISO() } }; });" }, { executeOnce: true }),
    gravaFeito: grava('Grava o lead criado', 'BMH_passagens'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Kommo · agendou → unidade\n**Traz:** o aviso de mudança de etapa do Kommo (webhook de conta, cadastrado pela API em 01/12/2026); só o ganho da triagem (Avaliação Agendada) segue\n**Envia:** no modo real, cria o lead em Avaliação agendada no funil da unidade escolhida (campo Unidade, obrigatório no ganho), mesmo contato, com origem, UTMs, cirurgião e pagamento copiados e a etiqueta agendou pelo Kommo; o ganho da triagem fica\n**Limites:** não cria se o contato já tem lead aberto em alguma unidade; sem unidade, só registra; o código do iGut e o pagamento da agenda chegam depois pela passagem (BMH · Kommo · passagem para a unidade), que também corrige a unidade; BMH_passagens sem nome nem celular\n\nModo na chave `agendou_kommo_modo` de BMH_config (ensaio | real). Decisão do Jorge, 01/12/2026.', width: 620, height: 240 }),
  };
  const cx = {};
  for (const [a, b] of [[n.recebe, n.quais], [n.quais, n.config], [n.config, n.itens], [n.itens, n.lead], [n.lead, n.prepara], [n.prepara, n.contato], [n.contato, n.leadsCt], [n.leadsCt, n.decide], [n.decide, n.semReal], [n.semReal, n.grava], [n.decide, n.real], [n.real, n.cria], [n.cria, n.feito], [n.feito, n.gravaFeito]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Kommo · agendou → unidade', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

function fluxoPassagem() {
  x = 0;
  const IGUT = cred('httpCustomAuth', 'BMH · iGut (acesso)'), KOMMO = cred('httpHeaderAuth', 'BMH · Kommo (token)');
  const K = { authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth' };
  // o Kommo responde application/hal+json, que o n8n não lê sozinho como JSON: nas leituras (que podem vir 204, sem corpo)
  // a resposta chega como texto em "data" e o código converte; na criação e no ganho (sempre com corpo) lê como JSON (18/11/2026)
  const JSON_ = { response: { response: { responseFormat: 'json' } } }, LOTE = { batching: { batch: { batchSize: 5, batchInterval: 1000 } } };
  IDS.kommo ||= {}; IDS.kommo.passagem ||= 'bmh-kommo-passagem-' + crypto.randomBytes(6).toString('hex');
  const n = {
    agenda: no('A cada 30 min (7h às 19h)', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '11,41 7-19 * * *' }] } }),
    manual: no('Rodar agora', 'n8n-nodes-base.webhook', 2, { path: IDS.kommo.passagem, responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    janela: no('Janela', 'n8n-nodes-base.code', 2, { jsCode: "// de hoje até 14 dias à frente (a busca começa ontem: sessão e avaliação finalizadas depois do último giro, 19/11/2026);\n// as avaliações olham 90 dias (26/11/2026: avaliação marcada para depois de 14 dias não virava passagem)\nconst h = $now.setZone('America/Sao_Paulo');\nreturn [{ json: { ini: h.toISODate(), busca_ini: h.minus({ days: 1 }).toISODate(), fim: h.plus({ days: 14 }).toISODate(), fim_aval: h.plus({ days: 90 }).toISODate() } }];" }, { executeOnce: true }),
    config: le('Config', 'BMH_config'),
    feitas: le('Já feitas', 'BMH_passagens'),
    hist: le('Histórico de pacientes', 'BMH_financeiro_paciente'),
    ag: no('Agenda', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.igut.med.br/v2/consultas/buscar', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ 'Agendamento.data': $('Janela').first().json.busca_ini, 'Agendamento.data_fim': $('Janela').first().json.fim }) }}", options: { timeout: 180000 } },
      { credentials: IGUT, executeOnce: true }),
    // avaliações dos próximos 90 dias, só nas agendas de consulta (o iGut filtra por Profissional.id: 2 semanas = 0,2 MB contra 18 MB)
    consultas: no('Agendas de consulta', 'n8n-nodes-base.code', 2, { jsCode: "return [{ json: { prof: 113 } }, { json: { prof: 120 } }];" }, { executeOnce: true }),
    agAval: no('Avaliações (90 dias)', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.igut.med.br/v2/consultas/buscar', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ 'Agendamento.data': $('Janela').first().json.ini, 'Agendamento.data_fim': $('Janela').first().json.fim_aval, 'Profissional.id': $json.prof }) }}", options: { timeout: 180000 } },
      { credentials: IGUT }),
    av: no('Avaliações novas', 'n8n-nodes-base.code', 2, { jsCode: ler('../../kommo/passagem-avaliacoes.js').replace('/*__SHA256__*/', ler('../../comum/sha256.js')) }, { executeOnce: true }),
    convTab: le('Conversões (tabela)', 'BMH_conversoes'),
    agendou: codigo('Agendou (conversões novas)', '../../kommo/passagem-agendou.js', { executeOnce: true }),
    gravaConv: grava('Grava o agendou', 'BMH_conversoes'),
    leads: no('Leads no Kommo', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: 'https://bmh.kommo.com/api/v4/leads', ...K, sendQuery: true, specifyQuery: 'keypair',
      queryParameters: { parameters: [{ name: 'with', value: 'contacts' }, { name: 'limit', value: '250' }, { name: 'filter[pipeline_id][0]', value: '14783287' }, { name: 'filter[pipeline_id][1]', value: '14783519' }, { name: 'filter[pipeline_id][2]', value: '14783523' }] },
      options: { pagination: { pagination: { parameters: { parameters: [{ type: 'qs', name: 'page', value: '={{ $pageCount + 1 }}' }] }, paginationCompleteWhen: 'receiveSpecificStatusCodes', statusCodesWhenComplete: '204', limitPagesFetched: true, maxRequests: 40, requestInterval: 300 } } } },
      { credentials: KOMMO, executeOnce: true }),
    quais: no('Contatos a buscar', 'n8n-nodes-base.code', 2, { jsCode: "// ids dos contatos dos leads, em lotes de 200 (cabe na URL); sem nenhum, um lote vazio para o passo seguinte rodar\nconst corpo = (j) => { if (j && j._embedded) return j; try { return j && typeof j.data === 'string' && j.data ? JSON.parse(j.data) : {}; } catch (e) { return {}; } };\nconst ids = new Set(); for (const p of $('Leads no Kommo').all()) for (const l of (corpo(p.json)._embedded?.leads || [])) for (const c of (l._embedded?.contacts || [])) ids.add(c.id);\nconst t = [...ids], out = []; for (let i = 0; i < t.length; i += 200) out.push({ json: { qs: t.slice(i, i + 200).map((id) => 'filter[id][]=' + id).join('&') } });\nreturn out.length ? out : [{ json: { qs: 'filter[id][]=0' } }];" }, { executeOnce: true }),
    contatos: no('Contatos no Kommo', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: "={{ 'https://bmh.kommo.com/api/v4/contacts?limit=250&' + $json.qs }}", ...K, options: LOTE }, { credentials: KOMMO, alwaysOutputData: true }),
    decide: no('Decide a passagem', 'n8n-nodes-base.code', 2, { jsCode: ler('../../kommo/passagem-decide.js') }, { executeOnce: true }),
    real: no('Só no modo real', 'n8n-nodes-base.code', 2, { jsCode: "return $('Decide a passagem').all().filter((i) => i.json.modo === 'real' && i.json.acao === 'passar').map((i) => ({ json: i.json }));" }),
    cria: no('Cria o lead na unidade', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://bmh.kommo.com/api/v4/leads', ...K, sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify([$json.novo]) }}', options: { ...LOTE, ...JSON_ } }, { credentials: KOMMO }),
    ganha: no('Ganha na triagem', 'n8n-nodes-base.httpRequest', 4.2, { method: 'PATCH', url: 'https://bmh.kommo.com/api/v4/leads', ...K, sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify([$('Só no modo real').item.json.ganha]) }}", options: { ...LOTE, ...JSON_ } }, { credentials: KOMMO }),
    feito: no('Marca como feito', 'n8n-nodes-base.code', 2, { jsCode: "// um item por passagem feita: o id do lead novo vem da criação (mesma ordem dos itens)\nconst cria = $('Cria o lead na unidade').all();\nreturn $('Só no modo real').all().map((i, k) => { const { novo, ganha, contato_patch, ...r } = i.json; return { json: { ...r, lead_unidade: String(cria[k]?.json?._embedded?.leads?.[0]?.id || ''), status: 'feito', atualizado_em: $now.toISO() } }; });" }, { executeOnce: true }),
    gravaFeito: grava('Grava a passagem feita', 'BMH_passagens'),
    quaisC: no('Contatos a atualizar', 'n8n-nodes-base.code', 2, { jsCode: "return $('Só no modo real').all().filter((i) => i.json.contato_patch).map((i) => ({ json: { contato: i.json.contato_patch } }));" }, { executeOnce: true }),
    contato: no('Atualiza o contato', 'n8n-nodes-base.httpRequest', 4.2, { method: 'PATCH', url: 'https://bmh.kommo.com/api/v4/contacts', ...K, sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify([$json.contato]) }}', options: { ...LOTE, ...JSON_ } }, { credentials: KOMMO }),
    // lead aberto pelo Kommo (01/12/2026): completa (código, pagamento, etiquetas) ou move para a unidade da agenda, só no modo real
    ajustes: no('Ajustes do lead aberto pelo Kommo', 'n8n-nodes-base.code', 2, { jsCode: "return $('Decide a passagem').all().filter((i) => i.json.modo === 'real' && i.json.ajustes).flatMap((i) => i.json.ajustes.map((a) => ({ json: { ajuste: a } })));" }, { executeOnce: true }),
    ajusta: no('Ajusta o lead', 'n8n-nodes-base.httpRequest', 4.2, { method: 'PATCH', url: 'https://bmh.kommo.com/api/v4/leads', ...K, sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify([$json.ajuste]) }}', options: { ...LOTE, ...JSON_ } }, { credentials: KOMMO }),
    quaisCA: no('Contatos dos ajustes', 'n8n-nodes-base.code', 2, { jsCode: "return $('Decide a passagem').all().filter((i) => i.json.modo === 'real' && i.json.ajustes && i.json.contato_patch).map((i) => ({ json: { contato: i.json.contato_patch } }));" }, { executeOnce: true }),
    contatoA: no('Atualiza o contato (ajustes)', 'n8n-nodes-base.httpRequest', 4.2, { method: 'PATCH', url: 'https://bmh.kommo.com/api/v4/contacts', ...K, sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify([$json.contato]) }}', options: { ...LOTE, ...JSON_ } }, { credentials: KOMMO }),
    // avanço de etapa e tarefa de fim de tratamento (19/11/2026), só no modo real
    avancos: no('Avanços (modo real)', 'n8n-nodes-base.code', 2, { jsCode: "return $('Decide a passagem').all().filter((i) => i.json.acao === 'avançar etapa' && i.json.status === 'a fazer').map((i) => ({ json: { avanco: i.json.avanco } }));" }, { executeOnce: true }),
    avanca: no('Avança a etapa', 'n8n-nodes-base.httpRequest', 4.2, { method: 'PATCH', url: 'https://bmh.kommo.com/api/v4/leads', ...K, sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify([$json.avanco]) }}', options: { ...LOTE, ...JSON_ } }, { credentials: KOMMO }),
    tarefasFim: no('Tarefas de fim (modo real)', 'n8n-nodes-base.code', 2, { jsCode: "return $('Decide a passagem').all().filter((i) => i.json.tarefa_fim).map((i) => ({ json: { tarefa: i.json.tarefa_fim } }));" }, { executeOnce: true }),
    criaTarefa: no('Cria a tarefa de fim', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://bmh.kommo.com/api/v4/tasks', ...K, sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify([$json.tarefa]) }}', options: { ...LOTE, ...JSON_ } }, { credentials: KOMMO }),
    // a decisão não grava por cima da passagem feita no modo real ("a fazer" vira "feito" no ramo real; achado em 18/11/2026)
    semReal: no('Decisões sem envio', 'n8n-nodes-base.code', 2, { jsCode: "return $('Decide a passagem').all().filter((i) => i.json.status !== 'a fazer');" }, { executeOnce: true }),
    grava: grava('Grava a decisão', 'BMH_passagens'),
    resumo: no('Resumo', 'n8n-nodes-base.code', 2, { jsCode: "// só contagens (é o que o \"Rodar agora\" devolve)\nconst it = $('Decide a passagem').all().map((i) => i.json), c = {}; for (const r of it) c[r.acao] = (c[r.acao] || 0) + 1;\nreturn [{ json: { modo: it[0]?.modo || '-', avaliacoes: it.length, ...c } }];" }, { executeOnce: true }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Kommo · passagem para a unidade\n**Traz:** avaliações dos próximos 14 dias no iGut (agendas 113 Asa Sul e 120 Taguatinga) e os leads e contatos dos três funis do Kommo\n**Envia:** no modo real, cria o lead no funil da unidade (Avaliação agendada, com origem, cirurgião e convênio copiados) e marca o da triagem como ganho; o contato ganha nome completo, código do iGut, e-mail, CPF e nascimento (como na Nexo, decisão do Jorge de 18/11/2026); preenche particular ou convênio pela agenda (o nome do convênio fica no detalhe de BMH_passagens: o campo foi apagado no Kommo em 21/11/2026), e a etiqueta retorno (já teve sessão antes, BMH_financeiro_paciente); grava a conversão agendou em BMH_conversoes (só as novas); avança a etapa pelo iGut (avaliação finalizada → Avaliou; sessão finalizada → Em tratamento) e cria tarefa depois de 10 dias sem sessão em Em tratamento; o lead que a recepção abriu pelo Kommo (etiqueta agendou pelo Kommo, desde 01/12/2026) é completado com o código do iGut e o pagamento, e movido se a unidade da agenda for a outra\n**Limites:** casa pelo celular (DDD + 8 últimos dígitos); retorno, troca de unidade e quem marcou sem conversar ficam só registrados (a recepção resolve); 5 chamadas por segundo ao Kommo; BMH_passagens sem nome nem celular\n\nModo na chave `passagem_modo` de BMH_config (ensaio | real). Teste: /webhook/' + IDS.kommo.passagem, width: 620, height: 260 }),
  };
  const cx = {};
  liga(cx, n.agenda.name, n.janela.name); liga(cx, n.manual.name, n.janela.name);
  for (const [a, b] of [[n.janela, n.config], [n.config, n.feitas], [n.feitas, n.hist], [n.hist, n.ag], [n.ag, n.consultas], [n.consultas, n.agAval], [n.agAval, n.av], [n.av, n.leads], [n.leads, n.quais], [n.quais, n.contatos], [n.contatos, n.decide], [n.decide, n.real], [n.av, n.convTab], [n.convTab, n.agendou], [n.agendou, n.gravaConv], [n.decide, n.avancos], [n.avancos, n.avanca], [n.decide, n.tarefasFim], [n.tarefasFim, n.criaTarefa], [n.decide, n.semReal], [n.semReal, n.grava], [n.decide, n.resumo], [n.real, n.cria], [n.cria, n.ganha], [n.ganha, n.feito], [n.feito, n.gravaFeito], [n.gravaFeito, n.quaisC], [n.quaisC, n.contato], [n.decide, n.ajustes], [n.ajustes, n.ajusta], [n.decide, n.quaisCA], [n.quaisCA, n.contatoA]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Kommo · passagem para a unidade', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- NPS da 5ª sessão (19/11/2026): pergunta com botões depois da 5ª sessão; o objetivo é avaliação no Google ----------------
function fluxoNps() {
  x = 0;
  const IGUT = cred('httpCustomAuth', 'BMH · iGut (acesso)'), META = { httpQueryAuth: { id: 'HXdesRATFOJkYxhK', name: 'BMH · Meta Instagram (token)' } };
  const WA = 'https://graph.facebook.com/v23.0/181090498424438/messages';
  IDS.nps ||= {}; IDS.nps.manual ||= 'bmh-nps-' + crypto.randomBytes(6).toString('hex');
  const n = {
    agenda: no('A cada 30 min (9h às 20h)', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '7,37 9-20 * * *' }] } }),
    manual: no('Rodar agora', 'n8n-nodes-base.webhook', 2, { path: IDS.nps.manual, responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    agora: no('Agora', 'n8n-nodes-base.code', 2, { jsCode: "// à mão (teste): ?agora=AAAA-MM-DDTHH:MM simula outro momento\nlet q = {}; try { q = $('Rodar agora').first().json.query || {}; } catch (e) {}\nconst Z = 'America/Sao_Paulo', t = /^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$/.test(q.agora || '') ? DateTime.fromISO(q.agora, { zone: Z }) : $now.setZone(Z);\nreturn [{ json: { hoje: t.toISODate(), ontem: t.minus({ days: 1 }).toISODate(), agora: t.toISO() } }];" }, { executeOnce: true }),
    config: le('Config', 'BMH_config'),
    tab: le('NPS (tabela)', 'BMH_nps'),
    hist: le('Histórico de pacientes', 'BMH_financeiro_paciente'),
    ag: no('Agenda de ontem e hoje', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.igut.med.br/v2/consultas/buscar', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ 'Agendamento.data': $('Agora').first().json.ontem, 'Agendamento.data_fim': $('Agora').first().json.hoje }) }}", options: { timeout: 120000 } }, { credentials: IGUT, executeOnce: true }),
    monta: no('Monta os pedidos', 'n8n-nodes-base.code', 2, { jsCode: ler('../../nps/nps-monta.js').replace('/*__SHA256__*/', ler('../../comum/sha256.js')) }, { executeOnce: true }),
    grava: grava('Grava os pedidos', 'BMH_nps'),
    real: no('Só para enviar', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: '={{ $json.status }}', rightValue: 'a enviar', operator: { type: 'string', operation: 'equals' } }] }, options: {} }),
    envia: no('Manda o NPS', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: WA, authentication: 'genericCredentialType', genericAuthType: 'httpQueryAuth', sendBody: true, specifyBody: 'json',
      jsonBody: "={{ JSON.stringify({ messaging_product: 'whatsapp', to: $json.envio.telefone, type: 'template', template: { name: 'nps_sessoes_v1', language: { code: 'pt_BR' }, components: [{ type: 'body', parameters: $json.envio.params.map((text) => ({ type: 'text', text: String(text) })) }] } }) }}",
      options: { timeout: 30000, batching: { batch: { batchSize: 10, batchInterval: 1000 } } } }, { credentials: META, onError: 'continueRegularOutput', alwaysOutputData: true }),
    resultado: codigo('Resultado do envio', '../../nps/nps-envio.js', { executeOnce: true }),
    gravaEnvio: grava('Grava o envio', 'BMH_nps'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Pós-sessão · NPS da 5ª sessão\n**Traz:** a agenda de ontem e hoje no iGut, o histórico de sessões (BMH_financeiro_paciente) e os pedidos já feitos (BMH_nps)\n**Envia:** o modelo nps_sessoes_v1 a quem completou a 5ª sessão da sequência (pausa de até 10 dias), cerca de 1 h depois da sessão, entre 9h e 20h; uma vez por paciente por unidade, para sempre; quem responde "Podia ser melhor" nunca recebe o link (decisão do Jorge, 19/11/2026)\n**Limites:** modo em `nps_modo` (ensaio | espelho | real); espelho manda só ao telefone de teste; a resposta é tratada no recebedor oficial\n\nDecisões do Jorge, 19/11/2026. Teste: /webhook/' + IDS.nps.manual + '?agora=AAAA-MM-DDTHH:MM', width: 640, height: 260 }),
  };
  const cx = {}; liga(cx, n.agenda.name, n.agora.name); liga(cx, n.manual.name, n.agora.name);
  for (const [a, b] of [[n.agora, n.config], [n.config, n.tab], [n.tab, n.hist], [n.hist, n.ag], [n.ag, n.monta], [n.monta, n.grava], [n.monta, n.real], [n.real, n.envia], [n.envia, n.resultado], [n.resultado, n.gravaEnvio]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Pós-sessão · NPS da 5ª sessão', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- recebedor oficial da Meta (22/10/2026): o app da BMH assina o WhatsApp da recepção (coexistência) ----------------
// Substitui a observação pela Evolution (que não entra no número: 4 aparelhos já conectados). GET = a verificação que a Meta faz
// ao assinar (devolve o hub.challenge); POST = cada mensagem do paciente, eco do que a equipe mandou pelo celular e status do
// que saiu pelo Kommo. Grava em BMH_whatsapp_meta com o telefone só em código, texto mascarado e guarda de 1 mês; o
// código do anúncio (ctwa_clid) serve à origem e às conversões. Fica ligado; só recebe algo depois da assinatura.
function fluxoRecebedor() {
  x = 0;
  IDS.whatsapp ||= {}; IDS.whatsapp.meta ||= 'bmh-whatsapp-meta-' + crypto.randomBytes(8).toString('hex');
  const frases = JSON.stringify(JSON.parse(ler('../../origem/frases.json')).frases);
  const n = {
    verifica: no('Verificação da Meta', 'n8n-nodes-base.webhook', 2, { httpMethod: 'GET', path: IDS.whatsapp.meta, responseMode: 'responseNode', options: {} }, { webhookId: crypto.randomUUID() }),
    responde: no('Devolve o desafio', 'n8n-nodes-base.respondToWebhook', 1.1, { respondWith: 'text', responseBody: "={{ ($json.query || {})['hub.mode'] === 'subscribe' ? String(($json.query || {})['hub.challenge'] || '') : 'ok' }}", options: {} }),
    recebe: no('Recebe da Meta', 'n8n-nodes-base.webhook', 2, { httpMethod: 'POST', path: IDS.whatsapp.meta, responseMode: 'onReceived', options: {} }, { webhookId: crypto.randomUUID() }),
    prepara: codigo('Prepara a mensagem', '../../whatsapp/prepara-meta.js', { executeOnce: true }),
    monta: no('Monta a linha', 'n8n-nodes-base.code', 2, { jsCode: ler('../../whatsapp/monta-meta.js').replace('/*__FRASES__*/[]', frases) }, { executeOnce: true }),
    grava: grava('Grava a mensagem', 'BMH_whatsapp_meta'),
    // resposta ao botão da confirmação da véspera (22/10/2026)
    ehResp: no('É resposta da confirmação?', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: false, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: "={{ ['confirmo', 'preciso remarcar'].includes(String($json.texto || '').trim().toLowerCase()) && $json.direcao === 'paciente' }}", rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} }),
    cfgResp: le('Config da resposta', 'BMH_config'),
    confTab: le('Confirmações (tabela)', 'BMH_confirmacoes'),
    decide: codigo('Decide a resposta', '../../agenda/confirmacao-resposta.js', { executeOnce: true }),
    gravaResp: grava('Grava a resposta', 'BMH_confirmacoes'),
    confirma: no('Confirma no iGut?', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: '={{ $json.confirmar_igut }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} }),
    separa: no('Um por agendamento', 'n8n-nodes-base.code', 2, { jsCode: "return $input.all().flatMap((i) => (i.json.agendamento_lista || []).map((id) => ({ json: { id } })));" }),
    igut: no('iGut · confirma', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.igut.med.br/v2/consultas/statusatendimento', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ 'Agendamento.id': $json.id, 'Agendamento.status': 1 }) }}", options: { timeout: 60000 } }, { credentials: cred('httpCustomAuth', 'BMH · iGut (acesso)') }),
    // "Preciso remarcar" (19/11/2026, decisão do Jorge): desmarca no iGut e leva o lead para "Remarcar", só no modo real
    // recado depois do "Confirmo" (19/11/2026): chegar de 5 a 10 min antes e o mapa da unidade
    confResp: no('Manda o recado?', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: '={{ !!($json.responder && $json.responder.telefone) }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} }),
    confManda: no('Manda o recado da confirmação', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://graph.facebook.com/v23.0/181090498424438/messages', authentication: 'genericCredentialType', genericAuthType: 'httpQueryAuth', sendBody: true, specifyBody: 'json',
      jsonBody: "={{ JSON.stringify({ messaging_product: 'whatsapp', to: $json.responder.telefone, type: 'text', text: { body: $json.responder.texto } }) }}", options: { timeout: 30000 } }, { credentials: { httpQueryAuth: { id: 'HXdesRATFOJkYxhK', name: 'BMH · Meta Instagram (token)' } }, onError: 'continueRegularOutput' }),
    remarca: no('Pediu para remarcar?', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: '={{ $json.desmarcar_igut }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} }),
    separaD: no('Um por agendamento (desmarca)', 'n8n-nodes-base.code', 2, { jsCode: "return $input.all().flatMap((i) => (i.json.agendamento_lista || []).map((id) => ({ json: { id } })));" }),
    desmarca: no('iGut · desmarca', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.igut.med.br/v2/consultas/statusatendimento', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ 'Agendamento.id': $json.id, 'Agendamento.status': 3 }) }}", options: { timeout: 60000 } }, { credentials: cred('httpCustomAuth', 'BMH · iGut (acesso)') }),
    acha: no('Procura o lead (Kommo)', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: "={{ 'https://bmh.kommo.com/api/v4/leads?limit=50&query=' + encodeURIComponent($json.paciente_id) }}", authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', options: {} },
      { credentials: cred('httpHeaderAuth', 'BMH · Kommo (token)'), alwaysOutputData: true }),
    remLead: codigo('Monta a ida para Remarcar', '../../agenda/remarcar-lead.js', { executeOnce: true }),
    move: no('Move para Remarcar', 'n8n-nodes-base.httpRequest', 4.2, { method: 'PATCH', url: 'https://bmh.kommo.com/api/v4/leads', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
      sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify([$json.patch]) }}', options: { response: { response: { responseFormat: 'json' } } } }, { credentials: cred('httpHeaderAuth', 'BMH · Kommo (token)') }),
    notaLead: no('Nota no lead', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://bmh.kommo.com/api/v4/leads/notes', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify([$('Monta a ida para Remarcar').item.json.nota]) }}", options: { response: { response: { responseFormat: 'json' } } } }, { credentials: cred('httpHeaderAuth', 'BMH · Kommo (token)') }),
    // resposta ao NPS da 5ª sessão (19/11/2026)
    ehNps: no('É resposta do NPS?', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: false, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: "={{ ['está ótima', 'está boa', 'podia ser melhor'].includes(String($json.texto || '').trim().toLowerCase()) && $json.direcao === 'paciente' }}", rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} }),
    cfgNps: le('Config do NPS', 'BMH_config'),
    npsTab: le('NPS (tabela da resposta)', 'BMH_nps'),
    npsDecide: codigo('Decide a resposta do NPS', '../../nps/nps-resposta.js', { executeOnce: true }),
    npsGrava: grava('Grava a resposta do NPS', 'BMH_nps'),
    npsResp: no('Responde ao NPS?', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: '={{ !!($json.responder && $json.responder.telefone) }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} }),
    npsManda: no('Manda a resposta do NPS', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://graph.facebook.com/v23.0/181090498424438/messages', authentication: 'genericCredentialType', genericAuthType: 'httpQueryAuth', sendBody: true, specifyBody: 'json',
      jsonBody: "={{ JSON.stringify({ messaging_product: 'whatsapp', to: $json.responder.telefone, type: 'text', text: { body: $json.responder.texto } }) }}", options: { timeout: 30000 } }, { credentials: { httpQueryAuth: { id: 'HXdesRATFOJkYxhK', name: 'BMH · Meta Instagram (token)' } }, onError: 'continueRegularOutput' }),
    npsTarefa: no('Tarefa no Kommo?', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: '={{ !!$json.tarefa }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} }),
    npsAcha: no('Procura o lead (NPS)', 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url: "={{ 'https://bmh.kommo.com/api/v4/leads?limit=50&query=' + encodeURIComponent($json.paciente_id) }}", authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', options: {} },
      { credentials: cred('httpHeaderAuth', 'BMH · Kommo (token)'), alwaysOutputData: true }),
    npsMontaT: no('Monta a tarefa', 'n8n-nodes-base.code', 2, { jsCode: "const corpo = (j) => { if (j && j._embedded) return j; try { return j && typeof j.data === 'string' && j.data ? JSON.parse(j.data) : {}; } catch (e) { return {}; } };\nconst p = $('Tarefa no Kommo?').all(), a = $('Procura o lead (NPS)').all();\nreturn p.map((i, k) => { const r = i.json, l = (corpo(a[k]?.json)._embedded?.leads || []).filter((x) => (x.custom_fields_values || []).some((f) => f.field_id === 626684 && String(f.values?.[0]?.value) === String(r.paciente_id))).sort((x, y) => y.updated_at - x.updated_at)[0];\n  return l ? { json: { tarefa: { text: r.tarefa.texto, complete_till: Math.floor(Date.now() / 1000) + 4 * 3600, entity_id: l.id, entity_type: 'leads', task_type_id: 1 } } } : null; }).filter(Boolean);" }, { executeOnce: true }),
    npsCria: no('Cria a tarefa', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://bmh.kommo.com/api/v4/tasks', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, specifyBody: 'json',
      jsonBody: '={{ JSON.stringify([$json.tarefa]) }}', options: { response: { response: { responseFormat: 'json' } } } }, { credentials: cred('httpHeaderAuth', 'BMH · Kommo (token)') }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · WhatsApp · recebedor oficial (Meta)\n**Traz:** o webhook do app da BMH assinando o WhatsApp da recepção (coexistência com o Kommo)\n**Envia:** nada; grava em BMH_whatsapp_meta\n**Limites:** telefone só em código (SHA-256); CPF, telefone e e-mail mascarados no texto; guarda de 1 mês; áudio sem transcrição nesta fase\n\nNa virada: assinar o número com o app (scripts como o meta-whatsapp-assinar.py da Nexo) apontando para este endereço. A limpeza diária (4h37) apaga as vencidas.', width: 620, height: 220 }),
  };
  const cx = {}; liga(cx, n.verifica.name, n.responde.name);
  for (const [a, b] of [[n.recebe, n.prepara], [n.prepara, n.monta], [n.monta, n.grava], [n.monta, n.ehResp], [n.ehResp, n.cfgResp], [n.cfgResp, n.confTab], [n.confTab, n.decide], [n.decide, n.gravaResp], [n.decide, n.confirma], [n.confirma, n.separa], [n.separa, n.igut], [n.decide, n.confResp], [n.confResp, n.confManda], [n.decide, n.remarca], [n.remarca, n.separaD], [n.separaD, n.desmarca], [n.remarca, n.acha], [n.acha, n.remLead], [n.remLead, n.move], [n.move, n.notaLead], [n.monta, n.ehNps], [n.ehNps, n.cfgNps], [n.cfgNps, n.npsTab], [n.npsTab, n.npsDecide], [n.npsDecide, n.npsGrava], [n.npsDecide, n.npsResp], [n.npsResp, n.npsManda], [n.npsDecide, n.npsTarefa], [n.npsTarefa, n.npsAcha], [n.npsAcha, n.npsMontaT], [n.npsMontaT, n.npsCria]]) liga(cx, a.name, b.name);
  return { name: 'BMH · WhatsApp · recebedor oficial (Meta)', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none', saveDataErrorExecution: 'none' }) };   // tem conversa de paciente
}

// ---------------- conversões pelo iGut (22/10/2026): avaliou e iniciou, em ensaio, sem enviar ----------------
function fluxoConversoes() {
  x = 0;
  const IGUT = cred('httpCustomAuth', 'BMH · iGut (acesso)');
  IDS.conversoes ||= {}; IDS.conversoes.manual ||= 'bmh-conversoes-' + crypto.randomBytes(6).toString('hex');
  const n = {
    agenda: no('Todo dia às 7h23', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '23 7 * * *' }] } }),
    manual: no('Rodar agora', 'n8n-nodes-base.webhook', 2, { path: IDS.conversoes.manual, responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    ontem: no('Ontem', 'n8n-nodes-base.code', 2, { jsCode: "// à mão: ?dia=AAAA-MM-DD refaz outro dia\nlet q = {}; try { q = $('Rodar agora').first().json.query || {}; } catch (e) {}\nconst dia = /^\\d{4}-\\d{2}-\\d{2}$/.test(q.dia || '') ? q.dia : $now.setZone('America/Sao_Paulo').minus({ days: 1 }).toISODate();\nreturn [{ json: { dia } }];" }),
    pac: le('Pacientes (tabela)', 'BMH_financeiro_paciente'),
    ag: no('Agenda de ontem', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.igut.med.br/v2/consultas/buscar', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ 'Agendamento.data': $('Ontem').first().json.dia, 'Agendamento.data_fim': $('Ontem').first().json.dia }) }}", options: { timeout: 120000 } },
      { credentials: IGUT, executeOnce: true }),
    monta: no('Monta os eventos', 'n8n-nodes-base.code', 2, { jsCode: ler('../../conversoes/eventos-igut.js').replace('/*__SHA256__*/', ler('../../comum/sha256.js')) }, { executeOnce: true }),
    grava: grava('Grava as conversões', 'BMH_conversoes'),
    resumo: no('Resumo', 'n8n-nodes-base.code', 2, { jsCode: "const it = $('Monta os eventos').all().map((i) => i.json);\nreturn [{ json: { dia: $('Ontem').first().json.dia, avaliou: it.filter((r) => r.evento === 'avaliou').length, iniciou: it.filter((r) => r.evento === 'iniciou').length, com_telefone: it.filter((r) => r.telefone_hash).length, com_email: it.filter((r) => r.email_hash).length } }];" }, { executeOnce: true }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Conversões · eventos do iGut\n**Traz:** a agenda de ontem no iGut e o histórico de pacientes (BMH_financeiro_paciente)\n**Envia:** nada (ensaio); grava avaliou e iniciou em BMH_conversoes\n**Limites:** uma vez por paciente por dia; telefone e e-mail só em código (SHA-256); o agendou vem da passagem do Kommo (BMH · Kommo · passagem para a unidade)\n\nO envio à Meta (pixel e conjunto de dados do WhatsApp) e ao Google (Data Manager) entra depois do parágrafo de medição na política de privacidade, primeiro em teste, como na Nexo.', width: 620, height: 220 }),
  };
  const cx = {}; liga(cx, n.agenda.name, n.ontem.name); liga(cx, n.manual.name, n.ontem.name);
  for (const [a, b] of [[n.ontem, n.pac], [n.pac, n.ag], [n.ag, n.monta], [n.monta, n.grava], [n.grava, n.resumo]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Conversões · eventos do iGut', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- clique no WhatsApp do site (22/10/2026): recebe da tag do Tag Manager e grava, sem dado pessoal ----------------
function fluxoCliques() {
  x = 0;
  IDS.origem ||= {}; IDS.origem.clique ||= 'bmh-site-whatsapp-' + crypto.randomBytes(6).toString('hex');
  const n = {
    recebe: no('Recebe o clique', 'n8n-nodes-base.webhook', 2, { httpMethod: 'POST', path: IDS.origem.clique, responseMode: 'onReceived', options: {} }, { webhookId: crypto.randomUUID() }),
    limpa: codigo('Limpa o clique', '../../origem/clique-recebe.js', { executeOnce: true }),
    grava: grava('Grava o clique', 'BMH_cliques_site'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Site · clique no WhatsApp\n**Traz:** a tag "BMH · origem do clique no WhatsApp" do Tag Manager (integracoes/tag-manager/tag-clique-whatsapp.html)\n**Envia:** nada; grava em BMH_cliques_site\n**Limites:** sem dado pessoal (página, botão, começo da mensagem pronta, gclid, UTMs, entrada e site de origem); 200 caracteres por campo\n\nO fluxo de origem do Kommo liga cada conversa ao clique mais recente da mesma página (3 min depois a 180 min antes), como na Nexo.', width: 620, height: 200 }),
  };
  const cx = {}; for (const [a, b] of [[n.recebe, n.limpa], [n.limpa, n.grava]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Site · clique no WhatsApp', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- envio das conversões à Meta e ao Google (22/10/2026) ----------------
function fluxoEnvioConversoes() {
  x = 0;
  const META = { httpQueryAuth: { id: 'HXdesRATFOJkYxhK', name: 'BMH · Meta Instagram (token)' } };   // token do usuário do sistema "Claude BMH" (só graph.facebook.com)
  IDS.conversoes ||= {}; IDS.conversoes.envio ||= 'bmh-conversoes-envio-' + crypto.randomBytes(6).toString('hex');
  const n = {
    agenda: no('Todo dia às 8h17', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '17 8 * * *' }] } }),
    manual: no('Rodar agora', 'n8n-nodes-base.webhook', 2, { path: IDS.conversoes.envio, responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    config: le('Config', 'BMH_config'),
    tab: le('Conversões (tabela)', 'BMH_conversoes'),
    monta: codigo('Monta os envios', '../../conversoes/envio-monta.js', { executeOnce: true }),
    seMeta: se('Manda à Meta?', '={{ $json.manda_meta }}'),
    meta: no('Meta · envia', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://graph.facebook.com/v23.0/1526867428059043/events', authentication: 'genericCredentialType', genericAuthType: 'httpQueryAuth',
      sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify($('Monta os envios').first().json.meta_corpo) }}", options: { timeout: 60000 } }, { credentials: META, executeOnce: true, onError: 'continueRegularOutput', alwaysOutputData: true }),
    token: no('Google · renova o acesso', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://oauth2.googleapis.com/token', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', sendBody: true, contentType: 'json', specifyBody: 'json', jsonBody: '{}', options: {} }, { credentials: ADS, executeOnce: true }),
    lotes: no('Lotes do Google', 'n8n-nodes-base.code', 2, { jsCode: "const m = $('Monta os envios').first().json;\nreturn m.manda_google ? m.google.map((g) => ({ json: g })) : [];" }, { executeOnce: true, alwaysOutputData: true }),
    seLote: se('Tem lote?', '={{ !!$json.destino }}'),
    google: no('Google · envia', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://datamanager.googleapis.com/v1/events:ingest', sendHeaders: true,
      headerParameters: { parameters: [{ name: 'Authorization', value: "={{ 'Bearer ' + $('Google · renova o acesso').first().json.access_token }}" }] },
      sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.corpo) }}', options: { timeout: 60000 } }, { onError: 'continueRegularOutput', alwaysOutputData: true }),
    marca: codigo('Marca os enviados', '../../conversoes/envio-marca.js', { executeOnce: true }),
    filtra: no('Só as linhas', 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
      conditions: [{ id: crypto.randomUUID(), leftValue: '={{ $json.chave }}', rightValue: '', operator: { type: 'string', operation: 'notEmpty', singleValue: true } }] }, options: {} }),
    grava: grava('Grava o enviado', 'BMH_conversoes'),
    resumo: no('Resumo', 'n8n-nodes-base.code', 2, { jsCode: "return $('Marca os enviados').all().filter((i) => i.json.resumo);" }, { executeOnce: true }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Conversões · envio (Meta e Google)\n**Traz:** BMH_conversoes (avaliou e iniciou, do iGut; agendou, da passagem do Kommo, desde 17/11/2026)\n**Envia:** Meta (API de Conversões, pixel 1526867428059043, presencial; agendou = Schedule) e Google Ads (Data Manager, conversões secundárias 7864686655 avaliou, 7864686658 iniciou e 7907222094 agendou)\n**Limites:** só telefone e e-mail em código; sem nome, tratamento nem valor; uma vez por evento (chave); marca enviado só no modo real\n\nModo: ?modo= no Rodar agora ou a chave conversoes_envio_modo (simular | teste | real). Política de privacidade com o parágrafo de medição desde 07/10/2026.', width: 620, height: 240 }),
  };
  const cx = {}; liga(cx, n.agenda.name, n.config.name); liga(cx, n.manual.name, n.config.name);
  for (const [a, b] of [[n.config, n.tab], [n.tab, n.monta], [n.monta, n.seMeta], [n.meta, n.token], [n.token, n.lotes], [n.lotes, n.seLote], [n.google, n.marca]]) liga(cx, a.name, b.name);
  cx[n.seMeta.name] = { main: [[{ node: n.meta.name, type: 'main', index: 0 }], [{ node: n.token.name, type: 'main', index: 0 }]] };
  cx[n.seLote.name] = { main: [[{ node: n.google.name, type: 'main', index: 0 }], [{ node: n.marca.name, type: 'main', index: 0 }]] };
  cx[n.marca.name] = { main: [[{ node: n.filtra.name, type: 'main', index: 0 }, { node: n.resumo.name, type: 'main', index: 0 }]] };
  liga(cx, n.filtra.name, n.grava.name);
  return { name: 'BMH · Conversões · envio (Meta e Google)', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- origem das conversas do WhatsApp (22/10/2026): frase, clique e "provável pelo tempo", sem o Kommo ----------------
function fluxoOrigemConversas() {
  x = 0;
  const filtro = (nome, valor) => no(nome, 'n8n-nodes-base.filter', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, combinator: 'and',
    conditions: [{ id: crypto.randomUUID(), leftValue: '={{ $json.tipo }}', rightValue: valor, operator: { type: 'string', operation: 'equals' } }] }, options: {} });
  const n = {
    agenda: no('A cada 10 minutos', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '4,14,24,34,44,54 * * * *' }] } }),
    msgs: leMensagens(), cliques: le('Cliques (tabela)', 'BMH_cliques_site'), feitas: le('Origem das conversas (tabela)', 'BMH_origem_conversas'),
    liga_: codigo('Liga cliques e conversas', '../../origem/liga-conversas.js', { executeOnce: true }),
    soConv: filtro('Só as conversas', 'conversa'), gravaConv: grava('Grava a origem da conversa', 'BMH_origem_conversas'),
    soClique: filtro('Só os cliques ligados', 'clique'), gravaClique: grava('Marca o clique ligado', 'BMH_cliques_site'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Origem · conversas do WhatsApp\n**Traz:** BMH_whatsapp_meta (recebedor oficial), BMH_cliques_site (tag do Tag Manager)\n**Envia:** nada; grava BMH_origem_conversas e marca o clique ligado\n**Limites:** últimas 24 h; conversa nova = sem mensagem do mesmo telefone nos 7 dias anteriores; provável pelo tempo só com 1 conversa e 1 clique, como na Nexo\n\nNa virada, o fluxo de origem do Kommo lê esta tabela pelo telefone em código para levar gclid e UTMs ao lead.', width: 620, height: 220 }),
  };
  const cx = {}; for (const [a, b] of [[n.agenda, n.msgs], [n.msgs, n.cliques], [n.cliques, n.feitas], [n.feitas, n.liga_], [n.liga_, n.soConv], [n.soConv, n.gravaConv], [n.liga_, n.soClique], [n.soClique, n.gravaClique]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Origem · conversas do WhatsApp', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- lembrete do celular da Asa Sul (22/10/2026) ----------------
// O WhatsApp da recepção está em coexistência (app + API oficial). Se o WhatsApp Business ficar 14 dias sem ser aberto no
// celular, a Meta desliga a coexistência e o recebedor e o Kommo param de receber. Dias 1, 11 e 21: intervalo de até 11 dias.
function fluxoLembreteCelular() {
  x = 0;
  const n = {
    agenda: no('Dias 1, 11 e 21 às 9h07', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '7 9 1,11,21 * *' }] } }),
    tg: no('Telegram · lembrete', 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: '📱 <b>Lembrete do WhatsApp da recepção</b>\nAbra hoje o WhatsApp Business no celular da Asa Sul, (61) 3346-6005. Basta abrir. Se o app ficar 14 dias sem ser aberto, a Meta desliga a conexão oficial e o recebedor (e o Kommo) param de receber as mensagens.', additionalFields: { appendAttribution: false, parse_mode: 'HTML' } }, { credentials: TG }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · WhatsApp · lembrete do celular\n**Traz:** nada\n**Envia:** um lembrete no Telegram nos dias 1, 11 e 21\n**Limites:** só lembra; não confere se o app foi aberto\n\nCoexistência (app + API oficial): 14 dias sem abrir o app no celular e a Meta desliga.', width: 520, height: 180 }),
  };
  const cx = {}; liga(cx, n.agenda.name, n.tg.name);
  return { name: 'BMH · WhatsApp · lembrete do celular', nodes: Object.values(n), connections: cx, settings: ajustes() };
}

// ---------------- texto do que saiu pelo Kommo (22/11/2026, pedido do Jorge) ----------------
// O recebedor da Meta só vê o status do que sai pelo Kommo (sem o texto). A cada 30 min, das 7h às 22h: eventos de mensagem
// enviada do Kommo → texto na conversa → casa com a linha sem texto de BMH_whatsapp_meta pelo telefone em código e pelo horário.
// O que o robô do n8n manda direto pela API (confirmação e recado) ganha uma descrição. Só lê o Kommo; só grava o texto.
function fluxoTextoKommo() {
  x = 0;
  IDS.whatsapp ||= {}; IDS.whatsapp.textoKommo ||= 'bmh-texto-kommo-' + crypto.randomBytes(6).toString('hex');
  const KOMMO = cred('httpHeaderAuth', 'BMH · Kommo (token)');
  const get = (name, url, extra = {}) => no(name, 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url, authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
    options: { response: { response: { responseFormat: 'text' } }, batching: { batch: { batchSize: 5, batchInterval: 1000 } } } }, { credentials: KOMMO, alwaysOutputData: true, ...extra });
  const n = {
    agenda: no('A cada 30 min (7h às 22h)', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '23,53 7-22 * * *' }] } }),
    manual: no('Rodar agora', 'n8n-nodes-base.webhook', 2, { path: IDS.whatsapp.textoKommo, responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    janela: no('Janela', 'n8n-nodes-base.code', 2, { jsCode: "// à mão: ?horas=N (até 72) para buscar mais para trás; padrão: 3 h\nlet q = {}; try { q = $('Rodar agora').first().json.query || {}; } catch (e) {}\nconst horas = Math.min(72, Math.max(1, Number(q.horas) || 3)), ate = Math.floor(Date.now() / 1000);\nreturn [{ json: { horas, de: ate - horas * 3600, ate } }];" }),
    msgs: leMensagens(),
    conf: le('Confirmações (tabela)', 'BMH_confirmacoes'),
    robo: codigo('Texto do robô', '../../whatsapp/texto-robo.js', { executeOnce: true }),
    gravaRobo: grava('Grava o texto do robô', 'BMH_whatsapp_meta'),
    paginas: no('Páginas', 'n8n-nodes-base.code', 2, { jsCode: "// 250 eventos por página; uma página a cada 6 h de janela (página vazia volta sem corpo)\nconst { horas, de, ate } = $('Janela').first().json;\nreturn Array.from({ length: Math.ceil(horas / 6) }, (_, k) => ({ json: { page: k + 1, de, ate } }));" }, { executeOnce: true }),
    ev: get('Eventos (Kommo)', "={{ 'https://bmh.kommo.com/api/v4/events?limit=250&page=' + $json.page + '&filter[type][]=outgoing_chat_message&filter[created_at][from]=' + $json.de + '&filter[created_at][to]=' + $json.ate }}"),
    talks: no('Conversas a ler', 'n8n-nodes-base.code', 2, { jsCode: "const corpo = (j) => { const t = j && typeof j.data === 'string' ? j.data : j; if (!t) return {}; if (typeof t === 'object') return t; try { return JSON.parse(t); } catch (e) { return {}; } };\nconst ids = new Set(); for (const p of $input.all()) for (const e of (corpo(p.json)._embedded?.events || [])) for (const v of e.value_after || []) if (v.message?.talk_id) ids.add(v.message.talk_id);\nreturn [...ids].map((talk_id) => ({ json: { talk_id } }));" }, { executeOnce: true }),
    conv: get('Conversa (Kommo)', "={{ 'https://bmh.kommo.com/api/v4/talks/' + $json.talk_id }}"),
    mens: get('Mensagens da conversa', "={{ 'https://bmh.kommo.com/api/v4/talks/' + $('Conversas a ler').item.json.talk_id + '/messages?limit=250&filter[created_at][from]=' + ($('Janela').first().json.de - 600) }}"),
    contQ: no('Contatos a ler', 'n8n-nodes-base.code', 2, { jsCode: "const corpo = (j) => { const t = j && typeof j.data === 'string' ? j.data : j; if (!t) return {}; if (typeof t === 'object') return t; try { return JSON.parse(t); } catch (e) { return {}; } };\nconst ids = [...new Set($('Conversa (Kommo)').all().map((p) => corpo(p.json).contact_id).filter(Boolean))], out = [];\nfor (let i = 0; i < ids.length; i += 50) out.push({ json: { q: ids.slice(i, i + 50).map((id) => 'filter[id][]=' + id).join('&') } });\nreturn out;" }, { executeOnce: true }),
    cont: get('Contatos (Kommo)', "={{ 'https://bmh.kommo.com/api/v4/contacts?limit=250&' + $json.q }}"),
    casa: no('Casa as mensagens', 'n8n-nodes-base.code', 2, { jsCode: ler('../../whatsapp/texto-kommo.js').replace('/*__SHA256__*/', ler('../../comum/sha256.js')) }, { executeOnce: true }),
    gravaK: grava('Grava o texto do Kommo', 'BMH_whatsapp_meta'),
    resumo: no('Resumo', 'n8n-nodes-base.code', 2, { jsCode: "// só contagens (é o que o \"Rodar agora\" devolve)\nconst n = (k) => { try { return $(k).all().length; } catch (e) { return 0; } };\nreturn [{ json: { horas: $('Janela').first().json.horas, conversas: n('Conversas a ler'), texto_do_kommo: n('Casa as mensagens'), texto_do_robo: n('Texto do robô') } }];" }, { executeOnce: true }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · WhatsApp · texto do que saiu pelo Kommo\n**Traz:** eventos de mensagem enviada do Kommo, o texto de cada conversa e o telefone do contato; BMH_whatsapp_meta e BMH_confirmacoes\n**Envia:** nada para fora; grava o texto nas linhas sem texto de BMH_whatsapp_meta\n**Limites:** casa pelo telefone em código e pelo horário (até 3 min); texto mascarado (CPF, telefone, e-mail); o que o robô manda direto pela API ganha só uma descrição; 5 chamadas por segundo ao Kommo\n\nA cada 30 min, das 7h às 22h, olhando as últimas 3 h. À mão: /webhook/' + IDS.whatsapp.textoKommo + '?horas=72 para buscar até 3 dias.', width: 620, height: 240 }),
  };
  const cx = {}; liga(cx, n.agenda.name, n.janela.name); liga(cx, n.manual.name, n.janela.name);
  for (const [a, b] of [[n.janela, n.msgs], [n.msgs, n.conf], [n.conf, n.robo], [n.robo, n.gravaRobo], [n.conf, n.paginas], [n.paginas, n.ev], [n.ev, n.talks], [n.talks, n.conv], [n.conv, n.mens], [n.mens, n.contQ], [n.contQ, n.cont], [n.cont, n.casa], [n.casa, n.gravaK], [n.gravaK, n.resumo]]) liga(cx, a.name, b.name);
  return { name: 'BMH · WhatsApp · texto do que saiu pelo Kommo', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

function fluxoSearchConsole() {
  x = 0;
  const GSC = 'https://www.googleapis.com/webmasters/v3/sites/https%3A%2F%2Fhiperbaricabrasilia.com.br%2F/searchAnalytics/query';
  const q = (ini, fim, extra) => "={{ JSON.stringify({ startDate: $('Datas').first().json." + ini + ", endDate: $('Datas').first().json." + fim + ", " + extra + " }) }}";
  const n = {
    agenda: no('Segunda às 7h07', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '7 7 * * 1' }] } }),
    manual: no('Rodar agora', 'n8n-nodes-base.webhook', 2, { path: 'bmh-google-organico-semana', responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    datas: no('Datas', 'n8n-nodes-base.code', 2, { jsCode: "let teste = false; try { teste = !!($('Rodar agora').first().json.query || {}).teste; } catch (e) {}\nconst fim = $now.setZone('America/Sao_Paulo').startOf('day').minus({ days: 3 }), ini = fim.minus({ days: 6 }), ini0 = ini.minus({ days: 7 }), fim0 = ini.minus({ days: 1 });\nreturn [{ json: { teste, ini: ini.toISODate(), fim: fim.toISODate(), ini0: ini0.toISODate(), fim0: fim0.toISODate(), iniBr: ini.toFormat('dd/LL'), fimBr: fim.toFormat('dd/LL') } }];" }),
    dia: http('Por dia', GSC, q('ini0', 'fim', "dimensions: ['date'], rowLimit: 100")),
    qa: http('Buscas · semana', GSC, q('ini', 'fim', "dimensions: ['query'], rowLimit: 500")),
    qb: http('Buscas · semana antes', GSC, q('ini0', 'fim0', "dimensions: ['query'], rowLimit: 500")),
    pg: http('Páginas · semana', GSC, q('ini', 'fim', "dimensions: ['page'], rowLimit: 200")),
    monta: codigo('Monta o relatório', 'search-console-semana.js'),
    tg: no('Telegram · Google orgânico', 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: '={{ $json.texto }}', additionalFields: { appendAttribution: false, parse_mode: 'HTML' } }, { credentials: TG }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Google orgânico · semana\n**Traz:** Search Console (7 dias que terminam 3 dias antes, contra os 7 anteriores)\n**Envia:** uma mensagem no Telegram toda segunda às 7h07\n**Limites:** menos de 200 palavras; uma ação de 10 minutos; sem alarme (queda só com confirmação). Manual: /webhook/bmh-google-organico-semana?teste=1. Código: integracoes/painel/n8n/search-console-semana.js.', width: 520, height: 220 }),
  };
  const cx = {}; liga(cx, n.agenda.name, n.datas.name); liga(cx, n.manual.name, n.datas.name);
  for (const [a, b] of [[n.datas, n.dia], [n.dia, n.qa], [n.qa, n.qb], [n.qb, n.pg], [n.pg, n.monta], [n.monta, n.tg]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Google orgânico · semana', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'all' }) };
}

// ---------------- radar de concorrentes e notícias (15/10/2026) ----------------
function fluxoRadar() {
  x = 0;
  const OPENAI = cred('httpHeaderAuth', 'BMH · OpenAI · transcrição de áudio');
  const R = '../../radar/n8n/';
  const n = {
    agenda: no('Todo dia às 6h41', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '41 6 * * *' }] } }),
    manual: no('Rodar agora', 'n8n-nodes-base.webhook', 2, { path: 'bmh-radar', responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    le: codigo('Lê as fontes', R + 'radar-le.js', { executeOnce: true }),
    pag: le('Páginas vistas', 'BMH_radar_paginas'), it: le('Notícias vistas', 'BMH_radar_itens'),
    comp: codigo('Compara', R + 'radar-compara.js', { executeOnce: true }),
    temIa: se('Tem leitura com IA?', '={{ !$json.sem_ia }}'),
    ia: no('IA · lê a novidade', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.openai.com/v1/chat/completions', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
      sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.corpo) }}', options: { timeout: 120000, batching: { batch: { batchSize: 1, batchInterval: 1000 } }, response: { response: { neverError: true, responseFormat: 'json' } } } }, { credentials: OPENAI }),
    aviso: codigo('Monta o aviso', R + 'radar-aviso.js', { executeOnce: true }),
    envia: se('Tem o que avisar?', '={{ $json.enviar }}'),
    tg: no('Telegram · radar', 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: '={{ $json.texto }}', additionalFields: { appendAttribution: false, parse_mode: 'HTML', disable_web_page_preview: true } }, { credentials: TG }),
    pgs: no('Páginas a gravar', 'n8n-nodes-base.code', 2, { jsCode: "return $('Monta o aviso').first().json.paginas.map((json) => ({ json }));" }),
    grPg: { ...grava('Grava páginas vistas', 'BMH_radar_paginas'), executeOnce: false },
    its: no('Notícias a gravar', 'n8n-nodes-base.code', 2, { jsCode: "return $('Monta o aviso').first().json.itens.map((json) => ({ json }));" }),
    grIt: grava('Grava notícias vistas', 'BMH_radar_itens'),
    volta: no('Aviso montado', 'n8n-nodes-base.code', 2, { jsCode: "return [{ json: $('Monta o aviso').first().json }];" }, { executeOnce: true }),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Radar · concorrentes e notícias\n**Traz:** páginas públicas de 7 concorrentes (Oxi, Infinita, CHB, HiperCure, Rinnovare, Daher) e notícias do CFM, SBMH (feeds), ANVISA e UHMS\n**Envia:** aviso no Telegram só quando há novidade que importa (mudança de preço, convênio, unidade, serviço) ou notícia do tema, com rascunho de post para aprovar; avisa também site que bloqueou\n**Limites:** regra única de leitura (robots.txt, MadeiroLeitor, 3 s entre pedidos, para no bloqueio, sem disfarce); texto limpo e tratado como dado antes da IA; no máximo 6 leituras com IA por dia; nada publicado; primeira leitura só guarda. Manual: /webhook/bmh-radar?teste=1. Código: integracoes/radar/n8n/.', width: 600, height: 280 }),
  };
  const cx = {}; liga(cx, n.agenda.name, n.le.name); liga(cx, n.manual.name, n.le.name);
  // grava o que foi visto antes de avisar: nada é avisado sem estar gravado (e o aviso é o último passo do "Rodar agora")
  for (const [a, b] of [[n.le, n.pag], [n.pag, n.it], [n.it, n.comp], [n.comp, n.temIa], [n.ia, n.aviso], [n.aviso, n.pgs], [n.pgs, n.grPg], [n.grPg, n.its], [n.its, n.grIt], [n.grIt, n.volta], [n.volta, n.envia]]) liga(cx, a.name, b.name);
  cx[n.temIa.name] = { main: [[{ node: n.ia.name, type: 'main', index: 0 }], [{ node: n.aviso.name, type: 'main', index: 0 }]] };
  cx[n.envia.name] = { main: [[{ node: n.tg.name, type: 'main', index: 0 }], []] };
  return { name: 'BMH · Radar · concorrentes e notícias', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- vigia de fluxos parados (15/10/2026) ----------------
// cada fluxo agendado anota em BMH_vigia quando começou; prazo máximo em horas, com folga (nunca alarme falso)
const VIGIA = { conversas: 2, envio: 26, conversoes: 26, confirmacao: 26, radar: 26, organico: 170, grava: 26, igut: 26, guardiao: 26, resumo: 26, numeros: 26, medicao: 170, mensal: 745, plantoes: 745, avaliacoes: 11 };
function comVigia(chave, f) {
  if (!VIGIA[chave]) return f;
  const gatilhos = f.nodes.filter((n) => n.type === 'n8n-nodes-base.scheduleTrigger'); if (!gatilhos.length) return f;
  const marca = no('Vigia · marca que rodou', 'n8n-nodes-base.code', 2, { jsCode: `return [{ json: { chave: '${chave}', nome: ${JSON.stringify(f.name)}, ultima_vez: $now.toISO(), max_horas: ${VIGIA[chave]}, avisado_em: '' } }];` });
  const gr = { ...grava('Vigia · grava', 'BMH_vigia'), onError: 'continueRegularOutput' };
  marca.position = [gatilhos[0].position[0] + 260, gatilhos[0].position[1] + 420]; gr.position = [marca.position[0] + 260, marca.position[1]];
  f.nodes.push(marca, gr);
  for (const g of gatilhos) liga(f.connections, g.name, marca.name);
  liga(f.connections, marca.name, gr.name);
  return f;
}
function fluxoVigia() {
  x = 0;
  const n = {
    agenda: no('De hora em hora (7h–22h)', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '23 7-22 * * *' }] } }),
    manual: no('Rodar agora', 'n8n-nodes-base.webhook', 2, { path: 'bmh-vigia', responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    tab: le('Vigia (tabela)', 'BMH_vigia'),
    atr: codigo('Atrasados', 'vigia-atrasados.js'),
    tg: no('Telegram · fluxo parado', 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: '={{ $json.texto }}', additionalFields: { appendAttribution: false, parse_mode: 'HTML' } }, { credentials: TG }),
    marca: no('Marca o aviso', 'n8n-nodes-base.code', 2, { jsCode: "return $('Atrasados').first().json.avisar.map((json) => ({ json }));" }),
    gr: grava('Grava o aviso', 'BMH_vigia'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Vigia · fluxos parados\n**Traz:** BMH_vigia (cada fluxo agendado anota quando começou)\n**Envia:** aviso no Telegram quando um fluxo passou do prazo normal sem rodar\n**Limites:** um aviso por problema; só das 7h às 22h; prazo com folga (diário 26 h, avaliações 11 h, semanal 170 h, mensal 745 h). Erro de execução fica com o Alerta de falha; execução travada estoura o limite de 1 h e vira erro. Manual: /webhook/bmh-vigia. Código: integracoes/painel/n8n/vigia-atrasados.js.', width: 560, height: 240 }),
  };
  const cx = {}; liga(cx, n.agenda.name, n.tab.name); liga(cx, n.manual.name, n.tab.name);
  for (const [a, b] of [[n.tab, n.atr], [n.atr, n.tg], [n.tg, n.marca], [n.marca, n.gr]]) liga(cx, a.name, b.name);
  return { name: 'BMH · Vigia · fluxos parados', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'all' }) };
}

// ---------------- nota do Google para o site (14/10/2026) ----------------
function fluxoNota() {
  x = 0;
  const n = {
    pedido: no('Pedido do site', 'n8n-nodes-base.webhook', 2, { path: 'bmh-nota-google', responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    token: no('Google · renova o acesso', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://oauth2.googleapis.com/token', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', sendBody: true, contentType: 'json', specifyBody: 'json', jsonBody: '{}', options: {} }, { credentials: ADS, executeOnce: true }),
    nota: no('Nota e total por unidade', 'n8n-nodes-base.code', 2, { jsCode: ler('../../perfil-google/n8n/nota-site.js').replace('__CHAVE__', process.env.NOTA_GOOGLE_CHAVE) }),
    nota_: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Perfil do Google · nota para o site\n**Traz:** nota e total de avaliações das duas fichas\n**Envia:** a resposta para o snippet do site\n**Limites:** só com a chave; só lê\n\nChamado pelo snippet "BMH · nota do Google" do WordPress (no máximo 2 vezes por dia, com chave): devolve a nota e o total de avaliações da Asa Sul e de Taguatinga, que a home mostra. Só leitura. Código em integracoes/perfil-google/n8n/nota-site.js.', width: 520, height: 200 }),
  };
  const cx = {}; liga(cx, n.pedido.name, n.token.name); liga(cx, n.token.name, n.nota.name);
  return { name: 'BMH · Perfil do Google · nota para o site', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };
}

// ---------------- avaliações do Perfil do Google (14/10/2026) ----------------
function fluxoAvaliacoes() {
  x = 0;
  IDS.avaliacoes ||= { caminho: 'bmh-perfil-avaliacoes-' + crypto.randomBytes(6).toString('hex') };
  const OPENAI = cred('httpHeaderAuth', 'BMH · OpenAI · transcrição de áudio');
  const n = {
    agenda: no('A cada 30 min (7h–21h)', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '7,37 7-21 * * *' }] } }),
    manual: no('Rodar agora', 'n8n-nodes-base.webhook', 2, { path: IDS.avaliacoes.caminho, responseMode: 'lastNode', options: {} }, { webhookId: crypto.randomUUID() }),
    token: no('Google · renova o acesso', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://oauth2.googleapis.com/token', authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth', sendBody: true, contentType: 'json', specifyBody: 'json', jsonBody: '{}', options: {} }, { credentials: ADS, executeOnce: true }),
    perfil: codigo('Avaliações do perfil', '../../perfil-google/n8n/avaliacoes-le.js', { executeOnce: true }),
    ja: le('Já propostas', 'BMH_avaliacoes_google'),
    novas: codigo('Novas', '../../perfil-google/n8n/avaliacoes-novas.js', { executeOnce: true }),
    ia: no('IA · escreve a resposta', 'n8n-nodes-base.httpRequest', 4.2, { method: 'POST', url: 'https://api.openai.com/v1/chat/completions', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
      sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.corpo) }}', options: { timeout: 120000, batching: { batch: { batchSize: 1, batchInterval: 500 } }, response: { response: { neverError: true, responseFormat: 'json' } } } }, { credentials: OPENAI }),
    confere: codigo('Confere a resposta', '../../perfil-google/n8n/avaliacoes-confere.js'),
    teste: se('Só teste?', "={{ $('Avaliações do perfil').first().json.teste }}"),
    tgTeste: no('Telegram · teste', 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: '={{ $json.texto }}', additionalFields: { appendAttribution: false, parse_mode: 'HTML' } }, { credentials: TG }),
    tg: no('Telegram · sugestão', 'n8n-nodes-base.telegram', 1.2, { chatId: CHAT, text: '={{ $json.texto }}', additionalFields: { appendAttribution: false, parse_mode: 'HTML' }, replyMarkup: 'inlineKeyboard',
      inlineKeyboard: { rows: [{ row: { buttons: [{ text: '✅ Publicar', additionalFields: { callback_data: '=av:{{ $json.codigo }}:p' } }, { text: '⏭️ Ignorar', additionalFields: { callback_data: '=av:{{ $json.codigo }}:i' } }] } }] } }, { credentials: TG }),
    onde: codigo('Onde ficou a mensagem', '../../perfil-google/n8n/avaliacoes-mensagem.js'),
    grava: grava('Grava a proposta', 'BMH_avaliacoes_google'),
    nota: no('Sobre este fluxo', 'n8n-nodes-base.stickyNote', 1, { content: '## BMH · Perfil do Google · avaliações\n**Traz:** avaliações sem resposta das duas fichas\n**Envia:** sugestão de resposta no Telegram\n**Limites:** nada é publicado sem o toque do Jorge; até 5 por rodada; não repete avaliação\n\nA cada 30 min, das 7h às 21h: avaliação sem resposta nos perfis Asa Sul e Taguatinga → sugestão (gpt-5.5, regras da skill responder-avaliacoes, seção BMH, com sigilo de cirurgia e sessão; 4 ou 5 estrelas sem texto usa frase curta pronta) → Telegram (robô BMH alertas) com Publicar / Ignorar; responder à mensagem com outro texto publica esse texto (fluxo BMH · Telegram · botões). Até 5 por rodada. Nada é publicado sem o toque do Jorge. Tabela BMH_avaliacoes_google (código, unidade, nota, data, sugestão, decisão; sem nome nem texto de quem avaliou). Teste: /webhook/' + IDS.avaliacoes.caminho + '?modo=teste&simular=1 (2 mais recentes, não grava nem publica). Código em integracoes/perfil-google/n8n/.', width: 600, height: 280 }),
  };
  const cx = {};
  liga(cx, n.agenda.name, n.token.name); liga(cx, n.manual.name, n.token.name);
  for (const [a, b] of [[n.token, n.perfil], [n.perfil, n.ja], [n.ja, n.novas], [n.novas, n.ia], [n.ia, n.confere], [n.confere, n.teste], [n.tg, n.onde], [n.onde, n.grava]]) liga(cx, a.name, b.name);
  cx[n.teste.name] = { main: [[{ node: n.tgTeste.name, type: 'main', index: 0 }], [{ node: n.tg.name, type: 'main', index: 0 }]] };
  return { name: 'BMH · Perfil do Google · avaliações', nodes: Object.values(n), connections: cx, settings: ajustes({ saveDataSuccessExecution: 'none' }) };   // texto das avaliações não fica guardado
}

(async () => {
  IDS.fluxos = IDS.fluxos || {};
  const tags = (await api('tags?limit=100', 'GET')).data || []; const tagBMH = tags.find((t) => t.name === 'BMH');
    const so = process.argv.slice(2);   // ex.: node montar.js pagina guardiao (só esses)
  // o alerta vem primeiro: os outros precisam do id dele (errorWorkflow)
  const fluxos = { alerta: fluxoAlerta, grava: fluxoGrava, pagina: fluxoPagina, igut: fluxoIgut, guardiao: fluxoGuardiao, botoes: fluxoBotoes, resumo: fluxoResumo, medicao: fluxoMedicao, mensal: fluxoMensal, numeros: fluxoNumeros, diretoria: fluxoPainelDiretoria, faturamento: () => fluxoPainelDiretoria('faturamento'), dre: fluxoDreAtualiza, drePagina: fluxoDrePagina, plantoes: fluxoPlantoes, plantoesEmails: fluxoPlantoesEmails, avaliacoes: fluxoAvaliacoes, nota: fluxoNota, vigia: fluxoVigia, organico: fluxoSearchConsole, radar: fluxoRadar, confirmacao: fluxoConfirmacao, origem: fluxoOrigem, passagem: fluxoPassagem, agendouKommo: fluxoAgendouKommo, nps: fluxoNps, recebedor: fluxoRecebedor, conversoes: fluxoConversoes, cliques: fluxoCliques, envio: fluxoEnvioConversoes, conversas: fluxoOrigemConversas, celular: fluxoLembreteCelular, textoKommo: fluxoTextoKommo };
  for (const [chave, monta] of Object.entries(fluxos).filter(([k]) => !so.length || so.includes(k))) {
    const f = comVigia(chave, monta());
    if (!/^BMH · /.test(f.name)) throw new Error('nome sem BMH');
    let id = IDS.fluxos[chave];
    // a Central põe "Central · cópia do Telegram" depois de cada envio ao Telegram (monta.py, 09/11/2026); o PUT daqui
    // apagava esses nós (06/12/2026, plantões). Se o fluxo no ar tinha, devolve pelo mesmo script da Central.
    const COPIA = path.join(process.env.HOME, 'Downloads/Central_Claude/scripts/telegram-copia/monta.py');
    if (id) { const vivo = await api('workflows/' + id, 'GET'); const copia = (vivo.nodes || []).find((n) => n.name.startsWith('Central · cópia do Telegram'));
      if (copia && fs.existsSync(COPIA)) { const sub = copia.parameters?.workflowId?.value;
        const r = JSON.parse(require('child_process').execFileSync('python3', [COPIA, 'acrescenta', sub], { input: JSON.stringify(f) }).toString());
        f.nodes = r.nodes; f.connections = r.connections; console.log('  cópia do Telegram da Central mantida'); }
      await api('workflows/' + id, 'PUT', f); console.log('atualizado:', f.name, id); }
    else { const r = await api('workflows', 'POST', f); id = IDS.fluxos[chave] = r.id; console.log('criado:', f.name, id); }
    fs.writeFileSync(path.join(RAIZ, 'n8n-ids.json'), JSON.stringify(IDS, null, 1));
    if (tagBMH) await api(`workflows/${id}/tags`, 'PUT', [{ id: tagBMH.id }]);
    const atual = await api('workflows/' + id, 'GET');
    if (!atual.active) {   // o alerta também: desligado, o n8n não chama o fluxo de erro (conferido em 12/10/2026)
      await api(`workflows/${id}/activate`, 'POST'); console.log('  ligado'); }
  }
  fs.writeFileSync(path.join(RAIZ, 'n8n-ids.json'), JSON.stringify(IDS, null, 1));
})().catch((e) => { console.error('ERRO', e.message); process.exit(1); });
