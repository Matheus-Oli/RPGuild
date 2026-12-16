import type { ClasseFu } from './tipos'

export const weaponmaster: ClasseFu = {
  id: 'weaponmaster',
  nome: 'Weaponmaster',
  pagina: 214,
  frase: 'Dedicou anos ao combate corpo a corpo, com várias armas ou uma só.',
  beneficios: { hp: 5, martial: ['melee', 'shields'] },
  skills: [
    {
      id: 'bladestorm',
      nome: 'Bladestorm',
      maximo: 1,
      resumo:
        'Num ataque corpo a corpo, gasta 10 MP para dar multi (2) ao ataque, ou +1 no multi que ele já tem (até multi 3).',
    },
    {
      id: 'counterattack',
      nome: 'Counterattack',
      maximo: 1,
      resumo:
        'Quando um inimigo acerta ou erra você num ataque corpo a corpo e o Accuracy Check dele dá par, você faz um ataque livre corpo a corpo só nele (HR conta como 0 no dano).',
    },
    {
      id: 'bone-crusher',
      nome: 'Bone Crusher',
      maximo: 4,
      resumo:
        'Ao acertar um ataque corpo a corpo, pode não causar dano e escolher: cada alvo fica Dazed, ou fica Weak, ou perde SL × 10 MP.',
    },
    {
      id: 'melee-weapon-mastery',
      nome: 'Melee Weapon Mastery',
      maximo: 4,
      resumo: '+SL nos Accuracy Checks corpo a corpo.',
    },
    {
      id: 'breach',
      nome: 'Breach',
      maximo: 3,
      resumo:
        'Com uma ação e 5 MP, ataque livre corpo a corpo num alvo só; se acertar, sem dano, escolhe: destruir o escudo dele, ou a armadura, ou toda fonte causa SL × 2 de dano a mais nele até o seu próximo turno.',
    },
  ],
}
