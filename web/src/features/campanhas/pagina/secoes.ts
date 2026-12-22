import {
  CalendarDays,
  Clock,
  Dices,
  FileText,
  LayoutDashboard,
  Map,
  Music,
  Network,
  Package,
  Rocket,
  ScrollText,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { reduzMovimento } from '@/lib/movimento'

export type IdDaSecao =
  | 'jogadores'
  | 'visao'
  | 'sessoes'
  | 'fichas'
  | 'documentos'
  | 'mapa'
  | 'mapas-mentais'
  | 'itens'
  | 'musicas'
  | 'clocks'
  | 'veiculos'
  | 'rolagens'

export interface SecaoDoMenu {
  id: IdDaSecao
  titulo: string
  icone: LucideIcon
}

/** As seções da página, na ordem das abas (PC) e da barra de baixo (celular). */
export const SECOES: SecaoDoMenu[] = [
  { id: 'jogadores', titulo: 'Jogadores', icone: Users },
  { id: 'visao', titulo: 'Visão geral', icone: LayoutDashboard },
  { id: 'sessoes', titulo: 'Próximas sessões', icone: CalendarDays },
  { id: 'fichas', titulo: 'Fichas', icone: ScrollText },
  { id: 'documentos', titulo: 'Documentos', icone: FileText },
  // Só aparece com o mapa ligado e com imagem.
  { id: 'mapa', titulo: 'Mapa', icone: Map },
  // Só com a seção ligada pelo mestre em Regras da mesa.
  { id: 'mapas-mentais', titulo: 'Mapas mentais', icone: Network },
  // Só no D&D e no Fabula Ultima, com a seção ligada pelo mestre em Regras da mesa.
  { id: 'itens', titulo: 'Itens do grupo', icone: Package },
  // Só para o mestre (os jogadores controlam o volume pela pílula da música).
  { id: 'musicas', titulo: 'Músicas', icone: Music },
  // Só nas campanhas de Fabula Ultima.
  { id: 'clocks', titulo: 'Relógios', icone: Clock },
  // Só nas campanhas de Fabula Ultima.
  { id: 'veiculos', titulo: 'Veículos', icone: Rocket },
  { id: 'rolagens', titulo: 'Rolagens', icone: Dices },
]

/** O id do elemento da seção na página (o mesmo do protótipo). */
export const ancoraDaSecao = (id: IdDaSecao) => `sec-${id}`

/**
 * Quais seções estão recolhidas (todas abertas ao entrar), "Abrir tudo" / "Recolher tudo", ir até
 * uma seção (abrindo-a) e qual está na tela agora, para as abas e a barra marcarem.
 */
export function useSecoes() {
  const [fechadas, setFechadas] = useState<Set<IdDaSecao>>(() => new Set())
  const [atual, setAtual] = useState<IdDaSecao>('jogadores')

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

  const abrirTudo = () => setFechadas(new Set())
  const recolherTudo = () => setFechadas(new Set(SECOES.map((s) => s.id)))

  const irPara = useCallback((id: IdDaSecao) => {
    setFechadas((f) => {
      if (!f.has(id)) return f
      const nova = new Set(f)
      nova.delete(id)
      return nova
    })
    setAtual(id)
    document
      .getElementById(ancoraDaSecao(id))
      ?.scrollIntoView({ behavior: reduzMovimento() ? 'auto' : 'smooth', block: 'start' })
  }, [])

  // A seção atual é a última cujo topo já passou da faixa de cima da tela (o que fica sob o menu
  // do site e as abas, que é o `scroll-margin-top` da seção, e uma folga).
  useEffect(() => {
    const medir = () => {
      let achada = SECOES[0].id
      for (const { id } of SECOES) {
        const el = document.getElementById(ancoraDaSecao(id))
        if (!el) continue
        const faixa = parseFloat(getComputedStyle(el).scrollMarginTop) + 40
        if (el.getBoundingClientRect().top <= faixa) achada = id
      }
      setAtual(achada)
    }
    medir()
    window.addEventListener('scroll', medir, { passive: true })
    return () => window.removeEventListener('scroll', medir)
  }, [])

  // Chegou com a âncora de uma seção (ex.: "#sec-documentos", na volta de um documento): vai até ela.
  const { hash } = useLocation()
  useEffect(() => {
    const secao = SECOES.find((s) => `#${ancoraDaSecao(s.id)}` === hash)
    if (!secao) return
    const quadro = requestAnimationFrame(() => irPara(secao.id))
    return () => cancelAnimationFrame(quadro)
  }, [hash, irPara])

  return {
    aberta: (id: IdDaSecao) => !fechadas.has(id),
    alternar,
    abrirTudo,
    recolherTudo,
    irPara,
    atual,
  }
}
