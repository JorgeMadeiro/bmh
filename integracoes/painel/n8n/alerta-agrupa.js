// Agrupa falhas repetidas (09/12/2026, o Jorge: "pode fazer"; proposta do Gerente BMH depois de 55 avisos do mesmo defeito em 24 h,
// o Kommo com "Payment required"). Mesmo fluxo, mesma etapa e mesmo erro (números trocados por #) dentro de 6 h viram um aviso só:
// a 1ª falha avisa na hora; as seguintes só contam; a cada 6 h, se continuar, um resumo com quantas vezes e desde quando. Erro
// diferente avisa na hora. O "voltou" sai do gatilho de 30 min (alerta-voltou.js). Estado na memória do fluxo (staticData),
// nunca dado de paciente: só fluxo, etapa e a mensagem já mascarada pelo "Monta o alerta". A linha em BMH_falhas continua sempre.
const a = $('Monta o alerta').first().json;
const st = $getWorkflowStaticData('global'); st.abertas = st.abertas || {};
const agora = Date.now(), H6 = 6 * 3600e3;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hora = (ms) => DateTime.fromMillis(ms).setZone('America/Sao_Paulo').toFormat('dd/LL HH:mm');
const chave = [a.fluxo_id || a.fluxo, a.etapa, String(a.erro).replace(/\d+/g, '#').slice(0, 120)].join('|');
let g = st.abertas[chave];
if (g && agora - g.ultima > H6) g = null;   // parou mais de 6 h e voltou a falhar: conta de novo
let enviar = false, texto = a.texto;
if (!g) {
  g = { fluxo: a.fluxo, etapa: a.etapa, erro: a.erro, desde: agora, ultima: agora, n: 1, aviso_em: agora };
  enviar = true;
  texto += '\n\nSe repetir, junto num resumo a cada 6 h e aviso quando voltar.';
} else {
  g.n++; g.ultima = agora;
  if (agora - g.aviso_em >= H6) {
    enviar = true; g.aviso_em = agora;
    texto = '⚠️ Continua falhando (BMH)\n\nFluxo: ' + esc(g.fluxo) + '\nEtapa: ' + esc(g.etapa) + '\nErro: ' + esc(g.erro) +
      '\n' + g.n + ' vezes desde ' + hora(g.desde) + ' (última: ' + hora(agora) + ')';
  }
}
st.abertas[chave] = g;
for (const [k, v] of Object.entries(st.abertas)) if (agora - v.ultima > 48 * 3600e3) delete st.abertas[k];
return [{ json: { ...a, chave, enviar, texto, vezes: g.n } }];
