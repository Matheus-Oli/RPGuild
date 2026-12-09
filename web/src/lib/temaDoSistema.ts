import { useEffect } from 'react'
import { useMatch } from 'react-router'
import { useCampanha, useMinhasPreferencias } from '@/lib/api/campanhas'
import { useSessao } from '@/lib/api/session'

/**
 * Os sistemas com visual próprio (`styles/temas/<slug>.css`). Os outros usam o tema do site, que já é
 * o do D&D (papiro).
 */
const SISTEMAS_COM_TEMA = new Set(['coc'])

export const sistemaTemTema = (slug: string | undefined) => !!slug && SISTEMAS_COM_TEMA.has(slug)

/** O atributo do <html> que liga o tema do sistema. O CSS do tema só vale dentro da página. */
const ATRIBUTO = 'data-tema-sistema'

/**
 * Liga o tema do sistema nas telas de uma campanha (página, ficha, documento), se a pessoa não o
 * desligou nas Configurações. Menu e rodapé continuam no tema do site (o CSS do tema não os pega).
 * Fica no layout do site: reaproveita o detalhe da campanha que a própria tela já busca.
 */
export function useTemaDoSistemaNaTela() {
  const rota = useMatch('/campanhas/:id/*')
  const id = rota?.params.id ?? ''
  const logado = useSessao((s) => s.status) === 'logado'
  const campanha = useCampanha(id, logado)
  const slug = campanha.data?.system.slug
  const comTema = sistemaTemTema(slug)
  const preferencias = useMinhasPreferencias(id, logado && comTema)
  const ligado = comTema && preferencias.data?.useSystemTheme !== false

  useEffect(() => {
    if (!ligado || !slug) return
    document.documentElement.setAttribute(ATRIBUTO, slug)
    return () => document.documentElement.removeAttribute(ATRIBUTO)
  }, [ligado, slug])
}
