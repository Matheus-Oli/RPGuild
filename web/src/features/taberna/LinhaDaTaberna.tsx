import type { LucideIcon } from 'lucide-react'
import { useRef, type CSSProperties, type PointerEvent, type ReactNode, type Ref } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import type { Pessoa } from '@/lib/api/taberna'
import { linkDoPerfil } from '@/lib/api/usuarios'
import { cn } from '@/lib/utils'

/** Quanto do arraste acende o fundo por inteiro, e o máximo para soltar valer a ação. */
const ACENDE_PX = 110
const SOLTA_PX = 150
const VOLTA = '.32s cubic-bezier(.215,.61,.355,1)'

export interface Arrasto {
  /** O que aparece no fundo vinho (RECUSAR, CANCELAR). */
  rotulo: string
  icone: LucideIcon
  /** A ação ao soltar além do limite; se devolver `false`, a linha volta ao lugar. */
  aoSoltar: () => Promise<boolean>
}

interface LinhaDaTabernaProps {
  ref?: Ref<HTMLLIElement>
  pessoa: Pessoa
  detalhe: string
  acoes: ReactNode
  /** Arrastar a linha para a esquerda faz a ação (PC e celular). */
  arrasto?: Arrasto
  className?: string
  style?: CSSProperties
}

/** Uma linha das listas da Taberna: avatar, nome, @nick com o detalhe e os botões. Avatar e nome abrem o perfil. */
export function LinhaDaTaberna({
  ref,
  pessoa,
  detalhe,
  acoes,
  arrasto,
  className,
  style,
}: LinhaDaTabernaProps) {
  const frente = useRef<HTMLDivElement>(null)
  const fundo = useRef<HTMLDivElement>(null)
  const arraste = useRef<{ x0: number; dx: number } | null>(null)

  const voltar = () => {
    if (frente.current) {
      frente.current.style.transition = `transform ${VOLTA}`
      frente.current.style.transform = ''
    }
    if (fundo.current) {
      fundo.current.style.transition = 'opacity .32s ease'
      fundo.current.style.opacity = '0'
    }
  }

  const apertar = (e: PointerEvent<HTMLDivElement>) => {
    if (!arrasto || e.button !== 0) return
    if ((e.target as Element).closest('button, a, input')) return
    arraste.current = { x0: e.clientX, dx: 0 }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // sem captura, o arraste para quando o ponteiro sai da linha
    }
    e.currentTarget.style.transition = 'none'
  }

  const mover = (e: PointerEvent<HTMLDivElement>) => {
    const a = arraste.current
    if (!a) return
    a.dx = Math.min(0, e.clientX - a.x0)
    e.currentTarget.style.transform = `translateX(${a.dx}px)`
    if (fundo.current) {
      fundo.current.style.transition = 'none'
      fundo.current.style.opacity = String(Math.min(1, -a.dx / ACENDE_PX))
    }
  }

  const soltar = (e: PointerEvent<HTMLDivElement>) => {
    const a = arraste.current
    if (!a) return
    arraste.current = null
    const el = e.currentTarget
    el.style.transition = `transform ${VOLTA}`
    if (arrasto && a.dx < -Math.min(SOLTA_PX, el.offsetWidth * 0.35)) {
      void arrasto.aoSoltar().then((foi) => {
        if (!foi) voltar()
      })
    } else voltar()
  }

  const desistir = () => {
    if (!arraste.current) return
    arraste.current = null
    voltar()
  }

  const Icone = arrasto?.icone

  return (
    <li ref={ref} className={cn('relative overflow-hidden border-b', className)} style={style}>
      {arrasto && Icone && (
        <div
          ref={fundo}
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-end gap-2.5 bg-vinho px-7 font-display text-[13px] font-bold tracking-[0.06em] text-papiro opacity-0"
        >
          <Icone size={18} strokeWidth={2} />
          {arrasto.rotulo}
        </div>
      )}
      <div
        ref={frente}
        data-arrasta={arrasto ? '' : undefined}
        onPointerDown={apertar}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={desistir}
        className="arrastavel relative flex flex-wrap items-center gap-x-3.5 gap-y-2.5 bg-papiro px-5 py-3.5"
      >
        <Link to={linkDoPerfil(pessoa.nick)} tabIndex={-1} aria-hidden="true">
          <Avatar nome={pessoa.name || pessoa.nick} url={pessoa.avatarUrl} />
        </Link>
        <div className="min-w-0 flex-[1_1_130px]">
          <Link
            to={linkDoPerfil(pessoa.nick)}
            className="block truncate font-semibold text-tinta no-underline hover:underline"
          >
            {pessoa.name}
          </Link>
          <div className="text-[15px] leading-5 text-muted-foreground">{detalhe}</div>
        </div>
        <div className="ml-auto flex shrink-0 gap-3.5">{acoes}</div>
      </div>
    </li>
  )
}

/** A linha de lista vazia ("Nenhum pedido novo."). */
export function LinhaVazia({ children }: { children: ReactNode }) {
  return <li className="border-b p-5 text-muted-foreground">{children}</li>
}
