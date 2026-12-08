// Monta os dados do painel da BMH no MESMO FORMATO do painel da Nexo (nó "Monta os dados" do fluxo bKst8atLrI4rB2DM), lendo
// as tabelas BMH_* gravadas às 6h10. Origens = cliques no WhatsApp do site (a recepção usa o WhatsApp no celular; não há
// agendou/atendido por canal). Sem nome, telefone ou dado de paciente. Cópia local: integracoes/painel/n8n/monta-os-dados.js
const P = $('Qual período').first().json;
const linhas = n => $(n).all().map(i => i.json).filter(r => r && r.chave);
const cfg = Object.fromEntries(linhas('Config').map(r => [r.chave, r.valor]));
const ads = linhas('Anúncios (tabela)'), parc = linhas('Parcela (tabela)'), site = linhas('Site · cliques (tabela)'), org = linhas('Orgânico (tabela)'), hor = linhas('Horas (tabela)'), igut = linhas('iGut (tabela)');
const entre = (d, a, b) => d >= a && d <= b, num = v => Number(v) || 0;
// ---------- anúncios ----------
const adRow = r => ({ p: 'google', d: r.dia, camp: r.campanha, grupo: r.grupo, ad_id: 'g' + r.ad_id, ad: r.grupo + ' · anúncio …' + String(r.ad_id).slice(-4), link: '',
  gasto: num(r.gasto), impr: num(r.impressoes), cliques: num(r.cliques), contatos: num(r.contatos), ligacoes: num(r.ligacoes), atend_plat: 0, plat_ag: 0, plat_cp: 0 });
// Meta (03/11/2026): uma linha por anúncio e dia; contato = conversa iniciada. O teto do mês segue só o do Google (o da Meta não foi decidido)
let metaAds = []; try { metaAds = linhas('Meta (tabela)').filter(r => r.tipo === 'anuncio'); } catch (e) {}
// Extras do Meta (08/12/2026, Jorge, planilha da mentoria): conexão (2ª mensagem da pessoa), visitas ao perfil do Instagram e a
// otimização do conjunto (o tipo da campanha), da BMH_meta_extra_dia pela mesma chave dia|ad_id
const metaX = {}; try { for (const r of linhas('Meta extras (tabela)')) metaX[r.chave] = r; } catch (e) {}
const metaRow = r => { const x = metaX[r.chave] || {}; return { p: 'meta', d: r.dia, camp: r.campanha, grupo: r.conjunto, ad_id: 'm' + r.ad_id, ad: r.anuncio, link: '',
  gasto: num(r.gasto), impr: num(r.impressoes), cliques: num(r.cliques_link), contatos: num(r.conversas), conv2: num(x.conversas_2a), perfil: num(x.visitas_perfil), otim: x.otimizacao || '', ligacoes: 0, atend_plat: 0, plat_ag: 0, plat_cp: 0 }; };
const doPeriodo = (a, b) => [...ads.filter(r => entre(r.dia, a, b)).map(adRow), ...metaAds.filter(r => entre(r.dia, a, b)).map(metaRow)];
const anuncios = doPeriodo(P.inicio, P.fim), anuncios_ant = doPeriodo(P.ant.inicio, P.ant.fim);
const ultimaGravacao = ads.map(r => r.atualizado_em || '').sort().pop() || '';
const mesGasto = ads.filter(r => entre(r.dia, P.mes_inicio, P.fim)).reduce((s, r) => s + num(r.gasto), 0);
// parcela do período: ponderada pelas buscas possíveis de cada dia (impressões ÷ parcela)
const pAgg = {};
for (const r of parc) { if (!entre(r.dia, P.inicio, P.fim)) continue; const s = num(r.parcela); if (!s) continue; const i = num(r.impressoes), el = i / s, a = (pAgg[r.campanha] ||= { impr: 0, el: 0, lo: 0, lp: 0 });
  a.impr += i; a.el += el; a.lo += el * num(r.perdida_orcamento); a.lp += el * num(r.perdida_posicao); }
