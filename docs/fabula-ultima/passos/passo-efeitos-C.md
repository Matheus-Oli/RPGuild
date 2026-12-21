# Fabula Ultima: efeitos automáticos, passo C (alvo do conflito ligado a uma ficha)

Feito em 21/12/2026, na branch `feature/fabula-ultima` (PR 54), por cima do passo B (`fc9e74b`).

## O que entrou

- **API:**
  - O alvo do conflito ganhou `characterId` (opcional) no `PUT campaigns/{id}/tray/targets` e na resposta.
  - O servidor recusa uma ficha que não seja da campanha, com o erro "Ficha do alvo".
  - Os alvos continuam no JSONB da campanha, então não há migração. Alvos antigos leem `characterId` nulo.
- **Painel de alvos do mestre:**
  - Há uma escolha nova, "Ficha do alvo", com as fichas da campanha (NPC ou Jogador).
  - Ao escolher, o nome, a Defesa e a Defesa Mágica vêm da ficha, calculados pelo motor. O mestre ainda pode mudar os números antes de adicionar.
  - O alvo ligado mostra "ficha: nome".
- Os números ficam congelados no alvo. Se a ficha mudar (equipamento, condição), o mestre tira o alvo e põe de novo.

## Para que serve

O passo D usa a ligação para mandar PV, PM e condições para a ficha do alvo. O passo E usa a mesma ligação para os efeitos que duram.

## Conferência

- Front: `tsc -b`, `eslint`, `prettier` e `vite build` sem erro.
- API: `dotnet build` sem erro e 497 testes de unidade passando.
- Os testes de integração ficam para o fim do passo E.
- Nenhuma tela foi aberta no navegador.
