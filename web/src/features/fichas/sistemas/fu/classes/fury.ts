import type { ClasseFu } from './tipos'

export const fury: ClasseFu = {
  id: 'fury',
  nome: 'Fury',
  pagina: 200,
  frase: 'Não sabe parar: arrisca tudo e luta com uma paixão difícil de conter.',
  beneficios: { hp: 5, martial: ['melee', 'armor'] },
  skills: [
    {
      id: 'adrenaline',
      nome: 'Adrenaline',
      maximo: 5,
      resumo: 'Em Crisis, causa SL × 2 de dano a mais, por qualquer meio.',
    },
    {
      id: 'indomitable-spirit',
      nome: 'Indomitable Spirit',
      maximo: 4,
      resumo:
        'Ao gastar Fabula Points, escolhe também: recuperar SL × 5 HP, ou SL × 5 MP, ou se livrar de um status.',
    },
    {
      id: 'frenzy',
      nome: 'Frenzy',
      maximo: 1,
      resumo:
        'Nos Accuracy Checks com Dagger, Brawling, Flail e Thrown, dois dados iguais (qualquer número) já são Critical Success, se não for Fumble.',
    },
    {
      id: 'provoke',
      nome: 'Provoke',
      maximo: 5,
      resumo:
        'Com uma ação e 5 MP, Opposed Check de MIG + WLP (+SL) contra uma criatura que você vê: se vencer, ela fica Enraged e precisa mirar você em ataques e feitiços enquanto durar.',
    },
    {
      id: 'withstand',
      nome: 'Withstand',
      maximo: 5,
      resumo:
        'Ao fazer Guard sem cobrir ninguém, recupera SL × a força do seu maior Bond em HP, e MIG ou WLP sobe um tamanho de dado até o fim do seu próximo turno (até d12).',
    },
  ],
}
