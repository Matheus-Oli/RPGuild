import { create } from 'zustand'
import type { Participante } from '@/lib/api/chamada'
import type { Posicao } from '@/lib/useJanelaArrastavel'
import { gravarJson, lerJson } from '@/lib/armazenamento'

/** A voz de outra pessoa: chegando, tentando chegar ou sem conseguir (as tentativas continuam). */
export type EstadoDaLigacao = 'ligando' | 'ligada' | 'sem-conexao'

interface ChamadaState {
  status: 'fora' | 'entrando' | 'dentro'
  campanha: { id: string; name: string } | null
  /** Todos da chamada, inclusive a própria pessoa. */
  participantes: Participante[]
  meuPeerId: string
  mudo: boolean
  /** O fone está desligado: não ouve ninguém (e o microfone fica desligado junto). */
  semSom: boolean
  /** Sem permissão ou sem microfone: só ouve. */
  semMicrofone: boolean
  /** Os `peerId` de quem está falando. */
  falando: ReadonlySet<string>
  /** Por `peerId`, só dos outros. */
  ligacoes: Readonly<Record<string, EstadoDaLigacao>>
  /** O navegador segurou o som até um clique na página. */
  somBloqueado: boolean
  /** A tela da chamada está aberta; fechada, fica a miniatura. */
  expandida: boolean
}

export const FORA: ChamadaState = {
  status: 'fora',
  campanha: null,
  participantes: [],
  meuPeerId: '',
  mudo: false,
  semSom: false,
  semMicrofone: false,
  falando: new Set(),
  ligacoes: {},
  somBloqueado: false,
  expandida: false,
}

/** A chamada de voz em que esta aba está. Quem muda é só `chamada.ts`. */
export const useChamada = create<ChamadaState>()(() => FORA)

/** O chat de voz da chamada em que se está aparece na página (`CartaoDaChamada`). */
export const useCartaoNaTela = create<boolean>()(() => false)

const CHAVE = 'rpguild-voz'

/** Até o dobro, para quem fala baixo. */
export const VOLUME_MAXIMO = 2

/** Uma tecla, com ou sem Ctrl, Alt, Shift. */
export interface Atalho {
  code: string
  ctrl: boolean
  alt: boolean
  shift: boolean
  meta: boolean
  /** Como aparece para a pessoa: "Alt + M". */
  rotulo: string
}

interface Preferencias {
  /** `deviceId`; vazio é o padrão do aparelho. */
  microfone: string
  saida: string
  /** O volume de cada pessoa, de 0 a `VOLUME_MAXIMO`, por `userId`; 1 é o normal. */
  volumes: Record<string, number>
  /** Onde a pessoa soltou a miniatura; null: no canto. */
  lugarDaMiniatura: Posicao | null
  /** A miniatura só com os avatares. */
  soAvatares: boolean
  /** Liga e desliga o microfone; null: sem atalho. */
  atalhoDoMicrofone: Atalho | null
}

/** As escolhas desta pessoa para a chamada: ficam no navegador e valem em todas as campanhas. */
export const usePreferenciasDeVoz = create<Preferencias>()(() => ({
  microfone: '',
  saida: '',
  volumes: {},
  lugarDaMiniatura: null,
  soAvatares: true,
  atalhoDoMicrofone: {
    code: 'KeyM',
    ctrl: false,
    alt: true,
    shift: false,
    meta: false,
    rotulo: 'Alt + M',
  },
  ...lerJson<Partial<Preferencias>>(CHAVE, {}),
}))

export function mudarPreferencias(mudou: Partial<Preferencias>): void {
  usePreferenciasDeVoz.setState(mudou)
  gravarJson(CHAVE, usePreferenciasDeVoz.getState())
}

export const expandirChamada = (expandida: boolean) => useChamada.setState({ expandida })

export const volumeDe = (userId: string) => usePreferenciasDeVoz.getState().volumes[userId] ?? 1
