import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  chaveDaCampanha,
  mudarOpcoesDeRegras,
  type DetalheDaCampanha,
  type OpcoesDeRegras,
} from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'

/** Salva as opções da campanha na hora; uma mudança por vez. */
export function useSalvarOpcoes({ id, ruleOptions }: DetalheDaCampanha) {
  const queryClient = useQueryClient()
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const salvar = async (mudanca: Partial<OpcoesDeRegras>) => {
    setSalvando(true)
    setErro(null)
    try {
      const atualizada = await mudarOpcoesDeRegras(id, { ...ruleOptions, ...mudanca })
      queryClient.setQueryData(chaveDaCampanha(id), atualizada)
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setSalvando(false)
    }
  }
  return { salvar, salvando, erro }
}
