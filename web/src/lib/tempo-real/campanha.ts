import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
} from '@microsoft/signalr'
import { useEffect, useRef } from 'react'
import type { Membro, OpcoesDeRegras, Pessoa, Sistema } from '@/lib/api/campanhas'
import type { MusicaMudou } from '@/lib/api/musicas'
import type { MudancaDoMapaMental } from '@/lib/api/mapasMentais'
import type { AlvoDoConflito, ModoDaBandeja, PedidoDeTeste, Rolagem } from '@/lib/api/rolagens'
import { API_URL } from '@/lib/api/config'
import { useSessao } from '@/lib/api/session'
import { esperaDaTentativa, tokenAtual } from './comum'

/**
 * Os eventos que o `CampaignHub` empurra para quem está com a campanha aberta, com o payload de
 * cada um. Os de fichas, rolagens, bandeja e saída de player ganham o tipo nas telas deles.
 */
export interface EventosDaCampanha {
  MemberChanged: { campaignId: string; type: 'joined' | 'left'; member: Membro }
  CampaignUpdated: {
    id: string
    name: string
    description: string | null
    system: Sistema
    coverUrl: string | null
    bannerUrl: string | null
  }
  CampaignDeleted: { campaignId: string; campaignName: string }
  RuleOptionsChanged: { campaignId: string; ruleOptions: OpcoesDeRegras }
  InvitesChanged: {
    campaignId: string
    action: 'created' | 'accepted' | 'declined' | 'canceled'
    invite: { id: string; status: string; createdAt: string }
  }
  SessionChanged: {
    sessionId: string
    campaignId: string
    type: 'created' | 'updated' | 'invitees' | 'canceled' | 'response'
  }
  DocumentChanged: {
    campaignId: string
    ownerId: string
    itemType: 'folder' | 'document'
    itemId: string
    action: 'created' | 'updated' | 'moved' | 'deleted'
  }
  LeaveRequestChanged: {
    campaignId: string
    requestId: string
    type: 'created' | 'canceled' | 'declined' | 'approved'
  }
  CharacterUpdated: { characterId: string; campaignId: string; patch: unknown; updatedAt: string }
  CharacterDeleted: { characterId: string; campaignId: string }
  /** Um personagem pronto foi ligado, desligado, escolhido ou devolvido; a tela busca de novo. */
  ReadyCharactersChanged: { characterId: string; campaignId: string }
  RollCreated: Rolagem
  RollRevealed: Rolagem
  /** Call of Cthulhu: a rolagem mudou depois de criada (Sorte gasta, ou forçada por outra). */
  RollUpdated: Rolagem
  TrayPresenceChanged: { campaignId: string; users: Pessoa[] }
  TrayModeChanged: { campaignId: string; mode: ModoDaBandeja }
  RollRequestChanged: { rollRequest: PedidoDeTeste }
  /** Fabula Ultima: os alvos do conflito mudaram (sem as defesas escondidas, para os jogadores). */
  TrayTargetsChanged: { campaignId: string; targets: AlvoDoConflito[] }
  /** Fabula Ultima: um Clock mudou (`clockId` null ao reordenar); a tela busca os Clocks de novo. */
  ClockChanged: {
    campaignId: string
    clockId: string | null
    action: 'created' | 'updated' | 'advanced' | 'deleted' | 'reordered'
  }
  /** Fabula Ultima: o estoque de materiais da campanha mudou; a tela busca de novo. */
  MaterialsChanged: {
    campaignId: string
    materialId: string | null
    action: 'created' | 'updated' | 'deleted' | 'moved'
  }
  /** Fabula Ultima: um pedido de fabricação mudou; a tela busca de novo (o mestre vê todos, o jogador os dele). */
  CraftingRequestChanged: {
    campaignId: string
    pedidoId: string
    action: 'created' | 'approved' | 'rejected' | 'canceled'
  }
  /** Fabula Ultima: um Veículo de Grupo (ou o estado dele na batalha) mudou; a tela busca de novo. */
  VehiclesChanged: {
    campaignId: string
    vehicleId: string
    action: 'created' | 'updated' | 'deleted' | 'battle'
  }
  /** Fabula Ultima: o baú de tecnosferas da campanha mudou; a tela busca de novo. */
  TechnospheresChanged: {
    campaignId: string
    esferaId: string | null
    action: 'created' | 'updated' | 'deleted' | 'moved'
  }
  /** D&D: um item que o mestre deixou disponível na campanha mudou; a tela busca de novo. */
  CampaignItemsChanged: {
    campaignId: string
    itemId: string
    action: 'created' | 'updated' | 'deleted'
  }
  /** Call of Cthulhu: uma criação do mestre mudou (escondida, só ele recebe); a tela busca de novo. */
  HomebrewChanged: {
    campaignId: string
    homebrewId: string
    action: 'created' | 'updated' | 'deleted'
  }
  /** O tocador da mesa mudou (o estado novo vem inteiro); com `tracksChanged`, a lista também. */
  MusicChanged: MusicaMudou
  /** Um mapa mental mudou; no `content`, `change` traz os itens, para aplicar sem buscar de novo. */
  MindMapChanged: {
    campaignId: string
    mindMapId: string
    action: 'created' | 'updated' | 'deleted' | 'content' | 'comments'
    change: MudancaDoMapaMental | null
  }
  /** O ponteiro de outra pessoa num mapa mental (`x` e `y` null: saiu do mapa). */
  MindMapCursorMoved: {
    campaignId: string
    mindMapId: string
    userId: string
    x: number | null
    y: number | null
  }
  /** Quem está com um mapa mental aberto mudou: vem a lista inteira, cada pessoa uma vez. */
  MindMapPresenceChanged: { campaignId: string; mindMapId: string; userIds: string[] }
}