const google_parcela = Object.entries(pAgg).map(([camp, a]) => ({ p: 'google', camp, parcela: a.impr / a.el, perdida_orcamento: a.lo / a.el, perdida_posicao: a.lp / a.el, impr: a.impr }));
// ---------- origens: um item por clique no WhatsApp do site ----------
const CANAL = { 'Organic Search': 'Google · busca orgânica', 'Organic Social': 'Instagram', 'AI Assistant': 'Buscas por IA e Bing' };
const PAGO = c => /Paid|Cross-network/.test(c);
const origens = [], origens_ant = [], rotas = { atual: 0, anterior: 0 };
for (const r of site) {
  const alvo = entre(r.dia, P.inicio, P.fim) ? 'atual' : entre(r.dia, P.ant.inicio, P.ant.fim) ? 'anterior' : null; if (!alvo) continue;
  if (r.tipo === 'rota') { rotas[alvo] += num(r.cliques); continue; }
  const camp = PAGO(r.canal) ? (r.campanha_ads && r.campanha_ads !== '(not set)' ? r.campanha_ads : 'Google Ads (campanha a confirmar)') : (CANAL[r.canal] || 'Site · direto e outros');
  const o = PAGO(r.canal) ? { p: 'google', camp, grupo: '', ad_id: '', ad: 'a confirmar' } : { p: 'organico', camp, grupo: '', ad_id: 'o' + camp, ad: camp };
  const l = alvo === 'atual' ? origens : origens_ant;
  for (let i = 0; i < num(r.cliques); i++) l.push({ ...o, d: r.dia, fonte: r.fonte, meio: r.meio, camp_utm: '', pag: r.pagina, clique: 1, conv: 1, prov: 0, ag: 0, cf: 0, cp: 0 });
}
// ---------- orgânico ----------
const orgLinhas = (ini, fi, ori) => { const m = {}; const k = (d, cn) => (m[d + '|' + cn] ||= { p: 'organico', d, camp: cn, grupo: '', ad_id: 'o' + cn, ad: cn, link: '', gasto: 0, impr: 0, cliques: 0, contatos: 0, ligacoes: 0, atend_plat: 0, plat_ag: 0, plat_cp: 0 });
  for (const r of org) { if (!entre(r.dia, ini, fi) || r.fonte !== 'google_busca') continue; if (r.metrica === 'impressoes') k(r.dia, 'Google · busca orgânica').impr += num(r.valor); if (r.metrica === 'cliques') k(r.dia, 'Google · busca orgânica').cliques += num(r.valor); }
  for (const o of ori) if (o.p === 'organico' && o.conv) k(o.d, o.camp).contatos += 1;
  return Object.values(m); };
const tot = (ini, fi) => { const t = {}; for (const r of org) { if (!entre(r.dia, ini, fi)) continue; const kk = r.fonte + '.' + r.metrica; t[kk] = (t[kk] || 0) + num(r.valor); } return t; };
const visitas = t => Object.entries(t).filter(([k]) => /^site_.*\.sessoes$/.test(k)).reduce((s, [, v]) => s + v, 0);
const TA = tot(P.inicio, P.fim), TB = tot(P.ant.inicio, P.ant.fim);
// Perfil do Google chega com uns 3 dias de atraso: "dados até" e a comparação com os mesmos dias antes (como na Nexo)
const pg = org.filter(r => r.fonte === 'perfil_google').map(r => r.dia).sort(), pgAte = pg[pg.length - 1] || '';
const organico_tot = { atual: TA, anterior: TB, ate_fonte: pgAte ? { perfil_google: pgAte } : {}, seguidores: null, medido_desde: org.map(r => r.dia).sort()[0] || '', perfil_desde: pg[0] || '' };
if (pgAte && pgAte < P.fim) { const n = Math.round((Date.parse(pgAte) - Date.parse(P.inicio)) / 864e5); const fimAnt = new Date(Date.parse(P.ant.inicio) + n * 864e5).toISOString().slice(0, 10);
  const tb = tot(P.ant.inicio, fimAnt); for (const k of Object.keys(TB)) if (/^perfil_google/.test(k)) TB[k] = tb[k] || 0; }
