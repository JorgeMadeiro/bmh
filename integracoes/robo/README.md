# Robô de atendimento da BMH (assistente virtual)

Montado em 13/12/2026, depois do "aprovado, pode montar o robô" do Jorge. Roteiro aprovado:
`marketing/atendimento/robo-bmh-roteiro-comercial-v3.md`; desenho: `marketing/atendimento/robo-bmh-desenho.md`.

## Arquivos

- `montar-robo.js`: cria ou atualiza os 7 fluxos, as 4 tabelas e o webhook do Kommo. Rodar da raiz da pasta:
  `node --env-file=.env integracoes/robo/montar-robo.js --ativar`. Guarda cópia de cada fluxo em `dados/n8n-copias/`
  antes de alterar e mantém os caminhos dos webhooks.
- `roteiro-prompt.md`: o roteiro que a IA segue (regras, caminho da conversa, objeções).
- `base.json`: textos aprovados (valores, unidades, estacionamento) e os convênios por unidade. Valor em reais só sai daqui.
- `ids.json`: ids dos fluxos e tabelas e caminhos dos webhooks, gerado pelo construtor. Fica só no Mac (fora do git).

## Portão (tabela BMH_config)

| chave | valores | o que faz |
|---|---|---|
| `robo_modo` | desligado, liberados, ensaio, real | liberados = só os contatos de `robo_liberados`; real = todo mundo |
| `robo_liberados` | ids de contato do Kommo | começa só com o do Jorge (9046068) |
| `robo_envio` | nota, whatsapp | nota = a resposta vira nota no lead, nada vai para o WhatsApp |

Trocar sem abrir a tabela: fluxo `BMH · Robô · muda o modo` (o caminho do webhook está no `ids.json`), com
`?chave=<chave>&valor=<valor>`. Duas chaves a mais, para um lead só:

- `?chave=solta&valor=<id do lead>`: tira a pausa de 12 h (o robô volta a responder naquele lead).
- `?chave=zera&valor=<id do lead>`: tira a pausa e recomeça a conversa (o robô esquece o histórico; serve para teste).

Pelo WhatsApp, quem está em `robo_liberados` pode mandar **/limpar**: o robô apaga a memória daquela conversa, tira a
pausa e responde "🧹 Memória do robô apagada" (igual à Nexa). Para os outros contatos o /limpar é uma mensagem comum.

## Quando o robô fica calado

- 12 h depois de passar para a recepção (etiqueta "Robô passou", e "Urgente robô" quando é urgente).
- 12 h depois que alguém da equipe escreve no lead (mensagem de saída que não é dele).

## Testes de 13/12/2026 (modo liberados, envio nota)

Preço, cirurgia com pedido de 10 sessões, Bradesco (só Asa Sul), horários (avaliação 40 a 50 min antes de uma
sessão livre), agendamento de ensaio (nota com os dados, nada no iGut), pergunta clínica com sinal de infecção (passou
para a recepção, urgente, calou 12 h), três mensagens seguidas (uma resposta só), ferida em diabético (seguiu o
roteiro), "vou pensar", mensagem da equipe (calou 12 h) e /limpar (com e sem pausa). Depois disso o envio passou
para whatsapp, só para o contato do Jorge. Cada um conferido pela nota no lead 4152970 e pelas tabelas
`BMH_robo_log`, `BMH_robo_conversa` e `BMH_robo_estado`.
