import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query'
import { useCallback } from 'react'
import { create } from 'zustand'
import { useEventoDoSininho, useReconexaoDoSininho } from '@/lib/tempo-real/sininho'
import { fecharAvisoDaConversa } from '@/lib/avisosNoAparelho'
import { conversaNaTela, tocarSomDeMensagem } from '@/lib/somDasMensagens'
import type { FotoPronta } from '@/lib/prepararFoto'
import { api } from './client'
import { mensagemDoErro } from './formulario'
import { useUsuario } from './me'
import { isApiError } from './problem'
import type { Rolagem } from './rolagens'
import { subirImagem } from './uploads'
import { useSessao } from './session'
import { useApelidos, type Pessoa } from './taberna'

/** `text` é de alguém; os outros contam algo que aconteceu no grupo (`text` traz o nome envolvido). */
export type TipoDaMensagem =
  | 'text'
  | 'group_created'
  | 'group_renamed'
  | 'group_photo_changed'
  | 'group_photo_removed'
  | 'member_added'
  | 'member_removed'
  | 'member_left'

export interface FotoDaMensagem {
  url: string
  width: number
  height: number
}

export type TipoDoCartao = 'roll' | 'sheet' | 'document'

/** A rolagem como estava na hora do envio, com o dado e a bandeja de quem rolou. */
export type RolagemDoCartao = Rolagem & { trayColor?: string | null }

/** Uma rolagem, uma ficha ou um documento mandado na conversa. */
export interface CartaoDaMensagem {
  type: TipoDoCartao
  id: string
  campaignId: string
  /** O nome da ficha, o título do documento ou o teste da rolagem, da hora do envio. */
  name: string
  /** Se eu tenho acesso à ficha ou ao documento agora. */
  canOpen: boolean
  roll: RolagemDoCartao | null
}

/** O começo da mensagem que outra responde. */
export interface Citacao {
  id: string
  author: Pessoa
  text: string
  hasImage: boolean
  cardType: TipoDoCartao | 'poll' | null
  isDeleted: boolean
}

export type RespostaDaVotacao = 'yes' | 'maybe' | 'no'

/** A votação do melhor dia, no chat da campanha. */
export interface VotacaoDoDia {
  /** Da data mais próxima para a mais distante. */
  options: {
    startsAt: string
    votes: { userId: string; name: string; answer: RespostaDaVotacao }[]
  }[]
  closedAt: string | null
}

export interface Reacao {
  userId: string
  name: string
  emoji: string
}

export interface Mensagem {
  id: string
  author: Pessoa
  type: TipoDaMensagem
  /** Vazio quando a mensagem foi apagada ou é só uma foto ou um cartão. */
  text: string
  image: FotoDaMensagem | null
  card: CartaoDaMensagem | null
  /** Null também para quem entrou no grupo depois da mensagem citada. */
  replyTo: Citacao | null
  /** Os ids de quem o texto menciona. */
  mentions: string[]
  reactions: Reacao[]
  isDeleted: boolean
  createdAt: string
  editedAt: string | null
  pinnedAt: string | null
  poll: VotacaoDoDia | null
}

export interface MembroDaConversa extends Pessoa {
  /** A data da última mensagem que a pessoa leu. */
  readUntil: string | null
}

/** `GET /api/conversations` */
export interface Conversa {
  id: string
  type: 'direct' | 'group' | 'campaign'
  /** O nome do grupo ou da campanha. */
  name: string | null
  ownerId: string | null
  /** No chat da mesa, a campanha dele. */
  campaignId: string | null
  members: MembroDaConversa[]
  lastMessage: Mensagem | null
  unread: number
  /** Grupo em que me puseram e que ainda não abri. */
  isNew: boolean
  /** Na conversa de dois, só enquanto são amigos. */
  canSend: boolean
  activityAt: string
  /** A foto do grupo. */
  imageUrl: string | null
  /** Só as menções a mim avisam. */
  isMuted: boolean
  /** Alguma das não lidas me menciona. */
  isMentioned: boolean
}

