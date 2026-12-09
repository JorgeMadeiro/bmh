"""BMH · Meta · reserva de criativos (09/12/2026, a reserva da Nexo levada à BMH; skill reserva-de-criativos; o Jorge: "pode colocar na BMH também").
Todo dia 7h10, antes do guardião do Meta da BMH (7h35): cada conjunto ativo fica com 2 reservas pausadas ("[fila]" no nome). Ordem (decisão A,
09/12): 1) melhor post do tema ainda não usado (BMH_criativos_banco: posts da BMH e os de hiperbárica do Dr. Jorge); 2) anúncio antigo do
conjunto que agendou, pausado há 60+ dias; 3) o mesmo com menos de 60 dias, se saiu por cansaço; 4) pedido de gravação no bloco das 8h43.
Rastreio: a reserva copia a página, o Instagram e, se houver, a mensagem pronta do anúncio do conjunto; na BMH a origem do anúncio vem do
referral do WhatsApp (id do anúncio e ctwa_clid, gravados pelo recebedor oficial), então o que se exige é o mesmo botão de WhatsApp na mesma
página. Leva a UTM padrão e o pixel da BMH. Post do Dr. Jorge sem collab vira "anúncio sem post" só quando o anúncio do conjunto tem texto
para copiar (o de hoje não tem: fica de fora, com aviso).
Uso: python3 scripts/n8n/reserva-criativos-bmh-0912.py > dados/_reserva-bmh.json   (webhook: ?modo=ver (padrão), validar, criar)."""
import json, uuid, sys
U = lambda s: str(uuid.uuid5(uuid.NAMESPACE_URL, 'bmh-reserva-criativos/' + s))
CONTA = 'act_327952129944258'
G = 'https://graph.facebook.com/v26.0/'
META = {'httpQueryAuth': {'id': 'HXdesRATFOJkYxhK', 'name': 'BMH · Meta Instagram (token)'}}
IGDR = {'httpQueryAuth': {'id': 'NmVvrNfGybOHMQOR', 'name': 'Meta Instagram · JORGE (token da página)'}}
BANCO = {'__rl': True, 'value': 'uCcHSZ5f7kZERdTU', 'mode': 'id', 'cachedResultName': 'BMH_criativos_banco'}
REG = {'__rl': True, 'value': 'E1ewiB9pcohZpSfw', 'mode': 'id', 'cachedResultName': 'BMH_guardiao_registro'}
APROV = {'__rl': True, 'value': 'RdiQZ7EbuhNPAGFy', 'mode': 'id', 'cachedResultName': 'CENTRAL_aprovacoes'}

QUANDO = r"""// De onde veio: o agendamento cria; o webhook só mostra, a não ser que peça ?modo=validar ou ?modo=criar
const w = $('Rodar agora').isExecuted ? ($('Rodar agora').first().json.query || {}) : null;
const modo = w ? (['validar', 'criar'].includes(String(w.modo)) ? String(w.modo) : 'ver') : 'criar';
const hoje = $now.setZone('America/Sao_Paulo');
return [{ json: { modo, hoje: hoje.toISODate(), agora: hoje.toFormat('yyyy-LL-dd HH:mm'), manual: !!w } }];
"""

