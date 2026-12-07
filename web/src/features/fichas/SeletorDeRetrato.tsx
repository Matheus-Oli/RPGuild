import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react'
import { RETRATO, type ImagemNoForm } from '@/features/campanhas/imagens'
import { usePreviaDaImagem, useSeletorDeImagem } from '@/features/campanhas/useSeletorDeImagem'
import { iniciais } from '@/lib/pessoas'

/** O retrato opcional da ficha nova: a prévia redonda com Escolher, Trocar e Remover. */
export function SeletorDeRetrato({
  retrato,
  aoMudar,
  nome,
}: {
  retrato: ImagemNoForm
  aoMudar: (retrato: ImagemNoForm) => void
  nome: string
}) {
  const seletor = useSeletorDeImagem(RETRATO, aoMudar)
  const previa = usePreviaDaImagem(retrato, null)
  return (
    <div className="nf-quem">
      {seletor.elemento}
      <span className="nf-retrato" aria-hidden="true">
        {previa ? <img src={previa} alt="" /> : iniciais(nome.trim() || '?')}
      </span>
      <div className="nf-retrato-acoes">
        <span className="lb">Retrato (opcional)</span>
        <div className="bj-chips">
          <button type="button" className="bj-link" onClick={seletor.abrir}>
            {previa ? (
              <RefreshCw aria-hidden="true" size={14} strokeWidth={1.8} />
            ) : (
              <ImagePlus aria-hidden="true" size={14} strokeWidth={1.8} />
            )}{' '}
            {previa ? 'Trocar' : 'Escolher imagem'}
          </button>
          {previa && (
            <button type="button" className="bj-link" onClick={() => aoMudar({ tipo: 'removida' })}>
              <Trash2 aria-hidden="true" size={14} strokeWidth={1.8} /> Remover
            </button>
          )}
        </div>
        <span className={seletor.erro ? 'fx-pq text-vinho' : 'fx-pq'}>
          {seletor.erro ?? 'Recortado em quadrado.'}
        </span>
      </div>
    </div>
  )
}
