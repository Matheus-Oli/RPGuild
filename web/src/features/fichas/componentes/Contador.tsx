import { cn } from '@/lib/utils'
import { useEdicao } from './edicao'

interface ContadorProps {
  total: number
  usados: number
  aoMudar: (usados: number) => void
  /** Texto de cada marca, para leitor de tela (ex.: "Espaço 2 de nível 1, usado"). */
  rotulo: (indice: number, usado: boolean) => string
  /** Losango (espaços, dados de vida) ou bolinha (testes contra a morte). */
  forma?: 'losango' | 'bola'
  /** Cor da bolinha (sucesso em azul, falha em vinho). */
  cor?: string
}

/**
 * Marcas para contar usos (espaços de magia, salvaguardas contra a morte). Clicar numa marca
 * acesa apaga a partir dela; numa apagada, acende até ela.
 */
export function Contador({
  total,
  usados,
  aoMudar,
  rotulo,
  forma = 'losango',
  cor,
}: ContadorProps) {
  const editavel = useEdicao()
  return (
    <>
      {Array.from({ length: total }, (_, i) => {
        const usado = i < usados
        return (
          <button
            key={i}
            type="button"
            className={cn(forma === 'losango' ? 'fx-pip' : 'hp-pip', usado && 'on')}
            style={cor ? { borderColor: cor, background: usado ? cor : undefined } : undefined}
            aria-label={rotulo(i, usado)}
            aria-pressed={usado}
            disabled={!editavel}
            onClick={() => aoMudar(usado ? i : i + 1)}
          />
        )
      })}
    </>
  )
}
