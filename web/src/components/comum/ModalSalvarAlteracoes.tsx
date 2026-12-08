import { AlertTriangle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'

interface ModalSalvarAlteracoesProps {
  aberto: boolean
  /** O título do modal (ex.: "Salvar as alterações?"). */
  pergunta: string
  texto: ReactNode
  /** O rótulo do botão de salvar (padrão SALVAR). */
  rotuloSalvar?: string
  salvando: boolean
  onContinuar: () => void
  onDescartar: () => void
  onSalvar: () => void
}

/** Pergunta ao sair com mudança não salva (link interno ou voltar): continuar, descartar ou salvar. */
export function ModalSalvarAlteracoes({
  aberto,
  pergunta,
  texto,
  rotuloSalvar = 'SALVAR',
  salvando,
  onContinuar,
  onDescartar,
  onSalvar,
}: ModalSalvarAlteracoesProps) {
  return (
    <Modal
      aberto={aberto}
      onFechar={() => !salvando && onContinuar()}
      rotuloId="dv-sair-t"
      aria-describedby="dv-sair-d"
      className="dv-confirmar"
    >
      <span className="dv-confirmar-icone text-terracota">
        <AlertTriangle aria-hidden="true" size={24} strokeWidth={1.8} />
      </span>
      <h2 id="dv-sair-t" className="dv-confirmar-titulo">
        {pergunta}
      </h2>
      <p id="dv-sair-d" className="m-0 text-muted-foreground">
        {texto}
      </p>
      <div className="dv-confirmar-acoes">
        <button
          type="button"
          className="dv-link"
          onClick={onContinuar}
          disabled={salvando}
          data-autofoco
        >
          Continuar editando
        </button>
        <Button type="button" variant="perigo" onClick={onDescartar} disabled={salvando}>
          DESCARTAR
        </Button>
        <Button type="button" onClick={onSalvar} disabled={salvando}>
          {salvando ? 'SALVANDO…' : rotuloSalvar}
        </Button>
      </div>
    </Modal>
  )
}
