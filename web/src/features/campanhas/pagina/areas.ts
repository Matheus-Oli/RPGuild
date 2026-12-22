import {
  Armchair,
  FileText,
  Map,
  Music,
  Network,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { IdDaSecao } from './secoes'

export type IdDaArea = 'mesa' | 'mapa' | 'mental' | 'documentos' | 'grupo' | 'musica' | 'config'
export type IdDaArea = 'mesa' | 'grupo' | 'documentos' | 'mental' | 'musica' | 'mapa'

export interface AreaDaCampanha {
  id: IdDaArea
  titulo: string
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
    secoes: ['jogadores', 'fichas', 'itens', 'veiculos'],
  },
  { id: 'documentos', titulo: 'Documentos', icone: FileText, secoes: ['documentos'] },
  { id: 'mental', titulo: 'Mapa mental', icone: Network, secoes: ['mapas-mentais'] },
  { id: 'musica', titulo: 'Música', icone: Music, secoes: ['musicas'] },
  // Só para o mestre. Mostra uma parte por vez; no celular é uma tela cheia, fora da barra de baixo.
  {
    id: 'config',
    titulo: 'Configurações',
    icone: Settings,
    secoes: ['cf-dados', 'cf-secoes', 'cf-regras', 'cf-jogadores', 'cf-excluir'],
  },
  { id: 'mapa', titulo: 'Mapa', icone: Map, secoes: ['mapa'] },
]

export const areaDaSecao = (id: IdDaSecao): IdDaArea =>
  AREAS.find((a) => a.secoes.includes(id))?.id ?? 'mesa'
