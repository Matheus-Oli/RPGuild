import type { DayCellContentArg } from '@fullcalendar/core'
import ptBrLocale from '@fullcalendar/core/locales/pt-br'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin, { type DateClickArg } from '@fullcalendar/interaction'
import FullCalendar from '@fullcalendar/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import type { Sessao } from '@/lib/api/sessoes'
import { hora } from '@/lib/datas'
import { IconeConflito } from './Icones'
import {
  COR_SEM_MESA,
  TEXTO_DO_ESTADO,
  chaveDoDia,
  estadoDa,
  mesmoDia,
  rotuloDoDia,
  temConflito,
  tituloDoDia,
  tituloDoMes,
  visualDa,
} from './regras'

const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

interface CalendarioMovelProps {
  mes: Date
  diaEscolhido: Date
  porDia: Map<string, Sessao[]>
  cores: Map<string, string>
  onEscolherDia: (dia: Date) => void
  onAnterior: () => void
  onSeguinte: () => void
  onHoje: () => void
  onAbrir: (sessao: Sessao) => void
  /** A legenda ("Minhas mesas" e "Sua resposta"), dentro do "Legenda" que abre e fecha. */
  legenda: ReactNode
}

function ItemDoDia({
  sessao,
  cor,
  i,
  onAbrir,
}: {
  sessao: Sessao
  cor: string
  i: number
  onAbrir: (sessao: Sessao) => void
}) {
  const estado = estadoDa(sessao)
  const visual = visualDa(estado, cor)
  const conflito = temConflito(sessao)
  return (
    <li className="ag-li" style={{ '--i': i } as CSSProperties}>
      <button
        type="button"
        onClick={() => onAbrir(sessao)}
        className="ag-item"
        style={{
          borderColor: visual.borda,
          background: visual.fundo,
          color: visual.texto,
          textDecoration: visual.riscada ? 'line-through' : 'none',
        }}
      >
        <span className="w-[46px] flex-none text-lg font-bold num">
          {hora(new Date(sessao.start))}
        </span>
        <span className="flex min-w-0 flex-auto flex-col gap-0.5 text-left">
          <span className="truncate font-bold">{sessao.title}</span>
          <span className="text-sm opacity-85">
            {TEXTO_DO_ESTADO[estado]}
            {conflito && ' · conflito de horário'}
          </span>
        </span>
        {conflito && (
          <span
            role="img"
            aria-label="Conflito de horário"
            className="flex flex-none"
            style={{ color: visual.alerta }}
          >
            <IconeConflito tamanho={20} />
          </span>
        )}
      </button>
    </li>
  )
}

/**
 * O mês do celular (o AgendaMobile do protótipo): a grade com um ponto por sessão (até 3, na cor
 * da mesa), a lista do dia escolhido abaixo e a legenda recolhida.
 */
export function CalendarioMovel({
  mes,
  diaEscolhido,
  porDia,
  cores,
  onEscolherDia,
  onAnterior,
  onSeguinte,
  onHoje,
  onAbrir,
  legenda,
}: CalendarioMovelProps) {
  const calendario = useRef<FullCalendar>(null)

  useEffect(() => {
    calendario.current?.getApi().gotoDate(mes)
  }, [mes])

  const doDia = porDia.get(chaveDoDia(diaEscolhido)) ?? []

  return (
    <section aria-label="Calendário" className="ag-m flex flex-col gap-3.5">
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Mês anterior" onClick={onAnterior} className="ag-seta">
          <ChevronLeft aria-hidden="true" size={20} strokeWidth={1.6} />
        </button>
        <h2
          aria-live="polite"
          className="m-0 flex-auto text-center font-cinzel text-[19px] font-bold text-azul-escuro"
        >
          {tituloDoMes(mes)}
        </h2>
        <button type="button" aria-label="Próximo mês" onClick={onSeguinte} className="ag-seta">
          <ChevronRight aria-hidden="true" size={20} strokeWidth={1.6} />
        </button>
        <button type="button" onClick={onHoje} className="ag-hoje">
          Hoje
        </button>
      </div>

      <div
        className="rounded-[18px] border bg-[rgb(var(--papiro-rgb)/0.88)] px-2 pt-2.5 pb-3"
        data-tour="agenda-mes"
      >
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
          navLinks
          navLinkDayClick={(dia) => onEscolherDia(dia)}
          dateClick={(arg: DateClickArg) => onEscolherDia(arg.date)}
          dayHeaderContent={(arg) => LETRAS[arg.dow]}
          dayCellClassNames={(arg) => (mesmoDia(arg.date, diaEscolhido) ? ['marcado'] : [])}
          dayCellContent={(arg: DayCellContentArg) => {
            const sessoes = porDia.get(chaveDoDia(arg.date)) ?? []
            return (
              <span className="ag-dia" aria-label={rotuloDoDia(arg.date, sessoes.length)}>
                <span className="ag-n num">{arg.date.getDate()}</span>
                <span className="ag-pontos" aria-hidden="true">
                  {sessoes.slice(0, 3).map((s) => (
                    <span
                      key={s.id}
                      style={{
                        background: visualDa(estadoDa(s), cores.get(s.campaign.id) ?? COR_SEM_MESA)
                          .ponto,
                      }}
                    />
                  ))}
                </span>
              </span>
            )
          }}
        />
      </div>

      <div className="flex flex-col gap-2.5">
        <h3 className="mx-0.5 mt-1 mb-0 font-cinzel text-[17px] font-bold">
          {tituloDoDia(diaEscolhido)}
        </h3>
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {doDia.map((s, i) => (
            <ItemDoDia
              key={s.id}
              sessao={s}
              cor={cores.get(s.campaign.id) ?? COR_SEM_MESA}
              i={i}
              onAbrir={onAbrir}
            />
          ))}
          {doDia.length === 0 && (
            <li className="rounded-[14px] border border-dashed border-[rgb(var(--tinta-rgb)/0.25)] p-[18px] text-center text-[rgb(var(--tinta-rgb)/0.65)]">
              Nenhuma sessão neste dia.
            </li>
          )}
        </ul>
      </div>

      <details className="ag-leg" data-tour="agenda-legenda">
        <summary>Legenda</summary>
        <div className="flex flex-col gap-[18px] pt-3.5">{legenda}</div>
      </details>
    </section>
  )
}
