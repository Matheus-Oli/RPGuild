import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { gradeDoMes, mesmoDia, mesmoMes, tituloDoMes } from './regras'

const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

interface MiniMesProps {
  mes: Date
  hoje: Date
  onAnterior: () => void
  onSeguinte: () => void
}

/** O mês pequeno da lateral (PC): só a navegação e o "hoje" marcado. */
export function MiniMes({ mes, hoje, onAnterior, onSeguinte }: MiniMesProps) {
  const { de, ate } = gradeDoMes(mes)
  const dias: Date[] = []
  for (let d = de; d < ate; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    dias.push(d)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-1">
        <span className="font-cinzel text-[15px] font-bold">{tituloDoMes(mes)}</span>
        <div className="flex gap-0.5">
          <Button
            type="button"
            aria-label="Mês anterior"
            onClick={onAnterior}
            className="size-8 rounded-full p-0"
          >
            <ChevronLeft aria-hidden="true" size={18} strokeWidth={1.6} />
          </Button>
          <Button
            type="button"
            aria-label="Próximo mês"
            onClick={onSeguinte}
            className="size-8 rounded-full p-0"
          >
            <ChevronRight aria-hidden="true" size={18} strokeWidth={1.6} />
          </Button>
        </div>
      </div>
      <div aria-hidden="true" className="grid grid-cols-7 gap-y-0.5 text-center">
        {LETRAS.map((l, i) => (
          <span key={i} className="h-6 text-xs leading-6 font-bold text-muted-foreground">
            {l}
          </span>
        ))}
        {dias.map((d) => {
          const ehHoje = mesmoDia(d, hoje)
          return (
            <span
              key={d.getTime()}
              className={cn(
                'mx-auto flex size-7 items-center justify-center rounded-full text-xs num',
                ehHoje
                  ? 'bg-azul-escuro font-bold text-papiro'
                  : mesmoMes(d, mes)
                    ? 'text-tinta'
                    : 'text-[rgb(var(--tinta-rgb)/0.42)]',
              )}
            >
              {d.getDate()}
            </span>
          )
        })}
      </div>
    </div>
  )
}
