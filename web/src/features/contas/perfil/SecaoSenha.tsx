import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { AvisoDoFormulario, Campo, EntradaDeSenha } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import { definirSenha, trocarSenha } from '@/lib/api/contas'
import { chaveDoPerfil, type Perfil } from '@/lib/api/me'
import { avisar } from '@/lib/avisos'
import { RegrasDaSenha } from '../RegrasDaSenha'
import { MENSAGEM_DAS_SENHAS_DIFERENTES, REGRAS_DA_SENHA, esquemaDaSenhaNova } from '../regras'
import { aplicarErroComSenha } from './erros'
import { SecaoDoPerfil } from './SecaoDoPerfil'

/** `semSenha`: a conta que entrou pelo Google e ainda não tem senha não informa a atual. */
function esquemaDaSecao(semSenha: boolean) {
  return z
    .object({
      currentPassword: semSenha ? z.string() : z.string().min(1, 'Informe a senha atual.'),
      newPassword: esquemaDaSenhaNova,
      confirmPassword: z.string().min(1, 'Confirme a senha nova.'),
    })
    .refine((d) => d.newPassword === d.confirmPassword, {
      path: ['confirmPassword'],
      message: MENSAGEM_DAS_SENHAS_DIFERENTES,
    })
}

type Dados = z.infer<ReturnType<typeof esquemaDaSecao>>

const VAZIO: Dados = { currentPassword: '', newPassword: '', confirmPassword: '' }

/** Cor de cada nível da barra de força (0 = vazio) e o texto. */
const CORES = [
  'rgb(var(--tinta-rgb) / 0.14)',
  'var(--vinho)',
  'var(--terracota)',
  'var(--azul)',
  'var(--azul-escuro)',
]
const TEXTOS = ['', 'Fraca', 'Razoável', 'Boa', 'Forte']
/** A partir daqui, uma senha que cumpre todas as regras é "Forte". */
const TAMANHO_FORTE = 12

/** 1 a 3 pelas regras da API cumpridas; 4 quando cumpre todas e é longa. */
function nivelDaSenha(senha: string): number {
  if (!senha) return 0
  const cumpridas = REGRAS_DA_SENHA.filter((r) => r.ok(senha)).length
  if (cumpridas === REGRAS_DA_SENHA.length && senha.length >= TAMANHO_FORTE) return 4
  return Math.max(1, cumpridas)
}

export function SecaoSenha({ usuario }: { usuario: Perfil }) {
  const queryClient = useQueryClient()
  const semSenha = !usuario.hasPassword
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquemaDaSecao(semSenha)), defaultValues: VAZIO })
  const [atual, nova, confirmacao] = useWatch({
    control,
    name: ['currentPassword', 'newPassword', 'confirmPassword'],
  })

  const nivel = nivelDaSenha(nova)
  const confere = !!confirmacao && confirmacao === nova
  const pronta = (semSenha || !!atual) && REGRAS_DA_SENHA.every((r) => r.ok(nova)) && confere

  const enviar = handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      if (semSenha) {
        await definirSenha(newPassword)
        reset(VAZIO)
        // O Perfil troca para "Atualizar senha" e libera a troca de e-mail.
        await queryClient.invalidateQueries({ queryKey: chaveDoPerfil })
        avisar('Senha definida. Agora você também entra com e-mail e senha.')
        return
      }
      await trocarSenha(currentPassword, newPassword)
      reset(VAZIO)
      avisar('Senha atualizada. Enviamos um aviso para o seu e-mail.')
    } catch (erro) {
      const mensagem = aplicarErroComSenha(erro, setError, 'currentPassword', [
        'currentPassword',
        'newPassword',
      ])
      if (mensagem) setError('root', { message: mensagem })
    }
  })

  return (
    <SecaoDoPerfil
      id="senha"
      titulo="Senha e segurança"
      subtitulo={
        semSenha
          ? 'Você entra pelo Google. Defina uma senha para entrar também com e-mail e senha.'
          : 'Você recebe um e-mail sempre que a senha mudar.'
      }
    >
      <form noValidate onSubmit={enviar} className="flex flex-col gap-5">
        {errors.root?.message && (
          <AvisoDoFormulario tipo="erro">{errors.root.message}</AvisoDoFormulario>
        )}
        <div className="grid grid-cols-1 items-start gap-x-6 gap-y-4 sm:grid-cols-2">
          {!semSenha && (
            <>
              <Campo id="pf-atual" rotulo="Senha atual" erro={errors.currentPassword?.message}>
                <EntradaDeSenha
                  id="pf-atual"
                  autoComplete="current-password"
                  invalido={!!errors.currentPassword}
                  {...register('currentPassword')}
                />
              </Campo>
              <div className="hidden sm:block" />
            </>
          )}
          <div className="flex min-w-0 flex-col gap-1.5">
            <Campo id="pf-nova" rotulo="Nova senha" erro={errors.newPassword?.message}>
              <EntradaDeSenha
                id="pf-nova"
                autoComplete="new-password"
                invalido={!!errors.newPassword}
                {...register('newPassword')}
              />
            </Campo>
            <div aria-hidden="true" className="mt-1 grid grid-cols-4 gap-1">
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className="pf-barra"
                  style={{ background: nivel >= i ? CORES[nivel] : CORES[0] }}
                />
              ))}
            </div>
            <span
              aria-live="polite"
              className="text-sm font-semibold"
              style={{ color: nova ? CORES[nivel] : 'rgb(var(--tinta-rgb) / 0.72)' }}
            >
              {nova ? `Força: ${TEXTOS[nivel]}` : 'Digite uma senha nova.'}
            </span>
          </div>
          <Campo
            id="pf-conf"
            rotulo="Confirmar nova senha"
            erro={errors.confirmPassword?.message}
            mensagem={
              confirmacao
                ? confere
                  ? '✓ As senhas conferem.'
                  : '✗ As senhas não conferem.'
                : undefined
            }
            tom={confere ? 'ok' : 'erro'}
          >
            <EntradaDeSenha
              id="pf-conf"
              autoComplete="new-password"
              invalido={!!errors.confirmPassword}
              {...register('confirmPassword')}
            />
          </Campo>
        </div>
        <RegrasDaSenha senha={nova} />
        <div>
          <Button type="submit" disabled={isSubmitting || !pronta}>
            {semSenha
              ? isSubmitting
                ? 'DEFININDO...'
                : 'DEFINIR SENHA'
              : isSubmitting
                ? 'ATUALIZANDO...'
                : 'ATUALIZAR SENHA'}
          </Button>
        </div>
      </form>
    </SecaoDoPerfil>
  )
}
