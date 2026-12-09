import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useEventoDaCampanha } from '@/lib/tempo-real/campanha'
import { useEventoDoSininho, type Notificacao } from '@/lib/tempo-real/sininho'
import { api } from './client'
import { isApiError } from './problem'
import type { Bandeja } from './rolagens'
import type { Pessoa } from './taberna'

export type { Pessoa }

/** Sistema da campanha (`{slug, name}`). */
export interface Sistema {
  slug: string
  name: string
}

/** `GET /api/systems`: os inativos aparecem como "em breve". */
export interface SistemaDisponivel extends Sistema {
  isActive: boolean
}

export type Papel = 'gm' | 'player'

/** Próxima sessão no card da grade. */
export interface SessaoDoCard {
  id: string
  title: string
  start: string
  end: string
}

/** `GET /api/campaigns`: um card da grade, na ordem do usuário. */
export interface CardDaCampanha {
  id: string
  name: string
  system: Sistema
  role: Papel
  coverUrl: string | null
  gm: Pessoa
  players: Pessoa[]
  nextSession: SessaoDoCard | null
}

export type RespostaDaSessao = 'going' | 'maybe' | 'not_going' | 'pending'

/** Próxima sessão no detalhe, com as respostas dos convidados. */
export interface ProximaSessao extends SessaoDoCard {
  durationMin: number
  responseCounts: { going: number; maybe: number; notGoing: number; pending: number }
  invitees: (Pessoa & { status: RespostaDaSessao })[]
}

/** Item da atividade recente; o front monta a frase pelo `type` e pelo `data`. */
export interface Atividade {
  id: string
  type: string
  /** Nome e nick de quando aconteceu; `userId` null se a pessoa excluiu a conta. */
  author: { userId: string | null; name: string; nick: string; avatarUrl: string | null }
  data: Record<string, unknown>
  createdAt: string
}

/** As regras da mesa que o mestre liga ou desliga. Quem aplica é o front: a API só guarda. */
export interface OpcoesDeRegras {
  /** Deixa rolar 4d6 (descarta o menor) na criação do personagem. */
  allowRolledAbilities: boolean
  /** Deixa rolar o dado de vida ao subir de nível. */
  allowRolledHp: boolean
  /** Regras opcionais ligadas (ainda sem tela: vai e volta como está). */
  optionalRules: string[]
  /** Deixa os jogadores esconderem as próprias rolagens (o mestre sempre vê). A API impõe. */
  allowHiddenRolls: boolean
  /** A época, nos sistemas que a têm (Call of Cthulhu); null ou ausente = a padrão do sistema. */
  era?: Epoca | null
}

/** As épocas do Call of Cthulhu. */
export type Epoca = '1920s' | 'modern'

/** Tudo desligado: o padrão da campanha, e o que vale enquanto o detalhe não chegou. */
export const SEM_OPCOES_DE_REGRAS: OpcoesDeRegras = {
  allowRolledAbilities: false,
  allowRolledHp: false,
  optionalRules: [],
  allowHiddenRolls: true,
}

/** `GET /api/campaigns/{id}` */
export interface DetalheDaCampanha extends Omit<CardDaCampanha, 'nextSession'> {
  nextSession: ProximaSessao | null
  description: string | null
  bannerUrl: string | null
  createdAt: string
  stats: { sessionsPlayed: number; hoursPlayed: number; documents: number }
  lastSession: { sessionId: string; title: string; start: string; summary: string | null } | null
  journal: { id: string; title: string } | null
  recentActivity: Atividade[]
  myLeaveRequest: { id: string; message: string | null; createdAt: string } | null
  tray: Bandeja
  ruleOptions: OpcoesDeRegras
}

/** `GET /api/campaigns/{id}/members`: o mestre primeiro, depois os jogadores. */
export interface Membro extends Pessoa {
  role: Papel
  joinedAt: string
  /** Classe, nível e PV vêm com o Conteúdo D&D; por enquanto, sempre null. */
  character: null
  attendance: { attended: number; total: number } | null
  lastRoll: { description: string; total: number; createdAt: string } | null
}

/** `GET /api/campaigns/{id}/invites`: os pendentes da campanha (só o mestre). */
export interface ConviteEnviado {
  id: string
  invitee: Pessoa
  createdAt: string
}

/** `GET /api/campaign-invites`: os meus convites pendentes. */
export interface MeuConvite {
  id: string
  campaign: { id: string; name: string; system: Sistema; coverUrl: string | null }
  gm: Pessoa
  createdAt: string
}

export type StatusDoConvite = 'pending' | 'accepted' | 'declined' | 'canceled'

