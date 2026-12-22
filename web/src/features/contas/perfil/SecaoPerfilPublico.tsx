import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Camera, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { ModalSalvarAlteracoes } from '@/components/comum/ModalSalvarAlteracoes'
import { Button } from '@/components/ui/button'
import { useSeletorDeImagem } from '@/features/campanhas/useSeletorDeImagem'
import { atualizarPerfil, enviarAvatar } from '@/lib/api/contas'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import { chaveDoPerfil, type Perfil } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { avisar } from '@/lib/avisos'
import { iniciais } from '@/lib/pessoas'
import { useSaidaProtegida } from '@/lib/useSaidaProtegida'
import { cn } from '@/lib/utils'
import { NICK_MAXIMO, NICK_MINIMO, NOME_MAXIMO, esquemaDoNick, esquemaDoNome } from '../regras'
import { statusDoNick } from '../statusDoNick'
import { useNickDisponivel } from '../useNickDisponivel'
import { SecaoDoPerfil } from './SecaoDoPerfil'

const NICK_EM_USO = 'Esse nick já está em uso.'

const esquema = z.object({ name: esquemaDoNome, nick: esquemaDoNick })

type Dados = z.infer<typeof esquema>

/** Foto de perfil: quadrado de até 512 px, com máscara redonda no editor. */
const FOTO = { proporcao: 1, largura: 512, redondo: true }

/** A foto como está agora no formulário: a salva, uma nova (já recortada) ou removida. */
type Foto = { tipo: 'salva' } | { tipo: 'nova'; imagem: Blob; url: string } | { tipo: 'removida' }

function Avatar({ url, nome, className }: { url: string | null; nome: string; className: string }) {
  return (
    <span
      className={cn(
        'flex flex-none items-center justify-center overflow-hidden rounded-full border bg-papiro-escuro font-bold text-tinta',
        className,
      )}
    >
      {url ? <img src={url} alt="" className="size-full object-cover" /> : iniciais(nome || '?')}
    </span>
  )
}

/** Dica do nick quando ele está fora da regra (o resto vem da consulta ao vivo). */
function dicaDoNick(nick: string): string {
  if (nick.length < NICK_MINIMO) return `Use pelo menos ${NICK_MINIMO} caracteres.`
  return 'Só letras sem acento, números e "_".'
}

