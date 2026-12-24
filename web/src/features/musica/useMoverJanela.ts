import { useJanelaArrastavel } from '@/lib/useJanelaArrastavel'
import { useJanelaDoYoutube } from './janela'

/**
 * Arrasta a janelinha do YouTube pela barra de cima, sempre inteira na tela (o YouTube exige o vídeo
 * à vista). A bandeja usa o `useJanelaMovel`, que muda também a largura e a altura; aqui elas são do CSS.
 */
export function useMoverJanela() {
  const { lado, posicao, mover, guardarPosicao } = useJanelaDoYoutube()
  const { naDireita, ...janela } = useJanelaArrastavel({ posicao, mover, guardar: guardarPosicao })
  return {
    ...janela,
    /** O canto para onde o botão da seta leva: o do outro lado de onde ela está. */
    outroCanto: (naDireita ?? lado === 'direita') ? ('esquerda' as const) : ('direita' as const),
  }
}
