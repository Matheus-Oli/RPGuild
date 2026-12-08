import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { chaveDaGrade } from '@/lib/api/campanhas'
import { ERRO_DE_CONEXAO } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import { cancelarSessao, invalidarSessoes, type Sessao } from '@/lib/api/sessoes'
import { avisar } from '@/lib/avisos'
import { horarioCompletoDaSessao } from '@/lib/datas'

interface ModalCancelarSessaoProps {
  sessao: Sessao | null
  aberto: boolean
  onFechar: () => void
  /** Depois de cancelar (ou de descobrir que já estava cancelada); vem antes do `onFechar`. */
  onCancelada?: () => void
}

/** Confirmação de cancelar a sessão (os convidados recebem o aviso). */
export function ModalCancelarSessao({
  sessao,
  aberto,
  onFechar,
  onCancelada,
}: ModalCancelarSessaoProps) {
  const queryClient = useQueryClient()
  const [cancelando, setCancelando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const fechar = () => {
    if (cancelando) return
    onFechar()
    setErro(null)
  }

  const confirmar = async () => {
    if (!sessao) return
    setErro(null)
    setCancelando(true)
    try {
      await cancelarSessao(sessao.id)
      avisar(`A sessão ${sessao.title} foi cancelada.`)
      onCancelada?.()
      onFechar()
    } catch (e) {
      // 409: já estava cancelada (por outra aba); a lista nova mostra como ficou.
      if (isApiError(e) && e.status === 409) {
        onCancelada?.()
        onFechar()
      } else {
        setErro(
          isApiError(e)
            ? (e.problem.detail ?? e.problem.title ?? ERRO_DE_CONEXAO)
            : ERRO_DE_CONEXAO,
        )
      }
    } finally {
      setCancelando(false)
      invalidarSessoes(queryClient, sessao.campaign.id)
      void queryClient.invalidateQueries({ queryKey: chaveDaGrade })
    }
  }

  return (
    <Modal
      aberto={aberto}
      onFechar={fechar}
      rotuloId="cs-titulo"
      className="max-w-[480px] border-vinho"
    >
      <AreaDeRolagem>
        <div className="relative flex flex-col gap-3.5 p-7 max-lg:p-5">
          <h2 id="cs-titulo" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Cancelar sessão
          </h2>
          {sessao && (
            <p className="m-0 leading-6 text-muted-foreground">
              Cancelar <b className="text-tinta">{sessao.title}</b>,{' '}
              {horarioCompletoDaSessao(sessao.start, sessao.end)}? Os convidados recebem um aviso e
              a sessão sai da agenda. Não dá para desfazer.
            </p>
          )}
          {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
          <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" onClick={fechar} disabled={cancelando} data-autofoco>
              MANTER SESSÃO
            </Button>
            <Button
              type="button"
              variant="perigo"
              onClick={() => void confirmar()}
              disabled={cancelando}
            >
              {cancelando ? 'CANCELANDO…' : 'CANCELAR SESSÃO'}
            </Button>
          </div>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
