import { Dices } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useRolarNaFicha } from '../rolagens/contexto'
import { tituloDoTeste } from '../rolagens/modo'
import type { TesteDaFicha } from '../sistemas/tipos'

interface RolavelProps {
  /** O que o clique rola; null (ex.: dano sem fórmula válida) deixa o número só para ler. */
  teste: TesteDaFicha | null
  className?: string
  /** O elemento quando não rola (quem não é dono, ou sem teste). */
  como?: 'span' | 'div'
  children: ReactNode
}

/**
 * Um número da ficha que rola ao ser clicado (Enter e Espaço também, por ser um botão), com o
 * estilo "rolável" do protótipo. Para quem não é dono, fica um texto comum.
 */
export function Rolavel({ teste, className, como: Como = 'span', children }: RolavelProps) {
  const { podeRolar, rolar, modo, extras } = useRolarNaFicha()
  if (!teste || !podeRolar) return <Como className={className}>{children}</Como>
  return (
    <button
      type="button"
      className={cn('rolavel', className)}
      aria-label={`Rolar ${teste.label}`}
      title={tituloDoTeste(teste, modo, extras)}
      onClick={() => void rolar(teste)}
    >
      {children}
    </button>
  )
}

/**
 * O dadinho ao lado de um campo editável que também rola (acerto e dano dos ataques, dano das
 * magias): o número continua editável, e o clique no dado rola. Some quando não há o que rolar.
 */
export function BotaoDeRolar({
  teste,
  className,
  tour,
}: {
  teste: TesteDaFicha | null
  className?: string
  /** O `data-tour` do dadinho, quando um passo do tour o destaca. */
  tour?: string
}) {
  const { podeRolar, rolar, modo, extras } = useRolarNaFicha()
  if (!teste || !podeRolar) return null
  return (
    <button
      type="button"
      className={cn('rolavel fx-rolar', className)}
      data-tour={tour}
      aria-label={`Rolar ${teste.label}`}
      title={tituloDoTeste(teste, modo, extras)}
      onClick={() => void rolar(teste)}
    >
      <Dices aria-hidden="true" size={15} strokeWidth={1.8} />
    </button>
  )
}
