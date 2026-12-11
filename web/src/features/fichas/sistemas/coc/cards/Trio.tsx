import { cn } from '@/lib/utils'
import type { Trio } from '../regras'

/** Metade e um quinto, pequenos, ao lado de um valor (Difícil e Extremo). */
export function MetadeEQuinto({ t, className }: { t: Trio; className?: string }) {
  return (
    <span className={cn('coc-mq num', className)} title="Difícil (metade) · Extremo (um quinto)">
      <span>
        <span className="sr-only">Difícil </span>
        {t.metade}
      </span>
      <span>
        <span className="sr-only">Extremo </span>
        {t.quinto}
      </span>
    </span>
  )
}

/** A caixinha de "marcar para melhorar" (ou qualquer sim/não pequeno da ficha). */
export function Marca({
  ligada,
  aoMudar,
  rotulo,
  editavel,
}: {
  ligada: boolean
  aoMudar: (v: boolean) => void
  rotulo: string
  editavel: boolean
}) {
  return (
    <button
      type="button"
      className="coc-marca"
      aria-pressed={ligada}
      aria-label={rotulo}
      title={rotulo}
      disabled={!editavel}
      onClick={() => aoMudar(!ligada)}
    />
  )
}
