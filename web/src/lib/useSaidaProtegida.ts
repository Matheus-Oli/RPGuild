import { useEffect, type RefObject } from 'react'
import { useBlocker } from 'react-router'

/**
 * Segura a saída da página enquanto há mudança não salva: link interno e voltar viram o modal
 * "Salvar as alterações?" (pelo `blocker` devolvido; os Documentos e o Perfil usam); fechar ou recarregar a aba mostra só o aviso
 * nativo do navegador. Com `comHash`, trocar só a âncora do endereço também é sair (as partes das
 * Configurações da campanha). Com `liberado` true (ex.: o documento foi excluído), sai sem perguntar.
 */
export function useSaidaProtegida(ativo: boolean, liberado: RefObject<boolean>, comHash = false) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      ativo &&
      !liberado.current &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search ||
        (comHash && currentLocation.hash !== nextLocation.hash)),
  )

  useEffect(() => {
    if (!ativo) return
    const avisar = (e: BeforeUnloadEvent) => {
      if (liberado.current) return
      e.preventDefault()
      // Navegadores mais antigos só mostram o aviso com o returnValue.
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [ativo, liberado])

  return blocker
}