// ---------- horas, contatos sem anúncio por dia, iGut ----------
const grade = Array.from({ length: 7 }, () => Array(24).fill(0)); let totalH = 0;
for (const r of hor) { if (!entre(r.dia, P.inicio, P.fim)) continue; const ds = num(r.dia_semana) - 1, h = num(r.hora); if (ds < 0 || ds > 6 || h < 0 || h > 23) continue; grade[ds][h] += num(r.cliques); totalH += num(r.cliques); }
const porDiaOrg = {}; for (const o of origens) if (o.p === 'organico') porDiaOrg[o.d] = (porDiaOrg[o.d] || 0) + 1;
const igutEntre = (a, b) => igut.length ? igut.filter(r => entre(r.dia, a, b)).reduce((s, r) => s + num(r.atendimentos), 0) : null;
const produzidoEntre = (a, b) => igut.length ? igut.filter(r => entre(r.dia, a, b)).reduce((s, r) => s + num(r.valor), 0) : null;
const teto = num(cfg['teto_mes_' + P.mes_inicio.slice(0, 7)] || cfg.teto_mes);   // exceção por mês (ex.: teto_mes_2026-10)
// guardião: os 3 últimos dias do período (até hoje, quando o período termina ontem), como na Nexo
const gFim = P.fim >= P.ontem ? P.hoje : P.fim, desde3 = DateTime.fromISO(gFim).minus({ days: 2 }).toISODate();
const avisos = [];
if (ultimaGravacao && ultimaGravacao.slice(0, 10) < P.hoje && P.fim >= P.ontem) avisos.push('Os números foram gravados pela última vez em ' + ultimaGravacao.slice(8, 10) + '/' + ultimaGravacao.slice(5, 7) + ': a gravação das 6h10 não rodou hoje. Ontem pode estar incompleto.');
// ---------- avaliações do período (19/11/2026, pedido do Jorge: "senti falta dos agendamentos das consultas") ----------
// BMH_operacao_dia, gravada toda noite pela diretoria: avaliações marcadas para o dia e as realizadas, por unidade (até ontem)
let operacao = []; try { operacao = linhas('Operação (tabela)'); } catch (e) {}
const avalEntre = (a, b) => { const r = { ag: 0, feitas: 0, unidades: {} }; for (const x of operacao) { if (!entre(x.dia, a, b)) continue; const u = (r.unidades[x.unidade] ||= { ag: 0, feitas: 0 });
  r.ag += num(x.avaliacoes_agendadas); r.feitas += num(x.avaliacoes_feitas); u.ag += num(x.avaliacoes_agendadas); u.feitas += num(x.avaliacoes_feitas); } return r; };
