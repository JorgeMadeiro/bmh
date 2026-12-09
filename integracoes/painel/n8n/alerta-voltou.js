// A cada 30 min: falha agrupada (2 vezes ou mais) que parou de acontecer vira um aviso de "voltou" (09/12/2026).
// Sem API do n8n aqui, "parou" = sem nova falha há mais de 2,5 vezes o intervalo entre as falhas (no mínimo 1 h).
const st = $getWorkflowStaticData('global'); st.abertas = st.abertas || {};
const agora = Date.now(), out = [];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hora = (ms) => DateTime.fromMillis(ms).setZone('America/Sao_Paulo').toFormat('dd/LL HH:mm');
for (const [k, g] of Object.entries(st.abertas)) {
  if (g.n < 2) { if (agora - g.ultima > 6 * 3600e3) delete st.abertas[k]; continue; }
  const passo = Math.max(30 * 60e3, (g.ultima - g.desde) / (g.n - 1));
  if (agora - g.ultima > Math.max(3600e3, 2.5 * passo)) {
    out.push({ json: { texto: '✅ Parece que voltou (BMH)\n\nFluxo: ' + esc(g.fluxo) + '\nEtapa: ' + esc(g.etapa) + '\nErro: ' + esc(g.erro) +
      '\nFalhou ' + g.n + ' vezes, de ' + hora(g.desde) + ' a ' + hora(g.ultima) + '; nenhuma falha nova desde então.' } });
    delete st.abertas[k];
  }
}
return out;
