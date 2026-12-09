"""BMH · Meta · banco de criativos (09/12/2026, reserva de criativos levada da Nexo à BMH; skill reserva-de-criativos).
Toda segunda 5h50: lê os posts dos últimos 12 meses do Instagram da BMH e do Dr. Jorge (os de hiperbárica abastecem a BMH), calcula a
nota de cada post contra a mediana do próprio perfil e grava na BMH_criativos_banco (tema e papel marcados à parte pelo webhook
"Marca tema", que também devolve os posts sem tema quando recebe {"itens": []}).
Uso: python3 scripts/n8n/banco-criativos-bmh-0912.py > dados/_banco-bmh.json  (criado pela API; a chave do tema vai ao .env)."""
import json, uuid, secrets
U = lambda s: str(uuid.uuid5(uuid.NAMESPACE_URL, 'bmh-banco-criativos/' + s))
TAB = 'uCcHSZ5f7kZERdTU'
rl = {'__rl': True, 'value': TAB, 'mode': 'id', 'cachedResultName': 'BMH_criativos_banco'}
CHAVE_TEMA = secrets.token_hex(16)
CAMPOS = 'id,caption,media_type,media_product_type,timestamp,permalink,insights.metric(reach,views,saved,shares,total_interactions,ig_reels_avg_watch_time,profile_visits,follows)'
COL = {'chave': 'string', 'perfil': 'string', 'media_id': 'string', 'data': 'string', 'tipo': 'string', 'link': 'string', 'legenda': 'string',
       'alcance': 'number', 'visualizacoes': 'number', 'salvos': 'number', 'compartilhamentos': 'number', 'interacoes': 'number',
       'tempo_medio_ms': 'number', 'visitas_perfil': 'number', 'seguidores': 'number', 'nota': 'number', 'collab': 'string',
       'tema': 'string', 'papel': 'string', 'tema_por': 'string', 'usado_em': 'string', 'atualizado_em': 'string'}
def ig(nome, igid, cred, y):
    p = {'method': 'GET', 'url': f'https://graph.facebook.com/v26.0/{igid}/media', 'authentication': 'genericCredentialType',
         'genericAuthType': list(cred)[0], 'sendQuery': True,
         'queryParameters': {'parameters': [{'name': 'fields', 'value': CAMPOS}, {'name': 'limit', 'value': '100'}]},
         'options': {'pagination': {'pagination': {'paginationMode': 'updateAParameterInEachRequest',
            'parameters': {'parameters': [{'type': 'qs', 'name': 'after', 'value': '={{ $response.body.paging?.cursors?.after }}'}]},
            'paginationCompleteWhen': 'other', 'completeExpression': '={{ !$response.body.paging?.next || ($response.body.data || []).some(m => m.timestamp < $now.minus({ months: 12 }).toISO()) }}',
            'limitPagesFetched': True, 'maxRequests': 8}}}}
    return {'id': U(nome), 'name': nome, 'type': 'n8n-nodes-base.httpRequest', 'typeVersion': 4.2, 'position': [y, 0], 'executeOnce': True,
            'retryOnFail': True, 'maxTries': 3, 'waitBetweenTries': 5000, 'credentials': cred, 'parameters': p}
