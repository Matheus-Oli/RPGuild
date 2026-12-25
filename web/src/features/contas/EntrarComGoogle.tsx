import { useState } from 'react'
import { useNavigate } from 'react-router'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { BotaoDoGoogle } from '@/components/comum/BotaoDoGoogle'
import { iniciarSessao } from '@/lib/api/auth'
import { entrarComGoogle, precisaDeNick } from '@/lib/api/contas'
import { isApiError } from '@/lib/api/problem'
import { googleHabilitado } from '@/lib/google'

export const ROTA_DO_NICK_DO_GOOGLE = '/entrar/google/nick'

/** O que a tela "Escolha seu nick" recebe no `state` da navegação. */
export interface EstadoDoNickDoGoogle {
  signupToken: string
  name: string
  email: string
  destino: string
}

function erroDoGoogle(erro: unknown): string {
  if (isApiError(erro) && erro.status === 503) {
    return 'Entrar com o Google não está disponível no momento. Use e-mail e senha.'
  }
  // 403: a conta está suspensa ou banida, e o texto diz até quando e por quê.
  if (isApiError(erro) && (erro.status === 409 || erro.status === 403))
    return erro.problem.detail ?? 'Não foi possível entrar.'
  return 'Não foi possível entrar com o Google. Tente de novo.'
}

/**
 * "Continuar com Google" acima do formulário de login e de cadastro, com o divisor "ou". Conta que
 * já existe entra e vai para `destino`; sem conta, vai para a tela do nick. Some sem o Client ID.
 */
export function EntrarComGoogle({ destino }: { destino: string }) {
  const navigate = useNavigate()
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  if (!googleHabilitado) return null

  const entrar = async (idToken: string) => {
    setOcupado(true)
    setErro(null)
    try {
      const resposta = await entrarComGoogle(idToken)
      if (precisaDeNick(resposta)) {
        const estado: EstadoDoNickDoGoogle = {
          signupToken: resposta.signupToken,
          name: resposta.name,
          email: resposta.email,
          destino,
        }
        navigate(ROTA_DO_NICK_DO_GOOGLE, { state: estado })
        return
      }
      iniciarSessao(resposta)
      navigate(destino, { replace: true })
    } catch (e) {
      setErro(erroDoGoogle(e))
      setOcupado(false)
    }
  }

  return (
    <div className="mb-[18px] flex flex-col gap-[18px]">
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
      <BotaoDoGoogle ocupado={ocupado} onCredencial={(token) => void entrar(token)} />
      <div className="flex items-center gap-3 text-[15px] text-muted-foreground" aria-hidden="true">
        <span className="h-px flex-1 bg-[rgb(var(--tinta-rgb)/0.18)]" />
        ou
        <span className="h-px flex-1 bg-[rgb(var(--tinta-rgb)/0.18)]" />
      </div>
    </div>
  )
}