PLANEJA = r"""// Planeja as reservas de cada conjunto ativo (alvo: 2). Uma linha por ação: post, sem_post, renomear, pedido, aviso.
const Q = $('Quando').first().json, modo = Q.modo, hoje = Q.hoje;
const DT = (s) => DateTime.fromISO(String(s || '').replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
const ALVO = 2, MAX_RODADA = 6, NOTA_MIN = 1.0;
const PAGINA = '622093514556929', IG_NEXO = '17841408031661983', IG_DR = '17841401878092279', PIXEL = '1526867428059043';   // IG_NEXO = Instagram da BMH (nome mantido do molde)
const UTM = 'utm_source=meta&utm_medium=anuncio&utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}';
const TRACK = [{ 'action.type': ['offsite_conversion'], fb_pixel: [PIXEL] }];
const erroDe = (n) => { const j = $(n).first().json || {}; return j.error ? String(j.error.message || JSON.stringify(j.error)).slice(0, 160) : ''; };
for (const n of ['Meta · conjuntos ativos', 'Meta · anúncios']) { const e = erroDe(n); if (e) return [{ json: { tipo: 'aviso', modo, detalhe: `Meta não respondeu (${n}): ${e}` } }]; }
const conjs = $('Meta · conjuntos ativos').first().json.data || [];
const adsResp = $('Meta · anúncios').first().json; const ads = adsResp.data || [];
const banco = $('Banco').all().map(i => i.json).filter(r => r && r.chave);
const reg = $('Registro').all().map(i => i.json).filter(r => r && r.regra);
const out = [], avisos = [];
if (adsResp.paging && adsResp.paging.next) avisos.push('a conta tem mais de 400 anúncios: só os 400 primeiros foram lidos');

// Já usado em anúncio: o post de origem de qualquer anúncio da conta, ou marcado no banco
const usados = new Set();
for (const a of ads) { const c = a.creative || {}; if (c.source_instagram_media_id) usados.add(String(c.source_instagram_media_id)); }
for (const r of banco) if (r.usado_em) usados.add(String(r.media_id));
// fora: preço, nome antigo, antes e depois, depoimento e campanha ou evento com data que já passou (Outubro Rosa, aulão, Black Friday)
const FORA = /R\$\s?\d|antes e depois|depoimento|outubro rosa|novembro azul|setembro amarelo|black friday|aul[ãa]o|inscri[çc][õo]es|vagas limitadas|est[ée]tic|pl[áa]stic|capilar|natal|dia das m[ãa]es|ano novo|fim de ano/i;   // travas da BMH: preço, estética, depoimento, caso, evento ou data

// Tema de cada conjunto, pelo nome do conjunto e da campanha
const ehDr = (c) => false;   // as campanhas do Dr. Jorge ficam na conta da Nexo
const H = 'hiperbarica e feridas', C = 'como funciona e seguranca', I = 'institucional e estrutura';
const temaDe = (c) => { const n = (c.name + ' ' + ((c.campaign || {}).name || '')).toLowerCase();
  if (c.optimization_goal === 'VISIT_INSTAGRAM_PROFILE') return { tipo: 'dist', nome: 'Distribuição', temas: [H, C, I], papeis: ['distribuicao'], perfis: ['bmh'] };
  if (/rmkt|remarketing/.test(n)) return { tipo: 'rmkt', nome: 'Remarketing', temas: [H, C, I], papeis: ['remarketing'], perfis: ['bmh', 'drjorge'] };
  if (c.optimization_goal === 'CONVERSATIONS' || /mensage|whats/.test(n)) return { tipo: 'capt', nome: 'Hiperbárica', temas: [H, C], papeis: ['captacao'], perfis: ['bmh', 'drjorge'] };
  return undefined; };

// Mensagem pronta e página do anúncio que está no conjunto (é o que marca a origem)
const welcomeDe = (c) => { const o = c.object_story_spec || {}; return c.page_welcome_message || (o.link_data || {}).page_welcome_message || (o.video_data || {}).page_welcome_message || ''; };
const textoDe = (c) => { const o = c.object_story_spec || {}; return (o.link_data || {}).message || (o.video_data || {}).message || ''; };
const ins = (a) => ((a.insights || {}).data || [])[0] || {};
const agendou = (a) => Number(((ins(a).actions || []).find(x => x.action_type === 'onsite_conversion.lead') || {}).value || 0);
const ctr = (a) => { const i = ins(a); return Number(i.impressions || 0) ? Number(i.clicks || 0) / Number(i.impressions) : 0; };
const saiuPorCansaco = (id) => reg.some(r => String(r.alvo_id) === String(id) && /regua_cansaco|regua_frequencia|regua_dist_custo|regua_dist_frequencia|troca_criativo/.test(r.regra) && r.acao === 'pausar');
const pediuRecente = (cid) => reg.some(r => r.regra === 'reserva_pedido' && String(r.alvo_id) === String(cid) && r.data >= DateTime.fromISO(hoje).minus({ days: 14 }).toISODate());
const escolhidos = new Set();
let criadas = 0, ordem = 0;
const nomeFila = (t, resto) => `[fila] ${hoje} ${++ordem} · ${t.nome} · ${resto}`.slice(0, 250);

const ORD = { capt: 0, rmkt: 1, dist_dr: 2 };
const conjsOrd = conjs.slice().sort((a, b) => ((ORD[(temaDe(a) || {}).tipo] ?? 3) - (ORD[(temaDe(b) || {}).tipo] ?? 3)));
const legChave = (r) => String(r.legenda || '').toLowerCase().replace(/\s+/g, ' ').slice(0, 80);
const legUsadas = new Set(banco.filter(r => usados.has(String(r.media_id)) && String(r.legenda || '').length > 40).map(legChave));
for (const c of conjsOrd) {
  if (criadas >= MAX_RODADA) break;
  const t = temaDe(c);
  if (t === null) continue;
  const lista = ads.filter(a => a.adset_id === c.id);
  const ativos = lista.filter(a => a.effective_status === 'ACTIVE');
  const fila = lista.filter(a => a.status === 'PAUSED' && /\[fila\]/i.test(a.name || ''));
  let falta = ALVO - fila.length;
  if (falta <= 0) continue;
  if (t === undefined) { avisos.push(`conjunto "${c.name}" sem tema reconhecido pelo nome: reserva não criada`); continue; }
  const ref = ativos[0] || lista.filter(a => !/\[fila\]/i.test(a.name || '')).sort((x, y) => String(y.created_time).localeCompare(String(x.created_time)))[0];
  const rc = (ref || {}).creative || {};
  // mensagem pronta (o Jorge, 09/12: "pode colocar"): a do anúncio do conjunto; sem ela, a padrão da BMH, que está na lista única
  // integracoes/origem/frases.json (chave anuncio_meta) e marca a origem "anúncio Meta" no recebedor e no Kommo, além do referral
  const WELCOME_BMH = "{\"type\": \"VISUAL_EDITOR\", \"version\": 2, \"landing_screen_type\": \"welcome_message\", \"media_type\": \"text\", \"text_format\": {\"customer_action_type\": \"autofill_message\", \"message\": {\"autofill_message\": {\"content\": \"Olá! Vim pelo anúncio da BMH e quero agendar uma avaliação.\"}, \"text\": \"Olá! Seja bem-vindo(a) à BMH Medicina Hiperbárica.\"}}, \"user_edit\": true, \"surface\": \"visual_editor_new\", \"welcome_message_edited\": true, \"has_ai_generated_welcome_message\": false, \"autofill_message_edited\": true, \"is_user_editing\": false, \"performance_booster_enabled\": false}";
  const welcome = welcomeDe(rc) || (t.tipo !== 'dist' ? WELCOME_BMH : ''), ehWhats = t.tipo !== 'dist';
  // na BMH a origem do anúncio vem do referral do WhatsApp: exige o mesmo botão de WhatsApp; a mensagem pronta vai junto se houver
  if (!ref || (ehWhats && rc.call_to_action_type !== 'WHATSAPP_MESSAGE')) { avisos.push(`conjunto "${c.name}": sem anúncio de WhatsApp para copiar; reserva não criada (sem ele a origem se perde)`); continue; }
  const base = { conjunto_id: c.id, conjunto: c.name, verba: Number(c.daily_budget || (c.campaign || {}).daily_budget || 0) / 100, tema: t.nome, ref: ref.name };

  // 1) posts do banco
  const cand = banco.filter(r => !usados.has(String(r.media_id)) && !escolhidos.has(r.chave) && !(r.perfil === 'drjorge' && r.collab) && !(String(r.legenda || '').length > 40 && legUsadas.has(legChave(r))) && t.perfis.includes(r.perfil) && Number(r.nota || 0) > 0
      && !FORA.test(r.legenda || '') && (t.temas ? t.temas.includes(r.tema) : t.papeis.includes(r.papel))
      && !(r.perfil === 'drjorge' && r.tema !== H))
    .sort((x, y) => (t.papeis.includes(y.papel) - t.papeis.includes(x.papel)) || (y.perfil === 'bmh') - (x.perfil === 'bmh') || Number(y.nota) - Number(x.nota));
  // o Jorge, 09/12: tema sem post bom não ganha peça nova gerada; usa um dos posts do tema, mesmo abaixo da nota (passo 3b)
  const usaPost = (p) => {
    if (falta <= 0 || criadas >= MAX_RODADA) return;
    if (escolhidos.has(p.chave)) return;
    if (String(p.legenda || '').length > 40 && legUsadas.has(legChave(p))) return;
    const semPost = p.perfil !== 'bmh';
    if (semPost && !/^REELS/i.test(p.tipo || '')) return;
    if (semPost && !textoDe(rc)) { avisos.push(`"${c.name}": post do Dr. Jorge ${p.link} não usado (o anúncio do conjunto não tem texto para copiar)`); return; }
    const curto = String(p.link || '').split('/').filter(Boolean).pop() || p.media_id;
    const nome = nomeFila(t, `${p.perfil === 'drjorge' ? 'Dr. Jorge' : 'BMH'} ${semPost ? 'sem post' : String(p.tipo || '').toLowerCase()} ${curto} (nota ${Number(p.nota).toFixed(1)})`);
    const anuncio = { name: nome, adset_id: c.id, status: 'PAUSED', tracking_specs: TRACK };
    if (t.tipo === 'dist') {
      const cr = { name: nome, object_id: rc.object_id || PAGINA, instagram_user_id: IG_NEXO, source_instagram_media_id: String(p.media_id), call_to_action: { type: 'VIEW_INSTAGRAM_PROFILE', value: { link: 'https://www.instagram.com/hiperbaricabrasilia/' } }, url_tags: UTM };
      if (modo === 'validar') cr.execution_options = ['validate_only'];
      out.push({ ...base, tipo: 'post', chave: p.chave, media_id: p.media_id, link: p.link, nota: p.nota, nome, criativo: cr, anuncio });
    } else if (!semPost) {
      const cr = { name: nome, object_id: rc.object_id || PAGINA, instagram_user_id: IG_NEXO, source_instagram_media_id: String(p.media_id),
        call_to_action: { type: 'WHATSAPP_MESSAGE', value: { app_destination: 'WHATSAPP', link: 'https://api.whatsapp.com/send' } }, ...(welcome ? { page_welcome_message: welcome } : {}), url_tags: UTM };
      if (modo === 'validar') cr.execution_options = ['validate_only'];
      out.push({ ...base, tipo: 'post', chave: p.chave, media_id: p.media_id, link: p.link, nota: p.nota, nome, criativo: cr, anuncio });
    } else {
      // post do Dr. Jorge sem collab: "anúncio sem post" em nome da BMH (vídeo enviado à conta; só reels)
      const texto = textoDe(rc);
      out.push({ ...base, tipo: 'sem_post', chave: p.chave, media_id: p.media_id, link: p.link, nota: p.nota, nome, anuncio,
        video: { page_id: rc.object_id || PAGINA, instagram_user_id: IG_NEXO, message: texto, welcome, utm: UTM, validar: modo === 'validar' } });
    }
    escolhidos.add(p.chave); if (String(p.legenda || '').length > 40) legUsadas.add(legChave(p)); falta--; criadas++;
  };
  for (const p of cand) if (Number(p.nota || 0) >= NOTA_MIN) usaPost(p);
  // 2) e 3) anúncio antigo do conjunto que agendou
  if (falta > 0 && criadas < MAX_RODADA) {
    const corte = DateTime.fromISO(hoje).minus({ days: 60 });
    const antigos = lista.filter(a => a.status === 'PAUSED' && !/\[fila\]/i.test(a.name || '') && Number(ins(a).impressions || 0) >= 1000 && agendou(a) > 0 && (t.tipo !== 'capt' || ctr(a) >= 0.01))
      .map(a => ({ a, velho: DT(a.updated_time) <= corte, cansou: saiuPorCansaco(a.id) })).filter(x => x.velho || x.cansou)
      .sort((x, y) => (y.velho - x.velho) || agendou(y.a) - agendou(x.a));
    for (const x of antigos) {
      if (falta <= 0 || criadas >= MAX_RODADA) break;
      const nome = nomeFila(t, `volta: ${x.a.name}`);
      out.push({ ...base, tipo: 'renomear', ad_id: x.a.id, nome, detalhe_extra: `agendou ${agendou(x.a)}, CTR ${(ctr(x.a) * 100).toFixed(2)}%, ${x.velho ? 'parado há 60+ dias' : 'saiu por cansaço'}` });
      falta--; criadas++;
    }
  }
  // 3b) post do tema abaixo da nota (melhor primeiro): antes de pedir gravação, nunca peça gerada
  for (const p of cand) if (Number(p.nota || 0) < NOTA_MIN) usaPost(p);
  // 4) pedido de gravação (só quando o tema não tem nenhum post publicado que sirva)
  if (falta > 0 && criadas < MAX_RODADA && !pediuRecente(c.id)) out.push({ ...base, tipo: 'pedido', falta,
    titulo: `BMH · gravar criativo de ${t.nome.toLowerCase()} para anúncio`,
    contexto: `O conjunto "${c.name}" ficou com ${ALVO - falta} de ${ALVO} reservas e não há post bom da BMH (nem do Dr. Jorge sobre hiperbárica) ainda não usado, nem anúncio antigo que agendou. `
      + `Gravar 1 reel de captação (indicação, segurança ou como funciona, e chamada para o WhatsApp; briefing de 8 blocos da relatorio-ads, parte B; sem estética nem caso de paciente) e publicar no perfil da BMH: a reserva é criada sozinha na segunda seguinte. `
      + `Aprovar = entra na pauta. Recusar = o conjunto segue sem reserva. Sem risco de verba; nada muda no anúncio.` });
}
const avisado = new Set(reg.filter(r => r.regra === 'reserva_aviso' && r.data >= DateTime.fromISO(hoje).minus({ days: 7 }).toISODate()).map(r => r.detalhe));
for (const a of avisos) if (!avisado.has(a)) out.push({ tipo: 'aviso', detalhe: a });
if (modo === 'validar') return out.filter(x => x.tipo === 'post' || x.tipo === 'sem_post' || x.tipo === 'aviso').map(x => ({ json: { ...x, modo } }));
return (out.length ? out : [{ tipo: 'nada', detalhe: 'todos os conjuntos com 2 reservas' }]).map(x => ({ json: { ...x, modo } }));
"""

