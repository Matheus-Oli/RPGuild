import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Camera, Check, Lock, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { AreaDeTexto, AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import {
  chaveDaCampanha,
  chaveDaGrade,
  editarCampanha,
  type DetalheDaCampanha,
  type Membro,
  type Pessoa,
} from '@/lib/api/campanhas'
import { aplicarErrosDaApi } from '@/lib/api/formulario'
import { cn } from '@/lib/utils'
import { FundoDaCampanha } from '../comum'
import { BANNER, CAPA, pathParaSalvar, type ImagemNoForm } from '../imagens'
import { descricaoParaApi, esquemaDaDescricao, esquemaDoNome } from '../regras'
import { siglaDoSistema } from '../textos'
import { usePreviaDaImagem, useSeletorDeImagem } from '../useSeletorDeImagem'
import { JogadoresNaMesa, SolicitacoesDeSaida } from './CartoesDoMestre'
import { ModalExcluir } from './ModalExcluir'
import { RegrasDaMesa } from './RegrasDaMesa'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

const esquema = z.object({ name: esquemaDoNome, description: esquemaDaDescricao })

type Dados = z.infer<typeof esquema>

const SALVA: ImagemNoForm = { tipo: 'salva' }

interface SecaoConfiguracoesProps {
  detalhe: DetalheDaCampanha
  membros: Membro[] | undefined
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
  /** Abre o fluxo de remoção do jogador. */
  onRemover: (jogador: Pessoa) => void
}

/** Configurações (só o mestre): dados da campanha, imagens e excluir. */
export function SecaoConfiguracoes({
  detalhe,
  membros,
  aberta,
  onAlternar,
  onRemover,
}: SecaoConfiguracoesProps) {
  const queryClient = useQueryClient()
  const [capa, setCapa] = useState<ImagemNoForm>(SALVA)
  const [banner, setBanner] = useState<ImagemNoForm>(SALVA)
  const [salvo, setSalvo] = useState(false)
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [excluirAberto, setExcluirAberto] = useState(false)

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
    } catch (erro) {
      setErroGeral(aplicarErrosDaApi(erro, setError, ['name', 'description']))
    }
  }

  return (
    <Secao id="configuracoes" titulo="Configurações" aberta={aberta} onAlternar={onAlternar}>
      <div className="grid grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)] items-start gap-6 max-lg:grid-cols-1 max-lg:gap-4">
        <form
          noValidate
          onSubmit={handleSubmit(salvar)}
          onChange={() => setSalvo(false)}
          className="cartao flex flex-col gap-[18px] p-6 max-lg:p-[18px]"
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">
              DADOS DA CAMPANHA
            </span>
            <span className="cf-sistema max-lg:hidden">
              <Lock aria-hidden="true" size={13} strokeWidth={1.8} />
              {siglaDoSistema(detalhe.system)} · o sistema não muda depois de criada
            </span>
          </div>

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
                <span className="flex gap-2">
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

        <aside className="flex flex-col gap-6 max-lg:gap-4">
          <RegrasDaMesa campanhaId={detalhe.id} opcoes={detalhe.ruleOptions} />
          <JogadoresNaMesa membros={membros} onRemover={onRemover} />
          <SolicitacoesDeSaida campanhaId={detalhe.id} onAprovar={onRemover} />
        </aside>

        <div className="cf-perigo col-span-full">
          <span className="cf-perigo-ico">
            <Trash2 aria-hidden="true" size={22} strokeWidth={1.6} />
          </span>
          <div className="min-w-0 flex-[1_1_260px]">
            <div className="font-semibold">Excluir campanha</div>
            <div className="text-[15px] leading-5 text-muted-foreground">
              Apaga fichas, documentos, sessões e rolagens de todos. Não dá para desfazer.
            </div>
          </div>
          <Button
            type="button"
            variant="perigo"
            className="max-lg:w-full"
            onClick={() => setExcluirAberto(true)}
          >
            <Trash2 aria-hidden="true" size={16} strokeWidth={1.8} /> EXCLUIR CAMPANHA
          </Button>
        </div>
      </div>

      <ModalExcluir
        campanhaId={detalhe.id}
        nome={detalhe.name}
        aberto={excluirAberto}
        onFechar={() => setExcluirAberto(false)}
      />
    </Secao>
  )
}
