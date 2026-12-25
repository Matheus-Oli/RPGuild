import { Flag } from 'lucide-react'
import { useState } from 'react'
import type { OpcaoDoCartao } from '@/features/homebrew/CartaoDaCriacao'
import type { ItemDaOficina } from '@/lib/api/oficina'
import { ModalDenunciar } from './ModalDenunciar'

/** O "Denunciar" do menu ⋯ dos cartões de outras pessoas, e o modal dele. */
export function useDenunciar() {
  const [item, setItem] = useState<ItemDaOficina | null>(null)
  return {
    /** Vazio na minha criação e na que eu já denunciei. */
    menuDe: (i: ItemDaOficina): OpcaoDoCartao[] =>
      i.isMine || i.isReported
        ? []
        : [{ rotulo: 'Denunciar', Icone: Flag, perigo: true, aoEscolher: () => setItem(i) }],
    modalDeDenuncia: item && <ModalDenunciar item={item} onFechar={() => setItem(null)} />,
  }
}