REGISTRO = r"""// Uma linha de registro por ação (modo de cada item): o que foi pedido e o que o Meta (ou a tabela) respondeu
const p = $('Rota').item.json, r = $json || {}, Q = $('Quando').first().json;
// sem_post que parou no Instagram (a resposta ainda é a da mídia): sem media_url = o Instagram não entrega o vídeo (em geral, música com direito)
const semVideo = p.tipo === 'sem_post' && Q.modo === 'criar' && !!(r.media_type || r.thumbnail_url) && !r.media_url;
if (semVideo) r.error = { message: 'o Instagram não entrega o vídeo deste reel (em geral, música com direito autoral)' };
const erro = r.error ? String(r.error.error_user_msg || r.error.message || JSON.stringify(r.error)).slice(0, 200) : '';
const regra = { post: 'reserva_criada', sem_post: 'reserva_criada', renomear: 'reserva_volta', pedido: 'reserva_pedido', aviso: 'reserva_aviso' }[p.tipo] || 'reserva';
if (p.tipo === 'aviso') return { json: { chave: [Q.hoje, regra, String(p.detalhe).slice(0, 60)].join('|'), data: Q.hoje, plataforma: 'meta', tipo: 'conjunto', regra, acao: 'avisar', alvo_id: '', alvo: '', valor_antes: '', valor_novo: '', detalhe: p.detalhe, modo: 'real', resultado: 'aviso', _chave: '', _ad: '' } };
const ok = !erro && (p.tipo === 'pedido' ? true : (Q.modo === 'validar' ? true : !!(r.id || r.success)));
const resultado = erro ? 'erro' : (Q.modo === 'validar' ? 'validado' : (p.tipo === 'pedido' ? 'aviso' : 'aplicado'));
const detalhe = p.tipo === 'pedido' ? `pedido de gravação no bloco das 8h43: faltam ${p.falta} reserva(s) em "${p.conjunto}"`
  : p.tipo === 'renomear' ? `anúncio antigo volta como reserva em "${p.conjunto}" (${p.detalhe_extra})`
  : `reserva ${p.tipo === 'sem_post' ? 'sem post (vídeo do Dr. Jorge em nome da BMH)' : 'com o post'} ${p.link} (nota ${Number(p.nota || 0).toFixed(1)}) em "${p.conjunto}"; página, botão de WhatsApp e mensagem pronta (se houver) copiados de "${p.ref}", UTM e pixel`;
const alvoId = p.tipo === 'pedido' ? p.conjunto_id : String(r.id || p.ad_id || '');
return { json: { chave: [Q.hoje, regra, alvoId || p.nome || p.conjunto].join('|'), data: Q.hoje, plataforma: 'meta', tipo: p.tipo === 'pedido' ? 'conjunto' : 'anuncio', regra, acao: p.tipo === 'pedido' ? 'avisar' : 'criar',
  alvo_id: p.tipo === 'pedido' ? p.conjunto_id : String(r.id || p.ad_id || ''), alvo: p.tipo === 'pedido' ? p.conjunto : p.nome,
  valor_antes: '', valor_novo: p.media_id || '', detalhe: (erro ? 'ERRO: ' + erro + '. ' : '') + detalhe, modo: 'real', resultado,
  _chave: p.chave && ((ok && resultado === 'aplicado') || /copyright|music|direito autoral/i.test(erro)) ? p.chave : '', _ad: String(r.id || ''),
  _uso: /copyright|music|direito autoral/i.test(erro) ? 'não serve como anúncio (música com direito autoral)' : 'reserva ' + String(r.id || '') + ' · ' + Q.hoje } };
"""

