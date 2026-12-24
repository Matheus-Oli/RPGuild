import { Moon, Sun } from 'lucide-react'
import { useTema } from '@/lib/tema'

/** Lua no claro (vai para o escuro), sol no escuro (volta para o claro). */
export function BotaoDeTema({ cor, compacto = false }: { cor: string; compacto?: boolean }) {
  const tema = useTema((s) => s.tema)
  const alternar = useTema((s) => s.alternar)
  const escuro = tema === 'escuro'
  const Icone = escuro ? Sun : Moon

  return (
    <button
      type="button"
      className="botao-tema flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent"
      aria-label={escuro ? 'Usar o modo claro' : 'Usar o modo escuro'}
      title={escuro ? 'Modo claro' : 'Modo escuro'}
      onClick={(e) => alternar(e.currentTarget)}
      style={{ color: cor, transition: 'color 0.4s ease' }}
    >
      <Icone aria-hidden="true" size={compacto ? 20 : 22} strokeWidth={1.8} />
    </button>
  )
}