MONTA = r"""// Junta as páginas, calcula a nota (cada métrica ÷ a mediana do próprio perfil; média das que existem) e mantém tema, papel e
// uso já marcados. Nota: engajamento (salvos + compartilhamentos por mil de alcance), alcance, tempo médio assistido (reels) e
// seguidores por mil de alcance (feed). Só posts dos últimos 12 meses.
const desde = $now.minus({ months: 12 }).toISO(), agora = $now.setZone('America/Sao_Paulo').toFormat('yyyy-LL-dd HH:mm');
const atual = {}; for (const r of $('Banco atual').all().map(i => i.json)) if (r && r.chave) atual[r.chave] = r;
const ins = m => Object.fromEntries(((m.insights || {}).data || []).map(i => [i.name, Number((i.values || [{}])[0].value || 0)]));
const ler = (no, perfil) => $(no).all().flatMap(i => i.json.data || []).filter(m => m.timestamp >= desde).map(m => { const x = ins(m);
  return { perfil, media_id: m.id, data: m.timestamp.slice(0, 10), tipo: m.media_product_type || m.media_type, link: m.permalink || '',
    legenda: String(m.caption || '').slice(0, 300), alcance: x.reach || 0, visualizacoes: x.views || 0, salvos: x.saved || 0,
    compartilhamentos: x.shares || 0, interacoes: x.total_interactions || 0, tempo_medio_ms: x.ig_reels_avg_watch_time || 0,
    visitas_perfil: x.profile_visits || 0, seguidores: x.follows || 0 }; });
const N = ler('Instagram · posts da BMH', 'bmh'), J = ler('Instagram · posts do Dr. Jorge', 'drjorge');
const norm = s => s.toLowerCase().replace(/\s+/g, ' ').slice(0, 120), legN = new Set(N.filter(p => p.legenda.length > 40).map(p => norm(p.legenda)));
const med = l => { l = l.filter(v => v > 0).sort((a, b) => a - b); return l.length ? (l.length % 2 ? l[(l.length - 1) / 2] : (l[l.length / 2 - 1] + l[l.length / 2]) / 2) : 0; };
const out = [];
for (const L of [N, J]) {
  const eng = p => p.alcance ? (p.salvos + p.compartilhamentos) / p.alcance * 1000 : 0, seg = p => p.alcance ? p.seguidores / p.alcance * 1000 : 0;
  const mE = med(L.map(eng)), mA = med(L.map(p => p.alcance)), mT = med(L.filter(p => p.tipo === 'REELS').map(p => p.tempo_medio_ms)), mS = med(L.filter(p => p.tipo !== 'REELS').map(seg));
  for (const p of L) { if (!p.alcance) continue;
    const v = [mE ? eng(p) / mE : null, mA ? p.alcance / mA : null, p.tipo === 'REELS' && mT ? p.tempo_medio_ms / mT : null, p.tipo !== 'REELS' && mS ? seg(p) / mS : null].filter(x => x != null);
    const chave = p.perfil + '|' + p.media_id, a = atual[chave] || {};
    out.push({ json: { chave, ...p, nota: Math.round((v.reduce((s, x) => s + x, 0) / (v.length || 1)) * 100) / 100,
      collab: p.perfil === 'drjorge' && p.legenda.length > 40 && legN.has(norm(p.legenda)) ? 'bmh' : (a.collab || ''),
      tema: a.tema || '', papel: a.papel || '', tema_por: a.tema_por || '', usado_em: a.usado_em || '', atualizado_em: agora } }); } }
return out;
"""
LISTA = r"""// Resposta ao gerente: quantos temas gravou e os posts ainda sem tema (legenda pública e números; sem dado de pessoa)
const gravados = $('Grava o tema').isExecuted ? $('Grava o tema').all().length : 0;
const sem = $input.all().map(i => i.json).filter(r => r && r.chave && !String(r.tema || '').trim())
  .map(r => ({ chave: r.chave, perfil: r.perfil, data: r.data, tipo: r.tipo, link: r.link, nota: r.nota, legenda: r.legenda }));
return [{ json: { gravados, sem_tema: sem } }];
"""
TEMA = r"""// Marca tema e papel (09/12/2026): POST com a chave do cabeçalho X-Chave-Tema e o corpo {"itens":[{"chave","tema","papel","por"}]}.
// Usado pelo gerente da BMH na rotina semanal e pela Central. Sem a chave certa, nada é gravado. Sem itens ({"itens": []}), só devolve a lista
// dos posts ainda sem tema.
const h = $('Marca tema').first().json; const ok = String((h.headers || {})['x-chave-tema'] || '') === '__CHAVE__';
if (!ok) return [];
const agora = $now.setZone('America/Sao_Paulo').toFormat('yyyy-LL-dd HH:mm');
const itens = ((h.body || {}).itens || []).filter(x => x && x.chave && x.tema).map(x => ({ json: { chave: String(x.chave), tema: String(x.tema), papel: String(x.papel || ''), tema_por: String(x.por || 'gerente'), atualizado_em: agora } }));
return itens.length ? itens : [{ json: { _vazio: true } }];
""".replace('__CHAVE__', CHAVE_TEMA)
def grava(nome, y, cols):
    return {'id': U(nome), 'name': nome, 'type': 'n8n-nodes-base.dataTable', 'typeVersion': 1.1, 'position': [y[0], y[1]],
            'parameters': {'operation': 'upsert', 'dataTableId': rl, 'filters': {'conditions': [{'keyName': 'chave', 'keyValue': '={{ $json.chave }}'}]},
              'columns': {'mappingMode': 'defineBelow', 'value': {c: '={{ $json.' + c + ' }}' for c in cols}, 'matchingColumns': [],
                'schema': [{'id': c, 'displayName': c, 'required': False, 'defaultMatch': False, 'display': True, 'type': COL[c], 'readOnly': False, 'removed': False} for c in cols]}, 'options': {}}}
