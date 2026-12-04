#!/usr/bin/env node
/**
 * Degraus do Google da BMH em dezembro (o Jorge: "pode aplicar os degraus", 04/12/2026). Proposta: usar o teto de R$ 3.600
 * subindo as duas campanhas mais baratas por contato, no máximo 20% por dia; a [LEADS] fica em R$ 84,85.
 *   [TRAFEGO][PESQUISA] - BMH (orçamento 13193047346): 6,78 -> 8,14 (04/12) -> 9,77 (05/12) -> 11,72 (06/12) -> 14,06 (07/12)
 *   [PESQUISA] Concorrentes   (orçamento 15932319066): 8,47 -> 10,16 (04/12) -> 12,20 (05/12)
 * Uso: node --env-file=.env scripts/google-ads-degraus-dezembro-0412.js <degrau 1 a 4> [--gravar]
 * Sem --gravar só mostra. Recusa se o valor atual não for o do degrau anterior (alguém mexeu) ou se a subida passar de 20%.
 * Volta atrás: scripts/google-ads-orcamento.js 13193047346 6.78 e 15932319066 8.47.
 */
const { gaql } = require('./google-ads-ler.js');
const { execFileSync } = require('child_process');
const path = require('path');
const ORC = { trafego: '13193047346', concorrentes: '15932319066' };
const DEGRAUS = { trafego: [6.78, 8.14, 9.77, 11.72, 14.06], concorrentes: [8.47, 10.16, 12.20] };
const degrau = Number(process.argv[2]), gravar = process.argv.includes('--gravar');
(async () => {
  if (!(degrau >= 1 && degrau <= 4)) throw new Error('uso: <degrau 1 a 4> [--gravar]');
  for (const [nome, id] of Object.entries(ORC)) {
    const lista = DEGRAUS[nome]; if (degrau >= lista.length) { console.log(`${nome}: sem degrau ${degrau} (já no valor final ${lista[lista.length - 1]})`); continue; }
    const r = await gaql(`SELECT campaign_budget.amount_micros, campaign_budget.explicitly_shared FROM campaign_budget WHERE campaign_budget.id = ${id}`);
    const atual = Number(r[0].campaignBudget.amountMicros) / 1e6, antes = lista[degrau - 1], novo = lista[degrau];
    if (r[0].campaignBudget.explicitlyShared) throw new Error(`${nome}: orçamento compartilhado, não mexo`);
    if (Math.abs(atual - antes) > 0.01) throw new Error(`${nome}: valor atual R$ ${atual}, esperado R$ ${antes} (alguém mexeu?); não gravo`);
    if (novo > Math.round(antes * 1.2 * 100) / 100 + 0.01) throw new Error(`${nome}: ${antes} -> ${novo} passa de 20%`);
    console.log(`${nome}: R$ ${atual} -> R$ ${novo}${gravar ? '' : ' (só mostrando; use --gravar)'}`);
    if (gravar) console.log(execFileSync('node', [path.join(__dirname, 'google-ads-orcamento.js'), id, String(novo)], { encoding: 'utf8', env: process.env }).trim());
  }
})().catch((e) => { console.error('ERRO', e.message); process.exit(1); });
