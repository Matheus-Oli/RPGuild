import type { ClasseFu } from './tipos'

export const guardian: ClasseFu = {
  id: 'guardian',
  nome: 'Guardião',
  pagina: 202,
  frase: 'Jurou proteger alguém, um povo ou um ideal, e se põe na frente do perigo.',
  beneficios: { hp: 5, martial: ['armor', 'shields'] },
  skills: [
    {
      id: 'dual-shieldbearer',
      nome: 'Duplo Escudeiro',
      maximo: 1,
      resumo:
        'Pode equipar escudo na mão principal. Com dois escudos, ganha os benefícios dos dois e pode usá-los como arma de luta de duas mãos: VIG + VIG, dano RA + 5 físico.',
    },
    {
      id: 'fortress',
      nome: 'Fortaleza',
      maximo: 5,
      resumo: '+NP × 3 PV máximos.',
    },
    {
      id: 'bodyguard',
      nome: 'Guarda-Costas',
      maximo: 1,
      resumo:
        'Ao fazer Guarda cobrindo um aliado, ele fica Resistente a todos os tipos de dano até o começo do seu próximo turno.',
    },
    {
      id: 'defensive-mastery',
      nome: 'Maestria Defensiva',
      maximo: 5,
      resumo:
        'Com escudo ou armadura marcial equipados, todo dano que você sofre cai NP (antes das afinidades).',
    },
    {
      id: 'protect',
      nome: 'Proteger',
      maximo: 1,
      resumo:
        'Toma o lugar de outra criatura ameaçada por ataque, feitiço ou perigo, antes ou depois dos testes. No conflito, só de novo no seu próximo turno.',
    },
  ],
}
