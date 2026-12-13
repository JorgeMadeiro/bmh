// BMH · Kommo · tratamento do iGut, nó "Calcula" (13/12/2026, Jorge: "pode criar os campos e montar os fluxos"; as sessões são
// diárias). Para cada lead aberto nos funis Asa Sul e Taguatinga, preenche o grupo "Tratamento (iGut)" do lead:
//   Convênio, Data da avaliação, Sessões feitas, Última sessão, Próxima sessão, Câmara, Faltas,
//   Pacote particular · valor (R$) e · situação (só particular), Pedido enviado ao convênio em.
// De onde vem cada um:
//   - sessões feitas: dias de sessão de BMH_financeiro_paciente (produção do iGut gravada toda noite pelo painel) mais as
//     sessões "Finalizado" de ontem e de hoje na agenda; conta só a sequência atual (sem buraco de mais de 10 dias, como a passagem);
//   - próxima sessão, câmara, faltas, avaliação e convênio: agenda do iGut (45 dias para trás e 30 para a frente);
//   - pacote particular: faturas do particular na produção (BI) desde o começo da sequência (valor cobrado e valor pago);
//   - pedido enviado ao convênio: data em que o lead entrou em "Aguardando convênio" (eventos do Kommo).
// A forma de pagamento ficou de fora: o caixa do iGut não liga o pagamento ao paciente (favorecido vazio).
// Só grava o que mudou. Paciente casado pelo "Código do iGut" do lead, depois do contato, depois pelo celular da agenda.
// Modo na chave `tratamento_kommo_modo` de BMH_config: "ensaio" (padrão) só calcula; "real" grava no Kommo.
// Também roda no fluxo dos avisos do iGut (webhook): lá existe o nó "Só estes pacientes" e o cálculo mexe só nos leads desses
// pacientes, com a agenda só deles e sem a produção (o pacote particular fica para as rodadas das 6h47 e 18h47).
let SO = null; try { const s = $('Só estes pacientes').all(); if (s.length) SO = new Set(s.map((i) => String(i.json.pid))); } catch (e) { SO = null; }
const cfg = {}; for (const i of $('Config').all()) if (i.json && i.json.chave) cfg[i.json.chave] = i.json.valor;
const modo = cfg.tratamento_kommo_modo === 'real' ? 'real' : 'ensaio';
const CF = { convenio: 803196, aval: 803198, feitas: 803200, ultima: 803202, proxima: 803204, camara: 803206, faltas: 803208, valor: 803210, situacao: 803214, pedido: 803216 };
const EN = { camara: { Monoplace: 608516, Multiplace: 608518 }, situacao: { Pago: 608530, Parcial: 608532, 'A pagar': 608534 } };
const ID_IGUT_LEAD = 626684, ID_IGUT_CONT = 662778;
const CONV = { 14783519: 114237087, 14783523: 114237107 };   // etapa "Aguardando convênio" de cada unidade
const SESS = { 111: 'Monoplace', 112: 'Multiplace', 121: 'Monoplace' }, CONS = { 113: 1, 120: 1 };
const Z = 'America/Sao_Paulo', agora = $now.setZone(Z), hoje = agora.toISODate(), ontem = agora.minus({ days: 1 }).toISODate(), hora = agora.toFormat('HH:mm:ss');
const sA = (x) => String(x ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
const limpa = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const chave = (s) => { let d = String(s || '').replace(/\D/g, ''); if (d.startsWith('55') && d.length >= 12) d = d.slice(2); return d.length >= 10 ? d.slice(0, 2) + d.slice(-8) : ''; };
const semDados = (e) => /no matching|not found|404/i.test(JSON.stringify(e || ''));
const dias = (a, b) => Math.round((DateTime.fromISO(b) - DateTime.fromISO(a)) / 86400000);

// 1. Agenda do iGut, dia a dia. Falha de rede num dia interrompe tudo (melhor não gravar do que gravar sessão errada).
const A = {}, porFone = {}; let falhas = 0;
for (const i of $('Agenda (dia a dia)').all()) {
  const j = i.json || {}; if (j.error) { if (!semDados(j.error)) falhas++; continue; }
  for (const x of (Array.isArray(j.data) ? j.data : [])) {
    const pid = String(x.Paciente?.id || ''); if (!pid || String(x.Agendamento?.bloqueado || '') === '1') continue;
    for (const k of [chave(x.Paciente?.celular), chave(x.Paciente?.telefone)]) if (k && !porFone[k]) porFone[k] = pid;
    const conf = sA(x.Agendamento?.confirmado);
    (A[pid] ||= []).push({ d: String(x.Agendamento?.data || '').slice(0, 10), h: String(x.Agendamento?.horario || '00:00:00').slice(0, 8), prof: Number(x.Profissional?.id),
      tipo: sA(x.Agendamento?.tipodeatendimento), faltou: conf === 'faltou', fora: ['faltou', 'desmarcado', 'desistiu'].includes(conf), fim: sA(x.Agendamento?.status) === 'finalizado', conv: limpa(x.Convenio?.nome) });
  }
}
if (falhas) throw new Error(`A agenda do iGut falhou em ${falhas} dia(s). Nada foi gravado no Kommo, para não gravar sessão errada.`);

// 2. Dias de sessão já gravados pelo painel (toda noite) e faturas do particular (BI).
const DIAS = {};
for (const i of $('Histórico de pacientes').all()) { const r = i.json || {}; if (!r.paciente_id || !(Number(r.sessoes) > 0)) continue;
  for (const x of String(r.dias || '').split(',').map(Number).filter(Boolean)) (DIAS[r.paciente_id] ||= new Set()).add(r.mes + '-' + String(x).padStart(2, '0')); }
const FAT = {}; let falhasBI = 0;
for (const i of (SO ? [] : $('Produção (BI)').all())) { const j = i.json || {}; if (j.error) { if (!semDados(j.error)) falhasBI++; continue; }
  for (const x of (j.data?.Produzido || [])) { if (x.e_fatura_sessao !== 'S' || !/^particular/.test(sA(x.convenio))) continue;
    (FAT[String(x.paciente_id)] ||= []).push({ d: String(x.data || '').slice(0, 10), cob: Number(x.totalcobrado) || 0, pago: Number(x.totalpago) || 0 }); } }
if (falhasBI) throw new Error(`A produção do iGut (BI) falhou em ${falhasBI} período(s). Nada foi gravado no Kommo.`);

// 3. Kommo: leads, contatos e quando cada lead entrou em "Aguardando convênio".
const corpo = (j) => { if (j && j._embedded) return j; try { return j && typeof j.data === 'string' && j.data ? JSON.parse(j.data) : {}; } catch (e) { return {}; } };   // página do Kommo chega como texto
const leads = $('Leads nas unidades').all().flatMap((i) => corpo(i.json)._embedded?.leads || []);
const contatos = {}; for (const i of $('Contatos').all()) for (const c of (i.json?._embedded?.contacts || [])) contatos[c.id] = c;
const entrouConv = {};
for (const i of $('Eventos de etapa').all()) for (const e of (i.json?._embedded?.events || [])) {
  const st = e.value_after?.[0]?.lead_status; if (!st || CONV[st.pipeline_id] !== st.id) continue;
  if (!entrouConv[e.entity_id] || e.created_at > entrouConv[e.entity_id]) entrouConv[e.entity_id] = e.created_at; }

// 4. Valores no formato do Kommo e comparação com o que já está no lead.
const tsData = (d) => Math.floor(DateTime.fromISO(d, { zone: Z }).set({ hour: 12 }).toSeconds());
const tsHora = (d, h) => Math.floor(DateTime.fromISO(d + 'T' + h, { zone: Z }).toSeconds());
const atual = (l, id) => { const f = (l.custom_fields_values || []).find((x) => x.field_id === id); const v = f?.values?.[0]; return v ? (v.enum_id ?? v.value) : null; };
const igualData = (v, d) => v != null && DateTime.fromSeconds(Number(v)).setZone(Z).toISODate() === d;
const cont = { leads: 0, sem_paciente: 0, com_mudanca: 0, campos: 0, limpa_proxima: 0 };
const patches = [], exemplos = [];

for (const l of leads) {
  if (!CONV[l.pipeline_id] || l.status_id === 142 || l.status_id === 143 || l.status_id === 114237075 || l.status_id === 114237095) continue;   // Incoming leads: editar faz o Kommo aceitar
  const cids = (l._embedded?.contacts || []).map((c) => c.id);
  let pid = String(atual(l, ID_IGUT_LEAD) || '');
  if (!pid) for (const c of cids) { const v = (contatos[c]?.custom_fields_values || []).find((f) => f.field_id === ID_IGUT_CONT)?.values?.[0]?.value; if (v) { pid = String(v); break; } }
  if (!pid) for (const c of cids) for (const f of (contatos[c]?.custom_fields_values || [])) if (f.field_code === 'PHONE') for (const v of f.values || []) { const k = chave(v.value); if (!pid && porFone[k]) pid = porFone[k]; }
  if (SO && !SO.has(pid)) continue;   // fluxo dos avisos: só os pacientes do aviso
  cont.leads++;
  if (!pid) { cont.sem_paciente++; continue; }
  const ag = (A[pid] || []).sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h));
  const sess = ag.filter((x) => SESS[x.prof]), aval = ag.filter((x) => CONS[x.prof] && /avaliac|telemedic/.test(x.tipo) && !/reserva/.test(x.tipo) && !x.fora);

  // sessões feitas: sequência atual
  const ds = new Set(DIAS[pid] || []);
  // reforço da agenda para os dias que a gravação das 23h40 ainda não pegou: ontem (se não faltou) e hoje (só "Finalizado")
  for (const x of sess) if (!x.fora && ((x.d === hoje && x.fim) || x.d === ontem)) ds.add(x.d);
  const todas = [...ds].filter((d) => d <= hoje).sort(); const seq = [];
  for (let k = todas.length - 1; k >= 0; k--) { if (!seq.length || dias(todas[k], seq[0]) <= 10) seq.unshift(todas[k]); else break; }
  const futuras = sess.filter((x) => !x.fora && !x.fim && (x.d > hoje || (x.d === hoje && x.h > hora)));
  const prox = futuras[0] || null, ultAg = [...sess].reverse().find((x) => !x.fora && x.d <= hoje) || null;
  const avFut = aval.find((x) => x.d >= hoje), avPas = [...aval].reverse().find((x) => x.d < hoje), av = avFut || avPas || null;
  const inicio = seq[0] || (av ? av.d : null);
  const faltas = inicio ? sess.filter((x) => x.faltou && x.d >= inicio && x.d <= hoje).length : null;
  const convenio = limpa((prox || ultAg || av || {}).conv);
  const camara = SESS[(prox || ultAg || {}).prof] || '';

  const quer = [];   // [field_id, valores ou null para limpar, descrição]
  const poe = (id, vals, nome) => quer.push([id, vals, nome]);
  if (convenio && atual(l, CF.convenio) !== convenio) poe(CF.convenio, [{ value: convenio }], 'convênio');
  if (av && !igualData(atual(l, CF.aval), av.d)) poe(CF.aval, [{ value: tsData(av.d) }], 'avaliação');
  if (seq.length) {
    if (Number(atual(l, CF.feitas)) !== seq.length || atual(l, CF.feitas) == null) poe(CF.feitas, [{ value: seq.length }], 'sessões feitas');
    if (!igualData(atual(l, CF.ultima), seq[seq.length - 1])) poe(CF.ultima, [{ value: tsData(seq[seq.length - 1]) }], 'última sessão');
  }
  if (prox) { const ts = tsHora(prox.d, prox.h); if (Number(atual(l, CF.proxima)) !== ts) poe(CF.proxima, [{ value: ts }], 'próxima sessão'); }
  else if (atual(l, CF.proxima) != null) { poe(CF.proxima, null, 'próxima sessão (limpa)'); cont.limpa_proxima++; }
  if (camara && atual(l, CF.camara) !== EN.camara[camara]) poe(CF.camara, [{ enum_id: EN.camara[camara] }], 'câmara');
  if (faltas != null && (seq.length || av) && (Number(atual(l, CF.faltas)) !== faltas || atual(l, CF.faltas) == null)) poe(CF.faltas, [{ value: faltas }], 'faltas');
  if (!SO && /^particular/.test(sA(convenio)) && inicio) {
    const fs = (FAT[pid] || []).filter((f) => f.d >= DateTime.fromISO(inicio).minus({ days: 10 }).toISODate());
    const cob = fs.reduce((s, f) => s + f.cob, 0), pago = fs.reduce((s, f) => s + f.pago, 0);
    const sit = cob > 0 ? (pago >= cob - 0.5 ? 'Pago' : pago > 0 ? 'Parcial' : 'A pagar') : (seq.length ? 'A pagar' : '');
    if (cob > 0 && Number(atual(l, CF.valor)) !== Math.round(cob * 100) / 100) poe(CF.valor, [{ value: Math.round(cob * 100) / 100 }], 'pacote valor');
    if (sit && atual(l, CF.situacao) !== EN.situacao[sit]) poe(CF.situacao, [{ enum_id: EN.situacao[sit] }], 'pacote situação');
  }
  if (l.status_id === CONV[l.pipeline_id] && atual(l, CF.pedido) == null) {
    const t = entrouConv[l.id]; const d = t ? DateTime.fromSeconds(t).setZone(Z).toISODate() : hoje;
    poe(CF.pedido, [{ value: tsData(d) }], 'pedido ao convênio');
  }
  if (!quer.length) continue;
  cont.com_mudanca++; cont.campos += quer.length;
  patches.push({ id: l.id, custom_fields_values: quer.map(([field_id, values]) => ({ field_id, values })) });
  if (exemplos.length < 8) exemplos.push({ lead: l.id, muda: quer.map((q) => q[2]).join(', '), sessoes: seq.length, proxima: prox ? prox.d + ' ' + prox.h.slice(0, 5) : '', camara, convenio: convenio ? 'sim' : 'não', faltas });
}

const resumo = { modo, ...(SO ? { so_pacientes: SO.size } : {}), ...cont, exemplos, quando: agora.toISO() };
const lotes = []; for (let k = 0; k < patches.length; k += 50) lotes.push(patches.slice(k, k + 50));
return [{ json: { resumo, lotes: modo === 'real' ? lotes : [] } }];
