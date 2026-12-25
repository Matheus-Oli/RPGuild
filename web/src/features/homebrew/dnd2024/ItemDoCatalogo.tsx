import { ModalDoCatalogo } from '@/features/fichas/sistemas/dnd2024/catalogo/ModalDoCatalogo'
import type { RegistroDoConteudo } from '@/lib/api/conteudo'
import { NOME_MAXIMO_DA_CRIACAO, type CriacaoSalva } from '@/lib/api/homebrew'

/** Deixar na campanha um item do catálogo, como ele é no livro. */
export function ItemDoCatalogo({
  aberto,
  onFechar,
  aoCriar,
}: {
  aberto: boolean
  onFechar: () => void
  aoCriar: (c: CriacaoSalva) => void
}) {
  return (
    <ModalDoCatalogo
      aberto={aberto}
      onFechar={onFechar}
      titulo="Item do catálogo"
      tipos={['equipment', 'magicItem']}
      aoAdicionar={(r) =>
        aoCriar({
          name: r.name.slice(0, NOME_MAXIMO_DA_CRIACAO),
          data: {
            ref: { type: r.type, slug: r.slug, origin: r.origin },
            qty: 1,
            weight:
              r.type === 'equipment'
                ? ((r as RegistroDoConteudo<'equipment'>).data.weightKg ?? 0)
                : 0,
            notes: '',
          },
        })
      }
    />
  )
}
