import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Camera, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { AreaDeTexto, AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { ModalSalvarAlteracoes } from '@/components/comum/ModalSalvarAlteracoes'
import { Button } from '@/components/ui/button'
import { useSeletorDeImagem } from '@/features/campanhas/useSeletorDeImagem'
import { useSistemas } from '@/lib/api/campanhas'
import { atualizarPerfil, enviarAvatar } from '@/lib/api/contas'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import { chaveDoPerfil, type Perfil } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { avisar } from '@/lib/avisos'
import { iniciais } from '@/lib/pessoas'
import { useSaidaProtegida } from '@/lib/useSaidaProtegida'
import { NICK_MAXIMO, NICK_MINIMO, NOME_MAXIMO, esquemaDoNick, esquemaDoNome } from '../regras'
import { statusDoNick } from '../statusDoNick'
import { useNickDisponivel } from '../useNickDisponivel'
import { COMO_JOGA } from './comoJoga'

const NICK_EM_USO = 'Esse nick já está em uso.'

/** Os limites da API (`RegrasDePerfil`). */
const SOBRE_MAXIMO = 300
const SISTEMAS_MAXIMO = 10

const esquema = z.object({
  name: esquemaDoNome,
  nick: esquemaDoNick,
  bio: z.string().trim().max(SOBRE_MAXIMO, `Use no máximo ${SOBRE_MAXIMO} caracteres.`),
  playsAs: z.enum(['gm', 'player', 'both']).nullable(),
  favoriteSystems: z
    .array(z.string())
    .max(SISTEMAS_MAXIMO, `Escolha até ${SISTEMAS_MAXIMO} sistemas.`),
})

type Dados = z.infer<typeof esquema>

const valoresDe = ({ name, nick, bio, playsAs, favoriteSystems }: Perfil): Dados => ({
  name,
  nick,
  bio: bio ?? '',
  playsAs,
  favoriteSystems,
})

/** Foto de perfil: quadrado de até 512 px, com máscara redonda no editor. */
const FOTO = { proporcao: 1, largura: 512, redondo: true }

/** A foto como está agora no formulário: a salva, uma nova (já recortada) ou removida. */
type Foto = { tipo: 'salva' } | { tipo: 'nova'; imagem: Blob; url: string } | { tipo: 'removida' }

/** Dica do nick quando ele está fora da regra (o resto vem da consulta ao vivo). */
function dicaDoNick(nick: string): string {
  if (nick.length < NICK_MINIMO) return `Use pelo menos ${NICK_MINIMO} caracteres.`
  return 'Só letras sem acento, números e "_".'
}

/** A edição do perfil, no lugar do conteúdo do cartão. */
export function EditarPerfil({ usuario, onFechar }: { usuario: Perfil; onFechar: () => void }) {
  const queryClient = useQueryClient()
  const sistemas = useSistemas()
  const [foto, setFoto] = useState<Foto>({ tipo: 'salva' })
  const seletor = useSeletorDeImagem(FOTO, setFoto)
  const erroDaFoto = seletor.erro

  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: valoresDe(usuario),
  })

  const nome = useWatch({ control, name: 'name' })
  const nick = useWatch({ control, name: 'nick' })
  const sobre = useWatch({ control, name: 'bio' })
  const estadoDoNick = useNickDisponivel(nick, usuario.nick)
  const nickStatus =
    estadoDoNick === 'invalido'
      ? { mensagem: dicaDoNick(nick), tom: 'erro' as const, bloqueia: true }
      : statusDoNick(estadoDoNick, '', NICK_EM_USO)

  // A prévia da foto nova vive enquanto ela estiver no formulário.
  useEffect(() => {
    if (foto.tipo !== 'nova') return
    return () => URL.revokeObjectURL(foto.url)
  }, [foto])

  const urlDaFoto =
    foto.tipo === 'nova' ? foto.url : foto.tipo === 'removida' ? null : usuario.avatarUrl
  const sujo = isDirty || foto.tipo !== 'salva'
  const liberado = useRef(false)
  const blocker = useSaidaProtegida(sujo, liberado)

  /** Salva o perfil público; true se deu certo (o erro fica no formulário). */
  const gravar = async (dados: Dados): Promise<boolean> => {
    if (nickStatus.bloqueia) {
      setError('nick', { message: estadoDoNick === 'em-uso' ? NICK_EM_USO : dicaDoNick(nick) })
      return false
    }
    try {
      let avatarPath = usuario.avatarPath
      if (foto.tipo === 'nova') avatarPath = await enviarAvatar(foto.imagem)
      if (foto.tipo === 'removida') avatarPath = null

      const salvo = await atualizarPerfil({ ...dados, bio: dados.bio || null, avatarPath })
      queryClient.setQueryData(chaveDoPerfil, salvo)
      reset(valoresDe(salvo))
      setFoto({ tipo: 'salva' })
      avisar('Perfil atualizado.')
      return true
    } catch (erro) {
      if (isApiError(erro) && erro.status === 409) {
        setError('nick', { message: NICK_EM_USO })
        return false
      }
      if (!isApiError(erro) && foto.tipo === 'nova') {
        setError('root', { message: 'Não foi possível enviar a foto. Tente de novo.' })
        return false
      }
      const mensagem = aplicarErrosDaApi(erro, setError, [
        'name',
        'nick',
        'bio',
        'playsAs',
        'favoriteSystems',
      ])
      if (mensagem) setError('root', { message: mensagem })
      return false
    }
  }

  const salvar = handleSubmit(async (dados) => {
    if (await gravar(dados)) onFechar()
  })

  /** SALVAR E SAIR do modal: com erro (ou validação falhando), fica na página mostrando o erro. */
  const salvarESair = async () => {
    let salvou = false
    await handleSubmit(async (dados) => {
      salvou = await gravar(dados)
    })()
    if (salvou) {
      liberado.current = true
      blocker.proceed?.()
    } else blocker.reset?.()
  }

  const descartarESair = () => {
    liberado.current = true
    blocker.proceed?.()
  }

  return (
    <>
      <form noValidate onSubmit={salvar} className="flex flex-auto flex-col gap-[18px]">
        <h2 className="m-0 font-cinzel text-[21px] leading-7 font-bold">Editar perfil</h2>
        {errors.root?.message && (
          <AvisoDoFormulario tipo="erro">{errors.root.message}</AvisoDoFormulario>
        )}
        <div className="flex flex-col items-center gap-3 text-center">
          <button
            type="button"
            onClick={seletor.abrir}
            aria-label="Trocar foto de perfil"
            className="pf-avatar relative size-36 flex-none cursor-pointer overflow-hidden rounded-full border bg-papiro-escuro p-0 text-[42px] font-bold text-tinta"
          >
            {urlDaFoto ? (
              <img src={urlDaFoto} alt="" className="size-full object-cover" />
            ) : (
              <span>{iniciais(nome || '?')}</span>
            )}
            <span
              aria-hidden="true"
              className="pf-avatar-capa absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-[rgb(var(--sombra-rgb)/0.55)] text-sm font-semibold text-claro"
            >
              <Camera size={20} strokeWidth={1.8} />
              Trocar
            </span>
          </button>
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="button" size="linha" onClick={seletor.abrir}>
              <Upload aria-hidden="true" size={15} strokeWidth={2} /> ENVIAR FOTO
            </Button>
            {urlDaFoto && (
              <Button
                type="button"
                variant="perigo"
                size="linha"
                onClick={() =>
                  setFoto(usuario.avatarUrl ? { tipo: 'removida' } : { tipo: 'salva' })
                }
              >
                REMOVER
              </Button>
            )}
          </div>
          {erroDaFoto && <span className="text-[15px] leading-5 text-vinho">{erroDaFoto}</span>}
          {seletor.elemento}
        </div>
        <Campo
          id="pf-nome"
          rotulo="Nome"
          erro={errors.name?.message}
          extra={<Contador atual={nome.length} maximo={NOME_MAXIMO} />}
        >
          <Entrada
            id="pf-nome"
            type="text"
            autoComplete="name"
            maxLength={NOME_MAXIMO}
            invalido={!!errors.name}
            {...register('name')}
          />
        </Campo>
        <Campo
          id="pf-nick"
          rotulo="Nick"
          erro={errors.nick?.message}
          mensagem={nickStatus.mensagem || undefined}
          tom={nickStatus.tom}
        >
          <div className="relative">
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[rgb(var(--tinta-rgb)/0.55)]"
            >
              @
            </span>
            <Entrada
              id="pf-nick"
              type="text"
              autoComplete="username"
              maxLength={NICK_MAXIMO}
              className="pl-[30px]"
              invalido={!!errors.nick || nickStatus.tom === 'erro'}
              {...register('nick')}
            />
          </div>
        </Campo>
        <Campo
          id="pf-sobre"
          rotulo="Sobre"
          erro={errors.bio?.message}
          extra={<Contador atual={sobre.length} maximo={SOBRE_MAXIMO} />}
        >
          <AreaDeTexto
            id="pf-sobre"
            maxLength={SOBRE_MAXIMO}
            placeholder="Ex.: jogo às quintas e gosto de investigação"
            invalido={!!errors.bio}
            {...register('bio')}
          />
        </Campo>
        <div className="flex flex-col gap-1.5">
          <span className="font-semibold">Costuma jogar como</span>
          <Controller
            control={control}
            name="playsAs"
            render={({ field }) => (
              <Escolha
                rotulo="Costuma jogar como"
                opcoes={COMO_JOGA}
                valor={field.value ?? ''}
                aoMudar={(v) => field.onChange(v || null)}
                desmarcavel
              />
            )}
          />
        </div>
        {!!sistemas.data?.length && (
          <div className="flex flex-col gap-1.5">
            <span id="pf-sistemas" className="font-semibold">
              Sistemas favoritos
            </span>
            <Controller
              control={control}
              name="favoriteSystems"
              render={({ field }) => (
                <div role="group" aria-labelledby="pf-sistemas" className="esc-botoes">
                  {sistemas.data.map(({ slug, name }) => {
                    const escolhido = field.value.includes(slug)
                    return (
                      <button
                        key={slug}
                        type="button"
                        className="esc-botao"
                        aria-pressed={escolhido}
                        onClick={() =>
                          field.onChange(
                            escolhido
                              ? field.value.filter((s) => s !== slug)
                              : [...field.value, slug],
                          )
                        }
                      >
                        {name}
                      </button>
                    )
                  })}
                </div>
              )}
            />
            {errors.favoriteSystems?.message && (
              <span className="text-[15px] leading-5 text-vinho">
                {errors.favoriteSystems.message}
              </span>
            )}
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-end gap-x-5 gap-y-2 border-t pt-4">
          <button type="button" onClick={onFechar} className="pf-link perigo min-h-11">
            Cancelar
          </button>
          <Button type="submit" disabled={isSubmitting || !sujo}>
            {isSubmitting ? 'SALVANDO...' : 'SALVAR PERFIL'}
          </Button>
        </div>
      </form>
      <ModalSalvarAlteracoes
        aberto={blocker.state === 'blocked'}
        pergunta="Sair sem salvar?"
        texto="Você mudou o seu perfil e ainda não salvou. Se sair agora sem salvar, as mudanças se perdem."
        rotuloSalvar="SALVAR E SAIR"
        salvando={isSubmitting}
        onContinuar={() => blocker.reset?.()}
        onDescartar={descartarESair}
        onSalvar={() => void salvarESair()}
      />
    </>
  )
}

function Contador({ atual, maximo }: { atual: number; maximo: number }) {
  return (
    <span className="text-[15px] leading-5 text-muted-foreground num">
      {atual}/{maximo}
    </span>
  )
}
