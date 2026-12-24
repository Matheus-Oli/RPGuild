import { useEffect, useState } from 'react'
import { pontoAtual, type Tocador } from '@/lib/api/musicas'

/** O ponto da música, atualizado na tela a cada meio segundo enquanto toca. */
export function usePontoNaTela(tocador: Tocador) {
  const [, setTique] = useState(0)
  useEffect(() => {
    if (!tocador.playing) return
    const id = window.setInterval(() => setTique((n) => n + 1), 500)
    return () => window.clearInterval(id)
  }, [tocador])
  return tocador.track ? pontoAtual(tocador) : 0
}
