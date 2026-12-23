import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { AvisoDoFormulario, Campo, Entrada, EntradaDeSenha } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { pedirTrocaDeEmail } from '@/lib/api/contas'
import { isApiError } from '@/lib/api/problem'
import { avisar } from '@/lib/avisos'
import { esquemaDoEmail } from '../regras'
import { aplicarErroComSenha } from './erros'

const esquema = z.object({
  newEmail: esquemaDoEmail,
  password: z.string().min(1, 'Informe a senha atual.'),
})

type Dados = z.infer<typeof esquema>

const VAZIO: Dados = { newEmail: '', password: '' }

/** A troca do e-mail (só para quem tem senha). Chama `onFechar` ao enviar ou cancelar. */
export function FormularioDoEmail({ onFechar }: { onFechar: () => void }) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: VAZIO })
  const [novoEmail, senha] = useWatch({ control, name: ['newEmail', 'password'] })

  const fechar = () => {
    reset(VAZIO)
    onFechar()
  }

  const enviar = handleSubmit(async ({ newEmail, password }) => {
    try {
      await pedirTrocaDeEmail(newEmail, password)
      fechar()
      avisar(`Enviamos um link de confirmação para ${newEmail}.`)
    } catch (erro) {
      if (isApiError(erro) && erro.status === 409) {
        setError('newEmail', { message: 'Já existe uma conta com este e-mail.' })
        return
      }
      if (isApiError(erro) && erro.status === 400 && erro.problem.title === 'Mesmo e-mail') {
        setError('newEmail', { message: 'O novo e-mail é igual ao atual.' })
        return
      }
      const mensagem = aplicarErroComSenha(erro, setError, 'password', ['newEmail', 'password'])
      if (mensagem) setError('root', { message: mensagem })
    }
  })

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
      {errors.root?.message && (
        <AvisoDoFormulario tipo="erro">{errors.root.message}</AvisoDoFormulario>
      )}
      <div className="grid grid-cols-1 gap-4">
        <Campo id="pf-email" rotulo="Novo e-mail" erro={errors.newEmail?.message}>
          <Entrada
            id="pf-email"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            invalido={!!errors.newEmail}
            {...register('newEmail')}
          />
        </Campo>
        <Campo id="pf-esenha" rotulo="Senha atual" erro={errors.password?.message}>
          <EntradaDeSenha
            id="pf-esenha"
            autoComplete="current-password"
            invalido={!!errors.password}
            {...register('password')}
          />
        </Campo>
      </div>
      <span className="text-[15px] leading-5 text-muted-foreground">
        Enviaremos um link de confirmação para o novo endereço. O atual continua valendo até você
        confirmar.
      </span>
      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" disabled={isSubmitting || !novoEmail || !senha}>
          {isSubmitting ? 'ENVIANDO...' : 'ENVIAR CONFIRMAÇÃO'}
        </Button>
        <Button type="button" variant="perigo" onClick={fechar}>
          CANCELAR
        </Button>
      </div>
    </form>
  )
}