const avaliacoes = operacao.length ? { atual: avalEntre(P.inicio, P.fim), anterior: avalEntre(P.ant.inicio, P.ant.fim), ate: operacao.map((x) => x.dia).sort().pop() } : null;
// ---------- funil comercial (19/11/2026; base trocada no mesmo dia: Jorge, "é para vermos quantos leads estão chegando no
// funil principal e não clientes em tratamento", como na Nexo) ----------
// Base = cada lead que CHEGA no funil Triagem e conversão do Kommo desde a conexão do WhatsApp (17/11/2026, 18h20): os leads
// criados na triagem (aceitos) e os da entrada não triada. Paciente em tratamento que escreve cai no lead dele no funil da
// unidade e não conta; os importados (histórico) ficam de fora pela data. A origem vem da conversa daquele telefone
// (BMH_origem_conversas: gclid do site = Google Ads; código do anúncio = Meta; frase pronta = site, Instagram, Perfil, QR do
// cirurgião; nada = sem origem marcada). As etapas vêm de BMH_conversoes pelo telefone em código, até 60 dias depois da chegada:
// avaliação agendada (passagem do Kommo), avaliou e iniciou tratamento (iGut). Sem nome, telefone ou dado de paciente na saída.
/*__SHA256__*/
const FUNIL_DESDE = '2026-11-17', CHEGADA_DESDE = Date.parse('2026-11-17T18:20:00-03:00') / 1000, CORTE_AG = Date.parse('2026-11-17T19:15:00-03:00');
let conversas = [], eventos = [];
try { conversas = linhas('Conversas (tabela)'); } catch (e) {}
try { eventos = linhas('Conversões (tabela)'); } catch (e) {}
const corpoK = (j) => { if (j && j._embedded) return j; try { return j && typeof j.data === 'string' && j.data ? JSON.parse(j.data) : {}; } catch (e) { return {}; } };
const pegaK = (no, campo) => { const r = []; try { for (const i of $(no).all()) r.push(...(corpoK(i.json)._embedded?.[campo] || [])); } catch (e) {} return r; };
const diaSP = (iso) => { const t = DateTime.fromISO(String(iso || '')); return t.isValid ? t.setZone('America/Sao_Paulo').toISODate() : ''; };
const diaTs = (ts) => DateTime.fromSeconds(Number(ts)).setZone('America/Sao_Paulo');
// telefone do contato no Kommo → códigos com e sem o 9 (o WhatsApp às vezes entrega o número sem o 9)
const hashesDe = (v) => { let d = String(v || '').replace(/\D/g, ''); if (d.startsWith('55') && d.length >= 12) d = d.slice(2); if (d.length < 10 || d.length > 11) return [];
  const c9 = d.length === 10 ? d.slice(0, 2) + '9' + d.slice(2) : d, s9 = c9.slice(0, 2) + c9.slice(3); return [sha256('55' + c9), sha256('55' + s9)]; };
const telDe = {}; for (const c of pegaK('Kommo · contatos', 'contacts')) telDe[c.id] = (c.custom_fields_values || []).filter((f) => f.field_code === 'PHONE').flatMap((f) => (f.values || []).flatMap((v) => hashesDe(v.value)));
const vistos = new Set(), chegadas = [];
const somaChegada = (leadId, ts, contato) => { if (!leadId || vistos.has(leadId) || !(ts >= CHEGADA_DESDE)) return; vistos.add(leadId); const t = diaTs(ts); chegadas.push({ d0: t.toISODate(), t, hashes: telDe[contato] || [] }); };
for (const l of pegaK('Kommo · leads da triagem', 'leads')) somaChegada(l.id, l.created_at, l._embedded?.contacts?.[0]?.id);
for (const u of pegaK('Kommo · não triados', 'unsorted')) somaChegada(u._embedded?.leads?.[0]?.id || u.uid, u.created_at, u._embedded?.contacts?.[0]?.id);
const convDe = {}; for (const c of conversas) if (c.telefone_hash) convDe[c.telefone_hash] = c;
const canalDe = (c) => { if (!c) return ['sem', 'Sem origem marcada']; const o = String(c.origem || ''); if (c.gclid || /an[uú]ncio google/i.test(o)) return ['google', 'Google Ads']; if (/meta/i.test(o) || c.ctwa_clid) return ['meta', 'Meta Ads'];
  if (!o) return ['sem', 'Sem origem marcada']; if (/cirurgi/i.test(o)) return ['organico', 'Indicação de cirurgião (QR)']; if (o === 'site') return ['organico', 'Site, sem anúncio']; return ['organico', o]; };