/** `GET /api/campaign-invites/{id}` para o convidado e o mestre. */
export interface CardDoConvite {
  id: string
  status: StatusDoConvite
  canRespond: boolean
  campaign: {
    id: string
    name: string
    description: string | null
    system: Sistema
    coverUrl: string | null
    bannerUrl: string | null
  }
  gm: Pessoa
  members: Pessoa[]
  invitedBy: { name: string; nick: string }
  invitee: { nick: string }
  createdAt: string
}

/** O mesmo endpoint para qualquer outro usuário logado: só para quem é o convite. */
export interface ConviteDeOutraPessoa {
  id: string
  canRespond: false
  invitee: { nick: string }
}

export function ehCardCompleto(card: CardDoConvite | ConviteDeOutraPessoa): card is CardDoConvite {
  return 'campaign' in card
}

export interface DadosDaCampanha {
  name: string
  description: string | null
  coverPath: string | null
  bannerPath: string | null
}

export interface NovaCampanha extends DadosDaCampanha {
  system: string
  invitees: string[]
}

export const chaveDasCampanhas = ['campanhas'] as const
export const chaveDaGrade = [...chaveDasCampanhas, 'grade'] as const
export const chaveDosMeusConvites = [...chaveDasCampanhas, 'convites'] as const
export const chaveDaCampanha = (id: string) => ['campanha', id] as const
export const chaveDosMembros = (id: string) => [...chaveDaCampanha(id), 'membros'] as const
export const chaveDosConvitesDaCampanha = (id: string) =>
  [...chaveDaCampanha(id), 'convites'] as const
export const chaveDoConvite = (id: string) => ['convite', id] as const

export function useSistemas() {
  return useQuery({
    queryKey: ['sistemas'],
    queryFn: ({ signal }) => api<SistemaDisponivel[]>('/api/systems', { signal }),
    staleTime: 60 * 60 * 1000,
  })
}

export function useGrade() {
  return useQuery({
    queryKey: chaveDaGrade,
    queryFn: ({ signal }) => api<CardDaCampanha[]>('/api/campaigns', { signal }),
    refetchOnWindowFocus: true,
  })
}

export function useMeusConvites() {
  return useQuery({
    queryKey: chaveDosMeusConvites,
    queryFn: ({ signal }) => api<MeuConvite[]>('/api/campaign-invites', { signal }),
    refetchOnWindowFocus: true,
  })
}

export function useCampanha(id: string, ativo = true) {
  return useQuery({
    queryKey: chaveDaCampanha(id),
    queryFn: ({ signal }) => api<DetalheDaCampanha>(`/api/campaigns/${id}`, { signal }),
    enabled: ativo && !!id,
    refetchOnWindowFocus: true,
  })
}

export function useMembros(id: string, ativo = true) {
  return useQuery({
    queryKey: chaveDosMembros(id),
    queryFn: ({ signal }) => api<Membro[]>(`/api/campaigns/${id}/members`, { signal }),
    enabled: ativo,
    refetchOnWindowFocus: true,
  })
}

export function useConvitesDaCampanha(id: string, ativo: boolean) {
  return useQuery({
    queryKey: chaveDosConvitesDaCampanha(id),
    queryFn: ({ signal }) => api<ConviteEnviado[]>(`/api/campaigns/${id}/invites`, { signal }),
    enabled: ativo,
  })
}

export function useCardDoConvite(id: string, ativo: boolean) {
  return useQuery({
    queryKey: chaveDoConvite(id),
    queryFn: ({ signal }) =>
      api<CardDoConvite | ConviteDeOutraPessoa>(`/api/campaign-invites/${id}`, { signal }),
    enabled: ativo,
  })
}

export function reordenarCampanhas(campaignIds: string[]): Promise<void> {
  return api<void>('/api/campaigns/order', { method: 'PUT', body: { campaignIds } })
}

export function criarCampanha(dados: NovaCampanha): Promise<DetalheDaCampanha> {
  return api<DetalheDaCampanha>('/api/campaigns', { method: 'POST', body: dados })
}

export function editarCampanha(id: string, dados: DadosDaCampanha): Promise<DetalheDaCampanha> {
  return api<DetalheDaCampanha>(`/api/campaigns/${id}`, { method: 'PUT', body: dados })
}

/** Só o mestre. Devolve o detalhe da campanha. */
export function mudarOpcoesDeRegras(
  id: string,
  opcoes: OpcoesDeRegras,
): Promise<DetalheDaCampanha> {
  return api<DetalheDaCampanha>(`/api/campaigns/${id}/rule-options`, {
    method: 'PUT',
    body: opcoes,
  })
}

