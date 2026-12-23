import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useMusica } from '@/components/layout/musica'
import {
  avancarTocador,
  chaveDasMusicas,
  pontoAtual,
  useMusicas,
  type Musica,
  type MusicasDaCampanha,
  type Tocador,
} from '@/lib/api/musicas'
import { useMesaNaTela } from './estado'
import { useJanelaDoYoutube } from './janela'
import { JanelaDoYoutube } from './JanelaDoYoutube'
import { MesaDeAudio } from './mesaDeAudio'
import { CONFERIR_A_CADA_MS, EVENTOS_DE_INTERACAO, TOLERANCIA_S } from './tempo'
import { usePrevia } from './previa'
import { SonsPorCima, useSonsPorCima } from './sonsPorCima'
import { antecedenciaDaProxima, faltaParaComecar, ganhoDaMusica, passagem } from './transicao'
import { useVideoDaMesa } from './video'
import { useVolumeDaMesa } from './volume'

const SEM_MUSICAS: Musica[] = []

/** A transição mais longa tem 10 s, metade para sair: mais que isso é relógio errado. */
const ESPERA_MAXIMA_MS = 5000

/** Uma espera menor que isso não compensa: começa já. */
const FOLGA_DO_COMECO_MS = 30

/**
 * Toca a música da mesa no mesmo ponto para todos com a campanha aberta. Não tem interface: o
 * ponto vem do estado do tocador e do relógio do servidor; a cada mudança (e a cada poucos
 * segundos) o áudio é acertado. Na troca, a transição da campanha diz como uma dá lugar à outra.
 * Seguindo a lista, quem chega ao fim avisa o servidor, que troca para a próxima. Um vídeo do
 * YouTube toca na `JanelaDoYoutube`; aqui fica só o aviso de fim, que vale também com a janela
 * fechada. Os sons por cima da principal ficam com `SonsPorCima`. Devolve o que a pílula mostra.
 */
