import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { ERRO_DE_CONEXAO } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import { chaveDaTaberna } from '@/lib/api/taberna'
import { avisar } from '@/lib/avisos'
import { virarPo } from '@/lib/virarPo'

/** O texto do erro de uma ação da Taberna (o `detail` da API, em PT-BR). */
function mensagemDoErro(erro: unknown): string {
  if (!isApiError(erro)) return ERRO_DE_CONEXAO
  return erro.problem.detail ?? erro.problem.title ?? ERRO_DE_CONEXAO
}

/**
 * As ações de uma linha da Taberna. `rodar` chama a API uma vez por vez e, se der erro, mostra o
 * aviso e busca as listas de novo (o pedido pode ter mudado do outro lado). `sair` faz o mesmo e,
 * se der certo, a linha vira pó antes de sair da lista. As duas devolvem se deu certo.
 */
export function useSaidaDaLista() {
  const queryClient = useQueryClient()
  const linha = useRef<HTMLLIElement>(null)
  const emAndamento = useRef(false)
  const [ocupado, setOcupado] = useState(false)

  const rodar = async (acao: () => Promise<void>): Promise<boolean> => {
    if (emAndamento.current) return false
    emAndamento.current = true
    setOcupado(true)
    try {
      await acao()
      return true
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
      void queryClient.invalidateQueries({ queryKey: chaveDaTaberna })
      return false
    } finally {
      emAndamento.current = false
      setOcupado(false)
    }
  }

  const sair = (chamada: () => Promise<void>, depois: () => void) =>
    rodar(async () => {
      await chamada()
      await virarPo(linha.current)
      depois()
      void queryClient.invalidateQueries({ queryKey: chaveDaTaberna })
    })

  return { linha, ocupado, rodar, sair }
}
