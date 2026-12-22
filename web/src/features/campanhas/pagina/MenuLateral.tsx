import { Menu, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { AreaDaCampanha, IdDaArea } from './areas'
import { ancoraDaSecao, SECOES, type IdDaSecao } from './secoes'

interface MenuLateralProps {
  /** As áreas que esta pessoa vê, já sem as seções que a campanha não tem. */
  areas: AreaDaCampanha[]
  area: IdDaArea
  /** A seção que está na tela, dentro da área aberta. */
  atual: IdDaSecao
  irParaArea: (id: IdDaArea) => void
  irPara: (id: IdDaSecao) => void
}

function Itens({ areas, area, atual, irParaArea, irPara }: MenuLateralProps) {
  return (
    <ul className="camp-lat-lista">
      {areas.map(({ id, titulo, icone: Icone, secoes }) => {
        const ativa = id === area
        return (
          <li key={id}>
            <button
              type="button"
              className={cn('camp-lat-item', ativa && 'ativa')}
              aria-current={ativa ? 'page' : undefined}
              onClick={() => irParaArea(id)}
            >
              <Icone aria-hidden="true" size={20} strokeWidth={1.7} />
              {titulo}
            </button>
            {/* Com mais de uma seção, a área aberta mostra os atalhos para cada uma. */}
            {ativa && secoes.length > 1 && (
              <ul className="camp-lat-sub">
                {secoes.map((s) => (
                  <li key={s}>
                    <a
                      href={`#${ancoraDaSecao(s)}`}
                      className={cn('camp-lat-subitem', atual === s && 'ativa')}
                      aria-current={atual === s ? 'location' : undefined}
                      onClick={(e) => {
                        e.preventDefault()
                        irPara(s)
                      }}
                    >
                      {SECOES.find((x) => x.id === s)!.titulo}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** PC: a coluna fixa à esquerda do conteúdo, abaixo do banner e do menu do site. */
export function MenuLateral(props: MenuLateralProps) {
  return (
    <nav aria-label="Seções da campanha" className="camp-lat" data-tour="campanha-menu">
      <Itens {...props} />
    </nav>
  )
}

/** Celular: a faixa com o ☰ e o nome da área, que abre o mesmo menu numa gaveta à esquerda. */
export function GavetaDaCampanha({
  nome,
  ...props
}: MenuLateralProps & {
  /** O nome da campanha, no topo da gaveta. */
  nome: string
}) {
  const [aberta, setAberta] = useState(false)
  const atual = props.areas.find((a) => a.id === props.area)
  return (
    <Dialog.Root open={aberta} onOpenChange={setAberta}>
      <div className="camp-faixa">
        <Dialog.Trigger className="camp-faixa-btn" data-tour="campanha-menu">
          <Menu aria-hidden="true" size={20} strokeWidth={1.8} />
          <span className="sr-only">Abrir as seções da campanha. Agora em:</span>
          {atual?.titulo}
        </Dialog.Trigger>
      </div>
      <Dialog.Portal>
        <Dialog.Overlay className="camp-gaveta-fundo" />
        <Dialog.Content
          className="camp-gaveta"
          aria-describedby={undefined}
          // Ao escolher, quem rola a página é o menu: devolver o foco ao ☰ puxaria a tela de volta.
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <div className="camp-gaveta-topo">
            <Dialog.Title className="camp-gaveta-nome">{nome}</Dialog.Title>
            <Dialog.Close className="camp-gaveta-fechar" aria-label="Fechar">
              <X aria-hidden="true" size={20} strokeWidth={1.8} />
            </Dialog.Close>
          </div>
          <nav aria-label="Seções da campanha">
            <Itens
              {...props}
              irParaArea={(id) => {
                setAberta(false)
                props.irParaArea(id)
              }}
              irPara={(id) => {
                setAberta(false)
                props.irPara(id)
              }}
            />
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
