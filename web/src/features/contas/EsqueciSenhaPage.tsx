import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { pedirRedefinicao } from '@/lib/api/contas'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import { CartaoDeConta } from './CartaoDeConta'
import { esquemaDoEmail } from './regras'

const esquema = z.object({ email: esquemaDoEmail })

type Dados = z.infer<typeof esquema>

export function EsqueciSenhaPage() {
  const [enviado, setEnviado] = useState(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema) })

  // A API responde 204 com ou sem conta para o e-mail: a mensagem é sempre a mesma.
  const enviar = handleSubmit(async ({ email }) => {
    try {
      await pedirRedefinicao(email)
      setEnviado(true)
    } catch (erro) {
      const mensagem = aplicarErrosDaApi(erro, setError, ['email'])
      if (mensagem) setError('root', { message: mensagem })
    }
  })

  return (
    <CartaoDeConta
      titulo="Esqueci a senha"
      subtitulo="Informe o e-mail da conta. Enviamos um link para criar uma senha nova."
    >
      <form noValidate onSubmit={enviar} className="flex flex-col gap-[18px]">
        {enviado && (
          <AvisoDoFormulario tipo="sucesso">
            Se existir uma conta com esse e-mail, o link já está a caminho. Confira também o spam.
          </AvisoDoFormulario>
        )}
        {errors.root?.message && (
          <AvisoDoFormulario tipo="erro">{errors.root.message}</AvisoDoFormulario>
        )}
        <Campo id="e-email" rotulo="E-mail" erro={errors.email?.message}>
          <Entrada
            id="e-email"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            invalido={!!errors.email}
            {...register('email')}
          />
        </Campo>
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'ENVIANDO...' : 'ENVIAR LINK'}
        </Button>
        <p className="m-0 text-center">
          <Link to="/login" className="text-azul-escuro">
            Voltar para o login
          </Link>
        </p>
      </form>
    </CartaoDeConta>
  )
}