/** `GET /api/conversations/{id}/cards`: o que posso mandar como cartão nesta conversa. */
export interface ParaMandar {
  /** As minhas, as mais novas primeiro. */
  rolls: Rolagem[]
  /** As campanhas em que todos da conversa estão. */
  campaigns: {
    id: string
    name: string
    sheets: { id: string; name: string }[]
    documents: { id: string; name: string }[]
  }[]
}

interface PaginaDeMensagens {
  items: Mensagem[]
  nextCursor: string | null
}

type MensagensEmCache = InfiniteData<PaginaDeMensagens, string | null>

/** Limites da API. */
export const TEXTO_MAXIMO = 2000
export const NOME_DO_GRUPO_MAXIMO = 60
export const MEMBROS_MAXIMO = 20

const RAIZ = '/api/conversations'

export const chaveDasConversas = ['conversas'] as const
const chaveDaLista = [...chaveDasConversas, 'lista'] as const
const chaveDaConversa = (id: string) => [...chaveDasConversas, 'uma', id] as const
const chaveDasMensagens = (id: string) => [...chaveDasConversas, 'mensagens', id] as const
const chaveDasFixadas = (id: string) => [...chaveDasConversas, 'fixadas', id] as const
const chaveDaBusca = (id: string) => [...chaveDasConversas, 'busca', id] as const

export const linkDaConversa = (id: string) => `/mensagens/${id}`

type Apelidos = Record<string, string>

/** O apelido que dei à pessoa no lugar do nome dela. */
const comApelido = <T extends { userId: string; name: string }>(
  pessoa: T,
  apelidos: Apelidos,
): T => (apelidos[pessoa.userId] ? { ...pessoa, name: apelidos[pessoa.userId] } : pessoa)

const mensagemComApelidos = (m: Mensagem, apelidos: Apelidos): Mensagem => ({
  ...m,
  author: comApelido(m.author, apelidos),
  replyTo: m.replyTo && { ...m.replyTo, author: comApelido(m.replyTo.author, apelidos) },
  reactions: m.reactions.map((r) => comApelido(r, apelidos)),
  poll: m.poll && {
    ...m.poll,
    options: m.poll.options.map((o) => ({
      ...o,
      votes: o.votes.map((v) => comApelido(v, apelidos)),
    })),
  },
})

const conversaComApelidos = (c: Conversa, apelidos: Apelidos): Conversa => ({
  ...c,
  members: c.members.map((m) => comApelido(m, apelidos)),
  lastMessage: c.lastMessage && mensagemComApelidos(c.lastMessage, apelidos),
})

function useLista<T = Conversa[]>(select?: (lista: Conversa[]) => T) {
  const logado = useSessao((s) => s.status === 'logado')
  return useQuery({
    queryKey: chaveDaLista,
    queryFn: ({ signal }) => api<Conversa[]>(RAIZ, { signal }),
    enabled: logado,
    refetchOnWindowFocus: true,
    select,
  })
}

export function useConversas() {
  const apelidos = useApelidos()
  return useLista(
    useCallback(
      (lista: Conversa[]) => lista.map((c) => conversaComApelidos(c, apelidos)),
      [apelidos],
    ),
  )
}

/** Uma conversa: a da lista ou, se ela ainda não tem mensagem (e por isso não está lá), a buscada. */
export function useConversa(id: string) {
  const apelidos = useApelidos()
  const lista = useConversas()
  const daLista = lista.data?.find((c) => c.id === id)
  const avulsa = useQuery({
    queryKey: chaveDaConversa(id),
    queryFn: ({ signal }) => api<Conversa>(`${RAIZ}/${encodeURIComponent(id)}`, { signal }),
    enabled: !lista.isPending && !daLista,
  })
  return {
    conversa: daLista ?? (avulsa.data && conversaComApelidos(avulsa.data, apelidos)),
    carregando: lista.isPending || (!daLista && avulsa.isPending),
    erro: avulsa.error,
  }
}

/**
 * O id do chat da campanha: o da lista ou, se ele ainda não tem mensagem (e por isso não está lá), o
 * buscado.
 */
