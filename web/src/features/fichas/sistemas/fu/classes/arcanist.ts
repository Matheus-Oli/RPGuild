import type { ClasseFu } from './tipos'

export const arcanist: ClasseFu = {
  id: 'arcanist',
  nome: 'Arcanist',
  pagina: 178,
  frase: 'Projeta parte da alma para fora e se funde aos Arcanos, entidades míticas.',
  beneficios: { mp: 5 },
  skills: [
    {
      id: 'arcane-circle',
      nome: 'Arcane Circle',
      maximo: 4,
      resumo:
        'No seu turno, depois de dispensar de propósito um Arcano que não foi invocado nesse turno, com uma arma Arcane equipada, lança um feitiço sem gastar ação, com custo total até SL × 5 MP (pagando o MP).',
    },
    {
      id: 'arcane-regeneration',
      nome: 'Arcane Regeneration',
      maximo: 2,
      resumo: 'Ao invocar um Arcano, recupera SL × 5 HP.',
    },
    {
      id: 'bind-and-summon',
      nome: 'Bind and Summon',
      maximo: 1,
      resumo:
        'Vincula Arcanos à alma e, com uma ação e 40 MP, invoca um já vinculado e recebe os benefícios de fusão até dispensá-lo. Pega na criação: começa com um Arcano da lista; os outros vêm da história.',
    },
    {
      id: 'emergency-arcanum',
      nome: 'Emergency Arcanum',
      maximo: 6,
      resumo: 'Em Crisis, invocar um Arcano custa SL × 5 MP a menos.',
    },
    {
      id: 'ritual-arcanism',
      nome: 'Ritual Arcanism',
      maximo: 1,
      resumo:
        'Faz Rituals de Arcanism, desde que o efeito caiba nos domínios de um Arcano vinculado. O Magic Check usa WLP + WLP.',
    },
  ],
}
