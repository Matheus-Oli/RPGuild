import type { ClasseFu } from './tipos'

export const weaponmaster: ClasseFu = {
  id: 'weaponmaster',
  nome: 'Mestre de Armas',
  pagina: 214,
  frase: 'Dedicou anos ao combate corpo a corpo, com várias armas ou uma só.',
  beneficios: { hp: 5, martial: ['melee', 'shields'] },
  skills: [
    {
      id: 'bladestorm',
      nome: 'Chuva de Lâminas',
      maximo: 1,
      resumo:
        'Num ataque corpo a corpo, gasta 10 PM para dar multi (2) ao ataque, ou +1 no multi que ele já tem (até multi 3).',
    },
    {
      id: 'counterattack',
      nome: 'Contra-Ataque',
      maximo: 1,
      resumo:
        'Quando um inimigo acerta ou erra você num ataque corpo a corpo e o teste de Precisão dele dá par, você faz um ataque livre corpo a corpo só nele (RA conta como 0 no dano).',
    },
    {
      id: 'bone-crusher',
      nome: 'Quebra-Ossos',
      maximo: 4,
      resumo:
        'Ao acertar um ataque corpo a corpo, pode não causar dano e escolher: cada alvo fica atordoado, ou fica fraco, ou perde NP × 10 PM.',
    },
    {
      id: 'melee-weapon-mastery',
      nome: 'Maestria com Armas Corpo a Corpo',
      maximo: 4,
      resumo: '+NP nos testes de Precisão corpo a corpo.',
    },
    {
      id: 'breach',
      nome: 'Trespassar',
      maximo: 3,
      resumo:
        'Com uma ação e 5 PM, ataque livre corpo a corpo num alvo só; se acertar, sem dano, escolhe: destruir o escudo dele, ou a armadura, ou toda fonte causa NP × 2 de dano a mais nele até o seu próximo turno.',
    },
  ],
}
