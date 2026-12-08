import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { BotaoDeSegurar } from '@/components/comum/BotaoDeSegurar'
import { AvisoDoFormulario, Campo, EntradaDeSenha } from '@/components/comum/Campos'
import { excluirConta, type CampanhaDoMestre } from '@/lib/api/contas'
import { isApiError } from '@/lib/api/problem'
import { useSessao } from '@/lib/api/session'
import { avisar } from '@/lib/avisos'
import { aplicarErroComSenha } from './erros'
import { SecaoDoPerfil } from './SecaoDoPerfil'

const esquema = z.object({ password: z.string().min(1, 'Informe a senha atual.') })

type Dados = z.infer<typeof esquema>

export function SecaoZonaDePerigo() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [campanhas, setCampanhas] = useState<CampanhaDoMestre[]>([])
  // Trocar a key devolve o botão de segurar ao começo depois de um erro.
  const [tentativa, setTentativa] = useState(0)

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    control,
    formState: { errors },
  } = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: { password: '' } })
  const senha = useWatch({ control, name: 'password' })

  const excluir = handleSubmit(
    async ({ password }) => {
      clearErrors()
      setCampanhas([])
      try {
        await excluirConta(password)
      } catch (erro) {
        setTentativa((t) => t + 1)
        if (isApiError(erro) && erro.status === 409) {
          setCampanhas((erro.problem.campaigns as CampanhaDoMestre[] | undefined) ?? [])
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
            <Campo id="pf-xsenha" rotulo="Senha atual" erro={errors.password?.message}>
              <EntradaDeSenha
                id="pf-xsenha"
                autoComplete="current-password"
                invalido={!!errors.password}
                {...register('password')}
              />
            </Campo>
          </div>
          <BotaoDeSegurar
            key={tentativa}
            rotulo="SEGURE PARA EXCLUIR"
            rotuloFeito="EXCLUÍDA"
            descricao="Segure para excluir a conta"
            disabled={!senha}
            onConcluir={() => void excluir()}
          />
        </div>
      </form>
    </SecaoDoPerfil>
  )
}
