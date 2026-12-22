import { useContext, useMemo, type ReactNode } from 'react'
import { ContextoDaFicha, type FichaAberta } from '../contexto'

/**
 * O mestre vendo a ficha de um jogador edita só PV, nível, XP e dinheiro (a API confere a lista em
 * `CamposDoMestre`). Em volta desses campos, este invólucro libera a edição e troca o `mudarDados`
 * pelo `mudarComoMestre`. Para o dono, no assistente e para os outros, não muda nada.
 */
export function EdicaoDoMestre({ children }: { children: ReactNode }) {
  const contexto = useContext(ContextoDaFicha)
  const valor = useMemo<FichaAberta | null>(
    () =>
      contexto && !contexto.podeEditar && contexto.mestre && !contexto.naCriacao
        ? { ...contexto, podeEditar: true, mudarDados: contexto.mudarComoMestre }
        : contexto,
    [contexto],
  )
  return <ContextoDaFicha.Provider value={valor}>{children}</ContextoDaFicha.Provider>
}
