import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import { ancoraDaSecao, SECOES, type IdDaSecao, type SecaoDoMenu } from './secoes'

interface NavegacaoProps {
  atual: IdDaSecao
  irPara: (id: IdDaSecao) => void
}

/** Onde a pílula gruda no PC: o menu do site (84px) e 12px de folga (o `top` de `.camp-abas`). */
const TOPO_DA_PILULA = 96

/** As seções da barra de baixo do celular, com o nome curto (Visão geral e Rolagens ficam só na página). */
const NA_BARRA: { id: IdDaSecao; nome: string }[] = [
  { id: 'jogadores', nome: 'Jogadores' },
  { id: 'sessoes', nome: 'Sessões' },
  { id: 'fichas', nome: 'Fichas' },
  { id: 'documentos', nome: 'Documentos' },
]

/** Campo que abre o teclado virtual: com ele em foco, a barra de baixo sai do caminho. */
const CAMPO_DE_TEXTO =
  'input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=reset],[type=range],[type=color],[type=file]),textarea,select,[contenteditable]:not([contenteditable=false])'

/**
 * Abas das seções logo abaixo do banner (só no PC). Ao rolar, viram uma pílula centralizada abaixo
 * do menu do site, sem Abrir tudo / Recolher tudo. Um sentinela logo acima delas diz quando grudaram.
 */
export function AbasDaCampanha({
  secoes,
  atual,
  irPara,
  abrirTudo,
  recolherTudo,
}: NavegacaoProps & {
  /** As seções que estão na página (o Mapa só com ele ligado). */
  secoes: SecaoDoMenu[]
  abrirTudo: () => void
  recolherTudo: () => void
}) {
  const sentinela = useRef<HTMLDivElement>(null)
  const [grudada, setGrudada] = useState(false)

  useEffect(() => {
    const el = sentinela.current
    if (!el) return
    // Grudou quando o sentinela passa acima da linha onde a pílula para (não quando sai por baixo).
    const observador = new IntersectionObserver(
      ([e]) => setGrudada(!e.isIntersecting && e.boundingClientRect.top < TOPO_DA_PILULA),
      { rootMargin: `-${TOPO_DA_PILULA}px 0px 0px 0px` },
    )
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  return (
    <>
      <div ref={sentinela} aria-hidden="true" className="-mb-px h-px max-lg:hidden" />
      <nav
        aria-label="Seções da campanha"
        className={cn('camp-abas max-lg:hidden', grudada && 'grudada')}
        data-tour="campanha-menu"
      >
        <div className="camp-abas-in">
          <ul className="camp-abas-lista">
            {secoes.map(({ id, titulo, icone: Icone }) => (
              <li key={id}>
                <a
                  href={`#${ancoraDaSecao(id)}`}
                  className={cn('camp-aba', atual === id && 'ativa')}
                  aria-current={atual === id ? 'location' : undefined}
                  onClick={(e) => {
                    e.preventDefault()
                    irPara(id)
                  }}
                >
                  <Icone aria-hidden="true" size={16} strokeWidth={1.7} />
                  {titulo}
                </a>
              </li>
            ))}
          </ul>
          <div className="camp-abas-acoes flex flex-none gap-3">
            <button type="button" className="camp-abas-mini" onClick={abrirTudo}>
              Abrir tudo
            </button>
            <button type="button" className="camp-abas-mini" onClick={recolherTudo}>
              Recolher tudo
            </button>
          </div>
        </div>
      </nav>
    </>
  )
}

/**
 * Barra fixa no rodapé do celular (só abaixo de 1024px), com ícone e nome. Some enquanto um campo de texto está em foco
 * (o teclado virtual está aberto). Vai num portal no `body`: dentro de um ancestral com
 * `transform`, o `fixed` ficaria preso nele.
 */
export function BarraDaCampanha({ atual, irPara }: NavegacaoProps) {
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

  return createPortal(
    <nav
      aria-label="Seções da campanha"
      className={cn('camp-barra', digitando && 'escondida')}
      inert={digitando}
      data-tour="campanha-menu"
    >
      {NA_BARRA.map(({ id, nome }) => {
        const Icone = SECOES.find((s) => s.id === id)!.icone
        return (
          <a
            key={id}
            href={`#${ancoraDaSecao(id)}`}
            className={cn('camp-barra-item', atual === id && 'ativa')}
            aria-current={atual === id ? 'location' : undefined}
            onClick={(e) => {
              e.preventDefault()
              irPara(id)
            }}
          >
            <Icone aria-hidden="true" size={20} strokeWidth={1.7} />
            <span>{nome}</span>
          </a>
        )
      })}
    </nav>,
    document.body,
  )
}
