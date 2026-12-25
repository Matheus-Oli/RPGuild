import { z } from 'zod'
import type { ClasseFu, ItemMarcial } from './tipos'

/**
 * As classes criadas pelo mestre (homebrew). A ficha guarda a cópia do que ele preencheu
 * (`data.homebrewClasses`), com um slug por versão: `classes[].catalog` aponta para o slug, e o
 * catálogo encontra a classe aqui como se fosse do livro.
 */

const texto = z.string().catch('')
const inteiro = (min: number, max: number, padrao: number) =>
  z.number().int().min(min).max(max).catch(padrao)

export const ITENS_MARCIAIS = [
  'melee',
  'ranged',
  'armor',
  'shields',
] as const satisfies readonly ItemMarcial[]

/** Quantos poderes uma classe tem. */
export const PODERES_DA_CLASSE = 5

export const esquemaDaClassePropria = z.object({
  slug: texto,
  summary: texto,
  hp: inteiro(0, 99, 0),
  mp: inteiro(0, 99, 0),
  ip: inteiro(0, 99, 0),
  martial: z
    .array(z.string())
    .catch([])
    .transform((l) => ITENS_MARCIAIS.filter((m) => l.includes(m))),
  rituals: z.boolean().catch(false),
  projects: z.boolean().catch(false),
  skills: z.array(z.object({ name: texto, max: inteiro(1, 10, 1), text: texto })).catch([]),
})

/** A cópia que a ficha guarda. */
export interface ClassePropria {
  slug: string
  name: string
  data: Record<string, unknown>
}

function comoClasse({ slug, name, data }: ClassePropria): ClasseFu {
  const c = esquemaDaClassePropria.parse(data)
  return {
    id: slug,
    nome: name,
    pagina: 0,
    propria: true,
    frase: c.summary,
    beneficios: {
      ...(c.hp ? { hp: c.hp } : {}),
      ...(c.mp ? { mp: c.mp } : {}),
      ...(c.ip ? { ip: c.ip } : {}),
      martial: c.martial,
      rituals: c.rituals,
      projects: c.projects,
    },
    skills: c.skills.map((s, i) => ({
      id: `${slug}:${i}`,
      nome: s.name,
      maximo: s.max,
      resumo: s.text,
    })),
  }
}

const POR_SLUG = new Map<string, { copia: ClassePropria; classe: ClasseFu }>()

/** Deixa as classes à mão do catálogo (um slug nunca muda de conteúdo). */
export function usarClassesProprias(lista: ClassePropria[]) {
  for (const copia of lista)
    if (!POR_SLUG.has(copia.slug)) POR_SLUG.set(copia.slug, { copia, classe: comoClasse(copia) })
}

export const classePropria = (slug: string) => POR_SLUG.get(slug)?.classe

/** As cópias da ficha mais a da classe escolhida (a lista de antes, se ela é do livro ou já está). */
export function comAClassePropria(lista: ClassePropria[], slug: string): ClassePropria[] {
  const copia = POR_SLUG.get(slug)?.copia
  return copia && !lista.some((c) => c.slug === slug) ? [...lista, copia] : lista
}