export function useChatDaCampanha(campanhaId: string) {
  const queryClient = useQueryClient()
  const lista = useLista()
  const daLista = lista.data?.find((c) => c.campaignId === campanhaId)
  const avulsa = useQuery({
    queryKey: [...chaveDasConversas, 'campanha', campanhaId],
    queryFn: async ({ signal }) => {
      const conversa = await api<Conversa>(`${RAIZ}/campaigns/${campanhaId}`, { signal })
      queryClient.setQueryData(chaveDaConversa(conversa.id), conversa)
      return conversa.id
    },
    enabled: !lista.isPending && !daLista,
  })
  return { id: daLista?.id ?? avulsa.data, erro: avulsa.isError, tentarDeNovo: avulsa.refetch }
}

/** Mensagens não lidas do chat de uma campanha. */
export function useNaoLidasDaCampanha(campanhaId: string): number {
  const chat = useLista().data?.find((c) => c.campaignId === campanhaId)
  return chat ? noTotal(chat) : 0
}

/** Mensagens não lidas de todas as conversas, mais os grupos novos. */
export function useMensagensNaoLidas(): number {
  const logado = useSessao((s) => s.status === 'logado')
  const { data } = useLista()
  if (!logado || !data) return 0
  return data.reduce((total, c) => total + noTotal(c), 0)
}

/** Grupos em que me puseram e que ainda não abri, sem mensagem: os únicos que não têm aviso no sininho. */
export function useGruposNovos(): number {
  const logado = useSessao((s) => s.status === 'logado')
  const { data } = useLista()
  return logado && data ? data.filter((c) => c.isNew && c.unread === 0).length : 0
}

export const naoLidasDe = (c: Conversa) => c.unread || (c.isNew ? 1 : 0)

/** A silenciada fica fora do número do ícone, a não ser que alguém me mencione nela. */
const noTotal = (c: Conversa) => (c.isMuted ? Number(c.isMentioned) : naoLidasDe(c))

const comCursor = (cursor: string | null) => (cursor ? `cursor=${encodeURIComponent(cursor)}` : '')

/** As mensagens das páginas em cache numa lista só, das mais novas para as mais antigas. */
function useJuntarPaginas() {
  const apelidos = useApelidos()
  return useCallback(
    ({ pages }: MensagensEmCache) =>
      pages.flatMap((p) => p.items.map((m) => mensagemComApelidos(m, apelidos))),
    [apelidos],
  )
}

/** As mensagens, das mais novas para as mais antigas, em páginas pelo `nextCursor`. */
export function useMensagens(id: string) {
  return useInfiniteQuery({
    queryKey: chaveDasMensagens(id),
    queryFn: ({ pageParam, signal }) =>
      api<PaginaDeMensagens>(`${RAIZ}/${id}/messages?${comCursor(pageParam)}`, { signal }),
    initialPageParam: null as string | null,
    getNextPageParam: (ultima) => ultima.nextCursor,
    select: useJuntarPaginas(),
  })
}

/** Carrega as páginas até essa mensagem. Devolve se ela está em cache no fim. */
export async function carregarAte(
  queryClient: QueryClient,
  id: string,
  mensagemId: string,
): Promise<boolean> {
  const chave = chaveDasMensagens(id)
  // Uma página mais antiga chegando ao mesmo tempo entraria repetida.
  await queryClient.cancelQueries({ queryKey: chave })
  for (;;) {
    const antes = queryClient.getQueryData<MensagensEmCache>(chave)
    if (!antes) return false
    if (antes.pages.some((p) => p.items.some((m) => m.id === mensagemId))) return true
    const cursor = antes.pages.at(-1)?.nextCursor ?? null
    if (!cursor) return false
    const pagina = await api<PaginaDeMensagens>(
      `${RAIZ}/${id}/messages?${comCursor(cursor)}&until=${mensagemId}`,
    )
    queryClient.setQueryData<MensagensEmCache>(chave, (cache) =>
      cache && cache.pages.at(-1)?.nextCursor === cursor
        ? { pages: [...cache.pages, pagina], pageParams: [...cache.pageParams, cursor] }
        : cache,
    )
  }
}

