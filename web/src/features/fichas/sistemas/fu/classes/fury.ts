import type { ClasseFu } from './tipos'

export const fury: ClasseFu = {
  id: 'fury',
  nome: 'Furioso',
  pagina: 200,
  frase: 'Não sabe parar: arrisca tudo e luta com uma paixão difícil de conter.',
  beneficios: { hp: 5, martial: ['melee', 'armor'] },
  skills: [
    {
      id: 'adrenaline',
      nome: 'Adrenalina',
      maximo: 5,
      resumo: 'Em crise, causa NP × 2 de dano a mais, por qualquer meio.',
    },
    {
      id: 'indomitable-spirit',
      nome: 'Espírito Indomável',
      maximo: 4,
      resumo:
        'Ao gastar Pontos de Fabula, escolhe também: recuperar NP × 5 PV, ou NP × 5 PM, ou se livrar de uma condição.',
    },
    {
      id: 'frenzy',
      nome: 'Frenesi',
      maximo: 1,
      resumo:
        'Nos testes de Precisão com adaga, luta, malho e arremesso, dois dados iguais (qualquer número) já são sucesso crítico, se não for falha crítica.',
    },
    {
      id: 'provoke',
      nome: 'Provocar',
      maximo: 5,
      resumo:
        'Com uma ação e 5 PM, teste oposto de VIG + VON (+NP) contra uma criatura que você vê: se vencer, ela fica enfurecida e precisa mirar você em ataques e feitiços enquanto durar.',
    },
    {
      id: 'withstand',
      nome: 'Resistir',
      maximo: 5,
      resumo:
        'Ao fazer Guarda sem cobrir ninguém, recupera NP × a força do seu maior Laço em PV, e VIG ou VON sobe um tamanho de dado até o fim do seu próximo turno (até d12).',
    },
  ],
}
