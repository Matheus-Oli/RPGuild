import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Camera, Check, Lock } from 'lucide-react'
import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { AreaDeTexto, AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { ModalSalvarAlteracoes } from '@/components/comum/ModalSalvarAlteracoes'
import { Button } from '@/components/ui/button'
import {
  chaveDaCampanha,
  chaveDaGrade,
  editarCampanha,
  type DetalheDaCampanha,
} from '@/lib/api/campanhas'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import { useSaidaProtegida } from '@/lib/useSaidaProtegida'
import { cn } from '@/lib/utils'
import { FundoDaCampanha } from '../comum'
import { BANNER, CAPA, pathParaSalvar, type ImagemNoForm } from '../imagens'
import { descricaoParaApi, esquemaDaDescricao, esquemaDoNome } from '../regras'
import { siglaDoSistema } from '../textos'
import { usePreviaDaImagem, useSeletorDeImagem } from '../useSeletorDeImagem'

const esquema = z.object({ name: esquemaDoNome, description: esquemaDaDescricao })

type Dados = z.infer<typeof esquema>

const SALVA: ImagemNoForm = { tipo: 'salva' }

/**
 * DADOS (só o mestre): nome, descrição, capa e banner. Sair da parte ou da página sem salvar
 * pergunta antes.
 */
export function DadosDaCampanha({ detalhe }: { detalhe: DetalheDaCampanha }) {
  const queryClient = useQueryClient()
  const [capa, setCapa] = useState<ImagemNoForm>(SALVA)
  const [banner, setBanner] = useState<ImagemNoForm>(SALVA)
  const [salvo, setSalvo] = useState(false)
  const [erroGeral, setErroGeral] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<Dados>({
    resolver: zodResolver(esquema),
    values: { name: detalhe.name, description: detalhe.description ?? '' },
    resetOptions: { keepDirtyValues: true },
  })

  const nome = useWatch({ control, name: 'name' })
  const seletorDoBanner = useSeletorDeImagem(BANNER, setBanner)
  const seletorDaCapa = useSeletorDeImagem(CAPA, setCapa)
  const previaDoBanner = usePreviaDaImagem(banner, detalhe.bannerUrl)
  const previaDaCapa = usePreviaDaImagem(capa, detalhe.coverUrl)
  const erroDaImagem = seletorDoBanner.erro ?? seletorDaCapa.erro

  const sujo = isDirty || capa.tipo !== 'salva' || banner.tipo !== 'salva'
  /** Salvou pela pergunta de saída: a navegação segue antes de o formulário ficar limpo na tela. */
  const liberado = useRef(false)
  const saida = useSaidaProtegida(sujo, liberado, true)

  const descartar = () => {
    reset()
    setCapa(SALVA)
    setBanner(SALVA)
    setErroGeral(null)
  }

  const salvar = async (dados: Dados) => {
    setErroGeral(null)
    try {
      const [coverPath, bannerPath] = await Promise.all([
        pathParaSalvar(capa, CAPA, detalhe.coverUrl),
        pathParaSalvar(banner, BANNER, detalhe.bannerUrl),
      ])
      const atualizada = await editarCampanha(detalhe.id, {
        name: dados.name.trim(),
        description: descricaoParaApi(dados.description),
        coverPath,
        bannerPath,
      })
      queryClient.setQueryData(chaveDaCampanha(detalhe.id), atualizada)
      void queryClient.invalidateQueries({ queryKey: chaveDaGrade })
      reset({ name: atualizada.name, description: atualizada.description ?? '' })
      setCapa(SALVA)
      setBanner(SALVA)
      setSalvo(true)
      return true
    } catch (erro) {
      setErroGeral(aplicarErrosDaApi(erro, setError, ['name', 'description']))
      return false
    }
  }

  /** "Salvar" na pergunta de saída: se algo não passar, fica na tela com o erro à vista. */
  const salvarESair = async () => {
    let salvou = false
    await handleSubmit(async (dados) => {
      salvou = await salvar(dados)
    })()
    if (!salvou) {
      saida.reset?.()
      return
    }
    liberado.current = true
    saida.proceed?.()
  }

  return (
    <>
      <form
        noValidate
        onSubmit={handleSubmit(async (dados) => void (await salvar(dados)))}
        onChange={() => setSalvo(false)}
        className="cartao flex flex-col gap-[18px] p-6 max-lg:p-[18px]"
      >
        <span className="cf-sistema">
          <Lock aria-hidden="true" size={13} strokeWidth={1.8} />
          {siglaDoSistema(detalhe.system)} · o sistema não muda depois de criada
        </span>

        {seletorDoBanner.elemento}
        {seletorDaCapa.elemento}
        <FundoDaCampanha
          url={previaDoBanner}
          className="cf-banner"
          style={{ backgroundPosition: 'center 65%' }}
        >
          <div className="cf-banner-sombra" />
          <span className="cf-banner-nome">{nome || detalhe.name}</span>
          <button
            type="button"
            className="cf-troca"
            onClick={() => {
              setSalvo(false)
              seletorDoBanner.abrir()
            }}
          >
            <Camera aria-hidden="true" size={15} strokeWidth={1.8} /> Trocar banner
          </button>
        </FundoDaCampanha>

        <div className="grid grid-cols-[112px_minmax(0,1fr)] items-start gap-4 max-lg:grid-cols-1">
          <FundoDaCampanha url={previaDaCapa} className="cf-capa">
            <button
              type="button"
              className="cf-troca cf-troca-capa"
              aria-label="Trocar capa"
              onClick={() => {
                setSalvo(false)
                seletorDaCapa.abrir()
              }}
            >
              <Camera aria-hidden="true" size={15} strokeWidth={1.8} /> Capa
            </button>
          </FundoDaCampanha>
          <div className="flex min-w-0 flex-col gap-3.5">
            <Campo id="cf-nome" rotulo="Nome" erro={errors.name?.message}>
              <Entrada
                id="cf-nome"
                autoComplete="off"
                invalido={!!errors.name}
                {...register('name')}
              />
            </Campo>
            <Campo id="cf-desc" rotulo="Descrição" erro={errors.description?.message}>
              <AreaDeTexto
                id="cf-desc"
                className="min-h-[120px]"
                invalido={!!errors.description}
                {...register('description')}
              />
            </Campo>
          </div>
        </div>

        {(erroDaImagem || erroGeral) && (
          <AvisoDoFormulario tipo="erro">{erroGeral ?? erroDaImagem}</AvisoDoFormulario>
        )}

        <div className={cn('cf-salvar', sujo && 'ativo')} inert={!sujo}>
          <div>
            <div className="cf-salvar-in">
              <span className="text-muted-foreground">Você tem alterações não salvas.</span>
              <span className="flex flex-wrap gap-2">
                <Button type="button" size="linha" onClick={descartar} disabled={isSubmitting}>
                  DESCARTAR
                </Button>
                <Button type="submit" size="linha" disabled={isSubmitting}>
                  {isSubmitting ? 'SALVANDO…' : 'SALVAR ALTERAÇÕES'}
                </Button>
              </span>
            </div>
          </div>
        </div>
        {salvo && !sujo && (
          <span role="status" className="cf-ok">
            <Check aria-hidden="true" size={18} strokeWidth={2} /> Alterações salvas. Os jogadores
            já veem a versão nova.
          </span>
        )}
      </form>
      <ModalSalvarAlteracoes
        aberto={saida.state === 'blocked'}
        pergunta="Salvar as alterações?"
        texto="Você mudou os dados da campanha e ainda não salvou. Se sair agora sem salvar, as mudanças se perdem."
        salvando={isSubmitting}
        onContinuar={() => saida.reset?.()}
        onDescartar={() => saida.proceed?.()}
        onSalvar={() => void salvarESair()}
      />
    </>
  )
}
