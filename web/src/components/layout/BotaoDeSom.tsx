import { useCallback, useId, useRef, useState } from 'react'
import { mesaNoMenu, useMesaNaTela } from '@/features/musica/estado'
import { useJanelaDoYoutube } from '@/features/musica/janela'
import { PainelDaMesa } from '@/features/musica/PainelDaMesa'
import { useVolumeDaMesa } from '@/features/musica/volume'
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

/**
 * O botão de som do menu. Normalmente liga e desliga a trilha do site; com a música da mesa de uma
 * campanha aberta, abre o controle dela (nome, mudo, volume e, para o mestre, pausar e próxima).
 */
export function BotaoDeSom({ cor, compacto = false }: { cor: string; compacto?: boolean }) {
  const ligada = useMusica((s) => s.ligada)
  const tocandoOSite = useMusica((s) => s.tocando)
  const alternar = useMusica((s) => s.alternar)
  const mesa = useMesaNaTela((s) => s.mesa)
  const mudo = useVolumeDaMesa((s) => s.mudo)
  const janelaFechada = useJanelaDoYoutube((s) => s.fechada)
  const [aberto, setAberto] = useState(false)
  const botao = useRef<HTMLButtonElement>(null)
  const painelId = useId()
  const fechar = useCallback(() => setAberto(false), [])

  const daMesa = mesaNoMenu(mesa) ? mesa : null
  const videoFechado = janelaFechada && !!daMesa?.tocador.track?.youtubeId
  const tocando = daMesa
    ? ((daMesa.tocador.playing && !videoFechado) || daMesa.sons.length > 0) &&
      !daMesa.bloqueado &&
      !mudo
    : tocandoOSite
  const nome = daMesa?.tocador.track?.name ?? daMesa?.sons.map((s) => s.track.name).join(', ')

  return (
    <>
      <button
        ref={botao}
        type="button"
        data-tour="som"
        className={cn(
          'som flex h-11 cursor-pointer items-center justify-center border-0 bg-transparent px-2.5',
          tocando && 'tocando',
          daMesa && 'da-mesa',
          daMesa?.bloqueado && 'bloqueado',
        )}
        aria-label={
          daMesa
            ? `Música da mesa: ${nome}${daMesa.bloqueado ? ' (clique para ouvir)' : videoFechado ? ' (vídeo fechado)' : mudo ? ' (mutada)' : ''}`
            : ligada
              ? 'Desligar música'
              : 'Ligar música'
        }
        title={daMesa ? `Música da mesa: ${nome}` : undefined}
        aria-pressed={daMesa ? undefined : ligada}
        aria-expanded={daMesa ? aberto : undefined}
        aria-controls={daMesa && aberto ? painelId : undefined}
        onClick={daMesa ? () => setAberto((a) => !a) : alternar}
        style={{ color: cor }}
      >
        <svg
          aria-hidden="true"
          width={compacto ? 34 : 44}
          height={compacto ? 16 : 20}
          viewBox="0 0 55 25"
          fill="none"
        >
          {BARRAS.map(([x, y1, y2]) => (
            <line key={x} x1={x} y1={y1} x2={x} y2={y2} />
          ))}
        </svg>
      </button>
      {daMesa && aberto && (
        <PainelDaMesa id={painelId} mesa={daMesa} ancora={botao} onFechar={fechar} />
      )}
    </>
  )
}
