import { REGRA_HOMEBREW } from '@/features/campanhas/pagina/homebrew'
import { useOpcoesDeRegras } from '@/lib/api/campanhas'
import {
  useHomebrew,
  type Criacao,
  type ParteDaCriacao,
  type TipoDeCriacao,
} from '@/lib/api/homebrew'
import { novoId } from './componentes/edicao'
import { ehObjeto, type Remendo } from './remendo'

/** O que as fichas de todos os sistemas usam das criações do mestre (homebrew). */

/** O título do grupo com as criações do mestre nas listas da ficha. */
export const DA_CAMPANHA = 'Da campanha'

/** Se a campanha tem a seção Homebrew ligada. */
export const useHomebrewLigado = (campanhaId: string) =>
  useOpcoesDeRegras(campanhaId).optionalRules.includes(REGRA_HOMEBREW)

/** As criações da campanha, com a seção ligada pelo mestre (desligada, some também das fichas). */
export function useHomebrewDaCampanha(campanhaId: string, ...tipos: TipoDeCriacao[]): Criacao[] {
  const ligado = useHomebrewLigado(campanhaId)
  const { data } = useHomebrew(campanhaId, ligado)
  return ligado ? (data ?? []).filter((c) => tipos.includes(c.type)) : []
}

/** As criações como um grupo das listas "Adicionar…" da ficha. */
export const opcoesDaCampanha = (criacoes: Criacao[]) =>
  criacoes.map((c) => ({
    valor: c.id,
    rotulo: c.name,
    grupo: DA_CAMPANHA,
    detalhe: c.visible ? undefined : '(escondida)',
  }))

/** A lista do `data` com os registros próprios (D&D): apontados pelo slug, não repetem. */
const LISTA_DE_REGISTROS = 'homebrew'

/**
 * O remendo que põe a criação na ficha, cada parte no fim da lista dela. É o mesmo que a API faz no
 * "Dar para…".
 */
export function remendoDasPartes<D extends object>(dados: D, partes: ParteDaCriacao[]): Remendo<D> {
  const remendo: Record<string, unknown> = {}
  for (const { list, data } of partes) {
    const chaves = list.split('.')
    const ultima = chaves.pop()!
    let origem: unknown = dados
    let destino = remendo
    for (const chave of chaves) {
      origem = ehObjeto(origem) ? origem[chave] : undefined
      destino = (destino[chave] ??= {}) as Record<string, unknown>
    }
    const antes = destino[ultima] ?? (ehObjeto(origem) ? origem[ultima] : undefined)
    const lista: unknown[] = Array.isArray(antes) ? antes : []
    if (list !== LISTA_DE_REGISTROS) destino[ultima] = [...lista, { ...data, id: novoId() }]
    else if (!lista.some((x) => ehObjeto(x) && x.slug === data.slug))
      destino[ultima] = [...lista, data]
  }
  return remendo as Remendo<D>
}
