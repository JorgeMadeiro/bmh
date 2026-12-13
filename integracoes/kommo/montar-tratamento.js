#!/usr/bin/env node
/**
 * Cria ou atualiza no n8n dois fluxos do Kommo da BMH (13/12/2026, Jorge: "pode criar os campos e montar os fluxos"):
 *   "BMH · Kommo · tratamento do iGut"  (6h47 e 18h47: campos do grupo "Tratamento (iGut)" nos leads das unidades)
 *   "BMH · Kommo · já foi paciente"      (a cada 15 min das 7h às 21h: etiqueta e campos no lead novo de quem já fez sessão)
 * Código dos nós principais em tratamento-calcula.js e ja-foi-paciente.js (mesma pasta). Só mexe nesses dois fluxos, pelo nome
 * exato; antes de atualizar, guarda cópia em dados/n8n-copias/. Os dois nascem em ensaio (BMH_config sem a chave = ensaio).
 * Uso: node --env-file=.env integracoes/kommo/montar-tratamento.js [--ativar]
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const AQUI = __dirname, RAIZ = path.join(AQUI, '..', '..');
const H = { 'X-N8N-API-KEY': process.env.N8N_API_KEY, 'Content-Type': 'application/json' };
const api = async (rota, metodo = 'GET', corpo) => { const r = await fetch(process.env.N8N_URL + '/api/v1/' + rota, { method: metodo, headers: H, body: corpo ? JSON.stringify(corpo) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } if (!r.ok) throw new Error(metodo + ' ' + rota + ' ' + r.status + ' ' + t.slice(0, 400)); return j; };
const T = JSON.parse(fs.readFileSync(path.join(AQUI, '..', 'painel', 'n8n-ids.json'), 'utf8')).tabelas;
const TAG_BMH = 'xJm0tKyzGltUHh7S', ALERTA = '7u3CuyjESsHmCtMW';
const KOMMO = { httpHeaderAuth: { id: 'xpwKz2vMUxgqhNBo', name: 'BMH · Kommo (token)' } }, IGUT = { httpCustomAuth: { id: 'ZezjclTyK2soW4a8', name: 'BMH · iGut (acesso)' } };
const REDE = { retryOnFail: true, maxTries: 3, waitBetweenTries: 5000 };
const uid = () => crypto.randomUUID();
let col = 0; const pos = () => [col++ * 240, 304];
const no = (name, type, typeVersion, parameters, extra = {}) => ({ id: uid(), name, type, typeVersion, position: pos(), parameters, ...extra });
const code = (name, jsCode, extra) => no(name, 'n8n-nodes-base.code', 2, { jsCode }, extra);
const tabela = (name, t, extra) => no(name, 'n8n-nodes-base.dataTable', 1.1, { operation: 'get', dataTableId: { __rl: true, value: T[t], mode: 'id', cachedResultName: t }, returnAll: true }, { alwaysOutputData: true, executeOnce: true, ...extra });
const kommo = (name, url, extra = {}, params = {}) => no(name, 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url, authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
  options: { batching: { batch: { batchSize: 5, batchInterval: 1000 } }, response: { response: { responseFormat: 'json' } } }, ...params }, { credentials: KOMMO, ...REDE, ...extra });
// sem formato de resposta fixo: com "json", a última página (204, corpo vazio) quebra o nó (como na passagem)
const paginado = (name, url, query) => no(name, 'n8n-nodes-base.httpRequest', 4.2, { method: 'GET', url, authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
  sendQuery: true, specifyQuery: 'keypair', queryParameters: { parameters: query },
  options: { pagination: { pagination: { parameters: { parameters: [{ type: 'qs', name: 'page', value: '={{ $pageCount + 1 }}' }] }, paginationCompleteWhen: 'receiveSpecificStatusCodes', statusCodesWhenComplete: '204', limitPagesFetched: true, maxRequests: 40, requestInterval: 300 } } } }, { credentials: KOMMO, ...REDE, executeOnce: true, alwaysOutputData: true });
const igut = (name, url, corpo, batch) => no(name, 'n8n-nodes-base.httpRequest', 4.2, { method: corpo ? 'POST' : 'GET', url, authentication: 'genericCredentialType', genericAuthType: 'httpCustomAuth',
  ...(corpo ? { sendBody: true, specifyBody: 'json', jsonBody: corpo } : {}), options: { timeout: 180000, batching: { batch } } }, { credentials: IGUT, ...REDE, onError: 'continueRegularOutput' });
const gatilhos = (cron, caminho) => [
  no('Agendado', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: cron }] } }),
  { ...no('Rodar agora', 'n8n-nodes-base.webhook', 2, { httpMethod: 'GET', path: caminho, responseMode: 'lastNode', options: {} }), webhookId: uid(), position: [0, 496] }];
const nota = (texto) => ({ id: uid(), name: 'Sobre este fluxo', type: 'n8n-nodes-base.stickyNote', typeVersion: 1, position: [0, -32], parameters: { content: texto, width: 720, height: 300 } });
const liga = (nodes, extras = {}) => { const c = {}; for (let k = 0; k + 1 < nodes.length; k++) (c[nodes[k]] ||= { main: [[]] }).main[0].push({ node: nodes[k + 1], type: 'main', index: 0 });
  for (const [de, para] of Object.entries(extras)) for (const p of para) (c[de] ||= { main: [[]] }).main[0].push({ node: p, type: 'main', index: 0 }); return c; };
const SETTINGS = { executionOrder: 'v1', timezone: 'America/Sao_Paulo', saveDataErrorExecution: 'all', saveDataSuccessExecution: 'none', executionTimeout: 1800, errorWorkflow: ALERTA };
const ler = (n) => fs.readFileSync(path.join(AQUI, n), 'utf8');

// ───────────── Fluxo 1: tratamento do iGut ─────────────
function fluxoTratamento() {
  col = 0; const [ag, ra] = gatilhos('47 6,18 * * *', 'bmh-kommo-tratamento-' + crypto.randomBytes(6).toString('hex')); col = 1;
  const n = [
    tabela('Config', 'BMH_config'),
    code('Dias da agenda', "// 45 dias para trás e 30 para a frente, um dia por chamada (o mês inteiro dá 504 no iGut)\nconst h = $now.setZone('America/Sao_Paulo').startOf('day'); const out = [];\nfor (let k = -45; k <= 30; k++) out.push({ json: { d: h.plus({ days: k }).toISODate() } });\nreturn out;"),
    igut('Agenda (dia a dia)', 'https://api.igut.med.br/v2/consultas/buscar', "={{ JSON.stringify({ 'Agendamento.data': $json.d, 'Agendamento.data_fim': $json.d }) }}", { batchSize: 3, batchInterval: 300 }),
    code('Períodos da produção', "// faturas do particular: 60 dias até hoje, em 2 pedaços de 30 dias\nconst h = $now.setZone('America/Sao_Paulo').startOf('day');\nreturn [[-60, -31], [-30, 0]].map(([a, b]) => ({ json: { ini: h.plus({ days: a }).toISODate(), fim: h.plus({ days: b }).toISODate() } }));"),
    igut('Produção (BI)', 'https://api.igut.med.br/v2/businessintelligences/producao', "={{ JSON.stringify({ 'Agendamento.data': $json.ini, 'Agendamento.data_fim': $json.fim }) }}", { batchSize: 1, batchInterval: 1000 }),
    tabela('Histórico de pacientes', 'BMH_financeiro_paciente'),
    paginado('Leads nas unidades', 'https://bmh.kommo.com/api/v4/leads', [{ name: 'with', value: 'contacts' }, { name: 'limit', value: '250' }, { name: 'filter[pipeline_id][0]', value: '14783519' }, { name: 'filter[pipeline_id][1]', value: '14783523' }]),
    code('Pede contatos', "const corpo = (j) => { if (j && j._embedded) return j; try { return j && typeof j.data === 'string' && j.data ? JSON.parse(j.data) : {}; } catch (e) { return {}; } };   // página do Kommo chega como texto\nconst ids = [...new Set($('Leads nas unidades').all().flatMap((i) => corpo(i.json)._embedded?.leads || []).filter((l) => l.status_id !== 142 && l.status_id !== 143).flatMap((l) => (l._embedded?.contacts || []).map((c) => c.id)))];\nconst out = []; for (let k = 0; k < ids.length; k += 200) out.push({ json: { qs: ids.slice(k, k + 200).map((x) => 'filter[id][]=' + x).join('&') } });\nreturn out.length ? out : [{ json: { qs: 'filter[id][]=0' } }];", { executeOnce: true }),
    kommo('Contatos', "={{ 'https://bmh.kommo.com/api/v4/contacts?limit=250&' + $json.qs }}", { alwaysOutputData: true }),
    code('Pede eventos', "// leads em Aguardando convênio sem a data do pedido: quando entraram na etapa\nconst CONV = { 14783519: 114237087, 14783523: 114237107 };\nconst corpo = (j) => { if (j && j._embedded) return j; try { return j && typeof j.data === 'string' && j.data ? JSON.parse(j.data) : {}; } catch (e) { return {}; } };   // página do Kommo chega como texto\nconst ids = $('Leads nas unidades').all().flatMap((i) => corpo(i.json)._embedded?.leads || []).filter((l) => CONV[l.pipeline_id] === l.status_id && !(l.custom_fields_values || []).some((f) => f.field_id === 803216)).map((l) => l.id);\nconst out = []; for (let k = 0; k < ids.length; k += 50) out.push({ json: { qs: ids.slice(k, k + 50).map((x) => 'filter[entity_id][]=' + x).join('&') } });\nreturn out.length ? out : [{ json: { qs: 'filter[entity_id][]=0' } }];", { executeOnce: true }),
    kommo('Eventos de etapa', "={{ 'https://bmh.kommo.com/api/v4/events?limit=100&filter[type]=lead_status_changed&filter[entity]=lead&' + $json.qs }}", { alwaysOutputData: true }),
    code('Calcula', ler('tratamento-calcula.js'), { executeOnce: true }),
    code('Só no modo real', "return ($('Calcula').first().json.lotes || []).map((lote) => ({ json: { lote } }));"),
    kommo('Grava no Kommo', 'https://bmh.kommo.com/api/v4/leads', {}, { method: 'PATCH', sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.lote) }}' }),
  ];
  n[n.length - 1].parameters.options.batching.batch = { batchSize: 1, batchInterval: 1500 };
  const resumo = code('Resumo', "return [{ json: $('Calcula').first().json.resumo }];"); resumo.position = [n.find((x) => x.name === 'Só no modo real').position[0], 496];
  const nomes = n.map((x) => x.name);
  return { name: 'BMH · Kommo · tratamento do iGut', settings: SETTINGS,
    nodes: [nota('## BMH · Kommo · tratamento do iGut\n**Traz:** agenda do iGut (45 dias para trás, 30 para a frente), produção (BI, 60 dias), BMH_financeiro_paciente (dias de sessão) e os leads abertos de Asa Sul e Taguatinga\n**Envia:** no modo real, o grupo "Tratamento (iGut)" do lead: convênio, data da avaliação, sessões feitas, última e próxima sessão, câmara, faltas, pacote particular (valor e situação) e pedido enviado ao convênio em. Só grava o que mudou\n**Limites:** sessões feitas = sequência atual (sem buraco de mais de 10 dias); forma de pagamento fora (o caixa não liga pagamento a paciente); agenda com falha = não grava nada e avisa\n\nRoda às 6h47 e 18h47. Modo na chave `tratamento_kommo_modo` de BMH_config (sem a chave = ensaio). Código em integracoes/kommo/tratamento-calcula.js. Decisão do Jorge, 13/12/2026.'),
      ag, ra, ...n, resumo],
    connections: liga(nomes, { Agendado: ['Config'], 'Rodar agora': ['Config'], Calcula: ['Resumo'] }) };
}

// ───────────── Fluxo 2: já foi paciente ─────────────
function fluxoJaFoi() {
  col = 0; const [ag, ra] = gatilhos('4,19,34,49 7-21 * * *', 'bmh-kommo-ja-foi-paciente-' + crypto.randomBytes(6).toString('hex')); col = 1;
  const grava = JSON.parse(fs.readFileSync(path.join(AQUI, 'grava-passagens.json'), 'utf8'));
  const n = [
    tabela('Config', 'BMH_config'),
    paginado('Leads novos da triagem', 'https://bmh.kommo.com/api/v4/leads', [{ name: 'with', value: 'contacts' }, { name: 'limit', value: '250' }, { name: 'filter[pipeline_id][0]', value: '14783287' },
      { name: 'filter[created_at][from]', value: "={{ Math.floor($now.minus({ days: 30 }).toSeconds()) }}" }, { name: 'filter[created_at][to]', value: '={{ Math.floor($now.toSeconds()) }}' }]),
    tabela('Já vistos', 'BMH_passagens'),
    code('Candidatos', ler('ja-foi-paciente-candidatos.js'), { executeOnce: true }),
    kommo('Contatos com leads', "={{ 'https://bmh.kommo.com/api/v4/contacts?with=leads&limit=250&' + $json.qs }}", { alwaysOutputData: true }),
    code('Pede leads', "const ids = [...new Set($('Contatos com leads').all().flatMap((i) => i.json?._embedded?.contacts || []).flatMap((c) => (c._embedded?.leads || []).map((l) => l.id)))];\nconst out = []; for (let k = 0; k < ids.length; k += 200) out.push({ json: { qs: ids.slice(k, k + 200).map((x) => 'filter[id][]=' + x).join('&') } });\nreturn out.length ? out : [{ json: { qs: 'filter[id][]=0' } }];", { executeOnce: true }),
    kommo('Leads dos contatos', "={{ 'https://bmh.kommo.com/api/v4/leads?limit=250&' + $json.qs }}", { alwaysOutputData: true }),
    code('Quem buscar no iGut', ler('ja-foi-paciente-quem-buscar.js'), { executeOnce: true }),
    igut('Busca no iGut', "={{ 'https://api.igut.med.br/v2/pacientes/listar?celular=' + $json.cel }}", null, { batchSize: 3, batchInterval: 1000 }),
    tabela('Histórico de pacientes', 'BMH_financeiro_paciente'),
    code('Decide', ler('ja-foi-paciente.js'), { executeOnce: true }),
    code('Só no modo real', "return $('Decide').all().filter((i) => i.json.patch).map((i) => ({ json: { patch: i.json.patch } }));"),
    kommo('Grava no Kommo', 'https://bmh.kommo.com/api/v4/leads', {}, { method: 'PATCH', sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify([$json.patch]) }}' }),
  ];
  const reg = no('Registra', 'n8n-nodes-base.dataTable', 1.1, grava); reg.position = [n.find((x) => x.name === 'Só no modo real').position[0], 496];
  const nomes = n.map((x) => x.name);
  return { name: 'BMH · Kommo · já foi paciente', settings: SETTINGS,
    nodes: [nota('## BMH · Kommo · já foi paciente\n**Traz:** os leads da triagem criados nos últimos 30 dias que **já saíram de Incoming leads** (editar lead na entrada faz o Kommo aceitá-lo, então a entrada nunca é tocada; o lead é conferido em até 15 min depois do aceite); os outros leads do mesmo contato; o iGut (paciente pelo celular) e BMH_financeiro_paciente (sessões)\n**Envia:** no modo real, a etiqueta "já foi paciente" e, só nos campos vazios, Unidade, Particular ou convênio, Código do iGut, CRM e UF do cirurgião e Convênio, copiados do último lead da unidade (ou do iGut); registra cada lead uma vez em BMH_passagens (chave jafoi|lead, sem nome nem celular)\n**Limites:** "já foi paciente" = lead da unidade em Em tratamento ou Concluiu, ou sessão no iGut; até 80 leads por rodada\n\nA cada 15 min, das 7h às 21h. Modo na chave `ja_foi_paciente_modo` de BMH_config (sem a chave = ensaio). Decisão do Jorge, 13/12/2026.'),
      ag, ra, ...n, reg],
    connections: liga(nomes, { Agendado: ['Config'], 'Rodar agora': ['Config'], Decide: ['Registra'] }) };
}

(async () => {
  const ativar = process.argv.includes('--ativar'), hoje = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const todos = []; let cur = ''; do { const p = await api('workflows?limit=250' + (cur ? '&cursor=' + cur : '')); todos.push(...p.data); cur = p.nextCursor; } while (cur);   // o n8n tem mais de 250 fluxos
  const saida = {};
  for (const wf of [fluxoTratamento(), fluxoJaFoi()]) {
    const ja = todos.find((w) => w.name === wf.name); let id;
    if (ja) {
      const antes = await api('workflows/' + ja.id);
      fs.mkdirSync(path.join(RAIZ, 'dados', 'n8n-copias'), { recursive: true });
      fs.writeFileSync(path.join(RAIZ, 'dados', 'n8n-copias', ja.id + '-antes-' + hoje + '-' + Date.now() + '.json'), JSON.stringify(antes));
      // mantém o caminho do "Rodar agora" e o id do webhook de antes
      const velho = antes.nodes.find((x) => x.name === 'Rodar agora'), novo = wf.nodes.find((x) => x.name === 'Rodar agora');
      if (velho && novo) { novo.parameters.path = velho.parameters.path; novo.webhookId = velho.webhookId; }
      await api('workflows/' + ja.id, 'PUT', { name: wf.name, nodes: wf.nodes, connections: wf.connections, settings: wf.settings }); id = ja.id;
    } else id = (await api('workflows', 'POST', wf)).id;
    await api('workflows/' + id + '/tags', 'PUT', [{ id: TAG_BMH }]);
    if (ativar) await api('workflows/' + id + '/activate', 'POST');
    const lido = await api('workflows/' + id);
    saida[wf.name] = { id, ativo: lido.active, nos: lido.nodes.length, rodar_agora: lido.nodes.find((x) => x.name === 'Rodar agora').parameters.path };
  }
  console.log(JSON.stringify(saida, null, 1));
})().catch((e) => { console.error(e.message); process.exit(1); });