nos = [
 {'id': U('cron'), 'name': 'Toda segunda 5h50', 'type': 'n8n-nodes-base.scheduleTrigger', 'typeVersion': 1.2, 'position': [0, 0], 'parameters': {'rule': {'interval': [{'field': 'cronExpression', 'expression': '50 5 * * 1'}]}}},
 {'id': U('manual'), 'name': 'Rodar agora', 'type': 'n8n-nodes-base.webhook', 'typeVersion': 2, 'position': [0, 192], 'webhookId': U('wh'), 'parameters': {'path': 'bmh-banco-criativos-' + U('p')[:6], 'options': {}}},
 ig('Instagram · posts da BMH', '17841408031661983', {'httpQueryAuth': {'id': 'HXdesRATFOJkYxhK', 'name': 'BMH · Meta Instagram (token)'}}, 240),
 ig('Instagram · posts do Dr. Jorge', '17841401878092279', {'httpQueryAuth': {'id': 'NmVvrNfGybOHMQOR', 'name': 'Meta Instagram · JORGE (token da página)'}}, 480),
 {'id': U('atual'), 'name': 'Banco atual', 'type': 'n8n-nodes-base.dataTable', 'typeVersion': 1.1, 'position': [720, 0], 'executeOnce': True, 'alwaysOutputData': True, 'parameters': {'operation': 'get', 'dataTableId': rl, 'returnAll': True}},
 {'id': U('monta'), 'name': 'Monta o banco', 'type': 'n8n-nodes-base.code', 'typeVersion': 2, 'position': [960, 0], 'parameters': {'jsCode': MONTA}},
 grava('Grava', (1200, 0), list(COL)),
 {'id': U('tema'), 'name': 'Marca tema', 'type': 'n8n-nodes-base.webhook', 'typeVersion': 2, 'position': [0, 420], 'webhookId': U('wh-tema'), 'parameters': {'httpMethod': 'POST', 'path': 'bmh-banco-criativos-tema-' + CHAVE_TEMA[:8], 'responseMode': 'lastNode', 'options': {}}},
 {'id': U('confere'), 'name': 'Confere a chave', 'type': 'n8n-nodes-base.code', 'typeVersion': 2, 'position': [240, 420], 'parameters': {'jsCode': TEMA}},
 grava('Grava o tema', (480, 420), ['chave', 'tema', 'papel', 'tema_por', 'atualizado_em']),
 {'id': U('nota'), 'name': 'Sobre este fluxo', 'type': 'n8n-nodes-base.stickyNote', 'typeVersion': 1, 'position': [0, -420], 'parameters': {'width': 1100, 'height': 320, 'content':
  "## BMH · Meta · banco de criativos\nReserva de criativos da BMH (skill `reserva-de-criativos`; `BMH_Claude_VSL/marketing/estoque-criativos/README.md`; montador `scripts/n8n/banco-criativos-bmh-0912.py`). "
  "Toda segunda às 5h50 lê os posts dos últimos 12 meses do Instagram da BMH e do Dr. Jorge (os de hiperbárica abastecem a BMH) e grava a nota de cada um (cada métrica contra a mediana do próprio perfil). "
  "Tema e papel no funil são marcados pelo webhook **Marca tema** (cabeçalho `X-Chave-Tema`; com `{\"itens\": []}` devolve os posts sem tema), usado pelo gerente da BMH e pela Central.\n\n"
  "**Traz:** posts e métricas públicas dos perfis (Graph API; credencial da BMH e a da página do Dr. Jorge).\n**Envia:** linhas na `BMH_criativos_banco`.\n"
  "**Limites:** só lê o Instagram; não cria nem muda anúncio; nunca grava dado de pessoa (só métricas e legenda pública).\n\nManual: `/webhook/" + 'bmh-banco-criativos-' + U('p')[:6] + "`."}},
 {'id': U('temitens'), 'name': 'Tem itens?', 'type': 'n8n-nodes-base.if', 'typeVersion': 2.2, 'position': [480, 620], 'parameters': {'conditions': {'options': {'caseSensitive': True, 'leftValue': '', 'typeValidation': 'loose', 'version': 2}, 'combinator': 'and',
   'conditions': [{'id': U('ct'), 'leftValue': '={{ $json._vazio !== true }}', 'rightValue': '', 'operator': {'type': 'boolean', 'operation': 'true', 'singleValue': True}}]}, 'options': {}}},
 {'id': U('bancolista'), 'name': 'Banco para a lista', 'type': 'n8n-nodes-base.dataTable', 'typeVersion': 1.1, 'position': [960, 620], 'executeOnce': True, 'alwaysOutputData': True, 'parameters': {'operation': 'get', 'dataTableId': rl, 'returnAll': True}},
 {'id': U('lista'), 'name': 'Lista sem tema', 'type': 'n8n-nodes-base.code', 'typeVersion': 2, 'position': [1200, 620], 'parameters': {'jsCode': LISTA}},
]
lig = {'Toda segunda 5h50': {'main': [[{'node': 'Instagram · posts da BMH', 'type': 'main', 'index': 0}]]}, 'Rodar agora': {'main': [[{'node': 'Instagram · posts da BMH', 'type': 'main', 'index': 0}]]},
       'Instagram · posts da BMH': {'main': [[{'node': 'Instagram · posts do Dr. Jorge', 'type': 'main', 'index': 0}]]}, 'Instagram · posts do Dr. Jorge': {'main': [[{'node': 'Banco atual', 'type': 'main', 'index': 0}]]},
       'Banco atual': {'main': [[{'node': 'Monta o banco', 'type': 'main', 'index': 0}]]}, 'Monta o banco': {'main': [[{'node': 'Grava', 'type': 'main', 'index': 0}]]},
       'Marca tema': {'main': [[{'node': 'Confere a chave', 'type': 'main', 'index': 0}]]}, 'Confere a chave': {'main': [[{'node': 'Tem itens?', 'type': 'main', 'index': 0}]]},
       'Tem itens?': {'main': [[{'node': 'Grava o tema', 'type': 'main', 'index': 0}], [{'node': 'Banco para a lista', 'type': 'main', 'index': 0}]]},
       'Grava o tema': {'main': [[{'node': 'Banco para a lista', 'type': 'main', 'index': 0}]]}, 'Banco para a lista': {'main': [[{'node': 'Lista sem tema', 'type': 'main', 'index': 0}]]}}
print(json.dumps({'fluxo': {'name': 'BMH · Meta · banco de criativos', 'nodes': nos, 'connections': lig,
  'settings': {'executionOrder': 'v1', 'timezone': 'America/Sao_Paulo', 'errorWorkflow': '7u3CuyjESsHmCtMW', 'saveDataSuccessExecution': 'none', 'saveDataErrorExecution': 'all'}},
  'chave_tema': CHAVE_TEMA}, ensure_ascii=False))