for (const x of chegadas) { const c = x.hashes.map((h) => convDe[h]).find(Boolean); x.canal = canalDe(c); }
const evDe = {};
for (const e of eventos) { if (!['agendou', 'avaliou', 'iniciou'].includes(e.evento)) continue; if (e.evento === 'agendou' && !(Date.parse(e.criado_em) > CORTE_AG)) continue;
  for (const h of new Set([e.telefone_hash, e.telefone_hash_sem9].filter(Boolean))) (evDe[h] ||= []).push(e); }
const evDaChegada = (x) => { const lim = DateTime.fromISO(x.d0).plus({ days: 60 }).toISODate(), r = []; for (const h of x.hashes) for (const e of evDe[h] || []) if (e.dia >= x.d0 && e.dia <= lim && !r.includes(e)) r.push(e); return r; };
const ETAPAS = [['ag', 'agendou'], ['av', 'avaliou'], ['ini', 'iniciou']];
const funilDe = (a, b) => { const can = {}, uni = {}, tot = { conversas: 0, ag: 0, av: 0, ini: 0 };
  for (const x of chegadas) { if (!entre(x.d0, a, b)) continue; const [p, nome] = x.canal, ev = evDaChegada(x);
    const L = (can[nome] ||= { p, canal: nome, conversas: 0, ag: 0, av: 0, ini: 0 }); L.conversas++; tot.conversas++;
    for (const [k, nomeEv] of ETAPAS) { const e = ev.find((y) => y.evento === nomeEv); if (!e) continue; L[k]++; tot[k]++; const u = e.unidade || 'sem unidade'; (uni[u] ||= { unidade: u, ag: 0, av: 0, ini: 0 })[k]++; } }
  const medidos = [...anuncios, ...anuncios_ant].filter((r) => r.d >= FUNIL_DESDE && entre(r.d, a, b));
  const gasto = { google: medidos.filter((r) => r.p === 'google').reduce((s, r) => s + r.gasto, 0), meta: medidos.filter((r) => r.p === 'meta').reduce((s, r) => s + r.gasto, 0) };
  return { canais: Object.values(can).sort((x, y) => y.conversas - x.conversas), unidades: Object.values(uni), tot, gasto }; };
// "Todas as origens" e "Dia a dia" no formato da Nexo: pessoas que procuraram = leads que chegaram; de onde vieram os
// agendamentos = canal da última chegada até 60 dias antes da avaliação marcada (sem chegada = sem origem marcada)
const PLAT = (x) => x.canal[0];
const chegPorHash = {}; for (const x of chegadas) for (const h of x.hashes) (chegPorHash[h] ||= []).push(x);
const origemDoEvento = (e) => { let m = null; for (const h of [e.telefone_hash, e.telefone_hash_sem9]) for (const x of chegPorHash[h] || []) if (x.d0 <= e.dia && DateTime.fromISO(x.d0).plus({ days: 60 }).toISODate() >= e.dia && (!m || x.d0 > m.d0)) m = x; return m ? PLAT(m) : 'sem'; };
const eventosDe = (tipo, a, b) => { const v = new Set(), r = []; for (const e of eventos) { if (e.evento !== tipo || !entre(e.dia, a, b) || e.dia < FUNIL_DESDE) continue;
  if (tipo === 'agendou' && !(Date.parse(e.criado_em) > CORTE_AG)) continue; const k = e.paciente_id + '|' + e.dia; if (v.has(k)) continue; v.add(k); r.push(e); } return r; };
const geralDe = (a, b) => { const z = () => ({ google: 0, meta: 0, organico: 0, sem: 0 }), ag = z(), cp = z(); for (const e of eventosDe('agendou', a, b)) ag[origemDoEvento(e)]++; for (const e of eventosDe('iniciou', a, b)) cp[origemDoEvento(e)]++; return { agendou: ag, compareceu: cp }; };
const kommoDe = (a, b) => { const dias = {}; let entraram = 0; for (const x of chegadas) { if (!entre(x.d0, a, b)) continue; entraram++; (dias[x.d0] ||= { d: x.d0, entraram: 0, agendados: 0 }).entraram++; }
  const ag = eventosDe('agendou', a, b); for (const e of ag) (dias[e.dia] ||= { d: e.dia, entraram: 0, agendados: 0 }).agendados++;
  return { dias: Object.values(dias).sort((x, y) => x.d.localeCompare(y.d)), entraram, agendados: ag.length, pessoas: { pessoas: entraram, novas: entraram, agendaram: new Set(ag.map((e) => e.paciente_id)).size } }; };