export type NomeDoEventoDaCampanha = keyof EventosDaCampanha

const EVENTOS: NomeDoEventoDaCampanha[] = [
  'MemberChanged',
  'CampaignUpdated',
  'CampaignDeleted',
  'RuleOptionsChanged',
  'InvitesChanged',
  'SessionChanged',
  'DocumentChanged',
  'LeaveRequestChanged',
  'CharacterUpdated',
  'CharacterDeleted',
  'ReadyCharactersChanged',
  'RollCreated',
  'RollRevealed',
  'RollUpdated',
  'TrayPresenceChanged',
  'TrayModeChanged',
  'RollRequestChanged',
  'TrayTargetsChanged',
  'ClockChanged',
  'MaterialsChanged',
  'CraftingRequestChanged',
  'TechnospheresChanged',
  'VehiclesChanged',
  'CampaignItemsChanged',
  'HomebrewChanged',
  'MusicChanged',
  'MindMapChanged',
  'MindMapCursorMoved',
  'MindMapPresenceChanged',
]

type Ouvinte = (payload: never) => void
const ouvintes = new Map<NomeDoEventoDaCampanha, Set<Ouvinte>>()

/** As campanhas abertas agora (quantas telas de cada uma estão montadas). */
const abertas = new Map<string, number>()

/** As campanhas com a bandeja da mesa aberta nesta aba. */
const bandejas = new Set<string>()

/** O mapa mental aberto nesta aba. */
let mapaAberto: { campanhaId: string; mapaId: string } | null = null

let conexao: HubConnection | null = null
let novaTentativa = 0

/** Quem quer saber que a conexão voltou (eventos podem ter se perdido no meio). */
const aoReconectar = new Set<() => void>()
/** Já houve uma conexão nesta aba: a próxima (refresh do token, reconexão) é uma volta. */
let jaConectou = false

function avisarReconexao() {
  aoReconectar.forEach((ouvir) => {
    try {
      ouvir()
    } catch (erro) {
      logar('ouvinte da reconexão falhou', erro)
    }
  })
}

/** Falha de conexão não quebra a tela: só aparece no console em desenvolvimento. */
function logar(mensagem: string, erro?: unknown) {
  if (import.meta.env.DEV) console.warn(`[campanha] ${mensagem}`, erro ?? '')
}

/** Entra no grupo da campanha (a conexão nova não está em grupo nenhum). */
function entrarNoGrupo(alvo: HubConnection, campanhaId: string) {
  if (alvo.state !== HubConnectionState.Connected) return
  alvo
    .invoke('JoinCampaign', campanhaId)
    .catch((erro: unknown) => logar(`não entrou na campanha ${campanhaId}`, erro))
  // O hub só aceita o mapa de quem já entrou na campanha.
  if (mapaAberto?.campanhaId === campanhaId) abrirMapaNoHub(alvo, campanhaId, mapaAberto.mapaId)
}