/** As fixadas, a fixada por último primeiro. */
export function useFixadas(id: string) {
  const apelidos = useApelidos()
  return useQuery({
    queryKey: chaveDasFixadas(id),
    queryFn: ({ signal }) => api<Mensagem[]>(`${RAIZ}/${id}/messages/pinned`, { signal }),
    select: useCallback(
      (lista: Mensagem[]) => lista.map((m) => mensagemComApelidos(m, apelidos)),
      [apelidos],
    ),
  })
}

/** O menor texto que a API procura. */
export const BUSCA_MINIMA = 2
export const BUSCA_MAXIMA = 100

export function useBuscaNasMensagens(id: string, texto: string) {
  return useInfiniteQuery({
    queryKey: [...chaveDaBusca(id), texto],
    queryFn: ({ pageParam, signal }) =>
      api<PaginaDeMensagens>(
        `${RAIZ}/${id}/messages/search?search=${encodeURIComponent(texto)}&${comCursor(pageParam)}`,
        { signal },
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (ultima) => ultima.nextCursor,
    enabled: texto.length >= BUSCA_MINIMA,
    gcTime: 0,
    select: useJuntarPaginas(),
  })
}

export function useParaMandar(id: string) {
  return useQuery({
    queryKey: [...chaveDasConversas, 'cartoes', id],
    queryFn: ({ signal }) => api<ParaMandar>(`${RAIZ}/${id}/cards`, { signal }),
    // A rolagem que acabei de fazer tem que estar lá.
    staleTime: 0,
    gcTime: 0,
  })
}

/** A conversa com esse amigo (criada na hora, se é a primeira vez). */
export async function abrirConversaCom(
  queryClient: QueryClient,
  userId: string,
): Promise<Conversa> {
  const conversa = await api<Conversa>(`${RAIZ}/direct`, { method: 'POST', body: { userId } })
  queryClient.setQueryData(chaveDaConversa(conversa.id), conversa)
  return conversa
}

/** @param imagePath O path da foto que já subiu (tipo `group`), ou null. */
export function criarGrupo(
  name: string,
  userIds: string[],
  imagePath: string | null,
): Promise<Conversa> {
  return api<Conversa>(`${RAIZ}/groups`, { method: 'POST', body: { name, userIds, imagePath } })
}

/** Com `null`, o grupo fica sem foto. */
export function trocarFotoDoGrupo(id: string, path: string | null): Promise<Conversa> {
  return api<Conversa>(`${RAIZ}/${id}/image`, { method: 'PUT', body: { path } })
}

/** Só para mim: as mensagens novas param de avisar, menos as que me mencionam. */
export function silenciarConversa(id: string, muted: boolean): Promise<Conversa> {
  return api<Conversa>(`${RAIZ}/${id}/mute`, { method: 'PUT', body: { muted } })
}

export function renomearGrupo(id: string, name: string): Promise<Conversa> {
  return api<Conversa>(`${RAIZ}/${id}`, { method: 'PUT', body: { name } })
}

export function excluirGrupo(id: string): Promise<void> {
  return api<void>(`${RAIZ}/${id}`, { method: 'DELETE' })
}

export function adicionarAoGrupo(id: string, userIds: string[]): Promise<Conversa> {
  return api<Conversa>(`${RAIZ}/${id}/members`, { method: 'POST', body: { userIds } })
}

/** Com o próprio id, sai do grupo. */
export function tirarDoGrupo(id: string, userId: string): Promise<void> {
  return api<void>(`${RAIZ}/${id}/members/${userId}`, { method: 'DELETE' })
}

export function apagarMensagem(id: string, mensagemId: string): Promise<void> {
  return api<void>(`${RAIZ}/${id}/messages/${mensagemId}`, { method: 'DELETE' })
}

export function editarMensagem(id: string, mensagemId: string, text: string): Promise<Mensagem> {
  return api<Mensagem>(`${RAIZ}/${id}/messages/${mensagemId}`, { method: 'PUT', body: { text } })
}

/** Com `null`, tira a minha reação. */
export function reagir(id: string, mensagemId: string, emoji: string | null): Promise<Mensagem> {
  return api<Mensagem>(`${RAIZ}/${id}/messages/${mensagemId}/reaction`, {
    method: 'PUT',
    body: { emoji },
  })
}

export function fixarMensagem(id: string, mensagemId: string, pinned: boolean): Promise<Mensagem> {
  return api<Mensagem>(`${RAIZ}/${id}/messages/${mensagemId}/pin`, {
    method: 'PUT',
    body: { pinned },
  })
}

/** Com `null`, tira a minha resposta daquela data. */
export function votar(
  id: string,
  mensagemId: string,
  option: number,
  answer: RespostaDaVotacao | null,
): Promise<Mensagem> {
  return api<Mensagem>(`${RAIZ}/${id}/messages/${mensagemId}/vote`, {
    method: 'PUT',
    body: { option, answer },
  })
}

/** Só quem abriu a votação ou o mestre. */
export function encerrarVotacao(
  id: string,
  mensagemId: string,
  closed: boolean,
): Promise<Mensagem> {
  return api<Mensagem>(`${RAIZ}/${id}/messages/${mensagemId}/poll`, {
    method: 'PUT',
    body: { closed },
  })
}

/** Põe em cache a conversa que a API devolveu. */
export function guardarConversa(queryClient: QueryClient, conversa: Conversa) {
  queryClient.setQueryData<Conversa>(chaveDaConversa(conversa.id), (c) => c && conversa)
  queryClient.setQueryData<Conversa[]>(chaveDaLista, (lista) =>
    lista ? porAtividade([conversa, ...lista.filter((c) => c.id !== conversa.id)]) : lista,
  )
}

/** Tira do cache a conversa que acabou (ou de que a pessoa saiu). */
export function esquecerConversa(queryClient: QueryClient, id: string) {
  queryClient.setQueryData<Conversa[]>(chaveDaLista, (lista) => lista?.filter((c) => c.id !== id))
  queryClient.removeQueries({ queryKey: chaveDaConversa(id) })
  queryClient.removeQueries({ queryKey: chaveDasMensagens(id) })
  queryClient.removeQueries({ queryKey: chaveDasFixadas(id) })
}

const porAtividade = (lista: Conversa[]) =>
  [...lista].sort((a, b) => Date.parse(b.activityAt) - Date.parse(a.activityAt))

/** Muda a conversa onde ela estiver em cache; devolve se estava na lista. */
function mudarConversa(
  queryClient: QueryClient,
  id: string,
  mudar: (conversa: Conversa) => Conversa,
): boolean {
  const naLista = !!queryClient.getQueryData<Conversa[]>(chaveDaLista)?.some((c) => c.id === id)
  if (naLista) {
    queryClient.setQueryData<Conversa[]>(chaveDaLista, (lista) =>
      lista ? porAtividade(lista.map((c) => (c.id === id ? mudar(c) : c))) : lista,
    )
  }
  queryClient.setQueryData<Conversa>(chaveDaConversa(id), (c) => (c ? mudar(c) : c))
  return naLista
}

function porMensagem(queryClient: QueryClient, id: string, mensagem: Mensagem) {
  queryClient.setQueryData<MensagensEmCache>(chaveDasMensagens(id), (antes) => {
    const primeira = antes?.pages[0]
    if (!antes || !primeira) return antes
    if (antes.pages.some((p) => p.items.some((m) => m.id === mensagem.id))) return antes
    return {
      ...antes,
      pages: [{ ...primeira, items: [mensagem, ...primeira.items] }, ...antes.pages.slice(1)],
    }
  })
}

/** Muda uma mensagem em cache e o trecho dela nas respostas. */
function mudarMensagem(
  queryClient: QueryClient,
  id: string,
  mensagemId: string,
  mudar: (m: Mensagem) => Mensagem,
  citacao: Partial<Citacao>,
) {
  const aplicar = (m: Mensagem): Mensagem => {
    if (m.id === mensagemId) return mudar(m)
    if (m.replyTo?.id === mensagemId) return { ...m, replyTo: { ...m.replyTo, ...citacao } }
    return m
  }
  queryClient.setQueryData<MensagensEmCache>(chaveDasMensagens(id), (antes) =>
    antes
      ? { ...antes, pages: antes.pages.map((p) => ({ ...p, items: p.items.map(aplicar) })) }
      : antes,
  )
  mudarConversa(queryClient, id, (c) => ({
    ...c,
    lastMessage: c.lastMessage && aplicar(c.lastMessage),
  }))
  void queryClient.invalidateQueries({ queryKey: chaveDaBusca(id) })
}

export function marcarApagada(queryClient: QueryClient, id: string, mensagemId: string) {
  mudarMensagem(
    queryClient,
    id,
    mensagemId,
    (m) => ({
      ...m,
      text: '',
      image: null,
      card: null,
      replyTo: null,
      mentions: [],
      reactions: [],
      editedAt: null,
      pinnedAt: null,
      poll: null,
      isDeleted: true,
    }),
    { text: '', hasImage: false, cardType: null, isDeleted: true },
  )
  tirarDasFixadas(queryClient, id, mensagemId)
}

const tirarDasFixadas = (queryClient: QueryClient, id: string, mensagemId: string) =>
  queryClient.setQueryData<Mensagem[]>(chaveDasFixadas(id), (lista) =>
    lista?.filter((m) => m.id !== mensagemId),
  )

/** A mensagem editada, fixada ou com outra reação, como a API devolveu. */
export function trocarMensagem(queryClient: QueryClient, id: string, nova: Mensagem) {
  mudarMensagem(queryClient, id, nova.id, () => nova, { text: nova.text })
  if (!nova.pinnedAt) {
    tirarDasFixadas(queryClient, id, nova.id)
    return
  }
  queryClient.setQueryData<Mensagem[]>(
    chaveDasFixadas(id),
    (lista) =>
      lista &&
      [nova, ...lista.filter((m) => m.id !== nova.id)].sort(
        (a, b) => Date.parse(b.pinnedAt ?? '') - Date.parse(a.pinnedAt ?? ''),
      ),
  )
}

/** Marca lida até essa mensagem: o contador zera na hora, antes da resposta da API. */
export function lerConversa(queryClient: QueryClient, id: string, ate: Mensagem, meuId: string) {
  fecharAvisoDaConversa(id)
  mudarConversa(queryClient, id, (c) => ({
    ...c,
    unread: 0,
    isNew: false,
    isMentioned: false,
    members: c.members.map((m) => (m.userId === meuId ? { ...m, readUntil: ate.createdAt } : m)),
  }))
  api<void>(`${RAIZ}/${id}/read`, { method: 'POST', body: { messageId: ate.id } }).catch(() => {
    void queryClient.invalidateQueries({ queryKey: chaveDaLista })
  })
}

/** Uma foto pronta para ir, com a prévia (`url`) que vive até ela chegar ou ser descartada. */
export interface FotoParaEnviar extends FotoPronta {
  url: string
}

/** Um cartão escolhido, com o nome para mostrar enquanto ele não chega. */
export interface CartaoParaMandar {
  type: TipoDoCartao
  id: string
  name: string
}

/** O que a caixa de escrever manda. */
export type NovaMensagem = Pick<Envio, 'texto' | 'foto' | 'cartao' | 'datas' | 'resposta'>

/** Uma mensagem que ainda não chegou ao servidor (`erro`: por que não foi). */
export interface Envio {
  chave: number
  texto: string
  foto: FotoParaEnviar | null
  cartao: CartaoParaMandar | null
  /** As datas da votação do melhor dia (ISO), ou null. */
  datas: string[] | null
  /** A mensagem que esta responde. */
  resposta: Mensagem | null
  erro: string | null
}

interface EnviosState {
  /** Por conversa, na ordem em que foram escritas. Fica fora da tela para trocar de conversa sem perder. */
  porConversa: Record<string, Envio[]>
  mudar: (id: string, mudar: (envios: Envio[]) => Envio[]) => void
}

const useEnvios = create<EnviosState>()((set) => ({
  porConversa: {},
  mudar: (id, mudar) =>
    set((s) => ({ porConversa: { ...s.porConversa, [id]: mudar(s.porConversa[id] ?? []) } })),
}))

// Outra conta no mesmo navegador não pode ver o que a anterior deixou sem enviar.
useSessao.subscribe((sessao) => {
  if (sessao.status === 'anonimo') useEnvios.setState({ porConversa: {} })
})

/** O path das fotos que já subiram: tentar de novo não sobe a mesma foto outra vez. */
const subidas = new WeakMap<FotoParaEnviar, string>()

/** Uma rede parada não pode segurar a fila das mensagens para sempre. */
const PRAZO_DA_FOTO_MS = 90_000

async function subirFoto(foto: FotoParaEnviar) {
  const path =
    subidas.get(foto) ??
    (await subirImagem(foto.imagem, 'message', AbortSignal.timeout(PRAZO_DA_FOTO_MS))).path
  subidas.set(foto, path)
  return { path, width: foto.width, height: foto.height }
}

const soltarPrevia = ({ foto }: Envio) => foto && URL.revokeObjectURL(foto.url)

const NENHUM: Envio[] = []
let proximaChave = 1
/** Um envio por vez, para as mensagens chegarem na ordem em que foram escritas. */
let fila: Promise<unknown> = Promise.resolve()
/** Enquanto um envio espera a resposta, o evento da própria mensagem espera aqui (senão ela apareceria duas vezes). */
let enviando = 0
let guardadas: { id: string; mensagem: Mensagem }[] = []

export function useEnviar(id: string) {
  const queryClient = useQueryClient()
  const envios = useEnvios((s) => s.porConversa[id]) ?? NENHUM
  const mudar = useEnvios((s) => s.mudar)

  const mandar = (envio: Envio) => {
    fila = fila.then(async () => {
      enviando++
      try {
        const image = envio.foto && (await subirFoto(envio.foto))
        const mensagem = await api<Mensagem>(`${RAIZ}/${id}/messages`, {
          method: 'POST',
          body: {
            text: envio.texto,
            image,
            card: envio.cartao && { type: envio.cartao.type, id: envio.cartao.id },
            replyToId: envio.resposta?.id ?? null,
            poll: envio.datas && { dates: envio.datas },
          },
        })
        mudar(id, (lista) => lista.filter((e) => e.chave !== envio.chave))
        soltarPrevia(envio)
        porMensagem(queryClient, id, mensagem)
        receberNaLista(queryClient, id, mensagem, mensagem.author.userId)
      } catch (erro) {
        mudar(id, (lista) =>
          lista.map((e) => (e.chave === envio.chave ? { ...e, erro: mensagemDoErro(erro) } : e)),
        )
        // Deixaram de ser amigos ou saiu do grupo: a tela precisa saber.
        if (isApiError(erro) && (erro.status === 403 || erro.status === 404)) {
          void queryClient.invalidateQueries({ queryKey: chaveDasConversas })
        }
      } finally {
        enviando--
        guardadas.forEach((g) => porMensagem(queryClient, g.id, g.mensagem))
        guardadas = []
      }
    })
  }

  return {
    envios,
    enviar: (nova: NovaMensagem) => {
      const envio: Envio = { ...nova, chave: proximaChave++, erro: null }
      mudar(id, (lista) => [...lista, envio])
      mandar(envio)
    },
    tentarDeNovo: (envio: Envio) => {
      mudar(id, (lista) => lista.map((e) => (e.chave === envio.chave ? { ...e, erro: null } : e)))
      mandar(envio)
    },
    desistir: (envio: Envio) => {
      mudar(id, (lista) => lista.filter((e) => e.chave !== envio.chave))
      soltarPrevia(envio)
    },
  }
}

function receberNaLista(
  queryClient: QueryClient,
  id: string,
  mensagem: Mensagem,
  meuId: string | undefined,
) {
  const minha = mensagem.author.userId === meuId
  const estava = mudarConversa(queryClient, id, (c) => {
    // Já estava (a resposta e o evento da mesma mensagem) ou chegou fora de ordem.
    if (c.lastMessage && Date.parse(c.lastMessage.createdAt) >= Date.parse(mensagem.createdAt)) {
      return c
    }
    return {
      ...c,
      lastMessage: mensagem,
      activityAt: mensagem.createdAt,
      unread: minha ? 0 : c.unread + 1,
      isMentioned: !minha && (c.isMentioned || (!!meuId && mensagem.mentions.includes(meuId))),
      // Quem escreve já leu o que veio antes.
      members: c.members.map((m) =>
        m.userId === mensagem.author.userId ? { ...m, readUntil: mensagem.createdAt } : m,
      ),
    }
  })
  // Primeira mensagem da conversa: ela ainda não estava na lista.
  if (!estava) void queryClient.invalidateQueries({ queryKey: chaveDaLista })
}

/** As conversas em tempo real, montado nos providers: a lista, as mensagens em cache e o som. */
export function useConversasAoVivo() {
  const queryClient = useQueryClient()
  const { usuario } = useUsuario()
  const meuId = usuario?.id

  useEventoDoSininho('ConversationMessage', ({ conversationId, message }) => {
    const minha = message.author.userId === meuId
    if (minha && enviando > 0) guardadas.push({ id: conversationId, mensagem: message })
    else porMensagem(queryClient, conversationId, message)
    receberNaLista(queryClient, conversationId, message, meuId)
    const silenciada = queryClient
      .getQueryData<Conversa[]>(chaveDaLista)
      ?.some((c) => c.id === conversationId && c.isMuted)
    const comSom = !silenciada || (!!meuId && message.mentions.includes(meuId))
    if (!minha && comSom && !conversaNaTela(conversationId)) tocarSomDeMensagem()
  })
  useEventoDoSininho('ConversationMessageChanged', ({ conversationId, message }) => {
    trocarMensagem(queryClient, conversationId, message)
  })
  useEventoDoSininho('ConversationMessageDeleted', ({ conversationId, messageId }) => {
    marcarApagada(queryClient, conversationId, messageId)
    // Se ela não estava lida, o contador muda.
    void queryClient.invalidateQueries({ queryKey: chaveDaLista })
  })
  useEventoDoSininho('ConversationRead', ({ conversationId, userId, readUntil }) => {
    mudarConversa(queryClient, conversationId, (c) => ({
      ...c,
      members: c.members.map((m) => (m.userId === userId ? { ...m, readUntil } : m)),
    }))
    // Li em outra aba ou aparelho.
    if (userId === meuId) {
      fecharAvisoDaConversa(conversationId)
      void queryClient.invalidateQueries({ queryKey: chaveDaLista })
    }
  })
  useEventoDoSininho('ConversationChanged', ({ conversationId, action }) => {
    if (action === 'deleted') {
      esquecerConversa(queryClient, conversationId)
      return
    }
    void queryClient.invalidateQueries({ queryKey: chaveDaLista })
    void queryClient.invalidateQueries({ queryKey: chaveDaConversa(conversationId) })
    void queryClient.invalidateQueries({ queryKey: chaveDasMensagens(conversationId) })
    void queryClient.invalidateQueries({ queryKey: chaveDasFixadas(conversationId) })
  })
  // A amizade nova (ou refeita) libera a escrita na conversa que já existia.
  useEventoDoSininho('NotificationCreated', ({ type }) => {
    if (type === 'friend_request_accepted') {
      void queryClient.invalidateQueries({ queryKey: chaveDaLista })
    }
  })
  useReconexaoDoSininho(() => {
    void queryClient.invalidateQueries({ queryKey: chaveDasConversas })
  })
}
