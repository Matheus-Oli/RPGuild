import type { ClasseFu } from './tipos'

export const rogue: ClasseFu = {
  id: 'rogue',
  nome: 'Rogue',
  pagina: 212,
  frase: 'Rápido, esperto e disposto a jogar sujo para conseguir o que quer.',
  beneficios: { ip: 2 },
  skills: [
    {
      id: 'high-speed',
      nome: 'High Speed',
      maximo: 3,
      resumo:
        'No começo do conflito, antes da primeira rodada, gasta 10 MP para fazer um ataque livre, ou Hinder, ou Objective, com +SL nos Checks dessa opção.',
    },
    {
      id: 'dodge',
      nome: 'Dodge',
      maximo: 3,
      resumo: 'Sem escudo nem armadura marcial equipados, +SL na Defense.',
    },
    {
      id: 'cheap-shot',
      nome: 'Cheap Shot',
      maximo: 5,
      resumo:
        'Ao acertar um ataque de alvo único numa criatura com algum status, causa SL + o número de status dela de dano a mais.',
    },
    {
      id: 'soul-steal',
      nome: 'Soul Steal',
      maximo: 5,
      resumo:
        'No conflito, com uma ação, Check de DEX + WLP (+SL) contra a Magic Defense de um inimigo: se for Soldier, recupera SL IP; se for Elite ou Champion, ganha o tesouro da alma dele (um item de até nível × 30 zenit, ou × 50 se for Villain). Uma vez por criatura.',
    },
    {
      id: 'see-you-later',
      nome: 'See You Later',
      maximo: 1,
      resumo:
        'Com uma ação e 1 Fabula Point, some da cena e reaparece quando quiser numa outra cena em que haja outro PJ.',
    },
  ],
}
