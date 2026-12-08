import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FormatoDaImagem, ImagemNoForm } from './imagens'
import { usePreviaDaImagem, useSeletorDeImagem } from './useSeletorDeImagem'

interface EscolherImagemProps {
  rotulo: string
  dica: string
  formato: FormatoDaImagem
  estado: ImagemNoForm
  urlSalva?: string | null
  onMudar: (estado: ImagemNoForm) => void
  className?: string
}

/** Campo de imagem do modal "Nova campanha": a caixa tracejada ou a prévia com trocar e remover. */
export function EscolherImagem({
  rotulo,
  dica,
  formato,
  estado,
  urlSalva = null,
  onMudar,
  className,
}: EscolherImagemProps) {
  const seletor = useSeletorDeImagem(formato, onMudar)
  const previa = usePreviaDaImagem(estado, urlSalva)

  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <span className="font-semibold">{rotulo}</span>
      {seletor.elemento}
      {previa ? (
        <div className="relative h-[140px] overflow-hidden rounded-[14px] border lg:h-[160px]">
          <img src={previa} alt="" className="size-full object-cover" />
          <div className="absolute right-2 bottom-2 flex gap-1.5">
            <button type="button" className="nc-img-acao" onClick={seletor.abrir}>
              <RefreshCw aria-hidden="true" size={14} strokeWidth={1.8} /> Trocar
            </button>
            <button
              type="button"
              className="nc-img-acao"
              aria-label={`Remover ${rotulo.toLowerCase()}`}
              onClick={() => onMudar({ tipo: 'removida' })}
            >
              <Trash2 aria-hidden="true" size={14} strokeWidth={1.8} />
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="nc-img-vazia" onClick={seletor.abrir}>
          <ImagePlus aria-hidden="true" size={24} strokeWidth={1.5} />
          <span>Escolher imagem</span>
        </button>
      )}
      <span
        className={cn(
          'text-[15px] leading-5',
          seletor.erro ? 'text-vinho' : 'text-muted-foreground',
        )}
      >
        {seletor.erro ?? dica}
      </span>
    </div>
  )
}