FIM = r"""// Resposta do webhook e resumo: o plano (modo ver) ou o que foi feito
const Q = $('Quando').first().json;
const plano = $('Planeja').all().map(i => i.json);
const feito = [];
if ($('Registro da ação').isExecuted) for (let r = 0; r < 12; r++) { let L = []; try { L = $('Registro da ação').all(0, r); } catch (e) { break; } if (!L.length) break; feito.push(...L.map(i => i.json)); }
return [{ json: { modo: Q.modo, plano: plano.map(x => ({ tipo: x.tipo, conjunto: x.conjunto, nome: x.nome, link: x.link, nota: x.nota, detalhe: x.detalhe || x.detalhe_extra || '' })),
  feito: feito.map(x => ({ regra: x.regra, resultado: x.resultado, alvo: x.alvo, detalhe: x.detalhe })) } }];
"""

def http(nome, pos, metodo, url, q=None, corpo=None, cred=META, **extra):
    p = {'method': metodo, 'url': url, 'authentication': 'genericCredentialType', 'genericAuthType': list(cred)[0],
         'options': {'response': {'response': {'neverError': True, 'responseFormat': 'json'}}}}
    if q: p.update({'sendQuery': True, 'queryParameters': {'parameters': [{'name': k, 'value': v} for k, v in q.items()]}})
    if corpo: p.update({'sendBody': True, 'specifyBody': 'json', 'jsonBody': corpo})
    d = {'id': U(nome), 'name': nome, 'type': 'n8n-nodes-base.httpRequest', 'typeVersion': 4.2, 'position': pos, 'parameters': p, 'credentials': cred}
    if metodo == 'GET': d.update({'retryOnFail': True, 'maxTries': 3, 'waitBetweenTries': 5000})
    d.update(extra); return d
