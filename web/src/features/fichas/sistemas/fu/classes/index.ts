import { arcanist } from './arcanist'
import { chanter } from './chanter'
import { chimerist } from './chimerist'
import { commander } from './commander'
import { dancer } from './dancer'
import { darkblade } from './darkblade'
import { elementalist } from './elementalist'
import { entropist } from './entropist'
import { floralist } from './floralist'
import { fury } from './fury'
import { gourmet } from './gourmet'
import { guardian } from './guardian'
import { invoker } from './invoker'
import { loremaster } from './loremaster'
import { merchant } from './merchant'
import { orator } from './orator'
import { rogue } from './rogue'
import { sharpshooter } from './sharpshooter'
import { spiritist } from './spiritist'
import { symbolist } from './symbolist'
import { tinkerer } from './tinkerer'
import type { ClasseFu, SkillDeClasse } from './tipos'
import { wayfarer } from './wayfarer'
import { weaponmaster } from './weaponmaster'

export { NOME_DO_ATLAS } from './tipos'
export type {
  ClasseFu,
  FreeBenefits,
  HeroicSkill,
  ItemMarcial,
  LivroDoAtlas,
  SkillDeClasse,
} from './tipos'

/**
 * As 15 classes do livro básico (p. 176–219), as 4 do Atlas High Fantasy (passo 13) e as 4 do Atlas
 * Natural Fantasy (passo 14), em ordem alfabética do nome em inglês. As do Techno Fantasy (Esper,
 * Mutant e Pilot) entram no passo 16. Onde o SL máximo da edição brasileira difere do original em
 * inglês (Spellblade, Condemn), vale o livro que temos.
 */
export const CLASSES: ClasseFu[] = [
  arcanist,
  chanter,
  chimerist,
  commander,
  dancer,
  darkblade,
  elementalist,
  entropist,
  floralist,
  fury,
  gourmet,
  guardian,
  invoker,
  loremaster,
  merchant,
  orator,
  rogue,
  sharpshooter,
  spiritist,
  symbolist,
  tinkerer,
  wayfarer,
  weaponmaster,
]

const POR_ID = new Map(CLASSES.map((c) => [c.id, c]))

/** A classe do catálogo pelo id gravado no `data` (ou undefined, se não existe mais). */
export const classeDoCatalogo = (id: string | null) => (id ? POR_ID.get(id) : undefined)

/** A Skill de uma classe do catálogo pelo id gravado no `data`. */
export const skillDaClasse = (classe: ClasseFu, id: string): SkillDeClasse | undefined =>
  classe.skills.find((s) => s.id === id)
