import type {
  LigacaoDoMapaMental,
  MudancaDoMapaMental,
  NoDoMapaMental,
} from '@/lib/api/mapasMentais'

/**
 * O conteúdo de um mapa mental em listas por id, e as contas para várias pessoas editarem ao mesmo
 * tempo: a diferença entre dois conteúdos e aplicar essa diferença sobre outro.
 */
export interface Conteudo {
  nos: ReadonlyMap<string, NoDoMapaMental>
  ligacoes: ReadonlyMap<string, LigacaoDoMapaMental>
}

/** O que mudou entre dois conteúdos: só os campos diferentes. */
export interface Diferenca {
  nos: Map<string, Partial<NoDoMapaMental>>
  ligacoes: Map<string, Partial<LigacaoDoMapaMental>>
  apagados: string[]
}

export const conteudoDe = (m: {
  nodes: NoDoMapaMental[]
  links: LigacaoDoMapaMental[]
}): Conteudo => ({
  nos: new Map(m.nodes.map((n) => [n.id, n])),
  ligacoes: new Map(m.links.map((l) => [l.id, l])),
})

export const vazia = (d: Diferenca) => !d.nos.size && !d.ligacoes.size && !d.apagados.length

const igual = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

function camposDiferentes<T extends object>(antes: T | undefined, depois: T): Partial<T> | null {
  if (!antes) return depois
  if (antes === depois) return null
  const mudou = (Object.keys(depois) as (keyof T)[]).filter((k) => !igual(antes[k], depois[k]))
  if (!mudou.length) return null
  return Object.fromEntries(mudou.map((k) => [k, depois[k]])) as Partial<T>
}

function diferencaDoMapa<T extends object>(
  antes: ReadonlyMap<string, T>,
  depois: ReadonlyMap<string, T>,
) {
  const mudancas = new Map<string, Partial<T>>()
  for (const [id, item] of depois) {
    const campos = camposDiferentes(antes.get(id), item)
    if (campos) mudancas.set(id, campos)
  }
  return mudancas
}

export const diferenca = (antes: Conteudo, depois: Conteudo): Diferenca => ({
  nos: diferencaDoMapa(antes.nos, depois.nos),
  ligacoes: diferencaDoMapa(antes.ligacoes, depois.ligacoes),
  apagados: [
    ...[...antes.nos.keys()].filter((id) => !depois.nos.has(id)),
    ...[...antes.ligacoes.keys()].filter((id) => !depois.ligacoes.has(id)),
  ],
})

function aplicarNaLista<T extends { id: string }>(
  base: ReadonlyMap<string, T>,
  mudancas: ReadonlyMap<string, Partial<T>>,
  apagados: string[],
) {
  const lista = new Map(base)
  for (const [id, campos] of mudancas) {
    const antes = base.get(id)
    if (antes) lista.set(id, { ...antes, ...campos })
    // Só um item novo vem com o id: a mudança num item que outra pessoa já apagou se perde.
    else if (campos.id !== undefined) lista.set(id, campos as T)
  }
  apagados.forEach((id) => lista.delete(id))
  return lista
}

/** Aplica a diferença sobre outro conteúdo, com as regras da API (`ConteudoDoMapaMental`). */
export function aplicar(base: Conteudo, d: Diferenca): Conteudo {
  const nos = aplicarNaLista(base.nos, d.nos, d.apagados)
  const ligacoes = aplicarNaLista(base.ligacoes, d.ligacoes, d.apagados)
  for (const [id, l] of ligacoes) if (!nos.has(l.from) || !nos.has(l.to)) ligacoes.delete(id)
  return { nos, ligacoes }
}

/** O que a API avisou que mudou, sobre a versão anterior. */
export function aplicarDaApi(c: Conteudo, m: MudancaDoMapaMental): Conteudo {
  const nos = new Map(c.nos)
  const ligacoes = new Map(c.ligacoes)
  for (const id of m.removed) {
    nos.delete(id)
    ligacoes.delete(id)
  }
  m.nodes.forEach((n) => nos.set(n.id, n))
  m.links.forEach((l) => ligacoes.set(l.id, l))
  return { nos, ligacoes }
}

/** O corpo do `POST .../changes`: cada item mudado vai inteiro, como está em `atual`. */
export const paraApi = (d: Diferenca, atual: Conteudo) => ({
  nodes: [...d.nos.keys()].flatMap((id) => atual.nos.get(id) ?? []),
  links: [...d.ligacoes.keys()].flatMap((id) => atual.ligacoes.get(id) ?? []),
  removed: d.apagados,
})