def code(nome, pos, js, cada=False):
    p = {'jsCode': js}
    if cada: p['mode'] = 'runOnceForEachItem'
    return {'id': U(nome), 'name': nome, 'type': 'n8n-nodes-base.code', 'typeVersion': 2, 'position': pos, 'parameters': p}
def se(nome, cond, pos):
    return {'id': U(nome), 'name': nome, 'type': 'n8n-nodes-base.if', 'typeVersion': 2.2, 'position': pos, 'parameters': {'conditions': {
        'options': {'caseSensitive': True, 'leftValue': '', 'typeValidation': 'loose', 'version': 2}, 'combinator': 'and',
        'conditions': [{'id': U('c' + nome), 'leftValue': '={{ ' + cond + ' }}', 'rightValue': '', 'operator': {'type': 'boolean', 'operation': 'true', 'singleValue': True}}]}, 'options': {}}}
def tabela(nome, pos, rl, op='get', **extra):
    d = {'id': U(nome), 'name': nome, 'type': 'n8n-nodes-base.dataTable', 'typeVersion': 1.1, 'position': pos, 'executeOnce': True, 'alwaysOutputData': True,
         'parameters': {'operation': op, 'dataTableId': rl, 'returnAll': True}}
    d.update(extra); return d
def colunas(campos, tipos):
    return {'mappingMode': 'defineBelow', 'value': campos, 'matchingColumns': [],
            'schema': [{'id': c, 'displayName': c, 'required': False, 'defaultMatch': False, 'display': True, 'type': tipos.get(c, 'string'), 'readOnly': False, 'removed': False} for c in campos]}

