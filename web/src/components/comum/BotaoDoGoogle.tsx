import { useEffect, useRef, useState } from 'react'
import { carregarGoogle, GOOGLE_CLIENT_ID, type OpcoesDoBotao } from '@/lib/google'
import { cn } from '@/lib/utils'

/** Limites de largura do botão oficial. */
const LARGURA_MINIMA = 200
const LARGURA_MAXIMA = 400

interface BotaoDoGoogleProps {
  /** Recebe o ID token da conta que a pessoa escolheu. */
  onCredencial: (idToken: string) => void
  /** O botão oficial não tem "desabilitado": enquanto true, ele fica sem clique. */
  ocupado?: boolean
  texto?: OpcoesDoBotao['text']
  className?: string
}

/**
 * Botão oficial do Google Identity Services, no tema claro e na largura do contêiner (até 400 px,
 * o máximo do Google). Só renderize com `googleHabilitado`.
 */
export function BotaoDoGoogle({
  onCredencial,
  ocupado = false,
  texto = 'continue_with',
  className,
}: BotaoDoGoogleProps) {
  const ref = useRef<HTMLDivElement>(null)
  const callback = useRef(onCredencial)
  const [falhou, setFalhou] = useState(false)

  useEffect(() => {
    callback.current = onCredencial
  }, [onCredencial])

  useEffect(() => {
    let ativo = true
    carregarGoogle()
      .then((google) => {
        const elemento = ref.current
        if (!ativo || !elemento) return
        google.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (resposta) => callback.current(resposta.credential),
          auto_select: false,
          cancel_on_tap_outside: true,
        })
        const largura = Math.min(
          LARGURA_MAXIMA,
          Math.max(LARGURA_MINIMA, Math.floor(elemento.clientWidth)),
        )
        google.renderButton(elemento, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: texto,
          shape: 'rectangular',
          logo_alignment: 'center',
          width: largura,
          locale: 'pt-BR',
        })
      })
      .catch(() => {
        if (ativo) setFalhou(true)
      })
    return () => {
      ativo = false
    }
  }, [texto])

  if (falhou) {
    return (
      <p className={cn('m-0 text-center text-[15px] text-muted-foreground', className)}>
        Não foi possível carregar o botão do Google. Recarregue a página para tentar de novo.
      </p>
    )
  }

  return (
    <div
      ref={ref}
      aria-busy={ocupado}
      className={cn(
        'flex min-h-[44px] w-full justify-center',
        ocupado && 'pointer-events-none opacity-60',
        className,
      )}
    />
  )
}
