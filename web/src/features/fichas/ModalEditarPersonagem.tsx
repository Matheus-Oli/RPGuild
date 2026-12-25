import { useState } from 'react'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { useTextoQueCabe } from './componentes/useTextoQueCabe'
import { aplicarRemendo, juntarRemendos, type Remendo } from './remendo'
import type { QualquerSistema } from './sistemas/registro'

interface ModalEditarPersonagemProps {
  aberto: boolean
  onFechar: () => void
  def: QualquerSistema
  campanhaId: string
  nome: string
  dados: unknown
  /** Grava o nome (se mudou) e o rascunho do `data`. */
  aoSalvar: (nome: string, remendo: Remendo<unknown> | null) => void
}

/** "Editar personagem": o nome e os campos que a definição do sistema pedir. Só vale ao salvar. */
export function ModalEditarPersonagem(props: ModalEditarPersonagemProps) {
  // Montado só aberto: o rascunho começa do zero a cada vez.
  return (
    <Modal aberto={props.aberto} onFechar={props.onFechar} rotuloId="ed-tit" className="ed-card">
      {props.aberto && <Conteudo {...props} />}
    </Modal>
  )
}

function Conteudo({
  onFechar,
  def,
  campanhaId,
  nome,
  dados,
  aoSalvar,
}: ModalEditarPersonagemProps) {
  const [novoNome, setNovoNome] = useState(nome)
  const [rascunho, setRascunho] = useState<Record<string, unknown> | null>(null)
  const cancelarRef = useTextoQueCabe<HTMLButtonElement>()
  const salvarRef = useTextoQueCabe<HTMLButtonElement>()
  const Campos = def.CamposDoPersonagem
  const nomeValido = novoNome.trim().length > 0 && novoNome.trim().length <= 80

  return (
    <>
      <div className="ed-cab">
        <h2 id="ed-tit">Editar personagem</h2>
        <FecharModal onClick={onFechar} className="static" />
      </div>
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault()
          if (!nomeValido) return
          aoSalvar(novoNome.trim(), rascunho)
          onFechar()
        }}
      >
        <div className="ed-corpo">
          <label className="ed-campo">
            <span className="lb">Nome</span>
            <input
              data-autofoco
              value={novoNome}
              maxLength={80}
              autoComplete="off"
              onChange={(e) => setNovoNome(e.target.value)}
            />
          </label>
          {Campos && (
            <Campos
              campanhaId={campanhaId}
              original={dados}
              dados={rascunho ? aplicarRemendo(dados, rascunho) : dados}
              aoMudar={(r) =>
                setRascunho((atual) => juntarRemendos(atual, r as Record<string, unknown>))
              }
            />
          )}
        </div>
        <div className="ed-pe">
          <Button ref={cancelarRef} type="button" size="linha" onClick={onFechar}>
            CANCELAR
          </Button>
          <Button ref={salvarRef} type="submit" size="linha" disabled={!nomeValido}>
            SALVAR
          </Button>
        </div>
      </form>
    </>
  )
}