/**
 * As regras da mesa da campanha, sempre vivas: vêm do detalhe (o TanStack Query de sempre) e
 * `RuleOptionsChanged` o recarrega. Precisa da campanha aberta com `useCampanhaAoVivo`. Enquanto o
 * detalhe não chega, vale `inicial` (se a tela já tem o detalhe) ou tudo desligado.
 */
export function useOpcoesDeRegras(id: string, inicial?: OpcoesDeRegras): OpcoesDeRegras {
  const queryClient = useQueryClient()
  const { data } = useCampanha(id)
  useEventoDaCampanha('RuleOptionsChanged', ({ campaignId, ruleOptions }) => {
    if (campaignId !== id) return
    queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(id), (d) =>
      d ? { ...d, ruleOptions } : d,
    )
    void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(id) })
  })
  return data?.ruleOptions ?? inicial ?? SEM_OPCOES_DE_REGRAS
}

export function excluirCampanha(id: string, confirmName: string, confirmPhrase: string) {
  return api<void>(`/api/campaigns/${id}`, {
    method: 'DELETE',
    body: { confirmName, confirmPhrase },
  })
}

export function convidar(id: string, userIds: string[]): Promise<ConviteEnviado[]> {
  return api<ConviteEnviado[]>(`/api/campaigns/${id}/invites`, {
    method: 'POST',
    body: { userIds },
  })
}

export function cancelarConvite(conviteId: string): Promise<void> {
  return api<void>(`/api/campaign-invites/${conviteId}`, { method: 'DELETE' })
}

export function aceitarConvite(conviteId: string): Promise<void> {
  return api<void>(`/api/campaign-invites/${conviteId}/accept`, { method: 'POST' })
}

export function recusarConvite(conviteId: string): Promise<void> {
  return api<void>(`/api/campaign-invites/${conviteId}/decline`, { method: 'POST' })
}

/** Um recusado da extensão `invitees` do 400/409 dos convites. */
export interface Recusado {
  userId: string
  reason: string
}

const MOTIVOS: Record<string, string> = {
  not_friend: 'não é seu amigo na Taberna',
  gm: 'é o mestre da campanha',
  already_player: 'já está na mesa',
  already_invited: 'já tem um convite pendente',
}

/** O motivo da recusa em texto ("já está na mesa"). */
export function textoDoMotivo(reason: string): string {
  return MOTIVOS[reason] ?? 'não pode ser convidado'
}

/** Os recusados que vieram no erro (`invitees`), ou lista vazia. */
export function recusadosDoErro(erro: unknown): Recusado[] {
  if (!isApiError(erro)) return []
  const lista = erro.problem.invitees
  return Array.isArray(lista) ? (lista as Recusado[]) : []
}

/** Avisos do sininho que mudam a grade (convites, entradas, saídas, edições e sessões). */
const AVISOS_DA_GRADE = new Set([
  'invite_received',
  'invite_accepted',
  'invite_canceled',
  'player_joined',
  'campaign_updated',
  'leave_request_answered',
  'removed_from_campaign',
  'campaign_deleted',
  'session_invite',
  'session_updated',
  'session_canceled',
])

/**
 * Aviso do sininho que muda a grade ou os convites: recarrega as listas de campanhas (a tela
 * aberta busca na hora; o cache fica velho e busca ao abrir). Montado nos providers.
 */
export function useCampanhasAoVivo() {
  const queryClient = useQueryClient()
  const aoAvisar = useCallback(
    (notificacao: Notificacao) => {
      if (AVISOS_DA_GRADE.has(notificacao.type)) {
        void queryClient.invalidateQueries({ queryKey: chaveDasCampanhas })
      }
    },
    [queryClient],
  )
  useEventoDoSininho('NotificationCreated', aoAvisar)
}

/** O que cada pessoa escolhe só para si na campanha (mestre ou jogador). */
export interface MinhasPreferencias {
  /** Usa o visual do sistema da campanha (ex.: o dossiê do Call of Cthulhu). Ligado por padrão. */
  useSystemTheme: boolean
}

export const chaveDasMinhasPreferencias = (id: string) =>
  [...chaveDaCampanha(id), 'minhas-preferencias'] as const

export function useMinhasPreferencias(id: string, ativo = true) {
  return useQuery({
    queryKey: chaveDasMinhasPreferencias(id),
    queryFn: ({ signal }) =>
      api<MinhasPreferencias>(`/api/campaigns/${id}/my-preferences`, { signal }),
    enabled: ativo && !!id,
    staleTime: Infinity,
  })
}

export function mudarMinhasPreferencias(
  id: string,
  preferencias: MinhasPreferencias,
): Promise<MinhasPreferencias> {
  return api<MinhasPreferencias>(`/api/campaigns/${id}/my-preferences`, {
    method: 'PUT',
    body: preferencias,
  })
}
