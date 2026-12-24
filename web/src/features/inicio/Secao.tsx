import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import AnimatedContent from '@/components/reactbits/AnimatedContent'
import { Button } from '@/components/ui/button'
import { useUsuario } from '@/lib/api/me'
import { linkDeLogin } from '@/lib/rotas'
import { cn } from '@/lib/utils'

export interface ItemDaLista {
  icone: ReactNode
  texto: string
}

interface SecaoProps {
  id: string
  numero: string
  rotulo: string
  titulo: string
  texto: string
  itens: ItemDaLista[]
  cta: { texto: string; aba: string }
  /** Texto à direita e imagem à esquerda (as seções pares). */
  invertida?: boolean
  /** Linha que se desenha acima da seção (todas menos a primeira). */
  separador?: boolean
  visual: ReactNode
}

/** A seção passou de 90% da altura da tela (o mesmo gatilho do protótipo). */
function useNaTela<T extends Element>() {
  const ref = useRef<T>(null)
  const [naTela, setNaTela] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setNaTela(true)
          obs.disconnect()
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return [ref, naTela] as const
}

/** CTA: logado vai direto para a aba; sem login, para o login com volta para a aba. */
function Cta({ texto, aba }: { texto: string; aba: string }) {
  const { logado } = useUsuario()
  return (
    <Button asChild size="sm" className="mt-2 self-start font-cinzel!">
      <Link to={logado ? aba : linkDeLogin(aba)}>
        {texto} <span aria-hidden="true">→</span>
      </Link>
    </Button>
  )
}

/** Numerais cuja ponta subiria até a linha que separa as seções. */
const NUMERAIS_ALTOS = ['IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

const REVELAR = { distance: 100, duration: 0.8, ease: 'power2.out', threshold: 0.1 } as const

export function Secao({
  id,
  numero,
  rotulo,
  titulo,
  texto,
  itens,
  cta,
  invertida,
  separador,
  visual,
}: SecaoProps) {
  const [ref, naTela] = useNaTela<HTMLDivElement>()

  return (
    <section id={id} aria-labelledby={`${id}-titulo`}>
      <div
        ref={ref}
        className={cn(
          'relative isolate mx-auto box-border flex max-w-[1200px] flex-wrap items-center gap-8 px-5 py-14 md:gap-16 md:px-8 md:py-24',
          invertida && 'flex-row-reverse',
          separador && 'secao-sep',
          naTela && 'is-in',
        )}
      >
        <span
          className={cn('num-deco right-2', invertida ? 'md:right-0' : 'md:right-auto md:left-0')}
          style={NUMERAIS_ALTOS.includes(numero) ? { top: 72 } : undefined}
          aria-hidden="true"
        >
          {numero}
        </span>
        <AnimatedContent
          {...REVELAR}
          stagger={0.06}
          className="flex flex-[1_1_280px] flex-col gap-4 md:flex-[1_1_420px]"
        >
          <span className="font-cinzel text-[13px] leading-none font-bold tracking-[0.18em] text-vinho uppercase">
            {rotulo}
          </span>
          <h2
            id={`${id}-titulo`}
            className="m-0 -mt-1 font-cinzel text-[26px] leading-[34px] font-bold md:text-[30px] md:leading-10"
          >
            {titulo}
          </h2>
          <p className="m-0 text-muted-foreground">{texto}</p>
          <ul className="lista-ico">
            {itens.map((item) => (
              <li key={item.texto}>
                <span className="li-ico">{item.icone}</span>
                <span>{item.texto}</span>
              </li>
            ))}
          </ul>
          <Cta {...cta} />
        </AnimatedContent>
        <AnimatedContent
          {...REVELAR}
          delay={0.32}
          data-par=""
          className="vis-wrap flex-[1_1_280px] md:flex-[1_1_420px]"
        >
          {visual}
        </AnimatedContent>
      </div>
    </section>
  )
}
