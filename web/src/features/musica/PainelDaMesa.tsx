import { Pause, Play, SkipForward, TvMinimalPlay, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { mensagemDoErro } from '@/lib/api/formulario'
import { controlarTocador } from '@/lib/api/musicas'
import { avisar } from '@/lib/avisos'
import { ControleDeVolume } from './ControleDeVolume'
import type { MesaNaTela } from './estado'
import { useJanelaDoYoutube } from './janela'

/**
 * O popup do botão de som do menu quando a mesa tem música: o nome, o mudo e o volume (só desta
 * pessoa) e, para o mestre, pausar e passar para a próxima. Abre logo abaixo do botão; clicar fora
 * ou Esc fecha.
 */
export function PainelDaMesa({
  id,
  mesa,
  ancora,
  onFechar,
}: {
  id: string
  mesa: MesaNaTela
  ancora: RefObject<HTMLButtonElement | null>
  onFechar: () => void
}) {
  const painel = useRef<HTMLDivElement>(null)
  const [posicao, setPosicao] = useState<{ top: number; right: number } | null>(null)
  const { tocador, sons, podeControlar, musicas, campanhaId, bloqueado } = mesa
  const musica = tocador.track
  const { fechada, setFechada } = useJanelaDoYoutube()

  useLayoutEffect(() => {
    const medir = () => {
      const r = ancora.current?.getBoundingClientRect()
      if (!r) return
      // Alinhado à direita do botão, sem sair da tela (o painel tem até 300 px).
      const largura = Math.min(300, window.innerWidth - 32)
      const right = Math.min(window.innerWidth - r.right - 8, window.innerWidth - largura - 16)
      setPosicao({ top: r.bottom + 10, right: Math.max(16, right) })
    }
    medir()
    window.addEventListener('resize', medir)
    window.addEventListener('scroll', medir, { passive: true })
    return () => {
      window.removeEventListener('resize', medir)
      window.removeEventListener('scroll', medir)
    }
  }, [ancora])

  useEffect(() => {
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node
      if (painel.current?.contains(alvo) || ancora.current?.contains(alvo)) return
      onFechar()
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      onFechar()
      ancora.current?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [ancora, onFechar])

  if (!musica && !sons.length) return null

  const mandar = (pedido: Parameters<typeof controlarTocador>[1]) =>
    void controlarTocador(campanhaId, pedido).catch((e: unknown) =>
      avisar(mensagemDoErro(e), 'erro'),
    )
  const i = musicas.findIndex((m) => m.id === musica?.id)
  const proxima = musicas.length > 1 ? musicas[(i + 1) % musicas.length] : null

  return createPortal(
    <div
      ref={painel}
      id={id}
      className="mu-painel"
      role="group"
      aria-label="Música da mesa"
      style={posicao ? { top: posicao.top, right: posicao.right } : { visibility: 'hidden' }}
    >
      <div className="mu-painel-cab">
        <span className="mu-painel-titulo">
          {musica && !tocador.playing ? 'Pausada na mesa' : 'Tocando na mesa'}
        </span>
        <button type="button" className="mu-icone" aria-label="Fechar" onClick={onFechar}>
          <X aria-hidden="true" size={16} strokeWidth={1.8} />
        </button>
      </div>
      {musica && (
        <b className="mu-corta" title={musica.name}>
          {musica.name}
        </b>
      )}
      {sons.length > 0 && (
        <span className="text-sm break-words">
          {musica ? 'Por cima: ' : ''}
          {sons.map((s) => s.track.name).join(', ')}
        </span>
      )}
      {bloqueado && (
        <small className="text-muted-foreground">
          O navegador segurou o som: clique em qualquer lugar da página para ouvir.
        </small>
      )}
      {musica?.youtubeId && tocador.playing && fechada && (
        <button type="button" className="mu-alternar" onClick={() => setFechada(false)}>
          <TvMinimalPlay aria-hidden="true" size={15} strokeWidth={1.8} />
          Abrir o vídeo para ouvir
        </button>
      )}
      {podeControlar && musica && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="mu-alternar"
            onClick={() =>
              mandar({ trackId: musica.id, playing: !tocador.playing, repeat: tocador.repeat })
            }
          >
            {tocador.playing ? (
              <Pause aria-hidden="true" size={15} strokeWidth={1.8} />
            ) : (
              <Play aria-hidden="true" size={15} strokeWidth={1.8} />
            )}
            {tocador.playing ? 'Pausar' : 'Continuar'}
          </button>
          <button
            type="button"
            className="mu-alternar"
            disabled={!proxima}
            title={proxima ? `Próxima: ${proxima.name}` : 'Só há uma música na lista'}
            onClick={() =>
              proxima &&
              mandar({ trackId: proxima.id, playing: true, positionMs: 0, repeat: tocador.repeat })
            }
          >
            <SkipForward aria-hidden="true" size={15} strokeWidth={1.8} />
            Próxima
          </button>
        </div>
      )}
      <ControleDeVolume />
      <small className="text-muted-foreground">O volume e o mudo valem só para você.</small>
    </div>,
    document.body,
  )
}
