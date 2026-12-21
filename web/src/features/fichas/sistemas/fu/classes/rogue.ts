import type { ClasseFu } from './tipos'

export const rogue: ClasseFu = {
  id: 'rogue',
  nome: 'Ladino',
  pagina: 212,
  frase: 'Rápido, esperto e disposto a jogar sujo para conseguir o que quer.',
  beneficios: { ip: 2 },
  skills: [
    {
      id: 'high-speed',
      nome: 'Alta Velocidade',
      maximo: 3,
      resumo:
        'No começo do conflito, antes da primeira rodada, gasta 10 PM para fazer um ataque livre, ou Impedimento, ou Objetivo, com +NP nos testes dessa opção.',
    },
    {
      id: 'dodge',
      nome: 'Esquiva',
      maximo: 3,
      resumo: 'Sem escudo nem armadura marcial equipados, +NP na Defesa.',
    },
    {
      id: 'cheap-shot',
      nome: 'Golpe Baixo',
      maximo: 5,
      resumo:
        'Ao acertar um ataque de alvo único numa criatura com alguma condição, causa NP + o número de condições dela de dano a mais.',
    },
    {
      id: 'soul-steal',
      nome: 'Roubo de Alma',
      maximo: 5,
      resumo:
        'No conflito, com uma ação, teste de DES + VON (+NP) contra a Defesa Mágica de um inimigo: se for soldado, recupera NP PI; se for elite ou campeão, ganha o tesouro da alma dele (um item de até nível × 30 zênites, ou × 50 se for vilão). Uma vez por criatura.',
    },
    {
      id: 'see-you-later',
      nome: 'Vejo Você Mais Tarde',
      maximo: 1,
      resumo:
        'Com uma ação e 1 Ponto de Fabula, some da cena e reaparece quando quiser numa outra cena em que haja outro PJ.',
    },
  ],
}
