import { useQueryClient } from '@tanstack/react-query'
import { reagir, trocarMensagem, type Mensagem } from '@/lib/api/conversas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'

/** Põe, troca ou (com o mesmo emoji) tira a minha reação. */
export function useReagir(conversaId: string, mensagem: Mensagem, meuId: string) {
  const queryClient = useQueryClient()
  const minha = mensagem.reactions.find((r) => r.userId === meuId)?.emoji
  return async (emoji: string) => {
    try {
      const mudou = await reagir(conversaId, mensagem.id, emoji === minha ? null : emoji)
      trocarMensagem(queryClient, conversaId, mudou)
    } catch (erro) {
      avisar(mensagemDoErro(erro), 'erro')
    }
  }
}
