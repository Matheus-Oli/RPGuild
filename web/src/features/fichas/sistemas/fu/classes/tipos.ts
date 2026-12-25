/**
 * O formato das classes do Fabula Ultima no front. Nomes do livro em inglês (pelo glossário); os
 * resumos são nossos, em português, e não o texto do livro. O efeito das Skills nos números (HP, MP,
 * Defense...) chega no passo 5.
 */

/** Os Atlas de onde vêm classes e Heroic Skills (ausente = livro básico). */
export type LivroDoAtlas = 'high-fantasy' | 'natural-fantasy' | 'techno-fantasy'

export const NOME_DO_ATLAS: Record<LivroDoAtlas, string> = {
  'high-fantasy': 'Atlas High Fantasy',
  'natural-fantasy': 'Atlas Natural Fantasy',
  'techno-fantasy': 'Atlas Techno Fantasy',
}

/** Itens marciais que um Free Benefit libera. */
export type ItemMarcial = 'melee' | 'ranged' | 'armor' | 'shields'

/** Os Free Benefits de uma classe: valem uma vez, ao pegar o primeiro nível nela. */
export interface FreeBenefits {
  hp?: number
  mp?: number
  ip?: number
  /** +N em HP ou em MP, à escolha do jogador (Dancer): vale o que `classes[].choice` guarda. */
  hpOuMp?: number
  /** Equipar itens marciais desses tipos. */
  martial?: ItemMarcial[]
  /** Fazer Rituals da disciplina Ritualism. */
  rituals?: boolean
  /** Começar Projects (Tinkerer). */
  projects?: boolean
}

export interface SkillDeClasse {
  /** A chave gravada no `data` (`classes[].skills[].catalog`). Nunca mude. */
  id: string
  /** O nome do livro em inglês. */
  nome: string
  /** O SL máximo (1 = não acumula). */
  maximo: number
  /** O que a Skill faz, em palavras nossas. */
  resumo: string
}

export interface ClasseFu {
  /** A chave gravada no `data` (`classes[].catalog`). Nunca mude. */
  id: string
  nome: string
  /** Página do livro (edição brasileira): o livro básico ou, com `livro`, o Atlas. */
  pagina: number
  /** O Atlas de onde a classe vem (ausente = livro básico). */
  livro?: LivroDoAtlas
  /** Criada pelo mestre (homebrew): não tem página. */
  propria?: boolean
  /** Uma frase nossa sobre a classe. */
  frase: string
  beneficios: FreeBenefits
  /** As cinco Skills, na ordem do livro. */
  skills: SkillDeClasse[]
}

/** Uma Heroic Skill: quem domina uma classe escolhe uma. */
export interface HeroicSkill {
  /** A chave gravada no `data` (`heroicSkills[].catalog`). Nunca mude. */
  id: string
  nome: string
  /** Dominar pelo menos uma destas classes (ids); vazio = qualquer personagem. */
  classes: string[]
  /** Ter também esta Skill (id da Skill de classe). */
  skill?: string
  /** Ter também todas estas Skills (ids), quando o poder pede mais de uma. */
  skills?: string[]
  /** Quantas vezes pode ser escolhida (padrão 1). */
  vezes?: number
  /** Dominar pelo menos N das `classes` (padrão 1). */
  minimo?: number
  /** Estar neste nível do personagem ou acima. */
  nivel?: number
  /** O Atlas de onde a Heroic Skill vem (ausente = livro básico). */
  livro?: LivroDoAtlas
  resumo: string
}
