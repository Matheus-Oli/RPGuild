import type { MindElixirData, NodeObj } from 'mind-elixir'
import {
  RAIZ,
  TEXTO_MAXIMO,
  type ImagemDoMapaMental,
  type LigacaoDoMapaMental,
  type MudancaDoMapaMental,
  type NoDoMapaMental,
} from '@/lib/api/mapasMentais'
import { estiloDaCor } from './cores'

/**
 * O conteúdo de um mapa mental em listas planas por id, e as contas para várias pessoas editarem ao
 * mesmo tempo: a diferença entre dois conteúdos e aplicar essa diferença sobre outro.
 */
export interface Conteudo {
  nos: Map<string, NoDoMapaMental>
  ligacoes: Map<string, LigacaoDoMapaMental>
}

/** O que mudou entre dois conteúdos: só os campos diferentes, e o topo de cada ramo apagado. */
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
  const mudou = (Object.keys(depois) as (keyof T)[]).filter((k) => !igual(antes[k], depois[k]))
  if (!mudou.length) return null
  return Object.fromEntries(mudou.map((k) => [k, depois[k]])) as Partial<T>
}

function diferencaDoMapa<T extends object>(antes: Map<string, T>, depois: Map<string, T>) {
  const mudancas = new Map<string, Partial<T>>()
  for (const [id, item] of depois) {
    const campos = camposDiferentes(antes.get(id), item)
    if (campos) mudancas.set(id, campos)
  }
  return mudancas
}

export function diferenca(antes: Conteudo, depois: Conteudo): Diferenca {
  const sumiu = (id: string | null) => id !== null && !depois.nos.has(id)
  return {
    nos: diferencaDoMapa(antes.nos, depois.nos),
    ligacoes: diferencaDoMapa(antes.ligacoes, depois.ligacoes),
    apagados: [
      // Só o topo do ramo: o que outra pessoa já tirou de dentro dele não pode ir junto.
      ...[...antes.nos.values()].filter((n) => sumiu(n.id) && !sumiu(n.parentId)).map((n) => n.id),
      ...[...antes.ligacoes.keys()].filter((id) => !depois.ligacoes.has(id)),
    ],
  }
}

function emCiclo(nos: Map<string, NoDoMapaMental>, id: string) {
  const vistos = new Set<string>()
  let atual = nos.get(id)
  while (atual) {
    if (vistos.has(atual.id)) return true
    vistos.add(atual.id)
    atual = atual.parentId === null ? undefined : nos.get(atual.parentId)
  }
  return false
}

/** Tira o que não chega na raiz e as ligações sem uma das pontas. */
function semSoltos(c: Conteudo): Conteudo {
  const filhos = filhosPorPai(c)
  const nos = new Map<string, NoDoMapaMental>()
  const fila = [RAIZ]
  for (const id of fila) {
    const no = c.nos.get(id)
    if (!no) continue
    nos.set(id, no)
    fila.push(...(filhos.get(id) ?? []).map((f) => f.id))
  }
  return {
    nos,
    ligacoes: new Map([...c.ligacoes].filter(([, l]) => nos.has(l.from) && nos.has(l.to))),
  }
}

/**
 * Aplica a diferença sobre outro conteúdo, com as mesmas regras da API (`ConteudoDoMapaMental`): a
 * mudança num item já apagado se perde, e o item movido para um pai apagado ou para dentro dele
 * mesmo fica onde estava.
 */
