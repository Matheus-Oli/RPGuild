import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { BotaoDeSegurar } from '@/components/comum/BotaoDeSegurar'
import { BotaoDoGoogle } from '@/components/comum/BotaoDoGoogle'
import { AvisoDoFormulario, Campo, EntradaDeSenha } from '@/components/comum/Campos'
import { excluirConta, type CampanhaDoMestre } from '@/lib/api/contas'
import type { Perfil } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { useSessao } from '@/lib/api/session'
import { avisar } from '@/lib/avisos'
import { googleHabilitado } from '@/lib/google'
import { aplicarErroComSenha } from './erros'
import { SecaoDoPerfil } from './SecaoDoPerfil'

/** Na conta sem senha a senha não é pedida: quem confirma é o Google. */
function esquemaDaSecao(semSenha: boolean) {
  return z.object({ password: semSenha ? z.string() : z.string().min(1, 'Informe a senha atual.') })
}

type Dados = z.infer<ReturnType<typeof esquemaDaSecao>>

export function SecaoZonaDePerigo({ usuario }: { usuario: Perfil }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const semSenha = !usuario.hasPassword
  const [campanhas, setCampanhas] = useState<CampanhaDoMestre[]>([])
  // Trocar a key devolve o botão de segurar ao começo depois de um erro.
  const [tentativa, setTentativa] = useState(0)
  // ID token da conta Google escolhida agora; a API só aceita um emitido há menos de 5 minutos.
  const [idToken, setIdToken] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    control,
    formState: { errors },
  } = useForm<Dados>({
    resolver: zodResolver(esquemaDaSecao(semSenha)),
    defaultValues: { password: '' },
  })
  const senha = useWatch({ control, name: 'password' })

  const excluir = handleSubmit(
    async ({ password }) => {
      clearErrors()
      setCampanhas([])
      try {
        await excluirConta(semSenha ? { idToken: idToken ?? '' } : { password })
      } catch (erro) {
        setTentativa((t) => t + 1)
        if (isApiError(erro) && erro.status === 409) {
          setCampanhas((erro.problem.campaigns as CampanhaDoMestre[] | undefined) ?? [])
          return
        }
        if (semSenha) {
          // Token vencido ou de outra conta: a pessoa escolhe a conta de novo.
          setIdToken(null)
          const mensagem =
            isApiError(erro) && erro.status === 400
              ? 'Confirme com a mesma conta Google ligada a esta conta, de novo.'
              : 'Não foi possível excluir a conta. Tente de novo.'
          setError('root', { message: mensagem })
          return
        }
        const mensagem = aplicarErroComSenha(erro, setError, 'password', ['password'])
        if (mensagem) setError('root', { message: mensagem })
        return
      }

      // A API já apagou o cookie de refresh: aqui só sai a sessão da memória e os dados guardados.
      navigate('/', { replace: true })
      useSessao.getState().sair()
      queryClient.removeQueries()
      avisar('Sua conta foi excluída.')
    },
    () => setTentativa((t) => t + 1),
  )

  const pronta = semSenha ? !!idToken : !!senha

  return (
    <SecaoDoPerfil
      id="perigo"
      titulo="Zona de perigo"
      subtitulo="Ações que não dá para desfazer."
      perigo
    >
      <form noValidate onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-4 pt-1">
        <div className="flex max-w-[520px] flex-col gap-0.5">
          <span className="font-bold">Excluir conta</span>
          <span className="text-[15px] leading-5 text-muted-foreground">
            Apaga seu perfil, suas fichas e documentos. Campanhas em que você é mestre precisam ser
            excluídas antes.
          </span>
        </div>
        {errors.root?.message && (
          <AvisoDoFormulario tipo="erro">{errors.root.message}</AvisoDoFormulario>
        )}
        {campanhas.length > 0 && (
          <AvisoDoFormulario tipo="erro">
            <span className="flex flex-col gap-1.5">
              <span>Você é mestre destas campanhas:</span>
              <ul className="m-0 flex list-disc flex-col gap-0.5 pl-5">
                {campanhas.map((c) => (
                  <li key={c.id}>
                    <Link to={`/campanhas/${c.id}`} className="font-semibold text-azul-escuro">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <span>Exclua estas campanhas antes de excluir a conta.</span>
            </span>
          </AvisoDoFormulario>
        )}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="w-full max-w-[320px]">
            {!semSenha ? (
              <Campo id="pf-xsenha" rotulo="Senha atual" erro={errors.password?.message}>
                <EntradaDeSenha
                  id="pf-xsenha"
                  autoComplete="current-password"
                  invalido={!!errors.password}
                  {...register('password')}
                />
              </Campo>
            ) : !googleHabilitado ? (
              <span className="text-[15px] leading-5 text-muted-foreground">
                Para excluir a conta, defina uma senha em{' '}
                <a href="#senha" className="font-semibold text-azul-escuro">
                  Senha e segurança
                </a>
                .
              </span>
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="font-semibold">Confirmar com Google</span>
                {idToken ? (
                  <span className="flex items-center gap-1.5 text-[15px] leading-5 text-azul-escuro">
                    <Check aria-hidden="true" size={15} strokeWidth={2.4} className="flex-none" />
                    Conta Google confirmada. Segure o botão para excluir.
                  </span>
                ) : (
                  <>
                    <BotaoDoGoogle onCredencial={setIdToken} />
                    <span className="text-[15px] leading-5 text-muted-foreground">
                      Escolha de novo a conta Google ligada a esta conta.
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
          <BotaoDeSegurar
            key={tentativa}
            rotulo="SEGURE PARA EXCLUIR"
            rotuloFeito="EXCLUÍDA"
            descricao="Segure para excluir a conta"
            disabled={!pronta}
            onConcluir={() => void excluir()}
          />
        </div>
      </form>
    </SecaoDoPerfil>
  )
}
