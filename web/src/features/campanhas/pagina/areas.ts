import {
  Armchair,
  FileText,
  Map,
  MessageCircle,
  Music,
  Network,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { IdDaSecao } from './secoes'

export type IdDaArea =
  'mesa' | 'grupo' | 'chat' | 'documentos' | 'mental' | 'musica' | 'mapa' | 'config'

export interface AreaDaCampanha {
  id: IdDaArea
  titulo: string
  /** Na barra do celular, quando ela tem itens demais para o nome inteiro. */
  curto?: string
  icone: LucideIcon
  /** As seções que a área mostra, de cima para baixo. */
  secoes: IdDaSecao[]
}

/** As áreas do menu lateral e da barra do celular, na ordem em que aparecem. A página mostra uma por vez. */
export const AREAS: AreaDaCampanha[] = [
  {
    id: 'mesa',
    titulo: 'Mesa',
    icone: Armchair,
    secoes: ['visao', 'sessoes', 'rolagens', 'clocks'],
  },
  {
    id: 'grupo',
    titulo: 'Grupo',
    icone: Users,
    secoes: ['jogadores', 'fichas', 'homebrew', 'itens', 'veiculos'],
  },
  // Só com o chat ligado (ele vem ligado; o mestre desliga em Configurações, Seções).
  { id: 'chat', titulo: 'Chat', icone: MessageCircle, secoes: ['chat'] },
  {
    id: 'documentos',
    titulo: 'Documentos',
    curto: 'Docs',
    icone: FileText,
    secoes: ['documentos'],
  },
  {
    id: 'mental',
    titulo: 'Mapa mental',
    curto: 'Mental',
    icone: Network,
    secoes: ['mapas-mentais'],
  },
  { id: 'musica', titulo: 'Música', icone: Music, secoes: ['musicas'] },
  { id: 'mapa', titulo: 'Mapa', icone: Map, secoes: ['mapa'] },
  // Só para o mestre. Mostra uma parte por vez; no celular é uma tela cheia, fora da barra de baixo.
  {
    id: 'config',
    titulo: 'Configurações',
    icone: Settings,
    secoes: ['cf-dados', 'cf-secoes', 'cf-regras', 'cf-jogadores', 'cf-excluir'],
  },
]

export const areaDaSecao = (id: IdDaSecao): IdDaArea =>
  AREAS.find((a) => a.secoes.includes(id))?.id ?? 'mesa'
