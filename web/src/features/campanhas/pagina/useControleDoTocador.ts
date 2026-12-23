import { useMudarTocador } from '@/features/musica/useMudarTocador'
import { controlarTocador, type MusicasDaCampanha } from '@/lib/api/musicas'

type Pedido = Parameters<typeof controlarTocador>[1]

/** Os comandos do mestre sobre o tocador da mesa. */
export function useControleDoTocador(campanhaId: string, dados: MusicasDaCampanha | undefined) {
  const aplicar = useMudarTocador(campanhaId)
  const t = dados?.player
  const lista = dados?.tracks ?? []

  const mandar = (pedido: Partial<Pedido>) =>
    aplicar(
      controlarTocador(campanhaId, {
        trackId: t?.track?.id ?? null,
        playing: t?.playing ?? false,
        repeat: t?.repeat ?? 'all',
        ...pedido,
      }),
    )

  /** Vai para a música `passo` posições adiante na lista, dando a volta. */
  const andar = (passo: number) => {
    const i = lista.findIndex((m) => m.id === t?.track?.id)
    const destino = lista[(i + passo + lista.length) % lista.length]
    if (destino) void mandar({ trackId: destino.id, playing: true, positionMs: 0 })
  }

  /** Pausa ou continua; sem nada na mesa, começa a lista. */
  const tocarOuPausar = () => {
    if (t?.track) void mandar({ playing: !t.playing })
    else if (lista[0]) void mandar({ trackId: lista[0].id, playing: true })
  }

  return { aplicar, mandar, andar, tocarOuPausar }
}

export type ControleDoTocador = ReturnType<typeof useControleDoTocador>
