import {
  CalendarDays,
  Dices,
  FileText,
  LayoutDashboard,
  LogOut,
  ScrollText,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router'

export type IdDaSecao =
  | 'jogadores'
  | 'visao'
  | 'sessoes'
  | 'fichas'
  | 'documentos'
  | 'rolagens'
  | 'configuracoes'
  | 'sair'

export interface SecaoDoMenu {
  id: IdDaSecao
  titulo: string
  icone: LucideIcon
  /** Só para o mestre (Configurações) ou só para o jogador (Sair da campanha). */
  so?: 'gm' | 'player'
}

/** As seções da página, na ordem do menu "NESTA CAMPANHA". */
export const SECOES: SecaoDoMenu[] = [
  { id: 'jogadores', titulo: 'Jogadores', icone: Users },
  { id: 'visao', titulo: 'Visão geral', icone: LayoutDashboard },
  { id: 'sessoes', titulo: 'Próximas sessões', icone: CalendarDays },
  { id: 'fichas', titulo: 'Fichas', icone: ScrollText },
  { id: 'documentos', titulo: 'Documentos', icone: FileText },
  { id: 'rolagens', titulo: 'Rolagens', icone: Dices },
  { id: 'configuracoes', titulo: 'Configurações', icone: Settings, so: 'gm' },
  { id: 'sair', titulo: 'Sair da campanha', icone: LogOut, so: 'player' },
]

/** O id do elemento da seção na página (o mesmo do protótipo). */
export const ancoraDaSecao = (id: IdDaSecao) => (id === 'configuracoes' ? id : `sec-${id}`)

/**
 * Quais seções estão recolhidas (todas abertas ao entrar), "Abrir tudo" / "Recolher tudo", ir até
 * uma seção (abrindo-a) e qual está na tela agora, para o menu marcar.
 */
export function useSecoes(visiveis: SecaoDoMenu[]) {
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
  const recolherTudo = () => setFechadas(new Set(visiveis.map((s) => s.id)))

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
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  // A seção atual é a última cujo topo já passou da faixa de cima da tela.
  const chave = visiveis.map((s) => s.id).join()
  useEffect(() => {
    const ids = chave.split(',') as IdDaSecao[]
    const medir = () => {
      let achada = ids[0]
      for (const id of ids) {
        const el = document.getElementById(ancoraDaSecao(id))
        if (el && el.getBoundingClientRect().top <= 140) achada = id
      }
      setAtual(achada)
    }
    medir()
    window.addEventListener('scroll', medir, { passive: true })
    return () => window.removeEventListener('scroll', medir)
  }, [chave])

  // Chegou com a âncora de uma seção (ex.: "#sec-documentos", na volta de um documento): vai até ela.
  const { hash } = useLocation()
  useEffect(() => {
    const id = chave.split(',').find((s) => `#${ancoraDaSecao(s as IdDaSecao)}` === hash)
    if (!id) return
    const quadro = requestAnimationFrame(() => irPara(id as IdDaSecao))
    return () => cancelAnimationFrame(quadro)
  }, [hash, chave, irPara])

  return {
    aberta: (id: IdDaSecao) => !fechadas.has(id),
    alternar,
    abrirTudo,
    recolherTudo,
    irPara,
    atual,
  }
}
