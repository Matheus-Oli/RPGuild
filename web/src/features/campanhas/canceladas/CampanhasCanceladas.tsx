import { CalendarX2 } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { linkDaCancelada, useCampanhasCanceladas } from '@/lib/api/campanhasCanceladas'
import { diaDoMes } from '@/lib/datas'

/** No topo da grade: as campanhas canceladas em que ainda dá para guardar alguma coisa. */
export function CampanhasCanceladas() {
  const { data } = useCampanhasCanceladas()
  if (!data?.length) return null
  return (
    <div className="mb-8 flex flex-col gap-3 max-lg:mb-6">
      {data.map((c) => (
        <div
          key={c.id}
          className="camp-entra flex flex-wrap items-center gap-4 rounded-[18px] border bg-papiro px-5 py-4 max-lg:gap-3 max-lg:px-4"
        >
          <CalendarX2 aria-hidden="true" size={22} strokeWidth={1.6} className="flex-none" />
          <div className="min-w-0 flex-[1_1_240px]">
            <div className="font-semibold [overflow-wrap:anywhere]">{c.name} foi cancelada</div>
            <div className="text-[15px] leading-5 text-muted-foreground">
              Você pode guardar o que era seu até {diaDoMes(c.deadline)}.
            </div>
          </div>
          <Button asChild size="linha" className="max-lg:w-full">
            <Link to={linkDaCancelada(c.id)}>VER E GUARDAR</Link>
          </Button>
        </div>
      ))}
    </div>
  )
}