function useTocadorDaMesa(campanhaId: string) {
  const queryClient = useQueryClient()
  const musicas = useMusicas(campanhaId)
  const tocador = musicas.data?.player
  const mesaRef = useRef<MesaDeAudio | null>(null)
  const atual = useRef<Tocador | undefined>(tocador)
  const anterior = useRef<Tocador | undefined>(undefined)
  /** Quando a música atual entrou por uma transição, e em quanto tempo ela sobe. */
  const entrada = useRef({ inicio: 0, ms: 0 })
  const avisouFim = useRef(-1)
  // A versão do tocador em que o navegador segurou o play (vale só enquanto ela é a atual).
  const [bloqueadoNa, setBloqueadoNa] = useState<number | null>(null)
  const [sonsBloqueados, setSonsBloqueados] = useState(false)
  const sonsRef = useRef<SonsPorCima | null>(null)
  const sons = useSonsPorCima(tocador)
  const { volume, mudo } = useVolumeDaMesa()
  const ouvindoSo = usePrevia((s) => s.ouvindo)

  useEffect(() => {
    atual.current = tocador
  })

  useEffect(() => {
    const mesa = new MesaDeAudio()
    mesaRef.current = mesa
    const porCima = new SonsPorCima(setSonsBloqueados)
    sonsRef.current = porCima
    return () => {
      mesa.desligar()
      mesaRef.current = null
      porCima.desligar()
      sonsRef.current = null
      anterior.current = undefined
      useMusica.setState({ mesaTocando: false })
      useVideoDaMesa.setState({ video: null })
    }
  }, [])

  useEffect(() => {
    mesaRef.current?.mudarVolume(volume, mudo || ouvindoSo)
    sonsRef.current?.mudarVolume(volume, mudo || ouvindoSo)
  }, [volume, mudo, ouvindoSo])

  useEffect(() => {
    const porCima = sonsRef.current
    if (!porCima) return
    porCima.mudar(sons)
    if (!sons.length) return
    const conferir = () => porCima.conferir()
    const id = window.setInterval(conferir, CONFERIR_A_CADA_MS)
    EVENTOS_DE_INTERACAO.forEach((ev) => window.addEventListener(ev, conferir, true))
    return () => {
      window.clearInterval(id)
      EVENTOS_DE_INTERACAO.forEach((ev) => window.removeEventListener(ev, conferir, true))
    }
  }, [sons])

  const tocandoAlgo = (!!tocador?.track && tocador.playing) || sons.length > 0 || ouvindoSo
  useEffect(() => useMusica.setState({ mesaTocando: tocandoAlgo }), [tocandoAlgo])

  const avancar = useCallback(
    (versao: number) => {
      if (avisouFim.current === versao) return
      avisouFim.current = versao
      avancarTocador(campanhaId, versao)
        .then((player) => {
          // A API achou cedo (relógio adiantado): tenta de novo na próxima conferida.
          if (player.version === versao) avisouFim.current = -1
          queryClient.setQueryData<MusicasDaCampanha>(chaveDasMusicas(campanhaId), (d) =>
            d && player.version >= d.player.version ? { ...d, player } : d,
          )
        })
        .catch(() => {
          avisouFim.current = -1
        })
    },
    [campanhaId, queryClient],
  )

  useEffect(() => {
    const t = tocador
    if (!t?.track?.youtubeId || !t.playing || t.repeat !== 'all') return
    const duracao = t.track.durationMs
    const id = window.setInterval(() => {
      if (pontoAtual(t) >= duracao) avancar(t.version)
    }, CONFERIR_A_CADA_MS)
    return () => window.clearInterval(id)
  }, [tocador, avancar])

  // O vídeo da janelinha: na troca, o que toca some antes de sair.
  useEffect(() => {
    if (!tocador) return
    const troca = passagem(anterior.current, tocador)
    if (troca)
      entrada.current = { inicio: new Date(tocador.startedAt).getTime(), ms: troca.entradaMs }

    const { video } = useVideoDaMesa.getState()
    if (troca && troca.saidaMs > 0 && video && !video.saida)
      useVideoDaMesa.setState({
        video: { ...video, saida: { desde: Date.now(), ms: troca.saidaMs } },
      })
    const mostrar = () =>
      useVideoDaMesa.setState({
        video:
          tocador.track?.youtubeId && tocador.playing
            ? { tocador, entrada: entrada.current, saida: null }
            : null,
      })
    const saida = useVideoDaMesa.getState().video?.saida
    const espera = saida
      ? saida.desde + saida.ms - Date.now()
      : tocador.track?.youtubeId
        ? Math.min(ESPERA_MAXIMA_MS, faltaParaComecar(tocador))
        : 0
    if (espera <= 0) {
      mostrar()
      return
    }
    const id = window.setTimeout(mostrar, espera)
    return () => window.clearTimeout(id)
  }, [tocador])

  useEffect(() => {
    const mesa = mesaRef.current
    if (!mesa) return
    const t = tocador
    const troca = t && passagem(anterior.current, t)
    anterior.current = t
    if (troca) mesa.trocar(troca.saidaMs)
    if (!t?.track?.url) {
      mesa.esvaziar()
      return
    }
    const audio = mesa.audio
    mesa.mudarGanho(() => ganhoDaMusica(t, entrada.current))

    audio.loop = t.repeat === 'one'
    if (audio.dataset.url !== t.track.url) {
      audio.src = t.track.url
      audio.dataset.url = t.track.url
    }

    const acertar = () => {
      const agora = atual.current
      if (!agora?.track) return
      const ponto = pontoAtual(agora)
      if (
        agora.playing &&
        agora.repeat === 'all' &&
        ponto >= agora.track.durationMs - antecedenciaDaProxima(agora)
      ) {
        avancar(agora.version)
        return
      }
      if (audio.readyState < 1) return
      if (Math.abs(audio.currentTime - ponto / 1000) > TOLERANCIA_S)
        audio.currentTime = ponto / 1000
    }

    let comeco = 0
    const tocar = () => {
      // A anterior ainda está sumindo: esta espera a vez dela.
      const falta = Math.min(ESPERA_MAXIMA_MS, faltaParaComecar(t))
      if (falta > FOLGA_DO_COMECO_MS) {
        window.clearTimeout(comeco)
        comeco = window.setTimeout(tocar, falta)
        return
      }
      acertar()
      audio
        .play()
        .then(() => setBloqueadoNa(null))
        .catch((e: unknown) => {
          // Só o bloqueio de autoplay espera um clique; um erro do arquivo não.
          if (e instanceof DOMException && e.name === 'NotAllowedError') setBloqueadoNa(t.version)
        })
    }

    audio.addEventListener('loadedmetadata', acertar)
    const aoTerminar = () => {
      const agora = atual.current
      if (agora?.playing && agora.repeat === 'all') avancar(agora.version)
    }
    audio.addEventListener('ended', aoTerminar)

    let intervalo = 0
    let fim = 0
    let soltar = () => {}
    if (t.playing) {
      tocar()
      intervalo = window.setInterval(acertar, CONFERIR_A_CADA_MS)
      if (t.repeat === 'all')
        fim = window.setTimeout(
          () => avancar(t.version),
          faltaParaComecar(t) + t.track.durationMs - antecedenciaDaProxima(t) - pontoAtual(t),
        )
      // O navegador pode segurar o play até a primeira interação na página.
      const destravar = () => {
        if (audio.paused) tocar()
      }
      EVENTOS_DE_INTERACAO.forEach((ev) => window.addEventListener(ev, destravar, true))
      soltar = () =>
        EVENTOS_DE_INTERACAO.forEach((ev) => window.removeEventListener(ev, destravar, true))
    } else {
      audio.pause()
      acertar()
    }

    return () => {
      window.clearInterval(intervalo)
      window.clearTimeout(comeco)
      window.clearTimeout(fim)
      soltar()
      audio.removeEventListener('loadedmetadata', acertar)
      audio.removeEventListener('ended', aoTerminar)
    }
  }, [tocador, avancar])

  const bloqueado = (!!tocador?.playing && bloqueadoNa === tocador.version) || sonsBloqueados
  return {
    tocador,
    sons,
    bloqueado,
    setBloqueadoNa,
    avancar,
    podeControlar: musicas.data?.canControl ?? false,
    musicas: musicas.data?.tracks ?? SEM_MUSICAS,
  }
}