const comFunil = chegadas.length > 0 || conversas.length > 0;
const gradeConversas = (a, b) => { const g = Array.from({ length: 7 }, () => Array(24).fill(0)); let t = 0; for (const x of chegadas) { if (!entre(x.d0, a, b)) continue; g[x.t.weekday - 1][x.t.hour]++; t++; } return { grade: g, total: t }; };
const funil = comFunil ? { desde: FUNIL_DESDE, atual: { ...funilDe(P.inicio, P.fim), horas: gradeConversas(P.inicio, P.fim) }, anterior: { ...funilDe(P.ant.inicio, P.ant.fim) }, inicio_medido: P.inicio < FUNIL_DESDE } : null;
// ---------- tratamentos (01/12/2026, pedido do Jorge: "iniciou vai ser fez a primeira sessão, aí fez até 5 sessões, fez mais
// que 10 sessões... para saber quantas sessões cada paciente está fazendo, mais no global") ----------
// Tratamento = sessões do mesmo paciente na mesma unidade sem pausa maior que 10 dias (a regra do NPS), pela tabela de
// pacientes do iGut (BMH_financeiro_paciente, que bate com os atendimentos do iGut). Tipo: convênio se alguma sessão foi pelo
// convênio (quem faz a 1ª particular enquanto o plano autoriza conta como convênio); particular se todas foram particulares;
// "outro" = cortesia, voucher ou sem convênio. Por mês de início, últimos 6 meses fechados e o atual. Só contagens na saída.
const tipoPag = (c) => { const n = String(c || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); return !n.trim() || /cortesia|voucher/.test(n) ? 'outro' : /particular/.test(n) ? 'particular' : 'convenio'; };
let pacs = []; try { pacs = linhas('Pacientes (tabela)'); } catch (e) {}
const tratamentos = (() => { if (!pacs.length) return null;
  const hojeT = DateTime.fromISO(P.hoje), mesIni = hojeT.minus({ months: 6 }).startOf('month').toISODate().slice(0, 7), mesMin = hojeT.minus({ months: 8 }).toISODate().slice(0, 7);
  const dias = {}; for (const r of pacs) { if (!r.mes || r.mes < mesMin || !r.paciente_id) continue; const k = r.paciente_id + '|' + r.unidade, t = tipoPag(r.convenio);
    for (const d of String(r.dias || '').split(',').map(Number).filter(Boolean)) { const dd = r.mes + '-' + String(d).padStart(2, '0'); ((dias[k] ||= {})[dd] ||= new Set()).add(t); } }
  const seqs = []; for (const m of Object.values(dias)) { let cur = null; for (const d of Object.keys(m).sort()) {
    if (cur && DateTime.fromISO(d).diff(DateTime.fromISO(cur.fim), 'days').days <= 10) { cur.fim = d; cur.n++; m[d].forEach((t) => cur.t.add(t)); }
    else { cur = { ini: d, fim: d, n: 1, t: new Set(m[d]) }; seqs.push(cur); } } }
  const ultimo = Object.values(dias).flatMap((m) => Object.keys(m)).sort().pop() || P.hoje;
  const meses = {}; for (const s of seqs) { const mes = s.ini.slice(0, 7); if (mes < mesIni) continue; const tipo = s.t.has('convenio') ? 'convenio' : s.t.has('particular') ? 'particular' : 'outro';
    for (const k of [tipo, 'total']) { const o = ((meses[mes] ||= {})[k] ||= { n: 0, c5: 0, c10: 0, sessoes: 0, andamento: 0 }); o.n++; o.sessoes += s.n; if (s.n >= 5) o.c5++; if (s.n >= 10) o.c10++;
      if (DateTime.fromISO(ultimo).diff(DateTime.fromISO(s.fim), 'days').days <= 10) o.andamento++; } }
  return { meses: Object.entries(meses).sort((a, b) => b[0].localeCompare(a[0])).map(([mes, v]) => ({ mes, ...v })), ate: ultimo }; })();
