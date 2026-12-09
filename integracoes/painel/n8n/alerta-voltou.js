// A cada 30 min (aos 13 e 43): grupo de falhas (2 ou mais seguidas, como no alerta-agrupa.js) que parou de acontecer vira um aviso
// de "voltou" (09/12/2026). Sem API do n8n aqui, "parou" = sem nova falha há mais de 2,5 vezes o intervalo entre as falhas (no
// mínimo 1 h). Sem memória: o aviso sai na rodada em que o silêncio passa desse limite (janela de 30 min), uma vez só.
const ZONA = { zone: 'America/Sao_Paulo' };
const ms = (q) => DateTime.fromFormat(String(q || ''), 'yyyy-LL-dd HH:mm:ss', ZONA).toMillis();
const norm = (e) => String(e || '').replace(/\d+/g, '#').slice(0, 120);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hora = (t) => DateTime.fromMillis(t).setZone('America/Sao_Paulo').toFormat('dd/LL HH:mm');
const agora = $now.toMillis(), H6 = 6 * 3600e3, JANELA = 30 * 60e3;
const grupos = {};
for (const r of $input.all().map(i => i.json)) {
  const t = ms(r.quando); if (!t || agora - t > 3 * 24 * 3600e3) continue;
  const k = [r.fluxo_id || r.fluxo, r.etapa, norm(r.erro)].join('|');
  (grupos[k] ||= { fluxo: r.fluxo, etapa: r.etapa, erro: r.erro, t: [] }).t.push(t);
}
const out = [];
for (const g of Object.values(grupos)) {
  const t = g.t.sort((x, y) => x - y);
  let ini = 0; for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > H6) ini = i;   // só o último grupo
  const ult = t.slice(ini), n = ult.length; if (n < 2) continue;
  const passo = Math.max(30 * 60e3, (ult[n - 1] - ult[0]) / (n - 1)), lim = Math.max(3600e3, 2.5 * passo), quieto = agora - ult[n - 1];
  if (quieto > lim && quieto <= lim + JANELA)
    out.push({ json: { texto: '✅ Parece que voltou (BMH)\n\nFluxo: ' + esc(g.fluxo) + '\nEtapa: ' + esc(g.etapa) + '\nErro: ' + esc(g.erro) +
      '\nFalhou ' + n + ' vezes, de ' + hora(ult[0]) + ' a ' + hora(ult[n - 1]) + '; nenhuma falha nova desde então.' } });
}
return out;
