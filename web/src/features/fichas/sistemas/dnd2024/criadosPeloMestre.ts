import type { RegistroDoConteudo } from '@/lib/api/conteudo'
import { useHomebrewDaCampanha, useHomebrewLigado } from '../../homebrew'
import type { RegistroProprio } from './dados'
import { registrosDasCriacoes } from './homebrew'

/** As criações do mestre que a criação da ficha e o "Subir de nível" oferecem. */
export interface CriadosPeloMestre {
  species: RegistroDoConteudo<'species'>[]
  background: RegistroDoConteudo<'background'>[]
  feat: RegistroDoConteudo<'feat'>[]
  class: RegistroDoConteudo<'class'>[]
  subclass: RegistroDoConteudo<'subclass'>[]
  /** Os slugs que só o mestre vê. */
  escondidos: ReadonlySet<string>
}

/** null: a campanha não usa homebrew. */
export function useCriadosPeloMestre(campanhaId: string): CriadosPeloMestre | null {
  const ligado = useHomebrewLigado(campanhaId)
  const criacoes = useHomebrewDaCampanha(
    campanhaId,
    'species',
    'background',
    'feat',
    'class',
    'subclass',
  )
  if (!ligado) return null
  const doTipo = <T extends RegistroProprio['type']>(tipo: T) =>
    registrosDasCriacoes<T>(criacoes.filter((c) => c.type === tipo))
  return {
    species: doTipo('species'),
    background: doTipo('background'),
    feat: doTipo('feat'),
    class: doTipo('class'),
    subclass: doTipo('subclass'),
    escondidos: new Set(criacoes.filter((c) => !c.visible).map((c) => String(c.data.slug))),
  }
}
