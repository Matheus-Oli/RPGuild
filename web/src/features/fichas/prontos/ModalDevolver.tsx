import { ModalConfirmar } from '@/features/campanhas/pagina/ModalConfirmar'
import { avisar } from '@/lib/avisos'
import { useAcoesDoPronto } from './useAcoesDoPronto'

interface ModalDevolverProps {
  campanhaId: string
  ficha: { id: string; name: string }
  /** O nome de quem está com a ficha, quando é o mestre que pega de volta. */
  jogador?: string
  aberto: boolean
  onFechar: () => void
  /** Antes de a tela buscar de novo (o jogador deixa de ver a ficha e precisa sair dela). */
  aoDevolver?: () => void
}

/** Confirma a devolução do personagem pronto: do jogador para o mestre, sem apagar nada. */
export function ModalDevolver({
  campanhaId,
  ficha,
  jogador,
  aberto,
  onFechar,
  aoDevolver,
}: ModalDevolverProps) {
  const { devolver, recarregar } = useAcoesDoPronto(campanhaId)
  return (
    <ModalConfirmar
      aberto={aberto}
      onFechar={onFechar}
      titulo={jogador ? 'Pegar de volta' : 'Devolver ao mestre'}
      texto={
        jogador
          ? `${jogador} deixa de usar ${ficha.name}. A ficha volta para você como está, com o nível, os itens e as anotações, e fica desligada até você liberar de novo.`
          : `Você deixa de usar ${ficha.name}. A ficha volta para o mestre como está, com o nível, os itens e as anotações.`
      }
      rotulo={jogador ? 'PEGAR DE VOLTA' : 'DEVOLVER'}
      rotuloEnviando={jogador ? 'PEGANDO…' : 'DEVOLVENDO…'}
      tom="normal"
      onConfirmar={async () => {
        await devolver(ficha.id)
        avisar(jogador ? `${ficha.name} voltou para você.` : `${ficha.name} voltou para o mestre.`)
        aoDevolver?.()
        void recarregar(ficha.id)
      }}
    />
  )
}