ROTAS = ['renomear', 'post', 'sem_post', 'pedido', 'aviso']
rota = {'id': U('rota'), 'name': 'Rota', 'type': 'n8n-nodes-base.switch', 'typeVersion': 3.2, 'position': [1680, 0], 'parameters': {'rules': {'values': [
    {'conditions': {'options': {'caseSensitive': True, 'leftValue': '', 'typeValidation': 'strict', 'version': 2}, 'combinator': 'and',
     'conditions': [{'id': U('r' + t), 'leftValue': '={{ $json.tipo }}', 'rightValue': t, 'operator': {'type': 'string', 'operation': 'equals'}}]},
     'renameOutput': True, 'outputKey': t} for t in ROTAS]}, 'options': {}}}

CRIA_AD = "={{ JSON.stringify(Object.assign({}, $('Rota').item.json.anuncio, { creative: { creative_id: $json.id } })) }}"
VIDEO_CR = ("={{ JSON.stringify(Object.assign({ name: $('Rota').item.json.nome, url_tags: $('Rota').item.json.video.utm, object_story_spec: { "
            "page_id: $('Rota').item.json.video.page_id, instagram_user_id: $('Rota').item.json.video.instagram_user_id, video_data: { "
            "video_id: $('Meta · sobe o vídeo').item.json.id, image_url: $('IG · vídeo do Dr. Jorge').item.json.thumbnail_url, message: $('Rota').item.json.video.message, "
            "call_to_action: { type: 'WHATSAPP_MESSAGE', value: { app_destination: 'WHATSAPP', link: 'https://api.whatsapp.com/send' } }, "
            "page_welcome_message: $('Rota').item.json.video.welcome } } })) }}")

