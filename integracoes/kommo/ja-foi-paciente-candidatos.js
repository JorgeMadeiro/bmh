// BMH · Kommo · já foi paciente, nó "Candidatos": leads da triagem dos últimos 30 dias ainda não conferidos (fora de Incoming
// leads, abertos, sem a etiqueta). Lead em Incoming leads nunca entra: editar lead na entrada faz o Kommo aceitá-lo (teste de
// 13/12/2026). Até 80 por rodada; o resto fica para a próxima. Sem candidato, o fluxo para aqui.
const TAG = 'já foi paciente', MAX = 80, ENTRADA = new Set([114235343, 114237075, 114237095]);
const corpo = (j) => { if (j && j._embedded) return j; try { return j && typeof j.data === 'string' && j.data ? JSON.parse(j.data) : {}; } catch (e) { return {}; } };   // página do Kommo chega como texto
const vistos = new Set($('Já vistos').all().map((i) => i.json || {}).filter((r) => r.chave && r.chave.startsWith('jafoi|') && r.status !== 'ensaio' && !String(r.detalhe || '').startsWith('entrada')).map((r) => r.chave));
const cands = [], ja = new Set();
for (const i of $('Leads novos da triagem').all()) for (const l of (corpo(i.json)._embedded?.leads || [])) {
  if (ja.has(l.id) || l.status_id === 142 || l.status_id === 143 || ENTRADA.has(l.status_id)) continue; ja.add(l.id);
  if (vistos.has('jafoi|' + l.id) || (l._embedded?.tags || []).some((t) => t.name === TAG)) continue;
  const cs = l._embedded?.contacts || [], c = cs.find((x) => x.is_main) || cs[0]; if (!c) continue;
  const campos = {}; for (const f of l.custom_fields_values || []) campos[f.field_id] = f.values?.[0]?.enum_id ?? f.values?.[0]?.value;
  cands.push({ lead: l.id, contato: c.id, origem: 'triagem', status: l.status_id, campos }); }
const lote = cands.slice(0, MAX); if (!lote.length) return [];
const ids = [...new Set(lote.map((c) => c.contato))], out = [];
for (let k = 0; k < ids.length; k += 200) out.push({ json: { qs: ids.slice(k, k + 200).map((x) => 'filter[id][]=' + x).join('&'), ...(k === 0 ? { cands: lote, restantes: cands.length - lote.length } : {}) } });
return out;
