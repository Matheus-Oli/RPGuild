import { AlertTriangle, Check } from 'lucide-react'
import { useEffect } from 'react'
import { useAvisos } from '@/lib/avisos'
import { cn } from '@/lib/utils'

const DURACAO_MS = 3200

/** Aviso que aparece no canto da tela e some sozinho (fica no layout, vale para todas as telas). */
export function AvisoFlutuante() {
  const texto = useAvisos((s) => s.texto)
  const tom = useAvisos((s) => s.tom)
  const id = useAvisos((s) => s.id)
  const fechar = useAvisos((s) => s.fechar)

  useEffect(() => {
    if (!texto) return
    const t = window.setTimeout(fechar, DURACAO_MS)
    return () => window.clearTimeout(t)
  }, [texto, id, fechar])

  if (!texto) return null

  return (
    <div
      key={id}
      role="status"
      className={cn(
        'aviso-flutuante fixed right-4 bottom-6 left-4 z-[36] flex items-center gap-2.5 rounded-[12px] border bg-papiro px-[18px] py-3.5 shadow-card sm:left-auto lg:right-8 lg:bottom-24',
        tom === 'erro' ? 'border-vinho text-vinho' : 'border-azul-escuro text-azul-escuro',
      )}
    >
      {tom === 'erro' ? (
        <AlertTriangle aria-hidden="true" size={18} strokeWidth={2} className="flex-none" />
      ) : (
        <Check aria-hidden="true" size={18} strokeWidth={2.2} className="flex-none" />
      )}
      <span>{texto}</span>
    </div>
  )
}
