import {
  BookOpen,
  CalendarDays,
  Clock,
  Dices,
  FileText,
  Hammer,
  LayoutDashboard,
  LayoutGrid,
  Map,
  MessageCircle,
  Music,
  Network,
  Package,
  PencilLine,
  Rocket,
  ScrollText,
  Trash2,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { reduzMovimento } from '@/lib/movimento'
import { AREAS, areaDaSecao, type IdDaArea } from './areas'
import { useNovidades } from './novidades'

/** As partes das Configurações (só o mestre). */
export type ParteDasConfiguracoes =
  'cf-dados' | 'cf-secoes' | 'cf-regras' | 'cf-jogadores' | 'cf-excluir'

export type IdDaSecao =
  | ParteDasConfiguracoes
  | 'jogadores'
  | 'visao'
  | 'sessoes'
  | 'fichas'
  | 'chat'
  | 'documentos'
  | 'mapa'
  | 'mapas-mentais'
  | 'itens'
  | 'homebrew'
  | 'musicas'
  | 'clocks'
  | 'veiculos'
  | 'rolagens'

export interface SecaoDoMenu {
  id: IdDaSecao
  titulo: string
  icone: LucideIcon
}

/** As seções da página; a ordem e o agrupamento no menu lateral estão em `areas.ts`. */
export const SECOES: SecaoDoMenu[] = [
  { id: 'jogadores', titulo: 'Jogadores', icone: Users },
  { id: 'visao', titulo: 'Visão geral', icone: LayoutDashboard },
  { id: 'sessoes', titulo: 'Próximas sessões', icone: CalendarDays },
  { id: 'fichas', titulo: 'Fichas', icone: ScrollText },
  { id: 'chat', titulo: 'Chat', icone: MessageCircle },
  { id: 'documentos', titulo: 'Documentos', icone: FileText },
  // Só aparece com o mapa ligado e com imagem.
  { id: 'mapa', titulo: 'Mapa', icone: Map },
  // Só com a seção ligada pelo mestre em Configurações, Seções.
  { id: 'mapas-mentais', titulo: 'Mapas mentais', icone: Network },
  // Só no D&D e no Fabula Ultima, com a seção ligada pelo mestre em Configurações, Seções.
  { id: 'itens', titulo: 'Itens do grupo', icone: Package },
  // Só no Call of Cthulhu, com a seção ligada pelo mestre em Configurações, Seções.
  { id: 'homebrew', titulo: 'Homebrew', icone: Hammer },
  // Só para o mestre (os jogadores controlam o volume pela pílula da música).
  { id: 'musicas', titulo: 'Músicas', icone: Music },
  // Só nas campanhas de Fabula Ultima.
  { id: 'clocks', titulo: 'Relógios', icone: Clock },
  // Só nas campanhas de Fabula Ultima.
  { id: 'veiculos', titulo: 'Veículos', icone: Rocket },
  { id: 'rolagens', titulo: 'Rolagens', icone: Dices },
  { id: 'cf-dados', titulo: 'Dados', icone: PencilLine },
  { id: 'cf-secoes', titulo: 'Seções', icone: LayoutGrid },
  { id: 'cf-regras', titulo: 'Regras da mesa', icone: BookOpen },
  { id: 'cf-jogadores', titulo: 'Jogadores', icone: UserCog },
  { id: 'cf-excluir', titulo: 'Excluir', icone: Trash2 },
]

/** O id do elemento da seção na página (o mesmo do protótipo). */
export const ancoraDaSecao = (id: IdDaSecao) => `sec-${id}`

/** O endereço das Configurações sem escolher a parte: no PC abre em Dados; no celular, na lista. */
export const HASH_DAS_CONFIGURACOES = '#sec-cf'

const PARTES = AREAS.find((a) => a.id === 'config')!.secoes as ParteDasConfiguracoes[]

/** Rola até o elemento depois que a área nova já está na página. */
function rolarAte(idDoElemento: string) {
  requestAnimationFrame(() =>
    document
      .getElementById(idDoElemento)
      ?.scrollIntoView({ behavior: reduzMovimento() ? 'auto' : 'smooth', block: 'start' }),
  )
}

const ehParte = (id: IdDaSecao): id is ParteDasConfiguracoes => (PARTES as IdDaSecao[]).includes(id)

const telaDePc = () => window.matchMedia('(min-width: 1024px)').matches

const PEDIDO = 'campanha:ir-para'

/** Abre uma seção de fora da página, trocando de área se precisar (o tour usa). */
export const pedirSecao = (id: IdDaSecao) =>
  window.dispatchEvent(new CustomEvent<IdDaSecao>(PEDIDO, { detail: id }))

/** O id do bloco com o menu lateral e o conteúdo, para onde a troca de área rola. */
export const ID_DO_CONTEUDO = 'campanha-conteudo'

/**
 * Qual área do menu lateral está aberta, quais seções estão recolhidas (todas abertas ao entrar),
 * ir até uma seção (trocando de área e abrindo-a) e qual está na tela agora, para o menu marcar.
 * As Configurações (só o mestre) ficam no endereço (`#sec-cf-regras`): dá para abrir de fora, o
 * voltar do navegador funciona e a saída com mudança não salva pode ser barrada.
 */
export function useSecoes(mestre: boolean) {
  const { hash } = useLocation()
  const navigate = useNavigate()
  const parte = PARTES.find((p) => `#${ancoraDaSecao(p)}` === hash)
  const emConfig = mestre && (!!parte || hash === HASH_DAS_CONFIGURACOES)
  const [area, setArea] = useState<IdDaArea>('mesa')
  const [fechadas, setFechadas] = useState<Set<IdDaSecao>>(() => new Set())
  const [atual, setAtual] = useState<IdDaSecao>('visao')
  const { ehNova, marcarVista } = useNovidades()

  const alternar = useCallback(
    (id: IdDaSecao) =>
      setFechadas((f) => {
        const nova = new Set(f)
        if (nova.has(id)) nova.delete(id)
        else nova.add(id)
        return nova
      }),
    [],
  )

  const abrirConfiguracoes = useCallback(
    (qual?: ParteDasConfiguracoes) =>
      void navigate(
        { hash: qual ? ancoraDaSecao(qual) : HASH_DAS_CONFIGURACOES },
        // `daqui`: dá para fechar voltando no histórico.
        { state: { daqui: true }, preventScrollReset: !telaDePc() },
      ),
    [navigate],
  )

  const fecharConfiguracoes = useCallback(() => {
    if (emConfig) void navigate({ hash: '' }, { preventScrollReset: true })
  }, [emConfig, navigate])

  const irParaArea = useCallback(
    (id: IdDaArea, semAtalhos = false) => {
      if (id === 'config') {
        abrirConfiguracoes()
        return
      }
      fecharConfiguracoes()
      setArea(id)
      // Numa área com atalhos no menu, a novidade só conta como vista ao ir até ela.
      const { secoes } = AREAS.find((a) => a.id === id)!
      if (semAtalhos || secoes.length === 1) secoes.forEach(marcarVista)
      // No PC a barra está sempre à vista e a área abre do topo; no celular, desce até o conteúdo.
      if (telaDePc()) window.scrollTo({ top: 0 })
      else rolarAte(ID_DO_CONTEUDO)
    },
    [marcarVista, abrirConfiguracoes, fecharConfiguracoes],
  )

  const irPara = useCallback(
    (id: IdDaSecao) => {
      if (ehParte(id)) {
        abrirConfiguracoes(id)
        return
      }
      fecharConfiguracoes()
      setFechadas((f) => {
        if (!f.has(id)) return f
        const nova = new Set(f)
        nova.delete(id)
        return nova
      })
      setArea(areaDaSecao(id))
      setAtual(id)
      marcarVista(id)
      rolarAte(ancoraDaSecao(id))
    },
    [marcarVista, abrirConfiguracoes, fecharConfiguracoes],
  )

  // A seção atual é a última da área cujo topo já passou da faixa de cima da tela (o que fica sob o
  // menu do site, que é o `scroll-margin-top` da seção, e uma folga).
  useEffect(() => {
    const medir = () => {
      let achada: IdDaSecao | null = null
      for (const id of AREAS.find((a) => a.id === area)!.secoes) {
        const el = document.getElementById(ancoraDaSecao(id))
        if (!el) continue
        const faixa = parseFloat(getComputedStyle(el).scrollMarginTop) + 40
        if (!achada || el.getBoundingClientRect().top <= faixa) achada = id
      }
      if (achada) setAtual(achada)
    }
    medir()
    window.addEventListener('scroll', medir, { passive: true })
    return () => window.removeEventListener('scroll', medir)
  }, [area])

  // Chegou com a âncora de uma seção (ex.: "#sec-documentos", na volta de um documento): vai até ela.
  useEffect(() => {
    const secao = SECOES.find((s) => !ehParte(s.id) && `#${ancoraDaSecao(s.id)}` === hash)
    if (!secao) return
    const quadro = requestAnimationFrame(() => irPara(secao.id))
    return () => cancelAnimationFrame(quadro)
  }, [hash, irPara])

  useEffect(() => {
    const ouvir = (e: Event) => irPara((e as CustomEvent<IdDaSecao>).detail)
    window.addEventListener(PEDIDO, ouvir)
    return () => window.removeEventListener(PEDIDO, ouvir)
  }, [irPara])

  return {
    area: emConfig ? ('config' as const) : area,
    /** A área por baixo das Configurações (no celular elas cobrem a página). */
    areaDaPagina: area,
    /** A parte das Configurações escolhida; sem ela, o celular mostra a lista. */
    parte,
    abrirConfiguracoes,
    irParaArea,
    aberta: (id: IdDaSecao) => !fechadas.has(id),
    alternar,
    irPara,
    atual: emConfig ? (parte ?? 'cf-dados') : atual,
    ehNova,
  }
}
