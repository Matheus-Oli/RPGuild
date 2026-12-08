import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { AvisoDoFormulario, Campo, Entrada, EntradaDeSenha } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { iniciarSessao } from '@/lib/api/auth'
import { entrar } from '@/lib/api/contas'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import { useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { destinoSeguro, linkDeCadastro } from '@/lib/rotas'
import { CartaoDeConta } from './CartaoDeConta'
import { EntrarComGoogle } from './EntrarComGoogle'
import { LinksLegais } from './LinksLegais'
import { esquemaDoEmail } from './regras'

const esquema = z.object({
  email: esquemaDoEmail,
  password: z.string().min(1, 'Informe a senha.'),
})

type Dados = z.infer<typeof esquema>

/** Texto do erro do login pelo status: 401 não diz se foi o e-mail ou a senha. */
function erroDoLogin(erro: unknown): string | null {
  if (!isApiError(erro)) return null
  if (erro.status === 401) return 'E-mail ou senha incorretos.'
  if (erro.status === 423) {
    return 'Conta bloqueada por 15 minutos depois de muitas tentativas. Tente de novo mais tarde.'
  }
  return null
}

export function LoginPage() {
  const { status } = useUsuario()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const redirect = params.get('redirect')
  const destino = destinoSeguro(redirect)
  // Aviso de quem voltou para cá (ex.: o tempo da tela do nick do Google acabou).
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema) })

  const enviar = handleSubmit(async ({ email, password }) => {
    try {
      iniciarSessao(await entrar(email, password))
      navigate(destino, { replace: true })
    } catch (erro) {
      const mensagem = erroDoLogin(erro) ?? aplicarErrosDaApi(erro, setError, ['email', 'password'])
      if (mensagem) setError('root', { message: mensagem })
    }
  })

  // Quem já entrou (ou acabou de entrar por outra aba) não precisa do formulário.
  if (status === 'logado' && !isSubmitting) return <Navigate to={destino} replace />

  return (
    <CartaoDeConta titulo="Entrar" subtitulo="Bem-vindo de volta à mesa.">
      {aviso && !errors.root && (
        <AvisoDoFormulario tipo="erro" className="mb-[18px]">
          {aviso}
        </AvisoDoFormulario>
      )}
      <EntrarComGoogle destino={destino} />
      <form noValidate onSubmit={enviar} className="flex flex-col gap-[18px]">
        {errors.root?.message && (
          <AvisoDoFormulario tipo="erro">{errors.root.message}</AvisoDoFormulario>
        )}
        <Campo id="l-email" rotulo="E-mail" erro={errors.email?.message}>
          <Entrada
            id="l-email"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            invalido={!!errors.email}
            {...register('email')}
          />
        </Campo>
        <Campo
          id="l-senha"
          rotulo="Senha"
          erro={errors.password?.message}
          extra={
            <Link to="/esqueci-senha" className="text-[15px] text-azul-escuro">
              Esqueci minha senha
            </Link>
          }
        >
          <EntradaDeSenha
            id="l-senha"
            autoComplete="current-password"
            invalido={!!errors.password}
            {...register('password')}
          />
        </Campo>
        <Button type="submit" disabled={isSubmitting} className="mt-1.5 w-full">
          {isSubmitting ? 'ENTRANDO...' : 'ENTRAR'}
        </Button>
        <p className="m-0 text-center text-muted-foreground">
          Ainda não tem conta?{' '}
          <Link to={linkDeCadastro(redirect)} className="font-semibold text-azul-escuro">
            Criar conta
          </Link>
        </p>
      </form>
      <LinksLegais className="mt-5" />
    </CartaoDeConta>
  )
}
