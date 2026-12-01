import type { ReactNode } from 'react'
import AnimatedContent from '@/components/reactbits/AnimatedContent'

interface EstadoVazioProps {
  titulo: string
  texto: ReactNode
  acoes?: ReactNode
}

/** Card do empty state do protótipo (brasão, título, texto e botões). */
export function EstadoVazio({ titulo, texto, acoes }: EstadoVazioProps) {
  return (
    <AnimatedContent trigger="mount" distance={40} duration={0.8} ease="power2.out">
      <div className="flex flex-col items-center gap-3.5 overflow-hidden rounded-[18px] border bg-papiro px-5 py-10 text-center lg:gap-4 lg:px-6 lg:py-16">
        <img src="/img/brasao.webp" alt="" className="h-auto w-[72px] opacity-90 lg:w-[88px]" />
        <h2 className="m-0 font-cinzel text-xl leading-[26px] font-bold lg:text-[21px] lg:leading-7">
          {titulo}
        </h2>
        <p className="m-0 max-w-[460px] text-muted-foreground">{texto}</p>
        {acoes && <div className="mt-2 flex flex-wrap justify-center gap-3">{acoes}</div>}
      </div>
    </AnimatedContent>
  )
}
