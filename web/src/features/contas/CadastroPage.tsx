import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { AvisoDoFormulario, Campo, Entrada, EntradaDeSenha } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { iniciarSessao } from '@/lib/api/auth'
import { cadastrar, entrar } from '@/lib/api/contas'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import { useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { destinoSeguro, linkDeLogin } from '@/lib/rotas'
import { CartaoDeConta } from './CartaoDeConta'
import { EntrarComGoogle } from './EntrarComGoogle'
import { LinksLegais } from './LinksLegais'
import { RegrasDaSenha } from './RegrasDaSenha'
import {
  MENSAGEM_DAS_SENHAS_DIFERENTES,
  esquemaDaSenhaNova,
  esquemaDoEmail,
  esquemaDoNick,
  esquemaDoNome,
} from './regras'
import { statusDoNick } from './statusDoNick'
import { useNickDisponivel } from './useNickDisponivel'

const NICK_EM_USO = 'Esse nick já está em uso. Tente outro.'

const esquema = z
  .object({
    name: esquemaDoNome,
    nick: esquemaDoNick,
    email: esquemaDoEmail,
    password: esquemaDaSenhaNova,
    confirmPassword: z.string().min(1, 'Confirme a senha.'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: MENSAGEM_DAS_SENHAS_DIFERENTES,
  })

type Dados = z.infer<typeof esquema>

const CAMPOS = ['name', 'nick', 'email', 'password'] as const

export function CadastroPage() {
  const { status } = useUsuario()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const redirect = params.get('redirect')
  const destino = destinoSeguro(redirect)

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: { name: '', nick: '', email: '', password: '', confirmPassword: '' },
  })

  const nick = useWatch({ control, name: 'nick' })
  const senha = useWatch({ control, name: 'password' })
  const estadoDoNick = useNickDisponivel(nick)
  const nickStatus = statusDoNick(
    estadoDoNick,
    'Único. É como seus amigos te acham na Taberna.',
    NICK_EM_USO,
  )

  const enviar = handleSubmit(async ({ name, nick, email, password }) => {
    if (nickStatus.bloqueia) {
      setError('nick', { message: NICK_EM_USO })
      return
    }
    try {
      await cadastrar({ name, nick, email, password })
    } catch (erro) {
      if (isApiError(erro) && erro.status === 409) {
        // 409 de nick ou de e-mail: o título diz qual.
        if (erro.problem.title === 'Nick em uso') setError('nick', { message: NICK_EM_USO })
        else setError('email', { message: 'Já existe uma conta com este e-mail.' })
        return
      }
      const mensagem = aplicarErrosDaApi(erro, setError, CAMPOS)
      if (mensagem) setError('root', { message: mensagem })
      return
    }

    // Conta criada: entra com os mesmos dados e volta para onde a pessoa estava.
    try {
      iniciarSessao(await entrar(email, password))
      navigate(destino, { replace: true })
    } catch {
      navigate(linkDeLogin(destino), { replace: true })
    }
  })

  if (status === 'logado' && !isSubmitting) return <Navigate to={destino} replace />

  return (
    <CartaoDeConta titulo="Criar conta" subtitulo="Puxe uma cadeira. Leva menos de um minuto.">
      <EntrarComGoogle destino={destino} />
      <form noValidate onSubmit={enviar} className="flex flex-col gap-[18px]">
        {errors.root?.message && (
          <AvisoDoFormulario tipo="erro">{errors.root.message}</AvisoDoFormulario>
        )}
        <Campo id="c-nome" rotulo="Nome" erro={errors.name?.message}>
          <Entrada
            id="c-nome"
            type="text"
            autoComplete="name"
            placeholder="Como você se chama"
            invalido={!!errors.name}
            {...register('name')}
          />
        </Campo>
        <Campo
          id="c-nick"
          rotulo="Nick"
          erro={errors.nick?.message}
          mensagem={nickStatus.mensagem}
          tom={nickStatus.tom}
        >
          <Entrada
            id="c-nick"
            type="text"
            autoComplete="username"
            placeholder="rowan_lobo"
            maxLength={20}
            invalido={!!errors.nick || nickStatus.tom === 'erro'}
            {...register('nick')}
          />
        </Campo>
        <Campo id="c-email" rotulo="E-mail" erro={errors.email?.message}>
          <Entrada
            id="c-email"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            invalido={!!errors.email}
            {...register('email')}
          />
        </Campo>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Campo id="c-senha" rotulo="Senha" erro={errors.password?.message}>
            <EntradaDeSenha
              id="c-senha"
              autoComplete="new-password"
              invalido={!!errors.password}
              {...register('password')}
            />
          </Campo>
          <Campo id="c-senha2" rotulo="Confirmar" erro={errors.confirmPassword?.message}>
            <EntradaDeSenha
              id="c-senha2"
              autoComplete="new-password"
              invalido={!!errors.confirmPassword}
              {...register('confirmPassword')}
            />
          </Campo>
        </div>
        <RegrasDaSenha senha={senha} className="-mt-1" />
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'CRIANDO...' : 'CRIAR CONTA'}
        </Button>
        <p className="m-0 text-center text-muted-foreground">
          Já tem conta?{' '}
          <Link to={linkDeLogin(redirect ?? undefined)} className="font-semibold text-azul-escuro">
            Entrar
          </Link>
        </p>
      </form>
      <LinksLegais concordancia className="mt-5" />
    </CartaoDeConta>
  )
}
