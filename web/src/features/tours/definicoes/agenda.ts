import { acharAlvo, esperar } from '../dom'
import type { Tour } from '../tipos'

/** No celular a legenda fica num "Legenda" recolhido: abre para mostrar as mesas e as respostas. */
async function abrirALegenda() {
  const legenda = acharAlvo('agenda-legenda')
  if (!(legenda instanceof HTMLDetailsElement) || legenda.open) return
  legenda.open = true
  await esperar(80)
}

/** Tour da Agenda. "Marcar sessão" só existe para quem é mestre de alguma campanha (senão é pulado). */
export const tourDaAgenda: Tour = {
  id: 'schedule',
  version: 1,
  steps: [
    {
      alvo: 'agenda-mes',
      titulo: 'Calendário do mês',
      texto:
        'Cada sessão aparece no dia, com a cor da campanha. Clique nela para ver os detalhes e responder.',
    },
    {
      alvo: 'agenda-marcar',
      titulo: 'Marcar sessão',
      texto: 'Escolha a campanha, o dia e a hora. Todos da mesa recebem o convite.',
    },
    {
      alvo: 'agenda-mesas',
      titulo: 'Suas mesas',
      texto: 'Cada campanha tem uma cor, que se repete nas sessões do calendário.',
      preparar: abrirALegenda,
    },
    {
      alvo: 'agenda-resp',
      titulo: 'Sua resposta',
      texto:
        'Os ícones mostram se você vai, talvez vá, ainda não respondeu ou tem conflito com outra sessão.',
      preparar: abrirALegenda,
    },
  ],
}
