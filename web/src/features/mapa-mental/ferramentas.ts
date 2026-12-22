import {
  Frame,
  Hand,
  MessageSquarePlus,
  Pencil,
  Shapes,
  Spline,
  SquareDashedMousePointer,
  StickyNote,
  Type,
  type LucideIcon,
} from 'lucide-react'
import type { Ferramenta } from './useCriarNoQuadro'

export const FERRAMENTAS: { id: Ferramenta; icone: LucideIcon; nome: string; tecla: string }[] = [
  { id: 'mover', icone: Hand, nome: 'Mover', tecla: 'V' },
  { id: 'selecionar', icone: SquareDashedMousePointer, nome: 'Selecionar vários', tecla: 'S' },
  { id: 'card', icone: StickyNote, nome: 'Card', tecla: 'C' },
  { id: 'texto', icone: Type, nome: 'Texto', tecla: 'T' },
  { id: 'forma', icone: Shapes, nome: 'Forma', tecla: 'F' },
  { id: 'ligar', icone: Spline, nome: 'Ligar dois itens', tecla: 'L' },
  { id: 'desenho', icone: Pencil, nome: 'Desenhar à mão', tecla: 'D' },
  { id: 'moldura', icone: Frame, nome: 'Moldura', tecla: 'M' },
  { id: 'comentario', icone: MessageSquarePlus, nome: 'Comentar', tecla: 'B' },
]
