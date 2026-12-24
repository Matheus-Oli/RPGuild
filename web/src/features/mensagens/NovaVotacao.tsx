import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'

/** Os limites da API. */
const MINIMO_DE_DATAS = 2
const MAXIMO_DE_DATAS = 14

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const doisDigitos = (n: number) => String(n).padStart(2, '0')
/** "2026-12-26": em ordem alfabética, já é a ordem das datas. */
const chaveDoDia = (d: Date) =>
  `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`

interface NovaVotacaoProps {
  aberto: boolean
  aoFechar: () => void
  /** Com as datas em ISO. */
  aoCriar: (datas: string[]) => void
}

/** Escolher no calendário os dias da votação, cada um com a sua hora. */
export function NovaVotacao({ aberto, aoFechar, aoCriar }: NovaVotacaoProps) {
  const hoje = new Date()
  const [mes, setMes] = useState(() => new Date(hoje.getFullYear(), hoje.getMonth(), 1))
  /** A hora de cada dia escolhido. */
  const [horas, setHoras] = useState<Record<string, string>>({})
  const [horaNova, setHoraNova] = useState('20:00')
  const [erro, setErro] = useState<string | null>(null)

  const escolhidos = Object.keys(horas).sort()
  const diasNoMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
  const outroMes = (passo: number) => setMes(new Date(mes.getFullYear(), mes.getMonth() + passo, 1))
  const noMesAtual = mes.getTime() <= hoje.getTime()
  const umAno = new Date(hoje.getFullYear() + 1, hoje.getMonth(), hoje.getDate() - 1)

  const alternar = (dia: string) => {
    setErro(null)
    setHoras(({ [dia]: tirada, ...resto }) => (tirada ? resto : { ...resto, [dia]: horaNova }))
  }

  const criar = (e: FormEvent) => {
    e.preventDefault()
    const datas = escolhidos.map((dia) => new Date(`${dia}T${horas[dia]}`))
    if (datas.some((d) => Number.isNaN(d.getTime()))) return setErro('Informe a hora de cada dia.')
    if (datas.some((d) => d.getTime() <= Date.now()))
      return setErro('Uma das datas já passou. Mude a hora ou tire o dia.')
    aoCriar(datas.map((d) => d.toISOString()))
    setHoras({})
    aoFechar()
  }

  return (
    <Modal aberto={aberto} onFechar={aoFechar} rotuloId="titulo-da-votacao" folha>
      <form className="ms-nova-votacao" onSubmit={criar}>
        <h2 id="titulo-da-votacao">Melhor dia da sessão</h2>
        <FecharModal onClick={aoFechar} />
        <p>Toque nos dias possíveis. Depois, cada um marca quando pode.</p>
        <div className="ms-cal-mes">
          <button
            type="button"
            className="ms-icone"
            aria-label="Mês anterior"
            disabled={noMesAtual}
            onClick={() => outroMes(-1)}
          >
            <ChevronLeft aria-hidden="true" size={20} strokeWidth={1.8} />
          </button>
          <b aria-live="polite">
            {mes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
          </b>
          <button
            type="button"
            className="ms-icone"
            aria-label="Próximo mês"
            disabled={new Date(mes.getFullYear(), mes.getMonth() + 1, 1) > umAno}
            onClick={() => outroMes(1)}
          >
            <ChevronRight aria-hidden="true" size={20} strokeWidth={1.8} />
          </button>
        </div>
        <div className="ms-cal">
          {SEMANA.map((d) => (
            <span key={d} aria-hidden="true">
              {d}
            </span>
          ))}
          {Array.from({ length: diasNoMes }, (_, i) => {
            const data = new Date(mes.getFullYear(), mes.getMonth(), i + 1)
            const dia = chaveDoDia(data)
            const marcado = dia in horas
            return (
              <button
                key={dia}
                type="button"
                className="num"
                aria-pressed={marcado}
                aria-label={data.toLocaleDateString('pt-BR', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
                disabled={
                  dia < chaveDoDia(hoje) ||
                  data > umAno ||
                  (!marcado && escolhidos.length >= MAXIMO_DE_DATAS)
                }
                style={i === 0 ? { gridColumnStart: data.getDay() + 1 } : undefined}
                onClick={() => alternar(dia)}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
        {escolhidos.length > 0 && (
          <ul className="ms-cal-dias">
            {escolhidos.map((dia) => {
              const nome = new Date(`${dia}T12:00`)
                .toLocaleDateString('pt-BR', {
                  weekday: 'short',
                  day: '2-digit',
                  month: '2-digit',
                })
                .replace(/[.,]/g, '')
              return (
                <li key={dia}>
                  <span>{nome}</span>
                  <input
                    type="time"
                    required
                    aria-label={`Hora de ${nome}`}
                    value={horas[dia]}
                    onChange={(e) => {
                      setErro(null)
                      setHoras({ ...horas, [dia]: e.target.value })
                      // O próximo dia começa com a última hora usada.
                      if (e.target.value) setHoraNova(e.target.value)
                    }}
                  />
                  <button
                    type="button"
                    className="ms-icone"
                    aria-label={`Tirar ${nome}`}
                    title="Tirar"
                    onClick={() => alternar(dia)}
                  >
                    <X aria-hidden="true" size={18} strokeWidth={1.8} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
        <Button type="submit" disabled={escolhidos.length < MINIMO_DE_DATAS}>
          {escolhidos.length < MINIMO_DE_DATAS ? 'ESCOLHA PELO MENOS 2 DIAS' : 'ABRIR VOTAÇÃO'}
        </Button>
      </form>
    </Modal>
  )
}
