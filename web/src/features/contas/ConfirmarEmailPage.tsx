import { useMutation, useQueryClient } from '@tanstack/react-query'
import { LoaderCircle } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { confirmarEmail } from '@/lib/api/contas'
import { ERRO_DE_CONEXAO } from '@/lib/api/formulario'
import { chaveDoPerfil, useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { CartaoDeConta } from './CartaoDeConta'

/**
 * Link do e-mail de troca de endereço (`/confirmar-email?token=`). Confirma sozinha ao abrir; com
 * a sessão aberta, vai com o Bearer e a sessão continua (as outras caem).
 */
export function ConfirmarEmailPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const { status, logado } = useUsuario()
  const queryClient = useQueryClient()
  const { mutate, isPending, isSuccess, isIdle, error } = useMutation({
    mutationFn: confirmarEmail,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chaveDoPerfil }),
  })

  // Espera a sessão ser restaurada, para mandar o Bearer se houver; e confirma uma vez só.
  const disparou = useRef(false)
  useEffect(() => {
    if (!token || status === 'verificando' || disparou.current) return
    disparou.current = true
    mutate(token)
  }, [token, status, mutate])

  const destino = logado ? (
    <Button asChild className="w-full">
      <Link to="/perfil">IR PARA O PERFIL</Link>
    </Button>
  ) : (
    <Button asChild className="w-full">
      <Link to="/login">ENTRAR</Link>
    </Button>
  )

  let conteudo
  if (!token || (isApiError(error) && error.status === 400)) {
    conteudo = (
      <>
        <AvisoDoFormulario tipo="erro">
          Este link expirou ou já foi usado. Peça a troca de e-mail de novo no seu perfil.
        </AvisoDoFormulario>
        {destino}
      </>
    )
  } else if (isApiError(error) && error.status === 409) {
    conteudo = (
      <>
        <AvisoDoFormulario tipo="erro">
          Este e-mail passou a ser usado por outra conta. Peça a troca para outro endereço no seu
          perfil.
        </AvisoDoFormulario>
        {destino}
      </>
    )
  } else if (error) {
    conteudo = (
      <>
        <AvisoDoFormulario tipo="erro">{ERRO_DE_CONEXAO}</AvisoDoFormulario>
        <Button type="button" className="w-full" onClick={() => mutate(token)}>
          TENTAR DE NOVO
        </Button>
      </>
    )
  } else if (isSuccess) {
    conteudo = (
      <>
        <AvisoDoFormulario tipo="sucesso">
          E-mail confirmado. A partir de agora, entre com o endereço novo.
        </AvisoDoFormulario>
        {destino}
      </>
    )
  } else {
    conteudo = (
      <p role="status" className="m-0 flex items-center justify-center gap-2 text-muted-foreground">
        <LoaderCircle aria-hidden="true" size={18} className="animate-spin" />
        {isPending || isIdle ? 'Confirmando o seu e-mail...' : null}
      </p>
    )
  }

  return (
    <CartaoDeConta
      titulo="Confirmar e-mail"
      subtitulo="O último passo para trocar o e-mail da sua conta."
    >
      <div className="flex flex-col gap-[18px]">{conteudo}</div>
    </CartaoDeConta>
  )
}
