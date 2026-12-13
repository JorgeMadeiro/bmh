// BMH · Kommo · já foi paciente, nó "Decide" (13/12/2026, Jorge: lead fechado que volta a escrever vira lead novo, "mas não como
// retorno, acredito que podemos fazer algo como já foi paciente"). Para cada lead novo (entrada não triada e leads da triagem
// criados nos últimos 3 dias), olha se a pessoa já fez sessão na BMH:
//   - o contato tem lead nos funis Asa Sul ou Taguatinga em "Em tratamento" ou "Concluiu o tratamento"; ou
//   - o paciente do iGut (código no contato, em outro lead dele ou achado pelo celular) tem sessão em BMH_financeiro_paciente.
// Se sim: etiqueta "já foi paciente" e copia para o lead novo, só nos campos vazios, Unidade, Particular ou convênio, Código do
// iGut, CRM e UF do cirurgião e Convênio (do último lead da unidade; sem ele, do iGut). Cada lead é olhado uma vez
// (chave jafoi|<lead> em BMH_passagens). Nada de nome, celular ou CPF na tabela.
// Modo na chave `ja_foi_paciente_modo` de BMH_config: "ensaio" (padrão) só registra; "real" também grava no Kommo.
const cfg = {}; for (const i of $('Config').all()) if (i.json && i.json.chave) cfg[i.json.chave] = i.json.valor;
const modo = cfg.ja_foi_paciente_modo === 'real' ? 'real' : 'ensaio';
const TAG = 'já foi paciente';
const UNIDADES = { 14783519: 'Asa Sul', 14783523: 'Taguatinga' }, TRATOU = new Set([114237091, 114237111, 142]);
const F = { unidade: 626676, pagamento: 626678, igut: 626684, crm: 667908, uf: 667910, convenio: 803196 }, ID_IGUT_CONT = 662778;
const EN_UN = { 'Asa Sul': 463116, Taguatinga: 463118 }, EN_PAG = { Particular: 463120, 'Convênio': 463122 };
const sA = (x) => String(x ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
const agora = $now.setZone('America/Sao_Paulo').toISO();
const val = (l, id) => { const v = (l?.custom_fields_values || []).find((f) => f.field_id === id)?.values?.[0]; return v ? (v.enum_id ?? v.value) : null; };

const cands = $('Candidatos').all().flatMap((i) => i.json.cands || []);
const contatos = {}; for (const i of $('Contatos com leads').all()) for (const c of (i.json?._embedded?.contacts || [])) contatos[c.id] = c;
const leadsDe = {}; for (const i of $('Leads dos contatos').all()) for (const l of (i.json?._embedded?.leads || [])) leadsDe[l.id] = l;
// busca no iGut pelo celular: mesma ordem dos itens de "Quem buscar no iGut"
const quem = $('Quem buscar no iGut').all().map((i) => i.json), achou = {};
$('Busca no iGut').all().forEach((i, k) => { const q = quem[k]; if (!q?.lead) return; const d = i.json?.data;
  const arr = Array.isArray(d) ? d : d?.Paciente ? [d] : Object.values(d || {});
  achou[q.lead] = [...new Set(arr.map((x) => String(x?.Paciente?.id || x?.id || '')).filter(Boolean))]; });
// histórico de sessões por paciente (a linha mais recente de cada um dá unidade e convênio)
const hist = {};
for (const i of $('Histórico de pacientes').all()) { const r = i.json || {}; if (!r.paciente_id || !(Number(r.sessoes) > 0)) continue;
  if (!hist[r.paciente_id] || r.mes > hist[r.paciente_id].mes) hist[r.paciente_id] = r; }

const out = [];
for (const c of cands) {
  const ct = contatos[c.contato] || {};
  const outros = (ct._embedded?.leads || []).map((x) => leadsDe[x.id]).filter((l) => l && l.id !== c.lead);
  const daUnidade = outros.filter((l) => UNIDADES[l.pipeline_id]).sort((a, b) => b.updated_at - a.updated_at);
  const tratou = daUnidade.find((l) => TRATOU.has(l.status_id));
  const pids = [...new Set([val(ct, ID_IGUT_CONT), ...outros.map((l) => val(l, F.igut)), ...(achou[c.lead] || [])].filter(Boolean).map(String))];
  const comSessao = pids.filter((p) => hist[p]);
  const r = { chave: 'jafoi|' + c.lead, paciente_id: comSessao[0] || (pids.length === 1 ? pids[0] : ''), unidade: '', avaliacao_dia: '', avaliacao_hora: '',
    telefone_hash: '', contato_id: String(c.contato), lead_triagem: String(c.lead), lead_unidade: String(tratou?.id || daUnidade[0]?.id || ''), modo, atualizado_em: agora };
  if (!tratou && !comSessao.length) { out.push({ json: { ...r, acao: 'conferido', status: 'não é paciente', detalhe: (c.origem || '') + (pids.length ? ' · cadastro no iGut sem sessão' : ' · sem cadastro no iGut') } }); continue; }
  // de onde copiar: o lead mais recente da unidade; sem ele, o iGut
  const base = tratou || daUnidade[0] || null, h = hist[comSessao[0]] || null;
  const novo = c.campos || {}, campos = [];
  const copia = (id, valor) => { if (valor == null || valor === '' || novo[id] != null) return; campos.push({ field_id: id, values: [typeof valor === 'object' ? valor : { value: valor }] }); };
  if (base) for (const id of [F.unidade, F.pagamento, F.uf]) { const v = val(base, id); if (v != null) copia(id, { enum_id: v }); }
  if (base) for (const id of [F.igut, F.crm, F.convenio]) copia(id, val(base, id));
  if (h) {
    if (!base || val(base, F.unidade) == null) copia(F.unidade, EN_UN[h.unidade] ? { enum_id: EN_UN[h.unidade] } : null);
    if (!base || val(base, F.igut) == null) copia(F.igut, h.paciente_id);
    const cv = String(h.convenio || '').replace(/\s+/g, ' ').trim(), pag = /^particular/.test(sA(cv)) ? 'Particular' : /cortesia|voucher/.test(sA(cv)) || !cv ? '' : 'Convênio';
    if (!base || val(base, F.convenio) == null) copia(F.convenio, cv && pag ? cv : null);
    if (pag && (!base || val(base, F.pagamento) == null)) copia(F.pagamento, { enum_id: EN_PAG[pag] });
  }
  const motivo = tratou ? 'lead da unidade em ' + (tratou.status_id === 142 ? 'Concluiu' : 'Em tratamento') : 'sessão no iGut (' + h.mes + ')';
  out.push({ json: { ...r, unidade: UNIDADES[base?.pipeline_id] || h?.unidade || '', acao: 'já foi paciente', status: modo === 'real' ? 'feito' : 'ensaio',
    detalhe: (c.origem || '') + ' · ' + motivo + ' · copia ' + campos.length + ' campo(s)',
    patch: modo === 'real' && ![114235343, 114237075, 114237095].includes(c.status) ? { id: c.lead, tags_to_add: [{ name: TAG }], ...(campos.length ? { custom_fields_values: campos } : {}) } : null } });
}
return out;
