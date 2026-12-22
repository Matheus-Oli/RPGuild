import { ArrowLeft, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { gravarJson, lerJson } from '@/lib/armazenamento'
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

function Itens({
  areas,
  area,
  atual,
  irParaArea,
  irPara,
  soIcones = false,
}: MenuLateralProps & { soIcones?: boolean }) {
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
              title={soIcones ? titulo : undefined}
              onClick={() => irParaArea(id)}
            >
              <Icone aria-hidden="true" size={20} strokeWidth={1.7} />
              <span className={cn(soIcones && 'sr-only')}>{titulo}</span>
            </button>
            {/* Com mais de uma seção, a área aberta mostra os atalhos para cada uma. */}
            {ativa && !soIcones && secoes.length > 1 && (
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

/** Abaixo disto o menu do site não cabe ao lado da barra inteira: ela fica só com os ícones. */
const ESTREITO = '(max-width: 1279.98px)'
const CHAVE_RECOLHIDO = 'rpguild-menu-da-campanha-recolhido'

function useTelaEstreita() {
  return useSyncExternalStore(
    (avisar) => {
      const media = window.matchMedia(ESTREITO)
      media.addEventListener('change', avisar)
      return () => media.removeEventListener('change', avisar)
    },
    () => window.matchMedia(ESTREITO).matches,
    () => false,
  )
}

/**
 * PC: a barra colada na borda esquerda, da altura da tela, como a de um painel. O site inteiro (menu,
 * banner, conteúdo e rodapé) anda para a direita dela. Recolhe para só os ícones, e o navegador
 * lembra a escolha.
 */
export function MenuLateral({ nome, ...props }: MenuLateralProps & { nome: string }) {
  const estreita = useTelaEstreita()
  const [recolhido, setRecolhido] = useState(() => lerJson(CHAVE_RECOLHIDO, false))
  const soIcones = estreita || recolhido
  const Alternar = recolhido ? PanelLeftOpen : PanelLeftClose
  const rotulo = recolhido ? 'Expandir menu' : 'Recolher menu'

  return createPortal(
    <aside className={cn('camp-lat', soIcones && 'recolhida')}>
      <Link
        to="/campanhas"
        className="camp-lat-item camp-lat-voltar"
        title={soIcones ? 'Voltar para Campanhas' : undefined}
      >
        <ArrowLeft aria-hidden="true" size={20} strokeWidth={1.7} />
        <span className={cn(soIcones && 'sr-only')}>Campanhas</span>
      </Link>
      {!soIcones && <p className="camp-lat-nome">{nome}</p>}
      <nav aria-label="Seções da campanha" className="camp-lat-meio" data-tour="campanha-menu">
        <Itens {...props} soIcones={soIcones} />
      </nav>
      {!estreita && (
        <button
          type="button"
          className="camp-lat-item camp-lat-recolher"
          title={soIcones ? rotulo : undefined}
          aria-expanded={!recolhido}
          onClick={() => {
            gravarJson(CHAVE_RECOLHIDO, !recolhido)
            setRecolhido(!recolhido)
          }}
        >
          <Alternar aria-hidden="true" size={20} strokeWidth={1.7} />
          <span className={cn(soIcones && 'sr-only')}>{rotulo}</span>
        </button>
      )}
    </aside>,
    document.body,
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
