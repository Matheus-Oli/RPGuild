import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query'
import { create } from 'zustand'
import { useEventoDoSininho, useReconexaoDoSininho } from '@/lib/tempo-real/sininho'
import { fecharAvisoDaConversa } from '@/lib/avisosNoAparelho'
import { conversaNaTela, tocarSomDeMensagem } from '@/lib/somDasMensagens'
import type { FotoPronta } from '@/lib/prepararFoto'
import { api } from './client'
import { mensagemDoErro } from './formulario'
import { useUsuario } from './me'
import { isApiError } from './problem'
import { subirImagem } from './uploads'
import { useSessao } from './session'
import type { Pessoa } from './taberna'

/** `text` é de alguém; os outros contam algo que aconteceu no grupo (`text` traz o nome envolvido). */
export type TipoDaMensagem =
  'text' | 'group_created' | 'group_renamed' | 'member_added' | 'member_removed' | 'member_left'

export interface FotoDaMensagem {
  url: string
  width: number
  height: number
}

export interface Mensagem {
  id: string
  author: Pessoa
  type: TipoDaMensagem
  /** Vazio quando a mensagem foi apagada ou é só uma foto. */
  text: string
  image: FotoDaMensagem | null
  isDeleted: boolean
  createdAt: string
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

export const linkDaConversa = (id: string) => `/mensagens/${id}`

export function useConversas() {
  const logado = useSessao((s) => s.status === 'logado')
  return useQuery({
    queryKey: chaveDaLista,
    queryFn: ({ signal }) => api<Conversa[]>(RAIZ, { signal }),
    enabled: logado,
    refetchOnWindowFocus: true,
  })
}

/** Uma conversa: a da lista ou, se ela ainda não tem mensagem (e por isso não está lá), a buscada. */
export function useConversa(id: string) {
  const lista = useConversas()
  const daLista = lista.data?.find((c) => c.id === id)
  const avulsa = useQuery({
    queryKey: chaveDaConversa(id),
    queryFn: ({ signal }) => api<Conversa>(`${RAIZ}/${encodeURIComponent(id)}`, { signal }),
    enabled: !lista.isPending && !daLista,
  })
  return {
    conversa: daLista ?? avulsa.data,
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
  const lista = useConversas()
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
  return useConversas().data?.find((c) => c.campaignId === campanhaId)?.unread ?? 0
}

/** Mensagens não lidas de todas as conversas, mais os grupos novos. */
export function useMensagensNaoLidas(): number {
  const logado = useSessao((s) => s.status === 'logado')
  const { data } = useConversas()
  if (!logado || !data) return 0
  return data.reduce((total, c) => total + naoLidasDe(c), 0)
}

/** Grupos em que me puseram e que ainda não abri, sem mensagem: os únicos que não têm aviso no sininho. */
export function useGruposNovos(): number {
  const logado = useSessao((s) => s.status === 'logado')
  const { data } = useConversas()
  return logado && data ? data.filter((c) => c.isNew && c.unread === 0).length : 0
}

export const naoLidasDe = (c: Conversa) => c.unread || (c.isNew ? 1 : 0)

/** As mensagens, das mais novas para as mais antigas, em páginas pelo `nextCursor`. */
export function useMensagens(id: string) {
  return useInfiniteQuery({
    queryKey: chaveDasMensagens(id),
    queryFn: ({ pageParam, signal }) =>
      api<PaginaDeMensagens>(
        `${RAIZ}/${id}/messages${pageParam ? `?cursor=${encodeURIComponent(pageParam)}` : ''}`,
        { signal },
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (ultima) => ultima.nextCursor,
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

export function criarGrupo(name: string, userIds: string[]): Promise<Conversa> {
  return api<Conversa>(`${RAIZ}/groups`, { method: 'POST', body: { name, userIds } })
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

/** Põe na lista em cache a conversa que a API devolveu. */
export function guardarConversa(queryClient: QueryClient, conversa: Conversa) {
  queryClient.setQueryData<Conversa[]>(chaveDaLista, (lista) =>
    lista ? porAtividade([conversa, ...lista.filter((c) => c.id !== conversa.id)]) : lista,
  )
}

/** Tira do cache a conversa que acabou (ou de que a pessoa saiu). */
export function esquecerConversa(queryClient: QueryClient, id: string) {
  queryClient.setQueryData<Conversa[]>(chaveDaLista, (lista) => lista?.filter((c) => c.id !== id))
  queryClient.removeQueries({ queryKey: chaveDaConversa(id) })
  queryClient.removeQueries({ queryKey: chaveDasMensagens(id) })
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

export function marcarApagada(queryClient: QueryClient, id: string, mensagemId: string) {
  const apagar = (m: Mensagem) =>
    m.id === mensagemId ? { ...m, text: '', image: null, isDeleted: true } : m
  queryClient.setQueryData<MensagensEmCache>(chaveDasMensagens(id), (antes) =>
    antes
      ? { ...antes, pages: antes.pages.map((p) => ({ ...p, items: p.items.map(apagar) })) }
      : antes,
  )
  mudarConversa(queryClient, id, (c) => ({
    ...c,
    lastMessage: c.lastMessage && apagar(c.lastMessage),
  }))
}

/** Marca lida até essa mensagem: o contador zera na hora, antes da resposta da API. */
export function lerConversa(queryClient: QueryClient, id: string, ate: Mensagem, meuId: string) {
  fecharAvisoDaConversa(id)
  mudarConversa(queryClient, id, (c) => ({
    ...c,
    unread: 0,
    isNew: false,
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

/** Uma mensagem que ainda não chegou ao servidor (`erro`: por que não foi). */
export interface Envio {
  chave: number
  texto: string
  foto: FotoParaEnviar | null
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
          body: { text: envio.texto, image },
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
    enviar: (texto: string, foto: FotoParaEnviar | null) => {
      const envio: Envio = { chave: proximaChave++, texto, foto, erro: null }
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
    if (!minha && !conversaNaTela(conversationId)) tocarSomDeMensagem()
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
