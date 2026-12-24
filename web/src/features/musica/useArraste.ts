import { useState, type ChangeEvent } from 'react'

/**
 * Um `range` que só vale ao soltar. O valor escolhido fica na tela até `salvar` responder: antes
 * disso, a barra voltaria ao valor antigo e o `change` que o navegador manda ao soltar o prenderia ali.
 */
export function useArraste(valor: number, salvar: (novo: number) => Promise<void>) {
  const [arrastando, setArrastando] = useState<number | null>(null)
  const soltarEm = (novo: number) => {
    setArrastando(novo)
    void salvar(novo).then(() => setArrastando((a) => (a === novo ? null : a)))
  }
  const soltar = () => {
    if (arrastando !== null) soltarEm(arrastando)
  }
  return {
    mostrado: arrastando ?? valor,
    /** Para a barra elástica, que diz o valor em vez de mandar o evento do `range`. */
    elastica: { onChange: setArrastando, onChangeEnd: soltarEm },
    eventos: {
      onChange: (e: ChangeEvent<HTMLInputElement>) => setArrastando(Number(e.target.value)),
      onPointerUp: soltar,
      onPointerCancel: soltar,
      onKeyUp: soltar,
    },
  }
}