export function aplicar(base: Conteudo, d: Diferenca): Conteudo {
  const nos = new Map(base.nos)
  const ligacoes = new Map(base.ligacoes)
  for (const [id, campos] of d.nos) {
    const antes = base.nos.get(id)
    if (antes) nos.set(id, { ...antes, ...campos })
    else if (campos.id !== undefined) nos.set(id, campos as NoDoMapaMental)
  }
  const voltar = (ids: Iterable<string>) => {
    for (const id of ids) {
      const antes = base.nos.get(id)
      const no = nos.get(id)
      if (antes && no)
        nos.set(id, { ...no, parentId: antes.parentId, order: antes.order, side: antes.side })
    }
  }
  const mudados = [...d.nos.keys()].filter((id) => nos.has(id))
  voltar(
    mudados.filter((id) => {
      const pai = nos.get(id)!.parentId
      return pai !== null && !nos.has(pai)
    }),
  )
  if (mudados.some((id) => emCiclo(nos, id))) voltar(mudados)

  for (const [id, campos] of d.ligacoes) {
    const antes = base.ligacoes.get(id)
    if (antes) ligacoes.set(id, { ...antes, ...campos })
    else if (campos.id !== undefined) ligacoes.set(id, campos as LigacaoDoMapaMental)
  }
  for (const id of d.apagados) {
    nos.delete(id)
    ligacoes.delete(id)
  }
  return semSoltos({ nos, ligacoes })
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
  nodes: [...d.nos.keys()].map((id) => atual.nos.get(id)!),
  links: [...d.ligacoes.keys()].map((id) => atual.ligacoes.get(id)!),
  removed: d.apagados,
})

function filhosPorPai(c: Conteudo) {
  const filhos = new Map<string, NoDoMapaMental[]>()
  for (const no of c.nos.values()) {
    if (no.parentId === null) continue
    const irmaos = filhos.get(no.parentId)
    if (irmaos) irmaos.push(no)
    else filhos.set(no.parentId, [no])
  }
  for (const irmaos of filhos.values())
    irmaos.sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1))
  return filhos
}

/** O que o item tem além do texto, guardado no `metadata` do Mind Elixir: vai junto ao copiar. */
export interface ExtrasDoItem {
  cor: string | null
  nota: string | null
  link: string | null
  imagem: ImagemDoMapaMental | null
}

export const extrasDe = (no: NoDoMapaMental): ExtrasDoItem => ({
  cor: no.color,
  nota: no.note,
  link: no.link,
  imagem: no.image,
})

/** O maior tamanho da imagem dentro do item (px). */
const IMAGEM_NO_ITEM = { largura: 180, altura: 140 }

/** O desenho do item: a cor, a imagem e os selos (o clique neles é achado pela classe). */
export function aparencia(e: ExtrasDoItem, comentarios = 0): Partial<NodeObj> {
  const tags = [
    ...(e.nota ? [{ text: '', className: 'mm-selo nota' }] : []),
    ...(e.link ? [{ text: '', className: 'mm-selo link' }] : []),
    ...(comentarios ? [{ text: String(comentarios), className: 'mm-selo comentarios' }] : []),
  ]
  const imagem = e.imagem
  const escala =
    imagem &&
    Math.min(1, IMAGEM_NO_ITEM.largura / imagem.width, IMAGEM_NO_ITEM.altura / imagem.height)
  return {
    style: estiloDaCor(e.cor),
    ...(tags.length && { tags }),
    ...(imagem &&
      escala && {
        image: {
          url: imagem.url,
          width: Math.max(1, Math.round(imagem.width * escala)),
          height: Math.max(1, Math.round(imagem.height * escala)),
        },
      }),
  }
}

/**
 * O conteúdo no formato do Mind Elixir. `recolhidos`: os ramos fechados só nesta tela;
 * `comentarios`: quantos cada item tem.
 */
export function paraMindElixir(
  c: Conteudo,
  recolhidos: ReadonlySet<string> = new Set(),
  comentarios: ReadonlyMap<string, number> = new Map(),
) {
  const filhos = filhosPorPai(c)
  const montar = (no: NoDoMapaMental): NodeObj => ({
    id: no.id,
    topic: no.text,
    expanded: !recolhidos.has(no.id),
    ...aparencia(extrasDe(no), comentarios.get(no.id)),
    metadata: extrasDe(no),
    ...(no.side === null ? {} : { direction: no.side }),
    children: (filhos.get(no.id) ?? []).map(montar),
  })
  return {
    nodeData: montar(c.nos.get(RAIZ)!),
    arrows: [...c.ligacoes.values()].map((l) => ({
      id: l.id,
      from: l.from,
      to: l.to,
      label: l.label,
      bidirectional: l.bidirectional,
      ...(l.delta1 && { delta1: l.delta1 }),
      ...(l.delta2 && { delta2: l.delta2 }),
      style: { stroke: 'var(--mm-ligacao)', labelColor: 'var(--tinta)' },
    })),
  }
}

