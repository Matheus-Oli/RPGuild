import { useQueryClient } from '@tanstack/react-query'
import { LogOut, Send } from 'lucide-react'
import { useState } from 'react'
import { AreaDeTexto, AvisoDoFormulario } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { ERRO_DE_CONEXAO } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import { cancelarPedidoDeSaida, solicitarSaida } from '@/lib/api/saida'
import { avisar } from '@/lib/avisos'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

const MENSAGEM_MAXIMA = 500

interface SecaoSairProps {
  detalhe: DetalheDaCampanha
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
}

/** "Sair da campanha" (só o jogador): pedir a remoção ao mestre, com mensagem, ou cancelar o pedido. */
export function SecaoSair({ detalhe, aberta, onAlternar }: SecaoSairProps) {
  const queryClient = useQueryClient()
  const pedido = detalhe.myLeaveRequest
  const [mensagem, setMensagem] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const chave = chaveDaCampanha(detalhe.id)
  const recarregar = () => void queryClient.invalidateQueries({ queryKey: chave })

  const solicitar = async () => {
    if (mensagem.trim().length > MENSAGEM_MAXIMA) {
      setErro(`A mensagem pode ter no máximo ${MENSAGEM_MAXIMA} caracteres.`)
      return
    }
    setErro(null)
    setEnviando(true)
    try {
      const criado = await solicitarSaida(detalhe.id, mensagem.trim() || null)
      queryClient.setQueryData<DetalheDaCampanha>(chave, (d) =>
        d ? { ...d, myLeaveRequest: criado } : d,
      )
      setMensagem('')
    } catch (e) {
      if (isApiError(e) && e.status === 409) {
        // Já existe um pedido pendente (de outra aba): o detalhe novo mostra o "Pedido enviado".
        avisar('Você já tem um pedido de saída pendente.')
      } else {
        setErro(
          isApiError(e)
            ? (e.problem.detail ?? e.problem.title ?? ERRO_DE_CONEXAO)
            : ERRO_DE_CONEXAO,
        )
      }
    } finally {
      setEnviando(false)
      recarregar()
    }
  }

  const cancelar = async () => {
    if (!pedido) return
    setErro(null)
    setEnviando(true)
    try {
      await cancelarPedidoDeSaida(detalhe.id, pedido.id)
      queryClient.setQueryData<DetalheDaCampanha>(chave, (d) =>
        d ? { ...d, myLeaveRequest: null } : d,
      )
    } catch (e) {
      // 404 ou 409: o pedido já foi respondido ou cancelado; o detalhe novo mostra como ficou.
      if (!(isApiError(e) && (e.status === 404 || e.status === 409))) {
        setErro(
          isApiError(e)
            ? (e.problem.detail ?? e.problem.title ?? ERRO_DE_CONEXAO)
            : ERRO_DE_CONEXAO,
        )
      }
    } finally {
      setEnviando(false)
      recarregar()
    }
  }

  return (
    <Secao id="sair" titulo="Sair da campanha" aberta={aberta} onAlternar={onAlternar}>
      <div className="cartao flex max-w-[720px] flex-col gap-3.5 overflow-hidden p-6 max-lg:p-[18px]">
        {pedido ? (
          <div
            role="status"
            className="flex flex-wrap items-center gap-2.5 rounded-[10px] border border-azul bg-papiro px-4 py-3"
          >
            <span className="flex text-azul">
              <Send aria-hidden="true" size={18} strokeWidth={1.6} />
            </span>
            <span className="min-w-0 flex-auto">
              Pedido enviado. Você continua na campanha até o mestre responder.
            </span>
            <Button
              type="button"
              size="linha"
              className="flex-none"
              disabled={enviando}
              onClick={() => void cancelar()}
            >
              {enviando ? 'CANCELANDO…' : 'CANCELAR PEDIDO'}
            </Button>
          </div>
        ) : (
          <form
            noValidate
            className="flex flex-col gap-3.5"
            onSubmit={(e) => {
              e.preventDefault()
              void solicitar()
            }}
          >
            <p className="m-0 text-muted-foreground">
              Quer sair da campanha? Mande uma mensagem ao mestre. Você continua na mesa até ele
              aprovar.
            </p>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="sd-msg" className="font-semibold">
                Mensagem para o mestre
              </label>
              <AreaDeTexto
                id="sd-msg"
                className="min-h-24"
                placeholder="Conte o motivo, se quiser"
                value={mensagem}
                onChange={(e) => setMensagem(e.target.value)}
              />
            </div>
            <div>
              <Button type="submit" variant="perigo" disabled={enviando}>
                <LogOut aria-hidden="true" size={16} strokeWidth={1.8} />
                {enviando ? 'ENVIANDO…' : 'SOLICITAR REMOÇÃO'}
              </Button>
            </div>
          </form>
        )}
        {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
      </div>
    </Secao>
  )
}
