/** "3:07" ou "1:02:07". */
export function tempo(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const seg = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${seg}` : `${m}:${seg}`
}

/** "4,2 MB". */
export const megas = (bytes: number) =>
  `${(bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`

/** Eventos que contam como interação para o navegador liberar o áudio. */
export const EVENTOS_DE_INTERACAO = ['pointerdown', 'click', 'keydown', 'touchend'] as const

/** Diferença tolerada entre o ponto do áudio e o da mesa antes de pular (s). */
export const TOLERANCIA_S = 1.5

/** De quanto em quanto tempo o ponto é conferido enquanto toca (ms). */
export const CONFERIR_A_CADA_MS = 5000

/** A folga que a API dá para a música ter acabado (`FolgaDoFim`). */
export const FOLGA_DO_FIM_MS = 2000