/**
 * A música da mesa: toca para quem está com a campanha (ou uma ficha ou um documento dela) aberta.
 * Só desenha a janelinha do vídeo, quando a música é do YouTube: o controle (nome, mudo, volume e,
 * para o mestre, pausar e próxima) fica no botão de som do menu do site, que lê o `useMesaNaTela`.
 */
export function MusicaDaMesa({ campanhaId }: { campanhaId: string }) {
  const { tocador, sons, bloqueado, setBloqueadoNa, avancar, podeControlar, musicas } =
    useTocadorDaMesa(campanhaId)
  const fechada = useJanelaDoYoutube((s) => s.fechada)

  useEffect(() => {
    useMesaNaTela.setState({
      mesa: tocador ? { campanhaId, tocador, sons, bloqueado, podeControlar, musicas } : null,
    })
  }, [campanhaId, tocador, sons, bloqueado, podeControlar, musicas])

  useEffect(() => () => useMesaNaTela.setState({ mesa: null }), [])

  const video = useVideoDaMesa((s) => s.video)
  const musica = video?.tocador.track
  if (!musica?.youtubeId || fechada) return null
  return (
    <JanelaDoYoutube
      video={video!}
      musica={{ ...musica, youtubeId: musica.youtubeId }}
      bloqueado={bloqueado}
      onBloqueado={setBloqueadoNa}
      onAcabou={avancar}
    />
  )
}
