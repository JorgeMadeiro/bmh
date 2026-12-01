// Passagem da triagem para a unidade (17/11/2026). Passo 2: casa cada avaliação com o contato do Kommo pelo celular
// (DDD + 8 últimos dígitos, para não depender do 9 a mais) e decide:
//   - "passar": tem lead aberto no funil Triagem e nenhum aberto no funil da unidade → cria o lead na unidade, etapa
//     "Avaliação agendada" (copiando origem, UTMs, cirurgião, pagamento, convênio, tipo de caso e etiquetas) e depois
//     marca o da triagem como ganho (nessa ordem: se o segundo passo falhar, o próximo giro vê o lead da unidade e não
//     repete; o contrário deixaria a triagem fechada sem lead na unidade);
//   - "já no funil da unidade", "sem lead aberto na triagem" (retorno, troca de unidade: a recepção resolve) e
//     "sem contato no Kommo" (marcou por telefone, sem conversa no WhatsApp): só registra.
// Modo na chave `passagem_modo` de BMH_config: "ensaio" (padrão) só registra o que faria; "real" também grava no Kommo.
const cfg = {}; try { for (const i of $('Config').all()) if (i.json && i.json.chave) cfg[i.json.chave] = i.json.valor; } catch (e) {}
const modo = cfg.passagem_modo === 'real' ? 'real' : 'ensaio', agora = $now.toISO();
const AV = $('Avaliações novas').all().map((i) => i.json);
// o Kommo responde hal+json: a leitura chega como texto em "data" (204 sem corpo = vazio)
const corpo = (j) => { if (j && j._embedded) return j; try { return j && typeof j.data === 'string' && j.data ? JSON.parse(j.data) : {}; } catch (e) { return {}; } };
const leads = []; for (const p of $('Leads no Kommo').all()) leads.push(...(corpo(p.json)._embedded?.leads || []));
const contatos = {}; for (const p of $('Contatos no Kommo').all()) for (const c of (corpo(p.json)._embedded?.contacts || [])) contatos[c.id] = c;
const FUNIL = { triagem: 14783287, 'Asa Sul': 14783519, Taguatinga: 14783523 };
const ETAPA = { 'Asa Sul': 114237079, Taguatinga: 114237099 };
const UNIDADE = { campo: 626676, 'Asa Sul': 463116, Taguatinga: 463118 }, ID_IGUT = 626684;
// 626680 (Convênio, texto) e 626682 (tipo de caso) foram apagados no Kommo em 21/11/2026: mandar campo que não existe faz o
// Kommo recusar o lead inteiro (400 NotSupportedChoice). O nome do convênio fica no detalhe de BMH_passagens e na etiqueta.
// 626674 (nome do cirurgião) também foi apagado; o cirurgião vai por CRM (667908) e UF (667910), copiados para a unidade (26/11/2026)
const COPIAR = [626668, 624514, 624510, 624512, 624508, 624516, 624524, 624526, 626670, 626672, 626678, 667908, 667910];
// particular, convênio e retorno (17/11/2026): convênio pela agenda do iGut ("PARTICULAR" = particular; cortesia e voucher
// ficam em branco); retorno = já teve sessão com valor antes deste mês (BMH_financeiro_paciente, desde nov/2024)
const PAG = { campo: 626678, Particular: 463120, 'Convênio': 463122 };
const mesAtual = $now.setZone('America/Sao_Paulo').toFormat('yyyy-MM'), jaFez = new Set();
for (const i of $('Histórico de pacientes').all()) { const r = i.json || {}; if (r.paciente_id && r.mes < mesAtual && Number(r.valor) > 0) jaFez.add(String(r.paciente_id)); }
const pagamento = (c) => { const n = String(c || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return !n || /cortesia|voucher/.test(n) ? '' : /particular/.test(n) ? 'Particular' : 'Convênio'; };
const chaveFone = (s) => { let d = String(s || '').replace(/\D/g, ''); if (d.startsWith('55') && d.length >= 12) d = d.slice(2); return d.length >= 10 ? d.slice(0, 2) + d.slice(-8) : ''; };
const porFone = {};
for (const c of Object.values(contatos)) for (const f of (c.custom_fields_values || []).filter((f) => f.field_code === 'PHONE'))
  for (const v of f.values || []) { const k = chaveFone(v.value); if (k) (porFone[k] ||= new Set()).add(c.id); }
const leadsDo = {}; for (const l of leads) for (const c of (l._embedded?.contacts || [])) (leadsDo[c.id] ||= []).push(l);
const aberto = (l) => l.status_id !== 142 && l.status_id !== 143;
const agoraS = Math.floor(Date.now() / 1000), GANHO_DIAS = 10;
const ganhoRecente = (l) => l.status_id === 142 && l.closed_at && agoraS - l.closed_at <= GANHO_DIAS * 86400;
// Lead aberto na unidade pela recepção (01/12/2026, decisão do Jorge): ao marcar "Avaliação Agendada" na triagem, o fluxo
// "BMH · Kommo · agendou → unidade" abre o lead na hora, com a etiqueta abaixo e sem o código do iGut. Aqui a passagem completa
// esse lead (código, particular ou convênio, contato) em vez de pular, e o move se a unidade escolhida não for a da agenda.
const TAG_KOMMO = 'agendou pelo Kommo';
const temCod = (l) => !!(l.custom_fields_values || []).find((f) => f.field_id === ID_IGUT)?.values?.[0]?.value;
const doKommo = (l) => (l._embedded?.tags || []).some((t) => t.name === TAG_KOMMO);
const copia = (l) => (l.custom_fields_values || []).filter((f) => COPIAR.includes(f.field_id))
  .map((f) => ({ field_id: f.field_id, values: (f.values || []).map((v) => (v.enum_id ? { enum_id: v.enum_id } : { value: v.value })) }));
const out = [];
for (const a of AV) {
  const ids = [...(porFone[chaveFone(a.fone)] || [])];
  const doContato = ids.flatMap((id) => (leadsDo[id] || []).map((l) => ({ l, contato: id })));
  const naUnidade = doContato.find((x) => x.l.pipeline_id === FUNIL[a.unidade] && aberto(x.l));
  // completar: lead da unidade certa ainda sem código, em Avaliação agendada; corrigir: aberto pelo Kommo na outra unidade
  const completa = naUnidade && !temCod(naUnidade.l) && naUnidade.l.status_id === ETAPA[a.unidade] ? naUnidade : null;
  const outraUn = !naUnidade ? doContato.find((x) => x.l.pipeline_id !== FUNIL.triagem && x.l.pipeline_id !== FUNIL[a.unidade] && aberto(x.l) && !temCod(x.l) && doKommo(x.l)) : null;
  const ajustar = completa || outraUn;
  // a recepção pode marcar o ganho na hora em que fecha a avaliação (26/11/2026, decisão do Jorge): vale o lead aberto ou,
  // se não houver, o ganho na triagem dos últimos 10 dias; nesse caso o robô só abre o lead na unidade e não mexe no ganho
  const triAberto = doContato.filter((x) => x.l.pipeline_id === FUNIL.triagem && aberto(x.l)).sort((p, q) => q.l.updated_at - p.l.updated_at)[0];
  const triGanho = doContato.filter((x) => x.l.pipeline_id === FUNIL.triagem && ganhoRecente(x.l)).sort((p, q) => q.l.closed_at - p.l.closed_at)[0];
  const tri = triAberto || triGanho, jaGanho = !triAberto && !!triGanho;
  const acao = !ids.length ? 'sem contato no Kommo' : outraUn ? 'corrigir unidade' : completa ? 'completar lead da unidade' : naUnidade ? 'já no funil da unidade' : !tri ? 'sem lead aberto na triagem' : 'passar';
  const r = { chave: a.chave, paciente_id: a.pid, unidade: a.unidade, avaliacao_dia: a.dia, avaliacao_hora: a.hora, telefone_hash: a.telefone_hash,
    contato_id: String(tri?.contato || ajustar?.contato || naUnidade?.contato || ids[0] || ''), lead_triagem: String(tri?.l.id || ''), lead_unidade: String((ajustar || naUnidade)?.l.id || ''),
    acao, modo, status: !['passar', 'completar lead da unidade', 'corrigir unidade'].includes(acao) ? 'nada a fazer' : acao !== 'passar' ? (modo === 'real' ? 'feito' : 'ensaio') : modo === 'real' ? 'a fazer' : 'ensaio',
    detalhe: ids.length > 1 ? ids.length + ' contatos com o mesmo celular' : '', atualizado_em: agora };
  const pg = pagamento(a.convenio), retorno = jaFez.has(a.pid);
  const doIgut = [{ field_id: UNIDADE.campo, values: [{ enum_id: UNIDADE[a.unidade] }] }, { field_id: ID_IGUT, values: [{ value: a.pid }] },
    ...(pg ? [{ field_id: PAG.campo, values: [{ enum_id: PAG[pg] }] }] : [])];
  const novas = [pg === 'Particular' ? 'particular' : pg === 'Convênio' ? 'convênio' : '', retorno ? 'retorno' : ''].filter(Boolean).map((name) => ({ name }));
  // contato com nome completo, código do iGut, e-mail, CPF e nascimento (só se vazios), como na Nexo; nunca em contato de OUTRO paciente
  const patchContato = (cid) => { const c = contatos[cid] || {}, cod = String((c.custom_fields_values || []).find((f) => f.field_id === 662778)?.values?.[0]?.value || '');
    if (cod && cod !== a.pid) { r.detalhe = [r.detalhe, 'contato com outro código do iGut: nome não trocado'].filter(Boolean).join(' · '); return; }
    if (!a.nome) return; const tem = (id) => (c.custom_fields_values || []).some((f) => f.field_id === id);   // e-mail 624502, CPF 663106, nascimento 663108: só se vazios
    r.contato_patch = { id: cid, name: a.nome, custom_fields_values: [{ field_id: 662778, values: [{ value: a.pid }] },
      ...(a.email && !tem(624502) ? [{ field_id: 624502, values: [{ value: a.email, enum_code: 'WORK' }] }] : []),
      ...(a.cpf && !tem(663106) ? [{ field_id: 663106, values: [{ value: a.cpf }] }] : []),
      ...(a.nasc && !tem(663108) ? [{ field_id: 663108, values: [{ value: a.nasc }] }] : [])] }; };
  if (ajustar) {
    r.detalhe = [pg === 'Convênio' && a.convenio ? 'Convênio: ' + a.convenio : pg || 'sem pagamento na agenda', retorno ? 'retorno' : '', outraUn ? 'unidade escolhida no Kommo diferente da agenda: lead movido' : 'lead aberto pelo Kommo completado', r.detalhe].filter(Boolean).join(' · ');
    patchContato(ajustar.contato);
    // código, unidade e pagamento no lead da unidade (e a etapa, se estava na outra unidade); etiquetas só acrescentadas
    r.ajustes = [{ id: ajustar.l.id, custom_fields_values: doIgut, ...(novas.length ? { tags_to_add: novas } : {}), ...(outraUn ? { pipeline_id: FUNIL[a.unidade], status_id: ETAPA[a.unidade] } : {}) },
      ...(jaGanho ? [{ id: tri.l.id, custom_fields_values: doIgut }] : [])];
  }
  if (acao === 'passar') {
    const ids_ = new Set(doIgut.map((f) => f.field_id));
    const campos = [...copia(tri.l).filter((f) => !ids_.has(f.field_id)), ...doIgut];
    r.detalhe = [pg === 'Convênio' && a.convenio ? 'Convênio: ' + a.convenio : pg || 'sem pagamento na agenda', retorno ? 'retorno' : '', r.detalhe].filter(Boolean).join(' · ');
    patchContato(tri.contato);
    r.novo = { name: a.nome || tri.l.name || 'Avaliação ' + a.unidade, pipeline_id: FUNIL[a.unidade], status_id: ETAPA[a.unidade], custom_fields_values: campos,
      _embedded: { contacts: [{ id: tri.contato }], tags: [...(tri.l._embedded?.tags || []).map((t) => ({ id: t.id })), ...novas] } };
    // ganho já marcado pela recepção: o PATCH só grava unidade e código do iGut, sem mudar a etapa
    r.ganha = jaGanho ? { id: tri.l.id, custom_fields_values: doIgut } : { id: tri.l.id, pipeline_id: FUNIL.triagem, status_id: 142, custom_fields_values: doIgut };
    if (jaGanho) r.detalhe = [r.detalhe, 'ganho marcado pela recepção'].filter(Boolean).join(' · ');
  }
  if (acao !== 'passar' && !ajustar) r.detalhe = [pagamento(a.convenio) || 'sem pagamento na agenda', jaFez.has(a.pid) ? 'retorno' : '', r.detalhe].filter(Boolean).join(' · ');
  out.push({ json: r });
}
// Ganho sem avaliação no iGut (26/11/2026): a recepção marcou "Avaliação Agendada" na triagem há 2 dias ou mais e o robô não
// achou avaliação no iGut com o celular desse contato (nem lead aberto depois disso na unidade): uma tarefa por lead, para conferir
// se a avaliação foi marcada e se o celular do iGut é o do WhatsApp. Evita contar venda que não aconteceu.
const foneAv = new Set(AV.map((a) => chaveFone(a.fone)).filter(Boolean));
const jaAvisados = new Set($('Já feitas').all().map((i) => i.json || {}).filter((r) => r.chave && r.chave.startsWith('ganhosemav|')).map((r) => r.chave));
for (const l of leads) {
  if (l.pipeline_id !== FUNIL.triagem || !ganhoRecente(l) || agoraS - l.closed_at < 2 * 86400) continue;
  const k = 'ganhosemav|' + l.id; if (jaAvisados.has(k)) continue;
  const cts = (l._embedded?.contacts || []).map((c) => c.id); if (!cts.length) continue;
  const naUn = cts.some((id) => (leadsDo[id] || []).some((x) => x.pipeline_id !== FUNIL.triagem && x.created_at >= l.closed_at - 86400 && temCod(x)));
  if (naUn) continue;
  const fones = cts.flatMap((id) => (contatos[id]?.custom_fields_values || []).filter((f) => f.field_code === 'PHONE').flatMap((f) => (f.values || []).map((v) => chaveFone(v.value))));
  if (fones.some((f) => foneAv.has(f))) continue;
  out.push({ json: { chave: k, paciente_id: '', unidade: '', avaliacao_dia: '', avaliacao_hora: '', telefone_hash: '', contato_id: String(cts[0]), lead_triagem: String(l.id), lead_unidade: '',
    acao: 'ganho sem avaliação no iGut', modo, status: modo === 'real' ? 'tarefa criada' : 'ensaio: criaria tarefa', detalhe: 'ganho marcado há ' + Math.floor((agoraS - l.closed_at) / 86400) + ' dias', atualizado_em: agora,
    tarefa_fim: modo === 'real' ? { text: 'Marcado como Avaliação Agendada, mas não achei a avaliação no iGut com o celular deste paciente. Conferir se a avaliação foi marcada no iGut e se o celular do iGut é o mesmo do WhatsApp. Se não foi marcada, voltar o lead para Em qualificação ou Follow-up.', complete_till: agoraS + 24 * 3600, entity_id: l.id, entity_type: 'leads', task_type_id: 1 } : null } });
}
// Avanço de etapa pelo iGut, como reserva da recepção (19/11/2026, "pode montar assim e vemos para frente"). Só para a frente,
// nunca em lead que a recepção já moveu mais adiante, em Remarcar nem em lead fechado:
//   - avaliação "Finalizado" (ontem ou hoje): Avaliação agendada → Avaliou · pedido a enviar;
//   - sessão "Finalizado" (ontem ou hoje): Avaliação agendada, Avaliou ou Aguardando convênio → Em tratamento (o particular que
//     espera o convênio volta sozinho quando a sessão do convênio acontece);
//   - Em tratamento com mais de 10 dias sem sessão e nenhuma marcada: tarefa para a recepção decidir entre Concluiu e
//     Perdido · Interrompeu o tratamento, com a pista pelo número de sessões (5, 10, 15, 20: provável pacote completo). Uma
//     tarefa por fim de sequência (chave fim|lead|última sessão). Aguardando convênio não recebe tarefa.
const ETP = { 'Asa Sul': { ag: 114237079, av: 114237083, conv: 114237087, trat: 114237091, pipe: 14783519 }, Taguatinga: { ag: 114237099, av: 114237103, conv: 114237107, trat: 114237111, pipe: 14783523 } };
const UN_DO_PIPE = { 14783519: 'Asa Sul', 14783523: 'Taguatinga' };
const sA = (x) => String(x ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
const hojeE = $now.setZone('America/Sao_Paulo').toISODate(), ontemE = $now.setZone('America/Sao_Paulo').minus({ days: 1 }).toISODate();
const SESS = { 111: 1, 112: 1, 121: 1 }, CONS = { 113: 1, 120: 1 };
const fezSessao = new Set(), fezAvaliacao = new Set(), marcada = new Set(), diasDe = {};
for (const x of ($('Agenda').first().json.data || [])) { const id = Number(x.Profissional?.id), pid = String(x.Paciente?.id || ''), d = String(x.Agendamento?.data || '').slice(0, 10); if (!pid) continue;
  const fim = sA(x.Agendamento?.status) === 'finalizado', faltou = ['faltou', 'desmarcado', 'desistiu'].includes(sA(x.Agendamento?.confirmado));
  if (SESS[id]) { if (fim && (d === hojeE || d === ontemE)) { fezSessao.add(pid); (diasDe[pid] ||= new Set()).add(d); } if (!faltou && !fim && d >= hojeE) marcada.add(pid); }
  if (CONS[id] && /avaliac|telemedic/.test(sA(x.Agendamento?.tipodeatendimento)) && fim && (d === hojeE || d === ontemE)) fezAvaliacao.add(pid); }
const meses3 = new Set([0, 1, 2].map((k) => $now.setZone('America/Sao_Paulo').minus({ months: k }).toFormat('yyyy-MM')));
for (const i of $('Histórico de pacientes').all()) { const r = i.json || {}; if (!r.paciente_id || !meses3.has(r.mes) || !(Number(r.sessoes) > 0)) continue;
  for (const x of String(r.dias || '').split(',').map(Number).filter(Boolean)) (diasDe[r.paciente_id] ||= new Set()).add(r.mes + '-' + String(x).padStart(2, '0')); }
const tarefasFeitas = new Set($('Já feitas').all().map((i) => i.json || {}).filter((r) => r.chave && r.chave.startsWith('fim|') && r.status === 'tarefa criada').map((r) => r.chave));
const linhaE = (l, pid, u, extra) => ({ paciente_id: pid, unidade: u, avaliacao_dia: '', avaliacao_hora: '', contato_id: '', lead_triagem: '', lead_unidade: String(l.id), modo, atualizado_em: agora, telefone_hash: '', ...extra });
for (const l of leads) { const u = UN_DO_PIPE[l.pipeline_id]; if (!u) continue; const E = ETP[u], pid = String((l.custom_fields_values || []).find((f) => f.field_id === ID_IGUT)?.values?.[0]?.value || ''); if (!pid) continue;
  let alvo = null, porque = '';
  if (fezSessao.has(pid) && [E.ag, E.av, E.conv].includes(l.status_id)) { alvo = E.trat; porque = 'sessão finalizada no iGut'; }
  else if (fezAvaliacao.has(pid) && l.status_id === E.ag) { alvo = E.av; porque = 'avaliação finalizada no iGut'; }
  if (alvo) { out.push({ json: linhaE(l, pid, u, { chave: 'avanca|' + l.id + '|' + alvo, acao: 'avançar etapa', status: modo === 'real' ? 'a fazer' : 'ensaio', detalhe: porque, avanco: { id: l.id, pipeline_id: E.pipe, status_id: alvo } }) }); continue; }
  if (l.status_id !== E.trat || marcada.has(pid)) continue;
  const ds = [...(diasDe[pid] || [])].sort(); if (!ds.length) continue;
  const ult = ds[ds.length - 1], parado = DateTime.fromISO(hojeE).diff(DateTime.fromISO(ult), 'days').days; if (parado <= 10) continue;
  const k = 'fim|' + l.id + '|' + ult; if (tarefasFeitas.has(k)) continue;
  const seq = [ult]; for (let i = ds.length - 2; i >= 0; i--) { if (DateTime.fromISO(seq[0]).diff(DateTime.fromISO(ds[i]), 'days').days <= 10) seq.unshift(ds[i]); else break; }
  const n = seq.length, pista = n % 5 === 0 ? `fez ${n} sessões: provável tratamento concluído (pacote completo)` : `fez ${n} sessões: provável interrupção`;
  const [, mm, dd] = ult.split('-');
  out.push({ json: linhaE(l, pid, u, { chave: k, acao: 'tarefa de fim de tratamento', status: modo === 'real' ? 'tarefa criada' : 'ensaio: criaria tarefa', detalhe: pista,
    tarefa_fim: modo === 'real' ? { text: `Sem sessão desde ${dd}/${mm} e nenhuma marcada (${pista}). Mover para Concluiu ou para Perdido · Interrompeu o tratamento; se estiver esperando o convênio, mover para Aguardando convênio.`, complete_till: Math.floor(Date.now() / 1000) + 24 * 3600, entity_id: l.id, entity_type: 'leads', task_type_id: 1 } : null }) }); }
return out;
