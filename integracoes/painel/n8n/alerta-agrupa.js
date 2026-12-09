// Agrupa falhas repetidas (09/12/2026, o Jorge: "pode fazer"; proposta do Gerente BMH depois de 55 avisos do mesmo defeito em 24 h,
// o Kommo com "Payment required"). Mesmo fluxo, mesma etapa e mesmo erro (números trocados por #) sem intervalo de mais de 6 h
// formam um grupo: a 1ª falha avisa na hora; as seguintes só contam; a cada 6 h, se continuar, um resumo com quantas vezes e desde
// quando. Erro diferente avisa na hora. O "voltou" sai do gatilho de 30 min (alerta-voltou.js).
// A conta vem da própria BMH_falhas (lida antes de gravar esta): a memória do fluxo (staticData) não serve aqui, porque cada
// execução do alerta começa com a cópia de quando o fluxo foi ligado (testado em 09/12: a 2ª falha apagou a 1ª).
const a = $('Monta o alerta').first().json;
const ZONA = { zone: 'America/Sao_Paulo' };
const ms = (q) => DateTime.fromFormat(String(q || ''), 'yyyy-LL-dd HH:mm:ss', ZONA).toMillis();
const norm = (e) => String(e || '').replace(/\d+/g, '#').slice(0, 120);
const chaveDe = (r) => [r.fluxo_id || r.fluxo, r.etapa, norm(r.erro)].join('|');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hora = (t) => DateTime.fromMillis(t).setZone('America/Sao_Paulo').toFormat('dd/LL HH:mm');
const H6 = 6 * 3600e3, agora = ms(a.quando), chave = chaveDe(a);
const tempos = $('Falhas da BMH (tabela)').all().map(i => i.json).filter(r => r.quando && chaveDe(r) === chave)
  .map(r => ms(r.quando)).filter(t => t && t < agora && agora - t < 7 * 24 * 3600e3).sort((x, y) => x - y);
tempos.push(agora);
// refaz a regra na ordem: grupo novo depois de 6 h sem falha; aviso na 1ª e a cada 6 h desde o último aviso
let desde = 0, aviso = 0, n = 0, enviar = false;
for (let i = 0; i < tempos.length; i++) {
  const t = tempos[i];
  if (i === 0 || t - tempos[i - 1] > H6) { desde = t; aviso = t; n = 1; enviar = true; }
  else { n++; enviar = t - aviso >= H6; if (enviar) aviso = t; }
}
let texto = a.texto;
if (n === 1) texto += '\n\nSe repetir, junto num resumo a cada 6 h e aviso quando voltar.';
else if (enviar) texto = '⚠️ Continua falhando (BMH)\n\nFluxo: ' + esc(a.fluxo) + '\nEtapa: ' + esc(a.etapa) + '\nErro: ' + esc(a.erro) +
  '\n' + n + ' vezes desde ' + hora(desde) + ' (última: ' + hora(agora) + ')';
return [{ json: { ...a, chave, enviar, texto, vezes: n } }];
