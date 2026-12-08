import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'
import { AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { iniciarSessao } from '@/lib/api/auth'
import { completarCadastroComGoogle } from '@/lib/api/contas'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import { linkDeLogin } from '@/lib/rotas'
import { CartaoDeConta } from './CartaoDeConta'
import type { EstadoDoNickDoGoogle } from './EntrarComGoogle'
import { LinksLegais } from './LinksLegais'
import { esquemaDoNick, esquemaDoNome } from './regras'
import { statusDoNick } from './statusDoNick'
import { useNickDisponivel } from './useNickDisponivel'

const NICK_EM_USO = 'Esse nick já está em uso. Tente outro.'

/** Aviso do login quando o token de cadastro do Google venceu (15 min). */
export const TEMPO_ESGOTADO = 'Tempo esgotado. Entre com o Google de novo.'

const esquema = z.object({ name: esquemaDoNome, nick: esquemaDoNick })

type Dados = z.infer<typeof esquema>

function FormularioDoNick({ estado }: { estado: EstadoDoNickDoGoogle }) {
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: { name: estado.name, nick: '' },
  })

  const nick = useWatch({ control, name: 'nick' })
  const estadoDoNick = useNickDisponivel(nick)
  const nickStatus = statusDoNick(
    estadoDoNick,
    'Único. É como seus amigos te acham na Taberna.',
    NICK_EM_USO,
  )

  const enviar = handleSubmit(async ({ name, nick }) => {
    if (nickStatus.bloqueia) {
      setError('nick', { message: NICK_EM_USO })
      return
    }
    try {
      iniciarSessao(
        await completarCadastroComGoogle({ signupToken: estado.signupToken, nick, name }),
      )
      navigate(estado.destino, { replace: true })
    } catch (erro) {
      if (isApiError(erro) && erro.status === 401) {
        navigate(linkDeLogin(estado.destino), { replace: true, state: { aviso: TEMPO_ESGOTADO } })
        return
      }
      if (isApiError(erro) && erro.status === 409) {
        if (erro.problem.title === 'Nick em uso') setError('nick', { message: NICK_EM_USO })
        else setError('root', { message: erro.problem.detail ?? 'Não foi possível criar a conta.' })
        return
      }
      const mensagem = aplicarErrosDaApi(erro, setError, ['name', 'nick'])
      if (mensagem) setError('root', { message: mensagem })
    }
  })

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-[18px]">
      {errors.root?.message && (
        <AvisoDoFormulario tipo="erro">{errors.root.message}</AvisoDoFormulario>
      )}
      <Campo id="g-email" rotulo="E-mail" mensagem="Da sua conta Google.">
        <Entrada id="g-email" type="email" value={estado.email} readOnly />
      </Campo>
      <Campo id="g-nome" rotulo="Nome" erro={errors.name?.message}>
        <Entrada
          id="g-nome"
          type="text"
          autoComplete="name"
          invalido={!!errors.name}
          {...register('name')}
        />
      </Campo>
      <Campo
        id="g-nick"
        rotulo="Nick"
        erro={errors.nick?.message}
        mensagem={nickStatus.mensagem}
        tom={nickStatus.tom}
      >
        <Entrada
          id="g-nick"
          type="text"
          autoComplete="username"
          placeholder="rowan_lobo"
          maxLength={20}
          autoFocus
          invalido={!!errors.nick || nickStatus.tom === 'erro'}
          {...register('nick')}
        />
      </Campo>
      <Button type="submit" disabled={isSubmitting} className="mt-1.5 w-full">
        {isSubmitting ? 'CRIANDO...' : 'CRIAR CONTA'}
      </Button>
    </form>
  )
}

/**
 * "Escolha seu nick": o passo que falta para quem entrou pelo Google sem ter conta. Os dados vêm
 * no `state` da navegação; sem eles (recarregou a página, link direto), volta para o login.
 */
export function EscolherNickPage() {
  const estado = useLocation().state as EstadoDoNickDoGoogle | null

  if (!estado?.signupToken) return <Navigate to="/login" replace />

  return (
    <CartaoDeConta titulo="Escolha seu nick" subtitulo="Último passo para entrar na mesa.">
      <FormularioDoNick estado={estado} />
      <LinksLegais concordancia className="mt-5" />
    </CartaoDeConta>
  )
}
