import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { mudarModoDaBandeja, type ModoDaBandeja } from '@/lib/api/rolagens'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'

/** Os modos da mesa, com o texto e a classe do selo do protótipo. */
const MODOS_DA_MESA: { id: ModoDaBandeja; texto: string; classe: string; dica: string }[] = [
  { id: 'free', texto: 'Livre', classe: 'livre', dica: 'Todos rolam quando quiserem.' },
  {
    id: 'only_on_request',
    texto: 'Só quando pedido',
    classe: 'pedido',
    dica: 'Os jogadores só rolam o teste que você pedir.',
  },
  {
    id: 'paused',
    texto: 'Pausada',
    classe: 'pausada',
    dica: 'Ninguém rola (o teste pedido continua valendo).',
  },
]

/** O selo com o modo atual (o texto vai junto da cor), para todos. */
export function SeloDoModo({ modo }: { modo: ModoDaBandeja }) {
  const m = MODOS_DA_MESA.find((x) => x.id === modo) ?? MODOS_DA_MESA[0]
  return (
    <span className={cn('bj-selo', m.classe)} title={`Modo da mesa: ${m.texto}`}>
      <span className="sr-only">Modo da mesa: </span>
      {m.texto}
    </span>
  )
}

/**
 * O seletor do modo (só o mestre): `PUT /api/campaigns/{id}/tray`. Muda na hora no cache (todos
 * os outros recebem o `TrayModeChanged`); se a API recusar, volta e avisa.
 */
export function SeletorDoModo({ campanha }: { campanha: DetalheDaCampanha }) {
  const queryClient = useQueryClient()
  const atual = campanha.tray?.mode ?? 'free'
  const [salvando, setSalvando] = useState(false)

  const colocar = (mode: ModoDaBandeja) =>
    queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(campanha.id), (c) =>
      c?.tray ? { ...c, tray: { ...c.tray, mode } } : c,
    )

  const trocar = async (mode: ModoDaBandeja) => {
    if (mode === atual || salvando) return
    const antes = atual
    colocar(mode)
    setSalvando(true)
    try {
      await mudarModoDaBandeja(campanha.id, mode)
    } catch {
      colocar(antes)
      avisar('Não foi possível trocar o modo da mesa. Tente de novo.', 'erro')
      void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanha.id), exact: true })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="bj-modos-w">
      <span className="lb" id="bj-modos-rotulo">
        Modo da mesa
      </span>
      <div className="bj-modos" role="group" aria-labelledby="bj-modos-rotulo">
        {MODOS_DA_MESA.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={atual === m.id}
            title={m.dica}
            disabled={salvando}
            onClick={() => void trocar(m.id)}
          >
            {m.texto}
          </button>
        ))}
      </div>
    </div>
  )
}
