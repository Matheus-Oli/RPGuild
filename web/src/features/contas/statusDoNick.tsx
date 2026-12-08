import { AlertTriangle, Check, LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import type { EstadoDoNick } from './useNickDisponivel'

interface Status {
  mensagem: ReactNode
  tom: 'neutro' | 'ok' | 'erro'
  /** O nick não pode ser enviado assim. */
  bloqueia: boolean
}

/**
 * Texto, cor e ícone do status do nick abaixo do campo (cadastro e perfil).
 * `dica` é o texto de quando ainda não há o que dizer.
 */
export function statusDoNick(estado: EstadoDoNick, dica: string, textoEmUso: string): Status {
  switch (estado) {
    case 'atual':
      return { mensagem: 'Este é o seu nick atual.', tom: 'neutro', bloqueia: false }
    case 'verificando':
      return {
        mensagem: (
          <>
            <LoaderCircle aria-hidden="true" size={15} className="flex-none animate-spin" />
            Verificando...
          </>
        ),
        tom: 'neutro',
        bloqueia: false,
      }
    case 'livre':
      return {
        mensagem: (
          <>
            <Check aria-hidden="true" size={15} strokeWidth={2.4} className="flex-none" />
            Disponível!
          </>
        ),
        tom: 'ok',
        bloqueia: false,
      }
    case 'em-uso':
      return {
        mensagem: (
          <>
            <AlertTriangle aria-hidden="true" size={15} strokeWidth={1.8} className="flex-none" />
            {textoEmUso}
          </>
        ),
        tom: 'erro',
        bloqueia: true,
      }
    default:
      return { mensagem: dica, tom: 'neutro', bloqueia: false }
  }
}