nos = [
    {'id': U('cron'), 'name': 'Todo dia 7h10', 'type': 'n8n-nodes-base.scheduleTrigger', 'typeVersion': 1.2, 'position': [0, 0], 'parameters': {'rule': {'interval': [{'field': 'cronExpression', 'expression': '10 7 * * *'}]}}},
    {'id': U('wh'), 'name': 'Rodar agora', 'type': 'n8n-nodes-base.webhook', 'typeVersion': 2, 'position': [0, 192], 'webhookId': U('wh-id'),
     'parameters': {'path': 'bmh-reserva-criativos-' + U('p')[:8], 'responseMode': 'lastNode', 'options': {}}},
    code('Quando', [240, 0], QUANDO),
    http('Meta · conjuntos ativos', [480, 0], 'GET', G + CONTA + '/adsets', {'fields': 'id,name,daily_budget,optimization_goal,campaign{name,daily_budget,objective}', 'effective_status': '["ACTIVE"]', 'limit': '200'}, executeOnce=True),
    http('Meta · anúncios', [720, 0], 'GET', G + CONTA + '/ads', {'fields': 'id,name,status,effective_status,adset_id,created_time,updated_time,creative{object_id,instagram_user_id,source_instagram_media_id,call_to_action_type,page_welcome_message,object_story_spec,object_type},insights.date_preset(maximum){impressions,clicks,spend,actions}',
         'effective_status': '["ACTIVE","PAUSED","ADSET_PAUSED","CAMPAIGN_PAUSED","PENDING_REVIEW","IN_PROCESS","PREAPPROVED","WITH_ISSUES","DISAPPROVED"]', 'limit': '400'}, executeOnce=True),
    tabela('Banco', [960, 0], BANCO),
    tabela('Registro', [1200, 0], REG),
    code('Planeja', [1440, 0], PLANEJA),
    se('Só ver?', "$('Quando').first().json.modo === 'ver'", [1560, -200]),
    rota,
    http('Meta · vira reserva', [1920, -320], 'POST', "={{ 'https://graph.facebook.com/v26.0/' + $json.ad_id }}", corpo="={{ JSON.stringify({ name: $json.nome }) }}"),
    http('Meta · cria o criativo', [1920, -120], 'POST', G + CONTA + '/adcreatives', corpo='={{ JSON.stringify($json.criativo) }}'),
    se('Criativo pronto?', "!!$json.id && $('Quando').first().json.modo === 'criar'", [2160, -120]),
    http('Meta · cria a reserva', [2400, -120], 'POST', G + CONTA + '/ads', corpo=CRIA_AD),
    http('IG · vídeo do Dr. Jorge', [1920, 100], 'GET', "={{ 'https://graph.facebook.com/v26.0/' + $json.media_id }}", {'fields': 'media_url,thumbnail_url,media_type'}, cred=IGDR),
    se('Subir o vídeo?', "!!$json.media_url && $('Quando').first().json.modo === 'criar'", [2160, 100]),
    http('Meta · sobe o vídeo', [2400, 100], 'POST', G + CONTA + '/advideos', corpo="={{ JSON.stringify({ file_url: $json.media_url, name: $('Rota').item.json.nome }) }}"),
    {'id': U('espera'), 'name': 'Espera o vídeo (2 min)', 'type': 'n8n-nodes-base.wait', 'typeVersion': 1.1, 'position': [2640, 100], 'webhookId': U('espera-id'), 'parameters': {'amount': 120}},
    http('Meta · criativo do vídeo', [2880, 100], 'POST', G + CONTA + '/adcreatives', corpo=VIDEO_CR),
    se('Criativo do vídeo pronto?', '!!$json.id', [3120, 100]),
    http('Meta · cria a reserva (vídeo)', [3360, 100], 'POST', G + CONTA + '/ads', corpo=CRIA_AD),
    {'id': U('pedido'), 'name': 'Pede a gravação (8h43)', 'type': 'n8n-nodes-base.dataTable', 'typeVersion': 1.1, 'position': [1920, 320],
     'parameters': {'operation': 'insert', 'dataTableId': APROV, 'columns': colunas(
         {'titulo': '={{ $json.titulo }}', 'contexto': '={{ $json.contexto }}', 'empresa': 'BMH', 'quem': 'BMH · Meta · reserva de criativos',
          'estado': 'pendente', 'quando': "={{ $now.setZone('America/Sao_Paulo').toISO() }}", 'message_id': '', 'comentario': '', 'decidido_em': ''}, {}), 'options': {}}},
    code('Registro da ação', [3600, 0], REGISTRO, cada=True),
    se('Gravar?', "$('Quando').first().json.modo === 'criar'", [3840, 0]),
    {'id': U('registra'), 'name': 'Registra', 'type': 'n8n-nodes-base.dataTable', 'typeVersion': 1.1, 'position': [4080, -100],
     'parameters': {'operation': 'upsert', 'dataTableId': REG, 'filters': {'conditions': [{'keyName': 'chave', 'keyValue': '={{ $json.chave }}'}]}, 'columns': colunas({c: '={{ $json.' + c + ' }}' for c in
         ['chave', 'data', 'plataforma', 'tipo', 'regra', 'acao', 'alvo_id', 'alvo', 'valor_antes', 'valor_novo', 'detalhe', 'modo', 'resultado']}, {}), 'options': {}}},
    {'id': U('filtra'), 'name': 'Só os criados', 'type': 'n8n-nodes-base.filter', 'typeVersion': 2.2, 'position': [4080, 120], 'parameters': {'conditions': {
        'options': {'caseSensitive': True, 'leftValue': '', 'typeValidation': 'loose', 'version': 2}, 'combinator': 'and',
        'conditions': [{'id': U('fc'), 'leftValue': '={{ !!$json._chave }}', 'rightValue': '', 'operator': {'type': 'boolean', 'operation': 'true', 'singleValue': True}}]}, 'options': {}}},
    {'id': U('usado'), 'name': 'Marca o post como usado', 'type': 'n8n-nodes-base.dataTable', 'typeVersion': 1.1, 'position': [4320, 120],
     'parameters': {'operation': 'upsert', 'dataTableId': BANCO, 'filters': {'conditions': [{'keyName': 'chave', 'keyValue': '={{ $json._chave }}'}]},
       'columns': colunas({'chave': '={{ $json._chave }}', 'usado_em': "={{ 'reserva ' + $json._ad + ' · ' + $json.data }}"}, {}), 'options': {}}},
    code('Fim', [4560, 0], FIM),
    {'id': U('nota'), 'name': 'Sobre este fluxo', 'type': 'n8n-nodes-base.stickyNote', 'typeVersion': 1, 'position': [0, -560], 'parameters': {'width': 1300, 'height': 400, 'content':
     "## BMH · Meta · reserva de criativos\nA reserva da Nexo levada à BMH (skill `reserva-de-criativos`; `BMH_Claude_VSL/marketing/estoque-criativos/README.md`; montador "
     "`scripts/n8n/reserva-criativos-bmh-0912.py`). Todo dia 7h10, antes do guardião do Meta (7h35): cada conjunto ativo fica com 2 reservas pausadas (\"[fila]\" no nome). Ordem (decisão A, 09/12): "
     "post do tema ainda não usado (banco: BMH e Dr. Jorge de hiperbárica) → anúncio antigo que agendou, parado há 60+ dias → o mesmo com menos de 60, se saiu por cansaço → pedido de gravação no bloco das 8h43.\n\n"
     "**Rastreio:** copia página, Instagram, botão de WhatsApp e mensagem pronta (se houver) do anúncio do conjunto (a origem vem do referral do WhatsApp); UTM em url_tags; pixel da BMH em tracking_specs.\n\n"
     "**Traz:** conjuntos e anúncios da conta da BMH, o banco de posts e o registro do guardião.\n**Envia:** anúncios PAUSADOS com \"[fila]\" na conta da BMH; pedido na CENTRAL_aprovacoes; linha no BMH_guardiao_registro; uso no banco.\n"
     "**Limites:** nunca liga anúncio nem muda verba (quem liga é o guardião); no máximo 6 reservas por rodada e 2 por conjunto; um pedido de gravação por conjunto a cada 14 dias; o webhook só mostra o plano sem `?modo=criar`.\n\n"
     "Manual: `/webhook/" + 'bmh-reserva-criativos-' + U('p')[:8] + "` (`?modo=ver`, `validar`, `criar`)."}},
]
L = []
def liga(a, b, i=0): L.append((a, b, i))
liga('Todo dia 7h10', 'Quando'); liga('Rodar agora', 'Quando')
for a, b in [('Quando', 'Meta · conjuntos ativos'), ('Meta · conjuntos ativos', 'Meta · anúncios'), ('Meta · anúncios', 'Banco'), ('Banco', 'Registro'), ('Registro', 'Planeja'), ('Planeja', 'Só ver?')]: liga(a, b)
liga('Só ver?', 'Fim', 0); liga('Só ver?', 'Rota', 1)
for i, t in enumerate(ROTAS): liga('Rota', {'renomear': 'Meta · vira reserva', 'post': 'Meta · cria o criativo', 'sem_post': 'IG · vídeo do Dr. Jorge', 'pedido': 'Pede a gravação (8h43)', 'aviso': 'Registro da ação'}[t], i)
liga('Meta · vira reserva', 'Registro da ação'); liga('Meta · cria o criativo', 'Criativo pronto?')
liga('Criativo pronto?', 'Meta · cria a reserva', 0); liga('Criativo pronto?', 'Registro da ação', 1); liga('Meta · cria a reserva', 'Registro da ação')
liga('IG · vídeo do Dr. Jorge', 'Subir o vídeo?'); liga('Subir o vídeo?', 'Meta · sobe o vídeo', 0); liga('Subir o vídeo?', 'Registro da ação', 1)
liga('Meta · sobe o vídeo', 'Espera o vídeo (2 min)'); liga('Espera o vídeo (2 min)', 'Meta · criativo do vídeo'); liga('Meta · criativo do vídeo', 'Criativo do vídeo pronto?')
liga('Criativo do vídeo pronto?', 'Meta · cria a reserva (vídeo)', 0); liga('Criativo do vídeo pronto?', 'Registro da ação', 1); liga('Meta · cria a reserva (vídeo)', 'Registro da ação')
liga('Pede a gravação (8h43)', 'Registro da ação'); liga('Registro da ação', 'Gravar?'); liga('Gravar?', 'Registra', 0); liga('Gravar?', 'Fim', 1)
liga('Registra', 'Só os criados'); liga('Só os criados', 'Marca o post como usado'); liga('Marca o post como usado', 'Fim')
con = {}
for a, b, i in L:
    con.setdefault(a, {'main': []})
    while len(con[a]['main']) <= i: con[a]['main'].append([])
    con[a]['main'][i].append({'node': b, 'type': 'main', 'index': 0})