function sairDoGrupo(alvo: HubConnection, campanhaId: string) {
  if (alvo.state !== HubConnectionState.Connected) return
  alvo.invoke('LeaveCampaign', campanhaId).catch((erro: unknown) => logar('erro ao sair', erro))
}

/** Abre a bandeja da campanha nesta conexão (a presença conta por conexão). */
function abrirBandejaNoHub(alvo: HubConnection, campanhaId: string) {
  if (alvo.state !== HubConnectionState.Connected) return
  alvo
    .invoke('OpenTray', campanhaId)
    .catch((erro: unknown) => logar(`não abriu a bandeja de ${campanhaId}`, erro))
}

function fecharBandejaNoHub(alvo: HubConnection, campanhaId: string) {
  if (alvo.state !== HubConnectionState.Connected) return
  alvo.invoke('CloseTray', campanhaId).catch((erro: unknown) => logar('erro ao fechar', erro))
}

function abrirMapaNoHub(alvo: HubConnection, campanhaId: string, mapaId: string) {
  if (alvo.state !== HubConnectionState.Connected) return
  alvo
    .invoke('OpenMindMap', campanhaId, mapaId)
    .catch((erro: unknown) => logar(`não abriu o mapa mental ${mapaId}`, erro))
}

function fecharMapaNoHub(alvo: HubConnection) {
  if (alvo.state !== HubConnectionState.Connected) return
  alvo.invoke('CloseMindMap').catch((erro: unknown) => logar('erro ao fechar o mapa', erro))
}

function entrarEmTodas(alvo: HubConnection) {
  for (const id of abertas.keys()) entrarNoGrupo(alvo, id)
  for (const id of bandejas) abrirBandejaNoHub(alvo, id)
}

function criarConexao(): HubConnection {
  const nova = new HubConnectionBuilder()
    .withUrl(`${API_URL}/hubs/campaign`, { accessTokenFactory: tokenAtual })
    .withAutomaticReconnect({
      nextRetryDelayInMilliseconds: ({ previousRetryCount }) =>
        esperaDaTentativa(previousRetryCount),
    })
    .configureLogging(import.meta.env.DEV ? LogLevel.Warning : LogLevel.None)
    .build()

  for (const nome of EVENTOS) {
    nova.on(nome, (payload: never) => {
      ouvintes.get(nome)?.forEach((ouvir) => {
        try {
          ouvir(payload)
        } catch (erro) {
          logar(`ouvinte de ${nome} falhou`, erro)
        }
      })
    })
  }
  nova.onreconnected(() => {
    entrarEmTodas(nova)
    avisarReconexao()
  })
  return nova
}

async function iniciar(alvo: HubConnection, tentativa = 0): Promise<void> {
  try {
    await alvo.start()
    if (conexao !== alvo) return
    entrarEmTodas(alvo)
    // Conexão nova depois de outra (refresh do token, volta à campanha): algo pode ter mudado.
    if (jaConectou) avisarReconexao()
    jaConectou = true
  } catch (erro) {
    // Se a conexão foi trocada ou fechada no meio (saiu da página, token novo), não tenta de novo.
    if (conexao !== alvo) return
    logar('não conectou; tentando de novo', erro)
    novaTentativa = window.setTimeout(
      () => void iniciar(alvo, tentativa + 1),
      esperaDaTentativa(tentativa + 1),
    )
  }
}

function desconectar() {
  window.clearTimeout(novaTentativa)
  const antiga = conexao
  conexao = null
  if (antiga && antiga.state !== HubConnectionState.Disconnected) {
    antiga.stop().catch((erro: unknown) => logar('erro ao fechar', erro))
  }
}

function abrir(campanhaId: string) {
  const telas = abertas.get(campanhaId) ?? 0
  abertas.set(campanhaId, telas + 1)
  if (!conexao) {
    conexao = criarConexao()
    void iniciar(conexao)
  } else if (telas === 0) {
    entrarNoGrupo(conexao, campanhaId)
  }
}

function fechar(campanhaId: string) {
  const telas = (abertas.get(campanhaId) ?? 1) - 1
  if (telas > 0) {
    abertas.set(campanhaId, telas)
    return
  }
  abertas.delete(campanhaId)
  if (abertas.size === 0) desconectar()
  else if (conexao) sairDoGrupo(conexao, campanhaId)
}

