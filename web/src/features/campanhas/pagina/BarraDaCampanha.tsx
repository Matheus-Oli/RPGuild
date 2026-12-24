import { Dialog } from 'radix-ui'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import type { IdDaArea } from './areas'
import { ContaDoChat, EmChamada, Selo, type MenuDaCampanhaProps } from './MenuLateral'
import { ancoraDaSecao, SECOES } from './secoes'

/** Campo que abre o teclado virtual: com ele em foco, a barra sai do caminho. */
const CAMPO_DE_TEXTO =
  'input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=reset],[type=range],[type=color],[type=file]),textarea,select,[contenteditable]:not([contenteditable=false])'

/** Acima disto, a barra usa os nomes curtos: os inteiros não cabem na largura de cada item. */
const ITENS_COM_NOME_INTEIRO = 6

/** Quanto arrastar a lista para baixo até ela fechar. */
const ARRASTO_QUE_FECHA = 60

function useDigitando() {
  const [digitando, setDigitando] = useState(false)
  useEffect(() => {
    const conferir = () => {
      const el = document.activeElement
      setDigitando(el instanceof HTMLElement && el.matches(CAMPO_DE_TEXTO))
    }
    // O foco sai antes de entrar no próximo: confere depois que ele assentar.
    const depois = () => requestAnimationFrame(conferir)
    document.addEventListener('focusin', conferir)
    document.addEventListener('focusout', depois)
    return () => {
      document.removeEventListener('focusin', conferir)
      document.removeEventListener('focusout', depois)
    }
  }, [])
  return digitando
}

/**
 * Celular: a barra fixa embaixo, com ícone e nome das áreas. A área com uma seção abre direto; a que
 * tem várias (Mesa e Grupo) sobe uma lista com elas, logo acima da barra. Fica num portal no `body`:
 * dentro de um ancestral com `transform`, o `fixed` ficaria preso nele.
 */
export function BarraDaCampanha({
  areas,
  area,
  atual,
  irParaArea,
  irPara,
  ehNova,
  naoLidas,
  naChamada,
  escondida,
}: MenuDaCampanhaProps & {
  /** Uma tela cheia cobre a página. */
  escondida: boolean
}) {
  const digitando = useDigitando() || escondida
  const barra = useRef<HTMLElement>(null)
  const [listaDe, setListaDe] = useState<IdDaArea | null>(null)
  const inicioDoToque = useRef(0)
  const [arrasto, setArrasto] = useState(0)
  const lista = areas.find((a) => a.id === listaDe)
  const fechar = () => {
    setListaDe(null)
    setArrasto(0)
  }

  return createPortal(
    <div className="camp-celular">
      <div
        aria-hidden="true"
        className={cn('camp-lista-fundo', lista && 'aberta')}
        onClick={fechar}
      />
      {/* Sem `modal`: a barra continua clicável com a lista aberta, para trocar de área direto. */}
      <Dialog.Root modal={false} open={!!lista} onOpenChange={(aberta) => !aberta && fechar()}>
        <Dialog.Content
          className="camp-lista"
          aria-describedby={undefined}
          style={arrasto ? { translate: `0 ${arrasto}px`, transition: 'none' } : undefined}
          onInteractOutside={(e) => {
            if (barra.current?.contains(e.target as Node)) e.preventDefault()
          }}
          // Quem escolhe rola a página: devolver o foco à barra não deve puxar a tela.
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          {/* Arrastar o topo para baixo fecha; o resto da lista rola. */}
          <div
            className="camp-lista-topo"
            onTouchStart={(e) => {
              inicioDoToque.current = e.touches[0].clientY
            }}
            onTouchMove={(e) =>
              setArrasto(Math.max(0, e.touches[0].clientY - inicioDoToque.current))
            }
            onTouchEnd={() => (arrasto > ARRASTO_QUE_FECHA ? fechar() : setArrasto(0))}
          >
            <span aria-hidden="true" className="camp-lista-alca" />
            <Dialog.Title className="camp-lista-titulo">{lista?.titulo}</Dialog.Title>
          </div>
          <ul className="m-0 list-none p-0">
            {lista?.secoes.map((id) => {
              const { titulo, icone: Icone } = SECOES.find((s) => s.id === id)!
              const ativa = lista.id === area && id === atual
              return (
                <li key={id}>
                  <a
                    href={`#${ancoraDaSecao(id)}`}
                    className={cn('camp-lista-item', ativa && 'ativa')}
                    aria-current={ativa ? 'location' : undefined}
                    onClick={(e) => {
                      e.preventDefault()
                      fechar()
                      irPara(id)
                    }}
                  >
                    <Icone aria-hidden="true" size={24} strokeWidth={1.6} />
                    {titulo}
                    {ehNova(id) && <Selo />}
                  </a>
                </li>
              )
            })}
          </ul>
        </Dialog.Content>
      </Dialog.Root>
      <nav
        ref={barra}
        aria-label="Seções da campanha"
        className={cn('camp-barra', digitando && 'escondida', lista && 'com-lista')}
        inert={digitando}
        data-tour="campanha-menu"
      >
        {areas.map(({ id, titulo, curto, icone: Icone, secoes }) => {
          const temLista = secoes.length > 1
          const conta = id === 'chat' ? naoLidas : 0
          const ligada = id === 'chat' && naChamada
          const nome = areas.length > ITENS_COM_NOME_INTEIRO ? (curto ?? titulo) : titulo
          return (
            <button
              key={id}
              type="button"
              className={cn('camp-barra-item', (listaDe ?? area) === id && 'ativa')}
              aria-current={area === id ? 'page' : undefined}
              aria-haspopup={temLista ? 'dialog' : undefined}
              aria-expanded={temLista ? listaDe === id : undefined}
              onClick={() => {
                if (temLista && listaDe !== id) {
                  setListaDe(id)
                  return
                }
                fechar()
                if (!temLista) irParaArea(id)
              }}
            >
              <span className="relative flex">
                <Icone aria-hidden="true" size={24} strokeWidth={1.6} />
                {conta > 0 && <ContaDoChat total={conta} />}
                {ligada && <EmChamada />}
                {!conta && !ligada && secoes.some(ehNova) && (
                  <span className="camp-novidade-ponto">
                    <span className="sr-only">Novidade:</span>
                  </span>
                )}
              </span>
              <span>{nome}</span>
            </button>
          )
        })}
      </nav>
    </div>,
    document.body,
  )
}
