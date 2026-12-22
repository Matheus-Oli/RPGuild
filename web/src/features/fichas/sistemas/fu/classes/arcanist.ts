import type { ClasseFu } from './tipos'

export const arcanist: ClasseFu = {
  id: 'arcanist',
  nome: 'Arcanista',
  pagina: 178,
  frase: 'Projeta parte da alma para fora e se funde aos Arcanos, entidades míticas.',
  beneficios: { mp: 5 },
  skills: [
    {
      id: 'arcane-circle',
      nome: 'Círculo Arcano',
      maximo: 4,
      resumo:
        'No seu turno, depois de dispensar de propósito um Arcano que não foi invocado nesse turno, com uma arma arcana equipada, lança um feitiço sem gastar ação, com custo total até NP × 5 PM (pagando o PM).',
    },
    {
      id: 'arcane-regeneration',
      nome: 'Regeneração Arcana',
      maximo: 2,
      resumo: 'Ao invocar um Arcano, recupera NP × 5 PV.',
    },
    {
      id: 'bind-and-summon',
      nome: 'Vincular e Invocar',
      maximo: 1,
      resumo:
        'Vincula Arcanos à alma e, com uma ação e 40 PM, invoca um já vinculado e recebe os benefícios de fusão até dispensá-lo. Pega na criação: começa com um Arcano da lista; os outros vêm da história.',
    },
    {
      id: 'emergency-arcanum',
      nome: 'Arcano Emergencial',
      maximo: 6,
      resumo: 'Em crise, invocar um Arcano custa NP × 5 PM a menos.',
    },
    {
      id: 'ritual-arcanism',
      nome: 'Arcanismo Ritualista',
      maximo: 1,
      resumo:
        'Faz rituais de arcanismo, desde que o efeito caiba nos domínios de um Arcano vinculado. O teste de Magia usa VON + VON.',
    },
  ],
}
