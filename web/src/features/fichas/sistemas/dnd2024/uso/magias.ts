import type { Ativacao } from '@/lib/api/conteudo'
import type { DadosDnd2024, Magia } from '../dados'
import { fontesDaFicha, lerRef, magiaNaFicha, type Catalogo, type Numeros } from '../motor'
import { daRef } from '../motor/catalogo'

/** O que o diálogo precisa saber da magia, venha ela da lista ou concedida por uma característica. */
export interface MagiaParaConjurar {
  /** `Magia.id` ou `concedida:<slug>`. */
  id: string
  nome: string
  nivel: number
  concentracao: boolean
  ritual: boolean
  ativacao?: Ativacao
  /** O recurso que conta os usos grátis (Marca do Caçador grátis), se a magia tem conjuração grátis. */
  gratis?: string
}

/** Algum recurso concede conjuração grátis desta magia (`freeCasts`): o id do contador. */
export function recursoGratisDe(d: DadosDnd2024, cat: Catalogo | undefined, slug: string) {
  if (!cat) return undefined
  for (const f of fontesDaFicha(d, cat))
    for (const g of f.grants?.spells ?? [])
      if (g.slug === slug && g.freeCasts) return g.freeCasts.resource ?? `livre:${slug}`
  return undefined
}

/** A magia da lista pronta para o diálogo (nome, nível e concentração vêm do catálogo quando há `ref`). */
export function daLista(
  m: Magia,
  d: DadosDnd2024,
  n: Numeros,
  cat: Catalogo | undefined,
): MagiaParaConjurar {
  const registro = lerRef(cat, m.ref, 'spell').registro
  const na = magiaNaFicha(m, cat, n.nivel)
  return {
    id: m.id,
    nome: na.name,
    nivel: na.level,
    concentracao: na.concentration,
    ritual: !!registro?.data.ritual,
    ativacao: registro?.data.activation,
    gratis: m.ref ? recursoGratisDe(d, cat, m.ref.slug) : undefined,
  }
}

/** A conjuração permite ritual: alguma classe da ficha tem `ritualCasting` (Mago). */
export const permiteRitual = (d: DadosDnd2024, cat: Catalogo | undefined) =>
  !!cat &&
  d.identity.classes.some((c) => daRef(cat, c.ref, 'class')?.data.spellcasting?.ritualCasting)
