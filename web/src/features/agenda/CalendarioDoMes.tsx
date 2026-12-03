import type {
  DayCellContentArg,
  EventClickArg,
  EventContentArg,
  EventInput,
} from '@fullcalendar/core'
import ptBrLocale from '@fullcalendar/core/locales/pt-br'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin, { type DateClickArg } from '@fullcalendar/interaction'
import FullCalendar from '@fullcalendar/react'
import { useEffect, useMemo, useRef } from 'react'
import type { Sessao } from '@/lib/api/sessoes'
import { hora, horarioCompletoDaSessao } from '@/lib/datas'
import { IconeConflito, IconeDoEstado } from './Icones'
import {
  COR_SEM_MESA,
  chaveDoDia,
  estadoDa,
  hojeOuDepois,
  numeroDoDia,
  temConflito,
  visualDa,
  type Estado,
  type Visual,
} from './regras'

const SEMANA = ['DOM.', 'SEG.', 'TER.', 'QUA.', 'QUI.', 'SEX.', 'SÁB.']

interface DaSessao {
  sessao: Sessao
  estado: Estado
  visual: Visual
}

/** O conteúdo de cada sessão no dia: o ícone da resposta, o conflito, a hora e o título. */
function Evento({ event }: EventContentArg) {
  const { sessao, estado, visual } = event.extendedProps as DaSessao
  return (
    <span
      className="ag-ev"
      title={`${sessao.title} · ${horarioCompletoDaSessao(sessao.start, sessao.end)}`}
    >
      <IconeDoEstado estado={estado} />
      {temConflito(sessao) && (
        <span
          role="img"
          aria-label="Conflito de horário"
          className="flex"
          style={{ color: visual.alerta }}
        >
          <IconeConflito />
        </span>
      )}
      <span className="flex-none font-bold num">{hora(new Date(sessao.start))}</span>
      <span className="ag-ev-titulo">{sessao.title}</span>
    </span>
  )
}

interface CalendarioDoMesProps {
  mes: Date
  sessoes: Sessao[]
  porDia: Map<string, Sessao[]>
  cores: Map<string, string>
  /** Mestre de alguma campanha: clicar num dia vazio (de hoje em diante) marca sessão nele. */
  podeMarcar: boolean
  onAbrir: (sessao: Sessao) => void
  onMarcarNoDia: (dia: Date) => void
}

/** O mês do PC (FullCalendar, visão mensal): cada sessão na cor da mesa e com a sua resposta. */
export function CalendarioDoMes({
  mes,
  sessoes,
  porDia,
  cores,
  podeMarcar,
  onAbrir,
  onMarcarNoDia,
}: CalendarioDoMesProps) {
  const calendario = useRef<FullCalendar>(null)

  useEffect(() => {
    calendario.current?.getApi().gotoDate(mes)
  }, [mes])

  const eventos = useMemo<EventInput[]>(
    () =>
      sessoes.map((sessao) => {
        const estado = estadoDa(sessao)
        const visual = visualDa(estado, cores.get(sessao.campaign.id) ?? COR_SEM_MESA)
        return {
          id: sessao.id,
          title: sessao.title,
          // Sem o fim: a sessão que atravessa a meia-noite fica só no dia em que começa.
          start: sessao.start,
          backgroundColor: visual.fundo,
          borderColor: visual.borda,
          textColor: visual.texto,
          classNames: visual.riscada ? ['ag-riscada'] : [],
          extendedProps: { sessao, estado, visual } satisfies DaSessao,
        }
      }),
    [sessoes, cores],
  )

  const livre = (dia: Date) => podeMarcar && !porDia.has(chaveDoDia(dia)) && hojeOuDepois(dia)

  return (
    <div className="ag-cal" data-tour="agenda-mes">
      <div className="ag-cal-dentro">
        <FullCalendar
          ref={calendario}
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          initialDate={mes}
          locale={ptBrLocale}
          firstDay={0}
          headerToolbar={false}
          height="auto"
          fixedWeekCount={false}
          dayMaxEvents={3}
          moreLinkContent={(arg) => `+${arg.num}`}
          eventDisplay="block"
          displayEventTime={false}
          defaultTimedEventDuration="00:01"
          eventInteractive
          events={eventos}
          eventContent={(arg) => <Evento {...arg} />}
          eventClick={(arg: EventClickArg) => {
            arg.jsEvent.preventDefault()
            onAbrir((arg.event.extendedProps as DaSessao).sessao)
          }}
          dateClick={(arg: DateClickArg) => {
            if (livre(arg.date)) onMarcarNoDia(arg.date)
          }}
          dayHeaderContent={(arg) => SEMANA[arg.dow]}
          dayCellContent={(arg: DayCellContentArg) => (
            <span className="ag-num num">{numeroDoDia(arg.date)}</span>
          )}
          dayCellClassNames={(arg) => (livre(arg.date) ? ['ag-livre'] : [])}
        />
      </div>
    </div>
  )
}
