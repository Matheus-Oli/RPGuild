import { ArrowLeft, ChevronRight, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha, Membro, Pessoa } from '@/lib/api/campanhas'
import { LinkDeConvite } from '@/features/links-de-convite/LinkDeConvite'
import { usePedidosDeSaida } from '@/lib/api/saida'
import { AREAS } from './areas'
import { JogadoresNaMesa, SolicitacoesDeSaida } from './CartoesDoMestre'
import { DadosDaCampanha } from './DadosDaCampanha'
import { ModalExcluir } from './ModalExcluir'
import { totalDeLigadas } from './regrasDaCampanha'
import { RegrasDaMesa } from './RegrasDaMesa'
import { SecoesDaCampanha } from './SecoesDaCampanha'
import { HASH_DAS_CONFIGURACOES, SECOES, type ParteDasConfiguracoes } from './secoes'

const PARTES = AREAS.find((a) => a.id === 'config')!.secoes as ParteDasConfiguracoes[]

const TITULO: Record<ParteDasConfiguracoes, string> = {
  'cf-dados': 'Dados da campanha',
  'cf-secoes': 'Seções da campanha',
  'cf-regras': 'Regras da mesa',
  'cf-jogadores': 'Jogadores',
  'cf-excluir': 'Excluir campanha',
}

const TEXTO: Partial<Record<ParteDasConfiguracoes, string>> = {
  'cf-secoes': 'O que aparece no menu da campanha. Cada mudança vale na hora para todos.',
  'cf-regras': 'As regras opcionais do sistema. Cada mudança vale na hora para todos.',
}

interface ConfiguracoesProps {
  detalhe: DetalheDaCampanha
  membros: Membro[] | undefined
  /** Abre o fluxo de remoção do jogador. */
  onRemover: (jogador: Pessoa) => void
}

function Parte({
  parte,
  detalhe,
  membros,
  onRemover,
}: ConfiguracoesProps & { parte: ParteDasConfiguracoes }) {
  switch (parte) {
    case 'cf-dados':
      return <DadosDaCampanha detalhe={detalhe} />
    case 'cf-secoes':
      return <SecoesDaCampanha detalhe={detalhe} />
    case 'cf-regras':
      return <RegrasDaMesa detalhe={detalhe} />
    case 'cf-jogadores':
      return (
        <>
          <SolicitacoesDeSaida campanhaId={detalhe.id} onAprovar={onRemover} />
          <div className="cartao flex flex-col gap-2.5 p-6 max-lg:p-[18px]">
            <span className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">
              CONVITE POR LINK
            </span>
            <LinkDeConvite campanhaId={detalhe.id} />
          </div>
          <JogadoresNaMesa membros={membros} onRemover={onRemover} />
        </>
      )
    case 'cf-excluir':
      return <Excluir detalhe={detalhe} />
  }
}

function Excluir({ detalhe }: { detalhe: DetalheDaCampanha }) {
  const [aberto, setAberto] = useState(false)
  return (
    <div className="cf-perigo">
      <span className="cf-perigo-ico">
        <Trash2 aria-hidden="true" size={22} strokeWidth={1.6} />
      </span>
      <div className="min-w-0 flex-[1_1_260px]">
        <div className="font-semibold">Não dá para desfazer</div>
        <div className="text-[15px] leading-5 text-muted-foreground">
          Apaga fichas, documentos, sessões e rolagens de todos.
        </div>
      </div>
      <Button
        type="button"
        variant="perigo"
        className="max-lg:w-full"
        onClick={() => setAberto(true)}
      >
        <Trash2 aria-hidden="true" size={16} strokeWidth={1.8} /> EXCLUIR CAMPANHA
      </Button>
      <ModalExcluir
        campanhaId={detalhe.id}
        nome={detalhe.name}
        aberto={aberto}
        onFechar={() => setAberto(false)}
      />
    </div>
  )
}

