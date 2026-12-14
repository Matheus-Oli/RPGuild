import { Volume2, VolumeX } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useMusica } from './musica'

const BARRAS: [number, number, number][] = [
  [0.5, 7.5, 17.5],
  [6.5, 4.5, 20.5],
  [12.5, 0.5, 24.5],
  [18.5, 2.5, 22.5],
  [24.5, 5.5, 19.5],
  [30.5, 7.5, 17.5],
  [36.5, 3.5, 21.5],
  [42.5, 0.5, 24.5],
  [48.5, 5.5, 19.5],
  [54.5, 9.5, 15.5],
]

export function BotaoDeSom({ cor, compacto = false }: { cor: string; compacto?: boolean }) {
  const ligada = useMusica((s) => s.ligada)
  const tocando = useMusica((s) => s.tocando)
  const alternar = useMusica((s) => s.alternar)

  return (
    <button
      type="button"
      className={cn(
        'som flex h-11 cursor-pointer items-center justify-center border-0 bg-transparent px-2.5',
        tocando && 'tocando',
      )}
      aria-label={ligada ? 'Desligar música' : 'Ligar música'}
      aria-pressed={ligada}
      onClick={alternar}
      style={{ color: cor }}
    >
      {/* Tocando: barrinhas de equalizador. Parada: alto-falante (com X se desligada), para
          ficar claro que ali se liga o som. A largura é a mesma para o menu não pular. */}
      <span
        aria-hidden="true"
        className="flex items-center justify-center"
        style={{ width: compacto ? 34 : 44, height: compacto ? 16 : 20 }}
      >
        {tocando ? (
          <svg
            width={compacto ? 34 : 44}
            height={compacto ? 16 : 20}
            viewBox="0 0 55 25"
            fill="none"
          >
            {BARRAS.map(([x, y1, y2]) => (
              <line key={x} x1={x} y1={y1} x2={x} y2={y2} />
            ))}
          </svg>
        ) : ligada ? (
          <Volume2 size={compacto ? 18 : 20} strokeWidth={1.6} />
        ) : (
          <VolumeX size={compacto ? 18 : 20} strokeWidth={1.6} />
        )}
      </span>
    </button>
  )
}