// avaliação → 1ª sessão no período (desde 20/10/2026, quando os eventos do iGut começaram), pelo convênio da avaliação
const avaliacaoInicio = (() => { const av = eventos.filter((e) => e.evento === 'avaliou' && entre(e.dia, P.inicio, P.fim)).sort((a, b) => a.dia.localeCompare(b.dia)); if (!av.length) return null;
  const ini = {}; for (const e of eventos) if (e.evento === 'iniciou') (ini[e.paciente_id] ||= []).push(e.dia);
  const vistos = new Set(), r = {}; for (const e of av) { if (vistos.has(e.paciente_id)) continue; vistos.add(e.paciente_id); const t = e.pagamento === 'particular' ? 'particular' : e.pagamento === 'convênio' ? 'convenio' : 'outro';
    const lim = DateTime.fromISO(e.dia).plus({ days: 60 }).toISODate(), d = (ini[e.paciente_id] || []).filter((x) => x >= e.dia && x <= lim).sort()[0];
    for (const k of [t, 'total']) { const o = (r[k] ||= { av: 0, ini: 0, mesmo: 0, ate3: 0, depois: 0 }); o.av++; if (!d) continue; o.ini++; const g = DateTime.fromISO(d).diff(DateTime.fromISO(e.dia), 'days').days; if (g === 0) o.mesmo++; else if (g <= 3) o.ate3++; else o.depois++; } }
  return { ...r, desde: '2026-10-20' }; })();
// Públicos do Meta (08/12/2026, Jorge: "no painel"): lidos na hora (nós "Meta · públicos" e "Meta · conjuntos ativos"), com tamanho,
// situação e onde cada um está em uso (incluído ou excluído nos conjuntos ligados desta conta). Só nomes e contagens do Meta.
let publicos = null; try {
  const pa = $('Meta · públicos').first().json || {}, cj = $('Meta · conjuntos ativos').first().json || {};
  if (Array.isArray(pa.data)) {
    const uso = {};
    for (const a of (cj.data || [])) { const cn = (a.campaign && a.campaign.name) || ''; if (typeof doConta === 'function' && !doConta(cn)) continue;
      for (const [k, l] of [['inclui', a.targeting && a.targeting.custom_audiences], ['exclui', a.targeting && a.targeting.excluded_custom_audiences]])
        for (const c of (l || [])) (uso[c.id] ||= []).push({ k, camp: cn, conj: a.name || '', verba: Number(a.daily_budget || 0) / 100 }); }
    publicos = pa.data.map(p => ({ nome: p.name || '', tipo: p.subtype || '', min: Number(p.approximate_count_lower_bound), max: Number(p.approximate_count_upper_bound),
      dias: p.retention_days, ok: !!(p.delivery_status && p.delivery_status.code === 200), situacao: (p.delivery_status && p.delivery_status.description) || '', uso: uso[p.id] || [] }));
  } } catch (e) { publicos = null; }
