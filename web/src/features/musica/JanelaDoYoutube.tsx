import { ArrowLeft, ArrowRight, Maximize2, Minimize2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { pontoAtual, type Musica, type Tocador } from '@/lib/api/musicas'
import { cn } from '@/lib/utils'
import { useJanelaDoYoutube } from './janela'
import { usePrevia } from './previa'
import { CONFERIR_A_CADA_MS, EVENTOS_DE_INTERACAO, FOLGA_DO_FIM_MS, TOLERANCIA_S } from './tempo'
import { useMoverJanela } from './useMoverJanela'
import { curva, ganhoDaMusica } from './transicao'
import type { VideoDaMesa } from './video'
import { ganhoComVoz } from '@/features/voz/musicaComVoz'
import { useVolumeDaMesa } from './volume'
import { criarPlayer, ESTADO, type PlayerDoYoutube } from './youtube'

/**
 * A música da mesa quando ela é um vídeo do YouTube: o player oficial numa janelinha no canto, no
 * mesmo ponto para todos. Só existe enquanto toca. O YouTube exige o vídeo à vista, então não dá
 * para esconder e continuar ouvindo: dá para arrastar, encolher ou fechar (para o som só desta
 * pessoa).
 */
export function JanelaDoYoutube({
  video,
  musica,
  bloqueado,
  onBloqueado,
  onAcabou,
}: {
  video: VideoDaMesa
  musica: Musica & { youtubeId: string }
  bloqueado: boolean
  onBloqueado: (versao: number | null) => void
  onAcabou: (versao: number) => void
}) {
  const { tocador } = video
  const lugar = useRef<HTMLDivElement>(null)
  const [player, setPlayer] = useState<PlayerDoYoutube | null>(null)
  /** O vídeo que falhou e por quê (`id` vazio: o próprio YouTube não carregou). */
  const [falha, setFalha] = useState<{ id: string | null; texto: string } | null>(null)
  const { lado, pequena, irParaOCanto, alternarTamanho, setFechada } = useJanelaDoYoutube()
  const { ref: janela, estilo, outroCanto, eventos } = useMoverJanela()
  const { volume, mudo: mutado } = useVolumeDaMesa()
  const ouvindoSo = usePrevia((s) => s.ouvindo)
  const mudo = mutado || ouvindoSo

  const atual = useRef({ tocador, onBloqueado, onAcabou })
  useEffect(() => {
    atual.current = { tocador, onBloqueado, onAcabou }
  })
  /** O vídeo com que o player nasce; os seguintes entram pelo `loadVideoById`. */
  const primeiro = useRef(musica.youtubeId)
  /** O id carregado no player, para uma mudança de ponto não carregar o vídeo de novo. */
  const carregado = useRef<string | null>(null)

  useEffect(() => {
    let criado: PlayerDoYoutube | null = null
    const desfazer = criarPlayer(lugar.current!, primeiro.current, {
      aoFicarPronto: (p) => {
        criado = p
        setPlayer(p)
      },
      aoMudar: (estado) => {
        if (!criado) return
        const { tocador: t, onAcabou: acabou, onBloqueado: bloquear } = atual.current
        if (estado === ESTADO.tocando) {
          bloquear(null)
          setFalha(null)
          acertar(criado, t)
        } else if (estado === ESTADO.acabou && t.track) {
          if (t.repeat === 'one') {
            criado.seekTo(0, true)
            criado.playVideo()
          } else if (pontoAtual(t) >= t.track.durationMs - FOLGA_DO_FIM_MS) {
            acabou(t.version)
          } else {
            acertar(criado, t)
            criado.playVideo()
          }
        }
      },
      aoFalhar: (texto) => setFalha({ id: carregado.current, texto }),
      aoSerBloqueado: () => atual.current.onBloqueado(atual.current.tocador.version),
    })
    return () => {
      desfazer()
      carregado.current = null
      setPlayer(null)
    }
  }, [])

  // Antes do efeito que carrega o vídeo, para ele já começar no volume da pessoa.
  useEffect(() => {
    if (!player) return
    if (mudo) player.mute()
    else player.unMute()
    let ultimo = -1
    const aplicar = () => {
      const { saida, entrada } = video
      const saindo = saida ? curva(1 - (Date.now() - saida.desde) / saida.ms) : 1
      const novo = Math.round(
        volume * 100 * saindo * ganhoComVoz() * ganhoDaMusica(video.tocador, entrada),
      )
      if (novo !== ultimo) player.setVolume(novo)
      ultimo = novo
    }
    aplicar()
    const id = window.setInterval(aplicar, 100)
    return () => window.clearInterval(id)
  }, [player, volume, mudo, video])

  useEffect(() => {
    if (!player) return
    if (carregado.current !== musica.youtubeId) {
      carregado.current = musica.youtubeId
      player.loadVideoById({
        videoId: musica.youtubeId,
        startSeconds: pontoAtual(tocador) / 1000,
      })
    } else {
      acertar(player, tocador)
      player.playVideo()
    }
    // Quem pausou clicando no próprio vídeo continua pausado: só acerta quem está tocando.
    const id = window.setInterval(() => {
      if (player.getPlayerState() === ESTADO.tocando) acertar(player, tocador)
    }, CONFERIR_A_CADA_MS)
    return () => window.clearInterval(id)
  }, [player, tocador, musica.youtubeId])

  // O navegador segurou o play: a primeira interação na página libera.
  useEffect(() => {
    if (!player || !bloqueado) return
    const destravar = () => player.playVideo()
    EVENTOS_DE_INTERACAO.forEach((ev) => window.addEventListener(ev, destravar, true))
    return () =>
      EVENTOS_DE_INTERACAO.forEach((ev) => window.removeEventListener(ev, destravar, true))
  }, [player, bloqueado])

  const textoDaFalha = falha && (!falha.id || falha.id === musica.youtubeId) ? falha.texto : null
  const Seta = outroCanto === 'esquerda' ? ArrowLeft : ArrowRight
  const rotuloDaSeta = `Levar para o canto da ${outroCanto}`
  const Tamanho = pequena ? Maximize2 : Minimize2

  return createPortal(
    <section
      ref={janela}
      style={estilo}
      className={cn('yt-janela', lado, pequena && 'pequena')}
      aria-label={`Vídeo da música da mesa: ${musica.name}`}
    >
      <div className="yt-cab" title="Arraste para mover" {...eventos}>
        <span className="yt-nome mu-corta" title={musica.name}>
          {pequena ? 'YouTube' : musica.name}
        </span>
        <button
          type="button"
          className="mu-icone"
          aria-label={rotuloDaSeta}
          title={rotuloDaSeta}
          onClick={() => irParaOCanto(outroCanto)}
        >
          <Seta aria-hidden="true" size={16} strokeWidth={1.8} />
        </button>
        <button
          type="button"
          className="mu-icone"
          aria-label={pequena ? 'Aumentar o vídeo' : 'Encolher o vídeo'}
          title={pequena ? 'Aumentar' : 'Encolher (a música continua)'}
          onClick={alternarTamanho}
        >
          <Tamanho aria-hidden="true" size={15} strokeWidth={1.8} />
        </button>
        <button
          type="button"
          className="mu-icone"
          aria-label="Fechar o vídeo e parar o som só para você"
          title="Fechar (para o som só para você)"
          onClick={() => setFechada(true)}
        >
          <X aria-hidden="true" size={16} strokeWidth={1.8} />
        </button>
      </div>
      <div ref={lugar} className="yt-video" />
      {(textoDaFalha || bloqueado) && (
        <p className="yt-aviso" role="status">
          {textoDaFalha ?? 'O navegador segurou o som: clique no vídeo para ouvir.'}
        </p>
      )}
    </section>,
    document.body,
  )
}

/** Leva o vídeo para o ponto da mesa, se ele se afastou. */
function acertar(player: PlayerDoYoutube, t: Tocador) {
  if (!t.track) return
  const ponto = pontoAtual(t) / 1000
  const duracao = t.track.durationMs / 1000
  let diferenca = Math.abs(player.getCurrentTime() - ponto)
  // Repetindo, o fim e o começo são vizinhos: a duração do YouTube vem arredondada em segundos.
  if (t.repeat === 'one') diferenca = Math.min(diferenca, Math.abs(duracao - diferenca))
  if (diferenca > TOLERANCIA_S) player.seekTo(ponto, true)
}
