/**
 * A ajuda dos Traits na criação (livro básico, p. 156–158): as tabelas de Identidade (conceito,
 * adjetivo e detalhe, rolando d6 e d20) e os dez Temas sugeridos. Os nomes são os da tabela da
 * edição brasileira; as explicações dos Temas são nossas. A tabela só dá ideias: o jogador escreve o
 * Trait como quiser.
 */

/** Conceito básico: três colunas (d6: 1–2, 3–4, 5–6) de 20 linhas (d20). */
export const CONCEITOS: readonly (readonly string[])[] = [
  [
    'Cavaleiro',
    'Caçador de recompensa',
    'Artista marcial',
    'Caçador de tesouros',
    'Alienígena',
    'Sacerdote/Sacerdotisa',
    'Professor',
    'Samurai',
    'Bardo',
    'Soldado',
    'Inventor',
    'Contrabandista',
    'Autômato',
    'Ninja',
    'Diplomata',
    'Ladrão',
    'Rei/Rainha',
    'Mago',
    'Gladiador',
    'Príncipe/Princesa',
  ],
  [
    'Guarda-costas',
    'Bandido',
    'Operário de fábrica',
    'Aluno',
    'Pintor',
    'Engenheiro tecnomágico',
    'Arqueiro',
    'Ocultista',
    'Paladino',
    'Monge/Monja',
    'Pistoleiro',
    'Cavaleiro negro',
    'Alquimista',
    'Piloto de aeronave',
    'Espião',
    'Templário',
    'Mecânico',
    'Dançarino',
    'Canhoneiro',
    'Mercador',
  ],
  [
    'Títere animado',
    'Catador',
    'Agente rebelde',
    'Mago guerreiro',
    'Nobre',
    'Duelista',
    'Caçador de monstros',
    'Médico',
    'Metamorfo',
    'Pirata',
    'Apostador',
    'Ronin',
    'Mercenário',
    'Cozinheiro',
    'Comandante',
    'Atirador',
    'Atleta',
    'Curandeiro',
    'Caçador de demônios',
    'Abominação',
  ],
]

/** Adjetivos: duas colunas (d6: 1–3, 4–6) de 20 linhas (d20). */
export const ADJETIVOS: readonly (readonly string[])[] = [
  [
    'Encantador',
    'Perjurador',
    'Escolhido',
    'Ex-(...) imperial',
    'Perturbado',
    'Corajoso',
    'Amigo dos animais',
    'Amnésico',
    'Atraente',
    'Imperial',
    'Bem relacionado',
    'Leal',
    'Idoso',
    'Cavalheiresco',
    'Sorridente',
    'Objetivo',
    'Aprendiz',
    'Influente',
    'Ranzinza',
    'Durão',
  ],
  [
    'Devoto',
    'Remanescente',
    'Distante',
    'Orgulhoso',
    'Procurado',
    'Medroso',
    'Gentil',
    'Respeitável',
    'Maculado',
    'Jovem',
    'Excêntrico',
    'Independente',
    'Ingênuo',
    'Mimado',
    'Prodigioso',
    'Real',
    'Imprudente',
    'Furtivo',
    'Famoso',
    'Não humano',
  ],
]

/** Detalhe: só o d20. */
export const DETALHES: readonly string[] = [
  'com sangue antigo',
  'em fuga',
  'da Fé Antiga',
  'buscando justiça',
  'em desgraça',
  'das Asas Carmesins',
  'da Grande Academia',
  'da lua',
  'dos Sete Mares',
  'do futuro',
  'buscando respostas',
  'sem terra natal',
  'do Exército Real',
  'de outra dimensão',
  'dos clãs do deserto',
  'dos Cavaleiros da Tempestade',
  'com coração de ouro',
  'da Floresta Antiga',
  'do passado',
  'da Chama Sagrada',
]

export type PedacoDaIdentidade = 'conceito' | 'adjetivo' | 'detalhe'

/** Um pedaço sorteado: os dados (d6 quando a tabela tem colunas, e o d20) e o texto. */
export interface Sorteio {
  d6: number | null
  d20: number
  texto: string
}

const rolar = (lados: number) => 1 + Math.floor(Math.random() * lados)

/** Sorteia um pedaço da Identidade como o livro manda (d6 para a coluna, d20 para a linha). */
export function sortear(pedaco: PedacoDaIdentidade): Sorteio {
  const d20 = rolar(20)
  if (pedaco === 'detalhe') return { d6: null, d20, texto: DETALHES[d20 - 1] }
  const d6 = rolar(6)
  const coluna =
    pedaco === 'conceito' ? CONCEITOS[Math.ceil(d6 / 2) - 1] : ADJETIVOS[d6 <= 3 ? 0 : 1]
  return { d6, d20, texto: coluna[d20 - 1] }
}

/** Junta os pedaços numa Identidade: "Cavaleiro corajoso em fuga". */
export function juntarIdentidade(p: Record<PedacoDaIdentidade, Sorteio | null>) {
  const adjetivo = p.adjetivo?.texto
  return [
    p.conceito?.texto,
    adjetivo && adjetivo !== 'Não humano' ? adjetivo.toLowerCase() : adjetivo,
    p.detalhe?.texto,
  ]
    .filter(Boolean)
    .join(' ')
}

/** Os dez Temas sugeridos (p. 158), com uma frase nossa. */
export const TEMAS: readonly { nome: string; dica: string }[] = [
  { nome: 'Ambição', dica: 'Provar o próprio valor, para si ou para os outros.' },
  { nome: 'Raiva', dica: 'A fúria guardada que pode explodir a qualquer hora.' },
  { nome: 'Pertencimento', dica: 'O medo de ficar só, esquecido ou abandonado.' },
  { nome: 'Dúvida', dica: 'Uma pergunta que precisa de resposta.' },
  { nome: 'Dever', dica: 'Uma promessa a cumprir ou uma ordem a obedecer.' },
  { nome: 'Culpa', dica: 'O peso de um erro do passado, e a busca pelo perdão.' },
  { nome: 'Esperança', dica: 'Fazer do mundo um lugar melhor.' },
  { nome: 'Justiça', dica: 'Ficar do lado de quem não pode se defender.' },
  { nome: 'Piedade', dica: 'Ajudar as pessoas, sejam quais forem os erros delas.' },
  { nome: 'Vingança', dica: 'Acertar as contas com alguém ou com algo.' },
]
