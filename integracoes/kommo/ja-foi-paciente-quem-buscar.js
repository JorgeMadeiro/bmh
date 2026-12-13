// BMH · Kommo · já foi paciente, nó "Quem buscar no iGut": candidatos sem código do iGut no contato nem em outro lead dele.
// Busca pelo celular (DDD + 9 + 8 dígitos, o formato que o iGut acha). Sempre sai ao menos um item, para o fluxo seguir.
const cands = $('Candidatos').all().flatMap((i) => i.json.cands || []);
const ct = {}; for (const i of $('Contatos com leads').all()) for (const c of (i.json?._embedded?.contacts || [])) ct[c.id] = c;
const lds = {}; for (const i of $('Leads dos contatos').all()) for (const l of (i.json?._embedded?.leads || [])) lds[l.id] = l;
const cel = (s) => { let d = String(s || '').replace(/\D/g, ''); if (d.startsWith('55') && d.length >= 12) d = d.slice(2); if (d.length === 10 && /[6-9]/.test(d[2])) d = d.slice(0, 2) + '9' + d.slice(2); return d.length === 11 ? d : ''; };
const tem = (o, id) => (o?.custom_fields_values || []).some((f) => f.field_id === id && f.values?.[0]?.value);
const out = [];
for (const c of cands) { const x = ct[c.contato]; if (!x) continue;
  if (tem(x, 662778) || (x._embedded?.leads || []).some((r) => tem(lds[r.id], 626684))) continue;
  const fone = (x.custom_fields_values || []).filter((f) => f.field_code === 'PHONE').flatMap((f) => (f.values || []).map((v) => cel(v.value))).find(Boolean);
  if (fone) out.push({ json: { lead: c.lead, cel: fone } }); }
return out.length ? out : [{ json: { lead: null, cel: '0' } }];
