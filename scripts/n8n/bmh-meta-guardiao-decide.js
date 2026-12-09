// Guardião do Meta Ads da BMH (20/10/2026): as regras. Pelo método da Nexo (Central_Claude/frentes/metodo-meta-ads.md, seção 4)
// mais a regra do Jorge de 20/10: a conta não para antes de `meta_no_ar_ate` e nenhuma proposta deixa a conta sem anúncio
// rodando antes dessa data. Este arquivo é a fonte: o montador (monta-guardiao-meta.py) embute o mesmo texto no nó "Decide" do
// fluxo e o testa-guardiao-meta.js roda com os dados de verdade pelo cofre. Mudou aqui, monta o fluxo de novo.
//
// Só decide: devolve uma linha por aviso ou ação. Desde 09/12/2026 aplicam sozinhos (modo real): a régua (pausa e liga anúncio),
// R$ 40 em 3 dias sem conversa (pausa o conjunto) e o teto do mês (corta ou pausa). Subir verba nunca.
//
// Entrada E: hoje, ontem, dia, dias_mes, restantes (dias que faltam no mês, com hoje), teste, cfg (chave → valor da BMH_config),
// conta, campanhas, conjuntos, anuncios (listas da Graph), ontemConj, tresConj, seteConj (insights por conjunto), dias7
// (gasto da conta por dia, 7 dias), mes (gasto do mês até ontem), alteracoes (activities de ontem), registro (linhas da
// BMH_guardiao_registro) e erros (nome do nó → mensagem).
function decideMeta(E) {
  const cfg = E.cfg || {};
  const CONV = 'onsite_conversion.messaging_conversation_started_7d';
  // padrão seguro: sem a chave na BMH_config, vale a data da regra do Jorge (20/10/2026); a chave só serve para mudar a data
  const NO_AR_ATE = cfg.meta_no_ar_ate || '2026-10-31';
  const DIAS_AVISO = Number(cfg.meta_dias_aviso || 5);          // 3 dias de folga (regra do Jorge) + 2 para o Pix cair
  const FREQ_MAX = Number(cfg.meta_freq_max || 4);
  const LIM_SEM_CONVERSA = Number(cfg.meta_limite_sem_conversa || 40);
  const PISO = 6;                                               // menor orçamento diário que o guardião propõe
  // teto do mês: a exceção do mês (meta_teto_mes_AAAA-MM), senão meta_teto_mes. "0" é teto zero (nada pode gastar), não "sem
  // teto" (01/11/2026, decisão 116); só a chave ausente ou vazia desliga a regra.
  const tetoTxt = [cfg['meta_teto_mes_' + E.hoje.slice(0, 7)], cfg.meta_teto_mes].find(v => v !== undefined && v !== null && String(v).trim() !== '');
  const TETO = tetoTxt === undefined ? null : Number(String(tetoTxt).replace(',', '.'));
  const DA_CASA = new Set(['Meta', ...String(cfg.meta_alteracoes_da_casa || 'Claude BMH').split(',').map(s => s.trim()).filter(Boolean)]);
  const REPETE_EM_7 = new Set(['meta_frequencia', 'meta_anuncio_problema', 'regua_1000_segue', 'fila_vazia', 'reserva_falta']);   // o resto aparece todo dia enquanto durar

  const num = v => Number(v) || 0;
  const brl = v => 'R$ ' + num(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const maisDias = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const lista = r => (r && Array.isArray(r.data)) ? r.data : [];
  const acoesDe = a => Object.fromEntries((a || []).map(x => [x.action_type, num(x.value)]));
  // horário da Meta ("2026-11-12T22:34:17-0300") em milissegundos, e o dia em Brasília (antes = o último dia antes do fim)
  const msDe = s => s ? Date.parse(String(s).replace(/([+-]\d\d)(\d\d)$/, '$1:$2')) : NaN;
  const diaSP = (s, antes) => { const t = msDe(s); return Number.isNaN(t) ? '' : new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(t - (antes ? 1 : 0))); };

  const out = [];
  const add = a => out.push({ hoje: E.hoje, teste: !!E.teste, plataforma: 'meta', tipo: '', alvo_id: '', alvo: '', valor_antes: '', valor_novo: '',
    detalhe: '', modo: 'simulacao', resultado: 'simulado', ...a });

  // erro de qualquer leitura: avisa e não decide em cima de dado faltando
  const erros = Object.entries(E.erros || {});
  for (const [no, msg] of erros) add({ regra: 'meta_erro_api', acao: 'avisar', alvo: no,
    detalhe: `não consegui ler "${no}" na Meta: ${String(msg).replace(/(access_token|token)=[^&\s"']+/gi, '$1=[removido]').slice(0, 200)}` });
  if (erros.length) return out;

  const conta = E.conta || {};
  const campanhas = lista(E.campanhas), conjuntos = lista(E.conjuntos), anuncios = lista(E.anuncios);
  const campAtiva = new Set(campanhas.filter(c => c.effective_status === 'ACTIVE').map(c => c.id));
  const ativos = conjuntos.filter(c => c.effective_status === 'ACTIVE');

  // (1) conta fora do ar
  if (num(conta.account_status) !== 1)
    add({ regra: 'meta_conta_fora', acao: 'avisar', alvo: 'conta', detalhe: `a conta de anúncios não está ativa (status ${conta.account_status}${conta.disable_reason ? ', motivo ' + conta.disable_reason : ''}). Nada roda até resolver.` });

  // (2) verba da conta e continuidade (a conta mora em verbaDaConta, a mesma dos "números do dia")
  const { orc, B, ritmo, limite, verba, quem, dias, acaba } = verbaDaConta(E);
  // Sem nenhum conjunto ligado (a conta parada de propósito, decisão 116 do Jorge em 01/11/2026), a verba não acaba em nada:
  // sem aviso. Senão a média de 7 dias faria o guardião avisar todo dia, por uma semana, sem anúncio no ar.
  const temLigado = ativos.some(c => campanhas.some(k => k.id === c.campaign_id && k.effective_status === 'ACTIVE'));
  if (temLigado && verba !== null && ritmo > 0) {
    const antesDoPrazo = NO_AR_ATE && acaba < NO_AR_ATE;
    if (dias < DIAS_AVISO || antesDoPrazo) {
      let txt = `a verba da conta (${quem}) tem ${brl(verba)}: com ${brl(ritmo)}/dia ${B > 0 ? 'de orçamento ligado' : '(média de 7 dias)'} dura ${dias.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} dias e acaba por volta de ${dm(acaba)}.`;
      if (antesDoPrazo) {
        const falta = Math.ceil(((Math.round((new Date(NO_AR_ATE) - new Date(E.hoje)) / 864e5) + 1) * ritmo - verba) / 10) * 10;
        const pede = verba === limite ? `subir o limite em pelo menos ${brl(falta)} (e ter saldo para isso)` : `pôr Pix de pelo menos ${brl(falta)} além do imposto`;
        txt += ` A conta precisa ficar no ar até ${dm(NO_AR_ATE)}: ${pede}, ou baixar o gasto diário. Só o Jorge sobe o limite e põe Pix.`;
      } else txt += ` Só o Jorge ${verba === limite ? 'sobe o limite' : 'põe Pix (o Pix inclui imposto)'}.`;
      add({ regra: 'meta_verba_conta', acao: 'avisar', alvo: 'conta', valor_antes: verba.toFixed(2), detalhe: txt });
    }
  }

  // (3) gasto zero: conjunto ligado, de campanha ligada, que já devia rodar desde ontem 12h (criado e com início antes disso,
  // sem fim antes de ontem) e não teve nenhuma exibição ontem. Até 14/11/2026 só valia para criado antes de ontem (1 dia
  // inteiro de folga); na Nexo, conjuntos ficaram 2 dias sem exibição antes de alguém ver. Vai em mensagem própria.
  const impOntem = Object.fromEntries(lista(E.ontemConj).map(x => [x.adset_id, num(x.impressions)]));
  const corte = msDe(E.ontem + 'T12:00:00-0300'), comecoOntem = msDe(E.ontem + 'T00:00:00-0300');
  for (const c of ativos) {
    const ini = Math.max(msDe(c.created_time) || 0, msDe(c.start_time) || 0), fim = msDe(c.end_time);
    if (campAtiva.has(c.campaign_id) && ini < corte && !(fim <= comecoOntem) && !impOntem[c.id])
      add({ regra: 'meta_gasto_zero', tipo: 'conjunto', alvo_id: c.id, alvo: c.name, acao: 'avisar', detalhe: `o conjunto "${c.name}" está ligado e não teve nenhuma exibição ontem (formato do anúncio, saldo, limite, reprovação ou público).` });
  }

  // (4) frequência alta em 7 dias, só de conjunto que continua ligado (o pausado não pede criativo novo)
  const ligados = new Set(ativos.filter(c => campAtiva.has(c.campaign_id)).map(c => c.id));
  for (const x of lista(E.seteConj)) if (ligados.has(x.adset_id) && num(x.frequency) > FREQ_MAX)
    add({ regra: 'meta_frequencia', tipo: 'conjunto', alvo_id: x.adset_id, alvo: x.adset_name, acao: 'avisar', valor_antes: num(x.frequency).toFixed(1),
      detalhe: `"${x.adset_name}" mostrou o anúncio ${num(x.frequency).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} vezes para cada pessoa em 7 dias (${brl(x.spend)}): pede criativo novo ou pausa.` });

  // (5) anúncio reprovado ou com problema, em conjunto ligado
  const conjAtivo = new Set(ativos.map(c => c.id));
  for (const a of anuncios) if (['DISAPPROVED', 'WITH_ISSUES'].includes(a.effective_status) && conjAtivo.has(a.adset_id))
    add({ regra: 'meta_anuncio_problema', tipo: 'anuncio', alvo_id: a.id, alvo: a.name, acao: 'avisar',
      detalhe: `o anúncio "${a.name}" está ${a.effective_status === 'DISAPPROVED' ? 'reprovado' : 'com problema'} na Meta e não roda.` });

  // (6) alteração feita por quem não é da casa, ontem (cobrança e evento da própria Meta ficam de fora)
  const porPessoa = {};
  for (const h of lista(E.alteracoes)) if (!DA_CASA.has(h.actor_name)) (porPessoa[h.actor_name || '?'] ||= []).push(h.translated_event_type || h.event_type);
  for (const [p, ev] of Object.entries(porPessoa))
    add({ regra: 'meta_alteracao_terceiros', alvo: p, acao: 'avisar', detalhe: `${p} mexeu na conta ontem (${ev.length}): ${[...new Set(ev)].slice(0, 5).join(', ')}.` });

  // (7) conjunto de mensagem com R$ 40 em 3 dias sem nenhuma conversa: proposta de pausa
  const tres = Object.fromEntries(lista(E.tresConj).map(x => [x.adset_id, { gasto: num(x.spend), conv: acoesDe(x.actions)[CONV] || 0 }]));
  const ehMensagem = c => c.optimization_goal === 'CONVERSATIONS' || /WHATSAPP|MESSENGER|MESSAGING|INSTAGRAM_DIRECT/.test(String(c.destination_type || ''));
  for (const c of ativos) { const t = tres[c.id]; if (ehMensagem(c) && t && t.gasto >= LIM_SEM_CONVERSA && t.conv === 0)
    add({ regra: 'meta_sem_conversa_3_dias', tipo: 'conjunto', alvo_id: c.id, alvo: c.name, acao: 'pausar', valor_antes: t.gasto.toFixed(2),
      detalhe: `${brl(t.gasto)} em 3 dias sem nenhuma conversa iniciada.` }); }

  // (8) teto do mês: gasto até ontem + cada orçamento ligado × os dias do mês em que ele roda, de hoje (ou do início dele) até
  // o fim do mês (ou o fim dele). Até 14/11/2026 todo orçamento valia o mês inteiro; na Nexo, testes com data de fim e campanha
  // que só começa depois foram projetados no mês todo e o guardião cortou todos os orçamentos pela metade.
  if (TETO !== null && !Number.isNaN(TETO)) {
    const fimMes = E.hoje.slice(0, 8) + String(E.dias_mes).padStart(2, '0');
    const diasDe = o => {
      const ini = [E.hoje, diaSP(o.inicio)].filter(Boolean).sort().pop();
      const fim = [fimMes, diaSP(o.fim, true)].filter(Boolean).sort()[0];
      return fim < ini ? 0 : Math.round((Date.parse(fim) - Date.parse(ini)) / 864e5) + 1;
    };
    for (const o of orc) o.dias = diasDe(o);
    const resto = orc.reduce((s, o) => s + o.valor * o.dias, 0);
    // a conta para sozinha quando a verba (limite ou saldo) acaba: a projeção nunca passa do que ainda há para gastar
    const G = E.dia > 1 ? num(E.mes) : 0, proj = G + Math.min(resto, verba === null ? Infinity : Math.max(0, verba));
    if (G >= TETO) for (const o of orc)
      add({ regra: 'meta_teto', tipo: o.tipo, alvo_id: o.id, alvo: o.nome, acao: 'pausar', valor_antes: G.toFixed(2), detalhe: `o mês já gastou ${brl(G)} no Meta; o teto é ${brl(TETO)}.` });
    else if (resto > 0 && proj > TETO * 1.02) {
      const fator = Math.max(0, TETO - G) / resto;
      for (const o of orc) { if (!o.dias) continue; const novo = Math.max(PISO, Math.floor(o.valor * fator * 100) / 100); if (novo >= o.valor) continue;
        add({ regra: 'meta_teto', tipo: 'orcamento_' + o.tipo, alvo_id: o.id, alvo: o.nome, acao: 'orcamento', valor_antes: o.valor.toFixed(2), valor_novo: novo.toFixed(2),
          detalhe: `com os orçamentos ligados (${brl(B)}/dia, cada um só nos dias em que roda) o mês fecharia em ${brl(proj)}, acima do teto de ${brl(TETO)}: de ${brl(o.valor)} para ${brl(novo)}/dia.` }); }
    }
  }

  // (9) Régua de dezembro e troca pela verba (09/12/2026: decidida para a Nexo e levada à BMH, o Jorge: "pode colocar na BMH também").
  // Só pausa e liga ANÚNCIO, em modo real (BMH_config meta_regua_modo = simulacao desliga); nunca mexe em verba.
  for (const a of reguaMeta(E, { ativos, campAtiva, CONV })) add(a);

  // Trava de continuidade (Jorge, 20/10/2026): antes de `meta_no_ar_ate`, nenhuma proposta deixa a conta sem anúncio rodando.
  // Se as pausas propostas desligariam o último conjunto ligado, viram aviso.
  if (NO_AR_ATE && E.hoje <= NO_AR_ATE) {
    const pausas = out.filter(a => a.acao === 'pausar');
    const desliga = new Set();
    for (const a of pausas) {
      if (a.tipo === 'conjunto') desliga.add(a.alvo_id);
      if (a.tipo === 'campanha') ativos.filter(c => c.campaign_id === a.alvo_id).forEach(c => desliga.add(c.id));
    }
    const sobram = ativos.filter(c => campAtiva.has(c.campaign_id) && !desliga.has(c.id)).length;
    if (pausas.length && sobram === 0) for (const a of pausas) {
      a.acao = 'avisar'; a.resultado = 'nao_proposto';
      a.detalhe += ` Não proponho pausar: deixaria a conta sem anúncio antes de ${dm(NO_AR_ATE)} (regra do Jorge).`;
    }
  }

  // Desde 09/12/2026 (o Jorge: "pode ligar na BMH"): R$ 40 em 3 dias sem conversa e teto do mês também aplicam sozinhos, como na
  // Nexo, no mesmo interruptor da régua (meta_regua_modo = simulacao desliga tudo). O teto só corta verba, nunca sobe.
  const realBMH = cfg.meta_regua_modo !== 'simulacao' && !E.teste;
  for (const a of out) if (realBMH && ['meta_sem_conversa_3_dias', 'meta_teto'].includes(a.regra) && ['pausar', 'orcamento'].includes(a.acao)) { a.modo = 'real'; a.resultado = 'aplicado'; }

  // Mesmo aviso sobre o mesmo alvo só volta depois de 7 dias (só para frequência e anúncio com problema)
  const desde = maisDias(E.hoje, -7);
  const visto = new Set((E.registro || []).filter(r => r.plataforma === 'meta' && r.data >= desde && r.data < E.hoje).map(r => r.regra + '|' + r.alvo_id));
  return out.filter(a => !(REPETE_EM_7.has(a.regra) && visto.has(a.regra + '|' + a.alvo_id)));
}
// Régua de dezembro e troca pela verba (09/12/2026). As mesmas regras do guardião da Nexo (7Fd3ceQbmAz0Przl), com a média da BMH:
//   captação: ao passar de 1.000 exibições, conversa acima da média dos conjuntos de mensagem da BMH nos 30 dias E CTR "todos" abaixo de
//   1% → sai; conversa cara com CTR de 1% ou mais → segue. Remarketing (conjunto com público personalizado que não seja só semelhante):
//   conversa acima da média → sai, sem a exceção do CTR. Toda semana (500+ exibições nos 7 dias e nos 7 anteriores): CTR caiu 30% ou
//   mais, ou frequência acima de 2,5 → cansou. Distribuição (visita ao perfil): 1,5× a média do custo por visita, +30% na semana ou
//   frequência acima de 2,5.
//   Troca (decisões A e "pela verba"): "sai" liga a reserva "[fila]" do conjunto e pausa; sem reserva pausa mesmo sendo o único.
//   "Cansou": conjunto até R$ 20/dia troca direta; acima, troca suave (a reserva entra junto; com 1.000 exibições fica quem agendou mais,
//   empate pela conversa mais barata com CTR de 1% ou mais; se em 5 dias ela não chegar a 1.000, o antigo pausa 2 dias e volta).
//   Sem reserva no cansaço, o atual fica. Conjunto ativo sem anúncio no ar e com reserva: a reserva entra. Um anúncio por conjunto por dia.
function reguaMeta(E, ctx) {
  const cfg = E.cfg || {}, out = [];
  const num = v => Number(v) || 0;
  const lista = r => (r && Array.isArray(r.data)) ? r.data : [];
  const brl = v => 'R$ ' + num(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pct2 = v => (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%';
  const real = cfg.meta_regua_modo !== 'simulacao' && !E.teste;
  const acao = (a) => ({ hoje: E.hoje, teste: !!E.teste, plataforma: 'meta', tipo: 'anuncio', alvo_id: '', alvo: '', valor_antes: '', valor_novo: '', detalhe: '',
    ...a, modo: real && a.acao !== 'avisar' ? 'real' : 'simulacao', resultado: a.acao === 'avisar' ? 'aviso' : (real ? 'aplicado' : 'simulado') });
  const add = a => out.push(acao(a));
  const conv = x => num(((x.actions || []).find(a => a.action_type === ctx.CONV) || {}).value);
  const lead = x => num(((x.actions || []).find(a => a.action_type === 'onsite_conversion.lead') || {}).value);
  const visitas = x => num(x.instagram_profile_visits);
  const ads = lista(E.anuncios), conjs = lista(E.conjuntos);
  const ativosC = ctx.ativos.filter(c => ctx.campAtiva.has(c.campaign_id));
  const porId = l => Object.fromEntries(lista(l).map(x => [x.ad_id, x]));
  const V = porId(E.adVida), S7 = porId(E.ad7), S14 = porId(E.ad14);
  const c30 = lista(E.conj30);
  const ehMsg = c => c.optimization_goal === 'CONVERSATIONS' || /WHATSAPP|MESSAGING/.test(String(c.destination_type || ''));
  const l30m = c30.filter(x => /CONVERSATIONS|REPLIES/.test(x.optimization_goal || '')), cv30 = l30m.reduce((s, x) => s + conv(x), 0);
  const media = cv30 ? l30m.reduce((s, x) => s + num(x.spend), 0) / cv30 : null;
  const l30d = c30.filter(x => x.optimization_goal === 'VISIT_INSTAGRAM_PROFILE'), vi30 = l30d.reduce((s, x) => s + visitas(x), 0);
  const mediaV = vi30 ? l30d.reduce((s, x) => s + num(x.spend), 0) / vi30 : null;
  const tipoPub = Object.fromEntries(lista(E.publicos).map(p => [p.id, p.subtype || '']));
  const rmkt = new Set(conjs.filter(c => ((c.targeting || {}).custom_audiences || []).some(x => tipoPub[x.id] !== 'LOOKALIKE')).map(c => c.id));
  const msg = new Set(ativosC.filter(ehMsg).map(c => c.id)), dist = new Set(ativosC.filter(c => c.optimization_goal === 'VISIT_INSTAGRAM_PROFILE').map(c => c.id));
  const R = [];
  for (const a of ads.filter(x => x.effective_status === 'ACTIVE' && (msg.has(x.adset_id) || dist.has(x.adset_id)))) {
    const v = V[a.id] || {}, s7 = S7[a.id] || {}, s14 = S14[a.id] || {};
    const imp = num(v.impressions), imp7 = num(s7.impressions), ip = num(s14.impressions) - imp7, f7 = num(s7.frequency);
    const base = { alvo_id: a.id, alvo: a.name, acao: 'avisar' };
    if (msg.has(a.adset_id)) {
      if (media && imp >= 1000 && imp - imp7 < 1000) {
        const cv = conv(v), custo = cv ? num(v.spend) / cv : null, ctr = imp ? num(v.clicks) / imp : 0, caro = !cv || custo > media, ehR = rmkt.has(a.adset_id);
        if (caro && (ehR || ctr < 0.01)) R.push({ k: 'sai', a, ...base, regra: 'regua_1000', valor_antes: custo ? brl(custo) : 'sem conversa',
          detalhe: `"${a.name}" sai. Em ${imp} exibições, conversa a ${custo ? brl(custo) : 'nenhuma'} (média da BMH ${brl(media)}) e CTR ${pct2(ctr)}${ehR ? ' (remarketing: sem a exceção do CTR)' : ', abaixo de 1%'}` });
        else if (caro) add({ ...base, regra: 'regua_1000_segue', valor_antes: custo ? brl(custo) : 'sem conversa',
          detalhe: `"${a.name}" tem conversa cara (${custo ? brl(custo) : 'nenhuma'}, média ${brl(media)}), mas CTR ${pct2(ctr)} de 1% ou mais: segue` });
      }
      if (imp7 >= 500 && ip >= 500) { const c7 = num(s7.clicks) / imp7, cA = (num(s14.clicks) - num(s7.clicks)) / ip;
        if (cA > 0 && c7 < cA * 0.7) R.push({ k: 'troca', a, ...base, regra: 'regua_cansaco', valor_antes: pct2(cA), valor_novo: pct2(c7), detalhe: `"${a.name}" cansou. CTR caiu de ${pct2(cA)} para ${pct2(c7)} (mais de 30%) contra a semana anterior` }); }
      if (imp7 >= 500 && f7 > 2.5) R.push({ k: 'troca', a, ...base, regra: 'regua_frequencia', valor_antes: f7.toFixed(1), detalhe: `"${a.name}" cansou. Frequência ${f7.toFixed(1).replace('.', ',')} em 7 dias, acima de 2,5` });
    } else {
      const cpv = (g, x) => num(x) ? num(g) / num(x) : null;
      if (mediaV && imp >= 1000 && imp - imp7 < 1000) { const c = cpv(v.spend, v.instagram_profile_visits);
        if (c == null || c > 1.5 * mediaV) R.push({ k: 'sai', a, ...base, regra: 'regua_dist_1000', valor_antes: c ? brl(c) : 'sem visita', detalhe: `"${a.name}" sai. Em ${imp} exibições, visita ao perfil a ${c ? brl(c) : 'nenhuma'} (média ${brl(mediaV)})` }); }
      if (imp7 >= 500 && ip >= 500) { const c7 = cpv(s7.spend, s7.instagram_profile_visits), cA = cpv(num(s14.spend) - num(s7.spend), num(s14.instagram_profile_visits) - num(s7.instagram_profile_visits));
        if (c7 && cA && c7 > cA * 1.3) R.push({ k: 'troca', a, ...base, regra: 'regua_dist_custo', valor_antes: brl(cA), valor_novo: brl(c7), detalhe: `"${a.name}" cansou. Visita ao perfil subiu de ${brl(cA)} para ${brl(c7)}` }); }
      if (imp7 >= 500 && f7 > 2.5) R.push({ k: 'troca', a, ...base, regra: 'regua_dist_frequencia', valor_antes: f7.toFixed(1), detalhe: `"${a.name}" cansou. Frequência ${f7.toFixed(1).replace('.', ',')} em 7 dias, acima de 2,5` });
    }
  }
  // resolver por conjunto
  const reg = (E.registro || []).filter(r => r.plataforma === 'meta');
  const dias = d => Math.floor((Date.parse(E.hoje) - Date.parse(String(d).slice(0, 10))) / 864e5);
  const verbaDe = cid => num((conjs.find(c => c.id === cid) || {}).daily_budget) / 100;
  const filaDe = L => L.filter(x => x.status === 'PAUSED' && /\[fila\]/i.test(x.name || '')).sort((x, y) => x.name.localeCompare(y.name, 'pt-BR'));
  const emSuave = new Set();
  const fechadas = new Set(reg.filter(r => r.regra === 'troca_suave_fim').map(r => String(r.valor_antes)));
  for (const s of reg.filter(r => r.regra === 'troca_suave' && r.acao === 'ativar' && r.resultado === 'aplicado')) {
    const novoId = String(s.alvo_id), velhoId = String(s.valor_antes); if (fechadas.has(novoId)) continue;
    const novo = ads.find(x => x.id === novoId), velho = ads.find(x => x.id === velhoId); if (!novo || !velho) continue;
    emSuave.add(novo.adset_id);
    const vN = V[novoId] || {}, vV = S7[velhoId] || {}, impN = num(vN.impressions), impV = num(vV.impressions);
    if (impN >= 1000) { let ganha;
      if (dist.has(novo.adset_id)) { const cN = visitas(vN) ? num(vN.spend) / visitas(vN) : Infinity, cV = visitas(vV) ? num(vV.spend) / visitas(vV) : Infinity; ganha = cN <= cV; }
      else { const aN = lead(vN) / impN, aV = impV ? lead(vV) / impV : 0;
        if (aN !== aV) ganha = aN > aV;
        else { const ok = x => num(x.impressions) && num(x.clicks) / num(x.impressions) >= 0.01, cc = x => conv(x) ? num(x.spend) / conv(x) : Infinity; ganha = ok(vN) && (!ok(vV) || cc(vN) <= cc(vV)); } }
      const perde = ganha ? velho : novo, fica = ganha ? novo : velho;
      add({ regra: 'troca_suave_fim', acao: 'pausar', alvo_id: perde.id, alvo: perde.name, valor_antes: novoId, detalhe: `troca suave decidida (reserva com ${impN} exibições): fica "${fica.name}", sai "${perde.name}"` });
    } else { const trava = reg.find(r => r.regra === 'troca_suave_trava' && String(r.valor_antes) === novoId && r.resultado === 'aplicado');
      if (!trava && dias(s.data) >= 5 && velho.effective_status === 'ACTIVE') add({ regra: 'troca_suave_trava', acao: 'pausar', alvo_id: velho.id, alvo: velho.name, valor_antes: novoId, detalhe: `a reserva "${novo.name}" tem ${impN} exibições em ${dias(s.data)} dias: o antigo pausa 2 dias` });
      else if (trava && dias(trava.data) >= 2 && velho.status === 'PAUSED' && !reg.some(r => r.regra === 'troca_suave_volta' && String(r.valor_antes) === novoId))
        add({ regra: 'troca_suave_volta', acao: 'ativar', alvo_id: velho.id, alvo: velho.name, valor_antes: novoId, detalhe: `fim da pausa de 2 dias; a comparação segue (a reserva tem ${impN} exibições)` }); }
  }
  const porConj = {}; for (const r of R) (porConj[r.a.adset_id] ||= []).push(r);
  for (const [cid, L] of Object.entries(porConj)) {
    const doConj = ads.filter(x => x.adset_id === cid), ativos = doConj.filter(x => x.effective_status === 'ACTIVE'), fila = filaDe(doConj), verba = verbaDe(cid);
    L.sort((p, q) => (p.k === 'sai' ? 0 : 1) - (q.k === 'sai' ? 0 : 1)); const r = L[0], b = { regra: r.regra, valor_antes: r.valor_antes || '', valor_novo: r.valor_novo || '' };
    if (emSuave.has(cid)) { for (const o of L) add({ regra: o.regra, acao: 'avisar', alvo_id: o.a.id, alvo: o.a.name, detalhe: o.detalhe + '. Fica para depois da troca suave em andamento' }); continue; }
    if (r.k === 'sai') {
      if (fila.length) { add({ ...b, acao: 'ativar', alvo_id: fila[0].id, alvo: fila[0].name, detalhe: `reserva entra no lugar de "${r.a.name}". ${r.detalhe}` });
        add({ ...b, acao: 'pausar', alvo_id: r.a.id, alvo: r.a.name, detalhe: `${r.detalhe}. Trocado pela reserva "${fila[0].name}"` }); }
      else add({ ...b, acao: 'pausar', alvo_id: r.a.id, alvo: r.a.name, detalhe: r.detalhe + '. Pausado sem reserva' + (ativos.length > 1 ? `; os outros ${ativos.length - 1} anúncio(s) seguem` : '; era o único: o conjunto para até entrar uma reserva (a reserva de criativos pede a gravação)') });
    } else if (!fila.length) add({ ...b, regra: 'fila_vazia', acao: 'avisar', alvo_id: r.a.id, alvo: r.a.name, detalhe: r.detalhe + '. Fica no ar: não há reserva "[fila]" neste conjunto' });
    else if (verba <= 20) { add({ ...b, acao: 'ativar', alvo_id: fila[0].id, alvo: fila[0].name, detalhe: `reserva entra no lugar de "${r.a.name}" (conjunto de ${brl(verba)}/dia: troca direta). ${r.detalhe}` });
      add({ ...b, acao: 'pausar', alvo_id: r.a.id, alvo: r.a.name, detalhe: `${r.detalhe}. Trocado pela reserva "${fila[0].name}"` }); }
    else add({ ...b, regra: 'troca_suave', acao: 'ativar', alvo_id: fila[0].id, alvo: fila[0].name, valor_antes: r.a.id, detalhe: `troca suave (conjunto de ${brl(verba)}/dia): a reserva entra junto com "${r.a.name}"; em 1.000 exibições fica quem agendou mais. ${r.detalhe}` });
    for (const o of L.slice(1)) add({ regra: o.regra, acao: 'avisar', alvo_id: o.a.id, alvo: o.a.name, detalhe: o.detalhe + '. Fica para amanhã (um por conjunto por dia)' });
  }
  for (const c of ativosC) { if (porConj[c.id] || emSuave.has(c.id)) continue;
    const doConj = ads.filter(x => x.adset_id === c.id); if (!doConj.length || doConj.some(x => x.status === 'ACTIVE')) continue;
    const fila = filaDe(doConj); if (fila.length) add({ regra: 'reserva_entra', acao: 'ativar', alvo_id: fila[0].id, alvo: fila[0].name, detalhe: `o conjunto "${c.name}" estava sem anúncio no ar: a reserva entra` }); }
  return out;
}
// Verba da conta: o que sobra = menor entre o restante do limite de gastos e o saldo livre (conta pré-paga). Ritmo = soma
// dos orçamentos diários ligados (reage na hora a uma pausa ou corte; a média de 7 dias levaria uma semana e daria alarme
// falso); sem orçamento diário (verba total), a média de 7 dias. Usada pelo guardião e pelos "números do dia".
function verbaDaConta(E) {
  const num = v => Number(v) || 0;
  const lista = r => (r && Array.isArray(r.data)) ? r.data : [];
  const maisDias = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  // valor em texto da Meta ("R$211.10" ou "R$ 1.211,10"): o último separador é o decimal
  const valor = s => { const m = String(s || '').match(/R\$\s?([\d.,]+)/); if (!m) return null; const t = m[1]; const i = Math.max(t.lastIndexOf('.'), t.lastIndexOf(','));
    return i > -1 && t.length - i - 1 === 2 ? Number(t.slice(0, i).replace(/[.,]/g, '') + '.' + t.slice(i + 1)) : Number(t.replace(/[.,]/g, '')); };
  const conta = E.conta || {};
  const campanhas = lista(E.campanhas), conjuntos = lista(E.conjuntos);
  const campAtiva = new Set(campanhas.filter(c => c.effective_status === 'ACTIVE').map(c => c.id));
  const orc = [];
  for (const c of campanhas) if (c.effective_status === 'ACTIVE' && num(c.daily_budget)) orc.push({ tipo: 'campanha', id: c.id, nome: c.name, valor: num(c.daily_budget) / 100, inicio: c.start_time, fim: c.stop_time });
  for (const c of conjuntos) if (c.effective_status === 'ACTIVE' && campAtiva.has(c.campaign_id) && num(c.daily_budget)) orc.push({ tipo: 'conjunto', id: c.id, nome: c.name, valor: num(c.daily_budget) / 100, inicio: c.start_time, fim: c.end_time });
  const B = orc.reduce((s, o) => s + o.valor, 0);
  const ritmo = B > 0 ? B : lista(E.dias7).reduce((s, d) => s + num(d.spend), 0) / 7;
  const limite = conta.spend_cap && num(conta.spend_cap) > 0 ? (num(conta.spend_cap) - num(conta.amount_spent)) / 100 : null;
  const saldoBruto = conta.is_prepay_account ? valor((conta.funding_source_details || {}).display_string) : null;
  // O saldo disponível da Meta já desconta o gasto (com imposto). O "balance" (não cobrado) não se tira dele: em 05/11/2026 o
  // saldo livre calculado assim deu R$ 1,18 às 6h20 e a conta seguiu gastando; às 10h o balance caiu R$ 9,19 numa cobrança
  // sem mexer no saldo, que caiu só o gasto (R$ 2,41)
  const saldo = saldoBruto;
  const candidatos = [limite, saldo].filter(v => v !== null && !Number.isNaN(v));
  if (!candidatos.length) return { orc, B, ritmo, limite, saldo, verba: null, quem: '', dias: null, acaba: '' };
  const verba = Math.min(...candidatos);
  const dias = ritmo > 0 ? verba / ritmo : null;
  return { orc, B, ritmo, limite, saldo, verba, quem: verba === limite ? 'limite de gastos da conta' : 'saldo pré-pago',
    dias, acaba: dias === null ? '' : maisDias(E.hoje, Math.floor(dias)) };
}
// Monta a entrada E a partir das respostas cruas das leituras (bmh-meta-guardiao-leituras.json), igual no n8n e no teste.
// lidas: chave da leitura → resposta da Graph (ou { error } quando o nó falhou).
function montaEntrada(Q, cfg, lidas, registro, nomes) {
  const erros = {};
  for (const [k, r] of Object.entries(lidas)) if (!r || r.error) erros[(nomes && nomes[k]) || k] = r && r.error ? (r.error.message || JSON.stringify(r.error)) : 'sem resposta';
  const mes = lidas.mes && Array.isArray(lidas.mes.data) && lidas.mes.data[0] ? lidas.mes.data[0].spend : 0;
  return { ...Q, cfg, ...lidas, mes, registro: registro || [], erros };
}
// Leitura quebrada não pode sair como "sucesso" (21/10/2026: a credencial do n8n falhou nas 10 leituras e a execução saiu
// verde, porque o erro vira aviso). Metade ou mais das leituras com erro: devolve o motivo, e o nó seguinte ao Telegram faz o
// fluxo terminar em erro (passa pelo "BMH · Alerta de falha" e fica na BMH_falhas). Menos que isso: só o aviso.
function falhaDeLeitura(acoes, total) {
  const erros = acoes.filter(a => a.regra === 'meta_erro_api');
  if (!total || erros.length < total / 2) return '';
  return `guardião Meta: ${erros.length} de ${total} leituras da Meta falharam (credencial "BMH · Meta Instagram (token)"?). Primeira: ` +
    String(erros[0].detalhe).slice(0, 250);
}
// Telegram (robô BMH alertas), sem botões: nesta versão nada se aplica, nem pelo toque. Conjunto sem exibição vai numa
// mensagem própria, antes das outras (14/11/2026: no meio do resumo, passava sem ninguém ver); o resto, numa mensagem só.
function montaMensagem(Q, acoes) {
  if (!acoes.length) return [];
  const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const selo = Q.teste ? '🧪 TESTE: nada foi gravado\n' : '';
  // Limpeza antes do Telegram (21/10/2026, depois da 1ª execução recusada): tira caractere de controle e emoji partido,
  // esconde token que venha num erro da Meta, nunca manda vazio e corta em linha inteira antes de 3.500 caracteres.
  const limpa = t => {
    t = t.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
      .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')
      .replace(/(access_token|token)=[^&\s"']+/gi, '$1=[removido]').trim();
    if (t.length > 3500) t = t.slice(0, t.lastIndexOf('\n', 3500) > 0 ? t.lastIndexOf('\n', 3500) : 3500) + '\n(...)';
    return { texto: t || 'Guardião Meta BMH: mensagem vazia (ver a execução no n8n).' };
  };
  const msgs = [];
  const zero = acoes.filter(a => a.regra === 'meta_gasto_zero'), resto = acoes.filter(a => a.regra !== 'meta_gasto_zero');
  if (zero.length) msgs.push(limpa(selo + '🚨 BMH Meta · sem exibição ontem (' + dm(Q.hoje) + ')\n\n' + zero.map(a => '• ' + a.detalhe).join('\n') +
    '\n\nConferir a conta hoje: conjunto parado não traz paciente.'));
  if (resto.length) {
    const avisos = resto.filter(a => a.acao === 'avisar'), propostas = resto.filter(a => a.acao !== 'avisar');
    const feitas = propostas.filter(a => a.modo === 'real'), sim = propostas.filter(a => a.modo !== 'real');
    let t = selo + '🛡️ Guardião Meta BMH · ' + dm(Q.hoje) + '\n';
    if (avisos.length) t += '\n' + avisos.map(a => '• ' + a.detalhe).join('\n') + '\n';
    if (feitas.length) t += '\nFeito hoje pela régua (anúncio pausado ou ligado):\n' + feitas.map(a => '• ' + (a.acao === 'pausar' ? 'pausado' : 'ligado') + ` "${a.alvo}": ` + a.detalhe).join('\n') + '\n';
    if (sim.length) t += '\nO que eu proporia (nada foi mudado):\n' + sim.map(a => '• ' + (a.acao === 'pausar' ? `pausar "${a.alvo}": ` : a.acao === 'ativar' ? `ligar "${a.alvo}": ` : `orçamento de "${a.alvo}": `) + a.detalhe).join('\n') + '\n';
    msgs.push(limpa(t));
  }
  return msgs;
}
// FIM-DA-FUNCAO (o montador corta daqui para baixo ao embutir no n8n)
if (typeof module !== 'undefined') module.exports = { decideMeta, montaEntrada, montaMensagem, falhaDeLeitura, verbaDaConta };
