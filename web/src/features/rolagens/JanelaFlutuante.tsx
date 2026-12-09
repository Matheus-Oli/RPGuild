import { Maximize2, Minimize2, MoveDiagonal2 } from 'lucide-react'
import { useMarcarTourVisto, useToursVistos } from '@/lib/api/tours'

/** A dica conta como um "tour" na API: vista uma vez, some em todas as janelas e aparelhos. */
const DICA = { tour: 'floating_windows', version: 1 } as const

/**
 * Na primeira vez que uma janela flutuante abre (a bandeja, os documentos e o mapa): como mover,
 * mudar o tamanho e maximizar. "Entendi" grava na conta, e ela não aparece mais em janela nenhuma.
 */
export function DicaDaJanela() {
  const vistos = useToursVistos()
  const marcar = useMarcarTourVisto()
  const vista = vistos.data?.some((v) => v.tour === DICA.tour && v.version >= DICA.version)
  if (!vistos.isSuccess || vista || marcar.isSuccess) return null
  return (
    <div className="bj-dica" role="note">
      <MoveDiagonal2 aria-hidden="true" size={18} strokeWidth={1.8} />
      <span>
        <b>Esta janela é sua.</b> Arraste pelo título para mover e pelas bordas para mudar o
        tamanho. Para ocupar a tela toda, use o botão de maximizar ou dê dois cliques no título.
      </span>
      <button
        type="button"
        className="bj-link"
        disabled={marcar.isPending}
        onClick={() => marcar.mutate(DICA)}
      >
        Entendi
      </button>
    </div>
  )
}

/** O botão do cabeçalho que maximiza a janela ou volta para o tamanho de antes. */
export function BotaoMaximizar({
  maximizada,
  onAlternar,
}: {
  maximizada: boolean
  onAlternar: () => void
}) {
  const rotulo = maximizada ? 'Voltar ao tamanho anterior' : 'Maximizar'
  return (
    <button
      type="button"
      className="bj-x"
      aria-pressed={maximizada}
      aria-label={rotulo}
      title={`${rotulo} (ou dois cliques no título)`}
      onClick={onAlternar}
    >
      {maximizada ? (
        <Minimize2 aria-hidden="true" size={18} strokeWidth={1.8} />
      ) : (
        <Maximize2 aria-hidden="true" size={18} strokeWidth={1.8} />
      )}
    </button>
  )
}
