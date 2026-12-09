import { AlertTriangle } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha, Membro, Pessoa } from '@/lib/api/campanhas'
import { ConteudoDaSaida } from './ConteudoDaSaida'
import { ConteudoDasConfiguracoes } from './ConteudoDasConfiguracoes'
import { ModalExcluir } from './ModalExcluir'
import { TemaDoSistema } from './TemaDoSistema'
import { sistemaTemTema } from '@/lib/temaDoSistema'

interface CascaProps {
  aberto: boolean
  onFechar: () => void
  rotuloId: string
  titulo: string
  className: string
  children: ReactNode
}

/** O modal aberto pela engrenagem do banner: título fixo e o conteúdo rolando por dentro. */
function Casca({ aberto, onFechar, rotuloId, titulo, className, children }: CascaProps) {
  return (
    <Modal aberto={aberto} onFechar={onFechar} rotuloId={rotuloId} folha className={className}>
      <FecharModal onClick={onFechar} />
      <h2
        id={rotuloId}
        className="m-0 flex-none px-6 pt-6 pr-16 pb-4 font-cinzel text-[21px] leading-7 font-bold max-lg:px-4 max-lg:pt-4 max-lg:pr-14"
      >
        {titulo}
      </h2>
      <div className="min-h-0 flex-auto overflow-y-auto overscroll-contain px-6 pb-6 max-lg:px-4 max-lg:pb-5">
        {children}
      </div>
    </Modal>
  )
}

interface ModalConfiguracoesProps {
  aberto: boolean
  onFechar: () => void
  detalhe: DetalheDaCampanha
  membros: Membro[] | undefined
  /** Abre o fluxo de remoção do jogador (o modal dele aparece por cima). */
  onRemover: (jogador: Pessoa) => void
}

/**
 * Configurações da campanha (só o mestre). Fechar (X, Esc, fundo) com nome, descrição, capa ou
 * banner sem salvar pergunta antes; o conteúdo só existe aberto, então fechar descarta.
 */
export function ModalConfiguracoes({
  aberto,
  onFechar,
  detalhe,
  membros,
  onRemover,
}: ModalConfiguracoesProps) {
  const [sujo, setSujo] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [excluirAberto, setExcluirAberto] = useState(false)

  const fechar = () => {
    setConfirmando(false)
    setSujo(false)
    onFechar()
  }
  const pedirParaFechar = () => (sujo ? setConfirmando(true) : fechar())

  return (
    <>
      <Casca
        aberto={aberto}
        onFechar={pedirParaFechar}
        rotuloId="cf-titulo"
        titulo="Configurações"
        className="max-w-[760px]"
      >
        {aberto && (
          <ConteudoDasConfiguracoes
            detalhe={detalhe}
            membros={membros}
            onRemover={onRemover}
            onExcluir={() => setExcluirAberto(true)}
            aoMudarSujo={setSujo}
          />
        )}
      </Casca>
      <Modal
        aberto={confirmando}
        onFechar={() => setConfirmando(false)}
        rotuloId="cf-desc-t"
        aria-describedby="cf-desc-d"
        className="dv-confirmar"
      >
        <span className="dv-confirmar-icone text-terracota">
          <AlertTriangle aria-hidden="true" size={24} strokeWidth={1.8} />
        </span>
        <h2 id="cf-desc-t" className="dv-confirmar-titulo">
          Descartar alterações?
        </h2>
        <p id="cf-desc-d" className="m-0 text-muted-foreground">
          Você mudou os dados da campanha e ainda não salvou. Se fechar agora, as mudanças se
          perdem.
        </p>
        <div className="dv-confirmar-acoes">
          <button
            type="button"
            className="dv-link"
            onClick={() => setConfirmando(false)}
            data-autofoco
          >
            Continuar editando
          </button>
          <Button type="button" variant="perigo" onClick={fechar}>
            DESCARTAR
          </Button>
        </div>
      </Modal>
      <ModalExcluir
        campanhaId={detalhe.id}
        nome={detalhe.name}
        aberto={excluirAberto}
        onFechar={() => setExcluirAberto(false)}
      />
    </>
  )
}

/**
 * Engrenagem do jogador: "Sair da campanha" (pedir a saída ao mestre ou cancelar o pedido). Em sistema
 * com visual próprio vira "Configurações", com a Aparência em cima.
 */
export function ModalSaida({
  aberto,
  onFechar,
  detalhe,
}: {
  aberto: boolean
  onFechar: () => void
  detalhe: DetalheDaCampanha
}) {
  return (
    <Casca
      aberto={aberto}
      onFechar={onFechar}
      rotuloId="sd-titulo"
      titulo={sistemaTemTema(detalhe.system.slug) ? 'Configurações' : 'Sair da campanha'}
      className="max-w-[560px]"
    >
      {aberto && (
        <div className="flex flex-col gap-6 max-lg:gap-4">
          <TemaDoSistema detalhe={detalhe} />
          <ConteudoDaSaida detalhe={detalhe} />
        </div>
      )}
    </Casca>
  )
}
