import { useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, EyeOff, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  apagarClock,
  avancarClock,
  chaveDosClocks,
  ordenarClocks,
  type Clock,
} from '@/lib/api/clocks'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { ModalConfirmar } from '../pagina/ModalConfirmar'
import { ModalDoClock } from './ModalDoClock'
import { RelogioDoClock } from './RelogioDoClock'
import { descricaoDoClock, NOME_DO_TIPO } from './textos'

const PASSOS = [-2, -1, 1, 2]

/**
 * Os Clocks da campanha, cada um com o relógio e as seções. O mestre preenche e apaga (−2 a +2),
 * edita, esconde, reordena e apaga; o jogador só vê (e só os visíveis, que a API já filtra).
 */
export function ListaDeClocks({
  campanhaId,
  clocks,
  mestre,
  compacta,
}: {
  campanhaId: string
  clocks: Clock[]
  mestre: boolean
  /** No card da ficha: relógios menores. */
  compacta?: boolean
}) {
  const queryClient = useQueryClient()
  const [editando, setEditando] = useState<Clock | null>(null)
  const [apagando, setApagando] = useState<Clock | null>(null)
  // O nome continua no texto enquanto o modal fecha.
  const [nomeApagado, setNomeApagado] = useState('')
  const [ocupado, setOcupado] = useState<string | null>(null)

  const trocar = (novo: Clock) =>
    queryClient.setQueryData<Clock[]>(chaveDosClocks(campanhaId), (lista) =>
      lista?.map((c) => (c.id === novo.id ? novo : c)),
    )

  const avancar = async (clock: Clock, delta: number) => {
    setOcupado(clock.id)
    try {
      trocar(await avancarClock(campanhaId, clock.id, delta))
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
    } finally {
      setOcupado(null)
    }
  }

  const mover = async (indice: number, para: number) => {
    const ids = clocks.map((c) => c.id)
    const [tirado] = ids.splice(indice, 1)
    ids.splice(para, 0, tirado)
    setOcupado(tirado)
    try {
      queryClient.setQueryData(chaveDosClocks(campanhaId), await ordenarClocks(campanhaId, ids))
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
    } finally {
      setOcupado(null)
    }
  }

  return (
    <>
      <ul className={cn('ck-lista', compacta && 'compacta')}>
        {clocks.map((clock, i) => {
          const cheio = clock.filled >= clock.sections
          const travado = ocupado === clock.id
          return (
            <li
              key={clock.id}
              className={cn('ck-item', !clock.visibleToPlayers && 'escondido')}
              aria-label={descricaoDoClock(clock)}
            >
              <RelogioDoClock
                secoes={clock.sections}
                preenchidas={clock.filled}
                tipo={clock.type}
              />
              <div className="ck-info">
                <b className="ck-nome">{clock.name}</b>
                <span className="ck-meta">
                  <span className="num">
                    {clock.filled}/{clock.sections}
                  </span>
                  {' · '}
                  {NOME_DO_TIPO[clock.type]}
                  {cheio && <span className="ck-completo">Completo</span>}
                </span>
                {!clock.visibleToPlayers && (
                  <span className="ck-escondido">
                    <EyeOff aria-hidden="true" size={13} strokeWidth={2} /> Só você vê
                  </span>
                )}
              </div>
              {mestre && (
                <div className="ck-acoes">
                  <div className="ck-passos" role="group" aria-label={`Seções de ${clock.name}`}>
                    {PASSOS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        className="ck-passo num"
                        disabled={travado || (d > 0 ? cheio : clock.filled === 0)}
                        title={
                          d > 0
                            ? `Preencher ${d} ${d === 1 ? 'seção' : 'seções'}`
                            : `Apagar ${-d} ${d === -1 ? 'seção' : 'seções'}`
                        }
                        onClick={() => void avancar(clock, d)}
                      >
                        {d > 0 ? `+${d}` : `−${-d}`}
                      </button>
                    ))}
                  </div>
                  <div className="ck-ferramentas">
                    <button
                      type="button"
                      className="ck-ferramenta"
                      disabled={travado || i === 0}
                      aria-label={`Subir ${clock.name}`}
                      title="Subir"
                      onClick={() => void mover(i, i - 1)}
                    >
                      <ArrowUp aria-hidden="true" size={15} strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      className="ck-ferramenta"
                      disabled={travado || i === clocks.length - 1}
                      aria-label={`Descer ${clock.name}`}
                      title="Descer"
                      onClick={() => void mover(i, i + 1)}
                    >
                      <ArrowDown aria-hidden="true" size={15} strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      className="ck-ferramenta"
                      aria-label={`Editar ${clock.name}`}
                      title="Editar"
                      onClick={() => setEditando(clock)}
                    >
                      <Pencil aria-hidden="true" size={15} strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      className="ck-ferramenta perigo"
                      aria-label={`Apagar ${clock.name}`}
                      title="Apagar"
                      onClick={() => {
                        setApagando(clock)
                        setNomeApagado(clock.name)
                      }}
                    >
                      <Trash2 aria-hidden="true" size={15} strokeWidth={1.8} />
                    </button>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {editando && (
        <ModalDoClock campanhaId={campanhaId} clock={editando} onFechar={() => setEditando(null)} />
      )}
      <ModalConfirmar
        aberto={!!apagando}
        onFechar={() => setApagando(null)}
        titulo="Apagar o relógio?"
        texto={`${nomeApagado} some para todos. Não dá para desfazer.`}
        rotulo="APAGAR RELÓGIO"
        onConfirmar={async () => {
          if (!apagando) return
          await apagarClock(campanhaId, apagando.id)
          queryClient.setQueryData<Clock[]>(chaveDosClocks(campanhaId), (lista) =>
            lista?.filter((c) => c.id !== apagando.id),
          )
        }}
      />
    </>
  )
}
