import { agoraNoServidor, pontoAtual, type Tocador } from '@/lib/api/musicas'

/** Quanto a música que sai leva para sumir e a que entra leva para subir (ms). */
export interface Passagem {
  saidaMs: number
  entradaMs: number
}

/** O corte seco e a duração zero são a mesma coisa. */
const duracaoDaTransicao = (t: Tocador) => (t.transition === 'cut' ? 0 : (t.transitionMs ?? 0))

/** Uma some antes de a outra entrar: no "sumir" e sempre que há um vídeo do YouTube no meio. */
const umaDeCadaVez = (t: Tocador, outra?: Tocador) =>
  t.transition === 'fade' || !!t.track?.youtubeId || !!outra?.track?.youtubeId

/** Quanto falta para a música começar (ms): a API marca o começo no futuro enquanto a outra some. */
export const faltaParaComecar = (t: Tocador) =>
  t.playing ? Math.max(0, new Date(t.startedAt).getTime() - agoraNoServidor()) : 0

/** Quanto antes do fim a próxima já pode entrar (ms). Igual ao `AntecedenciaDaProxima` da API. */
export const antecedenciaDaProxima = (t: Tocador) =>
  t.track && !umaDeCadaVez(t) ? Math.min(duracaoDaTransicao(t), t.track.durationMs / 2) : 0

/**
 * A passagem de um estado do tocador para o seguinte; null se é a mesma música (pausou, mudou o
 * ponto). A lista de uma música só, ao dar a volta, também passa dela para ela mesma.
 */
export function passagem(de: Tocador | undefined, para: Tocador): Passagem | null {
  if (!de) return null
  const deuAVolta =
    !!de.track &&
    para.positionMs === 0 &&
    para.version > de.version &&
    de.playing &&
    para.playing &&
    de.repeat === 'all' &&
    pontoAtual(de) >= de.track.durationMs - antecedenciaDaProxima(de) - 500
  if (de.track?.id === para.track?.id && !deuAVolta) return null

  const total = duracaoDaTransicao(para)
  const separadas = umaDeCadaVez(para, de)
  return {
    saidaMs: !de.playing
      ? 0
      : separadas && para.track
        ? Math.min(total / 2, faltaParaComecar(para))
        : separadas
          ? total / 2
          : total,
    entradaMs: separadas ? total / 2 : total,
  }
}

/** Curva de potência igual: no cruzar, o volume somado das duas não afunda no meio. */
export const curva = (x: number) => Math.sin((Math.min(1, Math.max(0, x)) * Math.PI) / 2)

/** O volume (0 a 1) da música que toca: sobe na entrada e, sem cruzar, some no fim da música. */
export function ganhoDaMusica(t: Tocador, entrada: { inicio: number; ms: number }): number {
  const subindo = entrada.ms > 0 ? curva((agoraNoServidor() - entrada.inicio) / entrada.ms) : 1
  const saidaNoFim = umaDeCadaVez(t) ? duracaoDaTransicao(t) / 2 : 0
  if (!t.track || !t.playing || t.repeat === 'one' || saidaNoFim === 0) return subindo
  return subindo * curva((t.track.durationMs - pontoAtual(t)) / saidaNoFim)
}
