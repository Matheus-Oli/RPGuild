import { useState, type ChangeEvent } from 'react'

/**
 * Um `range` que só vale ao soltar. O valor escolhido fica na tela até `salvar` responder: antes
 * disso, a barra voltaria ao valor antigo e o `change` que o navegador manda ao soltar o prenderia ali.
 */
export function useArraste(valor: number, salvar: (novo: number) => Promise<void>) {
  const [arrastando, setArrastando] = useState<number | null>(null)
  const soltar = () => {
    if (arrastando === null) return
    void salvar(arrastando).then(() => setArrastando((a) => (a === arrastando ? null : a)))
  }
  return {
    mostrado: arrastando ?? valor,
    eventos: {
      onChange: (e: ChangeEvent<HTMLInputElement>) => setArrastando(Number(e.target.value)),
      onPointerUp: soltar,
      onPointerCancel: soltar,
      onKeyUp: soltar,
    },
  }
}