# Registra e "Só os criados" recebem o mesmo item: Registra passa adiante a linha gravada; por isso o filtro lê de "Registro da ação"
for n in nos:
    if n['name'] == 'Só os criados':
        n['parameters']['conditions']['conditions'][0]['leftValue'] = "={{ !!$('Registro da ação').item.json._chave }}"
    if n['name'] == 'Marca o post como usado':
        n['parameters']['filters']['conditions'][0]['keyValue'] = "={{ $('Registro da ação').item.json._chave }}"
        n['parameters']['columns']['value'] = {'chave': "={{ $('Registro da ação').item.json._chave }}", 'usado_em': "={{ $('Registro da ação').item.json._uso }}"}
f = {'name': 'BMH · Meta · reserva de criativos', 'nodes': nos, 'connections': con,
     'settings': {'executionOrder': 'v1', 'timezone': 'America/Sao_Paulo', 'errorWorkflow': '7u3CuyjESsHmCtMW', 'saveDataSuccessExecution': 'all', 'saveDataErrorExecution': 'all'}}
import subprocess, tempfile, os
for x in nos:
    if x['type'].endswith('.code'):
        t = tempfile.NamedTemporaryFile('w', suffix='.js', delete=False); t.write('async function f(){\n' + x['parameters']['jsCode'] + '\n}'); t.close()
        r = subprocess.run(['node', '--check', t.name]); os.unlink(t.name)
        if r.returncode: sys.exit('sintaxe em ' + x['name'])
print(json.dumps(f, ensure_ascii=False))