export function SecaoPerfilPublico({ usuario }: { usuario: Perfil }) {
  const queryClient = useQueryClient()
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
    defaultValues: { name: usuario.name, nick: usuario.nick },
  })

  const nome = useWatch({ control, name: 'name' })
  const nick = useWatch({ control, name: 'nick' })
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
  // Só o perfil público segura a saída; as outras seções do Perfil não perguntam.
  const liberado = useRef(false)
  const blocker = useSaidaProtegida(sujo, liberado)

  const descartar = () => {
    reset({ name: usuario.name, nick: usuario.nick })
    setFoto({ tipo: 'salva' })
  }

  /** Salva o perfil público; true se deu certo (o erro fica no formulário). */
  const gravar = async ({ name, nick }: Dados): Promise<boolean> => {
    if (nickStatus.bloqueia) {
      setError('nick', { message: estadoDoNick === 'em-uso' ? NICK_EM_USO : dicaDoNick(nick) })
      return false
    }
    try {
      let avatarPath = usuario.avatarPath
      if (foto.tipo === 'nova') avatarPath = await enviarAvatar(foto.imagem)
      if (foto.tipo === 'removida') avatarPath = null

      const salvo = await atualizarPerfil({ name, nick, avatarPath })
      queryClient.setQueryData(chaveDoPerfil, salvo)
      reset({ name: salvo.name, nick: salvo.nick })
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
      const mensagem = aplicarErrosDaApi(erro, setError, ['name', 'nick'])
      if (mensagem) setError('root', { message: mensagem })
      return false
    }
  }

  const salvar = handleSubmit(async (dados) => {
    await gravar(dados)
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
    <SecaoDoPerfil
      id="perfil"
      titulo="Perfil público"
      subtitulo="É assim que mestres e jogadores te veem nas campanhas e na Taberna."
    >
      <form noValidate onSubmit={salvar} className="flex flex-wrap items-start gap-8">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-[18px]">
          {errors.root?.message && (
            <AvisoDoFormulario tipo="erro">{errors.root.message}</AvisoDoFormulario>
          )}
          <div className="flex items-center gap-5 max-[360px]:gap-3">
            <button
              type="button"
              onClick={seletor.abrir}
              aria-label="Trocar foto de perfil"
              className="pf-avatar relative size-24 flex-none cursor-pointer overflow-hidden rounded-full border bg-papiro-escuro p-0 text-[30px] font-bold text-tinta"
            >
              {urlDaFoto ? (
                <img src={urlDaFoto} alt="" className="size-full object-cover" />
              ) : (
                <span>{iniciais(nome || '?')}</span>
              )}
              <span
                aria-hidden="true"
                className="pf-avatar-capa absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-[rgb(var(--sombra-rgb)/0.55)] text-xs font-semibold text-claro"
              >
                <Camera size={18} strokeWidth={1.8} />
                Trocar
              </span>
            </button>
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  className="h-9 rounded-[12px] px-3.5 text-xs"
                  onClick={seletor.abrir}
                >
                  <Upload aria-hidden="true" size={15} strokeWidth={2} /> ENVIAR FOTO
                </Button>
                {urlDaFoto && (
                  <Button
                    type="button"
                    variant="perigo"
                    className="h-9 rounded-[12px] px-3.5 text-xs"
                    onClick={() =>
                      setFoto(usuario.avatarUrl ? { tipo: 'removida' } : { tipo: 'salva' })
                    }
                  >
                    REMOVER
                  </Button>
                )}
              </div>
              <span
                className={cn(
                  'text-[15px] leading-5',
                  erroDaFoto ? 'text-vinho' : 'text-muted-foreground',
                )}
              >
                {erroDaFoto ?? 'PNG, JPG ou WebP. A foto é recortada em quadrado.'}
              </span>
              {seletor.elemento}
            </div>
          </div>
          <Campo
            id="pf-nome"
            rotulo="Nome"
            erro={errors.name?.message}
            extra={
              <span className="text-[15px] leading-5 text-muted-foreground num">
                {nome.length}/{NOME_MAXIMO}
              </span>
            }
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
        </div>

        <aside aria-label="Prévia do perfil" className="flex flex-[0_1_260px] flex-col gap-2.5">
          <span className="text-[13px] font-bold tracking-[0.06em] text-muted-foreground">
            PRÉVIA
          </span>
          <div className="flex flex-col gap-1 overflow-hidden rounded-[18px] border bg-[rgb(var(--papiro-escuro-rgb)/0.35)] px-[18px] pt-[18px] pb-[18px]">
            <Avatar url={urlDaFoto} nome={nome} className="size-14" />
            <span className="mt-1.5 truncate text-lg font-bold">{nome || 'Sem nome'}</span>
            <span className="text-[15px] leading-5 text-muted-foreground">@{nick || 'nick'}</span>
          </div>
        </aside>

        <div
          role="region"
          aria-label="Alterações não salvas"
          aria-hidden={!sujo}
          inert={!sujo}
          className={cn(
            'pf-barra-salvar fixed bottom-6 left-1/2 z-[35] flex w-max max-w-[calc(100vw-32px)] flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] bg-tinta py-2.5 pr-2.5 pl-5 text-papiro shadow-flutuante',
            sujo && 'ativa',
          )}
        >
          <span className="font-semibold">Você tem alterações não salvas.</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={descartar}
              className="pf-descartar h-10 cursor-pointer rounded-[12px] border-0 bg-transparent px-4 font-[inherit] font-semibold text-papiro"
            >
              Descartar
            </button>
            <Button type="submit" disabled={isSubmitting} className="h-10">
              {isSubmitting ? 'SALVANDO...' : 'SALVAR'}
            </Button>
          </div>
        </div>
      </form>
      <ModalSalvarAlteracoes
        aberto={blocker.state === 'blocked'}
        pergunta="Sair sem salvar?"
        texto="Você mudou o seu perfil público e ainda não salvou. Se sair agora sem salvar, as mudanças se perdem."
        rotuloSalvar="SALVAR E SAIR"
        salvando={isSubmitting}
        onContinuar={() => blocker.reset?.()}
        onDescartar={descartarESair}
        onSalvar={() => void salvarESair()}
      />
    </SecaoDoPerfil>
  )
}
