import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Campo, Entrada } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import { urlValida } from './regras'

interface ModalExcluirProps {
  aberto: boolean
  titulo: string
  onFechar: () => void
  /** Exclui; se falhar, o erro aparece no modal. */
  onExcluir: () => Promise<void>
}

/** "Excluir este documento?", do botão EXCLUIR DOCUMENTO e do papel jogado na lixeira. */
export function ModalExcluirDocumento({ aberto, titulo, onFechar, onExcluir }: ModalExcluirProps) {
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const fechar = () => {
    if (excluindo) return
    setErro(null)
    onFechar()
  }

  const excluir = async () => {
    setErro(null)
    setExcluindo(true)
    try {
      await onExcluir()
    } catch (e) {
      setErro(mensagemDoErro(e))
      setExcluindo(false)
    }
  }

  return (
    <Modal aberto={aberto} onFechar={fechar} rotuloId="dv-exc-t" className="dv-confirmar">
      <span className="dv-confirmar-icone text-vinho">
        <Trash2 aria-hidden="true" size={24} strokeWidth={1.8} />
      </span>
      <h2 id="dv-exc-t" className="dv-confirmar-titulo">
        Excluir este documento?
      </h2>
      <p className="m-0 text-muted-foreground">
        <b className="text-tinta">{titulo}</b> vai ser apagado. Não dá para desfazer.
      </p>
      {erro && (
        <p role="alert" className="m-0 font-semibold text-vinho">
          {erro}
        </p>
      )}
      <div className="dv-confirmar-acoes">
        <button
          type="button"
          className="dv-link"
          onClick={fechar}
          disabled={excluindo}
          data-autofoco
        >
          Cancelar
        </button>
        <Button type="button" variant="perigo" onClick={() => void excluir()} disabled={excluindo}>
          <Trash2 aria-hidden="true" size={16} strokeWidth={1.8} />
          {excluindo ? 'EXCLUINDO…' : 'EXCLUIR'}
        </Button>
      </div>
    </Modal>
  )
}

interface ModalLinkProps {
  aberto: boolean
  /** O link que já está na seleção (para editar ou remover). */
  atual: string | null
  onFechar: () => void
  onAplicar: (url: string) => void
  onRemover: () => void
}

/** A URL do link (Ctrl K): só http e https. */
export function ModalLink({ aberto, atual, onFechar, onAplicar, onRemover }: ModalLinkProps) {
  return (
    <Modal aberto={aberto} onFechar={onFechar} rotuloId="dv-link-t" className="dv-confirmar">
      <FecharModal onClick={onFechar} />
      {/* Remonta a cada abertura, com a URL da seleção. */}
      {aberto && (
        <FormularioDoLink
          atual={atual}
          onFechar={onFechar}
          onAplicar={onAplicar}
          onRemover={onRemover}
        />
      )}
    </Modal>
  )
}

function FormularioDoLink({
  atual,
  onFechar,
  onAplicar,
  onRemover,
}: Omit<ModalLinkProps, 'aberto'>) {
  const [texto, setTexto] = useState(atual ?? '')
  const [erro, setErro] = useState<string | null>(null)

  const aplicar = (e: FormEvent) => {
    e.preventDefault()
    const url = urlValida(texto)
    if (!url) {
      setErro('Use um endereço que comece com http:// ou https://.')
      return
    }
    onAplicar(url)
  }

  return (
    <form className="flex flex-col gap-3.5" onSubmit={aplicar} noValidate>
      <h2 id="dv-link-t" className="dv-confirmar-titulo pr-10">
        {atual ? 'Editar link' : 'Inserir link'}
      </h2>
      <Campo id="dv-link-url" rotulo="Endereço (URL)" erro={erro ?? undefined}>
        <Entrada
          id="dv-link-url"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={texto}
          invalido={!!erro}
          onChange={(e) => {
            setTexto(e.target.value)
            setErro(null)
          }}
        />
      </Campo>
      <div className="dv-confirmar-acoes">
        {atual && (
          <button type="button" className="dv-link mr-auto text-vinho" onClick={onRemover}>
            Remover link
          </button>
        )}
        <button type="button" className="dv-link" onClick={onFechar}>
          Cancelar
        </button>
        <Button type="submit">APLICAR</Button>
      </div>
    </form>
  )
}
