import {
  Bell,
  Calendar,
  File,
  MessageCircle,
  Phone,
  Swords,
  Trash2,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useRef, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { quandoFoi } from '@/lib/datas'
import { reduzMovimento } from '@/lib/movimento'
import type { Notificacao } from '@/lib/tempo-real/sininho'
import { montarNotificacao, type Categoria } from './textos'

/** O dado do convite (o mesmo desenho do protótipo). */
function IconeDoConvite({ size, strokeWidth }: { size: number; strokeWidth: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2l8.7 5v10L12 22l-8.7-5V7z" />
      <path d="M12 6.5l4.8 8.3H7.2z" />
    </svg>
  )
}

/** Fundo e cor do ícone de cada categoria (`COR_N` do protótipo). */
const CATEGORIAS: Record<
  Categoria,
  { fundo: string; cor: string; Icone: LucideIcon | typeof IconeDoConvite }
> = {
  convite: { fundo: 'rgb(var(--vinho-rgb) / 0.12)', cor: 'var(--vinho)', Icone: IconeDoConvite },
  sessao: { fundo: 'rgb(var(--azul-rgb) / 0.14)', cor: 'var(--azul)', Icone: Calendar },
  conflito: { fundo: 'rgb(var(--terracota-rgb) / 0.15)', cor: 'var(--terracota)', Icone: Swords },
  amigo: { fundo: 'rgb(var(--azul-escuro-rgb) / 0.12)', cor: 'var(--azul-escuro)', Icone: Users },
  doc: { fundo: 'rgb(var(--papiro-escuro-rgb) / 0.55)', cor: 'var(--tinta)', Icone: File },
  mensagem: {
    fundo: 'rgb(var(--azul-escuro-rgb) / 0.12)',
    cor: 'var(--azul-escuro)',
    Icone: MessageCircle,
  },
  chamada: { fundo: 'rgb(var(--verde-rgb) / 0.14)', cor: 'var(--verde-texto)', Icone: Phone },
  outra: { fundo: 'rgb(var(--papiro-escuro-rgb) / 0.55)', cor: 'var(--tinta)', Icone: Bell },
}

/** Quanto do arraste acende o fundo por inteiro, e o máximo para soltar valer a remoção. */
const ACENDE_PX = 90
const SOLTA_PX = 120
const VOLTA = 'transform .28s cubic-bezier(.215,.61,.355,1)'

interface ItemDaNotificacaoProps {
  notificacao: Notificacao
  /** Posição na lista, para a entrada escalonada. */
  indice: number
  /** Clicou no aviso: marca como lido (e, se tiver link, vai para ele). */
  aoLer: (notificacao: Notificacao, temLink: boolean) => void
  /** Arrastou para a esquerda e soltou: apaga. */
  aoApagar: (notificacao: Notificacao) => void
}

export function ItemDaNotificacao({
  notificacao,
  indice,
  aoLer,
  aoApagar,
}: ItemDaNotificacaoProps) {
  const { categoria, partes, acao } = montarNotificacao(notificacao)
  const { fundo: fundoDoIcone, cor, Icone } = CATEGORIAS[categoria]
  const linha = useRef<HTMLLIElement>(null)
  const fundo = useRef<HTMLDivElement>(null)
  const arraste = useRef<{ x0: number; dx: number; moveu: boolean } | null>(null)
  // O clique que vem logo depois de um arraste não abre o aviso.
  const arrastou = useRef(false)

  const apertar = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    arraste.current = { x0: e.clientX, dx: 0, moveu: false }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // sem captura, o arraste para quando o ponteiro sai do item
    }
    e.currentTarget.style.transition = 'none'
  }

  const mover = (e: PointerEvent<HTMLElement>) => {
    const a = arraste.current
    if (!a) return
    a.dx = Math.min(0, e.clientX - a.x0)
    if (Math.abs(a.dx) > 6) a.moveu = true
    e.currentTarget.style.transform = `translateX(${a.dx}px)`
    if (fundo.current) {
      fundo.current.style.transition = 'none'
      fundo.current.style.opacity = String(Math.min(1, -a.dx / ACENDE_PX))
    }
  }

  const soltar = (e: PointerEvent<HTMLElement>, desistiu = false) => {
    const a = arraste.current
    if (!a) return
    arraste.current = null
    arrastou.current = a.moveu
    const el = e.currentTarget
    const largura = el.offsetWidth
    el.style.transition = VOLTA

    if (desistiu || a.dx >= -Math.min(SOLTA_PX, largura * 0.35)) {
      el.style.transform = ''
      if (fundo.current) {
        fundo.current.style.transition = 'opacity .28s ease'
        fundo.current.style.opacity = '0'
      }
      return
    }

    // Sai pela esquerda, a linha fecha e só então some da lista.
    const li = linha.current
    if (!li || reduzMovimento()) {
      aoApagar(notificacao)
      return
    }
    el.style.transform = `translateX(${-largura}px)`
    window.setTimeout(() => {
      li.style.height = `${li.offsetHeight}px`
      li.style.transition = 'height .25s ease'
      void li.offsetHeight
      li.style.height = '0px'
      window.setTimeout(() => aoApagar(notificacao), 260)
    }, 240)
  }

  const clicar = (e: MouseEvent<HTMLElement>) => {
    if (arrastou.current) {
      arrastou.current = false
      e.preventDefault()
      return
    }
    aoLer(notificacao, acao !== null)
  }

  const eventos = {
    onPointerDown: apertar,
    onPointerMove: mover,
    onPointerUp: (e: PointerEvent<HTMLElement>) => soltar(e),
    onPointerCancel: (e: PointerEvent<HTMLElement>) => soltar(e, true),
    onDragStart: (e: MouseEvent<HTMLElement>) => e.preventDefault(),
    onClick: clicar,
    draggable: false,
    className: 'np-item',
  }

  const conteudo = (
    <>
      <span className="np-ico" style={{ background: fundoDoIcone, color: cor }}>
        <Icone size={18} strokeWidth={1.7} />
      </span>
      <span className="flex min-w-0 flex-auto flex-col gap-0.5">
        <span className="leading-[22px]">
          {partes.map(([texto, negrito], i) => (
            <span key={i} style={{ fontWeight: negrito ? 700 : 500 }}>
              {texto}
            </span>
          ))}
        </span>
        <span className="text-sm text-[rgb(var(--tinta-rgb)/0.65)]">
          {quandoFoi(notificacao.createdAt)}
          {acao && (
            <>
              {' · '}
              <span className="font-semibold text-azul-escuro">{acao.rotulo}</span>
            </>
          )}
        </span>
      </span>
      <span aria-label="Não lida" className="mt-2 size-[9px] flex-none rounded-full bg-vinho" />
    </>
  )

  return (
    <li ref={linha} className="np-li" style={{ '--i': indice } as CSSProperties}>
      <div ref={fundo} className="np-fundo" aria-hidden="true">
        <Trash2 size={16} strokeWidth={1.9} />
        REMOVER
      </div>
      {acao ? (
        <Link to={acao.para} {...eventos}>
          {conteudo}
        </Link>
      ) : (
        <button type="button" {...eventos}>
          {conteudo}
        </button>
      )}
    </li>
  )
}
