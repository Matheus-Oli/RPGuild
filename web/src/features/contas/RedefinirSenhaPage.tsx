import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { z } from 'zod'
import { AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { redefinirSenha } from '@/lib/api/contas'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import { CartaoDeConta } from './CartaoDeConta'
import { RegrasDaSenha } from './RegrasDaSenha'
import { MENSAGEM_DAS_SENHAS_DIFERENTES, esquemaDaSenhaNova } from './regras'

const esquema = z
  .object({
    newPassword: esquemaDaSenhaNova,
    confirmPassword: z.string().min(1, 'Confirme a senha nova.'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: MENSAGEM_DAS_SENHAS_DIFERENTES,
  })

type Dados = z.infer<typeof esquema>

type Estado = 'formulario' | 'expirado' | 'sucesso'

export function RedefinirSenhaPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const [estado, setEstado] = useState<Estado>(token ? 'formulario' : 'expirado')

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  })
  const senha = useWatch({ control, name: 'newPassword' })

  const enviar = handleSubmit(async ({ newPassword }) => {
    try {
      await redefinirSenha(token ?? '', newPassword)
      setEstado('sucesso')
    } catch (erro) {
      // 400 sem erro de campo é o token: inválido, já usado ou vencido.
      if (isApiError(erro) && erro.status === 400 && !erro.problem.errors?.newPassword) {
        setEstado('expirado')
        return
      }
      const mensagem = aplicarErrosDaApi(erro, setError, ['newPassword'])
      if (mensagem) setError('root', { message: mensagem })
    }
  })

  return (
    <CartaoDeConta titulo="Nova senha" subtitulo="Escolha uma senha nova para a sua conta.">
      {estado === 'expirado' && (
        <div className="flex flex-col gap-[18px]">
          <AvisoDoFormulario tipo="erro">
            Este link expirou ou já foi usado. Peça um novo.
          </AvisoDoFormulario>
          <Button asChild className="w-full">
            <Link to="/esqueci-senha">PEDIR NOVO LINK</Link>
          </Button>
        </div>
      )}
      {estado === 'sucesso' && (
        <div className="flex flex-col gap-[18px]">
          <AvisoDoFormulario tipo="sucesso">
            Senha alterada. Já pode entrar com a senha nova.
          </AvisoDoFormulario>
          <Button asChild className="w-full">
            <Link to="/login">ENTRAR</Link>
          </Button>
        </div>
      )}
      {estado === 'formulario' && (
        <form noValidate onSubmit={enviar} className="flex flex-col gap-[18px]">
          {errors.root?.message && (
            <AvisoDoFormulario tipo="erro">{errors.root.message}</AvisoDoFormulario>
          )}
          <Campo id="r-senha" rotulo="Nova senha" erro={errors.newPassword?.message}>
            <Entrada
              id="r-senha"
              type="password"
              autoComplete="new-password"
              invalido={!!errors.newPassword}
              {...register('newPassword')}
            />
          </Campo>
          <RegrasDaSenha senha={senha} className="-mt-1" />
          <Campo id="r-senha2" rotulo="Confirmar nova senha" erro={errors.confirmPassword?.message}>
            <Entrada
              id="r-senha2"
              type="password"
              autoComplete="new-password"
              invalido={!!errors.confirmPassword}
              {...register('confirmPassword')}
            />
          </Campo>
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? 'SALVANDO...' : 'SALVAR NOVA SENHA'}
          </Button>
        </form>
      )}
    </CartaoDeConta>
  )
}
