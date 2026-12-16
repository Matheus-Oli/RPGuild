import type { ClasseFu } from './tipos'

export const sharpshooter: ClasseFu = {
  id: 'sharpshooter',
  nome: 'Sharpshooter',
  pagina: 184,
  frase: 'Resolve as ameaças de longe, com arco, arma de fogo ou o que tiver à mão.',
  beneficios: { hp: 5, martial: ['ranged', 'shields'] },
  skills: [
    {
      id: 'barrage',
      nome: 'Barrage',
      maximo: 1,
      resumo:
        'Num ataque à distância, gasta 10 MP para dar multi (2) ao ataque, ou +1 no multi que ele já tem (até multi 3).',
    },
    {
      id: 'crossfire',
      nome: 'Crossfire',
      maximo: 1,
      resumo:
        'Com uma arma à distância equipada, quando alguém que você vê faz um ataque à distância, gasta 5 + o resultado do Accuracy Check dele em MP para o ataque errar todos os alvos. Não vale contra Critical Success.',
    },
    {
      id: 'hawkeye',
      nome: 'Hawkeye',
      maximo: 5,
      resumo:
        'Ao fazer Guard sem cobrir ninguém, escolhe: o próximo ataque à distância na cena causa SL × 3 de dano a mais, ou faz agora um ataque livre com arco ou arma de fogo (HR conta como 0 no dano).',
    },
    {
      id: 'ranged-weapon-mastery',
      nome: 'Ranged Weapon Mastery',
      maximo: 4,
      resumo: '+SL nos Accuracy Checks à distância.',
    },
    {
      id: 'warning-shot',
      nome: 'Warning Shot',
      maximo: 4,
      resumo:
        'Depois de acertar um ataque à distância, pode não causar dano e escolher: cada alvo fica Shaken, ou fica Slow, ou perde SL × 10 MP.',
    },
  ],
}
