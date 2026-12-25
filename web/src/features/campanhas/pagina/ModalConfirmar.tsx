import { useState, type ReactNode } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'

interface ModalConfirmarProps {
  aberto: boolean
  onFechar: () => void
  titulo: string
  texto: ReactNode
  /** O botão que confirma ("EXCLUIR PASTA"). */
  rotulo: string
  /** O mesmo botão enquanto a ação roda. */
  rotuloEnviando?: string
  /** Roda a ação; se falhar, o erro aparece no modal. */
  onConfirmar: () => Promise<void>
  /**
   * `perigo` (padrão): a ação em vermelho, como em excluir. `normal`: a ação no botão escuro e o
   * CANCELAR em vermelho, como nos modais que não apagam nada (ex.: Trocar a imagem do mapa).
   */
  tom?: 'perigo' | 'normal'
}

/** Confirmação de uma ação sem volta (excluir pasta, excluir documento). */
export function ModalConfirmar({
  aberto,
  onFechar,
  titulo,
  texto,
  rotulo,
  rotuloEnviando = 'EXCLUINDO…',
  onConfirmar,
  tom = 'perigo',
}: ModalConfirmarProps) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const fechar = () => {
    if (enviando) return
    onFechar()
    setErro(null)
  }

  const confirmar = async () => {
    setErro(null)
    setEnviando(true)
    try {
      await onConfirmar()
      onFechar()
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      aberto={aberto}
      onFechar={fechar}
      rotuloId="cf-confirmar-titulo"
      className="max-w-[480px] border-vinho"
    >
      <AreaDeRolagem>
        <div className="relative flex flex-col gap-3.5 p-7 max-lg:p-5">
          <h2 id="cf-confirmar-titulo" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            {titulo}
          </h2>
          <div className="leading-6 text-muted-foreground">{texto}</div>
          {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
          <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button
              type="button"
              variant={tom === 'normal' ? 'perigo' : 'default'}
              onClick={fechar}
              disabled={enviando}
              data-autofoco
            >
              CANCELAR
            </Button>
            <Button
              type="button"
              variant={tom === 'normal' ? 'default' : 'perigo'}
              onClick={() => void confirmar()}
              disabled={enviando}
            >
              {enviando ? rotuloEnviando : rotulo}
            </Button>
          </div>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
