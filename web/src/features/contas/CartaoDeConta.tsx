import type { ReactNode } from 'react'
import AnimatedContent from '@/components/reactbits/AnimatedContent'
import FadeContent from '@/components/reactbits/FadeContent'
import { reduzMovimento } from '@/lib/movimento'

interface CartaoDeContaProps {
  titulo: string
  subtitulo: ReactNode
  children: ReactNode
}

/**
 * Fundo das telas de conta (login, cadastro, senha, confirmação de e-mail): a paisagem do hero
 * escurecida e o cartão de papiro no centro, com o brasão, o título e o subtítulo.
 */
export function CartaoDeConta({ titulo, subtitulo, children }: CartaoDeContaProps) {
  return (
    <main className="relative flex flex-auto items-center justify-center overflow-hidden px-4 py-10 lg:min-h-[760px] lg:px-6 lg:py-16">
      <video
        aria-hidden="true"
        className="absolute inset-0 size-full object-cover"
        autoPlay={!reduzMovimento()}
        muted
        loop
        playsInline
        preload="metadata"
      >
        <source src="/video/hero.webm" type="video/webm" />
        <source src="/video/hero.mp4" type="video/mp4" />
      </video>
      <div aria-hidden="true" className="absolute inset-0 bg-[rgb(var(--sombra-rgb)/0.72)]" />
      <AnimatedContent
        trigger="mount"
        distance={40}
        duration={0.8}
        ease="power2.out"
        className="relative w-full max-w-[440px]"
      >
        <div className="box-border w-full overflow-hidden rounded-[18px] border bg-[rgb(var(--papiro-rgb)/0.97)] px-6 py-8 sm:px-9 sm:py-10">
          <div className="mb-7 flex flex-col items-center gap-2 text-center">
            <img src="/img/logo.png" alt="" className="h-[46px] w-10" />
            <FadeContent trigger="mount" duration={0.9}>
              <h1 className="m-0 font-display text-[26px] leading-[34px] font-bold sm:text-[30px] sm:leading-10">
                {titulo}
              </h1>
            </FadeContent>
            <p className="m-0 text-muted-foreground">{subtitulo}</p>
          </div>
          {children}
        </div>
      </AnimatedContent>
    </main>
  )
}