/** Os índices da maior sequência crescente (os irmãos que não precisam mudar de `order`). */
function maiorCrescente(valores: (number | null)[]): Set<number> {
  const tamanho = valores.map(() => 1)
  const anterior = valores.map(() => -1)
  let fim = -1
  valores.forEach((v, i) => {
    if (v === null) return
    for (let j = 0; j < i; j++) {
      const w = valores[j]
      if (w !== null && w < v && tamanho[j] + 1 > tamanho[i]) {
        tamanho[i] = tamanho[j] + 1
        anterior[i] = j
      }
    }
    if (fim < 0 || tamanho[i] > tamanho[fim]) fim = i
  })
  const indices = new Set<number>()
  for (let i = fim; i >= 0; i = anterior[i]) indices.add(i)
  return indices
}

/** As posições dos irmãos na ordem da tela, mudando o mínimo das que já existiam. */
function ordenar(antigas: (number | null)[]): number[] {
  const fixos = maiorCrescente(antigas)
  const ordens: number[] = []
  let i = 0
  while (i < antigas.length) {
    if (fixos.has(i)) {
      ordens.push(antigas[i++]!)
      continue
    }
    let j = i
    while (j < antigas.length && !fixos.has(j)) j++
    const depois = j < antigas.length ? antigas[j]! : null
    const antes = i > 0 ? ordens[i - 1] : depois === null ? 0 : depois - (j - i + 1)
    const passo = depois === null ? 1 : (depois - antes) / (j - i + 1)
    // Acabou a precisão entre os dois vizinhos: numera todos de novo.
    if (passo < 1e-9) return antigas.map((_, k) => k + 1)
    for (let k = i; k < j; k++) ordens.push(antes + passo * (k - i + 1))
    i = j
  }
  return ordens
}

const ponto = (p?: { x: number; y: number }) => (p ? { x: p.x, y: p.y } : null)

/** O que está na tela do Mind Elixir, com as posições tiradas de `antes`. */
export function doMindElixir(
  raiz: NodeObj,
  setas: NonNullable<MindElixirData['arrows']>,
  antes: Conteudo,
): Conteudo {
  const nos = new Map<string, NoDoMapaMental>()
  const ler = (obj: NodeObj, parentId: string | null, order: number) => {
    const extras = obj.metadata as Partial<ExtrasDoItem> | undefined
    nos.set(obj.id, {
      id: obj.id,
      parentId,
      order,
      text: obj.topic.trim().slice(0, TEXTO_MAXIMO) || (antes.nos.get(obj.id)?.text ?? 'Novo item'),
      side: parentId === RAIZ && obj.direction !== undefined ? obj.direction : null,
      color: extras?.cor ?? null,
      note: extras?.nota ?? null,
      link: extras?.link ?? null,
      image: extras?.imagem ?? null,
    })
    const filhos = obj.children ?? []
    const ordens = ordenar(
      filhos.map((f) => {
        const no = antes.nos.get(f.id)
        return no?.parentId === obj.id ? no.order : null
      }),
    )
    filhos.forEach((f, i) => ler(f, obj.id, ordens[i]))
  }
  ler(raiz, null, 0)
  return semSoltos({
    nos,
    ligacoes: new Map(
      setas.map((s) => [
        s.id,
        {
          id: s.id,
          from: s.from,
          to: s.to,
          label: (s.label ?? '').slice(0, TEXTO_MAXIMO),
          bidirectional: !!s.bidirectional,
          delta1: ponto(s.delta1),
          delta2: ponto(s.delta2),
        },
      ]),
    ),
  })
}
