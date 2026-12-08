import { zodResolver } from '@hookform/resolvers/zod'
import { BadgeCheck, Mail } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { AvisoDoFormulario, Campo, Entrada, EntradaDeSenha } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { pedirTrocaDeEmail } from '@/lib/api/contas'
import type { Perfil } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { esquemaDoEmail } from '../regras'
import { aplicarErroComSenha } from './erros'
import { SecaoDoPerfil } from './SecaoDoPerfil'

const esquema = z.object({
  newEmail: esquemaDoEmail,
  password: z.string().min(1, 'Informe a senha atual.'),
})

type Dados = z.infer<typeof esquema>

const VAZIO: Dados = { newEmail: '', password: '' }

export function SecaoEmail({ usuario }: { usuario: Perfil }) {
  const [aberta, setAberta] = useState(false)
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
    setAberta(false)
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
    <SecaoDoPerfil
      id="email"
      titulo="E-mail"
      subtitulo="Usado para entrar, recuperar a senha e receber os lembretes das sessões."
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border px-4 py-3.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <Mail
            aria-hidden="true"
            size={18}
            strokeWidth={1.6}
            className="flex-none text-muted-foreground"
          />
          <span className="min-w-0 truncate font-semibold">{usuario.email}</span>
          <span className="inline-flex h-6 items-center gap-1 rounded-full border border-azul-escuro px-2.5 text-[13px] font-semibold text-azul-escuro">
            <BadgeCheck aria-hidden="true" size={14} strokeWidth={2} />
            Verificado
          </span>
        </div>
        {!aberta && usuario.hasPassword && (
          <Button
            type="button"
            className="h-9 rounded-[12px] px-3.5 text-xs"
            aria-expanded={false}
            aria-controls="pf-troca-email"
            onClick={() => setAberta(true)}
          >
            ALTERAR
          </Button>
        )}
      </div>

      {!usuario.hasPassword && (
        <AvisoDoFormulario tipo="erro">
          Para trocar o e-mail, defina uma senha antes, em{' '}
          <a href="#senha" className="font-semibold text-azul-escuro">
            Senha e segurança
          </a>
          . Sua conta Google continua ligada depois da troca.
        </AvisoDoFormulario>
      )}

      <div id="pf-troca-email" className={cn('pf-sanfona', aberta && 'aberta')} inert={!aberta}>
        <div>
          <form noValidate onSubmit={enviar} className="flex flex-col gap-4 pt-1">
            {errors.root?.message && (
              <AvisoDoFormulario tipo="erro">{errors.root.message}</AvisoDoFormulario>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              Enviaremos um link de confirmação para o novo endereço. O atual continua valendo até
              você confirmar.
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
        </div>
      </div>
    </SecaoDoPerfil>
  )
}
