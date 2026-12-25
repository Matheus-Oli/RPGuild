import { useId, useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AreaDeTexto, AvisoDoFormulario, Campo } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { Fala } from '@/features/moderacao/Fala'
import { nomeDoMotivo, RESULTADO } from '@/features/moderacao/textos'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  COMENTARIO_MAXIMO,
  responderContestacao,
  useRecarregarAdministracao,
  type Decisao,
} from '@/lib/api/moderacao'
import { avisar } from '@/lib/avisos'
import { CriacaoInteira } from './CriacaoInteira'

/** Uma decisão já tomada. Com uma contestação esperando, é aqui que ela é respondida. */
export function ModalDaDecisao({
  decisao: d,
  onFechar,
}: {
  decisao: Decisao
  onFechar: () => void
}) {
  const id = useId()
  const recarregar = useRecarregarAdministracao()
  const [resposta, setResposta] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const esperando = d.appeal !== null && d.appeal.accepted === null

  const fechar = () => {
    if (!enviando) onFechar()
  }

  const responder = async (aceita: boolean) => {
    setErro(null)
    setEnviando(true)
    try {
      await responderContestacao(d.id, aceita, resposta)
      avisar(aceita ? 'Contestação aceita.' : 'Decisão mantida.')
      onFechar()
      await recarregar()
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal aberto onFechar={fechar} rotuloId={`${id}-t`} className="max-w-[640px]">
      <AreaDeRolagem>
        <div className="relative flex flex-col gap-4 p-7 max-lg:p-5">
          <FecharModal onClick={fechar} className="top-4 right-4" />
          <h2
            id={`${id}-t`}
            className="m-0 pr-10 font-cinzel text-[21px] leading-7 font-bold [overflow-wrap:anywhere]"
          >
            {d.name}
          </h2>
          <CriacaoInteira criacao={d} />
          <div className="flex flex-col gap-4 border-t pt-4">
            <Fala
              titulo={[RESULTADO[d.action], d.reason && nomeDoMotivo(d.reason)]
                .filter(Boolean)
                .join(' · ')}
              quando={d.createdAt}
            >
              {d.comment ?? 'O autor não foi avisado.'}
            </Fala>
            {d.appeal && (
              <Fala titulo="Contestação do autor" quando={d.appeal.createdAt}>
                {d.appeal.text}
              </Fala>
            )}
            {d.appeal && d.appeal.accepted !== null && (
              <Fala
                titulo={d.appeal.accepted ? 'Você aceitou' : 'Você manteve a decisão'}
                quando={d.appeal.answeredAt ?? d.appeal.createdAt}
              >
                {d.appeal.answer ?? 'Sem comentário.'}
              </Fala>
            )}
          </div>
          {esperando && (
            <>
              <Campo
                id={`${id}-r`}
                rotulo="A sua resposta (opcional)"
                mensagem={
                  d.action === 'remove'
                    ? 'Vai no e-mail para o autor. Se você aceitar, a criação volta ao ar.'
                    : 'Vai no e-mail para o autor.'
                }
              >
                <AreaDeTexto
                  id={`${id}-r`}
                  value={resposta}
                  maxLength={COMENTARIO_MAXIMO}
                  onChange={(e) => setResposta(e.target.value)}
                />
              </Campo>
              {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
              <div className="mt-1 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
                <Button
                  type="button"
                  variant="perigo"
                  onClick={() => void responder(false)}
                  disabled={enviando}
                >
                  MANTER A DECISÃO
                </Button>
                <Button type="button" onClick={() => void responder(true)} disabled={enviando}>
                  {enviando ? 'ENVIANDO…' : 'ACEITAR'}
                </Button>
              </div>
            </>
          )}
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
