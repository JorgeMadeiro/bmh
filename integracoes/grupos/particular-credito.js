// Particular pago pelo crédito do paciente (Jorge, 08/12/2026). O iGut às vezes deixa a sessão sem a marca de pago mesmo
// com a cobrança quitada: sessão de pacote pago no dia da compra, ou item de sessão recriado depois da baixa (achado em 9
// pacientes, cerca de 1% dos particulares, conferidos um a um no A Receber do iGut). Por paciente, nos meses lidos: o que ele
// pagou (cobranças do particular com pago = S, pelo maior entre o pago e o valor, porque a cobrança parcelada traz só a 1ª
// parcela no pago) menos as sessões já marcadas = crédito. O crédito cobre as sessões sem marca, da mais antiga para a mais
// nova, só sessão inteira. Sem crédito (cobrança sem baixa, sessão sem cobrança), continua a receber.
// Colado pelo montar.js no lugar de __CREDITO__ em financeiro-monta.js, financeiro-detalhe.js e financeiro-paciente.js.
const chaveCred = (x) => String(x.paciente_id || '') + '|' + String(x.id || '') + '|' + String(x.agendamento_id || '');
const PAGO_CRED = (() => {
  const s = new Set(), P = {};
  try {
    for (const it of $('BI do mês').all()) {
      const L = it?.json?.data?.Produzido; if (!Array.isArray(L)) continue;
      for (const x of L) {
        if (!/particular/i.test(String(x.convenio || '')) || !x.paciente_id) continue;
        const p = (P[x.paciente_id] ||= { cred: 0, abertas: [] }), v = Number(x.totalproduzido) || 0;
        if (x.e_fatura_sessao) { if (x.pago === 'S') p.cred += Math.max(Number(x.totalpago) || 0, v); }
        else if (x.pago === 'S') p.cred -= v;
        else if (v > 0 && String(x.data || '') >= '__PART_DESDE__') p.abertas.push(x);
      }
    }
    for (const p of Object.values(P)) {
      let c = p.cred;
      for (const x of p.abertas.sort((a, b) => String(a.data).localeCompare(String(b.data)))) {
        const v = Number(x.totalproduzido) || 0; if (c >= v - 0.01) { c -= v; s.add(chaveCred(x)); }
      }
    }
  } catch (e) {}
  return s;
})();
const pagoPart = (x) => x.pago === 'S' || PAGO_CRED.has(chaveCred(x));
