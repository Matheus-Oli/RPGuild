import { ModalConfirmar } from '../campanhas/pagina/ModalConfirmar'

/** A confirmação de excluir um mapa mental, no quadro e na lista da campanha. */
export function ModalExcluirMapa({
  aberto,
  onFechar,
  nome,
  onConfirmar,
}: {
  aberto: boolean
  onFechar: () => void
  nome: string
  onConfirmar: () => Promise<void>
}) {
  return (
    <ModalConfirmar
      aberto={aberto}
      onFechar={onFechar}
      titulo="Excluir mapa mental"
      texto={
        <>
          O mapa <b>{nome}</b> some para todos da mesa. Não dá para desfazer.
        </>
      }
      rotulo="EXCLUIR MAPA"
      onConfirmar={onConfirmar}
    />
  )
}