/** PC: a parte escolhida no menu lateral, no lugar do conteúdo da campanha. */
export function PaginaDeConfiguracoes({
  parte,
  irPara,
  ...props
}: ConfiguracoesProps & {
  parte: ParteDasConfiguracoes
  irPara: (parte: ParteDasConfiguracoes) => void
}) {
  return (
    <div className="flex flex-col gap-5">
      {/* Com o menu lateral recolhido os atalhos não aparecem nele: ficam aqui. */}
      <nav aria-label="Partes das configurações" className="cf-partes bj-chips">
        {PARTES.map((p) => (
          <button
            key={p}
            type="button"
            className="bj-chip"
            aria-pressed={p === parte}
            onClick={() => irPara(p)}
          >
            {SECOES.find((s) => s.id === p)!.titulo}
          </button>
        ))}
      </nav>
      <div key={parte} className="camp-entra flex max-w-[960px] flex-col gap-5">
        <div>
          <h2 className="m-0 font-cinzel text-[26px] leading-[34px] font-bold">{TITULO[parte]}</h2>
          {TEXTO[parte] && <p className="mt-1 mb-0 text-muted-foreground">{TEXTO[parte]}</p>}
        </div>
        <Parte parte={parte} {...props} />
      </div>
    </div>
  )
}

/**
 * Celular: tela cheia por cima da campanha, com a lista das partes e cada parte por dentro. A seta
 * (e o voltar do aparelho) vai da parte para a lista e da lista para onde a pessoa estava.
 */
export function TelaDeConfiguracoes({
  parte,
  irPara,
  ...props
}: ConfiguracoesProps & {
  parte: ParteDasConfiguracoes | undefined
  irPara: (parte: ParteDasConfiguracoes) => void
}) {
  const { detalhe, membros } = props
  const navigate = useNavigate()
  const { state } = useLocation()
  const titulo = useRef<HTMLHeadingElement>(null)
  const pedidos = usePedidosDeSaida(detalhe.id, true).data?.length ?? 0

  // A página por baixo fica fora do alcance do teclado e do leitor de tela.
  useEffect(() => {
    const raiz = document.getElementById('root')
    raiz?.setAttribute('inert', '')
    return () => raiz?.removeAttribute('inert')
  }, [])
  useEffect(() => titulo.current?.focus({ preventScroll: true }), [parte])

  const voltar = () => {
    if ((state as { daqui?: boolean } | null)?.daqui) void navigate(-1)
    else
      void navigate(
        { hash: parte ? HASH_DAS_CONFIGURACOES : '' },
        { replace: true, preventScrollReset: true },
      )
  }

  const jogadores = (membros ?? []).filter((m) => m.role === 'player').length
  const ligadas = totalDeLigadas(detalhe.system.slug, detalhe.ruleOptions)
  const resumo: Record<ParteDasConfiguracoes, ReactNode> = {
    'cf-dados': 'Nome, descrição, capa e banner',
    'cf-secoes': 'O que aparece na campanha',
    'cf-regras': ligadas === 1 ? '1 ligada' : `${ligadas} ligadas`,
    'cf-jogadores':
      pedidos > 0 ? (
        <b className="text-vinho">
          {pedidos === 1 ? '1 pedido de saída' : `${pedidos} pedidos de saída`}
        </b>
      ) : jogadores === 1 ? (
        '1 na mesa'
      ) : (
        `${jogadores} na mesa`
      ),
    'cf-excluir': 'Apaga tudo, para todos',
  }

  return createPortal(
    <section key={parte ?? 'lista'} className="cf-tela" aria-labelledby="cf-tela-titulo">
      <div className="cf-tela-topo">
        <button
          type="button"
          className="cf-tela-voltar"
          aria-label={parte ? 'Voltar para Configurações' : 'Fechar configurações'}
          onClick={voltar}
        >
          <ArrowLeft aria-hidden="true" size={22} strokeWidth={1.8} />
        </button>
        <h2 id="cf-tela-titulo" ref={titulo} tabIndex={-1} className="cf-tela-titulo">
          {parte ? TITULO[parte] : 'Configurações'}
        </h2>
      </div>
      <div className="flex flex-col gap-4">
        {parte ? (
          <>
            {TEXTO[parte] && <p className="m-0 text-muted-foreground">{TEXTO[parte]}</p>}
            <Parte parte={parte} {...props} />
          </>
        ) : (
          <ul className="cartao m-0 list-none px-4 py-1">
            {PARTES.map((p) => {
              const Icone = SECOES.find((s) => s.id === p)!.icone
              return (
                <li key={p} className="cf-tela-li">
                  <button type="button" className="cf-tela-item" onClick={() => irPara(p)}>
                    <Icone aria-hidden="true" size={24} strokeWidth={1.6} />
                    <span className="min-w-0 flex-auto">
                      <span className="block font-semibold">{TITULO[p]}</span>
                      <span className="cf-regra-resumo block">{resumo[p]}</span>
                    </span>
                    <ChevronRight aria-hidden="true" size={18} strokeWidth={1.8} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>,
    document.body,
  )
}