return [{ json: {
  ok: true, gerado_em: $now.toISO(), inicio: P.inicio, fim: P.fim, conta: { id: 'bmh', nome: 'BMH · Brasília Medicina Hiperbárica' }, contas: [{ id: 'bmh', nome: 'BMH · Brasília Medicina Hiperbárica' }],
  anuncios, anuncios_ant, origens, origens_ant, atendidos_total: igutEntre(P.inicio, P.fim), atendidos_total_ant: igutEntre(P.ant.inicio, P.ant.fim), produzido_total: produzidoEntre(P.inicio, P.fim), produzido_total_ant: produzidoEntre(P.ant.inicio, P.ant.fim), geral: comFunil ? { atual: geralDe(P.inicio, P.fim), anterior: geralDe(P.ant.inicio, P.ant.fim) } : null,
  cobertura: { origem: '2023-12-01', organico: organico_tot.medido_desde, ...(comFunil ? { pessoas: FUNIL_DESDE, agendou: FUNIL_DESDE } : {}) },
  kommo: comFunil ? kommoDe(P.inicio, P.fim) : { dias: Object.entries(porDiaOrg).map(([d, n]) => ({ d, entraram: n, agendados: 0 })), entraram: 0, agendados: 0 }, kommo_ant: comFunil ? kommoDe(P.ant.inicio, P.ant.fim) : null,
  kommo_pessoas_ant: comFunil ? kommoDe(P.ant.inicio, P.ant.fim).pessoas : null,
  medicao: '', medido_desde: '2099-01-01', receita_desde: null, carimbo: null, sem_medicao: null, anterior: P.ant, ticket_medio: null,
  mes: { inicio: P.mes_inicio, gasto: mesGasto, teto, dia: P.mes_dia, dias: P.mes_dias, fim: P.fim, hoje: P.fim >= P.ontem, projecao: mesGasto / P.mes_dia * P.mes_dias, plataformas: [] },
  guardiao: { modo: cfg.guardiao_modo_teto === 'real' || cfg.guardiao_modo_pausa === 'real' ? 'real' : 'simulacao', acoes: linhas('Guardião (tabela)').filter(r => r.data >= desde3 && r.data <= gFim).sort((a, b) => b.data.localeCompare(a.data))
    .map(r => ({ data: r.data, regra: r.regra, plataforma: r.plataforma, alvo: r.alvo, acao: r.acao, valor_antes: r.valor_antes, valor_novo: r.valor_novo, modo: r.modo, resultado: r.resultado, detalhe: r.detalhe })) }, horas: comFunil ? gradeConversas(P.inicio, P.fim) : { grade, total: totalH }, organico: orgLinhas(P.inicio, P.fim, origens), organico_ant: orgLinhas(P.ant.inicio, P.ant.fim, origens_ant), organico_tot,
  meta_alcance: [], publicos, google_parcela, avisos, anuncios_atualizado: ultimaGravacao,
  funil, avaliacoes, tratamentos, avaliacao_inicio: avaliacaoInicio, bmh: true, mede_agendamento: cfg.mede_agendamento === 'sim', mede_atendimento: cfg.mede_atendimento === 'sim',
  site: { visitas: visitas(TA), visitas_ant: visitas(TB), rotas: rotas.atual, rotas_ant: rotas.anterior },
  avisos_fontes: [
    'Botões por caso e por lugar (evento clique_whatsapp) medidos desde 08/10/2026; o painel conta o clique do Analytics, que tem histórico.',
    'Telefone pelo site medido desde 08/10/2026; antes, só as ligações feitas pelo anúncio.',
    'Teto: média do investimento mensal dos últimos 12 meses (out/2025 a set/2026, R$ 3.641), arredondada para R$ ' + teto.toLocaleString('pt-BR') + '.',
    'Atendidos e receita entram com o iGut. Meta Ads desde 01/10/2026 (antes disso a Meta aparece zerada; contato do Meta = conversa iniciada); Instagram orgânico ainda não. O teto do mês é só o do Google. Perfil do Google pela API do Perfil da Empresa desde 14/10/2026 (aprovação do Google), com o histórico que ela guarda.',
    'Números gravados todo dia às 6h10 (BMH · Painel · grava o dia); a página só lê.',
  ],
} }];
