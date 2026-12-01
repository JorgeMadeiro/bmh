// Agendou pelo Kommo (01/12/2026, decisão do Jorge: "quando a gente coloca avaliação agendada, por que ele já não abre?").
// A recepção escolhe a unidade e marca "Avaliação Agendada" (ganho) na triagem; o Kommo avisa na hora (webhook de conta,
// mudança de etapa) e aqui se decide, para cada lead:
//   - "abrir na unidade": tem unidade e o contato não tem lead aberto em nenhuma unidade → cria o lead em "Avaliação
//     agendada" no funil da unidade escolhida, mesmo contato, copiando origem, UTMs, cirurgião (CRM e UF) e pagamento, com a
//     etiqueta "agendou pelo Kommo". O ganho da triagem fica como está (é a métrica de quem agendou);
//   - "sem unidade escolhida" e "já tem lead aberto na unidade": só registra (a passagem pelo iGut resolve depois).
// O código do iGut, o particular ou convênio da agenda e o contato completo entram depois, pela passagem (a cada 30 min),
// que também move o lead se a unidade da agenda for a outra.
// Modo na chave `agendou_kommo_modo` de BMH_config: "ensaio" (padrão) só registra; "real" também cria o lead.
const cfg = {}; try { for (const i of $('Config').all()) if (i.json && i.json.chave) cfg[i.json.chave] = i.json.valor; } catch (e) {}
const modo = cfg.agendou_kommo_modo === 'real' ? 'real' : 'ensaio', agora = $now.toISO();
const FUNIL = { triagem: 14783287, 'Asa Sul': 14783519, Taguatinga: 14783523 };
const ETAPA = { 'Asa Sul': 114237079, Taguatinga: 114237099 };
const UNIDADE = { campo: 626676, 463116: 'Asa Sul', 463118: 'Taguatinga' };
// mesmos campos que a passagem copia (origem, UTMs, cirurgião por CRM e UF, pagamento), mais a unidade
const COPIAR = [626668, 624514, 624510, 624512, 624508, 624516, 624524, 624526, 626670, 626672, 626678, 667908, 667910, 626676];
const TAG_KOMMO = 'agendou pelo Kommo';
const aberto = (l) => l.status_id !== 142 && l.status_id !== 143;
const copia = (l) => (l.custom_fields_values || []).filter((f) => COPIAR.includes(f.field_id))
  .map((f) => ({ field_id: f.field_id, values: (f.values || []).map((v) => (v.enum_id ? { enum_id: v.enum_id } : { value: v.value })) }));
const P = $('Prepara').all().map((i) => i.json), C = $('Contato').all().map((i) => i.json), L = $('Leads do contato').all().map((i) => i.json);
return P.map((p, k) => {
  const l = p.lead, contato = C[k] || {}, doContato = L[k]?._embedded?.leads || [];
  const enumUn = (l.custom_fields_values || []).find((f) => f.field_id === UNIDADE.campo)?.values?.[0]?.enum_id;
  const unidade = UNIDADE[enumUn] || '';
  const naUnidade = doContato.find((x) => (x.pipeline_id === FUNIL['Asa Sul'] || x.pipeline_id === FUNIL.Taguatinga) && aberto(x));
  const acao = !unidade ? 'sem unidade escolhida' : naUnidade ? 'já tem lead aberto na unidade' : 'abrir na unidade';
  const r = { chave: 'kommo|' + l.id, paciente_id: '', unidade, avaliacao_dia: '', avaliacao_hora: '', telefone_hash: '', contato_id: String(p.cid),
    lead_triagem: String(l.id), lead_unidade: String(naUnidade?.id || ''), acao, modo,
    status: acao !== 'abrir na unidade' ? 'nada a fazer' : modo === 'real' ? 'a fazer' : 'ensaio',
    detalhe: acao === 'abrir na unidade' ? 'Avaliação Agendada marcada no Kommo' : acao === 'sem unidade escolhida' ? 'a passagem pelo iGut abre quando achar a avaliação' : '', atualizado_em: agora };
  if (acao === 'abrir na unidade') r.novo = { name: contato.name || l.name || 'Avaliação ' + unidade, pipeline_id: FUNIL[unidade], status_id: ETAPA[unidade], custom_fields_values: copia(l),
    _embedded: { contacts: [{ id: p.cid }], tags: [...(l._embedded?.tags || []).map((t) => ({ id: t.id })), { name: TAG_KOMMO }] } };
  return { json: r };
});
