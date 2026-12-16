import type { ClasseFu } from './tipos'

export const guardian: ClasseFu = {
  id: 'guardian',
  nome: 'Guardian',
  pagina: 202,
  frase: 'Jurou proteger alguém, um povo ou um ideal, e se põe na frente do perigo.',
  beneficios: { hp: 5, martial: ['armor', 'shields'] },
  skills: [
    {
      id: 'dual-shieldbearer',
      nome: 'Dual Shieldbearer',
      maximo: 1,
      resumo:
        'Pode equipar escudo na mão principal. Com dois escudos, ganha os benefícios dos dois e pode usá-los como arma Brawling de duas mãos: MIG + MIG, dano HR + 5 físico.',
    },
    {
      id: 'fortress',
      nome: 'Fortress',
      maximo: 5,
      resumo: '+SL × 3 HP máximos.',
    },
    {
      id: 'bodyguard',
      nome: 'Bodyguard',
      maximo: 1,
      resumo:
        'Ao fazer Guard cobrindo um aliado, ele fica Resistant a todos os tipos de dano até o começo do seu próximo turno.',
    },
    {
      id: 'defensive-mastery',
      nome: 'Defensive Mastery',
      maximo: 5,
      resumo:
        'Com escudo ou armadura marcial equipados, todo dano que você sofre cai SL (antes das Affinities).',
    },
    {
      id: 'protect',
      nome: 'Protect',
      maximo: 1,
      resumo:
        'Toma o lugar de outra criatura ameaçada por ataque, feitiço ou perigo, antes ou depois dos Checks. No conflito, só de novo no seu próximo turno.',
    },
  ],
}
