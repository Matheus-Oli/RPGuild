/**
 * O formato das classes do Fabula Ultima no front. Nomes do livro em inglês (pelo glossário); os
 * resumos são nossos, em português, e não o texto do livro. O efeito das Skills nos números (HP, MP,
 * Defense...) chega no passo 5.
 */

/** Itens marciais que um Free Benefit libera. */
export type ItemMarcial = 'melee' | 'ranged' | 'armor' | 'shields'

/** Os Free Benefits de uma classe: valem uma vez, ao pegar o primeiro nível nela. */
export interface FreeBenefits {
  hp?: number
  mp?: number
  ip?: number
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
  /** Página do livro básico (edição brasileira). */
  pagina: number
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
  /** Quantas vezes pode ser escolhida (padrão 1). */
  vezes?: number
  resumo: string
}