/** Conta aos outros onde está o ponteiro num mapa mental (null: saiu). Perder um aviso não importa. */
export function moverPonteiro(
  campanhaId: string,
  mapaId: string,
  ponto: { x: number; y: number } | null,
) {
  if (conexao?.state !== HubConnectionState.Connected) return
  conexao
    .send('MoveMindMapCursor', campanhaId, mapaId, ponto?.x ?? null, ponto?.y ?? null)
    .catch((erro: unknown) => logar('não mandou o ponteiro', erro))
}

/**
 * Deixa a campanha aberta no `CampaignHub` enquanto o componente estiver montado: abre a conexão
 * (uma só para o site), chama `JoinCampaign` ao conectar e de novo a cada reconexão, e sai do grupo
 * ao desmontar (sem campanha aberta, a conexão fecha). A cada refresh do access token a conexão é
 * trocada por outra com o token novo, como a do sininho.
 */
export function useCampanhaAoVivo(campanhaId: string | undefined) {
  const accessToken = useSessao((s) => s.accessToken)

  useEffect(() => {
    if (!campanhaId || !accessToken) return
    abrir(campanhaId)
    return () => fechar(campanhaId)
  }, [campanhaId, accessToken])
}

/**
 * Deixa a bandeja da mesa aberta no `CampaignHub` (`OpenTray`) enquanto `aberta` for true e o
 * componente estiver montado; fecha (`CloseTray`) ao mudar para false ou desmontar. Depois de
 * reconectar (ou trocar a conexão no refresh do token), a bandeja é aberta de novo. Use junto com
 * `useCampanhaAoVivo` da mesma campanha.
 */
export function useBandejaAoVivoNoHub(campanhaId: string, aberta: boolean) {
  const accessToken = useSessao((s) => s.accessToken)

  useEffect(() => {
    if (!aberta || !accessToken) return
    bandejas.add(campanhaId)
    if (conexao) abrirBandejaNoHub(conexao, campanhaId)
    return () => {
      bandejas.delete(campanhaId)
      if (conexao) fecharBandejaNoHub(conexao, campanhaId)
    }
  }, [campanhaId, aberta, accessToken])
}

/**
 * Conta à mesa que este mapa mental está aberto nesta aba enquanto o componente estiver montado, e
 * de novo a cada reconexão. Use junto com `useCampanhaAoVivo` da mesma campanha.
 */
export function useMapaAbertoNoHub(campanhaId: string, mapaId: string) {
  const accessToken = useSessao((s) => s.accessToken)

  useEffect(() => {
    if (!accessToken) return
    mapaAberto = { campanhaId, mapaId }
    if (conexao) abrirMapaNoHub(conexao, campanhaId, mapaId)
    return () => {
      mapaAberto = null
      if (conexao) fecharMapaNoHub(conexao)
    }
  }, [campanhaId, mapaId, accessToken])
}

/**
 * Chama `callback` quando a conexão com o `CampaignHub` volta (reconexão ou conexão nova depois de
 * outra): os eventos do meio podem ter se perdido, então quem ouve busca o estado de novo.
 */
export function useReconexaoDaCampanha(callback: () => void) {
  const atual = useRef(callback)

  useEffect(() => {
    atual.current = callback
  }, [callback])

  useEffect(() => {
    const ouvir = () => atual.current()
    aoReconectar.add(ouvir)
    return () => {
      aoReconectar.delete(ouvir)
    }
  }, [])
}

/**
 * Ouve um evento do `CampaignHub` enquanto o componente estiver montado. O `callback` pode mudar a
 * cada render: vale sempre o mais recente. Só chegam os eventos das campanhas abertas com
 * `useCampanhaAoVivo` (e os que a API manda direto para o usuário, como os de ficha).
 */
export function useEventoDaCampanha<N extends NomeDoEventoDaCampanha>(
  nome: N,
  callback: (payload: EventosDaCampanha[N]) => void,
) {
  const atual = useRef(callback)

  useEffect(() => {
    atual.current = callback
  }, [callback])

  useEffect(() => {
    const ouvir = (payload: EventosDaCampanha[N]) => atual.current(payload)
    const doEvento = ouvintes.get(nome) ?? new Set<Ouvinte>()
    ouvintes.set(nome, doEvento)
    doEvento.add(ouvir as Ouvinte)
    return () => {
      doEvento.delete(ouvir as Ouvinte)
    }
  }, [nome])
}
