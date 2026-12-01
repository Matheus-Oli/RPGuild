import { Hammer } from 'lucide-react'
import AnimatedContent from '@/components/reactbits/AnimatedContent'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'

interface EmConstrucaoProps {
  titulo: string
  /** Módulo em que a tela entra (ex.: "Contas"). */
  modulo: string
}

/** Tela provisória dentro do layout, até o módulo dela. */
export function EmConstrucao({ titulo, modulo }: EmConstrucaoProps) {
  return (
    <Pagina>
      <div className="mb-6 border-b pb-5">
        <TituloDaPagina>{titulo}</TituloDaPagina>
      </div>
      <AnimatedContent trigger="mount" distance={40} duration={0.8} ease="power2.out">
        <div className="flex flex-col items-center gap-3.5 rounded-[18px] border bg-papiro px-5 py-12 text-center lg:py-16">
          <span className="flex size-14 items-center justify-center rounded-full border border-[rgb(122_18_18/0.22)] bg-[rgb(122_18_18/0.08)] text-vinho">
            <Hammer aria-hidden="true" size={26} strokeWidth={1.8} />
          </span>
          <h2 className="m-0 font-cinzel text-xl leading-[26px] font-bold">Em construção</h2>
          <p className="m-0 max-w-[460px] text-muted-foreground">
            Esta tela chega com o módulo {modulo}. Enquanto isso, a Início já está pronta para
            explorar.
          </p>
        </div>
      </AnimatedContent>
    </Pagina>
  )
}
